/** The pond’s depth and the early sun, up and to the left */
const DEPTH = 0.85;

const COMMON = /* glsl */ `
  uniform float uTime;
  uniform vec4 uMap;          // the part of the pond that the maps cover: middle, and half its width and height
  uniform sampler2D uField;   // how far inside the leaves (or outside), shade of the flowers, light in the pools, and the pool that is pointed at
  uniform sampler2D uNoise;   // slopes of soft noise, the noise itself, and cells
  uniform vec2 uScreen;
  const vec3 SUN = vec3(-0.560, 0.640, -0.526);
  const vec3 SUNLIGHT = vec3(4.5, 3.75, 2.60);
  const vec3 SKYLIGHT = vec3(0.28, 0.42, 0.52);
  const float REACH = 0.6;
  vec2 onMap(vec2 p) { return (p - uMap.xy) / uMap.zw * 0.5 + 0.5; }
  vec4 field(vec2 p) { vec4 f = texture2D(uField, onMap(p)); f.r -= REACH; return f; }
  /** Sun through the trees that stand round the pond: broad soft shade, closing in towards the far bank */
  float dapple(vec2 p) {
    float n = texture2D(uNoise, p / 17.0 + vec2(0.11, 0.37) + uTime * vec2(0.0007, 0.0004)).b;
    float m = texture2D(uNoise, p / 6.3 + vec2(0.6, 0.2) - uTime * vec2(0.0011, 0.0006)).b;
    float shaft = (p.x * 0.80 - p.y * 0.60 + 1.9) / 2.3;
    float open = n * 0.62 + m * 0.26 + 0.26 * exp(-shaft * shaft) - 0.03 + 0.16 * smoothstep(-4.2, -0.6, p.y) - 0.30 * smoothstep(-2.5, -5.2, p.y);
    return mix(0.17, 1.0, smoothstep(0.47, 0.64, open));
  }
  /** More light where the finish will take some away at the corners */
  vec3 lens(vec3 c) {
    vec2 v = gl_FragCoord.xy / uScreen;
    vec2 d = (v - vec2(0.5, 0.56)) * vec2(min(uScreen.x / uScreen.y, 1.4), 1.0);
    return c / (1.0 - 0.26 * smoothstep(0.45, 1.1, length(d)));
  }
`;

/** Puts a thing into its own layer of depth, whatever its true height: `near` runs from 0 to 1 inside the layer */
const LAYER = /* glsl */ `
  vec4 layered(vec3 world, vec3 middle, float size, float back, float front) {
    vec4 at = projectionMatrix * viewMatrix * vec4(world, 1.0);
    float ahead = dot(normalize(cameraPosition - middle), world - middle) / size;
    at.z = at.w * mix(back, front, clamp(0.5 + 0.5 * ahead, 0.0, 1.0));
    return at;
  }
`;

const NOISE = /* glsl */ `
  float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float soft(vec2 p, float wrap) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
    vec2 a = mod(i, wrap), b = mod(i + 1.0, wrap);
    return mix(mix(hash(a), hash(vec2(b.x, a.y)), f.x), mix(hash(vec2(a.x, b.y)), hash(b), f.x), f.y);
  }
  float fbm(vec2 p, float wrap) {
    float s = 0.0, w = 0.5;
    for (int k = 0; k < 6; k++) { s += w * soft(p * wrap + float(k) * 7.3, wrap); wrap *= 2.0; w *= 0.52; }
    return s;
  }
`;

export const PLAIN_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

/** Baked once: a seamless square of noise */
export const NOISE_FRAGMENT = /* glsl */ `
  varying vec2 vUv;
  ${NOISE}
  void main() {
    float e = 1.0 / 512.0;
    float h = fbm(vUv, 4.0);
    vec2 slope = vec2(fbm(vUv + vec2(e, 0.0), 4.0) - h, fbm(vUv + vec2(0.0, e), 4.0) - h) / e;
    vec2 q = vUv * 14.0, c = floor(q);
    float near = 9.0, next = 9.0;
    for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
      vec2 o = c + vec2(i, j), w = mod(o, 14.0);
      float d = length(o + 0.15 + 0.7 * vec2(hash(w), hash(w + 31.7)) - q);
      if (d < near) { next = near; near = d; } else if (d < next) next = d;
    }
    gl_FragColor = vec4(slope, clamp(0.5 + (h - 0.49) * 1.9, 0.0, 1.0), next - near);
  }
`;

/** Baked once: a seamless bed of pebbles. Slopes of their tops, a number for each, and how high it stands. */
export const PEBBLE_FRAGMENT = /* glsl */ `
  varying vec2 vUv;
  ${NOISE}
  vec3 pebble(vec2 uv) {
    vec2 q = uv * 22.0, c = floor(q);
    float near = 9.0, next = 9.0, which = 0.0, size = 0.5;
    for (int j = -2; j <= 2; j++) for (int i = -2; i <= 2; i++) {
      vec2 o = c + vec2(i, j), w = mod(o, 22.0);
      vec2 d = o + 0.1 + 0.8 * vec2(hash(w + 3.1), hash(w + 47.7)) - q;
      float a = 3.1416 * hash(w + 9.9);
      d = vec2(cos(a) * d.x + sin(a) * d.y, cos(a) * d.y - sin(a) * d.x) * vec2(0.84, 1.14);
      float own = 0.30 + 0.26 * hash(w + 21.3);
      float far = length(d) - own;
      if (far < near) { next = near; near = far; size = own; which = hash(w + 71.1); } else if (far < next) next = far;
    }
    // A rounded top, pressed a little flat where it meets its neighbours
    float a = clamp(-near / size * 1.25, 0.0, 1.0), b = clamp((next - near) * 2.2, 0.0, 1.0);
    float up = a * b / max(a + b, 1e-4) * 2.0;
    up = clamp(up, 0.0, 1.0);
    return vec3(sqrt(up * (2.0 - up)), which, 0.0);
  }
  void main() {
    float e = 1.0 / 1024.0;
    vec3 a = pebble(vUv);
    vec2 slope = vec2(pebble(vUv + vec2(e, 0.0)).x - a.x, pebble(vUv + vec2(0.0, e)).x - a.x) * 9.0;
    gl_FragColor = vec4(clamp(slope * 0.5 + 0.5, 0.0, 1.0), a.y, a.x);
  }
`;

