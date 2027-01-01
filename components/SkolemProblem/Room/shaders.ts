/** Colours are linear light throughout. The sea is the plane y = 0 and one unit is a metre. */

/** Towards the sun */
const SUN = [-0.42, 0.84, -0.22];

/** Shared by everything that is drawn: where the water begins, its colour, the sky, the sun */
const COMMON = /* glsl */ `
  const vec3 SUN = normalize(vec3(${SUN.join(', ')}));
  const vec3 SUNLIGHT = vec3(3.05, 2.85, 2.50);
  uniform float uTime;
  uniform vec2 uFlow;          // how far the water has run past
  uniform float uSplit;        // how far in front of the eye the water meets the glass we look through
  uniform sampler2D uWaves;
  uniform sampler2D uNet;
  float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  // How high above the water this line of sight starts
  float startOf(vec3 d) {
    float flat_ = max(length(d.xz), 0.25);
    float a = atan(d.x, -d.z);
    float lap = sin(a * 17.0 + uTime * 1.10) * 0.0042 + sin(a * 41.0 - uTime * 1.70) * 0.0022 + sin(a * 97.0 + uTime * 2.6) * 0.0009;
    return cameraPosition.y + uSplit * (d.y / flat_ + lap);
  }
  // Water seen along d, from just under the surface
  vec3 depths(vec3 d) {
    float down = clamp(-d.y, 0.0, 1.0);
    vec3 c = mix(vec3(0.020, 0.335, 0.480), vec3(0.008, 0.155, 0.345), smoothstep(0.0, 0.20, down));
    c = mix(c, vec3(0.003, 0.040, 0.130), smoothstep(0.12, 0.62, down));
    c = mix(c, vec3(0.085, 0.560, 0.640), smoothstep(0.0, 0.45, d.y));
    float s = max(dot(normalize(d.xz + 1e-5), normalize(SUN.xz)), 0.0);
    return c * (1.0 + 0.55 * pow(s, 3.0) * exp(-down * 4.0));
  }
  vec3 fairSky(vec3 d) {
    float up = max(d.y, 0.0);
    vec3 c = mix(vec3(0.50, 0.74, 0.93), vec3(0.135, 0.370, 0.740), smoothstep(0.0, 0.22, up));
    c = mix(c, vec3(0.030, 0.125, 0.430), smoothstep(0.10, 0.75, up));
    float s = max(dot(d, SUN), 0.0);
    return c + vec3(1.0, 0.93, 0.80) * (0.16 * pow(s, 6.0) + 0.5 * pow(s, 60.0));
  }
  // What is left of a colour after it has come through so much water
  vec3 through(vec3 c, float far, vec3 d) {
    vec3 keep = exp(-far * vec3(0.0200, 0.0056, 0.0044));
    return mix(depths(d), c, keep);
  }
  float net(vec3 p, float soft) {
    vec2 q = (p.xz + uFlow - SUN.xz / SUN.y * p.y) * 0.290;
    float a = textureLod(uNet, q + uTime * vec2(0.010, 0.006), soft).r;
    float b = textureLod(uNet, q * 1.37 + 0.37 - uTime * vec2(0.008, 0.011), soft).r;
    return 0.7 * max(a, b) + 0.5 * min(a, b);
  }
`;

