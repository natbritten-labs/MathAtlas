import { FRAME } from './species';

/** What everything in the room shares: one warm lamp, low on the left, which the visitor can move a little, and the cool dark */
const COMMON = /* glsl */ `
  uniform vec3 uLamp;    // where the lamp is
  uniform vec4 uPool;    // the middle of the picture, how large the board is with the velvet round it, and how bright the lamp is
  uniform vec4 uSweep;   // the line of light that checks: direction, place along it, brightness
  uniform float uCell;   // how wide that line is
  const vec3 WARM = vec3(1.0, 0.83, 0.58), COOL = vec3(0.34, 0.50, 0.85);
  float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  float pool(vec3 at) { float d = distance(at.xy, uLamp.xy) / uPool.z; return uPool.w * 1.65 / (1.0 + 1.0 * d * d); }
  float sweep(vec3 at) { float d = (dot(at.xy, uSweep.xy) - uSweep.z) / uCell; return uSweep.w * exp(-d * d * 9.0); }
  // Polished lacquer: a tall warm window and a dim cool one, seen in the surface
  vec3 polish(vec3 n, vec3 v) {
    vec3 r = reflect(-v, n);
    vec2 a = r.xy - vec2(-0.30, 0.34) - 0.30 * ((uLamp.xy - uPool.xy) / uPool.z - vec2(-0.62, 0.18));
    float window = smoothstep(0.17, 0.05, abs(a.x + 0.3 * a.y)) * smoothstep(0.36, 0.12, abs(a.y));
    float far = smoothstep(0.7, 0.0, length(r.xy - vec2(0.55, 0.1)));
    float fresnel = 0.045 + 0.25 * pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 5.0);
    return (vec3(0.9, 0.92, 1.0) * window * 0.42 + COOL * far * 0.10) * fresnel;
  }
`;

