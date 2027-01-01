import { FOLDS } from '@/lib/functions/grains';
import { GRAIN } from '@/lib/functions/pile';
import { BOARD_HALF, FLOOR, PLAIN, SQUARE, TERRACE } from './layout';

/** Heaps that can throw a shadow, or show in the polished board, at one time */
export const BIG = 12;
/** The 64 heaps, and the one that grew by adding */
export const ALL = 65;
const f = (n: number) => (Number.isInteger(n) ? `${n}.0` : `${n}`);

/** From a grain to a mountain range in one picture: depth is kept as a logarithm, or near things and far would mix */
const DEEP_VERTEX = /* glsl */ `
  varying float vDeep;
  void sink() { vDeep = 1.0 + gl_Position.w; }
`;
const DEEP = /* glsl */ `
  varying float vDeep;
  void sink(float more) { gl_FragDepth = clamp(log2(max(1e-6, 1.0 + (vDeep - 1.0) * more)) / 20.0, 0.0, 1.0); }
`;

/** Sky, mist, cloud and sunlight */
const AIR = /* glsl */ `
  uniform vec3 uEye;
  uniform vec3 uSun;
  uniform float uPixel;    // what a pixel covers at a distance of 1
  uniform float uTime;
  uniform float uVeil;     // 1 hides the far mountains in mist
  uniform sampler2D uNoise; // two kinds of cloudiness, a smooth ripple, and fine speckle; it repeats
  const float PI = 3.14159265;
  const vec3 SUNLIGHT = vec3(1.95, 1.50, 0.98);

  float hash2(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  vec3 skyAt(vec3 d) {
    float up = max(d.y, 0.0), side = dot(normalize(d.xz + 1e-6), normalize(uSun.xz)) * 0.5 + 0.5;
    vec3 c = mix(vec3(0.052, 0.150, 0.165), vec3(0.006, 0.024, 0.036), smoothstep(0.06, 0.34, up));
    c = mix(c, mix(vec3(0.150, 0.275, 0.262), vec3(0.34, 0.42, 0.33), side * side), exp(-pow(up * 9.0, 1.6)) * 0.90);
    vec3 low = mix(vec3(0.270, 0.390, 0.350), vec3(0.74, 0.66, 0.44), side * side * side);
    c = mix(c, low, exp(-pow(up * 26.0, 1.3)));
    return c;
  }
  vec3 mistColour(vec3 d) { return skyAt(normalize(vec3(d.x, max(0.004, 0.25 * d.y), d.z))) * vec3(0.80, 0.84, 0.84); }
  /** Mist fills the plain and thins upwards */
  float mistTo(vec3 p, float far) {
    const float THIN = 1.0 / 820.0;
    float a = max(uEye.y - (${f(Math.round(PLAIN))}), 0.0) * THIN, b = max(p.y - (${f(Math.round(PLAIN))}), 0.0) * THIN, d = b - a;
    float most = exp(-min(a, b)), mean = abs(d) < 0.01 ? most : most * (1.0 - exp(-abs(d))) / abs(d);
    float veil = uVeil * max(0.0, 1.0 - 90.0 / far) * far / 1400.0;
    return 1.0 - exp(-far * mean / 27000.0 - veil);
  }
  /** Banks of cloud, drawn as a few level sheets that the line of sight passes through */
  vec2 cloudTo(vec3 d, float far) {
    float shut = 1.0, light = 0.0;
    if (far < 3000.0) return vec2(0.0);
    for (int i = 0; i < 6; i++) {
      float k = float(i), high = ${f(Math.round(PLAIN))} + 430.0 + 85.0 * k, t = (high - uEye.y) / (abs(d.y) < 1e-5 ? 1e-5 : d.y);
      if (t < 0.0 || t > far) continue;
      float skim = smoothstep(0.004, 0.020, abs(d.y));
      vec2 q = uEye.xz + d.xz * t;
      float spread = t * uPixel / max(abs(d.y), 0.02), lod = log2(max(1.0, spread / 130.0));
      float body = smoothstep(5.0, 90.0, abs(high - uEye.y)) * textureLod(uNoise, q / 33000.0 + vec2(uTime * 0.00022, 0.0), lod + 1.0).r * 0.74 + textureLod(uNoise, q / 11000.0 + vec2(uTime * 0.0006, 0.31), lod + 3.4).g * 0.26;
      float mid = 1.0 - pow(abs(k - 2.0) / 4.0, 2.0);
      float thick = smoothstep(0.60 - 0.05 * mid, 0.80 - 0.05 * mid, body) * smoothstep(3500.0, 11000.0, t) * smoothstep(52000.0, 20000.0, t);
      thick = 1.0 - exp(-thick * skim * 0.085 / max(abs(d.y), 0.045));
      light += shut * thick * (0.55 + 0.13 * k);
      shut *= 1.0 - thick;
    }
    return vec2(1.0 - shut, light);
  }
  vec3 through(vec3 c, vec3 p) {
    vec3 d = p - uEye;
    float far = length(d);
    d /= far;
    if (far > 30.0) c = mix(c, mistColour(d), mistTo(p, far));
    vec2 cloud = cloudTo(d, far);
    return c * (1.0 - cloud.x) + cloud.y * mix(vec3(0.33, 0.47, 0.445), vec3(0.74, 0.74, 0.58), 0.5 + 0.5 * dot(normalize(d.xz + 1e-6), normalize(uSun.xz)));
  }
`;

