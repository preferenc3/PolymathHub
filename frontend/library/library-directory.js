function normalizeCurriculum(lessons) {
  const deprecatedLegacyIds = new Set([
    "fr-a1-1", "fr-a1-2", "fr-a1-3", "fr-b1-1-ex1", "fr-b1-1-ex2", "fr-b1-1-ex3", "fr-b1-2-ex1", "fr-b1-2-ex2", "fr-c1-1-ex1",
    "es-a1-1", "es-a1-2", "es-a1-3", "es-b1-1-ex1", "es-b1-1-ex2", "es-b1-2-ex1", "es-b1-2-ex2", "es-c1-1-ex1",
    "py-core-1", "py-core-2", "py-core-3", "py-core-4"
  ]);
  const allLessons = lessons.filter(l => !deprecatedLegacyIds.has(l.id));

  // Normalizare structură discipline pentru o clasificare clară și intuitivă
  allLessons.forEach(l => {
    if (l.track === "JavaScript: DOM & Events") {
      l.track = "JavaScript";
      l.division = "Informatică și Programare";
      if (!l.level || l.level.startsWith("1.")) {
        l.level = "4. DOM & Evenimente Browser";
      }
    } else if (l.track && l.track.includes("C & C++")) {
      l.track = "C & C++";
      l.division = "Informatică și Programare";
      if (l.level && l.level.includes("Mid-Level")) l.level = "3. Middle";
      else if (l.level && l.level.includes("Senior Architect")) l.level = "5. Arhitect / Exemplar";
      else if (l.level && l.level.includes("Senior /")) l.level = "4. Senior";
    } else if (l.track && l.track.includes("C#")) {
      l.track = "C#";
      l.division = "Informatică și Programare";
    } else if (l.track && l.track.includes("Python")) {
      l.track = "Python";
      l.division = "Informatică și Programare";
    } else if (l.track && l.track.includes("DevOps")) {
      l.track = "DevOps & Sisteme Linux";
      l.division = "Informatică și Programare";
    } else if (l.track && l.track.includes("TypeScript")) {
      l.track = "TypeScript & React";
      l.division = "Informatică și Programare";
    } else if (l.track && l.track.includes("Algoritmi")) {
      l.track = "Algoritmi & Structuri de Date";
      l.division = "Informatică și Programare";
    } else if (l.track && l.track.includes("Rust")) {
      l.track = "Rust & Sisteme Moderne";
      l.division = "Informatică și Programare";
    } else if (l.track && l.track.includes("Go")) {
      l.track = "Go & Sisteme Distribuite";
      l.division = "Informatică și Programare";
    } else if (l.track && l.track.includes("Securitate")) {
      l.track = "Securitate Cibernetică & Web";
      l.division = "Informatică și Programare";
    } else if (l.track && (l.track.includes("Inteligență") || l.track.includes("AI"))) {
      l.track = "Inteligență Artificială & ML";
      l.division = "Informatică și Programare";
    } else if (l.track && (l.track.includes("Open-Source") || l.track.includes("Resurse"))) {
      l.track = "Resurse & Proiecte Open-Source";
      l.division = "Informatică și Programare";
    } else if (l.track && l.track.includes("Franceză")) {
      l.track = "Limba Franceză";
      l.division = "Limbi Străine & Comunicare";
      if (!l.level || l.level.includes("A1") || l.level.includes("A2") || l.level.startsWith("1.") || l.id.startsWith("fr-a1")) {
        l.level = "1. Modulul A1–A2 (De la Zero: Pronume, Auxiliare & Conversație)";
      } else if (l.level.includes("B1") || l.level.includes("B2") || l.level.startsWith("2.") || l.level.startsWith("3.") || l.id.startsWith("fr-b1")) {
        l.level = "2. Modulul B1–B2 (Intermediar: Timpuri, Pronume & Gramatică)";
      } else {
        l.level = "3. Modulul C1–C2 (Avansat: Subjonctif, Idiomuri & Limbaj Formal)";
      }
    } else if (l.track && l.track.includes("Spaniolă")) {
      l.track = "Limba Spaniolă";
      l.division = "Limbi Străine & Comunicare";
      if (!l.level || l.level.includes("A1") || l.level.includes("A2") || l.level.startsWith("1.") || l.id.startsWith("es-a1")) {
        l.level = "1. Modulul A1–A2 (De la Zero: Pronume, Auxiliare & Conversație)";
      } else if (l.level.includes("B1") || l.level.includes("B2") || l.level.startsWith("2.") || l.level.startsWith("3.") || l.id.startsWith("es-b1")) {
        l.level = "2. Modulul B1–B2 (Intermediar: Timpuri, Pronume & Gramatică)";
      } else {
        l.level = "3. Modulul C1–C2 (Avansat: Subjonctif, Idiomuri & Limbaj Formal)";
      }
    } else if (l.track === "SQL" || l.track === "Java" || l.track === "JavaScript") {
      l.division = "Informatică și Programare";
    } else if (l.track && l.track.includes("Engleză")) {
      l.division = "Limbi Străine & Comunicare";
      if (l.track.includes("Familie") || l.id.startsWith("eng-fam") || l.id.startsWith("eng-h-")) {
        l.track = "Engleză: Familie & Hobby";
      } else if (l.id.startsWith("eng-a1") || l.id.startsWith("eng-a2") || l.id.startsWith("eng-a-") || (l.level && (l.level.includes("A1") || l.level.includes("A2")))) {
        l.track = "Engleză (A1–A2)";
        if (l.id.startsWith("eng-a1") || l.id.startsWith("eng-a-") || (l.level && l.level.includes("A1"))) l.level = "1. A1 Începător";
        else l.level = "2. A2 Elementar";
      } else if (
        l.id.startsWith("eng-b1") || l.id.startsWith("eng-b2") || l.id.startsWith("eng-b-") ||
        l.id === "eng-adv-1" || l.id === "eng-adv-2" || l.id === "eng-adv-3" ||
        l.id === "eng-v1" || l.id === "eng-lexical-4" || l.id === "eng-lexical-12" ||
        (l.level && (l.level.includes("B1") || l.level.includes("B2")))
      ) {
        l.track = "Engleză (B1–B2)";
        if (l.id.startsWith("eng-b1") || l.id.startsWith("eng-b-") || l.id === "eng-adv-1" || (l.level && l.level.includes("B1"))) {
          l.level = "1. B1 Intermediate";
        } else {
          l.level = "2. B2 Upper-Intermediate";
        }
      } else {
        l.track = "Engleză (C1–C2)";
        if (l.level && (l.level.includes("C2") || l.id.startsWith("eng-adv-14") || l.id.startsWith("eng-adv-15") || l.id.startsWith("eng-adv-16") || l.id.startsWith("eng-adv-17") || l.id.startsWith("eng-adv-18") || l.id === "eng-v6" || l.id === "eng-c-2")) {
          l.level = "3. C2 Mastery";
        } else if (l.level && (l.id.startsWith("eng-adv-9") || l.id.startsWith("eng-adv-10") || l.id.startsWith("eng-adv-11") || l.id.startsWith("eng-adv-12") || l.id.startsWith("eng-adv-13") || l.level.includes("C1+"))) {
          l.level = "2. C1+ Professional";
        } else {
          l.level = "1. C1 Advanced";
        }
      }
    }
  });

  return allLessons;
}

function curriculumKeys({id, track, unit, level}) {
  const keys = ["domain:" + track, "lesson:" + id];
  keys.push("topic:" + JSON.stringify([track, unit || level || "Lecții"]));
  return keys;
}

  function sortLessonsCanonical(a, b) {
    const sequence = (a.order ?? 500) - (b.order ?? 500);
    if (sequence) return sequence;
    const lvlComp = (a.level || "").localeCompare(b.level || "");
    if (lvlComp !== 0) return lvlComp;
    const matchA = a.title ? a.title.match(/Capitolul\s+(\d+)/i) : null;
    const matchB = b.title ? b.title.match(/Capitolul\s+(\d+)/i) : null;
    const numA = matchA ? parseInt(matchA[1], 10) : 999;
    const numB = matchB ? parseInt(matchB[1], 10) : 999;
    if (numA !== numB) return numA - numB;
    return (a.id || "").localeCompare(b.id || "");
  }

if (typeof module !== "undefined") module.exports = {normalizeCurriculum, curriculumKeys, sortLessonsCanonical};
