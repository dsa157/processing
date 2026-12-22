/*
 * 1-9. Sun-Bleached City Sundial
 * Genuary 2027 - Day 6: Let Nature Finish It
 * Centered medieval astronomical volvelle with a 00:00 index meridian;
 * as each city's radial line passes 0° (top meridian), a center popup displays its data.
 * Version: 2026.12.22.11.26.28
 */

const SEED = 20270609;          // default: 20270609
const MAX_WIDTH = 800;          // default: 800
const MAX_HEIGHT = 800;         // default: 800
const PADDING = 40;             // default: 40
const INVERT_BG = false;        // default: false
const MAX_FRAMES = 900;         // default: 900
const SAVE_FRAMES = false;      // default: false
const ANIMATION_SPEED = 30;     // default: 30
const SHOW_GRID = false;        // default: false
let PALETTE_INDEX = 0;          // default: 0

const DATA_URL = "cities.json"; // default: "cities.json"
const USE_EMBEDDED_DATA = false; // default: false (true = skip fetch & use FALLBACK_CITIES directly)
const ROTATION_SPEED = 0.0022;  // default: 0.0022 (radians per frame)
const POPUP_RADIUS = 58;        // default: 58 (center circle popup radius)
const POPUP_ICON_OPACITY = 0.5; // default: 0.5 (50% opacity for center condition icon)
const POPUP_ICON_SCALE = 1.55;  // default: 1.55 (multiplier of POPUP_RADIUS for icon size)
const USE_24_HOUR = true;       // default: true (false = 12-hour AM/PM format)
const TRIGGER_WINDOW = 0.045;   // default: 0.045 (radians around 00:00 meridian)
const SORT_MODE_DEFAULT = 0;    // default: 0 (0=time of day, 1=temperature, 2=alphabetical)
const RAY_JITTER = 0.032;       // default: 0.032 (radians random angular spacing jitter for sorted modes)

// Palette names:
// 0: Illuminated Vellum (Adobe Kuler-inspired)
// 1: Brass Astrolabe (Adobe Kuler-inspired)
// 2: Nocturnal Chart (Adobe Kuler-inspired)
// 3: Verdigris Folio (Adobe Kuler-inspired)
// 4: Ochre Almanac (Adobe Kuler-inspired)
// 5: Archival Grayscale
// 6: Pure Black & White
const PALETTES = [
  ["#F3EAD8", "#2B3A67", "#C89B3C", "#9E3B33", "#4E5D6C"],
  ["#1A1E24", "#D9B44A", "#759FBC", "#C85A32", "#E6DFCE"],
  ["#121A26", "#E5D5B5", "#4D7EA8", "#B5654D", "#2E4057"],
  ["#EDEAE0", "#2C5E4F", "#B58D3D", "#4A6B82", "#1F2B28"],
  ["#F5ECDC", "#6E472B", "#C88A3B", "#3C5A72", "#2D2218"],
  ["#EEEEEE", "#2B2B2B", "#666666", "#999999", "#CCCCCC"],
  ["#FFFFFF", "#000000", "#000000", "#000000", "#000000"]
];

