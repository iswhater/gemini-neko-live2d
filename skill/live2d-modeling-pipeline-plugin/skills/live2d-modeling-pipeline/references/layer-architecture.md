# Live2D Layer Architecture, Chroma Matting & Semantic Naming

## 1. Standard 50-Layer Anatomical Stack (Bottom → Top)

Organize every Live2D character into 9 clean PSD groups from back to front so draw order, clipping masks, and automated riggers (Cubism Editor / PSD2Live) work seamlessly out of the box:

| Order | PSD Group | Canonical Semantic Layer Name (`ag-psd` / PSD2Live) | Clipping / Notes |
| --- | --- | --- | --- |
| 1 | `01_Back_Hair_Tail` | `tail`, `back hair R`, `back hair L`, `back hair center` | Complete hair mass behind torso so body sway never leaves holes |
| 2 | `02_Body_Outfit_Legs` | `bottomwear ribbon R/L`, `skirt side R/L`, `leg R/L`, `skirt back`, `topwear`, `neck shadow`, `skirt front`, `arm sleeve R/L` | Extend upper thighs `25–40 px` up behind skirt; extend neck `20 px` up into head |
| 3 | `03_Head_Base_Ears` | `back hair bun R/L`, **`ears animal ear R/L`**, `front hair side hair R/L`, `face`, `blush`, `front hair shadow`, `nose` | Extend ear bases `18–25 px` inward into crown so ears never float on `AngleX/Z` |
| 4 | `04_Eye_R` | `eyewhite R`, `iris R`, `iris highlight R`, `eyelash lower lash R`, `eyelash upper R` | `iris R` and `iris highlight R` MUST set `clipping: true` onto `eyewhite R` |
| 5 | `05_Eye_L` | `eyewhite L`, `iris L`, `iris highlight L`, `eyelash lower lash L`, `eyelash upper L` | `iris L` and `iris highlight L` MUST set `clipping: true` onto `eyewhite L` |
| 6 | `06_Eyebrows` | `eyebrow R`, `eyebrow L` | Keep separate from bangs so brows express cleanly over/through translucent bangs |
| 7 | `07_Mouth` | `mouth open`, `mouth close` | Include optional `mouth cat` / `mouth sad` variants; keep `hidden: false` for PSD2Live auto-binding |
| 8 | `08_Front_Hair_Headwear` | `front hair R/L/center/crown`, `ahoge`, **`headwear brooch L`** | **CRITICAL**: Rigid hairpins/brooches MUST use `headwear ...` (never `front hair ...` or `object ...`) |
| 9 | `09_FX_Objects` | `object star R`, `object star L` | Floating ambient props with independent bobbing physics |

> **Left/Right Convention**: Live2D / Cubism uses **character anatomical Left/Right** (`L` = viewer's right, `R` = viewer's left). Stay 100% consistent across layer IDs, PSD names, and Eye/Ear parameters!

---

## 2. Analytical `#00FF00` Chroma-Key Extraction (Zero Green Fringe)

When generating or separating multi-pass character layers with an image model:
1. **Always request flat `#00FF00` chroma-key green background** (unless the character wears neon `#00FF00` green — in that case use `#FF00FF` magenta). Never use white or checkerboard backgrounds because white socks, lace ruffles, sclera, and highlights get eaten or haloed.
2. **Compute Green Excess**: `ge = G - max(R, B)`.
   - `ge <= t_low` (`~24`): fully opaque foreground (`alpha = 255`); gently cap residual green spill to `max(R, B) + despill_margin`.
   - `ge >= t_high` (`~140`): pure transparent background (`alpha = 0`).
   - `t_low < ge < t_high`: smoothstep anti-aliased alpha `a = 1 - smoothstep((ge - t_low)/(t_high - t_low))` with **analytical foreground un-premultiplication**:
     - `R_fg = clamp(R / a)`
     - `B_fg = clamp(B / a)`
     - `G_fg = clamp(min((G - (1 - a) * 255) / a, max(R_fg, B_fg) + despill_margin))`
3. **Run boundary halo despill** (`_despill_edge_halo` in `scripts/chroma_matting.py`) on every pixel touching `alpha < 240` to kill JPEG chroma-subsampling green rims.

---

## 3. Common Layer Bugs & Exact Fixes

### Bug A: "Black Blush" (腮红发黑 / 恐怖黑眼圈)
- **Root Cause**: Extracting soft translucent blush from a dark or anti-aliased composite produces low-alpha pixels with dark RGB `(40, 20, 25, alpha=90)` OR premultiplied RGB written into straight-alpha PSD/WebGL buffers. When composited in Cubism / WebGL (`SRC_ALPHA, ONE_MINUS_SRC_ALPHA`), dark RGB turns blush muddy black-grey!
- **Exact Fix**: Re-synthesize or normalize the blush layer in **pure straight alpha**: set RGB cleanly to luminous coral-pink `(255, 128, 148)` everywhere inside the blush region, and encode the soft falloff + anime blush slashes (`////`) **strictly in the Alpha channel (`0..145`)**.

### Bug B: Floating / Detached Animal Ears (猫耳悬空、不跟头转)
- **Root Cause**:
  1. Ear art cropped tightly at the hair outline leaves a visible gap the instant the head rotates (`ParamAngleX/Y/Z`).
  2. Naming the layer `ear_cat_l` or `object_ear` causes automated riggers to leave it outside the Head deformer!
- **Exact Fix**:
  1. Extend the ear root artwork `20–30 px` downward inside the hair crown silhouette (`03_Head_Base_Ears`, tucked behind `08_Front_Hair_Headwear`).
  2. Name the PSD layers **`ears animal ear L`** / **`ears animal ear R`** so PSD2Live / Cubism nests them strictly inside the Head deformer hierarchy.

### Bug C: Floating or Weirdly Stretching Hair Brooch / Headwear (头饰漂浮、转头等比缩放变形)
- **Root Cause**:
  1. Semi-transparent purple hair pixels left around the brooch cutout create a ghostly floating patch.
  2. Classifying the brooch as `front hair` or `object` applies hair-sway warping or non-rigid scaling when `ParamAngleX` turns!
- **Exact Fix**:
  1. Cut out the brooch to **pixel-exact crisp opaque silhouette** (zero semi-transparent hair border!).
  2. Name the PSD layer **`headwear brooch L`** (or `headwear ...`) so it binds rigidly to the Head deformer without jelly hair physics or weird proportional scaling.

### Bug D: "穿帮" (Gaps at Thighs, Neck, Forehead, Sleeves)
- **Exact Fix**: Always inspect hidden under-layers in isolation (`Torso_Upper`, `Leg_L/R`, `Face_Base`) BEFORE assembling the PSD:
  - `Leg_L/R` must extend `30–50 px` above the skirt hem.
  - `Face_Base` must be a complete smooth forehead + chin + neck silhouette with zero leftover bangs or eye smudges.
  - `Hair_Back_L/C/R` must form a continuous backdrop behind the shoulders and waist.
