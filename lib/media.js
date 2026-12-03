/* Immagini per il sito, preparate dal build (anche su Netlify) a partire dai file in content/.
   Tutte in WebP, in tre misure, così ogni schermo scarica solo quella che gli serve:
   - <nome>.webp      lato lungo max 2048 px: computer, lightbox, anteprime social
   - <nome>-md.webp   lato lungo max 1400 px: sfondi e foto grandi sul telefono
   - <nome>-sm.webp   lato lungo 900 px: gallerie, schede, Instagram
   Le foto non vengono mai ingrandite (un ingrandimento pesa di più senza aggiungere dettaglio).
   Se la foto caricata è già più leggera della versione ricompressa, si tiene quella caricata.
   I risultati restano in cache (node_modules/.cache/ml-img, che Netlify conserva tra un deploy e l'altro):
   a ogni pubblicazione si rielaborano solo le foto nuove o cambiate. */
const sharp = require("sharp");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const ROOT = path.join(__dirname, "..");
const OUT = path.join(ROOT, "site", "assets", "img", "gen");
const CACHE = path.join(ROOT, "node_modules", ".cache", "ml-img");
const PUBLIC = "/assets/img/gen";
const VERSION = "2"; // cambiarla rigenera tutte le immagini
const MAX = 2048, MD = 1400, SM = 900;
const Q_FULL = 78, Q_MD = 74, Q_SM = 72, EFFORT = 6;

fs.mkdirSync(CACHE, { recursive: true });

/* url della versione grande → { md, w, mw }: serve al build per scrivere gli srcset delle foto grandi */
const SIZES = new Map();

/* ridimensiona (solo se più grande) e codifica in WebP; restituisce il buffer */
async function encode(buf, w, h, long, quality, sigma) {
  const scale = long > 0 && Math.max(w, h) > long ? long / Math.max(w, h) : 1;
  let p = sharp(buf).rotate();
  if (scale < 1) p = p.resize(Math.round(w * scale), Math.round(h * scale), { kernel: "lanczos3" }).sharpen({ sigma });
  const out = await p.webp({ quality, effort: EFFORT, smartSubsample: true }).toBuffer({ resolveWithObject: true });
  return out;
}

/* prepara una sola immagine: src = percorso del file, name = percorso pubblico senza estensione (es. "m/nozze/la-navata") */
async function prepare(src, name) {
  const buf = fs.readFileSync(src);
  const hash = crypto.createHash("md5").update(buf).update(VERSION).digest("hex");
  const metaFile = path.join(CACHE, hash + ".json");
  let meta;
  if (fs.existsSync(metaFile)) meta = JSON.parse(fs.readFileSync(metaFile, "utf8"));
  else {
    const info = await sharp(buf).metadata();
    const rot = info.orientation >= 5;
    const w = rot ? info.height : info.width, h = rot ? info.width : info.height;
    const full = await encode(buf, w, h, MAX, Q_FULL, 0.6);
    // WebP già nella misura giusta e più leggero della ricompressione: si copia così com'è
    const keep = info.format === "webp" && Math.max(w, h) <= MAX && !(info.orientation > 1) && buf.length <= full.data.length;
    fs.writeFileSync(path.join(CACHE, hash + ".webp"), keep ? buf : full.data);
    const fw = full.info.width, fh = full.info.height;
    const md = Math.max(fw, fh) > MD + 100; // versione media solo se serve davvero
    if (md) fs.writeFileSync(path.join(CACHE, hash + "-md.webp"), (await encode(buf, w, h, MD, Q_MD, 0.5)).data);
    fs.writeFileSync(path.join(CACHE, hash + "-sm.webp"), (await encode(buf, w, h, SM, Q_SM, 0.5)).data);
    const s = md ? MD / Math.max(fw, fh) : 1;
    meta = { w: fw, h: fh, md, mw: Math.round(fw * s), mh: Math.round(fh * s) };
    fs.writeFileSync(metaFile, JSON.stringify(meta));
  }
  const dest = path.join(OUT, name);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(path.join(CACHE, hash + ".webp"), dest + ".webp");
  fs.copyFileSync(path.join(CACHE, hash + "-sm.webp"), dest + "-sm.webp");
  if (meta.md) fs.copyFileSync(path.join(CACHE, hash + "-md.webp"), dest + "-md.webp");
  const url = `${PUBLIC}/${name}`;
  // larghezze reali delle tre versioni, per lo srcset (la miniatura non supera mai l'originale)
  const sk = Math.min(1, SM / Math.max(meta.w, meta.h));
  const set = [[url + "-sm.webp", Math.round(meta.w * sk)]];
  if (meta.md) set.push([url + "-md.webp", meta.mw]);
  set.push([url + ".webp", meta.w]);
  if (sk < 1) SIZES.set(url + ".webp", set);
  return {
    url: url + ".webp",
    md: meta.md ? url + "-md.webp" : url + ".webp",
    sm: url + "-sm.webp",
    hd: url + ".webp", // compatibilità: la versione grande
    w: meta.w, h: meta.h, mw: meta.mw, mh: meta.mh,
  };
}

/* prepara un elenco di immagini [{ src, name, obj }] (4 alla volta) e completa obj con url, md, sm, hd, w, h */
async function prepareAll(list) {
  fs.rmSync(OUT, { recursive: true, force: true });
  let i = 0;
  const worker = async () => {
    while (i < list.length) {
      const it = list[i++];
      Object.assign(it.obj, await prepare(it.src, it.name));
    }
  };
  await Promise.all(Array.from({ length: 4 }, worker));
}

/* aggiunge srcset alle <img> che usano la versione grande: ogni schermo scarica la misura che gli basta */
function srcsets(html) {
  return html.replace(/<img\b([^>]*?)\ssrc="([^"]+\.webp)"([^>]*)>/g, (tag, a, src, b) => {
    const s = SIZES.get(src);
    if (!s || /\ssrcset=/.test(a + b)) return tag;
    return `<img${a} src="${src}" srcset="${s.map(([u, w]) => `${u} ${w}w`).join(", ")}" sizes="(max-width: 900px) 100vw, 60vw"${b}>`;
  });
}

module.exports = { prepareAll, srcsets };
