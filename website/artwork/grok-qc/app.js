import { FAILURE_CATEGORIES, QC_PLATES } from "./data/qc-data.js";

const CAT_MAP = new Map(FAILURE_CATEGORIES.map((c) => [c.id, c]));
const PLATE_MAP = new Map(QC_PLATES.map((p) => [p.id, p]));

const state = {
  char: "all",
  tier: "all",
  category: "all",
  sort: "score-desc",
  query: "",
  pinned: [],
  activeId: null,
  studyLocked: false,
};

const els = {
  qcStats: document.getElementById("qcStats"),
  taxonomyGrid: document.getElementById("taxonomyGrid"),
  clearCategoryBtn: document.getElementById("clearCategoryBtn"),
  searchInput: document.getElementById("searchInput"),
  charBtns: [...document.querySelectorAll("[data-char]")],
  tierBtns: [...document.querySelectorAll("[data-tier]")],
  sortSelect: document.getElementById("sortSelect"),
  statusLine: document.getElementById("statusLine"),
  catalogRoot: document.getElementById("catalogRoot"),
  themeToggle: document.getElementById("themeToggle"),
  openCompareBtn: document.getElementById("openCompareBtn"),
  compareCount: document.getElementById("compareCount"),
  studyDialog: document.getElementById("studyDialog"),
  studyKicker: document.getElementById("studyKicker"),
  studyTitle: document.getElementById("studyTitle"),
  studyStageFrame: document.getElementById("studyStageFrame"),
  studyImg: document.getElementById("studyImg"),
  studyOverlay: document.getElementById("studyOverlay"),
  studyHighlightBtn: document.getElementById("studyHighlightBtn"),
  studyScorePill: document.getElementById("studyScorePill"),
  studyDesc: document.getElementById("studyDesc"),
  studyWrong: document.getElementById("studyWrong"),
  studyBoxList: document.getElementById("studyBoxList"),
  studyTip: document.getElementById("studyTip"),
  studyCats: document.getElementById("studyCats"),
  studyCompareBtn: document.getElementById("studyCompareBtn"),
  prevPlateBtn: document.getElementById("prevPlateBtn"),
  nextPlateBtn: document.getElementById("nextPlateBtn"),
  closeStudyBtn: document.getElementById("closeStudyBtn"),
  compareDialog: document.getElementById("compareDialog"),
  compareGrid: document.getElementById("compareGrid"),
  clearCompareBtn: document.getElementById("clearCompareBtn"),
  closeCompareBtn: document.getElementById("closeCompareBtn"),
};

function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function tierOf(score) {
  if (score >= 75) return "high";
  if (score >= 45) return "mid";
  return "low";
}

function tierLabel(score) {
  if (score >= 75) return `${score}% Match`;
  if (score >= 45) return `${score}% Flawed`;
  return `${score}% Fail`;
}

function renderBoxesHtml(boxes) {
  return (boxes || [])
    .map(
      (b) => `
      <div class="defect-box" style="left:${b.x}%;top:${b.y}%;width:${b.w}%;height:${b.h}%;">
        <span class="defect-box__label">${escapeHtml(b.label)}</span>
      </div>`
    )
    .join("");
}

function renderStats() {
  const high = QC_PLATES.filter((p) => p.score >= 75).length;
  const mid = QC_PLATES.filter((p) => p.score >= 45 && p.score < 75).length;
  const low = QC_PLATES.filter((p) => p.score < 45).length;
  const avg = Math.round(QC_PLATES.reduce((s, p) => s + p.score, 0) / QC_PLATES.length);

  els.qcStats.innerHTML = `
    <div class="stat-card"><div class="stat-card__num">${avg}%</div><div class="stat-card__lbl">Avg Fidelity (${QC_PLATES.length} plates)</div></div>
    <div class="stat-card stat-card--good"><div class="stat-card__num">${high}</div><div class="stat-card__lbl">High Match (75–100%)</div></div>
    <div class="stat-card stat-card--mid"><div class="stat-card__num">${mid}</div><div class="stat-card__lbl">Flawed (45–74%)</div></div>
    <div class="stat-card stat-card--bad"><div class="stat-card__num">${low}</div><div class="stat-card__lbl">Clear Failures (&lt;45%)</div></div>
  `;
}

