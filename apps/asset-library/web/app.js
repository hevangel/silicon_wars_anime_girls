/* Silicon Wars Asset Library — clean-room local web UI */

const state = {
  view: "all",          // 'all' | 'recent'
  source: "all",
  root: "all",
  character: "all",
  media: "all",
  q: "",
  partial: true,
  sort: "mtime_desc",
  offset: 0,
  limit: 80,
  total: 0,
  items: [],
  selectedIds: [],      // Ordered selection; up to 3 for overlay compare
  activeDetail: null,
  activeVariant: "original",
  backdrop: "checker",
  customBg: "#203040",
  pollTimer: null,
};

const SOURCE_LABELS = {
  all: "All",
  "gpt-image": "GPT Image",
  "pose-costume": "Pose-Costume",
  comfyui: "ComfyUI",
  sd: "SD / Forge",
  novelai: "NovelAI",
  "cel-editor": "Cel Editor",
  video: "Video",
  other: "Other",
};

const $ = (sel) => document.querySelector(sel);

function escapeHtml(s) {
  return String(s ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function highlight(text, query) {
  const safe = escapeHtml(text);
  const terms = (query || "")
    .trim()
    .split(/\s+/)
    .filter((t) => t.length >= 2)
    .map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  if (!terms.length) return safe;
  const re = new RegExp(`(${terms.join("|")})`, "gi");
  return safe.replace(re, "<mark>$1</mark>");
}

function fmtBytes(bytes) {
  if (!bytes) return "—";
  const u = ["B", "KB", "MB", "GB"];
  let i = 0;
  let v = bytes;
  while (v >= 1024 && i < u.length - 1) { v /= 1024; i++; }
  return `${v.toFixed(i === 0 ? 0 : 1)} ${u[i]}`;
}

function toast(msg, ms = 2400) {
  const el = $("#toast");
  el.textContent = msg;
  el.classList.remove("hidden");
  clearTimeout(toast._t);
  toast._t = setTimeout(() => el.classList.add("hidden"), ms);
}

async function api(url, opts) {
  const res = await fetch(url, opts);
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
  return data;
}

async function loadStats() {
  const s = await api("/api/stats");
  $("#total-badge").textContent = s.total.toLocaleString();
  $("#count-all").textContent = s.total.toLocaleString();
  $("#count-recent").textContent = s.recent_count.toLocaleString();

  // Source pills
  const bar = $("#source-bar");
  const keys = ["all", "gpt-image", "pose-costume", "comfyui", "sd", "novelai", "cel-editor", "video", "other"];
  bar.innerHTML = keys
    .filter((k) => k === "all" || (s.by_source[k] || 0) > 0)
    .map((k) => {
      const cnt = k === "all" ? s.total : s.by_source[k] || 0;
      const active = state.source === k ? "active" : "";
      return `<button class="source-pill ${active}" data-source="${k}">${SOURCE_LABELS[k] || k} <span class="cnt">${cnt.toLocaleString()}</span></button>`;
    })
    .join("");
  bar.querySelectorAll(".source-pill").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.view = "all";
      state.source = btn.dataset.source;
      syncViewHighlight();
      reloadAssets();
    });
  });

  // Folders
  const fl = $("#folder-list");
  fl.innerHTML = s.roots
    .map((r) => {
      const cnt = s.by_root[r.id] || 0;
      const active = state.view === "all" && state.root === r.id ? "active" : "";
      return `<button class="side-item ${active}" data-root="${r.id}"><span>${escapeHtml(r.label)}</span><span class="side-count">${cnt.toLocaleString()}</span></button>`;
    })
    .join("");
  fl.querySelectorAll(".side-item").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.view = "all";
      state.root = state.root === btn.dataset.root ? "all" : btn.dataset.root;
      state.character = "all";
      syncViewHighlight();
      reloadAssets();
    });
  });

  // Characters
  const cl = $("#char-list");
  cl.innerHTML = s.characters
    .map((c) => {
      const active = state.character === c.id ? "active" : "";
      return `<button class="side-item ${active}" data-char="${escapeHtml(c.id)}"><span>${escapeHtml(c.id)}</span><span class="side-count">${c.count}</span></button>`;
    })
    .join("");
  cl.querySelectorAll(".side-item").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.view = "all";
      state.character = state.character === btn.dataset.char ? "all" : btn.dataset.char;
      syncViewHighlight();
      reloadAssets();
    });
  });

  updateCutoutBox(s.cutout);
}

