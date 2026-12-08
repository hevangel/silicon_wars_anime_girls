"""Build the 108-pose prompt dataset for Apple (Silicon Wars) and export JSON + JS data."""

from __future__ import annotations

import json
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
REPO_ROOT = ROOT.parents[2]
IMAGES_DIR = ROOT / "images"
IMAGES_DIR.mkdir(parents=True, exist_ok=True)

CHARACTER_LOCK = (
    "Anime illustration of Apple from the attached character reference sheet: "
    "an adult woman around 30 with a pale silver-gray layered bob with a deep side part, "
    "cool slate blue-gray eyes, a black-and-gold hair clip, silver drop earrings, "
    "a tailored white lab coat with sleeves rolled to the forearms over a fitted black turtleneck, "
    "straight-leg white trousers, black loafers, a small silver Apple-logo pendant on a thin chain, "
    "and a square silver-band smartwatch. "
    "Refined anime linework, delicate cel shading, clean pearl-white and charcoal palette, "
    "natural lighting, no text, no watermarks, no borders, vertical 2:3 composition."
)

# (id, sheet, tags_en, label_ja, category, scene_and_pose)
RAW_POSES: list[tuple[int, int, str, str, str, str]] = [
    # Sheet 1 (1-12)
    (1, 1, "from below, looking back", "下から見上げて振り返り", "Angle & Gaze",
     "Walking along a sunlit riverside paved path under a bright blue sky with white clouds, pausing to glance back over her shoulder toward the low camera."),
    (2, 1, "from above, looking up", "見下ろし×上目づかい", "Angle & Gaze",
     "Sitting on a wooden park bench outside a courtyard building with knees drawn up, arms wrapped around her legs, looking up toward the high camera."),
    (3, 1, "from behind, looking back", "後ろ姿から振り返り", "Angle & Gaze",
     "Standing in a sunlit art studio before a wooden easel with a canvas, holding a slender paintbrush, turning her head back over her shoulder toward the viewer."),
    (4, 1, "dutch angle, full body", "傾けた全身", "Dynamic Framing",
     "Jogging briskly down a bright sunlit corridor beside tall glass windows, tilted Dutch-angle horizon adding kinetic momentum, full body visible."),
    (5, 1, "pov, close-up", "目の前で顔アップ", "POV & Intimate",
     "Leaning closely across a desk directly toward the viewer while holding open a clean blank hardcover notebook in front of her, warm composed smile."),
    (6, 1, "from side, cowboy shot", "横向きで太ももから上", "Profile & Side",
     "Walking up a sunlit concrete staircase captured in crisp side profile from thighs up, tilting her head upward toward the daylight at the top."),
    (7, 1, "fisheye, from above", "魚眼で見下ろし", "Lens & Perspective",
     "Crouching in a warm wooden entryway hall with curved shoe cubbies warping around the fisheye frame, adjusting her black loafer in diagonal afternoon sunlight."),
    (8, 1, "foreshortening, from below", "あおりで手前を大きく", "Lens & Perspective",
     "Standing on a bright train station platform, reaching one hand dramatically forward toward the low camera to hand over a sleek blank white card with strong foreshortening."),
    (9, 1, "wide shot, from behind", "背景ごと後ろ姿", "Wide & Space",
     "Walking away down a tree-lined stone pathway through open iron gates toward a modern campus building under a clear blue sky, wide establishing shot from behind."),
    (10, 1, "dutch angle, upper body", "傾けた上半身", "Dynamic Framing",
     "Pausing on a sunlit European-style cobblestone shopping street with warm storefronts, tilted upper-body frame, turning slightly with a poised smile."),
    (11, 1, "close-up, from below", "顔のアップをあおりで", "Angle & Gaze",
     "Resting her chin and forearms on a white windowsill ledge in a bright room, gazing warmly down toward the low-angle close-up camera."),
    (12, 1, "full body, from above", "全身を見下ろし", "Wide & Space",
     "Standing on a sunlit concrete rooftop overlooking a sprawling city skyline under blue skies, stretching both arms high overhead, full body seen from above."),

    # Sheet 2 (13-24)
    (13, 2, "front view, full body", "正面の全身", "Classic Framing",
     "Standing squarely facing the camera at the bottom of rain-slicked stone steps outside a building entrance in gentle rain, holding a closed black umbrella and sleek bag."),
    (14, 2, "worm's eye view, looking at viewer", "真下からカメラ目線", "Angle & Gaze",
     "Looking straight down into a ground-level camera surrounded by fallen red-gold autumn maple leaves, towering autumn branches and blue sky rising behind her."),
    (15, 2, "bokeh, upper body", "玉ボケの上半身", "Light & Focus",
     "Holding a warm paper coffee cup with both hands at a twilight outdoor terrace, glowing amber lantern bokeh spheres filling the softly blurred background."),
    (16, 2, "over the shoulder, looking back", "肩越しに振り返り", "Angle & Gaze",
     "Seated at an upright wooden piano in a warm sunlit music room, fingers resting lightly on the keys as she turns back over her shoulder toward the camera."),
    (17, 2, "fisheye, pov", "魚眼で目の前", "Lens & Perspective",
     "Sitting across a sunlit café table, leaning forward and offering a neatly wrapped triangular onigiri with both hands, playful fisheye perspective curving the bright windows."),
    (18, 2, "from side, close-up", "横顔のアップ", "Profile & Side",
     "Intimate close-up side profile beside a warm sunlit library bookshelf, quietly looking down at an open book held in her hands."),
    (19, 2, "pov, medium shot", "目の前で腰から上", "POV & Intimate",
     "Seated on wooden bleachers in a sunlit gymnasium, gently dabbing her temple with a crisp white towel while holding a clear water bottle."),
    (20, 2, "dutch angle, from behind", "傾けた後ろ姿", "Dynamic Framing",
     "Walking away along a stone garden path lined with blooming purple hydrangeas at dusk under warm streetlamps, tilted Dutch-angle framing."),
    (21, 2, "from above, looking down", "見下ろし×伏し目", "Angle & Gaze",
     "Kneeling beside a low wooden table in a sunlit room, carefully arranging fresh flowers in a clear glass vase with focused downcast eyes."),
    (22, 2, "motion blur, full body", "動きブレの全身", "Dynamic Framing",
     "Running across a red athletic track at golden sunset, dynamic horizontal motion blur streaking the track and warm evening stadium behind her."),
    (23, 2, "extreme close-up, looking up", "超アップで上目づかい", "POV & Intimate",
     "Extreme close-up of her face on a lantern-lit traditional temple stone stairway at night, gazing softly upward with a subtle composed smile."),
    (24, 2, "from below, upper body", "あおりの上半身", "Angle & Gaze",
     "Reaching both arms upward to pin a clean design poster onto a bulletin board along a bright white colonnade walkway, shot from a low angle."),

    # Sheet 3 (25-36)
    (25, 3, "reflection, cowboy shot", "鏡越しに太ももから上", "Light & Focus",
     "Seen reflected in the tall glass window of a warm artisan bakery lined with glowing loaves of bread, standing calmly with one hand near her collar."),
    (26, 3, "wide shot, looking back", "引きで振り返り", "Wide & Space",
     "Standing on a golden autumn park path carpeted with yellow ginkgo leaves near a small wooden bridge, turning to look back over her shoulder."),
    (27, 3, "silhouette, worm's eye view", "真下からのシルエット", "Light & Focus",
     "Shot from ground level in tall grass against a blazing sunset sun directly behind her head, dramatic golden rim light outlining her silhouette as she looks down."),
    (28, 3, "from side, looking away", "横向きで視線をそらす", "Profile & Side",
     "Seated on a stool at a laboratory bench with glass flasks catching orange sunset light, resting her chin on one hand while gazing quietly out the window."),
    (29, 3, "foreshortening, reaching out", "伸ばす手を大きく", "Lens & Perspective",
     "Standing on a wooden library ladder between towering bookshelves, extending one arm dramatically toward the camera to pass down a dark hardcover book."),
    (30, 3, "bird's eye view, wide shot", "真上からの引き", "Wide & Space",
     "Shot straight down from high above a polished wooden gymnasium floor, sitting cross-legged in the center circle calmly reading an open book."),
    (31, 3, "face focus, looking down", "伏し目で顔を強調", "Light & Focus",
     "Leaning over an open notebook at a desk in a quiet twilight room, soft warm desk lamp lighting accentuating her focused downward gaze."),
    (32, 3, "fisheye, hand up", "魚眼で手を挙げる", "Lens & Perspective",
     "Seated at a wooden desk in a sunlit room, raising one open hand straight up toward the wide fisheye lens above her."),
    (33, 3, "from behind, cowboy shot", "後ろ姿を太ももから上", "Classic Framing",
     "Standing in a dim evening hallway in front of a brightly glowing vending machine, pressing a button, viewed from behind from thighs up."),
    (34, 3, "depth of field, medium shot", "背景ボケで腰から上", "Light & Focus",
     "Standing inside a sunlit botanical greenhouse, gently tipping a pale mint watering can over lush green ferns with creamy shallow depth of field."),
    (35, 3, "close-up, looking at viewer", "顔アップでカメラ目線", "POV & Intimate",
     "Tight close-up beside a rain-streaked glass window on a misty overcast day, looking serenely straight into the camera."),
    (36, 3, "dutch angle, foreshortening", "傾けて手前を大きく", "Dynamic Framing",
     "Kneeling on a sunlit studio floor surrounded by design sketches, extending a stylus or pencil directly toward the tilted camera with strong foreshortening."),

    # Sheet 4 (37-48)
    (37, 4, "front view, looking away", "正面で視線をそらす", "Classic Framing",
     "Seated squarely at a bright sunlit cafeteria table with a neat lunch tray in front of her, holding a warm soup bowl and glancing gently off to the side."),
    (38, 4, "depth of field, bird's eye view", "真上から背景ボケ", "Light & Focus",
     "Shot from directly overhead as she crouches in a neat dark-soil garden plot placing a wooden plant marker among young green seedlings, shallow focus."),
    (39, 4, "over the shoulder, extreme close-up", "肩越しの超アップ", "POV & Intimate",
     "Tight over-the-shoulder close-up as she leans over a sunlit desk with sumi-e inkstone and brush, inspecting a minimalist black ink wash on white paper."),
    (40, 4, "bokeh, reaching out", "玉ボケに手を伸ばす", "Light & Focus",
     "Standing on a twilight overlook balcony with glittering city lights dissolved into golden bokeh, reaching one open hand out toward the viewer."),
    (41, 4, "from above, face focus", "見下ろしで顔を強調", "Angle & Gaze",
     "Sitting on a sheltered bus-stop bench during a steady rain shower with a dark umbrella beside her, looking up toward the high camera."),
    (42, 4, "silhouette, hand up", "手を挙げるシルエット", "Light & Focus",
     "Standing inside a dark open doorway facing a blazing golden sunset over calm water, raising one hand in a silhouette wave against the bright light."),
    (43, 4, "from below, looking up", "あおり×上目づかい", "Angle & Gaze",
     "Standing beside a playground swing under a pastel pink-and-violet twilight sky with a white paper airplane gliding past, looking slightly upward from a low angle."),
    (44, 4, "motion blur, reflection", "鏡映りに動きブレ", "Light & Focus",
     "Artistic framing focusing on her crisp reflection in a serene lily-pad pond while her black loafers step swiftly along the stone bank above with subtle motion blur."),
    (45, 4, "three-quarter view, full body", "斜め前の全身", "Classic Framing",
     "Stepping out of a sunlit European flower shop carrying a fresh bouquet of bright sunflowers, full-body three-quarter view on stone steps."),
    (46, 4, "dutch angle, fisheye", "魚眼を傾けて", "Lens & Perspective",
     "Sitting on the steps of a dramatic curved stone spiral staircase beneath a domed skylight, reading a slim blue notebook in a tilted fisheye view."),
    (47, 4, "from below, reflection", "あおりの鏡映り", "Light & Focus",
     "Low-angle view looking up into a tall gold-framed floor mirror in a sunset-lit studio, showing her reflection adjusting her turtleneck collar with her loafers in the foreground."),
    (48, 4, "medium shot, looking at viewer", "腰から上でカメラ目線", "Classic Framing",
     "Seated at a sleek studio broadcast desk with headphones resting around her neck and a condenser microphone nearby, holding a crisp script sheet and looking steadily at the camera."),

    # Sheet 5 (49-60)
    (49, 5, "over the shoulder, motion blur", "肩越しに動きブレ", "Dynamic Framing",
     "Seated near a sunlit railroad crossing, looking back over her shoulder as a commuter train blurs rapidly past behind the striped crossing gates."),
    (50, 5, "worm's eye view, cowboy shot", "真下から太ももから上", "Angle & Gaze",
     "Worm's-eye angle from thighs up in a breezy sunset meadow, holding a closed umbrella while gazing up at a distant airplane crossing the glowing clouds."),
    (51, 5, "close-up, reaching out", "顔アップに手を伸ばす", "POV & Intimate",
     "Leaning out from a warm wooden library counter window, extending one hand forward to pass a small clean notebook directly toward the camera."),
    (52, 5, "fisheye, from below", "魚眼であおり", "Lens & Perspective",
     "Standing among the roots of an enormous ancient sunlit tree in a quiet park, gazing upward into the leafy canopy with dramatic upward fisheye curvature."),
    (53, 5, "from side, wide shot", "横向きの引き", "Wide & Space",
     "Walking in crisp side profile along a quiet snow-covered riverside path beside a chain-link fence under a clear pale winter sky, wide shot."),
    (54, 5, "upper body, silhouette", "シルエットの上半身", "Light & Focus",
     "Framed from the waist up inside a dark pedestrian underpass opening onto a fiery orange sunset, her silhouette edged in warm golden rim light."),
    (55, 5, "bird's eye view, looking up", "真上から上目づかい", "Angle & Gaze",
     "Shot straight down from overhead as she sits on a blue-and-white checkered picnic blanket on green grass with an open book on her lap, looking up at the lens."),
    (56, 5, "extreme close-up, from above", "見下ろしの超アップ", "POV & Intimate",
     "Extreme high-angle close-up looking straight down at her face as she holds a crisp folded letter and gazes calmly upward."),
    (57, 5, "from behind, looking down", "後ろ姿で伏し目", "Angle & Gaze",
     "Seated in a quiet dimly lit auditorium facing a curtained stage at dusk, seen from behind as she looks down at a printed program in her hands."),
    (58, 5, "full body, bokeh", "玉ボケの全身", "Light & Focus",
     "Standing at the foot of rain-slicked stone steps in an evening European plaza illuminated by warm streetlamps, rich circular bokeh glowing behind her full figure."),
    (59, 5, "pov, depth of field", "目の前で背景ボケ", "POV & Intimate",
     "Standing in a warm sunlit pottery workshop holding a minimalist handmade ceramic cup with both hands, shelves of pottery softly blurred behind her."),
    (60, 5, "foreshortening, hand up", "挙げた手を大きく", "Lens & Perspective",
     "On a bright outdoor field beside a chain-link fence, reaching one open hand straight toward the camera to catch a bright yellow softball with dramatic foreshortening."),

    # Sheet 6 (61-72)
    (61, 6, "front view, extreme close-up", "正面の超アップ", "POV & Intimate",
     "Symmetrical front-facing extreme close-up against a deep starry night sky with faint glowing light particles, serene composed smile."),
    (62, 6, "wide shot, depth of field", "引きで背景ボケ", "Wide & Space",
     "Sitting on a weathered stone seawall overlooking the ocean at pastel sunset with a distant white lighthouse, reading a book with gentle background depth of field."),
    (63, 6, "three-quarter view, looking back", "斜め前で振り返り", "Angle & Gaze",
     "Standing in a warm wooden library aisle reaching for a volume on a high shelf, turning back in three-quarter view toward the viewer."),
    (64, 6, "cowboy shot, motion blur", "動きブレで太ももから上", "Dynamic Framing",
     "Riding a sleek city bicycle along a riverside path lined with blooming cherry blossoms, drifting petals and background streaking with breezy motion blur."),
    (65, 6, "from above, looking away", "見下ろしで視線をそらす", "Angle & Gaze",
     "Seated on an outdoor iron fire-escape staircase overlooking a sprawling golden sunset cityscape, looking thoughtfully off to the side."),
    (66, 6, "close-up, hand up", "顔アップで手を挙げる", "POV & Intimate",
     "Seated at a bright studio desk stacked with neat printed sheets and folders, raising one open hand in a composed greeting wave."),
    (67, 6, "over the shoulder, face focus", "肩越しに顔を強調", "Light & Focus",
     "Viewed over a dark foreground shoulder at a warm lantern-lit evening festival stall, ladling simmering broth with sharp focus on her composed expression."),
    (68, 6, "bird's eye view, foreshortening", "真上から手前を大きく", "Lens & Perspective",
     "Shot directly overhead inside a grand circular domed library with mosaic floors, holding a large open book upward toward the camera with strong foreshortening."),
    (69, 6, "from side, looking up", "横向きで上目づかい", "Profile & Side",
     "Seated in side profile on a stone garden bench beneath cascading purple wisteria blossoms in dappled sunlight, tilting her head upward in quiet appreciation."),
    (70, 6, "bokeh, reflection", "鏡映りに玉ボケ", "Light & Focus",
     "Seen reflected in a backstage dressing-room mirror bordered by glowing round vanity bulbs creating warm bokeh, neatly adjusting her collar."),
    (71, 6, "worm's eye view, looking down", "真下から伏し目", "Angle & Gaze",
     "Kneeling on a polished corridor floor in a dimly lit storage room lit by a single overhead bulb, looking downward toward the floor-level camera."),
    (72, 6, "pov, upper body", "目の前で上半身", "POV & Intimate",
     "Standing inside a sunlit commuter train holding an overhead hand strap with one hand, smiling subtly toward the seated viewer's eye level."),

    # Sheet 7 (73-84)
    (73, 7, "face focus, reaching out", "手を伸ばして顔を強調", "Light & Focus",
     "Standing in a warm wooden art supply room, extending a clear glass jar of paintbrushes toward the camera while keeping crisp focus on her face."),
    (74, 7, "silhouette, looking away", "シルエットで視線をそらす", "Light & Focus",
     "Standing in profile along a narrow grassy path between sunlit flooded rice fields at sunset, looking away toward the glowing golden horizon."),
    (75, 7, "front view, looking at viewer", "正面でカメラ目線", "Classic Framing",
     "Sitting casually on a weathered wooden lakeside dock with reeds and misty sunlit water behind her, facing squarely forward and looking at the camera."),
    (76, 7, "from behind, medium shot", "後ろ姿を腰から上", "Classic Framing",
     "Standing from behind in a dark aquarium gallery with both hands resting on the railing, gazing into a towering illuminated blue fish tank."),
    (77, 7, "low angle, full body", "ローアングルの全身", "Angle & Gaze",
     "Standing full-body on a breezy green coastal hill before a tall red-and-white striped lighthouse under bright clouds, holding a sleek bag, shot from a low angle."),
    (78, 7, "telephoto, looking down", "望遠で伏し目", "Lens & Perspective",
     "Compressed telephoto shot framed through blooming pink lotus flowers and giant green leaves, sitting on a flat pondside rock reading a notebook."),
    (79, 7, "upper body, walking toward viewer", "上半身で歩いてくる", "Classic Framing",
     "Walking forward through a lively covered Japanese shopping arcade past a produce stall, one hand on her bag strap, upper body framing."),
    (80, 7, "eye level, looking back", "目の高さで振り返り", "Angle & Gaze",
     "Standing inside a sunlit equipment room near an open doorway, pausing at eye level to glance back calmly over her shoulder."),
    (81, 7, "medium close-up, foreshortening", "胸から上で手前を大きく", "Lens & Perspective",
     "Standing in a bright sunlit kitchen, holding a clean white plate piled with freshly baked chocolate-chip cookies forward toward the camera."),
    (82, 7, "diagonal composition, looking at viewer", "対角線構図でカメラ目線", "Dynamic Framing",
     "Seated along the white tiled edge of a sparkling blue swimming pool cutting diagonally across the frame, hugging a folded white towel and looking at the camera."),
    (83, 7, "high angle, cowboy shot", "ハイアングルで太ももから上", "Angle & Gaze",
     "Seated on a sunlit stone bench in a manicured European garden beside a classical statue, reading an open magazine from a high angle."),
    (84, 7, "back view, motion blur", "真後ろで動きブレ", "Dynamic Framing",
     "Walking briskly away down a sleek illuminated glass skybridge corridor at night, longitudinal motion blur streaking the ceiling lights and railings."),

    # Sheet 8 (85-96)
    (85, 8, "extreme close-up, looking to the side", "超アップで横を見る", "POV & Intimate",
     "Extreme close-up beside a snowy train window, looking peacefully out to the side at a bright winter landscape."),
    (86, 8, "profile view, reflection", "真横顔の鏡映り", "Profile & Side",
     "Kneeling in crisp side profile at the edge of a tranquil Japanese garden pond framed by red autumn maples, gently setting a white paper boat onto the mirror-like water."),
    (87, 8, "long shot, dutch angle", "傾けた遠景", "Wide & Space",
     "Distant tilted long shot sitting on a weathered wooden harbor pier sketching in a notebook, fishing boats and soaring seagulls across the sunlit bay."),
    (88, 8, "negative space, hand up", "手を挙げて余白を広く", "Wide & Space",
     "Crouching on a wide pebbly riverbank at pastel dawn, releasing a white paper airplane skyward with vast open sky negative space filling the upper frame."),
    (89, 8, "three-quarter view, medium close-up", "斜め前で胸から上", "Classic Framing",
     "Seated in a cozy sunlit café beside a window, gently stirring a porcelain cup of coffee with a small spoon, three-quarter medium close-up."),
    (90, 8, "from side, telephoto", "望遠で横向き", "Profile & Side",
     "Standing in side profile leaning on a stone canal railing overlooking an arched bridge, traditional riverside townhouses, and a small rowboat drifting below."),
    (91, 8, "wide shot, walking toward viewer", "引きの中を歩いてくる", "Wide & Space",
     "Walking toward the camera across a snow-dusted wooden footbridge lit by warm vintage lamps at lavender-pink winter twilight."),
    (92, 8, "dynamic angle, looking up", "躍動アングルで上目づかい", "Dynamic Framing",
     "Reclining on a sunlit grassy hillside dotted with wildflowers under a bright blue sky, holding a kite string and gazing upward at a colorful kite."),
    (93, 8, "over the shoulder, medium full shot", "肩越しに膝から上", "Profile & Side",
     "Seated inside a panoramic evening tram cabin overlooking a glittering coastal city skyline at blue hour, gazing quietly out the wide glass window."),
    (94, 8, "depth of field, facing away", "背景ボケで顔を背ける", "Light & Focus",
     "Kneeling on tatami mats beside a low wooden tea table holding a dark teacup, facing away toward a sunlit Japanese moss garden with red maples softly blurred."),
    (95, 8, "low angle, looking away", "ローアングルで視線をそらす", "Angle & Gaze",
     "Seated on an ancient mossy stone wall on a sunlit hilltop with distant ruins and glowing clouds behind her, looking thoughtfully off-camera from a low angle."),
    (96, 8, "front view, wide angle", "広角で正面", "Lens & Perspective",
     "Wide-angle front view sitting at a cozy traditional kotatsu table in a tatami room, holding a warm ceramic teacup with both hands."),

    # Sheet 9 (97-108)
    (97, 9, "bird's eye view, diagonal composition", "真上からの対角線構図", "Dynamic Framing",
     "Straight-down bird's-eye view walking across bold white diagonal crosswalk stripes on dark asphalt, casting a crisp sunlit shadow."),
    (98, 9, "high angle, silhouette", "ハイアングルのシルエット", "Light & Focus",
     "High-angle view standing barefoot on a golden sandy beach at sunset holding her black loafers in one hand, rim-lit against glittering ocean waves."),
    (99, 9, "worm's eye view, long shot", "真下からの遠景", "Wide & Space",
     "Dramatic worm's-eye long shot looking straight up through a towering green bamboo grove toward a wooden footbridge where she stands tiny against bright blue sky."),
    (100, 9, "pov, facing away", "目の前で顔を背ける", "POV & Intimate",
     "Seated beside a rain-streaked bus window on a quiet gray afternoon, turning her face gently away toward the passing wet street."),
    (101, 9, "medium full shot, fisheye", "魚眼で膝から上", "Lens & Perspective",
     "Seated at a curved wooden ramen counter in a cozy lantern-lit shop, lifting noodles with chopsticks above a steaming bowl in a playful wide fisheye lens."),
    (102, 9, "back view, close-up", "真後ろのアップ", "Classic Framing",
     "Tight back-view close-up standing between densely packed wooden shelves of vinyl records in a warm indie record store."),
    (103, 9, "three-quarter view, looking to the side", "斜め前で横を見る", "Classic Framing",
     "Leaning calmly on a white coastal promenade railing overlooking the shimmering sunset sea and gliding gulls, looking off to the side in three-quarter view."),
    (104, 9, "eye level, reaching out", "目の高さで手を伸ばす", "Classic Framing",
     "Standing in an autumn courtyard beneath a persimmon tree heavy with bright orange fruit, reaching one hand up to pick a ripe persimmon while holding her bag."),
    (105, 9, "wide angle, face focus", "広角で顔を強調", "Lens & Perspective",
     "Lying on her stomach on a polished wooden engawa veranda beside a sunlit Japanese garden, resting her chin in both hands with wide-angle face focus."),
    (106, 9, "profile view, medium shot", "真横顔で腰から上", "Profile & Side",
     "Crisp side profile on a bright sunlit apartment rooftop balcony overlooking a city skyline, hanging crisp white shirts neatly on a clothesline."),
    (107, 9, "dynamic angle, bokeh", "躍動アングルに玉ボケ", "Dynamic Framing",
     "Riding a vintage white carousel horse at a twilight amusement park, holding the brass pole with dynamic tilt and glowing carnival bokeh lights."),
    (108, 9, "three-quarter view, negative space", "斜め前で余白を広く", "Wide & Space",
     "Seated peacefully in a vast pastel pink cosmos flower field at golden sunset, framed small in the lower-left with expansive sky negative space."),
]