/** Heaps that matter to what is being lit: their shadows, and their reflections */
const NEAR_HEAPS = /* glsl */ `
  uniform vec4 uBig[${BIG}];    // middle of the foot, and how far it reaches
  uniform vec4 uBigMore[${BIG}]; // height, whether it is a column, which heap it is, and how much it counts
  const vec3 RICE = vec3(0.94, 0.865, 0.715);

  /** How much sun gets past the heaps, with a soft edge. The clearance along a ray over a cone has one lowest point. */
  float sunAt(vec3 p, float self) {
    float climb = uSun.y / length(uSun.xz), open = 1.0;
    vec2 way = normalize(uSun.xz);
    for (int i = 0; i < ${BIG}; i++) {
      vec4 b = uBig[i], m = uBigMore[i];
      if (m.w <= 0.0 || abs(m.z - self) < 0.5) continue;
      vec2 q = p.xz - b.xz;
      float along = dot(q, way), past = dot(q, vec2(-way.y, way.x)), y = p.y - b.y;
      if (abs(past) > b.w * 1.2) continue;
      float clear;
      if (m.y > 0.5) {
        float t = max(0.0, -along);
        if (along > b.w) continue;
        clear = max((y + climb * t - m.x) / (0.02 + 0.03 * t), (abs(past) - b.w) / (0.004 + 0.02 * t));
      } else {
        float steep = m.x / b.w, s = -climb * abs(past) / sqrt(max(1e-5, steep * steep - climb * climb));
        s = max(s, along);
        float gap = y + climb * (s - along) - m.x + steep * length(vec2(past, s));
        clear = gap / (0.035 * (s - along) + 0.018 * b.w) + 0.35;
      }
      open = min(open, mix(1.0, smoothstep(0.0, 1.0, clear), m.w));
    }
    return open;
  }
  /** What a polished surface shows in this direction */
  vec3 mirror(vec3 p, vec3 d) {
    vec3 c = skyAt(d);
    float best = 1e9;
    for (int i = 0; i < ${BIG}; i++) {
      vec4 b = uBig[i], m = uBigMore[i];
      if (m.w < 0.5 || m.y > 0.5) continue;
      float steep = m.x / b.w;
      vec3 q = p - b.xyz - vec3(0.0, m.x, 0.0);
      float A = dot(d.xz, d.xz) * steep * steep - d.y * d.y, B = dot(q.xz, d.xz) * steep * steep - q.y * d.y, C = dot(q.xz, q.xz) * steep * steep - q.y * q.y, D = B * B - A * C;
      if (D < 0.0) continue;
      float t = (-B - sqrt(D)) / A, y = q.y + d.y * t;
      if (t < 0.0 || t > best || y > 0.0 || y < -m.x) continue;
      best = t;
      vec3 n = normalize(vec3(q.xz + d.xz * t, 0.0).xzy * vec3(1.0, 0.0, 1.0) * steep / max(1e-6, length(q.xz + d.xz * t)) + vec3(0.0, 1.0, 0.0));
      vec3 lit = RICE * (SUNLIGHT * max(0.0, dot(n, uSun)) + vec3(0.10, 0.17, 0.17));
      c = mix(mix(lit, mistColour(d), mistTo(p + d * t, t)), skyAt(d), uVeil * step(40.0, b.w));
    }
    return c;
  }
`;

const FOLDED = /* glsl */ `
  const int FOLDS = ${FOLDS.length};
  const vec4 FOLD[FOLDS] = vec4[FOLDS](${FOLDS.map((v) => `vec4(${v.map(f).join()})`).join()});
  /** The height of a heap as in heapShape, with how it changes outwards and round about */
  vec3 heapShape(float o, float a, float turn) {
    float s = 0.0, so = 0.0, sa = 0.0;
    for (int i = 0; i < FOLDS; i++) {
      float x = FOLD[i].x * a + FOLD[i].z * (1.0 + turn) + FOLD[i].w * o;
      s += FOLD[i].y * cos(x);
      so -= FOLD[i].y * FOLD[i].w * sin(x);
      sa -= FOLD[i].y * FOLD[i].x * sin(x);
    }
    float e = 4.0 * o * (1.0 - o);
    return vec3(1.0 - o + e * s, -1.0 + 4.0 * (1.0 - 2.0 * o) * s + e * so, e * sa);
  }
`;

const RICE = /* glsl */ `
  /** Rice lets light in: shade is never black, and a little warmth comes round the edge */
  vec3 riceLight(vec3 body, vec3 n, vec3 v, float sun, float open) {
    float facing = dot(n, uSun);
    vec3 light = SUNLIGHT * smoothstep(-0.10, 1.05, facing) * 1.04 * sun;
    light += mix(vec3(0.060, 0.112, 0.115), vec3(0.150, 0.262, 0.262), 0.5 + 0.5 * n.y) * open;
    light += vec3(0.17, 0.105, 0.050) * (0.35 + 0.65 * sun) * smoothstep(-0.9, 0.1, facing) * open;
    float rim = pow(1.0 - max(0.0, dot(n, v)), 3.0);
    return body * light + vec3(0.10, 0.13, 0.11) * rim * open;
  }
`;

export const SKY_VERTEX = /* glsl */ `
  varying vec3 vFar;
  uniform mat4 uUnproject;
  void main() {
    vec4 far = uUnproject * vec4(position.xy, 0.5, 1.0);
    vFar = far.xyz / far.w;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;
export const SKY_FRAGMENT = /* glsl */ `
  varying vec3 vFar;
  ${AIR}
  void main() {
    vec3 d = normalize(vFar), c = skyAt(d);
    float a = atan(d.x, -d.z) / (2.0 * PI), up = d.y / length(d.xz);
    // Blue hills far behind, in washes of ink
    for (int i = 0; i < 4; i++) {
      float k = float(i), m = 3.0 + k;
      float top = (0.060 - 0.0125 * k) * (0.30 + 0.9 * textureLod(uNoise, vec2(a * m, 0.13 + 0.21 * k), 0.0).g) * (0.55 + 0.8 * textureLod(uNoise, vec2(a * 2.0, 0.7 + 0.1 * k), 0.0).r);
      top += 0.004 * (textureLod(uNoise, vec2(a * m * 5.0, 0.4), 0.0).g - 0.5) - 0.012;
      vec3 wash = mix(mistColour(d), vec3(0.105, 0.215, 0.235), (0.22 + 0.12 * k) * smoothstep(0.016, 0.0, top - up));
      c = mix(c, wash, smoothstep(0.0006, -0.0006, up - top) * (1.0 - uVeil));
    }
    c = mix(c, mistColour(d), smoothstep(0.012, -0.012, up));
    // High streaks of cloud that catch the light
    if (d.y > 0.01) {
      vec2 q = d.xz / (d.y + 0.10);
      float s = textureLod(uNoise, q * vec2(0.045, 0.16) + vec2(uTime * 0.0003, 0.2), 0.0).r * 0.6 + textureLod(uNoise, q * vec2(0.13, 0.60) + vec2(uTime * 0.0005, 0.0), 0.0).g * 0.4;
      c += skyAt(vec3(d.x, 0.06, d.z)) * 0.20 * smoothstep(0.50, 0.85, s) * smoothstep(0.02, 0.10, d.y) * smoothstep(0.36, 0.14, d.y);
    }
    vec2 cloud = cloudTo(d, 90000.0);
    c = c * (1.0 - cloud.x) + cloud.y * mix(vec3(0.33, 0.47, 0.445), vec3(0.74, 0.74, 0.58), 0.5 + 0.5 * dot(normalize(d.xz + 1e-6), normalize(uSun.xz)));
    gl_FragColor = vec4(c, 1.0);
  }
`;

export const GROUND_VERTEX = /* glsl */ `
  varying vec3 vAt;
  ${DEEP_VERTEX}
  void main() {
    vAt = position;
    gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
    sink();
  }
