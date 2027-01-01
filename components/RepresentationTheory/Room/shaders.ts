/** Numbers that do not look like a pattern */
const HASH = /* glsl */ `
  uint stir(uint x) { x ^= x >> 16; x *= 0x7feb352dU; x ^= x >> 15; x *= 0x846ca68bU; x ^= x >> 16; return x; }
  vec4 dice(uint a, uint b) {
    uint h = stir(a * 1973U + stir(b * 9277U + 26699U));
    vec4 d; for (int i = 0; i < 4; i++) { h = stir(h + 0x9e3779b9U); d[i] = float(h >> 8) / 16777216.0; }
    return d;
  }
`;

/** Plates lie in tiles of one picture. A place on a plate runs from −0.5 to 0.5, with y away from us. */
const TILES = /* glsl */ `
  uniform ivec2 uTiles;   // plates across and up
  uniform int uEach;      // grains on each plate
  vec2 inTile(int plate, vec2 p, float cells) {
    vec2 q = clamp(p + 0.5, 0.0, 1.0) * (1.0 - 1.0 / cells) + 0.5 / cells;
    return (vec2(plate % uTiles.x, plate / uTiles.x) + q) / vec2(uTiles);
  }
`;

export const FLAT_VERTEX = /* glsl */ `void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }`;

/** One moment in the life of every grain: on the plate it is kicked, in the air it falls */
export const SAND_STEP = /* glsl */ `
  precision highp float;
  ${HASH}
  ${TILES}
  uniform sampler2D uA, uB;    // place and height, speed
  uniform sampler2D uField;    // how far each point of the plate stands from rest
  uniform sampler2D uPile;     // layers of sand
  uniform float uPileCells, uLayerHigh;
  uniform float uCells;        // size of one tile of uField
  uniform float uDt, uLoud, uWave, uStir;
  uniform int uStep, uFresh;
  uniform vec4 uBroom;         // where the finger is, and how far it moved
  layout(location = 0) out vec4 oA;
  layout(location = 1) out vec4 oB;
  const float G = 4.0;
  float height(int plate, vec2 p) { return texture(uField, inTile(plate, p, uCells)).r; }
  void main() {
    ivec2 at = ivec2(gl_FragCoord.xy);
    int id = at.y * textureSize(uA, 0).x + at.x, plate = id / uEach;
    vec4 own = dice(uint(id), 7U), r = dice(uint(id), uint(uStep) + 100U);
    if (uFresh == 1) { oA = vec4((own.xy - 0.5) * 0.985, 0.0, 1.0); oB = vec4(0.0); return; }
    vec3 p = texelFetch(uA, at, 0).xyz, v = texelFetch(uB, at, 0).xyz;
    if (p.z <= 0.0) {
      v = vec3(0.0);
      float e = 0.5 * uWave * 0.12;
      float w = height(plate, p.xy), s = uLoud * abs(w);
      // Below this the plate moves too little to throw the grain. It differs from grain to grain.
      float still = 0.022 + 0.085 * own.z * own.z + 0.7 * own.y * step(0.972, own.x);
      // A few heavy grains stay where they fell, between the lines
      // Under a heap it is held down
      float e2 = 1.6 / uPileCells, layers = textureLod(uPile, inTile(plate, p.xy, uPileCells), 1.2).r;
      still *= 1.0 + 0.14 * clamp(layers - 1.0, 0.0, 9.0);
      // Heaps that are too steep slide
      vec2 steep = vec2(textureLod(uPile, inTile(plate, p.xy + vec2(e2, 0.0), uPileCells), 1.2).r - textureLod(uPile, inTile(plate, p.xy - vec2(e2, 0.0), uPileCells), 1.2).r,
        textureLod(uPile, inTile(plate, p.xy + vec2(0.0, e2), uPileCells), 1.2).r - textureLod(uPile, inTile(plate, p.xy - vec2(0.0, e2), uPileCells), 1.2).r) * uLayerHigh / (2.0 * e2);
      float fall = length(steep);
      if (fall > 0.33) p.xy -= (steep / fall + 0.9 * (r.xz - 0.5)) * min(fall - 0.33, 3.0) * uLayerHigh * 1.1 * r.y;
      if (s > still || r.w < uStir) {
        vec2 down = -vec2(height(plate, p.xy + vec2(e, 0.0)) - height(plate, p.xy - vec2(e, 0.0)), height(plate, p.xy + vec2(0.0, e)) - height(plate, p.xy - vec2(0.0, e))) * sign(w);
        down /= max(length(down), 1e-4);
        s = clamp(s, 0.16, 1.9) * (0.75 + 0.5 * own.w);
        float up = sqrt(2.0 * G * 0.17 * uWave) * s;
        float turn = 6.2832 * r.x;
        v = vec3((vec2(cos(turn), sin(turn)) * 0.42 * r.y + down * 0.17) * up, up * (0.45 + 0.65 * r.z));
      }
    }
    if (v.z != 0.0 || p.z > 0.0) {
      v.z -= G * uDt;
      p += v * uDt;
      if (p.z <= 0.0) { p.z = 0.0; v = vec3(0.0); }
    }
    vec2 away = p.xy - uBroom.xy;
    float held = exp(-dot(away, away) / (0.055 * 0.055));
    p.xy += uBroom.zw * held * (0.7 + 0.5 * own.x);
    // The screw that holds the plate
    float mid = length(p.xy);
    if (mid < 0.0165) p.xy = (mid > 1e-5 ? p.xy / mid : vec2(1.0, 0.0)) * 0.0165;
    if (abs(p.x) > 0.4925) { p.x = sign(p.x) * 0.985 - p.x; v.x = -v.x; }
    if (abs(p.y) > 0.4925) { p.y = sign(p.y) * 0.985 - p.y; v.y = -v.y; }
    p.xy = clamp(p.xy, -0.4925, 0.4925);
    oA = vec4(p, 1.0);
    oB = vec4(v, 1.0);
  }
`;

