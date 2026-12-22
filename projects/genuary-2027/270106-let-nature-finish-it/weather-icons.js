/*
 * Shared Lucide-style vector weather icons & formatters for p5.js sketches.
 * Works on both main canvas (this) and offscreen p5.Graphics buffers.
 * Version: 2026.12.22.08.10.13
 */

window.formatTemp = function (t) {
  return (t >= 0 ? "+" : "") + t + "°";
};

window.formatHour = function (h) {
  return (h < 10 ? "0" + h : "" + h) + "h";
};

window.conditionLabel = function (cond) {
  switch (cond) {
    case "sunny": return "SUN";
    case "clear": return "CLR";
    case "cloudy": return "CLD";
    case "fog": return "FOG";
    case "rain": return "RAIN";
    case "heavy_rain": return "HVY";
    case "storm": return "STRM";
    case "snow": return "SNOW";
    case "wind": return "WIND";
    default: return (cond || "").toUpperCase().slice(0, 4);
  }
};

window.drawWeatherGlyph = function (g, cond, cx, cy, size, colHex, opts) {
  const options = opts || {};
  const straightOnly = Boolean(options.straightOnly);
  const filled = Boolean(options.filled);
  const hour = typeof options.hour === "number" ? options.hour : 12;
  const isNight = hour < 6 || hour > 19;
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
      g.bezierVertex(-7, -9, -10, 0, -6, 6.5);
      g.bezierVertex(-2, 11.5, 7, 10.5, 9.5, 4);
      g.bezierVertex(4, 6.5, -2.5, 3, -2, -3);
      g.bezierVertex(-1.8, -6, 0, -8.2, 2, -9.5);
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
      g.bezierVertex(-12.2, 2.8, -12.2, -4.8, -6.5, -4.8);
      g.bezierVertex(-5.2, -10.2, 2.4, -11.2, 4.8, -5.8);
      g.bezierVertex(11.2, -6.4, 12.2, 2.8, 7.5, 2.8);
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
};
