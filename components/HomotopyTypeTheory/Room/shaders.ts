import { PLACES } from '@/lib/homotopy-type-theory/flower';
import { COLUMNS } from '@/lib/homotopy-type-theory/ropes';

const num = (v: number) => v.toFixed(5);
const NOISE = /* glsl */ `
  float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
`;

/** What everything in the court shares: where the columns are, the two lights, and what stands in their way */
const COURT = /* glsl */ `
  ${NOISE}
  const float PI = 3.14159265;
  const int COLUMNS = ${COLUMNS.length};
  uniform vec3 uColumn[COLUMNS]; // x, z and radius; the golden one is first
  uniform sampler2D uTop; // from above: the height of the topmost silk, and ten less the height of its underside
  uniform sampler2D uDye; // from above: its colour
  uniform sampler2D uLit; // from above: how much lamplight gets to the topmost thing and to the floor, and how much sky each can see
  uniform vec3 uPlan; // the square of floor in those pictures: its middle, and half its side
  uniform vec3 uLamp;
  uniform vec3 uPool; // the middle of the lamp's beam on the floor, and how wide it is
  uniform vec2 uWave; // a ring of stronger light that runs over the ropes: how far out it is, and how strong
  uniform vec3 uMoon;
  uniform float uDawn; // how far the lamplight is up, 0 to 1
  uniform sampler2D uStone;
  const vec3 LAMPLIGHT = vec3(1.0, 0.76, 0.50) * 290.0;
  const vec3 MOONLIGHT = vec3(0.34, 0.50, 0.95) * 0.62;
  const vec3 DUSK = vec3(0.0075, 0.0105, 0.022);

  vec2 planUv(vec2 xz) { return vec2(xz.x - uPlan.x, uPlan.y - xz.y) / (2.0 * uPlan.z) + 0.5; }
  vec2 silkAt(vec2 xz) { vec2 t = texture2D(uTop, planUv(xz)).xy; return vec2(t.x, 10.0 - t.y); }
  /** Lamplight and sky at a place, between the floor and the topmost silk there */
  vec2 litAt(vec3 p) {
    vec4 t = texture2D(uLit, planUv(p.xz));
    return mix(t.yw, t.xz, smoothstep(0.0, 1.0, clamp(p.y / max(silkAt(p.xz).x, 0.05), 0.0, 1.0)));
  }

  /** How much of a light gets past the columns. A far light has a soft edged shadow. */
  float pastColumns(vec3 p, vec3 d, float reach, float soft, float self) {
    float lit = 1.0;
    vec2 e = normalize(d.xz);
    for (int i = 0; i < COLUMNS; i++) {
      if (abs(self - float(i)) < 0.5) continue;
      vec2 q = uColumn[i].xy - p.xz;
      float along = dot(q, e), off = abs(q.x * e.y - q.y * e.x);
      if (along < 0.0 || along > reach) continue;
      float w = 0.02 + soft * along;
      lit *= smoothstep(-w, w, off - uColumn[i].z);
    }
    return lit;
  }
  /** It is darker close to a column */
  float walls(vec3 p) {
    float open = 1.0;
    for (int i = 0; i < COLUMNS; i++) open *= 1.0 - 0.55 * exp(-max(length(p.xz - uColumn[i].xy) - uColumn[i].z, 0.0) * 3.2) * exp(-p.y * 0.25);
    return open;
  }
  /** Lamplight on a place, before anything stands in its way: a pool on the court, with a soft edge */
  vec3 lampOn(vec3 p) {
    vec3 v = uLamp - p;
    float pool = 1.0 - smoothstep(0.45 * uPool.z, 1.25 * uPool.z, length(p.xz - uPool.xy));
    float high = 1.0 - 0.6 * smoothstep(1.5, 7.0, p.y);
    float w = (length(p.xz) - uWave.x) / 1.5;
    return LAMPLIGHT * uDawn * (0.06 + 0.94 * pool) * (1.0 + uWave.y * exp(-w * w)) * high / (55.0 + 0.45 * dot(v, v));
  }
  /** The night all round, for what is polished or wet */
  vec3 night(vec3 d) {
    float up = clamp(d.y, 0.0, 1.0);
    vec3 c = mix(vec3(0.030, 0.034, 0.055), vec3(0.045, 0.075, 0.17), smoothstep(0.0, 0.6, up)) * (1.0 - 0.45 * smoothstep(0.7, 1.0, up));
    c += MOONLIGHT * 0.9 * pow(max(dot(d, uMoon), 0.0), 24.0);
    vec3 l = normalize(uLamp);
    c += vec3(1.0, 0.68, 0.38) * uDawn * (1.9 * smoothstep(0.90, 0.985, dot(d, l)) + 0.25 * pow(max(dot(d, l), 0.0), 6.0));
    return c;
  }
  vec3 mist(vec3 c, vec3 p) {
    // One broken point would spread over the whole picture with the glow
    if (!(c.x + c.y + c.z < 1e4)) c = vec3(0.0);
    return mix(DUSK, c, exp(-max(length(p.xz) - 8.5, 0.0) * 0.13));
  }
  /** Light is pressed between 0 and 1 before the edges are smoothed, or a bright point beside a dark one would stay jagged */
  vec4 shown(vec3 c) { c = max(c, 0.0); return vec4(c / (1.0 + max(c.r, max(c.g, c.b))), 1.0); }
  /** What a polished thing sees of the floor: silk where there is silk, or else stone */
  vec3 floorSeen(vec3 o, vec3 d) {
    vec2 at = o.xz + d.xz * (o.y / max(-d.y, 0.02));
    vec4 dye = textureLod(uDye, planUv(at), 4.5);
    vec3 c = mix(vec3(0.30, 0.285, 0.255), dye.rgb * 1.2, 0.6 * dye.a);
    vec3 p = vec3(at.x, 0.1, at.y), l = normalize(uLamp - p);
    vec3 lit = lampOn(p) * l.y * pastColumns(p, l, 20.0, 0.5, 9.0) + MOONLIGHT * 0.35 + vec3(0.03, 0.045, 0.08);
    return mist(c * lit, p) * 0.9;
  }
`;