/** How many grains lie at each place, for the height of the ridges and their shadows */
export const PILE_VERTEX = /* glsl */ `
  precision highp float;
  ${TILES}
  uniform sampler2D uA;
  uniform float uDot;
  void main() {
    int wide = textureSize(uA, 0).x;
    vec3 p = texelFetch(uA, ivec2(gl_VertexID % wide, gl_VertexID / wide), 0).xyz;
    gl_Position = vec4(inTile(gl_VertexID / uEach, p.xy, 1e6) * 2.0 - 1.0, 0.0, p.z > 0.004 ? 0.0 : 1.0);
    gl_PointSize = uDot;
  }
`;
export const PILE_FRAGMENT = /* glsl */ `
  uniform float uLayer;
  void main() { gl_FragColor = vec4(uLayer, 0.0, 0.0, 1.0); }
`;

/** The evening: a tall window behind us to the left, a room in the dark, and a lamp far off */
const LIGHT = /* glsl */ `
  uniform vec3 uEye;
  uniform vec4 uLens;  // in focus at, strength of the blur, largest blur, how deep the sharp part is
  uniform float uDay;  // brightness of the window
  uniform vec3 uPool;  // how far the light reaches from the front plate, how bright its edge is, how far the windows have swung
  const vec3 KEY = vec3(-0.5601, 0.5401, -0.6281);
  const vec3 SUN = vec3(1.0, 0.845, 0.63);
  const vec3 PALE = vec3(1.06, 0.97, 0.82); // the same sun, as white sand gives it back
  const vec3 GLOOM = vec3(0.030, 0.050, 0.066);
  float band(float x, float a, float b, float s) { return smoothstep(a - s, a + s, x) - smoothstep(b - s, b + s, x); }
  float bar(float x, float s) { float w = 0.075; return w / (w + s) * exp(-x * x / ((w + s) * (w + s) * 0.5)); }
  /** A window of three by four panes, blurred by s across and t upwards */
  float window(vec2 q, float s, float t) {
    float glass = band(q.x, -1.0, 1.0, s) * band(q.y, -1.0, 1.0, t);
    glass *= (1.0 - 0.9 * bar(q.x - 0.3333, s)) * (1.0 - 0.9 * bar(q.x + 0.3333, s));
    return glass * (1.0 - 0.9 * bar(q.y, t)) * (1.0 - 0.8 * bar(q.y - 0.5, t)) * (1.0 - 0.8 * bar(q.y + 0.5, t));
  }
  /** A pool of light round the front plate. Its edge can run outwards over the table. */
  float poolAt(vec3 p) {
    float r = length(vec2(p.x * 0.86, p.z - 0.22)), edge = (r - 0.86 * uPool.x) / 0.9;
    return (1.0 - 0.985 * smoothstep(0.66 * uPool.x, 1.22 * uPool.x, r)) * (1.0 + uPool.y * exp(-edge * edge));
  }
  /** Sunlight that reaches a place in the room, with the shadows of the window bars */
  float sunAt(vec3 p) {
    const vec3 U = vec3(0.7463, 0.0, -0.6656), V = vec3(0.3595, 0.8416, 0.4031);
    vec2 q = vec2(dot(p, U) - 0.55, dot(p, V) + 1.1);
    // Three windows side by side
    q.x -= 5.3 * clamp(floor(q.x / 5.3 + 0.5), -1.0, 1.0);
    return (0.17 + 0.83 * window(q / vec2(2.35, 5.2), 0.06, 0.05)) * poolAt(p);
  }
  /** What a polished thing sees in a direction */
  vec3 around(vec3 d, float s, float t) {
    float az = atan(d.x, -d.z) + uPool.z, el = asin(clamp(d.y, -1.0, 1.0));
    vec3 sky = mix(vec3(1.0, 0.74, 0.46), vec3(0.86, 0.82, 0.76), smoothstep(0.35, 0.95, el));
    vec3 c = vec3(0.012, 0.016, 0.020) + vec3(0.022, 0.017, 0.012) * smoothstep(-0.2, 1.2, el);
    // A row of tall windows, dimmer towards the right
    float i = clamp(floor((az + 0.20) / 0.34 + 0.5), -3.0, 1.0);
    // The low sun fills one window more than the others, and its lower half most
    c += sky * (i == 0.0 ? 0.52 : 0.24 - 0.03 * i) * exp(-pow((el - 0.50) / 0.27, 2.0)) * window(vec2(az + 0.20 - 0.34 * i, el - 0.63) / vec2(0.080, 0.34), s / 0.080, t / 0.34);
    c += vec3(1.0, 0.72, 0.44) * 0.035 * exp(-pow((az + 0.45) / 0.55, 2.0) - pow((el - 0.55) / 0.40, 2.0));
    c += vec3(1.0, 0.50, 0.20) * 0.35 * exp(-(pow(az - 1.25, 2.0) + pow(el - 0.45, 2.0)) / (0.06 + s * s));
    return c * uDay;
  }
  float blurOf(vec3 p) { float far = distance(p, uEye), off = far - uLens.x; return clamp(uLens.y * sign(off) * max(abs(off) - uLens.w, 0.0) / far, -uLens.z, uLens.z); }
`;