function syncViewHighlight() {
  $("#nav-all").classList.toggle("active", state.view === "all" && state.root === "all" && state.character === "all");
  $("#nav-recent").classList.toggle("active", state.view === "recent");
  document.querySelectorAll("#source-bar .source-pill").forEach((b) => {
    b.classList.toggle("active", b.dataset.source === state.source);
  });
  document.querySelectorAll("#folder-list .side-item").forEach((b) => {
    b.classList.toggle("active", state.view === "all" && b.dataset.root === state.root);
  });
  document.querySelectorAll("#char-list .side-item").forEach((b) => {
    b.classList.toggle("active", state.character === b.dataset.char);
  });
}

async function reloadAssets(append = false) {
  if (!append) {
    state.offset = 0;
    state.items = [];
  }
  let data;
  if (state.view === "recent") {
    data = await api("/api/recent");
    state.total = data.total;
    state.items = data.items;
    renderSuggestions([]);
  } else {
    const p = new URLSearchParams({
      q: state.q,
      source: state.source,
      root: state.root,
      character: state.character,
      media: state.media,
      partial: state.partial ? "1" : "0",
      sort: state.sort,
      limit: String(state.limit),
      offset: String(state.offset),
    });
    data = await api(`/api/assets?${p}`);
    state.total = data.total;
    state.items = append ? state.items.concat(data.items) : data.items;
    renderSuggestions(data.suggestions || []);
  }
  renderGrid();
}

function renderSuggestions(sugs) {
  const bar = $("#suggestions-bar");
  if (!sugs.length) {
    bar.classList.add("hidden");
    bar.innerHTML = "";
    return;
  }
  bar.classList.remove("hidden");
  bar.innerHTML =
    `<span style="color:var(--muted)">No exact matches. Try:</span>` +
    sugs
      .map(
        (s) =>
          `<button class="sug-chip" data-q="${escapeHtml(s.query)}">${escapeHtml(s.label)} (${s.count})</button>`
      )
      .join("");
  bar.querySelectorAll(".sug-chip").forEach((b) => {
    b.addEventListener("click", () => {
      state.q = b.dataset.q;
      $("#search-input").value = state.q;
      reloadAssets();
    });
  });
}

function renderGrid() {
  const grid = $("#asset-grid");
  const status = $("#grid-status");
  status.textContent =
    state.view === "recent"
      ? `Recently viewed: ${state.total} assets`
      : `Showing ${state.items.length.toLocaleString()} of ${state.total.toLocaleString()} assets`;

  grid.innerHTML = state.items
    .map((it) => {
      const sel = state.selectedIds.includes(it.id) ? "selected" : "";
      const badges = [];
      if (it.media_type === "video") badges.push(`<span class="mini-tag vid">VIDEO</span>`);
      if (it.source === "gpt-image") badges.push(`<span class="mini-tag gpt">GPT</span>`);
      if (it.has_cutout) badges.push(`<span class="mini-tag cut">PNG</span>`);
      if (it.character_id) badges.push(`<span class="mini-tag">${escapeHtml(it.character_id)}</span>`);
      return `
        <div class="card ${sel}" data-id="${it.id}" title="${escapeHtml(it.rel_path)}">
          <div class="card-thumb">
            <img src="/thumb/${it.id}" loading="lazy" alt="${escapeHtml(it.filename)}" />
          </div>
          <div class="card-badges">${badges.join("")}</div>
          <div class="card-name">${highlight(it.filename, state.q)}</div>
        </div>
      `;
    })
    .join("");

  grid.querySelectorAll(".card").forEach((card) => {
    card.addEventListener("click", (ev) => {
      const id = Number(card.dataset.id);
      if (ev.ctrlKey || ev.metaKey) {
        const idx = state.selectedIds.indexOf(id);
        if (idx >= 0) state.selectedIds.splice(idx, 1);
        else state.selectedIds.push(id);
      } else {
        state.selectedIds = [id];
      }
      grid.querySelectorAll(".card").forEach((c) => {
        c.classList.toggle("selected", state.selectedIds.includes(Number(c.dataset.id)));
      });
      renderInspector();
    });
  });

  const more = $("#load-more-btn");
  const hasMore = state.view !== "recent" && state.items.length < state.total;
  more.classList.toggle("hidden", !hasMore);
}

