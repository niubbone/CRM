// =======================================================================
// === LISTA PROFORMA EMESSE (VERSIONE ROBUSTA) ===
// === VERSIONE: 3.4 FINALE ===
// === Data: 10 Febbraio 2026 - Ore 19:00 ===
// === FIX: Pulsante PDF + Campo Pagato salvato correttamente ===
// === Container: 'proforma-list-container' (NON 'proforma-lista-container') ===
// === 7 Protezioni Anti-Stuck + Retry + Safety Timeout ===
// =======================================================================

// Cache persistente delle liste (js/cache-liste.js). Se questo file arriva più
// nuovo di index.html (cache HTTP nei minuti dopo un deploy) l'aiutante può non
// esserci: allora si carica come prima, direttamente dal server.
function _crmCacheListe() {
  return window.crmCache || {
    carica: async (o) => {
      o.caricamento();
      try { o.mostra(await o.scarica()); } catch (e) { o.errore(e); }
    }
  };
}

/**
 * Carica l'elenco completo delle proforma e lo mostra.
 * Si apre subito con l'ultima lettura salvata (js/cache-liste.js) e va al
 * server solo se è vecchia, se c'è stata una scrittura o se lo chiedi con
 * Aggiorna. Timeout, nuovo tentativo su pagina d'errore di Google e
 * cronometro sono nello strato comune del fetch in index.html.
 * @param {object} [opzioni] - { forzato: true } rilegge anche se la cache è fresca
 */
async function loadProformaList(opzioni) {
  const container = document.getElementById('proforma-list-container');
  if (!container) {
    console.error('❌ CRITICO: Container proforma-list-container non trovato nel DOM');
    return;
  }

  const API_URL = window.CONFIG?.APPS_SCRIPT_URL
    || (typeof CONFIG !== 'undefined' ? CONFIG.APPS_SCRIPT_URL : '');

  return _crmCacheListe().carica({
    chiave: 'proforma',
    contenitore: 'proforma-list-container',
    forzato: !!(opzioni && opzioni.forzato),
    aggiorna: () => loadProformaList({ forzato: true }),

    caricamento: () => {
      container.innerHTML = '<div class="loading">⏳ Caricamento proforma...</div>';
    },

    scarica: async (opzioniFetch) => {
      if (!API_URL) {
        throw new Error('API URL non disponibile - CONFIG non caricato correttamente');
      }
      // Sempre l'elenco completo: il backend legge comunque tutto il foglio,
      // e tutti i filtri (cliente, anno, stato) si applicano in locale.
      const response = await fetch(`${API_URL}?action=get_proforma_list`, { cache: 'no-cache', ...(opzioniFetch || {}) });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      const result = await response.json();
      if (!result.success) {
        throw new Error(result.error || 'Errore caricamento proforma (success=false)');
      }
      return result.data || [];
    },

    mostra: renderProformaList,

    errore: (error) => {
      let suggestion = 'Verifica la connessione internet e riprova.';
      if (error.name === 'CrmTimeout' || error.name === 'CrmRispostaNonValida') {
        suggestion = 'Il backend Google è lento o sovraccarico in questo momento.';
      } else if (error.message.includes('CONFIG')) {
        suggestion = 'Ricarica la pagina (CTRL+F5) per ricaricare la configurazione.';
      } else if (error.message.includes('HTTP')) {
        suggestion = 'Errore del server. Controlla i log di Google Apps Script.';
      }

      container.innerHTML = `
        <div class="error-state" style="padding: 20px; text-align: center;">
          <div style="font-size: 48px; margin-bottom: 12px;">⚠️</div>
          <div style="font-weight: bold; margin-bottom: 8px;">Errore caricamento proforma</div>
          <div style="font-size: 14px; color: #666; margin-bottom: 8px;">${error.message}</div>
          <div style="font-size: 12px; color: #999; margin-bottom: 16px;">${suggestion}</div>
          <button class="btn-primary btn-small" onclick="loadProformaList()" style="margin-top: 12px;">
            🔄 Riprova
          </button>
        </div>
      `;
    }
  });
}

/**
 * Renderizza lista proforma
 * VERSIONE ROBUSTA con protezioni contro errori di rendering
 * ✅ v3.2: Salva dati globali e popola filtro anno
 */
