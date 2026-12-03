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
 * Le richieste scartate finiscono nel foglio "Spam" (senza email), così si può controllare che non si perda nessuno.
 *
 * Telefono: il numero viene salvato come testo, quindi "+39 333 1234567" non dà più #ERROR! nel foglio.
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
    const spam = controllaSpam(p, dati);
    if (spam) {
      salvaRiga(CONFIG.FOGLIO_SPAM, dati, spam);
      return risposta({ ok: true }); // al robot diciamo comunque "ok": non deve capire che è stato scartato
    }
    const errore = controllaCampi(dati);
    if (errore) return risposta({ ok: false, errore: errore });
    salvaRiga(CONFIG.FOGLIO_CONTATTI, dati);
    registraInvio(dati);
    inviaEmail(dati);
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

/* numero internazionale per il link WhatsApp: 0039… → 39…, 3xx senza prefisso → 39 3xx… */
function numeroWhatsApp(tel) {
  if (!tel) return "";
  let d = tel.replace(/[^\d+]/g, "");
  if (d.indexOf("00") === 0) d = "+" + d.slice(2);
  if (d.charAt(0) !== "+") {
    if (/^3\d{8,9}$/.test(d) || /^0\d{5,10}$/.test(d)) d = "+39" + d; // cellulare o fisso italiano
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
    whatsapp: numeroWhatsApp(tel),
    messaggio: testo(p.messaggio, 5000),
    lingua: LINGUE[lingua] || lingua,
    pagina: testo(p.pagina, 200),
    privacy: p.privacy ? "Sì" : "No",
  };
}

/* ---------- controlli ---------- */
function controllaSpam(p, d) {
  if (testo(p["bot-field"], 500)) return "campo trappola compilato";
  const t = Number(p.t);
  if (!t || testo(p.k, 40) !== "ml-" + t.toString(36)) return "gettone mancante (invio senza la pagina)";
  const secondi = (Date.now() - t) / 1000;
  if (secondi < CONFIG.SECONDI_MINIMI) return "compilato in " + secondi.toFixed(1) + " s";
  if (secondi > 60 * 60 * 24 * 7) return "gettone scaduto";
  const link = (d.messaggio.match(/https?:\/\/|www\.|\[url|<a\s/gi) || []).length;
  if (link > CONFIG.MAX_LINK_MESSAGGIO) return link + " link nel messaggio";
  if (/https?:\/\/|www\./i.test(d.nome)) return "link nel nome";
  const cache = CacheService.getScriptCache();
  if (d.email && cache.get("em:" + d.email)) return "stessa email inviata da meno di " + CONFIG.ATTESA_STESSA_EMAIL + " s";
  const ora = "ora:" + Utilities.formatDate(new Date(), "Europe/Rome", "yyyyMMddHH");
  const n = Number(cache.get(ora) || 0);
  if (n >= CONFIG.MAX_RICHIESTE_ORA) return "troppe richieste in un'ora";
  return "";
}

/* conteggio per i limiti di invio: solo dopo una richiesta salvata davvero */
function registraInvio(d) {
  const cache = CacheService.getScriptCache();
  const ora = "ora:" + Utilities.formatDate(new Date(), "Europe/Rome", "yyyyMMddHH");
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

function salvaRiga(nome, d, motivo) {
  const colonne = motivo ? COLONNE.concat(["Motivo"]) : COLONNE;
  const sh = foglio(nome, colonne);
  const riga = [d.data, d.nome, d.email, d.telefono, d.whatsapp ? "+" + d.whatsapp : "", d.messaggio, d.lingua, d.pagina, d.privacy];
  if (motivo) riga.push(motivo);
  const r = sh.getLastRow() + 1;
  const range = sh.getRange(r, 1, 1, riga.length);
  // tutte le celle (tranne la data) come TESTO prima di scrivere: "+39 333…" non diventa una formula (#ERROR!)
  // e nessun testo che inizia con "=" o "+" viene eseguito come formula
  sh.getRange(r, 1).setNumberFormat("dd/MM/yyyy HH:mm");
  sh.getRange(r, 2, 1, riga.length - 1).setNumberFormat("@");
  range.setValues([riga]);
  range.setVerticalAlignment("top").setWrap(true);
}

/* ---------- email a Mary ---------- */
function esc(s) {
  return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; });
}

function inviaEmail(d) {
  const riga = function (etichetta, valore) {
    return valore ? '<tr><td style="padding:6px 14px 6px 0;color:#8a7a76;vertical-align:top;white-space:nowrap">' + etichetta + '</td><td style="padding:6px 0">' + valore + "</td></tr>" : "";
  };
  const tel = d.telefono ? esc(d.telefono) + (d.whatsapp ? ' &nbsp;·&nbsp; <a href="tel:+' + d.whatsapp + '">Chiama</a> · <a href="https://wa.me/' + d.whatsapp + '">WhatsApp</a>' : "") : "";
  const html =
    '<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;color:#3a3230;max-width:620px">' +
    '<h2 style="font-weight:normal;color:#b5838d;margin:0 0 14px">Nuova richiesta dal sito</h2>' +
    '<table style="border-collapse:collapse">' +
    riga("Nome", esc(d.nome)) +
    riga("Email", '<a href="mailto:' + esc(d.email) + '">' + esc(d.email) + "</a>") +
    riga("Telefono", tel) +
    riga("Lingua", esc(d.lingua)) +
    riga("Pagina", esc(d.pagina)) +
    "</table>" +
    '<p style="margin:18px 0 6px;color:#8a7a76">Messaggio</p>' +
    '<div style="white-space:pre-wrap;background:#faf5f3;border-radius:8px;padding:14px 16px;line-height:1.5">' + esc(d.messaggio) + "</div>" +
    '<p style="margin-top:18px;font-size:13px;color:#8a7a76">Rispondi a questa email per scrivere direttamente a ' + esc(d.nome) + ". La richiesta è salvata anche nel foglio Google.</p>" +
    "</div>";
  MailApp.sendEmail({
    to: CONFIG.EMAIL_DESTINATARIO,
    replyTo: d.email,
    name: CONFIG.NOME_MITTENTE,
    subject: "Nuova richiesta dal sito: " + d.nome,
    htmlBody: html,
    body: "Nuova richiesta dal sito\n\nNome: " + d.nome + "\nEmail: " + d.email + "\nTelefono: " + d.telefono + "\nLingua: " + d.lingua + "\nPagina: " + d.pagina + "\n\n" + d.messaggio,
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
