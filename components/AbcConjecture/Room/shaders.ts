import { FLOOR } from './place';

/** A square of rock, drawn once and repeated: rough heights, deep cracks, fine grain and blocks */
export const TEXTURE_VERTEX = /* glsl */ `
  varying vec2 vAt;
  void main() { vAt = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;
export const TEXTURE_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec2 vAt;
  vec2 hash(vec2 p) { return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453); }
  float slope(vec2 i, vec2 f, vec2 o, float n) { float a = 6.2832 * hash(mod(i + o, n)).x; return dot(vec2(cos(a), sin(a)), f - o); }
  float noise(vec2 p, float n) {
    vec2 i = floor(p), f = p - i, u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
    return 1.5 * mix(mix(slope(i, f, vec2(0.0), n), slope(i, f, vec2(1.0, 0.0), n), u.x), mix(slope(i, f, vec2(0.0, 1.0), n), slope(i, f, vec2(1.0), n), u.x), u.y);
  }
  float rough(vec2 p, float n) { float s = 0.0, a = 0.5; for (int i = 0; i < 6; i++) { s += a * noise(p * n, n); n *= 2.0; a *= 0.5; } return s; }
  /** Distance to the nearest edge between cells, and a number for the cell */
  vec2 cells(vec2 p, float n) {
    p *= n;
    vec2 i = floor(p), f = p - i, own = vec2(0.0), to = vec2(0.0);
    float best = 9.0, edge = 9.0;
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
      vec2 g = vec2(float(x), float(y)), r = g + 0.15 + 0.7 * hash(mod(i + g, n)) - f;
      float d = dot(r, r);
      if (d < best) { best = d; to = r; own = g; }
    }
    for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) {
      vec2 g = own + vec2(float(x), float(y)), r = g + 0.15 + 0.7 * hash(mod(i + g, n)) - f;
      if (dot(to - r, to - r) > 1e-4) edge = min(edge, dot(0.5 * (to + r), normalize(r - to)));
    }
    return vec2(edge, hash(mod(i + own, n) + 7.0).y);
  }
  void main() {
    vec2 bend = vec2(rough(vAt + 0.31, 5.0), rough(vAt + 0.67, 5.0)) * 0.05;
    vec2 big = cells(vAt + bend, 7.0), less = cells(vAt + bend * 0.6 + 0.4, 19.0);
    float crack = min(smoothstep(0.0, 0.10, big.x), 0.45 + 0.55 * smoothstep(0.0, 0.16, less.x));
    gl_FragColor = vec4(rough(vAt, 4.0), crack, rough(vAt + 0.5, 24.0), 0.65 * big.y + 0.35 * less.y);
  }
`;

const COMMON = /* glsl */ `
  uniform sampler2D uTex;
  uniform float uTime;
  uniform vec3 uEye;
  uniform float uSea;      // height of the sea
  uniform float uDay;      // 0 before first light, 1 at sunrise
  uniform float uPass;     // 1 while the picture that the water mirrors is drawn
  uniform float uUnder;    // 1 while the eye is under water
  uniform float uPixel;    // height of a pixel at distance 1
  uniform vec3 uSun;
  const float FLOOR = ${FLOOR.toFixed(3)};
`;

