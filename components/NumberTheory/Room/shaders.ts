import { TRACERY } from '@/lib/number-theory/rose-window';

const num = (v: number) => (Number.isInteger(v) ? `${v}.0` : String(v));

/** The baked window covers −SPAN to SPAN both ways */
const SPAN = 34;
/** Height of the middle of the window above the floor, and how far the wall stands in front of the glass */
export const HEIGHT = 40.5;
const WALL = 4.6;
/** How many shafts of light can be seen in the dust */
export const SHAFTS = 14;
/** Labels painted on the panes cover these numbers: a from 0, b from −LABEL_B */
export const LABEL_A = 16;
export const LABEL_B = 4;

/** The tracery, which has to agree with lib/number-theory/rose-window.ts */
const STONE = /* glsl */ `
  const float SPAN = ${num(SPAN)}, S = ${num(TRACERY.sin)}, C = ${num(TRACERY.cos)}, HALF = ${num(TRACERY.half)};
  const float RIM = ${num(TRACERY.rim)}, EYE = ${num(TRACERY.eye)}, LIGHTS = ${num(TRACERY.lights)}, ROUND = ${num(TRACERY.round)}, HEADS = ${num(TRACERY.heads)}, BAR = ${num(TRACERY.bar)};
  const float PI = 3.14159265;
  vec3 fold(vec2 p) {
    float k = floor(atan(p.y, p.x) / (2.0 * HALF) + 0.5);
    float c = cos(2.0 * HALF * k), s = sin(2.0 * HALF * k);
    return vec3(p.x * c + p.y * s, abs(p.y * c - p.x * s), k);
  }
  // Distance to the bars: spokes, petal heads, round lights, and the ring round the eye, which is stouter
  float bars(vec2 p) {
    vec3 f = fold(p);
    float r = length(p);
    float along = clamp(f.x * C + f.y * S, EYE, HEADS * C);
    float d = min(abs(r - EYE) - 0.07, length(f.xy - along * vec2(C, S)));
    vec2 w = vec2(f.x - HEADS, f.y);
    if (w.x * C > -w.y * S) d = min(d, abs(length(w) - HEADS * S));
    return min(d, abs(length(f.xy - LIGHTS * vec2(C, S)) - ROUND));
  }
`;

export const FILL_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

/**
 * Which pane covers each point: the one whose middle is nearest among those in the same opening.
 * Also how far the point is from the next pane, and from the second next, where the lead is soldered.
 */
export const CUT_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D uPanes; // x, y, opening for every number
  uniform float uReach;
  uniform bool uEdges;
  ${STONE}
  float opening(vec2 p) {
    vec3 f = fold(p);
    if (length(p) < EYE) return 1.0;
    if (length(f.xy - LIGHTS * vec2(C, S)) < ROUND) return 4.0 + mod(floor(atan(p.y, p.x) / (2.0 * HALF)) + 32.0, 2.0);
    vec2 w = vec2(f.x - HEADS, f.y);
    if (w.x * C <= -w.y * S || length(w) < HEADS * S) return 2.0 + mod(f.z + 32.0, 2.0);
    return f.x > LIGHTS * C || f.y * (LIGHTS * C - HEADS) < w.x * LIGHTS * S ? 6.0 : 7.0;
  }
  void main() {
    vec2 p = (vUv * 2.0 - 1.0) * SPAN;
    float here = opening(p);
    ivec2 mid = ivec2(floor(p + 0.5));
    int reach = int(uReach), size = 2 * reach + 1;
    vec2 best = vec2(0.0), site = vec2(0.0);
    float near = 1e6;
    vec2 at[49];
    int n = 0;
    for (int j = -3; j <= 3; j++) for (int i = -3; i <= 3; i++) {
      ivec2 c = mid + ivec2(i, j) + reach;
      vec2 q = vec2(1e3);
      if (c.x >= 0 && c.y >= 0 && c.x < size && c.y < size) {
        vec4 t = texelFetch(uPanes, c, 0);
        if (abs(t.z - here) < 0.5) q = t.xy;
      }
      at[n++] = q;
      float d = length(q - p);
      if (d < near) { near = d; site = q; best = vec2(mid + ivec2(i, j)); }
    }
    if (near > 100.0) { gl_FragColor = vec4(0.0); return; }
    if (!uEdges) { gl_FragColor = vec4((best + 64.0) / 255.0, 1.0, 1.0); return; }
    float e1 = 1.0, e2 = 1.0;
    for (int i = 0; i < 49; i++) {
      vec2 q = at[i];
      if (q.x > 500.0 || distance(q, site) < 1e-3) continue;
      vec2 way = q - site;
      float d = dot((q + site) * 0.5 - p, way / length(way));
      if (d < e1) { e2 = e1; e1 = d; } else if (d < e2) e2 = d;
    }
    gl_FragColor = vec4(e1, e2, site - best);
  }
