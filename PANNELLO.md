# Pannello contenuti (/admin): riepilogo tecnico

Il sito non è Astro: è un generatore statico su misura (`build.js`), eseguito da Netlify a ogni push.
Il pannello **Sveltia CMS 5.9.0** (versione fissa in `site/admin/index.html`) scrive i contenuti in `content/`;
`build.js` li legge tramite `lib/contenuti.js`, li controlla con Zod e genera pagine e immagini.

## Vista semplice

Il pannello è pensato per chi usa poco il computer: poche voci, parole comuni, una sola colonna, solo l'italiano.

- `site/admin/index.html` nasconde con il CSS lingue, pannelli laterali, ricerca, selezioni multiple e comandi tecnici.
  **Per vedere tutto (traduzioni comprese) aprire `/admin/?completo`.** Le regole si appoggiano alle scritte italiane di Sveltia:
  se cambiano con una versione nuova, i comandi tornano solo visibili. Dopo un aggiornamento di versione va ricontrollato.
- «Come si fa» è `site/admin/guida.html`: se cambia il nome di una voce o di un campo, va cambiato anche lì.
- Un matrimonio o una guida nuovi vanno in cima all'elenco (`preSave` in `index.html`: posizione negativa); con «Riordina» diventa 1, 2, 3...
- I primi due matrimoni dell'elenco sono quelli mostrati in home e segnati come novità.

## Dove stanno i contenuti

| Voce del pannello | File | Note |
| --- | --- | --- |
| Matrimoni | `content/matrimoni/<cartella>/index.md` + foto accanto | `numero` (nascosto) tiene gli indirizzi storici `/real-wedding-1…8`; i nuovi usano il nome della cartella. |
| (fuori dal pannello) | `content/matrimoni/<cartella>/didascalie.json` | Didascalie delle foto nelle quattro lingue e foto della striscia in home. Facoltativo: senza, il sito usa il nome del matrimonio. |
| Guide per gli sposi | `content/guide/<cartella>/index.md` + foto accanto | Testo in Markdown; indirizzo per lingua: `/guida/…`, `/en/guides/…`, `/fr/guides/…`, `/es/guia/…`. |
| Pagine del sito | `content/dati/`: home, chi-sono, wedding, eventi, portfolio, contatti, guide-pagina | |
| Recensioni, Domande frequenti, Telefono e orari | `content/dati/`: recensioni, faq, attivita | Schede singole (`singletons`), si aprono con un clic. |
| (fuori dal pannello) | `content/dati/seo.json` | Titoli e descrizioni per Google. |
| Immagini delle pagine | `content/immagini/` | `media_folder` globale (testate, fasce, Instagram, social). |

Il telefono si scrive una volta sola: link di chiamata e WhatsApp li calcola `build.js`. Per gli orari si scrivono solo le ore:
frasi nelle quattro lingue e dati per Google li compone `orariSito()` in `lib/contenuti.js`.

Tutti i file hanno le quattro lingue come chiavi principali (`it`, `en`, `fr`, `es`): struttura i18n `single_file`.
Foto, ordine e liste sono `i18n: duplicate`: uguali in tutte le lingue, con i testi traducibili.

## Traduzioni

Mary scrive solo in italiano. Un testo nuovo senza traduzione esce in italiano anche nelle altre lingue;
un testo **cambiato** lascia invece la traduzione vecchia, quindi va aggiornata.

1. `node tools/da-tradurre.js` elenca i testi nuovi o cambiati.
2. Si scrivono le traduzioni nei file (o da `/admin/?completo`).
3. `node tools/da-tradurre.js fatto` li segna come tradotti (`content/tradotti.json`).

## Come sono collegati

- `lib/testi.js`: mappa unica dei campi di `content/dati` (nome, etichetta, suggerimento, chiave del dizionario del sito). Da qui:
  - `lib/contenuti.js` costruisce gli schemi Zod e copia i testi nel dizionario delle traduzioni;
  - `NASCOSTI`, nello stesso file, elenca i campi che restano salvati ma non si vedono nel pannello;
  - `tools/genera-pannello.js` genera `site/admin/config.yml`. **Non modificare config.yml a mano**: cambia la mappa (o Matrimoni/Guide nello script) e rilancia `node tools/genera-pannello.js`.
- `site/assets/js/i18n.js`: menu, pulsanti e scritte fisse, più i testi di riserva usati se un campo del pannello è vuoto.
- `lib/media.js`: dalle foto in `content/` crea tre WebP compressi in `site/assets/img/gen/`: grande (max 2048 px, q78), `-md` (1400 px, q74) e `-sm` (900 px, q72). Nessun ingrandimento. Cache in `node_modules/.cache/ml-img` (Netlify la conserva tra i deploy).
  - Le `<img>` grandi ricevono uno `srcset` automatico (sm/md/grande); gli sfondi usano `--bg` (computer) e `--bg-m` (telefono).
  - Gli sfondi sotto la prima schermata hanno la classe `lazybg`: si scaricano solo quando ci si avvicina (`main.js`).
  - Il pannello converte già in WebP (q80, max 2000 px) ogni foto prima di caricarla.

## Regole di robustezza (verificate)

- Campi facoltativi `''`/`null` → `undefined`, liste vuote → `[]`, sì/no vuoti → `false`.
- Testo mancante → testo di riserva o vuoto, con avviso nel log del build; mai errore.
- Immagine mancante → un'altra foto del sito; foto di galleria mancante → saltata.
- File JSON illeggibile → testi di riserva; recensioni assenti → sezione nascosta.
- Matrimonio o guida in bozza → spariscono da pagine, sitemap e portfolio.
- Prova eseguita su una copia con tutti i campi svuotati, un JSON rotto, foto mancanti e nomi con spazi: build completo.

## Pagine generate

Le pagine (`site/*.html`, `site/en|fr|es|guida/`), `sitemap.xml`, `robots.txt`, `llms.txt` e `site/assets/img/gen/`
**non sono nel repo** (`.gitignore`): Netlify le rigenera a ogni pubblicazione, così i commit del pannello non vanno mai in conflitto.
In locale: `node build.js`, poi `node serve.js` (http://localhost:4321).

## Accesso (OAuth)

- Backend `github`, repo `marylongoweddingplanner-afk/marylongo2`, branch `main`, `base_url: https://api.netlify.com`.
- GitHub OAuth App: Homepage URL `https://marylongo2.netlify.app`, callback `https://api.netlify.com/auth/done`.
- Netlify: Project configuration → Access & security → OAuth → Install provider → GitHub (Client ID e Secret dell'OAuth App).
- Repo **pubblico** (sul piano Free di Netlify i commit di collaboratori su repo privato bloccano il deploy).
- Mary entra con il suo account GitHub, aggiunto come collaboratrice con permesso di scrittura.

## Lasciati fuori dal pannello, e perché

- Menu, pulsanti, banner cookie, messaggi del modulo: etichette tecniche, se cambiate male rompono la navigazione.
- Privacy e cookie policy: testi legali, si cambiano solo con chi li ha redatti.
- Mappa, video YouTube e codice interno del prompt standard: non servono a una wedding planner.
- Design, colori, animazioni: il pannello cambia i contenuti, non l'aspetto.

## Regole dopo la consegna

- Anche Mary fa commit: **prima di ogni push `git fetch` e `git pull --rebase`**.
- Mai `git checkout -- file` su file con modifiche non salvate.
- Mai push senza l'ok del responsabile del progetto.