export const TILE_VERTEX = /* glsl */ `
  attribute vec4 aEdges;
  attribute vec2 aTile; // a number of its own, and how brightly it is picked out
  varying vec3 vAt, vNormal2, vLocal;
  varying vec4 vEdges;
  varying vec2 vTile;
  void main() {
    vLocal = position;
    vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0);
    vAt = w.xyz;
    vNormal2 = normalize(mat3(instanceMatrix) * normal);
    vEdges = aEdges;
    vTile = aTile;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;

export const TILE_FRAGMENT = /* glsl */ `
  ${COMMON}
  varying vec3 vAt, vNormal2, vLocal;
  varying vec4 vEdges;
  varying vec2 vTile;
  uniform float uBar; // 1 for the rail round the board, whose gilt lip is where aTile.x is 1
  float stroke(float d, float w) { float aa = fwidth(d); return (1.0 - smoothstep(w - aa, w + aa, abs(d))) * min(1.0, 2.2 * w / aa); }
  void main() {
    vec3 n = normalize(vNormal2), v = normalize(cameraPosition - vAt);
    vec3 c = vec3(0.0022, 0.0032, 0.0062);
    float gold = 0.0;
    vec2 p = vLocal.xy;
    float top = smoothstep(0.7, 0.95, vNormal2.z);
    if (uBar < 0.5) {
      // Depth in the lacquer: a slow cloud of colour, and gold dust sprinkled thicker towards the corners
      c = mix(c, vec3(0.0020, 0.0085, 0.0105), noise(p * 5.0 + vTile.x * 9.0));
      vec2 q = abs(p);
      // No two tiles lie quite level
      n = normalize(n + top * 0.05 * vec3(hash(vTile.xx * 91.0) - 0.5, hash(vTile.xx * 37.0) - 0.5, 0.0));
      vec2 g = p * 150.0 + vTile.x * 71.0, id = floor(g);
      float dust = step(0.988 - 0.03 * smoothstep(0.35, 0.65, min(q.x, q.y) + 0.2), hash(id)) * smoothstep(0.5, 0.2, length(fract(g) - 0.5));
      dust *= smoothstep(1.4, 0.4, fwidth(g.x)) * (0.3 + 1.2 * hash(id + 7.0));
      gold += dust * 0.55;
      // A gilt line along each diagonal, so that four halves have a field each and two make a diamond
      gold += stroke((q.x - q.y) * 0.7071, 0.0016) * smoothstep(0.045, 0.06, q.x) * 0.55;
      gold += stroke(q.x + q.y - 0.052, 0.0022) * 0.8;
      gold += (1.0 - smoothstep(0.016, 0.020, q.x + q.y)) * 0.7;
      // The rim
      gold += stroke(max(q.x, q.y) - 0.466, 0.0020) * 0.7;
      // A plain edge has a border of its own: two lines, and beads between them
      bool upright = q.y > q.x;
      float edge = upright ? (p.y > 0.0 ? vEdges.x : vEdges.z) : (p.x > 0.0 ? vEdges.y : vEdges.w);
      if (abs(edge) < 0.5) {
        float along = upright ? p.x : p.y, depth = 0.5 - max(q.x, q.y);
        float room = 0.5 - depth - abs(along);
        gold += (stroke(depth - 0.058, 0.0022) + stroke(depth - 0.110, 0.0016)) * step(0.022, room) * 0.75;
        vec2 bead = vec2((fract(along * 20.0) - 0.5) / 20.0, depth - 0.084);
        float r = length(bead), aa = fwidth(depth);
        gold += (1.0 - smoothstep(0.0095 - aa, 0.0095 + aa, r)) * step(0.045, room) * 0.75;
      }
      gold *= top;
    } else {
      float grain = noise(vec2(vAt.x + vAt.y, vAt.x - vAt.y) * vec2(3.0, 3.0)) * 0.5 + 0.5 * noise(vAt.xy * 30.0);
      c = mix(vec3(0.006, 0.0025, 0.0020), vec3(0.016, 0.0055, 0.0035), grain);
      gold = vTile.x;
    }
    vec3 l = normalize(uLamp - vAt), h = normalize(l + v);
    float light = pool(vAt);
    float lit = max(dot(n, l), 0.0), nh = max(dot(n, h), 0.0);
    vec3 leaf = vec3(1.0, 0.62, 0.22) * (0.10 + 0.70 * lit + 1.3 * pow(nh, 16.0) + 3.2 * pow(nh, 120.0));
    vec3 o = c * (0.35 + 3.0 * lit) * WARM + polish(n, v);
    o += top * (1.0 - uBar) * WARM * vec3(0.55, 1.0, 1.0) * pow(nh, 7.0) * 0.014; // the lamp, spread out in old lacquer
    o += WARM * (pow(nh, 14.0) * 0.16 + 0.05 * lit) * (1.0 - top);
    o = mix(o, leaf, min(gold, 1.0));
    o *= light;
    o += vec3(1.0, 0.78, 0.42) * sweep(vAt) * (0.05 + 1.3 * gold) * top;
    // Picked out by the keyboard or the hand
    float border = smoothstep(0.452, 0.485, max(abs(p.x), abs(p.y)));
    o += vec3(1.0, 0.72, 0.34) * vTile.y * (0.012 + 0.65 * border) * top * (1.0 - uBar);
    gl_FragColor = vec4(o, 1.0);
  }
`;

/** The dark that one tile throws on one flat thing under it: the velvet, or the tile it lies on */
export const SHADE_VERTEX = /* glsl */ `
  attribute vec4 aFrom; // where the tile is, seen from that surface, its turn there, and how high it is above it
  attribute float aOn;  // 1 for a tile, whose edges end the shadow
  uniform vec3 uLamp;
  varying vec2 vP;
  varying vec3 vFrom;
  varying float vHigh, vOn;
  void main() {
    vP = position.xy * 2.0 * mix(1.1 + 2.7 * aFrom.w, 0.49, aOn);
    vec3 to = vec3(mix(aFrom.xy, vec2(0.0), aOn) + vP, 0.0);
    vP = to.xy;
    vec4 middle = instanceMatrix * vec4(aFrom.xy, aFrom.w, 1.0);
    vec3 l = uLamp - middle.xyz;
    // The lamp is low, so shadows are long
    vec2 slide = -l.xy / max(l.z, 0.45 * length(l.xy)) * (0.075 + aFrom.w) * 1.15;
    vFrom = vec3(aFrom.xy + (transpose(mat3(instanceMatrix)) * vec3(slide, 0.0)).xy, aFrom.z);
    vHigh = aFrom.w; vOn = aOn;
    gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(to, 1.0);
  }
