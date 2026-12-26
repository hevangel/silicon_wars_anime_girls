# Pencil removal (2026-12-25)

- `before/` panels as previously published.
- `gemini/` full Gemini web redraws (`aao web`, one chat per panel, the panel as the only reference).
- `../images/` the published result: only the pencil area of each redraw is pasted onto the original.
- Panels 19 and 28 show no visible pencil and were not edited.
- Panel 7 keeps the hair clip held in her hand.
- The "brass pencil tucked in her hair" clause was removed from `../data.js` and `../prompts.json`.
- Open `index.html` here to compare.

Edit prompt:

> Edit the attached black-and-white manga panel. Make exactly one change: remove the pencil that is stuck in the girl's hair (including its eraser end and tip, on either side of the hair). Fill the area with her natural wavy hair and the existing background, matching the ink linework and screentone. Keep everything else identical: same composition, framing, aspect ratio, face, expression, pose, hair ribbon, clothing, patch lettering, background and panel border. Do not add anything.

## Manga reference sheet

Source: `characters/arm/character_sheet.png`. Two Gemini passes; the second output was used whole (a pixel diff showed changes only at the hair accents and the loose clip).

### 1. Manga redraw (input: colour sheet)

> Redraw the attached character reference sheet in black-and-white Japanese manga style: clean monochrome ink linework and screentone shading only, no colour anywhere, matching a printed manga page. Keep exactly the same layout, aspect ratio, character design, four full-body views (front, three-quarter, side, back), costume detail pieces, title text and labels. The colour swatches become grey screentone swatches. Do not add anything.

### 2. Clip removal (input: result of pass 1)

> Edit the attached black-and-white manga character reference sheet. Make exactly one change: remove the pencil / stick-shaped hair clip that is stuck in the girl's hair in every view where it appears, and also remove the separate matching pencil or clip item shown among the costume detail pieces at the bottom. Fill the hair with natural wavy strands matching the ink linework and screentone, and leave blank paper where the detail item was. Keep the blue ribbon (drawn in grey), and keep everything else identical: layout, aspect ratio, all four figures, faces, clothing, lettering, labels, swatches and borders. Do not add anything.
