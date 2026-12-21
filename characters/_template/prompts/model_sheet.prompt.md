# Model sheet prompt template

**Output:** `characters/<id>/character_sheet.png` · landscape 3:2 (1536 x 1024 for the Compute Triad, 1920 x 1280 later)

**Inputs**

| Image | File | Role |
|---|---|---|
| Image 1 | The design source: a cropped poster figure, an earlier card, or a previous sheet | Identity and costume blueprint |
| Image 2 | [model_sheet_layout.png](../layout/model_sheet_layout.png) | Layout and chrome only. Always this file, never another character's sheet |

Intel's sheet came from the Compute Triad poster alone. AMD's came from its earlier painted card alone. Nvidia's added Intel's sheet as a layout reference. With the blank guide, the model can't borrow another character's hair, costume, or colors. Do not substitute another sheet: the accepted sheets differ in background, frame, nameplate and logos because that part was never locked.

**Size:** 1920 x 1280 for every new sheet (the earlier 1536 x 1024 sheets stay as they are).

**Note:** Facial expression references live on the dedicated **expression sheet** (`expressions.png`), not on the model sheet. The model sheet's lower-left band holds a separated flat-lay breakdown of the character's clothing and accessories.

## Locked sheet chrome (do not edit per character)

Paste this block into every model-sheet prompt unchanged, in place of {{SHEET_CHROME_BLOCK}}.

