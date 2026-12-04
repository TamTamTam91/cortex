# Cortex, app

App personale di Giacomo: https://tamtamtam91.github.io/cortex/

Qui c'è solo il codice. I dati stanno nel Google di Giacomo (foglio CORTEX_DB e cartelle CORTEX su Drive) e l'app li apre solo dopo l'accesso con il suo account.

## Per gli assistenti

- L'app è la Cortex di claude.ai (artifact JvsPwhdJnPE91CmSeCdchA) con un solo cambio: al posto dei collegamenti di claude.ai usa l'accesso con Google e le API di Fogli e Drive (`strumenti/google_layer.js`).
- Accesso con Google: progetto Google Cloud «Cortex App» (cortex-app-516607), client web «Cortex», in modalità di prova con un solo utente di prova, giac.mande91@gmail.com. Origine autorizzata https://tamtamtam91.github.io, indirizzo di ritorno https://tamtamtam91.github.io/cortex/.
- Dal 3/12/2026 l'app ha cambi suoi, che la Cortex di claude.ai non ha (quella resta ferma): rilegge il foglio da sola quando torni nell'app dopo più di 5 minuti; su ogni progetto dice «in pari» oppure da quando le cose di Giacomo sono indietro (data di TASKS.md contro PUNTO › TASKS_letto_il, al minuto, più le righe senza Allineato_il); in «Oggi» mostra una riga rossa se un progetto è indietro da più di 24 ore e controlla anche il giro della sera quando GIRI_ATTIVI dice «MATTINA E SERA». Regole in __SECOND_BRAIN__ › PROTOCOLLO 1.5. Dal 4/12/2026 c'è anche il bottone «Parla con Claude» (in basso a destra, `#claude-go` in `index.html`): apre il progetto Claude «__SECOND BRAIN__» in una scheda nuova. Quindi `build_app.py` non va più usato così com'è: cancellerebbe questi cambi. Si cambia direttamente `index.html`.
- Dal 4/12/2026 dentro ogni cosa di PER_TE Giacomo può scrivere una domanda («Ti manca qualcosa? Fai una domanda su questa cosa», funzioni `askBlock` e `askThing` in `index.html`). L'app scrive le colonne S Domanda e T Domanda_il; chi risponde riscrive la riga con quello che mancava e compila U Domanda_risolta_il (PROTOCOLLO 1.6, «Come si scrive un task per Giacomo»). Finché la domanda è aperta, nell'elenco la cosa mostra «domanda in attesa».
- Per ricostruire l'app (fino al 2/12): `strumenti/build_app.py ID_CLIENT` prende `cortex_v2.html` (la pagina dell'artifact) e scrive `app/index.html`. `strumenti/test_app.py` la prova in locale con Google finto.
- Per pubblicare: caricare i file dell'app nella radice di questo spazio (ramo main). GitHub Pages pubblica da solo.
- Non mettere qui dati, chiavi segrete o file di Giacomo: questo spazio è pubblico.
