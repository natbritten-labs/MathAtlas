/** Colours are linear light throughout. y is up, z comes towards the viewer, and on the chart the price rises towards −z. */

/** Towards the sun, low in the upper left */
const SUN: [number, number, number] = [-0.660, 0.265, -0.610];

const COMMON = /* glsl */ `
  const vec3 SUN = normalize(vec3(${SUN.join(', ')}));
  uniform vec4 uRect;          // the middle and the half size of the water that the maps cover
  uniform sampler2D uShade;    // the height of whatever stands in the sun's way
  uniform sampler2D uFrond;    // the shadows of palms on the bank
  uniform vec4 uWide;          // the middle and the half size of the whole market
  uniform float uTime;
  uniform float uMist;
  uniform float uBanks;
  uniform float uPixel;        // the width of a pixel on the water
  uniform float uNarrow;       // 1 where few samples have to do
  float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  float fbm(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { s += a * noise(p); p = mat2(1.62, 1.18, -1.18, 1.62) * p + 3.7; a *= 0.5; } return s; }
  vec2 along(vec3 p) { return p.xz - SUN.xz / SUN.y * p.y; }
  // Shadows are sharp beside what throws them, and soften with the distance
  float sunlight(vec3 p, float bias) {
    vec2 q = along(p);
    vec2 uv = (q - uRect.xy) / uRect.zw * 0.5 + 0.5;
    if (max(abs(uv.x - 0.5), abs(uv.y - 0.5)) > 0.49) return 1.0 - 0.7 * texture2D(uFrond, (q - uWide.xy) / uWide.zw * 0.5 + 0.5).r;
    float tall = 0.0, open = 0.0, sum = 0.0;
    for (int i = 0; i < 4; i++) {
      vec2 o = vec2(float(i & 1), float(i >> 1)) * 2.0 - 1.0;
      tall = max(tall, textureLod(uShade, uv + o * 0.030 / uRect.zw, 0.0).r - p.y);
    }
    tall = max(tall, textureLod(uShade, uv, 0.0).r - p.y);
    vec2 wide = (0.006 + 0.20 * clamp(tall, 0.0, 0.4)) * 0.5 / uRect.zw;
    wide = max(wide, 0.8 / vec2(textureSize(uShade, 0)));
    float reach = uNarrow > 0.5 ? 1.0 : 2.0;
    for (float y = -reach; y <= reach; y++) for (float x = -reach; x <= reach; x++) {
      float w = reach + 1.0 - 0.5 * (abs(x) + abs(y));
      open += w * (1.0 - smoothstep(0.0, 0.012, textureLod(uShade, uv + vec2(x, y) * wide * (2.0 / reach) * 0.7, 0.0).r - p.y - bias));
      sum += w;
    }
    vec2 far = (q + 0.05 * vec2(sin(uTime * 0.7 + q.y * 0.4), sin(uTime * 0.55 + q.x * 0.5)) - uWide.xy) / uWide.zw * 0.5 + 0.5;
    return open / sum * (1.0 - 0.7 * texture2D(uFrond, far).r);
  }
  vec3 sky(vec3 d) {
    float up = max(d.y, 0.0);
    vec2 flat_ = normalize(d.xz + 1e-5);
    float w = pow(0.5 + 0.5 * dot(flat_, normalize(SUN.xz)), 6.0);
    vec3 low = mix(vec3(0.110, 0.220, 0.280), vec3(1.50, 0.66, 0.25), w);
    vec3 c = mix(low, vec3(0.055, 0.130, 0.200), pow(up, 0.55));
    // The bank opposite, with its trees
    float a = atan(flat_.y, flat_.x) * 9.0;
    float trees = 0.13 + 0.10 * noise(vec2(a, 1.0)) + 0.05 * noise(vec2(a * 4.7, 9.0));
    c = mix(vec3(0.006, 0.030, 0.026) + low * 0.035, c, smoothstep(trees - 0.10, trees + 0.16, up));
    float s = max(dot(d, SUN), 0.0);
    return c + vec3(1.0, 0.62, 0.30) * (0.55 * pow(s, 24.0) + 9.0 * pow(s, 420.0));
  }
  // Mist in the distance, and from above a little of it that drifts in over the banks
  vec3 misted(vec3 c, vec3 p) {
    float far = length(p - cameraPosition);
    float drift = 0.5 * noise(p.xz * 0.45 + vec2(uTime * 0.05, uTime * 0.02)) + 0.5 * noise(p.xz * 0.21 - vec2(uTime * 0.03, 0.0) + 7.0);
    float m = (1.0 - exp(-pow(far * uMist, 1.6) * (0.4 + 1.2 * drift))) * 0.80;
    vec2 q = (p.xz - uWide.xy) / uWide.zw;
    float edge = smoothstep(0.80, 1.12, abs(q.x) + 0.10 * q.y) + 0.8 * smoothstep(0.78, 1.10, q.y);
    m = max(m, uBanks * min(edge, 1.0) * smoothstep(0.30, 0.85, drift) * 0.32);
    float w = clamp(0.5 - 0.55 * dot(p.xz - uWide.xy, vec2(0.73, 0.68)) / uWide.z, 0.0, 1.0);
    return mix(c, mix(vec3(0.070, 0.140, 0.160), vec3(0.340, 0.205, 0.130), w * w), m);
  }
`;