const LAND = /* glsl */ `
  float heap(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 6; i++) { s += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 5.3; a *= 0.5; } return s; }
  // Small fair weather clouds, flat below and heaped above, low over the horizon
  vec4 clouds(vec3 d) {
    float up = d.y / max(length(d.xz), 0.05);
    if (up < 0.004 || up > 0.34) return vec4(0.0);
    float a = atan(d.x, -d.z) + uTime * 0.0006;
    float total = 0.0;
    vec3 c = vec3(0.0);
    for (int layer = 0; layer < 2; layer++) {
      float l = float(layer);
      float base = 0.026 + 0.058 * l;                       // the height of the flat undersides
      float tall = 0.050 + 0.085 * l;
      float h = (up - base) / tall;
      if (h < -0.15 || h > 1.25) continue;
      vec2 p = vec2(a * (11.0 - 5.0 * l) + l * 17.0, up * (17.0 - 7.0 * l));
      float where_ = smoothstep(0.44, 0.74, noise(vec2(a * (4.6 - 1.8 * l) + 3.0 + l * 9.0, l * 7.0)));
      float puff = heap(p * 1.7);
      float body = where_ * (1.12 - 0.95 * max(h, 0.0)) + (puff - 0.5) * 1.75 - 0.30;
      float thick = smoothstep(0.05, 0.24, body) * smoothstep(-0.13, 0.08, h + (puff - 0.5) * 0.12);
      float lit = clamp(0.5 + 2.2 * (puff - heap(p * 1.7 + vec2(0.13, 0.17))) + 0.45 * h, 0.0, 1.0);
      vec3 colour = mix(vec3(0.46, 0.61, 0.78), vec3(1.18, 1.16, 1.10), lit);
      colour = mix(colour, vec3(0.62, 0.80, 0.94), 0.34 - 0.18 * l);
      float w = thick * (0.84 + 0.08 * l) * (1.0 - total);
      c += colour * w; total += w;
    }
    return vec4(c, total);
  }
  // One green island, far off
  vec4 island(vec3 d) {
    float up = d.y / max(length(d.xz), 0.05);
    float a = atan(d.x, -d.z) - uIsland;
    if (abs(a) > 0.17 || up > 0.06 || up < -0.002) return vec4(0.0);
    float s = a / 0.155;
    float hill = 0.034 * exp(-pow((s + 0.12) * 2.5, 2.0)) + 0.020 * exp(-pow((s - 0.38) * 3.6, 2.0)) + 0.008 * (1.0 - s * s);
    float top = hill * (0.94 + 0.10 * noise(vec2(a * 260.0, 2.0))) + 0.0016 * noise(vec2(a * 900.0, 5.0));
    float soft = fwidth(up) + 1e-5;
    float in_ = smoothstep(-soft, soft, min(top - up, 1.0)) * smoothstep(1.0, 0.985, abs(s));
    float fold = noise(vec2(a * 120.0 + up * 190.0, up * 260.0));
    float fold2 = noise(vec2(a * 420.0 - up * 300.0, up * 700.0));
    vec3 c = mix(vec3(0.030, 0.125, 0.055), vec3(0.150, 0.300, 0.080), smoothstep(0.25, 0.80, fold * 0.7 + fold2 * 0.3));
    c = mix(c, vec3(0.92, 0.84, 0.64), 1.0 - smoothstep(0.0009, 0.0019, up + 0.0008 * fold));
    return vec4(mix(c, vec3(0.42, 0.66, 0.86), 0.38), in_);
  }
`;

/** Sky and deep water, on a box round the eye */
export const FAR_VERTEX = /* glsl */ `
  varying vec3 vWay;
  void main() {
    vWay = position;
    gl_Position = projectionMatrix * viewMatrix * vec4(position * 10.0 + cameraPosition, 1.0);
    gl_Position.z = gl_Position.w * 0.99999;
  }
`;

export const FAR_FRAGMENT = /* glsl */ `
  varying vec3 vWay;
  uniform float uIsland;
  ${COMMON}
  ${LAND}
  void main() {
    vec3 d = normalize(vWay);
    vec3 c;
    if (d.y > 0.0 && startOf(d) > 0.0) {
      c = fairSky(d);
      vec4 w = clouds(d);
      c = mix(c, w.rgb / max(w.a, 1e-3), w.a);
      vec4 land = island(d);
      c = mix(c, land.rgb, land.a);
      // Haze where the sea meets the sky
      c = mix(c, vec3(0.60, 0.80, 0.94), 0.55 * exp(-max(d.y, 0.0) * 60.0) * (1.0 - 0.7 * land.a));
    } else {
      bool wet = startOf(d) < 0.0;
      // From the air, a line of sight bends down as it goes in
      vec3 w = wet ? d : normalize(vec3(d.x * 0.75, min(-sqrt(max(0.0, 1.0 - 0.5625 * (1.0 - d.y * d.y))), 0.0) * 0.55, d.z * 0.75));
      c = depths(w);
      if (!wet) c = mix(c * vec3(1.0, 1.25, 1.15) + vec3(0.0, 0.035, 0.040), vec3(0.50, 0.73, 0.89), exp(min(d.y, 0.0) * 380.0));
      if (wet) {
        // Shafts of light, which all seem to come down from where the sun is
        vec3 s = normalize(vec3(SUN.x * 0.75, 0.86, SUN.z * 0.75));
        vec3 a = normalize(cross(s, vec3(0.0, 0.0, 1.0))), b = cross(s, a);
        float turn = atan(dot(d, a), dot(d, b));
        float ray = noise(vec2(turn * 15.0 + uTime * 0.10, 1.0 + uTime * 0.05)) * 0.6 + noise(vec2(turn * 38.0 - uTime * 0.16, 7.0)) * 0.4;
        ray = smoothstep(0.46, 0.92, ray);
        c += vec3(0.045, 0.200, 0.215) * ray * exp(-max(-d.y, 0.0) * 4.2) * smoothstep(0.0, 0.06, -d.y);
      }
    }
    gl_FragColor = vec4(c, 1.0);
  }
`;

