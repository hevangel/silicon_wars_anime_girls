(() => {
  const data = window.SAMSUNG_COMPOSITIONS_DATA;
  if (!data) return;

  const state = {
    query: "",
    volume: "all",
    filtered: data.compositions,
    activeId: null,
  };

  const $ = (id) => document.getElementById(id);
  const compGrid = $("compGrid");
  const searchInput = $("searchInput");
  const statusLine = $("statusLine");
  const volumeFilters = $("volumeFilters");
  const dialog = $("compDialog");

  // Theme toggle (defaults to dark gallery to make golden guide lines pop)
  const themeBtn = $("themeToggle");
  const setTheme = (theme) => {
    document.documentElement.setAttribute("data-theme", theme);
    themeBtn.textContent = theme === "dark" ? "Light gallery" : "Dark gallery";
    themeBtn.setAttribute("aria-pressed", String(theme === "dark"));
    try { localStorage.setItem("samsung-comp-theme", theme); } catch {}
  };
  try {
    const saved = localStorage.getItem("samsung-comp-theme");
    if (saved === "dark" || saved === "light") setTheme(saved);
  } catch {}
  themeBtn.addEventListener("click", () => {
    const cur = document.documentElement.getAttribute("data-theme");
    setTheme(cur === "dark" ? "light" : "dark");
  });

  $("statTotal").textContent = String(data.total);
  $("statGenerated").textContent = `${data.generated_count} / ${data.total}`;

  // Volume filters
  const volumes = ["all", ...Array.from(new Set(data.compositions.map((c) => c.volume)))];
  volumes.forEach((vol) => {
    const count = vol === "all" ? data.compositions.length : data.compositions.filter((c) => c.volume === vol).length;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "filter-btn" + (vol === "all" ? " is-active" : "");
    btn.dataset.vol = vol;
    btn.textContent = vol === "all" ? `All (${count})` : `${vol} (${count})`;
    btn.addEventListener("click", () => {
      state.volume = vol;
      volumeFilters.querySelectorAll(".filter-btn").forEach((b) => b.classList.toggle("is-active", b.dataset.vol === vol));
      render();
    });
    volumeFilters.appendChild(btn);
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
    const filtered = data.compositions.filter((c) => {
      if (state.volume !== "all" && c.volume !== state.volume) return false;
      if (!q) return true;
      const hay = `#${c.id} ${c.slug} ${c.name_en} ${c.name_ja} ${c.volume} ${c.volume_ja} ${c.effect_ja} ${c.guide_lines} ${c.scene}`.toLowerCase();
      return hay.includes(q);
    });
    state.filtered = filtered;

    const genShown = filtered.filter((c) => c.image).length;
    statusLine.textContent = `Showing ${filtered.length} of ${data.total} compositions (${genShown} Samsung Gemini renders ready).`;

    compGrid.innerHTML = "";
    const frag = document.createDocumentFragment();

    filtered.forEach((c) => {
      const card = document.createElement("article");
      card.className = "comp-card";

      const samsungMedia = c.image
        ? `<img src="${c.image}" loading="lazy" alt="Samsung in composition #${c.id}: ${c.name_en} (${c.name_ja}) with guide lines">`
        : `<div class="samsung-placeholder"><span>#${String(c.id).padStart(2, "0")}</span><span>Gemini render queued</span></div>`;

      card.innerHTML = `
        <div class="comp-card__media" role="button" tabindex="0" aria-label="Inspect composition #${c.id}: ${c.name_en}">
          <div class="media-slot media-slot--samsung">
            <span class="slot-label">Samsung</span>
            <span class="slot-num">#${String(c.id).padStart(2, "0")}</span>
            ${samsungMedia}
          </div>
        </div>
        <div class="comp-card__body">
          <div class="comp-card__head">
            <h2 class="comp-card__title">${c.name_en}</h2>
            <span class="comp-card__vol">Vol.0${c.sheet}</span>
          </div>
          <p class="comp-card__ja">${c.name_ja}</p>
          <p class="comp-card__effect">${c.effect_ja}</p>
          <div class="comp-card__actions">
            <button type="button" class="card-btn js-open">Inspect &amp; Guide</button>
            <button type="button" class="card-btn js-copy">Copy prompt</button>
          </div>
        </div>
      `;

      const media = card.querySelector(".comp-card__media");
      media.addEventListener("click", () => openModal(c.id));
      media.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openModal(c.id); }
      });
      card.querySelector(".js-open").addEventListener("click", () => openModal(c.id));
      const copyBtn = card.querySelector(".js-copy");
      copyBtn.addEventListener("click", () => copyText(c.prompt, copyBtn));

      frag.appendChild(card);
    });

    compGrid.appendChild(frag);
  }

  function openModal(id) {
    const c = data.compositions.find((x) => x.id === id);
    if (!c) return;
    state.activeId = id;

    $("modalKicker").textContent = `Composition #${String(c.id).padStart(2, "0")} · ${c.volume}`;
    $("modalTitle").textContent = `${c.name_en} — ${c.name_ja}`;
    $("modalVolume").textContent = `${c.volume} · ${c.volume_ja}`;
    $("modalJa").textContent = c.name_ja;
    $("modalEffect").textContent = c.effect_ja;
    $("modalGuide").textContent = c.guide_lines;
    $("modalPrompt").textContent = c.prompt;

    const img = $("modalSamsungImg");
    const placeholder = $("modalPlaceholder");
    if (c.image) {
      img.src = c.image;
      img.alt = `Samsung in composition #${c.id}: ${c.name_en}`;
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
  $("modalCopyBtn").addEventListener("click", (e) => {
    const c = data.compositions.find((x) => x.id === state.activeId);
    if (c) copyText(c.prompt, e.currentTarget);
  });

  dialog.addEventListener("click", (e) => { if (e.target === dialog) dialog.close(); });
  window.addEventListener("keydown", (e) => {
    if (!dialog.open) return;
    if (e.key === "ArrowLeft") stepModal(-1);
    else if (e.key === "ArrowRight") stepModal(1);
  });

  render();
})();