export const SOLID_VERTEX = /* glsl */ `
  attribute float aStuff;
  attribute vec3 aOwn;
  attribute vec4 iPose;    // place, and the way the bow points
  attribute vec4 iRock;    // roll, pitch, the stroke of the paddle, size
  attribute vec4 iCoat;    // seller 0 or buyer 1, two numbers of its own, how faded
  uniform float uTime;
  uniform int uPass;       // 0 the picture, 1 its reflection, 2 the shadows
  uniform vec4 uRect;
  varying vec3 vAt;
  varying vec3 vNormal;
  varying vec3 vOwn;
  varying vec4 vCoat;
  varying float vStuff;
  varying vec3 vLocal;
  void main() {
    vec3 p = position, n = normal;
    if (aStuff > 8.5 && aStuff < 9.5) { float low = clamp((0.17 - p.y) * 5.0, 0.0, 1.0); p.x += iRock.z * low * 0.13; p.y += max(-iRock.z, 0.0) * low * 0.03; }
    if (aStuff > 12.5 && aStuff < 13.5) p = mix(vec3(0.352, 0.05, 0.0), p, step(0.30, iCoat.z));
    vLocal = p;
    bool person = (aStuff > 5.5 && aStuff < 8.5) || (aStuff > 19.5 && aStuff < 20.5);
    if (person || (aStuff > 8.5 && aStuff < 9.5)) {
      // They lean into the stroke, and look about them
      float over = max(p.y - 0.080, 0.0);
      float own = iCoat.y * 40.0 + iCoat.z * 17.0;
      p.x += over * (0.10 + 0.55 * iRock.z + 0.06 * sin(uTime * 0.8 + own));
      p.z += over * (0.10 * sin(uTime * 0.55 + own * 1.7) + 0.16 * (iCoat.z - 0.5));
      if (aStuff > 5.5 && aStuff < 6.5) {
        vec2 q = vec2(p.x + 0.296, p.z);
        p.y += dot(q, vec2(-0.20 + 0.30 * sin(own) + 0.08 * sin(uTime * 0.7 + own), 0.34 * cos(own * 1.3) + 0.10 * sin(uTime * 0.43 + own)));
      }
    }
    // The sellers hold their paddle on the other side
    if (iCoat.x < 0.5) { p.z = -p.z; n.z = -n.z; }
    p *= iRock.w;
    float a = cos(iRock.x), b = sin(iRock.x);
    p.yz = vec2(a * p.y - b * p.z, b * p.y + a * p.z); n.yz = vec2(a * n.y - b * n.z, b * n.y + a * n.z);
    a = cos(iRock.y); b = sin(iRock.y);
    p.xy = vec2(a * p.x - b * p.y, b * p.x + a * p.y); n.xy = vec2(a * n.x - b * n.y, b * n.x + a * n.y);
    a = cos(iPose.w); b = sin(iPose.w);
    p.xz = vec2(a * p.x - b * p.z, b * p.x + a * p.z); n.xz = vec2(a * n.x - b * n.z, b * n.x + a * n.z);
    p += iPose.xyz;
    vAt = p; vNormal = n; vOwn = aOwn; vCoat = iCoat; vStuff = aStuff;
    if (uPass == 2) {
      vec2 q = p.xz - vec2(${(SUN[0] / SUN[1]).toFixed(5)}, ${(SUN[2] / SUN[1]).toFixed(5)}) * p.y;
      gl_Position = vec4((q - uRect.xy) / uRect.zw, 0.8 - p.y, 1.0);
      return;
    }
    if (uPass == 1) p.y = -p.y;
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
  }
`;

