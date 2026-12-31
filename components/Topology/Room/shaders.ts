import { EYE, INNER, SHEET } from './brush';

const num = (v: number) => (Number.isInteger(v) ? `${v}.0` : String(v));

/** How wide the window looks into the room, in degrees */
export const SPREAD = 50;

/** Where a corner of the skin is at the moment uAt, between the moments that were kept */
const SKIN = /* glsl */ `
  uniform highp sampler2D uPlaces, uNormals;
  uniform float uAt;     // moment, counted in kept ones
  uniform float uCount, uKeys;
  vec4 kept(highp sampler2D t, float key) {
    int i = gl_VertexID + int(uCount) * int(clamp(key, 0.0, uKeys - 1.0));
    int w = textureSize(t, 0).x;
    return texelFetch(t, ivec2(i % w, i / w), 0);
  }
  vec4 placeNow() {
    float k = floor(uAt), f = uAt - k;
    vec4 a = kept(uPlaces, k), b = kept(uPlaces, k + 1.0);
    if (f < 1e-4) return a;
    vec4 p = kept(uPlaces, k - 1.0), q = kept(uPlaces, k + 2.0);
    return a + 0.5 * f * (b - p + f * (2.0 * p - 5.0 * a + 4.0 * b - q + f * (3.0 * (a - b) + q - p)));
  }
  vec4 normalNow() {
    float k = floor(uAt);
    return mix(kept(uNormals, k), kept(uNormals, k + 1.0), uAt - k);
  }
`;

