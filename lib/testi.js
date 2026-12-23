/* Mappa dei "Testi e dati del sito": per ogni file JSON in content/dati/ elenca i campi del pannello
   (nome, etichetta, suggerimento) e il testo del sito a cui corrispondono (chiave del dizionario i18n).
   La stessa mappa serve a tre cose: spostare i testi (tools/migra-contenuti.js), leggerli nel build
   (lib/contenuti.js) e generare il pannello (tools/genera-pannello.js). Così pannello e sito non si
   disallineano mai.

   Tipi di campo:
   s    riga di testo                 tx   testo su più righe
   t2   titolo su due righe (la seconda in corsivo rosa): { prima, seconda } → "prima<br><em>seconda</em>"
   img  immagine (uguale in tutte le lingue), registrata in IMG[nome]
   num  numero (uguale in tutte le lingue)
   list elenco di elementi con sottocampi; "voci" = elenco di righe semplici dentro un elemento */

const s = (name, key, label, hint, opt = {}) => ({ type: "s", name, key, label, hint, ...opt });
const tx = (name, key, label, hint, opt = {}) => ({ type: "tx", name, key, label, hint, ...opt });
const t2 = (name, key, label, hint, opt = {}) => ({ type: "t2", name, key, label, hint, ...opt });
const img = (name, label, hint, opt = {}) => ({ type: "img", name, label, hint, ...opt });
const num = (name, label, hint, opt = {}) => ({ type: "num", name, label, hint, ...opt });

