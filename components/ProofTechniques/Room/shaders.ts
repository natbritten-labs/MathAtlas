import { CORNER, TILE } from '@/lib/proofs/dominoes';

const num = (v: number) => v.toFixed(5);
/** Rows whose state is kept one by one. Farther ones are never reached. */
export const ROWS = 4096;
/** The table of distant views: directions across, heights down, and eight panels below each other */
export const TABLE = { across: 48, down: 24, panels: 8 };

/** The arcade round the court, in places of the field: one bay is a round arch `hole` to each side of its middle. The near corner is left open, `open` bays each way. */
export const COURT = { high: 24, bay: 13, hole: 5.1, spring: 12.6, thick: 3.4, near: 26, open: 5 };

const SKY = /* glsl */ `
  uniform vec3 uSun;
  /** The light of the sky from a direction: a clear dawn, apricot round the sun and turquoise away from it */
  vec3 air(vec3 d) {
    float h = max(d.y, 0.0);
    float c = dot(normalize(d.xz + 1e-5), normalize(uSun.xz));
    float near = 0.5 + 0.5 * c;
    float toward = near * near * near;
    vec3 low = mix(vec3(0.62, 0.98, 1.02), vec3(2.70, 1.36, 0.58), toward);
    vec3 middle = mix(vec3(0.13, 0.44, 0.74), vec3(0.40, 0.60, 0.80), toward);
    vec3 high = vec3(0.030, 0.105, 0.270);
    vec3 sky = mix(low, middle, 1.0 - exp(-h * 19.0));
    sky = mix(sky, high, smoothstep(0.10, 0.80, h));
    float off = acos(clamp(dot(d, uSun), -1.0, 1.0));
    return sky + vec3(1.0, 0.60, 0.28) * (0.95 * exp(-off * 6.5) + 0.25 * exp(-off * 2.2));
  }
  /** Which way the court is turned (cosine, sine), and how far off its far sides are */
  uniform vec3 uCourt;
  const float C_HIGH = ${num(COURT.high)}, C_BAY = ${num(COURT.bay)}, C_HOLE = ${num(COURT.hole)}, C_SPRING = ${num(COURT.spring)}, C_NEAR = ${num(COURT.near)};
  vec2 inCourt(vec2 p) { return vec2(p.x * uCourt.x + p.y * uCourt.y, p.y * uCourt.x - p.x * uCourt.y); }
  /** How much of the arcade stands at a place s along it and y up */
  float stone0(float s, float y, float w) {
    float x = mod(s, C_BAY) - 0.5 * C_BAY;
    float off = (y < C_SPRING ? abs(x) : length(vec2(x, y - C_SPRING))) - C_HOLE;
    return smoothstep(-w, w, off) * (1.0 - smoothstep(-w, w, y - C_HIGH));
  }
  /** The sun as the arcade lets it into the court */
  float arcade(vec3 p, float blur) {
    vec2 q = inCourt(p.xz), s = inCourt(uSun.xz);
    float light = 1.0;
    float t = (uCourt.z - q.x) / s.x;
    if (t > 0.0 && p.y + t * uSun.y < C_HIGH + 2.0) light -= stone0(uCourt.z - q.y - t * s.y, p.y + t * uSun.y, 0.05 + 0.004 * t + blur);
    t = (q.y + C_NEAR) / -s.y;
    if (t > 0.0 && p.y + t * uSun.y < C_HIGH + 2.0) light -= stone0(q.x + C_NEAR + t * s.x, p.y + t * uSun.y, 0.05 + 0.004 * t + blur) * step(${num(COURT.open * COURT.bay)}, q.x + C_NEAR + t * s.x);
    return 0.22 + 0.78 * max(light, 0.0);
  }
  /** What a polished thing at p shows in direction r: the sky, and the far sides of the court before it */
  vec3 beyond(vec3 p, vec3 r) {
    vec3 c = air(r);
    vec2 q = inCourt(p.xz), e = inCourt(r.xz);
    float a = e.x > 1e-3 ? (uCourt.z - q.x) / e.x : 1e6, b = e.y > 1e-3 ? (uCourt.z - q.y) / e.y : 1e6;
    float t = min(a, b);
    if (t > 0.0 && t < 3000.0) {
      float y = p.y + t * r.y;
      if (y < C_HIGH + 2.0) c = mix(c, a < b ? vec3(0.30, 0.38, 0.56) : vec3(1.05, 0.80, 0.62), 0.85 * stone0(uCourt.z - (a < b ? q.y + t * e.y : q.x + t * e.x), y, 0.6));
    }
    return c;
  }
`;

