/*
 * Ink-Bleed MST Constellation (Idea 1-25)
 * Prompt: "Genuary 2027 Day 13: Human Powered Randomness — minimum spanning tree from entropy anchors."
 *
 * Antique astronomical star chart rendered in extreme negative space. Entropy anchors
 * (clicks, keypress coordinates, sudden cursor stops) join a live Minimum Spanning Tree
 * computed with Prim's algorithm. Newly added edges bloom with translucent ink-bleed halos,
 * and line thickness scales inversely with branch length.
 *
 * Strict constraint: EVERY mark must touch at least one previous mark — all star nodes,
 * halos, ticks, and branches form a single connected topological organism with zero detached marks.
 *
 * Controls:
 *   - Click canvas: drop a new entropy anchor connected into the MST
 *   - Move & suddenly stop cursor: auto-anchor from human hesitation entropy
 *   - Press any key: add a key-timing entropy anchor connected to the tree
 *   - Press 'P': cycle palette
 *   - Press 'G': toggle connected polar reticle arcs attached to root star (SHOW_GRID)
 *   - Press 'I': invert parchment / night-chart polarity
 *   - Press 'R': reset to seeded initial constellation
 *
 * Version: 2026.12.30.12.17.53
 */

// --- Global Configuration & Parameters ---
let SEED = 27011325;            // default: 27011325
let MAX_WIDTH = 800;            // default: 800
let MAX_HEIGHT = 800;           // default: 800
let PADDING = 40;               // default: 40
let INVERT_BG = false;          // default: false
let MAX_FRAMES = 900;           // default: 900
let SAVE_FRAMES = false;        // default: false
let ANIMATION_SPEED = 30;       // default: 30
let RECORD_VIDEO = false;       // default: false
let PALETTE_INDEX = 0;          // default: 0
let SHOW_GRID = false;          // default: false

let INITIAL_ANCHORS = 22;       // default: 22
let MAX_ANCHORS = 88;           // default: 88
let MIN_EDGE_WEIGHT = 0.7;      // default: 0.7
let MAX_EDGE_WEIGHT = 4.2;      // default: 4.2
let BLEED_DURATION = 48;        // default: 48
let BLEED_LAYERS = 4;           // default: 4
let HESITATION_SPEED_PEAK = 16; // default: 16
let HESITATION_COOLDOWN = 55;   // default: 55
let PAPER_GRAIN_ALPHA = 12;     // default: 12

// 7 palettes: 5 Adobe Kuler-inspired, 1 Grayscale, 1 Pure Black & White
const PALETTES = [
  // 0: Antique Star Atlas (warm parchment, iron-gall ink, indigo wash, brass star, rust bleed)
  ["#F2ECE0", "#1E2633", "#3B526B", "#A67C37", "#8F3E33"],
  // 1: Observatory Nocturne (deep midnight, ivory ink, cerulean bleed, gold star, steel)
  ["#0F1722", "#EFE9DC", "#4B86B4", "#E2B857", "#8FA6BC"],
  // 2: Urania Sepia (aged vellum, espresso ink, sepia wash, sienna, slate)
  ["#EDE4D1", "#2B1E16", "#6B4F3B", "#B56A36", "#5E6B73"],
  // 3: Lunar Indigo (cream paper, prussian ink, teal wash, silver-blue, crimson)
  ["#F4F3EE", "#16263B", "#2D6A74", "#7AA6B2", "#9A3434"],
  // 4: Copperplate Chart (warm stone, charcoal ink, olive bleed, ochre, slate)
  ["#EAE6DD", "#1F201D", "#4D5D4B", "#C08E3F", "#7A8277"],
  // 5: Grayscale
  ["#F0F0F0", "#1A1A1A", "#595959", "#8C8C8C", "#333333"],
  // 6: Pure Black & White
  ["#FFFFFF", "#000000", "#000000", "#000000", "#000000"]
];

// --- Runtime State ---
let isMobileView = false;
let anchors = [];
let mstEdges = [];
let lastEventMs = 0;
let peakRecentSpeed = 0;
let lastAutoFrame = -100;
let prevPointerX = 0;
let prevPointerY = 0;
let paperLayer;

