/**
 * The graphics card has no cubes to draw into, so a cube of n³ cells is kept as a flat sheet of its
 * n slices, laid out in rows. Particles live on such a sheet too, each at the cell it started from.
 */
const SHEET = /* glsl */ `
  ivec2 spot(ivec3 c, ivec2 cube) { return ivec2(c.x + cube.x * (c.z % cube.y), c.y + cube.x * (c.z / cube.y)); }
  ivec3 cell(ivec2 p, ivec2 cube) { return ivec3(p.x % cube.x, p.y % cube.x, p.x / cube.x + cube.y * (p.y / cube.x)); }
  vec3 near(vec3 d) { return d - floor(d + 0.5); } // the shortest way round a box whose faces are joined
`;
const HEAD = /* glsl */ `
  precision highp float;
  precision highp int;
  precision highp sampler2D;
  uniform ivec2 uMesh; // cells along a side, and slices in a row of the sheet
  uniform ivec2 uSide; // the same for the particles
  const float TAU = 6.283185307179586;
  ${SHEET}
`;

/** Random numbers with a bell curve, one for each cell */
export const NOISE_FRAGMENT = /* glsl */ `${HEAD}
  uniform uint uSeed;
  uvec3 scramble(uvec3 v) { // pcg3d, M. Jarzynski and M. Olano 2020
    v = v * 1664525u + 1013904223u;
    v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
    v ^= v >> 16u;
    v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
    return v;
  }
  void main() {
    vec3 r = (vec3(scramble(uvec3(gl_FragCoord.xy, uSeed)) >> 8u) + 0.5) / 16777216.0;
    gl_FragColor = vec4(sqrt(-2.0 * log(r.x)) * cos(TAU * r.y), 0.0, 0.0, 0.0);
  }
`;
/** One round of a fast Fourier transform along one axis (Stockham's order), for two complex numbers at once */
export const WAVES_FRAGMENT = /* glsl */ `${HEAD}
  uniform sampler2D uFrom;
  uniform int uAxis, uDone; // uDone waves have been put together so far
  uniform float uWay;       // −1 to waves, 1 back again
  void main() {
    ivec3 c = cell(ivec2(gl_FragCoord.xy), uMesh);
    int i = c[uAxis];
    int from = (i / (2 * uDone)) * uDone + i % uDone;
    c[uAxis] = from;
    vec4 a = texelFetch(uFrom, spot(c, uMesh), 0);
    c[uAxis] = from + uMesh.x / 2;
    vec4 b = texelFetch(uFrom, spot(c, uMesh), 0);
    float turn = uWay * 0.5 * TAU * float(i % (2 * uDone)) / float(uDone);
    vec2 w = vec2(cos(turn), sin(turn));
    gl_FragColor = a + vec4(b.x * w.x - b.y * w.y, b.x * w.y + b.y * w.x, b.z * w.x - b.w * w.y, b.z * w.y + b.w * w.x);
  }
`;
const PULL = /* glsl */ `
  uniform sampler2D uFrom;
  ivec3 waveOf(ivec3 c) { return c - uMesh.x * ivec3(greaterThan(c, ivec3(uMesh.x / 2))); }
  // Three parts of i k d / k² and a plain field s, packed so that they come back as four real numbers
  vec4 pack(vec3 k, vec2 d, vec2 s) {
    vec3 c = k / (TAU * dot(k, k));
    if (abs(k.x) * 2.0 == float(uMesh.x)) c.x = 0.0;
    if (abs(k.y) * 2.0 == float(uMesh.x)) c.y = 0.0;
    if (abs(k.z) * 2.0 == float(uMesh.x)) c.z = 0.0;
    vec2 turned = vec2(-d.y, d.x);
    return vec4(c.x * turned - c.y * d, c.z * turned + vec2(-s.y, s.x));
  }
`;
/** The first ripples: gives every wave its measured size, and works out how far it shifts the matter */
export const RIPPLE_FRAGMENT = /* glsl */ `${HEAD}${PULL}
  uniform sampler2D uSizes;
  uniform float uMost;
  void main() {
    vec3 k = vec3(waveOf(cell(ivec2(gl_FragCoord.xy), uMesh)));
    float n = length(k);
    if (n == 0.0 || n * 2.0 > float(uSide.x)) { gl_FragColor = vec4(0.0); return; }
    float at = log(n) / log(uMost) * float(textureSize(uSizes, 0).x - 1);
    int i = int(at);
    float size = mix(texelFetch(uSizes, ivec2(i, 0), 0).r, texelFetch(uSizes, ivec2(i + 1, 0), 0).r, fract(at));
    vec2 d = texelFetch(uFrom, ivec2(gl_FragCoord.xy), 0).xy * size * pow(float(uMesh.x), -1.5);
    float x = 0.5 * TAU * n / float(uMesh.x);
    gl_FragColor = pack(k, d, d * exp(-x * x * 1.1)); // the density is smoothed as it is later on
  }
`;
/** Poisson's equation: the pull of all the matter on every place, sharpened a little to undo the blur of the mesh */
export const GRAVITY_FRAGMENT = /* glsl */ `${HEAD}${PULL}
  void main() {
    vec3 k = vec3(waveOf(cell(ivec2(gl_FragCoord.xy), uMesh)));
    if (k == vec3(0.0)) { gl_FragColor = vec4(0.0); return; }
    vec3 x = 0.5 * TAU * k / float(uMesh.x) + 1e-6;
    vec3 blur = sin(x) / x;
    float one = blur.x * blur.y * blur.z;
    float x2 = dot(x, x);
    vec2 d = texelFetch(uFrom, ivec2(gl_FragCoord.xy), 0).xy / pow(float(uMesh.x), 3.0);
    gl_FragColor = pack(k, d * exp(-x2 * 0.3) / pow(one, 4.0), d * exp(-x2 * 1.1));
  }
`;

