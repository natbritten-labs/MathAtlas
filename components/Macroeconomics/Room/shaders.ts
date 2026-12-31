/** Colours are linear light throughout. The sun stands in the upper left, about 35° high. */
const NOISE = /* glsl */ `
  float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  vec2 hash2(vec2 p) { return vec2(hash(p), hash(p + 71.7)); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  float fbm(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { s += a * noise(p); p = mat2(1.62, 1.18, -1.18, 1.62) * p + 3.7; a *= 0.5; } return s; }
`;

/** The distance to the shore, as in garden.ts, with a small natural irregularity */
const SHORE = /* glsl */ `
  uniform vec4 uShape[SHAPES];
  uniform vec2 uThick[SHAPES];
  float shore(vec2 p) {
    float d = 1e3;
    for (int i = 0; i < SHAPES; i++) {
      vec2 a = uShape[i].xy, l = uShape[i].zw - a;
      float t = clamp(dot(p - a, l) / dot(l, l), 0.0, 1.0);
      float c = length(p - a - l * t) - mix(uThick[i].x, uThick[i].y, t);
      float h = max(BLEND - abs(d - c), 0.0) / BLEND;
      d = min(d, c) - h * h * BLEND * 0.25;
    }
    return d;
  }
`;

export const PLAN_VERTEX = /* glsl */ `
  uniform vec4 uArea;   // the lower left corner of the garden and its size
  varying vec2 vAt;
  void main() {
    vAt = uArea.xy + (position.xy * 0.5 + 0.5) * uArea.zw;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

/** The lie of the land: height, what it is made of, a number of its own, and the distance to the shore */
export const LAND_FRAGMENT = /* glsl */ `
  uniform vec4 uBridge;   // place, half length, half width
  uniform float uBridgeTurn;
  uniform float uWood;    // the edge of the veranda
  varying vec2 vAt;
  ${NOISE}
  ${SHORE}
  void main() {
    vec2 p = vAt;
    float d = shore(p) + (noise(p * 9.0) - 0.5) * 0.012;
    float bank = 0.050 + 0.055 * smoothstep(0.35, 0.7, fbm(p * 3.1 + 4.0));
    float edge = d - bank + (fbm(p * 26.0) - 0.5) * 0.026;
    float h, kind;
    if (d < 0.0) { h = -0.004; kind = 0.0; }
    else if (edge < 0.0) {
      // Moss: soft cushions over cushions
      float round = min(1.0, min(d / 0.012, -edge / 0.012));
      h = round * (0.006 + 0.014 * fbm(p * 17.0) + 0.006 * noise(p * 70.0) + 0.0022 * noise(p * 260.0));
      kind = 2.0;
    } else {
      // Raked gravel: rings that follow the moss, and straight lines beyond
      float rings = 0.112;
      float line = edge < rings ? edge : p.y + 0.012 * sin(p.x * 2.3 + 0.6);
      float f = abs(fract(line / 0.0235) - 0.5) * 2.0;
      h = 0.0062 * smoothstep(0.05, 0.95, f) + 0.0016 * hash(floor(p * 620.0)) + 0.0009 * noise(p * 330.0);
      kind = 1.0;
    }
    float own = 0.0;
    vec2 q = p - uBridge.xy;
    float c = cos(uBridgeTurn), s = sin(uBridgeTurn);
    q = vec2(c * q.x + s * q.y, -s * q.x + c * q.y);
    vec2 far = abs(q) - uBridge.zw + 0.010 + 0.005 * (noise(p * 40.0) - 0.5);
    float slab = length(max(far, 0.0)) + min(max(far.x, far.y), 0.0) - 0.010;
    if (slab < 0.0) { h = 0.032 + 0.008 * smoothstep(0.0, -0.008, slab) + 0.002 * fbm(p * 60.0); kind = 4.0; }
    if (p.y < uWood) { h = 0.05; kind = 7.0; }
    gl_FragColor = vec4(h, kind, own, d);
    gl_FragDepth = 1.0 - clamp(h * 2.0 + 0.1, 0.0, 1.0);
  }
`;

export const STONE_VERTEX = /* glsl */ `
  attribute vec4 aSeat;   // place, half length, half width
  attribute vec4 aSort;   // turn, height, a number of its own, what it is
  uniform vec4 uArea;
  varying vec2 vQ;
  varying vec2 vAt;
  varying vec4 vSort;
  void main() {
    vQ = position.xy * 1.25;
    vSort = aSort;
    float c = cos(aSort.x), s = sin(aSort.x);
    vec2 q = vQ * aSeat.zw;
    vAt = aSeat.xy + vec2(c * q.x - s * q.y, s * q.x + c * q.y);
    gl_Position = vec4((vAt - uArea.xy) / uArea.zw * 2.0 - 1.0, 0.0, 1.0);
  }