/** The face of the sea, from above or below */
export const SEA_VERTEX = /* glsl */ `
  varying vec3 vAt;
  uniform float uTime;
  uniform vec2 uFlow;
  void main() {
    vec3 p = position;
    p.xz += cameraPosition.xz;
    float far = length(position.xz);
    vec2 q = p.xz + uFlow;
    float calm_ = 1.0 - smoothstep(6.0, 90.0, far);
    p.y = calm_ * (0.026 * sin(dot(q, vec2(0.9, 0.5)) + uTime * 1.2) + 0.018 * sin(dot(q, vec2(-0.7, 1.6)) + uTime * 1.7) + 0.011 * sin(dot(q, vec2(2.3, 1.1)) - uTime * 2.1));
    vAt = p;
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
  }
`;

export const SEA_FRAGMENT = /* glsl */ `
  varying vec3 vAt;
  uniform float uSoft;         // how large a pixel is, seen from the eye, in radians
  ${COMMON}
  vec3 tilt(vec2 q, float far) {
    vec2 a = texture2D(uWaves, q * 0.046 + uTime * vec2(0.010, 0.014)).xy;
    vec2 b = texture2D(uWaves, q.yx * vec2(0.151, -0.149) + uTime * vec2(-0.021, 0.017)).xy;
    vec2 c = texture2D(uWaves, q * 0.57 + uTime * vec2(0.05, -0.04)).xy;
    vec2 s = a * 0.060 + b.yx * vec2(-1.0, 1.0) * 0.070 + c * 0.055;
    return normalize(vec3(-s.x, 1.0, -s.y));
  }
  void main() {
    vec3 to = vAt - cameraPosition;
    float far = length(to);
    vec3 d = to / far;
    float start = startOf(d);
    bool under = cameraPosition.y < vAt.y;
    if (under != (start < 0.0)) discard;
    vec3 n = tilt(vAt.xz + uFlow, far);
    if (under) {
      // From below, a round window on the sky overhead, and a mirror beyond it
      vec3 m = vec3(-n.x * 1.8, -1.0, -n.z * 1.8);
      m = normalize(m);
      float c = clamp(-dot(d, m), 0.0, 1.0);
      float k = 1.0 - 1.77 * (1.0 - c * c);
      vec3 deep = depths(reflect(d, m)) * 1.12 + vec3(0.004, 0.030, 0.034);
      vec3 col = deep;
      if (k > 0.0) {
        vec3 r = normalize(1.33 * d + (1.33 * c - sqrt(k)) * m);
        float let_ = 1.0 - pow(1.0 - sqrt(k), 5.0);
        col = mix(deep, fairSky(vec3(r.x, abs(r.y), r.z)) * vec3(0.72, 1.0, 1.0) * 1.25, let_ * 0.92);
      }
      col += vec3(0.10, 0.34, 0.34) * smoothstep(0.55, 1.6, net(vAt, 1.0));
      gl_FragColor = vec4(through(col, far * 0.8, d), 0.93);
      return;
    }
    vec3 V = -d;
    float face = clamp(dot(n, V), 0.0, 1.0);
    float ruffle = clamp(0.06 + far * 0.0004, 0.06, 0.20);
    float mirror = 0.02 + 0.98 * pow(1.0 - clamp(face + ruffle, 0.0, 1.0), 5.0);
    mirror = min(mirror, 0.46);
    vec3 r = reflect(d, n);
    r.y = abs(r.y) + 0.05;
    vec3 sky = fairSky(normalize(r));
    // The sun, broken up by small waves that stand at the right angle
    vec3 h = normalize(SUN + V);
    vec3 fine = normalize(n + vec3((hash(floor((vAt.xz + uFlow) * 9.0)) - 0.5) * 0.10, 0.0, (hash(floor((vAt.zx + uFlow.yx) * 9.0) + 3.0) - 0.5) * 0.10) * exp(-far * 0.03));
    float spark = pow(max(dot(fine, h), 0.0), 900.0) * 16.0 + pow(max(dot(n, h), 0.0), 130.0) * 0.9;
    vec2 cell = (vAt.xz + uFlow) * 1.6;
    float wink = step(0.975, hash(floor(cell))) * pow(0.5 + 0.5 * sin(uTime * 5.0 + 40.0 * hash(floor(cell) + 9.0)), 14.0);
    vec2 inCell = fract(cell) - 0.5;
    wink *= exp(-dot(inCell, inCell) * 60.0) * exp(-far * 0.02);
    // Towards the sun, far water is all small flashes
    float across = atan(d.x, -d.z), toSun = across - atan(SUN.x, -SUN.z);
    vec2 grid = vec2(across * 620.0, log(far) * 90.0);
    vec2 id = floor(grid);
    float glitter = step(0.90 - 0.28 * exp(-toSun * toSun * 5.0), hash(id)) * pow(0.5 + 0.5 * sin(uTime * (3.0 + 5.0 * hash(id + 4.0)) + 50.0 * hash(id + 2.0)), 10.0);
    vec2 g = fract(grid) - 0.5;
    glitter *= exp(-dot(g, g) * vec2(9.0, 30.0).x) * (0.10 + 1.3 * exp(-toSun * toSun * 3.2)) * smoothstep(16.0, 60.0, far) * exp(-far * 0.0016);
    // Light that has come up through the thin tops of the waves
    float crest = texture2D(uWaves, (vAt.xz + uFlow) * 0.046 + uTime * vec2(0.010, 0.014)).z;
    vec3 green = vec3(0.020, 0.300, 0.330) * (0.16 + 0.13 * clamp(crest, -1.0, 2.0)) * (0.35 + 0.65 * (1.0 - face));
    vec3 light = sky * mirror * 0.92 + green + SUNLIGHT * (min(spark, 2.2) * 0.34 + wink * 0.8 + glitter);
    float cover = clamp(mirror + 0.06 + 0.08 * clamp(crest, 0.0, 1.0), 0.0, 1.0);
    // Far away it pales into the haze
    float haze = 1.0 - exp(-far * 0.00042);
    light = mix(light, vec3(0.44, 0.68, 0.86) * (1.0), haze * 0.75);
    cover = mix(cover, 1.0, haze * 0.75);
    // A thin line of pixels at the glass
    float line = smoothstep(0.0, uSoft * uSplit * 2.0, start);
    gl_FragColor = vec4(light, cover) * line;
  }
`;

