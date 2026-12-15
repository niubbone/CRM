// ========================================
// VENDITE TAB - JavaScript  
// Versione: 2.0 - Aggiunto supporto Fatturazione Canoni
// ========================================

// getAPIUrl() è lazy: viene chiamata al momento di ogni fetch, non all'avvio.
// I moduli ES6 (config.js via main.js) sono defer e girano DOPO i regular
// script, quindi "const API_URL = getAPIUrl()" all'avvio leggerebbe CONFIG
// non ancora impostato e userebbe sempre la URL di fallback.
const getAPIUrl = () => {
    if (typeof window !== 'undefined' && window.CONFIG && window.CONFIG.APPS_SCRIPT_URL) {
        return window.CONFIG.APPS_SCRIPT_URL;
    }
    if (typeof CONFIG !== 'undefined' && CONFIG.APPS_SCRIPT_URL) {
        return CONFIG.APPS_SCRIPT_URL;
    }
    return 'https://script.google.com/macros/s/AKfycbxodRCMoPa9VW2nphsazv8Ux72mebjCSKd48c0HKoCOsrG5Z-ZJFyzCWHt6qhCgPxkU/exec';
};
let scadenzeData = null;

// Costanti fatturazione (sincronizzate con backend)
const CANONE_FATTURAZIONE = {
    DA_FATTURARE: 'Da fatturare',
    PROFORMATO: 'Proformato',
    FATTURATO: 'Fatturato',
    PREZZO_DA_DEFINIRE: 'Prezzo da definire'
};

function initVenditeTab() {
    loadVenditaClienti();
    setVenditaDefaultDate();
    switchVenditeSection('scadenze');
}

// =======================================================================
// === NAVIGAZIONE VENDITE ===
// =======================================================================

let currentVenditeSection = 'pacchetti';
// Traccia se il riepilogo di ogni sezione è già stato caricato
const riepilogoLoaded = { pacchetti: false, canoni: false, ktools: false, firme: false, qodnet: false, ferrari: false, contratti: false, incassi: false };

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

function switchVenditeSection(section) {
    // Aggiorna nav cards
    ['pacchetti','canoni','ktools','firme','scadenze','qodnet','ferrari','contratti','incassi'].forEach(s => {
        const card = document.getElementById(`vnav-${s}`);
        if (card) card.classList.toggle('active', s === section);
    });

    // Mostra/nascondi pannelli
    ['pacchetti','canoni','ktools','firme','scadenze','qodnet','ferrari','contratti','incassi'].forEach(s => {
        const panel = document.getElementById(`vendite-section-${s}`);
        if (panel) panel.style.display = s === section ? '' : 'none';
    });

    currentVenditeSection = section;

    // Carica dati necessari
    if (section === 'scadenze') {
        loadScadenze();
    } else if (section !== 'scadenze') {
        // Auto-carica il riepilogo se non ancora fatto
        if (!riepilogoLoaded[section]) {
            switchVenditeSubtab(section, 'riepilogo');
        }
    }
}

function switchVenditeSubtab(section, subtab) {
    const subtabs = ['nuovo', 'riepilogo', 'controlli', 'provvigioni', 'riscontro'];
    subtabs.forEach(st => {
        const content = document.getElementById(`vsub-${section}-${st}-content`);
        const btn     = document.getElementById(`vsub-${section}-${st}`);
        if (content) content.style.display = st === subtab ? '' : 'none';
        if (btn)     btn.classList.toggle('active', st === subtab);
    });

    // Carica dati la prima volta che si apre il riepilogo
    if (subtab === 'riepilogo' && !riepilogoLoaded[section]) {
        riepilogoLoaded[section] = true;
        if (section === 'pacchetti') loadStoricoPackages();
        // Canoni e K-Tools leggono gli stessi dati (get_canoni_riepilogo): se l'altra sezione li ha
        // già letti basta ridisegnare
        if (section === 'canoni' || section === 'ktools') {
            const altra = section === 'canoni' ? 'ktools' : 'canoni';
            if (riepilogoLoaded[altra]) filterCanoni(); else loadCanoniRiepilogo();
        }
        if (section === 'firme')     loadFirmeRiepilogo();
        if (section === 'qodnet')    loadQodnetRiepilogo();
        if (section === 'ferrari')   loadFerrariRiepilogo();
        if (section === 'contratti') loadContrattiRiepilogo();
        if (section === 'incassi')   loadIncassi();
    }

    // QODNET: i pagamenti letti dalla posta stanno in cima al riscontro
    if (subtab === 'riscontro' && section === 'qodnet' && window.QodnetRiscontro) {
        QodnetRiscontro.caricaPagamenti();
    }

    // QODNET: Servizi e Provvigioni leggono gli stessi dati
    if (subtab === 'provvigioni' && section === 'qodnet') {
        riepilogoLoaded.qodnet = true;
        if (qodnetDati) renderQodnetProvvigioni(); else loadQodnetRiepilogo();
    }

    // La vista controlli si ricarica sempre (lo stato cambia man mano che registri)
    if (subtab === 'controlli' && section === 'canoni') {
        loadControlliDaFare();
    }
}

function setVenditaDefaultDate() {
    const today = new Date().toISOString().split('T')[0];
    const dateInput = document.getElementById('venditaDataInizio');
    if (dateInput) {
        dateInput.value = today;
    }
}

async function loadVenditaClienti() {
    try {
        const input = document.getElementById('venditaCliente');
        const datalist = document.getElementById('vendita_client_list');
        
        if (!input || !datalist) return;
        
        input.value = '';
        input.placeholder = 'Caricamento...';
        datalist.innerHTML = '';
        
        const response = await fetch(`${getAPIUrl()}?action=get_data`);
        const result = await response.json();
        
        if (!result || !result.clients) {
            throw new Error('Nessun dato clienti disponibile');
        }
        
        const clientsList = result.clients;
        
        if (clientsList.length > 0) {
            clientsList.sort((a, b) => {
                const nameA = (typeof a === 'string' ? a : (a.name || '')).toLowerCase();
                const nameB = (typeof b === 'string' ? b : (b.name || '')).toLowerCase();
                return nameA.localeCompare(nameB);
            });
            
            datalist.innerHTML = '';
            
            clientsList.forEach(cliente => {
                const option = document.createElement('option');
                const clienteName = typeof cliente === 'string' ? cliente : (cliente.name || '');
                option.value = clienteName;
                datalist.appendChild(option);
            });
            
            input.placeholder = 'Cerca o seleziona cliente...';
        } else {
            input.placeholder = 'Nessun cliente disponibile';
        }
    } catch (error) {
        console.error('Errore caricamento clienti vendite:', error);
        const input = document.getElementById('venditaCliente');
        if (input) {
            input.placeholder = 'Errore caricamento';
        }
    }
}

async function loadScadenze(opzioni) {
    const container = document.getElementById('scadenzeContainer');
    if (!container) return;

    return _crmCacheListe().carica({
        chiave: 'vendite_scadenze',
        contenitore: 'scadenzeContainer',
        forzato: !!(opzioni && opzioni.forzato),
        aggiorna: () => loadScadenze({ forzato: true }),

        caricamento: () => {
            container.innerHTML = '<div class="loading-scadenze">Caricamento scadenze...</div>';
        },

        scarica: async (opzioniFetch) => {
            // Le due chiamate sono lente (GAS): partono in parallelo per dimezzare l'attesa.
            const [result, controlli] = await Promise.all([
                fetch(`${getAPIUrl()}?action=get_scadenze&giorni=90`, opzioniFetch).then(r => r.json()),
                fetchControlliDaFare(opzioniFetch).catch(() => null)
            ]);
            if (!result.success) {
                throw new Error(result.error || 'Errore sconosciuto');
            }
            return { scadenze: result.data, controlli: controlli };
        },

        // Se i controlli non sono arrivati la risposta è incompleta: si mostra
        // ma non si salva, altrimenti per 5 minuti sembrerebbe «nessun controllo».
        salvabile: (dati) => dati.controlli !== null,

        mostra: (dati) => {
            scadenzeData = dati.scadenze;
            controlliDaFareData = dati.controlli || [];
            renderScadenze(scadenzeData);
        },

        errore: (error) => {
            container.innerHTML = `
            <div class="empty-state">
                <div class="empty-state-icon">⚠️</div>
                <div>Errore caricamento scadenze</div>
                <div style="font-size: 12px; margin-top: 8px; color: #999;">${error.message}</div>
            </div>
        `;
        }
    });
}

function renderScadenze(data) {
    const container = document.getElementById('scadenzeContainer');
    if (!container) return;
    
    const canoniScaduti = data.tutti.filter(p => 
        p.tipoProdotto === 'CANONE' && 
        p.giorniMancanti < 0 && 
        (p.stato === 'ATTIVO' || p.stato === 'Attivo')
    );
    
    const altreScadenze = data.tutti.filter(p => 
        !(p.tipoProdotto === 'CANONE' && p.giorniMancanti < 0)
    );
    
    container.innerHTML = '';
    container.className = 'scadenze-list';

    // Sezione Controlli periodici da fare (in cima: azionabili subito)
    if (controlliDaFareData && controlliDaFareData.length > 0) {
        const sezControlli = document.createElement('div');
        sezControlli.style.marginBottom = '30px';

        const titleControlli = document.createElement('h3');
        titleControlli.innerHTML = '<i class="fas fa-clipboard-check" style="color:#fd7e14;margin-right:6px;"></i>Controlli da fare';
        titleControlli.style.color = '#fd7e14';
        titleControlli.style.marginBottom = '15px';
        sezControlli.appendChild(titleControlli);

        const bodyControlli = document.createElement('div');
        bodyControlli.innerHTML = controlliDaFareGroupedHtml(controlliDaFareData, 'sccdf', 'scadenze');
        sezControlli.appendChild(bodyControlli);

        container.appendChild(sezControlli);
    }

    // Sezione Canoni da Rinnovare (scaduti)
    if (canoniScaduti.length > 0) {
        const sezioneCanoni = document.createElement('div');
        sezioneCanoni.style.marginBottom = '30px';
        
        const titleCanoni = document.createElement('h3');
        titleCanoni.innerHTML = '<i class="fas fa-circle" style="color:#dc3545;font-size:0.65em;vertical-align:middle;margin-right:6px;"></i>Canoni da Rinnovare';
        titleCanoni.style.color = '#dc3545';
        titleCanoni.style.marginBottom = '15px';
        sezioneCanoni.appendChild(titleCanoni);
        
        canoniScaduti.forEach(canone => {
            const card = createScadenzaCard(canone, true);
            sezioneCanoni.appendChild(card);
        });
        
        container.appendChild(sezioneCanoni);
    }
    
    // Sezione Prossime Scadenze
    if (altreScadenze.length > 0) {
        const sezioneScadenze = document.createElement('div');
        
        const titleScadenze = document.createElement('h3');
        titleScadenze.textContent = '📅 Prossime Scadenze (90 giorni)';
        titleScadenze.style.color = '#007bff';
        titleScadenze.style.marginBottom = '15px';
        sezioneScadenze.appendChild(titleScadenze);
        
        altreScadenze.forEach(prodotto => {
            const card = createScadenzaCard(prodotto, false);
            sezioneScadenze.appendChild(card);
        });
        
        container.appendChild(sezioneScadenze);
    }
    
    const nessunControllo = !controlliDaFareData || controlliDaFareData.length === 0;
    if (canoniScaduti.length === 0 && altreScadenze.length === 0 && nessunControllo) {
        container.innerHTML = `
            <div class="empty-state">
                <div class="empty-state-icon">✅</div>
                <div>Nessun prodotto in scadenza</div>
                <div style="font-size: 12px; margin-top: 8px; color: #999;">Prossimi 90 giorni</div>
            </div>
        `;
    }
}

/**
 * Etichetta di fatturazione di un canone (standard, controlli, ISA):
 * Da fatturare → Proforma N → Fatturato N, pagata / non pagata (dal tab Fatture).
 * «non pagata» è il segnale per disdire invece di rinnovare.
 */
function fatturazioneCanone(c) {
    const numero = (c.nFattura || '').split(' del ')[0].trim();
    if (c.fatturazione === CANONE_FATTURAZIONE.FATTURATO) {
        if (c.pagato === false) return { testo: `Fattura ${numero} non pagata`, classe: 'badge-danger', titolo: 'Fattura non ancora incassata' };
        if (c.pagato === true)  return { testo: `Fattura ${numero} pagata`, classe: 'badge-success', titolo: 'Fattura incassata' };
        return { testo: numero ? `Fatturato ${numero}` : 'Fatturato', classe: 'badge-success', titolo: 'Fattura non trovata nel tab Fatture' };
    }
    if (c.fatturazione === CANONE_FATTURAZIONE.PROFORMATO) {
        return { testo: c.nProforma ? `Proforma ${c.nProforma}` : 'Proformato', classe: 'badge-info', titolo: 'Diventa «Fatturato» quando converti la proforma in fattura' };
    }
    return { testo: c.fatturazione || 'Da fatturare', classe: 'badge-warning', titolo: '' };
}

function createScadenzaCard(prodotto, isCanoneScaduto = false) {
    const card = document.createElement('div');
    
    let urgenzaClass = 'bassa';
    if (isCanoneScaduto) {
        urgenzaClass = 'scaduto';
    } else {
        urgenzaClass = prodotto.urgenza === 'ALTA' ? 'urgente' : 
                       prodotto.urgenza === 'MEDIA' ? 'media' : 'bassa';
    }
    
    card.className = `scadenza-card ${urgenzaClass}`;
    
    const id = prodotto.tipoProdotto === 'CANONE' ? prodotto.idCanone : prodotto.idFirma;
    const tipo = prodotto.tipoProdotto === 'CANONE' ? 'Canone' : 'Firma';
    const dataScadenza = new Date(prodotto.dataScadenza).toLocaleDateString('it-IT');
    
    let dettagli = '';
    if (prodotto.tipoProdotto === 'CANONE' && prodotto.descrizione) {
        dettagli = ` • ${prodotto.descrizione}`;
    } else if (prodotto.tipoProdotto === 'FIRMA') {
        dettagli = ` • ${prodotto.tipo}`;
    }
    
    let giorniText = '';
    if (isCanoneScaduto) {
        const giorniPassati = Math.abs(prodotto.giorniMancanti);
        giorniText = `Scaduto da ${giorniPassati} giorni`;
    } else {
        giorniText = `${prodotto.giorniMancanti} giorni`;
    }
    
    // Badge fatturazione per canoni (con numero e pagamento)
    let fatturazioneBadge = '';
    if (prodotto.tipoProdotto === 'CANONE' && prodotto.fatturazione) {
        const f = fatturazioneCanone(prodotto);
        fatturazioneBadge = `<span class="badge ${f.classe}" title="${f.titolo}">${f.testo}</span>`;
    }
    
    // Pulsanti fatturazione: portano alla proforma o alla fattura diretta vere,
    // dove il canone si può mettere insieme ai timesheet dello stesso cliente.
    // Un canone in proforma diventa Fatturato quando converti la proforma.
    let actionButtons = '';
    if (prodotto.tipoProdotto === 'CANONE' && prodotto.fatturazione === CANONE_FATTURAZIONE.DA_FATTURARE) {
        actionButtons = `
            <button class="btn-small btn-proforma" onclick="proformaDaCanone('${id}')" title="Apre la proforma del cliente con il canone già spuntato">
                <i class="fas fa-file"></i> Proforma
            </button>
            <button class="btn-small btn-fattura" onclick="fatturaDaCanone('${id}')" title="Apre la fattura diretta del cliente con il canone già spuntato">
                <i class="fas fa-receipt"></i> Fattura
            </button>
        `;
    }

    card.innerHTML = `
        <div class="scadenza-info">
            <div class="scadenza-id">
                ${tipo}: ${id}
                <span class="scadenza-urgenza urgenza-${isCanoneScaduto ? 'scaduto' : prodotto.urgenza.toLowerCase()}">
                    ${giorniText}
                </span>
                ${fatturazioneBadge}
            </div>
            <div class="scadenza-cliente">${prodotto.nomeCliente}</div>
            <div class="scadenza-data">Scadenza: ${dataScadenza}${dettagli}</div>
        </div>
        <div class="scadenza-actions">
            ${actionButtons}
            <button class="btn-rinnova" onclick="openRinnovoModal('${id}', '${prodotto.tipoProdotto}')">
                Rinnova
            </button>
        </div>
    `;
    
    return card;
}

// =======================================================================
// === MODAL VENDITA ===
// =======================================================================

function openVenditaModal(tipo) {
    const modal = document.getElementById('venditaModal');
    const form = document.getElementById('venditaForm');
    
    if (!modal || !form) return;
    
    form.reset();
    setVenditaDefaultDate();
    
    const tipoInput = document.getElementById('tipoVendita');
    if (tipoInput) tipoInput.value = tipo;
    
    const modalTitle = document.getElementById('modalVenditaTitle');
    const tipoFirmaGroup = document.getElementById('venditaTipoFirmaGroup');
    const oreGroup = document.getElementById('venditaOreGroup');
    const oreInput = document.getElementById('venditaOreTotali');
    const durataGroup = document.getElementById('venditaDurataGroup');
    const durataLabel = document.getElementById('venditaDurataLabel');
    const durataInput = document.getElementById('venditaDurataAnni');
    const descrizioneGroup = document.getElementById('venditaDescrizioneGroup');
    const descrizioneLabel = document.getElementById('venditaDescrizioneLabel');
    const noteGroup = document.getElementById('venditaNoteGroup');
    const controlliGroup = document.getElementById('venditaControlliGroup');
    const controlliCheck = document.getElementById('venditaControlliCheck');
    const controlliDettagli = document.getElementById('venditaControlliDettagli');

    // Reset ISA e importo a ogni apertura (l'importo lo calcola ISA da listino e sconti)
    const isaGroup = document.getElementById('venditaIsaGroup');
    const importoGroup = document.getElementById('venditaImportoGroup');
    if (isaGroup) isaGroup.style.display = 'none';
    if (importoGroup) importoGroup.style.display = 'block';
    const prezzoDaDefinireGroup = document.getElementById('venditaPrezzoDaDefinireGroup');
    if (prezzoDaDefinireGroup) prezzoDaDefinireGroup.style.display = (tipo === 'canone' || tipo === 'ktools') ? 'flex' : 'none';
    const ktoolsGroup = document.getElementById('venditaKtoolsGroup');
    if (ktoolsGroup) ktoolsGroup.style.display = tipo === 'ktools' ? 'block' : 'none';
    togglePrezzoDaDefinire();

    // Reset stato controlli periodici a ogni apertura
    if (controlliCheck) controlliCheck.checked = false;
    if (controlliDettagli) controlliDettagli.style.display = 'none';
    if (controlliGroup) controlliGroup.style.display = 'none';

    if (tipo === 'pacchetto') {
        if (modalTitle) modalTitle.textContent = '📦 Nuovo Pacchetto Ore';
        if (tipoFirmaGroup) tipoFirmaGroup.style.display = 'none';
        if (oreGroup) oreGroup.style.display = 'block';
        if (oreInput) { oreInput.required = true; oreInput.value = ''; }
        if (durataGroup) durataGroup.style.display = 'none';
        if (descrizioneGroup) descrizioneGroup.style.display = 'block';
        if (descrizioneLabel) descrizioneLabel.textContent = 'Descrizione';
        if (noteGroup) noteGroup.style.display = 'none';
    } else if (tipo === 'canone') {
        if (modalTitle) modalTitle.textContent = '📅 Nuovo Canone';
        if (tipoFirmaGroup) tipoFirmaGroup.style.display = 'none';
        if (oreGroup) oreGroup.style.display = 'none';
        if (oreInput) oreInput.required = false;
        if (durataGroup) durataGroup.style.display = 'block';
        if (durataLabel) durataLabel.textContent = 'Durata (anni)';
        if (durataInput) durataInput.value = 1;
        if (descrizioneGroup) descrizioneGroup.style.display = 'block';
        if (descrizioneLabel) descrizioneLabel.textContent = 'Descrizione';
        if (noteGroup) noteGroup.style.display = 'none';
        if (controlliGroup) controlliGroup.style.display = 'block';
    } else if (tipo === 'ktools') {
        if (modalTitle) modalTitle.textContent = '🧰 K-Tools';
        if (tipoFirmaGroup) tipoFirmaGroup.style.display = 'none';
        if (oreGroup) oreGroup.style.display = 'none';
        if (oreInput) oreInput.required = false;
        if (durataGroup) durataGroup.style.display = 'none';   // un anno dalla data di inizio (backend: scadenzaKtools_)
        if (durataInput) durataInput.value = 1;
        if (descrizioneGroup) descrizioneGroup.style.display = 'block';
        if (descrizioneLabel) descrizioneLabel.textContent = 'Descrizione';
        if (noteGroup) noteGroup.style.display = 'none';
    } else if (tipo === 'isa') {
        if (modalTitle) modalTitle.textContent = '⚖️ ISA Studio Legale';
        if (tipoFirmaGroup) tipoFirmaGroup.style.display = 'none';
        if (oreGroup) oreGroup.style.display = 'none';
        if (oreInput) oreInput.required = false;
        if (durataGroup) durataGroup.style.display = 'none';
        if (durataInput) durataInput.value = 1;
        if (descrizioneGroup) descrizioneGroup.style.display = 'block';
        if (descrizioneLabel) descrizioneLabel.textContent = 'Descrizione (vuota = scritta in automatico, con canone, avvio e sconti)';
        if (noteGroup) noteGroup.style.display = 'none';
        if (isaGroup) isaGroup.style.display = 'block';
        if (importoGroup) importoGroup.style.display = 'none';
        aggiornaTotaleIsa();
    } else if (tipo === 'firma') {
        if (modalTitle) modalTitle.textContent = '✍️ Nuova Firma Digitale';
        if (tipoFirmaGroup) tipoFirmaGroup.style.display = 'block';
        if (oreGroup) oreGroup.style.display = 'none';
        if (oreInput) oreInput.required = false;
        if (durataGroup) durataGroup.style.display = 'block';
        if (durataLabel) durataLabel.textContent = 'Durata (anni)';
        if (durataInput) durataInput.value = 3;
        if (descrizioneGroup) descrizioneGroup.style.display = 'none';
        if (noteGroup) noteGroup.style.display = 'block';
    }
    // titolare della firma (15/12/2026): solo per le firme, vuoto a ogni apertura
    const titolareGroup = document.getElementById('venditaTitolareGroup');
    if (titolareGroup) titolareGroup.style.display = tipo === 'firma' ? 'block' : 'none';
    ['venditaTitolare', 'venditaTitolareCf', 'venditaTitolarePiva', 'venditaTitolareNascita'].forEach(id => {
        const el = document.getElementById(id); if (el) el.value = '';
    });
    
    modal.classList.add('active');
}

// ISA: totale del primo anno = (canone − sconto) + (avvio − sconto avvio); al rinnovo solo il canone
function letturaIsa() {
    const v = id => parseFloat((document.getElementById(id)?.value || '0').replace(',', '.')) || 0;
    const r = { listino: v('venditaIsaListino'), sconto: v('venditaIsaSconto'),
                avvio: v('venditaIsaAvvio'), scontoAvvio: v('venditaIsaScontoAvvio') };
    r.gratuito = !!document.getElementById('venditaIsaGratuito')?.checked;
    r.canone = r.listino - r.sconto;
    r.avvioNetto = r.avvio - r.scontoAvvio;
    r.totale = r.gratuito ? 0 : r.canone + r.avvioNetto;
    return r;
}