const POSE = (many: number) => /* glsl */ `
  uniform vec4 uPose[${many}]; // across, towards us, turned by, lifted
  vec3 placed(int i, vec3 p) { float c = cos(uPose[i].z), s = sin(uPose[i].z); return vec3(uPose[i].x + c * p.x + s * p.z, p.y + uPose[i].w, uPose[i].y - s * p.x + c * p.z); }
  vec3 turned(int i, vec3 p) { float c = cos(uPose[i].z), s = sin(uPose[i].z); return vec3(c * p.x + s * p.z, p.y, c * p.z - s * p.x); }
`;

export const PLATE_VERTEX = (many: number) => /* glsl */ `
  ${POSE(many)}
  varying vec3 vLocal, vWorld, vNormal, vAcross, vAlong;
  flat varying int vPlate;
  void main() {
    vPlate = gl_InstanceID;
    vLocal = position;
    vWorld = placed(gl_InstanceID, position);
    vNormal = turned(gl_InstanceID, normal);
    vAcross = turned(gl_InstanceID, vec3(1.0, 0.0, 0.0));
    vAlong = turned(gl_InstanceID, vec3(0.0, 0.0, 1.0));
    gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
  }
`;

/** Brushed brass that carries sand */
export const PLATE_FRAGMENT = /* glsl */ `
  precision highp float;
  ${TILES}
  ${LIGHT}
  uniform sampler2D uPile, uField, uBrush;
  uniform float uCells, uPileCells, uLayerHigh, uShimmer, uTime;
  varying vec3 vLocal, vWorld, vNormal, vAcross, vAlong;
  flat varying int vPlate;
  float pile(vec2 p, float lod) { return textureLod(uPile, inTile(vPlate, p, uPileCells), lod).r; }
  float field(vec2 p) { return texture(uField, inTile(vPlate, p, uCells)).r; }
  void main() {
    vec3 n = normalize(vNormal), v = normalize(uEye - vWorld);
    vec2 p = vec2(vLocal.x, -vLocal.z);
    bool top = vNormal.y > 0.999 && vLocal.y > -0.001;
    float tone = 1.0, wear = 0.0, sand = 0.0, shade = 1.0;
    float lean = float(vPlate % 7) * 0.137;
    if (top) {
      vec4 fine = texture2D(uBrush, p * vec2(1.0, 1.9) + lean), broad = texture2D(uBrush, p.yx * 0.23 + lean * 1.7), deep = texture2D(uBrush, p * vec2(5.0, 9.0));
      tone = 0.46 + 0.50 * fine.r + 0.34 * deep.r;
      wear = broad.b;
      n = normalize(n + vAlong * (0.075 * (fine.g - 0.5) + 0.050 * (deep.g - 0.5)) + vAcross * 0.012 * (fine.b - 0.5));
      if (uShimmer > 0.0) {
        float e = 1.5 / uCells;
        vec2 slope = vec2(field(p + vec2(e, 0.0)) - field(p - vec2(e, 0.0)), field(p + vec2(0.0, e)) - field(p - vec2(0.0, e))) / (2.0 * e);
        n = normalize(n - (vAcross * slope.x - vAlong * slope.y) * uShimmer);
      }
      // Sand hides the light beside it, and lies in the way of the sun
      vec2 to = vec2(dot(KEY, vAcross), -dot(KEY, vAlong)) / KEY.y;
      float near = pile(p, 2.5);
      float h = uLayerHigh;
      float dark = max(pile(p + to * h * 1.2, 0.8), 0.7 * pile(p + to * h * 2.8, 1.4));
      shade = exp(-0.85 * dark);
      sand = 1.0 - exp(-0.9 * near);
    }
    // Brushing spreads what is mirrored across the strokes
    vec3 seen = vec3(0.0);
    for (int i = 0; i < 7; i++) {
      float t = (float(i) - 3.0) / 3.0;
      vec3 m = normalize(n + vAlong * t * 0.022);
      seen += around(reflect(-v, m), 0.014, 0.020) * (1.0 - 0.6 * t * t);
    }
    seen /= 5.13;
    float facing = clamp(dot(n, v), 0.0, 1.0);
    vec3 brass = mix(vec3(0.90, 0.60, 0.235), vec3(0.50, 0.285, 0.098), 0.85 * wear);
    brass += (vec3(1.0, 0.92, 0.78) - brass) * pow(1.0 - facing, 5.0);
    float sun = sunAt(vWorld) * uDay;
    vec3 half_ = normalize(KEY + v);
    // Light caught on the strokes: wide across them, narrow along them
    float across = dot(half_, vAcross) / 0.16, along = dot(half_, vAlong) / 0.52;
    float glint = exp(-across * across - along * along) * 0.62 * step(0.0, n.y);
    float flat_ = max(dot(n, KEY), 0.0);
    vec3 c = brass * seen * 1.75 * (1.0 - 0.6 * sand);
    c += brass * SUN * sun * shade * (0.022 * flat_ + 0.07 * glint) * tone;
    c += brass * vec3(0.020, 0.016, 0.014) * (0.4 + 0.6 * n.y);
    c *= mix(1.0, tone, 0.6) * (1.0 - 0.45 * sand) * mix(0.0, 1.0, poolAt(vWorld));
    // Long use has darkened the rim of the face
    if (top) { float rim = max(abs(p.x), abs(p.y)); c *= 1.0 - 0.30 * smoothstep(0.30, 0.497, rim + 0.10 * (wear - 0.5)); c += mix(brass, vec3(1.0, 0.86, 0.62), 0.5) * SUN * 1.1 * sun * smoothstep(0.4895, 0.4920, rim); }
    gl_FragColor = vec4(c, blurOf(vWorld));
  }
`;

