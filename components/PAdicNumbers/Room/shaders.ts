/**
 * The disc is not built of triangles. For each pixel the shader follows the digits inwards, from wheel to medallion to
 * medallion, until it reaches the enamel, the gold or the slate that is really there. Each level is as cheap as the last,
 * so the depth has no limit: the wheel it starts from is moved inwards with the view.
 */

/** Levels followed from the starting wheel, enough to end below one pixel */
export const LEVELS = 12;
/** Radius of the gold edge of the whole disc, where the enamelled part has radius 1 */
export const EDGE = 1.085;
/** How high a medallion stands above the wheel that carries it, in radii of the medallion */
export const RISE = 0.09;
/** How thick the whole disc is */
const THICK = 0.1;
export const MOST_SPARKS = 8;

const NOISE = /* glsl */ `
  float hash(vec2 p) { p = fract(p * vec2(0.1031, 0.1137)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  float fbm(vec2 p) { return 0.5 * noise(p) + 0.25 * noise(p * 2.03 + 7.1) + 0.125 * noise(p * 4.1 + 3.7) + 0.0625 * noise(p * 8.3 + 1.9); }
`;

export const FLAT_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

/** Half the width of the slate that is painted, in radii of the disc */
const REACH = 5;

/** Cleft slate, painted once: its slope in red and green, how pale it is in blue, and how smooth in alpha */
export const SLATE_FRAGMENT = /* glsl */ `
  varying vec2 vUv;
  ${NOISE}
  /** Slate splits in thin leaves, so it has flat shelves with low broken edges */
  float height(vec2 p) {
    vec2 w = p + 0.35 * vec2(fbm(p * 0.9 + 3.0), fbm(p * 0.9 + 11.0));
    float h = 0.0;
    for (int i = 0; i < 3; i++) {
      float s = 0.8 * pow(2.1, float(i));
      float v = fbm(w * vec2(s, s * 1.7) + 17.0 * float(i)) * 3.2;
      float f = fract(v);
      h += (floor(v) + smoothstep(0.0, 0.10, f)) * 0.0055 / (1.0 + 0.5 * float(i));
    }
    return h + 0.007 * fbm(p * vec2(7.0, 11.0)) + 0.0032 * fbm(p * 52.0);
  }
  void main() {
    vec2 p = (vUv * 2.0 - 1.0) * ${REACH.toFixed(1)};
    const float e = 0.006;
    float h = height(p);
    vec2 slope = vec2(height(p + vec2(e, 0)) - h, height(p + vec2(0, e)) - h) / e;
    float pale = 0.55 * fbm(p * 1.3 + 5.0) + 0.3 * fbm(p * vec2(5.0, 7.0)) + 0.25 * fbm(p * 30.0);
    // A few thin veins of quartz
    float vein = abs(fbm(p * vec2(0.55, 0.8) + 40.0) - 0.47);
    pale += 0.22 * smoothstep(0.0035, 0.0, vein) * smoothstep(0.4, 0.65, noise(p * 3.0));
    gl_FragColor = vec4(slope, pale, noise(p * 2.0 + 9.0));
  }
`;

