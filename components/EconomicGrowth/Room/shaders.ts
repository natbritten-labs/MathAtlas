import { CORE, WAVES } from '@/lib/economic-growth/rings';
import { ERAS, ROWS, UNIT, WIDE } from './wood';

/** How thick the bark is, as a share of the wood inside it. It stands for nothing in the figures. */
export const BARK = 0.052;
/** The far wall of the hall */
const WALL = -3.4;
const TREES = 6;

const f = (x: number) => x.toFixed(6);

/** The way to the sun: low, off to the left and a little in front, so that it grazes the wood. And two ways across its light. */
const SUNWARD = [-0.8610, 0.3000, 0.4105];
const flat = Math.hypot(SUNWARD[0], SUNWARD[2]);
const ACROSS = [-SUNWARD[2] / flat, 0, SUNWARD[0] / flat];
const ABOVE = [-ACROSS[2] * SUNWARD[1], ACROSS[2] * SUNWARD[0] - ACROSS[0] * SUNWARD[2], ACROSS[0] * SUNWARD[1]];
const vec = (v: number[]) => `vec3(${v.map(f).join()})`;

/** One great shaft of late sun */
const LIGHT = /* glsl */ `
  uniform vec3 uWindow;     // a place in the middle of the shaft
  uniform vec4 uBeam;       // half its width, how far it goes down and up, and how soft its edges are
  uniform float uSun;
  uniform float uDust;      // how thick the dust hangs
  uniform float uDrift;     // the dust moves
  uniform sampler2D uGrain;
  const vec3 L = ${vec(SUNWARD)}, U = ${vec(ACROSS)}, V = ${vec(ABOVE)};
  const vec3 SUN = vec3(1.0, 0.77, 0.47);

  /** How much sun reaches a place */
  float sunAt(vec3 p, float soft) {
    float a = dot(p - uWindow, U), b = dot(p - uWindow, V);
    soft = max(soft, uBeam.w);
    float n = textureLod(uGrain, vec2(a, b) * 0.05 / uBeam.x + 0.2, 4.0).b;
    return uSun * (0.86 + 0.28 * n) * smoothstep(-uBeam.x - soft, -uBeam.x + soft, a) * (1.0 - smoothstep(uBeam.x - soft, uBeam.x + soft, a))
      * smoothstep(uBeam.y - soft, uBeam.y + soft, b) * (1.0 - smoothstep(uBeam.z - soft, uBeam.z + soft, b));
  }
  /** Sunlit dust between the eye and what it sees, in long threads that run with the light */
  vec3 dust(vec3 o, vec3 d, float far) {
    float da = dot(d, U), db = dot(d, V), a = dot(o - uWindow, U), b = dot(o - uWindow, V);
    da = abs(da) < 1e-4 ? 1e-4 : da;
    db = abs(db) < 1e-4 ? 1e-4 : db;
    vec2 t = vec2(-uBeam.x - a, uBeam.x - a) / da, u = vec2(uBeam.y - b, uBeam.z - b) / db;
    float s = max(max(0.0, min(u.x, u.y)), min(t.x, t.y)), e = min(min(far, max(u.x, u.y)), max(t.x, t.y));
    if (e <= s) return vec3(0.0);
    float sum = 0.0, wide = 1.0 / uBeam.x;
    for (int i = 0; i < 6; i++) {
      float at = mix(s, e, (float(i) + 0.5) / 6.0);
      vec2 q = vec2(a + da * at, b + db * at) * wide;
      float thread = textureLod(uGrain, q * vec2(0.085, 0.13) + vec2(0.1, 0.004) * uDrift + 0.13 * float(i), 1.5).b;
      // Thinning out towards every side of the shaft
      float up = (b + db * at - uBeam.y) / (uBeam.z - uBeam.y), body = max(0.0, 1.0 - q.x * q.x) * smoothstep(0.0, 0.45, up) * smoothstep(1.0, 0.72, up);
      sum += (0.20 + 2.4 * smoothstep(0.36, 0.74, thread)) * body;
    }
    return vec3(1.0, 0.63, 0.31) * uSun * uDust * sum / 6.0 * (e - s);
  }
`;

const SHAPE = /* glsl */ `
  const float UNIT = ${f(UNIT)};
  /** The waver of the rings, as in lib/economic-growth/rings.ts. r is in units of length. */
  float waver(float r, float angle, float seed) {
    float s = log(max(r * UNIT, ${f(CORE)}) / ${f(CORE)});
    return ${WAVES.map(([n, size, from, drift]) => `${f(size)} * cos(${f(n)} * angle + ${f(from)} + ${f(n * 1.7 + 1)} * seed + ${f(drift)} * s)`).join('\n      + ')};
  }
  /** Furrows in the outline of the bark */
  float furrows(float a, float seed) {
    a += 0.05 * sin(3.0 * a + seed) + 0.02 * sin(11.0 * a + 2.0 * seed);
    float x = 0.60 + 0.20 * pow(abs(cos(21.5 * a + seed)), 0.6) + 0.12 * abs(cos(52.0 * a - seed)) + 0.07 * cos(5.0 * a + 3.0 * seed);
    return x - 0.09 * pow(abs(sin(83.5 * a)), 3.0);
  }
`;

