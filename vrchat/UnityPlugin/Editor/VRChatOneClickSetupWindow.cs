// Starlight Catgirl - One-Click VRChat SDK3 Avatar Auto-Setup Plugin
// Supports Unity 2022.3.22f1+ (VRChat Official) with VRChat SDK3 Avatars & lilToon / Poiyomi / MToon.
// Zero hard compile dependencies: compiles cleanly even before SDK3 or lilToon is installed!
#if UNITY_EDITOR
using System;
using System.Collections;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Reflection;
using UnityEditor;
using UnityEditor.Animations;
using UnityEngine;

namespace StarlightCatgirl.VRChatTools
{
    [InitializeOnLoad]
    public static class StarlightCatgirlAutoWelcome
    {
        private const string PrefKey = "StarlightCatgirl_VRChatOneClick_Shown_v10";

        static StarlightCatgirlAutoWelcome()
        {
            EditorApplication.delayCall += () =>
            {
                if (Application.isBatchMode) return;
                if (!SessionState.GetBool(PrefKey, false) && !EditorPrefs.GetBool(PrefKey, false))
                {
                    SessionState.SetBool(PrefKey, true);
                    EditorPrefs.SetBool(PrefKey, true);
                    VRChatOneClickSetupWindow.ShowWindow();
                }
            };
        }
    }

    public class VRChatOneClickSetupWindow : EditorWindow
    {
        private const string PluginVersion = "v1.0 (Starlight Catgirl v10)";
        private const string DefaultFbxName = "starlight_catgirl_vrchat";
        private const string DefaultRootFolder = "Assets/StarlightCatgirl";
        private const string LilToonVpmUrl = "https://lilxyzw.github.io/vpm-repos/vpm.json";

        private GameObject _targetModelAsset;
        private bool _optHumanoidRig = true;
        private bool _optMaterialsAndTextures = true;
        private bool _optAvatarDescriptor = true;
        private bool _optEyeLook = true;
        private bool _optFxExpressions = true;
        private bool _optPhysBones = true;
        private bool _optColliders = true;
        private bool _optOptimizeBounds = true;
        private bool _optSavePrefab = true;

        private Vector3 _viewPosition = new Vector3(0f, 1.369f, 0.068f);
        private Vector2 _scroll;
        private string _lastLog = "";

        [MenuItem("VRChat一键配置/打开配置面板 (Starlight Catgirl)", false, 1)]
        public static void ShowWindow()
        {
            var win = GetWindow<VRChatOneClickSetupWindow>("VRChat 一键配置插件");
            win.minSize = new Vector2(460, 620);
            win.AutoDetectModel();
            win.Show();
        }

        [MenuItem("VRChat一键配置/⚡ 立即一键全自动配置", false, 2)]
        [MenuItem("VRChat Tools/Setup Starlight Catgirl Avatar", false, 1)]
        public static void RunQuickOneClick()
        {
            var win = GetWindow<VRChatOneClickSetupWindow>("VRChat 一键配置插件");
            win.AutoDetectModel();
            win.ExecuteFullSetup();
        }

        private void OnEnable()
        {
            AutoDetectModel();
        }

        private void AutoDetectModel()
        {
            if (_targetModelAsset != null) return;
            string[] guids = AssetDatabase.FindAssets(DefaultFbxName + " t:Model");
            if (guids.Length > 0)
            {
                _targetModelAsset = AssetDatabase.LoadAssetAtPath<GameObject>(AssetDatabase.GUIDToAssetPath(guids[0]));
            }
        }

        private void OnGUI()
        {
            _scroll = EditorGUILayout.BeginScrollView(_scroll);

            // Header Banner
            GUIStyle titleStyle = new GUIStyle(EditorStyles.boldLabel)
            {
                fontSize = 16,
                alignment = TextAnchor.MiddleCenter
            };
            GUILayout.Space(8);
            EditorGUILayout.LabelField("✦ Starlight Catgirl VRChat 一键自动配置插件 ✦", titleStyle);
            EditorGUILayout.LabelField(PluginVersion, EditorStyles.centeredGreyMiniLabel);
            GUILayout.Space(8);

            // 1. Environment Health Check
            EditorGUILayout.BeginVertical(EditorStyles.helpBox);
            EditorGUILayout.LabelField("1. 环境自动体检", EditorStyles.boldLabel);

            bool hasVrcSdk = FindType("VRC.SDK3.Avatars.Components.VRCAvatarDescriptor") != null;
            bool hasPhysBone = FindType("VRC.SDK3.Dynamics.PhysBone.Components.VRCPhysBone") != null;
            Shader detectedShader = DetectAnimeShader();

            DrawStatusRow("VRChat SDK3 - Avatars", hasVrcSdk,
                hasVrcSdk ? "已就绪" : "未安装 (请通过 VCC 添加 VRChat SDK - Avatars)");
            DrawStatusRow("VRCPhysBone 动骨系统", hasPhysBone,
                hasPhysBone ? "已就绪" : "随 VRChat SDK3 自动提供");
            DrawStatusRow("日系卡通着色器 (lilToon/Poiyomi)", detectedShader != null,
                detectedShader != null ? $"已检测到: {detectedShader.name}" : "未检测到 (将暂用 Standard，建议在 VCC 添加 lilToon)");

            if (detectedShader == null || !hasVrcSdk)
            {
                GUILayout.Space(4);
                EditorGUILayout.BeginHorizontal();
                if (detectedShader == null && GUILayout.Button("复制 lilToon VCC 仓库地址"))
                {
                    EditorGUIUtility.systemCopyBuffer = LilToonVpmUrl;
                    EditorUtility.DisplayDialog("已复制",
                        $"已复制 lilToon VCC 仓库地址:\n{LilToonVpmUrl}\n\n在 VRChat Creator Companion -> Settings -> Packages -> Add Repository 粘贴添加后，为本项目安装 lilToon，再点下方“仅刷新材质与贴图”即可！",
                        "知道了");
                }
                if (!hasVrcSdk && GUILayout.Button("打开 VCC 官网"))
                {
                    Application.OpenURL("https://vcc.docs.vrchat.com/");
                }
                EditorGUILayout.EndHorizontal();
            }
            EditorGUILayout.EndVertical();

            GUILayout.Space(6);

            // 2. Target FBX Selection
            EditorGUILayout.BeginVertical(EditorStyles.helpBox);
            EditorGUILayout.LabelField("2. 目标模型 (支持默认星光猫娘或任意人形 FBX)", EditorStyles.boldLabel);
            _targetModelAsset = (GameObject)EditorGUILayout.ObjectField("FBX 模型文件", _targetModelAsset, typeof(GameObject), false);
            if (_targetModelAsset == null)
            {
                EditorGUILayout.HelpBox("未自动找到 starlight_catgirl_vrchat.fbx，请把 FBX 拖到上方槽位，或点击重新查找。", MessageType.Warning);
                if (GUILayout.Button("重新查找 starlight_catgirl_vrchat.fbx"))
                    AutoDetectModel();
            }
            _viewPosition = EditorGUILayout.Vector3Field("VR 视角球 (ViewPosition)", _viewPosition);
            EditorGUILayout.EndVertical();

            GUILayout.Space(6);

            // 3. One-Click Options
            EditorGUILayout.BeginVertical(EditorStyles.helpBox);
            EditorGUILayout.LabelField("3. 一键自动配置项目", EditorStyles.boldLabel);
            _optHumanoidRig = EditorGUILayout.ToggleLeft("自动配置 Humanoid 人形骨骼 + 球面动漫法线 (清除误映射 Jaw 骨)", _optHumanoidRig);
            _optMaterialsAndTextures = EditorGUILayout.ToggleLeft("自动绑定全部 9 张高清贴图 + 升级 lilToon/Poiyomi 日系材质与描边", _optMaterialsAndTextures);
            _optAvatarDescriptor = EditorGUILayout.ToggleLeft("自动挂载 VRCAvatarDescriptor + 视角球 + 15 个 vrc.v_* 口型", _optAvatarDescriptor);
            _optEyeLook = EditorGUILayout.ToggleLeft("自动开启 Eye-Look 眼球追踪 + 自动眨眼 (Blink)", _optEyeLook);
            _optFxExpressions = EditorGUILayout.ToggleLeft("自动生成 FX 表情控制器 + VRChat 轮盘菜单 (笑脸/左右Wink/小虎牙)", _optFxExpressions);
            _optPhysBones = EditorGUILayout.ToggleLeft("自动挂载 18 条精调 PhysBone 动骨 (猫耳/尾巴/头发/裙摆/飘带/宽袖)", _optPhysBones);
            _optColliders = EditorGUILayout.ToggleLeft("自动配置头部/胸部/大腿/双手防穿模碰撞体 (可摸猫耳和尾巴)", _optColliders);
            _optOptimizeBounds = EditorGUILayout.ToggleLeft("统一渲染包围盒与光照锚点 (防止近距离消失与面部明暗割裂)", _optOptimizeBounds);
            _optSavePrefab = EditorGUILayout.ToggleLeft("自动保存可直接上传的 Prefab 到 Assets/StarlightCatgirl/", _optSavePrefab);
            EditorGUILayout.EndVertical();

            GUILayout.Space(10);

            // Primary CTA Button
            Color prevBg = GUI.backgroundColor;
            GUI.backgroundColor = new Color(0.32f, 0.78f, 0.56f, 1f);
            GUIStyle bigBtn = new GUIStyle(GUI.skin.button) { fontSize = 14, fontStyle = FontStyle.Bold, fixedHeight = 44 };
            using (new EditorGUI.DisabledScope(_targetModelAsset == null))
            {
                if (GUILayout.Button("⚡ 一键全自动配置 VRChat 角色", bigBtn))
                {
                    ExecuteFullSetup();
                }
            }
            GUI.backgroundColor = prevBg;

            GUILayout.Space(6);

            // Secondary Quick Tools
            EditorGUILayout.BeginHorizontal();
            if (GUILayout.Button("仅刷新选中角色的材质/贴图", GUILayout.Height(28)))
            {
                RefreshSelectedMaterialsOnly();
            }
            if (GUILayout.Button("打开 VRChat SDK 上传面板", GUILayout.Height(28)))
            {
                if (!EditorApplication.ExecuteMenuItem("VRChat SDK/Show Control Panel"))
                {
                    EditorUtility.DisplayDialog("提示", "未检测到 VRChat SDK Control Panel 菜单，请先在 VCC 中为本项目安装 VRChat SDK - Avatars。", "好的");
                }
            }
            EditorGUILayout.EndHorizontal();

            if (!string.IsNullOrEmpty(_lastLog))
            {
                GUILayout.Space(8);
                EditorGUILayout.HelpBox(_lastLog, MessageType.Info);
            }

            EditorGUILayout.EndScrollView();
        }

