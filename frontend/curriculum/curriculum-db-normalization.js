const DB_NORMALIZATION_CURRICULUM = [
  {
    "id": "db-norm-1fn",
    "track": "Baze de date · 1FN–FNBC",
    "icon": "📐",
    "level": "1. Începător",
    "order": 1,
    "xp": 25,
    "title": "Capitolul 1: Prima Formă Normală (1FN) — Valori Atomice și Cheia Primară",
    "theory": `
      <p><strong>Prima Formă Normală (1FN)</strong> este punctul de plecare al oricărei normalizări. O relație este în 1FN atunci când <strong>fiecare celulă conține o singură valoare (atomică)</strong>, nu există liste sau grupuri repetitive într-o celulă și fiecare rând este identificat unic de o <strong>cheie primară (PK)</strong>.</p>
      <h4>1. De ce nu este în 1FN tabelul inițial din evaluare?</h4>
      <p>În registrul electronic al notelor, același student are mai multe discipline și mai multe note îngrămădite în același grup de celule (de exemplu <code>BD01, SO02</code> și <code>8, 7</code>). Astfel, nu putem filtra ușor după o disciplină și nici nu știm automat care notă aparține cărui curs fără să ghicim ordinea.</p>
      <div class="lesson-data">
        <table>
          <caption>Tabel adus la 1FN: un rând = o pereche (Nr_matricol, Cod_disc)</caption>
          <thead>
            <tr><th scope="col">Nr_matricol</th><th scope="col">Nume_student</th><th scope="col">Grupa</th><th scope="col">Specialitate</th><th scope="col">Cod_disc</th><th scope="col">Denumire</th><th scope="col">Credite</th><th scope="col">Curentă</th><th scope="col">Examen</th></tr>
          </thead>
          <tbody>
            <tr><td>2101</td><td>Rusu Elena</td><td>IT21</td><td>Informatică</td><td>BD01</td><td>Baze de date</td><td>6</td><td>8</td><td>9</td></tr>
            <tr><td>2101</td><td>Rusu Elena</td><td>IT21</td><td>Informatică</td><td>SO02</td><td>Sisteme de operare</td><td>5</td><td>7</td><td>8</td></tr>
            <tr><td>2102</td><td>Lungu Victor</td><td>IT21</td><td>Informatică</td><td>BD01</td><td>Baze de date</td><td>6</td><td>9</td><td>10</td></tr>
            <tr><td>2215</td><td>Ceban Ana</td><td>TI22</td><td>Tehnologia informației</td><td>BD01</td><td>Baze de date</td><td>6</td><td>6</td><td>7</td></tr>
            <tr><td>2215</td><td>Ceban Ana</td><td>TI22</td><td>Tehnologia informației</td><td>PW03</td><td>Programarea web</td><td>4</td><td>9</td><td>9</td></tr>
          </tbody>
        </table>
      </div>
      <h4>2. Cheia primară și ipotezele explicite</h4>
      <p>Datele din 3–5 rânduri nu demonstrează singure regulile domeniului! La evaluare scrie explicit ipotezele: <em>un număr matricol identifică un student; codul disciplinei identifică o disciplină; fiecare grupă are o singură specialitate; există cel mult un set de note per pereche student–disciplină</em>. Cheia primară devine <strong><code>(Nr_matricol, Cod_disc)</code></strong>.</p>
      <p><strong>Atenție:</strong> calculul închiderii <code>(AB)⁺</code> demonstrează cheia, <em>nu</em> este etapa 1FN. Pentru 1FN formulezi ipoteza valorilor atomice și scrii relația cu PK.</p>
    `,
    "glossary": [
      { "term": "1FN (Prima Formă Normală)", "def": "Fiecare atribut ia doar valori atomice (indivizibile); fără liste sau grupuri repetitive." },
      { "term": "Cheie Primară (PK)", "def": "Coloană sau combinație minimă de coloane care identifică unic fiecare rând (pe foaie: linie continuă)." },
      { "term": "Cheie Candidată", "def": "Orice mulțime minimală de atribute care identifică unic rândurile; dintre ele alegem PK." },
      { "term": "Supercheie", "def": "Orice mulțime de atribute care identifică unic rândurile (poate conține și atribute în plus)." }
    ],
    "example": "Relația în 1FN (registru note):\nREGISTRU(Nr_matricol PK, Nume_student, Grupa, Specialitate,\n         Cod_disc PK, Denumire_disciplina, Nr_credite, Nota_curenta, Nota_examen)\n\nCheia primară: (Nr_matricol, Cod_disc)\nMotiv: un student are mai multe discipline, iar o disciplină are mai mulți studenți.",
    "exampleNote": "În 1FN duplicăm datele studentului (ex. Rusu Elena pe 2 rânduri) tocmai pentru a elimina celulele multi-valoare. Redundanța va fi eliminată apoi în 2FN și 3FN.",
    "prompt": "În tabelul din evaluare, Rusu Elena are 2 discipline, Lungu Victor are 1 disciplină, iar Ceban Ana are 2 discipline. Care este cheia primară compusă a relației aduse la 1FN? Scrie forma (Nr_matricol, Cod_disc).",
    "caseSensitive": false,
    "acceptedAnswers": [
      "(Nr_matricol, Cod_disc)",
      "Nr_matricol, Cod_disc",
      "(Nr_matricol,Cod_disc)"
    ],
    "officialSolution": "(Nr_matricol, Cod_disc)",
    "explanation": "Nici Nr_matricol singur (se repetă pentru discipline diferite), nici Cod_disc singur (se repetă pentru studenți diferiți) nu identifică unic rândul. Perechea (Nr_matricol, Cod_disc) determină notele și restul coloanelor.",
    "hint": "Combină identificatorul studentului cu identificatorul disciplinei între paranteze.",
    "matchingPairs": [
      { "left": "1FN", "right": "Elimină celulele cu mai multe valori și grupurile repetitive" },
      { "left": "Cheie primară (PK)", "right": "Identifică unic fiecare rând; pe diagramă se subliniază continuu" },
      { "left": "Cheie candidată", "right": "Supercheie minimală fără atribute inutile" },
      { "left": "Atomicitate", "right": "O singură valoare per celulă conform domeniului aplicației" }
    ],
    "quiz": {
      "question": "Un student studiază 3 discipline în sesiunea analizată. Câte rânduri va avea acel student după aducerea tabelului la 1FN?",
      "options": [
        "3 rânduri, câte unul pentru fiecare pereche student–disciplină",
        "1 rând cu cele 3 coduri separate prin virgulă",
        "6 rânduri, câte unul pentru fiecare notă",
        "Depinde doar de numărul grupei"
      ],
      "correctIndex": 0,
      "explanation": "În 1FN fiecare celulă are o singură valoare; pentru 3 discipline rezultă 3 rânduri distincte."
    }
  },
  {
    "id": "db-norm-anomalii",
    "track": "Baze de date · 1FN–FNBC",
    "icon": "⚠️",
    "level": "1. Începător",
    "order": 2,
    "xp": 25,
    "title": "Capitolul 2: Anomalii de Adăugare, Modificare și Eliminare",
    "theory": `
      <p>Deși un tabel în <strong>1FN</strong> nu mai are celule cu liste, el amestecă mai multe entități într-un singur tabel (student + grupă + disciplină + note). Din cauza acestei redundanțe apar <strong>trei anomalii clasice</strong>:</p>
      <ul>
        <li><strong>Anomalie de adăugare (inserare):</strong> nu poți adăuga o disciplină nouă (ex. <code>BD02</code>) până nu există cel puțin un student înscris la ea cu note, pentru că <code>Nr_matricol</code> face parte din PK și nu poate fi <code>NULL</code>.</li>
        <li><strong>Anomalie de modificare (actualizare):</strong> dacă <code>BD01</code> își schimbă numărul de credite de la <code>6</code> la <code>5</code> (sau prețul curent al unui produs se schimbă), trebuie să modifici toate rândurile în care apare. Dacă uiți un rând, baza de date ajunge cu valori contradictorii!</li>
        <li><strong>Anomalie de eliminare (ștergere):</strong> dacă ștergi singurul rând al disciplinei <code>SO02</code> (Rusu Elena la SO02), pierzi odată cu nota și denumirea și numărul de credite al disciplinei <code>SO02</code>.</li>
      </ul>
      <p><strong>Capcană frecventă (preț curent vs. preț istoric):</strong> dacă două comenzi ale aceluiași produs au același <em>preț curent</em> în tabelul ne-normalizat, modificarea lui pe un singur rând creează o contradicție în date (anomalie de modificare). Dacă însă coloana ar fi <em>preț la momentul comenzii</em>, valorile diferite pe comenzi vechi ar fi normale, nu anomalie!</p>
    `,
    "glossary": [
      { "term": "Anomalie de adăugare", "def": "Imposibilitatea de a stoca o entitate independentă (ex. disciplină/produs nou) fără datele altei entități." },
      { "term": "Anomalie de modificare", "def": "Riscul de date contradictorii când aceeași informație repetată este actualizată doar parțial." },
      { "term": "Anomalie de eliminare", "def": "Pierderea neintenționată a datelor unei entități când ștergem singura ei asociere." },
      { "term": "Preț istoric vs. curent", "def": "Prețul curent e proprietatea produsului (se repetă periculos); prețul la comandă e proprietatea liniei de comandă." }
    ],
    "example": "Exemplu pe tabelul Comenzi(Nr_comanda, Cod_client, Nume, Cod_produs, Denumire, Pret_curent, Cantitate):\n• C01, CL1, Ana, P1, Tastatură, 300, 1\n• C01, CL1, Ana, P2, Mouse, 150, 2\n• C02, CL2, Ion, P1, Tastatură, 300, 1\n\n- Adăugare: nu poți înregistra produsul P4 (Webcam) fără o comandă.\n- Modificare: schimbarea prețului curent P1 la 320 cere editarea rândurilor C01 și C02; altfel apar două prețuri curente diferite pentru P1.\n- Eliminare: ștergerea rândului C01–P2 pierde complet existența și prețul produsului Mouse.",
    "exampleNote": "La evaluare, formulează anomalia concret pe valorile din tabel (ex: BD01 / SO02 sau P1 / P2), precizând ce informație se blochează, devine contradictorie sau se pierde.",
    "prompt": "Dacă ștergem singurul rând din tabel unde apare disciplina SO02 (Sisteme de operare, 5 credite), ce tip de anomalie apare? Scrie: anomalie de eliminare (sau eliminare).",
    "caseSensitive": false,
    "acceptedAnswers": [
      "anomalie de eliminare",
      "eliminare",
      "anomalie de stergere",
      "anomalie de ștergere",
      "stergere",
      "ștergere"
    ],
    "officialSolution": "anomalie de eliminare",
    "explanation": "Ștergerea ultimului rând care conține disciplina SO02 duce la pierderea completă a denumirii și a numărului de credite pentru SO02.",
    "hint": "Numele anomaliei corespunde operației efectuate asupra rândului (adăugare / modificare / eliminare).",
    "matchingPairs": [
      { "left": "Nu pot insera BD02 fără student", "right": "Anomalie de adăugare" },
      { "left": "Schimb creditele BD01 doar la un student", "right": "Anomalie de modificare" },
      { "left": "Șterg nota lui Rusu la SO02 și dispare cursul", "right": "Anomalie de eliminare" },
      { "left": "Separ tabelele în 2FN și 3FN", "right": "Soluția care elimină aceste anomalii" }
    ],
    "quiz": {
      "question": "În tabelul ne-normalizat cu comenzi apare prețul CURENT al tastaturii P1 pe 4 rânduri. De ce apare o anomalie de modificare dacă actualizezi doar 2 rânduri?",
      "options": [
        "Pentru că baza va conține două valori contradictorii pentru același preț curent al produsului P1",
        "Pentru că SQL nu permite modificarea numerelor zecimale",
        "Pentru că prețul unui produs nu poate fi modificat niciodată",
        "Pentru că se șterge automat numele clientului"
      ],
      "correctIndex": 0,
      "explanation": "Anomalia de modificare înseamnă inconsistență (contradicție) atunci când aceeași informație repetată nu este actualizată peste tot."
    }
  },
  {
    "id": "db-norm-2fn",
    "track": "Baze de date · 1FN–FNBC",
    "icon": "✂️",
    "level": "2. Junior",
    "order": 3,
    "xp": 30,
    "title": "Capitolul 3: A Doua Formă Normală (2FN) — Eliminarea Dependențelor Parțiale",
    "theory": `
      <p>O relație este în <strong>A Doua Formă Normală (2FN)</strong> dacă este în <strong>1FN</strong> și <strong>niciun atribut neprim</strong> (care nu face parte din nicio cheie candidată) nu depinde funcțional doar de o <em>parte proprie</em> a unei chei candidate compuse.</p>
      <h4>Regula practică la evaluare</h4>
      <p>Dacă cheia primară este simplă (un singur atribut) și nu există alte chei candidate compuse, relația 1FN este automat în 2FN. Când cheia este compusă — de exemplu <code>(Nr_matricol, Cod_disc)</code> — întreabă pentru fiecare coloană: <strong>are nevoie de întreaga cheie sau doar de o parte?</strong></p>
      <ul>
        <li><code>Nr_matricol → Nume_student, Grupa, Specialitate</code> — depinde <strong>parțial</strong> doar de student!</li>
        <li><code>Cod_disc → Denumire_disciplina, Nr_credite</code> — depinde <strong>parțial</strong> doar de disciplină!</li>
        <li><code>(Nr_matricol, Cod_disc) → Nota_curenta, Nota_examen</code> — depinde de <strong>întreaga cheie</strong>!</li>
      </ul>
      <p>Separăm atributele cu dependențe parțiale în tabele proprii și păstrăm <strong>cheile străine (FK)</strong> în tabelul asociativ pentru a nu pierde legătura.</p>
    `,
    "glossary": [
      { "term": "Dependență parțială", "def": "Un atribut neprim depinde doar de o submulțime proprie a unei chei candidate compuse (ex. Nr_matricol → Nume_student)." },
      { "term": "Dependență totală", "def": "Atributul depinde de întreaga cheie compusă și de nicio parte mai mică a ei (ex. (Nr_matricol, Cod_disc) → Nota_examen)." },
      { "term": "Atribut prim", "def": "Atribut care face parte din cel puțin o cheie candidată." },
      { "term": "Atribut neprim", "def": "Atribut care nu apare în nicio cheie candidată." }
    ],
    "example": "Descompunerea în 2FN pentru registrul notelor:\nSTUDENT_2(Nr_matricol PK, Nume_student, Grupa, Specialitate)\nDISCIPLINA(Cod_disc PK, Denumire_disciplina, Nr_credite)\nREZULTAT(Nr_matricol PK/FK → STUDENT_2,\n         Cod_disc PK/FK → DISCIPLINA, Nota_curenta, Nota_examen)\n\nObservație: STUDENT_2 este acum în 2FN, dar mai are dependența tranzitivă Nr_matricol → Grupa → Specialitate (pe care o eliminăm la 3FN).",
    "exampleNote": "Nu uita: în REZULTAT, atât Nr_matricol cât și Cod_disc sunt simultan parte din PK și FK către tabelele noi!",
    "prompt": "În descompunerea 2FN a relației REGISTRU(Nr_matricol, Nume_student, Grupa, Specialitate, Cod_disc, Denumire_disciplina, Nr_credite, Nota_curenta, Nota_examen), câte tabele rezultă? Scrie cifra.",
    "caseSensitive": false,
    "acceptedAnswers": ["3", "trei", "3 tabele"],
    "officialSolution": "3",
    "explanation": "Rezultă 3 tabele: STUDENT_2 (atributele dependente de Nr_matricol), DISCIPLINA (atributele dependente de Cod_disc) și REZULTAT (notele dependente de întreaga pereche).",
    "hint": "Numără: un tabel pentru student, unul pentru disciplină și unul pentru perechea student–disciplină.",
    "matchingPairs": [
      { "left": "Nr_matricol → Nume_student", "right": "Dependență parțială (se mută în STUDENT_2)" },
      { "left": "Cod_disc → Denumire, Nr_credite", "right": "Dependență parțială (se mută în DISCIPLINA)" },
      { "left": "(Nr_matricol, Cod_disc) → Nota_examen", "right": "Dependență totală (rămâne în REZULTAT)" },
      { "left": "Cheie simplă (1 atribut) și fără alte chei", "right": "Relația 1FN este automat în 2FN" }
    ],
    "quiz": {
      "question": "În R(A, B, C, D, E) cu cheia unică AB și dependențele AB → C, A → D, B → E, ce încălcare a 2FN există?",
      "options": [
        "Atributele D și E depind doar de o parte a cheii (A, respectiv B), nu de întregul AB",
        "Atributul C depinde de AB",
        "Nu există nicio încălcare, relația e deja în 2FN",
        "Cheia AB trebuie ștearsă"
      ],
      "correctIndex": 0,
      "explanation": "Pentru că D depinde doar de A și E doar de B, ele au dependențe parțiale față de cheia compusă AB."
    }
  },
  {
    "id": "db-norm-3fn",
    "track": "Baze de date · 1FN–FNBC",
    "icon": "🔗",
    "level": "3. Middle",
    "order": 4,
    "xp": 35,
    "title": "Capitolul 4: A Treia Formă Normală (3FN) — Dependențe Tranzitive",
    "theory": `
      <p>O relație este în <strong>A Treia Formă Normală (3FN)</strong> dacă este în <strong>2FN</strong> și nu conține <strong>dependențe tranzitive ale atributelor neprime</strong> față de o cheie candidată. Mai general: pentru orice dependență netrivială <code>X → A</code>, ori <code>X</code> este supercheie, ori <code>A</code> este atribut prim.</p>
      <h4>Cum recunoști rapid o problemă de 3FN?</h4>
      <p>Caută lanțuri de forma <strong><code>Cheie → Necheie₁ → Necheie₂</code></strong>:</p>
      <ul>
        <li>În <code>STUDENT_2(Nr_matricol, Nume_student, Grupa, Specialitate)</code> avem <code>Nr_matricol → Grupa</code> și <code>Grupa → Specialitate</code>.</li>
        <li>Dacă 25 de studenți sunt în grupa <code>IT21</code>, textul „Informatică” se repetă de 25 de ori!</li>
        <li><strong>Soluție 3FN:</strong> mutăm dependența tranzitivă într-un tabel separat <code>GRUPA(Grupa PK, Specialitate)</code> și păstrăm <code>Grupa</code> ca <strong>FK</strong> în <code>STUDENT</code>!</li>
      </ul>
      <p><strong>Greșeală frecventă la 3FN:</strong> să scoți <code>Grupa</code> complet din <code>STUDENT</code>! Dacă omiți FK-ul <code>Grupa</code> din <code>STUDENT</code>, nu mai știi în ce grupă este studentul și descompunerea pierde legătura.</p>
    `,
    "glossary": [
      { "term": "Dependență tranzitivă", "def": "Lanțul X → Y → Z unde Y nu determină X și Z nu este atribut prim." },
      { "term": "Definiția formală 3FN", "def": "Pentru orice X → A netrivială: X este supercheie SAU A face parte dintr-o cheie candidată." },
      { "term": "Cheie Străină (FK)", "def": "Coloană păstrată în tabelul sursă care trimite la PK-ul tabelului nou (pe foaie: linie punctată)." },
      { "term": "Descompunere fără pierdere", "def": "Intersecția celor două tabele (ex. Grupa) este cheie în cel puțin unul din ele, permițând JOIN corect." }
    ],
    "example": "Schema finală în 3FN (registrul notelor):\nGRUPA(Grupa PK, Specialitate)\nSTUDENT(Nr_matricol PK, Nume_student, Grupa FK → GRUPA)\nDISCIPLINA(Cod_disc PK, Denumire_disciplina, Nr_credite)\nREZULTAT(Nr_matricol PK/FK → STUDENT,\n         Cod_disc PK/FK → DISCIPLINA, Nota_curenta, Nota_examen)\n\nExemplu cu litere (Evaluare Ex. 3):\nR_A(A PK, C, D, E) cu A → D → E devine:\nR_A(A PK, C, D FK → R_D) și R_D(D PK, E).",
    "exampleNote": "Verifică întotdeauna după 3FN că fiecare coloană necheie depinde direct de cheia propriului tabel („cheia, toată cheia și nimic altceva decât cheia”).",
    "prompt": "În tabelul STUDENT_2(Nr_matricol PK, Nume_student, Grupa, Specialitate), avem Nr_matricol → Grupa și Grupa → Specialitate. Ce coloană rămâne în STUDENT ca FK către tabelul GRUPA?",
    "caseSensitive": false,
    "acceptedAnswers": ["Grupa", "grupa"],
    "officialSolution": "Grupa",
    "explanation": "Separăm GRUPA(Grupa PK, Specialitate), iar în STUDENT păstrăm Grupa ca FK → GRUPA pentru a menține legătura fără pierdere de date.",
    "hint": "Este atributul comun dintre STUDENT și tabelul nou GRUPA.",
    "matchingPairs": [
      { "left": "Nr_matricol → Grupa → Specialitate", "right": "Dependență tranzitivă de eliminat în 3FN" },
      { "left": "GRUPA(Grupa PK, Specialitate)", "right": "Tabel nou creat prin descompunere 3FN" },
      { "left": "Grupa în STUDENT", "right": "Cheie străină (FK) spre GRUPA" },
      { "left": "A → D și D → E în R_A", "right": "Se separă în R_A(A PK, C, D FK) și R_D(D PK, E)" }
    ],
    "quiz": {
      "question": "Ce se întâmplă dacă la trecerea la 3FN creezi tabelul GRUPA(Grupa PK, Specialitate), dar uiți să păstrezi coloana Grupa (FK) în STUDENT?",
      "options": [
        "Se pierde legătura dintre student și grupa sa (descompunerea are pierdere de informație)",
        "Baza devine automat mai rapidă și mai corectă",
        "Se rezolvă automat și FNBC",
        "Nr_matricol devine cheie străină spre Specialitate"
      ],
      "correctIndex": 0,
      "explanation": "Fără atributul comun Grupa (PK în GRUPA, FK în STUDENT), nu mai poți reconstitui prin JOIN cărui student îi aparține fiecare grupă."
    }
  },
  {
    "id": "db-norm-fnbc",
    "track": "Baze de date · 1FN–FNBC",
    "icon": "⚖️",
    "level": "4. Senior",
    "order": 5,
    "xp": 45,
    "title": "Capitolul 5: Forma Normală Boyce–Codd (FNBC) vs. 3FN",
    "theory": `
      <p><strong>Forma Normală Boyce–Codd (FNBC / BCNF)</strong> este o versiune mai strictă a 3FN: o relație este în FNBC dacă și numai dacă, pentru <strong>orice dependență funcțională netrivială <code>X → Y</code></strong>, determinantul <code>X</code> este <strong>supercheie</strong>. Aici <em>nu mai există</em> excepția din 3FN pentru atributele prime!</p>
      <h4>1. Când 3FN este deja în FNBC?</h4>
      <p>În exemplul cu registrul notelor (<code>GRUPA</code>, <code>STUDENT</code>, <code>DISCIPLINA</code>, <code>REZULTAT</code>) și în lanțurile simple (<code>R_A</code>, <code>R_D</code>, <code>R_B</code>, <code>R_F</code>, <code>R_AB</code>), fiecare determinant din fiecare tabel este chiar cheia primară. Prin urmare, schema 3FN este <strong>deja în FNBC</strong>.</p>
      <h4>2. Contraexemplul clasic: 3FN, dar NU FNBC!</h4>
      <p>Fie <code>R(A, B, C)</code> cu dependențele <code>AB → C</code> și <code>C → B</code>. Cheile candidate sunt <code>AB</code> și <code>AC</code> (deci <em>toate</em> atributele A, B, C sunt prime!). Dependența <code>C → B</code> satisface 3FN (pentru că <code>B</code> este atribut prim), dar <strong>încalcă FNBC</strong> pentru că <code>C</code> singur nu este supercheie (<code>C⁺ = {C, B} ≠ {A, B, C}</code>).</p>
      <p><strong>Descompunere FNBC:</strong> <code>R1(C PK, B)</code> și <code>R2(A PK, C PK/FK → R1)</code>. Atenție la compromis: descompunerea elimină anomalia lui <code>C → B</code>, dar dependența <code>AB → C</code> nu se mai verifică direct într-un singur tabel fără JOIN.</p>
    `,
    "glossary": [
      { "term": "Condiția FNBC", "def": "Pentru fiecare dependență funcțională netrivială X → Y, X trebuie să fie supercheie." },
      { "term": "Diferența 3FN vs. FNBC", "def": "3FN acceptă X → A dacă A e atribut prim; FNBC cere obligatoriu ca X să fie supercheie." },
      { "term": "Exemplu Sportiv–Antrenor", "def": "(Cod_sportiv, Cod_sport) → Cod_antrenor și Cod_antrenor → Cod_sport: 3FN, nu FNBC!" },
      { "term": "Compromis FNBC", "def": "Uneori descompunerea FNBC nu păstrează direct verificabile toate dependențele într-un singur tabel." }
    ],
    "example": "Exemplul Sportiv–Sport–Antrenor (3FN ≠ FNBC):\nASOCIERE(Cod_sportiv, Cod_sport, Cod_antrenor)\n• (Cod_sportiv, Cod_sport) → Cod_antrenor\n• Cod_antrenor → Cod_sport (fiecare antrenor antrenează un singur sport)\nChei candidate: (Cod_sportiv, Cod_sport) și (Cod_sportiv, Cod_antrenor).\nEste 3FN (Cod_sport e atribut prim), dar NU FNBC (Cod_antrenor nu e supercheie).\n\nDescompunere FNBC:\nANTRENOR(Cod_antrenor PK, Cod_sport FK → SPORT)\nSPORTIV_ANTRENOR(Cod_sportiv PK/FK, Cod_antrenor PK/FK → ANTRENOR)",
    "exampleNote": "Pe foaia de evaluare, chiar dacă tabelele 3FN sunt deja în FNBC, justifică explicit de ce: indică determinantul fiecărui tabel și arată că este cheie/supercheie!",
    "prompt": "În relația R(A, B, C) cu AB → C și C → B (chei candidate AB și AC), ce dependență încalcă FNBC? Scrie forma exactă (ex: C -> B).",
    "caseSensitive": false,
    "acceptedAnswers": [
      "C -> B",
      "C->B",
      "C → B",
      "C→B"
    ],
    "officialSolution": "C -> B",
    "explanation": "În C → B, determinantul C nu este supercheie (nu îl determină pe A). Relația este în 3FN pentru că B este atribut prim, dar nu este în FNBC.",
    "hint": "Caută dependența a cărei parte stângă NU este supercheie.",
    "matchingPairs": [
      { "left": "X → A cu X supercheie", "right": "Respectă atât 3FN, cât și FNBC" },
      { "left": "X → A cu A prim, dar X ne-supercheie", "right": "Respectă 3FN, dar ÎNCALCĂ FNBC" },
      { "left": "R(C PK, B) + R(A PK, C PK/FK)", "right": "Descompunerea FNBC pentru AB → C, C → B" },
      { "left": "Toți determinanții sunt PK", "right": "Schema 3FN este deja în FNBC" }
    ],
    "quiz": {
      "question": "În R(Student, Curs, Profesor) cu (Student, Curs) → Profesor și Profesor → Curs, de ce relația este în 3FN, dar NU în FNBC?",
      "options": [
        "Pentru că în Profesor → Curs, Profesor nu e supercheie, iar Curs este atribut prim (aparține cheii (Student, Curs))",
        "Pentru că Student nu determină Curs",
        "Pentru că există celule neatomice",
        "Pentru că toate atributele sunt neprime"
      ],
      "correctIndex": 0,
      "explanation": "Curs este atribut prim (face parte din cheia candidată (Student, Curs)), ceea ce salvează 3FN, dar Profesor nu e supercheie, deci FNBC este încălcată."
    }
  },
  {
    "id": "db-eval-df",
    "track": "Baze de date · 1FN–FNBC",
    "icon": "🕸️",
    "level": "3. Middle",
    "order": 6,
    "xp": 40,
    "title": "Capitolul 6: Dependențe Funcționale, Redundanțe și Graf",
    "theory": `
      <p>În Exercițiul 3 al evaluării primești o relație universală cu litere — de exemplu <code>R(A, B, C, D, E, F, G, H, I)</code> — și o listă de dependențe funcționale (DF). Primii doi pași sunt: <strong>eliminarea dependențelor redundante</strong> (cu menționarea regulii de inferență) și <strong>desenarea grafului</strong>.</p>
      <h4>1. Regulile de inferență (Armstrong)</h4>
      <ul>
        <li><strong>Descompunere:</strong> <code>X → Y, Z</code> implică <code>X → Y</code> și <code>X → Z</code>.</li>
        <li><strong>Tranzitivitate:</strong> din <code>X → Y</code> și <code>Y → Z</code> rezultă <code>X → Z</code> (deci <code>X → Z</code> este redundantă!).</li>
        <li><strong>Augmentare:</strong> din <code>X → Y</code> rezultă <code>XZ → YZ</code> (deci <code>AB → F</code> este redundantă dacă avem deja <code>B → F</code>!).</li>
      </ul>
      <h4>2. Atenție la evaluare: argumentarea și graful</h4>
      <ul>
        <li>Pentru o redundanță tranzitivă precum <code>A → E</code>, trebuie să menționezi <strong>ambele</strong> dependențe din lanț: <code>A → D</code> și <code>D → E</code>.</li>
        <li>În graf, pentru <code>AB → H, I</code> desenează un <strong>nod compus <code>(A, B)</code></strong> cu săgeți spre <code>H</code> și <code>I</code> — <em>nu</em> săgeți separate din <code>A</code> și din <code>B</code>, deoarece nici A singur, nici B singur nu determină H sau I!</li>
      </ul>
    `,
    "glossary": [
      { "term": "Dependență redundantă", "def": "Dependență care poate fi dedusă logic din celelalte dependențe și poate fi eliminată fără a schimba închiderea." },
      { "term": "Augmentare", "def": "Dacă B → F, atunci AB → AF, iar prin descompunere AB → F (deci AB → F e redundantă)." },
      { "term": "Tranzitivitate", "def": "Dacă A → D și D → E, atunci A → E este redundantă." },
      { "term": "Acoperire minimală", "def": "Mulțime echivalentă de DF cu câte un atribut în dreapta, fără atribute inutile în stânga și fără DF redundante." }
    ],
    "example": "Evaluarea nr. 1 · Exercițiul 3:\nR(A, B, C, D, E, F, G, H, I)\nDF1: AB → H, I, F   DF2: A → C, D, E   DF3: D → E   DF4: B → F   DF5: F → G\n\nEliminări:\n1. AB → F este redundantă: din B → F, prin augmentare cu A obținem AB → AF, apoi prin descompunere AB → F.\n2. A → E este redundantă: din A → D și D → E, prin tranzitivitate obținem A → E.\n\nAcoperire minimală grupată:\nAB → H, I   |   A → C, D   |   D → E   |   B → F   |   F → G",
    "exampleNote": "Separă mai întâi partea dreaptă în dependențe elementare (un singur atribut în dreapta), apoi taie exact dependențele redundante și explică regula aplicată.",
    "prompt": "În R(A,B,C,D,E,F,G,H,I) cu AB → H,I,F; A → C,D,E; D → E; B → F; F → G, care sunt cele două dependențe elementare redundante? Scrie-le separate prin virgulă (ex: AB -> F, A -> E).",
    "caseSensitive": false,
    "acceptedAnswers": [
      "AB -> F, A -> E",
      "A -> E, AB -> F",
      "AB->F, A->E",
      "A->E, AB->F",
      "AB → F, A → E",
      "A → E, AB → F"
    ],
    "officialSolution": "AB -> F, A -> E",
    "explanation": "AB → F rezultă din B → F prin augmentare cu A (și descompunere); A → E rezultă din A → D și D → E prin tranzitivitate.",
    "hint": "Una se deduce din B → F, iar cealaltă este o săgeată directă peste lanțul A → D → E.",
    "matchingPairs": [
      { "left": "B → F implică AB → F", "right": "Regula augmentării (+ descompunere)" },
      { "left": "A → D și D → E implică A → E", "right": "Regula tranzitivității" },
      { "left": "Nod compus (A, B) → H, I", "right": "H și I depind de A și B împreună" },
      { "left": "Acoperire minimală", "right": "Fără atribute în plus și fără DF redundante" }
    ],
    "quiz": {
      "question": "În graful dependențelor pentru AB → H, de ce NU este corect să desenezi două săgeți separate A → H și B → H?",
      "options": [
        "Pentru că ar însemna că A singur determină H și B singur determină H, ceea ce este fals",
        "Pentru că în grafuri nu sunt permise săgețile spre H",
        "Pentru că H este întotdeauna cheie primară",
        "Pentru că literele trebuie ordonate invers alfabetic"
      ],
      "correctIndex": 0,
      "explanation": "H depinde de perechea (A, B) împreună; de aceea în graf se folosește nodul compus (A, B)."
    }
  },
  {
    "id": "db-eval-closure",
    "track": "Baze de date · 1FN–FNBC",
    "icon": "🔑",
    "level": "3. Middle",
    "order": 7,
    "xp": 40,
    "title": "Capitolul 7: Închiderea X⁺ și Determinarea Cheii Candidate",
    "theory": `
      <p>Pentru a găsi și justifica cheia unei relații din dependențele funcționale, folosim <strong>algoritmul închiderii mulțimii de atribute <code>X⁺</code></strong>:</p>
      <ol>
        <li><strong>Indiciu de pornire rapidă:</strong> identifică atributele care <em>nu apar niciodată în partea dreaptă</em> a niciunei dependențe. Acestea nu pot fi deduse din altceva, deci trebuie să facă parte din <strong>orice cheie candidată</strong>!</li>
        <li>Pornește cu <code>X⁺ = X</code>.</li>
        <li>Cât timp există o dependență <code>L → R</code> cu <code>L ⊆ X⁺</code>, adaugă atributele din <code>R</code> la <code>X⁺</code>.</li>
        <li>Dacă la final <code>X⁺</code> conține toate atributele relației, <code>X</code> este <strong>supercheie</strong>. Dacă eliminarea oricărui atribut din <code>X</code> nu mai produce toate atributele, <code>X</code> este <strong>cheie candidată</strong>.</li>
      </ol>
      <p><strong>Exprimare corectă la test:</strong> nu spune „din A obțin ABCD” când pornești cu <code>AB</code>; scrie corect: <em>„pornim cu (AB)⁺ = {A, B}, aplicăm A → C, D și obținem {A, B, C, D}…”</em>.</p>
    `,
    "glossary": [
      { "term": "Închiderea X⁺", "def": "Mulțimea tuturor atributelor determinate funcțional de X prin aplicarea repetată a dependențelor." },
      { "term": "Lipsesc din dreapta", "def": "Atributele care nu apar în nicio parte dreaptă (ex. A și B) sunt obligatorii în orice cheie." },
      { "term": "Supercheie vs. Cheie", "def": "Supercheia determină tot; cheia candidată este supercheia minimală." }
    ],
    "example": "Calculul închiderii pentru R(A,B,C,D,E,F,G,H,I):\nA și B nu apar în partea dreaptă ⇒ orice cheie conține AB.\n1. Pornim cu (AB)⁺ = {A, B}\n2. Aplicăm A → C, D ⇒ {A, B, C, D}\n3. Aplicăm D → E ⇒ {A, B, C, D, E}\n4. Aplicăm B → F ⇒ {A, B, C, D, E, F}\n5. Aplicăm F → G ⇒ {A, B, C, D, E, F, G}\n6. Aplicăm AB → H, I ⇒ {A, B, C, D, E, F, G, H, I} = R\nConcluzie: (AB)⁺ = R, iar A și B sunt obligatorii ⇒ AB este singura cheie candidată.",
    "exampleNote": "Închiderea demonstrează că X este cheie (etapa c), apoi normalizarea 1FN → 2FN → 3FN → FNBC se face separat (etapa d).",
    "prompt": "Fie R(A, B, C, D, E) cu A → C; C → D; B → E. Care este închiderea A⁺? Scrie literele fără spații (ex: ACD).",
    "caseSensitive": false,
    "acceptedAnswers": ["ACD", "A,C,D", "{A,C,D}", "A C D"],
    "officialSolution": "ACD",
    "explanation": "Pornim cu A⁺ = {A}. Din A → C adăugăm C → {A, C}. Din C → D adăugăm D → {A, C, D}. Nicio altă dependență nu are partea stângă inclusă în {A, C, D}, deci A nu este supercheie; cheia este AB.",
    "hint": "Pornești cu A, aplici A → C, apoi C → D. B și E nu pot fi obținute din A.",
    "matchingPairs": [
      { "left": "Atribut absent din partea dreaptă", "right": "Trebuie inclus în orice cheie candidată" },
      { "left": "X⁺ conține toate atributele lui R", "right": "X este supercheie" },
      { "left": "Nicio submulțime proprie nu e supercheie", "right": "X este cheie candidată (minimală)" },
      { "left": "Rolul închiderii la evaluare", "right": "Demonstrează cheia, nu reprezintă etapa 1FN" }
    ],
    "quiz": {
      "question": "În R(A, B, C, D, E, F, G) cu A → C, D; C → D; B → E; E → F; AB → G, care atribute trebuie să aparțină obligatoriu oricărei chei?",
      "options": [
        "A și B, deoarece niciunul nu apare în partea dreaptă a dependențelor",
        "C și D, deoarece sunt legate între ele",
        "Doar G, deoarece depinde de AB",
        "Toate cele 7 atribute"
      ],
      "correctIndex": 0,
      "explanation": "A și B nu apar în dreapta niciunei dependențe, deci nu pot fi generate de alte atribute; împreună au (AB)⁺ = ABCDEFG."
    }
  },
  {
    "id": "db-eval-ea",
    "track": "Baze de date · 1FN–FNBC",
    "icon": "🧩",
    "level": "2. Junior",
    "order": 8,
    "xp": 35,
    "title": "Capitolul 8: Modelul Entitate–Asociere (EA) și Trecerea la Tabele",
    "theory": `
      <p>Primul subiect din evaluare (20 p.) cere construirea <strong>modelului Entitate–Asociere (EA)</strong>, marcarea cheilor (<strong>PK linie continuă</strong>, <strong>FK linie punctată</strong>) și transpunerea în <strong>modelul relațional</strong> (tabele și legături).</p>
      <h4>1. Cardinalități și obligativitate (min, max)</h4>
      <ul>
        <li><code>(1,1)</code> = exact unul (FK este <code>NOT NULL</code>).</li>
        <li><code>(0,1)</code> = zero sau unul (FK poate fi <code>NULL</code>, ex. <code>cod_curier</code> până la atribuire!).</li>
        <li><code>(0,N)</code> = zero sau mai multe (opțional pe partea opusă, ex. client fără comenzi încă).</li>
        <li><code>(1,N)</code> = cel puțin unul (obligatoriu, ex. o comandă are cel puțin un preparat).</li>
      </ul>
      <h4>2. Capcanele clasice din evaluare</h4>
      <ul>
        <li><strong>Identificator local (cheie compusă):</strong> preparatele din fiecare restaurant sunt numerotate <code>1, 2, 3...</code>. Prin urmare <code>nr_preparat</code> singur NU e unic global! PK în <code>PREPARAT</code> este <strong><code>(cod_restaurant, nr_preparat)</code></strong>, iar orice FK spre <code>PREPARAT</code> (în <code>LINIE_COMANDA</code>) trebuie să fie o <strong>FK compusă</strong> din ambele coloane.</li>
        <li><strong>Preț istoric vs. curent:</strong> în <code>PREPARAT</code> stocăm <code>pret_curent</code>, iar în <code>LINIE_COMANDA</code> stocăm <code>pret_la_comanda</code> ca schimbarea meniului să nu altereze comenzile vechi.</li>
        <li><strong>Convenția cursului (romburi / asocieri):</strong> în EA asocierile se desenează cu romburi (cu atribute proprii la N:M precum <code>cantitate</code>, <code>pret_la_comanda</code> sau <code>nota</code>, <code>comentariu</code>, <code>data_evaluarii</code>) și, conform cerinței profesoarei, tabelele asociative se pot păstra cu cheile lor de unicitate corespunzătoare.</li>
      </ul>
    `,
    "glossary": [
      { "term": "PK (linie continuă)", "def": "Cheie primară — poate fi compusă când identificarea e locală (ex. (cod_restaurant, nr_preparat))." },
      { "term": "FK (linie punctată)", "def": "Cheie străină — dacă asocierea e opțională (0,1), FK poate fi NULL." },
      { "term": "(0,1) vs (1,1)", "def": "Limita minimă 0 = opțional (NULL permis); 1 = obligatoriu (NOT NULL)." },
      { "term": "Asociere N:M", "def": "Devine tabel asociativ cu FK spre ambele entități și atributele asocierii (ex. LINIE_COMANDA, EVALUARE)." }
    ],
    "example": "Modelul relațional pentru platforma de mâncare (Evaluare Ex. 1):\nRESTAURANT(cod_restaurant PK, denumire, oras, adresa, telefon)\nPREPARAT(cod_restaurant PK/FK → RESTAURANT, nr_preparat PK, denumire, gramaj, pret_curent)\nCLIENT(cod_client PK, nume, prenume, telefon UNIQUE)\nCURIER(cod_curier PK, nume, telefon, mijloc_transport)\nCOMANDA(nr_comanda PK, data_ora, adresa_livrare, stare, cost_livrare,\n        cod_client FK NOT NULL → CLIENT, cod_curier FK NULL → CURIER)\nLINIE_COMANDA(nr_comanda PK/FK → COMANDA, cod_restaurant PK, nr_preparat PK,\n              cantitate, pret_la_comanda, FK (cod_restaurant, nr_preparat) → PREPARAT)\nEVALUARE(cod_client PK/FK → CLIENT, cod_restaurant PK/FK → RESTAURANT, nota, comentariu, data_evaluarii)",
    "exampleNote": "În LINIE_COMANDA cheia primară are 3 coloane (nr_comanda, cod_restaurant, nr_preparat), iar FK spre PREPARAT este perechea (cod_restaurant, nr_preparat).",
    "prompt": "În platforma de mâncare, preparatele sunt numerotate 1, 2, 3... în fiecare restaurant. Care este cheia primară a tabelului PREPARAT? Scrie forma (cod_restaurant, nr_preparat).",
    "caseSensitive": false,
    "acceptedAnswers": [
      "(cod_restaurant, nr_preparat)",
      "cod_restaurant, nr_preparat",
      "(cod_restaurant,nr_preparat)"
    ],
    "officialSolution": "(cod_restaurant, nr_preparat)",
    "explanation": "Deoarece numărul 1 există în fiecare restaurant, nr_preparat este unic doar local; identitatea globală a preparatului este perechea (cod_restaurant, nr_preparat).",
    "hint": "Trebuie să incluzi atât codul restaurantului, cât și numărul local al preparatului.",
    "matchingPairs": [
      { "left": "Comanda poate să nu aibă încă curier", "right": "Curier (0,N) ↔ (0,1) Comandă · cod_curier NULL" },
      { "left": "Preparat numerotat 1, 2, 3 per restaurant", "right": "PK compusă (cod_restaurant, nr_preparat)" },
      { "left": "Cel mult o evaluare per client–restaurant", "right": "EVALUARE cu PK compusă (cod_client, cod_restaurant)" },
      { "left": "Preț istoric în LINIE_COMANDA", "right": "Păstrează prețul de la momentul comenzii" }
    ],
    "quiz": {
      "question": "Un cititor poate împrumuta aceeași carte de mai multe ori la date diferite. De ce (id_cititor, id_carte) NU poate fi cheia primară a tabelului IMPRUMUT?",
      "options": [
        "Pentru că aceeași pereche (cititor, carte) se poate repeta în istoricul împrumuturilor; trebuie PK propriu id_imprumut (sau data în cheie)",
        "Pentru că id_cititor nu poate fi cheie străină",
        "Pentru că în modelul EA nu există asocieri N:M",
        "Pentru că o carte nu poate avea mai mult de un cititor"
      ],
      "correctIndex": 0,
      "explanation": "Dacă același cititor poate împrumuta aceeași carte de mai multe ori, perechea (id_cititor, id_carte) nu mai este unică; folosim id_imprumut PK."
    }
  }
];
