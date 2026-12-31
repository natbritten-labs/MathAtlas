/** Colour by steps to 1, from the foot of the coral to its longest paths */
export const RAMP: [number, [number, number, number]][] = [
  [0, [0.20, 0.025, 0.36]], [22, [0.50, 0.02, 0.36]], [50, [0.86, 0.035, 0.13]], [80, [1.0, 0.16, 0.03]], [112, [1.0, 0.40, 0.025]], [200, [1.0, 0.68, 0.16]],
];
const vec = (c: number[]) => `vec3(${c.map((x) => x.toFixed(3)).join(', ')})`;

/** Seconds a stem takes to reach the next number */
export const GROW = 0.45;

const COMMON = /* glsl */ `
  uniform float uTime;
  uniform float uFlow; // 0 when nothing may move by itself
  float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + 1.0), f.x), f.y);
  }
  float fbm(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { s += a * noise(p); p = p * 2.03 + 17.1; a *= 0.5; } return s; }
  float noise3(vec3 p) { float i = floor(p.z), f = p.z - i; return mix(noise(p.xy + i * 37.3), noise(p.xy + (i + 1.0) * 37.3), f * f * (3.0 - 2.0 * f)); }
  /** The slow push of the current. The same sum is worked out in scene.ts, to know where to put the numbers. */
  vec3 sway(vec3 p) {
    float h = uFlow * 0.010 * pow(max(p.y, 0.0), 1.25);
    return vec3(sin(uTime * 0.62 + p.y * 0.20 + p.x * 0.10), 0.22 * sin(uTime * 0.8 + p.x * 0.45), 0.8 * sin(uTime * 0.47 + p.y * 0.16 + p.x * 0.17 + 1.0)) * h;
  }
  const vec3 SUN = vec3(-0.415, 0.831, 0.371);
`;

const WATER = /* glsl */ `
  uniform float uNear; // the water is clear up to here
  uniform vec3 uEye;
  /** The colour of open water, looking along d */
  vec3 water(vec3 d) {
    float e = d.y;
    vec3 c = mix(vec3(0.001, 0.012, 0.040), vec3(0.002, 0.058, 0.130), smoothstep(-0.28, 0.08, e));
    c = mix(c, vec3(0.003, 0.120, 0.210), smoothstep(0.02, 0.40, e));
    float g = max(0.0, dot(d, normalize(vec3(-0.50, 0.46, -0.78))));
    c += vec3(0.015, 0.26, 0.27) * pow(g, 9.0) + vec3(0.10, 0.34, 0.28) * pow(g, 42.0);
    return c;
  }
  vec3 through(vec3 c, vec3 p) {
    vec3 v = p - uEye;
    float d = length(v), t = max(0.0, d - uNear);
    c *= exp(-t * vec3(0.085, 0.028, 0.020)); // red goes first
    return mix(c, water(v / max(d, 1e-3)), 1.0 - exp(-t * 0.036));
  }
`;

