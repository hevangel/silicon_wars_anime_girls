// Interactive labs for "How it's made · Silicon Wars: Turbo Edition"

const FIGHTERS = {
  amd: {
    name: "AMD",
    color: "#ff2a3c",
    altName: "Red \u2192 Green",
    altColor: "#38d640",
    preservedNote: "Preserves warm skin tones (#FBD0AE, #F0BE99) & charcoal tactical gear.",
    sheets: {
      idle: "../sprites/amd/core/amd_arcade_idle_sheet.png",
      walk: "../sprites/amd/core/amd_arcade_walk_sheet.png",
      hp: "../sprites/amd/attacks/amd_arcade_heavy_punch_sheet.png",
      hk: "../sprites/amd/attacks/amd_arcade_heavy_kick_sheet.png",
      sweep: "../sprites/amd/attacks/amd_arcade_low_sweep_sheet.png",
      sp1: "../sprites/amd/attacks/amd_arcade_chiplet_toss_sheet.png",
      sp2: "../sprites/amd/attacks/amd_arcade_clock_boost_upper_sheet.png",
      super: "../sprites/amd/attacks/amd_arcade_threadripper_flurry_sheet.png",
      victory: "../sprites/amd/extended/amd_arcade_victory_sheet.png",
      block: "../sprites/amd/extended/amd_arcade_block_sheet.png",
      hitstun: "../sprites/amd/extended/amd_arcade_hitstun_sheet.png",
      proj: "../sprites/amd/attacks/amd_arcade_chiplet_projectile_sheet.png"
    },
    clut: [
      ["#D03337", "#38D640"], ["#BF3136", "#2BC235"], ["#C84945", "#5CE05E"],
      ["#A32129", "#1E9C2A"], ["#851B24", "#177B24"], ["#843230", "#2A7A34"],
      ["#6E181F", "#115C1D"], ["#431517", "#0E3B16"]
    ]
  },
  nvidia: {
    name: "NVIDIA",
    color: "#76ff33",
    altName: "Green \u2192 Red",
    altColor: "#ff2e3b",
    preservedNote: "Preserves skin tones (#F7CAAA, #D38D75) & black leather trench coat.",
    sheets: {
      idle: "../sprites/nvidia/core/nvidia_arcade_idle_sheet.png",
      walk: "../sprites/nvidia/core/nvidia_arcade_walk_sheet.png",
      hp: "../sprites/nvidia/attacks/nvidia_arcade_heavy_punch_sheet.png",
      hk: "../sprites/nvidia/attacks/nvidia_arcade_heavy_kick_sheet.png",
      sweep: "../sprites/nvidia/attacks/nvidia_arcade_low_sweep_sheet.png",
      sp1: "../sprites/nvidia/attacks/nvidia_arcade_ray_trace_shot_sheet.png",
      sp2: "../sprites/nvidia/attacks/nvidia_arcade_dlss_upper_sheet.png",
      super: "../sprites/nvidia/attacks/nvidia_arcade_blackwell_overdrive_sheet.png",
      victory: "../sprites/nvidia/extended/nvidia_arcade_victory_sheet.png",
      block: "../sprites/nvidia/extended/nvidia_arcade_block_sheet.png",
      hitstun: "../sprites/nvidia/extended/nvidia_arcade_hitstun_sheet.png",
      proj: "../sprites/nvidia/attacks/nvidia_arcade_ray_projectile_sheet.png"
    },
    clut: [
      ["#76FF33", "#FF2E3B"], ["#B5FF7A", "#FF8B7A"], ["#BEDA8A", "#ED9688"],
      ["#8EC75F", "#D93842"], ["#4E7B3E", "#8F222A"], ["#243623", "#451418"],
      ["#4B5947", "#66363A"], ["#A0A26D", "#BF625C"]
    ]
  },
  tsmc: {
    name: "TSMC",
    color: "#d89c46",
    altName: "White \u2192 Black/Grey",
    altColor: "#94a3b8",
    preservedNote: "Preserves skin tones, crimson ribbon (#A81E2C) & golden EUV wafer (#D89C46).",
    sheets: {
      idle: "../sprites/tsmc/core/tsmc_arcade_idle_sheet.png",
      walk: "../sprites/tsmc/core/tsmc_arcade_walk_sheet.png",
      hp: "../sprites/tsmc/attacks/tsmc_arcade_heavy_punch_sheet.png",
      hk: "../sprites/tsmc/attacks/tsmc_arcade_heavy_kick_sheet.png",
      sweep: "../sprites/tsmc/attacks/tsmc_arcade_low_sweep_sheet.png",
      sp1: "../sprites/tsmc/attacks/tsmc_arcade_wafer_disc_sheet.png",
      sp2: "../sprites/tsmc/attacks/tsmc_arcade_euv_spire_sheet.png",
      super: "../sprites/tsmc/attacks/tsmc_arcade_queenmaker_decree_sheet.png",
      victory: "../sprites/tsmc/extended/tsmc_arcade_victory_sheet.png",
      block: "../sprites/tsmc/extended/tsmc_arcade_block_sheet.png",
      hitstun: "../sprites/tsmc/extended/tsmc_arcade_hitstun_sheet.png",
      proj: "../sprites/tsmc/attacks/tsmc_arcade_wafer_projectile_sheet.png"
    },
    clut: [
      ["#FBF5F5", "#7B808F"], ["#F5EFEF", "#6C707E"], ["#F3F0F0", "#646876"],
      ["#F3E8E8", "#575B68"], ["#EFE7E6", "#4E525E"], ["#F1E4E3", "#474B57"],
      ["#EDE2E2", "#40434F"], ["#EADCDE", "#393C47"], ["#D7C7CC", "#323540"],
      ["#CBC0C5", "#2B2E38"], ["#C7B5BB", "#262831"], ["#BCACB4", "#21232B"],
      ["#AE9BA4", "#1B1D24"], ["#D2B7B9", "#363944"], ["#A47E83", "#494C59"]
    ]
  },
  intel: {
    name: "INTEL",
    color: "#00a8ff",
    altName: "Blue \u2192 Yellow",
    altColor: "#facc15",
    preservedNote: "Preserves skin tones (#EBD0B6) & crisp white bodice/gloves (#F5F8F8).",
    sheets: {
      idle: "../sprites/intel/core/intel_arcade_idle_sheet.png",
      walk: "../sprites/intel/core/intel_arcade_walk_sheet.png",
      hp: "../sprites/intel/attacks/intel_arcade_heavy_punch_sheet.png",
      hk: "../sprites/intel/attacks/intel_arcade_heavy_kick_sheet.png",
      sweep: "../sprites/intel/attacks/intel_arcade_low_sweep_sheet.png",
      sp1: "../sprites/intel/attacks/intel_arcade_silicon_orb_sheet.png",
      sp2: "../sprites/intel/attacks/intel_arcade_turbo_spire_sheet.png",
      super: "../sprites/intel/attacks/intel_arcade_empress_decree_sheet.png",
      victory: "../sprites/intel/extended/intel_arcade_victory_sheet.png",
      block: "../sprites/intel/extended/intel_arcade_block_sheet.png",
      hitstun: "../sprites/intel/extended/intel_arcade_hitstun_sheet.png",
      proj: "../sprites/intel/attacks/intel_arcade_silicon_projectile_sheet.png"
    },
    clut: [
      ["#44CEFF", "#FFF257"], ["#3055AA", "#E6B217"], ["#304484", "#C48E10"],
      ["#2B356A", "#996B0B"], ["#212C5E", "#734D08"], ["#6584AF", "#DBB948"],
      ["#576994", "#B59536"], ["#434F79", "#8A6F26"], ["#4E516E", "#7A6A3A"],
      ["#414361", "#615430"], ["#BCD7E9", "#FAF0B8"], ["#8B9DBA", "#D1BF7A"],
      ["#15162E", "#33260C"]
    ]
  }
};

const ANIM_LABELS = [
  ["idle", "Idle"],
  ["walk", "Walk"],
  ["hp", "Heavy Punch"],
  ["hk", "Heavy Kick"],
  ["sp1", "Projectile"],
  ["sp2", "Anti-Air"],
  ["super", "Super Art"],
  ["victory", "Victory"]
];