        private void DrawStatusRow(string label, bool ok, string detail)
        {
            EditorGUILayout.BeginHorizontal();
            GUIStyle badge = new GUIStyle(EditorStyles.boldLabel);
            badge.normal.textColor = ok ? new Color(0.18f, 0.72f, 0.36f) : new Color(0.92f, 0.58f, 0.12f);
            EditorGUILayout.LabelField(ok ? "[OK]" : "[!]", badge, GUILayout.Width(34));
            EditorGUILayout.LabelField(label, GUILayout.Width(185));
            EditorGUILayout.LabelField(detail, EditorStyles.miniLabel);
            EditorGUILayout.EndHorizontal();
        }

        // =====================================================================
        // MAIN ONE-CLICK EXECUTION PIPELINE
        // =====================================================================
        public void ExecuteFullSetup()
        {
            if (_targetModelAsset == null)
            {
                EditorUtility.DisplayDialog("VRChat 一键配置", "请先指定 FBX 模型文件！", "确定");
                return;
            }

            string fbxPath = AssetDatabase.GetAssetPath(_targetModelAsset);
            if (string.IsNullOrEmpty(fbxPath))
            {
                EditorUtility.DisplayDialog("VRChat 一键配置", "请拖入 Project 窗口中的 FBX 资产，而不是场景对象。", "确定");
                return;
            }

            var report = new List<string>();
            try
            {
                EditorUtility.DisplayProgressBar("VRChat 一键配置", "1/6 正在配置 Humanoid 骨骼与球面法线...", 0.12f);
                if (_optHumanoidRig)
                {
                    ConfigureModelImporter(fbxPath);
                    report.Add("✓ Humanoid 人形骨骼 + 球面动漫法线导入已锁定 (无 Jaw 干扰)");
                }

                // Re-load model after reimport
                GameObject modelPrefab = AssetDatabase.LoadAssetAtPath<GameObject>(fbxPath);
                if (modelPrefab == null)
                    throw new Exception("重新导入 FBX 后未能加载模型资产: " + fbxPath);

                // Replace previous scene instance if any
                string avatarObjName = modelPrefab.name.Contains("starlight_catgirl")
                    ? "StarlightCatgirl_VRChatAvatar"
                    : modelPrefab.name + "_VRChatAvatar";
                GameObject existing = GameObject.Find(avatarObjName);
                if (existing != null)
                {
                    Undo.DestroyObjectImmediate(existing);
                }

                GameObject root = (GameObject)PrefabUtility.InstantiatePrefab(modelPrefab);
                root.name = avatarObjName;
                PrefabUtility.UnpackPrefabInstance(root, PrefabUnpackMode.Completely, InteractionMode.AutomatedAction);
                Undo.RegisterCreatedObjectUndo(root, "Create VRChat Avatar");

                SkinnedMeshRenderer[] allSmrs = root.GetComponentsInChildren<SkinnedMeshRenderer>(true);
                SkinnedMeshRenderer faceSmr = FindFaceSkinnedMesh(allSmrs);

                // Ensure Animator uses the FBX's Humanoid Avatar
                Animator anim = root.GetComponent<Animator>() ?? root.AddComponent<Animator>();
                Avatar humanAvatar = AssetDatabase.LoadAllAssetsAtPath(fbxPath).OfType<Avatar>().FirstOrDefault();
                if (humanAvatar != null) anim.avatar = humanAvatar;
                anim.applyRootMotion = false;

                // 2. Materials & Textures
                EditorUtility.DisplayProgressBar("VRChat 一键配置", "2/6 正在绑定高清贴图与日系赛璐璐材质...", 0.30f);
                if (_optMaterialsAndTextures)
                {
                    string shaderUsed = SetupAnimeMaterials(root, allSmrs, fbxPath);
                    report.Add($"✓ 全部贴图与日系材质已配置 ({shaderUsed})");
                }

                // 3. Bounds & Anchor Override
                if (_optOptimizeBounds)
                {
                    SetupUnifiedBoundsAndAnchor(root, allSmrs);
                    report.Add("✓ 渲染包围盒与 Chest 光照锚点已统一 (防穿帮/明暗断层)");
                }

                // 4. FX Controller & Expressions Menu
                AnimatorController fxController = null;
                UnityEngine.Object vrcMenu = null;
                UnityEngine.Object vrcParams = null;
                EditorUtility.DisplayProgressBar("VRChat 一键配置", "3/6 正在生成 FX 表情控制器与轮盘菜单...", 0.50f);
                if (_optFxExpressions && faceSmr != null)
                {
                    string fxDir = Path.Combine(GetWorkingFolder(fbxPath), "VRChatFX").Replace("\\", "/");
                    EnsureFolder(fxDir);
                    fxController = BuildFxAnimatorController(root, faceSmr, fxDir);
                    BuildVrcExpressionsAssets(fxDir, out vrcMenu, out vrcParams);
                    report.Add("✓ FX 表情动画与 VRChat 轮盘菜单已生成 (开心笑脸 / 左右Wink / 小虎牙)");
                }

                // 5. VRCAvatarDescriptor + Visemes + EyeLook
                EditorUtility.DisplayProgressBar("VRChat 一键配置", "4/6 正在配置 VRCAvatarDescriptor、15口型与眼球追踪...", 0.68f);
                if (_optAvatarDescriptor)
                {
                    bool sdkOk = ConfigureAvatarDescriptor(root, faceSmr, fxController, vrcMenu, vrcParams);
                    report.Add(sdkOk
                        ? "✓ VRCAvatarDescriptor 已配置 (视角球 + 15口型 + EyeLook自动眨眼 + FX菜单)"
                        : "⚠ 未检测到 VRChat SDK3 (安装 SDK3 后再点一次即可自动补全 Descriptor)");
                }

                // 6. PhysBones + Colliders
                EditorUtility.DisplayProgressBar("VRChat 一键配置", "5/6 正在配置 18 条 PhysBone 动骨与碰撞体...", 0.85f);
                if (_optPhysBones)
                {
                    int pbCount, colCount;
                    ConfigurePhysBonesAndColliders(root, _optColliders, out pbCount, out colCount);
                    if (pbCount > 0)
                        report.Add($"✓ 已挂载 {pbCount} 条精调 PhysBone 动骨 + {colCount} 个防穿模碰撞体");
                    else
                        report.Add("⚠ 未检测到 VRCPhysBone (安装 VRChat SDK3 后再点一次即可自动补全动骨)");
                }

                // 7. Save Ready Prefab
                EditorUtility.DisplayProgressBar("VRChat 一键配置", "6/6 正在保存 Prefab...", 0.96f);
                int totalTris = allSmrs.Where(s => s.sharedMesh != null).Sum(s => s.sharedMesh.triangles.Length / 3);
                string perfRank = totalTris <= 70000 ? "Good (≤70,000 面)" : "Medium";
                report.Add($"✓ 模型面数统计: {totalTris:N0} 三角面 | VRChat PC 评级: {perfRank}");

                if (_optSavePrefab)
                {
                    string workDir = GetWorkingFolder(fbxPath);
                    EnsureFolder(workDir);
                    string prefabPath = $"{workDir}/{avatarObjName}_Ready.prefab";
                    PrefabUtility.SaveAsPrefabAssetAndConnect(root, prefabPath, InteractionMode.AutomatedAction);
                    report.Add($"✓ 已保存上传就绪 Prefab: {prefabPath}");
                }

                AssetDatabase.SaveAssets();
                AssetDatabase.Refresh();
                Selection.activeGameObject = root;
                SceneView.FrameLastActiveSceneView();

                _lastLog = string.Join("\n", report);
                Debug.Log("[StarlightCatgirl VRChat One-Click Setup]\n" + _lastLog);
                EditorUtility.DisplayDialog("VRChat 一键配置完成！",
                    _lastLog + "\n\n下一步：打开顶部菜单 VRChat SDK -> Show Control Panel，登录账号后即可直接 Build & Publish 上传！",
                    "太棒了！");
            }
            catch (Exception ex)
            {
                Debug.LogError("[StarlightCatgirl VRChat Setup Error] " + ex);
                EditorUtility.DisplayDialog("配置过程遇到错误", ex.Message, "确定");
            }
            finally
            {
                EditorUtility.ClearProgressBar();
            }
        }

