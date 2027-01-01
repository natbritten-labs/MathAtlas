import { PIECES, PLACE_GLSL } from './place';

/** What a picture has to know of the place: noise, the plan of the four coasts, and the light of their lamps */
const COMMON = /* glsl */ `
  ${PLACE_GLSL}
  uniform float uTime;
  uniform vec3 uEye;
  uniform float uPass;        // 1 while the picture that the water mirrors is drawn
  uniform sampler2D uNoise;   // height, its two slopes, and a second height
  uniform sampler2D uPlan;    // how far out to sea (negative on land), and the height of the ground
  uniform sampler2D uGlow;    // lamplight on the ground: near and wide
  uniform vec4 uBeamAt[6];
  uniform float uBeamOn[6];
  const mat2 TURN = mat2(0.788, 0.616, -0.616, 0.788); // so that two sizes of the same noise never line up
  float coastOf(float x) { return clamp(floor(x / APART + 0.5), 0.0, 3.0); }
  /** The four plans lie in one square picture, two by two */
  vec2 onPlan(vec2 p) {
    float i = coastOf(p.x);
    vec2 q = vec2((p.x - i * APART) / APART + 0.5, (p.y - BACK) / (FRONT - BACK));
    q = clamp(q, vec2(0.0015), vec2(0.9985));
    return (q + vec2(mod(i, 2.0), floor(i * 0.5))) * 0.5;
  }
  /** Light that a beam leaves on what it passes over */
  float underBeams(vec2 p) {
    float sum = 0.0;
    for (int i = 0; i < 6; i++) {
      if (uBeamOn[i] < 0.01) continue;
      vec2 a = uBeamAt[i].xy, d = uBeamAt[i].zw - a, q = p - a;
      vec2 off = q - d * clamp(dot(q, d) / max(dot(d, d), 1e-5), 0.0, 1.0);
      sum += uBeamOn[i] * exp(-dot(off, off) * 210.0);
    }
    return sum;
  }
`;

/** The last light: low in the sky behind the hills, a little to the right */
const SKY = /* glsl */ `
  const vec3 DUSK = vec3(0.30, 0.0, -0.954);
  vec3 hazeAt(vec3 d) {
    float s = 0.5 + 0.5 * dot(normalize(d.xz + 1e-5), DUSK.xz);
    return mix(vec3(0.085, 0.125, 0.225), vec3(0.50, 0.290, 0.235), pow(s, 7.0));
  }
  vec3 sky(vec3 d) {
    float up = max(d.y, 0.0), s = 0.5 + 0.5 * dot(normalize(d.xz + 1e-5), DUSK.xz), west = pow(s, 7.0);
    vec3 c = mix(vec3(0.040, 0.105, 0.245), vec3(0.0045, 0.0125, 0.046), smoothstep(0.02, 0.62, up));
    c = mix(c, vec3(0.145, 0.190, 0.300), exp(-up * 9.5) * 0.75);
    c = mix(c, vec3(0.60, 0.270, 0.250), exp(-up * 13.0) * 0.62 * west);
    c = mix(c, vec3(1.55, 0.700, 0.245), exp(-pow(up * 15.0, 1.25)) * west);
    return c;
  }
`;

const AIR = /* glsl */ `
  /** Mist lies in the valleys and over the far water */
  vec3 air(vec3 c, vec3 p) {
    vec3 d = p - uEye;
    float far = length(d);
    d /= far;
    float fog = 1.0 - exp(-pow(far * 0.0125, 1.6));
    float drift = texture2D(uNoise, p.xz * vec2(0.045, 0.09) + vec2(uTime * 0.0035, 0.0)).r + 0.5 * texture2D(uNoise, p.xz * vec2(0.13, 0.21) - vec2(uTime * 0.005, 0.1)).r;
    float low = (0.62 * exp(-max(p.y, 0.0) * 3.0) + 0.48 * exp(-max(p.y, 0.0) * 1.15) * smoothstep(-4.8, -6.6, p.z)) * 1.25 * smoothstep(-3.0, -5.4, p.z) * smoothstep(2.5, 7.0, far);
    // Each ridge stands paler than the one in front of it
    float behind = smoothstep(-3.8, -8.6, p.z) * 0.22 * smoothstep(3.0, 9.0, far);
    fog = 1.0 - (1.0 - fog) * (1.0 - behind) * (1.0 - clamp(low * (0.62 + 0.55 * drift), 0.0, 0.92));
    vec3 haze = hazeAt(d);
    return mix(c, mix(haze, vec3(0.072, 0.122, 0.225), 0.74), fog);
  }
`;