async function renderInspector() {
  const empty = $("#inspector-empty");
  const content = $("#inspector-content");
  if (!state.selectedIds.length) {
    empty.classList.remove("hidden");
    content.classList.add("hidden");
    return;
  }
  empty.classList.add("hidden");
  content.classList.remove("hidden");

  const clearBtn = $("#clear-sel-btn");
  clearBtn.classList.toggle("hidden", state.selectedIds.length < 2);

  const stage = $("#preview-stage");
  applyBackdrop(stage);

  const cutoutBtn = $("#cutout-btn");
  cutoutBtn.textContent =
    state.selectedIds.length >= 2
      ? `Cutout (${state.selectedIds.length})`
      : "Cutout";

  // Overlay compare mode for 2-3 selected images
  const ovControls = $("#overlay-controls");
  if (state.selectedIds.length >= 2) {
    const compareIds = state.selectedIds.slice(0, 3);
    ovControls.classList.remove("hidden");
    $("#overlay-label").textContent = `Overlay (${compareIds.length} selected)`;
    $("#variant-tabs").classList.add("hidden");
    $("#bw-clean-btn").classList.add("hidden");
    $("#copy-prompt-btn").classList.add("hidden");
    const op = Number($("#overlay-opacity").value) / 100;
    stage.innerHTML = compareIds
      .map(
        (id, i) =>
          `<img class="overlay-layer" src="/media/${id}" style="opacity:${i === 0 ? 1 : op}" alt="overlay ${i + 1}" />`
      )
      .join("");
    $("#meta-panel").innerHTML = `<div class="meta-row"><div class="meta-label">Selection</div><div class="meta-value">${state.selectedIds.length} assets selected. Click <b>Cutout (${state.selectedIds.length})</b> for batch background removal, or adjust slider to compare top ${compareIds.length}.</div></div>`;
    return;
  }

  ovControls.classList.add("hidden");
  const id = state.selectedIds[0];
  const d = await api(`/api/assets/${id}`);
  state.activeDetail = d;
  state.activeVariant = "original";

  // Record recent view
  api("/api/recent", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ asset_id: id }),
  }).catch(() => {});

  const vTabs = $("#variant-tabs");
  const hasVariants = Boolean(d.cutout_url || d.bw_clean_url);
  vTabs.classList.toggle("hidden", !hasVariants);
  $("#tab-cutout").classList.toggle("hidden", !d.cutout_url);
  $("#tab-bw").classList.toggle("hidden", !d.bw_clean_url);
  document.querySelectorAll("#variant-tabs .tab").forEach((t) => t.classList.toggle("active", t.dataset.variant === "original"));

  showVariant("original");

  $("#bw-clean-btn").classList.toggle("hidden", !(d.media_type === "image" && d.is_grayscale));
  $("#copy-prompt-btn").classList.toggle("hidden", !d.prompt);

  const dims = d.width && d.height ? `${d.width} × ${d.height}` : "—";
  $("#meta-panel").innerHTML = `
    <div class="meta-row">
      <div class="meta-label">Filename (click to copy)</div>
      <div id="copy-filename" class="meta-value copyable">${highlight(d.filename, state.q)}</div>
    </div>
    <div class="kv-grid">
      <div class="meta-row"><div class="meta-label">Source</div><div class="meta-value">${escapeHtml(SOURCE_LABELS[d.source] || d.source)}</div></div>
      <div class="meta-row"><div class="meta-label">Dimensions</div><div class="meta-value">${dims}</div></div>
      <div class="meta-row"><div class="meta-label">Size</div><div class="meta-value">${fmtBytes(d.file_size)}</div></div>
      <div class="meta-row"><div class="meta-label">Character</div><div class="meta-value">${escapeHtml(d.character_id || "—")}</div></div>
    </div>
    <div class="meta-row">
      <div class="meta-label">Path</div>
      <div class="meta-value">${highlight(d.rel_path, state.q)}</div>
    </div>
    ${d.model ? `<div class="meta-row"><div class="meta-label">Model</div><div class="meta-value">${highlight(d.model, state.q)}</div></div>` : ""}
    ${d.loras ? `<div class="meta-row"><div class="meta-label">LoRAs</div><div class="meta-value">${highlight(d.loras, state.q)}</div></div>` : ""}
    ${d.tags ? `<div class="meta-row"><div class="meta-label">Tags</div><div class="meta-value">${highlight(d.tags, state.q)}</div></div>` : ""}
    ${d.prompt ? `<div class="meta-row"><div class="meta-label">Prompt</div><div class="meta-value">${highlight(d.prompt, state.q)}</div></div>` : ""}
    ${d.negative_prompt ? `<div class="meta-row"><div class="meta-label">Negative Prompt</div><div class="meta-value">${escapeHtml(d.negative_prompt)}</div></div>` : ""}
    ${d.seed ? `<div class="meta-row"><div class="meta-label">Seed</div><div class="meta-value">${escapeHtml(d.seed)}</div></div>` : ""}
  `;
  $("#copy-filename").addEventListener("click", () => {
    navigator.clipboard.writeText(d.filename);
    toast(`Copied: ${d.filename}`);
  });
}

