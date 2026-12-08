"""Build the 24-pose prompt dataset for Mistral AI (Silicon Wars) and export JSON + JS data."""

from __future__ import annotations

import json
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
REPO_ROOT = ROOT.parents[2]
IMAGES_DIR = ROOT / "images"
IMAGES_DIR.mkdir(parents=True, exist_ok=True)

CHARACTER_LOCK = (
    "Wholesome, bright anime illustration of Mistral from the attached character reference sheet: "
    "a cheerful elementary-school girl around 9-10 years old with light chestnut-brown soft wavy hair "
    "in low twin pigtails tied with blue-white-red tricolor ribbons, a tilted navy beret with an orange-yellow "
    "pixel M pin, bright warm amber eyes, and light freckles. Fully clothed in her periwinkle French-blue "
    "school blouse smock with white Peter Pan collar and stitched orange-yellow pixel M pocket emblem over a "
    "white-and-navy Breton striped long-sleeve shirt, modest navy shorts under her smock hem, white knee socks, "
    "and navy Mary Jane shoes (white socks only when indoors on a rug, tatami, or bed). "
    "Clean anime cel shading, warm sunlit Parisian palette, family-friendly nonsexualized schoolgirl portrayal, "
    "no text, no watermarks, no borders, square 1:1 composition."
)

# (id, sheet, category_en, category_ja, tag_en, label_ja, scene_and_pose)
RAW_POSES: list[tuple[int, int, str, str, str, str, str]] = [
    # Sheet 1: Sitting (座りポーズ 6選)
    (1, 1, "Sitting", "座り", "wariza", "女の子座り",
     "Sitting neatly in a wariza (W-sit) pose on a sunlit cream rug in a cozy Parisian classroom, hands resting gently in her lap, smiling brightly beside her orange pixel-block cat plush (Le Chat)."),
    (2, 1, "Sitting", "座り", "m legs", "M字開脚",
     "Wholesome playful M-legs floor sitting pose on a bright wooden playroom rug, knees bent outward with feet together and hands resting on her ankles, fully clothed in her French-blue smock and modest navy shorts, smiling cheerfully as she plays with colorful pixel building blocks."),
    (3, 1, "Sitting", "座り", "cross-legged", "あぐら",
     "Sitting comfortably cross-legged on a warm library floor cushion surrounded by open French storybooks and a Seyès notebook, beaming cheerfully toward the viewer in soft afternoon window light."),
    (4, 1, "Sitting", "座り", "side sitting", "横座り",
     "Side sitting gracefully with both legs tucked to one side on a sunlit park picnic blanket beneath blooming Parisian chestnut trees, leaning lightly on one palm with a warm cheerful smile."),
    (5, 1, "Sitting", "座り", "hugging own legs", "体育座り",
     "Sitting in a cozy hugging-own-legs (taiiku-zuwari) pose on a sunny wooden veranda step, arms wrapped warmly around her knees while resting her chin lightly near her knees with an inquisitive bright smile."),
    (6, 1, "Sitting", "座り", "kneeling", "膝立ち",
     "Kneeling upright on a soft sunlit living-room rug with hands resting neatly on her thighs, looking up enthusiastically as she prepares to build a neat tower of wooden blocks."),

    # Sheet 2: Lying / Floor (寝・床ポーズ 6選)
    (7, 2, "Lying & Floor", "寝・床", "lying on stomach", "うつ伏せ",
     "Lying on her stomach on a cozy sunlit bedroom rug, propping her chin on both folded hands with one socked foot playfully lifted behind her, sketching happily beside an open notebook and colored pencils."),
    (8, 2, "Lying & Floor", "寝・床", "on back", "仰向け",
     "Lying relaxed on her back on a checkered picnic blanket in a sunlit green Parisian park, arms resting gently at her sides, gazing cheerfully up at soft white clouds drifting across the blue sky."),
    (9, 2, "Lying & Floor", "寝・床", "lying on side", "横向き寝",
     "Curled up peacefully lying on her side on a cozy pastel quilted sofa cushion for an afternoon nap, eyes gently closed with a serene little smile, hugging her orange pixel cat plush."),
    (10, 2, "Lying & Floor", "寝・床", "on back, knees up", "仰向け膝立て",
     "Lying cheerfully on her back with both knees bent up on a bright sunlit playroom floor mat, smiling warmly toward the camera with soft golden daylight streaming through a tall window."),
    (11, 2, "Lying & Floor", "寝・床", "all fours", "四つん這い",
     "Wholesome playful all-fours pose on hands and knees on a sunlit study rug, looking happily toward the viewer as she reaches for a rolling orange crayon next to her pixel cat plush."),
    (12, 2, "Lying & Floor", "寝・床", "cat stretch", "猫の伸び",
     "Wholesome morning cat-stretch yoga pose on a soft floor mat in warm morning sunlight, hands planted forward and back gently arched while stretching playfully alongside her Le Chat pixel cat plush."),

    # Sheet 3: Standing (立ちポーズ 6選)
    (13, 3, "Standing", "立ち", "standing leg up", "片脚上げ",
     "Playful energetic standing-leg-up balance pose on a sunlit Parisian schoolyard patio, lifting one socked leg high with joyful ballet-like balance and a wide triumphant grin."),
    (14, 3, "Standing", "立ち", "looking back", "振り返り",
     "Standing on a charming sunlit cobblestone Paris lane with her tan leather cartable satchel, turning smoothly to look back over her shoulder with a lively smile and fluttering twin pigtails."),
    (15, 3, "Standing", "立ち", "arms up", "伸び",
     "Standing in a bright morning courtyard stretching both arms high into a big V overhead, eyes crinkled in a radiant happy laugh under golden sunlight."),
    (16, 3, "Standing", "立ち", "leaning forward", "前かがみ",
     "Standing in a sunny flower-lined courtyard leaning forward curiously with hands resting lightly on her thighs, looking brightly into the camera as if sharing an exciting open-source discovery."),
    (17, 3, "Standing", "立ち", "contrapposto", "片足重心",
     "Standing proudly in a classic contrapposto weight-shift pose with hands on her hips on a bright Parisian terrace, one leg relaxed slightly forward, cheerful confident smile."),
    (18, 3, "Standing", "立ち", "leaning on wall", "壁にもたれる",
     "Leaning casually with her back against a warm sunlit cream stone wall beside a Parisian café awning, one knee lightly bent, relaxed cheerful expression."),

    # Sheet 4: Scene (場面ポーズ 6選)
    (19, 4, "Scene", "場面", "seiza", "正座",
     "Sitting politely in formal seiza posture on woven tatami mats in a bright peaceful Japanese room with small potted bonsai trees and soft shoji-screen sunlight, hands resting neatly on her lap."),
    (20, 4, "Scene", "場面", "sitting reversed on chair", "椅子に逆向き座り",
     "Sitting reversed astride a warm wooden classroom chair, resting her forearms and chin playfully across the top of the chair back with a bright welcoming grin in warm window light."),
    (21, 4, "Scene", "場面", "sitting on bed edge", "ベッドの縁",
     "Sitting cheerfully on the edge of a cozy sunlit Parisian bedroom bed with both hands braced lightly on the quilt and legs swinging above the floor, her orange pixel cat plush sitting beside her."),
    (22, 4, "Scene", "場面", "sitting on stairs", "階段座り",
     "Sitting neatly on a warm sunlit wooden indoor staircase beside potted green plants, hands folded calmly in her lap with a sweet friendly smile."),
    (23, 4, "Scene", "場面", "head rest", "頬杖",
     "Seated at a wooden café table resting her cheek on one palm in a thoughtful head-rest pose, with a steaming cup of hot chocolate, a golden croissant on a small plate, and a Seyès notebook in front of her."),
    (24, 4, "Scene", "場面", "looking out window", "窓辺",
     "Standing beside a tall sunlit open Parisian apartment window with sheer white curtains, viewed in three-quarter back profile as she looks happily out toward sunlit rooftops and the distant Eiffel Tower."),
]