`;
export const GROUND_FRAGMENT = /* glsl */ `
  varying vec3 vAt;
  ${DEEP}${AIR}${NEAR_HEAPS}
  /** Stone flags of the terrace: colour, and how polished */
  vec3 terrace(vec2 p, float out_, float pixel, vec3 v, float sun) {
    vec2 q = mat2(0.921, 0.389, -0.389, 0.921) * p / 0.62;
    q.x += 0.5 * mod(floor(q.y), 2.0);
    vec2 cell = floor(q), e = abs(fract(q) - 0.5);
    float w = pixel / 0.62, joint = smoothstep(0.494 + w, 0.486 - w, max(e.x, e.y));
    float tone = hash2(cell), vein = texture2D(uNoise, p * 1.3 + tone).g, fine = texture2D(uNoise, p * 9.0).a;
    vec3 stone = mix(vec3(0.014, 0.027, 0.030), vec3(0.036, 0.056, 0.055), tone * 0.5 + vein * 0.6) * (0.82 + 0.36 * fine);
    float kerb = smoothstep(${f(TERRACE - 0.34)} - pixel, ${f(TERRACE - 0.34)} + pixel, out_);
    stone = mix(stone * mix(0.34, 1.0, joint), vec3(0.155, 0.185, 0.160) * (0.8 + 0.4 * fine), kerb);
    vec3 n = normalize(vec3((vein - 0.5) * 0.004, 1.0, (texture2D(uNoise, p * 0.4).r - 0.5) * 0.012));
    vec3 c = stone * (SUNLIGHT * uSun.y * 2.3 * sun + vec3(0.22, 0.36, 0.36));
    float shine = 0.035 + 0.62 * pow(1.0 - max(0.0, v.y), 4.0);
    return c + mirror(vAt, reflect(-v, n)) * shine * joint * (1.0 - 0.7 * kerb) * (0.55 + 0.45 * vein);
  }
  void main() {
    vec3 v = uEye - vAt;
    float far = length(v), out_ = length(vAt.xz), pixel = far * uPixel;
    v /= far;
    float flat_ = pixel / max(0.012, v.y); // a pixel reaches this far along the ground
    float sun = sunAt(vAt, -1.0);
    vec3 c;
    if (vAt.y > ${f(FLOOR - 0.001)}) c = terrace(vAt.xz, out_, sqrt(pixel * flat_), v, sun);
    else {
      // Flooded fields in steps, each held in by a low bank that follows the hill
      float d = out_ - ${f(TERRACE)}, a = atan(vAt.x, -vAt.z);
      float size = clamp(0.030 * out_, 1.2, 210.0), level = exp2(floor(log2(size)) + 1.0);
      float warp = texture2D(uNoise, vAt.xz / (level * 26.0)).g, warp2 = texture2D(uNoise, vAt.xz / (level * 7.0)).r;
      float rows = (vAt.z * 0.72 + vAt.x * 0.35) / level + 3.0 * warp + 0.45 * warp2, row = floor(rows);
      float across = (vAt.x * 0.9 - vAt.z * 0.28) / (level * (1.8 + 2.4 * hash2(vec2(row, 3.0)))) + 1.2 * warp + hash2(vec2(row, 9.0)) * 9.0, col = floor(across);
      float id = hash2(vec2(row, col) + 0.5), id2 = hash2(vec2(col, row) + 7.5);
      float edge = min(min(fract(rows), 1.0 - fract(rows)), 1.7 * min(fract(across), 1.0 - fract(across)));
      float ring = abs(fract(log2(size) + 0.5) - 0.5), soft = flat_ / level;
      edge = min(edge, ring * 9.0 + (size > 1.25 && size < 209.0 ? 0.0 : 1.0));
      float bank = smoothstep(0.10 + soft, 0.045 - soft * 0.2, edge) * clamp(0.35 / max(soft, 0.05), 0.0, 1.0);
      float fine = texture2D(uNoise, vAt.xz / 2.1).a - 0.5, broad = texture2D(uNoise, vAt.xz / 5200.0).r;
      vec3 green = mix(vec3(0.026, 0.074, 0.058), vec3(0.070, 0.128, 0.078), id2) * (1.0 + 0.7 * fine);
      green = mix(green, vec3(0.165, 0.160, 0.085), smoothstep(0.86, 0.90, id2) * 0.7);
      float facing = 0.28 + 0.9 * uSun.y;
      vec3 land = green * (SUNLIGHT * facing * 1.5 * sun + vec3(0.20, 0.34, 0.34));
      vec3 water = skyAt(reflect(-v, normalize(vec3(0.006 * sin(vAt.x * 2.0 + uTime), 1.0, 0.0)))) * (0.30 + 0.80 * pow(1.0 - max(0.0, v.y), 2.5)) + vec3(0.010, 0.026, 0.025);
      float wet = smoothstep(0.66, 0.62, id + 0.7 * (broad - 0.5));
      c = mix(land, water, wet);
      c = mix(c, vec3(0.022, 0.046, 0.034) * (SUNLIGHT * 0.5 * sun + 0.5), bank);
      float gone = smoothstep(0.12, 0.75, soft);
      c = mix(c, mix(vec3(0.055, 0.110, 0.080) * (SUNLIGHT * facing * sun + 0.35), water, 0.5), gone);
      // Grass round the terrace
      vec3 grass = vec3(0.030, 0.062, 0.038) * (0.5 + 1.3 * texture2D(uNoise, vAt.xz / 0.9).a) * (SUNLIGHT * facing * 1.5 * sun + 0.45);
      c = mix(grass, c, smoothstep(2.0, 9.0, d + 6.0 * (warp2 - 0.5)));
      // A river over the plain
      float far_ = -vAt.z, run = -5200.0 + 2600.0 * sin(far_ / 5200.0 + 0.6) + 900.0 * sin(far_ / 1900.0) + 0.16 * far_;
      float wide = 130.0 + 0.004 * max(0.0, far_), bed = abs(vAt.x - run);
      float river = smoothstep(wide + flat_, wide - flat_, bed) * smoothstep(2600.0, 4200.0, far_) * smoothstep(0.004, 0.030, v.y);
      c = mix(c, skyAt(reflect(-v, vec3(0.0, 1.0, 0.0))) * 0.80, river);
    }
    gl_FragColor = vec4(through(c, vAt), 1.0);
    sink(1.0);
  }