const imageCache = new Map();
function loadImg(url) {
  if (imageCache.has(url)) return imageCache.get(url);
  const p = new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });
  imageCache.set(url, p);
  return p;
}

function hexToRgb(h) {
  return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
}

function remapSheetCanvas(img, clutPairs, { enabledSet = null, xray = false, highlightSrcHex = null, pulse = 0 } = {}) {
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;
  const off = document.createElement("canvas");
  off.width = w;
  off.height = h;
  const octx = off.getContext("2d", { willReadFrequently: true });
  octx.imageSmoothingEnabled = false;
  octx.drawImage(img, 0, 0);

  const imgData = octx.getImageData(0, 0, w, h);
  const px = imgData.data;
  const lut = new Map();
  let hiKey = -1;
  if (highlightSrcHex) {
    const [hr, hg, hb] = hexToRgb(highlightSrcHex);
    hiKey = (hr << 16) | (hg << 8) | hb;
  }

  for (const [src, dst] of clutPairs) {
    if (enabledSet && !enabledSet.has(src)) continue;
    const [r, g, b] = hexToRgb(src);
    lut.set((r << 16) | (g << 8) | b, hexToRgb(dst));
  }

  for (let i = 0; i < px.length; i += 4) {
    if (px[i + 3] === 0) continue;
    const key = (px[i] << 16) | (px[i + 1] << 8) | px[i + 2];
    if (hiKey !== -1 && key === hiKey) {
      px[i] = pulse > 0.5 ? 255 : 90;
      px[i + 1] = pulse > 0.5 ? 255 : 232;
      px[i + 2] = pulse > 0.5 ? 80 : 255;
      continue;
    }
    const mapped = lut.get(key);
    if (mapped) {
      if (xray) {
        px[i] = 90; px[i + 1] = 232; px[i + 2] = 255;
      } else {
        px[i] = mapped[0]; px[i + 1] = mapped[1]; px[i + 2] = mapped[2];
      }
    } else if (xray) {
      // Dim untouched pixels so remapped region pops cleanly
      px[i] = Math.round(px[i] * 0.35);
      px[i + 1] = Math.round(px[i + 1] * 0.35);
      px[i + 2] = Math.round(px[i + 2] * 0.35);
    }
  }
  octx.putImageData(imgData, 0, 0);
  return off;
}

// =========================================================
// SECTION 1: FOUR-FRAME SPRITE SHEET LAB
// =========================================================
const sprState = {
  fighter: "amd",
  anim: "hp",
  frame: 0,
  playing: true,
  fps: 8,
  flip: false,
  guides: true,
  img: null,
  acc: 0
};

const stripCanvas = document.getElementById("stripCanvas");
const stripCtx = stripCanvas.getContext("2d");
const previewCanvas = document.getElementById("previewCanvas");
const previewCtx = previewCanvas.getContext("2d");

async function refreshSpriteLab() {
  sprState.img = await loadImg(FIGHTERS[sprState.fighter].sheets[sprState.anim]);
}

function buildSpriteLabUI() {
  const fRow = document.getElementById("spriteFighterPick");
  for (const [fid, f] of Object.entries(FIGHTERS)) {
    const b = document.createElement("button");
    b.textContent = f.name;
    b.setAttribute("aria-pressed", String(fid === sprState.fighter));
    b.addEventListener("click", () => {
      sprState.fighter = fid;
      fRow.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", String(x === b)));
      refreshSpriteLab();
    });
    fRow.appendChild(b);
  }

  const aRow = document.getElementById("spriteAnimPick");
  for (const [slug, label] of ANIM_LABELS) {
    const b = document.createElement("button");
    b.textContent = label;
    b.setAttribute("aria-pressed", String(slug === sprState.anim));
    b.addEventListener("click", () => {
      sprState.anim = slug;
      sprState.frame = 0;
      aRow.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", String(x === b)));
      refreshSpriteLab();
    });
    aRow.appendChild(b);
  }

  stripCanvas.addEventListener("click", (e) => {
    const r = stripCanvas.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * stripCanvas.width;
    sprState.frame = Math.max(0, Math.min(3, Math.floor(x / 128)));
    sprState.playing = false;
    document.getElementById("sprPlay").textContent = "Play";
    document.getElementById("sprPlay").setAttribute("aria-pressed", "false");
  });

  document.getElementById("sprPlay").addEventListener("click", (e) => {
    sprState.playing = !sprState.playing;
    e.currentTarget.textContent = sprState.playing ? "Pause" : "Play";
    e.currentTarget.setAttribute("aria-pressed", String(sprState.playing));
  });
  document.getElementById("sprPrev").addEventListener("click", () => {
    sprState.frame = (sprState.frame + 3) % 4;
    sprState.playing = false;
    document.getElementById("sprPlay").textContent = "Play";
    document.getElementById("sprPlay").setAttribute("aria-pressed", "false");
  });
  document.getElementById("sprNext").addEventListener("click", () => {
    sprState.frame = (sprState.frame + 1) % 4;
    sprState.playing = false;
    document.getElementById("sprPlay").textContent = "Play";
    document.getElementById("sprPlay").setAttribute("aria-pressed", "false");
  });
  document.getElementById("sprFlip").addEventListener("click", (e) => {
    sprState.flip = !sprState.flip;
    e.currentTarget.setAttribute("aria-pressed", String(sprState.flip));
  });
  document.getElementById("sprGuides").addEventListener("click", (e) => {
    sprState.guides = !sprState.guides;
    e.currentTarget.setAttribute("aria-pressed", String(sprState.guides));
  });
  const fpsSlider = document.getElementById("sprFps");
  const fpsOut = document.getElementById("sprFpsOut");
  fpsSlider.addEventListener("input", () => {
    sprState.fps = Number(fpsSlider.value);
    fpsOut.textContent = `${sprState.fps} fps`;
  });
}

function drawSpriteLab(dt) {
  if (sprState.playing) {
    sprState.acc += dt;
    const step = 1 / sprState.fps;
    if (sprState.acc >= step) {
      sprState.acc %= step;
      sprState.frame = (sprState.frame + 1) % 4;
    }
  }

  // Left: full 512x160 strip (padded top for figcaption, bottom for frame labels)
  const w = stripCanvas.width, h = stripCanvas.height;
  const topPad = 30;
  stripCtx.imageSmoothingEnabled = false;
  stripCtx.fillStyle = "#081022";
  stripCtx.fillRect(0, 0, w, h);

  // Subtle checkerboard behind cells
  for (let i = 0; i < 4; i++) {
    stripCtx.fillStyle = i % 2 === 0 ? "#0d1730" : "#101d3b";
    stripCtx.fillRect(i * 128, topPad, 128, 160);
  }

  if (sprState.img) {
    stripCtx.drawImage(sprState.img, 0, topPad);
  }

  if (sprState.guides) {
    // Baseline at y = 152 inside the 160px cell
    stripCtx.save();
    stripCtx.setLineDash([5, 4]);
    stripCtx.strokeStyle = "#5ae8ff";
    stripCtx.lineWidth = 1.5;
    stripCtx.beginPath();
    stripCtx.moveTo(0, topPad + 152);
    stripCtx.lineTo(w, topPad + 152);
    stripCtx.stroke();
    stripCtx.restore();

    stripCtx.strokeStyle = "rgba(255,255,255,0.18)";
    stripCtx.lineWidth = 1;
    for (let i = 1; i < 4; i++) {
      stripCtx.beginPath();
      stripCtx.moveTo(i * 128, topPad);
      stripCtx.lineTo(i * 128, topPad + 160);
      stripCtx.stroke();
    }
  }

  // Active frame highlight box
  stripCtx.strokeStyle = "#efff4d";
  stripCtx.lineWidth = 3;
  stripCtx.strokeRect(sprState.frame * 128 + 1.5, topPad + 1.5, 125, 157);
  for (let i = 0; i < 4; i++) {
    stripCtx.font = "700 11px ui-monospace, monospace";
    stripCtx.fillStyle = i === sprState.frame ? "#efff4d" : "#8ba0c9";
    stripCtx.textAlign = "center";
    stripCtx.fillText(`FRAME ${i} (${i * 128}px)`, i * 128 + 64, topPad + 176);
  }

  // Right: live animated preview on floor
  const pw = previewCanvas.width, ph = previewCanvas.height;
  previewCtx.imageSmoothingEnabled = false;
  previewCtx.fillStyle = "#081022";
  previewCtx.fillRect(0, 0, pw, ph);

  const floorY = 194;
  previewCtx.fillStyle = "#122042";
  previewCtx.fillRect(0, floorY - 12, pw, ph - floorY + 12);
  previewCtx.strokeStyle = "rgba(90,232,255,0.35)";
  previewCtx.beginPath();
  previewCtx.moveTo(0, floorY);
  previewCtx.lineTo(pw, floorY);
  previewCtx.stroke();

  // Ground shadow
  previewCtx.fillStyle = "rgba(0,0,0,0.45)";
  previewCtx.beginPath();
  previewCtx.ellipse(pw / 2, floorY + 2, 42, 9, 0, 0, Math.PI * 2);
  previewCtx.fill();

  if (sprState.img) {
    previewCtx.save();
    previewCtx.translate(pw / 2, floorY - 152);
    if (sprState.flip) previewCtx.scale(-1, 1);
    previewCtx.drawImage(sprState.img, sprState.frame * 128, 0, 128, 160, -64, 0, 128, 160);
    if (sprState.guides) {
      previewCtx.strokeStyle = "rgba(239,255,77,0.45)";
      previewCtx.lineWidth = 1;
      previewCtx.strokeRect(-64, 0, 128, 160);
    }
    previewCtx.restore();
  }

  if (sprState.guides) {
    previewCtx.font = "700 11px ui-monospace, monospace";
    previewCtx.fillStyle = "#5ae8ff";
    previewCtx.textAlign = "right";
    previewCtx.fillText("baseline_y = 152", pw - 10, floorY - 5);
  }
}