        private void RefreshSelectedMaterialsOnly()
        {
            GameObject target = Selection.activeGameObject ?? GameObject.Find("StarlightCatgirl_VRChatAvatar");
            if (target == null)
            {
                EditorUtility.DisplayDialog("提示", "请先在 Hierarchy 中选中角色根节点，或先执行一次“一键全自动配置”。", "确定");
                return;
            }
            string fbxPath = _targetModelAsset != null ? AssetDatabase.GetAssetPath(_targetModelAsset) : DefaultRootFolder + "/starlight_catgirl_vrchat.fbx";
            var smrs = target.GetComponentsInChildren<SkinnedMeshRenderer>(true);
            string sh = SetupAnimeMaterials(target, smrs, fbxPath);
            AssetDatabase.SaveAssets();
            _lastLog = $"✓ 已刷新 {smrs.Length} 个网格材质，当前着色器: {sh}";
            EditorUtility.DisplayDialog("材质刷新完成", _lastLog, "好的");
        }

        // =====================================================================
        // STEP 1: MODEL IMPORTER & DETERMINISTIC HUMANOID RIG
        // =====================================================================
        private void ConfigureModelImporter(string fbxPath)
        {
            var importer = AssetImporter.GetAtPath(fbxPath) as ModelImporter;
            if (importer == null) return;

            importer.animationType = ModelImporterAnimationType.Human;
            importer.avatarSetup = ModelImporterAvatarSetup.CreateFromThisModel;
            importer.importBlendShapes = true;
            importer.importBlendShapeNormals = ModelImporterNormals.None;
            importer.importNormals = ModelImporterNormals.Import; // Preserve Spherical Anime Face Normals!
            importer.isReadable = true;
            importer.materialImportMode = ModelImporterMaterialImportMode.ImportStandard;
            importer.materialLocation = ModelImporterMaterialLocation.InPrefab;
            importer.SaveAndReimport();

            // Verify HumanDescription: explicitly map our 101-bone naming convention & clear any stray Jaw bone!
            HumanDescription hd = importer.humanDescription;
            if (hd.human != null && hd.human.Length > 0)
            {
                var boneMap = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase)
                {
                    { "Hips", "Hips" }, { "Spine", "Spine" }, { "Chest", "Chest" }, { "UpperChest", "UpperChest" },
                    { "Neck", "Neck" }, { "Head", "Head" }, { "LeftEye", "LeftEye" }, { "RightEye", "RightEye" },
                    { "LeftShoulder", "Shoulder_L" }, { "LeftUpperArm", "UpperArm_L" }, { "LeftLowerArm", "LowerArm_L" }, { "LeftHand", "Hand_L" },
                    { "RightShoulder", "Shoulder_R" }, { "RightUpperArm", "UpperArm_R" }, { "RightLowerArm", "LowerArm_R" }, { "RightHand", "Hand_R" },
                    { "LeftUpperLeg", "UpperLeg_L" }, { "LeftLowerLeg", "LowerLeg_L" }, { "LeftFoot", "Foot_L" }, { "LeftToes", "Toes_L" },
                    { "RightUpperLeg", "UpperLeg_R" }, { "RightLowerLeg", "LowerLeg_R" }, { "RightFoot", "Foot_R" }, { "RightToes", "Toes_R" },
                    { "Left Thumb Proximal", "ThumbProximal_L" }, { "Left Thumb Intermediate", "ThumbIntermediate_L" }, { "Left Thumb Distal", "ThumbDistal_L" },
                    { "Left Index Proximal", "IndexProximal_L" }, { "Left Index Intermediate", "IndexIntermediate_L" }, { "Left Index Distal", "IndexDistal_L" },
                    { "Left Middle Proximal", "MiddleProximal_L" }, { "Left Middle Intermediate", "MiddleIntermediate_L" }, { "Left Middle Distal", "MiddleDistal_L" },
                    { "Left Ring Proximal", "RingProximal_L" }, { "Left Ring Intermediate", "RingIntermediate_L" }, { "Left Ring Distal", "RingDistal_L" },
                    { "Left Little Proximal", "LittleProximal_L" }, { "Left Little Intermediate", "LittleIntermediate_L" }, { "Left Little Distal", "LittleDistal_L" },
                    { "Right Thumb Proximal", "ThumbProximal_R" }, { "Right Thumb Intermediate", "ThumbIntermediate_R" }, { "Right Thumb Distal", "ThumbDistal_R" },
                    { "Right Index Proximal", "IndexProximal_R" }, { "Right Index Intermediate", "IndexIntermediate_R" }, { "Right Index Distal", "IndexDistal_R" },
                    { "Right Middle Proximal", "MiddleProximal_R" }, { "Right Middle Intermediate", "MiddleIntermediate_R" }, { "Right Middle Distal", "MiddleDistal_R" },
                    { "Right Ring Proximal", "RingProximal_R" }, { "Right Ring Intermediate", "RingIntermediate_R" }, { "Right Ring Distal", "RingDistal_R" },
                    { "Right Little Proximal", "LittleProximal_R" }, { "Right Little Intermediate", "LittleIntermediate_R" }, { "Right Little Distal", "LittleDistal_R" },
                };

                var skelNames = new HashSet<string>(hd.skeleton.Select(s => s.name));
                if (skelNames.Contains("UpperArm_L") && skelNames.Contains("Hand_L"))
                {
                    var newHumans = new List<HumanBone>();
                    foreach (var kv in boneMap)
                    {
                        if (skelNames.Contains(kv.Value))
                        {
                            newHumans.Add(new HumanBone
                            {
                                humanName = kv.Key,
                                boneName = kv.Value,
                                limit = new HumanLimit { useDefaultValues = true }
                            });
                        }
                    }
                    hd.human = newHumans.ToArray();
                    importer.humanDescription = hd;
                    importer.SaveAndReimport();
                }
                else
                {
                    // For any generic custom FBX, just make sure Jaw is unmapped so VRChat Visemes work cleanly
                    var cleaned = hd.human.Where(h => h.humanName != "Jaw").ToArray();
                    if (cleaned.Length != hd.human.Length)
                    {
                        hd.human = cleaned;
                        importer.humanDescription = hd;
                        importer.SaveAndReimport();
                    }
                }
            }
        }