const LIGHT = /* glsl */ `
  uniform highp sampler2DShadow uShade;
  uniform mat4 uSun;
  uniform vec2 uGrain;
  /** Net of light thrown down by the waves above, along the light */
  float caustic(vec3 p) {
    vec2 q = (p.xz - SUN.xz / SUN.y * p.y) * 0.42;
    float t = uTime * 0.22;
    vec2 w = vec2(noise(q * 0.9 + t), noise(q * 0.9 + 9.0 - t)) * 1.5;
    float a = abs(noise(q * 1.6 + w + t * 0.8) - 0.5), b = abs(noise(q * 2.3 - w + 5.0 - t) - 0.5);
    float fine = pow(1.0 - min(1.0, a * 5.0), 3.0) + pow(1.0 - min(1.0, b * 5.5), 3.0) * 0.75;
    return 0.62 + 1.15 * fine;
  }
  float sunlit(vec3 p, vec3 n) {
    vec4 q = uSun * vec4(p + n * 0.05, 1.0);
    vec3 s = q.xyz * 0.5 + 0.5;
    s.z -= 0.0012;
    if (s.x <= 0.0 || s.y <= 0.0 || s.x >= 1.0 || s.y >= 1.0) return 1.0;
    float sum = 0.0;
    sum += texture(uShade, s + vec3(uGrain * vec2(0.9, 0.35), 0.0));
    sum += texture(uShade, s + vec3(uGrain * vec2(-0.35, 0.9), 0.0));
    sum += texture(uShade, s + vec3(uGrain * vec2(-0.9, -0.35), 0.0));
    sum += texture(uShade, s + vec3(uGrain * vec2(0.35, -0.9), 0.0));
    return sum * 0.25;
  }
  /** Sun through the waves, blue light from all round, and the diver's own lamp, which brings the reds back */
  vec3 lightAt(vec3 p, vec3 n, float open, float soft) {
    float up = 0.5 + 0.5 * n.y, sun = max(0.0, (dot(n, SUN) + soft) / (1.0 + soft));
    vec3 v = uEye - p;
    float d = length(v);
    return vec3(2.45, 2.30, 1.90) * sun * sunlit(p, n) * caustic(p)
      + mix(vec3(0.015, 0.045, 0.085), vec3(0.10, 0.27, 0.36), up * up) * open
      + vec3(0.62, 0.50, 0.46) * max(0.0, dot(n, v / d)) * mix(0.35, 1.0, open);
  }
`;

const LIVE = /* glsl */ `
  attribute vec4 aFrom; // where the stem begins, and how it is shaded there by its neighbours
  attribute vec4 aTo; // and ends
  attribute vec3 aOut; // its direction as it begins
  attribute vec3 aIn;
  attribute vec4 aLive; // radius at either end, when it began to grow, and whether a path is lit through it
  attribute vec4 aKind; // steps to 1 at its end, distance from the foot, a chance of its own, and which colony
  uniform float uClock;
  uniform float uStout;
  vec3 stem(float s) {
    float l = length(aTo.xyz - aFrom.xyz), t = s * s, c = t * s;
    return (2.0 * c - 3.0 * t + 1.0) * aFrom.xyz + (c - 2.0 * t + s) * l * aOut + (3.0 * t - 2.0 * c) * aTo.xyz + (c - t) * l * aIn;
  }
  void body(out vec3 p, out vec3 n, out vec3 t, out vec3 skin) {
    float g = clamp((uClock - aLive.z) / ${GROW.toFixed(2)}, 0.0, 1.0), s = position.x * g;
    p = stem(s);
    t = normalize(stem(s + 0.01) - stem(s - 0.01) + vec3(0.0, 1e-6, 0.0));
    vec3 a = normalize(cross(t, vec3(0.17, -0.11, 0.98))), b = cross(t, a);
    n = a * cos(position.y) + b * sin(position.y);
    float r = mix(aLive.x, aLive.y, smoothstep(0.0, 0.55, s)) * (aKind.w < 0.5 ? uStout : 1.0) * mix(0.55, 1.0, g) * step(0.001, g) * min(1.0, aLive.y * 200.0);
    float along = aKind.y + s * length(aTo.xyz - aFrom.xyz);
    r *= 1.0 + 0.16 * sin(along * 5.1 + aKind.z * 6.0) * sin(position.y * 2.0 + along * 1.7) * smoothstep(0.04, 0.16, r);
    // The foot of the coral spreads over its rock
    r *= 1.0 + 1.1 * exp(-along * 5.0) * (1.0 + 0.35 * cos(5.0 * position.y));
    skin = vec3(position.y, along, r);
    p += n * r * (1.0 - position.z) + t * position.z * r * 1.1;
    n = normalize(n + t * position.z * 1.5);
    p += sway(p);
  }
`;

export const CORAL_VERTEX = /* glsl */ `
  ${COMMON}${LIVE}
  varying vec3 vPlace;
  varying vec3 vNormal;
  varying vec3 vAlong;
  varying vec3 vSkin;
  varying vec4 vKind; // steps, openness, chance, colony
  varying float vLit;
  void main() {
    body(vPlace, vNormal, vAlong, vSkin);
    vKind = vec4(aKind.x - 1.0 + position.x, mix(aFrom.w, aTo.w, position.x), aKind.z, aKind.w);
    vLit = aLive.w;
    gl_Position = projectionMatrix * viewMatrix * vec4(vPlace, 1.0);
  }
`;