const SKY = /* glsl */ `
  float toSun(vec3 d) { return 0.5 + 0.5 * dot(normalize(d.xz + 1e-5), normalize(uSun.xz)); }
  /** The colour of the air just over the sea */
  vec3 hazeAt(vec3 d) {
    float s = toSun(d);
    vec3 before = mix(vec3(0.050, 0.085, 0.150), vec3(0.200, 0.150, 0.170), pow(s, 14.0));
    vec3 after = mix(vec3(0.118, 0.240, 0.365), vec3(0.620, 0.385, 0.285), pow(s, 22.0));
    return mix(before, after, uDay);
  }
  vec3 sky(vec3 d) {
    float up = max(d.y, 0.0), s = toSun(d), near = pow(s, 18.0);
    vec3 top = mix(vec3(0.006, 0.014, 0.040), vec3(0.020, 0.064, 0.150), uDay);
    vec3 mid = mix(vec3(0.022, 0.050, 0.105), vec3(0.125, 0.262, 0.395), uDay);
    vec3 c = mix(mid, top, smoothstep(0.03, 0.46, up));
    c = mix(c, mix(vec3(0.120, 0.100, 0.150), vec3(0.480, 0.345, 0.335), uDay) * (0.45 + 0.70 * pow(s, 9.0)), exp(-up * 9.0) * (0.35 + 0.65 * s));
    c = mix(c, hazeAt(d), exp(-up * 26.0) * 0.8);
    // First light lies along the horizon
    c += vec3(1.25, 0.56, 0.20) * exp(-up * 19.0) * near * (0.16 + 0.42 * uDay);
    c += vec3(1.50, 0.78, 0.32) * exp(-up * 90.0) * exp(-(1.0 - s) * 42.0) * (0.14 + 0.86 * uDay);
    c += vec3(3.60, 1.90, 0.80) * exp(-up * 300.0) * exp(-(1.0 - s) * 75.0) * (0.10 + 0.90 * uDay);
    c += vec3(0.55, 0.27, 0.11) * exp(-length(vec2(up, sqrt(max(1.0 - s, 0.0)) * 0.9)) * 15.0) * uDay;
    return c;
  }
`;

const AIR = /* glsl */ `
  const vec3 DEEP = vec3(0.004, 0.030, 0.042);
  vec3 waterAt(vec3 d) {
    float up = 0.5 + 0.5 * d.y;
    vec3 c = mix(vec3(0.003, 0.030, 0.056), vec3(0.046, 0.290, 0.370), smoothstep(0.28, 0.86, up));
    return c * (0.55 + 0.75 * pow(0.5 + 0.5 * dot(d, normalize(vec3(uSun.x, 1.1, uSun.z))), 3.0)) * (0.60 + 0.55 * uDay);
  }
  /** What lies between the eye and p: mist and distance, or water */
  vec3 air(vec3 c, vec3 p) {
    vec3 d = p - uEye;
    float far = length(d);
    d /= far;
    if (uUnder > 0.5) {
      float murk = 1.0 - exp(-pow(far * 0.095, 1.35));
      return mix(c * exp(-far * vec3(0.16, 0.030, 0.022)), waterAt(d), murk);
    }
    float fog = 1.0 - exp(-pow(far * 0.0105, 1.30));
    float over = max(p.y - uSea, 0.0);
    float drift = texture2D(uTex, p.xz * vec2(0.021, 0.043) + vec2(uTime * 0.0016, 0.0)).r + 0.6 * texture2D(uTex, p.xz * vec2(0.06, 0.11) - vec2(uTime * 0.0022, 0.3)).r;
    float low = exp(-over * 1.5) * smoothstep(9.0, 34.0, far) * (0.40 + 0.9 * drift);
    fog = 1.0 - (1.0 - fog) * (1.0 - clamp(low, 0.0, 0.72));
    return mix(c, hazeAt(d) * (1.0 + 0.25 * exp(-over * 0.8)), min(fog, 0.965));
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
  ${COMMON}${SKY}${AIR}
  void main() {
    vec3 d = normalize(vFar);
    if (uUnder > 0.5) { gl_FragColor = vec4(waterAt(d), 1.0); return; }
    if (d.y < 0.0 && d.y > -0.02) d.y = -d.y;
    if (d.y < 0.0 && uPass < 0.5) { gl_FragColor = vec4(DEEP * (0.35 + 0.65 * uDay), 1.0); return; }
    d.y = abs(d.y) + 1e-4;
    vec3 c = sky(d);
    float s = toSun(d);
    // Thin high cloud, drawn out by the wind and lit from underneath
    vec2 q = d.xz / (d.y + 0.085);
    for (int k = 0; k < 2; k++) {
      float f = float(k);
      vec2 w = q * mat2(0.94, 0.34, -0.34, 0.94) * vec2(0.020, 0.066) * (1.0 + 0.8 * f) + vec2(uTime * 0.00028 * (1.0 + f), 0.37 * f);
      vec2 curl = vec2(texture2D(uTex, w * 0.7 + 0.2).r, texture2D(uTex, w * 0.9 + 0.6).r) * 0.10;
      float n = texture2D(uTex, w + curl).r + 0.50 * texture2D(uTex, (w + curl * 1.6) * vec2(3.1, 2.1) + 0.4).r + 0.20 * texture2D(uTex, w * vec2(9.0, 5.0)).b;
      float body = smoothstep(0.00, 0.50, n) * smoothstep(0.015, 0.09, d.y) * (1.0 - 0.35 * f);
      vec3 lit = mix(vec3(0.060, 0.068, 0.110), mix(vec3(0.360, 0.270, 0.330), vec3(1.20, 0.60, 0.36), pow(s, 5.0) * exp(-d.y * 2.4)), uDay);
      c = mix(c, lit, body * 0.52);
    }
    // The rim of the sun
    float rim = length(vec2(atan(d.x, -d.z) - atan(uSun.x, -uSun.z), d.y + 0.0075));
    c += vec3(5.0, 3.1, 1.5) * smoothstep(0.0165, 0.0140, rim) * smoothstep(0.75, 1.0, uDay);
    gl_FragColor = vec4(c, 1.0);
  }
`;