export const SOLID_FRAGMENT = /* glsl */ `
  uniform int uPass;
  varying vec3 vAt;
  varying vec3 vNormal;
  varying vec3 vOwn;
  varying vec4 vCoat;
  varying float vStuff;
  varying vec3 vLocal;
  ${COMMON}
  vec3 painted(float buyer, float r) {
    vec3 warm = r < 0.30 ? vec3(0.90, 0.200, 0.022) : r < 0.52 ? vec3(0.72, 0.060, 0.030) : r < 0.76 ? vec3(0.95, 0.400, 0.030) : vec3(0.92, 0.180, 0.110);
    vec3 cool = r < 0.30 ? vec3(0.025, 0.300, 0.850) : r < 0.52 ? vec3(0.030, 0.100, 0.560) : r < 0.76 ? vec3(0.030, 0.480, 0.780) : vec3(0.120, 0.360, 0.900);
    return mix(warm, cool, buyer);
  }
  void main() {
    if (uPass == 2) { gl_FragColor = vec4(vAt.y, 0.0, 0.0, 1.0); return; }
    if (uPass == 1 && vAt.y < 0.0) discard;
    vec3 eye = cameraPosition;
    if (uPass == 1) eye.y = -eye.y;
    vec3 V = normalize(eye - vAt);
    vec3 n = normalize(vNormal);
    float thin = 0.0, gloss = 0.0, tight = 40.0;
    vec3 base = vec3(0.5), glow = vec3(0.0);
    float open = vOwn.z;
    float u = vOwn.x, v = vOwn.y;
    float buyer = vCoat.x, r = vCoat.y, r2 = vCoat.z;
    // How much of a grain or a weave can be told apart at this size
    float fine = 1.0 - smoothstep(0.0012, 0.0045, length(fwidth(vLocal)));
    vec3 wood = mix(vec3(0.125, 0.060, 0.026), vec3(0.330, 0.180, 0.085), fbm(vec2(vLocal.x * 9.0 + r * 30.0, vLocal.z * 160.0 + vLocal.y * 90.0)));
    int kind = int(vStuff + 0.5);
    if (kind == 0) {
      base = painted(buyer, r);
      float seam = abs(fract(v * 4.0) - 0.5) * 2.0;
      base *= mix(1.0, mix(0.35, 1.0, smoothstep(0.0, 0.14, 1.0 - seam)), fine);
      float worn = smoothstep(0.56, 0.72, fbm(vec2(vLocal.x * 14.0 + r * 50.0, v * 9.0)));
      base = mix(base, wood * 0.8, worn * 0.75);
      base *= mix(0.35, 1.0, smoothstep(-0.005, 0.030, vAt.y));
      gloss = 0.35;
    } else if (kind == 1) {
      // Painted boards, worn down to the wood where people stand
      base = painted(buyer, r) * mix(vec3(0.95, 0.90, 0.85), vec3(1.0), r2);
      base = mix(base, vec3(dot(base, vec3(0.3, 0.5, 0.2))), 0.08);
      float board = v < 1.0 ? abs(fract(vLocal.z * 30.0) - 0.5) * 2.0 : abs(fract((v - 1.0) * 3.0) - 0.5) * 2.0;
      base *= mix(0.92, mix(0.40, 1.0, smoothstep(0.0, 0.16, 1.0 - board)), fine) * 1.25;
      float worn = smoothstep(0.50, 0.70, fbm(vec2(vLocal.x * 10.0 + r2 * 40.0, vLocal.z * 45.0)));
      base = mix(base, wood * 1.3, worn * 0.35);
      gloss = 0.10;
    } else if (kind == 2) {
      base = mix(vec3(0.86, 0.66, 0.36), vec3(0.74, 0.82, 0.86), buyer);
      base = mix(base, wood, 0.55 * smoothstep(0.52, 0.66, fbm(vec2(vLocal.x * 22.0 + r * 9.0, vOwn.y * 3.0))));
      gloss = 0.30;
    } else if (kind == 3) {
      base = painted(buyer, r) * 0.92;
      float line = abs(abs(v) - 0.72);
      base = mix(base, mix(vec3(0.90, 0.62, 0.22), vec3(0.82, 0.90, 0.95), buyer), 1.0 - smoothstep(0.03, 0.07, line));
      base = mix(base, wood, 0.5 * smoothstep(0.55, 0.70, fbm(vLocal.xz * vec2(18.0, 50.0) + r * 20.0)));
      gloss = 0.45;
    } else if (kind == 4) { base = wood * 1.15; gloss = 0.08; }
    else if (kind == 5) {
      vec2 w = vLocal.xz * 260.0;
      float weave = 0.5 + 0.5 * sin(w.x) * sin(w.y);
      base = mix(vec3(0.62, 0.46, 0.25), vec3(0.56, 0.60, 0.56), buyer) * mix(0.80, 0.60 + 0.45 * weave, fine);
      vec2 e = abs(vec2(u, v) - 0.5);
      base = mix(base, painted(buyer, 0.6) * 0.8, smoothstep(0.40, 0.42, max(e.x * 1.02, e.y)) * (1.0 - smoothstep(0.45, 0.47, max(e.x * 1.02, e.y))));
    } else if (kind == 6) {
      // Straw plaited round and round
      float ring = v * 17.0;
      float plait = 0.5 + 0.5 * sin(u * 330.0 + floor(ring) * 2.6);
      base = mix(vec3(0.78, 0.54, 0.24), vec3(0.88, 0.70, 0.40), r2) * (0.88 + 0.2 * hash(vec2(floor(ring), r * 99.0)));
      base *= mix(0.86, mix(0.55, 1.0, smoothstep(0.0, 0.30, abs(fract(ring) - 0.5) * 2.0 * 0.6 + 0.4 * plait)), fine);
      base = mix(base, painted(buyer, fract(r * 7.0)) * 0.9, smoothstep(0.42, 0.44, v) * (1.0 - smoothstep(0.55, 0.57, v)));
      thin = 0.25;
    } else if (kind == 7) {
      vec3 plain = mix(vec3(0.80, 0.74, 0.62), vec3(0.72, 0.78, 0.82), buyer);
      vec3 dyed = mix(vec3(0.58, 0.10, 0.08), vec3(0.05, 0.10, 0.34), buyer);
      base = mix(plain, dyed, step(0.5, fract(r * 13.0 + r2 * 5.0))) * (0.90 + 0.10 * sin(vLocal.y * 160.0));
      thin = 0.1;
    } else if (kind == 8) { base = mix(vec3(0.46, 0.25, 0.15), vec3(0.17, 0.080, 0.042), fract(r * 5.3 + r2)); gloss = 0.08; }
    else if (kind == 9) { base = wood * 1.6 + 0.03; gloss = 0.15; }
    else if (kind == 10) {
      float over = v >= 1.99 ? sin(u * 150.0 + v * 12.0) : sin(u * 210.0) * sin(v * 30.0);
      base = vec3(0.50, 0.30, 0.125) * mix(0.80, 0.62 + 0.42 * over, fine);
    } else if (kind == 11) {
      // Ripe yellow, with a blush on the side that hung in the sun and a green shoulder on some
      float id = v + r * 71.0;
      float a = hash(vec2(id, 3.0)), b = hash(vec2(id, 7.0));
      base = mix(vec3(0.96, 0.44, 0.030), vec3(1.00, 0.60, 0.075), a);
      vec3 turn = normalize(vec3(b - 0.5, 0.35, a - 0.5));
      float side = dot(normalize(vNormal), turn);
      base = mix(base, vec3(0.90, 0.170, 0.030), smoothstep(-0.2, 1.0, side) * step(0.45, b) * 0.65);
      base = mix(base, vec3(0.52, 0.52, 0.060), smoothstep(-0.1, 1.0, -side) * step(b, 0.30) * 0.60);

      gloss = 0.40; tight = 28.0; thin = 0.15;
    } else if (kind == 12) {
      base = mix(vec3(0.050, 0.190, 0.030), vec3(0.120, 0.300, 0.045), r) * (0.75 + 0.45 * smoothstep(0.0, 0.25, abs(u)));
      thin = 0.5; gloss = 0.2;
    } else if (kind == 13) {
      vec3 bloom = r < 0.35 ? vec3(0.92, 0.78, 0.66) : r < 0.7 ? vec3(0.86, 0.12, 0.26) : vec3(0.95, 0.50, 0.07);
      base = mix(vec3(0.85, 0.55, 0.08), bloom, smoothstep(0.15, 0.40, u));
      thin = 0.4;
    } else if (kind == 14) {
      float rib = abs(fract(u) - 0.5) * 2.0;
      vec3 a = buyer > 0.5 ? (r < 0.34 ? vec3(0.030, 0.130, 0.620) : r < 0.67 ? vec3(0.030, 0.480, 0.680) : vec3(0.700, 0.800, 0.880)) : (r < 0.34 ? vec3(0.860, 0.050, 0.030) : r < 0.67 ? vec3(0.980, 0.480, 0.030) : vec3(0.900, 0.130, 0.260));
      vec3 b = buyer > 0.5 ? (r < 0.67 ? vec3(0.72, 0.84, 0.88) : vec3(0.030, 0.150, 0.640)) : vec3(0.94, 0.72, 0.36);
      base = mix(a, b, smoothstep(0.660, 0.675, v) * (1.0 - smoothstep(0.735, 0.750, v)));
      base = mix(base, b, smoothstep(0.955, 0.965, v));
      base = mix(base, b, 1.0 - smoothstep(0.10, 0.115, v));
      base *= mix(0.55, 1.0, smoothstep(1.0, 0.965 - 0.03 / max(v, 0.08), rib));
      thin = 0.45; gloss = 0.12;
    } else if (kind == 15) {
      base = mix(vec3(0.98, 0.62, 0.26), vec3(1.00, 0.86, 0.60), fract(v * 0.5) * 2.0) ;
      float near = 1.0 - fract(v * 0.4999) * 2.0;
      glow = vec3(1.00, 0.40, 0.07) * (0.10 + 0.95 * near * near) * (0.92 + 0.08 * sin(uTime * 5.0 + r * 40.0));
      thin = 0.6;
    } else if (kind == 16) { base = vec3(1.0, 0.8, 0.4); glow = vec3(2.6, 1.55, 0.52) * (0.92 + 0.08 * sin(uTime * 7.0 + r * 40.0)); }
    else if (kind == 17) {
      base = mix(vec3(0.030, 0.150, 0.045), vec3(0.120, 0.270, 0.055), r);
      float ray = abs(fract(u * 17.0) - 0.5) * 2.0;
      base = mix(base, base * 1.8 + 0.02, (1.0 - smoothstep(0.02, 0.10 + 0.05 / max(v, 0.1), ray)) * 0.55);
      base = mix(base, vec3(0.300, 0.085, 0.050), smoothstep(0.86, 1.0, v) * (0.35 + 0.6 * r2));
      base *= 0.80 + 0.35 * noise(vLocal.xz * 6.0 + r * 30.0);
      gloss = 0.35; tight = 18.0; thin = 0.2;
    } else if (kind == 18) {
      float t = fract(v * 0.4999) * 2.0;
      base = mix(vec3(0.96, 0.80, 0.74), vec3(0.88, 0.17, 0.32), smoothstep(0.25, 1.0, t) * (0.55 + 0.45 * r));
      thin = 0.7;
    } else if (kind == 19) base = vec3(0.92, 0.62, 0.08);
    else if (kind == 21) {
      // Limes, oranges, or red fruit with a bloom on them
      float a = hash(vec2(v, r * 9.0));
      base = r < 0.36 ? mix(vec3(0.140, 0.400, 0.020), vec3(0.420, 0.560, 0.040), a) : r < 0.70 ? mix(vec3(0.980, 0.260, 0.010), vec3(1.000, 0.420, 0.030), a) : mix(vec3(0.760, 0.030, 0.090), vec3(0.900, 0.110, 0.160), a);
      gloss = 0.40; tight = 30.0; thin = 0.12;
    } else if (kind == 22) {
      float a = hash(vec2(v, r * 5.0));
      vec3 one = buyer > 0.5 ? (r < 0.5 ? vec3(0.900, 0.880, 0.900) : vec3(0.420, 0.300, 0.950)) : (r < 0.5 ? vec3(1.000, 0.420, 0.010) : vec3(0.950, 0.140, 0.330));
      vec3 two = buyer > 0.5 ? (r < 0.5 ? vec3(0.900, 0.360, 0.560) : vec3(0.300, 0.620, 0.950)) : (r < 0.5 ? vec3(1.000, 0.640, 0.040) : vec3(1.000, 0.560, 0.600));
      base = mix(one, two, step(0.55, a)) * (0.72 + 0.35 * mix(0.6, noise(vLocal.xz * 330.0), fine));
      thin = 0.45;
    } else if (kind == 23) {
      float a = fract(v * 0.37 + r * 3.0);
      vec3 cloth = buyer > 0.5
        ? (a < 0.25 ? vec3(0.030, 0.090, 0.480) : a < 0.5 ? vec3(0.780, 0.820, 0.860) : a < 0.75 ? vec3(0.040, 0.520, 0.640) : vec3(0.120, 0.300, 0.800))
        : (a < 0.25 ? vec3(0.820, 0.060, 0.050) : a < 0.5 ? vec3(0.960, 0.820, 0.560) : a < 0.75 ? vec3(0.960, 0.460, 0.040) : vec3(0.800, 0.090, 0.330));
      float band = abs(fract(u * 5.0) - 0.5) * 2.0;
      base = mix(cloth, cloth * 0.35 + vec3(0.62, 0.50, 0.30), smoothstep(0.72, 0.80, band) * 0.8);
      thin = 0.15;
    }
    else base = mix(vec3(0.060, 0.060, 0.080), vec3(0.22, 0.17, 0.12), step(0.5, fract(r * 3.7)));

    if (dot(n, V) < 0.0) n = -n;
    // From high up, an edge narrower than a pixel is lit as a whole
    if (kind == 2) n = normalize(mix(n, vec3(0.0, 1.0, 0.0), smoothstep(0.002, 0.008, uPixel)));
    float facing = dot(n, SUN);
    float sun = uPass == 1 ? 1.0 : sunlight(vAt + n * 0.006, 0.010);
    vec3 warm = vec3(5.60, 3.05, 1.30);
    vec3 light = warm * sun * (max(facing, 0.0) + thin * max(-facing, 0.0) * 0.6);
    light += mix(vec3(0.070, 0.150, 0.150), vec3(0.42, 0.47, 0.58), 0.5 + 0.5 * n.y) * open;
    // Fruit and petals glow a little with the light that goes through them
    if (kind == 11 || kind == 21 || kind == 22) light += vec3(0.34, 0.22, 0.12) * open;
    vec3 c = base * light + glow;
    vec3 h = normalize(SUN + V);
    float rim = pow(1.0 - max(dot(n, V), 0.0), 4.0);
    // The sun behind them draws a warm line along whatever stands up
    float behind = smoothstep(-0.2, 0.8, -dot(V, SUN)) + 0.35;
    c += base * warm * sun * behind * pow(1.0 - max(dot(n, V), 0.0), 2.5) * smoothstep(-0.35, 0.5, facing) * 0.55;
    c += gloss * (warm * sun * pow(max(dot(n, h), 0.0), tight) * 0.40 + sky(reflect(-V, n)) * (0.03 + 0.35 * rim) * open);
    // Boats that stay out of it
    float grey = dot(c, vec3(0.25, 0.55, 0.20));
    c = mix(c, vec3(grey) * vec3(0.60, 0.80, 0.85) * 0.18 + c * 0.42, vCoat.w * 0.42);
    gl_FragColor = vec4(misted(c, vAt), 1.0);
  }
`;