const COLOUR = /* glsl */ `
  uniform float uDim; // how far the rest steps back while one path is lit
  vec3 ramp(float k) {
    vec3 c = ${vec(RAMP[0][1])};
    ${RAMP.slice(1).map(([at, c], i) => `c = mix(c, ${vec(c)}, smoothstep(${RAMP[i][0].toFixed(1)}, ${at.toFixed(1)}, k));`).join('\n    ')}
    return c;
  }
  /** The great coral wears the steps to 1. The small ones round it have colours of their own. */
  vec3 dress(float k, float colony) {
    if (colony < 0.5) return ramp(k);
    float t = clamp(k / 70.0, 0.0, 1.0);
    if (colony < 1.5) return mix(vec3(0.34, 0.05, 0.42), vec3(0.72, 0.30, 0.80), t);
    if (colony < 2.5) return mix(vec3(0.50, 0.10, 0.02), vec3(1.0, 0.52, 0.08), t);
    return mix(vec3(0.42, 0.02, 0.10), vec3(0.95, 0.16, 0.24), t);
  }
`;

export const CORAL_FRAGMENT = /* glsl */ `
  ${COMMON}${WATER}${LIGHT}${COLOUR}
  varying vec3 vPlace;
  varying vec3 vNormal;
  varying vec3 vAlong;
  varying vec3 vSkin;
  varying vec4 vKind;
  varying float vLit;
  void main() {
    vec3 n = normalize(vNormal), t = normalize(vAlong), side = cross(t, n), v = normalize(uEye - vPlace);
    // Rows of small cups, where the animals live
    float cell = 0.075, round = max(5.0, floor(6.2832 * vSkin.z / cell + 0.5));
    vec2 q = vec2(vSkin.x / 6.2832 * round, vSkin.y / cell);
    q.x += 0.5 * mod(floor(q.y), 2.0);
    vec2 i = floor(q), f = fract(q) - 0.5 - (vec2(hash(i), hash(i + 7.0)) - 0.5) * 0.35;
    float px = max(fwidth(vSkin.y) / cell, 1e-3), seen = smoothstep(0.75, 0.22, px), r = length(f);
    float cup = smoothstep(0.42, 0.30, r), mouth = smoothstep(0.17, 0.08, r);
    n = normalize(n + seen * cup * (1.0 - mouth) * (side * f.x + t * f.y) * 2.2 - seen * mouth * (side * f.x + t * f.y) * 3.0);
    float grain = fbm(vec2(vSkin.x * vSkin.z * 14.0 + vKind.z * 9.0, vSkin.y * 9.0));
    vec3 skin = dress(vKind.x, vKind.w) * (0.72 + 0.56 * grain);
    skin = mix(skin, skin * 0.45 + 0.02, seen * mouth * 0.9);
    // Each with eight pale arms spread on it, seen from close by
    float near = smoothstep(0.09, 0.04, px), arms = smoothstep(0.25, 0.7, cos(8.0 * atan(f.y, f.x) + 6.0 * hash(i + 3.0)));
    skin = mix(skin, skin * 1.1 + vec3(0.13, 0.07, 0.05), seen * cup * (1.0 - mouth) * mix(0.55, 0.15 + 0.85 * arms, near));
    skin = mix(skin, skin * 1.2 + vec3(0.36, 0.24, 0.20), near * smoothstep(0.54, 0.46, r) * smoothstep(0.13, 0.2, r) * arms * 0.7);
    float open = vKind.y;
    vec3 c = skin * lightAt(vPlace, n, open, 0.25);
    // Living tissue lets light through at its edge
    float rim = pow(clamp(1.0 - dot(n, v), 0.0, 1.0), 2.6);
    c += (skin * 0.55 + vec3(0.02, 0.05, 0.05)) * rim * (0.35 + 0.65 * n.y) * open;
    c += pow(max(0.0, dot(n, normalize(v + SUN))), 40.0) * vec3(0.24, 0.26, 0.24) * open;
    c *= mix(uDim, 1.0, vLit);
    c += vLit * (1.0 - uDim) * skin * 0.5;
    gl_FragColor = vec4(through(c, vPlace), 1.0);
  }
`;

