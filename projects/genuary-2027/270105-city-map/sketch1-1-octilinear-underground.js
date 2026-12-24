/*
 * Sketch 1-1: Octilinear Kinetic Underground (Harry Beck Transit Diagram)
 * Version: 2026.12.22.14.56.39
 *
 * London Underground style octilinear transit map (0°, 45°, 90° segments)
 * snapped to a modular grid with parallel line offsets, a simplified river
 * ribbon, station ticks, interchange capsules, and articulated multi-car
 * trains that accelerate, decelerate, pause at stations, and trigger subtle
 * interchange pulses.
 */

// --- Global Parameters (original suggested defaults in comments) ---
const SEED = 20270105; // default: 20270105
const MAX_WIDTH = 800; // default: 800
const MAX_HEIGHT = 800; // default: 800
const PADDING = 40; // default: 40
const INVERT_BG = false; // default: false
const SHOW_GRID = false; // default: false
const MAX_FRAMES = 900; // default: 900
const SAVE_FRAMES = false; // default: false
const ANIMATION_SPEED = 30; // default: 30
let PALETTE_INDEX = 0; // default: 0

// Sketch-specific parameters
const GRID_COLS = 18; // default: 18
const GRID_ROWS = 18; // default: 18
const LINE_WEIGHT_RATIO = 0.28; // default: 0.28 (fraction of cell size)
const RIVER_WIDTH_RATIO = 1.05; // default: 1.05 (fraction of cell size)
const TRAINS_PER_LINE = 2; // default: 2
const TRAIN_CARS = 4; // default: 4
const TRAIN_SPEED_FACTOR = 0.0028; // default: 0.0028 (progress per frame step)
const STATION_DWELL_FRAMES = 28; // default: 28
const PULSE_DURATION = 42; // default: 42
const HEADLAMP_ALPHA = 175; // default: 175
const ZONE_RING_ALPHA = 28; // default: 28
const PARALLEL_OFFSET_PX = 3.5; // default: 3.5

// 5 Color Palettes (Adobe Kuler-inspired)
// 0: Underground Classic
// 1: Terracotta Atlas
// 2: Nordic Metro
// 3: Midnight Signal
// 4: Citrus Diagram
const PALETTES = [
  ["#F4F1EA", "#DC241F", "#003688", "#00782A", "#FFD329", "#9B0056", "#87B6CE"],
  ["#F6EFE2", "#C84B31", "#2D4263", "#4F6F52", "#D9A05B", "#7D3C5C", "#B8C7C4"],
  ["#EEF2F3", "#D94E4E", "#1F4E79", "#2E8B78", "#E5B24C", "#6C5B7B", "#B3CBD6"],
  ["#12161F", "#FF4D4D", "#3B82F6", "#10B981", "#F59E0B", "#EC4899", "#233447"],
  ["#FAF7EE", "#E63946", "#1D3557", "#2A9D8F", "#F4A261", "#6D597A", "#A8DADC"]
];

let linesData = [];
let interchanges = [];
let trains = [];
let pulses = [];
let riverPts = [];
let cellSize = 36;
let originX = 0;
let originY = 0;
let canvasW = 800;
let canvasH = 800;

function getBgAndInk() {
  const pal = PALETTES[PALETTE_INDEX];
  const baseBg = pal[0];
  const ink = pal[1];
  if (INVERT_BG) {
    const c = color(baseBg);
    return {
      bg: color(255 - red(c), 255 - green(c), 255 - blue(c)),
      isDark: (255 - brightness(c)) < 140,
      accentInk: ink
    };
  }
  const c = color(baseBg);
  return {
    bg: c,
    isDark: brightness(c) < 55,
    accentInk: ink
  };
}

