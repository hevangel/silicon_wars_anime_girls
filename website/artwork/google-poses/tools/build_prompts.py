"""Build the 24-pose prompt dataset for Google (Silicon Wars) and export JSON + JS data."""

from __future__ import annotations

import json
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
REPO_ROOT = ROOT.parents[2]
IMAGES_DIR = ROOT / "images"
IMAGES_DIR.mkdir(parents=True, exist_ok=True)

CHARACTER_LOCK = (
    "Maintain the exact facial features, hairstyle, hair color, eye color, outfit, and proportions "
    "of the girl from the attached character reference sheet: a cheerful adult anime girl with a messy "
    "dark high ponytail with rainbow streaks (red, orange, yellow, green, blue), a gold star hairpin, "
    "and sparkling teal-green eyes. Fully clothed in her white oversized sweatshirt with its colorful "
    "chest design, rainbow crossbody strap and satchel, colorful bracelets, dark navy belt "
    "with gold buckle and one small white car plush charm, dark indigo cropped pants with "
    "colorful stitch accents, and mismatched colorful high-top sneakers. No sunglasses on her head "
    "and no headphones around her neck. Clean anime cel shading, bright natural daylight, "
    "no text, no watermarks, no borders, square 1:1 composition."
)

# (id, sheet, category_en, category_ja, tag_en, label_ja, scene_and_pose)
RAW_POSES: list[tuple[int, int, str, str, str, str, str]] = [
    # Sheet 1: Classic Cuteness (王道の可愛さ 6選)
    (1, 1, "Classic Cuteness", "王道の可愛さ", "Sleeve Cover", "萌え袖",
     "Upper-body portrait in a sunlit campus courtyard, pulling the long white sleeves of her oversized sweatshirt over her hands in a classic moe-sleeve (sleeve cover) gesture, resting her fingertips near her chin with a soft cheerful smile."),
    (2, 1, "Classic Cuteness", "王道の可愛さ", "Looking Up", "上目遣い",
     "Close three-quarter portrait looking up at the camera with wide sparkling teal-green eyes (uwamezukai / looking up), chin slightly tucked and a bright, curious smile in warm afternoon sunlight."),
    (3, 1, "Classic Cuteness", "王道の可愛さ", "Head Tilt", "小首かしげ",
     "Charming waist-up pose tilting her head slightly to one side (head tilt) with her messy rainbow-streaked high ponytail swaying gently, holding her cute little green robot plush beside her shoulder with an inquisitive smile."),
    (4, 1, "Classic Cuteness", "王道の可愛さ", "Finger Heart", "指ハート",
     "Bright sunlit portrait making a cute finger heart with her thumb and index finger held near her cheek, winking lightly with a cheerful grin and colorful bracelets visible on her wrist."),
    (5, 1, "Classic Cuteness", "王道の可愛さ", "Cat Paw Pose", "猫パンチ",
     "Playful waist-up pose curling both hands softly into cute cat-paw fists near her cheeks (nyan-nyan cat paw pose) with a lively, mischievous grin in a bright studio-like sunlit library."),
    (6, 1, "Classic Cuteness", "王道の可愛さ", "Shushing Pose", "内緒のポーズ",
     "Close-up portrait pressing one index finger gently against her smiling lips in a playful shushing secret pose, leaning slightly forward as if sharing an unreleased research paper."),

    # Sheet 2: Heart-Fluttering (胸キュン仕草 6選)
    (7, 2, "Heart-Fluttering", "胸キュン仕草", "Shy Mouth Cover", "照れ隠し",
     "Sweet waist-up portrait covering her mouth shyly with the back of her oversized white sweatshirt sleeve, cheeks lightly blushing and sparkling teal-green eyes looking warmly at the viewer."),
    (8, 2, "Heart-Fluttering", "胸キュン仕草", "Puffing Cheeks", "ほっぺぷくっ",
     "Adorable close-up portrait puffing out her cheeks playfully in a cute pout, eyebrows slightly raised and hands resting on her rainbow crossbody strap in bright morning light."),
    (9, 2, "Heart-Fluttering", "胸キュン仕草", "Looking Back Smile", "見返り笑顔",
     "Three-quarter view walking along a sunlit tree-lined campus path, turning her head smoothly to look back over her shoulder with a radiant smile and her rainbow-streaked ponytail catching the breeze."),
    (10, 2, "Heart-Fluttering", "胸キュン仕草", "Wink", "ウインク",
     "Vibrant portrait giving a bright, energetic wink with one eye closed and a beaming smile, tilting her head lightly under warm golden-hour sunlight."),
    (11, 2, "Heart-Fluttering", "胸キュン仕草", "Side Peace Sign", "横ピース",
     "Cheerful waist-up pose holding a crisp horizontal peace sign next to her eye (side peace sign) with a bright carefree smile in a sunlit outdoor plaza."),
    (12, 2, "Heart-Fluttering", "胸キュン仕草", "Two-Hand Heart", "両手ハート",
     "Full-hearted waist-up pose forming a big symmetrical heart shape with both hands in front of her oversized white sweatshirt, beaming happily at the camera."),

    # Sheet 3: Cute Reactions (反応が可愛い 6選)
    (13, 3, "Cute Reactions", "反応が可愛い", "Surprised Expression", "びっくり",
     "Expressive portrait with wide sparkling teal-green eyes and an adorable surprised 'oh!' expression, hands raised slightly near her shoulders as if she just discovered an unexpected result."),
    (14, 3, "Cute Reactions", "反応が可愛い", "Playful Tongue Out", "舌ペロ",
     "Cheeky, upbeat portrait sticking the tip of her tongue out playfully (tehepero) while lightly tapping her head with one hand and grinning brightly."),
    (15, 3, "Cute Reactions", "反応が可愛い", "Side Glance", "横目でチラッ",
     "Candid portrait glancing sideways toward the viewer out of the corner of her eyes with a subtle, amused half-smile in soft sunlit window light."),
    (16, 3, "Cute Reactions", "反応が可愛い", "Nose Scrunch Smile", "鼻くしゃ笑顔",
     "Joyful close-up portrait laughing with a cute nose-scrunch smile, eyes crinkled happily and both hands hugging her cute little green robot plush."),
    (17, 3, "Cute Reactions", "反応が可愛い", "Fist Pump", "片手ガッツポーズ",
     "Energetic waist-up pose pumping one fist cheerfully in the air in a spirited victory fist-pump, beaming with excitement in a bright sunlit courtyard."),
    (18, 3, "Cute Reactions", "反応が可愛い", "Teary Eyes", "うるうる",
     "Tender close-up portrait with big glistening, slightly teary sparkling eyes (uruuru) and a soft pleading expression, clutching the strap of her rainbow satchel."),

    # Sheet 4: Full of Charm (愛嬌たっぷり 6選)
    (19, 4, "Full of Charm", "愛嬌たっぷり", "Playful Leg Lift", "片足を後ろに曲げる",
     "Full-body sunlit standing pose lifting one mismatched high-top sneaker playfully behind her (playful leg lift), leaning forward slightly with a cheerful smile and her tiny white car plush charm visible on her navy belt."),
    (20, 4, "Full of Charm", "愛嬌たっぷり", "Hair Tuck", "髪を耳にかける",
     "Graceful waist-up portrait gently tucking a rainbow-streaked strand of hair behind her ear with one hand, revealing her gold star hairpin and smiling softly in warm afternoon light."),
    (21, 4, "Full of Charm", "愛嬌たっぷり", "Gentle Twirl", "スカートふわり",
     "Full-body joyful mid-twirl pose in a sunlit park plaza, her oversized white sweatshirt hem, rainbow crossbody satchel, and high ponytail swirling lightly in the motion as she smiles brightly."),
    (22, 4, "Full of Charm", "愛嬌たっぷり", "Leaning Forward", "後ろ手で前かがみ",
     "Full-body pose clasping both hands behind her back and leaning forward toward the camera with a curious, friendly smile, her dark indigo cropped pants and mismatched sneakers clearly visible."),
    (23, 4, "Full of Charm", "愛嬌たっぷり", "Beckoning Gesture", "手招き",
     "Inviting waist-up pose waving one hand gently forward in a playful beckoning gesture, inviting the viewer closer with a bright, welcoming grin."),
    (24, 4, "Full of Charm", "愛嬌たっぷり", "Double Hand Wave", "両手でばいばい",
     "Full-body cheerful goodbye pose waving both hands high in the air in an energetic double hand wave, smiling widely under a clear blue sky."),
]


