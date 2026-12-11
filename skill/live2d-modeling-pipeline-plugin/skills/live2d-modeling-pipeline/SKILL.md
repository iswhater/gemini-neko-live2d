---
name: live2d-modeling-pipeline
description: >-
  End-to-end Live2D character modeling, multi-pass layer decomposition, Cubism-valid PSD
  authoring, automated .moc3/.cmo3/.physics3.json rigging (via PSD2Live), physics damping
  tuning, and WebGL2 + MediaPipe 52-Blendshape webcam face-tracking preview. Use whenever
  the user wants to turn a character illustration into an advanced layered Live2D model,
  export Cubism PSD / .moc3 / .cmo3 files, fix Live2D physics/clipping/layer bugs (black
  blush, floating ears/headwear, jelly physics, Cubism PSD signature errors), or build a
  live browser VTuber tracking studio.
---

# Live2D Advanced Modeling & Rigging Pipeline

A battle-tested, production workflow to take a 2D anime character illustration all the way to:
1. **45–55+ clean 2K RGBA parts** (zero green fringe, zero alpha halos, complete under-layer completion),
2. **100% Live2D Cubism Editor & PSD2Live valid layered PSD** (zero signature errors),
3. **Rigged Live2D Cubism 5.0 `.moc3` + `.cmo3` + `.model3.json` + `.physics3.json` + expressions/motions**, and
4. **Interactive WebGL2 + MediaPipe 52-Blendshape webcam tracking preview**.

Read only the reference files needed for your current stage:
- **Layer decomposition, chroma matting & semantic naming**: [references/layer-architecture.md](./references/layer-architecture.md)
- **Cubism PSD (`ag-psd`), `.moc3`/`.cmo3` export (`PSD2Live`) & anti-jelly physics**: [references/psd-moc3-physics.md](./references/psd-moc3-physics.md)
- **WebGL2 Studio, MediaPipe 52-Blendshape tracking & Visual QA checklist**: [references/webgl-mediapipe-qa.md](./references/webgl-mediapipe-qa.md)

Reusable helper scripts bundled with this skill:
- Analytical `#00FF00` chroma-key matting & edge despill: [scripts/chroma_matting.py](./scripts/chroma_matting.py)
- Post-rigging `physics3.json` ear/accessory damping tuner: [scripts/tune_cubism_physics.py](./scripts/tune_cubism_physics.py)

---

## End-to-End Execution Order

### Stage 1: Multi-Pass Character Layer Decomposition (2K RGBA)
1. **Plan 8–9 structured generation/extraction passes** on a **pure `#00FF00` chroma-key background** (never white or checkerboard — white ruffles, sclera, and stockings will merge with white backgrounds!):
   - Pass 1: Back hair (`L/C/R`) + Tail (fully completed behind torso)
   - Pass 2: Torso, neck, shoulders & completed legs/boots (behind skirt/hair)
   - Pass 3: Arms & wide sleeves (separated `L/R`)
   - Pass 4: Skirt base, ruffles, side panels & hanging ribbons
   - Pass 5: **Clean faceless head skin base** (`Face_Base`, ears/neck shadow) — zero bangs, zero eyes, zero mouth!
   - Pass 6: Open eyes (`Sclera`, `Iris`, `Highlight`, `LowerLash`, `UpperLash`, `Eyebrow` — `L/R` separated)
   - Pass 7: Expression pack (`Eye_Closed`, `Mouth_Closed_Smile`, `Mouth_Open_Inner`, `Mouth_Cat_Smile`, `Blush_Overlay`, `Nose`)
   - Pass 8: Front hair (`Bangs_L/C/R`, `Side_L/R`, `Crown_Cap`, `Ahoge`, `Buns_L/R`), animal ears (`Ear_L/R`), and **rigid headwear/brooches** (`Star_Ornament`, hairpins)
   - Pass 9 (optional): Floating FX / props
2. **Extract every layer with analytical foreground recovery** using [scripts/chroma_matting.py](./scripts/chroma_matting.py) (uses green excess `G - max(R, B)` + un-premultiplication + boundary halo despill — never naive binary threshold!).
3. **Strict cutout & alpha hygiene**:
   - **Blush layer**: NEVER store near-black RGB with low alpha (turns into terrifying **black blush** in Cubism/WebGL!). Always keep clean warm coral-pink RGB `(255, 130, 145)` across the entire bounding box and modulate ONLY the alpha channel (`0..145`).
   - **Rigid headwear / brooches**: Cut out **pixel-exact opaque RGBA** (zero semi-transparent hair halo baked around the ornament) so it sits cleanly on top of bangs without floating or halo bleed.
   - **Under-layer completion**: Extend neck, forehead under bangs, upper thighs under skirt, and ear roots cleanly inside the head contour by `15–30 px` so head turns (`ParamAngleX/Y/Z`) and body sway NEVER reveal gaps ("穿帮").