/** Baked once: tufts of ribbon weed. How young the blade is, how light it lies, and where there is any. */
export const WEED_FRAGMENT = /* glsl */ `
  varying vec2 vUv;
  ${NOISE}
  void main() {
    vec2 q = vUv * 6.0, c = floor(q);
    vec4 best = vec4(0.0);
    float top = -1.0;
    for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
      vec2 o = c + vec2(i, j), w = mod(o, 6.0);
      if (hash(w + 5.5) > 0.42) continue;
      vec2 d = q - o - 0.2 - 0.6 * vec2(hash(w + 3.3), hash(w + 17.1));
      float far = length(d), lean = 6.2832 * hash(w + 29.0);
      for (int k = 0; k < 11; k++) {
        float n = hash(w + float(k) * 1.37 + 0.5), m = hash(w + float(k) * 2.11 + 8.2);
        // Blades leave the root in a fan and bend the same way
        float a = lean + (float(k) - 5.0) * 0.20 + (n - 0.5) * 0.3 + (0.5 + 0.8 * m) * far * (hash(w + 2.0) > 0.5 ? 1.0 : -1.0);
        float tall = 0.45 + 0.50 * n;
        float off = dot(d, vec2(-sin(a), cos(a)));
        float along = dot(d, vec2(cos(a), sin(a)));
        float wide = 0.021 * sqrt(clamp(1.0 - along / tall, 0.0, 1.0)) * smoothstep(-0.02, 0.12, along);
        float in_ = smoothstep(wide, wide * 0.55, abs(off)) * step(0.0, along) * step(along, tall);
        if (in_ > 0.05 && m > top) { top = m; best = vec4(m, smoothstep(0.0, 0.6, along / tall) * (0.72 + 0.28 * smoothstep(0.0, wide, abs(off))), 0.0, in_); }
      }
    }
    gl_FragColor = best;
  }
`;

/**
 * Baked once: four kinds of leaf in the four quarters. Slopes of the surface, veins, and blotches.
 * 0 is a giant Victoria leaf, quilted between its veins. 1 is a lotus leaf. 2 is a small water lily’s, with its lobes closed over the slit. 3 is an older Victoria leaf.
 */
export const LEAF_BAKE = /* glsl */ `
  varying vec2 vUv;
  ${NOISE}
  float seed;
  /** Veins that leave the middle and fork on their way out. Returns how far the nearest is, and how thick it is there. */
  vec2 veins(vec2 p, float count, vec2 forks) {
    float r = length(p);
    float turn = atan(p.y, p.x) / 6.2831853;
    turn += (soft(p * 2.3 + seed, 64.0) - 0.5) * 0.030 * r;
    float a = turn * count;
    float cell = mod(floor(a), count);
    float c = fract(a) - 0.5 + (hash(vec2(cell, seed)) - 0.5) * 0.30 * smoothstep(0.0, 0.3, r);
    float wide = 0.021 * (1.05 - 0.72 * r);
    c = abs(c) - 0.25 * smoothstep(forks.x - 0.02, forks.x + 0.45, r);
    c = abs(c) - 0.125 * smoothstep(forks.y - 0.02, forks.y + 0.30, r);
    c = abs(c) - 0.062 * smoothstep(0.84, 1.05, r);
    return vec2(abs(c) * 6.2831853 * r / count, wide);
  }
  vec4 leaf(vec2 p, float kind) {
    float r = length(p);
    if (kind < 0.5 || kind > 2.5) {
      vec2 v = veins(p, 13.0, vec2(0.20, 0.52));
      // Cross veins, a little out of step from one sector to the next
      float turn = atan(p.y, p.x) / 6.2831853;
      float sector = floor(turn * 52.0);
      float ring = pow(r, 0.85) * 15.0 + hash(vec2(sector, seed + 2.0)) * 0.9 + soft(p * 6.0, 64.0) * 0.7;
      float cross_ = abs(fract(ring) - 0.5) / 15.0;
      float main_ = smoothstep(v.y * 1.25, v.y * 0.4, v.x);
      float fine = smoothstep(0.0075, 0.002, cross_) * smoothstep(0.12, 0.3, r) * 0.55;
      float puff = pow(smoothstep(0.0, 0.055, v.x) * (0.35 + 0.65 * smoothstep(0.0, 0.024, cross_)), 0.85);
      return vec4(puff * 0.0105 - main_ * 0.003, max(main_, fine), 0.0, 0.0);
    }
    if (kind < 1.5) {
      vec2 v = veins(p, 21.0, vec2(0.62, 0.86));
      float main_ = smoothstep(v.y * 1.0, v.y * 0.25, v.x);
      float eye = smoothstep(0.085, 0.06, r);
      // Long low folds between the veins
      float fold = smoothstep(0.0, 0.10, v.x) * 0.012 * smoothstep(0.1, 0.6, r);
      return vec4(fold + main_ * 0.004 - eye * 0.01, max(main_ * 0.9, eye), 0.0, 0.0);
    }
    // A water lily’s veins leave a point near the slit, and the slit is a fine dark line to the edge
    vec2 v = veins(p, 17.0, vec2(0.42, 0.72));
    float main_ = smoothstep(v.y * 0.8, v.y * 0.2, v.x) * 0.55;
    float slit = smoothstep(0.016, 0.006, abs(p.y + 0.05 * sin(p.x * 3.0))) * step(0.0, p.x);
    return vec4(-main_ * 0.003 - slit * 0.02, main_, slit, 0.0);
  }
  void main() {
    vec2 q = vUv * 2.0;
    vec2 quarter = floor(q);
    float kind = quarter.x + 2.0 * quarter.y;
    seed = kind * 11.3 + 1.7;
    vec2 p = (fract(q) * 2.0 - 1.0) * 1.03;
    float e = 1.0 / 900.0;
    vec4 a = leaf(p, kind);
    vec2 slope = vec2(leaf(p + vec2(e, 0.0), kind).x - a.x, leaf(p + vec2(0.0, e), kind).x - a.x) / e;
    float blotch = fbm(p * 0.22 + seed * 0.13, 16.0);
    gl_FragColor = vec4(clamp(slope * 0.5 + 0.5, 0.0, 1.0), a.y, a.z > 0.01 ? 1.0 - a.z : 0.02 + 0.9 * clamp(0.5 + (blotch - 0.49) * 2.6, 0.0, 1.0));
  }
`;

/** Rays of the sun, bent where they enter the water, are crowded together in some places on the bed: old area over new area is the light there */
export const NET_VERTEX = /* glsl */ `
  uniform float uTime;
  varying vec2 vOld;
  varying vec2 vNew;
  void main() {
    vec2 p = position.xy * 1.4 - 0.2;
    vec2 to = p;
    for (int k = 0; k < 9; k++) {
      float a = float(k) * 2.39996 + 0.4;
      vec2 m = floor(vec2(cos(a), sin(a)) * (1.6 + 0.62 * float(k)) + 0.5);
      float n = max(1.0, length(m));
      float t = 6.2831853 * dot(m, p) + uTime * (0.34 + 0.17 * sqrt(n)) * (mod(float(k), 2.0) * 2.0 - 1.0) + float(k) * 1.9;
      to += m / n * cos(t) * 0.026 / pow(n, 0.62);
    }
    vOld = p;
    vNew = to;
    gl_Position = vec4(to * 2.0 - 1.0, 0.0, 1.0);
  }
`;
export const NET_FRAGMENT = /* glsl */ `
  varying vec2 vOld;
  varying vec2 vNew;
  void main() {
    float before = length(dFdx(vOld)) * length(dFdy(vOld));
    float after = length(dFdx(vNew)) * length(dFdy(vNew));
    gl_FragColor = vec4(vec3(min(before / max(after, 1e-7), 6.0)), 1.0);
  }
`;

