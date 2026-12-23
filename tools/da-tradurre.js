/* Mary scrive solo in italiano: questo elenco dice quali testi sono nuovi o cambiati e aspettano la traduzione.
   node tools/da-tradurre.js          elenco dei testi da tradurre in en, fr, es
   node tools/da-tradurre.js fatto    dopo aver tradotto: segna tutti i testi attuali come tradotti
   L'impronta dei testi già tradotti sta in content/tradotti.json (fuori dal pannello). */
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const matter = require("gray-matter");

const ROOT = path.join(__dirname, "..");
const MEMORIA = path.join(ROOT, "content/tradotti.json");
const impronta = (s) => crypto.createHash("sha1").update(s.trim()).digest("hex").slice(0, 12);

const testi = [];
const scorri = (it, en, file, dove) => {
  if (typeof it === "string") {
    // salta foto, link, numeri e i campi uguali in tutte le lingue
    if (it.trim() && it !== en && /\p{L}{2}/u.test(it) && !/\.(webp|jpe?g|png)$|^https?:|^\d/i.test(it)) testi.push({ file, dove, it, manca: !en });
  } else if (it && typeof it === "object") for (const k of Object.keys(it)) scorri(it[k], en && en[k], file, dove ? `${dove}.${k}` : k);
};
for (const tipo of ["matrimoni", "guide"]) for (const s of fs.readdirSync(path.join(ROOT, "content", tipo))) {
  const file = `content/${tipo}/${s}/index.md`;
  if (!fs.existsSync(path.join(ROOT, file))) continue;
  const d = matter(fs.readFileSync(path.join(ROOT, file), "utf8")).data;
  scorri(d.it, d.en, file, "");
}
for (const f of fs.readdirSync(path.join(ROOT, "content/dati"))) {
  const d = JSON.parse(fs.readFileSync(path.join(ROOT, "content/dati", f), "utf8"));
  scorri(d.it, d.en, `content/dati/${f}`, "");
}

if (process.argv[2] === "fatto") {
  fs.writeFileSync(MEMORIA, JSON.stringify([...new Set(testi.map((t) => impronta(t.it)))].sort(), null, 0) + "\n");
  console.log(`segnati come tradotti ${testi.length} testi`);
} else {
  const fatti = new Set(fs.existsSync(MEMORIA) ? JSON.parse(fs.readFileSync(MEMORIA, "utf8")) : []);
  const nuovi = testi.filter((t) => t.manca || !fatti.has(impronta(t.it)));
  for (const t of nuovi) console.log(`${t.file} › ${t.dove}${t.manca ? " (manca)" : " (cambiato)"}\n   ${t.it.replace(/\s+/g, " ").slice(0, 140)}`);
  console.log(nuovi.length ? `\n${nuovi.length} testi da tradurre` : "tutto tradotto");
}
