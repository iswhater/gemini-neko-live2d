<div align="center">

<img src="assets/gemini_live2d_cover_16x9.png" alt="Gemini 娘 Live2D 封面" width="100%" />

# ✦ Gemini 娘（星芒猫耳娘）Live2D & VRChat 开源模型合集 ✦

[![License: CC BY-NC-SA 4.0](https://img.shields.io/badge/License-CC%20BY--NC--SA%204.0-blueviolet.svg)](https://creativecommons.org/licenses/by-nc-sa/4.0/)
[![Live2D Cubism 5.0](https://img.shields.io/badge/Live2D-Cubism%205.0-ff69b4.svg)](#live2d-模型)
[![VRChat SDK3 Good](https://img.shields.io/badge/VRChat%20PC-Good%20(65k%20polys)-38bdf8.svg)](#vrchat-3d-模型与-unity-一键插件)

**基于社区开源原画（ZipZipPipe）重构的 Gemini 娘 Live2D 模型、浏览器实时面捕工作台、VRChat 3D 衍生模型、Unity 一键配置插件及可复用 Live2D 建模 Skill。**

[📦 前往 Releases 下载完整整合包 / 视频 / Unity 一键包](https://github.com/iswhater/gemini-neko-live2d/releases) · [📝 展示视频台本](assets/gemini_neko_ultra_script.md) · [⚖️ CC BY-NC-SA 4.0 许可声明](LICENSE)

</div>

---

## ⚖️ 原画署名与开源许可声明（重要）

- **原画 / 角色设计（Original Artwork）**：**ZipZipPipe**
- **原画授权协议**：[Creative Commons Attribution-NonCommercial-ShareAlike 4.0 International (CC BY-NC-SA 4.0)](https://creativecommons.org/licenses/by-nc-sa/4.0/)
- 本仓库内的 **Gemini 娘 Live2D 模型、3D VRChat 模型、展示视频与封面** 均基于 ZipZipPipe 原作二创，同样严格遵循 **CC BY-NC-SA 4.0（署名 · 非商业性使用 · 相同方式共享 4.0）** 协议开放共享。二次创作或转载时请务必保留原作者 **ZipZipPipe** 署名，禁止商业用途，并以相同协议共享。

---

## 📦 Releases 大文件一键下载

由于完整整合包、1080p 展示视频、Unity 一站式 `.unitypackage` 与 Blender 源文件体积较大，已全部上传至 **[GitHub Releases (`v1.0.0`)](https://github.com/iswhater/gemini-neko-live2d/releases/tag/v1.0.0)**：

| 下载文件 | 说明 |
|---|---|
| **`Gemini_Neko_Live2D_VRChat_Complete_Bundle.zip`** | 全量整合包（含 Live2D + 网页工作台 + 1080p 视频 + 封面 + VRChat 3D + Unity 插件 + Skill） |
| **`Gemini_Neko_Live2D_SharePack_NoVideo.zip`** | 轻量社区分发包（不含视频与 `.blend` 源文件，下载更快） |
| **`StarlightCatgirl_VRChat_OneClick_AllInOne.unitypackage`** | Unity 2022.3 + VRChat SDK3 **双击即用一站式整合包**（含插件 + FBX + 9 张贴图） |
| **`gemini_live2d_showcase.mp4`** | 1080p 30fps `gemini-neko-ultra` 展示视频终版 |
| **`starlight_catgirl_vrchat.blend`** | Blender 4.5 完整工程源文件 |

---

## 🎨 视觉预览

| Live2D 2K 合成全身 | 51 组独立分层部件总览 |
| :---: | :---: |
| <img src="assets/previews/composite_preview.png" width="380" /> | <img src="assets/previews/parts_sheet.png" width="480" /> |

### 展示视频 6 幕分镜预览
<img src="assets/gemini_live2d_showcase_preview.png" width="100%" />

### VRChat 3D 模型（v10）全身 50/50 对齐 & 表情 QA
<img src="assets/previews/vrchat_qa/qa_vrchat_6panel.png" width="100%" />

---

## 📁 仓库结构与快速使用

### 1. Live2D 模型（`live2d/`）
- `live2d/cubism_model/`：完整 **Live2D Cubism 5.0** 导出模型（`.moc3` / `.cmo3` / `.model3.json` / 精调 `.physics3.json` / 4K 贴图集 / 表情动作），可直接拖入 **VTube Studio** 或 **Cubism Editor**。
- `live2d/starlight_catgirl_live2d.psd`：51 层 2K（`1728 × 2304`）规范分组 PSD 源文件。
- `live2d/layers/`：全部 51 张独立 2K RGBA PNG 部件。

### 2. WebGL2 浏览器实时 Live2D 工作台（`docs/`）
- 支持 **MediaPipe 52 维摄像头实时面捕**、8 套平滑表情、12 组阻尼物理、摸头星芒互动与线框查看。
- 本地运行：进入 `docs/` 双击 `启动Live2D工作台.bat`（或运行 `python -m http.server 8765` 打开 `http://127.0.0.1:8765`）。
- 也可在仓库 **Settings -> Pages** 中选择 `main / docs` 一键开启在线 GitHub Pages 试玩！

### 3. VRChat 3D 模型与 Unity 一键配置插件（`vrchat/`）
- **FBX 规格**：`65,209` 三角面（VRChat PC `Good` 评级）、101 根 Humanoid + 18 根 PhysBone 骨骼、15 个 `vrc.v_*` 口型、眨眼/笑脸/小虎牙 BlendShapes。
- **一键配置**：推荐直接从 Releases 下载 `StarlightCatgirl_VRChat_OneClick_AllInOne.unitypackage`，在 **VRChat Creator Companion (VCC)** 创建的 Unity `2022.3.22f1` 项目中双击导入，点击顶部菜单 **`VRChat一键配置 -> 打开配置面板`** 即可全自动完成骨骼、lilToon 材质贴图、视角球、15 口型、Eye-Look 自动眨眼、FX 表情轮盘与 18 条 PhysBone 动骨防穿模配置。详见 [`vrchat/README.md`](vrchat/README.md)。

### 4. 可复用 Live2D 建模 Skill 与插件（`skill/`）
- `skill/live2d-modeling-pipeline-skill.zip`：通用 Live2D 全流程建模 Agent Skill。
- `skill/live2d-modeling-pipeline-plugin.zip`：Antigravity 完整插件打包版。