/** The shape of a rock: how wide it is at a depth under its tip, all round. At the tip itself the width is 0, so its height is exact. */
const SHAPE = /* glsl */ `
  varying vec4 vStone;  // height of the tip, half width, sharpness, seed
  float widthAt(float u, float depth, vec4 s, float fine) {
    float girth = 6.2832 * s.y, y = s.x - depth, a = u * 6.2832, size = depth / s.y;
    vec2 p = vec2(u, y / girth) + vec2(s.w * 7.0, s.w * 3.0);
    vec4 big = texture2D(uTex, vec2(p.x, p.y * 0.55));
    // Broken tops: one side falls away faster than the other, in steps
    float fall = depth * (1.0 + 0.62 * cos(a - s.w * 31.0) + 0.22 * cos(2.0 * a + s.w * 57.0) + 0.5 * big.r);
    float stair = (0.55 + 0.9 * fract(s.w * 17.0)) * s.y, k = fall / stair, part = fract(k);
    fall = mix(fall, (floor(k) + smoothstep(0.0, 0.22, part) * 0.9 + 0.1 * part) * stair, 0.72 * smoothstep(0.02, 0.5, k));
    float body = s.y * (1.0 - exp(-pow(fall / s.z, 0.82))) * (1.0 + 0.030 * min(size, 9.0)) + 0.016 * depth;
    // Tall joints split it into pillars, some further out than others, and a joint seldom runs straight
    vec4 pillar = texture2D(uTex, vec2(p.x * 2.0 + 0.10 * big.b + 0.05 * big.r, p.y * 0.42 + 0.3));
    // Beds of rock, harder and softer, at the same heights in every stone
    float bed = texture2D(uTex, vec2(0.013 * s.w + 0.03 * u, y * 0.17)).r, thin = texture2D(uTex, vec2(0.37 + 0.03 * u, y * 0.60)).r;
    float shape = 0.50 * big.r + 0.36 * (pillar.a - 0.5) - 0.05 * (1.0 - pillar.g) + 0.10 * smoothstep(-0.12, 0.12, bed) - 0.06 + 0.07 * smoothstep(-0.07, 0.07, thin);
    if (fine > 0.5) {
      vec4 near = texture2D(uTex, vec2(p.x * 5.0 + 0.1 * big.r, p.y * 2.3)), last = texture2D(uTex, vec2(p.x * 9.0, p.y * 8.0));
      shape += 0.060 * (near.a - 0.5) - 0.012 * (1.0 - near.g) + 0.036 * near.r + 0.022 * last.r + 0.016 * last.b;
    }
    // Near the tip everything would run together into one point
    shape *= 0.25 + 0.75 * smoothstep(0.0, 1.1, size);
    return body * max(1.0 + shape, 0.25);
  }
  /** It leans and bends a little, but not at the tip */
  vec2 middleAt(float depth, vec4 s) {
    float t = depth * 0.5;
    return s.y * 0.30 * vec2(sin(s.w * 40.0 + t) - sin(s.w * 40.0), cos(s.w * 70.0 + t * 0.8) - cos(s.w * 70.0));
  }
`;