`;

const NOISE = /* glsl */ `
  uniform sampler2D uNoise; // four smooth random numbers, repeating every 256 cells
  vec4 noise(vec2 p) {
    vec2 i = floor(p - 0.5), f = p - 0.5 - i;
    return textureGrad(uNoise, (i + f * f * (3.0 - 2.0 * f) + 0.5) / 256.0, dFdx(p) / 256.0, dFdy(p) / 256.0);
  }
  float fbm(vec2 p) {
    return noise(p).x * 0.5 + noise(p * 2.03 + 17.0).y * 0.27 + noise(p * 4.1 + 5.0).z * 0.15 + noise(p * 8.3).w * 0.08;
  }
  vec4 hash4(vec2 p) {
    vec4 q = fract(vec4(p.xyxy) * vec4(0.1031, 0.1030, 0.0973, 0.1099));
    q += dot(q, q.wzxy + 33.33);
    return fract((q.xxyz + q.yzzw) * q.zywx);
  }
`;

const GLASS = /* glsl */ `
  uniform sampler2D uWho, uEdge, uColour, uLabels;
  uniform float uReach, uWrite;
  // Light that comes through the glass at p. px is how much of the window one pixel covers.
  // lead: 1 where there is lead, solder: 1 where it is soldered
  vec3 glass(vec2 p, float px, out float lead, out float solder) {
    vec2 uv = p / (2.0 * SPAN) + 0.5;
    vec4 who = texture2D(uWho, uv);
    vec4 edge = texture2D(uEdge, uv);
    vec2 number = floor(who.xy * 255.0 + 0.5) - 64.0;
    if (who.z < 0.5) { lead = 1.0; solder = 0.0; return vec3(0.0); }
    vec4 tint = texelFetch(uColour, ivec2(number + uReach), 0);
    vec4 h = hash4(number + 40.0);
    vec2 l = p - number - edge.zw;
    float fine = 1.0 - smoothstep(0.03, 0.12, px);
    float mid = 1.0 - smoothstep(0.12, 0.4, px);
    // Hand-made glass: thicker to one side, drawn into streaks, rippled, with bubbles
    float turn = h.x * 6.283;
    vec2 g = mat2(cos(turn), -sin(turn), sin(turn), cos(turn)) * l;
    float thick = 0.95 + 0.6 * h.y + 0.5 * dot(l, vec2(cos(h.z * 6.283), sin(h.z * 6.283)));
    float slow = noise(p * 2.1 + h.xy * 90.0).x - 0.5;
    vec2 sway = (noise(p * 1.7 + h.zw * 50.0).xy - 0.5) * 0.7;
    thick += mid * 0.7 * slow;
    thick += mid * 0.34 * (noise(vec2(g.x * 1.6, g.y * 15.0) + sway * 7.0 + h.zx * 99.0).y - 0.5);
    thick += fine * 0.14 * (noise(vec2(g.x * 5.0, g.y * 60.0) + sway * 16.0 + h.xy * 77.0).z - 0.5);
    vec3 base = clamp(tint.rgb, 1e-4, 1.0);
    vec3 c = pow(base, vec3(max(0.6, thick))) * (0.78 + 0.5 * h.w);
    // Ripples bend the view of the sky behind, which is brighter in some directions
    float ripple = noise(p * 5.5 + sway * 6.0 + h.yz * 60.0).w - 0.5;
    c *= 1.0 + fine * 0.85 * ripple + mid * 0.3 * slow;
    // Seeds: long bubbles, each a dark ring round a bright spot
    vec2 cell = vec2(g.x * 3.2, g.y * 6.0) + h.zy * 40.0;
    vec4 b = hash4(floor(cell));
    vec2 q = (fract(cell) - 0.5 - (b.xy - 0.5) * 0.6) * vec2(1.0, 0.85);
    float size = 0.03 + 0.1 * b.z * b.z, ring = length(q) / size;
    float bubble = step(0.6, b.w) * fine;
    c *= 1.0 + bubble * (0.9 * smoothstep(0.75, 0.2, length(q / size - vec2(0.12, -0.2))) - 0.55 * smoothstep(0.35, 0.0, abs(ring - 0.9)));
    // Eight centuries of dirt gather along the lead
    float grime = noise(p * 6.0 + 31.0).x;
    c *= 1.0 - mid * 0.72 * exp(-max(edge.x - 0.05, 0.0) * (13.0 + 14.0 * grime));
    c *= 1.0 - fine * 0.3 * smoothstep(0.55, 0.95, fbm(p * 9.0 + 7.0) * 1.3);
    // The number, painted on in brown or scratched out of the paint
    if (uWrite > 0.003 && number.x > -0.5 && number.x < ${num(LABEL_A)} && abs(number.y) < ${num(LABEL_B)} + 0.5) {
      vec2 t = (l * 1.18 + 0.5);
      if (all(greaterThan(t, vec2(0.02))) && all(lessThan(t, vec2(0.98)))) {
        vec2 sheet = vec2(${num(LABEL_A)}, ${num(2 * LABEL_B + 1)});
        float ink = textureGrad(uLabels, (vec2(number.x, number.y + ${num(LABEL_B)}) + t) / sheet, dFdx(p) * 1.18 / sheet, dFdy(p) * 1.18 / sheet).a * uWrite;
        ink *= 0.75 + 0.35 * smoothstep(0.3, 0.6, noise(p * 26.0).z);
        float bright = max(base.r, max(base.g, base.b));
        c = mix(c, max(base.r, base.g) > 0.3 ? c * 0.03 : (base * 0.6 + 0.4 * bright) * vec3(1.5, 1.5, 1.5) + 0.075 * vec3(0.8, 0.9, 1.0) * smoothstep(0.0, 0.02, bright), clamp(ink, 0.0, 1.0));
      }
    }
    // From far off the lead is kept as wide as a pixel, so that the panes stay apart
    float wide = max(0.05 + 0.012 * noise(p * 1.4).x, min(0.45 * px, 0.085));
    lead = 1.0 - smoothstep(wide - 0.5 * px, wide + 0.5 * px, edge.x);
    solder = 1.0 - smoothstep(0.06, 0.12, edge.y);
    return c * tint.a;
  }
