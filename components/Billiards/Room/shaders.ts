import { SIZE } from '@/lib/billiards/light-table';

/** Radius of the ball. Its middle bounces on the wall of the mathematical table, so the cushion stands this far outside. */
export const BALL = 0.026;
/** Half the width and height of the sheet that the light is gathered on */
export const SHEET = { x: 1.04, y: 0.84 };
/** How high the lamp hangs over the cloth */
const LAMP = 1.15;

const f = (x: number) => x.toFixed(5);

/** The wall for a mix of the three tables, found from the direction it faces, so that it changes shape and stays smooth */
const WALL = /* glsl */ `
  uniform vec3 uMix; // shares of ellipse, circle and stadium
  vec2 wall(vec2 n, float side) {
    const vec2 S = vec2(${f(SIZE.a)}, ${f(SIZE.b)});
    vec2 e = S * S * n / length(S * n);
    return uMix.x * e + uMix.y * ${f(SIZE.circle)} * n + uMix.z * (vec2(side * ${f(SIZE.side)}, 0.0) + ${f(SIZE.end)} * n);
  }
`;

const NOISE = /* glsl */ `
  float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float noise(vec2 p) {
    vec2 i = floor(p), g = fract(p);
    g = g * g * (3.0 - 2.0 * g);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), g.x), mix(hash(i + vec2(0, 1)), hash(i + 1.0), g.x), g.y);
  }
  float many(vec2 p) { return 0.5 * noise(p) + 0.25 * noise(p * 2.03 + 7.1) + 0.15 * noise(p * 4.1 + 3.3) + 0.1 * noise(p * 8.3 + 1.7); }
`;

/** The lamp, the room round the table, and the light gathered on the cloth */
const LIGHT = /* glsl */ `
  uniform float uLamp;
  uniform sampler2D uSheet; // r, g: the first ball's light, fading fast and slowly. b, a: the second ball's.
  uniform float uGain;
  const vec3 LAMPLIGHT = vec3(1.0, 0.80, 0.56);
  vec2 onSheet(vec2 p) { return p / vec2(${f(2 * SHEET.x)}, ${f(2 * SHEET.y)}) + 0.5; }

  /** Lamplight falling on a place with a given normal. The shade cuts it off outside a cone. */
  float lamp(vec3 p, vec3 n) {
    vec3 l = vec3(0.0, 0.0, ${f(LAMP)}) - p;
    float d = length(l);
    l /= d;
    float cone = (0.10 + 0.90 * smoothstep(0.66, 1.0, l.z));
    return uLamp * max(dot(n, l), 0.0) * cone * ${f(LAMP * LAMP)} / (d * d);
  }

  /** What the varnish and the ball mirror: a dark panelled room, tall windows with the last of the day in them, two wall lights */
  vec3 room(vec3 d) {
    float az = atan(d.x, d.y);
    float up = d.z / max(length(d.xy), 0.05);
    vec3 c = mix(vec3(0.010, 0.0065, 0.0045), vec3(0.0035, 0.0035, 0.005), smoothstep(-0.2, 0.9, up));
    float k = az * 2.1;
    float cell = abs(fract(k) - 0.5);
    float pane = smoothstep(0.17, 0.13, cell) * smoothstep(0.03, 0.05, up) * smoothstep(0.98 - cell * cell * 5.0, 0.9 - cell * cell * 5.0, up);
    float bars = smoothstep(0.004, 0.012, abs(cell)) * smoothstep(0.004, 0.014, abs(fract(up * 4.6) - 0.5) / 4.6 * 2.0);
    c += pane * mix(0.25, 1.0, bars) * mix(vec3(0.020, 0.034, 0.066), vec3(0.036, 0.056, 0.092), smoothstep(0.9, 0.1, up)) * (0.55 + 0.45 * cos(az * 1.0 + 0.6));
    vec2 q = vec2((fract(k + 0.5) - 0.5) / 2.1, up - 0.13);
    float light = exp(-dot(q, q) * 1400.0) + 0.10 * exp(-dot(q, q) * 60.0) + 0.05 * exp(-q.x * q.x * 60.0 - (up - 0.24) * (up - 0.24) * 16.0);
    c += vec3(1.0, 0.55, 0.22) * light * 0.75;
    // Panelling below the windows, each panel sunk in its frame
    vec2 panel = vec2(abs(fract(az * 4.2) - 0.5) / 4.2, abs(up + 0.085));
    float sunk = max(panel.x - 0.092, panel.y - 0.068);
    c *= 1.0 - 0.45 * smoothstep(0.004, -0.004, sunk) + 0.7 * smoothstep(0.007, 0.0, abs(sunk)) * step(panel.y, 0.08);
    c *= 1.0 + 0.9 * smoothstep(0.008, 0.0, abs(up - 0.012));
    return c;
  }

  /** Threads of light: new ones white gold, older ones deep gold, and white wherever many crowd together */
  vec3 threads(vec4 s) {
    vec2 much = s.ga * uGain;
    float sum = much.x + much.y;
    much /= 1.0 + 0.09 * sum + 0.006 * sum * sum; // as film does, take in less and less
    vec2 young = clamp(s.rb / (s.ga + 1e-4), 0.0, 1.0);
    vec3 gold = mix(vec3(1.0, 0.31, 0.045), vec3(1.0, 0.60, 0.19), smoothstep(0.0, 0.75, young.x));
    vec3 ice = mix(vec3(0.10, 0.32, 1.0), vec3(0.30, 0.62, 1.0), young.y);
    vec3 c = gold * much.x + ice * much.y;
    float all = much.x + much.y;
    return c + vec3(1.0, 0.86, 0.62) * 0.17 * all * all / (1.0 + 0.10 * all);
  }
  /** The same light, spread out: what falls on things near the threads */
  vec3 spill(vec2 p) {
    vec4 s = vec4(0.0);
    for (int i = 0; i < 4; i++) {
      vec2 o = vec2(i < 2 ? -1.0 : 1.0, i % 2 == 0 ? -1.0 : 1.0);
      s += 0.16 * textureLod(uSheet, onSheet(p + o * 0.022), 5.0) + 0.09 * textureLod(uSheet, onSheet(p + o * 0.055), 6.0);
    }
    vec2 much = s.ga * uGain;
    much /= 1.0 + 0.9 * (much.x + much.y);
    return vec3(1.0, 0.52, 0.17) * much.x + vec3(0.22, 0.5, 1.0) * much.y;
  }
`;