`;

export const STONE_FRAGMENT = /* glsl */ `
  varying vec2 vQ;
  varying vec2 vAt;
  varying vec4 vSort;
  ${NOISE}
  void main() {
    float own = vSort.z;
    vec2 q = vQ;
    float h;
    if (vSort.w < 4.0) {
      // Granite: a blunt dome with a few flat faces broken off
      float a = atan(q.y, q.x);
      float r = length(q) * (1.0 + 0.14 * sin(a * 2.0 + own * 40.0) + 0.09 * sin(a * 3.0 + own * 90.0) + 0.05 * sin(a * 5.0 + own * 17.0));
      if (r > 1.0) discard;
      h = pow(1.0 - pow(r, 2.6), 0.62);
      for (int i = 0; i < 4; i++) {
        float b = hash(vec2(own * 91.0, float(i))) * 6.283;
        h = min(h, 0.80 + 0.30 * hash(vec2(float(i), own * 57.0)) - dot(q, vec2(cos(b), sin(b))) * 0.75);
      }
      h = max(h, 0.02) * vSort.y * (0.90 + 0.20 * fbm(vAt * 45.0)) + 0.0012 * noise(vAt * 420.0);
    } else if (vSort.w < 5.5) {
      // The lantern from above: a six-sided roof with turned-up corners, and the jewel on top
      float a = atan(q.y, q.x) + 0.3;
      float side = abs(mod(a, 1.0472) - 0.5236);
      float r = length(q) * cos(side) / 0.866 * (1.0 - 0.025 * smoothstep(0.36, 0.5236, side));
      if (r > 1.0) discard;
      h = vSort.y * (0.60 + 0.30 * pow(1.0 - r, 0.85) + 0.07 * smoothstep(0.455, 0.50, side) * smoothstep(0.0, 0.5, r) + 0.03 * smoothstep(0.86, 0.90, r));
      float jewel = length(q) / 0.26;
      if (jewel < 1.0) h = vSort.y * (0.92 + 0.22 * sqrt(1.0 - jewel * jewel));
    } else {
      // Clipped azalea: a cushion of small leaves
      float a = atan(q.y, q.x);
      float r = length(q) * (1.0 + 0.06 * sin(a * 3.0 + own * 50.0) + 0.05 * sin(a * 7.0 + own * 20.0));
      if (r > 1.0) discard;
      h = vSort.y * (sqrt(1.0 - r * r) * 0.92 + 0.12 * noise(vAt * 210.0) + 0.10 * noise(vAt * 95.0));
    }
    gl_FragColor = vec4(h, vSort.w, own, 1.0);
    gl_FragDepth = 1.0 - clamp(h * 2.0 + 0.1, 0.0, 1.0);
  }
`;

/** The garden in the morning sun. Where there is water, red is the light that reaches it and green how open the sky is, both in twentieths, and alpha is 1. */
export const GROUND_FRAGMENT = /* glsl */ `
  uniform sampler2D uLand;
  uniform vec4 uArea;
  uniform vec2 uTexel;
  uniform float uWood;
  varying vec2 vAt;
  ${NOISE}
  const vec2 SUN = vec2(-0.80, 0.60);
  float high(vec2 uv) { return textureLod(uLand, uv, 0.0).r; }
  void main() {
    vec2 uv = (vAt - uArea.xy) / uArea.zw;
    vec2 p = vAt;
    vec4 land = texelFetch(uLand, ivec2(gl_FragCoord.xy), 0);
    float kind = land.g, own = land.b, d = land.a;
    float h = max(land.r, 0.0);
    vec2 px = uTexel * uArea.zw;
    vec2 slope = vec2(high(uv + vec2(uTexel.x, 0.0)) - high(uv - vec2(uTexel.x, 0.0)), high(uv + vec2(0.0, uTexel.y)) - high(uv - vec2(0.0, uTexel.y))) / (2.0 * px);
    // The sun's way back up, over everything that could stand in it
    float lit = 1.0;
    float jitter = hash(gl_FragCoord.xy);
    for (int i = 0; i < 44; i++) {
      float t = (float(i) + jitter) * 0.0052 + 0.002;
      float over = h + t * 0.66 - high(uv + SUN * t / uArea.zw);
      lit = min(lit, clamp(0.5 + over / (t * 0.13 + 0.0006), 0.0, 1.0));
    }
    lit = lit * lit * (3.0 - 2.0 * lit);
    float open = clamp(1.0 - 16.0 * max(textureLod(uLand, uv, 5.0).r - h, 0.0) - 10.0 * max(textureLod(uLand, uv, 3.5).r - h, 0.0), 0.25, 1.0);
    // Kept dark, so that what blends in along the shore looks like wet earth
    if (kind < 0.5) { gl_FragColor = vec4(lit * 0.05, open * 0.05, 0.03, smoothstep(0.0, -0.0035, d)); return; }

    vec3 stone = vec3(0.0);
    float steep = 1.0;
    float shine = 0.0;
    if (kind < 1.5) {
      float g = hash(floor(p * 620.0));
      stone = mix(vec3(0.56, 0.525, 0.465), vec3(0.80, 0.775, 0.72), g) * (0.90 + 0.16 * fbm(p * 7.0));
      stone = mix(stone, vec3(0.33, 0.31, 0.29), step(0.955, hash(floor(p * 620.0) + 9.0)) * 0.6);
      steep = 0.80;
    } else if (kind < 2.5) {
      float t = fbm(p * 13.0 + 2.0), f = noise(p * 260.0);
      stone = mix(vec3(0.050, 0.110, 0.018), vec3(0.185, 0.270, 0.030), t * 1.25 - 0.15) * (0.55 + 0.80 * f);
      stone = mix(stone, vec3(0.27, 0.29, 0.055), 0.40 * smoothstep(0.62, 0.80, fbm(p * 21.0)));
      steep = 0.62;
    } else if (kind < 4.5) {
      float f = noise(p * 420.0), big = fbm(p * 16.0 + own * 30.0);
      stone = mix(vec3(0.17, 0.175, 0.18), vec3(0.40, 0.385, 0.355), own * 0.55 + big * 0.5);
      stone *= 0.78 + 0.34 * f;
      stone = mix(stone, vec3(0.055, 0.058, 0.062), step(0.80, noise(p * 560.0 + 7.0)) * 0.5);
      // Moss on the shaded side and lichen on the top
      stone = mix(stone, vec3(0.085, 0.15, 0.028), smoothstep(0.52, 0.66, fbm(p * 24.0 + own * 9.0) + 0.10 * dot(slope, SUN)));
      stone = mix(stone, vec3(0.50, 0.52, 0.42), 0.55 * smoothstep(0.66, 0.74, fbm(p * 52.0 + own * 31.0)));
      // Wet where it meets the water
      stone *= mix(0.42, 1.0, smoothstep(0.003, 0.016, h + max(d, 0.0) * 0.2));
      steep = 0.75;
    } else if (kind < 5.5) {
      stone = mix(vec3(0.25, 0.25, 0.245), vec3(0.42, 0.41, 0.385), fbm(p * 60.0)) * (0.82 + 0.3 * noise(p * 480.0));
      stone = mix(stone, vec3(0.10, 0.15, 0.04), 0.7 * smoothstep(0.52, 0.66, fbm(p * 38.0)));
      steep = 0.7;
    } else if (kind < 6.5) {
      float f = noise(p * 230.0);
      stone = mix(vec3(0.030, 0.085, 0.022), vec3(0.105, 0.205, 0.040), f) * (0.8 + 0.5 * own);
      stone = mix(stone, vec3(0.62, 0.10, 0.20), step(0.86, noise(p * 150.0 + own * 80.0)) * step(0.5, own));
      steep = 0.5;
    } else {
      // The veranda: dark polished cedar, worn smooth
      float board = (uWood - p.y) / 0.074;
      float n = floor(board), f = fract(board);
      float grain = fbm(vec2(p.x * 2.4 + n * 17.0, p.y * 150.0 + 3.0 * noise(vec2(p.x * 3.0, n))));
      stone = mix(vec3(0.0105, 0.0062, 0.0045), vec3(0.034, 0.018, 0.0105), grain) * (0.85 + 0.3 * hash(vec2(n, 3.0)));
      float seam = min(f, 1.0 - f) * 0.074;
      stone *= mix(0.25, 1.0, smoothstep(0.0, 0.0028, seam));
      stone += vec3(0.055, 0.042, 0.030) * smoothstep(0.0050, 0.0012, abs(uWood - p.y - 0.004));
      gl_FragColor = vec4(stone, 0.0);
      return;
    }
    vec3 n = normalize(vec3(-slope * steep, 1.0));
    float sun = max(dot(n, normalize(vec3(SUN, 0.70))), 0.0);
    // The side of a mound turned to the light glows a little
    vec3 light = vec3(1.42, 1.25, 1.00) * sun * lit + vec3(0.150, 0.195, 0.255) * open * (0.65 + 0.35 * n.z);
    gl_FragColor = vec4(stone * light + shine, 0.0);
  }