const FLAT_VERTEX = /* glsl */ `
  varying vec3 vAt;
  void main() { vAt = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }
`;
export const WATER_VERTEX = FLAT_VERTEX;

export const WATER_FRAGMENT = /* glsl */ `
  varying vec3 vAt;
  uniform sampler2D uWaves;    // slopes of the ripples, and their height
  uniform sampler2D uNet;      // where ripples gather the light
  uniform sampler2D uStir;     // what the boats do to the water: slopes, the light of a deal, how near a hull is
  uniform sampler2D uMirror;
  uniform vec2 uScreen;
  uniform float uClear;        // how much of the reflections is drawn
  uniform float uBoat;
  uniform vec4 uChosen;        // the boat that was tapped: place, heading, strength
  ${COMMON}
  // Light that the ripples have bent together: two nets of it drifting over each other
  float net(vec2 q, float soft) {
    float a = textureLod(uNet, q * 0.170 + vec2(0.011, 0.006) * uTime, soft).r;
    float b = textureLod(uNet, vec2(q.x * 0.8 + q.y * 0.6, q.y * 0.8 - q.x * 0.6) * 0.215 + vec2(-0.009, 0.010) * uTime + 0.37, soft).r;
    return 0.5 * (a + b);
  }
  void main() {
    vec2 p = vAt.xz;
    vec3 V = normalize(cameraPosition - vAt);
    float high = smoothstep(0.004, 0.012, uPixel);
    vec2 toSun = normalize(SUN.xz);
    vec2 place = (p - uWide.xy) / uWide.zw;
    float day = clamp(0.5 + 0.46 * dot(place, toSun), 0.0, 1.0);

    // Ripples run with the breeze: a slow swell, and finer ones that come and go in long patches
    vec2 uv = (p - uRect.xy) / uRect.zw * 0.5 + 0.5;
    vec4 stir = texture2D(uStir, uv) * step(max(abs(uv.x - 0.5), abs(uv.y - 0.5)), 0.495);
    float breeze = smoothstep(0.25, 0.85, noise(p * vec2(0.20, 0.34) + vec2(uTime * 0.05, 3.0)));
    vec2 a = texture2D(uWaves, p * 0.060 + vec2(0.010, 0.012) * uTime).xy;
    vec2 b = texture2D(uWaves, vec2(p.x * 0.97 + p.y * 0.24, p.y * 0.97 - p.x * 0.24) * 0.150 + vec2(0.018, 0.022) * uTime + 0.3).xy;
    vec2 d = texture2D(uWaves, vec2(p.x * 0.95 - p.y * 0.31, p.y * 0.95 + p.x * 0.31) * 0.410 + vec2(0.030, 0.042) * uTime + 0.7).xy;
    vec2 e = texture2D(uWaves, p * 0.900 + vec2(0.060, 0.080) * uTime + 0.1).xy;
    vec2 slope = a * 0.020 + b * mix(0.026, 0.034, high) * (0.5 + 0.7 * breeze) + d * mix(0.034, 0.040, high) * (0.25 + 0.95 * breeze) + e * mix(0.017, 0.0, high) * (0.3 + 0.8 * breeze) + stir.xy;
    vec3 n = normalize(vec3(-slope.x, 1.0, -slope.y));
    float sun = sunlight(vec3(p.x, 0.0, p.y), 0.012);

    // Down through the water to the river bed, shallow towards the sun
    float slow = 0.6 * noise(p * 0.16 + vec2(uTime * 0.012, 5.0)) + 0.4 * noise(p.yx * 0.34 + vec2(9.0, uTime * 0.015));
    float deep = mix(3.3, 1.15, clamp(day * 0.85 + (slow - 0.5) * 0.9, 0.0, 1.0));
    vec2 sink = -V.xz / max(V.y, 0.30) * 0.70 * deep;
    vec2 q = p + sink * 0.55 + slope * mix(0.45, 0.25, high) * deep;
    float lines = net(q * mix(1.35, 1.0, high), 0.0);
    lines = mix(lines, lines * lines, 0.55);
    vec3 pass = exp(-deep * vec3(1.55, 0.42, 0.55));
    float sand = 0.75 + 0.35 * noise(q * 2.1) + 0.05 * sin(q.x * 9.0 - q.y * 7.0 + 5.0 * noise(q * 1.3));
    vec3 bed = vec3(0.40, 0.42, 0.24) * sand * (0.42 + mix(0.62, 0.30, high) * lines * (0.25 + 0.75 * sun));
    vec3 tone = mix(vec3(0.0020, 0.0330, 0.0560), vec3(0.0060, 0.0960, 0.0720), smoothstep(0.28, 0.72, slow));
    vec3 body = bed * pass * mix(0.55, 0.62, day) + tone * (1.0 - pass) * (0.75 + 0.9 * day) + vec3(0.010, 0.062, 0.050) * mix(0.50, 0.30, high) * lines * (0.3 + 0.7 * sun) * (0.15 + 0.85 * day * day);
    body *= mix(vec3(0.36, 0.46, 0.58), vec3(1.0), sun);
    body *= 1.0 - 0.55 * stir.a;

    // What the surface shows of the sky. Seen from high up the leaning of the ripples is drawn larger, or it would hardly show.
    vec3 m = reflect(-V, normalize(vec3(-slope.x * mix(1.0, 2.6, high), 1.0, -slope.y * mix(1.0, 2.6, high))));
    m.y = abs(m.y);
    float glance = 1.0 - clamp(dot(n, V), 0.0, 1.0);
    float f = mix(0.05 + 0.95 * pow(glance, 3.4), 0.10 + 0.5 * pow(glance, 3.0), high);
    vec3 above = sky(m);
    if (uClear > 0.01) {
      // Reflections break up along the line of sight
      vec4 seen = vec4(0.0);
      for (int i = 0; i < 3; i++) {
        vec2 at = gl_FragCoord.xy / uScreen + vec2(-slope.x * 0.10, (slope.x * V.x + slope.y * V.z) * 0.55 * (0.5 + 0.5 * float(i)));
        seen += texture2D(uMirror, clamp(at, 0.001, 0.999)) / 3.0;
      }
      above = mix(above, seen.rgb / max(seen.a, 0.01), seen.a * uClear);
    }
    vec3 c = body * (1.0 - f) + above * f;
    // The sun itself, broken into sparks by the ripples that lean the right way
    vec3 fine = normalize(vec3(-slope.x * mix(1.7, 4.4, high) - e.x * 0.05 * (1.0 - high), 1.0, -slope.y * mix(1.7, 4.4, high) - e.y * 0.05 * (1.0 - high)));
    float spark = pow(max(dot(fine, normalize(SUN + V)), 0.0), mix(260.0, 520.0, high));
    c += vec3(1.00, 0.62, 0.30) * sun * spark * mix(3.2, 2.4 * (0.05 + 0.95 * day * day), high);
    // and from above the side of each ripple that faces the dawn is touched with gold
    c += vec3(0.360, 0.200, 0.085) * high * day * day * smoothstep(0.02, 0.15, dot(-slope, toSun)) * (0.25 + 0.75 * sun);
    c += vec3(1.15, 0.72, 0.26) * stir.b;

    if (uChosen.w > 0.01) {
      vec2 q = p - uChosen.xy;
      float s = sin(uChosen.z), k = cos(uChosen.z);
      q = vec2(k * q.x + s * q.y, -s * q.x + k * q.y);
      float e = length(q / (vec2(0.60, 0.30) * uBoat));
      float away = abs(e - 1.0) / max(length(vec2(dFdx(e), dFdy(e))), 1e-5);
      c = mix(c, vec3(1.0, 0.92, 0.74), uChosen.w * (1.0 - smoothstep(0.6, 1.8, away)));
      c += vec3(0.30, 0.24, 0.12) * uChosen.w * exp(-abs(e - 1.0) * 9.0) * 0.5;
    }
    gl_FragColor = vec4(misted(c, vAt), 1.0);
  }
`;

