"""Build the 24 sitting-pose prompt dataset for Intel (Silicon Wars) and export JSON + JS data."""

from __future__ import annotations

import json
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
REPO_ROOT = ROOT.parents[2]
IMAGES_DIR = ROOT / "images"
IMAGES_DIR.mkdir(parents=True, exist_ok=True)

OFFDUTY_REF_SRC = Path(
    r"C:\Users\hevan\.gemini\antigravity-cli\brain\408b1045-e2a7-4dcb-b0ff-24978791fe4e\scratch\intel_offduty_ref.png"
)

CHARACTER_LOCK = (
    "Maintain the exact face, composed poised smile, sapphire-blue eyes, long flowing light-blue wavy hair, "
    "dainty sapphire hairpin, sapphire teardrop earrings, gold-and-sapphire pendant necklace, and exact "
    "refined off-duty outfit of the tall adult woman from the attached reference sheet: ivory-cream ribbed "
    "knit turtleneck sweater, cropped royal-blue tweed jacket with gold buttons (may be worn buttoned lightly "
    "or draped over her shoulders), deep navy-charcoal high-waisted pleated skirt, sheer charcoal tights, "
    "polished black leather knee-high boots with a low refined heel, and her small structured black-and-gold "
    "handbag when fitting the scene. Soft, warm, sunlit modern Japanese café-fashion anime illustration style: "
    "delicate clean lineart, warm cream-beige ambient lighting, smooth cel-gradient shading, glossy flowing "
    "hair highlights. Single full-bleed illustration (not a multi-panel chart or collage), "
    "no text, no labels, no callout bubbles, no arrows, no logos, no watermarks, no borders, square 1:1 composition."
)

