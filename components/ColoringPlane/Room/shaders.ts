import { DRIFT_WAVES } from '@/lib/coloring-plane/fields';

/** World lengths in one step of the plane. The flowers are drawn far too large for it, or none could be seen. */
export const STEP = 24;
/** Where the sun stands: low, ahead and to the left, so that it shines through the petals and throws long shadows */
export const SUN = [-0.72, 0.29, -0.63] as const;
/** Rows of poplars: where each begins (x, z), which way it runs, how far apart the trees stand, how many, and how high */
export const POPLARS = [
  { x: -14, z: -152, way: 2.58, gap: 10.5, count: 12, high: 15 },
  { x: -176, z: -150, way: -1.222, gap: 9.5, count: 34, high: 17 },
  { x: 168, z: -190, way: -1.222, gap: 9.5, count: 30, high: 17 },
] as const;

const fixed = (n: number) => n.toFixed(3);
const drift = (waves: (typeof DRIFT_WAVES)[number]) => waves.map(([p, q, phase, h]) => `${fixed(h)} * sin(${fixed(p)} * q.x + ${fixed(q)} * q.y + ${fixed(phase)})`).join(' + ');

/** Which color grows where. The same rules as `fields.ts`, for the picture. */
const PLAN = /* glsl */ `
  const float STEP = ${fixed(STEP)};
  uniform vec4 uOld, uNew;            // longest diagonal of a field (0 for drifts), and how many fields until it repeats
  uniform int uOldTable[49], uNewTable[49];
  uniform sampler2D uPainted;         // fields planted again by hand
  uniform vec3 uFront;                // the new planting has spread this far (z) from this place
  uniform vec3 uFresh;                // the field planted last, and how long ago
  struct Crop { int color; vec2 middle; float edge; float grown; float chance; };
  float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
  }
  ivec2 fieldAt(float size, vec2 q) {
    float j = q.y / (0.75 * size), i = q.x / (0.8660254 * size) - 0.5 * j;
    vec3 c = vec3(i, j, -i - j), r = floor(c + 0.5), d = abs(r - c);
    if (d.x > d.y && d.x > d.z) r.x = -r.y - r.z;
    else if (d.y > d.z) r.y = -r.x - r.z;
    return ivec2(r.xy);
  }
  int driftAt(vec2 q) {
    float a = ${drift(DRIFT_WAVES[0])};
    float b = ${drift(DRIFT_WAVES[1])};
    float c = ${drift(DRIFT_WAVES[2])};
    return a >= b && a >= c ? 0 : b >= c ? 1 : 2;
  }
  /** place is x and z in the world; q the same place in steps */
  Crop cropIn(vec2 place, bool fresh) {
    vec4 plan = fresh ? uNew : uOld;
    vec2 q = vec2(place.x, -place.y) / STEP;
    if (plan.x == 0.0) return Crop(driftAt(q), place, 99.0, 1.0, 0.5);
    ivec2 cell = fieldAt(plan.x, q);
    vec2 middle = vec2(0.8660254 * plan.x * (float(cell.x) + 0.5 * float(cell.y)), 0.75 * plan.x * float(cell.y));
    vec2 d = q - middle;
    float edge = 0.4330127 * plan.x - max(abs(d.x), max(abs(0.5 * d.x + 0.8660254 * d.y), abs(0.5 * d.x - 0.8660254 * d.y)));
    int n = int(plan.y);
    ivec2 w = ((cell % n) + n) % n;
    int color = fresh ? uNewTable[w.y * n + w.x] : uOldTable[w.y * n + w.x];
    float grown = 1.0;
    if (abs(cell.x) < 32 && abs(cell.y) < 32) {
      vec4 own = texelFetch(uPainted, cell + 32, 0) * 255.0;
      int hand = int((fresh ? own.g : own.r) + 0.5);
      if (hand > 0) color = hand - 1;
      if (fresh && cell == ivec2(uFresh.xy)) grown = smoothstep(0.0, 1.0, uFresh.z);
    }
    return Crop(color, vec2(middle.x, -middle.y) * STEP, edge * STEP + 0.30 * noise(place * 0.13) + 0.10 * noise(place * 1.3), grown, hash(vec2(cell) + 7.0));
  }
  Crop cropAt(vec2 place) {
    Crop c = cropIn(place, true);
    if (uFront.z > 9000.0) return c;
    float ahead = uFront.z - distance(c.middle, uFront.xy) - 5.0 * c.chance;
    if (ahead > 0.0) { c.grown *= smoothstep(0.0, 15.0, ahead); return c; }
    c = cropIn(place, false);
    c.grown = smoothstep(0.0, -9.0, ahead);
    return c;
  }
  /** Distance from the water of the nearest canal, negative on it */
  float shoreAt(vec2 p) {
    float a = abs(dot(p, vec2(0.9397, 0.3420)) - 84.0) - 1.9;
    float b = abs(dot(p, vec2(-0.1736, 0.9848)) + 175.0 + 2.5 * sin(p.x * 0.01)) - 1.6;
    float c = abs(dot(p, vec2(0.9397, 0.3420)) + 205.0) - 1.9;
    return min(a, min(b, c));
  }
  float lieOf(Crop c) { return floor(c.chance * 6.0) * 0.5236 + 0.2618; }
  /** How far it is to the middle of the nearest track of a tractor, and of the nearest furrow. Each field has its own direction and widths. */
  vec2 rowsAt(vec2 place, Crop c) {
    if (c.edge > 90.0) return vec2(9.0); // drifts have none
    float turn = lieOf(c), a = dot(place - c.middle, vec2(cos(turn), sin(turn)));
    float wide = 3.4 + 2.6 * fract(c.chance * 17.0), fine = 1.0 + 0.7 * fract(c.chance * 29.0);
    return vec2(abs(mod(a + 0.5 * wide, wide) - 0.5 * wide), fract(c.chance * 41.0) < 0.35 ? 9.0 : abs(mod(a, fine) - 0.5 * fine));
  }
  /** Some fields are only just opening, and still half green */
  float youngOf(Crop c) { return c.edge > 90.0 ? 0.0 : smoothstep(0.80, 0.84, fract(c.chance * 53.0)); }
  /** What a field does to its color: a shade of its own, drifts of older flowers, and a paler edge */
  vec3 bloomOf(vec3 color, Crop c, vec2 p) {
    float old = noise(p * 0.10 + c.chance * 40.0), patchy = noise(p * 0.31 + c.chance * 90.0);
    float pale = 0.20 * smoothstep(0.45, 0.85, old) + 0.20 * smoothstep(3.2, 0.5, c.edge);
    float grey = dot(color, vec3(0.3, 0.5, 0.2));
    color *= 0.80 + 0.34 * c.chance + 0.34 * (patchy - 0.5);
    return mix(color, color * 0.85 + vec3(0.20, 0.17, 0.13) * (0.25 + 0.9 * grey), pale);
  }
`;