/** The coral as the sun sees it, for its shadow */
export const SHADE_VERTEX = /* glsl */ `
  ${COMMON}${LIVE}
  void main() { vec3 p, n, t, s; body(p, n, t, s); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }
`;
export const SHADE_FRAGMENT = 'void main() { gl_FragColor = vec4(1.0); }';

export const POLYP_VERTEX = /* glsl */ `
  ${COMMON}
  attribute vec4 aSpot; // where it sits, and its size
  attribute vec4 aFace; // which way it looks, and its chance
  attribute vec4 aSort; // steps to 1, openness, colony, spare
  attribute vec3 aOpen; // how far it has opened, whether it is lit, and how thick its stem is
  attribute float aEdge;
  varying vec3 vPlace;
  varying vec3 vNormal;
  varying vec4 vSort;
  varying vec2 vOpen;
  varying float vEdge;
  void main() {
    vec3 z = normalize(aFace.xyz), x = normalize(cross(vec3(0.31, 0.2, 0.93), z)), y = cross(z, x);
    float r = position.z, breath = 0.10 * uFlow * sin(uTime * 0.8 + aFace.w * 40.0);
    float lift = 0.75 * r + 0.35 * r * r - (0.62 + breath) * r * r * r - 0.10 * aEdge * aEdge * r, turn = aFace.w * 6.0;
    vec2 q = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * position.xy;
    vec3 p = aSpot.xyz + sway(aSpot.xyz) + z * aOpen.z + (x * q.x + y * q.y + z * (lift + 0.05)) * aSpot.w * aOpen.x;
    vPlace = p;
    vNormal = normalize(z + (x * q.x + y * q.y) * 0.55 * r);
    vSort = vec4(aSort.xyz, r);
    vOpen = vec2(aFace.w, aOpen.y);
    vEdge = aEdge;
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
  }
`;

export const POLYP_FRAGMENT = /* glsl */ `
  ${COMMON}${WATER}${LIGHT}${COLOUR}
  varying vec3 vPlace;
  varying vec3 vNormal;
  varying vec4 vSort;
  varying vec2 vOpen;
  varying float vEdge;
  void main() {
    // Seen from close by, the arms are feathers
    float px = fwidth(vSort.w), e = abs(vEdge);
    if (px < 0.05 && e > 0.38 + 0.62 * smoothstep(0.25, 0.75, abs(fract(vSort.w * 9.0 + e * 0.8) - 0.5) * 2.0)) discard;
    vec3 n = normalize(vNormal), v = normalize(uEye - vPlace);
    if (dot(n, v) < 0.0) n = -n;
    vec3 base = dress(vSort.x, vSort.z);
    // Pale arms round a dark mouth, in a lighter shade of the stem they sit on
    vec3 skin = mix(base * 0.55, base * 1.0 + vec3(0.16, 0.10, 0.06), smoothstep(0.05, 0.85, vSort.w)) * (1.0 + 0.35 * smoothstep(0.05, 0.02, px) * smoothstep(0.35, 0.0, e)) * (0.85 + 0.3 * vOpen.x);
    vec3 c = skin * lightAt(vPlace, n, vSort.y, 0.7) * 0.95;
    c *= mix(uDim, 1.0, vOpen.y);
    gl_FragColor = vec4(through(c, vPlace), 1.0);
  }
`;

export const GROUND_VERTEX = /* glsl */ `
  varying vec3 vPlace;
  varying vec3 vNormal;
  void main() { vPlace = position; vNormal = normal; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }
`;