        // =====================================================================
        // STEP 2: EXPLICIT 9-TEXTURE BINDING & JAPANESE CEL ANIME SHADER SETUP
        // =====================================================================
        private Shader DetectAnimeShader()
        {
            return Shader.Find("lilToon")
                ?? Shader.Find(".poiyomi/Poiyomi Toon")
                ?? Shader.Find("VRM10/MToon10")
                ?? Shader.Find("VRM/MToon");
        }

        private string SetupAnimeMaterials(GameObject root, SkinnedMeshRenderer[] allSmrs, string fbxPath)
        {
            string workDir = GetWorkingFolder(fbxPath);
            string matDir = $"{workDir}/Materials";
            EnsureFolder(matDir);

            // Configure TextureImporter settings for all bundled PNGs
            var texLookup = new Dictionary<string, Texture2D>(StringComparer.OrdinalIgnoreCase);
            string[] texGuids = AssetDatabase.FindAssets("t:Texture2D", new[] { workDir });
            if (texGuids.Length == 0)
                texGuids = AssetDatabase.FindAssets("starlight t:Texture2D");

            foreach (string g in texGuids)
            {
                string p = AssetDatabase.GUIDToAssetPath(g);
                string fn = Path.GetFileNameWithoutExtension(p);
                var ti = AssetImporter.GetAtPath(p) as TextureImporter;
                if (ti != null)
                {
                    bool is4K = fn.IndexOf("4k", StringComparison.OrdinalIgnoreCase) >= 0;
                    bool isAlpha = fn.IndexOf("iris", StringComparison.OrdinalIgnoreCase) >= 0 ||
                                   fn.IndexOf("eyeline", StringComparison.OrdinalIgnoreCase) >= 0 ||
                                   fn.IndexOf("brow", StringComparison.OrdinalIgnoreCase) >= 0 ||
                                   fn.IndexOf("highlight", StringComparison.OrdinalIgnoreCase) >= 0;
                    bool dirty = false;
                    if (!ti.sRGBTexture) { ti.sRGBTexture = true; dirty = true; }
                    if (ti.alphaIsTransparency != isAlpha) { ti.alphaIsTransparency = isAlpha; dirty = true; }
                    int targetSize = is4K ? 4096 : 2048;
                    if (ti.maxTextureSize < targetSize) { ti.maxTextureSize = targetSize; dirty = true; }
                    if (dirty) ti.SaveAndReimport();
                }
                var t2d = AssetDatabase.LoadAssetAtPath<Texture2D>(p);
                if (t2d != null) texLookup[fn] = t2d;
            }

            Shader baseAnime = DetectAnimeShader();
            bool isLil = baseAnime != null && baseAnime.name.IndexOf("lilToon", StringComparison.OrdinalIgnoreCase) >= 0;
            Shader opaqueShader = baseAnime ?? Shader.Find("Standard");
            Shader outlineShader = isLil
                ? (Shader.Find("Hidden/lilToonOutline") ?? Shader.Find("lilToon/Outline") ?? opaqueShader)
                : opaqueShader;
            Shader transShader = isLil
                ? (Shader.Find("Hidden/lilToonTransparent") ?? Shader.Find("lilToon/Transparent") ?? opaqueShader)
                : opaqueShader;

            var matCache = new Dictionary<string, Material>();

            foreach (var smr in allSmrs)
            {
                Material[] mats = smr.sharedMaterials;
                bool changed = false;
                for (int i = 0; i < mats.Length; i++)
                {
                    Material src = mats[i];
                    if (src == null) continue;
                    string mname = src.name;
                    if (!matCache.TryGetValue(mname, out Material mat))
                    {
                        string matPath = $"{matDir}/{SanitizeName(mname)}.mat";
                        mat = AssetDatabase.LoadAssetAtPath<Material>(matPath);
                        if (mat == null)
                        {
                            mat = new Material(opaqueShader) { name = mname };
                            AssetDatabase.CreateAsset(mat, matPath);
                        }

                        // Classify material role
                        bool isAlphaDetail = mname.Contains("EyeIris") || mname.Contains("Eyeline") ||
                                             mname.Contains("Brow") || mname.Contains("Highlight");
                        bool isEyeWhite = mname.Contains("EyeWhite");
                        bool isMouth = mname.Contains("Mouth");
                        bool isFaceSkin = mname.Contains("Face_00_SKIN") || mname.Contains("Face_Skin");
                        bool isNeckSkin = mname.Contains("Neck_Skin");
                        bool isHair = mname.Contains("Hair");
                        bool isAhoge = mname.Contains("Ahoge");
                        bool isBodySkin = mname.Contains("Body_Skin");
                        bool useOutline = !isAlphaDetail && !isEyeWhite && !isMouth && !isNeckSkin && !isBodySkin;

                        mat.shader = isAlphaDetail ? transShader : (useOutline ? outlineShader : opaqueShader);

                        // Resolve exact texture by material name
                        Texture2D resolvedTex = ResolveTextureForMaterial(mname, texLookup, src.mainTexture as Texture2D);
                        if (resolvedTex != null && mat.HasProperty("_MainTex"))
                            mat.SetTexture("_MainTex", resolvedTex);

                        // Flat lavender color for procedural Ahoge mesh
                        if (mat.HasProperty("_Color"))
                        {
                            mat.SetColor("_Color", isAhoge
                                ? new Color(0.50f, 0.52f, 0.96f, 1f)
                                : Color.white);
                        }

                        // Cel-shading parameters (lilToon / Poiyomi / MToon)
                        if (mat.HasProperty("_UseShadow")) mat.SetFloat("_UseShadow", 1f);
                        if (mat.HasProperty("_ShadowStrength"))
                            mat.SetFloat("_ShadowStrength", (isFaceSkin || isNeckSkin || isAlphaDetail || isEyeWhite) ? 0.16f : 0.36f);
                        if (mat.HasProperty("_ShadowBorder")) mat.SetFloat("_ShadowBorder", 0.48f);
                        if (mat.HasProperty("_ShadowBlur")) mat.SetFloat("_ShadowBlur", (isFaceSkin || isNeckSkin) ? 0.14f : 0.06f);
                        if (mat.HasProperty("_ShadowColor"))
                        {
                            Color shCol = (isFaceSkin || isNeckSkin || isBodySkin)
                                ? new Color(0.95f, 0.84f, 0.87f, 1f)
                                : isHair
                                    ? new Color(0.80f, 0.76f, 0.96f, 1f)
                                    : new Color(0.76f, 0.74f, 0.92f, 1f);
                            mat.SetColor("_ShadowColor", shCol);
                        }
                        if (mat.HasProperty("_BackfaceForceShadow")) mat.SetFloat("_BackfaceForceShadow", 0f);
                        if (mat.HasProperty("_LightMinLimit")) mat.SetFloat("_LightMinLimit", 0.12f);

                        // Subtle anime rim light on Hair & Outfit
                        if ((isHair || mname.Contains("Outfit")) && mat.HasProperty("_UseRim"))
                        {
                            mat.SetFloat("_UseRim", 1f);
                            if (mat.HasProperty("_RimColor")) mat.SetColor("_RimColor", new Color(0.96f, 0.92f, 1.0f, 1f));
                            if (mat.HasProperty("_RimBorder")) mat.SetFloat("_RimBorder", 0.76f);
                            if (mat.HasProperty("_RimBlur")) mat.SetFloat("_RimBlur", 0.25f);
                        }

                        // Transparent alpha details (Iris / Eyeline / Brow / EyeHighlight)
                        if (isAlphaDetail)
                        {
                            if (isLil)
                            {
                                if (mat.HasProperty("_TransparentMode")) mat.SetFloat("_TransparentMode", 2f);
                                if (mat.HasProperty("_ZWrite")) mat.SetFloat("_ZWrite", 0f);
                                if (mat.HasProperty("_Cull")) mat.SetFloat("_Cull", 2f);
                                mat.renderQueue = mname.Contains("Highlight") ? 3003 :
                                                  mname.Contains("Eyeline") ? 3002 :
                                                  mname.Contains("Brow") ? 3002 : 3001;
                            }
                            else if (mat.shader.name == "Standard")
                            {
                                ConfigureStandardTransparent(mat);
                            }
                        }

                        // Crisp Japanese Anime Outlines (excluded on hands/body skin, neck, eyes & mouth!)
                        if (useOutline && mat.HasProperty("_UseOutline"))
                        {
                            mat.SetFloat("_UseOutline", 1f);
                            if (mat.HasProperty("_OutlineWidth"))
                                mat.SetFloat("_OutlineWidth", isFaceSkin ? 0.032f : 0.072f);
                            if (mat.HasProperty("_OutlineColor"))
                            {
                                Color outCol = isHair
                                    ? new Color(0.24f, 0.18f, 0.42f, 1f)
                                    : isFaceSkin
                                        ? new Color(0.58f, 0.38f, 0.38f, 1f)
                                        : new Color(0.16f, 0.13f, 0.30f, 1f);
                                mat.SetColor("_OutlineColor", outCol);
                            }
                        }
                        else if (mat.HasProperty("_UseOutline"))
                        {
                            mat.SetFloat("_UseOutline", 0f);
                        }

                        EditorUtility.SetDirty(mat);
                        matCache[mname] = mat;
                    }

                    mats[i] = mat;
                    changed = true;
                }
                if (changed) smr.sharedMaterials = mats;
            }

            return baseAnime != null ? baseAnime.name : "Standard (建议后续安装 lilToon 后点刷新材质)";
        }