/** The track of a rope, kept in two pictures with one row for each rope */
const TRACK = /* glsl */ `
  uniform highp sampler2D uTrack; // x and z
  uniform highp sampler2D uHigh; // height
  attribute vec4 aRope; // row, whole length, half its thickness, and 1 when both ends are held
  attribute float aNow; // how much of it is out of the ring
  attribute vec3 aDye;
  attribute vec3 aDye2;
  const float PLACES = ${num(PLACES)};
  vec3 kept(float k) { ivec2 at = ivec2(int(clamp(k, 0.0, PLACES - 1.0)), int(aRope.x + 0.5)); vec2 q = texelFetch(uTrack, at, 0).xy; return vec3(q.x, texelFetch(uHigh, at, 0).x, q.y); }
  /** The place at distance s along the track, and the way it runs there */
  vec3 along(float s, out vec3 run) {
    float u = clamp(s / max(aRope.y, 1e-4), 0.0, 1.0) * (PLACES - 1.0), k = min(floor(u), PLACES - 2.0), t = u - k;
    vec3 a = kept(k - 1.0), b = kept(k), c = kept(k + 1.0), d = kept(k + 2.0);
    if (k < 0.5) a = 2.0 * b - c;
    if (k > PLACES - 2.5) d = 2.0 * c - b;
    vec3 m = 0.5 * (c - a), n = 0.5 * (d - b);
    run = (6.0 * t * t - 6.0 * t) * (b - c) + (3.0 * t * t - 4.0 * t + 1.0) * m + (3.0 * t * t - 2.0 * t) * n;
    return (2.0 * t * t * t - 3.0 * t * t + 1.0) * b + (t * t * t - 2.0 * t * t + t) * m + (3.0 * t * t - 2.0 * t * t * t) * c + (t * t * t - t * t) * n;
  }
  /** Half the thickness there: pressed thin at the ring, and bound with thread before a loose tassel at a free end */
  float thick(vec3 p, float end) {
    float far = clamp((length(p.xz) - 0.3) / 1.7, 0.0, 1.0);
    float r = aRope.z * (0.36 + 0.64 * far * far * (3.0 - 2.0 * far));
    if (aRope.w > 0.5) return r;
    float e = end / aRope.z;
    float tuft = mix(1.26, 0.78, smoothstep(0.2, 3.0, e)) * sqrt(clamp(e / 0.45, 0.0, 1.0));
    return r * (e < 3.0 ? tuft : mix(0.94, 1.0, smoothstep(4.3, 4.6, e)));
  }
`;

/** A rope: position.x runs along it from 0 to 1, position.y round it */
export const ROPE_VERTEX = /* glsl */ `
  ${TRACK}
  const float PI = 3.14159265;
  varying vec3 vPlace;
  varying vec3 vRun;
  varying vec3 vOut;
  varying vec3 vWeave; // distance from the far end in half thicknesses, turn round the rope, and half its thickness
  flat varying vec3 vDye;
  flat varying vec3 vDye2;
  flat varying float vHeld;
  flat varying float vRow;
  void main() {
    vRow = aRope.x;
    // The last few rings of corners keep to the tassel
    float tip = min(aNow, 4.8 * aRope.z), s = position.x < 0.9 ? position.x / 0.9 * (aNow - tip) : aNow - tip + (position.x - 0.9) * 10.0 * tip;
    vec3 run, p = along(s, run);
    run = normalize(run + vec3(1e-6, 0.0, 0.0));
    vec3 side = normalize(cross(run, vec3(0.0, 1.0, 0.0)) + vec3(0.0, 0.0, 1e-6)), up = cross(side, run);
    float a = position.y * 2.0 * PI, r = thick(p, aNow - s) * step(0.03, aNow);
    vOut = cos(a) * side + sin(a) * up;
    vRun = run;
    vPlace = p + vOut * r;
    vWeave = vec3((aNow - s) / aRope.z, position.y, aRope.z);
    vDye = aDye;
    vDye2 = aDye2;
    vHeld = aRope.w;
    gl_Position = projectionMatrix * viewMatrix * vec4(vPlace, 1.0);
  }
`;