export const GROUND_FRAGMENT = /* glsl */ `
  ${COMMON}${WATER}${LIGHT}
  varying vec3 vPlace;
  varying vec3 vNormal;
  float fbm3(vec3 p) { return 0.52 * noise3(p) + 0.27 * noise3(p * 2.03 + 7.1) + 0.14 * noise3(p * 4.1 + 3.7); }
  uniform float uFoot; // how far the coral has grown on its rock
  float grit; // the finest grain, left out where it would shimmer
  float height(vec3 q, float rock) {
    vec2 p = q.xz; return mix(0.012 * sin(p.y * 9.0 + 3.0 * noise(p * 0.8)) + 0.02 * noise(p * 14.0), 0.62 * (1.0 - abs(2.0 * fbm3(q * 1.5) - 1.0)) + 0.17 * noise3(q * 6.0) + 0.07 * grit * noise3(q * 13.0) + 0.045 * grit * noise3(q * 29.0) + 0.013 * grit * grit * noise3(q * 67.0), rock); }
  void main() {
    vec2 p = vPlace.xz;
    float far = length(uEye - vPlace), fine = smoothstep(60.0, 18.0, far);
    grit = smoothstep(0.045, 0.012, max(length(dFdx(vPlace)), length(dFdy(vPlace))));
    float rock = smoothstep(-2.95, -2.35, vPlace.y + 0.8 * (fbm(p * 0.9) - 0.5));
    float h = height(vPlace, rock), e = 0.035;
    vec3 m = normalize(vNormal), t = normalize(cross(m, vec3(0.0, 0.0, 1.0))), s = cross(m, t);
    vec3 n = normalize(m - fine * (t * (height(vPlace + t * e, rock) - h) + s * (height(vPlace + s * e, rock) - h)) / e * 0.8);
    // Bare stone, with crusts of pink algae whose lobes have pale edges, and turf in the hollows
    float a = fbm3(vPlace * 1.3 + 31.0) + 0.10 * (noise3(vPlace * 8.0) - 0.5) + 0.05 * grit * (noise3(vPlace * 24.0) - 0.5), b = fbm3(vPlace * 2.6 + 7.0), pit = smoothstep(0.38, 0.82, h);
    float speck = noise3(vPlace * 41.0), crust = smoothstep(0.50, 0.535, a), lobes = smoothstep(0.25, 0.7, noise3(vPlace * 17.0));
    vec3 stone = mix(vec3(0.040, 0.040, 0.042), vec3(0.135, 0.115, 0.100), b) * (0.65 + 0.7 * mix(0.5, speck, grit));
    stone = mix(stone, mix(vec3(0.085, 0.030, 0.050), vec3(0.200, 0.072, 0.105), lobes) * (0.8 + 0.4 * speck), crust * 0.8);
    stone = mix(stone, vec3(0.26, 0.17, 0.18), crust * smoothstep(0.560, 0.525, a) * 0.6 * grit);
    stone = mix(stone, mix(vec3(0.030, 0.036, 0.014), vec3(0.095, 0.105, 0.040), speck), smoothstep(0.50, 0.62, b) * (1.0 - crust) * 0.8);
    stone = mix(stone, vec3(0.23, 0.092, 0.036), smoothstep(0.62, 0.76, fbm3(vPlace * 3.7 + 50.0) + 0.16 * (lobes - 0.5)) * 0.75 * (0.6 + 0.6 * lobes));
    stone *= 0.36 + 0.95 * pit;
    vec3 sand = vec3(0.20, 0.215, 0.20) * (0.8 + 0.4 * noise(p * 9.0));
    // The coral keeps the light from the rock it stands on
    float under = 1.0 - 0.72 * uFoot * exp(-3.2 * max(0.0, length(vPlace.xz) - 0.10));
    vec3 c = mix(sand, stone, rock) * lightAt(vPlace, n, (0.65 + 0.35 * pit) * under, 0.1) * under;
    gl_FragColor = vec4(through(c, vPlace), 1.0);
  }
`;