/** Where the dominoes are, and how they stop the light */
const FIELD = /* glsl */ `
  uniform float uPitch;
  uniform float uTriangle;
  uniform sampler2D uRow;
  const float TALL = ${num(TILE.tall)}, WIDE = ${num(TILE.wide)}, THICK = ${num(TILE.thick)}, FOOT = ${num(TILE.foot)};
  const float SIDE = ${num(CORNER.side)}, CFOOT = ${num(CORNER.foot)}, CUT = ${num(CORNER.cut)};
  const float R2 = 0.70710678;
  #ifdef ALIKE
    uniform vec4 uAlike;
    vec4 rowAt(float n) { return uAlike; }
  #else
    vec4 rowAt(float n) { return n < 0.0 ? vec4(0.0, 0.0, -9.0, 0.0) : texelFetch(uRow, ivec2(int(min(n, ${num(ROWS - 1)})), 0), 0); }
  #endif

  /** One line of arm dominoes after another along a, side by side along b */
  float arms(vec3 p, vec3 d, float soft, float blur, bool flip) {
    vec2 q = flip ? vec2(p.z, p.x) : vec2(p.x, p.z);
    vec2 e = flip ? vec2(d.z, d.x) : vec2(d.x, d.z);
    float way = e.x < 0.0 ? -1.0 : 1.0;
    float n = floor((q.x - FOOT) / uPitch);
    float light = 1.0;
    for (int k = 0; k < 9; k++) {
      vec4 row = rowAt(n);
      if (row.z > -1.1 && row.x < 1.52) {
        vec2 up = vec2(sin(row.x), cos(row.x));
        vec2 out2 = vec2(up.y, -up.x);
        vec2 from = vec2(q.x - n * uPitch - FOOT, p.y - row.z);
        float dn = dot(vec2(e.x, d.y), out2);
        if (abs(dn) < 0.03) dn = dn < 0.0 ? -0.03 : 0.03;
        float t = (-THICK * 0.5 - dot(from, out2)) / dn;
        if (t > 0.07) {
          if (p.y + t * d.y > 1.0 + row.z && row.x < 0.01) break;
          float r = dot(from + t * vec2(e.x, d.y), up);
          float side = q.y + t * e.y;
          float shift = uTriangle * 0.5 * (n + 1.0);
          float j = floor(side / uPitch + shift);
          #ifndef ALIKE
            j = clamp(j, 0.0, uTriangle > 0.5 ? n : n - 1.0);
          #endif
          float w = 0.5 * soft * t + blur;
          float dr = abs(r - TALL * 0.5) - TALL * 0.5 - 0.5 * THICK * min(abs(dot(vec2(e.x, d.y), up) / dn), 2.0);
          float db = abs(side - (j + 0.5 - shift) * uPitch) - WIDE * 0.5 - 0.5 * THICK * min(abs(e.y / dn), 2.0);
          float own = (1.0 - smoothstep(-w, w, dr)) * (1.0 - smoothstep(-w, w, db));
          #ifndef ALIKE
            if (uTriangle < 0.5 && n < 0.5) own = 0.0;
          #endif
          light *= 1.0 - own;
          if (light < 0.01) return 0.0;
        }
      }
      n += way;
    }
    return light;
  }
  /** The corner pieces, standing on their points along the diagonal */
  float corners(vec3 p, vec3 d, float soft, float blur) {
    float along = (p.x + p.z) * R2, side0 = (p.x - p.z) * R2;
    if (abs(side0) > 7.0) return 1.0;
    float da = (d.x + d.z) * R2, ds = (d.x - d.z) * R2;
    float gap = uPitch / R2;
    float first = CFOOT / R2 + CUT;
    float way = da < 0.0 ? -1.0 : 1.0;
    float n = floor((along - first) / gap);
    float light = 1.0;
    for (int k = 0; k < 6; k++) {
      vec4 row = rowAt(n);
      if (row.z > -1.5 && row.y < 1.52) {
        vec2 up = vec2(sin(row.y), cos(row.y));
        vec2 out2 = vec2(up.y, -up.x);
        vec2 from = vec2(along - n * gap - first, p.y - row.z);
        float dn = dot(vec2(da, d.y), out2);
        if (abs(dn) < 0.03) dn = dn < 0.0 ? -0.03 : 0.03;
        float t = (-THICK * 0.5 - dot(from, out2)) / dn;
        if (t > 0.07) {
          float r = dot(from + t * vec2(da, d.y), up) + CUT;
          float w = 0.5 * soft * t + blur;
          float off = (abs(side0 + t * ds) + abs(r - SIDE * R2) - SIDE * R2) * R2 - 0.5 * THICK * min(length(vec2(ds, dot(vec2(da, d.y), up))) / abs(dn), 2.0) * 0.8;
          light *= smoothstep(-w, w, off);
        }
      }
      n += way;
    }
    return light;
  }
  float clear(vec3 p, vec3 d, float soft, float blur) {
    float light = arms(p, d, soft, blur, false);
    #ifndef ALIKE
      if (uTriangle < 0.5 && light > 0.01) light *= arms(p, d, soft, blur, true) * corners(p, d, soft, blur);
    #endif
    return light;
  }
`;

