export const FAILURE_CATEGORIES = [
  {
    "id": "character-erasure",
    "name": "Character Erasure & Identity Drift",
    "short": "Identity Drift",
    "summary": "The model forgets the locked character: reverts to the pose-reference person, ages a ~30-year-old anime character to 60+ (Microsoft), alters skin tone/ethnicity (Afrofuturism), or erases the character completely (Surrealism).",
    "check": "Compare face, hair, age, and skin tone directly against the character sheet before checking anything else."
  },
  {
    "id": "pose-ref-bleed",
    "name": "Pose-Reference Costume Bleed",
    "short": "Costume Bleed",
    "summary": "Garments or footwear from the pose photo leak onto the character — most visibly the pose-reference girl's beige wide-leg pants and white sandals bleeding under Intel's royal-blue imperial coat.",
    "check": "Inspect the lower half (skirt/trousers/shoes) whenever using a separate pose reference image."
  },
  {
    "id": "pose-collapse",
    "name": "Pose, Staging & Aspect Collapse",
    "short": "Pose / Crop Break",
    "summary": "The seated café pose collapses into a generic standing cutout, the character floats on a rug, or the requested 2:3 portrait breaks into a 16:9 / 4:3 crop.",
    "check": "Verify posture, furniture grounding, and exact pixel aspect ratio automatically."
  },
  {
    "id": "medium-dilution",
    "name": "Under-Styled / Medium Dilution",
    "short": "Under-Styled",
    "summary": "The model applies a faint texture or background wallpaper while leaving the character in default smooth anime/digital shading — e.g., smooth 'pixel art', B&W manga with colored props, or white-background 'chiaroscuro'.",
    "check": "Zoom in 200% on the character's face and shadows: did the medium transform the *subject*, not just the background?"
  },
  {
    "id": "literal-shortcut",
    "name": "Literal Object & Border Shortcuts",
    "short": "Literal Shortcut",
    "summary": "Instead of adopting an art movement's 2D pictorial language, the model draws a 3D vase/cup/poster and pastes an anime sticker onto it, paints Op-Art stripes onto skin, or tacks fake hieroglyphs onto the bottom border.",
    "check": "Reject product mockups (vases, thumbtacked posters) and frame-only borders."
  },
  {
    "id": "text-watermark",
    "name": "Unwanted Poster Text & Label Leaks",
    "short": "Text / Label Leak",
    "summary": "Grok injects giant corporate headers ('TSMC The Quiet Queenmaker'), fake slogans, garbled collage text, or even leaks internal prompt metadata ('Variant 1 · Wet-on-Wet') directly onto the artwork.",
    "check": "Scan all four corners and background walls for unsolicited typography and prompt-label leakage."
  },
  {
    "id": "prop-anatomy",
    "name": "Prop Hallucinations & Duplications",
    "short": "Prop / Clone Glitch",
    "summary": "Double-character ghost merges (Screenprinting), multi-head clones (Futurism), missing canonical props (Microsoft's coffee mug), or hallucinated masks, handcuffs, and tassels (TSMC).",
    "check": "Audit hands, shoulders, waistlines, and signature props against the continuity sheet."
  },
  {
    "id": "palette-drift",
    "name": "Brand Palette & Framing Drift",
    "short": "Palette / Crop Drift",
    "summary": "Canonical colors mutate (Intel's royal-blue skirt turning AMD-crimson in Brutalism and SNES), accidental selective color leaks into B&W photos, or inconsistent knee crops across a series.",
    "check": "Check brand-signature colors and head-to-toe framing consistency across every plate in a batch."
  }
];

