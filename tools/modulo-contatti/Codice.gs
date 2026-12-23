/**
 * MODULO CONTATTI — Mary Longo Wedding Planner
 * Riceve le richieste dal modulo del sito, le salva nel foglio Google e le invia per email.
 *
 * Installazione (una volta sola, vedi ISTRUZIONI.md):
 *   Foglio Google → Estensioni → Apps Script → incolla questo file → Salva
 *   → Esegui "prova" (autorizza) → Implementa → Nuova implementazione → App web
 *   (Esegui come: Me · Chi ha accesso: Chiunque) → copia l'URL che finisce con /exec.
 *
 * Antispam (invisibile per chi compila, nessun captcha):
 *   1. campo trappola nascosto: le persone non lo vedono, i robot lo riempiono;
 *   2. tempo minimo di compilazione: sotto i 3 secondi è un robot;
 *   3. gettone creato dal JavaScript del sito: chi invia senza passare dalla pagina non lo ha;
 *   4. limite di invii: la stessa email non può inviare più volte in un minuto, massimo 30 richieste l'ora in tutto;
 *   5. testo sospetto: troppi link o link nel nome.
 * Robot sicuri (1 e 3) e invii oltre il limite orario: solo nel foglio "Spam", senza email.
 * Casi dubbi (2, 5 e stessa email entro un minuto): foglio "Spam" e email a Mary con oggetto "Da controllare",
 * perché possono essere persone vere (es. link di ispirazione, numero corretto e reinviato).
 *
 * Telefono: il numero viene salvato come testo (apostrofo davanti, che nel foglio non si vede), quindi
 * "+39 333 1234567" non dà #ERROR! e un fisso come 0832 non perde lo zero iniziale.
 */

const CONFIG = {
  EMAIL_DESTINATARIO: "marylongoweddingplanner@gmail.com",
  NOME_MITTENTE: "Sito Mary Longo Wedding Planner",
  FOGLIO_CONTATTI: "Contatti",
  FOGLIO_SPAM: "Spam",
  SECONDI_MINIMI: 3,          // compilazione più veloce di così = robot
  MAX_LINK_MESSAGGIO: 2,      // più link di così = spam
  ATTESA_STESSA_EMAIL: 60,    // secondi tra due invii della stessa email
  MAX_RICHIESTE_ORA: 30,      // tetto totale all'ora (protegge anche la quota email di Google)
};

const COLONNE = ["Data", "Nome", "Email", "Telefono", "WhatsApp", "Messaggio", "Lingua", "Pagina", "Privacy"];
const LINGUE = { it: "Italiano", en: "Inglese", fr: "Francese", es: "Spagnolo" };

/* ---------- ricezione dal sito ---------- */
function doPost(e) {
  const p = (e && e.parameter) || {};
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
    const dati = pulisci(p);
    const robot = controllaRobot(p) || controllaLimite();
    if (robot) {
      salvaRiga(CONFIG.FOGLIO_SPAM, dati, robot);
      return risposta({ ok: true }); // al robot diciamo comunque "ok": non deve capire che è stato scartato
    }
    const errore = controllaCampi(dati);
    if (errore) return risposta({ ok: false, errore: errore });
    const dubbio = controllaDubbi(p, dati);
    registraInvio(dati);
    // foglio ed email sono indipendenti: se uno dei due non funziona la richiesta arriva comunque con l'altro
    let salvata = false;
    try {
      salvaRiga(dubbio ? CONFIG.FOGLIO_SPAM : CONFIG.FOGLIO_CONTATTI, dati, dubbio);
      SpreadsheetApp.flush(); // scrive subito, così un errore del foglio si vede qui
      salvata = true;
    } catch (err) { console.error(err); }
    try {
      inviaEmail(dati, dubbio);
    } catch (err) {
      console.error(err);
      if (!salvata) throw err;
    }
    return risposta({ ok: true });
  } catch (err) {
    console.error(err);
    return risposta({ ok: false, errore: "server" });
  } finally {
    try { lock.releaseLock(); } catch (x) {}
  }
}

/* aprendo l'URL /exec nel browser si vede che lo script è attivo */
function doGet() {
  return risposta({ ok: true, servizio: "modulo contatti attivo" });
}