const STUFF = /* glsl */ `
  uniform vec3 uLight;
  float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  /** Light from the whole sky on a surface that looks along n */
  vec3 dome(vec3 n) {
    vec3 flatSun = normalize(vec3(uSun.x, 0.0, uSun.z));
    return mix(vec3(0.120, 0.250, 0.500), vec3(0.44, 0.37, 0.34), 0.5 + 0.5 * dot(n, flatSun)) * (0.66 + 0.34 * n.y) + vec3(0.03, 0.07, 0.13) * max(n.y, 0.0);
  }
  /** The glaze on the back of a domino: two inks by turns, and gold on every tenth row */
  vec3 ink(float row, float luck) {
    vec3 c = mod(row, 2.0) < 0.5 ? vec3(0.010, 0.085, 0.290) : vec3(0.008, 0.215, 0.195);
    return c * (0.75 + 0.5 * luck);
  }
  #ifdef ALIKE
    vec3 mirror(vec3 p, vec3 r) { r.y = abs(r.y); return air(normalize(r)); }
  #else
    vec3 mirror(vec3 p, vec3 r) { r.y = abs(r.y); return beyond(p, normalize(r)); }
  #endif
  /** The floor, where a tile reflects it, and how much of it */
  vec4 below = vec4(0.0);
  /** Light leaving a point of a domino: what: 0 bare porcelain, 1 glaze, 2 gold */
  vec3 finishOf(vec3 p, vec3 n, vec3 v, float what, vec3 tint, float shade, float seen, float open) {
    float facing = max(dot(n, v), 0.0);
    float lit = max(dot(n, uSun), 0.0) * shade;
    vec3 r = reflect(-v, n);
    float f = pow(1.0 - facing, 5.0);
    vec3 bare = vec3(0.83, 0.81, 0.77);
    vec3 body = mix(bare, tint, step(0.5, what));
    if (what > 1.5) body = vec3(0.20, 0.105, 0.022);
    vec3 c = body * (uLight * lit + dome(n) * open);
    vec3 half0 = normalize(uSun + v);
    float nh = max(dot(n, half0), 0.0);
    // A standing tile shows the one in front of it: blue on the side away from the sun, warm on the other
    vec3 under = mix(vec3(0.060, 0.150, 0.330), vec3(0.34, 0.27, 0.22), smoothstep(-0.6, 0.7, dot(n, uSun))) * (0.35 + 0.65 * open);
    under = mix(under, vec3(0.045, 0.150, 0.330), smoothstep(0.5, 0.9, n.y));
    vec3 glass = mix(mix(under, mirror(p, r), seen), below.rgb, below.a);
    if (what < 0.5) c += (0.03 + 0.25 * f) * glass * open + uLight * shade * 0.10 * pow(nh, 40.0);
    else if (what < 1.5) c += (0.20 + 0.72 * f) * glass + uLight * shade * min(0.5 * pow(nh, 260.0) * (0.1 + 2.0 * f), 1.6) * step(0.0, dot(n, uSun));
    else c += vec3(1.0, 0.66, 0.27) * (0.62 + 0.38 * f) * mix(vec3(0.44, 0.34, 0.24), glass, 0.35 + 0.65 * seen) + vec3(1.0, 0.7, 0.34) * uLight * shade * 0.35 * pow(nh, 60.0);
    return c;
  }
  /** How much of the sky a place between the rows sees */
  float openness(vec3 p, float stands) { return 1.0 - stands * 0.72 * (1.0 - smoothstep(-0.1, TALL, p.y)); }
`;

/** The mean look of many dominoes, all standing or all fallen, from each direction */
export const TABLE_FRAGMENT = /* glsl */ `
  #define ALIKE
  precision highp float;
  ${SKY}${FIELD}${STUFF}
  varying vec2 vUv;
  uniform float uPanel;
  void main() {
    // Panels: standing or fallen, plain or gold, falling along u or along v
    bool fallen = mod(uPanel, 2.0) > 0.5, gold = mod(floor(uPanel / 2.0), 2.0) > 0.5, turned = uPanel > 3.5;
    float around = vUv.x * 6.2831853;
    float high = vUv.y * vUv.y;
    high = max(high, 0.004);
    vec3 d = vec3(cos(around) * sqrt(1.0 - high * high), -high, sin(around) * sqrt(1.0 - high * high));
    vec3 total = vec3(0.0);
    const float MANY = 64.0;
    for (float s = 0.0; s < MANY; s++) {
      vec3 o = vec3(fract(s * 0.754877666 + 0.3) * 2.0, 1.0, fract(s * 0.569840296 + 0.7)) * vec3(uPitch, 1.0, uPitch);
      // d is given on the field; the trace always falls along x
      vec3 e = turned ? d.zyx : d;
      float n = floor((o.x - FOOT) / uPitch), best = (o.y) / -e.y;
      vec3 normal = vec3(0, 1, 0);
      float what = -1.0, row = 0.0, mine = 0.0;
      vec2 up = vec2(sin(uAlike.x), cos(uAlike.x)), out2 = vec2(up.y, -up.x);
      float way = e.x < 0.0 ? -1.0 : 1.0;
      n -= way;
      for (int k = 0; k < 40; k++) {
        vec2 from = vec2(o.x - n * uPitch - FOOT, o.y);
        float rn = dot(vec2(e.x, e.y), out2), ru = dot(vec2(e.x, e.y), up);
        float on = dot(from, out2) + THICK * 0.5, ou = dot(from, up) - TALL * 0.5;
        float mid = abs(rn) > 1e-3 ? clamp(-on / rn, 0.0, best) : 0.0;
        float shift = uTriangle * 0.5 * (n + 1.0);
        float j = floor((o.z + mid * e.z) / uPitch + shift);
        vec3 a = vec3(on, ou, o.z - (j + 0.5 - shift) * uPitch), b = vec3(rn, ru, e.z);
        b += vec3(lessThan(abs(b), vec3(1e-4))) * 1e-4;
        vec3 size = vec3(THICK, TALL, WIDE) * 0.5;
        vec3 t1 = -a / b - abs(size / b), t2 = -a / b + abs(size / b);
        float tn = max(max(t1.x, t1.y), t1.z), tf = min(min(t2.x, t2.y), t2.z);
        if (tn < tf && tn > 0.0 && tn < best) {
          best = tn; row = n; mine = j;
          vec3 f = -sign(b) * step(t1.yzx, t1.xyz) * step(t1.zxy, t1.xyz);
          normal = vec3(f.x * out2.x + f.y * up.x, f.x * out2.y + f.y * up.y, f.z);
          what = f.x < -0.5 ? 1.0 : 0.0;
          if (!fallen) break;
        }
        n += way;
        if (o.y + e.y * (max(((n - 1.5 * way) * uPitch - o.x) * way, 0.0) / max(abs(e.x), 1e-3)) < -0.2) break;
      }
      vec3 p = o + e * best;
      vec3 v = -e;
      if (turned) { p = p.zyx; normal = normal.zyx; v = v.zyx; }
      vec3 from = p + normal * 0.012;
      vec3 sun = turned ? uSun.zyx : uSun;
      vec3 q = turned ? from.zyx : from;
      float shade = arms(q, sun, 0.02, 0.02, false);
      float open = openness(p, fallen ? 0.0 : 1.0);
      if (what < 0.0) { total += vec3(0.42, 0.37, 0.31) * 0.8 * (uLight * uSun.y * shade + dome(vec3(0, 1, 0)) * open * 0.6); continue; }
      vec3 r = reflect(-v, normal);
      if (turned) r = r.zyx;
      float seen = r.y > 0.0 ? arms(q, r, 0.10, 0.03, false) : 0.0;
      // The rim of the back is left bare
      vec2 face = turned ? vec2(p.x, 0.0) : vec2(p.z, 0.0);
      if (what > 0.5 && hash(vec2(s, 7.0)) < 0.17) what = 0.0;
      if (what > 0.5 && gold) what = 2.0;
      total += min(finishOf(p, normal, v, what, ink(row, hash(vec2(s, 3.0))), shade, seen, open), vec3(4.0));
    }
    gl_FragColor = vec4(total / MANY, 1.0);
  }
`;
export const TABLE_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

