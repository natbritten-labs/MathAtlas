import { RING, TWO, type World } from '@/lib/algebraic-topology/winds';

const f = (x: number) => x.toFixed(5);
/** How many whirls and strokes the picture can carry */
export const WHIRLS = 32;
export const STROKES = 24;
/** The height of the highest cloud, and where the air ends, for a world of radius 1. Far more than on any real world. */
const CLOUD = 0.012;
export const AIR = 0.055;

/**
 * The ground of a world is laid out on two flat sheets, one for its upper and one for its lower half. Each sheet goes a
 * little past the rim, so neighbours can be read across it.
 */
const SHEET: Record<World, { bulge: number; half: number }> = { ball: { bulge: 1, half: 2.28 }, ring: { bulge: 0.3, half: 1.82 }, two: { bulge: 0.24, half: 1.94 } };

const shape = (world: World) => /* glsl */ `
  const float BULGE = ${f(SHEET[world].bulge)};
  const float HALF = ${f(SHEET[world].half)};
  ${world === 'ball' ? /* glsl */ `
  float over(vec3 p) { return length(p) - 1.0; }
  vec3 up(vec3 p) { return normalize(p); }` : world === 'ring' ? /* glsl */ `
  float over(vec3 p) { return length(vec2(length(p.xy) - ${f(RING.wide)}, p.z)) - ${f(RING.tube)}; }
  vec3 up(vec3 p) { float k = 1.0 - ${f(RING.wide)} / max(length(p.xy), 1e-4); return normalize(vec3(p.xy * k, p.z)); }` : /* glsl */ `
  float one(vec3 p) { return length(vec2(length(p.xy) - ${f(TWO.wide)}, p.z)) - ${f(TWO.tube)}; }
  vec3 away(vec3 p) { float k = 1.0 - ${f(TWO.wide)} / max(length(p.xy), 1e-4); return normalize(vec3(p.xy * k, p.z)); }
  const vec3 SIDE = vec3(${f(TWO.apart)}, 0.0, 0.0);
  float over(vec3 p) {
    float a = one(p - SIDE), b = one(p + SIDE), h = clamp(0.5 + 0.5 * (b - a) / ${f(TWO.soft)}, 0.0, 1.0);
    return mix(b, a, h) - ${f(TWO.soft)} * h * (1.0 - h);
  }
  vec3 up(vec3 p) {
    float a = one(p - SIDE), b = one(p + SIDE), h = clamp(0.5 + 0.5 * (b - a) / ${f(TWO.soft)}, 0.0, 1.0);
    return normalize(mix(away(p + SIDE), away(p - SIDE), h));
  }`}
  vec3 ground(vec3 p) { ${world === 'ball' ? 'return normalize(p);' : 'p -= up(p) * over(p); return p - up(p) * over(p);'} }
  vec2 flatten(vec3 p, vec3 n, float s) { return p.xy + BULGE * n.xy * (1.0 - s * n.z); }
  vec2 sheet(vec3 p, vec3 n) {
    float s = n.z < 0.0 ? -1.0 : 1.0;
    vec2 c = flatten(p, n, s) / HALF * 0.5 + 0.5;
    return vec2((c.x + (s > 0.0 ? 0.0 : 1.0)) * 0.5, c.y);
  }
`;

const FILL = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

/** Lays the triangles of a world out on its sheets, and then finds the exact place for every point of the sheet */
const placesVertex = (world: World) => /* glsl */ `
  ${shape(world)}
  attribute float aSide;
  varying vec3 vAt;
  varying float vSide;
  void main() {
    vAt = position;
    vSide = aSide;
    vec2 c = flatten(position, up(position), aSide) / HALF * 0.5 + 0.5;
    gl_Position = vec4((c.x + (aSide > 0.0 ? 0.0 : 1.0)) - 1.0, c.y * 2.0 - 1.0, 0.0, 1.0);
  }
`;
const placesFragment = (world: World) => /* glsl */ `
  ${shape(world)}
  uniform vec2 uSize;
  varying vec3 vAt;
  varying float vSide;
  void main() {
    vec2 uv = gl_FragCoord.xy / uSize;
    vec2 goal = (vec2(fract(uv.x * 2.0), uv.y) * 2.0 - 1.0) * HALF;
    vec3 p = ground(vAt);
    for (int i = 0; i < 4; i++) {
      vec3 n = up(p);
      vec3 e = normalize(cross(abs(n.y) < 0.9 ? vec3(0, 1, 0) : vec3(1, 0, 0), n)), g = cross(n, e);
      vec2 c = flatten(p, n, vSide);
      vec3 a = ground(p + e * 2e-3), b = ground(p + g * 2e-3);
      vec2 x = (flatten(a, up(a), vSide) - c) / 2e-3, y = (flatten(b, up(b), vSide) - c) / 2e-3;
      float det = x.x * y.y - x.y * y.x;
      vec2 d = goal - c;
      vec2 k = vec2(d.x * y.y - d.y * y.x, x.x * d.y - x.y * d.x) / det;
      p = ground(p + (e * k.x + g * k.y) * min(1.0, 0.06 / max(length(k), 1e-6)));
    }
    gl_FragColor = vec4(p, 1.0);
  }
`;