/** Turned brass: the stems, the screw in the middle, and the fittings of the bow */
export const SOLID_VERTEX = (many: number) => /* glsl */ `
  ${POSE(many)}
  attribute vec3 tint;
  varying vec3 vWorld, vNormal, vTint;
  void main() {
    vWorld = placed(gl_InstanceID, position);
    vNormal = turned(gl_InstanceID, normal);
    vTint = tint;
    gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
  }
`;
export const SOLID_FRAGMENT = /* glsl */ `
  precision highp float;
  ${LIGHT}
  uniform float uGround;
  varying vec3 vWorld, vNormal, vTint;
  void main() {
    vec3 n = normalize(vNormal), v = normalize(uEye - vWorld);
    if (dot(n, v) < 0.0) n = -n;
    float metal = step(0.0, vTint.r);
    vec3 base = abs(vTint);
    vec3 r = reflect(-v, n);
    float rise = clamp((vWorld.y - uGround) / 0.42, 0.0, 1.0);
    // Below the plate it is dark, and the leather shines back a little
    float open = mix(0.35, 1.0, smoothstep(-0.02, 0.02, vWorld.y)) * (0.35 + 0.65 * smoothstep(0.0, 0.12, rise));
    vec3 seen = r.y > 0.0 ? around(r, 0.07, 0.07) : vec3(0.008, 0.019, 0.016);
    float fresnel = pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 5.0);
    float lit = max(dot(n, KEY), 0.0) * sunAt(vWorld) * uDay;
    float glint = pow(max(dot(n, normalize(KEY + v)), 0.0), metal > 0.5 ? 60.0 : 24.0);
    vec3 c = metal > 0.5
      ? (base + (1.0 - base) * fresnel) * (seen * open + SUN * lit * open * (0.22 + 2.2 * glint) + GLOOM * 0.7)
      : base * (SUN * lit * 0.9 + GLOOM * 1.4) + (0.04 + 0.5 * fresnel) * seen * 0.7 + SUN * lit * glint * 0.35;
    gl_FragColor = vec4(c * min(poolAt(vWorld), 1.0), blurOf(vWorld));
  }
`;