/** Wakes, the water close to a hull, and rings that spread from a deal, all seen from straight above */
export const STIR_VERTEX = /* glsl */ `
  attribute vec4 iPlace;   // place, heading, speed; or for a ring: place, radius, −1
  attribute float iForce;
  uniform vec4 uRect;
  uniform float uBoat;
  varying vec2 vQ;
  varying vec4 vPlace;
  varying float vForce;
  void main() {
    bool ring = iPlace.w < -0.5;
    vQ = ring ? position.xy * (iPlace.z + 0.25) : position.xy * vec2(1.75, 0.95) + vec2(-1.00, 0.0);
    float c = cos(iPlace.z), s = sin(iPlace.z);
    vec2 q = ring ? vQ : vec2(c * vQ.x - s * vQ.y, s * vQ.x + c * vQ.y) * uBoat;
    vPlace = iPlace; vForce = iForce;
    gl_Position = vec4((iPlace.xy + q - uRect.xy) / uRect.zw, 0.0, 1.0);
  }
`;
export const STIR_FRAGMENT = /* glsl */ `
  varying vec2 vQ;
  varying vec4 vPlace;
  varying float vForce;
  void main() {
    if (vPlace.w < -0.5) {
      float r = length(vQ), d = r - vPlace.z;
      float wave = exp(-d * d * 120.0) * vForce;
      float bright = exp(-d * d * 4500.0) + 0.5 * exp(-(d + 0.07) * (d + 0.07) * 4500.0);
      vec2 out_ = vQ / max(r, 1e-3);
      gl_FragColor = vec4(out_ * sin(d * 60.0) * wave * 0.22, bright * vForce * 0.55, 0.0);
      return;
    }
    float c = cos(vPlace.z), s = sin(vPlace.z);
    float e = length(vQ / vec2(0.505, 0.205));
    float hull = 1.0 - smoothstep(0.80, 1.55, e);
    float behind = 0.34 - vQ.x;
    float side = sign(vQ.y);
    float arm = abs(vQ.y) - 0.095 - 0.27 * behind;
    float fade = smoothstep(0.0, 0.12, behind) * exp(-behind * 1.15) * smoothstep(0.90, 0.60, abs(vQ.y)) * smoothstep(-2.75, -2.0, vQ.x);
    float v = exp(-arm * arm * 130.0) * cos(arm * 46.0) * fade;
    float tail = exp(-vQ.y * vQ.y * 70.0) * cos(behind * 23.0) * smoothstep(0.75, 1.1, behind) * exp(-behind * 1.4);
    vec2 g = (vec2(0.27, side) * v * 0.34 + vec2(1.0, 0.0) * tail * 0.20) * vPlace.w;
    gl_FragColor = vec4(c * g.x - s * g.y, s * g.x + c * g.y, 0.0, hull);
  }
`;