/** The same wind as in lib/algebraic-topology/winds.ts. In w, how stormy a place is. */
const windFragment = (world: World) => /* glsl */ `
  ${shape(world)}
  uniform sampler2D uPlaces;
  uniform vec4 uStream; // spin, bands, lean, single
  uniform vec4 uWhirl[${WHIRLS}];      // place and width
  uniform vec2 uTurn[${WHIRLS}];       // turn and spread
  uniform vec4 uStroke[${STROKES}];
  uniform vec4 uAlong[${STROKES}];     // wind left behind, and how much of it
  uniform int uWhirls;
  uniform int uStrokes;
  varying vec2 vUv;
  void main() {
    vec4 place = texture2D(uPlaces, vUv);
    vec3 p = ground(place.xyz), n = up(p), v = vec3(0.0);
    float storm = 0.0;
    ${world === 'ball' ? /* glsl */ `
    float lane = p.z * sqrt(1.0 - uStream.z * uStream.z) / (1.0 + uStream.z * p.x);
    v = vec3(-p.y, p.x + uStream.z, 0.0) * uStream.x * (1.0 + uStream.y * sin(6.0 * lane + 0.6));
    v += uStream.w * vec3(1.0 - p.z - p.x * p.x, -p.x * p.y, p.x * (1.0 - p.z));` : world === 'ring' ? /* glsl */ `
    v = vec3(-p.y, p.x, 0.0) * uStream.x * (1.0 + uStream.y * p.z / ${f(RING.tube)});` : /* glsl */ `
    for (float s = -1.0; s < 2.0; s += 2.0) {
      float d = p.x - s * ${f(TWO.apart)};
      v += vec3(-p.y, d, 0.0) * uStream.x * ${f(TWO.wide)} / (d * d + p.y * p.y + 0.02);
    }`}
    for (int i = 0; i < ${WHIRLS}; i++) {
      if (i >= uWhirls) break;
      vec3 d = p - uWhirl[i].xyz;
      float w = uWhirl[i].w, far = dot(d, d) / (w * w);
      if (far > 14.0) continue;
      vec3 g = d * (-2.0 / (w * w) * exp(-far));
      v += uTurn[i].y * g + uTurn[i].x * cross(n, g);
      storm += abs(uTurn[i].x) / w * exp(-far * 1.2);
    }
    for (int i = 0; i < ${STROKES}; i++) {
      if (i >= uStrokes) break;
      vec3 d = p - uStroke[i].xyz;
      float far = dot(d, d) / (uStroke[i].w * uStroke[i].w);
      if (far > 14.0) continue;
      v = mix(v, uAlong[i].xyz, uAlong[i].w * exp(-far));
    }
    gl_FragColor = vec4(v - n * dot(v, n), storm);
  }
`;

/**
 * Where the air over each place was some time ago: read the last map at the place the air has just come from. Bicubic
 * reading keeps the map sharp through hundreds of steps.
 */
const carryFragment = (world: World) => /* glsl */ `
  ${shape(world)}
  uniform sampler2D uPlaces;
  uniform sampler2D uWind;
  uniform sampler2D uFrom;
  uniform float uStep;
  uniform float uFresh;
  varying vec2 vUv;
  vec3 wind(vec3 p) { return texture2D(uWind, sheet(p, up(p))).xyz; }
  vec4 weights(float t) { return vec4(t * (-0.5 + t - 0.5 * t * t), 1.0 + t * t * (-2.5 + 1.5 * t), t * (0.5 + 2.0 * t - 1.5 * t * t), t * t * (-0.5 + 0.5 * t)); }
  void main() {
    vec4 place = texture2D(uPlaces, vUv);
    if (place.w < 0.5) { gl_FragColor = vec4(0.0); return; }
    vec3 p = place.xyz;
    float storm = texture2D(uWind, sheet(p, up(p))).w;
    if (uFresh > 0.5) { gl_FragColor = vec4(p, storm); return; }
    vec3 q = ground(p - wind(ground(p - wind(p) * uStep * 0.5)) * uStep);
    vec2 at = sheet(q, up(q)) * vec2(textureSize(uFrom, 0)) - 0.5;
    ivec2 cell = ivec2(floor(at));
    vec4 a = weights(fract(at.x)), b = weights(fract(at.y));
    vec3 sum = vec3(0.0);
    for (int j = 0; j < 4; j++) for (int i = 0; i < 4; i++) sum += a[i] * b[j] * texelFetch(uFrom, cell + ivec2(i - 1, j - 1), 0).xyz;
    // In w, the strongest whirl this place has known since the map was new
    gl_FragColor = vec4(ground(sum), max(storm, texelFetch(uFrom, ivec2(gl_FragCoord.xy), 0).w));
  }
`;

/** A cube of noise that repeats: soft noise large and small, and puffs large and small */
const CUBE_FRAGMENT = /* glsl */ `
  uniform float uLayer;
  varying vec2 vUv;
  vec3 hash(vec3 p) {
    p = fract(p * vec3(0.1031, 0.1030, 0.0973) + 0.137);
    p += dot(p, p.yxz + 33.33);
    return fract((p.xxy + p.yxx) * p.zyx);
  }
  float soft(vec3 p, float n) {
    vec3 i = floor(p), t = fract(p), u = t * t * t * (t * (t * 6.0 - 15.0) + 10.0);
    float s = 0.0;
    for (int k = 0; k < 8; k++) {
      vec3 c = vec3(k & 1, (k >> 1) & 1, k >> 2);
      vec3 g = normalize(hash(mod(i + c, n) + n * 3.7) * 2.0 - 1.0 + 1e-4);
      vec3 w = mix(1.0 - u, u, c);
      s += w.x * w.y * w.z * dot(g, t - c);
    }
    return s * 1.55;
  }
  float puffs(vec3 p, float n) {
    vec3 i = floor(p), t = fract(p);
    float d = 1.0;
    for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) {
      vec3 c = vec3(x, y, z);
      vec3 r = c + hash(mod(i + c, n) + n * 1.3) - t;
      d = min(d, dot(r, r));
    }
    return 1.0 - sqrt(d);
  }
  void main() {
    vec3 p = vec3(vUv, uLayer);
    float a = soft(p * 4.0, 4.0) + 0.5 * soft(p * 8.0, 8.0) + 0.25 * soft(p * 16.0, 16.0) + 0.13 * soft(p * 32.0, 32.0);
    float b = soft(p * 7.0, 7.0) + 0.55 * soft(p * 14.0, 14.0) + 0.3 * soft(p * 28.0, 28.0);
    float c = 0.6 * puffs(p * 5.0, 5.0) + 0.27 * puffs(p * 11.0, 11.0) + 0.13 * puffs(p * 23.0, 23.0);
    float d = 0.6 * puffs(p * 14.0, 14.0) + 0.4 * puffs(p * 29.0, 29.0);
    gl_FragColor = vec4(a, b, c, d);
  }
`;