/** Where the water meets the glass we look through: a bright thread with a dark one under it */
export const GLASS_FRAGMENT = /* glsl */ `
  varying vec3 vWay;
  uniform float uSoft;
  ${COMMON}
  void main() {
    vec3 d = normalize(vWay);
    float y = startOf(d) / (uSplit * uSoft);       // in pixels
    if (abs(y) > 26.0) discard;
    float bright = exp(-pow((y - 0.4) / 1.25, 2.0));
    float dark = exp(-pow((y + 3.4) / 2.6, 2.0));
    float glow = exp(-pow((y + 9.0) / 7.0, 2.0));
    vec3 c = vec3(0.86, 0.98, 1.0) * bright * 0.95 + vec3(0.06, 0.34, 0.38) * glow * 0.30;
    gl_FragColor = vec4(c, clamp(bright * 0.8 + dark * 0.38, 0.0, 1.0));
  }
`;

/** Dolphins. iPlace: where its middle is, and its size. iTurn: pitch, heading, roll, how far its back is arched. iSelf: the beat of its tail, and how strong, its tint, and a number of its own. */
export const DOLPHIN_VERTEX = /* glsl */ `
  attribute vec3 aCo;
  attribute vec4 iPlace;
  attribute vec4 iTurn;
  attribute vec4 iSelf;
  varying vec3 vAt;
  varying vec3 vNormal;
  varying vec3 vCo;
  varying vec3 vLocal;
  varying vec2 vSelf;
  void main() {
    vec3 p = position, n = normal;
    // Every animal is a little slimmer or stouter than the next
    p.yz *= 0.95 + 0.11 * iSelf.w;
    vLocal = position;
    // The flippers move a little by themselves
    if (aCo.z > 1.5 && aCo.z < 2.5) { float a = aCo.y * (0.22 * sin(iSelf.x * 0.5 + iSelf.w * 9.0) + 0.16 * (iSelf.w - 0.5)); p.y += a * 0.30; p.x -= abs(a) * 0.1; }
    // The flukes tilt against the stroke of the tail
    if (aCo.z > 2.5 && aCo.z < 3.5) {
      float a = (0.42 * cos(iSelf.x - 2.4) + 0.5 * (iSelf.w - 0.5)) * (iSelf.y > 0.07 ? 0.8 : 1.0), c = cos(a), s = sin(a);
      vec2 q = vec2(p.x + 1.10, p.y);
      p.x = -1.10 + c * q.x - s * q.y; p.y = s * q.x + c * q.y;
      n.xy = vec2(c * n.x - s * n.y, s * n.x + c * n.y);
    }
    // Arch the spine, then send the swimming wave down it
    float k = iTurn.w;
    float back = clamp((0.55 - p.x) / 1.8, 0.0, 1.1);
    float w = iSelf.y * back * back;
    float wave = w * sin(iSelf.x + p.x * 1.9);
    float lean = w * 1.9 * cos(iSelf.x + p.x * 1.9) - iSelf.y * 2.0 * back / 1.8 * sin(iSelf.x + p.x * 1.9);
    float a = k * p.x + 1e-5;
    float kk = abs(k) < 1e-3 ? 1e-3 : k;
    vec2 spine = vec2(sin(kk * p.x) / kk, -(1.0 - cos(kk * p.x)) / kk + wave);
    float t = -kk * p.x + atan(lean);
    vec2 up = vec2(-sin(t), cos(t)), on = vec2(cos(t), sin(t));
    p.xy = spine + up * p.y;
    n.xy = on * n.x + up * n.y;
    p *= iPlace.w;
    float c = cos(iTurn.z), s = sin(iTurn.z);
    p.yz = vec2(c * p.y - s * p.z, s * p.y + c * p.z); n.yz = vec2(c * n.y - s * n.z, s * n.y + c * n.z);
    c = cos(iTurn.x); s = sin(iTurn.x);
    p.xy = vec2(c * p.x - s * p.y, s * p.x + c * p.y); n.xy = vec2(c * n.x - s * n.y, s * n.x + c * n.y);
    c = cos(iTurn.y); s = sin(iTurn.y);
    p.xz = vec2(c * p.x - s * p.z, s * p.x + c * p.z); n.xz = vec2(c * n.x - s * n.z, s * n.x + c * n.z);
    p += iPlace.xyz;
    vAt = p; vNormal = n; vCo = aCo; vSelf = iSelf.zw;
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
  }
`;