/** The rings of every tree, added up from the heart outwards, and the colours of the years */
const WOOD = /* glsl */ `
  uniform highp sampler2D uTable;
  /** All there is of each kind of wood between the heart and r, in a tree that ends at reach */
  vec4 within(float r, int layer, float reach) {
    float x = sqrt(clamp(r / reach, 0.0, 1.0)) * ${f(WIDE * ROWS - 1)};
    int i = int(min(floor(x), ${f(WIDE * ROWS - 2)})), base = layer * ${WIDE * ROWS};
    vec4 a = texelFetch(uTable, ivec2((base + i) % ${WIDE}, (base + i) / ${WIDE}), 0);
    vec4 b = texelFetch(uTable, ivec2((base + i + 1) % ${WIDE}, (base + i + 1) / ${WIDE}), 0);
    return mix(a, b, x - float(i));
  }
  vec3 eraOf(float tone) {
    tone *= ${f(ERAS.length - 1)};
    vec3 c = vec3(${ERAS[0][1].map(f).join()});
    ${ERAS.slice(1).map(([, c], i) => `c = mix(c, vec3(${c.map(f).join()}), clamp(tone - ${f(i)}, 0.0, 1.0));`).join('\n    ')}
    return c;
  }
`;

export const FACE_VERTEX = /* glsl */ `
  uniform vec3 uAt;
  uniform float uSize;
  varying vec2 vP;
  varying vec3 vWorld;
  void main() {
    vP = position.xy * uSize;
    vWorld = uAt + vec3(vP, 0.0);
    gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
  }
`;