export const ROCK_VERTEX = /* glsl */ `
  ${COMMON}${SHAPE}
  attribute vec4 aStone;  // place, height of the tip, half width
  attribute vec4 aLook;   // sharpness, seed, grass, whether it is pointed out
  varying vec3 vAt;
  varying vec2 vOn;       // round it, and depth under the tip
  varying vec2 vLook;
  void main() {
    vStone = vec4(aStone.z, aStone.w, aLook.xy);
    float all = aStone.z - FLOOR, depth = all * position.y;
    float w = widthAt(position.x, depth, vStone, 0.0), a = position.x * 6.2832;
    vec2 m = middleAt(depth, vStone);
    vAt = vec3(aStone.x + m.x + w * cos(a), aStone.z - depth, aStone.y + m.y + w * sin(a));
    vOn = vec2(position.x, depth);
    vLook = aLook.zw;
    gl_Position = projectionMatrix * viewMatrix * vec4(vAt, 1.0);
  }
`;
export const ROCK_FRAGMENT = /* glsl */ `
  ${COMMON}${SKY}${AIR}${SHAPE}
  uniform float uWet;    // how high the sea has lately been
  varying vec3 vAt;
  varying vec2 vOn;
  varying vec2 vLook;
  void main() {
    float over = vAt.y - uSea;
    if (uPass > 0.5 && over < -0.01) discard;
    float far = distance(uEye, vAt), e = max(0.0035 * vStone.y, far * uPixel * 0.9);
    float a = vOn.x * 6.2832, depth = max(vOn.y, 1e-4);
    float w = widthAt(vOn.x, depth, vStone, 1.0);
    float eu = e / (6.2832 * vStone.y);
    float du = (widthAt(vOn.x + eu, depth, vStone, 1.0) - w) / (e * max(w / vStone.y, 0.15));
    float dy = (widthAt(vOn.x, depth + e, vStone, 1.0) - w) / e;
    vec3 out_ = vec3(cos(a), 0.0, sin(a)), side = vec3(-sin(a), 0.0, cos(a));
    vec3 n = normalize(out_ - side * clamp(du, -1.6, 1.6) + vec3(0.0, 1.0, 0.0) * clamp(dy, -3.0, 12.0));
    vec3 v = normalize(uEye - vAt);

    float girth = 6.2832 * vStone.y;
    vec2 p = vec2(vOn.x, vAt.y / girth) + vStone.w * vec2(7.0, 3.0);
    vec4 big = texture2D(uTex, vec2(p.x, p.y * 0.55)), tall_ = texture2D(uTex, vec2(p.x * 2.0 + 0.10 * big.b + 0.05 * big.r, p.y * 0.42 + 0.3)), mid = texture2D(uTex, vec2(p.x * 2.0, p.y * 1.1 + 0.3)), near = texture2D(uTex, vec2(p.x * 5.0 + 0.1 * big.r, p.y * 2.3)), last = texture2D(uTex, vec2(p.x * 17.0, p.y * 15.0));
    vec4 flat_ = texture2D(uTex, vAt.xz * 1.7 + vStone.w), flatter = texture2D(uTex, vAt.xz * 9.0);
    float top = smoothstep(0.55, 0.85, n.y);
    n = normalize(n + top * 0.5 * vec3(flat_.r + flatter.r, 0.0, flat_.b + flatter.b));
    float bed = texture2D(uTex, vec2(0.013 * vStone.w + 0.03 * vOn.x, vAt.y * 0.34)).r + 0.5 * texture2D(uTex, vec2(0.7, vAt.y * 1.9)).r;
    vec3 stone = mix(vec3(0.255, 0.240, 0.235), vec3(0.640, 0.600, 0.545), smoothstep(-0.55, 0.55, big.r + 1.3 * bed + 0.5 * near.r));
    stone = mix(stone, vec3(0.330, 0.225, 0.160), 0.45 * smoothstep(0.10, 0.45, mid.r + 0.3 * bed));  // rust
    stone *= (0.80 + 0.35 * big.a) * (1.0 + 0.55 * near.b + 0.5 * last.b);
    // Birds have whitened the ledges near the top
    stone = mix(stone, vec3(0.74, 0.72, 0.68), 0.55 * smoothstep(0.30, 0.02, depth / (0.25 + vStone.x * 0.25)) * smoothstep(-0.10, 0.35, texture2D(uTex, vec2(p.x * 3.0, p.y * 1.6)).r + 0.4 * n.y));
    float turf = vLook.x > 0.0 ? smoothstep(0.50, 0.75, n.y + 0.25 * flat_.r) * smoothstep(0.55, 0.15, depth) : 0.0;
    stone = mix(stone, mix(vec3(0.090, 0.098, 0.052), vec3(0.225, 0.200, 0.115), smoothstep(-0.3, 0.3, flat_.r + flatter.b)), turf);
    float hollow = (0.58 + 0.42 * tall_.g) * (0.72 + 0.28 * near.g) * (0.70 + 0.55 * clamp(big.r + 0.35, 0.0, 0.8));

    // A dark wet band, with weed under it
    float line = over + 0.05 * mid.r + 0.03 * near.b;
    float wet = uUnder > 0.5 ? 1.0 : max(smoothstep(0.17, 0.05, line), 0.72 * smoothstep(0.05, -0.05, vAt.y - uWet + 0.06 * mid.r));
    float weed = smoothstep(0.085, 0.015, line) * (1.0 - uUnder);
    vec3 body = mix(stone * (1.0 - 0.56 * wet), vec3(0.030, 0.034, 0.020), weed * 0.72);

    vec3 c;
    if (uUnder > 0.5) {
      float down = uSea - vAt.y;
      vec2 q = vAt.xz * 0.33 + vAt.y * 0.10;
      float play = texture2D(uTex, q + uTime * vec2(0.011, 0.007)).g * texture2D(uTex, q * 1.37 - uTime * vec2(0.009, 0.012)).g;
      float caustic = pow(1.0 - play, 2.2) * max(0.0, n.y * 0.7 + 0.45) * exp(-down * 0.42);
      vec3 from = normalize(vec3(uSun.x, 1.5, uSun.z));
      float lit = 0.20 + 0.50 * max(0.0, 0.35 + 0.65 * n.y) + 0.9 * max(0.0, dot(n, from));
      body = mix(body, vec3(0.110, 0.120, 0.060), 0.40 * smoothstep(-0.1, 0.4, flat_.r + n.y * 0.5));
      vec3 lace = vec3(0.30, 0.56, 0.54) * smoothstep(0.07, 0.0, down + 0.05 * mid.r) * (0.25 + 0.55 * uDay);
      c = lace + body * hollow * (lit * vec3(0.38, 0.92, 1.02) * exp(-down * 0.24) + caustic * vec3(1.6, 3.0, 2.8)) * (0.55 + 0.6 * uDay);
    } else {
      float glow = pow(max(0.0, 0.5 + 0.5 * dot(n, normalize(vec3(uSun.x, 0.25, uSun.z)))), 3.0);
      vec3 cool = mix(vec3(0.045, 0.080, 0.150), vec3(0.190, 0.300, 0.450), uDay);
      vec3 warm = mix(vec3(0.100, 0.075, 0.085), vec3(1.10, 0.610, 0.370), uDay);
      vec3 light = cool * (0.46 + 0.54 * n.y) + cool * vec3(0.95, 0.9, 1.0) * 0.40 * max(0.0, n.z) + warm * glow * 0.85;
      // The sun itself reaches the tops first
      float ray = max(0.0, dot(normalize(n + 1.1 * out_), normalize(uSun + vec3(0.0, 0.05, 0.0))));
      float reached = smoothstep(0.0, 0.5, over + 0.10 * big.r - 0.05);
      light += vec3(4.4, 1.95, 0.74) * ray * ray * reached * smoothstep(0.35, 1.0, uDay) * (0.45 + 0.55 * mid.g);
      float last_ = smoothstep(0.16, 0.0, vStone.x - uSea) * step(0.0, vStone.x - uSea);
      light += vec3(1.8, 0.95, 0.45) * last_ * uDay * (0.35 + 0.65 * glow);
      c = body * hollow * light;
      // Wet stone shines with the sky
      vec3 r = reflect(-v, n);
      c += sky(vec3(r.x, abs(r.y), r.z)) * wet * (0.030 + 0.40 * pow(1.0 - max(dot(n, v), 0.0), 4.0)) * hollow;
      // Light leaks round the edge of a stone that stands before the sun
      c += warm * 0.30 * pow(1.0 - max(dot(n, v), 0.0), 5.0) * max(0.0, dot(-v, normalize(uSun))) * hollow;
    }
    if (vLook.y > 0.0) c *= 1.0 + (0.45 - 0.1 * uUnder) * vLook.y;
    c = air(c, vAt);
    if (over < 0.0 && uUnder < 0.5) {
      // Seen from above through the water, which blurs it
      c = mix(c, vec3(0.085, 0.105, 0.095) * (0.3 + 0.7 * uDay), 0.75);
      float through = -over / max(v.y, 0.05);
      c = mix(vec3(0.010, 0.055, 0.062) * (0.3 + 0.7 * uDay), c * vec3(0.55, 0.95, 0.95), exp(-through * 1.9));
    }
    gl_FragColor = vec4(max(c, 0.0), 1.0);
  }
`;