export const CLOTH_VERTEX = /* glsl */ `
  ${WALL}
  attribute vec3 aRim; // the way the wall faces, and which end of a straight side
  attribute float aOut;
  varying vec3 vPos;
  varying float vOut;
  void main() {
    vPos = vec3((wall(aRim.xy, aRim.z) + aRim.xy * ${f(BALL + 0.02)}) * aOut, 0.0);
    vOut = aOut;
    gl_Position = projectionMatrix * viewMatrix * vec4(vPos, 1.0);
  }
`;

export const CLOTH_FRAGMENT = /* glsl */ `
  ${NOISE}
  ${LIGHT}
  uniform vec4 uBalls[2]; // place, and how much of it is there
  uniform float uPins;
  uniform float uFine;
  varying vec3 vPos;
  varying float vOut;
  void main() {
    vec2 p = vPos.xy;
    vec3 view = normalize(cameraPosition - vPos);
    float texel = max(length(dFdx(p)), length(dFdy(p)));

    // Wool: a brushed nap, lying mostly one way, with fibres that show from close by
    float brushed = many(p * vec2(7.0, 26.0));
    float fibre = noise(p * vec2(330.0, 900.0) + 1.2 * noise(p * 60.0));
    float weave = noise(p * 1500.0);
    float close = 1.0 - smoothstep(0.0006, 0.0028, texel);
    float nap = 0.80 + 0.42 * (brushed - 0.5) + close * (0.75 * (fibre - 0.5) + 0.35 * (weave - 0.5));
    vec3 wool = vec3(0.0020, 0.040, 0.0245) * nap;
    float sheen = pow(1.0 - clamp(view.z, 0.0, 1.0), 3.0);

    float lit = lamp(vPos, vec3(0, 0, 1));
    float shade = 1.0;
    for (int i = 0; i < 2; i++) {
      vec3 b = vec3(uBalls[i].xy, ${f(BALL)}) - vPos;
      vec3 l = normalize(vec3(0.0, 0.0, ${f(LAMP)}) - vPos);
      float off = length(b - l * max(dot(b, l), 0.0));
      float under = length(b.xy) / ${f(BALL)};
      shade *= 1.0 - uBalls[i].w * max(0.85 * smoothstep(${f(BALL * 1.12)}, ${f(BALL * 0.62)}, off), 0.55 * exp(-under * under * 1.1));
    }
    float rim = 1.0 - smoothstep(0.90, 1.0, vOut);
    float nook = 0.34 + 0.66 * rim;
    vec3 c = LAMPLIGHT * lit * shade * nook * (wool * 3.6 + vec3(0.006, 0.050, 0.030) * sheen * (0.25 + 0.6 * nap));
    c += wool * vec3(0.05, 0.07, 0.12) * nook;

    // Each focus is marked by a brass pin
    for (int i = 0; i < 2; i++) {
      vec2 q = p - vec2(i == 0 ? -1.0 : 1.0, 0.0) * ${f(Math.sqrt(SIZE.a ** 2 - SIZE.b ** 2))};
      float d = length(q), e = max(texel, 1e-5);
      float pin = uPins * smoothstep(0.0105 + e, 0.0105 - e, d);
      vec3 n = normalize(vec3(q * 60.0, 1.0));
      vec3 r = reflect(-view, n);
      vec3 brass = vec3(1.0, 0.68, 0.28) * (0.05 + 0.32 * lit + 1.6 * pow(max(dot(r, normalize(vec3(0, 0, ${f(LAMP)}) - vPos)), 0.0), 24.0) * uLamp);
      c *= 1.0 - uPins * 0.6 * smoothstep(0.022, 0.0105, d);
      c = mix(c, brass, pin);
    }

    vec4 s = texture2D(uSheet, onSheet(p));
    c += threads(s) * (1.0 - uFine) * (0.93 + 0.14 * nap) * shade;
    // The threads light the wool between them
    c += spill(p) * (wool * 5.0 + vec3(0.004, 0.0035, 0.0008)) * nook * mix(1.0, 0.5, uFine);
    gl_FragColor = vec4(c, 1.0);
  }
`;

