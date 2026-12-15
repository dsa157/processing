/**
 * Coiled Springs: Generative Grid of Pulses and Dynamic Staggered Animations (Standalone JS)
 * Author: dsa157@gmail.com
 * Version: 2026.12.15.13.55.00
 * Description: Fully self-contained standalone JavaScript + WebGL sketch displaying a grid of
 *              coiled springs viewed from above. Requires no external libraries, no import maps,
 *              and no external HTML/CSS files—styles, canvas container, orbit camera,
 *              custom GLSL shaders, and bloom post-processing are all built in.
 */

(() => {
    'use strict';

    // ==========================================
    // ⚙️ GLOBAL PARAMETERS
    // ==========================================
    const PARAMS = {
        // System Configs
        VERSION: "2026.12.15.13.55.00",        // 2026.10.02.17.55.00 - Incrementing version timestamp (Rule 6)
        SEED: 424242,                          // 424242 - Global PRNG seed for reproducibility (Rule 4)
        PALETTE_INDEX: 0,                      // 0 - Selected color palette index (0-4) (Rule 13)
        BACKGROUND_COLOR_INDEX: 0,             // 0 - Index from selected palette for background (Rule 11)

        // Canvas Constraints
        CANVAS_WIDTH: 800,                     // 480 - Output locked canvas width (pixels)
        CANVAS_HEIGHT: 800,                    // 800 - Output locked canvas height (pixels)

        // Grid settings
        GRID_ROWS: 8,                          // 8 - Number of rows in the 2D grid
        GRID_COLS: 8,                          // 4 - Number of columns in the 2D grid
        GRID_SPACING: 1.0,                     // 1.6 - Spatial spacing between spring centers

        // Spring Geometry Settings
        POINTS_PER_SPRING: 120,                // 120 - Detail points per spring line
        BASE_TURNS: 5.5,                       // 5.5 - Base spiral turns count (winds)
        TURNS_DELTA: 1.8,                      // 1.8 - Amplitude of turns tightening/loosening
        INNER_RADIUS: 0.1,                     // 0.1 - Inner radius of the spiral spring
        OUTER_RADIUS: 0.65,                    // 0.65 - Base outer radius of the spring
        RADIUS_DELTA: 0.15,                    // 0.15 - Outer radius shrinkage delta when tightening
        RADIUS_POWER: 1.0,                     // 1.0 - Power distribution of radius (1.0 = Archimedean)
        SPRING_HEIGHT: 0.6,                    // 0.6 - Helical 3D height depth of the spring (Z-axis)

        // Animation & Wave Settings
        PULSE_SPEED: 2.2,                      // 2.2 - Master speed of the pulse animation
        WAVE_FREQUENCY: 0.45,                  // 0.45 - Frequency of wave ripple stagger
        WAVE_TYPE: 0,                          // 0 - Active wave pattern (0: Radial, 1: Diagonal, 2: Spiral, 3: Random, 4: Noise)

        // Mouse Interaction Settings
        MOUSE_RADIUS: 4.5,                     // 4.5 - World space radius of mouse hover influence
        MOUSE_FORCE: 1.2,                      // 1.2 - Amplification factor of mouse tightening/loosening
        MOUSE_MODE: 0,                         // 0 - Mouse hover mode (0: Tighten, 1: Loosen, 2: Twist)
        MOUSE_TIGHTEN_LIMIT: 1.2,              // 1.2 - Maximum tightening multiplier under mouse influence
        MOUSE_LOOSEN_LIMIT: -1.2,              // -1.2 - Maximum loosening multiplier under mouse influence
        MOUSE_TWIST_FACTOR: 2.2,               // 2.2 - Angular twist factor under mouse influence
        MOUSE_BREATH_FACTOR: 0.12,             // 0.12 - Radial breathing expansion factor under mouse hover
        MOUSE_TILT_FACTOR: 0.28,               // 0.28 - 3D volumetric tilt intensity towards cursor

        // Spring Visual & Shader Shimmer Settings
        COLOR_INTENSITY: 0.8,                  // 0.8 - Color saturation gradient intensity at spring tips
        SPRING_BASE_COLOR: '#ffffff',          // '#ffffff' - Base center core color for spring lines
        SPRING_ACCENT_COLOR_INDEX: 4,          // 4 - Palette color index for spring outer tips accent
        SHIMMER_SPEED: 4.5,                    // 4.5 - Moving speed of light-pulse shimmer along spring wire
        SHIMMER_FREQ: 15.0,                    // 15.0 - Frequency cycles of wire shimmer along spring length
        SHIMMER_INTENSITY: 0.18,               // 0.18 - Brightness boost added by shimmer highlights
        ALPHA_MAX: 0.95,                       // 0.95 - Maximum line alpha opacity
        ALPHA_INNER_FADE: 0.12,                // 0.12 - Smoothstep inner start fade threshold
        ALPHA_OUTER_FADE: 0.85,                // 0.85 - Smoothstep outer end fade threshold

        // Alignment Backing Grid Settings
        GRID_VISIBLE: false,                   // false - Toggle visibility of backing alignment grid
        GRID_COLOR1_INDEX: 1,                  // 1 - Palette index for primary grid lines
        GRID_COLOR1_SCALAR: 0.4,               // 0.4 - Dimming brightness scalar for primary grid lines
        GRID_COLOR2_INDEX: 2,                  // 2 - Palette index for secondary grid lines
        GRID_COLOR2_SCALAR: 0.12,              // 0.12 - Dimming brightness scalar for secondary grid lines
        GRID_Z_OFFSET: 0.05,                   // 0.05 - Z-axis backward offset for grid plane behind springs

        // Bloom (Post-Processing) Settings
        BLOOM_STRENGTH: 1.4,                   // 1.4 - Bloom glow intensity
        BLOOM_RADIUS: 0.5,                     // 0.5 - Bloom scattering blur radius
        BLOOM_THRESHOLD: 0.1,                  // 0.1 - Bloom high-pass luminance threshold
        BLOOM_BLUR_PASSES: 3,                  // 3 - Number of separable Gaussian blur ping-pong passes

        // Camera Settings
        CAMERA_FOV: 40,                        // 40 - Camera vertical field of view in degrees
        CAMERA_NEAR: 0.1,                      // 0.1 - Camera near clipping plane distance
        CAMERA_FAR: 100.0,                     // 100.0 - Camera far clipping plane distance
        CAMERA_TILT: true,                     // true - Allow initial camera tilt for 3D depth perspective
        CAMERA_TILT_Y: -6.5,                   // -6.5 - Initial camera Y offset for tilted view
        CAMERA_TILT_Z_OFFSET: -2.0,            // -2.0 - Camera Z delta offset when tilted
        CAMERA_Z: 18.0,                        // 18.0 - Default camera Z height

        // Orbit Controls Settings
        CONTROLS_DAMPING: true,                // true - Enable damping (inertia) on orbit controls
        CONTROLS_DAMPING_FACTOR: 0.05,         // 0.05 - Damping inertia factor for controls
        CONTROLS_MAX_DISTANCE: 35.0,           // 35.0 - Maximum camera zoom-out distance
        CONTROLS_MIN_DISTANCE: 5.0,            // 5.0 - Minimum camera zoom-in distance
        CONTROLS_POLAR_ANGLE_OFFSET: 0.05,     // 0.05 - Angle offset from PI/2 to constrain below-ground view
        CONTROLS_ROTATE_SPEED: 0.006,          // 0.006 - Orbit drag angular sensitivity
        CONTROLS_ZOOM_SPEED: 0.0015,           // 0.0015 - Mouse wheel zoom sensitivity

        // Renderer & Performance Settings
        MAX_PIXEL_RATIO: 2,                    // 2 - Maximum device pixel ratio clamp for performance
        TONE_MAPPING_EXPOSURE: 1.0,            // 1.0 - ACES Filmic tone mapping exposure
        FPS_UPDATE_INTERVAL_MS: 1000           // 1000 - FPS update frequency in milliseconds
    };

    // ==========================================
    // 🎨 COLOR PALETTES (Adobe Kuler Curated - Rules 10, 11, 12, 13, 14)
    // ==========================================
    const COLOR_PALETTES = [
        // 0: "Midnight Neon" - Vibrant cyan and purple highlights against a deep dark violet backdrop
        ['#080612', '#7b2cbf', '#9d4edd', '#3a0ca3', '#4cc9f0'],
        // 1: "Desert Solstice" - Hot copper, warm amber gold, obsidian depths, and bright sand accents
        ['#140d07', '#ffb703', '#fb8500', '#219ebc', '#8ecae6'],
        // 2: "Mint Ice" - Premium clean turquoise, icy mint green, frost white, and deep ocean base
        ['#051515', '#2ec4b6', '#cbf3f0', '#ff9f1c', '#ffffff'],
        // 3: "Cyber Punk" - Hyper electric magenta, dark indigo void, and neon glowing blues
        ['#08020f', '#f72585', '#7209b7', '#3f37c9', '#4cc9f0'],
        // 4: "Earthy Sage" - Natural deep forest slate, soothing pale sage, charcoal, and warm silver
        ['#0e1210', '#3a5a40', '#588157', '#a3b18a', '#dad7cd']
    ];

    const PALETTE_NAMES = [
        "Midnight Neon",
        "Desert Solstice",
        "Mint Ice",
        "Cyber Punk",
        "Earthy Sage"
    ];

    // ==========================================
    // 🎲 SEEDABLE RANDOM GENERATOR (Rule 4)
    // ==========================================
    let prngState = PARAMS.SEED;
    function seedRandom() {
        let t = prngState += 0x6D2B79F5;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }

    function mulberry32(seedValue) {
        return function () {
            let t = seedValue += 0x6D2B79F5;
            t = Math.imul(t ^ (t >>> 15), t | 1);
            t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
    }

    // ==========================================
    // 🧮 MINIMAL 3D MATH & COLOR UTILITIES
    // ==========================================
    function hexToRgb(hex) {
        const clean = hex.replace('#', '');
        const num = parseInt(clean, 16);
        return [
            ((num >> 16) & 255) / 255,
            ((num >> 8) & 255) / 255,
            (num & 255) / 255
        ];
    }

    function mat4Perspective(fovDeg, aspect, near, far) {
        const f = 1.0 / Math.tan((fovDeg * Math.PI) / 360.0);
        const nf = 1.0 / (near - far);
        return new Float32Array([
            f / aspect, 0, 0, 0,
            0, f, 0, 0,
            0, 0, (far + near) * nf, -1,
            0, 0, 2 * far * near * nf, 0
        ]);
    }

    function mat4LookAt(eye, target, up) {
        let zx = eye[0] - target[0];
        let zy = eye[1] - target[1];
        let zz = eye[2] - target[2];
        let len = Math.hypot(zx, zy, zz) || 1;
        zx /= len; zy /= len; zz /= len;

        let xx = up[1] * zz - up[2] * zy;
        let xy = up[2] * zx - up[0] * zz;
        let xz = up[0] * zy - up[1] * zx;
        len = Math.hypot(xx, xy, xz);
        if (len < 1e-6) {
            xx = 1; xy = 0; xz = 0;
        } else {
            xx /= len; xy /= len; xz /= len;
        }

        const yx = zy * xz - zz * xy;
        const yy = zz * xx - zx * xz;
        const yz = zx * xy - zy * xx;

        return new Float32Array([
            xx, yx, zx, 0,
            xy, yy, zy, 0,
            xz, yz, zz, 0,
            -(xx * eye[0] + xy * eye[1] + xz * eye[2]),
            -(yx * eye[0] + yy * eye[1] + yz * eye[2]),
            -(zx * eye[0] + zy * eye[1] + zz * eye[2]),
            1
        ]);
    }

    function mat4Multiply(a, b) {
        const out = new Float32Array(16);
        for (let col = 0; col < 4; col++) {
            for (let row = 0; row < 4; row++) {
                out[col * 4 + row] =
                    a[0 * 4 + row] * b[col * 4 + 0] +
                    a[1 * 4 + row] * b[col * 4 + 1] +
                    a[2 * 4 + row] * b[col * 4 + 2] +
                    a[3 * 4 + row] * b[col * 4 + 3];
            }
        }
        return out;
    }

    function mat4Invert(m) {
        const inv = new Float32Array(16);
        inv[0] = m[5] * m[10] * m[15] - m[5] * m[11] * m[14] - m[9] * m[6] * m[15] + m[9] * m[7] * m[14] + m[13] * m[6] * m[11] - m[13] * m[7] * m[10];
        inv[4] = -m[4] * m[10] * m[15] + m[4] * m[11] * m[14] + m[8] * m[6] * m[15] - m[8] * m[7] * m[14] - m[12] * m[6] * m[11] + m[12] * m[7] * m[10];
        inv[8] = m[4] * m[9] * m[15] - m[4] * m[11] * m[13] - m[8] * m[5] * m[15] + m[8] * m[7] * m[13] + m[12] * m[5] * m[11] - m[12] * m[7] * m[9];
        inv[12] = -m[4] * m[9] * m[14] + m[4] * m[10] * m[13] + m[8] * m[5] * m[14] - m[8] * m[6] * m[13] - m[12] * m[5] * m[10] + m[12] * m[6] * m[9];
        inv[1] = -m[1] * m[10] * m[15] + m[1] * m[11] * m[14] + m[9] * m[2] * m[15] - m[9] * m[3] * m[14] - m[13] * m[2] * m[11] + m[13] * m[3] * m[10];
        inv[5] = m[0] * m[10] * m[15] - m[0] * m[11] * m[14] - m[8] * m[2] * m[15] + m[8] * m[3] * m[14] + m[12] * m[2] * m[11] - m[12] * m[3] * m[10];
        inv[9] = -m[0] * m[9] * m[15] + m[0] * m[11] * m[13] + m[8] * m[1] * m[15] - m[8] * m[3] * m[13] - m[12] * m[1] * m[11] + m[12] * m[3] * m[9];
        inv[13] = m[0] * m[9] * m[14] - m[0] * m[10] * m[13] - m[8] * m[1] * m[14] + m[8] * m[2] * m[13] + m[12] * m[1] * m[10] - m[12] * m[2] * m[9];
        inv[2] = m[1] * m[6] * m[15] - m[1] * m[7] * m[14] - m[5] * m[2] * m[15] + m[5] * m[3] * m[14] + m[13] * m[2] * m[7] - m[13] * m[3] * m[6];
        inv[6] = -m[0] * m[6] * m[15] + m[0] * m[7] * m[14] + m[4] * m[2] * m[15] - m[4] * m[3] * m[14] - m[12] * m[2] * m[7] + m[12] * m[3] * m[6];
        inv[10] = m[0] * m[5] * m[15] - m[0] * m[7] * m[13] - m[4] * m[1] * m[15] + m[4] * m[3] * m[13] + m[12] * m[1] * m[7] - m[12] * m[3] * m[5];
        inv[14] = -m[0] * m[5] * m[14] + m[0] * m[6] * m[13] + m[4] * m[1] * m[14] - m[4] * m[2] * m[13] - m[12] * m[1] * m[6] + m[12] * m[2] * m[5];
        inv[3] = -m[1] * m[6] * m[11] + m[1] * m[7] * m[10] + m[5] * m[2] * m[11] - m[5] * m[3] * m[10] - m[9] * m[2] * m[7] + m[9] * m[3] * m[6];
        inv[7] = m[0] * m[6] * m[11] - m[0] * m[7] * m[10] - m[4] * m[2] * m[11] + m[4] * m[3] * m[10] + m[8] * m[2] * m[7] - m[8] * m[3] * m[6];
        inv[11] = -m[0] * m[5] * m[11] + m[0] * m[7] * m[9] + m[4] * m[1] * m[11] - m[4] * m[3] * m[9] - m[8] * m[1] * m[7] + m[8] * m[3] * m[5];
        inv[15] = m[0] * m[5] * m[10] - m[0] * m[6] * m[9] - m[4] * m[1] * m[10] + m[4] * m[2] * m[9] + m[8] * m[1] * m[6] - m[8] * m[2] * m[5];

        let det = m[0] * inv[0] + m[1] * inv[4] + m[2] * inv[8] + m[3] * inv[12];
        if (Math.abs(det) < 1e-10) return null;
        det = 1.0 / det;
        for (let i = 0; i < 16; i++) inv[i] *= det;
        return inv;
    }

    function transformVec4(m, x, y, z, w) {
        const rx = m[0] * x + m[4] * y + m[8] * z + m[12] * w;
        const ry = m[1] * x + m[5] * y + m[9] * z + m[13] * w;
        const rz = m[2] * x + m[6] * y + m[10] * z + m[14] * w;
        const rw = m[3] * x + m[7] * y + m[11] * z + m[15] * w;
        return rw !== 0 ? [rx / rw, ry / rw, rz / rw] : [rx, ry, rz];
    }

    // ==========================================
    // 🎨 SELF-CONTAINED STYLES & DOM BOOTSTRAP
    // ==========================================
    function injectStylesAndDOM() {
        if (!document.getElementById('coiled-springs-styles')) {
            const style = document.createElement('style');
            style.id = 'coiled-springs-styles';
            style.textContent = `
                :root {
                    --bg-color: #080710;
                    --border-color: rgba(255, 255, 255, 0.08);
                    --border-glow: rgba(76, 201, 240, 0.3);
                    --text-primary: #ffffff;
                    --text-secondary: #94a3b8;
                    --accent-color: #4cc9f0;
                }
                * {
                    box-sizing: border-box;
                    user-select: none;
                    margin: 0;
                    padding: 0;
                }
                body {
                    width: 100vw;
                    height: 100vh;
                    background-color: var(--bg-color);
                    color: var(--text-primary);
                    overflow: hidden;
                    font-family: -apple-system, BlinkMacSystemFont, 'Inter', 'Segoe UI', Roboto, sans-serif;
                    display: flex;
                    justify-content: center;
                    align-items: center;
                }
                #canvas-container {
                    position: relative;
                    width: ${PARAMS.CANVAS_WIDTH}px;
                    height: ${PARAMS.CANVAS_HEIGHT}px;
                    box-shadow: 0 30px 70px -10px rgba(0, 0, 0, 0.9);
                    border-radius: 16px;
                    overflow: hidden;
                    border: 1px solid var(--border-color);
                    display: flex;
                    justify-content: center;
                    align-items: center;
                    background: #000;
                    z-index: 1;
                }
                #canvas-container canvas {
                    display: block;
                    cursor: grab;
                }
                #canvas-container canvas:active {
                    cursor: grabbing;
                }
            `;
            document.head.appendChild(style);
        }

        let container = document.getElementById('canvas-container');
        if (!container) {
            container = document.createElement('div');
            container.id = 'canvas-container';
            document.body.appendChild(container);
        }

        return container;
    }

    // ==========================================
    // 🌀 CUSTOM GLSL SHADERS FOR SPRINGS & POST-PROCESSING
    // ==========================================
    const springVertexShader = `
        precision highp float;

        uniform mat4 uModelViewMatrix;
        uniform mat4 uProjectionMatrix;

        uniform float uTime;
        uniform float uBaseTurns;
        uniform float uTurnsDelta;
        uniform float uInnerRadius;
        uniform float uOuterRadius;
        uniform float uRadiusDelta;
        uniform float uRadiusPower;
        uniform float uSpringHeight;
        uniform float uPulseSpeed;
        uniform float uWaveFreq;
        uniform int uWaveType;
        uniform vec2 uMousePos;
        uniform float uMouseRadius;
        uniform float uMouseForce;
        uniform int uMouseMode;
        uniform float uMouseTightenLimit;
        uniform float uMouseLoosenLimit;
        uniform float uMouseTwistFactor;
        uniform float uMouseBreathFactor;
        uniform float uMouseTiltFactor;

        attribute vec3 aCenter;
        attribute float aT;
        attribute float aSpringIndex;
        attribute float aPhaseOffset;

        varying float vT;
        varying float vSpringIndex;
        varying float vPulseState;
        varying float vMouseInfluence;

        // Simple hash for shader noise
        float hash(float n) { return fract(sin(n) * 43758.5453123); }

        void main() {
            // 1. Wave stagger patterns
            float phaseOffset = 0.0;

            if (uWaveType == 0) {
                // Radial ripple from canvas center
                float distToCenter = length(aCenter.xy);
                phaseOffset = distToCenter * uWaveFreq;
            } else if (uWaveType == 1) {
                // Diagonal linear wave
                phaseOffset = (aCenter.x + aCenter.y) * uWaveFreq;
            } else if (uWaveType == 2) {
                // Spiral vortex wave
                float angle = atan(aCenter.y, aCenter.x);
                float distToCenter = length(aCenter.xy);
                phaseOffset = (angle + distToCenter * 0.5) * uWaveFreq;
            } else if (uWaveType == 3) {
                // Seeded random staggered phases
                phaseOffset = aPhaseOffset;
            } else if (uWaveType == 4) {
                // Double sine noise grid pattern
                phaseOffset = (sin(aCenter.x * uWaveFreq * 1.5) + cos(aCenter.y * uWaveFreq * 1.5)) * 1.8;
            }

            // 2. Main harmonic tightening/loosening pulse state
            float pulse = sin(uTime * uPulseSpeed - phaseOffset);
            vPulseState = pulse;

            // 3. Mouse raycast intersection influence calculation
            float distToMouse = distance(aCenter.xy, uMousePos);
            float mouseInfluence = smoothstep(uMouseRadius, 0.0, distToMouse);
            vMouseInfluence = mouseInfluence;

            // Combine pulse with mouse action depending on active mode
            float s = pulse;
            if (uMouseMode == 0) {
                // Mouse tightens springs locally
                s = mix(pulse, uMouseTightenLimit, mouseInfluence * uMouseForce);
            } else if (uMouseMode == 1) {
                // Mouse loosens springs locally
                s = mix(pulse, uMouseLoosenLimit, mouseInfluence * uMouseForce);
            }

            // 4. Calculate dynamic spiral geometric parameters
            float currentTurns = uBaseTurns + uTurnsDelta * s;

            if (uMouseMode == 2) {
                // Mouse twists the spring
                currentTurns += mouseInfluence * uMouseForce * uMouseTwistFactor;
            }

            float currentOuterRadius = uOuterRadius - uRadiusDelta * s;

            // Breath effect: hover pushes size slightly outward
            currentOuterRadius *= (1.0 + mouseInfluence * uMouseForce * uMouseBreathFactor);

            // Math spiral: calculate Archimedean helix coordinates
            float theta = aT * currentTurns * 2.0 * 3.14159265;
            float r = uInnerRadius + (currentOuterRadius - uInnerRadius) * pow(aT, uRadiusPower);

            // Build 3D coordinates relative to spring center (X-Y plane with helical Z height depth)
            float dx = r * cos(theta);
            float dy = r * sin(theta);
            float dz = uSpringHeight * (aT - 0.5);

            vec3 localPos = vec3(dx, dy, dz);

            // Interactive 3D tilt towards mouse for volumetric depth
            if (mouseInfluence > 0.0 && uSpringHeight > 0.0) {
                vec2 delta = aCenter.xy - uMousePos;
                float dLen = length(delta);
                if (dLen > 0.0001) {
                    vec2 dir = delta / dLen;
                    float tiltAngle = mouseInfluence * uMouseForce * uMouseTiltFactor;
                    localPos.z += (localPos.x * dir.x + localPos.y * dir.y) * tiltAngle;
                }
            }

            // Apply to grid cell center (Rule 9 - Perfectly centered coordinates)
            vec3 worldPos = aCenter + localPos;

            vT = aT;
            vSpringIndex = aSpringIndex;

            vec4 mvPosition = uModelViewMatrix * vec4(worldPos, 1.0);
            gl_Position = uProjectionMatrix * mvPosition;
        }
    `;

    const springFragmentShader = `
        precision highp float;

        uniform vec3 uBaseColor;
        uniform vec3 uAccentColor;
        uniform float uColorIntensity;
        uniform float uTime;
        uniform float uShimmerSpeed;
        uniform float uShimmerFreq;
        uniform float uShimmerIntensity;
        uniform float uAlphaMax;
        uniform float uAlphaInnerFade;
        uniform float uAlphaOuterFade;

        varying float vT;
        varying float vSpringIndex;
        varying float vPulseState;
        varying float vMouseInfluence;

        void main() {
            // Base color core
            vec3 springColor = uBaseColor;

            // Smooth aesthetic gradient blending towards the outer edge of spring
            float colorGrad = pow(vT, 2.0) * uColorIntensity;
            colorGrad = clamp(colorGrad + vMouseInfluence * 0.25, 0.0, 1.0);

            // Linear interpolation with selected active palette color
            vec3 finalColor = mix(springColor, uAccentColor, colorGrad);

            // Add moving light-pulse shimmer along the spring wire
            float shimmer = sin(vT * uShimmerFreq - uTime * uShimmerSpeed) * 0.5 + 0.5;
            finalColor += uAccentColor * shimmer * uShimmerIntensity;

            // Soft transparency near the core start and soft outer fade for anti-aliasing
            float alpha = smoothstep(0.0, uAlphaInnerFade, vT);
            alpha *= smoothstep(1.0, uAlphaOuterFade, vT);

            gl_FragColor = vec4(finalColor, alpha * uAlphaMax);
        }
    `;

    const gridVertexShader = `
        precision highp float;
        uniform mat4 uModelViewMatrix;
        uniform mat4 uProjectionMatrix;
        attribute vec3 aPosition;
        attribute vec3 aColor;
        varying vec3 vColor;
        void main() {
            vColor = aColor;
            gl_Position = uProjectionMatrix * uModelViewMatrix * vec4(aPosition, 1.0);
        }
    `;

    const gridFragmentShader = `
        precision highp float;
        varying vec3 vColor;
        void main() {
            gl_FragColor = vec4(vColor, 1.0);
        }
    `;

    const quadVertexShader = `
        precision highp float;
        attribute vec2 aPos;
        varying vec2 vUv;
        void main() {
            vUv = aPos * 0.5 + 0.5;
            gl_Position = vec4(aPos, 0.0, 1.0);
        }
    `;

    const brightPassFragmentShader = `
        precision highp float;
        uniform sampler2D uTexture;
        uniform float uThreshold;
        varying vec2 vUv;
        void main() {
            vec4 col = texture2D(uTexture, vUv);
            float lum = dot(col.rgb, vec3(0.2126, 0.7152, 0.0722));
            float soft = smoothstep(uThreshold, uThreshold + 0.25, lum);
            gl_FragColor = vec4(col.rgb * soft, 1.0);
        }
    `;

    const blurFragmentShader = `
        precision highp float;
        uniform sampler2D uTexture;
        uniform vec2 uDirection;
        varying vec2 vUv;
        void main() {
            vec3 sum = texture2D(uTexture, vUv).rgb * 0.227027;
            sum += texture2D(uTexture, vUv + uDirection * 1.384615).rgb * 0.316216;
            sum += texture2D(uTexture, vUv - uDirection * 1.384615).rgb * 0.316216;
            sum += texture2D(uTexture, vUv + uDirection * 3.230769).rgb * 0.070270;
            sum += texture2D(uTexture, vUv - uDirection * 3.230769).rgb * 0.070270;
            gl_FragColor = vec4(sum, 1.0);
        }
    `;

    const compositeFragmentShader = `
        precision highp float;
        uniform sampler2D uScene;
        uniform sampler2D uBloom;
        uniform float uBloomStrength;
        uniform float uExposure;
        varying vec2 vUv;

        // ACES Filmic Tone Mapping approximation (matches Three.js ACESFilmicToneMapping)
        vec3 acesFilmic(vec3 x) {
            const float a = 2.51;
            const float b = 0.03;
            const float c = 2.43;
            const float d = 0.59;
            const float e = 0.14;
            return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
        }

        void main() {
            vec3 sceneCol = texture2D(uScene, vUv).rgb;
            vec3 bloomCol = texture2D(uBloom, vUv).rgb;
            vec3 combined = sceneCol + bloomCol * uBloomStrength;
            vec3 mapped = acesFilmic(combined * uExposure);
            gl_FragColor = vec4(mapped, 1.0);
        }
    `;

    // ==========================================
    // 🚀 WEBGL & SCENE CONTEXT GLOBALS
    // ==========================================
    let canvas, gl;
    let springProgram, springUniforms, springAttribs, springBuffers, totalSpringVertices = 0;
    let gridProgram, gridUniforms, gridAttribs, gridBuffers, totalGridVertices = 0;
    let brightProgram, blurProgram, compositeProgram, quadBuffer;
    let sceneFBO, bloomFBO1, bloomFBO2;
    let postProcessingEnabled = false;

    let bgRgb = [0, 0, 0];
    let projMatrix = new Float32Array(16);
    let viewMatrix = new Float32Array(16);
    let invViewProjMatrix = null;

    let mouseWorld = [-9999.0, -9999.0];
    let startTime = 0;
    let frameCount = 0;
    let lastFpsTime = 0;

    // Orbit Camera State (matches Three.js OrbitControls spherical convention)
    const orbit = {
        target: [0, 0, 0],
        radius: PARAMS.CAMERA_Z,
        phi: Math.PI / 2 - PARAMS.CONTROLS_POLAR_ANGLE_OFFSET,
        theta: 0,
        targetRadius: PARAMS.CAMERA_Z,
        targetPhi: Math.PI / 2 - PARAMS.CONTROLS_POLAR_ANGLE_OFFSET,
        targetTheta: 0,
        isDragging: false,
        lastX: 0,
        lastY: 0
    };

    // ==========================================
    // 🔧 WEBGL HELPERS
    // ==========================================
    function compileShader(type, source) {
        const shader = gl.createShader(type);
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
            console.error('Shader compile error:', gl.getShaderInfoLog(shader));
            gl.deleteShader(shader);
            return null;
        }
        return shader;
    }

    function createProgram(vsSource, fsSource) {
        const vs = compileShader(gl.VERTEX_SHADER, vsSource);
        const fs = compileShader(gl.FRAGMENT_SHADER, fsSource);
        if (!vs || !fs) return null;

        const program = gl.createProgram();
        gl.attachShader(program, vs);
        gl.attachShader(program, fs);
        gl.linkProgram(program);

        if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
            console.error('Program link error:', gl.getProgramInfoLog(program));
            gl.deleteProgram(program);
            return null;
        }
        return program;
    }

    function createFramebuffer(width, height) {
        const tex = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);

        const fbo = gl.createFramebuffer();
        gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);

        const complete = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.bindTexture(gl.TEXTURE_2D, null);

        if (!complete) return null;
        return { fbo, tex, width, height };
    }

    function createBuffer(data) {
        const buf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
        return buf;
    }

    // ==========================================
    // 🚀 INITIALIZATION & SETUP
    // ==========================================
    function init() {
        const container = injectStylesAndDOM();
        container.innerHTML = '';

        // Set fixed dimensions on the container dynamically (Rule 9)
        const width = PARAMS.CANVAS_WIDTH;
        const height = PARAMS.CANVAS_HEIGHT;
        container.style.width = width + 'px';
        container.style.height = height + 'px';

        // Palette & background setup
        const palette = COLOR_PALETTES[PARAMS.PALETTE_INDEX];
        const bgColorHex = palette[PARAMS.BACKGROUND_COLOR_INDEX];
        bgRgb = hexToRgb(bgColorHex);
        document.body.style.backgroundColor = bgColorHex;

        // Create WebGL canvas
        const dpr = Math.min(window.devicePixelRatio || 1, PARAMS.MAX_PIXEL_RATIO);
        canvas = document.createElement('canvas');
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
        canvas.style.width = width + 'px';
        canvas.style.height = height + 'px';
        container.appendChild(canvas);

        gl = canvas.getContext('webgl', { antialias: true, alpha: false, premultipliedAlpha: false })
            || canvas.getContext('experimental-webgl', { antialias: true, alpha: false });

        if (!gl) {
            container.innerHTML = '<div style="color:#fff;padding:24px;text-align:center;">WebGL is not supported in this browser.</div>';
            return false;
        }

        // Initialize Camera & Orbit state
        projMatrix = mat4Perspective(PARAMS.CAMERA_FOV, width / height, PARAMS.CAMERA_NEAR, PARAMS.CAMERA_FAR);
        const initX = 0;
        const initY = PARAMS.CAMERA_TILT ? PARAMS.CAMERA_TILT_Y : 0;
        const initZ = PARAMS.CAMERA_TILT ? PARAMS.CAMERA_Z + PARAMS.CAMERA_TILT_Z_OFFSET : PARAMS.CAMERA_Z;
        const initRadius = Math.hypot(initX, initY, initZ);
        const maxPolar = Math.PI / 2 - PARAMS.CONTROLS_POLAR_ANGLE_OFFSET;
        const initPhi = Math.min(maxPolar, Math.max(0.001, Math.acos(Math.max(-1, Math.min(1, initY / initRadius)))));
        const initTheta = Math.atan2(initX, initZ);

        orbit.radius = orbit.targetRadius = initRadius;
        orbit.phi = orbit.targetPhi = initPhi;
        orbit.theta = orbit.targetTheta = initTheta;

        // Build Shaders, Geometry, and Post-Processing Bloom Pipeline
        buildSpringsGeometry();
        buildBackingGrid();
        setupPostProcessing(canvas.width, canvas.height);

        // Register Input Listeners
        canvas.addEventListener('pointerdown', onPointerDown);
        window.addEventListener('pointerup', onPointerUp);
        window.addEventListener('pointermove', onPointerMove);
        canvas.addEventListener('wheel', onWheel, { passive: false });
        window.addEventListener('mouseleave', onPointerLeave);

        startTime = performance.now();
        lastFpsTime = startTime;
        return true;
    }

    // ==========================================
    // 🌀 GENERATE SPRING GEOMETRY IN A SINGLE DRAW CALL
    // ==========================================
    function buildSpringsGeometry() {
        springProgram = createProgram(springVertexShader, springFragmentShader);

        springUniforms = {
            uModelViewMatrix: gl.getUniformLocation(springProgram, 'uModelViewMatrix'),
            uProjectionMatrix: gl.getUniformLocation(springProgram, 'uProjectionMatrix'),
            uTime: gl.getUniformLocation(springProgram, 'uTime'),
            uBaseTurns: gl.getUniformLocation(springProgram, 'uBaseTurns'),
            uTurnsDelta: gl.getUniformLocation(springProgram, 'uTurnsDelta'),
            uInnerRadius: gl.getUniformLocation(springProgram, 'uInnerRadius'),
            uOuterRadius: gl.getUniformLocation(springProgram, 'uOuterRadius'),
            uRadiusDelta: gl.getUniformLocation(springProgram, 'uRadiusDelta'),
            uRadiusPower: gl.getUniformLocation(springProgram, 'uRadiusPower'),
            uSpringHeight: gl.getUniformLocation(springProgram, 'uSpringHeight'),
            uPulseSpeed: gl.getUniformLocation(springProgram, 'uPulseSpeed'),
            uWaveFreq: gl.getUniformLocation(springProgram, 'uWaveFreq'),
            uWaveType: gl.getUniformLocation(springProgram, 'uWaveType'),
            uMousePos: gl.getUniformLocation(springProgram, 'uMousePos'),
            uMouseRadius: gl.getUniformLocation(springProgram, 'uMouseRadius'),
            uMouseForce: gl.getUniformLocation(springProgram, 'uMouseForce'),
            uMouseMode: gl.getUniformLocation(springProgram, 'uMouseMode'),
            uMouseTightenLimit: gl.getUniformLocation(springProgram, 'uMouseTightenLimit'),
            uMouseLoosenLimit: gl.getUniformLocation(springProgram, 'uMouseLoosenLimit'),
            uMouseTwistFactor: gl.getUniformLocation(springProgram, 'uMouseTwistFactor'),
            uMouseBreathFactor: gl.getUniformLocation(springProgram, 'uMouseBreathFactor'),
            uMouseTiltFactor: gl.getUniformLocation(springProgram, 'uMouseTiltFactor'),
            uBaseColor: gl.getUniformLocation(springProgram, 'uBaseColor'),
            uAccentColor: gl.getUniformLocation(springProgram, 'uAccentColor'),
            uColorIntensity: gl.getUniformLocation(springProgram, 'uColorIntensity'),
            uShimmerSpeed: gl.getUniformLocation(springProgram, 'uShimmerSpeed'),
            uShimmerFreq: gl.getUniformLocation(springProgram, 'uShimmerFreq'),
            uShimmerIntensity: gl.getUniformLocation(springProgram, 'uShimmerIntensity'),
            uAlphaMax: gl.getUniformLocation(springProgram, 'uAlphaMax'),
            uAlphaInnerFade: gl.getUniformLocation(springProgram, 'uAlphaInnerFade'),
            uAlphaOuterFade: gl.getUniformLocation(springProgram, 'uAlphaOuterFade')
        };

        springAttribs = {
            aCenter: gl.getAttribLocation(springProgram, 'aCenter'),
            aT: gl.getAttribLocation(springProgram, 'aT'),
            aSpringIndex: gl.getAttribLocation(springProgram, 'aSpringIndex'),
            aPhaseOffset: gl.getAttribLocation(springProgram, 'aPhaseOffset')
        };

        const gridRows = PARAMS.GRID_ROWS;
        const gridCols = PARAMS.GRID_COLS;
        const pointsPerSpring = PARAMS.POINTS_PER_SPRING;
        const spacing = PARAMS.GRID_SPACING;

        const totalSprings = gridRows * gridCols;
        const verticesPerSpring = 2 * (pointsPerSpring - 1);
        totalSpringVertices = totalSprings * verticesPerSpring;

        const centers = new Float32Array(totalSpringVertices * 3);
        const tParams = new Float32Array(totalSpringVertices);
        const springIndices = new Float32Array(totalSpringVertices);
        const phaseOffsets = new Float32Array(totalSpringVertices);

        // Initialize seed-based PRNG for staggered random phases (Rule 4)
        const prng = mulberry32(PARAMS.SEED);

        let vertexIdx = 0;
        for (let r = 0; r < gridRows; r++) {
            for (let c = 0; c < gridCols; c++) {
                const springIdx = r * gridCols + c;

                // Center coordinates of this grid cell (Rule 9 - centered on canvas)
                const cx = (c - (gridCols - 1) / 2) * spacing;
                const cy = (r - (gridRows - 1) / 2) * spacing;
                const cz = 0.0;

                // Generate a seeded phase offset unique to this spring
                const randomPhase = prng() * Math.PI * 2;

                for (let i = 0; i < pointsPerSpring - 1; i++) {
                    const t1 = i / (pointsPerSpring - 1);
                    const t2 = (i + 1) / (pointsPerSpring - 1);

                    // Line Segment Vertex 1
                    centers[vertexIdx * 3] = cx;
                    centers[vertexIdx * 3 + 1] = cy;
                    centers[vertexIdx * 3 + 2] = cz;
                    tParams[vertexIdx] = t1;
                    springIndices[vertexIdx] = springIdx;
                    phaseOffsets[vertexIdx] = randomPhase;
                    vertexIdx++;

                    // Line Segment Vertex 2
                    centers[vertexIdx * 3] = cx;
                    centers[vertexIdx * 3 + 1] = cy;
                    centers[vertexIdx * 3 + 2] = cz;
                    tParams[vertexIdx] = t2;
                    springIndices[vertexIdx] = springIdx;
                    phaseOffsets[vertexIdx] = randomPhase;
                    vertexIdx++;
                }
            }
        }

        springBuffers = {
            centers: createBuffer(centers),
            tParams: createBuffer(tParams),
            springIndices: createBuffer(springIndices),
            phaseOffsets: createBuffer(phaseOffsets)
        };

        // Upload static uniforms once
        const palette = COLOR_PALETTES[PARAMS.PALETTE_INDEX];
        const baseColor = hexToRgb(PARAMS.SPRING_BASE_COLOR);
        const accentColor = hexToRgb(palette[PARAMS.SPRING_ACCENT_COLOR_INDEX]);

        gl.useProgram(springProgram);
        gl.uniformMatrix4fv(springUniforms.uProjectionMatrix, false, projMatrix);
        gl.uniform1f(springUniforms.uBaseTurns, PARAMS.BASE_TURNS);
        gl.uniform1f(springUniforms.uTurnsDelta, PARAMS.TURNS_DELTA);
        gl.uniform1f(springUniforms.uInnerRadius, PARAMS.INNER_RADIUS);
        gl.uniform1f(springUniforms.uOuterRadius, PARAMS.OUTER_RADIUS);
        gl.uniform1f(springUniforms.uRadiusDelta, PARAMS.RADIUS_DELTA);
        gl.uniform1f(springUniforms.uRadiusPower, PARAMS.RADIUS_POWER);
        gl.uniform1f(springUniforms.uSpringHeight, PARAMS.SPRING_HEIGHT);
        gl.uniform1f(springUniforms.uPulseSpeed, PARAMS.PULSE_SPEED);
        gl.uniform1f(springUniforms.uWaveFreq, PARAMS.WAVE_FREQUENCY);
        gl.uniform1i(springUniforms.uWaveType, PARAMS.WAVE_TYPE);
        gl.uniform1f(springUniforms.uMouseRadius, PARAMS.MOUSE_RADIUS);
        gl.uniform1f(springUniforms.uMouseForce, PARAMS.MOUSE_FORCE);
        gl.uniform1i(springUniforms.uMouseMode, PARAMS.MOUSE_MODE);
        gl.uniform1f(springUniforms.uMouseTightenLimit, PARAMS.MOUSE_TIGHTEN_LIMIT);
        gl.uniform1f(springUniforms.uMouseLoosenLimit, PARAMS.MOUSE_LOOSEN_LIMIT);
        gl.uniform1f(springUniforms.uMouseTwistFactor, PARAMS.MOUSE_TWIST_FACTOR);
        gl.uniform1f(springUniforms.uMouseBreathFactor, PARAMS.MOUSE_BREATH_FACTOR);
        gl.uniform1f(springUniforms.uMouseTiltFactor, PARAMS.MOUSE_TILT_FACTOR);
        gl.uniform3fv(springUniforms.uBaseColor, baseColor);
        gl.uniform3fv(springUniforms.uAccentColor, accentColor);
        gl.uniform1f(springUniforms.uColorIntensity, PARAMS.COLOR_INTENSITY);
        gl.uniform1f(springUniforms.uShimmerSpeed, PARAMS.SHIMMER_SPEED);
        gl.uniform1f(springUniforms.uShimmerFreq, PARAMS.SHIMMER_FREQ);
        gl.uniform1f(springUniforms.uShimmerIntensity, PARAMS.SHIMMER_INTENSITY);
        gl.uniform1f(springUniforms.uAlphaMax, PARAMS.ALPHA_MAX);
        gl.uniform1f(springUniforms.uAlphaInnerFade, PARAMS.ALPHA_INNER_FADE);
        gl.uniform1f(springUniforms.uAlphaOuterFade, PARAMS.ALPHA_OUTER_FADE);
    }

    // ==========================================
    // 🕸️ ALIGNMENT BACKING GRID DESIGN
    // ==========================================
    function buildBackingGrid() {
        if (!PARAMS.GRID_VISIBLE) return;

        gridProgram = createProgram(gridVertexShader, gridFragmentShader);
        gridUniforms = {
            uModelViewMatrix: gl.getUniformLocation(gridProgram, 'uModelViewMatrix'),
            uProjectionMatrix: gl.getUniformLocation(gridProgram, 'uProjectionMatrix')
        };
        gridAttribs = {
            aPosition: gl.getAttribLocation(gridProgram, 'aPosition'),
            aColor: gl.getAttribLocation(gridProgram, 'aColor')
        };

        const divisions = PARAMS.GRID_COLS;
        const size = divisions * PARAMS.GRID_SPACING;
        const half = size / 2;
        const step = size / divisions;
        const centerIdx = divisions / 2;
        const z = -PARAMS.SPRING_HEIGHT * 0.5 - PARAMS.GRID_Z_OFFSET;

        const palette = COLOR_PALETTES[PARAMS.PALETTE_INDEX];
        const c1 = hexToRgb(palette[PARAMS.GRID_COLOR1_INDEX]).map(v => v * PARAMS.GRID_COLOR1_SCALAR);
        const c2 = hexToRgb(palette[PARAMS.GRID_COLOR2_INDEX]).map(v => v * PARAMS.GRID_COLOR2_SCALAR);

        const positions = [];
        const colors = [];

        for (let i = 0; i <= divisions; i++) {
            const k = -half + i * step;
            const col = (i === centerIdx) ? c1 : c2;

            // Horizontal line
            positions.push(-half, k, z, half, k, z);
            colors.push(col[0], col[1], col[2], col[0], col[1], col[2]);

            // Vertical line
            positions.push(k, -half, z, k, half, z);
            colors.push(col[0], col[1], col[2], col[0], col[1], col[2]);
        }

        totalGridVertices = positions.length / 3;
        gridBuffers = {
            positions: createBuffer(new Float32Array(positions)),
            colors: createBuffer(new Float32Array(colors))
        };

        gl.useProgram(gridProgram);
        gl.uniformMatrix4fv(gridUniforms.uProjectionMatrix, false, projMatrix);
    }

    // ==========================================
    // ✨ POST-PROCESSING BLOOM PIPELINE
    // ==========================================
    function setupPostProcessing(width, height) {
        brightProgram = createProgram(quadVertexShader, brightPassFragmentShader);
        blurProgram = createProgram(quadVertexShader, blurFragmentShader);
        compositeProgram = createProgram(quadVertexShader, compositeFragmentShader);

        quadBuffer = createBuffer(new Float32Array([
            -1, -1, 1, -1, -1, 1,
            -1, 1, 1, -1, 1, 1
        ]));

        const bloomW = Math.max(1, Math.floor(width / 2));
        const bloomH = Math.max(1, Math.floor(height / 2));

        sceneFBO = createFramebuffer(width, height);
        bloomFBO1 = createFramebuffer(bloomW, bloomH);
        bloomFBO2 = createFramebuffer(bloomW, bloomH);

        postProcessingEnabled = Boolean(
            brightProgram && blurProgram && compositeProgram &&
            sceneFBO && bloomFBO1 && bloomFBO2
        );
    }

    function drawFullscreenQuad(program) {
        const loc = gl.getAttribLocation(program, 'aPos');
        gl.bindBuffer(gl.ARRAY_BUFFER, quadBuffer);
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
        gl.drawArrays(gl.TRIANGLES, 0, 6);
        gl.disableVertexAttribArray(loc);
    }

    // ==========================================
    // 🖱️ ORBIT CONTROLS & MOUSE RAYCASTING
    // ==========================================
    function onPointerDown(e) {
        orbit.isDragging = true;
        orbit.lastX = e.clientX;
        orbit.lastY = e.clientY;
    }

    function onPointerUp() {
        orbit.isDragging = false;
    }

    function onWheel(e) {
        e.preventDefault();
        orbit.targetRadius *= 1.0 + e.deltaY * PARAMS.CONTROLS_ZOOM_SPEED;
        orbit.targetRadius = Math.max(
            PARAMS.CONTROLS_MIN_DISTANCE,
            Math.min(PARAMS.CONTROLS_MAX_DISTANCE, orbit.targetRadius)
        );
    }

    function onPointerMove(e) {
        const clientX = e.clientX;
        const clientY = e.clientY;

        // Orbit drag update
        if (orbit.isDragging) {
            const dx = clientX - orbit.lastX;
            const dy = clientY - orbit.lastY;
            orbit.lastX = clientX;
            orbit.lastY = clientY;

            orbit.targetTheta -= dx * PARAMS.CONTROLS_ROTATE_SPEED;
            orbit.targetPhi -= dy * PARAMS.CONTROLS_ROTATE_SPEED;

            const maxPolar = Math.PI / 2 - PARAMS.CONTROLS_POLAR_ANGLE_OFFSET;
            orbit.targetPhi = Math.max(0.001, Math.min(maxPolar, orbit.targetPhi));
        }

        // Raycast intersection with the X-Y plane (Z = 0)
        if (!invViewProjMatrix) return;

        const rect = canvas.getBoundingClientRect();
        const ndcX = ((clientX - rect.left) / rect.width) * 2 - 1;
        const ndcY = -((clientY - rect.top) / rect.height) * 2 + 1;

        const nearPt = transformVec4(invViewProjMatrix, ndcX, ndcY, -1, 1);
        const farPt = transformVec4(invViewProjMatrix, ndcX, ndcY, 1, 1);

        const dirX = farPt[0] - nearPt[0];
        const dirY = farPt[1] - nearPt[1];
        const dirZ = farPt[2] - nearPt[2];

        if (Math.abs(dirZ) > 1e-6) {
            const t = -nearPt[2] / dirZ;
            mouseWorld[0] = nearPt[0] + t * dirX;
            mouseWorld[1] = nearPt[1] + t * dirY;
        }
    }

    function onPointerLeave() {
        orbit.isDragging = false;
        mouseWorld[0] = -9999.0;
        mouseWorld[1] = -9999.0;
    }

    function updateCamera() {
        if (PARAMS.CONTROLS_DAMPING) {
            const k = PARAMS.CONTROLS_DAMPING_FACTOR;
            orbit.radius += (orbit.targetRadius - orbit.radius) * k;
            orbit.phi += (orbit.targetPhi - orbit.phi) * k;
            orbit.theta += (orbit.targetTheta - orbit.theta) * k;
        } else {
            orbit.radius = orbit.targetRadius;
            orbit.phi = orbit.targetPhi;
            orbit.theta = orbit.targetTheta;
        }

        const sinPhi = Math.sin(orbit.phi);
        const eye = [
            orbit.target[0] + orbit.radius * sinPhi * Math.sin(orbit.theta),
            orbit.target[1] + orbit.radius * Math.cos(orbit.phi),
            orbit.target[2] + orbit.radius * sinPhi * Math.cos(orbit.theta)
        ];

        viewMatrix = mat4LookAt(eye, orbit.target, [0, 1, 0]);
        const viewProj = mat4Multiply(projMatrix, viewMatrix);
        invViewProjMatrix = mat4Invert(viewProj);
    }

    // ==========================================
    // 🔄 RENDER & ANIMATION LOOP
    // ==========================================
    function renderScene(elapsedTime) {
        gl.clearColor(bgRgb[0], bgRgb[1], bgRgb[2], 1.0);
        gl.clear(gl.COLOR_BUFFER_BIT);

        // 1. Optional Backing Grid
        if (PARAMS.GRID_VISIBLE && gridProgram) {
            gl.disable(gl.BLEND);
            gl.useProgram(gridProgram);
            gl.uniformMatrix4fv(gridUniforms.uModelViewMatrix, false, viewMatrix);

            gl.bindBuffer(gl.ARRAY_BUFFER, gridBuffers.positions);
            gl.enableVertexAttribArray(gridAttribs.aPosition);
            gl.vertexAttribPointer(gridAttribs.aPosition, 3, gl.FLOAT, false, 0, 0);

            gl.bindBuffer(gl.ARRAY_BUFFER, gridBuffers.colors);
            gl.enableVertexAttribArray(gridAttribs.aColor);
            gl.vertexAttribPointer(gridAttribs.aColor, 3, gl.FLOAT, false, 0, 0);

            gl.drawArrays(gl.LINES, 0, totalGridVertices);

            gl.disableVertexAttribArray(gridAttribs.aPosition);
            gl.disableVertexAttribArray(gridAttribs.aColor);
        }

        // 2. Coiled Springs (single draw call, additive blending)
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
        gl.depthMask(false);

        gl.useProgram(springProgram);
        gl.uniformMatrix4fv(springUniforms.uModelViewMatrix, false, viewMatrix);
        gl.uniform1f(springUniforms.uTime, elapsedTime);
        gl.uniform2f(springUniforms.uMousePos, mouseWorld[0], mouseWorld[1]);

        gl.bindBuffer(gl.ARRAY_BUFFER, springBuffers.centers);
        gl.enableVertexAttribArray(springAttribs.aCenter);
        gl.vertexAttribPointer(springAttribs.aCenter, 3, gl.FLOAT, false, 0, 0);

        gl.bindBuffer(gl.ARRAY_BUFFER, springBuffers.tParams);
        gl.enableVertexAttribArray(springAttribs.aT);
        gl.vertexAttribPointer(springAttribs.aT, 1, gl.FLOAT, false, 0, 0);

        if (springAttribs.aSpringIndex >= 0) {
            gl.bindBuffer(gl.ARRAY_BUFFER, springBuffers.springIndices);
            gl.enableVertexAttribArray(springAttribs.aSpringIndex);
            gl.vertexAttribPointer(springAttribs.aSpringIndex, 1, gl.FLOAT, false, 0, 0);
        }

        if (springAttribs.aPhaseOffset >= 0) {
            gl.bindBuffer(gl.ARRAY_BUFFER, springBuffers.phaseOffsets);
            gl.enableVertexAttribArray(springAttribs.aPhaseOffset);
            gl.vertexAttribPointer(springAttribs.aPhaseOffset, 1, gl.FLOAT, false, 0, 0);
        }

        gl.drawArrays(gl.LINES, 0, totalSpringVertices);

        gl.disableVertexAttribArray(springAttribs.aCenter);
        gl.disableVertexAttribArray(springAttribs.aT);
        if (springAttribs.aSpringIndex >= 0) gl.disableVertexAttribArray(springAttribs.aSpringIndex);
        if (springAttribs.aPhaseOffset >= 0) gl.disableVertexAttribArray(springAttribs.aPhaseOffset);
    }

    function animate(now) {
        requestAnimationFrame(animate);

        const elapsedTime = (now - startTime) * 0.001;

        // 1. Interactive Camera updates
        updateCamera();

        // 2. Render Scene with Postprocessing Bloom glow
        if (postProcessingEnabled) {
            // Pass A: Render scene into offscreen FBO
            gl.bindFramebuffer(gl.FRAMEBUFFER, sceneFBO.fbo);
            gl.viewport(0, 0, sceneFBO.width, sceneFBO.height);
            renderScene(elapsedTime);

            gl.disable(gl.BLEND);

            // Pass B: Bright-pass threshold into half-res bloom FBO
            gl.bindFramebuffer(gl.FRAMEBUFFER, bloomFBO1.fbo);
            gl.viewport(0, 0, bloomFBO1.width, bloomFBO1.height);
            gl.useProgram(brightProgram);
            gl.activeTexture(gl.TEXTURE0);
            gl.bindTexture(gl.TEXTURE_2D, sceneFBO.tex);
            gl.uniform1i(gl.getUniformLocation(brightProgram, 'uTexture'), 0);
            gl.uniform1f(gl.getUniformLocation(brightProgram, 'uThreshold'), PARAMS.BLOOM_THRESHOLD);
            drawFullscreenQuad(brightProgram);

            // Pass C: Separable Gaussian blur ping-pong
            gl.useProgram(blurProgram);
            const blurTexLoc = gl.getUniformLocation(blurProgram, 'uTexture');
            const blurDirLoc = gl.getUniformLocation(blurProgram, 'uDirection');
            gl.uniform1i(blurTexLoc, 0);

            const spread = 1.0 + PARAMS.BLOOM_RADIUS * 2.5;
            for (let i = 0; i < PARAMS.BLOOM_BLUR_PASSES; i++) {
                const scale = spread * (i + 1);

                // Horizontal blur: bloomFBO1 -> bloomFBO2
                gl.bindFramebuffer(gl.FRAMEBUFFER, bloomFBO2.fbo);
                gl.bindTexture(gl.TEXTURE_2D, bloomFBO1.tex);
                gl.uniform2f(blurDirLoc, scale / bloomFBO1.width, 0.0);
                drawFullscreenQuad(blurProgram);

                // Vertical blur: bloomFBO2 -> bloomFBO1
                gl.bindFramebuffer(gl.FRAMEBUFFER, bloomFBO1.fbo);
                gl.bindTexture(gl.TEXTURE_2D, bloomFBO2.tex);
                gl.uniform2f(blurDirLoc, 0.0, scale / bloomFBO1.height);
                drawFullscreenQuad(blurProgram);
            }

            // Pass D: Composite scene + bloom with ACES Filmic tone mapping to screen
            gl.bindFramebuffer(gl.FRAMEBUFFER, null);
            gl.viewport(0, 0, canvas.width, canvas.height);
            gl.useProgram(compositeProgram);

            gl.activeTexture(gl.TEXTURE0);
            gl.bindTexture(gl.TEXTURE_2D, sceneFBO.tex);
            gl.uniform1i(gl.getUniformLocation(compositeProgram, 'uScene'), 0);

            gl.activeTexture(gl.TEXTURE1);
            gl.bindTexture(gl.TEXTURE_2D, bloomFBO1.tex);
            gl.uniform1i(gl.getUniformLocation(compositeProgram, 'uBloom'), 1);

            gl.uniform1f(gl.getUniformLocation(compositeProgram, 'uBloomStrength'), PARAMS.BLOOM_STRENGTH);
            gl.uniform1f(gl.getUniformLocation(compositeProgram, 'uExposure'), PARAMS.TONE_MAPPING_EXPOSURE);
            drawFullscreenQuad(compositeProgram);
        } else {
            gl.bindFramebuffer(gl.FRAMEBUFFER, null);
            gl.viewport(0, 0, canvas.width, canvas.height);
            renderScene(elapsedTime);
        }
    }

    // ==========================================
    // ▶️ BOOTSTRAP SKETCH
    // ==========================================
    function boot() {
        if (init()) {
            requestAnimationFrame(animate);
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', boot);
    } else {
        boot();
    }
})();