`;

/** The bottom of the ponds: pebbles, and how deep it lies */
export const BED_FRAGMENT = /* glsl */ `
  varying vec2 vAt;
  ${NOISE}
  ${SHORE}
  vec4 pebbles(vec2 p, float seed) {
    vec2 i = floor(p), f = fract(p);
    float near = 9.0, next = 9.0; vec2 who = vec2(0.0), to = vec2(0.0);
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
      vec2 g = vec2(x, y);
      vec2 r = g + 0.12 + 0.76 * hash2(i + g + seed) - f;
      float e = length(r * vec2(1.0, 1.0 + 0.5 * (hash(i + g + 5.0) - 0.5)));
      if (e < near) { next = near; near = e; who = i + g; to = r; } else next = min(next, e);
    }
    return vec4(next - near, hash(who + seed), to);
  }
  vec3 colour(float n) {
    vec3 c = mix(vec3(0.30, 0.29, 0.25), vec3(0.58, 0.54, 0.44), fract(n * 7.3));
    c = mix(c, vec3(0.42, 0.26, 0.17), step(0.86, n));
    c = mix(c, vec3(0.72, 0.70, 0.62), step(n, 0.10));
    return mix(c, vec3(0.16, 0.19, 0.19), step(abs(n - 0.5), 0.09));
  }
  void main() {
    vec2 p = vAt + (vec2(noise(vAt * 30.0), noise(vAt * 30.0 + 9.0)) - 0.5) * 0.010;
    float d = -shore(vAt);
    float deep = (0.22 + 0.78 * smoothstep(-0.01, 0.13, d)) * smoothstep(-0.004, 0.02, d) * (0.80 + 0.32 * fbm(vAt * 4.0));
    vec4 a = pebbles(p * 74.0, 1.0);
    vec4 b = pebbles(p * 27.0, 5.0);
    vec3 c = colour(a.y) * mix(0.42, 1.0, smoothstep(0.02, 0.30, a.x)) * (1.0 + 0.7 * dot(a.zw, vec2(0.8, -0.6)));
    float large = step(0.70, fract(b.y * 13.7)) * smoothstep(0.10, 0.17, b.x);
    vec3 e = colour(fract(b.y * 3.1)) * (1.0 + 0.8 * dot(b.zw, vec2(0.8, -0.6))) * smoothstep(0.10, 0.45, b.x);
    c = mix(c * mix(1.0, 0.55, step(0.70, fract(b.y * 13.7))), e, large);
    // Drifts of sand and of algae
    c = mix(c, vec3(0.44, 0.42, 0.31), 0.60 * smoothstep(0.50, 0.68, fbm(vAt * 7.0 + 8.0)));
    c = mix(c, vec3(0.06, 0.15, 0.06), 0.45 * smoothstep(0.52, 0.72, fbm(vAt * 11.0 + 31.0)));
    gl_FragColor = vec4(c, deep);
  }