/** Shares each particle's mass among the eight cells around it, one of them at a time */
export const SHARE_VERTEX = /* glsl */ `${HEAD}
  uniform sampler2D uPlaces, uMomenta;
  uniform float uDrift;
  uniform ivec3 uCorner;
  flat varying float vMass;
  void main() {
    ivec2 sheet = ivec2(uSide.x * uSide.y, 0);
    ivec2 at = ivec2(gl_VertexID % sheet.x, gl_VertexID / sheet.x);
    vec3 x = fract(texelFetch(uPlaces, at, 0).xyz + uDrift * texelFetch(uMomenta, at, 0).xyz) * float(uMesh.x) - 0.5;
    vec3 f = fract(x);
    vec3 part = mix(1.0 - f, f, vec3(uCorner));
    vMass = part.x * part.y * part.z * pow(float(uMesh.x) / float(uSide.x), 3.0);
    vec2 to = vec2(spot((ivec3(floor(x)) + uCorner + uMesh.x) % uMesh.x, uMesh));
    vec2 size = vec2(uMesh.x * uMesh.y, uMesh.x * uMesh.x / uMesh.y);
    gl_Position = vec4((to + 0.5) / size * 2.0 - 1.0, 0.0, 1.0);
    gl_PointSize = 1.0;
  }
`;
export const SHARE_FRAGMENT = /* glsl */ `
  flat varying float vMass;
  void main() { gl_FragColor = vec4(vMass, 0.0, 0.0, 0.0); }
`;
/** Puts the particles on their marks, a little shifted by the first ripples */
export const START_FRAGMENT = /* glsl */ `${HEAD}
  uniform sampler2D uShift;
  uniform float uAmount, uRipple;
  uniform bool uPlace;
  void main() {
    ivec3 c = cell(ivec2(gl_FragCoord.xy), uSide);
    vec4 s = texelFetch(uShift, spot(c * (uMesh.x / uSide.x), uMesh), 0);
    gl_FragColor = vec4(uAmount * s.xyz, max(0.02, 1.0 + uRipple * s.w));
    if (uPlace) gl_FragColor.xyz = fract(gl_FragColor.xyz + (vec3(c) + 0.5) / float(uSide.x));
  }
`;
/** The end of a step: every particle moves on, and in a second go gets its push. The fourth number is the density there. */
export const STEP_FRAGMENT = /* glsl */ `${HEAD}
  uniform sampler2D uPlaces, uMomenta, uPull;
  uniform float uDrift, uKick;
  uniform bool uPlace;
  void main() {
    ivec2 me = ivec2(gl_FragCoord.xy);
    vec4 p = texelFetch(uMomenta, me, 0);
    vec3 to = fract(texelFetch(uPlaces, me, 0).xyz + uDrift * p.xyz);
    if (uPlace) { gl_FragColor = vec4(to, p.w); return; }
    vec3 x = to * float(uMesh.x) - 0.5, f = fract(x);
    ivec3 base = ivec3(floor(x)) + uMesh.x;
    vec4 pull = vec4(0.0);
    for (int i = 0; i < 8; i++) {
      ivec3 corner = ivec3(i & 1, (i >> 1) & 1, i >> 2);
      vec3 part = mix(1.0 - f, f, vec3(corner));
      pull += part.x * part.y * part.z * texelFetch(uPull, spot((base + corner) % uMesh.x, uMesh), 0);
    }
    gl_FragColor = vec4(p.xyz + uKick * pull.xyz, max(0.02, 1.0 + pull.w));
  }
`;
/** Adds up the matter in blocks of cells, for finding the knots */
export const COARSE_FRAGMENT = /* glsl */ `${HEAD}
  uniform sampler2D uFrom;
  uniform ivec2 uBlocks;
  void main() {
    ivec3 c = cell(ivec2(gl_FragCoord.xy), uBlocks);
    int n = uMesh.x / uBlocks.x;
    float sum = 0.0;
    for (int z = 0; z < n; z++) for (int y = 0; y < n; y++) for (int x = 0; x < n; x++)
      sum += texelFetch(uFrom, spot(c * n + ivec3(x, y, z), uMesh), 0).r;
    gl_FragColor = vec4(sum, 0.0, 0.0, 1.0);
  }
`;