const FAR = /* glsl */ `
  uniform sampler2D uTable;
  uniform vec3 uEye;
  uniform float uPixel;
  uniform float uClock;
  varying vec3 vPlace;
  /** The shadows of thin clouds, going slowly over the field */
  float cloud(vec3 p) {
    vec2 q = p.xz / 46.0 + uClock * vec2(-0.011, 0.007);
    float c = noise(q) * 0.62 + noise(q * 2.3 + 7.0) * 0.26 + noise(q * 5.1 + 3.0) * 0.12;
    return 1.0 - 0.50 * smoothstep(0.54, 0.76, c);
  }
  vec3 panel(float k, float u, float v) {
    float y = (k + (0.5 + v * ${num(TABLE.down - 1)}) / ${num(TABLE.down)}) / ${num(TABLE.panels)};
    return texture2D(uTable, vec2(u, y)).rgb;
  }
  /** The field from so far off that single dominoes are lost. Alpha: how much of the ground it covers. */
  vec4 distant(vec3 d, out float fade, out float inside) {
    float t = (uEye.y - 0.45) / max(-d.y, 1e-4);
    vec3 p = uEye + d * t;
    float foot = t * uPixel / max(-d.y, 1e-3) / uPitch;
    fade = smoothstep(0.16, 0.42, foot);
    bool flip = uTriangle < 0.5 && p.z > p.x;
    float a = flip ? p.z : p.x, b = flip ? p.x : p.z;
    float n = a / uPitch;
    float wide = max(foot * 0.5, 0.35);
    float edge = uTriangle > 0.5 ? (a + uPitch) * 0.5 - abs(b) : b;
    float blur = max(t * uPixel, 0.05);
    inside = smoothstep(-blur, blur, edge) * smoothstep(-0.3, 0.3, n);
    vec4 row = vec4(0.0);
    for (int k = 0; k < 5; k++) row += rowAt(floor(n + (float(k) - 2.0) * 0.5 * wide)) / 5.0;
    inside *= smoothstep(-0.9, -0.1, row.z);
    vec2 place = inCourt(p.xz);
    inside *= 1.0 - smoothstep(-4.0, 0.0, max(place.x, place.y) - uCourt.z + 6.0);
    float down = smoothstep(0.35, 1.5, row.x);
    float u = atan(d.z, d.x) / 6.2831853;
    float v = sqrt(clamp(-d.y, 0.0, 1.0));
    float base = flip ? 4.0 : 0.0;
    // Every tenth row is gold; far away only its share is left
    float tenth = mod(n, 10.0);
    float w = max(foot * 1.5, 0.02);
    float gold = mix(clamp((min(tenth + w * 0.5, 10.0) - max(tenth - w * 0.5, 9.0)) / w, 0.0, 1.0), 0.1, smoothstep(3.0, 9.0, w));
    vec3 stand = mix(panel(base, u, v), panel(base + 2.0, u, v), gold);
    vec3 fallen = mix(panel(base + 1.0, u, v), panel(base + 3.0, u, v), gold);
    vec3 c = mix(stand, fallen, down);
    // Farther off both sides show the same mixture, so that no edge is left where they meet
    float other = uTriangle > 0.5 ? 0.0 : 4.0 - base;
    vec3 across = mix(mix(panel(other, u, v), panel(other + 2.0, u, v), gold), mix(panel(other + 1.0, u, v), panel(other + 3.0, u, v), gold), down);
    c = mix(c, 0.5 * (c + across), smoothstep(0.22, 0.62, foot) * smoothstep(8.0, 60.0, t));
    // The nap of the field: rows a little lighter and darker, each size of stripe gone before it gets too fine to draw
    float nap = 0.0;
    nap += (noise(vec2(n * 0.9, b * 0.07)) - 0.5) * (1.0 - smoothstep(0.35, 1.1, w));
    nap += (noise(vec2(n * 0.23 + 9.0, b * 0.035)) - 0.5) * (1.0 - smoothstep(1.4, 4.4, w));
    nap += (noise(vec2(n * 0.06 + 3.0, b * 0.02)) - 0.5) * (1.0 - smoothstep(5.0, 16.0, w));
    c *= 1.0 + 0.50 * nap;
    // Distance draws the glaze together into one deep colour: cobalt and jade where they stand, sky where they lie
    float deep = smoothstep(18.0, 95.0, t);
    float lum = dot(c, vec3(0.25, 0.6, 0.15));
    float hue = clamp(0.5 + 1.0 * nap + 0.5 * (noise(p.xz / 60.0) - 0.5), 0.0, 1.0);
    vec3 glaze = mix(mix(vec3(0.16, 0.62, 1.55), vec3(0.14, 1.02, 1.08), hue) * 0.56, mix(vec3(0.62, 1.05, 1.42), vec3(0.58, 1.16, 1.22), hue), down);
    c = mix(c, glaze * lum, 0.82 * deep * (1.0 - gold));
    c = mix(c, vec3(1.25, 0.66, 0.20) * (0.55 + 0.5 * lum), 0.85 * deep * gold * (1.0 - smoothstep(2.0, 8.0, w)));
    return vec4(c * mix(0.50, 1.0, cloud(p) * (0.35 + 0.65 * arcade(vec3(p.x, 0.5, p.z), t * uPixel))), 1.0);
  }
  /** Air before far things: first clear turquoise, and only much farther the light of the horizon */
  vec3 mist(vec3 c, vec3 d, float far) {
    vec3 flatD = normalize(vec3(d.x, 0.012, d.z));
    float warm = 0.5 + 0.5 * dot(normalize(d.xz), normalize(uSun.xz));
    c = mix(c, mix(vec3(0.08, 0.48, 0.70), vec3(0.34, 0.42, 0.66), warm * warm * warm), 0.26 * smoothstep(110.0, 520.0, far));
    c = max(mix(vec3(dot(c, vec3(0.3, 0.55, 0.15))), c, 1.0 + 0.3 * smoothstep(40.0, 160.0, far)), 0.0);
    return mix(c, air(flatD) * 0.9, 1.0 - exp(-pow(max(far - 260.0, 0.0) / 2400.0, 1.15)));
  }
  uniform vec2 uView;
  /** Dark for the title: the sky strongly, and things on the ground a little */
  vec3 quiet(vec3 c, float much) { return mix(c, c * 0.10 + vec3(0.012, 0.034, 0.085), much * smoothstep(0.765, 0.93, gl_FragCoord.y / uView.y)); }
`;