`;

/** What the sun sees: the colour of the light that leaves each point of the window */
export const CAST_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  ${STONE}
  ${NOISE}
  ${GLASS}
  void main() {
    vec2 p = (vUv * 2.0 - 1.0) * SPAN;
    float lead, solder;
    vec3 c = glass(p, 0.07, lead, solder);
    c *= 1.0 - lead;
    c *= smoothstep(BAR - 0.04, BAR + 0.04, bars(p)) * smoothstep(RIM - 0.2, RIM - 0.35, length(p));
    gl_FragColor = vec4(c, 1.0);
  }
`;

/** Sunlight at a place in the nave, found by going back along the light to the window */
const SUN = /* glsl */ `
  uniform sampler2D uCast;
  uniform vec3 uRay;     // the way the sunlight travels
  uniform vec3 uSun;     // its colour and strength
  const vec3 MIDDLE = vec3(0.0, ${num(HEIGHT)}, 0.0);
  const float TEXELS = 1024.0 / (2.0 * SPAN);
  vec2 source(vec3 p) { return p.xy - uRay.xy * (p.z / uRay.z) - MIDDLE.xy; }
  vec3 castAt(vec2 w, float blur) {
    vec2 uv = w / (2.0 * SPAN) + 0.5;
    if (any(lessThan(uv, vec2(0.0))) || any(greaterThan(uv, vec2(1.0)))) return vec3(0.0);
    return textureLod(uCast, uv, max(0.0, log2(blur * TEXELS))).rgb;
  }
  // The sun is a small disc, so shadows are softer the farther they fall
  vec3 sunAt(vec3 p) {
    if (p.z < 0.05) return vec3(0.0);
    vec2 w = source(p);
    float blur = 0.05 + 0.0055 * p.z;
    vec3 sum = castAt(w, blur) * 0.32;
    for (int i = 0; i < 5; i++) {
      float a = float(i) * 1.2566 + 0.4;
      sum += castAt(w + 0.85 * blur * vec2(cos(a), sin(a)), blur) * 0.136;
    }
    return sum;
  }
`;

