/* Legge i contenuti modificabili dal pannello (content/) e li prepara per il build.
   Regola fissa: un campo facoltativo svuotato dal cliente non deve mai bloccare la pubblicazione.
   Negli schemi Zod '' e null diventano undefined, le liste vuote [] e i sì/no vuoti false;
   un testo mancante resta quello predefinito del sito, un'immagine mancante viene sostituita. */
const fs = require("fs");
const path = require("path");
const { z } = require("zod");
const matter = require("gray-matter");
const { marked } = require("marked");
const { FILES, IMAGES_DIR, IMAGES_PUBLIC } = require("./testi.js");

const ROOT = path.join(__dirname, "..");
const LANGS = ["it", "en", "fr", "es"];
const GUIDE_FOLDER = { it: "guida", en: "guides", fr: "guides", es: "guia" };
const slugify = (s) => String(s).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
const WARN = [];
const warn = (m) => WARN.push(m);

/* ---------- tipi Zod tolleranti ---------- */
const isEmpty = (v) => v === "" || v === null;
const optStr = z.preprocess((v) => (isEmpty(v) ? undefined : typeof v === "number" ? String(v) : v), z.string().optional());
const optNum = z.preprocess((v) => (isEmpty(v) || v === undefined ? undefined : Number(v)), z.number().finite().optional().catch(undefined));
const bool = z.preprocess((v) => (v === undefined || isEmpty(v) ? false : v), z.boolean().catch(false));
const list = (item) => z.preprocess((v) => (v == null || v === "" ? [] : v), z.array(item).catch([]));
const optDate = z.preprocess((v) => (isEmpty(v) || v === undefined ? undefined : v instanceof Date ? v.toISOString().slice(0, 10) : String(v).slice(0, 10)), z.string().optional());
/* testo con una voce per riga → elenco di righe non vuote */
const lines = z.preprocess((v) => (Array.isArray(v) ? v : String(v ?? "").split(/\r?\n/)).map((x) => String(x ?? "").trim()).filter(Boolean), z.array(z.string()));
const obj = (shape) => z.preprocess((v) => (v == null || v === "" ? {} : v), z.object(shape).passthrough());

/* ---------- immagini: registro unico (ogni file viene preparato una volta sola) ---------- */
const REG = new Map(); // percorso del file → { src, name, obj }
let FALLBACK = null;
function imageAt(src, name) {
  if (!fs.existsSync(src)) return null;
  name = name.split("/").map((p) => slugify(p) || "foto").join("/");
  if (!REG.has(src)) REG.set(src, { src, name, obj: {} });
  const o = REG.get(src).obj;
  if (!FALLBACK) FALLBACK = o;
  return o;
}
/* immagine del sito ("/immagini/foto.webp"); se manca usa un'altra foto del sito, così la pagina resta in piedi */
const siteImgs = [];
function siteImage(value, where) {
  let o = null;
  if (value) {
    const file = String(value).replace(new RegExp("^" + IMAGES_PUBLIC + "/"), "");
    o = imageAt(path.join(ROOT, IMAGES_DIR, file), "sito/" + file.replace(/\.[a-z0-9]+$/i, ""));
    if (!o) warn(`Immagine non trovata (${where}): ${value}`);
  }
  if (o) return o;
  const ph = {}; // segnaposto, riempito dopo con FALLBACK
  siteImgs.push(ph);
  return ph;
}

