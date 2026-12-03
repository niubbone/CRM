// =======================================================================
// === CALCOLO FISCALE UNICO (anteprime) ===
// =======================================================================
// Stessa formula di calcolaFiscale nel backend (Backend/crm_utils.js): le
// anteprime di proforma, fattura diretta, QODNET e Ferrari passano tutte da qui,
// così quello che vedi prima di salvare è quello che il backend registra.
// Se cambia una percentuale, va cambiata in tutti e due i posti.
//
//   quota      = 4% del compenso (solo se richiesta)
//   imponibile = compenso + quota
//   IVA        = 22% dell'imponibile
//   ritenuta   = 20% dell'imponibile, tranne i clienti forfettari
//   netto      = imponibile + IVA - ritenuta
//
// Script classico (non modulo): definisce window.calcolaFiscale.
(function () {
    const r2 = x => Math.round((x + Number.EPSILON) * 100) / 100;

    /**
     * @param {number} compenso - compenso prima della quota 4%
     * @param {{quota?: boolean, ritenuta?: boolean, sezionale?: string}} [opzioni] - ritenuta: default sì;
     *        sezionale 'C' = niente quota 4% e niente ritenuta (vince sugli altri due)
     * @returns {{subtotale, quota, imponibile, ritenuta, iva, lordo, netto}}
     */
    window.calcolaFiscale = function (compenso, opzioni) {
        const o = opzioni || {};
        const S = parseFloat(compenso) || 0;
        // i negativi (note di credito) si calcolano sul valore assoluto, poi si rimette il segno
        const segno = S < 0 ? -1 : 1;
        const A = Math.abs(S);
        const senza = String(o.sezionale || '').trim().toUpperCase() === 'C';
        const quota = (o.quota && !senza) ? r2(A * 0.04) : 0;
        const imponibile = r2(A + quota);
        const ritenuta = (o.ritenuta === false || senza) ? 0 : r2(imponibile * 0.20);
        const iva = r2(imponibile * 0.22);
        const lordo = r2(imponibile + iva);
        const netto = r2(lordo - ritenuta);
        return {
            subtotale: S, quota: segno * quota, imponibile: segno * imponibile,
            ritenuta: segno * ritenuta, iva: segno * iva, lordo: segno * lordo, netto: segno * netto
        };
    };
})();

// =======================================================================
// === SEZIONALE C (4.76.0, 03/12/2026) ===
// =======================================================================
// Fatture e proforma senza ritenuta e senza quota 4% (IVA normale): numero NN/C-AAAA,
// le altre NN/A-AAAA. Si sceglie a mano su ogni documento; il backend
// (crm_utils.js, sezionaleDaNumero_ / controllaNumeroSezionale_) fa gli stessi controlli.
(function () {
    /** «3/C-2026» → 'C', «40/A-2026» → 'A', formati senza lettera → '' */
    window.sezionaleDaNumero = function (numero) {
        const m = /\/\s*([A-Za-z])\s*-\s*\d{4}/.exec(String(numero || ''));
        return m ? m[1].toUpperCase() : '';
    };

    /**
     * Propone nel campo il numero successivo del sezionale (NN/<lettera>-AAAA) leggendo le
     * fatture dell'anno. Scrive solo se il campo è vuoto o contiene una proposta precedente.
     */
    window.proponiNumeroFattura = async function (input, sezionale) {
        if (!input) return;
        const lettera = (sezionale || 'A').toUpperCase();
        if (input.value && input.dataset.proposto !== input.value) return;   // scritto a mano
        try {
            const anno = new Date().getFullYear();
            const url = (window.CONFIG && window.CONFIG.APPS_SCRIPT_URL) || (typeof getAPIUrl === 'function' ? getAPIUrl() : '');
            const response = await fetch(`${url}?action=get_fatture_list`);
            const result = await response.json();
            const lista = result.fatture || result.data || [];
            const re = new RegExp('^(\\d+)/' + lettera + '-(\\d{4})$', 'i');
            let max = 0;
            lista.forEach(f => {
                const m = re.exec(String(f.nFattura || '').trim());
                if (m && parseInt(m[2]) === anno) max = Math.max(max, parseInt(m[1]));
            });
            if (input.value && input.dataset.proposto !== input.value) return;   // scritto nel frattempo
            const proposto = `${max + 1}/${lettera}-${anno}`;
            input.value = proposto;
            input.dataset.proposto = proposto;
        } catch (e) { /* il numero si scrive a mano */ }
    };
})();