/** The table: dark leather with lines of gold pressed into it */
export const TABLE_VERTEX = /* glsl */ `
  varying vec3 vWorld;
  void main() { vWorld = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0); }
`;
export const FRAMES = 6;
export const TABLE_FRAGMENT = /* glsl */ `
  precision highp float;
  ${LIGHT}
  uniform sampler2D uHide;
  uniform vec4 uFrame[${FRAMES}]; // middle, half width, half depth
  uniform float uTurn[${FRAMES}];
  varying vec3 vWorld;
  float line(float d, float w) { float e = fwidth(d) * 0.75; return (1.0 - smoothstep(w - e, w + e, abs(d))) * min(1.0, 2.0 * w / max(e, 1e-5) + 0.15); }
  void main() {
    vec3 v = normalize(uEye - vWorld);
    vec4 hide = texture2D(uHide, vWorld.xz * 1.35), wide = texture2D(uHide, vWorld.zx * 0.11 + 0.3);
    vec3 n = normalize(vec3((hide.r - 0.5) * 0.85, 1.0, (hide.g - 0.5) * 0.85));
    float gold = 0.0;
    for (int i = 0; i < ${FRAMES}; i++) {
      float c = cos(uTurn[i]), s = sin(uTurn[i]);
      vec2 d = vWorld.xz - uFrame[i].xy;
      vec2 q = abs(vec2(c * d.x - s * d.y, s * d.x + c * d.y)) - uFrame[i].zw;
      // Corners cut in by a quarter circle, as bookbinders do
      float r = 0.17, box = max(q.x, q.y), bite = r - length(q);
      float edge = max(box, bite);
      gold += line(edge, 0.0065) + 0.7 * line(edge + 0.045, 0.0028);
    }
    gold = min(gold, 1.0) * (0.55 + 0.45 * hide.b);
    float sun = sunAt(vWorld) * uDay;
    vec3 base = mix(vec3(0.0125, 0.058, 0.050), vec3(0.008, 0.036, 0.040), wide.b) * (0.50 + 0.72 * hide.b);
    vec3 c = base * (SUN * sun * max(dot(n, KEY), 0.0) * 1.9 + GLOOM * 3.0);
    vec3 half_ = normalize(KEY + v);
    c += SUN * sun * 0.055 * pow(max(dot(n, half_), 0.0), 26.0) * hide.b;
    vec3 r = reflect(-v, normalize(mix(n, vec3(0.0, 1.0, 0.0), 0.35)));
    c += around(vec3(r.x, abs(r.y), r.z), 0.22, 0.22) * (0.014 + 0.13 * pow(1.0 - max(dot(n, v), 0.0), 5.0));
    vec3 leaf = vec3(0.80, 0.52, 0.20) * (SUN * sun * 0.34 + around(reflect(-v, n), 0.2, 0.2) * 0.35 + GLOOM);
    c = mix(c, leaf, gold * 0.72) * mix(0.16, 1.0, min(poolAt(vWorld), 1.0));
    vec2 mid = vWorld.xz - vec2(0.0, -2.2);
    c *= exp(-0.0085 * dot(mid, mid));
    gl_FragColor = vec4(c, blurOf(vWorld));
  }
`;

/** What the plates and their feet keep from the table */
export const SHADE_VERTEX = (many: number) => /* glsl */ `
  ${POSE(many)}
  uniform float uGround;
  varying vec2 vAt;
  varying vec2 vShift;
  void main() {
    const vec3 KEY = vec3(-0.5601, 0.5401, -0.6281);
    vAt = position.xy * 1.75;
    float c = cos(uPose[gl_InstanceID].z), s = sin(uPose[gl_InstanceID].z);
    vec2 off = -KEY.xz / KEY.y * (-uGround);
    vShift = vec2(c * off.x - s * off.y, s * off.x + c * off.y);
    vec3 world = placed(gl_InstanceID, vec3(vAt.x, uGround + 0.0015, vAt.y));
    gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.0);
  }
`;
export const SHADE_FRAGMENT = /* glsl */ `
  varying vec2 vAt, vShift;
  float box(vec2 p, float r, float s) { vec2 q = smoothstep(vec2(r + s), vec2(r - s), abs(p)); return q.x * q.y; }
  void main() {
    float dark = box(vAt - vShift, 0.5, 0.085), under = box(vAt, 0.42, 0.40);
    float foot = exp(-pow(length(vAt) / 0.20, 4.0));
    float stem = exp(-pow(length(vAt - vShift * clamp(dot(vAt, vShift) / dot(vShift, vShift), 0.0, 1.0)) / 0.045, 2.0));
    float left = (1.0 - 0.80 * max(dark, 0.7 * stem)) * (1.0 - 0.42 * under) * (1.0 - 0.5 * foot);
    gl_FragColor = vec4(vec3(left), 1.0);
  }
`;