const LIGHT = /* glsl */ `
  uniform float uTime;
  uniform vec3 uEye;
  uniform vec3 uSun;
  uniform vec3 uColors[7];
  uniform float uQuiet[7];   // how far each color is the one under the middle of the hoop
  uniform vec3 uHoop;        // the middle of the hoop, and how much it does
  uniform vec2 uShown;       // the place that the picture is about
  uniform float uRows;       // height of the picture in pixels
  const vec3 SUNLIGHT = vec3(4.7, 3.35, 1.95);
  const vec3 SKYLIGHT = vec3(0.34, 0.47, 0.82);
  /** The shadow of a row of poplars: follow the light back to the row, and see whether it passes through a tree there */
  float behind(vec2 p, vec2 from, vec2 way, float gap, float count, float high) {
    vec2 d = normalize(uSun.xz), q = from - p;
    float turn = d.x * way.y - d.y * way.x;
    float back = (q.x * way.y - q.y * way.x) / turn, along = (q.x * d.y - q.y * d.x) / turn / gap;
    if (back < 0.0 || along < 0.0 || along > count) return 0.0;
    float up = back * uSun.y / length(uSun.xz) / high;
    if (up > 1.0) return 0.0;
    float off = abs(fract(along) - 0.5) * gap * abs(turn), soft = 0.15 + back * 0.009;
    float wide = 0.155 * high * sqrt(max(1.0 - up, 0.0)) * smoothstep(-0.05, 0.25, up) + 0.15;
    return 1.0 - smoothstep(wide - soft, wide + soft, off);
  }
  /** How much of the sun reaches a place, through the clouds and past the trees */
  float sunAt(vec2 p) {
    vec2 q = p * vec2(0.0052, 0.0098) + vec2(uTime * 0.008, uTime * 0.003);
    float n = 0.72 * noise(q + 3.1) + 0.22 * noise(q * 2.1 + 9.0) + 0.06 * noise(q * 5.1);
    // The sky stays clear over whatever is being shown, and some way from there towards the sun
    vec2 to = normalize(uSun.xz), h = (p - uShown) / STEP;
    float a = dot(h, to), open = smoothstep(2.5, 1.3, length(vec2(a > 0.0 ? 0.33 * a : a, 0.66 * dot(h, vec2(-to.y, to.x)))));
    float clear = max(smoothstep(0.58, 0.46, n), open);
    float trees = 0.0;
    ${POPLARS.map((t) => `trees = max(trees, behind(p, vec2(${fixed(t.x)}, ${fixed(t.z)}), vec2(${fixed(Math.cos(t.way))}, ${fixed(Math.sin(t.way))}), ${fixed(t.gap)}, ${fixed(t.count)}, ${fixed(t.high)}));`).join('\n    ')}
    return mix(0.10, 1.0, clear) * (1.0 - 0.88 * trees);
  }
  /** The light that the hoop sheds on the flowers below it */
  float ringAt(vec2 p) { float d = (distance(p, uHoop.xy) - STEP) / 1.9; return uHoop.z * exp(-d * d); }
  /** The same, so narrow that it is only on flowers one step away */
  float lineAt(vec2 p) { float d = (distance(p, uHoop.xy) - STEP) / 0.7; return uHoop.z * exp(-d * d); }
  /** All flowers of the color under the middle glow a little, and most along the edge of their field */
  float kinAt(int color, float edge) { return uQuiet[color] * uHoop.z * (0.55 + 1.1 * smoothstep(2.6, 0.6, edge)); }
  vec3 airLight(vec3 d) {
    float up = clamp(d.y, 0.0, 1.0);
    float s = max(dot(normalize(vec3(d.x, d.y * 0.6, d.z)), normalize(vec3(uSun.x, 0.06, uSun.z))), 0.0);
    vec3 low = mix(vec3(0.95, 1.02, 1.32), vec3(2.45, 1.50, 1.05), pow(s, 2.6));
    vec3 c = mix(low, vec3(0.34, 0.70, 1.60), 1.0 - exp(-up * 14.0));
    c = mix(c, vec3(0.018, 0.17, 1.05), 1.0 - exp(-max(up - 0.03, 0.0) * 6.0));
    return c + vec3(1.2, 0.62, 0.25) * pow(s, 14.0) * exp(-up * 5.0);
  }
  vec3 haze(vec3 c, vec3 p) {
    vec3 d = p - uEye;
    float far = length(d);
    return mix(c, airLight(normalize(vec3(d.x, 0.0, d.z))) * 0.92, 1.0 - exp(-pow(far / 450.0, 1.75)));
  }
`;
const VEIL = /* glsl */ `
  /** The page lays a dark veil over the top third, for the words. This gives back part of the light it takes. */
  vec3 lift(vec3 c, float much) {
    float down = (1.0 - gl_FragCoord.y / uRows) / 0.34;
    float veil = down < 0.5 ? mix(0.85, 0.45, down * 2.0) : mix(0.45, 0.0, min(down * 2.0 - 1.0, 1.0));
    c *= pow(1.0 - veil, -much);
    float peak = max(c.r, max(c.g, c.b));
    // Blue has to stop earlier than gold, or the last step turns it grey
    float most = mix(1.15, 2.2, c.r / max(peak, 1e-4));
    return peak > most ? c * (most + 0.25 * (1.0 - exp(most - peak))) / peak : c;
  }
  vec3 seen(vec3 c, vec3 p) { c = haze(c, p); return gl_FragCoord.y > 0.66 * uRows ? lift(c, 1.1) : c; }
`;