// =========================================================
// SECTION 2: OLD-SCHOOL 2P PIXEL PALETTE SWAP LAB
// =========================================================
const palState = {
  fighter: "amd",
  useAttack: false,
  xray: false,
  enabled: new Set(),
  hoverHex: null,
  img: null,
  swappedCanvas: null,
  dirty: true,
  frame: 0,
  acc: 0
};

const pal1PCanvas = document.getElementById("pal1PCanvas");
const pal1PCtx = pal1PCanvas.getContext("2d");
const pal2PCanvas = document.getElementById("pal2PCanvas");
const pal2PCtx = pal2PCanvas.getContext("2d");

async function loadPaletteLabFighter(fid) {
  palState.fighter = fid;
  palState.enabled = new Set(FIGHTERS[fid].clut.map(([s]) => s));
  palState.hoverHex = null;
  await reloadPaletteLabImage();
  renderClutGrid();
}

async function reloadPaletteLabImage() {
  const f = FIGHTERS[palState.fighter];
  const slug = palState.useAttack ? (palState.fighter === "amd" || palState.fighter === "nvidia" ? "hp" : "sp1") : "idle";
  palState.img = await loadImg(f.sheets[slug]);
  palState.dirty = true;
  document.getElementById("pal1PCaption").textContent = `1P Original · ${f.name}`;
  document.getElementById("pal2PCaption").textContent = palState.xray
    ? `X-Ray · Remapped Pixels Only`
    : `2P Code-Swapped · ${f.altName}`;
  document.getElementById("clutTitle").textContent = `${f.name} Color Look-Up Table (${f.altName}) — ${f.preservedNote}`;
}

function renderClutGrid() {
  const grid = document.getElementById("clutGrid");
  grid.innerHTML = "";
  const f = FIGHTERS[palState.fighter];
  for (const [src, dst] of f.clut) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "swatch-pair" + (palState.enabled.has(src) ? "" : " is-off");
    btn.innerHTML = `
      <span class="sw-chip" style="background:${src}"></span>
      <span>${src}</span>
      <span class="sw-arrow">&rarr;</span>
      <span class="sw-chip" style="background:${dst}"></span>
      <span>${dst}</span>
    `;
    btn.addEventListener("click", () => {
      if (palState.enabled.has(src)) palState.enabled.delete(src);
      else palState.enabled.add(src);
      btn.classList.toggle("is-off", !palState.enabled.has(src));
      palState.dirty = true;
    });
    btn.addEventListener("mouseenter", () => {
      palState.hoverHex = src;
      btn.classList.add("is-hover");
      palState.dirty = true;
    });
    btn.addEventListener("mouseleave", () => {
      palState.hoverHex = null;
      btn.classList.remove("is-hover");
      palState.dirty = true;
    });
    grid.appendChild(btn);
  }
}

function buildPaletteLabUI() {
  const row = document.getElementById("palFighterPick");
  for (const [fid, f] of Object.entries(FIGHTERS)) {
    const b = document.createElement("button");
    b.textContent = `${f.name}: ${f.altName}`;
    b.setAttribute("aria-pressed", String(fid === palState.fighter));
    b.addEventListener("click", () => {
      row.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", String(x === b)));
      loadPaletteLabFighter(fid);
    });
    row.appendChild(b);
  }

  document.getElementById("palPoseToggle").addEventListener("click", (e) => {
    palState.useAttack = !palState.useAttack;
    e.currentTarget.setAttribute("aria-pressed", String(palState.useAttack));
    e.currentTarget.textContent = palState.useAttack ? "Show Idle Stance" : "Show Special Attack";
    reloadPaletteLabImage();
  });

  document.getElementById("palMaskToggle").addEventListener("click", (e) => {
    palState.xray = !palState.xray;
    e.currentTarget.setAttribute("aria-pressed", String(palState.xray));
    palState.dirty = true;
    document.getElementById("pal2PCaption").textContent = palState.xray
      ? "X-Ray · Remapped Pixels Only"
      : `2P Code-Swapped · ${FIGHTERS[palState.fighter].altName}`;
  });

  document.getElementById("palAllOn").addEventListener("click", () => {
    palState.enabled = new Set(FIGHTERS[palState.fighter].clut.map(([s]) => s));
    palState.dirty = true;
    renderClutGrid();
  });

  document.getElementById("palAllOff").addEventListener("click", () => {
    palState.enabled.clear();
    palState.dirty = true;
    renderClutGrid();
  });
}

