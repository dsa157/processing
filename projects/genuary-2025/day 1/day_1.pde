/**
 * Genuary 2025 — Day 1: Vertical or Horizontal Lines Only (Idea 2-25)
 * Magnetic-Tape / Barcode Data-Erosion Study
 *
 * Renders dense vertical bars of varying widths and values, then applies
 * horizontal "dropout" bands where bars are erased or shifted horizontally
 * by a noise-driven offset, contrasting rigid vertical rhythm with
 * horizontal disruption.
 *
 * Version: 2026.11.15.11.08.35
 */

// ============================================================================
// PARAMETERS (original suggested defaults in comments)
// ============================================================================

final int SEED = 20250101;             // default: 20250101

// Canvas & Layout
final boolean USE_MOBILE_SIZE = false; // default: false (false = 800x800, true = 480x800)
final int DESKTOP_WIDTH = 800;         // default: 800
final int DESKTOP_HEIGHT = 800;        // default: 800
final int MOBILE_WIDTH = 480;          // default: 480
final int MOBILE_HEIGHT = 800;         // default: 800
final int PADDING = 40;                // default: 40
final boolean INVERT_BG = false;       // default: false

// Animation & Export
final int MAX_FRAMES = 900;            // default: 900
final boolean SAVE_FRAMES = false;     // default: false
final int ANIMATION_SPEED = 30;        // default: 30 (frames per cycle/step)

// Color Palettes
// 0: Magnetic Oxide (Kuler)
// 1: VHS Static (Kuler)
// 2: Brutalist Concrete (Kuler)
// 3: Phosphor Terminal (Kuler)
// 4: Archival Blueprint (Kuler)
// 5: Grayscale
// 6: Pure Black & White
final int PALETTE_INDEX = 0;           // default: 0
final int BG_COLOR_INDEX = 0;          // default: 0 (index within active palette)