export const LAND_VERTEX = /* glsl */ `
  varying vec3 vPlace;
  uniform vec3 uEye;
  void main() {
    vPlace = position * vec3(3200.0, 1.0, 3200.0) + vec3(uEye.x, 0.0, uEye.z);
    gl_Position = projectionMatrix * viewMatrix * vec4(vPlace, 1.0);
  }
`;
export const LAND_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec3 vPlace;
  ${PLAN}
  ${LIGHT}
  ${VEIL}
  uniform float uReach;  // single flowers are drawn up to here
  void main() {
    vec2 p = vPlace.xz;
    float far = distance(uEye, vPlace);
    float grain = length(fwidth(p));
    vec3 view = (vPlace - uEye) / far;
    Crop c = cropAt(p);
    float shore = shoreAt(p);
    float sun = sunAt(p);

    vec3 grass = mix(vec3(0.050, 0.092, 0.024), vec3(0.092, 0.145, 0.040), noise(p * 0.35)) * (0.8 + 0.4 * mix(0.5, noise(p * 3.1), 1.0 / (1.0 + grain * 3.0)));
    vec3 leaves = mix(vec3(0.030, 0.062, 0.028), vec3(0.055, 0.105, 0.042), noise(p * 1.7));
    float young = youngOf(c);
    vec3 bloom = bloomOf(uColors[c.color], c, p);
    float sheet = smoothstep(0.45, 0.95, far / uReach);
    // From far off the flowers hide their leaves, more so at a flat angle
    float cover = mix(0.30 * smoothstep(5.0, 32.0, far), 0.94 - 0.30 * young, sheet) * c.grown;
    vec2 rows = rowsAt(p, c);
    float lie = lieOf(c);
    vec2 row = vec2(dot(p, vec2(cos(lie), sin(lie))), dot(p, vec2(-sin(lie), cos(lie))));
    // Tracks and furrows go on into the distance, each until it is finer than a pixel
    float track = (1.0 - smoothstep(0.30 - grain * 0.4, 0.44 + grain * 0.5, rows.x)) / (1.0 + grain * 0.8);
    float furrow = (1.0 - smoothstep(0.10, 0.30 + grain * 0.3, rows.y)) / (1.0 + grain * 1.6);
    cover *= (1.0 - 0.80 * track) * (1.0 - 0.60 * furrow * sheet);
    float streak = 0.6 * noise(row * vec2(0.80, 0.030)) + 0.4 * noise(row * vec2(2.2, 0.08) + 5.0);
    bloom *= 1.0 + 0.95 * (streak - 0.5) * sheet / (1.0 + grain * 0.12);
    // Single heads that catch the light, always about as large as the picture can show
    float level = max(log2(grain / 0.22), 0.0), coarse = floor(level);
    float speck = mix(hash(floor(p * 3.2 * exp2(-coarse))), hash(floor(p * 1.6 * exp2(-coarse))), fract(level));
    bloom *= 1.0 + sheet * (0.75 * (speck - 0.5) + 0.9 * smoothstep(0.86, 1.0, speck) * sun);
    vec3 albedo = mix(leaves, mix(bloom, vec3(0.13, 0.20, 0.05), 0.35 * young), cover);
    float path = 1.0 - smoothstep(0.50 - grain * 0.3, 0.62 + grain * 0.7, c.edge);
    path *= min(1.0, 1.5 / (1.2 + grain));
    albedo = mix(albedo, grass, path);
    // The plants beside a path throw their shadow over it
    float bare = max(path, track);
    if (bare > 0.02 && grain < 1.2) {
      vec2 to = normalize(uSun.xz);
      Crop a = cropAt(p + to * 0.7), b = cropAt(p + to * 1.5);
      float stands = max(step(0.62, a.edge) * a.grown * step(0.34, rowsAt(p + to * 0.7, a).x), 0.8 * step(0.62, b.edge) * b.grown * step(0.34, rowsAt(p + to * 1.5, b).x));
      sun *= 1.0 - 0.75 * stands * bare * (1.0 - 0.6 * grain / 1.2);
    }

    float flowers = (1.0 - path) * c.grown;
    float ring = ringAt(p), quiet = uQuiet[c.color];
    vec3 light = SUNLIGHT * sun * mix(mix(0.16, 0.50, bare), 0.60, sheet) + SKYLIGHT * mix(0.45 + 0.45 * bare, 0.9, sheet);
    vec3 color = albedo * light;
    color += albedo * kinAt(c.color, c.edge) * flowers * 1.15;
    color += (albedo * 2.4 + vec3(0.75, 0.46, 0.16) * cover) * mix(0.15, 1.0, sheet) * ring * (1.0 - quiet) * flowers;
    color += vec3(3.4, 0.9, 0.25) * lineAt(p) * quiet * flowers;
    // Grass banks, and water that holds the sky
    if (shore < 2.0) {
      vec3 bank = grass * 0.85 * light;
      vec2 ripple = vec2(noise(p * vec2(1.3, 2.6) + uTime * 0.5), noise(p * vec2(1.7, 2.1) - uTime * 0.4)) - 0.5;
      vec3 up = normalize(vec3(ripple.x * 0.05, 1.0, ripple.y * 0.05) + vec3(0.0));
      vec3 mirror = airLight(reflect(view, up));
      float glance = 0.10 + 0.90 * pow(1.0 - max(dot(-view, up), 0.0), 3.0);
      vec3 water = mix(vec3(0.020, 0.045, 0.050), mix(mirror, vec3(0.75, 0.72, 0.80), 0.55) * 0.75, glance);
      water *= mix(0.45, 1.0, smoothstep(0.0, -0.7, shore));
      vec3 wet = mix(water, bank, smoothstep(-grain * 0.5, 0.12 + grain * 0.5, shore));
      color = mix(wet, color, smoothstep(1.1, 1.6 + grain, shore));
    }
    gl_FragColor = vec4(seen(color, vPlace), 1.0);
  }