export const DOLPHIN_FRAGMENT = /* glsl */ `
  varying vec3 vAt;
  varying vec3 vNormal;
  varying vec3 vCo;
  varying vec3 vLocal;
  varying vec2 vSelf;
  ${COMMON}
  // Dark cape, grey flank, pale belly, and the marks on the head
  vec3 coat(out float gloss) {
    float t = vCo.x, h = vCo.y;
    gloss = 1.0;
    vec3 cape = mix(vec3(0.050, 0.064, 0.082), vec3(0.075, 0.088, 0.105), vSelf.x);
    vec3 flank = mix(vec3(0.225, 0.250, 0.285), vec3(0.285, 0.292, 0.312), vSelf.x);
    vec3 belly = vec3(0.86, 0.80, 0.77);
    if (vCo.z > 3.5) { gloss = 2.5; return vec3(0.006); }
    if (vCo.z > 0.5) {
      vec3 c = cape * 0.92;
      if (vCo.z > 2.5) c = mix(c, flank * 0.9, 0.25 * smoothstep(0.2, 0.9, vCo.y));
      return c;
    }
    float soft = (noise(vec2(t * 34.0 + vSelf.y * 40.0, h * 7.0)) - 0.5) * 0.14;
    // The cape dips under the fin and lifts again over the tail stock, where the flank sweeps up in a paler blaze
    float edge = 0.30 - 0.30 * exp(-pow((t - 0.36) / 0.13, 2.0)) + 0.34 * exp(-pow((t - 0.60) / 0.10, 2.0)) - 0.25 * smoothstep(0.72, 0.95, t) - 0.10 * (1.0 - smoothstep(0.06, 0.16, t));
    float low = -0.44 - 0.10 * sin(t * 9.0) - 0.45 * smoothstep(0.60, 0.80, t) + 0.16 * (1.0 - smoothstep(0.08, 0.20, t));
    vec3 c = mix(flank, cape, smoothstep(-0.16, 0.20, h - edge + soft));
    c = mix(c, flank * 1.28, 0.55 * exp(-pow((t - 0.62) / 0.11, 2.0)) * exp(-pow((h - 0.28 - soft) / 0.26, 2.0)));
    c = mix(belly, c, smoothstep(-0.17, 0.15, h - low + soft * 1.4));
    // The mouth runs back from the tip of the beak and turns up in the cheek
    float y = vLocal.y;
    float lip = -0.0535 + 0.010 * smoothstep(0.02, 0.085, t) - 0.006 * smoothstep(0.085, 0.105, t) + 0.030 * smoothstep(0.108, 0.135, t);
    float jaw = 1.0 - smoothstep(0.118, 0.160, t);
    c = mix(c, belly * 0.92, jaw * (1.0 - smoothstep(-0.004, 0.003, y - lip + 0.004)) * 0.72);
    float crease = exp(-pow((y - lip) / (0.0022 + fwidth(y) * 0.6), 2.0)) * (1.0 - smoothstep(0.126, 0.134, t)) * smoothstep(0.001, 0.008, t);
    c *= 1.0 - 0.88 * crease;
    // Dark round the eye, with a stripe towards the beak and a fainter one to the flipper
    vec2 e = vec2((t - 0.137) * 2.5, y + 0.041);
    c = mix(c, cape * 0.62, 0.78 * exp(-dot(e * vec2(20.0, 34.0), e * vec2(20.0, 34.0))));
    float stripe = exp(-pow((y + 0.040 - (0.137 - t) * 0.25) / 0.012, 2.0)) * smoothstep(0.085, 0.10, t) * (1.0 - smoothstep(0.130, 0.140, t));
    stripe = max(stripe, 0.6 * exp(-pow((y + 0.045 + (t - 0.137) * 0.55) / 0.020, 2.0)) * smoothstep(0.140, 0.155, t) * (1.0 - smoothstep(0.22, 0.27, t)));
    c = mix(c, cape * 0.8, 0.60 * stripe);
    // The fold where the forehead meets the beak, and the blowhole
    c *= 1.0 - 0.35 * exp(-pow((t - 0.0835 - 0.012 * (1.0 - h)) / 0.004, 2.0)) * smoothstep(-0.1, 0.5, h);
    vec2 b = vec2((t - 0.172) * 2.5, vLocal.z);
    float hole = exp(-pow((length(b * vec2(1.0, 0.8)) - 0.022) / 0.005, 2.0)) * step(b.x, 0.006) * step(0.5, h);
    c *= 1.0 - 0.8 * hole;
    return c;
  }
  void main() {
    vec3 to = vAt - cameraPosition;
    float far = length(to);
    vec3 d = to / far;
    vec3 V = -d;
    vec3 n = normalize(vNormal);
    if (dot(n, V) < 0.0) n = normalize(n - 1.02 * dot(n, V) * V);
    float gloss;
    vec3 base = coat(gloss);
    bool wet = vAt.y < 0.0;
    vec3 c;
    float sun = max(dot(n, SUN), 0.0);
    if (!wet) {
      // Films of water run back over the skin and break the light
      vec2 run = vec2(vCo.x * 26.0 + uTime * 1.1 + vSelf.y * 31.0, vCo.y * 15.0 + 3.0 * noise(vec2(vCo.x * 20.0, vSelf.y * 17.0)));
      float seen = 1.0 - smoothstep(0.004, 0.030, far * 0.0011);
      float s0 = noise(run), s1 = noise(run + vec2(0.35, 0.0)), s2 = noise(run + vec2(0.0, 0.35));
      vec3 side = normalize(cross(n, vec3(0.0, 1.0, 0.02)));
      vec3 m = normalize(n + (side * (s1 - s0) + cross(side, n) * (s2 - s0)) * 0.34 * seen);
      float half_ = 0.5 + 0.5 * n.y;
      vec3 about = mix(vec3(0.330, 0.520, 0.570), vec3(0.36, 0.52, 0.78), half_);
      // Near the sea the light thrown up by it ripples over the belly
      about += vec3(0.50, 0.62, 0.56) * smoothstep(0.35, 1.7, net(vec3(vAt.x, -vAt.y, vAt.z), 2.0)) * max(-n.y, 0.0) * exp(-vAt.y * 0.5);
      c = base * (SUNLIGHT * sun + about);
      vec3 r = reflect(d, m);
      float glance = 0.055 + 0.945 * pow(1.0 - clamp(dot(m, V), 0.0, 1.0), 5.0);
      vec3 mirrored = r.y > 0.0 ? fairSky(r) : mix(vec3(0.030, 0.25, 0.34), vec3(0.44, 0.70, 0.88), exp(r.y * 7.0));
      c += mirrored * glance * 1.15 * min(gloss, 1.0);
      float hit = max(dot(r, SUN), 0.0);
      c += SUNLIGHT * gloss * (pow(hit, 420.0) * 4.5 + pow(hit, 60.0) * 0.60 + pow(hit, 9.0) * 0.090);
      if (startOf(d) < 0.0) { float part = -cameraPosition.y / max(vAt.y - cameraPosition.y, 1e-3); c = through(c, far * clamp(part, 0.0, 1.0), d); }
      else c = mix(c, vec3(0.50, 0.72, 0.90), 1.0 - exp(-far * 0.0011));
    } else {
      float deep = -vAt.y;
      vec3 left = exp(-deep * vec3(0.30, 0.060, 0.040));
      float dance = net(vAt, 0.3 + deep * 0.15);
      float up = smoothstep(-0.25, 0.9, n.y);
      vec3 about = mix(vec3(0.010, 0.120, 0.230), vec3(0.150, 0.620, 0.720), 0.5 + 0.5 * n.y);
      c = base * (SUNLIGHT * vec3(0.72, 0.95, 0.92) * left * (sun * 0.40 + up * (0.10 + 4.2 * smoothstep(0.75, 2.3, dance))) + about * 0.95);
      // Light from the water all round catches the edges
      c += vec3(0.020, 0.170, 0.200) * pow(1.0 - clamp(dot(n, V), 0.0, 1.0), 3.0) * (0.6 + 0.4 * n.y);
      float part = startOf(d) < 0.0 ? 1.0 : deep / max(cameraPosition.y + deep, 1e-3);
      c = through(c, far * clamp(part, 0.0, 1.0), d);
    }
    gl_FragColor = vec4(c, 1.0);
  }
`;

