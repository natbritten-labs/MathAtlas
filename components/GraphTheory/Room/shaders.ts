import { CROSSINGS, QUAY, REACH } from './plan';
import { STUFF } from './model';

/** People out with lanterns, besides the walker */
export const STROLLERS = 7;
const N = CROSSINGS.length;
const f = (x: number) => x.toFixed(4);
const is = (...kinds: (keyof typeof STUFF)[]) => kinds.map((k) => `kind == ${STUFF[k]}`).join(' || ');

const NOISE = /* glsl */ `
  float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  vec2 hash2(vec2 p) { return vec2(hash(p), hash(p + 71.7)); }
  float noise(vec2 p) {
    vec2 i = floor(p), u = fract(p);
    u = u * u * (3.0 - 2.0 * u);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + 1.0), u.x), u.y);
  }
  float fbm(vec2 p) { return 0.5 * noise(p) + 0.25 * noise(p * 2.03 + 7.1) + 0.125 * noise(p * 4.1 + 3.3) + 0.0625 * noise(p * 8.3 + 1.7); }
`;

/** Moon, sky, street lamps, the lamps of crossed bridges and the walker's lantern, on snow or anything else */
const LIGHT = /* glsl */ `
  uniform vec3 uEye;
  uniform vec3 uMoon;
  uniform mat4 uMoonView;
  uniform sampler2D uMoonMap;   // how far the moon sees
  uniform sampler2D uHeights;   // the top of everything, from above
  uniform sampler2D uWarm;      // street lamps on the ground
  uniform vec3 uFlame;          // the walker's lantern
  uniform float uFlameOn;
  uniform vec4 uWalker;         // where the walker stands, and which way it is to the lantern
  uniform vec3 uStrollers[${STROLLERS}];
  uniform vec3 uFrom[${N}];
  uniform vec3 uTo[${N}];
  uniform vec2 uLit[${N}];      // the lit part of each bridge
  uniform float uFade;          // 1 while the city is there, 0 when only the graph is
  uniform float uFeast;         // every bridge crossed
  uniform float uSpread;        // and how far that light has come
  uniform float uHaze;          // the night air thickens beyond this distance

  vec2 onPlan(vec2 p) { return p / ${f(2 * REACH)} + 0.5; }
  const vec3 AMBER = vec3(1.0, 0.47, 0.13);

  float moonlight(vec3 p, vec3 n) {
    vec4 q = uMoonView * vec4(p + n * 0.012, 1.0);
    vec3 s = q.xyz * 0.5 + 0.5;
    float turn = 6.2832 * hash(gl_FragCoord.xy);
    mat2 r = mat2(cos(turn), sin(turn), -sin(turn), cos(turn));
    float sum = 0.0;
    for (int i = 0; i < 8; i++) {
      float a = float(i) * 2.4, d = sqrt((float(i) + 0.5) / 8.0);
      sum += step(s.z - 0.0009, texture2D(uMoonMap, s.xy + r * vec2(cos(a), sin(a)) * d * 0.0011).r);
    }
    return sum / 8.0;
  }
  float openness(vec3 p, vec3 n) {
    float shut = 0.0;
    for (int i = 0; i < 8; i++) {
      float a = float(i) * 0.7854 + 0.3;
      float d = mod(float(i), 2.0) < 0.5 ? 0.09 : 0.26;
      vec2 o = vec2(cos(a), sin(a)) * d;
      if (dot(o, n.xz) < -0.02) o = -o * 0.7;
      shut += clamp((texture2D(uHeights, onPlan(p.xz + o)).r - p.y) / d, 0.0, 1.6);
    }
    return 1.0 / (1.0 + 0.32 * shut);
  }
  /** Whether a lamp can be seen from a point, looking up from the map of heights */
  float seen(vec3 p, vec3 lamp, float turn) {
    float clear = 1.0;
    for (int i = 0; i < 14; i++) {
      float t = (float(i) + turn) / 14.0;
      vec3 q = mix(p, lamp, 0.03 + 0.92 * t * t);
      float h = texture2D(uHeights, onPlan(q.xz)).r;
      clear = min(clear, 1.0 - smoothstep(0.004, 0.02, h - q.y));
    }
    return clear;
  }
  float lamp(vec3 d, float size) { return 1.0 / (dot(d, d) + size); }

  /** Light falling on a surface. \`wrap\` lets it round corners, as in snow. */
  vec3 lightOn(vec3 p, vec3 n, float wrap) {
    float open = openness(p, n);
    float shadow = moonlight(p, n);
    vec3 sum = vec3(0.2, 0.3, 0.57) * max(0.0, (dot(n, uMoon) + 0.15 * wrap) / (1.0 + 0.15 * wrap)) * shadow;
    sum += vec3(0.0075, 0.0155, 0.045) * (0.55 + 0.45 * n.y) * open;
    sum *= mix(0.028, 1.0, uFade) * (1.0 + 0.25 * uFeast);

    // Street lamps light the ground, and the ground and lamps light the walls
    float up = max(0.0, p.y - ${f(QUAY)});
    vec2 by = p.xz + n.xz * 0.075;
    vec3 warm = texture2D(uWarm, onPlan(by)).rgb * exp(-up * 3.4) * (0.62 + 0.38 * n.y) * mix(0.55, 1.0, open);
    sum += 2.5 * warm * uFade * uFade * (1.0 + 0.6 * uFeast);

    for (int i = 0; i < ${N}; i++) {
      if (uLit[i].y <= uLit[i].x) continue;
      vec3 a = mix(uFrom[i], uTo[i], uLit[i].x), b = mix(uFrom[i], uTo[i], uLit[i].y);
      vec3 ab = b - a;
      vec3 q = a + ab * clamp(dot(p - a, ab) / max(1e-4, dot(ab, ab)), 0.0, 1.0);
      vec3 d = q - p;
      float l2 = dot(d, d);
      if (l2 > 2.6) continue;
      float facing = max(0.0, 0.35 + 0.65 * dot(n, d) * inversesqrt(l2 + 1e-5));
      sum += AMBER * facing * 0.0125 / (l2 + 0.012) * smoothstep(1.6, 0.4, sqrt(l2)) * mix(0.75, 1.0, open) * mix(0.02, 1.0, uFade);
    }
    for (int i = 0; i < ${STROLLERS}; i++) {
      vec3 d = uStrollers[i] - p;
      float l2 = dot(d, d);
      if (l2 < 0.4) sum += AMBER * (0.4 + 0.6 * max(0.0, dot(n, d) * inversesqrt(l2))) * 0.0028 / (l2 + 0.004) * smoothstep(0.63, 0.2, sqrt(l2)) * uFade;
    }
    vec3 d = uFlame - p;
    float l2 = dot(d, d);
    if (l2 < 5.0 && uFlameOn > 0.0) {
      float facing = max(0.0, (dot(n, d) * inversesqrt(l2) + 0.2 * wrap) / (1.0 + 0.2 * wrap));
      float bright = uFlameOn * facing * 0.0125 / (l2 + 0.0016) * smoothstep(2.2, 0.8, sqrt(l2));
      if (bright > 0.0015) {
        float clear = seen(p, uFlame, hash(gl_FragCoord.xy + 3.1));
        // The walker's own shadow, behind them
        vec2 w = uWalker.xy - p.xz, u = d.xz;
        float t = clamp(dot(w, u) / max(1e-6, dot(u, u)), 0.0, 1.0);
        float past = length(w - u * t), high = mix(p.y, uFlame.y, t) - uWalker.z;
        if (t > 0.0 && t < 0.99) clear *= mix(1.0, smoothstep(0.55, 1.25, past / mix(0.026, 0.012, clamp(high / 0.09, 0.0, 1.0))), smoothstep(0.105, 0.09, high));
        sum += vec3(1.0, 0.5, 0.17) * bright * clear;
      }
    }
    return sum;
  }
  vec3 night(vec3 c, vec3 p) {
    float far = length(p.xz - vec2(0.4, 0.0));
    float away = distance(p, uEye);
    c *= 1.0 - 0.94 * smoothstep(3.6, 10.5, far);
    return mix(vec3(0.0022, 0.0038, 0.0095) * mix(0.3, 1.0, uFade), c, exp(-max(0.0, away - uHaze) * 0.07));
  }
`;

