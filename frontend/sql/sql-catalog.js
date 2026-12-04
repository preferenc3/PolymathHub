(function(){
  "use strict";
  const builtins = {sql:"00000000-0000-4000-8000-000000000001",limbi:"00000000-0000-4000-8000-000000000002"};
  const labels = {domain:"Domeniu",topic:"Temă",lesson:"Lecție",question:"Întrebare"};
  const parentsFor = {topic:["domain"],lesson:["topic"],question:["topic","lesson"]};
  const disciplines = ["Informatică și Programare", "Limbi Străine & Comunicare"];
  const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const link = id => "/#material?id=" + encodeURIComponent(id);
  const builtin = id => Object.values(builtins).includes(id);
  let items = [], hidden = new Set(), loading = true, failed = false, fetchRevision = 0;

  async function refresh() {
    const revision = ++fetchRevision;
    try {
      const response = await fetch("/api/catalog",{cache:"no-store",signal:AbortSignal.timeout(10000)});
      if (!response.ok) throw Error();
      const data = await response.json();
      if (revision !== fetchRevision) return;
      items = data.items;
      hidden = new Set(data.hidden || []);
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
    const children = items.filter(i=>i.parent === id);
    const sections = children.filter(item => item.kind !== "question");
    const questions = children.filter(item => item.kind === "question");
    host.innerHTML = `<a class="text-button" href="${parent?link(parent.id):"/biblioteca.html#exploreaza"}">← ${esc(parent?.title || "Cursuri")}</a><h1>${esc(entry.title)}</h1>
      ${entry.body?`<section><h2>${entry.kind === "domain"?"Despre domeniu":"Teorie"}</h2><p class="catalog-prose">${esc(entry.body)}</p></section>`:""}
      ${entry.example?`<section><h2>Exemple</h2><p class="catalog-prose">${esc(entry.example)}</p></section>`:""}
      ${sections.length?`<section><h2>${entry.kind === "domain"?"Teme":"Lecții"}</h2>${rows(sections)}</section>`:""}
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
  async function edit(host, api, userId) {
    const headers = {"X-Polymath-Account":userId};
    host.innerHTML = `<p role="status">Se încarcă materialele…</p>`;
    let library, withdrawn;
    try {
      const data = await api("/api/catalog?action=admin",{headers});
      library = data.items;
      withdrawn = new Set(data.hidden);
    }
    catch (error) {
      host.innerHTML = `<p role="status">${esc(error.message)}</p><button class="studio-secondary" type="button">Reîncearcă</button>`;
      host.querySelector("button").onclick = () => edit(host,api,userId);
      return;
    }
    host.innerHTML = `<h3>Materiale editabile</h3><div class="catalog-toolbar"><label>Tip de material<select data-kind>${Object.entries(labels).map(([value,label])=>`<option value="${value}">${label}</option>`).join("")}</select></label><label>Material<select data-existing></select></label></div><div data-fields></div><p role="status" data-editor-status></p>
      <details class="catalog-visibility"><summary>Vizibilitatea cursurilor din bibliotecă</summary><div data-visibility></div></details>`;
    const visibility = host.querySelector(".catalog-visibility");
    visibility.ontoggle = () => {
      if (visibility.open && !visibility.dataset.loaded) {
        visibility.dataset.loaded = "true";
        editVisibility(visibility.querySelector("[data-visibility]"), api, headers, withdrawn);
      }
    };
    const kind = host.querySelector("[data-kind]"), existing = host.querySelector("[data-existing]"), fields = host.querySelector("[data-fields]"), status = host.querySelector("[data-editor-status]");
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
        fields.innerHTML = `<p>Creează mai întâi ${type === "topic"?"un domeniu":type === "lesson"?"o temă":"o temă sau o lecție"}.</p>`;
        return;
      }
      fields.innerHTML = `<form class="auth-form settings-form catalog-form">
        ${type !== "domain"?`<label>${type === "topic"?"Domeniu":type === "lesson"?"Temă":"Temă sau lecție"}<select name="parent" ${entry?"disabled":""}>${parents.map(p=>`<option value="${esc(p.id)}" ${entry?.parent===p.id?"selected":""}>${esc(path(p))}</option>`).join("")}</select></label>`:""}
        ${type === "domain"?`<label>Disciplină<input name="discipline" list="catalog-disciplines" maxlength="80" value="${esc(entry?.discipline || disciplines[0])}" required></label>
          <datalist id="catalog-disciplines">${[...new Set([...disciplines,...library.map(item=>item.discipline).filter(Boolean)])].map(name=>`<option value="${esc(name)}"></option>`).join("")}</datalist>`:""}
        <label>${type === "question"?"Întrebare":"Titlu"}<input name="title" maxlength="250" value="${esc(entry?.title)}" required></label>
        <label>${type === "domain"?"Descriere":type === "question"?"Indiciu":"Teorie"}<textarea rows="4" name="body" maxlength="12000">${esc(entry?.body)}</textarea></label>
        ${type !== "domain"?`<label>${type === "question"?"Explicație după rezolvare":"Exemple"}<textarea rows="3" name="example" maxlength="6000">${esc(entry?.example)}</textarea></label>`:""}
        ${type === "question"?`<label>Răspuns corect<input name="answer" maxlength="500" required value="${esc(entry?.answer)}"></label>`:""}
        <label>Vizibilitate<select name="visibility"><option value="draft">Ciornă · ascuns din catalog</option><option value="public" ${entry?.published?"selected":""}>Publicat</option></select></label>
        <button class="studio-primary" type="submit">Salvează materialul</button></form>`;
      const editor = fields.querySelector("form");
      editor.onsubmit = async e => {
        e.preventDefault();
        const f = editor.elements, submit = editor.querySelector("button");
        if (submit.disabled) return;
        const item = {kind:type,parent:entry?.parent || f.parent?.value || null,title:f.title.value.trim(),body:f.body.value.trim(),example:f.example?.value.trim() || "",answer:f.answer?.value.trim() || "",published:f.visibility.value === "public"};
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
    let inventory;
    try {
      const response = await fetch("/catalog-inventory.json");
      if (!response.ok) throw Error();
      inventory = await response.json();
    } catch {
      host.innerHTML = '<p role="status">Biblioteca nu s-a putut încărca.</p><button type="button" class="studio-secondary">Reîncearcă</button>';
      host.querySelector("button").onclick = () => editVisibility(host, api, headers, withdrawn);
      return;
    }
    host.innerHTML = `<p>Retrage un domeniu, o temă sau o lecție din biblioteca de cursuri. O poți afișa din nou oricând.</p>
      <form class="auth-form settings-form"><label>Domeniu<select name="track"></select></label>
        <label>Material<select name="material"></select></label>
        <button class="studio-primary" type="submit"></button></form><p role="status"></p>`;
    const form = host.querySelector("form");
    const {track,material} = form.elements;
    const submit = form.querySelector("button"), status = host.querySelector("[role=status]");
    const option = (value, title) => new Option(title, value);
    const tracks = [...new Set(inventory.map(item=>item.track))].sort((a,b)=>a.localeCompare(b,"ro"));
    track.replaceChildren(...tracks.map(name=>option(name,name)));
    function buttonLabel() {
      const isHidden = withdrawn.has(material.value);
      submit.textContent = isHidden ? "Afișează în bibliotecă" : "Retrage din bibliotecă";
    }
    function updateMaterials(selected) {
      const entries = inventory.filter(item=>item.track === track.value);
      const units = [...new Set(entries.map(item=>item.unit).filter(Boolean))];
      const label = (kind,key,title) => option(key, kind + " · " + title + (withdrawn.has(key)?" · Retras":""));
      material.replaceChildren(label("Domeniu","domain:" + track.value,track.value),
        ...units.map(unit=>label("Temă","topic:" + JSON.stringify([track.value,unit]),unit)),
        ...entries.map(entry=>label("Lecție","lesson:" + entry.id,entry.title)));
      if (selected && [...material.options].some(item=>item.value===selected)) material.value = selected;
      buttonLabel();
    }
    track.onchange = () => { status.textContent = ""; updateMaterials(); };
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
  }

  window.PolymathCatalog = {links,renderView,edit,domains,link,hiddenKeys:()=>hidden};
  refresh();
})();

