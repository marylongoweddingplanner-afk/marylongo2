/* Genera site/admin/config.yml (configurazione del pannello Sveltia CMS) dalla mappa dei campi lib/testi.js
   e dalle definizioni di Matrimoni e Guide qui sotto, che rispecchiano gli schemi Zod di lib/contenuti.js.
   Uso: node tools/genera-pannello.js — da rilanciare ogni volta che si aggiunge o cambia un campo. */
const fs = require("fs");
const path = require("path");
const yaml = require("js-yaml");
const { FILES, IMAGES_DIR, IMAGES_PUBLIC } = require("../lib/testi.js");
const { TIPI } = require("../lib/contenuti.js");

const REPO = "marylongoweddingplanner-afk/marylongo2";
const SITE_URL = "https://marylongo2.netlify.app"; // da cambiare in https://www.marylongoweddingplanner.it quando il dominio punta a Netlify

const MESI = ["Gennaio", "Febbraio", "Marzo", "Aprile", "Maggio", "Giugno", "Luglio", "Agosto", "Settembre", "Ottobre", "Novembre", "Dicembre"];
const TIPO_LABEL = { masseria: "Masseria", chiesa: "Chiesa", mare: "Mare e spiaggia", piazza: "Piazza di paese", giardino: "Giardino o villa", cava: "Cava", tensostruttura: "Tensostruttura", altro: "Altro" };
const GRUPPI = [
  { label: "Mary Longo, servizi e costi", value: "costi" },
  { label: "Destination wedding e coppie dall'estero", value: "estero" },
  { label: "Celebrazioni e aspetti legali", value: "legale" },
  { label: "Tempi e organizzazione", value: "tempi" },
];
const clean = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== null && v !== ""));

/* ---------- campi dei "Testi e dati" dalla mappa ---------- */
function field(f) {
  const base = { label: f.label, name: f.name, hint: f.hint };
  switch (f.type) {
    case "s": return clean({ ...base, widget: "string", i18n: f.same ? "duplicate" : true, required: !f.same });
    case "tx": return clean({ ...base, widget: "text", i18n: true, required: true });
    case "t2": return clean({ ...base, widget: "object", i18n: true, fields: [
      { label: "Prima riga", name: "prima", widget: "string", i18n: true },
      { label: "Seconda riga (in corsivo)", name: "seconda", widget: "string", i18n: true, required: false },
    ] });
    case "img": return clean({ ...base, widget: "image", i18n: "duplicate", required: false, hint: [f.hint, "Se la togli, il sito usa un'altra foto al suo posto."].filter(Boolean).join(" ") });
    case "num": return clean({ ...base, widget: "number", value_type: "int", min: 0, i18n: "duplicate", required: false });
    case "imglist": return clean({ ...base, widget: "list", i18n: "duplicate", min: f.fixed, max: f.fixed, allow_add: false, allow_remove: false, summary: "{{src}}",
      fields: [{ label: "Foto", name: "src", widget: "image" }] });
    case "list": return clean({ ...base, widget: "list", i18n: "duplicate", allow_add: false, allow_remove: false, collapsed: true, summary: "{{titolo}}",
      fields: f.item(1).map((sf) => (sf.type === "voci"
        ? clean({ label: sf.label, name: sf.name, widget: "text", i18n: true, hint: sf.hint })
        : field(sf))) });
    case "faq": return clean({ ...base, widget: "list", i18n: "duplicate", collapsed: true, summary: "{{domanda}}", label_singular: "domanda",
      fields: [
        { label: "Tema", name: "gruppo", widget: "select", options: GRUPPI, default: "costi", hint: "La domanda compare sotto questo titolo nella pagina FAQ." },
        { label: "Domanda", name: "domanda", widget: "string", i18n: true },
        { label: "Risposta", name: "risposta", widget: "text", i18n: true, required: false, hint: "La prima frase deve già rispondere (es. Sì, ... / Circa 1.200 €...): è quella che Google e le AI riprendono." },
      ] });
    case "recensioni": return clean({ ...base, widget: "list", i18n: "duplicate", collapsed: true, summary: "{{chi}}", label_singular: "recensione", min: 1, max: 6,
      fields: [
        { label: "Testo della recensione", name: "testo", widget: "text", i18n: true },
        { label: "Chi l'ha scritta", name: "chi", widget: "string", i18n: true, hint: "Nome e iniziale del cognome, e che evento era. Es. Nunzia P. · matrimonio nel Salento" },
      ] });
    default: throw new Error("tipo " + f.type);
  }
}