def main() -> None:
    assert len(RAW_POSES) == 24, f"Expected 24 poses, got {len(RAW_POSES)}"
    ids = [p[0] for p in RAW_POSES]
    assert ids == list(range(1, 25)), "Pose IDs must be 1..24 without gaps"

    # Export Mistral character sheet as WebP for the page hero
    sheet_src = REPO_ROOT / "characters" / "mistral-ai" / "character_sheet.png"
    sheet_dst = IMAGES_DIR / "ref-mistral-sheet.webp"
    if sheet_src.exists() and not sheet_dst.exists():
        im = Image.open(sheet_src)
        im.thumbnail((1400, 1400), Image.Resampling.LANCZOS)
        im.save(sheet_dst, "WEBP", quality=88)

    records = []
    for pid, sheet, cat_en, cat_ja, tag_en, label_ja, scene in RAW_POSES:
        slug = f"pose-{pid:02d}"
        full_prompt = (
            f"{CHARACTER_LOCK} "
            f"Pose tag: {tag_en}. "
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
            "ref_pose": f"refs/poses/{slug}.jpg",
            "ref_sheet": f"refs/sheets/sheet-{sheet:02d}.jpg",
            "image": img_rel,
        })

    payload = {
        "title": "Mistral: 24 Named Poses Dictionary (Gemini)",
        "character": {
            "id": "mistral-ai",
            "name": "Mistral AI",
            "epithet": "The Tiny Titan of Europe",
            "reference": "characters/mistral-ai/character_sheet.png",
            "hero_ref": "images/ref-mistral-sheet.webp",
        },
        "source": {
            "author": "ナオミチ (@comback_nao6)",
            "url": "https://x.com/comback_nao6/status/2125543019265069095",
            "note": "24 essential named poses across Sitting, Lying/Floor, Standing, and Scene categories",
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
        "window.MISTRAL_POSES_DATA = " + json.dumps(payload, ensure_ascii=False) + ";\n",
        encoding="utf-8",
    )
    print(f"Wrote prompts.json and data.js ({len(records)} poses, {payload['generated_count']} generated).")


if __name__ == "__main__":
    main()