`;

/** Sunlight through the waves, worked out as light: a net of rays is bent by the surface, and where it folds it is bright */
const WAVES = /* glsl */ `
  uniform float uTime;
  const int WAVES = 9;
  vec4 wave(int i) {   // a wave that fits the tile a whole number of times, its height and its speed
    if (i == 0) return vec4(1.0, 2.0, 0.0105, 1.1);
    if (i == 1) return vec4(-3.0, 1.0, 0.0082, 1.5);
    if (i == 2) return vec4(2.0, -3.0, 0.0070, 1.7);
    if (i == 3) return vec4(4.0, 1.0, 0.0056, 1.9);
    if (i == 4) return vec4(-1.0, -5.0, 0.0044, 2.1);
    if (i == 5) return vec4(5.0, -4.0, 0.0029, 2.6);
    if (i == 6) return vec4(-6.0, 3.0, 0.0024, 2.7);
    if (i == 7) return vec4(3.0, 7.0, 0.0019, 2.9);
    return vec4(-7.0, -5.0, 0.0014, 3.2);
  }
`;
export const CAUSTIC_VERTEX = /* glsl */ `
  varying float vBright;
  ${WAVES}
  void main() {
    vec2 p = position.xy;
    vec2 tilt = vec2(0.0);
    float xx = 0.0, xy = 0.0, yy = 0.0;
    for (int i = 0; i < WAVES; i++) {
      vec4 w = wave(i);
      vec2 k = w.xy * 6.28318;
      float a = dot(k, p) - w.w * uTime + float(i) * 1.7;
      tilt -= w.z * sin(a) * k;
      float c = -w.z * cos(a);
      xx += c * k.x * k.x; xy += c * k.x * k.y; yy += c * k.y * k.y;
    }
    const float DEEP = 0.105;
    float fold = (1.0 + DEEP * xx) * (1.0 + DEEP * yy) - DEEP * DEEP * xy * xy;
    vBright = fold;
    gl_Position = vec4((p + DEEP * tilt) * 2.0 - 1.0, 0.0, 1.0);
  }
`;
export const CAUSTIC_FRAGMENT = /* glsl */ `
  varying float vBright;
  void main() { gl_FragColor = vec4(vec3(min(0.42 / (abs(vBright) + 0.055), 5.0)), 1.0); }
`;

/** How the garden is seen: its middle, and how much of the screen a unit takes */
const VIEW = /* glsl */ `
  uniform vec2 uCentre;
  uniform vec2 uZoom;
  vec4 seen(vec2 p) { return vec4((p - uCentre) * uZoom, 0.0, 1.0); }
`;
const WATER = /* glsl */ `
  // What is left of the light that comes up from this far down, and the green that the water adds
  vec3 through(vec3 c, float deep) {
    vec3 left = exp(-deep * vec3(2.10, 0.62, 0.98));
    return c * left + vec3(0.003, 0.085, 0.062) * (1.0 - exp(-deep * 1.1));
  }