function renderProformaList(proformeList) {
  console.log('🎨 renderProformaList() chiamata', {
    isArray: Array.isArray(proformeList),
    length: proformeList?.length,
    firstItem: proformeList?.[0]
  });
  
  const container = document.getElementById('proforma-list-container');
  if (!container) {
    console.error('❌ CRITICO: Container proforma-list-container non trovato in renderProformaList');
    return;
  }
  
  // ✅ v3.2: Salva dati globali per filtri locali
  window.allProformeData = proformeList || [];
  
  // ✅ v3.2: Popola dropdown anni DOPO aver salvato i dati
  populateAnnoFilter();
  
  // Applica filtri locali (anno e stato)
  const filteredList = applyLocalFilters(window.allProformeData);
  
  // PROTEZIONE 1: Verifica array vuoto o null
  if (!filteredList || filteredList.length === 0) {
    console.log('ℹ️ Nessuna proforma da mostrare (dopo filtri)');
    container.innerHTML = `
      <div class="empty-state" style="padding: 40px; text-align: center;">
        <div style="font-size: 48px; margin-bottom: 16px;">📄</div>
        <p style="font-weight: bold; margin-bottom: 8px;">Nessuna proforma trovata</p>
        <p style="color: #666;">Prova a modificare i filtri</p>
      </div>
    `;
    return;
  }
  
  try {
    // PROTEZIONE 2: Rendering con try-catch per ogni card
    const html = filteredList.map((proforma, index) => {
      try {
        const badgeClass = proforma.stato === 'Fatturata' ? 'badge-success' : 
                          proforma.stato === 'Pagata' ? 'badge-success' : 'badge-warning';
        
        const dataFormatted = formatDateItalian(proforma.data);
        const importoFormatted = formatCurrency(proforma.importo);
        const clienteEscaped = (proforma.cliente || '').replace(/'/g, "\\'");

        // ✅ v3.2: Layout compatto come Cattura2.png
        return `
          <div class="proforma-card">
            <div class="proforma-header" style="display: flex; justify-content: space-between; align-items: center; padding: 12px 16px; border-bottom: 1px solid #e9ecef;">
              <div style="display: flex; align-items: center; gap: 12px;">
                <span style="font-weight: bold; font-size: 16px;">${proforma.nProforma || 'N/A'}</span>
                <span class="badge ${badgeClass}">${proforma.stato || 'Proforma'}</span>
                ${proforma.sezionale === 'C' ? '<span title="Sezionale C: senza ritenuta e senza 4%" style="background:#ede7f6;color:#6f42c1;border-radius:10px;padding:2px 10px;font-size:12px;font-weight:600;">Sez. C</span>' : ''}
              </div>
              <div style="text-align: right;">
                <div style="font-size: 14px; color: #6c757d; margin-bottom: 4px;">${dataFormatted}</div>
                <div style="font-weight: bold; font-size: 18px; color: #28a745;">${importoFormatted}</div>
              </div>
            </div>
            
            <div class="proforma-body" style="padding: 12px 16px;">
              <div class="proforma-info" style="display: flex; align-items: center; margin-bottom: 8px;">
                <span class="info-icon" style="margin-right: 8px;">👤</span>
                <span style="font-weight: 500;">${proforma.cliente || 'Cliente non specificato'}</span>
              </div>
              ${proforma.stato !== 'Fatturata' && proforma.stato !== 'Pagata' ? (() => {
                // Esito dell'invio (13/11/2026): se non risulta partita c'è «Reinvia email» qui sotto.
                const e = (proforma.emailInviata || '').toString();
                const ok = /^Inviata/.test(e);
                return `<div style="font-size:13px;margin-bottom:6px;color:${ok ? '#198754' : '#dc3545'};">
                  <i class="fas ${ok ? 'fa-envelope-circle-check' : 'fa-triangle-exclamation'}"></i>
                  ${ok ? e.replace(/</g, '&lt;') : (e ? e.replace(/</g, '&lt;') : 'Email non risulta inviata')}
                </div>`;
              })() : ''}

              ${proforma.stato === 'Fatturata' || proforma.stato === 'Pagata' ? `
                <div style="padding-top: 8px; border-top: 1px solid #e9ecef; margin-top: 8px; font-size: 13px; color: #6c757d;">
                  Fattura: ${proforma.numeroFattura || 'N/A'}
                  ${proforma.dataFattura ? ` (${formatDateItalian(proforma.dataFattura)})` : ''}
                </div>
              ` : ''}
            </div>
            
            ${proforma.stato !== 'Fatturata' && proforma.stato !== 'Pagata' ? `
              <div class="proforma-actions" style="padding: 12px 16px; border-top: 1px solid #e9ecef;">
                <div style="display: flex; gap: 8px; flex-wrap: wrap;">
                  ${proforma.pdfFileId ? `
                    <a href="https://drive.google.com/file/d/${proforma.pdfFileId}/view" target="_blank"
                       style="flex:0 0 auto;background:#28a745;color:white;border:none;padding:10px 16px;border-radius:6px;font-size:14px;font-weight:500;cursor:pointer;text-align:center;text-decoration:none;display:inline-flex;align-items:center;gap:6px;justify-content:center;">
                      <i class="fas fa-file-pdf"></i> PDF
                    </a>
                  ` : ''}
                  <button onclick="openAggiungiVociModal('${proforma.nProforma}','${clienteEscaped}',${JSON.stringify(String(proforma.causale||'')).replace(/&/g,'&amp;').replace(/"/g,'&quot;')},${!!proforma.forfettario},0,'${proforma.sezionale === 'C' ? 'C' : ''}')" style="flex:1;min-width:120px;background:#007bff;color:#fff;border:none;padding:10px 16px;border-radius:6px;font-size:14px;font-weight:500;cursor:pointer;display:inline-flex;align-items:center;gap:6px;justify-content:center;">
                    <i class="fas fa-pen"></i> Modifica
                  </button>
                  ${proforma.pdfFileId ? `
                    <button onclick="reinviaEmailProforma('${proforma.nProforma}')" style="flex:1;min-width:120px;background:#28a745;color:#fff;border:none;padding:10px 16px;border-radius:6px;font-size:14px;font-weight:500;cursor:pointer;display:inline-flex;align-items:center;gap:6px;justify-content:center;">
                      <i class="fas fa-paper-plane"></i> Invia email
                    </button>
                  ` : ''}
                  <button class="btn-primary btn-small" onclick="openFatturaModal('${proforma.nProforma}')" style="flex:2;display:inline-flex;align-items:center;gap:6px;justify-content:center;">
                    <i class="fas fa-file-invoice"></i> Emetti Fattura
                  </button>
                  <button onclick="eliminaProformaCard('${proforma.nProforma}')" style="flex:0 0 auto;background:#dc3545;color:#fff;border:none;padding:10px 14px;border-radius:6px;font-size:14px;font-weight:500;cursor:pointer;" title="Elimina proforma">
                    <i class="fas fa-trash"></i>
                  </button>
                </div>
              </div>
            ` : proforma.pdfFileId ? `
              <div class="proforma-actions" style="padding: 12px 16px; border-top: 1px solid #e9ecef;">
                <a href="https://drive.google.com/file/d/${proforma.pdfFileId}/view" target="_blank" 
                   style="width: 100%; 
                          background: #28a745; 
                          color: white; 
                          border: none; 
                          padding: 10px 16px; 
                          border-radius: 6px; 
                          font-size: 14px; 
                          font-weight: 500;
                          cursor: pointer;
                          text-align: center; 
                          text-decoration: none; 
                          display: inline-flex;
                          align-items: center;
                          justify-content: center;
                          transition: background 0.2s ease;">
                  📄 Visualizza PDF
                </a>
              </div>
            ` : ''}
          </div>
        `;
      } catch (cardError) {
        console.error(`❌ Errore rendering card ${index}:`, cardError, proforma);
        return `
          <div class="proforma-card" style="border-left: 3px solid #dc3545;">
            <div class="proforma-body">
              <div style="color: #dc3545;">⚠️ Errore rendering proforma: ${proforma.nProforma || index}</div>
            </div>
          </div>
        `;
      }
    }).join('');
    
    container.innerHTML = html;
    console.log('✅ Rendering completato:', proformeList.length, 'proforma renderizzate');
    
  } catch (error) {
    console.error('❌ ERRORE CRITICO in renderProformaList:', error);
    container.innerHTML = `
      <div class="error-state" style="padding: 20px; text-align: center;">
        <div style="font-size: 48px; margin-bottom: 12px;">⚠️</div>
        <div style="font-weight: bold; margin-bottom: 8px;">Errore rendering lista proforma</div>
        <div style="font-size: 12px; color: #999; margin-bottom: 16px;">${error.message}</div>
        <button class="btn-primary btn-small" onclick="loadProformaList()">
          🔄 Ricarica
        </button>
      </div>
    `;
  }
}