4. **Emit a single canonical `model_manifest.json`** storing `canvasWidth`, `canvasHeight`, `headPivot`, `bodyPivot`, and each layer's `(id, zIndex, x, y, w, h, pivotX, pivotY, clipTo, visibleByDefault)`.

### Stage 2: Cubism-Compliant PSD Export (`ag-psd`)
> **CRITICAL PITFALL**: Do NOT hand-roll binary PSD headers in Python! Cubism Editor strictly validates Photoshop resource blocks and throws `com.live2d.graphics.psd.a: error signature :: @ 0x00000026` on incomplete Python writers.

1. Use **Node.js `ag-psd` + `pngjs`** to assemble the layered PSD directly from `model_manifest.json` (see template in [references/psd-moc3-physics.md](./references/psd-moc3-physics.md)).
2. **Enforce canonical semantic layer names** from [references/layer-architecture.md](./references/layer-architecture.md) so both Cubism Editor and automated riggers classify 100% of layers with **zero `UNKNOWN`** parts:
   - Animal ears: **`ears animal ear L`** / **`ears animal ear R`** (binds directly under Head deformer so ears follow head turns!)
   - Rigid headwear/brooches: **`headwear brooch L`** (rigidly anchored to Head — NEVER name it `front hair ...` or `object ...`, otherwise physics/warping makes it float or stretch!)
   - Eyes: `eyewhite L/R`, `iris L/R` (`clipping: true`), `iris highlight L/R` (`clipping: true`), `eyelash upper L/R`, `eyelash lower lash L/R`
3. Round-trip verify the PSD by reading it back with `ag-psd`'s `readPsd()` and confirming exact canvas dimensions, group count, and non-zero pixel bounds.

### Stage 3: Automated `.moc3` / `.cmo3` / `.physics3.json` Rigging (`PSD2Live`)
1. Run **PSD2Live** (`psd2live` CLI) against the verified semantic PSD to auto-generate the complete Live2D Cubism 5.0 package:
   - `.moc3` (runtime binary), `.cmo3` (Cubism Editor editable source), `.model3.json`, `.physics3.json`, `.cdi3.json`, `4096` texture atlas, `.exp3.json` expressions, and `.motion3.json` motions.
2. **Audit classification & rigging logs**:
   - Confirm `0 UNKNOWN` layers in the `.psd2live.json` report.
   - Verify animal ears are parented under the **Head** deformer (NOT root/body — otherwise ears stay detached during head turns!).
   - Verify rigid headwear (`headwear brooch L`) uses rigid rotation/translation with Head (NO proportional scaling stretch on `AngleX`!).
3. **Tune physics damping immediately** using [scripts/tune_cubism_physics.py](./scripts/tune_cubism_physics.py):
   - Auto-generated ear physics defaults are way too bouncy/jelly-like (`Mobility ~ 0.9+`, high blink weight).
   - Clamp ear blink weight to `3.0`, head-turn weight to `32.0`, `Mobility = 0.45`, `Delay = 0.40`, `Acceleration = 0.75`, `Scale = 0.28–0.35` so ears perk crisply without wobbling like jelly.

### Stage 4: WebGL2 Studio + MediaPipe 52-Blendshape Webcam Preview & Visual QA
1. Serve the WebGL2 deformable mesh studio locally (`python -m http.server 8765 --bind 127.0.0.1 --directory web`) with **MediaPipe FaceLandmarker (`outputFaceBlendshapes: true`)** driving Head XYZ, Eye Open/Smile, Brow, Mouth Open/Form, and Cheek Puff in real time (see [references/webgl-mediapipe-qa.md](./references/webgl-mediapipe-qa.md)).
2. **MANDATORY VISUAL QA GATE (never skip before delivering to user)**:
   Inspect rendered screenshots across **Neutral**, **Head Turn Left/Right (`AngleX = ±30`)**, **Head Tilt (`AngleZ = ±20`)**, **Happy/Blink + Smile**, and **Open Mouth** and verify ALL 6 items:
   - [ ] **Zero black blush** (blush is warm rosy translucent pink, never dark grey/black)
   - [ ] **Zero floating/detached ears or headwear** at `AngleX = ±30` (ears stay rooted inside hair crown and track head rotation; hair brooch stays rigidly pinned without floating or weird proportional stretching)
   - [ ] **Zero "穿帮" gaps** at neck, forehead under bangs, upper thighs under skirt, or behind sleeves during extreme movement
   - [ ] **Zero green chroma fringe** around white ruffles, stockings, sclera, or ahoge tips
   - [ ] **Eye clipping mask clean** (irises & highlights strictly clipped inside sclera during gaze shifts and blinks)
   - [ ] **Firm, natural physics** (ears perk cleanly, long hair & ribbons sway smoothly without jelly oscillation)
