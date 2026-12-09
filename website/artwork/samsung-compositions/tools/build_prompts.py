"""Build the 54-composition prompt dataset for Samsung (Silicon Wars) and export JSON + JS data."""

from __future__ import annotations

import json
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
REPO_ROOT = ROOT.parents[2]
IMAGES_DIR = ROOT / "images"
IMAGES_DIR.mkdir(parents=True, exist_ok=True)

CHARACTER_LOCK = (
    "Anime illustration of Samsung from Reference Image 1 (her official character sheet): "
    "an elegant young woman in her mid-20s with sleek straight near-black hair with an indigo sheen, "
    "center-parted and flowing past her waist with sapphire daenggi ribbons at the ends and a plain silver hair stick, "
    "sparkling sapphire eyes, and a poised confident half-smile. Fully clothed in her luminous white and ice-silver "
    "modern Korean hanbok-inspired dress: short white jeogori jacket with wide flowing sapphire-lined sleeves, "
    "pale ice-blue goreum ribbon tied at the chest, full flared chima skirt with glowing sapphire circuit hems, "
    "silver-blue belt, white SAMSUNG shoulder sash, and a gadget-overloaded norigae tassel. "
    "Clean refined anime cel shading, luminous pearl-white and sapphire palette, vertical 2:3 portrait, no text or watermarks. "
    "CRITICAL: Match the exact camera framing and spatial composition of Reference Image 2, and draw the EXACT same "
    "clean thin golden-yellow (and rose-pink focal accent where present) geometric composition guide lines directly "
    "overlaid on top of the finished illustration to visually demonstrate how this composition works."
)