export const TILE_VERTEX = /* glsl */ `
  ${FIELD}
  attribute vec2 aPiece; // row, and place in the row; arm in the sign and half
  attribute float aArm;
  varying vec3 vPlace;
  centroid varying vec3 vNormal0;
  centroid varying vec3 vLocal;
  varying vec3 vSort; // row, arm, luck
  varying vec4 vRow;
  float luck(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  void main() {
    vec4 row = rowAt(aPiece.x);
    float chance = luck(aPiece + aArm * 17.0);
    bool corner = aArm > 1.5;
    float angle = corner ? row.y : row.x;
    // No two lie quite alike
    vec2 wobble = (vec2(luck(aPiece + 3.1), luck(aPiece + 9.7)) - 0.5) * 0.022;
    vec3 o = position;
    float s = sin(angle), c = cos(angle);
    // position: across, up from the turning edge, and out (the front is at 0)
    vec3 a = vec3(s * o.y + c * o.z, c * o.y - s * o.z, o.x);
    vec3 n = vec3(s * normal.y + c * normal.z, c * normal.y - s * normal.z, normal.x);
    vec3 tilted = normalize(n + vec3(wobble.x, 0.0, wobble.y) * abs(n.y) + vec3(0.0, wobble.x, wobble.y) * abs(n.x));
    float away = aPiece.x * uPitch;
    vec3 p;
    if (corner) {
      float line = (away + CFOOT) / R2 + CUT;
      p = vec3((line + a.x + a.z) * R2, a.y, (line + a.x - a.z) * R2);
      tilted = vec3((tilted.x + tilted.z) * R2, tilted.y, (tilted.x - tilted.z) * R2);
    } else {
      float side = (aPiece.y + 0.5 - uTriangle * 0.5 * (aPiece.x + 1.0)) * uPitch + a.z;
      p = vec3(away + FOOT + a.x, a.y, side);
      if (aArm > 0.5) { p = p.zyx; tilted = tilted.zyx; }
    }
    p.y += row.z;
    vPlace = p;
    vNormal0 = tilted;
    vLocal = o;
    vSort = vec3(aPiece.x, aArm, chance);
    vRow = row;
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
    if (row.z < -1.4) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  }
`;
export const TILE_FRAGMENT = /* glsl */ `
  precision highp float;
  ${SKY}${FIELD}${STUFF}${FAR}
  centroid varying vec3 vNormal0;
  centroid varying vec3 vLocal;
  varying vec3 vSort;
  varying vec4 vRow;
  uniform float uSoft;
  void main() {
    vec3 ray = vPlace - uEye;
    float far = length(ray);
    vec3 d = ray / far;
    float fade = 0.0, inside = 0.0;
    vec3 wide = d.y < -1e-3 ? distant(d, fade, inside).rgb : vec3(0.0);
    // What counts is how far off the domino is, not the floor behind it
    fade = d.y < -1e-3 ? smoothstep(0.16, 0.42, far * uPixel / max(-d.y, 1e-3) / uPitch) * smoothstep(6.0, 14.0, far) : 0.0;
    vec3 c = wide;
    if (fade < 0.995) {
      vec3 n = normalize(vNormal0);
      float pixel = far * uPixel;
      bool back = vLocal.z < -THICK + 0.014;
      float what = 0.0;
      bool corner = vSort.y > 1.5;
      if (back) {
        // The glaze stops short of the edge, as it does on a real tile
        vec2 f = vLocal.xy;
        float edge = corner
          ? min((SIDE * R2 - abs(f.x) - abs(f.y + CUT - SIDE * R2)) * R2, f.y)
          : min(WIDE * 0.5 - abs(f.x), TALL * 0.5 - abs(f.y - TALL * 0.5));
        what = smoothstep(-0.5, 0.5, (edge - 0.036) / max(fwidth(edge), 1e-4));
      }
      vec3 from = vPlace + n * (0.010 + 0.3 * pixel);
      float shade = dot(n, uSun) > 0.0 || back ? clear(from, uSun, 0.022, 0.006 + 0.35 * pixel) * cloud(vPlace) * arcade(vPlace, pixel) : 0.0;
      float stands = 0.5 * (cos(rowAt(vSort.x + 1.0).x) + cos(rowAt(vSort.x - 1.0).x)) * step(-0.5, rowAt(vSort.x + 1.0).z);
      float open = openness(vPlace, clamp(stands, 0.0, 1.0));
      vec3 glazeN = n;
      if (what > 0.0) {
        // Poured glaze is never quite flat
        vec2 g = vLocal.xy * 5.0 + vSort.xz * 31.0;
        vec2 swell = vec2(noise(g + 0.3) - noise(g - 0.3), noise(g.yx + 5.3) - noise(g.yx + 4.7)) * 0.030 * (1.0 - smoothstep(0.01, 0.05, pixel));
        glazeN = normalize(n + vec3(swell.x, 0.0, swell.y));
      }
      vec3 v = -d;
      vec3 r = reflect(d, glazeN);
      float seen = 1.0;
      if (r.y < 0.0) seen = 0.0;
      else if (what > 0.0) seen = clear(vPlace + n * 0.02, r, 0.07, 0.012 + 0.5 * pixel);
      if (r.y < 0.0 && what > 0.0 && far < 22.0) {
        vec3 hit = vPlace + r * (vPlace.y / max(-r.y, 1e-4));
        vec3 stone = vec3(0.50, 0.49, 0.48) * (uLight * uSun.y * arcade(hit, 0.1) + dome(vec3(0, 1, 0)));
        float off = length(hit.xz - vPlace.xz);
        below = vec4(vec3(0.34, 0.62, 1.0) * mix(stone, air(vec3(r.x, 0.012, r.z)) * 0.8, 1.0 - exp(-off / 90.0)), 0.45 * clear(vPlace + n * 0.02, r, 0.07, 0.02) * (1.0 - smoothstep(14.0, 22.0, far)));
      }
      vec3 tint = ink(vSort.x, vSort.z);
      float gold = mod(vSort.x, 10.0) > 8.5 ? 2.0 : 1.0;
      c = finishOf(vPlace, n, v, 0.0, tint, shade, 1.0, open);
      if (what > 0.0) c = mix(c, finishOf(vPlace, glazeN, v, gold, tint, shade, seen, open), what);
      c *= 1.0 + vRow.w;
      // Dark where a domino meets the stone
      c *= mix(0.45, 1.0, smoothstep(0.0, 0.10, vPlace.y + 0.02));
      // Bright edges are held back before the samples of a pixel are averaged, or they turn to teeth
      float peak = max(c.r, max(c.g, c.b));
      c *= min(1.0, (0.8 + 0.75 * (1.0 - exp(-max(peak - 0.8, 0.0) / 0.75))) / max(peak, 1e-3));
      c = mix(c, wide, fade);
    }
    gl_FragColor = vec4(quiet(mist(c, d, far), 0.6), 1.0);
  }
`;