export const RAIL_VERTEX = /* glsl */ `
  ${WALL}
  attribute vec3 aRim;
  attribute vec4 aCut;  // across the rail: how far out, how high, and its normal
  attribute float aBand;
  attribute vec3 aGone; // how far round the wall this is, for each table
  uniform vec3 uRound;
  varying vec3 vPos, vNormal;
  varying vec2 vIn, vOutward;
  varying vec3 vAlong; // along, across, whole way round
  flat varying float vBand;
  void main() {
    vIn = wall(aRim.xy, aRim.z);
    vOutward = aRim.xy;
    vPos = vec3(vIn + aRim.xy * aCut.x, aCut.y);
    vNormal = vec3(aRim.xy * aCut.z, aCut.w);
    float round = dot(uMix, uRound);
    vAlong = vec3(dot(uMix, aGone) * round, aCut.x, round);
    vBand = aBand;
    gl_Position = projectionMatrix * viewMatrix * vec4(vPos, 1.0);
  }
`;

export const RAIL_FRAGMENT = /* glsl */ `
  ${NOISE}
  ${LIGHT}
  varying vec3 vPos, vNormal;
  varying vec2 vIn, vOutward;
  varying vec3 vAlong;
  flat varying float vBand;
/** Walnut, with its grain running along the rail. The two halves are cut from one sheet and mirror each other. */
  vec3 walnut(vec2 q) {
    float wave = many(vec2(q.x * 1.7, q.y * 5.0));
    float rings = noise(vec2(q.x * 1.1 + 3.0 * wave, (q.y + 0.10 * wave) * 95.0));
    float streak = noise(vec2(q.x * 5.0, q.y * 420.0 + 30.0 * wave));
    float pore = smoothstep(0.72, 0.9, noise(vec2(q.x * 26.0, q.y * 900.0)));
    float figure = 0.5 + 0.5 * sin(q.x * 34.0 + 9.0 * wave + 4.0 * noise(q * vec2(7.0, 20.0)));
    vec3 c = mix(vec3(0.020, 0.0062, 0.0026), vec3(0.150, 0.050, 0.0165), clamp(0.22 + 0.62 * rings * rings + 0.30 * (streak - 0.4) + 0.12 * figure, 0.0, 1.0));
    return c * (1.0 - 0.5 * pore);
  }
  void main() {
    vec3 n = normalize(vNormal);
    vec3 view = normalize(cameraPosition - vPos);
    vec3 r = reflect(-view, n);
    vec3 toLamp = normalize(vec3(0.0, 0.0, ${f(LAMP)}) - vPos);
    float lit = lamp(vPos, n);
    float across = vAlong.y;
    float e = max(fwidth(across), 1e-5);
    float edge = 1.0 - clamp(dot(n, view), 0.0, 1.0);
    float fresnel = 0.04 + 0.96 * edge * edge * edge * edge * edge;
    float glint = max(dot(r, toLamp), 0.0);
    // Light from the threads comes from the inner side, just over the cloth
    vec3 near = spill(vIn - vOutward * 0.045);
    float facing = clamp(0.30 - 0.75 * dot(n.xy, vOutward) + 0.18 * n.z, 0.0, 1.0);
    float away = exp(-max(across - 0.03, 0.0) * 5.5);
    vec3 warm = near * facing * away;
    vec3 c;
    if (vBand < 0.5) {
      float nap = 0.8 + 0.5 * (many(vAlong.xy * vec2(9.0, 60.0)) - 0.5) + 0.35 * (noise(vAlong.xy * 700.0) - 0.5) * (1.0 - smoothstep(0.0006, 0.003, e));
      vec3 wool = vec3(0.0020, 0.040, 0.0245) * nap;
      float low = smoothstep(-0.004, 0.022, vPos.z);
      c = wool * (LAMPLIGHT * lit * 3.6 + vec3(0.05, 0.07, 0.12)) * low + LAMPLIGHT * lit * vec3(0.006, 0.050, 0.030) * edge * edge * 0.6;
      c += warm * (wool * 5.0 + vec3(0.035, 0.040, 0.012));
    } else if (vBand < 1.5) {
      vec3 wood = walnut(vec2(abs(vAlong.x - 0.5 * vAlong.z), across + step(0.0, -vPos.z) * vPos.z));
      // A thin line of pale wood let into the dark, and mother of pearl at even steps
      if (vPos.z > 0.03) {
        float inlay = smoothstep(0.0016 + e, 0.0016 - e, abs(across - 0.106));
        wood = mix(wood, vec3(0.42, 0.25, 0.10), inlay * 0.85);
        float every = vAlong.z / 20.0;
        vec2 q = vec2((fract(vAlong.x / every) - 0.5) * every, across - 0.165);
        float d = abs(q.x) / 0.021 + abs(q.y) / 0.0125 - 1.0;
        float w = max(fwidth(d), 1e-4);
        float pearl = smoothstep(w, -w, d) * step(0.0, 1.0 - d);
        float lustre = noise(q * 160.0 + vec2(dot(view.xy, vec2(6.0)), 0.0));
        wood = mix(wood, mix(vec3(0.55, 0.48, 0.40), vec3(0.40, 0.55, 0.56), lustre), pearl);
        wood *= 1.0 - 0.6 * (smoothstep(3.0 * w + 0.1, 0.0, abs(d)) * (1.0 - pearl)) * step(abs(d), 0.4);
      }
      c = wood * (LAMPLIGHT * lit * 1.9 + vec3(0.030, 0.036, 0.055) * (0.5 + 0.5 * n.z)) + wood * warm * 5.5;
      // Varnish
      c += fresnel * room(r) * 2.2 + LAMPLIGHT * uLamp * (0.10 * smoothstep(0.972, 1.0, glint) + 0.035 * pow(glint, 14.0)) * smoothstep(0.35, 0.7, toLamp.z);
      c += near * 0.55 * away * pow(clamp(dot(r, normalize(vec3(-vOutward, 0.12))), 0.0, 1.0), 5.0);
    } else {
      vec3 brass = vec3(1.0, 0.62, 0.24);
      float worn = 0.75 + 0.5 * many(vAlong.xy * vec2(14.0, 200.0));
      c = brass * worn * (0.16 * lit * LAMPLIGHT + vec3(0.012, 0.012, 0.015) + room(r) * 1.3);
      c += brass * LAMPLIGHT * uLamp * (2.6 * pow(glint, 60.0) + 0.35 * pow(glint, 8.0)) * smoothstep(0.3, 0.7, toLamp.z);
      c += brass * (warm * 1.1 + near * 1.5 * away * pow(clamp(dot(r, normalize(vec3(-vOutward, 0.15))), 0.0, 1.0), 3.0));
    }
    gl_FragColor = vec4(c, 1.0);
  }
`;