`;

/** The square that a heap stands on. Each is as wide as its heap needs: stone at first, and further out a field. */
export const PAD_VERTEX = /* glsl */ `
  attribute float aHeap;
  uniform vec4 uHeap[${ALL}];
  uniform vec4 uMore[${ALL}];
  varying vec3 vAt;
  varying vec3 vSide;
  varying vec2 vOn;
  varying float vHeap;
  varying float vSize;
  ${DEEP_VERTEX}
  void main() {
    vec4 b = uHeap[int(aHeap)], m = uMore[int(aHeap)];
    float k = b.w * mix(1.07, 1.0, m.y), deep = min(b.w * 0.10 * (1.0 - 0.8 * m.y), 9.0);
    float a = aHeap * 0.37 * step(24.0, aHeap), c = cos(a), s = sin(a);
    vec2 q = mat2(c, s, -s, c) * position.xz;
    vAt = b.xyz + vec3(q.x * k, (position.y - 1.0) * deep, q.y * k);
    vSide = vec3(mat2(c, s, -s, c) * normal.xz, normal.y).xzy;
    vOn = position.xz;
    vHeap = aHeap;
    vSize = k;
    gl_Position = m.w < 0.5 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * viewMatrix * vec4(vAt, 1.0);
    sink();
  }
`;
export const PAD_FRAGMENT = /* glsl */ `
  varying vec3 vAt;
  varying vec3 vSide;
  varying vec2 vOn;
  varying float vHeap;
  varying float vSize;
  ${DEEP}${AIR}${NEAR_HEAPS}
  void main() {
    vec3 v = uEye - vAt;
    float far = length(v), pixel = far * uPixel / vSize, flat_ = pixel / sqrt(max(0.03, v.y / far));
    v /= far;
    float dark = mod(floor(vHeap + 0.5), 2.0), field = smoothstep(2.0, 30.0, vSize);
    float fine = texture2D(uNoise, vAt.xz / (0.11 + 0.02 * vSize)).g, grit = texture2D(uNoise, vAt.xz / 0.21).a;
    vec3 stone = mix(vec3(0.155, 0.235, 0.190), vec3(0.018, 0.030, 0.032), dark) * (0.72 + 0.5 * fine + 0.12 * grit);
    vec2 rows = fract(vOn * vec2(9.0, 13.0));
    float furrow = smoothstep(0.0, 0.5, min(rows.x, rows.y)) * clamp(0.02 / pixel, 0.0, 1.0);
    vec3 crop = mix(vec3(0.150, 0.205, 0.130), vec3(0.028, 0.072, 0.056), dark) * (0.62 + 0.55 * fine + 0.18 * furrow);
    float e = max(abs(vOn.x), abs(vOn.y));
    float line = smoothstep(0.018 + flat_, 0.010, abs(e - 0.945)) * clamp(0.02 / flat_, 0.0, 1.0);
    vec3 body = mix(stone, crop, field);
    body = mix(body, mix(vec3(0.55, 0.38, 0.13), vec3(0.20, 0.22, 0.14), field), line * step(0.5, vSide.y));
    float sun = sunAt(vAt, -1.0);
    vec3 c = body * (SUNLIGHT * max(0.0, dot(vSide, uSun)) * 2.3 * sun + mix(vec3(0.10, 0.16, 0.16), vec3(0.22, 0.36, 0.36), vSide.y));
    if (vSide.y > 0.5 && field < 1.0) c += mirror(vAt, reflect(-v, vec3(0.0, 1.0, 0.0))) * (0.035 + 0.40 * pow(1.0 - v.y, 4.0)) * (1.0 - field);
    gl_FragColor = vec4(through(c, vAt), 1.0);
    sink(1.0);
  }
`;

export const HEAP_VERTEX = /* glsl */ `
  attribute float aHeap;
  uniform vec4 uHeap[${ALL}]; // middle of the foot, and how far it reaches
  uniform vec4 uMore[${ALL}]; // height, whether it is a column, how brown the rice is, and whether it is drawn
  varying vec3 vAt;
  varying vec2 vPolar;
  varying float vHeap;
  varying vec4 vMore;
  varying float vReach;
  ${DEEP_VERTEX}${FOLDED}
  void main() {
    vec4 b = uHeap[int(aHeap)];
    vMore = uMore[int(aHeap)];
    float o = position.x, a = position.y;
    float high = mix(heapShape(o, a, aHeap).x, min(1.0, (1.0 - o) / 0.04), vMore.y);
    float wide = mix(o, min(1.0, o / 0.96), vMore.y);
    vAt = b.xyz + vec3(b.w * wide * cos(a), vMore.x * high, b.w * wide * sin(a));
    vPolar = vec2(o, a);
    vHeap = aHeap;
    vReach = b.w;
    gl_Position = projectionMatrix * viewMatrix * vec4(vAt, 1.0);
    sink();
  }