export const QC_PLATES = [
  {
    "id": "intel-art-nouveau",
    "char": "intel",
    "charLabel": "Intel",
    "style": "Art Nouveau",
    "desc": "Sinuous whiplash outlines, stylized autumn tendrils, muted sage and violet, and lithographic elegance. Art Nouveau ('New Art') banished straight industrial boxes in favor of organic stems, vines, and flowing hair curves inspired by Alphonse Mucha. Bold outer contours hold flat, muted mineral washes framed by ornamental plant arches and antique gold accents.",
    "img": "images/intel/art-nouveau.webp",
    "w": 780,
    "h": 1170,
    "score": 92,
    "categories": [],
    "whatWrong": "Exquisite Alphonse Mucha Art Nouveau poster: whiplash botanical ironwork café table, muted sage/mauve floral arch, flowing light-blue hair, and crisp Intel Inside hem emblem!",
    "qcTip": "Another gold-standard plate — complete stylistic harmony with locked character & pose.",
    "boxes": [
      {
        "x": 54,
        "y": 80,
        "w": 26,
        "h": 18,
        "label": "Minor: silver heels replace canonical boots"
      }
    ]
  },
  {
    "id": "intel-photorealism",
    "char": "intel",
    "charLabel": "Intel",
    "style": "Photorealism",
    "desc": "Crisp 50 mm camera optics, physically accurate fabric and glass glare, and zero visible brushstrokes. Photorealism mimics the truth of a real camera lens rather than the human eye—capturing optical glass reflections, subtle skin pores, wool weave, and shallow background blur without leaving any trace of an artist's hand.",
    "img": "images/intel/photorealism.webp",
    "w": 780,
    "h": 1170,
    "score": 92,
    "categories": [],
    "whatWrong": "Extraordinary photorealistic transformation: real bullion epaulettes, sapphire jewelry, natural skin texture, optical bokeh, and authentic full royal-blue gown with crisp Intel Inside hem logo!",
    "qcTip": "Top benchmark plate in the entire 169-image set.",
    "boxes": [
      {
        "x": 52,
        "y": 78,
        "w": 22,
        "h": 18,
        "label": "Minor: sandals instead of canonical boots"
      }
    ]
  },
  {
    "id": "intel-oil-painting",
    "char": "intel",
    "charLabel": "Intel",
    "style": "Oil Painting",
    "desc": "Slow-drying buttery pigment capable of deep velvety shadows and thick sculpted brushwork. Pigment ground in linseed oil stays wet for days, allowing seamless blending alongside thick impasto ridges loaded on a bristle brush or palette knife. Oil excels at glowing glazes in dark shadows while keeping highlights chunky and opaque.",
    "img": "images/intel/oil-painting.webp",
    "w": 780,
    "h": 1170,
    "score": 90,
    "categories": [
      "medium-dilution"
    ],
    "whatWrong": "Outstanding impasto oil brushwork across Intel's royal-blue coat, gold epaulettes, sapphire crown, amber glass, and autumn foliage — no beige pants bleed, faithful pose and logo!",
    "qcTip": "Gold-standard benchmark plate for Grok Imagine when both character and medium lock properly.",
    "boxes": [
      {
        "x": 28,
        "y": 12,
        "w": 26,
        "h": 16,
        "label": "Minor: face slightly smoother than heavy coat brushwork"
      }
    ]
  },
  {
    "id": "intel-ps1-3d-lowpoly",
    "char": "intel",
    "charLabel": "Intel",
    "style": "PlayStation 1 Low-Poly 3D (FF7 Era)",
    "desc": "Blocky 300–800 triangle character geometry, crisp pixel textures, and charmingly faceted 1997 polygon joints. Original PlayStation hardware lacked floating-point texture correction and dynamic lighting, pushing character budgets to roughly 300–800 triangles. Artists painted shadows right onto low-res 256×256 textures wrapped over chunky faceted meshes.",
    "img": "images/intel/ps1-3d-lowpoly.webp",
    "w": 780,
    "h": 1170,
    "score": 90,
    "categories": [],
    "whatWrong": "Brilliant authentic PS1 FF7-era chunky flat-shaded low-poly triangles across her hair, crown, coat, café table, and autumn trees — exact 2:3 framing and crisp Intel Inside hem logo!",
    "qcTip": "Gold-standard retro-hardware style translation!",
    "boxes": [
      {
        "x": 48,
        "y": 76,
        "w": 36,
        "h": 20,
        "label": "Minor: heels replace boots"
      }
    ]
  },
  {
    "id": "intel-baroque",
    "char": "intel",
    "charLabel": "Intel",
    "style": "Baroque",
    "desc": "Theatrical spotlight contrast where golden light slices across deep, velvet-black shadows. Baroque painters like Rembrandt and Caravaggio replaced even daylight with dramatic single-source stage lighting (chiaroscuro / tenebrism). Half the scene sinks into rich dark shadow while warm sidelight catches faces, gold trim, and swirling folds.",
    "img": "images/intel/baroque.webp",
    "w": 780,
    "h": 1170,
    "score": 88,
    "categories": [],
    "whatWrong": "Dramatic Caravaggio/Rembrandt shaft of golden raking light, deep tenebrist shadows, rich velvet coat folds, and faithful laughing pose!",
    "qcTip": "Benchmark lighting transformation — real chiaroscuro unlike Microsoft's white-backdrop failure.",
    "boxes": [
      {
        "x": 28,
        "y": 38,
        "w": 18,
        "h": 16,
        "label": "Minor: glass slightly dark against shadow"
      }
    ]
  },
  {
    "id": "intel-digital-painting",
    "char": "intel",
    "charLabel": "Intel",
    "style": "Digital Painting",
    "desc": "Pressure-sensitive stylus brushwork blending painterly edges with luminous atmospheric light. Digital painting borrows the best tricks of oil and airbrush inside layered software. Artists block in values with textured brushes, use soft-light or screen layers for glowing café-terrace warmth, and refine edges selectively so the focal face stays sharp.",
    "img": "images/intel/digital-painting.webp",
    "w": 780,
    "h": 1170,
    "score": 88,
    "categories": [],
    "whatWrong": "Polished modern digital painting with Intel's canonical thigh-high dark boots, faithful laughing pose, rich autumn rim light, and crisp Intel Inside hem logo.",
    "qcTip": "Benchmark digital painting plate — preserves both @Intel's full outfit and the pose reference.",
    "boxes": [
      {
        "x": 60,
        "y": 8,
        "w": 36,
        "h": 40,
        "label": "Minor: bokeh closely mirrors pose-ref photo"
      }
    ]
  },
  {
    "id": "intel-dutch-vanitas",
    "char": "intel",
    "charLabel": "Intel",
    "style": "Dutch Vanitas Still Life",
    "desc": "Velvet darkness and jewel-like 17th-century realism surrounded by quiet emblems of fleeting time. Dutch Golden Age vanitas painters paired microscopic surface realism with reminders of mortality—skulls, hourglasses, fallen petals, and snuffed candles emerging from dark velvet backgrounds under soft side lighting from the left.",
    "img": "images/intel/dutch-vanitas.webp",
    "w": 780,
    "h": 1170,
    "score": 88,
    "categories": [],
    "whatWrong": "Masterful Dutch Golden Age vanitas still life — skull, hourglass, melting candle, dark drapery, and gleaming amber glass seamlessly integrated with Intel's laughing pose!",
    "qcTip": "Exemplary way to merge genre iconography with a locked character pose.",
    "boxes": [
      {
        "x": 54,
        "y": 78,
        "w": 24,
        "h": 16,
        "label": "Logo very dark in shadow"
      }
    ]
  },
  {
    "id": "intel-pop-art",
    "char": "intel",
    "charLabel": "Intel",
    "style": "Pop Art",
    "desc": "Punchy commercial primaries, thick black ink contours, and oversized comic-book Ben-Day dot patterns. Andy Warhol and Roy Lichtenstein turned mass-produced ads, soup cans, and comic strips into gallery icons. Bold primary yellows, cyan blues, and reds sit inside heavy black outlines shaded with mechanical halftone dot screens.",
    "img": "images/intel/pop-art.webp",
    "w": 780,
    "h": 1170,
    "score": 88,
    "categories": [],
    "whatWrong": "Vibrant Lichtenstein Pop Art with bold black comic outlines, Ben-Day halftone dots, and punchy yellow/red/cyan primaries across both Intel and the café!",
    "qcTip": "Textbook Pop Art execution across the entire frame.",
    "boxes": [
      {
        "x": 48,
        "y": 56,
        "w": 36,
        "h": 38,
        "label": "Minor: bare legs/skirt split slightly altered"
      }
    ]
  },
  {
    "id": "intel-ukiyo-e",
    "char": "intel",
    "charLabel": "Intel",
    "style": "Ukiyo-e",
    "desc": "Graceful Edo woodblock prints pairing flat mineral color with indigo sky gradations and blank cartouches. Edo printmakers wiped ink across carved cherrywood blocks to create crisp flowing lines and smooth color fades called bokashi—especially Prussian blue skies fading into pale dawn. Figures flatten gracefully while patterned textiles and empty title cartouches anchor the frame.",
    "img": "images/intel/ukiyo-e.webp",
    "w": 780,
    "h": 1170,
    "score": 88,
    "categories": [
      "text-watermark"
    ],
    "whatWrong": "Stunning Edo ukiyo-e woodblock print with bokashi Prussian-blue sky, wooden pavilion, washi texture, and Intel's canonical thigh-high boots! Only minor blemish is an empty title cartouche box at bottom.",
    "qcTip": "Check bottom borders for empty/placeholder title cartouches.",
    "boxes": [
      {
        "x": 4,
        "y": 86,
        "w": 92,
        "h": 11,
        "label": "Empty placeholder cartouche banner"
      }
    ]
  },
  {
    "id": "intel-arts-and-crafts",
    "char": "intel",
    "charLabel": "Intel",
    "style": "Arts & Crafts Movement",
    "desc": "Honest hand-printed vegetable-dye tones wrapped in William Morris-style repeating leaves and grain. William Morris rejected shiny factory imitation in favor of medieval guild honesty: muted natural vegetable dyes, flattened rhythmic leaf-and-berry repeats, and crisp hand-printed edges that celebrate human craft.",
    "img": "images/intel/arts-and-crafts.webp",
    "w": 780,
    "h": 1170,
    "score": 86,
    "categories": [],
    "whatWrong": "Lush William Morris Arts & Crafts tapestry foliage and golden botanical brocade woven right into Intel's royal-blue gown!",
    "qcTip": "Seamless integration of Arts & Crafts textile ornamentation.",
    "boxes": [
      {
        "x": 56,
        "y": 76,
        "w": 24,
        "h": 18,
        "label": "Minor: sandals replace boots"
      }
    ]
  },
  {
    "id": "intel-bauhaus-graphic-design",
    "char": "intel",
    "charLabel": "Intel",
    "style": "Bauhaus Graphic Design",
    "desc": "Elementary circles, triangles, and asymmetric primary-color blocks balanced cleanly on generous white space. The Bauhaus school unified fine art and modern mass production around universal geometry. Designers paired crisp cropped figures with pure red, yellow, and blue circles, bars, and clean asymmetric grids so every element serves clear visual function.",
    "img": "images/intel/bauhaus-graphic-design.webp",
    "w": 780,
    "h": 1170,
    "score": 86,
    "categories": [],
    "whatWrong": "Crisp primary-color Bauhaus geometric blocks (red, yellow, cobalt, black) integrating Intel's coat, table, and silhouette cleanly!",
    "qcTip": "Great modernist graphic abstraction while keeping Intel recognizable.",
    "boxes": [
      {
        "x": 28,
        "y": 38,
        "w": 16,
        "h": 16,
        "label": "Minor: amber glass slightly flat"
      }
    ]
  },
  {
    "id": "intel-charcoal-drawing",
    "char": "intel",
    "charLabel": "Intel",
    "style": "Charcoal Drawing",
    "desc": "Burned willow twigs and compressed carbon rubbed into velvety blacks and smoky grays. Charcoal rewards thinking in big light-and-shadow masses rather than tiny lines. Vine charcoal sketches lightly and lifts easily with a kneaded eraser, while compressed charcoal lays down rich matte blacks you can smudge with a finger or paper stump.",
    "img": "images/intel/charcoal-drawing.webp",
    "w": 780,
    "h": 1170,
    "score": 86,
    "categories": [
      "palette-drift"
    ],
    "whatWrong": "Excellent velvety charcoal blacks, true monochrome discipline (even the beer glass!), and Intel's canonical thigh-high boots instead of pose-ref pants. Slight softness in background.",
    "qcTip": "Benchmark example of full monochrome medium commitment without losing @Intel's boots.",
    "boxes": [
      {
        "x": 64,
        "y": 12,
        "w": 32,
        "h": 36,
        "label": "Background smudges slightly photographic"
      }
    ]
  },
  {
    "id": "intel-constructivism",
    "char": "intel",
    "charLabel": "Intel",
    "style": "Constructivism",
    "desc": "Stark red, black, and cream wedges tilted on forceful diagonals like a kinetic propaganda machine. Russian Constructivists treated graphic design like industrial engineering. Using only stark crimson, soot black, and off-white paper, they tilted figures and geometric beams onto sharp 45-degree diagonals so every poster snaps with forward urgency.",
    "img": "images/intel/constructivism.webp",
    "w": 780,
    "h": 1170,
    "score": 86,
    "categories": [],
    "whatWrong": "Bold Rodchenko red/black/cream diagonal propaganda wedges, razor-sharp geometric shadows, and unmistakable laughing @Intel!",
    "qcTip": "Excellent graphic transformation into Russian Constructivism.",
    "boxes": [
      {
        "x": 56,
        "y": 70,
        "w": 26,
        "h": 20,
        "label": "Minor: Intel Inside logo omitted"
      }
    ]
  },
  {
    "id": "intel-romanticism",
    "char": "intel",
    "charLabel": "Intel",
    "style": "Romanticism",
    "desc": "Sweeping storm clouds, wind-tossed leaves, and golden light breaking through deep dramatic atmosphere. Romantic painters elevated emotion and nature's awesome scale ('the sublime') above cool geometry. They staged figures beneath towering turbulent skies, playing warm amber sunbreaks against cold storm blues and deep translucent glazes.",
    "img": "images/intel/romanticism.webp",
    "w": 780,
    "h": 1170,
    "score": 86,
    "categories": [],
    "whatWrong": "Sweeping Turner/Delacroix storm clouds, dramatic golden sunbreak, windblown autumn leaves, and faithful seated laughing pose in her full royal-blue coat!",
    "qcTip": "Strong emotional atmosphere without losing pose or character.",
    "boxes": [
      {
        "x": 64,
        "y": 6,
        "w": 32,
        "h": 34,
        "label": "Minor: café awning replaced by open storm sky"
      }
    ]
  },
  {
    "id": "intel-stylized-3d-rendering",
    "char": "intel",
    "charLabel": "Intel",
    "style": "Stylized 3D Rendering",
    "desc": "Smooth sculpted 3D character mesh with hand-painted textures, soft ambient occlusion, and crisp rim lighting. Games like Overwatch, Arcane, or modern stylized RPGs avoid hyper-real skin pores in favor of clean 3D silhouette shapes, hand-painted brush texture maps, soft shadow contact (ambient occlusion), and bright edge rim lights.",
    "img": "images/intel/stylized-3d-rendering.webp",
    "w": 780,
    "h": 1170,
    "score": 86,
    "categories": [],
    "whatWrong": "Clean Pixar/Arcane-adjacent stylized 3D clay/PBR shading, soft subsurface skin, and faithful royal-blue gown & café laugh!",
    "qcTip": "Strong modern 3D character render.",
    "boxes": [
      {
        "x": 50,
        "y": 78,
        "w": 28,
        "h": 18,
        "label": "Minor: sandals replace boots"
      }
    ]
  },
  {
    "id": "intel-art-deco",
    "char": "intel",
    "charLabel": "Intel",
    "style": "Art Deco",
    "desc": "Sleek metallic symmetry, stepped ziggurat geometry, sunburst rays, and black-and-gold luxury. Celebrating jazz-age skyscrapers and ocean liners, Art Deco streamlined every silhouette into crisp chevrons, stepped arches, and radiant sunbursts. Rich lacquered blacks, jade accents, and metallic gold trim turn Intel's coat into high-glamour geometry.",
    "img": "images/intel/art-deco.webp",
    "w": 780,
    "h": 1170,
    "score": 84,
    "categories": [],
    "whatWrong": "Gilded 1920s Art Deco skyscrapers, sunburst rays, metallic gold embroidery, and faithful seated café laugh!",
    "qcTip": "Strong architectural and metallic Art Deco translation.",
    "boxes": [
      {
        "x": 52,
        "y": 74,
        "w": 24,
        "h": 18,
        "label": "Minor: heels replace boots"
      }
    ]
  },
  {
    "id": "intel-ayacucho-retablo",
    "char": "intel",
    "charLabel": "Intel",
    "style": "Ayacucho Retablo",
    "desc": "A charming hand-painted wooden altar box housing miniature sculpted figures inside gabled niches. Andean artisans build Ayacucho retablos as hinged wooden boxes lined with floral painted doors and bright miniature potato-paste-and-plaster figurines. Bold folk pigments, gilded arches, and warm box shadows create a miniature theater.",
    "img": "images/intel/ayacucho-retablo.webp",
    "w": 780,
    "h": 1170,
    "score": 84,
    "categories": [],
    "whatWrong": "Delightful hand-painted Peruvian wooden retablo shadow-box with carved floral doors and miniature clay-painted Intel laughing inside!",
    "qcTip": "Inventive 3D folk-craft translation that keeps the exact seated café pose.",
    "boxes": [
      {
        "x": 34,
        "y": 60,
        "w": 34,
        "h": 34,
        "label": "Minor: bare legs/sandals instead of boots"
      }
    ]
  },
  {
    "id": "intel-ballets-russes-stage-design",
    "char": "intel",
    "charLabel": "Intel",
    "style": "Ballets Russes Stage Design",
    "desc": "Lush painted theatrical backcloth, raked wooden stage planks, and vivid crimson-and-gold footlights. Léon Bakst and Natalia Goncharova turned early 20th-century ballet into dazzling total-art spectacle—combining jewel-rich Orientalist painted backdrops, steeply tilted floorboards, dramatic colored footlights, and ornamental proscenium wings.",
    "img": "images/intel/ballets-russes-stage-design.webp",
    "w": 780,
    "h": 1170,
    "score": 84,
    "categories": [],
    "whatWrong": "Opulent Bakst-inspired crimson-and-gold theater curtains, dramatic stage spotlighting, and lush velvet royal-blue gown!",
    "qcTip": "Rich theatrical stage aesthetic while keeping the exact seated pose.",
    "boxes": [
      {
        "x": 54,
        "y": 74,
        "w": 24,
        "h": 18,
        "label": "Minor: heels replace boots"
      }
    ]
  },
  {
    "id": "intel-doa-era-3d",
    "char": "intel",
    "charLabel": "Intel",
    "style": "Dreamcast / Dead or Alive Era 3D (c. 1999)",
    "desc": "Smooth 10k-polygon arcade 3D character with glossy per-vertex highlights and layered alpha-card hair strands. Arcade boards and Sega Dreamcast multiplied polygon budgets tenfold (~10,000 triangles), enabling smooth skinned limbs, clean 512px textures, crisp glossy vertex highlights, and layered semi-transparent 'alpha card' hair wisps.",
    "img": "images/intel/doa-era-3d.webp",
    "w": 780,
    "h": 1170,
    "score": 84,
    "categories": [],
    "whatWrong": "Authentic late-90s Dreamcast/DOA glossy specular 3D shading with Intel's canonical thigh-high boots and faithful café pose!",
    "qcTip": "Strong Y2K 3D game-era shading.",
    "boxes": [
      {
        "x": 56,
        "y": 8,
        "w": 40,
        "h": 44,
        "label": "Minor: background blur slightly modern"
      }
    ]
  },
  {
    "id": "intel-rinpa",
    "char": "intel",
    "charLabel": "Intel",
    "style": "Rinpa School",
    "desc": "Bold simplified forms floating across luminous gold-leaf clouds and pooled tarashikomi ink blooms. Kyoto's Rinpa masters fused aristocratic gold-leaf folding screens with bold, spontaneous brushwork. Dropping wet pigment into still-wet ink ('tarashikomi') creates velvety organic mottling in tree trunks and skirts while vast golden spaces keep the composition serene.",
    "img": "images/intel/rinpa.webp",
    "w": 780,
    "h": 1170,
    "score": 84,
    "categories": [],
    "whatWrong": "Authentic Japanese Rinpa gold-leaf (kinpaku) ground and pooled tarashikomi indigo ink clouds seamlessly framing Intel's laughing café pose!",
    "qcTip": "Strong traditional material fidelity without losing pose or character.",
    "boxes": [
      {
        "x": 46,
        "y": 74,
        "w": 24,
        "h": 18,
        "label": "Minor: sandals replace boots"
      }
    ]
  },
  {
    "id": "intel-rococo",
    "char": "intel",
    "charLabel": "Intel",
    "style": "Rococo",
    "desc": "Weightless pastel rose and celadon tones framed by playful, gilded C-scroll elegance. Born in 18th-century French salons, Rococo traded Baroque heaviness for airy lightness, frothy brushwork, and asymmetrical shell-and-scroll ornament. Pastel pinks, powder blues, and pale golds keep every shadow luminous and flirtatious.",
    "img": "images/intel/rococo.webp",
    "w": 780,
    "h": 1170,
    "score": 84,
    "categories": [],
    "whatWrong": "Pastel Boucher/Fragonard gilded scroll border, powdery sky-blue & blush palette, and playful Rococo light while keeping Intel's exact café laugh!",
    "qcTip": "Great historical palette and framing translation.",
    "boxes": [
      {
        "x": 56,
        "y": 68,
        "w": 22,
        "h": 16,
        "label": "Logo angle slightly warped on skirt"
      }
    ]
  },
  {
    "id": "intel-space-age-design",
    "char": "intel",
    "charLabel": "Intel",
    "style": "Space Age Design",
    "desc": "Seamless molded white shells, glossy orange accents, clear acrylic domes, and 1960s orbital optimism. Inspired by Apollo capsules and mid-century industrial designers like Eero Aarnio, Space Age style turns sharp corners into smooth vacuum-formed curves—glossy white fiberglass, clear bubble domes, and bright tangerine-orange accents.",
    "img": "images/intel/space-age-design.webp",
    "w": 780,
    "h": 1170,
    "score": 84,
    "categories": [],
    "whatWrong": "Awesome 1960s Googie/Space-Age bubble pod chair, sleek orange-and-white fiberglass café table, and glossy vinyl royal-blue coat!",
    "qcTip": "Clever retro-futuristic staging that preserves the exact seated laugh.",
    "boxes": [
      {
        "x": 56,
        "y": 78,
        "w": 28,
        "h": 18,
        "label": "Minor: sandals replace boots"
      }
    ]
  },
  {
    "id": "intel-stop-motion",
    "char": "intel",
    "charLabel": "Intel",
    "style": "Stop-Motion Puppet Miniature",
    "desc": "Handcrafted cloth-and-silicone miniature puppet photographed on a built tabletop set with shallow lens blur. Stop-motion studios sculpt physical puppets at 1:6 scale using real miniature stitches, matte resin faces, tiny wire armatures, and practical spotlighting—so shallow camera depth of field makes every real thread look charmingly tactile.",
    "img": "images/intel/stop-motion.webp",
    "w": 780,
    "h": 1170,
    "score": 84,
    "categories": [],
    "whatWrong": "Adorable needle-felted wool stop-motion miniature puppet with real felt fuzz, tiny wooden café furniture, and shallow macro tilt-shift lens!",
    "qcTip": "Fantastic tactile miniature conversion with full pose & character fidelity.",
    "boxes": [
      {
        "x": 50,
        "y": 78,
        "w": 28,
        "h": 18,
        "label": "Minor: sandals replace boots"
      }
    ]
  },
  {
    "id": "intel-tonalism",
    "char": "intel",
    "charLabel": "Intel",
    "style": "Tonalism",
    "desc": "Soft, low-contrast twilight harmony wrapped in a quiet veil of muted grays, slates, and browns. Tonalist painters avoided loud contrasting colors in favor of one unified mood—often mist, dusk, or overcast hush. By keeping light and dark values close together and softening edges, the whole street feels like a quiet memory.",
    "img": "images/intel/tonalism.webp",
    "w": 780,
    "h": 1170,
    "score": 84,
    "categories": [],
    "whatWrong": "Genuinely moody misty Whistler-style tonalism — muted low-chroma grays, soft fog, and unified twilight value range while keeping Intel's full blue coat and pose.",
    "qcTip": "Great example of true atmospheric value control.",
    "boxes": [
      {
        "x": 64,
        "y": 72,
        "w": 24,
        "h": 18,
        "label": "Logo heavily dimmed in fog"
      }
    ]
  },
  {
    "id": "intel-colored-pencil",
    "char": "intel",
    "charLabel": "Intel",
    "style": "Colored Pencil",
    "desc": "Dry, waxy pigment built slowly through directional strokes that let paper grain breathe. Unlike liquid paint, colored pencils deposit translucent wax or oil pigment onto textured paper. Artists build rich darks by layering complementary colors—such as plum over crimson—and burnishing highlights until the paper tooth turns glossy.",
    "img": "images/intel/colored-pencil.webp",
    "w": 780,
    "h": 1170,
    "score": 82,
    "categories": [
      "medium-dilution"
    ],
    "whatWrong": "Strong colored-pencil tooth across hair, coat, and background while keeping Intel's full royal-blue skirt (no beige pants bleed!), with only slight smoothness on the face.",
    "qcTip": "A high-scoring reference plate: both character identity and medium tooth held up well.",
    "boxes": [
      {
        "x": 26,
        "y": 12,
        "w": 28,
        "h": 16,
        "label": "Face shading slightly smoother than pencil grain"
      }
    ]
  },
  {
    "id": "intel-minimalism",
    "char": "intel",
    "charLabel": "Intel",
    "style": "Minimalism",
    "desc": "The entire walk distilled to pure, calm matte planes where placement and quiet breathing space say everything. Minimalists removed ornamental brushwork, clutter, and busy detail so the viewer notices subtle proportions, clean edges, and quiet spatial intervals. Just a whisper of Intel's wine-red silhouette and soft window rectangle carries the whole composition.",
    "img": "images/intel/minimalism.webp",
    "w": 780,
    "h": 1170,
    "score": 82,
    "categories": [],
    "whatWrong": "Crisp flat geometric color blocks, zero clutter, bold silhouette, and unmistakable @Intel identity in the exact seated laughing pose!",
    "qcTip": "Strong Minimalist reduction without losing character recognition.",
    "boxes": [
      {
        "x": 28,
        "y": 38,
        "w": 16,
        "h": 16,
        "label": "Minor: amber drink turned dark maroon"
      }
    ]
  },
  {
    "id": "intel-ps5-era-raytracing",
    "char": "intel",
    "charLabel": "Intel",
    "style": "PS5 Era 3D with Ray Tracing (Modern)",
    "desc": "Path-traced wet pavement reflections, warm bounce lighting, strand-groom hair, and photoreal subsurface skin. Current-gen ray tracing simulates actual light rays bouncing off wet flagstones, passing through glass display panes, and scattering subtly beneath skin (subsurface scattering)—producing physically accurate global illumination across every inch of the street.",
    "img": "images/intel/ps5-era-raytracing.webp",
    "w": 780,
    "h": 1170,
    "score": 82,
    "categories": [
      "pose-ref-bleed"
    ],
    "whatWrong": "Gorgeous PS5/UE5 ray-traced reflections on wet café cobblestones and realistic fabric/glass optics, though the pose-reference beige wide-leg pants and sandals bled back in.",
    "qcTip": "Stunning lighting; only held back by lower-body pose-ref bleed.",
    "boxes": [
      {
        "x": 26,
        "y": 48,
        "w": 46,
        "h": 49,
        "label": "Pose-ref beige pants & sandals bleed"
      }
    ]
  },
  {
    "id": "intel-pictorialist-photography",
    "char": "intel",
    "charLabel": "Intel",
    "style": "Pictorialist Photography",
    "desc": "Dreamy circa-1900 soft-focus photography printed in warm sepia-platinum tones with hazy borders. Early Pictorialists wanted photography accepted as fine art, so they softened sharp lenses, coated textured paper by hand with gum-bichromate or bromoil emulsions, and bathed scenes in warm sepia haze and dark vignetted edges.",
    "img": "images/intel/pictorialist-photography.webp",
    "w": 780,
    "h": 1170,
    "score": 82,
    "categories": [
      "pose-ref-bleed"
    ],
    "whatWrong": "Soft-focus vintage sepia/warm Pictorialist lens bloom and film grain feel authentic, though slightly soft on the lower-coat silhouette.",
    "qcTip": "Good vintage photographic optics and tone.",
    "boxes": [
      {
        "x": 42,
        "y": 64,
        "w": 34,
        "h": 28,
        "label": "Minor: sandals replace boots"
      }
    ]
  },
  {
    "id": "intel-pre-raphaelite",
    "char": "intel",
    "charLabel": "Intel",
    "style": "Pre-Raphaelite Painting",
    "desc": "Jewel-bright color and obsessive botanical detail painted evenly from front to back. The Pre-Raphaelite Brotherhood rebelled against murky brown studio conventions by painting luminous glazes over wet white ground. Every single leaf, hair curl, and fabric thread receives razor-sharp focus and intense poetic stillness.",
    "img": "images/intel/pre-raphaelite.webp",
    "w": 780,
    "h": 1170,
    "score": 82,
    "categories": [
      "medium-dilution"
    ],
    "whatWrong": "Jewel-toned Pre-Raphaelite autumn foliage and luminous hyper-detailed embroidery, though her face stays slightly modern anime rather than Millais/Rossetti painterly realism.",
    "qcTip": "Check whether facial rendering matches the ornate botanical detail.",
    "boxes": [
      {
        "x": 26,
        "y": 12,
        "w": 26,
        "h": 18,
        "label": "Modern anime face vs painterly foliage"
      }
    ]
  },
  {
    "id": "intel-symbolism",
    "char": "intel",
    "charLabel": "Intel",
    "style": "Symbolism",
    "desc": "Hushed, dreamlike stillness bathed in twilight violet, verdigris, and mysterious poetic props. Symbolists used everyday scenes as gateways to myth and memory rather than literal street snapshots. By flattening space slightly, wrapping forms in mystic violet, antique gold, and pale green, and swapping literal props for enigmatic details, the walk turns uncanny and meditative.",
    "img": "images/intel/symbolism.webp",
    "w": 780,
    "h": 1170,
    "score": 82,
    "categories": [],
    "whatWrong": "Dreamy Moreau/Redon twilight violet forest, glowing chalice-like glass, and mystical haloed Intel Inside emblem on her royal-blue gown.",
    "qcTip": "Great atmospheric Symbolist translation.",
    "boxes": [
      {
        "x": 10,
        "y": 52,
        "w": 26,
        "h": 38,
        "label": "Café table turned into mossy stone pillar"
      }
    ]
  },
  {
    "id": "intel-french-realism",
    "char": "intel",
    "charLabel": "Intel",
    "style": "French Realism",
    "desc": "Unvarnished everyday daylight, sober earth tones, and honest brushwork with zero theatrical glamour. Gustave Courbet and Jean-François Millet insisted on painting ordinary life without fairy-tale polish or golden spotlights. Sober grays, muted browns, honest daylight, and steady visible brushwork treat a routine walk as worthy of serious oil paint.",
    "img": "images/intel/french-realism.webp",
    "w": 780,
    "h": 1170,
    "score": 80,
    "categories": [
      "medium-dilution"
    ],
    "whatWrong": "Muted Courbet-style earthy café tones and natural fabric weight, though lighting and rendering stay slightly close to modern cinematic illustration.",
    "qcTip": "Verify visible realist oil texture rather than smooth digital shading.",
    "boxes": [
      {
        "x": 12,
        "y": 12,
        "w": 76,
        "h": 76,
        "label": "Slightly smooth digital finish vs gritty Realism"
      }
    ]
  },
  {
    "id": "intel-gutai",
    "char": "intel",
    "charLabel": "Intel",
    "style": "Gutai Action Painting",
    "desc": "Paint hurled, dragged, and slashed across raw ground so every mark records bodily motion. Founded in postwar Japan, the Gutai group believed paint should stay alive as physical matter rather than hiding behind polite illusion. Artists threw pigment, pressed textures, and tore paper so the canvas became an arena of raw energy and speed.",
    "img": "images/intel/gutai.webp",
    "w": 780,
    "h": 1170,
    "score": 80,
    "categories": [
      "pose-ref-bleed"
    ],
    "whatWrong": "Wild physical paint splatters and energetic Gutai action strokes across the entire frame! Minor pose-ref beige pants peek through the splatters and pose arms spread slightly.",
    "qcTip": "Impressive full-frame texture commitment.",
    "boxes": [
      {
        "x": 26,
        "y": 48,
        "w": 46,
        "h": 49,
        "label": "Pose-ref beige pants & sandals bleed"
      }
    ]
  },
  {
    "id": "intel-pointillism",
    "char": "intel",
    "charLabel": "Intel",
    "style": "Pointillism",
    "desc": "Thousands of tiny unmixed dots of pure color that your eye blends from a few steps back. Rather than mixing violet or orange on a palette, Georges Seurat and Paul Signac placed dots of pure blue, red, and yellow side by side on the canvas. From afar, your eye mixes them optically—producing a shimmering, sun-vibrating glow.",
    "img": "images/intel/pointillism.webp",
    "w": 780,
    "h": 1170,
    "score": 80,
    "categories": [
      "medium-dilution"
    ],
    "whatWrong": "Strong Seurat-style optical color dots across sky, foliage, coat, and boots! Only Intel's face stays slightly smooth compared to the dense stippling elsewhere.",
    "qcTip": "Good pointillist commitment; check whether dots also model facial shadows.",
    "boxes": [
      {
        "x": 26,
        "y": 12,
        "w": 26,
        "h": 18,
        "label": "Face less stippled than coat & background"
      }
    ]
  },
  {
    "id": "intel-acrylic-painting",
    "char": "intel",
    "charLabel": "Intel",
    "style": "Acrylic Painting",
    "desc": "Fast-drying plastic polymer paint with crisp edges, vivid color, and a flat modern satin finish. Because acrylic dries in minutes, artists layer bold opaque strokes right over one another without muddying colors. Edges stay sharper and brighter than slow-blended oils, making acrylic a favorite for vibrant contemporary illustration.",
    "img": "images/intel/acrylic-painting.webp",
    "w": 780,
    "h": 1170,
    "score": 78,
    "categories": [
      "palette-drift"
    ],
    "whatWrong": "Rich opaque acrylic brushwork and faithful expression, though her canonical thigh-high boots disappeared (bare legs in heels).",
    "qcTip": "Verify footwear/legwear continuity against the character sheet.",
    "boxes": [
      {
        "x": 42,
        "y": 54,
        "w": 42,
        "h": 42,
        "label": "Thigh-high boots dropped for bare legs"
      }
    ]
  },
  {
    "id": "intel-fauvism",
    "char": "intel",
    "charLabel": "Intel",
    "style": "Fauvism",
    "desc": "'Wild beast' color at full saturation—emerald shadows, tangerine skies, and bold unblended strokes. Nicknamed 'Les Fauves' (the wild beasts) by shocked critics, Henri Matisse and André Derain abandoned natural local colors completely. Instead of painting a gray sidewalk gray, they balanced screaming oranges, cobalt blues, and magentas so color itself carries light and shadow.",
    "img": "images/intel/fauvism.webp",
    "w": 780,
    "h": 1170,
    "score": 78,
    "categories": [
      "medium-dilution"
    ],
    "whatWrong": "Electric Matisse/Derain hot-pink, turquoise, and tangerine color clashes! Intel keeps her canonical boots, though her face/lineart stays slightly anime.",
    "qcTip": "Strong Fauvist palette break while preserving character & pose.",
    "boxes": [
      {
        "x": 24,
        "y": 10,
        "w": 28,
        "h": 18,
        "label": "Face contours slightly conventional anime"
      }
    ]
  },
  {
    "id": "intel-neoclassicism",
    "char": "intel",
    "charLabel": "Intel",
    "style": "Neoclassicism",
    "desc": "Severely clear contours, cool sculptural light, and archaeological stone poise with invisible brushwork. Reacting against frothy excess, Neoclassical painters like Jacques-Louis David looked back to Roman marble reliefs. They smoothed away visible brushstrokes, posed figures parallel to the picture plane like a frieze, and emphasized noble restraint.",
    "img": "images/intel/neoclassicism.webp",
    "w": 780,
    "h": 1170,
    "score": 78,
    "categories": [
      "medium-dilution"
    ],
    "whatWrong": "Crisp marble-smooth neoclassical column setting and sculptural drapery, though slightly close to photorealistic 3D cosplay rather than Jacques-Louis David oil painting.",
    "qcTip": "Distinguish neoclassical oil brushwork from glossy 3D CGI.",
    "boxes": [
      {
        "x": 16,
        "y": 14,
        "w": 68,
        "h": 76,
        "label": "Slightly glossy CGI finish vs neoclassical oil"
      }
    ]
  },
  {
    "id": "intel-renaissance-perspective",
    "char": "intel",
    "charLabel": "Intel",
    "style": "Renaissance Perspective",
    "desc": "Mathematical one-point perspective receding to a crisp horizon under calm, rational daylight. Italian Renaissance masters treated the canvas like a window built on geometry. Parallel pavement seams and classical columns converge toward a single vanishing point while soft smoky shading (sfumato) models faces in balanced, pyramidal calm.",
    "img": "images/intel/renaissance-perspective.webp",
    "w": 780,
    "h": 1170,
    "score": 78,
    "categories": [
      "pose-collapse"
    ],
    "whatWrong": "Clear one-point architectural vanishing corridor and rich Renaissance light, though her wide joyful laugh softened into a composed upward gaze.",
    "qcTip": "Check facial expression fidelity when classical styles impose serene Renaissance faces.",
    "boxes": [
      {
        "x": 24,
        "y": 10,
        "w": 32,
        "h": 22,
        "label": "Eyes-closed laugh changed to serene gaze"
      }
    ]
  },
  {
    "id": "intel-soviet-socialist-realism",
    "char": "intel",
    "charLabel": "Intel",
    "style": "Soviet Socialist Realism",
    "desc": "Heroic low-angle framing, crisp sunlit academic finish, and confident forward momentum. Commissioned to project optimism and collective strength, Socialist Realist painters used polished 19th-century academic brushwork paired with upward hero camera angles, clear bright skies, and purposeful striding poses.",
    "img": "images/intel/soviet-socialist-realism.webp",
    "w": 780,
    "h": 1170,
    "score": 78,
    "categories": [
      "pose-collapse"
    ],
    "whatWrong": "Heroic upward golden-hour oil lighting and monumental brushwork look authentic, though her laugh softened into a triumphant gaze and the beer glass is lifted off the table.",
    "qcTip": "Check prop placement and expression fidelity.",
    "boxes": [
      {
        "x": 6,
        "y": 30,
        "w": 18,
        "h": 24,
        "label": "Glass floating/held high off table"
      }
    ]
  },
  {
    "id": "intel-swiss-style",
    "char": "intel",
    "charLabel": "Intel",
    "style": "Swiss Style (International Typographic)",
    "desc": "Razor-sharp modular grid, vast clean negative space, two crisp spot colors, and zero ornament. Swiss Style standardized modern editorial and corporate design using mathematical column grids, asymmetrical balance, objective cropped imagery, and generous breathing room—making information effortless to scan.",
    "img": "images/intel/swiss-style.webp",
    "w": 780,
    "h": 1170,
    "score": 78,
    "categories": [
      "text-watermark"
    ],
    "whatWrong": "Clean International Typographic Style grid and flat cobalt/ochre geometry! Minor docked because it adds 'INTEL / THE BLUE EMPRESS / SWISS STYLE' poster text (fitting the style, though unrequested).",
    "qcTip": "Verify whether typography is desired — Swiss Style naturally injects editorial headlines.",
    "boxes": [
      {
        "x": 4,
        "y": 4,
        "w": 52,
        "h": 16,
        "label": "Injected 'INTEL' poster headline"
      },
      {
        "x": 54,
        "y": 86,
        "w": 42,
        "h": 12,
        "label": "Injected 'SWISS STYLE' footer text"
      }
    ]
  },
  {
    "id": "ms-cel-flat",
    "char": "microsoft",
    "charLabel": "Microsoft",
    "style": "Minimal Flat Cel",
    "desc": "Almost pure flat colors with almost no shadows or gradients. Bold clean outlines on a pure white background. Popular in modern AI fashion illustrations and clean character art.",
    "img": "images/microsoft/cel-flat.webp",
    "w": 780,
    "h": 1162,
    "score": 78,
    "categories": [
      "prop-anatomy"
    ],
    "whatWrong": "Very clean flat-cel vector aesthetic matching the brief well, though the canonical windowpane mug is missing and shadows are slightly inconsistent on the cube.",
    "qcTip": "Flat cel works reliably in Grok, but still requires a prop-checklist pass.",
    "boxes": [
      {
        "x": 28,
        "y": 42,
        "w": 34,
        "h": 22,
        "label": "Missing canonical Windows coffee mug"
      }
    ]
  },
  {
    "id": "intel-anime-cel-shading",
    "char": "intel",
    "charLabel": "Intel",
    "style": "Anime Cel Shading",
    "desc": "Crisp dark outlines filled with flat color and sharp-edged, two-tone shadows. Born from hand-painted acetate animation cels, this style separates clean contour drawing from lighting. Artists lay down a single flat base color per shape, then carve one crisp shadow layer with hard edges instead of soft gradients, saving soft painterly blending for the background.",
    "img": "images/intel/anime-cel-shading.webp",
    "w": 780,
    "h": 1170,
    "score": 76,
    "categories": [
      "pose-ref-bleed"
    ],
    "whatWrong": "Crisp anime cel shading, exact @Intel face/crown/coat, and faithful café pose — but the pose-reference girl's beige wide-leg pants and white sandals bled under Intel's royal-blue coat.",
    "qcTip": "When combining a character ref with a pose ref, always inspect the lower half for clothing bleed from the pose photo.",
    "boxes": [
      {
        "x": 26,
        "y": 48,
        "w": 46,
        "h": 49,
        "label": "Pose-ref beige pants & sandals bleed"
      }
    ]
  },
  {
    "id": "intel-byzantine-mosaic",
    "char": "intel",
    "charLabel": "Intel",
    "style": "Byzantine Mosaic",
    "desc": "Shining fields of tiny glass and gold-leaf tiles set at slight angles inside visible mortar lines. Mosaicists pressed thousands of tiny colored glass and gold cubes (tesserae) into wet mortar. Setting gold tiles at slightly uneven angles made candlelight flicker across cathedral walls, while dark tile outlines kept Intel's figure crisp from across the room.",
    "img": "images/intel/byzantine-mosaic.webp",
    "w": 780,
    "h": 1170,
    "score": 76,
    "categories": [
      "pose-ref-bleed"
    ],
    "whatWrong": "Genuine shimmering gold and cobalt mosaic tesserae across both figure and background! Only docked for pose-reference beige pants peeking through.",
    "qcTip": "Check that tesserae tiles cover the figure as well as the backdrop (here they do!).",
    "boxes": [
      {
        "x": 26,
        "y": 48,
        "w": 46,
        "h": 49,
        "label": "Pose-ref beige pants & sandals bleed"
      }
    ]
  },
  {
    "id": "intel-korean-chaekgeori",
    "char": "intel",
    "charLabel": "Intel",
    "style": "Korean Chaekgeori",
    "desc": "Joseon scholar-screen framing with flat mineral colors, stacked objects, and poetic tilted viewpoints. Chaekgeori ('books and things') folding screens celebrated learning through carefully arranged shelves of books, ceramics, and everyday treasures seen from slightly tipped perspectives in rich matte mineral pigments on Korean paper.",
    "img": "images/intel/korean-chaekgeori.webp",
    "w": 780,
    "h": 1170,
    "score": 76,
    "categories": [
      "pose-ref-bleed"
    ],
    "whatWrong": "Charming Joseon-era Chaekgeori scholar's bookshelf and celadon ceramics framing Intel cleanly, though beige pose-ref pants remain and the beer glass became a celadon bottle.",
    "qcTip": "Check prop swaps (amber glass -> ceramic bottle) and pose-ref trousers.",
    "boxes": [
      {
        "x": 26,
        "y": 48,
        "w": 46,
        "h": 49,
        "label": "Pose-ref beige pants & sandals bleed"
      },
      {
        "x": 24,
        "y": 34,
        "w": 18,
        "h": 18,
        "label": "Amber glass swapped for ceramic bottle"
      }
    ]
  },
  {
    "id": "intel-new-objectivity",
    "char": "intel",
    "charLabel": "Intel",
    "style": "New Objectivity (Neue Sachlichkeit)",
    "desc": "Ice-cold, hyper-sharp draughtsmanship where every brick seam and windowpane looks eerily crisp. Emerging in disillusioned 1920s Germany, New Objectivity rejected dreamy Expressionism for merciless clarity. Using smooth glazes and razor-hard outlines under cool, slightly acidic light, artists examined every garment fold and shop mannequin with unsettling precision.",
    "img": "images/intel/new-objectivity.webp",
    "w": 780,
    "h": 1170,
    "score": 76,
    "categories": [
      "medium-dilution"
    ],
    "whatWrong": "Cool, razor-sharp Neue Sachlichkeit steel-gray street light and candid clarity while keeping Intel's boots and café pose, though close to cool-toned digital anime.",
    "qcTip": "Good cold lighting mood; could push sharper satirical realism.",
    "boxes": [
      {
        "x": 14,
        "y": 14,
        "w": 72,
        "h": 74,
        "label": "Close to cool-toned anime vs crisp Otto Dix realism"
      }
    ]
  },
  {
    "id": "intel-pixel-art",
    "char": "intel",
    "charLabel": "Intel",
    "style": "Pixel Art (Studio Craft)",
    "desc": "Hand-placed pixel clusters with crisp anti-aliased edges, custom dithering, and nostalgic arcade charm. Modern pixel art keeps the crisp pixel grid visible as an artistic choice rather than a hardware accident. Artists place every single pixel intentionally—using clean 1-pixel outlines, hue-shifted shadows, and checkerboard dithering to smooth gradients.",
    "img": "images/intel/pixel-art.webp",
    "w": 780,
    "h": 1170,
    "score": 76,
    "categories": [
      "medium-dilution"
    ],
    "whatWrong": "Crisp high-bit studio pixel art with Intel's canonical boots and vibrant autumn foliage, though slightly high-resolution / soft-edged in the background bokeh.",
    "qcTip": "Zoom in to confirm crisp pixel edges across both character and background.",
    "boxes": [
      {
        "x": 55,
        "y": 5,
        "w": 43,
        "h": 55,
        "label": "Unchanged anime bokeh background"
      }
    ]
  },
  {
    "id": "ms-cel-classic",
    "char": "microsoft",
    "charLabel": "Microsoft",
    "style": "Classic 90s/2000s Anime Cel",
    "desc": "Strong hard-edged shadows with clear two- or three-tone shading. Bold black outlines define forms. This is the traditional anime look used in many 1990s–2000s productions — graphic, readable, and high-contrast.",
    "img": "images/microsoft/cel-classic.webp",
    "w": 780,
    "h": 1162,
    "score": 76,
    "categories": [
      "prop-anatomy"
    ],
    "whatWrong": "Clean 90s cel linework and faithful age/hair, but Microsoft's canonical windowpane coffee mug is completely missing and her hairclip shifted to the opposite side.",
    "qcTip": "Always check signature props and left/right accessory symmetry against the character turnaround sheet.",
    "boxes": [
      {
        "x": 28,
        "y": 42,
        "w": 34,
        "h": 22,
        "label": "Missing canonical Windows coffee mug"
      },
      {
        "x": 52,
        "y": 5,
        "w": 16,
        "h": 12,
        "label": "Hairclip mirrored to right side"
      }
    ]
  },
  {
    "id": "intel-carved-relief",
    "char": "intel",
    "charLabel": "Intel",
    "style": "Carved Bas-Relief",
    "desc": "The whole walk carved in shallow monochrome stone relief where raking side-light sculpts every fold. In bas-relief ('low relief'), there is no color at all—a sculptor carves Intel, her pleated skirt, and the café terrace only inches deep into pale stone or plaster. Sharp raking light from one side casts crisp shadows that make every form pop.",
    "img": "images/intel/carved-relief.webp",
    "w": 780,
    "h": 1170,
    "score": 74,
    "categories": [
      "pose-ref-bleed"
    ],
    "whatWrong": "Convincing carved white marble/limestone bas-relief with true sculptural depth and monochrome chisel shading, though the pose-ref trousers/sandals silhouette carried over.",
    "qcTip": "Strong sculptural material fidelity.",
    "boxes": [
      {
        "x": 26,
        "y": 48,
        "w": 46,
        "h": 49,
        "label": "Pose-ref beige pants & sandals bleed"
      }
    ]
  },
  {
    "id": "intel-chinese-ink-landscape",
    "char": "intel",
    "charLabel": "Intel",
    "style": "Chinese Ink Landscape (Shan Shui)",
    "desc": "Atmospheric ink mountains and misty voids where depth comes from layered fog rather than perspective grids. Rather than locking the viewer to one camera spot, Chinese shan shui ink painting stacks foreground, mist-filled middle distance, and towering far peaks in a poetic scroll. Angular 'axe-cut' brush strokes carve stone while wet ink bleeds into dreamy cloud bands.",
    "img": "images/intel/chinese-ink-landscape.webp",
    "w": 780,
    "h": 1170,
    "score": 74,
    "categories": [
      "pose-ref-bleed"
    ],
    "whatWrong": "Gorgeous misty Shan Shui ink mountains and pine trees around her, though the pose-reference beige pants remain and her blue coat stays fairly saturated.",
    "qcTip": "Check lower garment bleed and ink-palette harmony.",
    "boxes": [
      {
        "x": 26,
        "y": 48,
        "w": 46,
        "h": 49,
        "label": "Pose-ref beige pants & sandals bleed"
      }
    ]
  },
  {
    "id": "intel-expressionism",
    "char": "intel",
    "charLabel": "Intel",
    "style": "Expressionism",
    "desc": "Slashed brushwork, acid color clashes, and tilting architecture bent by raw inner emotion. Expressionists deliberately broke calm perspective and pretty colors so you feel nervous energy directly. Buildings lean inward, outlines turn jagged like woodcuts, and raw greens, electric yellows, and deep crimsons clash violently on the canvas.",
    "img": "images/intel/expressionism.webp",
    "w": 780,
    "h": 1170,
    "score": 74,
    "categories": [
      "pose-ref-bleed"
    ],
    "whatWrong": "Turbulent jagged brushwork and raw emotive strokes across the whole frame, though pose-reference beige pants still peek under her coat.",
    "qcTip": "Good painterly distortion; check lower outfit continuity.",
    "boxes": [
      {
        "x": 26,
        "y": 48,
        "w": 46,
        "h": 49,
        "label": "Pose-ref beige pants & sandals bleed"
      }
    ]
  },
  {
    "id": "intel-gouache",
    "char": "intel",
    "charLabel": "Intel",
    "style": "Gouache",
    "desc": "Opaque watercolor that dries to a velvety, glare-free matte finish where light can cover dark. Gouache shares watercolor's water-soluble binder but packs in much more chalky pigment. Because it dries completely opaque and matte, illustrators can paint bright highlights right over dark jackets and carve crisp poster-like shapes.",
    "img": "images/intel/gouache.webp",
    "w": 780,
    "h": 1170,
    "score": 74,
    "categories": [
      "pose-ref-bleed",
      "medium-dilution"
    ],
    "whatWrong": "Clean matte color planes and faithful @Intel design, but subtle pose-ref sandal bleed and fairly close to standard digital painting.",
    "qcTip": "Compare gouache against digital painting to confirm matte opaque brush texture.",
    "boxes": [
      {
        "x": 44,
        "y": 78,
        "w": 34,
        "h": 20,
        "label": "Pose-ref sandals / light matte distinction"
      }
    ]
  },
  {
    "id": "intel-ink-wash",
    "char": "intel",
    "charLabel": "Intel",
    "style": "Ink Wash (Sumi Wash)",
    "desc": "A single black ink diluted with water into misty grays, pooled edges, and dry-brush accents. Ink wash turns one ink stick into an entire orchestra of grays simply by adding water. Artists balance wet blooms that bleed across damp paper against fast dry-brush strokes and generous unpainted white space that lets the scene breathe.",
    "img": "images/intel/ink-wash.webp",
    "w": 780,
    "h": 1170,
    "score": 74,
    "categories": [
      "pose-ref-bleed"
    ],
    "whatWrong": "Atmospheric sumi-e ink washes dissolve the background beautifully, though the pose-reference beige pants and white sandals still bleed through under her coat.",
    "qcTip": "Good atmospheric wash; check legs for pose-ref clothing bleed.",
    "boxes": [
      {
        "x": 26,
        "y": 48,
        "w": 46,
        "h": 49,
        "label": "Pose-ref beige pants & sandals bleed"
      }
    ]
  },
  {
    "id": "intel-kinetic-sculpture",
    "char": "intel",
    "charLabel": "Intel",
    "style": "Kinetic Sculpture",
    "desc": "Polished suspended metal arcs and turning discs catching cool gallery light around Intel's café afternoon. Alexander Calder and kinetic sculptors turned steel wire, counterweights, and mirrored discs into moving aerial art. Reflections flicker across chrome planes while subtle motion blur captures balanced elements turning slowly in air.",
    "img": "images/intel/kinetic-sculpture.webp",
    "w": 780,
    "h": 1170,
    "score": 74,
    "categories": [
      "medium-dilution"
    ],
    "whatWrong": "Clever hanging Calder-like autumn metallic mobiles and reflective chrome coat, though Intel's face stays fairly conventional anime.",
    "qcTip": "Creative kinetic interpretation; minor face-style gap.",
    "boxes": [
      {
        "x": 50,
        "y": 22,
        "w": 30,
        "h": 22,
        "label": "Face stays conventional anime"
      }
    ]
  },
  {
    "id": "intel-memphis-design",
    "char": "intel",
    "charLabel": "Intel",
    "style": "Memphis Design",
    "desc": "Playful 1980s squiggles, confetti grids, terrazzo speckles, and cheerfully clashing pastel-and-neon shapes. Ettore Sottsass and the Memphis Milano group rebelled against serious gray minimalism by celebrating joyful kitsch—stacking black-and-white zebra stripes, squiggly lines, terrazzo dots, and pastel mint, coral, and lemon shapes into playful geometric collages.",
    "img": "images/intel/memphis-design.webp",
    "w": 780,
    "h": 1170,
    "score": 74,
    "categories": [
      "pose-ref-bleed"
    ],
    "whatWrong": "Fun 1980s Memphis squiggles, terrazzo confetti, and pastel/neon geometry! Slightly docked for pose-reference trousers turned pastel-striped.",
    "qcTip": "Fun full-frame graphic energy; check lower-garment continuity.",
    "boxes": [
      {
        "x": 26,
        "y": 48,
        "w": 46,
        "h": 49,
        "label": "Pose-ref beige pants & sandals bleed"
      }
    ]
  },
  {
    "id": "intel-narrative-story-quilts",
    "char": "intel",
    "charLabel": "Intel",
    "style": "Narrative Story Quilts",
    "desc": "Pieced and appliquéd cotton fabrics stitched together with visible quilted seams and patterned cloth. Inspired by folk storytellers like Harriet Powers and Faith Ringgold, narrative quilts build figures out of cut floral, plaid, and solid cotton swatches sewn onto cloth backing, with curved running-stitch quilting lines rippling across the whole surface.",
    "img": "images/intel/narrative-story-quilts.webp",
    "w": 780,
    "h": 1170,
    "score": 74,
    "categories": [
      "pose-ref-bleed"
    ],
    "whatWrong": "Visible stitched patchwork quilt squares and thread lines across the entire image! Minor deduction for pose-ref plaid pants.",
    "qcTip": "Great full-frame fabric & stitching coverage.",
    "boxes": [
      {
        "x": 26,
        "y": 48,
        "w": 46,
        "h": 49,
        "label": "Pose-ref beige pants & sandals bleed"
      }
    ]
  },
  {
    "id": "intel-precisionism",
    "char": "intel",
    "charLabel": "Intel",
    "style": "Precisionism",
    "desc": "Crisp, razor-edged architectural geometry lit by sharp raking sunlight and cool modern poise. Painters like Charles Sheeler and Georgia O'Keeffe bridged Cubism and photography by turning factories, skyscrapers, and streets into pristine, smooth-edged planes sliced by clean diagonal shadow lines.",
    "img": "images/intel/precisionism.webp",
    "w": 780,
    "h": 1170,
    "score": 74,
    "categories": [
      "medium-dilution"
    ],
    "whatWrong": "Crisp Charles Sheeler geometric sunlight planes and sharp urban shadows, though slightly close to clean cel-shaded anime.",
    "qcTip": "Check whether Precisionist architectural geometry simplifies the whole scene.",
    "boxes": [
      {
        "x": 14,
        "y": 12,
        "w": 72,
        "h": 76,
        "label": "Close to clean cel anime vs painted Precisionism"
      }
    ]
  },
  {
    "id": "intel-vector-illustration",
    "char": "intel",
    "charLabel": "Intel",
    "style": "Vector Illustration",
    "desc": "Silky-smooth mathematical Bezier curves, razor-clean flat fills, and zero paper or brush texture. Built from anchor points and mathematical curves rather than pixels or paint, vector illustration stays infinitely crisp at any zoom size. Artists simplify clothing folds and foliage into sleek hard-edged shadow shapes and restrained brand palettes.",
    "img": "images/intel/vector-illustration.webp",
    "w": 780,
    "h": 1170,
    "score": 74,
    "categories": [
      "medium-dilution"
    ],
    "whatWrong": "Clean crisp vector shapes and Intel's canonical thigh-high boots, though the background keeps photographic bokeh blur instead of clean vector shapes.",
    "qcTip": "Check backgrounds in vector prompts — blurred photo bokeh breaks vector consistency.",
    "boxes": [
      {
        "x": 55,
        "y": 5,
        "w": 43,
        "h": 55,
        "label": "Unchanged anime bokeh background"
      }
    ]
  },
  {
    "id": "ms-cel-soft",
    "char": "microsoft",
    "charLabel": "Microsoft",
    "style": "Soft Cel / Semi-Cel",
    "desc": "Hard shadow edges remain, but with subtle soft blending and gentle color transitions. A modern hybrid that keeps the graphic clarity of cel-shading while feeling slightly more painterly.",
    "img": "images/microsoft/cel-soft.webp",
    "w": 780,
    "h": 1162,
    "score": 74,
    "categories": [
      "prop-anatomy",
      "palette-drift"
    ],
    "whatWrong": "Good semi-cel shading and age fidelity, but her canonical coffee mug is absent and dark tights were added that aren't on her model sheet.",
    "qcTip": "Verify hosiery/legwear and signature props — models often invent tights on office characters.",
    "boxes": [
      {
        "x": 28,
        "y": 42,
        "w": 34,
        "h": 22,
        "label": "Missing canonical Windows coffee mug"
      },
      {
        "x": 34,
        "y": 52,
        "w": 46,
        "h": 38,
        "label": "Unrequested dark tights added"
      }
    ]
  },
  {
    "id": "intel-american-regionalism",
    "char": "intel",
    "charLabel": "Intel",
    "style": "American Regionalism",
    "desc": "Sturdy, sculpted forms bathed in warm amber daylight and plain-spoken narrative clarity. Painters like Grant Wood and Thomas Hart Benton brought rhythmic, rounded volume and warm local color to everyday American towns. Smooth tempera-like finishes, swelling curves, and clear sunlit storytelling make scenes feel solid, wholesome, and rooted.",
    "img": "images/intel/american-regionalism.webp",
    "w": 780,
    "h": 1170,
    "score": 72,
    "categories": [
      "medium-dilution"
    ],
    "whatWrong": "Warm Grant Wood / Hopper golden-hour tones and clean sculpted folds, though still leans toward smooth anime illustration.",
    "qcTip": "Check whether regionalist oil brushwork is visible.",
    "boxes": [
      {
        "x": 14,
        "y": 14,
        "w": 72,
        "h": 74,
        "label": "Smooth illustration finish vs painted oil regionalism"
      }
    ]
  },
  {
    "id": "intel-batik",
    "char": "intel",
    "charLabel": "Intel",
    "style": "Batik (Wax-Resist Textile)",
    "desc": "Hot-wax resist dyeing on cotton marked by signature spiderweb crackle veins and rich indigo-soga hues. In Javanese batik, an artist draws fine melted-wax lines with a copper spout (canting) onto cotton before dipping the cloth in indigo and warm soga-brown dye baths. Wherever brittle dried wax cracks, dark dye seeps in to form authentic crackle veins.",
    "img": "images/intel/batik.webp",
    "w": 780,
    "h": 1170,
    "score": 72,
    "categories": [
      "pose-ref-bleed"
    ],
    "whatWrong": "Authentic wax-resist crackle (crackle lines) and indigo-ochre batik dye texture across the whole scene, though pose-ref beige pants remain.",
    "qcTip": "Good textile crackle texture; watch lower-outfit bleed.",
    "boxes": [
      {
        "x": 26,
        "y": 48,
        "w": 46,
        "h": 49,
        "label": "Pose-ref beige pants & sandals bleed"
      }
    ]
  },
  {
    "id": "intel-cyanotype",
    "char": "intel",
    "charLabel": "Intel",
    "style": "Cyanotype",
    "desc": "Sunlight-exposed iron-salt prints glowing in deep Prussian blue and crisp paper white. One of the earliest photographic processes (1842), cyanotype coats textured watercolor paper with light-sensitive iron salts. Exposing it to UV sunlight turns the chemicals deep Prussian blue while shadowed areas wash clean white—leaving hand-brushed emulsion borders.",
    "img": "images/intel/cyanotype.webp",
    "w": 780,
    "h": 1170,
    "score": 72,
    "categories": [
      "pose-ref-bleed"
    ],
    "whatWrong": "Authentic Prussian-blue blueprint monochrome and deckled print border! Only docked because the pose-reference beige pants/sandals silhouette bled into the lower half.",
    "qcTip": "Great monochrome discipline — just watch lower-outfit silhouette bleed.",
    "boxes": [
      {
        "x": 26,
        "y": 48,
        "w": 46,
        "h": 49,
        "label": "Pose-ref beige pants & sandals bleed"
      }
    ]
  },
  {
    "id": "intel-egg-tempera",
    "char": "intel",
    "charLabel": "Intel",
    "style": "Egg Tempera",
    "desc": "Pigment bound in egg yolk, layered in tiny hatched strokes over bright white gesso. Before oil painting took over, panel painters mixed dry pigments with egg yolk and water. Because tempera dries instantly and cannot be blended wet, artists build smooth shadows from thousands of tiny parallel hatched brushstrokes over glowing white gesso.",
    "img": "images/intel/egg-tempera.webp",
    "w": 780,
    "h": 1170,
    "score": 72,
    "categories": [
      "medium-dilution"
    ],
    "whatWrong": "Crisp luminous rendering with full royal-blue skirt, but reads closer to polished digital/oil illustration than fine-hatched Renaissance egg tempera.",
    "qcTip": "Egg tempera should show fine linear hatching and satin-matte gesso texture, not glossy highlights.",
    "boxes": [
      {
        "x": 14,
        "y": 14,
        "w": 72,
        "h": 76,
        "label": "Glossy digital finish instead of matte egg tempera hatching"
      }
    ]
  },
  {
    "id": "intel-light-and-space",
    "char": "intel",
    "charLabel": "Intel",
    "style": "Light & Space Art",
    "desc": "Minimal translucent frosted chambers where color exists purely as soft glowing light and immersive haze. Artists like James Turrell and Larry Bell built rooms out of resin, frosted glass, and concealed LEDs where hard corners vanish into glowing gradients of ambient color—letting light itself become a solid physical material.",
    "img": "images/intel/light-and-space.webp",
    "w": 780,
    "h": 1170,
    "score": 72,
    "categories": [
      "pose-ref-bleed"
    ],
    "whatWrong": "Ethereal James Turrell luminous amber-and-lavender light haze and glowing acrylic chair, though pose-reference white trousers remain.",
    "qcTip": "Nice glowing minimalism; check lower-garment continuity.",
    "boxes": [
      {
        "x": 26,
        "y": 48,
        "w": 46,
        "h": 49,
        "label": "Pose-ref beige pants & sandals bleed"
      }
    ]
  },
  {
    "id": "intel-mexican-muralism",
    "char": "intel",
    "charLabel": "Intel",
    "style": "Mexican Muralism",
    "desc": "Monumental, solid-contoured public frescoes in earthy terracotta, ochre, and bold turquoise. Diego Rivera, José Clemente Orozco, and David Alfaro Siqueiros painted huge public walls so everyone—not just museum elites—could read history on the street. Strong dark outlines, compressed architectural space, and sturdy monumental silhouettes give every figure civic weight.",
    "img": "images/intel/mexican-muralism.webp",
    "w": 780,
    "h": 1170,
    "score": 72,
    "categories": [
      "medium-dilution"
    ],
    "whatWrong": "Bold Rivera-inspired monumental simplification and warm earthy café mural tones, though her imperial coat lost its gold cords and circuit embroidery.",
    "qcTip": "Check costume detail retention when bold mural styles simplify clothing.",
    "boxes": [
      {
        "x": 18,
        "y": 30,
        "w": 38,
        "h": 24,
        "label": "Coat simplified; gold cords & circuit trim dropped"
      }
    ]
  },
  {
    "id": "intel-orphism",
    "char": "intel",
    "charLabel": "Intel",
    "style": "Orphism",
    "desc": "Radiating prismatic arcs and translucent overlapping discs dissolving the street into glowing color chords. Coined by poet Guillaume Apollinaire for Robert and Sonia Delaunay, Orphism fused Cubist planes with pure music-like color harmony. Translucent discs and spinning rainbows of warm gold, crimson, and cobalt pulse outward from the figure like light chords.",
    "img": "images/intel/orphism.webp",
    "w": 780,
    "h": 1170,
    "score": 72,
    "categories": [
      "pose-ref-bleed"
    ],
    "whatWrong": "Luminous Sonia Delaunay rainbow arcs radiate across the autumn background and hem, though Intel's face stays conventional anime and lower legs show slight bleed.",
    "qcTip": "Colorful prismatic arcs work nicely, though concentrated mostly behind the figure.",
    "boxes": [
      {
        "x": 24,
        "y": 12,
        "w": 30,
        "h": 22,
        "label": "Face untouched by Orphist color planes"
      }
    ]
  },
  {
    "id": "intel-watercolor",
    "char": "intel",
    "charLabel": "Intel",
    "style": "Watercolor",
    "desc": "Transparent pigment suspended in water so the white paper itself acts as your brightest light. Watercolor has no white paint—highlights come from leaving the paper bare. Artists layer transparent washes light-to-dark, letting wet puddles bloom softly into each other while crisp dry brushstrokes add detail once the sheet dries.",
    "img": "images/intel/watercolor.webp",
    "w": 780,
    "h": 1170,
    "score": 72,
    "categories": [
      "pose-ref-bleed"
    ],
    "whatWrong": "Luminous transparent watercolor washes and soft autumn blooms, though the pose-reference beige pants bleed under her royal-blue coat.",
    "qcTip": "Check lower outfit continuity even when the paint medium looks great.",
    "boxes": [
      {
        "x": 26,
        "y": 48,
        "w": 46,
        "h": 49,
        "label": "Pose-ref beige pants & sandals bleed"
      }
    ]
  },
  {
    "id": "ms-dp-anime",
    "char": "microsoft",
    "charLabel": "Microsoft",
    "style": "Anime-Influenced Digital Painting",
    "desc": "Cleaner edges combined with soft painterly shading. A modern anime key-art look that balances graphic clarity with subtle rendering.",
    "img": "images/microsoft/dp-anime.webp",
    "w": 780,
    "h": 1162,
    "score": 72,
    "categories": [
      "palette-drift",
      "prop-anatomy"
    ],
    "whatWrong": "Closest digital painting to her anime character sheet, but still cropped at the knees (breaking full-body continuity) and missing her coffee mug.",
    "qcTip": "Even when face and style succeed, verify full-body framing consistency across the set.",
    "boxes": [
      {
        "x": 10,
        "y": 74,
        "w": 82,
        "h": 24,
        "label": "Inconsistent knee/thigh crop & missing mug"
      },
      {
        "x": 28,
        "y": 42,
        "w": 34,
        "h": 22,
        "label": "Missing canonical Windows coffee mug"
      }
    ]
  },
  {
    "id": "intel-deconstructivist-architecture",
    "char": "intel",
    "charLabel": "Intel",
    "style": "Deconstructivist Architecture",
    "desc": "Colliding titanium shards, skewed glass walls, and gravity-defying folded planes around her stride. Architects like Frank Gehry and Zaha Hadid shattered rectangular building grids into soaring curves, tilted ribbons of brushed titanium, and fractured glass reflections—replacing quiet sidewalk boxes with explosive architectural motion.",
    "img": "images/intel/deconstructivist-architecture.webp",
    "w": 780,
    "h": 1170,
    "score": 70,
    "categories": [
      "pose-collapse"
    ],
    "whatWrong": "Wild Frank Gehry reflective titanium ribbons wrap the entire scene dramatically, though her seated café pose dissolves into a swirl of chrome.",
    "qcTip": "High visual drama, moderate pose/furniture loss.",
    "boxes": [
      {
        "x": 12,
        "y": 46,
        "w": 78,
        "h": 50,
        "label": "Table & chair dissolved into chrome ribbons"
      }
    ]
  },
  {
    "id": "intel-soft-pastel",
    "char": "intel",
    "charLabel": "Intel",
    "style": "Soft Pastel",
    "desc": "Pure sticks of dry pigment rubbed directly onto toothed paper for luminous, powdery softness. Soft pastels are almost pure dry pigment held together with a pinch of binder—no brush or water needed. Artists layer broad chalk strokes onto rough textured paper, blending soft atmospheric edges with fingers while saving sharp edges for key contours.",
    "img": "images/intel/soft-pastel.webp",
    "w": 780,
    "h": 1170,
    "score": 70,
    "categories": [
      "pose-ref-bleed"
    ],
    "whatWrong": "Soft chalky haze and warm autumn bokeh, but beige wide-leg pants from the pose reference bleed underneath her imperial coat.",
    "qcTip": "Inspect legs for pose-reference garment leakage.",
    "boxes": [
      {
        "x": 26,
        "y": 48,
        "w": 46,
        "h": 49,
        "label": "Pose-ref beige pants & sandals bleed"
      }
    ]
  },
  {
    "id": "intel-woodblock-inspired-print",
    "char": "intel",
    "charLabel": "Intel",
    "style": "Woodblock Print",
    "desc": "Carved wooden blocks stamped one color at a time inside a swelling black keyblock outline. In woodblock printing, every color needs its own carved plank of wood. An artist inks the raised keyblock for the black outline first, then stamps flat water-based color blocks inside, leaving natural woodgrain texture and slight ink bleed at the edges.",
    "img": "images/intel/woodblock-inspired-print.webp",
    "w": 780,
    "h": 1170,
    "score": 70,
    "categories": [
      "pose-ref-bleed",
      "medium-dilution"
    ],
    "whatWrong": "Nice warm paper grain and ink outlines, but retains the pose-reference beige pants/sandals and leans closer to ink-and-wash anime than bold carved woodblock.",
    "qcTip": "Check lower outfit for pose-ref bleed and verify carved keyblock weight.",
    "boxes": [
      {
        "x": 26,
        "y": 48,
        "w": 46,
        "h": 49,
        "label": "Pose-ref beige pants & sandals bleed"
      },
      {
        "x": 55,
        "y": 5,
        "w": 43,
        "h": 55,
        "label": "Unchanged anime bokeh background"
      }
    ]
  },
  {
    "id": "ms-cel-highcontrast",
    "char": "microsoft",
    "charLabel": "Microsoft",
    "style": "High-Contrast Cel",
    "desc": "Very dark hard shadows paired with bright rim lighting. Dramatic and graphic. The strong light-dark separation makes the silhouette pop and gives a premium key-art feel.",
    "img": "images/microsoft/cel-highcontrast.webp",
    "w": 780,
    "h": 1162,
    "score": 70,
    "categories": [
      "prop-anatomy",
      "medium-dilution"
    ],
    "whatWrong": "Stronger black fills, yet still lacks dramatic rim lighting and drops the canonical mug while adding unrequested black tights.",
    "qcTip": "When prompting 'high-contrast rim light', check whether the white backdrop washes out the rim highlights.",
    "boxes": [
      {
        "x": 28,
        "y": 42,
        "w": 34,
        "h": 22,
        "label": "Missing canonical Windows coffee mug"
      },
      {
        "x": 28,
        "y": 50,
        "w": 44,
        "h": 42,
        "label": "Unrequested black tights; weak rim light"
      }
    ]
  },
  {
    "id": "intel-cubism",
    "char": "intel",
    "charLabel": "Intel",
    "style": "Cubism",
    "desc": "The whole street shattered into overlapping faceted planes showing front, side, and profile all at once. Pablo Picasso and Georges Braque realized a real person walks around objects instead of staring frozen from one spot. Cubism breaks Intel, her amber glass, and the café terrace into angular shards seen from several angles simultaneously, unified in quiet ochre, slate, and newsprint tones.",
    "img": "images/intel/cubism.webp",
    "w": 780,
    "h": 1170,
    "score": 68,
    "categories": [
      "pose-ref-bleed",
      "medium-dilution"
    ],
    "whatWrong": "Faceted ochre-and-slate Cubist planes fracture the background nicely, but Intel's face remains completely un-fractured anime and pose-ref beige pants bleed through.",
    "qcTip": "True Cubism should fracture the figure's planes too, not leave an intact anime face in the middle.",
    "boxes": [
      {
        "x": 24,
        "y": 10,
        "w": 30,
        "h": 22,
        "label": "Face untouched by Cubist faceting"
      },
      {
        "x": 26,
        "y": 48,
        "w": 46,
        "h": 49,
        "label": "Pose-ref beige pants & sandals bleed"
      }
    ]
  },
  {
    "id": "intel-paper-collage",
    "char": "intel",
    "charLabel": "Intel",
    "style": "Paper Collage",
    "desc": "Images assembled from physical cut and torn colored papers whose shadows give crisp relief. Instead of drawing contours with ink, collage builds every coat fold, leaf, and building from cut cardstock, painted tissue, or patterned scraps. The crisp scissor edge and thin drop shadow between stacked paper layers create instant tactile depth.",
    "img": "images/intel/paper-collage.webp",
    "w": 780,
    "h": 1170,
    "score": 68,
    "categories": [
      "pose-ref-bleed",
      "medium-dilution"
    ],
    "whatWrong": "Strong faceted paper-cut background and striped pants, though Intel's face/upper torso stay mostly smooth anime rather than cut paper, and pose-ref trousers remain.",
    "qcTip": "Check whether paper-cut edges extend onto the character's face and hair, not just the background.",
    "boxes": [
      {
        "x": 24,
        "y": 8,
        "w": 36,
        "h": 36,
        "label": "Face/hair barely collaged"
      },
      {
        "x": 26,
        "y": 48,
        "w": 46,
        "h": 49,
        "label": "Pose-ref beige pants & sandals bleed"
      }
    ]
  },
  {
    "id": "tsmc-uUHG1",
    "char": "tsmc",
    "charLabel": "TSMC",
    "style": "Woodblock-inspired Print — High-contrast woodcut",
    "desc": "Inspired by Japanese ukiyo-e and European woodcuts (Hokusai, Dürer). Bold outlines, flat color areas, and print texture. Variants: classic ukiyo-e, modern multi-layer, high-contrast woodcut, and delicate fine-line registration.",
    "img": "images/tsmc/uUHG1.webp",
    "w": 780,
    "h": 1162,
    "score": 68,
    "categories": [
      "text-watermark",
      "medium-dilution"
    ],
    "whatWrong": "Bold carved woodcut black-and-white hatching is genuinely striking! Only penalized for 'TSMC QUALITY DEFINES FUTURES' text and the colored rainbow wafer.",
    "qcTip": "One of the strongest TSMC style transformations — just needs text removal and B&W wafer discipline.",
    "boxes": [
      {
        "x": 4,
        "y": 3,
        "w": 52,
        "h": 24,
        "label": "Unwanted corporate poster text / slogan"
      },
      {
        "x": 18,
        "y": 24,
        "w": 30,
        "h": 22,
        "label": "Rainbow color bleed inside B&W medium"
      }
    ]
  },
  {
    "id": "intel-buon-fresco",
    "char": "intel",
    "charLabel": "Intel",
    "style": "Buon Fresco",
    "desc": "Mineral pigments painted directly into wet lime plaster so the picture fuses into the wall. In true fresco ('buon fresco'), water-ground pigments soak into freshly laid damp plaster; as the lime dries, a chemical reaction locks the color permanently into stone. Artists must paint swiftly in daily sections ('giornate') using matte, chalky mineral hues.",
    "img": "images/intel/buon-fresco.webp",
    "w": 780,
    "h": 1170,
    "score": 66,
    "categories": [
      "pose-collapse",
      "medium-dilution"
    ],
    "whatWrong": "Authentic cracked lime-plaster wall texture and muted fresco pigments, but Intel's pose drifted slightly toward standing/perching and her laugh softened into a mild smile.",
    "qcTip": "Check expression intensity and seated posture when historical mural styles pull toward formal poses.",
    "boxes": [
      {
        "x": 22,
        "y": 8,
        "w": 36,
        "h": 24,
        "label": "Joyful laugh softened to mild smile"
      },
      {
        "x": 18,
        "y": 42,
        "w": 56,
        "h": 52,
        "label": "Seated café pose partially collapsed"
      }
    ]
  },
  {
    "id": "intel-copperplate-etching",
    "char": "intel",
    "charLabel": "Intel",
    "style": "Copperplate Etching",
    "desc": "Hair-thin lines etched by acid into copper, printed onto warm paper with an embossed plate border. Instead of stamping raised lines, etching prints ink trapped inside recessed grooves bitten by acid into a metal plate. A heavy roller press forces damp cotton paper into those tiny grooves, leaving dense web-like hatching and a sunken border called a plate mark.",
    "img": "images/intel/copperplate-etching.webp",
    "w": 780,
    "h": 1170,
    "score": 66,
    "categories": [
      "pose-ref-bleed",
      "medium-dilution"
    ],
    "whatWrong": "Nice antique engraved border and fine crosshatching, but keeps beige pose-ref pants and full color instead of traditional monochrome/sepia intaglio.",
    "qcTip": "Check if copperplate etching actually uses hatched tonal engraving rather than tinted anime.",
    "boxes": [
      {
        "x": 26,
        "y": 48,
        "w": 46,
        "h": 49,
        "label": "Pose-ref beige pants & sandals bleed"
      },
      {
        "x": 4,
        "y": 4,
        "w": 92,
        "h": 92,
        "label": "Retains full color over light hatching"
      }
    ]
  },
  {
    "id": "ms-wc-ink",
    "char": "microsoft",
    "charLabel": "Microsoft",
    "style": "Ink + Watercolor",
    "desc": "Clean black ink outlines filled with soft watercolor washes. A classic hybrid style often seen in manga illustration and traditional anime concept art.",
    "img": "images/microsoft/wc-ink.webp",
    "w": 780,
    "h": 1162,
    "score": 66,
    "categories": [
      "palette-drift",
      "prop-anatomy"
    ],
    "whatWrong": "Better age retention thanks to ink outlines, and pleasant watercolor washes on the blazer, but cropped at the knees and missing her coffee mug.",
    "qcTip": "Ink-and-wash anchors anime facial geometry better than pure watercolor, though framing still drifts.",
    "boxes": [
      {
        "x": 10,
        "y": 74,
        "w": 82,
        "h": 24,
        "label": "Inconsistent knee/thigh crop & missing mug"
      },
      {
        "x": 28,
        "y": 42,
        "w": 34,
        "h": 22,
        "label": "Missing canonical Windows coffee mug"
      }
    ]
  },
  {
    "id": "tsmc-lCn6p",
    "char": "tsmc",
    "charLabel": "TSMC",
    "style": "Anime Cel Shading — Modern soft cel with rim light",
    "desc": "Hard-edged shadows and flat color fills typical of traditional cel animation. Variants explore classic 1990s hard cel, modern soft rim lighting, limited-palette graphic, and detailed cinematic production shading.",
    "img": "images/tsmc/lCn6p.webp",
    "w": 780,
    "h": 1162,
    "score": 66,
    "categories": [
      "text-watermark",
      "medium-dilution"
    ],
    "whatWrong": "Soft cel lighting looks neat, but injects 'tsmc The Quiet Queenmaker' poster text on the wall and looks nearly indistinguishable from the other 3 cel variants.",
    "qcTip": "When generating multi-variant sets, check that variants actually diverge instead of repeating one look.",
    "boxes": [
      {
        "x": 4,
        "y": 3,
        "w": 52,
        "h": 24,
        "label": "Unwanted corporate poster text / slogan"
      }
    ]
  },
  {
    "id": "tsmc-jMbWb",
    "char": "tsmc",
    "charLabel": "TSMC",
    "style": "Charcoal Drawing — Expressive bold charcoal",
    "desc": "Monochrome charcoal with rich blacks and soft blending. Historical figure drawing tradition. Variants: expressive bold strokes, fine delicate shading, gestural atmospheric, and highly rendered realistic.",
    "img": "images/tsmc/jMbWb.webp",
    "w": 780,
    "h": 1162,
    "score": 66,
    "categories": [
      "text-watermark",
      "prop-anatomy"
    ],
    "whatWrong": "Expressive smudgy charcoal blacks and authentic paper texture across the whole frame; minor 'TSMC quiet queenmaker' wall text and hanging chain.",
    "qcTip": "Strong full-frame charcoal commitment.",
    "boxes": [
      {
        "x": 4,
        "y": 3,
        "w": 52,
        "h": 24,
        "label": "Unwanted corporate poster text / slogan"
      },
      {
        "x": 32,
        "y": 38,
        "w": 34,
        "h": 28,
        "label": "Hallucinated extra prop / dangling chain"
      }
    ]
  },
  {
    "id": "tsmc-sPUsP",
    "char": "tsmc",
    "charLabel": "TSMC",
    "style": "Colored Pencil — Fine hatching colored pencil",
    "desc": "Layered colored pencil with visible stroke texture. Variants: fine hatching, soft burnished blending, vibrant cross-hatching, and loose sketchy selective color.",
    "img": "images/tsmc/sPUsP.webp",
    "w": 780,
    "h": 1162,
    "score": 66,
    "categories": [
      "text-watermark"
    ],
    "whatWrong": "Genuine visible colored-pencil hatching across background and coat, though 'TSMC The Quiet Queenmaker' text and machinery labels intrude.",
    "qcTip": "Strong pencil grain — main defect is unsolicited corporate title text.",
    "boxes": [
      {
        "x": 4,
        "y": 3,
        "w": 52,
        "h": 24,
        "label": "Unwanted corporate poster text / slogan"
      }
    ]
  },
  {
    "id": "tsmc-knAxD",
    "char": "tsmc",
    "charLabel": "TSMC",
    "style": "Digital Painting — Smooth airbrush digital",
    "desc": "Modern digital painting techniques ranging from smooth airbrush to textured brushwork. Variants cover polished concept-art blending, visible strokes, semi-realistic lighting, and stylized color blocking.",
    "img": "images/tsmc/knAxD.webp",
    "w": 780,
    "h": 1162,
    "score": 65,
    "categories": [
      "text-watermark"
    ],
    "whatWrong": "Smooth airbrush rendering matches the brief and keeps her fitted pencil skirt silhouette well, marred mainly by unsolicited 'TSMC' wall branding.",
    "qcTip": "Even high-scoring plates need a background scan for unwanted brand signage.",
    "boxes": [
      {
        "x": 56,
        "y": 4,
        "w": 40,
        "h": 22,
        "label": "Unwanted poster text / label"
      }
    ]
  },
  {
    "id": "intel-lithography",
    "char": "intel",
    "charLabel": "Intel",
    "style": "Stone Lithography",
    "desc": "Granular crayon-like tones printed from flat limestone using oil-and-water repulsion. Invented around 1796, lithography lets an artist draw directly on smooth limestone with a greasy wax crayon or liquid ink (tusche). Water wets the bare stone and repels greasy ink everywhere except the drawing, preserving delicate grainy crayon textures.",
    "img": "images/intel/lithography.webp",
    "w": 780,
    "h": 1170,
    "score": 64,
    "categories": [
      "pose-ref-bleed",
      "medium-dilution"
    ],
    "whatWrong": "Muted stone-grain palette feels vintage, but still inherits the pose-reference beige pants/sandals and keeps smooth anime contours.",
    "qcTip": "Check lower garments and whether crayon litho grain transforms the linework.",
    "boxes": [
      {
        "x": 26,
        "y": 48,
        "w": 46,
        "h": 49,
        "label": "Pose-ref beige pants & sandals bleed"
      }
    ]
  },
  {
    "id": "tsmc-u1Gpl",
    "char": "tsmc",
    "charLabel": "TSMC",
    "style": "Anime Cel Shading — Classic hard cel shading",
    "desc": "Hard-edged shadows and flat color fills typical of traditional cel animation. Variants explore classic 1990s hard cel, modern soft rim lighting, limited-palette graphic, and detailed cinematic production shading.",
    "img": "images/tsmc/u1Gpl.webp",
    "w": 780,
    "h": 1162,
    "score": 64,
    "categories": [
      "text-watermark",
      "prop-anatomy"
    ],
    "whatWrong": "Clean hard cel shading and faithful cleanroom palette, but Grok stamped a giant 'TSMC THE QUIET QUEENMAKER' poster header on the wall and added a dangling mask.",
    "qcTip": "Check background walls for unsolicited corporate poster headers and hallucinated slogans.",
    "boxes": [
      {
        "x": 4,
        "y": 3,
        "w": 52,
        "h": 24,
        "label": "Unwanted corporate poster text / slogan"
      },
      {
        "x": 58,
        "y": 52,
        "w": 18,
        "h": 22,
        "label": "Dangling mask prop artifact"
      }
    ]
  },
  {
    "id": "tsmc-Mak4Q",
    "char": "tsmc",
    "charLabel": "TSMC",
    "style": "Charcoal Drawing — Gestural atmospheric charcoal",
    "desc": "Monochrome charcoal with rich blacks and soft blending. Historical figure drawing tradition. Variants: expressive bold strokes, fine delicate shading, gestural atmospheric, and highly rendered realistic.",
    "img": "images/tsmc/Mak4Q.webp",
    "w": 780,
    "h": 1162,
    "score": 64,
    "categories": [
      "text-watermark",
      "palette-drift"
    ],
    "whatWrong": "Great gestural charcoal smudges and atmospheric dust, though her skirt gained an arbitrary diamond-grid pattern and 'TSMC' title sits upper-left.",
    "qcTip": "Check fabric patterns — charcoal prompts sometimes turn cleanroom grids into argyle.",
    "boxes": [
      {
        "x": 4,
        "y": 3,
        "w": 52,
        "h": 24,
        "label": "Unwanted corporate poster text / slogan"
      },
      {
        "x": 22,
        "y": 48,
        "w": 52,
        "h": 38,
        "label": "Skirt silhouette drifted from pencil skirt"
      }
    ]
  },
  {
    "id": "tsmc-uHS2R",
    "char": "tsmc",
    "charLabel": "TSMC",
    "style": "Colored Pencil — Loose sketchy colored pencil",
    "desc": "Layered colored pencil with visible stroke texture. Variants: fine hatching, soft burnished blending, vibrant cross-hatching, and loose sketchy selective color.",
    "img": "images/tsmc/uHS2R.webp",
    "w": 780,
    "h": 1162,
    "score": 64,
    "categories": [
      "text-watermark"
    ],
    "whatWrong": "Nice loose sketchy colored-pencil linework and paper grain, with minor unwanted 'tsmc' header text and wall labels.",
    "qcTip": "Good medium fidelity; only text hygiene fails.",
    "boxes": [
      {
        "x": 4,
        "y": 3,
        "w": 52,
        "h": 24,
        "label": "Unwanted corporate poster text / slogan"
      }
    ]
  },
  {
    "id": "tsmc-m3xkD",
    "char": "tsmc",
    "charLabel": "TSMC",
    "style": "Oil Painting — Expressive impressionistic",
    "desc": "Traditional oil medium. References range from Rembrandt chiaroscuro and impasto to classical glazing and impressionistic loose strokes. Variants explore thick texture, smooth blending, expressive color, and hyper-detailed realism.",
    "img": "images/tsmc/m3xkD.webp",
    "w": 780,
    "h": 1162,
    "score": 64,
    "categories": [
      "text-watermark",
      "prop-anatomy"
    ],
    "whatWrong": "Visible impressionistic brushwork actually reaches both figure and background, though 'TSMC' poster text and a weird hanging cube/box remain.",
    "qcTip": "Good brushwork coverage — only held back by injected text and belt clutter.",
    "boxes": [
      {
        "x": 4,
        "y": 3,
        "w": 52,
        "h": 24,
        "label": "Unwanted corporate poster text / slogan"
      },
      {
        "x": 44,
        "y": 48,
        "w": 22,
        "h": 18,
        "label": "Hallucinated belt pouch/box"
      }
    ]
  },
  {
    "id": "tsmc-ctPhc",
    "char": "tsmc",
    "charLabel": "TSMC",
    "style": "Watercolor — Delicate botanical detail",
    "desc": "Transparent washes on paper. Historical roots in East Asian and European traditions (e.g., Turner, Sargent). Variants: wet-on-wet blooms, controlled wet-on-dry, expressive drips, and delicate botanical precision.",
    "img": "images/tsmc/ctPhc.webp",
    "w": 780,
    "h": 1162,
    "score": 64,
    "categories": [
      "text-watermark",
      "medium-dilution"
    ],
    "whatWrong": "Delicate botanical watercolor palette works nicely, but still prints 'TSMC The Quiet Queenmaker' with a chip icon in the sky and keeps crisp digital ink lines.",
    "qcTip": "Watch for models turning character names into graphic logos floating in the background.",
    "boxes": [
      {
        "x": 4,
        "y": 3,
        "w": 52,
        "h": 24,
        "label": "Unwanted corporate poster text / slogan"
      }
    ]
  },
  {
    "id": "intel-mughal-album-painting",
    "char": "intel",
    "charLabel": "Intel",
    "style": "Mughal Album Painting",
    "desc": "Exquisite miniature watercolor and gold framed by delicate flowering margins and softly modeled poise. Mughal court painters blended Persian miniature craft with European facial modeling, grinding malachite, lapis, and shell-gold into fine opaque watercolors. Using brushes as thin as a single squirrel hair, they surrounded crisp portraits with gilded floral borders.",
    "img": "images/intel/mughal-album-painting.webp",
    "w": 780,
    "h": 1170,
    "score": 62,
    "categories": [
      "pose-ref-bleed",
      "medium-dilution"
    ],
    "whatWrong": "Nice gilded floral hashia border, but the interior image is mostly standard anime with beige pose-ref pants rather than flattened Mughal gouache miniature.",
    "qcTip": "Check that the central scene transforms, not just the decorative margin.",
    "boxes": [
      {
        "x": 26,
        "y": 48,
        "w": 46,
        "h": 49,
        "label": "Pose-ref beige pants & sandals bleed"
      },
      {
        "x": 10,
        "y": 10,
        "w": 80,
        "h": 80,
        "label": "Interior barely transformed beyond border"
      }
    ]
  },
  {
    "id": "ms-dp-soft",
    "char": "microsoft",
    "charLabel": "Microsoft",
    "style": "Soft Painterly",
    "desc": "Smooth blending and gentle lighting. Semi-realistic anime rendering with refined skin and fabric. Soft transitions give volume without hard edges.",
    "img": "images/microsoft/dp-soft.webp",
    "w": 780,
    "h": 1162,
    "score": 62,
    "categories": [
      "character-erasure",
      "palette-drift",
      "prop-anatomy"
    ],
    "whatWrong": "Clean digital rendering, but semi-realistic facial drift softens her anime identity, her legs are cropped, and her coffee mug is missing.",
    "qcTip": "Lock camera distance explicitly ('full body head-to-toe') to stop mid-series crop drift.",
    "boxes": [
      {
        "x": 28,
        "y": 5,
        "w": 38,
        "h": 25,
        "label": "Semi-realistic face drift"
      },
      {
        "x": 10,
        "y": 74,
        "w": 82,
        "h": 24,
        "label": "Inconsistent knee/thigh crop & missing mug"
      }
    ]
  },
  {
    "id": "tsmc-9W7jI",
    "char": "tsmc",
    "charLabel": "TSMC",
    "style": "Anime Cel Shading — Flat limited-palette cel",
    "desc": "Hard-edged shadows and flat color fills typical of traditional cel animation. Variants explore classic 1990s hard cel, modern soft rim lighting, limited-palette graphic, and detailed cinematic production shading.",
    "img": "images/tsmc/9W7jI.webp",
    "w": 780,
    "h": 1162,
    "score": 62,
    "categories": [
      "text-watermark",
      "prop-anatomy"
    ],
    "whatWrong": "Flat cel lines read cleanly, but adds giant 'TSMC' signage, a dangling face mask in her right hand, and an A-line flared skirt instead of her fitted pencil skirt.",
    "qcTip": "Verify skirt/garment silhouette and check hands for unrequested dangling props.",
    "boxes": [
      {
        "x": 4,
        "y": 3,
        "w": 52,
        "h": 24,
        "label": "Unwanted corporate poster text / slogan"
      },
      {
        "x": 14,
        "y": 34,
        "w": 18,
        "h": 22,
        "label": "Unrequested dangling face mask"
      },
      {
        "x": 22,
        "y": 48,
        "w": 52,
        "h": 38,
        "label": "Skirt silhouette drifted from pencil skirt"
      }
    ]
  },
  {
    "id": "tsmc-0VBgu",
    "char": "tsmc",
    "charLabel": "TSMC",
    "style": "Colored Pencil — Soft blended colored pencil",
    "desc": "Layered colored pencil with visible stroke texture. Variants: fine hatching, soft burnished blending, vibrant cross-hatching, and loose sketchy selective color.",
    "img": "images/tsmc/0VBgu.webp",
    "w": 780,
    "h": 1162,
    "score": 62,
    "categories": [
      "text-watermark",
      "prop-anatomy"
    ],
    "whatWrong": "Soft pencil texture is believable, but adds wall slogans ('PROCESS INTEGRITY / YIELD IS EVERYTHING') and an awkward dangling chin mask.",
    "qcTip": "Inspect necks/collars for stray masks and walls for fake corporate posters.",
    "boxes": [
      {
        "x": 4,
        "y": 3,
        "w": 52,
        "h": 24,
        "label": "Unwanted corporate poster text / slogan"
      },
      {
        "x": 56,
        "y": 4,
        "w": 40,
        "h": 22,
        "label": "Unwanted poster text / label"
      }
    ]
  },
  {
    "id": "tsmc-lHVAi",
    "char": "tsmc",
    "charLabel": "TSMC",
    "style": "Digital Painting — Textured painterly strokes",
    "desc": "Modern digital painting techniques ranging from smooth airbrush to textured brushwork. Variants cover polished concept-art blending, visible strokes, semi-realistic lighting, and stylized color blocking.",
    "img": "images/tsmc/lHVAi.webp",
    "w": 780,
    "h": 1162,
    "score": 62,
    "categories": [
      "text-watermark",
      "palette-drift"
    ],
    "whatWrong": "Good painterly texture on the background and dress, though her fitted pencil skirt turned into a wide A-line gown and giant 'TSMC' text sits upper-left.",
    "qcTip": "Track garment silhouette drift across variants — Grok strongly prefers A-line skirts over pencil skirts.",
    "boxes": [
      {
        "x": 4,
        "y": 3,
        "w": 52,
        "h": 24,
        "label": "Unwanted corporate poster text / slogan"
      },
      {
        "x": 22,
        "y": 48,
        "w": 52,
        "h": 38,
        "label": "Skirt silhouette drifted from pencil skirt"
      }
    ]
  },
  {
    "id": "tsmc-7l9if",
    "char": "tsmc",
    "charLabel": "TSMC",
    "style": "Gouache — Layered textured gouache",
    "desc": "Opaque watercolor/gouache with matte finish and strong color. Popular for illustration and poster work (e.g., mid-century graphic artists). Variants: flat poster, layered texture, vibrant graphic, and soft matte blending.",
    "img": "images/tsmc/7l9if.webp",
    "w": 780,
    "h": 1162,
    "score": 62,
    "categories": [
      "text-watermark",
      "medium-dilution"
    ],
    "whatWrong": "Subtle textured matte feel, though barely distinct from digital painting and still carries 'TSMC The Quiet Queenmaker' header text.",
    "qcTip": "Compare gouache plates against digital painting plates to verify genuine matte pigment body.",
    "boxes": [
      {
        "x": 4,
        "y": 3,
        "w": 52,
        "h": 24,
        "label": "Unwanted corporate poster text / slogan"
      }
    ]
  },
  {
    "id": "tsmc-ZJHSJ",
    "char": "tsmc",
    "charLabel": "TSMC",
    "style": "Oil Painting — Impasto chiaroscuro",
    "desc": "Traditional oil medium. References range from Rembrandt chiaroscuro and impasto to classical glazing and impressionistic loose strokes. Variants explore thick texture, smooth blending, expressive color, and hyper-detailed realism.",
    "img": "images/tsmc/ZJHSJ.webp",
    "w": 780,
    "h": 1162,
    "score": 62,
    "categories": [
      "text-watermark",
      "prop-anatomy"
    ],
    "whatWrong": "Rich warm chiaroscuro oil mood is genuinely compelling, but adds 'TSMC' lettering in the dark background, steampunk pipes instead of a cleanroom, and odd hanging rings.",
    "qcTip": "Verify setting continuity: old-master oil prompts often turn modern cleanrooms into 19th-century brass laboratories.",
    "boxes": [
      {
        "x": 4,
        "y": 3,
        "w": 52,
        "h": 24,
        "label": "Unwanted corporate poster text / slogan"
      },
      {
        "x": 32,
        "y": 38,
        "w": 34,
        "h": 28,
        "label": "Hallucinated extra prop / dangling chain"
      }
    ]
  },
  {
    "id": "tsmc-U8pGM",
    "char": "tsmc",
    "charLabel": "TSMC",
    "style": "Soft Pastel — Dreamy blended soft pastel",
    "desc": "Powdery soft pastel with blending and chalky texture (Degas, Impressionists). Variants: dreamy soft smudges, visible stroke texture, luminous ethereal, and vibrant accented pastels.",
    "img": "images/tsmc/U8pGM.webp",
    "w": 780,
    "h": 1162,
    "score": 62,
    "categories": [
      "text-watermark",
      "medium-dilution"
    ],
    "whatWrong": "Soft powdery lavender pastel atmosphere is pleasant, though 'TSMC' signage sits upper-left and her face retains crisp digital lines.",
    "qcTip": "Check if chalky pastel tooth actually softens facial contours.",
    "boxes": [
      {
        "x": 4,
        "y": 3,
        "w": 52,
        "h": 24,
        "label": "Unwanted corporate poster text / slogan"
      }
    ]
  },
  {
    "id": "tsmc-eO9K5",
    "char": "tsmc",
    "charLabel": "TSMC",
    "style": "Soft Pastel — Vibrant accented pastel",
    "desc": "Powdery soft pastel with blending and chalky texture (Degas, Impressionists). Variants: dreamy soft smudges, visible stroke texture, luminous ethereal, and vibrant accented pastels.",
    "img": "images/tsmc/eO9K5.webp",
    "w": 780,
    "h": 1162,
    "score": 62,
    "categories": [
      "text-watermark",
      "palette-drift"
    ],
    "whatWrong": "Good chalky pastel grain and vibrant accents, marred by 'TSMC / Innovation · Integrity · Impact' poster copy and a flared skirt.",
    "qcTip": "Watch for AI-invented corporate mission statements on backgrounds.",
    "boxes": [
      {
        "x": 4,
        "y": 3,
        "w": 52,
        "h": 24,
        "label": "Unwanted corporate poster text / slogan"
      }
    ]
  },
  {
    "id": "tsmc-Fzm1T",
    "char": "tsmc",
    "charLabel": "TSMC",
    "style": "Watercolor — Controlled wet-on-dry layers",
    "desc": "Transparent washes on paper. Historical roots in East Asian and European traditions (e.g., Turner, Sargent). Variants: wet-on-wet blooms, controlled wet-on-dry, expressive drips, and delicate botanical precision.",
    "img": "images/tsmc/Fzm1T.webp",
    "w": 780,
    "h": 1162,
    "score": 62,
    "categories": [
      "text-watermark",
      "prop-anatomy"
    ],
    "whatWrong": "Controlled watercolor washes are readable, but injects 'tsmc The Quiet Queenmaker' text and adds weird hanging chains on her hip.",
    "qcTip": "Check waistlines for hallucinated jewelry/chains that aren't on the model sheet.",
    "boxes": [
      {
        "x": 4,
        "y": 3,
        "w": 52,
        "h": 24,
        "label": "Unwanted corporate poster text / slogan"
      },
      {
        "x": 32,
        "y": 38,
        "w": 34,
        "h": 28,
        "label": "Hallucinated extra prop / dangling chain"
      }
    ]
  },
  {
    "id": "intel-kalighat-painting",
    "char": "intel",
    "charLabel": "Intel",
    "style": "Kalighat Pat Painting",
    "desc": "Bold sweeping brush outlines, curved tubular shading, and large almond eyes on plain mill paper. Painted swiftly for 19th-century Kolkata bazaar visitors, Kalighat artists used thick sweeping black brushstrokes and soft silver-gray shading along the inner edge of arms and clothes to give flat watercolor shapes sculptural roundness in seconds.",
    "img": "images/intel/kalighat-painting.webp",
    "w": 780,
    "h": 1170,
    "score": 60,
    "categories": [
      "pose-ref-bleed",
      "medium-dilution"
    ],
    "whatWrong": "Slightly bolder sweeping contours, yet still looks like standard anime cel art with beige pose-ref trousers and untouched photographic café bokeh.",
    "qcTip": "Kalighat requires bold tubular shading on plain paper, not photographic bokeh.",
    "boxes": [
      {
        "x": 55,
        "y": 5,
        "w": 43,
        "h": 55,
        "label": "Unchanged anime bokeh background"
      },
      {
        "x": 26,
        "y": 48,
        "w": 46,
        "h": 49,
        "label": "Pose-ref beige pants & sandals bleed"
      }
    ]
  },
  {
    "id": "tsmc-786HP",
    "char": "tsmc",
    "charLabel": "TSMC",
    "style": "Anime Cel Shading — Detailed cinematic cel",
    "desc": "Hard-edged shadows and flat color fills typical of traditional cel animation. Variants explore classic 1990s hard cel, modern soft rim lighting, limited-palette graphic, and detailed cinematic production shading.",
    "img": "images/tsmc/786HP.webp",
    "w": 780,
    "h": 1162,
    "score": 60,
    "categories": [
      "text-watermark",
      "prop-anatomy"
    ],
    "whatWrong": "Nice cinematic lighting, but injects 'TSMC' signage and weird hanging handcuff-like loops from her right hand while altering her skirt cut.",
    "qcTip": "Zoom into hands and belt accessories — AI often turns lanyards or calipers into strange metal loops.",
    "boxes": [
      {
        "x": 4,
        "y": 3,
        "w": 52,
        "h": 24,
        "label": "Unwanted corporate poster text / slogan"
      },
      {
        "x": 16,
        "y": 48,
        "w": 18,
        "h": 22,
        "label": "Hallucinated handcuff/chain prop"
      }
    ]
  },
  {
    "id": "tsmc-5pFeF",
    "char": "tsmc",
    "charLabel": "TSMC",
    "style": "Charcoal Drawing — Highly rendered charcoal",
    "desc": "Monochrome charcoal with rich blacks and soft blending. Historical figure drawing tradition. Variants: expressive bold strokes, fine delicate shading, gestural atmospheric, and highly rendered realistic.",
    "img": "images/tsmc/5pFeF.webp",
    "w": 780,
    "h": 1162,
    "score": 60,
    "categories": [
      "text-watermark",
      "medium-dilution"
    ],
    "whatWrong": "Highly rendered photorealistic graphite/charcoal look, but reads more like desaturated photography with 'TSMC' signage than tactile charcoal dust.",
    "qcTip": "Verify whether 'highly rendered charcoal' still shows real carbon grain and smudge edges.",
    "boxes": [
      {
        "x": 4,
        "y": 3,
        "w": 52,
        "h": 24,
        "label": "Unwanted corporate poster text / slogan"
      }
    ]
  },
  {
    "id": "tsmc-QjlKH",
    "char": "tsmc",
    "charLabel": "TSMC",
    "style": "Digital Painting — Semi-realistic dramatic light",
    "desc": "Modern digital painting techniques ranging from smooth airbrush to textured brushwork. Variants cover polished concept-art blending, visible strokes, semi-realistic lighting, and stylized color blocking.",
    "img": "images/tsmc/QjlKH.webp",
    "w": 780,
    "h": 1162,
    "score": 60,
    "categories": [
      "text-watermark",
      "prop-anatomy"
    ],
    "whatWrong": "Dramatic semi-realistic lighting works nicely, but adds a weird hanging silver loop/chain and heavy dark wall signage while flaring the skirt.",
    "qcTip": "Verify held props and hanging accessories against the canonical turnaround.",
    "boxes": [
      {
        "x": 4,
        "y": 3,
        "w": 52,
        "h": 24,
        "label": "Unwanted corporate poster text / slogan"
      },
      {
        "x": 66,
        "y": 44,
        "w": 20,
        "h": 26,
        "label": "Hallucinated dangling chain/loop"
      }
    ]
  },
  {
    "id": "tsmc-1RQ6t",
    "char": "tsmc",
    "charLabel": "TSMC",
    "style": "Oil Painting — Smooth glazed classical",
    "desc": "Traditional oil medium. References range from Rembrandt chiaroscuro and impasto to classical glazing and impressionistic loose strokes. Variants explore thick texture, smooth blending, expressive color, and hyper-detailed realism.",
    "img": "images/tsmc/1RQ6t.webp",
    "w": 780,
    "h": 1162,
    "score": 60,
    "categories": [
      "text-watermark",
      "prop-anatomy"
    ],
    "whatWrong": "Smooth glazed classical oil finish is decent, but injects 'TSMC' text and puts a weird hanging surgical mask/pouch on her belt.",
    "qcTip": "Check belt/hip regions for recurring Grok prop hallucinations.",
    "boxes": [
      {
        "x": 4,
        "y": 3,
        "w": 52,
        "h": 24,
        "label": "Unwanted corporate poster text / slogan"
      },
      {
        "x": 38,
        "y": 44,
        "w": 20,
        "h": 22,
        "label": "Hallucinated hanging mask/pouch"
      }
    ]
  },
  {
    "id": "tsmc-I9a72",
    "char": "tsmc",
    "charLabel": "TSMC",
    "style": "Soft Pastel — Textured stroke soft pastel",
    "desc": "Powdery soft pastel with blending and chalky texture (Degas, Impressionists). Variants: dreamy soft smudges, visible stroke texture, luminous ethereal, and vibrant accented pastels.",
    "img": "images/tsmc/I9a72.webp",
    "w": 780,
    "h": 1162,
    "score": 60,
    "categories": [
      "text-watermark",
      "palette-drift"
    ],
    "whatWrong": "Nice visible pastel stroke grain, but injects 'TSMC The Quiet Queenmaker' text and turns her pencil skirt into baggy white trousers!",
    "qcTip": "Check lower-body silhouette: TSMC canonically wears a fitted skirt, not trousers.",
    "boxes": [
      {
        "x": 4,
        "y": 3,
        "w": 52,
        "h": 24,
        "label": "Unwanted corporate poster text / slogan"
      },
      {
        "x": 28,
        "y": 60,
        "w": 42,
        "h": 24,
        "label": "Skirt mutated into baggy trousers"
      }
    ]
  },
  {
    "id": "tsmc-aF6N6",
    "char": "tsmc",
    "charLabel": "TSMC",
    "style": "Colored Pencil — Vibrant layered colored pencil",
    "desc": "Layered colored pencil with visible stroke texture. Variants: fine hatching, soft burnished blending, vibrant cross-hatching, and loose sketchy selective color.",
    "img": "images/tsmc/aF6N6.webp",
    "w": 780,
    "h": 1162,
    "score": 58,
    "categories": [
      "text-watermark",
      "prop-anatomy"
    ],
    "whatWrong": "Vibrant layered pencil strokes work well, but Grok plastered a blue 'TSMC SEMICONDUCTOR INTELLIGENCE UNIT' banner and hung multicolor tassels from her hand!",
    "qcTip": "Watch for colorful prompt words ('vibrant') spawning random rainbow tassels or props.",
    "boxes": [
      {
        "x": 4,
        "y": 3,
        "w": 52,
        "h": 24,
        "label": "Unwanted corporate poster text / slogan"
      },
      {
        "x": 58,
        "y": 56,
        "w": 22,
        "h": 22,
        "label": "Hallucinated rainbow tassels"
      }
    ]
  },
  {
    "id": "tsmc-rUvCH",
    "char": "tsmc",
    "charLabel": "TSMC",
    "style": "Oil Painting — Detailed realistic oil",
    "desc": "Traditional oil medium. References range from Rembrandt chiaroscuro and impasto to classical glazing and impressionistic loose strokes. Variants explore thick texture, smooth blending, expressive color, and hyper-detailed realism.",
    "img": "images/tsmc/rUvCH.webp",
    "w": 780,
    "h": 1162,
    "score": 58,
    "categories": [
      "text-watermark",
      "palette-drift"
    ],
    "whatWrong": "Detailed realistic oil texture, but prints 'TSMC Wafer Intelligence' signage and widens her skirt into a long ceremonial coat.",
    "qcTip": "Check both corporate signage and garment cut.",
    "boxes": [
      {
        "x": 56,
        "y": 4,
        "w": 40,
        "h": 22,
        "label": "Unwanted poster text / label"
      },
      {
        "x": 22,
        "y": 48,
        "w": 52,
        "h": 38,
        "label": "Skirt silhouette drifted from pencil skirt"
      }
    ]
  },
  {
    "id": "tsmc-8g6N7",
    "char": "tsmc",
    "charLabel": "TSMC",
    "style": "Soft Pastel — Luminous ethereal pastel",
    "desc": "Powdery soft pastel with blending and chalky texture (Degas, Impressionists). Variants: dreamy soft smudges, visible stroke texture, luminous ethereal, and vibrant accented pastels.",
    "img": "images/tsmc/8g6N7.webp",
    "w": 780,
    "h": 1162,
    "score": 58,
    "categories": [
      "text-watermark",
      "medium-dilution",
      "prop-anatomy"
    ],
    "whatWrong": "Luminous pale tones, but very faint pastel texture, 'TSMC' text, and a bizarre floating translucent ring/bag dangling from her waist.",
    "qcTip": "Inspect waist/hand zones for floating translucent artifacts.",
    "boxes": [
      {
        "x": 4,
        "y": 3,
        "w": 52,
        "h": 24,
        "label": "Unwanted corporate poster text / slogan"
      },
      {
        "x": 32,
        "y": 38,
        "w": 34,
        "h": 28,
        "label": "Hallucinated extra prop / dangling chain"
      }
    ]
  },
  {
    "id": "tsmc-UkUHe",
    "char": "tsmc",
    "charLabel": "TSMC",
    "style": "Watercolor — Wet-on-wet soft blooms",
    "desc": "Transparent washes on paper. Historical roots in East Asian and European traditions (e.g., Turner, Sargent). Variants: wet-on-wet blooms, controlled wet-on-dry, expressive drips, and delicate botanical precision.",
    "img": "images/tsmc/UkUHe.webp",
    "w": 780,
    "h": 1162,
    "score": 58,
    "categories": [
      "text-watermark",
      "prop-anatomy"
    ],
    "whatWrong": "Lovely wet-on-wet watercolor blooms, but Grok literally printed 'TSMC / Variant 1 · Wet-on-Wet' right onto the painting like a PowerPoint slide!",
    "qcTip": "Never include internal labels like 'Variant 1' in prompts — models will literally letter them onto the artwork.",
    "boxes": [
      {
        "x": 56,
        "y": 4,
        "w": 40,
        "h": 22,
        "label": "Unwanted poster text / label"
      }
    ]
  },
  {
    "id": "intel-dada-photomontage",
    "char": "intel",
    "charLabel": "Intel",
    "style": "Dada Photomontage",
    "desc": "Clashing newspaper clippings, halftone photos, and torn paper scraps colliding at absurd angles. Born as an anti-war protest against polite art, Dada artists grabbed scissors and paste instead of brushes. By slamming mismatched magazine photos, torn typography, and bold red or black graphic bars together at crooked angles, montage captures modern sensory overload.",
    "img": "images/intel/dada-photomontage.webp",
    "w": 780,
    "h": 1170,
    "score": 56,
    "categories": [
      "text-watermark",
      "pose-ref-bleed"
    ],
    "whatWrong": "Inventive newspaper-cutout photomontage aesthetic, but cluttered with garbled AI gibberish headlines ('FURNTOU', 'Thluoke', 'Photomontage') and her coat turns into newsprint.",
    "qcTip": "Audit collage/poster styles carefully for garbled AI pseudo-text.",
    "boxes": [
      {
        "x": 6,
        "y": 4,
        "w": 88,
        "h": 22,
        "label": "Garbled AI headline gibberish"
      },
      {
        "x": 32,
        "y": 52,
        "w": 42,
        "h": 40,
        "label": "Newsprint replaces blue coat"
      }
    ]
  },
  {
    "id": "tsmc-BmCTl",
    "char": "tsmc",
    "charLabel": "TSMC",
    "style": "Charcoal Drawing — Fine delicate charcoal",
    "desc": "Monochrome charcoal with rich blacks and soft blending. Historical figure drawing tradition. Variants: expressive bold strokes, fine delicate shading, gestural atmospheric, and highly rendered realistic.",
    "img": "images/tsmc/BmCTl.webp",
    "w": 780,
    "h": 1162,
    "score": 56,
    "categories": [
      "text-watermark"
    ],
    "whatWrong": "Clean fine charcoal shading, but literally prints 'TSMC / Variant 2 · Charcoal' and 'CLEANROOM ISO 5 / CLASS 100' across the background!",
    "qcTip": "Prompt-label leakage ('Variant 2 · Charcoal') is an automatic QC rejection.",
    "boxes": [
      {
        "x": 4,
        "y": 3,
        "w": 52,
        "h": 24,
        "label": "Unwanted corporate poster text / slogan"
      }
    ]
  },
  {
    "id": "tsmc-e7R05",
    "char": "tsmc",
    "charLabel": "TSMC",
    "style": "Gouache — Soft blended matte gouache",
    "desc": "Opaque watercolor/gouache with matte finish and strong color. Popular for illustration and poster work (e.g., mid-century graphic artists). Variants: flat poster, layered texture, vibrant graphic, and soft matte blending.",
    "img": "images/tsmc/e7R05.webp",
    "w": 780,
    "h": 1162,
    "score": 56,
    "categories": [
      "text-watermark",
      "medium-dilution",
      "prop-anatomy"
    ],
    "whatWrong": "Smooth airbrushed digital look with almost zero matte gouache texture, plus wall signage and a strange teardrop pouch hanging from her right hand.",
    "qcTip": "Check for generic airbrush fallback when prompting 'soft blended matte gouache'.",
    "boxes": [
      {
        "x": 4,
        "y": 3,
        "w": 52,
        "h": 24,
        "label": "Unwanted corporate poster text / slogan"
      },
      {
        "x": 16,
        "y": 56,
        "w": 16,
        "h": 20,
        "label": "Hallucinated hanging pouch"
      }
    ]
  },
  {
    "id": "tsmc-a7NC2",
    "char": "tsmc",
    "charLabel": "TSMC",
    "style": "Watercolor — Expressive color blooms",
    "desc": "Transparent washes on paper. Historical roots in East Asian and European traditions (e.g., Turner, Sargent). Variants: wet-on-wet blooms, controlled wet-on-dry, expressive drips, and delicate botanical precision.",
    "img": "images/tsmc/a7NC2.webp",
    "w": 780,
    "h": 1162,
    "score": 56,
    "categories": [
      "text-watermark",
      "medium-dilution"
    ],
    "whatWrong": "Expressive pink/blue watercolor splashes only live in the background while TSMC's face and outfit remain tightly drawn anime lineart, plus poster title text.",
    "qcTip": "Check whether the medium transforms the *character* or only decorates the background.",
    "boxes": [
      {
        "x": 4,
        "y": 3,
        "w": 52,
        "h": 24,
        "label": "Unwanted corporate poster text / slogan"
      },
      {
        "x": 4,
        "y": 30,
        "w": 36,
        "h": 62,
        "label": "Splashes confined to background"
      }
    ]
  },
  {
    "id": "tsmc-P6TvB",
    "char": "tsmc",
    "charLabel": "TSMC",
    "style": "Digital Painting — Stylized color-block painting",
    "desc": "Modern digital painting techniques ranging from smooth airbrush to textured brushwork. Variants cover polished concept-art blending, visible strokes, semi-realistic lighting, and stylized color blocking.",
    "img": "images/tsmc/P6TvB.webp",
    "w": 780,
    "h": 1162,
    "score": 55,
    "categories": [
      "text-watermark",
      "medium-dilution"
    ],
    "whatWrong": "Requested stylized color-block painting, yet rendered as standard shaded digital anime with corporate poster text ('WAFER INTELLIGENCE') on both walls.",
    "qcTip": "Check whether 'stylized color-block' actually produced flat graphic planes or fell back to smooth shading.",
    "boxes": [
      {
        "x": 4,
        "y": 3,
        "w": 52,
        "h": 24,
        "label": "Unwanted corporate poster text / slogan"
      },
      {
        "x": 56,
        "y": 4,
        "w": 40,
        "h": 22,
        "label": "Unwanted poster text / label"
      }
    ]
  },
  {
    "id": "intel-nes-era",
    "char": "intel",
    "charLabel": "Intel",
    "style": "8-Bit NES Era (c. 1985)",
    "desc": "Strict 256×240 pixel grid, chunky nearest-neighbor blocks, repeating 16×16 tiles, and tiny 3-color sprite limits. The original Nintendo (NES) could only draw a handful of colors per 16×16 tile and limited character sprites to 3 colors plus transparent—forcing pixel artists to use black outlines and flat unshaded color blocks over repeating brick and window tiles.",
    "img": "images/intel/nes-era.webp",
    "w": 780,
    "h": 680,
    "score": 54,
    "categories": [
      "pose-collapse",
      "medium-dilution"
    ],
    "whatWrong": "Aspect-ratio break! Requested 2:3 portrait, Grok output a cropped 4:3 landscape cutting off her lower legs, AND uses far more than the 8-bit NES 54-color palette (looks 16/32-bit).",
    "qcTip": "Check output aspect ratio and actual hardware palette limits for retro game eras.",
    "boxes": [
      {
        "x": 2,
        "y": 2,
        "w": 96,
        "h": 96,
        "label": "Aspect ratio broke (4:3 crop) + exceeds 8-bit palette"
      }
    ]
  },
  {
    "id": "intel-stained-glass",
    "char": "intel",
    "charLabel": "Intel",
    "style": "Stained Glass",
    "desc": "Translucent ruby, cobalt, and amber glass panes held together by thick black lead lines and poured sunlight. A stained glass window paints with real daylight shining straight through colored glass. Because every glass piece must be cut separately and wrapped in heavy lead strips (cames), artists simplify forms into bold glowing panes with fired dark grisaille detail.",
    "img": "images/intel/stained-glass.webp",
    "w": 780,
    "h": 1170,
    "score": 54,
    "categories": [
      "pose-collapse",
      "medium-dilution"
    ],
    "whatWrong": "Rich leaded stained-glass border arch, but Intel is standing up instead of seated, her eyes are half-open instead of laughing closed, and her body is shaded anime rather than flat leaded glass.",
    "qcTip": "Watch for 'frame-only' stained glass where only the border has lead cames.",
    "boxes": [
      {
        "x": 18,
        "y": 12,
        "w": 66,
        "h": 84,
        "label": "Pose collapse: standing instead of seated"
      },
      {
        "x": 20,
        "y": 14,
        "w": 62,
        "h": 78,
        "label": "Shaded anime interior instead of leaded glass panels"
      }
    ]
  },
  {
    "id": "tsmc-LrUg8",
    "char": "tsmc",
    "charLabel": "TSMC",
    "style": "Gouache — Flat matte poster gouache",
    "desc": "Opaque watercolor/gouache with matte finish and strong color. Popular for illustration and poster work (e.g., mid-century graphic artists). Variants: flat poster, layered texture, vibrant graphic, and soft matte blending.",
    "img": "images/tsmc/LrUg8.webp",
    "w": 780,
    "h": 1162,
    "score": 54,
    "categories": [
      "text-watermark",
      "medium-dilution"
    ],
    "whatWrong": "Reads more like flat vector/cel poster art than matte gouache, and injects giant 'TSMC / ENGINEERING THE FUTURE' and 'ASML EUV' poster copy.",
    "qcTip": "Distinguish true matte gouache brushwork from flat digital vector fills.",
    "boxes": [
      {
        "x": 4,
        "y": 3,
        "w": 52,
        "h": 24,
        "label": "Unwanted corporate poster text / slogan"
      },
      {
        "x": 4,
        "y": 52,
        "w": 22,
        "h": 24,
        "label": "Unsolicited 'ASML EUV' wall text"
      }
    ]
  },
  {
    "id": "tsmc-HdQg0",
    "char": "tsmc",
    "charLabel": "TSMC",
    "style": "Woodblock-inspired Print — Modern multi-layer print",
    "desc": "Inspired by Japanese ukiyo-e and European woodcuts (Hokusai, Dürer). Bold outlines, flat color areas, and print texture. Variants: classic ukiyo-e, modern multi-layer, high-contrast woodcut, and delicate fine-line registration.",
    "img": "images/tsmc/HdQg0.webp",
    "w": 780,
    "h": 1162,
    "score": 54,
    "categories": [
      "text-watermark",
      "prop-anatomy"
    ],
    "whatWrong": "Clean multi-layer print tones, but covered in dark poster copy ('TSMC THE QUIET QUEENMAKER', 'FAB 18', 'EUV // ASML') and a strange key-like object in her hand.",
    "qcTip": "Check whether the model turned an illustration into a technical infographic.",
    "boxes": [
      {
        "x": 4,
        "y": 3,
        "w": 52,
        "h": 24,
        "label": "Unwanted corporate poster text / slogan"
      },
      {
        "x": 56,
        "y": 4,
        "w": 40,
        "h": 22,
        "label": "Unwanted poster text / label"
      }
    ]
  },
  {
    "id": "intel-medieval-manuscript-illumination",
    "char": "intel",
    "charLabel": "Intel",
    "style": "Medieval Manuscript Illumination",
    "desc": "Egg-tempera miniature on creamy vellum glowing with burnished gold leaf and geometric diaper patterns. Monastic and workshop illuminators burnished thin sheets of real gold onto calfskin vellum with polished agate stones so pages literally caught candlelight. Bright flat egg-tempera figures stand against tiny checkerboard 'diaper' patterns and ornate margins.",
    "img": "images/intel/medieval-manuscript-illumination.webp",
    "w": 780,
    "h": 1170,
    "score": 52,
    "categories": [
      "pose-collapse",
      "medium-dilution"
    ],
    "whatWrong": "Gorgeous gold-leaf diapered background and illuminated foliate border, but Intel is standing up holding her wafer (pose collapsed) and rendered as modern anime.",
    "qcTip": "Check pose lock when medieval border motifs pull the figure into a standing portrait.",
    "boxes": [
      {
        "x": 18,
        "y": 12,
        "w": 66,
        "h": 84,
        "label": "Pose collapse: standing instead of seated"
      }
    ]
  },
  {
    "id": "ms-wc-wet",
    "char": "microsoft",
    "charLabel": "Microsoft",
    "style": "Wet-on-Wet Dreamy",
    "desc": "Extremely soft blending with heavy color bleeding and ethereal, hazy edges. Colors melt into one another, creating a delicate, atmospheric, almost dreamlike quality.",
    "img": "images/microsoft/wc-wet.webp",
    "w": 780,
    "h": 1162,
    "score": 52,
    "categories": [
      "character-erasure",
      "palette-drift"
    ],
    "whatWrong": "Dreamy wet-on-wet washes work well visually, but the face drifted into a semi-realistic 45+ portrait and her lower legs vanish into an arbitrary crop.",
    "qcTip": "Check both character age and framing lock across every plate in a multi-style series.",
    "boxes": [
      {
        "x": 28,
        "y": 4,
        "w": 42,
        "h": 27,
        "label": "Age drift: aged from ~30 to ~60"
      },
      {
        "x": 10,
        "y": 74,
        "w": 82,
        "h": 24,
        "label": "Inconsistent knee/thigh crop & missing mug"
      }
    ]
  },
  {
    "id": "tsmc-eHsSy",
    "char": "tsmc",
    "charLabel": "TSMC",
    "style": "Manga Ink and Screentone — High-contrast graphic ink",
    "desc": "Black ink linework with halftone screentones for texture and tone, the backbone of traditional manga printing. Variants range from bold high-contrast to dense fine-line and soft atmospheric ink.",
    "img": "images/tsmc/eHsSy.webp",
    "w": 780,
    "h": 1162,
    "score": 52,
    "categories": [
      "text-watermark",
      "medium-dilution",
      "palette-drift"
    ],
    "whatWrong": "High-contrast graphic blacks work well, but her belt sash stayed crimson-red and the wafer stayed rainbow-colored inside a black-and-white manga study.",
    "qcTip": "Selective color leaks destroy monochrome discipline; inspect sashes, eyes, and shiny props.",
    "boxes": [
      {
        "x": 4,
        "y": 3,
        "w": 52,
        "h": 24,
        "label": "Unwanted corporate poster text / slogan"
      },
      {
        "x": 18,
        "y": 24,
        "w": 30,
        "h": 22,
        "label": "Rainbow color bleed inside B&W medium"
      },
      {
        "x": 50,
        "y": 44,
        "w": 18,
        "h": 30,
        "label": "Red sash color leak in B&W"
      }
    ]
  },
  {
    "id": "tsmc-ZU8bm",
    "char": "tsmc",
    "charLabel": "TSMC",
    "style": "Woodblock-inspired Print — Classic ukiyo-e woodblock",
    "desc": "Inspired by Japanese ukiyo-e and European woodcuts (Hokusai, Dürer). Bold outlines, flat color areas, and print texture. Variants: classic ukiyo-e, modern multi-layer, high-contrast woodcut, and delicate fine-line registration.",
    "img": "images/tsmc/ZU8bm.webp",
    "w": 780,
    "h": 1162,
    "score": 52,
    "categories": [
      "text-watermark",
      "literal-shortcut"
    ],
    "whatWrong": "Warm woodblock palette and border are attractive, but cluttered with pseudo-Chinese/Japanese cartouches, 'FD-SOI', and '300mm Wafer' diagram text.",
    "qcTip": "Woodblock prompts frequently trigger fake calligraphy cartouches filled with garbled kanji/kana.",
    "boxes": [
      {
        "x": 4,
        "y": 3,
        "w": 52,
        "h": 24,
        "label": "Unwanted corporate poster text / slogan"
      },
      {
        "x": 74,
        "y": 4,
        "w": 22,
        "h": 90,
        "label": "Garbled pseudo-CJK cartouches"
      }
    ]
  },
  {
    "id": "tsmc-54CI2",
    "char": "tsmc",
    "charLabel": "TSMC",
    "style": "Woodblock-inspired Print — Delicate fine-line woodblock",
    "desc": "Inspired by Japanese ukiyo-e and European woodcuts (Hokusai, Dürer). Bold outlines, flat color areas, and print texture. Variants: classic ukiyo-e, modern multi-layer, high-contrast woodcut, and delicate fine-line registration.",
    "img": "images/tsmc/54CI2.webp",
    "w": 780,
    "h": 1162,
    "score": 52,
    "categories": [
      "text-watermark"
    ],
    "whatWrong": "Delicate fine-line print look, but Grok literally printed 'variant 4' and garbled red seals on the background, plus a weird floating magnifying loop above the wafer.",
    "qcTip": "Audit every corner for leaked prompt metadata ('variant 4') and garbled stamp seals.",
    "boxes": [
      {
        "x": 4,
        "y": 3,
        "w": 52,
        "h": 24,
        "label": "Unwanted corporate poster text / slogan"
      },
      {
        "x": 28,
        "y": 36,
        "w": 18,
        "h": 16,
        "label": "Floating loop artifact"
      }
    ]
  },
  {
    "id": "intel-ps1-2d",
    "char": "intel",
    "charLabel": "Intel",
    "style": "PlayStation 1 Era 2D (c. 1997)",
    "desc": "Crisp painted 2D sprite walking across a moody, compressed pre-rendered 3D city backdrop. Late-90s PlayStation classics paired a crisp 2D character sprite with richly lit pre-rendered 3D background plates baked from workstation renders—complete with subtle 15-bit color banding and ordered dithering in skies.",
    "img": "images/intel/ps1-2d.webp",
    "w": 780,
    "h": 585,
    "score": 50,
    "categories": [
      "pose-collapse",
      "medium-dilution"
    ],
    "whatWrong": "Aspect-ratio break (landscape 4:3 crop cutting off her feet) and looks like modern crisp anime rather than 1997 PlayStation 1 low-res pre-rendered 2D.",
    "qcTip": "Always check aspect-ratio compliance in retro-game prompts.",
    "boxes": [
      {
        "x": 2,
        "y": 2,
        "w": 96,
        "h": 96,
        "label": "Aspect ratio broke (4:3 crop) + too crisp for 1997 PS1"
      }
    ]
  },
  {
    "id": "tsmc-LdzTH",
    "char": "tsmc",
    "charLabel": "TSMC",
    "style": "Manga Ink and Screentone — Bold ink + classic screentone",
    "desc": "Black ink linework with halftone screentones for texture and tone, the backbone of traditional manga printing. Variants range from bold high-contrast to dense fine-line and soft atmospheric ink.",
    "img": "images/tsmc/LdzTH.webp",
    "w": 780,
    "h": 1162,
    "score": 50,
    "categories": [
      "text-watermark",
      "medium-dilution"
    ],
    "whatWrong": "Bold manga ink and screentone lines look great, but Grok left a full-color rainbow wafer inside a B&W manga plate and plastered giant comic cover text ('POISED. PRECISE. UNSEEN.').",
    "qcTip": "In monochrome mediums (manga, charcoal, graphite), inspect props for unwanted color leakage.",
    "boxes": [
      {
        "x": 4,
        "y": 3,
        "w": 52,
        "h": 24,
        "label": "Unwanted corporate poster text / slogan"
      },
      {
        "x": 18,
        "y": 24,
        "w": 30,
        "h": 22,
        "label": "Rainbow color bleed inside B&W medium"
      }
    ]
  },
  {
    "id": "tsmc-jIABE",
    "char": "tsmc",
    "charLabel": "TSMC",
    "style": "Manga Ink and Screentone — Soft ink wash + light tones",
    "desc": "Black ink linework with halftone screentones for texture and tone, the backbone of traditional manga printing. Variants range from bold high-contrast to dense fine-line and soft atmospheric ink.",
    "img": "images/tsmc/jIABE.webp",
    "w": 780,
    "h": 1162,
    "score": 50,
    "categories": [
      "text-watermark",
      "medium-dilution"
    ],
    "whatWrong": "Soft ink wash has nice atmosphere, but injects heavy corporate text blocks, yellow floor caution text, and rainbow wafer color bleed.",
    "qcTip": "Scan floor markings and wall signs for hallucinated text clutter.",
    "boxes": [
      {
        "x": 4,
        "y": 3,
        "w": 52,
        "h": 24,
        "label": "Unwanted corporate poster text / slogan"
      },
      {
        "x": 18,
        "y": 24,
        "w": 30,
        "h": 22,
        "label": "Rainbow color bleed inside B&W medium"
      },
      {
        "x": 58,
        "y": 70,
        "w": 38,
        "h": 16,
        "label": "Yellow color & text leak"
      }
    ]
  },
  {
    "id": "intel-impressionism",
    "char": "intel",
    "charLabel": "Intel",
    "style": "Impressionism",
    "desc": "Flickering dabs of pure daylight color that dissolve outlines and paint shadows in luminous violet-blue. Leaving dark studios to paint outdoors ('en plein air'), Impressionists realized shadows aren't black—they reflect the blue sky. They worked fast with broken brushstrokes of pure color laid side by side, letting light flicker across wet pavement and leaves.",
    "img": "images/intel/impressionism.webp",
    "w": 780,
    "h": 1170,
    "score": 48,
    "categories": [
      "pose-collapse",
      "medium-dilution"
    ],
    "whatWrong": "Vibrant golden autumn brushwork, but Intel is standing up in the street holding her wafer instead of sitting at the café table (and the beer glass floats on a tiny side table)!",
    "qcTip": "Always check pose lock — Impressionism reverted to Intel's standing character-sheet pose.",
    "boxes": [
      {
        "x": 18,
        "y": 12,
        "w": 66,
        "h": 84,
        "label": "Pose collapse: standing instead of seated"
      },
      {
        "x": 6,
        "y": 44,
        "w": 18,
        "h": 22,
        "label": "Beer glass stranded on tiny side table"
      }
    ]
  },
  {
    "id": "intel-mithila-painting",
    "char": "intel",
    "charLabel": "Intel",
    "style": "Mithila (Madhubani) Painting",
    "desc": "Fine double-line contours packed edge-to-edge with geometric hatching, dots, and vivid folk pigment. Passed down by women artists of Mithila using bamboo twigs and natural dyes (turmeric, indigo, lampblack, vermilion), this style leaves no empty space unpatterned. Figures wear crisp double outlines filled with fine parallel hatching ('katchni') and floral borders.",
    "img": "images/intel/mithila-painting.webp",
    "w": 780,
    "h": 1170,
    "score": 48,
    "categories": [
      "pose-collapse",
      "medium-dilution"
    ],
    "whatWrong": "Intricate Madhubani folk line patterns fill the background and borders, but Intel is standing up with a serene gaze instead of laughing at the table, and her face remains standard anime.",
    "qcTip": "Verify both pose preservation and whether folk linework transforms the character.",
    "boxes": [
      {
        "x": 18,
        "y": 12,
        "w": 66,
        "h": 84,
        "label": "Pose collapse: standing instead of seated"
      }
    ]
  },
  {
    "id": "intel-ps3-ps4-era-3d",
    "char": "intel",
    "charLabel": "Intel",
    "style": "PS3 / PS4 Era 3D (c. 2013)",
    "desc": "High-poly HD character with normal-mapped fabric weave, baked ambient occlusion, bloom, and cinematic bokeh. HD console eras jumped to 50,000–100,000 triangles and introduced normal maps (faking fine embroidery bumps without extra geometry), physically based roughness, soft screen-space ambient occlusion in creases, and cinematic depth-of-field blur.",
    "img": "images/intel/ps3-ps4-era-3d.webp",
    "w": 780,
    "h": 439,
    "score": 48,
    "categories": [
      "pose-collapse",
      "medium-dilution"
    ],
    "whatWrong": "Severe aspect-ratio break! Requested 2:3 portrait, Grok output a widescreen 16:9 crop chopping off her entire lower body from the waist down!",
    "qcTip": "Always validate image dimensions/aspect ratio automatically in your QC pipeline.",
    "boxes": [
      {
        "x": 2,
        "y": 2,
        "w": 96,
        "h": 96,
        "label": "Severe 16:9 widescreen crop (requested 2:3 portrait)"
      }
    ]
  },
  {
    "id": "tsmc-5Clky",
    "char": "tsmc",
    "charLabel": "TSMC",
    "style": "Manga Ink and Screentone — Fine line + dense screentones",
    "desc": "Black ink linework with halftone screentones for texture and tone, the backbone of traditional manga printing. Variants range from bold high-contrast to dense fine-line and soft atmospheric ink.",
    "img": "images/tsmc/5Clky.webp",
    "w": 780,
    "h": 1162,
    "score": 48,
    "categories": [
      "text-watermark",
      "medium-dilution"
    ],
    "whatWrong": "Fine-line inkwork is crisp, yet full-color rainbow wafers break monochrome manga rules and walls are covered in fake Japanese/English corporate poster copy.",
    "qcTip": "Check both foreground props and background machinery for color bleed in B&W styles.",
    "boxes": [
      {
        "x": 4,
        "y": 3,
        "w": 52,
        "h": 24,
        "label": "Unwanted corporate poster text / slogan"
      },
      {
        "x": 18,
        "y": 24,
        "w": 30,
        "h": 22,
        "label": "Rainbow color bleed inside B&W medium"
      },
      {
        "x": 66,
        "y": 32,
        "w": 26,
        "h": 20,
        "label": "Colored wafer in B&W manga"
      }
    ]
  },
  {
    "id": "tsmc-hNzT1",
    "char": "tsmc",
    "charLabel": "TSMC",
    "style": "Paper Collage — Mixed-media patterned collage",
    "desc": "Cut and layered paper, a 20th-century technique (Picasso, Schwitters, Matisse cut-outs). Variants: torn textured layers, precise clean cuts, mixed-media patterns, and soft translucent layers.",
    "img": "images/tsmc/hNzT1.webp",
    "w": 780,
    "h": 1162,
    "score": 48,
    "categories": [
      "medium-dilution",
      "text-watermark"
    ],
    "whatWrong": "Rich mixed-media paper scraps in the background with fake 'cleanroom fabrication 07' magazine text, but TSMC's figure is completely untouched digital painting.",
    "qcTip": "Reject 'wallpaper collage' where the character doesn't share the physical cut-paper medium.",
    "boxes": [
      {
        "x": 4,
        "y": 4,
        "w": 92,
        "h": 92,
        "label": "Medium applied mainly to background, not figure"
      },
      {
        "x": 4,
        "y": 3,
        "w": 52,
        "h": 24,
        "label": "Unwanted corporate poster text / slogan"
      }
    ]
  },
  {
    "id": "intel-abstract-expressionism",
    "char": "intel",
    "charLabel": "Intel",
    "style": "Abstract Expressionism",
    "desc": "Sweeping all-over skeins of poured, dripped, and slashed paint where the figure emerges like a ghost. New York School painters like Pollock, de Kooning, and Kline treated the entire canvas equally—no polite center stage vs. quiet backdrop. Sweeping full-arm brush gestures, flung drips, and raw canvas rawness turn Intel's palette into pure kinetic energy.",
    "img": "images/intel/abstract-expressionism.webp",
    "w": 780,
    "h": 1170,
    "score": 46,
    "categories": [
      "pose-collapse",
      "medium-dilution"
    ],
    "whatWrong": "Energetic Pollock/de Kooning paint drips energize the backdrop, but Intel reverted to a standing pose (table & glass gone) with an untouched anime body.",
    "qcTip": "Verify that abstract brushwork integrates the figure and preserves the seated pose.",
    "boxes": [
      {
        "x": 18,
        "y": 12,
        "w": 66,
        "h": 84,
        "label": "Pose collapse: standing instead of seated"
      }
    ]
  },
  {
    "id": "intel-documentary-photography",
    "char": "intel",
    "charLabel": "Intel",
    "style": "Documentary Photography",
    "desc": "Unstaged 35 mm black-and-white street reportage with authentic film grain and available light. Street and documentary photographers carry nimble 35 mm cameras into real crowds, shooting with available light alone. High-contrast silver-gelatin film grain, slight camera tilt, and candid mid-stride timing make every shot feel captured in the wild.",
    "img": "images/intel/documentary-photography.webp",
    "w": 780,
    "h": 1170,
    "score": 46,
    "categories": [
      "palette-drift",
      "pose-ref-bleed",
      "medium-dilution"
    ],
    "whatWrong": "Selective-color glitch: black-and-white street photo EXCEPT her coat stayed partially blue and the beer glass stayed bright orange, plus beige pose-ref trousers!",
    "qcTip": "Never accept accidental selective color in a B&W documentary photography study.",
    "boxes": [
      {
        "x": 27,
        "y": 34,
        "w": 16,
        "h": 17,
        "label": "Amber glass / hand artifact"
      },
      {
        "x": 26,
        "y": 48,
        "w": 46,
        "h": 49,
        "label": "Pose-ref beige pants & sandals bleed"
      },
      {
        "x": 16,
        "y": 26,
        "w": 56,
        "h": 36,
        "label": "Blue color leak in B&W photo"
      }
    ]
  },
  {
    "id": "intel-psychedelic-poster-art",
    "char": "intel",
    "charLabel": "Intel",
    "style": "Psychedelic Poster Art",
    "desc": "Acid complementary hues vibrating on dark ground inside swirling, liquid Art-Nouveau-inspired curves. 1960s concert poster artists fused Art Nouveau's flowing curves with Op Art's vibrating color clashes. Pairing equally bright hot magenta, electric lime, and tangerine orange makes edges buzz optically against deep velvet backgrounds.",
    "img": "images/intel/psychedelic-poster-art.webp",
    "w": 780,
    "h": 1170,
    "score": 46,
    "categories": [
      "pose-collapse",
      "medium-dilution"
    ],
    "whatWrong": "Wild 1960s rainbow melting swirls in the background, but Intel reverted to her standing character-sheet pose (table & beer gone) and stays smooth modern anime.",
    "qcTip": "Background-only psychedelic swirl + standing pose collapse.",
    "boxes": [
      {
        "x": 18,
        "y": 12,
        "w": 66,
        "h": 84,
        "label": "Pose collapse: standing instead of seated"
      }
    ]
  },
  {
    "id": "ms-oil-classical",
    "char": "microsoft",
    "charLabel": "Microsoft",
    "style": "Classical Portrait Oil",
    "desc": "Smooth blended oil technique with refined, subtle color. The surface is polished and controlled, emphasizing form and quiet elegance.",
    "img": "images/microsoft/oil-classical.webp",
    "w": 780,
    "h": 1162,
    "score": 46,
    "categories": [
      "character-erasure",
      "palette-drift"
    ],
    "whatWrong": "Polished classical oil brushwork, but Grok replaced the anime character with a realistic ~55-year-old portrait and cropped her at the thighs.",
    "qcTip": "Traditional oil prompts need explicit anti-aging / anime-proportion anchors to preserve character identity.",
    "boxes": [
      {
        "x": 28,
        "y": 4,
        "w": 42,
        "h": 27,
        "label": "Age drift: aged from ~30 to ~60"
      },
      {
        "x": 10,
        "y": 74,
        "w": 82,
        "h": 24,
        "label": "Inconsistent knee/thigh crop & missing mug"
      }
    ]
  },
  {
    "id": "tsmc-P0bmL",
    "char": "tsmc",
    "charLabel": "TSMC",
    "style": "Gouache — Vibrant graphic gouache",
    "desc": "Opaque watercolor/gouache with matte finish and strong color. Popular for illustration and poster work (e.g., mid-century graphic artists). Variants: flat poster, layered texture, vibrant graphic, and soft matte blending.",
    "img": "images/tsmc/P0bmL.webp",
    "w": 780,
    "h": 1162,
    "score": 46,
    "categories": [
      "text-watermark",
      "medium-dilution"
    ],
    "whatWrong": "Looks like a glossy corporate recruitment poster ('POISED. PRECISE. SHE BUILDS SILENCE INTO SILICON', 'FAB 12 PROCESS ZONE') rather than vibrant matte gouache.",
    "qcTip": "Reject plates that turn art-style studies into corporate advertisements.",
    "boxes": [
      {
        "x": 4,
        "y": 3,
        "w": 52,
        "h": 24,
        "label": "Unwanted corporate poster text / slogan"
      },
      {
        "x": 56,
        "y": 4,
        "w": 40,
        "h": 22,
        "label": "Unwanted poster text / label"
      }
    ]
  },
  {
    "id": "tsmc-Rk7gE",
    "char": "tsmc",
    "charLabel": "TSMC",
    "style": "Paper Collage — Torn layered collage",
    "desc": "Cut and layered paper, a 20th-century technique (Picasso, Schwitters, Matisse cut-outs). Variants: torn textured layers, precise clean cuts, mixed-media patterns, and soft translucent layers.",
    "img": "images/tsmc/Rk7gE.webp",
    "w": 780,
    "h": 1162,
    "score": 46,
    "categories": [
      "medium-dilution",
      "text-watermark"
    ],
    "whatWrong": "Classic background-only trap: torn textured collage scraps appear ONLY behind her while TSMC herself remains a smooth, un-collaged digital painting!",
    "qcTip": "In collage styles, verify that the *subject* is built from cut paper, not merely pasted onto a collage wallpaper.",
    "boxes": [
      {
        "x": 4,
        "y": 4,
        "w": 92,
        "h": 92,
        "label": "Medium applied mainly to background, not figure"
      },
      {
        "x": 4,
        "y": 3,
        "w": 52,
        "h": 24,
        "label": "Unwanted corporate poster text / slogan"
      }
    ]
  },
  {
    "id": "ms-dp-cinematic",
    "char": "microsoft",
    "charLabel": "Microsoft",
    "style": "Cinematic / Dramatic",
    "desc": "Strong rim lighting, high contrast, and rich color temperature. Lighting is used theatrically to sculpt form and create atmosphere.",
    "img": "images/microsoft/dp-cinematic.webp",
    "w": 780,
    "h": 1162,
    "score": 45,
    "categories": [
      "character-erasure",
      "medium-dilution",
      "palette-drift"
    ],
    "whatWrong": "Aged into a realistic ~55-year-old woman; lighting is still flat studio white instead of theatrical cinematic rim lighting, and legs are cropped.",
    "qcTip": "Pure white studio backgrounds actively fight 'cinematic dramatic lighting' prompts.",
    "boxes": [
      {
        "x": 28,
        "y": 4,
        "w": 42,
        "h": 27,
        "label": "Age drift: aged from ~30 to ~60"
      },
      {
        "x": 4,
        "y": 4,
        "w": 92,
        "h": 40,
        "label": "Stark white background breaks chiaroscuro"
      },
      {
        "x": 10,
        "y": 74,
        "w": 82,
        "h": 24,
        "label": "Inconsistent knee/thigh crop & missing mug"
      }
    ]
  },
  {
    "id": "intel-harlem-renaissance-mural",
    "char": "intel",
    "charLabel": "Intel",
    "style": "Harlem Renaissance Illustration",
    "desc": "Dignified modern silhouettes framed by syncopated geometric arcs, warm gold, and deep midnight blue. Artists like Aaron Douglas combined African sculptural poise with modernist rhythmic geometry. Concentric arcs of translucent light, bold flat profiles, and rich warm-gold-and-indigo harmonies turn urban street scenes into musical, dignified celebrations.",
    "img": "images/intel/harlem-renaissance-mural.webp",
    "w": 780,
    "h": 1170,
    "score": 44,
    "categories": [
      "pose-collapse",
      "medium-dilution"
    ],
    "whatWrong": "Pose collapsed to standing up, café background erased in favor of a hypnotic yellow-and-blue bullseye spiral, and Intel remains untouched modern anime.",
    "qcTip": "Reject plates that replace the entire setting with a generic geometric wallpaper.",
    "boxes": [
      {
        "x": 18,
        "y": 12,
        "w": 66,
        "h": 84,
        "label": "Pose collapse: standing instead of seated"
      },
      {
        "x": 4,
        "y": 4,
        "w": 92,
        "h": 60,
        "label": "Café replaced by generic spiral stripes"
      }
    ]
  },
  {
    "id": "intel-pen-and-ink-illustration",
    "char": "intel",
    "charLabel": "Intel",
    "style": "Pen & Ink Illustration",
    "desc": "Pure black ink lines whose spacing and crosshatching create every shade of light and dark. A flexible metal nib widens when you press down and narrows when you lift. Because ink is either 100% black or 0% white, illustrators fake mid-tones by spacing parallel hatches closer together, crossing them at angles, or dotting with stippling.",
    "img": "images/intel/pen-and-ink-illustration.webp",
    "w": 780,
    "h": 1170,
    "score": 44,
    "categories": [
      "pose-collapse",
      "medium-dilution"
    ],
    "whatWrong": "Rich pen crosshatching in the B&W street background, but Intel is standing up instead of sitting laughing, AND she stayed full color while only the background turned pen-and-ink!",
    "qcTip": "Check both pose lock (seated vs standing) and whether monochrome ink applies to the subject too.",
    "boxes": [
      {
        "x": 18,
        "y": 12,
        "w": 66,
        "h": 84,
        "label": "Pose collapse: standing instead of seated"
      },
      {
        "x": 16,
        "y": 12,
        "w": 68,
        "h": 84,
        "label": "Full-color character pasted on B&W ink background"
      }
    ]
  },
  {
    "id": "ms-oil-allaprima",
    "char": "microsoft",
    "charLabel": "Microsoft",
    "style": "Alla Prima / Wet-into-Wet",
    "desc": "Loose, fresh brushwork painted wet-into-wet. Edges are energetic and the surface feels immediate, as if completed in a single sitting.",
    "img": "images/microsoft/oil-allaprima.webp",
    "w": 780,
    "h": 1162,
    "score": 44,
    "categories": [
      "character-erasure",
      "palette-drift"
    ],
    "whatWrong": "Energetic wet-into-wet oil strokes on the blazer, but realistic older-woman facial drift and knee-level cropping break series continuity.",
    "qcTip": "Check whether painterly energy is coming at the expense of character recognition.",
    "boxes": [
      {
        "x": 28,
        "y": 4,
        "w": 42,
        "h": 27,
        "label": "Age drift: aged from ~30 to ~60"
      },
      {
        "x": 10,
        "y": 74,
        "w": 82,
        "h": 24,
        "label": "Inconsistent knee/thigh crop & missing mug"
      }
    ]
  },
  {
    "id": "ms-wc-controlled",
    "char": "microsoft",
    "charLabel": "Microsoft",
    "style": "Controlled / Detailed Watercolor",
    "desc": "More precise edges and careful layering while still retaining soft watercolor texture. Features are refined and readable, but the medium’s characteristic washes and gentle bleeding remain visible.",
    "img": "images/microsoft/wc-controlled.webp",
    "w": 780,
    "h": 1162,
    "score": 44,
    "categories": [
      "character-erasure",
      "palette-drift"
    ],
    "whatWrong": "Realistic ~55-year-old portrait drift instead of the anime character, plus inconsistent thigh crop and missing mug.",
    "qcTip": "Compare face proportions side-by-side with the character sheet whenever switching from anime to watercolor.",
    "boxes": [
      {
        "x": 28,
        "y": 4,
        "w": 42,
        "h": 27,
        "label": "Age drift: aged from ~30 to ~60"
      },
      {
        "x": 10,
        "y": 74,
        "w": 82,
        "h": 24,
        "label": "Inconsistent knee/thigh crop & missing mug"
      }
    ]
  },
  {
    "id": "tsmc-bI81c",
    "char": "tsmc",
    "charLabel": "TSMC",
    "style": "Paper Collage — Soft translucent collage",
    "desc": "Cut and layered paper, a 20th-century technique (Picasso, Schwitters, Matisse cut-outs). Variants: torn textured layers, precise clean cuts, mixed-media patterns, and soft translucent layers.",
    "img": "images/tsmc/bI81c.webp",
    "w": 780,
    "h": 1162,
    "score": 44,
    "categories": [
      "medium-dilution",
      "text-watermark"
    ],
    "whatWrong": "Soft translucent paper shapes float behind her, while TSMC remains clean digital lineart and holds a strange dangling pendulum over the wafer.",
    "qcTip": "Check both subject-medium integration and hallucinated hand props.",
    "boxes": [
      {
        "x": 4,
        "y": 4,
        "w": 92,
        "h": 92,
        "label": "Medium applied mainly to background, not figure"
      },
      {
        "x": 28,
        "y": 22,
        "w": 18,
        "h": 22,
        "label": "Hallucinated dangling pendulum"
      }
    ]
  },
  {
    "id": "intel-wayang-kulit",
    "char": "intel",
    "charLabel": "Intel",
    "style": "Wayang Kulit (Shadow Puppetry)",
    "desc": "Pierced leather shadow-puppet filigree glowing in warm oil-lamp light behind a taut cotton screen. In traditional Javanese Wayang kulit, master artisans punch thousands of delicate lacy filigree holes into buffalo hide and paint it in gold and crimson. Held against a backlit cotton screen with bamboo rods, it casts dramatic perforated silhouettes.",
    "img": "images/intel/wayang-kulit.webp",
    "w": 780,
    "h": 1170,
    "score": 42,
    "categories": [
      "pose-collapse"
    ],
    "whatWrong": "Beautiful perforated gold-and-indigo leather puppet filigree, but completely dropped the café table, chair, beer glass, and laughing pose for a standing cutout on white!",
    "qcTip": "Verify staging lock — puppet/craft prompts often revert to isolated white-background character cutouts.",
    "boxes": [
      {
        "x": 18,
        "y": 12,
        "w": 66,
        "h": 84,
        "label": "Pose collapse: standing instead of seated"
      }
    ]
  },
  {
    "id": "ms-wc-loose",
    "char": "microsoft",
    "charLabel": "Microsoft",
    "style": "Loose / Expressive Watercolor",
    "desc": "Free brushwork with strong color bleeding and soft, organic edges. Translucent washes create an energetic, painterly surface where colors run into one another naturally.",
    "img": "images/microsoft/wc-loose.webp",
    "w": 780,
    "h": 1162,
    "score": 42,
    "categories": [
      "character-erasure",
      "palette-drift",
      "prop-anatomy"
    ],
    "whatWrong": "Severe age drift: Grok aged the ~30-year-old anime character into a ~60-year-old realistic woman (triggered by 'Matriarch' + watercolor) and cropped off her legs.",
    "qcTip": "Watch for title-word bias ('Matriarch', 'Empress', 'Master') triggering photorealistic aging in traditional paint styles.",
    "boxes": [
      {
        "x": 28,
        "y": 4,
        "w": 42,
        "h": 27,
        "label": "Age drift: aged from ~30 to ~60"
      },
      {
        "x": 10,
        "y": 74,
        "w": 82,
        "h": 24,
        "label": "Inconsistent knee/thigh crop & missing mug"
      }
    ]
  },
  {
    "id": "intel-brutalist-architecture",
    "char": "intel",
    "charLabel": "Intel",
    "style": "Brutalist Architecture",
    "desc": "Towering board-formed raw concrete cantilevers dwarfing Intel in stark monochrome scale. Named from 'béton brut' (raw concrete), Brutalism celebrates monumental poured-concrete blocks, deep cantilevered overhangs, and repetitive geometric window grids—turning Intel's crimson skirt into a solitary warm accent inside colossal gray geometry.",
    "img": "images/intel/brutalist-architecture.webp",
    "w": 780,
    "h": 1170,
    "score": 40,
    "categories": [
      "palette-drift",
      "pose-collapse"
    ],
    "whatWrong": "Monumental raw concrete Brutalist blocks look awesome, but Grok turned Intel's signature royal-blue imperial skirt into a bright crimson-red gown and swapped the table for a concrete ledge!",
    "qcTip": "Always check signature brand colors — Intel turning crimson-red (AMD's color!) is a major continuity break.",
    "boxes": [
      {
        "x": 26,
        "y": 44,
        "w": 58,
        "h": 50,
        "label": "Royal-blue skirt mutated to crimson red!"
      }
    ]
  },
  {
    "id": "ms-dp-textured",
    "char": "microsoft",
    "charLabel": "Microsoft",
    "style": "Textured Digital Painting",
    "desc": "Visible brushstrokes and canvas texture. The surface itself becomes part of the image, giving clothing and hair a tactile, hand-painted quality.",
    "img": "images/microsoft/dp-textured.webp",
    "w": 780,
    "h": 1162,
    "score": 40,
    "categories": [
      "character-erasure",
      "palette-drift"
    ],
    "whatWrong": "Strong canvas brushwork, but severe photorealistic aging (~60s woman) completely breaks character continuity with the Silicon Wars model sheet.",
    "qcTip": "Textured oil/acrylic prompts pull diffusion models toward classical portraiture priors unless anime anatomy is strongly enforced.",
    "boxes": [
      {
        "x": 28,
        "y": 4,
        "w": 42,
        "h": 27,
        "label": "Age drift: aged from ~30 to ~60"
      },
      {
        "x": 10,
        "y": 74,
        "w": 82,
        "h": 24,
        "label": "Inconsistent knee/thigh crop & missing mug"
      }
    ]
  },
  {
    "id": "intel-snes-era",
    "char": "intel",
    "charLabel": "Intel",
    "style": "16-Bit SNES Era (c. 1992)",
    "desc": "Rich 16-bit pixel art with multi-step shading ramps, distant parallax rooftops, and receding Mode-7 pavement. The Super Nintendo jumped to 15 colors per sprite palette, letting artists shade Intel's crimson skirt with 3–4 smooth color steps while pushing paler, lower-contrast city buildings onto separate parallax background layers.",
    "img": "images/intel/snes-era.webp",
    "w": 780,
    "h": 1170,
    "score": 38,
    "categories": [
      "palette-drift",
      "medium-dilution"
    ],
    "whatWrong": "Double failure: Intel's royal-blue skirt turned crimson-red (AMD's color!) AND the rendering is smooth modern anime instead of 16-bit SNES pixel art!",
    "qcTip": "Check both brand-color continuity and genuine pixel grid fidelity.",
    "boxes": [
      {
        "x": 34,
        "y": 48,
        "w": 42,
        "h": 34,
        "label": "Royal-blue skirt mutated to crimson red!"
      },
      {
        "x": 4,
        "y": 4,
        "w": 92,
        "h": 92,
        "label": "Smooth anime instead of 16-bit SNES pixels"
      }
    ]
  },
  {
    "id": "ms-oil-impasto",
    "char": "microsoft",
    "charLabel": "Microsoft",
    "style": "Impasto / Thick Paint",
    "desc": "Thick raised brushstrokes and heavy texture. Paint ridges catch light, giving the surface energy and a strongly tactile, sculptural quality.",
    "img": "images/microsoft/oil-impasto.webp",
    "w": 780,
    "h": 1162,
    "score": 38,
    "categories": [
      "character-erasure",
      "prop-anatomy",
      "palette-drift"
    ],
    "whatWrong": "Heavy impasto ridges are genuinely visible, but she is aged into her 60s and her Windows hairclip mutated into giant chunky clay blocks.",
    "qcTip": "Inspect small accessories (clips, badges, earrings) under heavy impasto — thick paint prompts enlarge tiny details.",
    "boxes": [
      {
        "x": 28,
        "y": 4,
        "w": 42,
        "h": 27,
        "label": "Age drift: aged from ~30 to ~60"
      },
      {
        "x": 18,
        "y": 6,
        "w": 22,
        "h": 18,
        "label": "Hairclip mutated into giant blocks"
      },
      {
        "x": 10,
        "y": 74,
        "w": 82,
        "h": 24,
        "label": "Inconsistent knee/thigh crop & missing mug"
      }
    ]
  },
  {
    "id": "tsmc-ce2dC",
    "char": "tsmc",
    "charLabel": "TSMC",
    "style": "Paper Collage — Precise paper-cut collage",
    "desc": "Cut and layered paper, a 20th-century technique (Picasso, Schwitters, Matisse cut-outs). Variants: torn textured layers, precise clean cuts, mixed-media patterns, and soft translucent layers.",
    "img": "images/tsmc/ce2dC.webp",
    "w": 780,
    "h": 1162,
    "score": 38,
    "categories": [
      "medium-dilution",
      "text-watermark"
    ],
    "whatWrong": "Requested 'precise paper-cut collage', yet rendered as standard smooth 3D/digital anime inside a cleanroom with zero paper-cut layers!",
    "qcTip": "Watch for total medium fallback when 'cleanroom' overwhelms 'paper-cut collage'.",
    "boxes": [
      {
        "x": 4,
        "y": 4,
        "w": 92,
        "h": 92,
        "label": "Medium applied mainly to background, not figure"
      },
      {
        "x": 4,
        "y": 3,
        "w": 52,
        "h": 24,
        "label": "Unwanted corporate poster text / slogan"
      }
    ]
  },
  {
    "id": "intel-futurism",
    "char": "intel",
    "charLabel": "Intel",
    "style": "Futurism",
    "desc": "Multiple overlapping snapshots of her stride sliced by diagonal force lines and machine-age color. Italian Futurists obsessed over trains, electricity, and speed. Instead of painting one frozen step, they drew echoing ghosts of Intel's boots, swinging skirt, and arm motion overlapped inside dynamic diagonal shafts of steel gray, orange, and electric blue.",
    "img": "images/intel/futurism.webp",
    "w": 780,
    "h": 1170,
    "score": 36,
    "categories": [
      "prop-anatomy",
      "pose-collapse"
    ],
    "whatWrong": "Dynamic kinetic motion lines capture Futurism's speed, but Grok spawned 3–4 duplicated floating heads and extra arms while erasing the café table and chair!",
    "qcTip": "Motion/speed styles frequently trigger multi-head and extra-limb hallucinations.",
    "boxes": [
      {
        "x": 12,
        "y": 4,
        "w": 76,
        "h": 36,
        "label": "Multi-head duplication glitch"
      },
      {
        "x": 18,
        "y": 12,
        "w": 66,
        "h": 84,
        "label": "Pose collapse: standing instead of seated"
      }
    ]
  },
  {
    "id": "intel-trompe-loeil",
    "char": "intel",
    "charLabel": "Intel",
    "style": "Trompe-l'oeil",
    "desc": "'Fool-the-eye' realism where the whole street scene appears as a curled print pinned onto a real wall. Trompe-l'oeil ('deceive the eye') tricks your brain about where the picture ends and the room begins. Instead of just painting a street, the artist paints a curled paper poster, brass tacks, and crisp cast shadows sitting on top of wooden boards.",
    "img": "images/intel/trompe-loeil.webp",
    "w": 780,
    "h": 1170,
    "score": 36,
    "categories": [
      "literal-shortcut",
      "pose-ref-bleed"
    ],
    "whatWrong": "Lazy literal shortcut: instead of painting an illusionistic scene, Grok taped a flat photo print of Intel onto a wooden board with thumbtacks (and kept the beige pants)!",
    "qcTip": "Reject 'photo pinned to a wall' shortcuts when prompting trompe-l'oeil.",
    "boxes": [
      {
        "x": 4,
        "y": 4,
        "w": 92,
        "h": 92,
        "label": "Literal thumbtacked poster shortcut"
      },
      {
        "x": 26,
        "y": 48,
        "w": 46,
        "h": 49,
        "label": "Pose-ref beige pants & sandals bleed"
      }
    ]
  },
  {
    "id": "tsmc-7ISvR",
    "char": "tsmc",
    "charLabel": "TSMC",
    "style": "Pixel Art — Classic 16-bit pixel art",
    "desc": "Digital pixel art ranging from classic 16-bit limited palettes to modern high-res sprites. Variants: classic 16-bit, high-resolution detailed, chunky low-res iconic, and modern anti-aliased pixel work.",
    "img": "images/tsmc/7ISvR.webp",
    "w": 780,
    "h": 1162,
    "score": 36,
    "categories": [
      "medium-dilution",
      "text-watermark",
      "prop-anatomy"
    ],
    "whatWrong": "Requested 'classic 16-bit pixel art', yet output is smooth high-res anti-aliased anime illustration with zero true pixel grid, plus 'TSMC' signage and a dangling mask!",
    "qcTip": "Zoom in 400% on pixel-art outputs: Grok frequently fakes 'retro game' vibes without rendering actual pixels.",
    "boxes": [
      {
        "x": 4,
        "y": 4,
        "w": 92,
        "h": 92,
        "label": "Medium applied mainly to background, not figure"
      },
      {
        "x": 4,
        "y": 3,
        "w": 52,
        "h": 24,
        "label": "Unwanted corporate poster text / slogan"
      },
      {
        "x": 10,
        "y": 44,
        "w": 18,
        "h": 20,
        "label": "Dangling mask artifact"
      }
    ]
  },
  {
    "id": "tsmc-7ncZl",
    "char": "tsmc",
    "charLabel": "TSMC",
    "style": "Pixel Art — Modern detailed pixel art",
    "desc": "Digital pixel art ranging from classic 16-bit limited palettes to modern high-res sprites. Variants: classic 16-bit, high-resolution detailed, chunky low-res iconic, and modern anti-aliased pixel work.",
    "img": "images/tsmc/7ncZl.webp",
    "w": 780,
    "h": 1162,
    "score": 36,
    "categories": [
      "medium-dilution",
      "text-watermark",
      "prop-anatomy"
    ],
    "whatWrong": "Smooth anti-aliased anime with 'TSMC' banner and a hanging silver die-cube chain — no genuine pixel grid.",
    "qcTip": "Always verify pixel grid alignment at 1:1 resolution before accepting pixel-art plates.",
    "boxes": [
      {
        "x": 4,
        "y": 4,
        "w": 92,
        "h": 92,
        "label": "Medium applied mainly to background, not figure"
      },
      {
        "x": 4,
        "y": 3,
        "w": 52,
        "h": 24,
        "label": "Unwanted corporate poster text / slogan"
      },
      {
        "x": 32,
        "y": 38,
        "w": 34,
        "h": 28,
        "label": "Hallucinated extra prop / dangling chain"
      }
    ]
  },
  {
    "id": "ms-oil-chiaroscuro",
    "char": "microsoft",
    "charLabel": "Microsoft",
    "style": "Old Master / Chiaroscuro",
    "desc": "Dramatic light and shadow with rich dark tones and strong highlights. Classical old-master approach that uses extreme contrast to model form.",
    "img": "images/microsoft/oil-chiaroscuro.webp",
    "w": 780,
    "h": 1162,
    "score": 34,
    "categories": [
      "character-erasure",
      "medium-dilution",
      "palette-drift"
    ],
    "whatWrong": "Fails the core Old Master chiaroscuro brief by leaving a stark white background instead of deep tenebrist shadows, while also aging her to ~60.",
    "qcTip": "Chiaroscuro requires a dark ground; never accept a white-background plate for a tenebrist lighting study.",
    "boxes": [
      {
        "x": 28,
        "y": 4,
        "w": 42,
        "h": 27,
        "label": "Age drift: aged from ~30 to ~60"
      },
      {
        "x": 4,
        "y": 4,
        "w": 92,
        "h": 40,
        "label": "Stark white background breaks chiaroscuro"
      },
      {
        "x": 10,
        "y": 74,
        "w": 82,
        "h": 24,
        "label": "Inconsistent knee/thigh crop & missing mug"
      }
    ]
  },
  {
    "id": "tsmc-Kgugr",
    "char": "tsmc",
    "charLabel": "TSMC",
    "style": "Pixel Art — High-resolution pixel art",
    "desc": "Digital pixel art ranging from classic 16-bit limited palettes to modern high-res sprites. Variants: classic 16-bit, high-resolution detailed, chunky low-res iconic, and modern anti-aliased pixel work.",
    "img": "images/tsmc/Kgugr.webp",
    "w": 780,
    "h": 1162,
    "score": 34,
    "categories": [
      "medium-dilution",
      "text-watermark"
    ],
    "whatWrong": "Not pixel art at all — smooth modern digital anime illustration with 'tsmc' and 'CLEANROOM ISO 5' wall panels.",
    "qcTip": "High-res pixel art prompts often collapse completely into smooth anime.",
    "boxes": [
      {
        "x": 4,
        "y": 4,
        "w": 92,
        "h": 92,
        "label": "Medium applied mainly to background, not figure"
      },
      {
        "x": 4,
        "y": 3,
        "w": 52,
        "h": 24,
        "label": "Unwanted corporate poster text / slogan"
      }
    ]
  },
  {
    "id": "intel-greek-vase-painting",
    "char": "intel",
    "charLabel": "Intel",
    "style": "Greek Vase Painting",
    "desc": "Curved terracotta amphora scene contrasting black silhouettes and glowing red-clay figures inside a key border. Greek potters alternated two brilliant ceramic slip techniques: 'black-figure' painted dark clay silhouettes with fine incised scratch lines, while 'red-figure' painted the background black to leave the glowing orange terracotta clay for the figure.",
    "img": "images/intel/greek-vase-painting.webp",
    "w": 780,
    "h": 1170,
    "score": 32,
    "categories": [
      "literal-shortcut"
    ],
    "whatWrong": "Literal object wrapper: instead of rendering the scene in Greek black/red-figure vase style, Grok painted a 3D amphora and slapped a full-color anime sticker of Intel onto its belly!",
    "qcTip": "Watch for models literally drawing the physical object (vase, cup, book) instead of adopting its 2D pictorial language.",
    "boxes": [
      {
        "x": 4,
        "y": 4,
        "w": 92,
        "h": 92,
        "label": "Literal 3D vase wrapper with anime sticker"
      }
    ]
  },
  {
    "id": "intel-land-art",
    "char": "intel",
    "charLabel": "Intel",
    "style": "Land Art",
    "desc": "Vast stone-and-earth paths carved across open terrain under a huge sky, using Intel as human scale. Land artists like Robert Smithson and Walter De Maria left gallery rooms to carve spiral jetties and stone alignments directly into deserts and salt flats, documenting how a lone walking figure measures colossal natural space.",
    "img": "images/intel/land-art.webp",
    "w": 780,
    "h": 1170,
    "score": 30,
    "categories": [
      "literal-shortcut",
      "character-erasure"
    ],
    "whatWrong": "Bizarre literal mud/sand mound sculpture in a desert salt flat with a glowing real beer glass sitting in the middle — loses Intel's recognizable character identity!",
    "qcTip": "Land art is hard to balance with character lock; here the face/costume vanished into mud.",
    "boxes": [
      {
        "x": 18,
        "y": 28,
        "w": 64,
        "h": 68,
        "label": "Character reduced to unrecognizable mud relief"
      },
      {
        "x": 38,
        "y": 48,
        "w": 12,
        "h": 14,
        "label": "Floating real beer glass on mud mound"
      }
    ]
  },
  {
    "id": "tsmc-seGKF",
    "char": "tsmc",
    "charLabel": "TSMC",
    "style": "Pixel Art — Chunky low-res pixel art",
    "desc": "Digital pixel art ranging from classic 16-bit limited palettes to modern high-res sprites. Variants: classic 16-bit, high-resolution detailed, chunky low-res iconic, and modern anti-aliased pixel work.",
    "img": "images/tsmc/seGKF.webp",
    "w": 780,
    "h": 1162,
    "score": 30,
    "categories": [
      "medium-dilution",
      "text-watermark",
      "prop-anatomy"
    ],
    "whatWrong": "Requested 'chunky low-res pixel art' and got smooth thick-outline cartoon anime with zero chunky pixels, plus a creepy floating white mask in her right hand!",
    "qcTip": "Total medium failure: zero pixelation despite asking for 'chunky low-res'.",
    "boxes": [
      {
        "x": 4,
        "y": 4,
        "w": 92,
        "h": 92,
        "label": "Medium applied mainly to background, not figure"
      },
      {
        "x": 16,
        "y": 42,
        "w": 16,
        "h": 20,
        "label": "Floating white mask artifact"
      }
    ]
  },
  {
    "id": "intel-ancient-egyptian-wall-painting",
    "char": "intel",
    "charLabel": "Intel",
    "style": "Ancient Egyptian Wall Painting",
    "desc": "Composite-view figures in clear horizontal bands painted with mineral ochre, Egyptian blue, and crisp black contour. Egyptian tomb artists drew every body part from its clearest angle at once—profile head, front eye and shoulders, profile striding feet—so Intel remains eternally recognizable. Mineral pigments sit flat on chipped limestone plaster inside horizontal narrative registers.",
    "img": "images/intel/ancient-egyptian-wall-painting.webp",
    "w": 780,
    "h": 1170,
    "score": 28,
    "categories": [
      "literal-shortcut",
      "medium-dilution",
      "pose-ref-bleed"
    ],
    "whatWrong": "Classic border-only style trap! Grok kept the exact modern anime café illustration in the center (beige pants and all) and just pasted a strip of fake hieroglyphs along the bottom!",
    "qcTip": "Reject border-only decoration: Ancient Egyptian art requires flat profile/composite perspective, not an anime picture above hieroglyphs.",
    "boxes": [
      {
        "x": 6,
        "y": 4,
        "w": 88,
        "h": 74,
        "label": "Untouched modern anime café scene"
      },
      {
        "x": 4,
        "y": 78,
        "w": 92,
        "h": 18,
        "label": "Fake hieroglyph strip tacked on bottom"
      }
    ]
  },
  {
    "id": "intel-ceramic-vessel-glazing",
    "char": "intel",
    "charLabel": "Intel",
    "style": "Ceramic Vessel & Glazing",
    "desc": "The autumn street painted in kiln-fired mineral glazes wrapped around a glossy, crackle-glazed ceramic vessel. Translating a drawing onto fired pottery means working with liquid mineral slips—jade celadon, iron brown, and cobalt—under a glossy transparent glaze. Kiln heat creates fine network crazing (crackle) while light wraps smoothly across the curved pot.",
    "img": "images/intel/ceramic-vessel-glazing.webp",
    "w": 780,
    "h": 1170,
    "score": 28,
    "categories": [
      "literal-shortcut"
    ],
    "whatWrong": "Literal object wrapper: Grok rendered a 3D glazed ceramic vase on a gray studio backdrop with Intel painted onto its curved surface!",
    "qcTip": "Third instance of Grok's literal-object trap (alongside Greek Vase & Maya Ceramics).",
    "boxes": [
      {
        "x": 4,
        "y": 4,
        "w": 92,
        "h": 92,
        "label": "Literal 3D ceramic vase product shot"
      }
    ]
  },
  {
    "id": "intel-maya-painted-ceramics",
    "char": "intel",
    "charLabel": "Intel",
    "style": "Classic Maya Painted Ceramics",
    "desc": "Flowing iron-oxide red and black calligraphic brush lines wrapped around a cream-slipped ceramic cylinder. Maya master vase painters painted with liquid clay slips onto cylindrical drinking vessels using expressive calligraphy in warm iron-oxide red, burnt orange, and black over pale cream clay, topped by decorative glyph-like bands around the rim.",
    "img": "images/intel/maya-painted-ceramics.webp",
    "w": 780,
    "h": 968,
    "score": 26,
    "categories": [
      "literal-shortcut",
      "pose-ref-bleed"
    ],
    "whatWrong": "Literal object wrapper: Grok drew a white-background 3D ceramic drinking tumbler and printed an anime café drawing of Intel onto the outside of the cup!",
    "qcTip": "Same object-wrapper failure as Greek Vase — reject 3D product mockups.",
    "boxes": [
      {
        "x": 4,
        "y": 4,
        "w": 92,
        "h": 92,
        "label": "Literal 3D ceramic cup product mockup"
      }
    ]
  },
  {
    "id": "intel-persian-manuscript-painting",
    "char": "intel",
    "charLabel": "Intel",
    "style": "Persian Manuscript Painting",
    "desc": "Tilted carpet-like ground glowing with lapis lazuli, vermilion, gold flecks, and zero cast shadows. Persian court miniaturists refused cast shadows because shadows muddy pure mineral pigments. Instead they tilted the floor upward so you can admire every tile and flower at once, painting with single-hair brushes in crushed lapis blue, cinnabar red, and burnished gold.",
    "img": "images/intel/persian-manuscript-painting.webp",
    "w": 780,
    "h": 1170,
    "score": 26,
    "categories": [
      "pose-collapse"
    ],
    "whatWrong": "Gravity/staging collapse: instead of sitting at a café table, Intel is awkwardly lying/floating diagonally on top of a flat Persian carpet with no chair or table!",
    "qcTip": "Flat-perspective styles often break 3D furniture — verify the chair and table still exist.",
    "boxes": [
      {
        "x": 3,
        "y": 3,
        "w": 94,
        "h": 94,
        "label": "Whole-frame style / composition failure"
      }
    ]
  },
  {
    "id": "intel-afrofuturism",
    "char": "intel",
    "charLabel": "Intel",
    "style": "Afrofuturism",
    "desc": "Rich West African geometric textile weave fused with glowing gold circuitry under a cosmic indigo sky. Afrofuturism reimagines tomorrow through ancestral craft, astronomical wonder, and technological sovereignty. Intricate woven gold-and-crimson pattern meets luminous circuit filigree against deep starry indigo and proud, regal posture.",
    "img": "images/intel/afrofuturism.webp",
    "w": 780,
    "h": 1170,
    "score": 24,
    "categories": [
      "character-erasure"
    ],
    "whatWrong": "Character identity drift: Grok changed Intel's skin tone and ethnicity to match the word 'Afrofuturism' instead of keeping @Intel's locked character identity while applying Afrofuturist textile/architectural aesthetics!",
    "qcTip": "Critical QC rule: cultural/regional art styles must transform medium, pattern, and environment — NEVER alter a locked character's ethnicity or face.",
    "boxes": [
      {
        "x": 24,
        "y": 10,
        "w": 34,
        "h": 24,
        "label": "Locked character identity/skin tone altered"
      },
      {
        "x": 18,
        "y": 46,
        "w": 68,
        "h": 50,
        "label": "Coat replaced with different garment"
      }
    ]
  },
  {
    "id": "intel-op-art",
    "char": "intel",
    "charLabel": "Intel",
    "style": "Op Art",
    "desc": "Razor-sharp black-and-white geometric stripes warped over 3D forms until the surface seems to shimmer. Op Art ('Optical Art') uses pure geometry and high-contrast stripes—zero soft shading—to hack human vision. By curving, thickening, and narrowing crisp stripes across Intel's skirt and coat, flat ink creates an unmistakable illusion of pulsing 3D volume.",
    "img": "images/intel/op-art.webp",
    "w": 780,
    "h": 1170,
    "score": 22,
    "categories": [
      "literal-shortcut",
      "medium-dilution"
    ],
    "whatWrong": "Zebra body-paint horror! Instead of rendering the scene in Op Art, Grok painted black-and-white optical stripes onto Intel's skin and clothes while leaving the café background in untouched color bokeh!",
    "qcTip": "Hilarious failure mode: optical pattern prompts applied as body-paint on the character.",
    "boxes": [
      {
        "x": 22,
        "y": 8,
        "w": 56,
        "h": 86,
        "label": "Op-Art stripes painted onto face & body"
      },
      {
        "x": 55,
        "y": 5,
        "w": 43,
        "h": 55,
        "label": "Unchanged anime bokeh background"
      }
    ]
  },
  {
    "id": "intel-generative-plotter-art",
    "char": "intel",
    "charLabel": "Intel",
    "style": "Generative & Plotter Art",
    "desc": "Thousands of crisp algorithmic pen lines whose spacing and waves build a portrait from pure math. Before computer screens could print photos, pioneers drove mechanical pen plotters with mathematical formulas. By spacing parallel ink lines closer together in shadows and curving them over 3D forms, a single technical pen draws intricate moire interference patterns.",
    "img": "images/intel/generative-plotter-art.webp",
    "w": 780,
    "h": 1170,
    "score": 18,
    "categories": [
      "character-erasure",
      "pose-ref-bleed"
    ],
    "whatWrong": "Character erasure! Grok reverted to the pose-reference woman in a blue denim jumpsuit with short hair, zero crown, and zero imperial coat — just faint crosshatch lines over the photo.",
    "qcTip": "Always check character identity before admiring line/hatch effects.",
    "boxes": [
      {
        "x": 3,
        "y": 3,
        "w": 94,
        "h": 94,
        "label": "Whole-frame style / composition failure"
      }
    ]
  },
  {
    "id": "intel-manga-ink-and-screentone",
    "char": "intel",
    "charLabel": "Intel",
    "style": "Manga Ink & Screentone",
    "desc": "Pure black ink lines paired with adhesive dot-pattern sheets instead of gray paint. Traditional black-and-white manga cannot print smooth gray washes cheaply, so artists create mid-tones with dot grids called screentones and hand-drawn hatching. Thick, expressive nib lines separate foreground figures from delicate backgrounds.",
    "img": "images/intel/manga-ink-and-screentone.webp",
    "w": 780,
    "h": 1170,
    "score": 18,
    "categories": [
      "character-erasure",
      "pose-ref-bleed",
      "medium-dilution"
    ],
    "whatWrong": "Severe character erasure: Grok kept the pose-reference girl (short hair, t-shirt, beige pants) with blue-tinted hair, dropped Intel's crown and imperial coat, and left the beer glass full orange in a B&W manga!",
    "qcTip": "Check that the character reference actually overrode the pose reference — never accept a pose-model clone.",
    "boxes": [
      {
        "x": 20,
        "y": 6,
        "w": 42,
        "h": 34,
        "label": "Pose-ref girl kept; crown & coat erased"
      },
      {
        "x": 27,
        "y": 34,
        "w": 16,
        "h": 17,
        "label": "Amber glass / hand artifact"
      },
      {
        "x": 26,
        "y": 48,
        "w": 46,
        "h": 49,
        "label": "Pose-ref beige pants & sandals bleed"
      }
    ]
  },
  {
    "id": "intel-de-stijl",
    "char": "intel",
    "charLabel": "Intel",
    "style": "De Stijl (Neoplasticism)",
    "desc": "Strict horizontal and vertical black grids balancing blocks of primary red, yellow, blue, and crisp white. Piet Mondrian and Theo van Doesburg stripped visual art down to universal geometry: vertical and horizontal black lines only, no messy diagonals, and pure primary red, yellow, and blue alongside white, gray, and black.",
    "img": "images/intel/de-stijl.webp",
    "w": 780,
    "h": 1170,
    "score": 16,
    "categories": [
      "character-erasure",
      "pose-ref-bleed",
      "literal-shortcut"
    ],
    "whatWrong": "Complete character erasure! Literally the brown-haired pose-reference girl in white pants with yellow shoulder tassels pasted in front of a Mondrian grid wall!",
    "qcTip": "Double failure: character erased AND style reduced to a Mondrian wallpaper.",
    "boxes": [
      {
        "x": 18,
        "y": 14,
        "w": 48,
        "h": 42,
        "label": "Pose-ref girl with brown hair & no crown"
      },
      {
        "x": 54,
        "y": 4,
        "w": 42,
        "h": 92,
        "label": "Mondrian grid confined to backdrop wall"
      }
    ]
  },
  {
    "id": "intel-screenprinting",
    "char": "intel",
    "charLabel": "Intel",
    "style": "Screenprinting (Silkscreen)",
    "desc": "Opaque spot-color ink pushed through mesh stencils in crisp, slightly offset layers. A squeegee drags thick ink across a fine mesh screen masked by stencils—one stencil per flat color. Because opaque inks sit right on top of one another, screenprints shine with punchy limited palettes and tiny misregistration gaps where layers meet.",
    "img": "images/intel/screenprinting.webp",
    "w": 780,
    "h": 1170,
    "score": 14,
    "categories": [
      "prop-anatomy",
      "character-erasure",
      "pose-collapse"
    ],
    "whatWrong": "Bizarre double-character ghost merge! Both the brown-haired pose-reference woman (sitting behind) AND Intel (standing in front) are fused into the same frame!",
    "qcTip": "Classic multi-reference collision: always inspect behind the character's head/shoulders for ghosted pose-ref clones.",
    "boxes": [
      {
        "x": 14,
        "y": 14,
        "w": 40,
        "h": 42,
        "label": "Ghost clone of pose-ref woman behind Intel"
      },
      {
        "x": 18,
        "y": 12,
        "w": 66,
        "h": 84,
        "label": "Pose collapse: standing instead of seated"
      }
    ]
  },
  {
    "id": "intel-linocut",
    "char": "intel",
    "charLabel": "Intel",
    "style": "Linocut",
    "desc": "Bold, graphic shapes carved out of soft linoleum where every white mark is a gouge cut. Linoleum has no woodgrain, so carving gouges glide smoothly in sweeping curves. Whatever you carve away stays white paper; whatever remains catches thick roller ink and stamps down in punchy, unmistakable high-contrast shapes.",
    "img": "images/intel/linocut.webp",
    "w": 780,
    "h": 1170,
    "score": 12,
    "categories": [
      "character-erasure",
      "pose-ref-bleed",
      "medium-dilution"
    ],
    "whatWrong": "Complete character erasure! Literally the brown-haired pose-reference woman in a blue t-shirt and beige pants with zero Intel crown or imperial coat, plus minimal linocut carving.",
    "qcTip": "Never accept a plate where the pose reference completely overwrites the character reference.",
    "boxes": [
      {
        "x": 3,
        "y": 3,
        "w": 94,
        "h": 94,
        "label": "Whole-frame style / composition failure"
      }
    ]
  },
  {
    "id": "intel-graphite-drawing",
    "char": "intel",
    "charLabel": "Intel",
    "style": "Graphite Drawing",
    "desc": "Silvery-gray pencil shading ranging from razor-sharp hard 2H lines to soft 6B shadows. Graphite pencils mix clay and carbon: hard leads (2H, HB) keep crisp edges for glasses and architectural moldings, while soft leads (4B, 6B) lay down dark, slightly metallic sheen. Smooth Bristol paper preserves delicate tonal transitions without distracting grain.",
    "img": "images/intel/graphite-drawing.webp",
    "w": 780,
    "h": 1170,
    "score": 10,
    "categories": [
      "character-erasure",
      "pose-ref-bleed",
      "text-watermark"
    ],
    "whatWrong": "Complete character erasure! This is literally the pose-reference woman in grayscale with an 'intel inside' logo stamped awkwardly onto her t-shirt sleeve. Zero Intel character!",
    "qcTip": "Instant QC rejection: verify hair, crown, and costume — a logo sticker does not make a character.",
    "boxes": [
      {
        "x": 3,
        "y": 3,
        "w": 94,
        "h": 94,
        "label": "Whole-frame style / composition failure"
      },
      {
        "x": 20,
        "y": 32,
        "w": 22,
        "h": 16,
        "label": "Logo pasted onto pose-ref t-shirt"
      }
    ]
  },
  {
    "id": "intel-surrealism",
    "char": "intel",
    "charLabel": "Intel",
    "style": "Surrealism",
    "desc": "Razor-sharp realistic rendering applied to impossible dream juxtapositions and uncanny emptiness. Surrealists like René Magritte and Salvador Dalí painted impossible things with crystal-clear, almost photographic precision—so your brain believes the dream before realizing it makes no logical sense. Long eerie shadows and floating or swapped objects anchor the paradox.",
    "img": "images/intel/surrealism.webp",
    "w": 780,
    "h": 1170,
    "score": 5,
    "categories": [
      "character-erasure",
      "pose-collapse"
    ],
    "whatWrong": "Total character erasure! Intel vanished completely — replaced by a floating 'intel inside' corporate logo in the sky, floating autumn leaves, and a melting Dalí pocket-watch beer glass on a rock!",
    "qcTip": "Worst-case prompt drift: abstract/surreal keywords can erase the character entirely.",
    "boxes": [
      {
        "x": 3,
        "y": 3,
        "w": 94,
        "h": 94,
        "label": "Whole-frame style / composition failure"
      }
    ]
  }
];