export const CITY_VERTEX = /* glsl */ `
  attribute vec4 aWall;
  attribute vec2 aKind;
  uniform float uMirror;
  varying vec3 vPlace;
  varying vec3 vNormal2;
  varying vec2 vUv2;
  varying vec4 vWall;
  flat varying vec2 vKind;
  void main() {
    vec4 p = modelMatrix * vec4(position, 1.0);
    vPlace = p.xyz;
    vNormal2 = mat3(modelMatrix) * normal;
    vUv2 = uv;
    vWall = aWall;
    vKind = aKind;
    // The river shows the city upside down
    if (uMirror > 0.5) p.y = -p.y;
    gl_Position = projectionMatrix * viewMatrix * p;
  }
`;

export const CITY_FRAGMENT = /* glsl */ `
  precision highp float;
  precision highp int;
  uniform float uMirror;
  uniform sampler2D uPlan;
  uniform float uTime;
  uniform float uNear;          // 1 when the eye is close, for the finest grain
  uniform float uHover;
  uniform vec2 uPrints[${N}];   // the part of each bridge with footprints, and which way they go
  varying vec3 vPlace;
  varying vec3 vNormal2;
  varying vec2 vUv2;
  varying vec4 vWall;
  flat varying vec2 vKind;
  ${NOISE}
  ${LIGHT}

  float box(vec2 p, vec2 half_, float w) { vec2 d = abs(p) - half_; return 1.0 - smoothstep(-w, w, max(d.x, d.y)); }
  /** A window: its panes and its frame */
  vec3 windowGlass(vec2 p, vec2 size, float w, vec2 panes, out float hole) {
    hole = box(p, size, w);
    vec2 g = (p / size * 0.5 + 0.5) * panes;
    vec2 e = abs(fract(g) - 0.5) / panes * 2.0 * size;
    vec2 lim = size / panes;
    float bars = max(smoothstep(lim.x - 0.0016 - w, lim.x - 0.0016 + w, e.x), smoothstep(lim.y - 0.0016 - w, lim.y - 0.0016 + w, e.y));
    // Fine bars vanish into the light when they are far below a pixel
    return vec3(1.0 - bars * clamp(0.0035 / w, 0.12, 0.9));
  }
  vec3 candle(float r) { return mix(vec3(1.0, 0.36, 0.075), vec3(1.0, 0.6, 0.24), r); }

  void main() {
    if (uMirror > 0.5 && vPlace.y < 0.0) discard;
    int kind = int(vKind.x + 0.5);
    int tag = int(vKind.y + 0.5);
    vec3 p = vPlace;
    vec3 n = normalize(vNormal2);
    vec3 eye = uEye;
    if (uMirror > 0.5) eye.y = -eye.y;
    vec3 toEye = normalize(eye - p);
    if (dot(n, toEye) < 0.0) n = -n;
    float px = length(fwidth(p));
    vec3 own = vec3(0.0);   // light of its own
    vec3 paint = vec3(0.1);
    float snow = 0.0;       // how much of it is under snow
    float wrap = 0.0;
    float seed = vWall.w;

    if (${is('ground')}) {
      vec4 plan = texture2D(uPlan, onPlan(p.xz));
      float lane = plan.g;
      float worn = smoothstep(0.1, 0.03, lane + 0.05 * (noise(p.xz * 14.0) - 0.5));
      // Trodden snow in the streets, and cobbles where it has been swept
      float swept = worn * smoothstep(0.42, 0.62, noise(p.xz * 2.3 + 4.0));
      vec2 c = p.xz * 46.0;
      c.x += 0.5 * mod(floor(c.y), 2.0);
      float stones = length(fract(c) - 0.5);
      paint = mix(vec3(0.05, 0.052, 0.06), vec3(0.02), smoothstep(0.3, 0.5, stones) * clamp(0.012 / px, 0.0, 1.0));
      snow = 1.0 - 0.75 * swept;
      snow *= 1.0 - 0.28 * worn;
    } else if (${is('deck')}) {
      snow = 1.0;
      paint = vec3(0.06, 0.045, 0.035);
      // Footprints behind the walker, left and right by turns
      vec2 q = vUv2;
      vec2 made = uPrints[tag];
      float along = q.x / vWall.y;
      float pace = q.x / 0.021;
      float side = mod(floor(pace), 2.0) * 2.0 - 1.0;
      vec2 foot = vec2((fract(pace) - 0.5) * 0.021, q.y - side * 0.0062);
      float print = 1.0 - smoothstep(0.55, 1.0, length(foot / vec2(0.0072, 0.0036)));
      print *= step(min(made.x, made.y), along) * step(along, max(made.x, made.y)) * clamp(0.004 / px, 0.0, 1.0);
      n = normalize(n + vec3(foot.y, 0.0, foot.x) * print * 95.0);
      snow -= 0.35 * print;
      // Swept into low banks by the railings
      n = normalize(n + vec3(0.0, 0.0, 0.0) + (abs(q.y) > 0.07 ? 0.35 : 0.0) * vec3(0.0, 1.0, 0.0));
    } else if (${is('roof', 'slate')}) {
      float slate = kind == ${STUFF.slate} ? 1.0 : 0.0;
      vec2 q = slate > 0.5 ? vec2(atan(p.x, p.z), p.y) : vUv2;
      float bare = noise(vec2(q.x * 26.0 + seed * 7.0, q.y * 4.0 + seed)) + 0.3 * noise(q * vec2(70.0, 30.0) + seed);
      // It slides off the steep parts first, and off some roofs more than others
      float down = q.y / max(vWall.y, 0.05); // bare in streaks under the ridge
      float cover = smoothstep(0.26, 0.5, bare + 0.7 * hash(vec2(floor(seed * 9.0), 3.0)) + 0.5 * smoothstep(0.95, 0.35, down));
      snow = mix(cover, cover * 0.45 * smoothstep(0.1, -0.5, dot(n.xz, vec2(0.6, 0.8))), slate);
      float rows = abs(fract(q.y / 0.0165) - 0.5) * 2.0;
      float tile = mix(0.5, 1.0, smoothstep(0.0, 0.3, 1.0 - rows)) * (0.75 + 0.5 * hash(vec2(floor(q.x / 0.014), floor(q.y / 0.0165)) + seed));
      paint = mix(vec3(0.085, 0.032, 0.022), vec3(0.05, 0.035, 0.035), hash(vec2(seed, 9.0))) * mix(1.0, tile, clamp(0.009 / px, 0.0, 1.0));
      if (slate > 0.5) paint = vec3(0.022, 0.036, 0.04) * mix(1.0, tile, clamp(0.009 / px, 0.0, 1.0));
      if (snow > 0.5 && slate < 0.5) n = normalize(n + 0.10 * vec3(noise(p.xz * 26.0) - 0.5, 0.0, noise(p.zx * 26.0 + 5.0) - 0.5));
    } else if (${is('wall', 'timbered')}) {
      float half_ = vWall.x, eaves = vWall.y, rise = vWall.z;
      vec2 q = vUv2;
      float tone = hash(vec2(seed, 1.0));
      paint = tone < 0.3 ? vec3(0.30, 0.24, 0.17) : tone < 0.5 ? vec3(0.32, 0.2, 0.13) : tone < 0.66 ? vec3(0.2, 0.22, 0.22) : tone < 0.82 ? vec3(0.26, 0.12, 0.085) : vec3(0.34, 0.31, 0.26);
      paint *= 0.72 + 0.35 * fbm(q * vec2(18.0, 9.0) + seed);
      float w = max(px * 0.55, 0.0004);
      if (kind == ${STUFF.timbered}) {
        paint = vec3(0.32, 0.28, 0.22) * (0.75 + 0.3 * noise(q * 30.0 + seed));
        vec2 cell = vec2(0.064, 0.083);
        vec2 g = vec2(q.x / cell.x + 0.5, q.y / cell.y);
        vec2 e = (0.5 - abs(fract(g) - 0.5)) * cell;
        float slant = abs(fract(g.x) - fract(g.y)) * 0.045;
        float beam = min(min(e.x, e.y), hash(floor(g) + seed) < 0.22 ? slant : 1.0);
        beam = min(beam, abs(half_ - abs(q.x)));
        paint = mix(vec3(0.035, 0.022, 0.016), paint, smoothstep(0.0042 - w, 0.0042 + w, beam));
      }
      // Storeys of windows, all the way up into the gable
      float cols = max(1.0, floor((2.0 * half_ - 0.03) / 0.068));
      vec2 cell = vec2(2.0 * half_ / (cols + 0.35), 0.092);
      vec2 g = vec2(q.x / cell.x + 0.5 * mod(cols, 2.0) + 40.0, (q.y - 0.016) / cell.y);
      vec2 id = floor(g);
      vec2 c = (fract(g) - 0.5) * cell;
      vec2 mid = vec2((id.x + 0.5 - 0.5 * mod(cols, 2.0) - 40.0) * cell.x, (id.y + 0.5) * cell.y + 0.016);
      float room = mid.y < eaves - 0.02 ? half_ : half_ * (1.0 - (mid.y + 0.028 - eaves) / max(rise, 1e-3));
      vec2 size = vec2(0.0145, id.y < 0.5 ? 0.026 : 0.0235);
      bool dormer = half_ < 0.04 && eaves < 0.06;
      if (dormer) { c = q - vec2(0.0, 0.03); size = vec2(0.016, 0.018); room = 1.0; mid = vec2(0.0); }
      float fits = step(abs(mid.x) + size.x + 0.008, room) * (dormer ? 1.0 : step(mid.y + size.y, eaves + rise));
      vec2 name = id + seed * 17.0;
      bool door = !dormer && id.y < 0.5 && rise > 0.0 && abs(mid.x) < cell.x * 0.75 && hash(vec2(seed, id.x)) < 0.6;
      if (door) {
        float leaf = box(c + vec2(0.0, 0.012), vec2(0.016, 0.034), w) * fits;
        paint = mix(paint, vec3(0.05, 0.035, 0.025) * (0.6 + 0.8 * step(0.002, abs(c.x))), leaf);
        float fan = box(c - vec2(0.0, 0.0165), vec2(0.0125, 0.0035), w) * fits;
        own += candle(0.4) * fan * step(hash(name + 2.0), 0.6) * 1.1 * uFade;
      } else if (fits > 0.5) {
        float hole;
        vec3 panes = windowGlass(c, size, w, vec2(2.0, 3.0), hole);
        float frame = box(c, size + 0.0042, w) - hole;
        paint = mix(paint, vec3(0.42, 0.38, 0.32), frame * 0.8);
        float awake = hash(name + 5.3);
        // They go out one after another, as their light leaves for the graph
        float on = step(awake, 0.34 + 0.4 * uFeast * smoothstep(0.0, 1.0, uSpread - length(p.xz) * 0.12)) * smoothstep(0.0, 0.12, uFade * 1.12 - 0.9 * hash(name + 8.8));
        float curtain = 0.62 + 0.38 * smoothstep(0.35, 0.9, abs(c.x) / size.x);
        float glow = exp(-dot(c - vec2(0.004 * (awake * 6.0 - 1.0), -0.008), c - vec2(0.004 * (awake * 6.0 - 1.0), -0.008)) / 0.00028);
        float flick = 1.0 + 0.09 * sin(uTime * (3.0 + 4.0 * awake) + awake * 90.0);
        vec3 light = candle(hash(name + 1.7)) * (0.35 + 1.15 * glow) * curtain * flick * (0.5 + 1.0 * hash(name + 4.4));
        paint = mix(paint, vec3(0.012, 0.016, 0.026), hole);
        own += light * panes * hole * on * 1.25;
        // Shutters stand open beside some of them
        float leaf = box(vec2(abs(c.x) - size.x - 0.0082, c.y), vec2(0.0045, size.y), w) * step(hash(vec2(seed, 6.0)), 0.5) * step(abs(mid.x) + 0.03, room);
        paint = mix(paint, mix(vec3(0.03, 0.06, 0.05), vec3(0.09, 0.03, 0.02), step(0.5, hash(vec2(seed, 2.0)))), leaf);
        snow = max(snow, box(c + vec2(0.0, size.y + 0.0035), vec2(size.x + 0.004, 0.0028), w));
      }
      snow = max(snow, smoothstep(0.018, 0.0, q.y + 0.02 * noise(q.xx * 40.0) - 0.004) * step(0.06, eaves));
      if (rise > 0.0 && abs(n.y) < 0.2 && !dormer) snow = max(snow, box(vec2(0.0, q.y - eaves + 0.004), vec2(1.0, 0.0022), w) * step(0.5, hash(vec2(seed, 12.0))));
    } else if (${is('gothic', 'brick', 'clock')}) {
      vec2 q = vUv2;
      vec2 b = vec2(q.x + p.x * 0.0, p.y) / vec2(0.016, 0.0065);
      b.x += 0.5 * mod(floor(b.y), 2.0);
      vec2 e = abs(fract(b) - 0.5);
      float joint = max(smoothstep(0.42, 0.48, e.x), smoothstep(0.36, 0.46, e.y)) * clamp(0.003 / px, 0.0, 1.0);
      paint = vec3(0.17, 0.062, 0.04) * (0.72 + 0.4 * fbm(vec2(q.x, p.y) * 14.0)) * (0.8 + 0.4 * hash(floor(b)) * clamp(0.004 / px, 0.0, 1.0));
      paint = mix(paint, vec3(0.2, 0.18, 0.16), joint * 0.6);
      float w = max(px * 0.55, 0.0004);
      if (kind == ${STUFF.gothic}) {
        float half_ = vWall.x, eaves = vWall.y;
        // Tall pointed windows between the buttresses, one or two rows of them
        float rowsOf = eaves > 0.55 ? 3.0 : 1.0;
        float tall = eaves / rowsOf;
        float cols = max(1.0, floor(half_ * 2.0 / 0.135));
        vec2 cell = vec2(2.0 * half_ / cols, tall);
        vec2 g = vec2((q.x + half_) / cell.x, q.y / tall);
        vec2 id = floor(g);
        vec2 c = (fract(g) - vec2(0.5, 0.0)) * cell;
        float wide = min(0.026, cell.x * 0.3), low = tall * 0.24, spring = tall * 0.62;
        float arch = c.y < spring ? abs(c.x) - wide : length(vec2(abs(c.x) + wide * 0.8, c.y - spring)) - wide * 1.8;
        float in_ = (1.0 - smoothstep(-w, w, arch)) * smoothstep(low - w, low + w, c.y);
        float edge = (1.0 - smoothstep(0.006 - w, 0.006 + w, arch)) * smoothstep(low - 0.006 - w, low - 0.006 + w, c.y) - in_;
        float mull = smoothstep(0.0012 + w, 0.0012 - w, abs(c.x)) + smoothstep(0.001 + w, 0.001 - w, abs(length(vec2(abs(c.x) - wide * 0.5, c.y - spring * 0.98)) - wide * 0.42));
        mull = max(mull, smoothstep(0.0008 + w, 0.0008 - w, abs(fract(c.y / 0.02) - 0.5) * 0.02));
        float pane = hash(floor(vec2(c.x / 0.0085, c.y / 0.012)) + id * 9.0 + floor(seed));
        // Stained glass, lit from inside
        vec3 glass = pane < 0.5 ? vec3(1.0, 0.5, 0.13) : pane < 0.7 ? vec3(0.9, 0.16, 0.05) : pane < 0.85 ? vec3(0.16, 0.3, 0.85) : vec3(1.0, 0.72, 0.3);
        glass = mix(glass, vec3(1.0, 0.46, 0.13), 0.35);
        float lit = (vWall.w < 4.5 ? 1.0 : id.y < 0.5 ? 0.0 : step(0.45, hash(id + seed))) * smoothstep(0.1, 0.8, uFade);
        float inside = 0.4 + 0.9 * exp(-pow((c.y - low) / (tall * 0.3), 2.0));
        paint = mix(paint, vec3(0.012, 0.014, 0.022), in_);
        paint = mix(paint, vec3(0.3, 0.27, 0.23), max(0.0, edge));
        own += glass * in_ * (1.0 - clamp(mull, 0.0, 1.0) * clamp(0.0035 / w, 0.15, 0.95)) * lit * inside * 0.75;
        snow = max(snow, box(c - vec2(0.0, low - 0.006), vec2(wide + 0.006, 0.003), w));
      }
      if (kind == ${STUFF.clock}) {
        float r = length(q);
        float ring = smoothstep(0.06, 0.02, abs(r - 0.9)) + smoothstep(0.03, 0.01, abs(q.x - 0.25 * q.y)) * step(0.0, q.y) * step(r, 0.7) + smoothstep(0.04, 0.015, abs(q.y + 0.4 * q.x)) * step(0.0, q.x) * step(r, 0.5);
        paint = mix(vec3(0.02, 0.03, 0.05), vec3(0.6, 0.42, 0.16), clamp(ring, 0.0, 1.0));
        own += vec3(1.0, 0.6, 0.2) * clamp(ring, 0.0, 1.0) * 0.12 * uFade;
      }
      snow = max(snow, smoothstep(0.3, 0.6, n.y) * 0.95);
    } else if (${is('stone')}) {
      vec2 q = vec2(abs(n.x) > 0.7 ? p.z : p.x, p.y);
      vec2 b = q / vec2(0.044, 0.02);
      b.x += 0.5 * mod(floor(b.y), 2.0) + 0.2 * hash(vec2(floor(b.y), 1.0));
      vec2 e = abs(fract(b) - 0.5);
      float joint = max(smoothstep(0.44, 0.49, e.x), smoothstep(0.4, 0.48, e.y)) * clamp(0.006 / px, 0.0, 1.0);
      paint = vec3(0.115, 0.108, 0.1) * (0.55 + 0.75 * hash(floor(b))) * (0.7 + 0.6 * fbm(q * 40.0));
      paint = mix(paint, vec3(0.03), joint * 0.7);
      paint *= mix(0.35, 1.0, smoothstep(0.0, 0.035, p.y)); // wet at the waterline
      snow = smoothstep(0.4, 0.8, n.y);
    } else if (${is('wood', 'bark')}) {
      float grain = noise(vec2(dot(p, vec3(9.0, 60.0, 9.0)), dot(p, vec3(120.0, 8.0, 90.0))));
      paint = vec3(0.075, 0.048, 0.032) * (0.6 + 0.8 * grain);
      if (kind == ${STUFF.bark}) paint = vec3(0.035, 0.03, 0.03);
      snow = smoothstep(0.45, 0.8, n.y + 0.3 * (noise(p.xz * 60.0) - 0.5)) * (kind == ${STUFF.bark} ? 0.9 : 0.8);
    } else if (${is('snow')}) {
      snow = 1.0;
    } else if (${is('iron')}) {
      paint = vec3(0.012);
    } else if (${is('cloak')}) {
      float weave = 0.8 + 0.4 * noise(vec2(atan(n.x, n.z) * 30.0, p.y * 900.0));
      paint = vec3(0.075, 0.016, 0.018) * weave;
      snow = smoothstep(0.55, 0.95, n.y) * 0.5 * smoothstep(0.35, 0.6, noise(p.xz * 300.0));
      wrap = 0.6;
    } else if (${is('lamp')}) {
      float on = step(uLit[tag].x - 0.001, vUv2.x) * step(vUv2.x, uLit[tag].y + 0.001) * step(uLit[tag].x + 1e-4, uLit[tag].y);
      own = vec3(1.0, 0.5, 0.16) * (0.5 + 1.5 * (1.0 - abs(vUv2.y - 0.45))) * on * 2.6 * smoothstep(0.15, 0.7, uFade);
      own += vec3(0.25, 0.4, 0.75) * 0.5 * step(abs(float(tag) - uHover), 0.1) * (1.0 - on) * uFade;
      paint = vec3(0.02, 0.028, 0.045);
    } else if (${is('streetlamp')}) {
      own = vec3(1.0, 0.5, 0.17) * 2.1 * uFade * uFade;
    } else if (${is('flame')}) {
      own = vec3(1.0, 0.5, 0.17) * 3.4 * uFlameOn;
    }

    float close = smoothstep(4.5, 1.2, distance(uEye, p));
    if (snow > 0.01) {
      wrap = max(wrap, snow);
      // Drifts, then the grain of the snow itself
      float lie = step(0.6, n.y);
      vec2 q = p.xz;
      float e = 0.004;
      if (${is('ground')}) {
        float h = fbm(q * 5.0), hx = fbm((q + vec2(0.02, 0.0)) * 5.0), hz = fbm((q + vec2(0.0, 0.02)) * 5.0);
        n = normalize(n + vec3(h - hx, 0.0, h - hz) * 2.2 * snow);
      }
      if (close > 0.0) {
        float h = fbm(q * 90.0), hx = fbm((q + vec2(e, 0.0)) * 90.0), hz = fbm((q + vec2(0.0, e)) * 90.0);
        n = normalize(n + vec3(h - hx, 0.0, h - hz) * 1.1 * close * snow * lie);
      }
    }
    vec3 light = lightOn(p, n, wrap);
    vec3 white = vec3(0.86, 0.9, 0.97);
    vec3 c = light * mix(paint, white, clamp(snow, 0.0, 1.0));
    // Single flakes that catch the lantern
    if (snow > 0.5 && close > 0.0) {
      vec2 cell = floor(p.xz * 700.0 + p.y * 500.0);
      vec3 facet = normalize(vec3(hash2(cell) - 0.5, 0.45).xzy);
      vec3 half_ = normalize(toEye + normalize(uFlame - p));
      c += light * vec3(1.0, 0.8, 0.6) * 9.0 * close * pow(max(0.0, dot(facet, half_)), 140.0) * step(0.86, hash(cell + 5.0));
    }
    if (${is('cloak')}) c += light * vec3(0.5, 0.2, 0.12) * 0.25 * pow(1.0 - max(0.0, dot(n, toEye)), 3.0);
    c += own * (1.0 + 0.35 * uFeast);
    c = night(c, p);
    gl_FragColor = vec4(c, distance(uEye, p));
  }
`;