def main() -> None:
    assert len(RAW_POSES) == 24, f"Expected 24 poses, got {len(RAW_POSES)}"
    ids = [p[0] for p in RAW_POSES]
    assert ids == list(range(1, 25)), "Pose IDs must be 1..24 without gaps"

    # Export Google character sheet as WebP for the page hero
    sheet_src = REPO_ROOT / "characters" / "google" / "character_sheet.png"
    sheet_dst = IMAGES_DIR / "ref-google-sheet.webp"
    if sheet_src.exists() and not sheet_dst.exists():
        im = Image.open(sheet_src)
        im.thumbnail((1400, 1400), Image.Resampling.LANCZOS)
        im.save(sheet_dst, "WEBP", quality=88)

    records = []
    for pid, sheet, cat_en, cat_ja, tag_en, label_ja, scene in RAW_POSES:
        slug = f"pose-{pid:02d}"
        full_prompt = (
            f"{CHARACTER_LOCK} "
            f"Pose #{pid:02d}: {tag_en} ({label_ja}). "
            f"Scene & pose: {scene}"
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
        "title": "Google: 24 Charming Poses & Gestures (Gemini)",
        "source_post": "https://x.com/yukijiokuribito/status/2134958332540571987",
        "source_author": "@yukijiokuribito",
        "total": len(records),
        "generated_count": sum(1 for r in records if r["image"]),
        "poses": records,
    }

    (ROOT / "prompts.json").write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    (ROOT / "data.js").write_text(
        "window.GOOGLE_POSES_DATA = " + json.dumps(payload, ensure_ascii=False, indent=2) + ";\n",
        encoding="utf-8",
    )
    print(f"Built prompts.json and data.js ({payload['generated_count']}/{payload['total']} images ready).")


if __name__ == "__main__":
    main()
