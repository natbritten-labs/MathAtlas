import { LAND_GLSL } from './land';

const COMMON = /* glsl */ `
  uniform float uTime;
  uniform float uPixel; // what one pixel covers, one unit away
  uniform float uDay; // 0 at first light, 1 when the sun is over the ridge
  uniform vec3 uSun;
  uniform float uClear; // how far the air stays clear
  float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + 1.0), f.x), f.y);
  }
  float fbm(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { s += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 17.1; a *= 0.5; } return s; }

  /** The morning sky, which the pools reflect: gold or rose where it meets the land, then violet, then deep blue */
  vec3 sky(vec3 d, float fine) {
    float up = max(d.y, 0.0);
    vec2 way = normalize(d.xz + 1e-5), sun = normalize(uSun.xz);
    float side = 0.5 + 0.5 * dot(way, sun);
    vec3 low = mix(vec3(0.98, 0.50, 0.50), mix(vec3(1.10, 0.40, 0.30), vec3(1.60, 0.74, 0.22), pow(side, 6.0)), uDay);
    vec3 mid = mix(vec3(0.66, 0.38, 0.66), mix(vec3(0.92, 0.21, 0.36), vec3(1.45, 0.47, 0.15), pow(side, 9.0)), uDay);
    vec3 high = mix(vec3(0.27, 0.30, 0.72), vec3(0.40, 0.21, 0.72), uDay);
    vec3 top = mix(vec3(0.055, 0.105, 0.34), vec3(0.040, 0.160, 0.60), uDay);
    vec3 c = mix(low, mid, smoothstep(0.22, 0.42, up));
    c = mix(c, high, smoothstep(0.40, 0.57, up));
    c = mix(c, top, smoothstep(0.52, 0.70, up));
    // Long thin clouds, lit from below
    vec2 q = d.xz / (up + 0.20);
    float veil = fbm(vec2(q.x * 0.9 + uTime * 0.004, q.y * 3.1)) + 0.30 * fine * (fbm(q * vec2(2.4, 8.0)) - 0.5);
    float cloud = smoothstep(0.50, 0.72, veil) * smoothstep(0.04, 0.20, up);
    c = mix(c, mix(vec3(0.95, 0.52, 0.62), vec3(1.45, 0.70, 0.50), uDay * side), cloud * (0.75 - 0.35 * up));
    // and others still dark, which give the water its deep places
    c *= 1.0 - 0.52 * smoothstep(0.50, 0.66, fbm(q * vec2(0.8, 2.2) + 31.0 - uTime * 0.003)) * smoothstep(0.12, 0.3, up);
    return c;
  }
  /** Mist lying in the valley, seen from above, lit from the side of the sun */
  vec3 mist(vec2 at) {
    vec2 q = at * 0.055 + uTime * vec2(0.0035, 0.0012);
    float a = fbm(q + 0.7 * fbm(q * 1.7)), b = fbm(q + uSun.xz * 0.16 + 0.7 * fbm((q + uSun.xz * 0.16) * 1.7));
    float light = clamp(0.5 + (a - b) * 4.0, 0.0, 1.0);
    vec3 dim = mix(vec3(0.085, 0.105, 0.25), vec3(0.17, 0.165, 0.36), uDay);
    vec3 lit = mix(vec3(0.34, 0.28, 0.46), vec3(0.98, 0.60, 0.58), uDay);
    return mix(dim, lit, light * (0.30 + 0.70 * smoothstep(0.3, 0.7, a)));
  }
  uniform float uMist; // the height of the mist in the valley
  /** What distance does to a colour: rose and violet, and gold only about the sun */
  vec3 farOff(vec3 d) {
    float side = 0.5 + 0.5 * dot(normalize(d.xz + 1e-5), normalize(uSun.xz));
    return mix(mix(vec3(0.34, 0.25, 0.46), vec3(0.62, 0.36, 0.50), side), mix(vec3(0.27, 0.27, 0.62), vec3(1.10, 0.48, 0.34), pow(side, 40.0)), uDay);
  }
  vec3 air(vec3 c, vec3 p) {
    c = clamp(c, 0.0, 6.0);
    vec3 d = p - cameraPosition;
    float l = length(d);
    c = mix(c, vec3(0.30, 0.25, 0.44) * (0.7 + 0.5 * uDay), 1.0 - exp(-max(0.0, l - uClear) * 0.0050));
        float drift = fbm(p.xz * 0.10 + uTime * vec2(0.010, 0.004)) * 5.0 - 2.1;
    float deep = smoothstep(1.6, -2.2, p.y - uMist - drift);
    // Thin bands of it hang in the wood above the terraces
    float band = smoothstep(0.50, 0.70, fbm(vec2(p.x * 0.085 - uTime * 0.012, p.z * 0.28 + 4.0))) * smoothstep(-26.0, -31.0, p.z) * smoothstep(7.4, 5.4, p.y - 0.06 * abs(p.x));
    return mix(c, mist(p.xz) * 1.05, max(deep, 0.42 * band));
  }
`;