export const DOME_VERTEX = /* glsl */ `
  ${COMMON}
  attribute vec4 aSpot;
  attribute float aSort;
  varying vec3 vPlace;
  varying vec3 vNormal;
  varying vec3 vSort; // which kind, its size, and how high up it this is
  /** No two are the same lump: broad swellings, and flatter than a ball */
  vec3 lump(vec3 q) { return q * (0.88 + 0.24 * noise3(q * 1.25 + aSpot.xyz * 3.1) + 0.08 * noise3(q * 3.1 + aSpot.zxy)) * vec3(1.0, 0.74, 0.94); }
  void main() {
    vec3 t = normalize(cross(position, vec3(0.31, 0.2, 0.93))), s = cross(position, t), q = lump(position);
    vNormal = normalize(cross(lump(normalize(position + t * 0.08)) - q, lump(normalize(position + s * 0.08)) - q));
    vNormal *= sign(dot(vNormal, position));
    vPlace = aSpot.xyz + q * aSpot.w;
    vSort = vec3(aSort, aSpot.w, position.y);
    gl_Position = projectionMatrix * viewMatrix * vec4(vPlace, 1.0);
  }
`;

export const DOME_FRAGMENT = /* glsl */ `
  ${COMMON}${WATER}${LIGHT}
  varying vec3 vPlace;
  varying vec3 vNormal;
  varying vec3 vSort;
  /** Ridges that wander and fork, as on a brain coral: rounded backs with a narrow valley between */
  float ridge(vec3 q) {
    vec3 w = q + 1.5 * vec3(noise3(q * 0.42), noise3(q * 0.42 + 11.0), noise3(q * 0.42 + 23.0));
    float g = sin(w.x) * cos(w.y) + sin(w.y) * cos(w.z) + sin(w.z) * cos(w.x);
    return min(1.0, 1.4 * g * g / (g * g + 0.36));
  }
  void main() {
    vec3 m = normalize(vNormal), v = normalize(uEye - vPlace);
    float k = (vSort.x < 0.5 ? 15.0 : vSort.x < 1.5 ? 20.0 : 17.0) / sqrt(max(0.6, vSort.y));
    vec3 q = vPlace * k, t = normalize(cross(m, vec3(0.13, 0.2, 0.97))), s = cross(m, t);
    // Where a ridge would be thinner than a pixel or two, only its average is left
    float seen = smoothstep(1.5, 0.45, max(length(dFdx(q)), length(dFdy(q)))), e = 0.16;
    float h = ridge(q);
    vec3 n = normalize(m - seen * 0.42 * (t * (ridge(q + t * e) - h) + s * (ridge(q + s * e) - h)) / e);
    h = mix(0.7, h, seen);
    vec3 back = vSort.x < 0.5 ? vec3(0.165, 0.128, 0.078) : vSort.x < 1.5 ? vec3(0.135, 0.092, 0.105) : vec3(0.175, 0.108, 0.070);
    back *= 0.75 + 0.5 * noise3(vPlace * 2.2);
    vec3 c = mix(back * vec3(0.56, 0.60, 0.58), back, smoothstep(0.0, 0.75, h)) * (1.0 + 0.25 * smoothstep(0.7, 1.0, h));
    // Fine teeth across the ridges
    c *= 1.0 - 0.22 * seen * smoothstep(0.55, 0.75, noise3(q * 5.0));
    float foot = smoothstep(-0.12, 0.62, vSort.z);
    c *= lightAt(vPlace, n, foot * (0.45 + 0.55 * h), 0.05) * mix(0.10, 1.0, foot) * mix(0.62, 1.0, h);
    gl_FragColor = vec4(through(c, vPlace), 1.0);
  }
`;

