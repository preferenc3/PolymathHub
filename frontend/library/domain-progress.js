(() => {
  const button = document.getElementById('domain-meter');
  const dial = button.querySelector('span');
  const dialog = document.createElement('dialog');
  dialog.id = 'domain-meter-dialog';
  dialog.setAttribute('aria-labelledby', 'domain-meter-title');
  dialog.innerHTML = `
    <button type="button" class="meter-close" aria-label="Închide">×</button>
    <h2 id="domain-meter-title" tabindex="-1" autofocus>Progresul tău</h2>
    <section class="meter-today" aria-labelledby="meter-today-title">
      <h3 id="meter-today-title">Obiectivul de azi</h3>
      <strong data-daily-count aria-live="polite"></strong>
      <progress class="daily-progress-bar" aria-label="Obiectivul de azi"></progress>
      <p data-streak></p>
      <label>Obiectiv zilnic <select data-daily-goal aria-label="Număr de rezolvări pe zi"></select></label>
    </section>
    <section class="meter-courses" aria-labelledby="meter-courses-title">
      <h3 id="meter-courses-title">Progres pe cursuri</h3>
      <ul data-course-progress></ul>
      <p data-course-status></p>
      <a href="/biblioteca.html#teste">Teste pe domenii →</a>
    </section>
    <section class="meter-activity" aria-labelledby="meter-activity-title">
      <h3 id="meter-activity-title">Activitatea ta</h3>
      <ul>
        <li><a href="/sql-university.html">Rezolvate în atelier <strong data-workshop></strong></a></li>
        <li><a href="/#greseli">De repetat la cursuri <strong data-review></strong></a></li>
        <li><a href="/#progres">Puncte din cursuri <strong data-xp></strong></a></li>
      </ul>
      <p class="meter-save-status"></p>
    </section>`;
  document.body.append(dialog);
  const get = selector => dialog.querySelector(selector);
  const goalControl = get('[data-daily-goal]');
  const dailyBar = get('.daily-progress-bar');
  const courseList = get('[data-course-progress]');
  const courseStatus = get('[data-course-status]');
  button.setAttribute('aria-controls', dialog.id);
  button.onclick = () => { dialog.showModal(); refresh(); };
  goalControl.onchange = () => window.PolymathApp.setDailyTarget(Number(goalControl.value));
  get('.meter-close').onclick = () => dialog.close();
  dialog.addEventListener('click', event => {
    if (event.target.closest('a')) { dialog.close(); return; }
    const bounds = dialog.getBoundingClientRect();
    if (event.target === dialog && (event.clientX < bounds.left || event.clientX > bounds.right ||
        event.clientY < bounds.top || event.clientY > bounds.bottom)) dialog.close();
  });

  let index, request, indexFailed = false;
  function loadIndex() {
    if (request) return;
    indexFailed = false;
    request = StudyOverview.domainIndex().then(result => { index = result; }).catch(() => {
      indexFailed = true;
    }).finally(() => { request = null; refresh(false); });
  }

  function libraryIndex(lessons) {
    const groups = Object.create(null);
    for (const lesson of lessons) (groups[lesson.track] ||= []).push(lesson.id);
    return groups;
  }

  function renderActivity(library, workspace, account, pending) {
    get('[data-workshop]').textContent = StudyOverview.workshopCount();
    get('[data-review]').textContent = pending ? '…' :
      SqlProgress.summary(workspace.sqlPractice).toReview + LanguagePractice.summary(workspace.languagePractice).toReview;
    const xp = pending ? null : account?.user ? library.xp || 0 : StudyOverview.guestXp(library, workspace);
    get('[data-xp]').textContent = xp === null ? '…' : xp + ' XP';
    get('.meter-save-status').textContent = pending ? 'Se încarcă progresul.' : StudyOverview.accountNote();
  }

  function showCourses(courses, active, pending) {
    courseList.replaceChildren();
    const visible = courses.filter(course=>course.solved > 0 || course === active);
    for (const course of visible.slice(0, 3)) {
      const row = document.createElement('li');
      const link = document.createElement('a');
      const amount = document.createElement('strong');
      link.href = course.href;
      link.textContent = course.name;
      amount.textContent = course.solved + ' din ' + course.total;
      row.append(link, amount);
      StudyOverview.courseBar(row, course.solved, course.total, 'Progres · ' + course.name);
      courseList.append(row);
    }
    const completed = courses.filter(course=>course.complete).length;
    courseStatus.textContent = pending || request ? 'Se încarcă progresul pe cursuri.' :
      indexFailed ? 'Progresul din bibliotecă se poate încărca la redeschiderea panoului.' :
      !visible.length ? 'Aici apar cursurile după prima rezolvare corectă.' :
      completed ? completed + (completed === 1 ? ' domeniu finalizat.' : ' domenii finalizate.') : '';
  }

  function refresh(allowRetry = true) {
    const app = window.PolymathApp;
    if (!app) return;
    const account = window.PolymathAccount, snapshot = app.snapshot();
    const library = snapshot.lessons || account?.user ? snapshot.state : StudyOverview.guestLibrary();
    const workspace = snapshot.lessons && !account?.user ? StudyOverview.guestWorkspace() : snapshot.state;
    const pending = Boolean(account?.loading || account?.authenticating);
    const {goal,solved,streak,done} = StudyOverview.dailyGoal(pending ? {} : library);
    const points = library.masteryPoints || {};
    const [route, query] = location.hash.slice(1).split('?');
    const view = new URLSearchParams(query);
    const sql = SqlProgress.summary(workspace.sqlPractice);
    const french = LanguagePractice.summary(workspace.languagePractice);
    const tracks = snapshot.lessons ? libraryIndex(snapshot.lessons) : index;
    if (!tracks && !pending && !request && (dialog.open || Object.values(points).some(value=>value > 0)) &&
        (allowRetry !== false || !indexFailed)) loadIndex();
    const courses = pending || !tracks ? [] : StudyOverview.courseCounts(tracks, points, library.passedDomainTests);
    if (!pending) {
      if (sql.completed || route === 'lectie') courses.push({name:'SQL de la zero',solved:sql.completed,total:sql.total,href:'/#cursuri?domeniu=sql'});
      if (french.completed || french.correct || route === 'limba') courses.push({name:'Franceză · La piață',solved:french.completed ? 3 : french.correct,total:3,href:'/#limba?etapa=teorie'});
    }
    const current = route === 'lectie' ? 'SQL de la zero' : route === 'limba' ? 'Franceză · La piață' :
      route === 'exploreaza' ? view.get('track') : route === 'invata' ? library.activeTrack : null;
    const active = courses.find(item=>item.name === current);
    courses.sort((a,b)=>Number(b === active) - Number(a === active) || b.solved / b.total - a.solved / a.total);
    const lead = active || courses.find(item=>item.solved > 0);
    const label = pending ? '… Se încarcă progresul.' :
      (done ? `🔥 Obiectiv îndeplinit. ${solved} din ${goal} rezolvări azi.` :
        `Obiectiv azi, ${solved}/${goal} rezolvări.`) +
      (lead ? ` ${lead.name}: ${lead.solved} din ${lead.total} rezolvate.` : '');
    dial.textContent = pending ? '…' : done ? '🔥' : solved + '/' + goal;
    button.dataset.complete = String(done);
    button.dataset.wide = String(!done && dial.textContent.length > 4);
    button.style.setProperty('--daily-progress', Math.min(1, solved / goal) * 100 + '%');
    button.style.setProperty('--course-progress', (lead ? lead.solved / lead.total : 0) * 100 + '%');
    button.setAttribute('aria-label', label);
    button.title = label;
    if (!dialog.open) return;
    get('[data-daily-count]').textContent = pending ? 'Se încarcă…' :
      (done ? '🔥 Obiectiv îndeplinit · ' : '') + solved + ' din ' + goal + ' rezolvate';
    dailyBar.max = goal;
    dailyBar.value = solved;
    get('[data-streak]').textContent = pending ? '' : streak ? 'Serie activă · ' + streak + (streak === 1 ? ' zi' : ' zile') : 'Seria începe cu prima rezolvare.';
    const targets = [...new Set([3,5,10,goal])].sort((a,b)=>a-b);
    if (goalControl.options.length !== targets.length ||
        targets.some((value,index)=>goalControl.options[index].value !== String(value))) {
      goalControl.replaceChildren(...targets.map(target=>new Option(target + ' pe zi',target)));
    }
    goalControl.value = goal;
    goalControl.disabled = pending;
    showCourses(courses, active, pending);
    renderActivity(library, workspace, account, pending);
  }

  function watchDate() {
    const now = new Date();
    const midnight = new Date(now);
    midnight.setHours(24,0,0,0);
    setTimeout(() => { refresh(); watchDate(); }, midnight - now + 20);
  }
  for (const event of ['polymath:progress','polymath:account','polymath:catalog-changed','hashchange','pageshow','storage']) {
    window.addEventListener(event, () => refresh());
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
  watchDate();
  refresh();
})();