function showVariant(variant) {
  const d = state.activeDetail;
  if (!d) return;
  state.activeVariant = variant;
  const stage = $("#preview-stage");
  if (d.media_type === "video") {
    stage.innerHTML = `<video src="/media/${d.id}" controls playsinline></video>`;
    return;
  }
  let url = `/media/${d.id}`;
  if (variant === "cutout" && d.cutout_url) url = d.cutout_url + `?t=${Date.now()}`;
  if (variant === "bw_clean" && d.bw_clean_url) url = d.bw_clean_url + `?t=${Date.now()}`;
  stage.innerHTML = `<img src="${url}" alt="${escapeHtml(d.filename)}" />`;
}

function applyBackdrop(el) {
  el.classList.remove("bg-checker", "bg-white", "bg-black");
  el.style.backgroundColor = "";
  if (state.backdrop === "checker") el.classList.add("bg-checker");
  else if (state.backdrop === "white") el.classList.add("bg-white");
  else if (state.backdrop === "black") el.classList.add("bg-black");
  else el.style.backgroundColor = state.customBg;
}

function updateCutoutBox(st) {
  const box = $("#cutout-progress");
  const total = st.pending + st.running_count + st.paused + st.done + st.skipped + st.error;
  if (!total) {
    box.classList.add("hidden");
    return;
  }
  box.classList.remove("hidden");
  const finished = st.done + st.skipped + st.error;
  const pct = total ? Math.round((finished / total) * 100) : 0;
  $("#job-bar").style.width = `${pct}%`;
  $("#job-title").textContent = `Batch Cutout (${st.engine})`;
  $("#job-eta").textContent = st.running && st.eta_sec ? `~${st.eta_sec}s left` : st.paused ? "Paused" : "Done";
  $("#job-stats").textContent = `${finished}/${total} done (${st.skipped} skipped, ${st.error} err)`;
  $("#job-pause-btn").classList.toggle("hidden", !st.running);
  $("#job-resume-btn").classList.toggle("hidden", !(st.paused > 0 && !st.running));

  if (st.running && !state.pollTimer) {
    state.pollTimer = setInterval(pollCutoutStatus, 1000);
  } else if (!st.running && state.pollTimer) {
    clearInterval(state.pollTimer);
    state.pollTimer = null;
    if (state.selectedIds.length === 1) renderInspector();
  }
}

async function pollCutoutStatus() {
  const st = await api("/api/cutout/status");
  updateCutoutBox(st);
}

async function checkPendingFiles() {
  try {
    const res = await api("/api/scan/check");
    const badge = $("#new-count-badge");
    if (res.total_pending > 0) {
      badge.textContent = String(res.total_pending);
      badge.classList.remove("hidden");
    } else {
      badge.classList.add("hidden");
    }
  } catch {}
}

