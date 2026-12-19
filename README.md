# Cortex, app

App personale di Giacomo: https://tamtamtam91.github.io/cortex/

Qui c'è solo il codice. I dati stanno nel Google di Giacomo (foglio CORTEX_DB e cartelle CORTEX su Drive) e l'app li apre solo dopo l'accesso con il suo account.

## Per gli assistenti

- L'app è la Cortex di claude.ai (artifact JvsPwhdJnPE91CmSeCdchA) con un solo cambio: al posto dei collegamenti di claude.ai usa l'accesso con Google e le API di Fogli e Drive (`strumenti/google_layer.js`).
- Accesso con Google: progetto Google Cloud «Cortex App» (cortex-app-516607), client web «Cortex», in modalità di prova con un solo utente di prova, giac.mande91@gmail.com. Origine autorizzata https://tamtamtam91.github.io, indirizzo di ritorno https://tamtamtam91.github.io/cortex/.
- Dal 3/12/2026 l'app ha cambi suoi, che la Cortex di claude.ai non ha (quella resta ferma): rilegge il foglio da sola quando torni nell'app dopo più di 5 minuti; su ogni progetto dice «in pari» oppure da quando le cose di Giacomo sono indietro (data di TASKS.md contro PUNTO › TASKS_letto_il, al minuto, più le righe senza Allineato_il); in «Oggi» mostra una riga rossa se un progetto è indietro da più di 24 ore e controlla anche il giro della sera quando GIRI_ATTIVI dice «MATTINA E SERA». Regole in __SECOND_BRAIN__ › PROTOCOLLO 1.5. Dal 4/12/2026 c'è anche il bottone «Parla con Claude» (in basso a destra, `#claude-go` in `index.html`): apre il progetto Claude «__SECOND BRAIN__» in una scheda nuova. Quindi `build_app.py` non va più usato così com'è: cancellerebbe questi cambi. Si cambia direttamente `index.html`.
- Dal 4/12/2026 dentro ogni cosa di PER_TE Giacomo può scrivere una domanda («Ti manca qualcosa? Fai una domanda su questa cosa», funzioni `askBlock` e `askThing` in `index.html`). L'app scrive le colonne S Domanda e T Domanda_il; chi risponde riscrive la riga con quello che mancava e compila U Domanda_risolta_il (PROTOCOLLO 1.6, «Come si scrive un task per Giacomo»). Finché la domanda è aperta, nell'elenco la cosa mostra «domanda in attesa».
- Dal 4/12/2026 sera ogni progetto ha tre sottopagine (DEC-20261204-1604-CL): «Cosa fare» (`#p-ID`, si apre per prima: in cima il prossimo passo completo, poi la fila delle altre cose), «Piano» (`#p-ID/piano`: dove siamo, linea del tempo delle fasi, prossime date, avanzamento) e «Link e note» (`#p-ID/link`: link fissati, tutti i link, la pagina di Giacomo). Dal computer sono un sottomenu sotto il progetto nella barra a sinistra, dal telefono tre schede in alto. La pagina «Progetti» mostra per ogni progetto il prossimo passo. Funzioni `projHead`, `vCosa`, `vPiano`, `gantt`, `vLink`, `block` in `index.html`.
- Schede del foglio usate da queste pagine: DATE (righe FASE con inizio e fine di una fase di PUNTO › Tappe, righe DATA con una scadenza o un periodo; Chi = TU o ASSISTENTI; Riga_PER_TE collega la data a una cosa di Giacomo; solo date vere), BLOCCHI (la pagina di Giacomo: testo, titolo, elenco, nota, link, file, immagine, grafico o tabella da un foglio Google, separatore; si archivia, non si cancella) e la colonna LINK › Fissato (SI = in alto). L'app scrive solo in LINK (Fissato, Attuale = NO, link nuovi di Giacomo) e in BLOCCHI.
- Dal 4/12/2026 notte c'è la quarta sottopagina «Materiali» (`#p-ID/materiali`, passo 1 approvato da Giacomo il 4/12, DEC-20261204-2052-CL). Sta in un file suo, `materiali.js`: l'app gli passa solo `window.CX` e, se il file si rompe, il resto di Cortex funziona. Pagine: scaffale per stato con i filtri Tutti, Instagram, Landing, Annunci (`#p-ID/materiali`), revisione dal telefono uno alla volta (`/rivedi`, nota toccando un punto o al secondo del video, «Approvo», «Da cambiare», «Decidi tu»), note lette dal reMarkable con «Correggi» e «Confermo» (`/note`), scheda del materiale con le versioni e «Riapri» (`/m/ID`). Dentro la cosa di PER_TE con Origine MATERIALI compaiono la lista da guardare e i bottoni «Ho finito sul reMarkable» e «Rivedo dal telefono»; quando non resta niente da rivedere l'app la chiude da sola con il riassunto in Note. Schede del foglio: MATERIALI, VERSIONI, NOTE (regole nel piano tecnico in __SECOND_BRAIN__ › 02_PIANO). Il PDF per il reMarkable si fa con `strumenti/materiali_pdf.py`.
- Passo 2 (4/12/2026, DEC-20261204-2301-CL): in Materiali ci sono tre schede, Scaffale, Calendario (`/calendario`, settimane da lunedì, «giorno pieno» oltre due uscite, «Approvati senza data») e Regole (`/regole`, Approvo/No sulle proposte). Colonne nuove: MATERIALI Q `Uscita` (`AAAA-MM-GG HH:MM`) e R `Campagna`; VERSIONI O `Testo_post` (testo con gli hashtag, mostrato per Instagram, Facebook e Annunci), P `Controllo` (la riga del Controllore), Q `Controllato_il`; scheda REGOLE_MATERIALI (Stato `Proposta`/`Approvata`/`Tolta`). Stati nuovi in uso: «In programma» (lo mette chi guida il progetto quando c'è la data) e «Pubblicato» (lo mette Giacomo con «L'ho pubblicato»). Nessun assistente pubblica.
- Per ricostruire l'app (fino al 2/12): `strumenti/build_app.py ID_CLIENT` prende `cortex_v2.html` (la pagina dell'artifact) e scrive `app/index.html`. `strumenti/test_app.py` la prova in locale con Google finto.
- Per pubblicare: caricare i file dell'app nella radice di questo spazio (ramo main). GitHub Pages pubblica da solo.
- Non mettere qui dati, chiavi segrete o file di Giacomo: questo spazio è pubblico.

