import { FACING, HEIGHTS, SLANT, SUN } from '@/lib/twin-primes/screens';
import { BEFORE, COUNT, PANE } from './hall';

export const f = (x: number) => x.toFixed(5);
const LAYERS = HEIGHTS.length + 1;
/** The picture of the beams keeps this much to either side of their middle */
const SPAN = 0.84;

export const BEAMS = { wide: COUNT * 16, tall: LAYERS * 32 };

const WINDOW = /* glsl */ `
  // Below zero inside a window: x along the row from its middle, y across it
  float window(vec2 p) {
    vec2 q = abs(p);
    q -= vec2(${f(PANE.along)}, ${f(PANE.across)}) - 0.24;
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.24;
  }
`;

const NOISE = /* glsl */ `
  float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float noise(vec2 p) {
    vec2 i = floor(p), g = fract(p);
    g = g * g * (3.0 - 2.0 * g);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), g.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), g.x), g.y);
  }
  float cloud(vec2 p) { return noise(p) * 0.55 + noise(p * 2.03 + 7.1) * 0.28 + noise(p * 4.1 + 3.7) * 0.17; }
`;

const RULE = /* glsl */ `
  uniform int uBase;              // all numbers are counted from here, so that they stay small
  uniform sampler2D uNumbers;     // for each number: shut by a finer screen, one of a pair, light nearby
  vec4 number(int n) { return texelFetch(uNumbers, ivec2(clamp(n + ${BEFORE}, 0, ${COUNT - 1}), 0), 0); }
  // Is the screen for p closed in front of this number? It is for each multiple of p but p itself.
  bool shut(int n, int p) {
    if (p == 0) return number(n).r > 0.5;
    int m = n + uBase;
    return m % p == 0 && m != p;
  }
`;

/** Draws how much sun is left after each screen: along the row, across it, and one band for each screen passed */
export const BEAMS_FRAGMENT = /* glsl */ `
  varying vec2 vUv;
  uniform int uPrimes[${HEIGHTS.length}];
  uniform vec2 uSlide[${HEIGHTS.length}];   // how far each screen still has to slide, and where it begins
  uniform float uPairs;
  const float HEIGHT[${HEIGHTS.length}] = float[](${HEIGHTS.map(f).join(', ')});
  ${WINDOW}
  ${RULE}
  ${NOISE}
  void main() {
    float along = vUv.x * ${f(COUNT)} - ${f(BEFORE + 0.5)};
    float band = vUv.y * ${f(LAYERS)};
    int passed = int(floor(band));
    float across = (fract(band) * 2.0 - 1.0) * ${f(SPAN)};
    float light = smoothstep(0.70, 0.60, abs(across)) * smoothstep(1.45, 1.55, along + float(uBase));
    float place = passed < ${HEIGHTS.length} ? HEIGHT[passed] : 1.5;
    float core = 0.45;
    for (int k = 0; k < passed; k++) {
      float q = along - uSlide[k].x;
      if (q < uSlide[k].y) continue;
      float n = floor(q + 0.5);
      // The sun is a disc, so edges soften with distance
      float soft = 0.014 + 0.0095 * (HEIGHT[k] - place);
      float d = window(vec2(q - n, across));
      light *= shut(int(n), uPrimes[k]) ? 0.0 : smoothstep(soft, -soft, d);
      core = smoothstep(0.02, -0.33, d);
    }
    float pair = number(int(floor(along + 0.5))).g * uPairs;
    // In the air a shaft has a bright heart, soft sides and fine streaks. On the tiles the light is even.
    float streak = 0.62 + 0.76 * noise(vec2(along * 13.0, across * 11.0));
    float shaft = light * (0.07 + 1.25 * core * core) * mix(1.0, streak, 0.7);
    gl_FragColor = vec4(light * (1.0 - pair), light * pair, shaft * (1.0 - pair), shaft * pair);
  }
`;

