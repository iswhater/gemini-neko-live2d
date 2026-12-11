# Live2D Modeling Pipeline (Agent Skill & Antigravity Plugin)

一套经过实战验证的 **Live2D 端到端建模、分层、绑骨、物理调优与摄像头面捕预览** AI Agent Skill，支持 **Google Antigravity**、**Claude Code**、**Cursor** 及任意兼容 `SKILL.md` 规范的 AI 编程助手。

## 核心能力

1. **Stage 1 · 2K RGBA 多通道分层拆件**
   - 9 大解剖学图层组（45–55+ 图层）从底到顶的完整拆件规范
   - `#00FF00` 纯绿幕解析式抠图与边缘去绿溢（附纯 Python 工具脚本 `scripts/chroma_matting.py`）
   - 彻底解决 **黑腮红（Premultiplied RGB 污染）**、**转头/动作穿帮**、**悬空兽耳与头饰光晕** 等高频翻车点
2. **Stage 2 · 100% Cubism 合规 PSD 导出**
   - 基于 Node.js `ag-psd` + `pngjs` 输出标准 8-bit RGB 分层 PSD，彻底规避手写 Python PSD 导致的 Cubism Editor `error signature :: @ 0x00000026` 报错
   - 规范化语义命名表（`ears animal ear L/R`、`headwear brooch L`、眼部 `clipping: true` 蒙版等），实现 `0 UNKNOWN` 识别
3. **Stage 3 · 自动化 `.moc3` / `.cmo3` / `.physics3.json` 绑骨与阻尼调优**
   - 结合 `PSD2Live` 一键生成 Live2D Cubism 5.0 运行包（`.moc3`、`.cmo3`、`.model3.json`、`.physics3.json`、4K 图集、表情与待机动作）
   - 附带可复用物理阻尼调优 CLI（`scripts/tune_cubism_physics.py`），一键消除默认“果冻耳”剧烈回弹
4. **Stage 4 · WebGL2 预览与 MediaPipe 52-Blendshape 摄像头面捕 + 6 项强制视觉 QA**
   - 实时 Stencil 眼部裁剪、头身联动与 52 维表情追踪映射规范
   - 交付前 5 姿态（正面 / 左右转头 / 歪头 / 眯眼笑 / 张嘴）6 项强制验收门禁

---

## 安装方式

### 方式一：作为 Antigravity 插件安装（推荐，支持在插件页一键开关）

下载并解压 **`live2d-modeling-pipeline-plugin.zip`** 到 Antigravity 全局插件目录：

- **Windows**: `C:\Users\<你的用户名>\.gemini\config\plugins\live2d-modeling-pipeline\`
- **macOS / Linux**: `~/.gemini/config/plugins/live2d-modeling-pipeline/`

确保最终路径包含 `plugin.json` 和 `skills/live2d-modeling-pipeline/SKILL.md`，下一轮对话即自动生效，无需重启。

### 方式二：作为独立 Skill 安装（通用：Antigravity / Claude Code / Cursor / Codex）

下载并解压 **`live2d-modeling-pipeline-skill.zip`** 到对应工具的 Skills 目录：

| 工具 | 全局路径 | 项目级路径 |
| :--- | :--- | :--- |
| **Antigravity** | `~/.gemini/config/skills/live2d-modeling-pipeline/` | `<repo>/.agents/skills/live2d-modeling-pipeline/` |
| **Claude Code** | `~/.claude/skills/live2d-modeling-pipeline/` | `<repo>/.claude/skills/live2d-modeling-pipeline/` |
| **Cursor / 通用** | `~/.cursor/skills/live2d-modeling-pipeline/` | `<repo>/.agents/skills/live2d-modeling-pipeline/` |

> 注意：请勿在同一个工具里同时安装“插件版”和“独立 Skill 版”，二选一即可。

---

## 目录结构

```text
live2d-modeling-pipeline/
├── SKILL.md                           # 核心 4 阶段工作流与 6 项视觉 QA 门禁
├── references/
│   ├── layer-architecture.md          # 9 组 50 层拆件架构、语义命名表与防穿帮/黑腮红指南
│   ├── psd-moc3-physics.md            # ag-psd 导出模板、PSD2Live .moc3 流水线与物理阻尼表
│   └── webgl-mediapipe-qa.md          # WebGL2 渲染架构、MediaPipe 52-Blendshape 映射与 QA 清单
└── scripts/
    ├── chroma_matting.py              # #00FF00 绿幕解析抠图 + 去绿溢 + 直通腮红归一化 CLI
    └── tune_cubism_physics.py         # physics3.json 兽耳/饰品阻尼调优 CLI
```

## 依赖环境（运行脚本时按需安装）

- **抠图与物理调优脚本**: Python 3.9+ + `pip install pillow`
- **Cubism 合规 PSD 生成**: Node.js 18+ + `npm install ag-psd pngjs`
- **自动化 `.moc3` / `.cmo3` 绑骨（可选）**: `PSD2Live` CLI 或 Live2D Cubism Editor

## 示例提示词

- 「把这张角色立绘做成先进水平的 50 层 Live2D 模型，导出 Cubism PSD 和可开摄像头面捕的网页预览」
- 「帮我把这套分层 PNG 打包成 Live2D Cubism 能直接打开的 PSD，并生成 `.moc3` 和调好阻尼的 `.physics3.json`」
- 「排查一下我这个 Live2D 模型的问题：腮红发黑、转头时猫耳和发饰悬空脱节、耳朵太 Q 弹」