export const WATER_VERTEX = /* glsl */ `
  varying vec3 vPlace;
  void main() {
    vPlace = position;
    gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
  }
`;

export const WATER_FRAGMENT = /* glsl */ `
  precision highp float;
  uniform sampler2D uPlan;
  uniform sampler2D uMirrorMap;
  uniform vec2 uPixels;
  uniform float uTime;
  uniform float uNear;
  varying vec3 vPlace;
  ${NOISE}
  ${LIGHT}
  /** Broken plates of ice: distance to the edge of the plate, and its name */
  vec3 plates(vec2 p) {
    vec2 i = floor(p), u = fract(p);
    float a = 9.0, b = 9.0;
    vec2 id = vec2(0.0);
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
      vec2 o = vec2(float(x), float(y));
      vec2 r = o + 0.15 + 0.7 * hash2(i + o) - u;
      float d = dot(r, r);
      if (d < a) { b = a; a = d; id = i + o; } else if (d < b) b = d;
    }
    return vec3((sqrt(b) - sqrt(a)) * 0.5, id);
  }
  float swell(vec2 p) {
    float t = uTime;
    return noise(p * vec2(5.0, 9.0) + vec2(0.35 * t, 0.12 * t)) + 0.5 * noise(p * vec2(11.0, 21.0) + vec2(0.6 * t, -0.2 * t)) + 0.22 * noise(p * vec2(30.0, 52.0) + vec2(1.1 * t, 0.4 * t));
  }
  void main() {
    vec3 p = vPlace;
    float off = -texture2D(uPlan, onPlan(p.xz)).r; // distance from land
    vec3 toEye = normalize(uEye - p);
    float away = distance(uEye, p);
    float px = length(fwidth(p.xz));

    float e = 0.012;
    float s0 = swell(p.xz);
    vec2 tilt = vec2(s0 - swell(p.xz + vec2(e, 0.0)), s0 - swell(p.xz + vec2(0.0, e))) / e;
    tilt *= mix(0.0026, 0.0011, smoothstep(2.0, 9.0, away));

    // The picture in the water, drawn out a little downwards as real ripples do
    vec2 at = gl_FragCoord.xy / uPixels;
    vec2 push = vec2(tilt.x * 0.35, tilt.y * 1.2);
    vec3 seenIn = vec3(0.0);
    float sum = 0.0;
    for (int i = 0; i < 11; i++) {
      float k = (float(i) - 5.0) / 5.0;
      float w = exp(-k * k * 1.6);
      vec2 q = at + push + vec2(0.0, k * 0.0055 * (0.5 + noise(p.xz * 40.0)));
      seenIn += w * texture2D(uMirrorMap, clamp(q, 0.001, 0.999)).rgb;
      sum += w;
    }
    seenIn /= sum;
    float grazing = pow(1.0 - max(0.0, toEye.y), 3.0);
    vec3 c = vec3(0.0012, 0.0026, 0.0062) * mix(0.4, 1.0, uFade) + seenIn * mix(1.0, 1.15, grazing);
    vec3 n = normalize(vec3(tilt.x * 6.0, 1.0, tilt.y * 6.0));
    float glint = pow(max(0.0, dot(n, normalize(uMoon + toEye))), 260.0);
    c += vec3(0.35, 0.5, 0.85) * glint * 0.07 * uFade;

    // Ice along the banks, then loose plates, then open water
    float wild = fbm(p.xz * 3.1) - 0.45;
    vec2 q = p.xz * 9.0 + 0.6 * vec2(noise(p.xz * 7.0), noise(p.zx * 7.0));
    vec3 plate = plates(q);
    float w = max(px * 9.0 * 0.6, 0.012);
    float reachOut = 0.09 + 0.22 * wild;
    float shelf = smoothstep(px, -px, off - reachOut);
    vec2 mid = (plate.yz + 0.5) / 9.0;
    float offMid = off + (hash(plate.yz) - 0.5) * 0.16;
    float loose = step(offMid, 0.15 + 0.3 * wild) * smoothstep(0.05 - w, 0.05 + w, plate.x);
    // A few plates come down the middle of the river
    vec2 d = p.xz * 5.2 + vec2(uTime * 0.09, 0.0) + 0.5 * vec2(noise(p.xz * 6.0 + vec2(uTime * 0.1, 0.0)), 0.0);
    vec3 floe = plates(d);
    float wf = max(px * 5.2 * 0.6, 0.012);
    float adrift = step(hash(floe.yz + 3.0), 0.045) * smoothstep(0.1 - wf, 0.1 + wf, floe.x) * smoothstep(0.05, 0.14, off);
    float ice = max(shelf, max(loose, adrift));
    if (ice > 0.003) {
      vec3 up = normalize(vec3(noise(p.xz * 30.0) - 0.5, 5.0, noise(p.zx * 30.0) - 0.5));
      float dust = smoothstep(0.32, 0.6, fbm(p.xz * 11.0 + 2.0) + 0.24 * hash(plate.yz));
      vec3 light = lightOn(vec3(p.x, 0.006, p.z), up, 0.6);
      vec3 body = light * mix(vec3(0.16, 0.24, 0.3), vec3(0.82, 0.88, 0.96), dust);
      body += seenIn * 0.18 * (1.0 - dust);
      float rim = smoothstep(0.05, 0.0, min(plate.x, 1.0)) * (1.0 - shelf);
      body += light * rim * 0.3;
      c = mix(c, body, ice);
    }
    c = night(c, p);
    gl_FragColor = vec4(c, away);
  }
`;

