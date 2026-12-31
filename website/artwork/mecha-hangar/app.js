(async () => {
  const res = await fetch("units.json", { cache: "no-cache" });
  const data = await res.json();
  const units = data.units;

  const grid = document.getElementById("hangar-grid");
  const searchInput = document.getElementById("unit-search");
  const factionBox = document.getElementById("faction-filters");
  const costBox = document.getElementById("cost-filters");
  const resultCount = document.getElementById("result-count");
  const tabs = [...document.querySelectorAll(".tab")];

  document.getElementById("stat-units").textContent = units.length;
  document.getElementById("stat-mecha").textContent = data.counts.mecha;
  document.getElementById("stat-msgirl").textContent = data.counts.msgirl;
  document.getElementById("stat-hero").textContent = data.counts.hero;

  let mode = "dossier";
  let faction = "all";
  let cost = "all";
  let query = "";
  let filtered = units;

  // Build faction chips dynamically
  const factions = ["all", ...new Set(units.map((u) => u.faction))];
  factions.forEach((f) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "chip" + (f === "all" ? " is-active" : "");
    btn.dataset.faction = f;
    btn.textContent = f === "all" ? "FACTION: ALL" : f.toUpperCase();
    btn.addEventListener("click", () => {
      faction = f;
      factionBox.querySelectorAll(".chip").forEach((b) => b.classList.toggle("is-active", b === btn));
      render();
    });
    factionBox.append(btn);
  });

  costBox.querySelectorAll(".chip").forEach((btn) => {
    btn.addEventListener("click", () => {
      cost = btn.dataset.cost;
      costBox.querySelectorAll(".chip").forEach((b) => b.classList.toggle("is-active", b === btn));
      render();
    });
  });

  tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      mode = tab.dataset.mode;
      tabs.forEach((t) => {
        const active = t === tab;
        t.classList.toggle("is-active", active);
        t.setAttribute("aria-selected", String(active));
      });
      grid.className = `hangar-grid mode-${mode}`;
      render();
    });
  });

  searchInput.addEventListener("input", () => {
    query = searchInput.value.trim().toLowerCase();
    render();
  });

  // Lightbox
  const dialog = document.getElementById("lightbox");
  const lbCode = document.getElementById("lb-code");
  const lbTitle = document.getElementById("lb-title");
  const lbSub = document.getElementById("lb-sub");
  const lbImg = document.getElementById("lb-img");
  const lbRaw = document.getElementById("lb-raw");
  const lbProfile = document.getElementById("lb-profile");
  const lbPromptText = document.getElementById("lb-prompt-text");
  const lbCopy = document.getElementById("lb-copy");
  const lbSwitches = [...document.querySelectorAll("#lb-switches button")];
  let lbUnitIdx = 0;
  let lbSlot = "mecha";

  async function copyText(text, btn) {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      const prev = btn.textContent;
      btn.textContent = "COPIED!";
      setTimeout(() => { btn.textContent = prev; }, 1400);
    } catch {}
  }

  lbCopy.addEventListener("click", (e) => {
    e.preventDefault();
    e.stopPropagation();
    copyText(lbPromptText.textContent, lbCopy);
  });

  const SLOT_LABELS = {
    mecha: "MECHA PRODUCTION SHEET",
    msgirl: "MS GIRL TURNAROUND SHEET",
    hero: "MS GIRL HERO CARD",
  };

  function showLightbox(unitIdx, slot) {
    lbUnitIdx = unitIdx;
    const u = filtered[lbUnitIdx];
    if (!u) return;
    lbSlot = u.images[slot] ? slot : (u.images.mecha ? "mecha" : (u.images.msgirl ? "msgirl" : "hero"));
    lbCode.textContent = u.code;
    lbTitle.textContent = `${u.name} — ${u.title}`;
    lbSub.textContent = `${u.unit_class} · COST ${u.cost} · ${SLOT_LABELS[lbSlot]}`;
    lbImg.src = u.images[lbSlot];
    lbImg.alt = `${u.code} ${u.name} — ${SLOT_LABELS[lbSlot]}`;
    lbRaw.href = u.images[lbSlot];
    lbProfile.href = `../../#character/${u.slug}`;
    lbPromptText.textContent = u.prompts?.[lbSlot] ?? "";
    lbSwitches.forEach((b) => {
      const s = b.dataset.slot;
      b.disabled = !u.images[s];
      b.classList.toggle("is-active", s === lbSlot);
    });
    if (!dialog.open) dialog.showModal();
  }

  lbSwitches.forEach((b) => {
    b.addEventListener("click", () => {
      if (!b.disabled) showLightbox(lbUnitIdx, b.dataset.slot);
    });
  });
  document.getElementById("lb-close").addEventListener("click", () => dialog.close());
  document.getElementById("lb-prev").addEventListener("click", () => {
    showLightbox((lbUnitIdx - 1 + filtered.length) % filtered.length, lbSlot);
  });
  document.getElementById("lb-next").addEventListener("click", () => {
    showLightbox((lbUnitIdx + 1) % filtered.length, lbSlot);
  });
  dialog.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      showLightbox((lbUnitIdx - 1 + filtered.length) % filtered.length, lbSlot);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      showLightbox((lbUnitIdx + 1) % filtered.length, lbSlot);
    }
  });
  dialog.addEventListener("click", (e) => {
    if (e.target === dialog) dialog.close();
  });

  function makeSlot(u, unitIdx, slotKey, label) {
    const wrap = document.createElement("div");
    wrap.className = "slot";
    const bar = document.createElement("div");
    bar.className = "slot-bar";
    bar.innerHTML = `<span>${label}</span><span>${u.images[slotKey] ? "READY" : "PENDING"}</span>`;
    wrap.append(bar);
    if (u.images[slotKey]) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "slot-btn";
      const img = document.createElement("img");
      img.src = u.images[slotKey];
      img.loading = "lazy";
      img.decoding = "async";
      img.alt = `${u.code} ${u.name} — ${label}`;
      btn.append(img);
      btn.addEventListener("click", () => showLightbox(unitIdx, slotKey));
      wrap.append(btn);
    } else {
      const miss = document.createElement("div");
      miss.className = "slot-missing";
      miss.textContent = `[ ${label} PENDING ]`;
      wrap.append(miss);
    }
    return wrap;
  }

  function render() {
    filtered = units.filter((u) => {
      if (faction !== "all" && u.faction !== faction) return false;
      if (cost !== "all" && String(u.cost) !== cost) return false;
      if (mode !== "dossier" && !u.images[mode]) return false;
      if (query) {
        const hay = `${u.code} ${u.name} ${u.title} ${u.faction} ${u.unit_class}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });

    const label = mode === "dossier" ? "UNITS" : (mode === "mecha" ? "MECHA SHEETS" : (mode === "msgirl" ? "MS GIRL SHEETS" : "HERO CARDS"));
    resultCount.textContent = `${filtered.length} ${label} ONLINE`;

    const frag = document.createDocumentFragment();
    filtered.forEach((u, idx) => {
      const bay = document.createElement("article");
      bay.className = "unit-bay" + (mode !== "dossier" ? " single-card" : "");
      bay.id = `unit-${u.code.toLowerCase()}`;

      const head = document.createElement("header");
      head.className = "bay-head";
      head.innerHTML = `
        <div class="bay-ident">
          <span class="unit-code">${u.code}</span>
          <div class="bay-titles">
            <h2>${u.name} — ${u.title}</h2>
            <p>${u.unit_class}</p>
          </div>
        </div>
        <div class="bay-badges">
          <span class="cost-tag cost-${u.cost}">COST ${u.cost}</span>
          <span class="faction-tag">${u.faction}</span>
          <a class="pilot-link" href="../../#character/${u.slug}">PILOT ↗</a>
        </div>`;
      bay.append(head);

      if (mode === "dossier") {
        const body = document.createElement("div");
        body.className = "dossier-body";
        body.append(
          makeSlot(u, idx, "hero", "MS GIRL HERO CARD"),
          makeSlot(u, idx, "mecha", "MECHA PRODUCTION SHEET"),
          makeSlot(u, idx, "msgirl", "MS GIRL TURNAROUND"),
        );
        bay.append(body);
      } else {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "slot-btn";
        const img = document.createElement("img");
        img.src = u.images[mode];
        img.loading = "lazy";
        img.decoding = "async";
        img.alt = `${u.code} ${u.name} — ${SLOT_LABELS[mode]}`;
        btn.append(img);
        btn.addEventListener("click", () => showLightbox(idx, mode));
        bay.append(btn);
      }

      if (u.prompts) {
        const details = document.createElement("details");
        details.className = "bay-prompts";
        const defaultSlot = mode !== "dossier" ? mode : (u.images.mecha ? "mecha" : "msgirl");
        details.innerHTML = `<summary>GENERATION PROMPTS (${u.code} · MECHA / MS GIRL / HERO)</summary>`;
        const tabRow = document.createElement("div");
        tabRow.className = "prompt-tabs";
        const bodyPre = document.createElement("p");
        bodyPre.className = "prompt-body";
        bodyPre.textContent = u.prompts[defaultSlot] ?? "";
        const slotBtns = [
          ["mecha", "MECHA SHEET"],
          ["msgirl", "MS GIRL SHEET"],
          ["hero", "HERO CARD"],
        ].map(([key, txt]) => {
          const b = document.createElement("button");
          b.type = "button";
          b.className = "prompt-tab" + (key === defaultSlot ? " is-active" : "");
          b.textContent = txt;
          b.addEventListener("click", () => {
            slotBtns.forEach((x) => x.classList.toggle("is-active", x === b));
            bodyPre.textContent = u.prompts[key] ?? "";
          });
          return b;
        });
        const copyBtn = document.createElement("button");
        copyBtn.type = "button";
        copyBtn.className = "copy-chip";
        copyBtn.textContent = "COPY PROMPT";
        copyBtn.addEventListener("click", () => copyText(bodyPre.textContent, copyBtn));
        tabRow.append(...slotBtns, copyBtn);
        details.append(tabRow, bodyPre);
        bay.append(details);
      }

      frag.append(bay);
    });
    grid.replaceChildren(frag);
  }

  render();
})();