/** Maps of the pond, seen from straight above */
export const FIELD_VERTEX = /* glsl */ `
  attribute vec4 iSpot;
  uniform vec4 uMap;
  uniform float uSize;
  varying vec2 vAt;
  void main() {
    vAt = position.xy * (uSize + 0.6);
    gl_Position = vec4((iSpot.xy + vAt - uMap.xy) / uMap.zw, 0.0, 1.0);
  }
`;
export const FIELD_FRAGMENT = /* glsl */ `
  uniform float uSize;
  varying vec2 vAt;
  void main() { gl_FragColor = vec4(max(0.0, uSize + 0.6 - length(vAt)), 0.0, 0.0, 0.0); }
`;
export const POOL_VERTEX = /* glsl */ `
  uniform vec4 uMap;
  attribute vec2 aLit;
  varying vec2 vLit;
  void main() { vLit = aLit; gl_Position = vec4((position.xy - uMap.xy) / uMap.zw, 0.0, 1.0); }
`;
export const POOL_FRAGMENT = /* glsl */ `
  varying vec2 vLit;
  void main() { gl_FragColor = vec4(0.0, 0.0, vLit); }
`;

/** How high the leaf’s rim stands, against its radius */
const RIM = /* glsl */ `
  float rimHeight(float rim, float size, float turn, float seed) {
    float wave = 0.5 + 0.5 * sin(turn * 3.0 + seed * 20.0) * sin(turn * 5.0 + seed * 47.0);
    // A leaf seldom sits level: its rim stands higher on one side
    float tilt = 1.0 + 0.55 * fract(seed * 11.0) * cos(turn - seed * 31.0);
    return min(rim * tilt * (rim > 0.1 ? 0.88 + 0.12 * wave : 0.25 + 0.75 * wave), 0.105 / size);
  }
`;

export const RANK_VERTEX = /* glsl */ `
  attribute vec4 iSpot;       // x, z, place in the pile, kind
  attribute vec4 iLook;       // age, turn, rim, its own number
  uniform vec4 uMap;
  uniform float uSize;
  varying vec2 vAt;
  varying vec3 vOwn;
  void main() {
    vAt = position.xy;
    vOwn = vec3(iSpot.z, iLook.z, iLook.w);
    gl_Position = vec4((iSpot.xy + position.xy * uSize - uMap.xy) / uMap.zw, 1.0 - iSpot.z / 256.0, 1.0);
  }
`;
export const RANK_FRAGMENT = /* glsl */ `
  uniform float uSize;
  varying vec2 vAt;
  varying vec3 vOwn;
  ${RIM}
  void main() {
    float r = length(vAt);
    if (r > 1.0) discard;
    float h = rimHeight(vOwn.y, uSize, atan(vAt.y, vAt.x), vOwn.z);
    float top = 0.985 - 0.7 * h;
    float up = smoothstep(top - 0.09, top, r) * (1.0 - smoothstep(top, 1.0, r));
    gl_FragColor = vec4(vOwn.x + 1.0, up * h * uSize, 0.0, 1.0);
  }
`;

export const LEAF_VERTEX = /* glsl */ `
  ${LAYER}
  ${RIM}
  attribute vec4 aRing;
  attribute vec4 iSpot;
  attribute vec4 iLook;
  uniform float uSize;
  uniform float uTime;
  varying vec3 vWorld;
  varying vec3 vNormal;
  varying vec2 vLeaf;         // place on the leaf, 1 at its edge
  varying vec3 vRing;         // up the rim, whether on its outer face, how tall it is
  flat varying vec4 vSpot;
  flat varying vec4 vLook;
  void main() {
    float turn = atan(position.z, position.x);
    float h = rimHeight(iLook.z, uSize, turn, iLook.w);
    float stands = smoothstep(0.02, 0.10, h);
    // Inside the cone of sight lines over the disc: the rim leans in by 0.7 of its height
    float r = aRing.y > 0.0 || aRing.w > 0.5 ? 1.0 - 0.7 * h * aRing.y - aRing.z * mix(0.4, 1.0, stands) : aRing.x;
    float y = h * aRing.y + 0.004;
    vec3 middle = vec3(iSpot.x, 0.0, iSpot.y);
    vec3 dir = vec3(position.x, 0.0, position.z);
    vWorld = middle + (dir * r + vec3(0.0, y, 0.0)) * uSize;
    float lean = aRing.w > 0.5 ? 1.0 : -1.3 * smoothstep(0.0, 0.5, aRing.y) * (1.0 - 0.8 * smoothstep(0.9, 1.0, aRing.y));
    vNormal = normalize(vec3(0.0, 1.0, 0.0) + dir * lean * stands * 1.6);
    vLeaf = dir.xz * r;
    vRing = vec3(aRing.y, aRing.w, h);
    vSpot = iSpot;
    vLook = iLook;
    gl_Position = layered(vWorld, middle, uSize * 1.1, 0.94 - iSpot.z * 0.0045, 0.94 - iSpot.z * 0.0045 - 0.0043);
  }
`;