function renderTaxonomy() {
  const counts = new Map(FAILURE_CATEGORIES.map((c) => [c.id, 0]));
  for (const p of QC_PLATES) {
    for (const c of p.categories) counts.set(c, (counts.get(c) || 0) + 1);
  }

  els.taxonomyGrid.innerHTML = FAILURE_CATEGORIES.map(
    (cat) => `
    <button type="button" class="tax-card ${state.category === cat.id ? "is-active" : ""}" data-cat="${cat.id}">
      <div class="tax-card__top">
        <span class="tax-card__title">${escapeHtml(cat.name)}</span>
        <span class="tax-card__count">${counts.get(cat.id) || 0} plates</span>
      </div>
      <p class="tax-card__desc">${escapeHtml(cat.summary)}</p>
      <p class="tax-card__check"><strong>QC Check:</strong> ${escapeHtml(cat.check)}</p>
    </button>`
  ).join("");

  els.taxonomyGrid.querySelectorAll(".tax-card").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.cat;
      state.category = state.category === id ? "all" : id;
      els.clearCategoryBtn.hidden = state.category === "all";
      renderTaxonomy();
      renderCatalog();
    });
  });
}

function visiblePlates() {
  const q = state.query.trim().toLowerCase();
  const list = QC_PLATES.filter((p) => {
    if (state.char !== "all" && p.char !== state.char) return false;
    if (state.tier !== "all" && tierOf(p.score) !== state.tier) return false;
    if (state.category !== "all" && !p.categories.includes(state.category)) return false;
    if (q) {
      const hay = [
        p.charLabel,
        p.style,
        p.desc,
        p.whatWrong,
        p.qcTip,
        ...p.categories.map((c) => CAT_MAP.get(c)?.name || c),
        ...(p.boxes || []).map((b) => b.label),
      ]
        .join(" ")
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  if (state.sort === "score-desc") list.sort((a, b) => b.score - a.score || a.style.localeCompare(b.style));
  else if (state.sort === "score-asc") list.sort((a, b) => a.score - b.score || a.style.localeCompare(b.style));
  else if (state.sort === "defects-desc") list.sort((a, b) => b.categories.length - a.categories.length || a.score - b.score);
  else if (state.sort === "char") list.sort((a, b) => a.charLabel.localeCompare(b.charLabel) || b.score - a.score);

  return list;
}

function togglePin(id) {
  const idx = state.pinned.indexOf(id);
  if (idx >= 0) state.pinned.splice(idx, 1);
  else {
    if (state.pinned.length >= 2) state.pinned.shift();
    state.pinned.push(id);
  }
  els.compareCount.textContent = String(state.pinned.length);
  els.openCompareBtn.disabled = state.pinned.length < 2;
  renderCatalog();
  if (state.activeId === id) updateStudyPinBtn();
}

function renderCatalog() {
  const list = visiblePlates();
  const catName = state.category === "all" ? "" : ` · Failure filter: ${CAT_MAP.get(state.category)?.name}`;
  els.statusLine.textContent = `Showing ${list.length} of ${QC_PLATES.length} Grok Imagine plates${catName}. Hover any red "Highlight Defects" button to inspect failure areas.`;

  if (!list.length) {
    els.catalogRoot.innerHTML = `<div class="empty-state"><p>No plates match your current filters. Try clearing the search box or switching failure categories.</p></div>`;
    return;
  }

  const frag = document.createDocumentFragment();
  for (const p of list) {
    const tier = tierOf(p.score);
    const isPinned = state.pinned.includes(p.id);
    const isLandscape = p.w > p.h;
    const card = document.createElement("article");
    card.className = "plate-card";
    card.dataset.id = p.id;

    const catsHtml = p.categories.length
      ? p.categories.map((c) => `<span class="cat-chip">${escapeHtml(CAT_MAP.get(c)?.short || c)}</span>`).join("")
      : `<span class="cat-chip cat-chip--clean">Minor notes only</span>`;

    card.innerHTML = `
      <div class="plate-card__media ${isLandscape ? "plate-card__media--landscape" : ""}">
        <img src="${p.img}" width="${p.w}" height="${p.h}" loading="lazy" alt="${escapeHtml(p.charLabel)} — ${escapeHtml(p.style)}">
        <div class="plate-card__badges">
          <span class="char-pill">${escapeHtml(p.charLabel)}</span>
          <span class="score-pill score-pill--${tier}">${tierLabel(p.score)}</span>
        </div>
        <div class="defect-overlay" aria-hidden="true">${renderBoxesHtml(p.boxes)}</div>
      </div>
      <div class="plate-card__body">
        <button type="button" class="defect-btn" data-action="highlight" aria-pressed="false">
          <span class="defect-dot" aria-hidden="true"></span>
          Hover: Highlight Defects (${p.boxes.length})
        </button>
        <h3 class="plate-card__title">${escapeHtml(p.style)}</h3>
        <p class="plate-card__goal"><strong>Intended:</strong> ${escapeHtml(p.desc)}</p>
        <p class="plate-card__wrong"><strong>What's wrong:</strong> ${escapeHtml(p.whatWrong)}</p>
        <div class="plate-card__tags">${catsHtml}</div>
        <div class="plate-card__actions">
          <button type="button" class="card-btn card-btn--primary" data-action="inspect">Full QC Report</button>
          <button type="button" class="card-btn ${isPinned ? "is-pinned" : ""}" data-action="pin">${isPinned ? "Pinned ✓" : "Compare"}</button>
        </div>
      </div>
    `;

    const media = card.querySelector(".plate-card__media");
    const hlBtn = card.querySelector('[data-action="highlight"]');
    let locked = false;

    hlBtn.addEventListener("mouseenter", () => media.classList.add("is-highlighting"));
    hlBtn.addEventListener("mouseleave", () => {
      if (!locked) media.classList.remove("is-highlighting");
    });
    hlBtn.addEventListener("focus", () => media.classList.add("is-highlighting"));
    hlBtn.addEventListener("blur", () => {
      if (!locked) media.classList.remove("is-highlighting");
    });
    hlBtn.addEventListener("click", () => {
      locked = !locked;
      hlBtn.classList.toggle("is-locked", locked);
      hlBtn.setAttribute("aria-pressed", String(locked));
      media.classList.toggle("is-highlighting", locked);
    });

    media.addEventListener("click", () => openStudy(p.id));
    card.querySelector('[data-action="inspect"]').addEventListener("click", () => openStudy(p.id));
    card.querySelector('[data-action="pin"]').addEventListener("click", () => togglePin(p.id));

    frag.appendChild(card);
  }

  els.catalogRoot.innerHTML = "";
  els.catalogRoot.appendChild(frag);
}

function updateStudyPinBtn() {
  if (!state.activeId) return;
  const pinned = state.pinned.includes(state.activeId);
  els.studyCompareBtn.textContent = pinned ? "Pinned to Compare ✓" : "Pin to Compare";
}

function openStudy(id) {
  const p = PLATE_MAP.get(id);
  if (!p) return;
  state.activeId = id;
  state.studyLocked = false;
  els.studyStageFrame.classList.remove("is-highlighting");
  els.studyHighlightBtn.classList.remove("is-locked");

  const tier = tierOf(p.score);
  els.studyKicker.textContent = `${p.charLabel} · Grok Imagine QC Audit`;
  els.studyTitle.textContent = p.style;
  els.studyImg.src = p.img;
  els.studyImg.alt = `${p.charLabel} in ${p.style}`;
  els.studyOverlay.innerHTML = renderBoxesHtml(p.boxes);
  els.studyScorePill.className = `score-pill score-pill--${tier}`;
  els.studyScorePill.textContent = tierLabel(p.score);
  els.studyDesc.textContent = p.desc;
  els.studyWrong.textContent = p.whatWrong;
  els.studyBoxList.innerHTML = (p.boxes || []).map((b) => `<li>${escapeHtml(b.label)}</li>`).join("");
  els.studyTip.textContent = p.qcTip;
  els.studyCats.innerHTML = p.categories.length
    ? p.categories.map((c) => `<span class="cat-chip">${escapeHtml(CAT_MAP.get(c)?.name || c)}</span>`).join("")
    : `<span class="cat-chip cat-chip--clean">High Fidelity Benchmark</span>`;

  updateStudyPinBtn();
  if (history.replaceState) history.replaceState(null, "", `#${p.id}`);
  if (!els.studyDialog.open) els.studyDialog.showModal();
}

function stepStudy(delta) {
  const list = visiblePlates();
  if (!list.length || !state.activeId) return;
  const idx = list.findIndex((p) => p.id === state.activeId);
  const next = list[(idx + delta + list.length) % list.length];
  openStudy(next.id);
}

function openCompare() {
  if (state.pinned.length < 2) return;
  els.compareGrid.innerHTML = state.pinned
    .map((id) => {
      const p = PLATE_MAP.get(id);
      if (!p) return "";
      const tier = tierOf(p.score);
      return `
        <article class="compare-col">
          <div class="stage-frame">
            <img src="${p.img}" alt="${escapeHtml(p.charLabel)} — ${escapeHtml(p.style)}">
            <div class="defect-overlay" aria-hidden="true">${renderBoxesHtml(p.boxes)}</div>
          </div>
          <div style="margin-top:.5rem;display:flex;gap:.5rem;align-items:center;">
            <button type="button" class="defect-btn compare-hl-btn" style="flex:1;">Hover: Highlight Defects</button>
            <span class="score-pill score-pill--${tier}">${tierLabel(p.score)}</span>
          </div>
          <h3>${escapeHtml(p.charLabel)}: ${escapeHtml(p.style)}</h3>
          <p><strong>Intended:</strong> ${escapeHtml(p.desc)}</p>
          <p><strong>What's wrong:</strong> ${escapeHtml(p.whatWrong)}</p>
        </article>`;
    })
    .join("");

  els.compareGrid.querySelectorAll(".compare-col").forEach((col) => {
    const frame = col.querySelector(".stage-frame");
    const btn = col.querySelector(".compare-hl-btn");
    let locked = false;
    btn.addEventListener("mouseenter", () => frame.classList.add("is-highlighting"));
    btn.addEventListener("mouseleave", () => { if (!locked) frame.classList.remove("is-highlighting"); });
    btn.addEventListener("click", () => {
      locked = !locked;
      btn.classList.toggle("is-locked", locked);
      frame.classList.toggle("is-highlighting", locked);
    });
  });

  els.compareDialog.showModal();
}

// Modal highlight button
els.studyHighlightBtn.addEventListener("mouseenter", () => els.studyStageFrame.classList.add("is-highlighting"));
els.studyHighlightBtn.addEventListener("mouseleave", () => {
  if (!state.studyLocked) els.studyStageFrame.classList.remove("is-highlighting");
});
els.studyHighlightBtn.addEventListener("click", () => {
  state.studyLocked = !state.studyLocked;
  els.studyHighlightBtn.classList.toggle("is-locked", state.studyLocked);
  els.studyStageFrame.classList.toggle("is-highlighting", state.studyLocked);
});

// Controls
els.searchInput.addEventListener("input", (e) => { state.query = e.target.value; renderCatalog(); });
els.sortSelect.addEventListener("change", (e) => { state.sort = e.target.value; renderCatalog(); });
els.clearCategoryBtn.addEventListener("click", () => {
  state.category = "all";
  els.clearCategoryBtn.hidden = true;
  renderTaxonomy();
  renderCatalog();
});

els.charBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    state.char = btn.dataset.char;
    els.charBtns.forEach((b) => b.classList.toggle("is-active", b === btn));
    renderCatalog();
  });
});

