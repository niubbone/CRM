// =======================================================================
// === Studio Smart CRM - PDF delle fatture (25/12/2026) ===
// =======================================================================
// Il PDF scaricato da Aruba si trascina nella conferma del numero fattura (tab Proforma) o
// nella scheda Fatture, anche più di uno insieme. Il numero si legge dal nome del file
// («IT…_iNTcv.xml.p7m - 6_C-2026.pdf»); il backend (FatturePdf.js, action allega_pdf) lo
// salva su Drive in - STUDIO SMART - / - FATTURE / <anno> e lo collega alla fattura.

const PDF_FATTURA_MAX = 10 * 1024 * 1024;
let _pdfConferma = null;   // PDF scelto nella finestra di conferma del numero fattura

/** «… - 6_C-2026.pdf» (anche con « (1)» del download ripetuto) → «6/C-2026»; '' se non c'è. */
function numeroFatturaDaNomeFile(nome) {
  const m = /(?:^|[^0-9])0*(\d{1,4})_([A-Za-z]{1,3})-(\d{4})\s*(?:\(\d+\))?\.pdf$/i.exec(nome || '');
  return m ? `${m[1]}/${m[2].toUpperCase()}-${m[3]}` : '';
}

/** «06/C-2026» e «6/c-2026» sono la stessa fattura */
function stessaFattura_(a, b) {
  const norma = x => (x || '').toString().trim().toUpperCase().replace(/^0+/, '').replace(/\s/g, '');
  return norma(a) === norma(b);
}

function controllaPdf_(file) {
  if (!/\.pdf$/i.test(file.name)) return 'non è un PDF';
  if (file.size > PDF_FATTURA_MAX) return 'è troppo grande (massimo 10 MB)';
  return '';
}

function leggiPdfBase64_(file) {
  return new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => resolve(String(fr.result).split(',')[1] || '');
    fr.onerror = () => reject(new Error('File non leggibile'));
    fr.readAsDataURL(file);
  });
}

/** Manda il PDF al backend. Restituisce la risposta così com'è (success, giaPresente, nonTrovata…). */
async function inviaPdfFattura(nFattura, file, sostituisci) {
  const params = { action: 'allega_pdf', n_fattura: nFattura, file_base64: await leggiPdfBase64_(file) };
  if (sostituisci) params.sostituisci = 'SI';
  const response = await fetch(window.CONFIG?.APPS_SCRIPT_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(params)
  });
  return response.json();
}

/** Uno o più PDF trascinati o scelti nella scheda Fatture. nFattura: quando si parte da una card. */
async function caricaPdfFatture(files, nFattura) {
  const elenco = Array.from(files || []);
  if (!elenco.length) return;
  const stato = document.getElementById('fatture-pdf-stato');
  const fatti = [], problemi = [];
  for (let i = 0; i < elenco.length; i++) {
    const file = elenco[i];
    const difetto = controllaPdf_(file);
    if (difetto) { problemi.push(`${file.name}: ${difetto}`); continue; }
    const letto = numeroFatturaDaNomeFile(file.name);
    const numero = nFattura || letto;
    if (!numero) {
      problemi.push(`${file.name}: nel nome non c'è il numero. Usa il pulsante «Aggiungi PDF» sulla fattura.`);
      continue;
    }
    if (nFattura && letto && !stessaFattura_(nFattura, letto) &&
        !confirm(`Il file sembra della fattura ${letto}, non della ${nFattura}.\nAllegarlo lo stesso alla ${nFattura}?`)) continue;
    if (stato) stato.textContent = `Caricamento ${i + 1} di ${elenco.length}: ${numero}…`;
    try {
      let r = await inviaPdfFattura(numero, file, false);
      if (r.giaPresente && confirm(`La fattura ${r.nFattura} ha già il suo PDF.\nSostituirlo con «${file.name}»? Quello vecchio va nel cestino di Drive.`)) {
        r = await inviaPdfFattura(numero, file, true);
      }
      if (r.success) fatti.push(r.nFattura);
      else if (!r.giaPresente) problemi.push(`${numero}: ${r.error || 'errore'}`);
    } catch (error) {
      problemi.push(`${numero}: ${error.message}`);
    }
  }
  if (stato) stato.textContent = '';
  if (fatti.length) {
    window.markTabDirty && window.markTabDirty('fatture');
    window.loadFattureList && window.loadFattureList();
  }
  if (problemi.length) {
    alert((fatti.length ? `✅ PDF collegati: ${fatti.join(', ')}\n\n` : '') + '⚠️ Non caricati:\n' + problemi.join('\n'));
  } else if (stato && fatti.length) {
    stato.textContent = `PDF collegati: ${fatti.join(', ')}`;
  }
}

/** Scelta del file per una fattura precisa (pulsante «Aggiungi PDF» della card) */
function scegliPdfFattura(nFattura) {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = 'application/pdf,.pdf';
  input.onchange = () => caricaPdfFatture(input.files, nFattura);
  input.click();
}

