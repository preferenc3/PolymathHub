(() => {
  const $ = id => document.getElementById(id);
  function applyDeviceTheme() {
    try {
      const theme = localStorage.getItem('polymath_appearance');
      if (theme) document.documentElement.dataset.theme = theme;
      else delete document.documentElement.dataset.theme;
    } catch {}
  }
  applyDeviceTheme();
  window.addEventListener('pageshow', applyDeviceTheme);
  window.addEventListener('storage', event => { if (!event.key || event.key === 'polymath_appearance') applyDeviceTheme(); });
  const drafts = new Map();
  const attempts = new Set();
  const tablesByExercise = new Map();
  const storageKey = 'polymath-university-sql-completed';
  const mistakeStorage = fetch('/api/account?action=session', {cache:'no-store',signal:AbortSignal.timeout(8000)})
    .then(async response => {
      if (!response.ok) return null;
      const {user} = await response.json();
      return 'polymath-workshop-mistake:' + (user?.id || 'guest');
    }).catch(() => null);
  const completed = new Set();
  try {
    const stored = JSON.parse(localStorage.getItem(storageKey) || '[]');
    if (Array.isArray(stored)) stored.forEach(id => completed.add(id));
  } catch {}

  const CONSOLE_EXERCISES = {
    '5-console': {
      id: '5-console',
      title: 'Consolă liberă · Companie',
      prompt: 'Experimentează pe o copie a bazei Companie (Lab 4–5). Pentru mai mulți pași, scrie comenzile împreună și rulează scriptul complet.',
    },
    'shop-console': {
      id: 'shop-console',
      title: 'Consolă liberă · Magazin Online + Indecși',
      prompt: 'Experimentează pe baza Magazin Online cu 16 indecși predefiniți. La fiecare rulare vezi și planul de execuție (EXPLAIN QUERY PLAN).',
    },
  };
  const LABS_BY_MODE = {
    exercises: [
      {value: '4', label: 'Lab 4 · Exersare — Structură și modificări'},
      {value: '5', label: 'Lab 5 · Exersare — Interogări'},
    ],
    exams: [
      {value: 'e4', label: 'Examen Lab 4 · Structură, DML și Indexi'},
      {value: 'e5', label: 'Examen Lab 5 · Interogări Magazin Online'},
      {value: 'e6', label: 'Examen Lab 6 · Indecși și Multi-Index'},
    ],
  };
  const testIds = ['4-8.1', '5-18', '5-36', '5-59', '5-71'];
  const testResults = new Map();
  let mode = 'exercises';
  let lastPracticeExercise = '4-1';
  let lastExamExercise = 'e5-1';
  let activeConsoleId = '5-console';
  let catalog = [];
  let active;
  let revision = 0;
  const input = $('terminal-input');
  const lab = $('lab-select');
  const exercise = $('exercise-select');
  const consoleDb = $('console-db-select');

  const labOf = id => id.split('-')[0];
  const taskNumber = id => id.slice(id.indexOf('-') + 1);
  const isShortInput = item => Boolean(item?.choice || item?.short_answer);

  const picker = $('picker-toggle');
  picker.onclick = () => picker.setAttribute('aria-expanded', String(picker.getAttribute('aria-expanded') !== 'true'));
  let visitOwner;
  function rememberExercise() {
    if (active && visitOwner !== undefined)
      StudyOverview.record(optionLabel(active).replace(/ ✓$/, ''), location.pathname + location.search, visitOwner);
  }
  mistakeStorage.then(key => {
    if (!key) return;
    const id = key.slice('polymath-workshop-mistake:'.length);
    visitOwner = id === 'guest' ? null : id;
    rememberExercise();
  });
  function finishChoice() {
    if (!window.matchMedia('(max-width: 820px)').matches) return;
    picker.setAttribute('aria-expanded', 'false');
    $('exercise-title').focus({preventScroll:true});
  }
  function node(tag, text = '') {
    const element = document.createElement(tag);
    element.textContent = text;
    return element;
  }

  async function request(university, exerciseId, query) {
    const response = await fetch('/api/sql-lab', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({university, exerciseId, query}),
      signal: AbortSignal.timeout(15000),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Laboratorul nu răspunde. Încearcă din nou.');
    return data;
  }

  function exercisesInLab() {
    if (mode === 'test') return testIds.map(id => catalog.find(item => item.id === id)).filter(Boolean);
    return catalog.filter(item => labOf(item.id) === lab.value);
  }

  function optionLabel(item) {
    if (mode === 'console') return item.title;
    if (mode === 'test') return 'Lab ' + labOf(item.id) + ' · ' + taskNumber(item.id) + '. ' + item.title;
    return taskNumber(item.id) + '. ' + item.title + (completed.has(item.id) ? ' ✓' : '');
  }

  function populateLabs(selectedLab) {
    const entries = LABS_BY_MODE[mode] || LABS_BY_MODE.exercises;
    lab.replaceChildren();
    for (const entry of entries) {
      const count = catalog.filter(item => labOf(item.id) === entry.value).length;
      lab.append(new Option(`${entry.label} (${count})`, entry.value));
    }
    if (selectedLab && entries.some(entry => entry.value === selectedLab)) lab.value = selectedLab;
    else lab.value = entries[0].value;
  }

  function updateProgressSummary() {
    const el = $('lab-progress-summary');
    if (!el) return;
    if (mode === 'console' || mode === 'test') {
      el.textContent = '';
      return;
    }
    const list = exercisesInLab();
    const solved = list.filter(item => completed.has(item.id)).length;
    const prefix = mode === 'exams' ? 'Examen' : 'Exersare';
    el.textContent = `${prefix} · ${solved} / ${list.length} rezolvate`;
  }

  const taskList = $('lab-task-list');

  function updateTaskSelection(id) {
    const current = taskList.querySelector('[aria-current]');
    const next = taskList.querySelector(`[data-lab-task="${CSS.escape(id)}"]`);
    if (current !== next) current?.removeAttribute('aria-current');
    if (!next) return;
    next.setAttribute('aria-current', 'step');
    const bounds = taskList.getBoundingClientRect();
    const row = next.getBoundingClientRect();
    if (row.top < bounds.top || row.bottom > bounds.bottom) {
      taskList.scrollTop += row.top - bounds.top;
    }
  }

  function drawOptions() {
    const groups = new Map();
    exercise.replaceChildren();
    taskList.replaceChildren();
    for (const item of exercisesInLab()) {
      if (!groups.has(item.group)) {
        const options = node('optgroup');
        options.label = item.group;
        exercise.append(options);
        const heading = node('h2', item.group);
        const list = node('ul');
        taskList.append(heading, list);
        groups.set(item.group, {options, list});
      }
      const {options, list} = groups.get(item.group);
      const label = optionLabel(item);
      options.append(new Option(label, item.id));
      const row = node('li');
      const button = node('button', label);
      button.type = 'button';
      button.dataset.labTask = item.id;
      row.append(button);
      list.append(row);
    }
  }

  taskList.addEventListener('click', event => {
    const button = event.target.closest('[data-lab-task]');
    if (button) showExercise(button.dataset.labTask, true);
  });

  function drawPlan(plan, indexesUsed) {
    const host = $('university-plan');
    if (!host) return;
    host.replaceChildren();
    if (!Array.isArray(plan) || !plan.length) {
      host.hidden = true;
      return;
    }
    host.hidden = false;
    const head = node('div');
    head.className = 'query-plan-head';
    head.append(node('h3', 'Plan de execuție (EXPLAIN QUERY PLAN)'));
    const badges = node('div');
    badges.className = 'query-plan-badges';
    if (Array.isArray(indexesUsed) && indexesUsed.length) {
      const countBadge = node('span', `${indexesUsed.length} ${indexesUsed.length === 1 ? 'index folosit' : 'indecși folosiți'}`);
      countBadge.className = 'query-plan-badge';
      badges.append(countBadge);
      for (const idx of indexesUsed) {
        const badge = node('span', idx);
        badge.className = 'query-plan-badge';
        badges.append(badge);
      }
    }
    head.append(badges);
    const list = node('ul');
    list.className = 'query-plan-list';
    for (const line of plan) {
      const item = node('li', line);
      if (/USING (?:COVERING )?INDEX|MULTI-INDEX OR|USING INTEGER PRIMARY KEY/i.test(line)) {
        item.className = 'plan-good';
      } else if (/^SCAN |USE TEMP B-TREE/i.test(line)) {
        item.className = 'plan-warn';
      }
      list.append(item);
    }
    host.append(head, list);
  }

  function showExercise(id, focus = false) {
    active = mode === 'console' ? (CONSOLE_EXERCISES[id] || CONSOLE_EXERCISES['5-console']) : catalog.find(item => item.id === id);
    if (mode === 'exercises') lastPracticeExercise = id;
    else if (mode === 'exams') lastExamExercise = id;
    else if (mode === 'console') activeConsoleId = active.id;
    revision++;
    if (mode !== 'console') {
      exercise.value = id;
      updateTaskSelection(id);
      updateProgressSummary();
    }
    const url = new URL(location.href);
    url.searchParams.set('ex', active.id);
    if (mode === 'exercises') url.searchParams.delete('mod');
    else url.searchParams.set('mod', mode);
    history.replaceState(null, '', url);
    rememberExercise();
    $('exercise-title').textContent = optionLabel(active).replace(/ ✓$/, '');
    $('exercise-prompt').textContent = active.prompt;
    input.value = drafts.get(mode + ':' + active.id) || '';
    input.placeholder = active.choice
      ? 'Scrie DA sau NU…'
      : active.short_answer
        ? 'Scrie răspunsul exact (ex: 27)…'
        : 'Scrie comanda SQL aici…';
    $('terminal-panel').hidden = false;
    const schema = $('terminal-schema');
    schema.open = window.matchMedia('(min-width: 1060px)').matches;
    loadSchema(active.id);
    $('university-hint').hidden = true;
    $('university-hint').textContent = active.hint || '';
    $('show-hint').setAttribute('aria-expanded', 'false');
    $('university-solution').hidden = true;
    const interactiveMode = mode === 'exercises' || mode === 'exams';
    $('show-solution').hidden = !interactiveMode || !attempts.has(active.id);
    $('show-hint').hidden = !interactiveMode;
    $('check-answer').hidden = mode === 'console';
    $('run-command').hidden = isShortInput(active);
    $('run-command').disabled = false;
    $('reset-terminal').hidden = mode === 'test';
    $('show-solution').setAttribute('aria-expanded', 'false');
    $('show-solution').disabled = false;
    drawPlan(null);
    $('university-results').replaceChildren();
    feedback(mode === 'test' ? testScore() : interactiveMode && completed.has(active.id) ? 'Exercițiu rezolvat anterior.' : '');
    $('check-answer').disabled = false;
    const list = exercisesInLab();
    document.querySelector('.lab-pagination').hidden = mode === 'console';
    if (mode !== 'console' && list.length) {
      $('previous-exercise').disabled = list[0].id === active.id;
      $('next-university-exercise').disabled = list.at(-1).id === active.id;
    }
    if (focus) $('exercise-title').focus();
  }

  function feedback(message, type = '') {
    const status = $('university-feedback');
    status.textContent = message;
    status.className = type ? 'feedback ' + type : '';
  }

  function pagedTable(columns, rows, label, title, description) {
    const container = node('section');
    container.className = 'sql-table-card';
    const heading = node('header');
    heading.className = 'sql-table-heading';
    heading.append(node('h3', title), node('span', description));
    const numeric = columns.map((_, index) => rows.some(row => typeof row[index] === 'number') &&
      rows.every(row => row[index] === null || typeof row[index] === 'number'));
    const scroll = node('div');
    scroll.className = 'table-scroll';
    scroll.tabIndex = 0;
    scroll.setAttribute('role', 'region');
    scroll.setAttribute('aria-label', label);
    const table = node('table');
    table.className = 'data-table';
    const header = table.createTHead().insertRow();
    columns.forEach((name, index) => {
      const th = node('th', name);
      th.scope = 'col';
      th.classList.toggle('number-cell', numeric[index]);
      header.append(th);
    });
    const body = table.createTBody();
    const count = node('span');
    count.setAttribute('aria-live', 'polite');
    const previous = node('button', '←');
    const next = node('button', '→');
    previous.setAttribute('aria-label', 'Pagina anterioară din ' + label);
    next.setAttribute('aria-label', 'Pagina următoare din ' + label);
    const controls = node('div');
    controls.className = 'table-details';
    controls.append(previous, count, next);
    scroll.append(table);
    container.append(heading, scroll);
    if (rows.length > 25) container.append(controls);

    let offset = 0;
    function draw() {
      body.replaceChildren();
      for (const row of rows.slice(offset, offset + 25)) {
        const tr = body.insertRow();
        row.forEach((value, index) => {
          const cell = tr.insertCell();
          cell.classList.toggle('number-cell', numeric[index]);
          if (value === null) {
            const badge = node('span', 'NULL');
            badge.className = 'null';
            cell.append(badge);
          } else {
            cell.textContent = String(value);
          }
        });
      }
      if (!rows.length) {
        const cell = body.insertRow().insertCell();
        cell.colSpan = columns.length;
        cell.className = 'no-rows';
        cell.textContent = 'Niciun rând.';
      }
      count.textContent = `${offset + 1}–${Math.min(offset + 25, rows.length)} din ${rows.length}`;
      scroll.scrollTop = 0;
      previous.disabled = offset === 0;
      next.disabled = offset + 25 >= rows.length;
    }
    previous.onclick = () => { offset -= 25; draw(); if (previous.disabled) next.focus(); };
    next.onclick = () => { offset += 25; draw(); if (next.disabled) previous.focus(); };
    draw();
    return container;
  }

  function tableDetails(data) {
    const structure = pagedTable(['Coloană', 'Tip', 'NOT NULL', 'Implicit', 'Poziție în cheia primară'],
      data.columns.map(([name, type, required, defaultValue, primary]) =>
        [name, type, required ? 'Da' : '—', defaultValue ?? '—', primary || '—']),
      'Structură ' + data.name, 'Structură', data.columns.length + ' coloane');
    if (data.relations.length) {
      const relations = node('div');
      relations.className = 'sql-relations';
      relations.append(node('strong', 'Chei străine'));
      for (const [column, table, target] of data.relations) {
        relations.append(node('code', `${data.name}.${column} → ${table}.${target}`));
      }
      structure.append(relations);
    }
    if (data.indexes?.length) {
      const idxWrap = node('div');
      idxWrap.className = 'sql-relations';
      idxWrap.append(node('strong', 'Indecși'));
      for (const idx of data.indexes) {
        idxWrap.append(node('code', idx.sql || `${idx.name} (${idx.columns.join(', ')})`));
      }
      structure.append(idxWrap);
    }
    const records = pagedTable(data.columns.map(column => column[0]), data.rows,
      'Date ' + data.name, 'Date', rowCount(data.rows.length));
    return data.rows.length ? [records, structure] : [structure, records];
  }

  function rowCount(count) {
    if (count === 1) return '1 rând';
    const needsPreposition = count >= 20 && (count % 100 === 0 || count % 100 >= 20);
    return count + (needsPreposition ? ' de rânduri' : ' rânduri');
  }

  function inputContext() {
    const before = input.value.slice(0, input.selectionStart);
    const statement = before.slice(before.lastIndexOf(';') + 1);
    const table = /\b(FROM|JOIN)\s+([a-z_][\w]*)?$/i.exec(statement);
    if (table) return {kind: 'table', prefix: table[2] || '', keyword: table[1].toUpperCase()};
    if (/^\s*SELECT\b/i.test(statement) && !/\bFROM\b/i.test(statement)) {
      return {kind: 'column', prefix: (/\b[a-z_][\w]*$/i.exec(statement)?.[0] || '').replace(/^SELECT$/i, '')};
    }
    return {kind: '', prefix: ''};
  }

  function guideSchema(openOnMatch = false) {
    const context = inputContext();
    const schema = $('terminal-schema');
    schema.dataset.context = context.kind;
    $('schema-guidance').textContent = context.kind === 'table'
      ? `După ${context.keyword}, apasă numele unui tabel.`
      : context.kind === 'column'
        ? 'Deschide un tabel și apasă coloana pe care vrei s-o afișezi.'
        : 'Deschide mai multe tabele pentru a vedea coloanele și datele lor lângă editor.';
    if (openOnMatch && context.kind) schema.open = true;
  }

  function insertIdentifier(name, kind) {
    const context = inputContext();
    const end = input.selectionEnd;
    const start = input.selectionStart - (context.kind === kind && input.selectionStart === end ? context.prefix.length : 0);
    const identifier = /^[a-z_]\w*$/i.test(name) ? name : '"' + name.replaceAll('"', '""') + '"';
    const separator = context.kind === 'column' && /\bSELECT$/i.test(input.value.slice(0, start)) ? ' ' : '';
    input.setRangeText(separator + identifier, start, end, 'end');
    input.dispatchEvent(new Event('input', {bubbles: true}));
    input.focus({preventScroll: true});
  }

  function drawSchema(data) {
    const host = $('schema-table-list');
    host.replaceChildren();
    const full = new Map(data.tables.map(table => [table.name, table]));
    for (const table of data.outline || data.tables) {
      const entry = node('div');
      entry.className = 'schema-table';
      const insert = node('button', table.name);
      insert.type = 'button';
      insert.className = 'schema-table-name';
      insert.setAttribute('aria-label', 'Inserează tabelul ' + table.name);
      insert.onclick = () => insertIdentifier(table.name, 'table');
      const details = node('details');
      const idxCount = table.indexes?.length || 0;
      details.append(node('summary', idxCount ? `Coloane, date și ${idxCount} ${idxCount === 1 ? 'index' : 'indecși'}` : 'Coloane și date'));
      const columns = node('div');
      columns.className = 'schema-columns';
      for (const [name, type] of table.columns) {
        const button = node('button', name);
        button.type = 'button';
        button.title = type;
        button.setAttribute('aria-label', 'Inserează coloana ' + name + ' din ' + table.name);
        button.onclick = () => insertIdentifier(name, 'column');
        columns.append(button);
      }
      details.append(columns);
      if (idxCount) {
        const idxBox = node('div');
        idxBox.className = 'schema-indexes';
        const idxHeading = node('p', 'Indecși disponibili');
        idxHeading.className = 'schema-indexes-title';
        const idxList = node('ul');
        for (const idx of table.indexes) {
          const li = node('li');
          li.append(node('strong', idx.name));
          if (idx.unique) {
            const tag = node('span', 'UNIQUE');
            tag.className = 'schema-idx-tag';
            li.append(tag);
          }
          if (idx.partial) {
            const tag = node('span', 'PARTIAL');
            tag.className = 'schema-idx-tag';
            li.append(tag);
          }
          li.append(document.createTextNode(' (' + idx.columns.join(', ') + ')'));
          if (idx.sql) li.title = idx.sql;
          idxList.append(li);
        }
        idxBox.append(idxHeading, idxList);
        details.append(idxBox);
      }
      const complete = full.get(table.name);
      details.addEventListener('toggle', () => {
        if (!details.open || details.dataset.rendered) return;
        details.dataset.rendered = 'true';
        if (table.rows.length) details.append(pagedTable(table.columns.map(column => column[0]), table.rows.slice(0, 3),
          'Exemplu ' + table.name, 'Primele rânduri', rowCount(table.rows.slice(0, 3).length)));
        if (complete) {
          const expanded = node('details');
          expanded.append(node('summary', 'Structură și toate rândurile'));
          expanded.addEventListener('toggle', () => {
            if (expanded.open && expanded.childElementCount === 1) expanded.append(...tableDetails(complete));
          });
          details.append(expanded);
        }
      });
      entry.append(insert, details);
      host.append(entry);
    }
    if (!host.childElementCount) host.textContent = 'Nu există tabele de afișat pentru acest exercițiu.';
    guideSchema();
  }

  async function loadSchema(id) {
    const status = $('tables-status');
    $('schema-table-list').replaceChildren();
    guideSchema();
    status.textContent = 'Se încarcă schema…';
    try {
      const data = tablesByExercise.get(id) || await request('tables', id);
      tablesByExercise.set(id, data);
      if (active.id !== id) return;
      status.textContent = '';
      drawSchema(data);
    } catch {
      if (active.id !== id) return;
      status.textContent = 'Schema nu s-a putut încărca. ';
      const retry = node('button', 'Reîncearcă');
      retry.type = 'button';
      retry.onclick = () => loadSchema(id);
      status.append(retry);
    }
  }

  $('jump-to-schema').onclick = () => {
    const schema = $('terminal-schema');
    schema.open = true;
    schema.querySelector('summary').focus();
  };

  input.addEventListener('input', () => {
    guideSchema(true);
    drafts.set(mode + ':' + active.id, input.value);
    revision++;
    $('check-answer').disabled = false;
    $('run-command').disabled = false;
    $('show-solution').disabled = false;
    feedback('');
    drawPlan(null);
    $('university-results').replaceChildren();
  });
  input.addEventListener('click', () => guideSchema());
  input.addEventListener('select', () => guideSchema());
  input.addEventListener('keydown', event => {
    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      $('terminal-form').requestSubmit($(isShortInput(active) ? 'check-answer' : 'run-command'));
    }
  });

  $('show-hint').onclick = () => {
    const hint = $('university-hint');
    hint.hidden = !hint.hidden;
    $('show-hint').setAttribute('aria-expanded', String(!hint.hidden));
  };

  $('terminal-form').onsubmit = async event => {
    event.preventDefault();
    const query = input.value.trim();
    const action = event.submitter?.id === 'run-command' ? 'run' : 'check';
    if ($('check-answer').disabled || $('run-command').disabled) return;
    if (!query) {
      feedback('Scrie întâi răspunsul în terminal.', 'error');
      input.focus();
      return;
    }
    const token = ++revision;
    const id = active.id;
    $('check-answer').disabled = true;
    $('run-command').disabled = true;
    $('show-solution').disabled = false;
    drawPlan(null);
    $('university-results').replaceChildren();
    feedback(action === 'run' ? 'Se execută comenzile…' : 'Se verifică răspunsul…');
    try {
      const result = await request(action, id, query);
      if (token !== revision) return;
      if (action === 'check' && result.correct === false && mode !== 'console') {
        const mistake = {at:new Date().toISOString(),id,title:active.title,answer:query.slice(0,2000),feedback:result.message};
        mistakeStorage.then(key => {
          try { if (key) localStorage.setItem(key,JSON.stringify(mistake)); } catch {}
        });
      }
      if (action === 'run') {
        feedback(result.message);
      } else if (mode === 'test') {
        testResults.set(id, result.correct);
        feedback(result.message + ' ' + testScore(), result.correct ? 'success' : 'error');
      } else {
        attempts.add(id);
        $('show-solution').hidden = false;
        feedback(result.message, result.correct ? 'success' : 'error');
        if (result.correct) {
          completed.add(id);
          const label = optionLabel(active);
          if (exercise.selectedOptions[0]) exercise.selectedOptions[0].textContent = label;
          const currentBtn = taskList.querySelector('[aria-current]');
          if (currentBtn) currentBtn.textContent = label;
          updateProgressSummary();
          try { localStorage.setItem(storageKey, JSON.stringify([...completed])); } catch {}
        }
      }
      drawPlan(result.plan, result.indexesUsed);
      for (const [index, item] of result.results.entries()) {
        const title = result.results.length === 1 ? 'Rezultat' : 'Rezultat ' + (index + 1);
        $('university-results').append(pagedTable(item.columns, item.rows, title, title, rowCount(item.count)));
      }
    } catch (error) {
      if (token === revision) feedback(error.message || 'Verificarea a eșuat. Încearcă din nou.', 'error');
    } finally {
      if (token === revision) {
        $('check-answer').disabled = false;
        $('run-command').disabled = false;
      }
    }
  };

  $('show-solution').onclick = async () => {
    const solution = $('university-solution');
    if (!solution.hidden) {
      solution.hidden = true;
      $('show-solution').setAttribute('aria-expanded', 'false');
      return;
    }
    const id = active.id;
    const token = revision;
    $('show-solution').disabled = true;
    try {
      const data = await request('solution', id);
      if (token !== revision) return;
      solution.textContent = data.solution;
      solution.hidden = false;
      $('show-solution').setAttribute('aria-expanded', 'true');
    } catch {
      if (token === revision) feedback('Soluția nu s-a putut încărca.', 'error');
    } finally {
      if (token === revision) $('show-solution').disabled = false;
    }
  };

  function testScore() {
    const score = [...testResults.values()].filter(Boolean).length;
    return `Simulare · ${testResults.size}/${testIds.length} verificate · ${score} corecte`;
  }

  function changeMode(next, requested) {
    mode = next;
    document.body.dataset.labMode = mode;
    document.querySelector('.lab-controls').hidden = mode === 'console';
    const consoleControls = $('console-controls');
    if (consoleControls) consoleControls.hidden = mode !== 'console';
    lab.closest('label').hidden = mode === 'test';
    for (const name of ['exercises', 'exams', 'console']) {
      $('mode-' + name)?.setAttribute('aria-pressed', String(name === mode));
    }
    if (mode === 'console') {
      const targetConsole = CONSOLE_EXERCISES[requested] ? requested : activeConsoleId;
      if (consoleDb) consoleDb.value = targetConsole;
      showExercise(targetConsole);
    } else if (mode === 'test') {
      const id = testIds.includes(requested) ? requested : testIds[0];
      populateLabs(labOf(id));
      drawOptions();
      showExercise(id);
    } else {
      const fallback = mode === 'exams' ? lastExamExercise : lastPracticeExercise;
      const requestedItem = catalog.find(item => item.id === requested);
      const matchesMode = requestedItem && (mode === 'exams' ? requestedItem.exam : !requestedItem.exam);
      const id = matchesMode ? requested : fallback;
      populateLabs(labOf(id));
      drawOptions();
      showExercise(id);
    }
  }

  for (const name of ['exercises', 'exams', 'console']) {
    $('mode-' + name).onclick = () => { if (catalog.length) { changeMode(name); if (name === 'console') finishChoice(); } };
  }

  if (consoleDb) {
    consoleDb.onchange = () => { showExercise(consoleDb.value); finishChoice(); };
  }

  $('reset-terminal').onclick = () => {
    input.value = '';
    input.dispatchEvent(new Event('input'));
    $('university-solution').hidden = true;
    $('show-solution').setAttribute('aria-expanded', 'false');
    input.focus();
  };

  lab.onchange = () => { drawOptions(); showExercise(exercise.value); };
  exercise.onchange = () => { showExercise(exercise.value); finishChoice(); };
  function move(direction) {
    const list = exercisesInLab();
    const target = list[list.indexOf(active) + direction];
    if (target) showExercise(target.id, true);
  }
  $('previous-exercise').onclick = () => move(-1);
  $('next-university-exercise').onclick = () => move(1);

  async function load() {
    const status = $('lab-status');
    $('retry-catalog').hidden = true;
    status.textContent = 'Se încarcă exercițiile…';
    try {
      ({exercises: catalog} = await request('catalog'));
      const params = new URL(location.href).searchParams;
      const requested = params.get('ex');
      const requestedMode = params.get('mod');
      const firstPractice = catalog.find(item => !item.exam)?.id || catalog[0].id;
      const firstExam = catalog.find(item => item.id === 'e5-1')?.id || catalog.find(item => item.exam)?.id || catalog[0].id;
      const requestedItem = catalog.find(item => item.id === requested);
      lastPracticeExercise = requestedItem && !requestedItem.exam ? requested : firstPractice;
      lastExamExercise = requestedItem && requestedItem.exam ? requested : firstExam;
      const initialMode = ['console', 'test', 'exams', 'exercises'].includes(requestedMode)
        ? requestedMode
        : (requestedItem?.exam ? 'exams' : 'exercises');
      changeMode(initialMode, requested);
      lab.disabled = false;
      exercise.disabled = false;
      $('exercise-workspace').hidden = false;
      status.hidden = true;
    } catch {
      status.textContent = 'Exercițiile nu s-au putut încărca.';
      $('retry-catalog').hidden = false;
    }
  }
  $('retry-catalog').onclick = load;
  function refreshCompletion() {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) || '[]');
      if (!Array.isArray(saved)) return;
      completed.clear();
      saved.forEach(id => completed.add(id));
      if (active && (mode === 'exercises' || mode === 'exams')) {
        drawOptions();
        exercise.value = active.id;
        updateTaskSelection(active.id);
        updateProgressSummary();
      }
    } catch { /* Storage may be unavailable. */ }
  }
  window.addEventListener('storage', event => { if (event.key === storageKey) refreshCompletion(); });
  window.addEventListener('pageshow', event => { if (event.persisted) refreshCompletion(); });
  load();
})();