const FILES = [
  /* ------------------------------------------------------------------ HOME */
  {
    file: "home",
    label: "Home",
    description: "I testi e le foto della pagina iniziale. I matrimoni in evidenza si scelgono nella sezione Matrimoni (campo Novità).",
    fields: [
      s("heroOcchiello", "home.hero.kicker", "Riga sopra il titolo grande", "È il titolo che legge Google: tieni dentro le parole wedding planner, Lecce e Salento. Es. Wedding planner a Lecce e nel Salento · Puglia"),
      s("heroTitolo", "home.hero.s1", "Titolo grande sulla foto", "Es. Il matrimonio dei vostri sogni"),
      tx("heroSottotitolo", "home.hero.sub", "Frase sotto il titolo"),
      img("heroImmagine", "Foto grande in alto", "Orizzontale e luminosa: è la prima cosa che si vede del sito."),
      s("benvenutoOcchiello", "home.welcome.kicker", "Benvenuto: piccola scritta sopra il nome", "Es. Benvenuti"),
      tx("benvenutoTesto", "home.welcome.lead", "Benvenuto: testo di presentazione", "Due righe su chi sei e dove lavori."),
      {
        type: "list", name: "colonne", label: "Le tre colonne (Real Wedding, Wedding, Eventi)", fixed: 3,
        hint: "Sono sempre tre: ogni colonna porta alla sua pagina.",
        item: (i) => [s("titolo", `home.col${i}.title`, "Titolo"), tx("testo", `home.col${i}.text`, "Testo"), s("pulsante", `home.col${i}.btn`, "Testo del pulsante")],
      },
      s("ultimiOcchiello", "home.latest.kicker", "Ultimi matrimoni: scritta piccola", "Es. Appena sposati"),
      s("ultimiTitolo", "home.latest.title", "Ultimi matrimoni: titolo"),
      tx("ultimiTesto", "home.latest.lead", "Ultimi matrimoni: introduzione", "I matrimoni mostrati qui sono quelli con la spunta Novità nella sezione Matrimoni."),
      s("citazioneOcchiello", "home.quote.kicker", "Citazione: scritta piccola"),
      s("citazioneTitolo", "home.quote.title", "Citazione: titolo"),
      tx("citazioneTesto", "home.quote.text", "Citazione: testo", "Le virgolette scrivile tu, es. “Ogni coppia è unica...”"),
      img("citazioneImmagine", "Citazione: foto di sfondo"),
      img("chiSonoFoto", "Anteprima Chi sono: foto grande", "Il tuo ritratto. Meglio verticale."),
      img("chiSonoFotoPiccola", "Anteprima Chi sono: foto piccola sovrapposta"),
      s("chiSonoPulsante", "home.about.btn", "Anteprima Chi sono: testo del pulsante"),
      s("portfolioOcchiello", "home.pf.kicker", "Portfolio: scritta piccola"),
      s("portfolioTitolo", "home.pf.title", "Portfolio: titolo"),
      s("serviziOcchiello", "home.svc.kicker", "Servizi: scritta piccola"),
      s("serviziTitolo", "home.svc.title", "Servizi: titolo", "Le tre schede dei servizi si modificano in Wedding e servizi."),
      img("eventiImmagine", "Fascia Eventi: foto di sfondo", "Il testo della fascia si modifica nella pagina Eventi (titolo e testo finali)."),
      s("instagramOcchiello", "home.ig.kicker", "Instagram: scritta sopra le foto"),
      { type: "imglist", name: "instagram", label: "Instagram: le sei foto", fixed: 6, hint: "Sei foto quadrate o quasi: cliccandole si apre il tuo profilo Instagram." },
    ],
  },

  /* ------------------------------------------------------------------ CHI SONO */
  {
    file: "chi-sono",
    label: "Chi sono",
    fields: [
      t2("titolo", "about.hero.title", "Titolo sulla foto in alto", "La seconda riga compare in corsivo."),
      img("testata", "Foto in alto"),
      img("ritratto", "Il tuo ritratto", "Verticale: si vede intero accanto al testo."),
      s("occhiello", "about.story.kicker", "Scritta piccola sopra il testo", "Es. La mia storia"),
      tx("paragrafo1", "about.p1", "Primo paragrafo"),
      tx("paragrafo2", "about.p2", "Secondo paragrafo"),
      tx("paragrafo3", "about.p3", "Terzo paragrafo"),
      num("anniEventi", "Numero: anni di eventi", "Compare grande, con la scritta qui sotto. Es. 25"),
      s("anniEventiTesto", "stat.events", "Scritta sotto il primo numero", "Es. anni di eventi"),
      num("anniMatrimoni", "Numero: anni di matrimoni", "Es. 10"),
      s("anniMatrimoniTesto", "stat.weddings", "Scritta sotto il secondo numero"),
      num("lingue", "Numero: lingue", "Es. 3"),
      s("lingueTesto", "stat.langs", "Scritta sotto il terzo numero"),
      img("banda", "Foto della fascia finale"),
    ],
  },

  /* ------------------------------------------------------------------ WEDDING */
  {
    file: "wedding",
    label: "Wedding e servizi",
    description: "La pagina Wedding e le tre schede dei servizi, che compaiono anche in home.",
    fields: [
      t2("titolo", "wed.hero.title", "Titolo sulla foto in alto", "La seconda riga compare in corsivo."),
      img("testata", "Foto in alto"),
      img("foto", "Foto accanto al testo"),
      s("esperienzaOcchiello", "wed.exp.kicker", "Scritta piccola sopra il testo", "Es. 10 anni di esperienza"),
      tx("esperienzaTesto", "wed.exp.p", "Testo di presentazione"),
      s("serviziOcchiello", "wed.svc.kicker", "Servizi: scritta piccola"),
      {
        type: "list", name: "servizi", label: "I quattro servizi", fixed: 4,
        item: (i) => [s("titolo", `wed.s${i}.t`, "Titolo"), tx("testo", `wed.s${i}.p`, "Testo"), s("etichetta", `wed.s${i}.m`, "Etichetta piccola", "Es. Full planning")],
      },
      {
        type: "list", name: "schede", label: "Le tre schede dei servizi (anche in home)", fixed: 3,
        item: (i) => [
          s("titolo", `svc.c${i}.title`, "Titolo"),
          s("sottotitolo", `svc.c${i}.lead`, "Sottotitolo"),
          { type: "voci", name: "voci", label: "Voci dell'elenco (una per riga)", key: (j) => `svc.c${i}.i${j}`, hint: "Scrivi una voce per riga, andando a capo. Es. Menù e catering" },
        ],
      },
      s("finaleTitolo", "wed.cta.title", "Fascia finale: titolo"),
      tx("finaleTesto", "wed.cta.text", "Fascia finale: testo"),
      img("banda", "Fascia finale: foto di sfondo"),
    ],
  },

  /* ------------------------------------------------------------------ EVENTI */
  {
    file: "eventi",
    label: "Eventi",
    fields: [
      t2("titolo", "ev.hero.title", "Titolo sulla foto in alto", "La seconda riga compare in corsivo."),
      img("testata", "Foto in alto"),
      img("foto", "Foto accanto al testo"),
      s("introOcchiello", "ev.intro.kicker", "Scritta piccola sopra il testo"),
      tx("introTesto", "ev.intro.p", "Testo di presentazione"),
      s("serviziOcchiello", "ev.svc.kicker", "Servizi: scritta piccola"),
      s("serviziTitolo", "ev.svc.title", "Servizi: titolo"),
      {
        type: "list", name: "servizi", label: "I quattro servizi", fixed: 4,
        item: (i) => [s("titolo", `ev.s${i}.t`, "Titolo"), tx("testo", `ev.s${i}.p`, "Testo"), s("etichetta", `ev.s${i}.m`, "Etichetta piccola")],
      },
      s("finaleTitolo", "ev.cta.title", "Titolo della fascia (qui e in home)"),
      tx("finaleTesto", "ev.cta.text", "Testo della fascia (qui e in home)"),
      img("banda", "Fascia finale: foto di sfondo"),
    ],
  },

  /* ------------------------------------------------------------------ PAGINA REAL WEDDING */
  {
    file: "portfolio",
    label: "Pagina Real Wedding",
    description: "La pagina con l'elenco dei matrimoni. I singoli matrimoni si modificano nella sezione Matrimoni.",
    fields: [
      t2("titolo", "pf.title", "Titolo sulla foto in alto"),
      img("testata", "Foto in alto"),
      tx("testo", "rw.text", "Testo introduttivo"),
      img("banda", "Fascia finale: foto di sfondo"),
    ],
  },

  /* ------------------------------------------------------------------ FAQ */
  {
    file: "faq",
    label: "Domande frequenti",
    description: "Le domande compaiono nella pagina FAQ divise per tema e vengono lette anche da Google e dagli assistenti AI: rispondi in modo diretto, con numeri e fatti.",
    fields: [
      t2("titolo", "faq.title", "Titolo sulla foto in alto"),
      img("testata", "Foto in alto"),
      tx("introduzione", "faq.lead", "Introduzione"),
      s("altreDomande", "faq.more", "Frase in fondo alla pagina", "Es. Hai altre domande?"),
      {
        type: "faq", name: "domande", label: "Domande",
        hint: "Puoi aggiungere, togliere e riordinare le domande. Se la risposta è vuota la domanda non compare.",
      },
    ],
  },

  /* ------------------------------------------------------------------ RECENSIONI */
  {
    file: "recensioni",
    label: "Recensioni",
    description: "Le recensioni degli sposi in home. Copia solo recensioni vere, con il permesso di chi le ha scritte.",
    fields: [
      s("occhiello", "rev.kicker", "Scritta piccola sopra il titolo"),
      s("titolo", "rev.title", "Titolo"),
      { type: "recensioni", name: "recensioni", label: "Recensioni", hint: "Ne servono tre: in home se ne vedono tre affiancate." },
      s("link", null, "Link alle recensioni su Matrimonio.com", "Es. https://www.matrimonio.com/wedding-planner/love-is-love--e167505/opinioni", { same: true }),
      s("linkTesto", "rev.more", "Testo del link"),
    ],
  },

  /* ------------------------------------------------------------------ PAGINA CONTATTI */
  {
    file: "contatti",
    label: "Pagina Contatti",
    fields: [
      t2("titolo", "contact.title", "Titolo (sulla foto e nella sezione contatti della home)"),
      img("testata", "Foto in alto"),
      s("occhiello", "contact.kicker", "Scritta piccola sopra il testo"),
      tx("testo", "contact.lead", "Testo"),
      s("vieni", "ct.visit", "Scritta sopra la mappa", "Es. Vieni a trovarmi"),
    ],
  },

  /* ------------------------------------------------------------------ DATI DELL'ATTIVITÀ */
  {
    file: "attivita",
    label: "Contatti, orari e social",
    description: "Compaiono in tutto il sito: footer, pagina Contatti, pulsante WhatsApp e dati per Google. Controlla bene prima di salvare.",
    fields: [
      s("telefono", null, "Telefono", "Con prefisso, come vuoi che si legga. Es. +39 338 7441562", { same: true }),
      s("whatsapp", null, "Numero WhatsApp", "Solo cifre con il prefisso internazionale, senza + né spazi. Es. 393387441562", { same: true }),
      s("email", null, "Email", "Es. marylongoweddingplanner@gmail.com", { same: true }),
      s("via", null, "Indirizzo: via e numero", "Es. Via Pistoia 8", { same: true }),
      s("cap", null, "Indirizzo: CAP", "Es. 73100", { same: true }),
      s("citta", null, "Indirizzo: città", "Es. Lecce", { same: true }),
      s("piva", null, "Partita IVA", "Es. 03623540755", { same: true }),
      s("orariFeriali", "foot.hours.week", "Orari: giorni feriali", "Es. Da lunedì a venerdì, dalle 9:00 alle 18:30"),
      s("orariSabato", "foot.hours.sat", "Orari: sabato", "Es. Sabato, dalle 9:00 alle 13:30"),
      s("instagram", null, "Link Instagram", "Es. https://www.instagram.com/mary_longo_wp/", { same: true }),
      s("facebook", null, "Link Facebook", "Es. https://www.facebook.com/marylongowp", { same: true }),
      s("matrimoniocom", null, "Link Matrimonio.com", "La tua scheda su Matrimonio.com.", { same: true }),
    ],
  },

  /* ------------------------------------------------------------------ PAGINA GUIDE */
  {
    file: "guide-pagina",
    label: "Pagina Guide",
    description: "La pagina con l'elenco delle guide. Le singole guide si modificano nella sezione Guide.",
    fields: [
      t2("titolo", "guide.h1", "Titolo sulla foto in alto"),
      img("testata", "Foto in alto"),
      tx("introduzione", "guide.lead", "Introduzione"),
      s("homeTitolo", "guide.teaserTitle", "Titolo della sezione guide in home", "Es. Prima di iniziare: le guide"),
      img("banda", "Fascia finale: foto di sfondo"),
      s("seoTitolo", "guide.title", "Titolo per Google (massimo 60 caratteri)"),
      tx("seoDescrizione", "guide.desc", "Descrizione per Google (massimo 155 caratteri)"),
    ],
  },

  /* ------------------------------------------------------------------ SEO */
  {
    file: "seo",
    label: "Titoli e descrizioni per Google",
    description: "Il titolo e la descrizione che compaiono nei risultati di Google per ogni pagina. Titolo massimo 60 caratteri, descrizione massimo 155.",
    fields: [
      ...[
        ["home", "Home"], ["about", "Chi sono"], ["wed", "Wedding"], ["ev", "Eventi"],
        ["pf", "Real Wedding"], ["faq", "Domande frequenti"], ["ct", "Contatti"],
      ].flatMap(([k, l]) => [s(`${k}Titolo`, `${k}.metaTitle`, `${l}: titolo per Google`), tx(`${k}Descrizione`, `${k}.metaDesc`, `${l}: descrizione per Google`)]),
      img("social", "Immagine per i social", "Compare quando qualcuno condivide il sito su WhatsApp o Facebook. Orizzontale."),
    ],
  },
];

/* immagini del sito (content/immagini) e da dove le prende il build */
const IMAGES_DIR = "content/immagini";
const IMAGES_PUBLIC = "/immagini";

module.exports = { FILES, IMAGES_DIR, IMAGES_PUBLIC };