/** Light of one street lamp or window on the snow around it, with the shadows of the houses */
export const SPLAT_VERTEX = /* glsl */ `
  attribute vec4 aLamp; // where, and how far it reaches
  attribute vec2 aForce;
  varying vec2 vAt;
  flat varying vec4 vLamp;
  flat varying vec2 vForce;
  void main() {
    vAt = aLamp.xz + position.xy * aLamp.w;
    vLamp = aLamp;
    vForce = aForce;
    gl_Position = vec4(vAt / ${f(REACH)}, 0.0, 1.0);
  }
`;
export const SPLAT_FRAGMENT = /* glsl */ `
  precision highp float;
  uniform sampler2D uHeights;
  varying vec2 vAt;
  flat varying vec4 vLamp;
  flat varying vec2 vForce;
  void main() {
    vec3 p = vec3(vAt.x, ${f(QUAY + 0.004)}, vAt.y);
    vec3 d = vLamp.xyz - p;
    float l = length(d.xz) / vLamp.w;
    if (l > 1.0) discard;
    float clear = 1.0;
    for (int i = 1; i < 24; i++) {
      vec3 q = p + d * (float(i) / 25.0);
      float h = texture2D(uHeights, q.xz / ${f(2 * REACH)} + 0.5).r;
      if (float(i) < 22.0 || vForce.y > 0.5) clear = min(clear, 1.0 - smoothstep(0.0, 0.03, h - q.y));
    }
    float bright = vForce.x * 0.011 * (d.y + 0.03) / pow(dot(d, d) + 0.004, 1.5) * d.y * 3.2 * (1.0 - l * l);
    gl_FragColor = vec4(vec3(1.0, 0.45, 0.12) * bright * mix(0.12, 1.0, clear) * 1.5, 1.0);
  }
`;