/** The land: how high it lies, how dry it is, and its small grain */
const landFragment = (world: World) => /* glsl */ `
  precision highp sampler3D;
  ${shape(world)}
  uniform sampler2D uPlaces;
  uniform sampler3D uCube;
  varying vec2 vUv;
  void main() {
    vec3 p = ground(texture2D(uPlaces, vUv).xyz) + vec3(${world === 'ball' ? '1.37, 0.61, 0.16' : world === 'ring' ? '4.9, 2.3, 1.7' : '8.1, 3.3, 5.7'});
    vec3 bent = p + 0.13 * vec3(textureLod(uCube, p * 0.5, 0.0).g, textureLod(uCube, p * 0.5 + 0.31, 0.0).g, textureLod(uCube, p * 0.5 + 0.67, 0.0).g);
    float big = textureLod(uCube, bent * 0.235, 0.0).r;
    float mid = textureLod(uCube, bent * 0.61 + 0.2, 0.0).r;
    float ridge = 1.0 - abs(textureLod(uCube, bent * 0.83 + 0.5, 0.0).g) * 2.2;
    float small = textureLod(uCube, p * 2.3, 0.0).r, tiny = textureLod(uCube, p * 6.1, 0.0).g;
    float land = big * 1.15 + mid * 0.42 + small * 0.13 + tiny * 0.045 - ${world === 'ball' ? '0.10' : '0.04'};
    float high = land + max(land, 0.0) * (ridge * 1.2 + small * 0.8 + tiny * 0.5);
    float dry = textureLod(uCube, p * 0.33 + 0.44, 0.0).r * 1.5 + mid * 0.5 + small * 0.2;
    gl_FragColor = vec4(high, dry, tiny, ridge);
  }
`;

/** Reads a sheet more smoothly than a graphics card does by itself, so that no steps show along slanting edges */
const EVEN = /* glsl */ `
  vec4 even(sampler2D map, vec2 at) {
    vec2 size = vec2(textureSize(map, 0)), q = at * size - 0.5, c = floor(q), t = q - c;
    vec2 w0 = (1.0 - t) * (1.0 - t) * (1.0 - t) / 6.0, w1 = (4.0 - 6.0 * t * t + 3.0 * t * t * t) / 6.0, w3 = t * t * t / 6.0, w2 = 1.0 - w0 - w1 - w3;
    vec2 a = (c - 0.5 + w1 / (w0 + w1)) / size, b = (c + 1.5 + w3 / (w2 + w3)) / size, g = w2 + w3;
    return mix(mix(textureLod(map, a, 0.0), textureLod(map, vec2(b.x, a.y), 0.0), g.x), mix(textureLod(map, vec2(a.x, b.y), 0.0), textureLod(map, b, 0.0), g.x), g.y);
  }
`;

/** Reads the cube of noise no finer than a given width on the ground, however much the wind has drawn the air out */
const NOISE = /* glsl */ `
  uniform sampler3D uCube;
  vec4 noise(vec3 q, float often, float wide) { return textureLod(uCube, q * often, log2(max(1.0, wide * often * 128.0))); }
  /** How much closer together things lie here than they did where they came from */
  float drawn(vec3 q, vec3 p) { return length(vec2(length(dFdx(q)), length(dFdy(q)))) / max(length(vec2(length(dFdx(p)), length(dFdy(p)))) * 0.75, 1e-5); }
`;

/**
 * The large shapes of the clouds: noise read where the air came from, so that it curls as the wind has carried it, and
 * smoothed a little along the wind, so that bands run with it even where the wind is steady.
 */
const broadFragment = (world: World) => /* glsl */ `
  precision highp sampler3D;
  ${shape(world)}
  ${NOISE}
  uniform sampler2D uPlaces;
  uniform sampler2D uWind;
  uniform sampler2D uMap0;
  uniform sampler2D uMap1;
  uniform sampler2D uMap2;
  uniform vec3 uWeight;
  uniform vec3 uShift[3];
  uniform vec3 uLate; // seconds since each map was last carried on
  varying vec2 vUv;
  vec4 sum;
  vec3 share;
  float wide[3];
  vec3 from(sampler2D map, vec3 p, vec3 v, float late, vec3 shift) {
    vec3 back = ground(p - v * late);
    vec3 q = texture2D(map, sheet(back, up(back))).xyz;
    ${world === 'ring' ? '// Drawn together along the ring, so that the shapes come out long in the way the wind goes\n    q = 1.6 * vec3(q.xy * (1.0 - 0.62 / max(length(q.xy), 0.1)), q.z);' : ''}
    return q + shift;
  }
  vec4 look(vec3 q, float w) {
    return vec4(noise(q, 0.31, w).r, noise(q + 0.4, 0.80, w).r, noise(q + 1.3, 0.62, w * 0.6).g, noise(q + 2.6, 0.52, w).r);
  }
  void gather(vec3 p, float w) {
    vec3 v = texture2D(uWind, sheet(p, up(p))).xyz;
    if (share.x > 0.003) sum += w * share.x * look(from(uMap0, p, v, uLate.x, uShift[0]), wide[0]);
    if (share.y > 0.003) sum += w * share.y * look(from(uMap1, p, v, uLate.y, uShift[1]), wide[1]);
    if (share.z > 0.003) sum += w * share.z * look(from(uMap2, p, v, uLate.z, uShift[2]), wide[2]);
  }
  /** A whirl that has died down leaves its curl in the older maps. There they count less, and the curl melts away. */
  float alive(sampler2D map, vec2 at, float storm) {
    float most = texture2D(map, at).w;
    return 1.0 - 0.96 * smoothstep(0.5, 0.85, 1.0 - storm / max(most, 1e-4)) * smoothstep(0.015, 0.04, most);
  }
  vec3 along(vec3 p) { vec3 v = texture2D(uWind, sheet(p, up(p))).xyz; return v / (length(v) + 0.008); }
  void main() {
    vec4 place = texture2D(uPlaces, vUv);
    vec3 p = place.w < 0.5 ? vec3(0.7, 0.0, 0.0) : ground(place.xyz);
    vec2 at = sheet(p, up(p));
    vec4 wind = texture2D(uWind, at);
    wide[0] = 0.028 * drawn(from(uMap0, p, wind.xyz, uLate.x, vec3(0.0)), p);
    wide[1] = 0.028 * drawn(from(uMap1, p, wind.xyz, uLate.y, vec3(0.0)), p);
    wide[2] = 0.028 * drawn(from(uMap2, p, wind.xyz, uLate.z, vec3(0.0)), p);
    share = uWeight * vec3(alive(uMap0, at, wind.w), alive(uMap1, at, wind.w), alive(uMap2, at, wind.w));
    share /= max(length(share), 0.3);
    sum = vec4(0.0);
    gather(p, 0.3);
    vec3 ahead = p, behind = p;
    for (int i = 0; i < 3; i++) {
      float w = 0.24 - 0.065 * float(i);
      ahead = ground(ahead + along(ahead) * REACHING);
      behind = ground(behind - along(behind) * REACHING);
      gather(ahead, w);
      gather(behind, w);
    }
    gl_FragColor = sum;
  }
`.replaceAll('REACHING', world === 'ball' ? '0.035' : '0.09');

