(() => {
  const data = window.ORACLE_HAIR_STYLES_DATA;
  if (!data) return;

  const state = {
    query: "",
    category: "all",
    filtered: data.styles,
    activeId: null,
  };

  const $ = (id) => document.getElementById(id);
  const poseGrid = $("poseGrid");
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
    try { localStorage.setItem("oracle-hair-styles-theme", theme); } catch {}
  };
  try {
    const saved = localStorage.getItem("oracle-hair-styles-theme");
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
  const categories = ["all", ...Array.from(new Set(data.styles.map((s) => s.category)))];
  categories.forEach((cat) => {
    const count = cat === "all" ? data.styles.length : data.styles.filter((s) => s.category === cat).length;
    const sample = data.styles.find((s) => s.category === cat);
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

  function render() {
    const q = state.query;
    const filtered = data.styles.filter((s) => {
      if (state.category !== "all" && s.category !== state.category) return false;
      if (!q) return true;
      const hay = `#${s.id} ${s.slug} ${s.tag} ${s.label_ja} ${s.category} ${s.category_ja} ${s.scene}`.toLowerCase();
      return hay.includes(q);
    });
    state.filtered = filtered;

    const genShown = filtered.filter((s) => s.image).length;
    statusLine.textContent = `Showing ${filtered.length} of ${data.total} hair techniques (${genShown} Oracle Gemini renders ready).`;

    poseGrid.innerHTML = "";
    const frag = document.createDocumentFragment();

    filtered.forEach((s) => {
      const card = document.createElement("article");
      card.className = "pose-card";

      const mediaHtml = s.image
        ? `<img src="${s.image}" loading="lazy" alt="Oracle generated with hair technique #${s.id}: ${s.tag} (${s.label_ja})">`
        : `<div class="mistral-placeholder"><span>Hair #${String(s.id).padStart(2, "0")}</span><span>Gemini render queued</span></div>`;

      card.innerHTML = `
        <div class="pose-card__media" role="button" tabindex="0" aria-label="Inspect hair technique #${s.id}: ${s.tag}">
          <div class="media-slot media-slot--mistral">
            <span class="slot-label">Oracle</span>
            <span class="slot-num">#${String(s.id).padStart(2, "0")}</span>
            ${mediaHtml}
          </div>
        </div>
        <div class="pose-card__body">
          <div class="pose-card__head">
            <h2 class="pose-card__tag">${s.tag}</h2>
            <span class="pose-card__cat">${s.category} · ${s.category_ja}</span>
          </div>
          <p class="pose-card__ja">${s.label_ja}</p>
          <p class="pose-card__scene">${s.scene}</p>
          <div class="pose-card__actions">
            <button type="button" class="card-btn js-open">Inspect</button>
            <button type="button" class="card-btn js-copy-tag">Copy tag</button>
            <button type="button" class="card-btn js-copy">Copy prompt</button>
          </div>
        </div>
      `;

      const media = card.querySelector(".pose-card__media");
      media.addEventListener("click", () => openModal(s.id));
      media.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openModal(s.id); }
      });
      card.querySelector(".js-open").addEventListener("click", () => openModal(s.id));
      const copyTagBtn = card.querySelector(".js-copy-tag");
      copyTagBtn.addEventListener("click", () => copyText(s.tag, copyTagBtn));
      const copyBtn = card.querySelector(".js-copy");
      copyBtn.addEventListener("click", () => copyText(s.prompt, copyBtn));

      frag.appendChild(card);
    });

    poseGrid.appendChild(frag);
  }

  function openModal(id) {
    const s = data.styles.find((x) => x.id === id);
    if (!s) return;
    state.activeId = id;

    $("modalKicker").textContent = `Technique #${String(s.id).padStart(2, "0")} · ${s.category} (${s.category_ja})`;
    $("modalTitle").textContent = `${s.tag} — ${s.label_ja}`;
    $("modalCategory").textContent = `${s.category} · ${s.category_ja}`;
    $("modalJa").textContent = s.label_ja;
    $("modalTag").textContent = s.tag;
    $("modalScene").textContent = s.scene;
    $("modalPrompt").textContent = s.prompt;

    const img = $("modalOracleImg");
    const placeholder = $("modalPlaceholder");
    if (s.image) {
      img.src = s.image;
      img.alt = `Oracle in hair technique #${s.id}: ${s.tag}`;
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
    const s = data.styles.find((x) => x.id === state.activeId);
    if (s) copyText(s.tag, e.currentTarget);
  });
  $("modalCopyBtn").addEventListener("click", (e) => {
    const s = data.styles.find((x) => x.id === state.activeId);
    if (s) copyText(s.prompt, e.currentTarget);
  });

  dialog.addEventListener("click", (e) => { if (e.target === dialog) dialog.close(); });
  window.addEventListener("keydown", (e) => {
    if (!dialog.open) return;
    if (e.key === "ArrowLeft") stepModal(-1);
    else if (e.key === "ArrowRight") stepModal(1);
  });

  render();
})();
