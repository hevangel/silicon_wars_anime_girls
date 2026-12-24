"use strict";
const DONE_KEY = "tsmc-motion-course-done-v1";
let DATA = null;
let done = new Set(JSON.parse(localStorage.getItem(DONE_KEY) || "[]"));
let lb = null; // { group, vids: [{el, variant}], leader, timer, playing }

const $ = (s, r = document) => r.querySelector(s);
const controlById = id => DATA.controls.find(c => c.id === id);
const lessonId = lesson => "l" + String(lesson.n).padStart(2, "0");
const fmtDur = s => (s == null ? "—" : s.toFixed(1) + " s");

/* ---------- progress + nav ---------- */
function saveDone() {
  localStorage.setItem(DONE_KEY, JSON.stringify([...done]));
  renderProgress();
}
function renderProgress() {
  const total = DATA.lessons.length;
  $("#progressBar").style.width = (100 * done.size / total) + "%";
  $("#progressText").textContent = `${done.size} / ${total} lessons`;
  document.querySelectorAll("#lessonNav a").forEach(a => {
    a.classList.toggle("done", done.has(a.dataset.lesson));
  });
}
function renderNav() {
  const nav = $("#lessonNav");
  DATA.lessons.forEach(lesson => {
    const a = document.createElement("a");
    a.href = "#lesson-" + lessonId(lesson);
    a.dataset.lesson = lessonId(lesson);
    a.textContent = `${lesson.n}. ${lesson.title}`;
    nav.appendChild(a);
  });
}

/* Scroll-aware lesson nav: past a small scroll threshold the sticky header
   collapses the lesson cloud to the pill of the lesson currently in view.
   Hovering or focusing the nav (or tapping the pill on touch screens)
   expands the full cloud for navigation. (Sections here carry no
   data-lesson-section attribute, so each link is paired with its section
   and the current id is read from the link.) */