export const GROUND_VERTEX = /* glsl */ `
  varying vec3 vPlace;
  uniform vec3 uEye;
  void main() {
    // Quads that grow with distance, always under the eye
    vec3 p = vec3(position.x + uEye.x, 0.0, position.z + uEye.z);
    vPlace = p;
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
  }
`;
export const GROUND_FRAGMENT = /* glsl */ `
  precision highp float;
  ${SKY}${FIELD}${STUFF}${FAR}
  uniform vec4 uBall;
  void main() {
    vec3 ray = vPlace - uEye;
    float far = length(ray);
    vec3 d = ray / far;
    float fade, inside;
    vec3 wide = distant(d, fade, inside).rgb;
    float pixel = far * uPixel;
    vec3 c = wide;
    float cover = fade * inside;
    if (cover < 0.995) {
      vec2 g = vPlace.xz;
      float foot = pixel / max(-d.y, 0.02);
      // Slabs of veined marble, polished, with fine joints
      vec2 slab = (g + 0.5) / 4.0;
      vec2 cell = floor(slab);
      vec2 joint = abs(fract(slab) - 0.5);
      float line = (0.5 - max(joint.x, joint.y)) * 4.0;
      float seam = (1.0 - smoothstep(0.0, 0.018 + foot, line)) * min(1.0, 0.035 / (0.018 + foot) + 0.06);
      float turn = hash(cell + 5.0) * 6.28;
      vec2 m = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * g + 40.0 * hash(cell);
      float warp = noise(m * 0.9) * 2.2 + noise(m * 2.3) * 0.9 + noise(m * 6.1) * 0.35;
      float vein = pow(1.0 - abs(sin(m.x * 0.8 + warp * 1.9)), 9.0) * 0.8 + pow(1.0 - abs(sin(m.y * 1.7 - warp * 2.6 + 1.0)), 16.0) * 0.5;
      vein *= (1.0 - smoothstep(0.04, 0.35, foot)) * noise(m * 0.7 + 3.0);
      float grain = mix(0.5, noise(g * 1.3) * 0.5 + noise(g * 4.7) * 0.3 + noise(g * 19.0) * 0.2, 1.0 - smoothstep(0.05, 0.6, foot));
      vec3 stone = mix(vec3(0.47, 0.50, 0.53), vec3(0.53, 0.49, 0.46), hash(cell + 2.0)) * (0.86 + 0.16 * hash(cell) + 0.22 * (grain - 0.5));
      stone = mix(stone, vec3(0.13, 0.19, 0.25), 0.75 * vein);
      stone *= 1.0 - 0.6 * seam;
      float shade = clear(vec3(vPlace.x, 0.004, vPlace.z), uSun, 0.022, 0.006 + 0.4 * foot) * cloud(vPlace) * arcade(vPlace, foot * 0.5);
      // Far off, the row of teeth along the edge of the field is drawn as its mean
      float beside = uTriangle > 0.5 ? g.y - 0.5 * (g.x + 1.0) : min(-g.x, g.y);
      if (beside > 0.0) shade = mix(shade, min(shade + 1.0, 0.45 + 0.55 * smoothstep(0.5, 3.4, uTriangle > 0.5 ? beside : -g.x)) * cloud(vPlace), smoothstep(0.10, 0.30, foot));
      vec2 b = g - uBall.xz;
      float t = max(dot(vec3(uBall.x - g.x, uBall.y, uBall.z - g.y), uSun), 0.0);
      float ballOff = length(vec3(g.x, 0.0, g.y) + uSun * t - uBall.xyz);
      shade *= smoothstep(uBall.w - 0.03, uBall.w + 0.03 + 0.01 * t, ballOff);
      float a = uTriangle > 0.5 ? g.x : max(g.x, g.y);
      float low = uTriangle > 0.5 ? 0.5 * (g.x + 1.0) - abs(g.y) : min(g.x, g.y);
      vec4 row = rowAt(floor(a / uPitch));
      float stands = smoothstep(-0.4, 0.4, low) * cos(rowAt(floor(a / uPitch) + 1.0).x) * step(-0.5, rowAt(floor(a / uPitch) + 1.0).z);
      float open = (1.0 - 0.62 * clamp(stands, 0.0, 1.0)) * (1.0 - 0.6 * exp(-dot(b, b) / (uBall.w * uBall.w * 0.5)));
      vec3 up = vec3(0, 1, 0);
      float f = pow(1.0 - max(-d.y, 0.0), 5.0);
      c = stone * (uLight * uSun.y * shade + dome(up) * open);
      vec3 r = reflect(d, up);
      float free = far < 60.0 ? clear(vec3(vPlace.x, 0.004, vPlace.z), r, 0.03, 0.01 + foot) : 1.0;
      c += mix(vec3(0.02, 0.06, 0.15), beyond(vPlace, r), free) * (0.045 + 0.50 * f) * (1.0 - seam) * mix(1.0, open, 0.5);
      // Outside the court: a strip of garden, and then still water to the hills
      vec2 place = inCourt(g);
      float out0 = max(max(place.x, place.y) - uCourt.z, -C_NEAR - min(place.x, place.y));
      if (out0 > 0.0) {
        float calm = noise(place / vec2(210.0, 90.0)) * 0.7 + noise(place / vec2(60.0, 31.0)) * 0.3;
        vec3 water = vec3(0.012, 0.100, 0.170) + air(r) * (0.10 + 0.62 * f + 0.10 * calm);
        float shore = smoothstep(34.0, 38.0 + foot, out0 + 9.0 * noise(place / 23.0));
        c = mix(c, mix(vec3(0.060, 0.170, 0.120), water, shore), smoothstep(0.0, 1.0 + foot, out0));
      }
      c = mix(c, wide, cover);
    }
    gl_FragColor = vec4(quiet(mist(c, d, far), 0.6), 1.0);
  }
`;