/** Rings of light on the water, one at each zero. iRing: where, and how bright. */
export const RING_VERTEX = /* glsl */ `
  attribute vec4 iRing;
  uniform float uSoft;
  varying vec2 vUv;
  varying float vBright;
  varying float vKind;
  varying vec3 vAt;
  void main() {
    vUv = position.xy;
    vKind = position.z;
    float far = distance(cameraPosition, iRing.xyz);
    vec3 p = iRing.xyz;
    vBright = iRing.w;
    if (vKind < 0.5) {
      // Never thinner than can be seen
      float wide = max(2.3, far * uSoft * 9.0);
      p += vec3(position.x * wide, 0.035, position.y * wide);
      vAt = p;
      gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
    } else {
      float size = max(0.75, far * uSoft * 15.0);
      vec4 q = viewMatrix * vec4(p + vec3(0.0, 0.10, 0.0), 1.0);
      q.xy += position.xy * size;
      q.z += 1.3;
      vAt = p;
      vBright *= smoothstep(14.0, 40.0, far);
      gl_Position = projectionMatrix * q;
    }
    if (vBright < 0.004) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  }
`;

export const RING_FRAGMENT = /* glsl */ `
  varying vec2 vUv;
  varying float vBright;
  varying float vKind;
  varying vec3 vAt;
  ${COMMON}
  void main() {
    float r = length(vUv);
    vec3 gold = vec3(1.55, 1.12, 0.46), white = vec3(1.9, 1.8, 1.5);
    if (vKind > 0.5) {
      float star = exp(-r * r * 46.0) * 1.3 + exp(-abs(vUv.x) * 9.0 - abs(vUv.y) * 46.0) * 0.5 + exp(-abs(vUv.y) * 7.0 - abs(vUv.x) * 46.0) * 0.7;
      star *= 1.0 - smoothstep(0.75, 1.0, r);
      gl_FragColor = vec4(mix(gold, white, exp(-r * r * 90.0)) * star * vBright, star * vBright * 0.4);
      return;
    }
    if (r > 1.0) discard;
    float w = fwidth(r);
    vec2 q = (vAt.xz + uFlow) * 1.1;
    float rough = noise(q * 3.0 + uTime) * 0.6 + noise(q * 8.0 - uTime) * 0.4;
    float c = 0.0;
    float main_ = exp(-pow((r - 0.66 + (rough - 0.5) * 0.035) / (0.020 + w), 2.0));
    for (int i = 0; i < 3; i++) {
      float a = fract(uTime * 0.16 + float(i) / 3.0);
      c += exp(-pow((r - 0.28 - 0.70 * a) / (0.012 + w), 2.0)) * (1.0 - a) * smoothstep(0.0, 0.12, a) * 0.55;
    }
    float pool = exp(-r * r * 4.5) * 0.20;
    float foam = smoothstep(0.50, 0.85, rough) * exp(-pow((r - 0.40) / 0.16, 2.0)) * 0.55;
    main_ *= 0.55 + 0.75 * rough;
    vec3 col = gold * (main_ * 1.35 + c + pool) + white * (main_ * 0.45 + foam);
    float cover = clamp(main_ * 0.55 + foam * 0.8, 0.0, 0.9);
    vec3 to = vAt - cameraPosition;
    bool below = startOf(normalize(to)) < 0.0;
    gl_FragColor = vec4(col, cover) * vBright * (below ? 0.55 : 1.0);
  }
`;