function buildNetwork() {
  // Hand-tuned octilinear (0, 45, 90 deg) grid coordinates for a Beck-style map
  // Parallel lines share coordinates with small perpendicular offsets at render time.
  const rawLines = [
    {
      name: "Central",
      palIdx: 1,
      offset: -1,
      stations: [
        [1, 10], [3, 10], [5, 10], [7, 8], [9, 8],
        [11, 8], [13, 8], [15, 6], [17, 6]
      ]
    },
    {
      name: "Piccadilly",
      palIdx: 2,
      offset: 0,
      stations: [
        [1, 14], [3, 12], [5, 12], [7, 10], [9, 8],
        [11, 6], [13, 4], [15, 2], [17, 2]
      ]
    },
    {
      name: "District",
      palIdx: 3,
      offset: 1,
      stations: [
        [1, 12], [3, 12], [5, 10], [7, 10], [9, 10],
        [11, 10], [13, 8], [15, 8], [17, 10]
      ]
    },
    {
      name: "Circle",
      palIdx: 4,
      offset: 0,
      closed: true,
      stations: [
        [5, 6], [7, 4], [11, 4], [13, 6],
        [13, 10], [11, 12], [7, 12], [5, 10], [5, 6]
      ]
    },
    {
      name: "Metropolitan",
      palIdx: 5,
      offset: 0,
      stations: [
        [4, 2], [6, 4], [8, 4], [9, 5], [9, 8],
        [9, 10], [9, 13], [11, 15], [14, 15], [16, 13]
      ]
    }
  ];

  // Simplified octilinear river ribbon (Thames-inspired)
  riverPts = [
    [0, 15], [3, 15], [5, 13], [9, 13],
    [11, 11], [14, 11], [16, 13], [18, 13]
  ];

  linesData = [];
  const stationCount = new Map();

  for (let i = 0; i < rawLines.length; i++) {
    const rl = rawLines[i];
    const segLens = [];
    let totalLen = 0;
    const pts = rl.stations.map(s => ({ gx: s[0], gy: s[1] }));
    for (let j = 0; j < pts.length; j++) {
      const key = pts[j].gx + "," + pts[j].gy;
      stationCount.set(key, (stationCount.get(key) || 0) + 1);
      if (j > 0) {
        const dx = pts[j].gx - pts[j - 1].gx;
        const dy = pts[j].gy - pts[j - 1].gy;
        const d = Math.hypot(dx, dy);
        segLens.push(d);
        totalLen += d;
      }
    }
    const stationDist = [0];
    let acc = 0;
    for (let j = 0; j < segLens.length; j++) {
      acc += segLens[j];
      stationDist.push(acc / totalLen);
    }
    linesData.push({
      name: rl.name,
      palIdx: rl.palIdx,
      offset: rl.offset,
      closed: Boolean(rl.closed),
      pts: pts,
      stationDist: stationDist,
      totalLen: totalLen
    });
  }

  interchanges = [];
  stationCount.forEach((count, key) => {
    if (count > 1) {
      const parts = key.split(",");
      interchanges.push({
        gx: Number(parts[0]),
        gy: Number(parts[1]),
        count: count
      });
    }
  });

  trains = [];
  for (let i = 0; i < linesData.length; i++) {
    for (let t = 0; t < TRAINS_PER_LINE; t++) {
      const dir = t % 2 === 0 ? 1 : -1;
      const startPos = (t / TRAINS_PER_LINE + random(0.05, 0.25)) % 1;
      trains.push({
        lineIdx: i,
        t: startPos,
        dir: dir,
        dwell: 0,
        lastStationIdx: -1,
        speed: TRAIN_SPEED_FACTOR * random(0.85, 1.2)
      });
    }
  }
  pulses = [];
}

function gridToScreen(gx, gy) {
  return {
    x: originX + gx * cellSize,
    y: originY + gy * cellSize
  };
}