/** Grains of sand, or their shadows */
export const GRAIN_VERTEX = (many: number) => /* glsl */ `
  precision highp float;
  ${HASH}
  ${TILES}
  ${POSE(many)}
  ${LIGHT}
  uniform sampler2D uA, uPile;
  uniform float uPileCells, uLayerHigh, uSize, uRows, uShadow;
  flat varying vec4 vOwn;
  flat varying vec3 vMiddle, vShine;
  varying float vWide, vBlur;
  void main() {
    int wide = textureSize(uA, 0).x, plate = gl_VertexID / uEach;
    vec3 p = texelFetch(uA, ivec2(gl_VertexID % wide, gl_VertexID / wide), 0).xyz;
    vOwn = dice(uint(gl_VertexID), 3U);
    float size = uSize * (0.62 + 0.75 * vOwn.x * vOwn.x + 0.2 * vOwn.y);
    vec2 uv = inTile(plate, p.xy, uPileCells);
    float layers = textureLod(uPile, uv, 1.5).r;
    // Grains in a heap lie on one another, up to where the heap ends
    float heap = vOwn.z * min(layers, 14.0) * uLayerHigh * smoothstep(0.006, 0.0, p.z);
    vec3 local = vec3(p.x, p.z + heap + size * 0.8, -p.y);
    vec3 key = vec3(KEY.x, 0.0, KEY.z) / KEY.y;
    if (uShadow > 0.5) {
      vec3 world = placed(plate, vec3(local.x, 0.0006, local.z)) - key * (p.z + heap);
      vec3 back = world - placed(plate, vec3(0.0));
      gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.0);
      vMiddle = world;
      // A grain high up blurs its shadow away
      size *= 1.0 + p.z * 30.0;
      vShine = vec3(0.60 / (1.0 + p.z * 90.0));
    } else {
      vMiddle = placed(plate, local);
      gl_Position = projectionMatrix * viewMatrix * vec4(vMiddle, 1.0);
      float cy = cos(uPose[plate].z), sy = sin(uPose[plate].z);
      vec2 to = vec2(cy * key.x - sy * key.z, -(sy * key.x + cy * key.z));
      float before = textureLod(uPile, inTile(plate, p.xy + to * uLayerHigh * 1.6, uPileCells), 1.0).r;
      float behind = textureLod(uPile, inTile(plate, p.xy - to * uLayerHigh * 1.6, uPileCells), 1.0).r;
      float slope = (behind - before) * 0.5, pool = min(poolAt(vMiddle), 1.0);
      float deep = (1.0 - vOwn.z) * min(layers, 5.0);
      float high = smoothstep(0.0, 0.01, p.z);
      float lit = mix(clamp(0.86 + 0.30 * slope, 0.16, 1.5) * exp(-0.15 * deep), 1.25, high);
      vShine = vec3(lit * sunAt(vMiddle) * uDay, exp(-0.10 * deep) * pool, high);
    }
    float far = max(-(viewMatrix * vec4(vMiddle, 1.0)).z, 1e-4);
    vWide = 2.0 * size * uRows / far;
    vBlur = blurOf(vMiddle);
    gl_PointSize = clamp(vWide, 1.35, 400.0);
  }
`;
export const GRAIN_FRAGMENT = /* glsl */ `
  precision highp float;
  ${HASH}
  ${LIGHT}
  uniform float uShadow;
  uniform vec3 uRight, uUp, uBack;
  flat varying vec4 vOwn;
  flat varying vec3 vMiddle, vShine;
  varying float vWide, vBlur;
  void main() {
    vec2 q = gl_PointCoord * 2.0 - 1.0;
    q.y = -q.y;
    float r = dot(q, q);
    if (uShadow > 0.5) { if (r > 1.0) discard; gl_FragColor = vec4(vec3(1.0 - vShine.x * (1.0 - r * r)), 1.0); return; }
    // Quartz: mostly pale, some honey, a few rosy or dark
    vec3 stone = mix(vec3(0.94, 0.89, 0.79), vec3(0.90, 0.70, 0.42), smoothstep(0.35, 1.0, vOwn.w));
    stone = mix(stone, vec3(0.72, 0.42, 0.26), step(0.93, vOwn.y));
    stone = mix(stone, vec3(0.20, 0.15, 0.13), step(0.965, fract(vOwn.x * 7.0 + vOwn.w * 3.0)));
    vec3 n, v = normalize(uEye - vMiddle);
    float inside = 0.0, edge = 1.0;
    if (vWide > 7.0) {
      // Close by, each grain is a small stone with worn flat faces
      float near = -9.0, away = 9.0;
      n = vec3(0.0, 0.0, 1.0);
      uint name = uint(vOwn.x * 65535.0) + uint(vOwn.y * 65535.0) * 65536U;
      for (uint i = 0U; i < 11U; i++) {
        vec4 d = dice(name, i);
        float up = 1.0 - 2.0 * (float(i) + 0.5) / 11.0, round_ = 2.39996 * float(i) + 6.28 * d.w;
        vec3 m = normalize(vec3(sqrt(1.0 - up * up) * vec2(cos(round_), sin(round_)), up) + (d.xyz - 0.5) * 0.9);
        float deep = 0.52 + 0.36 * d.w, along = dot(m, vec3(q, 0.0)), t = m.z;
        float hit = (deep - along) / (abs(t) < 1e-4 ? 1e-4 : t);
        if (t > 0.0) { if (hit < away) { away = hit; n = m; } } else near = max(near, hit);
      }
      if (near > away || r > 1.0) discard;
      inside = clamp((away - near) * 0.5, 0.0, 1.0);
      vec3 ball = vec3(q, sqrt(max(1.0 - r, 0.0)));
      vec4 rough = dice(uint((q.x + 2.0) * 9.0 + 64.0 * vOwn.x), uint((q.y + 2.0) * 9.0));
      n = normalize(mix(n, ball, 0.14) + (rough.yzw - 0.5) * 0.10);
      edge = smoothstep(0.0, 0.25, away - near);
      stone *= 0.94 + 0.10 * rough.x;
    } else {
      if (r > 1.0 && vWide > 2.5) discard;
      n = normalize(vec3(q * 0.55 + (vOwn.xy - 0.5) * 0.9, 0.8));
    }
    n = normalize(uRight * n.x + uUp * n.y + uBack * n.z);
    float face = max(dot(n, KEY), 0.0), through = max(dot(-n, KEY), 0.0);
    vec3 c = stone * PALE * vShine.x * (0.60 + 1.35 * face);
    // Light that has gone through the stone comes out warmer
    c += stone * stone * PALE * vShine.x * (0.34 + 0.55 * through) * (1.0 - 0.5 * inside);
    c += stone * (vec3(0.115, 0.118, 0.110) * (0.6 + 0.4 * n.y) + vec3(0.050, 0.030, 0.011) * max(-n.y + 0.3, 0.0)) * vShine.y;
    c *= 0.55 + 0.45 * edge;
    if (vWide > 7.0) {
      // Clear quartz: dark where it lets the brass through, bright where the sun gathers on the far side, and glassy on top
      vec3 key = vec3(dot(KEY, uRight), dot(KEY, uUp), dot(KEY, uBack));
      float clear_ = smoothstep(0.25, 0.75, vOwn.y) * step(vOwn.y, 0.93);
      float pool = pow(max(dot(normalize(vec3(q, 0.35)), -normalize(vec3(key.xy, 0.0))), 0.0), 2.0) * smoothstep(0.15, 0.85, sqrt(r));
      vec3 glassy = stone * vec3(0.60, 0.42, 0.20) * (0.10 + 0.20 * vShine.x) + mix(vec3(1.0), stone, 0.6) * SUN * vShine.x * pool * 1.5 + c * 0.30;
      c = mix(c * 0.80 + stone * SUN * pool * 0.35 * vShine.x, glassy, 0.80 * clear_);
      c += around(reflect(-v, n), 0.03, 0.03) * (0.05 + 0.75 * pow(1.0 - max(dot(n, v), 0.0), 4.0));
    }
    // Now and then a flat face throws the window straight at us
    float glint = pow(max(dot(n, normalize(KEY + v)), 0.0), vWide > 7.0 ? 90.0 : 40.0);
    c += SUN * glint * vShine.x * (vWide > 7.0 ? 2.2 : 1.5);
    gl_FragColor = vec4(c, vBlur);
  }
`;