/* ---------- pulizia dei campi ---------- */
function testo(v, max) {
  return String(v == null ? "" : v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").trim().slice(0, max);
}

/* il telefono si accetta in qualsiasi forma (+39, 0039, spazi, trattini, parentesi): si tengono solo cifre e simboli utili */
function pulisciTelefono(v) {
  let t = testo(v, 40).replace(/[^\d+()\-.\s\/]/g, "").replace(/\s+/g, " ").trim();
  t = t.replace(/(?!^)\+/g, ""); // il + vale solo all'inizio
  return t;
}

/* numero internazionale per il link WhatsApp: 0039… → 39…; senza prefisso si aggiunge +39 solo dalle pagine in italiano
   (un "06 12…" francese o uno "07…" inglese non sono numeri italiani: lì il link non si crea, il numero resta com'è) */
function numeroWhatsApp(tel, lingua) {
  if (!tel) return "";
  let d = tel.replace(/[^\d+]/g, "");
  if (d.indexOf("00") === 0) d = "+" + d.slice(2);
  if (d.charAt(0) !== "+") {
    if (/^393\d{8,9}$/.test(d)) d = "+" + d; // cellulare italiano con 39 ma senza il +
    else if (lingua === "it" && (/^3\d{8,9}$/.test(d) || /^0\d{5,10}$/.test(d))) d = "+39" + d; // cellulare o fisso italiano
    else return "";
  }
  d = d.replace(/\D/g, "");
  return d.length >= 8 && d.length <= 15 ? d : "";
}

function pulisci(p) {
  const tel = pulisciTelefono(p.telefono);
  const lingua = testo(p.lingua, 5).toLowerCase();
  return {
    data: new Date(),
    nome: testo(p.nome, 120).replace(/\s+/g, " "),
    email: testo(p.email, 160).toLowerCase(),
    telefono: tel,
    whatsapp: numeroWhatsApp(tel, lingua),
    messaggio: testo(p.messaggio, 5000),
    lingua: LINGUE[lingua] || lingua,
    pagina: testo(p.pagina, 200),
    privacy: p.privacy ? "Sì" : "No",
  };
}

/* ---------- controlli ---------- */
/* robot sicuri: campo trappola compilato o invio fatto senza aprire la pagina */
function controllaRobot(p) {
  if (testo(p["bot-field"], 500)) return "campo trappola compilato";
  const t = Number(p.t);
  if (!t || testo(p.k, 40) !== "ml-" + t.toString(36)) return "gettone mancante (invio senza la pagina)";
  return "";
}

function chiaveOra() {
  return "ora:" + Utilities.formatDate(new Date(), "Europe/Rome", "yyyyMMddHH");
}

function controllaLimite() {
  const n = Number(CacheService.getScriptCache().get(chiaveOra()) || 0);
  return n >= CONFIG.MAX_RICHIESTE_ORA ? "troppe richieste in un'ora" : "";
}

/* casi dubbi: possono essere persone vere, quindi Mary viene avvisata */
function controllaDubbi(p, d) {
  // il tempo parte dall'orologio di chi scrive: se è avanti il risultato è negativo e non dice nulla
  const secondi = (Date.now() - Number(p.t)) / 1000;
  if (secondi >= 0 && secondi < CONFIG.SECONDI_MINIMI) return "compilato in " + secondi.toFixed(1) + " s";
  const link = (d.messaggio.match(/https?:\/\/|www\.|\[url|<a\s/gi) || []).length;
  if (link > CONFIG.MAX_LINK_MESSAGGIO) return link + " link nel messaggio";
  if (/https?:\/\/|www\./i.test(d.nome)) return "link nel nome";
  if (CacheService.getScriptCache().get("em:" + d.email)) return "stessa email inviata da meno di " + CONFIG.ATTESA_STESSA_EMAIL + " s";
  return "";
}

/* conteggio per i limiti di invio: solo per le richieste valide */
function registraInvio(d) {
  const cache = CacheService.getScriptCache();
  const ora = chiaveOra();
  cache.put(ora, String(Number(cache.get(ora) || 0) + 1), 3700);
  cache.put("em:" + d.email, "1", CONFIG.ATTESA_STESSA_EMAIL);
}

function controllaCampi(d) {
  if (d.nome.length < 2) return "nome";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(d.email)) return "email";
  if (d.messaggio.length < 2) return "messaggio";
  if (d.privacy !== "Sì") return "privacy";
  return "";
}

/* ---------- foglio ---------- */
function foglio(nome, colonne) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(nome);
  if (!sh) sh = ss.insertSheet(nome);
  if (sh.getLastRow() === 0) {
    sh.appendRow(colonne);
    sh.getRange(1, 1, 1, colonne.length).setFontWeight("bold").setBackground("#f6e7e4");
    sh.setFrozenRows(1);
    sh.setColumnWidth(6, 420);
  }
  return sh;
}