/** Fine lines that lie on the water */
export const LINE_VERTEX = /* glsl */ `
  attribute vec4 iEnds;
  attribute vec4 iInk;
  attribute float iWide;   // in pixels; below 0 for a dotted line
  uniform float uPixel;
  varying vec4 vInk;
  varying vec3 vRun;
  void main() {
    vec2 a = iEnds.xy, d = iEnds.zw - a;
    float span = max(length(d), 1e-5);
    d /= span;
    float w = (abs(iWide) * 0.5 + 1.0) * uPixel;
    vec2 p = a + d * (position.x * 0.5 + 0.5) * span + d * position.x * w + vec2(-d.y, d.x) * position.y * w;
    vInk = iInk;
    vRun = vec3((position.x * 0.5 + 0.5) * span / uPixel, position.y * (abs(iWide) * 0.5 + 1.0), iWide);
    gl_Position = projectionMatrix * viewMatrix * vec4(p.x, 0.004, p.y, 1.0);
  }
`;
export const LINE_FRAGMENT = /* glsl */ `
  varying vec4 vInk;
  varying vec3 vRun;
  void main() {
    float edge = 1.0 - smoothstep(abs(vRun.z) * 0.5 - 0.5, abs(vRun.z) * 0.5 + 0.5, abs(vRun.y));
    if (vRun.z < 0.0) edge *= 1.0 - smoothstep(2.5, 3.5, abs(mod(vRun.x, 9.0) - 4.5));
    float a = vInk.a * edge;
    gl_FragColor = vec4(vInk.rgb * a, a);
  }
`;