function samplePolyline(ln, u) {
  const clamped = constrain(u, 0, 1);
  const target = clamped * ln.totalLen;
  let acc = 0;
  for (let i = 0; i < ln.pts.length - 1; i++) {
    const a = gridToScreen(ln.pts[i].gx, ln.pts[i].gy);
    const b = gridToScreen(ln.pts[i + 1].gx, ln.pts[i + 1].gy);
    const segG = Math.hypot(ln.pts[i + 1].gx - ln.pts[i].gx, ln.pts[i + 1].gy - ln.pts[i].gy);
    if (acc + segG >= target || i === ln.pts.length - 2) {
      const localT = segG > 0 ? constrain((target - acc) / segG, 0, 1) : 0;
      const x = lerp(a.x, b.x, localT);
      const y = lerp(a.y, b.y, localT);
      const ang = Math.atan2(b.y - a.y, b.x - a.x);
      const nx = -Math.sin(ang);
      const ny = Math.cos(ang);
      const off = ln.offset * PARALLEL_OFFSET_PX;
      return {
        x: x + nx * off,
        y: y + ny * off,
        ang: ang
      };
    }
    acc += segG;
  }
  const p = gridToScreen(ln.pts[0].gx, ln.pts[0].gy);
  return { x: p.x, y: p.y, ang: 0 };
}

function computeLayout() {
  if (window.__mobileView) {
    canvasW = 480;
    canvasH = 800;
  } else {
    canvasW = Math.min(windowWidth, MAX_WIDTH);
    canvasH = Math.min(windowHeight, MAX_HEIGHT);
  }
  const innerW = canvasW - PADDING * 2;
  const innerH = canvasH - PADDING * 2;
  cellSize = Math.min(innerW / GRID_COLS, innerH / GRID_ROWS);
  const mapW = cellSize * GRID_COLS;
  const mapH = cellSize * GRID_ROWS;
  originX = (canvasW - mapW) * 0.5;
  originY = (canvasH - mapH) * 0.5;
}

function setup() {
  randomSeed(SEED);
  noiseSeed(SEED);
  computeLayout();
  createCanvas(canvasW, canvasH);
  frameRate(ANIMATION_SPEED);
  buildNetwork();
  window.addEventListener("mobileviewchange", () => {
    computeLayout();
    resizeCanvas(canvasW, canvasH);
  });
}

function windowResized() {
  computeLayout();
  resizeCanvas(canvasW, canvasH);
}

function mousePressed(event) {
  if (event && event.target && event.target.tagName !== "CANVAS") return;
  if (mouseX < 0 || mouseX > width || mouseY < 0 || mouseY > height) return;
  PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
}

function updateTrains() {
  for (let i = 0; i < trains.length; i++) {
    const tr = trains[i];
    const ln = linesData[tr.lineIdx];

    if (tr.dwell > 0) {
      tr.dwell--;
      continue;
    }

    // Decelerate near next station
    let nearestDist = 1;
    let nearestIdx = -1;
    for (let s = 0; s < ln.stationDist.length; s++) {
      const d = Math.abs(tr.t - ln.stationDist[s]);
      if (d < nearestDist) {
        nearestDist = d;
        nearestIdx = s;
      }
    }
    const ease = map(constrain(nearestDist, 0, 0.045), 0, 0.045, 0.42, 1.0);
    tr.t += tr.dir * tr.speed * ease;

    if (ln.closed) {
      if (tr.t >= 1) tr.t -= 1;
      if (tr.t < 0) tr.t += 1;
    } else {
      if (tr.t >= 1) {
        tr.t = 1;
        tr.dir = -1;
        tr.dwell = STATION_DWELL_FRAMES;
        tr.lastStationIdx = ln.stationDist.length - 1;
      } else if (tr.t <= 0) {
        tr.t = 0;
        tr.dir = 1;
        tr.dwell = STATION_DWELL_FRAMES;
        tr.lastStationIdx = 0;
      }
    }

    // Trigger station dwell pause and interchange pulse
    if (nearestIdx !== tr.lastStationIdx && nearestDist < 0.008) {
      tr.dwell = Math.floor(STATION_DWELL_FRAMES * 0.75);
      tr.lastStationIdx = nearestIdx;
      const st = ln.pts[nearestIdx];
      const isInterchange = interchanges.some(ic => ic.gx === st.gx && ic.gy === st.gy);
      if (isInterchange) {
        const sp = gridToScreen(st.gx, st.gy);
        pulses.push({
          x: sp.x,
          y: sp.y,
          age: 0,
          col: PALETTES[PALETTE_INDEX][ln.palIdx]
        });
      }
    }
  }

  for (let i = pulses.length - 1; i >= 0; i--) {
    pulses[i].age++;
    if (pulses[i].age > PULSE_DURATION) {
      pulses.splice(i, 1);
    }
  }
}

