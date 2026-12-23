import json
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent

POSES = [
    ("01", "hair_sweep", "髪かき上げ", "Hair Sweep", "medium upper-body shot",
     "gently brushing her chestnut-brown hair back behind one ear with one hand, smiling warmly toward the camera"),
    ("02", "look_back_smile", "振り向き笑顔", "Look-Back Smile", "medium shot from behind",
     "standing turned three-quarters away from the camera, looking back over her shoulder with a bright welcoming smile"),
    ("03", "hip_sway_dance", "軽い腰くねダンス", "Light Hip-Sway Dance", "full-body shot",
     "doing a light cheerful hip-sway dance in place with one hand raised near her shoulder and feet stepping playfully"),
    ("04", "blowing_kiss", "投げキッス", "Blowing a Kiss", "medium upper-body shot",
     "blowing a playful kiss toward the camera with one hand near her lips and a bright cheerful wink"),
    ("05", "cat_pose", "猫ポーズ", "Cat Paw Pose", "medium upper-body shot",
     "curling both hands like cute cat paws near her chest/cheeks with a mischievous cheerful smile"),
    ("06", "overhead_stretch", "背伸びストレッチ", "Overhead Stretch", "full-body shot",
     "standing tall and stretching both arms upward in a refreshing full-body stretch, rising slightly onto her toes"),
    ("07", "leg_cross_chair", "脚組み替え", "Crossing Legs on Chair", "full-body seated shot",
     "sitting gracefully on a wooden chair by the window with hands folded on her lap, crossing one leg neatly over the other"),
    ("08", "prone_foot_kick", "うつ伏せ足バタバタ", "Prone Foot Kick", "full-body lying shot",
     "lying comfortably on her stomach on a white bed/mat, resting her chin in one hand while playfully kicking her feet in the air"),
    ("09", "sofa_lounge_chin", "横たわり頬杖", "Sofa Lounge Chin Rest", "full-body lying shot",
     "lounging sideways on a cream sofa, propping her head up on one hand with a relaxed smile"),
    ("10", "spin_in_place", "その場でターン", "Spin in Place", "full-body shot",
     "standing centered in the sunlit room, gracefully beginning a 360-degree turn in place with her pleated skirt flaring slightly"),
    ("11", "flutter_walk", "裾ひらり歩行", "Flutter-Skirt Walk", "full-body shot",
     "walking forward toward the camera with light lively steps as her navy pleated skirt flutters naturally"),
    ("12", "wink_peace", "ウィンク+ピース", "Wink & Peace Sign", "medium upper-body shot",
     "winking one eye cheerfully while flashing a crisp peace sign near her face"),
    ("13", "shy_face_cover", "顔隠し照れ", "Shy Face Cover", "medium upper-body shot",
     "shyly covering her blushing face with both hands in an embarrassed yet cute pose"),
    ("14", "beckoning_hand", "手招き", "Beckoning Gesture", "medium upper-body shot",
     "leaning slightly forward with a warm smile, curling her fingers in a friendly beckoning gesture toward the viewer"),
    ("15", "sleepy_yawn", "あくび", "Cute Yawn", "medium upper-body shot",
     "tilting her head slightly with sleepy half-lidded eyes, stifling a cute yawn behind one hand"),
    ("16", "finger_heart", "指ハート", "Finger Heart", "medium upper-body shot",
     "smiling brightly while holding up a small finger-heart gesture with her thumb and index finger"),
    ("17", "hand_on_cheek_tilt", "頬に手 首かしげ", "Hand on Cheek & Head Tilt", "medium upper-body shot",
     "resting one open palm gently against her cheek and tilting her head curiously with a sweet smile"),
    ("18", "ponytail_gesture", "ポニーテール仕草", "Twin-Tail Hair Gesture", "medium upper-body shot",
     "lifting and gathering one of her high chestnut-brown twin ponytails with both hands as if adjusting it"),
    ("19", "over_back_glance", "背中越しの振り向き", "Glance Over Back", "medium three-quarter rear shot",
     "facing away from the camera with her twin ponytails visible, glancing slightly back over her shoulder"),
    ("20", "shrug_shoulders", "肩をすくめる", "Playful Shrug", "medium shot",
     "lifting both shoulders in a cute playful shrug with palms slightly open at her sides"),
    ("21", "small_jump", "小さくジャンプ", "Small Cute Jump", "medium-full shot",
     "doing a light energetic little hop upward with both hands tucked cheerfully near her chest"),
    ("22", "one_leg_balance", "片足立ちバランス", "One-Leg Balance", "full-body shot",
     "balancing playfully on one foot with the other knee bent back and arms held out lightly to the sides"),
    ("23", "chair_leg_swing", "椅子で足ぶらぶら", "Swinging Legs on Chair", "full-body seated shot",
     "sitting on a wooden chair holding the seat edge, happily swinging her legs forward and back"),
    ("24", "kneeling_hands_clasped", "膝立ちで手を組む", "Kneeling Hands Clasped", "full-body kneeling shot",
     "kneeling neatly on a floor cushion by the sunlit window with both hands clasped together in front of her chest"),
    ("25", "sofa_crossed_ankles", "横寝そべり足クロス", "Sofa Side-Lie Crossed Ankles", "full-body lying shot",
     "lying sideways on a cream sofa propped on one elbow, crossing her ankles playfully behind her"),
    ("26", "hands_behind_head", "両手を頭の後ろ", "Hands Behind Head", "full-body shot",
     "standing relaxed in the sunlit room with both hands raised behind her head, elbows wide and smiling"),
    ("27", "skirt_curtsy", "裾を持ってカーテシー", "Skirt-Hold Curtsy", "full-body shot",
     "pinching both sides of her navy pleated skirt hem and dipping into a polite graceful curtsy"),
    ("28", "air_guitar", "エアギター", "Air Guitar", "medium shot",
     "energetically strumming an imaginary guitar (air guitar) with a thrilled rock-star grin, no actual instrument needed"),
    ("29", "air_piano", "エアピアノ", "Air Piano", "medium upper-body shot",
     "dancing her fingers gracefully in mid-air as if playing an invisible piano with a joyful expression"),
    ("30", "overhead_two_hand_heart", "頭の上で両手ハート", "Overhead Big Heart", "medium-full shot",
     "raising both arms above her head to form a big heart shape framing her cheerful face"),
    ("31", "peek_through_fingers", "指の隙間から覗く", "Peeking Through Fingers", "medium upper-body shot",
     "covering her face shyly with both hands while spreading her fingers slightly to peek out at the camera"),
    ("32", "hair_flip", "ヘアフリップ", "Hair Flip", "medium upper-body shot",
     "tossing her head slightly and flipping her curly chestnut twin ponytails outward with one hand"),
    ("33", "model_walk", "モデルウォーク", "Model Walk", "full-body shot",
     "striding forward confidently in a crisp runway model walk, one foot stepping cleanly in front of the other"),
    ("34", "runway_turn", "ランウェイターン", "Runway Turn", "full-body shot",
     "striking a poised runway stance at the end of a walk and pivoting smoothly on one foot"),
    ("35", "pointing_pose", "指差しポーズ", "Pointing Pose", "medium upper-body shot",
     "resting one hand on her hip and pointing playfully straight toward the camera with a bright smile"),
    ("36", "finger_on_chin_thinking", "顎に指 考える", "Finger on Chin Thinking", "medium upper-body shot",
     "resting her index finger lightly on her chin while looking upward thoughtfully"),
    ("37", "hands_on_hips_chest_out", "両手を腰に胸を張る", "Hands on Hips Proud Pose", "medium-full shot",
     "standing tall with both hands planted firmly on her hips and shoulders squared with a proud confident grin"),
    ("38", "crouch_chin_rest", "しゃがんで頬杖", "Crouching Lean-In", "full-body shot",
     "bending forward slightly with hands resting near her knees/thighs, leaning toward the camera with a playful smile"),
    ("39", "arms_crossed_head_tilt", "腕組み首傾げ", "Arms Crossed & Head Tilt", "medium upper-body shot",
     "crossing her arms neatly in front of her chest and tilting her head with a curious expression"),
    ("40", "small_wave_goodbye", "小さくバイバイ", "Small Wave Goodbye", "medium shot",
     "giving a small gentle wave goodbye at chest level with a soft affectionate smile"),
    ("41", "cover_mouth_surprised", "口を覆って驚く", "Cover Mouth in Surprise", "medium shot",
     "raising one hand to cover her mouth in cute wide-eyed surprise"),
    ("42", "side_step_dance", "サイドステップダンス", "Side-Step Dance", "medium-full shot",
     "stepping lightly side-to-side in a cheerful rhythm with both elbows bent and hands bobbing at waist height"),
    ("43", "gentle_hip_circle", "軽く腰を回す", "Gentle Hip Circle", "medium-full shot",
     "swaying and circling her hips gently in place with one hand touching her twin ponytail"),
    ("44", "shoulder_shimmy_dance", "肩揺らしダンス", "Shoulder-Shimmy Dance", "medium shot",
     "bouncing her shoulders alternately in a lively cute dance with hands raised near her collarbone"),
    ("45", "body_sway_rhythm", "体を揺らしてリズム", "Body Sway Rhythm", "medium-full shot",
     "swaying her upper body left and right to an upbeat rhythm with a relaxed happy smile"),
    ("46", "seiza_bow", "正座してお辞儀", "Seiza Bow", "full-body seated shot",
     "kneeling politely in traditional seiza on a floor cushion and bowing slightly forward with hands on her lap"),
    ("47", "window_gaze", "窓際で外を眺める", "Window Gaze", "medium shot",
     "standing beside the bright sunlit window, turning sideways to gaze softly out at the greenery outside"),
    ("48", "curtain_peek", "カーテンから顔だけ", "Curtain Peek", "close-up / medium upper-body shot",
     "holding a sheer white curtain parted with both hands and peeking only her smiling face out from between the drapes"),
    ("49", "reading_book_smile", "本を読んで微笑む", "Reading a Book & Smiling", "medium upper-body shot",
     "holding an open hardcover book in both hands while sitting by the window and smiling softly at the pages"),
    ("50", "teacup_graceful", "ティーカップを優雅に", "Graceful Teacup", "medium upper-body shot",
     "holding a delicate white porcelain teacup and saucer near her chest with a calm, gentle smile"),
    ("51", "mirror_pose_check", "鏡の前でポーズ確認", "Mirror Pose Check", "full-body shot",
     "standing in front of a tall wooden-framed floor mirror, checking her outfit and posture with a pleased expression"),
    ("52", "selfie_pose", "自撮りポーズ", "Selfie Reach Pose", "medium upper-body shot",
     "reaching one open hand forward toward the camera lens in a dynamic wide-angle selfie pose"),
    ("53", "smell_flower", "花の香りを嗅ぐ", "Smelling a Flower", "medium upper-body shot",
     "holding a single pink flower delicately near her nose with eyes gently lowered, enjoying the scent"),
    ("54", "twirl_umbrella", "傘を回す", "Twirling Umbrella", "medium-full shot",
     "holding an open clear-white umbrella over her shoulder and twirling the handle playfully"),
    ("55", "adjust_ribbon", "リボンを直す", "Adjusting Hair Ribbons", "medium upper-body shot",
     "raising both hands to straighten and fluff the yellow ribbon bows on her high twin ponytails"),
    ("56", "touch_earring", "イヤリングに触れる", "Touching Ear", "medium upper-body shot",
     "tilting her head gently while lightly touching near her ear/hairpin with one hand"),
    ("57", "hand_on_neck", "首筋に手を当てる", "Hand on Neck", "medium upper-body shot",
     "lightly resting her fingertips along the side of her neck/collar with a soft serene gaze"),
    ("58", "deep_breath_eyes_closed", "目を閉じて深呼吸", "Eyes-Closed Deep Breath", "medium-full shot",
     "standing calmly with eyes peacefully closed and arms relaxed at her sides, taking a refreshing deep breath"),
    ("59", "cat_stretch_pose", "猫の伸びポーズ", "Cat Stretch Pose", "full-body side shot",
     "on hands and knees on the wooden floor in a playful cat-stretch arch, looking forward with a cute expression"),
    ("60", "wall_hand_look_back", "壁に手をついて振り向く", "Wall Hand & Look Back", "medium rear-three-quarter shot",
     "resting one palm lightly against the sunlit white wall/window frame and turning her head back toward the viewer"),
    ("61", "cup_cheeks_smile", "頬を包んでにっこり", "Cupping Cheeks Smile", "medium upper-body shot",
     "spreading her arms slightly or lifting hands near her cheeks with a big radiant cheerful smile"),
    ("62", "spin_skirt_sway", "回ってスカートが揺れる", "Spin & Swaying Skirt", "full-body shot",
     "twirling smoothly in place so her navy pleated skirt with yellow trim flares out in a crisp circle"),
    ("63", "lean_forward_peek", "前屈みで覗き込む", "Lean Forward Peek", "medium-full shot",
     "leaning her upper body forward toward the camera with hands at her sides, peeking curiously at the viewer"),
    ("64", "signature_hero_pose", "決めポーズ", "Signature Hero Pose", "medium upper-body shot",
     "striking a confident, cheerful signature finishing pose facing the camera with bright sparkling eyes"),
]