export const AIR_VERTEX = /* glsl */ `
  varying vec2 vAt;
  void main() { vAt = position.xy; gl_Position = vec4(position.xy, 0.99999, 1.0); }
`;
export const AIR_FRAGMENT = /* glsl */ `
  ${COMMON}
  varying vec2 vAt;
  uniform mat4 uUnproject;
  uniform float uTall;
  uniform float uRise; // how high the sun stands over the far country
  uniform float uLift; // the far country is drawn a little higher or lower than it would be, to stand just over the ridge
  float ridge(float a, float n) { return fbm(vec2(a * (2.2 + n * 1.3) + n * 7.3, n * 3.1)) + 0.10 * fbm(vec2(a * 19.0 + n, n)); }
  void main() {
    vec4 f = uUnproject * vec4(vAt, 1.0, 1.0);
    vec3 d = normalize(normalize(f.xyz / f.w - cameraPosition) + vec3(0.0, uLift, 0.0));
    // Only a little of the sky shows over the ridge, so its colours follow one another faster there than in the pools
    vec3 c = sky(normalize(vec3(d.x, 0.05 + max(d.y, 0.0) * uTall, d.z)), 1.0);
    vec3 sun = normalize(vec3(uSun.x, uRise, uSun.z));
    float away = length(d - sun);
    c += (vec3(1.4, 0.36, 0.07) * exp(-away * away * 130.0) * 0.5 + vec3(1.7, 0.62, 0.14) * exp(-away * 40.0) * 0.8) * uDay;
    c = mix(c, vec3(2.3, 1.25, 0.34), (1.0 - smoothstep(0.0205, 0.0225, away)) * uDay);
    float a = atan(d.x, -d.z);
    vec3 off = farOff(d);
    // Ranges one behind the other, each standing in its own mist
    for (int i = 0; i < 5; i++) {
      float n = float(i);
      float top = 0.040 - 0.030 * n + (0.115 - 0.006 * n) * (ridge(a, n) - 0.5);
      vec3 rock = mix(off * 0.92, mix(vec3(0.040, 0.060, 0.17), vec3(0.085, 0.095, 0.25), uDay), 0.18 + 0.155 * n);
      rock = mix(rock, off * 1.05, smoothstep(0.010, -0.055, d.y - top + 0.03 * fbm(vec2(a * 9.0 + uTime * 0.01, n))) * 0.70);
      c = mix(c, rock, smoothstep(0.0, -0.0018, d.y - top));
    }
    // The sea of mist below them
    if (d.y < 0.0) {
      float t = (uMist - cameraPosition.y) / d.y;
      vec2 at = cameraPosition.xz + d.xz * t;
      vec3 m = mix(off * 0.9, mist(at), exp(-t * 0.006));
      c = mix(c, m, smoothstep(0.0, 1.0, smoothstep(-0.10, -0.24, d.y + 0.07 * (fbm(vec2(a * 5.0, d.y * 9.0 + uTime * 0.006)) - 0.5))));
    }
    gl_FragColor = vec4(c, 1.0);
  }
`;

/** What the purse and the best terrace do to the light */
const LIGHT = /* glsl */ `
  uniform vec3 uCost; // the share of the money that a cup and a stride cost, and how far the shade has fallen on what cannot be paid for
  uniform vec4 uGold; // how brightly the best terrace shines, how far along it, and the best basket's place across the hill; and the level of a terrace to point out
  uniform vec2 uPath; // how high the path of the budget line lies, and how much of it is laid
  const float POSTS = 14.0;
  uniform float uGlass; // less than 1 when the eye looks down steeply, so that the pools still show the low bright sky
  uniform float uShown; // how clearly that terrace is pointed out
  float beyond(vec2 b) {
    float over = b.x * uCost.x + b.y * uCost.y - 1.0;
    return uCost.z * smoothstep(-0.004, 0.012, over);
  }
  vec3 shadeOf(float over) { return mix(vec3(1.06, 1.03, 1.0), vec3(0.50, 0.56, 0.84), over); }
  float alight(float across) { return uGold.x * smoothstep(0.0, 5.0, uGold.y - abs(across - uGold.z)); }
  vec3 dayLight(vec3 n) {
    vec3 c = mix(vec3(0.36, 0.35, 0.56), vec3(0.66, 0.64, 0.86), uDay) * (0.55 + 0.45 * n.y);
    return c + vec3(1.5, 0.78, 0.38) * uDay * max(0.0, 0.25 + 0.75 * dot(n, uSun)) * 0.72;
  }
`;