`;

export const FIELD_VERTEX = /* glsl */ `
  uniform vec2 uCentre;
  uniform vec2 uZoom;
  varying vec2 vAt;
  varying vec2 vUv;
  void main() {
    vUv = position.xy * 0.5 + 0.5;
    vAt = uCentre + position.xy / uZoom;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;
export const FLOOR_FRAGMENT = /* glsl */ `
  uniform sampler2D uBed;
  uniform sampler2D uGround;
  uniform sampler2D uCaustic;
  uniform vec4 uArea;
  uniform float uTile;
  uniform float uSoft;     // how much the light on the bottom is blurred, for when the eye is close
  uniform vec2 uGrain;     // the size of the picture of the bottom, in its own pixels
  varying vec2 vAt;
  ${WATER}
  // Four samples placed so that they add up to a smooth curve, for when the eye is close
  vec4 bottom(vec2 uv) {
    vec2 p = uv * uGrain - 0.5, i = floor(p), f = p - i;
    vec2 a = (1.0 - f) * (1.0 - f) * (1.0 - f) / 6.0, d = f * f * f / 6.0;
    vec2 b = 2.0 / 3.0 - 0.5 * f * f * (2.0 - f), c = 1.0 - a - b - d;
    vec2 l = a + b, r = c + d;
    vec2 u = (i - 0.5 + b / l) / uGrain, v = (i + 1.5 + d / r) / uGrain;
    return (texture2D(uBed, u) * l.x + texture2D(uBed, vec2(v.x, u.y)) * r.x) * l.y + (texture2D(uBed, vec2(u.x, v.y)) * l.x + texture2D(uBed, v) * r.x) * r.y;
  }
  void main() {
    vec2 uv = (vAt - uArea.xy) / uArea.zw;
    vec4 bed = fwidth(uv.x) * uGrain.x < 0.6 ? bottom(uv) : texture2D(uBed, uv);
    vec2 land = min(texture2D(uGround, uv).rg * 20.0, 1.0);
    float net = texture2D(uCaustic, vAt / uTile, uSoft).r * 0.62 + texture2D(uCaustic, vAt.yx / (uTile * 1.63) + 0.37, uSoft).r * 0.38;
    vec3 light = vec3(1.20, 1.12, 0.92) * land.r * (0.34 + 0.92 * net) + vec3(0.16, 0.21, 0.24) * land.g;
    gl_FragColor = vec4(through(bed.rgb * light, bed.a), 1.0);
  }
`;

/** A koi from above, bent by its own stroke. The quad runs from nose (0) to the tip of the tail (1). */
export const KOI_VERTEX = /* glsl */ `
  attribute vec4 aSwim;    // place, heading, stroke
  attribute vec4 aForm;    // bend, strength of the stroke, presence, 1 in a channel
  attribute vec4 aCoat;    // kind of coat, a number of its own, size, how deep it swims
  uniform float uLong;
  uniform float uShadow;   // 1 for its shadow on the bottom
  uniform sampler2D uBed;
  uniform vec4 uArea;
  varying vec2 vQ;
  varying vec4 vCoat;
  varying vec2 vAt;
  varying vec3 vSee;       // presence, heading
  varying float vBeat;
  ${VIEW}
  void main() {
    float s = position.x;
    float size = uLong * aCoat.z;
    // A wave runs down the body and grows towards the tail, and the whole back curves into a turn
    float swing = (0.016 + 0.030 * s + 0.115 * s * s) * aForm.y;
    float phase = aSwim.w - s * 6.4;
    float side = swing * sin(phase) - aForm.x * 0.62 * (s - 0.35) * (s - 0.35);
    float lean = swing * cos(phase) * -6.4 + (0.030 + 0.230 * s) * aForm.y * sin(phase) - aForm.x * 1.24 * (s - 0.35);
    vec2 spine = vec2(0.42 - s, side);
    vec2 across = normalize(vec2(lean * 0.85, 1.0));
    vec2 q = (spine + across * position.y) * size;
    float c = cos(aSwim.z), n = sin(aSwim.z);
    vec2 p = aSwim.xy + vec2(c * q.x - n * q.y, n * q.x + c * q.y);
    vAt = p;
    if (uShadow > 0.5) {
      float floorAt = texture2D(uBed, (p - uArea.xy) / uArea.zw).a;
      p += vec2(0.80, -0.60) * (0.004 + 0.034 * max(floorAt - aCoat.w * 0.55, 0.05));
    }
    vQ = position.xy;
    vCoat = aCoat;
    vSee = vec3(aForm.z, c, n);
    vBeat = sin(aSwim.w * 0.5) * aForm.y;
    gl_Position = seen(p);
  }
`;
export const KOI_FRAGMENT = /* glsl */ `
  uniform float uShadow;
  uniform sampler2D uGround;
  uniform sampler2D uCaustic;
  uniform vec4 uArea;
  uniform float uTile;
  varying vec2 vQ;
  varying vec4 vCoat;
  varying vec2 vAt;
  varying vec3 vSee;
  varying float vBeat;
  ${NOISE}
  ${WATER}
  // Half the width of the body, from the blunt nose to the root of the tail
  float half_(float s) { s = clamp(s, 0.0, 0.84); return 0.276 * pow(s, 0.41) * pow(max(1.0 - s / 0.90, 0.0), 0.94); }
  float fan(vec2 q, vec2 root, float turn, float reach, float wide) {
    q -= root;
    float c = cos(turn), s = sin(turn);
    q = vec2(c * q.x + s * q.y, -s * q.x + c * q.y);
    float t = q.x / reach;
    if (t < 0.0 || t > 1.0) return -1.0;
    float w = wide * pow(t, 0.62) * sqrt(1.0 - t * t * t);
    return (w - abs(q.y)) / wide;
  }
  void main() {
    float s = vQ.x, t = vQ.y;
    float kind = vCoat.x, own = vCoat.y;
    float px = fwidth(t) + fwidth(s) * 0.5 + 1e-5;
    float w = half_(s);
    float body = smoothstep(-px, px, min(w - abs(t), 0.83 - s)) * step(0.0, s);
    // Tail: a soft fan with a notch
    float u = (s - 0.715) / 0.285;
    float open = (0.016 + 0.145 * pow(clamp(u, 0.0, 1.0), 1.05)) * (1.0 - 0.10 * vBeat);
    float notch = 1.0 - 0.42 * (1.0 - smoothstep(0.0, 0.085, abs(t)));
    float tail = u < 0.0 ? 0.0 : smoothstep(-px, px, open - abs(t)) * smoothstep(0.0, px * 5.0 + 0.03, notch - u);
    // Two broad fins behind the gills, and two small ones further back
    float flap = 0.16 * vBeat;
    float q = abs(t);
    float side = sign(t);
    float fins = fan(vec2(s, q), vec2(0.215, 0.070), 0.86 + flap * side, 0.195, 0.072);
    float small = fan(vec2(s, q), vec2(0.480, 0.070), 0.60 - flap * side, 0.115, 0.040);
    float fin = max(smoothstep(-px * 12.0, px * 12.0, fins), smoothstep(-px * 24.0, px * 24.0, small));

    if (uShadow > 0.5) {
      float soft = 0.045 + px;
      float dark = smoothstep(-soft, soft, w * 0.96 - q) * smoothstep(0.90, 0.72, s) * smoothstep(-0.02, 0.05, s);
      dark = max(dark, 0.45 * max(tail, fin));
      gl_FragColor = vec4(0.0, 0.012, 0.010, 1.0) * dark * 0.50 * vSee.x;
      return;
    }

    // ---- the coat. Patches lie across the back and wrap round the sides.
    vec2 m = vec2(s * 5.4 + own * 57.0, t * 6.5 + own * 23.0);
    float patch1 = noise(m) * 0.68 + noise(m * 2.3 + 8.0) * 0.32;
    float patch2 = noise(m * 1.45 + 31.0) * 0.6 + noise(m * 3.4 + 5.0) * 0.4;
    vec3 white = vec3(0.98, 0.95, 0.89), red = mix(vec3(0.93, 0.060, 0.012), vec3(0.96, 0.150, 0.020), own), ink = vec3(0.016, 0.019, 0.026);
    float edge = 0.018 + px * 4.0;
    vec3 c = white;
    vec3 cloth = vec3(0.92, 0.90, 0.86);
    float metal = 0.0;
    float hi = smoothstep(0.50 - edge, 0.50 + edge, patch1 + 0.10 * smoothstep(0.75, 0.55, s) * smoothstep(0.03, 0.09, s) - 0.10 * step(0.72, s));
    if (kind < 0.5) c = mix(white, red, hi);                                              // kohaku
    else if (kind < 1.5) {                                                                // tancho: only the crown is red
      float crown = length(vec2((s - 0.125) * 1.0, t * 1.15));
      c = mix(red, white, smoothstep(0.048 - px, 0.048 + px, crown));
    } else if (kind < 2.5) {                                                              // sanke
      c = mix(white, red, hi);
      c = mix(c, ink, smoothstep(0.66 - edge, 0.66 + edge, patch2) * step(0.17, s));
    } else if (kind < 3.5) {                                                              // showa
      c = mix(ink, mix(white, red, smoothstep(0.42, 0.42 + edge, patch2)), smoothstep(0.47 - edge, 0.47 + edge, patch1));
      cloth = mix(ink, cloth, smoothstep(0.24, 0.36, abs(u - 0.2) + 0.1));
    } else if (kind < 4.5) { c = mix(vec3(1.05, 0.44, 0.030), vec3(1.08, 0.60, 0.13), own); cloth = c; metal = 1.0; }  // golden ogon
    else if (kind < 5.5) {                                                                // asagi: a slate-blue net, orange cheeks and sides
      c = mix(vec3(0.040, 0.082, 0.165), vec3(0.085, 0.145, 0.255), own);
      c = mix(c, vec3(0.62, 0.70, 0.78), smoothstep(0.15, 0.08, s) * 0.8);
      c = mix(c, vec3(0.90, 0.20, 0.03), smoothstep(0.62, 0.86, q / w));
      cloth = vec3(0.82, 0.36, 0.16);
    } else if (kind < 6.5) { c = mix(ink, vec3(0.10, 0.11, 0.14), smoothstep(0.55, 0.95, q / w)); cloth = vec3(0.05, 0.055, 0.07); } // ink-black
    else if (kind < 7.5) { c = mix(red, vec3(0.97, 0.26, 0.03), 0.5 + 0.5 * own); cloth = c; } // all red
    else { c = vec3(0.90, 0.92, 0.95); cloth = c; metal = 0.8; }                            // platinum

    // Scales, once the fish is near enough to see them
    float near = smoothstep(0.012, 0.003, px);
    vec2 g = vec2(s * 46.0, t * 46.0 + 0.5 * mod(floor(s * 46.0), 2.0));
    vec2 f = fract(g) - vec2(0.15, 0.5);
    float scale = smoothstep(0.35, 0.62, length(f * vec2(0.75, 1.0)));
    float bodyScale = step(0.20, s) * step(s, 0.78) * smoothstep(1.0, 0.8, q / w);
    c *= 1.0 - near * bodyScale * scale * (kind > 4.5 && kind < 5.5 ? -0.55 : 0.20);

    // Rounded back, lit from the upper left whichever way it swims
    float r = clamp(t / max(w, 0.004), -1.0, 1.0);
    float tilt = r * 0.95;
    vec2 off = vec2(-vSee.z, vSee.y) * tilt;                                               // the way the side faces
    float up = sqrt(max(1.0 - dot(off, off), 0.03));
    float sun = max(dot(vec3(off, up), normalize(vec3(-0.80, 0.60, 0.95))), 0.0);
    float glint = pow(max(dot(vec3(off, up), normalize(vec3(-0.45, 0.34, 1.75))), 0.0), 38.0);
    vec2 uv = (vAt - uArea.xy) / uArea.zw;
    vec4 bank = texture2D(uGround, uv);
    float shade = bank.a > 0.9 ? min(bank.r * 20.0, 1.0) : 0.35;
    float net = texture2D(uCaustic, vAt / uTile).r;
    vec3 day = vec3(1.42, 1.28, 1.06) * sun * mix(0.18, 1.0, shade) * (0.80 + 0.30 * net) + vec3(0.17, 0.23, 0.26);
    vec3 skin = c * day * (0.62 + 0.38 * smoothstep(1.0, 0.55, abs(r)));
    // The fin along the back is a fine dark crest
    float crest = smoothstep(0.011 + px, 0.004, abs(t + 0.006 * vBeat)) * smoothstep(0.30, 0.36, s) * smoothstep(0.66, 0.52, s);
    skin = mix(skin, skin * 0.62 + cloth * 0.10, crest * 0.8);
    skin += (0.16 + 0.55 * metal) * glint * mix(vec3(1.0), c, metal * 0.6) * (1.0 - 0.5 * near * scale * bodyScale) * shade;
    // Eyes, and the line of the gills
    float eye = length(vec2(s - 0.070, q - 0.062));
    skin = mix(skin, vec3(0.006), smoothstep(0.0125 + px, 0.0105 - px * 0.5, eye) * smoothstep(0.02, 0.008, px));
    skin *= 1.0 - 0.25 * near * smoothstep(0.012, 0.0, abs(s - 0.195 + q * q * 3.5)) * step(0.03, q);

    float rays = 0.72 + 0.28 * near * sin((u < 0.0 ? atan(q - 0.085, s - 0.225) * 46.0 : t / max(open, 0.01) * 26.0));
    vec3 silk = cloth * (vec3(0.95, 0.90, 0.78) * mix(0.25, 1.0, shade) * (0.75 + 0.25 * net) + 0.12) * rays;
    float gauze = max(tail * (0.86 - 0.42 * clamp(u, 0.0, 1.0)), fin * 0.50);
    float alpha = body + gauze * (1.0 - body);
    vec3 paint = (skin * body + silk * gauze * (1.0 - body)) / max(alpha, 1e-3);
    float deep = 0.03 + vCoat.w * vCoat.w * 0.50 + (1.0 - vSee.x) * 1.2;
    paint = through(paint, deep);
    alpha *= vSee.x;
    gl_FragColor = vec4(paint * alpha, alpha);
  }
`;

/** Garden and water together, as the eye sees them */
export const VIEW_FRAGMENT = /* glsl */ `
  uniform sampler2D uUnder;
  uniform sampler2D uGround;
  uniform sampler2D uCloud;
  uniform sampler2D uBed;
  uniform vec4 uArea;
  uniform vec2 uZoom;
  uniform float uTile;
  uniform vec4 uRing[RINGS];   // place, age, strength
  uniform vec4 uTop;           // where the shade of the trees begins and is complete; the middle and the height of the screen, in units of the whole view
  varying vec2 vAt;
  varying vec2 vUv;
  ${WAVES}
  void main() {
    vec2 uv = (vAt - uArea.xy) / uArea.zw;
    vec4 ground = texture2D(uGround, uv);
    vec3 c = ground.rgb;
    float leafy = texture2D(uCloud, vAt * 0.50 + vec2(uTime * 0.0035, 0.0)).r;
    float fine = texture2D(uCloud, vAt * 1.7 - vec2(uTime * 0.005, 0.1)).g;
    if (ground.a > 0.003) {
      float lit = min(ground.r * 20.0, 1.0), open = min(ground.g * 20.0, 1.0);
      vec2 tilt = vec2(0.0);
      vec2 tile = vAt / uTile;
      for (int i = 0; i < 6; i++) {
        vec4 w = wave(i);
        vec2 k = w.xy * 6.28318;
        tilt -= w.z * sin(dot(k, tile) - w.w * uTime + float(i) * 1.7) * k;
      }
      tilt *= 0.55;
      for (int i = 0; i < RINGS; i++) {
        if (uRing[i].w <= 0.0) continue;
        vec2 to = vAt - uRing[i].xy;
        float r = length(to) + 1e-4, age = uRing[i].z;
        float front = r - age * 0.17;
        tilt += to / r * uRing[i].w * exp(-front * front * 900.0) * sin(front * 190.0) * exp(-age * 1.1) * 1.5;
      }
      float deep = texture2D(uBed, uv).a;
      vec2 bend = tilt * (0.0025 + 0.0075 * deep) * uZoom * 0.5;
      vec3 under = vec3(texture2D(uUnder, vUv + bend * 0.96).r, texture2D(uUnder, vUv + bend).g, texture2D(uUnder, vUv + bend * 1.04).b);
      // The pale morning sky lies on the water in soft patches, broken by the waves
      vec2 look = vAt * 0.42 + tilt * 0.10;
      float cloud = texture2D(uCloud, look + vec2(uTime * 0.002, 0.27)).r;
      float sky = smoothstep(0.44, 0.74, cloud + dot(tilt, vec2(-0.30, 0.34)));
      under = under * (1.0 - 0.10 * sky) + vec3(0.42, 0.56, 0.62) * (0.010 + 0.085 * sky) * open;
      float spark = pow(clamp(dot(tilt, vec2(-0.80, 0.60)) * 1.35, 0.0, 1.0), 9.0);
      under += vec3(1.5, 1.4, 1.2) * spark * 0.55 * lit;
      // A fine dark line of wet earth under the bank
      under *= mix(0.40, 1.0, smoothstep(0.0, 0.16, deep));
      c = mix(c, under, ground.a);
    }
    // Under the trees at the top of the picture
    float line = uTop.z + (vUv.y - 0.5) * uTop.w + (leafy - 0.5) * 0.34 + (fine - 0.5) * 0.10;
    float shade = smoothstep(uTop.x, uTop.y, line);
    c = mix(c, c * vec3(0.004, 0.006, 0.006) + vec3(0.0012, 0.0044, 0.0036) * (0.35 + 1.3 * leafy * fine * 2.0), shade);
    gl_FragColor = vec4(c, 1.0);
  }
`;

/** Maple leaves: on the tree, on their way down, on the water and on the ground */
export const LEAF_VERTEX = /* glsl */ `
  attribute vec4 aSpot;    // place, turn, size
  attribute vec4 aTone;    // colour, light, a number of its own, how high over the garden
  uniform float uTime;
  uniform float uShadow;
  uniform float uNear;     // 1 with the whole garden in view, more when the eye comes down past the tree
  varying vec2 vQ;
  varying vec4 vTone;
  ${VIEW}
  void main() {
    float up = aTone.w;
    float sway = up > 0.9 ? 1.0 : 0.0;
    float a = aSpot.z + sway * 0.16 * sin(uTime * 0.9 + aTone.z * 40.0) ;
    vec2 breeze = sway * vec2(0.0055, 0.0035) * sin(uTime * 0.55 + aSpot.xy.x * 3.0 + aTone.z * 2.0);
    vQ = position.xy;
    vTone = aTone;
    // A falling leaf turns over as it goes
    float flip = up > 0.02 && up < 0.9 ? cos(uTime * 2.3 + aTone.z * 30.0) : 1.0;
    vec2 q = position.xy * vec2(1.0, flip) * aSpot.w * (1.0 + 0.5 * min(up, 0.9));
    float c = cos(a), s = sin(a);
    vec2 p = aSpot.xy + breeze + vec2(c * q.x - s * q.y, s * q.x + c * q.y);
    if (uShadow > 0.5) p += vec2(0.80, -0.60) * (0.004 + 0.085 * up);
    if (up > 0.9) p = uCentre + (p - uCentre) * uNear;
    gl_Position = seen(p);
    if (aSpot.w <= 0.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  }
`;
export const LEAF_FRAGMENT = /* glsl */ `
  uniform float uShadow;
  varying vec2 vQ;
  varying vec4 vTone;
  // One pointed lobe of the leaf, of this length and turned this far from the middle
  float lobe(vec2 q, float turn, float reach) {
    float c = cos(turn), s = sin(turn);
    q = vec2(c * q.x - s * q.y, s * q.x + c * q.y);
    float t = clamp(q.y / reach, 0.0, 1.0);
    return 0.235 * reach * pow(t + 0.10, 0.55) * (1.0 - t) * 1.55 - abs(q.x) - 4.0 * max(-q.y - 0.02, 0.0) - 4.0 * max(q.y - reach, 0.0);
  }
  void main() {
    vec2 q = vec2(abs(vQ.x), vQ.y + 0.28);
    float d = max(max(lobe(q, 0.0, 1.20), lobe(q, 0.72, 1.08)), max(lobe(q, 1.42, 0.82), lobe(q, 2.15, 0.46)));
    float px = fwidth(vQ.x) + fwidth(vQ.y);
    float stem = 0.022 + px * 0.3 - abs(vQ.x + 0.08 * (vQ.y + 0.3) * (vQ.y + 0.3)) - 9.0 * max(vQ.y + 0.25, 0.0) - 9.0 * max(-0.95 - vQ.y, 0.0);
    d = max(d, stem);
    if (uShadow > 0.5) {
      float soft = 0.05 + 0.22 * vTone.w;
      gl_FragColor = vec4(0.0, 0.004, 0.004, 1.0) * smoothstep(-soft, soft, d) * mix(0.42, 0.20, vTone.w);
      return;
    }
    float alpha = smoothstep(-px * 0.6, px * 0.6, d);
    if (alpha < 0.01) discard;
    float a = atan(q.x, q.y);
    float vein = smoothstep(0.045 + px, 0.0, min(min(abs(a), abs(a - 0.72)), abs(a - 1.42)) * length(q));
    vec3 c = vTone.x < 0.0
      ? mix(vec3(0.010, 0.026, 0.018), vec3(0.035, 0.085, 0.030), vTone.z)
      : mix(mix(vec3(0.30, 0.004, 0.012), vec3(0.86, 0.030, 0.012), smoothstep(0.0, 0.60, vTone.x)), vec3(1.0, 0.27, 0.022), smoothstep(0.62, 1.0, vTone.x));
    c *= vTone.y * (0.82 + 0.30 * smoothstep(0.0, 0.16, d) + 0.25 * vein);
    gl_FragColor = vec4(c * alpha, alpha);
  }
`;
export const TWIG_VERTEX = /* glsl */ `
  attribute vec2 aEdge;    // across the twig, how light it is
  uniform float uNear;
  uniform float uShadow;
  varying vec2 vEdge;
  ${VIEW}
  void main() {
    vEdge = aEdge;
    vec2 p = position.xy;
    if (uShadow > 0.5) p += vec2(0.80, -0.60) * 0.085;
    gl_Position = seen(uCentre + (p - uCentre) * uNear);
  }
`;
export const TWIG_FRAGMENT = /* glsl */ `
  uniform float uShadow;
  varying vec2 vEdge;
  void main() {
    if (uShadow > 0.5) { gl_FragColor = vec4(0.0, 0.004, 0.004, 1.0) * 0.30 * (1.0 - vEdge.x * vEdge.x); return; }
    vec3 c = mix(vec3(0.012, 0.009, 0.009), vec3(0.085, 0.060, 0.050), smoothstep(-0.9, 0.7, -vEdge.x)) * vEdge.y;
    gl_FragColor = vec4(c, 1.0);
  }
`;

/** Plain shapes over the picture: the ring round a followed fish and the two leaves of the gate */
export const MARK_VERTEX = /* glsl */ `
  uniform vec4 uSeat;      // place, half length, half width
  uniform float uTurn;
  varying vec2 vQ;
  ${VIEW}
  void main() {
    vQ = position.xy;
    vec2 q = position.xy * uSeat.zw;
    float c = cos(uTurn), s = sin(uTurn);
    gl_Position = seen(uSeat.xy + vec2(c * q.x - s * q.y, s * q.x + c * q.y));
  }
`;
export const RING_FRAGMENT = /* glsl */ `
  uniform float uLight;
  varying vec2 vQ;
  void main() {
    float r = length(vQ);
    float px = fwidth(r);
    float line = smoothstep(px * 1.6, px * 0.5, abs(r - 0.92));
    float a = (line * 0.95 + 0.10 * smoothstep(0.92, 0.70, r) * smoothstep(0.35, 0.92, r)) * uLight;
    gl_FragColor = vec4(vec3(1.35, 1.22, 0.85) * a, a);
  }
`;
export const GATE_FRAGMENT = /* glsl */ `
  uniform float uShadow;
  varying vec2 vQ;
  ${NOISE}
  void main() {
    vec2 e = 1.0 - abs(vQ);
    float a = smoothstep(0.0, fwidth(vQ.x) * 1.5, e.x) * smoothstep(0.0, fwidth(vQ.y) * 1.5, e.y);
    if (uShadow > 0.5) { gl_FragColor = vec4(0.0, 0.006, 0.006, 1.0) * 0.5 * a; return; }
    float grain = noise(vec2(vQ.x * 3.0, vQ.y * 9.0));
    vec3 c = mix(vec3(0.20, 0.085, 0.030), vec3(0.46, 0.225, 0.085), grain) * (0.75 + 0.55 * smoothstep(-0.4, 0.9, vQ.y));
    gl_FragColor = vec4(c * a, a);
  }
`;