export const LEAF_FRAGMENT = /* glsl */ `
  ${COMMON}
  uniform sampler2D uRanks;
  uniform sampler2D uLeaves;
  uniform float uSize;
  varying vec3 vWorld;
  varying vec3 vNormal;
  varying vec2 vLeaf;
  varying vec3 vRing;
  flat varying vec4 vSpot;
  flat varying vec4 vLook;

  /** From the red of a new leaf through fresh and deep green to gold */
  vec3 pigment(float t) {
    vec3 c = mix(vec3(0.270, 0.030, 0.028), vec3(0.235, 0.085, 0.026), smoothstep(0.0, 0.18, t));
    c = mix(c, vec3(0.165, 0.245, 0.030), smoothstep(0.18, 0.40, t));
    c = mix(c, vec3(0.062, 0.190, 0.036), smoothstep(0.40, 0.62, t));
    c = mix(c, vec3(0.022, 0.112, 0.046), smoothstep(0.62, 0.86, t));
    return mix(c, vec3(0.430, 0.255, 0.028), smoothstep(0.90, 1.0, t));
  }
  void main() {
    float rank = vSpot.z + 1.0, kind = vSpot.w;
    float age = vLook.x, seed = vLook.w;
    float r = length(vLeaf);
    float c = cos(vLook.y), s = sin(vLook.y);
    vec2 own = mat2(c, s, -s, c) * vLeaf;
    vec2 quarter = vec2(mod(kind, 2.0), floor(kind / 2.0));
    vec4 skin = texture2D(uLeaves, (own / 1.03 * 0.5 + 0.5 + quarter) * 0.5);
    vec2 slope = (skin.rg - 0.5) * 2.0;
    slope = mat2(c, -s, s, c) * slope;
    bool lotus = kind > 0.5 && kind < 1.5;
    bool lily = kind > 1.5 && kind < 2.5;
    float outer = smoothstep(0.4, 0.6, vRing.y);

    // A breath of wind tips each leaf a little
    vec2 sway = 0.022 * vec2(sin(uTime * 0.7 + seed * 40.0), cos(uTime * 0.56 + seed * 70.0));
    // A lotus leaf is a shallow dish, and the others lie flat or arch slightly
    float bowl = lotus ? -0.46 * r : lily ? 0.34 * r * r : 0.06 * r;
    vec3 n = normalize(vNormal + vec3(-slope.x, 0.0, -slope.y) * (lotus ? 0.9 : 0.85) * (1.0 - outer) + vec3(sway.x + vLeaf.x * bowl + (seed - 0.5) * 0.34, 0.0, sway.y + vLeaf.y * bowl + (fract(seed * 7.0) - 0.5) * 0.34));

    // Young leaves are red. Each keeps its own age, so that no two are alike.
    float young = smoothstep(0.05, 0.30, uSize);
    float tone = mix(0.03 + 0.1 * seed, age, young);
    float blotch = skin.a;
    vec3 base = pigment(clamp(tone + (blotch - 0.5) * 0.07, 0.0, 1.0));
    if (lotus) base = mix(base, vec3(0.062, 0.165, 0.110), 0.55 * smoothstep(0.3, 0.5, tone) * (1.0 - smoothstep(0.88, 0.95, tone)));
    if (lily) {
      // Maroon flecks, as on the leaves of many garden lilies
      float fleck = smoothstep(0.60, 0.82, texture2D(uNoise, own * 0.55 + seed * 3.0).b) * step(0.55, fract(seed * 13.0));
      base = mix(base, vec3(0.085, 0.040, 0.022), 0.60 * fleck);
    }
    vec3 pale = mix(base * 1.5 + vec3(0.045, 0.055, 0.012), vec3(0.34, 0.37, 0.17), lotus ? 0.45 : 0.30);
    base = mix(base, pale, skin.b * (lily ? 0.66 : 0.62));
    // The margin browns with age, here and there
    float wear = smoothstep(0.80, 1.0, r) * smoothstep(0.52, 0.72, texture2D(uNoise, own * 0.21 + seed).b) * smoothstep(0.45, 0.8, age);
    base = mix(base, vec3(0.150, 0.075, 0.026), 0.7 * wear * (1.0 - outer));
    // Some are far gone: a dry brown border with a yellow line before it, and a tear or two. All of it is painted on the whole disc.
    float worn = step(0.58, fract(seed * 23.0)) * smoothstep(0.35, 0.55, age) * young;
    float turn = atan(own.y, own.x);
    float bite = 0.97 - 0.34 * smoothstep(0.42, 0.80, texture2D(uNoise, vec2(cos(turn), sin(turn)) * 0.16 + seed * 1.7).b) + 0.07 * (texture2D(uNoise, own * 0.9 + seed).b - 0.5);
    base = mix(base, vec3(0.380, 0.300, 0.050), 0.65 * worn * smoothstep(bite - 0.10, bite, r) * (1.0 - outer));
    vec3 dry = mix(vec3(0.085, 0.040, 0.018), vec3(0.230, 0.130, 0.055), texture2D(uNoise, own * 1.4 + seed).b);
    base = mix(base, dry, worn * smoothstep(bite - 0.012, bite + 0.012, r) * (1.0 - outer));
    for (int k = 0; k < 2; k++) {
      float at = fract(seed * (37.0 + 20.0 * float(k))) * 6.2832 - 3.1416, root = 0.55 + 0.25 * fract(seed * (53.0 + float(k)));
      float off = abs(sin(turn - at) * r + 0.025 * sin(r * 22.0 + seed * 9.0)) + 2.0 * step(cos(turn - at), 0.0);
      float gash = 0.055 * max(r - root, 0.0) / (1.0 - root);
      base = mix(base, vec3(0.240, 0.150, 0.045), worn * smoothstep(gash + 0.028, gash, off) * step(root, r) * (1.0 - outer));
      base = mix(base, vec3(0.016, 0.022, 0.014), worn * smoothstep(gash, gash * 0.6, off) * step(root, r) * (1.0 - outer));
    }
    if (lily && skin.a > 0.95) base *= 0.16;
    // The underside shows on the outer face of the rim: wine red, ribbed
    float ribs = 0.75 + 0.25 * sin(atan(own.y, own.x) * 52.0);
    vec3 under = mix(vec3(0.250, 0.040, 0.040), vec3(0.150, 0.130, 0.040), smoothstep(0.3, 0.9, fract(seed * 5.0))) * ribs;
    base = mix(base, under, outer);

    // Shadows: look towards the sun for anything that stands higher, in this leaf or in one that lies over it
    vec2 p = vWorld.xz;
    vec2 to = normalize(SUN.xz);
    float climb = SUN.y / length(SUN.xz);
    float lit = 0.0, crease = 0.0;
    float mine = vWorld.y;
    float jitter = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
    for (int k = 0; k < 8; k++) {
      float far = (float(k) + 0.35 + 0.65 * jitter) * 0.0200;
      vec2 q = onMap(p + to * far);
      vec4 m = texture2D(uRanks, q);
      float over = m.r > rank + 0.5 ? m.g + 0.066 : m.r > rank - 0.5 ? m.g : 0.0;
      lit = max(lit, smoothstep(0.0, 0.016, over - mine - far * climb) * (1.0 - 0.03 * float(k)));
    }
    for (int k = 0; k < 4; k++) {
      float a = float(k) * 1.5708 + 6.28 * jitter;
      crease += step(rank + 0.5, texture2D(uRanks, onMap(p + 0.036 * (0.4 + 0.6 * fract(jitter * 7.0)) * vec2(cos(a), sin(a)))).r) * 0.25;
    }
    vec4 f = field(p);
    float sun = (1.0 - lit) * (1.0 - f.g) * dapple(p);

    vec3 eye = normalize(cameraPosition - vWorld);
    float facing = dot(n, SUN);
    vec3 light = SUNLIGHT * sun * (max(facing, 0.0) * 0.85 + 0.10) + SKYLIGHT * (0.45 + 0.55 * n.y) * (1.0 - 0.55 * crease);
    vec3 col = base * light;
    // Light comes through the thin rim where the sun is behind it
    col += base * vec3(1.3, 1.1, 0.45) * SUNLIGHT * sun * max(-facing, 0.0) * 0.35;
    // Wax: a soft sheen on a lotus leaf, and a wet shine on the rest
    vec3 half_ = normalize(SUN + eye);
    float shine = lotus ? 0.20 * pow(max(dot(n, half_), 0.0), 14.0) : 0.34 * pow(max(dot(n, half_), 0.0), 46.0);
    col += SUNLIGHT * sun * shine * (1.0 - 0.7 * outer) * mix(vec3(0.16), vec3(0.15, 0.20, 0.17), float(lotus));
    float glance = pow(1.0 - max(dot(n, eye), 0.0), 4.0);
    col += vec3(0.42, 0.58, 0.68) * (0.018 + 0.30 * glance) * (1.0 - crease) * (0.35 + 0.65 * dapple(p));
    // The lip of the rim catches the light
    float lip = smoothstep(0.90, 1.0, vRing.x) * (1.0 - outer) * smoothstep(0.03, 0.12, vRing.z);
    col += lip * base * SUNLIGHT * sun * 0.5;
    col *= 1.0 + 0.5 * min(f.a, 1.0) * (1.0 - smoothstep(0.0, 0.5, f.r));
    gl_FragColor = vec4(lens(col), 1.0);
  }
`;

