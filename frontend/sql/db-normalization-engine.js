(function (root) {
  'use strict';

  function unique(list) {
    return [...new Set(list)];
  }

  function parseAttrSide(raw, knownAttrs) {
    const cleaned = String(raw || '').replace(/[{}()]/g, ' ').trim();
    if (!cleaned) return [];
    if (/[\s,]/.test(cleaned)) {
      return unique(cleaned.split(/[\s,]+/).map(s => s.trim()).filter(Boolean));
    }
    if (knownAttrs && knownAttrs.includes(cleaned)) return [cleaned];
    if (!knownAttrs || knownAttrs.every(a => a.length === 1)) {
      return unique(cleaned.split('').filter(Boolean));
    }
    return [cleaned];
  }

  function parseAttributes(raw) {
    const cleaned = String(raw || '').replace(/[{}()]/g, ' ').trim();
    if (!cleaned) return [];
    if (/[\s,;]+/.test(cleaned)) {
      return unique(cleaned.split(/[\s,;]+/).map(s => s.trim()).filter(Boolean));
    }
    if (cleaned.length > 1 && /^[A-Za-z0-9]+$/.test(cleaned)) {
      return unique(cleaned.split(''));
    }
    return [cleaned];
  }

  function parseDependencies(raw, knownAttrs) {
    const clauses = String(raw || '').split(/[;\n]+/).map(s => s.trim()).filter(Boolean);
    const grouped = [];
    for (const clause of clauses) {
      const match = clause.match(/^(.+?)\s*(?:->|→)\s*(.+)$/);
      if (!match) continue;
      const lhs = parseAttrSide(match[1], knownAttrs);
      const rhs = parseAttrSide(match[2], knownAttrs);
      if (lhs.length && rhs.length) grouped.push({ lhs, rhs });
    }
    return grouped;
  }

  function expandElementary(fds) {
    const out = [];
    const seen = new Set();
    for (const fd of fds) {
      for (const target of fd.rhs) {
        if (fd.lhs.includes(target)) continue;
        const key = [...fd.lhs].sort().join(',') + '->' + target;
        if (seen.has(key)) continue;
        seen.add(key);
        out.push({ lhs: [...fd.lhs], rhs: [target] });
      }
    }
    return out;
  }

  function formatFd(fd) {
    const left = fd.lhs.length > 1 && fd.lhs.some(a => a.length > 1)
      ? '(' + fd.lhs.join(', ') + ')'
      : fd.lhs.join(fd.lhs.some(a => a.length > 1) ? ', ' : '');
    const right = fd.rhs.join(', ');
    return `${left} → ${right}`;
  }

  function computeClosure(fds, seedAttrs) {
    const current = unique(seedAttrs);
    const currentSet = new Set(current);
    const steps = [];
    let changed = true;
    while (changed) {
      changed = false;
      for (const fd of fds) {
        if (!fd.lhs.every(a => currentSet.has(a))) continue;
        const added = fd.rhs.filter(a => !currentSet.has(a));
        if (!added.length) continue;
        for (const a of added) {
          currentSet.add(a);
          current.push(a);
        }
        steps.push({
          rule: formatFd(fd),
          added,
          after: [...current]
        });
        changed = true;
      }
    }
    return { closure: current, steps };
  }

  function isSuperkey(attrs, fds, subset) {
    const { closure } = computeClosure(fds, subset);
    const set = new Set(closure);
    return attrs.every(a => set.has(a));
  }

  function findCandidateKeys(attrs, fds) {
    if (!attrs.length) return { keys: [], prime: [], nonPrime: [] };
    const elementary = expandElementary(fds);
    const rhsAttrs = new Set(elementary.flatMap(fd => fd.rhs));
    const essential = attrs.filter(a => !rhsAttrs.has(a));

    if (essential.length && isSuperkey(attrs, elementary, essential)) {
      const prime = [...essential];
      return {
        keys: [essential],
        prime,
        nonPrime: attrs.filter(a => !prime.includes(a))
      };
    }

    const remaining = attrs.filter(a => !essential.includes(a));
    const keys = [];
    const maxExtra = Math.min(remaining.length, 10);

    function hasSubsetKey(candidateSet) {
      return keys.some(k => k.every(a => candidateSet.has(a)));
    }

    function search(startIdx, chosen, targetSize) {
      if (chosen.length === targetSize) {
        const candidate = [...essential, ...chosen];
        const candidateSet = new Set(candidate);
        if (hasSubsetKey(candidateSet)) return;
        if (isSuperkey(attrs, elementary, candidate)) {
          keys.push(candidate);
        }
        return;
      }
      for (let i = startIdx; i <= remaining.length - (targetSize - chosen.length); i++) {
        chosen.push(remaining[i]);
        search(i + 1, chosen, targetSize);
        chosen.pop();
      }
    }

    for (let extra = 0; extra <= maxExtra; extra++) {
      search(0, [], extra);
      if (keys.length && extra === 0) break;
    }

    if (!keys.length && isSuperkey(attrs, elementary, attrs)) {
      keys.push([...attrs]);
    }

    const prime = unique(keys.flat());
    return {
      keys,
      prime,
      nonPrime: attrs.filter(a => !prime.includes(a))
    };
  }

  function findMinimalCover(fds) {
    let working = expandElementary(fds).map(fd => ({ lhs: [...fd.lhs], rhs: [...fd.rhs] }));
    const removed = [];

    // 1. Elimină atribute inutile din partea stângă (ex: AB -> F când B -> F)
    working = working.map(fd => {
      if (fd.lhs.length <= 1) return fd;
      let lhs = [...fd.lhs];
      for (const attr of [...fd.lhs]) {
        if (lhs.length <= 1) break;
        const reduced = lhs.filter(a => a !== attr);
        const { closure } = computeClosure(working, reduced);
        if (fd.rhs.every(r => closure.includes(r))) {
          removed.push({
            fd: formatFd(fd),
            reason: `Atributul ${attr} din stânga este redundant (${reduced.join(', ')} determină deja ${fd.rhs.join(', ')}; augmentare + descompunere).`
          });
          lhs = reduced;
        }
      }
      return { lhs, rhs: fd.rhs };
    });

    // Deduplicare după reducere
    const dedup = [];
    const seen = new Set();
    for (const fd of working) {
      const k = [...fd.lhs].sort().join(',') + '->' + fd.rhs[0];
      if (!seen.has(k)) {
        seen.add(k);
        dedup.push(fd);
      }
    }
    working = dedup;

    // 2. Elimină dependențele deduse din celelalte (ex: tranzitivitate)
    const kept = [];
    for (let i = 0; i < working.length; i++) {
      const candidate = working[i];
      const others = [...kept, ...working.slice(i + 1)];
      const { closure, steps } = computeClosure(others, candidate.lhs);
      if (candidate.rhs.every(r => closure.includes(r))) {
        const chain = steps.map(s => s.rule).join(' → ');
        removed.push({
          fd: formatFd(candidate),
          reason: `Redundantă: se deduce din celelalte dependențe (${chain || 'tranzitivitate'}).`
        });
      } else {
        kept.push(candidate);
      }
    }

    // 3. Grupare compactă după LHS
    const groupedMap = new Map();
    for (const fd of kept) {
      const k = [...fd.lhs].sort().join(',');
      if (!groupedMap.has(k)) groupedMap.set(k, { lhs: [...fd.lhs], rhs: [] });
      if (!groupedMap.get(k).rhs.includes(fd.rhs[0])) groupedMap.get(k).rhs.push(fd.rhs[0]);
    }

    return {
      elementary: kept,
      grouped: [...groupedMap.values()],
      removed
    };
  }

  function checkNormalForm(attrs, fds) {
    const elementary = expandElementary(fds);
    const keyInfo = findCandidateKeys(attrs, elementary);
    const { keys, prime } = keyInfo;
    const primeSet = new Set(prime);

    const violations2FN = [];
    const violations3FN = [];
    const violationsBCNF = [];

    for (const fd of elementary) {
      const target = fd.rhs[0];
      const superkey = isSuperkey(attrs, elementary, fd.lhs);
      if (superkey) continue;

      const label = formatFd(fd);
      const targetIsPrime = primeSet.has(target);

      violationsBCNF.push({
        fd: label,
        targetIsPrime,
        reason: targetIsPrime
          ? `${fd.lhs.join(', ')} nu este supercheie (deși ${target} este atribut prim → trece 3FN, dar încalcă FNBC).`
          : `${fd.lhs.join(', ')} nu este supercheie.`
      });

      if (!targetIsPrime) {
        violations3FN.push({
          fd: label,
          reason: `${fd.lhs.join(', ')} nu este supercheie și ${target} nu este atribut prim.`
        });
        const partialKey = keys.find(k => fd.lhs.length < k.length && fd.lhs.every(a => k.includes(a)));
        if (partialKey) {
          violations2FN.push({
            fd: label,
            key: partialKey.join(', '),
            reason: `${target} (neprim) depinde doar de o parte (${fd.lhs.join(', ')}) a cheii candidate (${partialKey.join(', ')}).`
          });
        }
      }
    }

    const highestNF = violations2FN.length
      ? '1FN'
      : violations3FN.length
        ? '2FN'
        : violationsBCNF.length
          ? '3FN'
          : 'FNBC';

    return {
      ...keyInfo,
      highestNF,
      is2FN: violations2FN.length === 0,
      is3FN: violations3FN.length === 0,
      isBCNF: violationsBCNF.length === 0,
      violations2FN,
      violations3FN,
      violationsBCNF
    };
  }

  function sameAttrSet(rawUser, expectedAttrs, knownAttrs) {
    const parsed = parseAttrSide(rawUser, knownAttrs).map(s => s.toUpperCase()).sort();
    const expected = unique(expectedAttrs).map(s => s.toUpperCase()).sort();
    return parsed.length === expected.length && parsed.every((v, i) => v === expected[i]);
  }

  const api = {
    parseAttributes,
    parseDependencies,
    expandElementary,
    formatFd,
    computeClosure,
    findCandidateKeys,
    findMinimalCover,
    checkNormalForm,
    sameAttrSet
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.DbNormEngine = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
