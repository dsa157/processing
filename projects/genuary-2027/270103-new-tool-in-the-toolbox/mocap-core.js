/**
 * Shared Live Video & MediaPipe Mocap Bridge
 * Version: 2026.12.22.12.36.00
 *
 * Provides webcam capture, optional MediaPipe HandLandmarker & FaceLandmarker
 * tracking via @mediapipe/tasks-vision (CDN), and deterministic synthetic
 * hand/face landmark motion so every sketch renders immediately even without
 * camera permissions or network access.
 */

export const MOCAP_DEFAULTS = {
  VIDEO_WIDTH: 640,          // default: 640
  VIDEO_HEIGHT: 480,         // default: 480
  MAX_HANDS: 2,              // default: 2
  MAX_FACES: 1,              // default: 1
  SYNTHETIC_SPEED: 1.0,      // default: 1.0
  MIRROR_VIDEO: true,        // default: true
  AUTO_START_CAM: true,      // default: true
  MEDIAPIPE_WASM_URL: 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm',
  HAND_MODEL_URL: 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',
  FACE_MODEL_URL: 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task',
};

export const FINGERTIP_INDICES = [4, 8, 12, 16, 20]; // thumb, index, middle, ring, pinky
export const HAND_CONNECTIONS = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [0, 9], [9, 10], [10, 11], [11, 12],
  [0, 13], [13, 14], [14, 15], [15, 16],
  [0, 17], [17, 18], [18, 19], [19, 20],
  [5, 9], [9, 13], [13, 17],
];