`;
export const SHADE_FRAGMENT = /* glsl */ `
  varying vec2 vP;
  varying vec3 vFrom;
  varying float vHigh, vOn;
  void main() {
    float c = cos(vFrom.z), s = sin(vFrom.z);
    vec2 q = mat2(c, -s, s, c) * (vP - vFrom.xy);
    vec2 d = abs(q) - 0.45;
    float away = length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
    float soft = 0.05 + 0.42 * vHigh;
    float a = 1.0 - smoothstep(-soft * 0.5, soft + 0.04, away);
    gl_FragColor = vec4(0.0, 0.0, 0.0, a * 0.88 / (1.0 + 0.8 * vHigh));
  }
`;

export const TABLE_VERTEX = /* glsl */ `
  varying vec3 vAt;
  void main() { vec4 w = modelMatrix * vec4(position, 1.0); vAt = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }
`;
export const TABLE_FRAGMENT = /* glsl */ `
  ${COMMON}
  uniform float uHigh;  // how much of the height the picture shows
  uniform float uBoard; // how wide the board is, which throws a shadow of its own
  varying vec3 vAt;
  // Soft folds, deeper away from the board
  float folds(vec2 p) {
    vec2 q = p / uPool.z;
    q += 0.10 * vec2(sin(q.y * 4.1 + 1.0) + 0.5 * sin(q.x * 7.3 + q.y * 3.0), sin(q.x * 3.7 + 2.0) + 0.5 * sin(q.y * 6.1 - q.x * 4.0));
    float a = 0.5 + 0.5 * sin(dot(q, vec2(0.80, 0.60)) * 13.0 + 1.3 * sin(dot(q, vec2(-0.60, 0.80)) * 3.1));
    float b = 0.5 + 0.5 * sin(dot(q, vec2(0.45, -0.89)) * 9.0 + 1.7 * sin(dot(q, vec2(0.89, 0.45)) * 2.3) + 2.0);
    return a * a * (0.45 + 0.55 * b) + 0.6 * b;
  }
  float hidden(vec2 p, vec2 half2, float soft) {
    vec2 d = abs(p) - half2;
    return 1.0 - smoothstep(-soft, soft, length(max(d, 0.0)) + min(max(d.x, d.y), 0.0));
  }
  void main() {
    vec3 v = normalize(cameraPosition - vAt), l = normalize(uLamp - vAt);
    float far = fwidth(vAt.x);
    float edge = max(abs(vAt.x), abs(vAt.y)) - uBoard * 0.5;
    float deep = smoothstep(0.02, 0.22, edge / uPool.z) * 0.038 * uPool.z;
    float e = 0.006 * uPool.z, f0 = folds(vAt.xy);
    vec2 slope = deep * vec2(folds(vAt.xy + vec2(e, 0.0)) - f0, folds(vAt.xy + vec2(0.0, e)) - f0) / e;
    slope /= 1.0 + 1.6 * length(slope);
    // The nap leans where a hand last brushed it, and shines where it leans from the eye
    vec2 lie = mat2(0.94, 0.34, -0.34, 0.94) * vAt.xy;
    float brush = noise(lie * vec2(1.3, 3.4) * 6.0 / uPool.z + 3.0) * 0.55 + noise(lie * vec2(4.0, 9.0) * 6.0 / uPool.z) * 0.45;
    float nap = 0.5 + 0.5 * (noise(lie * vec2(620.0, 330.0)) - 0.5) * (1.0 - smoothstep(0.0012, 0.005, far))
      + 0.35 * (noise(lie * vec2(210.0, 130.0) + 40.0) - 0.5) * (1.0 - smoothstep(0.003, 0.012, far))
      + 0.16 * (noise(gl_FragCoord.xy * 0.45) - 0.5);
    vec3 n = normalize(vec3(-slope + vec2(brush - 0.5, 0.35 * (brush - 0.5)) * 0.55, 1.0));
    float nl = max(dot(n, l), 0.0), nv = clamp(dot(n, v), 0.0, 1.0);
    // Pile is brightest at a grazing angle, to the lamp as to the eye
    float graze = pow(1.0 - nl, 2.5) * nl * 2.4 + pow(1.0 - nv, 2.0) * 0.9;
    vec3 c = vec3(0.0026, 0.0225, 0.0190) * (0.30 + 1.4 * nap) * (0.08 + 1.2 * nl);
    c += vec3(0.020, 0.062, 0.050) * graze * (0.35 + 1.3 * nap) * (0.5 + brush);
    float close = distance(vAt.xy, uLamp.xy) / uPool.z;
    c *= WARM * (0.62 + 3.4 / (1.0 + 7.0 * close * close));
    // The rail shades the velvet beyond it, and the velvet inside an empty board
    vec2 slide = -l.xy / l.z * 0.15;
    float side = uBoard * 0.5 + 0.13;
    float dark = hidden(vAt.xy - slide, vec2(side), 0.04 + 0.10 * length(slide)) * step(0.13, edge);
    dark = max(dark, 0.7 * hidden(vAt.xy - slide * 3.0, vec2(side - 0.1), 0.35 * length(slide * 3.0)) * step(0.13, edge));
    float inner = 1.0 - hidden(vAt.xy - slide, vec2(uBoard * 0.5 + 0.02), 0.03);
    dark = max(dark, inner * step(edge, 0.05));
    c *= 1.0 - 0.86 * dark;
    float words = 1.0 - 0.80 * smoothstep(0.24, 0.42, (vAt.y - uPool.y) / uHigh);
    gl_FragColor = vec4(c * pool(vAt) * words + vec3(0.03, 0.02, 0.008) * sweep(vAt), 1.0);
  }
