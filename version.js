/**
 * CRM Studio Smart - Version Manager
 * 
 * UNICO PUNTO PER AGGIORNARE LA VERSIONE
 * 
 * Quando rilasci una nuova versione:
 * 1. Cambia VERSION qui sotto
 * 2. Aggiungi entry in CHANGELOG (riga 65)
 * 3. Copia lo stesso numero in service-worker.js (riga 11)
 * 4. Tutto il resto si aggiorna automaticamente:
 *    - UI (box utilities)
 *    - Console logs
 *    - Page title
 *    - Footer
 */

// ============================================
// CAMBIA SOLO QUESTO NUMERO
// ============================================
export const VERSION = '4.87.1';
// ============================================

// DOPO aver cambiato VERSION sopra:
// Apri service-worker.js
// Cerca "const VERSION = " (riga 11)
// Copia lo stesso numero li
// Fatto!

// Metadata versione (auto-generated)
export const VERSION_INFO = {
  number: VERSION,
  name: 'Home Edition',
  date: '13 Agosto 2026',
  codename: 'Home',

  // Changelog corrente versione
  changelog: [
    'Canoni: tipo ben visibile (banda colorata Hypercare / ISA / Controlli) e filtro per tipo; codice cliente WKI nella scheda cliente',
    'Vendite → Canoni: nuova vendita «ISA Studio Legale» (listino 250 €, avvio 150 € il primo anno, sconti, codice cliente WKI, primo periodo gratuito); scade al 30/09, rinnovo 01/10–30/09 senza avvio',
    'Perf: apertura più veloce — lo spreadsheet viene aperto una volta sola per richiesta (era 7-15 volte)',
    'Perf: eliminata la doppia scansione del foglio Timesheet all\'avvio (il badge ore extra ora legge il dato dalla Home)',
    'Fix: ricerca clienti — ritenta automaticamente gli errori transitori del backend invece di fallire subito',
    'Feat: la Home si apre subito — i dati restano in cache locale, si aggiornano da soli in sottofondo',
    'Feat: i contatori Proforma e Fatture aprono la lista già filtrata',
    'Fix: "Forza aggiornamento app" ora aggiorna davvero anche CSS e JS, non solo la pagina',
    'Feat: verifica integrità estesa a QODNET, Controlli, Startup Kleos e Todo',
    'Fix: barra delle tab non più tagliata su finestre strette — le tab vanno a capo invece di sparire',
    'Fix: B3 — N_Proforma letto da Sheets come data (fix backend @263, 49 celle migrate)',
    'Feat: nuova tab Home, aperta di default — promemoria, pendenze e Startup Kleos in un colpo solo',
    'Feat: TODO con priorità e scadenza facoltativa, ordinati per urgenza',
    'Feat: Startup Kleos — monti ore informali con cliente a testo libero, senza ID né fatturazione',
    'Feat: registrazione ore con rapportino e tipo (Formazione/Configurazione/Altro), scalo automatico',
    'Feat: contatori cliccabili (controlli, scadenze, ore extra, proforma) che portano alla sezione giusta',
    'Backend: nuovi moduli Todo.gs, StartupKleos.gs, Home.gs + fogli Todo, Startup_Kleos, Startup_Kleos_Movimenti',
  ],
  
  // Features principali
  features: {
    backend: 'v4.0 Refactored + Cleanup',
    frontend: 'v4.0 PWA + Cleanup',
    pwa: true,
    offline: true,
    serviceWorker: true
  }
};

// Build info (opzionale)
export const BUILD_INFO = {
  environment: 'production', // 'development' | 'staging' | 'production'
  buildDate: new Date().toISOString(),
  commit: 'manual' // se usi Git: processo automatico
};