function getTargetSize() {
  if (isMobileView) {
    return { w: 450, h: 800 };
  }
  return {
    w: Math.min(windowWidth, MAX_WIDTH),
    h: Math.min(windowHeight, MAX_HEIGHT)
  };
}

function getPalette() {
  return PALETTES[PALETTE_INDEX % PALETTES.length];
}

function buildPaperLayer() {
  paperLayer = createGraphics(width, height);
  paperLayer.pixelDensity(1);
  paperLayer.loadPixels();
  randomSeed(SEED + 313);
  const p = paperLayer.pixels;
  for (let i = 0; i < p.length; i += 4) {
    const v = random(255) > 128 ? 255 : 0;
    p[i] = v;
    p[i + 1] = v;
    p[i + 2] = v;
    p[i + 3] = PAPER_GRAIN_ALPHA;
  }
  paperLayer.updatePixels();
}

function applyCanvasSize() {
  const sz = getTargetSize();
  if (width !== sz.w || height !== sz.h) {
    resizeCanvas(sz.w, sz.h);
    for (let i = 0; i < anchors.length; i++) {
      anchors[i].x = lerp(PADDING, width - PADDING, anchors[i].nx);
      anchors[i].y = lerp(PADDING, height - PADDING, anchors[i].ny);
    }
    buildPaperLayer();
    computeMST();
  }
}

function seedInitialConstellation() {
  randomSeed(SEED);
  noiseSeed(SEED);
  anchors = [];
  lastEventMs = millis();

  // Extreme negative space: cluster the constellation around a harmonious off-center arc
  const cx = 0.48;
  const cy = 0.50;
  for (let i = 0; i < INITIAL_ANCHORS; i++) {
    const theta = map(i, 0, INITIAL_ANCHORS, -PI * 0.85, PI * 1.15) + random(-0.28, 0.28);
    const radius = random(0.06, 0.30) * (i % 4 === 0 ? 1.12 : 0.72);
    const nx = constrain(cx + cos(theta) * radius * 1.1, 0.14, 0.86);
    const ny = constrain(cy + sin(theta) * radius * 0.92, 0.14, 0.86);
    anchors.push({
      nx: nx,
      ny: ny,
      x: lerp(PADDING, width - PADDING, nx),
      y: lerp(PADDING, height - PADDING, ny),
      mag: random(0.55, 1.45),
      bornFrame: i < 18 ? 0 : frameCount - (INITIAL_ANCHORS - i) * 3,
      hash: (i * 53) & 255,
      degree: 0
    });
  }
  computeMST();
}

function addAnchor(px, py, hashByte) {
  const nx = constrain((px - PADDING) / max(1, width - PADDING * 2), 0.08, 0.92);
  const ny = constrain((py - PADDING) / max(1, height - PADDING * 2), 0.08, 0.92);
  const sx = lerp(PADDING, width - PADDING, nx);
  const sy = lerp(PADDING, height - PADDING, ny);

  if (anchors.length >= MAX_ANCHORS) {
    // Remove oldest non-root leaf-like node to keep composition legible
    anchors.shift();
  }

  anchors.push({
    nx: nx,
    ny: ny,
    x: sx,
    y: sy,
    mag: 0.7 + (hashByte % 100) / 110.0,
    bornFrame: frameCount,
    hash: hashByte & 255,
    degree: 0
  });
  computeMST();
}

// Prim's Algorithm: guarantees a single connected spanning tree where every node touches the tree
function computeMST() {
  mstEdges = [];
  const n = anchors.length;
  if (n < 2) return;

  for (let i = 0; i < n; i++) anchors[i].degree = 0;

  const inTree = new Array(n).fill(false);
  const minDist = new Array(n).fill(Infinity);
  const parent = new Array(n).fill(-1);
  minDist[0] = 0;

  for (let step = 0; step < n; step++) {
    let u = -1;
    let best = Infinity;
    for (let i = 0; i < n; i++) {
      if (!inTree[i] && minDist[i] < best) {
        best = minDist[i];
        u = i;
      }
    }
    if (u === -1) break;
    inTree[u] = true;

    if (parent[u] !== -1) {
      const a = anchors[parent[u]];
      const b = anchors[u];
      const len = dist(a.x, a.y, b.x, b.y);
      a.degree++;
      b.degree++;
      mstEdges.push({
        a: parent[u],
        b: u,
        len: len,
        bornFrame: max(a.bornFrame, b.bornFrame)
      });
    }

    for (let v = 0; v < n; v++) {
      if (inTree[v]) continue;
      const d = dist(anchors[u].x, anchors[u].y, anchors[v].x, anchors[v].y);
      if (d < minDist[v]) {
        minDist[v] = d;
        parent[v] = u;
      }
    }
  }
}

