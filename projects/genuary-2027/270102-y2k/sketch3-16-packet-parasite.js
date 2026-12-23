/*
 * Sketch 3-16: Packet Parasite
 * Genuary 2027 - Day 2: Y2K Bug
 * A network graph where data packets travel along edges; a worm 
 * hijacks the paths, devouring packets and turning working nodes 
 * into dead zones 
 * Version: 2026.12.23.16.00.00
 */

const SEED = 316; // Default: 316
const MAX_WIDTH = 800; // Default: 800
const MAX_HEIGHT = 800; // Default: 800
const PADDING = 40; // Default: 40
const INVERT_BG = false; // Default: false
const MAX_FRAMES = 900; // Default: 900
const SAVE_FRAMES = false; // Default: false
const ANIMATION_SPEED = 30; // Default: 30
let PALETTE_INDEX = 0; // Default: 0

const NODE_COUNT = 64; // Default: 128
const WORM_SPEED = 8.5; // Default: 6.5
const WORM_LENGTH = 14; // Default: 14
const MOUSE_IDLE_FRAMES = 30; // Default: 30
const OFFLINE_FADE_SPEED = 0.03; // Default: 0.03
const BLACKOUT_FADE_FRAMES = 60; // Default: 60
const NODE_PAUSE_FRAMES = 8; // Default: 8
const TRAFFIC_DOTS_PER_EDGE = 5; // Default: 2
const NODE_PULSE_SPEED = 0.025; // Default: 0.025
const NODE_PULSE_MAX_R = 128; // Default: 34

// Palettes:
// 0: Network Blue & Warning Red (Kuler)
// 1: Phosphor Graph (Kuler)
// 2: Acid Topology (Kuler)
// 3: Amber Routing (Kuler)
// 4: Slate Mesh (Kuler)
// 5: Grayscale
// 6: Pure Black & White
const PALETTES = [
  ["#080C14", "#38BDF8", "#FF2A44", "#FFE600", "#1E293B"],
  ["#070D09", "#00FF66", "#FF1E42", "#B8FF00", "#14261A"],
  ["#0B0E09", "#CCFF00", "#FF0055", "#00E5FF", "#1C2418"],
  ["#100B06", "#FFB000", "#FF2A2A", "#FFF3D6", "#261A10"],
  ["#10141C", "#60A5FA", "#F43F5E", "#FACC15", "#1E293B"],
  ["#111111", "#FFFFFF", "#888888", "#CCCCCC", "#2A2A2A"],
  ["#000000", "#FFFFFF", "#FFFFFF", "#FFFFFF", "#000000"]
];

let nodes = [];
let edges = [];
let wx, wy;
let wormTrail = [];
let targetNode = null;
let lastMouseMoveFrame = -999;
let blackoutTimer = 0;
let pauseTimer = 0;

function setup() {
  const isMobile = localStorage.getItem("cc_mobile_view") === "true";
  const w = isMobile ? 480 : Math.min(windowWidth, MAX_WIDTH);
  const h = isMobile ? 800 : Math.min(windowHeight, MAX_HEIGHT);
  createCanvas(w, h);
  frameRate(ANIMATION_SPEED);
  randomSeed(SEED);
  noiseSeed(SEED);
  buildGraph();
  window.addEventListener("mobileviewchange", () => {
    blackoutTimer = 0;
    pauseTimer = 0;
    randomSeed(SEED);
    noiseSeed(SEED);
    buildGraph();
  });
}

function buildGraph() {
  nodes = [];
  edges = [];
  const margin = PADDING + 24;
  for (let i = 0; i < NODE_COUNT; i++) {
    nodes.push({
      x: random(margin, width - margin),
      y: random(margin, height - margin),
      infected: false,
      health: 1.0,
      pulseOffset: random(1)
    });
  }
  for (let i = 0; i < NODE_COUNT; i++) {
    for (let j = i + 1; j < NODE_COUNT; j++) {
      if (dist(nodes[i].x, nodes[i].y, nodes[j].x, nodes[j].y) < 220) {
        edges.push({ a: i, b: j, t: random() });
      }
    }
  }
  if (!edges.length) edges.push({ a: 0, b: 1, t: 0 });
  wx = nodes[0].x;
  wy = nodes[0].y;
  wormTrail = [];
  targetNode = null;
}

function findNearestCleanNode(x, y) {
  let best = null;
  let bestD = Infinity;
  for (let i = 0; i < nodes.length; i++) {
    const n = nodes[i];
    if (n.infected) continue;
    const d = dist(x, y, n.x, n.y);
    if (d < bestD) {
      bestD = d;
      best = n;
    }
  }
  return best;
}