export const FACE_FRAGMENT = /* glsl */ `
  precision highp float;
  uniform float uLayer, uSeed;
  uniform float uReach;     // the wood's edge at the end
  uniform float uHeart;     // and where the figures begin
  uniform float uFront;     // the edge now
  uniform vec2 uWait;       // resin that is still gathering: from this distance on, this much of it
  uniform vec4 uMark;       // a ring that glows: from, to, how brightly, and 1 for resin
  uniform float uAfter;     // what is left to see of the wood outside the edge
  uniform float uLit;
  uniform float uBright;    // the eye opens wider for the small dark heart
  uniform float uShine;     // where the shimmer lies
  varying vec2 vP;
  varying vec3 vWorld;
  ${LIGHT}
  ${SHAPE}
  ${WOOD}

  /** Grain laid along the rays, tiles about \`tile\` wide: more of them round the tree further out */
  vec4 rays(float turn, float r, float tile, float e) {
    float l = max(log2(6.2832 * r / tile), 4.0), k = floor(l), t = smoothstep(0.15, 0.85, l - k);
    float n = exp2(k), lod = max(0.0, log2(e * 512.0 / min(tile, 6.2832 * r / n)));
    vec2 at = vec2(turn * n, r / tile * 0.6);
    return mix(textureLod(uGrain, at, lod), textureLod(uGrain, at * vec2(2.0, 1.0) + vec2(0.0, 0.37), lod), t);
  }

  void main() {
    vec2 p = vP;
    float rho = max(length(p), 1e-6), angle = atan(p.y, p.x), turn = angle / 6.2831853 + 0.5;
    // The size of a pixel: across the rings, where they must stay sharp aslant, and for the grain
    vec2 dx = dFdx(vP), dy = dFdy(vP), along = p / rho;
    float e = 0.62 * length(vec2(dot(along, dx), dot(along, dy))) + 1e-6, g = 0.62 * sqrt(length(dx) * length(dy));
    float r = rho;
    for (int i = 0; i < 4; i++) r = rho / (1.0 + waver(r, angle, uSeed));
    float edge = furrows(angle, uSeed);
    float rim = uFront * (1.0 + ${f(BARK)} * edge);
    float inside = clamp((uFront - r) / e + 0.5, 0.0, 1.0);
    float solid = clamp((rim - r) / max(fwidth(rim - r), e) + 0.5, 0.0, 1.0);
    float all = max(solid, uAfter * clamp((uReach - r) / e + 0.5, 0.0, 1.0));
    if (all < 0.004) discard;

    vec3 eye = normalize(cameraPosition - vWorld);
    vec2 out_ = p / rho;
    // The light rakes across, and is weaker on the far side
    float sun = sunAt(vWorld, 0.05) * uLit * (1.16 - 0.46 * smoothstep(-0.8, 1.1, -dot(p, normalize(L.xy)) / uFront));
    vec4 mid = rays(turn, r, 0.23, g);
    float seen = smoothstep(0.0, 0.4, uLit);
    vec3 c;
    if (r < uReach * 1.001 && (inside > 0.0 || solid < 0.5)) {
      // Rings: the mean of what one pixel covers, and how it changes from its inner to its outer side
      vec4 a = within(r - e, int(uLayer), uReach), m = within(r, int(uLayer), uReach), b = within(r + e, int(uLayer), uReach);
      vec4 w = (b - a) / max(min(r + e, uReach) - max(r - e, 0.0), 1e-7);
      float slope = ((b.r - m.r) - (m.r - a.r)) / e;
      float resin = r > uWait.x ? w.g * uWait.y : w.g;
      resin = pow(clamp(resin, 0.0, 1.0), 0.62);
      vec4 fine = rays(turn, r, 0.034, g), wide = rays(turn, r, 1.3, g);
      vec4 slow = textureLod(uGrain, p * 0.31 + uSeed * 0.37, max(0.0, log2(g * 160.0)));
      vec4 near = textureLod(uGrain, p * 10.0 + uSeed, max(0.0, log2(g * 10.0 * 512.0)));
      vec4 far = textureLod(uGrain, p * 1.3 + 0.4, max(0.0, log2(g * 1.3 * 512.0)));

      // The colour is that of the years. Chance only makes it a little lighter or darker.
      vec3 base = eraOf(w.a) * (0.80 + 0.40 * slow.b) * (0.86 + 0.28 * wide.b);
      float old = 1.0 - smoothstep(0.10, 0.34, w.a);
      float late = clamp(w.r * 1.25, 0.0, 1.0);
      c = base * mix(vec3(1.30, 1.28, 1.22), mix(vec3(0.30, 0.20, 0.14), vec3(0.42, 0.36, 0.34), old), late);
      // Rays, pores and flecks
      vec4 hair = rays(turn, r, 0.013, g);
      c *= 1.0 + 0.55 * (fine.r - 0.16) + 0.45 * (mid.r - 0.16) + 0.30 * (wide.r - 0.16) + 0.75 * (hair.r - 0.16);
      c *= 0.90 + 0.22 * (far.a - 0.25) + 0.20 * (near.a - 0.25);
      c *= 1.0 - 0.85 * near.g * (0.55 + 0.45 * w.b);
      vec4 tiny = textureLod(uGrain, p * 31.0, max(0.0, log2(g * 31.0 * 512.0)));
      c *= (1.0 - 0.55 * tiny.g) * (0.84 + 0.55 * tiny.a) * (0.80 + 0.40 * near.b);
      c *= 1.0 - 0.45 * far.g * w.b;
      // Relief: the hard late wood stands a little proud after polishing
      float rake = dot(out_, normalize(L.xy));
      float relief = clamp(slope * -0.0021 * rake * smoothstep(0.02, 0.0, e) + 0.35 * rake * w.b * late, -0.42, 0.55);

      // The shimmer: fibres that lean this way and that send the light to the eye by turns, so that
      // bands of silk cross the rays and slide as the eye, the sun or a hand moves
      vec3 h = normalize(L + eye);
      vec2 curl = rays(turn, r * 2.6, 2.1, g).ba;
      float lean = 0.8 * slow.b + 0.5 * curl.x + 0.30 * mid.b;
      float fan = pow(abs(cos(angle + 0.9 * (slow.b - 0.5) + 0.5 * (mid.b - 0.5) - atan(h.y, h.x) - uShine)), 5.0);
      float band = pow(0.5 + 0.5 * cos(11.0 * lean + 7.0 * uShine + 5.0 * eye.x), 2.0);
      float silk = (fan * (0.50 + 0.8 * band) + 0.12 * band) * (0.22 + 1.3 * mid.r + 1.5 * fine.r + 1.2 * hair.r) * (1.0 - 0.55 * late);
      vec3 light = SUN * sun * uBright * (1.0 + relief) + (vec3(0.050, 0.046, 0.056) * (0.8 + 0.3 * out_.y) + vec3(0.085, 0.046, 0.017) * (1.0 - out_.y)) * seen;
      vec3 shine = SUN * sun * silk * (base * mix(vec3(0.85, 0.66, 0.42), vec3(0.48, 0.47, 0.32), smoothstep(0.55, 1.0, w.a)) + old * vec3(0.0200, 0.0075, 0.0055)) * (0.40 + 0.60 * uBright);
      c = c * light + shine;
      // Wax
      c += SUN * sun * (0.010 + 0.006 * old) * pow(max(0.0, 1.0 - length(h.xy - 0.5 * vec2(slow.b, wide.b))), 2.0);

      // Resin: almost black, uneven, and here and there a bead, round and wet, that holds the sun
      float fill = smoothstep(0.20, 0.62, 0.45 * near.b + 0.35 * mid.b + 0.30 * fine.r + 0.25 * tiny.b);
      vec3 pitch = mix(vec3(0.0030, 0.0007, 0.0007), vec3(0.0150, 0.0020, 0.0014), near.b * tiny.b * 1.8) * (0.5 + 0.9 * sun);
      c = mix(c, pitch, resin * mix(0.70, 0.96, fill));
      if (g < 0.0011) {
        const float CELL = 0.0058;
        vec2 cell = floor(p / CELL);
        vec3 luck = fract(sin(vec3(dot(cell, vec2(127.1, 311.7)), dot(cell, vec2(269.5, 183.3)), dot(cell, vec2(419.2, 371.9)))) * 43758.5453);
        float size = CELL * mix(0.075, 0.17, luck.z);
        vec2 middle = (cell + 0.3 + 0.4 * luck.xy) * CELL, off = (p - middle) / size;
        // A bead is there only if its middle lies in resin
        float there = r + dot(along, middle - p);
        float seated = (within(there + 1e-4, int(uLayer), uReach).g - within(there - 1e-4, int(uLayer), uReach).g) / 2e-4;
        float ball = clamp((1.0 - length(off)) * size / g + 0.5, 0.0, 1.0) * step(0.9, seated) * step(there, uFront) * step(fract(luck.x * 7.7 + luck.y * 3.1), 0.42) * (there > uWait.x ? uWait.y : 1.0);
        vec2 way = normalize(L.xy);
        float up = sqrt(max(0.0, 1.0 - dot(off, off))), far_ = 0.5 - 0.5 * dot(off, way);
        vec3 bead = vec3(0.026, 0.0016, 0.0024) + sun * (vec3(0.62, 0.030, 0.014) * pow(far_, 3.0) * (0.35 + 0.65 * up) + vec3(0.95, 0.24, 0.05) * pow(far_, 9.0));
        bead += vec3(1.0, 0.86, 0.68) * sun * (1.7 * smoothstep(0.30, 0.10, length(off - 0.42 * way)) + 0.10 * pow(1.0 - up, 3.0));
        // It darkens the wood on its far side
        float shadow = smoothstep(1.7, 0.7, length(off + 0.35 * way)) * step(0.5, step(0.9, seated) * step(fract(luck.x * 7.7 + luck.y * 3.1), 0.42)) * step(there, uFront);
        float close_ = smoothstep(0.0011, 0.0006, g);
        c = mix(c * (1.0 - 0.55 * shadow * close_), bead, ball * close_);
      }

      // The star of cracks at the heart, and the long ones that run in from the edge as wood dries
      float dark = 0.0, lip = 0.0;
      float bend = 0.10 * (textureLod(uGrain, vec2(0.21, r * 6.0 + uSeed), 0.0).b - 0.5);
      float jag = 0.16 * (textureLod(uGrain, vec2(0.63, r / uHeart * 0.55 + uSeed), 0.0).b - 0.5) + 0.05 * (textureLod(uGrain, vec2(0.11, r / uHeart * 2.6), 0.0).b - 0.5);
      for (int i = 0; i < 7; i++) {
        float k = float(i), at = uSeed * 2.3 + k * 0.8976 + 0.5 * sin(k * 7.1 + uSeed), d = angle + jag * (1.0 + 0.5 * sin(k * 5.0)) - at;
        d = (d - 6.2831853 * floor(d / 6.2831853 + 0.5)) * rho;
        float h = uHeart * (0.0028 + 0.0040 * fract(k * 0.618)) * (1.0 - smoothstep(0.02, 0.22 + 0.55 * fract(k * 0.377 + 0.2), r / uHeart));
        dark = max(dark, clamp((h - abs(d)) / e + 0.5, 0.0, 1.0) * smoothstep(0.0, e, h));
      }
      float s = r / uFront;
      for (int i = 0; i < 7; i++) {
        float id = float(i) + uSeed * 3.0, from = 0.42 + 0.50 * fract(id * 0.618 + 0.1);
        float d = angle - (float(i) * 0.8976 + 0.7 * fract(id * 0.377)) + bend * 0.45 + 0.020 * (textureLod(uGrain, vec2(id * 0.173, s * 1.7), 0.0).b - 0.5) / s;
        d = (d - 6.2831853 * floor(d / 6.2831853 + 0.5)) * rho;
        float h = uFront * (0.0035 + 0.0085 * fract(id * 0.7549)) * pow(smoothstep(from, 1.05, s), 1.5);
        float gap = clamp((h - abs(d)) / e + 0.5, 0.0, 1.0) * clamp(h / e * 2.0, 0.0, 1.0);
        dark = max(dark, gap);
        lip += smoothstep(3.0 * h + 2.0 * e, h, abs(d)) * step(h, d * sign(dot(L.xy, vec2(p.y, -p.x)))) * clamp(h / e, 0.0, 1.0);
      }
      c *= 1.0 + 0.45 * min(lip, 1.0) * (1.0 - dark);
      c = mix(c, vec3(0.006, 0.0035, 0.003), 0.96 * dark);
      // Dimmer towards the bark, as at the foot of a wall
      c *= 0.72 + 0.28 * smoothstep(0.0, 0.05, 1.0 - s);

      // The ring in question, alight all the way round
      float thick = max(uMark.y - uMark.x, 2.2 * e), middle = 0.5 * (uMark.x + uMark.y);
      float on = uMark.z * clamp((0.5 * thick - abs(r - middle)) / e + 0.5, 0.0, 1.0);
      float halo = uMark.z * exp(-abs(r - middle) / (thick + 5.0 * e));
      vec3 glow = mix(vec3(1.7, 1.18, 0.52), vec3(1.5, 0.20, 0.10), uMark.w);
      float brink = exp(-abs(abs(r - middle) - 0.5 * thick) / (1.6 * e));
      c = mix(c, c * 1.25 + glow * mix(0.95, 0.12, smoothstep(3.0, 7.0, thick / e)), on) + glow * (0.10 * halo + 0.50 * uMark.z * brink);
    } else c = vec3(0.0);

    // Bark: a pale skin where the wood grows, then dark furrowed plates, and moss on the weather side
    float x = (r - uFront) / (uFront * ${f(BARK)});
    vec4 plate = textureLod(uGrain, vec2(turn * 24.0, x * 0.10 + uSeed), max(0.0, log2(e / uFront * 2000.0)));
    vec4 crumb = textureLod(uGrain, vec2(turn * 90.0, x * 0.5), max(0.0, log2(e / uFront * 7000.0)));
    float cleft = smoothstep(0.42, 0.62, plate.b + 0.12 * x);
    vec3 bark = mix(vec3(0.150, 0.062, 0.030), vec3(0.070, 0.050, 0.038), smoothstep(0.15, 0.55, x + 0.4 * (crumb.b - 0.5)));
    bark *= (0.45 + 1.1 * crumb.b) * mix(0.35, 1.25, cleft);
    float moss = smoothstep(0.50, 0.66, plate.b * 0.5 + textureLod(uGrain, vec2(turn * 5.0, uSeed), 0.0).b * 0.7) * smoothstep(edge - 0.50, edge - 0.12, x) * smoothstep(-0.7, 0.6, out_.y - 0.4 * out_.x);
    bark = mix(bark, vec3(0.075, 0.100, 0.028) * (0.35 + 1.4 * crumb.b), 0.85 * moss);
    bark = mix(vec3(0.50, 0.31, 0.14), bark, smoothstep(0.02, 0.10, x));
    float side = 0.75 + 0.5 * dot(out_, normalize(L.xy)) * smoothstep(0.3, 1.0, x / edge);
    bark *= SUN * sun * 1.7 * side * (0.8 + 0.5 * crumb.a) + vec3(0.055, 0.050, 0.060) * seen;
    vec3 left = c * vec3(0.62, 0.60, 0.66);
    c = mix(mix(left, bark, solid), c, inside);

    c += dust(cameraPosition, -eye, length(cameraPosition - vWorld));
    gl_FragColor = vec4(c, all);
  }
`;