export const TERRACE_VERTEX = /* glsl */ `
  ${LAND_GLSL}
  attribute vec4 aBand; // the levels where it begins and ends, the height below it, and its own
  varying vec3 vPlace;
  varying vec2 vBasket;
  varying float vLevel;
  varying float vPart;
  varying vec3 vNormal;
  flat varying vec4 vBand;
  float asinh_(float v) { return log(v + sqrt(v * v + 1.0)); }
  void main() {
    float from = aBand.x, to = aBand.y, k = position.y;
    float s = position.x;
    float base = max(from, 0.05);
    float tau = sign(s) * 2.0 * asinh_(abs(s) * abs(s) * 30.0 / base + abs(s) * 4.0 / base) * (1.0 + 2.5 * max(uBend, 0.0) * s * s);
    vec2 d = exp(vec2(0.5, -0.5) * tau);
    vec2 on = d * base / level(d);
    vec2 g = uphill(on, base);
    float wide = to - from, slope = max(length(g), 0.05);
    float in_ = 0.0, high = aBand.w;
    vec3 n = vec3(0.0, 1.0, 0.0);
    vec3 down = -normalize(vec3((g.x - g.y), 0.0, -(g.x + g.y)) + 1e-6);
    if (k < 0.5) { in_ = -0.07; high = aBand.z - 0.05; n = down; }
    else if (k < 1.5) { in_ = -0.045; high = mix(aBand.z, aBand.w, 0.55); n = down; }
    else if (k < 2.5) { in_ = 0.0; high += 0.055; n = normalize(down + vec3(0.0, 0.6, 0.0)); }
    else if (k < 3.5) { in_ = min(0.035 * slope, 0.08 * wide); high += 0.07; }
    else if (k < 4.5) { in_ = min(0.09 * slope, 0.16 * wide); high += 0.05; n = normalize(vec3(0.0, 1.0, 0.0) - down * 0.5); }
    else if (k < 5.5) { in_ = min(0.15 * slope, 0.25 * wide); high -= 0.05; n = normalize(vec3(0.0, 1.0, 0.0) - down); }
    else { in_ = mix(min(0.11 * slope, 0.19 * wide), wide - 0.02, (k - 6.0) * 0.5); }
    vLevel = max(from + in_, 0.0);
    // Every taste of the family grows evenly along a straight way out from nothing
    vBasket = clamp(d * vLevel / level(d), 0.0, 75.0);
    vPart = k;
    vBand = aBand;
    vNormal = n;
    vPlace = toRoom(vBasket, high);
    gl_Position = projectionMatrix * viewMatrix * vec4(vPlace, 1.0);
  }
`;