/** The one soft light: a tall window with panes, off to the left, and what it does to a surface */
const LIGHT = /* glsl */ `
  uniform vec3 uWindow, uAcross, uUp;  // middle of the window, and its half sides
  uniform mat4 uSun;                   // from the world to the window's view of it
  uniform highp sampler2D uDepth;
  uniform float uShow, uDay;
  uniform float uPool;                 // how far from the first cup the light reaches
  const vec3 DAYLIGHT = vec3(1.0, 0.965, 0.91);
  const vec3 DUSK = vec3(0.42, 0.56, 1.0);

  vec3 edgeTerm(vec3 a, vec3 b) {
    float c = clamp(dot(a, b), -0.9999, 0.9999);
    float t = acos(c);
    return cross(a, b) * t / sin(t);
  }
  /** Light that arrives from the whole window: how much for each direction the surface could face */
  vec3 arriving(vec3 p) {
    vec3 a = normalize(uWindow - uAcross - uUp - p), b = normalize(uWindow + uAcross - uUp - p);
    vec3 c = normalize(uWindow + uAcross + uUp - p), d = normalize(uWindow - uAcross + uUp - p);
    return (edgeTerm(a, b) + edgeTerm(b, c) + edgeTerm(c, d) + edgeTerm(d, a)) / 6.2832;
  }
  float reach(vec3 p) { return uShow * smoothstep(1.0, 0.45, length(p.xz) / uPool); }
  float facing(vec3 f, vec3 n) {
    float l = length(f);
    return max(0.0, (l * l + dot(f, n)) / (l + 1.0));
  }
  float farOf(vec2 uv) { return 1.0 / max(texture2D(uDepth, uv).r, 0.01); }
  /** Soft shadow: the window is wide, so a shadow is sharp near what casts it and fades away from it */
  float shadow(vec3 p, vec3 n) {
    vec4 q = uSun * vec4(p + n * 0.012, 1.0);
    vec3 s = q.xyz / q.w;
    if (max(abs(s.x), abs(s.y)) > 0.97) return 1.0;
    vec2 uv = s.xy * 0.5 + 0.5;
    float here = q.w;
    // Seen from the window, 1 / distance changes evenly over the flat surface through p, so a slope does not shade itself
    vec3 off = p - uWindow;
    float away = min(dot(off, n), -0.05 * length(off));
    vec2 tilt = ${num(2 * Math.tan((SPREAD * Math.PI) / 360))} * vec2(dot(normalize(uAcross), n), dot(normalize(uUp), n)) / away;
    // The clay is curved, so further out it may rise above that flat surface, more so where the light grazes it
    float slack = 0.022 + 0.011 * length(off) / -away;
    float bend = pow(${num(2 * Math.tan((SPREAD * Math.PI) / 360))} * here, 2.0) * 2.0 * length(off) / -away;
    float spin = 0.5 * fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
    float block = 0.0, hits = 0.0;
    for (int i = 0; i < 28; i++) {
      float r = (float(i) + 0.5) / 28.0, a = float(i) * 2.39996; // closest together in the middle
      vec2 o = 0.05 * r * vec2(cos(a), sin(a));
      float d = farOf(uv + o);
      // Counted by degrees, so that the softness of the shadow never changes in steps
      float w = smoothstep(0.0, 0.12, 1.0 / max(1.0 / here + dot(tilt, o), 0.01) - slack - bend * dot(o, o) - d);
      block += w * min(d, here);
      hits += w;
    }
    // With nothing found there may still be something very near, whose shadow is sharp
    block = (block + 1.5 * here) / (hits + 1.5);
    float wide = clamp(0.26 * (here - block) / block, 0.004, 0.042);
    float lit = 0.0;
    for (int i = 0; i < 44; i++) {
      float r = sqrt((float(i) + 0.5) / 44.0), a = float(i) * 2.39996 + spin;
      vec2 o = wide * r * vec2(cos(a), sin(a));
      lit += smoothstep(-1.2 * slack, -0.4 * slack, farOf(uv + o) + bend * dot(o, o) - 1.0 / max(1.0 / here + dot(tilt, o), 0.01));
    }
    return lit / 44.0;
  }
  /** What a ray that leaves the pots sees: the window with its glazing bars, a strip of evening light, and the table */
  vec3 around(vec3 p, vec3 d, float blur) {
    vec3 c = vec3(0.0);
    vec3 n = normalize(cross(uAcross, uUp));
    float t = dot(uWindow - p, n) / dot(d, n);
    if (t > 0.0) {
      vec3 q = p + d * t - uWindow;
      vec2 w = vec2(dot(q, uAcross) / dot(uAcross, uAcross), dot(q, uUp) / dot(uUp, uUp));
      float e = max(0.012, 0.8 * max(fwidth(w.x), fwidth(w.y))) + blur;
      float thin = min(1.0, 0.25 / e); // seen edge on, the window covers less than a pixel
      e = min(e, 0.4);
      vec2 in2 = 1.0 - smoothstep(1.0 - e, 1.0 + e, abs(w));
      float bars = smoothstep(0.022 - e, 0.022 + e, abs(w.x)) ;
      float y3 = abs(fract((w.y + 1.0) * 1.5 + 0.5) - 0.5) / 1.5;
      bars *= smoothstep(0.016 - e, 0.016 + e, y3) + step(0.985, abs(w.y));
      c += thin * thin * DAYLIGHT * in2.x * in2.y * clamp(bars, 0.0, 1.0) * (19.0 + 7.0 * w.y - 4.0 * w.x) * uDay;
    }
    // A cold strip of sky behind, to the right
    vec3 s = normalize(vec3(0.86, 0.42, -0.42));
    vec3 sx = normalize(vec3(0.42, 0.0, 0.86));
    float k = dot(d, s);
    if (k > 0.0) c += DUSK * 1.5 * smoothstep(0.09 + blur, 0.07, abs(dot(d, sx) / k)) * smoothstep(0.62, 0.5, abs(dot(d, normalize(cross(s, sx))) / k));
    // The dark room, a shade lighter above
    c += vec3(0.010, 0.012, 0.018) * smoothstep(-0.2, 0.9, d.y);
    if (d.y < 0.0) {
      vec3 q = p - d * p.y / d.y;
      float fall = exp(-0.12 * dot(q.xz, q.xz));
      c = mix(c, vec3(0.040, 0.030, 0.024) * uDay * fall, smoothstep(0.0, -0.06, d.y));
    }
    return c;
  }
`;

export const DEPTH_VERTEX = /* glsl */ `
  ${SKIN}
  varying float vFar;
  void main() {
    gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(placeNow().xyz, 1.0);
    vFar = gl_Position.w;
  }
`;
export const DEPTH_FRAGMENT = /* glsl */ `
  varying float vFar;
  void main() { gl_FragColor = vec4(1.0 / vFar, 0.0, 0.0, 1.0); } // nothing there is 0, infinitely far
`;
export const THREAD_DEPTH_VERTEX = /* glsl */ `
  varying float vFar;
  void main() { gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0); vFar = gl_Position.w; }
`;