export const ROPE_FRAGMENT = /* glsl */ `
  ${COURT}
  varying vec3 vPlace;
  varying vec3 vRun;
  varying vec3 vOut;
  varying vec3 vWeave;
  flat varying vec3 vDye;
  flat varying vec3 vDye2;
  flat varying float vHeld;
  flat varying float vRow;
  uniform float uGolden;
  /** Light that a bundle of threads sends back: strongest when it falls straight across them */
  float gleam(vec3 thread, vec3 h, float sharp) { float d = dot(thread, h); return pow(max(1.0 - d * d, 0.0), sharp); }
  void main() {
    vec3 out3 = normalize(vOut), run = normalize(vRun - out3 * dot(vRun, out3)), round3 = cross(run, out3), back = -run;
    // Four strands twisted together, each pressed flat against the next
    const float STRANDS = 4.0, LAY = 0.27;
    float s = vWeave.x, phase = STRANDS * vWeave.y + LAY * s, foot = length(vec2(dFdx(phase), dFdy(phase)));
    float clear = 1.0 - smoothstep(0.08, 0.55, foot), f = fract(phase) - 0.5;
    vec3 across = normalize(LAY * back + STRANDS / (2.0 * PI) * round3), strand = normalize(STRANDS / (2.0 * PI) * back - LAY * round3);
    bool tuft = vHeld < 0.5 && s < 3.0, bound = vHeld < 0.5 && s >= 3.0 && s < 4.4;
    // The threads of a strand are twisted the other way, so they lie nearly along the rope
    vec3 thread = normalize(mix(strand, back, 0.72)), n = normalize(out3 + 0.72 * f * clear * across);
    float groove = smoothstep(0.5, 0.34 - 0.5 * foot, abs(f)), crease = mix(0.86, mix(0.42, 1.0, groove), clear);
    float a = texture2D(uStone, vec2(vWeave.y + 0.035 * s, s * 0.0045 + vDye.g)).b, b = texture2D(uStone, vec2(vWeave.y * 2.0 + 0.05 * s, s * 0.008 + vDye.r)).b;
    float hair = clamp((a + b - 1.0) * 4.2, -1.0, 1.0);
    vec3 dye = mix(vDye, vDye2, 0.5 + 0.22 * clear * (mod(floor(phase), STRANDS) - 1.0));
    if (tuft) {
      thread = back; n = out3; crease = 0.8; hair *= 2.0;
    } else if (bound) {
      float h = s * 3.2;
      thread = round3; n = normalize(out3 + 0.4 * (fract(h) - 0.5) * run * clear); crease = 0.9; hair = 0.0; dye = vec3(0.62, 0.36, 0.085);
    }
    vec3 v = normalize(cameraPosition - vPlace), l = normalize(uLamp - vPlace);
    // Read from nearer the middle of the rope than its skin, where the picture from above has no edge. The golden rope may hang clear of the floor.
    vec3 inner = vPlace - out3 * vWeave.z * (vRow < 0.5 && uGolden > 0.5 ? 1.0 : 0.4);
    vec2 lit = vRow < 0.5 && uGolden > 0.5 ? texture2D(uLit, planUv(inner.xz)).xz : litAt(vec3(inner.x, vPlace.y, inner.z));
    float sky = lit.y * walls(vPlace);
    vec3 lamp = lampOn(vPlace) * pastColumns(vPlace, l, length(uLamp.xz - vPlace.xz), 0.035, 9.0) * lit.x;
    vec3 moon = MOONLIGHT * pastColumns(vPlace, uMoon, 40.0, 0.03, 9.0) * sky;
    vec3 soft = normalize(n + vec3(0.0, 0.45, 0.0));
    float dl = dot(soft, l), dm = dot(soft, uMoon), low = mix(0.35, 1.0, smoothstep(-0.9, 0.3, out3.y));
    vec3 rich = dye * dye * 0.55 + dye * 0.45, warm = sqrt(dye);
    vec3 deep = mix(rich * 0.35, dye, crease) * low;
    vec3 c = deep * (lamp * 0.50 * max((dl + 0.25) / 1.25, 0.0) + moon * 0.75 * max((dm + 0.25) / 1.25, 0.0));
    c += deep * sky * (vec3(0.10, 0.13, 0.22) * (0.55 + 0.45 * n.y) + vec3(0.20, 0.15, 0.10) * uDawn);
    // Satin. A rope in a bundle shines as part of one smooth sheet, so here its roundness counts for less.
    vec3 sheet = normalize(n + vec3(0.0, 0.55, 0.0)), slid = normalize(thread + sheet * hair * 0.22), slid2 = normalize(thread + sheet * (hair * 0.34 - 0.14));
    vec3 hl = normalize(l + v), hm = normalize(uMoon + v);
    float fl = smoothstep(-0.1, 0.5, dot(sheet, l)) * pow(max(dot(sheet, hl), 0.0), 2.5), fm = smoothstep(-0.1, 0.5, dot(sheet, uMoon)) * pow(max(dot(sheet, hm), 0.0), 2.5);
    float shade = mix(0.35, 1.0, crease) * low * (1.0 + 0.5 * hair);
    vec3 pale = mix(warm, vec3(1.0), 0.10);
    c += shade * lamp * fl * (warm * dye * 5.2 * gleam(slid2, hl, 14.0) + pale * (0.10 + 1.0 * warm) * gleam(slid, hl, 80.0));
    c += shade * moon * fm * (warm * dye * 4.5 * gleam(slid2, hm, 8.0) + pale * 1.6 * gleam(slid, hm, 60.0));
    // A faint bloom of fibres where the eye only grazes the silk
    float rim = pow(1.0 - clamp(dot(out3, v), 0.0, 1.0), 3.0);
    c += rim * low * warm * dye * (0.22 * lamp * max(dl + 0.3, 0.0) + sky * vec3(0.10, 0.13, 0.22));
    c *= 1.0 + 0.30 * hair;
    if (vRow < 0.5) c += uGolden * dye * vec3(0.55, 0.45, 0.30) * crease * sky;
    gl_FragColor = shown(mist(c * exp(min(vPlace.y, 0.0) * 9.0), vPlace));
  }
`;