// ============================================
// CHANGELOG COMPLETO - Aggiungi nuove versioni QUI IN CIMA
// ============================================
export const CHANGELOG = [
  {
    version: "4.87.1",
    date: "25/12/2026",
    type: "feature",
    changes: [ "Fatture: pulsante \"Invia\" accanto a PDF. Manda la fattura in allegato all'indirizzo del cliente, che si può cambiare insieme al testo; sulla card resta quando e a chi è stata inviata" ]
  },
  {
    version: "4.86.0",
    date: "25/12/2026",
    type: "feature",
    changes: [ "PDF delle fatture: si trascina il file scaricato da Aruba nella conferma del numero fattura (che si compila da solo) o nella scheda Fatture, anche più di uno insieme. Il CRM lo salva su Drive in - FATTURE con il nome dello schema e lo collega; le fatture senza PDF sono segnalate" ]
  },
  {
    version: "4.85.0",
    date: "25/12/2026",
    type: "feature",
    changes: [ "Statistiche fatture sull'imponibile invece che sul netto a pagare: i sezionali A (con ritenuta) e C (senza) sono ora confrontabili. Per le fatture storiche, che hanno solo il totale, l'imponibile è ricavato e verificato sui PDF 2019-2026" ]
  },
  {
    version: "4.84.1",
    date: "25/12/2026",
    type: "fix",
    changes: [ "QODNET, Pagamenti dalla posta: «Registra» usa il nome del servizio già presente nel registro (es. MailFort), così il rinnovo prolunga la copertura invece di creare un servizio nuovo" ]
  },
  {
    version: "4.84.0",
    date: "17/12/2026",
    type: "fix",
    changes: [ "Timesheet: «Modalità addebito» nella finestra di modifica (matita), fra Da fatturare e Omaggio; con Omaggio il costo va a zero, tornando Da fatturare si ricalcola. Gli altri stati si vedono ma non si cambiano da lì. «Omaggio» tolto dal modulo di inserimento" ]
  },
  {
    version: "4.83.0",
    date: "17/12/2026",
    type: "feature",
    changes: [ "Timesheet: «Omaggio» fra le modalità di addebito, anche modificando un intervento già registrato. La riga resta come traccia ma non risulta più da fatturare e il costo va a zero; filtro «Omaggio» nell'elenco" ]
  },
  {
    version: "4.82.0",
    date: "16/12/2026",
    type: "feature",
    changes: [ "Proforma: la causale segue quello che selezioni. Solo canoni: una riga per canone (K-Tools «licenza d'uso annuale dal … al …», gli altri descrizione e periodo); con interventi la dicitura degli interventi e sotto i canoni. Con un canone K-Tools il sezionale C è già spuntato" ]
  },
  {
    version: "4.81.0",
    date: "16/12/2026",
    type: "feature",
    changes: [ "Clienti: sezione «Kleos API» con i dati dell'app registrata sul portale (nome, Client ID, service account, moduli, cartella delle chiavi); il Client secret resta solo sul PC" ]
  },
  {
    version: "4.80.1",
    date: "15/12/2026",
    type: "feature",
    changes: [ "Firme digitali: data di nascita del titolare, come gli altri dati facoltativa" ]
  },
  {
    version: "4.80.0",
    date: "15/12/2026",
    type: "feature",
    changes: [ "Firme digitali: titolare della firma (nome, codice fiscale, partita IVA) quando paga un altro, ad esempio lo studio per un suo avvocato; si indica nella nuova firma o con il pulsante «Titolare» nell'elenco", "Firme digitali: la fattura registrata nel sezionale C non ha più la ritenuta" ]
  },
  {
    version: "4.79.3",
    date: "14/12/2026",
    type: "feature",
    changes: [ "Contratti: all'invio si sceglie se allegare il listino; di default parte solo il contratto" ]
  },
  {
    version: "4.79.2",
    date: "13/12/2026",
    type: "fix",
    changes: [ "Vendite: niente fondo color sabbia, Scadenze e Incassi sono separate dalle vendite da una riga" ]
  },
  {
    version: "4.79.1",
    date: "13/12/2026",
    type: "feature",
    changes: [ "Vendite: Scadenze e Incassi sono le prime due card, con il fondo color sabbia perché non sono vendite; i contratti di servizi Kleos hanno l'icona del cappello accademico" ]
  },
  {
    version: "4.79.0",
    date: "11/12/2026",
    type: "feature",
    changes: [ "Licenze K-Tools: cambiando il numero di utenti si indica il prezzo per utente. Utenti in più: proforma di integrazione per l'anno intero (sezionale C) e prezzo dal rinnovo aggiornato; se il canone è ancora da fatturare cambia il suo importo. Utenti in meno: nessun rimborso, cambia il prezzo dal rinnovo" ]
  },
  {
    version: "4.78.1",
    date: "07/12/2026",
    type: "fix",
    changes: [ "Proforma: il pulsante «Modifica» non si apriva se la causale era su più righe (es. le proforma dei canoni K-Tools)" ]
  },
  {
    version: "4.78.0",
    date: "07/12/2026",
    type: "feature",
    changes: [ "Fatture del sezionale C: pulsante «XML» che scarica il file della fattura elettronica da caricare su Aruba (anche subito dopo una fattura diretta C). Le fatture C nate da un pagamento Stripe arrivano con l'XML allegato alla mail", "Anagrafica clienti: campi Provincia e PEC (la PEC serve solo se il cliente non ha il codice SDI)" ]
  },
  {
    version: "4.77.0",
    date: "04/12/2026",
    type: "feature",
    changes: [ "Firma di un contratto a rate: si scelgono il giorno della prima rata e il sezionale delle fatture (A o C). La «Nuova fattura» dalla rata esce già nel sezionale della serie" ]
  },
  {
    version: "4.76.0",
    date: "03/12/2026",
    type: "feature",
    changes: [ "Sezionale C: proforma e fatture senza ritenuta d'acconto e senza 4% (IVA 22% normale), numero NN/C-AAAA. Si sceglie su proforma, proforma diretta, proforma da pacchetto, Modifica proforma e fattura diretta; «Emetti fattura» propone il numero del sezionale giusto e rifiuta quello sbagliato. Badge «Sez. C» nelle liste" ]
  },
  {
    version: "4.75.3",
    date: "30/11/2026",
    type: "feature",
    changes: [ "Licenza K-Tools: scelta dell'edizione con o senza Kleos. Senza Kleos: niente export, ISA solo col questionario, Preventivi compilati a mano, Fogli d'udienza e Parcelle non si attivano. Le licenze emesse mostrano «senza Kleos»" ]
  },
  {
    version: "4.75.2",
    date: "30/11/2026",
    type: "feature",
    changes: [ "Vendite > K-Tools: il canone dura un anno dalla data di inizio (dal 15/03 al 14/03 dell'anno dopo) e si rinnova lo stesso giorno, non più al 30/09 fisso. I canoni già al 30/09 restano così; dal rinnovo vanno dal 01/10 al 30/09" ]
  },
  {
    version: "4.75.1",
    date: "30/11/2026",
    type: "feature",
    changes: [ "QODNET > Provvigioni: pulsante «Prospetto» sulle voci scelte, nello stesso schema del prospetto di QODNET (riepilogo pagate/non pagate, documento per documento), da stampare o salvare in PDF e mandare a QODNET per conferma prima di fatturare" ]
  },
  {
    version: "4.75.0",
    date: "30/11/2026",
    type: "feature",
    changes: [ "QODNET: pagamenti dalla posta. Le ricevute di pagamento del pannello arrivate a info@ vengono lette ogni ora: quelle già pagate nel registro si chiudono da sole, le altre compaiono in cima al Riscontro (Segna pagato / Registra con il numero FAT e le righe / Ignora) e nella card QODNET della Home (backend 4.69.0)" ]
  },
  {
    version: "4.74.0",
    date: "25/11/2026",
    type: "feature",
    changes: [ "Anagrafica: un cliente «Non attivo» (solo firme, abbonamenti QODNET…) non compare più nella tendina del nuovo timesheet; resta in fatture, proforma, filtri e ricerche (backend 4.68.0)" ]
  },
  {
    version: "4.73.0",
    date: "23/11/2026",
    type: "feature",
    changes: [ "Licenze K-Tools gestite da remoto: ogni licenza emessa arriva da sola a K-Tools entro un'ora; il modulo parte dall'ultima licenza per cambiare solo strumenti o utenti", "«Sospendi (versione di prova)» per i canoni non pagati; Pseudonimizza fra gli strumenti, anche accanto a «tutti» (backend 4.67.0)" ]
  },
  {
    version: "4.72.0",
    date: "18/11/2026",
    type: "feature",
    changes: [ "Timesheet: spunta «Prova» per mandare la mail solo a info@ senza salvare la riga; il form resta compilato", "Mail del CRM: logo orizzontale trasparente, riquadro con cornice petrolio; nella mail del timesheet la modalità di addebito e «In allegato il documento di dettaglio» (backend 4.66.0)" ]
  },
  {
    version: "4.71.0",
    date: "18/11/2026",
    type: "feature",
    changes: [ "Timesheet: allegato alla mail di riepilogo (PDF o Word, max 10 MB), al posto del campo «Resoconto dell'incontro» (backend 4.65.0)" ]
  },
  {
    version: "4.70.0",
    date: "17/11/2026",
    type: "feature",
    changes: [ "Timesheet: destinatari della mail di riepilogo modificabili (email dell'anagrafica precompilata, altri indirizzi separati da virgola)", "Timesheet: campo «Resoconto dell'incontro» facoltativo, va nel corpo della mail (backend 4.64.0)" ]
  },
  {
    version: "4.69.2",
    date: "17/11/2026",
    type: "cleanup",
    changes: [ "Utilities: manuale utente riscritto per la versione di oggi (ore da decidere, proforma automatica, K-Tools, Kleos, incassi)", "Tolti i documenti tecnici superati (architettura, backend, frontend, scheda tecnica, fermi alla 4.9) e il link «Documentazione Architettura»" ]
  },
  {
    version: "4.69.1",
    date: "13/11/2026",
    type: "cleanup",
    changes: [ "Elenco timesheet: via il filtro «Fatturato e pagato» (le 13 righe vecchie sono «Fatturato», il pagamento è sulla fattura)" ]
  },
  {
    version: "4.69.0",
    date: "13/11/2026",
    type: "cleanup",
    changes: [ "Assegnare ore a un pacchetto che non basta: la parte in più resta subito da decidere in una riga sua", "Via la colonna «Extra» (scheda cliente, dettaglio pacchetto, stampa, CSV)", "Utilità: via «Riaggancia righe orfane», le orfane si elencano soltanto", "Pulizia: funzioni non usate" ]
  },
  {
    version: "4.68.0",
    date: "13/11/2026",
    type: "cleanup",
    changes: [ "Tolti i pulsanti e le azioni vecchie sulle ore (da fatturare, scala extra, abbuona, pagato in contanti): resta solo «Assegna»", "Il pagamento si segna sulle fatture, non sul timesheet" ]
  },
  {
    version: "4.67.0",
    date: "13/11/2026",
    type: "feature",
    changes: [ "Ore oltre il pacchetto: all'inserimento e alla modifica diventano subito una riga separata «da decidere» (niente più colonna EXTRA)", "Modifica timesheet: solo modifica, le ore da decidere si assegnano col pulsante rosso «Assegna»" ]
  },
  {
    version: "4.66.2",
    date: "13/11/2026",
    type: "feature",
    changes: [ "Proforma da fatturare: «Inviata il … a …» in verde, oppure in rosso «Email non risulta inviata» (con Reinvia email)" ]
  },
  {
    version: "4.66.1",
    date: "13/11/2026",
    type: "fix",
    changes: [ "Scheda cliente: niente scadenza né conto dei giorni sui pacchetti chiusi (terminati), resta su attivi e scaduti", "Pacchetti ore: spunta «Mostra solo attivi», di base accesa" ]
  },
  {
    version: "4.66.0",
    date: "13/11/2026",
    type: "feature",
    changes: [ "Ore da decidere: ore oltre il pacchetto e timesheet senza pacchetto sono una coda sola (card Home, badge)", "Un pulsante «Assegna» al posto di tre: pacchetto attivo, nuovo pacchetto, da fatturare o omaggio", "Creando un pacchetto si propongono già spuntate anche le ore oltre il pacchetto precedente" ]
  },
  {
    version: "4.65.3",
    date: "13/11/2026",
    type: "feature",
    changes: [ "Ore extra: nel badge rosso il nome del cliente apre direttamente la sua scheda; la card della Home apre il cliente se è uno solo" ]
  },
  {
    version: "4.65.2",
    date: "13/11/2026",
    type: "fix",
    changes: [ "Home: i contatori si aggiornano di nuovo (i moduli nascosti già compilati facevano rimandare il rinfresco all'infinito, restava la fotografia vecchia: es. ore extra a 0)", "Home: accanto ad «agg.» anche la data se i dati non sono di oggi" ]
  },
  {
    version: "4.65.1",
    date: "12/11/2026",
    type: "feature",
    changes: [ "Home, Startup Kleos: icona del telefono che apre la pagina dei telefoni di formazione e configurazione (da KSALES), per chiamare dallo smartphone" ]
  },
  {
    version: "4.65.0",
    date: "08/11/2026",
    type: "feature",
    changes: [ "Licenze K-Tools: opzione «Tutti gli strumenti, anche i futuri (cliente pilota)»: gli strumenti attivi li sceglie Studio Smart in K-Tools" ]
  },
  {
    version: "4.64.0",
    date: "08/11/2026",
    type: "fix",
    changes: [ "Contratti Kleos: dopo «Crea contratto» e «Rifai PDF» il pulsante «Apri PDF» apre davvero il PDF (prima il browser bloccava la finestra)", "Contratto senza la dicitura «Edizione 2027» (resta nel nome del listino)" ]
  },
  {
    version: "4.63.0",
    date: "08/11/2026",
    type: "feature",
    changes: [ "Contratti Kleos: «Rifai PDF» sui contratti non firmati; nel PDF i dati del fornitore su righe separate e i punti delle condizioni non si spezzano fra due pagine", "Licenze K-Tools: strumento «Preventivi»" ]
  },
  {
    version: "4.60.2",
    date: "07/11/2026",
    type: "fix",
    changes: [ "Vendite: la sezione dei contratti di servizi si chiama «Kleos»" ]
  },
  {
    version: "4.60.1",
    date: "07/11/2026",
    type: "fix",
    changes: [
      "Contratti: il numero di utenti non sceglie più da solo l'avviamento (contratti con il solo monte ore), solo un suggerimento nel riepilogo; referente facoltativo; «Elimina» sui contratti annullati (backend 4.50.0)"
    ]
  },
  {
    version: "4.60.0",
    date: "07/11/2026",
    type: "feature",
    changes: [
      "Vendite > Contratti: contratto di servizi Kleos con le sole voci acquistate (avviamento, monte ore con 12/36 rate, analisi, postazioni), PDF dal modello Google Docs, invio al cliente con il listino, «Segna firmato» che archivia il file e crea pacchetti ore e proforma (backend 4.49.0)"
    ]
  },
  {
    version: "4.59.0",
    date: "28/10/2026",
    type: "feature",
    changes: [
      "Canoni e K-Tools: pulsante «Modifica» sulla card per cambiare descrizione (quella che va in proforma) e importo; l'importo solo sui canoni da fatturare (backend 4.48.0)"
    ]
  },
  {
    version: "4.58.0",
    date: "28/10/2026",
    type: "feature",
    changes: [
      "Canoni e K-Tools: pulsante «Proforma automatica» sulla card. Acceso, alla scadenza il canone si rinnova e la proforma parte da sola al cliente: 15 giorni prima della scadenza, gli Hypercare il primo giorno feriale dal 7 gennaio. 5 giorni prima arriva un preavviso a info@studio-smart.it (backend 4.47.0)"
    ]
  },
  {
    version: "4.57.0",
    date: "27/10/2026",
    type: "feature",
    changes: [
      "K-Tools: nelle licenze di un canone si può togliere dal registro una licenza superata (cestino, con conferma); sotto ogni licenza compaiono le note"
    ]
  },
  {
    version: "4.56.0",
    date: "26/10/2026",
    type: "feature",
    changes: [
      "Vendite: K-Tools è una sezione a sé, accanto a Canoni (Nuovo e Riepilogo con i suoi filtri); i canoni K-Tools non compaiono più fra i Canoni"
    ]
  },
  {
    version: "4.55.1",
    date: "26/10/2026",
    type: "feature",
    changes: [
      "Canoni K-Tools: scadono al 30/09 come gli ISA (rinnovo 01/10–30/09), niente durata nel modulo",
      "Canoni «Prezzo da definire»: pulsante «Imposta prezzo» sulla card, da lì il canone diventa da fatturare"
    ]
  },
  {
    version: "4.55.0",
    date: "26/10/2026",
    type: "feature",
    changes: [
      "Canoni: nuovo tipo «K-Tools» (ISA è uno degli strumenti): vendita K-Tools al posto di quella ISA, codice cliente WKI, banda viola, filtro e pulsante «Licenza K-Tools»; i canoni ISA già venduti passano a K-Tools",
      "Canoni: «Prezzo da definire» per i primi clienti K-Tools (listino ancora da fare): canone provvisorio senza importo, non entra fra i da fatturare; definito il listino se ne crea uno nuovo col prezzo"
    ]
  },
  {
    version: "4.54.0",
    date: "22/10/2026",
    type: "feature",
    changes: [
      "Home, Startup Kleos: la sezione si apre e si chiude con un clic sul titolo (la scelta resta ricordata)",
      "Filtri sui monti ore: ricerca libera (cliente, agente, riferimento, note), stato (correnti, attivi, esauriti, archiviati, tutti) e agente",
      "Monti ore archiviati consultabili dal filtro «Archiviati», con il pulsante Riapri"
    ]
  },
  {
    version: "4.53.1",
    date: "22/10/2026",
    type: "fix",
    changes: [
      "La rilettura dei clienti in sottofondo (app di nuovo in primo piano dopo 5 minuti) non mostra più lo spinner di caricamento"
    ]
  },
  {
    version: "4.53.0",
    date: "22/10/2026",
    type: "feature",
    changes: [
      "Pacchetti: quando nasce un pacchetto (da Vendite o dalla fattura della proforma) l'app propone di scalare i timesheet «Scala da pacchetto» del cliente rimasti in Errore pacchetto",
      "Fattura da proforma con pacchetto: il pacchetto si crea anche se il cliente è stato rinominato, e se la creazione fallisce compare un avviso (prima falliva in silenzio)"
    ]
  },
  {
    version: "4.52.0",
    date: "21/10/2026",
    type: "fix",
    changes: [
      "Timesheet: pulsante ↻ accanto al cliente per rileggere i clienti dal foglio (un cliente rinominato restava col nome vecchio)",
      "I clienti si rileggono in sottofondo quando l'app torna in primo piano dopo più di 5 minuti (lettura normale, senza rallentare)"
    ]
  },
  {
    version: "4.51.0",
    date: "21/10/2026",
    type: "feature",
    changes: [
      "Canoni ISA o K-Tools: pulsante «Licenza K-Tools» per emettere la licenza firmata (strumenti, utenti, scadenza) e copiarne il codice; registro nel foglio Licenze"
    ]
  },
  {
    version: "4.50.3",
    date: "16/10/2026",
    type: "fix",
    changes: [
      "Generazione proforma: se la riga non viene scritta nel foglio Proforma compare un avviso (prima falliva in silenzio: così erano sparite 18, 19, 22 e 23/2025, ora recuperate da Drive)"
    ]
  },
  {
    version: "4.50.2",
    date: "16/10/2026",
    type: "fix",
    changes: [
      "Proforma: il filtro per cliente trova anche le proforma emesse prima che il cliente fosse rinominato",
      "Scheda cliente: il pacchetto ore mostra il prezzo"
    ]
  },
  {
    version: "4.50.1",
    date: "14/10/2026",
    type: "fix",
    changes: [
      "«Crea Proforma» dalla scheda cliente apre la proforma già sul cliente, con i suoi timesheet da fatturare spuntati"
    ]
  },
  {
    version: "4.50.0",
    date: "14/10/2026",
    type: "fix",
    changes: [
      "Proforma, fattura diretta, modifica/eliminazione timesheet e azioni sulle ore extra indicano le voci col loro ID: se nel frattempo una riga si sposta non si tocca più la voce sbagliata",
      "Un solo calcolo fiscale (quota 4%, IVA, ritenuta) per backend e anteprime",
      "Fattura da proforma per cliente forfettario: registrata senza ritenuta (prima la applicava)",
      "Email della proforma per cliente forfettario con quota 4%: il riepilogo non si rompe più"
    ]
  },
  {
    version: "4.49.0",
    date: "13/10/2026",
    type: "fix",
    changes: [
      "Timesheet chiusi con fattura diretta: ora risultano Fatturato con il numero (prima restavano Proformato)",
      "Riallineati 25 timesheet rimasti Proformato anche se la loro proforma era già fatturata (conversioni fino a giugno 2026)",
      "Pulizia: tolti codice e finestre mai usati (copia della lista proforma, finestra Emetti Fattura) e le azioni del backend rimaste senza uso"
    ]
  },
  {
    version: "4.48.0",
    date: "13/10/2026",
    type: "feature",
    changes: [
      "Scadenze, canone da fatturare: «Proforma» apre la proforma vera del cliente con il canone già spuntato (si possono aggiungere i suoi timesheet); «Fattura» apre la fattura diretta allo stesso modo",
      "Tolte le vecchie finestre che segnavano Proformato/Fatturato a mano senza creare proforma o fattura"
    ]
  },
  {
    version: "4.47.0",
    date: "13/10/2026",
    type: "fix",
    changes: [
      "Canoni (anche controlli e ISA): quando converti in fattura la proforma che li contiene diventano Fatturato con il numero; con la fattura diretta diventano Fatturato (prima restavano Proformato)",
      "Scadenze e riepilogo canoni: l'etichetta mostra numero e pagamento della fattura (pagata / non pagata, dal tab Fatture): non pagata = da disdire invece che rinnovare"
    ]
  },
  {
    version: "4.46.0",
    date: "13/10/2026",
    type: "feature",
    changes: [
      "Vendite → Ferrari: registri al volo le vendite hardware Ferrari Computers (cliente, data, cosa; importo e provvigione facoltativi)",
      "«Fattura a Ferrari…»: scegli le vendite, scrivi le provvigioni mancanti, numero e data → fattura diretta nel tab Fatture (IVA 22%, ritenuta 20%) e vendite chiuse; «Annulla» le riapre",
      "Home: card «Ferrari da fatturare» con le vendite ancora aperte"
    ]
  },
  {
    version: "4.41.0",
    date: "04/10/2026",
    type: "feature",
    changes: [
      "Home, Da fare: i promemoria si ordinano a mano trascinandoli dalla maniglia a sinistra (mouse o dito); l'ordine resta salvato e vale su tutti i dispositivi",
      "Home, Da fare: doppio tap (o doppio clic) sul testo, oppure il fulmine, segna un promemoria come urgente: va in cima, evidenziato in rosso. Gli urgenti si riordinano fra loro",
      "I promemoria nuovi, dopo il primo riordino, entrano in cima all'elenco"
    ]
  },
  {
    version: "4.40.1",
    date: "26/09/2026",
    type: "fix",
    changes: [
      "Service worker: i file dell'app si chiedono sempre aggiornati al server (cache:'no-cache'). Per ~10 minuti dopo un aggiornamento potevano arrivare file vecchi mescolati ai nuovi, e il rinfresco in sottofondo rimetteva in cache la copia vecchia"
    ]
  },
  {
    version: "4.40.0",
    date: "26/09/2026",
    type: "feature",
    changes: [
      "Home: anche i monti ore Startup Kleos si spostano sull'hosting di studio-smart.it (PHP + SQLite): elenco, movimenti e scritture in ~100 ms invece di 5-50 secondi",
      "Nuovo monte ore, registra ore, elimina movimento e archivia rileggono solo i monti ore, non tutta la Home; si rileggono anche a ogni ritorno sulla Home"
    ]
  },
  {
    version: "4.39.0",
    date: "26/09/2026",
    type: "feature",
    changes: [
      "Home: i TODO non stanno più su Apps Script ma sull'hosting di studio-smart.it (PHP + SQLite): lettura e scritture in ~100 ms invece di 5-50 secondi",
      "Dopo aggiunta, spunta, modifica o eliminazione si rilegge solo l'elenco dei TODO, non tutta la Home; i TODO si rileggono anche a ogni ritorno sulla Home, quindi i dispositivi restano allineati",
      "Tolta la card ToDo dalle pendenze (al suo posto la card Controlli)"
    ]
  },
  {
    version: "4.38.0",
    date: "22/09/2026",
    type: "feature",
    changes: [
      "Fatture: nuovo pulsante Statistiche. Andamento per anno (grafico a colonne, differenza e variazione sull'anno prima; l'anno in corso confrontato con lo stesso periodo dell'anno precedente)",
      "Confronto per mesi tra due anni a scelta: colonne affiancate e tabella con differenza, variazione e progressivo da gennaio; i mesi non ancora trascorsi restano fuori dal confronto",
      "Valori = Totale fatturato, lo stesso del riquadro in alto, con le note di credito sottratte. Grafici disegnati senza librerie esterne (funzionano anche offline)"
    ]
  },
  {
    version: "4.37.1",
    date: "21/09/2026",
    type: "fix",
    changes: [
      "Fatture: il menu Anno mostra tutti gli anni presenti (2019-2026), non solo quello selezionato; il server manda l'elenco completo anche con il filtro attivo"
    ]
  },
  {
    version: "4.37.0",
    date: "21/09/2026",
    type: "feature",
    changes: [
      "Fatture: si possono inserire le NOTE DI CREDITO dalla finestra Nuova Fattura Diretta (casella «Nota di credito»). Scegliendo la fattura stornata si precompilano cliente, imponibile e ritenuta; imponibile, IVA, ritenuta e totale si registrano col segno meno e vengono sottratti dai totali",
      "Nelle note di credito il pulsante di stato dice «Da regolare / Regolata»; nel pannello cliente compaiono come «Nota di credito»",
      "Campo «Descrizione / Causale» tolto: il testo veniva scartato. Ora c'è solo Note, mostrate anche nella scheda della fattura. La colonna Descrizione del foglio è svuotata (le 7 scritte «Nota di credito» spostate nelle Note) e rinominata «(non usata)»"
    ]
  },
  {
    version: "4.36.3",
    date: "21/09/2026",
    type: "fix",
    changes: [
      "QODNET: la fattura delle provvigioni ora applica la ritenuta d'acconto 20% sull'imponibile (prima veniva registrata senza). Il riepilogo nella finestra mostra ritenuta e netto a pagare"
    ]
  },
  {
    version: "4.36.2",
    date: "17/09/2026",
    type: "fix",
    changes: [
      "Niente più righe doppie in tutto il CRM: se si preme due volte lo stesso pulsante mentre il server sta ancora lavorando, la seconda richiesta non parte e aspetta la prima",
      "Sul server, una creazione identica ripetuta entro 4 minuti (nuovo cliente, canone, firma, pacchetto, proforma, fattura, promemoria, vendita QODNET, email proforma) non viene rieseguita: si riceve la risposta della prima volta. Protegge anche da Apps Script, che a volte esegue due volte la stessa richiesta da solo",
      "Modifiche, cancellazioni e interruttori restano sempre eseguiti: gli ID delle righe vengono riusati, quindi la stessa cancellazione può servire davvero due volte"
    ]
  },
  {
    version: "4.36.1",
    date: "17/09/2026",
    type: "fix",
    changes: [
      "Promemoria doppi: premendo «Aggiungi» il pulsante si blocca finché il server non risponde (può metterci decine di secondi) e il backend ignora un promemoria con lo stesso testo inviato negli ultimi 5 minuti. Prima ogni pressione ne creava uno nuovo",
      "Se la risposta si perde per strada, l'avviso dice di controllare l'elenco prima di riprovare: il promemoria potrebbe essere stato comunque aggiunto"
    ]
  },
  {
    version: "4.36.0",
    date: "17/09/2026",
    type: "feature",
    changes: [
      "Fattura a QODNET: nella finestra compaiono le voci scelte, togli la spunta a quelle che verranno pagate più avanti e restano da fatturare",
      "L'imponibile della fattura si propone uguale alla somma delle voci ma si può modificare: la differenza viene mostrata e resta scritta nelle note della fattura",
      "Fatture già registrate: sotto «Voci» ogni provvigione ha «Togli» per rimetterla tra quelle da fatturare senza toccare la fattura"
    ]
  },
  {
    version: "4.35.0",
    date: "17/09/2026",
    type: "feature",
    changes: [
      "QODNET, nuova scheda Riscontro: carichi il PDF del report provvigioni (o ne incolli il testo) e vedi documenti nuovi da registrare con un clic, differenze voce per voce, documenti diventati pagati e voci da fatturare nel CRM che il report non riporta. Controlla anche che il totale letto quadri con quello del report",
      "Registrando un documento dal report, le vendite «da confermare» dello stesso cliente e prodotto vengono confermate invece di duplicarle",
      "Riscontro con il pannello QODNET: incolli la tabella Prodotti/Servizi e vedi i servizi attivi senza provvigione, quelli rinnovati nel pannello ma non ancora coperti e quelli presenti nel CRM ma spariti dal pannello. Abbinamenti clienti e servizi da ignorare restano salvati per tutti i dispositivi",
      "«Fattura a QODNET» ora registra direttamente la fattura nel tab Fatture (QODNET SRL, IVA 22%, senza ritenuta, numero successivo proposto): niente più riga Timesheet né proforma. Se il numero esiste già, collega le voci a quella fattura",
      "Home: nuova card QODNET con servizi scoperti, documenti non pagati da oltre 60 giorni, vendite da confermare vecchie e saldo da fatturare"
    ]
  },
  {
    version: "4.34.0",
    date: "17/09/2026",
    type: "feature",
    changes: [
      "QODNET rifatto come registro vendite e provvigioni: una vendita si registra come documento con più voci (prodotto, quantità, dominio, periodo o una tantum, imponibile facoltativo) e la percentuale si propone da sola (10% hosting, domini/DNS, MailFort; 20% il resto)",
      "Senza numero documento la vendita resta «da confermare» finché non compare in un report QODNET; con il numero entra nel saldo da fatturare",
      "Vista Servizi: i servizi si rinnovano da soli, qui si controlla solo che ogni periodo sia coperto da una provvigione (Coperto / In scadenza / Scoperto). Annullato e Sostituito tolgono il servizio dal controllo",
      "Vista Provvigioni: saldo da fatturare (diviso tra clienti che hanno pagato e no), voci da confermare, già fatturate",
      "Tolti rinnovi manuali, stati Scaduto/Rinnovato e le email di scadenza QODNET, che non servono per servizi a rinnovo automatico",
      "Scheda cliente: servizi QODNET con la copertura e le attività una tantum",
      "Importato il report provvigioni: 9 documenti, 34 voci, € 1.677,86"
    ]
  },
  {
    version: "4.33.0",
    date: "15/09/2026",
    type: "feature",
    changes: [
      "La Home salvata compare subito all'apertura dell'app: prima aspettava il caricamento di clienti e configurazione (da 2 secondi fino a 30 quando Google risponde con una pagina d'errore e la chiamata va ritentata)",
      "Ricerca clienti istantanea: l'anagrafica si scarica una volta e resta salvata, la ricerca per nome, P.IVA, CF o email avviene in locale con gli stessi criteri di prima. Prima ogni ricerca era una chiamata al server",
      "Sopra i risultati della ricerca la riga «dati delle…» con il pulsante Aggiorna; dopo aver creato o modificato un cliente l'anagrafica si rilegge da sola"
    ]
  },
  {
    version: "4.32.0",
    date: "15/09/2026",
    type: "feature",
    changes: [
      "Proforma, Elenco Timesheet e le liste di Vendite (scadenze, controlli da fare, canoni, firme, pacchetti, QODNET) si aprono subito con l'ultima lettura salvata, come già la Home. Prima ogni apertura costava da 3 a 50 secondi di attesa",
      "Sopra ogni lista la riga «dati delle 10:32» dice sempre di quando sono i dati a schermo, con il pulsante Aggiorna per rileggerli subito dal server",
      "Rinfresco automatico in sottofondo se i dati hanno più di 5 minuti o se nel frattempo hai scritto qualcosa in qualunque tab: niente schermata vuota, la lista si assesta da sola",
      "Il rinfresco non ridisegna la lista mentre stai scrivendo dentro (per esempio il report di un controllo): aspetta che tu abbia finito",
      "Con i filtri lato server attivi (cliente o stato su canoni, pacchetti e QODNET) la lista si legge dal server come prima, senza cache"
    ]
  },
  {
    version: "4.31.0",
    date: "14/09/2026",
    type: "feature",
    changes: [
      "Tutte le chiamate al server passano da un unico punto che riconosce le pagine di errore di Google (quelle che facevano comparire «Unexpected token <»). Sulle letture ritenta una volta da solo dopo 2,5 secondi; sulle scritture non ritenta mai e avvisa di controllare prima di ripetere, perché l'operazione potrebbe essere andata a buon fine",
      "Letture con un tempo massimo di 60 secondi e un messaggio chiaro, senza ritentare. Il server Google a volte impiega fino a 49 secondi: il vecchio limite di 30 su proforma e fatture dava errore su richieste che sarebbero riuscite",
      "Tolti i ritentativi sparsi in proforma, fatture e ricerca clienti: sommati al nuovo strato avrebbero moltiplicato le attese",
      "Il service worker non salva più in cache una pagina di errore al posto dei dati",
      "Cronometro: ogni chiamata stampa il suo tempo in console; crmTempi() dalla console mostra il riepilogo delle ultime 300 (chiamate, errori, mediana e massimo per azione)",
      "La ricerca clienti non segna più la Home da rinfrescare: è una lettura"
    ]
  },
  {
    version: "4.30.0",
    date: "14/09/2026",
    type: "feature",
    changes: [
      "Proforma: il filtro cliente lavora in locale come anno e stato. Prima ogni lettera digitata rifaceva la chiamata al server (3-49 secondi); ora il risultato è immediato",
      "Proforma e Timesheet: il filtro cliente trova anche una parte del nome, maiuscole indifferenti",
      "Elenco Timesheet: i dati si scaricano una volta all'apertura, poi cliente, date, tipo intervento e modalità addebito filtrano all'istante mentre li cambi, senza premere Applica",
      "Elenco Timesheet: dopo un'eliminazione la lista ricaricata mantiene i filtri impostati (prima tornava a mostrare tutto con i campi ancora compilati)"
    ]
  },
  {
    version: "4.29.0",
    date: "11/08/2026",
    type: "feature",
    changes: [
      "La Home si apre istantaneamente: l'ultima lettura resta salvata in locale e viene mostrata subito. Prima ogni ritorno sulla tab costava 5-10 secondi di attesa, anche se non era cambiato nulla",
      "Aggiornamento in sottofondo se i dati hanno più di 5 minuti o se hai scritto qualcosa in un'altra tab: niente spinner, niente schermata vuota, i numeri si assestano da soli",
      "Riga di servizio minima in alto a destra (11px): ora dell'ultima lettura + pulsante ↻ per forzare l'aggiornamento",
      "Ogni scrittura fatta in qualsiasi tab (proforma, fatture, timesheet, canoni) marca automaticamente la Home da rinfrescare: i contatori non restano mai indietro in silenzio",
      "Il rinfresco automatico si rimanda se stai scrivendo in un campo della Home, per non cancellarti il testo sotto le dita",
      "Il contatore \"Proforma da fatturare\" apre la lista già filtrata sulle non fatturate, azzerando il filtro cliente",
      "Il contatore \"Fatture non pagate\" apre la lista già filtrata sulle da pagare e su tutti gli anni (la tab parte dall'anno corrente, ma il contatore conta tutti gli anni: i due numeri non coincidevano)"
    ]
  },
  {
    version: "4.28.0",
    date: "11/08/2026",
    type: "fix",
    changes: [
      "\"Forza aggiornamento app\" era efficace solo a metà: svuotava la cache del Service Worker ma ricaricava CSS e JS dagli stessi indirizzi, che GitHub Pages serve con max-age=600. Per 10 minuti dopo un rilascio si continuava a vedere il codice vecchio",
      "Ora il pulsante ri-scarica dalla rete tutti i file dell'app (moduli ES inclusi) prima di ricaricare, aggiornando anche la cache HTTP del browser",
      "Il Service Worker installa i file statici con richieste 'reload': un SW nuovo non può più nascere con dentro file già scaduti — è la causa del telefono che restava indietro rispetto al PC",
      "Verifica integrità estesa ai moduli nati dopo la sua prima stesura: QODNET (ID duplicati, cliente inesistente, date incoerenti, stato attivo con scadenza passata), Controlli (canone inesistente, Eseguito senza data e viceversa), Startup Kleos (ore residue che non tornano, monte ore attivo senza ore, movimenti orfani, somma movimenti diversa dalle ore utilizzate), Todo (conteggio)",
      "Riattivato il controllo dei riferimenti cliente nel Timesheet: era commentato per un dubbio sulla posizione della colonna, ora si usa l'header. Segnalato come avviso, non come errore",
      "Le anomalie sono raggruppate per categoria reale: i riquadri Orfani/Duplicati/Riferimenti filtravano su un campo che il backend non ha mai valorizzato, quindi restavano sempre vuoti e tutto finiva in \"Altri problemi\" troncato a 5 voci",
      "Statistiche della verifica estese a QODNET, Controlli, Startup Kleos e Todo"
    ]
  },
  {
    version: "4.27.1",
    date: "10/08/2026",
    type: "fix",
    changes: [
      "Barra delle tab: su finestre desktop non massimizzate le 7 tab superavano la larghezza disponibile e venivano semplicemente tagliate — senza scrollbar (nascosta) e senza modo di raggiungerle",
      "Le tab ora vanno a capo su due righe quando non ci stanno: nessun taglio, nessuno scroll orizzontale da indovinare",
      "Padding e testo delle tab sono fluidi: la seconda riga compare solo sotto ~800px di larghezza",
      "Su smartphone (solo icone) il padding fluido evita lo sforamento anche a 320px"
    ]
  },
  {
    version: "4.27.0",
    date: "10/08/2026",
    type: "fix",
    changes: [
      "B3 RISOLTO alla radice: N_Proforma (formato progressivo/anno, es. 1/2026) veniva letto da Google Sheets come data e convertito in Date, rompendo i confronti sul numero di proforma",
      "Chiusi i due punti di scrittura non protetti: updateTimesheetProforma (Timesheet.gs) e saveFatturaRecord (Fatture.gs) ora forzano il formato TESTO prima di scrivere. Il foglio Proforma era gia' a posto",
      "Migrazione dello storico: 49 celle convertite da data a testo (30 Timesheet, 19 Fatture, 0 Proforma). Nessun numero di proforma e' cambiato",
      "Nuovo modulo Migrazioni.gs con diagnostica in sola lettura (action diagnostica_nproforma) e migrazione protetta da conferma esplicita",
      "Il numero di proforma NON e' stato rinumerato: nessun cambiamento sui documenti gia' emessi",
      "Backend @263 - Timesheet.gs, Fatture.gs, Migrazioni.gs, Codice.gs"
    ]
  },
  {
    version: "4.26.1",
    date: "10/08/2026",
    type: "fix",
    changes: [
      "Nuovo Da fare: il campo di testo torna su una riga tutta sua, in alto. Sotto, affiancati, priorita' e scadenza col pulsante Aggiungi",
      "Solo frontend (backend invariato @261)"
    ]
  },
  {
    version: "4.26.0",
    date: "10/08/2026",
    type: "fix",
    changes: [
      "Card ToDo: ora conta TUTTO cio' che incombe nella Home (promemoria da fare + controlli in sospeso), non i soli controlli. Cliccandola si scorre alla sezione Da fare invece di cambiare tab",
      "Promemoria piu' leggibili: testo 15px in peso medio e colore piu' contrastato (16px su telefono), meta 12.5/13px",
      "Nuovo Da fare: priorita', scadenza e pulsante ora affiancati su una riga sola, sia su PC che su telefono",
      "Fix mobile: select e campi data non hanno piu' il fondo grigio di sistema — sfondo bianco, testo scuro, freccia del select ridisegnata",
      "Campi a 16px su telefono: sotto quella soglia iOS zooma la pagina quando ci si clicca dentro",
      "Solo frontend (backend invariato @261)"
    ]
  },
  {
    version: "4.25.0",
    date: "10/08/2026",
    type: "fix",
    changes: [
      "Rimossa la libreria Phosphor Icons: era caricata da CDN ma non usata da nessuna parte (una richiesta di rete in meno all'avvio). Le icone sono e restano Font Awesome",
      "Barra tab ora scorrevole in orizzontale: con 7 tab su schermi stretti eccedeva la larghezza e veniva TAGLIATA (html ha overflow-x:hidden), rendendo irraggiungibili le ultime voci",
      "Blu unificato: --primary-color passa da #007bff a #1a73e8, il blu gia' usato da card e bottoni. Erano due blu diversi nella stessa interfaccia (35 punti in 8 file)",
      "Hover delle tab ora giallo: prima era un blu piu' scuro di quello della tab attiva, quindi una tab inattiva sotto il mouse sembrava piu' selezionata di quella vera. La tab attiva resta blu anche sotto il mouse",
      "Consolidate le regole CSS duplicate in main.css (.empty-state definita due volte, blocco bottoni modal pacchetto ripetuto): stessi valori effettivi di prima, nessun cambiamento a schermo",
      "Solo frontend (backend invariato @261)"
    ]
  },
  {
    version: "4.24.0",
    date: "10/08/2026",
    type: "feature",
    changes: [
      "Home: i controlli hanno ora una SEZIONE PROPRIA. L'ordine e' Da fare / Controlli / Startup Kleos",
      "Controlli: avviso quando il periodo dedotto dall'etichetta cade DOPO la scadenza del canone (etichetta incoerente col ciclo) — bordo giallo, riquadro di avviso e contatore 'da verificare' in testa alla sezione",
      "Controlli: link al canone di origine. Porta a Vendite -> Canoni -> Riepilogo, evidenzia la card e apre l'elenco dei suoi controlli",
      "Il link attende che la card compaia nel DOM invece di usare un ritardo fisso (il riepilogo si carica in modo asincrono)",
      "Backend @261 - Controlli.gs (oltreScadenzaCanone, canoneDescrizione)"
    ]
  },
  {
    version: "4.23.0",
    date: "10/08/2026",
    type: "feature",
    changes: [
      "Home / Da fare: i controlli periodici in sospeso compaiono ora nella lista insieme ai promemoria, con chip viola 'Controllo' e registrazione inline (data + rapportino)",
      "I controlli hanno finalmente una scadenza propria: viene DEDOTTA dall'etichetta-mese, senza aggiungere colonne al foglio. Canone dal 01/06/2026 con etichette 'Luglio' e 'Gennaio' -> luglio 2026 e gennaio 2027",
      "L'anno si ricava camminando in avanti dalla data di inizio canone, cosi' il ciclo annuale puo' scavalcare il capodanno",
      "Etichette che non sono mesi (es. 'Primo giro') restano senza data e ripiegano sulla scadenza del canone",
      "La lista Da fare e' ordinata per urgenza mescolando promemoria e controlli; il contatore in testa mostra il totale e quanti sono in ritardo",
      "Backend @260 - Controlli.gs (assegnaPeriodiPrevisti_), Home.gs"
    ]
  },
  {
    version: "4.22.0",
    date: "10/08/2026",
    type: "fix",
    changes: [
      "Home / Promemoria: priorita' Media ora gialla invece che arancione — rosso e arancione erano troppo simili per distinguerli a colpo d'occhio",
      "Home / Pendenze: la prima card si chiama 'ToDo'",
      "Solo frontend (backend invariato @259)"
    ]
  },
  {
    version: "4.21.0",
    date: "10/08/2026",
    type: "feature",
    changes: [
      "Home / Promemoria: pulsante Modifica su ogni TODO — la riga diventa un form inline con testo, priorita' e scadenza",
      "Svuotare il campo data rimuove la scadenza; Invio salva, Esc annulla",
      "Dopo il salvataggio la lista si riordina (cambiare priorita' o scadenza cambia la posizione)",
      "Home / Pendenze: nuova card 'Fatture non pagate' con il totale da incassare (Pagato != SI; le note di credito sono escluse)",
      "Home / Pendenze: la prima card si chiama ora 'Controlli' — 'Controlli da fare' si confondeva con la sezione 'Da fare'",
      "Backend @259 - Home.gs (contaFattureNonPagate_)"
    ]
  },
  {
    version: "4.20.0",
    date: "10/08/2026",
    type: "feature",
    changes: [
      "Nuova tab HOME, ora e' la schermata di apertura dell'app",
      "Home / Promemoria: lista TODO con priorita (Alta/Media/Bassa) e scadenza facoltativa, ordinati per urgenza; i completati sono nascosti e richiamabili",
      "Home / Pendenze: quattro contatori cliccabili (controlli da fare, scadenze 90gg, ore extra sospese, proforma da fatturare) che portano direttamente alla sezione che le gestisce",
      "Home / Startup Kleos: monti ore informali per i pacchetti compresi nelle vendite degli agenti Kleos. Cliente a TESTO LIBERO, nessun ID cliente, nessuna scadenza, nessuna fatturazione",
      "Startup Kleos: registrazione ore con data, rapportino e tipo (Formazione/Configurazione/Altro); lo scalo e' automatico e le ore residue si ricalcolano dai movimenti",
      "Startup Kleos: piu' monti ore per lo stesso cliente (uno per vendita), agente e riferimento vendita sulla testata, archiviazione quando le ore finiscono",
      "Tutta la Home arriva da una sola chiamata get_home (un solo round-trip verso GAS)",
      "Backend @258 - nuovi moduli Todo.gs, StartupKleos.gs, Home.gs"
    ]
  },
  {
    version: "4.19.0",
    date: "10/08/2026",
    type: "feature",
    changes: [
      "Firme rinnovate: mostrate come RINNOVATO invece di SCADUTO (stessa logica gia' attiva sui canoni). Rilevamento via catena ID_Precedente, copre anche i rinnovi passati senza migrazione dei dati",
      "Riepilogo Firme: il filtro di default mostra solo attive + scadute non rinnovate; le rinnovate sono accessibili come 'Rinnovate (storico)' o 'Tutti'",
      "Firma: pulsante 'Storico' che mostra inline la catena dei rinnovi (periodo, importo, stato di ogni ciclo)",
      "Fix: rinnovaFirma scriveva lo stato 'SCADUTA', valore non usato da nessun'altra parte del sistema (il foglio Firme usa 'Attivo'/'Scaduto'). Ora scrive 'Rinnovato'",
      "Backend @257 - Firme.gs + Rinnovi.gs"
    ]
  },
  {
    version: "4.18.0",
    date: "07/08/2026",
    type: "fix",
    changes: [
      "Fix Rinnova dal Riepilogo Canoni/Firme: openRinnovoModal cercava il prodotto solo tra quelli in scadenza <90gg (scadenzeData) → 'Prodotto non trovato' per canoni/firme con scadenza lontana. Ora fa fallback su canoniData/firmeData",
      "Rinnovo: dopo il completamento ricarica anche il riepilogo canoni/firme (non solo le scadenze)",
      "Data scadenza nel modal rinnovo gestita sia come gg/mm/aaaa sia come Date",
      "Solo frontend (backend invariato @256)"
    ]
  },
  {
    version: "4.17.0",
    date: "07/08/2026",
    type: "feature",
    changes: [
      "Riepilogo Canoni: i canoni-controlli sono distinti graficamente (bordo sinistro arancio + chip 'Controlli')",
      "Riepilogo Canoni: pulsante 'Controlli (N)' sulla card apre lo storico completo delle visite (fatte con data+rapportino e da fare), con Registra/Modifica/Azzera direttamente lì",
      "Solo frontend (backend invariato @256)"
    ]
  },
  {
    version: "4.16.0",
    date: "06/08/2026",
    type: "fix",
    changes: [
      "Timeout caricamento proforma e fatture alzati da 15s a 30s (safety 20s→35s): GAS ha picchi di latenza ~18-25s che facevano scattare il timeout durante il caricamento delle liste",
      "Solo frontend (nessuna modifica backend, resta @256)"
    ]
  },
  {
    version: "4.15.0",
    date: "06/08/2026",
    type: "feature",
    changes: [
      "Canoni rinnovati: mostrati come RINNOVATO invece di SCADUTO. Rilevamento via catena ID_Precedente, copre anche i rinnovi passati (memorizzati come SCADUTO nel foglio). rinnovaCanone ora salva RINNOVATO",
      "Riepilogo Canoni: default mostra solo attivi + scaduti non rinnovati; i rinnovati sono nascosti (accessibili come 'Rinnovati (storico)' o 'Tutti')",
      "Canone: pulsante 'Storico' che mostra inline la catena dei rinnovi (periodo, importo, stato di ogni ciclo)",
      "Scadenze: get_scadenze e get_controlli_da_fare ora in parallelo (attesa ~dimezzata)",
      "SW: guard anti-loop sul reload (hotfix 4.14.x)",
      "Backend @256 — Canoni.gs + Rinnovi.gs"
    ]
  },
  {
    version: "4.14.0",
    date: "06/08/2026",
    type: "feature",
    changes: [
      "Controlli da fare anche nella dashboard Scadenze generale (Vendite → Scadenze), in cima e con registrazione inline",
      "Fix: pacchetti con ore esaurite non generano più l'alert email di scadenza — getPacchettiScaduti salta i pacchetti con ore residue <= 0 (la scadenza per data non è rilevante se le ore sono finite)",
      "Refactor UI controlli: funzioni namespaced (prefix) riusabili fra subtab Canoni e dashboard Scadenze senza collisioni di ID",
      "Backend @255 — Pacchetti.gs"
    ]
  },
  {
    version: "4.13.0",
    date: "06/08/2026",
    type: "feature",
    changes: [
      "Vista d'insieme 'Controlli da fare': terzo subtab sotto Vendite → Canoni con tutti i controlli pendenti dei canoni ATTIVI, raggruppati per cliente e ordinati per scadenza canone",
      "Registrazione controllo inline dalla dashboard (data + report) senza passare dal pannello cliente",
      "Backend: nuova action get_controlli_da_fare + getControlliDaFare() (cross-check canoni ATTIVI)",
      "Backend @254 — Controlli.gs + Codice.gs"
    ]
  },
  {
    version: "4.12.0",
    date: "06/08/2026",
    type: "feature",
    changes: [
      "Canoni tipo CONTROLLI: ibrido canone/pacchetto per controlli periodici — abbonamento a N visite/controlli per ciclo annuale, fatturato una volta l'anno come canone normale",
      "Foglio Canoni: nuove colonne Tipo (STANDARD|CONTROLLI) e N_Controlli con migrazione header automatica",
      "Nuovo foglio Controlli + modulo Controlli.gs: ogni visita tracciata con data eseguita, report testuale e stato (Da fare|Eseguito)",
      "Form Nuovo Canone: checkbox 'Controlli periodici' con numero controlli e etichette libere per slot (es. Luglio, Dicembre)",
      "Pannello cliente: sotto il canone-controlli, elenco slot con mini-form per registrare data + report (Registra/Modifica/Azzera)",
      "Rinnovo canone-controlli: rigenera automaticamente gli slot del nuovo ciclo ereditando le etichette del ciclo precedente (restano modificabili)",
      "Router backend: 4 nuove action (get_controlli, get_controlli_cliente, registra_controllo, update_controllo)",
      "Backend @248 — Controlli.gs (nuovo) + Canoni.gs + Rinnovi.gs + Clienti.gs + Codice.gs"
    ]
  },
  {
    version: "4.10.0",
    date: "13/07/2026",
    type: "feature",
    changes: [
      "Modal unificato Modifica Proforma: causale, flag forfettario e aggiunta voci timesheet in un'unica interfaccia",
      "Regime forfettario cliente (art. 1 c. 69 L. 190/2014): ritenuta d'acconto = 0, IVA 22% invariata — flag persistito nel foglio Proforma",
      "Checkbox forfettario pre-compilata alla riapertura del modal (getProformaList ora espone il campo)",
      "Gestione cliente rinominato: CLIENT_NOT_FOUND mostra selector inline nel modal + aggiorna record nel foglio",
      "Elimina proforma: cancellazione fisica riga + PDF nel cestino Drive + ripristino voci timesheet a 'Da fatturare' + decremento contatore L2 se ultima dell'anno",
      "Reinvia email proforma: invia il PDF già su Drive al cliente senza rigenerare o ricalcolare",
      "Fix: corpo email rispetta flag forfettario — sendProformaEmail usa calcolaFiscaleForfettario se necessario",
      "UI: Font Awesome 6.5.1 via CDN — icone card proforma (fa-file-pdf, fa-pen, fa-paper-plane, fa-file-invoice, fa-trash)",
      "UI: bordi card uniformi a 2px #b0b8c1 in tutte le sezioni (proforma, clienti, storico pacchetti, utility)",
      "UI: bottoni card proforma standardizzati a tre colori (verde=visualizza/invia, blu=azione, rosso=distruttivo)",
      "Backend @247 — Proforma.js + crm_email.js + Codice.js"
    ]
  },
  {
    version: "4.9.0",
    date: "01/07/2026",
    type: "fix",
    changes: [
      "calcolaFiscale(subtotale, applicaQuota) in crm_utils.js: funzione pura condivisa per calcolo fiscale (ritenuta 20% sempre, IVA 22%, quota 4% opzionale)",
      "Fix fattura da proforma (updateNumeroFattura): passava Importo_Totale (netto) come imponibile causando double IVA e ritenuta=0 — ora usa calcolaFiscale con subtotale corretto",
      "Tab Fatture: aggiunta colonna Ritenuta (col M) con migrazione automatica su foglio esistente",
      "Fix aggiornaProforma: Google Sheets legge '1/2026' come Date nel foglio Timesheet — confronto ora Date-aware, totali aggregati correttamente quando si aggiungono voci",
      "Feat generate_proforma_pacchetto: nuova action backend + generateProformaDaPacchetto() — genera proforma da acquisto pacchetto ore con PDF, email e salvataggio record"
    ]
  },
  {
    version: "4.8.9",
    date: "29/04/2026",
    type: "fix",
    changes: [
      "Fix pulsanti proforma card: .btn-small ora sovrascrive padding/margin-top/width di .btn-primary con !important",
      "PDF, Aggiungi voci ed Emetti Fattura ora hanno la stessa altezza"
    ]
  },
  {
    version: "4.8.8",
    date: "28/04/2026",
    type: "fix",
    changes: [
      "Fix grafico pulsanti affiancati: width:auto e margin-top:0 nei flex row (.btn-row, .cliente-card-actions)",
      "Ripristinato !important in forms.css — pulsanti form tornano alla grandezza originale",
      "Unificati div Salva/Annulla (cliente + timesheet modal) alla classe .btn-row"
    ]
  },
  {
    version: "4.8.7",
    date: "28/04/2026",
    type: "fix",
    changes: [
      "Fix grafico: rimosso !important da padding/width/margin-top su .btn-primary e .btn-secondary",
      "I pulsanti affiancati ora hanno altezza uniforme — margin-top e width non bloccano più i flex layout"
    ]
  },
  {
    version: "4.8.6",
    date: "28/04/2026",
    type: "fix",
    changes: [
      "Fix pannello cliente: chiudere il form modifica anagrafica non nasconde più prodotti e timesheet",
      "Nuova closeClienteEditForm(): chiude solo il form, riporta la vista su Prodotti Attivi"
    ]
  },
  {
    version: "4.8.5",
    date: "28/04/2026",
    type: "cleanup",
    changes: [
      "Rimossi 3 pulsanti ridondanti sotto 'Prodotti Attivi' nel pannello cliente (Modifica, Esporta, Crea Proforma)",
      "Le stesse azioni sono già disponibili nella sezione anagrafica e accanto al timesheet non fatturati"
    ]
  },
  {
    version: "4.8.4",
    date: "27/04/2026",
    type: "fix",
    changes: [
      "Fix SyntaxError in proforma-list.js riga 266: template literal annidato con .replace() e escape non valido",
      "clienteEscaped estratto come variabile prima del return — proforma-list.js finalmente si carica"
    ]
  },
  {
    version: "4.8.3",
    date: "27/04/2026",
    type: "cleanup",
    changes: [
      "Ripristino codice originale: rimossi MutationObserver, data-tab e modifiche intermedie (4.7.8→4.8.2)",
      "Unica modifica mantenuta: fix populateClientDropdown — usa window.clients + popola datalist corretto"
    ]
  },
  {
    version: "4.8.2",
    date: "28/04/2026",
    type: "fix",
    changes: [
      "Fix populateClientDropdown in proforma.js: usava data.data.clienti (struttura inesistente) invece di window.clients già caricato da timesheet.js",
      "Fix: aggiungeva <option> all'<input> invece che al <datalist id='proforma-client-list'> — nessun effetto visibile",
      "Rimossa chiamata API ridondante: i clienti sono già in window.clients dopo initTimesheet()"
    ]
  },
  {
    version: "4.8.1",
    date: "28/04/2026",
    type: "fix",
    changes: [
      "Fix proforma list: MutationObserver su proforma-tab — caricamento completamente autonomo da switchTab/setupTabs",
      "loadProformaList() non dipende più da main.js: si attiva ogni volta che proforma-tab acquista classe 'active'"
    ]
  },
  {
    version: "4.8.0",
    date: "27/04/2026",
    type: "fix",
    changes: [
      "Fix root cause proforma list bloccata: rimosso onclick dai pulsanti tab — elimina double-call che causava race condition",
      "setupTabs() ora usa data-tab attribute — unica fonte di verità per navigazione tab",
      "Bump versione SW forza invalidazione cache crm-v4.7.9 — file JS aggiornati subito senza stale-while-revalidate"
    ]
  },
  {
    version: "4.7.9",
    date: "27/04/2026",
    type: "fix",
    changes: [
      "Fix definitivo proforma list: non usa più _tabLoaded, carica sempre se il container non ha dati reali",
      "Risolto conflitto double-call onclick+addEventListener sui pulsanti tab"
    ]
  },
  {
    version: "4.7.8",
    date: "23/04/2026",
    type: "fix",
    changes: [
      "Fix proforma list: tab tornava in loading silenzioso se l'utente navigava via durante il caricamento",
      "Fix filtri anno/stato proforma: onchange ora usa filterProformaLocal() (nessuna richiesta server inutile)",
      "Rimossi addEventListener duplicati per anno/stato filter (consolidati in HTML onchange)"
    ]
  },
  {
    version: "4.7.7",
    date: "24/04/2026",
    type: "fix",
    changes: [
      "Backend createCliente: aggiunta invalidateCacheData() + flush dopo appendRow",
      "Frontend: dopo creazione cliente ricarica window.clients con cache-bust (nuovo cliente subito disponibile nel dropdown timesheet)"
    ]
  },
  {
    version: "4.7.6",
    date: "23/04/2026",
    type: "fix",
    changes: [
      "Frontend: isErrore usa .toLowerCase() — righe 'Errore pacchetto' mostrate correttamente (non più come 'Da fatturare')",
      "Backend: doPost scrive 'Errore pacchetto' (p minuscola) coerente col dropdown RIF",
      "Backend: convertiDaFatturare e riagganciaRigheOrfane usano confronto case-insensitive"
    ]
  },
  {
    version: "4.7.5",
    date: "23/04/2026",
    type: "fix",
    changes: [
      "doPost catch: errore salvato in ScriptProperties, visibile via get_last_warning invece di sparire silenziosamente",
      "getClienteTimesheet: filtro STATI_PENDENTI case-insensitive (risolve Errore pacchetto vs Errore Pacchetto)",
      "getLastWarning(bustCache=true): dopo il submit del form bypassa la cache SW per dati sempre aggiornati"
    ]
  },
  {
    version: "4.7.4",
    date: "23/04/2026",
    type: "fix",
    changes: [
      "'Omaggio' e 'Pagato' aggiunti alla convalida dati Mod_Addebito (non sovrascrivono più il dropdown)",
      "Nuova funzione aggiornaConvalidaModAddebito() per allineare l'intera colonna K in una volta",
      "abbuonaOreExtra e segnaPagato ora impostano la regola corretta invece di cancellarla"
    ]
  },
  {
    version: "4.7.3",
    date: "23/04/2026",
    type: "fix",
    changes: [
      "Fix abbuonaOreExtra: caso parziale (Scalato + Durata_Ore > oreExtra) ora splitta la riga",
      "Riga originale ridotta a (Durata_Ore - oreExtra) e mantiene stato 'Scalato'",
      "Nuova riga aggiunta con solo le ore extra, Mod_Addebito='Omaggio', Costo_Finale=0"
    ]
  },
  {
    version: "4.7.2",
    date: "23/04/2026",
    type: "fix",
    changes: [
      "Stampa pacchetto: righe 'Omaggio' integrate nella tabella principale con sfondo verde e '🎁 In omaggio' al posto del costo",
      "Stampa pacchetto: card riepilogativa 'In omaggio' con totale ore in verde",
      "Stampa pacchetto: footer tabella mostra ore in omaggio nella colonna Tipo"
    ]
  },
  {
    version: "4.7.1",
    date: "23/04/2026",
    type: "fix",
    changes: [
      "Mod_Addebito 'Abbuonato' rinominato in 'Omaggio' (backend + frontend)",
      "Nuovo valore Mod_Addebito 'Pagato' per pagamenti in contanti",
      "Bottone 💵 Pagato nel pannello timesheet cliente per righe Da fatturare",
      "Backend segnaPagato: bypass convalida dati foglio sulla singola cella"
    ]
  },
  {
    version: "4.7.0",
    date: "23/04/2026",
    type: "feature",
    changes: [
      "Pannello cliente: bottone 'Crea Proforma' accanto all'intestazione Timesheet Non Fatturati",
      "Pannello cliente: canoni e firme ora visibili in sezione dedicata (fix strict equality backend)",
      "Pannello cliente: prodotti raggruppati per tipo (Canoni & Firme / Pacchetti) con intestazioni visive"
    ]
  },
  {
    version: "4.6.0",
    date: "21/04/2026",
    type: "feature",
    changes: [
      "Ore extra: rimossa email immediata al salvataggio — gestione differita",
      "Ore extra: nuovo bottone Abbuona (🎁) nel pannello cliente",
      "Ore extra: trigger giornaliero invia reminder dopo 5 giorni di sospeso",
      "Ore extra: email riepilogativa consolidata raggruppata per cliente",
      "Stampa pacchetto: sezione 'Ore in omaggio' per righe Abbuonato",
      "Badge rosso sul tab Clienti con conteggio ore extra in sospeso",
      "Verifica Integrità: nuovo check ORE_EXTRA_IN_SOSPESO con tabella per cliente",
      "Backend: nuove action abbuona_ore_extra e get_ore_extra_count",
      "Righe orfane: check integrità integrato con bottone Riaggancia inline",
      "Proforma: filtro stato corretto (Proforma/Fatturata)",
      "Proforma: aggiornaProforma — aggiunge righe timesheet a proforma esistente",
      "Ultimi movimenti: accordion on-demand per migliori performance"
    ]
  },
  {
    version: "4.5.7",
    date: "08/04/2026",
    type: "feature",
    changes: [
      "QODNET: nuova sezione vendite con inserimento contratti, rinnovi e riepilogo",
      "Firme: collegamento fattura da riepilogo (numero + data) con calcolo ritenuta 20%",
      "Spinner overlay su tutte le chiamate fetch (card centrata, non invasiva)",
      "Cache tab per sessione: cambio tab non ricarica se dati già presenti",
      "Invalidazione cache selettiva dopo ogni inserimento (solo tab interessate)",
      "Pulsanti cliente semplificati: solo Dettaglio, Anagrafica, Modifica",
      "Ordinamento fatture: tiebreaker per numero fattura in caso di stessa data",
      "Fix: URL deployment stabile — nessun rischio perdita dati futura"
    ]
  },
  {
    version: "4.5.0",
    date: "02/04/2026",
    type: "feature",
    changes: [
      "Sezione Vendite ristrutturata: navigazione a 4 card (Pacchetti, Canoni, Firme, Scadenze)",
      "Subtab Nuovo / Riepilogo per ogni tipo prodotto con caricamento lazy",
      "Riepilogo Pacchetti: tutte le ore attive/terminate/over/scadute con barra utilizzo e stampa PDF",
      "Riepilogo Canoni: tutte le scadenze attive/scadute per cliente con badge fatturazione",
      "Riepilogo Firme: Token e Remota con countdown scadenza e rinnovo diretto",
      "Sincronizzazione pagamento Fatture→Proforma: aggiornamento automatico campo Pagato",
      "Tab bar fissa in cima durante lo scroll",
      "Fix: tab Fatture non si caricava (onclick mancante sul pulsante)"
    ]
  },
  {
    version: "4.4.0",
    date: "31/03/2026",
    type: "feature",
    changes: [
      "Storico pacchetti: sezione dedicata in Vendite con tutti i pacchetti TERMINATO/OVER/SCADUTO",
      "Filtro storico per cliente (datalist) e per stato",
      "Cards raggruppate per cliente con barra utilizzo ore e dati chiave",
      "Dettaglio interventi accessibile dallo storico con context completo (date, ore acquistate)",
      "Stampa riepilogo: report HTML print-ready con intestazione, tabella interventi, totali e progress bar",
      "Fix: scala ore extra aggiorna ID_Pacchetto sulla riga timesheet, intervento visibile nel nuovo pacchetto"
    ]
  },
  {
    version: "4.3.5",
    date: "25/03/2026",
    type: "feature",
    changes: [
      "Ore extra: display Xh+Yh nel timesheet, bottoni 💶 converti e 📦 scala inline",
      "Edit timesheet: riconosce automaticamente ore extra ed Errore Pacchetto con banner e azione integrata",
      "Tracciabilità: nota automatica in descrizione originale dopo conversione/scala ore extra",
      "Ricerca cliente uniformata a input+datalist in proforma (step-1), filtro proforma e filtro fatture",
      "Fix changelog utilities: animazione slideDown e badge major/cleanup corretti"
    ]
  },
  {
    version: "4.3.1",
    date: "24/03/2026",
    type: "fix",
    changes: [
      "Fix selettore clienti fatture: <select> sostituito con input + datalist alfabetico",
      "Fix copia dati cliente: card body non clickable, testo ora selezionabile",
      "Fix campo ID cliente: disabled → readonly, copiabile",
      "Fix quickView (👁️): usa modal selezionabile invece di alert()",
      "Card cliente: aggiunto pulsante 🔍 Dettaglio esplicito",
      "Riepilogo pacchetti ore: ore acquistate / utilizzate / residue con colori",
      "Scadenze: giorni rimanenti con colori verde/arancio/rosso",
      "Backend Clienti.js: getClienteProdotti restituisce oreAcquistate e oreUtilizzate"
    ]
  },
  {
    version: "4.3.0",
    date: "05/03/2026",
    type: "feature",
    changes: [
      "Nuovo modulo Fatture: tab dedicata con lista, filtri cliente/anno/stato e totali",
      "Fatture da proforma: registrazione automatica al momento della fatturazione",
      "Fatture dirette: inserimento senza proforma con calcolo IVA 22% automatico",
      "Gestione pagamenti: badge cliccabile per segnare pagata o annullare pagamento",
      "Supporto note di credito: importi negativi con badge rosso e label dedicata",
      "Backend: Fatture.js con tab Google Sheet 'Fatture' (12 colonne, IVA 22%)",
      "Router backend: 3 nuovi endpoint (get_fatture_list, insert_fattura_diretta, update_pagamento_fattura)"
    ]
  },
  {
    version: "4.0.6",
    date: "28/12/2024",
    type: "cleanup",
    changes: [
      "Clienti.gs: Micro-cache privata ELIMINATA (-80 righe)",
      "Timesheet.gs: Campo descrizione aggiunto in getTimesheetByIds()",
      "crm_email.gs: Tabella email proforma con colonna Descrizione",
      "Proforma.gs: Helper calculateProformaTotals() condiviso (query 3->1)",
      "proforma.js: Console.log debug rimossi (riga 60, 79-84)",
      "api.js: Parametro corretto 'cliente' in generateProforma()",
      "Performance: +15% manutenibilita, bug cache-null risolto"
    ]
  },
  {
    version: "4.0.4",
    date: "22/12/2024",
    type: "fix",
    changes: [
      "Fix campo cliente vendite: input con ricerca",
      "Fix backend Firme.gs e Canoni.gs: parametri GET",
      "Fix Service Worker: auto-detect base path",
      "Version display: styling light e centrato"
    ]
  },
  {
    version: "4.0.1",
    date: "21/12/2024",
    type: "feature",
    changes: [
      "Service Worker implementato",
      "PWA manifest con shortcuts",
      "Cache strategica performance",
      "Version display in Utilities"
    ]
  },
  {
    version: "4.0.0",
    date: "18/12/2024",
    type: "major",
    changes: [
      "Backend refactoring: 16 -> 11 file",
      "Eliminati 1500+ righe duplicate",
      "Micro-cache +70% performance"
    ]
  }
];