export const FISH_VERTEX = /* glsl */ `
  ${COMMON}
  attribute vec3 aPart;
  attribute vec4 aSpot; // where it is, and its length
  attribute vec4 aWay; // where it is heading, and the beat of its tail
  attribute float aBend; // how hard it is turning, and to which side
  varying vec3 vPlace;
  varying vec3 vNormal;
  varying vec3 vPart;
  void main() {
    vec3 d = normalize(aWay.xyz), s = normalize(cross(vec3(0.0, 1.0, 0.0), d)), u = cross(d, s);
    // It leans into a turn, and its body follows the curve
    u = normalize(u + s * aBend * 0.55); s = cross(u, d);
    vec3 q = position;
    float swing = sin(aWay.w - aPart.x * 4.2) * (0.012 + 0.085 * aPart.x * aPart.x);
    float back = aPart.x - 0.25;
    q.z += swing + aBend * back * abs(back) * 0.6;
    vPlace = aSpot.xyz + (-d * q.x + u * q.y + s * q.z) * aSpot.w;
    vNormal = normalize(u * position.y * 0.5 + s * (position.z * 2.6 + aPart.z * 0.3) - d * (0.35 - aPart.x) * 0.10 * (1.0 - aPart.z) + 1e-5);
    vPart = aPart;
    gl_Position = projectionMatrix * viewMatrix * vec4(vPlace, 1.0);
  }
`;

export const FISH_FRAGMENT = /* glsl */ `
  ${COMMON}${WATER}${LIGHT}
  varying vec3 vPlace;
  varying vec3 vNormal;
  varying vec3 vPart;
  void main() {
    vec3 n = normalize(vNormal), v = normalize(uEye - vPlace);
    if (vPart.z > 0.5 && dot(n, v) < 0.0) n = -n;
    float u = vPart.x, y = vPart.y;
    // A blue back, a pale belly, and yellow from the back fin to the tail
    vec3 skin = mix(vec3(0.42, 0.55, 0.62), vec3(0.015, 0.13, 0.52), smoothstep(-0.65, 0.1, y));
    float gold = smoothstep(0.0, 0.10, u - 0.60 + 0.34 * max(y, 0.0) * (1.0 - vPart.z));
    skin = mix(skin, vec3(1.0, 0.60, 0.03), max(gold, vPart.z * step(0.8, u)));
    skin *= 0.86 + 0.14 * sin(u * 90.0) * (1.0 - vPart.z);
    float eye = length(vec2(u - 0.115, (y - 0.25) * 0.085));
    vec3 c = skin * lightAt(vPlace, n, 1.0, 0.4) * 0.62;
    c += pow(max(0.0, dot(n, normalize(v + SUN))), 18.0) * vec3(0.28, 0.34, 0.36) * (1.0 - vPart.z);
    if (vPart.z < 0.5) c = mix(c, vec3(0.004), smoothstep(0.026, 0.019, eye));
    gl_FragColor = vec4(through(c, vPlace), 1.0);
  }
`;

/** Open water behind everything, and the same shafts of light once more in front of the coral */
export const WATER_FRAGMENT = /* glsl */ `
  ${COMMON}${WATER}
  uniform mat4 uInverse;
  uniform float uAspect;
  uniform float uFront; // 1 for the layer in front
  uniform float uDimmer;
  varying vec2 vScreen;
  float shafts(vec2 s) {
    vec2 from = vec2(-0.45 * uAspect - 0.35, 1.75);
    vec2 d = s - from;
    float a = atan(d.x, -d.y), t = uTime * 0.05;
    float w = noise(vec2(a * 9.0 + t, 3.0 + t * 0.6)) * noise(vec2(a * 23.0 - t * 1.4, 8.0 + t)) * 1.5 + 0.35 * pow(noise(vec2(a * 52.0 + t * 1.5, t * 2.0)), 3.0);
    return smoothstep(0.30, 0.92, w) * exp(-max(0.0, length(d) - 0.7) * 0.62);
  }
  void main() {
    vec4 far = uInverse * vec4(vScreen.x / uAspect, vScreen.y, 1.0, 1.0);
    vec3 d = normalize(far.xyz / far.w - uEye);
    float s = shafts(vScreen);
    if (uFront > 0.5) { gl_FragColor = vec4(vec3(0.10, 0.40, 0.38) * s * 0.26 * uDimmer, 0.0); return; }
    gl_FragColor = vec4(water(d) + vec3(0.04, 0.36, 0.38) * s * smoothstep(-0.30, 0.25, d.y) * 0.8, 1.0);
  }
`;