export const FLOOR_VERTEX = /* glsl */ `
  varying vec3 vPos;
  void main() { vPos = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }
`;

/** Old parquet, lit past the shadow of the table */
export const FLOOR_FRAGMENT = /* glsl */ `
  ${NOISE}
  ${LIGHT}
  varying vec3 vPos;
  void main() {
    vec2 p = vPos.xy;
    vec3 view = normalize(cameraPosition - vPos);
    // Herringbone: blocks four times as long as they are wide
    vec2 q = mat2(0.7071, -0.7071, 0.7071, 0.7071) * p / 0.085;
    vec2 i = floor(q);
    float k = mod(i.x - i.y, 8.0);
    bool lying = k < 4.0;
    vec2 block = lying ? vec2(i.x - k, i.y) : vec2(i.x, i.y - (7.0 - k));
    vec2 in_ = q - block;
    if (!lying) in_ = in_.yx;
    float w = max(fwidth(q.x) + fwidth(q.y), 1e-4) * 0.7;
    float gap = min(min(in_.y, 1.0 - in_.y), min(in_.x, 4.0 - in_.x));
    float seam = smoothstep(0.0, 0.05 + w, gap);
    float tone = hash(block + (lying ? 0.0 : 91.0));
    float grain = noise(vec2(in_.x * 1.3 + 40.0 * tone, in_.y * 9.0)) * 0.6 + 0.4 * noise(vec2(in_.x * 3.0, in_.y * 34.0 + 50.0 * tone));
    vec3 wood = mix(vec3(0.050, 0.020, 0.009), vec3(0.165, 0.070, 0.028), 0.25 + 0.45 * tone + 0.45 * (grain - 0.5)) * mix(0.35, 1.0, seam);
    // Far off, the blocks are finer than the screen can show
    float blur = smoothstep(0.45, 1.6, w);
    wood = mix(wood, vec3(0.090, 0.038, 0.016), blur);
    seam = mix(seam, 0.85, blur);
    tone = mix(tone, 0.5, blur);
    grain = mix(grain, 0.5, blur);
    // The table's shadow, thrown wide by a lamp that hangs low
    float past = length(p / vec2(1.95, 1.45));
    float lit = smoothstep(0.86, 1.22, past) * exp(-1.1 * max(past - 1.0, 0.0));
    vec3 c = wood * LAMPLIGHT * lit * 0.20 * uLamp + wood * vec3(0.10, 0.13, 0.24) * smoothstep(0.55, 1.3, past);
    vec3 r = reflect(-view, normalize(vec3((tone - 0.5) * 0.03, (grain - 0.5) * 0.03, 1.0)));
    float edge = 1.0 - clamp(dot(r, vec3(0, 0, 1)), 0.0, 1.0);
    c += room(r) * (0.05 + 0.6 * pow(edge, 4.0)) * seam * smoothstep(0.7, 1.4, past);
    gl_FragColor = vec4(c, 1.0);
  }
`;