/* ---------- Matrimoni ---------- */
const matrimoni = {
  name: "matrimoni",
  label: "Matrimoni",
  label_singular: "Matrimonio",
  description: "I Real Wedding del portfolio. Ogni matrimonio ha la sua cartella con testo e foto: le foto caricate qui vengono ridotte e ottimizzate automaticamente.",
  folder: "content/matrimoni",
  path: "{{slug}}/index",
  extension: "md",
  format: "frontmatter",
  media_folder: "",
  public_folder: "",
  create: true,
  i18n: true,
  slug: "{{titolo}}",
  identifier_field: "titolo",
  summary: "{{titolo}}",
  sortable_fields: ["posizione", "anno", "titolo"],
  fields: [
    { label: "Titolo", name: "titolo", widget: "string", i18n: true, hint: "Breve ed evocativo, con il tipo di location o il luogo. Es. Nozze in masseria" },
    { label: "Numero nell'indirizzo", name: "numero", widget: "hidden", i18n: "duplicate", required: false },
    { label: "Descrizione", name: "descrizione", widget: "text", i18n: true, hint: "Due o tre frasi: chi erano gli sposi, dove, cosa hai creato. Compare sotto il titolo e su Google." },
    { label: "Luogo", name: "luogo", widget: "string", i18n: "duplicate", required: false, hint: "Facoltativo. Es. Lecce oppure Masseria nel Salento" },
    { label: "Tipo di location", name: "tipo", widget: "select", i18n: "duplicate", required: false, options: TIPI.map((v) => ({ label: TIPO_LABEL[v], value: v })) },
    { label: "Anno", name: "anno", widget: "number", value_type: "int", min: 2000, max: 2100, i18n: "duplicate", required: false },
    { label: "Mese", name: "mese", widget: "select", i18n: "duplicate", required: false, options: MESI.map((m, i) => ({ label: m, value: i + 1 })),
      hint: "Facoltativo. Con l'anno mette in ordine i matrimoni dal più recente, se non indichi una posizione." },
    { label: "Posizione nel portfolio", name: "posizione", widget: "number", value_type: "int", min: 1, max: 99, i18n: "duplicate", required: false,
      hint: "Facoltativa. 1 = primo (copertina grande in alto), 2 = secondo... Senza numero il matrimonio va dopo quelli numerati, dal più recente." },
    { label: "Novità (in evidenza in home)", name: "novita", widget: "boolean", default: false, i18n: "duplicate", required: false,
      hint: "Compare nella sezione Ultimi matrimoni della home e ha l'etichetta Novità nel portfolio. Meglio averne due." },
    { label: "Bozza (non pubblicato)", name: "bozza", widget: "boolean", default: false, i18n: "duplicate", required: false,
      hint: "Il matrimonio sparisce dal sito, dal portfolio e dalla sitemap finché non togli la spunta." },
    { label: "Copertina", name: "copertina", widget: "image", i18n: "duplicate", hint: "La foto più bella, orizzontale. Compare grande nel portfolio e in cima alla pagina." },
    { label: "Descrizione della copertina (per Google e accessibilità)", name: "copertinaAlt", widget: "string", i18n: true, required: false, hint: "Cosa si vede nella foto. Es. La navata sotto il pergolato di rose rosse" },
    { label: "Inquadratura della copertina", name: "inquadratura", widget: "number", value_type: "int", min: 0, max: 100, default: 50, i18n: "duplicate", required: false,
      hint: "Quale parte della foto tenere in vista quando viene ritagliata: 0 = la parte alta, 50 = il centro, 100 = la parte bassa." },
    { label: "Foto della galleria", name: "foto", widget: "list", i18n: "duplicate", label_singular: "foto", summary: "{{didascalia}}", collapsed: true,
      hint: "Trascina per cambiare l'ordine. Le foto caricate vengono ridotte e convertite in WebP in automatico.",
      fields: [
        { label: "Foto", name: "src", widget: "image" },
        { label: "Didascalia (per Google e accessibilità)", name: "didascalia", widget: "string", i18n: true, required: false, hint: "Poche parole su cosa si vede. Compare sulla foto e a schermo intero. Es. Lo scambio degli anelli" },
        { label: "Mostra nella home", name: "home", widget: "boolean", default: false, required: false, hint: "Per i matrimoni Novità: fino a quattro foto nella striscia sotto la descrizione in home." },
      ] },
    { label: "Crediti", name: "crediti", widget: "list", i18n: "duplicate", required: false, label_singular: "credito", summary: "{{ruolo}}: {{nome}}",
      hint: "Facoltativi. Compaiono sotto la descrizione. Es. Fotografia: Nome Cognome",
      fields: [
        { label: "Ruolo", name: "ruolo", widget: "string", i18n: true, hint: "Es. Fotografia, Fiori, Location" },
        { label: "Nome", name: "nome", widget: "string" },
      ] },
    { label: "Google (titolo e descrizione nei risultati di ricerca)", name: "seo", widget: "object", i18n: true, required: false, collapsed: true,
      hint: "Se lasci vuoto, il sito usa il titolo e la descrizione del matrimonio.",
      fields: [
        { label: "Titolo per Google (massimo 60 caratteri)", name: "titolo", widget: "string", i18n: true, required: false },
        { label: "Descrizione per Google (massimo 155 caratteri)", name: "descrizione", widget: "text", i18n: true, required: false },
      ] },
  ],
};