`;

/** Where plants stand in their bed */
export const SPACING = [0.36, 0.42] as const;
export const BED = [22, 20] as const;

/**
 * One plant out of a bed of 440. `position` is a place on a flat sheet and which part of the plant it is; the sheets
 * are bent into petals, stems and leaves here. PETALS is 1 for plants near by, and 0 for plants that are one small cup.
 */
export const plantVertex = (petals: boolean) => /* glsl */ `
  #define PETALS ${petals ? 1 : 0}
  attribute vec2 aSpot;      // which plant of the bed
  attribute vec2 aBed;       // which bed
  ${PLAN}
  ${LIGHT}
  uniform vec2 uRange;       // this kind of plant is drawn between these distances
  uniform float uReach;      // and no plant beyond this
  varying vec3 vPlace, vNormal, vSheet, vBloom;
  varying vec3 vHow;         // open, chance, lit by the hoop
  varying vec3 vGlow;        // in the glow of its color, at fault, and how much sun it gets
  float seed;
  float chance(float k) { return fract(sin(seed * 91.7 + k * 17.17) * 43758.5453); }
  vec3 petalAt(float part, float u, float v, float open) {
    float inner = part < 2.5 ? 1.0 : 0.0, k = chance(20.0 + part);
    open = open * (0.8 + 0.4 * k) + (1.0 - inner) * 0.08;
    vec2 b = mix(vec2(0.50, -0.01), vec2(0.66, -0.05), open), c = mix(vec2(0.50, 0.62), vec2(0.66, 0.54), open), d = mix(vec2(0.05, 1.0), vec2(0.70, 0.90), open);
    float s = 1.0 - v;
    vec2 mid = vec2(0.03, 0.0) * s * s * s + 3.0 * b * s * s * v + 3.0 * c * s * v * v + d * v * v * v;
    float r = mid.x + 0.05 * (1.0 - inner) * smoothstep(0.0, 0.2, v);
    float wide = mix(0.13, 0.48, smoothstep(0.0, 0.46, v)) * pow(max(1.0 - pow(clamp((v - 0.42) / 0.58, 0.0, 1.0), 2.6), 0.0), 0.62);
    float rc = max(max(r * mix(0.99, 0.86, inner), 0.80 * wide), 0.012);
    float a = clamp(u * wide / rc, -1.25, 1.25);
    float lip = smoothstep(0.62, 1.0, v);
    float wave = sin(v * 9.0 + k * 20.0 + u * 2.0) * u * u * v * 0.035;
    float away = r - rc * (1.0 - cos(a)) + wave + lip * lip * mix(-0.04, 0.10, smoothstep(0.25, 0.75, open));
    float across = rc * sin(a) + 0.03 * (k - 0.5) * v;
    float y = mid.y * (0.96 + 0.08 * chance(30.0 + part)) - lip * lip * 0.06 * open + wave * 0.5;
    float turn = part * 2.0944 + (1.0 - inner) * 1.0472 + (k - 0.5) * 0.16;
    return vec3(away * cos(turn) - across * sin(turn), y, away * sin(turn) + across * cos(turn));
  }
  void main() {
    vec2 id = aSpot + aBed * vec2(${BED[0]}.0, ${BED[1]}.0);
    seed = hash(id + 0.5);
    vec2 stand = (id + 0.5 + 0.55 * (vec2(hash(id + 11.3), hash(id + 27.9)) - 0.5)) * vec2(${SPACING[0]}, ${SPACING[1]});
    Crop c = cropAt(stand);
    float far = distance(uEye, vec3(stand.x, 0.5, stand.y));
    // One kind of plant gives way to the next one by one, so that no line shows between them
    float turnAt = far * (0.90 + 0.20 * hash(id + 3.7));
    vec2 rows = rowsAt(stand, c);
    float grown = c.grown * step(0.62, c.edge) * step(1.5, shoreAt(stand)) * step(0.34, rows.x) * step(0.17, rows.y) * step(uRange.x, turnAt) * step(turnAt, uRange.y);
    grown *= 1.0 - smoothstep(0.66, 1.0, far / uReach + 0.22 * (seed - 0.5));
    if (grown < 0.02) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
    float quiet = uQuiet[c.color], ring = ringAt(stand), young = youngOf(c);
    float awake = ring * (1.0 - quiet);
    vGlow = vec3(kinAt(c.color, c.edge), lineAt(stand) * quiet, sunAt(stand));
    float open = clamp(0.16 + 0.30 * fract(c.chance * 7.0) + 0.22 * (seed - 0.5) + 0.50 * awake - 0.25 * young, 0.02, 0.95);
    float tall = (0.60 + 0.13 * (chance(1.0) - 0.5) + 0.06 * noise(stand * 0.4) + 0.14 * awake) * grown;
    float size = 0.315 * (0.88 + 0.26 * chance(2.0)) * (0.35 + 0.65 * grown) * (1.0 + 0.10 * awake) * (1.0 - 0.22 * young) * (1.0 + 0.25 * smoothstep(50.0, 120.0, far));
    // The wind runs over the field in waves
    float gust = noise(stand * 0.16 - uTime * vec2(0.9, 0.3)), t = uTime * 2.2 + seed * 30.0;
    vec2 lean = (vec2(0.20, 0.07) * (gust - 0.25) + 0.022 * vec2(sin(t), cos(t * 0.8)) + 0.10 * (vec2(chance(3.0), chance(4.0)) - 0.5)) * tall * 1.5;
    float part = position.z, u = position.x, v = position.y, turn = seed * 6.2832;
    vec3 foot = vec3(stand.x, 0.0, stand.y);
    vec3 head = foot + vec3(lean.x, tall, lean.y);
    vec3 p, n;
    if (part < 5.5 || part > 19.5) {
      vec3 up = normalize(vec3(lean.x * 2.0, tall, lean.y * 2.0)), right = normalize(cross(up, vec3(cos(turn), 0.0, sin(turn)))), front = cross(right, up);
      vec3 q;
      #if PETALS
        float w = 1.0 - pow(1.0 - v, 1.8), e = 0.02, m = min(w, 0.96);
        q = petalAt(part, u, w, open);
        vec3 du = petalAt(part, u + e, m, open) - petalAt(part, u - e, m, open);
        vec3 dv = petalAt(part, u, m + e, open) - petalAt(part, u, max(m - e, 0.0), open);
        n = cross(dv, du);
        v = w;
      #else
        // An egg of a flower: a cup that closes in a little above its middle
        float a = u * 3.1416, r = v > 0.99 ? 0.0 : mix(0.20, 0.47 + 0.10 * open, smoothstep(0.0, 0.45, v)) * (1.0 - (0.45 - 0.38 * open) * smoothstep(0.5, 0.9, v));
        r *= 1.0 + 0.07 * cos(a * 3.0);
        q = vec3(r * cos(a), v > 0.99 ? 0.55 : v * 1.02, r * sin(a));
        n = v > 0.99 ? vec3(0.0, 1.0, 0.0) : vec3(cos(a), mix(-0.35, 0.40, v), sin(a));
      #endif
      p = head + (right * q.x + up * (q.y - 0.12) + front * q.z) * size;
      n = right * n.x + up * n.y + front * n.z;
    } else if (part < 6.5) {
      float a = u * 3.1416;
      n = vec3(cos(a), 0.0, sin(a));
      p = foot + vec3(lean.x * v * v, tall * v, lean.y * v * v) + n * 0.014;
    } else {
      float k = part - 7.0, way = turn + k * 2.3, len = tall * (0.72 + 0.30 * chance(40.0 + k)) * (1.0 - 0.85 * smoothstep(36.0, 58.0, far)), droop = 0.10 + 0.50 * chance(50.0 + k);
      vec3 out1 = vec3(cos(way), 0.0, sin(way)), side = vec3(-out1.z, 0.0, out1.x);
      p = foot + out1 * len * (0.06 + 0.30 * v + droop * 0.45 * v * v) + vec3(lean.x, 0.0, lean.y) * v * v * 0.7;
      p.y += len * (v - droop * v * v * v);
      float wide = 0.075 * pow(max(sin(3.1416 * pow(v * 0.96 + 0.04, 0.62)), 0.0), 0.75) + 0.003;
      p += side * u * wide + out1 * abs(u) * wide * 0.5;
      n = normalize(out1 * -(0.9 - 0.3 * v) + vec3(0.0, 0.55 + droop * v, 0.0) + side * u * 0.5);
    }
    vPlace = p;
    vNormal = n / max(length(n), 1e-6);
    vSheet = vec3(u, v, part);
    vBloom = bloomOf(uColors[c.color], c, stand)
      * (0.84 + 0.32 * vec3(chance(6.0), mix(chance(6.0), chance(7.0), 0.5), mix(chance(6.0), chance(8.0), 0.5)));
    vBloom = mix(vBloom, vec3(0.16, 0.24, 0.06), young * (0.15 + 0.45 * step(0.80, chance(9.0))));
    vHow = vec3(open, seed, awake);
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
  }
