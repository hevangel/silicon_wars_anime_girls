"""Build the 24 body-part focus & framing dataset for AMD (Silicon Wars) and export JSON + JS data."""

from __future__ import annotations

import json
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
REPO_ROOT = ROOT.parents[2]
IMAGES_DIR = ROOT / "images"
IMAGES_DIR.mkdir(parents=True, exist_ok=True)

CASUAL_REF_SRC = Path(
    r"C:\Users\hevan\.gemini\antigravity-cli\brain\408b1045-e2a7-4dcb-b0ff-24978791fe4e\scratch\amd_casual_ref.png"
)

STYLE_AND_IDENTITY_LOCK = (
    "Maintain the exact face, fiery crimson-red messy voluminous high ponytail with woven gold-ribbon braid, "
    "bright warm amber eyes, gold-and-black diamond drop earrings, and exact soft sunlit modern Japanese "
    "slice-of-life manga illustration style of the red-haired adult woman from the attached reference sheet: "
    "delicate fine warm-brown lineart, bright airy morning window daylight, soft warm peach skin shading, "
    "and gentle glossy hair highlights. Wholesome artistic anatomy and framing study, single full-bleed "
    "illustration (not a multi-panel chart), no text, no callout boxes, no arrows, no labels, no logos, "
    "no watermarks, no borders, square 1:1 composition."
)

