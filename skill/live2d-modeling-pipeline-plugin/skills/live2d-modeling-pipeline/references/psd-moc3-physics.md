# Cubism-Valid PSD (`ag-psd`), `.moc3`/`.cmo3` Rigging (`PSD2Live`) & Physics Tuning

## 1. Why Hand-Rolled Python PSD Writers Fail Cubism Editor

Live2D Cubism Editor's Java PSD parser (`com.live2d.graphics.psd.CPsdDocument`) strictly checks Photoshop 8BIM signatures, channel alignment padding, and Unicode layer-name resource blocks (`luni`, `lsct`). Minimal Python PSD writers routinely crash Cubism import with:

```text
com.live2d.graphics.psd.a: error signature :: @ 0x00000026
```

### Proven Solution: Build PSD via Node.js `ag-psd` + `pngjs`

Install once in a helper folder:
```bash
npm install ag-psd pngjs
```

Minimal canonical generator pattern:
```javascript
import fs from "node:fs";
import { writePsdBuffer, readPsd } from "ag-psd";
import { PNG } from "pngjs";

function loadPngImageData(filePath) {
  const png = PNG.sync.read(fs.readFileSync(filePath));
  return {
    width: png.width,
    height: png.height,
    data: new Uint8ClampedArray(png.data.buffer, png.data.byteOffset, png.data.byteLength),
  };
}

// Build psd object with { width, height, channels: 3, bitsPerChannel: 8, colorMode: 3, children: groups }
const buf = writePsdBuffer(psd, {
  generateThumbnail: false,
  noBackground: true,
  invalidateTextLayers: false,
});
fs.writeFileSync("output/character_live2d.psd", buf);

// Mandatory round-trip validation!
const verify = readPsd(buf, { skipLayerImageData: true });
console.log(`Verified PSD: ${verify.width}x${verify.height}, top groups=${verify.children?.length}`);
```

**Checklist for Cubism-safe PSDs**:
- `colorMode: 3` (RGB), `bitsPerChannel: 8` (never 16-bit or CMYK).
- `blendMode: "normal"` (avoid exotic blend modes unsupported by Cubism; encode blush transparency in straight Alpha!).
- Every clipping mask (`iris`, `iris highlight`) sets `clipping: true` directly above its base (`eyewhite`) inside the same group.
- Never include empty `0x0` bounding-box layers.

---

## 2. Automated `.moc3` + `.cmo3` + `.physics3.json` Export (`PSD2Live`)

Instead of spending hours manually meshing 50+ parts in Cubism Editor, **PSD2Live** compiles a semantically named PSD directly into a complete **Live2D Cubism 5.0** model package:
- `*.moc3` — compiled Live2D Cubism runtime binary (drop directly into VTube Studio / Cubism Viewer / Pixi Live2D)
- `*.cmo3` — editable Cubism Editor project file (for any manual mesh/keyframe polish later!)
- `*.model3.json` — model manifest referencing `.moc3`, 4096 texture atlas, `.physics3.json`, `.cdi3.json`, expressions (`.exp3.json`), and motions (`.motion3.json`)
- `*.physics3.json` — multi-pendulum spring physics for hair, ears, tail, skirt, ribbons, sleeves
- `*.psd2live.json` — full layer classification & rigging diagnostic log

### Verification After PSD2Live Generation
1. Inspect `*.psd2live.json` and confirm **zero `UNKNOWN` layers** (every part mapped to its intended Live2D role).
2. Confirm `*.moc3` header starts with `MOC3` and file size is healthy (`~200 KB–2 MB` for a 50-part model).
3. Confirm `*.4096/texture_00.png` packed cleanly with zero cropped/missing parts.

> **Alternative Tooling Note**: If you ever need programmatic low-level inspection, patching, or direct binary synthesis of `.moc3` ArtMeshes/parameters/deformers without Java/PSD2Live, pure-Python zero-dependency Struct-of-Arrays `.moc3` libraries (with built-in `moc3 verify` integrity checks) can edit `.moc3` binaries directly. For full end-to-end rigging from PSD (including `.cmo3`, `.physics3.json`, expressions & motions), **PSD2Live** is far faster and outputs Cubism Editor-editable `.cmo3`.

---

## 3. Physics Tuning: Fixing "Jelly / Too Bouncy" Animal Ears

Default auto-generated `physics3.json` values for `PhysicsPartEar*` often make animal ears wobble like jelly on every blink or tiny head micro-movement.

Run [../scripts/tune_cubism_physics.py](../scripts/tune_cubism_physics.py) right after PSD2Live export:

```bash
python tune_cubism_physics.py --physics output/cubism_model/character.physics3.json
```

### Proven Natural Damping Targets (`PhysicsPartEar*`)
| Parameter | Auto-Generated Default (Too Jelly) | Tuned Target (Crisp & Cute) | Effect |
| --- | --- | --- | --- |
| `ParamEyeLOpen` / `ParamEyeROpen` Input Weight | `15–25` | **`3.0`** | Prevents ears flopping wildly every time the user blinks |
| `ParamAngleX/Y/Z` Input Weight | `50–80` | **`32.0`** | Natural responsive follow on head turns |
| `ParamBodyAngleX/Y/Z` Input Weight | `30–50` | **`16.0`** | Subtle sway on body lean |
| `ParamBreath` Input Weight | `10–15` | **`4.0`** | Gentle idle ear breathing |
| Vertex `Mobility` (`idx >= 1`) | `0.85–0.95` | **`0.45`** | Much firmer cartilage feel — kills jelly bounce |
| Vertex `Delay` (`idx >= 1`) | `0.80–0.90` | **`0.40`** | Snappy settle with zero prolonged oscillation |
| Vertex `Acceleration` (`idx >= 1`) | `1.20–1.50` | **`0.75`** | Smooth damped impulse response |
| Output `Scale` | `0.60–1.00` | **`0.28` (Y) / `0.35` (X)** | Refined, expressive ear perk without detaching |