`;
export const plantFragment = (petals: boolean) => /* glsl */ `
  precision highp float;
  #define PETALS ${petals ? 1 : 0}
  varying vec3 vPlace, vNormal, vSheet, vBloom;
  varying vec3 vHow, vGlow;
  const float STEP = ${fixed(STEP)};
  float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
  }
  ${LIGHT}
  ${VEIL}
  void main() {
    vec3 toEye = normalize(uEye - vPlace), n = vNormal / max(length(vNormal), 1e-4);
    float part = vSheet.z, u = vSheet.x, h = clamp(vSheet.y, 0.0, 1.0);
    bool flower = part < 5.5 || part > 19.5;
    float facing = dot(n, toEye);
    bool outside = facing > 0.0;
    if (!outside) n = -n;
    vec3 albedo, through, own = max(vBloom, 0.0); // it may come out below nothing at the edge of a flower
    float thin, hollow = 1.0, gloss = 0.0;
    if (flower) {
      albedo = own;
      float pale = dot(own, vec3(0.3, 0.5, 0.2));
      #if PETALS
        // Fibres run from the foot and fan out
        float lane = u + vHow.y * 31.0 + part * 7.0;
        float broad = noise(vec2(lane * 5.0, h * 1.2)), fine = noise(vec2(lane * 24.0, h * 1.6)), hair = noise(vec2(lane * 64.0, h * 2.2));
        // They run together at the foot and the tip, where they would only look like scratches
        float fibre = 0.5 + (0.34 * broad + 0.36 * fine + 0.30 * hair - 0.5) * smoothstep(1.0, 0.72, h);
        float edge = min(1.0 - abs(u), (1.0 - h) * 1.7);
        albedo *= 0.86 + 0.28 * fibre;
        // Paler towards the edge, and yellowish green at the foot
        albedo = mix(albedo, albedo * 0.72 + vec3(0.26, 0.22, 0.20) * (0.25 + pale), 0.55 * smoothstep(0.30, 0.0, edge + 0.25 * (fibre - 0.5)));
        albedo = mix(mix(vec3(0.42, 0.42, 0.13), own, 0.25), albedo, smoothstep(0.0, 0.26, h + 0.12 * (fine - 0.5)));
        albedo *= 1.0 - 0.20 * exp(-u * u * 180.0) * (1.0 - h);
        hollow = outside ? mix(0.55, 1.0, smoothstep(0.0, 0.5, h)) : mix(0.22, 1.0, smoothstep(0.05, 0.9, h));
        through = pow(albedo, vec3(1.25)) * (0.72 + 0.56 * fibre) * (0.78 + 0.40 * smoothstep(0.1, 0.95, abs(u)));
        gloss = pow(max(dot(reflect(-uSun, n), toEye), 0.0), 18.0) * 0.07;
      #else
        albedo *= 0.90 + 0.18 * abs(cos(u * 9.4248));
        albedo = mix(mix(vec3(0.20, 0.25, 0.06), own, 0.55), albedo, smoothstep(0.0, 0.35, h));
        hollow = h > 0.93 ? 0.72 : mix(0.55, 1.05, h);
        through = pow(albedo, vec3(1.2));
      #endif
      thin = 0.95;
    } else {
      albedo = part < 6.5 ? vec3(0.10, 0.19, 0.055) : mix(vec3(0.070, 0.145, 0.075), vec3(0.14, 0.21, 0.13), vHow.y);
      albedo *= 0.88 + 0.24 * noise(vec2(u * 9.0, h * 2.0) + vHow.y * 50.0);
      through = vec3(0.15, 0.27, 0.035);
      thin = part < 6.5 ? 0.15 : 0.60;
      gloss = pow(max(dot(reflect(-uSun, n), toEye), 0.0), 12.0) * 0.06;
    }
    float s = dot(n, uSun);
    // Between its neighbours a plant stands in their green shade
    float deep = exp(-max(0.66 - vPlace.y, 0.0) * 5.2);
    float sun = vGlow.z * deep;
    vec3 color = albedo * (SUNLIGHT * sun * max(s * 0.85 + 0.15, 0.0) + SKYLIGHT * (0.55 + 0.45 * n.y) * (0.25 + 0.75 * deep));
    color += through * SUNLIGHT * sun * max(-s * 0.85 + 0.15, 0.0) * thin * (PETALS == 1 ? mix(0.80, 1.45, smoothstep(6.0, 30.0, distance(uEye, vPlace))) : 1.45);
    color *= hollow;
    color += SUNLIGHT * sun * gloss;
    if (!flower) color += albedo * vHow.z * 2.5;
    if (flower) {
      color += (albedo * 3.2 + vec3(0.95, 0.60, 0.22) * h) / (1.0 + 1.6 * own.g) * vHow.z * hollow;
      color += albedo * vGlow.x * 1.15 * hollow;
      color = mix(color, mix(vec3(1.5, 0.03, 0.01), vec3(4.0, 2.6, 1.1), h * h), min(vGlow.y * 1.2, 1.0));
    }
    gl_FragColor = vec4(seen(color, vPlace), 1.0);
  }
