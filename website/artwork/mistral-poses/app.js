(() => {
  const data = window.MISTRAL_POSES_DATA;
  if (!data) return;

  const state = {
    query: "",
    category: "all",
    view: "compare",
    filtered: data.poses,
    activeId: null,
  };

  const $ = (id) => document.getElementById(id);
  const poseGrid = $("poseGrid");
  const sheetsGrid = $("sheetsGrid");
  const searchInput = $("searchInput");
  const statusLine = $("statusLine");
  const categoryFilters = $("categoryFilters");
  const dialog = $("poseDialog");

  // Theme toggle
  const themeBtn = $("themeToggle");
  const setTheme = (theme) => {
    document.documentElement.setAttribute("data-theme", theme);
    themeBtn.textContent = theme === "dark" ? "Light gallery" : "Dark gallery";
    themeBtn.setAttribute("aria-pressed", String(theme === "dark"));
    try { localStorage.setItem("mistral-poses-theme", theme); } catch {}
  };
  try {
    const saved = localStorage.getItem("mistral-poses-theme");
    if (saved === "dark" || saved === "light") setTheme(saved);
  } catch {}
  themeBtn.addEventListener("click", () => {
    const cur = document.documentElement.getAttribute("data-theme");
    setTheme(cur === "dark" ? "light" : "dark");
  });

  // Stats
  $("statTotal").textContent = String(data.total);
  $("statGenerated").textContent = `${data.generated_count} / ${data.total}`;

  // Category filters
  const categories = ["all", ...Array.from(new Set(data.poses.map((p) => p.category)))];
  categories.forEach((cat) => {
    const count = cat === "all" ? data.poses.length : data.poses.filter((p) => p.category === cat).length;
    const sample = data.poses.find((p) => p.category === cat);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "filter-btn" + (cat === "all" ? " is-active" : "");
    btn.dataset.cat = cat;
    btn.textContent = cat === "all" ? `All (${count})` : `${cat} · ${sample.category_ja} (${count})`;
    btn.addEventListener("click", () => {
      state.category = cat;
      categoryFilters.querySelectorAll(".filter-btn").forEach((b) => b.classList.toggle("is-active", b.dataset.cat === cat));
      render();
    });
    categoryFilters.appendChild(btn);
  });

  // View mode
  document.querySelectorAll(".view-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.view = btn.dataset.view;
      document.querySelectorAll(".view-btn").forEach((b) => b.classList.toggle("is-active", b.dataset.view === state.view));
      if (state.view === "sheets") {
        poseGrid.hidden = true;
        sheetsGrid.hidden = false;
        renderSheets();
      } else {
        sheetsGrid.hidden = true;
        poseGrid.hidden = false;
        poseGrid.classList.toggle("is-mistral-only", state.view === "mistral");
        render();
      }
    });
  });

  searchInput.addEventListener("input", () => {
    state.query = searchInput.value.trim().toLowerCase();
    render();
  });

  async function copyText(text, btn) {
    try {
      await navigator.clipboard.writeText(text);
      const prev = btn.textContent;
      btn.textContent = "Copied!";
      setTimeout(() => { btn.textContent = prev; }, 1200);
    } catch {}
  }

  function renderSheets() {
    if (sheetsGrid.childElementCount > 0) {
      statusLine.textContent = "Showing all 4 original pose-name sheets (6 poses per sheet, 24 total).";
      return;
    }
    const labels = [
      "Sheet 1/4 · Sitting (座りポーズ 6選)",
      "Sheet 2/4 · Lying & Floor (寝・床ポーズ 6選)",
      "Sheet 3/4 · Standing (立ちポーズ 6選)",
      "Sheet 4/4 · Scene (場面ポーズ 6選)",
    ];
    for (let s = 1; s <= 4; s++) {
      const fig = document.createElement("figure");
      fig.className = "sheet-card";
      fig.innerHTML = `
        <a href="refs/sheets/sheet-${String(s).padStart(2, "0")}.jpg" target="_blank" rel="noopener noreferrer">
          <img src="refs/sheets/sheet-${String(s).padStart(2, "0")}.jpg" loading="lazy" alt="${labels[s - 1]}">
        </a>
        <figcaption><span>${labels[s - 1]}</span></figcaption>
      `;
      sheetsGrid.appendChild(fig);
    }
    statusLine.textContent = "Showing all 4 original pose-name sheets (6 poses per sheet, 24 total).";
  }

  function render() {
    if (state.view === "sheets") return;
    const q = state.query;
    const filtered = data.poses.filter((p) => {
      if (state.category !== "all" && p.category !== state.category) return false;
      if (!q) return true;
      const hay = `#${p.id} ${p.slug} ${p.tag} ${p.label_ja} ${p.category} ${p.category_ja} ${p.scene}`.toLowerCase();
      return hay.includes(q);
    });
    state.filtered = filtered;

    const genShown = filtered.filter((p) => p.image).length;
    statusLine.textContent = `Showing ${filtered.length} of ${data.total} poses (${genShown} Mistral Gemini renders ready).`;

    poseGrid.innerHTML = "";
    const frag = document.createDocumentFragment();

    filtered.forEach((p) => {
      const card = document.createElement("article");
      card.className = "pose-card";

      const mistralMedia = p.image
        ? `<img src="${p.image}" loading="lazy" alt="Mistral AI generated in pose #${p.id}: ${p.tag} (${p.label_ja})">`
        : `<div class="mistral-placeholder"><span>Pose #${String(p.id).padStart(2, "0")}</span><span>Gemini render queued</span></div>`;

      card.innerHTML = `
        <div class="pose-card__media" role="button" tabindex="0" aria-label="Inspect pose #${p.id}: ${p.tag}">
          <div class="media-slot media-slot--ref">
            <span class="slot-label">Ref</span>
            <img src="${p.ref_pose}" loading="lazy" alt="Clipped reference card for pose #${p.id}: ${p.tag} (${p.label_ja})">
          </div>
          <div class="media-slot media-slot--mistral">
            <span class="slot-label">Mistral</span>
            <span class="slot-num">#${String(p.id).padStart(2, "0")}</span>
            ${mistralMedia}
          </div>
        </div>
        <div class="pose-card__body">
          <div class="pose-card__head">
            <h2 class="pose-card__tag">${p.tag}</h2>
            <span class="pose-card__cat">${p.category} · ${p.category_ja}</span>
          </div>
          <p class="pose-card__ja">${p.label_ja}</p>
          <p class="pose-card__scene">${p.scene}</p>
          <div class="pose-card__actions">
            <button type="button" class="card-btn js-open">Inspect</button>
            <button type="button" class="card-btn js-copy-tag">Copy tag</button>
            <button type="button" class="card-btn js-copy">Copy prompt</button>
          </div>
        </div>
      `;

      const media = card.querySelector(".pose-card__media");
      media.addEventListener("click", () => openModal(p.id));
      media.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openModal(p.id); }
      });
      card.querySelector(".js-open").addEventListener("click", () => openModal(p.id));
      const copyTagBtn = card.querySelector(".js-copy-tag");
      copyTagBtn.addEventListener("click", () => copyText(p.tag, copyTagBtn));
      const copyBtn = card.querySelector(".js-copy");
      copyBtn.addEventListener("click", () => copyText(p.prompt, copyBtn));

      frag.appendChild(card);
    });

    poseGrid.appendChild(frag);
  }

  function openModal(id) {
    const p = data.poses.find((x) => x.id === id);
    if (!p) return;
    state.activeId = id;

    $("modalKicker").textContent = `Pose #${String(p.id).padStart(2, "0")} · ${p.category} (${p.category_ja})`;
    $("modalTitle").textContent = `${p.tag} — ${p.label_ja}`;
    $("modalCategory").textContent = `${p.category} · ${p.category_ja}`;
    $("modalJa").textContent = p.label_ja;
    $("modalTag").textContent = p.tag;
    $("modalScene").textContent = p.scene;
    $("modalPrompt").textContent = p.prompt;

    $("modalRefImg").src = p.ref_pose;
    $("modalRefImg").alt = `Clipped reference for ${p.tag}`;

    const img = $("modalMistralImg");
    const placeholder = $("modalPlaceholder");
    if (p.image) {
      img.src = p.image;
      img.alt = `Mistral AI in pose #${p.id}: ${p.tag}`;
      img.hidden = false;
      placeholder.hidden = true;
    } else {
      img.hidden = true;
      placeholder.hidden = false;
    }

    if (!dialog.open) dialog.showModal();
  }

  function stepModal(delta) {
    if (state.activeId == null || !state.filtered.length) return;
    const idx = state.filtered.findIndex((x) => x.id === state.activeId);
    const nextIdx = (idx + delta + state.filtered.length) % state.filtered.length;
    openModal(state.filtered[nextIdx].id);
  }

  $("prevBtn").addEventListener("click", () => stepModal(-1));
  $("nextBtn").addEventListener("click", () => stepModal(1));
  $("closeModalBtn").addEventListener("click", () => dialog.close());
  $("modalCopyTagBtn").addEventListener("click", (e) => {
    const p = data.poses.find((x) => x.id === state.activeId);
    if (p) copyText(p.tag, e.currentTarget);
  });
  $("modalCopyBtn").addEventListener("click", (e) => {
    const p = data.poses.find((x) => x.id === state.activeId);
    if (p) copyText(p.prompt, e.currentTarget);
  });

  dialog.addEventListener("click", (e) => { if (e.target === dialog) dialog.close(); });
  window.addEventListener("keydown", (e) => {
    if (!dialog.open) return;
    if (e.key === "ArrowLeft") stepModal(-1);
    else if (e.key === "ArrowRight") stepModal(1);
  });

  render();
})();