/** The vibration itself, drawn far too large: a sheet of thin glass, copper where the plate is up and blue where it is down */
export const SWELL_VERTEX = /* glsl */ `
  uniform sampler2D uField;
  uniform vec4 uHeroPose;
  uniform vec4 uMirror;  // the line of reflection, how far across, unused
  uniform vec2 uSwell;   // height of the sheet above the plate, height of its hills
  uniform float uCells, uBeat;
  varying vec3 vWorld;
  varying float vRise;
  varying vec2 vAt;
  void main() {
    vAt = position.xy;
    vRise = textureLod(uField, clamp(position.xy + 0.5, 0.0, 1.0) * (1.0 - 1.0 / uCells) + 0.5 / uCells, 0.0).r * uBeat;
    float c = cos(uHeroPose.z), s = sin(uHeroPose.z);
    vec2 p = vec2(c * position.x - s * position.y, s * position.x + c * position.y);
    // A reflection moves every point straight through the mirror to the other side
    vec2 along = uMirror.xy, across = vec2(-along.y, along.x);
    p = along * dot(p, along) + across * dot(p, across) * uMirror.z;
    vWorld = vec3(uHeroPose.x + p.x, uSwell.x + uSwell.y * vRise, uHeroPose.y - p.y);
    gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
  }
`;
export const SWELL_FRAGMENT = /* glsl */ `
  precision highp float;
  ${LIGHT}
  uniform sampler2D uField;
  uniform vec4 uHeroPose, uMirror;
  uniform vec2 uSwell;
  uniform float uSeen, uCells, uBeat;
  varying vec3 vWorld;
  varying float vRise;
  varying vec2 vAt;
  float rise(vec2 p) { return texture2D(uField, clamp(p + 0.5, 0.0, 1.0) * (1.0 - 1.0 / uCells) + 0.5 / uCells).r; }
  void main() {
    // How the sheet leans, taken from the vibration itself so that the glass is smooth
    float e = 2.0 / uCells, ca = cos(uHeroPose.z), sa = sin(uHeroPose.z);
    vec2 slope = vec2(rise(vAt + vec2(e, 0.0)) - rise(vAt - vec2(e, 0.0)), rise(vAt + vec2(0.0, e)) - rise(vAt - vec2(0.0, e))) * uBeat * uSwell.y / (2.0 * e);
    slope = vec2(ca * slope.x - sa * slope.y, sa * slope.x + ca * slope.y);
    vec2 along = uMirror.xy, across = vec2(-along.y, along.x);
    slope = along * dot(slope, along) + across * dot(slope, across) * uMirror.z;
    vec3 v = normalize(uEye - vWorld), n = normalize(vec3(-slope.x, 1.0, slope.y));
    if (dot(n, v) < 0.0) n = -n;
    float edge = pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 4.0);
    float up = smoothstep(-0.22, 0.22, vRise), much = smoothstep(0.05, 1.5, abs(vRise));
    vec3 tint = mix(vec3(0.045, 0.19, 0.56), vec3(0.92, 0.27, 0.07), up);
    vec3 c = tint * (0.42 + 0.55 * much) * (0.55 + 0.60 * max(dot(n, KEY), 0.0)) * uDay;
    // Soft lights that slide over the sheet as it swells
    vec3 shine = around(reflect(-v, n), 0.05, 0.08) * (0.16 + 0.60 * edge);
    shine += SUN * uDay * 0.30 * pow(max(dot(n, normalize(KEY + v)), 0.0), 60.0);
    float rim = 0.5 - max(abs(vAt.x), abs(vAt.y));
    float side = 1.0 - smoothstep(0.0, max(fwidth(rim) * 1.3, 0.0025), rim);
    c = mix(c, mix(tint, vec3(0.95, 0.90, 0.80), 0.55) * uDay, 0.6 * side);
    float cover = clamp(0.05 + 0.44 * much + 0.22 * edge + 0.34 * side, 0.0, 0.72);
    c += shine / max(cover, 0.12) * 0.55;
    gl_FragColor = vec4(c, cover * uSeen);
  }
`;