/** The same rope seen from straight above, as a flat band. It is drawn once for its heights and once for its colours. */
export const BAND_VERTEX = /* glsl */ `
  ${TRACK}
  varying vec3 vBand; // −1 to 1 across it, the height of its middle line, half its thickness
  flat varying vec3 vDye;
  void main() {
    float s = position.x * aNow;
    vec3 run, p = along(s, run);
    float r = aNow > 0.03 ? thick(p, aNow - s + 0.02) : 0.0;
    vec2 side = normalize(vec2(-run.z, run.x) + 1e-6);
    vBand = vec3(position.y, p.y, r);
    vDye = 0.5 * (aDye + aDye2);
    gl_Position = projectionMatrix * viewMatrix * vec4(p + vec3(side.x, 0.0, side.y) * position.y * r, 1.0);
  }
`;
export const HIGH_FRAGMENT = /* glsl */ `
  varying vec3 vBand;
  void main() {
    float h = vBand.z * sqrt(max(1.0 - vBand.x * vBand.x, 0.0));
    gl_FragColor = vec4(vBand.y + h, 10.0 - (vBand.y - h), 0.0, 1.0);
  }
`;
export const DYE_FRAGMENT = /* glsl */ `
  flat varying vec3 vDye;
  void main() { gl_FragColor = vec4(vDye, 1.0); }
`;

export const SURFACE_VERTEX = /* glsl */ `
  varying vec3 vPlace;
  varying vec3 vOut;
  void main() {
    vec4 p = modelMatrix * vec4(position, 1.0);
    vPlace = p.xyz;
    vOut = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * p;
  }
`;

export const FILL_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;
/** A square of worn stone that repeats: clouds, grain, fine grain, and pits */
export const STONE_FRAGMENT = /* glsl */ `
  ${NOISE}
  varying vec2 vUv;
  float tile(vec2 p, float n) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
    #define AT(o) hash(mod(i + o, n) + n * 1.7)
    return mix(mix(AT(vec2(0.0)), AT(vec2(1.0, 0.0)), f.x), mix(AT(vec2(0.0, 1.0)), AT(vec2(1.0)), f.x), f.y);
  }
  float cloud(vec2 p, float n) { float v = 0.0, a = 0.5; for (int i = 0; i < 6; i++) { v += a * tile(p * n, n); n *= 2.0; a *= 0.5; } return v; }
  void main() {
    float warp = cloud(vUv, 4.0);
    float a = cloud(vUv + 0.06 * (warp - 0.5), 3.0), b = cloud(vUv + 0.31, 16.0), c = cloud(vUv + 0.57, 64.0);
    vec2 g = vUv * 48.0, i = floor(g), f = fract(g);
    float pit = 1.0;
    for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) {
      vec2 o = vec2(float(x), float(y)), id = mod(i + o, 48.0);
      vec2 at = o + vec2(hash(id + 3.1), hash(id + 9.7)) - f;
      float big = hash(id + 21.3);
      pit = min(pit, smoothstep(0.0, 0.10 + 0.32 * big * big, length(at * vec2(1.0, 1.5))) + step(big, 0.45));
    }
    gl_FragColor = vec4(a, b, c, clamp(pit, 0.0, 1.0));
  }
`;

/**
 * How much light gets to each place of the plan, worked out once for the topmost silk and once for the floor. Everything
 * else reads it from here, smoothly, so no shadow has grain or steps in it.
 */
export const LIT_FRAGMENT = /* glsl */ `
  ${COURT}
  varying vec2 vUv;
  float lamp(vec3 p) {
    vec3 d = normalize(uLamp - p);
    float reach = min((1.1 - p.y) / max(d.y, 0.05), 2.4), dark = 0.0;
    for (int i = 1; i <= 28; i++) {
      float k = float(i) / 28.0, t = reach * k * sqrt(k) + 0.01, w = 0.022 + 0.13 * t;
      vec3 q = p + d * t;
      vec2 s = silkAt(q.xz);
      dark = max(dark, smoothstep(-0.2, 1.0, (s.x - q.y) / w) * smoothstep(-1.0, 0.2, (q.y - s.y) / w));
    }
    return 1.0 - dark;
  }
  float sky(vec3 p) {
    float shut = 0.0;
    for (int i = 0; i < 18; i++) {
      float k = (float(i) + 0.5) / 18.0, a = float(i) * 2.39996, r = 0.03 + 0.34 * k;
      float up = silkAt(p.xz + r * vec2(cos(a), sin(a))).x - p.y;
      shut += clamp(up / r - 0.05, 0.0, 1.5) / (1.0 + up * up);
    }
    return exp(-2.1 * shut / 18.0);
  }
  void main() {
    vec2 xz = vec2(uPlan.x + (vUv.x - 0.5) * 2.0 * uPlan.z, uPlan.y - (vUv.y - 0.5) * 2.0 * uPlan.z);
    vec3 top = vec3(xz.x, max(silkAt(xz).x, 0.0) + 0.012, xz.y), low = vec3(xz.x, 0.008, xz.y);
    gl_FragColor = vec4(lamp(top), lamp(low), sky(top), sky(low));
  }
`;

