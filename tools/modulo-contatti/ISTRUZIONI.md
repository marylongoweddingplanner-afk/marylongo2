# Modulo contatti → Google Fogli + email

Ogni richiesta inviata dal modulo del sito:
- finisce in una riga del foglio **Contatti**;
- arriva per email a **marylongoweddingplanner@gmail.com**. Rispondendo alla mail si scrive direttamente alla coppia, e ci sono già i pulsanti Chiama e WhatsApp.

Gli invii dei robot vengono scartati senza email e annotati nel foglio **Spam** con il motivo. I casi dubbi finiscono in **Spam**, ma Mary riceve comunque una email con oggetto "Da controllare".

## Installazione (10 minuti, una volta sola)

1. Apri il foglio Google che riceverà i contatti (anche vuoto).
2. **Estensioni → Apps Script**. Cancella il codice di esempio e incolla tutto `Codice.gs`. Salva (icona dischetto).
3. In alto scegli la funzione **prova** e premi **Esegui**.
   - Google chiede l'autorizzazione: Rivedi autorizzazioni → scegli l'account → Avanzate → Vai al progetto → Consenti.
   - Nel foglio compare la scheda "Contatti" con una riga di prova e arriva una email di prova a Mary. Poi puoi cancellare la riga.
4. **Implementa → Nuova implementazione** → tipo **App web**:
   - Esegui come: **Me**
   - Chi ha accesso: **Chiunque** (serve perché il sito possa inviare; i dati restano visibili solo a te)
5. Premi **Implementa** e copia l'**URL dell'app web** (finisce con `/exec`).
6. Incolla l'URL in `build.js`, nella riga `const MODULO_URL = "";`, poi pubblica il sito.
   Finché la riga è vuota il modulo continua a usare Netlify Forms.

**Se cambi il codice dello script**: Implementa → Gestisci implementazioni → matita → Versione: **Nuova versione** → Implementa. L'URL resta lo stesso.

## Telefono e "+39"

Il numero si può scrivere in qualsiasi forma: +39 333 1234567, 0039…, 333-1234567, con spazi o parentesi. Il modulo non dà mai errore sul telefono.

Nel foglio il numero viene salvato come **testo**: niente più `#ERROR!`, che compariva perché Fogli leggeva il "+" come l'inizio di una formula.

La colonna **WhatsApp** contiene il numero già in formato internazionale (es. +393331234567).

## Antispam (invisibile, senza captcha)

| Controllo | Cosa ferma |
| --- | --- |
| Campo trappola nascosto | robot che riempiono tutti i campi |
| Gettone creato dalla pagina | invii automatici fatti senza aprire il sito |
| Tempo minimo di 3 secondi | robot che compilano all'istante |
| Stessa email: un invio al minuto · massimo 30 richieste l'ora | raffiche di invii |
| Più di 2 link nel messaggio, o link nel nome | spam pubblicitario |

Al robot il sito risponde comunque "inviato", così non capisce di essere stato bloccato. Compilazione troppo rapida, molti link e stessa email entro un minuto sono casi dubbi: Mary riceve una email "Da controllare" e la richiesta è nel foglio Spam con il motivo.

I valori si cambiano in `CONFIG`, all'inizio dello script.

## Limiti

- Google invia fino a **100 email al giorno** con un account Gmail gratuito: più che sufficienti.
- Le email partono dall'account Google che ha installato lo script, con il nome "Sito Mary Longo Wedding Planner".