/** What everything in the gallery shares: the beams, the light they throw about, and the air */
export const LIGHT = /* glsl */ `
  uniform sampler2D uBeams;
  uniform float uSmear;
  uniform float uAdapt;      // the eye gets used to more light or less
  uniform float uTime;
  uniform float uMirror;     // 1 for the gallery's reflection in the floor
  ${RULE}
  const vec2 FACING = vec2(${FACING.map(f).join(', ')});
  const vec3 SUN = normalize(vec3(${SUN.map(f).join(', ')}));
  const vec3 IVORY = vec3(1.08, 1.00, 0.90);
  const vec3 GOLD = vec3(1.85, 1.02, 0.25);
  const vec3 SKY = vec3(0.26, 0.34, 1.05);
  const vec3 HAZE = vec3(0.050, 0.040, 0.072);
  const vec3 GLARE = vec3(0.34, 0.235, 0.165);   // the far end
  ${NOISE}
  // A place in the gallery, seen along the sun: along the row, across it, and height towards the sun
  vec3 sunward(vec3 p) {
    float h = dot(p.xy, FACING);
    return vec3(${f(SLANT)} * h - p.z, FACING.y * p.x - FACING.x * p.y, h);
  }
  // In red and green what reaches a surface, in blue and alpha what shines in the dust: lone primes and pairs
  vec4 beamAt(vec3 s, float lod) {
    float passed = 0.0;
    ${HEIGHTS.map((h) => `passed += step(s.z, ${f(h)});`).join(' ')}
    float v = (passed + 0.5 + 0.5 * clamp(s.y / ${f(SPAN)}, -0.92, 0.92)) / ${f(LAYERS)};
    return textureLod(uBeams, vec2((s.x + ${f(BEFORE + 0.5)}) / ${f(COUNT)}, v), lod);
  }
  vec3 colour(vec2 b) { return b.x * IVORY + b.y * GOLD; }
  // Warm light from the bright tiles below, cool light from the opening above
  vec3 around(vec3 p, vec3 n) {
    float at = clamp(-p.z + ${f(BEFORE)}, 0.0, ${f(COUNT - 1.001)});
    int i = int(at);
    vec2 glow = mix(texelFetch(uNumbers, ivec2(i, 0), 0).ba, texelFetch(uNumbers, ivec2(i + 1, 0), 0).ba, fract(at));
    vec2 down = vec2(0.0, 0.0) - p.xy;
    float d = length(down) + 1e-3;
    vec3 e = colour(glow) * uAdapt * max(0.0, dot(n.xy, down / d) * 0.84 + 0.16) * 7.5 / pow(1.0 + 0.30 * d * d, 0.78);
    vec2 up = FACING * 12.6 - p.xy;
    d = length(up) + 1e-3;
    e += SKY * max(0.0, dot(n.xy, up / d) * 0.82 + 0.18) * 0.62 / (1.0 + 0.22 * d);
    return e + vec3(0.011, 0.013, 0.050);
  }
  // Sunlight caught by dust between the eye and p
  vec3 air(vec3 o, vec3 p) {
    vec3 d = p - o;
    float far = length(d);
    d /= far;
    float side = FACING.y * o.x - FACING.x * o.y, turn = FACING.y * d.x - FACING.x * d.y;
    if (abs(turn) < 1e-5) return vec3(0.0);
    float a = (-0.7 - side) / turn, b = (0.7 - side) / turn;
    float from = max(min(a, b), 0.0), to = min(max(a, b), min(far, 250.0));
    // A reflected ray starts below the floor, where there is no air
    if (uMirror > 0.5) from = max(from, -o.y / d.y);
    if (to <= from) return vec3(0.0);
    const int N = 22;
    float each = (to - from) / float(N);
    float pace = abs(-d.z + ${f(SLANT)} * dot(d.xy, FACING));
    float lod = clamp(log2(each * pace * 16.0 + 1e-3) + uSmear + uMirror * 0.8, 0.0, 3.6);
    vec2 sum = vec2(0.0);
    for (int i = 0; i < N; i++) {
      float t = from + (float(i) + 0.5) * each;
      vec3 p = o + d * t, s = sunward(p);
      // Brighter where the shafts land, and between the screens
      float more = 1.0 + 0.9 * exp(-max(p.y, 0.0) * 1.3) + 1.1 * smoothstep(5.0, 8.5, s.z);
      // The mirror in the floor keeps only the light below the screens
      more *= 1.0 - uMirror * smoothstep(4.0, 5.0, s.z);
      sum += beamAt(s, lod).ba * more * exp(-t * 0.0055) * smoothstep(235.0, 90.0, t);
    }
    vec3 m = o + d * (from + to) * 0.5;
    float drift = uTime * 0.05;
    float smoke = 0.50 + 0.50 * cloud(vec2(m.x * 0.45 + m.z * 0.8 + drift, m.y * 0.38 - drift * 0.7)) + 0.50 * cloud(vec2(m.z * 2.1 - m.y * 0.9 + drift * 2.0, m.y * 1.5 + drift * 1.6));
    sum *= each * smoke * uAdapt * mix(0.45, 1.0, smoothstep(0.2, 0.8, uAdapt));
    // The heart of a shaft is nearly white
    float heart = sum.x + sum.y;
    return colour(sum) * (0.50 + 0.62 * min(heart, 1.5)) + vec3(0.62, 0.50, 0.34) * smoothstep(0.35, 1.3, heart) * 0.9;
  }
  vec3 eye() { return uMirror > 0.5 ? vec3(cameraPosition.x, -cameraPosition.y, cameraPosition.z) : cameraPosition; }
  vec3 through(vec3 c, vec3 p) {
    vec3 o = eye();
    float far = distance(o, p);
    // Near by the air is clear. The distance is full of light that has lost its edges.
    float clear = exp(-pow(far * 0.0070, 1.9));
    return c * clear * smoothstep(262.0, 170.0, far) + mix(HAZE, GLARE, smoothstep(50.0, 190.0, far)) * (1.0 - clear) + air(o, p);
  }
`;

/** The parts that only a fragment shader can work out */
export const DRAWN = /* glsl */ `
  vec3 sunOn(vec3 p) {
    vec3 s = sunward(p);
    return colour(beamAt(s, clamp(log2(fwidth(s.x) * 16.0 + 1e-4), 0.0, 3.5)).rg);
  }
  // Turns the face of a stone to follow a carved height
  vec3 carved(vec3 n, vec3 p, float h) {
    vec3 dx = dFdx(p), dy = dFdy(p), a = cross(dy, n), b = cross(n, dx);
    float det = dot(dx, a);
    return normalize(abs(det) * n - sign(det) * (dFdx(h) * a + dFdy(h) * b));
  }
  float line(float d, float w) { float a = fwidth(d) + 1e-4; return smoothstep(w + a, w - a, abs(d)); }
`;

export const SHAPES = WINDOW;
