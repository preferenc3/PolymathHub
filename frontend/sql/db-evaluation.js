(() => {
  'use strict';

  const E = window.DbNormEngine;
  const $ = id => document.getElementById(id);
  const STORAGE_KEY = 'polymath_db_eval_progress_v1';

  const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[ch]));

  function applyDeviceTheme() {
    try {
      const theme = localStorage.getItem('polymath_appearance');
      if (theme) document.documentElement.dataset.theme = theme;
      else delete document.documentElement.dataset.theme;
    } catch {}
  }
  applyDeviceTheme();
  window.addEventListener('pageshow', applyDeviceTheme);
  window.addEventListener('storage', event => {
    if (!event.key || event.key === 'polymath_appearance') applyDeviceTheme();
  });

  function loadProgress() {
    try {
      const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
      return {
        mastered: Array.isArray(parsed.mastered) ? parsed.mastered.filter(x => typeof x === 'string') : [],
        checklist: Array.isArray(parsed.checklist) ? parsed.checklist.filter(x => typeof x === 'string') : []
      };
    } catch {
      return { mastered: [], checklist: [] };
    }
  }

  let progress = loadProgress();
  function saveProgress() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {}
    updateProgressBadge();
  }

  function toast(msg) {
    const el = $('eval-toast');
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => { el.hidden = true; }, 3500);
  }

  // =========================================================================
  // DATE PENTRU EXERCIȚII NOI DE TIP EVALUARE
  // =========================================================================
  const EXERCISES = [
    {
      id: 'ex-ea-service',
      category: 'ea',
      categoryLabel: 'Ex. 1 · EA & Relațional',
      title: 'Service Auto (Client – Mașină – Reparație)',
      promptHtml: `Un service auto înregistrează clienți (<code>cod_client</code> unic, nume, telefon), mașini (<code>nr_inmatriculare</code> unic, marcă, an) și reparații (<code>cod_reparatie</code> unic, dată, descriere, cost). Un client poate deține zero sau mai multe mașini; fiecare mașină aparține exact unui client. O mașină poate avea zero sau mai multe reparații; fiecare reparație aparține exact unei mașini.`,
      question: 'Ce cardinalitate are legătura dintre CLIENT și MASINA (din ambele sensuri)?',
      type: 'choice',
      options: [
        'CLIENT (0,N) — deține — (1,1) MASINA',
        'CLIENT (1,N) — deține — (0,1) MASINA',
        'CLIENT (0,N) — deține — (0,N) MASINA',
        'CLIENT (1,1) — deține — (0,N) MASINA'
      ],
      correctIndex: 0,
      hint: 'Un client poate să nu aibă încă mașină (0,N); fiecare mașină aparține exact unui client (1,1).',
      solutionHtml: `
        <p><strong>Asocieri EA:</strong></p>
        <ul>
          <li><code>CLIENT (0,N) ── deține ── (1,1) MASINA</code></li>
          <li><code>MASINA (0,N) ── necesită ── (1,1) REPARATIE</code></li>
        </ul>
        <p><strong>Model relațional (conform convenției cursului cu tabele pentru asocieri sau FK direct):</strong></p>
        <div class="eval-schema-block">CLIENT(<span class="pk">cod_client</span>, nume, telefon)
MASINA(<span class="pk">nr_inmatriculare</span>, marca, an)
REPARATIE(<span class="pk">cod_reparatie</span>, data, descriere, cost)
DETINE(<span class="pkfk">nr_inmatriculare</span> → MASINA, <span class="fk">cod_client</span> → CLIENT)
NECESITA(<span class="pkfk">cod_reparatie</span> → REPARATIE, <span class="fk">nr_inmatriculare</span> → MASINA)</div>
        <p><em>Notă:</em> Dacă păstrăm tabelele de asociere <code>DETINE</code> și <code>NECESITA</code> ca în convenția cursului, punem PK pe partea „1” (<code>nr_inmatriculare</code>, respectiv <code>cod_reparatie</code>) ca să păstrăm unicitatea 1:N. Fără tabele asociative, <code>cod_client</code> devine FK NOT NULL în <code>MASINA</code>, iar <code>nr_inmatriculare</code> FK NOT NULL în <code>REPARATIE</code>.</p>`
    },
    {
      id: 'ex-ea-biblioteca',
      category: 'ea',
      categoryLabel: 'Ex. 1 · EA & Relațional',
      title: 'Bibliotecă Universitară (Împrumuturi repetate)',
      promptHtml: `O bibliotecă are cărți (<code>id_carte</code>, titlu, autor) și cititori (<code>id_cititor</code>, nume, grupă). Un cititor poate împrumuta mai multe cărți sau niciuna; o carte poate fi împrumutată de mai multe ori, <strong>inclusiv de același cititor la date diferite</strong>. Pentru fiecare împrumut se rețin <code>data_imprumut</code> și <code>data_returnare</code> (necunoscută până la restituire).`,
      question: 'De ce (id_cititor, id_carte) NU poate fi cheia primară în IMPRUMUT și ce cheie folosim?',
      type: 'choice',
      options: [
        'Aceeași pereche (cititor, carte) se poate repeta la date diferite; folosim id_imprumut PK (sau includem data_imprumut) și data_returnare NULL',
        'Deoarece o carte nu poate avea FK în IMPRUMUT',
        'Folosim (id_cititor) ca PK unică în IMPRUMUT',
        'data_returnare trebuie să fie PK'
      ],
      correctIndex: 0,
      hint: 'Verifică ce se întâmplă dacă Ana împrumută aceeași carte în octombrie și în noiembrie.',
      solutionHtml: `
        <div class="eval-schema-block">CARTE(<span class="pk">id_carte</span>, titlu, autor)
CITITOR(<span class="pk">id_cititor</span>, nume, grupa)
IMPRUMUT(<span class="pk">id_imprumut</span>, <span class="fk">id_cititor</span> NOT NULL → CITITOR,
         <span class="fk">id_carte</span> NOT NULL → CARTE, data_imprumut, data_returnare NULL)</div>
        <p>Cardinalitate: <code>CITITOR (0,N) ↔ (1,1) IMPRUMUT</code> și <code>CARTE (0,N) ↔ (1,1) IMPRUMUT</code>. <code>data_returnare</code> este <code>NULL</code> cât timp cartea este încă împrumutată.</p>`
    },
    {
      id: 'ex-ea-clinica',
      category: 'ea',
      categoryLabel: 'Ex. 1 · EA & Relațional',
      title: 'Clinică Medicală (Nr. bon local + Medic opțional)',
      promptHtml: `O clinică are cabinete (<code>cod_cabinet</code> unic, etaj), medici (<code>cod_medic</code> unic, nume, specialitate) și pacienți (<code>id_pacient</code> unic, nume, telefon UNIQUE). În fiecare cabinet, fișele de triaj primesc un <code>nr_fisa</code> care începe de la 1 în fiecare cabinet (fișa nr. 1 există în fiecare cabinet). O programare aparține obligatoriu unui pacient și poate să nu aibă încă medic atribuit la momentul înregistrării.`,
      question: 'Care este cheia primară a entității FISA_TRIAJ? Scrie forma (cod_cabinet, nr_fisa).',
      type: 'text',
      accepted: ['(cod_cabinet, nr_fisa)', 'cod_cabinet, nr_fisa', '(cod_cabinet,nr_fisa)'],
      hint: 'Este exact aceeași capcană ca la PREPARAT din Evaluarea nr. 1 (numerotare locală).',
      solutionHtml: `
        <div class="eval-schema-block">CABINET(<span class="pk">cod_cabinet</span>, etaj)
FISA_TRIAJ(<span class="pkfk">cod_cabinet</span> → CABINET, <span class="pk">nr_fisa</span>, data, observatii)
PACIENT(<span class="pk">id_pacient</span>, nume, telefon UNIQUE)
MEDIC(<span class="pk">cod_medic</span>, nume, specialitate)
PROGRAMARE(<span class="pk">id_prog</span>, data_ora, <span class="fk">id_pacient</span> NOT NULL → PACIENT,
           <span class="fk">cod_medic</span> NULL → MEDIC, <span class="fk">cod_cabinet</span>, <span class="fk">nr_fisa</span>)</div>
        <p><code>PROGRAMARE</code> are <code>cod_medic NULL</code> (cardinalitate <code>(0,1)</code> spre medic), iar legătura spre <code>FISA_TRIAJ</code> cere FK compusă <code>(cod_cabinet, nr_fisa)</code>.</p>`
    },
    {
      id: 'ex-norm-sportiv',
      category: 'norm',
      categoryLabel: 'Ex. 2 · Normalizare 3FN ≠ FNBC',
      title: 'Sportiv – Club – Sport – Antrenor (Cazul complet 3FN ≠ FNBC)',
      promptHtml: `Fie relația <code>R(Cod_sportiv, Nume_sportiv, Cod_club, Oras_club, Cod_sport, Denumire_sport, Cod_antrenor)</code> cu regulile: <code>Cod_sportiv → Nume_sportiv, Cod_club</code>; <code>Cod_club → Oras_club</code>; <code>Cod_sport → Denumire_sport</code>; <code>(Cod_sportiv, Cod_sport) → Cod_antrenor</code>; <code>Cod_antrenor → Cod_sport</code> (fiecare antrenor antrenează un singur sport).`,
      question: 'După 3FN, tabelul ASOCIERE(Cod_sportiv, Cod_sport, Cod_antrenor) este în 3FN, dar NU în FNBC. Cum se descompune corect în FNBC?',
      type: 'choice',
      options: [
        'ANTRENOR(Cod_antrenor PK, Cod_sport FK) și SPORTIV_ANTRENOR(Cod_sportiv PK/FK, Cod_antrenor PK/FK)',
        'SPORTIV(Cod_sportiv PK, Cod_antrenor) și SPORT(Cod_sport PK, Cod_antrenor)',
        'Este deja în FNBC, nu se mai descompune',
        'Separăm ORAS(Oras_club PK, Cod_club)'
      ],
      correctIndex: 0,
      hint: 'În Cod_antrenor → Cod_sport, determinantul Cod_antrenor trebuie să devină cheie în propriul tabel.',
      solutionHtml: `
        <p><strong>Chei candidate inițiale:</strong> <code>(Cod_sportiv, Cod_sport)</code> și <code>(Cod_sportiv, Cod_antrenor)</code>.</p>
        <p><strong>2FN:</strong> <code>SPORTIV(Cod_sportiv PK, Nume_sportiv, Cod_club, Oras_club)</code>, <code>SPORT(Cod_sport PK, Denumire_sport)</code>, <code>ASOCIERE(Cod_sportiv PK/FK, Cod_sport PK/FK, Cod_antrenor)</code>.</p>
        <p><strong>3FN:</strong> separăm <code>CLUB(<span class="pk">Cod_club</span>, Oras_club)</code>; în <code>SPORTIV</code> rămâne <span class="fk">Cod_club</span> FK. Celelalte rămân.</p>
        <p><strong>FNBC:</strong> în <code>ASOCIERE</code>, dependența <code>Cod_antrenor → Cod_sport</code> încalcă FNBC (Cod_antrenor nu e supercheie, deși Cod_sport e prim). Descompunem în:</p>
        <div class="eval-schema-block">ANTRENOR(<span class="pk">Cod_antrenor</span>, <span class="fk">Cod_sport</span> → SPORT)
SPORTIV_ANTRENOR(<span class="pkfk">Cod_sportiv</span> → SPORTIV, <span class="pkfk">Cod_antrenor</span> → ANTRENOR)</div>
        <p><em>Compromis:</em> această descompunere FNBC nu mai verifică direct într-un singur tabel regula <code>(Cod_sportiv, Cod_sport) → Cod_antrenor</code> (un singur antrenor per sport pentru același sportiv); ea se asigură printr-o constrângere suplimentară.</p>`
    },
    {
      id: 'ex-norm-comenzi',
      category: 'norm',
      categoryLabel: 'Ex. 2 · Anomalii & Normalizare',
      title: 'Comenzi – Client – Produs – Preț curent',
      promptHtml: `Tabelul 1FN <code>COMENZI_BRUTE(Nr_comanda, Cod_client, Nume_client, Cod_produs, Denumire_produs, Pret_curent, Cantitate)</code> conține rândurile: <code>(C01, CL1, Ana, P1, Tastatură, 300, 1)</code>, <code>(C01, CL1, Ana, P2, Mouse, 150, 2)</code>, <code>(C02, CL2, Ion, P1, Tastatură, 300, 1)</code>, <code>(C03, CL1, Ana, P3, Monitor, 2500, 1)</code>.`,
      question: 'De ce repetarea prețului 300 pentru P1 în C01 și C02 creează o anomalie de modificare?',
      type: 'choice',
      options: [
        'Dacă modificăm prețul curent al lui P1 doar pe un rând, baza va conține valori contradictorii despre același preț curent',
        'Pentru că Ana se supără dacă vede alt preț',
        'Pentru că un client nu poate comanda de două ori',
        'Este o anomalie de adăugare, nu de modificare'
      ],
      correctIndex: 0,
      hint: 'Distincție cheie: aici coloana este prețul CURENT al produsului, nu prețul istoric de la momentul comenzii.',
      solutionHtml: `
        <ul>
          <li><strong>Anomalie de adăugare:</strong> nu putem adăuga un produs nou (ex. P4) încă necomandat, pentru că lipsesc comanda/clientul/cantitatea pentru un rând complet.</li>
          <li><strong>Anomalie de modificare:</strong> prețul curent P1 trebuie modificat în toate rândurile cu P1; omiterea unuia produce contradicție.</li>
          <li><strong>Anomalie de eliminare:</strong> ștergerea rândului 2 (<code>C01, P2</code>) pierde singura informație despre <code>Mouse (150)</code>, deși Ana și C01 rămân.</li>
        </ul>
        <div class="eval-schema-block">CLIENT(<span class="pk">Cod_client</span>, Nume_client)
PRODUS(<span class="pk">Cod_produs</span>, Denumire_produs, Pret_curent)
COMANDA(<span class="pk">Nr_comanda</span>, <span class="fk">Cod_client</span> → CLIENT)
LINIE_COMANDA(<span class="pkfk">Nr_comanda</span> → COMANDA, <span class="pkfk">Cod_produs</span> → PRODUS, Cantitate)</div>`
    },
    {
      id: 'ex-norm-colete',
      category: 'norm',
      categoryLabel: 'Ex. 2 · Normalizare',
      title: 'Colete și Expeditori (Capcana cheii compuse inutile)',
      promptHtml: `O firmă de curierat are tabelul <code>COLET_BRUT(Cod_colet, Greutate, Data_expediere, Cod_expeditor, Nume_expeditor, Telefon_expeditor)</code>. Fiecare colet are un <code>Cod_colet</code> unic global și un singur expeditor.`,
      question: 'Ce cheie primară alegem și ce dependență trebuie separată pentru 3FN?',
      type: 'choice',
      options: [
        'PK este Cod_colet (simplă); separăm EXPEDITOR(Cod_expeditor PK, Nume, Telefon) și păstrăm Cod_expeditor FK în COLET',
        'PK este (Cod_colet, Cod_expeditor) compusă',
        'Nu avem nevoie de FK spre EXPEDITOR în COLET',
        'PK este Telefon_expeditor'
      ],
      correctIndex: 0,
      hint: 'Dacă Cod_colet e unic global, nu adăuga Cod_expeditor în PK! Dar păstrează-l ca FK.',
      solutionHtml: `
        <p><strong>1FN & 2FN:</strong> deoarece <code>Cod_colet</code> este PK simplă, relația 1FN este deja în 2FN.</p>
        <p><strong>3FN:</strong> există dependența tranzitivă <code>Cod_colet → Cod_expeditor → Nume_expeditor, Telefon_expeditor</code>. Separăm:</p>
        <div class="eval-schema-block">EXPEDITOR(<span class="pk">Cod_expeditor</span>, Nume_expeditor, Telefon_expeditor)
COLET(<span class="pk">Cod_colet</span>, Greutate, Data_expediere, <span class="fk">Cod_expeditor</span> → EXPEDITOR)</div>`
    },
    {
      id: 'ex-norm-elevi',
      category: 'norm',
      categoryLabel: 'Ex. 2 · Normalizare completă',
      title: 'Elevi – Clase – Săli – Cursuri (Ghid de pregătire)',
      promptHtml: `Date neorganizate: <code>Elev 101 | Ana | Clasa A | Sala 12 | C01, C02 | SQL, Rețele | 9, 8</code>. Ipoteze: fiecare elev are o singură clasă; fiecare clasă are o singură sală de bază; fiecare curs are un titlu și un profesor; un elev are o singură notă per curs.`,
      question: 'Care tabel nou apare la trecerea de la 2FN la 3FN?',
      type: 'choice',
      options: [
        'CLASA(Clasa PK, Sala), păstrând Clasa FK în ELEV',
        'NOTA(Id_elev, Id_curs, Nota)',
        'CURS(Id_curs PK, Titlu, Profesor)',
        'ELEV_SALA(Id_elev, Sala)'
      ],
      correctIndex: 0,
      hint: 'În 2FN rămâne lanțul Id_elev → Clasa → Sala.',
      solutionHtml: `
        <p><strong>1FN:</strong> PK <code>(Id_elev, Id_curs)</code>.</p>
        <p><strong>2FN:</strong> <code>ELEV_2(Id_elev PK, Nume, Clasa, Sala)</code>, <code>CURS(Id_curs PK, Titlu, Profesor)</code>, <code>NOTA(Id_elev PK/FK, Id_curs PK/FK, Nota)</code>.</p>
        <p><strong>3FN & FNBC:</strong></p>
        <div class="eval-schema-block">CLASA(<span class="pk">Clasa</span>, Sala)
ELEV(<span class="pk">Id_elev</span>, Nume, <span class="fk">Clasa</span> → CLASA)
CURS(<span class="pk">Id_curs</span>, Titlu, Profesor)
NOTA(<span class="pkfk">Id_elev</span> → ELEV, <span class="pkfk">Id_curs</span> → CURS, Nota)</div>`
    },
    {
      id: 'ex-df-progres',
      category: 'df',
      categoryLabel: 'Ex. 3 · Dependențe & Graf',
      title: 'R(A, B, C, D, E, F, G) — Redundanțe, Graf & Normalizare',
      promptHtml: `Fie <code>R(A, B, C, D, E, F, G)</code> cu dependențele: <code>A → C, D</code>; <code>C → D</code>; <code>B → E</code>; <code>E → F</code>; <code>AB → G, E</code>.`,
      question: 'Care sunt cele două dependențe redundante și ce reguli le elimină?',
      type: 'choice',
      options: [
        'A → D (tranzitivitate din A → C și C → D) și AB → E (augmentare/descompunere din B → E)',
        'C → D și E → F',
        'AB → G și B → E',
        'A → C și C → D'
      ],
      correctIndex: 0,
      hint: 'Caută o săgeată directă peste A → C → D și un atribut din dreapta lui AB care depinde deja doar de B.',
      solutionHtml: `
        <p><strong>1. Redundante:</strong> <code>A → D</code> (din <code>A → C</code> și <code>C → D</code>, tranzitivitate) și <code>AB → E</code> (din <code>B → E</code>, augmentare cu A + descompunere).</p>
        <p><strong>2. Cheie candidată:</strong> A și B nu apar în dreapta ⇒ <code>(AB)⁺ = {A,B,C,D,E,F,G}</code> ⇒ PK unică <code>AB</code>.</p>
        <p><strong>3. Normalizare:</strong></p>
        <div class="eval-schema-block">1FN: R(A, B, C, D, E, F, G), PK = (A, B) (valori atomice)
2FN: R1(<span class="pk">A</span>, C, D), R2(<span class="pk">B</span>, E, F), R3(<span class="pkfk">A</span> → R1, <span class="pkfk">B</span> → R2, G)
3FN &amp; FNBC: R1(<span class="pk">A</span>, <span class="fk">C</span> → R_C), R_C(<span class="pk">C</span>, D),
            R2(<span class="pk">B</span>, <span class="fk">E</span> → R_E), R_E(<span class="pk">E</span>, F),
            R3(<span class="pkfk">A</span> → R1, <span class="pkfk">B</span> → R2, G)</div>`
    },
    {
      id: 'ex-df-var2',
      category: 'df',
      categoryLabel: 'Ex. 3 · Simulare Evaluare Varianta II',
      title: 'R(A, B, C, D, E, F, G, H) — Redundanțe, Închidere & 1FN–FNBC',
      promptHtml: `Fie relația universală <code>R(A, B, C, D, E, F, G, H)</code> cu: <code>DF1: A, C → G, H, D</code>; <code>DF2: A → B, E</code>; <code>DF3: B → E</code>; <code>DF4: C → D</code>; <code>DF5: D → F</code>.`,
      question: 'Care este cheia candidată unică a relației R? Scrie literele (ex: AC).',
      type: 'text',
      accepted: ['AC', 'A,C', 'A C', 'CA'],
      hint: 'Verifică ce atribute nu apar niciodată în partea dreaptă a celor 5 dependențe.',
      solutionHtml: `
        <p><strong>a) Eliminarea redundanțelor:</strong></p>
        <ul>
          <li><code>AC → D</code> este redundantă: din <code>C → D</code> prin augmentare cu A (<code>AC → AD</code>) și descompunere.</li>
          <li><code>A → E</code> este redundantă: din <code>A → B</code> și <code>B → E</code> prin tranzitivitate.</li>
        </ul>
        <p><strong>Acoperire minimală grupată:</strong> <code>AC → G, H</code>; <code>A → B</code>; <code>B → E</code>; <code>C → D</code>; <code>D → F</code>.</p>
        <p><strong>b–c) Cheia:</strong> A și C nu apar în dreapta; <code>(AC)⁺ = {A,C} → {A,C,B} → {A,C,B,E} → {A,C,B,E,D} → {A,C,B,E,D,F} → {A,C,B,E,D,F,G,H}</code>.</p>
        <p><strong>d) Normalizare:</strong></p>
        <div class="eval-schema-block">2FN: R_A(<span class="pk">A</span>, B, E), R_C(<span class="pk">C</span>, D, F), R_AC(<span class="pkfk">A</span> → R_A, <span class="pkfk">C</span> → R_C, G, H)
3FN &amp; FNBC: R_A(<span class="pk">A</span>, <span class="fk">B</span> → R_B), R_B(<span class="pk">B</span>, E),
            R_C(<span class="pk">C</span>, <span class="fk">D</span> → R_D), R_D(<span class="pk">D</span>, F),
            R_AC(<span class="pkfk">A</span> → R_A, <span class="pkfk">C</span> → R_C, G, H)</div>`
    },
    {
      id: 'ex-df-fnbc-counter',
      category: 'df',
      categoryLabel: 'Ex. 3 · Capcana 3FN vs FNBC',
      title: 'R(A, B, C) cu AB → C și C → B (Verificare explicită FNBC)',
      promptHtml: `Fie <code>R(A, B, C)</code> cu dependențele <code>AB → C</code> și <code>C → B</code>. Calculează cheile candidate și decide dacă R este în 3FN și dacă este în FNBC.`,
      question: 'Ce obții după descompunerea corectă în FNBC?',
      type: 'choice',
      options: [
        'R1(C PK, B) și R2(A PK, C PK/FK → R1)',
        'R1(A PK, B) și R2(B PK, C)',
        'Relația este deja în FNBC',
        'R1(A PK, B PK, C)'
      ],
      correctIndex: 0,
      hint: 'Separă dependența care încalcă FNBC (C → B) într-un tabel unde C este PK.',
      solutionHtml: `
        <p><strong>Chei candidate:</strong> <code>AB</code> și <code>AC</code> (deoarece <code>(AC)⁺ = {A, C, B}</code>). Toate atributele A, B, C sunt prime.</p>
        <p><strong>3FN:</strong> respectată! În <code>AB → C</code>, AB e cheie; în <code>C → B</code>, deși C nu e supercheie, <code>B</code> este atribut prim.</p>
        <p><strong>FNBC:</strong> încălcată de <code>C → B</code> pentru că <code>C</code> nu este supercheie.</p>
        <div class="eval-schema-block">FNBC: R1(<span class="pk">C</span>, B) și R2(<span class="pk">A</span>, <span class="pkfk">C</span> → R1)</div>`
    }
  ];

  // =========================================================================
  // PRESETURI PENTRU SIMULATORUL X+
  // =========================================================================
  const SIM_PRESETS = [
    {
      label: 'Evaluarea nr. 1 (Ex. 3)',
      attrs: 'A, B, C, D, E, F, G, H, I',
      fds: 'AB -> H, I, F\nA -> C, D, E\nD -> E\nB -> F\nF -> G',
      seed: 'AB'
    },
    {
      label: 'Varianta II (Ex. 3)',
      attrs: 'A, B, C, D, E, F, G, H',
      fds: 'AC -> G, H, D\nA -> B, E\nB -> E\nC -> D\nD -> F',
      seed: 'AC'
    },
    {
      label: '3FN ≠ FNBC (R(A,B,C))',
      attrs: 'A, B, C',
      fds: 'AB -> C\nC -> B',
      seed: 'AC'
    },
    {
      label: 'Exersare (A..G)',
      attrs: 'A, B, C, D, E, F, G',
      fds: 'A -> C, D\nC -> D\nB -> E\nE -> F\nAB -> G, E',
      seed: 'AB'
    },
    {
      label: 'Sportiv–Sport–Antrenor',
      attrs: 'Sportiv, Sport, Antrenor',
      fds: 'Sportiv, Sport -> Antrenor\nAntrenor -> Sport',
      seed: 'Sportiv, Antrenor'
    }
  ];

  // =========================================================================
  // SVG-URI PENTRU EVALUAREA NR. 1
  // =========================================================================
  function eval1RelationalSvg() {
    return `<div class="eval-svg-box" role="img" aria-label="Diagrama relațională a platformei de livrare mâncare cu 7 tabele și legăturile PK/FK">
      <svg viewBox="0 0 760 320" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <marker id="arrow-fk" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="currentColor"/>
          </marker>
        </defs>
        <g fill="none" stroke="currentColor" stroke-width="1.5" font-family="ui-sans-serif, system-ui, sans-serif" font-size="12">
          <!-- RESTAURANT -->
          <rect x="20" y="20" width="165" height="92" rx="8" fill="var(--paper)" stroke="var(--teal)"/>
          <text x="32" y="40" fill="var(--teal-dark)" stroke="none" font-weight="700">RESTAURANT</text>
          <line x1="20" y1="48" x2="185" y2="48" stroke="var(--line)"/>
          <text x="32" y="66" fill="var(--ink)" stroke="none" text-decoration="underline">cod_restaurant (PK)</text>
          <text x="32" y="84" fill="var(--muted)" stroke="none">denumire, oras, adresa</text>
          <text x="32" y="100" fill="var(--muted)" stroke="none">telefon</text>

          <!-- PREPARAT -->
          <rect x="20" y="185" width="185" height="112" rx="8" fill="var(--paper)" stroke="var(--teal)"/>
          <text x="32" y="205" fill="var(--teal-dark)" stroke="none" font-weight="700">PREPARAT</text>
          <line x1="20" y1="213" x2="205" y2="213" stroke="var(--line)"/>
          <text x="32" y="231" fill="var(--ink)" stroke="none" text-decoration="underline">cod_restaurant (PK/FK)</text>
          <text x="32" y="249" fill="var(--ink)" stroke="none" text-decoration="underline">nr_preparat (PK)</text>
          <text x="32" y="267" fill="var(--muted)" stroke="none">denumire, gramaj</text>
          <text x="32" y="285" fill="var(--muted)" stroke="none">pret_curent</text>

          <!-- EVALUARE -->
          <rect x="265" y="20" width="185" height="96" rx="8" fill="var(--paper)" stroke="var(--teal)"/>
          <text x="277" y="40" fill="var(--teal-dark)" stroke="none" font-weight="700">EVALUARE (N:M)</text>
          <line x1="265" y1="48" x2="450" y2="48" stroke="var(--line)"/>
          <text x="277" y="66" fill="var(--ink)" stroke="none" text-decoration="underline">cod_client (PK/FK)</text>
          <text x="277" y="84" fill="var(--ink)" stroke="none" text-decoration="underline">cod_restaurant (PK/FK)</text>
          <text x="277" y="102" fill="var(--muted)" stroke="none">nota, comentariu, data</text>

          <!-- LINIE_COMANDA -->
          <rect x="255" y="185" width="215" height="112" rx="8" fill="var(--paper)" stroke="var(--teal)"/>
          <text x="267" y="205" fill="var(--teal-dark)" stroke="none" font-weight="700">LINIE_COMANDA (N:M)</text>
          <line x1="255" y1="213" x2="470" y2="213" stroke="var(--line)"/>
          <text x="267" y="231" fill="var(--ink)" stroke="none" text-decoration="underline">nr_comanda (PK/FK)</text>
          <text x="267" y="249" fill="var(--ink)" stroke="none" text-decoration="underline">cod_restaurant, nr_prep (PK/FK)</text>
          <text x="267" y="267" fill="var(--muted)" stroke="none">cantitate</text>
          <text x="267" y="285" fill="var(--muted)" stroke="none">pret_la_comanda</text>

          <!-- CLIENT -->
          <rect x="540" y="20" width="195" height="86" rx="8" fill="var(--paper)" stroke="var(--teal)"/>
          <text x="552" y="40" fill="var(--teal-dark)" stroke="none" font-weight="700">CLIENT</text>
          <line x1="540" y1="48" x2="735" y2="48" stroke="var(--line)"/>
          <text x="552" y="66" fill="var(--ink)" stroke="none" text-decoration="underline">cod_client (PK)</text>
          <text x="552" y="84" fill="var(--muted)" stroke="none">nume, prenume, telefon (UQ)</text>

          <!-- COMANDA -->
          <rect x="520" y="132" width="220" height="106" rx="8" fill="var(--paper)" stroke="var(--teal)"/>
          <text x="532" y="152" fill="var(--teal-dark)" stroke="none" font-weight="700">COMANDA</text>
          <line x1="520" y1="160" x2="740" y2="160" stroke="var(--line)"/>
          <text x="532" y="178" fill="var(--ink)" stroke="none" text-decoration="underline">nr_comanda (PK)</text>
          <text x="532" y="196" fill="var(--muted)" stroke="none">data_ora, adresa, stare, cost</text>
          <text x="532" y="214" fill="var(--ink)" stroke="none">cod_client (FK NOT NULL)</text>
          <text x="532" y="230" fill="var(--ink)" stroke="none">cod_curier (FK NULL)</text>

          <!-- CURIER -->
          <rect x="540" y="255" width="195" height="55" rx="8" fill="var(--paper)" stroke="var(--teal)"/>
          <text x="552" y="275" fill="var(--teal-dark)" stroke="none" font-weight="700">CURIER</text>
          <text x="552" y="295" fill="var(--ink)" stroke="none" text-decoration="underline">cod_curier (PK)</text>

          <!-- Arrows -->
          <line x1="100" y1="185" x2="100" y2="115" stroke="var(--teal)" marker-end="url(#arrow-fk)"/>
          <line x1="265" y1="68" x2="188" y2="68" stroke="var(--teal)" marker-end="url(#arrow-fk)"/>
          <line x1="450" y1="62" x2="537" y2="62" stroke="var(--teal)" marker-end="url(#arrow-fk)"/>
          <line x1="255" y1="242" x2="208" y2="242" stroke="var(--teal)" marker-end="url(#arrow-fk)"/>
          <line x1="470" y1="210" x2="517" y2="188" stroke="var(--teal)" marker-end="url(#arrow-fk)"/>
          <line x1="635" y1="132" x2="635" y2="109" stroke="var(--teal)" marker-end="url(#arrow-fk)"/>
          <line x1="635" y1="238" x2="635" y2="252" stroke="var(--teal)" stroke-dasharray="4 3" marker-end="url(#arrow-fk)"/>
        </g>
      </svg>
    </div>`;
  }

  function eval3GraphSvg() {
    return `<div class="eval-svg-box" role="img" aria-label="Graful dependențelor funcționale pentru Exercițiul 3: A spre C și D spre E; B spre F spre G; (A,B) spre H și I">
      <svg viewBox="0 0 640 210" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <marker id="arrow-df" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="currentColor"/>
          </marker>
        </defs>
        <g font-family="ui-sans-serif, system-ui, sans-serif" font-size="14" font-weight="700" text-anchor="middle">
          <!-- Row 1: A -> C and A -> D -> E -->
          <circle cx="70" cy="48" r="20" fill="var(--teal-soft)" stroke="var(--teal)" stroke-width="2"/>
          <text x="70" y="53" fill="var(--ink)">A</text>
          <circle cx="240" cy="24" r="18" fill="var(--paper)" stroke="var(--line)" stroke-width="2"/>
          <text x="240" y="29" fill="var(--ink)">C</text>
          <circle cx="240" cy="72" r="18" fill="var(--paper)" stroke="var(--line)" stroke-width="2"/>
          <text x="240" y="77" fill="var(--ink)">D</text>
          <circle cx="400" cy="72" r="18" fill="var(--paper)" stroke="var(--line)" stroke-width="2"/>
          <text x="400" y="77" fill="var(--ink)">E</text>
          <line x1="90" y1="42" x2="218" y2="26" stroke="var(--teal)" stroke-width="2" marker-end="url(#arrow-df)"/>
          <line x1="90" y1="54" x2="218" y2="70" stroke="var(--teal)" stroke-width="2" marker-end="url(#arrow-df)"/>
          <line x1="258" y1="72" x2="378" y2="72" stroke="var(--teal)" stroke-width="2" marker-end="url(#arrow-df)"/>

          <!-- Row 2: B -> F -> G -->
          <circle cx="70" cy="126" r="20" fill="var(--teal-soft)" stroke="var(--teal)" stroke-width="2"/>
          <text x="70" y="131" fill="var(--ink)">B</text>
          <circle cx="240" cy="126" r="18" fill="var(--paper)" stroke="var(--line)" stroke-width="2"/>
          <text x="240" y="131" fill="var(--ink)">F</text>
          <circle cx="400" cy="126" r="18" fill="var(--paper)" stroke="var(--line)" stroke-width="2"/>
          <text x="400" y="131" fill="var(--ink)">G</text>
          <line x1="90" y1="126" x2="218" y2="126" stroke="var(--teal)" stroke-width="2" marker-end="url(#arrow-df)"/>
          <line x1="258" y1="126" x2="378" y2="126" stroke="var(--teal)" stroke-width="2" marker-end="url(#arrow-df)"/>

          <!-- Row 3: (A, B) -> H, I -->
          <rect x="34" y="162" width="72" height="34" rx="17" fill="var(--teal-soft)" stroke="var(--teal)" stroke-width="2"/>
          <text x="70" y="184" fill="var(--ink)">(A, B)</text>
          <circle cx="240" cy="172" r="17" fill="var(--paper)" stroke="var(--line)" stroke-width="2"/>
          <text x="240" y="177" fill="var(--ink)">H</text>
          <circle cx="330" cy="192" r="17" fill="var(--paper)" stroke="var(--line)" stroke-width="2"/>
          <text x="330" y="197" fill="var(--ink)">I</text>
          <line x1="106" y1="176" x2="219" y2="172" stroke="var(--teal)" stroke-width="2" marker-end="url(#arrow-df)"/>
          <line x1="106" y1="184" x2="309" y2="191" stroke="var(--teal)" stroke-width="2" marker-end="url(#arrow-df)"/>

          <!-- Redundant annotation -->
          <text x="530" y="76" fill="var(--muted)" font-size="12" font-weight="500">A → E tăiat (tranzitiv)</text>
          <text x="530" y="130" fill="var(--muted)" font-size="12" font-weight="500">AB → F tăiat (augmentare)</text>
        </g>
      </svg>
    </div>`;
  }

  // =========================================================================
  // RENDER MODE 1: GHID 1FN - FNBC
  // =========================================================================
  function renderGuide() {
    return `
      <article class="eval-card">
        <span class="eval-badge">Rezumat complet pentru telefon</span>
        <h2>1. Formele normale pe scurt: 1FN → 2FN → 3FN → FNBC</h2>
        <div class="eval-table-wrap">
          <table class="eval-table">
            <caption>Întrebarea-cheie și acțiunea la fiecare etapă</caption>
            <thead>
              <tr><th scope="col">Etapă</th><th scope="col">Ce verifici?</th><th scope="col">Cum rezolvi?</th></tr>
            </thead>
            <tbody>
              <tr>
                <td><strong>1FN</strong></td>
                <td>Există liste sau mai multe valori într-o celulă?</td>
                <td>Un rând per pereche (ex. student–disciplină); valori atomice; stabilești <strong>PK</strong> și scrii <strong>ipotezele</strong>.</td>
              </tr>
              <tr>
                <td><strong>2FN</strong></td>
                <td>Dacă PK e compusă, depinde un atribut neprim doar de o parte a cheii?</td>
                <td>Scoți dependențele parțiale în tabele separate (ex. <code>STUDENT_2</code>, <code>DISCIPLINA</code>) și păstrezi <strong>PK/FK</strong> în tabelul asociativ.</td>
              </tr>
              <tr>
                <td><strong>3FN</strong></td>
                <td>Există o dependență tranzitivă <code>Cheie → Necheie₁ → Necheie₂</code>?</td>
                <td>Scoți <code>Necheie₁ → Necheie₂</code> în tabel propriu (ex. <code>GRUPA(Grupa PK, Specialitate)</code>) și păstrezi <code>Necheie₁</code> ca <strong>FK</strong>.</td>
              </tr>
              <tr>
                <td><strong>FNBC</strong></td>
                <td>Pentru <em>orice</em> <code>X → Y</code> netrivială, <code>X</code> este supercheie?</td>
                <td>Dacă nu (chiar dacă <code>Y</code> e atribut prim!), separi <code>(X PK, Y)</code> și <code>(Rest + X PK/FK)</code>.</td>
              </tr>
            </tbody>
          </table>
        </div>
        <div class="eval-callout warn">
          <strong>Capcane frecvente de evitat la evaluare:</strong>
          <ul>
            <li>Calculul închiderii <code>(AB)⁺</code> <strong>demonstrează cheia</strong>, NU este etapa 1FN!</li>
            <li>La 3FN, NU șterge coloana-punte (ex. <code>Grupa</code>) din tabelul original — ea trebuie păstrată ca <strong>FK</strong>!</li>
            <li>Pe foaie marchează explicit: <span class="pk">PK cu linie continuă</span> și <span class="fk">FK cu linie punctată</span>.</li>
          </ul>
        </div>
      </article>

      <div class="eval-grid-2">
        <article class="eval-card">
          <h2>2. Cele 3 Anomalii într-un tabel 1FN</h2>
          <ul>
            <li><strong>Adăugare:</strong> nu poți insera o entitate independentă (ex. o disciplină nouă <code>BD02</code> sau un produs nou) fără să inventezi un student/comandă.</li>
            <li><strong>Modificare:</strong> aceeași informație repetată (ex. <code>Nr_credite</code> pentru <code>BD01</code> sau <code>Pret_curent</code>) poate ajunge la valori <strong>contradictorii</strong> dacă nu actualizezi toate rândurile.</li>
            <li><strong>Eliminare:</strong> ștergerea singurului rând al unei entități (ex. ultima notă la <code>SO02</code>) șterge și datele ei (denumire, credite).</li>
          </ul>
        </article>

        <article class="eval-card">
          <h2>3. Când diferă 3FN de FNBC?</h2>
          <p>În majoritatea lanțurilor din exerciții (<code>A → D → E</code>, <code>Student → Grupa → Specialitate</code>), schema 3FN este <strong>deja în FNBC</strong> deoarece fiecare determinant este PK.</p>
          <p><strong>Contraexemplu clasic:</strong> <code>R(A, B, C)</code> cu <code>AB → C</code> și <code>C → B</code>. Chei candidate: <code>AB</code> și <code>AC</code>.</p>
          <p>Este <strong>3FN</strong> (pentru că <code>B</code> e atribut prim), dar <strong>NU e FNBC</strong> (pentru că <code>C</code> nu e supercheie). Descompunere FNBC: <code>R1(<span class="pk">C</span>, B)</code> și <code>R2(<span class="pk">A</span>, <span class="pkfk">C</span>)</code>.</p>
        </article>
      </div>

      <article class="eval-card">
        <h2>4. Reguli pentru Modelul EA (Ex. 1) și Graf/Închidere (Ex. 3)</h2>
        <div class="eval-grid-2">
          <div>
            <h3>Model EA &amp; Relațional (Ex. 1)</h3>
            <ul>
              <li><strong>(0,1)</strong> = zero sau unul (FK poate fi <code>NULL</code>, ex. <code>cod_curier</code>).</li>
              <li><strong>(1,1)</strong> = exact unul (FK este <code>NOT NULL</code>).</li>
              <li><strong>(0,N) / (1,N)</strong> = opțional / cel puțin unul.</li>
              <li><strong>Numerotare locală</strong> (ex. preparat 1, 2, 3 per restaurant) ⇒ <strong>PK compusă</strong> <code>(cod_restaurant, nr_preparat)</code> și <strong>FK compusă</strong> spre ea!</li>
              <li><strong>Preț curent vs. istoric:</strong> păstrezi <code>pret_curent</code> în produs/preparat și <code>pret_la_comanda</code> în linia comenzii.</li>
            </ul>
          </div>
          <div>
            <h3>Dependențe &amp; Graf (Ex. 3)</h3>
            <ul>
              <li><strong>Augmentare + descompunere:</strong> din <code>B → F</code> rezultă <code>AB → F</code> (redundantă).</li>
              <li><strong>Tranzitivitate:</strong> din <code>A → D</code> și <code>D → E</code> rezultă <code>A → E</code> (menționează ambele dependențe!).</li>
              <li><strong>Graf:</strong> pentru <code>AB → H, I</code> folosește nodul compus <code>(A, B)</code>, NU săgeți separate din <code>A</code> și <code>B</code>.</li>
              <li><strong>Închidere <code>X⁺</code>:</strong> atributele care nu apar niciodată în dreapta trebuie incluse în orice cheie.</li>
            </ul>
          </div>
        </div>
      </article>`;
  }

  // =========================================================================
  // RENDER MODE 2: EVALUAREA NR. 1 (VARIANTA I - 60 P.)
  // =========================================================================
  let eval2Step = 0;

  function renderEval2Stepper(step) {
    if (step === 0) {
      return `<div class="eval-table-wrap"><table class="eval-table">
        <caption>Forma inițială din enunț (o celulă conține mai multe valori)</caption>
        <thead><tr><th>Nr_matricol</th><th>Nume_student</th><th>Grupa</th><th>Specialitate</th><th>Cod_disc</th><th>Denumire_disciplină</th><th>Nr_credite</th><th>Nota_curentă</th><th>Nota_examen</th></tr></thead>
        <tbody>
          <tr><td>2101</td><td>Rusu Elena</td><td>IT21</td><td>Informatică</td><td>BD01<br>SO02</td><td>Baze de date<br>Sisteme de operare</td><td>6<br>5</td><td>8<br>7</td><td>9<br>8</td></tr>
          <tr><td>2102</td><td>Lungu Victor</td><td>IT21</td><td>Informatică</td><td>BD01</td><td>Baze de date</td><td>6</td><td>9</td><td>10</td></tr>
          <tr><td>2215</td><td>Ceban Ana</td><td>TI22</td><td>Tehnologia informației</td><td>BD01<br>PW03</td><td>Baze de date<br>Programarea web</td><td>6<br>4</td><td>6<br>9</td><td>7<br>9</td></tr>
        </tbody>
      </table></div>`;
    }
    if (step === 1) {
      return `<div class="eval-table-wrap"><table class="eval-table">
        <caption>1FN: valori atomice, PK = (Nr_matricol, Cod_disc)</caption>
        <thead><tr><th><span class="pk">Nr_matricol</span></th><th>Nume_student</th><th>Grupa</th><th>Specialitate</th><th><span class="pk">Cod_disc</span></th><th>Denumire</th><th>Credite</th><th>Curentă</th><th>Examen</th></tr></thead>
        <tbody>
          <tr><td>2101</td><td>Rusu Elena</td><td>IT21</td><td>Informatică</td><td>BD01</td><td>Baze de date</td><td>6</td><td>8</td><td>9</td></tr>
          <tr><td>2101</td><td>Rusu Elena</td><td>IT21</td><td>Informatică</td><td>SO02</td><td>Sisteme de operare</td><td>5</td><td>7</td><td>8</td></tr>
          <tr><td>2102</td><td>Lungu Victor</td><td>IT21</td><td>Informatică</td><td>BD01</td><td>Baze de date</td><td>6</td><td>9</td><td>10</td></tr>
          <tr><td>2215</td><td>Ceban Ana</td><td>TI22</td><td>Tehnologia informației</td><td>BD01</td><td>Baze de date</td><td>6</td><td>6</td><td>7</td></tr>
          <tr><td>2215</td><td>Ceban Ana</td><td>TI22</td><td>Tehnologia informației</td><td>PW03</td><td>Programarea web</td><td>4</td><td>9</td><td>9</td></tr>
        </tbody>
      </table></div>
      <div class="eval-schema-block">Dependențe: Nr_matricol → Nume_student, Grupa | Grupa → Specialitate
Cod_disc → Denumire_disciplina, Nr_credite | (Nr_matricol, Cod_disc) → Nota_curenta, Nota_examen</div>`;
    }
    if (step === 2) {
      return `<div class="eval-schema-block">2FN (eliminăm dependențele parțiale față de cheia compusă):
STUDENT_2(<span class="pk">Nr_matricol</span>, Nume_student, Grupa, Specialitate)
DISCIPLINA(<span class="pk">Cod_disc</span>, Denumire_disciplina, Nr_credite)
REZULTAT(<span class="pkfk">Nr_matricol</span> → STUDENT_2, <span class="pkfk">Cod_disc</span> → DISCIPLINA, Nota_curenta, Nota_examen)</div>
      <p><strong>Atenție:</strong> <code>STUDENT_2</code> este în 2FN, dar mai are dependența tranzitivă <code>Nr_matricol → Grupa → Specialitate</code>.</p>`;
    }
    return `<div class="eval-schema-block">3FN &amp; FNBC (separăm Grupa → Specialitate):
GRUPA(<span class="pk">Grupa</span>, Specialitate)
STUDENT(<span class="pk">Nr_matricol</span>, Nume_student, <span class="fk">Grupa</span> → GRUPA)
DISCIPLINA(<span class="pk">Cod_disc</span>, Denumire_disciplina, Nr_credite)
REZULTAT(<span class="pkfk">Nr_matricol</span> → STUDENT, <span class="pkfk">Cod_disc</span> → DISCIPLINA, Nota_curenta, Nota_examen)</div>
      <p><strong>Verificare FNBC:</strong> determinanții netriviali sunt <code>Grupa</code>, <code>Nr_matricol</code>, <code>Cod_disc</code> și <code>(Nr_matricol, Cod_disc)</code> — fiecare este cheia tabelului său, deci schema 3FN este <strong>deja în FNBC</strong>.</p>`;
  }

  function renderOriginalEvaluation() {
    return `
      <article class="eval-card">
        <span class="eval-badge">Evaluarea periodică nr. 1 · Varianta I · 60 p.</span>
        <h2>Exercițiul 1 · Proiectarea BD: Model EA &amp; Relațional (20 p.)</h2>
        <p><strong>Enunț:</strong> O platformă online livrează mâncare de la restaurantele partenere din Chișinău și Bălți. Restaurantul are cod unic, denumire, oraș, adresă, telefon. Fiecare restaurant are propriul meniu, în care preparatele sunt numerotate <code>1, 2, 3, …</code> (preparatul nr. 1 există în fiecare restaurant); un preparat are denumire, gramaj și preț curent. Clienții au cod, nume, prenume și telefon (unic). Un client poate plasa mai multe comenzi; comanda are număr unic, dată și oră, adresă de livrare, stare, cost livrare. O comandă conține unul sau mai multe preparate (cu cantitate și prețul de la momentul comenzii) și este livrată de un singur curier atribuit ulterior (o comandă nouă poate să nu aibă încă un curier). Clienții pot evalua restaurantele: cel mult o evaluare de la un client pentru un restaurant (notă 1..5, comentariu, dată).</p>

        <div class="eval-question" data-q-id="ev1-pk-prep">
          <label class="eval-field-label" for="ev1-pk-input">1a. Verifică: Care este cheia primară a tabelului PREPARAT?</label>
          <input id="ev1-pk-input" class="eval-input" placeholder="ex: (cod_restaurant, nr_preparat)" autocomplete="off">
          <div class="actions" style="margin-top:10px">
            <button type="button" class="secondary" data-check-text="ev1-pk-input" data-answers="(cod_restaurant, nr_preparat)|cod_restaurant, nr_preparat|(cod_restaurant,nr_preparat)" data-ok="Corect! nr_preparat este unic doar în cadrul unui restaurant, deci PK este perechea (cod_restaurant, nr_preparat)." data-bad="Atenție: preparatul nr. 1 există în fiecare restaurant! Trebuie să incluzi și cod_restaurant.">Verifică</button>
          </div>
          <div class="eval-feedback" role="status" aria-live="polite"></div>
        </div>

        <div class="eval-question" data-q-id="ev1-card-curier">
          <p class="eval-field-label">1b. Verifică: Ce cardinalitate și ce constrângere FK are legătura Curier – Comandă?</p>
          <div class="eval-choice-list">
            <label class="eval-choice"><input type="radio" name="ev1-curier" value="0"><span>CURIER (0,N) ↔ (0,1) COMANDA, cu cod_curier FK NULL</span></label>
            <label class="eval-choice"><input type="radio" name="ev1-curier" value="1"><span>CURIER (1,N) ↔ (1,1) COMANDA, cu cod_curier FK NOT NULL</span></label>
            <label class="eval-choice"><input type="radio" name="ev1-curier" value="2"><span>CURIER (0,N) ↔ (0,N) COMANDA</span></label>
          </div>
          <button type="button" class="secondary" data-check-radio="ev1-curier" data-correct="0" data-ok="Corect! O comandă nouă poate să nu aibă încă un curier (minim 0, FK NULL), iar ulterior are cel mult unul (maxim 1)." data-bad="Verifică enunțul: comanda nouă poate să nu aibă încă un curier și este livrată de un singur curier.">Verifică</button>
          <div class="eval-feedback" role="status" aria-live="polite"></div>
        </div>

        <details class="eval-details">
          <summary>Vezi rezolvarea completă și diagrama relațională (Ex. 1)</summary>
          <div class="eval-schema-block">CLIENT (0,N) ───── plasează ───── (1,1) COMANDA
CURIER (0,N) ───── livrează ───── (0,1) COMANDA
RESTAURANT (1,N) ─ conține ────── (1,1) PREPARAT
COMANDA (1,N) ──── LINIE_COMANDA ─ (0,N) PREPARAT   [cantitate, pret_la_comanda]
CLIENT (0,N) ───── EVALUARE ────── (0,N) RESTAURANT [nota, comentariu, data]</div>
          ${eval1RelationalSvg()}
          <div class="eval-schema-block">RESTAURANT(<span class="pk">cod_restaurant</span>, denumire, oras, adresa, telefon)
PREPARAT(<span class="pkfk">cod_restaurant</span> → RESTAURANT, <span class="pk">nr_preparat</span>, denumire, gramaj, pret_curent)
CLIENT(<span class="pk">cod_client</span>, nume, prenume, telefon UNIQUE)
CURIER(<span class="pk">cod_curier</span>, nume, telefon, mijloc_transport)
COMANDA(<span class="pk">nr_comanda</span>, data_ora, adresa_livrare, stare, cost_livrare,
        <span class="fk">cod_client</span> NOT NULL → CLIENT, <span class="fk">cod_curier</span> NULL → CURIER)
LINIE_COMANDA(<span class="pkfk">nr_comanda</span> → COMANDA, <span class="pkfk">cod_restaurant</span>, <span class="pkfk">nr_preparat</span>,
              cantitate, pret_la_comanda, FK (cod_restaurant, nr_preparat) → PREPARAT)
EVALUARE(<span class="pkfk">cod_client</span> → CLIENT, <span class="pkfk">cod_restaurant</span> → RESTAURANT,
         nota, comentariu, data_evaluarii)</div>
        </details>
      </article>

      <article class="eval-card">
        <h2>Exercițiul 2 · Normalizarea relațiilor &amp; Anomalii (20 p.)</h2>
        <p>Urmărește transformarea registrului electronic al notelor pas cu pas:</p>
        <div class="eval-pill-row" id="eval2-stepper-btns" role="group" aria-label="Etapele normalizării Exercițiul 2">
          <button type="button" data-eval2-step="0" aria-pressed="${eval2Step === 0}">0. Tabel inițial</button>
          <button type="button" data-eval2-step="1" aria-pressed="${eval2Step === 1}">1. 1FN &amp; Dependențe</button>
          <button type="button" data-eval2-step="2" aria-pressed="${eval2Step === 2}">2. 2FN</button>
          <button type="button" data-eval2-step="3" aria-pressed="${eval2Step === 3}">3. 3FN &amp; FNBC</button>
        </div>
        <div id="eval2-stepper-body">${renderEval2Stepper(eval2Step)}</div>

        <div class="eval-question">
          <p class="eval-field-label">2b. Test rapid anomalii: „Nu putem adăuga disciplina nouă BD02 fără să inventăm un student și notele lui.” Ce anomalie este?</p>
          <div class="eval-choice-list">
            <label class="eval-choice"><input type="radio" name="ev2-anom" value="0"><span>Anomalie de adăugare</span></label>
            <label class="eval-choice"><input type="radio" name="ev2-anom" value="1"><span>Anomalie de modificare</span></label>
            <label class="eval-choice"><input type="radio" name="ev2-anom" value="2"><span>Anomalie de eliminare</span></label>
          </div>
          <button type="button" class="secondary" data-check-radio="ev2-anom" data-correct="0" data-ok="Corect! Nr_matricol face parte din PK și nu poate fi NULL, blocând inserarea unei discipline fără student." data-bad="Recitește: este vorba de imposibilitatea de a insera o disciplină nouă.">Verifică</button>
          <div class="eval-feedback" role="status" aria-live="polite"></div>
        </div>
      </article>

      <article class="eval-card">
        <h2>Exercițiul 3 · Dependențe funcționale &amp; Graf (20 p.)</h2>
        <p><code>R(A, B, C, D, E, F, G, H, I)</code> cu <code>DF1: A, B → H, I, F</code>; <code>DF2: A → C, D, E</code>; <code>DF3: D → E</code>; <code>DF4: B → F</code>; <code>DF5: F → G</code>.</p>

        <div class="eval-question">
          <label class="eval-field-label" for="ev3-red-input">3a. Scrie cele două dependențe elementare redundante (separate prin virgulă):</label>
          <input id="ev3-red-input" class="eval-input" placeholder="ex: AB -> F, A -> E" autocomplete="off">
          <div class="actions" style="margin-top:10px">
            <button type="button" class="secondary" data-check-text="ev3-red-input" data-answers="AB -> F, A -> E|A -> E, AB -> F|AB->F, A->E|A->E, AB->F|AB → F, A → E|A → E, AB → F" data-ok="Exact! AB → F (augmentare + descompunere din B → F) și A → E (tranzitivitate din A → D și D → E)." data-bad="Verifică regulile: una vine din B → F, cealaltă din lanțul A → D → E.">Verifică</button>
          </div>
          <div class="eval-feedback" role="status" aria-live="polite"></div>
        </div>

        <details class="eval-details">
          <summary>Vezi graful, închiderea (AB)⁺ și etapele 1FN → FNBC (Ex. 3)</summary>
          ${eval3GraphSvg()}
          <ol class="eval-steps-list">
            <li><strong>Acoperire minimală grupată:</strong> <code>AB → H, I</code>; <code>A → C, D</code>; <code>D → E</code>; <code>B → F</code>; <code>F → G</code>.</li>
            <li><strong>Cheia prin închidere:</strong> A și B nu apar în dreapta. Pornim cu <code>(AB)⁺ = {A, B}</code> → prin <code>A → C, D</code> obținem <code>{A, B, C, D}</code> → prin <code>D → E</code> adăugăm <code>E</code> → prin <code>B → F</code> și <code>F → G</code> adăugăm <code>F, G</code> → prin <code>AB → H, I</code> obținem <code>{A, B, C, D, E, F, G, H, I}</code>. Cheie unică: <strong>AB</strong>.</li>
            <li><strong>1FN:</strong> valori atomice în <code>R(A..I)</code>, PK = <code>(A, B)</code>.</li>
            <li><strong>2FN:</strong> <code>R_A(<span class="pk">A</span>, C, D, E)</code>, <code>R_B(<span class="pk">B</span>, F, G)</code>, <code>R_AB(<span class="pkfk">A</span> → R_A, <span class="pkfk">B</span> → R_B, H, I)</code>.</li>
            <li><strong>3FN &amp; FNBC:</strong> <code>R_A(<span class="pk">A</span>, C, <span class="fk">D</span> → R_D)</code>, <code>R_D(<span class="pk">D</span>, E)</code>, <code>R_B(<span class="pk">B</span>, <span class="fk">F</span> → R_F)</code>, <code>R_F(<span class="pk">F</span>, G)</code>, <code>R_AB(<span class="pkfk">A</span> → R_A, <span class="pkfk">B</span> → R_B, H, I)</code>. Fiecare determinant este cheie în tabelul său ⇒ <strong>este deja în FNBC</strong>.</li>
          </ol>
        </details>
      </article>`;
  }

  // =========================================================================
  // RENDER MODE 3: EXERCIȚII NOI DE ANTRENAMENT
  // =========================================================================
  let exerciseFilter = 'all';

  function renderExercises() {
    const visible = exerciseFilter === 'all'
      ? EXERCISES
      : EXERCISES.filter(ex => ex.category === exerciseFilter);

    const cards = visible.map(ex => {
      const done = progress.mastered.includes(ex.id);
      const interaction = ex.type === 'text'
        ? `<div class="eval-question">
            <label class="eval-field-label" for="input-${ex.id}">${esc(ex.question)}</label>
            <input id="input-${ex.id}" class="eval-input" placeholder="Scrie răspunsul…" autocomplete="off">
            <div class="actions" style="margin-top:10px">
              <button type="button" class="secondary" data-check-text="input-${ex.id}" data-answers="${esc(ex.accepted.join('|'))}" data-ok="Corect! Poți verifica și rezolvarea completă mai jos." data-bad="Mai verifică indiciul: ${esc(ex.hint)}">Verifică</button>
              <button type="button" class="text-button" data-toggle-hint="${ex.id}">Indiciu</button>
            </div>
            <p id="hint-${ex.id}" class="hint-content" hidden>${esc(ex.hint)}</p>
            <div class="eval-feedback" role="status" aria-live="polite"></div>
          </div>`
        : `<div class="eval-question">
            <p class="eval-field-label">${esc(ex.question)}</p>
            <div class="eval-choice-list">
              ${ex.options.map((opt, idx) => `<label class="eval-choice"><input type="radio" name="choice-${ex.id}" value="${idx}"><span>${esc(opt)}</span></label>`).join('')}
            </div>
            <div class="actions">
              <button type="button" class="secondary" data-check-radio="choice-${ex.id}" data-correct="${ex.correctIndex}" data-ok="Corect! Deschide rezolvarea completă pentru a verifica și schema." data-bad="Încă nu. Indiciu: ${esc(ex.hint)}">Verifică</button>
              <button type="button" class="text-button" data-toggle-hint="${ex.id}">Indiciu</button>
            </div>
            <p id="hint-${ex.id}" class="hint-content" hidden>${esc(ex.hint)}</p>
            <div class="eval-feedback" role="status" aria-live="polite"></div>
          </div>`;

      return `<article class="eval-card" data-exercise-card="${ex.id}">
        <div class="eval-meta-row">
          <span class="eval-badge">${esc(ex.categoryLabel)}</span>
          <button type="button" class="secondary" data-toggle-mastered="${ex.id}" aria-pressed="${done}">${done ? '✓ Stăpânit' : 'Marchează stăpânit'}</button>
        </div>
        <h2>${esc(ex.title)}</h2>
        <p>${ex.promptHtml}</p>
        ${interaction}
        <details class="eval-details">
          <summary>Vezi rezolvarea explicată pas cu pas</summary>
          ${ex.solutionHtml}
        </details>
      </article>`;
    }).join('');

    return `
      <div class="eval-card">
        <div class="eval-meta-row">
          <div>
            <h2>Antrenament pe exerciții noi de tip evaluare</h2>
            <p class="muted" style="margin-bottom:0">Rezolvă mai întâi pe foaie sau verifică pasul-cheie aici, apoi deschide rezolvarea completă.</p>
          </div>
        </div>
        <div class="eval-pill-row" role="group" aria-label="Filtrează după tipul de exercițiu" style="margin-top:12px">
          ${[
            ['all', 'Toate (' + EXERCISES.length + ')'],
            ['ea', 'Ex. 1 · EA & Relațional'],
            ['norm', 'Ex. 2 · Normalizare 1FN–FNBC'],
            ['df', 'Ex. 3 · Dependențe & FNBC']
          ].map(([id, label]) => `<button type="button" data-filter-ex="${id}" aria-pressed="${exerciseFilter === id}">${label}</button>`).join('')}
        </div>
      </div>
      ${cards}`;
  }

  // =========================================================================
  // RENDER MODE 4: SIMULATOR INTERACTIV X+ / CHEI / FORME NORMALE
  // =========================================================================
  let simState = { ...SIM_PRESETS[0] };

  function renderSimulatorResult() {
    const attrs = E.parseAttributes(simState.attrs);
    const fds = E.parseDependencies(simState.fds, attrs);
    const seed = E.parseAttributes(simState.seed);
    if (!attrs.length || !fds.length) {
      return `<div class="eval-callout warn">Introdu cel puțin 2 atribute și o dependență de forma <code>A -> B</code>.</div>`;
    }
    const closureRes = E.computeClosure(fds, seed);
    const nf = E.checkNormalForm(attrs, fds);
    const minCover = E.findMinimalCover(fds);
    const formatKey = k => k.length > 1 && k.some(a => a.length > 1) ? '(' + k.join(', ') + ')' : k.join(k.some(a => a.length > 1) ? ', ' : '');

    return `
      <div class="eval-grid-2">
        <section class="eval-card">
          <h3>Închiderea (${esc(formatKey(seed))})⁺</h3>
          <p><strong>Rezultat:</strong> <code>{${esc(closureRes.closure.join(', '))}}</code> ${closureRes.closure.length === attrs.length && attrs.every(a => closureRes.closure.includes(a)) ? '<span class="eval-badge done">Supercheie</span>' : '<span class="eval-badge">Nu e supercheie</span>'}</p>
          <ol class="eval-steps-list">
            <li>Pornim cu <code>{${esc(seed.join(', '))}}</code></li>
            ${closureRes.steps.map(s => `<li>Aplicăm <code>${esc(s.rule)}</code> → adăugăm <strong>${esc(s.added.join(', '))}</strong> ⇒ <code>{${esc(s.after.join(', '))}}</code></li>`).join('')}
          </ol>
        </section>

        <section class="eval-card">
          <h3>Chei candidate &amp; Forma normală</h3>
          <p><strong>Chei candidate:</strong> ${nf.keys.length ? nf.keys.map(k => `<code>${esc(formatKey(k))}</code>`).join(', ') : '<em>Nicio cheie găsită</em>'}</p>
          <p><strong>Atribute prime:</strong> <code>{${esc(nf.prime.join(', ') || '—')}}</code> · <strong>Neprime:</strong> <code>{${esc(nf.nonPrime.join(', ') || '—')}}</code></p>
          <p><strong>Forma normală maximă a relației inițiale:</strong> <span class="eval-badge done">${esc(nf.highestNF)}</span></p>
          <ul class="eval-steps-list">
            <li><strong>2FN:</strong> ${nf.is2FN ? 'Respectată' : 'Încălcată: ' + nf.violations2FN.map(v => esc(v.reason)).join(' | ')}</li>
            <li><strong>3FN:</strong> ${nf.is3FN ? 'Respectată' : 'Încălcată: ' + nf.violations3FN.map(v => esc(v.fd)).join(', ')}</li>
            <li><strong>FNBC:</strong> ${nf.isBCNF ? 'Respectată' : 'Încălcată: ' + nf.violationsBCNF.map(v => esc(v.reason)).join(' | ')}</li>
          </ul>
        </section>
      </div>

      <section class="eval-card">
        <h3>Acoperire minimală &amp; Dependențe redundante</h3>
        <p><strong>Acoperire minimală grupată:</strong> ${minCover.grouped.map(g => `<code>${esc(E.formatFd(g))}</code>`).join(' ; ')}</p>
        ${minCover.removed.length
          ? `<ul>${minCover.removed.map(r => `<li><code>${esc(r.fd)}</code> — ${esc(r.reason)}</li>`).join('')}</ul>`
          : '<p class="muted">Nu există dependențe redundante sau atribute inutile în partea stângă.</p>'}
      </section>`;
  }

  function renderSimulator() {
    return `
      <article class="eval-card">
        <h2>Simulator pas-cu-pas: Închidere X⁺, Chei, Redundanțe și 2FN/3FN/FNBC</h2>
        <p class="muted">Alege un exemplu din evaluare sau scrie propria schemă ca să verifici imediat calculele făcute pe hârtie.</p>
        <div class="eval-pill-row" role="group" aria-label="Exemple rapide">
          ${SIM_PRESETS.map((p, idx) => `<button type="button" data-sim-preset="${idx}">${esc(p.label)}</button>`).join('')}
        </div>
        <form id="sim-form" class="eval-grid-2" style="margin-top:14px">
          <div>
            <label class="eval-field-label" for="sim-attrs">Atributele relației R</label>
            <input id="sim-attrs" class="eval-input" value="${esc(simState.attrs)}" placeholder="A, B, C, D, E">
            <label class="eval-field-label" for="sim-seed" style="margin-top:12px">Mulțimea X pentru închidere X⁺</label>
            <input id="sim-seed" class="eval-input" value="${esc(simState.seed)}" placeholder="AB">
          </div>
          <div>
            <label class="eval-field-label" for="sim-fds">Dependențe funcționale (una pe linie sau cu ;)</label>
            <textarea id="sim-fds" class="eval-textarea" rows="5">${esc(simState.fds)}</textarea>
          </div>
          <div style="grid-column:1 / -1">
            <button type="submit" class="primary">Calculează închiderea și formele normale</button>
          </div>
        </form>
      </article>
      <div id="sim-output">${renderSimulatorResult()}</div>`;
  }

  // =========================================================================
  // RENDER MODE 5: SIMULARE TEST (60 P.)
  // =========================================================================
  const SIM_TESTS = {
    v1: {
      title: 'Varianta I · Modelul Evaluării (60 p.)',
      items: [
        {
          pts: 10,
          prompt: 'Ex. 1a (10 p.): În platforma de mâncare, preparatele sunt numerotate 1, 2, 3... în fiecare restaurant. Care este cheia primară a lui PREPARAT și cum este FK din LINIE_COMANDA spre PREPARAT?',
          options: [
            'PK este (cod_restaurant, nr_preparat); LINIE_COMANDA are FK compusă din ambele coloane',
            'PK este doar nr_preparat; FK este doar nr_preparat',
            'PK este cod_restaurant; fiecare restaurant are un singur preparat'
          ],
          correct: 0,
          explain: 'Numerotarea este locală restaurantului; fără cod_restaurant, nr_preparat 1 s-ar confunda între restaurante.'
        },
        {
          pts: 10,
          prompt: 'Ex. 1b (10 p.): O comandă nouă poate să nu aibă încă un curier, iar fiecare preparat comandat păstrează prețul de la momentul comenzii. Cum modelăm?',
          options: [
            'cod_curier FK NULL (0,1) în COMANDA; pret_la_comanda în LINIE_COMANDA separat de pret_curent din PREPARAT',
            'cod_curier FK NOT NULL în CURIER; folosim doar pret_curent',
            'cod_curier face parte din PK-ul comenzii'
          ],
          correct: 0,
          explain: 'Minim 0 pentru curier înseamnă FK NULL permis, iar prețul istoric protejează comenzile vechi.'
        },
        {
          pts: 8,
          prompt: 'Ex. 2a–b (8 p.): În registrul notelor adus la 1FN cu PK (Nr_matricol, Cod_disc), ce se întâmplă dacă ștergem singurul rând pentru disciplina SO02?',
          options: [
            'Anomalie de eliminare: pierdem și denumirea și numărul de credite al disciplinei SO02',
            'Anomalie de adăugare',
            'Nu se pierde nicio informație despre SO02'
          ],
          correct: 0,
          explain: 'Datele despre SO02 existau doar în acel rând.'
        },
        {
          pts: 12,
          prompt: 'Ex. 2c (12 p.): Cum ajungi din 2FN în 3FN pentru STUDENT_2(Nr_matricol PK, Nume_student, Grupa, Specialitate)?',
          options: [
            'Creezi GRUPA(Grupa PK, Specialitate) și păstrezi Grupa FK în STUDENT',
            'Ștergi complet coloana Grupa din STUDENT',
            'Muți Specialitate în REZULTAT'
          ],
          correct: 0,
          explain: 'Elimină dependența tranzitivă Nr_matricol → Grupa → Specialitate fără a pierde legătura.'
        },
        {
          pts: 10,
          prompt: 'Ex. 3a–c (10 p.): În R(A..I) cu AB → H,I,F; A → C,D,E; D → E; B → F; F → G, care sunt dependențele redundante și cheia unică?',
          options: [
            'Redundante: AB → F (augmentare din B → F) și A → E (tranzitivitate A → D → E); cheie unică AB',
            'Redundantă doar D → E; cheie unică ABC',
            'Nu există dependențe redundante; cheie A'
          ],
          correct: 0,
          explain: 'A și B nu apar în dreapta și (AB)⁺ conține toate cele 9 atribute.'
        },
        {
          pts: 10,
          prompt: 'Ex. 3d (10 p.): După separarea R_A(A, C, D FK), R_D(D, E), R_B(B, F FK), R_F(F, G), R_AB(A, B, H, I), mai este nevoie de descompunere pentru FNBC?',
          options: [
            'Nu: în fiecare tabel determinantul este chiar cheia primară, deci schema este deja în FNBC',
            'Da: R_D trebuie împărțit din nou',
            'Nu este nici în 3FN'
          ],
          correct: 0,
          explain: 'Când fiecare determinant al unei dependențe netriviale este supercheie în tabelul său, FNBC este satisfăcută.'
        }
      ]
    },
    v2: {
      title: 'Varianta II · Enunț nou de evaluare (60 p.)',
      items: [
        {
          pts: 10,
          prompt: 'Ex. 1a (10 p.): Într-o clinică, fișele de triaj sunt numerotate 1, 2, 3... în fiecare cabinet, iar o programare poate să nu aibă încă medic. Ce chei alegi?',
          options: [
            'FISA_TRIAJ are PK (cod_cabinet, nr_fisa); PROGRAMARE are cod_medic FK NULL',
            'FISA_TRIAJ are PK nr_fisa; PROGRAMARE are cod_medic NOT NULL',
            'PACIENT și MEDIC au aceeași cheie primară'
          ],
          correct: 0,
          explain: 'Identificatorul local cere cheie compusă, iar atribuirea opțională (0,1) cere FK NULL.'
        },
        {
          pts: 10,
          prompt: 'Ex. 1b (10 p.): Un cititor poate împrumuta aceeași carte de mai multe ori la date diferite. Ce PK are IMPRUMUT?',
          options: [
            'PK proprie id_imprumut (sau includem data_imprumut în cheie), cu FK spre CARTE și CITITOR',
            'Doar (id_cititor, id_carte)',
            'Doar id_carte'
          ],
          correct: 0,
          explain: 'Perechea (cititor, carte) nu este unică dacă același cititor poate împrumuta cartea din nou.'
        },
        {
          pts: 10,
          prompt: 'Ex. 2a (10 p.): În ASOCIERE(Cod_sportiv, Cod_sport, Cod_antrenor) cu (Cod_sportiv, Cod_sport) → Cod_antrenor și Cod_antrenor → Cod_sport, care sunt cheile candidate?',
          options: [
            '(Cod_sportiv, Cod_sport) și (Cod_sportiv, Cod_antrenor)',
            'Doar Cod_sportiv',
            'Doar Cod_antrenor'
          ],
          correct: 0,
          explain: 'Din (Cod_sportiv, Cod_antrenor) obținem și Cod_sport prin Cod_antrenor → Cod_sport.'
        },
        {
          pts: 10,
          prompt: 'Ex. 2b (10 p.): Este ASOCIERE(Cod_sportiv, Cod_sport, Cod_antrenor) în FNBC?',
          options: [
            'Nu: este în 3FN (Cod_sport e atribut prim), dar Cod_antrenor → Cod_sport încalcă FNBC',
            'Da: pentru că e deja în 3FN',
            'Nu este nici măcar în 1FN'
          ],
          correct: 0,
          explain: 'Cod_antrenor nu determină Cod_sportiv, deci nu este supercheie.'
        },
        {
          pts: 10,
          prompt: 'Ex. 3a (10 p.): În R(A,B,C,D,E,F,G,H) cu AC → G,H,D; A → B,E; B → E; C → D; D → F, care sunt dependențele redundante?',
          options: [
            'AC → D (augmentare/descompunere din C → D) și A → E (tranzitivitate din A → B și B → E)',
            'C → D și D → F',
            'AC → G și AC → H'
          ],
          correct: 0,
          explain: 'Eliminăm AC → D și A → E; rămâne acoperirea minimală AC → G,H; A → B; B → E; C → D; D → F.'
        },
        {
          pts: 10,
          prompt: 'Ex. 3b (10 p.): Care este cheia unică a relației R(A..H) de mai sus și ce tabele apar la 3FN pentru ramura lui C?',
          options: [
            'Cheia este AC; ramura lui C devine R_C(C PK, D FK → R_D) și R_D(D PK, F)',
            'Cheia este ABC; R_C rămâne (C, D, F)',
            'Cheia este AD; R_D(D PK, C)'
          ],
          correct: 0,
          explain: 'C → D → F este dependență tranzitivă, deci la 3FN separăm R_D(D PK, F) și păstrăm D FK în R_C.'
        }
      ]
    }
  };

  const CHECKLIST_ITEMS = [
    ['chk-ipoteze', 'Am scris explicit ipotezele de domeniu care nu apar în enunț?'],
    ['chk-pkfk', 'Am subliniat PK cu linie continuă și FK cu linie punctată (și am marcat ambele roluri la PK/FK)?'],
    ['chk-compusa', 'Am verificat dacă există numerotare locală (cheie compusă + FK compusă)?'],
    ['chk-card', 'Am pus cardinalitate minimă și maximă în ambele sensuri — (0,1), (1,1), (0,N), (1,N)?'],
    ['chk-red', 'La redundanțe, am menționat regula exactă (augmentare/descompunere sau ambele dependențe la tranzitivitate)?'],
    ['chk-inchidere', 'Am demonstrat cheia prin închiderea X⁺ (și am tratat-o separat de 1FN)?'],
    ['chk-fnbc', 'La finalul 3FN, am verificat explicit dacă fiecare determinant netrivial este supercheie pentru FNBC?']
  ];

  let simVariant = 'v1';

  function renderSimulation() {
    const test = SIM_TESTS[simVariant];
    return `
      <article class="eval-card">
        <div class="eval-meta-row">
          <h2>Simulare Evaluare (60 puncte)</h2>
          <div class="eval-pill-row" role="group" aria-label="Alege varianta de simulare">
            <button type="button" data-sim-test="v1" aria-pressed="${simVariant === 'v1'}">Varianta I (Evaluarea originală)</button>
            <button type="button" data-sim-test="v2" aria-pressed="${simVariant === 'v2'}">Varianta II (Enunț nou)</button>
          </div>
        </div>
        <p class="muted">Răspunde la toți cei 6 itemi, apoi apasă <strong>Calculează punctajul</strong>.</p>
        <form id="sim-test-form">
          ${test.items.map((item, idx) => `
            <div class="eval-question">
              <p class="eval-field-label">${esc(item.prompt)}</p>
              <div class="eval-choice-list">
                ${item.options.map((opt, choiceIdx) => `
                  <label class="eval-choice">
                    <input type="radio" name="simq-${idx}" value="${choiceIdx}" required>
                    <span>${esc(opt)}</span>
                  </label>`).join('')}
              </div>
              <div class="eval-feedback" id="sim-fb-${idx}" role="status" aria-live="polite"></div>
            </div>`).join('')}
          <div class="actions" style="margin-top:16px">
            <button type="submit" class="primary">Calculează punctajul (din 60 p.)</button>
          </div>
        </form>
        <div id="sim-test-score" style="margin-top:14px"></div>
      </article>

      <article class="eval-card">
        <h2>Checklist înainte de predarea foii la evaluare</h2>
        <ul class="eval-checklist">
          ${CHECKLIST_ITEMS.map(([id, text]) => `
            <li>
              <label>
                <input type="checkbox" data-eval-check="${id}" ${progress.checklist.includes(id) ? 'checked' : ''}>
                <span>${esc(text)}</span>
              </label>
            </li>`).join('')}
        </ul>
      </article>`;
  }

  // =========================================================================
  // ROUTING & WIRING
  // =========================================================================
  const VALID_MODES = ['ghid', 'evaluare', 'exercitii', 'simulator', 'simulare'];
  const MODE_LABELS = {
    ghid: 'Ghid 1FN–FNBC',
    evaluare: 'Evaluarea nr. 1 (60 p.)',
    exercitii: 'Exerciții noi',
    simulator: 'Simulator X⁺ & Chei',
    simulare: 'Simulare test (60 p.)'
  };

  function currentMode() {
    const param = new URLSearchParams(location.search).get('mod');
    return VALID_MODES.includes(param) ? param : 'ghid';
  }

  function updateProgressBadge() {
    const el = document.querySelector('[data-eval-mastered]');
    if (el) el.textContent = `${progress.mastered.length} / ${EXERCISES.length}`;
  }

  function setMode(mode) {
    const url = new URL(location.href);
    if (mode === 'ghid') url.searchParams.delete('mod');
    else url.searchParams.set('mod', mode);
    if (url.toString() !== location.href) history.pushState({}, '', url);
    render();
  }

  function render() {
    const mode = currentMode();
    for (const btn of document.querySelectorAll('#eval-mode-tabs button')) {
      btn.setAttribute('aria-pressed', String(btn.dataset.mode === mode));
    }
    updateProgressBadge();
    if (window.StudyOverview?.record) {
      window.StudyOverview.record('Evaluări BD · ' + MODE_LABELS[mode], '/evaluare-bd.html' + (mode === 'ghid' ? '' : '?mod=' + mode));
    }

    const stage = $('eval-stage');
    if (mode === 'ghid') stage.innerHTML = renderGuide();
    else if (mode === 'evaluare') stage.innerHTML = renderOriginalEvaluation();
    else if (mode === 'exercitii') stage.innerHTML = renderExercises();
    else if (mode === 'simulator') stage.innerHTML = renderSimulator();
    else stage.innerHTML = renderSimulation();
  }

  function normalizeText(value) {
    return String(value || '')
      .replace(/[→]/g, '->')
      .replace(/\s+/g, ' ')
      .replace(/\s*,\s*/g, ', ')
      .trim()
      .toLowerCase();
  }

  document.addEventListener('click', event => {
    const modeBtn = event.target.closest('#eval-mode-tabs button[data-mode]');
    if (modeBtn) {
      setMode(modeBtn.dataset.mode);
      return;
    }

    const stepBtn = event.target.closest('[data-eval2-step]');
    if (stepBtn) {
      eval2Step = Number(stepBtn.dataset.eval2Step);
      for (const b of document.querySelectorAll('[data-eval2-step]')) {
        b.setAttribute('aria-pressed', String(Number(b.dataset.eval2Step) === eval2Step));
      }
      const body = $('eval2-stepper-body');
      if (body) body.innerHTML = renderEval2Stepper(eval2Step);
      return;
    }

    const filterBtn = event.target.closest('[data-filter-ex]');
    if (filterBtn) {
      exerciseFilter = filterBtn.dataset.filterEx;
      render();
      return;
    }

    const hintBtn = event.target.closest('[data-toggle-hint]');
    if (hintBtn) {
      const hint = $('hint-' + hintBtn.dataset.toggleHint);
      if (hint) hint.hidden = !hint.hidden;
      return;
    }

    const masteredBtn = event.target.closest('[data-toggle-mastered]');
    if (masteredBtn) {
      const id = masteredBtn.dataset.toggleMastered;
      const exists = progress.mastered.includes(id);
      progress.mastered = exists ? progress.mastered.filter(x => x !== id) : [...progress.mastered, id];
      saveProgress();
      masteredBtn.setAttribute('aria-pressed', String(!exists));
      masteredBtn.textContent = !exists ? '✓ Stăpânit' : 'Marchează stăpânit';
      toast(!exists ? 'Exercițiu marcat ca stăpânit.' : 'Marcaj eliminat.');
      return;
    }

    const checkTextBtn = event.target.closest('[data-check-text]');
    if (checkTextBtn) {
      const input = $(checkTextBtn.dataset.checkText);
      const fb = checkTextBtn.closest('.eval-question')?.querySelector('.eval-feedback');
      if (!input || !fb) return;
      const accepted = checkTextBtn.dataset.answers.split('|').map(normalizeText);
      const ok = accepted.includes(normalizeText(input.value));
      fb.className = 'eval-feedback ' + (ok ? 'ok' : 'bad');
      fb.textContent = ok ? checkTextBtn.dataset.ok : checkTextBtn.dataset.bad;
      return;
    }

    const checkRadioBtn = event.target.closest('[data-check-radio]');
    if (checkRadioBtn) {
      const name = checkRadioBtn.dataset.checkRadio;
      const selected = document.querySelector(`input[name="${CSS.escape(name)}"]:checked`);
      const fb = checkRadioBtn.closest('.eval-question')?.querySelector('.eval-feedback');
      if (!fb) return;
      if (!selected) {
        fb.className = 'eval-feedback bad';
        fb.textContent = 'Alege mai întâi una dintre opțiuni.';
        return;
      }
      const ok = selected.value === checkRadioBtn.dataset.correct;
      fb.className = 'eval-feedback ' + (ok ? 'ok' : 'bad');
      fb.textContent = ok ? checkRadioBtn.dataset.ok : checkRadioBtn.dataset.bad;
      return;
    }

    const presetBtn = event.target.closest('[data-sim-preset]');
    if (presetBtn) {
      const preset = SIM_PRESETS[Number(presetBtn.dataset.simPreset)];
      if (preset) {
        simState = { ...preset };
        render();
      }
      return;
    }

    const simTestBtn = event.target.closest('[data-sim-test]');
    if (simTestBtn) {
      simVariant = simTestBtn.dataset.simTest;
      render();
    }
  });

  document.addEventListener('change', event => {
    const check = event.target.closest('[data-eval-check]');
    if (check) {
      const id = check.dataset.evalCheck;
      progress.checklist = check.checked
        ? [...new Set([...progress.checklist, id])]
        : progress.checklist.filter(x => x !== id);
      saveProgress();
    }
  });

  document.addEventListener('submit', event => {
    if (event.target.id === 'sim-form') {
      event.preventDefault();
      simState = {
        attrs: $('sim-attrs').value,
        fds: $('sim-fds').value,
        seed: $('sim-seed').value
      };
      const out = $('sim-output');
      if (out) out.innerHTML = renderSimulatorResult();
      return;
    }

    if (event.target.id === 'sim-test-form') {
      event.preventDefault();
      const test = SIM_TESTS[simVariant];
      let earned = 0;
      test.items.forEach((item, idx) => {
        const chosen = document.querySelector(`input[name="simq-${idx}"]:checked`);
        const fb = $('sim-fb-' + idx);
        const ok = chosen && Number(chosen.value) === item.correct;
        if (ok) earned += item.pts;
        if (fb) {
          fb.className = 'eval-feedback ' + (ok ? 'ok' : 'bad');
          fb.textContent = (ok ? `Corect (+${item.pts} p.). ` : `Greșit (0/${item.pts} p.). `) + item.explain;
        }
      });
      const scoreHost = $('sim-test-score');
      if (scoreHost) {
        scoreHost.innerHTML = `<div class="eval-score-banner">
          <div><p class="section-label" style="margin-bottom:4px">REZULTAT SIMULARE</p><strong>${earned} / 60 puncte</strong></div>
          <span>${earned >= 50 ? 'Pregătit foarte bine pentru evaluare!' : earned >= 36 ? 'Bază solidă — mai repetă itemii marcați cu roșu.' : 'Reia Ghidul 1FN–FNBC și exercițiile pas cu pas.'}</span>
        </div>`;
        scoreHost.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    }
  });

  window.addEventListener('popstate', render);
  render();
})();