/**
 * Apre modal per emissione fattura
 */
function openFatturaModal(nProforma) {
  console.log('📄 Apertura modal fattura per proforma:', nProforma);
  
  const modal = document.getElementById('fatturaModal');
  if (!modal) {
    console.error('❌ Modal fattura non trovato');
    alert('Errore: modal fattura non trovato nel DOM');
    return;
  }
  
  document.getElementById('fattura-proforma-number').textContent = nProforma;
  document.getElementById('fattura-n-proforma-hidden').value = nProforma;
  const numeroInput = document.getElementById('fattura-numero-input');
  numeroInput.value = '';
  numeroInput.dataset.proposto = '';
  if (window.azzeraPdfConferma) window.azzeraPdfConferma();
  // numero proposto nel sezionale della proforma (C = senza ritenuta e 4%)
  const pf = (window.allProformeData || []).find(p => p.nProforma === nProforma);
  const sezionale = pf && pf.sezionale === 'C' ? 'C' : 'A';
  const notaSez = document.getElementById('fattura-sezionale-nota');
  if (notaSez) notaSez.style.display = sezionale === 'C' ? 'inline-block' : 'none';
  if (window.proponiNumeroFattura) window.proponiNumeroFattura(numeroInput, sezionale);
  
  // ✅ v3.3: Inizializza data fattura con oggi
  const dataFatturaInput = document.getElementById('fattura-data-input');
  if (dataFatturaInput) {
    const oggi = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
    dataFatturaInput.value = oggi;
  }
  
  // ✅ v3.3: Deseleziona checkbox pagato
  const pagatoCheckbox = document.getElementById('fattura-pagato-checkbox');
  if (pagatoCheckbox) {
    pagatoCheckbox.checked = false;
  }
  
  document.getElementById('fattura-numero-input').focus();
  modal.classList.add('active');
}