        private Texture2D ResolveTextureForMaterial(string mname, Dictionary<string, Texture2D> texLookup, Texture2D fallback)
        {
            string wanted = null;
            if (mname.Contains("Body_Skin") || mname.Contains("Mat_Hair") || mname.Contains("Outfit"))
                wanted = "starlight_catgirl_cel_4k";
            else if (mname.Contains("Face_00_SKIN"))
                wanted = "vroid_face_skin_starlight";
            else if (mname.Contains("EyeIris"))
                wanted = "vroid_eye_iris_starlight";
            else if (mname.Contains("EyeWhite"))
                wanted = "vroid_eyewhite_starlight";
            else if (mname.Contains("Eyeline"))
                wanted = "vroid_eyeline_starlight";
            else if (mname.Contains("Brow"))
                wanted = "vroid_brow_starlight";
            else if (mname.Contains("Mouth"))
                wanted = "vroid_mouth_starlight";
            else if (mname.Contains("Neck_Skin"))
                wanted = "vroid_neck_skin_starlight";
            else if (mname.Contains("Highlight"))
                wanted = "vroid_eye_highlight_starlight";

            if (wanted != null && texLookup.TryGetValue(wanted, out Texture2D hit))
                return hit;
            return fallback;
        }

        private static void ConfigureStandardTransparent(Material mat)
        {
            mat.SetFloat("_Mode", 2f);
            mat.SetInt("_SrcBlend", (int)UnityEngine.Rendering.BlendMode.SrcAlpha);
            mat.SetInt("_DstBlend", (int)UnityEngine.Rendering.BlendMode.OneMinusSrcAlpha);
            mat.SetInt("_ZWrite", 0);
            mat.DisableKeyword("_ALPHATEST_ON");
            mat.EnableKeyword("_ALPHABLEND_ON");
            mat.DisableKeyword("_ALPHAPREMULTIPLY_ON");
            mat.renderQueue = 3000;
        }

        // =====================================================================
        // STEP 3: UNIFIED BOUNDS & LIGHT PROBE ANCHOR OVERRIDE
        // =====================================================================
        private void SetupUnifiedBoundsAndAnchor(GameObject root, SkinnedMeshRenderer[] allSmrs)
        {
            Transform anchor = FindChildRecursive(root.transform, "Chest")
                            ?? FindChildRecursive(root.transform, "Spine")
                            ?? root.transform;
            Bounds unified = new Bounds(new Vector3(0f, 0.85f, 0f), new Vector3(2.2f, 2.2f, 2.2f));
            foreach (var smr in allSmrs)
            {
                smr.probeAnchor = anchor;
                smr.localBounds = unified;
                smr.updateWhenOffscreen = false;
            }
        }

