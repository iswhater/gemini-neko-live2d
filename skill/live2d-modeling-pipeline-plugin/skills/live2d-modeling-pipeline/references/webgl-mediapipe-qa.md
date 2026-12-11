# WebGL2 Live2D Studio, MediaPipe Webcam Tracking & Visual QA

## 1. Interactive Browser Live2D Studio Architecture

When users want an instant zero-install browser preview with live webcam face tracking alongside their Cubism files, build a self-contained static `web/` app served over `http://127.0.0.1:<port>` (required for `getUserMedia` webcam permissions on localhost):

- **`web/assets/model_manifest.json`** + **`web/assets/layers/*.png`**: All 45–55 cropped RGBA layers with exact `(x, y, w, h, pivotX, pivotY, gridCols, gridRows, zIndex, clipTo)`.
- **`web/engine.js` (WebGL2 Deformable Mesh Renderer)**:
  - Subdivides each part into a `(gridCols × gridRows)` triangle strip mesh (`8×8` to `14×18`).
  - Applies hierarchical Cubism-style deformers:
    1. **Body Z / X / Breathing** (`ParamBodyAngleX/Z`, `ParamBreath`)
    2. **Head 3D Pseudo-Perspective (`ParamAngleX/Y/Z`)**:
       - Parallax horizontal/vertical shift by layer depth (`back hair` shifts opposite `face`; `front bangs`, `nose`, `eyes`, `mouth` shift forward with subtle horizontal foreshortening `cos(angleX)`).
       - **Animal ears (`Ear_L/R`)** inherit the full Head transform + pivot cleanly inside the hair crown (with modest damped spring perk).
       - **Rigid headwear (`Star_Ornament_Hair`)** inherits the Head transform with **rigid 2D rotation + depth parallax ONLY** — zero non-uniform scale warp!
    3. **Stencil / Scissor Eye Clipping**: Render `Eye_Sclera` into the WebGL stencil buffer, then draw `Eye_Iris` and `Eye_Highlight` with `EQUAL` stencil test so gaze shifts and eye blinks NEVER bleed outside the sclera!
    4. **Multi-Chain Spring Physics**: 2nd-order critically damped springs for long back hair, side locks, tail, skirt panels, hanging ribbons, sleeves, and ahoge.
- **`web/face_tracker.js` (MediaPipe Tasks Vision — 52 ARKit Blendshapes)**:
  - Loads `@mediapipe/tasks-vision` `FaceLandmarker` with `outputFaceBlendshapes: true` and `outputFacialTransformationMatrixes: true`.
  - Extracts head Euler angles `(yaw -> ParamAngleX, pitch -> ParamAngleY, roll -> ParamAngleZ)` from the 4×4 facial transformation matrix with exponential smoothing (`alpha ≈ 0.28`) to eliminate webcam jitter.
  - Maps MediaPipe blendshapes directly to Live2D parameters:
    - `eyeBlinkLeft / Right` → `ParamEyeLOpen / ROpen` (`1 - blink`)
    - `eyeLookIn / Out / Up / Down` → `ParamEyeBallX / Y`
    - `browInnerUp / OuterUp / Down` → `ParamBrowLY / RY / Form`
    - `jawOpen` → `ParamMouthOpenY`
    - `mouthSmileLeft/Right` & `mouthPucker/Funnel` → `ParamMouthForm`
    - `cheekPuff` / `mouthSmile` → subtle blush boost (`ParamCheek`)
  - Always include a clean **Manual Sliders + Auto-Idle Demo Mode** fallback when no webcam is attached.

---

## 2. Mandatory Visual QA Gate (Check Before Delivering!)

Always start the local server and visually inspect live screenshots across **at least 5 states**:
1. **Neutral Rest (`AngleX=0, Y=0, Z=0`)**
2. **Hard Head Turn Left (`AngleX = -30°`)**
3. **Hard Head Turn Right (`AngleX = +30°`)**
4. **Head Tilt + Happy Blink + Smile (`AngleZ = 18°, EyeOpen = 0, MouthSmile = 1`)**
5. **Open Mouth + Gaze Shift (`MouthOpenY = 1.0, EyeBallX = +0.8`)**

### Zero-Tolerance Defect Checklist
| Check | Failure Symptom | Where to Fix |
| --- | --- | --- |
| **Blush color** | Dark grey/black smudges on cheeks | Normalize blush to straight-alpha warm coral-pink RGB + alpha-only mask |
| **Ear tracking** | Ears stay still or float away from hair crown on `AngleX = ±30` | Parent ears under Head deformer, extend root `20–30 px` inside crown, name `ears animal ear L/R` |
| **Ear damping** | Ears wobble like jelly on blink/turn | Run `scripts/tune_cubism_physics.py` (`Mobility=0.45, Delay=0.40, Scale=0.28–0.35`) |
| **Headwear stability** | Brooch/hairpin floats, shows hair halo, or stretches weirdly on turn | Pixel-exact opaque cutout + rigid Head attachment + name `headwear brooch L` |
| **Under-layer gaps ("穿帮")** | Background shows through neck, upper thighs, bangs, or behind sleeves | Extend hidden overlaps `20–40 px` behind covering parts |
| **Eye clipping** | Iris/highlight leaks outside sclera during gaze/blink | Enforce WebGL stencil clip (`clipTo`) & PSD `clipping: true` |
| **Chroma fringe** | Neon green outline on white lace, socks, sclera, or ahoge | Run `scripts/chroma_matting.py` analytical un-premultiply + edge despill |