export const TERRACE_FRAGMENT = /* glsl */ `
  ${COMMON}${LAND_GLSL}${LIGHT}
  varying vec3 vPlace;
  varying vec2 vBasket;
  varying float vLevel;
  varying float vPart;
  varying vec3 vNormal;
  flat varying vec4 vBand;
  const vec3 EARTH = vec3(0.070, 0.043, 0.029);
  void main() {
    if (forest(vBasket, vLevel) > 0.0) discard;
    vec3 toEye = cameraPosition - vPlace;
    float far = length(toEye);
    vec3 v = toEye / far;
    float pixel = far * uPixel;
    float across = vBasket.x - vBasket.y;
    float over = beyond(vBasket);
    bool best = abs(vBand.x - uBest) < 1e-4;
    float gold = best ? alight(across) : 0.0;
    float shown = uShown * step(abs(vBand.x - uGold.w), 1e-3);
    vec3 c;
    if (vPart < 5.5) {
      // A bank of wet earth, with grass along its top
      vec2 at = vec2(vPlace.x * 1.3 + vPlace.z * 0.25, vPlace.y);
      float grain = fbm(at * vec2(5.0, 16.0)), tuft = fbm(vec2(at.x * 3.1, 2.0));
      vec3 n = normalize(vNormal + 0.5 * vec3(noise(at * vec2(9.0, 21.0)) - 0.5, 0.0, noise(at * vec2(9.0, 21.0) + 7.0) - 0.5) * (1.0 - smoothstep(0.02, 0.08, pixel)));
      float top = vPart + 0.0;
      float blades = noise(vec2(at.x * 46.0, 3.0)) * 0.7 + 0.5 * tuft;
      float green = smoothstep(0.35, 0.75, tuft * 0.9 + 0.28) * smoothstep(0.55, 1.15, top - blades * 1.1 + 0.55) * (1.0 - 0.75 * smoothstep(3.4, 4.6, top));
      // From close by, single stems hang over the earth
      float stems = mix(0.62, noise(vec2(at.x * 95.0 + 2.0 * noise(at * 9.0), at.y * 7.0)) * 0.75 + 0.5 * noise(vec2(at.x * 210.0, at.y * 16.0)), 1.0 - smoothstep(0.004, 0.02, pixel));
      vec3 skin = EARTH * (0.45 + 1.15 * grain) * (0.7 + 0.5 * stems);
      skin = mix(skin, vec3(0.16, 0.115, 0.075) * (0.6 + 0.7 * grain), smoothstep(2.4, 3.0, top) * 0.55);
      vec3 grass = mix(vec3(0.055, 0.098, 0.022), vec3(0.15, 0.17, 0.045), noise(at * vec2(27.0, 3.0))) * (0.35 + 1.15 * stems);
      skin = mix(skin, grass, green * 0.92);
      c = skin * dayLight(n) * mix(0.30, 0.72, smoothstep(1.2, 2.4, top));
      // Low sun comes through the grass and along the tops of the banks
      c += vec3(1.0, 0.56, 0.20) * uDay * (1.0 - 0.75 * over) * smoothstep(1.7, 2.3, top) * (1.0 - smoothstep(3.2, 4.4, top)) * (0.10 + 0.22 * green * blades);
      c *= 1.0 - 0.5 * smoothstep(0.9, 0.0, top);
      c *= shadeOf(over);
      // and the best terrace throws its light on its own bank
      c += gold * skin * vec3(2.8, 1.2, 0.3) * smoothstep(0.4, 2.2, top) + shown * skin * vec3(2.0, 2.3, 2.6) * smoothstep(1.0, 2.5, top);
    } else {
      vec2 g = uphill(vBasket, vLevel);
      float slope = max(length(g), 0.05);
      float in_ = (vLevel - vBand.x) / slope, back = (vBand.y - vLevel) / slope;
      vec3 up = normalize(vec3(g.x - g.y, 0.0, -(g.x + g.y)));
      float band = bandOf(vBand.xy), pool = poolOf(across, band), kind = kindOf(pool, band);
      // Small waves where a breath of wind passes, and still water elsewhere
      float gust = smoothstep(0.50, 0.72, fbm(vPlace.xz * 0.23 + uTime * vec2(0.05, 0.02) + pool * 0.13));
      float near = 1.0 - smoothstep(0.010, 0.05, pixel);
      vec2 w = vPlace.xz * 7.0 + uTime * vec2(0.5, 0.3);
      vec2 wave = vec2(noise(w) - noise(w + vec2(0.35, 0.0)), noise(w) - noise(w + vec2(0.0, 0.35))) * (0.018 + 0.10 * gust) * (0.35 + 0.65 * near);
      wave += vec2(noise(vPlace.xz * 1.1 + uTime * 0.10) - 0.5, noise(vPlace.xz * 1.1 + 9.0 - uTime * 0.08) - 0.5) * 0.035;
      vec3 n = normalize(vec3(wave.x, 1.0, wave.y));
      vec3 r = reflect(-v, n);
      r.y = abs(r.y);
      vec3 seen = sky(normalize(vec3(r.x, r.y * uGlass, r.z)), near) * 1.15;
      // Behind the pool stands the bank of the next terrace, and it is mirrored too
      float flat_ = max(length(r.xz), 1e-3);
      float reach = back / max(dot(r.xz / flat_, up.xz), 0.06) * r.y / flat_;
      float wall = 0.32 * (rise(vBand.y) - vBand.w);
      float hidden = smoothstep(wall + 0.05 + 0.1 * gust, wall - 0.05, reach);
      vec3 earth = EARTH * vec3(0.7, 0.8, 1.1) + vec3(0.02, 0.035, 0.008) * smoothstep(wall * 0.6, wall, reach);
      // The low sun lies on the water in a broken path of light
      float aside = atan(r.x, -r.z) - atan(uSun.x, -uSun.z);
      float streak = noise(vPlace.xz * vec2(3.0, 15.0) + uTime * vec2(0.2, 0.5)) * (0.5 + 0.5 * noise(vPlace.xz * vec2(1.1, 5.0) - uTime * 0.15));
      seen += vec3(2.0, 1.05, 0.38) * uDay * exp(-aside * aside * 26.0) * smoothstep(0.62, 0.20, r.y) * smoothstep(0.16, 0.55, streak);
      seen = mix(seen, earth * dayLight(vec3(0.0, 0.5, 0.8)) * 0.7, hidden * 0.95);
      // The path on its posts is mirrored where the ground before it is under water
      vec2 go = vec2(r.x - r.z, -r.x - r.z) * 0.70711;
      float gains = dot(go, uCost.xy), ahead = (1.0 - dot(vBasket, uCost.xy)) / (abs(gains) < 1e-4 ? 1e-4 : gains);
      float high = vPlace.y + r.y * ahead, part = (vBasket.x + go.x * ahead) * uCost.x;
      float blur = 0.03 + 0.02 * ahead * (1.0 + 3.0 * gust);
      float beam = smoothstep(0.07 + blur, 0.05, abs(high - uPath.x + 0.05));
      float post = smoothstep(0.045 + 0.5 * blur, 0.03, abs(fract(part * POSTS) - 0.5) / (POSTS * max(uCost.x, 0.01))) * step(high, uPath.x);
      seen *= 1.0 - 0.85 * max(beam, post) * step(0.0, ahead) * step(ahead, 9.0) * step(0.0, part) * step(part, uPath.y) * (1.0 - hidden);
      float glass = mix(0.86, 1.0, pow(1.0 - max(0.0, v.y), 2.0));
      c = mix(EARTH * 0.7 * dayLight(vec3(0.0, 1.0, 0.0)), seen, glass);
      // The near edge is shallow, and the bank keeps a dark wet rim
      float rim = smoothstep(0.19, 0.08, in_) + 0.7 * smoothstep(0.14, 0.02, back);
      c *= 1.0 - 0.5 * clamp(rim, 0.0, 1.0);

      // Young rice stands in rows in some pools, and in a few the crop is ripe
      float open = best ? 0.0 : 1.0;
      float young = open * step(kind, 0.26), ripe = open * step(0.93, kind);
      float patchy = smoothstep(0.26, 0.46, fbm(vPlace.xz * 0.55 + pool * 5.0));
      float grown = young * patchy * smoothstep(0.2, 0.5, in_) * smoothstep(0.1, 0.35, back);
      vec2 rows = vBasket / 0.17;
      float tip = smoothstep(0.42, 0.12, length(fract(rows + 0.5) - 0.5) + 0.25 * (hash(floor(rows + 0.5)) - 0.5));
      float seenRows = 1.0 - smoothstep(0.012, 0.030, pixel);
      float rowAt = smoothstep(0.25, 0.75, 0.5 + 0.5 * sin(in_ * 22.0 + 1.5 * noise(vPlace.xz)));
      float cover = grown * smoothstep(0.0025, 0.008, pixel) * mix(0.30 + 0.38 * rowAt, tip * 0.95, seenRows);
      vec3 leaf = mix(vec3(0.060, 0.17, 0.030), vec3(0.16, 0.28, 0.045), noise(vPlace.xz * 1.3)) * dayLight(vec3(0.0, 0.8, 0.5)) * 1.1;
      c = mix(c, leaf, clamp(cover, 0.0, 0.92));
      float ears = fbm(vPlace.xz * vec2(6.0, 10.0) + 0.3 * sin(uTime * 0.7 + vPlace.x));
      vec3 crop = mix(vec3(0.20, 0.13, 0.015), vec3(0.58, 0.39, 0.060), ears) * dayLight(vec3(0.0, 0.8, 0.5)) * 0.95;
      c = mix(c, crop, ripe * smoothstep(0.12, 0.3, in_) * smoothstep(0.02, 0.16, back));

      // No pool has straight sides: mud and grass reach into it, and round its corners
      float side = best ? 9.0 : max(fromBank(across, pool, band) * 0.62 - 0.10, 0.001);
      float shore = pow(pow(max(in_ - 0.06, 0.001), -3.0) + pow(max(back + 0.02, 0.001), -3.0) + pow(side, -3.0), -0.3333);
      float ragged = 0.03 + 0.20 * smoothstep(0.45, 0.80, fbm(vPlace.xz * 1.1 + pool)) + 0.04 * noise(vPlace.xz * 11.0);
      float dry = smoothstep(ragged + 0.025 + pixel, ragged - 0.015 - pixel, shore);
      float damp = smoothstep(ragged + 0.13, ragged, shore);
      if (best) { dry *= smoothstep(0.10, 0.03, shore); damp *= 0.5; }
      float lump = fbm(vPlace.xz * 9.0);
      vec3 mud = mix(EARTH * 1.5, mix(vec3(0.060, 0.095, 0.024), vec3(0.13, 0.15, 0.040), lump), smoothstep(0.40, 0.58, fbm(vPlace.xz * 3.1 + 5.0))) * (0.55 + 0.9 * lump) * dayLight(vec3(0.0, 1.0, 0.0));
      c *= 1.0 - 0.38 * damp;
      c = mix(c, mud, dry);

      c *= shadeOf(over);
      // The best terrace holds the sunrise from one end to the other
      vec2 flow = vPlace.xz * vec2(0.55, 3.4) + vec2(uTime * 0.05, uTime * 0.11);
      float swell = fbm(flow + 0.9 * fbm(flow * 0.6 + uTime * 0.03));
      float thread = pow(1.0 - abs(2.0 * fbm(vPlace.xz * vec2(1.3, 8.0) + uTime * vec2(0.10, 0.22)) - 1.0), 9.0);
      float sun = exp(-aside * aside * 7.0);
      vec3 fire = mix(vec3(0.50, 0.095, 0.012), vec3(1.15, 0.36, 0.040), smoothstep(0.28, 0.52, swell));
      fire = mix(fire, vec3(1.60, 0.72, 0.12), smoothstep(0.48, 0.70, swell + 0.12 * sun));
      fire += vec3(1.7, 1.1, 0.42) * thread * (0.2 + 0.7 * sun);
      fire = mix(fire, vec3(0.20, 0.050, 0.014), hidden * 0.82);
      fire *= 1.0 - 0.5 * damp;
      c = mix(c, mix(fire, mud * vec3(2.6, 1.3, 0.6), dry * 0.8), gold);
      c = mix(c, c * 1.35 + vec3(0.26, 0.36, 0.42), shown * (0.85 - 0.75 * gold));
    }
    gl_FragColor = vec4(air(c, vPlace), 1.0);
  }
`;

