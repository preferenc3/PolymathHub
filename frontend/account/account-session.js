(function () {
  "use strict";
  const $ = id => document.getElementById(id);
  const account = { user: null, admin: false, configured: false, ready: false, revision: null, sync: "", loading: false, dirty: false, saving: null, timer: null, authenticating: false };
  window.PolymathAccount = account;
  let sessionState = "checking";
  let sessionError = "";
  let accessRequest = 0;
  const text = value => String(value ?? "").replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
  const accountIcon = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>';
  async function api(path, options = {}) {
    const response = await fetch(path, { ...options, credentials: "same-origin", cache: "no-store", headers: { "Content-Type": "application/json", ...options.headers }, signal: AbortSignal.timeout(options.method === "POST" ? 28_000 : 12_000) });
    let data; try { data = await response.json(); } catch { data = {}; }
    if (!response.ok) { const error = new Error(data.error || "Serviciul nu este disponibil momentan."); error.status = response.status; throw error; }
    return data;
  }
  function snapshot() {
    const course = structuredClone(window.PolymathApp.snapshot().state);
    delete course.user; delete course.customLessons;
    return { course, vocabulary: window.PolymathStudio.vocabularySnapshot(), revision: account.revision };
  }
  function stored(key, fallback) { try { return JSON.parse(localStorage.getItem(key) || "null") || fallback; } catch { return fallback; } }
  const pendingKey = userId => "polymath_pending_progress_v1:" + userId;
  function pendingProgress(userId) {
    const value = stored(pendingKey(userId), null);
    return value && value.course && value.vocabulary && (value.revision === null || Number.isSafeInteger(value.revision)) ? value : null;
  }
  function retainPending(value = snapshot()) {
    if (!account.user) return;
    try { localStorage.setItem(pendingKey(account.user.id), JSON.stringify(value)); } catch { /* Existing account storage remains the fallback when storage is full. */ }
  }
  function clearPending(userId, expected) {
    try {
      // A second tab may have queued newer work while this request was in flight.
      if (!expected || localStorage.getItem(pendingKey(userId)) === JSON.stringify(expected)) localStorage.removeItem(pendingKey(userId));
    } catch { /* Storage may be unavailable. */ }
  }
  function emptyVocabulary() { return { saved: [], learned: [], cache: [] }; }
  function restoreProgress(course, vocabulary, userId) {
    account.restoring = true;
    try {
      window.PolymathStudio.replaceVocabulary(vocabulary);
      window.PolymathApp.replaceProgress(course, userId);
    } finally { account.restoring = false; }
  }
  function initials(user) {
    const parts = (user.name || user.email || "").trim().split(/\s+/).filter(Boolean);
    return parts.slice(0, 2).map(part => [...part][0].toUpperCase()).join("") || "?";
  }
  const avatarGroups = window.ProfileAvatars || {};
  const avatarChoices = new Map(Object.values(avatarGroups).flat().map(entry => [entry[0], entry]));
  const themes = [
    ["daylight-clean", "Crem"], ["emerald-forest", "Pădure"], ["ocean-deep", "Cobalt"],
    ["ruby-clay", "Rodie"], ["cyber-dark", "Noapte"], ["sepia-book", "Sepia"],
    ["neon-amethyst", "Violet"], ["sunset-amber", "Chihlimbar"]
  ];
  const themeKey = "polymath_appearance";
  function avatarMark(user) {
    const [id, , symbol, style] = avatarChoices.get(user.avatar) || [];
    const content = id?.startsWith("solid-") ? "" : (symbol || initials(user));
    return `<span class="avatar-mark${style ? " avatar-" + style : ""}" aria-hidden="true">${text(content)}</span>`;
  }
  function avatarPicker(user) {
    const selected = avatarChoices.has(user.avatar) ? user.avatar : "initials";
    const currentGroup = Object.keys(avatarGroups).find(group => avatarGroups[group].some(([id]) => id === selected));
    return `<fieldset class="avatar-picker"><legend>Alege avatarul</legend>
      <div class="avatar-collections" role="group" aria-label="Colecții de avatare">
        ${Object.keys(avatarGroups).map(group => `<button type="button" data-avatar-category="${text(group)}" aria-pressed="${group === currentGroup}">${text(group)}</button>`).join("")}
      </div>
      ${Object.entries(avatarGroups).map(([group, entries]) => `<div class="avatar-grid" data-avatar-group="${text(group)}" ${group === currentGroup ? "" : "hidden"}>
        ${entries.map(([id, label]) => `<label title="${text(label)}"><input type="radio" name="avatar" value="${id}" aria-label="${text(label)}" ${id === selected ? "checked" : ""}>${avatarMark({...user, avatar:id})}</label>`).join("")}
      </div>`).join("")}
      <p class="avatar-caption" aria-live="polite">Avatar ales · <strong data-avatar-label>${text(avatarChoices.get(selected)?.[1])}</strong></p>
    </fieldset>`;
  }
  function applyAppearance(value) {
    if (!themes.some(([id]) => id === value)) return;
    document.documentElement.setAttribute("data-theme", value);
  }
  function appearancePicker() {
    const selected = document.documentElement.getAttribute("data-theme") || "daylight-clean";
    return `<fieldset class="appearance-picker"><legend>Paleta interfeței</legend>
      ${themes.map(([id, label]) => `<label class="palette-option">
        <input type="radio" name="appearance" value="${id}" ${id === selected ? "checked" : ""}>
        <span class="theme-preview" data-palette="${id}" aria-hidden="true"><b>Aa</b><i></i><i></i></span>
        <span class="palette-name">${label}<span aria-hidden="true">✓</span></span>
      </label>`).join("")}</fieldset>`;
  }

  const guestBannerKey = 'polymath_guest_banner';
  function currentBanner() {
    if (account.user) return account.user.banner || 'rings';
    try {
      const saved = localStorage.getItem(guestBannerKey);
      return Object.hasOwn(window.ProfilePatterns, saved) ? saved : 'rings';
    } catch { return 'rings'; }
  }
  function bannerPicker(selected) {
    const options = Object.entries(window.ProfilePatterns).map(([id, label]) => `<label class="palette-option banner-option">
      <input type="radio" name="banner" value="${id}" ${selected === id ? 'checked' : ''}>
      <span class="pattern-preview" data-pattern="${id}" aria-hidden="true"></span>
      <span class="palette-name">${label}<span aria-hidden="true">✓</span></span>
    </label>`).join('');
    return `<form class="banner-form" data-account-action="banner">
      <fieldset class="banner-picker"><legend>Modelul copertei</legend>${options}</fieldset>
      ${account.user ? '<button type="submit" class="studio-primary" disabled>Salvează coperta</button>' : ''}
      <p class="banner-status" role="status"></p></form>`;
  }
  function profileShell(body, mode) {
    const user = account.user;
    const heading = user ? text(user.name) : mode === 'register' ? 'Creează un cont' : 'Profilul tău';
    const banner = currentBanner();
    return `<header class="profile-cover" data-pattern="${banner}">
      <div class="profile-cover-copy"><p>PolymathHub</p>
      <h2 id="auth-title" tabindex="-1" autofocus>${user ? `<span id="settings-account-name">${heading}</span>` : heading}</h2>
      ${user ? `<span class="profile-email">${text(user.email)}</span>` : ''}</div>
      <span class="settings-avatar" aria-hidden="true">${user ? avatarMark(user) : accountIcon}</span>
      <button type="button" class="dialog-close" data-close-account aria-label="Închide profilul">×</button>
    </header>
    <div class="profile-tabs" role="tablist" aria-label="Setări profil">
      <button id="profile-tab-account" role="tab" type="button" aria-controls="profile-pane-account" aria-selected="true">Cont</button>
      <button id="profile-tab-colors" role="tab" type="button" aria-controls="profile-pane-colors" aria-selected="false" tabindex="-1">Culori</button>
    </div>
    <section id="profile-pane-account" role="tabpanel" aria-labelledby="profile-tab-account">${body}</section>
    <section id="profile-pane-colors" role="tabpanel" aria-labelledby="profile-tab-colors" hidden>
      ${bannerPicker(banner)}
      ${appearancePicker()}<p class="palette-note">Culoarea aleasă se aplică imediat pe acest dispozitiv.</p>
    </section>`;
  }
  function selectProfileTab(button, focus = true) {
    for (const tab of button.parentElement.querySelectorAll('[role="tab"]')) {
      const active = tab === button;
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
      $(tab.getAttribute('aria-controls')).hidden = !active;
    }
    if (focus) button.focus({preventScroll:true});
  }
  function renderControl() {
    const button = $("account-control").querySelector("button");
    const label = account.user ? "Setări cont" : (sessionState === "available" ? "Intră în cont" : "Deschide profilul");
    button.setAttribute("aria-label", label);
    button.title = label;
    button.innerHTML = account.user ? avatarMark(account.user) : accountIcon;
    const panel = $("account-dialog");
    if (panel?.open && panel.querySelector("[data-session-status]")) open();
    if ($("account-sync")) $("account-sync").textContent = account.sync;
    if (panel?.open && account.user) {
      for (const action of panel.querySelectorAll("[data-waits-for-progress]")) action.disabled = account.loading;
      const retry = panel.querySelector("[data-retry-account]");
      if (retry) retry.hidden = account.loading || (account.ready && !account.dirty);
    }
    const adminLink = $("admin-shortcut");
    if (adminLink) {
      adminLink.hidden = !account.admin;
      if (location.hash === "#administrare") adminLink.setAttribute("aria-current","page");
      else adminLink.removeAttribute("aria-current");
    }
    syncAdminWorkspace();
    window.PolymathInbox?.sync(api, account);
    window.dispatchEvent(new Event("polymath:account"));
  }
  async function applyUser(user, { discardPending = false } = {}) {
    account.recovering = account.user?.id === user.id && !discardPending;
    account.loading = true;
    clearTimeout(account.timer);
    if (account.saving) await account.saving;
    account.ready = false;
    account.user = user;
    account.admin = false;
    account.dirty = false;
    account.sync = "Se încarcă progresul…";
    renderControl();
    let pending = discardPending ? null : pendingProgress(user.id);
    const headers = { "X-Polymath-Account": user.id };
    const request = ++accessRequest;
    api("/api/admin-accounts?action=access", { headers }).then(result => {
      if (request === accessRequest && account.user?.id === user.id) {
        account.admin = result.allowed === true;
        renderControl();
      }
    }).catch(() => { /* The profile and personal progress remain available. */ });
    try {
      const result = await api("/api/progress", { headers });
      if (account.recovering) pending = pendingProgress(user.id);
      const progress = result.progress;
      account.revision = progress?.revision ?? null;
      // Keep unsynced work after a reload. Only replay it against the version it was based on.
      restoreProgress(pending?.course || progress?.course || null, pending?.vocabulary || progress?.vocabulary || emptyVocabulary(), user.id);
      if (discardPending) clearPending(user.id);
      account.dirty = Boolean(pending);
      account.ready = !pending || pending.revision === account.revision;
      if (pending) {
        account.revision = pending.revision;
        account.sync = account.ready ? "Modificările păstrate pe dispozitiv se vor sincroniza."
          : "Progresul s-a schimbat în altă sesiune. Modificările tale rămân pe acest dispozitiv; reîncarcă din cont doar dacă vrei să le înlocuiești.";
      } else account.sync = progress ? "Progresul contului este actualizat." : "Cont conectat. Progresul se va salva automat.";
    } catch {
      if (account.recovering) pending = pendingProgress(user.id);
      account.revision = pending?.revision ?? null;
      account.dirty = Boolean(pending);
      restoreProgress(pending?.course || window.PolymathApp.accountProgress?.(user.id) || stored("polymath_edtech_state_v2:" + user.id, null), pending?.vocabulary || stored("polymath_vocabulary_v1:" + user.id, emptyVocabulary()), user.id);
      account.sync = "Sincronizarea nu este disponibilă. Încearcă să reîncarci progresul contului.";
    } finally {
      account.loading = false;
      account.recovering = false;
      renderControl();
      if (account.ready && account.dirty) queueSave();
    }
  }
  function flush() {
    if (account.saving) return account.saving;
    if (!account.ready || !account.user || !account.dirty) return;
    account.dirty = false;
    account.sync = "Se salvează progresul…";
    renderControl();
    const headers = { "X-Polymath-Account": account.user.id };
    const savingUserId = account.user.id;
    const payload = snapshot();
    retainPending(payload);
    account.saving = api("/api/progress", { method: "PUT", headers, body: JSON.stringify(payload) })
      .then(result => {
        account.revision = result.revision;
        account.sync = "Progres salvat în cont.";
        if (account.dirty) retainPending();
        else clearPending(savingUserId, payload);
      })
      .catch(error => {
        account.sync = error.message;
        account.dirty = true;
        account.ready = false;
        window.PolymathApp.toast(error.status === 412 ? error.message
          : error.status === 409 ? "Progres actualizat în altă sesiune. Deschide setările contului pentru reîncărcare."
          : "Progresul contului nu s-a putut sincroniza. Verifică setările contului.");
      })
      .finally(() => {
        account.saving = null;
        renderControl();
        if (account.ready && account.dirty) queueSave();
      });
    return account.saving;
  }
  function queueSave() {
    if (!account.user || account.restoring || (account.loading && !account.recovering)) return;
    account.dirty = true;
    retainPending();
    clearTimeout(account.timer);
    if (account.ready && !account.loading) account.timer = setTimeout(flush, 900);
  }
  function dialog() {
    if (!$("account-dialog")) {
      const element = document.createElement("dialog"); element.id = "account-dialog"; element.className = "auth-dialog";
      element.setAttribute("aria-labelledby", "auth-title");
      let pressedBackdrop = false;
      const outside = event => {
        const box = element.getBoundingClientRect();
        return event.target === element && (event.clientX < box.left || event.clientX >= box.right || event.clientY < box.top || event.clientY >= box.bottom);
      };
      element.addEventListener("pointerdown", event => { pressedBackdrop = outside(event); });
      element.addEventListener("click", event => { if (pressedBackdrop && outside(event)) element.close(); });
      element.addEventListener("close", () => $("account-control")?.querySelector("button")?.focus());
      document.body.appendChild(element);
    }
    return $("account-dialog");
  }
  function open(mode = "login") {
    if (account.authenticating) return;
    const element = dialog();
    const colorsTab = $('profile-tab-colors');
    const colorsOpen = element.open && colorsTab?.getAttribute('aria-selected') === 'true';
    const refocusColorsTab = colorsOpen && document.activeElement === colorsTab;
    let body;
    if (sessionState !== "available") {
      const checking = sessionState === "checking";
      body = `<p class="profile-status" data-session-status role="status">${checking ? "Se verifică sesiunea…" : text(sessionError)}</p>
        ${checking ? "" : '<button type="button" class="studio-secondary" data-check-session>Reîncearcă</button>'}`;
    } else if (account.user) {
      body = `<details class="settings-group" name="account-section" open><summary>Profil și avatar</summary>
        <form class="auth-form settings-form" data-account-action="profile">
          ${avatarPicker(account.user)}
          <label>Nume afișat<input type="text" name="name" autocomplete="nickname" maxlength="60" required value="${text(account.user.name)}"></label>
          <button class="studio-primary" type="submit">Salvează profilul</button>
        </form></details>
        <details class="settings-group" name="account-section"><summary>Schimbă parola</summary>
          <form class="auth-form settings-form" data-account-action="password">
            <label>Parola actuală<input type="password" name="currentPassword" autocomplete="current-password" maxlength="128" required></label>
            <label>Parola nouă<input type="password" name="password" autocomplete="new-password" minlength="10" maxlength="128" required></label>
            <label>Repetă parola nouă<input type="password" name="repeatPassword" autocomplete="new-password" minlength="10" maxlength="128" required></label>
            <button class="studio-primary" type="submit">Salvează parola</button>
          </form>
        </details>
        <details class="settings-group" name="account-section"><summary>Resetează progresul</summary>
          <form class="auth-form settings-form" data-account-action="reset">
            <p>Șterge exercițiile, greșelile și punctele salvate în cont. Rezultatele atelierului SQL sunt stocate separat în browser.</p>
            <label>Scrie RESETEAZĂ<input name="confirmation" autocomplete="off" maxlength="10" required></label>
            ${window.PolymathSqlCourse ? '<label class="settings-check"><input type="checkbox" name="includeWorkshop"><span>Include progresul atelierului SQL din acest browser</span></label>' : ""}
            <button class="settings-danger" data-waits-for-progress ${account.loading ? "disabled" : ""} type="submit">Resetează progresul</button>
          </form>
        </details>
        <details class="settings-group" name="account-section"><summary>Șterge contul</summary>
          <form class="auth-form settings-form" data-account-action="delete">
            <p>Contul și progresul salvat în el vor fi șterse definitiv.</p>
            <label>Parola actuală<input type="password" name="currentPassword" autocomplete="current-password" maxlength="128" required></label>
            <label>Scrie ȘTERGE<input name="confirmation" autocomplete="off" maxlength="6" required></label>
            <button class="settings-danger" data-waits-for-progress ${account.loading ? "disabled" : ""} type="submit">Șterge definitiv contul</button>
          </form>
        </details>
        <p id="auth-feedback" class="settings-feedback" role="status"></p>
        <div class="settings-footer">
          <p id="account-sync" class="account-sync" role="status">${text(account.sync)}</p>
          <button type="button" class="studio-primary" data-retry-account ${account.loading || (account.ready && !account.dirty) ? "hidden" : ""}>Reîncearcă sincronizarea</button>
          <button class="studio-secondary" type="button" data-waits-for-progress ${account.loading ? "disabled" : ""} data-reload-account>Reîncarcă progresul</button>
          <button type="button" class="studio-secondary" data-waits-for-progress ${account.loading ? "disabled" : ""} data-logout-account>Deconectează-te</button>
        </div>`;
    } else {
      const register = mode === "register";
      body = `<h3 class="account-form-title">${register ? 'Date de conectare' : 'Conectează-te'}</h3><p class="auth-intro">Salvează progresul și revino la el de pe alt dispozitiv.</p><form id="auth-form" class="auth-form" data-mode="${mode}"><label>Email<input type="email" name="email" autocomplete="username" maxlength="254" required></label><label>Parolă<input type="password" name="password" autocomplete="${register ? "new-password" : "current-password"}" minlength="10" maxlength="128" required></label><button class="studio-primary" type="submit">${register ? "Creează contul" : "Conectează-te"}</button></form><div id="auth-feedback" role="status" aria-live="polite"></div><p class="auth-switch">${register ? 'Ai deja cont? <button type="button" data-auth-mode="login">Conectează-te</button>' : 'Nu ai cont? <button type="button" data-auth-mode="register">Creează unul</button>'}</p>${register ? '<p class="auth-note">Folosește un email în format valid ca identificator și o parolă de minimum 10 caractere. Nu trebuie să ai acces la căsuța poștală.</p>' : ""}`;
    }
    element.innerHTML = profileShell(body, mode);
    if (colorsOpen) selectProfileTab($('profile-tab-colors'), false);
    let adminLink = document.querySelector(".admin-shortcut");
    if (!adminLink) {
      adminLink = document.createElement("a");
      adminLink.className = "admin-shortcut";
      adminLink.href = "/#administrare";
      adminLink.textContent = "Administrare";
      $("account-control").before(adminLink);
    }
    adminLink.hidden = !account.admin;
    syncAdminWorkspace();
    window.PolymathInbox?.sync(api, account);
    if (!element.open) element.showModal();
    (refocusColorsTab ? $('profile-tab-colors') : $('auth-title')).focus({preventScroll:true});
  }

  const adminDateFormat = new Intl.DateTimeFormat("ro-RO", { dateStyle: "short", timeStyle: "short" });
  function formatAdminDate(value) {
    if (!value) return "—";
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? "—" : adminDateFormat.format(date);
  }

  const adminSections = {overview:"Statistici",people:"Oameni",lesson:"Lecții",topic:"Teme",domain:"Domenii",lab:"Laboratoare",aspect:"Aspect"};
  function syncAdminWorkspace() {
    const shortcut = $("admin-shortcut");
    if (shortcut) {
      if (location.hash === "#administrare") shortcut.setAttribute("aria-current","page");
      else shortcut.removeAttribute("aria-current");
    }
    const host = $("admin-workspace");
    if (!host) return;
    if (account.admin && account.user && !account.loading) {
      if (host.dataset.owner === account.user.id) return;
      host.dataset.owner = account.user.id;
      mountAdmin(host, account.user.id);
      return;
    }
    delete host.dataset.owner;
    host.innerHTML = `<h1>Administrare</h1>${!account.checked || account.loading || account.authenticating
      ? '<p role="status">Se verifică accesul…</p>' : account.user
      ? '<p>Accesul este disponibil administratorilor.</p>'
      : '<p>Intră în contul de administrator pentru a continua.</p><button class="primary" type="button" data-open-account>Intră în cont</button>'}`;
  }
  window.addEventListener("polymath:admin-workspace", syncAdminWorkspace);

  function mountAdmin(element, userId) {
    const isOpen = () => element.isConnected && account.admin && account.user?.id === userId;
    element.innerHTML = `
      <header class="admin-heading"><h1 id="admin-title">Administrare</h1><a href="/biblioteca.html#exploreaza">Deschide catalogul ↗</a></header>
      <div class="admin-layout">
      <nav class="admin-sections" aria-label="Secțiuni de administrare">
        ${Object.entries(adminSections).map(([key,label])=>`<button type="button" data-admin-view="${key}">${label}</button>`).join("")}
      </nav>
      <div class="admin-main">
      <section data-admin-overview>
        <h2>Statistici</h2>
        <div class="admin-metrics">
          ${["people","domain","topic","lesson","lab"].map(key=>`<button type="button" data-admin-view="${key}" class="admin-metric"><span>${adminSections[key]}</span><strong data-metric="${key}">—</strong></button>`).join("")}
        </div>
        <p class="admin-stat-footnote">Conținutul include materialele din bibliotecă și pe cele salvate în editor, inclusiv ciornele.</p>
        <p role="status" data-overview-status></p>
        <button type="button" class="studio-secondary" data-retry-overview hidden>Reîncearcă</button>
      </section>
      <section data-content-editor hidden></section>
      <section data-admin-accounts hidden>
      <h2>Oameni</h2>
      <dl class="admin-summary" hidden>
        <div><dt>Conturi în total</dt><dd data-stat="total"></dd></div>
        <div><dt>Conectate în ultimele 7 zile</dt><dd data-stat="active_7d"></dd></div>
        <div><dt>Cu progres salvat</dt><dd data-stat="with_progress"></dd></div>
      </dl>
      <form class="admin-search">
        <label for="admin-search-input">Caută după nume sau email</label>
        <div><input type="search" id="admin-search-input" maxlength="120" autocomplete="off">
        <button type="submit" class="studio-primary">Caută</button></div>
      </form>
      <p class="account-sync" role="status" data-admin-status></p>
      <div class="admin-grant-confirm" data-admin-confirm hidden>
        <p data-admin-recipient></p>
        <button type="button" class="studio-primary" data-admin-grant>Confirmă rolul</button>
        <button type="button" class="studio-secondary" data-admin-cancel>Anulează</button>
      </div>
      <section data-progress-panel class="admin-progress-panel" aria-label="Fișa de progres" hidden></section>
      <div class="admin-table-wrap" hidden>
        <table class="admin-table">
          <thead><tr><th scope="col">Nume și email</th><th scope="col">Creat la</th><th scope="col">Ultima conectare</th>
            <th scope="col">XP</th><th scope="col">${window.PolymathSqlCourse ? "Exerciții SQL" : "Lecții parcurse"}</th><th scope="col">${window.PolymathSqlCourse ? "De repetat" : "Cuvinte salvate"}</th>${window.PolymathSqlCourse ? '<th scope="col">Proiect final</th>' : ""}<th scope="col">Rol</th><th scope="col">Progres</th></tr></thead>
          <tbody></tbody>
        </table>
      </div>
      <nav class="admin-pagination" aria-label="Paginile listei de conturi" hidden>
        <button type="button" class="studio-secondary" data-admin-prev>Anterior</button>
        <span data-admin-page></span>
        <button type="button" class="studio-secondary" data-admin-next>Următor</button>
      </nav></section></div></div>`;
    const select = selector => element.querySelector(selector);
    const editor = select("[data-content-editor]");
    const overview = select("[data-admin-overview]");
    const accounts = select("[data-admin-accounts]");
    const overviewStatus = select("[data-overview-status]");
    const overviewRetry = select("[data-retry-overview]");
    let activeSection = "overview";
    let overviewRequest = 0;
    async function loadOverview() {
      const request = ++overviewRequest;
      overviewRetry.hidden = true;
      overviewStatus.textContent = "Se încarcă statisticile…";
      try {
        const values = await window.PolymathCatalog.statistics(api, userId);
        if (!isOpen() || request !== overviewRequest) return;
        for (const metric of overview.querySelectorAll("[data-metric]")) {
          metric.textContent = Number(values[metric.dataset.metric]).toLocaleString("ro");
        }
        overviewStatus.textContent = `${values.active} conturi conectate în ultimele 7 zile · ${values.progress} cu progres salvat`;
      } catch (error) {
        if (!isOpen() || request !== overviewRequest) return;
        overviewStatus.textContent = error.message;
        overviewRetry.hidden = false;
      }
    }
    overviewRetry.onclick = loadOverview;
    function showSection(section) {
      activeSection = section;
      element.classList.remove("viewing-progress");
      element.setAttribute("aria-labelledby", "admin-title");
      overview.hidden = section !== "overview";
      accounts.hidden = section !== "people";
      editor.hidden = !overview.hidden || !accounts.hidden;
      for (const tab of element.querySelectorAll(".admin-sections button")) {
        if (tab.dataset.adminView === section) tab.setAttribute("aria-current", "page");
        else tab.removeAttribute("aria-current");
      }
      if (section === "overview") return loadOverview();
      if (section === "people") return loadAccounts(1);
      const mount = document.createElement("div");
      const heading = document.createElement("h2");
      heading.textContent = adminSections[section];
      editor.replaceChildren(heading,mount);
      if (section === "aspect") window.PolymathCatalog.editAppearance(mount, api, userId);
      else window.PolymathCatalog.edit(mount, api, userId, section);
    }
    for (const button of element.querySelectorAll("[data-admin-view]")) {
      button.onclick = () => {
        if (activeSection !== button.dataset.adminView) {
          showSection(button.dataset.adminView);
          const heading = element.querySelector(".admin-main > section:not([hidden]) > h2");
          if (heading) { heading.tabIndex = -1; heading.focus({preventScroll:true}); }
        }
      };
    }
    const status = select("[data-admin-status]");
    const rows = select("tbody");
    const stats = select(".admin-summary");
    const table = select(".admin-table-wrap");
    const pager = select(".admin-pagination");
    const prev = select("[data-admin-prev]");
    const next = select("[data-admin-next]");
    let page = 1;
    let query = "";
    let requestId = 0;
    let granting = false;
    let selected = null;
    const progressPanel = select("[data-progress-panel]");
    let progressSelection = 0;
    const confirmation = select("[data-admin-confirm]");
    const grant = select("[data-admin-grant]");
    function clearSelection() {
      selected = null;
      confirmation.hidden = true;
    }

    async function loadAccounts(requestedPage, message = "") {
      clearSelection();
      progressSelection++;
      progressPanel.hidden = true;
      const currentRequest = ++requestId;
      const isCurrent = () => isOpen() && requestId === currentRequest && account.user?.id === userId;
      const params = new URLSearchParams({ page: requestedPage, q: query });
      status.textContent = "Se încarcă lista de conturi…";
      rows.replaceChildren();
      table.hidden = pager.hidden = true;
      try {
        const data = await api("/api/admin-accounts?" + params, {
          headers: { "X-Polymath-Account": userId }
        });
        if (!isCurrent()) return;
        const pages = Math.max(1, Math.ceil(data.matched / data.page_size));
        page = data.page;
        for (const field of stats.querySelectorAll("[data-stat]")) {
          field.textContent = data.summary[field.dataset.stat];
        }
        stats.hidden = false;
        rows.innerHTML = data.accounts.map(row => `<tr>
          <th scope="row"><strong>${text(row.name)}</strong><span>${text(row.email || "—")}</span></th>
          <td>${text(formatAdminDate(row.created_at))}</td><td>${text(formatAdminDate(row.last_sign_in_at))}</td>
          <td>${text(row.xp)}</td><td>${text(window.PolymathSqlCourse ? row.sql_completed : row.lessons)}</td><td>${text(window.PolymathSqlCourse ? row.sql_review : row.saved_words)}</td>${window.PolymathSqlCourse ? `<td>${text(row.sql_project)}/3</td>` : ""}
          <td>${row.id === userId ? '<span class="admin-role">Administrator · Tu</span>' : row.is_admin ? `<span class="admin-role">Administrator</span> <button type="button" class="studio-secondary" data-pick-admin="${text(row.id)}" data-role-action="revoke" aria-label="Retrage rolul de administrator pentru ${text(row.email || row.name)}">Retrage rolul</button>`
            : row.id ? `<button type="button" class="studio-secondary" data-pick-admin="${text(row.id)}" aria-label="Acordă rol de administrator pentru ${text(row.email || row.name)}">Acordă rol</button>` : "Utilizator"}</td>
          <td><button type="button" class="studio-secondary" data-inspect="${text(row.id)}">Fișă de progres</button></td>
        </tr>`).join("");
        table.hidden = data.accounts.length === 0;
        pager.hidden = pages === 1;
        prev.disabled = page === 1;
        next.disabled = page >= pages;
        select("[data-admin-page]").textContent = `Pagina ${page} din ${pages}`;
        status.textContent = message || (data.matched === 0 ? "Niciun cont găsit." : `Conturi găsite: ${data.matched}`);
      } catch (error) {
        if (!isCurrent()) return;
        stats.hidden = true;
        status.textContent = error.message || "Lista de conturi nu a putut fi încărcată.";
      }
    }

    async function inspectProgress(trigger, notice = "") {
      const target = trigger.dataset.inspect;
      const label = trigger.closest("tr").querySelector("th span").textContent;
      const selection = ++progressSelection;
      const current = () => isOpen() && selection === progressSelection && account.user?.id === userId;
      const request = payload => api("/api/admin-accounts?action=progress", {
        method: "POST", headers: { "X-Polymath-Account": userId }, body: JSON.stringify({ userId: target, ...payload })
      });
      const name = trigger.closest("tr").querySelector("th strong").textContent;
      element.classList.add("viewing-progress");
      element.setAttribute("aria-labelledby", "dossier-title");
      progressPanel.hidden = false;
      progressPanel.innerHTML = `
        <div class="dossier-nav"><button type="button" data-dismiss><span aria-hidden="true">←</span> Utilizatori</button>
          <div>${target !== userId ? `<button type="button" data-direct-recipient="${text(target)}" data-recipient-name="${text(name)}">Trimite mesaj</button>` : ""}
          <button type="button" data-refresh>Actualizează</button></div></div>
        <div class="dossier-cover"><span>Fișă de progres</span><h2 id="dossier-title" tabindex="-1">${text(name)}</h2>
          ${label !== name ? `<p>${text(label)}</p>` : ""}</div>
        <div class="dossier-body" data-dossier-body><p role="status">Se încarcă progresul…</p></div>`;
      const get = selector => progressPanel.querySelector(selector);
      get("#dossier-title").focus();
      element.scrollTop = 0;
      get("[data-dismiss]").onclick = () => {
        progressSelection++;
        progressPanel.hidden = true;
        element.classList.remove("viewing-progress");
        element.setAttribute("aria-labelledby", "admin-title");
        trigger.focus();
      };
      get("[data-refresh]").onclick = () => inspectProgress(trigger);
      try {
        const data = await request({action: "inspect"});
        if (!current()) return;
        const labels = {bonus: "Bonus XP", restore: "Restabilire serie", goal: "Obiectiv zilnic"};
        const entries = data.history || [];
        const number = value => Number(value).toLocaleString("ro-RO");
        get("[data-dossier-body]").innerHTML = `
          <dl class="dossier-stats">
            <div><dt>Puncte XP</dt><dd>${number(data.xp)}</dd></div>
            <div><dt>Serie activă</dt><dd>${number(data.streak)} <small>zile</small></dd></div>
            <div><dt>Lecții parcurse</dt><dd>${number(data.lessons)}</dd></div>
            <div><dt>Obiectiv zilnic</dt><dd>${number(data.goal)} <small>ex./zi</small></dd></div>
          </dl>
          <div class="dossier-columns">
          <form class="dossier-form"><fieldset><legend>Intervenție</legend><div class="dossier-options">
            <label><input type="radio" name="operation" value="bonus" checked><span>Bonus XP</span></label>
            <label><input type="radio" name="operation" value="restore"><span>Serie</span></label>
            <label><input type="radio" name="operation" value="goal"><span>Obiectiv</span></label>
          </div></fieldset>
          <p data-restore-note hidden>${data.restorable ? `Poți recupera ${number(data.restorable)} zile din ultima serie pierdută.` : "Nu există o serie pierdută de recuperat."}</p>
          <label class="dossier-field" data-amount><span>XP de adăugat</span><input name="amount" type="number" inputmode="numeric" min="1" max="10000" step="1" required></label>
          <label class="dossier-field">Motiv<textarea name="reason" rows="2" maxlength="240" required></textarea></label>
          <button class="dossier-submit" type="submit">Acordă bonusul</button>
          <p role="status" data-result></p></form>
          <section class="dossier-history"><h3>Istoricul intervențiilor</h3>
          ${entries.length ? `<ol>${entries.map(row => `<li><strong>${text(labels[row.action])}</strong>
            <span class="dossier-change">${number(row.before_value)} → ${number(row.after_value)}</span>
            <p>${text(row.reason)}</p><small>${text(row.actor)} · ${text(formatAdminDate(row.created_at))}</small></li>`).join("")}</ol>`
            : '<p class="dossier-empty">Nicio intervenție înregistrată.</p>'}</section></div>`;
        get("[data-result]").textContent = notice;
        const form = get("form"), {operation, amount, reason} = form.elements;
        const submit = get("button[type=submit]");
        form.querySelector("fieldset").onchange = () => {
          const goal = operation.value === "goal";
          const restoring = operation.value === "restore";
          get("[data-amount]").hidden = amount.disabled = restoring;
          get("[data-restore-note]").hidden = !restoring;
          get("[data-amount] span").textContent = goal ? "Exerciții pe zi" : "XP de adăugat";
          amount.max = goal ? 100 : 10000;
          amount.value = goal ? data.goal : "";
          submit.disabled = restoring && !data.restorable;
          submit.textContent = goal ? "Salvează obiectivul" : restoring ? "Restabilește seria" : "Acordă bonusul";
        };
        let lastPayload, requestId;
        form.onsubmit = async event => {
          event.preventDefault();
          if (submit.disabled) return;
          const change = {action: operation.value, value: amount.disabled ? null : Number(amount.value), reason: reason.value.trim(), revision: data.revision};
          if (JSON.stringify(change) !== lastPayload) requestId = crypto.randomUUID();
          lastPayload = JSON.stringify(change);
          submit.disabled = true;
          form.querySelector("fieldset").disabled = true;
          get("[data-result]").textContent = "Se salvează…";
          try {
            await request({...change, requestId});
            if (!current()) return;
            if (change.action === "bonus") trigger.closest("tr").cells[3].textContent = String(data.xp + change.value);
            await inspectProgress(trigger, "Modificarea a fost salvată.");
          } catch (error) {
            if (current()) { get("[data-result]").textContent = error.message; submit.disabled = false; form.querySelector("fieldset").disabled = false; }
          }
        };
      } catch (error) {
        if (current()) get("[data-dossier-body] [role=status]").textContent = error.message;
      }
    }

    select(".admin-search").addEventListener("submit", event => {
      event.preventDefault();
      query = select("#admin-search-input").value.trim();
      loadAccounts(1);
    });
    table.addEventListener("click", event => {
      const inspect = event.target.closest("[data-inspect]");
      if (inspect && !granting) {
        clearSelection();
        inspectProgress(inspect);
        return;
      }
      const button = event.target.closest("[data-pick-admin]");
      if (!button || granting) return;
      selected = { action: button.dataset.roleAction || "grant", id: button.dataset.pickAdmin, label: button.closest("tr").querySelector("th span").textContent, button };
      progressSelection++;
      progressPanel.hidden = true;
      const revoke = selected.action === "revoke";
      grant.textContent = revoke ? "Confirmă retragerea" : "Confirmă acordarea";
      select("[data-admin-recipient]").textContent = revoke
        ? `Retragi rolul de administrator pentru ${selected.label}? Contul și progresul se păstrează.`
        : `Acorzi rolul de administrator pentru ${selected.label}? Va putea gestiona utilizatori, roluri și conținut.`;
      confirmation.hidden = false;
      select("[data-admin-cancel]").focus();
    });
    select("[data-admin-cancel]").addEventListener("click", () => {
      selected?.button.focus();
      clearSelection();
    });
    grant.addEventListener("click", async () => {
      if (!selected || granting) return;
      granting = true;
      grant.disabled = true;
      const target = selected;
      try {
        await api("/api/admin-accounts?action=" + target.action, {
          method: "POST", headers: { "X-Polymath-Account": userId }, body: JSON.stringify({ userId: target.id })
        });
        if (isOpen()) {
          select("#admin-search-input").focus();
          await loadAccounts(page, target.action === "revoke" ? "Rolul de administrator a fost retras." : "Rolul de administrator a fost acordat.");
        }
      } catch (error) {
        if (isOpen()) status.textContent = error.message;
      } finally {
        granting = grant.disabled = false;
      }
    });
    prev.addEventListener("click", () => loadAccounts(page - 1));
    next.addEventListener("click", () => loadAccounts(page + 1));
    showSection("overview");
  }
  function clearAccountCache(userId) {
    for (const prefix of ["polymath_last_study:", "pm_learning_workspace_v1:", "pm_sql_practice_v1:", "polymath_edtech_state_v2:", "polymath_vocabulary_v1:", "polymath_pending_progress_v1:"]) {
      try { localStorage.removeItem(prefix + userId); } catch { /* Storage may be unavailable. */ }
    }
  }

  function returnToGuest() {
    clearTimeout(account.timer);
    account.user = null;
    account.admin = account.ready = account.dirty = false;
    account.revision = null;
    restoreProgress(window.PolymathApp.guestProgress(), stored("polymath_vocabulary_v1", emptyVocabulary()), null);
    renderControl();
    $("account-dialog")?.close();
  }

  async function saveSetting(form) {
    const action = form.dataset.accountAction;
    if (!account.user || account.authenticating || (account.loading && action !== "profile" && action !== "password")) return;
    const values = new FormData(form);
    const body = Object.fromEntries(values);
    const feedback = action === "banner" ? form.querySelector(".banner-status") : $("auth-feedback");
    const submit = form.querySelector('button[type="submit"]');
    if (action === "password" && body.password !== body.repeatPassword) {
      feedback.textContent = "Parolele noi trebuie să coincidă.";
      form.elements.repeatPassword.focus();
      return;
    }
    delete body.repeatPassword;
    const changesProgress = action === "reset" || action === "delete";
    const wasReady = account.ready;
    const userId = account.user.id;
    account.authenticating = true;
    if (changesProgress) {
      account.ready = false;
      clearTimeout(account.timer);
    }
    submit.disabled = true;
    if (action === "banner") form.querySelectorAll('[name="banner"]').forEach(input => { input.disabled = true; });
    feedback.textContent = "Se salvează…";
    try {
      if (account.saving) await account.saving;
      const path = action === "reset" ? "/api/progress?action=reset" : "/api/account?action=" + action;
      const result = await api(path, {
        method: "POST", headers: { "X-Polymath-Account": userId }, body: JSON.stringify(body)
      });
      if (action === "delete") {
        clearAccountCache(userId);
        try { localStorage.removeItem("polymath-workshop-mistake:" + userId); } catch {}
        returnToGuest();
        window.PolymathApp.toast("Contul a fost șters.");
      } else if (action === "reset") {
        clearAccountCache(userId);
        if (body.includeWorkshop === "on") {
          try { localStorage.removeItem("polymath-university-sql-completed"); localStorage.removeItem("polymath-workshop-mistake:" + userId); } catch { /* Storage may be unavailable. */ }
        }
        account.dirty = false;
        account.revision = result.revision;
        account.ready = true;
        account.sync = "Progresul contului a fost resetat.";
        restoreProgress(null, emptyVocabulary(), userId);
        renderControl();
        form.reset();
        feedback.textContent = account.sync;
      } else {
        account.user = result.user;
        renderControl();
        if (action === "banner") {
          feedback.textContent = "Coperta a fost salvată în cont.";
        } else if (action === "profile") {
          $("settings-account-name").textContent = result.user.name;
          $("account-dialog").querySelector(".settings-avatar").innerHTML = avatarMark(result.user);
          form.elements.name.value = result.user.name;
          feedback.textContent = "Profilul a fost actualizat.";
        } else {
          form.reset();
          feedback.textContent = "Parola a fost actualizată.";
        }
      }
    } catch (error) {
      if (changesProgress && account.user) {
        account.ready = wasReady && ![409, 412].includes(error.status);
        if (account.ready && account.dirty) queueSave();
      }
      feedback.textContent = error.message;
    } finally {
      account.authenticating = false;
      if (action === "banner") {
        form.querySelectorAll('[name="banner"]').forEach(input => { input.disabled = false; });
        submit.disabled = form.elements.banner.value === currentBanner();
      } else submit.disabled = false;
    }
  }

  document.addEventListener("submit", async event => {
    if (event.target.matches("[data-account-action]")) {
      event.preventDefault();
      await saveSetting(event.target);
      return;
    }
    if (event.target.id !== "auth-form") return;
    event.preventDefault(); const form = event.target; const values = new FormData(form); const mode = form.dataset.mode;
    if (account.authenticating || account.loading || account.user) return;
    account.authenticating = true;
    const submit = form.querySelector('button[type="submit"]');
    submit.disabled = true;
    $("auth-feedback").textContent = "Se verifică datele…";
    try {
      const data = await api("/api/account?action=" + mode, { method: "POST", body: JSON.stringify({ email: values.get("email"), password: values.get("password") }) });
      form.reset(); await applyUser(data.user);
      $("account-dialog").close(); window.PolymathApp.toast(mode === "register" ? "Cont creat. Bine ai venit!" : "Te-ai conectat la cont.");
    } catch (error) { $("auth-feedback").innerHTML = `<p class="feedback-error">${text(error.message || "Conectarea nu a reușit. Încearcă din nou.")}</p>`; }
    finally { account.authenticating = false; submit.disabled = false; }
  });
  document.addEventListener("change", event => {
    const input = event.target;
    if (input.matches('input[name="avatar"]')) {
      input.closest(".avatar-picker").querySelector("[data-avatar-label]").textContent = avatarChoices.get(input.value)[1];
      const preview = input.closest('dialog')?.querySelector('.settings-avatar');
      if (preview && account.user) preview.innerHTML = avatarMark({...account.user, avatar: input.value});
    } else if (input.matches('input[name="banner"]')) {
      const form = input.form;
      input.closest('dialog').querySelector('.profile-cover').dataset.pattern = input.value;
      const status = form.querySelector('.banner-status');
      if (account.user) {
        form.querySelector('button[type="submit"]').disabled = input.value === currentBanner();
        status.textContent = '';
      } else {
        try {
          localStorage.setItem(guestBannerKey, input.value);
          status.textContent = 'Coperta a fost salvată pe acest dispozitiv.';
        } catch { status.textContent = 'Coperta este disponibilă pentru această vizualizare.'; }
      }
    } else if (input.matches('input[name="appearance"]')) {
      applyAppearance(input.value);
      try { localStorage.setItem(themeKey, input.value); } catch {}
      window.PolymathApp.setTheme?.(input.value);
    }
  });
  document.addEventListener("click", async event => {
    const button = event.target.closest("button"); if (!button) return;
    if (button.matches('.profile-tabs [role="tab"]')) {
      selectProfileTab(button);
    } else if (button.hasAttribute("data-avatar-category")) {
      const picker = button.closest(".avatar-picker");
      for (const category of picker.querySelectorAll("[data-avatar-category]")) category.setAttribute("aria-pressed", String(category === button));
      for (const group of picker.querySelectorAll("[data-avatar-group]")) group.hidden = group.dataset.avatarGroup !== button.dataset.avatarCategory;
    }
    else if (button.hasAttribute("data-check-session")) await loadSession();
    else if (button.hasAttribute("data-open-account")) open();
    else if (button.hasAttribute("data-open-inbox")) window.PolymathInbox.open(api, account, button);
    else if (button.hasAttribute("data-open-feedback")) {
      let returnTo = button;
      if (button.closest('#main-navigation')) {
        document.querySelector('.top-bar').classList.remove('menu-open');
        returnTo = $('shell-menu-toggle');
        returnTo.setAttribute('aria-expanded', 'false');
      } else if (button.closest('#explore-drawer')) returnTo = $('explore-button');
      openFeedback(returnTo);
    }
    else if (button.dataset.directRecipient && account.admin) {
      window.PolymathInbox.open(api, account, button, "direct");
    }
    else if (button.hasAttribute("data-close-account")) $("account-dialog").close();
    else if (button.dataset.authMode) open(button.dataset.authMode);
    else if (button.hasAttribute("data-retry-account") && account.user && !account.loading && !account.authenticating) {
      button.disabled = true;
      await applyUser(account.user);
      await flush();
      open();
    }
    else if (button.hasAttribute("data-reload-account") && account.user && !account.loading && !account.authenticating) {
      button.disabled = true;
      await applyUser(account.user, { discardPending: true });
      button.disabled = false;
    }
    else if (button.hasAttribute("data-logout-account") && account.user && !account.loading && !account.authenticating) {
      account.authenticating = true;
      button.disabled = true;
      try {
        await flush();
        if (account.dirty && account.ready) await flush();
        await api("/api/account?action=logout", {
          method: "POST", headers: { "X-Polymath-Account": account.user.id }, body: "{}"
        });
        returnToGuest();
        window.PolymathApp.toast("Ai ieșit din cont.");
      } catch (error) { $("auth-feedback").textContent = error.message; button.disabled = false; }
      finally { account.authenticating = false; }
    }
  });
  document.addEventListener('keydown', event => {
    const tab = event.target.closest?.('.profile-tabs [role="tab"]');
    if (!tab || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const tabs = [...tab.parentElement.querySelectorAll('[role="tab"]')];
    selectProfileTab(event.key === 'Home' ? tabs[0] : event.key === 'End' ? tabs.at(-1) : tabs.find(item => item !== tab));
  });
  window.addEventListener("polymath:progress", queueSave);
  window.addEventListener("online", () => {
    if (account.user && account.dirty && !account.loading && !account.authenticating) return applyUser(account.user);
  });
  document.addEventListener("visibilitychange", () => { if (document.hidden && account.ready && account.dirty) flush(); });
  function openFeedback(returnTo) {
    if (account.user) {
      window.PolymathInbox.open(api, account, returnTo, 'feedback');
    } else {
      open();
      $('account-dialog').addEventListener('close', () => {
        if (account.user) window.PolymathInbox.open(api, account, returnTo, 'feedback');
        else returnTo?.focus({preventScroll:true});
      }, {once:true});
    }
  }
  async function loadSession() {
    sessionState = "checking";
    try {
      renderControl();
      const result = await api("/api/account?action=session");
      account.configured = true;
      sessionState = "available";
      if (result.user) await applyUser(result.user);
    } catch (error) {
      account.configured = false;
      sessionState = "unavailable";
      sessionError = error.status ? error.message : "Legătura cu serviciul de conturi s-a întrerupt. Poți continua lecțiile pe acest dispozitiv.";
    } finally { account.checked = true; renderControl(); }
  }
  document.addEventListener("DOMContentLoaded", async () => {
    try { applyAppearance(localStorage.getItem(themeKey)); } catch {}
    const url = window.PolymathSqlCourse ? new URL(window.location.href) : null;
    const requestedProfile = url?.searchParams.get('profil');
    if (['1', 'culori'].includes(requestedProfile)) {
      url.searchParams.delete("profil");
      history.replaceState(history.state, "", url);
      open();
      if (requestedProfile === 'culori') selectProfileTab($('profile-tab-colors'), false);
    }
    await loadSession();
    if (url?.searchParams.get('feedback') === '1') {
      url.searchParams.delete('feedback');
      history.replaceState(history.state, '', url);
      openFeedback($('explore-button'));
    }
  });
})();
