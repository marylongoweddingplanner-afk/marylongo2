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
   orari  ore di apertura: il sito compone da solo le frasi nelle quattro lingue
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
    description: "La prima pagina che si vede aprendo il sito.",
    fields: [
      s("heroOcchiello", "home.hero.kicker", "Riga sopra il titolo grande", "È il titolo che legge Google: tieni dentro le parole wedding planner, Lecce e Salento. Es. Wedding planner a Lecce e nel Salento · Puglia"),
      s("heroTitolo", "home.hero.s1", "Titolo grande sulla foto", "Es. Il matrimonio dei vostri sogni"),
      tx("heroSottotitolo", "home.hero.sub", "Frase sotto il titolo"),
      img("heroImmagine", "Foto grande in alto", "Meglio orizzontale e luminosa: è la prima cosa che si vede."),
      s("benvenutoOcchiello", "home.welcome.kicker", "Benvenuto: piccola scritta sopra il nome", "Es. Benvenuti"),
      tx("benvenutoTesto", "home.welcome.lead", "Benvenuto: testo di presentazione", "Due righe su chi sei e dove lavori."),
      {
        type: "list", name: "colonne", label: "I tre riquadri (Real Wedding, Wedding, Eventi)", fixed: 3,
        hint: "Premi su un riquadro per aprirlo. Sono sempre tre.",
        item: (i) => [s("titolo", `home.col${i}.title`, "Titolo"), tx("testo", `home.col${i}.text`, "Testo"), s("pulsante", `home.col${i}.btn`, "Testo del pulsante")],
      },
      s("ultimiOcchiello", "home.latest.kicker", "Ultimi matrimoni: scritta piccola", "Es. Appena sposati"),
      s("ultimiTitolo", "home.latest.title", "Ultimi matrimoni: titolo", "Qui compaiono da soli i primi due matrimoni dell'elenco Matrimoni."),
      tx("ultimiTesto", "home.latest.lead", "Ultimi matrimoni: introduzione", undefined),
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
      s("serviziTitolo", "home.svc.title", "Servizi: titolo", "I tre servizi si cambiano nella pagina Wedding."),
      img("eventiImmagine", "Fascia Eventi: foto di sfondo", "Il testo si cambia nella pagina Eventi."),
      s("instagramOcchiello", "home.ig.kicker", "Instagram: scritta sopra le foto"),
      { type: "imglist", name: "instagram", label: "Instagram: le sei foto", fixed: 6, hint: "Premi su una foto per cambiarla. Sono sempre sei." },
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
      num("anniEventi", "Da quanti anni organizzi eventi?", "Solo il numero. Es. 25"),
      s("anniEventiTesto", "stat.events", "Scritta sotto il primo numero", "Es. anni di eventi"),
      num("anniMatrimoni", "Da quanti anni organizzi matrimoni?", "Solo il numero. Es. 10"),
      s("anniMatrimoniTesto", "stat.weddings", "Scritta sotto il secondo numero"),
      num("lingue", "Quante lingue parli?", "Solo il numero. Es. 3"),
      s("lingueTesto", "stat.langs", "Scritta sotto il terzo numero"),
      img("banda", "Foto della fascia finale"),
    ],
  },

  /* ------------------------------------------------------------------ WEDDING */
  {
    file: "wedding",
    label: "Wedding",
    description: "La pagina Wedding, con i servizi.",
    fields: [
      t2("titolo", "wed.hero.title", "Titolo sulla foto in alto", "La seconda riga compare in corsivo."),
      img("testata", "Foto in alto"),
      img("foto", "Foto accanto al testo"),
      s("esperienzaOcchiello", "wed.exp.kicker", "Scritta piccola sopra il testo", "Es. 10 anni di esperienza. Ricordati di aggiornare gli anni."),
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
    label: "Real Wedding",
    description: "La pagina con tutti i matrimoni. Per cambiare un matrimonio vai in Matrimoni.",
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
    description: "Le domande che ti fanno gli sposi, con le tue risposte.",
    fields: [
      {
        type: "faq", name: "domande", label: "Le domande",
        hint: "Premi su una domanda per aprirla. Per scriverne una nuova premi Aggiungi domanda. Se la risposta è vuota, la domanda non si vede sul sito.",
      },
      t2("titolo", "faq.title", "Titolo sulla foto in alto"),
      tx("introduzione", "faq.lead", "Frase in cima alla pagina"),
      img("testata", "Foto in alto alla pagina"),
      s("altreDomande", "faq.more", "Frase in fondo alla pagina", "Es. Hai altre domande?"),
    ],
  },

  /* ------------------------------------------------------------------ RECENSIONI */
  {
    file: "recensioni",
    label: "Recensioni",
    description: "Le recensioni degli sposi nella prima pagina del sito.",
    fields: [
      { type: "recensioni", name: "recensioni", label: "Le recensioni", hint: "Premi su un nome per aprire la recensione. Meglio tenerne tre o sei: sul sito sono in file da tre." },
      s("occhiello", "rev.kicker", "Scritta piccola sopra il titolo"),
      s("titolo", "rev.title", "Titolo"),
      s("link", null, "Link alle recensioni su Matrimonio.com", "Es. https://www.matrimonio.com/wedding-planner/love-is-love--e167505/opinioni", { same: true }),
      s("linkTesto", "rev.more", "Testo del link"),
    ],
  },

  /* ------------------------------------------------------------------ PAGINA CONTATTI */
  {
    file: "contatti",
    label: "Contatti",
    description: "I testi della pagina Contatti. Telefono, email e orari si cambiano nella voce Telefono e orari.",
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
    label: "Telefono, email e orari",
    description: "Li cambi qui una volta sola e si aggiornano in tutto il sito.",
    fields: [
      s("telefono", null, "Telefono (è anche il numero di WhatsApp)", "Es. +39 338 7441562", { same: true }),
      s("email", null, "Email che si vede sul sito", "Se la cambi, le richieste del modulo continuano ad arrivare a quella di prima: scrivici e cambiamo anche quella.", { same: true }),
      { type: "orari", name: "orari", label: "Orari" },
      s("via", null, "Via e numero", "Es. Via Pistoia 8", { same: true }),
      s("cap", null, "CAP", "Es. 73100", { same: true }),
      s("citta", null, "Città", "Es. Lecce", { same: true }),
      s("instagram", null, "Pagina Instagram (link)", undefined, { same: true }),
      s("facebook", null, "Pagina Facebook (link)", undefined, { same: true }),
      s("matrimoniocom", null, "Pagina su Matrimonio.com (link)", undefined, { same: true }),
      s("piva", null, "Partita IVA", undefined, { same: true }),
    ],
  },

  /* ------------------------------------------------------------------ PAGINA GUIDE */
  {
    file: "guide-pagina",
    label: "Guide",
    description: "La pagina con l'elenco delle guide. Per cambiare una guida vai in Guide per gli sposi.",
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

/* Campi che Mary non vede: scritte piccole di contorno e testi per Google. Nel pannello sono "hidden":
   il valore resta nel file e il sito lo usa, ma non si può cambiare per sbaglio. "elenco.campo" per i sottocampi. */
const NASCOSTI = {
  home: ["heroOcchiello", "benvenutoOcchiello", "colonne.pulsante", "ultimiOcchiello", "citazioneOcchiello", "chiSonoPulsante", "portfolioOcchiello", "serviziOcchiello", "instagramOcchiello"],
  "chi-sono": ["occhiello", "anniEventiTesto", "anniMatrimoniTesto", "lingueTesto"],
  wedding: ["serviziOcchiello", "servizi.etichetta"],
  eventi: ["introOcchiello", "serviziOcchiello", "servizi.etichetta"],
  faq: ["titolo", "altreDomande"],
  recensioni: ["occhiello", "titolo", "link", "linkTesto"],
  contatti: ["occhiello", "vieni"],
  attivita: ["piva"],
  "guide-pagina": ["seoTitolo", "seoDescrizione"],
};

/* immagini del sito (content/immagini) e da dove le prende il build */
const IMAGES_DIR = "content/immagini";
const IMAGES_PUBLIC = "/immagini";

module.exports = { FILES, NASCOSTI, IMAGES_DIR, IMAGES_PUBLIC };