// Stessa regola del backend (scadenzaIsa_): il primo 30/09 dopo la data di inizio
function scadenzaIsa(dataIso) {
    const d = dataIso ? new Date(dataIso + 'T00:00:00') : new Date();
    const s = new Date(d.getFullYear(), 8, 30);
    if (s <= d) s.setFullYear(s.getFullYear() + 1);
    return s;
}

function aggiornaTotaleIsa() {
    if (document.getElementById('tipoVendita')?.value !== 'isa') return;   // non toccare gli altri moduli
    const r = letturaIsa();
    const euro = n => '€ ' + n.toFixed(2).replace('.', ',');
    const box = document.getElementById('venditaIsaRiepilogo');
    const importo = document.getElementById('venditaImporto');
    // il campo è required: per un periodo gratuito ci va comunque un valore (il backend mette 0)
    if (importo) importo.value = r.gratuito ? '0.01' : (r.totale > 0 ? r.totale.toFixed(2) : '');
    if (!box) return;
    const scad = scadenzaIsa(document.getElementById('venditaDataInizio')?.value)
        .toLocaleDateString('it-IT');
    const errore = r.sconto > r.listino || r.scontoAvvio > r.avvio || r.sconto < 0 || r.scontoAvvio < 0;
    box.innerHTML = errore
        ? '<span style="color:#dc3545;">Uno sconto è più alto del prezzo.</span>'
        : (r.gratuito
            ? `Primo periodo, fino al ${scad}: <strong>gratuito</strong>`
            : `Primo periodo, fino al ${scad}: canone <strong>${euro(r.canone)}</strong>`
              + (r.avvio > 0 ? ` + avvio <strong>${euro(r.avvioNetto)}</strong>` : '')
              + ` = <strong>${euro(r.totale)}</strong> + IVA`)
          + `<br>Dal rinnovo (01/10 – 30/09): <strong>${euro(r.canone)}</strong> l'anno + IVA`;
}

// Canone «Prezzo da definire» (primi clienti K-Tools, listino da fare): il prezzo si mette dopo
// dalla card del canone («Imposta prezzo»)
function prezzoDaDefinire() {
    return ['canone', 'ktools'].includes(document.getElementById('tipoVendita')?.value)
        && !!document.getElementById('venditaPrezzoDaDefinire')?.checked;
}

function togglePrezzoDaDefinire() {
    const importo = document.getElementById('venditaImporto');
    if (!importo) return;
    const daDefinire = prezzoDaDefinire();
    importo.required = !daDefinire;
    importo.disabled = daDefinire;
    if (daDefinire) importo.value = '';
}

function closeVenditaModal() {
    const modal = document.getElementById('venditaModal');
    if (modal) modal.classList.remove('active');
}

async function submitVendita(e) {
    e.preventDefault();
    
    const tipo = document.getElementById('tipoVendita').value;
    const cliente = document.getElementById('venditaCliente').value;
    const descrizione = document.getElementById('venditaDescrizione').value;
    const importo = document.getElementById('venditaImporto').value;
    const dataInizio = document.getElementById('venditaDataInizio').value;
    const durataAnni = document.getElementById('venditaDurataAnni').value;
    const oreTotali = document.getElementById('venditaOreTotali')?.value;
    
    if (!cliente || cliente.trim() === '' || cliente === 'Seleziona cliente...') {
        alert('⚠️ Seleziona un cliente');
        return;
    }
    
    if ((!importo || importo <= 0) && !prezzoDaDefinire()) {
        alert('⚠️ Inserisci un importo valido');
        return;
    }
    
    if (tipo === 'pacchetto' && (!oreTotali || oreTotali <= 0)) {
        alert('⚠️ Inserisci il numero di ore del pacchetto');
        return;
    }
    
    const submitBtn = document.getElementById('venditaSubmitBtn');
    const originalText = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = 'Creazione in corso...';
    
    try {
        let action = '';
        const nomeCliente = cliente.trim();
        let params = `cliente=${encodeURIComponent(nomeCliente)}&cliente_nome=${encodeURIComponent(nomeCliente)}&importo=${importo}&data_inizio=${dataInizio}`;
        
        if (tipo === 'pacchetto') {
            action = 'insert_pacchetto';
            params += `&ore_totali=${oreTotali}&descrizione=${encodeURIComponent(descrizione)}`;
        } else if (tipo === 'canone') {
            action = 'insert_canone';
            params += `&descrizione=${encodeURIComponent(descrizione)}&durata_anni=${durataAnni}`;
            if (prezzoDaDefinire()) params += '&prezzo_da_definire=1';

            // Controlli periodici: canone di tipo CONTROLLI con N slot da tracciare
            const controlliCheck = document.getElementById('venditaControlliCheck');
            if (controlliCheck && controlliCheck.checked) {
                const nControlli = document.getElementById('venditaNControlli')?.value || 2;
                const etichette = document.getElementById('venditaEtichetteControlli')?.value || '';
                params += `&tipo=CONTROLLI&n_controlli=${encodeURIComponent(nControlli)}`;
                if (etichette.trim() !== '') {
                    params += `&etichette=${encodeURIComponent(etichette)}`;
                }
            }
        } else if (tipo === 'ktools') {
            action = 'insert_canone';
            const codiceWki = (document.getElementById('venditaKtoolsCodiceWki')?.value || '').trim();
            params += `&tipo=KTOOLS&descrizione=${encodeURIComponent(descrizione)}&durata_anni=${durataAnni}`
                + `&codice_wki=${encodeURIComponent(codiceWki)}`;
            if (prezzoDaDefinire()) params += '&prezzo_da_definire=1';
        } else if (tipo === 'isa') {
            action = 'insert_canone';
            const r = letturaIsa();
            if (r.sconto > r.listino || r.scontoAvvio > r.avvio || r.sconto < 0 || r.scontoAvvio < 0) {
                throw new Error('Uno sconto è più alto del prezzo');
            }
            const codiceWki = (document.getElementById('venditaIsaCodiceWki')?.value || '').trim();
            params += `&tipo=ISA&durata_anni=1&descrizione=${encodeURIComponent(descrizione)}`
                + `&listino=${r.listino}&sconto=${r.sconto}&avvio=${r.avvio}&sconto_avvio=${r.scontoAvvio}`
                + `&codice_wki=${encodeURIComponent(codiceWki)}`
                + (r.gratuito ? '&gratuito=1' : '');
        } else if (tipo === 'firma') {
            action = 'insert_firma';
            const tipoFirma = document.getElementById('venditaTipoFirma').value;
            const note = document.getElementById('venditaNote')?.value || '';
            const val = id => (document.getElementById(id)?.value || '').trim();
            params += `&tipo=${tipoFirma}&durata_anni=${durataAnni}&note=${encodeURIComponent(note)}`
                + `&titolare=${encodeURIComponent(val('venditaTitolare'))}`
                + `&cf_titolare=${encodeURIComponent(val('venditaTitolareCf'))}`
                + `&piva_titolare=${encodeURIComponent(val('venditaTitolarePiva'))}`
                + `&nascita_titolare=${encodeURIComponent(val('venditaTitolareNascita'))}`;
        }
        
        const response = await fetch(`${getAPIUrl()}?action=${action}&${params}`);
        const result = await response.json();
        
        if (result.success) {
            window.markTabDirty && window.markTabDirty('vendite');
            if (tipo === 'pacchetto') {
                closeVenditaModal();
                document.getElementById('venditaForm').reset();
                await proponiTimesheetInAttesa(result);
                showProformaFromPacchettoModal(result);
                loadScadenze();
            } else {
                alert('✅ Vendita creata con successo!');
                closeVenditaModal();
                document.getElementById('venditaForm').reset();
                loadScadenze();
            }
        } else {
            throw new Error(result.error || 'Errore sconosciuto');
        }
        
    } catch (error) {
        console.error('Errore submit vendita:', error);
        alert('❌ Errore: ' + error.message);
    } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = originalText;
    }
}

// =======================================================================
// === FATTURAZIONE CANONE DALLA CARD SCADENZE ===
// =======================================================================

/** Aspetta che compaia la checkbox del canone e la spunta */
async function spuntaCanone_(selettore, trova, aggiorna) {
    for (let t = 0; t < 60; t++) {
        const cb = [...document.querySelectorAll(selettore)].find(trova);
        if (cb) { cb.checked = true; aggiorna(); cb.scrollIntoView({ block: 'center' }); return true; }
        await new Promise(r => setTimeout(r, 250));
    }
    return false;
}

/** Tab Proforma con il cliente del canone e il canone già spuntato */
async function proformaDaCanone(canoneId) {
    const canone = scadenzeData?.tutti?.find(p => p.idCanone === canoneId);
    if (!canone) return alert('⚠️ Canone non trovato');
    window.switchTab && window.switchTab('proforma');
    document.getElementById('proforma_client_select').value = canone.nomeCliente;
    await window.loadTimesheetForClient();
    const ok = await spuntaCanone_('.timesheet-checkbox', cb => {
        const item = [...(window.currentTimesheetData || []), ...(window.currentCanoniData || [])][parseInt(cb.dataset.index)];
        return item && item.idCanone === canoneId;
    }, () => window.updateSelection());
    if (!ok) alert(`⚠️ Il canone ${canoneId} non è tra le voci da fatturare di ${canone.nomeCliente}`);
}

/** Fattura diretta con il cliente del canone e il canone già spuntato */
async function fatturaDaCanone(canoneId) {
    const canone = scadenzeData?.tutti?.find(p => p.idCanone === canoneId);
    if (!canone) return alert('⚠️ Canone non trovato');
    window.switchTab && window.switchTab('fatture');
    window.openNuovaFatturaModal();
    document.getElementById('nf-cliente').value = canone.nomeCliente;
    await caricaVociFatturaDiretta();
    const ok = await spuntaCanone_('.nf-voce-cb', cb => {
        const item = [..._nfVociData.timesheet, ..._nfVociData.canoni][parseInt(cb.dataset.index)];
        return item && item.idCanone === canoneId;
    }, () => aggiornaSelezioneVoci());
    if (!ok) alert(`⚠️ Il canone ${canoneId} non è tra le voci da fatturare di ${canone.nomeCliente}`);
    document.getElementById('nf-numero')?.focus();
}

// =======================================================================
// === MODAL RINNOVO ===
// =======================================================================

function openRinnovoModal(id, tipo) {
    const modal = document.getElementById('rinnovoModal');
    if (!modal) return;
    
    const rinnovoIdInput = document.getElementById('rinnovoId');
    const rinnovoTipoInput = document.getElementById('rinnovoTipo');
    if (rinnovoIdInput) rinnovoIdInput.value = id;
    if (rinnovoTipoInput) rinnovoTipoInput.value = tipo;
    
    let prodotto = null;

    // 1) Prova nei prodotti in scadenza (vista Scadenze)
    if (scadenzeData && scadenzeData.tutti) {
        prodotto = scadenzeData.tutti.find(p => {
            if (tipo === 'CANONE') return p.idCanone === id;
            else return p.idFirma === id;
        });
    }

    // 2) Fallback nei dati del Riepilogo: il pulsante Rinnova può essere premuto
    //    anche per canoni/firme NON in scadenza entro 90 giorni (assenti da scadenzeData)
    if (!prodotto && tipo === 'CANONE' && Array.isArray(canoniData)) {
        const c = canoniData.find(x => x.idCanone === id);
        if (c) prodotto = {
            idCanone: c.idCanone, nomeCliente: c.nomeCliente, descrizione: c.descrizione,
            importo: c.importo, dataScadenza: c.dataScadenza, tipoProdotto: 'CANONE',
            tipo: c.tipo, isa: c.isa, importoRinnovo: c.importoRinnovo
        };
    }
    if (!prodotto && tipo !== 'CANONE' && Array.isArray(firmeData)) {
        const f = firmeData.find(x => x.idFirma === id);
        if (f) prodotto = {
            idFirma: f.idFirma, nomeCliente: f.nomeCliente, tipo: f.tipo,
            importo: f.importo, dataScadenza: f.dataScadenza
        };
    }

    if (!prodotto && window.currentProdottoRinnovo) {
        prodotto = window.currentProdottoRinnovo;
    }

    if (!prodotto) {
        alert('⚠️ Prodotto non trovato');
        return;
    }
    
    const clienteNome = document.getElementById('rinnovoClienteNome');
    const dettagli = document.getElementById('rinnovoDettagli');
    const tipoFirmaGroup = document.getElementById('rinnovoTipoFirmaGroup');
    const descrizione = document.getElementById('rinnovoDescrizione');
    const tipoFirma = document.getElementById('rinnovoTipoFirma');
    const importo = document.getElementById('rinnovoImporto');
    const noteGroup = document.getElementById('rinnovoNoteGroup');
    
    if (clienteNome) clienteNome.textContent = prodotto.nomeCliente;

    // dataScadenza può essere già "gg/mm/aaaa" (riepilogo) o Date/ISO (scadenze)
    let dataScadenza = '—';
    if (typeof prodotto.dataScadenza === 'string' && /^\d{1,2}\/\d{1,2}\/\d{4}$/.test(prodotto.dataScadenza)) {
        dataScadenza = prodotto.dataScadenza;
    } else if (prodotto.dataScadenza) {
        const d = new Date(prodotto.dataScadenza);
        if (!isNaN(d.getTime())) dataScadenza = d.toLocaleDateString('it-IT');
    }
    let dettagliText = `${tipo === 'CANONE' ? 'Canone' : 'Firma'} • Scadenza: ${dataScadenza}`;
    
    // ISA: al rinnovo niente avvio (si propone canone − sconto) e la descrizione si
    // riscrive col periodo nuovo se la lasci vuota
    const isIsa = tipo === 'CANONE' && (prodotto.tipo || '').toUpperCase() === 'ISA';
    if (descrizione) descrizione.placeholder = isIsa ? 'Vuota = scritta in automatico per il nuovo anno' : '';

    if (tipo === 'CANONE') {
        if (descrizione) descrizione.value = isIsa ? '' : (prodotto.descrizione || '');
        if (tipoFirmaGroup) tipoFirmaGroup.style.display = 'none';
        if (noteGroup) noteGroup.style.display = 'none';
        if (prodotto.descrizione) dettagliText += ` • ${prodotto.descrizione}`;
    } else {
        if (tipoFirma) tipoFirma.value = prodotto.tipo || 'Token';
        if (tipoFirmaGroup) tipoFirmaGroup.style.display = 'block';
        if (noteGroup) noteGroup.style.display = 'block';
        dettagliText += ` • ${prodotto.tipo}`;
    }
    
    if (dettagli) dettagli.textContent = dettagliText;
    // il prezzo scritto con «Modifica» per il prossimo rinnovo, se c'è
    const daCanone = tipo === 'CANONE' && Array.isArray(canoniData) ? canoniData.find(x => x.idCanone === id) : null;
    const nuovoPrezzo = parseFloat(prodotto.importoRinnovo || (daCanone && daCanone.importoRinnovo)) || 0;
    if (importo) importo.value = (isIsa && prodotto.isa) ? prodotto.isa.importoRinnovo : (nuovoPrezzo || prodotto.importo || '');
    if (!isIsa && nuovoPrezzo && dettagli) dettagli.textContent += ` • Nuovo prezzo dal rinnovo: € ${nuovoPrezzo.toFixed(2)} (prima € ${parseFloat(prodotto.importo || 0).toFixed(2)})`;
    if (isIsa && dettagli) dettagli.textContent += ' • ISA: rinnovo senza avvio';
    
    modal.classList.add('active');
}

function closeRinnovoModal() {
    const modal = document.getElementById('rinnovoModal');
    if (modal) modal.classList.remove('active');
}

async function submitRinnovo(e) {
    e.preventDefault();
    
    const id = document.getElementById('rinnovoId').value;
    const tipo = document.getElementById('rinnovoTipo').value;
    const importo = document.getElementById('rinnovoImporto').value;
    
    const submitBtn = document.getElementById('rinnovoSubmitBtn');
    const originalText = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = 'Rinnovo in corso...';
    
    try {
        let action = '';
        let params = '';
        
        if (tipo === 'CANONE') {
            action = 'rinnova_canone';
            const descrizione = document.getElementById('rinnovoDescrizione').value;
            params = `canone_id=${encodeURIComponent(id)}`;
            if (descrizione) params += `&descrizione=${encodeURIComponent(descrizione)}`;
            if (importo) params += `&importo=${importo}`;
        } else {
            action = 'rinnova_firma';
            const tipoFirma = document.getElementById('rinnovoTipoFirma').value;
            const note = document.getElementById('rinnovoNote')?.value || '';
            params = `firma_id=${encodeURIComponent(id)}&tipo=${tipoFirma}`;
            if (importo) params += `&importo=${importo}`;
            if (note) params += `&note=${encodeURIComponent(note)}`;
        }
        
        const response = await fetch(`${getAPIUrl()}?action=${action}&${params}`);
        const result = await response.json();
        
        if (result.success) {
            window.markTabDirty && window.markTabDirty('vendite');
            alert('✅ Rinnovo completato con successo!');
            closeRinnovoModal();
            loadScadenze();
            // Aggiorna anche il riepilogo attualmente rilevante (altrimenti resta vecchio)
            if (tipo === 'CANONE') {
                if (typeof loadCanoniRiepilogo === 'function') loadCanoniRiepilogo();
            } else {
                if (typeof loadFirmeRiepilogo === 'function') loadFirmeRiepilogo();
            }
        } else {
            throw new Error(result.error || 'Errore sconosciuto');
        }
        
    } catch (error) {
        console.error('Errore submit rinnovo:', error);
        alert('❌ Errore: ' + error.message);
    } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = originalText;
    }
}

// =======================================================================
// === PROFORMA DA PACCHETTO ===
// =======================================================================

function showProformaFromPacchettoModal(pacchettoData) {
    const modalHTML = `
        <div id="proformaFromPacchettoModal" class="modal active">
            <div class="modal-content" style="max-width: 500px;">
                <div class="modal-header">
                    <h2><i class="fas fa-file"></i> Genera Proforma</h2>
                    <button class="close-btn" onclick="closeProformaFromPacchettoModal()">✕</button>
                </div>
                <div class="modal-body">
                    <div class="info-banner" style="margin-bottom: 20px;">
                        ✅ Pacchetto <strong>${pacchettoData.id_pacchetto}</strong> creato con successo!
                    </div>
                    
                    <div style="background: #f8f9fa; padding: 15px; border-radius: 8px; margin-bottom: 20px;">
                        <div><strong>Cliente:</strong> ${pacchettoData.cliente}</div>
                        <div><strong>Ore:</strong> ${pacchettoData.ore_totali}h</div>
                        <div><strong>Importo:</strong> € ${pacchettoData.importo}</div>
                        <div><strong>Descrizione:</strong> ${pacchettoData.descrizione || '-'}</div>
                    </div>
                    
                    <div style="margin-bottom: 20px;">
                        <label style="display: flex; align-items: center; cursor: pointer;">
                            <input type="checkbox" id="applicaQuotaPacchetto" style="margin-right: 10px;">
                            <span>Applica quota integrativa 4%</span>
                        </label>
                        <label style="display: flex; align-items: center; cursor: pointer; margin-top: 8px;">
                            <input type="checkbox" id="sezionaleCPacchetto" style="margin-right: 10px;"
                                onchange="const q=document.getElementById('applicaQuotaPacchetto'); if (this.checked) q.checked=false; q.disabled=this.checked;">
                            <span>Sezionale C: senza ritenuta e senza 4% (fattura NN/C-AAAA)</span>
                        </label>
                    </div>
                    
                    <div style="display: flex; gap: 10px; justify-content: flex-end;">
                        <button class="btn-secondary" onclick="closeProformaFromPacchettoModal()">Salta</button>
                        <button class="btn-primary" onclick="generateProformaFromPacchetto('${pacchettoData.id_pacchetto}')"><i class="fas fa-file"></i> Genera Proforma</button>
                    </div>
                </div>
            </div>
        </div>
    `;
    
    const existingModal = document.getElementById('proformaFromPacchettoModal');
    if (existingModal) existingModal.remove();
    
    document.body.insertAdjacentHTML('beforeend', modalHTML);
}

function closeProformaFromPacchettoModal() {
    const modal = document.getElementById('proformaFromPacchettoModal');
    if (modal) modal.remove();
}

// =======================================================================
// === TIMESHEET IN ATTESA DEL PACCHETTO ===
// =======================================================================
// I timesheet «Scala da pacchetto» registrati senza un pacchetto attivo restano in
// «Errore pacchetto». Quando il pacchetto nasce (da Vendite o dalla fattura della
// proforma) il backend li elenca e qui si propone di scalarli subito.

/**
 * Mostra i timesheet in attesa e, su conferma, li scala nel pacchetto.
 * @param {{id_pacchetto, cliente, ore_totali, timesheet_in_attesa}} pacchetto
 * @return {Promise<void>} si risolve alla chiusura della finestra
 */