`;

/** Trees far off: each is one upright card with the outline and the light of a crown worked out on it */
export const TREE_VERTEX = /* glsl */ `
  attribute vec4 aTree;  // where it stands, how high, and chance
  attribute float aKind; // how wide it is for its height
  varying vec3 vPlace;
  varying vec2 vCard;
  varying vec3 vTree;
  uniform vec3 uEye;
  void main() {
    vec2 away = normalize(aTree.xy - uEye.xz);
    vec3 side = vec3(-away.y, 0.0, away.x);
    vCard = position.xy;
    vTree = vec3(aTree.w, aKind, aTree.z);
    vPlace = vec3(aTree.x, 0.0, aTree.y) + side * position.x * aTree.z * aKind + vec3(0.0, (position.y * 0.5 + 0.5) * aTree.z, 0.0);
    gl_Position = projectionMatrix * viewMatrix * vec4(vPlace, 1.0);
  }
`;
export const TREE_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec3 vPlace;
  varying vec2 vCard;
  varying vec3 vTree;
  const float STEP = ${fixed(STEP)};
  float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
  }
  ${LIGHT}
  ${VEIL}
  void main() {
    vec2 q = vCard, far = vec2(vTree.x * 90.0, vTree.x * 37.0);
    vec2 scale = vec2(vTree.y, 0.5) * vTree.z;
    float slim = step(vTree.y, 0.3);
    float lobes = noise(q * scale * mix(vec2(0.75), vec2(1.1, 0.5), slim) + far), fine = noise(q * scale * 6.5 + far), leaves = mix(noise(q * scale * 2.2 + far), fine, 0.45);
    vec2 crown = vec2(q.x, (q.y - 0.16) / 0.84);
    // A poplar is widest low down and runs to a point
    float pear = mix(1.0 - 0.28 * crown.y, 0.95 * sqrt(max(0.52 - 0.50 * crown.y, 0.02)) + 0.10, slim);
    float r = length(crown / vec2(pear, 1.0)) + 0.42 * (lobes - 0.5) + 0.22 * (leaves - 0.5);
    float trunk = step(abs(q.x), 0.05) * step(q.y, -0.3);
    float alpha = max(smoothstep(0.92, 0.84, r), trunk);
    if (alpha < 0.3) discard;
    vec3 n = normalize(vec3(crown.x * 0.9 + (lobes - 0.5) * 1.3, crown.y * 0.8 + (leaves - 0.5) * 1.1, 0.55));
    vec3 away = normalize(vec3(uEye.x - vPlace.x, 0.0, uEye.z - vPlace.z)), side = vec3(away.z, 0.0, -away.x);
    float s = dot(side * n.x + vec3(0.0, n.y, 0.0) + away * n.z, uSun);
    vec3 albedo = mix(vec3(0.065, 0.12, 0.028), vec3(0.13, 0.19, 0.045), vTree.x) * (0.6 + 0.8 * leaves);
    if (r > 0.92) albedo = vec3(0.06, 0.05, 0.04);
    // The sun is behind: it gets through where the leaves are thin, and lights the edge on its side
    float rim = smoothstep(0.45, 0.95, r) * smoothstep(-0.5, 0.8, dot(side, uSun) * sign(q.x) * 1.4);
    vec3 color = albedo * (SUNLIGHT * (0.9 * max(s, 0.0) + 0.08 + 0.9 * rim) + SKYLIGHT * 0.55);
    color += vec3(0.16, 0.19, 0.03) * SUNLIGHT * rim * leaves * 0.5;
    gl_FragColor = vec4(seen(color, vPlace), alpha);
  }
`;