els.tierBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    state.tier = btn.dataset.tier;
    els.tierBtns.forEach((b) => b.classList.toggle("is-active", b === btn));
    renderCatalog();
  });
});

els.themeToggle.addEventListener("click", () => {
  const root = document.documentElement;
  const dark = root.getAttribute("data-theme") !== "dark";
  root.setAttribute("data-theme", dark ? "dark" : "light");
  els.themeToggle.setAttribute("aria-pressed", String(dark));
  els.themeToggle.textContent = dark ? "Light lab" : "Dark lab";
});

els.openCompareBtn.addEventListener("click", openCompare);
els.clearCompareBtn.addEventListener("click", () => {
  state.pinned = [];
  els.compareCount.textContent = "0";
  els.openCompareBtn.disabled = true;
  renderCatalog();
  els.compareDialog.close();
});
els.closeCompareBtn.addEventListener("click", () => els.compareDialog.close());
els.prevPlateBtn.addEventListener("click", () => stepStudy(-1));
els.nextPlateBtn.addEventListener("click", () => stepStudy(1));
els.closeStudyBtn.addEventListener("click", () => els.studyDialog.close());
els.studyCompareBtn.addEventListener("click", () => { if (state.activeId) togglePin(state.activeId); });
els.studyDialog.addEventListener("click", (e) => { if (e.target === els.studyDialog) els.studyDialog.close(); });
els.compareDialog.addEventListener("click", (e) => { if (e.target === els.compareDialog) els.compareDialog.close(); });

document.addEventListener("keydown", (e) => {
  if (!els.studyDialog.open) return;
  if (e.key === "ArrowLeft") stepStudy(-1);
  else if (e.key === "ArrowRight") stepStudy(1);
});

renderStats();
renderTaxonomy();
renderCatalog();

const initialHash = location.hash.replace(/^#/, "");
if (PLATE_MAP.has(initialHash)) openStudy(initialHash);