# (id, sheet, vol_en, vol_ja, name_en, name_ja, effect_ja, guide_lines, scene_prompt)
RAW_COMPOSITIONS: list[tuple[int, int, str, str, str, str, str, str, str]] = [
    # Vol.01: 美しく見せる構図 (Beauty & Balance, 1-9)
    (1, 1, "Vol.01 · Beauty & Balance", "美しく見せる構図", "Rule of Thirds", "三分割構図",
     "交点に顔を置くと、和装姿がすっと画面に馴染む",
     "Thin dashed golden-yellow 3×3 rule-of-thirds grid across the frame with a small golden circle marking her eye at the upper-right intersection.",
     "Samsung standing on a sunlit wooden veranda at golden hour, positioned along the right vertical third with her face at the upper-right rule-of-thirds intersection, cherry blossoms and garden softly blurred filling the rest of the frame, three-quarter bust-up view, gentle gaze slightly off-camera."),
    (2, 1, "Vol.01 · Beauty & Balance", "美しく見せる構図", "Bullseye / Center Composition", "日の丸構図",
     "ど真ん中の彼女に、視線が一直線に集まる",
     "A clean golden-yellow circle centered around her face with a tiny golden dot/circle right on her central eye.",
     "Tight bust-up portrait with Samsung's face and shoulders placed dead center of the frame, softly blurred spring garden behind her, direct confident gaze into the camera."),
    (3, 1, "Vol.01 · Beauty & Balance", "美しく見せる構図", "Symmetry Composition", "シンメトリー構図",
     "左右対称の空間が、凛とした美しさを作る",
     "Vertical dashed golden-yellow center symmetry axis from top to bottom plus two dashed converging perspective lines along the corridor floor.",
     "Samsung standing in the exact center of a perfectly symmetrical traditional wooden corridor with mirrored sliding doors on both sides, facing straight toward the camera at the vanishing center."),
    (4, 1, "Vol.01 · Beauty & Balance", "美しく見せる構図", "Triangle Composition", "三角構図",
     "三角の頂点に顔、裾に広がりで安定感が出る",
     "Clean dashed golden-yellow triangle framing her head at the top apex and flaring out to her wide hanbok skirt hem across the bottom base.",
     "Samsung seated gracefully in seiza on tatami at eye level in a bright sunlit hall, her head forming the top apex of a stable triangle while her wide flared white-and-silver hanbok skirt spreads wide across the base."),
    (5, 1, "Vol.01 · Beauty & Balance", "美しく見せる構図", "Golden Spiral", "黄金螺旋構図",
     "渦の流れに乗って、視線が顔へ吸い込まれる",
     "Smooth thin golden-yellow logarithmic Fibonacci spiral sweeping inward from the lower-left edge and curling directly onto her face.",
     "Samsung standing inside a lush green bamboo grove where arching bamboo stalks and a curving path form a natural spiral leading the eye inward to her face at the spiral's focal center, soft filtered light."),
    (6, 1, "Vol.01 · Beauty & Balance", "美しく見せる構図", "Golden Ratio Division", "黄金分割構図",
     "1:1.618の位置に彼女を置く、上品な余りの取り方",
     "Dashed golden-yellow vertical line at ~62% across the frame intersecting a dashed horizontal golden-ratio horizon line, with a small circle on her face.",
     "Wide shot of a serene lakeside garden with cherry blossoms, Samsung standing at the golden-ratio point about 62% across the frame while the distant shoreline rests along the golden horizontal division line."),
    (7, 1, "Vol.01 · Beauty & Balance", "美しく見せる構図", "Diagonal Composition", "対角線構図",
     "斜めの流れが、静かな姿に動きを与える",
     "A single bold dashed golden-yellow diagonal line sweeping from the upper-right corner through her figure down to the lower-left corner.",
     "Samsung standing poised on a wide stone garden staircase, three-quarter view, stone steps and railing sweeping dramatically along a diagonal from upper-right to lower-left."),
    (8, 1, "Vol.01 · Beauty & Balance", "美しく見せる構図", "Asymmetrical Balance", "非対称バランス構図",
     "片側に彼女、片側に空間。抜け感で魅せる",
     "Dashed golden-yellow rectangular bounding box framing Samsung in the lower-right corner against the vast empty pale wall.",
     "Samsung placed in the lower-right portion of the frame inside a large minimalist pale-walled gallery room, leaving generous calm empty space on the left and top for asymmetrical visual balance."),
    (9, 1, "Vol.01 · Beauty & Balance", "美しく見せる構図", "L-Shape Composition", "L字構図",
     "縁側のL字が奥行きを作り、彼女へ視線を運ぶ",
     "Bold solid/dashed golden-yellow L-shaped guide line running vertically down the left pillar/shoji edge and turning horizontally along the bottom veranda floorboards.",
     "Samsung seated gracefully at the inner corner of an L-shaped wooden veranda overlooking lush green foliage, the vertical doorway and horizontal floorboards forming a strong L shape leading directly to her."),

    # Vol.02: 視線を操る構図 (Guiding the Eye, 10-18)
    (10, 2, "Vol.02 · Guiding the Eye", "視線を操る構図", "Vanishing Point", "消失点構図",
     "参道の一点に視線が集まり、彼女が際立つ",
     "Two dashed golden-yellow perspective lines converging from the bottom corners to a small golden focal circle at the distant vanishing point where Samsung stands.",
     "Long straight stone lantern-lined shrine approach path under cherry blossoms converging to a single central vanishing point where Samsung stands poised in the center distance."),
    (11, 2, "Vol.02 · Guiding the Eye", "視線を操る構図", "S-Curve Composition", "S字構図",
     "小道のS字が、視線をゆっくり彼女まで連れていく",
     "Smooth golden-yellow S-shaped curve tracing the winding stone garden path from the bottom foreground all the way up to Samsung.",
     "Winding S-curve stepping-stone path weaving through vivid red autumn maple trees, Samsung standing gracefully near the upper curve of the S where the eye naturally arrives."),
    (12, 2, "Vol.02 · Guiding the Eye", "視線を操る構図", "C-Curve Composition", "C字構図",
     "枝や袖の曲線が彼女を包み、視線を留める",
     "Large smooth golden-yellow C-shaped arc curving from upper-right around the left side and beneath her, opening toward her face.",
     "Bust-up portrait of Samsung framed inside a sweeping C-curve formed by an arching pine branch overhead and her flowing white hanbok sleeve curving below, softly blurred blossoms behind."),
    (13, 2, "Vol.02 · Guiding the Eye", "視線を操る構図", "Picture-Frame Composition", "額縁構図",
     "障子の枠で切り取ると、絵画みたいに彼女が浮く",
     "Clean solid golden-yellow rectangular frame outlining the inner wooden doorway border surrounding Samsung.",
     "Samsung seen through the dark wooden rectangular opening of an open sliding doorway, the doorway edges acting as a natural picture frame around her in the bright sunlit room beyond."),
    (14, 2, "Vol.02 · Guiding the Eye", "視線を操る構図", "Radial Composition", "放射状構図",
     "中心の彼女へ、光も視線も放射状に集まる",
     "Dashed golden-yellow radial spokes fanning outward from a central focal point above her head along the umbrella ribs.",
     "Tight bust-up portrait of Samsung holding an open traditional paper umbrella behind her head, its wooden ribs radiating outward from the center point right above her, looking serenely at the camera."),
    (15, 2, "Vol.02 · Guiding the Eye", "視線を操る構図", "Zigzag Composition", "ジグザグ構図",
     "視線が折れるたびに、画面にリズムが生まれる",
     "Dashed golden-yellow zigzag line tracing the angled turns of the wooden plank bridge back and forth across the pond.",
     "Samsung pausing and glancing back on a traditional zigzag wooden yatsuhashi bridge crossing a garden pond under cherry blossoms, the angled bridge planks creating a lively visual rhythm."),
    (16, 2, "Vol.02 · Guiding the Eye", "視線を操る構図", "Repetition / Rhythm", "リピート構図",
     "連なる柱や灯籠の繰り返しが奥行きを作る",
     "Multiple evenly spaced vertical dashed golden-yellow lines aligned with the repeating corridor pillars receding into depth.",
     "Samsung walking gracefully through a long repeating arcade of vermilion shrine pillars and stone lanterns receding into the distance, strong rhythmic vertical repetition."),
    (17, 2, "Vol.02 · Guiding the Eye", "視線を操る構図", "Breaking the Pattern", "パターン崩し構図",
     "規則の中の彼女だけが、ぱっと目に飛び込む",
     "Vertical dashed golden-yellow grid lines marking the rows of identical white lanterns plus a rose-pink circle highlighting Samsung's face breaking the pattern.",
     "Rows of identical glowing white paper lanterns filling the background in a strict regular grid, bust-up view of Samsung standing in front as the striking focal element breaking the uniform pattern."),
    (18, 2, "Vol.02 · Guiding the Eye", "視線を操る構図", "Intersecting Lines (X-Cross)", "交差線構図",
     "交わる線の緊張感が、彼女の静けさを引き立てる",
     "Two dashed golden-yellow diagonal lines forming a large X intersecting right behind her eyes, with a small golden circle at the crossing point.",
     "Calm bust-up portrait of Samsung standing at the exact X-shaped intersection of two strong diagonal bamboo stalks and sunbeams behind her in a quiet bamboo grove."),

    # Vol.03: 洗練されて見える構図 (Minimalism & Refinement, 19-27)
    (19, 3, "Vol.03 · Minimalism & Refinement", "洗練されて見える構図", "Negative Space", "余白構図",
     "空白の多さが、彼女の存在をかえって大きくする",
     "Dashed golden-yellow rectangle outlining Samsung's small figure in the lower-left corner against vast untouched pale negative space.",
     "Vast minimalist composition: Samsung standing small in the lower-left corner of an expansive empty pale-walled tatami hall, 80% of the frame serene calm negative space."),
    (20, 3, "Vol.03 · Minimalism & Refinement", "洗練されて見える構図", "Gaze Lead Room", "視線先余白構図",
     "彼女の目線の先に空間を残すと、想像が膨らむ",
     "Golden-yellow arrow pointing from her eyes toward the right into a dashed golden-yellow rectangle marking the open lead space ahead of her gaze.",
     "Bust-up profile of Samsung seated beside a bright shoji window, positioned on the left looking calmly to the right into generous open negative space in the direction of her gaze."),
    (21, 3, "Vol.03 · Minimalism & Refinement", "洗練されて見える構図", "Edge Placement", "端寄せ構図",
     "端に寄せるほど、残りの空間が物語になる",
     "Dashed golden-yellow vertical box hugging the far-right edge around Samsung, leaving the misty landscape open on the left.",
     "Samsung pushed close to the far-right edge of the frame in a bust-up shot, the wide remaining space on the left filled with soft misty pine trees and tranquil morning fog."),
    (22, 3, "Vol.03 · Minimalism & Refinement", "洗練されて見える構図", "Bottom-Heavy Composition", "下部集中構図",
     "下に重心を置くと、どっしりとした安心感が出る",
     "Horizontal dashed golden-yellow box enclosing the bottom third of the frame where Samsung sits grounded on garden stones.",
     "Samsung seated low in the bottom band of the frame on sunlit garden stones surrounded by low pines, with an expansive calm clear blue sky filling the upper two-thirds above her."),
    (23, 3, "Vol.03 · Minimalism & Refinement", "洗練されて見える構図", "Top-Heavy Composition", "上部集中構図",
     "上の配置は軽やかで、空の広さが気持ちいい",
     "Dashed golden-yellow rectangle enclosing Samsung high in the upper portion of the frame above the wide raked gravel foreground.",
     "Eye-level wide shot across a serene raked white gravel zen garden: Samsung standing gracefully on a raised wooden veranda in the upper band of the frame, expansive raked gravel filling the lower half."),
    (24, 3, "Vol.03 · Minimalism & Refinement", "洗練されて見える構図", "Horizontal Split", "水平分割構図",
     "地平のラインで画面が整い、落ち着いた印象に",
     "Clean solid golden-yellow horizontal line splitting the frame cleanly in half along the water's edge behind Samsung.",
     "Frame divided horizontally down the middle: sunlit Japanese garden and trees in the upper half, crisp mirror reflection in the still pond in the lower half, Samsung standing right across the dividing line."),
    (25, 3, "Vol.03 · Minimalism & Refinement", "洗練されて見える構図", "Vertical Split", "垂直分割構図",
     "縦の分割で、彼女と景色が対等に並ぶ",
     "Clean solid golden-yellow vertical line bisecting the exact center of the frame between the dark interior and bright garden.",
     "Tight bust-up portrait split vertically down the center: dark moody teahouse interior on the left half, sunlit green bamboo garden on the right half, Samsung positioned right along the vertical boundary."),
    (26, 3, "Vol.03 · Minimalism & Refinement", "洗練されて見える構図", "Color-Block Division", "色面分割構図",
     "色面の塊同士で魅せる大胆なコントラスト",
     "Dashed golden-yellow cross lines dividing the frame into distinct color blocks (deep green ivy, pale beige wall, and Samsung's luminous white-sapphire hanbok).",
     "Bold color-block bust-up composition: deep green ivy foliage covering the left block, warm pale plaster wall at upper right, and Samsung's crisp white-and-sapphire hanbok anchoring the lower-right block."),
    (27, 3, "Vol.03 · Minimalism & Refinement", "洗練されて見える構図", "Isolated Placement", "孤立配置構図",
     "広い空間に一人。静けさと儚さが際立つ",
     "Small dashed golden-yellow circle isolating Samsung's tiny lone figure in the middle of the vast white snowy expanse.",
     "Distant wide shot of Samsung standing completely alone in the center of a vast pristine snow-covered garden under snow-laden pines, serene white silence surrounding her small silhouette."),

    # Vol.04: 物語を伝える構図 (Visual Storytelling, 28-36)
    (28, 4, "Vol.04 · Visual Storytelling", "物語を伝える構図", "Divided / Partition Composition", "分断構図",
     "仕切りの向こうの彼女に、距離と切なさが出る",
     "Vertical solid golden-yellow dividing lines aligned along the dark wooden shoji screen edges framing Samsung in the gap.",
     "Bust-up portrait of Samsung viewed across a half-open wooden sliding partition screen splitting the frame vertically, creating subtle distance and quiet contemplation."),
    (29, 4, "Vol.04 · Visual Storytelling", "物語を伝える構図", "Confrontation / Mirror Duality", "対立構図",
     "向かい合う配置が、言葉のない緊張を運ぶ",
     "Vertical dashed golden-yellow line along the mirror edge between two dashed circles highlighting Samsung's real profile and her mirrored profile facing each other.",
     "Tight bust-up portrait of Samsung facing her own reflection in a tall standing mirror, her real profile on the left and mirrored reflection on the right confronting each other at eye level across the center edge."),
    (30, 4, "Vol.04 · Visual Storytelling", "物語を伝える構図", "Scale Contrast", "大小対比構図",
     "大きな鳥居と小さな彼女。スケールで魅せる",
     "Large dashed golden-yellow circle emphasizing the towering gate opening contrasted with a tiny rose-pink circle around Samsung's small figure at the base.",
     "Towering giant vermilion torii gate filling almost the entire frame beneath tall trees, with tiny Samsung standing gracefully at its stone base to emphasize epic architectural scale."),
    (31, 4, "Vol.04 · Visual Storytelling", "物語を伝える構図", "Density Contrast", "密度対比構図",
     "混み合う景色の中で、彼女だけが抜けて見える",
     "Rose-pink accent circle highlighting Samsung's calm face standing out from the densely crowded lantern-and-maple background.",
     "Bust-up portrait of Samsung standing in a calm open pocket at center-right surrounded by a richly dense, crowded background of festival lanterns, banners, and red autumn maple leaves."),
    (32, 4, "Vol.04 · Visual Storytelling", "物語を伝える構図", "Trailing Space Behind", "背後余白構図",
     "背中の後ろの空間が、去り際の余韻を作る",
     "Small golden circle at Samsung's back in the distance and a large dashed golden-yellow rectangle framing the empty polished corridor floor behind her.",
     "Samsung seen from behind walking away down a long polished wooden corridor toward the sunlit far end, leaving a wide empty reflective foreground space behind her for lingering farewell mood."),
    (33, 4, "Vol.04 · Visual Storytelling", "物語を伝える構図", "Encircled Composition", "包囲構図",
     "囲まれた真ん中の彼女に、視線が逃げ場なく集まる",
     "Two concentric dashed golden-yellow circles wrapping around Samsung's face at the center of the surrounding bamboo forest.",
     "Bust-up portrait of Samsung completely encircled on all sides by tall sunlit green bamboo stalks closing in around her, framed serenely at the exact center looking into the lens."),
    (34, 4, "Vol.04 · Visual Storytelling", "物語を伝える構図", "Three-Layer Depth", "三層構図",
     "手前・彼女・奥の三層で、奥行きが一気に出る",
     "Two horizontal dashed golden-yellow divider lines separating the blurred foreground maple leaves, mid-ground Samsung on the veranda, and distant misty mountains.",
     "Clear three-layer depth composition: softly blurred red maple branches in the near foreground, Samsung standing poised on a wooden veranda in the middle ground, and misty blue mountains in the far background."),
    (35, 4, "Vol.04 · Visual Storytelling", "物語を伝える構図", "Nested Frames", "入れ子構図",
     "枠の中の枠。覗き見る感覚が物語を足す",
     "Outer solid golden-yellow rectangle and inner dashed golden-yellow rectangle showing the nested frame-within-a-frame depth.",
     "Frame-within-a-frame bust-up shot: Samsung viewed through an outer wooden teahouse window frame and framed again by an inner bright doorway behind her opening onto a sunlit garden."),
    (36, 4, "Vol.04 · Visual Storytelling", "物語を伝える構図", "Off-Screen Implication", "画面外示唆構図",
     "画面の外を見る目線が、続きを想像させる",
     "Small golden circle on her eye with a bold golden-yellow arrow pointing straight off the left edge of the frame.",
     "Bust-up view of Samsung positioned on the right edge of a veranda looking intently off-screen beyond the left border, her raised flowing sleeve and gaze drawing curiosity toward the unseen."),

    # Vol.05: 色気を出す構図 (Grace & Allure — tastefully adapted to Samsung's canonical hanbok, 37-45)
    (37, 5, "Vol.05 · Grace & Allure", "色気を出す構図", "Vertical Collar-Line Guide", "縦ライン誘導構図",
     "顔から襟元へ視線が落ち、優雅な余韻を残す",
     "Vertical dashed golden-yellow line running straight down from her eyes (small golden circle) to a rose-pink focal circle at her ice-blue hanbok goreum collar ribbon.",
     "Elegant close three-quarter bust-up portrait of Samsung in a warm lantern-lit room, glancing gently downward so the vertical line from her eyes flows gracefully to her white hanbok collar and ice-blue goreum ribbon."),
    (38, 5, "Vol.05 · Grace & Allure", "色気を出す構図", "Diagonal Shoulder Line", "斜めライン構図",
     "斜めのラインが優雅な立体感と気品を生む",
     "Clean dashed golden-yellow diagonal line sweeping from the lower-left shoulder line up across her collarbone and cheek toward the upper-right.",
     "Three-quarter bust-up portrait of Samsung turned diagonally toward soft shoji window light, her tailored white hanbok shoulder line and flowing sleeve forming a graceful rising diagonal toward her poised smile."),
    (39, 5, "Vol.05 · Grace & Allure", "色気を出す構図", "Over-the-Back Glance", "振り返り構図",
     "背中のラインと振り返る目線の合わせ技",
     "Curved dashed golden-yellow arc tracing her graceful back silhouette up to a small golden angle marker at her glancing eyes.",
     "Samsung standing on a dusk-lit wooden veranda overlooking a glowing lantern garden, turning back over her shoulder to look directly at the camera as her long near-black hair and sapphire daenggi ribbons cascade down her white hanbok."),
    (40, 5, "Vol.05 · Grace & Allure", "色気を出す構図", "Rain-Mist & Glossy Hair", "濡れ髪しっとり構図",
     "雨上がりの髪と光の質感で、しっとりした気品を出す",
     "Graceful vertical wavy dashed golden-yellow flow lines following the glossy strands of her damp indigo-black hair.",
     "Atmospheric bust-up portrait of Samsung under a lantern-lit entryway just after an evening shower, sleek slightly damp indigo-black hair catching soft highlights, fully dressed in her white-and-sapphire hanbok."),
    (41, 5, "Vol.05 · Grace & Allure", "色気を出す構図", "Intimate Close Crop", "近接クロップ構図",
     "顔だけに絞ると、距離の近さが印象を強める",
     "Four clean golden-yellow L-shaped corner crop brackets hugging the edges around her face and collar.",
     "Ultra-close intimate bust-up crop filling the frame with Samsung's expressive sapphire eyes, poised gentle smile, and silver hair stick beside soft window light."),
    (42, 5, "Vol.05 · Grace & Allure", "色気を出す構図", "Crossed-Line Seated Grace", "脚線クロス構図",
     "交差したシルエットのラインが、視線を優雅に運ぶ",
     "Two crossed dashed golden-yellow diagonal lines tracing the graceful intersecting folds of her seated hanbok skirt on the tatami.",
     "Low-angle shot of Samsung seated gracefully sideways on tatami mats in a warm room, her flowing white-and-silver chima skirt draped in elegant crossing diagonal folds."),
    (43, 5, "Vol.05 · Grace & Allure", "色気を出す構図", "Peeking Slit Frame", "のぞき構図",
     "隙間から覗く構図が、物語と好奇心を刺激する",
     "Two vertical solid golden-yellow lines along the inner edges of the narrow dark sliding-door opening framing Samsung.",
     "Peeking composition: Samsung seen through a narrow vertical gap between two dark wooden sliding doors, only her smiling face, sapphire eyes, and white hanbok collar visible inside the sunlit slit."),
    (44, 5, "Vol.05 · Grace & Allure", "色気を出す構図", "Shadow-Slice Light", "影落とし構図",
     "光と影の境目が、表情に奥行きとドラマを生む",
     "Subtle translucent diagonal shadow guide band with a rose-pink focal circle highlighting the luminous border between sunlight and shadow on her cheek and collar.",
     "Moody tea-room bust-up portrait where crisp diagonal golden sunlight from a lattice window casts a dramatic light-and-shadow border across Samsung's face and crisp white hanbok collar."),
    (45, 5, "Vol.05 · Grace & Allure", "色気を出す構図", "Hand-Lead Focus", "手元誘導構図",
     "襟元に添えた手が、視線の落とし先を作る",
     "Diagonal golden-yellow guide line leading from her eyes down to a rose-pink circle highlighting her delicate hand resting near her hanbok goreum ribbon.",
     "Close three-quarter bust-up portrait of Samsung gently resting one slender hand against her ice-blue hanbok goreum ribbon at her collar, guiding the viewer's eye cleanly between her hand and sapphire gaze."),

    # Vol.06: 彼氏目線・距離感 (Intimate POV & Distance, 46-54)
    (46, 6, "Vol.06 · POV & Distance", "彼氏目線・距離感", "Front-Facing POV", "POV正面構図",
     "目の前にいる感覚。カメラ目線で距離が消える",
     "Four golden-yellow corner frame brackets plus a dashed golden circle centered directly over her face and eyes.",
     "First-person close POV bust-up: Samsung standing directly in front of the camera facing straight ahead with warm direct eye contact and a welcoming confident smile, garden softly blurred behind her."),
    (47, 6, "Vol.06 · POV & Distance", "彼氏目線・距離感", "Low-Angle Looking Up POV", "見上げ構図",
     "見上げる角度が、彼女を少し大きく、近く感じさせる",
     "Two dashed golden-yellow lines converging upward from the bottom corners into a pyramid apex at her eyes (small golden circle).",
     "Low-angle POV looking slightly upward at Samsung leaning gently toward the camera beneath bright blue sky and red autumn maple leaves, smiling warmly down into the lens."),
    (48, 6, "Vol.06 · POV & Distance", "彼氏目線・距離感", "High-Angle Looking Down POV", "見下ろし構図",
     "見下ろす距離感が、親しみやすい近さを作る",
     "Two dashed golden-yellow lines converging downward from the top corners toward a small golden circle at her seated torso.",
     "High-angle POV looking down at Samsung seated on a sunlit wooden veranda overlooking a lush pond garden, tilting her face upward with sparkling sapphire eyes and a bright smile."),
    (49, 6, "Vol.06 · POV & Distance", "彼氏目線・距離感", "Holding-Hands Foreground POV", "手つなぎ前景構図",
     "手前の手が、画面の中と外をつなぐ",
     "Dashed golden-yellow circle around Samsung's smiling face linked to a rose-pink circle highlighting the joined hands in the lower foreground.",
     "First-person holding-hands POV: Samsung walking ahead along a cherry-blossom stone garden path, turning back with a bright proud smile while reaching forward to hold the viewer's hand at the bottom foreground."),
    (50, 6, "Vol.06 · POV & Distance", "彼氏目線・距離感", "Side-by-Side Closeness", "横並び構図",
     "隣に座る距離。その近さ自体がコンテンツになる",
     "Two adjacent dashed golden-yellow circles marking the close side-by-side shoulder proximity along the bench.",
     "Side-by-side POV from one end of a sunlit wooden veranda bench looking closely sideways at Samsung seated right next to the camera, both gazing out toward the serene garden together."),
    (51, 6, "Vol.06 · POV & Distance", "彼氏目線・距離感", "Over-the-Shoulder POV", "肩越し構図",
     "肩越しに見る彼女は、日常を切り取った近さ",
     "Dashed golden-yellow circle framing Samsung's smiling face across the table past the blurred foreground silhouette.",
     "Over-the-shoulder POV inside a cozy sunlit café: blurred dark silhouette of a companion's shoulder in the left foreground framing Samsung seated across the wooden table smiling warmly."),
    (52, 6, "Vol.06 · POV & Distance", "彼氏目線・距離感", "Reclining Upward POV", "膝枕POV構図",
     "見下ろす先の笑顔。王道の親密な距離感",
     "Dashed golden-yellow circle framing Samsung's gentle smiling face looking down, with a dashed horizontal line along the bottom lap edge.",
     "Gentle upward POV from a reclining perspective in a warm sunlit tatami room: Samsung's serene smiling face looking softly down at the camera with the crisp white-and-silver edge of her hanbok sleeves at the bottom border."),
    (53, 6, "Vol.06 · POV & Distance", "彼氏目線・距離感", "Backlit Rim-Light Silhouette", "逆光シルエット構図",
     "輪郭だけが光る彼女に、想像の余地が生まれる",
     "Solid golden-yellow center circle with dashed golden radial sun-rays radiating outward behind her backlit figure.",
     "Waist-up portrait of Samsung standing gracefully before a bright golden-hour sunset window, warm backlighting creating a luminous golden rim along her dark flowing hair and wide white hanbok sleeves while her smiling face is softly lit in cool indoor shade."),
    (54, 6, "Vol.06 · POV & Distance", "彼氏目線・距離感", "Departing Back-View Pullback", "後ろ姿・引き構図",
     "遠ざかる後ろ姿が、名残惜しさで締める",
     "Two dashed golden-yellow perspective lines running up the stone garden path to a rose-pink circle highlighting Samsung's receding figure.",
     "Wide pull-back ending shot of Samsung seen from behind walking gracefully away down a long cherry-blossom-canopied stone path, her wide white-and-sapphire hanbok silhouette glowing softly in the distance."),
]