function draw() {
  const pal = PALETTES[PALETTE_INDEX];
  const theme = getBgAndInk();
  background(theme.bg);

  // Subtle fare zone rings for Beck-inspired hierarchy
  const cx = originX + GRID_COLS * 0.5 * cellSize;
  const cy = originY + GRID_ROWS * 0.5 * cellSize;
  noFill();
  stroke(theme.isDark ? 255 : 0, ZONE_RING_ALPHA);
  strokeWeight(1);
  for (let z = 1; z <= 3; z++) {
    ellipse(cx, cy, cellSize * (z * 5.2), cellSize * (z * 4.4));
  }

  // Optional modular grid
  if (SHOW_GRID) {
    stroke(theme.isDark ? 255 : 0, 26);
    strokeWeight(1);
    for (let x = 0; x <= GRID_COLS; x++) {
      line(originX + x * cellSize, originY, originX + x * cellSize, originY + GRID_ROWS * cellSize);
    }
    for (let y = 0; y <= GRID_ROWS; y++) {
      line(originX, originY + y * cellSize, originX + GRID_COLS * cellSize, originY + y * cellSize);
    }
  }

  // River ribbon
  stroke(pal[6]);
  strokeWeight(cellSize * RIVER_WIDTH_RATIO);
  strokeCap(ROUND);
  strokeJoin(ROUND);
  noFill();
  beginShape();
  for (let i = 0; i < riverPts.length; i++) {
    const p = gridToScreen(riverPts[i][0], riverPts[i][1]);
    vertex(p.x, p.y);
  }
  endShape();

  // Draw transit lines
  const lw = Math.max(4, cellSize * LINE_WEIGHT_RATIO);
  for (let i = 0; i < linesData.length; i++) {
    const ln = linesData[i];
    const lineCol = pal[ln.palIdx];
    stroke(lineCol);
    strokeWeight(lw);
    strokeJoin(ROUND);
    strokeCap(ROUND);
    noFill();
    beginShape();
    for (let j = 0; j < ln.pts.length; j++) {
      const a = gridToScreen(ln.pts[j].gx, ln.pts[j].gy);
      let nx = 0;
      let ny = 0;
      if (j < ln.pts.length - 1) {
        const b = gridToScreen(ln.pts[j + 1].gx, ln.pts[j + 1].gy);
        const ang = Math.atan2(b.y - a.y, b.x - a.x);
        nx = -Math.sin(ang);
        ny = Math.cos(ang);
      } else if (j > 0) {
        const p0 = gridToScreen(ln.pts[j - 1].gx, ln.pts[j - 1].gy);
        const ang = Math.atan2(a.y - p0.y, a.x - p0.x);
        nx = -Math.sin(ang);
        ny = Math.cos(ang);
      }
      vertex(a.x + nx * ln.offset * PARALLEL_OFFSET_PX, a.y + ny * ln.offset * PARALLEL_OFFSET_PX);
    }
    endShape();
  }

  // Interchange pulse rings
  for (let i = 0; i < pulses.length; i++) {
    const pu = pulses[i];
    const norm = pu.age / PULSE_DURATION;
    const rad = cellSize * (0.45 + norm * 1.15);
    const c = color(pu.col);
    c.setAlpha((1 - norm) * 165);
    noFill();
    stroke(c);
    strokeWeight(2.5);
    ellipse(pu.x, pu.y, rad, rad);
  }

  // Station ticks (single-line)
  for (let i = 0; i < linesData.length; i++) {
    const ln = linesData[i];
    const lineCol = pal[ln.palIdx];
    for (let j = 0; j < ln.pts.length; j++) {
      const pt = ln.pts[j];
      const isIC = interchanges.some(ic => ic.gx === pt.gx && ic.gy === pt.gy);
      if (isIC) continue;
      const sample = samplePolyline(ln, ln.stationDist[j]);
      push();
      translate(sample.x, sample.y);
      rotate(sample.ang);
      stroke(lineCol);
      strokeWeight(Math.max(2.2, lw * 0.48));
      strokeCap(SQUARE);
      line(0, -lw * 0.42, 0, -lw * 1.05);
      pop();
    }
  }

  // Interchange capsules
  const ringCol = theme.isDark ? color(245) : color(20);
  const fillCol = theme.isDark ? color(24) : color(255);
  for (let i = 0; i < interchanges.length; i++) {
    const ic = interchanges[i];
    const sp = gridToScreen(ic.gx, ic.gy);
    const d = lw * 2.05;
    fill(fillCol);
    stroke(ringCol);
    strokeWeight(Math.max(2.2, lw * 0.36));
    if (ic.count >= 3) {
      rectMode(CENTER);
      rect(sp.x, sp.y, d * 1.25, d * 0.92, d * 0.46);
    } else {
      ellipse(sp.x, sp.y, d, d);
    }
  }

  // Update & draw articulated multi-car trains
  updateTrains();
  const carGap = 0.017;
  const carLen = Math.max(8, cellSize * 0.33);
  const carWid = Math.max(5, lw * 0.72);
  rectMode(CENTER);
  for (let i = 0; i < trains.length; i++) {
    const tr = trains[i];
    const ln = linesData[tr.lineIdx];
    const lineCol = color(pal[ln.palIdx]);

    for (let cIdx = TRAIN_CARS - 1; cIdx >= 0; cIdx--) {
      let sampleU = tr.t - tr.dir * cIdx * carGap;
      if (ln.closed) {
        sampleU = (sampleU % 1 + 1) % 1;
      } else {
        sampleU = constrain(sampleU, 0, 1);
      }
      const sp = samplePolyline(ln, sampleU);
      const tailFade = map(cIdx, 0, TRAIN_CARS - 1, 255, 130);
      push();
      translate(sp.x, sp.y);
      rotate(sp.ang + (tr.dir < 0 ? PI : 0));

      // Headlamp glow on leading car
      if (cIdx === 0) {
        noStroke();
        fill(255, 248, 200, HEADLAMP_ALPHA);
        ellipse(carLen * 0.62, 0, carWid * 1.3, carWid * 1.3);
      }

      // Car body
      stroke(theme.isDark ? 15 : 255, tailFade);
      strokeWeight(1.5);
      fill(red(lineCol), green(lineCol), blue(lineCol), tailFade);
      rect(0, 0, carLen, carWid, carWid * 0.35);

      // Highlight strip for crisp kinetic readability
      noStroke();
      fill(255, tailFade * 0.85);
      rect(0, 0, carLen * 0.55, carWid * 0.25, 2);
      pop();
    }
  }

  // Minimal frame border
  noFill();
  stroke(theme.isDark ? 255 : 0, 50);
  strokeWeight(1);
  rectMode(CORNER);
  rect(PADDING * 0.5, PADDING * 0.5, canvasW - PADDING, canvasH - PADDING);

  if (SAVE_FRAMES) {
    saveCanvas("frames/1-1-" + nf(frameCount, 4), "png");
    if (frameCount >= MAX_FRAMES) {
      noLoop();
    }
  }
}