export const WALLS_FRAGMENT = /* glsl */ `
  ${LIGHT}
  varying vec3 vPos;
  void main() { gl_FragColor = vec4(room(normalize(vPos - cameraPosition * vec3(0.6, 0.6, 1.0))) * 0.8, 1.0); }
`;

export const BALL_VERTEX = /* glsl */ `
  uniform vec3 uAt;
  varying vec3 vPos, vNormal;
  void main() {
    vNormal = position;
    vPos = uAt + position * ${f(BALL)};
    gl_Position = projectionMatrix * viewMatrix * vec4(vPos, 1.0);
  }
`;

/** Polished ivory-white resin. Its lower half mirrors the cloth and the threads that lie on it. */
export const BALL_FRAGMENT = /* glsl */ `
  ${LIGHT}
  uniform vec3 uTint;
  uniform float uThere;
  varying vec3 vPos, vNormal;
  void main() {
    vec3 n = normalize(vNormal);
    vec3 view = normalize(cameraPosition - vPos);
    vec3 r = reflect(-view, n);
    vec3 toLamp = normalize(vec3(0.0, 0.0, ${f(LAMP)}) - vPos);
    float edge = 1.0 - clamp(dot(n, view), 0.0, 1.0);
    float fresnel = 0.05 + 0.75 * edge * edge * edge * edge;
    float wrap = clamp((dot(n, toLamp) + 0.25) / 1.25, 0.0, 1.0);
    vec3 c = uTint * (LAMPLIGHT * wrap * wrap * 0.80 * (0.35 + 0.65 * uLamp) * smoothstep(0.5, 0.9, toLamp.z) + vec3(0.02, 0.022, 0.03));
    c += uTint * vec3(0.003, 0.036, 0.022) * clamp(-n.z + 0.35, 0.0, 1.0);
    vec3 seen;
    if (r.z < -0.02) {
      vec2 hit = vPos.xy - r.xy * vPos.z / r.z;
      seen = vec3(0.004, 0.05, 0.03) * lamp(vec3(hit, 0.0), vec3(0, 0, 1)) + threads(textureLod(uSheet, onSheet(hit), 2.0)) * 0.9;
    } else seen = room(r) * 2.0;
    c += seen * fresnel * 1.6;
    // The lamp, mirrored: a bright ring of shade with the bulb inside
    float m = dot(r, toLamp);
    c += LAMPLIGHT * uLamp * (1.9 * smoothstep(0.972, 0.982, m) + 0.10 * pow(max(m, 0.0), 30.0));
    c += spill(vPos.xy) * uTint * (0.25 + 0.5 * clamp(-n.z, 0.0, 1.0)) * 0.5;
    gl_FragColor = vec4(c, uThere);
  }
`;