/** The side of the slab: bark, seen only aslant */
export const SIDE_VERTEX = /* glsl */ `
  uniform vec3 uAt;
  uniform float uFront, uSeed;
  varying vec3 vWorld;
  varying vec3 vOut;
  varying vec2 vSeat;
  ${SHAPE}
  void main() {
    float angle = position.x, deep = position.y; // 0 at the face, 1 at the back
    float r = uFront * (1.0 + ${f(BARK)} * furrows(angle, uSeed) * (1.0 - 0.10 * deep));
    float rho = r * (1.0 + waver(r, angle, uSeed));
    vOut = vec3(cos(angle), sin(angle), 0.0);
    vSeat = vec2(angle / 6.2831853 + 0.5, deep);
    vWorld = uAt + vOut * rho - vec3(0.0, 0.0, deep * 0.17 * uFront);
    gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
  }
`;

export const SIDE_FRAGMENT = /* glsl */ `
  precision highp float;
  uniform float uSeed, uLit;
  varying vec3 vWorld;
  varying vec3 vOut;
  varying vec2 vSeat;
  ${LIGHT}
  void main() {
    vec4 a = texture2D(uGrain, vec2(vSeat.x * 24.0, vSeat.y * 0.12 + uSeed)), b = texture2D(uGrain, vec2(vSeat.x * 90.0, vSeat.y * 0.6));
    vec3 c = vec3(0.075, 0.052, 0.038) * (0.4 + 1.2 * b.b) * mix(0.25, 1.3, smoothstep(0.40, 0.62, a.b));
    c = mix(c, vec3(0.075, 0.098, 0.028) * (0.4 + 1.2 * b.b), 0.8 * smoothstep(0.48, 0.62, a.b * 0.5 + b.g * 0.1 + texture2D(uGrain, vec2(vSeat.x * 5.0, uSeed)).b * 0.5) * smoothstep(-0.4, 0.7, vOut.y));
    c *= SUN * sunAt(vWorld, 0.06) * uLit * 2.6 * max(0.0, dot(vOut, L)) * (1.0 - 0.7 * vSeat.y) + vec3(0.045, 0.040, 0.046) * (0.7 + 0.4 * vOut.y) * smoothstep(0.0, 0.4, uLit);
    vec3 way = vWorld - cameraPosition;
    c += dust(cameraPosition, normalize(way), length(way));
    gl_FragColor = vec4(c, 1.0);
  }
`;