/** Pulsante della card: apre il PDF, o lo aggiunge se manca */
function pulsantePdfFattura(f) {
  const stile = 'padding:3px 12px;border-radius:20px;font-size:12px;font-weight:600;cursor:pointer;background:#fff;text-decoration:none;';
  if (f.pdfFileId) {
    return `<a href="https://drive.google.com/file/d/${encodeURIComponent(f.pdfFileId)}/view" target="_blank" rel="noopener" title="Apri il PDF su Drive" style="${stile}color:#1976D2;border:1px solid #1976D2;"><i class="fas fa-file-pdf"></i> PDF</a>`;
  }
  return `<button onclick="scegliPdfFattura('${f.nFattura.replace(/'/g, "\\'")}')" title="Manca il PDF: sceglilo o trascinalo in alto" style="${stile}color:#b45309;border:1px dashed #b45309;"><i class="fas fa-paperclip"></i> Aggiungi PDF</button>`;
}

/** Riga sopra l'elenco: quante fatture (fra quelle mostrate) sono senza PDF */
function aggiornaContoPdfMancanti(fatture) {
  const el = document.getElementById('fatture-pdf-mancanti');
  if (!el) return;
  const senza = (fatture || []).filter(f => !f.pdfFileId).map(f => f.nFattura);
  el.textContent = !senza.length ? '' :
    `Senza PDF: ${senza.slice(0, 6).join(', ')}${senza.length > 6 ? ` e altre ${senza.length - 6}` : ''}`;
}

// --- Finestra di conferma del numero fattura (tab Proforma) --------------------------------

/** PDF scelto prima della conferma: compila il numero; si carica dopo il salvataggio */
function scegliPdfConferma(files) {
  const file = files && files[0];
  if (!file) return;
  const difetto = controllaPdf_(file);
  if (difetto) { alert(`⚠️ «${file.name}» ${difetto}`); return; }
  _pdfConferma = file;
  const numero = numeroFatturaDaNomeFile(file.name);
  const campo = document.getElementById('fattura-numero-input');
  if (numero && campo) { campo.value = numero; campo.dataset.proposto = ''; }
  document.getElementById('fattura-pdf-testo').textContent =
    numero ? `${file.name} → fattura ${numero}` : `${file.name} (numero non riconosciuto: controllalo sopra)`;
}

function azzeraPdfConferma() {
  _pdfConferma = null;
  const testo = document.getElementById('fattura-pdf-testo');
  if (testo) testo.textContent = 'Trascina qui il PDF di Aruba, o clicca per sceglierlo (facoltativo)';
  const input = document.getElementById('fattura-pdf-input');
  if (input) input.value = '';
}

/** Prima di salvare: false se il PDF scelto è di un'altra fattura e Giuseppe si ferma */
function confermaPdfCoerente(nFattura) {
  const letto = _pdfConferma ? numeroFatturaDaNomeFile(_pdfConferma.name) : '';
  return !letto || stessaFattura_(letto, nFattura) ||
    confirm(`Il PDF sembra della fattura ${letto}, ma il numero scritto è ${nFattura}.\nSalvare lo stesso?`);
}

/** Dopo il salvataggio: carica il PDF scelto. Restituisce la riga da mostrare ('' se non c'era). */
async function caricaPdfConferma(nFattura) {
  if (!_pdfConferma) return '';
  try {
    const r = await inviaPdfFattura(nFattura, _pdfConferma, false);
    if (r.success) return `\nPDF salvato su Drive: ${r.nomeFile}`;
    if (r.giaPresente) return `\nIl PDF della fattura ${r.nFattura} era già su Drive.`;   // più proforme su una fattura
    return `\n\n⚠️ PDF non caricato: ${r.error}. Trascinalo nella scheda Fatture.`;
  } catch (error) {
    return `\n\n⚠️ PDF non caricato: ${error.message}. Trascinalo nella scheda Fatture.`;
  }
}

// --- Trascinamento ---------------------------------------------------------------------------

function attivaTrascinamentoPdf_(area, evidenzia, quandoArrivano) {
  if (!area) return;
  const conFile = e => e.dataTransfer && Array.from(e.dataTransfer.types || []).includes('Files');
  const accendi = si => { if (evidenzia) evidenzia.style.background = si ? '#e3f2fd' : ''; };
  area.addEventListener('dragover', e => { if (conFile(e)) { e.preventDefault(); accendi(true); } });
  area.addEventListener('dragleave', e => { if (!area.contains(e.relatedTarget)) accendi(false); });
  area.addEventListener('drop', e => {
    if (!conFile(e)) return;
    e.preventDefault();
    accendi(false);
    quandoArrivano(e.dataTransfer.files);
  });
}

document.addEventListener('DOMContentLoaded', () => {
  attivaTrascinamentoPdf_(document.getElementById('fatture-tab'), document.getElementById('fatture-pdf-zona'), f => caricaPdfFatture(f));
  attivaTrascinamentoPdf_(document.getElementById('fatturaModal'), document.getElementById('fattura-pdf-zona'), scegliPdfConferma);
});

Object.assign(window, { numeroFatturaDaNomeFile, caricaPdfFatture, scegliPdfFattura, pulsantePdfFattura,
  aggiornaContoPdfMancanti, scegliPdfConferma, azzeraPdfConferma, confermaPdfCoerente, caricaPdfConferma });