export const VIEW_FRAGMENT = /* glsl */ `
  precision highp float;
  precision highp int;
  varying vec2 vUv;

  // ---- the eye, in units of the view: the wheel that fills the picture has radius 1
  uniform vec3 uEye, uRight, uUp, uAhead;
  uniform vec2 uTan, uShift;
  uniform float uFull;           // radius in pixels of the wheel that fills the view
  uniform int uLooks;            // for each pixel

  // ---- the wheels
  uniform int uP;
  uniform float uRatio, uOut;
  uniform vec2 uStart;           // from the middle of the starting wheel to the middle of the view, in its radii
  uniform float uScale;          // one unit of the view in those radii
  uniform int uDepth;            // how deep the starting wheel is
  uniform float uAngle;          // how its frame is turned
  uniform int uPath[${LEVELS}];  // digits of the chosen number, before any turn
  uniform int uAdd[${LEVELS}];   // digits of what is being added
  uniform float uDone[${LEVELS}];// how much of its steps each level has made
  uniform int uWorn[${LEVELS}];  // digits of what was added since the enamel was last fired
  uniform ivec3 uCarry;          // into the starting wheel: from adding, from uWorn, and the depth of the ring to light, or −1
  uniform vec3 uTintOld, uTintNew;
  uniform ivec3 uNumber;         // smallest number in the starting wheel as fired, as placed, and p to the power of its depth. −1 if too long to write.
  uniform float uFired;          // 0: the enamel keeps the colours it was carried with. 1: it has the colours of where it is.
  uniform vec3 uDye[7];
  uniform vec4 uVary[7];          // added to the logarithm of the colour, and how thick the glass is

  // ---- light
  uniform float uLevel;          // how deep the wheel is that fills the view
  uniform float uNest;           // how brightly the wheels round the chosen number are lit
  uniform float uDusk;
  uniform vec2 uCounted;         // numbers counted so far, and how much they show
  uniform vec3 uSparks[${MOST_SPARKS}];
  uniform vec2 uWords;           // dark for the words at the top and the foot
  uniform vec4 uLifted;          // a copy of the whole disc held above it: middle, size, height
  uniform float uLiftedSeen;
  uniform sampler2D uSlate, uFigures;

  const float TAU = 6.28318531;
  const vec3 GOLD = vec3(1.0, 0.64, 0.26);
  const vec3 LIGHT = vec3(-0.50, 0.52, 0.69);   // towards the window
  ${NOISE}

  vec2 spin(vec2 v, float a) { float c = cos(a), s = sin(a); return vec2(c * v.x - s * v.y, s * v.x + c * v.y); }

  /** What a mirror lying in this room would show: a tall window with glazing bars, a pale wall, a dark ceiling */
  vec3 room(vec3 d, float blur) {
    vec2 q = d.xy / max(d.z, 0.08);
    vec2 w = q - vec2(-0.62, 0.92);
    vec2 side = smoothstep(vec2(0.42, 0.58) + blur, vec2(0.42, 0.58) - blur, abs(w));
    float pane = side.x * side.y;
    float bars = smoothstep(0.014, 0.034 + blur, abs(w.x)) * smoothstep(0.014, 0.034 + blur, abs(abs(w.y) - 0.19));
    pane *= mix(bars, 1.0, smoothstep(0.05, 0.5, blur));
    vec3 c = vec3(9.0, 9.6, 10.4) * pane / (1.0 + 2.4 * blur);
    c += vec3(0.20, 0.215, 0.25) * (0.35 + 0.65 * smoothstep(1.6, -0.6, length(q - vec2(-1.1, 1.0)) - 1.2));
    c += vec3(0.50, 0.40, 0.30) * 0.45 * smoothstep(0.2, 1.5, q.x) * smoothstep(1.4, 0.2, abs(q.y));
    return c * smoothstep(-0.25, 0.15, d.z);
  }

  vec3 metal(vec3 n, vec3 v, float blur, vec3 tint) {
    vec3 r = reflect(-v, n);
    float f = pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 5.0);
    float key = max(dot(n, normalize(LIGHT + v)), 0.0);
    return room(r, blur) * mix(tint, vec3(1), 0.5 * f) * 0.55 + tint * (0.02 + 0.13 * max(dot(n, LIGHT), 0.0) + 0.9 * pow(key, 34.0));
  }

  /** A medallion is its parent’s glass, made paler, deeper, warmer or cooler by its own digit, and less so further in */
  vec3 vary(vec3 tint, int d, int depth) {
    float much = pow(0.6, float(depth - 1));
    vec4 by = uVary[d];
    return min(tint * pow(by.w, much) + by.xyz * much, vec3(-0.03));
  }

  // ---- what is soldered on one wheel, the same in each of its p sectors so that a step brings it back on itself
  float reach() { return uOut * sin(0.5 * TAU / float(uP)); }              // half the way between two neighbours
  float halo() { return uRatio + 0.52 * min(reach() - uRatio, 0.05); }
  float boss() { return (uOut - uRatio) * 0.74; }

  /**
   * Distance to the nearest gold wire, and the cell it bounds: 0 the ground, 1 the ring round a medallion,
   * 2 the leaf in the gap, 3 what the leaf holds, 4 the petal nearer the middle, 5 the boss, 6 its eye.
   */
  vec2 wires(vec2 q, int kind, bool plain) {
    float step1 = TAU / float(uP), rho = length(q), a = atan(q.y, q.x);
    a = abs(a - step1 * floor(a / step1 + 0.5));
    vec2 m = rho * vec2(cos(a), sin(a));
    float g = 0.5 * step1 - a;
    vec2 n = rho * vec2(cos(g), abs(sin(g)));
    float cell = 0.0;
    float ring = length(m - vec2(uOut, 0)) - halo();
    float d = abs(ring);
    if (ring < 0.0) cell = 1.0;
    float b = boss(), in1 = rho - b;
    d = min(d, abs(in1));
    if (in1 < 0.0) {
      cell = 5.0;
      if (plain) {
        // A small rose where no number is written
        float k = a * float(uP);
        float eye = rho - b * 0.27;
        float rose = rho - b * (0.50 + 0.36 * abs(cos(1.5 * k)));
        d = min(d, min(abs(eye), abs(rose) * 0.7));
        cell = eye < 0.0 ? 6.0 : rose < 0.0 ? 4.0 : 5.0;
      }
      return vec2(d, cell);
    }
    // The gap between two medallions narrows and opens again. A petal fills the part near the boss, a leaf the part near the edge.
    float ox = uOut * cos(0.5 * step1), oy = uOut * sin(0.5 * step1);
    float gap = sqrt((n.x - ox) * (n.x - ox) + oy * oy) - halo();
    float waist = max(ox, b + 0.10);
    float inner = n.y - 0.80 * min(gap, 0.16) * smoothstep(b + 0.012, b + 0.06, n.x) * (1.0 - smoothstep(waist - 0.10, waist + 0.02, n.x));
    float tip = 0.932 - n.x;
    float wide = 0.72 * min(gap, 0.30) * smoothstep(waist - 0.01, waist + 0.12, n.x);
    // With two or three medallions the gaps are broad, and the leaf is a pointed one
    if (uP < 5) { float t = (n.x - 0.5 * (waist + 0.94)) / (0.5 * (0.94 - waist)); wide = (uP == 2 ? 0.125 : 0.15) * max(0.0, 1.0 - t * t); }
    float leaf = max(n.y - wide, -tip * 0.9 + 0.35 * n.y * n.y);
    if (n.x > waist - 0.06 && leaf < 0.0) cell = 2.0;
    if (n.x < waist && inner < 0.0) cell = 4.0;
    d = min(d, n.x > waist - 0.06 ? abs(leaf) : abs(inner) * 0.9);
    vec2 c = n - vec2(uP < 5 ? 0.5 * (waist + 0.94) : 0.79, 0.0);
    float w = 0.72 * (sqrt((0.79 - ox) * (0.79 - ox) + oy * oy) - halo());
    w = min(w, uP < 5 ? 0.10 : 0.13);
    if (uP == 2) {
      float bead = length(n - vec2(0.62, 0.43)) - 0.062;
      float drop = length(n - vec2(0.40, 0.235)) - 0.028;
      bead = min(bead, drop);
      if (bead < 0.0) cell = 3.0;
      d = min(d, abs(bead));
    }
    if (cell == 2.0) {
      float held;
      if (kind == 0) held = length(c) - 0.52 * w;                                                    // a round bead
      else if (kind == 1) { float t = atan(c.y, c.x + 0.10 * w); held = length(c) - w * (0.50 + 0.24 * cos(5.0 * t)); } // a flower
      else if (kind == 2) { vec2 s = abs(c); held = (pow(s.x + 1e-4, 0.62) + pow(s.y + 1e-4, 0.62) - pow(0.92 * w, 0.62)) * 0.55 * pow(w, 0.38); } // a star
      else held = max(n.y - 0.50 * wide, abs(c.x) - 0.95 * w);                                        // a leaf within the leaf
      if (held < 0.0) cell = 3.0;
      d = min(d, abs(held));
      if (kind == 3 && held < 0.0) d = min(d, abs(abs(fract(c.x / (0.42 * w) + 1.4 * n.y / w) - 0.5) - 0.5) * 0.36 * w + 0.002);
    }
    return vec2(d, cell);
  }

  /** The engraving under the glass: the slope of its grooves, across and along the radius */
  vec2 engraved(vec2 q, int kind, float cell, float pix) {
    float rho = length(q), a = atan(q.y, q.x), P = float(uP);
    vec2 out1 = rho > 1e-4 ? q / rho : vec2(1, 0), round1 = vec2(-out1.y, out1.x);
    float amp, f, freq;
    vec2 dir;
    if (cell == 1.0 || cell == 3.0) { freq = 190.0; f = rho * freq; dir = out1; amp = 0.20; }
    else if (kind == 0 || cell == 5.0) {
      // Engine turning: rays that sway from side to side as they run out
      float N = P * (rho > 0.55 ? 48.0 : 24.0);
      f = N * a + 2.6 * sin(34.0 * rho); freq = N / max(rho, 0.05); dir = normalize(round1 + out1 * 88.0 * cos(34.0 * rho) / freq); amp = 0.30;
    } else if (kind == 1) { float N = P * 6.0; f = 150.0 * rho + 2.2 * sin(N * a); freq = 150.0; dir = normalize(out1 + round1 * 2.2 * N * cos(N * a) / (150.0 * max(rho, 0.05))); amp = 0.30; }
    else if (kind == 2) { float N = P * 20.0; float t = sin(70.0 * rho); f = N * a + 1.5707 * sign(t); freq = N / max(rho, 0.05); dir = round1; amp = 0.34 * smoothstep(0.0, 0.3, abs(t)); }
    else { float N = P * 14.0; f = N * a + 90.0 * rho; freq = length(vec2(N / max(rho, 0.05), 90.0)); dir = normalize(round1 * N / max(rho, 0.05) + out1 * 90.0); amp = 0.30; }
    return dir * amp * cos(f) * smoothstep(2.0, 0.7, freq * pix);
  }

  float figures(vec2 at, int n, float pix) {
    int count = 1;
    for (int t = n / 10; t > 0; t /= 10) count++;
    const float w = 0.56;
    float x = at.x / w + 0.5 * float(count);
    if (x < 0.0 || x >= float(count) || abs(at.y) > 0.5) return 0.0;
    int i = count - 1 - int(x);
    for (int j = 0; j < i; j++) n /= 10;
    vec2 uv = vec2((float(n % 10) + 0.5 + (fract(x) - 0.5) * w / 0.75) / 10.0, at.y + 0.5);
    return textureLod(uFigures, uv, max(0.0, log2(pix * 128.0) - 0.4)).r;
  }

  struct Wheel { int depth; float angle; vec3 tint; int number; bool path; int placed; };

  /** The face of one wheel, leaving its medallions out. q is in its own frame, pix one pixel in its radii. */
  vec3 face(vec2 q, float pix, Wheel w, vec3 v, vec2 slope, float dark, float lifted) {
    int kind = w.depth % 4;
    float size = 1.0 / pix;                                   // radius in pixels
    float fine = smoothstep(9.0, 24.0, size);
    float rho = length(q);
    vec3 toLight = vec3(spin(LIGHT.xy, -w.angle), LIGHT.z);
    vec3 vIn = vec3(spin(v.xy, -w.angle), v.z);

    // Shadows of the medallions standing on it
    float step1 = TAU / float(uP);
    float shade = 1.0;
    {
      float h = RISE_ * uRatio * (1.0 + 0.9 * lifted);
      vec2 s = q + toLight.xy / toLight.z * h;
      float a = atan(s.y, s.x); a -= step1 * floor(a / step1 + 0.5);
      float off = length(length(s) * vec2(cos(a), sin(a)) - vec2(uOut, 0)) - uRatio;
      shade *= 1.0 - 0.62 * smoothstep(0.030 + 0.02 * lifted, -0.030, off);
      a = atan(q.y, q.x); a -= step1 * floor(a / step1 + 0.5);
      off = length(rho * vec2(cos(a), sin(a)) - vec2(uOut, 0)) - uRatio;
      shade *= 1.0 - 0.45 * exp(-max(off, 0.0) * 46.0);
    }

    // How much of a number to write in the boss: not when the wheel is too small to read, nor when it is the whole view
    bool numbered = w.depth > 0 && w.number >= 0;
    float wrote = numbered ? smoothstep(15.0, 24.0, size) * (1.0 - smoothstep(0.48, 0.72, size / uFull)) : 0.0;

    // ---- the gold edge
    const float RIM = 0.95;
    float thick = max(0.0085, 0.62 * pix);
    vec2 here = wires(q, kind, wrote < 0.5);
    float e = max(0.0022, 0.5 * pix);
    vec2 grad = vec2(wires(q + vec2(e, 0), kind, wrote < 0.5).x - here.x, wires(q + vec2(0, e), kind, wrote < 0.5).x - here.x) / e;
    float rim = RIM - rho;
    if (rim < here.x) { here.x = rim; grad = -q / max(rho, 1e-4); }
    float steep = clamp(length(grad), 0.35, 1.6);
    float away = here.x / steep;
    vec2 uphill = grad / max(length(grad), 1e-3);

    // ---- enamel: light goes down through the glass, off the engraved silver, and up through the glass again
    vec2 groove = engraved(q, kind, here.y, pix);
    // The glass climbs a little where it meets the wire
    float climb = exp(-away * 62.0);
    vec2 dome = q * 0.26;
    if (here.y >= 5.0 || (here.y == 4.0 && rho < boss())) dome = q / boss() * mix(0.30, 0.10, wrote);
    vec3 top = normalize(vec3(dome - uphill * climb * 0.55, 1.0));
    vec3 silver = normalize(vec3(groove * 0.72 + q * 0.05 - uphill * climb * 0.25, 1.0));
    vec3 tint = w.tint;
    float deep = (w.depth & 1) == 0 ? 1.12 : 1.5;
    vec3 milk = vec3(0.66, 0.60, 0.49);
    float milky = 0.0;
    if (w.depth == 0) { tint = log(milk); milky = 0.62; deep = 1.0; }
    if (here.y == 1.0) { deep *= w.depth == 0 ? 1.0 : 1.55; if (w.depth == 0) { tint = log(vec3(0.030, 0.095, 0.245)); milky = 0.05; } }
    else if (here.y == 2.0) { if (w.depth == 0) { tint = log(vec3(0.055, 0.25, 0.27)); milky = 0.08; } else { deep *= 0.55; milky = 0.06; } }
    else if (here.y == 3.0) { tint = log(w.depth == 0 ? vec3(0.95, 0.62, 0.22) : milk); deep = 1.0; milky = w.depth == 0 ? 0.1 : 0.5; }
    else if (here.y == 4.0) { if (w.depth == 0) { tint = log(rho < boss() ? milk : vec3(0.030, 0.095, 0.245)); milky = 0.05; deep = 1.0; } else { deep *= 0.55; milky = 0.08; } }
    else if (here.y == 5.0) { tint = mix(w.depth == 0 ? log(vec3(0.030, 0.095, 0.245)) : tint, log(milk), wrote); milky = 0.55 * wrote; deep = mix(deep, 1.0, wrote); }
    else if (here.y == 6.0) { tint = log(vec3(0.95, 0.62, 0.22)); deep = 1.0; }
    // Glass is thinner at the top of its curve, and lies deeper by the wire
    float path = (1.0 + 0.35 * climb) * (0.5 + 0.5 / max(vIn.z, 0.3));
    vec3 through = exp(tint * deep * path);
    vec3 down = reflect(-vIn, silver);
    down.xy = spin(down.xy, w.angle);
    float facing = max(dot(silver, normalize(toLight + vIn)), 0.0);
    vec3 under = room(down, 0.5) * 0.24 + vec3(1.0, 0.985, 0.95) * (0.17 + 1.7 * pow(facing, 24.0));
    vec3 glass = through * under;
    glass = mix(glass, through * (0.30 + 0.62 * max(dot(top, toLight), 0.0)), milky);
    vec3 gloss = reflect(-vIn, top);
    gloss.xy = spin(gloss.xy, w.angle);
    float fresnel = 0.055 + 0.75 * pow(1.0 - clamp(dot(top, vIn), 0.0, 1.0), 5.0);

    float lit = 0.0;
    if (w.path && w.depth > 0) lit = uNest * (0.12 + 0.24 * clamp(float(w.depth) - uLevel, 0.0, 4.0));
    float dim = 1.0 - 0.30 * uNest * float(!w.path);
    float dusk = mix(1.0, 0.13, uDusk) * dim;
    // Numbers already counted leave their light four levels down
    if (uCounted.y > 0.0) {
      float each = pow(float(uP), float(min(w.depth, 4)));
      float gone = uCounted.x - float(w.placed);
      float share = clamp(ceil(gone / each) * each / 625.0, 0.0, 1.0);
      if (w.depth >= 4) share = gone > 0.0 ? 1.0 + 2.2 * exp(-gone / (3.0 + 0.10 * uCounted.x)) : 0.0;
      lit += uCounted.y * (w.depth >= 4 ? 1.5 : 0.75) * share;
    }
    float clear = here.y == 5.0 ? 1.0 - 0.8 * wrote : 1.0;     // no glare on the numbers
    vec3 glow = exp(tint * deep * 0.72) * vec3(1.0, 0.86, 0.66);

    if (wrote > 0.0 && here.y == 5.0) {
      float b = boss();
      int count = 1;
      for (int t = w.number / 10; t > 0; t /= 10) count++;
      float tall = min(1.25 * b, 1.62 * b / (0.56 * float(count)));
      float ink = figures(spin(q, w.angle) / tall, w.number, pix / tall) * wrote;
      glass = mix(glass, vec3(0.012, 0.020, 0.040), ink);
      glow *= 1.0 - ink;
    }

    vec3 c = (glass * dusk + glow * lit * (0.55 + 0.9 * facing)) * (1.0 - (1.0 - shade) * (lit > 0.0 ? 0.6 : 1.0)) + fresnel * room(gloss, 0.05) * dusk * (0.5 + 0.5 * shade) * clear;

    // ---- gold wire, drawn flat and polished, a little worn
    float wire = smoothstep(thick + 0.6 * pix, thick - 0.6 * pix, away);
    float across = clamp(away / thick, 0.0, 1.0);
    vec3 n = normalize(vec3(uphill * across * 0.85, 1.0));
    float outer = 0.0, groove1 = 1.0;
    if (rho > RIM) {
      outer = 1.0;
      wire = 1.0;
      float t = (rho - RIM) / (1.0 - RIM);
      // A rounded moulding with a fine beading on its inner side
      vec2 o = q / rho;
      float u = (t - 0.68) / 0.32;
      n = normalize(vec3(o * u * 1.1, 1.0));
      // Beads as long as the strip they lie on is wide
      float N = float(uP) * floor(TAU * 0.96 / (0.36 * (1.0 - RIM)) / float(uP));
      vec2 bead = vec2(t / 0.18 - 1.0, (fract(atan(q.y, q.x) / TAU * N) - 0.5) * 2.0);
      float r2 = dot(bead, bead), close1 = smoothstep(1.1, 0.35, N * pix);
      if (t < 0.36) {
        vec3 pearl = r2 < 1.0 ? normalize(vec3(o * bead.x + vec2(-o.y, o.x) * bead.y, sqrt(1.0 - 0.8 * r2))) : vec3(0, 0, 1);
        n = normalize(mix(vec3(0, 0, 1), pearl, close1));
        groove1 = mix(0.72, r2 < 1.0 ? 1.0 : 0.22, close1);
      }
    }
    n.xy = spin(n.xy, w.angle);
    float worn = 0.5 + 0.5 * sin(q.x * 31.0) * sin(q.y * 27.0);
    vec3 gold = metal(normalize(n), v, 0.16 + 0.10 * worn, GOLD) * mix(1.0, 0.55, clamp(0.0, 1.0, across * across * (1.0 - outer) * 0.6));
    gold *= (0.35 + 0.65 * shade) * dusk * groove1;
    gold += GOLD * lit * (outer > 0.5 ? 0.32 : 0.16);
    if (w.path && w.depth == uCarry.z) gold += vec3(1.0, 0.80, 0.50) * (outer > 0.5 ? (w.depth == 0 ? 0.45 : 1.3) : 0.2);
    c = mix(c, gold, wire);

    // Too small to see into: its own colour with a little gold
    float band = smoothstep(0.80 - pix, 0.80 + pix, rho);
    vec3 far1 = mix(exp(w.tint * deep) * (0.55 * dusk + 0.9 * lit), GOLD * (0.42 * dusk + 0.35 * lit) * (0.45 + 0.55 * dot(normalize(vec3(spin(q, w.angle), 0.8)), LIGHT) + 0.3), band * smoothstep(3.0, 7.0, size));
    return mix(far1, c, fine) * dark;
  }

  /** Follow the digits inwards from a wheel. q is measured from its middle on the page, pix is one pixel, both in its radii. */
  vec3 jewel(vec2 q, float pix, vec2 slope, vec3 v, bool lifted) {
    Wheel w = Wheel(uDepth, uAngle, vec3(0), uNumber.x, true, uNumber.y);
    vec3 old = uTintOld, new1 = uTintNew;
    int carry = uCarry.x, back = uCarry.y, power = uNumber.z;
    float step1 = -TAU / float(uP);
    vec3 sum = vec3(0);
    float left = 1.0;
    q = spin(q, -w.angle);
    vec2 lean = spin(slope, -w.angle);
    bool known = uNumber.x >= 0;
    int oldNumber = uNumber.x, placed = uNumber.y;
    for (int i = 0; i < ${LEVELS}; i++) {
      // This wheel’s own turn, on the way to the next whole step
      int go = uAdd[i] + carry;
      if (2 * go > uP) go -= uP;
      float turning = lifted ? 0.0 : float(go) * uDone[i];
      float turn = step1 * turning;
      q = spin(q, -turn); lean = spin(lean, -turn);
      w.angle += turn;
      w.tint = mix(old, new1, uFired);
      w.number = !known ? -1 : uFired > 0.5 ? placed : oldNumber;
      w.placed = placed;
      float stir = sin(3.14159 * uDone[i]) * float(go != 0);

      float a = atan(q.y, q.x) / step1;
      int d = int(floor(a + 0.5));
      d = ((d % uP) + uP) % uP;
      vec2 c = spin(q, -float(d) * step1) - vec2(uOut, 0);
      vec2 l = spin(lean, -float(d) * step1);
      float h = RISE_ * uRatio;
      vec2 up = c + l * h;
      float big = uRatio / pix;
      float cover = smoothstep(-0.5, 0.5, (uRatio - length(up)) / pix) * smoothstep(2.0, 5.0, big);
      // The side of the medallion, seen where the ray meets it below the top
      float s = clamp(-dot(c, l * h) / max(dot(l * h, l * h), 1e-9), 0.0, 1.0);
      vec2 near = c + l * h * s;
      float side = smoothstep(-0.5, 0.5, (uRatio - length(near)) / pix) * smoothstep(3.0, 6.0, big);
      if (cover < 1.0) {
        vec3 f = vec3(0);
        if (side < 1.0) f = face(q, pix, w, v, lean, 1.0, stir);
        if (side > 0.0) {
          vec3 n = normalize(vec3(spin(normalize(near), w.angle + float(d) * step1), 0.12));
          f = mix(f, metal(n, v, 0.3, GOLD) * 0.55 * mix(1.0, 0.2, uDusk), side);
        }
        sum += left * (1.0 - cover) * f;
        left *= cover;
      }
      if (left < 0.01) return sum;

      // Into the medallion, and on with the sums
      q = up / uRatio; lean = l; pix /= uRatio;
      w.angle += float(d) * step1;
      int at = d + uAdd[i] + carry; carry = at >= uP ? 1 : 0; at -= carry * uP;
      int was = d - uWorn[i] - back; back = was < 0 ? 1 : 0; was += back * uP;
      old = w.depth == 0 ? uDye[was] : vary(old, was, w.depth);
      new1 = w.depth == 0 ? uDye[at] : vary(new1, at, w.depth);
      if (known && power < 10000000 / uP) { oldNumber += was * power; placed += at * power; power *= uP; } else known = false;
      int step2 = lifted ? i + 1 : i;
      w.path = w.path && step2 < ${LEVELS} && d == uPath[min(step2, ${LEVELS - 1})];
      w.depth++;
    }
    w.tint = mix(old, new1, uFired); w.number = -1; w.placed = placed;
    return sum + left * face(q, pix, w, v, lean, 1.0, 0.0);
  }

  vec3 table(vec2 p) {
    vec4 s = texture2D(uSlate, p / ${(2 * REACH).toFixed(1)} + 0.5);
    vec3 n = normalize(vec3(-s.xy * 1.25, 1.0));
    float key = max(dot(n, LIGHT), 0.0);
    // Daylight falls through the window in soft panes
    vec2 w = spin(p - vec2(-0.35, 0.1), -0.62);
    float panes = smoothstep(1.85, 1.45, abs(w.x)) * smoothstep(2.8, 2.1, abs(w.y));
    panes *= 1.0 - 0.55 * smoothstep(0.16, 0.05, abs(w.x)) ;
    panes *= 1.0 - 0.50 * smoothstep(0.15, 0.05, abs(abs(w.y) - 0.95));
    vec3 stone = mix(vec3(0.070, 0.092, 0.118), vec3(0.235, 0.275, 0.315), clamp(s.z, 0.0, 1.0));
    vec3 c = stone * (vec3(0.20, 0.24, 0.31) + vec3(1.95, 1.80, 1.56) * key * (0.12 + 0.88 * panes));
    // The shadow of the disc, sharper near its edge than further off
    vec2 from = p + LIGHT.xy / LIGHT.z * ${(THICK * 0.9).toFixed(3)};
    float off = length(from) - ${EDGE.toFixed(3)};
    c *= 1.0 - 0.72 * smoothstep(0.075, -0.05, off);
    c *= 1.0 - 0.55 * exp(-max(length(p) - ${EDGE.toFixed(3)}, 0.0) * 13.0);
    return c * mix(1.0, 0.24, uDusk);
  }

  vec2 landing(vec2 uv) {
    vec2 s = (uv * 2.0 - 1.0 - uShift) * uTan;
    vec3 ray = uAhead + uRight * s.x + uUp * s.y;
    return uEye.xy - ray.xy / ray.z * uEye.z;
  }

  vec3 see(vec2 uv, float pix) {
    vec2 s = (uv * 2.0 - 1.0 - uShift) * uTan;
    vec3 ray = normalize(uAhead + uRight * s.x + uUp * s.y);
    vec3 v = -ray;
    vec2 slope = ray.xy / ray.z;
    vec2 g = uEye.xy - slope * uEye.z;                         // on the plane where the chosen number lies, in units of the view
    // The face of a wheel lies a little lower than the medallions within medallions that rise from it
    vec2 q = uStart + g * uScale - slope * (RISE_ * uRatio / (1.0 - uRatio));
    float one = pix * uScale;
    vec3 c;
    bool whole = uDepth == 0;
    float rho = length(q);
    vec3 over = vec3(0);
    float held = 0.0, under = 1.0;
    if (uLiftedSeen > 0.0) {
      vec2 m = (q + slope * uLifted.w - uLifted.xy) / uLifted.z;
      held = smoothstep(-0.5, 0.5, (1.0 - length(m)) * uLifted.z / one) * uLiftedSeen;
      if (held > 0.0) over = jewel(m, one / uLifted.z, slope, v, true);
      vec2 f = q + LIGHT.xy / LIGHT.z * uLifted.w - uLifted.xy;
      float soft = 0.03 + 0.35 * uLifted.w;
      under = 1.0 - 0.6 * uLiftedSeen * smoothstep(soft, -soft, length(f) - uLifted.z);
    }
    if (held >= 1.0) c = over;
    else {
      if (!whole || rho < 1.0) c = jewel(q, one, slope, v, false);
      if (whole && rho > 1.0 - one) {
        // ---- the gold edge of the whole disc, its side, and the slate
        vec2 foot = q - slope * ${THICK.toFixed(3)};
        vec3 rest = table(foot);
        float t = (rho - 1.0) / ${(EDGE - 1).toFixed(3)};
        vec2 o = q / rho;
        vec2 d1 = slope * ${THICK.toFixed(3)};
        float along = clamp(dot(q, d1) / max(dot(d1, d1), 1e-9), 0.0, 1.0);
        vec2 near = q - d1 * along;
        float side = smoothstep(-0.5, 0.5, (${EDGE.toFixed(3)} - length(near)) / one);
        vec3 nSide = normalize(vec3(normalize(near), 0.10 + 0.5 * (0.5 - along)));
        float worn = fbm(q * 7.0);
        rest = mix(rest, metal(nSide, v, 0.3, GOLD) * (0.95 - 0.5 * along) * mix(1.0, 0.2, uDusk), side);
        float lip = smoothstep(-0.5, 0.5, (${EDGE.toFixed(3)} - rho) / one);
        // Two mouldings with a groove between them
        float roll = t < 0.34 ? (t / 0.17 - 1.0) * 0.9 : ((t - 0.34) / 0.33 - 1.0) * 0.85;
        vec3 n = normalize(vec3(o * roll + 0.05 * (vec2(noise(q * 23.0), noise(q * 23.0 + 9.0)) - 0.5), 1.0));
        vec3 gold = metal(n, v, 0.13 + 0.20 * worn, GOLD) * (1.0 - 0.6 * smoothstep(0.05, 0.0, abs(t - 0.34)));
        gold *= mix(1.0, 0.2, uDusk);
        if (uCarry.z == 0) gold += vec3(1.0, 0.80, 0.50) * 0.28;
        vec3 edge = mix(rest, gold, lip);
        float inside = smoothstep(-0.5, 0.5, (1.0 - rho) / one);
        c = mix(edge, c, rho < 1.0 ? inside : 0.0);
      }
      c = mix(c * under, over, held);
    }

    // The window is on the left, so the light falls away to the right
    c *= mix(1.16, 0.60, smoothstep(-1.1, 1.5, dot(g, vec2(0.75, -0.55))));

    // ---- sparks: a point of light with a fine cross, and what it does to the glass near it
    for (int i = 0; i < ${MOST_SPARKS}; i++) {
      float much = uSparks[i].z;
      if (much <= 0.0) continue;
      vec2 d = g - uSparks[i].xy;
      float r = length(d);
      c += much * c * 1.5 * exp(-r * r * 260.0);
      float a = r / max(pix, 0.0016);
      c += much * vec3(1.0, 0.90, 0.72) * (7.0 * exp(-a * a * 0.10) + 0.75 * exp(-a * 0.42));
    }

    // ---- quiet for the words
    float y = 1.0 - uv.y;
    vec3 night = vec3(0.0035, 0.005, 0.010);
    c = mix(c, night + c * 0.06, 0.96 * smoothstep(uWords.x, uWords.x * 0.42, y));
    c = mix(c, night + c * 0.10, 0.94 * smoothstep(uWords.y, uWords.y * 0.55, uv.y));
    return max(c, 0.0);
  }

  void main() {
    vec2 dot1 = vec2(dFdx(vUv.x), dFdy(vUv.y));
    vec2 g = landing(vUv);
    float pix = 0.5 * (length(landing(vUv + vec2(dot1.x, 0)) - g) + length(landing(vUv + vec2(0, dot1.y)) - g));
    // Several looks for each pixel where pixels are large. Bright ones count for less, so that a glint keeps a smooth edge.
    vec3 sum = vec3(0);
    float weight = 0.0;
    for (int i = 0; i < uLooks; i++) {
      vec2 at = uLooks == 1 ? vec2(0) : uLooks == 2 ? vec2(0.25) * (i == 0 ? 1.0 : -1.0) : spin(vec2(0.375, 0.125), 1.5708 * float(i));
      vec3 c = see(vUv + at * dot1, pix * (uLooks > 2 ? 0.75 : 1.0));
      float w = 1.0 / (1.0 + max(c.r, max(c.g, c.b)));
      sum += c * w;
      weight += w;
    }
    gl_FragColor = vec4(sum / weight, 1.0);
  }
`.replaceAll('RISE_', RISE.toFixed(3));
