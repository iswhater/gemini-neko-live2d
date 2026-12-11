# Starlight Catgirl VRChat 一键自动配置插件 (v1.0)

本插件专为 **Unity 2022.3.22f1 + VRChat SDK3 (Avatars)** 设计，支持 **一键全自动完成** 从 FBX 导入到可上传 VRChat 模型的全流程。

## 快速上手（3 步上传 VRChat）

1. **创建项目**：打开 **VRChat Creator Companion (VCC)**，新建一个 **Unity 2022.3 Avatars** 项目。
   - 强烈建议在 VCC 中添加并安装 **lilToon** 着色器（仓库地址：`https://lilxyzw.github.io/vpm-repos/vpm.json`）。
2. **双击导入插件**：打开该项目后，直接双击或拖入 **`StarlightCatgirl_VRChat_OneClick_AllInOne.unitypackage`**，点击 **Import**。
   - 导入完成后会自动弹出 **「VRChat 一键配置插件」** 面板（也可随时在顶部菜单点击 **`VRChat一键配置 -> 打开配置面板`**）。
3. **一键配置并上传**：
   - 点击绿色按钮 **`⚡ 一键全自动配置 VRChat 角色`**。
   - 几秒后自动完成全部配置，点击 **`打开 VRChat SDK 上传面板`**，登录 VRChat 账号后直接 **Build & Publish** 即可！

## 一键自动完成的内容

- **Humanoid 人形骨骼 + 球面动漫法线**：自动精准映射 54 根人形骨骼（含双眼与全部手指），并自动清除误映射的 `Jaw` 骨避免张嘴畸变；锁定导入球面面部法线。
- **9 张高清贴图 + 日系赛璐璐材质**：自动配置 4K 身体/头发/服装贴图与 8 张面部/虹膜/高光/脖颈贴图，自动识别并升级为 **lilToon**（备选 Poiyomi / MToon），分部位配置动漫柔影与精调描边（手部/眼白/脖颈自动免描边防发黑）。
- **VRCAvatarDescriptor 完整配置**：
  - 精准 VR 视角球 `ViewPosition = (0, 1.369, 0.068)`
  - 自动绑定全部 **15 个 `vrc.v_*` Viseme 口型**
  - 自动开启 **Eye-Look 眼球追踪**（`LeftEye` / `RightEye`）与 **Blink 自动眨眼**
- **FX 表情控制器 + VRChat 轮盘菜单**：自动生成 4 个表情动画与轮盘开关（`开心笑脸 Happy` / `左眼眨眼 Wink L` / `右眼眨眼 Wink R` / `小虎牙 CatFang`）。
- **18 条精调 PhysBone 动骨 + 防穿模碰撞体**：猫耳（挺括不果冻，支持好友抚摸）、尾巴、后发、侧发、双丸子头、裙摆、飘带、宽袖全自动挂载，并附带头部/胸部/大腿/双手防穿模碰撞体。
- **渲染优化与上传 Prefab**：自动统一所有网格的 Bounds 包围盒与 `Chest` 光照锚点（防止近距离局部消失或面部明暗割裂），并生成可直接复用的 `StarlightCatgirl_VRChatAvatar_Ready.prefab`。
