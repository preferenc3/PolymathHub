(function(){
  "use strict";
  const builtins = {sql:"00000000-0000-4000-8000-000000000001",limbi:"00000000-0000-4000-8000-000000000002"};
  const labels = {domain:"Domeniu",topic:"Temă",lesson:"Lecție",lab:"Laborator",question:"Întrebare"};
  const parentsFor = {topic:["domain"],lesson:["topic"],lab:["domain","topic"],question:["topic","lesson","lab"]};
  const disciplines = ["Informatică și Programare", "Limbi Străine & Comunicare"];
  const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const link = id => "/#material?id=" + encodeURIComponent(id);
  const builtin = id => Object.values(builtins).includes(id);
  let items = [], preferences = {}, hidden = new Set(), loading = true, failed = false, fetchRevision = 0;

  async function refresh() {
    const revision = ++fetchRevision;
    try {
      const response = await fetch("/api/catalog",{cache:"no-store",signal:AbortSignal.timeout(10000)});
      if (!response.ok) throw Error();
      const data = await response.json();
      if (revision !== fetchRevision) return;
      items = data.items;
      hidden = new Set(data.hidden || []);
      preferences = data.preferences || {};
      document.documentElement.dataset.sitePalette = appearance().palette || "";
      failed = false;
    } catch {
      if (revision !== fetchRevision) return;
      failed = true;
    }
    loading = false;
    document.querySelectorAll("[data-catalog-links]").forEach(el => el.innerHTML = links());
    document.querySelectorAll("[data-catalog-view]").forEach(renderView);
    window.dispatchEvent(new Event("polymath:catalog-changed"));
  }
  function ordered(key, entries) {
    const ids = preferences[key]?.value;
    if (!Array.isArray(ids)) return entries;
    const ranks = new Map(ids.map((id,index)=>[id,index]));
    return [...entries].sort((a,b)=>(ranks.get(a.id) ?? Infinity) - (ranks.get(b.id) ?? Infinity));
  }
  const palettes = [["","Culorile implicite"],["forest","Verde pădure"],["ocean","Albastru marin"],["plum","Prună"],["clay","Teracotă"]];
  const illustrations = [["","Imaginea lecției recomandate"],["computing","Calculator"],["languages","Limbi străine"],["database","Baze de date"],["counting","Numărare"]];
  const defaultAppearance = {palette:"",illustration:"",image:""};
  const appearance = () => ({...defaultAppearance,...preferences.appearance?.value});
  const imageSource = value => /^data:image\/(png|jpeg|webp);base64,[a-z0-9+/]+={0,2}$/i.test(value.image || "") ? value.image :
    illustrations.some(([id])=>id && id===value.illustration) ? "/assets/editorial/" + value.illustration + ".webp" : "";

  function domains() {
    return items.filter(item => item.kind === "domain" &&
      (!builtin(item.id) || items.some(child => child.parent === item.id)))
      .map(item => ({...item, discipline: item.discipline || disciplines[Number(item.id === builtins.limbi)]}));
  }
  function links() {
    return domains().map(i =>
      `<a class="explore-destination" href="${link(i.id)}"><span class="explore-symbol"><img src="/assets/icons/book-open.svg" alt=""></span><span><strong>${esc(i.title)}</strong><small>${builtin(i.id)?"Teme suplimentare":"Teme și lecții"}</small></span><img class="explore-arrow" src="/assets/icons/caret-right.svg" alt=""></a>`
    ).join("");
  }
  function rows(list) {
    return list.map(i=>`<a class="course-row" href="${link(i.id)}"><span class="row-copy"><h3>${esc(i.title)}</h3></span><img class="icon" src="/assets/icons/arrow-right.svg" alt=""></a>`).join("");
  }
  function renderView(host) {
    const id = host.dataset.id;
    if (host.dataset.catalogView === "labs") {
      const labs = items.filter(item=>item.kind === "lab");
      host.innerHTML = labs.length ? `<section><h2>Laboratoare din catalog</h2>${rows(labs)}</section>` : "";
      return;
    }
    if (host.dataset.catalogView === "list") {
      const scope = host.dataset.domain;
      const list = scope ? items.filter(i=>i.parent === builtins[scope === "programare" ? "sql" : scope]) :
        items.filter(i=>i.kind === "domain" && (!builtin(i.id) || items.some(t=>t.parent === i.id)));
      host.innerHTML = list.length ? `<section><h2>Din catalog</h2>${rows(list)}</section>` : "";
      return;
    }
    const entry = items.find(i=>i.id === id && i.kind !== "question");
    if (!entry) {
      host.innerHTML = `<h1>${loading?"Se încarcă materialul…":failed?"Catalogul nu s-a putut încărca.":"Materialul nu mai este publicat."}</h1>${failed?'<button class="secondary" data-retry-catalog>Reîncearcă</button>':""} <a href="#cursuri">Înapoi la cursuri</a>`;
      host.querySelector("[data-retry-catalog]")?.addEventListener("click",refresh);
      return;
    }
    const parent = items.find(i=>i.id === entry.parent);
    const artwork = imageSource(entry);
    const children = ordered("order:material:" + id, items.filter(i=>i.parent === id));
    const sections = children.filter(item => item.kind !== "question");
    const questions = children.filter(item => item.kind === "question");
    host.innerHTML = `<a class="text-button" href="${parent?link(parent.id):"/biblioteca.html#exploreaza"}">← ${esc(parent?.title || "Cursuri")}</a><h1>${esc(entry.title)}</h1>
      ${entry.kind === "lab"?'<p class="section-label">Laborator · Fișă practică</p>':""}
      ${artwork?`<img class="catalog-artwork" src="${esc(artwork)}" alt="" loading="lazy">`:""}
      ${entry.body?`<section><h2>${entry.kind === "domain"?"Despre domeniu":"Teorie"}</h2><p class="catalog-prose">${esc(entry.body)}</p></section>`:""}
      ${entry.example?`<section><h2>Exemple</h2><p class="catalog-prose">${esc(entry.example)}</p></section>`:""}
      ${sections.length?`<section><h2>${entry.kind === "domain"?"Materiale":"Lecții și laboratoare"}</h2>${rows(sections)}</section>`:""}
      ${questions.length?`<section><h2>Practică</h2>${questions.map((q,index)=>`<form class="auth-form catalog-question" data-question="${esc(q.id)}"><label>${index+1}. ${esc(q.title)}<input name="answer" maxlength="500" required autocomplete="off"></label>${q.body?`<details><summary>Indiciu</summary><p class="catalog-prose">${esc(q.body)}</p></details>`:""}<button class="secondary" type="submit">Verifică răspunsul</button><p role="status"></p></form>`).join("")}</section>`:""}
      ${entry.kind === "domain" && !sections.length?"<p>Momentan nu sunt teme publicate în acest domeniu.</p>":""}`;
    for (const form of host.querySelectorAll("[data-question]")) {
      if (form.dataset.question === host.dataset.focusQuestion) form.elements.answer.focus();
      form.onsubmit = async e => {
        e.preventDefault();
        const answer = form.elements.answer.value.trim();
        const status = form.querySelector("[role=status]"), submit = form.querySelector("button");
        if (submit.disabled) return;
        submit.disabled = true;
        const q = children.find(i=>i.id === form.dataset.question);
        try {
          const response = await fetch("/api/catalog?action=check",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({id:q.id,answer}),signal:AbortSignal.timeout(12000)});
          const result = await response.json();
          if (!response.ok) throw Error(result.error || "Verificarea a eșuat.");
          if (!form.isConnected) return;
          status.textContent = result.correct?"Corect. "+q.example:"Mai încearcă. "+(q.body || "Recitește teoria și exemplul.");
          if (!result.correct) window.dispatchEvent(new CustomEvent("polymath:catalog-mistake",{detail:{at:new Date().toISOString(), id:entry.id, questionId:q.id, title:q.title, answer, feedback:status.textContent}}));
        } catch (error) { status.textContent = error.message; }
        finally { submit.disabled = false; }
      };
    }
  }
  async function edit(host, api, userId, initialKind = "lesson") {
    const headers = {"X-Polymath-Account":userId};
    host.innerHTML = `<p role="status">Se încarcă materialele…</p>`;
    let library, withdrawn;
    try {
      const data = await api("/api/catalog?action=admin",{headers});
      library = data.items;
      withdrawn = new Set(data.hidden);
      preferences = data.preferences || preferences;
    }
    catch (error) {
      host.innerHTML = `<p role="status">${esc(error.message)}</p><button class="studio-secondary" type="button">Reîncearcă</button>`;
      host.querySelector("button").onclick = () => edit(host,api,userId,initialKind);
      return;
    }
    host.innerHTML = `<h3>Adaugă sau editează</h3><div class="catalog-toolbar"><label>Tip de material<select data-kind>${Object.entries(labels).map(([value,label])=>`<option value="${value}">${label}</option>`).join("")}</select></label><label>Material<select data-existing></select></label></div><div data-fields></div><p role="status" data-editor-status></p>
      <details class="catalog-visibility"><summary>Ordine și vizibilitate în bibliotecă</summary><div data-visibility></div></details>`;
    const visibility = host.querySelector(".catalog-visibility");
    visibility.ontoggle = () => {
      if (visibility.open && !visibility.dataset.loaded) {
        visibility.dataset.loaded = "true";
        editVisibility(visibility.querySelector("[data-visibility]"), api, headers, withdrawn);
      }
    };
    const kind = host.querySelector("[data-kind]"), existing = host.querySelector("[data-existing]"), fields = host.querySelector("[data-fields]"), status = host.querySelector("[data-editor-status]");
    kind.value = initialKind;
    const path = i => {
      const parent = library.find(row=>row.id === i.parent);
      return parent ? path(parent) + " › " + i.title : i.title;
    };
    function list(selected="") {
      existing.innerHTML = `<option value="">Creează material</option>` + library.filter(i=>i.kind===kind.value && !builtin(i.id)).map(i=>`<option value="${esc(i.id)}">${esc(path(i))}${i.published?"":" · Ciornă"}</option>`).join("");
      existing.value = selected;
      form();
    }
    function form() {
      const type = kind.value, entry = library.find(i=>i.id===existing.value);
      const parents = library.filter(i=>parentsFor[type]?.includes(i.kind));
      status.textContent = "";
      if (type !== "domain" && !parents.length) {
        fields.innerHTML = `<p>Creează mai întâi ${type === "topic"?"un domeniu":type === "lesson"?"o temă":type === "lab"?"un domeniu sau o temă":"o temă, o lecție sau un laborator"}.</p>`;
        return;
      }
      fields.innerHTML = `<form class="auth-form settings-form catalog-form">
        ${type !== "domain"?`<label>${type === "topic"?"Domeniu":type === "lesson"?"Temă":type === "lab"?"Domeniu sau temă":"Temă, lecție sau laborator"}<select name="parent" ${entry?"disabled":""}>${parents.map(p=>`<option value="${esc(p.id)}" ${entry?.parent===p.id?"selected":""}>${esc(path(p))}</option>`).join("")}</select></label>`:""}
        ${type === "domain"?`<label>Disciplină<input name="discipline" list="catalog-disciplines" maxlength="80" value="${esc(entry?.discipline || disciplines[0])}" required></label>
          <datalist id="catalog-disciplines">${[...new Set([...disciplines,...library.map(item=>item.discipline).filter(Boolean)])].map(name=>`<option value="${esc(name)}"></option>`).join("")}</datalist>`:""}
        <label>${type === "question"?"Întrebare":"Titlu"}<input name="title" maxlength="250" value="${esc(entry?.title)}" required></label>
        <label>${type === "domain"?"Descriere":type === "question"?"Indiciu":"Teorie"}<textarea rows="4" name="body" maxlength="12000">${esc(entry?.body)}</textarea></label>
        ${type !== "domain"?`<label>${type === "question"?"Explicație după rezolvare":"Exemple"}<textarea rows="3" name="example" maxlength="6000">${esc(entry?.example)}</textarea></label>`:""}
        ${type === "question"?`<label>Răspuns corect<input name="answer" maxlength="500" required value="${esc(entry?.answer)}"></label>`:""}
        ${["lesson","lab"].includes(type)?`<label>Ilustrație<select name="illustration">${illustrations.map(([value,label])=>`<option value="${value}" ${entry?.illustration===value?"selected":""}>${value?label:"Fără ilustrație"}</option>`).join("")}</select></label>`:""}
        <label>Vizibilitate<select name="visibility"><option value="draft">Ciornă · ascuns din catalog</option><option value="public" ${entry?.published?"selected":""}>Publicat</option></select></label>
        <button class="studio-primary" type="submit">Salvează materialul</button></form>
        ${entry?.parent && entry.kind !== "question"?'<div data-material-order></div>':""}`;
      const orderHost = fields.querySelector("[data-material-order]");
      if (orderHost) {
        const siblings = library.filter(item=>item.parent === entry.parent && item.kind !== "question");
        editOrder(orderHost, "order:material:" + entry.parent, siblings, api, headers, entry.id);
      }
      const editor = fields.querySelector("form");
      editor.onsubmit = async e => {
        e.preventDefault();
        const f = editor.elements, submit = editor.querySelector("button");
        if (submit.disabled) return;
        const item = {kind:type,parent:entry?.parent || f.parent?.value || null,title:f.title.value.trim(),body:f.body.value.trim(),example:f.example?.value.trim() || "",answer:f.answer?.value.trim() || "",published:f.visibility.value === "public"};
        if (f.illustration) item.illustration = f.illustration.value;
        if (type === "domain") {
          const value = f.discipline.value.trim();
          item.discipline = disciplines.find(name => name.toLocaleLowerCase("ro") === value.toLocaleLowerCase("ro")) || value;
        }
        if (entry) Object.assign(item,{id:entry.id,revision:entry.revision});
        submit.disabled = kind.disabled = existing.disabled = true;
        status.textContent = "Se salvează…";
        try {
          const {id} = await api("/api/catalog?action=save",{method:"POST",headers,body:JSON.stringify(item)});
          Object.assign(item,{id,revision:(entry?.revision || 0)+1});
          if (entry) library[library.indexOf(entry)] = item; else library.push(item);
          list(id);
          let ancestor = library.find(i=>i.id===item.parent);
          while (ancestor?.published) ancestor = library.find(i=>i.id===ancestor.parent);
          status.textContent = !item.published?"Ciornă salvată.":ancestor?"Salvat. Publică și materialul părinte pentru a-l face vizibil.":"Material publicat.";
          await refresh();
        } catch (error) { status.textContent = error.message; }
        finally { submit.disabled = kind.disabled = existing.disabled = false; }
      };
    }
    kind.onchange = () => list();
    existing.onchange = form;
    list();
  }
  async function editVisibility(host, api, headers, withdrawn) {
    host.innerHTML = '<p role="status">Se încarcă biblioteca…</p>';
    let records;
    try {
      records = await inventory();
    } catch {
      host.innerHTML = '<p role="status">Biblioteca nu s-a putut încărca.</p><button type="button" class="studio-secondary">Reîncearcă</button>';
      host.querySelector("button").onclick = () => editVisibility(host, api, headers, withdrawn);
      return;
    }
    host.innerHTML = `<p>Alege domeniul și materialul pe care vrei să îl retragi sau să îl afișezi din nou.</p>
      <form class="auth-form settings-form"><label>Domeniu<select name="track"></select></label>
        <label>Material<select name="material"></select></label>
        <button class="studio-primary" type="submit"></button></form><p role="status"></p><div data-library-order></div>`;
    const form = host.querySelector("form");
    const {track,material} = form.elements;
    const submit = form.querySelector("button"), status = host.querySelector("[role=status]");
    const option = (value, title) => new Option(title, value);
    const tracks = [...new Set(records.map(item=>item.track))].sort((a,b)=>a.localeCompare(b,"ro"));
    track.replaceChildren(...tracks.map(name=>option(name,name)));
    function buttonLabel() {
      const isHidden = withdrawn.has(material.value);
      submit.textContent = isHidden ? "Afișează în bibliotecă" : "Retrage din bibliotecă";
    }
    function updateMaterials(selected) {
      const entries = records.filter(item=>item.track === track.value);
      const units = [...new Set(entries.map(item=>item.unit || item.level || "Lecții"))];
      const label = (kind,key,title) => option(key, kind + " · " + title + (withdrawn.has(key)?" · Retras":""));
      material.replaceChildren(label("Domeniu","domain:" + track.value,track.value),
        ...units.map(unit=>label("Temă","topic:" + JSON.stringify([track.value,unit]),unit)),
        ...entries.map(entry=>label("Lecție","lesson:" + entry.id,entry.title)));
      if (selected && [...material.options].some(item=>item.value===selected)) material.value = selected;
      buttonLabel();
    }
    function updateOrder() {
      editOrder(host.querySelector("[data-library-order]"), "order:builtin:" + track.value,
        records.filter(item=>item.track === track.value), api, headers);
    }
    track.onchange = () => { status.textContent = ""; updateMaterials(); updateOrder(); };
    material.onchange = () => { status.textContent = ""; buttonLabel(); };
    form.onsubmit = async event => {
      event.preventDefault();
      if (submit.disabled) return;
      const key = material.value;
      const nextHidden = !withdrawn.has(key);
      submit.disabled = track.disabled = material.disabled = true;
      status.textContent = "Se salvează…";
      try {
        await api("/api/catalog?action=visibility",{method:"POST",headers,body:JSON.stringify({key,hidden:nextHidden})});
        if (nextHidden) withdrawn.add(key); else withdrawn.delete(key);
        updateMaterials(key);
        status.textContent = nextHidden ? "Material retras." : "Restricția a fost eliminată. Materialul apare când și secțiunile părinte sunt vizibile.";
        await refresh();
      } catch (error) { status.textContent = error.message; }
      finally { submit.disabled = track.disabled = material.disabled = false; }
    };
    updateMaterials();
    updateOrder();
  }

  async function inventory() {
    const response = await fetch("/catalog-inventory.json", {signal:AbortSignal.timeout(10000)});
    if (!response.ok) throw Error("Biblioteca nu s-a putut încărca.");
    return response.json();
  }

  async function statistics(api, userId) {
    const headers = {"X-Polymath-Account":userId};
    const [people, custom, lessons] = await Promise.all([
      api("/api/admin-accounts?action=summary",{headers}),
      api("/api/catalog?action=admin",{headers}),
      inventory()
    ]);
    const count = kind => custom.items.filter(item=>item.kind === kind && !builtin(item.id)).length;
    const tracks = new Set(lessons.map(item=>item.track));
    const topics = new Set(lessons.map(item=>JSON.stringify([item.track,item.unit || item.level || "Lecții"])));
    return {
      people:people.summary.total,
      domain:tracks.size + count("domain"),
      topic:topics.size + count("topic"),
      lesson:lessons.length + count("lesson"),
      lab:2 + count("lab"),
      active:people.summary.active_7d,
      progress:people.summary.with_progress
    };
  }

  async function savePreference(api, headers, key, value, revision) {
    const next = await api("/api/catalog?action=preference",{
      method:"POST",headers,body:JSON.stringify({key,value,revision})
    });
    preferences[key] = {value,revision:next.revision};
    await refresh();
  }

  function editOrder(host, key, entries, api, headers, selected) {
    let sequence = ordered(key, entries);
    const scoped = key.startsWith("order:builtin:");
    const group = item => item.unit || item.level || "Lecții";
    host.innerHTML = `<details class="admin-order"><summary>Schimbă ordinea</summary>
      ${scoped?"<p>Mută lecțiile în cadrul aceleiași teme.</p>":""}
      <label>Material<select data-order-item></select></label>
      <div class="admin-actions"><button class="studio-secondary" type="button" data-move="-1">↑ Mai sus</button>
      <button class="studio-secondary" type="button" data-move="1">↓ Mai jos</button>
      <button type="button" class="studio-primary" data-order-save>Salvează ordinea</button></div>
      <p role="status"></p></details>`;
    const select = host.querySelector("select"), save = host.querySelector("[data-order-save]");
    const actions = [...host.querySelectorAll("[data-move]")], status = host.querySelector("[role=status]");
    let dirty = false, saving = false;
    function neighbor(delta) {
      const index = sequence.findIndex(item=>item.id === select.value);
      for (let n = index + delta; index >= 0 && n >= 0 && n < sequence.length; n += delta) {
        if (!scoped || group(sequence[index]) === group(sequence[n])) return n;
      }
      return -1;
    }
    function controls() {
      for (const action of actions) action.disabled = saving || neighbor(Number(action.dataset.move)) < 0;
      save.disabled = saving || !dirty;
      select.disabled = saving;
    }
    function show(id) {
      select.replaceChildren(...sequence.map((entry,index)=>new Option(`${index+1}. ${entry.title}`, entry.id)));
      if (sequence.some(entry=>entry.id === id)) select.value = id;
      controls();
    }
    select.onchange = controls;
    for (const button of actions) button.onclick = () => {
      const target = neighbor(Number(button.dataset.move));
      if (target < 0) return;
      const id = select.value;
      const index = sequence.findIndex(item=>item.id === id);
      sequence = [...sequence];
      [sequence[index],sequence[target]] = [sequence[target],sequence[index]];
      dirty = true;
      status.textContent = "Ordinea este gata de salvat.";
      show(id);
      if (button.disabled) select.focus();
    };
    let revision = preferences[key]?.revision || 0;
    save.onclick = async () => {
      saving = true;
      controls();
      status.textContent = "Se salvează…";
      try {
        await savePreference(api, headers, key, sequence.map(item=>item.id), revision);
        revision = preferences[key]?.revision || revision + 1;
        dirty = false;
        status.textContent = "Ordinea a fost salvată.";
      } catch (error) { status.textContent = error.message; }
      finally { saving = false; controls(); }
    };
    show(selected);
  }

  async function editAppearance(host, api, userId) {
    let current = appearance(), revision = preferences.appearance?.revision || 0;
    host.innerHTML = `<form class="auth-form settings-form appearance-form">
      <label>Culori<select name="palette">${palettes.map(([value,label])=>`<option value="${value}">${label}</option>`).join("")}</select></label>
      <label>Ilustrația de pe pagina principală<select name="illustration">${illustrations.map(([value,label])=>`<option value="${value}">${label}</option>`).join("")}</select></label>
      <label>Încarcă o imagine<input name="image" type="file" accept="image/png,image/jpeg,image/webp"></label>
      <p class="help-copy">PNG, JPEG sau WebP, maximum 300 KB. Imaginea încărcată are prioritate față de cea din galerie.</p>
      <button type="button" class="studio-secondary" data-clear-image>Elimină imaginea încărcată</button>
      <div class="appearance-preview"><span>Cursuri PolymathHub</span><img hidden alt=""></div>
      <button type="submit" class="studio-primary">Salvează aspectul</button><p role="status"></p>
    </form>`;
    const form = host.querySelector("form");
    const {palette,illustration,image} = form.elements;
    const preview = host.querySelector(".appearance-preview"), picture = preview.querySelector("img");
    const clear = host.querySelector("[data-clear-image]"), submit = form.querySelector("[type=submit]");
    const status = form.querySelector("[role=status]");
    palette.value = current.palette;
    illustration.value = current.illustration;
    function show() {
      current = {...current,palette:palette.value,illustration:illustration.value};
      preview.dataset.sitePalette = current.palette;
      const src = imageSource(current);
      picture.hidden = !src;
      if (src) picture.src = src; else picture.removeAttribute("src");
      clear.hidden = !current.image;
    }
    palette.onchange = illustration.onchange = show;
    let loadingImage = false, saving = false;
    image.onchange = () => {
      const file = image.files[0];
      if (!file) return;
      if (!["image/png","image/jpeg","image/webp"].includes(file.type) || file.size > 300 * 1024) {
        status.textContent = "Alege o imagine PNG, JPEG sau WebP de maximum 300 KB.";
        image.value = "";
        return;
      }
      loadingImage = image.disabled = clear.disabled = submit.disabled = true;
      const reader = new FileReader();
      reader.onloadend = () => {
        if (reader.result) {
          current.image = reader.result;
          status.textContent = "";
          show();
        } else status.textContent = "Imaginea nu s-a putut citi.";
        loadingImage = image.disabled = clear.disabled = submit.disabled = false;
      };
      reader.readAsDataURL(file);
    };
    clear.onclick = () => { current.image = ""; image.value = ""; show(); };
    form.onsubmit = async event => {
      event.preventDefault();
      if (loadingImage || saving) return;
      saving = true;
      for (const control of form.elements) control.disabled = true;
      status.textContent = "Se salvează…";
      try {
        await savePreference(api, {"X-Polymath-Account":userId}, "appearance", current, revision);
        revision = preferences.appearance?.revision || revision + 1;
        status.textContent = "Aspectul a fost salvat.";
      } catch (error) { status.textContent = error.message; }
      finally {
        saving = false;
        for (const control of form.elements) control.disabled = false;
      }
    };
    show();
  }

  window.PolymathCatalog = {links,renderView,edit,domains,link,ordered,appearance,imageSource,editAppearance,statistics,hiddenKeys:()=>hidden};
  refresh();
})();