export const SPECK_VERTEX = /* glsl */ `
  ${COMMON}
  attribute vec2 aSpeck; // its size, and its chance
  uniform float uPixel;
  uniform vec3 uMiddle;
  uniform float uRoom; // the specks fill a box this large round what is looked at
  varying float vClear;
  void main() {
    vec3 p = position + vec3(0.10, -0.035, 0.05) * uTime * (0.6 + aSpeck.y) / uRoom * 3.0;
    p += 0.02 * vec3(sin(uTime * 0.5 + aSpeck.y * 40.0), cos(uTime * 0.4 + aSpeck.y * 70.0), 0.0) * uFlow;
    p = (fract(p) - 0.5) * uRoom;
    vec4 e = viewMatrix * vec4(p + uMiddle, 1.0);
    gl_Position = projectionMatrix * e;
    float r = aSpeck.x * uRoom * uPixel / max(0.5, -e.z);
    gl_PointSize = clamp(r, 1.5, 26.0);
    vClear = min(1.0, r / 1.5) * smoothstep(0.5, 3.0, -e.z) / (1.0 + 0.05 * r * r) * (0.4 + 0.6 * fract(aSpeck.y * 7.0));
  }
`;
export const SPECK_FRAGMENT = /* glsl */ `
  uniform float uDimmer;
  varying float vClear;
  void main() {
    float r = length(gl_PointCoord - 0.5) * 2.0;
    gl_FragColor = vec4(vec3(0.42, 0.62, 0.58) * smoothstep(1.0, 0.35, r) * vClear * 0.30 * uDimmer, 0.0);
  }
`;

/** Small lights: a bead at each number, and the one that runs */
export const BEAD_VERTEX = /* glsl */ `
  ${COMMON}
  attribute vec4 aGlow; // colour, and size in units
  uniform float uPixel;
  varying vec3 vGlow;
  void main() {
    vec4 e = viewMatrix * vec4(position + sway(position), 1.0);
    vGlow = aGlow.rgb;
    gl_Position = projectionMatrix * e;
    gl_PointSize = max(5.0, aGlow.w * uPixel / max(0.5, -e.z));
  }
`;
export const BEAD_FRAGMENT = /* glsl */ `
  varying vec3 vGlow;
  void main() {
    float r = length(gl_PointCoord - 0.5) * 2.0;
    float core = smoothstep(0.26, 0.17, r), halo = pow(max(0.0, 1.0 - r), 3.0);
    gl_FragColor = vec4(vGlow * (core * 1.1 + halo * 0.55), 0.0);
  }
`;

export const THREAD_VERTEX = /* glsl */ `
  ${COMMON}
  attribute vec3 aNext;
  attribute vec2 aSide; // which edge, and how many steps from 1
  uniform vec2 uPage;
  uniform float uThick;
  varying vec2 vSide;
  void main() {
    vec4 a = projectionMatrix * viewMatrix * vec4(position + sway(position), 1.0), b = projectionMatrix * viewMatrix * vec4(aNext + sway(aNext), 1.0);
    vec2 d = (b.xy / b.w - a.xy / a.w) * uPage;
    d = length(d) > 1e-4 ? normalize(d) : vec2(1.0, 0.0);
    a.xy += vec2(-d.y, d.x) * aSide.x * uThick / uPage * a.w;
    vSide = aSide;
    gl_Position = a;
  }
`;
export const THREAD_FRAGMENT = /* glsl */ `
  uniform float uHead; // the light has come down to here
  uniform float uGleam;
  uniform vec3 uTint;
  varying vec2 vSide;
  void main() {
    float past = vSide.y - uHead;
    if (past < 0.0) discard;
    float x = abs(vSide.x);
    float line = smoothstep(0.42, 0.20, x) + 0.16 * pow(1.0 - x, 2.0);
    gl_FragColor = vec4(uTint * line * uGleam * (0.85 + 0.9 * exp(-past * 0.55)), 0.0);
  }
`;