const SWELL = /* glsl */ `
  /** A long exposure has smoothed the small waves away. What is left is a slow swell with a little silk on it. */
  vec2 swell(vec2 p) {
    vec2 g = vec2(texture2D(uTex, p * vec2(0.060, 0.115) + uTime * vec2(0.0012, 0.0030)).r, texture2D(uTex, p * vec2(0.052, 0.120) + 0.43 + uTime * vec2(-0.0010, 0.0034)).r) * 0.010;
    g += vec2(texture2D(uTex, p * vec2(0.21, 0.52) + uTime * vec2(0.004, 0.009)).r, texture2D(uTex, p * vec2(0.19, 0.55) + 0.2 + uTime * vec2(-0.005, 0.010)).r) * 0.012;
    g += vec2(texture2D(uTex, p * vec2(0.9, 2.3) - uTime * vec2(0.012, 0.022)).b, texture2D(uTex, p * vec2(0.8, 2.5) + 0.7 + uTime * vec2(0.010, 0.026)).b) * 0.009;
    return g;
  }
`;
export const WATER_VERTEX = /* glsl */ `
  varying vec3 vAt;
  uniform float uSea;
  uniform vec3 uEye;
  void main() { vAt = vec3(position.x + uEye.x, uSea, position.y + uEye.z); gl_Position = projectionMatrix * viewMatrix * vec4(vAt, 1.0); }
`;
export const WATER_FRAGMENT = /* glsl */ `
  ${COMMON}${SKY}${AIR}${SWELL}
  varying vec3 vAt;
  uniform sampler2D uMirror;
  uniform vec2 uView;
  uniform float uBend;  // pixels for one unit of slope
  void main() {
    vec2 p = vAt.xz;
    vec3 to = uEye - vAt;
    float far = length(to);
    vec3 v = to / far;
    vec2 g = swell(p);
    if (uUnder > 0.5) {
      // From below: the sky in a round window, and the dark of the deep mirrored all about it
      g += vec2(texture2D(uTex, p * 0.42 + uTime * vec2(0.021, 0.013)).r, texture2D(uTex, p * 0.47 + 0.5 - uTime * vec2(0.017, 0.022)).r) * 0.20;
      g += vec2(texture2D(uTex, p * 1.5 + uTime * vec2(0.03, 0.04)).r, texture2D(uTex, p * 1.6 + 0.3 - uTime * vec2(0.04, 0.03)).r) * 0.10;
      vec3 n = normalize(vec3(g.x, 1.0, g.y));
      float lean = max(dot(-v, n), 0.0), open = smoothstep(0.58, 0.80, lean);
      vec3 window = mix(vec3(0.10, 0.34, 0.36), vec3(0.78, 1.05, 0.95), smoothstep(0.66, 1.0, lean)) * (0.35 + 0.75 * uDay);
      vec3 c = mix(waterAt(vec3(v.x, -0.15 + 2.0 * g.x, v.z)) * 1.1, window, open);
      gl_FragColor = vec4(mix(c, waterAt(-v), 1.0 - exp(-pow(far * 0.085, 1.4))), 1.0);
      return;
    }
    vec2 on = gl_FragCoord.xy / uView, off = vec2(-g.x * v.y * 1.4, g.y) * 2.0 * uBend / uView;
    vec3 seen = vec3(0.0);
    float sum = 0.0, reach = 0.0085 * uBend / uView.y;
    for (int i = 0; i < 7; i++) {
      float k = (float(i) - 3.0) / 3.0, w = 1.0 - 0.75 * k * k;
      seen += w * textureLod(uMirror, clamp(on + off + vec2(0.0, k * reach), 0.002, 0.998), 1.0).rgb;
      sum += w;
    }
    seen /= sum;
    float f = 0.03 + 0.97 * pow(1.0 - max(v.y + g.y * 1.5, 0.0), 4.2);
    // Foam that has drifted for a minute is only a pale veil
    float veil = smoothstep(0.10, 0.60, texture2D(uTex, p * vec2(0.035, 0.085) + g * 2.0 + uTime * 0.0009).r + 0.55 * texture2D(uTex, p * vec2(0.13, 0.30) + g * 4.0).r);
    vec3 body = vec3(0.60, 0.72, 0.84) * mix(vec3(0.035, 0.055, 0.090), vec3(0.235, 0.285, 0.350), uDay);
    f = clamp(f, 0.0, 1.0);
    vec3 c = seen * f * 0.96;
    float cover = f;
    c = mix(c, body, veil * 0.12);
    cover = mix(cover, 1.0, veil * 0.12);
    // Distance covers everything
    vec3 hazed = air(vec3(0.0), vAt), clear = air(vec3(1.0), vAt) - hazed;
    c = c * clear + hazed;
    cover = 1.0 - (1.0 - cover) * clear.g;
    gl_FragColor = vec4(c, cover);
  }
`;