export const CROSS_VERTEX = /* glsl */ `
  attribute vec2 aMark;
  varying vec3 vPlace;
  varying vec2 vMark;
  void main() { vPlace = position; vMark = aMark; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }
`;
export const CROSS_FRAGMENT = /* glsl */ `
  ${COMMON}${LAND_GLSL}${LIGHT}
  varying vec3 vPlace;
  varying vec2 vMark;
  void main() {
    vec2 b = vec2(vPlace.x - vPlace.z, -vPlace.x - vPlace.z) * 0.70711;
    if (forest(b, level(b)) > 0.0) discard;
    float grain = fbm(vPlace.xz * 11.0);
    vec3 skin = mix(vec3(0.075, 0.048, 0.032), vec3(0.07, 0.105, 0.028), smoothstep(0.42, 0.62, grain)) * (0.6 + 0.7 * grain);
    vec3 c = skin * dayLight(normalize(vec3(vMark.x * 0.8, 1.0, 0.25))) * 1.25;
    c += vec3(1.0, 0.56, 0.20) * uDay * 0.06 * (1.0 - abs(vMark.x));
    c *= shadeOf(beyond(b));
    c += (abs(vMark.y - uBest) < 1e-4 ? alight(b.x - b.y) : 0.0) * skin * vec3(5.0, 2.1, 0.55);
    gl_FragColor = vec4(air(c, vPlace), 1.0);
  }
`;

