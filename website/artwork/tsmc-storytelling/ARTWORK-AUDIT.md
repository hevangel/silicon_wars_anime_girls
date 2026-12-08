# TSMC Storytelling Course — Visual Artwork Audit

**Date:** 2026-12-03  
**Scope:** Full visual inspection of all **6 control plates** (`C00`–`C05`) and all **313 unique generated study plates** across **25 lessons / 80 groups** (plus spot-checks of the 20 reused plate slots) in `website/artwork/tsmc-storytelling/`.  
**Data Validator:** `tools/validate_storytelling.py` passed (`VALID: 25 lessons, 80 groups, 337 published plates (20 of them reuse), 0 pending, 6 controls`). All findings below are visual, continuity, anatomy, framing, or teaching-cue defects.

---

## Executive Summary

| Module | Lessons | Inspected | CRITICAL (Must Regen) | MODERATE (Should Regen) | Clean PASS |
| :--- | :--- | :---: | :---: | :---: | :---: |
| **M1 — The face** | `l01`–`l05` | 73 | 7 | 14 | 52 |
| **M2 — The body** | `l06`–`l08` | 46 | 2 | 5 | 39 |
| **M3 — People together** | `l09`–`l11` | 35 | 6 | 6 | 23 |
| **M4 — Signs, scenes & symbols** | `l12`–`l16` | 72 | 7 | 7 | 58 |
| **M5 — Stories** | `l17`–`l20` | 52 | 8 | 10 | 34 |
| **M6 — Semantic experiments** | `l21`–`l25` | 39* | 5 | 5 | 29 |
| **Total** | **25 lessons** | **317*** | **35** | **47** | **235** |

*\*Includes `C00` and `C04` directly displayed in `l23` (so 313 generated study plates + 4 control/reuse references = 100% coverage). All 15 hand/gesture plates in `l07` passed 5-finger anatomy checks, and all `l25` quiz plates have zero unwanted/giveaway text.*

---

## Systemic Failure Modes (Guidance for Muse)

Before regenerating individual plates, watch out for these recurring generation traps:

1. **Double surgical mask on chest lanyard (6 plates):** `l04-g02-v01`, `l06-g01-v01`, `l06-g03-v01`, `l06-g03-v05`, `l11-g03-v02`, `l16-g03-v02`. The model merges "lowered surgical mask" + "loupe on silver chain" into a second white mask dangling from chains across her chest. Specify *only one lowered mask tucked at the collar, and a single silver chain holding the round black-and-silver optical loupe (no mask on chest)*.
2. **Impossible 180° spine/torso twist in C03 (3 plates):** `l10-g02-v03`, `l10-g02-v04`, `l10-g03-v04`. Upper torso turns 180° while hips/skirt/chair remain facing the table. Rotate the chair and full body together, or turn only the head/shoulders naturally.
3. **Standing-inside-chair clipping in C03 (2 plates):** `l21-g05-v03`, `l25-g07-v02`. When making TSMC or ASML stand up from C03, explicitly push or slide the wicker chair back behind her so her skirt and legs never clip through the chair seat/armrest.
4. **Sequence envelope magically re-sealing or duplicating (6 plates):** `l17-g01-v06`, `l17-g01-v07`, `l17-g01-v08`, `l18-g02-v03`, `l18-g02-v04`, `l20-g03-v04`. Anchoring on `C04` causes the intact red-wax-sealed envelope to reappear on the table after TSMC has already opened it. Explicitly specify *opened, empty envelope with unsealed flap (no intact red wax seal)*.
5. **Phantom disembodied hands entering C01 bust frames (3 plates):** `l01-g01-v03`, `l12-g01-v05`, `l12-g02-v01`. Explicitly forbid hands in frame on C01 bust plates.
6. **Framing / background drift from control (9 plates):** `l01-g02-v03`, `l03-g03-v05`, `l04-g05-v04`, `l12-g02-v06`, `l13-g01-v03`, `l16-g01-v06`, `l19-g02-v01`, `l19-g02-v06`, `l20-g03-v03`. Lock camera distance, crop, and backdrop color strictly to the group control.
7. **C00 profile lock (3 plates):** `l05-g03-v02`, `l21-g04-v02`, `l22-g01-v02`. TSMC stays locked facing right toward the blank wall instead of turning toward the left window.
8. **Cross-lesson ripple effects:**
   - Regenerating **`l06-g01-v01`** automatically fixes its two reused appearances in **`l21-g02-v02`** and **`l25-g01-v01`**.
   - Regenerating **`l08-g03-v02`** (removing the glowing magic orb so it is a plain matte ball thrown with her right arm) means **`l12-g03`** (`v01`–`v06`, which currently build manga motion marks on top of the glowing-orb `l08-g03-v02`) should either stay intentionally decoupled or be refreshed to match.

### Controls Note (`C00`–`C05`)
No control regeneration is recommended (since 300+ downstream plates anchor on them), but note two minor control quirks:
- **`C01`** (`art/controls/c01.webp`): Omits TSMC's red `tsmc` chest wordmark (consistent across all C01 bust plates).
- **`C04`** (`art/controls/c04.webp`): Alt text in `storytelling.json` says *"holding a sealed cream envelope"*, whereas the image shows the sealed envelope resting on the table (update alt text rather than regenerating `C04`).