function wireEvents() {
  let searchTimer;
  $("#search-input").addEventListener("input", (e) => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      state.q = e.target.value;
      state.view = "all";
      syncViewHighlight();
      reloadAssets();
    }, 180);
  });

  $("#gear-btn").addEventListener("click", () => {
    $("#search-popover").classList.toggle("hidden");
  });
  document.addEventListener("click", (e) => {
    if (!e.target.closest(".search-wrap")) $("#search-popover").classList.add("hidden");
  });

  $("#partial-toggle").addEventListener("change", (e) => {
    state.partial = e.target.checked;
    reloadAssets();
  });
  $("#sort-select").addEventListener("change", (e) => {
    state.sort = e.target.value;
    reloadAssets();
  });
  $("#media-filter").addEventListener("change", (e) => {
    state.media = e.target.value;
    reloadAssets();
  });

  $("#nav-all").addEventListener("click", () => {
    state.view = "all"; state.root = "all"; state.character = "all";
    syncViewHighlight();
    reloadAssets();
  });
  $("#nav-recent").addEventListener("click", () => {
    state.view = "recent";
    syncViewHighlight();
    reloadAssets();
  });

  $("#load-more-btn").addEventListener("click", () => {
    state.offset += state.limit;
    reloadAssets(true);
  });

  $("#refresh-btn").addEventListener("click", async () => {
    toast("Scanning folders…");
    try {
      const res = await api("/api/scan", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
      toast(`Scanned in ${res.elapsed_sec}s: +${res.inserted} / ~${res.updated} / -${res.removed}`);
      $("#new-count-badge").classList.add("hidden");
      await loadStats();
      await reloadAssets();
    } catch (err) {
      toast(`Scan failed: ${err.message}`);
    }
  });

  // Backdrop swatches
  document.querySelectorAll(".swatch").forEach((sw) => {
    sw.addEventListener("click", () => {
      state.backdrop = sw.dataset.bg;
      document.querySelectorAll(".swatch").forEach((s) => s.classList.remove("active"));
      sw.classList.add("active");
      applyBackdrop($("#preview-stage"));
      applyBackdrop($("#lb-stage"));
    });
  });
  $("#custom-bg-color").addEventListener("input", (e) => {
    state.backdrop = "custom";
    state.customBg = e.target.value;
    document.querySelectorAll(".swatch").forEach((s) => s.classList.remove("active"));
    applyBackdrop($("#preview-stage"));
    applyBackdrop($("#lb-stage"));
  });

  // Variant tabs
  document.querySelectorAll("#variant-tabs .tab").forEach((t) => {
    t.addEventListener("click", () => {
      document.querySelectorAll("#variant-tabs .tab").forEach((x) => x.classList.remove("active"));
      t.classList.add("active");
      showVariant(t.dataset.variant);
    });
  });

  // Overlay opacity
  $("#overlay-opacity").addEventListener("input", (e) => {
    const op = Number(e.target.value) / 100;
    const layers = $("#preview-stage").querySelectorAll("img.overlay-layer");
    layers.forEach((img, i) => { if (i > 0) img.style.opacity = String(op); });
  });

  // Actions
  $("#clear-sel-btn").addEventListener("click", () => {
    state.selectedIds = [];
    renderGrid();
    renderInspector();
  });

  $("#copy-prompt-btn").addEventListener("click", () => {
    if (state.activeDetail?.prompt) {
      navigator.clipboard.writeText(state.activeDetail.prompt);
      toast("Prompt copied");
    }
  });

  $("#cutout-btn").addEventListener("click", async () => {
    if (!state.selectedIds.length) return;
    const res = await api("/api/cutout/enqueue", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ asset_ids: state.selectedIds }),
    });
    toast(`Queued ${res.queued} (${res.skipped} cached) · ${res.engine}`);
    pollCutoutStatus();
  });

  $("#job-pause-btn").addEventListener("click", async () => {
    const st = await api("/api/cutout/pause", { method: "POST" });
    updateCutoutBox(st);
  });
  $("#job-resume-btn").addEventListener("click", async () => {
    const st = await api("/api/cutout/resume", { method: "POST" });
    updateCutoutBox(st);
  });
  $("#job-export-btn").addEventListener("click", async () => {
    const dest = prompt("Export cutout PNGs to folder path:", "tmp/cutout_export");
    if (!dest) return;
    const res = await api("/api/cutout/export", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ destination: dest, asset_ids: state.selectedIds.length ? state.selectedIds : undefined }),
    });
    toast(`Exported ${res.copied} PNG(s) → ${res.destination}`);
  });

  $("#bw-clean-btn").addEventListener("click", async () => {
    if (!state.activeDetail) return;
    toast("Running B&W manga cleanup…");
    try {
      const res = await api("/api/bw-clean", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ asset_id: state.activeDetail.id }),
      });
      toast(`Cleaned! (${res.dark_pixels_cleaned.toLocaleString()} dark, ${res.mid_pixels_smoothed.toLocaleString()} gray px)`);
      renderInspector();
    } catch (err) {
      toast(`Cleanup failed: ${err.message}`);
    }
  });

  // Lightbox
  $("#preview-stage").addEventListener("click", (ev) => {
    if (ev.target.tagName === "VIDEO" || !state.activeDetail) return;
    const d = state.activeDetail;
    const url =
      state.activeVariant === "cutout" && d.cutout_url
        ? d.cutout_url
        : state.activeVariant === "bw_clean" && d.bw_clean_url
        ? d.bw_clean_url
        : `/media/${d.id}`;
    const lbStage = $("#lb-stage");
    applyBackdrop(lbStage);
    lbStage.innerHTML = `<img src="${url}" alt="${escapeHtml(d.filename)}" />`;
    $("#lb-caption").textContent = `${d.rel_path} · ${d.width || "?"}×${d.height || "?"}`;
    $("#lightbox").classList.remove("hidden");
  });
  $("#lb-close").addEventListener("click", () => $("#lightbox").classList.add("hidden"));
  $("#lightbox").addEventListener("click", (e) => {
    if (e.target.id === "lightbox") $("#lightbox").classList.add("hidden");
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") $("#lightbox").classList.add("hidden");
  });
}

(async function init() {
  wireEvents();
  await loadStats();
  await reloadAssets();
  checkPendingFiles();
})();