/** Morning light on the water between what a buyer would pay and what a seller would take */
export const GAIN_VERTEX = /* glsl */ `
  attribute vec4 iBox;     // left, top, right, bottom
  attribute vec4 iInk;
  varying vec2 vP;
  varying vec4 vBox;
  varying vec4 vInk;
  void main() {
    vP = mix(iBox.xy, iBox.zw, position.xy * 0.5 + 0.5);
    vBox = iBox; vInk = iInk;
    gl_Position = projectionMatrix * viewMatrix * vec4(vP.x, 0.002, vP.y, 1.0);
  }
`;
export const GAIN_FRAGMENT = /* glsl */ `
  uniform sampler2D uNet;
  varying vec2 vP;
  varying vec4 vBox;       // left, limit, right, price
  varying vec4 vInk;
  uniform float uTime;
  uniform float uPixel;
  float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  void main() {
    float a = texture2D(uNet, vP * 0.170 + vec2(0.011, 0.006) * uTime).r;
    float b = texture2D(uNet, vec2(vP.x * 0.8 + vP.y * 0.6, vP.y * 0.8 - vP.x * 0.6) * 0.215 + vec2(-0.009, 0.010) * uTime + 0.37).r;
    float lines = 0.5 * (a + b);
    lines *= lines;
    float low = min(vBox.y, vBox.w), high = max(vBox.y, vBox.w), tall = high - low;
    float inside = min(vP.y - low, high - vP.y);
    float edge = smoothstep(0.0, 1.5 * uPixel, inside);
    vec3 c = vInk.rgb * (0.12 + 0.13 * lines);
    float cover = 0.24;
    // The exact limit is a brighter line that fades inwards
    float rim = abs(vP.y - vBox.y);
    c += vInk.rgb * (0.55 * exp(-rim / 0.030) + 0.20 * exp(-rim / 0.16));
    // Petals that float in it, each one wholly inside its own step
    const float CELL = 0.25;
    float down = abs(vP.y - vBox.w), side = vBox.y > vBox.w ? 1.0 : -1.0;
    vec2 g = vec2(vP.x - vBox.x, down) / CELL;
    vec2 id = floor(g);
    vec2 key = id + vec2(floor(vBox.x * 4.0 + 0.5) + 80.0, side * 40.0);
    float r = hash(key), r2 = hash(key + 17.0);
    vec2 mid = 0.5 + 0.16 * vec2(sin(uTime * 0.5 + r * 40.0), cos(uTime * 0.4 + r2 * 40.0));
    vec2 q = (g - id - mid) * CELL;
    float w = r2 * 6.283 + 0.4 * sin(uTime * 0.35 + r * 20.0);
    q = vec2(cos(w) * q.x + sin(w) * q.y, -sin(w) * q.x + cos(w) * q.y);
    float size = 0.052 + 0.030 * r2;
    float t = q.x / size;
    float petal = abs(q.y) - size * 0.50 * sqrt(max(0.0, 1.0 - t * t)) * (0.80 + 0.35 * t);
    float room = smoothstep(0.0, 0.06, tall - (id.y + 1.0) * CELL);
    float on = step(r, 0.46) * room * (1.0 - smoothstep(-uPixel, uPixel * 0.6, petal)) * step(abs(t), 1.0);
    vec3 leaf = mix(vInk.rgb, vec3(1.0, 0.95, 0.88), 0.30 + 0.35 * smoothstep(-0.2, 1.0, t)) * (0.62 + 0.25 * smoothstep(-size * 0.5, 0.0, -abs(q.y)));
    c = mix(c, leaf, on);
    cover = mix(cover, 1.0, on);
    float k = vInk.a * edge;
    gl_FragColor = vec4(c * k, cover * k);
  }
`;