export const SKY_VERTEX = /* glsl */ `
  varying vec3 vRay;
  uniform mat4 uUnproject;
  void main() {
    vec4 p = uUnproject * vec4(position.xy, 1.0, 1.0);
    vRay = p.xyz / p.w;
    gl_Position = vec4(position.xy, 0.99999, 1.0);
  }
`;
export const SKY_FRAGMENT = /* glsl */ `
  precision highp float;
  ${SKY}${FIELD}${STUFF}${FAR}
  varying vec3 vRay;
  uniform float uAxis;
  float clouds(vec2 p) {
    float s = 0.0, a = 0.5;
    for (int i = 0; i < 5; i++) { s += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.7; a *= 0.5; }
    return s;
  }
  void main() {
    vec3 d = normalize(vRay);
    vec3 c = air(d);
    float around = atan(d.z, d.x) - uAxis;
    // High cloud in long soft bands, lit from below
    if (d.y > 0.0) {
      vec2 q = vec2(around * 3.2, 1.0 / (d.y + 0.085));
      float body = clouds(vec2(q.x * 0.9 + uClock * 0.004, q.y * 0.62 + q.x * 0.35));
      float fine = clouds(vec2(q.x * 3.1 + uClock * 0.006, q.y * 1.9 + q.x * 1.6));
      float veil = smoothstep(0.40, 0.78, body * 0.72 + fine * 0.28);
      float glow = pow(0.5 + 0.5 * dot(normalize(d.xz), normalize(uSun.xz)), 2.0);
      c = mix(c, mix(vec3(0.62, 0.66, 0.84), vec3(2.05, 1.02, 0.62), glow), veil * 0.75 * smoothstep(0.015, 0.07, d.y));
    }
    c = max(mix(vec3(dot(c, vec3(0.3, 0.55, 0.15))), c, 1.35), 0.0);
    // Two far ridges
    for (float i = 0.0; i < 2.0; i++) {
      float x = around * (5.0 + 4.0 * i) + 11.0 * i;
      float ridge = (0.022 - 0.011 * i) * (0.35 + 1.1 * (noise(vec2(x, 1.0)) * 0.6 + noise(vec2(x * 2.7, 4.0)) * 0.28 + noise(vec2(x * 8.0, 9.0)) * 0.12));
      float on = 1.0 - smoothstep(-uPixel, uPixel, d.y - ridge);
      vec3 flatD = normalize(vec3(d.x, 0.012, d.z));
      c = mix(c, mix(air(flatD) * 0.42 + vec3(0.09, 0.17, 0.32), air(flatD) * 0.20 + vec3(0.06, 0.15, 0.29), i), on);
    }
    gl_FragColor = vec4(quiet(c, 1.0), 1.0);
  }
`;