/**
 * The clouds themselves: the large shapes, with edges broken into cells and curls. The cells are carried for a few seconds
 * only, and two sets of them melt into each other, so they never stretch into threads.
 */
const cloudFragment = (world: World) => /* glsl */ `
  precision highp sampler3D;
  ${shape(world)}
  ${NOISE}
  uniform sampler2D uPlaces;
  uniform sampler2D uWind;
  uniform sampler2D uBroad;
  uniform float uClock;
  uniform float uCover;
  varying vec2 vUv;
  ${EVEN}
  const float LASTS = 7.0;
  void main() {
    vec4 place = texture2D(uPlaces, vUv);
    vec3 p = place.w < 0.5 ? vec3(0.7, 0.0, 0.0) : ground(place.xyz);
    vec4 wind = texture2D(uWind, sheet(p, up(p)));
    vec3 bend = vec3(0.0);
    vec4 cells = vec4(0.0);
    for (int j = 0; j < 2; j++) {
      float round_ = uClock / LASTS + 0.5 * float(j), age = fract(round_) * LASTS;
      float w = pow(sin(3.14159 * fract(round_)), 2.0);
      vec3 q = p;
      for (int i = 0; i < 3; i++) {
        vec3 half_ = ground(q - texture2D(uWind, sheet(q, up(q))).xyz * age / 6.0);
        q = ground(q - texture2D(uWind, sheet(half_, up(half_))).xyz * age / 3.0);
      }
      float wide = 0.0032 * drawn(q, p);
      q += fract(floor(round_) * vec3(0.37, 0.71, 0.53) + 0.31 * float(j)) * 7.0;
      vec3 r = q + 0.035 * vec3(noise(q, 1.3, wide).g, noise(q + 0.4, 1.3, wide).g, noise(q + 0.7, 1.3, wide).g);
      bend += w * vec3(noise(r, 1.1, wide).g, noise(r + 0.3, 1.1, wide).g, noise(r + 0.6, 1.1, wide).g);
      cells += w * vec4(noise(r, 1.5, wide).r, noise(r + 0.2, 2.3, wide).b - 0.47, noise(r + 0.5, 3.4, wide).a - 0.47, noise(r + 0.8, 5.4, wide).a - 0.47);
    }
    // Mixed noise is flatter than each part, so give it its contrast back
    float part = pow(sin(3.14159 * fract(uClock / LASTS)), 2.0), k = 1.0 / length(vec2(part, 1.0 - part));
    bend *= k; cells *= k;
    vec3 bent = ground(p + bend * 0.085);
    vec4 broad = even(uBroad, sheet(bent, up(bent)));
    // Whirls gather cloud, in bands
    float storm = min(wind.w * 14.0, 1.0);
    float mass = broad.x * 1.25 + broad.y * (1.35 + 1.7 * storm) + 0.10 * storm + uCover;
    // Lanes of thinner cloud run through the thick banks
    mass -= 0.95 * max(broad.z + 0.02, 0.0) * smoothstep(0.0, 0.5, mass);
    float rough = cells.x * 0.38 + cells.y * 0.72 + cells.z * 0.62 + cells.w * 0.42;
    // Deep banks with broken edges
    float bank = smoothstep(0.0, 1.05, mass + rough * (1.15 - 0.35 * smoothstep(0.3, 1.0, mass)));
    // Fields of small puffs over some of the seas
    float field = smoothstep(0.0, 0.42, broad.w + 0.25 * cells.x) * (1.0 - bank);
    float puffs = smoothstep(0.05, 0.48, cells.y * 0.8 + cells.z * 0.9 + cells.w * 0.4) * field * 0.72;
    float body = bank + puffs;
    float high = body * clamp(0.32 + 0.34 * rough + 0.62 * smoothstep(0.1, 1.5, mass + 1.5 * broad.y), 0.1, 1.0);
    high *= 0.66 + 0.34 * smoothstep(0.22, -0.28, broad.z + 0.5 * cells.x);
    float veil = max(0.0, broad.z * 1.5 + 0.30 * smoothstep(-0.5, 0.3, mass) - 0.06);
    veil = 1.0 - exp(-1.15 * veil * clamp(0.75 + 1.5 * (cells.x + cells.w * 0.5) + broad.y, 0.1, 1.8));
    gl_FragColor = vec4(high, body, veil, rough);
  }
`;