/** The hoop, rods, lanterns and posts, and the mill */
export const SOLID_VERTEX = /* glsl */ `
  attribute vec3 aTint;
  attribute float aHeat;
  varying vec3 vPlace, vNormal, vTint, vOwn, vAlong; // vAlong: the way the rod or the hoop runs here
  varying float vHeat;
  uniform vec2 uArcs[24];
  uniform int uArcCount;
  void main() {
    vec4 p = vec4(position, 1.0);
    vec3 n = normal;
    for (int i = 0; i < uArcCount; i++) {
      float half_ = 0.5 * (uArcs[i].y - uArcs[i].x), d = abs(mod(atan(-position.z, position.x) - uArcs[i].x - half_ + 3.1415927, 6.2831853) - 3.1415927);
      p.xyz += normal * 0.28 * (1.0 - smoothstep(half_, half_ + 0.02, d));
    }
    vAlong = vec3(-position.z, 0.0, position.x);
    #ifdef USE_INSTANCING
      vAlong = instanceMatrix[1].xyz;
      p = instanceMatrix * p;
      n = mat3(instanceMatrix) * n;
    #endif
    vec4 w = modelMatrix * p;
    vPlace = w.xyz;
    vNormal = mat3(modelMatrix) * n;
    vTint = aTint;
    vHeat = aHeat;
    vOwn = position;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;
export const SOLID_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec3 vPlace, vNormal, vTint, vOwn, vAlong; // vAlong: the way the rod or the hoop runs here
  varying float vHeat;
  uniform int uKind;            // 0 gold, 1 glass, 2 painted wood
  uniform vec2 uArcs[24];       // stretches of the hoop that break the rule
  uniform int uArcCount;
  const float STEP = ${fixed(STEP)};
  float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
  }
  ${LIGHT}
  ${VEIL}
  void main() {
    vec3 v = normalize(uEye - vPlace), n = normalize(vNormal), r = reflect(-v, n);
    float s = max(dot(n, uSun), 0.0), glance = pow(1.0 - max(dot(n, v), 0.0), 4.0);
    vec3 around = r.y > 0.0 ? airLight(r) : mix(vec3(0.20, 0.24, 0.10), airLight(vec3(r.x, 0.0, r.z) + 1e-4), exp(r.y * 5.0));
    float spark = pow(max(dot(r, uSun), 0.0), 90.0);
    float heat = vHeat;
    if (uArcCount > 0) {
      float a = atan(-vOwn.z, vOwn.x);
      for (int i = 0; i < uArcCount; i++) {
        float d = mod(a - uArcs[i].x, 6.2831853);
        heat = max(heat, 1.0 - smoothstep(0.0, 0.012, d - (uArcs[i].y - uArcs[i].x)) * smoothstep(0.0, 0.012, 6.2831853 - d));
      }
    }
    vec3 color;
    if (uKind == 0) color = vec3(1.25, 0.76, 0.27) * uHoop.z + vec3(1.0, 0.52, 0.10) * (around * 1.25 * smoothstep(-0.5, 0.7, n.y) + 0.10 + s * 1.1) + vec3(1.0, 0.85, 0.6) * spark * 6.0;
    else if (uKind == 1) {
      float core = pow(max(dot(n, v), 0.0), 1.5);
      color = vTint * (0.25 + 1.5 * core + 0.9 * s) + around * (0.05 + 0.9 * glance) + spark * 5.0;
    } else color = vTint * (SUNLIGHT * (s * 0.8 + 0.06) + SKYLIGHT * (0.6 + 0.4 * n.y));
    if (heat > 0.0) {
      // Red, with a white-hot line along the middle, from wherever one looks at it
      vec3 along = normalize(vAlong), across = v - along * dot(v, along);
      float middle = dot(n, across) / max(length(across), 1e-3);
      color = mix(color, mix(vec3(1.5, 0.008, 0.012), vec3(6.0, 3.6, 2.0), smoothstep(0.94, 0.99, middle)), heat);
    }
    gl_FragColor = vec4(seen(color, vPlace), 1.0);
  }
`;