/** Where the particles are at this moment: how far from its mark each one is, and how crowded and how fast */
export const NOW_FRAGMENT = /* glsl */ `${HEAD}
  uniform sampler2D uPlaces, uMomenta;
  uniform float uDrift, uPart, uFlow;
  uniform float uBoost; // the first ripples are far too faint to see, so they are drawn stronger than they are
  void main() {
    ivec2 me = ivec2(gl_FragCoord.xy);
    vec4 x = texelFetch(uPlaces, me, 0), p = texelFetch(uMomenta, me, 0);
    vec3 mark = (vec3(cell(me, uSide)) + 0.5) / float(uSide.x);
    float crowd = clamp(uBoost * log2(mix(x.w, p.w, uPart)) + 6.0, 0.0, 20.0);
    gl_FragColor = vec4(uBoost * near(x.xyz + uDrift * uPart * p.xyz - mark), floor(crowd * 512.0) + 0.99 * clamp(length(p.xyz) * uFlow, 0.0, 1.0));
  }
`;

/**
 * What you see. Each speck belongs at a random place between four particles that started as
 * neighbours, and stays in the same proportions between them. So the smooth young universe shows no
 * grid, and threads stay fine. In crowded places, where neighbours have parted, it keeps to one particle.
 */
export const SPECK_VERTEX = /* glsl */ `${HEAD}
  uniform sampler2D uNow;
  uniform float uSpread;
  uniform float uPeriod; // a small box is repeated: how many stand side by side
  uniform float uScale;  // everything you see is measured in this many boxes
  uniform vec3 uEye;     // where you are, in boxes
  uniform mat3 uLook;    // right, up and ahead
  uniform float uAhead;  // the part of the box that is drawn is a ball with its middle this far ahead
  uniform vec2 uView;    // tangents of half the angles of view
  uniform float uRows, uLight, uTime, uYoung;
  varying vec3 vWhat;
  uint mixUp(uint x) { x ^= x >> 16u; x *= 0x7feb352du; x ^= x >> 15u; x *= 0x846ca68bu; return x ^ (x >> 16u); }
  float rnd(uint x) { return float(mixUp(x) >> 8u) / 16777216.0; }
  vec3 fromEye(vec3 at, vec3 middle) { return near((at - uEye - uScale * middle) / uPeriod) * uPeriod / uScale; }
  vec4 shift(ivec3 c) { return texelFetch(uNow, spot(c & (uSide.x - 1), uSide), 0); }
  void main() {
    vWhat = vec3(0.0);
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    gl_PointSize = 1.0;
    // Any part of the list is spread evenly over the box
    uint id = uint(gl_VertexID), all = uint(uSide.x * uSide.x * uSide.x);
    uint me = (id * 1640531527u) % all;
    ivec3 c = ivec3(int(me) % uSide.x, (int(me) / uSide.x) % uSide.x, int(me) / (uSide.x * uSide.x));
    vec3 r = vec3(rnd(id * 3u + 11u), rnd(id * 3u + 12u), rnd(id * 3u + 13u));
    vec3 e1 = r.x >= r.y && r.x >= r.z ? vec3(1, 0, 0) : r.y >= r.z ? vec3(0, 1, 0) : vec3(0, 0, 1);
    vec3 e3 = r.z <= r.x && r.z < r.y ? vec3(0, 0, 1) : r.y <= r.x ? vec3(0, 1, 0) : vec3(1, 0, 0);
    if (r.x == r.y || r.y == r.z || r.x == r.z) { e1 = vec3(1, 0, 0); e3 = vec3(0, 0, 1); }
    float hi = dot(r, e1), lo = dot(r, e3), mid = r.x + r.y + r.z - hi - lo;
    vec4 own = shift(c);
    float crowd = exp2(floor(own.w) / 512.0 - 6.0), fast = fract(own.w);
    vec3 mark = (vec3(c) + 0.5) / float(uSide.x), middle = uAhead * uLook[2];
    // A speck stands for its place in one of the repeated boxes
    mark += floor(vec3(rnd(id + 51u), rnd(id + 52u), rnd(id + 53u)) * uPeriod);
    // Most specks are out of sight: leave those before looking up the neighbours
    vec3 fromMiddle = fromEye(mark + uSpread * own.xyz, middle), v = (fromMiddle + middle) * uLook;
    if (v.z < -0.02 || length(fromMiddle) > 0.53 || any(greaterThan(abs(v.xy), uView * max(v.z, 0.0) * 1.1 + 0.03))) return;
    vec3 s = own.xyz * (1.0 - hi) + shift(c + ivec3(e1)).xyz * (hi - mid)
      + shift(c + 1 - ivec3(e3)).xyz * (mid - lo) + shift(c + 1).xyz * lo;
    vec3 place = mark + mix(uSpread * s + r / float(uSide.x), uSpread * own.xyz, smoothstep(18.0, 60.0, crowd) * uSpread);
    crowd = pow(crowd, uSpread * uSpread * uSpread);

    fromMiddle = fromEye(place, middle);
    v = (fromMiddle + middle) * uLook;
    float edge = 1.0 - smoothstep(0.36, 0.5, length(fromMiddle));
    if (v.z < 0.03 || edge <= 0.0) return;
    vec2 at = v.xy / (v.z * uView);
    if (max(abs(at.x), abs(at.y)) > 1.15) return;
    gl_Position = vec4(at + vec2(0.0, -0.10), 0.0, 1.0);

    float level = clamp((log2(crowd) + 2.0) / 10.5, 0.0, 1.0);
    float px = 0.5 * uRows / (uView.y * v.z); // pixels in a box side, at this distance
    float width;
    float light = uLight * edge * smoothstep(0.05, 0.30, v.z) * exp(-1.1 * v.z);
#ifdef STARS
    // One in a few crowded specks sparkles, and fewer where they would run together. In the young universe a few drift by.
    bool dust = rnd(id + 31u) < 0.05 * uYoung;
    float pick = rnd(id + 77u);
    if (!dust && (crowd < 14.0 * (0.4 + pick) || pick * crowd > 22.0)) { gl_Position.x = 9.0; return; }
    float big = pow(rnd(id + 5u), 6.0);
    width = clamp(px * (0.0007 + 0.0012 * big), 1.2, 7.0) * 2.2;
    light *= (dust ? 0.6 * uYoung : smoothstep(0.12, 0.4, v.z)) * (0.25 + 1.6 * big) * (0.8 + 0.2 * sin(uTime * (0.8 + 2.0 * rnd(id + 9u)) + 40.0 * rnd(id + 3u)));
    vWhat = vec3(light * min(1.0, pow(px * 0.0022 / 1.4, 1.2)), rnd(id + 21u) * (dust ? 0.0 : 1.0), level);
#else
    light *= pow(clamp(crowd, 0.05, 6.0), 1.1 * uYoung); // deeper shadows between the first ripples
    // Lonely specks are faint, crowded ones small and sharp. The crowded ones shine more, or the voids would be a haze.
    float want = px * 0.16 / (uScale * float(uSide.x)) * pow(max(crowd, 0.12), -0.3333);
    width = mix(clamp(want, 2.5, 3.2), 1.6, smoothstep(15.0, 90.0, crowd));
    if (uScale > 1.0) width *= 1.4; // fewer specks on a small screen, so each has to cover more
    float mass = 0.04 + pow(crowd, 1.2) / (4.0 + 0.03 * pow(crowd, 2.1));
    light *= mass * pow(px, 1.4) / (width * width) * 1.25e-4;
    // Where they crowd, a few grains outshine the rest, so that a knot never becomes a smooth blob
    float grain = rnd(id + 41u);
    light *= mix(1.0, 0.25 + 5.0 * grain * grain * grain * grain * grain * grain, smoothstep(12.0, 60.0, crowd));
    vWhat = vec3(light, light * level, light * fast);
#endif
    gl_PointSize = width;
  }
`;
export const SPECK_FRAGMENT = /* glsl */ `
  varying vec3 vWhat;
  void main() {
    vec2 d = gl_PointCoord * 2.0 - 1.0;
    gl_FragColor = vec4(vWhat * max(0.0, exp(-2.5 * dot(d, d)) - 0.08), 0.0);
  }
`;
/** Crowded places also hold bright little lights */
export const STAR_FRAGMENT = /* glsl */ `
  varying vec3 vWhat;
  void main() {
    float d = dot(gl_PointCoord * 2.0 - 1.0, gl_PointCoord * 2.0 - 1.0);
    vec3 tint = mix(mix(vec3(0.30, 0.26, 1.0), vec3(1.0, 0.62, 0.30), smoothstep(0.45, 0.7, vWhat.z)), vec3(1.0, 0.80, 0.55), 0.4 * vWhat.y);
    gl_FragColor = vec4(tint * vWhat.x * (0.9 * exp(-9.0 * d) + 0.12 * max(0.0, exp(-2.5 * d) - 0.08)), 1.0);
  }
`;
/** Turns how much matter lies behind each pixel, how crowded and how fast it is, into light */
export const LIGHT_FRAGMENT = /* glsl */ `
  varying vec2 vUv;
  uniform sampler2D uMatter;
  uniform float uShow;
  vec3 ramp(float m, float fast) {
    vec3 empty = vec3(0.030, 0.022, 0.16), thread = mix(vec3(0.03, 0.17, 1.0), vec3(0.17, 0.12, 1.0), fast);
    vec3 rich = mix(vec3(0.30, 0.20, 1.0), vec3(0.80, 0.16, 0.80), fast), gold = vec3(1.0, 0.42, 0.10), white = vec3(1.0, 0.76, 0.36);
    vec3 c = mix(empty, thread, smoothstep(0.10, 0.42, m));
    c = mix(c, rich, smoothstep(0.44, 0.66, m));
    c = mix(c, gold, smoothstep(0.64, 0.80, m));
    return mix(c, white, smoothstep(0.82, 1.02, m));
  }
  void main() {
    vec4 q = texture2D(uMatter, vUv);
    float much = max(q.r, 1e-6);
    float m = clamp(q.g / much, 0.0, 1.0), fast = clamp(q.b / much, 0.0, 1.0);
    // The colour says how crowded it is, there and along the line of sight, so a knot has a golden heart and a violet rim
    float deep = log(1.0 + 12.0 * much) / log(420.0);
    deep = deep / pow(1.0 + pow(deep, 4.0), 0.25); // never quite full
    vec3 c = ramp(0.50 * m + 0.62 * deep + 0.12 * smoothstep(0.6, 0.9, m) * smoothstep(0.5, 0.9, deep), smoothstep(0.2, 0.8, fast)) * pow(deep, 1.35) * (1.45 + 0.9 * smoothstep(0.55, 0.85, m));
    gl_FragColor = vec4(c * uShow, 1.0);
  }
`;