const SKY = /* glsl */ `
  const float THIN = 0.0095; // the height at which the air has lost most of its weight
  const vec3 BLUE = vec3(5.2, 12.6, 28.0);
  /** How much air the light of the sun has crossed, by the height of the sun above the horizon */
  float path(float mu) { float m = max(mu, -0.12); return 1.0 / (max(m, 0.0) + 0.13 * exp(-7.5 * (m + 0.02)) + 0.004); }
  vec3 sunlight(float mu, float high) { return exp(-(BLUE + 1.5) * 0.62 * THIN * exp(-high / THIN) * path(mu)); }
`;

const worldVertex = /* glsl */ `
  uniform vec4 uPatch; // the part of the screen that the world can reach
  varying vec2 vScreen;
  void main() { vScreen = position.xy * uPatch.zw + uPatch.xy; gl_Position = vec4(vScreen, 0.0, 1.0); }
`;
/** A whole world: land and sea, clouds with height and shadow, and the air round it, followed ray by ray */
const worldFragment = (world: World) => /* glsl */ `
  precision highp sampler3D;
  ${shape(world)}
  ${SKY}
  uniform sampler2D uLand;
  uniform sampler2D uCloud;
  uniform sampler3D uCube;
  uniform mat3 uBack;    // from the eye's frame to the world's
  uniform vec3 uEye;
  uniform vec3 uSun;
  uniform vec2 uLens;
  uniform float uReach;  // no part of the world is further from its middle
  uniform float uPixel;
  uniform float uNear;
  uniform vec4 uRound;   // a place to see clearly, and how far round it
  uniform float uClear;
  varying vec2 vScreen;
  const float TOP = ${f(AIR)};
  /** From afar tall clouds would only give ragged edges, a pixel wide */
  #define HIGH (${f(CLOUD)} * (0.4 + 0.6 * uNear))
  ${EVEN}
  float level = 0.0; // how coarsely the sheets may be read, so that a small world does not glitter
  vec4 landAt(vec2 at) { return textureLod(uLand, at, level * (1.0 - uNear)); }
  /** From close by the clouds get finer puffs */
  vec4 cloud(vec3 p, vec3 n) {
    vec2 at = sheet(p, n);
    if (uNear < 0.01) return textureLod(uCloud, at, level);
    vec4 k = even(uCloud, at);
    float puff = textureLod(uCube, p * 7.0, 0.0).b * 0.6 + textureLod(uCube, p * 11.0 + 0.3, 0.0).a * 0.5 - 0.5;
    puff *= 0.35 + 0.65 * smoothstep(-0.25, 0.3, textureLod(uCube, p * 1.7, 0.0).r);
    k.r *= 1.0 + puff * 0.5 * uNear;
    k.g = clamp(k.g + puff * 0.35 * uNear * k.g * (1.3 - k.g), 0.0, 1.0);
    return k;
  }
  float seen(vec3 p) {
    ${world === 'ball' ? 'return 1.0;' : /* glsl */ `
    // Its own shadow: does the way to the sun pass through the world?
    float t = 0.03, least = 1.0;
    for (int i = 0; i < 14; i++) {
      float d = over(p + uSun * t);
      least = min(least, d * 9.0 / t + 0.35);
      if (least < 0.0 || t > 3.0) break;
      t += max(d, 0.03);
    }
    return smoothstep(0.0, 1.0, least);`}
  }
  void main() {
    vec3 rd = normalize(uBack * normalize(vec3(vScreen * uLens, -1.0)));
    float b = dot(uEye, rd), c = dot(uEye, uEye) - uReach * uReach, h = b * b - c;
    if (h < 0.0) discard;
    h = sqrt(h);
    float t = max(-b - h, 0.0), end = -b + h;
    level = max(0.0, log2(uPixel * max(-b, 0.01) * float(textureSize(uCloud, 0).y) / (2.0 * HALF)) + 0.35);
    if (end < 0.0) discard;
    float grain = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));

    // --- To the clouds or the ground, whichever comes first
    float first = -1.0;
    bool hit = false;
    vec3 p, n;
    float d = 1.0;
    ${world === 'ball' ? /* glsl */ `
    // Straight to the clouds, and never below the horizon without finding the ground
    float hc = b * b - dot(uEye, uEye) + (1.0 + HIGH) * (1.0 + HIGH);
    float ha = b * b - dot(uEye, uEye) + (1.0 + TOP) * (1.0 + TOP);
    if (ha > 0.0) first = max(-b - sqrt(ha), 0.0);
    if (hc > 0.0) { end = -b + sqrt(hc); t = max(-b - sqrt(hc), 0.0) + 1e-5; } else t = end + 1.0;` : ''}
    // From afar the cloud tops are smooth and low, and a few steps towards them leave no jagged edges
    if (uNear < 0.01) {
      for (int i = 0; i < 60; i++) {
        p = uEye + rd * t;
        d = over(p);
        if (first < 0.0 && d < TOP) first = t;
        if (d < HIGH * 0.6) { hit = true; break; }
        t += max((d - HIGH * 0.5) * 0.95, 4e-4);
        if (t > end) break;
      }
      if (hit) for (int i = 0; i < 3; i++) {
        n = up(p);
        t += (d - cloud(p - n * d, n).r * HIGH) / max(dot(n, -rd), 0.35) * 0.8;
        p = uEye + rd * t;
        d = over(p);
      }
      n = up(p);
    } else for (int i = 0; i < 80; i++) {
      p = uEye + rd * t;
      d = over(p);
      if (first < 0.0 && d < TOP) first = t;
      if (d > HIGH) { t += max((d - HIGH) * 0.95, 6e-4); if (t > end) break; continue; }
      n = up(p);
      float gap = d - cloud(p - n * d, n).r * HIGH;
      if (gap < uPixel * t * 0.7) { hit = true; break; }
      t += max(gap * 0.6, max(uPixel * t, HIGH * 0.02));
      if (t > end) break;
    }
    if (uNear >= 0.01 && !hit && d < HIGH && t < end) hit = true;

    vec3 light = vec3(0.0);
    if (hit) {
      vec3 q = p - n * d;
      vec3 e = normalize(cross(abs(n.y) < 0.9 ? vec3(0, 1, 0) : vec3(1, 0, 0), n)), g = cross(n, e);
      vec4 k = cloud(q, n);
      float step = max(mix(0.0050, 0.0032, uNear), uPixel * t * 1.2);
      vec3 qe = ground(q + e * step), qg = ground(q + g * step);
      vec3 ne = up(qe), ng = up(qg);
      vec2 rise = vec2(cloud(qe, ne).r, cloud(qg, ng).r) - k.r;
      float mu = dot(n, uSun);
      float own = seen(q + n * 0.01);

      // Shadows that clouds throw on the ground and on each other
      float shade = 0.0, reach = 0.004;
      float from = max(k.r * HIGH, 0.0);
      for (int i = 0; i < 7; i++) {
        vec3 s = q + n * from + uSun * reach * (0.75 + 0.5 * grain);
        float sd = over(s);
        if (sd > HIGH) break;
        vec3 sn = up(s);
        shade += max(0.0, cloud(s - sn * sd, sn).r * HIGH - sd) * 1.5;
        reach *= 1.55;
      }
      float open = exp(-shade / HIGH * 0.8);
      vec3 sun = sunlight(mu, 0.004) * own;
      float day = smoothstep(-0.05, 0.12, mu);
      vec3 sky = vec3(0.10, 0.17, 0.32) * smoothstep(-0.16, 0.35, mu) * (0.4 + 0.6 * own);

      // --- The ground
      vec4 land = landAt(sheet(q, n));
      if (uNear > 0.01) land += uNear * vec4(0.07, 0.25, 0.4, 0.0) * (textureLod(uCube, q * 9.0, 0.0).r + 0.6 * textureLod(uCube, q * 31.0, 0.0).r);
      float wet = smoothstep(0.012, -0.004, land.r);
      vec2 slope = vec2(landAt(sheet(qe, ne)).r, landAt(sheet(qg, ng)).r) - land.r;
      vec3 ln = normalize(n - (e * slope.x + g * slope.y) / step * 0.022 * (1.0 - wet));
      vec3 green = mix(vec3(0.026, 0.060, 0.026), vec3(0.090, 0.108, 0.045), smoothstep(-0.2, 0.25, land.g));
      vec3 sand = mix(vec3(0.235, 0.165, 0.092), vec3(0.37, 0.285, 0.175), smoothstep(-0.3, 0.3, land.b));
      vec3 earth = mix(green, sand, smoothstep(-0.05, 0.62, land.g + land.b * 0.3));
      earth = mix(earth, vec3(0.13, 0.10, 0.08), smoothstep(0.35, 0.75, land.r + land.b * 0.2));
      earth = mix(earth, vec3(0.50, 0.53, 0.57), smoothstep(0.84, 1.5, land.r + land.b * 0.15));
      float deep = smoothstep(0.0, -0.30, land.r);
      vec3 sea = mix(vec3(0.020, 0.135, 0.145), vec3(0.0035, 0.020, 0.058), sqrt(deep));
      vec3 base = mix(earth, sea, wet);
      vec3 half_ = normalize(uSun - rd);
      float nh = max(dot(n, half_), 0.0), nv = max(dot(n, -rd), 0.02);
      float a2 = 0.034 + 0.02 * land.b;
      float glint = a2 / (3.14159 * pow(nh * nh * (a2 - 1.0) + 1.0, 2.0));
      float mirror = 0.02 + 0.98 * pow(1.0 - max(dot(half_, -rd), 0.0), 5.0);
      float lit = max(dot(ln, uSun), 0.0) * day;
      vec3 floor_ = base * (sun * lit * 1.9 * open + sky * 0.9);
      floor_ += wet * sun * min(glint * mirror / max(4.0 * nv, 0.25) * 9.0, 2.2) * open * smoothstep(0.0, 0.06, mu);

      // --- The clouds
      float thick = (1.0 - exp(-k.g * k.g * mix(3.8, 7.0, uNear) - k.g * 0.35));
      float round_ = uClear * smoothstep(1.35, 0.95, length(q - uRound.xyz) / max(uRound.w, 1e-3));
      thick *= 1.0 - 0.72 * round_;
      vec3 cn = normalize(n - (e * rise.x + g * rise.y) / step * ${f(CLOUD)} * 1.15);
      float facing = dot(cn, uSun);
      float wrap = clamp(facing * 0.82 + 0.18, 0.0, 1.0) * smoothstep(-0.09, 0.10, mu);
      vec3 white = vec3(0.90, 0.92, 0.95) * mix(mix(0.50, 0.9, uNear), 1.0, smoothstep(0.1, 1.0, k.r)) * (sun * wrap * mix(1.14, 1.34, uNear) * mix(open, 1.0, 0.12) + sky * (0.5 + 0.5 * k.r));
      light = mix(floor_, white, thick);
      float thin = k.b * (0.34 - 0.20 * uNear) * (1.0 - thick) * (1.0 - 0.6 * round_);
      light = mix(light, vec3(0.86, 0.90, 0.96) * (sun * clamp(mu * 0.9 + 0.12, 0.0, 1.0) * smoothstep(-0.08, 0.1, mu) + sky * 0.6), thin);
      light *= 1.0 - 0.3 * round_;
      light *= smoothstep(0.0, 0.13, dot(n, -rd)); // a soft edge against the dark
      light += vec3(0.0016, 0.0024, 0.0048) * (0.35 + thick); // a little starlight on the night side
    }

    // --- The air, blue by day and red where the sun is low
    vec3 glow = vec3(0.0), pass = vec3(1.0);
    if (first >= 0.0) {
      float stop = hit ? t : end, s = first;
      float cosine = dot(rd, uSun);
      float ray = 0.75 * (1.0 + cosine * cosine);
      float haze = 0.010 / pow(1.5 - 1.4 * cosine, 1.5);
      ${world === 'ball' ? /* glsl */ `
      float bb = dot(uEye, rd), hh = sqrt(max(bb * bb - dot(uEye, uEye) + (1.0 + TOP) * (1.0 + TOP), 0.0));
      if (!hit) stop = -bb + hh;
      float ds = (stop - s) / 18.0;
      s += ds * grain;
      for (int i = 0; i < 18; i++) {` : /* glsl */ `
      float ds;
      s += 0.01 * grain;
      for (int i = 0; i < 54; i++) {
        if (s > stop) break;`}
        vec3 a = uEye + rd * s;
        float high = over(a);
        ${world === 'ball' ? '' : 'if (high > TOP) { s += max(high - TOP, 0.0) + 0.012; continue; } ds = min(max(high * 0.45, 0.014), stop - s + 1e-4);'}
        vec3 an = up(a);
        float mu = dot(an, uSun);
        float dense = exp(-max(high, 0.0) / THIN) * ds;
        float sees = smoothstep(-0.10, 0.03, mu + 0.9 * sqrt(max(high, 0.0) * 2.0) - 0.06);
        ${world === 'ball' ? '' : 'if (sees > 0.0) sees *= seen(a + an * 0.01);'}
        vec3 come = sunlight(mu, max(high, 0.0)) * sees;
        vec3 more = BLUE * dense;
        glow += pass * come * (more * ray * 0.13 + dense * vec3(1.0, 0.9, 0.78) * haze * 22.0) ;
        pass *= exp(-more - dense * 1.1);
        s += ds;
      }
    }
    vec3 colour = light * pass + glow * 1.9;
    float solid = hit ? 1.0 : 1.0 - pass.g;
    gl_FragColor = vec4(max(colour, 0.0), solid);
  }
`;

/** Fine threads that run with the wind of this moment. Each vertex follows the wind from the thread's start. */
const threadVertex = (world: World) => /* glsl */ `
  ${shape(world)}
  attribute vec2 aPlace;  // along the thread from 0 to 1, and side
  attribute vec4 aSeed;   // where it starts, and a number of its own
  uniform sampler2D uWind;
  uniform float uTime;
  uniform vec2 uPixels;
  uniform float uThick;
  uniform vec3 uEye;
  varying float vAlpha;
  varying float vSide;
  void main() {
    float turn = uTime / 7.0 + aSeed.w * 17.0;
    float life = fract(turn);
    // A different start on every round
    vec3 p = ground(aSeed.xyz + 0.16 * sin(vec3(3.1, 4.7, 5.9) * floor(turn) + aSeed.w * 40.0));
    float time = life * 3.5 + aPlace.x * 4.5;
    float h = time / 22.0;
    vec3 v = vec3(0.0);
    for (int i = 0; i < 22; i++) {
      v = texture2D(uWind, sheet(p, up(p))).xyz;
      p = ground(p + v * h);
    }
    vec3 n = up(p), at = p + n * 0.021;
    vec3 eye = normalize(uEye - at);
    float clear = smoothstep(0.04, 0.3, dot(n, eye));
    ${world === 'ball' ? '' : 'float w = 0.06; for (int i = 0; i < 12; i++) { float d = over(at + eye * w); clear *= smoothstep(-0.02, 0.01, d); w += max(d, 0.05); }'}
    float fast = length(v);
    vAlpha = clear * smoothstep(0.0, 0.16, life) * smoothstep(1.0, 0.8, life) * pow(aPlace.x, 1.3) * smoothstep(0.0005, 0.012, fast);
    vSide = aPlace.y;
    vec4 a = projectionMatrix * modelViewMatrix * vec4(at, 1.0);
    vec4 b = projectionMatrix * modelViewMatrix * vec4(at + v * 0.1, 1.0);
    vec2 along = (b.xy / b.w - a.xy / a.w) * uPixels;
    vec2 across = length(along) > 1e-5 ? normalize(vec2(-along.y, along.x)) : vec2(0.0);
    a.xy += across * aPlace.y * uThick * (0.45 + 0.55 * aPlace.x) / uPixels * 2.0 * a.w;
    gl_Position = vAlpha < 0.004 ? vec4(2.0, 2.0, 2.0, 1.0) : a;
  }
`;
const THREAD_FRAGMENT = /* glsl */ `
  uniform float uThreads;
  varying float vAlpha;
  varying float vSide;
  void main() {
    float a = vAlpha * uThreads * (1.0 - vSide * vSide);
    gl_FragColor = vec4(vec3(0.50, 1.0, 0.94) * a * 1.7, a * 0.9);
  }
`;

/** Rings of light round the still spots: whole for a whirl, in four parts for a pass, and dots for the walk */
const MARK_VERTEX = /* glsl */ `
  attribute vec3 aAt;
  attribute vec3 aUp;
  attribute vec3 aAlong;
  attribute vec4 aKind; // count, size, how much it shows, and its look: 0 ring, 1 walk, 2 arrow, 3 figure
  uniform vec2 uPixels;
  varying vec2 vAt;
  varying vec4 vKind;
  void main() {
    vKind = aKind;
    vAt = position.xy * 1.5;
    vec3 side = cross(aUp, aAlong);
    if (aKind.w > 2.5) {
      vec4 mid = projectionMatrix * modelViewMatrix * vec4(aAt + aUp * 0.024, 1.0);
      // Just outside the ring as it is seen, and on its other side near the edge of the screen
      float size = aKind.y * projectionMatrix[1][1] / mid.w * 0.5 * uPixels.y;
      float room = (1.0 - mid.x / mid.w) * 0.5 * uPixels.x - size - 34.0;
      vec2 way = vec2(room < 0.0 ? -0.81 : 0.81, 0.58);
      vec2 a = (modelViewMatrix * vec4(aAlong, 0.0)).xy, b = (modelViewMatrix * vec4(side, 0.0)).xy;
      float rim = length(vec2(dot(a, way), dot(b, way))) * size;
      mid.xy += (way * (rim + 22.0) + position.xy * 20.0) / uPixels * 2.0 * mid.w;
      vKind.z *= smoothstep(0.0, 7.0, abs(room)) * smoothstep(14.0, 22.0, (1.0 - abs(mid.x / mid.w - position.x * 40.0 / uPixels.x)) * 0.5 * uPixels.x);
      vAt = position.xy;
      gl_Position = mid;
    } else gl_Position = projectionMatrix * modelViewMatrix * vec4(aAt + aUp * 0.024 + (aAlong * vAt.x + side * vAt.y) * aKind.y, 1.0);
    if (aKind.z < 0.004) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  }
`;
const MARK_FRAGMENT = /* glsl */ `
  uniform sampler2D uFigures;
  varying vec2 vAt;
  varying vec4 vKind;
  void main() {
    vec3 tint = vKind.x > 0.0 ? vec3(1.0, 0.50, 0.03) : vec3(0.04, 0.46, 1.0);
    float r = length(vAt), px = max(fwidth(r), 1e-4), a = 0.0, dark = 0.0;
    if (vKind.w > 2.5) {
      float column = (vKind.x > 0.0 ? 0.0 : 2.0) + (abs(vKind.x) > 1.5 ? 1.0 : 0.0);
      vec4 ink = texture2D(uFigures, vec2((column + vAt.x * 0.5 + 0.5) * 0.25, vAt.y * 0.5 + 0.5));
      a = ink.r;
      dark = min(1.0, ink.g * 2.6) * 0.92;
      tint = mix(tint, vec3(1.0), 0.5);
    } else if (vKind.w > 1.5) {
      // An arrow along the wind
      vec2 q = vec2(vAt.x, abs(vAt.y));
      float shaft = max(abs(q.x + 0.15) - 0.75, q.y - 0.085);
      float head = max(dot(q - vec2(1.05, 0.0), vec2(0.5, 0.866)), 0.3 - q.x);
      float d = min(shaft, head);
      float w = fwidth(d);
      a = smoothstep(w, -w, d);
      dark = 0.95 * smoothstep(0.40, 0.10, d);
      tint = vec3(1.0, 0.97, 0.9);
    } else if (vKind.w > 0.5) {
      float round_ = abs(fract(atan(vAt.y, vAt.x) / 6.28319 * 48.0) - 0.5);
      a = smoothstep(1.4, 0.4, abs(r - 1.0) / px) * smoothstep(0.34, 0.24, round_) * 0.85;
      dark = 0.7 * smoothstep(5.5, 1.0, abs(r - 1.0) / px);
      tint = vec3(1.0, 0.97, 0.9);
    } else {
      float edge = abs(r - 1.0) / px;
      a = smoothstep(1.9, 0.9, edge);
      if (vKind.x < 0.0) {
        float gap = abs(vAt.x * vAt.y) / max(r * r, 1e-4); // nil on the two lines through the middle
        a *= smoothstep(0.10, 0.17, gap);
      }
      a = max(a, smoothstep(1.9, 1.0, r / max(length(dFdx(vAt)), length(dFdy(vAt)))));
      dark = 0.62 * smoothstep(5.0, 1.0, edge) + 0.26 * exp(-pow((r - 1.0) * 4.5, 2.0));
      a += 0.10 * exp(-pow((r - 1.0) * 7.0, 2.0));
    }
    a *= vKind.z;
    gl_FragColor = vec4(tint * a * 1.45, max(a, dark * vKind.z));
  }
`;

const STAR_VERTEX = /* glsl */ `
  attribute vec2 aStar;
  uniform float uSharp;
  varying vec2 vStar;
  void main() {
    vStar = aStar;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = (1.2 + 1.5 * aStar.x) * uSharp;
  }
`;
const STAR_FRAGMENT = /* glsl */ `
  varying vec2 vStar;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    gl_FragColor = vec4(mix(vec3(1.0, 0.86, 0.7), vec3(0.75, 0.86, 1.0), vStar.y) * (0.06 + 0.75 * vStar.x * vStar.x) * smoothstep(1.0, 0.2, d), 0.0);
  }
`;

export const shadersFor = (world: World) => ({
  places: { vertexShader: placesVertex(world), fragmentShader: placesFragment(world) },
  wind: { vertexShader: FILL, fragmentShader: windFragment(world) },
  carry: { vertexShader: FILL, fragmentShader: carryFragment(world) },
  land: { vertexShader: FILL, fragmentShader: landFragment(world) },
  broad: { vertexShader: FILL, fragmentShader: broadFragment(world) },
  cloud: { vertexShader: FILL, fragmentShader: cloudFragment(world) },
  world: { vertexShader: worldVertex, fragmentShader: worldFragment(world) },
  threads: { vertexShader: threadVertex(world), fragmentShader: THREAD_FRAGMENT },
});
export const SHADERS = {
  cube: { vertexShader: FILL, fragmentShader: CUBE_FRAGMENT },
  marks: { vertexShader: MARK_VERTEX, fragmentShader: MARK_FRAGMENT },
  stars: { vertexShader: STAR_VERTEX, fragmentShader: STAR_FRAGMENT },
};