/**
 * Format versione per display
 */
export function getVersionString() {
  return `v${VERSION}`;
}

/**
 * Format versione completa con nome
 */
export function getFullVersionString() {
  return `v${VERSION} "${VERSION_INFO.name}"`;
}

/**
 * Format versione con data
 */
export function getVersionWithDate() {
  return `v${VERSION} - ${VERSION_INFO.date}`;
}

/**
 * Check se versione e piu recente
 */
export function isNewerThan(otherVersion) {
  const current = VERSION.split('.').map(n => parseInt(n));
  const other = otherVersion.split('.').map(n => parseInt(n));
  
  for (let i = 0; i < 3; i++) {
    if (current[i] > other[i]) return true;
    if (current[i] < other[i]) return false;
  }
  
  return false;
}

/**
 * Get cache name per Service Worker
 * Usa questo per generare cache version automaticamente
 */
export function getCacheName(prefix = 'crm') {
  return `${prefix}-v${VERSION}`;
}

/**
 * Log versione in console
 */
export function logVersion() {
  console.log(
    `%cCRM Studio Smart v${VERSION}`,
    'font-size: 16px; font-weight: bold; color: #667eea;'
  );
  console.log(`${VERSION_INFO.date} - "${VERSION_INFO.name}"`);
  console.log('Changelog:');
  VERSION_INFO.changelog.forEach(item => console.log(`  ${item}`));
}

/**
 * Get version object per API
 */
export function getVersionObject() {
  return {
    version: VERSION,
    versionInfo: VERSION_INFO,
    buildInfo: BUILD_INFO,
    changelog: CHANGELOG
  };
}

// Auto-log in development
if (BUILD_INFO.environment === 'development') {
  logVersion();
}
