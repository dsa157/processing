/**
 * Genuary 2026 - Day 19: 16x16
 * Seamless Kinetic Cube Loop (Standalone Pure JavaScript / WebGL2 Version)
 * Version: 2026.12.15.13.41.00
 * Author: dsa157@gmail.com
 *
 * Description:
 * Zero-dependency, standalone vanilla JavaScript implementation of the 3D kinetic
 * lattice cube (16x16x16) using raw WebGL2 (no Three.js or external libraries).
 * True 3D cube with equal width (900px), height (900px), and depth (900px).
 * Uses GPU-accelerated WebGL2 instanced rendering for 4,096 3D node spheres,
 * dynamic vertex buffer updates for 11,520 curved links, and built-in damped
 * pointer/wheel orbit controls.
 */

(function () {
  "use strict";

  // --- Global Parameters ---
  let SKETCH_WIDTH = 800;       // Canvas viewport width (Default: 800)
  let SKETCH_HEIGHT = 800;      // Canvas viewport height (Default: 800)
  let SEED_VALUE = 42;          // Global random seed (Default: 42)
  let MAX_FRAMES = 900;         // Frames for seamless rotation cycle (Default: 900)
  let ANIMATION_SPEED = 30;     // Target animation frame rate (Default: 30)

  // --- Transformation Timing ---
  let CYCLE_DURATION = 300;     // Frames for one full loop cycle (Default: 300)
  let HOLD_RATIO = 0.2;         // Ratio of cycle spent as a rigid cube (Default: 0.2)

  // --- Grid & 3D Dimensions (True Cube: Width = Height = Depth = 900px) ---
  let GRID_X = 16;              // Number of points along X-axis (Default: 16)
  let GRID_Y = 16;              // Number of points along Y-axis (Default: 16)
  let GRID_Z = 16;              // Number of points along Z-axis (Default: 16)
  let CUBE_WIDTH = 900.0;       // Total physical width of cube (Default: 900.0)
  let CUBE_HEIGHT = 900.0;      // Total physical height of cube (Default: 900.0)
  let CUBE_DEPTH = 900.0;       // Total physical depth of cube (Default: 900.0)
  let SPHERE_SIZE = 6.0;        // Radius of node spheres (Default: 6.0)
  let SPHERE_DETAIL = 10;       // Sphere geometry segments (Default: 10)
  let BEZIER_STRENGTH = 100.0;  // Amplitude of curved link displacements (Default: 100.0)
  let BEZIER_SEGMENTS = 2;      // Subdivisions for 3D quadratic curve interpolation (Default: 2)
  let ROTATION_X_FACTOR = 0.5;  // Multiplier for X-axis rotation relative to Y-axis (Default: 0.5)
  let BEZIER_Z_SPEED = 0.5;     // Phase multiplier for bezier Z-axis drift (Default: 0.5)

  // --- Camera & Orbit Controls ---
  let CAMERA_DISTANCE = 2300;   // Camera distance along Z-axis (Default: 2300)
  let CAMERA_FOV = 45;          // Camera field of view in degrees (Default: 45)
  let CAMERA_NEAR = 10;         // Camera near clipping plane (Default: 10)
  let CAMERA_FAR = 15000;       // Camera far clipping plane (Default: 15000)
  let ORBIT_DAMPING = 0.05;     // Orbit damping factor (Default: 0.05)
  let ORBIT_ROTATE_SPEED = 0.005; // Radians per pixel dragged (Default: 0.005)
  let ORBIT_ZOOM_FACTOR = 1.08; // Zoom multiplier per wheel step (Default: 1.08)
  let ORBIT_MIN_DISTANCE = 400; // Minimum camera orbit radius (Default: 400)
  let ORBIT_MAX_DISTANCE = 6000; // Maximum camera orbit radius (Default: 6000)
  let CLICK_DRAG_THRESHOLD = 5; // Max pointer movement in px to count as a click (Default: 5)

  // --- Motion & Wobble Dynamics ---
  let WOBBLE_XY_AMP = 35.0;     // Amplitude of XY position oscillation (Default: 35.0)
  let WOBBLE_Z_AMP = 45.0;      // Amplitude of Z position oscillation (Default: 45.0)
  let WOBBLE_SPEED_XY = 2.0;    // Oscillation frequency multiplier on XY (Default: 2.0)

  // --- Color Palette Setup (Adobe Kuler / Color Schemes) ---
  const PALETTES = [
    // Palette 0: Industrial Red
    ["#1A1A1D", "#6F2232", "#950740", "#C3073F", "#4E4E50"],
    // Palette 1: Cyberpunk Neon
    ["#011627", "#FDFFFC", "#2EC4B6", "#E71D36", "#FFFF1C"],
    // Palette 2: Cool Slate
    ["#2D3142", "#4F5D75", "#BFC0C0", "#FFFFFF", "#EF8354"],
    // Palette 3: Lavender Dark
    ["#0B0D17", "#FCF6F5", "#807182", "#CBAACB", "#6B5B95"],
    // Palette 4: Grayscale Monochrome
    ["#000000", "#333333", "#666666", "#999999", "#CCCCCC"]
  ];

  let PALETTE_INDEX = 1;        // Selected palette index [0-4] (Default: 1)
  let INVERT_BG = false;        // Invert background flag (Default: false)
  let BG_COLOR_INDEX = 0;       // Palette index for normal background (Default: 0)
  let BG_INVERT_INDEX = 3;      // Palette index for inverted background (Default: 3)
  let LINK_COLOR_INDEX = 2;     // Palette index for connecting line links (Default: 2)
  let NODE_COLOR_INDEX = 3;     // Palette index for spheres (Default: 3)
  let LINE_ALPHA = 0.6;         // Transparency alpha for connecting links [0.0 - 1.0] (Default: 0.6)

  // --- WebGL2 & Scene Internals ---
  let canvas, gl;
  let sphereProgram, lineProgram;
  let sphereVAO, lineVAO;
  let instanceOffsetBuffer, linePositionBuffer;
  let sphereIndexCount = 0;
  let totalLineVertices = 0;

  let sphereUniforms = {};
  let lineUniforms = {};

  let anchors = [];
  let links = [];
  let instanceOffsets;
  let linePositions;
  let bezierBasis = [];
  let frameCount = 0;
  let isPlaying = true;

  // Color state (RGB floats 0..1)
  let bgRGB = [0, 0, 0];
  let nodeRGB = [1, 1, 1];
  let linkRGB = [1, 1, 1];

  // Preallocated 4x4 matrices (column-major)
  let projMatrix = new Float32Array(16);
  let viewMatrix = new Float32Array(16);
  let modelMatrix = new Float32Array(16);
  let vpMatrix = new Float32Array(16);
  let mvpMatrix = new Float32Array(16);

  // Orbit camera state (spherical coordinates around origin)
  let orbit = {
    radius: CAMERA_DISTANCE,
    targetRadius: CAMERA_DISTANCE,
    theta: 0,
    targetTheta: 0,
    phi: Math.PI * 0.5,
    targetPhi: Math.PI * 0.5,
    isDragging: false,
    pointerId: null,
    lastX: 0,
    lastY: 0,
    downX: 0,
    downY: 0,
    dragged: false
  };

  // Preallocated trigonometric lookup arrays
  let cosXTable = new Float32Array(GRID_X);
  let sinYTable = new Float32Array(GRID_Y);
  let sinZTable = new Float32Array(GRID_Z);
  let halfCosXTable = new Float32Array(GRID_X);
  let halfSinYTable = new Float32Array(GRID_Y);
  let halfSinZTable = new Float32Array(GRID_Z);
  let sinWobbleY = new Float32Array(GRID_Y);
  let cosWobbleX = new Float32Array(GRID_X);
  let sinWobbleZ = new Float32Array(GRID_X + GRID_Y);

  // --- Math Helpers ---
  function hexToRGB(hex) {
    let clean = hex.replace("#", "");
    let num = parseInt(clean, 16);
    return [
      ((num >> 16) & 255) / 255,
      ((num >> 8) & 255) / 255,
      (num & 255) / 255
    ];
  }

  function setPerspective(out, fovDeg, aspect, near, far) {
    let f = 1.0 / Math.tan((fovDeg * Math.PI) / 360.0);
    let nf = 1.0 / (near - far);
    out.fill(0);
    out[0] = f / aspect;
    out[5] = f;
    out[10] = (far + near) * nf;
    out[11] = -1.0;
    out[14] = 2.0 * far * near * nf;
  }

  function setLookAt(out, ex, ey, ez, tx, ty, tz, ux, uy, uz) {
    let zx = ex - tx;
    let zy = ey - ty;
    let zz = ez - tz;
    let len = Math.hypot(zx, zy, zz) || 1;
    zx /= len; zy /= len; zz /= len;

    let xx = uy * zz - uz * zy;
    let xy = uz * zx - ux * zz;
    let xz = ux * zy - uy * zx;
    len = Math.hypot(xx, xy, xz) || 1;
    xx /= len; xy /= len; xz /= len;

    let yx = zy * xz - zz * xy;
    let yy = zz * xx - zx * xz;
    let yz = zx * xy - zy * xx;

    out[0] = xx; out[1] = yx; out[2] = zx; out[3] = 0;
    out[4] = xy; out[5] = yy; out[6] = zy; out[7] = 0;
    out[8] = xz; out[9] = yz; out[10] = zz; out[11] = 0;
    out[12] = -(xx * ex + xy * ey + xz * ez);
    out[13] = -(yx * ex + yy * ey + yz * ez);
    out[14] = -(zx * ex + zy * ey + zz * ez);
    out[15] = 1;
  }

  // Matches Three.js default Euler 'XYZ' order with rotZ = 0 (Rx * Ry)
  function setRotationXY(out, rotX, rotY) {
    let cx = Math.cos(rotX), sx = Math.sin(rotX);
    let cy = Math.cos(rotY), sy = Math.sin(rotY);

    out[0] = cy;       out[1] = sx * sy;   out[2] = -cx * sy; out[3] = 0;
    out[4] = 0;        out[5] = cx;        out[6] = sx;       out[7] = 0;
    out[8] = sy;       out[9] = -sx * cy;  out[10] = cx * cy; out[11] = 0;
    out[12] = 0;       out[13] = 0;        out[14] = 0;       out[15] = 1;
  }

  function multiplyMat4(out, a, b) {
    for (let col = 0; col < 4; col++) {
      let c4 = col * 4;
      let b0 = b[c4], b1 = b[c4 + 1], b2 = b[c4 + 2], b3 = b[c4 + 3];
      out[c4]     = a[0] * b0 + a[4] * b1 + a[8]  * b2 + a[12] * b3;
      out[c4 + 1] = a[1] * b0 + a[5] * b1 + a[9]  * b2 + a[13] * b3;
      out[c4 + 2] = a[2] * b0 + a[6] * b1 + a[10] * b2 + a[14] * b3;
      out[c4 + 3] = a[3] * b0 + a[7] * b1 + a[11] * b2 + a[15] * b3;
    }
  }

  // --- Shader & Geometry Helpers ---
  function compileShader(type, source) {
    let shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      let info = gl.getShaderInfoLog(shader);
      gl.deleteShader(shader);
      throw new Error("Shader compile error: " + info);
    }
    return shader;
  }

  function createProgram(vsSource, fsSource) {
    let vs = compileShader(gl.VERTEX_SHADER, vsSource);
    let fs = compileShader(gl.FRAGMENT_SHADER, fsSource);
    let prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      let info = gl.getProgramInfoLog(prog);
      gl.deleteProgram(prog);
      throw new Error("Program link error: " + info);
    }
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    return prog;
  }

  function buildSphereGeometry(radius, widthSegments, heightSegments) {
    let vertices = [];
    let indices = [];

    for (let iy = 0; iy <= heightSegments; iy++) {
      let v = iy / heightSegments;
      let phi = v * Math.PI;
      let sinPhi = Math.sin(phi);
      let cosPhi = Math.cos(phi);

      for (let ix = 0; ix <= widthSegments; ix++) {
        let u = ix / widthSegments;
        let theta = u * Math.PI * 2;
        let x = -radius * Math.cos(theta) * sinPhi;
        let y = radius * cosPhi;
        let z = radius * Math.sin(theta) * sinPhi;
        vertices.push(x, y, z);
      }
    }

    let stride = widthSegments + 1;
    for (let iy = 0; iy < heightSegments; iy++) {
      for (let ix = 0; ix < widthSegments; ix++) {
        let a = iy * stride + ix + 1;
        let b = iy * stride + ix;
        let c = (iy + 1) * stride + ix;
        let d = (iy + 1) * stride + ix + 1;

        if (iy !== 0) indices.push(a, b, d);
        if (iy !== heightSegments - 1) indices.push(b, c, d);
      }
    }

    return {
      vertices: new Float32Array(vertices),
      indices: new Uint16Array(indices)
    };
  }

  // --- Lattice & Curve Setup ---
  function initBezierBasis() {
    bezierBasis = [];
    for (let s = 0; s <= BEZIER_SEGMENTS; s++) {
      let u = s / BEZIER_SEGMENTS;
      let invU = 1.0 - u;
      bezierBasis.push({
        c0: invU * invU,
        c1: 2.0 * invU * u,
        c2: u * u
      });
    }
  }

  function buildLattice() {
    let spacingX = CUBE_WIDTH / (GRID_X - 1);
    let spacingY = CUBE_HEIGHT / (GRID_Y - 1);
    let spacingZ = CUBE_DEPTH / (GRID_Z - 1);

    anchors = [];
    for (let z = 0; z < GRID_Z; z++) {
      for (let y = 0; y < GRID_Y; y++) {
        for (let x = 0; x < GRID_X; x++) {
          let posX = -(CUBE_WIDTH / 2) + x * spacingX;
          let posY = -(CUBE_HEIGHT / 2) + y * spacingY;
          let posZ = -(CUBE_DEPTH / 2) + z * spacingZ;
          anchors.push({
            ox: posX, oy: posY, oz: posZ,
            cx: posX, cy: posY, cz: posZ,
            ix: x, iy: y, iz: z
          });
        }
      }
    }

    links = [];
    for (let i = 0; i < anchors.length; i++) {
      let a = anchors[i];
      if (a.ix < GRID_X - 1) links.push({ a: a, b: anchors[i + 1] });
      if (a.iy < GRID_Y - 1) links.push({ a: a, b: anchors[i + GRID_X] });
      if (a.iz < GRID_Z - 1) links.push({ a: a, b: anchors[i + GRID_X * GRID_Y] });
    }
  }

  function initWebGLResources() {
    // 1. Instanced Sphere Program
    const sphereVS = `#version 300 es
      layout(location = 0) in vec3 aPosition;
      layout(location = 1) in vec3 aInstanceOffset;
      uniform mat4 uMVP;
      void main() {
        gl_Position = uMVP * vec4(aPosition + aInstanceOffset, 1.0);
      }
    `;
    const sphereFS = `#version 300 es
      precision mediump float;
      uniform vec3 uColor;
      out vec4 fragColor;
      void main() {
        fragColor = vec4(uColor, 1.0);
      }
    `;
    sphereProgram = createProgram(sphereVS, sphereFS);
    sphereUniforms = {
      uMVP: gl.getUniformLocation(sphereProgram, "uMVP"),
      uColor: gl.getUniformLocation(sphereProgram, "uColor")
    };

    // 2. Line Segments Program
    const lineVS = `#version 300 es
      layout(location = 0) in vec3 aPosition;
      uniform mat4 uMVP;
      void main() {
        gl_Position = uMVP * vec4(aPosition, 1.0);
      }
    `;
    const lineFS = `#version 300 es
      precision mediump float;
      uniform vec3 uColor;
      uniform float uAlpha;
      out vec4 fragColor;
      void main() {
        fragColor = vec4(uColor, uAlpha);
      }
    `;
    lineProgram = createProgram(lineVS, lineFS);
    lineUniforms = {
      uMVP: gl.getUniformLocation(lineProgram, "uMVP"),
      uColor: gl.getUniformLocation(lineProgram, "uColor"),
      uAlpha: gl.getUniformLocation(lineProgram, "uAlpha")
    };

    // 3. Sphere VAO + Buffers
    let sphereGeo = buildSphereGeometry(SPHERE_SIZE, SPHERE_DETAIL, SPHERE_DETAIL);
    sphereIndexCount = sphereGeo.indices.length;

    sphereVAO = gl.createVertexArray();
    gl.bindVertexArray(sphereVAO);

    let sphereVertexBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, sphereVertexBuf);
    gl.bufferData(gl.ARRAY_BUFFER, sphereGeo.vertices, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);

    instanceOffsets = new Float32Array(anchors.length * 3);
    instanceOffsetBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, instanceOffsetBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, instanceOffsets.byteLength, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);
    gl.vertexAttribDivisor(1, 1);

    let sphereIndexBuf = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, sphereIndexBuf);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, sphereGeo.indices, gl.STATIC_DRAW);

    // 4. Line Segments VAO + Dynamic Buffer
    let totalSegments = links.length * BEZIER_SEGMENTS;
    totalLineVertices = totalSegments * 2;
    linePositions = new Float32Array(totalLineVertices * 3);

    lineVAO = gl.createVertexArray();
    gl.bindVertexArray(lineVAO);

    linePositionBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, linePositionBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, linePositions.byteLength, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);

    gl.bindVertexArray(null);
  }

  // --- Color Management ---
  function updateBackgroundColor() {
    let bgHex = INVERT_BG
      ? PALETTES[PALETTE_INDEX][BG_INVERT_INDEX]
      : PALETTES[PALETTE_INDEX][BG_COLOR_INDEX];
    bgRGB = hexToRGB(bgHex);
  }

  function updateColors() {
    updateBackgroundColor();
    nodeRGB = hexToRGB(PALETTES[PALETTE_INDEX][NODE_COLOR_INDEX]);
    linkRGB = hexToRGB(PALETTES[PALETTE_INDEX][LINK_COLOR_INDEX]);
  }

  // --- Orbit Controls (Pointer + Wheel) ---
  function initControls() {
    canvas.style.touchAction = "none";
    canvas.style.cursor = "grab";

    canvas.addEventListener("pointerdown", function (e) {
      if (orbit.isDragging) return;
      orbit.isDragging = true;
      orbit.pointerId = e.pointerId;
      orbit.lastX = e.clientX;
      orbit.lastY = e.clientY;
      orbit.downX = e.clientX;
      orbit.downY = e.clientY;
      orbit.dragged = false;
      canvas.setPointerCapture(e.pointerId);
      canvas.style.cursor = "grabbing";
    });

    canvas.addEventListener("pointermove", function (e) {
      if (!orbit.isDragging || e.pointerId !== orbit.pointerId) return;
      let dx = e.clientX - orbit.lastX;
      let dy = e.clientY - orbit.lastY;
      orbit.lastX = e.clientX;
      orbit.lastY = e.clientY;

      if (Math.hypot(e.clientX - orbit.downX, e.clientY - orbit.downY) > CLICK_DRAG_THRESHOLD) {
        orbit.dragged = true;
      }

      orbit.targetTheta -= dx * ORBIT_ROTATE_SPEED;
      orbit.targetPhi -= dy * ORBIT_ROTATE_SPEED;
      orbit.targetPhi = Math.max(0.05, Math.min(Math.PI - 0.05, orbit.targetPhi));
    });

    function endDrag(e) {
      if (!orbit.isDragging || e.pointerId !== orbit.pointerId) return;
      orbit.isDragging = false;
      canvas.style.cursor = "grab";
      if (!orbit.dragged) {
        PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
        updateColors();
      }
    }

    canvas.addEventListener("pointerup", endDrag);
    canvas.addEventListener("pointercancel", endDrag);

    canvas.addEventListener("wheel", function (e) {
      e.preventDefault();
      if (e.deltaY > 0) {
        orbit.targetRadius *= ORBIT_ZOOM_FACTOR;
      } else if (e.deltaY < 0) {
        orbit.targetRadius /= ORBIT_ZOOM_FACTOR;
      }
      orbit.targetRadius = Math.max(
        ORBIT_MIN_DISTANCE,
        Math.min(ORBIT_MAX_DISTANCE, orbit.targetRadius)
      );
    }, { passive: false });
  }

  function updateOrbitCamera() {
    orbit.theta += (orbit.targetTheta - orbit.theta) * ORBIT_DAMPING;
    orbit.phi += (orbit.targetPhi - orbit.phi) * ORBIT_DAMPING;
    orbit.radius += (orbit.targetRadius - orbit.radius) * ORBIT_DAMPING;

    let sinPhi = Math.sin(orbit.phi);
    let eyeX = orbit.radius * sinPhi * Math.sin(orbit.theta);
    let eyeY = orbit.radius * Math.cos(orbit.phi);
    let eyeZ = orbit.radius * sinPhi * Math.cos(orbit.theta);

    setLookAt(viewMatrix, eyeX, eyeY, eyeZ, 0, 0, 0, 0, 1, 0);
  }

  // --- Main Animation Loop ---
  function animate() {
    requestAnimationFrame(animate);

    updateOrbitCamera();

    if (isPlaying) {
      let progress = (frameCount % CYCLE_DURATION) / CYCLE_DURATION;
      let morphFactor;
      if (progress < HOLD_RATIO) {
        morphFactor = 0;
      } else {
        let internalTheta = ((progress - HOLD_RATIO) / (1.0 - HOLD_RATIO)) * Math.PI;
        morphFactor = Math.sin(internalTheta);
      }

      let t = ((frameCount % CYCLE_DURATION) / CYCLE_DURATION) * Math.PI * 2;
      let offset = morphFactor * BEZIER_STRENGTH;
      let halfOffset = offset * 0.5;

      for (let x = 0; x < GRID_X; x++) {
        let cosVal = Math.cos(t + x);
        cosXTable[x] = cosVal * offset;
        halfCosXTable[x] = cosVal * halfOffset;
        cosWobbleX[x] = Math.cos(t * WOBBLE_SPEED_XY + x) * (WOBBLE_XY_AMP * morphFactor);
      }
      for (let y = 0; y < GRID_Y; y++) {
        let sinVal = Math.sin(t + y);
        sinYTable[y] = sinVal * offset;
        halfSinYTable[y] = sinVal * halfOffset;
        sinWobbleY[y] = Math.sin(t * WOBBLE_SPEED_XY + y) * (WOBBLE_XY_AMP * morphFactor);
      }
      for (let z = 0; z < GRID_Z; z++) {
        let sinZVal = Math.sin(t * BEZIER_Z_SPEED + z);
        sinZTable[z] = sinZVal * offset;
        halfSinZTable[z] = sinZVal * halfOffset;
      }
      for (let k = 0; k < GRID_X + GRID_Y; k++) {
        sinWobbleZ[k] = Math.sin(t + k) * (WOBBLE_Z_AMP * morphFactor);
      }

      // Update all 4,096 anchor positions and GPU instance offsets
      let offsetPtr = 0;
      for (let i = 0; i < anchors.length; i++) {
        let a = anchors[i];
        a.cx = a.ox + sinWobbleY[a.iy];
        a.cy = a.oy + cosWobbleX[a.ix];
        a.cz = a.oz + sinWobbleZ[a.ix + a.iy];

        instanceOffsets[offsetPtr++] = a.cx;
        instanceOffsets[offsetPtr++] = a.cy;
        instanceOffsets[offsetPtr++] = a.cz;
      }

      gl.bindBuffer(gl.ARRAY_BUFFER, instanceOffsetBuffer);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, instanceOffsets);

      // Update all 11,520 links
      let ptr = 0;
      if (morphFactor < 0.001 && BEZIER_SEGMENTS === 2) {
        // Rigid Hold Phase: straight connections
        for (let i = 0; i < links.length; i++) {
          let a = links[i].a;
          let b = links[i].b;
          let midX = (a.cx + b.cx) * 0.5;
          let midY = (a.cy + b.cy) * 0.5;
          let midZ = (a.cz + b.cz) * 0.5;

          linePositions[ptr++] = a.cx; linePositions[ptr++] = a.cy; linePositions[ptr++] = a.cz;
          linePositions[ptr++] = midX; linePositions[ptr++] = midY; linePositions[ptr++] = midZ;

          linePositions[ptr++] = midX; linePositions[ptr++] = midY; linePositions[ptr++] = midZ;
          linePositions[ptr++] = b.cx; linePositions[ptr++] = b.cy; linePositions[ptr++] = b.cz;
        }
      } else if (BEZIER_SEGMENTS === 2) {
        // Morph Phase: smooth 2-segment quadratic Bezier midpoint interpolation
        for (let i = 0; i < links.length; i++) {
          let link = links[i];
          let a = link.a;
          let b = link.b;
          let ax = a.cx, ay = a.cy, az = a.cz;
          let bx = b.cx, by = b.cy, bz = b.cz;

          let qx = (ax + bx) * 0.5 + halfCosXTable[a.ix];
          let qy = (ay + by) * 0.5 + halfSinYTable[b.iy];
          let qz = (az + bz) * 0.5 + halfSinZTable[a.iz];

          linePositions[ptr++] = ax; linePositions[ptr++] = ay; linePositions[ptr++] = az;
          linePositions[ptr++] = qx; linePositions[ptr++] = qy; linePositions[ptr++] = qz;

          linePositions[ptr++] = qx; linePositions[ptr++] = qy; linePositions[ptr++] = qz;
          linePositions[ptr++] = bx; linePositions[ptr++] = by; linePositions[ptr++] = bz;
        }
      } else {
        // Multi-segment quadratic Bezier loop
        for (let i = 0; i < links.length; i++) {
          let link = links[i];
          let a = link.a;
          let b = link.b;
          let ax = a.cx, ay = a.cy, az = a.cz;
          let bx = b.cx, by = b.cy, bz = b.cz;

          let cx = (ax + bx) * 0.5 + cosXTable[a.ix];
          let cy = (ay + by) * 0.5 + sinYTable[b.iy];
          let cz = (az + bz) * 0.5 + sinZTable[a.iz];

          for (let s = 0; s < BEZIER_SEGMENTS; s++) {
            let b0 = bezierBasis[s];
            let b1 = bezierBasis[s + 1];

            linePositions[ptr++] = b0.c0 * ax + b0.c1 * cx + b0.c2 * bx;
            linePositions[ptr++] = b0.c0 * ay + b0.c1 * cy + b0.c2 * by;
            linePositions[ptr++] = b0.c0 * az + b0.c1 * cz + b0.c2 * bz;

            linePositions[ptr++] = b1.c0 * ax + b1.c1 * cx + b1.c2 * bx;
            linePositions[ptr++] = b1.c0 * ay + b1.c1 * cy + b1.c2 * by;
            linePositions[ptr++] = b1.c0 * az + b1.c1 * cz + b1.c2 * bz;
          }
        }
      }

      gl.bindBuffer(gl.ARRAY_BUFFER, linePositionBuffer);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, linePositions);

      // Scene Rotation (Centered at Origin)
      let globalRotation = ((frameCount % MAX_FRAMES) / MAX_FRAMES) * Math.PI * 2;
      setRotationXY(modelMatrix, globalRotation * ROTATION_X_FACTOR, globalRotation);

      frameCount++;
    }

    // Compute MVP = Projection * View * Model
    multiplyMat4(vpMatrix, projMatrix, viewMatrix);
    multiplyMat4(mvpMatrix, vpMatrix, modelMatrix);

    // Clear framebuffer
    gl.clearColor(bgRGB[0], bgRGB[1], bgRGB[2], 1.0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    // Draw opaque instanced spheres
    gl.disable(gl.BLEND);
    gl.depthMask(true);
    gl.useProgram(sphereProgram);
    gl.uniformMatrix4fv(sphereUniforms.uMVP, false, mvpMatrix);
    gl.uniform3fv(sphereUniforms.uColor, nodeRGB);
    gl.bindVertexArray(sphereVAO);
    gl.drawElementsInstanced(gl.TRIANGLES, sphereIndexCount, gl.UNSIGNED_SHORT, 0, anchors.length);

    // Draw alpha-blended connecting lines
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    gl.useProgram(lineProgram);
    gl.uniformMatrix4fv(lineUniforms.uMVP, false, mvpMatrix);
    gl.uniform3fv(lineUniforms.uColor, linkRGB);
    gl.uniform1f(lineUniforms.uAlpha, LINE_ALPHA);
    gl.bindVertexArray(lineVAO);
    gl.drawArrays(gl.LINES, 0, totalLineVertices);

    gl.bindVertexArray(null);
    gl.depthMask(true);
  }

  // --- Keyboard Controls ---
  function handleKeyDown(e) {
    if (e.key === "b" || e.key === "B") {
      INVERT_BG = !INVERT_BG;
      updateBackgroundColor();
    } else if (e.key === " ") {
      e.preventDefault();
      isPlaying = !isPlaying;
    }
  }

  // --- Bootstrap ---
  function initScene() {
    let container = document.getElementById("canvas-container");
    if (!container) {
      document.documentElement.style.height = "100%";
      document.body.style.margin = "0";
      document.body.style.padding = "0";
      document.body.style.height = "100%";
      document.body.style.backgroundColor = "#0b0c10";
      document.body.style.display = "flex";
      document.body.style.justifyContent = "center";
      document.body.style.alignItems = "center";
      document.body.style.overflow = "hidden";

      container = document.createElement("div");
      container.id = "canvas-container";
      document.body.appendChild(container);
    }

    canvas = document.createElement("canvas");
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(SKETCH_WIDTH * dpr);
    canvas.height = Math.round(SKETCH_HEIGHT * dpr);
    canvas.style.width = SKETCH_WIDTH + "px";
    canvas.style.height = SKETCH_HEIGHT + "px";
    canvas.style.display = "block";
    canvas.style.boxShadow = "0 12px 40px rgba(0, 0, 0, 0.6)";
    canvas.style.borderRadius = "4px";
    container.appendChild(canvas);

    gl = canvas.getContext("webgl2", { antialias: true, alpha: false });
    if (!gl) {
      container.textContent = "WebGL2 is not supported in this browser.";
      container.style.color = "#ffffff";
      container.style.fontFamily = "sans-serif";
      return;
    }

    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);

    setPerspective(projMatrix, CAMERA_FOV, SKETCH_WIDTH / SKETCH_HEIGHT, CAMERA_NEAR, CAMERA_FAR);
    setRotationXY(modelMatrix, 0, 0);

    initBezierBasis();
    buildLattice();
    initWebGLResources();
    updateColors();
    initControls();

    window.addEventListener("keydown", handleKeyDown);
    animate();
  }

  if (document.readyState === "loading") {
    window.addEventListener("DOMContentLoaded", initScene);
  } else {
    initScene();
  }
})();