/** The newest strokes and the preview of a shot, drawn at the sharpness of the screen */
export const TRAIL_VERTEX = /* glsl */ `
  attribute vec4 aEnds;
  attribute vec2 aInk; // how far the ball had run at its start, and which ball. 2 is the preview.
  uniform vec2 uScreen;
  uniform float uWide;
  varying float vAcross, vRun;
  flat varying float vInk;
  varying vec2 vAt;
  void main() {
    vec4 a = projectionMatrix * viewMatrix * vec4(aEnds.xy, 0.0012, 1.0);
    vec4 b = projectionMatrix * viewMatrix * vec4(aEnds.zw, 0.0012, 1.0);
    // Cut a stroke that starts behind the eye
    float near = 0.03;
    if (a.w < near && b.w > near) a = mix(b, a, (b.w - near) / (b.w - a.w));
    if (b.w < near && a.w > near) b = mix(a, b, (a.w - near) / (a.w - b.w));
    vec2 d = (b.xy / b.w - a.xy / a.w) * uScreen;
    d /= max(length(d), 1e-4);
    vec4 p = mix(a, b, position.x);
    float wide = clamp(uWide / p.w, 1.3, 5.0) * 2.5;
    p.xy += vec2(-d.y, d.x) * position.y * wide / uScreen * p.w;
    vAcross = position.y;
    vAt = mix(aEnds.xy, aEnds.zw, position.x);
    vRun = aInk.x + distance(aEnds.xy, vAt);
    vInk = aInk.y;
    gl_Position = a.w < near && b.w < near ? vec4(2.0, 2.0, 2.0, 1.0) : p;
  }
`;