function proponiTimesheetInAttesa(pacchetto) {
    const righe = (pacchetto && pacchetto.timesheet_in_attesa) || [];
    if (!righe.length) return Promise.resolve();
    const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const totale = righe.reduce((s, r) => s + (parseFloat(r.ore) || 0), 0);

    return new Promise(resolve => {
        const vecchio = document.getElementById('timesheetAttesaModal');
        if (vecchio) vecchio.remove();
        document.body.insertAdjacentHTML('beforeend', `
            <div id="timesheetAttesaModal" class="modal active">
                <div class="modal-content" style="max-width: 560px;">
                    <div class="modal-header">
                        <h2><i class="fas fa-clock"></i> Ore da decidere</h2>
                        <button class="close-btn" data-azione="chiudi">✕</button>
                    </div>
                    <div class="modal-body">
                        <div class="info-banner" style="margin-bottom: 15px;">
                            ${esc(pacchetto.cliente || 'Il cliente')} ha <strong>${totale.toFixed(1)} h</strong> da decidere
                            (${righe.length} ${righe.length === 1 ? 'riga' : 'righe'}: ore oltre un pacchetto o senza pacchetto).
                            Vuoi scalarli dal pacchetto <strong>${esc(pacchetto.id_pacchetto)}</strong> (${esc(pacchetto.ore_totali)} h)?
                        </div>
                        <div style="max-height: 300px; overflow-y: auto; margin-bottom: 15px;">
                            ${righe.map(r => `
                                <label style="display: flex; gap: 10px; align-items: flex-start; padding: 8px; border-bottom: 1px solid #eee; cursor: pointer;">
                                    <input type="checkbox" class="ts-attesa-check" value="${esc(r.idIntervento)}" checked style="margin-top: 3px;">
                                    <span style="flex: 1;">
                                        <strong>${esc(r.data)}</strong> · ${esc(r.tipo)} · <strong>${(parseFloat(r.ore) || 0).toFixed(1)} h</strong>${r.extra ? ' <small style="color:#dc3545;">oltre il pacchetto</small>' : ''}
                                        ${r.descrizione ? `<br><small style="color:#666;">${esc(r.descrizione)}</small>` : ''}
                                    </span>
                                </label>`).join('')}
                        </div>
                        <div id="timesheetAttesaEsito" style="margin-bottom: 10px;"></div>
                        <div style="display: flex; gap: 10px; justify-content: flex-end;">
                            <button class="btn-secondary" data-azione="chiudi">Non ora</button>
                            <button class="btn-primary" data-azione="attribuisci"><i class="fas fa-check"></i> Scala dal pacchetto</button>
                        </div>
                    </div>
                </div>
            </div>`);

        const modal = document.getElementById('timesheetAttesaModal');
        const chiudi = () => { modal.remove(); resolve(); };
        modal.querySelectorAll('[data-azione="chiudi"]').forEach(b => b.addEventListener('click', chiudi));
        modal.querySelector('[data-azione="attribuisci"]').addEventListener('click', async (ev) => {
            const btn = ev.currentTarget;
            const esito = document.getElementById('timesheetAttesaEsito');
            const ids = [...modal.querySelectorAll('.ts-attesa-check:checked')].map(c => c.value);
            if (!ids.length) { esito.textContent = '⚠️ Seleziona almeno un timesheet'; return; }
            btn.disabled = true;
            btn.textContent = '⏳ Attribuzione...';
            try {
                const url = `${getAPIUrl()}?action=attribuisci_timesheet_pacchetto`
                    + `&id_pacchetto=${encodeURIComponent(pacchetto.id_pacchetto)}`
                    + `&timesheet_ids=${encodeURIComponent(ids.join(','))}`;
                const res = await (await fetch(url)).json();
                if (!res.success) throw new Error(res.error || 'Errore');
                window.markTabDirty && window.markTabDirty('vendite');
                const saltati = (res.esiti || []).filter(e => !e.ok);
                let msg = `✅ ${res.attribuiti} timesheet scalati da ${pacchetto.id_pacchetto}: ${res.oreScalate} h`;
                if (res.oreExtra) msg += ` (${res.oreExtra} h oltre il pacchetto: restano da decidere in una riga loro)`;
                if (saltati.length) msg += `\n⚠️ Saltati: ${saltati.map(e => `${e.id} (${e.motivo})`).join(', ')}`;
                alert(msg);
                chiudi();
            } catch (err) {
                esito.innerHTML = `<span style="color:#dc3545;">❌ ${esc(err.message)}</span>`;
                btn.disabled = false;
                btn.innerHTML = '<i class="fas fa-check"></i> Scala dal pacchetto';
            }
        });
    });
}
window.proponiTimesheetInAttesa = proponiTimesheetInAttesa;

async function generateProformaFromPacchetto(idPacchetto) {
    const sezC = document.getElementById('sezionaleCPacchetto')?.checked || false;
    const applicaQuota = !sezC && (document.getElementById('applicaQuotaPacchetto')?.checked || false);
    
    try {
        const response = await fetch(`${getAPIUrl()}?action=generate_proforma_pacchetto&id_pacchetto=${encodeURIComponent(idPacchetto)}&applica_quota=${applicaQuota}${sezC ? '&sezionale=C' : ''}`);
        const result = await response.json();
        
        if (result.success) {
            alert(result.avviso || `✅ Proforma ${result.n_proforma} generata con successo!`);
            closeProformaFromPacchettoModal();
        } else {
            throw new Error(result.error || 'Errore generazione proforma');
        }
    } catch (error) {
        console.error('Errore generazione proforma pacchetto:', error);
        alert('❌ Errore: ' + error.message);
    }
}

// =======================================================================
// === RIEPILOGO CANONI ===
// =======================================================================

let canoniData = [];
let canoniFilterTimer = null;

// =======================================================================
// === VISTA CONTROLLI DA FARE (subtab Canoni + dashboard Scadenze) ===
// =======================================================================

let controlliDaFareData = [];