export const SKY_VERTEX = /* glsl */ `
  varying vec3 vWay;
  uniform mat4 uUnproject;
  uniform vec3 uEye;
  void main() {
    vec4 p = uUnproject * vec4(position.xy, 1.0, 1.0);
    vWay = p.xyz / p.w - uEye;
    gl_Position = vec4(position.xy, 1.0, 1.0);
  }
`;
export const SKY_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec3 vWay;
  uniform float uOctaves;
  const float STEP = ${fixed(STEP)};
  float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
  }
  ${LIGHT}
  ${VEIL}
  /** One heap of cloud in every stretch of the sky: round heads in a row, highest in the middle, on a level foot. Gives how much cloud there is, and which way it faces. */
  float heapAt(vec2 p, out vec3 n) {
    float most = 0.0, alpha = 0.0;
    n = vec3(0.0, 0.0, 1.0);
    for (float i = -1.0; i <= 1.0; i++) {
      float k = floor(p.x / 0.23) + i, chance = hash(vec2(k, 3.0));
      if (chance < 0.25) continue;
      float x = (k + 0.5 + 0.5 * (hash(vec2(k, 9.0)) - 0.5)) * 0.23;
      // They stay low where the words are
      float size = mix(0.40, 1.0, smoothstep(0.24, 0.40, abs(x))) * (0.6 + 0.6 * hash(vec2(k, 5.0))), foot = 0.020 + 0.030 * hash(vec2(k, 7.0)) * size;
      for (float j = 0.0; j < 9.0; j++) {
        float t = j / 4.0 - 1.0, r = 0.034 * size * (1.0 - 0.72 * t * t) * (0.70 + 0.55 * hash(vec2(k, j + 20.0)));
        vec2 d = (p - vec2(x + t * 0.10 * size, foot + 0.55 * r)) / r;
        if (dot(d, d) > 2.2) continue;
        vec2 q = p / (0.010 + 0.006 * size);
        d += 0.50 * (vec2(noise(q + j * 7.0), noise(q + 31.0)) - 0.5) + 0.26 * (vec2(noise(q * 2.7), noise(q * 2.7 + 17.0)) - 0.5);
        if (uOctaves > 4.5) d += 0.14 * (vec2(noise(q * 7.1), noise(q * 7.1 + 11.0)) - 0.5);
        float z = 1.0 - dot(d, d);
        if (z <= 0.0) continue;
        alpha = max(alpha, smoothstep(0.0, 0.38, z) * smoothstep(-0.35, 0.25, (p.y - foot) / (0.016 * size)));
        if (sqrt(z) * r > most) { most = sqrt(z) * r; n = vec3(d, sqrt(z)); }
      }
    }
    return alpha;
  }
  void main() {
    vec3 d = normalize(vWay);
    vec3 color = airLight(d);
    if (d.y < 0.14 && d.y > -0.01) {
      vec2 p = vec2(atan(d.x, -d.z), d.y);
      vec3 n;
      float c = heapAt(p + vec2(uTime * 0.0005, 0.0), n);
      if (c > 0.01) {
        // The sun is low and behind: it lights the side towards it and shines through the edges
        float side = sign(sin(atan(uSun.x, -uSun.z) - p.x));
        float lit = smoothstep(-0.35, 0.95, dot(n, normalize(vec3(side * 0.75, 0.70, 0.15))));
        float rim = (1.0 - smoothstep(0.1, 0.8, c)) * smoothstep(-0.2, 0.8, dot(n.xy, vec2(side * 0.7, 0.7)));
        vec3 dim = mix(vec3(0.62, 0.68, 1.02), vec3(1.55, 1.05, 0.95), pow(max(dot(normalize(d.xz), normalize(uSun.xz)), 0.0), 3.0));
        vec3 cloud = mix(dim, vec3(2.45, 2.35, 2.45), lit) + vec3(0.9, 0.6, 0.4) * rim;
        vec3 low = airLight(normalize(vec3(d.x, 0.004, d.z)));
        color = mix(color, mix(cloud, low, 0.10 + 0.55 * smoothstep(0.05, 0.0, d.y)), c);
      }
    }
    color = lift(color, 1.9);
    gl_FragColor = vec4(color, 1.0);
  }
`;