`;
export const HEAP_FRAGMENT = /* glsl */ `
  varying vec3 vAt;
  varying vec2 vPolar;
  varying float vHeap;
  varying vec4 vMore;
  varying float vReach;
  uniform sampler2D uGrains; // real grains seen from above: which way they face, how high they lie, and how pale they are
  uniform float uMarked;
  ${DEEP}${AIR}${NEAR_HEAPS}${FOLDED}${RICE}
  void main() {
    vec3 v = uEye - vAt;
    float far = length(v), pixel = far * uPixel, o = clamp(vPolar.x, 0.001, 1.0), a = vPolar.y;
    v /= far;
    vec2 er = vec2(cos(a), sin(a)), et = vec2(-er.y, er.x);
    vec3 s = heapShape(o, a, vHeap);
    float steep = vMore.x / vReach, run = vReach * o;
    vec2 g = vec2(steep * s.y, steep * s.z / max(o, 0.02));
    // Rice runs down in chutes: fine ones between broad ones, for as far in as one can see
    float shade = 0.0;
    float around = a / (2.0 * PI) + 0.5;
    for (int i = 0; i < 7; i++) {
      float m = exp2(float(i)), wide = 2.0 * PI * run / (m * 32.0), seen = smoothstep(1.3, 5.0, wide / pixel);
      if (seen <= 0.0) break;
      vec2 q = vec2(around * m, o * (0.050 + 0.034 * m) + 0.137 * vHeap + 0.31 * float(i));
      float lod = log2(max(1.0, 8.0 * pixel / wide)), step_ = 1.0 / (m * 110.0);
      float l = textureLod(uNoise, q - vec2(step_, 0.0), lod).b, r = textureLod(uNoise, q + vec2(step_, 0.0), lod).b;
      float depth = 0.80 * smoothstep(0.0, 0.10, o) / (1.0 + 0.22 * float(i)) * mix(0.16, 1.0, smoothstep(0.5, 40.0, vReach));
      g.y += (r - l) * depth * seen * (0.5 + 0.9 * o);
      g.x += (textureLod(uNoise, q * vec2(1.0, 2.0) + 0.5, lod + 1.0).b - 0.5) * 0.050 * seen;
      shade += (l + r - 1.0) * 0.06 * seen;
    }
    g *= 1.0 - vMore.y;
    vec3 broad = normalize(vec3(-er * steep * s.y - et * steep * s.z / max(o, 0.02), 1.0).xzy);
    vec3 n = normalize(vec3(-er * g.x - et * g.y, 1.0).xzy);
    vec2 skin = vAt.xz;
    if (vMore.y > 0.5) {
      float wall = smoothstep(0.955, 0.965, o);
      broad = n = normalize(mix(vec3(0.0, 1.0, 0.0), vec3(er.x, 0.0, er.y), wall));
      if (wall > 0.5) skin = vec2(a * vReach, vAt.y);
    }
    float open = 1.0 + shade;
    vec3 body = RICE * (1.0 + 0.5 * shade);
    // The grains themselves, from a tile 128 mm wide
    float near = smoothstep(0.0060, 0.0013, pixel);
    if (near > 0.0) {
      vec2 q = skin / 0.128;
      vec4 one = texture2D(uGrains, q), two = texture2D(uGrains, mat2(0.6, 0.8, -0.8, 0.6) * q * 1.03 + 0.37);
      vec2 two_ = (two.rg - 0.5) * mat2(0.6, 0.8, -0.8, 0.6);
      float pick = smoothstep(-0.06, 0.06, one.b - two.b + (texture2D(uNoise, q * 0.11).g - 0.5) * 0.5);
      vec2 tilt = mix(two_, one.rg - 0.5, pick) * 2.0;
      float high = mix(two.b, one.b, pick), pale = mix(two.a, one.a, pick);
      vec3 t = vMore.y > 0.5 && abs(n.y) < 0.5 ? vec3(er.x, 0.0, er.y) + vec3(-er.y * tilt.x, tilt.y, er.x * tilt.x) * 0.9 : n + vec3(tilt.x, 0.0, tilt.y) * 0.95;
      n = normalize(mix(n, normalize(t), near));
      open *= mix(1.0, 0.34 + 0.95 * smoothstep(0.12, 0.72, high), near);
      body *= mix(vec3(1.0), mix(vec3(0.86, 0.80, 0.70), vec3(1.08, 1.08, 1.08), pale), near);
    } 
    float speck = texture2D(uNoise, skin / max(0.16, 0.006 * vReach)).a - 0.5;
    body *= 1.0 + 0.05 * speck;
    body = mix(body, body * vec3(0.68, 0.49, 0.33), vMore.z);
    float sun = sunAt(vAt, vHeap) * smoothstep(-0.05, 0.14, dot(broad, uSun));
    vec3 c = riceLight(body, n, v, sun, open * mix(0.72, 1.0, smoothstep(1.0, 0.82, o)));
    if (near > 0.0) c += SUNLIGHT * 0.30 * near * sun * pow(max(0.0, dot(n, normalize(uSun + v))), 40.0);
    c += vec3(0.10, 0.085, 0.05) * step(abs(uMarked - vHeap), 0.5) * (0.4 + 0.6 * pow(1.0 - max(0.0, dot(broad, v)), 2.0));
    gl_FragColor = vec4(through(c, vAt), 1.0);
    sink(1.0);
  }
`;

/** One grain of rice. `uFlip` −1 draws it upside down, as the polished board shows it. */
const GRAIN_BODY = /* glsl */ `
  const vec3 SIZE = vec3(${f(GRAIN.long)}, ${f(GRAIN.thick)}, ${f(GRAIN.wide)});
  varying vec3 vIn;      // where on the grain, from −1 to 1
  varying vec3 vFacing;
  varying vec3 vAt;
  varying float vLuck;
  varying float vSoft;
  varying float vSunny;
  varying float vBrown;
  varying float vOpen;
  mat3 lie(vec3 a) { // heading, tilt, roll
    float c = cos(a.x), s = sin(a.x), ct = cos(a.y), st = sin(a.y), cr = cos(a.z), sr = sin(a.z);
    return mat3(c, 0.0, s, 0.0, 1.0, 0.0, -s, 0.0, c) * mat3(ct, st, 0.0, -st, ct, 0.0, 0.0, 0.0, 1.0) * mat3(1.0, 0.0, 0.0, 0.0, cr, sr, 0.0, -sr, cr);
  }
  /** A little fuller at one end, with the nick at the other where the germ was */
  vec3 grainSkin(vec3 p) {
    float fat = 1.0 + 0.10 * p.x - 0.05 * p.x * p.x;
    vec3 q = vec3(p.x, p.yz * fat * (1.0 + 0.16 * p.x * p.x * (1.0 - p.x * p.x)));
    q.y *= 1.0 - 0.07 * exp(-p.z * p.z * 24.0) * step(0.0, p.y); // a shallow furrow
    float nick = exp(-dot(p - vec3(0.88, 0.40, 0.25), p - vec3(0.88, 0.40, 0.25)) * 12.0);
    return q * (1.0 - 0.20 * nick);
  }
`;
export const GRAIN_VERTEX = /* glsl */ `
  attribute vec3 aAt;
  attribute vec3 aLie;
  attribute vec2 aOrder;   // which heap, and when it falls, from 0 to 1
  uniform vec4 uHeap[${ALL}];
  uniform vec3 uEye;
  uniform vec2 uLens;      // the distance in focus, and how open the lens is
  uniform float uFlip;
  uniform float uSince[8]; // seconds since the heaps of the first row began to fall
  uniform float uLowest;    // heaps nearer than this are drawn as grains
  uniform vec2 uHeaps;      // from which heap to which
  ${GRAIN_BODY}${DEEP_VERTEX}
  void main() {
    vec4 b = uHeap[int(aOrder.x)];
    mat3 turn = lie(aLie);
    vec3 at = b.xyz + aAt;
    float drop = 0.0;
    if (aOrder.x < 7.5) {
      float t = uSince[int(aOrder.x)] - aOrder.y * 0.9, left = max(0.0, 0.16 - t);
      drop = t < 0.0 ? -1.0 : 4.9 * (0.0256 - (0.16 - left) * (0.16 - left)) * 0.55;
    }
    at.y = (at.y + max(0.0, drop)) * uFlip;
    float far = distance(at, uEye);
    vSoft = uLens.y * abs(far - uLens.x) / uLens.x;
    // Measured on the skin itself, so that the nick and the furrow catch the light
    vec3 a_ = normalize(abs(position.x) < 0.9 ? cross(position, vec3(1.0, 0.0, 0.0)) : cross(position, vec3(0.0, 1.0, 0.0))), b_ = cross(position, a_);
    vec3 s0 = grainSkin(position) * SIZE, s1 = grainSkin(normalize(position + 0.04 * a_)) * SIZE, s2 = grainSkin(normalize(position + 0.04 * b_)) * SIZE;
    vec3 bent = normalize(cross(s1 - s0, s2 - s0));
    vFacing = normalize(turn * (bent * sign(dot(bent, position)))) * vec3(1.0, uFlip, 1.0);
    vIn = position;
    vAt = at + turn * (grainSkin(position) * SIZE) * vec3(1.0, uFlip, 1.0) + vFacing * vSoft * 0.5;
    vLuck = fract(sin(aLie.x * 91.7 + aAt.x * 7919.0) * 437.5);
    vSunny = 1.0;
    vBrown = 0.0;
    vOpen = aOrder.x < 0.5 ? 1.0 : 0.45 + 0.55 * smoothstep(0.0, 1.0, (length(aAt.xz) / max(1e-4, b.w) + aAt.y / (0.55 * b.w)) * 0.85);
    bool gone = drop < 0.0 || (uFlip < 0.0 && max(abs(b.x), abs(b.z)) > 0.25) || distance(b.xyz, uEye) > uLowest || aOrder.x < uHeaps.x || aOrder.x >= uHeaps.y;
    gl_Position = gone ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * viewMatrix * vec4(vAt, 1.0);
    sink();
  }