function drawPaletteLab(dt, nowMs) {
  palState.acc += dt;
  if (palState.acc >= 0.14) {
    palState.acc %= 0.14;
    palState.frame = (palState.frame + 1) % 4;
  }

  const pulse = (Math.sin(nowMs * 0.015) + 1) * 0.5;
  if (palState.img && (palState.dirty || palState.hoverHex)) {
    palState.swappedCanvas = remapSheetCanvas(palState.img, FIGHTERS[palState.fighter].clut, {
      enabledSet: palState.enabled,
      xray: palState.xray,
      highlightSrcHex: palState.hoverHex,
      pulse
    });
    palState.dirty = false;
  }

  const drawSide = (ctx, sheet) => {
    const w = ctx.canvas.width, h = ctx.canvas.height;
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = "#161d34";
    ctx.fillRect(0, 0, w, h);
    const floorY = 196;
    ctx.fillStyle = "#0e1529";
    ctx.fillRect(0, floorY - 12, w, h - floorY + 12);
    ctx.fillStyle = "rgba(0,0,0,0.4)";
    ctx.beginPath();
    ctx.ellipse(w / 2, floorY + 2, 42, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    if (sheet) {
      ctx.drawImage(sheet, palState.frame * 128, 0, 128, 160, w / 2 - 64, floorY - 152, 128, 160);
    }
  };

  drawSide(pal1PCtx, palState.img);
  drawSide(pal2PCtx, palState.swappedCanvas);
}

// =========================================================
// SECTION 3: HITBOXES, FRAME DATA & HITSTOP LAB
// =========================================================
const COMBAT_MOVES = {
  hp:    { label: "Ryzen Cross (HP)",     slug: "hp",    dmg: 85,  chip: 12, active: [1, 2], reach: 82, yOff: -86, h: 36, low: false },
  hk:    { label: "Roundhouse (HK)",      slug: "hk",    dmg: 95,  chip: 14, active: [2, 2], reach: 90, yOff: -82, h: 44, low: false },
  sweep: { label: "Thermal Sweep (Low)",  slug: "sweep", dmg: 75,  chip: 10, active: [1, 2], reach: 88, yOff: -28, h: 28, low: true },
  sp2:   { label: "Clock Boost Upper",    slug: "sp2",   dmg: 115, chip: 18, active: [1, 2], reach: 78, yOff: -116, h: 80, low: false, vy: -7.2 },
  sp1:   { label: "Chiplet Toss (Proj)",  slug: "sp1",   dmg: 75,  chip: 15, active: [2, 2], reach: 0,  yOff: -76, h: 32, low: false, proj: true }
};

const cmb = {
  moveKey: "hp",
  stance: "stand", // stand | guard_high | guard_low | counter
  playing: true,
  speed: 0.5,
  showBoxes: true,
  hitstopSetting: 8,
  hitstopLeft: 0,
  shake: 0,
  tickAcc: 0,
  p1: { x: 248, y: 244, vy: 0, state: "idle", frame: 0, tick: 0, hitDone: false },
  p2: { x: 342, y: 244, state: "idle", frame: 0, tick: 0, stun: 0 },
  proj: null,
  sparks: [],
  sheets: {}
};

const combatCanvas = document.getElementById("combatCanvas");
const combatCtx = combatCanvas.getContext("2d");

async function loadCombatSheets() {
  const [aIdle, aHp, aHk, aSweep, aSp1, aSp2, aProj, nIdle, nBlock, nHit, nHp] = await Promise.all([
    loadImg(FIGHTERS.amd.sheets.idle),
    loadImg(FIGHTERS.amd.sheets.hp),
    loadImg(FIGHTERS.amd.sheets.hk),
    loadImg(FIGHTERS.amd.sheets.sweep),
    loadImg(FIGHTERS.amd.sheets.sp1),
    loadImg(FIGHTERS.amd.sheets.sp2),
    loadImg(FIGHTERS.amd.sheets.proj),
    loadImg(FIGHTERS.nvidia.sheets.idle),
    loadImg(FIGHTERS.nvidia.sheets.block),
    loadImg(FIGHTERS.nvidia.sheets.hitstun),
    loadImg(FIGHTERS.nvidia.sheets.hp)
  ]);
  cmb.sheets = {
    aIdle, aHp, aHk, aSweep, aSp1, aSp2, aProj,
    nIdle: nIdle ? remapSheetCanvas(nIdle, FIGHTERS.nvidia.clut) : null,
    nBlock: nBlock ? remapSheetCanvas(nBlock, FIGHTERS.nvidia.clut) : null,
    nHit: nHit ? remapSheetCanvas(nHit, FIGHTERS.nvidia.clut) : null,
    nHp: nHp ? remapSheetCanvas(nHp, FIGHTERS.nvidia.clut) : null
  };
}

function renderTimelineUI() {
  const m = COMBAT_MOVES[cmb.moveKey];
  document.getElementById("tlMoveName").textContent = m.label;
  document.getElementById("tlStats").textContent =
    `${m.dmg} DMG (${m.chip} chip) · Active frames ${m.active[0]}–${m.active[1]} · Hitstop ${cmb.hitstopSetting}f`;
  const bars = document.getElementById("tlBars");
  bars.innerHTML = "";
  for (let f = 0; f < 4; f++) {
    const phase = f < m.active[0] ? "startup" : (f <= m.active[1] ? "active" : "recovery");
    const phaseLabel = phase === "startup" ? "STARTUP" : (phase === "active" ? "ACTIVE" : "RECOVER");
    const div = document.createElement("div");
    div.className = `tl-cell ${phase}` + (cmb.p1.state === "attack" && cmb.p1.frame === f ? " is-now" : "");
    div.innerHTML = `<b>F${f}</b>${phaseLabel}`;
    bars.appendChild(div);
  }
}

function triggerCombatAttack(moveKey) {
  cmb.moveKey = moveKey;
  const m = COMBAT_MOVES[moveKey];
  cmb.p1 = { x: m.proj ? 196 : 252, y: 244, vy: m.vy || 0, state: "attack", frame: 0, tick: 0, hitDone: false };
  cmb.p2 = {
    x: m.proj ? 430 : 338,
    y: 244,
    state: cmb.stance === "counter" ? "attack" : (cmb.stance.startsWith("guard") ? "block" : "idle"),
    frame: cmb.stance === "counter" ? 0 : 0,
    tick: 0,
    stun: 0
  };
  cmb.proj = null;
  cmb.sparks = [];
  cmb.hitstopLeft = 0;
  cmb.shake = 0;
  document.getElementById("tlLog").textContent = `Frame 0 (Startup): AMD coils up ${m.label}. No red hitbox is active yet.`;
  renderTimelineUI();
}

function stepCombatTick() {
  const m = COMBAT_MOVES[cmb.moveKey];
  if (cmb.hitstopLeft > 0) {
    cmb.hitstopLeft--;
    if (cmb.shake > 0) cmb.shake = Math.max(0, cmb.shake - 0.7);
    return;
  }
  if (cmb.shake > 0) cmb.shake = Math.max(0, cmb.shake - 0.7);

  // Sparks
  for (let i = cmb.sparks.length - 1; i >= 0; i--) {
    const s = cmb.sparks[i];
    s.x += s.vx; s.y += s.vy; s.vy += 0.14; s.life--;
    if (s.life <= 0) cmb.sparks.splice(i, 1);
  }

  // P1 physics & anim
  if (cmb.p1.y < 244 || cmb.p1.vy < 0) {
    cmb.p1.y += cmb.p1.vy;
    cmb.p1.vy += 0.45;
    if (cmb.p1.y >= 244) { cmb.p1.y = 244; cmb.p1.vy = 0; }
  }

  cmb.p1.tick++;
  if (cmb.p1.tick >= 7) {
    cmb.p1.tick = 0;
    if (cmb.p1.state === "attack") {
      if (cmb.p1.frame < 3) {
        cmb.p1.frame++;
        if (m.proj && cmb.p1.frame === m.active[0] && !cmb.proj) {
          cmb.proj = { x: cmb.p1.x + 48, y: 244 - 76, vx: 5.5, frame: 0, tick: 0 };
          document.getElementById("tlLog").textContent = "Frame 2 (Active): Chiplet projectile spawns with its own orange 32\u00d732 hitbox!";
        }
      } else {
        cmb.p1.state = "idle";
        cmb.p1.frame = 0;
      }
      renderTimelineUI();
    } else {
      cmb.p1.frame = (cmb.p1.frame + 1) % 4;
    }
  }

  // P2 anim
  cmb.p2.tick++;
  if (cmb.p2.stun > 0) {
    cmb.p2.stun--;
    cmb.p2.x = Math.min(560, cmb.p2.x + 0.9);
    if (cmb.p2.stun === 0) cmb.p2.state = "idle";
  } else if (cmb.p2.tick >= 9) {
    cmb.p2.tick = 0;
    cmb.p2.frame = (cmb.p2.frame + 1) % 4;
  }

  // Resolve impact
  const checkHit = (hb, isProj) => {
    const hurt = { x: cmb.p2.x - 22, y: cmb.p2.y - 114, w: 44, h: 114 };
    if (hb.x < hurt.x + hurt.w && hb.x + hb.w > hurt.x && hb.y < hurt.y + hurt.h && hb.y + hb.h > hurt.y) {
      const blocked = (cmb.stance === "guard_low") || (cmb.stance === "guard_high" && !m.low);
      const isCounter = cmb.stance === "counter";
      const hitX = (Math.max(hb.x, hurt.x) + Math.min(hb.x + hb.w, hurt.x + hurt.w)) * 0.5;
      const hitY = (Math.max(hb.y, hurt.y) + Math.min(hb.y + hb.h, hurt.y + hurt.h)) * 0.5;
      cmb.hitstopLeft = cmb.hitstopSetting;
      cmb.shake = blocked ? 3 : 8;
      for (let i = 0; i < 16; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 2.5 + Math.random() * 4;
        cmb.sparks.push({ x: hitX, y: hitY, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, life: 16, size: 6, color: blocked ? "#60a5fa" : (i % 2 ? "#ff2a3c" : "#fff") });
      }
      if (blocked) {
        cmb.p2.state = "block"; cmb.p2.stun = 14;
        document.getElementById("tlLog").textContent = `GUARD! ${m.label} was blocked — deals ${m.chip} chip damage and ${cmb.hitstopSetting}f hitstop.`;
      } else if (isCounter) {
        cmb.p2.state = "hitstun"; cmb.p2.stun = 24;
        document.getElementById("tlLog").textContent = `COUNTER HIT (+15%)! Interrupted NVIDIA's attack for ${Math.round(m.dmg * 1.15)} DMG + ${cmb.hitstopSetting}f hitstop.`;
      } else if (cmb.stance === "guard_high" && m.low) {
        cmb.p2.state = "hitstun"; cmb.p2.stun = 24;
        document.getElementById("tlLog").textContent = `LOW GUARD BREAK! High guard cannot block a low sweep (${m.dmg} DMG). Switch defender to Low Guard!`;
      } else {
        cmb.p2.state = "hitstun"; cmb.p2.stun = 22;
        document.getElementById("tlLog").textContent = `CLEAN HIT! Hitbox overlapped Hurtbox on frame ${cmb.p1.frame} — ${m.dmg} DMG + ${cmb.hitstopSetting}f hitstop freeze.`;
      }
      if (isProj) cmb.proj = null;
      else cmb.p1.hitDone = true;
    }
  };

  if (cmb.p1.state === "attack" && !m.proj && !cmb.p1.hitDone) {
    if (cmb.p1.frame >= m.active[0] && cmb.p1.frame <= m.active[1]) {
      const hb = { x: cmb.p1.x + 8, y: cmb.p1.y + m.yOff, w: m.reach, h: m.h };
      checkHit(hb, false);
    }
  }
  if (cmb.proj) {
    cmb.proj.x += cmb.proj.vx;
    cmb.proj.tick++;
    if (cmb.proj.tick >= 4) { cmb.proj.tick = 0; cmb.proj.frame = (cmb.proj.frame + 1) % 4; }
    checkHit({ x: cmb.proj.x - 16, y: cmb.proj.y - 16, w: 32, h: 32 }, true);
    if (cmb.proj && cmb.proj.x > 660) cmb.proj = null;
  }
}

function drawCombatLab(dt) {
  if (cmb.playing) {
    cmb.tickAcc += dt * 60 * cmb.speed;
    while (cmb.tickAcc >= 1) {
      cmb.tickAcc -= 1;
      stepCombatTick();
    }
  }

  const w = 640, h = 280, floorY = 244;
  combatCtx.save();
  combatCtx.imageSmoothingEnabled = false;
  if (cmb.shake > 0) {
    combatCtx.translate((Math.random() - 0.5) * cmb.shake, (Math.random() - 0.5) * cmb.shake);
  }

  // Mini Austin Lone Star arena backdrop
  if (stState.imgs.amd) {
    combatCtx.drawImage(stState.imgs.amd, 0, -64, w, 360);
    combatCtx.fillStyle = "rgba(8, 10, 18, 0.28)";
    combatCtx.fillRect(0, 0, w, h);
  } else {
    const bg = combatCtx.createLinearGradient(0, 0, 0, floorY);
    bg.addColorStop(0, "#140812");
    bg.addColorStop(1, "#35111c");
    combatCtx.fillStyle = bg;
    combatCtx.fillRect(0, 0, w, floorY);
  }

  // Draw P2 (2P Red NVIDIA)
  const s2 = cmb.p2.state === "hitstun" ? cmb.sheets.nHit : (cmb.p2.state === "block" ? cmb.sheets.nBlock : (cmb.p2.state === "attack" ? cmb.sheets.nHp : cmb.sheets.nIdle));
  if (s2) {
    combatCtx.save();
    combatCtx.translate(Math.round(cmb.p2.x), Math.round(cmb.p2.y - 152));
    combatCtx.scale(-1, 1);
    combatCtx.drawImage(s2, cmb.p2.frame * 128, 0, 128, 160, -64, 0, 128, 160);
    combatCtx.restore();
  }

  // Draw P1 (1P AMD)
  const atkMap = { hp: cmb.sheets.aHp, hk: cmb.sheets.aHk, sweep: cmb.sheets.aSweep, sp1: cmb.sheets.aSp1, sp2: cmb.sheets.aSp2 };
  const s1 = cmb.p1.state === "attack" ? atkMap[cmb.moveKey] : cmb.sheets.aIdle;
  if (s1) {
    combatCtx.drawImage(s1, cmb.p1.frame * 128, 0, 128, 160, Math.round(cmb.p1.x - 64), Math.round(cmb.p1.y - 152), 128, 160);
  }

  // Projectile
  if (cmb.proj && cmb.sheets.aProj) {
    combatCtx.drawImage(cmb.sheets.aProj, cmb.proj.frame * 32, 0, 32, 32, Math.round(cmb.proj.x - 24), Math.round(cmb.proj.y - 24), 48, 48);
  }

  // Sparks
  for (const s of cmb.sparks) {
    combatCtx.fillStyle = s.color;
    combatCtx.fillRect(s.x - s.size / 2, s.y - s.size / 2, s.size, s.size);
  }

  // Hitboxes / Hurtboxes / Pushboxes
  if (cmb.showBoxes) {
    for (const f of [cmb.p1, cmb.p2]) {
      const low = (f === cmb.p1 && f.state === "attack" && cmb.moveKey === "sweep");
      const hurt = low ? { x: f.x - 24, y: f.y - 68, w: 48, h: 68 } : { x: f.x - 22, y: f.y - 114, w: 44, h: 114 };
      combatCtx.fillStyle = "rgba(74, 222, 128, 0.16)";
      combatCtx.strokeStyle = "#4ade80";
      combatCtx.lineWidth = 1.5;
      combatCtx.fillRect(hurt.x, hurt.y, hurt.w, hurt.h);
      combatCtx.strokeRect(hurt.x, hurt.y, hurt.w, hurt.h);

      const push = { x: f.x - 20, y: f.y - 96, w: 40, h: 96 };
      combatCtx.strokeStyle = "#5ae8ff";
      combatCtx.lineWidth = 1;
      combatCtx.strokeRect(push.x, push.y, push.w, push.h);
    }

    const m = COMBAT_MOVES[cmb.moveKey];
    if (cmb.p1.state === "attack" && !m.proj && cmb.p1.frame >= m.active[0] && cmb.p1.frame <= m.active[1]) {
      const hb = { x: cmb.p1.x + 8, y: cmb.p1.y + m.yOff, w: m.reach, h: m.h };
      combatCtx.fillStyle = "rgba(255, 58, 68, 0.3)";
      combatCtx.strokeStyle = "#ff3a44";
      combatCtx.lineWidth = 2;
      combatCtx.fillRect(hb.x, hb.y, hb.w, hb.h);
      combatCtx.strokeRect(hb.x, hb.y, hb.w, hb.h);
    }
    if (cmb.proj) {
      combatCtx.fillStyle = "rgba(249, 115, 22, 0.28)";
      combatCtx.strokeStyle = "#f97316";
      combatCtx.lineWidth = 2;
      combatCtx.fillRect(cmb.proj.x - 16, cmb.proj.y - 16, 32, 32);
      combatCtx.strokeRect(cmb.proj.x - 16, cmb.proj.y - 16, 32, 32);
    }
  }

  // Hitstop Freeze badge
  if (cmb.hitstopLeft > 0) {
    combatCtx.fillStyle = "rgba(250, 204, 21, 0.95)";
    combatCtx.font = "900 13px ui-monospace, monospace";
    combatCtx.textAlign = "right";
    combatCtx.fillText(`HITSTOP FREEZE (${cmb.hitstopLeft}f)`, w - 14, 24);
  }

  combatCtx.restore();
}

function buildCombatLabUI() {
  const mRow = document.getElementById("combatMovePick");
  for (const [key, m] of Object.entries(COMBAT_MOVES)) {
    const b = document.createElement("button");
    b.textContent = m.label;
    b.setAttribute("aria-pressed", String(key === cmb.moveKey));
    b.addEventListener("click", () => {
      mRow.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", String(x === b)));
      triggerCombatAttack(key);
    });
    mRow.appendChild(b);
  }

  const sRow = document.getElementById("combatStancePick");
  const stances = [
    ["stand", "Defender: Stand"],
    ["guard_high", "Defender: High Guard"],
    ["guard_low", "Defender: Low Guard"],
    ["counter", "Defender: Attacking (Counter!)"]
  ];
  for (const [id, label] of stances) {
    const b = document.createElement("button");
    b.textContent = label;
    b.setAttribute("aria-pressed", String(id === cmb.stance));
    b.addEventListener("click", () => {
      cmb.stance = id;
      sRow.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", String(x === b)));
      triggerCombatAttack(cmb.moveKey);
    });
    sRow.appendChild(b);
  }

  document.getElementById("cmbPlay").addEventListener("click", (e) => {
    cmb.playing = !cmb.playing;
    e.currentTarget.textContent = cmb.playing ? "Pause" : "Play";
    e.currentTarget.setAttribute("aria-pressed", String(cmb.playing));
  });
  document.getElementById("cmbStep").addEventListener("click", () => {
    cmb.playing = false;
    document.getElementById("cmbPlay").textContent = "Play";
    document.getElementById("cmbPlay").setAttribute("aria-pressed", "false");
    stepCombatTick();
  });
  const speedBtn = document.getElementById("cmbSpeed");
  const speeds = [0.25, 0.5, 1];
  speedBtn.addEventListener("click", () => {
    const next = speeds[(speeds.indexOf(cmb.speed) + 1) % speeds.length];
    cmb.speed = next;
    speedBtn.textContent = `Speed: ${next}\u00d7`;
  });
  document.getElementById("cmbBoxes").addEventListener("click", (e) => {
    cmb.showBoxes = !cmb.showBoxes;
    e.currentTarget.textContent = `Boxes: ${cmb.showBoxes ? "ON" : "OFF"}`;
    e.currentTarget.setAttribute("aria-pressed", String(cmb.showBoxes));
  });
  const hs = document.getElementById("cmbHitstop");
  const hsOut = document.getElementById("cmbHitstopOut");
  hs.addEventListener("input", () => {
    cmb.hitstopSetting = Number(hs.value);
    hsOut.textContent = `${cmb.hitstopSetting} frames`;
    renderTimelineUI();
  });
  renderTimelineUI();
}

// =========================================================
// SECTION 4A: LAYERED ARENA BUILDER (REAL BITMAP STAGES + SPECTATORS!)
// =========================================================
const STAGE_LAYERS = [
  { name: "16-bit pixel backdrop", desc: "Draw the full-resolution CPS-2 pixel-art stage bitmap slightly oversized (W+24) so it can shift smoothly with subtle Street Fighter II horizontal camera parallax as fighters move." },
  { name: "Animated stage props", desc: "Layer live moving pixel machinery on top: Austin Lone Star's sliding crucible crane & rising embers, Blue Citadel's hover-shuttles & rain, Emerald Core's GPU drones, or Hsinchu's automated wafer FOUP pods." },
  { name: "Cheering spectators", desc: "Place animated 4-frame Silicon Wars cameo girls on multi-level terrain (Arm & Qualcomm in Austin, Microsoft & Apple in Hillsboro, OpenAI & Anthropic in Santa Clara, ASML & Google in Hsinchu) who cheer twice as fast during combos and Supers." },
  { name: "Fighters & shadows", desc: "Drop soft oval shadows onto FLOOR_Y (shrinking when a fighter jumps), then stamp P2 and P1 pixel sheets on top so both fighters feel grounded." },
  { name: "Projectiles & HUD", desc: "Add glowing projectiles, trailing yellow/red health bars, the 99-second timer, and a subtle top scrim so the arcade HUD stays legible over bright stages." },
  { name: "CRT scanlines", desc: "Finish with faint 4-pixel horizontal dark scanlines across the whole frame for authentic 1993 arcade monitor texture." }
];

const ARENAS = [
  ["amd", "Austin Lone Star"],
  ["intel", "Blue Citadel"],
  ["nvidia", "Emerald Core"],
  ["tsmc", "Hsinchu Fab"]
];

const STAGE_URLS = {
  amd: "../stages/stage_amd.png",
  intel: "../stages/stage_intel.png",
  nvidia: "../stages/stage_nvidia.png",
  tsmc: "../stages/stage_tsmc.png",
  spec_arm: "../stages/spec_arm.png",
  spec_qualcomm: "../stages/spec_qualcomm.png",
  spec_microsoft: "../stages/spec_microsoft.png",
  spec_apple: "../stages/spec_apple.png",
  spec_openai: "../stages/spec_openai.png",
  spec_anthropic: "../stages/spec_anthropic.png",
  spec_asml: "../stages/spec_asml.png",
  spec_google: "../stages/spec_google.png"
};

const stState = {
  arena: "amd",
  layer: 5,
  peek: false,
  tick: 0,
  imgs: {}
};

async function loadStageAssets() {
  const entries = await Promise.all(
    Object.entries(STAGE_URLS).map(async ([k, url]) => [k, await loadImg(url)])
  );
  for (const [k, img] of entries) stState.imgs[k] = img;
}

const stageCanvas = document.getElementById("stageCanvas");
const stageCtx = stageCanvas.getContext("2d");

function syncStageLayerUI() {
  const list = document.getElementById("stageSteps");
  list.querySelectorAll("button").forEach((b, i) => {
    b.classList.toggle("on", i <= stState.layer);
    if (i === stState.layer) b.setAttribute("aria-current", "step");
    else b.removeAttribute("aria-current");
  });
  document.getElementById("stLess").disabled = stState.layer === 0;
  document.getElementById("stMore").disabled = stState.layer === STAGE_LAYERS.length - 1;
  document.getElementById("stageExplain").textContent = `Layer ${stState.layer}: ${STAGE_LAYERS[stState.layer].name} — ${STAGE_LAYERS[stState.layer].desc}`;
}

function buildStageLabUI() {
  const steps = document.getElementById("stageSteps");
  STAGE_LAYERS.forEach((l, i) => {
    const li = document.createElement("li");
    const b = document.createElement("button");
    b.innerHTML = `<b>${i}</b><span>${l.name}</span>`;
    b.addEventListener("click", () => { stState.layer = i; syncStageLayerUI(); });
    li.appendChild(b);
    steps.appendChild(li);
  });

  document.getElementById("stLess").addEventListener("click", () => {
    if (stState.layer > 0) { stState.layer--; syncStageLayerUI(); }
  });
  document.getElementById("stMore").addEventListener("click", () => {
    if (stState.layer < STAGE_LAYERS.length - 1) { stState.layer++; syncStageLayerUI(); }
  });
  const peekBtn = document.getElementById("stPeek");
  peekBtn.addEventListener("pointerdown", () => { stState.peek = true; });
  window.addEventListener("pointerup", () => { stState.peek = false; });

  const aRow = document.getElementById("arenaPicks");
  for (const [id, label] of ARENAS) {
    const b = document.createElement("button");
    b.textContent = label;
    b.setAttribute("aria-pressed", String(id === stState.arena));
    b.addEventListener("click", () => {
      stState.arena = id;
      aRow.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", String(x === b)));
      if (synth.bgmOn) synth.startBgm(id);
    });
    aRow.appendChild(b);
  }
  syncStageLayerUI();
}

function drawStageLab() {
  stState.tick++;
  const t = stState.tick;
  const maxL = stState.peek ? Math.max(0, stState.layer - 1) : stState.layer;
  const ctx = stageCtx;
  const W = 640, H = 360, FLOOR_Y = 326;
  const camX = Math.round(Math.sin(t * 0.015) * 9);
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = "#05070e";
  ctx.fillRect(0, 0, W, H);

  // Layer 0: Crisp 16-bit Pixel-Art Stage Backdrop with subtle horizontal parallax
  const bg = stState.imgs[stState.arena];
  if (bg) {
    ctx.drawImage(bg, -12 + camX, -4, W + 24, H + 8);
  }

  // Layer 1: Animated Stage Props (cranes, embers, shuttles, rain, drones, FOUP pods)
  if (maxL >= 1) {
    if (stState.arena === "amd") {
      const craneX = Math.round(90 + ((Math.sin(t * 0.011) * 0.5 + 0.5) * 440)) + camX;
      ctx.fillStyle = "#271419"; ctx.fillRect(craneX - 18, 40, 36, 10);
      ctx.fillStyle = "#f97316"; ctx.fillRect(craneX - 14, 43, 28, 4);
      ctx.fillStyle = "#64748b"; ctx.fillRect(craneX - 6, 50, 2, 32); ctx.fillRect(craneX + 4, 50, 2, 32);
      ctx.fillStyle = "#3f2024"; ctx.fillRect(craneX - 13, 80, 26, 18);
      ctx.fillStyle = "#fb923c"; ctx.fillRect(craneX - 10, 78, 20, 5);
      for (let i = 0; i < 16; i++) {
        const ex = ((i * 43 + t * (i % 2 === 0 ? 0.4 : -0.3)) % W + W) % W;
        const ey = 290 - ((t * (0.7 + (i % 3) * 0.35) + i * 31) % 175);
        ctx.fillStyle = (i % 3 === 0) ? "#fef08a" : "#fb923c";
        ctx.fillRect(Math.round(ex), Math.round(ey), 2, 2);
      }
    } else if (stState.arena === "intel") {
      ctx.fillStyle = "rgba(125,211,252,0.34)";
      for (let i = 0; i < 26; i++) {
        const rx = ((i * 37 - t * 1.6) % W + W) % W;
        const ry = ((i * 29 + t * 5.2) % (FLOOR_Y - 12));
        ctx.fillRect(Math.round(rx), Math.round(ry), 2, 7);
      }
      const s1x = ((t * 1.15) % (W + 120)) - 60;
      ctx.fillStyle = "#1e293b"; ctx.fillRect(s1x - 14, 66, 28, 7);
      ctx.fillStyle = "#38bdf8"; ctx.fillRect(s1x - 21, 68, 7, 3);
    } else if (stState.arena === "nvidia") {
      const scanY = 66 + ((t * 1.2) % 162);
      ctx.fillStyle = "rgba(118,255,51,0.22)"; ctx.fillRect(256 + camX, Math.round(scanY), 128, 3);
      const d1x = 160 + Math.sin(t * 0.022) * 110 + camX;
      ctx.fillStyle = "#0f172a"; ctx.fillRect(Math.round(d1x - 10), 80, 20, 9);
      ctx.fillStyle = "#76ff33"; ctx.fillRect(Math.round(d1x - 4), 83, 8, 3);
    } else {
      const podX = ((t * 0.95) % (W + 100)) - 50;
      ctx.fillStyle = "#e2e8f0"; ctx.fillRect(Math.round(podX - 14), 81, 28, 18);
      ctx.fillStyle = "#a81e2c"; ctx.fillRect(Math.round(podX - 14), 83, 28, 2);
      ctx.fillStyle = "#fbbf24"; ctx.fillRect(Math.round(podX - 7), 89, 14, 4);
    }
  }

  // Layer 2: Cheering Silicon Wars Spectators on multi-level terrain
  if (maxL >= 2) {
    const drawSpec = (key, x, baseY, flip, off, sc = 0.78) => {
      const sh = stState.imgs[key];
      if (!sh) return;
      const fr = (Math.floor(t / 10) + off) % 4;
      const dw = Math.round(96 * sc), dh = Math.round(96 * sc);
      ctx.save();
      ctx.translate(Math.round(x), Math.round(baseY - Math.round(94 * sc)));
      if (flip) ctx.scale(-1, 1);
      ctx.drawImage(sh, fr * 96, 0, 96, 96, -Math.round(dw / 2), 0, dw, dh);
      ctx.restore();
    };
    if (stState.arena === "amd") {
      drawSpec("spec_arm", 298 + camX, 248, false, 0, 0.74);
      ctx.fillStyle = "#3b1d22"; ctx.fillRect(496 + camX, 262, 48, 26);
      ctx.fillStyle = "#ef4444"; ctx.fillRect(498 + camX, 274, 44, 3);
      drawSpec("spec_qualcomm", 538 + camX, 286, true, 2, 0.80);
    } else if (stState.arena === "intel") {
      drawSpec("spec_microsoft", 96 + camX, 292, false, 1, 0.80);
      ctx.fillStyle = "#0f172a"; ctx.fillRect(528 + camX, 228, 76, 10);
      ctx.fillStyle = "#38bdf8"; ctx.fillRect(528 + camX, 228, 76, 2);
      drawSpec("spec_apple", 566 + camX, 228, true, 3, 0.74);
    } else if (stState.arena === "nvidia") {
      ctx.fillStyle = "#0d1f16"; ctx.fillRect(92 + camX, 258, 48, 36);
      ctx.fillStyle = "#76ff33"; ctx.fillRect(94 + camX, 264, 44, 2);
      drawSpec("spec_openai", 116 + camX, 280, false, 0, 0.78);
      drawSpec("spec_anthropic", 524 + camX, 224, true, 2, 0.78);
      ctx.fillStyle = "#0e2218"; ctx.fillRect(484 + camX, 202, 80, 22);
      ctx.fillStyle = "#76ff33"; ctx.fillRect(482 + camX, 200, 84, 2);
    } else {
      ctx.fillStyle = "#475569"; ctx.fillRect(68 + camX, 152, 3, 142); ctx.fillRect(85 + camX, 152, 3, 142);
      drawSpec("spec_asml", 96 + camX, 232, false, 1, 0.78);
      ctx.fillStyle = "#f8fafc"; ctx.fillRect(488 + camX, 264, 52, 8);
      ctx.fillStyle = "#a81e2c"; ctx.fillRect(488 + camX, 266, 52, 2);
      drawSpec("spec_google", 514 + camX, 286, true, 3, 0.78);
    }
  }

  // Layer 3: Fighters & ground shadows
  if (maxL >= 3 && cmb.sheets.aHp && cmb.sheets.nIdle) {
    const fr = Math.floor(t / 10) % 4;
    ctx.fillStyle = "rgba(0,0,0,0.48)";
    ctx.beginPath(); ctx.ellipse(210, FLOOR_Y + 2, 34, 8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(420, FLOOR_Y + 2, 34, 8, 0, 0, Math.PI * 2); ctx.fill();

    ctx.drawImage(cmb.sheets.aHp, fr * 128, 0, 128, 160, 210 - 64, FLOOR_Y - 152, 128, 160);
    ctx.save();
    ctx.translate(420, FLOOR_Y - 152); ctx.scale(-1, 1);
    ctx.drawImage(cmb.sheets.nIdle, fr * 128, 0, 128, 160, -64, 0, 128, 160);
    ctx.restore();
  }

  // Layer 4: Projectiles & HUD
  if (maxL >= 4) {
    if (cmb.sheets.aProj) {
      const px = 260 + ((t * 3) % 130);
      ctx.drawImage(cmb.sheets.aProj, (Math.floor(t / 4) % 4) * 32, 0, 32, 32, px - 20, 232, 42, 42);
    }
    ctx.fillStyle = "rgba(7, 10, 18, 0.34)"; ctx.fillRect(0, 0, W, 56);
    ctx.fillStyle = "#090b10"; ctx.fillRect(22, 18, 252, 20); ctx.fillRect(366, 18, 252, 20);
    ctx.fillStyle = "#7f1d1d"; ctx.fillRect(24, 20, 248, 16); ctx.fillRect(368, 20, 248, 16);
    ctx.fillStyle = "#facc15"; ctx.fillRect(58, 20, 214, 16); ctx.fillRect(368, 20, 198, 16);
    ctx.strokeStyle = "#e2e8f0"; ctx.lineWidth = 1.5; ctx.strokeRect(22, 18, 252, 20); ctx.strokeRect(366, 18, 252, 20);
    ctx.fillStyle = "#090b10"; ctx.fillRect(298, 14, 44, 28);
    ctx.strokeStyle = "#facc15"; ctx.strokeRect(298, 14, 44, 28);
    ctx.fillStyle = "#fef08a"; ctx.font = "900 18px monospace"; ctx.textAlign = "center"; ctx.fillText("88", 320, 34);
  }

  // Layer 5: CRT Scanlines
  if (maxL >= 5) {
    ctx.fillStyle = "rgba(0,0,0,0.22)";
    for (let y = 0; y < H; y += 4) ctx.fillRect(0, y, W, 2);
  }
}

// =========================================================
// SECTION 4B: ZERO-SAMPLE CPS-2 WEB AUDIO + OSCILLOSCOPE
// =========================================================
class TutorialSynth {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.analyser = null;
    this.noiseBuf = null;
    this.bgmTimer = null;
    this.bgmOn = false;
    this.step = 0;
  }
  init() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.45;
      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 1024;
      this.master.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);
      const len = this.ctx.sampleRate * 0.5;
      this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state === "suspended") this.ctx.resume();
  }
  tone(f1, f2, dur, type, gVal, delay = 0) {
    this.init();
    if (!this.ctx) return;
    const t = this.ctx.currentTime + delay;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f1, t);
    if (f2 !== null) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur);
    g.gain.setValueAtTime(gVal, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(this.master);
    o.start(t); o.stop(t + dur + 0.01);
  }
  noise(dur, freq, gVal, delay = 0, q = 1) {
    this.init();
    if (!this.ctx || !this.noiseBuf) return;
    const t = this.ctx.currentTime + delay;
    const s = this.ctx.createBufferSource(); s.buffer = this.noiseBuf;
    const f = this.ctx.createBiquadFilter(); f.type = "bandpass"; f.frequency.setValueAtTime(freq, t); f.Q.value = q;
    const g = this.ctx.createGain(); g.gain.setValueAtTime(gVal, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f); f.connect(g); g.connect(this.master);
    s.start(t); s.stop(t + dur + 0.01);
  }
  play(kind) {
    switch (kind) {
      case "cursor": this.tone(660, 880, 0.05, "square", 0.22); break;
      case "confirm": this.tone(523, 523, 0.06, "square", 0.22, 0); this.tone(784, 1046, 0.14, "square", 0.25, 0.05); break;
      case "light": this.noise(0.07, 1800, 0.3, 0, 1); this.tone(260, 75, 0.08, "square", 0.28); break;
      case "heavy": this.noise(0.14, 900, 0.42, 0, 0.7); this.tone(190, 42, 0.16, "sawtooth", 0.38); break;
      case "block": this.tone(1120, 480, 0.09, "square", 0.25); this.noise(0.06, 2600, 0.22, 0, 2.5); break;
      case "proj": this.tone(880, 280, 0.18, "sawtooth", 0.25); this.tone(440, 960, 0.14, "square", 0.18, 0.03); break;
      case "upper": this.tone(220, 980, 0.22, "sawtooth", 0.3); this.noise(0.16, 1500, 0.24, 0.02, 1.1); break;
      case "super":
        this.tone(523, 1046, 0.12, "square", 0.28, 0);
        this.tone(659, 1318, 0.14, "square", 0.28, 0.07);
        this.tone(784, 1568, 0.28, "sawtooth", 0.32, 0.14);
        break;
      case "ko": this.noise(0.45, 420, 0.45, 0, 0.6); this.tone(160, 28, 0.52, "sawtooth", 0.4); break;
    }
  }
  startBgm(arena) {
    this.stopBgm();
    this.init();
    this.bgmOn = true;
    const urls = {
      amd: "../music/stage_amd_foundry.mp3",
      intel: "../music/stage_intel_citadel.mp3",
      nvidia: "../music/stage_nvidia_matrix.mp3",
      tsmc: "../music/stage_tsmc_cleanroom.mp3"
    };
    const url = urls[arena] || urls.amd;
    fetch(url)
      .then((r) => r.arrayBuffer())
      .then((ab) => this.ctx.decodeAudioData(ab))
      .then((buf) => {
        if (!this.bgmOn) return;
        const src = this.ctx.createBufferSource();
        src.buffer = buf;
        src.loop = true;
        src.connect(this.master);
        src.start(0);
        this.bgmSource = src;
      })
      .catch(() => {});
  }
  stopBgm() {
    this.bgmOn = false;
    if (this.bgmSource) {
      try { this.bgmSource.stop(); } catch {}
      try { this.bgmSource.disconnect(); } catch {}
      this.bgmSource = null;
    }
    if (this.bgmTimer) { clearInterval(this.bgmTimer); this.bgmTimer = null; }
  }
}

