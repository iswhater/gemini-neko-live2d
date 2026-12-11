/**
 * Starlight Catgirl — Real-Time Webcam Face Capture Module (VTube Studio-grade)
 * ==============================================================================
 * Powered by MediaPipe Tasks Vision FaceLandmarker:
 *  - 478 3D Facial Landmarks + 4x4 Head Pose Transformation Matrix (Yaw / Pitch / Roll)
 *  - 52 ARKit Blendshapes (Independent L/R Eye Blink & Wink, Gaze, L/R Brows,
 *    Jaw Open, Smile, Funnel/Pucker Vowels, Cheek Puff)
 *  - Adaptive One-Euro Filter per channel (zero jitter when still, instant fast tracking)
 *  - One-click Neutral Pose Calibration, Mirror Mode, Live PiP Landmark Visualizer
 *  - Automatic pure-JS optical centroid fallback if CDN is unreachable offline
 */

(() => {
  "use strict";

  // ---------------------------------------------------------------------------
  // 1. Adaptive One-Euro Filter (Casiez et al. — industry standard for VTubing)
  // ---------------------------------------------------------------------------
  class OneEuroFilter {
    constructor(minCutoff = 1.4, beta = 0.04, dCutoff = 1.0) {
      this.minCutoff = minCutoff;
      this.beta = beta;
      this.dCutoff = dCutoff;
      this.xPrev = null;
      this.dxPrev = 0;
    }
    static alpha(cutoff, dt) {
      const r = 2 * Math.PI * cutoff * dt;
      return r / (r + 1);
    }
    filter(x, dt) {
      if (this.xPrev === null) {
        this.xPrev = x;
        this.dxPrev = 0;
        return x;
      }
      const safeDt = Math.max(dt, 1 / 120);
      const dx = (x - this.xPrev) / safeDt;
      const aD = OneEuroFilter.alpha(this.dCutoff, safeDt);
      const dxHat = aD * dx + (1 - aD) * this.dxPrev;
      const cutoff = this.minCutoff + this.beta * Math.abs(dxHat);
      const aX = OneEuroFilter.alpha(cutoff, safeDt);
      const xHat = aX * x + (1 - aX) * this.xPrev;
      this.xPrev = xHat;
      this.dxPrev = dxHat;
      return xHat;
    }
    reset(val = null) {
      this.xPrev = val;
      this.dxPrev = 0;
    }
  }

  // Subset of landmark indices for crisp PiP face overlay drawing
  const FACE_OVAL_IDX = [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109, 10];
  const LEFT_EYE_IDX = [33, 160, 158, 133, 153, 144, 33];
  const RIGHT_EYE_IDX = [362, 385, 387, 263, 373, 380, 362];
  const LIPS_IDX = [61, 185, 40, 39, 37, 0, 267, 269, 270, 409, 291, 375, 321, 405, 314, 17, 84, 181, 91, 146, 61];
  const LEFT_BROW_IDX = [70, 63, 105, 66, 107];
  const RIGHT_BROW_IDX = [300, 293, 334, 296, 336];

  const MEDIAPIPE_BUNDLE = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs";
  const MEDIAPIPE_WASM = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm";
  const MEDIAPIPE_MODEL = "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";

  class WebcamFaceTracker {
    constructor() {
      this.active = false;
      this.loading = false;
      this.mode = "idle"; // "idle" | "mediapipe" | "fallback"
      this.mirror = true;
      this.showMesh = true;
      this.sensitivity = 1.0;
      this.smoothness = 0.55; // 0..1

      this.video = null;
      this.stream = null;
      this.landmarker = null;
      this.rafId = 0;
      this.lastVideoTime = -1;
      this.lastTs = performance.now();

      // Neutral pose calibration offsets
      this.cal = { yaw: 0, pitch: 0, roll: 0 };
      this.rawPose = { yaw: 0, pitch: 0, roll: 0 };

      // Offscreen canvas for fallback skin-centroid tracker
      this.fbCanvas = document.createElement("canvas");
      this.fbCanvas.width = 96;
      this.fbCanvas.height = 72;
      this.fbCtx = this.fbCanvas.getContext("2d", { willReadFrequently: true });

      // Filtered output payload pushed into Live2D engine every frame
      this.out = {
        detected: false,
        angleX: 0,
        angleY: 0,
        angleZ: 0,
        bodyX: 0,
        bodyZ: 0,
        eyeLOpen: 1,
        eyeROpen: 1,
        eyeSmile: 0,
        eyeBallX: 0,
        eyeBallY: 0,
        browLY: 0,
        browRY: 0,
        mouthOpenY: 0,
        mouthForm: 0,
        cheekPuff: 0,
      };

      this._initFilters();
      this._bindElements();
    }

    _initFilters() {
      const mc = 2.6 - this.smoothness * 2.0; // higher smoothness -> lower minCutoff
      const bt = 0.08 - this.smoothness * 0.055;
      this.filters = {
        angleX:     new OneEuroFilter(mc, bt),
        angleY:     new OneEuroFilter(mc, bt),
        angleZ:     new OneEuroFilter(mc, bt),
        eyeLOpen:   new OneEuroFilter(mc * 2.4, bt * 2.5),
        eyeROpen:   new OneEuroFilter(mc * 2.4, bt * 2.5),
        eyeSmile:   new OneEuroFilter(mc * 1.4, bt * 1.2),
        eyeBallX:   new OneEuroFilter(mc * 1.6, bt * 1.5),
        eyeBallY:   new OneEuroFilter(mc * 1.6, bt * 1.5),
        browLY:     new OneEuroFilter(mc * 1.5, bt * 1.5),
        browRY:     new OneEuroFilter(mc * 1.5, bt * 1.5),
        mouthOpenY: new OneEuroFilter(mc * 2.6, bt * 2.8),
        mouthForm:  new OneEuroFilter(mc * 1.8, bt * 1.8),
        cheekPuff:  new OneEuroFilter(mc * 1.5, bt * 1.2),
      };
    }

    _bindElements() {
      this.pipWrap = document.getElementById("cam-pip");
      this.pipCanvas = document.getElementById("cam-pip-canvas");
      this.pipCtx = this.pipCanvas ? this.pipCanvas.getContext("2d") : null;
      this.pipStatus = document.getElementById("cam-pip-status");
      this.pipTelemetry = document.getElementById("cam-pip-telemetry");
      this.statusBadge = document.getElementById("cam-status-badge");
    }

    setSmoothness(val) {
      this.smoothness = Math.max(0, Math.min(1, val));
      const mc = 2.6 - this.smoothness * 2.0;
      const bt = 0.08 - this.smoothness * 0.055;
      for (const [k, f] of Object.entries(this.filters)) {
        const mult = k.includes("Open") ? 2.4 : 1.0;
        f.minCutoff = mc * mult;
        f.beta = bt * mult;
      }
    }

    calibrate() {
      this.cal.yaw = this.rawPose.yaw;
      this.cal.pitch = this.rawPose.pitch;
      this.cal.roll = this.rawPose.roll;
      if (window.__live2dStudio && window.__live2dStudio.showToast) {
        window.__live2dStudio.showToast("🎯 已校准中立头部姿态！(Neutral Pose Calibrated)");
      }
    }

    async _ensureMediaPipe() {
      if (this.landmarker) return true;
      try {
        this._setStatus("正在加载 MediaPipe 52-Blendshape 引擎...", "loading");
        const vision = await import(MEDIAPIPE_BUNDLE);
        const fileset = await vision.FilesetResolver.forVisionTasks(MEDIAPIPE_WASM);
        try {
          this.landmarker = await vision.FaceLandmarker.createFromOptions(fileset, {
            baseOptions: { modelAssetPath: MEDIAPIPE_MODEL, delegate: "GPU" },
            outputFaceBlendshapes: true,
            outputFacialTransformationMatrixes: true,
            runningMode: "VIDEO",
            numFaces: 1,
            minFaceDetectionConfidence: 0.45,
            minFacePresenceConfidence: 0.45,
            minTrackingConfidence: 0.45,
          });
        } catch (gpuErr) {
          // Graceful fallback to CPU delegate if WebGPU/WebGL delegate unavailable
          this.landmarker = await vision.FaceLandmarker.createFromOptions(fileset, {
            baseOptions: { modelAssetPath: MEDIAPIPE_MODEL, delegate: "CPU" },
            outputFaceBlendshapes: true,
            outputFacialTransformationMatrixes: true,
            runningMode: "VIDEO",
            numFaces: 1,
          });
        }
        return true;
      } catch (err) {
        console.warn("[FaceTracker] MediaPipe unavailable, switching to local fallback tracker:", err);
        return false;
      }
    }

    _setStatus(text, kind = "idle") {
      if (this.statusBadge) {
        this.statusBadge.textContent = text;
        this.statusBadge.dataset.kind = kind;
      }
      if (this.pipStatus) {
        this.pipStatus.textContent = text;
      }
    }

    async start() {
      if (this.active || this.loading) return;
      this.loading = true;
      this._setStatus("请求摄像头权限中...", "loading");

      try {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          throw new Error("当前浏览器环境不支持摄像头 API (需 localhost 或 HTTPS)");
        }
        this.stream = await navigator.mediaDevices.getUserMedia({
          video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: "user", frameRate: { ideal: 30 } },
          audio: false,
        });

        this.video = document.createElement("video");
        this.video.srcObject = this.stream;
        this.video.muted = true;
        this.video.playsInline = true;
        await this.video.play();

        const mpOk = await this._ensureMediaPipe();
        this.mode = mpOk ? "mediapipe" : "fallback";
        this.active = true;
        this.loading = false;
        this.lastVideoTime = -1;
        this.lastTs = performance.now();
        this._initFilters();

        if (this.pipWrap) this.pipWrap.classList.add("visible");
        this._setStatus(
          mpOk ? "● MediaPipe 52维面捕运行中" : "● 本地轻量头部追踪中 (离线回退)",
          "active"
        );

        if (window.__live2dStudio && window.__live2dStudio.setFaceTracker) {
          window.__live2dStudio.setFaceTracker(this);
        }
        if (window.__live2dStudio && window.__live2dStudio.showToast) {
          window.__live2dStudio.showToast(
            mpOk
              ? "📹 摄像头 52-Blendshape 面捕已开启！试试眨单眼、张嘴或歪头~"
              : "📹 摄像头轻量头部追踪已开启！"
          );
        }
        this._loop();
      } catch (err) {
        this.loading = false;
        this.active = false;
        this._setStatus(`未开启 (${err.message || "权限被拒绝"})`, "error");
        if (window.__live2dStudio && window.__live2dStudio.showToast) {
          window.__live2dStudio.showToast(`⚠️ 摄像头开启失败：${err.message || "请检查浏览器权限"}`);
        }
        this.stop();
        throw err;
      }
    }

    stop() {
      this.active = false;
      this.loading = false;
      this.out.detected = false;
      if (this.rafId) {
        cancelAnimationFrame(this.rafId);
        this.rafId = 0;
      }
      if (this.stream) {
        this.stream.getTracks().forEach((t) => t.stop());
        this.stream = null;
      }
      if (this.video) {
        this.video.srcObject = null;
        this.video = null;
      }
      if (this.pipWrap) this.pipWrap.classList.remove("visible");
      this._setStatus("未开启", "idle");
      if (window.__live2dStudio && window.__live2dStudio.setFaceTracker) {
        window.__live2dStudio.setFaceTracker(null);
      }
    }

    _loop() {
      if (!this.active || !this.video) return;
      this.rafId = requestAnimationFrame(() => this._loop());

      const now = performance.now();
      const dt = Math.min(0.1, Math.max(0.005, (now - this.lastTs) / 1000));
      this.lastTs = now;

      if (this.video.readyState < 2) return;
      if (this.video.currentTime === this.lastVideoTime) return;
      this.lastVideoTime = this.video.currentTime;

      let landmarks = null;
      if (this.mode === "mediapipe" && this.landmarker) {
        const res = this.landmarker.detectForVideo(this.video, now);
        if (res.faceLandmarks && res.faceLandmarks.length > 0) {
          landmarks = res.faceLandmarks[0];
          this._processMediaPipeResult(res, dt);
        } else {
          this.out.detected = false;
        }
      } else {
        this._processFallbackTracker(dt);
      }

      this._drawPiP(landmarks);
    }

    _processMediaPipeResult(res, dt) {
      this.out.detected = true;
      const sens = this.sensitivity;
      const signM = this.mirror ? -1 : 1;

      // 1. Extract 3D Head Pose Euler Angles from 4x4 transformation matrix (column-major)
      let yawDeg = 0, pitchDeg = 0, rollDeg = 0;
      if (res.facialTransformationMatrixes && res.facialTransformationMatrixes.length > 0) {
        const m = res.facialTransformationMatrixes[0].data;
        // Rotation matrix R (column-major): m[0..2]=col0, m[4..6]=col1, m[8..10]=col2
        const r00 = m[0], r10 = m[1], r20 = m[2];
        const r21 = m[6], r22 = m[10];
        const sy = Math.hypot(r00, r10);
        if (sy > 1e-5) {
          pitchDeg = Math.atan2(r21, r22) * (180 / Math.PI);
          yawDeg = Math.atan2(-r20, sy) * (180 / Math.PI);
          rollDeg = Math.atan2(r10, r00) * (180 / Math.PI);
        }
      }

      this.rawPose.yaw = yawDeg;
      this.rawPose.pitch = pitchDeg;
      this.rawPose.roll = rollDeg;

      const relYaw = (yawDeg - this.cal.yaw) * signM * 1.15 * sens;
      const relPitch = -(pitchDeg - this.cal.pitch) * 1.25 * sens;
      const relRoll = (rollDeg - this.cal.roll) * signM * 1.05 * sens;

      this.out.angleX = Math.max(-30, Math.min(30, this.filters.angleX.filter(relYaw, dt)));
      this.out.angleY = Math.max(-30, Math.min(30, this.filters.angleY.filter(relPitch, dt)));
      this.out.angleZ = Math.max(-30, Math.min(30, this.filters.angleZ.filter(relRoll, dt)));
      this.out.bodyX = Math.max(-10, Math.min(10, this.out.angleX * 0.25));
      this.out.bodyZ = Math.max(-10, Math.min(10, this.out.angleZ * 0.22));

      // 2. Parse 52 ARKit Blendshapes
      const bs = Object.create(null);
      if (res.faceBlendshapes && res.faceBlendshapes.length > 0) {
        for (const cat of res.faceBlendshapes[0].categories) {
          bs[cat.categoryName] = cat.score;
        }
      }

      // Note: In Live2D convention, our viewer's LEFT eye is EyeR (pink), viewer's RIGHT eye is EyeL (gold).
      // In mirror mode, user's camera-left eye maps to character's viewer-left (EyeR)!
      const blinkUserL = bs.eyeBlinkLeft || 0;
      const blinkUserR = bs.eyeBlinkRight || 0;
      const wideUserL = bs.eyeWideLeft || 0;
      const wideUserR = bs.eyeWideRight || 0;

      // Smooth blink threshold mapping (0.12..0.62 -> full open..full closed)
      const mapEye = (blink, wide) => {
        const closed = Math.max(0, Math.min(1, (blink - 0.14) / 0.44));
        const open = 1.0 - closed + wide * 0.25;
        return Math.max(0, Math.min(1.2, open));
      };

      const rawEyeR = this.mirror ? mapEye(blinkUserR, wideUserR) : mapEye(blinkUserL, wideUserL);
      const rawEyeL = this.mirror ? mapEye(blinkUserL, wideUserL) : mapEye(blinkUserR, wideUserR);

      this.out.eyeROpen = this.filters.eyeROpen.filter(rawEyeR, dt);
      this.out.eyeLOpen = this.filters.eyeLOpen.filter(rawEyeL, dt);

      // Eye Gaze (Look In/Out/Up/Down)
      const lookX_L = (bs.eyeLookOutLeft || 0) - (bs.eyeLookInLeft || 0);
      const lookX_R = (bs.eyeLookInRight || 0) - (bs.eyeLookOutRight || 0);
      const rawGazeX = ((lookX_L + lookX_R) * 0.5) * (this.mirror ? -1.4 : 1.4) * sens;
      const rawGazeY = (((bs.eyeLookUpLeft || 0) + (bs.eyeLookUpRight || 0)) * 0.5 -
                        ((bs.eyeLookDownLeft || 0) + (bs.eyeLookDownRight || 0)) * 0.5) * 1.4 * sens;

      this.out.eyeBallX = Math.max(-1, Math.min(1, this.filters.eyeBallX.filter(rawGazeX, dt)));
      this.out.eyeBallY = Math.max(-1, Math.min(1, this.filters.eyeBallY.filter(rawGazeY, dt)));

      // Independent Left/Right Eyebrows
      const browInner = bs.browInnerUp || 0;
      const rawBrowUserL = (browInner * 0.6 + (bs.browOuterUpLeft || 0) * 0.9 - (bs.browDownLeft || 0) * 1.1) * 1.3;
      const rawBrowUserR = (browInner * 0.6 + (bs.browOuterUpRight || 0) * 0.9 - (bs.browDownRight || 0) * 1.1) * 1.3;
      const bR = this.mirror ? rawBrowUserR : rawBrowUserL;
      const bL = this.mirror ? rawBrowUserL : rawBrowUserR;

      this.out.browRY = Math.max(-1, Math.min(1, this.filters.browRY.filter(bR, dt)));
      this.out.browLY = Math.max(-1, Math.min(1, this.filters.browLY.filter(bL, dt)));

      // Mouth Open, Smile, Funnel/Pucker Vowels
      const jaw = bs.jawOpen || 0;
      const smile = ((bs.mouthSmileLeft || 0) + (bs.mouthSmileRight || 0)) * 0.5;
      const frown = ((bs.mouthFrownLeft || 0) + (bs.mouthFrownRight || 0)) * 0.5;
      const pucker = Math.max(bs.mouthPucker || 0, bs.mouthFunnel || 0);

      const rawMouthOpen = Math.max(0, Math.min(1, (jaw - 0.04) * 2.15));
      const rawMouthForm = Math.max(-1, Math.min(1, smile * 1.35 - pucker * 1.1 - frown * 0.8));
      const rawEyeSmile = Math.max(0, Math.min(1, (smile - 0.58) * 2.4)) * (1.0 - Math.min(1, (this.out.eyeLOpen + this.out.eyeROpen) * 0.3));

      this.out.mouthOpenY = this.filters.mouthOpenY.filter(rawMouthOpen, dt);
      this.out.mouthForm = this.filters.mouthForm.filter(rawMouthForm, dt);
      this.out.eyeSmile = this.filters.eyeSmile.filter(rawEyeSmile, dt);

      const rawPuff = Math.max(0, Math.min(1, (bs.cheekPuff || 0) * 1.8));
      this.out.cheekPuff = this.filters.cheekPuff.filter(rawPuff, dt);

      if (this.pipTelemetry) {
        this.pipTelemetry.textContent =
          `YAW ${this.out.angleX.toFixed(0)}° · PIT ${this.out.angleY.toFixed(0)}° · ROL ${this.out.angleZ.toFixed(0)}° | M ${(this.out.mouthOpenY * 100).toFixed(0)}%`;
      }
    }

    _processFallbackTracker(dt) {
      // Lightweight pure-JS YCbCr skin centroid head tracker (offline fallback)
      const w = 96, h = 72;
      this.fbCtx.drawImage(this.video, 0, 0, w, h);
      const data = this.fbCtx.getImageData(0, 0, w, h).data;
      let sx = 0, sy = 0, cnt = 0;
      for (let y = 6; y < h - 6; y++) {
        for (let x = 10; x < w - 10; x++) {
          const i = (y * w + x) * 4;
          const r = data[i], g = data[i + 1], b = data[i + 2];
          const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
          const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;
          if (cr > 133 && cr < 173 && cb > 77 && cb < 127) {
            sx += x;
            sy += y;
            cnt++;
          }
        }
      }
      if (cnt > 80) {
        this.out.detected = true;
        const cx = (sx / cnt) / w * 2 - 1;
        const cy = (sy / cnt) / h * 2 - 1;
        const signM = this.mirror ? -1 : 1;
        this.rawPose.yaw = cx * 35;
        this.rawPose.pitch = cy * 28;
        this.rawPose.roll = 0;
        this.out.angleX = Math.max(-30, Math.min(30, this.filters.angleX.filter((this.rawPose.yaw - this.cal.yaw) * signM * this.sensitivity, dt)));
        this.out.angleY = Math.max(-30, Math.min(30, this.filters.angleY.filter(-(this.rawPose.pitch - this.cal.pitch) * this.sensitivity, dt)));
        this.out.angleZ = this.out.angleX * 0.35;
        this.out.bodyX = this.out.angleX * 0.22;
        this.out.bodyZ = this.out.angleZ * 0.2;
        this.out.eyeBallX = Math.max(-1, Math.min(1, this.out.angleX / 25));
        this.out.eyeBallY = Math.max(-1, Math.min(1, this.out.angleY / 25));
        this.out.eyeLOpen = 1;
        this.out.eyeROpen = 1;
      } else {
        this.out.detected = false;
      }
    }

    _drawPiP(landmarks) {
      if (!this.pipCtx || !this.video) return;
      const cw = this.pipCanvas.width;
      const ch = this.pipCanvas.height;
      const ctx = this.pipCtx;

      ctx.save();
      ctx.clearRect(0, 0, cw, ch);
      if (this.mirror) {
        ctx.translate(cw, 0);
        ctx.scale(-1, 1);
      }
      ctx.drawImage(this.video, 0, 0, cw, ch);

      if (landmarks && this.showMesh) {
        const drawPath = (indices, color, width = 1.4) => {
          ctx.beginPath();
          for (let k = 0; k < indices.length; k++) {
            const pt = landmarks[indices[k]];
            const px = pt.x * cw;
            const py = pt.y * ch;
            if (k === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.strokeStyle = color;
          ctx.lineWidth = width;
          ctx.stroke();
        };

        drawPath(FACE_OVAL_IDX, "rgba(155, 135, 255, 0.72)", 1.3);
        drawPath(LEFT_EYE_IDX, "rgba(244, 114, 182, 0.95)", 1.6);
        drawPath(RIGHT_EYE_IDX, "rgba(251, 191, 36, 0.95)", 1.6);
        drawPath(LEFT_BROW_IDX, "rgba(56, 189, 248, 0.85)", 1.3);
        drawPath(RIGHT_BROW_IDX, "rgba(56, 189, 248, 0.85)", 1.3);
        drawPath(LIPS_IDX, "rgba(244, 114, 182, 0.9)", 1.5);

        // Draw subtle cyan landmark dots
        ctx.fillStyle = "rgba(180, 235, 255, 0.45)";
        for (let i = 0; i < landmarks.length; i += 6) {
          const pt = landmarks[i];
          ctx.fillRect(pt.x * cw - 0.8, pt.y * ch - 0.8, 1.6, 1.6);
        }
      }
      ctx.restore();
    }
  }

  window.WebcamFaceTracker = WebcamFaceTracker;
})();