/** A round floor: rings of great pale stones about the place the ropes come from, still wet from rain */
export const FLOOR_FRAGMENT = /* glsl */ `
  ${COURT}
  varying vec3 vPlace;
  varying vec3 vOut;
  void main() {
    vec2 p = vPlace.xz;
    float far0 = length(p), a0 = atan(p.y, p.x), px = max(length(vec2(length(dFdx(p)), length(dFdy(p)))), 1e-4) * 0.7;
    vec4 broad = texture2D(uStone, p * 0.055 + 0.13), mid = texture2D(uStone, p * 0.21 + 0.3), small = texture2D(uStone, p * 0.83 + 0.11);
    bool step3 = vPlace.y > 0.05, riser = abs(vOut.y) < 0.5;
    // Which ring of stones, and which stone in it
    float from = 0.95, to = 3.25, many = 9.0, ring = 0.0;
    if (far0 > 3.25) { from = 3.25; to = 5.85; many = 13.0; ring = 1.0; }
    if (far0 > 5.85) { from = 5.85; to = 8.35; many = 17.0; ring = 2.0; }
    if (far0 > 8.35) { from = 8.35; to = 10.6; many = 22.0; ring = 3.0; }
    if (step3) { from = 10.6 + 0.8 * floor((far0 - 10.6) / 0.8 + 0.01); to = from + 0.8; many = 24.0; ring = 4.0 + from; }
    float along = a0 / (2.0 * PI) * many + 0.37 * ring, cell = fract(along) - 0.5, own = hash(vec2(mod(floor(along), many), ring) + 7.0);
    float edge = min(far0 - from, to - far0);
    if (riser) edge = 1.0;
    edge = min(edge, (0.5 - abs(cell)) * 2.0 * PI / many * far0);
    if (far0 < 0.95) { own = 0.3; edge = 0.95 - far0; }
    float chip = 0.0035 + 0.004 * small.g, joint = (1.0 - smoothstep(chip - px, chip + px + 0.003, edge)) * clamp(0.012 / px, 0.0, 1.0), worn = 1.0 - smoothstep(0.0, 0.05, edge);
    vec3 stone = mix(vec3(0.33, 0.305, 0.262), vec3(0.275, 0.272, 0.262), own);
    stone *= 0.86 + 0.16 * own + 0.55 * (mid.r - 0.5) + 0.28 * (small.g - 0.5) + 0.30 * (broad.g - 0.5);
    float vein = smoothstep(0.03, 0.0, abs(texture2D(uStone, p * 0.10 + own * 3.0).r - 0.47));
    stone = mix(stone, vec3(0.20, 0.175, 0.15), 0.25 * vein * (0.3 + own));
    float wet = smoothstep(0.44, 0.60, broad.r + 0.18 * (mid.g - 0.5) + 0.04 * worn);
    stone *= mix(0.92, 0.55, wet);
    stone = mix(stone, vec3(0.03, 0.028, 0.025), joint * 0.85);
    // Bronze let into the floor: round the opening, and round the foot of each column
    float metal = smoothstep(0.60 - px, 0.60 + px, far0) * (1.0 - smoothstep(0.645 - px, 0.645 + px, far0));
    for (int i = 0; i < COLUMNS; i++) {
      float d = length(p - uColumn[i].xy) - uColumn[i].z;
      metal = max(metal, smoothstep(0.10 - px, 0.10 + px, d) * (1.0 - smoothstep(0.14 - px, 0.14 + px, d)));
    }
    stone = mix(stone, vec3(0.42, 0.24, 0.08), metal * 0.9);
    vec2 bump = (mid.gb - 0.5) * mix(0.10, 0.014, wet) + (small.gb - 0.5) * mix(0.10, 0.0, wet) + (vec2(hash(vec2(own, 3.0)), hash(vec2(own, 8.0))) - 0.5) * 0.02;
    vec3 n = riser ? normalize(vec3(-p.x, 0.0, -p.y)) : normalize(vec3(bump.x, 1.0, bump.y)), v = normalize(cameraPosition - vPlace), l = normalize(uLamp - vPlace);

    vec2 lit = step3 ? vec2(1.0) : texture2D(uLit, planUv(p)).yw;
    float sky = lit.y * walls(vPlace);
    vec3 before = lampOn(vPlace) * pastColumns(vPlace, l, length(uLamp.xz - p), 0.035, 9.0), lamp = before * lit.x;
    vec3 moon = MOONLIGHT * pastColumns(vPlace, uMoon, 40.0, 0.03, 9.0) * sky;
    vec3 c = stone * (lamp * 0.62 * max(dot(n, l), 0.0) + moon * 0.8 * max(dot(n, uMoon), 0.0) + sky * (vec3(0.05, 0.068, 0.115) + vec3(0.05, 0.036, 0.02) * uDawn));
    // Light that the silk throws on the stone beside it
    vec4 near = textureLod(uDye, planUv(p), 5.5), nearer = textureLod(uDye, planUv(p), 4.0);
    c += stone * (near.rgb * 0.7 + nearer.rgb * 0.5) * before * 0.34 * sky;
    // The wet sheen: the night, the columns, the silk and the lamp, each as soft as the stone is rough
    vec3 r = reflect(-v, n);
    r.y = abs(r.y);
    float face = clamp(dot(n, v), 0.0, 1.0), gloss = mix(0.30, 1.0, wet) * (1.0 - joint) * (1.0 - 0.6 * metal), fres = 0.035 + 0.965 * pow(1.0 - face, 5.0);
    vec3 seen = night(r);
    vec2 fl = normalize(r.xz + 1e-5);
    for (int i = 0; i < COLUMNS; i++) {
      vec2 w = uColumn[i].xy - p;
      float a = dot(w, fl), off = abs(w.x * fl.y - w.y * fl.x), rad = uColumn[i].z;
      if (a > 0.0) {
        float soft = 0.03 + a * mix(0.16, 0.05, wet), cover = 1.0 - smoothstep(rad - soft, rad + soft, off);
        seen = mix(seen, (i == 0 ? vec3(1.9, 1.05, 0.32) * uDawn : vec3(0.05, 0.055, 0.07)) / (1.0 + 0.12 * a), cover);
      }
    }
    vec4 mirrored = vec4(0.0);
    for (int i = 0; i < 4; i++) {
      float d = 0.07 + 0.13 * float(i);
      vec4 t = textureLod(uDye, planUv(p + fl * d), 2.5 + 0.7 * float(i));
      mirrored += t * (0.4 - 0.08 * float(i));
    }
    c += (seen * fres + mirrored.rgb * before * 0.10) * gloss * mix(0.3, 1.0, sky) * 1.3;
    vec3 hl = normalize(l + v), hm = normalize(uMoon + v);
    float nl = max(dot(n, hl), 0.0), nm = max(dot(n, hm), 0.0);
    c += (1.0 - joint) * (lamp * (0.05 * pow(nl, 40.0) + 0.22 * wet * pow(nl, 260.0)) + moon * (0.12 * pow(nm, 30.0) + 0.6 * wet * pow(nm, 200.0)));
    gl_FragColor = shown(mist(c, vPlace));
  }
`;