/** Where water meets stone: a soft collar of foam round each rock, and rings where one has just gone under */
export const FOAM_VERTEX = /* glsl */ `
  ${COMMON}${SHAPE}
  attribute vec4 aStone;
  attribute vec4 aLook;
  attribute float aSunk;
  varying vec3 vAt;
  varying vec3 vFoam;  // how far out, how far round, and how old the ring is (−1 for a collar)
  varying float vSize;
  void main() {
    vStone = vec4(aStone.z, aStone.w, aLook.xy);
    float depth = aStone.z - uSea, a = position.x * 6.2832, age = uTime - aSunk;
    vec2 at;
    vFoam = vec3(position.y, position.x, -1.0);
    vSize = 0.10 + 0.55 * vStone.y;
    if (depth > 0.0) {
      float w = widthAt(position.x, depth, vStone, 0.0);
      at = aStone.xy + middleAt(depth, vStone) + (w - 0.012 + position.y * vSize) * vec2(cos(a), sin(a));
    } else {
      vFoam.z = age;
      at = aStone.xy + position.y * (0.12 + 0.30 * age) * (1.0 + 1.5 * vStone.y) * vec2(cos(a), sin(a));
      if (age > 4.5 || age < 0.0) at = aStone.xy;
    }
    vAt = vec3(at.x, uSea + 0.0025 + 0.0006 * distance(at, uEye.xz), at.y);
    gl_Position = projectionMatrix * viewMatrix * vec4(vAt, 1.0);
  }
`;
export const FOAM_FRAGMENT = /* glsl */ `
  ${COMMON}${SKY}${AIR}
  varying vec3 vAt;
  varying vec3 vFoam;
  varying float vSize;
  void main() {
    vec2 p = vAt.xz;
    float lace = texture2D(uTex, p * 1.3 + uTime * vec2(0.006, 0.010)).r + 0.7 * texture2D(uTex, p * 4.1 - uTime * vec2(0.012, 0.007)).r, far = distance(uEye, vAt);
    float a;
    if (vFoam.z < 0.0) {
      float out_ = vFoam.x * vSize, breath = 0.75 + 0.25 * sin(uTime * 0.7 + p.x * 3.0 + p.y * 2.0);
      a = 0.80 * exp(-out_ / max(0.016, far * uPixel * 0.9)) + 0.42 * breath * exp(-out_ / (0.28 * vSize)) * smoothstep(-0.45, 0.50, lace);
      a *= smoothstep(1.0, 0.6, vFoam.x);
    } else {
      float t = vFoam.x, fade = smoothstep(4.5, 0.6, vFoam.z);
      float ring = (exp(-pow((t - 0.86) * 13.0, 2.0)) + 0.45 * exp(-pow((t - 0.56) * 13.0, 2.0))) * smoothstep(-0.55, 0.45, lace);
      a = (ring * 0.40 + 0.30 * exp(-t * t * 9.0) * smoothstep(1.6, 0.0, vFoam.z)) * fade * fade;
    }
    vec3 d = normalize(vAt - uEye);
    vec3 light = mix(vec3(0.085, 0.125, 0.200), mix(vec3(0.440, 0.500, 0.570), vec3(1.05, 0.720, 0.520), pow(toSun(d), 5.0)), uDay);
    gl_FragColor = vec4(air(light, vAt), clamp(a, 0.0, 0.92) * (1.0 - uUnder));
  }
`;

