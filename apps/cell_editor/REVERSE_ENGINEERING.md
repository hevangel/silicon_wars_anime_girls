# Reverse Engineering: 漫才セル編集室 (Manzai Cel Editing Room)

Source: `https://claude.ai/artifact/1U9xCuEQXGuXWwcisF9bq1`  
Downloaded offline mirror: [`site/index.html`](site/index.html)

---

## 1. High-Level Architecture

The artifact is a **zero-dependency HTML5 Canvas + CSS 3D Multiplane Compositor** running at **24 fps** over a **30.0-second** (`720`-frame) two-character comedy dialogue (*manzai*).

Rather than rendering a baked video file, every frame is composited live in the browser from **90 pre-rendered WebP assets** (4.39 MB total) + **1 audio track** (`voice.mp3`, 601 KB) driven by two compact JSON tables:

- `xs.json` (34 KB) — the **Exposure Sheet (X-sheet / タイムシート)**: maps every frame `0..719` to `[screenKey, [editorCel, clientCel]]` and stores tight-crop `[x, y]` offsets for all 90 images.
- `sheet.json` (18 KB) — the **Timeline Visualizer Data**: per-frame normalized voice envelopes (`envS`, `envR`), mouth/blink states (`mS`, `mR`), and key/in-between markers (`pS`, `pR`).

Because controls (3D explode, background lighting, client scale, hoodie hue, editor X position, dropped cat stamps) only modify *how* each layer is drawn — never *which* cel is selected — **lip-sync and timing stay 100% locked to the voice** during live manipulation.

---

## 2. Asset Inventory & Compression Strategy (90 WebP Files, 4.39 MB)

Master composition space: **`1672 × 941`** (16:9), rendered into a `1340 × 754` CSS viewport scaled responsively via `ResizeObserver`.

| Category | Count | Naming Pattern | Dimensions / Notes |
| --- | ---: | --- | --- |
| **Background Plates** | 4 | `plate_empty`, `plate_rain`, `plate_snow`, `plate_spring` | `1672×941` RGB (`offset [0, 0]`). Painted interior with **no characters** and a flat dark-blue matte monitor screen. |
| **Monitor Screens** | 3 | `screen_orig`, `screen_big`, `screen_small` | `481×297` RGBA (`offset [613, 209]`). Code-rendered NLE timeline + telop warped to the monitor quad, composited at `alpha = 0.9`. |
| **Props & Furniture** | 4 | `chair`, `chairS`, `desk`, `cat` | Separated furniture lets characters scale/slide cleanly (`chair` scales with Client; `chairS`+`desk` slide with Editor). `cat` (`175×126`) is a draggable stamp. |
| **Editor Cels (S)** | 23 | `c_keyS`, `c_S_<pose>`, `__m_half`, `__m_open`, `__m_closed`, `__blink`, `__after`, `c_ib_S*` | Tight-cropped RGBA (`~638–896 × 759–780`). 5 key poses (`keyS`, `S_polite2`, `S_deadpan`, `S_turn`, `S_tsk2`) + 5 in-betweens. |
| **Client Cels (R)** | 28 | `c_keyR`, `c_R_<pose>`, `__m_half`, `__m_open`, `__blink`, `c_ib_R*` | Tight-cropped RGBA (`~414–639 × 723–748`). 5 key poses (`keyR`, `R_point`, `R_toobig`, `R_hmm`, `R_delight`) + 13 in-betweens. |
| **Hoodie Hue Masks** | 28 | `h_<same_name_as_client_cel>` | 1:1 companion RGBA cutouts of **only the client's mustard hoodie** (`~315–475 × 343–415`). Drawn over `c_<pose>` with `hue-rotate(H deg)` only when `hue > 0.5°`. |

### Key Optimization: Shared Bounding Boxes per Pose
All mouth/blink variants of a single pose share the **exact same tight crop offset and pixel dimensions**:
- `c_R_delight`, `c_R_delight__m_half`, `c_R_delight__m_open` → all `offset=[1170, 208]`, `size=414×733`.
- `c_S_deadpan`, `__blink`, `__m_half`, `__m_open` → all `offset=[65, 161]`, `size=896×780`.

This guarantees **zero sub-pixel jitter** when swapping mouth shapes or blinks.

---

## 3. Layer Stack & Compositing Order (Back → Front)

Each layer owns its own `1672×941` `<canvas>` inside a `transform-style: preserve-3d` `#stack`:

1. **`bg`** — Background plate (`plate_empty` etc.), cross-faded over `250ms` using smoothstep `u*u*(3 - 2*u)` when switched.
2. **`screen`** — Monitor screen cel at `globalAlpha = 0.9`.
3. **`chair`** — Client's chair, transformed with Client's scale around anchor `(1430, 900)` + background lighting filter.
4. **`client`** — Client cel `c_<cR>` + optional hoodie mask `h_<cR>` with `hue-rotate(S.hue)`, scaled around `(1430, 900)` + lighting filter.
5. **`editor`** — `chairS` → `desk` → `c_<cS>` drawn in order, translated by `(S.eX, 0)` + lighting filter.
6. **`cat`** — Interactive dropped stamps (up to 12) with 180ms spring pop-in `z = 0.85 + 0.15*k + 0.06*sin(π*k)` + lighting filter.

### 3D Explode View (Multiplane Camera)
When the `explode` slider `e ∈ [0, 1]` increases:
- Stack transform: `translate(40e, 46e) translateZ(-260e) rotateX((11 + pitch)*e) rotateY((-34 + yaw)*e) scale(1 - 0.3e)`.
- Each layer `i` spreads along Z: `translateZ((i - 2.5) * 165 * e)`.
- Flat photography post-processing fades out smoothly: `post = 1 - min(1, e * 3)`.

---

## 4. Photography Pass (`撮影`)

Traditional anime *satsuei* (compositing & optical photography) is replicated in three lightweight steps:

1. **Environmental Color Grade (`FILT`)** applied to all foreground layers so they match the active background plate:
   - `plate_empty` (夕方 / Evening): `brightness(1.00) saturate(1.00) hue-rotate(0deg)`
   - `plate_rain` (雨の夜 / Rainy Night): `brightness(0.62) saturate(0.78) hue-rotate(-14deg)`
   - `plate_snow` (雪の朝 / Snow Morning): `brightness(1.00) saturate(0.74) hue-rotate(-10deg)`
   - `plate_spring` (春の昼 / Spring Noon): `brightness(1.07) saturate(0.96) hue-rotate(0deg)`
2. **Diffusion Bloom (`#glow`, `mix-blend-mode: screen`)**:
   - Flattens visible layers into an `836×470` (half-res) offscreen canvas `tmp`.
   - Draws `tmp` onto `#glow` with `filter = 'blur(5px) brightness(0.85) contrast(1.9)'` and `globalAlpha = 0.2`.
   - Emulates an optical Black Pro-Mist / *tōkakō* (透過光) highlight bloom.
3. **Warm Vignette (`#vig`)**:
   - Pre-baked radial gradient from `rgba(0,0,0,0)` at `0.45 * VH` to `rgba(20,8,0,0.3)` at `0.95 * VH`.

---

## 5. Timing, Lip-Sync & 2-Frame Hold (`2コマ打ち`)

Quantitative analysis of all `720` frames in `xs.json` and `sheet.json`:

- **Strict 2s Cadence (`2コマ打ち`)**:
  - Editor cel changes: **122 / 122** occur on **even** frame indices (`f % 2 == 0`).
  - Client cel changes: **101 / 101** occur on **even** frame indices (`f % 2 == 0`).
  - Every drawing is held for a multiple of 2 frames (`2, 4, 6, ...`), yielding authentic 12 drawings/sec TV anime cadence on a 24fps clock.
- **Voice → Mouth Mapping**:
  - Separate TTS tracks (Gemini TTS for Editor, ElevenLabs for Client) yield normalized per-frame envelopes `envS`, `envR ∈ [0, 1]`.
  - Measured mean envelopes by mouth state:
    - `c` (closed): mean `0.01–0.03`
    - `h` (half-open): mean `0.22–0.34`
    - `o` (open): mean `0.46–0.47`
    - `b` (blink): inserted only when `env == 0.0`, held for **4 or 6 frames** (`1/6–1/4 sec`).
- **In-Between Transitions (`ib_*`)**:
  - Major pose changes insert **1 to 3 in-between cels**, each held for **2 frames** (e.g., `ib_Rpt_33` → `ib_Rpt_67`, or `ib_Rtb_25` → `ib_Rtb_50` → `ib_Rtb_75`), creating snappy limited-animation arcs without needing 24 unique drawings per second.
- **Asset Budget Efficiency**:
  - Only **10 key poses** total (5 per character) + **18 in-betweens** + mouth/blink swaps = **51 character cels** drive a full **30-second, 720-frame** animated scene!