export const GLAZE_VERTEX = /* glsl */ `
  ${SKIN}
  attribute vec3 aStart;
  attribute vec2 aArc;
  uniform float uFlip; // −1 when drawing the reflection in the table
  varying vec3 vPlace, vNormal, vStart;
  varying vec2 vArc;
  varying vec2 vClay; // openness, thickness
  void main() {
    vec4 p = placeNow(), n = normalNow();
    vec4 w = modelMatrix * vec4(p.xyz, 1.0);
    vPlace = w.xyz;
    vNormal = mat3(modelMatrix) * n.xyz;
    vStart = aStart;
    vArc = aArc;
    vClay = vec2(p.w, n.w);
    w.y *= uFlip;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;
export const GLAZE_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec3 vPlace, vNormal, vStart;
  varying vec2 vArc;   // length along the outline from the foot, and distance off the body
  varying vec2 vClay;
  uniform vec3 uEye;
  uniform float uFlip, uPaint;
  uniform sampler2D uSheet;
  uniform vec4 uLoops[3];  // middle and half axes of each handle on the vessel
  uniform vec4 uMore[3];   // thickness, lean, length round the loop
  uniform int uHandles;
  uniform vec3 uLong;      // length of the outline up to the rim, height of the sheet, scale of the handle strip
  uniform float uRound;    // width of the sheet
  uniform float uEnd;      // length of the outline to the middle of the floor
  uniform float uBare;
  ${LIGHT}
  float hash3(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
  float noise3(vec3 p) {
    vec3 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(hash3(i), hash3(i + vec3(1,0,0)), f.x), mix(hash3(i + vec3(0,1,0)), hash3(i + vec3(1,1,0)), f.x), f.y),
      mix(mix(hash3(i + vec3(0,0,1)), hash3(i + vec3(1,0,1)), f.x), mix(hash3(i + vec3(0,1,1)), hash3(i + vec3(1,1,1)), f.x), f.y), f.z);
  }
  /** Reads the sheet at a place that jumps where the painting meets itself, without a seam there */
  vec2 look(vec2 at, vec2 dx, vec2 dy) { return textureGrad(uSheet, at, dx, dy).rg; }

  float cobalt() {
    float turnA = atan(vStart.x, vStart.z) / 6.2832, turnB = fract(turnA);
    float dxA = dFdx(turnA), dxB = dFdx(turnB), dyA = dFdy(turnA), dyB = dFdy(turnB);
    float tx = abs(dxA) < abs(dxB) ? dxA : dxB, ty = abs(dyA) < abs(dyB) ? dyA : dyB;
    float s = vArc.x, tall = uLong.x;
    float sx = dFdx(s), sy = dFdy(s);
    // The outside, then the band inside the rim, then the flower on the floor
    float v = ${num(SHEET.out)} * s / tall, k = ${num(SHEET.out)} / tall;
    if (s > uEnd - ${num(EYE)}) { k = ${num(SHEET.eye[1] - SHEET.eye[0])} / ${num(EYE)}; v = ${num(SHEET.eye[1])} - (uEnd - s) * k; }
    else if (s > tall) { k = ${num(SHEET.inner[1] - SHEET.inner[0])} / ${num(INNER)}; v = ${num(SHEET.inner[1])} - (s - tall) * k; }
    float bare = s > tall + ${num(INNER - 0.03)} && s < uEnd - ${num(EYE)} ? 0.0 : 1.0;
    vec2 ink = bare * look(vec2(turnA, v), vec2(tx, sx * k), vec2(ty, sy * k));
    float haze = 0.011;
    vec2 blot = bare * look(vec2(turnA, v), vec2(haze / uRound, 0.0), vec2(0.0, haze * k));
    float bled = max(blot.r, blot.g) * smoothstep(0.012, 0.002, vArc.y);
    // The handles have a strip of their own
    float handle = uBare > 0.5 ? 1.0 : smoothstep(0.012, 0.03, vArc.y);
    float close = 1e3, part = 0.0, round = 0.0; vec2 size = vec2(1.0);
    for (int i = 0; i < 3; i++) {
      if (i >= uHandles) break;
      vec4 l = uLoops[i];
      vec2 q = vec2(vStart.x - l.x - uMore[i].y * (vStart.y - l.y), vStart.y - l.y) / l.zw;
      float r = length(q), out1 = (r - 1.0) * 0.5 * (l.z + l.w);
      float far = length(vec2(out1, vStart.z));
      if (far < close) { close = far; part = atan(q.y, q.x) / 6.2832; round = atan(vStart.z, out1) / 6.2832; size = vec2(uMore[i].z, 6.2832 * uMore[i].x); }
    }
    if (uHandles > 0) {
      float pA = part, pB = fract(part), rA = round, rB = fract(round);
      vec2 dp = vec2(abs(dFdx(pA)) < abs(dFdx(pB)) ? dFdx(pA) : dFdx(pB), abs(dFdy(pA)) < abs(dFdy(pB)) ? dFdy(pA) : dFdy(pB));
      vec2 dr = vec2(abs(dFdx(rA)) < abs(dFdx(rB)) ? dFdx(rA) : dFdx(rB), abs(dFdy(rA)) < abs(dFdy(rB)) ? dFdy(rA) : dFdy(rB));
      vec2 to = vec2(size.x * uLong.z / uRound, ${num(SHEET.strip[1] - SHEET.strip[0])});
      vec2 at = vec2(fract(part) * to.x, ${num(SHEET.strip[0])} + fract(round + 0.5) * to.y);
      vec2 strip = look(at, vec2(dp.x * to.x, dr.x * to.y), vec2(dp.y * to.x, dr.y * to.y));
      // Close to the body the handle turns away, and there it is left white
      if (uBare < 0.5) strip *= smoothstep(0.03, 0.06, vArc.y);
      // A dark ring where a handle is joined on
      float seam = uBare > 0.5 ? 0.0 : smoothstep(0.004, 0.009, vArc.y) * smoothstep(0.024, 0.017, vArc.y);
      ink = mix(ink * smoothstep(0.012, 0.002, vArc.y), strip, handle);
      ink.g = max(ink.g, 0.9 * seam * (1.0 - uBare));
    }
    // Under the glaze the cobalt has bled a little
    ink.r = max(ink.r, 0.3 * bled);
    return 1.0 - (1.0 - 0.78 * ink.r) * (1.0 - 0.96 * ink.g);
  }

  void main() {
    vec3 n = normalize(vNormal + vec3(0.0, 1e-5, 0.0));
    vec3 v = normalize(vec3(uEye.x, uEye.y * uFlip, uEye.z) - vPlace);
    if (dot(n, v) < 0.0) n = normalize(n - 1.02 * dot(n, v) * v);
    float open = clamp(vClay.x, 0.0, 1.0);
    // The glaze is not quite flat: hand-made, and pooled a little
    vec3 g = vStart * 9.0;
    vec3 wave = vec3(noise3(g), noise3(g + 17.0), noise3(g + 41.0)) - 0.5;
    vec3 m = normalize(n + 0.022 * (wave - dot(wave, n) * n));

    vec3 f = arriving(vPlace);
    float sun = shadow(vPlace, n);
    vec3 way = normalize(uWindow - vPlace);
    float front = facing(f, n) * mix(1.0, sun, smoothstep(-0.15, 0.1, dot(n, way)));
    // Light goes a short way through porcelain: past the edge of its shadow, and through a thin wall
    float back = facing(f, -n);
    float through = exp(-vClay.y / 0.034);
    vec3 light = DAYLIGHT * uDay * 15.0 * (vec3(front) + vec3(1.0, 0.72, 0.46) * 0.62 * through * back);
    light += DAYLIGHT * uDay * 15.0 * vec3(0.05, 0.028, 0.018) * smoothstep(-0.5, 0.35, dot(n, way)) * smoothstep(0.7, 0.0, dot(n, way)) * (0.3 + 0.7 * sun) * length(f);
    vec3 soft = open * (vec3(0.020, 0.024, 0.036) * (0.7 + 0.5 * n.y) + vec3(0.10, 0.135, 0.22) * 0.5 * pow(max(dot(n, normalize(vec3(0.8, 0.35, -0.5))), 0.0), 1.5));
    // Light thrown up by the table
    soft += vec3(0.05, 0.036, 0.026) * uDay * max(0.0, 0.25 - 0.75 * n.y) * exp(-1.1 * vPlace.y);
    float hollow = mix(open, 1.0, 0.28);
    light = light * hollow + soft;

    vec3 clay = vec3(0.86, 0.885, 0.90);
    // Glaze gathers in corners, and there it is blue-green
    clay *= mix(vec3(0.80, 0.90, 0.93), vec3(1.0), smoothstep(0.35, 0.95, open));
    float blue = cobalt() * uPaint;
    // Thin cobalt is pale and thick cobalt nearly black, because light crosses the ink twice
    vec3 ink = exp(-blue * (0.55 + 1.15 * blue) * vec3(4.6, 2.75, 0.92));
    vec3 c = clay * ink * light;

    float nv = max(dot(m, v), 0.0);
    float shine = 0.043 + 0.5 * pow(1.0 - nv, 5.0);
    vec3 r = reflect(-v, m);
    float seen = mix(0.25, 1.0, smoothstep(0.1, 0.9, open));
    vec3 mirror = around(vPlace + n * 0.01, r, 0.0) * mix(1.0, smoothstep(0.0, 0.5, sun), smoothstep(0.75, 0.95, dot(r, way)));
    c += shine * mirror * seen;
    // A single pixel must not outshine the window
    c = min(c, vec3(1.7));
    gl_FragColor = vec4(c * reach(vPlace), uFlip < 0.0 ? vPlace.y : 1.0);
  }
`;