`;
/** The outermost grains of a heap too large to draw them all. They lie on the cone, evenly spread. */
export const SKIN_VERTEX = /* glsl */ `
  attribute float aNumber;
  uniform vec4 uWhere;   // the heap
  uniform vec4 uKind;    // height, how many grains, how brown, and which heap
  uniform vec3 uEye;
  uniform vec3 uSun;
  ${GRAIN_BODY}${FOLDED}${DEEP_VERTEX}
  float luck(float n) { return fract(sin(n * 12.9898 + uKind.w) * 43758.5453); }
  void main() {
    float o = sqrt((aNumber + 0.5) / uKind.y), a = aNumber * 2.39996323;
    vec3 s = heapShape(o, a, uKind.w);
    float steep = uKind.x / uWhere.w;
    vec3 er = vec3(cos(a), 0.0, sin(a)), up = normalize(vec3(-er.x * steep * s.y, 1.0, -er.z * steep * s.y));
    vec3 along = normalize(vec3(er.x, steep * s.y, er.z)), side = cross(up, along);
    mat3 slope = mat3(along, up, side);
    mat3 turn = slope * lie(vec3(luck(aNumber) * 6.283, (luck(aNumber + 0.3) - 0.5) * 0.7, luck(aNumber + 0.7) * 6.283));
    vec3 at = uWhere.xyz + vec3(uWhere.w * o * er.x, uKind.x * s.x, uWhere.w * o * er.z) + up * SIZE.y * (luck(aNumber + 0.5) * 1.3 - 0.1);
    vFacing = normalize(turn * normalize(position / SIZE));
    vIn = position;
    vAt = at + turn * (grainSkin(position) * SIZE);
    vLuck = luck(aNumber + 0.9);
    vSoft = 0.0;
    vSunny = smoothstep(-0.05, 0.16, dot(up, uSun));
    vBrown = uKind.z;
    vOpen = 0.55 + 0.45 * luck(aNumber + 0.5);
    gl_Position = aNumber >= uKind.y ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * viewMatrix * vec4(vAt, 1.0);
    sink();
  }
`;
export const GRAIN_FRAGMENT = /* glsl */ `
  uniform sampler2D uShade;   // how far the sun gets, among the grains on the board
  uniform mat4 uShadeFrom;
  uniform float uShadeOn;
  uniform float uMarked;
  uniform float uFlip;
  varying vec3 vIn;
  varying vec3 vFacing;
  varying vec3 vAt;
  varying float vLuck;
  varying float vSoft;
  varying float vSunny;
  varying float vBrown;
  varying float vOpen;
  ${DEEP}${AIR}${NEAR_HEAPS}${RICE}
  ${shadeLookup()}
  void main() {
    vec3 v = normalize(uEye - vAt), n = normalize(vFacing);
    float look = max(0.0, dot(n, v));
    vec3 real = vAt * vec3(1.0, uFlip, 1.0), nn = n * vec3(1.0, uFlip, 1.0);
    float sun = vSunny * mix(1.0, shadeAt(real + nn * 0.0002, 0.0), uShadeOn);
    if (uShadeOn < 0.5) sun *= sunAt(real, vBrown > 0.5 ? 64.0 : -1.0) * 0.999 + 0.001;
    // Clear at the edges, milky in the heart, and some grains chalkier than others
    float streak = texture2D(uNoise, vec2(vIn.x * 0.045 + vLuck, atan(vIn.y, vIn.z) * 0.30 + vLuck * 7.0)).g - 0.5;
    float milk = smoothstep(0.30, 0.90, look) * smoothstep(1.02, 0.45, abs(vIn.x + 0.12 + 0.3 * streak));
    milk = clamp(milk + streak * 0.55 + (vLuck - 0.5) * 0.35, 0.0, 1.0);
    float fibre = texture2D(uNoise, vec2(vIn.x * 0.020 + vLuck * 3.0, atan(vIn.y, vIn.z) * 0.9)).b - 0.5;
    vec3 body = mix(vec3(0.40, 0.335, 0.225), vec3(1.0, 0.955, 0.85), clamp(0.22 + 0.78 * milk + 0.16 * fibre, 0.0, 1.0)) * (0.94 + 0.12 * vLuck);
    body = mix(body, body * vec3(0.68, 0.49, 0.33), vBrown);
    vec3 c = riceLight(body, nn, v * vec3(1.0, uFlip, 1.0), sun, vOpen * (0.62 + 0.38 * n.y * uFlip + 0.10));
    // Sunlight that has gone through the grain comes out on the far side, warm
    float back = pow(max(0.0, dot(v, -normalize(uSun + nn * 0.55))), 3.0), thin = 1.0 - 0.75 * look;
    c += vec3(1.25, 0.80, 0.38) * (0.06 + 0.95 * back * thin + 0.20 * smoothstep(0.5, -0.8, dot(nn, uSun))) * (0.25 + 0.75 * sun) * (1.0 - 0.55 * milk) * vOpen;
    float half_ = max(0.0, dot(nn, normalize(uSun + v * vec3(1.0, uFlip, 1.0))));
    c += SUNLIGHT * (1.1 * pow(half_, 240.0) + 0.22 * pow(half_, 26.0)) * sun + skyAt(reflect(-v, n)) * (0.03 + 0.30 * pow(1.0 - look, 4.0)) * vOpen;
    c += vec3(0.10, 0.085, 0.05) * uMarked;
    float soft = clamp(vSoft / ${f(GRAIN.thick)}, 0.0, 6.0);
    float alpha = soft < 0.05 ? 1.0 : smoothstep(0.0, min(1.0, 0.35 * soft + 0.1), look) / (1.0 + 0.10 * soft * soft);
    gl_FragColor = vec4(c * alpha, alpha);
    sink(1.0);
  }