export const HALL_VERTEX = /* glsl */ `
  uniform mat4 uUnproject;
  varying vec3 vRay;
  void main() {
    vec4 far = uUnproject * vec4(position.xy, 1.0, 1.0);
    vRay = far.xyz / far.w - cameraPosition;
    gl_Position = vec4(position.xy, 1.0, 1.0);
  }
`;

export const HALL_FRAGMENT = /* glsl */ `
  precision highp float;
  uniform vec4 uTrees[${TREES}];  // place of the middle, how far the wood goes, and how much light falls on it
  uniform float uReaches[${TREES}];
  uniform float uFoot;            // how large the first tree's stand is, while it grows
  varying vec3 vRay;
  ${LIGHT}
  ${WOOD}
  /** What the floor sees of the trees */
  vec3 facing(vec2 at, float soft, out float cover) {
    cover = 0.0;
    vec3 c = vec3(0.0);
    for (int i = 0; i < ${TREES}; i++) {
      vec4 t = uTrees[i];
      if (t.z <= 0.0) continue;
      float r = length(at - t.xy), end = t.z * ${f(1 + 0.8 * BARK)};
      if (r > end + soft) continue;
      cover = 1.0 - smoothstep(end - soft, end + soft, r);
      float w = 0.012 * t.z + 0.35 * soft, lo = max(0.0, r - w), hi = min(r + w, uReaches[i]);
      vec4 k = (within(hi, i, uReaches[i]) - within(lo, i, uReaches[i])) / max(hi - lo, 1e-5);
      c = mix(eraOf(k.a) * mix(1.25, 0.4, k.r), vec3(0.03, 0.02, 0.014), smoothstep(t.z - 0.4 * soft, t.z + 0.4 * soft, r));
      c *= SUN * sunAt(vec3(at, 0.0), 0.08) * t.w * 1.5 + vec3(0.10, 0.075, 0.055);
    }
    return c;
  }
  /** The shadow of the trees, for light that passes their plane on its way */
  float shade(vec3 p) {
    if (p.z > -0.02) return 1.0;
    float t = -p.z / L.z, s = 1.0;
    vec2 at = p.xy + L.xy * t;
    for (int i = 0; i < ${TREES}; i++) { if (uTrees[i].z <= 0.0) continue; float soft = 0.05 * uTrees[i].z + 0.055 * t; s *= smoothstep(uTrees[i].z - soft, uTrees[i].z + soft, length(at - uTrees[i].xy)); }
    return s;
  }
  /** Smooth plaster between tall half columns that go up into the dark */
  vec3 wall(vec3 p, float e) {
    float x = p.x / 2.7 + 0.31, k = (fract(x) - 0.5) * 2.7, s = clamp(k / 0.44, -1.0, 1.0);
    float on = 1.0 - smoothstep(0.34 - e, 0.44 + e, abs(k));
    vec3 n = mix(vec3(0.0, 0.0, 1.0), normalize(vec3(0.75 * s, 0.0, sqrt(max(0.0, 1.0 - s * s)) + 0.35)), on);
    float base = smoothstep(0.30 + e, 0.30 - e, p.y) * step(abs(k), 0.58);
    float cloud = textureLod(uGrain, p.xy * 0.11, max(0.0, log2(e * 56.0))).b, trowel = textureLod(uGrain, p.xy * vec2(0.5, 0.9), max(0.0, log2(e * 460.0))).b;
    vec3 stone = vec3(0.120, 0.098, 0.080) * (0.60 + 0.5 * cloud + 0.25 * trowel) * (1.0 + 0.25 * base);
    // Dark where a column meets the plaster
    stone *= mix(1.0, 0.45, (1.0 - on) * exp(-max(0.0, abs(k) - 0.44) * 7.0));
    float high = exp(-max(0.0, p.y) * 0.62);
    vec3 light = SUN * sunAt(p, 0.20) * shade(p) * 0.50 * max(0.0, dot(n, L)) + vec3(0.034, 0.026, 0.023) * (0.35 + 0.65 * high) * (0.7 + 0.5 * n.z);
    // Honey light thrown back by the floor before the lit trees
    for (int i = 0; i < ${TREES}; i++) {
      vec2 q = (p.xy - vec2(uTrees[i].x, 0.25 * uTrees[i].y)) / (1.15 + 1.1 * uTrees[i].z);
      light += vec3(0.34, 0.170, 0.055) * uSun * uTrees[i].w * min(1.0, uTrees[i].z) * exp(-dot(q, q) * 1.6) * max(0.0, 0.75 * n.z + 0.25 - 0.35 * n.x);
    }
    return stone * light;
  }
  void main() {
    vec3 o = cameraPosition, d = normalize(vRay);
    float tw = d.z < -1e-4 ? (${f(WALL)} - o.z) / d.z : 1e4, tf = d.y < -1e-5 ? -o.y / d.y : 1e4;
    vec3 c = vec3(0.0);
    float far = min(min(tw, tf), 60.0);
    if (tw < tf) c = wall(o + d * tw, tw * 0.0009);
    else if (tf < 60.0) {
      vec3 p = o + d * tf;
      float e = tf * 0.0009 / max(-d.y, 0.03);
      float n = textureLod(uGrain, p.xz * 0.17, max(0.0, log2(e * 40.0) + 1.0)).b, m = textureLod(uGrain, p.xz * 1.1, max(0.0, log2(e * 300.0) + 1.0)).b;
      // Dark polished stone, with a pale vein here and there
      float vein = smoothstep(0.022, 0.0, abs(n - 0.5)) * smoothstep(0.35, 0.7, m);
      vec3 stone = vec3(0.034, 0.026, 0.021) * (0.55 + 0.6 * n + 0.4 * m) + vec3(0.030, 0.024, 0.018) * vein;
      // The dark under each tree, and the honey light before it
      float under = 1.0;
      vec3 bounce = vec3(0.0);
      for (int i = 0; i < ${TREES}; i++) {
        float size = max(uTrees[i].z, 0.02);
        vec2 q = vec2(max(0.0, abs(p.x - uTrees[i].x) - 0.30 * size), p.z + 0.08 * size) / size;
        under *= 1.0 - 0.80 * exp(-dot(q, q) * 14.0);
        vec2 b = vec2(p.x - uTrees[i].x, max(0.0, p.z)) / (0.9 * size + 0.1);
        bounce += vec3(0.42, 0.205, 0.062) * uTrees[i].w * exp(-dot(b, b) * 1.3) * step(0.0, p.z + 0.1 * size);
      }
      c = stone * under * (SUN * sunAt(p, 0.14) * shade(p) * 1.7 + uSun * bounce + vec3(0.040, 0.034, 0.036));
      vec3 up = vec3(d.x, -d.y, d.z);
      up = normalize(up + vec3(0.007 * (m - 0.5), 0.0, 0.005 * (n - 0.5)));
      float gloss = (0.16 + 0.50 * pow(1.0 - clamp(-d.y, 0.0, 1.0), 4.0)) * (0.74 + 0.42 * n);
      vec3 seen = vec3(0.0);
      float cover = 0.0;
      if (p.z > 0.0 && up.z < -1e-4) {
        vec3 hit = p + up * (-p.z / up.z);
        seen = facing(hit.xy, 0.012 * min(1.0, uFoot * 2.0) + 0.07 * hit.y, cover) * exp(-0.42 * hit.y / min(1.0, uFoot));
      }
      vec3 back = vec3(0.0);
      if (up.z < -1e-4) back = wall(p + up * ((${f(WALL)} - p.z) / up.z), 0.05);
      c += gloss * mix(back, seen, cover);
      c *= exp(-0.02 * tf);
    }
    gl_FragColor = vec4(c + dust(o, d, far), 1.0);
  }
`;