function initNavCollapse() {
  const header = document.querySelector("header.topbar");
  const nav = $("#lessonNav");
  const links = [...nav.querySelectorAll("a")];
  if (!header || !links.length) return;
  const pairs = links
    .map(a => ({ a, sec: document.getElementById("lesson-" + a.dataset.lesson) }))
    .filter(p => p.sec);
  let currentId = links[0].dataset.lesson;

  function setCurrent(id) {
    currentId = id;
    links.forEach(a => a.classList.toggle("current", a.dataset.lesson === id));
  }
  function onScroll() {
    const y = window.scrollY || document.documentElement.scrollTop || 0;
    header.classList.toggle("nav-collapsed", y > 160);
    const line = y + header.offsetHeight + 24;
    let id = links[0].dataset.lesson; // above the first lesson, it is the current one
    for (const p of pairs) {
      if (p.sec.offsetTop <= line) id = p.a.dataset.lesson;
      else break;
    }
    if (id && id !== currentId) setCurrent(id);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  nav.addEventListener("mouseenter", () => header.classList.add("nav-open"));
  nav.addEventListener("mouseleave", () => header.classList.remove("nav-open"));
  nav.addEventListener("focusin", () => header.classList.add("nav-open"));
  nav.addEventListener("focusout", () => header.classList.remove("nav-open"));
  nav.addEventListener("click", e => {
    if (header.classList.contains("nav-collapsed") && !header.classList.contains("nav-open")) {
      e.preventDefault(); // first tap on the lone pill expands, does not jump
      header.classList.add("nav-open");
    } else {
      header.classList.remove("nav-open");
    }
  });
  setCurrent(currentId);
  onScroll();
}

/* ---------- variant cards ---------- */
function variantCard(group, variant) {
  const fig = document.createElement("figure");
  fig.className = "clip-card";
  if (variant.status === "pending") {
    const wrap = document.createElement("div");
    wrap.className = "clip-wrap pending";
    wrap.innerHTML = `<p><strong>Study in production</strong>${variant.label}<br>${variant.note}</p>`;
    fig.appendChild(wrap);
    const cap = document.createElement("figcaption");
    cap.innerHTML = `<span class="plate-label">${variant.label}</span> — pending · ${variant.mode} · control ${variant.control} `;
    const btn = document.createElement("button");
    btn.className = "insp-btn";
    btn.textContent = "Inspect";
    btn.addEventListener("click", () => openLightbox(group, variant.job));
    cap.appendChild(btn);
    fig.appendChild(cap);
    return fig;
  }
  const wrap = document.createElement("div");
  wrap.className = "clip-wrap";
  const isStill = variant.kind === "still";
  if (isStill) {
    const im = document.createElement("img");
    im.src = variant.clip;
    im.loading = "lazy";
    im.alt = `${group.title} — ${variant.label}`;
    wrap.appendChild(im);
  } else {
    const v = document.createElement("video");
    v.src = variant.clip;
    v.muted = true;
    v.loop = true;
    v.playsInline = true;
    v.preload = "metadata";
    v.setAttribute("aria-label", `${group.title} — ${variant.label}`);
    wrap.appendChild(v);
  }
  const badge = document.createElement("span");
  badge.className = "play-badge";
  badge.textContent = isStill ? "Still" : "▶ Compare";
  wrap.appendChild(badge);
  wrap.addEventListener("click", () => openLightbox(group, variant.job));
  fig.appendChild(wrap);
  const cap = document.createElement("figcaption");
  cap.innerHTML = `<span class="plate-label">${variant.label}</span> — ${isStill ? "still" : fmtDur(variant.duration)} · ${variant.mode} `;
  const btn = document.createElement("button");
  btn.className = "insp-btn";
  btn.textContent = "Inspect";
  btn.addEventListener("click", () => openLightbox(group, variant.job));
  cap.appendChild(btn);
  fig.appendChild(cap);
  return fig;
}

/* A group's source clip: the production input its variants are derived
   from (e.g. the neutral Kuleshov face, the wide continuity two-shot).
   It plays inline like a variant but opens no lightbox. */
function sourceCard(group) {
  const s = group.source;
  const fig = document.createElement("figure");
  fig.className = "clip-card source";
  const wrap = document.createElement("div");
  wrap.className = "clip-wrap";
  const v = document.createElement("video");
  v.src = s.clip;
  v.muted = true;
  v.loop = true;
  v.playsInline = true;
  v.preload = "metadata";
  v.setAttribute("aria-label", `${group.title} — ${s.label}`);
  wrap.appendChild(v);
  fig.appendChild(wrap);
  const cap = document.createElement("figcaption");
  cap.innerHTML = `<span class="plate-label">${s.label}</span> — source · ${fmtDur(s.duration)} · ${s.note}`;
  fig.appendChild(cap);
  return fig;
}

function controlCard(group) {
  const ctl = controlById(group.control);
  const fig = document.createElement("figure");
  fig.className = "clip-card";
  const wrap = document.createElement("div");
  wrap.className = "clip-wrap is-control";
  const im = document.createElement("img");
  im.loading = "lazy";
  im.src = ctl.src;
  im.alt = `Control ${ctl.id}: ${ctl.title}`;
  wrap.appendChild(im);
  fig.appendChild(wrap);
  const cap = document.createElement("figcaption");
  cap.innerHTML = `<span class="ctl">Control ${ctl.id}</span> — the start frame, unchanged`;
  fig.appendChild(cap);
  return fig;
}

function groupEl(lesson, group) {
  const el = document.createElement("article");
  el.className = "group";
  el.id = "group-" + group.id;
  el.dataset.search = (lesson.title + " " + group.title + " " + group.concept + " " + group.control + " " +
    group.variants.map(v => `${v.job} ${v.label} ${v.note} ${v.mode}`).join(" ")).toLowerCase();

  const nProd = group.variants.filter(v => v.status === "produced").length;
  const head = document.createElement("div");
  head.className = "group-head";
  head.innerHTML = `<h3>${group.title}</h3><span class="group-ctl">against control ${group.control} · ${nProd} of ${group.variants.length} studies produced</span>`;
  el.appendChild(head);

  const fc = document.createElement("div");
  fc.className = "fixed-changes";
  fc.innerHTML = `<div><h4>What stays fixed</h4><p></p></div>
    <div><h4>What changes</h4><p></p></div>`;
  fc.querySelectorAll("p")[0].textContent = group.fixed;
  fc.querySelectorAll("p")[1].textContent = group.variants.map(v => v.label).join(" · ");
  el.appendChild(fc);

  const stage = document.createElement("div");
  stage.className = "clip-grid";
  stage.appendChild(controlCard(group));
  if (group.source) stage.appendChild(sourceCard(group));
  group.variants.forEach(v => stage.appendChild(variantCard(group, v)));
  el.appendChild(stage);

  if (nProd >= 2) {
    const bar = document.createElement("div");
    bar.className = "group-actions";
    const btn = document.createElement("button");
    btn.className = "sync-open";
    btn.textContent = `▶ Play the ${nProd} produced studies in sync`;
    btn.addEventListener("click", () => openLightbox(group, null));
    bar.appendChild(btn);
    el.appendChild(bar);
  } else if (nProd === 1) {
    const bar = document.createElement("div");
    bar.className = "group-actions";
    const btn = document.createElement("button");
    btn.className = "sync-open";
    btn.textContent = "▶ Open the produced study";
    btn.addEventListener("click", () =>
      openLightbox(group, group.variants.find(v => v.status === "produced").job));
    bar.appendChild(btn);
    el.appendChild(bar);
  }
  return el;
}

/* ---------- lessons (landing = module/lesson listing) ---------- */
function renderLessons() {
  const wrap = $("#lessons");
  let lastModule = null;
  DATA.lessons.forEach(lesson => {
    if (lesson.module !== lastModule) {
      lastModule = lesson.module;
      const mod = DATA.modules.find(m => m.id === lesson.module);
      const modLessons = DATA.lessons.filter(l => l.module === lesson.module);
      const mp = modLessons.reduce((s, l) => s + l.groups.reduce(
        (a, g) => a + g.variants.filter(v => v.status === "produced").length, 0), 0);
      const mt = modLessons.reduce((s, l) => s + l.groups.reduce((a, g) => a + g.variants.length, 0), 0);
      const mh = document.createElement("div");
      mh.className = "module-head";
      mh.innerHTML = `<h2>Module ${mod.id} — ${mod.title}</h2><p>${modLessons.length} lessons · ${mp} of ${mt} studies produced</p>`;
      wrap.appendChild(mh);
    }
    const nProd = lesson.groups.reduce((s, g) => s + g.variants.filter(v => v.status === "produced").length, 0);
    const nTot = lesson.groups.reduce((s, g) => s + g.variants.length, 0);
    const sec = document.createElement("section");
    sec.className = "lesson";
    sec.id = "lesson-" + lessonId(lesson);
    const head = document.createElement("div");
    head.className = "lesson-head";
    head.innerHTML = `
      <div class="lesson-kicker">Lesson ${lesson.n} of ${DATA.lessons.length} · Module ${lesson.module} — ${lesson.module_title} · ${lesson.groups.length} groups · ${nProd} of ${nTot} studies produced</div>
      <h2>${lesson.title}</h2>
      <label class="lesson-done"><input type="checkbox" data-done="${lessonId(lesson)}" ${done.has(lessonId(lesson)) ? "checked" : ""}> Mark this lesson complete</label>`;
    sec.appendChild(head);
    lesson.groups.forEach(g => sec.appendChild(groupEl(lesson, g)));
    wrap.appendChild(sec);
  });
  wrap.addEventListener("change", e => {
    const id = e.target.dataset && e.target.dataset.done;
    if (!id) return;
    e.target.checked ? done.add(id) : done.delete(id);
    saveDone();
  });
}

/* ---------- synchronized lightbox ---------- */
function openLightbox(group, focusJob) {
  closeLightbox();
  $("#lbTitle").textContent = group.title;
  $("#lbFixed").textContent = `What stays fixed: ${group.fixed} · Control ${group.control}`;
  const stage = $("#lbStage");
  stage.innerHTML = "";
  const vids = [];
  group.variants.forEach(variant => {
    const cell = document.createElement("div");
    cell.className = "lb-cell";
    if (variant.status === "produced" && variant.kind === "still") {
      const im = document.createElement("img");
      im.src = variant.clip;
      im.alt = variant.label;
      cell.appendChild(im);
    } else if (variant.status === "produced") {
      const v = document.createElement("video");
      v.src = variant.clip;
      v.muted = true;
      v.playsInline = true;
      v.preload = "auto";
      cell.appendChild(v);
      vids.push({ el: v, variant });
    } else {
      const ph = document.createElement("div");
      ph.className = "lb-pending";
      ph.innerHTML = `<p><strong>Study in production</strong>${variant.label}</p>`;
      cell.appendChild(ph);
    }
    const lab = document.createElement("p");
    lab.className = "lb-label";
    lab.textContent = variant.label;
    cell.appendChild(lab);
    stage.appendChild(cell);
  });
  // leader = the longest produced clip; everything else syncs to it
  let leader = null;
  vids.forEach(x => {
    if (!leader || (x.variant.duration || 0) > (leader.variant.duration || 0)) leader = x;
  });
  if (leader) leader.el.addEventListener("ended", onLeaderEnded);
  lb = { group, vids, leader, playing: false, timer: null };
  $("#syncPlay").textContent = "▶ Play together";
  $("#syncPlay").disabled = !leader;
  $("#syncRestart").disabled = !leader;

  const chips = $("#lbChips");
  chips.innerHTML = "";
  group.variants.forEach(variant => {
    const b = document.createElement("button");
    b.textContent = variant.label;
    b.dataset.job = variant.job;
    b.addEventListener("click", () => selectVariant(variant));
    chips.appendChild(b);
  });
  const focus = group.variants.find(v => v.job === focusJob) || group.variants[0];
  selectVariant(focus);

  $("#lightbox").hidden = false;
  document.body.style.overflow = "hidden";
  if (leader) syncPlayAll();
}

function selectVariant(variant) {
  document.querySelectorAll("#lbChips button").forEach(b => {
    b.setAttribute("aria-pressed", b.dataset.job === variant.job ? "true" : "false");
  });
  $("#inspTitle").textContent = `${variant.label} — ${variant.job}`;
  const rows = [
    ["Job", variant.job],
    ["Status", variant.status + (variant.status === "produced" ? "" : ` (manifest: ${variant.manifest_status})`)],
    ["Mode", variant.mode],
    ["Control", variant.control],
    ["Concept", variant.concept],
    ["Note", variant.note],
    ["Takes", String(variant.takes)],
  ];
  if (variant.deviations && variant.deviations.length)
    rows.push(["Deviations", variant.deviations.join("; ")]);
  if (variant.status === "produced") {
    rows.push(["Clip", variant.clip]);
    rows.push(["Dimensions", variant.w && variant.h ? `${variant.w} × ${variant.h}` : "—"]);
    rows.push(["Duration", fmtDur(variant.duration)]);
    rows.push(["Study source", variant.source || "—"]);
  }
  $("#inspMeta").innerHTML = rows.map(([k, v]) => {
    const dt = document.createElement("dt"); dt.textContent = k;
    const dd = document.createElement("dd"); dd.textContent = v;
    const frag = document.createElement("div");
    frag.append(dt, dd);
    return frag.outerHTML;
  }).join("");
  $("#inspSpec").textContent = JSON.stringify(variant.spec, null, 1);
  $("#inspectPanel").hidden = false;
}

function tryPlay(el) {
  try { const p = el.play(); if (p) p.catch(() => {}); } catch (e) { /* media not playable here */ }
}
function syncTargets() {
  if (!lb || !lb.leader) return;
  const t = lb.leader.el.currentTime;
  $("#syncClock").textContent = t.toFixed(1) + " s";
  lb.vids.forEach(x => {
    if (x === lb.leader) return;
    const d = x.el.duration;
    if (!d || !isFinite(d)) return;
    const target = t % d;
    if (Math.abs(x.el.currentTime - target) > 0.35) {
      try { x.el.currentTime = target; } catch (e) { /* not seekable yet */ }
    }
    if (lb.playing && x.el.paused && !x.el.ended) {
      tryPlay(x.el);
    } else if (lb.playing && x.el.ended) {
      try { x.el.currentTime = target; } catch (e) {}
      tryPlay(x.el);
    }
  });
}
function syncPlayAll() {
  if (!lb) return;
  lb.vids.forEach(x => tryPlay(x.el));
  lb.playing = true;
  $("#syncPlay").textContent = "⏸ Pause";
  if (!lb.timer) lb.timer = setInterval(syncTargets, 200);
}
function syncPauseAll() {
  if (!lb) return;
  lb.vids.forEach(x => x.el.pause());
  lb.playing = false;
  $("#syncPlay").textContent = "▶ Play together";
}
function syncRestartAll() {
  if (!lb || !lb.leader) return;
  lb.vids.forEach(x => { try { x.el.currentTime = 0; } catch (e) {} });
  syncPlayAll();
}
function onLeaderEnded() {
  if (!lb) return;
  if ($("#syncLoop").checked) syncRestartAll();
  else syncPauseAll();
}
function closeLightbox() {
  if (lb) {
    if (lb.timer) clearInterval(lb.timer);
    lb.vids.forEach(x => { x.el.pause(); x.el.removeAttribute("src"); x.el.load(); });
    lb = null;
  }
  $("#lightbox").hidden = true;
  document.body.style.overflow = "";
  $("#lbStage").innerHTML = "";
}
$("#syncPlay").addEventListener("click", () => { if (!lb) return; lb.playing ? syncPauseAll() : syncPlayAll(); });
$("#syncRestart").addEventListener("click", syncRestartAll);
$("#lbClose").addEventListener("click", closeLightbox);
$("#lightbox").addEventListener("click", e => { if (e.target.id === "lightbox") closeLightbox(); });
document.addEventListener("keydown", e => {
  if ($("#lightbox").hidden) return;
  if (e.key === "Escape") closeLightbox();
  if (e.key === " ") { e.preventDefault(); $("#syncPlay").click(); }
});

/* ---------- search ---------- */
$("#search").addEventListener("input", e => {
  const q = e.target.value.trim().toLowerCase();
  let anyVisible = false;
  document.querySelectorAll(".lesson").forEach(sec => {
    let lessonVisible = false;
    sec.querySelectorAll(".group").forEach(g => {
      const hit = !q || g.dataset.search.includes(q);
      g.style.display = hit ? "" : "none";
      if (hit) lessonVisible = true;
    });
    if (!q) lessonVisible = true;
    sec.style.display = lessonVisible ? "" : "none";
    if (lessonVisible) anyVisible = true;
  });
  document.querySelectorAll(".module-head").forEach(mh => {
    mh.style.display = "none";
    let n = mh.nextElementSibling;
    while (n && !n.classList.contains("module-head")) {
      if (n.classList.contains("lesson") && n.style.display !== "none") { mh.style.display = ""; break; }
      n = n.nextElementSibling;
    }
  });
  $("#noResults").hidden = anyVisible;
});

/* ---------- boot ---------- */
fetch("motion.json")
  .then(r => r.json())
  .then(data => {
    DATA = data;
    const cov = data.coverage;
    $("#coverageLine").textContent =
      `${cov.modules} modules · ${cov.lessons} lessons · ${cov.groups} comparison groups · ` +
      `${cov.jobs} video studies — ${cov.produced} produced, ${cov.pending} in production · ` +
      `${cov.controls} controls.`;
    const strip = $("#controlStrip");
    data.controls.filter(c => c.id !== "M00").forEach(c => {
      const fig = document.createElement("figure");
      const im = document.createElement("img");
      im.src = c.src;
      im.alt = `Control ${c.id}: ${c.title}`;
      const cap = document.createElement("figcaption");
      cap.textContent = `${c.id} — ${c.use}`;
      fig.append(im, cap);
      strip.appendChild(fig);
    });
    renderNav();
    renderLessons();
    renderProgress();
    initNavCollapse();
  })
  .catch(err => {
    $("#lessons").innerHTML = "<p>Could not load the course data (motion.json). If you opened this file directly from disk, serve the folder over HTTP instead — browsers block local JSON fetches.</p>";
    console.error(err);
  });
