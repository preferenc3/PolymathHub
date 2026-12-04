(() => {
  function read(key) {
    try { return JSON.parse(localStorage.getItem(key)); } catch { return null; }
  }
  function guestLibrary() {
    return read('polymath_edtech_state_v2') || read('polymath_state_profile_default') || read('polymath_edtech_state_v1') || {};
  }
  function guestWorkspace() {
    return read('pm_learning_workspace_v1') || {sqlPractice: read('pm_sql_practice_v1')};
  }
  function workshopCount() {
    const completed = read('polymath-university-sql-completed');
    return Array.isArray(completed) ? new Set(completed.filter(id => typeof id === 'string')).size : 0;
  }
  function accountNote() {
    const a = window.PolymathAccount;
    return a?.user ? (a.sync || 'Progresul se salvează în cont.') : 'Progres salvat în acest browser. Conectează-te pentru a continua și pe alt dispozitiv.';
  }
  function awards(course) {
    const ids = new Set();
    for (const [id, record] of Object.entries(SqlProgress.clean(course.sqlPractice).records)) {
      if (record.rewarded) ids.add(id);
    }
    if (LanguagePractice.summary(course.languagePractice).xp) ids.add('fr-market');
    return ids;
  }
  // Foundation SQL and market conversation awards are worth 20 XP each. Old guest stores can contain overlapping snapshots.
  function guestXp(library, workspace) {
    const libraryAwards = awards(library);
    const workshopAwards = awards(workspace);
    const libraryOnly = Math.max(0, (Number(library.xp) || 0) - libraryAwards.size * 20,
      (Number(workspace.xp) || 0) - workshopAwards.size * 20);
    return libraryOnly + new Set([...libraryAwards, ...workshopAwards]).size * 20;
  }
  function localDay(date = new Date()) {
    return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'),
      String(date.getDate()).padStart(2, '0')].join('-');
  }
  function previousDay(date) {
    const yesterday = new Date(date);
    yesterday.setDate(date.getDate() - 1);
    return localDay(yesterday);
  }
  function dailyGoal(state, date = new Date()) {
    const target = state.preferences?.dailyTarget;
    const goal = Number.isInteger(target) && target >= 1 && target <= 100 ? target : 3;
    const today = localDay(date);
    const solved = Math.max(0, Number(state.dailyHistory?.[today]) || 0);
    const active = [today, previousDay(date)].includes(state.lastCompletionDate);
    return {goal,solved,streak:active ? Number(state.streak) || 0 : 0,done:solved >= goal};
  }
  function recordDailyWork(state, date = new Date()) {
    const today = localDay(date);
    if (state.lastCompletionDate !== today) {
      state.streak = state.lastCompletionDate === previousDay(date) ? (Number(state.streak) || 0) + 1 : 1;
      state.lastCompletionDate = today;
    }
    state.longestStreak = Math.max(state.longestStreak || 0, state.streak);
    state.dailyHistory = {...state.dailyHistory,[today]:(Number(state.dailyHistory?.[today]) || 0) + 1};
  }
  function updateGuestLibrary(change) {
    const state = guestLibrary();
    change(state);
    localStorage.setItem('polymath_edtech_state_v2', JSON.stringify(state));
  }
  function courseCounts(index, points, passedTests = []) {
    const hidden = window.PolymathCatalog?.hiddenKeys();
    const passed = new Set(passedTests);
    return Object.entries(index).flatMap(([name, ids]) => {
      if (hidden?.has('domain:' + name)) return [];
      const visible = ids.filter(id=>!hidden?.has('lesson:' + id));
      if (!visible.length) return [];
      const solved = visible.filter(id=>points[id] > 0).length;
      return [{name,solved,total:visible.length,complete:solved === visible.length && passed.has(name),
        href:'/biblioteca.html#exploreaza?' + new URLSearchParams({track:name})}];
    });
  }
  function courseBar(parent, solved, total, label) {
    const bar = document.createElement('progress');
    bar.className = 'course-progress-bar';
    bar.max = total || 1;
    bar.value = solved;
    bar.setAttribute('aria-label', label);
    bar.textContent = solved + ' din ' + total;
    parent.append(bar);
  }
  const visitKey = owner => 'polymath_last_study:' + (owner || 'guest');
  function validVisit(visit) {
    return typeof visit?.title === 'string' && visit.title.length > 0 && typeof visit.href === 'string' &&
      /^(?:\/biblioteca\.html#invata\?lesson=|\/#(?:lectie|limba|limbi)\?|\/sql-university\.html\?)/.test(visit.href);
  }
  let pending;
  function record(title, href, owner) {
    pending = {title, href};
    if (owner !== undefined) return flush(owner);
    const account = window.PolymathAccount;
    if (account?.checked && !account.loading && !account.authenticating) flush(account.user?.id || null);
  }
  function flush(owner) {
    if (!validVisit(pending)) return;
    try { localStorage.setItem(visitKey(owner), JSON.stringify(pending)); } catch {}
    pending = null;
  }
  window.addEventListener('polymath:account', () => {
    const account = window.PolymathAccount;
    if (account?.checked && !account.loading && !account.authenticating) flush(account.user?.id || null);
  });
  let domains;
  function domainIndex() {
    return domains ||= fetch('/domain-index.json').then(response => {
      if (!response.ok) throw new Error('Index indisponibil');
      return response.json();
    }).catch(error => { domains = null; throw error; });
  }
  window.StudyOverview = {guestXp, guestLibrary, guestWorkspace, workshopCount, accountNote, domainIndex, record,
    localDay, dailyGoal, recordDailyWork, updateGuestLibrary, courseCounts, courseBar,
    leave: () => { pending = null; },
    last(owner) { const visit = read(visitKey(owner)); return validVisit(visit) ? visit : null; }
  };
})();