def build():
    records = []
    md_lines = [
        "# Hugging Face — 64 Poses & Movements Prompt Library",
        "",
        "Reference post: https://x.com/comback_nao6/status/2129029237055033671",
        "Character reference: `characters/huggingface/character_sheet.png` (yellow mascot plush toy explicitly excluded from all 64 styles).",
        "",
    ]

    for num, slug, jp, en, framing, desc in POSES:
        image_prompt = (
            f"Using the attached Hugging Face character model sheet as strict character reference, "
            f"generate a single clean anime illustration (no grid, no split panels, no text overlays, no watermarks). "
            f"Character: Hugging Face, middle-school girl with chestnut-brown curly hair in high twin ponytails with yellow bows "
            f"and a smiling yellow mascot hair clip, warm amber-brown eyes, wearing her white sailor blouse with navy collar and yellow piping, "
            f"navy pleated skirt with yellow trim, white socks, and navy loafers. "
            f"CRITICAL EXCLUSION: Do NOT include the yellow mascot plush toy, any stuffed animal, OR her purple-and-yellow backpack anywhere in the scene; both hands and her shoulders/back must be completely free of the plush toy and backpack. "
            f"Setting: bright, clean minimalist sunlit room with white walls, a sunlit window with soft outdoor greenery, light wood floor, and a small potted plant, matching the clean studio reference aesthetic. "
            f"Framing & Pose ({num} {jp} / {en}): {framing}, {desc}."
        )
        video_prompt = (
            f"Animate this image of Hugging Face smoothly for 6 seconds in a clean anime style. "
            f"Keep her exact sailor uniform, twin-tail chestnut curls, yellow bows, and mascot hair clip consistent throughout, "
            f"with NO yellow plush toy and NO backpack appearing. "
            f"Motion ({jp} / {en}): {desc}. Subtle natural hair, ribbon, and skirt movement with soft sunlit room lighting."
        )
        records.append({
            "id": num,
            "slug": f"{num}_{slug}",
            "jp_label": jp,
            "en_label": en,
            "framing": framing,
            "image_prompt": image_prompt,
            "video_prompt": video_prompt,
        })
        md_lines.extend([
            f"## {num}. {jp} — {en}",
            f"- **Slug**: `{num}_{slug}`",
            f"- **Framing**: {framing}",
            f"- **Video Prompt**: {video_prompt}",
            f"- **Gemini Image Prompt**: {image_prompt}",
            "",
        ])

    (BASE_DIR / "prompts.json").write_text(
        json.dumps(records, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    (BASE_DIR / "prompts.md").write_text("\n".join(md_lines), encoding="utf-8")
    print(f"Wrote {len(records)} prompts to prompts.json and prompts.md")


if __name__ == "__main__":
    build()