// Deterministic PRNG (Mulberry32)
export function createSeededRandom(seed) {
  let a = seed >>> 0;
  return function nextRand() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Convert normalized MediaPipe landmark [0..1] to Three.js world space centered at origin
export function landmarkToWorld(lm, widthWorld, heightWorld, depthScale = 2.0, mirror = true) {
  const x = (mirror ? (1 - lm.x) : lm.x) - 0.5;
  const y = 0.5 - lm.y;
  const z = -(lm.z || 0) * depthScale;
  return {
    x: x * widthWorld,
    y: y * heightWorld,
    z,
  };
}

// Generate synthetic 21-point hand landmarks in normalized [0..1] coordinates
function generateSyntheticHand(side, t) {
  const sign = side === 0 ? -1 : 1;
  const phase = side * 1.4;
  const cx = 0.5 + sign * (0.19 + 0.055 * Math.sin(t * 0.7 + phase));
  const cy = 0.56 + 0.06 * Math.cos(t * 0.9 + phase);
  const cz = 0.04 * Math.sin(t * 0.55 + phase);
  const rotZ = sign * (-0.35 + 0.25 * Math.sin(t * 0.6 + phase));
  const pinch = 0.5 + 0.5 * Math.sin(t * 1.1 + phase);
  const spread = 0.85 + 0.28 * Math.sin(t * 0.5 + phase * 0.7);

  const cosR = Math.cos(rotZ);
  const sinR = Math.sin(rotZ);
  const pts = [];

  const toLm = (lx, ly, lz) => ({
    x: cx + lx * cosR - ly * sinR,
    y: cy + lx * sinR + ly * cosR,
    z: cz + lz,
  });

  // 0: wrist
  pts.push(toLm(0, 0.11, 0));

  // 1-4: thumb
  const thumbCurl = pinch * 0.45;
  pts.push(toLm(-sign * 0.04, 0.065, -0.01));
  pts.push(toLm(-sign * 0.07, 0.025, -0.02));
  pts.push(toLm(-sign * (0.095 - thumbCurl * 0.04), -0.015, -0.025));
  pts.push(toLm(-sign * (0.11 - thumbCurl * 0.065), -0.05 + thumbCurl * 0.02, -0.03));

  // 5-20: four fingers
  const fingerDefs = [
    { xOff: -sign * 0.045 * spread, len: 0.135, curl: thumbCurl * 0.9 },
    { xOff: -sign * 0.012 * spread, len: 0.155, curl: 0.12 + 0.18 * Math.sin(t * 1.3 + phase) },
    { xOff: sign * 0.022 * spread, len: 0.145, curl: 0.15 + 0.2 * Math.cos(t * 1.1 + phase) },
    { xOff: sign * 0.055 * spread, len: 0.118, curl: 0.22 + 0.22 * Math.sin(t * 0.95 + phase) },
  ];

  for (const f of fingerDefs) {
    const mcpX = f.xOff;
    const mcpY = -0.005;
    pts.push(toLm(mcpX, mcpY, 0));
    pts.push(toLm(mcpX * 1.1, mcpY - f.len * 0.42, -f.curl * 0.03));
    pts.push(toLm(mcpX * 1.18, mcpY - f.len * 0.74, -f.curl * 0.06));
    pts.push(toLm(mcpX * 1.24, mcpY - f.len * (1.0 - f.curl * 0.35), -f.curl * 0.09));
  }

  return pts;
}

// Generate synthetic 120-point structured face oval/grid landmarks in [0..1]
// Mimics key MediaPipe FaceLandmarker regions so meshes, cross-hatching, and rays work
function generateSyntheticFace(t) {
  const yaw = 0.28 * Math.sin(t * 0.45);
  const pitch = 0.14 * Math.sin(t * 0.33 + 0.8);
  const roll = 0.12 * Math.cos(t * 0.27);
  const jawOpen = 0.5 + 0.5 * Math.sin(t * 0.9);
  const gazeX = 0.5 + 0.25 * Math.sin(t * 0.8);
  const gazeY = 0.44 + 0.15 * Math.cos(t * 0.6);

  const cosY = Math.cos(yaw);
  const sinY = Math.sin(yaw);
  const cosP = Math.cos(pitch);
  const sinP = Math.sin(pitch);
  const cosR = Math.cos(roll);
  const sinR = Math.sin(roll);

  const transform = (vx, vy, vz) => {
    // Yaw
    let x1 = vx * cosY + vz * sinY;
    let z1 = -vx * sinY + vz * cosY;
    let y1 = vy;
    // Pitch
    let y2 = y1 * cosP - z1 * sinP;
    let z2 = y1 * sinP + z1 * cosP;
    let x2 = x1;
    // Roll
    let x3 = x2 * cosR - y2 * sinR;
    let y3 = x2 * sinR + y2 * cosR;
    return { x: 0.5 + x3, y: 0.48 + y3, z: z2 };
  };

  const pts = [];
  const rings = 9;
  const segs = 16;
  for (let r = 0; r < rings; r++) {
    const v = (r / (rings - 1)) * 2 - 1; // -1 (forehead) to 1 (chin)
    const widthProfile = Math.sqrt(Math.max(0.05, 1 - v * v * 0.92)) * (v > 0.2 ? 1 - (v - 0.2) * 0.35 : 1);
    const vyBase = v * 0.19;
    const jawDrop = v > 0.35 ? jawOpen * 0.035 * (v - 0.35) : 0;
    for (let s = 0; s < segs; s++) {
      const a = (s / segs) * Math.PI * 2;
      const vx = Math.cos(a) * 0.125 * widthProfile;
      let vz = Math.sin(a) * 0.095 * widthProfile;
      // Sculpt nose bridge protrusion
      const frontFactor = Math.max(0, Math.sin(a));
      const noseBump = Math.exp(-Math.pow((v - 0.05) * 4.5, 2)) * Math.pow(frontFactor, 4) * 0.055;
      // Cheekbone ridges
      const cheekBump = Math.exp(-Math.pow((v - 0.1) * 4.0, 2)) * Math.exp(-Math.pow((Math.abs(vx) - 0.065) * 18, 2)) * frontFactor * 0.022;
      vz += noseBump + cheekBump;
      pts.push(transform(vx, vyBase + jawDrop, vz));
    }
  }

  return {
    landmarks: pts,
    pose: { yaw, pitch, roll, jawOpen, gazeX, gazeY },
    headCenter: transform(0, 0, 0),
    noseTip: transform(0, 0.02, 0.135),
    leftEye: transform(-0.042, -0.045, 0.078),
    rightEye: transform(0.042, -0.045, 0.078),
    mouthCenter: transform(0, 0.088 + jawOpen * 0.022, 0.082),
    browCenter: transform(0, -0.095, 0.088),
  };
}

/**
 * Create a reusable MocapController bound to a hidden <video> element.
 * Supports live MediaPipe tracking when the user enables camera, and falls back
 * seamlessly to synthetic landmarks.
 */
export function createMocapController(options = {}) {
  const {
    enableHands = true,
    enableFace = true,
    syntheticSpeed = MOCAP_DEFAULTS.SYNTHETIC_SPEED,
  } = options;

  const video = document.createElement('video');
  video.playsInline = true;
  video.muted = true;
  video.autoplay = true;
  video.width = MOCAP_DEFAULTS.VIDEO_WIDTH;
  video.height = MOCAP_DEFAULTS.VIDEO_HEIGHT;

  let stream = null;
  let handLandmarker = null;
  let faceLandmarker = null;
  let isLive = false;
  let isLoading = false;
  let lastVideoTime = -1;
  let statusText = 'Synthetic mode (click Enable Cam for live tracking)';
  let onStatusChange = null;

  let cachedHands = [];
  let cachedHandedness = [];
  let cachedFace = null;

  function setStatus(msg) {
    statusText = msg;
    if (typeof onStatusChange === 'function') onStatusChange(msg, isLive, isLoading);
  }

  async function enableCamera() {
    if (isLive || isLoading) return isLive;
    isLoading = true;
    setStatus('Starting camera...');
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: MOCAP_DEFAULTS.VIDEO_WIDTH },
          height: { ideal: MOCAP_DEFAULTS.VIDEO_HEIGHT },
          facingMode: 'user',
        },
        audio: false,
      });
      video.srcObject = stream;
      await video.play();
      isLive = true;
      setStatus('Loading MediaPipe models...');

      try {
        const vision = await import('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14');
        const fileset = await vision.FilesetResolver.forVisionTasks(MOCAP_DEFAULTS.MEDIAPIPE_WASM_URL);
        if (enableHands) {
          handLandmarker = await vision.HandLandmarker.createFromOptions(fileset, {
            baseOptions: { modelAssetPath: MOCAP_DEFAULTS.HAND_MODEL_URL, delegate: 'GPU' },
            runningMode: 'VIDEO',
            numHands: MOCAP_DEFAULTS.MAX_HANDS,
          });
        }
        if (enableFace) {
          faceLandmarker = await vision.FaceLandmarker.createFromOptions(fileset, {
            baseOptions: { modelAssetPath: MOCAP_DEFAULTS.FACE_MODEL_URL, delegate: 'GPU' },
            runningMode: 'VIDEO',
            numFaces: MOCAP_DEFAULTS.MAX_FACES,
          });
        }
        setStatus('Live MediaPipe tracking active');
      } catch (mpErr) {
        console.warn('MediaPipe load fallback (video active, synthetic landmarks):', mpErr);
        setStatus('Live video active (synthetic landmarks fallback)');
      }
    } catch (camErr) {
      console.warn('Camera unavailable, staying in synthetic mode:', camErr);
      isLive = false;
      setStatus('Camera denied/unavailable — synthetic mode');
    } finally {
      isLoading = false;
    }
    return isLive;
  }

  function disableCamera() {
    if (stream) {
      stream.getTracks().forEach((tr) => tr.stop());
      stream = null;
    }
    video.srcObject = null;
    isLive = false;
    setStatus('Synthetic mode');
  }

  function update(timeSec) {
    const t = timeSec * syntheticSpeed;
    const nowMs = performance.now();

    if (isLive && video.readyState >= 2 && video.currentTime !== lastVideoTime) {
      lastVideoTime = video.currentTime;
      if (handLandmarker) {
        try {
          const res = handLandmarker.detectForVideo(video, nowMs);
          cachedHands = res.landmarks || [];
          cachedHandedness = (res.handedness || []).map((h) => (h && h[0] && h[0].categoryName) || 'Unknown');
        } catch {
          cachedHands = [];
          cachedHandedness = [];
        }
      }
      if (faceLandmarker) {
        try {
          const res = faceLandmarker.detectForVideo(video, nowMs);
          if (res.faceLandmarks && res.faceLandmarks.length > 0) {
            const lm = res.faceLandmarks[0];
            const nose = lm[1] || lm[0];
            const leftEye = lm[33] || lm[0];
            const rightEye = lm[263] || lm[0];
            const upperLip = lm[13] || lm[0];
            const lowerLip = lm[14] || lm[0];
            const forehead = lm[10] || lm[0];
            const dx = rightEye.x - leftEye.x;
            const dy = rightEye.y - leftEye.y;
            const roll = Math.atan2(dy, dx);
            const yaw = (nose.x - (leftEye.x + rightEye.x) * 0.5) * 4.5;
            const pitch = (nose.y - (forehead.y + lowerLip.y) * 0.5) * 3.5;
            const jawOpen = Math.min(1, Math.hypot(lowerLip.x - upperLip.x, lowerLip.y - upperLip.y) * 14);
            cachedFace = {
              landmarks: lm,
              pose: { yaw, pitch, roll, jawOpen, gazeX: (leftEye.x + rightEye.x) * 0.5, gazeY: (leftEye.y + rightEye.y) * 0.5 },
              headCenter: { x: (leftEye.x + rightEye.x) * 0.5, y: nose.y, z: nose.z || 0 },
              noseTip: nose,
              leftEye,
              rightEye,
              mouthCenter: { x: (upperLip.x + lowerLip.x) * 0.5, y: (upperLip.y + lowerLip.y) * 0.5, z: upperLip.z || 0 },
              browCenter: forehead,
            };
          } else {
            cachedFace = null;
          }
        } catch {
          cachedFace = null;
        }
      }
    }

    const usingLiveHands = isLive && handLandmarker && cachedHands.length > 0;
    const hands = usingLiveHands
      ? cachedHands
      : [generateSyntheticHand(0, t), generateSyntheticHand(1, t)];
    const handedness = usingLiveHands
      ? cachedHandedness
      : ['Left', 'Right'];

    const face = (isLive && faceLandmarker && cachedFace)
      ? cachedFace
      : generateSyntheticFace(t);

    return {
      hands,
      handedness,
      face,
      isLive,
      video,
      videoReady: isLive && video.readyState >= 2,
      time: t,
    };
  }

  return {
    video,
    enableCamera,
    disableCamera,
    update,
    getStatus: () => statusText,
    setOnStatusChange: (fn) => { onStatusChange = fn; },
    dispose: () => {
      disableCamera();
      try { handLandmarker?.close?.(); } catch {}
      try { faceLandmarker?.close?.(); } catch {}
    },
  };
}