export const TABLE_VERTEX = /* glsl */ `
  varying vec3 vPlace;
  varying vec4 vClip;
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.0);
    vPlace = w.xyz;
    gl_Position = vClip = projectionMatrix * viewMatrix * w;
  }
`;
export const TABLE_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec3 vPlace;
  varying vec4 vClip;
  uniform vec3 uEye;
  uniform sampler2D uMirror;
  uniform vec4 uFeet[11]; // where each piece stands, and how wide it is
  ${LIGHT}
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.0), f.x), f.y);
  }
  void main() {
    vec3 v = normalize(uEye - vPlace);
    vec3 n = vec3(0.0, 1.0, 0.0);
    vec2 g = vPlace.xz * vec2(0.55, 5.5) + 0.35 * noise(vPlace.xz * vec2(0.5, 1.6));
    float grain = noise(g * vec2(1.0, 3.0)) * 0.5 + noise(g * vec2(3.0, 11.0)) * 0.3 + noise(g * vec2(7.0, 47.0)) * 0.2;
    vec3 wood = mix(vec3(0.010, 0.0052, 0.0036), vec3(0.050, 0.024, 0.014), smoothstep(0.25, 0.75, grain));
    float near = 1.0;
    for (int i = 0; i < 11; i++) {
      if (uFeet[i].z <= 0.0) continue;
      float d = length(vPlace.xz - uFeet[i].xy) / uFeet[i].z;
      near *= 1.0 - 0.72 * exp(-1.6 * d * d);
    }
    float light = facing(arriving(vPlace), n) * shadow(vPlace, n);
    vec3 c = wood * (DAYLIGHT * uDay * 15.0 * light + vec3(0.012, 0.015, 0.024)) * near;
    // Polish: what stands on the table, sharp at its foot and softer higher up
    vec2 uv = vClip.xy / vClip.w * 0.5 + 0.5;
    float shine = 0.05 + 0.95 * pow(1.0 - max(v.y, 0.0), 5.0);
    float height = max(0.0, texture2D(uMirror, uv).a);
    vec4 sum = vec4(0.0);
    float spin = 6.2832 * hash(gl_FragCoord.xy);
    for (int i = 0; i < 16; i++) {
      float r = sqrt((float(i) + 0.5) / 16.0), a = float(i) * 2.39996 + spin;
      vec2 o = r * vec2(cos(a), sin(a) * 1.6) * (0.0012 + 0.010 * min(height, 1.2)) * (0.7 + 0.6 * grain);
      sum += vec4(texture2D(uMirror, uv + o).rgb, 1.0);
    }
    c += sum.rgb / sum.a * (shine * 1.5 + 0.05) * (0.75 + 0.5 * grain);
    vec3 r = reflect(-v, n);
    c += shine * vec3(0.006, 0.008, 0.014) * near;
    // The table ends in the dark
    c *= smoothstep(9.0, 2.5, length(vPlace.xz - vec2(0.0, -0.3)));
    gl_FragColor = vec4(c * reach(vPlace), 1.0);
  }