/** From above and from the moon: heights, and depths */
export const HEIGHT_FRAGMENT = /* glsl */ `
  varying vec3 vPlace;
  void main() { gl_FragColor = vec4(vPlace.y, 0.0, 0.0, 1.0); }
`;
export const DEPTH_FRAGMENT = /* glsl */ `
  varying vec3 vPlace;
  void main() { gl_FragColor = vec4(gl_FragCoord.z, 0.0, 0.0, 1.0); }
`;
export const PLACE_VERTEX = /* glsl */ `
  varying vec3 vPlace;
  void main() {
    vec4 p = modelMatrix * vec4(position, 1.0);
    vPlace = p.xyz;
    gl_Position = projectionMatrix * viewMatrix * p;
  }
`;

/** Points of light: lamps, the lantern, embers from the windows, and lanterns on the river */
export const SPARK_VERTEX = /* glsl */ `
  attribute vec4 aFrom;   // where it is in the city, and which land or bridge it belongs to
  attribute vec4 aTo;     // where it goes in the graph, and how far along its bridge it is
  attribute vec4 aLook;   // a random number, its size, its sort
  uniform float uMirror;
  uniform float uRise;    // 0 in the city, 1 in the graph
  uniform float uFade;
  uniform float uTime;
  uniform float uFlameOn;
  uniform vec3 uFlame;
  uniform float uScale;   // pixels per unit at distance 1
  uniform float uNear;
  uniform vec2 uLit[${N}];
  uniform float uThere[${N}];
  uniform float uPulse[4];
  uniform float uFeast;
  uniform float uSpread;
  uniform vec3 uStrollers[${STROLLERS}];
  varying vec4 vTint;
  varying float vSort;
  varying float vSize;
  float ease(float t) { t = clamp(t, 0.0, 1.0); return t * t * (3.0 - 2.0 * t); }
  void main() {
    int tag = int(aFrom.w + 0.5);
    float r = aLook.x;
    float size = aLook.y;
    vSort = aLook.z;
    vec3 p = aFrom.xyz;
    vec3 tint = vec3(1.0, 0.5, 0.17);
    float bright = 1.0;
    if (vSort < 0.5) {          // a street lamp
      bright = 0.42 * uFade * uFade;
    } else if (vSort < 1.5) {   // a lamp on a bridge, which becomes a bead on its thread
      float k = ease((uRise - 0.12 - 0.3 * abs(aTo.w - 0.5)) / 0.6);
      float on = step(uLit[tag].x - 0.001, aTo.w) * step(aTo.w, uLit[tag].y + 0.001) * step(uLit[tag].x + 1e-4, uLit[tag].y);
      p = mix(p, aTo.xyz, k);
      tint = mix(vec3(0.62, 0.78, 1.0), vec3(1.0, 0.52, 0.18), on);
      bright = mix(0.85 * on, 0.75 + 0.5 * on, k) * uThere[tag];
      size = mix(size, size * 1.15, k);
    } else if (vSort < 2.5) {   // an ember from a window, on its way to the light of its land
      float k = ease((uRise - 0.42 * r) / 0.55);
      float a = r * 91.0 + uTime * (0.25 + 0.5 * fract(r * 7.0)), b = r * 517.0 + 0.3 * sin(uTime * 0.4 + r * 40.0);
      float far = aTo.w * (1.0 + 0.55 * uPulse[tag]);
      vec3 round_ = vec3(cos(a) * cos(b), sin(b), sin(a) * cos(b)) * far;
      vec3 to = aTo.xyz + round_;
      float up = sin(3.14159 * k);
      p = mix(p, to, k) + vec3(0.12 * sin(k * 9.0 + r * 30.0) * up, 0.25 * up, 0.12 * cos(k * 7.0 + r * 50.0) * up);
      tint = mix(vec3(1.0, 0.45, 0.13), vec3(1.0, 0.68, 0.36), fract(r * 13.0));
      bright = ease(k * 9.0) * (0.55 + 0.45 * sin(uTime * (1.0 + 3.0 * fract(r * 5.0)) + r * 60.0)) * mix(1.6, 1.05 + 0.9 * uPulse[tag], k);
    } else if (vSort < 3.5) {   // the heart of each light
      float k = ease((uRise - 0.45) / 0.55);
      p = aTo.xyz;
      bright = k * (0.95 + 0.7 * uPulse[tag]);
      size *= 0.6 + 0.4 * k;
      tint = vec3(1.0, 0.62, 0.28);
    } else if (vSort < 4.5) {   // the walker's lantern
      p = uFlame;
      bright = uFlameOn * mix(0.75, 1.7, uRise) * (1.0 + 0.05 * sin(uTime * 11.0) + 0.04 * sin(uTime * 17.3));
      size *= mix(2.6, 1.0, uNear) * mix(1.0, 0.95, uRise);
      bright *= mix(1.5, 1.0, max(uNear, uRise));
      tint = mix(vec3(1.0, 0.52, 0.19), vec3(1.0, 0.74, 0.44), uRise);
    } else if (vSort < 5.5) {   // a paper lantern going down the river
      float x = 9.5 - mod(aFrom.x * 19.0 + uTime * 0.06, 19.0);
      float z = mix(2.1, 2.32, smoothstep(-0.3, 1.5, x)) * mix(1.0, 0.5, smoothstep(-4.4, -7.0, x));
      p = vec3(x, 0.028 + 0.003 * sin(uTime * 1.3 + r * 50.0), aFrom.z * z + aFrom.y * mix(0.33, 0.9, smoothstep(-4.8, -7.0, x)) + 0.03 * sin(uTime * 0.2 + r * 30.0));
      bright = uFeast * uFade * smoothstep(0.0, 0.8, uSpread - length(p) - 0.5 * r) * (0.85 + 0.15 * sin(uTime * 5.0 + r * 60.0)) * smoothstep(9.4, 8.0, abs(x));
      tint = mix(vec3(1.0, 0.42, 0.12), vec3(1.0, 0.62, 0.26), r);
    } else {                    // somebody else's lantern
      p = uStrollers[tag];
      bright = 0.3 * uFade;
    }
    if (uMirror > 0.5) p.y = -p.y;
    vec4 v = viewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * v;
    float wide = min(480.0, size * uScale / -v.z);
    // Tiny ones keep their light but never shrink below a pixel or so
    vSize = max(wide, 2.4);
    gl_PointSize = vSize;
    vTint = vec4(tint * bright * min(1.0, wide * wide / 5.76 + 0.25), 1.0);
    if (bright < 0.004) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  }
`;
export const SPARK_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec4 vTint;
  varying float vSort;
  varying float vSize;
  void main() {
    vec2 q = gl_PointCoord * 2.0 - 1.0;
    float r = length(q);
    if (r > 1.0) discard;
    float soft = 1.0 - r;
    float glow = vSort > 1.5 && vSort < 2.5 ? soft * soft * 1.6
      : vSort > 0.5 && vSort < 1.5 ? 0.16 * soft * soft + 1.2 * exp(-r * r * 38.0)
      : vSort > 4.5 && vSort < 5.5 ? 0.25 * soft * soft * soft + 1.5 * (1.0 - smoothstep(0.16, 0.24, max(abs(q.x), abs(q.y) * 0.8))) * (0.75 - 0.9 * q.y * -1.0)
      : 0.13 * soft * soft * soft + 0.05 * soft / (r * 9.0 + 0.25) + 1.9 * exp(-r * r * 190.0);
    gl_FragColor = vec4(vTint.rgb * glow, 0.0);
  }