/**
 * Shared canvas/renderer/UI helper enforcing SKILL.md rules:
 * viewport clamping to MAX_WIDTH x MAX_HEIGHT, PADDING, centering,
 * palette cycling on click, and optional live camera toggle button.
 */
export function computeCanvasSize(maxWidth, maxHeight, padding) {
  if (localStorage.getItem('cc_mobile_view') === 'true') {
    return { width: 480, height: 800 };
  }
  const vw = (window.visualViewport && window.visualViewport.width) || window.innerWidth;
  const vh = (window.visualViewport && window.visualViewport.height) || window.innerHeight;
  const isMobile = vw < 600 || vh < 600;
  const pad = isMobile ? Math.min(padding, 8) : padding;
  const availW = Math.max(200, vw - pad * 2);
  const availH = Math.max(200, vh - pad * 2);
  const width = Math.min(maxWidth, availW);
  const height = Math.min(maxHeight, availH);
  return { width, height };
}

export function attachCameraButton(mocap, parent = document.body, autoStart = MOCAP_DEFAULTS.AUTO_START_CAM) {
  const btn = document.createElement('button');
  btn.textContent = autoStart ? 'Starting Cam...' : 'Enable Live Cam';
  const toolbar = document.getElementById('toolbar');
  if (toolbar) {
    btn.style.cssText = 'padding:4px 10px;font:12px/1.2 monospace;background:#262626;color:#f0f0f0;border:1px solid rgba(255,255,255,0.32);cursor:pointer;white-space:nowrap;';
    toolbar.appendChild(btn);
  } else {
    btn.style.cssText = 'position:fixed;top:max(12px,env(safe-area-inset-top,12px));right:12px;z-index:999;padding:6px 12px;font:12px/1.2 monospace;background:rgba(20,20,20,0.88);color:#f0f0f0;border:1px solid rgba(255,255,255,0.32);cursor:pointer;white-space:nowrap;';
    parent.appendChild(btn);
  }

  // Ensure mobile orientation / address-bar / mobileviewchange re-trigger sketch resize handlers
  const triggerResize = () => window.dispatchEvent(new Event('resize'));
  window.addEventListener('orientationchange', () => setTimeout(triggerResize, 120));
  window.addEventListener('mobileviewchange', triggerResize);
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', triggerResize);
  }
  setTimeout(triggerResize, 60);

  btn.addEventListener('click', async (ev) => {
    ev.stopPropagation();
    if (!mocap.video.srcObject) {
      btn.textContent = 'Loading...';
      const ok = await mocap.enableCamera();
      btn.textContent = ok ? 'Disable Live Cam' : 'Retry Live Cam';
    } else {
      mocap.disableCamera();
      btn.textContent = 'Enable Live Cam';
    }
  });

  if (autoStart) {
    mocap.enableCamera().then((ok) => {
      btn.textContent = ok ? 'Disable Live Cam' : 'Retry Live Cam';
    });
  }
  return btn;
}