/** The arcade round the court, drawn on one round wall: through each arch the eye goes on to a second wall behind */
export const ARCADE_FRAGMENT = /* glsl */ `
  ${COURT}
  varying vec3 vPlace;
  varying vec3 vOut;
  const float ARCHES = 26.0, FOOT = 0.66;
  /** How far inside an arch a place on the wall is: more than 0 is open */
  float arch(float a, float y, float r, out float bay) {
    float u = a / (2.0 * PI) * ARCHES;
    bay = floor(u);
    float x = (fract(u) - 0.5) * 2.0 * PI / ARCHES * r, half3 = 1.16, spring = 3.3;
    return y < spring ? half3 - abs(x) : half3 - length(vec2(x, y - spring));
  }
  void main() {
    vec3 d = normalize(vPlace - cameraPosition), n = normalize(vec3(-vPlace.x, 0.0, -vPlace.z)), l = normalize(uLamp - vPlace);
    float r = length(vPlace.xz), y = vPlace.y, a = atan(vPlace.z, vPlace.x), bay, bay2;
    float open = arch(a, y, r, bay), w = fwidth(y) + 0.01;
    vec4 wear = texture2D(uStone, vec2(a * 3.0, y * 0.17));
    float mould = smoothstep(-0.34, -0.30, open) * smoothstep(-0.04, -0.10, open), drum = smoothstep(0.03, 0.0, abs(y - 3.3)) + smoothstep(0.03, 0.0, abs(y - 5.3));
    vec3 stone = vec3(0.34, 0.32, 0.285) * (0.7 + 0.6 * wear.r) * (1.0 + 0.35 * mould) * (1.0 - 0.4 * min(drum, 1.0));
    vec3 front = stone * (lampOn(vPlace) * 2.2 * max(dot(n, l), 0.0) + vec3(0.05, 0.065, 0.11) + vec3(0.11, 0.07, 0.035) * uDawn * exp(-(y - FOOT) * 0.35));
    // Behind: the side of the pier, and then the far wall of the walk, with a lamp in some of the bays
    float b = dot(vPlace.xz, d.xz), t1 = (0.55 * r) / max(b, 0.1), R2 = r + 2.6, dd = dot(d.xz, d.xz);
    vec3 q = vPlace + d * t1;
    float side = arch(atan(q.z, q.x), q.y, length(q.xz), bay2);
    float t2 = (-b + sqrt(max(b * b - dd * (r * r - R2 * R2), 0.0))) / max(dd, 1e-4);
    vec3 z = vPlace + d * t2;
    float lit = step(0.52, hash(vec2(bay, 2.0))), mid3 = ((bay + 0.5) / ARCHES) * 2.0 * PI;
    vec3 glow = vec3(cos(mid3) * R2, 2.3, sin(mid3) * R2) - z;
    float ground = smoothstep(FOOT + 0.02, FOOT - 0.02, z.y);
    vec3 deep = vec3(0.010, 0.012, 0.020) + lit * uDawn * vec3(1.0, 0.52, 0.20) * (0.34 * exp(-dot(glow, glow) * 0.5) + 0.9 * exp(-dot(glow, glow) * 60.0)) * (1.0 - 0.5 * ground);
    vec3 jamb = stone * (vec3(0.03, 0.036, 0.055) + lit * uDawn * vec3(0.50, 0.27, 0.11));
    vec3 c = mix(front, mix(deep, jamb, smoothstep(0.03, -0.03, side)), smoothstep(-w, w, open));
    c *= 1.0 - smoothstep(5.2, 7.4, y);
    gl_FragColor = shown(mix(DUSK, mist(c, vPlace), 1.0 - 0.5 * smoothstep(4.5, 7.4, y)));
  }
`;