> **SHEET CHROME (locked):** Warm off-white paper background (#F4F1EC) for the whole sheet, never gray or tinted. A thin charcoal outer frame with a fine gold inner hairline on all four sides, the same on every character. **TITLE LOCKUP (locked, identical on the model, chibi and expression sheets):** at the top left, left-aligned, exactly four elements in this order. (1) The company's real logo, about the height of the name, immediately to the left of (2) the company name in large dark serif capitals. Beneath them, (3) the character's canonical title from roster.json in smaller dark serif capitals, and (4) the sub-title "SILICON WARS" in small, letter-spaced gold-gray serif capitals, set inside the bottom gold rule (rule, text, rule) instead of on its own line. A short gold rule with a centered diamond sits above the group, and the bottom rule ends in a small gold diamond at each end. No tagline and no other text in the lockup. **Wordmark exception (locked):** if the company's logo already spells the full company name (IBM, Oracle, Intel, Google, Samsung and similar), draw only the logo, at the same visual size as the logo-plus-name pair, and do not draw the name a second time. The lockup is then logo, title, sub-title. Use a symbol-only logo (Apple, Nvidia and similar) with the name beside it as in (1) and (2). Record which form each character uses in `continuity.yaml`. Each view label sits on a small dark charcoal plaque with cream capitals and a short gold rule on each side. A thin gold divider with a small centered diamond separates the turnarounds from the bottom band. On the lower left, draw a neatly spaced flat-lay breakdown of the character's separated garments, belts/straps, and accessories directly on the paper—no boxes, bubbles, overlapping clutter, or extra labels. On the lower right, separated by a thin vertical gold line, draw the palette strip as a row of six plain square swatches with no title or captions. **LOGO RULE (locked):** no company logo, emblem or brand mark except the one in the title lockup and those that are part of the costume or props described above; no other header logo, no logo in the frame, labels or palette, no watermark, tagline or marketing copy. **ON-CHARACTER LOGO (required):** Give the character at least one recognizable company logo or wordmark on a garment or worn accessory. Use the real mark or the character's approved period version. Preserve its exact design, color, side, and placement. Render it in the main figure and each view where that part of the outfit is visible. Use the angle and crop to show it on the card and on the expression sheet's standing figure. A header mark or a logo on a detached prop does not satisfy this requirement.

Fill each `{{FIELD}}`, delete the bracketed notes, and paste the result into the character's `character_sheet.prompt.md`.

---

Create a polished landscape 3:2 anime character model sheet for {{NAME_UPPER}}, {{TITLE_UPPER}}, {{AGE_PHRASE}} in Silicon Wars. Image 1 is {{IDENTITY_SOURCE}} and the strict identity and costume blueprint. Image 2 is a layout guide ONLY: follow its arrangement of nameplate, four standing views, lower-left separated outfit and accessory breakdown, and lower-right palette strip, but do not draw its gray mannequins, placeholder bars, or empty plaques. Preserve {{FACE}}, and {{HAIR}}. Her full costume, identical in every view: {{COSTUME}}. {{VIEW_NOTES}} Put four complete standing turnarounds in a row on a pale neutral background, feet and {{TOPMOST_FEATURE}} fully in frame with comfortable outer margins: FRONT, THREE-QUARTER, SIDE, BACK, all at the same scale and baseline, with the same hairstyle, accessories, costume construction, and proportions in every angle. Keep every turnaround face—including the THREE-QUARTER view—calm, level, neutral, and expressionless (no smirk, smile, or tilted-head attitude); facial expression references belong on the expression sheet. {{BUILD}}, about seven and a half head-heights tall. Below the gold diamond divider, replace any facial close-ups on the lower left with a neatly arranged, separated flat-lay breakdown of ALL clothing items, straps/belts, and worn accessories{{ALWAYS_ON}}: {{ITEM_BREAKDOWN}}. Draw each item individually and cleanly spaced directly on the warm off-white paper with no boxes or extra text. On the lower right, separated by a thin vertical gold line, place a compact palette strip in {{PALETTE}}. {{SHEET_CHROME_BLOCK}} Use only the text "{{NAME_UPPER}}" (omitted when the logo already spells it), "{{TITLE_UPPER}}", "SILICON WARS", "FRONT", "THREE-QUARTER", "SIDE", and "BACK". Crisp high-end manga linework and detailed cel shading matching Image 1. Give the figures and separated items room to breathe and enough separation for individual crops. Keep the sheet free of other characters and scenery.

---

## Fields

| Field | Example (from the accepted sheets) |
|---|---|
| `{{AGE_PHRASE}}` | "an adult woman"; "a 30-year-old woman" |
| `{{IDENTITY_SOURCE}}` | "the original Compute Triad painting. Use only Intel, the crowned woman on the FAR LEFT,"; "her approved reference card" |
| `{{FACE}}` | "her poised, mature face, sapphire eyes" |
| `{{HAIR}}` | "long, voluminous flowing hair in unmistakably pale icy sky blue from roots through tips" |
| `{{COSTUME}}` | One sentence listing every garment, its color, and every accessory, head to boots |
| `{{VIEW_NOTES}}` | Items that appear only in some views. Microsoft: "In the FRONT and THREE-QUARTER views she holds a white coffee mug." Name what the BACK view must not show (a badge or pendant that hangs in front). Empty if none |
| `{{TOPMOST_FEATURE}}` | "crown tips", "hair", "ponytail", "bun" |
| `{{BUILD}}` | "Draw her tall and slender"; Nvidia: "a statuesque, visibly powerful heavyweight athlete with broad shoulders" |
| `{{ALWAYS_ON}}` | ", keeping always-worn items like glasses and earrings clearly included" |
| `{{ITEM_BREAKDOWN}}` | Grouped list of every separated garment, strap/belt, modular piece, accessory, and footwear item shown on the lower left. TSMC: "tunic, pencil skirt, silver belt, wine-red sash, round silver glasses, wafer-die hairpin with wine-red tassel, jeweler's loupe on chain, white surgical mask, white gloves, pearl ankle boots". AMD: "off-shoulder cropped jacket, black crop top with AMD logo, cargo trousers, gold-buckled waist belt with red straps, modular chiplet hip plate, shoulder harness, headphones, diamond drop earrings, braided hair tie, fingerless gloves, chunky combat boots" |
| `{{PALETTE}}` | "emerald, jade, charcoal and black" |
| `{{SHEET_CHROME_BLOCK}}` | The locked SHEET CHROME and LOGO RULE paragraph above, pasted verbatim. Not a per-character field. The `{{COSTUME}}` sentence must name the mark, garment or accessory, color, and wearer-side placement. Copy the placement into the character's continuity file. |

## Known failure modes

- Garbled or extra text, such as "EXPRESSALETTE:" on Microsoft's first take. Keep the label whitelist exact.
- Front-only accessories drawn on the back view.
- Expressive smirks or tilted heads sneaking into the `THREE-QUARTER` turnaround—keep all four turnarounds neutral and expressionless.
- Missing small accessories in the lower-left flat-lay (earrings, hair ornaments, chains, harness straps, or pouches). List every item explicitly in `{{ITEM_BREAKDOWN}}`.
- Short, stocky figures after a reframing pass. Keep the head-height phrase, and supply an earlier sheet as a proportion reference if it recurs.
- Crowns, buns, or boots cropped at the edge. That is why `{{TOPMOST_FEATURE}}` is named.
- If a dense costume fails in one pass, split it: turnarounds only, then an extension pass for the lower-left item breakdown and palette, then a reframing pass.
- Frame, nameplate, background and logo drift. Before 2026-11-08 these were free, so some sheets got gray backgrounds, no frame, or a big company logo header. Do not reintroduce them.
- The lockup logo is redrawn wrongly or invented. Supply the company logo as an extra input image (Image 3, used for the lockup logo only) and say so in the prompt.