export const NAVE_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec2 vScreen;
  uniform vec3 uEye;
  uniform vec2 uShift;
  uniform float uTan, uPixel, uDay, uTime, uAir;
  ${STONE}
  ${NOISE}
  ${GLASS}
  ${SUN}
  const float WALL = ${num(WALL)};

  float smin(float a, float b, float k) { float h = max(k - abs(a - b), 0.0) / k; return min(a, b) - h * h * k * 0.25; }

  // Stone of the window: carved bars, and the deep sloping opening in the wall with its round mouldings
  float carved(vec3 p) {
    float r = length(p.xy), d = bars(p.xy);
    float w = BAR, top = 1.25;
    vec2 q = vec2(d, p.z);
    float bar = max(max(q.x - w, q.y - top), (q.x + q.y - top - w + 0.34) * 0.7071);
    bar = min(bar, length(q - vec2(0.0, top)) - 0.2);
    // The splay runs from the rim out to the face of the wall
    vec2 s = vec2(r - RIM + 0.3, p.z);
    float slope = (s.y * 0.72 - s.x * 0.694) ;
    float splay = max(slope, p.z - WALL);
    vec2 along = vec2(s.x * 0.72 + s.y * 0.694, slope);
    splay = min(splay, length(along - vec2(0.5, 0.06)) - 0.36);
    splay = max(splay, -(length(along - vec2(2.25, 0.05)) - 0.55));
    splay = min(splay, length(along - vec2(3.25, 0.05)) - 0.3);
    splay = max(splay, -(length(along - vec2(4.45, 0.0)) - 0.5));
    splay = min(splay, length(along - vec2(5.5, 0.0)) - 0.42);
    // A hood mould stands out from the wall round the whole opening
    float hood = length(vec2(r - RIM - 5.9, (p.z - WALL) * 0.9)) - 0.5;
    return min(min(bar, splay), max(hood, 0.0 - p.z));
  }
  vec3 carvedNormal(vec3 p, float e) {
    vec2 k = vec2(1.0, -1.0);
    return normalize(k.xyy * carved(p + k.xyy * e) + k.yyx * carved(p + k.yyx * e) + k.yxy * carved(p + k.yxy * e) + k.xxx * carved(p + k.xxx * e));
  }

  // Clustered columns: one in the way of the light, one behind it at the edge of the picture, one in the dark
  vec2 pier(int i) { return i == 0 ? vec2(59.0, 31.0) : i == 1 ? vec2(88.0, 45.0) : vec2(-61.0, 26.0); }
  float ring(vec2 o, vec2 v, vec2 c, float r) {
    vec2 q = o - c;
    float A = dot(v, v), B = dot(q, v), D = B * B - A * (dot(q, q) - r * r);
    return D < 0.0 ? 1e6 : (-B - sqrt(D)) / A;
  }
  // Is a piece of floor or air in the shadow of a column?
  // The thickness of the wall takes a slice off slanting light too.
  float clearOf(vec3 p) {
    vec2 v = normalize(uRay.xz);
    vec2 front = source(p) + uRay.xy * (WALL / uRay.z);
    float open = p.z > WALL + 0.1 ? smoothstep(RIM + 4.9, RIM + 4.3 - 0.01 * p.z, length(front)) : 1.0;
    for (int i = 0; i < 3; i++) {
      vec2 q = p.xz - pier(i);
      if (dot(q, v) > 0.0) open *= smoothstep(5.0, 5.4 + 0.012 * p.z, abs(q.x * v.y - q.y * v.x));
    }
    return open;
  }
  // Nearest column along a line of sight: distance and normal
  float columns(vec3 o, vec3 d, out vec3 n, out vec2 middle) {
    float best = 1e6;
    n = vec3(0.0, 0.0, 1.0);
    for (int i = 0; i < 3; i++) {
      vec2 c = pier(i);
      if (ring(o.xz, d.xz, c, 7.6) > 1e5) continue;
      float before = best;
      float t = ring(o.xz, d.xz, c, 4.1);
      if (t > 0.0 && t < best) { best = t; vec3 q = o + d * t; n = vec3(normalize(q.xz - c), 0.0).xzy; }
      for (int k = 0; k < 8; k++) {
        float a = float(k) * 0.7854 + 0.39;
        vec2 e = c + 4.1 * vec2(cos(a), sin(a));
        t = ring(o.xz, d.xz, e, 1.15);
        if (t > 0.0 && t < best) { best = t; vec3 q = o + d * t; n = vec3(normalize(q.xz - e), 0.0).xzy; }
      }
      // Plinth in two steps
      for (int k = 0; k < 2; k++) {
        float r = k == 0 ? 6.4 : 7.4, top = k == 0 ? 4.2 : 2.4;
        t = ring(o.xz, d.xz, c, r);
        float lid = (top - o.y) / d.y;
        if (t > 0.0 && t < best && o.y + d.y * t < top) { best = t; vec3 q = o + d * t; n = vec3(normalize(q.xz - c), 0.0).xzy; }
        else if (lid > 0.0 && lid < best && length(o.xz + d.xz * lid - c) < r) { best = lid; n = vec3(0.0, 1.0, 0.0); }
      }
      if (best < before) middle = c;
    }
    return best;
  }

  // Dim light everywhere in the nave: what the lit floor sends back, and the glow of the glass itself
  vec3 bounce(vec3 p, vec3 n) {
    vec3 mean = textureLod(uCast, vec2(0.5), 7.0).rgb;
    vec3 warm = mix(mean, vec3(1.0, 0.82, 0.68) * dot(mean, vec3(0.3, 0.5, 0.2)), 0.7);
    vec3 to = MIDDLE - uRay * (MIDDLE.y / uRay.y) - p, up = MIDDLE - p;
    float r2 = dot(to, to), u2 = dot(up, up);
    float facing = 0.1 + 0.9 * max(dot(n, to / sqrt(r2)), 0.0);
    // Glass shines straight ahead more than to the side
    float glow = max(dot(n, up / sqrt(u2)), 0.0) * max(up.z / -sqrt(u2), 0.0);
    return warm * uSun * facing * 105.0 / (380.0 + r2) + mean * vec3(0.7, 0.9, 1.25) * uDay * glow * 420.0 / (500.0 + u2);
  }

  // Edges between uneven courses: number n lies from edge(n) to edge(n + 1)
  float edge(float n, float k) { return n + 0.5 * (hash4(vec2(n, k)).x - 0.5); }
  float between(float x, float k) { float n = floor(x); return x < edge(n, k) ? n - 1.0 : x >= edge(n + 1.0, k) ? n + 1.0 : n; }
  // Height of worn, hand-cut masonry, in courses about size.y high of blocks about size.x long
  float relief(vec2 p, vec2 size, float tooled, float px, out vec4 block, out float gap) {
    float chips = size.x > 50.0 ? 0.35 : 1.0; // turned drums fit closer than wall blocks
    float y = p.y / size.y, row = between(y, 3.0);
    float len = size.x * (0.7 + 0.75 * hash4(vec2(row, 5.0)).y);
    float x = p.x / len + 7.0 * hash4(vec2(row, 9.0)).z, col = between(x, row + 40.0);
    block = hash4(vec2(col, row) + 60.0);
    float away = min(min(x - edge(col, row + 40.0), edge(col + 1.0, row + 40.0) - x) * len, min(y - edge(row, 3.0), edge(row + 1.0, 3.0) - y) * size.y);
    // Chips: the edge wanders, and here and there a piece has gone
    vec4 a = noise(p * 0.55), b = noise(p * 2.3);
    away -= chips * (0.34 * smoothstep(0.55, 0.95, a.x) + 0.2 * (b.x - 0.35) + 0.5 * smoothstep(0.66, 0.9, b.y) * a.y);
    // Mortar fills some joints almost flush
    gap = (1.0 - smoothstep(-0.02, 0.09 + px, away)) * (0.35 + 0.65 * smoothstep(0.35, 0.65, noise(p * 0.3 + 40.0).z));
    float h = 0.26 * chips * smoothstep(-0.02, 0.7, away) + 0.1 * block.x;
    float turn = (block.y - 0.5) * 1.2;
    vec2 t = vec2(p.x * cos(turn) + p.y * sin(turn), p.y * cos(turn) - p.x * sin(turn));
    float near = 1.0 - smoothstep(0.12, 0.4, px);
    h += tooled * near * 0.05 * noise(vec2(t.x * 5.5, t.y * 0.8) + block.zw * 50.0).z;
    h += 0.16 * a.z + 0.11 * b.w + 0.04 * near * noise(p * 6.0).x;
    return h;
  }
  // Slope of the relief, its block and its joints
  vec2 slopes(vec2 p, vec2 size, float tooled, float px, out vec4 block, out float gap) {
    float e = max(0.09, 0.7 * px);
    vec4 b2; float g2;
    float h = relief(p, size, tooled, px, block, gap);
    return (vec2(relief(p + vec2(e, 0.0), size, tooled, px, b2, g2), relief(p + vec2(0.0, e), size, tooled, px, b2, g2)) - h) / e;
  }

  // How much light a wide stain or an old repair takes
  float weather(vec2 p) { return 0.5 + 0.62 * fbm(p * 0.32) + 0.5 * (fbm(p * 1.7) - 0.5) - 0.28 * smoothstep(0.5, 0.85, noise(vec2(p.x * 0.35, p.y * 0.05)).z); }

  vec3 stoneLight(vec3 p, vec3 n, vec2 at, float px, bool carve) {
    vec2 q = p.xy - MIDDLE.xy;
    // Coloured light from the glass creeps round the edges
    vec3 creep = vec3(0.0);
    if (carve) {
      creep = castAt(q + n.xy * (0.45 + 0.8 * p.z), 0.5 + 0.7 * p.z) * 1.0 + castAt(q + n.xy * (1.2 + 1.6 * p.z), 1.6 + p.z) * 0.8;
      creep *= (1.0 - 0.96 * max(n.z, 0.0)) * exp(-p.z * 0.42) * 0.75;
    }
    vec3 sun = (carve ? castAt(source(p), 1.1) : sunAt(p)) * uSun * max(dot(n, -uRay), 0.0) * (carve ? 0.45 : 1.0) * clearOf(p + n * 0.1);
    vec3 stone = mix(vec3(0.62, 0.55, 0.46), vec3(0.50, 0.51, 0.53), noise(at * 0.21 + 9.0).y) * weather(at);
    vec3 sky = vec3(0.009, 0.012, 0.021) * (0.12 + (carve ? 1.7 : 0.55) * max(dot(n, vec3(-0.45, 0.75, 0.49)), 0.0)) * uDay;
    return stone * (creep * uDay * 1.5 + sun + bounce(p, n) + sky);
  }

  // The floor: worn flags, laid in rows
  vec3 floorLight(vec3 p, vec3 d, float px) {
    vec4 flag;
    float gap;
    float grazing = px / max(-d.y, 0.05);
    vec2 bump = slopes(p.xz + 3.0, vec2(8.5, 5.8), 0.25, 0.5 * (px + grazing), flag, gap);
    vec3 rough = normalize(vec3(-bump.x * 0.55, 1.0, -bump.y * 0.55));
    // Where it is polished only the slow dips are left
    vec3 n = vec3((flag.x - 0.5) * 0.018, 1.0, (flag.y - 0.5) * 0.022);
    n.xz += (noise(p.xz * 0.5).xy - 0.5) * 0.035 - bump * 0.02;
    n = normalize(n);
    vec3 stone = mix(vec3(0.60, 0.54, 0.46), vec3(0.47, 0.48, 0.51), flag.w) * weather(p.xz * 1.4) * (0.62 + 0.6 * flag.z) * (1.0 - 0.85 * gap);
    // Little light reaches the corner under the wall, or the foot of a column
    float corner = 0.35 + 0.65 * smoothstep(WALL, WALL + 9.0, p.z);
    for (int i = 0; i < 3; i++) corner *= 0.25 + 0.75 * smoothstep(7.0, 13.0, length(p.xz - pier(i)));
    vec3 c = stone * (sunAt(p) * clearOf(p) * uSun * max(dot(rough, -uRay), 0.0) * 0.95 + bounce(p, rough) * corner * 0.8);
    // Feet have polished it, so the window is mirrored there, a little drawn out
    vec3 m = reflect(d, n);
    if (m.z < -0.02) {
      float shine = 0.035 + 0.6 * pow(clamp(1.0 + dot(d, n), 0.0, 1.0), 3.0);
      shine *= (0.45 + 0.8 * flag.y) * (0.5 + 0.8 * noise(p.xz * 0.24).w) * (1.0 - gap);
      vec3 np;
      vec2 middle;
      vec3 sum = vec3(0.0);
      if (columns(p + m * 0.05, m, np, middle) > 1e5) for (int i = 0; i < 6; i++) {
        vec3 k = normalize(m + vec3(0.0, (float(i) - 2.5) * 0.011, 0.0));
        sum += castAt((p + k * (p.z / -k.z)).xy - MIDDLE.xy, 0.45 + 0.008 * p.z);
      }
      c += sum / 6.0 * shine * uDay * 1.5;
    }
    return c;
  }

  // Sunlit dust: thin shafts, each from one of the brightest groups of panes. A shaft is a soft straight thread,
  // so what a line of sight gathers from it depends only on how near the two lines pass, and at what angle.
  uniform vec2 uShafts[${SHAFTS}];
  uniform vec3 uTints[${SHAFTS}];
  vec3 beams(vec3 o, vec3 d, float far) {
    vec3 sum = vec3(0.0);
    float b = dot(d, uRay), k = 1.0 / max(1.0 - b * b, 1e-3);
    for (int i = 0; i < ${SHAFTS}; i++) {
      vec3 diff = o - MIDDLE - vec3(uShafts[i], 0.0);
      float along = dot(uRay, diff), ahead = dot(d, diff);
      float t = (b * along - ahead) * k, s = (along - b * ahead) * k;
      if (s < 0.0 || t < 0.0) continue;
      vec3 off = diff + d * t - uRay * s;
      float wide = 0.46 + 0.0042 * s, r = length(off);
      if (r > 3.0 * wide) continue;
      vec3 p = o + d * t;
      float side = dot(off, normalize(cross(d, uRay)));
      // Finer threads inside it, and slow smoke
      float thread = 0.45 + 1.1 * noise(vec2(side * 3.4 + float(i) * 23.0, s * 0.012 + uTime * 0.03)).x;
      float smoke = 0.25 + 1.5 * noise(vec2(s * 0.11 - uTime * 0.12, float(i) * 9.0 + side * 0.4)).y * noise(vec2(s * 0.031 + uTime * 0.04, float(i) * 5.0)).z * 2.0;
      vec3 lit = castAt(uShafts[i], 1.1);
      sum += uTints[i] * max(lit.r, max(lit.g, lit.b)) * exp(-r * r / (wide * wide)) * wide * sqrt(k) * thread * smoke
        * smoothstep(-0.5, 2.5, far - t) * clearOf(p) * exp(-s * 0.007);
    }
    float g = 0.45, c = dot(d, -uRay);
    float phase = (1.0 - g * g) / pow(1.0 + g * g - 2.0 * g * c, 1.5);
    return sum * phase * uAir * uSun;
  }

  void main() {
    vec3 d = normalize(vec3(vScreen * uTan + uShift, -1.0));
    vec3 c = vec3(0.0);
    float tWall = (uEye.z - WALL) / -d.z;
    float tFloor = d.y < 0.0 ? -uEye.y / d.y : 1e6;
    float far;
    bool onGlass = false;
    vec3 np, n0;
    vec2 middle;
    float tPier = columns(uEye, d, np, middle);
    if (tPier < min(tFloor, tWall)) {
      far = tPier;
      vec3 p = uEye + d * far;
      float px = uPixel * far, gap = 0.0;
      vec4 drum = vec4(0.5);
      vec2 at = vec2(atan(np.x, np.z) * 3.0 + middle.x, p.y);
      if (np.y < 0.5) {
        // Tall drums, with a joint wherever one stands on the next
        vec2 bump = slopes(vec2(at.x * 0.6, p.y), vec2(90.0, 13.0), 0.8, px, drum, gap);
        np = normalize(np + (vec3(np.z, 0.0, -np.x) * -bump.x + vec3(0.0, -bump.y, 0.0)) * 0.4);
      }
      // The hollows between the shafts are dark
      float deep = p.y > 4.2 ? smoothstep(3.95, 5.1, length(p.xz - middle)) : smoothstep(0.0, 1.6, p.y);
      c = stoneLight(p, np, at, px, false) * (0.12 + 0.88 * deep) * (1.0 - 0.55 * gap) * (0.75 + 0.45 * drum.z);
    } else if (tFloor < tWall) {
      far = tFloor;
      vec3 p = uEye + d * far;
      c = floorLight(p, d, uPixel * far);
    } else {
      vec3 p = uEye + d * tWall;
      vec2 q = p.xy - MIDDLE.xy;
      float px = uPixel * tWall;
      far = tWall;
      if (length(q) > RIM + 7.2) {
        vec4 block;
        float gap;
        vec2 bump = slopes(p.xy, vec2(9.5, 4.9), 1.0, px, block, gap);
        vec3 n = normalize(vec3(-bump * 1.1, 1.0));
        // Darker toward the floor and away from the light, as if the lamps were out
        float dim = (0.3 + 0.7 * smoothstep(0.0, 16.0, p.y)) * smoothstep(150.0, 25.0, length(q));
        c = stoneLight(p, n, p.xy, px, false) * (0.5 + 0.7 * block.z) * (1.0 - 0.62 * gap) * dim;
      } else {
        // Into the thickness of the wall
        float t = max(0.0, tWall - 0.7 / -d.z);
        vec3 o = uEye - MIDDLE;
        bool hit = false;
        vec3 s = o + d * t;
        for (int i = 0; i < 40; i++) {
          s = o + d * t;
          if (s.z < 0.0) break;
          float e = carved(s);
          if (e < 0.35 * px + 0.002) { hit = true; break; }
          t += e * 0.9;
        }
        far = t;
        if (hit) {
          vec3 n = carvedNormal(s, max(0.012, 0.4 * px));
          n = normalize(n + (noise(s.xy * 2.6 + s.z * 3.0).xyz - 0.5) * 0.22 + (noise(s.xy * 0.8 + s.z).yzw - 0.5) * 0.2);
          c = stoneLight(s + MIDDLE, n, s.xy, px, s.z < WALL - 0.02);
          // Joints between the stones of the ring
          float r = length(s.xy);
          if (r > RIM + 0.4) {
            float a = atan(s.y, s.x) / (2.0 * HALF) * 3.0;
            float cut = abs(fract(a) - 0.5) * 2.0 * HALF / 3.0 * r * 2.0;
            c *= 0.55 + 0.45 * smoothstep(0.0, 0.1 + px, (HALF / 1.5 * r - cut) * 0.5) ;
          }
        } else {
          float tg = uEye.z / -d.z;
          vec2 w = (uEye + d * tg).xy - MIDDLE.xy;
          far = tg;
          onGlass = true;
          float lead, solder;
          vec3 g = glass(w, px, lead, solder);
          // The sky behind is not even
          float cloud = 0.7 + 0.6 * noise(w * 0.05 + vec2(uTime * 0.02, 0.0)).x + 0.012 * w.y;
          // Stone in front keeps some of the light from the glass beside it
          float near = smoothstep(0.0, 0.9, bars(w) - BAR + 0.1) * 0.35 + 0.65;
          c = g * cloud * uDay * near * 1.35;
          // Lead: dull grey and round, catching a little of the light inside, brighter where it is soldered
          vec2 e = vec2(1.0, 0.0) / ${num(2048 / (2 * SPAN))};
          vec2 uv = w / (2.0 * SPAN) + 0.5;
          float el = texture2D(uEdge, uv).x;
          vec2 slope = vec2(texture2D(uEdge, uv + e.xy / (2.0 * SPAN)).x, texture2D(uEdge, uv + e.yx / (2.0 * SPAN)).x) - el;
          vec3 n = normalize(vec3(-slope * 26.0 * smoothstep(0.07, 0.0, abs(el - 0.03)), 0.55));
          float dull = 0.5 + 0.8 * noise(w * 9.0).x;
          vec3 metal = vec3(0.05, 0.055, 0.065) * (0.18 + pow(max(dot(n, normalize(vec3(-0.45, 0.7, 0.55))), 0.0), 5.0) * 2.2 + 0.7 * solder) * dull * uDay * 0.35;
          metal += castAt(w, 0.5) * 0.03 * uDay;
          c = mix(c, metal, lead);
        }
      }
    }
    // The glass outshines the dust in front of it
    c += beams(uEye, d, far) * (onGlass ? 0.4 : 1.0);
    gl_FragColor = vec4(max(c, 0.0), 1.0);
  }