/* ---------- Guide ---------- */
const guide = {
  name: "guide",
  label: "Guide",
  label_singular: "Guida",
  description: "Le guide rispondono alle domande che le coppie fanno a Google e agli assistenti AI. Scrivi in modo diretto, con fatti e numeri.",
  folder: "content/guide",
  path: "{{slug}}/index",
  extension: "md",
  format: "frontmatter",
  media_folder: "",
  public_folder: "",
  create: true,
  i18n: true,
  slug: "{{titolo}}",
  identifier_field: "titolo",
  summary: "{{titolo}}",
  sortable_fields: ["posizione", "aggiornato", "titolo"],
  fields: [
    { label: "Titolo", name: "titolo", widget: "string", i18n: true, hint: "Meglio come una domanda o una risposta. Es. Quanto costa sposarsi in Puglia" },
    { label: "Indirizzo della pagina", name: "indirizzo", widget: "string", i18n: true, required: false,
      hint: "Parte finale dell'indirizzo, solo lettere minuscole e trattini. Es. quanto-costa-sposarsi-in-puglia. Non cambiarlo dopo la pubblicazione. Se lo lasci vuoto si crea dal nome della cartella." },
    { label: "Descrizione (per Google e per la scheda della guida)", name: "descrizione", widget: "text", i18n: true, hint: "Una frase di circa 150 caratteri." },
    { label: "In breve", name: "inBreve", widget: "text", i18n: true,
      hint: "La risposta in 3 o 4 frasi, nel riquadro rosa in cima. Per il grassetto scrivi le parole tra due asterischi, es. **maggio e settembre**." },
    { label: "Foto", name: "foto", widget: "image", i18n: "duplicate", required: false },
    { label: "Descrizione della foto", name: "fotoAlt", widget: "string", i18n: true, required: false },
    { label: "Matrimoni collegati", name: "matrimoni", widget: "relation", collection: "matrimoni", value_field: "{{slug}}", search_fields: ["titolo"], display_fields: ["titolo"],
      multiple: true, i18n: "duplicate", required: false, hint: "Compaiono in fondo alla guida come esempi. Meglio due." },
    { label: "Data di aggiornamento", name: "aggiornato", widget: "datetime", time_format: false, date_format: "DD/MM/YYYY", format: "YYYY-MM-DD", i18n: "duplicate", required: false,
      hint: "Aggiornala quando cambi qualcosa di importante: compare sotto il titolo." },
    { label: "Posizione nell'elenco", name: "posizione", widget: "number", value_type: "int", min: 1, max: 99, i18n: "duplicate", required: false, hint: "Facoltativa. 1 = prima. Le prime tre compaiono anche in home." },
    { label: "Bozza (non pubblicata)", name: "bozza", widget: "boolean", default: false, i18n: "duplicate", required: false },
    { label: "Testo", name: "testo", widget: "markdown", i18n: true,
      hint: "Usa i titoli (H2) per le domande. Per le tabelle e i link usa i pulsanti dell'editor." },
  ],
};