const synth = new TutorialSynth();
const scopeCanvas = document.getElementById("scopeCanvas");
const scopeCtx = scopeCanvas.getContext("2d");

function buildAudioLabUI() {
  const sfxDefs = [
    ["cursor", "Cursor", "Square sweep"],
    ["confirm", "Confirm", "2-note chord"],
    ["light", "Light Hit", "Square + noise"],
    ["heavy", "Heavy Hit", "Sawtooth + snap"],
    ["block", "Guard", "Metallic square"],
    ["proj", "Projectile", "Dual sweep"],
    ["upper", "Anti-Air", "Rising saw"],
    ["super", "Super Art", "3-step arpeggio"],
    ["ko", "K.O. Blast", "Sub drop + noise"]
  ];
  const grid = document.getElementById("sfxGrid");
  for (const [id, name, desc] of sfxDefs) {
    const b = document.createElement("button");
    b.className = "sfx-btn";
    b.innerHTML = `${name}<small>${desc}</small>`;
    b.addEventListener("click", () => synth.play(id));
    grid.appendChild(b);
  }
  const bgmBtn = document.getElementById("bgmToggle");
  bgmBtn.addEventListener("click", () => {
    if (synth.bgmOn) {
      synth.stopBgm();
      bgmBtn.textContent = "Play Stage BGM";
      bgmBtn.setAttribute("aria-pressed", "false");
    } else {
      synth.startBgm(stState.arena);
      bgmBtn.textContent = "Stop Stage BGM";
      bgmBtn.setAttribute("aria-pressed", "true");
    }
  });
}

