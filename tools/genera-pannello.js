/* Genera site/admin/config.yml (configurazione del pannello Sveltia CMS) dalla mappa dei campi lib/testi.js
   e dalle definizioni di Matrimoni e Guide qui sotto, che rispecchiano gli schemi Zod di lib/contenuti.js.
   Uso: node tools/genera-pannello.js — da rilanciare ogni volta che si aggiunge o cambia un campo. */
const fs = require("fs");
const path = require("path");
const yaml = require("js-yaml");
const { FILES, NASCOSTI, IMAGES_DIR, IMAGES_PUBLIC } = require("../lib/testi.js");

const REPO = "marylongoweddingplanner-afk/marylongo2";
const SITE_URL = "https://marylongo2.netlify.app"; // da cambiare in https://www.marylongoweddingplanner.it quando il dominio punta a Netlify

const GRUPPI = [
  { label: "Mary Longo, servizi e costi", value: "costi" },
  { label: "Destination wedding e coppie dall'estero", value: "estero" },
  { label: "Celebrazioni e aspetti legali", value: "legale" },
  { label: "Tempi e organizzazione", value: "tempi" },
];
const clean = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== null && v !== ""));

/* ---------- campi dei "Testi e dati" dalla mappa ---------- */
const strategia = (f) => (f.same || ["img", "num", "orari", "imglist"].includes(f.type) ? "duplicate" : true);
function field(f, nascosti = [], dentro = "") {
  if (nascosti.includes(dentro + f.name)) return { label: f.label, name: f.name, widget: "hidden", i18n: strategia(f) };
  const base = { label: f.label, name: f.name, hint: f.hint };
  switch (f.type) {
    case "s": return clean({ ...base, widget: "string", i18n: f.same ? "duplicate" : true, required: !f.same });
    case "tx": return clean({ ...base, widget: "text", i18n: true, required: true });
    case "orari": {
      const ora = (label, name, es) => ({ label, name, widget: "string", i18n: "duplicate", required: false, hint: "Esempio: " + es });
      return clean({ ...base, widget: "object", i18n: "duplicate", fields: [
        ora("Da lunedì a venerdì, apro alle", "apre", "9:00"),
        ora("Da lunedì a venerdì, chiudo alle", "chiude", "18:30"),
        { label: "Lavoro anche il sabato", name: "sabato", widget: "boolean", default: true, i18n: "duplicate", required: false, hint: "Spento: sul sito si legge «Sabato chiuso»." },
        ora("Sabato, apro alle", "sabatoApre", "9:00"),
        ora("Sabato, chiudo alle", "sabatoChiude", "13:30"),
      ] });
    }
    case "t2": return clean({ ...base, widget: "object", i18n: true, fields: [
      { label: "Prima riga", name: "prima", widget: "string", i18n: true },
      { label: "Seconda riga (in corsivo)", name: "seconda", widget: "string", i18n: true, required: false },
    ] });
    case "img": return clean({ ...base, widget: "image", i18n: "duplicate", required: false, });
    case "num": return clean({ ...base, widget: "number", value_type: "int", min: 0, i18n: "duplicate", required: false });
    case "imglist": return clean({ ...base, widget: "list", i18n: "duplicate", min: f.fixed, max: f.fixed, allow_add: false, allow_remove: false, collapsed: true, thumbnail: "src", summary: "Foto",
      fields: [{ label: "Foto", name: "src", widget: "image" }] });
    case "list": return clean({ ...base, widget: "list", i18n: "duplicate", allow_add: false, allow_remove: false, allow_reorder: false, collapsed: true, summary: "{{titolo}}",
      fields: f.item(1).map((sf) => (sf.type === "voci"
        ? clean({ label: sf.label, name: sf.name, widget: "text", i18n: true, hint: sf.hint })
        : field(sf, nascosti, f.name + "."))) });
    case "faq": return clean({ ...base, widget: "list", i18n: "duplicate", collapsed: true, summary: "{{domanda}}", label_singular: "domanda",
      fields: [
        { label: "Domanda", name: "domanda", widget: "string", i18n: true },
        { label: "Risposta", name: "risposta", widget: "text", i18n: true, required: false, hint: "Scrivila come la diresti a una sposa. Rispondi già nella prima frase." },
        { label: "Argomento", name: "gruppo", widget: "select", options: GRUPPI, default: "costi", hint: "La domanda compare sotto questo titolo." },
      ] });
    case "recensioni": return clean({ ...base, widget: "list", i18n: "duplicate", collapsed: true, summary: "{{chi}}", label_singular: "recensione", min: 1, max: 6, add_to_top: true,
      fields: [
        { label: "Chi l'ha scritta", name: "chi", widget: "string", i18n: true, hint: "Nome, iniziale del cognome e che evento era. Esempio: Nunzia P. · matrimonio nel Salento" },
        { label: "Cosa ha scritto", name: "testo", widget: "text", i18n: true, hint: "Copia la recensione così com'è, senza cambiarla." },
      ] });
    default: throw new Error("tipo " + f.type);
  }
}