/**
 * A slim bronze cradle: a band that follows the bark below the tree, two legs
 * and two feet. It is shaped from the same outline as the bark, at any size.
 */
export const CRADLE_VERTEX = /* glsl */ `
  attribute float aPart;    // 0 the band, 1 a leg, 2 a foot
  attribute float aSide;
  uniform vec3 uAt;
  uniform float uStand, uSeed;
  varying vec3 vWorld;
  ${SHAPE}
  vec2 under(float angle, float more) {
    float r = uStand * ${f(1 + 0.95 * BARK)};
    return uAt.xy + vec2(cos(angle), sin(angle)) * (r * (1.0 + waver(r, angle, uSeed)) + more * uStand);
  }
  void main() {
    // position.x runs along a part, and yz go round it
    float t = position.x;
    vec2 at;
    float deep = -0.085;
    if (aPart < 0.5) {
      float taper = 1.0 - 0.55 * pow(abs(t), 6.0);
      at = under(-1.5708 + 0.80 * t, 0.012 + 0.012 * position.y * taper);
      deep += position.z * 0.100 * taper;
    } else if (aPart < 1.5) {
      vec2 top = under(-1.5708 + 0.50 * aSide, 0.018), low = vec2(uAt.x + aSide * 0.60 * uStand, 0.0);
      vec2 way = normalize(low - top);
      at = mix(top, low, t) + vec2(-way.y, way.x) * position.y * mix(0.016, 0.010, t) * uStand;
      deep += position.z * 0.030;
    } else {
      at = vec2(uAt.x + aSide * 0.60 * uStand + position.y * 0.014 * uStand, 0.010 * uStand * (0.5 + 0.5 * position.z));
      deep += t * 0.150;
    }
    vWorld = vec3(at, deep * uStand);
    gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
  }
`;
export const CRADLE_FRAGMENT = /* glsl */ `
  precision highp float;
  uniform float uLit, uStand;
  varying vec3 vWorld;
  ${LIGHT}
  void main() {
    vec3 n = normalize(cross(dFdx(vWorld), dFdy(vWorld))), way = vWorld - cameraPosition, eye = -normalize(way);
    float m = texture2D(uGrain, vWorld.xy * vec2(0.9, 2.0) / uStand).b, sun = sunAt(vWorld, 0.08) * uLit;
    vec3 c = vec3(0.060, 0.034, 0.016) * (0.6 + 0.8 * m) * (SUN * sun * 1.6 * max(0.0, dot(n, L)) + vec3(0.13, 0.095, 0.070));
    c += smoothstep(0.0, 0.4, uLit) * vec3(0.95, 0.60, 0.28) * (0.7 * sun * pow(max(0.0, dot(n, normalize(L + eye))), 26.0) + 0.045 * pow(1.0 - abs(dot(n, eye)), 3.0));
    gl_FragColor = vec4(c + dust(cameraPosition, -eye, length(way)), 1.0);
  }
`;