/** Drops. iSeed: numbers of its own; uFrom: where they are thrown up; uWay: the heading there, and how: 0 a fan at the surface, 1 running off a leaping dolphin, 2 a splash */
export const SPRAY_VERTEX = /* glsl */ `
  attribute float iWho;
  attribute vec4 iSeed;
  attribute vec2 iSeed2;
  uniform vec4 uFrom[SOURCES];
  uniform vec4 uWay[SOURCES];
  uniform float uTime;
  uniform float uSoft;
  varying vec2 vUv;
  varying float vSeen;
  varying float vMist;
  void main() {
    vUv = position.xy;
    vec4 iFrom = uFrom[int(iWho)], iWay = uWay[int(iWho)];
    vec3 ahead = vec3(iWay.x, 0.0, iWay.z), side = vec3(-iWay.z, 0.0, iWay.x);
    float life, age, seen = iFrom.w;
    vec3 at, v;
    float mist = step(0.90, iSeed2.x);
    if (iWay.w > 0.5 && iWay.w < 1.5) {
      // Water running off the belly and the flukes of a dolphin in the air, and left behind by it
      life = 0.55 + 0.5 * iSeed.x;
      age = fract(uTime / life + iSeed.y) * life;
      float tail = pow(iSeed.z, 0.55);
      at = iFrom.xyz + ahead * (0.35 - 1.55 * tail) + side * (iSeed.w - 0.5) * 0.24;
      at.y += -0.10 - 0.16 * (1.0 - tail) + iWay.y * (0.35 - 1.55 * tail);
      v = ahead * (-1.9 - 1.1 * iSeed2.y) + side * (iSeed.w - 0.5) * 0.7 + vec3(0.0, 0.3 * (iSeed.x - 0.3), 0.0);
      mist = 0.0;
      seen *= 0.85;
    } else {
      // A fan thrown up to both sides where the back breaks the surface
      life = iWay.w > 1.5 ? 1.5 : 0.85 + 0.55 * iSeed.x;
      age = iWay.w > 1.5 ? iWay.y : fract(uTime / life + iSeed.y) * life;
      float s = iSeed.w < 0.5 ? -1.0 : 1.0;
      float strong = 0.35 + 0.65 * sqrt(iSeed.z);
      at = iFrom.xyz + ahead * (0.75 - 1.5 * iSeed2.y) + side * s * 0.17;
      at.y = 0.0;
      v = vec3(0.0, (1.5 + 3.3 * iSeed2.x) * strong, 0.0) + side * s * (0.35 + 1.5 * iSeed.x) * strong - ahead * (0.3 + 1.5 * fract(iSeed2.x * 7.0));
      if (iWay.w > 1.5) { v.y *= 1.25; at += ahead * 0.2; }
    }
    vec3 p = at + v * age + vec3(0.0, -4.9 * age * age, 0.0);
    vec3 go = v + vec3(0.0, -9.8 * age, 0.0);
    float t = age / life;
    vSeen = seen * smoothstep(0.0, 0.05, t) * (1.0 - smoothstep(0.65, 1.0, t)) * step(0.0, p.y + 0.02);
    vMist = mist;
    float far = distance(cameraPosition, p);
    float size = mist > 0.5 ? 0.16 + 0.34 * t : 0.005 + 0.011 * iSeed.x * iSeed.x;
    float least = far * uSoft * 0.75;
    if (mist < 0.5 && size < least) { vSeen *= max(0.30, size / least); size = least; }
    vec4 q = viewMatrix * vec4(p, 1.0);
    vec2 along = (viewMatrix * vec4(go, 0.0)).xy;
    float fast = length(along);
    along = fast > 1e-3 ? along / fast : vec2(0.0, 1.0);
    float stretch = mist > 0.5 ? 1.0 : 1.0 + min(fast * 0.22, 1.7);
    q.xy += along * position.y * size * stretch + vec2(along.y, -along.x) * position.x * size;
    gl_Position = vSeen < 0.004 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * q;
  }
`;

