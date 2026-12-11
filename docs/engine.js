/**
 * Starlight Catgirl — WebGL2 2D Triangle-Mesh Live2D Studio Engine (v2 Pro Face + Webcam Mocap)
 * ============================================================================================
 * Renders 51 2K Nano Banana 3 RGBA layers on deformable 2D triangle meshes with:
 *  - Unified 2.5D Spherical Head Projection (zero ear/crown split, cohesive cheek turn)
 *  - WebGL2 Stencil-Buffer Eye Clipping Masks (pixel-traced sclera + untouched jewel irises)
 *  - Dynamic Forehead Bang Shadow + Dynamic Chin/Neck Shadow + Unified Hair Crown Cap
 *  - 12-Chain Damped-Harmonic Spring Physics + Headpat Star Sparkle Burst
 *  - Full MediaPipe 52-Blendshape Webcam Face Capture Integration (Yaw/Pitch/Roll, L/R Wink,
 *    Gaze, Independent L/R Brows, Vowel Lip-Sync, Cheek Puff)
 */

(() => {
  "use strict";

  // ---------------------------------------------------------------------------
  // 1. Live2D Standard Parameter Definitions & Presets
  // ---------------------------------------------------------------------------
  const PARAM_DEFS = [
    { id: "ParamAngleX",      label: "AngleX (转头左右)",   min: -30, max: 30,  def: 0,    step: 0.5 },
    { id: "ParamAngleY",      label: "AngleY (抬头低头)",   min: -30, max: 30,  def: 0,    step: 0.5 },
    { id: "ParamAngleZ",      label: "AngleZ (歪头倾角)",   min: -30, max: 30,  def: 0,    step: 0.5 },
    { id: "ParamBodyAngleX",  label: "BodyX (身体左右)",    min: -10, max: 10,  def: 0,    step: 0.2 },
    { id: "ParamBodyAngleZ",  label: "BodyZ (身体倾斜)",    min: -10, max: 10,  def: 0,    step: 0.2 },
    { id: "ParamEyeROpen",    label: "EyeROpen (粉眼开合)", min: 0,   max: 1.2, def: 1,    step: 0.02 },
    { id: "ParamEyeLOpen",    label: "EyeLOpen (金眼开合)", min: 0,   max: 1.2, def: 1,    step: 0.02 },
    { id: "ParamEyeSmile",    label: "EyeSmile (弯眼笑)",   min: 0,   max: 1,   def: 0,    step: 0.02 },
    { id: "ParamEyeBallX",    label: "EyeBallX (视线左右)", min: -1,  max: 1,   def: 0,    step: 0.02 },
    { id: "ParamEyeBallY",    label: "EyeBallY (视线上下)", min: -1,  max: 1,   def: 0,    step: 0.02 },
    { id: "ParamBrowRY",      label: "BrowRY (右眉高低)",   min: -1,  max: 1,   def: 0,    step: 0.02 },
    { id: "ParamBrowLY",      label: "BrowLY (左眉高低)",   min: -1,  max: 1,   def: 0,    step: 0.02 },
    { id: "ParamMouthOpenY",  label: "MouthOpen (张口度)",  min: 0,   max: 1,   def: 0,    step: 0.02 },
    { id: "ParamMouthForm",   label: "MouthForm (嘴型宽窄)",min: -1,  max: 1,   def: 0,    step: 0.02 },
    { id: "ParamCatMouth",    label: "CatMouth (猫猫嘴:3)", min: 0,   max: 1,   def: 0,    step: 0.05 },
    { id: "ParamCheekPuff",   label: "CheekPuff (鼓腮)",    min: 0,   max: 1,   def: 0,    step: 0.02 },
    { id: "ParamBlush",       label: "Blush (害羞脸红)",    min: 0,   max: 1,   def: 0.12, step: 0.02 },
    { id: "ParamBreath",      label: "Breath (呼吸周期)",   min: 0,   max: 1,   def: 0.5,  step: 0.02 },
  ];

  const EXPRESSIONS = {
    default:   { eyeROpen: 1.0,  eyeLOpen: 1.0,  eyeSmile: 0.0, browRY: 0.0,   browLY: 0.0,   mouthOpen: 0.0,  mouthForm: 0.1,  catMouth: 0.0, cheekPuff: 0.0, blush: 0.12 },
    happy:     { eyeROpen: 0.0,  eyeLOpen: 0.0,  eyeSmile: 1.0, browRY: 0.35,  browLY: 0.35,  mouthOpen: 0.52, mouthForm: 0.65, catMouth: 0.0, cheekPuff: 0.0, blush: 0.55 },
    shy:       { eyeROpen: 0.85, eyeLOpen: 0.85, eyeSmile: 0.08,browRY: -0.35, browLY: -0.35, mouthOpen: 0.0,  mouthForm: -0.2, catMouth: 0.0, cheekPuff: 0.0, blush: 1.0  },
    cat:       { eyeROpen: 0.94, eyeLOpen: 0.94, eyeSmile: 0.1, browRY: 0.25,  browLY: 0.25,  mouthOpen: 0.0,  mouthForm: 0.35, catMouth: 1.0, cheekPuff: 0.0, blush: 0.32 },
    surprised: { eyeROpen: 1.15, eyeLOpen: 1.15, eyeSmile: 0.0, browRY: 0.82,  browLY: 0.82,  mouthOpen: 0.85, mouthForm: -0.45,catMouth: 0.0, cheekPuff: 0.0, blush: 0.22 },
    sleepy:    { eyeROpen: 0.40, eyeLOpen: 0.40, eyeSmile: 0.0, browRY: -0.48, browLY: -0.48, mouthOpen: 0.14, mouthForm: -0.3, catMouth: 0.0, cheekPuff: 0.0, blush: 0.30 },
    winkR:     { eyeROpen: 0.0,  eyeLOpen: 1.02, eyeSmile: 0.0, browRY: 0.15,  browLY: 0.40,  mouthOpen: 0.0,  mouthForm: 0.5,  catMouth: 1.0, cheekPuff: 0.0, blush: 0.45 },
    puff:      { eyeROpen: 0.90, eyeLOpen: 0.90, eyeSmile: 0.0, browRY: -0.55, browLY: -0.55, mouthOpen: 0.0,  mouthForm: -0.75,catMouth: 0.0, cheekPuff: 1.0, blush: 0.72 },
  };

  // ---------------------------------------------------------------------------
  // 2. Damped Harmonic Spring Helper
  // ---------------------------------------------------------------------------
  class Spring {
    constructor(stiffness = 110, damping = 12, initial = 0) {
      this.k = stiffness;
      this.c = damping;
      this.x = initial;
      this.v = 0;
    }
    step(target, impulse, dt) {
      this.v += impulse;
      const acc = -this.k * (this.x - target) - this.c * this.v;
      this.v += acc * dt;
      this.x += this.v * dt;
      if (this.x > 3.2) { this.x = 3.2; this.v *= 0.3; }
      if (this.x < -3.2) { this.x = -3.2; this.v *= 0.3; }
      return this.x;
    }
  }

  // ---------------------------------------------------------------------------
  // 3. WebGL2 Shaders
  // ---------------------------------------------------------------------------
  const VS_TEX = `#version 300 es
    precision highp float;
    layout(location = 0) in vec2 a_pos;
    layout(location = 1) in vec2 a_uv;
    out vec2 v_uv;
    void main() {
      gl_Position = vec4(a_pos, 0.0, 1.0);
      v_uv = a_uv;
    }
  `;

  const FS_TEX = `#version 300 es
    precision highp float;
    in vec2 v_uv;
    uniform sampler2D u_tex;
    uniform float u_opacity;
    uniform float u_maskMode;
    out vec4 outColor;
    void main() {
      vec4 c = texture(u_tex, v_uv);
      if (u_maskMode > 0.5) {
        if (c.a < 0.28) discard;
        outColor = vec4(0.0);
        return;
      }
      outColor = c * u_opacity;
    }
  `;

  const VS_WIRE = `#version 300 es
    precision highp float;
    layout(location = 0) in vec2 a_pos;
    void main() {
      gl_Position = vec4(a_pos, 0.0, 1.0);
    }
  `;

  const FS_WIRE = `#version 300 es
    precision highp float;
    uniform vec4 u_color;
    out vec4 outColor;
    void main() {
      outColor = u_color;
    }
  `;

  function compileShader(gl, type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  }

  function createProgram(gl, vsSrc, fsSrc) {
    const p = gl.createProgram();
    gl.attachShader(p, compileShader(gl, gl.VERTEX_SHADER, vsSrc));
    gl.attachShader(p, compileShader(gl, gl.FRAGMENT_SHADER, fsSrc));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    return p;
  }

  // ---------------------------------------------------------------------------
  // 4. Engine State
  // ---------------------------------------------------------------------------
  const canvas = document.getElementById("live2d-canvas");
  const bgCanvas = document.getElementById("bg-stars-canvas");
  const stageWrap = document.getElementById("stage-wrap");

  const gl = canvas.getContext("webgl2", {
    alpha: true,
    antialias: true,
    stencil: true,
    premultipliedAlpha: true,
    preserveDrawingBuffer: true,
  });

  if (!gl) {
    document.getElementById("loader-text").textContent = "您的浏览器不支持 WebGL2，请使用新版 Chrome / Edge。";
    return;
  }

  const progTex = createProgram(gl, VS_TEX, FS_TEX);
  const progWire = createProgram(gl, VS_WIRE, FS_WIRE);

  const uTexLoc = gl.getUniformLocation(progTex, "u_tex");
  const uOpacityLoc = gl.getUniformLocation(progTex, "u_opacity");
  const uMaskModeLoc = gl.getUniformLocation(progTex, "u_maskMode");
  const uWireColorLoc = gl.getUniformLocation(progWire, "u_color");

  const state = {
    manifest: null,
    layers: [],
    layerById: new Map(),
    params: {},
    targetExpr: { ...EXPRESSIONS.default },
    currentExpr: { ...EXPRESSIONS.default },
    activeExprName: "default",

    // Modes
    tracking: true,
    manualParams: false,
    idleMotion: true,
    autoBlink: true,
    danceMode: false,
    demoTalk: false,
    starsFX: true,
    wireframe: false,
    physicsStrength: 1.0,
    windStrength: 0.45,
    soloLayerId: null,
    userVisible: new Map(),
    faceTracker: null,

    // Camera
    cam: { zoom: 0.94, panX: 0, panY: 0 },
    camTarget: { zoom: 0.94, panX: 0, panY: 0 },

    // Pointer tracking
    mouseNX: 0,
    mouseNY: 0,
    smoothMouseX: 0,
    smoothMouseY: 0,
    dragging: false,
    dragStartX: 0,
    dragStartY: 0,
    dragCamX: 0,
    dragCamY: 0,
    pointerDownTime: 0,

    // Timers & events
    time: 0,
    blinkTimer: 2.6,
    blinkPhase: 0,
    blinkActive: false,
    blinkDouble: false,
    earTwitchTimer: 4.5,
    earTwitchSide: 1,
    earTwitchVal: 0,
    headpatTimer: 0,

    // Previous angles for physics
    prevAngleX: 0,
    prevAngleY: 0,
    prevAngleZ: 0,
    prevBodyX: 0,
    prevBodyZ: 0,

    springs: {
      ahoge:      new Spring(165, 8.5),
      bangsC:     new Spring(120, 9.8),
      bangsL:     new Spring(112, 9.4),
      bangsR:     new Spring(112, 9.4),
      sideHairL1: new Spring(78,  7.5),
      sideHairL2: new Spring(52,  6.2),
      sideHairR1: new Spring(78,  7.5),
      sideHairR2: new Spring(52,  6.2),
      backHairL:  new Spring(48,  6.0),
      backHairR:  new Spring(48,  6.0),
      backHairC:  new Spring(56,  6.8),
      earL:       new Spring(155, 10.0),
      earR:       new Spring(155, 10.0),
      starHair:   new Spring(130, 8.0),
      sleeveL:    new Spring(72,  7.5),
      sleeveR:    new Spring(72,  7.5),
      ribbonL:    new Spring(42,  5.2),
      ribbonR:    new Spring(42,  5.2),
      skirt:      new Spring(86,  8.5),
      tail:       new Spring(52,  5.8),
      eyeHiX:     new Spring(220, 13.0),
      eyeHiY:     new Spring(220, 13.0),
    },

    // Mic audio lip-sync
    micActive: false,
    micStream: null,
    micAnalyser: null,
    micData: null,
    micLevel: 0,
    micForm: 0,

    // Headpat sparkle burst particles
    sparkles: [],

    // FPS counter
    fpsFrames: 0,
    fpsLast: performance.now(),
    totalVerts: 0,
  };

  for (const p of PARAM_DEFS) state.params[p.id] = p.def;

  // ---------------------------------------------------------------------------
  // 5. Ambient Starfield + Interactive Headpat Sparkle Particles
  // ---------------------------------------------------------------------------
  const bgCtx = bgCanvas.getContext("2d");
  const bgStars = Array.from({ length: 78 }, () => ({
    x: Math.random(),
    y: Math.random(),
    r: 0.7 + Math.random() * 2.1,
    twinkle: Math.random() * Math.PI * 2,
    speed: 0.6 + Math.random() * 1.4,
    hue: Math.random() > 0.5 ? "198,185,255" : (Math.random() > 0.5 ? "244,168,216" : "150,220,255"),
  }));

  function spawnHeadpatSparkles() {
    const w = bgCanvas.width;
    const h = bgCanvas.height;
    const cx = w * 0.5 + state.cam.panX * w;
    const cy = h * 0.24 + state.cam.panY * h;
    const colors = ["#f9a8d4", "#c4b5fd", "#fde68a", "#7dd3fc"];
    for (let i = 0; i < 18; i++) {
      const ang = (Math.PI * 2 * i) / 18 + (Math.random() - 0.5) * 0.3;
      const spd = 65 + Math.random() * 130;
      state.sparkles.push({
        x: cx + (Math.random() - 0.5) * 90,
        y: cy + (Math.random() - 0.5) * 50,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 45,
        size: 5 + Math.random() * 8,
        life: 1.0,
        color: colors[i % colors.length],
      });
    }
  }

  function drawFourPointStar(ctx, x, y, r, color, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, y - r);
    ctx.quadraticCurveTo(x, y, x + r * 0.72, y);
    ctx.quadraticCurveTo(x, y, x, y + r);
    ctx.quadraticCurveTo(x, y, x - r * 0.72, y);
    ctx.quadraticCurveTo(x, y, x, y - r);
    ctx.fill();
    ctx.restore();
  }

  function renderBgStars(t, dt) {
    const w = bgCanvas.width;
    const h = bgCanvas.height;
    bgCtx.clearRect(0, 0, w, h);
    for (const s of bgStars) {
      const a = 0.22 + 0.55 * (0.5 + 0.5 * Math.sin(t * s.speed + s.twinkle));
      const px = s.x * w;
      const py = s.y * h;
      bgCtx.fillStyle = `rgba(${s.hue},${a.toFixed(3)})`;
      bgCtx.beginPath();
      bgCtx.arc(px, py, s.r, 0, Math.PI * 2);
      bgCtx.fill();
      if (s.r > 2.1) {
        bgCtx.strokeStyle = `rgba(${s.hue},${(a * 0.45).toFixed(3)})`;
        bgCtx.lineWidth = 1;
        bgCtx.beginPath();
        bgCtx.moveTo(px - s.r * 3, py);
        bgCtx.lineTo(px + s.r * 3, py);
        bgCtx.moveTo(px, py - s.r * 3);
        bgCtx.lineTo(px, py + s.r * 3);
        bgCtx.stroke();
      }
    }
    // Update & render headpat sparkles
    for (let i = state.sparkles.length - 1; i >= 0; i--) {
      const p = state.sparkles[i];
      p.life -= dt * 0.85;
      if (p.life <= 0) {
        state.sparkles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 90 * dt;
      drawFourPointStar(bgCtx, p.x, p.y, p.size * p.life, p.color, p.life);
    }
  }

  // ---------------------------------------------------------------------------
  // 6. Build Subdivided 2D Triangle Mesh per Layer
  // ---------------------------------------------------------------------------
  function buildLayerMesh(layerMeta, texture) {
    const cols = layerMeta.gridCols || 8;
    const rows = layerMeta.gridRows || 8;
    const numVerts = (cols + 1) * (rows + 1);

    const basePos = new Float32Array(numVerts * 2);
    const uv = new Float32Array(numVerts * 2);
    const dynPos = new Float32Array(numVerts * 2);

    let vi = 0;
    for (let r = 0; r <= rows; r++) {
      const v = r / rows;
      const y = layerMeta.y + v * layerMeta.h;
      for (let c = 0; c <= cols; c++) {
        const u = c / cols;
        const x = layerMeta.x + u * layerMeta.w;
        basePos[vi * 2] = x;
        basePos[vi * 2 + 1] = y;
        uv[vi * 2] = u;
        uv[vi * 2 + 1] = v;
        vi++;
      }
    }

    const triIndices = new Uint16Array(cols * rows * 6);
    let ti = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const i0 = r * (cols + 1) + c;
        const i1 = i0 + 1;
        const i2 = i0 + (cols + 1);
        const i3 = i2 + 1;
        triIndices[ti++] = i0; triIndices[ti++] = i2; triIndices[ti++] = i1;
        triIndices[ti++] = i1; triIndices[ti++] = i2; triIndices[ti++] = i3;
      }
    }

    const wireList = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const i0 = r * (cols + 1) + c;
        const i1 = i0 + 1;
        const i2 = i0 + (cols + 1);
        const i3 = i2 + 1;
        wireList.push(i0, i1, i0, i2, i1, i2);
        if (r === rows - 1) wireList.push(i2, i3);
        if (c === cols - 1) wireList.push(i1, i3);
      }
    }
    const wireIndices = new Uint16Array(wireList);

    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);

    const posBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
    gl.bufferData(gl.ARRAY_BUFFER, dynPos.byteLength, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    const uvBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, uvBuf);
    gl.bufferData(gl.ARRAY_BUFFER, uv, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 0, 0);

    const triBuf = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, triBuf);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, triIndices, gl.STATIC_DRAW);

    const wireBuf = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, wireBuf);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, wireIndices, gl.STATIC_DRAW);

    gl.bindVertexArray(null);

    return {
      meta: layerMeta,
      texture,
      cols,
      rows,
      numVerts,
      basePos,
      uv,
      dynPos,
      vao,
      posBuf,
      triBuf,
      wireBuf,
      triCount: triIndices.length,
      wireCount: wireIndices.length,
    };
  }

  function loadImageTexture(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const tex = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        resolve(tex);
      };
      img.onerror = reject;
      img.src = `${src}?v=8`;
    });
  }

  // ---------------------------------------------------------------------------
  // 7. Unified 2.5D Spherical Head & Body Vertex Deformation Math
  // ---------------------------------------------------------------------------
  function rot2d(x, y, px, py, rad) {
    if (rad === 0) return [x, y];
    const c = Math.cos(rad);
    const s = Math.sin(rad);
    const dx = x - px;
    const dy = y - py;
    return [px + dx * c - dy * s, py + dx * s + dy * c];
  }

  function computeLayerOpacity(role, P) {
    const eyeSmile = P.ParamEyeSmile;
    const eyeROpen = P.ParamEyeROpen;
    const eyeLOpen = P.ParamEyeLOpen;
    const mouthOpen = P.ParamMouthOpenY;
    const catMouth = P.ParamCatMouth;

    if (role === "blush") return Math.max(0, Math.min(1, P.ParamBlush));
    if (role === "fx_star_r" || role === "fx_star_l") return state.starsFX ? 1.0 : 0.0;

    // Right eye (viewer's left — pink-red) independent open/wink/smile
    if (role === "eye_closed_r") {
      const blinkClose = Math.max(0, Math.min(1, (0.26 - eyeROpen) / 0.20));
      return Math.max(eyeSmile, blinkClose);
    }
    if (role === "eye_sclera_r" || role === "eye_iris_r" || role === "eye_hi_r" || role === "eye_ulash_r" || role === "eye_llash_r") {
      const openVis = Math.max(0, Math.min(1, (eyeROpen - 0.07) / 0.19));
      return openVis * (1.0 - Math.min(1, eyeSmile * 1.18));
    }

    // Left eye (viewer's right — golden-yellow) independent open/wink/smile
    if (role === "eye_closed_l") {
      const blinkClose = Math.max(0, Math.min(1, (0.26 - eyeLOpen) / 0.20));
      return Math.max(eyeSmile, blinkClose);
    }
    if (role === "eye_sclera_l" || role === "eye_iris_l" || role === "eye_hi_l" || role === "eye_ulash_l" || role === "eye_llash_l") {
      const openVis = Math.max(0, Math.min(1, (eyeLOpen - 0.07) / 0.19));
      return openVis * (1.0 - Math.min(1, eyeSmile * 1.18));
    }

    // Mouth smooth crossfade
    if (role === "mouth_open") return Math.max(0, Math.min(1, (mouthOpen - 0.06) / 0.16));
    if (role === "mouth_cat") {
      const closedAmt = 1.0 - Math.max(0, Math.min(1, (mouthOpen - 0.04) / 0.14));
      return closedAmt * catMouth;
    }
    if (role === "mouth_closed") {
      const closedAmt = 1.0 - Math.max(0, Math.min(1, (mouthOpen - 0.04) / 0.14));
      return closedAmt * (1.0 - catMouth);
    }

    return 1.0;
  }

  function updateLayerVertices(layer, viewTransform) {
    const { meta, basePos, uv, dynPos, numVerts } = layer;
    const role = meta.role;
    const P = state.params;
    const S = state.springs;
    const t = state.time;
    const phys = state.physicsStrength;

    const headPx = state.manifest.headPivot.x; // 884
    const headPy = state.manifest.headPivot.y; // 430
    const bodyPx = state.manifest.bodyPivot.x; // 880
    const bodyPy = state.manifest.bodyPivot.y; // 1180

    const ax = P.ParamAngleX / 30.0;        // -1..+1
    const ay = P.ParamAngleY / 30.0;        // -1..+1
    const azRad = (P.ParamAngleZ * Math.PI) / 180.0;
    const bx = P.ParamBodyAngleX / 10.0;    // -1..+1
    const bzRad = (P.ParamBodyAngleZ * Math.PI) / 180.0;
    const breath = P.ParamBreath;
    const breathLift = (breath - 0.5) * 9.0;
    const cheekPuff = P.ParamCheekPuff || 0;

    // Cohesive 2.5D head depth scale (tightly coupled so crown, ears, face & eyes NEVER split!)
    const HEAD_BASE_X = 10.0; // skull dome center shift
    const HEAD_BASE_Y = 7.5;

    const isHeadPart = [
      "face", "blush", "nose", "brow_r", "brow_l", "bangs_shadow",
      "eye_sclera_r", "eye_iris_r", "eye_hi_r", "eye_ulash_r", "eye_llash_r", "eye_closed_r",
      "eye_sclera_l", "eye_iris_l", "eye_hi_l", "eye_ulash_l", "eye_llash_l", "eye_closed_l",
      "mouth_closed", "mouth_open", "mouth_cat",
      "hair_crown", "bangs_r", "bangs_l", "bangs_c", "ahoge", "star_hair",
      "hair_side_r", "hair_side_l", "ear_r", "ear_l", "bun_r", "bun_l"
    ].includes(role);

    const isUpperBody = [
      "torso", "neck_shadow", "arm_r", "arm_l", "ribbon_r", "ribbon_l",
      "skirt_front", "skirt_base", "skirt_side_r", "skirt_side_l"
    ].includes(role);

    const isBackHair = role === "hair_back_r" || role === "hair_back_l" || role === "hair_back_c";
    const isLeg = role === "leg_r" || role === "leg_l";
    const isFX = role === "fx_star_r" || role === "fx_star_l";

    const px = meta.pivotX;
    const py = meta.pivotY;
    const { scaleX, scaleY, offsetX, offsetY } = viewTransform;

    for (let i = 0; i < numVerts; i++) {
      let x = basePos[i * 2];
      let y = basePos[i * 2 + 1];
      const u = uv[i * 2];
      const v = uv[i * 2 + 1];

      // -----------------------------------------------------------------------
      // STAGE A: Unified 2.5D Spherical Local Mesh Deformers
      // -----------------------------------------------------------------------
      if (role === "face") {
        // True 2.5D spherical head wrap: center shifts forward, far cheek tucks softly, near cheek puffs!
        const dx = (x - headPx) / 135.0; // -1..+1 across face width
        const dy = (y - 310.0) / 140.0;
        const sphereShift = HEAD_BASE_X + 3.0 * Math.max(0, 1.0 - dx * dx);
        x += ax * sphereShift;
        // Cheekbone & jawline subtle 3D rounding on turn + CheekPuff!
        const cheekBand = Math.exp(-Math.pow((y - 360) / 48, 2));
        x += dx * (P.ParamEyeSmile * 3.5 + cheekPuff * 13.0) * cheekBand;
        y -= ay * (HEAD_BASE_Y + 3.0 * Math.max(0, 1.0 - dy * dy));
        // Subtle jawline vertical lift when looking up
        y += Math.abs(dx) * ay * 3.0;
      } else if (role === "neck_shadow") {
        // Chin shadow tracks head X/Y smoothly over the stationary extended neck!
        x += ax * 8.0;
        y -= ay * 6.0 - breathLift * 0.8;
      } else if (role === "nose") {
        x += ax * 18.5;
        y -= ay * 12.5;
      } else if (role === "blush") {
        x += ax * 14.5 + (u - 0.5) * cheekPuff * 12.0;
        y -= ay * 10.0;
      } else if (role === "bangs_shadow") {
        // Forehead bang shadow moves softly right behind the swaying wispy bangs!
        const w = v * v;
        x += ax * (HEAD_BASE_X + 3.5) + S.bangsC.x * 16.0 * w * phys;
        y -= ay * (HEAD_BASE_Y + 2.0);
      } else if (role === "brow_r" || role === "brow_l") {
        const isR = role === "brow_r";
        const bY = isR ? P.ParamBrowRY : P.ParamBrowLY;
        y += -bY * 13.0 - P.ParamEyeSmile * 4.0;
        const tilt = (isR ? -1 : 1) * bY * 0.085;
        [x, y] = rot2d(x, y, px, py, tilt);
        const foreshorten = 1.0 + (isR ? ax : -ax) * 0.07;
        x = px + (x - px) * foreshorten + ax * 14.5;
        y -= ay * 10.5;
      } else if (role === "eye_sclera_r" || role === "eye_sclera_l") {
        // ANATOMICAL TOP-DOWN BLINK: Top edge (v=0) descends 34px strictly underneath UpperLash; Bottom edge (v=1) rises ONLY 4px with LowerLash!
        // Guarantees MATHEMATICALLY ZERO GAP and ZERO iris peek above upper eyelash at every blink value!
        const isR = role === "eye_sclera_r";
        const open = isR ? P.ParamEyeROpen : P.ParamEyeLOpen;
        const closeAmt = 1.0 - Math.min(1.0, open);
        const wideAmt = Math.max(0.0, open - 1.0);
        y += closeAmt * (34.0 * (1.0 - v) - 4.0 * v) - wideAmt * 6.5 * (1.0 - v);
        const foreshorten = 1.0 + (isR ? ax : -ax) * 0.08;
        x = px + (x - px) * foreshorten + ax * 15.0;
        y -= ay * 10.5;
      } else if (role === "eye_iris_r" || role === "eye_iris_l") {
        const isR = role === "eye_iris_r";
        const open = isR ? P.ParamEyeROpen : P.ParamEyeLOpen;
        const closeAmt = 1.0 - Math.min(1.0, open);
        // Natural anime gaze range: clamp upward gaze softly so bottom iris rim stays framed cleanly near lower lid!
        const gazeX = P.ParamEyeBallX * 8.2;
        const clampedY = Math.max(-0.70, Math.min(0.40, P.ParamEyeBallY));
        const gazeY = -clampedY * 5.0 + closeAmt * 4.5;
        const irisScale = 1.0 - Math.max(0, open - 1.0) * 0.28;
        x = px + (x - px) * irisScale + gazeX;
        y = py + (y - py) * irisScale + gazeY;
        const foreshorten = 1.0 + (isR ? ax : -ax) * 0.06;
        x = px + (x - px) * foreshorten + ax * 15.5;
        y -= ay * 10.8;
      } else if (role === "eye_hi_r" || role === "eye_hi_l") {
        const isR = role === "eye_hi_r";
        const open = isR ? P.ParamEyeROpen : P.ParamEyeLOpen;
        const closeAmt = 1.0 - Math.min(1.0, open);
        const clampedY = Math.max(-0.70, Math.min(0.40, P.ParamEyeBallY));
        x += P.ParamEyeBallX * 8.5 + S.eyeHiX.x * 3.5 * phys;
        y += -clampedY * 5.2 + closeAmt * 4.5 + S.eyeHiY.x * 3.0 * phys;
        const shimmer = 1.0 + 0.05 * Math.sin(t * 5.2 + (isR ? 0 : 1.2));
        x = px + (x - px) * shimmer + ax * 15.8;
        y = py + (y - py) * shimmer - ay * 10.8;
      } else if (role === "eye_ulash_r" || role === "eye_ulash_l") {
        const isR = role === "eye_ulash_r";
        const open = isR ? P.ParamEyeROpen : P.ParamEyeLOpen;
        const closeAmt = 1.0 - Math.min(1.0, open);
        const wideAmt = Math.max(0.0, open - 1.0);
        const archCenter = 1.0 - Math.pow((u - 0.5) * 2.0, 2);
        // Locked 1:1 to Eye_Sclera top edge (24 + 5.5 = 29.5px at arch peak!)
        y += closeAmt * (23.5 + archCenter * 5.5) - wideAmt * (6.0 + archCenter * 2.5);
        const foreshorten = 1.0 + (isR ? ax : -ax) * 0.08;
        x = px + (x - px) * foreshorten + ax * 15.0;
        y -= ay * 10.5;
      } else if (role === "eye_llash_r" || role === "eye_llash_l") {
        const isR = role === "eye_llash_r";
        const open = isR ? P.ParamEyeROpen : P.ParamEyeLOpen;
        const closeAmt = 1.0 - Math.min(1.0, open);
        // Locked 1:1 to Eye_Sclera bottom edge (4.0px rise!)
        y -= closeAmt * 4.0;
        const foreshorten = 1.0 + (isR ? ax : -ax) * 0.08;
        x = px + (x - px) * foreshorten + ax * 15.0;
        y -= ay * 10.5;
      } else if (role === "eye_closed_r" || role === "eye_closed_l") {
        const isR = role === "eye_closed_r";
        const smileBounce = P.ParamEyeSmile * Math.sin(t * 7.0) * 1.1 * (state.headpatTimer > 0 ? 1 : 0);
        const foreshorten = 1.0 + (isR ? ax : -ax) * 0.08;
        x = px + (x - px) * foreshorten + ax * 15.0;
        y -= ay * 10.5 - smileBounce;
      } else if (role === "mouth_closed" || role === "mouth_cat") {
        const form = P.ParamMouthForm;
        const dx = x - px;
        // Shrink mouth slightly when puffing cheeks
        const puffScale = 1.0 - cheekPuff * 0.28;
        x = px + dx * (1.0 + form * 0.22) * puffScale + ax * 16.5;
        y -= Math.abs(dx) * form * 0.16 + ay * 11.5;
      } else if (role === "mouth_open") {
        const openY = Math.max(0.08, P.ParamMouthOpenY);
        const form = P.ParamMouthForm;
        const sx = 0.78 + form * 0.26 + openY * 0.16;
        const sy = 0.20 + openY * 0.92;
        x = px + (x - px) * sx + ax * 16.5;
        y = (py - 8) + (y - (py - 8)) * sy - ay * 11.5;
      } else if (role === "hair_crown") {
        // UNIFIED SKULL/CROWN HAIR CAP: 100% cohesive with forehead & ears — ZERO cracks!
        x += ax * HEAD_BASE_X;
        y -= ay * HEAD_BASE_Y;
      } else if (role === "ahoge") {
        const w = Math.pow(1.0 - v, 1.5);
        const ang = (S.ahoge.x * 0.26 + Math.sin(t * 2.6) * 0.035) * phys;
        [x, y] = rot2d(x, y, px, py, ang * w);
        x += ax * HEAD_BASE_X;
        y -= ay * HEAD_BASE_Y;
      } else if (role === "bangs_c" || role === "bangs_r" || role === "bangs_l") {
        // Top (v=0) is 100% locked to Hair_Crown_Cap (HEAD_BASE_X); ONLY lower wispy tips sway!
        const sw = role === "bangs_c" ? S.bangsC.x : (role === "bangs_r" ? S.bangsR.x : S.bangsL.x);
        const tipW = Math.pow(Math.max(0, (v - 0.18) / 0.82), 1.65);
        x += ax * (HEAD_BASE_X + 5.0 * v) + sw * 22.0 * tipW * phys;
        y += Math.abs(sw) * 3.0 * tipW * phys - ay * (HEAD_BASE_Y + 3.0 * v);
      } else if (role === "star_hair") {
        const charmW = Math.max(0, (v - 0.45) / 0.55);
        x += S.starHair.x * 22.0 * charmW * charmW * phys;
        [x, y] = rot2d(x, y, px, py, S.starHair.x * 0.05 * phys);
        x += ax * (HEAD_BASE_X - 1.0);
        y -= ay * (HEAD_BASE_Y - 1.0);
      } else if (role === "ear_r" || role === "ear_l") {
        // Cat ears stay firmly rooted to the skull behind Hair_Crown_Cap (ZERO separation!)
        const isR = role === "ear_r";
        const sp = isR ? S.earR.x : S.earL.x;
        const twitch = isR
          ? (state.earTwitchSide < 0 ? state.earTwitchVal : 0)
          : (state.earTwitchSide > 0 ? state.earTwitchVal : 0);
        const patWiggle = state.headpatTimer > 0 ? Math.sin(t * 16.0 + (isR ? 0 : 1.5)) * 0.08 : 0;
        const ang = (sp * 0.10 * phys) + (isR ? -1 : 1) * (twitch * 0.20 + patWiggle);
        [x, y] = rot2d(x, y, px, py, ang);
        // Tightly coupled to skull dome (HEAD_BASE_X - 5px depth offset only — never detaches!)
        x += ax * (HEAD_BASE_X - 5.0);
        y -= ay * (HEAD_BASE_Y - 4.0);
      } else if (role === "bun_r" || role === "bun_l") {
        const isR = role === "bun_r";
        const sp = isR ? S.earR.x : S.earL.x;
        [x, y] = rot2d(x, y, px, py, sp * 0.045 * phys);
        x += ax * (HEAD_BASE_X - 7.0);
        y -= ay * (HEAD_BASE_Y - 6.0);
      } else if (role === "hair_side_r" || role === "hair_side_l") {
        const isR = role === "hair_side_r";
        const s1 = isR ? S.sideHairR1.x : S.sideHairL1.x;
        const s2 = isR ? S.sideHairR2.x : S.sideHairL2.x;
        const wave = Math.sin(t * 2.1 + v * 2.8 + (isR ? 0 : 1.4)) * 6.5 * state.windStrength;
        const w1 = Math.pow(v, 1.35);
        const w2 = Math.pow(v, 2.3);
        x += (s1 * 34.0 * w1 + s2 * 28.0 * w2 + wave * w1) * phys;
        y += Math.abs(s1) * 4.0 * w2 * phys;
        const headFollow = 1.0 - v * 0.65;
        x += ax * (HEAD_BASE_X - 1.5) * headFollow;
        y -= ay * (HEAD_BASE_Y - 1.0) * headFollow;
      } else if (isBackHair) {
        const sp = role === "hair_back_r" ? S.backHairR.x : (role === "hair_back_l" ? S.backHairL.x : S.backHairC.x);
        const phase = role === "hair_back_r" ? 0.0 : (role === "hair_back_l" ? 1.8 : 0.9);
        const breeze = Math.sin(t * 1.7 + v * 3.2 + phase) * 13.0 * state.windStrength;
        const w = Math.pow(v, 1.5);
        x -= ax * 14.0 * (1.0 - v * 0.35);
        y += ay * 9.0 * (1.0 - v * 0.35);
        x += (sp * 50.0 + breeze) * w * phys;
        const flare = (role === "hair_back_r" ? -1 : role === "hair_back_l" ? 1 : 0) * (breath * 5.0 + Math.abs(sp) * 10.0 * phys);
        x += flare * w;
        y += breathLift * (1.0 - v * 0.6);
      } else if (role === "torso") {
        const chestBell = Math.exp(-Math.pow((v - 0.42) / 0.28, 2));
        x = px + (x - px) * (1.0 + (breath - 0.5) * 0.022 * chestBell);
        y += breathLift * (1.0 - v * 0.85);
      } else if (role === "arm_r" || role === "arm_l") {
        const isR = role === "arm_r";
        const sp = isR ? S.sleeveR.x : S.sleeveL.x;
        const idleSwing = Math.sin(t * 1.55 + (isR ? 0 : 0.7)) * 0.018;
        const armAng = (isR ? -1 : 1) * (breath - 0.5) * 0.024 + sp * 0.065 * phys + idleSwing;
        [x, y] = rot2d(x, y, px, py, armAng);
        const hemW = Math.pow(Math.max(0, (v - 0.38) / 0.62), 1.6);
        x += (sp * 20.0 + Math.sin(t * 2.2 + v * 2.5) * 5.5 * state.windStrength) * hemW * phys;
        y += breathLift * 0.9;
      } else if (role === "ribbon_r" || role === "ribbon_l") {
        const isR = role === "ribbon_r";
        const sp = isR ? S.ribbonR.x : S.ribbonL.x;
        const armSp = isR ? S.sleeveR.x : S.sleeveL.x;
        const w = Math.pow(v, 1.35);
        const breeze = Math.sin(t * 2.0 + v * 3.0 + (isR ? 0.4 : 2.1)) * 15.0 * state.windStrength;
        x += (sp * 58.0 + armSp * 14.0 + breeze) * w * phys;
        y += breathLift * 0.7 - Math.abs(sp) * 7.0 * w * phys;
      } else if (role === "skirt_front" || role === "skirt_base") {
        const w = Math.pow(v, 1.45);
        const sway = (S.skirt.x * 22.0 + Math.sin(t * 1.9 + u * 3.5) * 5.5 * state.windStrength) * w * phys;
        x += sway;
        x = px + (x - px) * (1.0 + (breath - 0.5) * 0.022 * w);
        y += breathLift * 0.35 * (1.0 - v * 0.5);
      } else if (role === "skirt_side_r" || role === "skirt_side_l") {
        // Upper thigh zone stays firmly anchored behind thigh; ONLY lower hanging star tips sway gently!
        const isR = role === "skirt_side_r";
        const sp = isR ? S.ribbonR.x : S.ribbonL.x;
        const tipW = Math.pow(Math.max(0, (v - 0.35) / 0.65), 1.75);
        const breeze = Math.sin(t * 1.85 + v * 2.6 + (isR ? 0 : 1.5)) * 7.5 * state.windStrength;
        x += (sp * 20.0 + S.skirt.x * 10.0 + breeze) * tipW * phys;
        y += breathLift * 0.35;
      } else if (role === "tail") {
        const patBoost = state.headpatTimer > 0 ? 2.1 : 1.0;
        const wagFreq = 2.1 * patBoost;
        const wagAmp = (32.0 + (state.headpatTimer > 0 ? 24.0 : 0.0)) * Math.max(0.35, phys);
        const w = Math.pow(v, 1.35);
        x += Math.sin(t * wagFreq - v * 2.5) * wagAmp * w + S.tail.x * 52.0 * w * phys;
        y += Math.cos(t * wagFreq - v * 2.0) * 7.5 * w * phys;
      } else if (isLeg) {
        const hipFollow = Math.pow(1.0 - v, 1.35);
        x += bx * 12.0 * hipFollow;
        y += breathLift * 0.2 * hipFollow;
      } else if (isFX) {
        const isR = role === "fx_star_r";
        const ph = isR ? 0.0 : 2.3;
        const floatY = Math.sin(t * 1.85 + ph) * 20.0;
        const floatX = Math.cos(t * 1.25 + ph) * 9.0;
        const pulse = 1.0 + 0.08 * Math.sin(t * 3.4 + ph) + (state.headpatTimer > 0 ? 0.14 : 0);
        const spin = Math.sin(t * 1.2 + ph) * 0.12 + (state.headpatTimer > 0 ? Math.sin(t * 8.0) * 0.18 : 0);
        x = px + (x - px) * pulse;
        y = py + (y - py) * pulse;
        [x, y] = rot2d(x, y, px, py, spin);
        x += floatX - ax * 14.0;
        y += floatY + ay * 10.0;
      }

      // -----------------------------------------------------------------------
      // STAGE B: Head Rotation Z (around neck pivot — chin stays perfectly seated!)
      // -----------------------------------------------------------------------
      if (isHeadPart) {
        const zWeight = (role === "hair_side_r" || role === "hair_side_l") ? (1.0 - v * 0.45) : 1.0;
        [x, y] = rot2d(x, y, headPx, headPy, azRad * zWeight);
        y += breathLift;
      } else if (isBackHair) {
        [x, y] = rot2d(x, y, headPx, headPy, azRad * 0.42 * (1.0 - v * 0.7));
      }

      // -----------------------------------------------------------------------
      // STAGE C: Shared Upper-Body Transform (around hip pivot)
      // -----------------------------------------------------------------------
      if (isHeadPart || isUpperBody || isBackHair) {
        const bw = isBackHair ? (1.0 - v * 0.45) : 1.0;
        [x, y] = rot2d(x, y, bodyPx, bodyPy, bzRad * bw);
        x += bx * 18.0 * bw;
      }

      // -----------------------------------------------------------------------
      // STAGE D: Project 2K Canvas -> WebGL NDC
      // -----------------------------------------------------------------------
      dynPos[i * 2] = x * scaleX + offsetX;
      dynPos[i * 2 + 1] = -(y * scaleY + offsetY);
    }

    gl.bindBuffer(gl.ARRAY_BUFFER, layer.posBuf);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, dynPos);
  }

  // ---------------------------------------------------------------------------
  // 8. Frame Simulation: Webcam Mocap / Mouse Tracking / Blink / Lip-Sync / Physics
  // ---------------------------------------------------------------------------
  function stepSimulation(dt) {
    state.time += dt;
    const t = state.time;
    const P = state.params;

    const camLerp = 1.0 - Math.exp(-9.0 * dt);
    state.cam.zoom += (state.camTarget.zoom - state.cam.zoom) * camLerp;
    state.cam.panX += (state.camTarget.panX - state.cam.panX) * camLerp;
    state.cam.panY += (state.camTarget.panY - state.cam.panY) * camLerp;

    if (state.headpatTimer > 0) state.headpatTimer = Math.max(0, state.headpatTimer - dt);

    // Smooth expression interpolation
    const exprRate = 1.0 - Math.exp(-10.0 * dt);
    const goal = state.headpatTimer > 0
      ? { eyeROpen: 0.0, eyeLOpen: 0.0, eyeSmile: 1.0, browRY: 0.4, browLY: 0.4, mouthOpen: 0.28, mouthForm: 0.75, catMouth: 0.0, cheekPuff: 0.0, blush: 0.95 }
      : state.targetExpr;
    for (const k of Object.keys(state.currentExpr)) {
      state.currentExpr[k] += (goal[k] - state.currentExpr[k]) * exprRate;
    }

    // Smooth mouse tracking
    const mRate = 1.0 - Math.exp(-7.5 * dt);
    const desiredMX = state.tracking ? state.mouseNX : Math.sin(t * 0.55) * 0.25;
    const desiredMY = state.tracking ? state.mouseNY : Math.cos(t * 0.42) * 0.15;
    state.smoothMouseX += (desiredMX - state.smoothMouseX) * mRate;
    state.smoothMouseY += (desiredMY - state.smoothMouseY) * mRate;

    // Auto-blink & cat-ear twitch
    let blinkMult = 1.0;
    const usingCam = Boolean(state.faceTracker && state.faceTracker.active && state.faceTracker.out.detected);

    if (state.autoBlink && !state.manualParams) {
      if (!usingCam) {
        state.blinkTimer -= dt;
        if (state.blinkTimer <= 0 && !state.blinkActive) {
          state.blinkActive = true;
          state.blinkPhase = 0;
          state.blinkDouble = Math.random() < 0.22;
        }
        if (state.blinkActive) {
          state.blinkPhase += dt / 0.19;
          if (state.blinkPhase >= 1.0) {
            if (state.blinkDouble) {
              state.blinkDouble = false;
              state.blinkPhase = 0;
            } else {
              state.blinkActive = false;
              state.blinkTimer = 2.4 + Math.random() * 3.6;
            }
          } else {
            blinkMult = 1.0 - Math.sin(state.blinkPhase * Math.PI);
          }
        }
      }

      // Realistic cat-ear twitch runs even during webcam mocap!
      state.earTwitchTimer -= dt;
      if (state.earTwitchTimer <= 0) {
        state.earTwitchSide = Math.random() < 0.5 ? -1 : 1;
        state.earTwitchVal = 1.0;
        state.earTwitchTimer = 3.5 + Math.random() * 5.0;
      }
      if (state.earTwitchVal > 0.001) state.earTwitchVal *= Math.exp(-11.0 * dt);
      else state.earTwitchVal = 0;
    }

    // Audio Lip-Sync (Mic or Demo)
    let lipOpen = 0, lipForm = 0;
    if (state.micActive && state.micAnalyser) {
      state.micAnalyser.getByteFrequencyData(state.micData);
      let lowSum = 0, hiSum = 0;
      for (let i = 2; i < 18; i++) lowSum += state.micData[i];
      for (let i = 18; i < 55; i++) hiSum += state.micData[i];
      const rms = (lowSum / 16) / 255.0;
      const rawOpen = Math.max(0, Math.min(1, (rms - 0.07) * 2.8));
      state.micLevel += (rawOpen - state.micLevel) * (1 - Math.exp(-22 * dt));
      const formRatio = (hiSum / 37) / Math.max(1, lowSum / 16);
      state.micForm += (Math.max(-0.7, Math.min(0.8, (formRatio - 0.55) * 1.8)) - state.micForm) * (1 - Math.exp(-14 * dt));
      lipOpen = state.micLevel;
      lipForm = state.micForm;
      const fill = document.getElementById("mic-fill");
      if (fill) fill.style.width = `${Math.round(lipOpen * 100)}%`;
    } else if (typeof state.directorLipOpen === "number" && state.directorLipOpen >= 0) {
      lipOpen = state.directorLipOpen;
      lipForm = Math.sin(t * 5.2) * 0.45 + 0.15;
    } else if (state.demoTalk) {
      const phrase = 0.5 + 0.5 * Math.sin(t * 1.4);
      const syllable = Math.pow(Math.max(0, Math.sin(t * 9.5) * 0.65 + Math.sin(t * 14.3) * 0.35), 1.4);
      lipOpen = phrase > 0.22 ? Math.min(0.95, syllable * 0.95) : 0;
      lipForm = Math.sin(t * 4.2) * 0.65;
      const fill = document.getElementById("mic-fill");
      if (fill) fill.style.width = `${Math.round(lipOpen * 100)}%`;
    } else {
      const fill = document.getElementById("mic-fill");
      if (fill) fill.style.width = "0%";
    }

    // Drive parameters: Manual Override > Webcam Face Capture > Mouse + Expression Preset
    if (!state.manualParams) {
      const idleAmt = state.idleMotion ? 1.0 : 0.0;
      P.ParamBreath = idleAmt > 0 ? (0.5 + 0.5 * Math.sin(t * 1.95)) : 0.5;

      if (usingCam && state.headpatTimer <= 0) {
        const ft = state.faceTracker.out;
        P.ParamAngleX = ft.angleX;
        P.ParamAngleY = ft.angleY;
        P.ParamAngleZ = ft.angleZ;
        P.ParamBodyAngleX = ft.bodyX;
        P.ParamBodyAngleZ = ft.bodyZ;
        P.ParamEyeROpen = ft.eyeROpen;
        P.ParamEyeLOpen = ft.eyeLOpen;
        P.ParamEyeSmile = Math.max(state.currentExpr.eyeSmile, ft.eyeSmile);
        P.ParamEyeBallX = ft.eyeBallX;
        P.ParamEyeBallY = ft.eyeBallY;
        P.ParamBrowRY = ft.browRY;
        P.ParamBrowLY = ft.browLY;
        P.ParamMouthOpenY = Math.max(ft.mouthOpenY, lipOpen);
        P.ParamMouthForm = (lipOpen > ft.mouthOpenY && lipOpen > 0.1) ? lipForm : ft.mouthForm;
        P.ParamCatMouth = state.currentExpr.catMouth;
        P.ParamCheekPuff = Math.max(state.currentExpr.cheekPuff, ft.cheekPuff);
        P.ParamBlush = Math.max(state.currentExpr.blush, ft.cheekPuff * 0.7 + ft.eyeSmile * 0.45);
      } else {
        const dance = state.danceMode ? 1.0 : 0.0;
        const idleX = Math.sin(t * 0.85) * 4.0 * idleAmt + Math.sin(t * 2.4) * 9.0 * dance;
        const idleY = Math.sin(t * 0.62 + 1.1) * 3.0 * idleAmt + Math.abs(Math.sin(t * 2.4)) * 5.0 * dance;
        const idleZ = Math.sin(t * 0.72 + 0.4) * 3.5 * idleAmt + Math.sin(t * 2.4) * 11.0 * dance;
        const patTilt = state.headpatTimer > 0 ? Math.sin(t * 5.2) * 7.5 : 0;

        P.ParamAngleX = Math.max(-30, Math.min(30, state.smoothMouseX * 24.0 + idleX));
        P.ParamAngleY = Math.max(-30, Math.min(30, -state.smoothMouseY * 20.0 + idleY));
        P.ParamAngleZ = Math.max(-30, Math.min(30, state.smoothMouseX * 8.5 + idleZ + patTilt));

        P.ParamBodyAngleX = Math.max(-10, Math.min(10, state.smoothMouseX * 5.5 + Math.sin(t * 0.72) * 1.4 * idleAmt + Math.sin(t * 2.4) * 5.5 * dance));
        P.ParamBodyAngleZ = Math.max(-10, Math.min(10, state.smoothMouseX * 3.5 + Math.sin(t * 0.65) * 1.2 * idleAmt + Math.sin(t * 2.4) * 4.5 * dance));

        P.ParamEyeBallX = Math.max(-1, Math.min(1, state.smoothMouseX * 0.9));
        P.ParamEyeBallY = Math.max(-1, Math.min(1, -state.smoothMouseY * 0.8));

        const ce = state.currentExpr;
        P.ParamEyeROpen = ce.eyeROpen * blinkMult;
        P.ParamEyeLOpen = ce.eyeLOpen * blinkMult;
        P.ParamEyeSmile = ce.eyeSmile;
        P.ParamBrowRY = ce.browRY;
        P.ParamBrowLY = ce.browLY;
        P.ParamMouthOpenY = Math.max(ce.mouthOpen, lipOpen);
        P.ParamMouthForm = (lipOpen > 0.08) ? lipForm : ce.mouthForm;
        P.ParamCatMouth = ce.catMouth;
        P.ParamCheekPuff = ce.cheekPuff;
        P.ParamBlush = ce.blush;
      }
    }

    // Feed 12-chain Spring Physics
    const safeDt = Math.max(dt, 0.008);
    const dAX = (P.ParamAngleX - state.prevAngleX) / safeDt;
    const dAY = (P.ParamAngleY - state.prevAngleY) / safeDt;
    const dAZ = (P.ParamAngleZ - state.prevAngleZ) / safeDt;
    const dBX = (P.ParamBodyAngleX - state.prevBodyX) / safeDt;
    const dBZ = (P.ParamBodyAngleZ - state.prevBodyZ) / safeDt;

    state.prevAngleX = P.ParamAngleX;
    state.prevAngleY = P.ParamAngleY;
    state.prevAngleZ = P.ParamAngleZ;
    state.prevBodyX = P.ParamBodyAngleX;
    state.prevBodyZ = P.ParamBodyAngleZ;

    const headImpulse = (-dAX * 0.005 - dAZ * 0.006) * dt * 60.0;
    const bodyImpulse = (-dBX * 0.013 - dBZ * 0.011) * dt * 60.0;
    const gravityZ = -P.ParamAngleZ / 30.0;
    const bodyTilt = -P.ParamBodyAngleZ / 10.0;

    const S = state.springs;
    S.ahoge.step(gravityZ * 0.75, headImpulse * 1.4 - dAY * 0.003 * dt * 60, dt);
    S.bangsC.step(gravityZ * 0.5, headImpulse * 0.9, dt);
    S.bangsL.step(gravityZ * 0.58, headImpulse * 1.05, dt);
    S.bangsR.step(gravityZ * 0.58, headImpulse * 1.05, dt);

    const sL1 = S.sideHairL1.step(gravityZ * 0.72 + bodyTilt * 0.35, headImpulse * 1.1 + bodyImpulse * 0.5, dt);
    S.sideHairL2.step(sL1 * 1.12, (sL1 - S.sideHairL2.x) * 0.08, dt);
    const sR1 = S.sideHairR1.step(gravityZ * 0.72 + bodyTilt * 0.35, headImpulse * 1.1 + bodyImpulse * 0.5, dt);
    S.sideHairR2.step(sR1 * 1.12, (sR1 - S.sideHairR2.x) * 0.08, dt);

    S.backHairL.step(gravityZ * 0.42 + bodyTilt * 0.42, headImpulse * 0.75 + bodyImpulse * 0.85, dt);
    S.backHairR.step(gravityZ * 0.42 + bodyTilt * 0.42, headImpulse * 0.75 + bodyImpulse * 0.85, dt);
    S.backHairC.step(gravityZ * 0.32 + bodyTilt * 0.32, headImpulse * 0.6 + bodyImpulse * 0.7, dt);

    S.earL.step(gravityZ * 0.2, headImpulse * 0.85 - dAY * 0.0035 * dt * 60, dt);
    S.earR.step(gravityZ * 0.2, headImpulse * 0.85 - dAY * 0.0035 * dt * 60, dt);
    S.starHair.step(gravityZ * 0.85, headImpulse * 1.2, dt);

    const slL = S.sleeveL.step(bodyTilt * 0.5, bodyImpulse * 1.0, dt);
    const slR = S.sleeveR.step(bodyTilt * 0.5, bodyImpulse * 1.0, dt);
    S.ribbonL.step(slL * 1.15 + bodyTilt * 0.55, bodyImpulse * 1.35, dt);
    S.ribbonR.step(slR * 1.15 + bodyTilt * 0.55, bodyImpulse * 1.35, dt);

    S.skirt.step(bodyTilt * 0.36, bodyImpulse * 0.88, dt);
    S.tail.step(bodyTilt * 0.65, bodyImpulse * 1.3 + headImpulse * 0.22, dt);

    S.eyeHiX.step(0, (P.ParamEyeBallX - state.smoothMouseX) * 0.1 + dAX * 0.001, dt);
    S.eyeHiY.step(0, (-P.ParamEyeBallY + state.smoothMouseY) * 0.1 - dAY * 0.001, dt);

    if (!state.manualParams) syncParamSlidersFromState();
  }

  // ---------------------------------------------------------------------------
  // 9. WebGL2 Render Loop
  // ---------------------------------------------------------------------------
  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = stageWrap.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width * dpr));
    const h = Math.max(1, Math.round(rect.height * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      bgCanvas.width = w;
      bgCanvas.height = h;
      gl.viewport(0, 0, w, h);
    }
  }

  function getViewTransform() {
    const vw = canvas.width;
    const vh = canvas.height;
    const cw = state.manifest.canvasWidth;
    const ch = state.manifest.canvasHeight;

    const fitPixelsPerUnit = (vh / ch) * state.cam.zoom;
    const scaleX = (fitPixelsPerUnit * 2.0) / vw;
    const scaleY = (fitPixelsPerUnit * 2.0) / vh;
    const offsetX = -(cw * 0.5) * scaleX + state.cam.panX * 2.0;
    const offsetY = -(ch * 0.5) * scaleY + state.cam.panY * 2.0;
    return { scaleX, scaleY, offsetX, offsetY };
  }

  function renderFrame(dt = 0.016) {
    resizeCanvas();
    renderBgStars(state.time, dt);

    gl.clearColor(0, 0, 0, 0);
    gl.clearStencil(0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    const vt = getViewTransform();
    const P = state.params;
    const clipStencilId = { Eye_Sclera_R: 1, Eye_Sclera_L: 2 };

    const visibleLayers = [];
    for (const layer of state.layers) {
      const id = layer.meta.id;
      const userVis = state.soloLayerId ? (state.soloLayerId === id) : (state.userVisible.get(id) !== false);
      const opacity = state.soloLayerId === id ? 1.0 : computeLayerOpacity(layer.meta.role, P);
      if (!userVis || opacity <= 0.004) continue;
      updateLayerVertices(layer, vt);
      visibleLayers.push({ layer, opacity });
    }

    gl.useProgram(progTex);
    gl.activeTexture(gl.TEXTURE0);
    gl.uniform1i(uTexLoc, 0);

    for (const { layer, opacity } of visibleLayers) {
      const id = layer.meta.id;
      const clipTo = layer.meta.clipTo;

      gl.bindVertexArray(layer.vao);
      gl.bindTexture(gl.TEXTURE_2D, layer.texture);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, layer.triBuf);

      if (clipStencilId[id]) {
        const refVal = clipStencilId[id];
        gl.enable(gl.STENCIL_TEST);
        gl.stencilFunc(gl.ALWAYS, refVal, 0xFF);
        gl.stencilOp(gl.KEEP, gl.KEEP, gl.REPLACE);
        gl.stencilMask(0xFF);

        gl.colorMask(false, false, false, false);
        gl.uniform1f(uMaskModeLoc, 1.0);
        gl.uniform1f(uOpacityLoc, 1.0);
        gl.drawElements(gl.TRIANGLES, layer.triCount, gl.UNSIGNED_SHORT, 0);

        gl.colorMask(true, true, true, true);
        gl.disable(gl.STENCIL_TEST);
        gl.uniform1f(uMaskModeLoc, 0.0);
        gl.uniform1f(uOpacityLoc, opacity);
        gl.drawElements(gl.TRIANGLES, layer.triCount, gl.UNSIGNED_SHORT, 0);
      } else if (clipTo && clipStencilId[clipTo] && state.soloLayerId !== id) {
        gl.enable(gl.STENCIL_TEST);
        gl.stencilMask(0x00);
        gl.stencilFunc(gl.EQUAL, clipStencilId[clipTo], 0xFF);
        gl.stencilOp(gl.KEEP, gl.KEEP, gl.KEEP);

        gl.uniform1f(uMaskModeLoc, 0.0);
        gl.uniform1f(uOpacityLoc, opacity);
        gl.drawElements(gl.TRIANGLES, layer.triCount, gl.UNSIGNED_SHORT, 0);
        gl.disable(gl.STENCIL_TEST);
      } else {
        gl.disable(gl.STENCIL_TEST);
        gl.uniform1f(uMaskModeLoc, 0.0);
        gl.uniform1f(uOpacityLoc, opacity);
        gl.drawElements(gl.TRIANGLES, layer.triCount, gl.UNSIGNED_SHORT, 0);
      }
    }

    if (state.wireframe) {
      gl.disable(gl.STENCIL_TEST);
      gl.useProgram(progWire);
      for (const { layer } of visibleLayers) {
        const g = layer.meta.group;
        let col = [0.42, 0.88, 1.0, 0.42];
        if (g === "Eye_R" || g === "Eye_L" || g === "Mouth") col = [1.0, 0.48, 0.78, 0.65];
        else if (g === "Hair" || g === "Back") col = [0.68, 0.56, 1.0, 0.45];
        else if (g === "FX") col = [1.0, 0.85, 0.35, 0.65];

        gl.uniform4f(uWireColorLoc, col[0], col[1], col[2], col[3]);
        gl.bindVertexArray(layer.vao);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, layer.wireBuf);
        gl.drawElements(gl.LINES, layer.wireCount, gl.UNSIGNED_SHORT, 0);
      }
    }

    gl.bindVertexArray(null);
  }

  // ---------------------------------------------------------------------------
  // 10. UI Binding & Webcam Face Capture Wiring
  // ---------------------------------------------------------------------------
  let toastTimer = null;
  function showToast(msg) {
    const el = document.getElementById("interaction-toast");
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 2600);
  }

  function triggerHeadpat() {
    state.headpatTimer = 2.8;
    state.springs.ahoge.v += 4.5;
    state.springs.earL.v += 2.6;
    state.springs.earR.v -= 2.6;
    state.springs.tail.v += 3.0;
    spawnHeadpatSparkles();
    const msgs = [
      "✨ 摸头好舒服喵~ (开心弯眼 + 星芒粒子)",
      "💗 呼噜呼噜~ 星光能量充满啦！",
      "🐱 猫耳动了喵！再多摸一下嘛~"
    ];
    showToast(msgs[Math.floor(Math.random() * msgs.length)]);
  }

  const sliderMap = new Map();
  function buildParamSliders() {
    const wrap = document.getElementById("param-sliders");
    wrap.innerHTML = "";
    for (const def of PARAM_DEFS) {
      const row = document.createElement("div");
      row.className = "param-row";
      row.innerHTML = `
        <div class="param-head">
          <span class="param-name">${def.label}</span>
          <span class="param-val" id="pval-${def.id}">${def.def.toFixed(2)}</span>
        </div>
        <input type="range" id="prng-${def.id}" min="${def.min}" max="${def.max}" step="${def.step}" value="${def.def}" />
      `;
      wrap.appendChild(row);
      const input = row.querySelector("input");
      const valEl = row.querySelector(".param-val");
      sliderMap.set(def.id, { input, valEl });

      input.addEventListener("input", () => {
        if (!state.manualParams) {
          state.manualParams = true;
          document.getElementById("chk-manual").checked = true;
        }
        const v = parseFloat(input.value);
        state.params[def.id] = v;
        valEl.textContent = v.toFixed(2);
      });
    }
  }

  function syncParamSlidersFromState() {
    for (const def of PARAM_DEFS) {
      const item = sliderMap.get(def.id);
      if (!item) continue;
      const v = state.params[def.id];
      item.input.value = v;
      item.valEl.textContent = v.toFixed(2);
    }
  }

  function buildLayerInspector() {
    const tree = document.getElementById("layer-tree");
    tree.innerHTML = "";
    const groupOrder = ["FX", "Hair", "Mouth", "Eye_L", "Eye_R", "Head", "Arms", "Body", "Legs", "Back"];
    const groupLabels = {
      FX: "08 · 悬浮星芒 FX",
      Hair: "07 · 统一发冠 / 前发 / 刘海投影 / 呆毛",
      Mouth: "06 · 口型系统 (闭/张/猫嘴)",
      Eye_L: "05 · 左眼金色 (6层独立裁剪)",
      Eye_R: "04 · 右眼粉红 (6层独立裁剪)",
      Head: "03 · 无颈素颜脸 / 腮红 / 猫耳",
      Arms: "02B · 广袖手臂 / 星芒飘带",
      Body: "02A · 躯干延颈 / 颈影 / 白褶裙 / 前裙",
      Legs: "02C · 完整双腿 / 堆堆袜 / 厚底鞋",
      Back: "01 · 遮挡补全后发 / 猫尾",
    };

    for (const g of groupOrder) {
      const groupLayers = state.layers.filter((l) => l.meta.group === g).reverse();
      if (!groupLayers.length) continue;

      const box = document.createElement("div");
      box.className = "layer-group";
      const hdr = document.createElement("div");
      hdr.className = "layer-group-hdr";
      hdr.innerHTML = `<span>${groupLabels[g] || g}</span><span>${groupLayers.length}</span>`;
      const list = document.createElement("div");
      list.className = "layer-list";

      for (const l of groupLayers) {
        const id = l.meta.id;
        state.userVisible.set(id, true);
        const item = document.createElement("div");
        item.className = "layer-item";
        item.dataset.id = id;
        item.innerHTML = `
          <span class="layer-item-name" title="${id}">${id}</span>
          <button class="mini-btn on btn-eye" title="显示/隐藏">👁</button>
          <button class="mini-btn btn-solo" title="单独检视此图层">Solo</button>
        `;
        item.querySelector(".btn-eye").addEventListener("click", () => {
          state.soloLayerId = null;
          state.userVisible.set(id, !(state.userVisible.get(id) !== false));
          refreshLayerTreeUI();
        });
        item.querySelector(".btn-solo").addEventListener("click", () => {
          state.soloLayerId = (state.soloLayerId === id) ? null : id;
          refreshLayerTreeUI();
        });
        list.appendChild(item);
      }

      hdr.addEventListener("click", () => {
        list.style.display = list.style.display === "none" ? "flex" : "none";
      });

      box.appendChild(hdr);
      box.appendChild(list);
      tree.appendChild(box);
    }
  }

  function refreshLayerTreeUI() {
    document.querySelectorAll(".layer-item").forEach((el) => {
      const id = el.dataset.id;
      const vis = state.soloLayerId ? (state.soloLayerId === id) : (state.userVisible.get(id) !== false);
      el.classList.toggle("muted", !vis);
      el.querySelector(".btn-eye").classList.toggle("on", state.userVisible.get(id) !== false);
      el.querySelector(".btn-solo").classList.toggle("on", state.soloLayerId === id);
    });
  }

  function setCameraPreset(preset) {
    document.querySelectorAll("[data-cam]").forEach((b) => b.classList.toggle("active", b.dataset.cam === preset));
    if (preset === "full") state.camTarget = { zoom: 0.94, panX: 0, panY: 0 };
    else if (preset === "bust") state.camTarget = { zoom: 1.72, panX: 0, panY: 0.42 };
    else if (preset === "face") state.camTarget = { zoom: 3.15, panX: 0, panY: 1.12 };
  }

  let trackerInstance = null;

  function syncWebcamButtons(active) {
    const dockBtn = document.getElementById("btn-webcam-dock");
    const mainBtn = document.getElementById("btn-webcam-main");
    if (dockBtn) {
      dockBtn.classList.toggle("active", active);
      dockBtn.textContent = active ? "📹 面捕运行中" : "📹 摄像头面捕";
    }
    if (mainBtn) {
      mainBtn.textContent = active ? "⏹ 关闭摄像头面部捕捉" : "📹 开启摄像头面部捕捉";
    }
  }

  async function toggleWebcamMocap() {
    if (!trackerInstance && window.WebcamFaceTracker) {
      trackerInstance = new window.WebcamFaceTracker();
    }
    if (!trackerInstance) return;
    if (trackerInstance.active) {
      trackerInstance.stop();
      syncWebcamButtons(false);
    } else {
      try {
        await trackerInstance.start();
        syncWebcamButtons(true);
      } catch {
        syncWebcamButtons(false);
      }
    }
  }

  function bindUIEvents() {
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
        document.querySelectorAll(".tab-body").forEach((p) => p.classList.remove("active"));
        btn.classList.add("active");
        document.getElementById(`tab-${btn.dataset.tab}`).classList.add("active");
      });
    });

    const sidebar = document.getElementById("sidebar");
    const toggleBtn = document.getElementById("sidebar-toggle");
    toggleBtn.addEventListener("click", () => {
      const collapsed = sidebar.classList.toggle("collapsed");
      toggleBtn.classList.toggle("is-collapsed", collapsed);
      toggleBtn.textContent = collapsed ? "❮" : "❯";
    });

    document.querySelectorAll("[data-cam]").forEach((btn) => {
      btn.addEventListener("click", () => setCameraPreset(btn.dataset.cam));
    });

    document.getElementById("btn-wireframe").addEventListener("click", (e) => {
      state.wireframe = !state.wireframe;
      e.currentTarget.classList.toggle("active", state.wireframe);
    });
    document.getElementById("btn-tracking").addEventListener("click", (e) => {
      state.tracking = !state.tracking;
      e.currentTarget.classList.toggle("active", state.tracking);
    });
    document.getElementById("btn-stars-fx").addEventListener("click", (e) => {
      state.starsFX = !state.starsFX;
      e.currentTarget.classList.toggle("active", state.starsFX);
    });
    document.getElementById("btn-headpat").addEventListener("click", triggerHeadpat);

    // Webcam Face Capture buttons & controls
    document.getElementById("btn-webcam-dock").addEventListener("click", toggleWebcamMocap);
    document.getElementById("btn-webcam-main").addEventListener("click", toggleWebcamMocap);
    document.getElementById("btn-webcam-cal").addEventListener("click", () => {
      if (trackerInstance && trackerInstance.active) trackerInstance.calibrate();
      else showToast("请先开启摄像头面部捕捉再校准中立姿态");
    });
    document.getElementById("btn-pip-cal").addEventListener("click", () => {
      if (trackerInstance) trackerInstance.calibrate();
    });
    document.getElementById("btn-pip-close").addEventListener("click", () => {
      if (trackerInstance && trackerInstance.active) {
        trackerInstance.stop();
        syncWebcamButtons(false);
      }
    });
    document.getElementById("btn-pip-mesh").addEventListener("click", () => {
      if (!trackerInstance) return;
      trackerInstance.showMesh = !trackerInstance.showMesh;
      document.getElementById("chk-cam-mesh").checked = trackerInstance.showMesh;
    });
    document.getElementById("chk-cam-mirror").addEventListener("change", (e) => {
      if (trackerInstance) trackerInstance.mirror = e.target.checked;
    });
    document.getElementById("chk-cam-mesh").addEventListener("change", (e) => {
      if (trackerInstance) trackerInstance.showMesh = e.target.checked;
    });
    document.getElementById("rng-cam-sens").addEventListener("input", (e) => {
      const v = parseFloat(e.target.value);
      document.getElementById("val-cam-sens").textContent = v.toFixed(2);
      if (trackerInstance) trackerInstance.sensitivity = v;
    });
    document.getElementById("rng-cam-smooth").addEventListener("input", (e) => {
      const v = parseFloat(e.target.value);
      document.getElementById("val-cam-smooth").textContent = v.toFixed(2);
      if (trackerInstance) trackerInstance.setSmoothness(v);
    });

    // Expressions
    document.querySelectorAll("[data-expr]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.dataset.expr;
        state.activeExprName = key;
        state.targetExpr = { ...EXPRESSIONS[key] };
        state.headpatTimer = 0;
        if (state.manualParams) {
          state.manualParams = false;
          document.getElementById("chk-manual").checked = false;
        }
        document.querySelectorAll("[data-expr]").forEach((b) => b.classList.toggle("active", b === btn));
      });
    });

    document.getElementById("chk-idle").addEventListener("change", (e) => { state.idleMotion = e.target.checked; });
    document.getElementById("chk-blink").addEventListener("change", (e) => { state.autoBlink = e.target.checked; });
    document.getElementById("chk-dance").addEventListener("change", (e) => { state.danceMode = e.target.checked; });
    document.getElementById("chk-demo-talk").addEventListener("change", (e) => { state.demoTalk = e.target.checked; });
    document.getElementById("chk-manual").addEventListener("change", (e) => { state.manualParams = e.target.checked; });

    document.getElementById("btn-reset-params").addEventListener("click", () => {
      state.manualParams = false;
      document.getElementById("chk-manual").checked = false;
      state.targetExpr = { ...EXPRESSIONS.default };
      for (const d of PARAM_DEFS) state.params[d.id] = d.def;
      syncParamSlidersFromState();
    });

    document.getElementById("btn-show-all-layers").addEventListener("click", () => {
      state.soloLayerId = null;
      for (const l of state.layers) state.userVisible.set(l.meta.id, true);
      refreshLayerTreeUI();
    });

    document.querySelectorAll("[data-bg]").forEach((btn) => {
      btn.addEventListener("click", () => {
        stageWrap.className = btn.dataset.bg;
        document.querySelectorAll("[data-bg]").forEach((b) => b.classList.toggle("active", b === btn));
      });
    });

    document.getElementById("rng-phys").addEventListener("input", (e) => {
      state.physicsStrength = parseFloat(e.target.value);
      document.getElementById("val-phys").textContent = state.physicsStrength.toFixed(2);
    });
    document.getElementById("rng-wind").addEventListener("input", (e) => {
      state.windStrength = parseFloat(e.target.value);
      document.getElementById("val-wind").textContent = state.windStrength.toFixed(2);
    });

    document.getElementById("btn-mic").addEventListener("click", async (e) => {
      const btn = e.currentTarget;
      if (state.micActive) {
        state.micActive = false;
        if (state.micStream) state.micStream.getTracks().forEach((tr) => tr.stop());
        state.micStream = null;
        state.micAnalyser = null;
        btn.textContent = "🎤 开启实时麦克风口型同步";
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const actx = new AudioContext();
        const src = actx.createMediaStreamSource(stream);
        const analyser = actx.createAnalyser();
        analyser.fftSize = 256;
        src.connect(analyser);
        state.micStream = stream;
        state.micAnalyser = analyser;
        state.micData = new Uint8Array(analyser.frequencyBinCount);
        state.micActive = true;
        btn.textContent = "⏹ 关闭麦克风同步 (监听中...)";
        showToast("🎤 麦克风口型同步已开启，对着麦克风说话试试！");
      } catch {
        showToast("⚠️ 无法访问麦克风，请改用「模拟说话口型演示」");
      }
    });

    document.getElementById("btn-snapshot").addEventListener("click", () => {
      renderFrame(0.016);
      const link = document.createElement("a");
      link.download = `starlight_catgirl_live2d_${Date.now()}.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();
      showToast("📸 已导出当前姿态透明 PNG 截图！");
    });

    window.addEventListener("mousemove", (e) => {
      const rect = stageWrap.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      state.mouseNX = Math.max(-1, Math.min(1, ((e.clientX - rect.left) / rect.width) * 2 - 1));
      state.mouseNY = Math.max(-1, Math.min(1, ((e.clientY - rect.top) / rect.height) * 2 - 1));

      if (state.dragging) {
        const dx = (e.clientX - state.dragStartX) / rect.width;
        const dy = (e.clientY - state.dragStartY) / rect.height;
        state.camTarget.panX = Math.max(-1.2, Math.min(1.2, state.dragCamX + dx));
        state.camTarget.panY = Math.max(-1.6, Math.min(2.0, state.dragCamY + dy));
      }
    });

    stageWrap.addEventListener("mousedown", (e) => {
      if (e.target !== canvas) return;
      state.dragging = true;
      state.dragStartX = e.clientX;
      state.dragStartY = e.clientY;
      state.dragCamX = state.camTarget.panX;
      state.dragCamY = state.camTarget.panY;
      state.pointerDownTime = performance.now();
    });

    window.addEventListener("mouseup", (e) => {
      if (!state.dragging) return;
      state.dragging = false;
      const moved = Math.hypot(e.clientX - state.dragStartX, e.clientY - state.dragStartY);
      const elapsed = performance.now() - state.pointerDownTime;
      if (moved < 6 && elapsed < 320 && e.target === canvas) {
        const rect = stageWrap.getBoundingClientRect();
        const ndcX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        const ndcY = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
        const vt = getViewTransform();
        const cx = (ndcX - vt.offsetX) / vt.scaleX;
        const cy = (-ndcY - vt.offsetY) / vt.scaleY;
        if (cx > 580 && cx < 1180 && cy > 40 && cy < 480) triggerHeadpat();
      }
    });

    stageWrap.addEventListener("wheel", (e) => {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.12 : 0.89;
      state.camTarget.zoom = Math.max(0.5, Math.min(4.2, state.camTarget.zoom * factor));
    }, { passive: false });
  }

  // ---------------------------------------------------------------------------
  // 11. Bootstrap
  // ---------------------------------------------------------------------------
  async function init() {
    try {
      const resp = await fetch("assets/model_manifest.json?v=8");
      const manifest = await resp.json();
      state.manifest = manifest;

      const loaderText = document.getElementById("loader-text");
      let loaded = 0;

      const textures = await Promise.all(
        manifest.layers.map(async (meta) => {
          const tex = await loadImageTexture(meta.src);
          loaded++;
          loaderText.textContent = `正在加载 2K Live2D 分层纹理 (${loaded}/${manifest.layers.length})...`;
          return { meta, tex };
        })
      );

      let totalVerts = 0;
      for (const { meta, tex } of textures) {
        const layerObj = buildLayerMesh(meta, tex);
        state.layers.push(layerObj);
        state.layerById.set(meta.id, layerObj);
        totalVerts += layerObj.numVerts;
      }
      state.totalVerts = totalVerts;

      const hudLayer = document.getElementById("hud-layer-count");
      const hudVert = document.getElementById("hud-vert-count");
      if (hudLayer) hudLayer.textContent = String(state.layers.length);
      if (hudVert) hudVert.textContent = totalVerts.toLocaleString();

      if (!window.__DIRECTOR_MODE) {
        buildParamSliders();
        buildLayerInspector();
        bindUIEvents();
      }

      const loadOv = document.getElementById("loading-overlay");
      if (loadOv) loadOv.classList.add("done");

      window.__live2dStudio = {
        ready: true,
        state,
        EXPRESSIONS,
        showToast,
        setFaceTracker: (ft) => { state.faceTracker = ft; },
        setExpression: (name) => {
          const btn = document.querySelector(`[data-expr="${name}"]`);
          if (btn) btn.click();
          else if (EXPRESSIONS[name]) {
            state.activeExprName = name;
            state.targetExpr = { ...EXPRESSIONS[name] };
          }
        },
        setCamera: setCameraPreset,
        triggerHeadpat,
        stepDirector: (dt) => {
          stepSimulation(dt);
          renderFrame(dt);
        },
      };

      if (window.__DIRECTOR_MODE) return;

      let lastTs = performance.now();
      function loop(now) {
        const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
        lastTs = now;

        stepSimulation(dt);
        renderFrame(dt);

        state.fpsFrames++;
        if (now - state.fpsLast >= 500) {
          const fps = Math.round((state.fpsFrames * 1000) / (now - state.fpsLast));
          document.getElementById("hud-fps").textContent = String(fps);
          state.fpsFrames = 0;
          state.fpsLast = now;
        }
        requestAnimationFrame(loop);
      }
      requestAnimationFrame(loop);
    } catch (err) {
      console.error(err);
      document.getElementById("loader-text").textContent = `加载失败: ${err.message}`;
    }
  }

  init();
})();