/* ---------- Matrimoni: quattro cose da compilare, il resto lo fa il sito ---------- */
const matrimoni = {
  name: "matrimoni",
  label: "Matrimoni",
  label_singular: "matrimonio",
  icon: "favorite",
  description: "Premi «Nuovo» per aggiungerne uno.",
  folder: "content/matrimoni",
  path: "{{slug}}/index",
  extension: "md",
  format: "frontmatter",
  media_folder: "",
  public_folder: "",
  create: true,
  delete: true,
  duplicate: false,
  reorder: { key: "posizione" },
  thumbnail: "copertina",
  i18n: true,
  slug: "{{titolo}}",
  identifier_field: "titolo",
  summary: "{{titolo}}",
  sortable_fields: { fields: ["posizione", "titolo"], default: { field: "posizione", direction: "ascending" } },
  fields: [
    { label: "1. Nome del matrimonio", name: "titolo", widget: "string", i18n: true, hint: "Breve. Esempio: Nozze in masseria" },
    { label: "2. Racconta il matrimonio in 2 o 3 frasi", name: "descrizione", widget: "text", i18n: true, hint: "Chi erano gli sposi, dove, cosa hai preparato per loro." },
    { label: "3. Tutte le foto", name: "foto", widget: "image", multiple: true, min: 1, i18n: "duplicate",
      hint: "Premi «Sfoglia», poi «Carica»: puoi sceglierne tante insieme. Vanno bene anche quelle del telefono." },
    { label: "4. La foto più bella", name: "copertina", widget: "image", i18n: "duplicate", hint: "Premi «Sfoglia» e scegline una di quelle caricate, meglio se orizzontale. È quella grande in cima alla pagina." },
    { label: "Nascondi dal sito", name: "bozza", widget: "boolean", default: false, i18n: "duplicate", required: false,
      hint: "Acceso: il matrimonio resta salvato qui, ma sul sito non si vede." },
    // campi tecnici: non si vedono, ma i valori già salvati restano
    { label: "Indirizzo storico", name: "numero", widget: "hidden", i18n: "duplicate" },
    { label: "Inquadratura della copertina", name: "inquadratura", widget: "hidden", i18n: "duplicate" },
  ],
};

/* ---------- Guide ---------- */
const guide = {
  name: "guide",
  label: "Guide per gli sposi",
  label_singular: "guida",
  icon: "menu_book",
  description: "Gli articoli con i consigli.",
  folder: "content/guide",
  path: "{{slug}}/index",
  extension: "md",
  format: "frontmatter",
  media_folder: "",
  public_folder: "",
  create: true,
  delete: true,
  duplicate: false,
  reorder: { key: "posizione" },
  thumbnail: "foto",
  i18n: true,
  slug: "{{titolo}}",
  identifier_field: "titolo",
  summary: "{{titolo}}",
  sortable_fields: { fields: ["posizione", "titolo"], default: { field: "posizione", direction: "ascending" } },
  fields: [
    { label: "1. Titolo", name: "titolo", widget: "string", i18n: true, hint: "Esempio: Quanto costa sposarsi in Puglia" },
    { label: "2. Di cosa parla, in una frase", name: "descrizione", widget: "text", i18n: true, hint: "È la frase che si legge anche su Google." },
    { label: "3. La risposta in breve", name: "inBreve", widget: "text", i18n: true, hint: "Tre o quattro frasi: compaiono nel riquadro rosa in cima. Le parole tra due asterischi, come `**maggio**`, diventano in grassetto." },
    { label: "4. Il testo della guida", name: "testo", widget: "markdown", i18n: true, modes: ["rich_text"],
      buttons: ["bold", "italic", "link", "heading-two", "heading-three", "bulleted-list", "numbered-list", "quote"], editor_components: [] },
    { label: "5. Foto", name: "foto", widget: "image", i18n: "duplicate", required: false },
    { label: "Data di oggi", name: "aggiornato", widget: "datetime", time_format: false, date_format: "DD/MM/YYYY", format: "YYYY-MM-DD", default: "{{now}}", i18n: "duplicate", required: false,
      hint: "Quando cambi la guida metti la data di oggi: si vede sotto il titolo." },
    { label: "Nascondi dal sito", name: "bozza", widget: "boolean", default: false, i18n: "duplicate", required: false,
      hint: "Acceso: la guida resta salvata qui, ma sul sito non si vede." },
    { label: "Indirizzo della pagina", name: "indirizzo", widget: "hidden", i18n: true },
    { label: "Descrizione della foto", name: "fotoAlt", widget: "hidden", i18n: true },
    { label: "Matrimoni collegati", name: "matrimoni", widget: "hidden", i18n: "duplicate" },
  ],
};