/**
 * Chiude modal fattura
 */
function closeFatturaModal() {
  const modal = document.getElementById('fatturaModal');
  if (modal) {
    modal.classList.remove('active');
  }
}

/**
 * Salva numero fattura
 */
async function saveNumeroFattura(event) {
  event.preventDefault();
  
  const nProforma = document.getElementById('fattura-n-proforma-hidden').value;
  const numeroFattura = document.getElementById('fattura-numero-input').value.trim();
  
  if (!numeroFattura) {
    alert('⚠️ Inserisci il numero fattura');
    return;
  }
  if (window.confermaPdfCoerente && !window.confermaPdfCoerente(numeroFattura)) return;
  
  // ✅ v3.3: Leggi checkbox pagato e data fattura
  const pagatoCheckbox = document.getElementById('fattura-pagato-checkbox');
  const dataFatturaInput = document.getElementById('fattura-data-input');
  
  const pagato = pagatoCheckbox ? pagatoCheckbox.checked : false;
  const dataFattura = dataFatturaInput ? dataFatturaInput.value : '';
  
  const submitBtn = document.getElementById('fattura-submit-btn');
  const originalText = submitBtn.textContent;
  submitBtn.disabled = true;
  submitBtn.textContent = '⏳ Salvataggio...';
  
  try {
    const API_URL = window.CONFIG?.APPS_SCRIPT_URL || '';
    if (!API_URL) {
      throw new Error('API URL non configurato');
    }
    
    // ✅ v3.3: Aggiungi parametri pagato e data_fattura
    let url = `${API_URL}?action=update_numero_fattura&n_proforma=${encodeURIComponent(nProforma)}&numero_fattura=${encodeURIComponent(numeroFattura)}&pagato=${pagato}`;
    
    if (dataFattura && dataFattura.trim() !== '') {
      url += `&data_fattura=${encodeURIComponent(dataFattura)}`;
    }
    
    console.log('💾 Salvataggio fattura:', { nProforma, numeroFattura, pagato, dataFattura });
    
    const response = await fetch(url);
    const result = await response.json();
    
    if (!result.success) {
      throw new Error(result.error || 'Errore salvataggio fattura');
    }
    
    console.log('✅ Fattura salvata con successo');
    window.markTabDirty && window.markTabDirty('proforma');
    window.markTabDirty && window.markTabDirty('fatture');
    let conferma = `✅ Fattura ${numeroFattura} registrata per proforma ${nProforma}${pagato ? ' (Pagata)' : ''}`;
    if (result.pacchetto) {
      conferma += `\n📦 Creato il pacchetto ${result.pacchetto.id_pacchetto} (${result.pacchetto.ore_totali} h)`;
      window.markTabDirty && window.markTabDirty('vendite');
    }
    if (window.caricaPdfConferma) {
      submitBtn.textContent = '⏳ Salvataggio PDF...';
      conferma += await window.caricaPdfConferma(numeroFattura);
    }
    if (result.avviso_pacchetto) conferma += `\n\n⚠️ ${result.avviso_pacchetto}`;
    alert(conferma);
    closeFatturaModal();
    if (result.pacchetto && window.proponiTimesheetInAttesa) {
      await window.proponiTimesheetInAttesa(result.pacchetto);
    }
    loadProformaList(); // Ricarica lista
    
  } catch (error) {
    console.error('❌ Errore saveNumeroFattura:', error);
    alert('❌ Errore: ' + error.message);
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = originalText;
  }
}