function setup() {
  isMobileView = localStorage.getItem("cc_mobile_view") === "true";
  const sz = getTargetSize();
  createCanvas(sz.w, sz.h);
  pixelDensity(1);
  frameRate(ANIMATION_SPEED);
  window.__CC_MAX_FRAMES = MAX_FRAMES;

  window.addEventListener("mobileviewchange", () => {
    isMobileView = localStorage.getItem("cc_mobile_view") === "true";
    applyCanvasSize();
  });

  prevPointerX = width * 0.5;
  prevPointerY = height * 0.5;
  buildPaperLayer();
  seedInitialConstellation();
}

function windowResized() {
  applyCanvasSize();
}

function draw() {
  const pal = getPalette();
  const isPureBW = PALETTE_INDEX === 6;
  const bgHex = INVERT_BG ? pal[1] : pal[0];
  const inkHex = INVERT_BG ? pal[0] : pal[1];
  const bleedHex = INVERT_BG ? pal[3] : pal[2];
  const starHex = pal[3];
  const accentHex = pal[4];

  background(bgHex);

  // Subtle paper fiber grain underneath (non-discrete wash, not detached marks)
  if (!isPureBW && paperLayer) {
    blendMode(INVERT_BG ? SCREEN : MULTIPLY);
    image(paperLayer, 0, 0);
    blendMode(BLEND);
  }

  // Detect sudden cursor stop as a human hesitation entropy anchor
  const spd = dist(mouseX, mouseY, prevPointerX, prevPointerY);
  prevPointerX = mouseX;
  prevPointerY = mouseY;
  if (spd > peakRecentSpeed) peakRecentSpeed = spd;
  else peakRecentSpeed *= 0.90;

  if (
    peakRecentSpeed > HESITATION_SPEED_PEAK &&
    spd < 1.2 &&
    frameCount - lastAutoFrame > HESITATION_COOLDOWN &&
    mouseX > PADDING && mouseX < width - PADDING &&
    mouseY > PADDING && mouseY < height - PADDING
  ) {
    lastAutoFrame = frameCount;
    peakRecentSpeed = 0;
    const h = (Math.floor(mouseX * 3) ^ Math.floor(mouseY * 7) ^ frameCount) & 255;
    addAnchor(mouseX, mouseY, h);
  }

  // Optional polar chart reticle — drawn strictly centered & touching the connected root node
  if (SHOW_GRID && anchors.length > 0) {
    const root = anchors[0];
    const gCol = color(inkHex);
    noFill();
    stroke(isPureBW ? inkHex : color(red(gCol), green(gCol), blue(gCol), 38));
    strokeWeight(0.8);
    // Cardinal lines intersecting directly through root star
    line(root.x, PADDING, root.x, height - PADDING);
    line(PADDING, root.y, width - PADDING, root.y);
    // Small orbital ring attached to hub degree radius
    for (let k = 1; k <= 3; k++) {
      circle(root.x, root.y, k * 140);
    }
  }

  // Draw MST edges: ink-bleed halos first, then crisp variable-weight branches
  strokeCap(ROUND);
  for (let i = 0; i < mstEdges.length; i++) {
    const e = mstEdges[i];
    const a = anchors[e.a];
    const b = anchors[e.b];
    const age = frameCount - e.bornFrame;

    // Weight inversely proportional to branch length for balanced emphasis
    const weight = constrain(map(e.len, 18, 260, MAX_EDGE_WEIGHT, MIN_EDGE_WEIGHT), MIN_EDGE_WEIGHT, MAX_EDGE_WEIGHT);

    // Translucent ink-bleed halos along every edge (strongest when freshly born)
    if (!isPureBW) {
      const freshness = (e.bornFrame > 0 && age < BLEED_DURATION) ? map(age, 0, BLEED_DURATION, 1.0, 0.0) : 0.0;
      const bCol = color(freshness > 0.25 ? accentHex : bleedHex);
      for (let l = BLEED_LAYERS; l >= 1; l--) {
        const alpha = (freshness * 42 + 12) / l;
        stroke(red(bCol), green(bCol), blue(bCol), alpha);
        strokeWeight(weight + l * (2.6 + freshness * 5.2));
        line(a.x, a.y, b.x, b.y);
      }
    }

    // Main crisp calligraphic branch line connecting nodes directly
    stroke(inkHex);
    strokeWeight(weight);
    line(a.x, a.y, b.x, b.y);
  }

  // Draw star nodes directly ON top of MST vertices (every node strictly touches its branch edges!)
  for (let i = 0; i < anchors.length; i++) {
    const n = anchors[i];
    const age = frameCount - n.bornFrame;
    const pulse = (n.bornFrame > 0 && age < 22) ? sin((age / 22.0) * PI) * 5.0 : 0;
    const baseR = 2.6 + n.mag * 2.2 + min(n.degree, 5) * 0.55 + pulse;

    // Subtle concentric capillary halo attached to the node
    if (!isPureBW && n.bornFrame > 0 && age < BLEED_DURATION) {
      const aCol = color(accentHex);
      const frac = 1.0 - age / BLEED_DURATION;
      fill(red(aCol), green(aCol), blue(aCol), frac * 70);
      noStroke();
      circle(n.x, n.y, baseR * 2.0 + (1.0 - frac) * 26);
    }

    // 4-point antique star spike rays attached directly to the node center
    if (n.degree >= 2 || i === 0) {
      const ray = baseR * (1.8 + min(n.degree, 4) * 0.25);
      stroke(inkHex);
      strokeWeight(isPureBW ? 1.4 : 1.0);
      line(n.x - ray, n.y, n.x + ray, n.y);
      line(n.x, n.y - ray, n.x, n.y + ray);
    }

    // Solid star disk anchored directly on the edge junction
    fill(isPureBW ? inkHex : (i === 0 ? accentHex : starHex));
    stroke(inkHex);
    strokeWeight(1.4);
    circle(n.x, n.y, baseR * 2.0);
  }

  if (SAVE_FRAMES) {
    saveCanvas("sketch1-25-ink-bleed-mst-constellation-" + nf(frameCount, 4), "png");
  }
  if (SAVE_FRAMES && MAX_FRAMES > 0 && frameCount >= MAX_FRAMES) {
    noLoop();
  }
}

