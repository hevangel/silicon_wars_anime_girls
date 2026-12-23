import json
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent

ANGLES = [
    # 01 基本の角度 (Basic Angles)
    ("001", "front_bust_up", "01 基本の角度", "front view, bust-up", "正面", "quiet residential street in soft daylight"),
    ("002", "three_quarter_upper", "01 基本の角度", "three-quarter view, upper body", "斜め正面", "outside a warm wooden-framed bookshop"),
    ("003", "profile_close_up", "01 基本の角度", "profile view, close-up", "横顔", "by a sunlit window indoors"),
    ("004", "behind_three_quarter_look_back", "01 基本の角度", "from behind three-quarter, looking back", "斜め後ろ", "tree-lined sunlit promenade"),
    ("005", "side_full_body", "01 基本の角度", "from side, full body", "真横", "bright park plaza with a fountain under blue sky"),
    ("006", "above_looking_up", "01 基本の角度", "from above, looking up at viewer", "見下ろし", "bright stone-tiled courtyard"),
    ("007", "below_looking_down", "01 基本の角度", "from below, looking down at viewer", "見上げ", "open blue sky with soft white clouds"),
    ("008", "bust_up_front", "01 基本の角度", "bust-up, front view, leaning slightly forward", "バストアップ", "soft warm indoor lighting"),
    ("009", "upper_body_front", "01 基本の角度", "upper body, front view, holding a neat parcel/notebook", "上半身", "outside a cozy cafe storefront"),
    ("010", "full_body_front", "01 基本の角度", "full body, front view", "全身", "pedestrian bridge lined with green trees"),
    ("011", "below_three_quarter_full", "01 基本の角度", "from below three-quarter, full body", "斜め下から", "modern glass office towers under bright sky"),
    ("012", "directly_behind_upper", "01 基本の角度", "from directly behind, upper body", "真後ろ", "sunlit train station concourse at golden hour"),

    # 02 特殊な角度 (Special Angles)
    ("013", "fisheye_close_up", "02 特殊な角度", "fisheye lens, close-up, reaching toward camera", "魚眼", "colorful outdoor plaza"),
    ("014", "below_full_body_aori", "02 特殊な角度", "from below, full body, leaning forward with hands on knees", "あおり", "bright blue sky and distant city skyline"),
    ("015", "high_diagonal_full", "02 特殊な角度", "high diagonal view, full body", "俯瞰", "patterned stone plaza pavement"),
    ("016", "directly_overhead_top_down", "02 特殊な角度", "directly overhead, top-down", "真上", "sunlit pavement"),
    ("017", "low_angle_upper", "02 特殊な角度", "low angle, upper body, arms crossed", "ローアングル", "rooftop railing with clouds behind"),
    ("018", "high_angle_full", "02 特殊な角度", "high angle, full body, hand shading eyes", "ハイアングル", "sunny sunflower field path"),
    ("019", "back_of_head_ecu", "02 特殊な角度", "back of head, extreme close-up", "背面", "soft sunlit green foliage"),
    ("020", "behind_full_walking_away", "02 特殊な角度", "from behind, full body, walking away", "後ろ姿", "lively European-style shopping street"),
    ("021", "profile_ecu_face_focus", "02 特殊な角度", "profile extreme close-up, face focus", "横顔アップ", "warm sunset sky glow"),
    ("022", "face_close_up_front", "02 特殊な角度", "face close-up, front view", "顔クローズ", "soft neutral studio daylight"),
    ("023", "mirror_reflection_front", "02 特殊な角度", "reflection in a mirror, front view", "鏡越し", "warm indoor room reflected in an oval wooden mirror"),
    ("024", "peeking_door_gap", "02 特殊な角度", "peeking through a door gap", "覗き込み", "warm sunlit doorway"),

    # 03 感情・表情 (Emotions & Expressions)
    ("025", "teary_sparkling_eyes", "03 感情・表情", "teary sparkling eyes, close-up, hands clasped", "うるうる目", "soft warm indoor background"),
    ("026", "crying_tears_falling", "03 感情・表情", "crying face, tears falling, holding handkerchief", "泣き顔", "soft minimal background"),
    ("027", "big_happy_smile_cu", "03 感情・表情", "big happy smile, close-up", "笑顔アップ", "dappled sunlight in a green park"),
    ("028", "embarrassed_blushing", "03 感情・表情", "embarrassed blushing face, hands near cheeks", "照れ顔", "soft warm background"),
    ("029", "angry_pouting", "03 感情・表情", "angry pouting face, arms crossed", "怒り顔", "cozy indoor living room"),
    ("030", "surprised_hands_up", "03 感情・表情", "surprised face, hands up", "驚き顔", "library bookshelves"),
    ("031", "troubled_wry_face", "03 感情・表情", "troubled wry face, sweatdrop, finger on cheek", "困り顔", "soft pastel background"),
    ("032", "expressionless_blank", "03 感情・表情", "expressionless blank face, front close-up", "無表情", "clean neutral white background"),
    ("033", "gentle_warm_smile_3q", "03 感情・表情", "gentle warm smile, three-quarter", "ほほえみ", "sunlit wooden desk room"),
    ("034", "mischievous_sly_face", "03 感情・表情", "mischievous sly face, finger near lips", "いたずら顔", "soft clean background"),
    ("035", "winking_pointing_cheek", "03 感情・表情", "winking, pointing at cheek", "ウインク", "bright cafe street"),
    ("036", "yawning_sleepy_morning", "03 感情・表情", "yawning, sleepy morning, hand over mouth", "あくび", "soft sunlit morning room"),

    # 04 シーン別 (Scenes)
    ("037", "bed_before_sleep", "04 シーン別", "in bed before sleep, bedside view, peaceful eyes closed", "寝る前", "warm bedroom in soft evening light, wearing cozy navy-teal pajamas"),
    ("038", "writing_at_desk", "04 シーン別", "writing at a desk under a warm desk lamp", "机に向かって", "evening study room with bookshelves"),
    ("039", "bed_hugging_cushion", "04 シーン別", "sitting on a bed hugging a cushion", "ベッドの上", "bright morning bedroom, wearing cozy navy-teal pajamas"),
    ("040", "after_bath_towel", "04 シーン別", "after a bath, towel around neck, holding water bottle", "お風呂上がり", "bright living room, wearing cozy navy-teal loungewear"),
    ("041", "standing_by_window", "04 シーン別", "standing by a window, hand lightly on glass, looking back", "窓際", "sunlit window overlooking city street"),
    ("042", "rooftop_city_skyline", "04 シーン別", "on a rooftop, city skyline, breeze in hair", "屋上", "school/office rooftop behind chain-link fence"),
    ("043", "cafe_table_latte", "04 シーン別", "sitting at a cafe table holding a warm mug", "カフェ", "sunlit wooden cafe interior"),
    ("044", "standing_in_classroom", "04 シーン別", "standing in a classroom, full body", "教室", "quiet sunlit classroom with wooden desks"),
    ("045", "park_path_pigeons", "04 シーン別", "standing on a park path", "公園", "sunlit park walkway with trees and pigeons"),
    ("046", "relaxing_sofa_home", "04 シーン別", "relaxing at home on a sofa, knees tucked", "部屋着", "warm lamp-lit living room at dusk, wearing cozy navy-teal loungewear"),
    ("047", "library_reaching_book", "04 シーン別", "reaching for a book on a high shelf in a library", "図書室", "tall wooden library bookshelves"),
    ("048", "train_platform", "04 シーン別", "standing on a train platform with a commuter train behind", "駅ホーム", "bright outdoor train station platform"),

    # 05 ポーズ・アクション (Poses & Actions)
    ("049", "foreshortening_reaching", "05 ポーズ・アクション", "foreshortening, reaching hand toward viewer", "手を伸ばす", "bright outdoor street"),
    ("050", "peace_sign_beside_face", "05 ポーズ・アクション", "peace sign beside face", "ピース", "warm lantern-lit festival street at dusk"),
    ("051", "looking_back_walking", "05 ポーズ・アクション", "looking back while walking down a brick alley", "振り向く", "sunlit brick alleyway"),
    ("052", "sweeping_hair_back_3q", "05 ポーズ・アクション", "sweeping hair back, three-quarter", "髪をかきあげる", "coastal promenade with blue sea behind"),
    ("053", "crouching_to_cat", "05 ポーズ・アクション", "crouching down to greet a small tabby cat", "しゃがむ", "sunlit park path"),
    ("054", "lying_stomach_grass", "05 ポーズ・アクション", "lying on stomach on green grass, chin in hands, feet kicked up", "寝そべる", "sunny green meadow"),
    ("055", "sitting_stone_steps", "05 ポーズ・アクション", "sitting on stone steps, knees together", "座る", "sunlit shrine or park stone staircase"),
    ("056", "walking_toward_viewer", "05 ポーズ・アクション", "walking toward viewer, full body", "歩く", "quaint European cobblestone street"),
    ("057", "running_toward_viewer", "05 ポーズ・アクション", "running toward viewer, full body, dynamic stride", "走る", "sunlit neighborhood street"),
    ("058", "looking_up_kiss_cu", "05 ポーズ・アクション", "looking up, playful kiss face close-up", "見上げるキス", "soft warm daylight"),
    ("059", "double_peace_signs", "05 ポーズ・アクション", "double peace signs, cheerful grin", "両手ピース", "warm evening festival lanterns"),
    ("060", "jumping_mid_air_full", "05 ポーズ・アクション", "jumping in mid-air, full body, arms spread wide", "ジャンプ", "bright park lawn under blue sky"),

    # 06 距離・フレーミング (Distance & Framing)
    ("061", "extreme_face_cu_cropped", "06 距離・フレーミング", "extreme face close-up, cropped", "顔ドアップ", "soft clean light"),
    ("062", "eyes_only_ecu", "06 距離・フレーミング", "eyes only, extreme close-up showing her amber eyes and fine wire-frame glasses", "目だけアップ", "clean bright background"),
    ("063", "mouth_chin_cu", "06 距離・フレーミング", "mouth and chin close-up, subtle confident smile", "口元アップ", "soft daylight"),
    ("064", "hands_cu_cup", "06 距離・フレーミング", "hands close-up holding a steaming mug on a wooden table", "手元アップ", "warm cozy cafe table"),
    ("065", "feet_cu_from_above", "06 距離・フレーミング", "feet close-up from above, POV looking down at her dark ankle boots and coatdress hem", "足元アップ", "petal-strewn stone pavement"),
    ("066", "silhouette_window", "06 距離・フレーミング", "silhouette against a bright window, side profile full body", "シルエット", "dark indoor room with bright sunlit window"),
    ("067", "backlit_sun_flare", "06 距離・フレーミング", "backlit with warm golden sun flare, looking back", "逆光", "golden-hour meadow"),
    ("068", "over_shoulder_looking_back", "06 距離・フレーミング", "over the shoulder framing, looking back on a city street", "肩越し", "sunlit urban street"),
    ("069", "very_close_bench", "06 距離・フレーミング", "very close, sitting beside viewer on a park bench", "隣から至近距離", "dappled sunlight on a wooden park bench"),
    ("070", "very_long_shot_tiny", "06 距離・フレーミング", "very long shot, tiny figure walking along a winding trail", "遠景", "expansive rolling green hills under blue sky"),
    ("071", "frame_within_frame_doorway", "06 距離・フレーミング", "frame within a frame, standing centered inside a wooden doorway", "額縁構図", "bright minimalist room"),
    ("072", "keyhole_vignette_view", "06 距離・フレーミング", "keyhole vignette view, leaning forward curiously", "のぞき穴風", "warm room framed by a dark keyhole mask"),

    # 07 小物といっしょ (With Props)
    ("073", "holding_umbrella_3q", "07 距離・小物 / 07 小物といっしょ", "holding an open umbrella, three-quarter high angle", "傘", "wet rainy pavement"),
    ("074", "reading_book_window", "07 小物といっしょ", "reading a book seated by a sunlit window", "本を読む", "cozy window seat"),
    ("075", "looking_at_smartphone", "07 小物といっしょ", "looking at a smartphone with both hands", "スマホを見る", "soft evening street lights"),
    ("076", "holding_camera_to_eye", "07 小物といっしょ", "holding a vintage camera up to her eye", "カメラを構える", "golden autumn park foliage"),
    ("077", "holding_warm_drink", "07 小物といっしょ", "holding a warm takeaway coffee cup with both hands", "飲み物を両手持ち", "snowy winter town street"),
    ("078", "hugging_teddy_bear", "07 小物といっしょ", "hugging a big brown teddy bear on a sofa", "ぬいぐるみ抱き", "cozy indoor living room"),
    ("079", "holding_flower_bouquet", "07 小物といっしょ", "holding a lush bouquet of colorful flowers", "花束", "outside a bright flower shop"),
    ("080", "playing_acoustic_guitar", "07 小物といっしょ", "sitting on a stool playing an acoustic guitar", "ギター", "warm acoustic cafe corner"),
    ("081", "biting_taiyaki_snack", "07 小物といっしょ", "biting a warm taiyaki pastry snack with both hands", "お菓子を食べる", "warm evening festival stalls"),
    ("082", "reading_letter_postbox", "07 小物といっしょ", "reading a letter beside a red postbox", "手紙を読む", "quiet town sidewalk"),
    ("083", "holding_colorful_balloons", "07 小物といっしょ", "holding colorful balloons and laughing", "風船", "sunny park gate"),
    ("084", "adjusting_round_glasses", "07 小物といっしょ", "gently adjusting her fine wire-frame round glasses with one finger", "眼鏡をかける", "bright sunlit cafe"),

    # 08 季節・天候 (Seasons & Weather)
    ("085", "under_cherry_blossoms", "08 季節・天候", "under blooming pink cherry blossoms, petals drifting", "桜の下", "spring riverside path"),
    ("086", "rainy_day_clear_umbrella", "08 季節・天候", "rainy day, holding a clear vinyl umbrella, checking raindrops with palm", "雨の日", "rainy city street with reflections"),
    ("087", "snowfall_catching_snowflakes", "08 季節・天候", "snowfall, wearing a scarf and gloves, catching snowflakes", "雪", "snowy evening street with warm lamps"),
    ("088", "autumn_maple_leaf", "08 季節・天候", "holding up a red autumn maple leaf", "紅葉", "red-and-gold autumn park path"),
    ("089", "seaside_wind_in_hair", "08 季節・天候", "seaside promenade, ocean breeze blowing her hair", "海辺", "sunny blue ocean seawall"),
    ("090", "sunset_side_view", "08 季節・天候", "sunset, side view overlooking glowing city", "夕焼け", "scenic overlook at golden sunset"),
    ("091", "starry_night_pointing_up", "08 季節・天候", "starry night sky, pointing up toward the Milky Way", "星空", "clear night hilltop"),
    ("092", "fireworks_summer_festival", "08 季節・天候", "watching colorful fireworks at a summer festival from behind three-quarter", "花火", "night festival street with glowing lanterns"),
    ("093", "kotatsu_mandarin_orange", "08 季節・天候", "sitting at a warm kotatsu peeling a mandarin orange", "こたつ", "cozy sunlit tatami room"),
    ("094", "summer_tree_shade_fan", "08 季節・天候", "sitting in summer tree shade holding a round paper fan", "夏の木陰", "lush green summer park"),
    ("095", "kicking_ginkgo_leaves", "08 季節・天候", "playfully kicking golden fallen ginkgo leaves", "落ち葉", "golden ginkgo-lined avenue"),
    ("096", "sunrise_stretch_river", "08 季節・天候", "sunrise stretch by a river, back view arms raised wide", "朝日", "calm riverside at golden sunrise"),

    # 09 視点いろいろ (Various Perspectives)
    ("097", "pov_holding_hands", "09 視点いろいろ", "POV, holding viewer's hand and leading them forward while looking back smiling", "彼氏目線", "busy sunlit shopping street"),
    ("098", "photobombing_selfie", "09 視点いろいろ", "photobombing a friend's selfie from behind with a cheerful thumbs-up", "自撮りに映り込む", "sunny park"),
    ("099", "cats_eye_ultra_low", "09 視点いろいろ", "cat's eye view, ultra low angle, crouching down to look at a camera on the ground", "猫目線", "sunlit garden path"),
    ("100", "through_cafe_window", "09 視点いろいろ", "seen through a cafe window from outside, waving softly", "窓越し", "warm cafe interior behind glass with street reflections"),
    ("101", "peeking_behind_curtain", "09 視点いろいろ", "peeking out from behind a long cream curtain", "カーテン越し", "bright sunlit room"),
    ("102", "bottom_of_stairs_up", "09 視点いろいろ", "from the bottom of stairs, looking up as she waves from the landing", "階段下から", "classic sunlit indoor staircase"),
    ("103", "top_of_stairs_down", "09 視点いろいろ", "from the top of stairs, looking down as she walks up holding the handrail", "階段上から", "warm wooden indoor staircase"),
    ("104", "holding_train_strap", "09 視点いろいろ", "holding an overhead train strap inside a sunlit commuter train", "電車のつり革", "bright train interior"),
    ("105", "selfie_arm_extended", "09 視点いろいろ", "selfie style, arm extended toward camera", "自撮り風", "sunny town street"),
    ("106", "back_view_mirror", "09 視点いろいろ", "back view reflected in a full-length mirror", "鏡に映る後ろ姿", "bright dressing room"),
    ("107", "shop_window_reflection", "09 視点いろいろ", "face reflected in illuminated shop window glass at dusk", "ガラス反射", "evening city street with warm shop lights"),
    ("108", "reflection_in_puddle", "09 視点いろいろ", "upside-down reflection in a clear rainwater puddle with her boots at the top edge", "水たまり反射", "blue sky reflected in puddle after rain"),
]


