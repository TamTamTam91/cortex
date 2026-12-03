# Cortex, app

App personale di Giacomo: https://tamtamtam91.github.io/cortex/

Qui c'è solo il codice. I dati stanno nel Google di Giacomo (foglio CORTEX_DB e cartelle CORTEX su Drive) e l'app li apre solo dopo l'accesso con il suo account.

## Per gli assistenti

- L'app è la Cortex di claude.ai (artifact JvsPwhdJnPE91CmSeCdchA) con un solo cambio: al posto dei collegamenti di claude.ai usa l'accesso con Google e le API di Fogli e Drive (`strumenti/google_layer.js`).
- Accesso con Google: progetto Google Cloud «Cortex App» (cortex-app-516607), client web «Cortex», in modalità di prova con un solo utente di prova, giac.mande91@gmail.com. Origine autorizzata https://tamtamtam91.github.io, indirizzo di ritorno https://tamtamtam91.github.io/cortex/.
- Per ricostruire l'app: `strumenti/build_app.py ID_CLIENT` prende `cortex_v2.html` (la pagina dell'artifact) e scrive `app/index.html`. `strumenti/test_app.py` la prova in locale con Google finto.
- Per pubblicare: caricare i file dell'app nella radice di questo spazio (ramo main). GitHub Pages pubblica da solo.
- Non mettere qui dati, chiavi segrete o file di Giacomo: questo spazio è pubblico.