/** A name in gilded letters that stand on the floor, and their likeness in it */
export const NAME_VERTEX = /* glsl */ `
  uniform vec3 uFeet;       // where the letters stand
  uniform vec2 uWide;       // how large they are
  varying vec2 vUv;
  varying float vLow;
  void main() {
    vUv = uv;
    vLow = position.z;
    vec3 at = uFeet + vec3(position.x * uWide.x, (vLow > 0.5 ? -1.0 : 1.0) * (position.y + 0.5) * uWide.y, 0.0);
    gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.0);
  }
`;
export const NAME_FRAGMENT = /* glsl */ `
  uniform sampler2D uName;
  uniform float uSeen;
  varying vec2 vUv;
  varying float vLow;
  void main() {
    float a = texture2D(uName, vUv).a * uSeen * (vLow > 0.5 ? 0.22 * (1.0 - vUv.y) : 1.0);
    gl_FragColor = vec4(mix(vec3(0.88, 0.56, 0.24), vec3(1.0, 0.90, 0.68), vUv.y) * 1.1, a);
  }
`;

/** Motes that shine where the sun crosses the hall */
export const MOTE_VERTEX = /* glsl */ `
  attribute vec3 aLuck;
  uniform float uTime, uPixels;
  uniform vec4 uRoom;       // the middle of the picture, and its size
  varying float vGlow;
  ${LIGHT}
  void main() {
    vec3 p = position + vec3(0.021, -0.012, 0.015) * uTime * (0.4 + aLuck.x) + 0.05 * sin(uTime * 0.23 * (0.5 + aLuck.yzx) + 6.28 * aLuck);
    p = uRoom.xyz + uRoom.w * (fract(p) - 0.5) * vec3(3.8, 2.4, 1.1) + vec3(0.0, 0.0, 0.56 * uRoom.w);
    vec4 at = viewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * at;
    float size = uPixels * uRoom.w * 0.0034 * (0.35 + aLuck.z * aLuck.z) / max(-at.z, 1e-3);
    gl_PointSize = clamp(size, 1.5, 9.0);
    vGlow = sunAt(p, 0.05) * (0.25 + 0.75 * aLuck.y) * min(1.0, size / 1.5) * smoothstep(0.0, 0.4, -at.z / uRoom.w) * (0.6 + 0.4 * sin(uTime * (0.6 + aLuck.x) + 6.28 * aLuck.z));
  }
`;
export const MOTE_FRAGMENT = /* glsl */ `
  varying float vGlow;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    gl_FragColor = vec4(vec3(1.0, 0.78, 0.50) * vGlow * 0.55 * (1.0 - smoothstep(0.1, 1.0, d)), 1.0);
  }
`;