def main() -> None:
    assert len(RAW_POSES) == 108, f"Expected 108 poses, got {len(RAW_POSES)}"
    ids = [p[0] for p in RAW_POSES]
    assert ids == list(range(1, 109)), "Pose IDs must be 1..108 without gaps"

    # Export Apple character sheet as WebP for the page hero
    apple_sheet_src = REPO_ROOT / "characters" / "apple" / "character_sheet.png"
    apple_sheet_dst = IMAGES_DIR / "ref-apple-sheet.webp"
    if apple_sheet_src.exists() and not apple_sheet_dst.exists():
        im = Image.open(apple_sheet_src)
        im.thumbnail((1400, 1400), Image.Resampling.LANCZOS)
        im.save(apple_sheet_dst, "WEBP", quality=88)

    records = []
    for pid, sheet, tags_en, label_ja, category, scene in RAW_POSES:
        slug = f"pose-{pid:03d}"
        full_prompt = (
            f"{CHARACTER_LOCK} "
            f"Camera & framing: {tags_en}. "
            f"Scene & pose: {scene}"
        )
        # Check if generated image exists (webp or png or jpg)
        img_rel = None
        for ext in ("webp", "png", "jpg"):
            if (IMAGES_DIR / f"{slug}.{ext}").exists():
                img_rel = f"images/{slug}.{ext}"
                break
        records.append({
            "id": pid,
            "slug": slug,
            "sheet": sheet,
            "tags": tags_en,
            "tags_list": [t.strip() for t in tags_en.split(",")],
            "label_ja": label_ja,
            "category": category,
            "scene": scene,
            "prompt": full_prompt,
            "ref_pose": f"refs/poses/{slug}.jpg",
            "ref_sheet": f"refs/sheets/sheet-{sheet:02d}.jpg",
            "image": img_rel,
        })

    payload = {
        "title": "Apple: 108 Camera Angles & Poses (Gemini)",
        "character": {
            "id": "apple",
            "name": "Apple",
            "epithet": "The Silver Perfectionist",
            "reference": "characters/apple/character_sheet.png",
            "hero_ref": "images/ref-apple-sheet.webp",
        },
        "source": {
            "author": "ナオミチ (@comback_nao6)",
            "url": "https://x.com/comback_nao6/status/2130044687297749092",
            "note": "108 two-tag angle & composition prompt combinations",
        },
        "character_lock": CHARACTER_LOCK,
        "total": len(records),
        "generated_count": sum(1 for r in records if r["image"]),
        "poses": records,
    }

    (ROOT / "prompts.json").write_text(
        json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    (ROOT / "data.js").write_text(
        "window.APPLE_POSES_DATA = " + json.dumps(payload, ensure_ascii=False) + ";\n",
        encoding="utf-8",
    )
    print(f"Wrote prompts.json and data.js ({len(records)} poses, {payload['generated_count']} generated).")


if __name__ == "__main__":
    main()