# (id, sheet, category_en, category_ja, tag_en, label_ja, scene_direction)
RAW_POSES: list[tuple[int, int, str, str, str, str, str]] = [
    # Cute Sitting Poses (かわいい座り方 ①② — 01-08)
    (1, 4, "Cute Sitting", "かわいい座り方", "Hug Knees", "膝を抱える座り方",
     "Sitting comfortably on a warm sunlit cream rug beside a soft beige wall, knees drawn neatly up together, wrapping both arms snugly around her shins with hands lightly clasped, tilted head and soft poised gaze toward the camera."),
    (2, 4, "Cute Sitting", "かわいい座り方", "Hands Cupping Cheeks", "両手で頬を挟む",
     "Sitting cozily on a soft beige sofa with knees drawn close together, leaning slightly forward and gently cupping both cheeks between her hands in her ivory knit sleeves with eyes peacefully lowered and a serene gentle smile."),
    (3, 4, "Cute Sitting", "かわいい座り方", "Hair Touch", "片手で髪を触る",
     "Sitting sideways on a plush neutral beige sofa with knees drawn neatly up, raising one hand casually to touch the side of her flowing light-blue hair with a candid, effortless off-camera gaze in soft natural window daylight."),
    (4, 4, "Cute Sitting", "かわいい座り方", "Chin on Knees", "膝に顎をのせる",
     "Sitting curled warmly on a sunlit cream lounge sofa beside a soft warm bedside lamp, hugging her raised knees closely with both arms folded across the top and resting her chin gently atop her forearms while looking softly at the camera."),
    (5, 5, "Cute Sitting", "かわいい座り方", "Both Hands on Cheeks", "ほっぺに両手添え",
     "Sitting comfortably in a warm sunlit café armchair with her small black-and-gold handbag resting beside her, leaning lightly forward with both elbows braced toward her knees and both palms framing her smiling cheeks warmly toward the viewer."),
    (6, 5, "Cute Sitting", "かわいい座り方", "Shy Mouth Cover", "口元を隠す",
     "Sitting tucked gracefully in a plush cream lounge armchair, drawing both hands up softly over her smiling mouth with sapphire eyes crinkled warmly downward in soft golden afternoon light."),
    (7, 5, "Cute Sitting", "かわいい座り方", "Resting Chin on Hand", "あごのせ",
     "Sitting casually at a sunlit café table with a warm ceramic latte cup beside her, leaning one elbow toward her raised knees and resting her chin gracefully in one palm while gazing calmly to the side."),
    (8, 5, "Cute Sitting", "かわいい座り方", "Compact Knee Hug", "ひざ抱え",
     "Sitting angled on a plush beige lounge sofa with knees drawn close together, wrapping her arms neatly across the tops of her knees and resting her head gently sideways against her sleeves with a calm, affectionate look toward the camera."),

    # Refined / Mature Sitting Poses (大人お姉さんな座り方 ①② — 09-16)
    (9, 6, "Refined & Mature", "大人お姉さんな座り方", "Checking Smartphone", "スマホをみる座り方",
     "Relaxed candid pose curled in a plush taupe lounge armchair in soft warm lamp light, legs gracefully crossed in sheer charcoal tights and black knee-high boots, holding a sleek smartphone with both hands and looking peacefully down at the screen."),
    (10, 6, "Refined & Mature", "大人お姉さんな座り方", "Relaxed Chin Rest", "あごのせでリラックス",
     "Seated three-quarter view on a sleek cream sofa beside tall city windows with her black-and-gold handbag next to her, crossing her legs smoothly, leaning one elbow on her raised knee to rest her chin effortlessly in her palm while gazing thoughtfully out the window."),
    (11, 6, "Refined & Mature", "大人お姉さんな座り方", "Holding a Coffee Cup", "カップを持つ座り方",
     "Composed candid pose seated on a curved beige lounge sofa with legs crossed gracefully and her handbag beside her, holding a simple unbranded coffee cup near her lips with one hand while gazing calmly downward in warm indoor lighting."),
    (12, 6, "Refined & Mature", "大人お姉さんな座り方", "Looking Away Candid", "目線を外す座り方",
     "Refined side-angle pose seated on a warm cream sofa beside a textured throw pillow and her small black-and-gold handbag, legs crossed neatly, one elbow resting along her knee with fingertips poised lightly near her cheek as she glances calmly away."),
    (13, 7, "Refined & Mature", "大人お姉さんな座り方", "One Hand on Hip", "片手を腰に添える",
     "Poised seated pose on a wide beige sofa in warm evening lounge light, legs neatly crossed in sheer charcoal tights and black knee-high boots, placing one hand gracefully on her waist while the other rests softly along her thigh, looking composedly to the side."),
    (14, 7, "Refined & Mature", "大人お姉さんな座り方", "Profile Sipping Mug", "カップ片手に横顔",
     "Clean side-profile seated pose in a modern curved lounge armchair beside tall glass café windows, legs crossed gracefully, raising a matte cream ceramic mug smoothly to her lips with both hands in crisp natural daylight."),
    (15, 7, "Refined & Mature", "大人お姉さんな座り方", "One Arm on Sofa Back", "片腕はソファに置く",
     "Effortlessly poised pose seated deep on a tailored taupe lounge sofa with legs extended diagonally together, resting one arm along the sofa back and the other lightly on her lap while looking calmly to the side in soft warm interior light."),
    (16, 7, "Refined & Mature", "大人お姉さんな座り方", "Tucking Hair Behind Ear", "座りながら耳かけ",
     "Graceful front three-quarter pose seated upright in a rounded cream lounge chair beside tall sunlit windows, legs together angled smoothly, delicately tucking a flowing light-blue lock of hair behind her ear with one hand while looking softly downward."),

    # Leg-Lengthening Sitting Poses (脚がきれいに見える座り方 ①② — 17-24)
    (17, 8, "Leg-Lengthening", "脚がきれいに見える座り方", "Diagonal Legs on Bench", "両脚を斜め前に伸ばす",
     "Full-body outdoor terrace shot seated on a sleek dark wooden bench beside classic cream stone architecture, extending both legs diagonally forward together with knees neatly aligned, sheer charcoal tights and polished black knee-high boots fully visible, hands resting lightly in her lap with a calm slight smile."),
    (18, 8, "Leg-Lengthening", "脚がきれいに見える座り方", "One Leg Extended on Steps", "片脚だけ前に出す",
     "Full-body candid shot seated on clean wide light-stone steps, bending one knee up comfortably with one hand resting on top while extending the other leg diagonally down the lower step to create a long graceful silhouette, other hand braced lightly on the step beside her."),
    (19, 8, "Leg-Lengthening", "脚がきれいに見える座り方", "Crossed Ankles on Chair", "足首をクロスして座る",
     "Full-body warm café shot seated straight and poised on a rounded wooden armchair beside a small marble table, her black-and-gold handbag resting on the armrest, knees aligned together with only her ankles crossed lightly in sheer charcoal tights and black boots."),
    (20, 8, "Leg-Lengthening", "脚がきれいに見える座り方", "Diagonal Chin Rest on Bench", "斜め向きで頬杖",
     "Full-body side three-quarter shot seated along a sunlit wooden window bench, extending both legs diagonally across the frame with ankles close together, leaning forward gently to rest her chin in one palm while looking serenely downward."),
    (21, 9, "Leg-Lengthening", "脚がきれいに見える座り方", "Floor Sit, Diagonal Stretch", "床座り×斜め伸ばし",
     "Full-body minimalist studio floor-sitting shot seated lightly on a smooth warm-beige floor, extending both legs diagonally to the side in sheer charcoal tights and black knee-high boots, one hand braced gently behind her on the floor and the other resting on her knee."),
    (22, 9, "Leg-Lengthening", "脚がきれいに見える座り方", "Staggered Steps Pose", "階段で段差を使う",
     "Full-body outdoor stone staircase shot seated cleanly on an upper step, placing one foot on the lower step and the other resting gently a step further down to stagger her legs gracefully, both hands braced lightly on the stone step beside her."),
    (23, 9, "Leg-Lengthening", "脚がきれいに見える座り方", "Shallow Seat, One Foot Forward", "浅く座って片足前",
     "Full-body bright lobby café shot seated shallowly near the front edge of a cream upholstered armchair, hands folded neatly on her lap, extending both legs forward together at a flattering diagonal angle with one foot slightly ahead of the other."),
    (24, 9, "Leg-Lengthening", "脚がきれいに見える座り方", "Side View, Pointed Toes", "横向きつま先伸ばし",
     "Full-body side-profile shot seated along a warm wooden bench beneath tall daylight windows, one hand braced behind her on the bench, extending both legs gracefully across the frame with boot toes lightly pointed toward the floor while looking serenely out the window."),
]