        // =====================================================================
        // STEP 4: AUTO-GENERATED FX ANIMATOR CONTROLLER & VRCHAT RADIAL MENU
        // =====================================================================
        private AnimatorController BuildFxAnimatorController(GameObject root, SkinnedMeshRenderer faceSmr, string fxDir)
        {
            string ctrlPath = $"{fxDir}/StarlightCatgirl_FX.controller";
            if (AssetDatabase.LoadAssetAtPath<AnimatorController>(ctrlPath) != null)
                AssetDatabase.DeleteAsset(ctrlPath);

            AnimatorController ctrl = AnimatorController.CreateAnimatorControllerAtPath(ctrlPath);
            ctrl.AddParameter("ExprIndex", AnimatorControllerParameterType.Int);

            string facePath = AnimationUtility.CalculateTransformPath(faceSmr.transform, root.transform);
            Mesh fm = faceSmr.sharedMesh;
            var allExprShapes = new[] { "Happy", "Wink_L", "Wink_R", "CatFang" }
                .Where(n => fm != null && fm.GetBlendShapeIndex(n) >= 0)
                .ToArray();

            AnimationClip CreateExprClip(string clipName, params string[] activeShapes)
            {
                string clipPath = $"{fxDir}/{clipName}.anim";
                AnimationClip clip = new AnimationClip { name = clipName };
                foreach (string sh in allExprShapes)
                {
                    float val = activeShapes.Contains(sh) ? 100f : 0f;
                    var binding = EditorCurveBinding.FloatCurve(facePath, typeof(SkinnedMeshRenderer), "blendShape." + sh);
                    AnimationUtility.SetEditorCurve(clip, binding, AnimationCurve.Constant(0f, 0.05f, val));
                }
                if (AssetDatabase.LoadAssetAtPath<AnimationClip>(clipPath) != null)
                    AssetDatabase.DeleteAsset(clipPath);
                AssetDatabase.CreateAsset(clip, clipPath);
                return clip;
            }

            var clipReset   = CreateExprClip("Expr_Reset");
            var clipHappy   = CreateExprClip("Expr_Happy", "Happy");
            var clipWinkL   = CreateExprClip("Expr_WinkL", "Wink_L");
            var clipWinkR   = CreateExprClip("Expr_WinkR", "Wink_R");
            var clipCatFang = CreateExprClip("Expr_CatFang", "CatFang");

            var layer = ctrl.layers[0];
            layer.name = "Starlight_Expressions";
            layer.defaultWeight = 1f;
            var sm = layer.stateMachine;

            var stIdle    = sm.AddState("Idle_Reset");   stIdle.motion = clipReset;     stIdle.writeDefaultValues = false;
            var stHappy   = sm.AddState("Happy");        stHappy.motion = clipHappy;    stHappy.writeDefaultValues = false;
            var stWinkL   = sm.AddState("Wink_L");       stWinkL.motion = clipWinkL;    stWinkL.writeDefaultValues = false;
            var stWinkR   = sm.AddState("Wink_R");       stWinkR.motion = clipWinkR;    stWinkR.writeDefaultValues = false;
            var stCatFang = sm.AddState("CatFang");      stCatFang.motion = clipCatFang; stCatFang.writeDefaultValues = false;
            sm.defaultState = stIdle;

            void AddAnyToState(AnimatorState target, int idx)
            {
                var tr = sm.AddAnyStateTransition(target);
                tr.canTransitionToSelf = false;
                tr.hasExitTime = false;
                tr.duration = 0.08f;
                tr.AddCondition(AnimatorConditionMode.Equals, idx, "ExprIndex");
            }

            AddAnyToState(stIdle, 0);
            AddAnyToState(stHappy, 1);
            AddAnyToState(stWinkL, 2);
            AddAnyToState(stWinkR, 3);
            AddAnyToState(stCatFang, 4);

            EditorUtility.SetDirty(ctrl);
            return ctrl;
        }

        private void BuildVrcExpressionsAssets(string fxDir, out UnityEngine.Object menuObj, out UnityEngine.Object paramsObj)
        {
            menuObj = null;
            paramsObj = null;

            Type menuType = FindType("VRC.SDK3.Avatars.ScriptableObjects.VRCExpressionsMenu");
            Type paramsType = FindType("VRC.SDK3.Avatars.ScriptableObjects.VRCExpressionParameters");
            if (menuType == null || paramsType == null) return;

            // 1. VRCExpressionParameters
            string pPath = $"{fxDir}/StarlightCatgirl_Parameters.asset";
            if (AssetDatabase.LoadAssetAtPath<UnityEngine.Object>(pPath) != null)
                AssetDatabase.DeleteAsset(pPath);
            ScriptableObject pAsset = ScriptableObject.CreateInstance(paramsType);
            Type paramItemType = paramsType.GetNestedType("Parameter");
            if (paramItemType != null)
            {
                Array arr = Array.CreateInstance(paramItemType, 1);
                object item = Activator.CreateInstance(paramItemType);
                SetField(item, "name", "ExprIndex");
                SetField(item, "valueType", 0); // Int = 0
                SetField(item, "defaultValue", 0f);
                SetField(item, "saved", true);
                SetField(item, "networkSynced", true);
                arr.SetValue(item, 0);
                SetField(pAsset, "parameters", arr);
            }
            AssetDatabase.CreateAsset(pAsset, pPath);
            EditorUtility.SetDirty(pAsset);
            paramsObj = pAsset;

            // 2. VRCExpressionsMenu
            string mPath = $"{fxDir}/StarlightCatgirl_Menu.asset";
            if (AssetDatabase.LoadAssetAtPath<UnityEngine.Object>(mPath) != null)
                AssetDatabase.DeleteAsset(mPath);
            ScriptableObject mAsset = ScriptableObject.CreateInstance(menuType);
            Type ctrlItemType = menuType.GetNestedType("Control");
            if (ctrlItemType != null)
            {
                Type ctrlParamType = ctrlItemType.GetNestedType("Parameter");
                FieldInfo fControls = menuType.GetField("controls", BindingFlags.Public | BindingFlags.Instance);
                IList list = fControls?.GetValue(mAsset) as IList;
                if (list == null && fControls != null)
                {
                    list = (IList)Activator.CreateInstance(typeof(List<>).MakeGenericType(ctrlItemType));
                    fControls.SetValue(mAsset, list);
                }

                var items = new (string label, float val)[]
                {
                    ("开心笑脸 Happy", 1f),
                    ("左眼眨眼 Wink L", 2f),
                    ("右眼眨眼 Wink R", 3f),
                    ("小虎牙 CatFang", 4f),
                };
                foreach (var it in items)
                {
                    object c = Activator.CreateInstance(ctrlItemType);
                    SetField(c, "name", it.label);
                    SetField(c, "type", 102); // Toggle = 102
                    SetField(c, "value", it.val);
                    if (ctrlParamType != null)
                    {
                        object cp = Activator.CreateInstance(ctrlParamType);
                        SetField(cp, "name", "ExprIndex");
                        SetField(c, "parameter", cp);
                    }
                    list?.Add(c);
                }
            }
            AssetDatabase.CreateAsset(mAsset, mPath);
            EditorUtility.SetDirty(mAsset);
            menuObj = mAsset;
        }