---

## Priority 1 — CRITICAL (Must Regenerate: 35 plates)

### Module 1 — The face (`l01`–`l05`) — 7 Critical

1. **`l01-g01-v01` — Inner brow raise** (`art/l01/l01-g01/1.webp`)
   - **What's wrong:** Brows form a gentle rounded arch curving *downward* at the inner ends instead of peaking upward (`/ \`), making it nearly indistinguishable from C01 and `l01-g01-v02`. Faint forehead lines are also drawn on top of her hair bangs.
   - **Regen note:** Peak only the *inner* ends of both brows clearly upward over the nose bridge (outer tails low/flat), keep eyes/mouth/head strictly neutral like C01, and do not draw lines over her bangs.

2. **`l01-g04-v03` — Chin raise** (`art/l01/l01-g04/3.webp`)
   - **What's wrong:** Misinterprets FACS chin raise (AU17: mentalis pushing lower lip up) as tilting the entire head backward with chin in the air, distorting the jawline and duplicating Pride (`l03-g01-v03`).
   - **Regen note:** Keep head strictly level and frontal matching C01; activate only the chin pad to push the lower lip upward into a tense slight pout with subtle chin-pad tension.

3. **`l01-g04-v04` — Lip stretch** (`art/l01/l01-g04/4.webp`)
   - **What's wrong:** Shows a pleasant upward smile nearly identical to sibling `l01-g04-v01` (Lip corner pull), failing to show horizontal lip stretching (AU20).
   - **Regen note:** Pull both mouth corners straight *horizontally* outward in a flat, taut, slightly strained line (no upward smile curve), keeping brows and eyes neutral like C01.

4. **`l03-g03-v05` — Anxiety** (`art/l03/l03-g03/5.webp`)
   - **What's wrong:** Severe framing, background, and prop break vs C01: camera zooms into a tight face/collar close-up, background shifts to bright off-white, and the loupe is clipped at the bottom and turns into a wafer-grid disc.
   - **Regen note:** Lock strictly to C01 bust framing (head, shoulders, full clear-glass loupe on silver chain) and warm-gray backdrop while keeping the anxious expression.

5. **`l04-g01-v01` — Irritation** (`art/l04/l04-g01/1.webp`)
   - **What's wrong:** Breaks the anger intensity ladder (`v01` → `v02` → `v03`). Shows a heavy brow furrow, under-eye creases, and an asymmetric snarl/grimace that looks as harsh as `l04-g01-v02` (Controlled anger).
   - **Regen note:** Keep mouth completely neutral/relaxed and eyes natural; add only a subtle inward pinch/tension of the inner brows so `v01` is clearly milder than `v02`.

6. **`l04-g05-v04` — Concealed anger** (`art/l04/l04-g05/4.webp`)
   - **What's wrong:** Severe framing and background drift vs C01 and `l04-g05` plates 1–3: zoomed in ~30%, loupe completely cropped out, background drifted to bright cream/off-white.
   - **Regen note:** Lock to C01's exact 1:1 bust framing (full loupe visible) and warm-gray backdrop; show firmly pressed near-neutral lips, subtle jaw clench, and slightly narrowed/cold eyes.

7. **`l05-g03-v02` — Look outside** (`art/l05/l05-g03/2.webp`)
   - **What's wrong:** Fails the cue and duplicates `l05-g03-v04`. The café window is behind her to the left, yet she stares straight right at the blank interior wall (~99% identical to `l05-g03-v04` Lost in thought).
   - **Regen note:** Keep C00 café geometry, seated torso, and cup fixed, but turn her head and gaze back/left toward the café window so she is clearly looking outside.

---

### Module 2 — The body (`l06`–`l08`) — 2 Critical

8. **`l08-g03-v02` — Action** (`art/l08/l08-g03/2.webp`)
   - **What's wrong:** Two major continuity breaks from `l08-g03-v01`: (1) renders a glowing golden magic orb with sparkles instead of the plain matte pale ball ("light ball" misread as luminous); (2) `v01` winds up with her **right** arm, but `v02` throws with her **left** arm.
   - **Regen note:** Match `l08-g03-v01`'s exact plain matte pale ball (no glow/sparkles/magic). Extend her **right** arm forward/across toward viewer's right releasing the ball from her open right hand, matching C02 framing and floor.

9. **`l08-g03-v03` — Follow-through** (`art/l08/l08-g03/3.webp`)
   - **What's wrong:** Her right arm reaches straight out to viewer's *left* (looking left) instead of sweeping across her torso after throwing right; C02's warm-gray studio wall/baseboard and floor grid also vanish into a flat lighter gradient.
   - **Regen note:** Restore C02's exact wall, baseboard, and floor grid. Show her right throwing arm swept across the front of her torso toward her left hip (open empty hand, no ball in frame) following through from a left-to-right throw.

---

### Module 3 — People together (`l09`–`l11`) — 6 Critical

10. **`l09-g01-v04` — Support** (`art/l09/l09-g01/4.webp`)
    - **What's wrong:** TSMC's arm stretches unnaturally across the entire table like a rigid pole, with an exposed bare-skin forearm gap between her sleeve cuff and glove; her hand hovers in mid-air in front of ASML's chest instead of resting on ASML's shoulder.
    - **Regen note:** Bring TSMC's chair/torso closer or lean her warmly toward ASML so her arm has natural length, no bare wrist gap, and her white-gloved hand clearly rests on ASML's shoulder.