/* ---------- Testi e dati del sito ---------- */
const dati = {
  name: "dati",
  label: "Testi e dati del sito",
  description: "I testi di ogni pagina, i contatti, le FAQ e le recensioni. Dopo il salvataggio il sito si aggiorna in 1-2 minuti.",
  i18n: true,
  files: FILES.map((F) => clean({
    name: F.file,
    label: F.label,
    file: `content/dati/${F.file}.json`,
    description: F.description,
    i18n: true,
    fields: F.fields.map(field),
  })),
};

const config = {
  backend: {
    name: "github",
    repo: REPO,
    branch: "main",
    base_url: "https://api.netlify.com",
    commit_messages: {
      create: "Nuovo {{collection}}: {{slug}}",
      update: "Aggiornato {{collection}}: {{slug}}",
      delete: "Eliminato {{collection}}: {{slug}}",
      uploadMedia: "Caricata immagine {{path}}",
      deleteMedia: "Eliminata immagine {{path}}",
    },
  },
  output: { omit_empty_optional_fields: true },
  site_url: SITE_URL,
  display_url: SITE_URL,
  logo_url: "/assets/img/msn-300x300.png",
  media_folder: IMAGES_DIR,
  public_folder: IMAGES_PUBLIC,
  media_libraries: {
    default: {
      config: {
        max_file_size: 40000000,
        slugify_filename: true,
        transformations: { raster_image: { format: "webp", quality: 80, width: 2000, height: 2000 } },
      },
    },
  },
  i18n: { structure: "single_file", locales: ["it", "en", "fr", "es"], default_locale: "it" },
  collections: [matrimoni, guide, dati],
};

/* i campi da tradurre sono obbligatori solo in italiano: Mary può salvare anche senza traduzioni
   (dove una lingua è vuota il sito mostra il testo italiano, vedi lib/contenuti.js) */
const soloItaliano = (fields) => {
  for (const f of fields || []) {
    if (f.i18n === true && f.required !== false) f.required = ["it"];
    soloItaliano(f.fields);
  }
};
for (const c of config.collections) { soloItaliano(c.fields); for (const file of c.files || []) soloItaliano(file.fields); }

let out = yaml.safeDump(config, { lineWidth: -1, noRefs: true, quotingType: '"' });
const comment = (find, text) => { out = out.replace(find, text + "\n" + find); };
comment("backend:", `# Pannello contenuti del sito di Mary Longo Wedding Planner (Sveltia CMS, compatibile Decap).
# Ogni salvataggio crea un commit su GitHub e Netlify ripubblica il sito in 1-2 minuti.
# NON modificare a mano: il file è generato da tools/genera-pannello.js partendo da lib/testi.js
# (campi dei Testi e dati) e dalle definizioni di Matrimoni e Guide nello stesso script.
#
# accesso con GitHub tramite il provider OAuth di Netlify (base_url)`);
comment("output:", "# non scrivere nei file i campi facoltativi lasciati vuoti");
comment("media_folder:", "# immagini delle pagine (testate, fasce, Instagram...); le foto di matrimoni e guide stanno nella loro cartella");
comment("media_libraries:", `# le immagini caricate vengono ridotte (lato lungo max 2000 px) e convertite in WebP prima dell'invio,
# con nomi senza spazi né accenti (es. "Foto Sposi.JPG" diventa "foto-sposi.webp");
# poi il build crea da ognuna tre versioni WebP compresse (2048, 1400 e 900 px) e il sito sceglie quella adatta allo schermo`);
comment("i18n:", `# quattro lingue in un solo file per contenuto: Mary scrive in italiano e traduce con il pulsante di traduzione
# (serve una chiave Google Cloud Translation o Gemini nelle impostazioni del pannello)`);
comment("  - name: matrimoni", "  # ---------------------------------------------------------------- MATRIMONI (Real Wedding)");
comment("  - name: guide", "  # ---------------------------------------------------------------- GUIDE");
comment("  - name: dati", "  # ---------------------------------------------------------------- TESTI E DATI DEL SITO");

const dest = path.join(__dirname, "..", "site", "admin", "config.yml");
fs.mkdirSync(path.dirname(dest), { recursive: true });
fs.writeFileSync(dest, out);
console.log("scritto site/admin/config.yml (" + out.split("\n").length + " righe)");