/** The mountain that is not terraced: its wooded top, and its sides */
const MOUNTAIN = /* glsl */ `
  float mountain(vec2 b) {
    vec2 c = max(b, 0.0);
    float o = length(b - c), u = level(c), rough = fbm(b * 0.21 + 3.0) - 0.48;
    float h = rise(min(u, TOP)) + 0.07;
    float above = max(u - TOP, 0.0);
    h += 0.10 * above - 0.075 * above * above + 2.4 * rough * smoothstep(0.0, 4.0, above);
    // It dips under the terraces, so that no gap opens between them
    h -= o < 1e-4 ? smoothstep(0.02, -0.16, forest(c, u)) * smoothstep(0.0, 0.5, min(c.x, c.y)) : 0.0;
    // Far along the axes the ridge runs down into the valley
    float out_ = max(max(c.x, c.y) - 40.0, 0.0);
    h -= 0.03 * out_ * out_;
    h -= 0.30 * o + 0.040 * o * o + 2.6 * rough * smoothstep(0.6, 5.0, o) * -1.0;
    return h;
  }
`;
export const FLANK_VERTEX = /* glsl */ `
  ${COMMON}${LAND_GLSL}${MOUNTAIN}
  varying vec3 vPlace;
  varying vec2 vBasket;
  varying vec3 vNormal;
  void main() {
    vBasket = position.xy;
    float h = mountain(vBasket);
    vec2 e = vec2(0.3, 0.0);
    float hx = (mountain(vBasket + e.xy) - h) / 0.3, hz = (mountain(vBasket + e.yx) - h) / 0.3;
    vNormal = normalize(vec3(-(hx - hz) * 0.7071, 1.0, (hx + hz) * 0.7071));
    vPlace = toRoom(vBasket, h);
    gl_Position = projectionMatrix * viewMatrix * vec4(vPlace, 1.0);
  }
`;
export const FLANK_FRAGMENT = /* glsl */ `
  ${COMMON}${LAND_GLSL}${LIGHT}
  varying vec3 vPlace;
  varying vec2 vBasket;
  varying vec3 vNormal;
  void main() {
    vec2 c = max(vBasket, 0.0);
    float o = length(vBasket - c);
    if ((o < 1e-4 && forest(c, level(c)) < -0.6) || max(c.x, c.y) > 72.0) discard;
    float grain = fbm(vPlace.xz * 6.0), patches = fbm(vPlace.xz * 0.9);
    vec3 skin = mix(vec3(0.014, 0.040, 0.024), vec3(0.045, 0.080, 0.032), patches) * (0.45 + 1.0 * grain);
    // A trodden path runs along each axis
    float path = smoothstep(0.62, 0.48, o + 0.16 * (grain - 0.5)) * step(1e-4, o);
    skin = mix(skin, vec3(0.21, 0.145, 0.095) * (0.55 + 0.8 * grain), path);
    vec3 col = skin * dayLight(normalize(vNormal)) * 1.1;
    gl_FragColor = vec4(air(col * mix(vec3(1.0), shadeOf(beyond(c)), step(0.01, c.x + c.y)), vPlace), 1.0);
  }
`;

