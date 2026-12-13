"use strict";
/* Stage 5 interactive tools. Everything is driven by motion.json —
   no hard-coded clip lists. Loaded after app.js; fetches the same
   data file (browser-cached) and builds its own section. */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  let CLIPS = []; // {job,label,note,clip,duration,lesson,group,groupTitle,fixed}
  let GROUPS = []; // {lesson,group} with >=3 produced videos (quiz pool)

  function tryPlay(el) {
    try { const p = el.play(); if (p) p.catch(() => {}); } catch (e) { /* not playable here */ }
  }
  function clipSelect(id, label) {
    const wrap = document.createElement("label");
    wrap.className = "tool-field";
    wrap.innerHTML = `<span>${label}</span>`;
    const sel = document.createElement("select");
    sel.id = id;
    sel.setAttribute("aria-label", label);
    let lastLesson = null, og = null;
    CLIPS.forEach(c => {
      if (c.lesson !== lastLesson) {
        lastLesson = c.lesson;
        og = document.createElement("optgroup");
        og.label = `Lesson ${c.lesson.n} — ${c.lesson.title}`;
        sel.appendChild(og);
      }
      const o = document.createElement("option");
      o.value = c.job;
      o.textContent = `${c.groupTitle}: ${c.label}`;
      og.appendChild(o);
    });
    wrap.appendChild(sel);
    return { wrap, sel };
  }
  const byJob = job => CLIPS.find(c => c.job === job);
  function caption(el, c) {
    el.innerHTML = "";
    const a = document.createElement("a");
    a.href = "#group-" + c.group.id;
    a.textContent = `Lesson ${c.lesson.n} · ${c.groupTitle}`;
    el.append(a, document.createTextNode(` — ${c.label}. ${c.note}`));
  }

  /* ---------- 1. Timing Lab ---------- */
  function buildTimingLab(panel) {
    panel.innerHTML = `
      <p class="tool-lede">Take any study apart in time: slow it down, scrub it,
      step frame by frame, or loop just the beat that matters. Lesson 1's
      durations and Lesson 2's easings read clearest at quarter speed.</p>
      <div class="tool-controls"></div>
      <div class="tool-stage"><video muted loop playsinline preload="metadata"></video></div>
      <p class="tool-caption"></p>
      <div class="tool-controls">
        <button class="tool-btn" data-act="play">▶ Play</button>
        <button class="tool-btn" data-act="back" title="Step back one frame (1/24 s)">⏮ Frame</button>
        <button class="tool-btn" data-act="fwd" title="Step forward one frame (1/24 s)">Frame ⏭</button>
        <label class="tool-field grow"><span>Scrub</span>
          <input type="range" class="tl-scrub" min="0" max="1000" value="0"></label>
        <span class="tool-clock">0.0 / 0.0 s</span>
      </div>
      <div class="tool-controls">
        <label class="tool-field grow"><span>Speed <strong class="tl-rate-val">1.00×</strong></span>
          <input type="range" class="tl-rate" min="-2" max="1" step="0.05" value="0"></label>
        <button class="tool-btn" data-act="seta">Set loop start</button>
        <button class="tool-btn" data-act="setb">Set loop end</button>
        <button class="tool-btn" data-act="clearab">Clear loop</button>
        <span class="tool-clock tl-ab">no A–B loop</span>
      </div>`;
    const { wrap, sel } = clipSelect("tlClip", "Study");
    panel.querySelector(".tool-controls").appendChild(wrap);
    const v = panel.querySelector("video");
    const cap = panel.querySelector(".tool-caption");
    const scrub = panel.querySelector(".tl-scrub");
    const clock = panel.querySelector(".tool-clock");
    const rate = panel.querySelector(".tl-rate");
    const rateVal = panel.querySelector(".tl-rate-val");
    const abLabel = panel.querySelector(".tl-ab");
    let loopA = null, loopB = null, scrubbing = false;

    function load(job) {
      const c = byJob(job);
      v.src = c.clip;
      v.playbackRate = Math.pow(2, parseFloat(rate.value));
      caption(cap, c);
      loopA = loopB = null;
      abLabel.textContent = "no A–B loop";
    }
    sel.addEventListener("change", () => load(sel.value));
    rate.addEventListener("input", () => {
      const r = Math.pow(2, parseFloat(rate.value));
      v.playbackRate = r;
      rateVal.textContent = r.toFixed(2) + "×";
    });
    scrub.addEventListener("input", () => {
      scrubbing = true;
      if (v.duration) v.currentTime = (scrub.value / 1000) * v.duration;
    });
    scrub.addEventListener("change", () => { scrubbing = false; });
    v.addEventListener("timeupdate", () => {
      if (loopA != null && loopB != null && v.currentTime >= loopB) v.currentTime = loopA;
      if (!scrubbing && v.duration) scrub.value = Math.round(1000 * v.currentTime / v.duration);
      clock.textContent = `${v.currentTime.toFixed(1)} / ${(v.duration || 0).toFixed(1)} s`;
    });
    panel.addEventListener("click", e => {
      const act = e.target.dataset && e.target.dataset.act;
      if (!act) return;
      if (act === "play") {
        if (v.paused) { tryPlay(v); e.target.textContent = "⏸ Pause"; }
        else { v.pause(); e.target.textContent = "▶ Play"; }
      } else if (act === "back") { v.pause(); v.currentTime = Math.max(0, v.currentTime - 1 / 24); }
      else if (act === "fwd") { v.pause(); v.currentTime = Math.min(v.duration || 0, v.currentTime + 1 / 24); }
      else if (act === "seta") { loopA = v.currentTime; abLabel.textContent = `loop ${loopA.toFixed(1)} s → ${loopB == null ? "…" : loopB.toFixed(1) + " s"}`; }
      else if (act === "setb") { loopB = v.currentTime; abLabel.textContent = `loop ${loopA == null ? "…" : loopA.toFixed(1) + " s"} → ${loopB.toFixed(1)} s`; }
      else if (act === "clearab") { loopA = loopB = null; abLabel.textContent = "no A–B loop"; }
    });
    load(sel.value);
    return { stop: () => v.pause() };
  }

  /* ---------- 2. A/B Compare ---------- */
  function buildCompare(panel) {
    panel.innerHTML = `
      <p class="tool-lede">The group lightbox compares siblings; this compares
      <em>any</em> two studies in the course — a Lesson 3 hurried walk against a
      Lesson 33 comedy beat, a generated take against its derived twin. One
      transport keeps both in step.</p>
      <div class="tool-controls ab-selects"></div>
      <div class="tool-stage two">
        <figure><video muted playsinline preload="metadata"></video><figcaption class="tool-caption"></figcaption></figure>
        <figure><video muted playsinline preload="metadata"></video><figcaption class="tool-caption"></figcaption></figure>
      </div>
      <div class="tool-controls">
        <button class="tool-btn" data-act="play">▶ Play together</button>
        <button class="tool-btn" data-act="restart">↺ Restart</button>
        <button class="tool-btn" data-act="swap">⇄ Swap sides</button>
        <label class="tool-check"><input type="checkbox" class="ab-loop" checked> Loop</label>
        <span class="tool-clock">0.0 s</span>
      </div>`;
    const a = clipSelect("abClipA", "Left study");
    const b = clipSelect("abClipB", "Right study");
    panel.querySelector(".ab-selects").append(a.wrap, b.wrap);
    const vids = [...panel.querySelectorAll("video")];
    const caps = [...panel.querySelectorAll(".tool-caption")];
    const clock = panel.querySelector(".tool-clock");
    const loopBox = panel.querySelector(".ab-loop");
    let timer = null, playing = false;
    // default pairing: first two variants of the first multi-clip group
    if (CLIPS.length > 1) b.sel.selectedIndex = 1;

    function load(i, job) {
      vids[i].src = byJob(job).clip;
      caption(caps[i], byJob(job));
    }
    function sync() {
      const t = vids[0].currentTime;
      clock.textContent = t.toFixed(1) + " s";
      const d = vids[1].duration;
      if (d && isFinite(d)) {
        const target = t % d;
        if (Math.abs(vids[1].currentTime - target) > 0.35) {
          try { vids[1].currentTime = target; } catch (e) {}
        }
        if (playing && (vids[1].paused || vids[1].ended)) tryPlay(vids[1]);
      }
    }
    function playAll() {
      vids.forEach(tryPlay);
      playing = true;
      panel.querySelector('[data-act="play"]').textContent = "⏸ Pause";
      if (!timer) timer = setInterval(sync, 200);
    }
    function pauseAll() {
      vids.forEach(v => v.pause());
      playing = false;
      panel.querySelector('[data-act="play"]').textContent = "▶ Play together";
    }
    vids[0].addEventListener("ended", () => {
      if (loopBox.checked) { vids.forEach(v => { try { v.currentTime = 0; } catch (e) {} }); playAll(); }
      else pauseAll();
    });
    a.sel.addEventListener("change", () => load(0, a.sel.value));
    b.sel.addEventListener("change", () => load(1, b.sel.value));
    panel.addEventListener("click", e => {
      const act = e.target.dataset && e.target.dataset.act;
      if (act === "play") playing ? pauseAll() : playAll();
      else if (act === "restart") { vids.forEach(v => { try { v.currentTime = 0; } catch (e) {} }); playAll(); }
      else if (act === "swap") {
        const t = a.sel.value; a.sel.value = b.sel.value; b.sel.value = t;
        load(0, a.sel.value); load(1, b.sel.value);
      }
    });
    load(0, a.sel.value); load(1, b.sel.value);
    return { stop: () => { pauseAll(); if (timer) clearInterval(timer); timer = null; } };
  }

  /* ---------- 3. Exposure Simulator ---------- */
  function buildExposure(panel) {
    panel.innerHTML = `
      <p class="tool-lede">Lesson 5's exposure — ones, twos, threes — applied live
      to any study. The left player runs the clip as filed; the right holds each
      drawn frame for the chosen count, the way a hand-drawn production would.
      Same motion, fewer drawings: watch the timing survive and the smoothness go.</p>
      <div class="tool-controls exp-controls"></div>
      <div class="tool-stage two">
        <figure><video muted loop playsinline preload="metadata"></video>
          <figcaption class="tool-caption">As filed (on ones)</figcaption></figure>
        <figure><canvas></canvas>
          <figcaption class="tool-caption exp-cap">Held on twos</figcaption></figure>
      </div>
      <p class="tool-caption exp-study"></p>
      <div class="tool-controls">
        <button class="tool-btn" data-act="play">▶ Play both</button>
        <span class="tool-field"><span>Exposure</span>
          <span class="exp-btns">
            <button class="tool-btn" data-hold="1">Ones</button>
            <button class="tool-btn" data-hold="2" aria-pressed="true">Twos</button>
            <button class="tool-btn" data-hold="3">Threes</button>
            <button class="tool-btn" data-hold="4">Fours</button>
          </span></span>
        <span class="tool-clock exp-clock"></span>
      </div>`;
    const { wrap, sel } = clipSelect("expClip", "Study");
    panel.querySelector(".exp-controls").appendChild(wrap);
    const v = panel.querySelector("video");
    const canvas = panel.querySelector("canvas");
    const ctx = canvas.getContext && canvas.getContext("2d");
    const cap = panel.querySelector(".exp-cap");
    const studyCap = panel.querySelector(".exp-study");
    const clock = panel.querySelector(".exp-clock");
    const FPS = 24;
    let hold = 2, raf = null, lastSlot = -1;
    const NAMES = { 1: "ones", 2: "twos", 3: "threes", 4: "fours" };

    function load(job) {
      const c = byJob(job);
      v.src = c.clip;
      caption(studyCap, c);
      lastSlot = -1;
    }
    function draw() {
      raf = requestAnimationFrame(draw);
      if (!ctx || !v.videoWidth) return;
      if (canvas.width !== v.videoWidth) { canvas.width = v.videoWidth; canvas.height = v.videoHeight; }
      const slot = Math.floor(v.currentTime * FPS / hold);
      if (slot !== lastSlot) {
        lastSlot = slot;
        try { ctx.drawImage(v, 0, 0); } catch (e) { /* frame not ready */ }
        clock.textContent = `drawing ${slot + 1} · held ${hold} frame${hold > 1 ? "s" : ""} · ${(FPS / hold).toFixed(0)} drawings/s`;
      }
    }
    sel.addEventListener("change", () => load(sel.value));
    panel.addEventListener("click", e => {
      const act = e.target.dataset && e.target.dataset.act;
      const h = e.target.dataset && e.target.dataset.hold;
      if (act === "play") {
        if (v.paused) { tryPlay(v); e.target.textContent = "⏸ Pause"; if (!raf) draw(); }
        else { v.pause(); e.target.textContent = "▶ Play both"; }
      } else if (h) {
        hold = parseInt(h, 10);
        lastSlot = -1;
        cap.textContent = `Held on ${NAMES[hold]}`;
        panel.querySelectorAll("[data-hold]").forEach(btn =>
          btn.setAttribute("aria-pressed", btn.dataset.hold === h ? "true" : "false"));
      }
    });
    load(sel.value);
    return { stop: () => { v.pause(); if (raf) cancelAnimationFrame(raf); raf = null; } };
  }

  /* ---------- 4. Guess the Study ---------- */
  function buildQuiz(panel) {
    panel.innerHTML = `
      <p class="tool-lede">One unlabeled study from a comparison group, its sibling
      labels as options. The course's whole method in one question: everything
      else is fixed, so what changed?</p>
      <div class="tool-stage"><video muted loop playsinline preload="metadata"></video></div>
      <p class="tool-caption quiz-context"></p>
      <div class="quiz-options"></div>
      <p class="quiz-feedback" aria-live="polite"></p>
      <div class="tool-controls">
        <button class="tool-btn" data-act="next">Next study →</button>
        <span class="tool-clock quiz-score">Score 0 / 0 · streak 0</span>
      </div>`;
    const v = panel.querySelector("video");
    const context = panel.querySelector(".quiz-context");
    const options = panel.querySelector(".quiz-options");
    const feedback = panel.querySelector(".quiz-feedback");
    const scoreEl = panel.querySelector(".quiz-score");
    let answer = null, asked = 0, correct = 0, streak = 0, answered = false;

    function shuffle(arr) {
      const a = [...arr];
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    }
    function next() {
      const { lesson, group } = GROUPS[Math.floor(Math.random() * GROUPS.length)];
      const pool = group.variants.filter(x => x.status === "produced" && x.kind === "video");
      answer = pool[Math.floor(Math.random() * pool.length)];
      answered = false;
      v.src = answer.clip;
      tryPlay(v);
      context.innerHTML = "";
      const a = document.createElement("a");
      a.href = "#group-" + group.id;
      a.textContent = `Lesson ${lesson.n} — ${lesson.title} · ${group.title}`;
      context.append(a, document.createTextNode(`. What stays fixed: ${group.fixed}. Which variant is playing?`));
      feedback.textContent = "";
      options.innerHTML = "";
      shuffle(pool).forEach(x => {
        const btn = document.createElement("button");
        btn.className = "tool-btn quiz-opt";
        btn.textContent = x.label;
        btn.dataset.job = x.job;
        btn.addEventListener("click", () => {
          if (answered) return;
          answered = true;
          asked++;
          const right = x.job === answer.job;
          if (right) { correct++; streak++; } else streak = 0;
          options.querySelectorAll("button").forEach(o => {
            o.disabled = true;
            if (o.dataset.job === answer.job) o.classList.add("quiz-right");
            else if (o === btn) o.classList.add("quiz-wrong");
          });
          feedback.textContent = (right ? "Correct — " : `Not quite — that was “${answer.label}”. `) + answer.note;
          scoreEl.textContent = `Score ${correct} / ${asked} · streak ${streak}`;
        });
        options.appendChild(btn);
      });
    }
    panel.addEventListener("click", e => {
      if (e.target.dataset && e.target.dataset.act === "next") next();
    });
    next();
    return { stop: () => v.pause() };
  }

  /* ---------- section + tabs ---------- */
  const TOOLS = [
    ["timing", "Timing Lab", buildTimingLab],
    ["compare", "A/B Compare", buildCompare],
    ["exposure", "Exposure Simulator", buildExposure],
    ["quiz", "Guess the Study", buildQuiz],
  ];
  function init(data) {
    data.lessons.forEach(lesson => lesson.groups.forEach(group => {
      const produced = group.variants.filter(x => x.status === "produced" && x.kind === "video");
      produced.forEach(x => CLIPS.push({
        job: x.job, label: x.label, note: x.note, clip: x.clip,
        duration: x.duration, lesson, group, groupTitle: group.title,
      }));
      if (produced.length >= 3) GROUPS.push({ lesson, group });
    }));
    const section = $("#tools");
    if (!section || !CLIPS.length) return;
    const tabs = section.querySelector(".tool-tabs");
    const panels = section.querySelector(".tool-panels");
    const built = {};
    let active = null;
    TOOLS.forEach(([id, name, build], i) => {
      const tab = document.createElement("button");
      tab.className = "tool-tab";
      tab.textContent = name;
      tab.dataset.tool = id;
      tab.setAttribute("aria-pressed", i === 0 ? "true" : "false");
      tabs.appendChild(tab);
      const panel = document.createElement("div");
      panel.className = "tool-panel";
      panel.id = "tool-" + id;
      panel.hidden = i !== 0;
      panels.appendChild(panel);
      tab.addEventListener("click", () => {
        if (active && built[active]) built[active].stop();
        active = id;
        tabs.querySelectorAll(".tool-tab").forEach(t =>
          t.setAttribute("aria-pressed", t.dataset.tool === id ? "true" : "false"));
        panels.querySelectorAll(".tool-panel").forEach(p => { p.hidden = p.id !== "tool-" + id; });
        if (!built[id]) built[id] = build(panel);
      });
      if (i === 0) { active = id; built[id] = build(panel); }
    });
  }

  fetch("motion.json")
    .then(r => r.json())
    .then(init)
    .catch(err => console.error("tools: could not load motion.json", err));
})();