`;
/** Grains from the sun's side, to see what they shade */
export const SHADE_FRAGMENT = /* glsl */ `
  varying float vDeep;
  void main() { gl_FragColor = vec4(gl_FragCoord.z + 0.0 * vDeep, 0.0, 0.0, 1.0); }
`;
function shadeLookup() {
  return /* glsl */ `
  float shadeAt(vec3 p, float wide) {
    vec4 q = uShadeFrom * vec4(p, 1.0);
    vec3 s = q.xyz * 0.5 + 0.5;
    if (max(abs(q.x), abs(q.y)) > 0.97) return 1.0;
    float sum = 0.0, turn = 6.283 * hash2(gl_FragCoord.xy);
    vec2 cell = 1.0 / vec2(textureSize(uShade, 0));
    for (int i = 0; i < 12; i++) {
      float a = turn + 2.4 * float(i), r = sqrt((float(i) + 0.5) / 12.0) * (1.9 + wide);
      sum += texture2D(uShade, s.xy + vec2(cos(a), sin(a)) * r * cell).r > s.z - 0.0008 ? 1.0 : 0.0;
    }
    return sum / 12.0;
  }
`;
}

/** The chessboard: black lacquer and green jade, with threads of gold between the squares */
export const BOARD_VERTEX = /* glsl */ `
  varying vec3 vAt;
  varying vec3 vSide;
  ${DEEP_VERTEX}
  void main() {
    vAt = position;
    vSide = normal;
    gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
    sink();
  }
`;
/** First what the polish shows of the sky and the large heaps, set back in depth so that mirrored grains can go over it */
export const SHINE_FRAGMENT = /* glsl */ `
  varying vec3 vAt;
  varying vec3 vSide;
  ${DEEP}${AIR}${NEAR_HEAPS}
  void main() {
    vec3 v = normalize(uEye - vAt);
    vec2 wave = (texture2D(uNoise, vAt.xz * 2.1).rg - 0.5) * 0.010;
    gl_FragColor = vec4(mirror(vAt, reflect(-v, normalize(vec3(wave.x, 1.0, wave.y)))), 1.0);
    sink((uEye.y + ${f(-FLOOR * 0.98)}) / max(1e-4, uEye.y));
  }
`;
export const BOARD_FRAGMENT = /* glsl */ `
  varying vec3 vAt;
  varying vec3 vSide;
  uniform sampler2D uShade;
  uniform mat4 uShadeFrom;
  uniform sampler2D uCounts;
  uniform vec2 uLens;
  ${DEEP}${AIR}${NEAR_HEAPS}
  ${shadeLookup()}
  void main() {
    vec3 v = uEye - vAt;
    float far = length(v);
    v /= far;
    float blur = uLens.y * abs(far - uLens.x) / uLens.x;
    vec2 p = vec2(vAt.x, -vAt.z) / ${f(SQUARE)}; // the first square is from −4 to −3 in both
    vec2 w = (fwidth(p) * 0.8 + blur / ${f(SQUARE)}) + 1e-4;
    // Alternating squares, averaged over what is out of focus
    vec2 tri = abs(fract(p * 0.5 + 0.25) - 0.5) * 2.0 - 0.5; // from −½ to ½, and 0 on a line between two squares
    vec2 s = clamp(tri * 2.0 / (w * 1.4), -1.0, 1.0);
    float dark = 0.5 + 0.5 * s.x * s.y;
    float in_ = smoothstep(${f(BOARD_HALF / SQUARE)} + max(w.x, w.y) * 0.7, ${f(BOARD_HALF / SQUARE)} - max(w.x, w.y) * 0.7, max(abs(p.x), abs(p.y)));
    vec2 q = vAt.xz;
    float lod = log2(1.0 + blur * 900.0);
    float cloud = textureLod(uNoise, q * 7.0 + 0.3 * floor(p), lod).g, vein = textureLod(uNoise, q * vec2(19.0, 11.0) + cloud * 0.5, lod).r, fine = textureLod(uNoise, q * 60.0, lod).g;
    vec3 jade = mix(vec3(0.012, 0.050, 0.036), vec3(0.060, 0.142, 0.098), smoothstep(0.25, 0.85, cloud * 0.65 + vein * 0.40)) * (0.86 + 0.28 * fine);
    jade = mix(jade, vec3(0.15, 0.23, 0.17), 0.28 * smoothstep(0.045, 0.0, abs(vein - 0.52)));
    vec3 lacquer = vec3(0.0030, 0.0038, 0.0042) + vec3(0.0070, 0.0022, 0.0008) * smoothstep(0.45, 0.85, cloud);
    vec3 body = mix(mix(lacquer * 1.3, jade, 1.0 - dark), lacquer * 1.5, 1.0 - in_);
    // Gold: a hair's breadth between the squares, and a double line round them all
    vec2 to = abs(fract(p + 0.5) - 0.5);
    vec2 hair = smoothstep(vec2(0.013) + w, vec2(0.013) - w * 0.3, to) * min(vec2(1.0), 0.026 / (w + 0.013));
    float edge = max(abs(p.x), abs(p.y)), ww = max(w.x, w.y), gold = max(hair.x, hair.y) * in_;
    for (int i = 0; i < 2; i++) gold = max(gold, smoothstep((i == 0 ? 0.020 : 0.011) + ww, (i == 0 ? 0.020 : 0.011) - ww * 0.3, abs(edge - (i == 0 ? 4.0 : 4.52))) * min(1.0, 0.03 / (ww + 0.011)));
    // How many grains each square of the first row holds, in gold on the rim
    vec2 rim = vec2((p.x + 4.0) / 8.0, (p.y + 4.48) / 0.44);
    if (rim.x > 0.0 && rim.x < 1.0 && rim.y > 0.0 && rim.y < 1.0) gold = max(gold, texture2D(uCounts, rim).r * smoothstep(0.15, 0.02, blur / ${f(SQUARE)}));
    vec3 n = vec3(0.0, 1.0, 0.0);
    if (vSide.y < 0.5) { n = vSide; gold = smoothstep(0.0012 + far * uPixel, 0.0008, abs(vAt.y + 0.006)); body = lacquer * 1.6; }
    float sun = vSide.y > 0.5 ? shadeAt(vAt, 2.0) * sunAt(vAt, -1.0) : 1.0;
    vec3 light = SUNLIGHT * max(0.0, dot(n, uSun)) * 2.4 * mix(vec3(0.07, 0.045, 0.03), vec3(1.0), sun) + vec3(0.24, 0.38, 0.38);
    vec3 c = body * light + jade * vec3(0.10, 0.20, 0.13) * (1.0 - dark) * in_;
    vec3 h = normalize(uSun + v);
    vec3 metal = vec3(0.95, 0.62, 0.22) * (0.16 + 0.95 * sun * (0.25 + 0.75 * pow(max(0.0, dot(n, h)), 6.0)));
    c = mix(c, metal, gold * 0.92);
    float shine = vSide.y > 0.5 ? (0.045 + 0.75 * pow(1.0 - max(0.0, v.y), 4.2)) * (1.0 - 0.35 * (1.0 - dark) * in_) : 0.0;
    gl_FragColor = vec4(c * (1.0 - shine * 0.5), 1.0 - shine);
    sink(1.0);
  }