export const TREE_VERTEX = /* glsl */ `
  ${COMMON}${LAND_GLSL}${MOUNTAIN}
  attribute vec4 aTree; // where it stands, its size, and a number of its own
  varying vec3 vPlace;
  varying vec2 vAt;
  varying vec2 vBasket;
  varying float vSeed;
  varying vec3 vRight;
  void main() {
    vBasket = aTree.xy;
    vec2 c = max(vBasket, 0.0);
    float o = length(vBasket - c);
    float size = aTree.z * (o < 1e-4 ? smoothstep(0.0, 0.12, forest(c, level(c))) : 1.0);
    vec3 foot = toRoom(vBasket, mountain(vBasket));
    vec3 right = normalize(vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]));
    vec3 up = normalize(vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]) + vec3(0.0, 0.6, 0.0));
    float sway = 0.03 * sin(uTime * 0.9 + aTree.w * 40.0) * position.y;
    vPlace = foot + (right * (position.x + sway) + up * (position.y * (0.9 + 0.5 * aTree.w) + 0.62)) * size;
    vRight = right;
    vAt = position.xy;
    vSeed = aTree.w;
    gl_Position = size < 0.02 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * viewMatrix * vec4(vPlace, 1.0);
  }
`;
export const TREE_FRAGMENT = /* glsl */ `
  ${COMMON}${LAND_GLSL}${LIGHT}
  varying vec3 vPlace;
  varying vec2 vAt;
  varying vec2 vBasket;
  varying float vSeed;
  varying vec3 vRight;
  void main() {
    // Clumps of leaves, each a small dome with its own light and shade
    float s = vSeed * 91.0;
    vec2 q = vAt;
    float body = 0.80 - length(q * vec2(1.0, 0.92)) + 0.42 * (fbm(q * 2.3 + s) - 0.5) + 0.16 * (noise(q * 13.0 + s) - 0.5);
    float soft = max(fwidth(body), 0.01);
    float there = smoothstep(-soft, soft, body);
    if (there < 0.35) discard;
    float lumps = fbm(q * 3.1 + s + vec2(0.0, 0.25)) - fbm(q * 3.1 + s - vec2(0.0, 0.25));
    float leaves = noise(q * 17.0 + s);
    vec3 n = normalize(vRight * q.x * 0.8 + vec3(0.0, 0.35 + 0.75 * q.y - 2.1 * lumps, 0.0) + vec3(0.0, 0.0, 0.55));
    vec3 skin = mix(vec3(0.010, 0.040, 0.030), vec3(0.036, 0.085, 0.034), fract(vSeed * 7.0) * 0.8 + 0.3 * (leaves - 0.5)) * (0.55 + 0.9 * leaves);
    vec3 c = skin * dayLight(n) * (0.55 + 0.65 * smoothstep(-0.9, 0.7, q.y)) * 1.1;
    // The sun behind it catches the top
    c += vec3(0.85, 0.42, 0.13) * uDay * smoothstep(0.22, 0.0, body) * smoothstep(0.1, 0.8, q.y) * 0.13;
    vec2 b = max(vBasket, 0.0);
    c *= mix(vec3(1.0), shadeOf(beyond(b)), step(0.01, b.x + b.y));
    gl_FragColor = vec4(air(c, vPlace), there);
  }
`;

export const SHOOT_VERTEX = /* glsl */ `
  ${COMMON}${LAND_GLSL}
  attribute vec3 aRoot;
  varying vec3 vPlace;
  varying vec2 vBasket;
  varying float vUp;
  varying float vSeed;
  uniform float uNear; // these are drawn only from close by
  void main() {
    vBasket = aRoot.xy;
    float u = level(vBasket);
    vec2 t = terrace(u);
    float slope = length(uphill(vBasket, u)), band = bandOf(t);
    float kind = kindOf(poolOf(vBasket.x - vBasket.y, band), band);
    float in_ = (u - t.x) / slope, back = (t.y - u) / slope;
    bool grows = (kind < 0.26 && band < 90.0) || (band > 90.0 && in_ > 1.02);
    float size = grows && in_ > 0.24 && back > 0.12 ? uNear * (0.13 + 0.05 * aRoot.z) : 0.0;
    float turn = aRoot.z * 6.28;
    vec3 p = position;
    p.xz = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * p.xz;
    p.x += 0.16 * p.y * p.y * sin(uTime * 1.3 + vBasket.x * 1.7 + vBasket.y);
    vPlace = toRoom(vBasket, rise(t.x)) + p * size;
    vUp = position.y;
    vSeed = aRoot.z;
    gl_Position = size < 0.001 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * viewMatrix * vec4(vPlace, 1.0);
  }
`;
export const SHOOT_FRAGMENT = /* glsl */ `
  ${COMMON}${LAND_GLSL}${LIGHT}
  varying vec3 vPlace;
  varying vec2 vBasket;
  varying float vUp;
  varying float vSeed;
  void main() {
    vec3 leaf = mix(vec3(0.060, 0.16, 0.030), vec3(0.22, 0.34, 0.055), vSeed * 0.6 + vUp * 0.5);
    vec3 c = leaf * dayLight(vec3(0.0, 0.7, 0.6)) * (0.45 + 1.1 * vUp);
    c += vec3(0.30, 0.28, 0.06) * (0.25 + 0.75 * uDay) * vUp * 0.5;
    gl_FragColor = vec4(air(c * shadeOf(beyond(vBasket)), vPlace), 1.0);
  }
`;