function _escControllo(str) {
    return (str == null ? '' : String(str))
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

async function fetchControlliDaFare(opzioniFetch) {
    const response = await fetch(`${getAPIUrl()}?action=get_controlli_da_fare`, opzioniFetch);
    const result = await response.json();
    if (!result.success) throw new Error(result.error || 'Errore sconosciuto');
    controlliDaFareData = result.controlli || [];
    return controlliDaFareData;
}

// Loader per il subtab dedicato (Vendite → Canoni → Controlli da fare).
// Registrare un controllo è una scrittura: la cache risulta vecchia e la
// lista si rilegge da sola.
async function loadControlliDaFare(opzioni) {
    const container = document.getElementById('controlliDaFareContainer');
    if (!container) return;

    return _crmCacheListe().carica({
        chiave: 'vendite_controlli',
        contenitore: 'controlliDaFareContainer',
        forzato: !!(opzioni && opzioni.forzato),
        aggiorna: () => loadControlliDaFare({ forzato: true }),

        caricamento: () => {
            container.innerHTML = '<div class="loading-scadenze">Caricamento controlli...</div>';
        },

        scarica: fetchControlliDaFare,

        mostra: (controlli) => {
            controlliDaFareData = controlli;
            container.innerHTML = controlli.length
                ? `<div style="font-size:13px;color:#666;margin-bottom:10px;">${controlli.length} controllo/i da eseguire</div>`
                  + controlliDaFareGroupedHtml(controlli, 'cdf', 'canoni')
                : `<div class="empty-state"><div class="empty-state-icon">✅</div><div>Nessun controllo da fare</div></div>`;
        },

        errore: (error) => {
            container.innerHTML = `<div class="empty-state"><div class="empty-state-icon">⚠️</div><div>Errore: ${_escControllo(error.message)}</div></div>`;
        }
    });
}

// Raggruppa per cliente e restituisce l'HTML. prefix = namespace ID (evita
// collisioni fra subtab e dashboard); reloadKey = quale vista ricaricare dopo il salvataggio.
function controlliDaFareGroupedHtml(controlli, prefix, reloadKey) {
    const gruppi = {};
    controlli.forEach(c => {
        const k = c.nomeCliente || '—';
        if (!gruppi[k]) gruppi[k] = [];
        gruppi[k].push(c);
    });

    let html = '';
    Object.keys(gruppi).sort().forEach(cliente => {
        html += `<div style="margin-bottom:14px;">
            <div style="font-size:13px;font-weight:700;color:#0d6efd;margin-bottom:6px;padding:6px 10px;background:#e7f1ff;border-radius:6px;border-left:3px solid #0d6efd;">
                <i class="fas fa-user"></i> ${_escControllo(cliente)}
            </div>`;
        gruppi[cliente].forEach(c => { html += controlloDaFareCardHtml(c, prefix, reloadKey); });
        html += `</div>`;
    });
    return html;
}

function controlloDaFareCardHtml(c, prefix, reloadKey) {
    const oggiISO = new Date().toISOString().split('T')[0];
    const etichetta = c.etichetta || ('Controllo ' + c.nControllo);
    const scad = c.canoneScadenza ? `Canone in scadenza: ${c.canoneScadenza}` : '';
    return `
    <div class="controllo-slot" style="border:1px solid #e9ecef;border-radius:6px;padding:10px;margin-bottom:6px;">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;">
            <div>
                <strong style="font-size:13px;">${_escControllo(etichetta)}</strong>
                <div style="font-size:12px;color:#fd7e14;font-weight:600;">◷ Da fare</div>
                ${scad ? `<div style="font-size:12px;color:#777;">${scad}</div>` : ''}
            </div>
            <button class="btn btn-sm btn-primary" onclick="toggleCdfForm('${prefix}','${c.idControllo}')">
                <i class="fas fa-check"></i> Registra
            </button>
        </div>
        <div id="${prefix}-form-${c.idControllo}" style="display:none;margin-top:8px;">
            <input type="date" id="${prefix}-data-${c.idControllo}" value="${oggiISO}" style="width:100%;margin-bottom:6px;">
            <textarea id="${prefix}-report-${c.idControllo}" rows="3" placeholder="Report / note del controllo..." style="width:100%;margin-bottom:6px;"></textarea>
            <div style="display:flex;gap:6px;">
                <button class="btn btn-sm btn-success" onclick="submitCdf('${prefix}','${c.idControllo}','${reloadKey}')"><i class="fas fa-save"></i> Salva</button>
                <button class="btn btn-sm btn-secondary" onclick="document.getElementById('${prefix}-form-${c.idControllo}').style.display='none'">Annulla</button>
            </div>
        </div>
    </div>`;
}

function toggleCdfForm(prefix, id) {
    const form = document.getElementById(`${prefix}-form-${id}`);
    if (form) form.style.display = form.style.display === 'none' ? 'block' : 'none';
}

async function submitCdf(prefix, id, reloadKey) {
    const data = document.getElementById(`${prefix}-data-${id}`)?.value || '';
    const report = document.getElementById(`${prefix}-report-${id}`)?.value || '';

    try {
        const params = new URLSearchParams({
            action: 'registra_controllo',
            id_controllo: id,
            data_eseguita: data,
            report: report
        });
        const res = await fetch(`${getAPIUrl()}?${params.toString()}`);
        const result = await res.json();
        if (!result.success) throw new Error(result.error || 'Errore registrazione');

        window.markTabDirty && window.markTabDirty('vendite');
        if (reloadKey === 'scadenze') loadScadenze();
        else loadControlliDaFare();
    } catch (error) {
        console.error('Errore submitCdf:', error);
        alert('❌ Errore: ' + error.message);
    }
}

async function loadCanoniRiepilogo(opzioni) {
    const container = document.getElementById('canoniContainer');
    if (!container) return;

    const cliente = (document.getElementById('canoni-filter-cliente')?.value || '').trim();
    const stato   = document.getElementById('canoni-filter-stato')?.value || '';

    return _crmCacheListe().carica({
        // Con i filtri lato server attivi la risposta è parziale: niente cache.
        chiave: (cliente || stato) ? null : 'vendite_canoni',
        contenitore: 'canoniContainer',
        forzato: !!(opzioni && opzioni.forzato),
        aggiorna: () => loadCanoniRiepilogo({ forzato: true }),

        caricamento: () => {
            container.innerHTML = '<div class="loading-scadenze">Caricamento canoni...</div>';
            const kt = document.getElementById('ktoolsContainer');
            if (kt) kt.innerHTML = '<div class="loading-scadenze">Caricamento canoni K-Tools...</div>';
        },

        scarica: async (opzioniFetch) => {
            let url = `${getAPIUrl()}?action=get_canoni_riepilogo`;
            if (cliente) url += `&cliente_nome=${encodeURIComponent(cliente)}`;
            if (stato)   url += `&stato=${encodeURIComponent(stato)}`;

            const response = await fetch(url, opzioniFetch);
            const result   = await response.json();
            if (!result.success) throw new Error(result.error || 'Errore sconosciuto');
            return result.canoni || [];
        },

        mostra: (canoni) => {
            canoniData = canoni;
            populateCanoniClientFilter(canoniData);
            filterCanoni();   // applica il filtro di default (nasconde i rinnovati/storico)
        },

        errore: (error) => {
            const msg = `<div class="empty-state"><div class="empty-state-icon">⚠️</div><div>Errore: ${error.message}</div></div>`;
            container.innerHTML = msg;
            const kt = document.getElementById('ktoolsContainer');
            if (kt) kt.innerHTML = msg;
        }
    });
}

function populateCanoniClientFilter(canoni) {
    [['canoni-client-list', c => !isKtools(c)], ['ktools-client-list', isKtools]].forEach(([id, filtro]) => {
        const datalist = document.getElementById(id);
        if (!datalist) return;
        const nomi = [...new Set(canoni.filter(filtro).map(c => c.nomeCliente).filter(Boolean))].sort();
        datalist.innerHTML = nomi.map(n => `<option value="${n}">`).join('');
    });
}

function filterCanoniDebounced() {
    clearTimeout(canoniFilterTimer);
    canoniFilterTimer = setTimeout(filterCanoni, 300);
}

// Categoria di un canone per colore, etichetta e filtro. KTOOLS, ISA e CONTROLLI sono tipi del foglio;
// Hypercare è un canone STANDARD riconosciuto dalla descrizione; il resto è «Altro».
const CATEGORIE_CANONE = {
    ktools:    { etichetta: 'K-Tools',            icona: 'fa-toolbox',         colore: '#7c3aed', sfondo: '#f5f0ff' },
    hypercare: { etichetta: 'Hypercare',          icona: 'fa-life-ring',       colore: '#0f766e', sfondo: '#ecfdf9' },
    isa:       { etichetta: 'ISA Studio Legale',  icona: 'fa-balance-scale',   colore: '#1c3557', sfondo: '#eef3fa' },
    controlli: { etichetta: 'Controlli periodici', icona: 'fa-clipboard-check', colore: '#c2410c', sfondo: '#fff5ec' },
    altro:     { etichetta: 'Canone',             icona: 'fa-calendar',        colore: '#6b7280', sfondo: '#f8f9fa' }
};

function categoriaCanone(c) {
    const tipo = (c.tipo || '').toUpperCase();
    if (tipo === 'KTOOLS') return 'ktools';
    if (tipo === 'ISA') return 'isa';
    if (tipo === 'CONTROLLI') return 'controlli';
    if (/hypercare/i.test(c.descrizione || '')) return 'hypercare';
    return 'altro';
}

// I canoni K-Tools (e gli ISA venduti prima, ISA è uno degli strumenti) stanno nella sezione K-Tools
function isKtools(c) {
    return ['ktools', 'isa'].includes(categoriaCanone(c));
}

function filterCanoni() {
    const filtra = (prefisso, inSezione, conTipo) => {
        const filtroCliente = (document.getElementById(`${prefisso}-filter-cliente`)?.value || '').trim().toLowerCase();
        const filtroStato   = (document.getElementById(`${prefisso}-filter-stato`)?.value || '').toUpperCase();
        const filtroTipo    = conTipo ? (document.getElementById(`${prefisso}-filter-tipo`)?.value || '') : '';
        return (canoniData || []).filter(c => {
            if (!inSezione(c)) return false;
            const matchCliente = !filtroCliente || c.nomeCliente.toLowerCase().includes(filtroCliente);
            const stU = (c.stato || '').toUpperCase();

            let matchStato;
            if (filtroStato === '')          matchStato = stU !== 'RINNOVATO';  // default: nascondi lo storico
            else if (filtroStato === 'TUTTI') matchStato = true;
            else                              matchStato = stU === filtroStato;

            const matchTipo = !filtroTipo || categoriaCanone(c) === filtroTipo;

            return matchCliente && matchStato && matchTipo;
        });
    };
    renderCanoni(filtra('canoni', c => !isKtools(c), true), 'canoniContainer', 'Nessun canone trovato');
    renderCanoni(filtra('ktools', isKtools, false), 'ktoolsContainer', 'Nessun canone K-Tools trovato');
}

function renderCanoni(canoni, idContenitore = 'canoniContainer', vuoto = 'Nessun canone trovato') {
    const container = document.getElementById(idContenitore);
    if (!container) return;

    if (!canoni.length) {
        container.innerHTML = `<div class="empty-state"><div class="empty-state-icon">📭</div><div>${vuoto}</div></div>`;
        return;
    }

    const gruppi = {};
    canoni.forEach(c => {
        const k = c.nomeCliente || '—';
        if (!gruppi[k]) gruppi[k] = [];
        gruppi[k].push(c);
    });

    let html = '';
    Object.keys(gruppi).sort().forEach(cliente => {
        html += `<div class="storico-gruppo">
            <div class="storico-gruppo-header"><i class="fas fa-user"></i> ${cliente}</div>`;

        gruppi[cliente].forEach(c => {
            const statoUp    = (c.stato || '').toUpperCase();
            const isAttivo   = statoUp === 'ATTIVO';
            const isRinnovato = statoUp === 'RINNOVATO' || c.rinnovato === true;
            const statoClass = isAttivo ? 'attivo' : 'scaduto';

            let scadenzaInfo = '';
            if (isRinnovato) {
                scadenzaInfo = `<span style="color:#6c757d;">Rinnovato — sostituito dal canone successivo</span>`;
            } else if (c.giorniAllaScadenza !== null) {
                if (c.giorniAllaScadenza < 0) {
                    scadenzaInfo = `<span style="color:#dc3545;">Scaduto da ${Math.abs(c.giorniAllaScadenza)} giorni</span>`;
                } else if (c.giorniAllaScadenza <= 60) {
                    scadenzaInfo = `<span style="color:#fd7e14;">Scade tra ${c.giorniAllaScadenza} giorni</span>`;
                } else {
                    scadenzaInfo = `<span style="color:#28a745;">Scade tra ${c.giorniAllaScadenza} giorni</span>`;
                }
            }

            const isControlli = (c.tipo || '').toUpperCase() === 'CONTROLLI';
            const isIsa = (c.tipo || '').toUpperCase() === 'ISA';

            const fattInfo = c.fatturazione ? fatturazioneCanone(c) : null;
            const fattBadge = fattInfo ? `<span class="badge ${fattInfo.classe}" title="${fattInfo.titolo}" style="margin-left:6px;">${fattInfo.testo}</span>` : '';
            const statoBadge = isRinnovato
                ? `<span class="storico-badge" style="background:#e2e3f3;color:#4b3fae;">Rinnovato</span>`
                : `<span class="storico-badge ${statoClass}">${c.stato}</span>`;
            // Categoria ben visibile: banda colorata in testa, fondo tinto e bordo spesso
            const cat = CATEGORIE_CANONE[categoriaCanone(c)];
            const cardStyle = ` style="border-left:8px solid ${cat.colore}; background:${cat.sfondo}; padding-top:0; overflow:hidden;"`;
            const bandaCategoria = `
                <div style="margin:0 -16px 10px -16px; padding:6px 16px; background:${cat.colore}; color:#fff;
                            font-weight:700; letter-spacing:.04em; text-transform:uppercase; font-size:.8em;
                            display:flex; align-items:center; gap:8px;">
                    <i class="fas ${cat.icona}"></i> ${cat.etichetta}
                    ${(isIsa && c.isa && c.isa.gratuito) || (c.ktools && c.ktools.gratuito) ? `<span style="margin-left:auto; background:#fff; color:${cat.colore}; border-radius:4px; padding:1px 6px;">Primo periodo gratuito</span>` : ''}
                </div>`;
            const codiceWki = (isIsa && c.isa && c.isa.codiceWki) || (c.ktools && c.ktools.codiceWki) || '';
            const controlliChip = codiceWki
                ? `<span class="storico-badge" style="background:#fff;color:${cat.colore};border:1px solid ${cat.colore};margin-left:6px;" title="Codice cliente WKI (contratto Kleos in KSALES)">WKI ${codiceWki}</span>`
                : '';

            // Licenza K-Tools: sui canoni K-Tools e ISA, e su quelli che in descrizione dicono «K-Tools»
            const conLicenza = isAttivo && (isIsa || (c.tipo || '').toUpperCase() === 'KTOOLS' || /k-?tools/i.test(c.descrizione || ''));
            const prezzoAperto = c.fatturazione === CANONE_FATTURAZIONE.PREZZO_DA_DEFINIRE;
            // Proforma automatica: sui canoni attivi; resta visibile se accesa (Hypercare scaduto a gennaio)
            const conProformaAuto = isAttivo || (c.proformaAuto && !isRinnovato);
            const mostraAzioni = isAttivo || c.idPrecedente || isControlli || prezzoAperto || conProformaAuto;
            canoniCardDati[c.idCanone] = c;

            html += `
            <div class="storico-card"${cardStyle}>
                ${bandaCategoria}
                <div class="storico-card-header">
                    <span class="storico-id">${c.idCanone}${controlliChip}${fattBadge}</span>
                    ${statoBadge}
                </div>
                ${c.descrizione ? `<div class="storico-descrizione">${c.descrizione}</div>` : ''}
                <div class="firma-card-body">
                    <div class="firma-stat">
                        <span class="storico-stat-label">Inizio</span>
                        <span class="storico-stat-value">${c.dataInizio || '—'}</span>
                    </div>
                    <div class="firma-stat">
                        <span class="storico-stat-label">Scadenza</span>
                        <span class="storico-stat-value">${c.dataScadenza || '—'}</span>
                    </div>
                    <div class="firma-stat">
                        <span class="storico-stat-label">Importo</span>
                        <span class="storico-stat-value">${prezzoAperto ? 'da definire' : `€ ${parseFloat(c.importo).toFixed(2)}`}</span>
                    </div>
                </div>
                ${scadenzaInfo ? `<div class="storico-date" style="margin-top:4px;">${scadenzaInfo}</div>` : ''}
                ${!isRinnovato && parseFloat(c.importoRinnovo) > 0 ? `<div class="storico-date" style="margin-top:4px;color:#0d6efd;"><i class="fas fa-arrow-trend-up"></i> Dal prossimo rinnovo: € ${parseFloat(c.importoRinnovo).toFixed(2)}</div>` : ''}
                ${c.idPrecedente ? `<div class="storico-date" style="color:#bbb;">Rinnovo di: ${c.idPrecedente}</div>` : ''}
                ${mostraAzioni ? `
                <div class="storico-actions">
                    ${isAttivo ? `<button class="btn-small btn-storico-detail"
                        onclick="openRinnovoModal('${c.idCanone}', 'CANONE')">
                        <i class="fas fa-arrows-rotate"></i> Rinnova
                    </button>` : ''}
                    ${isControlli ? `<button class="btn-small"
                        onclick="toggleControlliCanoneCard('${c.idCanone}')">
                        <i class="fas fa-clipboard-check"></i> Controlli (${c.nControlli || ''})
                    </button>` : ''}
                    ${c.idPrecedente ? `<button class="btn-small"
                        onclick="toggleStoricoCanone('${c.idCanone}')">
                        <i class="fas fa-clock-rotate-left"></i> Storico
                    </button>` : ''}
                    ${prezzoAperto ? `<button class="btn-small"
                        onclick="impostaPrezzoCanone('${c.idCanone}')">
                        <i class="fas fa-euro-sign"></i> Imposta prezzo
                    </button>` : ''}
                    ${!isRinnovato ? `<button class="btn-small"
                        onclick="toggleModificaCanone('${c.idCanone}')">
                        <i class="fas fa-pen"></i> Modifica
                    </button>` : ''}
                    ${conProformaAuto ? `<button class="btn-small"
                        title="${categoriaCanone(c) === 'hypercare'
                            ? 'Si rinnova e la proforma parte da sola il primo giorno feriale dal 7 gennaio; 5 giorni prima ti arriva un preavviso'
                            : 'Si rinnova e la proforma parte da sola 15 giorni prima della scadenza; 5 giorni prima ti arriva un preavviso'}"
                        ${c.proformaAuto ? 'style="background:#d4edda;border-color:#28a745;color:#155724;"' : ''}
                        onclick="impostaProformaAuto('${c.idCanone}', ${!c.proformaAuto})">
                        <i class="fas fa-paper-plane"></i> Proforma automatica: ${c.proformaAuto ? 'sì' : 'no'}
                    </button>` : ''}
                    ${conLicenza ? `<button class="btn-small"
                        onclick="toggleLicenzaCanone('${c.idCanone}', '${c.dataScadenza || ''}')">
                        <i class="fas fa-key"></i> Licenza K-Tools
                    </button>` : ''}
                </div>
                <div id="canone-modifica-${c.idCanone}" style="display:none;margin-top:8px;"></div>
                <div id="canone-licenza-${c.idCanone}" style="display:none;margin-top:8px;"></div>
                <div id="canone-controlli-${c.idCanone}" style="display:none;margin-top:8px;"></div>
                <div id="storico-canone-${c.idCanone}" style="display:none;margin-top:8px;"></div>` : ''}
            </div>`;
        });
        html += `</div>`;
    });

    container.innerHTML = html;
}

// --- Storico rinnovi di un canone (catena ID_Precedente) ---
async function toggleStoricoCanone(idCanone) {
    const box = document.getElementById(`storico-canone-${idCanone}`);
    if (!box) return;
    if (box.style.display === 'none' || box.style.display === '') {
        box.style.display = 'block';
        await loadStoricoCanone(idCanone);
    } else {
        box.style.display = 'none';
    }
}

async function loadStoricoCanone(idCanone) {
    const box = document.getElementById(`storico-canone-${idCanone}`);
    if (!box) return;
    box.innerHTML = '<div style="font-size:12px;color:#888;">⏳ Caricamento storico...</div>';
    try {
        const res = await fetch(`${getAPIUrl()}?action=get_storico_rinnovi&prodotto_id=${encodeURIComponent(idCanone)}&tipo=CANONE`);
        const result = await res.json();
        const catena = Array.isArray(result) ? result : (result.data || []);
        box.innerHTML = renderStoricoRinnovi(catena);
    } catch (e) {
        console.error('Errore storico canone:', e);
        box.innerHTML = `<div style="font-size:12px;color:#dc3545;">Errore caricamento storico</div>`;
    }
}

// --- Storico rinnovi di una firma (catena ID_Precedente) ---
async function toggleStoricoFirma(idFirma) {
    const box = document.getElementById(`storico-firma-${idFirma}`);
    if (!box) return;
    if (box.style.display === 'none' || box.style.display === '') {
        box.style.display = 'block';
        await loadStoricoFirma(idFirma);
    } else {
        box.style.display = 'none';
    }
}

async function loadStoricoFirma(idFirma) {
    const box = document.getElementById(`storico-firma-${idFirma}`);
    if (!box) return;
    box.innerHTML = '<div style="font-size:12px;color:#888;">⏳ Caricamento storico...</div>';
    try {
        const res = await fetch(`${getAPIUrl()}?action=get_storico_rinnovi&prodotto_id=${encodeURIComponent(idFirma)}&tipo=FIRMA`);
        const result = await res.json();
        const catena = Array.isArray(result) ? result : (result.data || []);
        box.innerHTML = renderStoricoRinnovi(catena);
    } catch (e) {
        console.error('Errore storico firma:', e);
        box.innerHTML = `<div style="font-size:12px;color:#dc3545;">Errore caricamento storico</div>`;
    }
}

// Reso generico: la catena può contenere canoni (idCanone) o firme (idFirma).
function renderStoricoRinnovi(catena) {
    if (!catena || !catena.length) return '<div style="font-size:12px;color:#888;">Nessuno storico disponibile.</div>';

    const fmt = d => { if (!d) return '—'; const dt = new Date(d); return isNaN(dt.getTime()) ? '—' : dt.toLocaleDateString('it-IT'); };

    // La catena arriva dal più vecchio al più recente: mostro il più recente in cima.
    const rows = catena.slice().reverse().map(c => {
        const isAttuale = (c.stato || '').toUpperCase() === 'ATTIVO';
        const color = isAttuale ? '#28a745' : '#6c757d';
        const id = c.idCanone || c.idFirma || '';
        return `
        <div style="border-left:3px solid ${color};padding:4px 8px;margin-bottom:4px;background:#f8f9fa;border-radius:4px;">
            <div style="font-size:12px;font-weight:600;">${id} ${isAttuale ? '<span style="color:#28a745;">(attuale)</span>' : ''}</div>
            <div style="font-size:12px;color:#555;">${fmt(c.dataInizio)} → ${fmt(c.dataScadenza)} · € ${parseFloat(c.importo || 0).toFixed(2)} · ${c.stato || ''}</div>
        </div>`;
    }).join('');

    return `<div style="font-size:12px;color:#888;margin-bottom:4px;">Storico rinnovi (${catena.length})</div>${rows}`;
}

// --- Controlli periodici sulla card canone (storico completo: fatti + da fare) ---
// ===== LICENZE K-TOOLS (Licenze.js nel backend) =====

const LICENZA_STRUMENTI = [
    ['udienze', "Fogli d'udienza"], ['parcelle', 'Parcelle da incassare'],
    ['allegati', 'Atto e allegati'], ['isa', 'ISA Studio Legale'], ['preventivi', 'Preventivi'],
    ['pseudonimi', 'Pseudonimizza']
];
// Fuori dalla licenza «tutti gli strumenti»: con la spunta «tutti» vanno scelti a parte (backend LICENZE_FUORI_APERTA)
const LICENZA_FUORI_APERTA = ['pseudonimi'];

// Prezzo di un canone nato «Prezzo da definire»: da qui entra fra i canoni da fatturare
async function impostaPrezzoCanone(idCanone) {
    const valore = prompt(`Prezzo del canone ${idCanone} (€, IVA esclusa):`);
    if (valore === null) return;
    const importo = parseFloat(valore.replace(',', '.'));
    if (!(importo > 0)) { alert('⚠️ Inserisci un importo valido'); return; }
    try {
        const res = await fetch(`${getAPIUrl()}?action=imposta_prezzo_canone&canone_id=${encodeURIComponent(idCanone)}&importo=${importo}`);
        const result = await res.json();
        if (!result.success) throw new Error(result.error || 'Errore');
        window.markTabDirty && window.markTabDirty('vendite');
        loadCanoniRiepilogo();
        loadScadenze();
    } catch (e) {
        alert('❌ Errore: ' + e.message);
    }
}

// --- Modifica di descrizione e importo dalla card (prima solo a mano nel foglio Canoni) ---
// L'importo si cambia solo sui canoni da fatturare: proformato o fatturato il documento è uscito.
const canoniCardDati = {};
const escAttr = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function toggleModificaCanone(idCanone) {
    const box = document.getElementById(`canone-modifica-${idCanone}`);
    const c = canoniCardDati[idCanone];
    if (!box || !c) return;
    if (box.style.display === 'block') { box.style.display = 'none'; return; }
    const isIsa = (c.tipo || '').toUpperCase() === 'ISA';
    const importoModificabile = c.fatturazione === CANONE_FATTURAZIONE.DA_FATTURARE && !isIsa;
    const perche = c.fatturazione === CANONE_FATTURAZIONE.PREZZO_DA_DEFINIRE ? 'Il prezzo si mette con «Imposta prezzo».'
        : isIsa ? "Sui canoni ISA l'importo viene da listino e sconto."
        : `Importo bloccato: il canone è «${c.fatturazione}».`;
    box.innerHTML = `
        <div style="background:#fff;border:1px solid #dee2e6;border-radius:6px;padding:10px;">
            <label style="display:block;font-size:0.85em;font-weight:bold;margin-bottom:4px;">Descrizione <span style="font-weight:normal;color:#6c757d;">(va in proforma)</span></label>
            <textarea id="mod-canone-descr-${idCanone}" rows="2" style="width:100%;box-sizing:border-box;">${escAttr(c.descrizione)}</textarea>
            <label style="display:block;font-size:0.85em;font-weight:bold;margin:8px 0 4px;">Importo € <span style="font-weight:normal;color:#6c757d;">(IVA esclusa)</span></label>
            <input id="mod-canone-importo-${idCanone}" type="text" inputmode="decimal" value="${escAttr(parseFloat(c.importo || 0).toFixed(2).replace('.', ','))}"
                ${importoModificabile ? '' : 'disabled'} style="width:140px;">
            ${importoModificabile ? '' : `<div style="font-size:0.8em;color:#6c757d;margin-top:3px;">${perche}</div>`}
            ${isIsa ? '' : `
            <label style="display:block;font-size:0.85em;font-weight:bold;margin:8px 0 4px;">Prezzo dal prossimo rinnovo € <span style="font-weight:normal;color:#6c757d;">(IVA esclusa; vuoto = stesso importo)</span></label>
            <input id="mod-canone-rinnovo-${idCanone}" type="text" inputmode="decimal" value="${parseFloat(c.importoRinnovo) > 0 ? escAttr(parseFloat(c.importoRinnovo).toFixed(2).replace('.', ',')) : ''}" style="width:140px;">`}
            <div style="margin-top:10px;display:flex;gap:6px;">
                <button class="btn-small" style="background:#28a745;color:#fff;border-color:#28a745;" onclick="salvaModificaCanone('${idCanone}')"><i class="fas fa-check"></i> Salva</button>
                <button class="btn-small" onclick="toggleModificaCanone('${idCanone}')">Annulla</button>
            </div>
        </div>`;
    box.style.display = 'block';
}

async function salvaModificaCanone(idCanone) {
    const descrizione = document.getElementById(`mod-canone-descr-${idCanone}`).value.trim();
    const campoImporto = document.getElementById(`mod-canone-importo-${idCanone}`);
    if (!descrizione) { alert('⚠️ La descrizione non può essere vuota'); return; }
    let url = `${getAPIUrl()}?action=modifica_canone&canone_id=${encodeURIComponent(idCanone)}&descrizione=${encodeURIComponent(descrizione)}`;
    if (!campoImporto.disabled) {
        const importo = parseFloat(campoImporto.value.replace(',', '.'));
        if (!(importo > 0)) { alert('⚠️ Inserisci un importo valido'); return; }
        url += `&importo=${importo}`;
    }
    const campoRinnovo = document.getElementById(`mod-canone-rinnovo-${idCanone}`);
    if (campoRinnovo) {
        const v = campoRinnovo.value.trim();
        if (v && !(parseFloat(v.replace(',', '.')) > 0)) { alert('⚠️ Prezzo del rinnovo non valido'); return; }
        url += `&importo_rinnovo=${encodeURIComponent(v ? parseFloat(v.replace(',', '.')) : '')}`;
    }
    try {
        const res = await fetch(url);
        const result = await res.json();
        if (!result.success) throw new Error(result.error || 'Errore');
        window.markTabDirty && window.markTabDirty('vendite');
        loadCanoniRiepilogo();
        loadScadenze();
    } catch (e) {
        alert('❌ Errore: ' + e.message);
    }
}

// Proforma automatica alla scadenza: il CRM rinnova il canone e manda la proforma da solo
async function impostaProformaAuto(idCanone, attiva) {
    if (attiva && !confirm(`Proforma automatica per ${idCanone}?

Alla scadenza il canone si rinnova (con lo stesso importo o con il prezzo scritto in «Modifica» per il prossimo rinnovo) e la proforma parte da sola al cliente. ` +
        `5 giorni prima ti arriva un preavviso per fermarla o correggerla.

Non accenderla per chi paga con abbonamento Stripe.`)) return;
    try {
        const res = await fetch(`${getAPIUrl()}?action=imposta_proforma_auto&canone_id=${encodeURIComponent(idCanone)}&attiva=${attiva}`);
        const result = await res.json();
        if (!result.success) throw new Error(result.error || 'Errore');
        window.markTabDirty && window.markTabDirty('vendite');
        loadCanoniRiepilogo();
    } catch (e) {
        alert('❌ Errore: ' + e.message);
    }
}

async function toggleLicenzaCanone(idCanone, scadenza) {
    const box = document.getElementById(`canone-licenza-${idCanone}`);
    if (!box) return;
    if (box.style.display === 'none' || box.style.display === '') {
        box.style.display = 'block';
        await loadLicenzaCanone(idCanone, scadenza);
    } else {
        box.style.display = 'none';
    }
}

async function loadLicenzaCanone(idCanone, scadenza) {
    const box = document.getElementById(`canone-licenza-${idCanone}`);
    if (!box) return;
    box.innerHTML = '<div style="font-size:12px;color:#888;">⏳ Caricamento licenze...</div>';
    try {
        const res = await fetch(`${getAPIUrl()}?action=get_licenze&canone_id=${encodeURIComponent(idCanone)}`);
        const result = await res.json();
        if (!result.success) throw new Error(result.error || 'Errore');
        box.innerHTML = renderLicenzaCanone(idCanone, scadenza, result.licenze || []);
    } catch (e) {
        box.innerHTML = `<div style="font-size:12px;color:#dc3545;">Errore licenze: ${_escControllo(e.message)}</div>`;
    }
}

function renderLicenzaCanone(idCanone, scadenza, licenze) {
    const iso = (scadenza || '').includes('/') ? scadenza.split('/').reverse().join('-') : (scadenza || '');
    const emesse = licenze.map(l => `
        <div style="border:1px solid #e9ecef;border-radius:6px;padding:8px;margin-bottom:6px;">
            <div style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start;">
                <div style="font-size:12px;">
                    <strong style="font-size:13px;">${_escControllo(l.id)}</strong> · emessa il ${_escControllo(l.emessaIl)}<br>
                    ${l.sospesa ? '<strong style="color:#dc3545;">SOSPESA</strong>: K-Tools in versione di prova'
                      : (l.strumenti.indexOf('*') >= 0 ? '<strong>tutti gli strumenti</strong> (pilota)'
                         + (l.strumenti.length > 1 ? ' + ' + _escControllo(l.strumenti.filter(s => s !== '*').join(', ')) : '')
                         : _escControllo(l.strumenti.join(', '))) + ` · utenti: ${_escControllo(String(l.utenti))}`
                         + (l.kleos === false ? ' · <strong style="color:#6f42c1;">senza Kleos</strong>' : '')} · fino al ${_escControllo(l.scadenza.split('-').reverse().join('/'))}
                </div>
                <div style="display:flex;gap:6px;flex-shrink:0;">
                    <button class="btn-small" onclick="copiaLicenza(this, '${_escControllo(l.codice)}')"><i class="fas fa-copy"></i> Copia codice</button>
                    <button class="btn-small" style="color:#dc3545;" title="Togli dal registro (licenza superata)"
                            onclick="eliminaLicenzaCanone(this, '${idCanone}', '${scadenza || ''}', '${_escControllo(l.id)}')"><i class="fas fa-trash"></i></button>
                </div>
            </div>
            ${l.note ? `<div style="font-size:11px;color:#888;margin-top:4px;">${_escControllo(l.note)}</div>` : ''}
        </div>`).join('');
    // Il modulo parte dall'ultima licenza valida: per aggiungere o togliere uno strumento o un utente si
    // cambia solo quello. Senza licenze: tutti gli strumenti tranne quelli fuori dalla licenza aperta.
    const ultima = licenze.find(l => !l.sospesa);
    const sospesaOra = licenze.length && licenze[0].sospesa;
    const tuttiOra = !!(ultima && ultima.strumenti.indexOf('*') >= 0);
    const scelto = k => ultima ? ultima.strumenti.indexOf(k) >= 0 || (tuttiOra && LICENZA_FUORI_APERTA.indexOf(k) < 0)
                               : LICENZA_FUORI_APERTA.indexOf(k) < 0;
    const utentiOra = ultima && /^\d+$/.test(String(ultima.utenti)) ? String(ultima.utenti) : '';
    const senzaKleosOra = !!(ultima && ultima.kleos === false);
    const scelte = LICENZA_STRUMENTI.map(([k, nome]) =>
        `<label style="display:inline-flex;gap:4px;align-items:center;margin-right:10px;font-size:13px;">
            <input type="checkbox" class="lic-str-${idCanone}" value="${k}" ${scelto(k) ? 'checked' : ''}> ${nome}</label>`).join('');
    return `
        <div style="font-size:12px;color:#888;margin-bottom:4px;">Licenze K-Tools emesse (${licenze.length})</div>
        ${emesse || '<div style="font-size:12px;color:#888;margin-bottom:6px;">Nessuna licenza ancora.</div>'}
        <div style="border:1px dashed #b8c4d6;border-radius:6px;padding:8px;">
            <div style="font-weight:600;font-size:13px;margin-bottom:6px;"><i class="fas fa-key"></i> ${ultima ? 'Cambia la licenza' : 'Emetti una licenza'}</div>
            ${ultima ? `<div style="font-size:11px;color:#888;margin-bottom:6px;">Compilato come ${_escControllo(ultima.id)}${sospesaOra ? ' (emettendola si riattiva K-Tools)' : ''}: cambia quello che serve. La licenza nuova arriva da sola a K-Tools entro un'ora.</div>` : ''}
            <div style="margin-bottom:6px;">${scelte}</div>
            <label style="display:flex;gap:6px;align-items:center;font-size:12px;margin-bottom:6px;" title="Gli strumenti attivi li scegli tu in K-Tools (Impostazioni, con l'utente di assistenza), anche quelli futuri, senza nuove licenze. Pseudonimizza va spuntato a parte. Serve K-Tools dal Setup 2026.11.08.">
                <input type="checkbox" id="lic-tutti-${idCanone}" ${tuttiOra ? 'checked' : ''}> Tutti gli strumenti, anche i futuri (cliente pilota; Pseudonimizza a parte)</label>
            <div style="font-size:12px;margin-bottom:6px;" title="Senza Kleos: niente export DataSet. ISA solo col questionario, Preventivi compilati a mano; Fogli d'udienza e Parcelle non si attivano.">
                Edizione:
                <label style="margin-left:6px;"><input type="radio" name="lic-kleos-${idCanone}" value="1" ${senzaKleosOra ? '' : 'checked'}> con Kleos</label>
                <label style="margin-left:10px;"><input type="radio" name="lic-kleos-${idCanone}" value="0" ${senzaKleosOra ? 'checked' : ''}> senza Kleos</label>
                <span style="color:#888;">(senza: ISA solo questionario, Preventivi a mano, niente Fogli d'udienza e Parcelle)</span>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:6px;">
                <label style="font-size:12px;">Utenti attivi (vuoto = senza limite)<br>
                    <input type="number" min="1" id="lic-utenti-${idCanone}" value="${utentiOra}" style="width:110px;"
                           data-prima="${utentiOra}" oninput="mostraCambioUtenti('${idCanone}')"></label>
                <label style="font-size:12px;">Scadenza<br>
                    <input type="date" id="lic-scad-${idCanone}" value="${iso}"></label>
            </div>
            <div id="lic-cambio-${idCanone}" style="display:none;border:1px solid #f0c36d;background:#fff8e6;border-radius:6px;padding:8px;margin-bottom:6px;font-size:12px;">
                <div id="lic-cambio-testo-${idCanone}" style="margin-bottom:6px;"></div>
                <label>Prezzo per utente all'anno € <input type="number" min="0" step="0.01" id="lic-prezzo-${idCanone}" style="width:90px;" oninput="mostraCambioUtenti('${idCanone}')"></label>
                <label id="lic-proforma-riga-${idCanone}" style="margin-left:10px;"><input type="checkbox" id="lic-proforma-${idCanone}" checked> invia la proforma di integrazione (sezionale C)</label>
                <div style="color:#888;margin-top:4px;">Utenti in più: anno intero, niente rateo; se il canone è ancora da fatturare cambia il suo importo. Utenti in meno: nessun rimborso, cambia il prezzo dal rinnovo.</div>
            </div>
            <input type="text" id="lic-note-${idCanone}" placeholder="Note (facoltative)" style="width:100%;margin-bottom:6px;">
            <button class="btn-small btn-storico-detail" onclick="emettiLicenzaCanone('${idCanone}', '${scadenza || ''}')"><i class="fas fa-stamp"></i> ${sospesaOra ? 'Riattiva con questa licenza' : 'Emetti licenza'}</button>
            ${ultima && !sospesaOra ? `<button class="btn-small" style="color:#dc3545;margin-left:6px;" title="Canone non pagato: K-Tools torna versione di prova (dati di prova, scritta sui documenti) entro un'ora. Si riattiva emettendo una licenza normale."
                onclick="sospendiLicenzaCanone(this, '${idCanone}', '${scadenza || ''}')"><i class="fas fa-pause"></i> Sospendi (versione di prova)</button>` : ''}
            <div id="lic-esito-${idCanone}" style="margin-top:8px;"></div>
        </div>`;
}

// Utenti cambiati rispetto all'ultima licenza: si chiede il prezzo per utente (cambiaUtentiLicenza nel backend)
function cambioUtenti_(idCanone) {
    const campo = document.getElementById(`lic-utenti-${idCanone}`);
    const prima = parseInt(campo && campo.dataset.prima, 10), dopo = parseInt(campo && campo.value, 10);
    return prima > 0 && dopo > 0 && prima !== dopo ? { prima, dopo, diff: dopo - prima } : null;
}

function mostraCambioUtenti(idCanone) {
    const c = cambioUtenti_(idCanone);
    const box = document.getElementById(`lic-cambio-${idCanone}`);
    if (!box) return;
    box.style.display = c ? 'block' : 'none';
    if (!c) return;
    const prezzo = parseFloat(document.getElementById(`lic-prezzo-${idCanone}`).value) || 0;
    const tot = Math.abs(c.diff) * prezzo;
    document.getElementById(`lic-cambio-testo-${idCanone}`).innerHTML = c.diff > 0
        ? `<strong>Utenti da ${c.prima} a ${c.dopo}</strong>: integrazione ${c.diff} × € ${prezzo.toFixed(2)} = <strong>€ ${tot.toFixed(2)}</strong> + IVA per l'anno intero; prezzo dal rinnovo +€ ${tot.toFixed(2)}.`
        : `<strong>Utenti da ${c.prima} a ${c.dopo}</strong>: nessun rimborso; prezzo dal rinnovo −€ ${tot.toFixed(2)}.`;
    document.getElementById(`lic-proforma-riga-${idCanone}`).style.display = c.diff > 0 ? '' : 'none';
}

async function emettiLicenzaCanone(idCanone, scadenza) {
    const tutti = document.getElementById(`lic-tutti-${idCanone}`);
    const spuntati = [...document.querySelectorAll(`.lic-str-${idCanone}:checked`)].map(x => x.value);
    const strumenti = tutti && tutti.checked ? ['*'].concat(spuntati.filter(k => LICENZA_FUORI_APERTA.indexOf(k) >= 0)) : spuntati;
    const esito = document.getElementById(`lic-esito-${idCanone}`);
    if (!strumenti.length) { esito.innerHTML = '<span style="color:#dc3545;font-size:12px;">Scegli almeno uno strumento.</span>'; return; }
    const cambio = cambioUtenti_(idCanone);
    const prezzo = parseFloat((document.getElementById(`lic-prezzo-${idCanone}`) || {}).value) || 0;
    if (cambio && !(prezzo > 0)) { esito.innerHTML = '<span style="color:#dc3545;font-size:12px;">Utenti cambiati: scrivi il prezzo per utente all\'anno.</span>'; return; }
    esito.innerHTML = '<span style="font-size:12px;color:#888;">⏳ Firma della licenza...</span>';
    try {
        const params = new URLSearchParams({
            action: cambio ? 'cambia_utenti_licenza' : 'emetti_licenza', canone_id: idCanone, strumenti: strumenti.join(','),
            utenti: document.getElementById(`lic-utenti-${idCanone}`).value || '',
            scadenza: document.getElementById(`lic-scad-${idCanone}`).value || '',
            kleos: (document.querySelector(`input[name="lic-kleos-${idCanone}"]:checked`) || {}).value || '1',
            note: document.getElementById(`lic-note-${idCanone}`).value || ''
        });
        if (cambio) {
            params.set('prezzo_utente', String(prezzo));
            params.set('proforma', document.getElementById(`lic-proforma-${idCanone}`).checked ? '1' : '0');
        }
        const res = await fetch(`${getAPIUrl()}?${params.toString()}`);
        const result = await res.json();
        if (!result.success) throw new Error(result.error || 'Errore emissione');
        await loadLicenzaCanone(idCanone, scadenza);
        const nuovo = document.getElementById(`lic-esito-${idCanone}`);
        if (nuovo) nuovo.innerHTML = `
            <div style="font-size:12px;color:#28a745;font-weight:600;margin-bottom:4px;">✓ Licenza ${_escControllo(result.licenza.id)} emessa${result.depositata
                ? ' e inviata: K-Tools dello studio la prende da solo entro un\'ora (subito con Impostazioni → Licenza → «Controlla adesso»). Il codice serve solo per un K-Tools nuovo o mai collegato.'
                : ': NON inviata al sito (' + _escControllo(result.errore_deposito || '') + '). Copia il codice e incollalo in K-Tools → Impostazioni → Licenza.'}</div>
            ${result.cambio ? `<div style="font-size:12px;margin-bottom:4px;">Utenti da ${result.cambio.prima} a ${result.cambio.dopo}: ${_escControllo(result.cambio.fatti.join(' · '))}</div>`
                + result.cambio.avvisi.map(a => `<div style="font-size:12px;color:#dc3545;font-weight:600;margin-bottom:4px;">${_escControllo(a)}</div>`).join('') : ''}
            <textarea readonly rows="4" style="width:100%;font-family:monospace;font-size:11px;">${_escControllo(result.licenza.codice)}</textarea>`;
    } catch (e) {
        esito.innerHTML = `<span style="color:#dc3545;font-size:12px;">Errore: ${_escControllo(e.message)}</span>`;
    }
}

// Canone non pagato: primo clic chiede conferma sul pulsante, secondo emette la licenza sospesa.
async function sospendiLicenzaCanone(bottone, idCanone, scadenza) {
    if (bottone.dataset.conferma !== '1') {
        bottone.dataset.conferma = '1';
        bottone.innerHTML = '<i class="fas fa-pause"></i> Confermi? K-Tools torna in prova';
        return;
    }
    bottone.disabled = true;
    bottone.innerHTML = '<i class="fas fa-spinner fa-spin"></i>';
    try {
        const params = new URLSearchParams({ action: 'sospendi_licenza', canone_id: idCanone,
            note: 'Sospesa: canone non pagato' });
        const res = await fetch(`${getAPIUrl()}?${params.toString()}`);
        const result = await res.json();
        if (!result.success) throw new Error(result.error || 'Errore');
        await loadLicenzaCanone(idCanone, scadenza);
        const esito = document.getElementById(`lic-esito-${idCanone}`);
        if (esito) esito.innerHTML = `<div style="font-size:12px;color:#dc3545;font-weight:600;">⏸ Licenza ${_escControllo(result.licenza.id)} SOSPESA${result.depositata
            ? ": K-Tools dello studio torna versione di prova entro un'ora. Per riattivarlo emetti una licenza normale."
            : ': NON inviata al sito (' + _escControllo(result.errore_deposito || '') + ').'}</div>`;
    } catch (e) {
        bottone.disabled = false;
        bottone.dataset.conferma = '';
        bottone.innerHTML = '<i class="fas fa-pause"></i> Sospendi (versione di prova)';
        alert('❌ Errore: ' + e.message);
    }
}

// Primo clic: chiede conferma sul pulsante stesso; secondo clic: toglie la licenza dal registro.
async function eliminaLicenzaCanone(bottone, idCanone, scadenza, idLicenza) {
    if (bottone.dataset.conferma !== '1') {
        bottone.dataset.conferma = '1';
        bottone.innerHTML = `Elimino ${_escControllo(idLicenza)}?`;
        return;
    }
    bottone.disabled = true;
    bottone.innerHTML = '<i class="fas fa-spinner fa-spin"></i>';
    try {
        const res = await fetch(`${getAPIUrl()}?action=elimina_licenza&canone_id=${encodeURIComponent(idCanone)}&licenza_id=${encodeURIComponent(idLicenza)}`);
        const result = await res.json();
        if (!result.success) throw new Error(result.error || 'Errore');
        await loadLicenzaCanone(idCanone, scadenza);
    } catch (e) {
        bottone.disabled = false;
        bottone.innerHTML = '<i class="fas fa-trash"></i>';
        bottone.dataset.conferma = '';
        alert('❌ Errore: ' + e.message);
    }
}

async function copiaLicenza(bottone, codice) {
    try {
        await navigator.clipboard.writeText(codice);
        bottone.innerHTML = '<i class="fas fa-check"></i> Copiato';
    } catch (e) {
        window.prompt('Copia il codice della licenza:', codice);
    }
}

async function toggleControlliCanoneCard(idCanone) {
    const box = document.getElementById(`canone-controlli-${idCanone}`);
    if (!box) return;
    if (box.style.display === 'none' || box.style.display === '') {
        box.style.display = 'block';
        await loadControlliCanoneCard(idCanone);
    } else {
        box.style.display = 'none';
    }
}

async function loadControlliCanoneCard(idCanone) {
    const box = document.getElementById(`canone-controlli-${idCanone}`);
    if (!box) return;
    box.innerHTML = '<div style="font-size:12px;color:#888;">⏳ Caricamento controlli...</div>';
    try {
        const res = await fetch(`${getAPIUrl()}?action=get_controlli&canone_id=${encodeURIComponent(idCanone)}`);
        const result = await res.json();
        if (!result.success) throw new Error(result.error || 'Errore');
        box.innerHTML = renderControlliCanoneCard(idCanone, result.controlli || []);
    } catch (e) {
        box.innerHTML = `<div style="font-size:12px;color:#dc3545;">Errore controlli: ${_escControllo(e.message)}</div>`;
    }
}

function renderControlliCanoneCard(idCanone, controlli) {
    if (!controlli.length) return '<div style="font-size:12px;color:#888;">Nessun controllo generato.</div>';
    const rows = controlli.map(c => {
        const eseguito = c.stato === 'Eseguito';
        const badge = eseguito
            ? `<span style="color:#28a745;font-weight:600;">✓ Eseguito${c.dataEseguita ? ' il ' + c.dataEseguita : ''}</span>`
            : `<span style="color:#fd7e14;font-weight:600;">◷ Da fare</span>`;
        const reportHtml = c.report ? `<div style="font-size:12px;color:#555;margin-top:2px;white-space:pre-wrap;">${_escControllo(c.report)}</div>` : '';
        const etichetta = c.etichetta || ('Controllo ' + c.nControllo);
        const dataVal = (eseguito && c.dataEseguita) ? c.dataEseguita.split('/').reverse().join('-') : '';
        return `
        <div style="border:1px solid #e9ecef;border-radius:6px;padding:8px;margin-bottom:6px;">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;">
                <div>
                    <strong style="font-size:13px;">${_escControllo(etichetta)}</strong>
                    <div style="font-size:12px;">${badge}</div>
                    ${reportHtml}
                </div>
                <button class="btn-small" onclick="toggleVccForm('${c.idControllo}')">
                    ${eseguito ? '<i class="fas fa-pen"></i> Modifica' : '<i class="fas fa-check"></i> Registra'}
                </button>
            </div>
            <div id="vcc-form-${c.idControllo}" style="display:none;margin-top:8px;">
                <input type="date" id="vcc-data-${c.idControllo}" value="${dataVal}" style="width:100%;margin-bottom:6px;">
                <textarea id="vcc-report-${c.idControllo}" rows="3" placeholder="Report / note del controllo..." style="width:100%;margin-bottom:6px;">${_escControllo(c.report || '')}</textarea>
                <div style="display:flex;gap:6px;flex-wrap:wrap;">
                    <button class="btn-small btn-storico-detail" onclick="submitControlloCard('${idCanone}','${c.idControllo}')"><i class="fas fa-save"></i> Salva</button>
                    <button class="btn-small" onclick="document.getElementById('vcc-form-${c.idControllo}').style.display='none'">Annulla</button>
                    ${eseguito ? `<button class="btn-small" style="color:#dc3545;" onclick="resetControlloCard('${idCanone}','${c.idControllo}')">Azzera</button>` : ''}
                </div>
            </div>
        </div>`;
    }).join('');
    return `<div style="font-size:12px;color:#888;margin-bottom:4px;">Controlli del ciclo (${controlli.length})</div>${rows}`;
}

function toggleVccForm(idControllo) {
    const f = document.getElementById(`vcc-form-${idControllo}`);
    if (f) f.style.display = f.style.display === 'none' ? 'block' : 'none';
}

async function submitControlloCard(idCanone, idControllo) {
    const data = document.getElementById(`vcc-data-${idControllo}`)?.value || '';
    const report = document.getElementById(`vcc-report-${idControllo}`)?.value || '';
    try {
        const params = new URLSearchParams({ action: 'registra_controllo', id_controllo: idControllo, data_eseguita: data, report: report });
        const res = await fetch(`${getAPIUrl()}?${params.toString()}`);
        const result = await res.json();
        if (!result.success) throw new Error(result.error || 'Errore registrazione');
        window.markTabDirty && window.markTabDirty('vendite');
        await loadControlliCanoneCard(idCanone);
    } catch (e) {
        console.error('Errore submitControlloCard:', e);
        alert('❌ Errore: ' + e.message);
    }
}

async function resetControlloCard(idCanone, idControllo) {
    if (!confirm('Azzerare questo controllo (rimuove data e report, torna "Da fare")?')) return;
    try {
        const params = new URLSearchParams({ action: 'update_controllo', id_controllo: idControllo, stato: 'Da fare' });
        const res = await fetch(`${getAPIUrl()}?${params.toString()}`);
        const result = await res.json();
        if (!result.success) throw new Error(result.error || 'Errore');
        await loadControlliCanoneCard(idCanone);
    } catch (e) {
        console.error('Errore resetControlloCard:', e);
        alert('❌ Errore: ' + e.message);
    }
}

// =======================================================================
// === RIEPILOGO FIRME DIGITALI ===
// =======================================================================

let firmeData = [];
let firmeFilterTimer = null;

async function loadFirmeRiepilogo(opzioni) {
    const container = document.getElementById('firmeContainer');
    if (!container) return;

    // Recupera SEMPRE tutte le firme: il filtro per stato è client-side
    // (filterFirme), così la rilevazione dei rinnovi lato server lavora
    // sempre sulla lista completa.
    const cliente = (document.getElementById('firme-filter-cliente')?.value || '').trim();

    return _crmCacheListe().carica({
        // Con il filtro cliente lato server attivo la risposta è parziale: niente cache.
        chiave: cliente ? null : 'vendite_firme',
        contenitore: 'firmeContainer',
        forzato: !!(opzioni && opzioni.forzato),
        aggiorna: () => loadFirmeRiepilogo({ forzato: true }),

        caricamento: () => {
            container.innerHTML = '<div class="loading-scadenze">Caricamento firme...</div>';
        },

        scarica: async (opzioniFetch) => {
            let url = `${getAPIUrl()}?action=get_firme_riepilogo`;
            if (cliente) url += `&cliente_nome=${encodeURIComponent(cliente)}`;

            const response = await fetch(url, opzioniFetch);
            const result   = await response.json();
            if (!result.success) throw new Error(result.error || 'Errore sconosciuto');
            return result.firme || [];
        },

        mostra: (firme) => {
            firmeData = firme;
            populateFirmeClientFilter(firmeData);
            filterFirme();   // applica il filtro di default (nasconde le rinnovate/storico)
        },

        errore: (error) => {
            container.innerHTML = `<div class="empty-state"><div class="empty-state-icon">⚠️</div><div>Errore: ${error.message}</div></div>`;
        }
    });
}

function populateFirmeClientFilter(firme) {
    const datalist = document.getElementById('firme-client-list');
    if (!datalist) return;
    const nomi = [...new Set(firme.map(f => f.nomeCliente).filter(Boolean))].sort();
    datalist.innerHTML = nomi.map(n => `<option value="${n}">`).join('');
}

function filterFirmeDebounced() {
    clearTimeout(firmeFilterTimer);
    firmeFilterTimer = setTimeout(filterFirme, 300);
}

function filterFirme() {
    const filtroCliente = (document.getElementById('firme-filter-cliente')?.value || '').trim().toLowerCase();
    const filtroStato   = (document.getElementById('firme-filter-stato')?.value || '').toLowerCase();

    const filtered = (firmeData || []).filter(f => {
        const matchCliente = !filtroCliente || f.nomeCliente.toLowerCase().includes(filtroCliente);
        const stL = (f.stato || '').toLowerCase();

        let matchStato;
        if (filtroStato === '')           matchStato = stL !== 'rinnovato';  // default: nascondi lo storico
        else if (filtroStato === 'tutti') matchStato = true;
        else                              matchStato = stL === filtroStato;

        return matchCliente && matchStato;
    });
    renderFirme(filtered);
}

function renderFirme(firme) {
    firmeUltime = firme || [];
    const container = document.getElementById('firmeContainer');
    if (!container) return;

    if (!firme.length) {
        container.innerHTML = `<div class="empty-state"><div class="empty-state-icon">📭</div><div>Nessuna firma trovata</div></div>`;
        return;
    }

    // Ordina per data inizio discendente (più recenti prima)
    const parseDate = s => { if (!s) return 0; const p = s.split('/'); return new Date(p[2], p[1]-1, p[0]).getTime(); };
    const sorted = [...firme].sort((a, b) => parseDate(b.dataInizio) - parseDate(a.dataInizio));

    let html = '';
    sorted.forEach(f => {
        const stL        = (f.stato || '').toLowerCase();
        const isAttivo   = stL === 'attivo';
        const isRinnovata = stL === 'rinnovato' || f.rinnovata === true;
        const statoClass = isAttivo ? 'attivo' : 'scaduto';

        let scadenzaInfo = '';
        if (isRinnovata) {
            scadenzaInfo = `<span style="color:#6c757d;">Rinnovata — sostituita dalla firma successiva</span>`;
        } else if (f.giorniAllaScadenza !== null) {
            if (f.giorniAllaScadenza < 0) {
                scadenzaInfo = `<span style="color:#dc3545;">Scaduta da ${Math.abs(f.giorniAllaScadenza)} giorni</span>`;
            } else if (f.giorniAllaScadenza <= 60) {
                scadenzaInfo = `<span style="color:#fd7e14;">Scade tra ${f.giorniAllaScadenza} giorni</span>`;
            } else {
                scadenzaInfo = `<span style="color:#28a745;">Scade tra ${f.giorniAllaScadenza} giorni</span>`;
            }
        }

        const statoBadge = isRinnovata
            ? `<span class="storico-badge" style="background:#e2e3f3;color:#4b3fae;">Rinnovato</span>`
            : `<span class="storico-badge ${statoClass}">${f.stato}</span>`;

        html += `
        <div class="storico-card">
            <div class="storico-card-header">
                <span class="storico-id">${f.idFirma} &nbsp;<span style="color:#888;font-weight:400;font-size:13px;">${f.tipo}</span></span>
                ${statoBadge}
            </div>
            <div class="storico-descrizione" style="color:#555;">${f.titolare
                ? `<strong>${escHtmlFirma(f.titolare)}</strong> <span style="color:#888;">— paga ${escHtmlFirma(f.nomeCliente)}</span>`
                : f.nomeCliente}</div>
            ${(f.cfTitolare || f.pivaTitolare || f.nascitaTitolare) ? `<div class="storico-date" style="color:#666;">${[f.cfTitolare ? 'C.F. ' + escHtmlFirma(f.cfTitolare) : '', f.pivaTitolare ? 'P.IVA ' + escHtmlFirma(f.pivaTitolare) : '', f.nascitaTitolare ? 'nato/a il ' + escHtmlFirma(f.nascitaTitolare) : ''].filter(Boolean).join(' · ')}</div>` : ''}
            <div class="firma-card-body">
                <div class="firma-stat">
                    <span class="storico-stat-label">Inizio</span>
                    <span class="storico-stat-value">${f.dataInizio || '—'}</span>
                </div>
                <div class="firma-stat">
                    <span class="storico-stat-label">Scadenza</span>
                    <span class="storico-stat-value">${f.dataScadenza || '—'}</span>
                </div>
                <div class="firma-stat">
                    <span class="storico-stat-label">Importo</span>
                    <span class="storico-stat-value">€ ${parseFloat(f.importo).toFixed(2)}</span>
                </div>
            </div>
            ${scadenzaInfo ? `<div class="storico-date" style="margin-top:4px;">${scadenzaInfo}</div>` : ''}
            ${f.note ? `<div class="storico-date">${f.note}</div>` : ''}
            ${f.idPrecedente ? `<div class="storico-date" style="color:#bbb;">Rinnovo di: ${f.idPrecedente}</div>` : ''}
            ${f.nFattura
                ? `<div class="storico-date"><i class="fas fa-receipt"></i> Fattura: <strong>${f.nFattura}</strong>${f.dataFattura ? ' — ' + f.dataFattura : ''}</div>`
                : (isAttivo ? `<div class="storico-actions"><button class="btn-small" style="background:#e8f4fd;color:#0c63e4;" onclick="openFirmaFatturaModal('${f.idFirma}', '${f.nomeCliente}', '${f.tipo}')"><i class="fas fa-clipboard"></i> Registra fattura</button></div>` : '')}
            ${(isAttivo || f.idPrecedente) ? `
            <div class="storico-actions">
                ${isAttivo ? `<button class="btn-small" onclick="modificaTitolareFirma('${f.idFirma}')">
                    <i class="fas fa-user-pen"></i> Titolare
                </button>` : ''}
                ${isAttivo ? `<button class="btn-small btn-storico-detail"
                    onclick="openRinnovoModal('${f.idFirma}', 'FIRMA')">
                    <i class="fas fa-arrows-rotate"></i> Rinnova
                </button>` : ''}
                ${f.idPrecedente ? `<button class="btn-small"
                    onclick="toggleStoricoFirma('${f.idFirma}')">
                    <i class="fas fa-clock-rotate-left"></i> Storico
                </button>` : ''}
            </div>
            <div id="storico-firma-${f.idFirma}" style="display:none;margin-top:8px;"></div>` : ''}
        </div>`;
    });

    container.innerHTML = html;
}

// =======================================================================
// === STORICO PACCHETTI ===
// =======================================================================

let storicoData = [];
let storicoFilterTimer = null;

async function loadStoricoPackages(opzioni) {
    const container = document.getElementById('storicoContainer');
    if (!container) return;

    const cliente = (document.getElementById('storico-filter-cliente')?.value || '').trim();
    const stato   = document.getElementById('storico-filter-stato')?.value || '';

    return _crmCacheListe().carica({
        // Con i filtri lato server attivi la risposta è parziale: niente cache.
        chiave: (cliente || stato) ? null : 'vendite_pacchetti',
        contenitore: 'storicoContainer',
        forzato: !!(opzioni && opzioni.forzato),
        aggiorna: () => loadStoricoPackages({ forzato: true }),

        caricamento: () => {
            container.innerHTML = '<div class="loading-scadenze">Caricamento storico...</div>';
        },

        scarica: async (opzioniFetch) => {
            let url = `${getAPIUrl()}?action=get_pacchetti_storico`;
            if (cliente) url += `&cliente_nome=${encodeURIComponent(cliente)}`;
            if (stato)   url += `&stato=${encodeURIComponent(stato)}`;

            const response = await fetch(url, opzioniFetch);
            const result   = await response.json();
            if (!result.success) throw new Error(result.error || 'Errore sconosciuto');
            return result.pacchetti || [];
        },

        mostra: (pacchetti) => {
            storicoData = pacchetti;
            populateStoricoClientFilter(storicoData);
            renderStorico(storicoData);
        },

        errore: (error) => {
            container.innerHTML = `<div class="empty-state"><div class="empty-state-icon">⚠️</div><div>Errore: ${error.message}</div></div>`;
        }
    });
}

function populateStoricoClientFilter(pacchetti) {
    const datalist = document.getElementById('storico-client-list');
    if (!datalist) return;
    const nomi = [...new Set(pacchetti.map(p => p.nomeCliente).filter(Boolean))].sort();
    datalist.innerHTML = nomi.map(n => `<option value="${n}">`).join('');
}

function filterStoricoDebounced() {
    clearTimeout(storicoFilterTimer);
    storicoFilterTimer = setTimeout(filterStorico, 300);
}

function filterStorico() {
    if (!storicoData.length) return;
    const filtroCliente = (document.getElementById('storico-filter-cliente')?.value || '').trim().toLowerCase();
    const filtroStato   = (document.getElementById('storico-filter-stato')?.value || '').toUpperCase();

    const filtered = storicoData.filter(p => {
        const matchCliente = !filtroCliente || p.nomeCliente.toLowerCase().includes(filtroCliente);
        const matchStato   = !filtroStato   || p.stato.toUpperCase() === filtroStato;
        return matchCliente && matchStato;
    });
    renderStorico(filtered);
}

function renderStorico(pacchetti) {
    const container = document.getElementById('storicoContainer');
    if (!container) return;

    if (!pacchetti.length) {
        container.innerHTML = `<div class="empty-state"><div class="empty-state-icon">📭</div><div>Nessun pacchetto trovato</div></div>`;
        return;
    }

    // Raggruppa per cliente
    const gruppi = {};
    pacchetti.forEach(p => {
        const k = p.nomeCliente || '—';
        if (!gruppi[k]) gruppi[k] = [];
        gruppi[k].push(p);
    });

    let html = '';
    Object.keys(gruppi).sort().forEach(cliente => {
        html += `<div class="storico-gruppo">
            <div class="storico-gruppo-header"><i class="fas fa-user"></i> ${cliente}</div>`;
        gruppi[cliente].forEach(p => {
            const statoClass = p.stato.toUpperCase() === 'ATTIVO'    ? 'attivo'
                             : p.stato.toUpperCase() === 'TERMINATO' ? 'terminato'
                             : p.stato.toUpperCase() === 'OVER'      ? 'over'
                             :                                          'scaduto';
            const percUsata = p.oreAcquistate > 0
                ? Math.min(100, Math.round((p.oreUtilizzate / p.oreAcquistate) * 100))
                : 0;
            html += `
            <div class="storico-card">
                <div class="storico-card-header">
                    <span class="storico-id">${p.idPacchetto}</span>
                    <span class="storico-badge ${statoClass}">${p.stato}</span>
                </div>
                ${p.descrizione ? `<div class="storico-descrizione">${p.descrizione}</div>` : ''}
                <div class="storico-card-body">
                    <div class="storico-stat">
                        <span class="storico-stat-label">Acquistate</span>
                        <span class="storico-stat-value">${p.oreAcquistate}h</span>
                    </div>
                    <div class="storico-stat">
                        <span class="storico-stat-label">Utilizzate</span>
                        <span class="storico-stat-value">${p.oreUtilizzate}h</span>
                    </div>
                    <div class="storico-stat">
                        <span class="storico-stat-label">Residue</span>
                        <span class="storico-stat-value" style="color:${p.oreResidue < 0 ? '#dc3545' : '#6c757d'};">${p.oreResidue}h</span>
                    </div>
                    <div class="storico-stat">
                        <span class="storico-stat-label">Importo</span>
                        <span class="storico-stat-value">€ ${parseFloat(p.importo).toFixed(2)}</span>
                    </div>
                </div>
                <div class="storico-progress-bar">
                    <div class="storico-progress-fill ${statoClass}" style="width:${percUsata}%"></div>
                </div>
                <div class="storico-date">
                    ${p.dataAcquisto ? `Acquisto: ${p.dataAcquisto}` : ''}
                    ${p.dataAcquisto && p.dataScadenza ? ' &nbsp;•&nbsp; ' : ''}
                    ${p.dataScadenza ? `Scadenza: ${p.dataScadenza}` : ''}
                </div>
                <div class="storico-actions">
                    <button class="btn-small btn-storico-detail"
                        onclick="openPacchettoDettaglio('${p.idPacchetto}', '${(p.descrizione || p.idPacchetto).replace(/'/g,"\\'")}', {nomeCliente:'${p.nomeCliente.replace(/'/g,"\\'")}',oreAcquistate:${p.oreAcquistate},dataAcquisto:'${p.dataAcquisto}',dataScadenza:'${p.dataScadenza}'})">
                        <i class="fas fa-list"></i> Dettaglio interventi
                    </button>
                    <button class="btn-small btn-storico-detail" onclick="openModificaPacchetto('${p.idPacchetto}')">
                        <i class="fas fa-pen"></i> Modifica
                    </button>
                </div>
            </div>`;
        });
        html += `</div>`;
    });

    container.innerHTML = html;
}

// =======================================================================
// === MODIFICA PACCHETTO ===
// =======================================================================
// Corregge ore acquistate, importo, descrizione e data di un pacchetto già inserito.
// Scadenza, residue e stato sono formule del foglio: si ricalcolano da sole.

function openModificaPacchetto(idPacchetto) {
    const p = storicoData.find(x => x.idPacchetto === idPacchetto);
    if (!p) return;
    const esc = s => (s || '').toString().replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
    const d = (p.dataAcquisto || '').split('/');
    const dataIso = d.length === 3 ? `${d[2]}-${d[1].padStart(2, '0')}-${d[0].padStart(2, '0')}` : '';

    document.getElementById('modificaPacchettoModal')?.remove();
    document.body.insertAdjacentHTML('beforeend', `
        <div id="modificaPacchettoModal" class="modal active">
            <div class="modal-content" style="max-width: 460px;">
                <div class="modal-header">
                    <h2><i class="fas fa-pen"></i> Modifica ${esc(p.idPacchetto)}</h2>
                    <button class="close-btn" onclick="closeModificaPacchetto()">✕</button>
                </div>
                <div class="modal-body" style="display:grid; gap:12px;">
                    <div style="color:#6c757d;">${esc(p.nomeCliente)} · utilizzate ${p.oreUtilizzate}h</div>
                    <label>Ore acquistate
                        <input type="number" id="modPacchettoOre" step="0.5" min="0.5" value="${p.oreAcquistate}"></label>
                    <label>Importo (€)
                        <input type="number" id="modPacchettoImporto" step="0.01" min="0.01" value="${p.importo}"></label>
                    <label>Data acquisto
                        <input type="date" id="modPacchettoData" value="${dataIso}"></label>
                    <label>Descrizione
                        <input type="text" id="modPacchettoDescrizione" value="${esc(p.descrizione)}"></label>
                    <div style="font-size:0.85em; color:#6c757d;">Scadenza, ore residue e stato si ricalcolano da soli. Una proforma già emessa non cambia.</div>
                    <div style="display:flex; gap:10px; justify-content:flex-end;">
                        <button class="btn-secondary" onclick="closeModificaPacchetto()">Annulla</button>
                        <button class="btn-primary" id="modPacchettoSalva" onclick="salvaModificaPacchetto('${esc(p.idPacchetto)}')"><i class="fas fa-save"></i> Salva</button>
                    </div>
                </div>
            </div>
        </div>`);
}

function closeModificaPacchetto() {
    document.getElementById('modificaPacchettoModal')?.remove();
}

async function salvaModificaPacchetto(idPacchetto) {
    const btn = document.getElementById('modPacchettoSalva');
    const params = new URLSearchParams({
        action: 'modifica_pacchetto',
        id_pacchetto: idPacchetto,
        ore_acquistate: document.getElementById('modPacchettoOre').value,
        importo: document.getElementById('modPacchettoImporto').value,
        data_acquisto: document.getElementById('modPacchettoData').value,
        descrizione: document.getElementById('modPacchettoDescrizione').value
    });
    try {
        if (btn) { btn.disabled = true; btn.textContent = 'Salvataggio...'; }
        const response = await fetch(`${getAPIUrl()}?${params}`);
        const result = await response.json();
        if (!result.success) throw new Error(result.error || 'Errore sconosciuto');
        closeModificaPacchetto();
        loadStoricoPackages({ forzato: true });
    } catch (error) {
        alert('❌ Errore: ' + error.message);
        if (btn) { btn.disabled = false; btn.innerHTML = '<i class="fas fa-save"></i> Salva'; }
    }
}

// =======================================================================
// === STAMPA RIEPILOGO PACCHETTO ===
// =======================================================================

function stampaPacchettoRiepilogo(idPacchetto, nomeCliente, descrizione, rows, totOre, totExtra, totCosto, dataAcquisto, dataScadenza, oreAcquistate) {
    const oggi = new Date().toLocaleDateString('it-IT');

    const oreNormali   = rows.filter(r => r.modAddebito !== 'Omaggio').reduce((s,r) => s + (parseFloat(r.ore)||0), 0);
    const oreAbbuonate = rows.filter(r => r.modAddebito === 'Omaggio').reduce((s,r) => s + (parseFloat(r.ore)||0), 0);

    const orePerc = oreAcquistate > 0 ? Math.min(100, Math.round((oreNormali / oreAcquistate) * 100)) : 0;

    // Tutte le righe nella stessa tabella; le righe Omaggio in verde con costo "🎁 In omaggio"
    let righe = rows.map((r, i) => {
        const isOmaggio = r.modAddebito === 'Omaggio';
        const rowBg = isOmaggio ? (i % 2 === 0 ? '#e8f5e9' : '#f0faf2') : (i % 2 === 0 ? '#f9f9f9' : '#fff');
        const costoCell = isOmaggio
            ? `<td class="right" style="color:#34a853;font-weight:600;">🎁 In omaggio</td>`
            : `<td class="right">€ ${parseFloat(r.costo).toFixed(2)}</td>`;
        return `
        <tr style="background:${rowBg};">
            <td>${r.data || '—'}</td>
            <td class="desc">${r.descrizione || '—'}</td>
            <td class="center">${r.ore}h</td>
            <td>${r.tipoIntervento || '—'}</td>
            ${costoCell}
        </tr>`;
    }).join('');

    const righeOmaggioHtml = '';

    const html = `<!DOCTYPE html>
<html lang="it">
<head>
<meta charset="UTF-8">
<title>Riepilogo ${idPacchetto}</title>
<style>
  * { margin:0; padding:0; box-sizing:border-box; }
  body { font-family: 'Segoe UI', Arial, sans-serif; color: #333; font-size: 13px; }
  .page { max-width: 900px; margin: 0 auto; padding: 40px 30px; }

  .header { display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:30px; padding-bottom:20px; border-bottom:3px solid #1a73e8; }
  .studio-name { font-size:22px; font-weight:700; color:#1a73e8; }
  .doc-info { text-align:right; color:#666; font-size:12px; }
  .doc-info .doc-title { font-size:16px; font-weight:600; color:#333; margin-bottom:4px; }

  .client-box { background:#f8f9ff; border:1px solid #d0d9f0; border-radius:8px; padding:16px 20px; margin-bottom:24px; }
  .client-box .label { font-size:11px; text-transform:uppercase; color:#888; letter-spacing:.5px; margin-bottom:4px; }
  .client-box .value { font-size:16px; font-weight:600; color:#1a73e8; }

  .meta-grid { display:grid; grid-template-columns:repeat(4,1fr); gap:12px; margin-bottom:28px; }
  .meta-card { background:#fff; border:1px solid #e0e0e0; border-radius:6px; padding:12px; text-align:center; }
  .meta-card .m-label { font-size:10px; text-transform:uppercase; color:#999; letter-spacing:.5px; }
  .meta-card .m-value { font-size:18px; font-weight:700; color:#333; margin-top:4px; }
  .meta-card.highlight .m-value { color:#1a73e8; }

  .progress-wrap { margin-bottom:28px; }
  .progress-label { display:flex; justify-content:space-between; font-size:12px; color:#666; margin-bottom:6px; }
  .progress-bar { height:10px; background:#e9ecef; border-radius:5px; overflow:hidden; }
  .progress-fill { height:100%; background:linear-gradient(90deg,#1a73e8,#34a853); border-radius:5px; width:${orePerc}%; }

  table { width:100%; border-collapse:collapse; margin-bottom:28px; }
  thead tr { background:#1a73e8; color:#fff; }
  thead th { padding:10px 12px; text-align:left; font-size:12px; font-weight:600; }
  thead th.center { text-align:center; }
  thead th.right { text-align:right; }
  tbody tr.even { background:#f9f9f9; }
  tbody tr.odd  { background:#fff; }
  tbody td { padding:9px 12px; border-bottom:1px solid #f0f0f0; vertical-align:top; }
  tbody td.center { text-align:center; }
  tbody td.right  { text-align:right; }
  tbody td.desc   { max-width:300px; }
  tfoot tr { background:#1a73e8; color:#fff; }
  tfoot td { padding:10px 12px; font-weight:700; }
  tfoot td.center { text-align:center; }
  tfoot td.right  { text-align:right; }

  .footer { text-align:center; font-size:11px; color:#aaa; margin-top:30px; padding-top:15px; border-top:1px solid #e0e0e0; }

  @media print {
    body { font-size:12px; }
    .page { padding:20px; }
    .no-print { display:none !important; }
  }
</style>
</head>
<body>
<div class="page">
  <div class="header">
    <div>
      <div class="studio-name">Studio Smart</div>
      <div style="color:#666;font-size:13px;margin-top:4px;">Riepilogo Interventi Pacchetto Ore</div>
    </div>
    <div class="doc-info">
      <div class="doc-title">${idPacchetto}</div>
      <div>Generato il ${oggi}</div>
      ${dataAcquisto ? `<div>Acquisto: ${dataAcquisto}</div>` : ''}
      ${dataScadenza ? `<div>Scadenza: ${dataScadenza}</div>` : ''}
    </div>
  </div>

  <div class="client-box">
    <div class="label">Cliente</div>
    <div class="value">${nomeCliente}</div>
    ${descrizione ? `<div style="color:#666;font-size:13px;margin-top:4px;">${descrizione}</div>` : ''}
  </div>

  <div class="meta-grid">
    <div class="meta-card highlight">
      <div class="m-label">Ore acquistate</div>
      <div class="m-value">${oreAcquistate}h</div>
    </div>
    <div class="meta-card">
      <div class="m-label">Ore utilizzate</div>
      <div class="m-value">${totOre.toFixed(1)}h</div>
    </div>
    ${oreAbbuonate > 0 ? `
    <div class="meta-card" style="border-color:#34a853;">
      <div class="m-label" style="color:#34a853;">In omaggio</div>
      <div class="m-value" style="color:#34a853;">🎁 ${oreAbbuonate.toFixed(1)}h</div>
    </div>` : `
    <div class="meta-card">
      <div class="m-label">Totale €</div>
      <div class="m-value">€ ${totCosto.toFixed(2)}</div>
    </div>`}
  </div>

  <div class="progress-wrap">
    <div class="progress-label">
      <span>Utilizzo ore</span>
      <span>${orePerc}%</span>
    </div>
    <div class="progress-bar"><div class="progress-fill"></div></div>
  </div>

  <table>
    <thead>
      <tr>
        <th>Data</th>
        <th>Descrizione</th>
        <th class="center">Ore</th>
        <th>Tipo</th>
        <th class="right">Costo €</th>
      </tr>
    </thead>
    <tbody>${righe}</tbody>
    <tfoot>
      <tr>
        <td colspan="2" style="text-align:right;">TOTALE</td>
        <td class="center">${totOre.toFixed(2)}h</td>
        <td style="color:#34a853;font-weight:600;">${oreAbbuonate > 0 ? '🎁 ' + oreAbbuonate.toFixed(1) + 'h omaggio' : ''}</td>
        <td class="right">€ ${totCosto.toFixed(2)}</td>
      </tr>
    </tfoot>
  </table>

  ${righeOmaggioHtml}

  <div class="footer">Studio Smart &mdash; Riepilogo generato automaticamente il ${oggi}</div>
</div>
<script>window.onload = () => window.print();<\/script>
</body>
</html>`;

    const win = window.open('', '_blank');
    win.document.write(html);
    win.document.close();
}

// =======================================================================
// === TITOLARE DELLA FIRMA (15/12/2026) ===
// =======================================================================
// Il cliente è chi paga; il titolare è la persona a cui è intestato il dispositivo.

function escHtmlFirma(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

let firmeUltime = [];

function modificaTitolareFirma(idFirma) {
    const f = firmeUltime.find(x => x.idFirma === idFirma) || {};
    const daGg = s => { const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(s || ''); return m ? `${m[3]}-${m[2]}-${m[1]}` : ''; };
    const fondo = document.createElement('div');
    fondo.className = 'modal active';
    fondo.innerHTML = `<div class="modal-content" style="max-width:460px;">
        <h3 style="margin-top:0;">Titolare della firma ${escHtmlFirma(idFirma)}</h3>
        <p style="color:#666;margin-top:0;">Paga: ${escHtmlFirma(f.nomeCliente || '')}. Lascia vuoto il nome se il titolare è il cliente stesso. Nessun campo è obbligatorio.</p>
        <div class="form-group"><label>Titolare</label><input type="text" id="titNome" value="${escHtmlFirma(f.titolare || '')}" placeholder="Es. Avv. Mario Rossi"></div>
        <div class="form-group"><label>Codice fiscale</label><input type="text" id="titCf" value="${escHtmlFirma(f.cfTitolare || '')}" style="text-transform:uppercase;"></div>
        <div class="form-group"><label>Partita IVA</label><input type="text" id="titPiva" value="${escHtmlFirma(f.pivaTitolare || '')}"></div>
        <div class="form-group"><label>Data di nascita</label><input type="date" id="titNascita" value="${daGg(f.nascitaTitolare)}"></div>
        <div style="display:flex;gap:8px;justify-content:flex-end;">
            <button type="button" class="btn-small" id="titAnnulla">Annulla</button>
            <button type="button" class="btn-primary" id="titSalva" style="width:auto;">Salva</button>
        </div></div>`;
    document.body.appendChild(fondo);
    const chiudi = () => fondo.remove();
    fondo.querySelector('#titAnnulla').addEventListener('click', chiudi);
    fondo.addEventListener('click', e => { if (e.target === fondo) chiudi(); });
    fondo.querySelector('#titSalva').addEventListener('click', async () => {
        const btn = fondo.querySelector('#titSalva');
        btn.disabled = true; btn.textContent = 'Salvataggio...';
        const v = id => encodeURIComponent(fondo.querySelector(id).value.trim());
        try {
            const r = await fetch(`${getAPIUrl()}?action=update_titolare_firma&firma_id=${encodeURIComponent(idFirma)}`
                + `&titolare=${v('#titNome')}&cf_titolare=${v('#titCf')}&piva_titolare=${v('#titPiva')}&nascita_titolare=${v('#titNascita')}`);
            const res = await r.json();
            if (!res.success) throw new Error(res.error || 'Errore sconosciuto');
            window.markTabDirty && window.markTabDirty('vendite');
            chiudi();
            riepilogoLoaded.firme = false;
            loadFirmeRiepilogo();
        } catch (err) {
            alert('❌ Errore: ' + err.message);
            btn.disabled = false; btn.textContent = 'Salva';
        }
    });
}
window.modificaTitolareFirma = modificaTitolareFirma;

// =======================================================================
// === FATTURA FIRMA DIGITALE ===
// =======================================================================

function openFirmaFatturaModal(idFirma, nomeCliente, tipo) {
    document.getElementById('firmaFatturaId').value = idFirma;
    document.getElementById('firmaFatturaInfo').textContent = `${idFirma} — ${nomeCliente} (${tipo})`;
    const oggi = new Date().toISOString().split('T')[0];
    document.getElementById('firmaFatturaData').value = oggi;
    document.getElementById('firmaFatturaN').value = '';
    const modal = document.getElementById('firmaFatturaModal');
    if (modal) modal.classList.add('active');
}

function closeFirmaFatturaModal() {
    const modal = document.getElementById('firmaFatturaModal');
    if (modal) modal.classList.remove('active');
}

async function submitFirmaFattura(e) {
    e.preventDefault();
    const idFirma    = document.getElementById('firmaFatturaId').value;
    const nFattura   = document.getElementById('firmaFatturaN').value.trim();
    const dataFattura = document.getElementById('firmaFatturaData').value;

    const btn = document.getElementById('firmaFatturaSubmitBtn');
    const origText = btn.textContent;
    btn.disabled = true;
    btn.textContent = 'Salvataggio...';

    try {
        const params = `firma_id=${encodeURIComponent(idFirma)}&n_fattura=${encodeURIComponent(nFattura)}&data_fattura=${dataFattura}`;
        const response = await fetch(`${getAPIUrl()}?action=update_fattura_firma&${params}`);
        const result   = await response.json();
        if (!result.success) throw new Error(result.error || 'Errore sconosciuto');
        window.markTabDirty && window.markTabDirty('vendite');
        window.markTabDirty && window.markTabDirty('fatture');
        closeFirmaFatturaModal();
        riepilogoLoaded.firme = false;
        loadFirmeRiepilogo();
    } catch (error) {
        console.error('Errore registrazione fattura firma:', error);
        alert('❌ Errore: ' + error.message);
    } finally {
        btn.disabled = false;
        btn.textContent = origText;
    }
}

// =======================================================================
// === QODNET — registro vendite e provvigioni ===
// =======================================================================
// I servizi si rinnovano da soli: le scadenze servono solo a controllare che
// ogni periodo sia coperto da una provvigione (vista Servizi). Le provvigioni
// si fatturano a QODNET quando si vuole (vista Provvigioni).

let qodnetDati = null;            // { righe, servizi, saldo, prodottiNoti }
let qodnetFilterTimer = null;
let qodnetSelezione = new Set();  // id righe scelte per la fatturazione
let qodnetRigaOriginale = null;   // valori del modal di modifica all'apertura
let qodnetContatoreRighe = 0;

// Regola provvigionale: 10% Hosting, Domini/DNS, MailFort/LibraESVA; 20% il resto.
// Stessa regola in Backend/QODNET.js (percentualeQODNET_).
function percentualeQodnet(prodotto) {
    return /hosting|dominio|domini|dns|mailfort|libraesva/i.test(prodotto || '') ? 10 : 20;
}

function escQodnet(s) {
    return (s === null || s === undefined ? '' : String(s))
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function euroQodnet(n) {
    if (n === '' || n === null || n === undefined || isNaN(n)) return '—';
    return '€ ' + Number(n).toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function isoQodnet(d) {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Fine periodo annuale: stesso giorno dell'anno dopo, meno un giorno (come nei report) */
function fineAnnoQodnet(isoInizio) {
    const p = isoInizio.split('-').map(Number);
    const d = new Date(p[0] + 1, p[1] - 1, p[2]);
    d.setDate(d.getDate() - 1);
    return isoQodnet(d);
}

async function chiamaQodnet(action, params) {
    const qs = Object.keys(params || {})
        .map(k => `${k}=${encodeURIComponent(params[k] === undefined || params[k] === null ? '' : params[k])}`)
        .join('&');
    const response = await fetch(`${getAPIUrl()}?action=${action}${qs ? '&' + qs : ''}`);
    const result = await response.json();
    if (!result.success) throw new Error(result.error || 'Errore sconosciuto');
    return result;
}

function dopoScritturaQodnet() {
    window.markTabDirty && window.markTabDirty('vendite');
    riepilogoLoaded.qodnet = true;
    return loadQodnetRiepilogo({ forzato: true });
}

// -----------------------------------------------------------------------
// Registra vendita / documento
// -----------------------------------------------------------------------

function openQodnetForm() {
    const modal = document.getElementById('qodnetModal');
    if (!modal) return;

    const datalist = document.getElementById('qodnet-client-list');
    if (datalist && datalist.options.length === 0) {
        fetch(`${getAPIUrl()}?action=get_data`)
            .then(r => r.json())
            .then(result => {
                if (result && result.clients) {
                    const nomi = result.clients
                        .map(c => typeof c === 'string' ? c : (c.name || ''))
                        .filter(Boolean).sort();
                    datalist.innerHTML = nomi.map(n => `<option value="${escQodnet(n)}">`).join('');
                }
            })
            .catch(() => {});
    }
    aggiornaProdottiNotiQodnet();

    document.getElementById('qodnetForm').reset();
    document.getElementById('qodnetDataDocumento').value = isoQodnet(new Date());
    document.getElementById('qodnetRighe').innerHTML = '';
    aggiornaStatoDocQodnet();
    aggiungiRigaQodnet();
    modal.classList.add('active');
}

function closeQodnetModal() {
    const modal = document.getElementById('qodnetModal');
    if (modal) modal.classList.remove('active');
}

function aggiornaProdottiNotiQodnet() {
    const list = document.getElementById('qodnet-prodotti-list');
    if (!list) return;
    const base = [
        'Microsoft 365 Business Basic', 'Microsoft 365 Business Standard', 'Microsoft 365 Apps for Business',
        'Microsoft Defender for Business', 'Exchange Online Plan 1', 'Exchange Online Plan 2',
        'MailFort / LibraESVA - Email Security Gateway', 'Web Hosting Essential', 'Web Hosting Professional',
        'Dominio e gestione DNS', 'Gestione completa WordPress'
    ];
    const noti = (qodnetDati && qodnetDati.prodottiNoti) || [];
    const tutti = [...new Set([...noti, ...base])].sort();
    list.innerHTML = tutti.map(p => `<option value="${escQodnet(p)}">`).join('');
}

function aggiornaStatoDocQodnet() {
    const doc = (document.getElementById('qodnetDocumento')?.value || '').trim();
    const sel = document.getElementById('qodnetStatoDocumento');
    if (sel) sel.disabled = !doc;
}

function aggiungiRigaQodnet() {
    const n = ++qodnetContatoreRighe;
    const oggi = isoQodnet(new Date());
    const div = document.createElement('div');
    div.className = 'qodnet-riga-form';
    div.dataset.riga = n;
    div.innerHTML = `
        <div class="qodnet-riga-top">
            <input type="text" class="qr-prodotto" list="qodnet-prodotti-list" placeholder="Prodotto / servizio *" autocomplete="off">
            <button type="button" class="qodnet-riga-x" title="Togli voce" onclick="togliRigaQodnet(${n})">&times;</button>
        </div>
        <div class="qodnet-riga-griglia">
            <input type="text" class="qr-dettaglio" placeholder="Dominio / dettaglio">
            <label class="qodnet-mini">Qtà <input type="number" class="qr-quantita" min="1" step="1" value="1"></label>
            <select class="qr-tipo" title="Tipo">
                <option value="">Tipo automatico</option>
                <option value="Nuovo">Nuovo</option>
                <option value="Rinnovo">Rinnovo</option>
                <option value="Integrazione">Integrazione / upselling</option>
            </select>
        </div>
        <div class="qodnet-riga-griglia">
            <label class="qodnet-check"><input type="checkbox" class="qr-unatantum"> Una tantum</label>
            <label class="qodnet-mini qr-periodo">Dal <input type="date" class="qr-inizio" value="${oggi}"></label>
            <label class="qodnet-mini qr-periodo">Al <input type="date" class="qr-fine" value="${fineAnnoQodnet(oggi)}"></label>
        </div>
        <div class="qodnet-riga-griglia">
            <label class="qodnet-mini">Imponibile € <input type="number" class="qr-imponibile" step="0.01" min="0" placeholder="facolt."></label>
            <label class="qodnet-mini">% <input type="number" class="qr-percentuale" step="0.1" min="0" max="100" value="20"></label>
            <label class="qodnet-mini">Provvigione € <input type="number" class="qr-provvigione" step="0.01" min="0"></label>
        </div>`;
    document.getElementById('qodnetRighe').appendChild(div);

    const q = sel => div.querySelector(sel);
    q('.qr-prodotto').addEventListener('input', () => {
        if (!q('.qr-percentuale').dataset.manuale) q('.qr-percentuale').value = percentualeQodnet(q('.qr-prodotto').value);
        ricalcolaRigaQodnet(div);
    });
    q('.qr-percentuale').addEventListener('input', () => { q('.qr-percentuale').dataset.manuale = '1'; ricalcolaRigaQodnet(div); });
    q('.qr-imponibile').addEventListener('input', () => ricalcolaRigaQodnet(div));
    q('.qr-provvigione').addEventListener('input', () => {
        q('.qr-provvigione').dataset.manuale = q('.qr-provvigione').value === '' ? '' : '1';
        aggiornaTotaleQodnet();
    });
    q('.qr-inizio').addEventListener('change', () => {
        if (q('.qr-inizio').value) q('.qr-fine').value = fineAnnoQodnet(q('.qr-inizio').value);
    });
    q('.qr-unatantum').addEventListener('change', () => {
        div.querySelectorAll('.qr-periodo').forEach(el => el.style.display = q('.qr-unatantum').checked ? 'none' : '');
    });

    q('.qr-prodotto').focus();
    aggiornaTotaleQodnet();
}

function togliRigaQodnet(n) {
    const righe = document.querySelectorAll('#qodnetRighe .qodnet-riga-form');
    if (righe.length <= 1) return;
    const div = document.querySelector(`#qodnetRighe .qodnet-riga-form[data-riga="${n}"]`);
    if (div) div.remove();
    aggiornaTotaleQodnet();
}

function ricalcolaRigaQodnet(div) {
    const imp = parseFloat(div.querySelector('.qr-imponibile').value);
    const perc = parseFloat(div.querySelector('.qr-percentuale').value);
    const provv = div.querySelector('.qr-provvigione');
    if (!provv.dataset.manuale) {
        provv.value = !isNaN(imp) && !isNaN(perc) ? (Math.round(imp * perc) / 100).toFixed(2) : '';
    }
    aggiornaTotaleQodnet();
}

function aggiornaTotaleQodnet() {
    let tot = 0;
    document.querySelectorAll('#qodnetRighe .qr-provvigione').forEach(el => tot += parseFloat(el.value) || 0);
    const box = document.getElementById('qodnetTotale');
    if (box) box.textContent = `Provvigione totale: ${euroQodnet(tot)}`;
}

async function submitQodnet(e, consentiEsistente) {
    if (e) e.preventDefault();

    const cliente   = (document.getElementById('qodnetCliente')?.value || '').trim();
    const documento = (document.getElementById('qodnetDocumento')?.value || '').trim();
    const dataDoc   = document.getElementById('qodnetDataDocumento')?.value || '';
    const statoDoc  = document.getElementById('qodnetStatoDocumento')?.value || '';
    const note      = (document.getElementById('qodnetNote')?.value || '').trim();

    if (!cliente) { alert('⚠️ Seleziona un cliente'); return; }

    const righe = [];
    let errore = '';
    document.querySelectorAll('#qodnetRighe .qodnet-riga-form').forEach((div, i) => {
        const v = sel => (div.querySelector(sel).value || '').trim();
        const prodotto = v('.qr-prodotto');
        const vuota = !prodotto && !v('.qr-imponibile') && !v('.qr-provvigione');
        if (vuota) return;
        const unaTantum = div.querySelector('.qr-unatantum').checked;
        if (!prodotto) errore = errore || `Voce ${i + 1}: manca il prodotto`;
        if (v('.qr-provvigione') === '') errore = errore || `Voce ${i + 1}: serve l'imponibile o la provvigione`;
        if (!unaTantum && (!v('.qr-inizio') || !v('.qr-fine'))) errore = errore || `Voce ${i + 1}: indica il periodo o spunta «Una tantum»`;
        righe.push({
            prodotto,
            dettaglio: v('.qr-dettaglio'),
            quantita: v('.qr-quantita') || 1,
            periodo_inizio: unaTantum ? '' : v('.qr-inizio'),
            periodo_fine: unaTantum ? '' : v('.qr-fine'),
            imponibile: v('.qr-imponibile'),
            percentuale: v('.qr-percentuale'),
            provvigione: v('.qr-provvigione'),
            tipo: unaTantum ? 'Una tantum' : v('.qr-tipo')
        });
    });
    if (errore) { alert('⚠️ ' + errore); return; }
    if (!righe.length) { alert('⚠️ Inserisci almeno una voce'); return; }

    const btn = document.getElementById('qodnetSubmitBtn');
    const origText = btn.textContent;
    btn.disabled = true;
    btn.textContent = 'Salvataggio...';

    try {
        const params = {
            cliente_nome: cliente,
            documento,
            data_documento: dataDoc,
            stato_documento: documento ? statoDoc : '',
            note,
            righe: JSON.stringify(righe)
        };
        if (consentiEsistente) params.consenti_documento_esistente = 'true';
        const result = await chiamaQodnet('insert_documento_qodnet', params);

        closeQodnetModal();
        alert(`✅ Registrate ${result.righe} voci — provvigione ${euroQodnet(result.provvigione)}` +
              (documento ? '' : '\nSenza numero documento: restano «da confermare» finché non compaiono in un report.'));
        dopoScritturaQodnet();
        switchVenditeSubtab('qodnet', 'provvigioni');
    } catch (error) {
        console.error('Errore registrazione QODNET:', error);
        if (!consentiEsistente && /già registrato/.test(error.message)) {
            if (confirm(`${error.message}\n\nAggiungere comunque queste voci allo stesso documento?`)) {
                btn.disabled = false; btn.textContent = origText;
                return submitQodnet(null, true);
            }
        } else {
            alert('❌ Errore: ' + error.message);
        }
    } finally {
        btn.disabled = false;
        btn.textContent = origText;
    }
}

// -----------------------------------------------------------------------
// Caricamento dati (una chiamata per Servizi e Provvigioni)
// -----------------------------------------------------------------------

async function loadQodnetRiepilogo(opzioni) {
    const vistaProvvigioni = document.getElementById('vsub-qodnet-provvigioni-content')?.style.display !== 'none';
    const contenitore = vistaProvvigioni ? 'qodnetProvvigioniContainer' : 'qodnetContainer';
    const container = document.getElementById(contenitore);
    if (!container) return;

    return _crmCacheListe().carica({
        chiave: 'vendite_qodnet_registro',
        contenitore,
        forzato: !!(opzioni && opzioni.forzato),
        aggiorna: () => loadQodnetRiepilogo({ forzato: true }),

        caricamento: () => {
            container.innerHTML = '<div class="loading-scadenze">Caricamento QODNET...</div>';
        },

        scarica: async (opzioniFetch) => {
            const response = await fetch(`${getAPIUrl()}?action=get_qodnet_riepilogo`, opzioniFetch);
            const result = await response.json();
            if (!result.success) throw new Error(result.error || 'Errore sconosciuto');
            return { righe: result.righe || [], servizi: result.servizi || [], saldo: result.saldo || {}, prodottiNoti: result.prodottiNoti || [] };
        },

        mostra: (dati) => {
            qodnetDati = dati;
            const esistenti = new Set(dati.righe.filter(r => r.statoProvvigione !== 'Fatturata' && r.documento).map(r => r.id));
            qodnetSelezione = new Set([...qodnetSelezione].filter(id => esistenti.has(id)));
            filterQodnet();
            renderQodnetProvvigioni();
        },

        errore: (error) => {
            container.innerHTML = `<div class="empty-state"><div class="empty-state-icon">⚠️</div><div>Errore: ${escQodnet(error.message)}</div></div>`;
        }
    });
}

// -----------------------------------------------------------------------
// Vista Servizi (copertura)
// -----------------------------------------------------------------------

function filterQodnetDebounced() {
    clearTimeout(qodnetFilterTimer);
    qodnetFilterTimer = setTimeout(filterQodnet, 250);
}

function filterQodnet() {
    if (!qodnetDati) { loadQodnetRiepilogo(); return; }
    const testo = (document.getElementById('qodnet-filter-cliente')?.value || '').trim().toLowerCase();
    const stato = document.getElementById('qodnet-filter-stato')?.value || '';
    const chiuso = s => s.stato === 'Annullato' || s.stato === 'Sostituito';

    const lista = qodnetDati.servizi.filter(s => {
        if (testo && !`${s.nomeCliente} ${s.prodotto} ${s.dettaglio}`.toLowerCase().includes(testo)) return false;
        if (stato === 'tutti') return true;
        if (stato === 'chiusi') return chiuso(s);
        if (stato) return s.stato === stato;
        return !chiuso(s);
    });
    renderQodnetServizi(lista);
}

function badgeServizioQodnet(stato) {
    const classi = { 'Coperto': 'coperto', 'In scadenza': 'inscadenza', 'Scoperto': 'scoperto', 'Annullato': 'chiuso', 'Sostituito': 'chiuso' };
    return `<span class="qodnet-badge ${classi[stato] || ''}">${escQodnet(stato)}</span>`;
}

function renderQodnetServizi(lista) {
    const container = document.getElementById('qodnetContainer');
    if (!container) return;

    const tutti = qodnetDati.servizi;
    const conta = st => tutti.filter(s => s.stato === st).length;
    const riepilogo = `
        <div class="qodnet-contatori">
            <span class="qodnet-badge scoperto">${conta('Scoperto')} scoperti</span>
            <span class="qodnet-badge inscadenza">${conta('In scadenza')} in scadenza</span>
            <span class="qodnet-badge coperto">${conta('Coperto')} coperti</span>
        </div>`;

    if (!lista.length) {
        container.innerHTML = riepilogo + `<div class="empty-state"><div class="empty-state-icon">🌐</div><div>${tutti.length ? 'Nessun servizio con questi filtri' : 'Nessun servizio registrato: inizia da «Nuova vendita»'}</div></div>`;
        return;
    }

    const gruppi = {};
    lista.forEach(s => { (gruppi[s.nomeCliente] = gruppi[s.nomeCliente] || []).push(s); });

    let html = riepilogo;
    Object.keys(gruppi).sort().forEach(cliente => {
        html += `<div class="storico-gruppo"><div class="storico-gruppo-header"><i class="fas fa-user"></i> ${escQodnet(cliente)}</div>`;
        gruppi[cliente].forEach(s => {
            let quando;
            if (s.stato === 'Scoperto') quando = `<span class="qodnet-rosso">Copertura finita il ${s.coperturaFino} — scoperto da ${Math.abs(s.giorni)} giorni</span>`;
            else if (s.stato === 'In scadenza') quando = `<span class="qodnet-arancio">Coperto fino al ${s.coperturaFino} (tra ${s.giorni} giorni)</span>`;
            else quando = `Coperto fino al ${s.coperturaFino}`;

            const chiuso = s.stato === 'Annullato' || s.stato === 'Sostituito';
            const azioni = chiuso
                ? `<button class="btn-small" onclick="statoServizioQodnet('${s.idUltimaRiga}','')"><i class="fas fa-rotate-left"></i> Segui di nuovo</button>`
                : `<button class="btn-small" onclick="statoServizioQodnet('${s.idUltimaRiga}','Annullato')"><i class="fas fa-ban"></i> Annullato</button>
                   <button class="btn-small" onclick="statoServizioQodnet('${s.idUltimaRiga}','Sostituito')"><i class="fas fa-right-left"></i> Sostituito</button>`;

            const periodi = s.periodi.slice().reverse().map(p => `
                <div class="qodnet-periodo">
                    <span>${p.inizio} → ${p.fine}</span>
                    <span>${escQodnet(p.documento || 'da confermare')}</span>
                    <span>${p.quantita > 1 ? p.quantita + ' x · ' : ''}${escQodnet(p.tipo)}</span>
                    <span>${euroQodnet(p.provvigione)}</span>
                </div>`).join('');

            html += `
            <div class="storico-card qodnet-card">
                <div class="storico-card-header">
                    <span class="storico-id">${s.quantita > 1 ? s.quantita + ' x ' : ''}${escQodnet(s.prodotto)}</span>
                    ${badgeServizioQodnet(s.stato)}
                </div>
                ${s.dettaglio ? `<div class="storico-descrizione">${escQodnet(s.dettaglio)}</div>` : ''}
                <div class="storico-date">${quando} · seguito dal ${s.dal}</div>
                <details class="qodnet-dettagli">
                    <summary>${s.periodi.length} ${s.periodi.length === 1 ? 'periodo registrato' : 'periodi registrati'}</summary>
                    ${periodi}
                </details>
                <div class="storico-actions">${azioni}</div>
            </div>`;
        });
        html += `</div>`;
    });
    container.innerHTML = html;
}

async function statoServizioQodnet(idRiga, stato) {
    const msg = stato
        ? `Segnare il servizio come «${stato}»? Non verrà più controllata la copertura.`
        : 'Tornare a controllare la copertura di questo servizio?';
    if (!confirm(msg)) return;
    try {
        await chiamaQodnet('aggiorna_righe_qodnet', { ids: idRiga, stato_servizio: stato });
        dopoScritturaQodnet();
    } catch (error) {
        alert('❌ Errore: ' + error.message);
    }
}

// -----------------------------------------------------------------------
// Vista Provvigioni (saldo e fatturazione)
// -----------------------------------------------------------------------

function righeQodnetPerDocumento(righe) {
    const docs = {};
    righe.forEach(r => {
        const k = `${r.documento}|${r.idCliente}`;
        if (!docs[k]) docs[k] = { documento: r.documento, nomeCliente: r.nomeCliente, data: r.dataDocumento, dataIso: r.dataDocumentoIso, stato: r.statoDocumento, righe: [] };
        docs[k].righe.push(r);
    });
    return Object.values(docs).sort((a, b) => (b.dataIso || '').localeCompare(a.dataIso || ''));
}

function rigaVoceQodnet(r, conCheckbox) {
    const periodo = r.unaTantum ? 'Una tantum' : `${r.inizio} → ${r.fine}`;
    const perc = r.percentuale !== '' ? `${r.percentuale}%` : '';
    const check = conCheckbox
        ? `<input type="checkbox" class="qodnet-sel" ${qodnetSelezione.has(r.id) ? 'checked' : ''} onchange="selezionaVoceQodnet('${r.id}', this.checked)">`
        : '';
    return `
        <div class="qodnet-voce">
            ${check}
            <div class="qodnet-voce-desc">
                <div>${r.quantita > 1 ? r.quantita + ' x ' : ''}${escQodnet(r.prodotto)}${r.dettaglio ? ` <small>— ${escQodnet(r.dettaglio)}</small>` : ''}</div>
                <small>${periodo}${r.unaTantum ? "" : " · " + escQodnet(r.tipo)} · imp. ${euroQodnet(r.imponibile)} ${perc}${r.note ? ' · ' + escQodnet(r.note) : ''}</small>
            </div>
            <div class="qodnet-voce-importo">${euroQodnet(r.provvigione)}</div>
            <button class="qodnet-icona" title="Modifica voce" onclick="openQodnetRigaModal('${r.id}')"><i class="fas fa-pen"></i></button>
        </div>`;
}

function renderQodnetProvvigioni() {
    const container = document.getElementById('qodnetProvvigioniContainer');
    if (!container || !qodnetDati) return;
    const { righe, saldo } = qodnetDati;

    const maturate = righe.filter(r => r.statoProvvigione !== 'Fatturata' && r.documento);
    const daConfermare = righe.filter(r => r.statoProvvigione !== 'Fatturata' && !r.documento);
    const fatturate = righe.filter(r => r.statoProvvigione === 'Fatturata');

    let html = `
        <div class="qodnet-saldo">
            <div class="qodnet-saldo-box principale">
                <div class="qodnet-saldo-label">Da fatturare a QODNET</div>
                <div class="qodnet-saldo-valore">${euroQodnet(saldo.maturate)}</div>
                <div class="qodnet-saldo-sub">clienti che hanno pagato ${euroQodnet(saldo.maturatePagate)} · non ancora pagato ${euroQodnet(saldo.maturateNonPagate)}</div>
            </div>
            <div class="qodnet-saldo-box">
                <div class="qodnet-saldo-label">Da confermare</div>
                <div class="qodnet-saldo-valore">${euroQodnet(saldo.daConfermare)}</div>
                <div class="qodnet-saldo-sub">${saldo.nDaConfermare || 0} voci non ancora in un report</div>
            </div>
            <div class="qodnet-saldo-box">
                <div class="qodnet-saldo-label">Già fatturate</div>
                <div class="qodnet-saldo-valore">${euroQodnet(saldo.fatturate)}</div>
                <div class="qodnet-saldo-sub">${saldo.nFatturate || 0} voci</div>
            </div>
        </div>`;

    // --- Da fatturare ---
    html += `<h3 class="qodnet-titolo">Da fatturare</h3>`;
    if (!maturate.length) {
        html += `<div class="empty-state" style="padding:16px;">Nessuna provvigione da fatturare</div>`;
    } else {
        html += `
        <div class="qodnet-barra-fattura">
            <span id="qodnetSelTesto"></span>
            <button class="btn-small" onclick="selezionaTutteQodnet('pagate')">Scegli le pagate</button>
            <button class="btn-small" onclick="selezionaTutteQodnet('tutte')">Tutte</button>
            <button class="btn-small" onclick="selezionaTutteQodnet('nessuna')">Nessuna</button>
            <button class="btn-small" id="qodnetBtnProspetto" onclick="prospettoQodnetSelezionate()" title="Prospetto delle voci scelte da mandare a QODNET per conferma (stampa o salva in PDF)">
                <i class="fas fa-file-pdf"></i> Prospetto
            </button>
            <button class="btn-small qodnet-btn-fattura" id="qodnetBtnFattura" onclick="fatturaQodnetSelezionate()">
                <i class="fas fa-file-invoice"></i> Fattura a QODNET…
            </button>
        </div>`;
        righeQodnetPerDocumento(maturate).forEach(d => {
            const tot = d.righe.reduce((s, r) => s + (r.provvigione || 0), 0);
            const ids = d.righe.map(r => r.id);
            const tutteSel = ids.every(id => qodnetSelezione.has(id));
            const pagato = d.stato === 'Pagato';
            html += `
            <div class="storico-card qodnet-doc">
                <div class="qodnet-doc-header">
                    <input type="checkbox" ${tutteSel ? 'checked' : ''} onchange="selezionaDocumentoQodnet('${ids.join(',')}', this.checked)">
                    <div class="qodnet-doc-titolo">
                        <strong>${escQodnet(d.documento)}</strong> · ${escQodnet(d.nomeCliente)}
                        <small>${d.data || ''}</small>
                    </div>
                    <span class="qodnet-badge ${pagato ? 'coperto' : 'inscadenza'}">${pagato ? 'Pagato' : 'Non pagato'}</span>
                    <button class="qodnet-icona" title="Modifica documento (numero, data, pagamento)" onclick="openQodnetDocumentoModal('${ids.join(',')}')"><i class="fas fa-pen"></i></button>
                </div>
                ${d.righe.map(r => rigaVoceQodnet(r, true)).join('')}
                <div class="qodnet-doc-totale">Totale ${euroQodnet(tot)}</div>
            </div>`;
        });
    }

    // --- Da confermare ---
    if (daConfermare.length) {
        html += `<h3 class="qodnet-titolo">Da confermare <small>vendite registrate che non hanno ancora un documento QODNET</small></h3>`;
        const perCliente = {};
        daConfermare.forEach(r => { (perCliente[r.nomeCliente] = perCliente[r.nomeCliente] || []).push(r); });
        Object.keys(perCliente).sort().forEach(c => {
            const ids = perCliente[c].map(r => r.id);
            html += `
            <div class="storico-card qodnet-doc">
                <div class="qodnet-doc-header">
                    <div class="qodnet-doc-titolo"><strong>${escQodnet(c)}</strong></div>
                    <button class="btn-small" onclick="openQodnetDocumentoModal('${ids.join(',')}')"><i class="fas fa-check"></i> Conferma con documento</button>
                </div>
                ${perCliente[c].map(r => rigaVoceQodnet(r, false)).join('')}
            </div>`;
        });
    }

    // --- Fatturate ---
    if (fatturate.length) {
        html += `<details class="qodnet-dettagli qodnet-fatturate"><summary>Già fatturate (${fatturate.length} voci)</summary>`;
        const perRif = {};
        fatturate.forEach(r => { (perRif[r.rifFatturazione] = perRif[r.rifFatturazione] || []).push(r); });
        Object.keys(perRif).sort().reverse().forEach(rif => {
            const rr = perRif[rif];
            const tot = rr.reduce((s, r) => s + (r.provvigione || 0), 0);
            const docs = [...new Set(rr.map(r => r.documento))].join(', ');
            html += `
            <div class="storico-card qodnet-doc">
                <div class="qodnet-doc-header">
                    <div class="qodnet-doc-titolo">
                        Fattura <strong>${escQodnet(rif)}</strong> · ${euroQodnet(tot)} · ${rr.length} voci
                        <small>${rr[0].dataFatturazione} — ${escQodnet(docs)}</small>
                    </div>
                    <button class="btn-small" onclick="annullaFatturazioneQodnet('${escQodnet(rif)}')"><i class="fas fa-rotate-left"></i> Annulla</button>
                </div>
                <details class="qodnet-dettagli"><summary>Voci</summary>
                    ${rr.map(r => `<div class="qodnet-voce">
                        <div class="qodnet-voce-desc">${escQodnet(r.documento)} · ${escQodnet(r.nomeCliente)} — ${escQodnet(r.prodotto)}</div>
                        <div class="qodnet-voce-importo">${euroQodnet(r.provvigione)}</div>
                        <button class="btn-small" title="Torna da fatturare: verrà pagata più avanti" onclick="togliDaFatturaQodnet('${escQodnet(rif)}', '${r.id}')">Togli</button>
                    </div>`).join('')}
                </details>
            </div>`;
        });
        html += `</details>`;
    }

    container.innerHTML = html;
    aggiornaSelezioneQodnet();
}

function selezionaVoceQodnet(id, on) {
    if (on) qodnetSelezione.add(id); else qodnetSelezione.delete(id);
    aggiornaSelezioneQodnet();
}

function selezionaDocumentoQodnet(ids, on) {
    ids.split(',').forEach(id => { if (on) qodnetSelezione.add(id); else qodnetSelezione.delete(id); });
    renderQodnetProvvigioni();
}

function selezionaTutteQodnet(quali) {
    const maturate = qodnetDati.righe.filter(r => r.statoProvvigione !== 'Fatturata' && r.documento);
    qodnetSelezione = new Set(
        quali === 'nessuna' ? [] :
        maturate.filter(r => quali === 'tutte' || r.statoDocumento === 'Pagato').map(r => r.id)
    );
    renderQodnetProvvigioni();
}

function aggiornaSelezioneQodnet() {
    const testo = document.getElementById('qodnetSelTesto');
    const btn = document.getElementById('qodnetBtnFattura');
    if (!testo || !qodnetDati) return;
    const scelte = qodnetDati.righe.filter(r => qodnetSelezione.has(r.id));
    const tot = scelte.reduce((s, r) => s + (r.provvigione || 0), 0);
    testo.innerHTML = scelte.length ? `Scelte <strong>${scelte.length}</strong> voci · <strong>${euroQodnet(tot)}</strong>` : 'Scegli le voci da fatturare';
    if (btn) btn.disabled = !scelte.length;
    const btnP = document.getElementById('qodnetBtnProspetto');
    if (btnP) btnP.disabled = !scelte.length;
}

/**
 * Prospetto delle voci scelte, nello stesso schema del «Prospetto unico
 * provvigioni» di QODNET: si manda a QODNET per conferma prima di fatturare.
 * Le intestazioni dei documenti («DOC - Cliente - Data: … - Stato: PAGATA»)
 * sono quelle che il riscontro sa leggere: se QODNET lo rimanda corretto, si
 * può ricaricare nel Riscontro.
 */
function prospettoQodnetSelezionate() {
    const scelte = qodnetDati.righe.filter(r => qodnetSelezione.has(r.id));
    if (!scelte.length) return;
    const tondo = n => Math.round(n * 100) / 100;
    const docs = righeQodnetPerDocumento(scelte).reverse();
    const pagate = tondo(scelte.filter(r => r.statoDocumento === 'Pagato').reduce((s, r) => s + (r.provvigione || 0), 0));
    const totale = tondo(scelte.reduce((s, r) => s + (r.provvigione || 0), 0));
    const oggi = new Date().toLocaleDateString('it-IT');

    const tabelle = docs.map(d => {
        const sub = tondo(d.righe.reduce((s, r) => s + (r.provvigione || 0), 0));
        return `
  <h2>${escQodnet(d.documento)} - ${escQodnet(d.nomeCliente)} - Data: ${d.data || ''} - Stato: ${d.stato === 'Pagato' ? 'PAGATA' : 'NON PAGATA'}</h2>
  <table>
    <thead><tr><th>Servizio</th><th>Periodo</th><th class="right">Imponibile</th><th class="center">%</th><th class="right">Provvigione</th></tr></thead>
    <tbody>${d.righe.map(r => `
      <tr><td>${r.quantita > 1 ? r.quantita + ' x ' : ''}${escQodnet(r.prodotto)}${r.dettaglio ? ' - ' + escQodnet(r.dettaglio) : ''}</td>
          <td>${r.unaTantum ? 'Una tantum' : `${r.inizio} - ${r.fine}`}</td>
          <td class="right">${r.imponibile === '' ? '-' : euroQodnet(r.imponibile)}</td>
          <td class="center">${r.percentuale !== '' ? r.percentuale + '%' : ''}</td>
          <td class="right">${euroQodnet(r.provvigione)}</td></tr>`).join('')}
    </tbody>
    <tfoot><tr><td colspan="4">Subtotale</td><td class="right">${euroQodnet(sub)}</td></tr></tfoot>
  </table>`;
    }).join('');

    const html = `<!DOCTYPE html>
<html lang="it"><head><meta charset="UTF-8"><title>Prospetto provvigioni QODNET - ${oggi}</title>
<style>
  body { font-family: Arial, Helvetica, sans-serif; color: #212529; margin: 28px; font-size: 12px; }
  h1 { text-align: center; color: #1f4e79; margin: 0 0 4px; font-size: 22px; }
  .sotto { text-align: center; color: #555; margin-bottom: 18px; }
  h2 { font-size: 13px; color: #1f4e79; margin: 18px 0 6px; }
  table { width: 100%; border-collapse: collapse; margin-bottom: 6px; }
  th, td { border: 1px solid #c8d3df; padding: 5px 7px; text-align: left; }
  th { background: #dce9f5; }
  tfoot td { background: #e6f2e1; font-weight: bold; }
  .right { text-align: right; } .center { text-align: center; }
  .riepilogo td:last-child { text-align: right; width: 140px; }
  .nota { font-style: italic; color: #555; margin: 8px 0 4px; }
  .footer { margin-top: 24px; color: #777; font-size: 10px; text-align: center; }
  @media print { body { margin: 12mm; } h2 { break-after: avoid; } table { break-inside: avoid; } }
</style></head>
<body>
  <h1>PROSPETTO PROVVIGIONI</h1>
  <div class="sotto">Agente: Giuseppe Ficarra · al ${oggi}</div>
  <table class="riepilogo">
    <thead><tr><th>Riepilogo</th><th class="right">Importo</th></tr></thead>
    <tbody>
      <tr><td>Provvigioni su fatture pagate</td><td>${euroQodnet(pagate)}</td></tr>
      <tr><td>Provvigioni su documenti non pagati</td><td>${euroQodnet(tondo(totale - pagate))}</td></tr>
    </tbody>
    <tfoot><tr><td>TOTALE COMPLESSIVO DA RICONOSCERE</td><td>${euroQodnet(totale)}</td></tr></tfoot>
  </table>
  <div class="nota">Percentuali dalla tabella provvigioni: 20% su tutti i servizi e le attività (compresi tutti i servizi Microsoft), 10% su Hosting, Domini/DNS e MailFort/LibraESVA. Calcolate sull'imponibile, IVA esclusa.</div>
  ${tabelle}
  <div class="footer">Prospetto preparato da Studio Smart il ${oggi} per la conferma di QODNET</div>
<script>window.onload = () => window.print();<\/script>
</body></html>`;

    const win = window.open('', '_blank');
    win.document.write(html);
    win.document.close();
}

/** Apre la finestra della fattura diretta a QODNET con le voci scelte */
function fatturaQodnetSelezionate() {
    const scelte = qodnetDati.righe.filter(r => qodnetSelezione.has(r.id));
    if (!scelte.length) return;

    document.getElementById('qodnetFatturaVoci').innerHTML = righeQodnetPerDocumento(scelte).map(d => `
        <div class="qodnet-fattura-doc">${escQodnet(d.documento)} · ${escQodnet(d.nomeCliente)} ${d.stato === 'Pagato' ? '' : '<span class="qodnet-arancio">(non pagato)</span>'}</div>
        ${d.righe.map(r => `
        <label class="qodnet-fattura-voce">
            <input type="checkbox" class="qodnet-fattura-cb" value="${r.id}" data-provvigione="${r.provvigione || 0}" checked onchange="aggiornaTotaliFatturaQodnet(false)">
            <span>${r.quantita > 1 ? r.quantita + ' x ' : ''}${escQodnet(r.prodotto)}${r.dettaglio ? ' — ' + escQodnet(r.dettaglio) : ''}</span>
            <strong>${euroQodnet(r.provvigione)}</strong>
        </label>`).join('')}`).join('');

    const imp = document.getElementById('qodnetFatturaImponibile');
    delete imp.dataset.manuale;
    aggiornaTotaliFatturaQodnet(false);
    document.getElementById('qodnetFatturaData').value = isoQodnet(new Date());
    const numero = document.getElementById('qodnetFatturaNumero');
    numero.value = '';
    proponiNumeroFatturaQodnet(numero);
    document.getElementById('qodnetFatturaModal').classList.add('active');
    numero.focus();
}

/** Propone il numero successivo nel formato NN/A-AAAA (js/fiscale.js, sezionale normale) */
async function proponiNumeroFatturaQodnet(input) {
    return window.proponiNumeroFattura(input, 'A');
}

/** Somma delle voci spuntate; l'imponibile la segue finché non lo modifichi a mano */
function aggiornaTotaliFatturaQodnet(daImponibile) {
    const imp = document.getElementById('qodnetFatturaImponibile');
    const cb = [...document.querySelectorAll('.qodnet-fattura-cb:checked')];
    const somma = Math.round(cb.reduce((s, c) => s + (parseFloat(c.dataset.provvigione) || 0), 0) * 100) / 100;
    if (daImponibile) imp.dataset.manuale = imp.value === '' ? '' : '1';
    if (!imp.dataset.manuale) imp.value = somma ? somma.toFixed(2) : '';

    const fatturato = parseFloat(imp.value) || 0;
    const { iva, ritenuta, netto } = window.calcolaFiscale(fatturato);
    const diff = Math.round((fatturato - somma) * 100) / 100;
    document.getElementById('qodnetFatturaRiepilogo').innerHTML =
        `<strong>${cb.length} voci</strong> per ${euroQodnet(somma)} di provvigioni<br>` +
        `Imponibile <strong>${euroQodnet(fatturato)}</strong> + IVA 22% ${euroQodnet(iva)} − ritenuta 20% ${euroQodnet(ritenuta)} = <strong>${euroQodnet(netto)}</strong> netto a pagare` +
        (Math.abs(diff) >= 0.01 ? `<br><span class="qodnet-arancio">Differenza rispetto alle voci: ${diff > 0 ? '+' : ''}${euroQodnet(diff)}</span>` : '');
    document.getElementById('qodnetFatturaSubmitBtn').disabled = !cb.length || fatturato <= 0;
}

function closeQodnetFatturaModal() {
    document.getElementById('qodnetFatturaModal')?.classList.remove('active');
}

async function submitQodnetFattura(e) {
    e.preventDefault();
    const ids = [...document.querySelectorAll('.qodnet-fattura-cb:checked')].map(c => c.value);
    const nFattura = document.getElementById('qodnetFatturaNumero').value.trim();
    const data = document.getElementById('qodnetFatturaData').value;
    const imponibile = document.getElementById('qodnetFatturaImponibile').value;
    if (!ids.length || !nFattura || !data || !(parseFloat(imponibile) > 0)) return;

    const btn = document.getElementById('qodnetFatturaSubmitBtn');
    btn.disabled = true; btn.textContent = 'Registrazione...';
    try {
        const result = await chiamaQodnet('fattura_provvigioni_qodnet', {
            ids: ids.join(','), n_fattura: nFattura, data_fattura: data, imponibile
        });
        qodnetSelezione.clear();
        closeQodnetFatturaModal();
        window.markTabDirty && window.markTabDirty('fatture');
        alert(result.fatturaEsistente
            ? `✅ ${result.voci} voci collegate alla fattura ${nFattura} già presente nel tab Fatture.` + (result.avviso ? `\n\n⚠️ ${result.avviso}` : '')
            : `✅ Fattura ${nFattura} registrata: imponibile ${euroQodnet(result.imponibile)} a QODNET SRL (${result.voci} voci).`);
        dopoScritturaQodnet();
    } catch (error) {
        alert('❌ Errore: ' + error.message);
    } finally {
        btn.disabled = false; btn.textContent = 'Registra fattura';
    }
}

async function togliDaFatturaQodnet(rif, id) {
    if (!confirm(`Togliere questa voce dalla fattura ${rif}?\n\nTorna tra quelle da fatturare. L'importo della fattura nel tab Fatture non cambia.`)) return;
    try {
        await chiamaQodnet('annulla_fatturazione_qodnet', { rif, ids: id });
        dopoScritturaQodnet();
    } catch (error) {
        alert('❌ Errore: ' + error.message);
    }
}

async function annullaFatturazioneQodnet(rif) {
    if (!confirm(`Annullare la fatturazione ${rif}?\n\nLe voci tornano da fatturare. La fattura nel tab Fatture viene eliminata se l'hai creata da qui e non è incassata; se l'avevi inserita a mano resta e si scollegano solo le voci.`)) return;
    try {
        const result = await chiamaQodnet('annulla_fatturazione_qodnet', { rif });
        window.markTabDirty && window.markTabDirty('fatture');
        alert(`✅ ${result.righe} voci tornate da fatturare.` + (result.fatturaEliminata ? `\nFattura ${rif} eliminata dal tab Fatture.` : `\nLa fattura ${rif} è rimasta nel tab Fatture.`));
        dopoScritturaQodnet();
    } catch (error) {
        alert('❌ Errore: ' + error.message);
    }
}

// -----------------------------------------------------------------------
// Modifica voce / documento
// -----------------------------------------------------------------------

function valoriFormRigaQodnet() {
    const v = id => (document.getElementById(id)?.value || '').trim();
    return {
        documento: v('qodnetRigaDocumento'),
        data_documento: v('qodnetRigaDataDocumento'),
        stato_documento: v('qodnetRigaStatoDocumento'),
        prodotto: v('qodnetRigaProdotto'),
        dettaglio: v('qodnetRigaDettaglio'),
        quantita: v('qodnetRigaQuantita'),
        tipo: v('qodnetRigaTipo'),
        periodo_inizio: v('qodnetRigaInizio'),
        periodo_fine: v('qodnetRigaFine'),
        imponibile: v('qodnetRigaImponibile'),
        percentuale: v('qodnetRigaPercentuale'),
        provvigione: v('qodnetRigaProvvigione'),
        note: v('qodnetRigaNote')
    };
}

function apriModalRigaQodnet(ids, titolo, r, soloDocumento) {
    aggiornaProdottiNotiQodnet();
    const set = (id, val) => { const el = document.getElementById(id); if (el) el.value = val === undefined || val === null ? '' : val; };
    set('qodnetRigaIds', ids.join(','));
    set('qodnetRigaDocumento', r.documento);
    set('qodnetRigaDataDocumento', r.dataDocumentoIso || isoQodnet(new Date()));
    set('qodnetRigaStatoDocumento', r.statoDocumento || (soloDocumento && !r.documento ? 'Non pagato' : ''));
    set('qodnetRigaProdotto', r.prodotto);
    set('qodnetRigaDettaglio', r.dettaglio);
    set('qodnetRigaQuantita', r.quantita);
    set('qodnetRigaTipo', r.tipo || 'Nuovo');
    set('qodnetRigaInizio', r.inizioIso);
    set('qodnetRigaFine', r.fineIso);
    set('qodnetRigaImponibile', r.imponibile);
    set('qodnetRigaPercentuale', r.percentuale);
    set('qodnetRigaProvvigione', r.provvigione);
    set('qodnetRigaNote', r.note);

    document.getElementById('qodnetRigaTitolo').textContent = titolo;
    document.getElementById('qodnetRigaCampiVoce').style.display = soloDocumento ? 'none' : '';
    document.getElementById('qodnetRigaNote').closest('.form-group').style.display = soloDocumento ? 'none' : '';
    document.getElementById('qodnetRigaEliminaBtn').style.display = soloDocumento || r.statoProvvigione === 'Fatturata' ? 'none' : '';

    const avviso = document.getElementById('qodnetRigaAvviso');
    const fatturata = r.statoProvvigione === 'Fatturata';
    avviso.style.display = fatturata || soloDocumento ? '' : 'none';
    avviso.textContent = fatturata
        ? `Voce già fatturata (${r.rifFatturazione}): puoi cambiare solo pagamento e note. Per il resto annulla prima la fatturazione.`
        : `Le modifiche valgono per ${ids.length} ${ids.length === 1 ? 'voce' : 'voci'}.`;

    qodnetRigaOriginale = { ids, soloDocumento, fatturata, valori: valoriFormRigaQodnet() };
    document.getElementById('qodnetRigaModal').classList.add('active');
}

function openQodnetRigaModal(id) {
    const r = qodnetDati && qodnetDati.righe.find(x => x.id === id);
    if (!r) { alert('Voce non trovata: ricarica la pagina'); return; }
    apriModalRigaQodnet([id], `Modifica voce ${id}`, r, false);
}

function openQodnetDocumentoModal(idsCsv) {
    const ids = idsCsv.split(',');
    const r = qodnetDati && qodnetDati.righe.find(x => x.id === ids[0]);
    if (!r) { alert('Documento non trovato: ricarica la pagina'); return; }
    apriModalRigaQodnet(ids, r.documento ? `Documento ${r.documento}` : `Conferma vendite ${r.nomeCliente}`, r, true);
}

function closeQodnetRigaModal() {
    document.getElementById('qodnetRigaModal')?.classList.remove('active');
}

function calcQodnetRiga() {
    const imp = parseFloat(document.getElementById('qodnetRigaImponibile').value);
    const perc = parseFloat(document.getElementById('qodnetRigaPercentuale').value);
    if (!isNaN(imp) && !isNaN(perc)) {
        document.getElementById('qodnetRigaProvvigione').value = (Math.round(imp * perc) / 100).toFixed(2);
    }
}

async function submitQodnetRiga(e) {
    e.preventDefault();
    if (!qodnetRigaOriginale) return;
    const { ids, soloDocumento, fatturata, valori: prima } = qodnetRigaOriginale;
    const dopo = valoriFormRigaQodnet();

    const ammessi = fatturata
        ? ['stato_documento', 'note']
        : soloDocumento ? ['documento', 'data_documento', 'stato_documento'] : Object.keys(dopo);
    const params = { ids: ids.join(',') };
    ammessi.forEach(k => { if (dopo[k] !== prima[k]) params[k] = dopo[k]; });
    if (soloDocumento && dopo.documento) params.stato_documento = dopo.stato_documento || 'Non pagato';

    if (Object.keys(params).length === 1) { closeQodnetRigaModal(); return; }
    if (!soloDocumento && !fatturata && (!!dopo.periodo_inizio !== !!dopo.periodo_fine)) {
        alert('⚠️ Indica sia inizio sia fine del periodo, oppure svuotali entrambi (una tantum)'); return;
    }

    const btn = document.getElementById('qodnetRigaSubmitBtn');
    const origText = btn.textContent;
    btn.disabled = true; btn.textContent = 'Salvataggio...';
    try {
        await chiamaQodnet('aggiorna_righe_qodnet', params);
        closeQodnetRigaModal();
        dopoScritturaQodnet();
    } catch (error) {
        alert('❌ Errore: ' + error.message);
    } finally {
        btn.disabled = false; btn.textContent = origText;
    }
}

async function eliminaRigaQodnet() {
    if (!qodnetRigaOriginale || qodnetRigaOriginale.ids.length !== 1) return;
    const id = qodnetRigaOriginale.ids[0];
    if (!confirm(`Eliminare definitivamente la voce ${id}?`)) return;
    try {
        await chiamaQodnet('elimina_riga_qodnet', { id });
        qodnetSelezione.delete(id);
        closeQodnetRigaModal();
        dopoScritturaQodnet();
    } catch (error) {
        alert('❌ Errore: ' + error.message);
    }
}

// Esporta funzioni per uso globale
if (typeof window !== 'undefined') {
    window.initVenditeTab = initVenditeTab;
    window.openVenditaModal = openVenditaModal;
    window.aggiornaTotaleIsa = aggiornaTotaleIsa;
    window.closeVenditaModal = closeVenditaModal;
    window.submitVendita = submitVendita;
    window.openRinnovoModal = openRinnovoModal;
    window.closeRinnovoModal = closeRinnovoModal;
    window.submitRinnovo = submitRinnovo;
    window.loadScadenze = loadScadenze;
    window.proformaDaCanone = proformaDaCanone;
    window.fatturaDaCanone = fatturaDaCanone;
    window.closeProformaFromPacchettoModal = closeProformaFromPacchettoModal;
    window.generateProformaFromPacchetto = generateProformaFromPacchetto;
    window.loadStoricoPackages = loadStoricoPackages;
    window.filterStorico = filterStorico;
    window.filterStoricoDebounced = filterStoricoDebounced;
    window.stampaPacchettoRiepilogo = stampaPacchettoRiepilogo;
    window.loadFirmeRiepilogo = loadFirmeRiepilogo;
    window.filterFirme = filterFirme;
    window.filterFirmeDebounced = filterFirmeDebounced;
    window.openFirmaFatturaModal = openFirmaFatturaModal;
    window.closeFirmaFatturaModal = closeFirmaFatturaModal;
    window.submitFirmaFattura = submitFirmaFattura;
    window.loadCanoniRiepilogo = loadCanoniRiepilogo;
    window.filterCanoni = filterCanoni;
    window.filterCanoniDebounced = filterCanoniDebounced;
    window.toggleStoricoCanone = toggleStoricoCanone;
    window.toggleStoricoFirma = toggleStoricoFirma;
    window.toggleControlliCanoneCard = toggleControlliCanoneCard;
    window.toggleLicenzaCanone = toggleLicenzaCanone;
    window.impostaPrezzoCanone = impostaPrezzoCanone;
    window.impostaProformaAuto = impostaProformaAuto;
    window.toggleModificaCanone = toggleModificaCanone;
    window.salvaModificaCanone = salvaModificaCanone;
    window.togglePrezzoDaDefinire = togglePrezzoDaDefinire;
    window.emettiLicenzaCanone = emettiLicenzaCanone;
    window.mostraCambioUtenti = mostraCambioUtenti;
    window.copiaLicenza = copiaLicenza;
    window.eliminaLicenzaCanone = eliminaLicenzaCanone;
    window.sospendiLicenzaCanone = sospendiLicenzaCanone;
    window.toggleVccForm = toggleVccForm;
    window.submitControlloCard = submitControlloCard;
    window.resetControlloCard = resetControlloCard;
    window.switchVenditeSection = switchVenditeSection;
    window.switchVenditeSubtab = switchVenditeSubtab;
    window.loadControlliDaFare = loadControlliDaFare;
    window.toggleCdfForm = toggleCdfForm;
    window.submitCdf = submitCdf;
    window.openQodnetForm = openQodnetForm;
    window.closeQodnetModal = closeQodnetModal;
    window.submitQodnet = submitQodnet;
    window.aggiungiRigaQodnet = aggiungiRigaQodnet;
    window.togliRigaQodnet = togliRigaQodnet;
    window.aggiornaStatoDocQodnet = aggiornaStatoDocQodnet;
    window.loadQodnetRiepilogo = loadQodnetRiepilogo;
    window.filterQodnet = filterQodnet;
    window.filterQodnetDebounced = filterQodnetDebounced;
    window.statoServizioQodnet = statoServizioQodnet;
    window.selezionaVoceQodnet = selezionaVoceQodnet;
    window.selezionaDocumentoQodnet = selezionaDocumentoQodnet;
    window.selezionaTutteQodnet = selezionaTutteQodnet;
    window.fatturaQodnetSelezionate = fatturaQodnetSelezionate;
window.prospettoQodnetSelezionate = prospettoQodnetSelezionate;
    window.closeQodnetFatturaModal = closeQodnetFatturaModal;
    window.submitQodnetFattura = submitQodnetFattura;
    window.aggiornaTotaliFatturaQodnet = aggiornaTotaliFatturaQodnet;
    window.togliDaFatturaQodnet = togliDaFatturaQodnet;
    window.annullaFatturazioneQodnet = annullaFatturazioneQodnet;
    window.openQodnetRigaModal = openQodnetRigaModal;
    window.openQodnetDocumentoModal = openQodnetDocumentoModal;
    window.closeQodnetRigaModal = closeQodnetRigaModal;
    window.calcQodnetRiga = calcQodnetRiga;
    window.submitQodnetRiga = submitQodnetRiga;
    window.eliminaRigaQodnet = eliminaRigaQodnet;
}