/**
 * Filtra proforma per cliente
 */
/**
 * ✅ v3.2: Popola dropdown anni con anni disponibili nelle proforma
 */
function populateAnnoFilter() {
  const annoFilter = document.getElementById('filter-anno-proforma');
  if (!annoFilter) {
    console.warn('⚠️ Dropdown filter-anno-proforma non trovato');
    return;
  }
  
  const proformeList = window.allProformeData || [];
  
  // Estrai anni unici dalle proforma (formato "N/YYYY")
  const anniSet = new Set();
  proformeList.forEach(p => {
    if (p.nProforma && p.nProforma.includes('/')) {
      const anno = p.nProforma.split('/')[1];
      if (anno && !isNaN(anno)) {
        anniSet.add(parseInt(anno));
      }
    }
  });
  
  // Ordina anni decrescente
  const anniOrdinati = Array.from(anniSet).sort((a, b) => b - a);
  
  console.log('📅 Anni disponibili:', anniOrdinati);
  
  // Popola dropdown
  const currentValue = annoFilter.value; // Salva selezione corrente
  
  annoFilter.innerHTML = '<option value="">Tutti gli anni</option>';
  anniOrdinati.forEach(anno => {
    const option = document.createElement('option');
    option.value = anno;
    option.textContent = anno;
    annoFilter.appendChild(option);
  });
  
  // Ripristina selezione se possibile
  if (currentValue && anniOrdinati.includes(parseInt(currentValue))) {
    annoFilter.value = currentValue;
  }
  
  console.log(`✅ Dropdown anni popolato: ${anniOrdinati.length} anni`);
}

/**
 * Applica i filtri locali (cliente, anno e stato) alla lista proforma
 */
function applyLocalFilters(proformeList) {
  if (!proformeList || proformeList.length === 0) return [];

  const clienteFilter = document.getElementById('filter-cliente-proforma');
  const annoFilter = document.getElementById('filter-anno-proforma');
  const statoFilter = document.getElementById('filter-stato-proforma');

  const clienteCercato = clienteFilter ? clienteFilter.value.trim().toLowerCase() : '';
  const annoSelezionato = annoFilter ? annoFilter.value : '';
  const statoSelezionato = statoFilter ? statoFilter.value : '';

  let filtered = proformeList;

  // Filtra per cliente: basta una parte del nome, maiuscole indifferenti.
  // Vale anche il nome attuale in anagrafica (clienteAttuale), così le
  // proforma emesse prima che il cliente fosse rinominato non spariscono.
  if (clienteCercato) {
    filtered = filtered.filter(p =>
      (p.cliente || '').toLowerCase().includes(clienteCercato) ||
      (p.clienteAttuale || '').toLowerCase().includes(clienteCercato));
  }

  // Filtra per anno
  if (annoSelezionato && annoSelezionato.trim() !== '') {
    filtered = filtered.filter(p => {
      if (!p.nProforma || !p.nProforma.includes('/')) return false;
      const anno = p.nProforma.split('/')[1];
      return anno === annoSelezionato;
    });
    console.log(`  → Dopo filtro anno ${annoSelezionato}: ${filtered.length} proforma`);
  }
  
  // Filtra per stato
  if (statoSelezionato && statoSelezionato.trim() !== '') {
    filtered = filtered.filter(p => p.stato === statoSelezionato);
    console.log(`  → Dopo filtro stato ${statoSelezionato}: ${filtered.length} proforma`);
  }
  
  return filtered;
}

/**
 * Filtra lista proforma per cliente — in locale, come anno e stato.
 * Va al server solo se l'elenco non è ancora mai stato caricato.
 */
function filterProformaList() {
  if (window.allProformeData) {
    renderProformaList(window.allProformeData);
  } else {
    loadProformaList();
  }
}

/**
 * Filtra lista proforma localmente (anno e stato) — senza nuova richiesta al server
 */
function filterProformaLocal() {
  if (window.allProformeData) {
    renderProformaList(window.allProformeData);
  }
}

/**
 * Formatta data in italiano in modo robusto
 * VERSIONE 3.1 - Gestione migliorata date verbose con timezone
 */