export const LINE_VERTEX = /* glsl */ `
  ${LAND_GLSL}
  uniform vec4 uEnds; // cups and strides at the two ends of what has been drawn
  uniform vec2 uView; // the picture, in pixels
  uniform float uWide;
  uniform float uRaised; // 1 for the path itself, and 0 for its footprint on the ground
  uniform vec2 uPath;
  varying float vSide;
  varying vec2 vBasket;
  varying vec3 vPlace;
  vec3 on(float t) {
    vec2 b = mix(uEnds.xy, uEnds.zw, clamp(t, 0.0, 1.0));
    float u = level(b);
    vec2 s = terrace(u);
    float ground = mix(rise(s.x), rise(s.y), clamp(1.0 - (s.y - u) / 0.07, 0.0, 1.0)) + 0.06;
    return toRoom(b, mix(ground, uPath.x + 0.03, uRaised));
  }
  void main() {
    vSide = position.y;
    vBasket = mix(uEnds.xy, uEnds.zw, position.x);
    vPlace = on(position.x);
    vec4 a = projectionMatrix * viewMatrix * vec4(on(position.x - 0.004), 1.0), b = projectionMatrix * viewMatrix * vec4(on(position.x + 0.004), 1.0);
    vec2 way = normalize((b.xy / b.w - a.xy / a.w) * uView + 1e-5);
    gl_Position = projectionMatrix * viewMatrix * vec4(vPlace, 1.0);
    gl_Position.xy += vec2(-way.y, way.x) * position.y * uWide / uView * gl_Position.w;
    gl_Position.z -= 0.0012 * gl_Position.w;
  }
`;
export const LINE_FRAGMENT = /* glsl */ `
  varying float vSide;
  uniform float uSeen;
  void main() {
    float a = abs(vSide);
    float core = smoothstep(0.42, 0.20, a), halo = pow(max(0.0, 1.0 - a), 2.0);
    gl_FragColor = vec4(vec3(1.9, 1.45, 0.95) * core + vec3(1.0, 0.55, 0.22) * halo * 0.20, uSeen * max(core, halo * 0.45));
  }
`;

export const SOLID_VERTEX = /* glsl */ `
  attribute vec4 aColour;
  varying vec3 vPlace;
  varying vec3 vNormal;
  varying vec4 vColour;
  uniform float uTime;
  uniform float uMoves; // 1 for flags, 2 for birds
  void main() {
    vec3 p = position, n = normal;
    vec3 foot = instanceMatrix[3].xyz;
    if (uMoves > 0.5 && uMoves < 1.5 && p.x > 0.03) {
      float w = p.x * 7.0 - uTime * 4.2 + foot.x * 1.7;
      p.z += 0.09 * p.x * sin(w);
      p.y -= 0.10 * p.x * p.x;
      n = normalize(vec3(-0.5 * cos(w), 0.0, 1.0));
    }
    if (uMoves > 1.5) p.y += (0.25 + sin(uTime * 5.0 + foot.z * 3.0)) * abs(p.x) * 0.5;
    vec4 at = modelMatrix * instanceMatrix * vec4(p, 1.0);
    vPlace = at.xyz;
    vNormal = mat3(instanceMatrix) * n;
    vColour = aColour;
    gl_Position = projectionMatrix * viewMatrix * at;
  }
`;
export const SOLID_FRAGMENT = /* glsl */ `
  ${COMMON}${LIGHT}
  varying vec3 vPlace;
  varying vec3 vNormal;
  varying vec4 vColour;
  void main() {
    vec3 v = normalize(cameraPosition - vPlace), n = normalize(vNormal);
    if (dot(n, v) < 0.0) n = -n;
    vec3 c;
    if (vColour.a > 0.9) c = vColour.rgb * 1.9;
    else {
      float straw = 0.72 + 0.56 * noise(vPlace.xz * vec2(38.0, 38.0) + vPlace.y * vec2(5.0, 17.0));
      c = vColour.rgb * straw * dayLight(n) * 1.15;
      c += vColour.rgb * vColour.a * vec3(1.5, 0.95, 0.55) * uDay * max(0.15, dot(-v, uSun));
      vec2 b = vec2(vPlace.x - vPlace.z, -vPlace.x - vPlace.z) * 0.70711;
      c *= mix(vec3(1.0), shadeOf(beyond(b)), step(0.0, min(b.x, b.y)) * step(vPlace.y, 9.0) * 0.8);
    }
    gl_FragColor = vec4(air(c, vPlace), 1.0);
  }
`;

/** Lights: the walker's lantern, and one left at each place where the best basket has been */
export const GLOW_VERTEX = /* glsl */ `
  attribute vec2 aGlow; // how bright, and how large
  varying float vGlow;
  uniform float uRows;
  void main() {
    vGlow = aGlow.x;
    vec4 at = viewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * at;
    gl_Position.z -= 0.002 * gl_Position.w;
    gl_PointSize = aGlow.y * uRows * projectionMatrix[1][1] * 0.5 / -at.z;
  }
`;
export const GLOW_FRAGMENT = /* glsl */ `
  varying float vGlow;
  void main() {
    float r = length(gl_PointCoord - 0.5) * 2.0;
    float halo = pow(max(0.0, 1.0 - r), 3.0), core = smoothstep(0.085, 0.04, r);
    gl_FragColor = vec4((vec3(1.0, 0.48, 0.14) * halo * 0.5 + vec3(2.2, 1.6, 0.9) * core) * vGlow, 1.0);
  }
`;