11. **`l10-g01-v03` — Distant** (`art/l10/l10-g01/3.webp`)
    - **What's wrong:** Fails the proxemics distance ladder: chairs and bodies sit at almost the exact same distance as `l10-g01-v02` (Conversational) / C03, with TSMC's knees tucked under the table and ASML's hands resting on the tabletop.
    - **Regen note:** Pull both café chairs unmistakably far apart toward the left and right edges of the wide frame (hands off the table, knees well clear) leaving a conspicuous empty gap between both characters and the table.

12. **`l10-g02-v03` — Back to back** (`art/l10/l10-g02/3.webp`)
    - **What's wrong:** Severe impossible 180° spine/waist twist on **both** characters: upper torsos face away from camera (TSMC's loupe hangs down her back; ASML's `ASML` sleeve text splits across both sleeves), while hips, skirts, legs, and chairs still face each other across the table.
    - **Regen note:** Rotate both chairs and full seated bodies (hips, legs, skirts, torsos, heads) cleanly outward so TSMC faces left and ASML faces right, genuinely back-to-back with TSMC's loupe on her front.

13. **`l10-g02-v04` — Unequal orientation** (`art/l10/l10-g02/4.webp`)
    - **What's wrong:** Severe impossible 180° waist twist on ASML: her chest, bodice, tulip brooch, and head face right toward her chair backrest while her apron, legs, and chair remain facing left toward the table.
    - **Regen note:** Rotate ASML's chair and full body together (or use a natural 45°–90° three-quarter turn away from TSMC) so head, torso, hips, and legs align anatomically.