        // =====================================================================
        // STEP 5: VRC AVATAR DESCRIPTOR + 15 VISEMES + EYE-LOOK & AUTO-BLINK
        // =====================================================================
        private bool ConfigureAvatarDescriptor(
            GameObject root, SkinnedMeshRenderer faceSmr,
            AnimatorController fxController, UnityEngine.Object vrcMenu, UnityEngine.Object vrcParams)
        {
            Type descType = FindType("VRC.SDK3.Avatars.Components.VRCAvatarDescriptor");
            if (descType == null) return false;

            Component desc = root.GetComponent(descType) ?? root.AddComponent(descType);
            SetField(desc, "ViewPosition", _viewPosition);
            SetField(desc, "lipSync", 3); // VisemeBlendShape = 3

            if (faceSmr != null)
            {
                SetField(desc, "VisemeSkinnedMesh", faceSmr);
                SetField(desc, "VisemeBlendShapes", new string[]
                {
                    "vrc.v_sil", "vrc.v_pp", "vrc.v_ff", "vrc.v_th", "vrc.v_dd",
                    "vrc.v_kk",  "vrc.v_ch", "vrc.v_ss", "vrc.v_nn", "vrc.v_rr",
                    "vrc.v_aa",  "vrc.v_e",  "vrc.v_ih", "vrc.v_oh", "vrc.v_ou"
                });
            }

            // Configure Eye-Look (LeftEye, RightEye + BlendShape Blink)
            if (_optEyeLook)
            {
                SetField(desc, "enableEyeLook", true);
                FieldInfo fEye = descType.GetField("customEyeLookSettings", BindingFlags.Public | BindingFlags.Instance);
                if (fEye != null)
                {
                    object eyeSettings = fEye.GetValue(desc);
                    Transform leftEye = FindChildRecursive(root.transform, "LeftEye");
                    Transform rightEye = FindChildRecursive(root.transform, "RightEye");
                    if (leftEye != null) SetStructField(ref eyeSettings, "leftEye", leftEye);
                    if (rightEye != null) SetStructField(ref eyeSettings, "rightEye", rightEye);

                    // Natural anime eye movement angles
                    SetNestedRotationState(ref eyeSettings, "eyesLookingStraight", Quaternion.identity);
                    SetNestedRotationState(ref eyeSettings, "eyesLookingUp", Quaternion.Euler(-12f, 0f, 0f));
                    SetNestedRotationState(ref eyeSettings, "eyesLookingDown", Quaternion.Euler(14f, 0f, 0f));
                    SetNestedRotationState(ref eyeSettings, "eyesLookingLeft", Quaternion.Euler(0f, -18f, 0f));
                    SetNestedRotationState(ref eyeSettings, "eyesLookingRight", Quaternion.Euler(0f, 18f, 0f));

                    // Eyelid Auto-Blink via Blendshape "Blink"
                    if (faceSmr != null && faceSmr.sharedMesh != null)
                    {
                        int blinkIdx = faceSmr.sharedMesh.GetBlendShapeIndex("Blink");
                        if (blinkIdx < 0) blinkIdx = faceSmr.sharedMesh.GetBlendShapeIndex("Face_Blendshape.Fcl_EYE_Close");
                        if (blinkIdx >= 0)
                        {
                            SetStructField(ref eyeSettings, "eyelidType", 2); // EyelidType.Blendshapes = 2
                            SetStructField(ref eyeSettings, "eyelidsSkinnedMesh", faceSmr);
                            SetStructField(ref eyeSettings, "eyelidsBlendshapes", new int[] { blinkIdx, -1, -1 });
                        }
                    }

                    fEye.SetValue(desc, eyeSettings);
                }
            }

            // Bind FX Animator Controller to Playable Layers
            if (fxController != null)
            {
                SetField(desc, "customizeAnimationLayers", true);
                FieldInfo fBase = descType.GetField("baseAnimationLayers", BindingFlags.Public | BindingFlags.Instance);
                if (fBase != null && fBase.GetValue(desc) is Array layers && layers.Length > 0)
                {
                    for (int i = 0; i < layers.Length; i++)
                    {
                        object layerStruct = layers.GetValue(i);
                        FieldInfo fType = layerStruct.GetType().GetField("type", BindingFlags.Public | BindingFlags.Instance);
                        if (fType != null && Convert.ToInt32(fType.GetValue(layerStruct)) == 5) // AnimLayerType.FX = 5
                        {
                            SetStructField(ref layerStruct, "isDefault", false);
                            SetStructField(ref layerStruct, "animatorController", (RuntimeAnimatorController)fxController);
                            layers.SetValue(layerStruct, i);
                            break;
                        }
                    }
                    fBase.SetValue(desc, layers);
                }
            }

            // Bind Expressions Menu & Parameters
            if (vrcMenu != null && vrcParams != null)
            {
                SetField(desc, "customExpressions", true);
                SetField(desc, "expressionsMenu", vrcMenu);
                SetField(desc, "expressionParameters", vrcParams);
            }

            EditorUtility.SetDirty(desc);
            return true;
        }

        private void SetNestedRotationState(ref object eyeSettings, string fieldName, Quaternion rot)
        {
            FieldInfo f = eyeSettings.GetType().GetField(fieldName, BindingFlags.Public | BindingFlags.Instance);
            if (f == null) return;
            object st = f.GetValue(eyeSettings);
            SetStructField(ref st, "linked", true);
            SetStructField(ref st, "left", rot);
            SetStructField(ref st, "right", rot);
            f.SetValue(eyeSettings, st);
        }