final int[][] PALETTES = {
  { #141218, #D9D2C5, #A63A2B, #D9822B, #4A6B7C }, // 0: Magnetic Oxide
  { #0F1016, #EAECEF, #FF2A6D, #05D9E8, #7A7F9A }, // 1: VHS Static
  { #1C1C1B, #E8E6E1, #B8B4AC, #7A7872, #D45D3E }, // 2: Brutalist Concrete
  { #08120C, #C8FACC, #48D66C, #1F7A38, #8CE8A2 }, // 3: Phosphor Terminal
  { #0D1B2A, #E0E1DD, #778DA9, #415A77, #F4A261 }, // 4: Archival Blueprint
  { #111111, #EEEEEE, #BBBBBB, #888888, #444444 }, // 5: Grayscale
  { #000000, #FFFFFF, #FFFFFF, #FFFFFF, #000000 }  // 6: Pure Black & White
};

// Barcode / Vertical Rhythm Parameters
final int BAR_COUNT = 160;             // default: 160
final float MIN_BAR_WEIGHT = 1.0;      // default: 1.0
final float MAX_BAR_WEIGHT = 6.0;      // default: 6.0
final float BAR_GAP_PROB = 0.22;       // default: 0.22
final int BAR_ALPHA = 230;             // default: 230

// Horizontal Dropout / Erosion Parameters
final int DROPOUT_BAND_COUNT = 18;     // default: 18
final float MIN_BAND_HEIGHT = 4.0;     // default: 4.0
final float MAX_BAND_HEIGHT = 28.0;    // default: 28.0
final float MAX_SHIFT_X = 48.0;        // default: 48.0
final float DROPOUT_ERASE_PROB = 0.35; // default: 0.35
final float NOISE_SCALE = 0.015;       // default: 0.015
final float TIME_DRIFT_SPEED = 0.012;  // default: 0.012
final float SCANLINE_ACCENT_PROB = 0.45; // default: 0.45

// ============================================================================
// INTERNAL STATE
// ============================================================================

float[] barX;
float[] barWeight;
int[] barColorIdx;
boolean[] barVisible;

float[] bandY;
float[] bandH;
boolean[] bandErased;
float[] bandSeedOffset;

int bgCol;
float sketchLeft, sketchTop, sketchW, sketchH;

void settings() {
  int w = USE_MOBILE_SIZE ? MOBILE_WIDTH : DESKTOP_WIDTH;
  int h = USE_MOBILE_SIZE ? MOBILE_HEIGHT : DESKTOP_HEIGHT;
  size(w, h);
}

void setup() {
  frameRate(ANIMATION_SPEED);
  strokeCap(SQUARE);
  randomSeed(SEED);
  noiseSeed(SEED);

  sketchLeft = PADDING;
  sketchTop = PADDING;
  sketchW = width - PADDING * 2;
  sketchH = height - PADDING * 2;

  int[] activePalette = PALETTES[PALETTE_INDEX];
  int rawBg = activePalette[BG_COLOR_INDEX % activePalette.length];
  bgCol = INVERT_BG ? color(255 - red(rawBg), 255 - green(rawBg), 255 - blue(rawBg)) : rawBg;

  initBars(activePalette);
  initDropoutBands();
}

void initBars(int[] palette) {
  barX = new float[BAR_COUNT];
  barWeight = new float[BAR_COUNT];
  barColorIdx = new int[BAR_COUNT];
  barVisible = new boolean[BAR_COUNT];

  float stepX = sketchW / BAR_COUNT;
  for (int i = 0; i < BAR_COUNT; i++) {
    barX[i] = sketchLeft + i * stepX + stepX * 0.5;
    barWeight[i] = random(MIN_BAR_WEIGHT, MAX_BAR_WEIGHT);
    int cIdx = (int) random(1, palette.length);
    barColorIdx[i] = palette[cIdx];
    barVisible[i] = random(1.0) > BAR_GAP_PROB;
  }
}

void initDropoutBands() {
  bandY = new float[DROPOUT_BAND_COUNT];
  bandH = new float[DROPOUT_BAND_COUNT];
  bandErased = new boolean[DROPOUT_BAND_COUNT];
  bandSeedOffset = new float[DROPOUT_BAND_COUNT];

  for (int i = 0; i < DROPOUT_BAND_COUNT; i++) {
    bandY[i] = random(sketchTop, sketchTop + sketchH - MAX_BAND_HEIGHT);
    bandH[i] = random(MIN_BAND_HEIGHT, MAX_BAND_HEIGHT);
    bandErased[i] = random(1.0) < DROPOUT_ERASE_PROB;
    bandSeedOffset[i] = random(1000.0);
  }
}

void draw() {
  background(bgCol);
  float t = frameCount * TIME_DRIFT_SPEED;

  // 1. Draw base vertical barcode lines
  for (int i = 0; i < BAR_COUNT; i++) {
    if (!barVisible[i]) continue;
    stroke(barColorIdx[i], BAR_ALPHA);
    strokeWeight(barWeight[i]);
    line(barX[i], sketchTop, barX[i], sketchTop + sketchH);
  }

  // 2. Apply horizontal dropout / shift bands
  for (int b = 0; b < DROPOUT_BAND_COUNT; b++) {
    float by = bandY[b];
    float bh = bandH[b];

    // Erase original vertical bars inside this horizontal band using background-colored horizontal lines
    stroke(bgCol);
    strokeWeight(1.5);
    for (float y = by; y < by + bh; y += 1.0) {
      line(sketchLeft, y, sketchLeft + sketchW, y);
    }

    if (!bandErased[b]) {
      float n = noise(by * NOISE_SCALE, t + bandSeedOffset[b]);
      float shiftX = map(n, 0.0, 1.0, -MAX_SHIFT_X, MAX_SHIFT_X);

      // Redraw shifted vertical bar segments strictly within the band
      for (int i = 0; i < BAR_COUNT; i++) {
        if (!barVisible[i]) continue;
        float nx = barX[i] + shiftX;
        if (nx >= sketchLeft && nx <= sketchLeft + sketchW) {
          stroke(barColorIdx[i], BAR_ALPHA);
          strokeWeight(barWeight[i]);
          line(nx, by, nx, by + bh);
        }
      }
    }

    // Subtle horizontal tape-tracking accent line at band boundary
    if (noise(bandSeedOffset[b], t * 0.5) < SCANLINE_ACCENT_PROB) {
      int[] activePalette = PALETTES[PALETTE_INDEX];
      int accentCol = activePalette[(b % (activePalette.length - 1)) + 1];
      stroke(accentCol, 160);
      strokeWeight(1.0);
      line(sketchLeft, by, sketchLeft + sketchW, by);
    }
  }

  if (SAVE_FRAMES) {
    saveFrame("frames/####.tif");
    if (frameCount >= MAX_FRAMES) {
      noLoop();
    }
  }
}