14. **`l10-g03-v04` — Disengagement** (`art/l10/l10-g03/4.webp`)
    - **What's wrong:** Same impossible 180° torso twist on ASML (chest facing backrest while legs and left hand on table face left), plus the group's required silicon wafer on the tabletop is missing (reverted to C03's pastry saucer).
    - **Regen note:** Keep both torsos naturally seated facing the table (with the silicon wafer visible in the center of the tabletop) and turn only their heads/gazes away in opposite directions (TSMC looking left out the window, ASML turning her head right over her shoulder).

15. **`l11-g03-v02` — Happy face sad body** (`art/l11/l11-g03/2.webp`)
    - **What's wrong:** Major costume hallucination: TSMC's round loupe is replaced by a second white surgical mask dangling from two silver chains across her chest (while her lowered mask is also at her collar). Shoulders remain squared like C02 rather than visibly slumped.
    - **Regen note:** Restore her single silver chain and round metallic loupe on her chest (no chest mask), and visibly slump/droop her shoulders and upper posture while keeping a small polite smile on her face (C02 2:3 full-body framing).

---

### Module 4 — Signs, scenes & symbols (`l12`–`l16`) — 7 Critical

16. **`l12-g01-v05` — Sparkle** (`art/l12/l12-g01/5.webp`)
    - **What's wrong:** Two anatomically impossible extra gloved hands pop up at the bottom-left and bottom-right corners while her sleeves still hang straight down at her sides.
    - **Regen note:** Lock strictly to C01 bust pixels with arms straight down out of frame (no hands anywhere in frame); add only the small star-shaped sparkles around her face.

17. **`l12-g02-v01` — Light bulb** (`art/l12/l12-g02/1.webp`)
    - **What's wrong:** Same phantom-hands defect: two disembodied gloved hands appear at the bottom-left and bottom-right corners in front of her straight-down sleeves.
    - **Regen note:** Lock strictly to C01 bust pixels with no hands in frame; keep only the clean glowing manga light bulb floating above her head.

18. **`l13-g01-v05` — Expectant** (`art/l13/l13-g01/5.webp`)
    - **What's wrong:** Missing core visual cue (*"watching an empty seat with untouched cup"*): there is **no empty chair/seat** on the right side of the table—only a blank wall—making it read almost identically to `l13-g01-v02` (Lonely).
    - **Regen note:** Keep C00 framing and daylight; add a matching empty woven café chair opposite TSMC on the right side of the table with an untouched teacup facing that seat while TSMC looks expectantly toward it.

19. **`l15-g01-v05` — Broken chain** (`art/l15/l15-g01/5.webp`)
    - **What's wrong:** Multiple disconnected chain links float in mid-air beneath both chains; her canonical chest loupe is missing and attached instead to the bottom of the broken chain in her right hand.
    - **Regen note:** Keep her canonical round loupe on its silver lanyard on her chest. Show her holding two cleanly separated lengths of chain (one in each gloved hand) with a clear gap and no floating links.

20. **`l16-g01-v06` — Understatement** (`art/l16/l16-g01/6.webp`)
    - **What's wrong:** Violates C05 control framing and plain studio stage: renders as a waist-up medium shot inside a bright lab/office room with background tables and doors, and omits her red `tsmc` chest wordmark.
    - **Regen note:** Regenerate on the plain warm-gray C05 studio stage with a full head-to-toe standing figure (boots, floor, canonical `tsmc` chest logo) beside a large plain studio table holding one tiny microchip.

21. **`l16-g02-v05` — Visual pun** (`art/l16/l16-g02/5.webp`)
    - **What's wrong:** Fails the visual pun (*"a ceramic cup with a literal silicon chip missing from its rim"*). She holds a tiny cup down by her thigh with a dark square sitting *inside* it—at reading size it looks like a teabag/smudge.
    - **Regen note:** Have her hold a larger, higher-contrast ceramic cup at chest/waist height with a crisp rectangular silicon-chip-shaped notch visibly missing from its rim (optionally holding the matching silicon chip in her other hand right beside the gap).

22. **`l16-g03-v02` — Foundation** (`art/l16/l16-g03/2.webp`)
    - **What's wrong:** Double-mask hallucination: her round loupe is replaced by a white surgical mask dangling mid-chest from her lanyard. The "tower of chips" on the wafer by her boots is also tiny (ankle-height), weakening the metaphor.
    - **Regen note:** Restore her lowered collar mask and round optical loupe on its lanyard. Scale up the circular silicon wafer foundation and tall stacked chip tower beside her (knee-to-waist height) on the C05 stage.

---

### Module 5 — Stories (`l17`–`l20`) — 8 Critical

23. **`l17-g01-v05` — Reaction** (`art/l17/l17-g01/5.webp`)
    - **What's wrong:** Severe prop continuity break: the coin-sized wafer pulled from the envelope in `v04` inflates into a giant dinner-plate-sized wafer on the table, and the opened envelope vanishes completely.
    - **Regen note:** Keep the same small wafer from `v04` (in TSMC's hand or beside the visibly opened, empty envelope on the table) while TSMC stares at it in surprise.

24. **`l17-g01-v06` — Decision** (`art/l17/l17-g01/6.webp`)
    - **What's wrong:** Severe prop continuity break: the envelope magically reappears **sealed** with an intact red wax seal on the table (after being opened in `v04`), and the wafer in her hands is ~4× larger than in `v04`.
    - **Regen note:** Have TSMC hold the same small wafer from `v04` while glancing toward the closed door; keep the envelope on the table visibly **opened and empty** (no intact wax seal).

25. **`l17-g01-v07` — Resolution** (`art/l17/l17-g01/7.webp`)
    - **What's wrong:** Severe prop continuity break: the compact rugged black case from C04/`v01`–`v06` morphs into a huge flat jewelry-style box (which already appears to hold a wafer while she lowers another), and the envelope is still **sealed** with a red wax seal.
    - **Regen note:** Open the same compact black protective case from C04 (matching `v01`–`v06`/`v08`) and show TSMC placing the single small wafer into it; keep the envelope visibly **opened and empty**.

26. **`l18-g02-v03` — Peak** (`art/l18/l18-g02/3.webp`)
    - **What's wrong:** Severe prop duplication: TSMC holds an open envelope while lifting an iridescent wafer, yet a **second sealed envelope** with a red wax seal sits simultaneously on the table (and the open envelope in her hand also has an unbroken seal).
    - **Regen note:** Remove the duplicate envelope from the table completely; show only the single opened envelope in her hand (no intact seal) as she lifts the iridescent wafer out.

27. **`l18-g02-v04` — Release** (`art/l18/l18-g02/4.webp`)
    - **What's wrong:** Severe prop continuity break: the envelope on the table magically re-seals with an intact red wax seal; the compact black case expands into a much larger case that already has a disc inside while she lowers the wafer; the water glass vanishes.
    - **Regen note:** Keep the water glass on the table, keep the envelope visibly **opened and empty** (no wax seal), and use the same compact black case from C04/`v01`–`v03` opened empty as she smiles and sets the single iridescent wafer inside.

28. **`l18-g05-v02` — Reaction** (`art/l18/l18-g05/2.webp`)
    - **What's wrong:** Fails the core lesson cue (*"Reaction cut: close-up TSMC with restrained shock"*): renders a medium two-shot of BOTH TSMC and ASML instead of cutting to a close-up of TSMC alone, and the cracked wafer + table vase vanish while ASML resets to holding her cup.
    - **Regen note:** Render a true medium close-up of **TSMC alone** (preserving screen direction looking right and café daylight), showing restrained shock in her eyes/mouth with ASML out of frame.

29. **`l19-g02-v01` — Mentor** (`art/l19/l19-g02/1.webp`)
    - **What's wrong:** Violates C05 full-body framing lock: crops TSMC's boots at the ankles and crops the apprentice at the knees. Apprentice also has one bare hand and one gloved hand, and TSMC holds her non-pointing hand.
    - **Regen note:** Pull camera back to exact C05 full-body framing (head-to-toe including boots and floor band for both figures, plus a grounded studio table/pedestal). Have TSMC gently guide the apprentice's gloved hand toward the wafer.

30. **`l19-g02-v04` — Creator** (`art/l19/l19-g02/4.webp`)
    - **What's wrong:** Severe physics/object glitch: the black workbench tray holding the tiny circuit sculpture floats in mid-air in front of her skirt with no legs, stand, or support.
    - **Regen note:** Place the circuit sculpture on a slim studio pedestal/table whose legs reach the floor (preserving C05 head-to-toe framing), or have her hold the small base plate in one gloved hand while working with tweezers in the other.

---

### Module 6 — Semantic experiments (`l21`–`l25`) — 5 Critical

31. **`l21-g05-v03` — Vulnerability — the looming presence** (`art/l21/l21-g05/3.webp`)
    - **What's wrong:** Severe furniture-clipping glitch: ASML's navy skirt and lower legs pass straight through the solid wicker chair seat and behind the wooden armrest on the right. She also stands across the table rather than close beside TSMC.
    - **Regen note:** Push/slide the right-hand chair clearly back behind ASML so her standing figure has zero clipping; step ASML slightly closer while keeping her stiff, unsmiling, and no-contact.

32. **`l21-g05-v04` — Vulnerability — the damaged keepsake** (`art/l21/l21-g05/4.webp`)
    - **What's wrong:** Fails the core visual mechanism (*"cracked loupe / damaged keepsake"*): TSMC holds what looks like undamaged white mini binoculars (two cylinders side by side) with no visible crack or broken glass.
    - **Regen note:** Render her canonical **single circular jeweler's loupe** held in both gloved hands, with a clearly visible spiderweb crack across the glass lens and lowered, somber shoulders.

33. **`l22-g02-v03` — Darkness — intimacy** (`art/l22/l22-g02/3.webp`)
    - **What's wrong:** Severe anatomy glitch: TSMC has an extra/detached white-gloved hand hanging limp below her right forearm beneath the table edge while her right arm is already bent forward resting on the table.
    - **Regen note:** Keep the warm overhead lamplight and close leaning posture, ensuring TSMC has only two anatomically coherent arms/hands resting naturally on the table edge (nothing hanging underneath).

34. **`l22-g03-v04` — Empty chair — exclusion** (`art/l22/l22-g03/4.webp`)
    - **What's wrong:** Major furniture/composition glitch: TSMC's chair loses its backrest/armrests (turning into a backless stool) while a mutated double-backrest wicker chair is wedged into the left frame edge. TSMC and ASML also keep silent C03 expressions instead of conversing.
    - **Regen note:** Keep both TSMC's and ASML's complete chairs intact while they lean slightly in conversing warmly; place a clearly separate, intact **third empty café chair** standing apart in the background/midground turned slightly away.

35. **`l25-g07-v02` — Read as intimidation** (`art/l25/l25-g07/2.webp`)
    - **What's wrong:** Severe furniture-clipping glitch: TSMC stands directly inside her left-hand wicker chair, with her skirt and legs passing straight through the solid wicker seat and behind the armrest.
    - **Regen note:** Push the empty left-hand chair back/aside behind TSMC so she stands cleanly in front of it on the floor with zero clipping, preserving her towering stance, diagonal shadow, and ASML leaning back slightly.

---

## Priority 2 — MODERATE (Should Regenerate: 47 plates)

### Module 1 — The face (`l01`–`l05`) — 14 Moderate

1. **`l01-g01-v02` — Outer brow raise** (`art/l01/l01-g01/2.webp`): Cue is too subtle—barely different from C01. Lift the *outer* ends/tails of both brows noticeably higher while keeping inner ends level and eyes/lips neutral.
2. **`l01-g01-v03` — Brow lower** (`art/l01/l01-g01/3.webp`): Two stray white-gloved hands appear at the bottom corners (not in C01). Keep the strong brow furrow but match C01's exact arms-at-sides bust framing with no hands in frame.
3. **`l01-g02-v02` — Cheek raise** (`art/l01/l01-g02/2.webp`): Violates `Fixed` (*"Keep eyebrows and mouth unchanged"*) by adding a distinct wide smile. Keep mouth closed and neutral while clearly lifting upper cheeks and narrowing lower eyelids from below.
4. **`l01-g02-v03` — Lid tighten** (`art/l01/l01-g02/3.webp`): Zoomed out to waist-up, exposing silver belt, red sash, and sleeve cuffs (breaks C01 bust alignment), and lid tightening is subtle. Lock strictly to C01 bust framing (cropping below loupe) and tighten/narrow the eyelids slightly more clearly.
5. **`l01-g04-v05` — Lip press** (`art/l01/l01-g04/5.webp`): Virtually indistinguishable from neutral C01. Press upper and lower lips firmly inward and flat into a visibly compressed horizontal line with subtle corner/chin tension.
6. **`l02-g03-v03` — Confusion** (`art/l02/l02-g03/3.webp`): Contradicts cue (*"uneven brows and small uncertain mouth"*)—both brows are symmetrically raised like Sadness. Make brows clearly *asymmetrical* (one raised/arched, one lowered/knitted) with a small uncertain mouth.
7. **`l03-g03-v04` — Determination** (`art/l03/l03-g03/4.webp`): Virtually indistinguishable from neutral C01 at reading size. Add clear composed resolve: slightly lowered/straightened brows, steady focused eyes, and firmly set lips (short of Anger).
8. **`l04-g02-v01` — Pleasure** (`art/l04/l04-g02/1.webp`): Double-mask artifact—a second phantom white surgical mask hangs across her upper chest over the loupe chain. Keep the gentle slight smile while restoring only the single tucked collar mask and clean loupe chain.
9. **`l04-g05-v01` — Polite smile** (`art/l04/l04-g05/1.webp`): Eyes look warm/calm rather than tense, reading as a genuine mild smile instead of a masked polite smile (plus oversized ear-loop mask). Pair a polite closed-lip smile with visibly tense, unsmiling eyes (tightened lower lids, stiff brows).
10. **`l04-g05-v02` — Forced confidence** (`art/l04/l04-g05/2.webp`): Angry downward V-furrow over a tight smile reads as smugness/hostility rather than *"uneasy brows"*. Pair a firm composed smile with apprehensive/uneasy brows (slight inner-brow lift/tension and worried eyes).
11. **`l05-g01-v03` — Look up** (`art/l05/l05-g01/3.webp`): Violates `Fixed: Head fixed frontally; move only pupils`—chin/head pitches noticeably upward, encroaching on `l05-g02-v01` (Chin up). Lock head pitch strictly to C01 and shift only the pupils upward.
12. **`l05-g01-v05` — Look away** (`art/l05/l05-g01/5.webp`): Nearly indistinguishable from `l05-g01-v02` (Look right). Keep head fixed frontally to C01, but differentiate as a subtle down-and-sideward avert or slightly unfocused off-axis gaze avoiding eye contact.
13. **`l05-g02-v03` — Head tilt** (`art/l05/l05-g02/3.webp`): Conflates lateral head tilt (roll) with a three-quarter yaw turn, chin-up pitch, torso rotation, and faint smile, blurring the contrast with `v04` (Three-quarter turn). Isolate pure lateral head tilt (~12–15° roll toward one shoulder) with frontal neutral face and fixed shoulders.
14. **`l05-g03-v03` — Watch entrance** (`art/l05/l05-g03/3.webp`): Strains neck ~160° into a left profile staring out the left window (colliding with `v02` Look outside). Turn head/eyes alertly toward the off-frame café entrance on image right / front-right past the table, keeping seated torso fixed.

### Module 2 — The body (`l06`–`l08`) — 5 Moderate

15. **`l06-g01-v01` — Confident** (`art/l06/l06-g01/1.webp`) *(also reused in `l21-g02-v02` & `l25-g01-v01`)*: Double-mask hallucination replaces the round loupe on her chain with a second mask on her chest; posture is nearly identical to C02. Restore the canonical round loupe on a single silver chain and give a clearer open-chest, shoulders-back poised stance.
16. **`l06-g02-v04` — Startled** (`art/l06/l06-g02/4.webp`): Violates group's *"Neutral face"* rule with an exaggerated wide-eyed, open-mouthed shock face while torso stays upright without backward recoil. Keep a neutral/slightly alert face and convey *Startled* through body recoil (leaning back, shoulders hiked, elbows/hands flinching up/inward).
17. **`l06-g03-v01` — Exhausted** (`art/l06/l06-g03/1.webp`): Double-mask hallucination adds an extra mask on a second chain across her stomach/belt; shoulders/arms barely droop vs C02. Remove extra mask/chain and make shoulders visibly slumped, torso sunken, head lowered, and arms heavy/drooping.
18. **`l06-g03-v05` — Dejected** (`art/l06/l06-g03/5.webp`): Double-mask hallucination strings an extra mask onto the loupe chain across her chest; shoulders barely drop vs C02. Remove the chest mask and drop/round her shoulders more visibly alongside the lowered head.
19. **`l07-g03-v05` — Hand over heart** (`art/l07/l07-g03/5.webp`): Missing canonical silver chain and round loupe on her chest (hand anatomy itself is clean). Preserve the exact 5-finger gesture while restoring the silver chain and loupe.

### Module 3 — People together (`l09`–`l11`) — 6 Moderate

20. **`l09-g02-v01` — Rivalry** (`art/l09/l09-g02/1.webp`): Confusing/extra-looking gloved hand dangles beneath TSMC's right wrist against her hip while her right hand rests on the table, and ASML is missing her white gloves (bare hands). Cleanly place both of TSMC's gloved hands and restore ASML's white gloves.
21. **`l09-g02-v03` — Distrust** (`art/l09/l09-g02/3.webp`): Cue too subtle—TSMC merely reaches casually toward her latte cup in near-C03 neutral profile. Have one character pull her cup protectively closer with a curled arm, angle her head slightly away, and shoot a clear suspicious side-eye glance.
22. **`l09-g03-v02` — Deference** (`art/l09/l09-g03/2.webp`): Almost pixel-identical to C03 except ASML's mouth is slightly open. Give ASML an active explaining hand gesture and upright speaking posture while TSMC visibly defers (attentive slight head tilt, hands neatly folded).
23. **`l10-g03-v01` — Mutual gaze** (`art/l10/l10-g03/1.webp`): Breaks group's `Fixed` (*"Same wafer on tabletop"*): tabletop shows C03's pastry saucer instead of the silicon wafer in `v02`/`v03`. Keep mutual gaze and place a clearly visible silicon wafer in the center of the tabletop matching `v03`.
24. **`l11-g01-v02` — Reluctant thanks** (`art/l11/l11-g01/2.webp`): Cue too subtle—TSMC's small smile and relaxed C03 posture read as calm/pleasant rather than strained/reluctant. Visibly stiffen/raise her shoulders, tighten her lips into a forced polite smile with slight brow tension, and press her gloved hands stiffly in her lap.
25. **`l11-g02-v02` — Uncomfortable smile** (`art/l11/l11-g02/2.webp`): ASML is missing her canonical white gloves (bare hands on table), and TSMC's subtle withdrawal could read slightly clearer. Restore ASML's white gloves and have TSMC lean slightly farther back with guarded shoulders while keeping her small polite smile.

### Module 4 — Signs, scenes & symbols (`l12`–`l16`) — 7 Moderate

26. **`l12-g02-v06` — Ellipsis** (`art/l12/l12-g02/6.webp`): Background drifted from C01's warm-gray to bright off-white/cream (jarring next to `v01`–`v05`), and the three dots are faint. Restore C01's exact warm-gray backdrop and render three clearly legible dark-gray/outlined manga ellipsis dots.
27. **`l12-g03-v06` — Focus rays** (`art/l12/l12-g03/6.webp`): Missing canonical silver chain and circular loupe on her chest (present in `v01`–`v05`). Restore the chain and loupe while keeping the strong converging focus rays.
28. **`l13-g01-v03` — Uneasy** (`art/l13/l13-g01/3.webp`): Camera zoomed in ~20–25% vs C00 and sibling plates, cropping her bottom boot and chair legs. Match C00's exact wide camera distance while keeping the sealed envelope and guarded gaze.
29. **`l13-g02-v04` — Memory** (`art/l13/l13-g02/4.webp`): Duplicate loupe/chain artifact dangles over the table edge in front of the water glass while TSMC already wears her loupe (plus a stray crumpled cloth). Remove the duplicate loupe and stray cloth; keep only the old framed photograph beside her cup.
30. **`l15-g01-v02` — Scales** (`art/l15/l15-g01/2.webp`): The vertical center post of the brass scales fuses upward into her chest loupe/lanyard while both hands grip the crossbeam ends (breaking fulcrum physics). Have her hold the scales naturally by the top central ring with one hand, clearly separated from her chest loupe.
31. **`l15-g01-v03` — Key** (`art/l15/l15-g01/3.webp`): Her chest loupe shrinks into a tiny metal bead/nub rather than the canonical round black-ringed optical loupe. Preserve the clean key-and-box staging while restoring the full round loupe.
32. **`l16-g03-v01` — Bridge** (`art/l16/l16-g03/1.webp`): Contradicts cue (*"TSMC supports a bridge carrying miniature chips"*): she stands passively with arms at her sides while a knee-high wooden bridge stands independently behind her and clips behind her skirt. Show TSMC actively supporting the center span of a waist-high miniature bridge with her gloved hands as miniature chips cross it.

### Module 5 — Stories (`l17`–`l20`) — 10 Moderate

33. **`l17-g01-v08` — Aftermath** (`art/l17/l17-g01/8.webp`): Envelope on table is still **sealed** with an intact red wax seal after being opened in `v04` (plus slightly garbled chest logo `"ISMC"`). Replace with an opened/empty envelope (or remove it) and keep clean `tsmc` text.
34. **`l18-g01-v03` — Peak** (`art/l18/l18-g01/3.webp`): White cup and saucer fall off the **far-right** edge of the table even though the cup sat and tipped on the **left** edge in `v01`–`v02`, and her open book vanishes. Have the cup fall off the **left** edge with tea arcing down and keep the book in her lap/hand.
35. **`l18-g03-v01` — A1** (`art/l18/l18-g03/1.webp`): Weakened cue (*"companion looks away"*)—ASML looks straight across at TSMC in her exact C03 gaze. Turn ASML's head/gaze clearly away (right or down) while TSMC writes on the left.
36. **`l18-g05-v03` — Response** (`art/l18/l18-g05/3.webp`): The cracked grey wafer from `v01` morphs into an intact golden wafer on a black pedestal stand. Place the same **cracked grey wafer** flat on the center plate/table as TSMC reaches gently toward it.
37. **`l19-g01-v04` — Fantasy** (`art/l19/l19-g01/4.webp`): In *"One envelope six genres"*, the luminous seedling sprouts from a dirt mound on the table while the envelope itself disappears. Keep the opened cream envelope on the table and have the luminous seedling emerge directly from inside it.
38. **`l19-g02-v05` — Trickster** (`art/l19/l19-g02/5.webp`): TSMC stands blank-faced holding a mug at shoulder height while a chip toy sits far away on the floor by her boots. Use a grounded studio side table (C05 full-body framing) where TSMC leans slightly with a subtle playful smirk, lifting/sliding a cup aside to reveal the hidden toy right behind/under it.
39. **`l19-g02-v06` — Ruler** (`art/l19/l19-g02/6.webp`): Crops TSMC's boots at the ankles and crops the bottom of the table legs, breaking C05's full-figure-with-floor-band framing. Pull camera back slightly so full white boots, table legs, and floor band are visible.
40. **`l20-g01-v02` — Body only** (`art/l20/l20-g01/2.webp`): Contradicts cue (*"leans toward entrance with neutral face"*)—TSMC leans back turning left toward the window, holding her cup awkwardly behind the backrest. Keep neutral face and cup on table/chest, and lean her torso noticeably **forward** toward the right/entrance.
41. **`l20-g03-v03` — Decision** (`art/l20/l20-g03/3.webp`): Unrequested tight medium zoom breaks C04's fixed wide framing, omits ASML (who just entered in `v02`), closes the door, and makes garbled chest text (`ISMC`/`tSHC`) prominent. Keep C04 wide framing with ASML present on the right holding the cracked wafer while TSMC opens the envelope to reveal the replacement wafer; fix `tsmc` text.
42. **`l20-g03-v04` — Resolution** (`art/l20/l20-g03/4.webp`): Envelope on table magically re-seals with an intact red wax seal after being opened in `v03`. Show the envelope visibly **opened and empty** while TSMC and ASML smile with relief exchanging the replacement wafer.

### Module 6 — Semantic experiments (`l21`–`l25`) — 5 Moderate

43. **`l21-g02-v01` — Authority — low camera angle** (`art/l21/l21-g02/1.webp`): Camera height/perspective barely changes from C02 (reads more like a chin-up tilt than a low angle). Keep TSMC's head/chin neutral like C02 and clearly lower the camera horizon (below waist/knee height) so floor lines converge upward.
44. **`l21-g04-v02` — Hope — first light** (`art/l21/l21-g04/2.webp`): Fails *"as TSMC turns toward it"*—warm sunrise enters from the left window, but TSMC stays locked in C00 right-facing profile staring at the wall. Keep sunrise lighting and turn TSMC's head/shoulders left toward the glowing window with a quiet hopeful expression.
45. **`l22-g01-v02` — Red — danger** (`art/l22/l22-g01/2.webp`): Same C00 pose lock—despite red emergency glow and smoke outside the left window, TSMC faces right calmly holding her teacup. Set her cup down, turn her head/gaze back toward the red-lit window, and give her a visibly tense, guarded posture.
46. **`l24-g01-v02` — Psychological thriller** (`art/l24/l24-g01/2.webp`): Intent shift is too subtle—both characters keep near-neutral C03 expressions looking across at each other. Have TSMC look down sharply/warily at the folded note with tense brows and pulled-back hands while ASML leans slightly in with a guarded sidelong glance toward the window.
47. **`l24-g01-v05` — Story about grief** (`art/l24/l24-g01/5.webp`): Misses the Observe cue (*"ASML's hand resting near TSMC's in quiet support"*) and adds a cluttered extra latte cup in the middle of the table. Keep only the two cups (one untouched), place TSMC's gloved hand quietly on the table as she looks down in sorrow, and have ASML reach her gloved hand across to rest near TSMC's.

---

## Optional MINOR Notes (Counted as PASS — No Regen Required)

These plates pass visual inspection and teach their lesson cleanly; listed only for optional polish:
- **M1:** `l02-g01-v01`/`v02` (Amusement vs Joy smiles quite close, differentiated mainly by eye crinkle); `l02-g03-v02` (Interest cue subtle); `l03-g02-v03` (Envy slight 3/4 turn, allowed by group rule); `l04-g04-v03` (Grief inner brows slightly flatter than `v02` despite clear tears); `l05-g03-v01` (cup held slightly lower than `v02`–`v04`).
- **M2:** `l06-g02-v02` (belt hidden under crossed forearm); `l08-g01-v02` (grips teacup by top rim); `l08-g01-v05` (loupe slightly binocular-shaped); `l08-g02-v03` (upper torso/hair slightly stiff during jump).
- **M3:** `l09-g03-v03` (Equality very close to C03); `l10-g02-v02` (café window flipped left→right); `l10-g03-v02` (wafer on saucer smaller than `v03`).
- **M4:** `l12-g01-v02` (two anger veins instead of one); `l12-g02-v04` (shock rays read slightly soft/halo-like); `l12-g03-v05` (omits the glowing spark from `l08-g03-v02`); `l13-g02-v01` (no unused cup on opposite tabletop); `l14-g01-v03` (trophy sits on coffee saucer); `l14-g02-v04` (tiny garbled letters on loupe); `l14-g02-v06` (visitor coat uses TSMC's white/red fabric); `l15-g01-v01` (loupe tangent under hourglass); `l15-g01-v06` & `l16-g01-v01` (flat off-white background instead of textured warm-gray); `l15-g02-v05` (dove perched sideways on vertical cuff); `l16-g01-v02` (white cup low contrast against white tunic).
- **M5:** `l17-g01-v02` (subtle head tilt); `l18-g01-v02` (extra empty saucer at far-right edge; noted deviation on elbow contact is already documented on the page); `l18-g01-v04` (latte/water glass swap, droplets frozen mid-air); `l18-g02-v02` (paper letter peeking from envelope before wafer lift); `l18-g03-v02` (latte swaps to teacup); `l18-g04-v02` (tiny `"ISHTC"` chest text); `l19-g01-v05` (envelope remains sealed); `l19-g01-v06` & `l20-g03-v02` (TSMC stays in C04 pose rather than turning toward door).
- **M6:** `l21-g01-v01`, `l22-g01-v03`, `l22-g02-v01` (loupe slightly binocular-shaped); `l21-g03-v03` & `l21-g04-v03` (tiny garbled `tsmc` chest text); `l24-g01-v03` (twigs peek from behind pancake stack); `l25-g04-v02` (stiffly creased document).