/** Dust in the sunlight */
export const DUST_VERTEX = /* glsl */ `
  ${HASH}
  ${LIGHT}
  uniform float uTime, uRows;
  varying float vSeen;
  void main() {
    vec4 d = dice(uint(gl_VertexID), 11U), e = dice(uint(gl_VertexID), 12U);
    vec3 p = vec3((d.x - 0.5) * 6.0, -0.3 + 1.7 * fract(d.y + uTime * 0.006 * (0.4 + e.x)), 1.4 - 5.0 * d.z);
    p += 0.07 * sin(uTime * (0.15 + 0.2 * e.xyz) + 6.28 * e.yzx);
    float far = distance(p, uEye), blur = abs(blurOf(p)) * uRows * 0.9;
    vSeen = sunAt(p) * uDay * (0.2 + 0.8 * d.w) * smoothstep(0.5, 1.2, far) / (1.0 + blur * blur * 0.10) * 0.55;
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
    gl_PointSize = clamp(0.004 * uRows / far * 1.6 + blur * 1.6, 1.5, 26.0);
  }
`;
export const DUST_FRAGMENT = /* glsl */ `
  varying float vSeen;
  void main() { vec2 q = gl_PointCoord * 2.0 - 1.0; float r = dot(q, q); if (r > 1.0) discard; gl_FragColor = vec4(vec3(1.0, 0.82, 0.58) * vSeen * (1.0 - r), 1.0); }
`;

/** The lens: what is not at the right distance is spread over a disc */
export const LENS_FRAGMENT = (taps: number) => /* glsl */ `
  precision highp float;
  uniform sampler2D uSeen;
  uniform vec2 uGrid;
  uniform float uNear; // largest blur of things in front
  void main() {
    vec2 at = gl_FragCoord.xy / uGrid;
    vec4 here = texture2D(uSeen, at);
    float own = abs(here.a) * uGrid.y, reach = max(own, uNear * uGrid.y);
    if (reach < 0.75) { gl_FragColor = vec4(here.rgb, 1.0); return; }
    vec3 sum = min(here.rgb, vec3(7.0));
    float all = 1.0, turn = 6.2832 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
    for (int i = 0; i < ${taps}; i++) {
      float r = sqrt((float(i) + 0.5) / float(${taps})) * reach, a = float(i) * 2.399963 + turn;
      vec4 s = texture2D(uSeen, at + r * vec2(cos(a), sin(a)) / uGrid);
      float spread = abs(s.a) * uGrid.y;
      // Something further off cannot spread over a sharper thing in front of it
      if (s.a > here.a) spread = min(spread, own);
      float w = smoothstep(r - 1.0, r + 1.0, spread + 0.5);
      sum += min(s.rgb, vec3(7.0)) * w;
      all += w;
    }
    gl_FragColor = vec4(sum / all, 1.0);
  }
`;