export const SKY_VERTEX = /* glsl */ `
  varying vec3 vFar;
  uniform mat4 uUnproject;
  void main() {
    vec4 far = uUnproject * vec4(position.xy, 1.0, 1.0);
    vFar = far.xyz / far.w;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;
export const SKY_FRAGMENT = /* glsl */ `
  varying vec3 vFar;
  uniform sampler2D uNoise;
  uniform float uTime;
  ${SKY}
  void main() {
    vec3 d = normalize(vFar);
    d.y = abs(d.y) + 1e-4;
    vec3 c = sky(d);
    float a = atan(d.x, -d.z), up = d.y / length(d.xz);
    float s = 0.5 + 0.5 * dot(normalize(d.xz), DUSK.xz), west = pow(s, 5.0);
    // Long thin clouds, lit from below where the sun went down
    for (int k = 0; k < 3; k++) {
      float f = float(k);
      vec2 q = vec2(a * (0.42 + 0.16 * f) + 0.37 * f + uTime * 0.00035 * (1.0 + f), up * (2.6 + 1.7 * f) + 0.21 * f + 0.10 * a);
      float n = texture2D(uNoise, q).r + 0.45 * texture2D(uNoise, q * vec2(2.7, 2.3) + 0.3).r + 0.2 * texture2D(uNoise, q * vec2(7.0, 5.0)).a;
      float body = smoothstep(0.06, 0.62, n) * smoothstep(0.03, 0.10, up) * smoothstep(0.62, 0.22, up);
      float under = texture2D(uNoise, q - vec2(0.0, 0.05)).r + 0.45 * texture2D(uNoise, (q - vec2(0.0, 0.05)) * vec2(2.7, 2.3) + 0.3).r;
      vec3 warm = mix(vec3(0.060, 0.085, 0.165), mix(vec3(0.52, 0.190, 0.190), vec3(1.05, 0.44, 0.20), exp(-up * 7.0)), west * smoothstep(0.55, -0.15, under));
      c = mix(c, warm, body * (0.50 - 0.10 * f));
    }
    vec2 cell = floor(vec2(a, up) * 95.0);
    vec3 h = fract(sin(vec3(dot(cell, vec2(127.1, 311.7)), dot(cell, vec2(269.5, 183.3)), dot(cell, vec2(419.2, 371.9)))) * 43758.5453);
    vec2 in_ = fract(vec2(a, up) * 95.0) - 0.2 - 0.6 * h.xy;
    c += vec3(0.75, 0.85, 1.0) * step(0.955, h.z) * exp(-dot(in_, in_) * 260.0) * smoothstep(0.20, 0.5, up) * (0.25 + 0.5 * h.x);
    gl_FragColor = vec4(c, 1.0);
  }