def main() -> None:
    assert len(RAW_POSES) == 24, f"Expected 24 poses, got {len(RAW_POSES)}"
    ids = [p[0] for p in RAW_POSES]
    assert ids == list(range(1, 25)), "Pose IDs must be 1..24 without gaps"

    # Export pre-generated off-duty reference sheet as WebP for the page hero
    sheet_dst = IMAGES_DIR / "ref-intel-offduty.webp"
    if OFFDUTY_REF_SRC.exists() and not sheet_dst.exists():
        im = Image.open(OFFDUTY_REF_SRC)
        im.thumbnail((1400, 1400), Image.Resampling.LANCZOS)
        im.save(sheet_dst, "WEBP", quality=90)

    records = []
    for pid, sheet, cat_en, cat_ja, tag_en, label_ja, scene in RAW_POSES:
        slug = f"pose-{pid:02d}"
        full_prompt = (
            f"{CHARACTER_LOCK} "
            f"Pose #{pid:02d} ({cat_en} — {tag_en} / {label_ja}): {scene}"
        )
        img_rel = None
        for ext in ("webp", "png", "jpg"):
            if (IMAGES_DIR / f"{slug}.{ext}").exists():
                img_rel = f"images/{slug}.{ext}"
                break
        records.append({
            "id": pid,
            "slug": slug,
            "sheet": sheet,
            "category": cat_en,
            "category_ja": cat_ja,
            "tag": tag_en,
            "label_ja": label_ja,
            "scene": scene,
            "prompt": full_prompt,
            "image": img_rel,
        })

    payload = {
        "title": "Intel: 24 Sitting Poses (Off-Duty Lookbook, Gemini)",
        "source_post": "https://x.com/japako_jp/status/2135338359459582295",
        "source_author": "@japako_jp",
        "total": len(records),
        "generated_count": sum(1 for r in records if r["image"]),
        "poses": records,
    }

    (ROOT / "prompts.json").write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    (ROOT / "data.js").write_text(
        "window.INTEL_SITTING_POSES_DATA = " + json.dumps(payload, ensure_ascii=False, indent=2) + ";\n",
        encoding="utf-8",
    )
    print(f"Built prompts.json and data.js ({payload['generated_count']}/{payload['total']} images ready).")


if __name__ == "__main__":
    main()