`;

/** The lamp: a brass shade seen from above, pierced so that some of its light escapes */
export const SHADE_OF_LAMP_VERTEX = /* glsl */ `
  varying vec3 vAt, vN, vLocal;
  void main() {
    vLocal = position;
    vN = normalize(mat3(modelMatrix) * normal);
    vec4 w = modelMatrix * vec4(position, 1.0);
    vAt = w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;
export const SHADE_OF_LAMP_FRAGMENT = /* glsl */ `
  ${COMMON}
  uniform float uGlow2;
  varying vec3 vAt, vN, vLocal;
  void main() {
    vec3 n = normalize(vN), v = normalize(cameraPosition - vAt);
    float around = atan(vLocal.y, vLocal.x), r = length(vLocal.xy);
    // Spun metal: fine rings
    n = normalize(n + 0.05 * (noise(vec2(r * 260.0, around * 1.5)) - 0.5) * vec3(vLocal.xy / max(r, 0.01), 0.0));
    vec3 q = reflect(-v, n);
    float window = smoothstep(0.34, 0.05, abs(q.x + 0.52)) * smoothstep(0.75, 0.1, abs(q.y - 0.36));
    float strip = smoothstep(0.10, 0.02, abs(q.x - 0.62)) * smoothstep(0.9, 0.2, abs(q.y + 0.1));
    float floor2 = smoothstep(0.15, -0.7, q.z);
    float spark = smoothstep(0.16, 0.0, length(q.xy - vec2(-0.40, 0.42)));
    vec3 c = vec3(0.95, 0.54, 0.17) * (0.020 + 0.55 * window + 0.30 * strip + 1.5 * spark) + vec3(0.9, 0.42, 0.12) * floor2 * 0.35;
    // Rows of small holes, closer together towards the top
    float row = (r - 0.20) / 0.068, id = floor(row);
    float count = 14.0 + 6.0 * id;
    vec2 h = vec2((fract(around / 6.28318 * count + 0.5 * mod(id, 2.0)) - 0.5) * 6.28318 * r / count, (fract(row) - 0.5) * 0.068);
    float inRows = step(0.0, id) * step(id, 3.5) * step(0.2, vN.z);
    float size = 0.0135, d = length(h), aa = fwidth(r) + 1e-4;
    float hole = (1.0 - smoothstep(size - aa, size + aa, d)) * inRows;
    c *= 1.0 - 0.6 * (1.0 - smoothstep(size, size + 0.010, d)) * inRows;
    c = mix(c, vec3(1.0, 0.62, 0.24) * 2.4 * uGlow2, hole);
    gl_FragColor = vec4(c, 1.0);
  }
`;

/** Each half of a moth is three thin sheets: hindwing, forewing, body. `uCast` draws their shadow instead. */
export const MOTH_VERTEX = /* glsl */ `
  attribute float aPart;  // 0 forewing, 1 hindwing, 2 body
  attribute vec4 aHalf;   // species, side (1 right, −1 left), how far the wings are raised, and how much alive it is
  attribute vec4 aLook;   // glow, how far out of focus, the height of what is below, and its own shade and size, from −1 to 1
  uniform vec3 uLamp;
  uniform float uCast;
  varying vec2 vUv2;
  varying vec3 vAt, vN, vX, vY;
  varying vec4 vHalf, vLook;
  varying float vPart, vHigh;
  void main() {
    vHigh = 0.0;
    vec2 size = aPart > 1.5 ? vec2(${FRAME.body[0]}, ${FRAME.body[1]}) : vec2(${FRAME.wing[0]}, ${FRAME.wing[1]});
    vec2 p = vec2(uv.x * size.x, uv.y * size.y - ${FRAME.wing[2]});
    float alive = aHalf.w;
    vec3 at, n = vec3(0.0, 0.0, 1.0);
    if (aPart > 1.5) {
      // Round, and fuller at the chest than at the tail
      float wide = 0.056, k = clamp(p.x / wide, 0.0, 1.0);
      float full = mix(0.72, 1.0, smoothstep(-0.05, 0.05, p.y)) * (1.0 - 0.35 * smoothstep(0.12, 0.18, p.y));
      float dome = sqrt(max(0.0, 1.0 - k * k)) * mix(0.0012, 0.068 * full, alive);
      float feeler = smoothstep(0.17, 0.25, p.y) * 0.050 * alive;
      at = vec3(p.x, p.y, mix(0.002, 0.0045, alive) + max(dome, 0.012 * alive) + feeler);
      n = p.x < wide ? normalize(vec3(k * mix(0.25, 0.92, alive), -0.35 * alive * smoothstep(0.02, -0.18, p.y) + 0.3 * alive * smoothstep(0.10, 0.17, p.y), sqrt(1.0 - 0.8 * k * k))) : n;
    } else {
      // Hinged at the body and slightly arched, with a give at the tips
      float raise = aHalf.z * (aPart > 0.5 ? 0.62 : 1.0) * (1.0 + 0.35 * p.x * sign(aHalf.z));
      float arch = (aPart > 0.5 ? 0.060 : 0.085) * alive;
      float k = p.x / 0.44;
      at = vec3(p.x * cos(raise), p.y, p.x * sin(raise) + arch * sin(3.14159 * min(k, 1.0)) * (0.6 + p.y));
      at.z += (aPart > 0.5 ? 0.0015 : 0.0030) + alive * (aPart > 0.5 ? 0.004 : 0.020);
      // The leading edge is stiff and high, and the wing falls away behind it. Its veins ripple it a little.
      float run = (p.y - (aPart > 0.5 ? -0.08 : 0.08)) / 0.16;
      at.z += alive * k * (0.030 * run + 0.007 * sin(run * 9.0 + p.x * 12.0));
      float slope = tan(clamp(raise, -1.2, 1.2)) + arch * 3.14159 / 0.44 * cos(3.14159 * k) * 0.6;
      n = normalize(vec3(-slope, -alive * k * (0.030 + 0.063 * cos(run * 9.0 + p.x * 12.0)) / 0.16, 1.0));
    }
    at *= 1.0 + alive * (0.10 + 0.055 * aLook.w); // a living moth is a little larger than its picture, some more than others
    at.x *= aHalf.y; n.x *= aHalf.y;
    mat3 turn = mat3(instanceMatrix);
    vec4 w = modelMatrix * instanceMatrix * vec4(at, 1.0);
    vN = normalize(turn * n);
    vX = normalize(turn * vec3(n.z, 0.0, -n.x));
    vY = normalize(turn * vec3(0.0, 1.0, 0.0));
    vUv2 = uv; vHalf = aHalf; vLook = aLook; vPart = aPart;
    if (uCast > 0.5) {
      float high = max(0.0, w.z - aLook.z);
      // Away from the lamp. High up this is kept shorter than it would be, so that the shadow still falls on the board.
      vec3 l = uLamp - w.xyz;
      w.xy -= l.xy / max(l.z, 0.3 * uLamp.z) * min(high, 0.12 + 0.30 * (1.0 - exp(-high)));
      w.z = aLook.z + 0.0012;
      vHigh = high;
    }
    vAt = w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;

export const MOTH_FRAGMENT = /* glsl */ `
  precision highp sampler2DArray;
  ${COMMON}
  uniform sampler2DArray uColour, uLie;
  uniform float uCast;
  varying vec2 vUv2;
  varying vec3 vAt, vN, vX, vY;
  varying vec4 vHalf, vLook;
  varying float vPart, vHigh;
  void main() {
    vec3 where = vec3(vUv2, (vHalf.x - 1.0) * 3.0 + vPart);
    float alive = vHalf.w;
    if (uCast > 0.5) {
      // Softer the higher it flies, by the same amount whatever the size of the pictures
      float a = texture(uColour, where, log2(float(textureSize(uColour, 0).y) * (0.008 + 0.075 * vHigh / (0.6 + vHigh)))).a;
      // The blurred picture reaches its frame, which must not show
      a = smoothstep(0.04, 1.0, a) * smoothstep(0.0, 0.30, 1.0 - vUv2.x) * smoothstep(0.0, 0.22, vUv2.y) * smoothstep(0.0, 0.18, 1.0 - vUv2.y);
      gl_FragColor = vec4(0.0, 0.0, 0.0, a * 0.84 * smoothstep(0.0, 0.25, alive) / (1.0 + 0.10 * vHigh));
      return;
    }
    vec4 t = texture(uColour, where, vLook.y - 0.8);
    if (t.a < 0.012) discard;
    // The picture stops at the gilt line, short of the edge
    if (vUv2.x * (vPart > 1.5 ? ${FRAME.body[0].toFixed(3)} : ${FRAME.wing[0].toFixed(3)}) < 0.034 * (1.0 - alive)) discard;
    vec4 lie = texture(uLie, where, vLook.y);
    vec3 b = t.rgb / t.a; b *= b;
    b *= 1.0 + alive * vLook.w * vec3(0.16, 0.12, 0.05); // no two are quite the same shade
    vec2 tilt = (lie.xy * 2.0 - 1.0) * vec2(vHalf.y, 1.0);
    vec3 v = normalize(cameraPosition - vAt);
    // Even those that fly above the lamp are lit from a little higher than they are
    float level = 0.85 * uLamp.z;
    vec3 l = normalize(uLamp - vec3(vAt.xy, level * (1.0 - exp(-vAt.z / level)))), h = normalize(l + v);
    vec3 flat2 = normalize(vN);
    vec3 n = normalize(flat2 + (vX * tilt.x + vY * tilt.y) * mix(0.45, 1.35, alive));
    if (dot(flat2, v) < 0.0) { n = -n; flat2 = -flat2; b *= 0.7; }

    float nl = dot(n, l), nh = max(dot(n, h), 0.0), nv = clamp(dot(n, v), 0.0, 1.0);
    float light = pool(vAt);
    // Colours made by the shape of the scales change with the angle of the light
    float turn = dot(flat2, h) * 2.1 + 0.5 * dot(flat2, v) + 0.16 * tilt.x + 0.12 * noise(vUv2 * 9.0);
    vec3 rainbow = 0.5 + 0.5 * cos(6.2832 * (turn + vec3(0.02, 0.36, 0.68)));
    float grey = dot(b, vec3(0.3, 0.6, 0.1));
    b = mix(b, grey * rainbow * 1.9 + b * 0.45, lie.z * 0.30);

    // What lies above throws a shadow: the forewing on the hindwing, and the body on both
    vec2 frame = vPart > 1.5 ? vec2(${FRAME.body[0]}, ${FRAME.body[1]}) : vec2(${FRAME.wing[0]}, ${FRAME.wing[1]});
    vec2 here = vUv2 * frame, side = vec2(dot(l, vX) * vHalf.y, dot(l, vY));
    float shade = 0.0;
    if (vPart > 0.5 && vPart < 1.5) shade = 0.62 * texture(uColour, vec3(vUv2 + side * 0.026 / frame, (vHalf.x - 1.0) * 3.0), 2.6).a;
    if (vPart < 1.5) shade = max(shade, 0.62 * (1.0 - smoothstep(0.030, 0.062 + 0.055 * max(0.0, -side.x), here.x)) * smoothstep(-0.22, -0.12, here.y - ${FRAME.wing[2]}));
    shade *= alive;

    // The lamp also shines through thin wings from behind
    float day = 0.07 + 1.30 * pow(max(0.0, nl * 0.88 + 0.12), 1.25);
    float thin = vPart > 1.5 ? 0.0 : max(0.0, -nl);
    vec3 o = b * (day * WARM * 1.85 * (1.0 - shade) + COOL * (0.09 + 0.16 * max(0.0, n.x)) * (1.0 - 0.6 * shade));
    o += b * (0.4 + b) * WARM * thin * 2.4;
    o += (0.35 * b + 0.05) * WARM * pow(nh, 14.0) * lie.w * 2.0 * (1.0 - shade);
    o += (vPart > 1.5 ? 0.10 + b : 0.5 * b) * WARM * pow(1.0 - nv, 2.5) * (0.35 + 0.65 * max(0.0, nl)) * 1.1; // down at the edges
    o += (grey * 0.6 + 0.05) * rainbow * pow(nh, 9.0) * lie.z * 0.9;
    // From close by, single scales flash as they catch the lamp
    vec2 cell = floor(here * 300.0), spot = fract(here * 300.0) - 0.5;
    vec3 jog = vec3(hash(cell + vHalf.x * 17.0), hash(cell + 41.0), 0.5) - 0.5;
    float flash = pow(max(dot(normalize(n + jog * 0.9), h), 0.0), 160.0) * smoothstep(0.5, 0.2, length(spot));
    if (vPart < 1.5) o += (0.5 * WARM + b) * flash * 1.1 * (1.0 - shade) * (1.0 - smoothstep(0.0012, 0.0040, fwidth(here.x)));

    // Until its other half is there, it is a picture under the lacquer
    float mean = dot(b, vec3(0.3, 0.6, 0.1));
    vec3 inlay = mix(vec3(mean), b, 0.80) * (0.16 + 1.05 * max(dot(flat2, l), 0.0)) * WARM * 0.78 + polish(flat2, v) * 0.8;
    o = mix(inlay, o, alive) * light * (1.0 + 0.6 * smoothstep(0.1, 1.2, vAt.z / uLamp.z));
    o /= 1.0 + 0.55 * max(o.r, max(o.g, o.b)); // bright, but never burnt out

    float beam = sweep(vAt);
    o += b * (vLook.x * 0.55 + beam * 0.7) + vec3(1.0, 0.74, 0.36) * (vLook.x * 0.05 + beam * 0.10);
    gl_FragColor = vec4(o * t.a, t.a);
  }
`;