export const TRAIL_FRAGMENT = /* glsl */ `
  uniform float uRun, uTail, uHot, uFine, uAim;
  varying float vAcross, vRun;
  flat varying float vInk;
  varying vec2 vAt;
  void main() {
    float line = exp(-vAcross * vAcross * 6.5);
    vec3 c;
    if (vInk > 1.5) {
      float dots = smoothstep(0.25, 0.45, abs(fract(vRun / 0.032) - 0.5));
      c = vec3(1.0, 0.90, 0.72) * uAim * 0.75 * dots * exp(-vRun * 0.42);
    } else {
      float age = uRun - vRun;
      vec3 old = vInk < 0.5 ? vec3(1.0, 0.52, 0.15) : vec3(0.22, 0.52, 1.0);
      vec3 hot = vInk < 0.5 ? vec3(1.0, 0.80, 0.48) : vec3(0.60, 0.82, 1.0);
      c = old * uFine * 0.95 + hot * uHot * exp(-max(age, 0.0) / uTail);
    }
    gl_FragColor = vec4(c * line, 1.0);
  }
`;

/** Lays one piece of path on the sheet. Pieces end square, so that they join without a bright spot. */
export const LAY_VERTEX = /* glsl */ `
  attribute vec4 aEnds;
  attribute float aInk;
  uniform float uHalf;
  varying float vAcross;
  flat varying float vInk;
  void main() {
    vec2 d = aEnds.zw - aEnds.xy;
    d /= max(length(d), 1e-7);
    vec2 p = mix(aEnds.xy, aEnds.zw, position.x) + vec2(-d.y, d.x) * position.y * uHalf;
    vAcross = position.y;
    vInk = aInk;
    gl_Position = vec4(p / vec2(${f(SHEET.x)}, ${f(SHEET.y)}), 0.0, 1.0);
  }
`;

export const LAY_FRAGMENT = /* glsl */ `
  varying float vAcross;
  flat varying float vInk;
  void main() {
    float x = exp(-vAcross * vAcross * 4.5);
    gl_FragColor = vInk < 0.5 ? vec4(x, x, 0.0, 0.0) : vec4(0.0, 0.0, x, x);
  }
`;

export const FADE_FRAGMENT = /* glsl */ `
  uniform vec4 uKeep;
  void main() { gl_FragColor = uKeep; }
`;

export const SPARK_VERTEX = /* glsl */ `
  attribute vec2 aAt;
  uniform float uSize;
  void main() {
    gl_Position = projectionMatrix * viewMatrix * vec4(aAt, 0.012, 1.0);
    gl_PointSize = uSize / gl_Position.w;
  }
`;

export const SPARK_FRAGMENT = /* glsl */ `
  uniform float uThere;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    float x = 1.6 * smoothstep(0.34, 0.20, d) + 0.35 * exp(-d * d * 9.0) * (1.0 - d);
    if (d > 1.0) discard;
    gl_FragColor = vec4(vec3(1.0, 0.82, 0.52) * x * uThere, 1.0);
  }
`;

export const CUE_VERTEX = /* glsl */ `
  varying vec3 vPos, vNormal;
  varying float vAlong;
  void main() {
    vAlong = position.x;
    vNormal = mat3(modelMatrix) * normal;
    vPos = (modelMatrix * vec4(position, 1.0)).xyz;
    gl_Position = projectionMatrix * viewMatrix * vec4(vPos, 1.0);
  }
`;

export const CUE_FRAGMENT = /* glsl */ `
  ${LIGHT}
  uniform float uThere;
  varying vec3 vPos, vNormal;
  varying float vAlong;
  void main() {
    vec3 n = normalize(vNormal);
    vec3 view = normalize(cameraPosition - vPos);
    float x = -vAlong;
    vec3 wood = mix(vec3(0.50, 0.30, 0.13), vec3(0.09, 0.028, 0.012), smoothstep(0.78, 0.80, x));
    if (x < 0.028) wood = vec3(0.62, 0.55, 0.44);
    if (x < 0.008) wood = vec3(0.05, 0.10, 0.13);
    if (abs(x - 0.79) < 0.012) wood = vec3(0.95, 0.58, 0.2);
    vec3 l = normalize(vec3(0.0, 0.0, ${f(LAMP)}) - vPos);
    vec3 c = wood * (LAMPLIGHT * (0.75 * max(dot(n, l), 0.0)) * smoothstep(0.35, 0.9, l.z) + 0.03);
    c += LAMPLIGHT * 0.5 * pow(max(dot(reflect(-view, n), l), 0.0), 40.0);
    gl_FragColor = vec4(c, uThere);
  }
`;