export const COLUMN_FRAGMENT = /* glsl */ `
  ${COURT}
  varying vec3 vPlace;
  varying vec3 vOut;
  uniform vec4 uWound; // the golden rope on its column: its lowest height, its climb for each radian, how far round it touches, and which way
  uniform vec2 uGrip; // where it first touches, as an angle from the ring, and how tight it is
  void main() {
    int own = 0;
    float best = 1e3;
    for (int i = 0; i < COLUMNS; i++) { float d = abs(length(vPlace.xz - uColumn[i].xy) - uColumn[i].z); if (d < best) { best = d; own = i; } }
    vec3 n = normalize(vOut), v = normalize(cameraPosition - vPlace), l = normalize(uLamp - vPlace);
    float a = atan(n.z, n.x), y = vPlace.y;
    vec3 q = vPlace + n * 0.01, side = vec3(-n.z, 0.0, n.x);
    vec4 wear = texture2D(uStone, vec2(a * 0.32, y * 0.17));
    vec4 fine = texture2D(uStone, vec2(a * 1.27, y * 0.62));
    vec2 shade = litAt(vPlace + n * 0.13);
    float sky = mix(shade.y, 1.0, smoothstep(0.3, 1.0, y)) * mix(0.5, 1.0, smoothstep(0.0, 0.7, y));
    float lit = pastColumns(q, l, length(uLamp.xz - vPlace.xz), 0.03, float(own)) * mix(shade.x, 1.0, smoothstep(0.5, 0.9, y));
    float pale = pastColumns(q, uMoon, 40.0, 0.03, float(own));
    vec3 lamp = lampOn(vPlace) * lit, moon = MOONLIGHT * pale, c;
    if (n.y > 0.5) {
      // The top of a shaft, for a view from straight above
      float rings = smoothstep(0.03, 0.0, abs(length(vPlace.xz - uColumn[own].xy) / uColumn[own].z - 0.8));
      c = (own == 0 ? vec3(0.80, 0.44, 0.12) : vec3(0.24, 0.23, 0.21)) * (0.6 + 0.8 * wear.g) * (1.0 - 0.6 * rings) * (vec3(0.62, 0.48, 0.34) * uDawn + moon * 0.5);
    } else if (own == 0) {
      // Polished gold over hammered metal, and fluted above the reach of the ropes
      float wave = a * 24.0, flute = smoothstep(1.62, 1.72, y) * (1.0 - smoothstep(0.5, 2.4, min(fwidth(wave), 7.0 - fwidth(wave))));
      n = normalize(n + side * (0.45 * sin(wave) * flute + 0.010 * (wear.g - 0.5)) + vec3(0.0, 0.012 * (wear.b - 0.5), 0.0));
      float collar = exp(-pow((y - 1.67) / 0.05, 2.0));
      n = normalize(n + vec3(0.0, 1.1 * clamp((y - 1.67) / 0.05, -1.0, 1.0) * collar, 0.0));
      vec3 r = reflect(-v, n);
      vec3 seen = r.y < -0.015 ? floorSeen(vPlace, r) : night(r);
      seen = mix(seen, night(vec3(r.x, 0.06, r.z)), smoothstep(-0.14, 0.02, r.y) * step(r.y, -0.015));
      vec3 gold = mix(vec3(0.95, 0.56, 0.17), vec3(0.50, 0.23, 0.06), 0.5 * smoothstep(0.42, 0.80, wear.r + 0.25 * (fine.g - 0.5)));
      float f = pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 5.0);
      c = mix(gold, vec3(1.0, 0.85, 0.6), f) * seen * 1.15 * sky;
      vec3 hl = normalize(l + v), hm = normalize(uMoon + v);
      // Brushed upwards, so that each light is drawn out into an upright streak
      float streak = max(dot(n, normalize(vec3(hl.x, 0.0, hl.z))), 0.0), streakM = max(dot(n, normalize(vec3(hm.x, 0.0, hm.z))), 0.0);
      c += gold * lamp * (0.10 * max(dot(n, l), 0.0) + 0.22 * pow(streak, 30.0) + 0.55 * pow(streak, 420.0));
      c += gold * moon * (0.10 * max(dot(n, uMoon), 0.0) + 1.5 * pow(streakM, 90.0));
      c += gold * vec3(0.10, 0.075, 0.05) * uDawn;
      c *= 1.0 - 0.08 * (1.0 - fine.a);
      // It is dark close to the rope, and most of all just under it
      float from = mod(uWound.w * (atan(uColumn[0].y - vPlace.z, vPlace.x - uColumn[0].x) - PI) - uGrip.x, 2.0 * PI), shut = 0.0;
      for (int i = 0; i < 5; i++) {
        float far = from + 2.0 * PI * float(i), h = y - uWound.x - uWound.y * far;
        float on = smoothstep(-0.25, 0.1, far) * (1.0 - smoothstep(uWound.z - 0.1, uWound.z + 0.25, far));
        shut = max(shut, on * exp(-max(abs(h) - 0.03, 0.0) * (h < 0.0 ? 6.5 : 15.0)));
      }
      c *= 1.0 - 0.88 * uGrip.y * shut;
    } else {
      float drum = abs(fract(y / 1.35 + 0.1 * float(own)) - 0.5) * 1.35;
      n = normalize(n + side * (0.35 * (fine.g - 0.5)) + vec3(0.0, 0.35 * (fine.b - 0.5), 0.0));
      vec3 stone = vec3(0.30, 0.285, 0.255) * (0.55 + 0.9 * wear.r) * mix(0.6, 1.0, fine.a);
      stone *= 1.0 - 0.75 * (1.0 - smoothstep(0.004, 0.02, 0.675 - drum));
      c = stone * (lamp * max(dot(n, l), 0.0) + moon * max(dot(n, uMoon), 0.0) + sky * vec3(0.05, 0.07, 0.13));
      c += moon * 0.10 * pow(max(dot(n, normalize(uMoon + v)), 0.0), 18.0);
    }
    gl_FragColor = shown(mist(c, vPlace));
  }
`;