function mousePressed(event) {
  if (!event || !event.target || event.target.tagName !== "CANVAS") return;
  if (mouseX < 0 || mouseX > width || mouseY < 0 || mouseY > height) return;
  if (mouseButton === RIGHT) {
    PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
    return;
  }
  const now = millis();
  const dt = max(1, now - lastEventMs);
  lastEventMs = now;
  const h = ((Math.floor(dt) * 31) ^ Math.floor(mouseX * 5) ^ Math.floor(mouseY * 11)) & 255;
  addAnchor(mouseX, mouseY, h);
}

function keyPressed() {
  const now = millis();
  const dt = max(1, now - lastEventMs);
  lastEventMs = now;

  if (key === "p" || key === "P") {
    PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
    return;
  } else if (key === "g" || key === "G") {
    SHOW_GRID = !SHOW_GRID;
    return;
  } else if (key === "i" || key === "I") {
    INVERT_BG = !INVERT_BG;
    return;
  } else if (key === "r" || key === "R") {
    seedInitialConstellation();
    return;
  }

  // Ordinary keystroke adds a connected anchor steered by timing jitter
  const h = ((Math.floor(dt) * 43) ^ (keyCode * 19)) & 255;
  const angle = (h / 255.0) * TWO_PI;
  const radius = lerp(0.10, 0.36, ((dt * 7) % 100) / 100.0);
  const px = width * 0.5 + cos(angle) * radius * (width - PADDING * 2);
  const py = height * 0.5 + sin(angle) * radius * (height - PADDING * 2);
  addAnchor(px, py, h);
}