`;

/** The seven bridges as threads of light */
export const THREAD_VERTEX = /* glsl */ `
  attribute vec3 aFrom;
  attribute vec3 aFromNext;
  attribute vec3 aToNext;
  attribute vec4 aAlong;  // how far along, which side, which bridge, which of its strands
  uniform float uMirror;
  uniform float uRise;
  uniform float uTime;
  uniform vec2 uPixels;
  uniform float uFine;
  uniform vec2 uLit[${N}];
  uniform float uThere[${N}];
  varying vec3 vTint;
  varying float vSide;
  varying float vHalf;
  float ease(float t) { t = clamp(t, 0.0, 1.0); return t * t * (3.0 - 2.0 * t); }
  vec4 seen(vec3 p) { if (uMirror > 0.5) p.y = -p.y; return projectionMatrix * viewMatrix * vec4(p, 1.0); }
  void main() {
    int tag = int(aAlong.z + 0.5);
    float t = aAlong.x, s = aAlong.w;
    float k = ease((uRise - 0.12 - 0.3 * abs(t - 0.5)) / 0.6);
    // The strands of one thread twist round each other and part a little in the middle
    float a = t * 15.0 + s * 2.0944 + uTime * 0.25;
    vec3 o = vec3(cos(a), sin(a), sin(a + 1.2)) * 0.034 * sin(3.14159 * t) * k * step(0.5, s);
    vec4 p = seen(mix(aFrom, position, k) + o), q = seen(mix(aFromNext, aToNext, k) + o);
    vec2 d = normalize((q.xy / q.w - p.xy / p.w) * uPixels + 1e-6);
    float wide = (s < 0.5 ? 1.15 : 0.8) * uFine;
    vHalf = wide * 0.5 + 1.0;
    vSide = aAlong.y * vHalf;
    p.xy += vec2(-d.y, d.x) * vSide * 2.0 / uPixels * p.w;
    gl_Position = p;
    float on = step(uLit[tag].x - 0.001, t) * step(t, uLit[tag].y + 0.001) * step(uLit[tag].x + 1e-4, uLit[tag].y);
    float glint = pow(0.5 + 0.5 * sin(t * 40.0 - uTime * 1.6 + float(tag) * 2.0 + s), 12.0);
    vec3 tint = mix(vec3(0.46, 0.6, 0.9) * 0.62, vec3(1.0, 0.47, 0.15) * 1.15, on);
    float ends = smoothstep(0.0, 0.05, t) * smoothstep(1.0, 0.95, t);
    vTint = tint * (s < 0.5 ? 0.8 : 0.34 + 0.6 * glint) * (0.4 + 0.6 * ends) * k * uThere[tag];
    vHalf = wide * 0.5;
  }