export const WATER_VERTEX = /* glsl */ `
  uniform float uLayer;
  varying vec3 vWorld;
  void main() {
    vWorld = vec3(position.x, 0.0, position.y);
    gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
    gl_Position.z = gl_Position.w * uLayer;
  }
`;

const WATER = /* glsl */ `
  ${COMMON}
  uniform sampler2D uNet;
  uniform sampler2D uPebbles;
  uniform float uClear;       // how far down the eye can see outside the pools: 1 as the opening begins
  uniform vec4 uRings[10];    // rings on the water: where, how long ago, and how strong
  varying vec3 vWorld;
  uniform float uSize;
  vec2 ripples(vec2 p) {
    vec2 s = texture2D(uNoise, p / 5.1 + uTime * vec2(0.0042, 0.0026)).rg * 0.0042 + texture2D(uNoise, p.yx / 2.2 - uTime * vec2(0.0060, 0.0075)).gr * 0.0011;
    for (int k = 0; k < 10; k++) {
      vec4 ring = uRings[k];
      if (ring.w <= 0.0) continue;
      vec2 d = p - ring.xy;
      float far = length(d) + 1e-4, front = ring.z * 0.52;
      float wave = sin((far - front) * 42.0) * exp(-pow((far - front + 0.10) * 7.0, 2.0)) * ring.w * exp(-ring.z * 0.9);
      s += d / far * wave;
    }
    // Each bud stands in small rings of its own, for as long as its pad is small
    float young = 1.0 - smoothstep(0.07, 0.15, uSize);
    if (young > 0.0) {
      vec2 e = vec2(0.012, 0.0);
      float gap = -field(p).r;
      vec2 out_ = -vec2(field(p + e).r - field(p - e).r, field(p + e.yx).r - field(p - e.yx).r) / 0.024;
      s += out_ * young * 0.115 * sin(gap * 62.0 - uTime * 2.6) * exp(-gap * 8.5) * smoothstep(0.0, 0.05, gap);
    }
    return s;
  }
  /** What the sun does a little way down: shade of the leaves and flowers, and the net of light */
  vec3 below(vec2 p, float deep, float sharp) {
    vec2 enters = p + SUN.xz / SUN.y * 0.62 * deep;
    vec4 f = field(enters);
    float shade = smoothstep(-0.02 - 0.10 * deep, 0.02 + 0.05 * deep, f.r);
    // Fine threads, strong in some places and faint in others, with a second and wider net faintly over them
    float one = textureLod(uNet, p / 1.35 + 0.1, sharp).r, two = textureLod(uNet, mat2(0.6, 0.8, -0.8, 0.6) * p / 2.3 + 0.4, sharp).r;
    float strong = smoothstep(0.30, 0.70, texture2D(uNoise, p / 4.7 + uTime * 0.004).b);
    float net = 0.44 + mix(0.22, 1.0, strong) * (0.46 * pow(one, 1.35) + 0.16 * two);
    return vec3(1.0 - 0.90 * max(shade, f.g * 0.8), net, dapple(enters));
  }
`;

/** The bed of the pond, seen through the water */
export const BED_FRAGMENT = /* glsl */ `
  ${WATER}
  uniform sampler2D uWeed;
  // The sun under water, which stands steeper there
  const vec3 LOW = vec3(-0.421, 0.816, -0.396);
  /** Slopes as they lie in the pond, a number for each stone, and its height */
  vec4 few(vec2 q) { return texture2D(uPebbles, q / 7.3 + 0.3); }
  vec4 many(vec2 q) { return texture2D(uPebbles, q.yx / 2.3 + 0.7).grba; }
  float isLarge(vec4 s) { return smoothstep(0.74, 0.76, s.b) * smoothstep(0.34, 0.48, s.a); }
  vec3 stone(float w) {
    vec3 c = mix(vec3(0.110, 0.105, 0.105), vec3(0.300, 0.275, 0.245), smoothstep(0.0, 0.45, w));
    c = mix(c, vec3(0.370, 0.240, 0.125), smoothstep(0.46, 0.50, w));
    c = mix(c, vec3(0.170, 0.160, 0.140), smoothstep(0.62, 0.65, w));
    c = mix(c, vec3(0.360, 0.130, 0.075), smoothstep(0.78, 0.81, w));
    return mix(c, vec3(0.560, 0.500, 0.410), smoothstep(0.89, 0.92, w));
  }
  void main() {
    vec2 p = vWorld.xz;
    vec2 slope = ripples(p);
    vec3 ray = refract(normalize(vWorld - cameraPosition), normalize(vec3(-slope.x, 1.0, -slope.y)), 0.75);
    vec2 down = ray.xz / max(-ray.y, 0.2);
    vec2 bed = p + down * ${DEPTH};
    vec4 f = field(p);
    float pool = f.b;

    vec4 broad = texture2D(uNoise, bed / 7.0);
    vec4 stones = few(bed), pebbles = many(bed);
    vec3 silt = mix(vec3(0.120, 0.098, 0.064), vec3(0.245, 0.210, 0.145), broad.b) * (0.80 + 0.40 * texture2D(uNoise, bed * 1.9).b);
    // Pebbles lie in drifts, with a few larger stones half sunk in the silt
    float drift = smoothstep(0.40, 0.62, texture2D(uNoise, bed / 9.0 + 0.55).b + 0.13 * uClear);
    float small = smoothstep(0.10, 0.30, pebbles.a * drift);
    float large = isLarge(stones);
    vec2 tops = (pebbles.rg - 0.5) * 1.5 * small * (1.0 - large) + (stones.rg - 0.5) * 2.2 * large;
    float which = mix(pebbles.b, fract(stones.b * 17.0), large);
    vec3 rock = stone(which) * (0.50 + 1.00 * texture2D(uNoise, vec2(bed.x * 0.8 + bed.y * 0.5, bed.y * 1.9 - bed.x * 0.7) * mix(1.3, 0.62, large) + which * 5.0).b);
    vec3 c = mix(silt, rock, max(small, large));
    c *= 1.0 - 0.60 * drift * (1.0 - smoothstep(0.0, 0.35, pebbles.a)) * (1.0 - large);
    // Each is round, with a sunny side and a side in shade
    vec3 round_ = normalize(vec3(-tops.x, 1.0, -tops.y));
    c *= 0.22 + 0.96 * max(dot(round_, LOW), 0.0);
    // and lays a soft shadow on the silt behind it
    vec2 back = LOW.xz / length(LOW.xz);
    float fallen = 0.0;
    for (int k = 1; k <= 3; k++) fallen = max(fallen, isLarge(few(bed + back * 0.032 * float(k))) * (1.0 - 0.22 * float(k)));
    float speck = smoothstep(0.30, 0.75, many(bed + back * 0.020).a * drift) * (1.0 - small);
    c *= 1.0 - 0.72 * max(fallen, speck * 0.7) * (1.0 - large);
    // Fine gravel, where the eye is close enough
    vec4 gravel = texture2D(uPebbles, mat2(0.8, 0.6, -0.6, 0.8) * bed / 0.93);
    c *= 1.0 + uClear * (1.0 - small) * (1.0 - large) * (0.55 * (gravel.b - 0.5) * gravel.a - 0.42 * dot(gravel.rg - 0.5, -SUN.xz));
    // Ribbon weed, rooted in the bed and combed by the slow water. It is never round, so that nobody takes it for a pad.
    vec2 comb = 0.035 * vec2(sin(uTime * 0.40 + bed.y * 1.3), cos(uTime * 0.33 + bed.x * 1.1));
    vec4 weed = texture2D(uWeed, (p + down * 0.50 + comb) / 9.0);
    float under_ = texture2D(uWeed, (bed + back * 0.16 + comb) / 9.0).a;
    c *= 1.0 - 0.45 * under_;
    c = mix(c, mix(vec3(0.030, 0.085, 0.028), vec3(0.135, 0.205, 0.060), weed.r) * (0.55 + 0.75 * weed.g), weed.a * 0.94);

    vec3 under = below(bed, ${DEPTH}, 0.0);
    under.z = mix(under.z, 1.0, 0.42 * uClear);
    float net = under.y;
    vec3 sunny = SUNLIGHT * under.x * net;
    // The water takes the red first
    vec3 open = c * vec3(0.30, 0.68, 1.06) * (sunny * 0.78 * under.z + SKYLIGHT * 0.55) + vec3(0.000, 0.024, 0.042) * (0.45 + 0.75 * under.x * under.z);
    vec3 rest = c * vec3(0.32, 0.72, 0.80) * (sunny * 0.25 * under.z + SKYLIGHT * 0.24) + vec3(0.004, 0.021, 0.025) * (0.35 + 1.1 * under.x * under.z);
    vec3 dark = mix(rest, open, uClear);
    // In a pool that the leaves have closed, the light goes all the way down
    vec3 glow = vec3(0.008, 0.088, 0.078) * (0.45 + 0.75 * under.x);
    vec3 bright = c * vec3(0.44, 1.00, 0.84) * (sunny * 0.62 + SKYLIGHT * 0.8) + glow;
    vec3 col = mix(dark, bright, pool);
    col += f.a * (vec3(0.055, 0.060, 0.022) * (0.3 + 0.7 * net) + col * vec3(0.55, 0.42, 0.22));
    gl_FragColor = vec4(lens(col), 1.0);
  }
`;