/** Rings that are only arithmetic: thin circles of light outside the bark */
export const AHEAD_FRAGMENT = /* glsl */ `
  precision highp float;
  uniform float uSeed, uReach;
  uniform float uLatest;    // where the last year's income lies
  uniform float uRate;
  uniform float uYears;     // how many years have been drawn
  uniform float uPale;
  varying vec2 vP;
  varying vec3 vWorld;
  ${SHAPE}
  void main() {
    float rho = length(vP), angle = atan(vP.y, vP.x), r = rho;
    if (vWorld.y < 0.0 || rho < uReach * 0.9) discard;
    for (int i = 0; i < 3; i++) r = rho / (1.0 + waver(r, angle, uSeed));
    float year = log(r / uLatest) / log(1.0 + uRate), w = fwidth(rho) / (r * log(1.0 + uRate));
    if (r < uReach * (1.0 + ${f(BARK)}) || year > uYears + 0.5) discard;
    float n = floor(year + 0.5), ten = step(abs(n - 10.0 * floor(n / 10.0 + 0.5)), 0.1);
    float line = 1.0 - smoothstep(0.5, 1.5, abs(year - n) / w);
    vec3 c = mix(vec3(0.42, 0.50, 0.58), vec3(0.86, 0.88, 0.90), ten) * line * mix(0.075, 0.62, ten);
    c += vec3(0.45, 0.60, 0.75) * exp(-abs(year - uYears) * 1.2) * 0.6 * step(uYears, 49.9);
    gl_FragColor = vec4(c * uPale * smoothstep(0.0, 0.35, vWorld.y), 1.0);
  }
`;