// Capture script base URL synchronously during initial load so relative DATA_URL
// resolves against this script's folder even when embedded from another page/route.
const SCRIPT_BASE_URL = (function () {
  if (typeof document !== "undefined" && document.currentScript && document.currentScript.src) {
    return document.currentScript.src.replace(/[#?].*$/, "").replace(/[^/]+$/, "");
  }
  return "";
})();

const RESOLVED_DATA_URL = (function () {
  if (/^(https?:)?\/\//i.test(DATA_URL) || DATA_URL.startsWith("/") || DATA_URL.startsWith("data:")) {
    return DATA_URL;
  }
  return SCRIPT_BASE_URL ? (SCRIPT_BASE_URL + DATA_URL) : DATA_URL;
})();

let dataLoaded = false;
let loadError = null;
let attemptedUrls = [];
let cities = [];
let orderedCities = [];
let angleOffsets = [];
let sortMode = SORT_MODE_DEFAULT;
let activeCity = null;
let canvasW, canvasH;

const SORT_LABELS = [
  "SORT: TIME OF DAY",
  "SORT: TEMPERATURE",
  "SORT: ALPHABETICAL"
];

async function setup() {
  canvasW = min(windowWidth, MAX_WIDTH);
  canvasH = min(windowHeight, MAX_HEIGHT);
  createCanvas(canvasW, canvasH);
  frameRate(ANIMATION_SPEED);
  pixelDensity(1);
  randomSeed(SEED);

  if (USE_EMBEDDED_DATA && typeof FALLBACK_CITIES !== "undefined" && FALLBACK_CITIES.length > 0) {
    cities = FALLBACK_CITIES.slice();
    applySortMode();
    loadError = null;
    dataLoaded = true;
    return;
  }

  const candidates = [RESOLVED_DATA_URL];
  if (RESOLVED_DATA_URL !== DATA_URL) {
    candidates.push(DATA_URL);
  }
  attemptedUrls = candidates.slice();

  let lastErr = null;
  for (let i = 0; i < candidates.length; i++) {
    try {
      const res = await fetch(candidates[i], { cache: "no-store" });
      if (!res.ok) {
        throw new Error("HTTP " + res.status + " " + res.statusText);
      }
      const payload = await res.json();
      if (payload && typeof payload === "object") {
        cities = Array.isArray(payload) ? payload : Object.values(payload);
      } else {
        cities = [];
      }
      if (cities.length === 0) {
        throw new Error("No city records found in loaded data.");
      }
      lastErr = null;
      applySortMode();
      break;
    } catch (err) {
      lastErr = err && err.message ? err.message : "Failed to fetch JSON (404, CORS, or invalid JSON)";
    }
  }

  // Fallback to embedded dataset (e.g. OpenProcessing free accounts without file uploads)
  if (lastErr && typeof FALLBACK_CITIES !== "undefined" && FALLBACK_CITIES.length > 0) {
    cities = FALLBACK_CITIES.slice();
    applySortMode();
    loadError = null;
  } else {
    loadError = lastErr;
  }
  dataLoaded = true;
}

function applySortMode() {
  randomSeed(SEED);
  if (sortMode === 1) {
    // Sorted by temperature (coldest to warmest)
    orderedCities = cities.slice().sort((a, b) => a.temp - b.temp || a.name.localeCompare(b.name));
  } else if (sortMode === 2) {
    // Sorted alphabetically by city name
    orderedCities = cities.slice().sort((a, b) => a.name.localeCompare(b.name));
  } else {
    // Default view: original hour-based order
    orderedCities = cities.slice();
  }
  angleOffsets = orderedCities.map((_, idx) => random(-RAY_JITTER, RAY_JITTER) + ((idx % 3) - 1) * 0.008);
}

function getColors() {
  const p = PALETTES[PALETTE_INDEX];
  return {
    bg: INVERT_BG ? p[1] : p[0],
    primary: INVERT_BG ? p[0] : p[1],
    gold: p[2],
    crimson: p[3],
    slate: p[4]
  };
}

function formatClockHour(hr) {
  if (USE_24_HOUR) {
    return nf(hr, 2) + ":00";
  }
  const suffix = hr >= 12 ? "PM" : "AM";
  const h12 = (hr % 12 === 0) ? 12 : (hr % 12);
  return h12 + ":00 " + suffix;
}

function draw() {
  const cols = getColors();
  background(cols.bg);

  if (!dataLoaded) {
    noStroke();
    fill(cols.primary);
    textFont("monospace");
    textSize(11);
    textAlign(CENTER, CENTER);
    text("Loading " + DATA_URL + "...", canvasW * 0.5, canvasH * 0.5);
    return;
  }

  if (loadError) {
    const cxErr = canvasW * 0.5;
    const cyErr = canvasH * 0.5;
    const boxX = PADDING;
    const boxW = canvasW - PADDING * 2;
    const boxH = 160;
    const innerX = boxX + 14;
    const innerW = boxW - 28;

    noFill();
    stroke(cols.crimson);
    strokeWeight(1.5);
    rect(boxX, cyErr - boxH * 0.5, boxW, boxH);

    noStroke();
    textFont("monospace");
    textAlign(CENTER, CENTER);
    fill(cols.crimson);
    textSize(13);
    text("DATA LOAD ERROR", cxErr, cyErr - 52);

    // Note: p5.js text(str, x, y, w, h) treats x as the LEFT edge of the box.
    fill(cols.primary);
    textSize(9.5);
    text("URL: " + attemptedUrls.join("  →  "), innerX, cyErr - 32, innerW, 34);
    text("REASON: " + loadError, innerX, cyErr + 6, innerW, 28);
    text("On OpenProcessing, upload cities.json in Files & use DATA_URL = \"cities.json\".", innerX, cyErr + 38, innerW, 32);
    return;
  }

  // Centered dial on canvas
  const cx = canvasW * 0.5;
  const cy = canvasH * 0.5;
  const maxR = min(canvasW, canvasH) * 0.37;
  const rot = frameCount * ROTATION_SPEED;
  const meridianAngle = -HALF_PI; // 0° / 00:00 top meridian

  // Concentric calibration rings
  noFill();
  const ringCol = color(cols.slate);
  ringCol.setAlpha(65);
  stroke(ringCol);
  strokeWeight(0.6);
  for (let r = 1; r <= 5; r++) {
    ellipse(cx, cy, maxR * 0.38 * r, maxR * 0.38 * r);
  }

  // Meridian hairlines
  for (let h = 0; h < 24; h += 3) {
    const a = map(h, 0, 24, meridianAngle, TWO_PI + meridianAngle);
    const isZero = (h === 0);
    if (isZero) {
      stroke(cols.crimson);
      strokeWeight(1.5);
    } else {
      stroke(ringCol);
      strokeWeight(0.6);
    }
    line(cx, cy, cx + cos(a) * (isZero ? maxR + 18 : maxR), cy + sin(a) * (isZero ? maxR + 18 : maxR));
  }

  // 0,0 meridian marker label at top
  noStroke();
  fill(cols.crimson);
  textFont("monospace");
  textSize(7.5);
  textAlign(CENTER, BOTTOM);
  text("0° / 00:00", cx, cy - maxR - 22);

  // Detect city radial line closest to passing the 0,0 meridian
  let closestDist = TRIGGER_WINDOW;
  let crossingCity = null;

  // 100 radial wedges ordered by current sortMode
  for (let i = 0; i < orderedCities.length; i++) {
    const city = orderedCities[i];
    let baseAngle;
    if (sortMode === 0) {
      baseAngle = map(city.hour + (i % 5) * 0.18, 0, 24, meridianAngle, TWO_PI + meridianAngle);
    } else {
      const angleStep = TWO_PI / max(1, orderedCities.length);
      baseAngle = meridianAngle + i * angleStep + angleOffsets[i];
    }
    const rawAngle = baseAngle + rot;
    const normDiff = abs(atan2(sin(rawAngle - meridianAngle), cos(rawAngle - meridianAngle)));
    const isCrossing = normDiff < closestDist;
    if (isCrossing) {
      closestDist = normDiff;
      crossingCity = city;
    }

    const len = map(constrain(city.temp, -28, 38), -28, 38, maxR * 0.28, maxR * 0.98);
    const cond = city.condition;

    let arcCol = color(cols.primary);
    if (cond === "sunny" || cond === "clear") arcCol = color(cols.gold);
    else if (cond === "rain" || cond === "heavy_rain" || cond === "storm") arcCol = color(cols.crimson);
    else if (cond === "snow") arcCol = color(cols.slate);

    // Sun bleaching softens ink near solar noon; highlight when passing 0,0
    const noonDist = abs(city.hour - 12);
    const alphaVal = (normDiff < TRIGGER_WINDOW) ? 245 : map(noonDist, 0, 12, 70, 165);
    arcCol.setAlpha(alphaVal);

    stroke(normDiff < TRIGGER_WINDOW ? cols.crimson : arcCol);
    strokeWeight(normDiff < TRIGGER_WINDOW ? 2.8 : (cond === "storm" ? 2.2 : 1.05));
    const ex = cx + cos(rawAngle) * len;
    const ey = cy + sin(rawAngle) * len;
    line(cx + cos(rawAngle) * POPUP_RADIUS, cy + sin(rawAngle) * POPUP_RADIUS, ex, ey);

    // Translucent glazed parchment arc
    noFill();
    arcCol.setAlpha(normDiff < TRIGGER_WINDOW ? 180 : 55);
    stroke(arcCol);
    strokeWeight(normDiff < TRIGGER_WINDOW ? 5.5 : 3.8);
    arc(cx, cy, len * 2, len * 2, rawAngle - 0.04, rawAngle + 0.04);

    // City label + weather glyph along outer terminus
    if (i % 2 === 0 || normDiff < TRIGGER_WINDOW) {
      push();
      translate(ex + cos(rawAngle) * 10, ey + sin(rawAngle) * 10);
      rotate(rawAngle + (cos(rawAngle) < 0 ? PI : 0));
      const leftSide = cos(rawAngle) < 0;
      drawWeatherGlyph(this, cond, leftSide ? -4 : 4, 0, 8.5, normDiff < TRIGGER_WINDOW ? cols.crimson : cols.primary, { hour: city.hour, filled: true, filledWeight: 2.2 });
      noStroke();
      fill(normDiff < TRIGGER_WINDOW ? cols.crimson : cols.primary);
      textFont("monospace");
      textSize(normDiff < TRIGGER_WINDOW ? 7 : 6.2);
      textAlign(leftSide ? RIGHT : LEFT, CENTER);
      text(city.abbr + " " + city.temp + "° " + (USE_24_HOUR ? nf(city.hour, 2) + "h" : ((city.hour % 12 === 0 ? 12 : city.hour % 12) + (city.hour >= 12 ? "p" : "a"))), leftSide ? -10 : 10, 0);
      pop();
    }
  }

  if (crossingCity) {
    activeCity = crossingCity;
  }

  // Center popup medallion showing data of the last city passing 0,0
  if (activeCity) {
    const isNight = activeCity.hour < 6 || activeCity.hour > 19;
    const p = PALETTES[PALETTE_INDEX];
    // Dark circle for night, light circle for day (compare luminance of bg vs primary)
    const lumBg = red(color(p[0])) * 0.299 + green(color(p[0])) * 0.587 + blue(color(p[0])) * 0.114;
    const lumPr = red(color(p[1])) * 0.299 + green(color(p[1])) * 0.587 + blue(color(p[1])) * 0.114;
    const lightCol = lumBg >= lumPr ? p[0] : p[1];
    const darkCol = lumBg >= lumPr ? p[1] : p[0];

    const circleBg = isNight ? darkCol : lightCol;
    const textFg = isNight ? lightCol : darkCol;

    fill(circleBg);
    stroke(cols.crimson);
    strokeWeight(1.8);
    ellipse(cx, cy, POPUP_RADIUS * 2, POPUP_RADIUS * 2);

    // Large centered condition icon at configured opacity behind text
    drawWeatherGlyph(this, activeCity.condition, cx, cy, POPUP_RADIUS * POPUP_ICON_SCALE, cols.crimson, {
      hour: activeCity.hour,
      weight: 2.2,
      filled: true,
      alpha: constrain(POPUP_ICON_OPACITY, 0, 1) * 255
    });

    // City name, temp, and time written atop the condition icon
    noStroke();
    textAlign(CENTER, CENTER);

    fill(textFg);
    textFont("sans-serif");
    textStyle(BOLD);
    textSize(12);
    text(activeCity.name, cx, cy - 16);

    textFont("monospace");
    textStyle(BOLD);
    textSize(16);
    fill(textFg);
    const tStr = (activeCity.temp >= 0 ? "+" : "") + activeCity.temp + "°C";
    text(tStr, cx, cy + 4);

    textStyle(NORMAL);
    textSize(10);
    fill(textFg);
    text(formatClockHour(activeCity.hour), cx, cy + 22);
  } else {
    // Brass pin center before first crossing
    fill(cols.gold);
    noStroke();
    ellipse(cx, cy, 12, 12);
    fill(cols.bg);
    ellipse(cx, cy, 5, 5);
  }

  noStroke();
  fill(cols.primary);
  textFont("monospace");
  textSize(9);
  textAlign(RIGHT, TOP);
  text(SORT_LABELS[sortMode] + " · CLICK TO CYCLE", canvasW - PADDING, 14);

  if (SAVE_FRAMES) {
    saveCanvas("frames/1-9-" + nf(frameCount, 4), "png");
    if (frameCount >= MAX_FRAMES) noLoop();
  }
}

function mousePressed() {
  sortMode = (sortMode + 1) % SORT_LABELS.length;
  applySortMode();
}

/*
 * Integrated Lucide-style vector weather icons
 * Uses cubic-bezier sampling via vertex() for full p5.js 1.x & 2.0 compatibility.
 */
function sampleBezier(g, x0, y0, x1, y1, x2, y2, x3, y3, segments) {
  const segs = segments || 10;
  for (let i = 1; i <= segs; i++) {
    const t = i / segs;
    const u = 1 - t;
    const x = u * u * u * x0 + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3;
    const y = u * u * u * y0 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3;
    g.vertex(x, y);
  }
}

function drawWeatherGlyph(g, cond, cx, cy, size, colHex, opts) {
  const options = opts || {};
  const straightOnly = Boolean(options.straightOnly);
  const filled = Boolean(options.filled);
  const localHour = typeof options.hour === "number" ? options.hour : 12;
  const isNight = localHour < 6 || localHour > 19;
  const s = size / 24;

  const c = g.color ? g.color(colHex) : color(colHex);
  if (typeof options.alpha === "number") {
    c.setAlpha(options.alpha);
  }

  g.push();
  g.translate(cx, cy);
  g.scale(s);
  if (filled) {
    g.fill(c);
  } else {
    g.noFill();
  }
  const baseWeight = filled
    ? (options.filledWeight || 2.4)
    : (options.weight ? options.weight / s : 2.1);
  g.stroke(c);
  g.strokeWeight(baseWeight);
  if (g.strokeCap) g.strokeCap(ROUND);
  if (g.strokeJoin) g.strokeJoin(ROUND);

  if (cond === "sunny" || (cond === "clear" && !isNight)) {
    // Lucide Sun
    if (filled) {
      g.noStroke();
      g.fill(c);
    }
    if (straightOnly) {
      g.rect(filled ? -5.5 : -4.5, filled ? -5.5 : -4.5, filled ? 11 : 9, filled ? 11 : 9);
    } else {
      g.ellipse(0, 0, filled ? 11 : 9.5, filled ? 11 : 9.5);
    }
    if (filled) {
      g.noFill();
      g.stroke(c);
      g.strokeWeight(baseWeight);
    }
    const rays = 8;
    for (let i = 0; i < rays; i++) {
      const a = (TWO_PI / rays) * i;
      g.line(cos(a) * 7.6, sin(a) * 7.6, cos(a) * 10.8, sin(a) * 10.8);
    }
  } else if (cond === "clear" && isNight) {
    // Lucide Moon
    if (filled) {
      g.noStroke();
      g.fill(c);
    }
    if (straightOnly) {
      g.beginShape();
      g.vertex(2, -9);
      g.vertex(-6, -3);
      g.vertex(-6, 5);
      g.vertex(2, 9);
      g.vertex(8, 6);
      g.vertex(1, 3);
      g.vertex(1, -4);
      g.vertex(6, -7);
      g.endShape(CLOSE);
    } else {
      g.beginShape();
      g.vertex(2, -9.5);
      sampleBezier(g, 2, -9.5, -7, -9, -10, 0, -6, 6.5, 10);
      sampleBezier(g, -6, 6.5, -2, 11.5, 7, 10.5, 9.5, 4, 10);
      sampleBezier(g, 9.5, 4, 4, 6.5, -2.5, 3, -2, -3, 10);
      sampleBezier(g, -2, -3, -1.8, -6, 0, -8.2, 2, -9.5, 10);
      g.endShape(CLOSE);
    }
  } else if (cond === "snow") {
    // Lucide Snowflake (thicker bars when filled)
    g.strokeWeight(filled ? max(baseWeight, 2.5) : baseWeight);
    for (let i = 0; i < 3; i++) {
      g.push();
      g.rotate((PI / 3) * i);
      g.line(0, -10, 0, 10);
      g.line(-2.8, -7.2, 0, -4.6);
      g.line(2.8, -7.2, 0, -4.6);
      g.line(-2.8, 7.2, 0, 4.6);
      g.line(2.8, 7.2, 0, 4.6);
      g.pop();
    }
  } else if (cond === "wind") {
    // Lucide Wind (bold rounded strokes when filled)
    g.noFill();
    g.strokeWeight(filled ? max(baseWeight, 2.6) : baseWeight);
    g.line(-10, -4.5, 4, -4.5);
    g.line(-10, 0.5, 8.5, 0.5);
    g.line(-10, 5.5, 2.5, 5.5);
    if (straightOnly) {
      g.line(4, -4.5, 6.5, -7);
      g.line(6.5, -7, 4, -9);
      g.line(8.5, 0.5, 10.5, -2);
      g.line(2.5, 5.5, 5, 8);
    } else {
      g.arc(4, -7, 5, 5, -PI * 0.7, HALF_PI);
      g.arc(8.5, -1.5, 4, 4, -PI * 0.4, HALF_PI);
      g.arc(2.5, 8, 5, 5, -HALF_PI, PI * 0.8);
    }
  } else {
    // Cloud base shared by cloudy, fog, rain, heavy_rain, storm
    if (filled) {
      g.noStroke();
      g.fill(c);
    }
    if (straightOnly) {
      g.beginShape();
      g.vertex(-8, 2);
      g.vertex(-10, 0);
      g.vertex(-8, -4);
      g.vertex(-4, -4);
      g.vertex(-2, -8);
      g.vertex(4, -8);
      g.vertex(6, -3);
      g.vertex(10, -1);
      g.vertex(8, 2);
      g.endShape(CLOSE);
    } else {
      g.beginShape();
      g.vertex(-7.5, 2.8);
      sampleBezier(g, -7.5, 2.8, -12.2, 2.8, -12.2, -4.8, -6.5, -4.8, 10);
      sampleBezier(g, -6.5, -4.8, -5.2, -10.2, 2.4, -11.2, 4.8, -5.8, 10);
      sampleBezier(g, 4.8, -5.8, 11.2, -6.4, 12.2, 2.8, 7.5, 2.8, 10);
      g.endShape(CLOSE);
    }
    if (filled) {
      g.noFill();
      g.stroke(c);
    }

    if (cond === "fog") {
      // Lucide CloudFog
      g.strokeWeight(filled ? max(baseWeight, 2.5) : baseWeight);
      g.line(-8, 6.2, 8, 6.2);
      g.line(-5, 10, 6, 10);
    } else if (cond === "rain") {
      // Lucide CloudRain
      g.strokeWeight(filled ? max(baseWeight, 2.5) : baseWeight);
      g.line(-5, 5.4, -6.5, 10.2);
      g.line(0, 5.4, -1.5, 10.2);
      g.line(5, 5.4, 3.5, 10.2);
    } else if (cond === "heavy_rain") {
      // Denser Lucide CloudRain
      g.strokeWeight(filled ? max(baseWeight, 2.4) : baseWeight);
      g.line(-6.5, 5, -8.5, 10.6);
      g.line(-2, 5, -4, 10.6);
      g.line(2.5, 5, 0.5, 10.6);
      g.line(7, 5, 5, 10.6);
    } else if (cond === "storm") {
      // Lucide CloudLightning (solid bolt when filled)
      if (filled) {
        g.fill(c);
        g.noStroke();
        g.beginShape();
        g.vertex(1.8, 3.0);
        g.vertex(-3.8, 7.6);
        g.vertex(-0.2, 7.6);
        g.vertex(-2.2, 12.0);
        g.vertex(3.6, 6.6);
        g.vertex(0.2, 6.6);
        g.endShape(CLOSE);
      } else {
        g.noFill();
        g.beginShape();
        g.vertex(1.5, 3.2);
        g.vertex(-3, 7.2);
        g.vertex(1, 7.2);
        g.vertex(-2, 11.5);
        g.endShape();
      }
    }
  }

  g.pop();
}


/*
 * Embedded 100-city fallback dataset (copied from cities.json)
 */
const FALLBACK_CITIES = [
  { "id": 1, "name": "Reykjavik", "abbr": "REK", "country": "IS", "lat": 64.15, "lon": -21.94, "temp": -4, "condition": "snow", "hour": 6, "wind": 28, "humidity": 84 },
  { "id": 2, "name": "Oslo", "abbr": "OSL", "country": "NO", "lat": 59.91, "lon": 10.75, "temp": -7, "condition": "snow", "hour": 8, "wind": 14, "humidity": 82 },
  { "id": 3, "name": "Stockholm", "abbr": "STO", "country": "SE", "lat": 59.33, "lon": 18.07, "temp": -3, "condition": "cloudy", "hour": 9, "wind": 18, "humidity": 78 },
  { "id": 4, "name": "Helsinki", "abbr": "HEL", "country": "FI", "lat": 60.17, "lon": 24.94, "temp": -9, "condition": "snow", "hour": 9, "wind": 22, "humidity": 88 },
  { "id": 5, "name": "Copenhagen", "abbr": "CPH", "country": "DK", "lat": 55.68, "lon": 12.57, "temp": 2, "condition": "rain", "hour": 8, "wind": 26, "humidity": 90 },
  { "id": 6, "name": "London", "abbr": "LON", "country": "GB", "lat": 51.51, "lon": -0.13, "temp": 7, "condition": "fog", "hour": 7, "wind": 12, "humidity": 93 },
  { "id": 7, "name": "Dublin", "abbr": "DUB", "country": "IE", "lat": 53.35, "lon": -6.26, "temp": 6, "condition": "rain", "hour": 7, "wind": 29, "humidity": 91 },
  { "id": 8, "name": "Edinburgh", "abbr": "EDI", "country": "GB", "lat": 55.95, "lon": -3.19, "temp": 3, "condition": "wind", "hour": 7, "wind": 38, "humidity": 81 },
  { "id": 9, "name": "Amsterdam", "abbr": "AMS", "country": "NL", "lat": 52.37, "lon": 4.90, "temp": 5, "condition": "heavy_rain", "hour": 8, "wind": 31, "humidity": 95 },
  { "id": 10, "name": "Brussels", "abbr": "BRU", "country": "BE", "lat": 50.85, "lon": 4.35, "temp": 6, "condition": "cloudy", "hour": 8, "wind": 15, "humidity": 84 },
  { "id": 11, "name": "Paris", "abbr": "PAR", "country": "FR", "lat": 48.86, "lon": 2.35, "temp": 8, "condition": "rain", "hour": 8, "wind": 16, "humidity": 86 },
  { "id": 12, "name": "Madrid", "abbr": "MAD", "country": "ES", "lat": 40.42, "lon": -3.70, "temp": 14, "condition": "sunny", "hour": 8, "wind": 9, "humidity": 42 },
  { "id": 13, "name": "Lisbon", "abbr": "LIS", "country": "PT", "lat": 38.72, "lon": -9.14, "temp": 16, "condition": "clear", "hour": 7, "wind": 19, "humidity": 61 },
  { "id": 14, "name": "Barcelona", "abbr": "BCN", "country": "ES", "lat": 41.39, "lon": 2.17, "temp": 17, "condition": "sunny", "hour": 8, "wind": 11, "humidity": 55 },
  { "id": 15, "name": "Rome", "abbr": "ROM", "country": "IT", "lat": 41.90, "lon": 12.50, "temp": 15, "condition": "sunny", "hour": 8, "wind": 8, "humidity": 58 },
  { "id": 16, "name": "Milan", "abbr": "MIL", "country": "IT", "lat": 45.46, "lon": 9.19, "temp": 5, "condition": "fog", "hour": 8, "wind": 5, "humidity": 94 },
  { "id": 17, "name": "Zurich", "abbr": "ZRH", "country": "CH", "lat": 47.37, "lon": 8.54, "temp": 0, "condition": "snow", "hour": 8, "wind": 10, "humidity": 86 },
  { "id": 18, "name": "Vienna", "abbr": "VIE", "country": "AT", "lat": 48.21, "lon": 16.37, "temp": 1, "condition": "cloudy", "hour": 8, "wind": 17, "humidity": 76 },
  { "id": 19, "name": "Prague", "abbr": "PRG", "country": "CZ", "lat": 50.08, "lon": 14.44, "temp": -1, "condition": "snow", "hour": 8, "wind": 14, "humidity": 83 },
  { "id": 20, "name": "Berlin", "abbr": "BER", "country": "DE", "lat": 52.52, "lon": 13.40, "temp": 2, "condition": "cloudy", "hour": 8, "wind": 20, "humidity": 80 },
  { "id": 21, "name": "Munich", "abbr": "MUC", "country": "DE", "lat": 48.14, "lon": 11.58, "temp": -2, "condition": "snow", "hour": 8, "wind": 11, "humidity": 87 },
  { "id": 22, "name": "Warsaw", "abbr": "WAW", "country": "PL", "lat": 52.23, "lon": 21.01, "temp": -4, "condition": "snow", "hour": 8, "wind": 16, "humidity": 82 },
  { "id": 23, "name": "Budapest", "abbr": "BUD", "country": "HU", "lat": 47.50, "lon": 19.04, "temp": 3, "condition": "fog", "hour": 8, "wind": 7, "humidity": 90 },
  { "id": 24, "name": "Athens", "abbr": "ATH", "country": "GR", "lat": 37.98, "lon": 23.73, "temp": 19, "condition": "sunny", "hour": 9, "wind": 14, "humidity": 48 },
  { "id": 25, "name": "Istanbul", "abbr": "IST", "country": "TR", "lat": 41.01, "lon": 28.98, "temp": 11, "condition": "wind", "hour": 10, "wind": 33, "humidity": 71 },
  { "id": 26, "name": "Moscow", "abbr": "MOW", "country": "RU", "lat": 55.76, "lon": 37.62, "temp": -14, "condition": "snow", "hour": 10, "wind": 19, "humidity": 85 },
  { "id": 27, "name": "Kyiv", "abbr": "IEV", "country": "UA", "lat": 50.45, "lon": 30.52, "temp": -6, "condition": "cloudy", "hour": 9, "wind": 15, "humidity": 79 },
  { "id": 28, "name": "Cairo", "abbr": "CAI", "country": "EG", "lat": 30.04, "lon": 31.24, "temp": 27, "condition": "sunny", "hour": 9, "wind": 13, "humidity": 29 },
  { "id": 29, "name": "Casablanca", "abbr": "CMN", "country": "MA", "lat": 33.57, "lon": -7.59, "temp": 20, "condition": "clear", "hour": 8, "wind": 18, "humidity": 63 },
  { "id": 30, "name": "Lagos", "abbr": "LOS", "country": "NG", "lat": 6.52, "lon": 3.38, "temp": 31, "condition": "storm", "hour": 8, "wind": 34, "humidity": 88 },
  { "id": 31, "name": "Accra", "abbr": "ACC", "country": "GH", "lat": 5.60, "lon": -0.19, "temp": 30, "condition": "cloudy", "hour": 7, "wind": 16, "humidity": 82 },
  { "id": 32, "name": "Nairobi", "abbr": "NBO", "country": "KE", "lat": -1.29, "lon": 36.82, "temp": 23, "condition": "rain", "hour": 10, "wind": 12, "humidity": 74 },
  { "id": 33, "name": "Addis Ababa", "abbr": "ADD", "country": "ET", "lat": 9.03, "lon": 38.74, "temp": 21, "condition": "sunny", "hour": 10, "wind": 10, "humidity": 46 },
  { "id": 34, "name": "Johannesburg", "abbr": "JNB", "country": "ZA", "lat": -26.20, "lon": 28.05, "temp": 26, "condition": "storm", "hour": 9, "wind": 29, "humidity": 67 },
  { "id": 35, "name": "Cape Town", "abbr": "CPT", "country": "ZA", "lat": -33.92, "lon": 18.42, "temp": 24, "condition": "wind", "hour": 9, "wind": 41, "humidity": 58 },
  { "id": 36, "name": "Dubai", "abbr": "DXB", "country": "AE", "lat": 25.20, "lon": 55.27, "temp": 34, "condition": "sunny", "hour": 11, "wind": 11, "humidity": 32 },
  { "id": 37, "name": "Riyadh", "abbr": "RUH", "country": "SA", "lat": 24.71, "lon": 46.68, "temp": 33, "condition": "sunny", "hour": 10, "wind": 16, "humidity": 18 },
  { "id": 38, "name": "Doha", "abbr": "DOH", "country": "QA", "lat": 25.29, "lon": 51.53, "temp": 32, "condition": "clear", "hour": 10, "wind": 14, "humidity": 39 },
  { "id": 39, "name": "Tehran", "abbr": "THR", "country": "IR", "lat": 35.69, "lon": 51.39, "temp": 12, "condition": "cloudy", "hour": 10, "wind": 9, "humidity": 44 },
  { "id": 40, "name": "Tel Aviv", "abbr": "TLV", "country": "IL", "lat": 32.09, "lon": 34.78, "temp": 22, "condition": "sunny", "hour": 9, "wind": 13, "humidity": 54 },
  { "id": 41, "name": "Mumbai", "abbr": "BOM", "country": "IN", "lat": 19.08, "lon": 72.88, "temp": 31, "condition": "heavy_rain", "hour": 12, "wind": 27, "humidity": 89 },
  { "id": 42, "name": "Delhi", "abbr": "DEL", "country": "IN", "lat": 28.61, "lon": 77.21, "temp": 24, "condition": "fog", "hour": 12, "wind": 6, "humidity": 84 },
  { "id": 43, "name": "Bengaluru", "abbr": "BLR", "country": "IN", "lat": 12.97, "lon": 77.59, "temp": 26, "condition": "rain", "hour": 12, "wind": 13, "humidity": 76 },
  { "id": 44, "name": "Kolkata", "abbr": "CCU", "country": "IN", "lat": 22.57, "lon": 88.36, "temp": 29, "condition": "storm", "hour": 12, "wind": 31, "humidity": 86 },
  { "id": 45, "name": "Karachi", "abbr": "KHI", "country": "PK", "lat": 24.86, "lon": 67.00, "temp": 33, "condition": "sunny", "hour": 12, "wind": 19, "humidity": 47 },
  { "id": 46, "name": "Dhaka", "abbr": "DAC", "country": "BD", "lat": 23.81, "lon": 90.41, "temp": 30, "condition": "heavy_rain", "hour": 13, "wind": 24, "humidity": 91 },
  { "id": 47, "name": "Colombo", "abbr": "CMB", "country": "LK", "lat": 6.93, "lon": 79.86, "temp": 29, "condition": "rain", "hour": 12, "wind": 17, "humidity": 85 },
  { "id": 48, "name": "Bangkok", "abbr": "BKK", "country": "TH", "lat": 13.76, "lon": 100.50, "temp": 33, "condition": "storm", "hour": 14, "wind": 22, "humidity": 79 },
  { "id": 49, "name": "Singapore", "abbr": "SIN", "country": "SG", "lat": 1.35, "lon": 103.82, "temp": 30, "condition": "heavy_rain", "hour": 15, "wind": 19, "humidity": 90 },
  { "id": 50, "name": "Kuala Lumpur", "abbr": "KUL", "country": "MY", "lat": 3.14, "lon": 101.69, "temp": 31, "condition": "storm", "hour": 15, "wind": 21, "humidity": 87 },
  { "id": 51, "name": "Jakarta", "abbr": "JKT", "country": "ID", "lat": -6.21, "lon": 106.85, "temp": 32, "condition": "rain", "hour": 14, "wind": 14, "humidity": 84 },
  { "id": 52, "name": "Manila", "abbr": "MNL", "country": "PH", "lat": 14.60, "lon": 120.98, "temp": 30, "condition": "storm", "hour": 15, "wind": 44, "humidity": 88 },
  { "id": 53, "name": "Ho Chi Minh", "abbr": "SGN", "country": "VN", "lat": 10.82, "lon": 106.63, "temp": 34, "condition": "sunny", "hour": 14, "wind": 12, "humidity": 66 },
  { "id": 54, "name": "Hanoi", "abbr": "HAN", "country": "VN", "lat": 21.03, "lon": 105.83, "temp": 22, "condition": "fog", "hour": 14, "wind": 8, "humidity": 87 },
  { "id": 55, "name": "Hong Kong", "abbr": "HKG", "country": "HK", "lat": 22.32, "lon": 114.17, "temp": 23, "condition": "rain", "hour": 15, "wind": 26, "humidity": 86 },
  { "id": 56, "name": "Taipei", "abbr": "TPE", "country": "TW", "lat": 25.03, "lon": 121.57, "temp": 20, "condition": "rain", "hour": 15, "wind": 21, "humidity": 88 },
  { "id": 57, "name": "Shanghai", "abbr": "SHA", "country": "CN", "lat": 31.23, "lon": 121.47, "temp": 14, "condition": "cloudy", "hour": 15, "wind": 18, "humidity": 72 },
  { "id": 58, "name": "Beijing", "abbr": "BJS", "country": "CN", "lat": 39.90, "lon": 116.41, "temp": -2, "condition": "wind", "hour": 15, "wind": 35, "humidity": 26 },
  { "id": 59, "name": "Shenzhen", "abbr": "SZX", "country": "CN", "lat": 22.54, "lon": 114.06, "temp": 25, "condition": "clear", "hour": 15, "wind": 14, "humidity": 68 },
  { "id": 60, "name": "Chengdu", "abbr": "CTU", "country": "CN", "lat": 30.57, "lon": 104.07, "temp": 13, "condition": "fog", "hour": 15, "wind": 4, "humidity": 91 },
  { "id": 61, "name": "Seoul", "abbr": "SEL", "country": "KR", "lat": 37.57, "lon": 126.98, "temp": -1, "condition": "clear", "hour": 16, "wind": 17, "humidity": 49 },
  { "id": 62, "name": "Busan", "abbr": "PUS", "country": "KR", "lat": 35.18, "lon": 129.08, "temp": 5, "condition": "wind", "hour": 16, "wind": 28, "humidity": 54 },
  { "id": 63, "name": "Tokyo", "abbr": "TYO", "country": "JP", "lat": 35.68, "lon": 139.65, "temp": 10, "condition": "clear", "hour": 16, "wind": 13, "humidity": 52 },
  { "id": 64, "name": "Osaka", "abbr": "OSA", "country": "JP", "lat": 34.69, "lon": 135.50, "temp": 11, "condition": "rain", "hour": 16, "wind": 15, "humidity": 78 },
  { "id": 65, "name": "Sapporo", "abbr": "CTS", "country": "JP", "lat": 43.06, "lon": 141.35, "temp": -11, "condition": "snow", "hour": 16, "wind": 25, "humidity": 89 },
  { "id": 66, "name": "Ulaanbaatar", "abbr": "ULN", "country": "MN", "lat": 47.89, "lon": 106.91, "temp": -22, "condition": "clear", "hour": 15, "wind": 12, "humidity": 58 },
  { "id": 67, "name": "Yakutsk", "abbr": "YKS", "country": "RU", "lat": 62.03, "lon": 129.68, "temp": -28, "condition": "snow", "hour": 16, "wind": 8, "humidity": 77 },
  { "id": 68, "name": "Sydney", "abbr": "SYD", "country": "AU", "lat": -33.87, "lon": 151.21, "temp": 26, "condition": "sunny", "hour": 18, "wind": 19, "humidity": 56 },
  { "id": 69, "name": "Melbourne", "abbr": "MEL", "country": "AU", "lat": -37.81, "lon": 144.96, "temp": 21, "condition": "wind", "hour": 18, "wind": 32, "humidity": 61 },
  { "id": 70, "name": "Brisbane", "abbr": "BNE", "country": "AU", "lat": -27.47, "lon": 153.03, "temp": 29, "condition": "storm", "hour": 17, "wind": 27, "humidity": 79 },
  { "id": 71, "name": "Perth", "abbr": "PER", "country": "AU", "lat": -31.95, "lon": 115.86, "temp": 31, "condition": "sunny", "hour": 15, "wind": 21, "humidity": 34 },
  { "id": 72, "name": "Auckland", "abbr": "AKL", "country": "NZ", "lat": -36.85, "lon": 174.76, "temp": 19, "condition": "rain", "hour": 20, "wind": 25, "humidity": 84 },
  { "id": 73, "name": "Wellington", "abbr": "WLG", "country": "NZ", "lat": -41.29, "lon": 174.78, "temp": 15, "condition": "wind", "hour": 20, "wind": 48, "humidity": 76 },
  { "id": 74, "name": "Honolulu", "abbr": "HNL", "country": "US", "lat": 21.31, "lon": -157.86, "temp": 27, "condition": "clear", "hour": 21, "wind": 17, "humidity": 69 },
  { "id": 75, "name": "Anchorage", "abbr": "ANC", "country": "US", "lat": 61.22, "lon": -149.90, "temp": -15, "condition": "snow", "hour": 22, "wind": 11, "humidity": 82 },
  { "id": 76, "name": "Vancouver", "abbr": "YVR", "country": "CA", "lat": 49.28, "lon": -123.12, "temp": 5, "condition": "heavy_rain", "hour": 23, "wind": 23, "humidity": 94 },
  { "id": 77, "name": "Seattle", "abbr": "SEA", "country": "US", "lat": 47.61, "lon": -122.33, "temp": 6, "condition": "rain", "hour": 23, "wind": 18, "humidity": 92 },
  { "id": 78, "name": "San Francisco", "abbr": "SFO", "country": "US", "lat": 37.77, "lon": -122.42, "temp": 13, "condition": "fog", "hour": 23, "wind": 16, "humidity": 89 },
  { "id": 79, "name": "Los Angeles", "abbr": "LAX", "country": "US", "lat": 34.05, "lon": -118.24, "temp": 19, "condition": "clear", "hour": 23, "wind": 7, "humidity": 48 },
  { "id": 80, "name": "Phoenix", "abbr": "PHX", "country": "US", "lat": 33.45, "lon": -112.07, "temp": 21, "condition": "clear", "hour": 0, "wind": 6, "humidity": 22 },
  { "id": 81, "name": "Denver", "abbr": "DEN", "country": "US", "lat": 39.74, "lon": -104.99, "temp": -3, "condition": "snow", "hour": 0, "wind": 22, "humidity": 71 },
  { "id": 82, "name": "Dallas", "abbr": "DAL", "country": "US", "lat": 32.78, "lon": -96.80, "temp": 12, "condition": "wind", "hour": 1, "wind": 31, "humidity": 52 },
  { "id": 83, "name": "Houston", "abbr": "HOU", "country": "US", "lat": 29.76, "lon": -95.37, "temp": 18, "condition": "storm", "hour": 1, "wind": 28, "humidity": 88 },
  { "id": 84, "name": "Chicago", "abbr": "CHI", "country": "US", "lat": 41.88, "lon": -87.63, "temp": -5, "condition": "wind", "hour": 1, "wind": 39, "humidity": 69 },
  { "id": 85, "name": "Minneapolis", "abbr": "MSP", "country": "US", "lat": 44.98, "lon": -93.27, "temp": -13, "condition": "snow", "hour": 1, "wind": 21, "humidity": 80 },
  { "id": 86, "name": "Toronto", "abbr": "YYZ", "country": "CA", "lat": 43.65, "lon": -79.38, "temp": -4, "condition": "snow", "hour": 2, "wind": 19, "humidity": 83 },
  { "id": 87, "name": "Montreal", "abbr": "YUL", "country": "CA", "lat": 45.50, "lon": -73.57, "temp": -10, "condition": "snow", "hour": 2, "wind": 24, "humidity": 84 },
  { "id": 88, "name": "New York", "abbr": "NYC", "country": "US", "lat": 40.71, "lon": -74.01, "temp": 3, "condition": "cloudy", "hour": 2, "wind": 15, "humidity": 67 },
  { "id": 89, "name": "Boston", "abbr": "BOS", "country": "US", "lat": 42.36, "lon": -71.06, "temp": 0, "condition": "snow", "hour": 2, "wind": 26, "humidity": 78 },
  { "id": 90, "name": "Miami", "abbr": "MIA", "country": "US", "lat": 25.76, "lon": -80.19, "temp": 24, "condition": "clear", "hour": 2, "wind": 14, "humidity": 72 },
  { "id": 91, "name": "Mexico City", "abbr": "MEX", "country": "MX", "lat": 19.43, "lon": -99.13, "temp": 14, "condition": "clear", "hour": 1, "wind": 8, "humidity": 46 },
  { "id": 92, "name": "Havana", "abbr": "HAV", "country": "CU", "lat": 23.11, "lon": -82.37, "temp": 23, "condition": "cloudy", "hour": 2, "wind": 16, "humidity": 77 },
  { "id": 93, "name": "Bogota", "abbr": "BOG", "country": "CO", "lat": 4.71, "lon": -74.07, "temp": 11, "condition": "rain", "hour": 2, "wind": 10, "humidity": 88 },
  { "id": 94, "name": "Lima", "abbr": "LIM", "country": "PE", "lat": -12.05, "lon": -77.04, "temp": 19, "condition": "fog", "hour": 2, "wind": 11, "humidity": 85 },
  { "id": 95, "name": "Quito", "abbr": "UIO", "country": "EC", "lat": -0.18, "lon": -78.47, "temp": 10, "condition": "cloudy", "hour": 2, "wind": 9, "humidity": 81 },
  { "id": 96, "name": "Santiago", "abbr": "SCL", "country": "CL", "lat": -33.45, "lon": -70.67, "temp": 22, "condition": "clear", "hour": 4, "wind": 10, "humidity": 38 },
  { "id": 97, "name": "Buenos Aires", "abbr": "BUE", "country": "AR", "lat": -34.60, "lon": -58.38, "temp": 23, "condition": "clear", "hour": 4, "wind": 14, "humidity": 61 },
  { "id": 98, "name": "Sao Paulo", "abbr": "SAO", "country": "BR", "lat": -23.55, "lon": -46.63, "temp": 21, "condition": "rain", "hour": 4, "wind": 12, "humidity": 86 },
  { "id": 99, "name": "Rio de Janeiro", "abbr": "RIO", "country": "BR", "lat": -22.91, "lon": -43.17, "temp": 26, "condition": "cloudy", "hour": 4, "wind": 15, "humidity": 79 },
  { "id": 100, "name": "Ushuaia", "abbr": "USH", "country": "AR", "lat": -54.80, "lon": -68.30, "temp": 4, "condition": "wind", "hour": 4, "wind": 46, "humidity": 75 }
];