/* ---------- schema Zod di un file "Testi e dati" generato dalla mappa lib/testi.js ---------- */
function fieldSchema(f) {
  switch (f.type) {
    case "s": case "tx": case "img": return optStr;
    case "num": return optNum;
    case "orari": return obj({ apre: optStr, chiude: optStr, sabato: z.preprocess((v) => (v === undefined || isEmpty(v) ? true : v), z.boolean().catch(true)), sabatoApre: optStr, sabatoChiude: optStr });
    case "t2": return obj({ prima: optStr, seconda: optStr });
    case "imglist": return list(obj({ src: optStr }));
    case "list": {
      const shape = {};
      for (const sf of f.item(1)) shape[sf.name] = sf.type === "voci" ? lines : optStr;
      return list(obj(shape));
    }
    case "faq": return list(obj({ gruppo: optStr, domanda: optStr, risposta: optStr }));
    case "recensioni": return list(obj({ testo: optStr, chi: optStr }));
    default: throw new Error("Tipo di campo sconosciuto: " + f.type);
  }
}
const fileSchema = (F) => obj(Object.fromEntries(F.fields.map((f) => [f.name, fieldSchema(f)])));

/* ---------- orari: Mary scrive solo le ore, il sito compone le frasi nelle quattro lingue e i dati per Google ---------- */
const ora = (v, riserva) => {
  const m = String(v ?? "").trim().match(/^(\d{1,2})(?:\s*[:.,h]\s*(\d{2}))?$/i);
  return m && +m[1] < 24 && +(m[2] || 0) < 60 ? `${+m[1]}:${m[2] || "00"}` : riserva;
};
function orariSito(o) {
  const s = { apre: ora(o.apre, "9:00"), chiude: ora(o.chiude, "18:30") };
  const b = { aperto: o.sabato, apre: ora(o.sabatoApre, "9:00"), chiude: ora(o.sabatoChiude, "13:30") };
  const h = (x) => x.replace(":", "h");
  const iso = (x) => x.padStart(5, "0");
  return {
    settimana: {
      it: `Da lunedì a venerdì, dalle ${s.apre} alle ${s.chiude}`, en: `Monday to Friday, ${s.apre} to ${s.chiude}`,
      fr: `Du lundi au vendredi, de ${h(s.apre)} à ${h(s.chiude)}`, es: `De lunes a viernes, de ${s.apre} a ${s.chiude}`,
    },
    sabato: b.aperto
      ? { it: `Sabato, dalle ${b.apre} alle ${b.chiude}`, en: `Saturday, ${b.apre} to ${b.chiude}`, fr: `Samedi, de ${h(b.apre)} à ${h(b.chiude)}`, es: `Sábado, de ${b.apre} a ${b.chiude}` }
      : { it: "Sabato chiuso", en: "Closed on Saturday", fr: "Fermé le samedi", es: "Sábado cerrado" },
    google: [
      { "@type": "OpeningHoursSpecification", dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"], opens: iso(s.apre), closes: iso(s.chiude) },
      ...(b.aperto ? [{ "@type": "OpeningHoursSpecification", dayOfWeek: "Saturday", opens: iso(b.apre), closes: iso(b.chiude) }] : []),
    ],
  };
}

/* ---------- Testi e dati: aggiorna il dizionario delle traduzioni e raccoglie dati e immagini ---------- */
function loadDati(I18N) {
  const SITE = {};
  const FAQ_GROUP_ORDER = ["costi", "estero", "legale", "tempi"];
  const extra = { cards: [], faq: [], reviews: 0 };
  const set = (l, key, v) => { if (v !== undefined && v !== "") I18N.dict[l][key] = v; };

  for (const F of FILES) for (const f of F.fields) if (f.key && ["s", "tx", "t2"].includes(f.type)) for (const l of LANGS) if (I18N.dict[l][f.key] == null) I18N.dict[l][f.key] = "";

  for (const F of FILES) {
    const file = path.join(ROOT, "content/dati", F.file + ".json");
    let raw = {};
    try { raw = JSON.parse(fs.readFileSync(file, "utf8")); } catch (e) { warn(`File non leggibile: content/dati/${F.file}.json (${e.message})`); }
    const schema = fileSchema(F);
    const data = Object.fromEntries(LANGS.map((l) => [l, schema.parse(raw[l] || {})]));
    const site = (SITE[F.file] = {});

    for (const f of F.fields) {
      const get = (l) => { const v = data[l][f.name]; return v === undefined || (Array.isArray(v) && !v.length && l !== "it") ? data.it[f.name] : v; };
      if (f.type === "img") { site[f.name] = siteImage(data.it[f.name], `${F.label} › ${f.label}`); continue; }
      if (f.type === "imglist") { site[f.name] = (data.it[f.name] || []).map((x, i) => siteImage(x.src, `${F.label} › ${f.label} ${i + 1}`)); continue; }
      if (f.type === "orari") {
        const o = (site[f.name] = orariSito(data.it[f.name]));
        for (const l of LANGS) { set(l, "foot.hours.week", o.settimana[l]); set(l, "foot.hours.sat", o.sabato[l]); }
        continue;
      }
      if (f.type === "num") { site[f.name] = data.it[f.name]; continue; }
      if ((f.type === "s" || f.type === "tx") && !f.key) { site[f.name] = data.it[f.name]; continue; }
      for (const l of LANGS) {
        const v = get(l);
        if (f.type === "s" || f.type === "tx") set(l, f.key, v);
        else if (f.type === "t2") { if (v && v.prima) set(l, f.key, v.seconda ? `${v.prima}<br><em>${v.seconda}</em>` : v.prima); }
        else if (f.type === "list") {
          (v || []).forEach((item, n) => {
            for (const sf of f.item(n + 1)) {
              if (sf.type === "voci") (item[sf.name] || []).filter(Boolean).forEach((txt, j) => set(l, sf.key(j + 1), txt));
              else set(l, sf.key, item[sf.name]);
            }
          });
          if (f.name === "schede" && l === "it") extra.cards = (v || []).map((item, n) => ({ k: `svc.c${n + 1}`, n: (item.voci || []).filter(Boolean).length }));
        } else if (f.type === "faq") {
          // l'elenco italiano comanda: stesse domande nello stesso ordine in ogni lingua; traduzione mancante → testo italiano
          const itAll = data.it[f.name] || [];
          const keep = itAll.map((q, i) => i).filter((i) => itAll[i].domanda && itAll[i].risposta);
          keep.forEach((i, n) => {
            const q = (v || [])[i] || {};
            set(l, `faq.q${n + 1}`, q.domanda || itAll[i].domanda);
            set(l, `faq.a${n + 1}`, q.risposta || itAll[i].risposta);
          });
          if (l === "it") extra.faq = FAQ_GROUP_ORDER.map((g, gi) => [`faq.g${gi + 1}`, keep.map((i, n) => (itAll[i].gruppo === g ? n + 1 : 0)).filter(Boolean)]).filter(([, ids]) => ids.length);
        } else if (f.type === "recensioni") {
          const itAll = data.it[f.name] || [];
          const keep = itAll.map((r, i) => i).filter((i) => itAll[i].testo);
          keep.forEach((i, n) => {
            const r = (v || [])[i] || {};
            set(l, `rev.${n + 1}`, r.testo || itAll[i].testo);
            set(l, `rev.${n + 1}.who`, r.chi || itAll[i].chi || "");
          });
          if (l === "it") extra.reviews = keep.length;
        }
      }
    }
  }
  return { SITE, extra };
}

/* ---------- Matrimoni: content/matrimoni/<cartella>/index.md ---------- */
const IN_HOME = 2; // i primi matrimoni dell'elenco: compaiono in home con l'etichetta Novità
const weddingSchema = obj({
  titolo: optStr, numero: optNum, descrizione: optStr, posizione: optNum, bozza: bool,
  copertina: optStr, inquadratura: optNum,
  seo: obj({ titolo: optStr, descrizione: optStr }),
  crediti: list(obj({ ruolo: optStr, nome: optStr })),
  foto: list(optStr), // nomi dei file, nell'ordine scelto da Mary
});
/* didascalie.json (fuori dal pannello): scritte sulle foto nelle quattro lingue e foto scelte per la striscia in home */
const didaSchema = obj({
  home: list(optStr),
  didascalie: z.preprocess((v) => v ?? {}, z.record(z.string(), obj(Object.fromEntries(LANGS.map((l) => [l, optStr])))).catch({})),
});
function loadDidascalie(dir) {
  const file = path.join(dir, "didascalie.json");
  let raw = {};
  if (fs.existsSync(file)) try { raw = JSON.parse(fs.readFileSync(file, "utf8")); } catch (e) { warn(`Didascalie non leggibili: ${file} (${e.message})`); }
  return didaSchema.parse(raw);
}

function loadWeddings(I18N) {
  const dir = path.join(ROOT, "content/matrimoni");
  const out = [];
  for (const slug of fs.existsSync(dir) ? fs.readdirSync(dir) : []) {
    const file = path.join(dir, slug, "index.md");
    if (!fs.existsSync(file)) continue;
    let raw;
    try { raw = matter.read(file).data; } catch (e) { warn(`Matrimonio non leggibile: ${slug} (${e.message})`); continue; }
    const d = Object.fromEntries(LANGS.map((l) => [l, weddingSchema.parse(raw[l] || {})]));
    const it = d.it;
    if (it.bozza) continue;
    const pick = (l, k) => d[l][k] || it[k];
    const dida = loadDidascalie(path.join(dir, slug));
    const scritta = (src) => { const c = dida.didascalie[src] || {}; return Object.fromEntries(LANGS.map((l) => [l, c[l] || c.it || ""])); };
    const photos = [...new Set(it.foto)]
      .map((src) => {
        if (!src) return null;
        const o = imageAt(path.join(dir, slug, src), `m/${slug}/${src.replace(/\.[a-z0-9]+$/i, "")}`);
        if (!o) { warn(`Foto non trovata: matrimoni/${slug}/${src}`); return null; }
        o.cap = scritta(src);
        return { o, home: dida.home.includes(src) };
      })
      .filter(Boolean);
    let cover = it.copertina ? imageAt(path.join(dir, slug, it.copertina), `m/${slug}/${it.copertina.replace(/\.[a-z0-9]+$/i, "")}`) : null;
    if (!cover && photos.length) cover = photos[0].o;
    if (!cover) { warn(`Matrimonio senza foto, non pubblicato: ${slug}`); continue; }
    const key = `rw.x.${slug}`;
    for (const l of LANGS) {
      I18N.dict[l][key] = pick(l, "titolo") || slug;
      I18N.dict[l][key + ".text"] = pick(l, "descrizione") || "";
    }
    out.push({
      n: it.numero || slug, slug, key, text: key + ".text",
      pos: `center ${Math.max(0, Math.min(100, it.inquadratura ?? 50))}%`,
      cover,
      coverAlt: Object.fromEntries(LANGS.map((l) => [l, (it.copertina && scritta(it.copertina)[l]) || ""])),
      photos: photos.map((p) => p.o),
      strip: photos.filter((p) => p.home).map((p) => p.o),
      seo: Object.fromEntries(LANGS.map((l) => [l, { titolo: d[l].seo.titolo, descrizione: d[l].seo.descrizione }])),
      crediti: Object.fromEntries(LANGS.map((l) => [l, (d[l].crediti.length ? d[l].crediti : it.crediti).filter((c) => c.nome)])),
      posizione: it.posizione,
    });
  }
  // ordine: quello scelto da Mary nell'elenco del pannello; un matrimonio nuovo (senza posizione) va in cima
  out.sort((a, b) => (a.posizione ?? 0) - (b.posizione ?? 0) || a.slug.localeCompare(b.slug));
  out.forEach((p, i) => (p.isNew = i < IN_HOME));
  // numeri doppi o mancanti: l'indirizzo resta quello del nome della cartella
  const seen = new Set();
  for (const p of out) { if (seen.has(String(p.n))) { warn(`Numero ripetuto ${p.n}: ${p.slug} usa il nome della cartella`); p.n = p.slug; } seen.add(String(p.n)); }
  return out;
}

/* ---------- Guide: content/guide/<cartella>/index.md ---------- */
const guideSchema = obj({
  titolo: optStr, indirizzo: optStr, descrizione: optStr, inBreve: optStr, foto: optStr, fotoAlt: optStr,
  matrimoni: list(optStr), aggiornato: optDate, posizione: optNum, bozza: bool, testo: optStr,
});
const mdHtml = (md) => marked.parse(md || "", { gfm: true })
  .replace(/<table>/g, '<div class="tbl"><table class="cmp">').replace(/<\/table>/g, "</table></div>")
  .replace(/<blockquote>\s*<p>([\s\S]*?)<\/p>\s*<\/blockquote>/g, '<p class="note">$1</p>');

function loadGuides(weddings) {
  const dir = path.join(ROOT, "content/guide");
  const out = [];
  const used = Object.fromEntries(LANGS.map((l) => [l, new Set()]));
  for (const folder of fs.existsSync(dir) ? fs.readdirSync(dir) : []) {
    const file = path.join(dir, folder, "index.md");
    if (!fs.existsSync(file)) continue;
    let raw;
    try { raw = matter.read(file).data; } catch (e) { warn(`Guida non leggibile: ${folder} (${e.message})`); continue; }
    const d = Object.fromEntries(LANGS.map((l) => [l, guideSchema.parse(raw[l] || {})]));
    const it = d.it;
    if (it.bozza || !it.titolo || !it.testo) { if (!it.bozza) warn(`Guida senza titolo o testo, non pubblicata: ${folder}`); continue; }
    const pick = (l, k) => d[l][k] || it[k];
    let img = it.foto ? imageAt(path.join(dir, folder, it.foto), `g/${folder}/${it.foto.replace(/\.[a-z0-9]+$/i, "")}`) : null;
    if (!img) { if (it.foto) warn(`Foto della guida non trovata: guide/${folder}/${it.foto}`); img = {}; siteImgs.push(img); }
    const slug = {};
    for (const l of LANGS) {
      let s = slugify(pick(l, "indirizzo") || folder) || folder;
      if (used[l].has(s)) s = `${s}-${folder}`;
      used[l].add(s);
      slug[l] = `/${GUIDE_FOLDER[l]}/${s}`;
    }
    const T = (k) => Object.fromEntries(LANGS.map((l) => [l, pick(l, k) || ""]));
    out.push({
      id: folder, slug, img,
      imgAlt: T("fotoAlt"),
      title: T("titolo"),
      desc: T("descrizione"),
      short: Object.fromEntries(LANGS.map((l) => [l, marked.parseInline(pick(l, "inBreve") || "")])),
      body: Object.fromEntries(LANGS.map((l) => [l, mdHtml(pick(l, "testo"))])),
      related: it.matrimoni.map((s) => (weddings.find((w) => w.slug === s) || {}).n).filter(Boolean),
      updated: it.aggiornato,
      posizione: it.posizione,
    });
  }
  out.sort((a, b) => (a.posizione ?? 0) - (b.posizione ?? 0) || a.title.it.localeCompare(b.title.it));
  return out;
}

/* ---------- tutto insieme ---------- */
async function loadAll(I18N) {
  const { prepareAll } = require("./media.js");
  const { SITE, extra } = loadDati(I18N);
  const weddings = loadWeddings(I18N);
  const guides = loadGuides(weddings);
  await prepareAll([...REG.values()]);
  for (const ph of siteImgs) Object.assign(ph, FALLBACK || {});
  if (WARN.length) console.warn("Avvisi sui contenuti:\n - " + WARN.join("\n - "));
  return { SITE, extra, weddings, guides, LANGS };
}

module.exports = { loadAll, LANGS };