/* anti-formula: un testo che inizia con = + - @ riceve un apostrofo davanti, così il foglio non lo esegue */
function perFoglio(v) {
  return /^[=+\-@\t]/.test(v) ? "'" + v : v;
}

function salvaRiga(nome, d, motivo) {
  const colonne = motivo ? COLONNE.concat(["Motivo"]) : COLONNE;
  const sh = foglio(nome, colonne);
  const riga = [
    d.data, perFoglio(d.nome), perFoglio(d.email),
    d.telefono ? "'" + d.telefono : "", // sempre testo: niente #ERROR! con il +39 e niente zeri iniziali persi
    d.whatsapp ? "'+" + d.whatsapp : "",
    perFoglio(d.messaggio), perFoglio(d.lingua), perFoglio(d.pagina), d.privacy,
  ];
  if (motivo) riga.push(motivo);
  const r = sh.getLastRow() + 1;
  const range = sh.getRange(r, 1, 1, riga.length);
  sh.getRange(r, 1).setNumberFormat("dd/MM/yyyy HH:mm");
  range.setValues([riga]);
  range.setVerticalAlignment("top").setWrap(true);
}

/* ---------- email a Mary ---------- */
function esc(s) {
  return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; });
}

function inviaEmail(d, dubbio) {
  const titolo = dubbio ? "Da controllare: richiesta dal sito" : "Nuova richiesta dal sito";
  const riga = function (etichetta, valore) {
    return valore ? '<tr><td style="padding:6px 14px 6px 0;color:#8a7a76;vertical-align:top;white-space:nowrap">' + etichetta + '</td><td style="padding:6px 0">' + valore + "</td></tr>" : "";
  };
  const tel = d.telefono ? esc(d.telefono) + (d.whatsapp ? ' &nbsp;·&nbsp; <a href="tel:+' + d.whatsapp + '">Chiama</a> · <a href="https://wa.me/' + d.whatsapp + '">WhatsApp</a>' : "") : "";
  const html =
    '<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;color:#3a3230;max-width:620px">' +
    '<h2 style="font-weight:normal;color:#b5838d;margin:0 0 14px">' + titolo + "</h2>" +
    (dubbio ? '<p style="margin:0 0 14px">Potrebbe essere spam, ma anche una persona vera. Motivo: ' + esc(dubbio) + ".</p>" : "") +
    '<table style="border-collapse:collapse">' +
    riga("Nome", esc(d.nome)) +
    riga("Email", '<a href="mailto:' + esc(d.email) + '">' + esc(d.email) + "</a>") +
    riga("Telefono", tel) +
    riga("Lingua", esc(d.lingua)) +
    riga("Pagina", esc(d.pagina)) +
    "</table>" +
    '<p style="margin:18px 0 6px;color:#8a7a76">Messaggio</p>' +
    '<div style="white-space:pre-wrap;background:#faf5f3;border-radius:8px;padding:14px 16px;line-height:1.5">' + esc(d.messaggio) + "</div>" +
    '<p style="margin-top:18px;font-size:13px;color:#8a7a76">Rispondi a questa email per scrivere direttamente a ' + esc(d.nome) + ". La richiesta è salvata anche nel foglio Google" + (dubbio ? ", scheda Spam" : "") + ".</p>" +
    "</div>";
  MailApp.sendEmail({
    to: CONFIG.EMAIL_DESTINATARIO,
    replyTo: d.email,
    name: CONFIG.NOME_MITTENTE,
    subject: titolo + ": " + d.nome,
    htmlBody: html,
    body: titolo + (dubbio ? "\nMotivo: " + dubbio : "") + "\n\nNome: " + d.nome + "\nEmail: " + d.email + "\nTelefono: " + d.telefono + "\nLingua: " + d.lingua + "\nPagina: " + d.pagina + "\n\n" + d.messaggio,
  });
}

function risposta(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

/* ---------- prova: eseguila dall'editor (pulsante Esegui) per autorizzare lo script e ricevere una email di test ---------- */
function prova() {
  const t = Date.now() - 10000;
  const r = doPost({ parameter: {
    nome: "Prova Modulo", email: "prova@example.com", telefono: "+39 333 123 4567",
    messaggio: "Richiesta di prova: matrimonio a giugno, circa 80 invitati.", privacy: "on",
    lingua: "it", pagina: "/contatti", t: String(t), k: "ml-" + t.toString(36),
  } });
  console.log(r.getContent());
}
