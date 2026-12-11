# Starlight Catgirl — Live2D Cubism 导出 `.moc3` 实操指南

由于 `.moc3` 是 Live2D Inc. 的闭源编译二进制格式（包含官方 SDK 运行时校验与专属 ArtMesh/Deformer 编码），任何非官方工具均无法脱离 **Live2D Cubism Editor** 直接生成合规 `.moc3` 文件。

本项目已为您准备好 **51 层 2K（1728 × 2304）Live2D 标准分层 PSD**（[starlight_catgirl_live2d.psd](./starlight_catgirl_live2d.psd)），可直接拖入 Live2D Cubism Editor（免费版 / 专业版均可）快速生成官方 `.moc3` 供 **VTube Studio / PrprLive / FaceRig / Unity / Unreal** 使用：

## 5 分钟导出 `.moc3` 步骤

1. **下载并打开 Live2D Cubism Editor**（官网提供免费版 Free Edition，支持完整导入 PSD 与导出 `.moc3`）。
2. **拖入分层 PSD**：
   - 将 `output/starlight_catgirl_live2d.psd` 直接拖入 Cubism Editor 画布。
   - 编辑器会自动识别全部 **8 组规范目录 + 51 个透明 RGBA 部件**，并自动继承 `Eye_Iris_R/L` 与 `Eye_Highlight_R/L` 对 `Eye_Sclera_R/L` 的剪贴蒙版（Clipping ID）。
3. **自动生成网格（Auto-Mesh）**：
   - 全选所有 ArtMesh（`Ctrl + A`）→ 点击顶部 **`自动生成网格`** → 选择 **`标准`** 或 **`重度变形（头发/裙摆/尾巴推荐）`**。
4. **一键套用模板绑定（最快方式）或精细微调**：
   - **快捷方案（约 2 分钟）**：顶部菜单 **`文件 → 应用模板`** → 选择标准日系少女全身模板，按提示将左右眼、口型、前后发、猫耳、广袖与尾巴映射到模板，即可自动完成九轴转头、眨眼、口型与物理。
   - **进阶精细方案**：参考 `output/model_manifest.json` 中预设的各部件枢轴点（`pivotX / pivotY`）与层级关系，配置 `ParamAngleX/Y/Z`、`ParamEyeLOpen/ROpen`、`ParamMouthOpenY` 及物理链。
5. **导出 `.moc3` 运行时模型包**：
   - 顶部菜单 **`文件 → 导出供嵌入式使用 → 导出为 moc3 文件`**（Target Version 选择 `SDK 5.0` 或 `SDK 4.2` 以兼容 VTube Studio）。
   - 勾选同时导出 **`model3.json`**、**`physics3.json`**、**`cdi3.json`** 与 **纹理图集（4096×4096）**。
   - 将导出的整个文件夹复制到 VTube Studio 的 `Live2DModels/` 目录即可立即开播！
