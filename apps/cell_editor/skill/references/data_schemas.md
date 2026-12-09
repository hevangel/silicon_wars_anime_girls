# Data Schemas (`xs.json`, `sheet.json`, `project.json`, `script.json`)

## 1. `xs.json` (Exposure Sheet)

```json
{
  "fps": 24,
  "dur": 30.0,
  "img": {
    "plate_empty": [0, 0],
    "screen_orig": [613, 209],
    "c_keyS": [65, 161],
    "c_keyR": [1170, 195],
    "h_keyR": [1263, 333]
  },
  "frames": [
    ["screen_orig", ["keyS", "keyR"]],
    ["screen_orig", ["keyS", "keyR"]]
  ]
}
```

- `img`: Map from asset key (loaded from `<assetBase><key>.webp`) to `[offsetX, offsetY]` in master canvas coordinates (`1672×941` by default).
- `frames`: Array of length `round(dur * fps)`. Each entry is `[screenKey, [char0Cel, char1Cel, ...]]`. Character cel names omit the `c_` / `h_` prefix; the compositor prepends `celPrefix` (default `"c_"`).

## 2. `sheet.json` (X-Sheet Visualizer Data)

```json
{
  "envS": [0.0, 0.0, 0.614, 0.494],
  "envR": [0.0, 0.0, 0.0, 0.0],
  "mS": "cchhoohhccbbbb",
  "mR": "cccccccccccccc",
  "pS": "kkkkkiiiikkkkk",
  "pR": "kkkkkkkkkkkkkk"
}
```

- `env*`: Array of floats in `[0.0, 1.0]`, one per frame (normalized RMS voice amplitude).
- `m*`: String of length `num_frames`:
  - `c` = closed mouth
  - `h` = half-open mouth
  - `o` = wide-open mouth
  - `b` = blink (eyes closed, mouth closed)
- `p*`: String of length `num_frames`:
  - `k` = key pose
  - `i` = in-between transition cel

## 3. Cel Naming Conventions

| Suffix / Prefix | Meaning |
| --- | --- |
| `plate_<name>` | Full-canvas RGB background plate (`offset [0, 0]`) |
| `screen_<name>` | Perspective-warped RGBA monitor/HUD overlay |
| `c_<pose>` | Base key pose cel (closed mouth, or open if listed in `defaultOpenPoses`) |
| `c_<pose>__m_half` | Half-open mouth variant (exact same bbox as `c_<pose>`) |
| `c_<pose>__m_open` | Open mouth variant (exact same bbox as `c_<pose>`) |
| `c_<pose>__m_closed` | Closed mouth variant (used when base pose is open-mouthed) |
| `c_<pose>__blink` | Blink variant (eyes closed, mouth closed) |
| `c_ib_<pose>_<pct>` | In-between cel (e.g. `c_ib_Rpt_33`, `c_ib_Rpt_67`) |
| `h_<same_as_cel>` | Optional isolated garment mask for live `hue-rotate()` recoloring |

## 4. `project.json` (Studio App Manifest)

See [`apps/cell_editor/projects/manzai/project.json`](../../projects/manzai/project.json) for a complete working example. Key fields:
- `assetBase`, `xsheetUrl`, `sheetUrl`, `audioUrl`: Relative URLs resolved against `project.json`.
- `canvas`: `{ width, height, viewportWidth, viewportHeight }`.
- `plates`: Array of `{ key, name, filter: { b, s, h } }`.
- `characters`: Array of `{ id, slot, label, sheetEnv, sheetMouth, sheetPose, waveColor, celPrefix, hueMaskPrefix, anchor, behindProps, attachedProps, poses, defaultOpenPoses }`.
- `stamps`: Draggable prop stamps `{ id, key, label, hint, defaultPos, maxCount }`.
- `photography`: `{ bloom: { enabled, blurPx, brightness, contrast, alpha }, vignette: { enabled, innerRatio, outerRatio, color } }`.
- `lines`: Array of `[startSec, subtitleText]`.