/** The sea floor */
export const FLOOR_VERTEX = /* glsl */ `
  ${COMMON}
  varying vec3 vAt;
  void main() { vAt = vec3(position.x + uEye.x, FLOOR, position.y + uEye.z); gl_Position = projectionMatrix * viewMatrix * vec4(vAt, 1.0); }
`;
export const FLOOR_FRAGMENT = /* glsl */ `
  ${COMMON}${SKY}${AIR}
  varying vec3 vAt;
  void main() {
    if (uUnder < 0.5) discard;
    vec2 p = vAt.xz;
    vec4 a = texture2D(uTex, p * 0.16), b = texture2D(uTex, p * 0.9), c_ = texture2D(uTex, p * vec2(0.5, 1.6) + a.r * 0.2);
    vec3 sand = mix(vec3(0.16, 0.17, 0.13), vec3(0.34, 0.33, 0.26), smoothstep(-0.4, 0.5, a.r + 0.6 * c_.r + 0.4 * b.b)) * (0.5 + 0.5 * b.g);
    gl_FragColor = vec4(air(sand * vec3(0.10, 0.34, 0.34) * (0.6 + 0.6 * uDay), vAt), 1.0);
  }
`;

/** Shafts of light under water, and the veil of bubbles as the eye goes through the surface */
export const SHAFT_FRAGMENT = /* glsl */ `
  varying vec2 vScreen;
  ${COMMON}
  uniform vec2 uFrom;   // where the light comes from on the screen
  uniform float uVeil;
  void main() {
    vec2 d = vScreen - uFrom;
    float a = atan(d.x, -d.y), r = length(d);
    float n = texture2D(uTex, vec2(a * 0.55 + uTime * 0.0035, 0.21 + uTime * 0.002)).r + 0.7 * texture2D(uTex, vec2(a * 1.35 - uTime * 0.005, 0.63)).r;
    float shaft = smoothstep(0.02, 0.62, n) * exp(-r * 0.62) * smoothstep(0.25, 1.0, r);
    vec3 c = uUnder * vec3(0.16, 0.44, 0.40) * shaft * (0.40 + 0.60 * uDay);
    float foam = 0.5 + texture2D(uTex, vScreen * 0.4 + vec2(0.0, uTime * 0.2)).r + 0.6 * texture2D(uTex, vScreen * 1.3 + vec2(0.0, uTime * 0.5)).r;
    gl_FragColor = vec4(c + uVeil * vec3(0.07, 0.11, 0.125) * clamp(foam, 0.0, 1.5) * (0.35 + 0.65 * uDay), 1.0);
  }
`;