        // =====================================================================
        // STEP 6: 18 TUNED VRC PHYSBONES + ANTI-CLIPPING COLLIDERS
        // =====================================================================
        private void ConfigurePhysBonesAndColliders(GameObject root, bool addColliders, out int addedPb, out int addedCol)
        {
            addedPb = 0;
            addedCol = 0;
            Type pbType = FindType("VRC.SDK3.Dynamics.PhysBone.Components.VRCPhysBone");
            if (pbType == null) return;

            // Remove existing PhysBones if re-running so no duplicates stack up
            foreach (var old in root.GetComponentsInChildren(pbType, true))
                UnityEngine.Object.DestroyImmediate(old);

            var hairColliders = new List<Component>();
            var skirtColliders = new List<Component>();

            Type colType = FindType("VRC.SDK3.Dynamics.PhysBone.Components.VRCPhysBoneCollider");
            if (addColliders && colType != null)
            {
                foreach (var old in root.GetComponentsInChildren(colType, true))
                    UnityEngine.Object.DestroyImmediate(old);

                Component AddCol(string boneName, int shapeType, float radius, float height, Vector3 pos)
                {
                    Transform t = FindChildRecursive(root.transform, boneName);
                    if (t == null) return null;
                    Component c = t.gameObject.AddComponent(colType);
                    SetField(c, "rootTransform", t);
                    SetField(c, "shapeType", shapeType); // 0=Sphere, 1=Capsule
                    SetField(c, "radius", radius);
                    SetField(c, "height", height);
                    SetField(c, "position", pos);
                    return c;
                }

                var headCol = AddCol("Head", 0, 0.088f, 0f, new Vector3(0f, 0.09f, 0.005f));
                var chestCol = AddCol("UpperChest", 1, 0.095f, 0.22f, new Vector3(0f, 0.03f, 0.01f));
                var handL = AddCol("Hand_L", 0, 0.045f, 0f, new Vector3(0f, 0.03f, 0f));
                var handR = AddCol("Hand_R", 0, 0.045f, 0f, new Vector3(0f, 0.03f, 0f));
                var legL = AddCol("UpperLeg_L", 1, 0.068f, 0.34f, new Vector3(0f, 0.14f, 0f));
                var legR = AddCol("UpperLeg_R", 1, 0.068f, 0.34f, new Vector3(0f, 0.14f, 0f));

                foreach (var c in new[] { headCol, chestCol, handL, handR })
                    if (c != null) { hairColliders.Add(c); addedCol++; }
                foreach (var c in new[] { legL, legR })
                    if (c != null) { skirtColliders.Add(c); addedCol++; }
                foreach (var c in new[] { handL, handR })
                    if (c != null) skirtColliders.Add(c);
            }

            var chains = new (string bone, float pull, float spring, float immob, float grav, float radius, string group)[]
            {
                // Firm cute cat ears (interactive petting, NOT jelly!)
                ("CatEar_L_01",     0.48f, 0.22f, 0.58f,  0.00f, 0.025f, "ear"),
                ("CatEar_R_01",     0.48f, 0.22f, 0.58f,  0.00f, 0.025f, "ear"),
                // Fluffy expressive cat tail
                ("Tail_01",         0.20f, 0.35f, 0.25f,  0.05f, 0.040f, "tail"),
                // Flowing anime back & side hair
                ("Hair_Back_C_01",  0.18f, 0.30f, 0.20f,  0.08f, 0.030f, "hair"),
                ("Hair_Back_L_01",  0.18f, 0.30f, 0.20f,  0.08f, 0.030f, "hair"),
                ("Hair_Back_R_01",  0.18f, 0.30f, 0.20f,  0.08f, 0.030f, "hair"),
                ("Hair_Side_L_01",  0.26f, 0.24f, 0.32f,  0.05f, 0.022f, "hair"),
                ("Hair_Side_R_01",  0.26f, 0.24f, 0.32f,  0.05f, 0.022f, "hair"),
                ("Hair_Bun_L",      0.52f, 0.20f, 0.68f,  0.00f, 0.030f, "ear"),
                ("Hair_Bun_R",      0.52f, 0.20f, 0.68f,  0.00f, 0.030f, "ear"),
                // Skirt, ribbons & wide sleeves
                ("Skirt_Front_01",  0.30f, 0.22f, 0.35f,  0.06f, 0.025f, "skirt"),
                ("Skirt_Back_01",   0.30f, 0.22f, 0.35f,  0.06f, 0.025f, "skirt"),
                ("Skirt_L_01",      0.30f, 0.22f, 0.35f,  0.06f, 0.025f, "skirt"),
                ("Skirt_R_01",      0.30f, 0.22f, 0.35f,  0.06f, 0.025f, "skirt"),
                ("Ribbon_L_01",     0.15f, 0.35f, 0.15f,  0.12f, 0.020f, "skirt"),
                ("Ribbon_R_01",     0.15f, 0.35f, 0.15f,  0.12f, 0.020f, "skirt"),
                ("Sleeve_L_01",     0.25f, 0.22f, 0.35f,  0.08f, 0.025f, "sleeve"),
                ("Sleeve_R_01",     0.25f, 0.22f, 0.35f,  0.08f, 0.025f, "sleeve"),
            };

            foreach (var c in chains)
            {
                Transform t = FindChildRecursive(root.transform, c.bone);
                if (t == null) continue;
                Component pb = t.gameObject.AddComponent(pbType);
                SetField(pb, "rootTransform", t);
                SetField(pb, "pull", c.pull);
                SetField(pb, "spring", c.spring);
                SetField(pb, "immobile", c.immob);
                SetField(pb, "gravity", c.grav);
                SetField(pb, "radius", c.radius);
                SetField(pb, "allowGrabbing", 1); // True (works for both AdvancedBool enum & bool)
                SetField(pb, "allowPosing", 1);

                var colsToAttach = c.group == "hair" ? hairColliders : (c.group == "skirt" ? skirtColliders : null);
                if (colsToAttach != null && colsToAttach.Count > 0)
                {
                    FieldInfo fCols = pbType.GetField("colliders", BindingFlags.Public | BindingFlags.Instance);
                    if (fCols != null)
                    {
                        IList colList = fCols.GetValue(pb) as IList;
                        if (colList == null && !fCols.FieldType.IsAbstract)
                        {
                            colList = (IList)Activator.CreateInstance(fCols.FieldType);
                            fCols.SetValue(pb, colList);
                        }
                        if (colList != null)
                        {
                            foreach (var col in colsToAttach) colList.Add(col);
                        }
                    }
                }
                addedPb++;
            }
        }

        // =====================================================================
        // HELPERS
        // =====================================================================
        private static SkinnedMeshRenderer FindFaceSkinnedMesh(SkinnedMeshRenderer[] allSmrs)
        {
            foreach (var s in allSmrs)
                if (s.name.Contains("Face") || (s.sharedMesh != null && s.sharedMesh.blendShapeCount > 10))
                    return s;
            return allSmrs.Length > 0 ? allSmrs[0] : null;
        }

        private static string GetWorkingFolder(string fbxPath)
        {
            string dir = Path.GetDirectoryName(fbxPath)?.Replace("\\", "/");
            if (string.IsNullOrEmpty(dir) || dir == "Assets") return DefaultRootFolder;
            return dir;
        }

        private static void EnsureFolder(string assetPath)
        {
            string[] parts = assetPath.Replace("\\", "/").Split('/');
            string cur = parts[0];
            for (int i = 1; i < parts.Length; i++)
            {
                string next = cur + "/" + parts[i];
                if (!AssetDatabase.IsValidFolder(next))
                    AssetDatabase.CreateFolder(cur, parts[i]);
                cur = next;
            }
        }

        private static string SanitizeName(string s)
        {
            foreach (char c in Path.GetInvalidFileNameChars()) s = s.Replace(c, '_');
            return s.Trim();
        }

        private static Type FindType(string fullName)
        {
            foreach (Assembly asm in AppDomain.CurrentDomain.GetAssemblies())
            {
                Type t = asm.GetType(fullName);
                if (t != null) return t;
            }
            return null;
        }

        private static void SetField(object obj, string name, object val)
        {
            if (obj == null) return;
            FieldInfo f = obj.GetType().GetField(name, BindingFlags.Public | BindingFlags.NonPublic | BindingFlags.Instance);
            if (f == null) return;
            if (f.FieldType.IsEnum && val is int iv)
                f.SetValue(obj, Enum.ToObject(f.FieldType, iv));
            else if (f.FieldType == typeof(bool) && val is int bv)
                f.SetValue(obj, bv != 0);
            else if (val == null || f.FieldType.IsAssignableFrom(val.GetType()))
                f.SetValue(obj, val);
        }

        private static void SetStructField(ref object boxedStruct, string name, object val)
        {
            if (boxedStruct == null) return;
            FieldInfo f = boxedStruct.GetType().GetField(name, BindingFlags.Public | BindingFlags.NonPublic | BindingFlags.Instance);
            if (f == null) return;
            if (f.FieldType.IsEnum && val is int iv)
                f.SetValue(boxedStruct, Enum.ToObject(f.FieldType, iv));
            else if (f.FieldType == typeof(bool) && val is int bv)
                f.SetValue(boxedStruct, bv != 0);
            else if (val == null || f.FieldType.IsAssignableFrom(val.GetType()))
                f.SetValue(boxedStruct, val);
        }

        private static Transform FindChildRecursive(Transform parent, string name)
        {
            if (parent.name == name) return parent;
            foreach (Transform child in parent)
            {
                Transform res = FindChildRecursive(child, name);
                if (res != null) return res;
            }
            return null;
        }
    }
}
#endif