def main() -> None:
    assert len(RAW_COMPOSITIONS) == 54, f"Expected 54 compositions, got {len(RAW_COMPOSITIONS)}"
    ids = [c[0] for c in RAW_COMPOSITIONS]
    assert ids == list(range(1, 55)), "IDs must be 1..54 without gaps"

    # Export Samsung character sheet as WebP for page hero
    sheet_src = REPO_ROOT / "characters" / "samsung" / "character_sheet.png"
    sheet_dst = IMAGES_DIR / "ref-samsung-sheet.webp"
    if sheet_src.exists() and not sheet_dst.exists():
        im = Image.open(sheet_src)
        im.thumbnail((1400, 1400), Image.Resampling.LANCZOS)
        im.save(sheet_dst, "WEBP", quality=88)

    records = []
    for cid, sheet, vol_en, vol_ja, name_en, name_ja, effect_ja, guide_lines, scene in RAW_COMPOSITIONS:
        slug = f"comp-{cid:02d}"
        full_prompt = (
            f"{CHARACTER_LOCK} "
            f"Composition: {name_en} ({name_ja}). "
            f"Overlay guide lines to draw directly on the image: {guide_lines} "
            f"Scene & staging: {scene}"
        )
        img_rel = None
        for ext in ("webp", "png", "jpg"):
            if (IMAGES_DIR / f"{slug}.{ext}").exists():
                img_rel = f"images/{slug}.{ext}"
                break
        records.append({
            "id": cid,
            "slug": slug,
            "sheet": sheet,
            "volume": vol_en,
            "volume_ja": vol_ja,
            "name_en": name_en,
            "name_ja": name_ja,
            "effect_ja": effect_ja,
            "guide_lines": guide_lines,
            "scene": scene,
            "prompt": full_prompt,
            "ref_pose": f"refs/poses/{slug}.jpg",
            "ref_sheet": f"refs/sheets/sheet-{sheet:02d}.jpg",
            "image": img_rel,
        })

    payload = {
        "title": "Samsung: 54 Photo Compositions Guide (Gemini)",
        "character": {
            "id": "samsung",
            "name": "Samsung",
            "epithet": "The Everything Empress",
            "reference": "characters/samsung/character_sheet.png",
            "hero_ref": "images/ref-samsung-sheet.webp",
        },
        "source": {
            "author": "ナオミチ (@comback_nao6)",
            "url": "https://x.com/comback_nao6/status/2127175789502144845",
            "note": "54 photo compositions across 6 volumes with overlaid geometric guide lines",
        },
        "character_lock": CHARACTER_LOCK,
        "total": len(records),
        "generated_count": sum(1 for r in records if r["image"]),
        "compositions": records,
    }

    (ROOT / "prompts.json").write_text(
        json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    (ROOT / "data.js").write_text(
        "window.SAMSUNG_COMPOSITIONS_DATA = " + json.dumps(payload, ensure_ascii=False) + ";\n",
        encoding="utf-8",
    )
    print(f"Wrote prompts.json and data.js ({len(records)} compositions, {payload['generated_count']} generated).")


if __name__ == "__main__":
    main()