function drawOscilloscope() {
  const w = scopeCanvas.width, h = scopeCanvas.height;
  scopeCtx.fillStyle = "#050914";
  scopeCtx.fillRect(0, 0, w, h);

  // Subtle grid
  scopeCtx.strokeStyle = "rgba(90, 232, 255, 0.1)";
  scopeCtx.lineWidth = 1;
  scopeCtx.beginPath();
  scopeCtx.moveTo(0, h / 2); scopeCtx.lineTo(w, h / 2);
  scopeCtx.stroke();

  if (!synth.analyser) {
    scopeCtx.font = "600 13px ui-monospace, monospace";
    scopeCtx.fillStyle = "#6f86b4";
    scopeCtx.textAlign = "center";
    scopeCtx.fillText("Click any SFX button or Play Stage BGM to see the live Web Audio waveform", w / 2, h / 2 - 10);
    return;
  }

  const buf = new Uint8Array(synth.analyser.frequencyBinCount);
  synth.analyser.getByteTimeDomainData(buf);
  scopeCtx.strokeStyle = "#efff4d";
  scopeCtx.lineWidth = 2;
  scopeCtx.beginPath();
  const slice = w / buf.length;
  for (let i = 0; i < buf.length; i++) {
    const y = (buf[i] / 128) * (h / 2);
    if (i === 0) scopeCtx.moveTo(0, y);
    else scopeCtx.lineTo(i * slice, y);
  }
  scopeCtx.stroke();
}

// =========================================================
// MAIN ANIMATION LOOP & BOOT
// =========================================================
let lastTs = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - lastTs) / 1000);
  lastTs = now;
  drawSpriteLab(dt);
  drawPaletteLab(dt, now);
  drawCombatLab(dt);
  drawStageLab();
  drawOscilloscope();
  requestAnimationFrame(loop);
}

buildSpriteLabUI();
buildPaletteLabUI();
buildCombatLabUI();
buildStageLabUI();
buildAudioLabUI();

Promise.all([
  refreshSpriteLab(),
  loadPaletteLabFighter("amd"),
  loadCombatSheets(),
  loadStageAssets()
]).then(() => {
  triggerCombatAttack("hp");
  requestAnimationFrame(loop);
});