/** The face of the water: what it mirrors, and the fine bright line where it climbs the leaves */
export const FACE_FRAGMENT = /* glsl */ `
  ${WATER}
  void main() {
    vec2 p = vWorld.xz;
    vec2 slope = ripples(p);
    vec3 n = normalize(vec3(-slope.x, 1.0, -slope.y));
    vec3 eye = normalize(cameraPosition - vWorld);
    vec3 up = reflect(-eye, n);
    vec4 f = field(p);
    float fresnel = 0.020 + 0.98 * pow(1.0 - max(dot(eye, n), 0.0), 5.0);
    vec2 high = up.xz / max(up.y, 0.2);
    // Morning sky with slow clouds, and the dark crowns of the trees beyond the far bank
    vec2 sky = high * 1.1 + p * 0.045 + uTime * vec2(0.0016, 0.0006);
    sky += slope * 1.6;
    float cloud = smoothstep(0.42, 0.92, textureLod(uNoise, sky * 0.42 + 0.2, 3.2).b * 0.8 + textureLod(uNoise, sky * 1.1, 2.6).b * 0.2);
    vec3 above = mix(vec3(0.30, 0.62, 1.05), vec3(1.35, 1.75, 2.10), cloud);
    float crowns = texture2D(uNoise, vec2(p.x * 0.085 + high.x * 0.3, 0.3)).b * 0.9 + textureLod(uNoise, p * 0.23 + slope * 2.0, 2.0).b * 0.5;
    float trees = smoothstep(0.05, -0.55, p.y * 0.30 + 0.62 + crowns * 0.75);
    above *= 1.0 - 0.94 * trees;
    vec3 mirror = above * fresnel * 1.5;
    float pool = f.b;
    mirror *= 1.0 - 0.35 * pool;
    // Broad sheets of bright sky lie over parts of the water, pale blue, and warm towards the sun. They slide as the clouds do.
    vec2 drift = p + slope * 9.0 + uTime * vec2(0.030, 0.010);
    float sheet_ = textureLod(uNoise, drift / 9.5 + vec2(0.35, 0.10), 1.5).b * 0.72 + textureLod(uNoise, drift / 3.1, 1.0).b * 0.28;
    float cover = smoothstep(0.50, 0.66, sheet_);
    vec3 morning = mix(vec3(0.42, 0.66, 0.86), vec3(1.00, 0.78, 0.56), smoothstep(0.5, -6.5, p.x + 1.2 * p.y));
    mirror += morning * cover * (1.0 - 0.85 * trees) * mix(0.085 * (1.0 - 0.80 * pool), 0.20, uClear);
    // Every small slope shows a little lighter or darker as it turns to the sky or the trees
    mirror += vec3(0.50, 0.66, 0.74) * clamp(dot(slope, normalize(-SUN.xz)) * mix(3.4, 5.5, uClear), 0.0, 0.5) * (0.35 + 0.65 * uClear);
    // The contact with a leaf: shade right under its edge, then the meniscus
    float gap = -f.r;
    float px = length(fwidth(p)) * 0.7;
    float contact = 0.42 * exp(-gap * 26.0);
    float rim = smoothstep(px * 1.5, px * 0.4, abs(gap - px * 0.9));
    float sunny = dapple(p);
    // It shines on the side of a leaf that is turned from the sun, where the water faces it
    vec2 e = vec2(0.02, 0.0);
    vec2 away = vec2(field(p + e).r - field(p - e).r, field(p + e.yx).r - field(p - e.yx).r) / 0.04;
    float faces = smoothstep(-0.2, 1.0, dot(away, normalize(-SUN.xz)) * -1.0);
    vec3 line = vec3(0.62, 0.74, 0.62) * (0.03 + 0.42 * sunny * faces) * rim * (0.4 + 0.6 * pool);
    gl_FragColor = vec4(lens(mirror + line), contact);
  }
`;