# (id, sheet, category_en, category_ja, tag_en, label_ja, scene_direction)
RAW_STUDIES: list[tuple[int, int, str, str, str, str, str]] = [
    # Sheet 1: Foot Focus (足フェチ / 足の描き方 — 4 points)
    (1, 1, "Foot Focus", "足", "Toes", "足指",
     "Artistic sunlit low-angle indoor living-room composition: she sits relaxed on a bright light-oak floor wearing her cream crimson-trimmed knit cardigan, black tank top, and charcoal crimson-striped cropped lounge pants, stretching one bare foot forward in the lower foreground with soft focus on natural toe length balance, gentle rounded toe contours, and subtle clean nail sheen while she smiles warmly in the background."),
    (2, 1, "Foot Focus", "足", "Instep & Arch", "足の甲",
     "Artistic side-profile sunlit floor-level framing study of her bare foot resting gracefully on a sunlit light-oak floor beside a potted houseplant, highlighting the gentle smooth arch curve of the instep, delicate subtle tendon lines, and soft natural morning window shadows below her charcoal crimson-striped lounge pants cuff."),
    (3, 1, "Foot Focus", "足", "Heel Contour", "かかと",
     "Artistic warm sunlit low-angle back-side framing study of her bare heel lifting softly as she relaxes seated on a bright wooden floor indoors, emphasizing smooth rounded heel contours, soft warm daylight bounce, and gentle pastel shadows beneath her charcoal lounge pants cuff."),
    (4, 1, "Foot Focus", "足", "Standing Stance", "立ち姿",
     "Full-body sunlit standing portrait in a bright airy living room with sheer white curtains and a wooden bookshelf, wearing her exact cream crimson-trimmed ribbed knit cardigan over her black tank top and charcoal crimson-striped cropped lounge pants, standing relaxed barefoot on the sunlit wooden floor with natural weight shift and a cheerful warm smile."),

    # Sheet 2: Leg Focus (脚フェチ / 脚の魅力を引き出すポイント — 4 points)
    (5, 2, "Leg Focus", "脚", "Bent Knees", "膝（ひざ）",
     "Cozy sunlit living-room sofa portrait: she sits relaxed with both knees bent softly upward, wearing her cream crimson-trimmed ribbed knit cardigan over her black tank top and casual dark charcoal shorts, resting her chin comfortably in both hands with a warm smile so the smooth gentle curves of her bent knees catch the morning window light."),
    (6, 2, "Leg Focus", "脚", "Calf Line", "ふくらはぎ",
     "Bright sunlit indoor bench pose viewed from a graceful side three-quarter angle: wearing her casual crimson-trimmed open knit cardigan over her black tank top, dark charcoal athletic shorts, and crimson-and-white canvas sneakers, sitting with knees raised and arms resting lightly over her legs to highlight smooth athletic calf lines in bright window light."),
    (7, 2, "Leg Focus", "脚", "Ankle Silhouette", "足首（あしくび）",
     "Sunlit low-angle framing study focusing from mid-calf down to her crisp crimson-and-white low-top canvas sneakers as she takes a light casual step across a bright sunlit wooden floor beside a white ceramic planter, highlighting slender ankle contours and clean anklebone shading."),
    (8, 2, "Leg Focus", "脚", "Walking Stride", "歩く姿",
     "Full-body lively sunlit sidewalk walking portrait wearing her black sleeveless top with her cream crimson-trimmed cardigan tied casually or worn open, a flowing crimson-accented dark charcoal knee-length pleated skirt, a canvas tote bag, and crimson-and-white canvas sneakers, captured mid-stride with natural forward weight balance and fluttering red braided ponytail."),

    # Sheet 3: Arm & Shoulder Line (脇・肩ライン — 4 points)
    (9, 3, "Arm & Shoulder", "脇・肩ライン", "Arms-Up Stretch", "腕を上げた基本ポーズ",
     "Wholesome bright sunlit morning stretch portrait indoors: wearing her fitted sleeveless charcoal-black athletic tank top with crimson trim from the reference sheet, raising both arms happily behind her head in an energetic stretch with a radiant open smile, highlighting clean athletic shoulder and upper-arm lines."),
    (10, 3, "Arm & Shoulder", "脇・肩ライン", "Shoulder-to-Arm Curve", "肩まわりのライン",
     "Sunlit three-quarter over-the-shoulder back portrait in a bright airy studio room: wearing her sleek sleeveless charcoal-black racerback athletic tank top with crimson trim, glancing gently back toward the camera with a warm confident smile to showcase the smooth athletic line from shoulder blade to upper arm."),
    (11, 3, "Arm & Shoulder", "脇・肩ライン", "Fabric Drape & Fit", "衣服のしわと密着感",
     "Clean artistic sunlit upper-body close-up study wearing a crisp white sleeveless athletic top with subtle crimson neckline trim, raising one arm gracefully in bright daylight so realistic radial fabric folds and natural cloth tension creases around the shoulder and armhole show clear three-dimensional form."),
    (12, 3, "Arm & Shoulder", "脇・肩ライン", "Active Everyday Pose", "自然な立ち姿のバリエーション",
     "Energetic sunlit post-workout standing portrait holding a clear water bottle in one hand with a fresh white sports towel draped loosely around her neck, wearing her sleeveless charcoal-black athletic tank top, dark charcoal crimson-striped athletic shorts, and her cream crimson-trimmed cardigan slipped casually off her shoulders around her elbows."),

    # Sheet 4: Nape Focus (うなじ — 4 points)
    (13, 4, "Nape Focus", "うなじ", "Updo Nape Glance", "まとめ髪でうなじを見せる",
     "Airy sunlit over-the-shoulder close-up portrait as she lifts one hand to adjust her high fiery-red braided ponytail, looking gently back toward the camera with sparkling amber eyes and a soft smile, cleanly revealing the graceful curve of her nape above her open-neck cream crimson-trimmed knit top."),
    (14, 4, "Nape Focus", "うなじ", "Side Profile Curve", "横顔でラインを意識",
     "Crisp sunlit pure side-profile portrait beside a bright leafy window, resting one fingertip thoughtfully beneath her chin with her fiery-red hair gathered high in her braided ponytail, tracing a graceful unbroken contour from her jawline down her neck to her nape above a soft crimson-trimmed knit collar."),
    (15, 4, "Nape Focus", "うなじ", "Back-View Nape", "後ろ姿でうなじの形を見せる",
     "Gentle sunlit close-up back view of her high fiery-red braided ponytail with a few delicate loose red wisps framing the clean natural curve of her nape above the soft open scoop neckline of her cream crimson-trimmed lounge sweater against bright window daylight."),
    (16, 4, "Nape Focus", "うなじ", "Neck-to-Shoulder Line", "首から肩へのラインを描く",
     "Soft sunlit three-quarter close-up focusing from lower cheek to shoulder: her fiery-red hair swept high into her braided ponytail with a couple of wispy strands falling gracefully past her neck, wearing her cozy cream crimson-trimmed ribbed cardigan slipped lightly to one shoulder over her slim black tank strap to show the smooth line from neck to shoulder."),

    # Sheet 5: Collarbone Focus (鎖骨 — 4 points)
    (17, 5, "Collarbone Focus", "鎖骨", "Collarbone Contour", "鎖骨の基本ライン",
     "Warm sunlit close-up framing study from smiling chin down to shoulders: wearing her relaxed cream crimson-trimmed wide-neck ribbed knit sweater, highlighting the delicate natural slope from neck to shoulder and soft sunlit shadows along the collarbone contour."),
    (18, 5, "Collarbone Focus", "鎖骨", "V-Neck Framing", "ネックラインでの見せ方",
     "Refined sunlit waist-up portrait wearing a soft charcoal-gray V-neck knit top with delicate crimson collar piping and her fiery-red braided ponytail, smiling calmly toward the camera to demonstrate how a clean tasteful V-neckline frames the neck and collarbone gracefully."),
    (19, 5, "Collarbone Focus", "鎖骨", "Delicate Necklace Accent", "アクセサリーで引き立てる",
     "Sunlit close-up portrait from chin to upper chest wearing a crisp open-collar white cotton shirt with subtle crimson cuff trim, gently touching a delicate thin gold chain necklace with a tiny diamond charm resting lightly along her collarbone."),
    (20, 5, "Collarbone Focus", "鎖骨", "Everyday Window Moment", "日常シーンでの活用例",
     "Relaxed afternoon desk portrait beside a sunny window: resting her cheek gently in her palm with a warm friendly smile, wearing an effortless open-collar crisp white button-up shirt layered softly with crimson accents so the collarbone shows naturally in an everyday slice-of-life moment."),

    # Sheet 6: Hand Focus (手フェチ / 手の描き方 — 4 points)
    (21, 6, "Hand Focus", "手", "Delicate Fingertips", "指先",
     "Tender sunlit close-up portrait smiling softly as she curls her graceful bare hands lightly near her chin and lips, wearing her cozy cream crimson-trimmed ribbed knit cardigan, highlighting slender tapered fingers, natural knuckle poise, and subtle clean nail sheen."),
    (22, 6, "Hand Focus", "手", "Back of the Hand", "手の甲",
     "Cozy sunlit table portrait resting her chin happily atop her folded forearms, wearing her cream crimson-trimmed ribbed knit sweater with cuffs pushed lightly back, clearly showcasing the sleek graceful line across the back of her bare hand and wrist in warm daylight."),
    (23, 6, "Hand Focus", "手", "Open Palm Wave", "手のひら",
     "Bright cheerful winking portrait raising one open bare hand playfully toward the camera in an energetic hello wave, wearing her cozy cream crimson-trimmed ribbed knit cardigan, showing natural palm lines, warm soft skin shading, and lively finger spread."),
    (24, 6, "Hand Focus", "手", "Holding a Mug", "小物を持つ手",
     "Warm cozy afternoon portrait cradling a simple matte cream ceramic mug with both bare hands near her chest as gentle steam rises, wearing her cream crimson-trimmed ribbed knit cardigan and smiling warmly in golden sunlit window light, highlighting natural finger wrap around the cup."),
]