`;

export const THREAD_VERTEX = /* glsl */ `
  uniform float uFlip;
  attribute vec2 aTwist; // how far along, and how far round
  varying vec3 vPlace, vNormal;
  varying vec2 vTwist;
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.0);
    vPlace = w.xyz;
    vNormal = mat3(modelMatrix) * normal;
    vTwist = aTwist;
    w.y *= uFlip;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;
export const THREAD_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec3 vPlace, vNormal;
  varying vec2 vTwist;
  uniform vec3 uEye;
  uniform float uFlip;
  ${LIGHT}
  void main() {
    vec3 v = normalize(vec3(uEye.x, uEye.y * uFlip, uEye.z) - vPlace);
    vec3 n = normalize(vNormal);
    // Two strands twisted together
    float ply = abs(sin(vTwist.x * 150.0 + vTwist.y));
    vec3 f = arriving(vPlace);
    float sun = shadow(vPlace, n);
    float light = facing(f, n) * sun;
    vec3 r = reflect(-v, n);
    vec3 gold = vec3(1.0, 0.62, 0.20);
    vec3 way = normalize(uWindow - vPlace);
    float gleam = pow(max(dot(r, way), 0.0), 7.0) * sun + 0.12 * pow(1.0 - max(dot(n, v), 0.0), 2.0);
    vec3 c = gold * (0.35 + 0.65 * ply) * (14.0 * light * vec3(0.52, 0.46, 0.4) + 1.5 * gleam * uDay + 0.05);
    gl_FragColor = vec4(c * reach(vPlace), uFlip < 0.0 ? vPlace.y : 1.0);
  }
`;