export const CARP_VERTEX = /* glsl */ `
  ${LAYER}
  attribute vec3 aSkin;
  attribute vec4 iFish;       // x, z, heading, length
  attribute vec4 iSwim;       // stroke, bend, colours, how plainly it is seen
  varying vec3 vWorld;
  varying vec3 vSkin;
  varying vec3 vNormal;
  varying vec3 vPlace;
  flat varying vec2 vKind;
  void main() {
    float s = position.z;
    vec3 p = position;
    // The stroke runs down the body and grows towards the tail, on top of the bend of its path
    float sway = (0.012 + 0.085 * s * s) * sin(iSwim.x - s * 4.4);
    p.x += sway + iSwim.y * (s - 0.35) * (s - 0.35);
    if (aSkin.z > 0.5 && s < 0.7) p.y += 0.02 * sin(iSwim.x * 0.5 + position.x * 9.0);
    p.z -= 0.45;
    vec3 n = aSkin.z > 0.5 ? vec3(0.0, 1.0, 0.0) : normalize(vec3(sin(aSkin.y), cos(aSkin.y), 0.0));
    float c = cos(iFish.z), q = sin(iFish.z);
    mat3 turn = mat3(c, 0.0, -q, 0.0, 1.0, 0.0, q, 0.0, c);
    vNormal = turn * n;
    vPlace = position;
    vSkin = aSkin;
    vKind = iSwim.zw;
    float deep = -0.20 - 0.16 * iFish.w;
    vec3 middle = vec3(iFish.x, deep, iFish.y);
    vWorld = middle + turn * p * iFish.w;
    #ifdef SHADOW
      // Flat on the bed, where the bent rays of the sun take it
      float fall = ${DEPTH} + vWorld.y;
      vWorld += vec3(0.560, 0.0, 0.526) / 0.640 * 0.62 * fall;
      vWorld.y = -${DEPTH};
      gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
      gl_Position.z = gl_Position.w * 0.984;
    #else
      gl_Position = layered(vWorld, middle, iFish.w, 0.978, 0.962);
    #endif
  }
`;
export const CARP_FRAGMENT = /* glsl */ `
  ${WATER.replace('varying vec3 vWorld;', 'varying vec3 vWorld;\n  varying vec3 vSkin;\n  varying vec3 vNormal;\n  varying vec3 vPlace;\n  flat varying vec2 vKind;')}
  void main() {
    vec4 f = field(vWorld.xz);
    #ifdef SHADOW
      gl_FragColor = vec4(0.0, 0.0, 0.0, 0.62 * vKind.y * (0.35 + 0.65 * f.b));
      return;
    #endif
    float kind = floor(vKind.x);
    float own = fract(vKind.x);
    bool fin = vSkin.z > 0.5;
    vec2 flank = vec2(vPlace.x * 1.9, vPlace.z) + own * 7.0;
    float patch_ = texture2D(uNoise, flank * 0.33).b;
    float ink = texture2D(uNoise, flank * 0.47 + 0.4).b;
    vec3 white = vec3(0.92, 0.86, 0.76), red = vec3(0.86, 0.085, 0.012), gold = vec3(0.95, 0.46, 0.045), black = vec3(0.012, 0.012, 0.016);
    vec3 c = white;
    if (kind < 0.5) c = mix(white, red, smoothstep(0.47, 0.50, patch_));
    else if (kind < 1.5) c = mix(gold, vec3(1.0, 0.64, 0.16), smoothstep(0.4, 0.7, patch_) * 0.6);
    else if (kind < 2.5) c = mix(mix(white, red, smoothstep(0.50, 0.53, patch_)), black, smoothstep(0.55, 0.58, ink));
    else if (kind < 3.5) c = mix(vec3(0.95, 0.90, 0.74), gold, 0.25 * smoothstep(0.4, 0.7, patch_));
    else c = mix(vec3(0.90, 0.16, 0.015), white, smoothstep(0.60, 0.63, patch_));
    if (fin) c = mix(c, white, 0.35) * (0.66 + 0.34 * abs(sin(vSkin.y * 26.0)));
    else {
      // A net of scales along the back, and a bare head with its eyes
      vec2 g = vec2(vSkin.y * 5.2, vPlace.z * 27.0);
      g.x += 0.5 * mod(floor(g.y), 2.0);
      float scale = length((fract(g) - vec2(0.5, 0.85)) * vec2(1.0, 0.8));
      c *= 1.0 - 0.30 * smoothstep(0.35, 0.62, scale) * smoothstep(0.20, 0.27, vPlace.z);
      float eye = length(vec2(abs(vPlace.x) - 0.056, vPlace.z - 0.068));
      c = mix(c, vec3(0.01), smoothstep(0.014, 0.009, eye));
      c *= 1.0 - 0.35 * smoothstep(0.006, 0.0, abs(vPlace.x)) * smoothstep(0.3, 0.5, vPlace.z);
    }
    vec3 n = normalize(vNormal);
    vec3 under = below(vWorld.xz, -vWorld.y, 1.4);
    // In the clear water of the opening it is seen as well as in a pool
    float pool = max(f.b, uClear);
    float sun = max(dot(n, normalize(SUN + vec3(0.0, 0.5, 0.0))), 0.0) * under.x * (0.50 + 0.42 * min(under.y, 2.5)) * mix(under.z, 1.0, pool);
    vec3 eye = normalize(cameraPosition - vWorld);
    vec3 col = c * (SUNLIGHT * 0.62 * sun + SKYLIGHT * (0.35 + 0.35 * n.y));
    col += vec3(0.45, 0.42, 0.34) * pow(max(dot(n, normalize(SUN + eye)), 0.0), 26.0) * under.x * (fin ? 0.15 : 0.7);
    // Water between it and the eye
    col = mix(col * vec3(0.62, 0.86, 0.74) * mix(mix(0.30, 0.85, uClear), 1.0, pool) + vec3(0.003, 0.016, 0.012), col, 0.12 * pool);
    gl_FragColor = vec4(lens(col), vKind.y);
  }
`;