function draw() {
  const pal = PALETTES[PALETTE_INDEX];
  background(INVERT_BG ? pal[1] : pal[0]);

  const bound = PADDING + 20;
  const mouseActive = frameCount - lastMouseMoveFrame < MOUSE_IDLE_FRAMES;
  let tx = wx;
  let ty = wy;

  if (mouseActive) {
    pauseTimer = 0;
    tx = constrain(mouseX, bound, width - bound);
    ty = constrain(mouseY, bound, height - bound);
  } else if (pauseTimer > 0 && targetNode) {
    pauseTimer--;
    wx = targetNode.x;
    wy = targetNode.y;
    tx = wx;
    ty = wy;
  } else {
    if (!targetNode || targetNode.infected) {
      targetNode = findNearestCleanNode(wx, wy);
    }
    if (targetNode) {
      tx = targetNode.x;
      ty = targetNode.y;
    }
  }

  const dx = tx - wx;
  const dy = ty - wy;
  const dToTarget = Math.hypot(dx, dy);
  if (!mouseActive && targetNode && !targetNode.infected && dToTarget <= WORM_SPEED) {
    // Center worm head directly on node and pause briefly while infecting it
    wx = targetNode.x;
    wy = targetNode.y;
    targetNode.infected = true;
    pauseTimer = NODE_PAUSE_FRAMES;
  } else if (dToTarget > 1) {
    const baseAng = Math.atan2(dy, dx);
    const wobble = mouseActive ? 0 : (noise(frameCount * 0.08) - 0.5) * 0.35;
    const step = Math.min(WORM_SPEED, dToTarget);
    wx += Math.cos(baseAng + wobble) * step;
    wy += Math.sin(baseAng + wobble) * step;
  }
  wx = constrain(wx, bound, width - bound);
  wy = constrain(wy, bound, height - bound);

  wormTrail.unshift({ x: wx, y: wy });
  if (wormTrail.length > WORM_LENGTH) wormTrail.pop();

  // Infect nodes on close contact (or mouse pass) and fade attacked nodes offline
  for (let i = 0; i < nodes.length; i++) {
    if (!nodes[i].infected && dist(wx, wy, nodes[i].x, nodes[i].y) < (mouseActive ? 20 : 10)) {
      nodes[i].infected = true;
    }
    if (nodes[i].infected && nodes[i].health > 0) {
      nodes[i].health = Math.max(0, nodes[i].health - OFFLINE_FADE_SPEED);
    }
  }
  const allOffline = nodes.every((n) => n.infected && n.health <= 0);
  if (allOffline) {
    blackoutTimer++;
  }

  // Edges + travelling data packets (glowing when healthy, fading dark when offline)
  const liveCol = color(pal[1]);
  const offCol = color(pal[4]);
  for (let i = 0; i < edges.length; i++) {
    const e = edges[i];
    const na = nodes[e.a];
    const nb = nodes[e.b];
    const edgeHealth = Math.min(na.health, nb.health);
    const ec = lerpColor(offCol, liveCol, edgeHealth);
    ec.setAlpha(map(edgeHealth, 0, 1, 70, 210));
    stroke(ec);
    strokeWeight(lerp(0.8, 1.8, edgeHealth));
    line(na.x, na.y, nb.x, nb.y);

    if (edgeHealth > 0.05 && TRAFFIC_DOTS_PER_EDGE > 0) {
      e.t = (e.t + 0.015) % 1;
      noStroke();
      const pktCol = color(pal[3]);
      pktCol.setAlpha(edgeHealth * 255);
      fill(pktCol);
      for (let dIdx = 0; dIdx < TRAFFIC_DOTS_PER_EDGE; dIdx++) {
        const ptT = (e.t + dIdx / TRAFFIC_DOTS_PER_EDGE) % 1;
        ellipse(lerp(na.x, nb.x, ptT), lerp(na.y, nb.y, ptT), 5, 5);
      }
    }
  }

  // Nodes (glowing & healthy with radiating pulse ring -> fading to dark offline color)
  for (let i = 0; i < nodes.length; i++) {
    const n = nodes[i];
    if (n.health > 0.05) {
      noStroke();
      const halo = color(pal[1]);
      halo.setAlpha(n.health * 90);
      fill(halo);
      ellipse(n.x, n.y, 26, 26);

      // Thin outer ring radiating outward then fading quickly
      const p = (frameCount * NODE_PULSE_SPEED + n.pulseOffset) % 1;
      if (p < 0.65) {
        const pf = p / 0.65;
        const ringCol = color(pal[1]);
        ringCol.setAlpha(Math.pow(1 - pf, 2) * 190 * n.health);
        noFill();
        stroke(ringCol);
        strokeWeight(1);
        const ringDiam = lerp(14, NODE_PULSE_MAX_R, pf);
        ellipse(n.x, n.y, ringDiam, ringDiam);
      }
    }
    noStroke();
    fill(lerpColor(offCol, liveCol, n.health));
    ellipse(n.x, n.y, 14, 14);
  }

  // Glowing phosphor parasite worm (uniform head & body color, matching 3-5 glow style)
  noStroke();
  for (let i = wormTrail.length - 1; i >= 0; i--) {
    const pt = wormTrail[i];
    const sz = map(i, 0, wormTrail.length, 26, 8);
    const glow = color(pal[2]);
    glow.setAlpha(map(i, 0, wormTrail.length, 150, 30));
    fill(glow);
    ellipse(pt.x, pt.y, sz * 1.5, sz * 1.5);
    fill(pal[2]);
    ellipse(pt.x, pt.y, sz * 0.7, sz * 0.7);
  }

  // Fade completely into background once all nodes are offline, then reset
  if (allOffline) {
    const fadeCol = color(INVERT_BG ? pal[1] : pal[0]);
    fadeCol.setAlpha(map(blackoutTimer, 0, BLACKOUT_FADE_FRAMES * 0.75, 0, 255, true));
    noStroke();
    fill(fadeCol);
    rect(0, 0, width, height);

    if (blackoutTimer >= BLACKOUT_FADE_FRAMES) {
      blackoutTimer = 0;
      nodes.forEach((n) => {
        n.infected = false;
        n.health = 1.0;
      });
    }
  }

  if (SAVE_FRAMES) {
    saveCanvas("sketch3-16_" + nf(frameCount, 4), "png");
    if (frameCount >= MAX_FRAMES) {
      noLoop();
    }
  }
}

function mouseMoved() {
  if (mouseX >= 0 && mouseX <= width && mouseY >= 0 && mouseY <= height) {
    lastMouseMoveFrame = frameCount;
  }
}

function mousePressed(event) {
  if (event && event.target && event.target.tagName !== "CANVAS") return;
  if (mouseX < 0 || mouseX > width || mouseY < 0 || mouseY > height) return;
  PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
}