`;

export const FLAT_VERTEX = /* glsl */ `
  varying vec2 vAt;
  void main() { vAt = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;
/** The plan of one coast. The distance to the shoreline is taken to every short piece of the curve in turn. */
export const PLAN_FRAGMENT = /* glsl */ `
  precision highp float;
  ${PLACE_GLSL}
  varying vec2 vAt;
  uniform sampler2D uLine;
  uniform sampler2D uNoise;
  uniform vec4 uCubic;
  uniform vec3 uStretch; // deep, wide, middle
  uniform float uOwn;
  void main() {
    vec2 p = vec2((vAt.x - 0.5) * APART, mix(BACK, FRONT, vAt.y));
    float near = 1e9;
    for (int i = 0; i < ${PIECES}; i++) {
      vec4 s = texelFetch(uLine, ivec2(i, 0), 0);
      vec2 d = s.zw - s.xy, q = p - s.xy;
      vec2 off = q - d * clamp(dot(q, d) / max(dot(d, d), 1e-9), 0.0, 1.0);
      near = min(near, dot(off, off));
    }
    near = sqrt(near);
    float x = uStretch.z - p.y / uStretch.x, y = p.x / uStretch.y;
    float land = ((x + uCubic.y) * x + uCubic.z) * x + uCubic.w - y * y;
    float d = land > 0.0 ? -near : near;
    vec2 own = p + uOwn * 7.3;
    vec4 n1 = texture2D(uNoise, own * 0.11), n2 = texture2D(uNoise, own * 0.31 + 0.4), n3 = texture2D(uNoise, own * 0.9);
    // The flanks of the land are scenery
    d = max(d, abs(p.x) - HALF - 0.45 * n1.r - 0.10 * n2.r);
    float t = max(-d, 0.0), h;
    if (d < 0.0) {
      float ledge = 1.0 - exp(-t / 0.045), in_ = smoothstep(0.05, 0.7, t);
      h = ledge * (0.020 + 0.016 * smoothstep(-0.3, 0.5, n2.r) + 0.012 * n3.r) + in_ * (0.012 + 0.020 * n1.r + 0.012 * n2.r);
      h = max(h, 0.008 * ledge);
      h += 0.16 * smoothstep(-2.9, -4.6, p.y) * smoothstep(0.0, 0.8, t);
    } else h = -0.34 * (1.0 - exp(-d / 0.30)) - 0.015 * n3.r * (1.0 - exp(-d / 0.1));
    gl_FragColor = vec4(d, h, n2.r, 1.0);
  }
`;
/** Lamplight on the ground, one soft round for each lamp */
export const POOL_VERTEX = /* glsl */ `
  ${PLACE_GLSL}
  attribute vec3 aSpot;  // across and along on the plan, and how bright
  varying vec2 vIn;
  varying float vOn;
  void main() {
    vIn = position.xy;
    vOn = aSpot.z;
    vec2 p = aSpot.xy + position.xy * 0.95;
    gl_Position = vec4(p.x / APART * 2.0, (p.y - BACK) / (FRONT - BACK) * 2.0 - 1.0, 0.0, 1.0);
  }
`;
export const POOL_FRAGMENT = /* glsl */ `
  varying vec2 vIn;
  varying float vOn;
  void main() {
    float r = length(vIn) * 0.95, edge = smoothstep(0.95, 0.6, r);
    gl_FragColor = vec4(vOn * edge * vec2(1.0 / (1.0 + r * r * 900.0), 0.10 / (1.0 + r * r * 60.0)), 0.0, 1.0);
  }
`;

const LAMPLIGHT = /* glsl */ `
  const vec3 WARM = vec3(1.0, 0.465, 0.135);
  /** Light from the lamps on something that faces n. It comes from where the glow grows. */
  vec3 lampsOn(vec2 p, vec3 n) {
    vec2 at = onPlan(p), e = vec2(0.0016, 0.0);
    vec2 g = texture2D(uGlow, at).rg;
    vec2 rise = vec2(texture2D(uGlow, at + e.xy).r - texture2D(uGlow, at - e.xy).r, texture2D(uGlow, at + e.yx).r - texture2D(uGlow, at - e.yx).r);
    vec3 l = normalize(vec3(rise.x, 0.35 * g.r + 0.02, rise.y));
    return WARM * (g.r * 1.5 * max(0.0, 0.2 + 0.8 * dot(n, l)) + g.g * 0.8);
  }
  const vec3 DAYLEFT = vec3(0.150, 0.232, 0.420);
  vec3 duskOn(vec3 n) {
    return DAYLEFT * (0.42 + 0.58 * n.y) + vec3(0.80, 0.37, 0.20) * pow(max(0.0, dot(n, normalize(vec3(0.74, 0.34, -0.58)))), 1.5) + vec3(0.03, 0.05, 0.10) * max(0.0, n.z);
  }
`;

export const LAND_VERTEX = /* glsl */ `
  ${COMMON}
  uniform float uCoast;
  varying vec3 vAt;
  void main() {
    vec2 p = vec2(position.x + uCoast * APART, position.y);
    vAt = vec3(p.x, texture2D(uPlan, onPlan(p)).g, p.y);
    gl_Position = projectionMatrix * viewMatrix * vec4(vAt, 1.0);
  }
`;
export const LAND_FRAGMENT = /* glsl */ `
  ${COMMON}${SKY}${AIR}${LAMPLIGHT}
  varying vec3 vAt;
  void main() {
    if (uPass > 0.5 && vAt.y < -0.002) discard;
    vec2 p = vAt.xz, at = onPlan(p), e = vec2(0.5 / 1024.0, 0.0);
    vec4 plan = texture2D(uPlan, at);
    float t = -plan.r, far = distance(uEye, vAt);
    vec2 wide = vec2(APART, FRONT - BACK) * 2.0;
    vec2 g = vec2(texture2D(uPlan, at + e.xy).g - texture2D(uPlan, at - e.xy).g, texture2D(uPlan, at + e.yx).g - texture2D(uPlan, at - e.yx).g) / (2.0 * e.x) / wide;
    // Ledges, stones and grass, finer and finer as one comes near
    vec4 n1 = texture2D(uNoise, p * 0.9), n2 = texture2D(uNoise, p * 2.7 + 0.2), n3 = texture2D(uNoise, TURN * p * 6.3 + 0.7), n4 = texture2D(uNoise, TURN * TURN * p * 19.0);
    float turf = smoothstep(0.10, 0.34, t + 0.16 * n1.r + 0.07 * n2.r);
    float sand = smoothstep(0.050, 0.012, t + 0.03 * n2.r);
    vec2 rough = n1.yz * 0.06 + n2.yz * 0.12 + n3.yz * 0.12 + n4.yz * 0.09;
    g = g * 1.15 + rough * mix(1.0, 0.35, max(turf * 0.9, sand));
    vec3 n = normalize(vec3(-g.x, 1.0, -g.y));
    vec3 stone = mix(vec3(0.20, 0.195, 0.20), vec3(0.42, 0.385, 0.34), smoothstep(-0.5, 0.7, n2.a + 0.6 * n3.a)) * (1.0 + 0.5 * n4.r);
    vec3 grass = mix(vec3(0.115, 0.145, 0.085), vec3(0.235, 0.215, 0.120), smoothstep(-0.4, 0.6, n1.a + 0.5 * n3.r));
    grass = mix(grass, vec3(0.170, 0.115, 0.135), 0.55 * smoothstep(0.15, 0.55, n1.r + 0.4 * n2.a)); // heather
    vec3 body = mix(mix(stone, vec3(0.36, 0.325, 0.275), sand), grass * (1.0 + 0.35 * n3.r + 0.3 * n4.r), turf);
    float wet = smoothstep(0.030, 0.004, t + 0.012 * n2.r);
    body *= 1.0 - 0.52 * wet;
    vec3 c = body * (duskOn(n) + lampsOn(p, n) * 2.3 + WARM * underBeams(p) * 0.55);
    // Wet sand and wet stone shine with the sky
    vec3 v = normalize(uEye - vAt), r = reflect(-v, normalize(mix(vec3(0.0, 1.0, 0.0), n, 0.5)));
    c += sky(vec3(r.x, abs(r.y), r.z)) * wet * (0.10 + 0.55 * pow(1.0 - max(dot(n, v), 0.0), 4.0));
    gl_FragColor = vec4(air(c, vAt), 1.0);
  }
`;

/** The hills. Along the crest the height is the product itself, and the ground before and behind it stays lower. */
const HILLS = /* glsl */ `
  uniform sampler2D uSkyline;  // one row for each coast
  uniform float uCounted[4];   // how far the primes are counted, 0 to 1
  uniform float uCoast;
  uniform float uTall;
  float product(float u) { 
    float x = clamp(u, 0.0, 1.0) * STEPS, i = min(floor(x), STEPS - 1.0);
    return mix(texelFetch(uSkyline, ivec2(int(i), int(uCoast + 0.5)), 0).r, texelFetch(uSkyline, ivec2(int(i) + 1, int(uCoast + 0.5)), 0).r, x - i) * uTall;
  }
  /** How far it has come, and how the range falls away at its two ends */
  float skyline(float u, float reach) {
    float past = max(-u, u - reach) * 2.0 * SPAN;
    float h = product(min(u, reach));
    return past <= 0.0 ? h : h * exp(-past * past * 1.35);
  }
  float hill(vec2 p, float reach) {
    float u = (p.x - uCoast * APART) / (2.0 * SPAN) + 0.5, t = (FOOT - p.y) / (FOOT - CREST);
    if (t <= 0.0) return 0.0;
    float top = (skyline(u, reach) - 0.14) * smoothstep(-0.06, 0.0, reach);
    if (t > 1.0) { float s = (t - 1.0) * 3.2; return top * exp(-s * s * 1.5); }
    vec2 q = vec2(p.x, p.y * 0.55) + uCoast * 3.1;
    vec4 n1 = texture2D(uNoise, q * vec2(0.105, 0.075)), n2 = texture2D(uNoise, q * vec2(0.30, 0.20) + 0.3);
    // Spurs run down from the crest, with hollows between them, and two lower ridges stand in front
    float spur = 1.0 - min(1.0, abs(n1.r * 2.0 + 0.6 * n2.r)), free = 1.0 - t;
    float body = pow(t, 2.3) * (1.0 - min(1.0, 3.2 * free) * (0.58 - 0.58 * spur * spur)) + 0.20 * spur * t * free;
    float a = (t - 0.24 - 0.10 * n1.a) / 0.11, b = (t - 0.60 - 0.09 * n1.r) / 0.12;
    float first = 0.20 * (0.75 + 0.75 * texture2D(uNoise, vec2(p.x * 0.085 + uCoast * 0.37, 0.13)).r + 0.15 * n2.a) * exp(-a * a);
    float second = 0.50 * (0.84 + 0.50 * texture2D(uNoise, vec2(p.x * 0.07 + uCoast * 0.61, 0.57)).r + 0.14 * n2.r) * exp(-b * b);
    return max(top, 0.0) * max(body, max(first, second));
  }
`;
export const HILL_VERTEX = /* glsl */ `
  ${COMMON}${HILLS}
  varying vec3 vAt;
  varying float vTop;
  void main() {
    vec2 p = vec2(position.x + uCoast * APART, position.y);
    float reach = uCounted[int(uCoast + 0.5)];
    vTop = hill(p, reach);
    vAt = vec3(p.x, texture2D(uPlan, onPlan(p)).g + vTop - 0.004, p.y);
    // On the crest the height is exact
    if (abs(p.y - CREST) < 1e-3 && vTop > 0.05) vAt.y = vTop + 0.14;
    gl_Position = projectionMatrix * viewMatrix * vec4(vAt, 1.0);
  }
`;
export const HILL_FRAGMENT = /* glsl */ `
  ${COMMON}${SKY}${AIR}${LAMPLIGHT}${HILLS}
  varying vec3 vAt;
  varying float vTop;
  void main() {
    if (uPass > 0.5 && vAt.y < -0.002) discard;
    vec2 p = vAt.xz;
    float reach = uCounted[int(uCoast + 0.5)], e = 0.03;
    vec2 g = vec2(hill(p + vec2(e, 0.0), reach) - hill(p - vec2(e, 0.0), reach), hill(p + vec2(0.0, e), reach) - hill(p - vec2(0.0, e), reach)) / (2.0 * e);
    vec4 n1 = texture2D(uNoise, p * vec2(0.55, 0.40)), n2 = texture2D(uNoise, p * vec2(1.9, 1.3) + 0.3), n3 = texture2D(uNoise, p * vec2(6.1, 4.0));
    float steep = smoothstep(0.3, 1.0, length(g));
    g += (n1.yz * 0.14 + n2.yz * 0.15 + n3.yz * 0.08) * (0.5 + steep);
    vec3 n = normalize(vec3(-g.x, 1.0, -g.y));
    vec3 body = mix(vec3(0.085, 0.108, 0.078), vec3(0.180, 0.150, 0.110), smoothstep(-0.4, 0.6, n1.a + 0.5 * n2.r));
    body = mix(body, vec3(0.140, 0.095, 0.110), 0.4 * smoothstep(0.1, 0.5, n1.r + 0.3 * n3.a));
    body = mix(body, vec3(0.235, 0.225, 0.225) * (1.0 + 0.4 * n3.r), steep * smoothstep(-0.1, 0.4, n2.r + n1.a));
    vec3 c = body * (duskOn(n) * 1.05 + lampsOn(p, n));
    gl_FragColor = vec4(air(c, vAt), 1.0);
  }
`;

/** The same small waves for the water and for the lamps that it mirrors */
const WAVES = /* glsl */ `
  vec2 waves(vec2 p) {
    float calm = 0.55 + 0.55 * texture2D(uNoise, p * 0.06 + vec2(uTime * 0.002, 0.0)).r;
    vec2 g = texture2D(uNoise, p * vec2(0.33, 0.52) + uTime * vec2(0.006, 0.011)).yz * 0.0075;
    g += texture2D(uNoise, p * vec2(0.95, 1.5) + uTime * vec2(-0.016, 0.021)).yz * 0.0065;
    g += texture2D(uNoise, p * vec2(2.7, 4.3) + uTime * vec2(0.040, 0.050)).yz * 0.0060 * calm;
    g += texture2D(uNoise, p * vec2(8.1, 12.0) + uTime * vec2(-0.09, 0.12)).yz * 0.0042 * calm;
    return g;
  }
`;
export const WATER_VERTEX = /* glsl */ `
  varying vec3 vAt;
  void main() { vAt = vec3(position.x, 0.0, position.y); gl_Position = projectionMatrix * viewMatrix * vec4(vAt, 1.0); }
`;
export const WATER_FRAGMENT = /* glsl */ `
  ${COMMON}${SKY}${AIR}${LAMPLIGHT}${WAVES}
  varying vec3 vAt;
  uniform sampler2D uMirror;
  uniform vec2 uView;
  uniform float uBend;  // pixels for one unit of slope
  void main() {
    vec2 p = vAt.xz;
    vec3 to = uEye - vAt;
    float far = length(to);
    vec3 v = to / far;
    float d = texture2D(uPlan, onPlan(p)).r;
    vec2 g = waves(p) * (0.35 + 0.65 * smoothstep(0.0, 0.30, d));
    // What is mirrored. A wave that leans towards the eye shows something higher up.
    vec2 on = gl_FragCoord.xy / uView, off = vec2(-g.x * v.y * 1.4, g.y) * 2.0 * uBend / uView;
    float spread = 0.010 * uBend / uView.y;
    vec3 seen = vec3(0.0);
    for (int i = 0; i < 5; i++) {
      float k = float(i) - 2.0;
      vec2 q = on + off + vec2(0.0, k * spread);
      seen += textureLod(uMirror, clamp(q, 0.002, 0.998), 1.5).rgb * (1.0 - 0.28 * abs(k));
    }
    seen /= 3.32;
    float facing = clamp(v.y - dot(g, v.xz) * 1.2, 0.0, 1.0);
    float mirrored = 0.03 + 0.97 * pow(1.0 - facing, 4.2);
    // The bed shows through where it is shallow, paler and paler towards the shore
    float deep = 0.34 * (1.0 - exp(-max(d, 0.0) / 0.30));
    vec4 n1 = texture2D(uNoise, p * 1.1 + g * 0.6), n2 = texture2D(uNoise, p * 4.0 + g);
    vec3 bed = vec3(0.46, 0.475, 0.40) * (1.0 + 0.34 * n1.r + 0.22 * n2.r);
    vec3 lamp = lampsOn(p, vec3(0.0, 1.0, 0.0));
    vec3 through = exp(-vec3(13.0, 5.6, 4.2) * deep);
    vec3 c = bed * through * (DAYLEFT * 1.25 + lamp * 1.3) + vec3(0.0045, 0.0200, 0.0330) * (1.0 - through.g);
    c += WARM * underBeams(p) * (0.045 + 0.20 * through.g);
    c = mix(c, seen, mirrored);
    // A thin edge of white where the water laps at the land
    float lap = 0.010 + 0.006 * sin(uTime * 0.55 + 9.0 * texture2D(uNoise, p * 0.35).r) + 0.007 * n2.r;
    float foam = smoothstep(0.006 + 0.0012 * far, 0.0, abs(d - lap)) * (0.5 + 0.6 * n2.a + 0.4 * n1.a) * step(0.0, d);
    c += clamp(foam, 0.0, 1.0) * (DAYLEFT * 0.85 + lamp * 0.7);
    gl_FragColor = vec4(air(c, vAt), 1.0);
  }
`;

/**
 * A lamp in the water. Each lies on the water from the foot of its lamp towards the eye, and a place on it shines as far as
 * the small wave there is tilted the right way to send the flame's light to the eye.
 */
export const STREAK_VERTEX = /* glsl */ `
  attribute vec4 aLamp;  // where the flame is, and how bright
  uniform vec3 uEye;
  uniform float uSize;
  varying vec3 vAt;
  varying vec3 vFlame;
  varying float vOn;
  void main() {
    vFlame = aLamp.xyz;
    vOn = aLamp.w;
    vec2 to = uEye.xz - aLamp.xz;
    float far = length(to);
    to /= far;
    float len = min(far * 0.62, 2.0 + far * 0.24), wide = 0.04 + 0.045 * far;
    float s = position.y * 0.5 + 0.5;
    vec2 p = aLamp.xz + to * (len * s - 0.02) + vec2(-to.y, to.x) * position.x * wide;
    vAt = vec3(p.x, 0.0015, p.y);
    gl_Position = vOn < 0.005 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * viewMatrix * vec4(vAt, 1.0);
  }
`;
export const STREAK_FRAGMENT = /* glsl */ `
  ${COMMON}${WAVES}
  varying vec3 vAt;
  varying vec3 vFlame;
  varying float vOn;
  void main() {
    float d = texture2D(uPlan, onPlan(vAt.xz)).r;
    if (d < 0.0) discard;
    vec3 v = normalize(uEye - vAt), l = vFlame - vAt;
    float away = length(l);
    l /= away;
    vec3 h = v + l;
    vec2 need = h.xz / h.y, miss = need + waves(vAt.xz) * 2.6 * (0.5 + 0.5 * smoothstep(0.0, 0.2, d));
    float far = distance(uEye, vAt);
    float s = 0.0011 + 0.00010 * far;
    float glint = exp(-dot(miss * vec2(1.0, 0.55), miss * vec2(1.0, 0.55)) / s);
    float soft = exp(-dot(need * vec2(1.35, 0.42), need * vec2(1.35, 0.42)) / 0.0045);
    float fade = exp(-away * 0.55);
    float bright = (glint * 1.9 + soft * 0.20) * fade * vOn * smoothstep(0.0, 0.02, d) * (0.45 + 0.55 * pow(1.0 - v.y, 3.0));
    gl_FragColor = vec4(mix(vec3(1.0, 0.43, 0.11), vec3(1.0, 0.66, 0.30), glint) * bright, 0.0);
  }
`;

/** Lanterns and the stones that they stand on. aPart: 0 metal, 1 glass, 2 stone. */
export const LANTERN_VERTEX = /* glsl */ `
  attribute vec4 aLamp;
  attribute float aPart;
  uniform float uSize;
  varying vec3 vIn;
  varying vec3 vNormal;
  varying vec3 vAt;
  varying float vPart;
  varying float vOn;
  void main() {
    float turn = fract(aLamp.x * 7.31 + aLamp.z * 3.77) * 6.283, c = cos(turn), s = sin(turn);
    mat2 r = mat2(c, s, -s, c);
    vIn = position;
    vPart = aPart;
    vOn = aLamp.w;
    vec3 p = position, n = normal;
    p.xz = r * p.xz;
    n.xz = r * n.xz;
    vNormal = n;
    vAt = vec3(aLamp.x, aLamp.y - 0.52 * uSize, aLamp.z) + p * uSize * smoothstep(0.0, 0.3, vOn);
    gl_Position = projectionMatrix * viewMatrix * vec4(vAt, 1.0);
  }
`;
export const LANTERN_FRAGMENT = /* glsl */ `
  ${COMMON}${SKY}${AIR}${LAMPLIGHT}
  varying vec3 vIn;
  varying vec3 vNormal;
  varying vec3 vAt;
  varying float vPart;
  varying float vOn;
  void main() {
    if (uPass > 0.5 && vAt.y < 0.0) discard;
    vec3 n = normalize(vNormal), v = normalize(uEye - vAt), c;
    vec3 flame = vec3(0.0, 0.50, 0.0) - vIn;
    float near = 1.0 / (0.12 + dot(flame, flame) * 2.6);
    if (vPart > 1.5) {
      vec4 a = texture2D(uNoise, vIn.xz * 0.7 + vIn.y * 0.4), b = texture2D(uNoise, vIn.xy * 2.1 + vAt.xz * 5.0);
      n = normalize(n + 0.22 * vec3(a.y, 0.0, a.z) + 0.16 * vec3(b.y, b.z, 0.0));
      vec3 body = mix(vec3(0.15, 0.145, 0.15), vec3(0.34, 0.31, 0.275), smoothstep(-0.4, 0.6, a.a + b.r));
      c = body * (duskOn(n) + WARM * vOn * near * 0.9 * max(0.0, 0.25 + 0.75 * dot(n, normalize(flame))));
    } else if (vPart > 0.5) {
      float edge = pow(1.0 - abs(dot(n, v)), 2.0);
      float lit = exp(-pow((vIn.y - 0.42) * 3.6, 2.0));
      c = mix(vec3(0.012, 0.016, 0.026), WARM * vec3(1.0, 0.92, 0.75) * (0.30 + 0.75 * lit) * (1.0 - 0.45 * edge), vOn) + sky(reflect(-v, n) * vec3(1.0, sign(reflect(-v, n).y), 1.0)) * edge * 0.5;
    } else {
      vec3 r = reflect(-v, n);
      c = vec3(0.030, 0.027, 0.025) * duskOn(n) * 3.0 + sky(vec3(r.x, abs(r.y), r.z)) * 0.14 + vec3(0.55, 0.30, 0.10) * vOn * 0.11 * near * max(0.0, dot(n, normalize(flame)));
    }
    gl_FragColor = vec4(air(c, vAt), 1.0);
  }
`;
/** The flame, and the little light that the air round it takes */
export const FLAME_VERTEX = /* glsl */ `
  attribute vec4 aLamp;
  uniform float uSize;
  uniform float uPixel;  // what a pixel covers at a distance of 1
  varying vec2 vIn;
  varying float vOn;
  varying float vSmall;
  varying float vOwn;
  void main() {
    vec4 eye = viewMatrix * vec4(aLamp.xyz, 1.0);
    float far = -eye.z, half_ = 1.9 * uSize;
    // A lamp far off is still a point of light
    float least = far * uPixel * 5.0;
    vSmall = min(1.0, half_ / least);
    half_ = max(half_, least);
    vIn = position.xy;
    vOn = aLamp.w;
    vOwn = fract(aLamp.x * 5.13 + aLamp.z * 9.7) * 6.283;
    eye.xy += position.xy * half_;
    vec4 at = projectionMatrix * eye;
    // Drawn a little nearer, so that the ground does not cut it
    at.z -= 0.0006 * at.w;
    gl_Position = vOn < 0.005 ? vec4(2.0, 2.0, 2.0, 1.0) : at;
  }
`;
export const FLAME_FRAGMENT = /* glsl */ `
  uniform float uTime;
  varying vec2 vIn;
  varying float vOn;
  varying float vSmall;
  varying float vOwn;
  void main() {
    float r = length(vIn), live = 0.90 + 0.06 * sin(uTime * 5.3 + vOwn) + 0.04 * sin(uTime * 8.9 + vOwn * 3.0);
    vec2 q = vIn * 1.9;
    q.x += 0.05 * sin(uTime * 3.7 + vOwn) * (q.y + 0.1);
    // A flame: round below, drawn out to a point above
    float body = length(vec2(q.x * (2.9 + 3.4 * max(q.y + 0.04, 0.0) * 4.0), q.y < -0.05 ? (q.y + 0.05) * 5.2 : (q.y + 0.05) * 2.3));
    float flame = smoothstep(0.62, 0.12, body) * smoothstep(0.35, 1.0, vSmall);
    float dot_ = exp(-r * r * 26.0) * (1.0 - smoothstep(0.35, 1.0, vSmall));
    float halo = (exp(-r * 5.2) * 0.34 + exp(-r * r * 9.0) * 0.20) * (1.0 - smoothstep(0.7, 1.0, r));
    vec3 c = vec3(3.6, 2.15, 0.85) * flame + vec3(2.4, 1.28, 0.44) * dot_ * (0.4 + 0.6 * vSmall) + vec3(1.0, 0.43, 0.11) * halo * (0.30 + 0.70 * vSmall);
    gl_FragColor = vec4(c * live * vOn, 0.0);
  }
`;

/** A beam: lamplight on the mist over the water, soft across and never quite even */
export const BEAM_VERTEX = /* glsl */ `
  uniform vec3 uFrom;
  uniform vec3 uTo;
  uniform float uWide;
  uniform vec3 uEye;
  varying vec2 vIn;      // along, in units of length, and across from -1 to 1
  varying vec3 vAt;
  void main() {
    vec3 d = uTo - uFrom;
    float len = max(length(d), 1e-4);
    d /= len;
    float s = position.x * 0.5 + 0.5, along = mix(-0.12, len + 0.12, s);
    vAt = uFrom + d * along;
    vec3 side = normalize(cross(d, uEye - vAt));
    vIn = vec2(along, position.y);
    vAt += side * position.y * uWide * (1.0 + 0.10 * distance(vAt, uEye));
    gl_Position = projectionMatrix * viewMatrix * vec4(vAt, 1.0);
    gl_Position.z -= 0.0012 * gl_Position.w;
  }
`;
export const BEAM_FRAGMENT = /* glsl */ `
  uniform sampler2D uNoise;
  uniform float uTime;
  uniform vec3 uFrom;
  uniform vec3 uTo;
  uniform float uOn;
  uniform vec3 uInk;
  varying vec2 vIn;
  varying vec3 vAt;
  void main() {
    float len = distance(uFrom, uTo), x = vIn.x;
    float ends = smoothstep(-0.10, 0.03, x) * smoothstep(len + 0.10, len - 0.05, x);
    float mist = texture2D(uNoise, vec2(x * 0.16 - uTime * 0.012, vAt.y * 0.9 + vIn.y * 0.05)).r + 0.6 * texture2D(uNoise, vec2(x * 0.5 + uTime * 0.02, vIn.y * 0.13)).r;
    float r = vIn.y * vIn.y;
    float body = 0.62 * exp(-r * 22.0) + 0.38 * exp(-r * 4.5) * (1.0 - r);
    gl_FragColor = vec4(uInk * uOn * ends * body * (0.72 + 0.50 * mist), 0.0);
  }
`;

/** Stones along the water's edge */
export const STONE_VERTEX = /* glsl */ `
  ${COMMON}
  attribute vec4 aStone;  // across, along, size, turn
  varying vec3 vAt;
  varying vec3 vNormal;
  varying vec3 vIn;
  void main() {
    float c = cos(aStone.w), s = sin(aStone.w);
    mat2 r = mat2(c, s, -s, c);
    vec3 p = position * vec3(1.0, 0.55 + 0.25 * sin(aStone.w * 5.0), 0.8), n = normal;
    p.xz = r * p.xz;
    n.xz = r * n.xz;
    vIn = position + aStone.w;
    vNormal = n;
    vAt = vec3(aStone.x, max(texture2D(uPlan, onPlan(aStone.xy)).g, -0.01), aStone.y) + p * aStone.z;
    gl_Position = projectionMatrix * viewMatrix * vec4(vAt, 1.0);
  }
`;
export const STONE_FRAGMENT = /* glsl */ `
  ${COMMON}${SKY}${AIR}${LAMPLIGHT}
  varying vec3 vAt;
  varying vec3 vNormal;
  varying vec3 vIn;
  void main() {
    if (uPass > 0.5 && vAt.y < 0.0) discard;
    vec4 a = texture2D(uNoise, vIn.xz * 0.35 + vIn.y * 0.3), b = texture2D(uNoise, vIn.xy * 1.3);
    vec3 n = normalize(normalize(vNormal) + 0.24 * vec3(a.y, 0.0, a.z) + 0.14 * vec3(b.y, b.z, 0.0));
    vec3 body = mix(vec3(0.16, 0.155, 0.16), vec3(0.38, 0.35, 0.31), smoothstep(-0.5, 0.6, a.a + 0.6 * b.r)) * (1.0 - 0.5 * smoothstep(0.014, 0.0, vAt.y));
    vec3 c = body * (duskOn(n) + lampsOn(vAt.xz, n) * 2.3 + WARM * underBeams(vAt.xz) * 0.5);
    gl_FragColor = vec4(air(c, vAt), 1.0);
  }
`;