/** A water lily, from a closed bud to open. SHADOW lays it along the sun’s rays on to the water, in the map. */
export const FLOWER_VERTEX = /* glsl */ `
  ${LAYER}
  attribute vec4 aPetal;
  attribute vec4 iPlace;      // x, height, z, size
  attribute vec4 iState;      // open, turn, place in the order, colour
  uniform float uTime;
  uniform vec4 uMap;
  varying vec3 vWorld;
  varying vec3 vNormal;
  varying vec4 vPetal;
  flat varying vec2 vTint;
  vec3 petal(float u, float v, float whorl, float turn, float open) {
    bool stamen = whorl > 8.5;
    float far = stamen ? 0.30 : 1.0 - 0.115 * whorl;
    float wide = stamen ? 0.022 : (0.235 - 0.018 * whorl) * mix(0.86, 1.0, open);
    float shape = stamen ? 1.0 : 1.72 * pow(v, 0.62) * pow(max(1.0 - v, 0.0), 0.50);
    float flat_ = stamen ? 0.75 + 0.55 * fract(turn * 3.7) : 0.10 + 0.30 * whorl;
    // Closed, a petal swells out and comes back to a point over the middle
    float rise = mix(0.92, flat_, open);
    float curl = stamen ? 0.5 : mix(1.45, 0.50, smoothstep(0.0, 0.8, open));
    float along = (sin(rise + curl * v) - sin(rise)) / curl;
    float high = (cos(rise) - cos(rise + curl * v)) / curl;
    vec3 p = vec3(u * wide * shape, high, along) * far;
    // Each petal is a shallow trough
    float trough = u * u * wide * shape * mix(0.95, 0.42, open) * far;
    p.y += trough * cos(rise);
    p.z -= trough * sin(rise);
    p.z += 0.035 + (stamen ? 0.0 : 0.015 * (3.0 - whorl));
    // A closed bud is an egg that the petals wrap, each with one edge over its neighbour and one under
    float shut = stamen ? 0.0 : 1.0 - smoothstep(0.10, 0.34, open);
    if (shut > 0.0) {
      float belly = 0.155 * pow(sin(3.1416 * pow(clamp(v * 0.97 + 0.015, 0.0, 1.0), 0.72)), 0.85) * (1.0 - 0.10 * whorl) + 0.010 * u * (1.0 - v);
      float round_ = u * 0.95 * (1.0 - pow(v, 9.0));
      p = mix(p, vec3(sin(round_) * belly, 0.66 * v * (1.0 - 0.02 * whorl), cos(round_) * belly), shut);
    }
    float c = cos(turn), s = sin(turn);
    return vec3(c * p.x + s * p.z, p.y, -s * p.x + c * p.z);
  }
  void main() {
    float turn = aPetal.z + iState.y;
    // Petals do not open quite together
    float open = clamp(iState.x * 1.25 - 0.25 * fract(aPetal.z * 1.7 + aPetal.w * 0.4), 0.0, 1.0);
    vec3 p = petal(aPetal.x, aPetal.y, aPetal.w, turn, open);
    vec3 a = petal(aPetal.x + 0.05, aPetal.y, aPetal.w, turn, open) - petal(aPetal.x - 0.05, aPetal.y, aPetal.w, turn, open);
    float low = clamp(aPetal.y, 0.06, 0.90);
    vec3 b = petal(aPetal.x, low + 0.04, aPetal.w, turn, open) - petal(aPetal.x, low - 0.04, aPetal.w, turn, open);
    vec3 n = cross(b, a);
    vNormal = length(n) > 1e-9 ? normalize(n) : vec3(0.0, 1.0, 0.0);
    float nod = 0.10 + 0.05 * sin(uTime * 0.6 + iState.y * 9.0);
    p.x += p.y * nod * cos(iState.y * 5.0);
    p.z += p.y * nod * sin(iState.y * 5.0);
    vec3 middle = iPlace.xyz;
    vWorld = middle + p * iPlace.w;
    vPetal = vec4(aPetal.xyw, open);
    vTint = vec2(iState.w, iState.y);
    #ifdef SHADOW
      vec2 flat_ = vWorld.xz + vec2(0.560, 0.526) / 0.640 * vWorld.y;
      gl_Position = vec4((flat_ - uMap.xy) / uMap.zw, 0.0, 1.0);
    #else
      float back = -0.06 - iState.z * 0.0045;
      gl_Position = layered(vWorld, middle, iPlace.w * 1.1, back, back - 0.0043);
    #endif
  }
`;
export const FLOWER_FRAGMENT = /* glsl */ `
  ${COMMON}
  varying vec3 vWorld;
  varying vec3 vNormal;
  varying vec4 vPetal;
  flat varying vec2 vTint;
  uniform vec3 uInk[14];      // for each colour the root of the petal and its tip
  void main() {
    #ifdef SHADOW
      gl_FragColor = vec4(0.0, 0.72, 0.0, 0.0);
      return;
    #endif
    int tint = int(vTint.x + 0.5);
    float whorl = vPetal.z;
    vec3 eye = normalize(cameraPosition - vWorld);
    vec3 n = normalize(vNormal);
    bool back = dot(n, eye) < 0.0;
    if (back) n = -n;
    vec3 c;
    if (whorl > 8.5) c = mix(vec3(0.62, 0.21, 0.012), vec3(0.95, 0.56, 0.05), vPetal.y);
    else {
      float blush = clamp(vPetal.y * 1.1 - 0.07 * whorl, 0.0, 1.0);
      c = mix(uInk[tint * 2], uInk[tint * 2 + 1], blush);
      // Fine veins run up the petal
      float vein = abs(fract(vPetal.x * 3.5 + 0.5) - 0.5);
      c *= 0.90 + 0.10 * smoothstep(0.0, 0.22, vein);
      // The outermost petals are green or bronze behind, which is what a closed bud shows
      if (back && whorl < 0.5) c = mix(c, vec3(0.105, 0.085, 0.030), 0.55 * smoothstep(0.2, 0.5, vPetal.w));
      if (vPetal.w < 0.5 && whorl < 0.5) c = mix(c, vec3(0.120, 0.170, 0.045), (1.0 - 2.0 * vPetal.w) * (1.0 - smoothstep(0.18, 0.52, vPetal.y + 0.10 * abs(vPetal.x))));
    }
    float facing = dot(n, SUN);
    float sun = mix(dapple(vWorld.xz), 1.0, 0.45);
    // Deep between the petals it is darker
    float hollow = whorl > 8.5 ? 0.85 : vPetal.w < 0.2 ? 0.95 : mix(0.42, 1.0, smoothstep(0.0, 0.55, vPetal.y + 0.05 * whorl));
    vec3 light = SUNLIGHT * sun * (0.56 * max(facing, 0.0) + 0.30 * max(-facing, 0.0) + 0.06) * hollow + SKYLIGHT * (0.42 + 0.4 * n.y) * hollow;
    vec3 col = c * light;
    col += 0.05 * SUNLIGHT * sun * pow(max(dot(n, normalize(SUN + eye)), 0.0), 20.0);
    gl_FragColor = vec4(lens(col), 1.0);
  }
`;

/** Beads of water that stand on the waxy leaves */
export const BEAD_VERTEX = /* glsl */ `
  attribute vec4 iBead;       // x, z, the leaf’s place in the pile, and how big
  attribute vec2 iOff;        // where it stands on the leaf
  uniform float uSize;
  varying vec2 vAt;
  varying vec3 vWorld;
  void main() {
    vAt = position.xy;
    float big = iBead.w * smoothstep(0.12, 0.30, uSize);
    vWorld = vec3(iBead.x + iOff.x * uSize + position.x * big, 0.012, iBead.y + iOff.y * uSize - position.y * big);
    gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
    gl_Position.z = gl_Position.w * (0.94 - iBead.z * 0.0045 - 0.00435);
  }
`;
export const BEAD_FRAGMENT = /* glsl */ `
  ${COMMON}
  varying vec2 vAt;
  varying vec3 vWorld;
  void main() {
    float r = length(vAt);
    float edge = smoothstep(1.0, 1.0 - 1.5 * fwidth(r), r);
    if (edge <= 0.0) discard;
    vec2 to = normalize(vec2(SUN.x, -SUN.z));
    float side = dot(vAt, to);
    float sun = dapple(vWorld.xz) * (1.0 - field(vWorld.xz).g);
    // Dark towards the sun, bright where the light gathers on the far side, and one small hard glint
    float gather = smoothstep(0.1, -0.85, side) * smoothstep(1.0, 0.70, r);
    vec3 c = mix(vec3(0.020, 0.050, 0.030), vec3(0.50, 0.62, 0.40), gather * sun) + vec3(0.22, 0.30, 0.34) * smoothstep(0.75, 1.0, r) * 0.6;
    float glint = smoothstep(0.24, 0.10, length(vAt - to * 0.48));
    c += glint * (0.25 + sun) * vec3(5.2, 4.9, 4.2);
    float a = edge * (0.62 + 0.38 * glint);
    gl_FragColor = vec4(lens(c) * a, a);
  }
`;