`;
export const THREAD_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec3 vTint;
  varying float vSide;
  varying float vHalf;
  void main() {
    float a = clamp(vHalf + 0.5 - abs(vSide), 0.0, 1.0);
    gl_FragColor = vec4(vTint * a, 0.0);
  }
`;

/** The picture as a lens sees it: sharp at one distance, and discs of light in front and behind */
export const LENS_FRAGMENT = /* glsl */ `
  precision highp float;
  uniform sampler2D uPicture;
  uniform vec2 uPixels;
  uniform float uFocus;
  uniform float uOpen;   // size of the lens
  uniform float uMost;   // widest disc, in pixels
  uniform float uShow;
  uniform vec4 uWords;
  varying vec2 vUv;
  float blur(float d) { return clamp(abs(1.0 / uFocus - 1.0 / max(d, 0.05)) * uOpen, 0.0, 1.0) * uMost; }
  void main() {
    vec4 mid = texture2D(uPicture, vUv);
    float here = blur(mid.a);
    vec3 sum = mid.rgb;
    float n = 1.0;
    float r = 0.6;
    float step_ = 0.42 + uMost * 0.028;
    for (int i = 0; i < 110; i++) {
      if (r > uMost) break;
      float a = float(i) * 2.39996;
      vec4 s = texture2D(uPicture, vUv + vec2(cos(a), sin(a)) * r / uPixels);
      float size = blur(s.a);
      if (s.a > mid.a) size = clamp(size, 0.0, here * 2.0);
      float m = smoothstep(r - 0.5, r + 0.5, size);
      sum += mix(sum / n, s.rgb, m);
      n += 1.0;
      r += step_ / r;
    }
    vec3 c = sum / n;
    // Dark behind the words
    vec2 w = (vUv * 2.0 - 1.0 - uWords.xy) / uWords.zw;
    c *= 1.0 - 0.8 * exp(-pow(dot(w, w), 1.5) * 0.55);
    gl_FragColor = vec4(c * uShow, 1.0);
  }
`;
export const LENS_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