## Revisione

Da Oggi → Apri Revisione (o dallo stesso progetto) si apre il catalogo privato.
Il catalogo usa REVISIONI_INDICE (Progetto, Titolo, Indice_Drive, Edizione,
Cartella_audio) nel foglio privato. Ogni riga punta a un catalogo JSON immutabile
su Drive. Per consegnare una nuova edizione: caricare il file nel progetto
privato, conservare gli ID delle versioni e delle tavole precedenti, poi
aggiornare Edizione e Indice_Drive insieme. Il valore «ultimo registrato»
non è una decisione, non cambia le approvazioni in Materiali e non pubblica
contenuti. Se una fonte è assente, lasciare il formato non disponibile.

Schema JSON: schema=1, project, name, release, items[]. Ogni item ha id,
kind (landing/post/reel/other), title, latest e versions[] con id, label,
date e source. Landing: sizes per larghezza, con anteprime JPEG data URL.
Post: pieces con id, label, image. Reel: video come ID di Drive privato,
poster facoltativo. Nota: un'alternativa non è un'approvazione.

REVISIONI_NOTE riceve solo le note sincronizzate; colonne:
ID, Progetto, Materiale, Titolo, Tipo, Edizione, Versione, Confronto, Tavola,
Dimensione, Secondo, Creato_il, Testo, Audio_Drive, Formato, Stato. Gli
assistenti leggono le righe NUOVA e aprono il vocale privato se presente,
rispettando il riferimento visivo; non fanno una nuova pubblicazione per
un commento. I vocali vengono caricati nella cartella privata del progetto
solo su azione locale del proprietario, con ID riservato per i tentativi
successivi. Prima di andare offline: salvare il catalogo esplicitamente;
salvare singolarmente i video da rivedere. Gli archivi e le note in coda
stanno in IndexedDB del browser su quel dispositivo; servono pagina aperta,
rete e accesso Google per sincronizzare. Non salvare i progetti su
dispositivi condivisi. Il tasto di rimozione dell'archivio non cancella le
note in attesa.

BALÆN · R7 (19/12/2026): la colonna `Blocker_R7` di REVISIONI_INDICE (riga NH)
contiene l'ID Drive dell'indice R7 (schema=1, release BALAEN-R7-20261219, base
BALAEN-C1-R4-PRIVATA, preview, landing[L01…L10].sizes, posts, reels). `revisione.js`
lo monta dopo Inquadratura come versione separata `r7-blocker` («R7 · Blocker a
vista») su landing, post e reel; le versioni e le note precedenti restano. Con la
colonna vuota l'app resta alla R6.7. Le immagini mancanti sono riquadri «BLOCCANTE»
dentro tavole, fogli e anteprima: non sono un errore dell'app.