/* ---------- le altre voci: ognuna è uno o più file di lib/testi.js ---------- */
const voce = (name, label, icon, description, files) => ({
  name, label, icon, description, i18n: true,
  files: files.map((id) => {
    const F = FILES.find((x) => x.file === id);
    return clean({
      name: F.file,
      label: F.label,
      file: `content/dati/${F.file}.json`,
      i18n: true,
      fields: F.fields.map((f) => field(f, NASCOSTI[id] || [])),
    });
  }),
});

/* le voci fatte di una scheda sola si aprono direttamente, senza passare da un elenco con una riga */
const scheda = (file, label, icon) => ({ ...voce("", "", icon, "", [file]).files[0], label, icon });

const config = {
  app_title: "Il sito di Mary Longo",
  logo: { src: "/assets/img/msn-300x300.png", show_in_header: true },
  backend: {
    name: "github",
    repo: REPO,
    branch: "main",
    base_url: "https://api.netlify.com",
    auth_methods: ["oauth"],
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
  editor: { preview: false, second_pane: false },
  slug: { encoding: "ascii", clean_accents: true },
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
    stock_assets: false, // solo foto vere di Mary, niente archivi da internet
  },
  i18n: { structure: "single_file", locales: ["it", "en", "fr", "es"], default_locale: "it" },
  collections: [
    matrimoni,
    guide,
    voce("pagine", "Pagine del sito", "edit_note", "Premi sulla pagina che vuoi cambiare.", ["home", "chi-sono", "wedding", "eventi", "portfolio", "contatti", "guide-pagina"]),
  ],
  singletons: [
    scheda("recensioni", "Recensioni", "star"),
    scheda("faq", "Domande frequenti", "help"),
    scheda("attivita", "Telefono e orari", "call"),
  ],
};

/* i campi da tradurre sono obbligatori solo in italiano: Mary può salvare anche senza traduzioni
   (dove una lingua è vuota il sito mostra il testo italiano, vedi lib/contenuti.js) */
const soloItaliano = (fields) => {
  for (const f of fields || []) {
    if (f.widget !== "hidden" && f.i18n === true && f.required !== false) f.required = ["it"];
    soloItaliano(f.fields);
  }
};
/* la finestra delle foto mostra una cosa sola: matrimoni e guide le foto della scheda, le pagine le foto del sito */
const sceltaFoto = (fields, cartella) => {
  for (const f of fields || []) {
    if (f.widget === "image") { f.choose_url = false; f.media_libraries = { default: { config: { folders: [cartella] } } }; }
    sceltaFoto(f.fields, cartella);
  }
};
for (const c of config.collections) {
  soloItaliano(c.fields); sceltaFoto(c.fields, "entry");
  for (const file of c.files || []) { soloItaliano(file.fields); sceltaFoto(file.fields, "global"); }
}
for (const file of config.singletons) { soloItaliano(file.fields); sceltaFoto(file.fields, "global"); }

let out = yaml.safeDump(config, { lineWidth: -1, noRefs: true, quotingType: '"' });
const comment = (find, text) => { out = out.replace(find, text + "\n" + find); };
comment("backend:", `# Pannello contenuti del sito di Mary Longo Wedding Planner (Sveltia CMS 5).
# Pensato per chi usa poco il computer: poche voci, parole semplici, una sola colonna, campi tecnici nascosti.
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
comment("i18n:", `# quattro lingue in un solo file per contenuto. Mary vede e scrive solo l'italiano (le altre lingue sono nascoste
# in site/admin/index.html); le traduzioni le aggiorniamo noi: node tools/da-tradurre.js`);
comment("  - name: matrimoni", "  # ---------------------------------------------------------------- MATRIMONI (Real Wedding)");
comment("  - name: guide", "  # ---------------------------------------------------------------- GUIDE");

const dest = path.join(__dirname, "..", "site", "admin", "config.yml");
fs.mkdirSync(path.dirname(dest), { recursive: true });
fs.writeFileSync(dest, out);
console.log("scritto site/admin/config.yml (" + out.split("\n").length + " righe)");