/** The bronze ring on its short posts, and the stone wall of the opening under it */
export const RING_FRAGMENT = /* glsl */ `
  ${COURT}
  varying vec3 vPlace;
  varying vec3 vOut;
  void main() {
    vec3 n = normalize(vOut), v = normalize(cameraPosition - vPlace), l = normalize(uLamp - vPlace);
    if (vPlace.y < 0.001) { gl_FragColor = shown(vec3(0.30, 0.22, 0.14) * exp(vPlace.y * 7.0) * 0.30 * uDawn); return; }
    float a = atan(vPlace.z, vPlace.x), r = length(vPlace.xz), round3 = atan(vPlace.y - 0.35, r - 0.6);
    vec4 wear = texture2D(uStone, vec2(a * 0.6, vPlace.y * 2.0));
    // A cord cut into the outside of the ring, between two plain bands
    float cord = a * 48.0 + round3 * 5.0, cut = step(0.27, vPlace.y) * smoothstep(1.25, 1.0, abs(round3 - 0.35)) * (1.0 - smoothstep(0.6, 2.4, fwidth(a * 48.0)));
    vec3 side = normalize(vec3(-vPlace.z, 0.0, vPlace.x));
    n = normalize(n + 0.06 * (wear.rgb - 0.5) + side * 0.5 * cos(cord) * cut);
    vec3 m = reflect(-v, n);
    float sky = mix(0.55, 1.0, smoothstep(0.05, 0.38, vPlace.y));
    vec3 lamp = lampOn(vPlace) * pastColumns(vPlace, l, 30.0, 0.035, 9.0), moon = MOONLIGHT * pastColumns(vPlace, uMoon, 40.0, 0.03, 9.0);
    vec3 bronze = mix(vec3(0.72, 0.38, 0.14), vec3(0.34, 0.20, 0.09), smoothstep(0.42, 0.66, wear.r + 0.25 * cut * (0.5 - 0.5 * sin(cord))));
    vec3 c = bronze * sky * (m.y < 0.0 ? floorSeen(vPlace, m) : night(m)) * 1.5;
    float shine = max(dot(n, normalize(l + v)), 0.0);
    c += bronze * sky * (lamp * (0.22 * max(dot(n, l), 0.0) + 0.45 * pow(shine, 24.0) + 1.3 * pow(shine, 220.0)) + moon * (0.25 * max(dot(n, uMoon), 0.0) + 1.6 * pow(max(dot(n, normalize(uMoon + v)), 0.0), 40.0)) + vec3(0.05, 0.045, 0.045));
    gl_FragColor = shown(c);
  }
`;

/** Specks adrift in the lamplight. Some of them lie round the golden column, until the rope snaps tight and throws them up. */
export const DUST_VERTEX = /* glsl */ `
  uniform float uClock;
  uniform float uPuff; // seconds since the rope became tight
  uniform float uDot;
  uniform vec3 uFoot;
  attribute vec4 aSeed;
  varying float vLight;
  void main() {
    vec3 p;
    if (aSeed.w < 0.45) {
      float t = max(uPuff, 0.0), a = aSeed.x * 6.2832, out3 = uFoot.z + 0.12 + (0.25 + 0.75 * aSeed.y) * (1.0 - exp(-t * 1.9));
      p = vec3(uFoot.x + cos(a) * out3, 0.55 + 0.4 * aSeed.z + (0.15 + 0.7 * aSeed.y) * t * exp(-t * 0.55), uFoot.y + sin(a) * out3);
      vLight = uPuff < 0.0 ? 0.0 : 0.75 * smoothstep(0.0, 0.1, t) * exp(-t * 0.9);
    } else {
      float t = uClock * (0.02 + 0.03 * aSeed.z);
      p = vec3(mix(-7.0, 8.0, fract(aSeed.x + 0.05 * t)) + 0.5 * sin(t * 2.0 + aSeed.y * 9.0), 0.2 + 3.2 * fract(aSeed.y + 0.3 * t), mix(-6.0, 6.0, aSeed.z));
      float h = fract(aSeed.y + 0.3 * t);
      vLight = 0.16 * smoothstep(0.0, 0.1, h) * (1.0 - smoothstep(0.7, 1.0, h)) * (0.6 + 0.4 * sin(uClock * 0.7 + aSeed.x * 40.0));
    }
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
    gl_PointSize = uDot;
  }
`;
export const DUST_FRAGMENT = /* glsl */ `
  varying float vLight;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    gl_FragColor = vec4(vec3(1.0, 0.72, 0.42) * vLight * exp(-d * d * 3.5), 1.0);
  }
`;

/** The finished picture is drawn larger than it is shown. Here it is brought to size, and its light is let out again. */
export const SETTLE_FRAGMENT = /* glsl */ `
  varying vec2 vUv;
  uniform sampler2D uWide;
  uniform vec2 uStep; // a quarter of a pixel that is shown
  uniform float uWords; // how dark it is behind the words on a narrow screen
  void main() {
    vec3 c = 0.25 * (texture2D(uWide, vUv + uStep).rgb + texture2D(uWide, vUv - uStep).rgb + texture2D(uWide, vUv + uStep * vec2(1.0, -1.0)).rgb + texture2D(uWide, vUv - uStep * vec2(1.0, -1.0)).rgb);
    c /= max(1.0 - max(c.r, max(c.g, c.b)), 0.02);
    gl_FragColor = vec4(c * (1.0 - uWords * smoothstep(0.66, 0.80, vUv.y)), 1.0);
  }
`;