export const SPRAY_FRAGMENT = /* glsl */ `
  varying vec2 vUv;
  varying float vSeen;
  varying float vMist;
  void main() {
    float r = dot(vUv, vUv);
    if (r > 1.0) discard;
    if (vMist > 0.5) {
      float a = (1.0 - r) * (1.0 - r) * 0.085 * vSeen;
      gl_FragColor = vec4(vec3(1.0, 1.04, 1.08) * a, a);
      return;
    }
    // A drop is bright on the side of the sun and blue on the other
    float lit = smoothstep(-0.9, 0.8, vUv.x * 0.5 + vUv.y * 0.8);
    float a = (1.0 - smoothstep(0.55, 1.0, r)) * vSeen;
    gl_FragColor = vec4(mix(vec3(0.50, 0.74, 0.90), vec3(1.75, 1.72, 1.62), lit) * a, a * 0.9);
  }
`;

/** Specks of life in the water, which show that it is clear and moving */
export const MOTE_VERTEX = /* glsl */ `
  attribute vec4 iSeed;
  uniform vec2 uFlow;
  uniform float uTime;
  uniform float uSoft;
  varying vec2 vUv;
  varying float vSeen;
  void main() {
    vUv = position.xy;
    vec3 box = vec3(22.0, 6.0, 22.0);
    vec3 p = iSeed.xyz * box;
    p.xz -= uFlow * 1.0;
    p.xz = mod(p.xz - cameraPosition.xz + 11.0, 22.0) - 11.0 + cameraPosition.xz;
    p.y = -0.15 - p.y + 0.1 * sin(uTime * 0.6 + iSeed.w * 40.0);
    float far = distance(cameraPosition, p);
    vSeen = (0.25 + 0.75 * iSeed.w) * smoothstep(1.0, 2.5, far) * (1.0 - smoothstep(6.0, 11.0, far)) * exp(p.y * 0.25);
    float size = max(0.004 + 0.006 * iSeed.w, far * uSoft * 0.7);
    vec4 q = viewMatrix * vec4(p, 1.0);
    q.xy += position.xy * size;
    gl_Position = projectionMatrix * q;
  }
`;

export const MOTE_FRAGMENT = /* glsl */ `
  varying vec2 vUv;
  varying float vSeen;
  void main() {
    float a = max(0.0, 1.0 - dot(vUv, vUv)) * vSeen * 0.22;
    gl_FragColor = vec4(vec3(0.55, 1.0, 1.0) * a, 0.0);
  }
`;