`;

/** Houses, a bowl, a sack: plain solids with their colours on the corners */
export const THING_VERTEX = /* glsl */ `
  attribute vec3 aColour;
  varying vec3 vAt;
  varying vec3 vSide;
  varying vec3 vColour;
  ${DEEP_VERTEX}
  void main() {
    vAt = position;
    vSide = normal;
    vColour = aColour;
    gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
    sink();
  }
`;
export const THING_FRAGMENT = /* glsl */ `
  varying vec3 vAt;
  varying vec3 vSide;
  varying vec3 vColour;
  ${DEEP}${AIR}${NEAR_HEAPS}
  void main() {
    vec3 n = normalize(vSide), v = normalize(uEye - vAt);
    if (dot(n, v) < 0.0) n = -n;
    float glaze = step(0.5, fract(vColour.r * 64.0 + 0.25) * 0.0 + step(0.9, vColour.b / max(0.01, vColour.g)) * step(0.2, vColour.g));
    float lamp = step(1.0, vColour.r);
    vec3 c = vColour * (SUNLIGHT * smoothstep(-0.1, 1.0, dot(n, uSun)) * sunAt(vAt, -1.0) + mix(vec3(0.07, 0.11, 0.11), vec3(0.19, 0.31, 0.31), 0.5 + 0.5 * n.y));
    c += glaze * (skyAt(reflect(-v, n)) * (0.05 + 0.6 * pow(1.0 - max(0.0, dot(n, v)), 4.0)) + SUNLIGHT * 0.8 * pow(max(0.0, dot(n, normalize(uSun + v))), 120.0));
    c = mix(c, vColour, lamp);
    gl_FragColor = vec4(through(c, vAt), 1.0);
    sink(1.0);
  }
`;

/** Trees, each a painted card that turns to face us */
export const TREE_VERTEX = /* glsl */ `
  attribute vec3 aAt;
  attribute vec2 aKind;   // height, and which of the four
  uniform vec3 uEye;
  varying vec2 vUv;
  varying vec3 vAt;
  varying float vLuck;
  ${DEEP_VERTEX}
  void main() {
    vec2 to = normalize(uEye.xz - aAt.xz), side = vec2(-to.y, to.x);
    vAt = aAt + vec3(side.x * position.x * aKind.x, (position.y + 0.5) * aKind.x - 0.02 * aKind.x, side.y * position.x * aKind.x);
    vUv = vec2((position.x + 0.5 + floor(aKind.y)) / 4.0, position.y + 0.5);
    vLuck = fract(aKind.y);
    float near = distance(uEye, aAt);
    gl_Position = near < aKind.x * 2.2 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * viewMatrix * vec4(vAt, 1.0);
    sink();
  }
`;
export const TREE_FRAGMENT = /* glsl */ `
  uniform sampler2D uTrees;
  varying vec2 vUv;
  varying vec3 vAt;
  varying float vLuck;
  ${DEEP}${AIR}${NEAR_HEAPS}
  void main() {
    vec4 t = texture2D(uTrees, vUv);
    float cover = clamp((t.a - 0.35) / max(fwidth(t.a), 0.08) + 0.5, 0.0, 1.0);
    if (cover < 0.05) discard;
    float sun = sunAt(vAt, -1.0), lit = t.r / max(t.a, 0.01);
    vec3 leaf = mix(vec3(0.010, 0.032, 0.030), vec3(0.075, 0.115, 0.062), vLuck * 0.35 + 0.1);
    vec3 c = leaf * (0.35 + 1.1 * lit) * (SUNLIGHT * lit * 1.5 * sun + vec3(0.24, 0.38, 0.36));
    gl_FragColor = vec4(through(c, vAt), cover);
    sink(1.0);
  }
`;

/** Cranes on their way over the plain */
export const BIRD_VERTEX = /* glsl */ `
  attribute vec3 aBird;
  uniform float uTime;
  uniform vec3 uFlock;
  uniform float uSpan;
  varying vec3 vAt;
  varying float vWing;
  ${DEEP_VERTEX}
  void main() {
    float beat = sin(uTime * 3.1 + aBird.z * 6.0) * 0.5 + 0.12, x = abs(position.x);
    vec3 p = vec3(position.z * 0.62, x * beat * (0.55 + 0.45 * x), position.x);
    vAt = uFlock + vec3(aBird.x, aBird.y + 0.4 * sin(uTime * 0.7 + aBird.z * 9.0), aBird.z * 0.35 * aBird.x) * uSpan * 1.7 + p * uSpan * 0.5;
    vWing = x;
    gl_Position = projectionMatrix * viewMatrix * vec4(vAt, 1.0);
    sink();
  }
`;
export const BIRD_FRAGMENT = /* glsl */ `
  varying vec3 vAt;
  varying float vWing;
  ${DEEP}${AIR}
  void main() {
    gl_FragColor = vec4(through(mix(vec3(0.95, 0.90, 0.78), vec3(0.03, 0.05, 0.06), smoothstep(0.70, 0.78, vWing)), vAt), 1.0);
    sink(1.0);
  }
`;

/** A tile of grains lying every way, seen from straight above: how they face, how high they lie, how pale */
export const TILE_VERTEX = /* glsl */ `
  attribute vec3 aAt;
  attribute vec3 aLie;
  ${GRAIN_BODY}
  void main() {
    mat3 turn = lie(aLie);
    vFacing = normalize(turn * normalize(position / SIZE));
    vAt = aAt + turn * (grainSkin(position) * SIZE);
    vLuck = fract(aLie.z * 7.31);
    vIn = position;
    vSoft = vSunny = vBrown = vOpen = 0.0;
    gl_Position = vec4(vAt.x / 0.064, vAt.z / 0.064, 0.5 - vAt.y * 60.0, 1.0);
  }
`;
export const TILE_FRAGMENT = /* glsl */ `
  varying vec3 vFacing;
  varying vec3 vAt;
  varying vec3 vIn;
  varying float vLuck;
  void main() {
    vec3 n = normalize(vFacing);
    gl_FragColor = vec4(n.xz * 0.5 + 0.5, clamp(vAt.y / 0.0068, 0.0, 1.0), mix(0.25, 1.0, vLuck) * (0.7 + 0.3 * smoothstep(1.0, 0.3, abs(vIn.x))));
  }
`;