def main() -> None:
    assert len(RAW_STUDIES) == 24, f"Expected 24 studies, got {len(RAW_STUDIES)}"
    ids = [s[0] for s in RAW_STUDIES]
    assert ids == list(range(1, 25)), "Study IDs must be 1..24 without gaps"

    # Export pre-generated adapted casual reference sheet as WebP for the page hero
    sheet_dst = IMAGES_DIR / "ref-amd-casual.webp"
    if CASUAL_REF_SRC.exists() and not sheet_dst.exists():
        im = Image.open(CASUAL_REF_SRC)
        im.thumbnail((1400, 1400), Image.Resampling.LANCZOS)
        im.save(sheet_dst, "WEBP", quality=90)

    records = []
    for sid, sheet, cat_en, cat_ja, tag_en, label_ja, scene in RAW_STUDIES:
        slug = f"focus-{sid:02d}"
        full_prompt = (
            f"{STYLE_AND_IDENTITY_LOCK} "
            f"Study #{sid:02d} ({cat_en} — {tag_en} / {label_ja}): {scene}"
        )
        img_rel = None
        for ext in ("webp", "png", "jpg"):
            if (IMAGES_DIR / f"{slug}.{ext}").exists():
                img_rel = f"images/{slug}.{ext}"
                break
        records.append({
            "id": sid,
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
        "title": "AMD: 24 Body-Part Focus & Framing Studies (Gemini)",
        "source_post": "https://x.com/icemilk007/status/2135533636330152095",
        "source_author": "@icemilk007",
        "total": len(records),
        "generated_count": sum(1 for r in records if r["image"]),
        "studies": records,
    }

    (ROOT / "prompts.json").write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    (ROOT / "data.js").write_text(
        "window.AMD_BODY_FOCUS_DATA = " + json.dumps(payload, ensure_ascii=False, indent=2) + ";\n",
        encoding="utf-8",
    )
    print(f"Built prompts.json and data.js ({payload['generated_count']}/{payload['total']} images ready).")


if __name__ == "__main__":
    main()