function formatDateItalian(dateStr) {
  if (!dateStr) return 'Data non disponibile';
  
  try {
    // CASO 1: Se già in formato dd/MM/yyyy, restituisci così com'è
    if (typeof dateStr === 'string' && dateStr.match(/^\d{2}\/\d{2}\/\d{4}$/)) {
      return dateStr;
    }
    
    // CASO 2: Se in formato ISO yyyy-MM-dd, converti
    if (typeof dateStr === 'string' && dateStr.match(/^\d{4}-\d{2}-\d{2}/)) {
      const parts = dateStr.split('T')[0].split('-');
      return `${parts[2]}/${parts[1]}/${parts[0]}`;
    }
    
    // CASO 3: Formato verbose con timezone (es: "Thu Jan 01 2026 00:00:00 GMT+0100 (Ora standard...)")
    // Questo è il problema principale - estraiamo PRIMA con regex
    if (typeof dateStr === 'string' && dateStr.includes('GMT')) {
      const match = dateStr.match(/(\w{3})\s+(\w{3})\s+(\d{1,2})\s+(\d{4})/);
      if (match) {
        const months = {
          'Jan': '01', 'Feb': '02', 'Mar': '03', 'Apr': '04',
          'May': '05', 'Jun': '06', 'Jul': '07', 'Aug': '08',
          'Sep': '09', 'Oct': '10', 'Nov': '11', 'Dec': '12'
        };
        const day = match[3].padStart(2, '0'); // Assicura 2 cifre
        const month = months[match[2]];
        const year = match[4];
        return `${day}/${month}/${year}`;
      }
    }
    
    // CASO 4: Prova conversione generica a Date object
    const date = new Date(dateStr);
    
    // Verifica che sia una data valida
    if (isNaN(date.getTime())) {
      console.warn('⚠️ Data non valida:', dateStr);
      return 'Data non valida';
    }
    
    // Formatta in italiano
    return date.toLocaleDateString('it-IT', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  } catch(e) {
    console.error('❌ Errore formattazione data:', e, dateStr);
    return 'Errore data';
  }
}

/**
 * Formatta valuta
 */
function formatCurrency(value) {
  if (!value && value !== 0) return '€ 0,00';
  
  const num = typeof value === 'number' ? value : parseFloat(value);
  if (isNaN(num)) return '€ 0,00';
  
  return new Intl.NumberFormat('it-IT', {
    style: 'currency',
    currency: 'EUR'
  }).format(num);
}

/**
 * Popola filtro clienti
 */
function populateProformaClientFilter() {
  const datalist = document.getElementById('filter-cliente-proforma-list');
  if (!datalist || !window.clients) return;

  datalist.innerHTML = '';
  window.clients.forEach(cliente => {
    const option = document.createElement('option');
    option.value = typeof cliente === 'string' ? cliente : cliente.name;
    datalist.appendChild(option);
  });
}

// =======================================================================
// === ESPOSIZIONE FUNZIONI SU WINDOW (ACCESSIBILI GLOBALMENTE) ===
// =======================================================================

window.loadProformaList = loadProformaList;
window.renderProformaList = renderProformaList;
window.openFatturaModal = openFatturaModal;
window.closeFatturaModal = closeFatturaModal;
window.saveNumeroFattura = saveNumeroFattura;
window.filterProformaList = filterProformaList;
window.filterProformaLocal = filterProformaLocal;
window.populateProformaClientFilter = populateProformaClientFilter;

/**
 * Resetta tutti i filtri proforma e mostra la lista completa
 */
function resetProformaFilters() {
  console.log('🔄 Reset filtri proforma');
  
  // Reset dropdown clienti
  const clienteFilter = document.getElementById('filter-cliente-proforma');
  if (clienteFilter) clienteFilter.value = '';
  
  // Reset dropdown anno
  const annoFilter = document.getElementById('filter-anno-proforma');
  if (annoFilter) annoFilter.value = '';
  
  // Reset dropdown stato
  const statoFilter = document.getElementById('filter-stato-proforma');
  if (statoFilter) statoFilter.value = '';
  
  filterProformaList();
}

// Espone resetProformaFilters globalmente
window.resetProformaFilters = resetProformaFilters;

console.log('✅ proforma-list.js caricato - funzioni esposte su window');

// =======================================================================
// === INIZIALIZZAZIONE AUTOMATICA ===
// =======================================================================

document.addEventListener('DOMContentLoaded', function() {
  console.log('🚀 DOMContentLoaded - inizializzazione proforma-list');

  // Event listener per chiudere modal cliccando fuori
  const fatturaModal = document.getElementById('fatturaModal');
  if (fatturaModal) {
    fatturaModal.addEventListener('click', function(e) {
      if (e.target === fatturaModal) {
        closeFatturaModal();
      }
    });
    console.log('✅ Event listener modal fattura configurato');
  } else {
    console.warn('⚠️ Modal fattura non trovato in DOM');
  }

});

// =======================================================================
// === AGGIUNGI VOCI A PROFORMA ESISTENTE ===
// =======================================================================

let _aggiungiVociState = { nProforma: null, cliente: null, importoCorrente: 0 };

window.openAggiungiVociModal = async function(nProforma, cliente, causale, forfettario, importoCorrente, sezionale) {
  _aggiungiVociState = { nProforma, cliente, causale: causale || '', importoCorrente: parseFloat(importoCorrente) || 0 };

  document.getElementById('aggiorna-proforma-numero').textContent = nProforma;
  document.getElementById('aggiorna-proforma-info').innerHTML =
    `Cliente: <strong>${cliente}</strong>`;
  document.getElementById('aggiorna-causale').value = causale || '';
  document.getElementById('aggiorna-forfettario').checked = !!forfettario;
  document.getElementById('aggiorna-sezionale-c').checked = sezionale === 'C';
  document.getElementById('aggiorna-proforma-info-box').style.display = 'none';
  document.getElementById('aggiorna-cliente-fallback').style.display = 'none';
  document.getElementById('aggiorna-cliente-override').value = '';
  document.getElementById('aggiorna-proforma-btn').disabled = false;
  document.getElementById('aggiorna-send-email').checked = false;

  // Popola datalist clienti per eventuale selezione override
  const dl = document.getElementById('aggiorna-cliente-override-list');
  dl.innerHTML = '';
  (window.clients || []).forEach(c => {
    const opt = document.createElement('option');
    opt.value = typeof c === 'string' ? c : (c.name || c.Nome_Cliente || c.nome || '');
    dl.appendChild(opt);
  });

  const listDiv = document.getElementById('aggiorna-voci-list');
  listDiv.innerHTML = '<p style="color:#6c757d;text-align:center;padding:20px;">⏳ Caricamento voci disponibili...</p>';
  document.getElementById('aggiungiVociModal').style.display = 'flex';

  try {
    const url = `${CONFIG.APPS_SCRIPT_URL}?action=get_timesheet_da_fatturare&cliente=${encodeURIComponent(cliente)}`;
    const res  = await fetch(url);
    const data = await res.json();
    if (!data.success) throw new Error(data.error || 'Errore caricamento');

    const items = data.timesheet || [];
    if (items.length === 0) {
      listDiv.innerHTML = '<p style="color:#6c757d;text-align:center;padding:20px;">Nessun intervento "Da fatturare" disponibile per questo cliente.</p>';
      return;
    }

    listDiv.innerHTML = `
      <table style="width:100%;border-collapse:collapse;font-size:13px;">
        <thead><tr style="background:#f8f9fa;">
          <th style="padding:8px;width:32px;"></th>
          <th style="padding:8px;text-align:left;">Data</th>
          <th style="padding:8px;text-align:left;">Descrizione</th>
          <th style="padding:8px;text-align:center;">Ore</th>
          <th style="padding:8px;text-align:right;">€</th>
        </tr></thead>
        <tbody>
          ${items.map(t => `
            <tr style="border-bottom:1px solid #f0f0f0;" class="aggiorna-voce-row">
              <td style="padding:8px;text-align:center;">
                <input type="checkbox" class="aggiorna-voce-cb" data-rowindex="${t.idIntervento || t.rowIndex}" data-costo="${t.costo||0}" onchange="aggiornaVociSelezione()">
              </td>
              <td style="padding:8px;white-space:nowrap;">${t.dataItaliana||t.data||'—'}</td>
              <td style="padding:8px;">${t.descrizione||'—'}</td>
              <td style="padding:8px;text-align:center;">${t.ore||0}h</td>
              <td style="padding:8px;text-align:right;">€ ${parseFloat(t.costo||0).toFixed(2)}</td>
            </tr>`).join('')}
        </tbody>
      </table>`;
  } catch(err) {
    listDiv.innerHTML = `<p style="color:#dc3545;text-align:center;padding:20px;">❌ ${err.message}</p>`;
  }
};

window.aggiornaVociSelezione = function() {
  const checked = document.querySelectorAll('.aggiorna-voce-cb:checked');
  const infoBox = document.getElementById('aggiorna-proforma-info-box');

  if (checked.length > 0) {
    const addedCost = Array.from(checked).reduce((sum, cb) => sum + parseFloat(cb.dataset.costo||0), 0);
    infoBox.style.display = 'block';
    infoBox.innerHTML = `Voci selezionate: <strong>${checked.length}</strong> &nbsp;|&nbsp; Importo aggiunto: <strong>+ € ${addedCost.toFixed(2)}</strong>`;
  } else {
    infoBox.style.display = 'none';
  }
};

window.confermAAggiungiVoci = async function() {
  const checked      = Array.from(document.querySelectorAll('.aggiorna-voce-cb:checked'));
  const rowIndexes   = checked.map(cb => encodeURIComponent(cb.dataset.rowindex)).join(',');
  const sendEmail    = document.getElementById('aggiorna-send-email').checked;
  const forfettario  = document.getElementById('aggiorna-forfettario').checked;
  const sezionaleC   = document.getElementById('aggiorna-sezionale-c').checked;
  const causale      = document.getElementById('aggiorna-causale').value.trim();
  const clienteOverride = document.getElementById('aggiorna-cliente-override').value.trim();

  const btn = document.getElementById('aggiorna-proforma-btn');
  btn.disabled = true;
  btn.textContent = '⏳ Salvataggio...';

  try {
    let url = `${CONFIG.APPS_SCRIPT_URL}?action=modifica_proforma`
      + `&n_proforma=${encodeURIComponent(_aggiungiVociState.nProforma)}`
      + `&forfettario=${forfettario}`
      + `&sezionale=${sezionaleC ? 'C' : ''}`
      + `&causale=${encodeURIComponent(causale)}`
      + `&send_email=${sendEmail}`;
    if (rowIndexes)      url += `&timesheet_ids=${rowIndexes}`;
    if (clienteOverride) url += `&cliente_override=${encodeURIComponent(clienteOverride)}`;

    const res  = await fetch(url);
    const data = await res.json();

    // Cliente non trovato: mostra sezione selezione nel modal
    if (!data.success && data.errorCode === 'CLIENT_NOT_FOUND') {
      document.getElementById('aggiorna-cliente-fallback').style.display = 'block';
      document.getElementById('aggiorna-cliente-fallback-msg').textContent =
        `Il cliente "${data.clientName}" non è stato trovato nel CRM (probabilmente rinominato). Seleziona il cliente corrispondente e clicca di nuovo "Salva modifiche".`;
      btn.disabled = false;
      btn.textContent = '✅ Salva modifiche';
      return;
    }

    if (!data.success) throw new Error(data.error);

    closeAggiungiVociModal();
    let msg = `✅ Proforma ${data.nProforma} aggiornata!\nNuovo totale: € ${data.nuovoTotale}`;
    if (data.forfettario) msg += '\nCliente forfettario: ritenuta = 0';
    if (data.sezionale === 'C') msg += '\nSezionale C: senza ritenuta e senza 4%';
    if (data.vociAggiunte > 0) msg += `\nVoci aggiunte: ${data.vociAggiunte}`;
    alert(msg);
    if (window.allProformeData !== undefined) loadProformaList();
  } catch(err) {
    btn.disabled = false;
    btn.textContent = '✅ Salva modifiche';
    alert('❌ Errore: ' + err.message);
  }
};

window.closeAggiungiVociModal = function() {
  document.getElementById('aggiungiVociModal').style.display = 'none';
};

window.eliminaProformaCard = async function(nProforma) {
  if (!confirm(`Eliminare definitivamente la proforma ${nProforma}?\n\nIl PDF verrà spostato nel cestino Drive e le voci timesheet torneranno disponibili.\nQuesta operazione non può essere annullata.`)) return;

  const API_URL = window.CONFIG?.APPS_SCRIPT_URL || '';
  if (!API_URL) { alert('❌ API URL non configurato'); return; }

  try {
    const res  = await fetch(`${API_URL}?action=elimina_proforma&n_proforma=${encodeURIComponent(nProforma)}`);
    const data = await res.json();
    if (!data.success) throw new Error(data.error || 'Errore eliminazione');
    loadProformaList();
  } catch(err) {
    alert('❌ ' + err.message);
  }
};

window.reinviaEmailProforma = async function(nProforma) {
  if (!confirm(`Inviare nuovamente la proforma ${nProforma} via email al cliente?`)) return;

  const API_URL = window.CONFIG?.APPS_SCRIPT_URL || '';
  if (!API_URL) { alert('❌ API URL non configurato'); return; }

  try {
    const res  = await fetch(`${API_URL}?action=reinvia_email_proforma&n_proforma=${encodeURIComponent(nProforma)}`);
    const data = await res.json();
    if (!data.success) throw new Error(data.error || 'Errore invio email');
    alert(`✅ Email inviata per proforma ${nProforma}`);
  } catch(err) {
    alert('❌ ' + err.message);
  }
};