export const PLAIN_VERTEX = /* glsl */ `
  varying vec3 vPlace;
  varying vec3 vNormal0;
  void main() {
    vec4 p = modelMatrix * vec4(position, 1.0);
    vPlace = p.xyz;
    vNormal0 = mat3(modelMatrix) * normal;
    gl_Position = projectionMatrix * viewMatrix * p;
  }
`;
/** The brass ball that gives the push */
export const BALL_FRAGMENT = /* glsl */ `
  precision highp float;
  ${SKY}${FIELD}${STUFF}${FAR}
  varying vec3 vNormal0;
  void main() {
    vec3 d = normalize(vPlace - uEye);
    vec3 n = normalize(vNormal0);
    vec3 r = reflect(d, n);
    float shade = clear(vPlace + n * 0.02, uSun, 0.022, 0.01);
    vec3 floor0 = vec3(0.50, 0.455, 0.395) * (uLight * uSun.y * 0.7 + dome(vec3(0, 1, 0)));
    vec3 seen = r.y > 0.0 ? air(r) * mix(0.35, 1.0, clear(vPlace + n * 0.02, r, 0.05, 0.01)) : floor0 * smoothstep(0.0, 0.5, vPlace.y + 0.1);
    vec3 brass = mix(vec3(0.93, 0.62, 0.27), vec3(1.0), pow(1.0 - max(dot(-d, n), 0.0), 5.0));
    vec3 c = brass * seen + brass * uLight * shade * min(pow(max(dot(r, uSun), 0.0), 300.0) * 2.0, 2.0);
    gl_FragColor = vec4(quiet(c, 0.6), 1.0);
  }
`;

export const COURT_VERTEX = /* glsl */ `
  varying vec3 vPlace;
  varying vec3 vNormal0;
  varying float vUp;
  void main() {
    vec4 p = vec4(position, 1.0);
    vec3 n = normal;
    #ifdef USE_INSTANCING
      p = instanceMatrix * p;
      n = mat3(instanceMatrix) * n;
    #endif
    p = modelMatrix * p;
    vUp = position.y;
    vPlace = p.xyz;
    vNormal0 = mat3(modelMatrix) * n;
    gl_Position = projectionMatrix * viewMatrix * p;
  }
`;
/** The white stone of the arcade, and the cypresses behind it */
export const COURT_FRAGMENT = /* glsl */ `
  precision highp float;
  ${SKY}${FIELD}${STUFF}${FAR}
  varying vec3 vNormal0;
  varying float vUp;
  void main() {
    vec3 ray = vPlace - uEye;
    float far = length(ray);
    vec3 n = normalize(vNormal0);
    #ifdef LEAVES
      float tuft = noise(vec2(atan(n.z, n.x) * 5.0, vUp * 26.0));
      vec3 c = vec3(0.030, 0.085, 0.075) * (0.6 + 0.8 * tuft) * (uLight * max(dot(n, uSun) * 0.8 + 0.2, 0.0) + 1.6 * dome(n));
    #else
      // The court throws light back up into the arches
      vec3 c = vec3(0.88, 0.86, 0.83) * (uLight * vec3(1.05, 1.16, 1.32) * max(dot(n, uSun), 0.0) + 1.15 * dome(n) + vec3(0.30, 0.22, 0.17) * (0.55 - 0.45 * n.y) * exp(-vPlace.y / 16.0));
      c *= 0.82 + 0.18 * smoothstep(0.0, 3.0, vPlace.y);
    #endif
    gl_FragColor = vec4(quiet(mist(c, ray / far, far), 0.5), 1.0);
  }
`;