/** Snow in the air, between the eye and the city */
export const FLAKE_VERTEX = /* glsl */ `
  attribute vec4 aFlake;
  uniform float uTime;
  uniform vec3 uBox;      // the flakes fill a box round what is looked at
  uniform vec3 uMiddle;
  uniform float uScale;
  uniform float uFocus;
  uniform float uOpen;
  uniform float uMost;
  uniform vec2 uPixels;
  uniform float uFade;
  uniform vec3 uFlame;
  uniform float uFlameOn;
  uniform sampler2D uPicture;
  varying vec4 vTint;
  void main() {
    float w = aFlake.w;
    vec3 q = aFlake.xyz + vec3(0.02 * uTime + 0.05 * sin(uTime * 0.7 + w * 40.0) / uBox.x, -uTime * (0.10 + 0.07 * w) / uBox.y, 0.05 * cos(uTime * 0.5 + w * 70.0) / uBox.z);
    q = fract(q - uMiddle / uBox) - 0.5;
    vec3 p = uMiddle + q * uBox;
    vec4 v = viewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * v;
    float away = length(v.xyz);
    float disc = clamp(abs(1.0 / uFocus - 1.0 / away) * uOpen, 0.0, 1.0) * min(uMost, 6.5);
    float own = (0.0045 + 0.004 * w) * uScale / away;
    float size = sqrt(own * own + 4.0 * disc * disc + 1.6);
    vec2 uv = gl_Position.xy / gl_Position.w * 0.5 + 0.5;
    float behind = step(away, texture2D(uPicture, uv).a);
    float edge = (0.5 - abs(q.x)) * (0.5 - abs(q.y)) * (0.5 - abs(q.z));
    vec3 d = uFlame - p;
    vec3 tint = vec3(0.11, 0.17, 0.32) * mix(0.3, 1.0, uFade) + vec3(1.0, 0.5, 0.18) * min(3.0, uFlameOn * 0.02 / (dot(d, d) + 0.003));
    vTint = vec4(tint * min(1.2, own * own * 2.4 / (size * size) + 0.03) * smoothstep(0.0, 0.02, edge) * behind, 1.0);
    gl_PointSize = size;
    if (p.y < 0.02 || away < 0.25) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  }
`;
export const FLAKE_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec4 vTint;
  void main() {
    float r = length(gl_PointCoord * 2.0 - 1.0);
    gl_FragColor = vec4(vTint.rgb * smoothstep(1.0, 0.6, r), 0.0);
  }
`;
