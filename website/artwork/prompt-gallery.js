(() => {
  const poses = window.galleryPrompts.map(row => ({
    ...row,
    tags: row.en_label || row.en_prompt,
    category: row.category || row.framing,
    scene: row.setting || row.framing,
    image: 'images/' + row.slug + '.webp',
  }));

  const state = {
    query: "",
    category: "all",
    filtered: poses,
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
    try { localStorage.setItem("prompt-gallery-theme", theme); } catch {}
  };
  try {
    const saved = localStorage.getItem("prompt-gallery-theme");
    if (saved === "dark" || saved === "light") setTheme(saved);
  } catch {}
  themeBtn.addEventListener("click", () => {
    const cur = document.documentElement.getAttribute("data-theme");
    setTheme(cur === "dark" ? "light" : "dark");
  });

  // Build Category filters
  const categories = ["all", ...Array.from(new Set(poses.map((p) => p.category)))];
  categories.forEach((cat) => {
    const count = cat === "all" ? poses.length : poses.filter((p) => p.category === cat).length;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "filter-btn" + (cat === "all" ? " is-active" : "");
    btn.dataset.cat = cat;
    btn.textContent = cat === "all" ? `All (${count})` : `${cat} (${count})`;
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
    const label = btn.textContent;
    btn.disabled = true;
    try {
      await navigator.clipboard.writeText(text);
      btn.textContent = "Copied!";
    } catch {
      window.prompt("Copy this prompt manually", text);
    } finally {
      setTimeout(() => {
        btn.textContent = label;
        btn.disabled = false;
      }, 1200);
    }
  }

  function render() {
    const q = state.query;
    const filtered = poses.filter((p) => {
      if (state.category !== "all" && p.category !== state.category) return false;
      if (!q) return true;
      const hay = `#${Number(p.id)} #${p.id} ${p.slug} ${p.tags} ${p.jp_label} ${p.category} ${p.scene}`.toLowerCase();
      return hay.includes(q);
    });
    state.filtered = filtered;

    statusLine.textContent = `Showing ${filtered.length} of ${poses.length} prompts.`;

    poseGrid.innerHTML = "";
    const frag = document.createDocumentFragment();

    filtered.forEach((p) => {
      const card = document.createElement("article");
      card.className = "pose-card";

      card.innerHTML = `
        <div class="pose-card__media" role="button" tabindex="0" aria-label="Inspect pose #${p.id}: ${p.tags}">
          <div class="media-slot">
            <span class="slot-num">#${String(p.id).padStart(3, "0")}</span>
            <img src="${p.image}" loading="lazy" alt="${p.tags}">
          </div>
        </div>
        <div class="pose-card__body">
          <div class="pose-card__head">
            <h2 class="pose-card__tags">${p.tags}</h2>
          </div>
          <p class="pose-card__ja">${p.jp_label}</p>
          <p class="pose-card__scene">${p.scene}</p>
          <div class="pose-card__actions">
            <button type="button" class="card-btn js-open">Inspect</button>
            <button type="button" class="card-btn js-copy">Copy prompt</button>
          </div>
        </div>
      `;

      const media = card.querySelector(".pose-card__media");
      media.addEventListener("click", () => openModal(p.id));
      media.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          openModal(p.id);
        }
      });
      card.querySelector(".js-open").addEventListener("click", () => openModal(p.id));
      const copyBtn = card.querySelector(".js-copy");
      copyBtn.addEventListener("click", () => copyText(p.image_prompt, copyBtn));

      frag.appendChild(card);
    });

    poseGrid.appendChild(frag);
  }

  function openModal(id) {
    const p = poses.find((x) => x.id === id);
    if (!p) return;
    state.activeId = id;

    $("modalKicker").textContent = `Pose #${String(p.id).padStart(3, "0")}`;
    $("modalTitle").textContent = p.tags;
    $("modalCategory").textContent = p.category;
    $("modalJa").textContent = p.jp_label;
    $("modalScene").textContent = p.scene;
    $("modalPrompt").textContent = p.image_prompt;

    $("videoPrompt").textContent = p.video_prompt;
    $("modalImg").src = p.image;
    $("modalImg").alt = p.tags;
    dialog.querySelector(".modal__body").scrollTop = 0;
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
    const p = poses.find((x) => x.id === state.activeId);
    if (p) copyText(p.image_prompt, e.currentTarget);
  });

  $("copyVideo").addEventListener("click", (e) => {
    const pose = poses.find(p => p.id === state.activeId);
    copyText(pose.video_prompt, e.currentTarget);
  });

  dialog.addEventListener("click", (e) => {
    if (e.target === dialog) dialog.close();
  });
  window.addEventListener("keydown", (e) => {
    if (!dialog.open) return;
    if (e.key === "ArrowLeft") stepModal(-1);
    else if (e.key === "ArrowRight") stepModal(1);
  });

  render();
})();