`;

/** Dust: it can be seen only where it drifts through coloured light */
export const DUST_VERTEX = /* glsl */ `
  precision highp float;
  attribute vec4 aSeed; // position holds the place on the window that the light on it comes from
  uniform vec3 uEye;
  uniform vec2 uShift;
  uniform float uTan, uAspect, uTime, uRows;
  varying vec3 vLight;
  const float SPAN = ${num(SPAN)};
  ${SUN}
  void main() {
    // A box that slants with the light, so that few specks are wasted in the dark
    vec3 way = vec3(0.35 * sin(uTime * 0.11 + aSeed.w * 40.0), 0.3 * sin(uTime * 0.09 + aSeed.x * 50.0) , 0.4 * sin(uTime * 0.07 + aSeed.y * 60.0));
    vec2 w = position.xy + way.xy * 0.8;
    float z = fract(aSeed.z + way.z * 0.01 + uTime * 0.0012) * 80.0;
    vec3 p = vec3(w, 0.0) + MIDDLE + uRay * (z / uRay.z);
    float depth = uEye.z - p.z;
    vec2 s = ((p.xy - uEye.xy) / depth - uShift) / uTan;
    float glint = 0.35 + 0.65 * pow(0.5 + 0.5 * sin(uTime * (0.6 + aSeed.w) + aSeed.x * 90.0), 6.0);
    vLight = castAt(w, 0.5 + 0.006 * z) * uSun * glint * (0.35 + aSeed.w * aSeed.w * 1.6) * step(0.0, p.y) * 0.16;
    gl_Position = depth > 1.0 ? vec4(s.x / uAspect, s.y, 0.0, 1.0) : vec4(9.0, 9.0, 9.0, 1.0);
    gl_PointSize = clamp(uRows * 0.11 * (0.6 + aSeed.w) / uTan / depth, 1.6, 7.0);
  }
`;
export const DUST_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec3 vLight;
  void main() {
    float r = length(gl_PointCoord - 0.5) * 2.0;
    gl_FragColor = vec4(vLight * smoothstep(1.0, 0.2, r), 1.0);
  }
`;
