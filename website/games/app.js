(() => {
  const GAMES = [
    {
      id: "turbo-edition",
      titleLine1: "Turbo",
      titleLine2: "Edition",
      shortTitle: "Turbo Edition",
      genre: "CPS-2 Arcade Fighter",
      accent: "#ff5c4d",
      accentGlow: "rgba(255, 92, 77, 0.42)",
      cover: "turbo-edition/assets/cover.jpg",
      coverAlt: "AMD and NVIDIA clash in a semiconductor foundry arena while Intel channels crystalline blue energy and TSMC launches a glowing silicon wafer disc.",
      specs: ["4 Fighters", "4 Stages", "116 Sprite Sheets", "1–2P Local"],
      description:
        "Choose AMD, Intel, NVIDIA or TSMC in a 1990s CPS-2 style 2D fighting game with 116 pixel-art sprite sheets across four stages. Fight the Arcade Ladder, challenge the CPU, train with hitbox overlays, or play 2P local.",
      playUrl: "turbo-edition/",
      secondaryActions: [
        { label: "How it's made", href: "turbo-edition/tutorial/" }
      ],
      mediaHeading: "Screenshots",
      screenshots: [
        {
          src: "turbo-edition/assets/screenshots/title-screen.jpg",
          label: "Arcade Title Screen",
          alt: "Silicon Wars: Turbo Edition CPS-2 arcade title screen with 1P Arcade, VS CPU, 2P Versus, and Training modes."
        },
        {
          src: "turbo-edition/assets/screenshots/character-select.jpg",
          label: "SF2 Character Select",
          alt: "Street Fighter II style character selection screen with Pacific foundry map, 2x2 portrait grid, and live 1P/2P color previews."
        },
        {
          src: "turbo-edition/assets/screenshots/foundry-clash.jpg",
          label: "Austin Lone Star Clash",
          alt: "AMD lands a 4-hit Ryzen Cross counter-hit against NVIDIA inside the Austin Lone Star arena while Arm and Qualcomm cheer."
        },
        {
          src: "turbo-edition/assets/screenshots/mirror-2p-colors.jpg",
          label: "2P Palette Swap Mirror",
          alt: "1P Crimson AMD versus code-recolored 2P Green AMD trading red and green chiplet projectiles in Emerald Core."
        },
        {
          src: "turbo-edition/assets/screenshots/hsinchu-2p-duel.jpg",
          label: "Hsinchu Fab · 2P Colors",
          alt: "2P Solar Yellow Intel clashes with 2P Obsidian Black TSMC firing projectiles across the Hsinchu Cleanroom Fab."
        },
        {
          src: "turbo-edition/assets/screenshots/training-hitboxes.jpg",
          label: "Training & Hitbox Overlay",
          alt: "2P Crimson NVIDIA testing a heavy kick against Intel in Blue Citadel with live red hitbox and green hurtbox overlays."
        }
      ]
    },
    {
      id: "aerial-combat",
      titleLine1: "Aerial",
      titleLine2: "Combat",
      shortTitle: "Aerial Combat",
      genre: "5-Era Arcade Flight",
      accent: "#39bcff",
      accentGlow: "rgba(57, 188, 255, 0.42)",
      cover: "aerial-combat/assets/cover.webp",
      coverAlt: "Intel FX-01 Skyflow, AMD AX-02 Redstone and NVIDIA NV-09 Blackwell soaring in formation above an ocean carrier.",
      specs: ["5 Arcade Eras", "3 Fighter Rigs", "WebGL 2", "Touch & Keyboard"],
      description:
        "Launch Intel, AMD or NVIDIA off Carrier 88 and fly through five iconic arcade eras — side-scrolling, vertical shmup, isometric bombing, sunset After Burner chase, and true 3D Air Combat 22 — linked by seamless 3D camera transitions.",
      playUrl: "aerial-combat/",
      secondaryActions: [
        { label: "3D Hangar", href: "aerial-combat/hangar/" },
        { label: "How it's made", href: "aerial-combat/tutorial/" }
      ],
      mediaHeading: "Stage Screenshots",
      screenshots: [
        {
          src: "aerial-combat/assets/stages/stage1.webp",
          label: "Stage 01 · Carrier Launch",
          alt: "Intel FX-01 Skyflow firing twin blue plasma bolts at a naval warship in side-scrolling ocean combat."
        },
        {
          src: "aerial-combat/assets/stages/stage2.webp",
          label: "Stage 02 · Archipelago Strike",
          alt: "AMD AX-02 Redstone banking over tropical coastline in vertical-scrolling shmup view."
        },
        {
          src: "aerial-combat/assets/stages/stage3.webp",
          label: "Stage 03 · River Valley Raid",
          alt: "NVIDIA NV-09 Blackwell engaging a river warship with an isometric bombing reticle."
        },
        {
          src: "aerial-combat/assets/stages/stage4.webp",
          label: "Stage 04 · Crimson Afterburner",
          alt: "Supersonic behind-the-aircraft sunset canyon chase with glowing plasma fire."
        },
        {
          src: "aerial-combat/assets/stages/stage5.webp",
          label: "Stage 05 · Ace of Silicon",
          alt: "True 3D free-flying dogfight above tropical islands with an enemy fighter exploding in the sky."
        }
      ]
    },
    {
      id: "cyber-circuit",
      titleLine1: "Cyber",
      titleLine2: "Circuit",
      shortTitle: "Cyber Circuit",
      genre: "Arcade Racing",
      accent: "#efff4d",
      accentGlow: "rgba(239, 255, 77, 0.42)",
      cover: "../artwork/key-art/cyber-circuit-grid.webp",
      coverAlt: "Intel, AMD and NVIDIA stand with their blue, red and green race cars on the Cyber Circuit starting grid.",
      specs: ["3 Courses · 5.4 km", "3 Custom Cars", "WebGL 2", "Touch, Tilt & Keyboard"],
      description:
        "Race as Intel, AMD or NVIDIA on three 5.4 km courses. Dodge traffic along Sunset Coast, weave through Redrock Canyon and climb Aurora Pass.",
      playUrl: "cyber-circuit/",
      secondaryActions: [
        { label: "3D Garage", href: "cyber-circuit/garage/" },
        { label: "How it's made", href: "cyber-circuit/tutorial/" },
        { label: "Key Art", href: "../artwork/key-art/#cyber-circuit-gp" }
      ],
      mediaHeading: "Screenshots",
      screenshots: [
        {
          src: "cyber-circuit/race.jpg",
          label: "Sunset Coast",
          alt: "AMD chases Intel and NVIDIA past palm trees on Sunset Coast."
        },
        {
          src: "cyber-circuit/canyon.jpg",
          label: "Redrock Canyon",
          alt: "Intel racing past cacti and sandstone mesas in Redrock Canyon."
        },
        {
          src: "cyber-circuit/aurora.jpg",
          label: "Aurora Pass",
          alt: "NVIDIA on a snowy mountain road under the northern lights in Aurora Pass."
        },
        {
          src: "cyber-circuit/drivers.jpg",
          label: "Driver Selection",
          alt: "Cyber Circuit driver selection with AMD and the red AX-02 Redstone."
        }
      ]
    },
    {
      id: "overclock-versus",
      titleLine1: "Overclock",
      titleLine2: "Versus",
      shortTitle: "Overclock Versus",
      genre: "2 on 2 Mecha Arena",
      accent: "#ff8a3d",
      accentGlow: "rgba(255, 138, 61, 0.42)",
      cover: "overclock-versus/assets/cover.webp",
      coverAlt: "The four mechs face the viewer in a green city at night: AMD leaps with two glowing katanas, Intel aims a rifle, NVIDIA and TSMC stand behind them.",
      specs: ["4 Mechs", "4 Arenas + Boss", "WebGL 2", "Keyboard, Gamepad & Touch"],
      description:
        "Pilot the giant robot of AMD, Intel, NVIDIA or TSMC in two-on-two arena battles. Boost, step out of homing shots, chain melee hits and overclock for the finisher before your team's 6000 cost runs out.",
      playUrl: "overclock-versus/",
      secondaryActions: [
        { label: "Hangar", href: "overclock-versus/hangar/" },
        { label: "How it's built", href: "overclock-versus/hangar/?view=build" }
      ],
      mediaHeading: "Screenshots",
      screenshots: [
        {
          src: "overclock-versus/assets/shots/citadel.webp",
          label: "Sapphire Citadel",
          alt: "Intel's Blue Empress hits AMD's Crimson Challenger in front of blue castle towers."
        },
        {
          src: "overclock-versus/assets/shots/foundry.webp",
          label: "Redstone Foundry",
          alt: "AMD's Crimson Challenger overclocks while chasing TSMC's Quiet Queenmaker through a red canyon foundry."
        },
        {
          src: "overclock-versus/assets/shots/datacenter.webp",
          label: "Emerald Core",
          alt: "NVIDIA's Emerald Queen swings its green blade in a night city of server blocks."
        },
        {
          src: "overclock-versus/assets/shots/colossus.webp",
          label: "Final Round · Colossus",
          alt: "TSMC and AMD fight a giant green NVIDIA mech in the last arcade round."
        },
        {
          src: "overclock-versus/assets/shots/select.webp",
          label: "Frame selection",
          alt: "Frame selection with AMD's Crimson Challenger, its stats and its weapons."
        },
        {
          src: "overclock-versus/assets/shots/hangar.webp",
          label: "Hangar",
          alt: "Intel's Blue Empress in the hangar with its armour pulled apart so the inner frame shows."
        },
        {
          src: "overclock-versus/assets/shots/build.webp",
          label: "Hangar · How it is built",
          alt: "The texture step of the build: paint climbs up Intel's grey mech beside its unfolded paint sheet."
        }
      ]
    }
  ];

  const PLAY_ICON = `<svg width="16" height="18" viewBox="0 0 16 18" aria-hidden="true"><path d="M1 1v16l14-8z" fill="currentColor"/></svg>`;
  const EXTERNAL_ICON = `<svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><path d="M2 14 14 2M3 2h11v11" stroke="currentColor" stroke-width="2" fill="none"/></svg>`;

  const shelfEl = document.getElementById("game-shelf");
  const counterEl = document.getElementById("shelf-counter");
  const prevBtn = document.getElementById("prev-game");
  const nextBtn = document.getElementById("next-game");

  const backdropA = document.getElementById("backdrop-a");
  const backdropB = document.getElementById("backdrop-b");
  let activeBackdrop = backdropA;
  let inactiveBackdrop = backdropB;

  const hubEl = document.getElementById("game-hub");
  const genreEl = document.getElementById("game-genre");
  const specsEl = document.getElementById("game-specs");
  const titleEl = document.getElementById("game-title");
  const descEl = document.getElementById("game-description");
  const actionsEl = document.getElementById("game-actions");
  const mediaHeadingEl = document.getElementById("media-heading");
  const mediaCountEl = document.getElementById("media-count");
  const screenshotsEl = document.getElementById("game-screenshots");

  const lightbox = document.getElementById("lightbox");
  const lightboxImg = document.getElementById("lightbox-img");
  const lightboxCaption = document.getElementById("lightbox-caption");
  const lightboxClose = document.getElementById("lightbox-close");
  const lightboxPrev = document.getElementById("lightbox-prev");
  const lightboxNext = document.getElementById("lightbox-next");

  let selectedIndex = 0;
  let lightboxIndex = 0;

  // Build game tiles in the horizontal shelf
  const tiles = GAMES.map((game, index) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "game-tile";
    btn.id = `tab-${game.id}`;
    btn.setAttribute("role", "tab");
    btn.setAttribute("aria-controls", "game-hub");
    btn.setAttribute("aria-selected", "false");
    btn.dataset.index = String(index);
    btn.style.setProperty("--tile-accent", game.accent);
    btn.style.setProperty("--tile-glow", game.accentGlow);

    btn.innerHTML = `
      <span class="tile-art">
        <img src="${game.cover}" alt="${game.coverAlt}" loading="${index === 0 ? "eager" : "lazy"}">
        <span class="tile-shine" aria-hidden="true"></span>
      </span>
      <span class="tile-meta">
        <span class="tile-title">${game.shortTitle}</span>
        <span class="tile-genre">${game.genre}</span>
      </span>
    `;

    btn.addEventListener("click", () => {
      if (index === selectedIndex) {
        btn.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
        return;
      }
      selectGame(index, { scroll: true, updateHash: true });
    });

    btn.addEventListener("dblclick", () => {
      window.location.href = game.playUrl;
    });

    shelfEl.appendChild(btn);
    return btn;
  });

  function formatCounter(index) {
    const cur = String(index + 1).padStart(2, "0");
    const total = String(GAMES.length).padStart(2, "0");
    return `${cur} / ${total}`;
  }

  function swapBackdrop(src) {
    if (activeBackdrop.getAttribute("src") === src) return;
    inactiveBackdrop.src = src;
    inactiveBackdrop.classList.add("is-active");
    activeBackdrop.classList.remove("is-active");
    const temp = activeBackdrop;
    activeBackdrop = inactiveBackdrop;
    inactiveBackdrop = temp;
  }

  function renderDetails(game) {
    hubEl.setAttribute("aria-labelledby", `tab-${game.id}`);
    genreEl.textContent = game.genre;

    specsEl.innerHTML = "";
    for (const spec of game.specs) {
      const li = document.createElement("li");
      li.textContent = spec;
      specsEl.appendChild(li);
    }

    titleEl.innerHTML = `${game.titleLine1} <span>${game.titleLine2}</span>`;
    descEl.textContent = game.description;

    actionsEl.innerHTML = "";
    const playLink = document.createElement("a");
    playLink.className = "play";
    playLink.href = game.playUrl;
    playLink.innerHTML = `${PLAY_ICON} Play Now`;
    actionsEl.appendChild(playLink);

    for (const action of game.secondaryActions) {
      const link = document.createElement("a");
      link.className = "secondary-btn";
      link.href = action.href;
      link.innerHTML = `${action.label} ${EXTERNAL_ICON}`;
      actionsEl.appendChild(link);
    }

    mediaHeadingEl.textContent = game.mediaHeading;
    mediaCountEl.textContent = `${game.screenshots.length} items`;

    screenshotsEl.innerHTML = "";
    game.screenshots.forEach((shot, i) => {
      const link = document.createElement("a");
      link.className = "shot-card";
      link.href = shot.src;
      link.innerHTML = `
        <span class="shot-thumb">
          <img src="${shot.src}" alt="${shot.alt}" loading="lazy">
        </span>
        <span class="shot-label">${shot.label}</span>
      `;
      link.addEventListener("click", (event) => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        openLightbox(i);
      });
      screenshotsEl.appendChild(link);
    });

    // Subtle re-trigger animation on the hub panel
    hubEl.classList.remove("is-switching");
    void hubEl.offsetWidth;
    hubEl.classList.add("is-switching");
  }

  function selectGame(index, { scroll = true, updateHash = false, focusTile = false } = {}) {
    const wrapped = ((index % GAMES.length) + GAMES.length) % GAMES.length;
    selectedIndex = wrapped;
    const game = GAMES[wrapped];

    document.documentElement.style.setProperty("--accent", game.accent);
    document.documentElement.style.setProperty("--accent-glow", game.accentGlow);

    tiles.forEach((tile, i) => {
      const isSelected = i === wrapped;
      tile.setAttribute("aria-selected", isSelected ? "true" : "false");
      tile.tabIndex = isSelected ? 0 : -1;
      tile.classList.toggle("is-selected", isSelected);
    });

    counterEl.textContent = formatCounter(wrapped);
    swapBackdrop(game.cover);
    renderDetails(game);

    if (scroll) {
      tiles[wrapped].scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
    }
    if (focusTile) {
      tiles[wrapped].focus({ preventScroll: true });
    }
    if (updateHash && window.history && window.history.replaceState) {
      window.history.replaceState(null, "", `#${game.id}`);
    }
  }

  function openLightbox(index) {
    const shots = GAMES[selectedIndex].screenshots;
    if (!lightbox.showModal || !shots.length) return;
    lightboxIndex = ((index % shots.length) + shots.length) % shots.length;
    updateLightbox();
    if (!lightbox.open) lightbox.showModal();
  }

  function updateLightbox() {
    const shots = GAMES[selectedIndex].screenshots;
    const shot = shots[lightboxIndex];
    lightboxImg.src = shot.src;
    lightboxImg.alt = shot.alt;
    lightboxCaption.textContent = `${shot.label} (${lightboxIndex + 1} / ${shots.length})`;
  }

  prevBtn.addEventListener("click", () => selectGame(selectedIndex - 1, { scroll: true, updateHash: true }));
  nextBtn.addEventListener("click", () => selectGame(selectedIndex + 1, { scroll: true, updateHash: true }));

  // Lightbox controls
  lightboxClose.addEventListener("click", () => lightbox.close());
  lightboxPrev.addEventListener("click", () => openLightbox(lightboxIndex - 1));
  lightboxNext.addEventListener("click", () => openLightbox(lightboxIndex + 1));
  lightbox.addEventListener("click", (event) => {
    if (event.target === lightbox) lightbox.close();
  });

  // Console-style keyboard navigation
  document.addEventListener("keydown", (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const tag = document.activeElement && document.activeElement.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

    if (lightbox.open) {
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        openLightbox(lightboxIndex - 1);
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        openLightbox(lightboxIndex + 1);
      }
      return;
    }

    if (event.key === "ArrowLeft" || event.key === "a" || event.key === "A") {
      event.preventDefault();
      selectGame(selectedIndex - 1, { scroll: true, updateHash: true, focusTile: true });
    } else if (event.key === "ArrowRight" || event.key === "d" || event.key === "D") {
      event.preventDefault();
      selectGame(selectedIndex + 1, { scroll: true, updateHash: true, focusTile: true });
    } else if (event.key === "Home") {
      event.preventDefault();
      selectGame(0, { scroll: true, updateHash: true, focusTile: true });
    } else if (event.key === "End") {
      event.preventDefault();
      selectGame(GAMES.length - 1, { scroll: true, updateHash: true, focusTile: true });
    } else if (event.key === "Enter" && document.activeElement && document.activeElement.classList.contains("game-tile")) {
      event.preventDefault();
      window.location.href = GAMES[selectedIndex].playUrl;
    }
  });

  // Allow horizontal scrolling with mouse wheel over the shelf
  shelfEl.addEventListener("wheel", (event) => {
    if (Math.abs(event.deltaY) > Math.abs(event.deltaX)) {
      shelfEl.scrollLeft += event.deltaY;
      event.preventDefault();
    }
  }, { passive: false });

  // Respect URL hash on initial load (e.g. #aerial-combat)
  const initialHash = window.location.hash.replace(/^#/, "");
  const initialIndex = Math.max(0, GAMES.findIndex((g) => g.id === initialHash));
  selectGame(initialIndex, { scroll: false, updateHash: false });
})();