export function createTextSpriteTexture(THREE_NS, text, colorHex = '#f4efe6', font = '16px monospace', bgHex = null) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (bgHex) {
    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  } else {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  }
  ctx.font = font;
  ctx.fillStyle = colorHex;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, canvas.width / 2, canvas.height / 2);
  const tex = new THREE_NS.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

// Create a mirrored dimmed webcam backdrop plane positioned behind 3D overlays
export function createVideoBackdrop(THREE_NS, mocap, width = 8, height = 6, opacity = 0.22) {
  const tex = new THREE_NS.VideoTexture(mocap.video);
  tex.colorSpace = THREE_NS.SRGBColorSpace;
  tex.wrapS = THREE_NS.RepeatWrapping;
  tex.repeat.x = -1;
  tex.offset.x = 1;
  const mat = new THREE_NS.MeshBasicMaterial({
    map: tex,
    transparent: true,
    opacity,
    depthWrite: false,
    depthTest: false,
  });
  const mesh = new THREE_NS.Mesh(new THREE_NS.PlaneGeometry(width, height), mat);
  mesh.position.z = -2.2;
  mesh.renderOrder = -10;
  mesh.visible = false;
  return {
    mesh,
    sync(frame) {
      mesh.visible = Boolean(frame.videoReady);
    },
    setOpacity(val) {
      mat.opacity = val;
    },
  };
}

// Safely attach a global reference to THREE if caller passes it
export function createLabelCanvasTexture(THREE_NS, lines, colorHex = '#f4efe6', font = 'bold 24px Georgia, serif', bgHex = null) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');
  if (bgHex) {
    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  } else {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  }
  ctx.font = font;
  ctx.fillStyle = colorHex;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const arr = Array.isArray(lines) ? lines : [String(lines)];
  const step = canvas.height / (arr.length + 1);
  arr.forEach((line, idx) => {
    ctx.fillText(line, canvas.width / 2, step * (idx + 1));
  });
  const tex = new THREE_NS.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}
