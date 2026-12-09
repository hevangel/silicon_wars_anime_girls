# Prompt Recipes for Limited Cel-Animation Assets

Use these structured templates when generating plates, key poses, mouth variants, and in-betweens so all layers composite cleanly without jitter or style mismatch.

## 1. Master Empty Background Plate (`plate_empty.png`)

- **Canvas:** 16:9 (`1672×941` or `1920×1080`, then scaled cleanly).
- **Rules:** NO people, NO text on screens, locked camera angle, painterly gouache/Makoto Shinkai/Ghibli-adjacent anime background art (background is painterly; characters are crisp cel-shaded).
- **Template:**
  > Hand-painted anime background art, interior of [ROOM DESCRIPTION], warm sunset light through left window, wooden desk spanning bottom foreground, blank dark-slate computer monitor centered on desk (solid flat dark blue screen, completely empty, no UI), bookshelves and warm desk lamp in background. Completely empty room, NO people, NO characters, NO chairs in foreground. Rich painterly gouache brushwork, warm cinematic lighting, 16:9 widescreen.

## 2. Lighting Variants (`plate_rain.png`, `plate_snow.png`, `plate_spring.png`)

- **Method:** Image-to-image / edit-image from `plate_empty.png` with **strict layout preservation**.
- **Template:**
  > Keep the exact room layout, camera angle, desk, monitor position, and furniture pixel-identical to the reference image. Change ONLY the weather outside the window and the interior lighting mood to [rainy blue night with raindrops on glass / bright cool snowy morning / crisp spring noon sunlight]. Keep the monitor screen flat dark matte and keep the room completely empty with NO people.

## 3. Character Key Poses (`c_<pose>.png`)

- **Rules:**
  - Crisp anime cel-shading (clean dark-brown/warm-black lineart, 2-tone shadow blocks, zero painterly blur).
  - Match the exact lighting direction of the master plate (e.g., warm rim light from the left window).
  - Generate on a **flat solid `#00FF00` chroma-key green background** (or transparent PNG if supported) so `pack_cels.py --chroma-key 00ff00` isolates clean edges.
  - Keep character scale, eye-line, and seat anchor consistent across all poses of the same character.
- **Template:**
  > Anime cel animation key frame of [CHARACTER DESCRIPTION matching character reference card], [POSE & EXPRESSION, e.g., seated in side profile facing right, hands on keyboard, neutral expression, mouth closed]. Clean thin ink lineart, crisp 2-tone cel shading, warm rim lighting from the left. Isolated on a completely flat solid #00FF00 bright green background, no drop shadow on background, no props outside silhouette.

## 4. Mouth & Blink Variants (`__m_half`, `__m_open`, `__blink`)

- **Critical Rule:** NEVER generate from scratch! Always **edit / inpaint ONLY the mouth (or eyes)** of the accepted key pose image (`c_<pose>.png`) while locking every other pixel.
  - `__m_half`: "Edit ONLY the mouth to be slightly open (half-open speaking shape). Keep hair, eyes, head angle, body, clothing, and background 100% pixel-identical."
  - `__m_open`: "Edit ONLY the mouth to be wide open mid-vowel ('ah' shape) showing slight tongue/teeth. Keep everything else 100% pixel-identical."
  - `__blink`: "Edit ONLY the eyes to be gently closed in a natural blink, mouth closed. Keep everything else 100% pixel-identical."

## 5. In-Between Cels (`c_ib_<pose>_50.png` or `_33` / `_67`)

- **Method:** Provide BOTH the start pose (`pose A`) and target pose (`pose B`) as image references.
- **Template:**
  > Anime cel animation in-between frame (中割り) exactly [50% / 33% / 67%] between Image 1 (start pose) and Image 2 (end pose). Smoothly interpolate arm, hand, and head posture along a natural arc while keeping character design, clothing, line weight, cel-shading colors, and flat #00FF00 green background identical to both references.