def build():
    records = []
    md_lines = [
        "# Marvell — 108 Camera Angles & Compositions Prompt Library",
        "",
        "Reference post: https://x.com/comback_nao6/status/2131509332332220500",
        "Character reference: `characters/marvell/character_sheet.png`",
        "",
    ]

    for num, slug, category, en_prompt, jp_label, setting in ANGLES:
        outfit_note = (
            "wearing her signature belted knee-length white engineering coatdress with storm collar, rolled sleeves, "
            "navy high-neck inset, Marvell emblem on the right upper sleeve, copper piping, teal harness, and dark ankle work boots with teal stitching"
            if num not in {"037", "039", "040", "046"}
            else "wearing cozy navy-and-teal loungewear/pajamas fitting the home scene"
        )

        image_prompt = (
            f"Using the attached Marvell character model sheet as strict character reference, "
            f"generate a single clean anime illustration (no grid, no panels, no text labels, no watermarks). "
            f"Character: Marvell, 20-year-old woman with amber eyes behind fine wire-frame round glasses, "
            f"jaw-length asymmetrical navy-black bob hair with a deep-teal left-side streak, small angular Marvell hair clip, and teal-and-gold diamond earrings, "
            f"{outfit_note}. "
            f"Camera & Composition ({num} {jp_label}): {en_prompt}. "
            f"Setting: {setting}. Keep lighting, perspective, and anatomy crisp and cohesive."
        )
        video_prompt = (
            f"Animate this image of Marvell smoothly for 5 seconds in clean anime style. "
            f"Keep her exact navy-black asymmetrical bob with deep-teal streak, fine wire-frame glasses, and outfit consistent. "
            f"Camera & Motion ({num} {jp_label} / {en_prompt}): subtle natural camera drift and lifelike hair, coatdress, and expression motion in {setting}."
        )
        records.append({
            "id": num,
            "slug": f"{num}_{slug}",
            "category": category,
            "jp_label": jp_label,
            "en_prompt": en_prompt,
            "setting": setting,
            "image_prompt": image_prompt,
            "video_prompt": video_prompt,
        })
        md_lines.extend([
            f"## {num}. {jp_label} — {en_prompt}",
            f"- **Category**: {category}",
            f"- **Slug**: `{num}_{slug}`",
            f"- **Setting**: {setting}",
            f"- **Gemini Image Prompt**: {image_prompt}",
            f"- **Video Prompt**: {video_prompt}",
            "",
        ])

    (BASE_DIR / "prompts.json").write_text(
        json.dumps(records, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    (BASE_DIR / "prompts.md").write_text("\n".join(md_lines), encoding="utf-8")
    print(f"Wrote {len(records)} prompts to prompts.json and prompts.md")


if __name__ == "__main__":
    build()
