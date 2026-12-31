/**
 * The world of this room is the globe of the sky, with radius 1 and the visitor at its middle. It keeps still with the meridian:
 * x runs west, y to where the equator stands due south, and z to the north pole of the sky. The stars turn about z.
 */

const TURN = /* glsl */ `
  uniform vec2 uTurn; // cosine and sine of the right ascension that is due south
  vec3 skyToWorld(vec3 v) { return vec3(uTurn.y * v.x - uTurn.x * v.y, uTurn.x * v.x + uTurn.y * v.y, v.z); }
  vec3 worldToSky(vec3 w) { return vec3(uTurn.y * w.x + uTurn.x * w.y, uTurn.y * w.y - uTurn.x * w.x, w.z); }
`;

const HORIZON = /* glsl */ `
  uniform vec2 uLat; // cosine and sine of the latitude
  /** West, south and up */
  vec3 toLand(vec3 w) { return vec3(w.x, uLat.y * w.y - uLat.x * w.z, uLat.x * w.y + uLat.y * w.z); }
  float hash1(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
  float wave1(float x) { float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(hash1(i), hash1(i + 1.0), f); }
  /** How high the land stands, as a slope up from the eye, by the angle from south towards west. There is open sea to the south-east. */
  float farHills(float a) {
    float land = smoothstep(-0.42, 0.5, a) * (1.0 - smoothstep(2.3, 3.0, a));
    return land * (0.030 + 0.105 * wave1(a * 2.6 + 3.0) + 0.040 * wave1(a * 7.1) + 0.014 * wave1(a * 19.0) + 0.005 * wave1(a * 47.0));
  }
  float nearHills(float a) {
    float land = smoothstep(0.10, 1.0, a) * (1.0 - smoothstep(2.3, 3.0, a));
    return land * (0.012 + 0.062 * wave1(a * 3.3 + 8.0) + 0.016 * wave1(a * 11.0) + 0.005 * wave1(a * 60.0) + 0.004 * wave1(a * 130.0));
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

/** The Milky Way, painted once on a strip along the plane of the galaxy. The cloud detail is made up; the course, the widths and the bright regions are not. */
export const MILKY_FRAGMENT = /* glsl */ `
  varying vec2 vScreen;
  float hash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float noise(vec3 x) {
    vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
      mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
  }
  float fbm(vec3 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 7; i++) { s += a * noise(p); p = p * 2.03 + 7.1; a *= 0.52; } return s; }
  float lump(float l, float at, float wide) { float d = abs(l - at); d = min(d, 360.0 - d) / wide; return exp(-d * d); }
  void main() {
    float l = (vScreen.x * 0.5 + 0.5) * 360.0, b = vScreen.y * 42.0;
    vec3 p = vec3(cos(radians(b)) * cos(radians(l)), cos(radians(b)) * sin(radians(l)), sin(radians(b)));
    vec3 q = p * 5.0;
    vec3 bend = vec3(fbm(q), fbm(q + 11.3), fbm(q + 27.9)) - 0.5;
    float cloud = fbm(p * 7.0 + bend * 2.2);
    float fine = fbm(p * 26.0 + bend * 5.0);
    float bulge = lump(l, 0.0, 22.0);
    float bright = 0.52 + 1.0 * lump(l, 0.0, 42.0) + 0.45 * lump(l, 78.0, 16.0) + 0.30 * lump(l, 30.0, 26.0) + 0.42 * lump(l, 287.0, 26.0) + 0.16 * lump(l, 135.0, 26.0) + 0.14 * lump(l, 235.0, 36.0);
    float mid = 1.6 * sin(radians(l * 2.0 + 40.0)) + 5.0 * (bend.x);
    float wide = 6.0 + 9.0 * bulge + 3.0 * bend.y;
    float d = (b - mid) / wide;
    float body = exp(-d * d * 1.1) * 0.75 + 0.35 * exp(-abs(d) * 1.25);
    // Dust lies close to the middle plane and tears into filaments
    float ridge = 1.0 - abs(2.0 * fbm(p * 11.0 + bend * 4.0 + 3.0) - 1.0);
    float lane = exp(-pow(abs((b - mid - 0.8 - 4.5 * bend.z) / (3.4 + 2.6 * bulge)), 2.0));
    float dust = clamp(lane * (1.7 * smoothstep(0.40, 0.92, ridge * 0.72 + cloud * 0.5)) + 0.35 * smoothstep(0.52, 0.80, fine) * exp(-d * d), 0.0, 1.0);
    dust *= 0.45 + 0.55 * clamp(lump(l, 20.0, 60.0) + lump(l, 180.0, 60.0) * 0.8 + lump(l, 300.0, 50.0), 0.0, 1.0);
    float glow = body * bright * (0.14 + 1.55 * smoothstep(0.30, 0.74, cloud)) * (0.45 + 1.05 * fine);
    vec3 warm = mix(vec3(0.42, 0.58, 1.0), vec3(1.0, 0.85, 0.70), clamp(bulge * 0.7 + 0.9 * smoothstep(0.40, 0.95, glow), 0.0, 1.0));
    vec3 c = warm * glow * (1.0 - 0.90 * dust) + vec3(0.20, 0.10, 0.12) * dust * glow * 0.25;
    // Clouds of glowing hydrogen
    float pink = smoothstep(0.62, 0.84, fbm(p * 15.0 + 40.0)) * exp(-d * d * 2.0);
    c += vec3(0.80, 0.14, 0.34) * pink * bright * 0.16;
    c *= smoothstep(42.0, 30.0, abs(b));
    gl_FragColor = vec4(sqrt(clamp(c * 0.62, 0.0, 1.0)), 1.0);
  }
`;

export const SKY_FRAGMENT = /* glsl */ `
  varying vec3 vFar;
  uniform sampler2D uMilky;
  uniform float uLand;    // the ground and the sea, 0 when the sky is only a globe
  uniform float uGrid;    // fine circles on the globe
  uniform float uLight;   // the light of the night
  uniform float uTime;
  uniform float uPixel;   // angle of a pixel in the middle of the picture
  uniform vec3 uGlitter;  // direction of the star that shines on the sea, in the frame of the land
  uniform float uShine;
  ${TURN}${HORIZON}
  const float PI = 3.14159265;

  float hash2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash2(i), hash2(i + vec2(1, 0)), f.x), mix(hash2(i + vec2(0, 1)), hash2(i + vec2(1, 1)), f.x), f.y); }

  vec3 milky(vec3 v) {
    const mat3 G = mat3(-0.0548756, 0.4941094, -0.8676661, -0.8734371, -0.4448296, -0.1980764, -0.4838350, 0.7469823, 0.4559838);
    vec3 g = G * v;
    float b = degrees(asin(clamp(g.z, -1.0, 1.0)));
    if (abs(b) > 41.9) return vec3(0.0);
    vec2 uv = vec2(atan(g.y, g.x) / (2.0 * PI), b / 84.0 + 0.5);
    uv.x = fract(uv.x);
    // The seam of the angle must not blur
    vec2 dx = dFdx(uv), dy = dFdy(uv);
    dx.x -= floor(dx.x + 0.5); dy.x -= floor(dy.x + 0.5);
    vec3 c = textureGrad(uMilky, uv, dx, dy).rgb;
    return c * c;
  }
  /** The air of the night: deep blue overhead, violet lower, and the last of the sunset in the south-west */
  vec3 air(vec3 h) {
    float up = max(h.z, 0.0);
    float west = 0.5 + 0.5 * dot(normalize(h.xy + 1e-5), normalize(vec2(0.86, 0.5)));
    vec3 c = mix(vec3(0.0075, 0.0125, 0.042), vec3(0.0022, 0.0042, 0.0185), smoothstep(0.0, 0.62, up));
    c += vec3(0.0085, 0.0175, 0.050) * exp(-up * 6.0) * (0.55 + 0.6 * west);
    c += vec3(0.46, 0.185, 0.045) * exp(-up * 21.0) * pow(west, 5.0);
    c += vec3(0.040, 0.018, 0.052) * exp(-up * 7.0) * pow(west, 4.0);
    c += vec3(0.010, 0.030, 0.034) * exp(-up * 9.0) * (1.0 - west);
    return c;
  }

  float box(vec2 p, vec2 b, float soft) { vec2 d = abs(p) - b; return 1.0 - smoothstep(-soft, soft, max(d.x, d.y)); }
  float disc(vec2 p, float r, float soft) { return 1.0 - smoothstep(-soft, soft, length(p) - r); }
  /** An observatory on its hill, dark against the sky: the wall, two domes with their slits, and a row of arches. Red: solid. Green: lamplight. */
  vec2 observatory(vec2 q, float s) {
    float solid = 0.0, lamp = 0.0;
    vec2 p = q - vec2(1.06, 0.060);
    solid = max(solid, box(p - vec2(0.0, 0.010), vec2(0.230, 0.050), s));
    solid = max(solid, box(p - vec2(0.0, 0.064), vec2(0.236, 0.0045), s));
    // The great dome on its drum
    solid = max(solid, box(p - vec2(0.045, 0.085), vec2(0.070, 0.026), s));
    solid = max(solid, box(p - vec2(0.045, 0.111), vec2(0.075, 0.0035), s));
    float dome = disc(p - vec2(0.045, 0.114), 0.068, s) * step(0.112, p.y);
    vec2 slit = p - vec2(0.045, 0.114);
    float open = smoothstep(0.0085 + s, 0.0085 - s, abs(slit.x + 0.018 * slit.y / 0.068 + 0.010)) * step(0.020, slit.y);
    solid = max(solid, dome * (1.0 - 0.85 * open));
    lamp = max(lamp, 0.24 * dome * open);
    // The small dome
    solid = max(solid, box(p - vec2(-0.150, 0.078), vec2(0.034, 0.018), s));
    solid = max(solid, disc(p - vec2(-0.150, 0.095), 0.034, s) * step(0.094, p.y));
    // Arches with lamps behind some of them
    float n = floor(p.x / 0.046 + 0.5);
    if (abs(n) < 4.5) {
      vec2 a = vec2(p.x - n * 0.046, p.y - 0.004);
      float arch = max(box(a, vec2(0.0145, 0.020), s), disc(a - vec2(0.0, 0.020), 0.0145, s) * step(0.018, a.y));
      arch *= step(-0.030, p.y);
      lamp = max(lamp, arch * (0.30 + 0.70 * hash1(n + 4.0)) * (0.55 + 0.45 * smoothstep(0.035, -0.02, a.y)));
    }
    // Cypresses
    for (int i = 0; i < 5; i++) {
      float k = float(i);
      vec2 t = p - vec2(k < 2.5 ? -0.285 - 0.030 * k : 0.265 + 0.036 * (k - 3.0), -0.046);
      float tall = 0.075 + 0.045 * hash1(k + 2.0);
      float w = 0.0125 * sin(PI * clamp(pow(clamp(t.y / tall, 0.0, 1.0), 0.62), 0.0, 1.0)) * (0.86 + 0.3 * wave1(t.y * 330.0 + k * 9.0));
      solid = max(solid, smoothstep(w + s, w - s, abs(t.x)) * step(0.0, t.y) * step(t.y, tall));
    }
    return vec2(max(solid, lamp > 0.02 ? 1.0 : 0.0), lamp);
  }

  /** The sea, the hills and the terrace, for directions h in the frame of the land */
  vec3 land(vec3 h, vec3 heaven, float px) {
    float flat_ = max(length(h.xy), 1e-4);
    float a = atan(h.x, h.y), el = h.z / flat_;
    float s = px * (1.0 + el * el) * 0.75;
    vec3 c = heaven;
    vec3 low = air(vec3(h.xy / flat_, 0.012));
    // The sea carries the sky, broken into flakes that lie flatter with distance
    float d = 1.0 / max(-el, 0.004);
    vec2 w = vec2(a * 34.0, log(d) * 15.0);
    float drift = uTime * 0.16;
    float chop = noise2(w * vec2(1.0, 2.6) + vec2(drift, -drift * 0.7)) + 0.55 * noise2(w * vec2(2.7, 6.4) - vec2(drift * 1.4, drift)) + 0.3 * noise2(w * vec2(7.0, 13.0) + vec2(0.0, drift * 2.0));
    chop = chop / 1.85 - 0.5;
    vec3 back = air(normalize(vec3(h.xy / flat_, clamp(-el * 0.9 + 0.34 * chop + 0.05, 0.004, 1.0))));
    vec3 sea = back * (0.62 + 0.9 * chop) * mix(1.0, 0.42, smoothstep(0.0, 0.5, -el));
    // The path of the brightest low star on the water
    float da = a - atan(uGlitter.x, uGlitter.y);
    float path = exp(-pow(da / (0.012 + 0.10 * -el), 2.0)) * smoothstep(0.10, 0.34, chop + 0.10) * smoothstep(0.62, 0.02, -el);
    sea += vec3(0.55, 0.68, 1.0) * path * uShine;
    c = mix(sea, c, smoothstep(-s, s, el));
    // Hills fade towards the colour of the air behind them
    float far = farHills(a), near = nearHills(a);
    c = mix(c, (low * vec3(0.07, 0.10, 0.17) + vec3(0.0015, 0.0025, 0.0065)) * mix(0.8, 2.2, exp(-max(el, 0.0) * 26.0)), smoothstep(-s, s, far - el) * smoothstep(-s, s, el));
    // The coast runs slantwise from the horizon towards the terrace
    float shore = (0.60 * pow(smoothstep(0.10, 1.6, a), 1.5) + 0.012 * (wave1(a * 24.0) + 0.5 * wave1(a * 71.0)) * smoothstep(0.12, 0.6, a)) * (1.0 - smoothstep(2.4, 3.0, a));
    float ground = smoothstep(-s, s, el + shore) * smoothstep(-s, s, near + 0.0005 - el) * step(0.10, a);
    float scrub = 0.80 + 0.25 * smoothstep(0.25, 0.0, near - el) * smoothstep(-0.1, 0.0, el);
    c = mix(c, (low * 0.012 + vec3(0.0010, 0.0018, 0.0050)) * scrub, ground);
    c += vec3(0.018, 0.028, 0.055) * exp(-pow((el + shore) / (0.0016 + s), 2.0)) * smoothstep(-0.004, -0.02, el) * step(0.10, a) * step(a, 2.6) * (0.4 + 0.8 * noise2(vec2(a * 90.0, drift)));
    // Lamps of a few farms on the dark hills
    vec2 farm = vec2(a / 0.035, el / 0.022);
    vec2 cell_ = floor(farm);
    vec2 spot = (fract(farm) - 0.5 - 0.6 * (vec2(hash2(cell_), hash2(cell_ + 7.0)) - 0.5)) * vec2(0.035, 0.022);
    float lampOn = step(0.955, hash2(cell_ + 3.0)) * step(-0.10, el) * step(el, near - 0.012) * step(0.0, el + shore - 0.02) * step(0.35, a);
    c += vec3(1.0, 0.55, 0.20) * lampOn * 0.75 * exp(-dot(spot, spot) / (0.0000022 + s * s)) * (0.35 + 0.65 * hash2(cell_ + 5.0));
    vec2 house = observatory(vec2(a, el), s);
    c = mix(c, low * 0.055 + vec3(0.0006, 0.0008, 0.0020), house.x);
    c += vec3(1.0, 0.52, 0.18) * house.y * 0.62;

    // The terrace, 1.6 m below the eye, and its balustrade 2.4 m away
    float lampA = a + 1.36;
    float warm = exp(-lampA * lampA * 1.7);
    if (el < -0.255) {
      float r = 2.4;
      float y = 1.6 + el * r;              // height above the floor on the ring of the balustrade
      float ps = s * r;
      if (el < -1.6 / r) {
        // The floor: squares of stone laid on their corners, with narrow bands between
        vec2 f = h.xy * (1.6 / max(-h.z, 1e-3));
        float fp = px * 1.6 * (1.0 + dot(f, f) / 2.56);
        vec2 g = mat2(0.7071, -0.7071, 0.7071, 0.7071) * f / 0.46;
        vec2 cell = floor(g), e = abs(fract(g) - 0.5);
        float gap = smoothstep(0.476 - fp * 2.0, 0.476 + fp * 2.0, max(e.x, e.y));
        float star = smoothstep(fp * 3.0, -fp * 3.0, abs(e.x + e.y - 0.40) - 0.012) + smoothstep(fp * 3.0, -fp * 3.0, abs(max(e.x, e.y) - 0.283) - 0.012);
        float tone = 0.75 + 0.5 * hash2(cell) + 0.35 * (noise2(f * 16.0) - 0.5);
        vec2 lampAt = vec2(sin(-1.36), cos(-1.36)) * 2.0;
        float lit = 1.0 / (1.0 + 1.6 * dot(f - lampAt, f - lampAt));
        c = (vec3(0.0042, 0.0054, 0.0125) + vec3(0.060, 0.023, 0.006) * lit) * tone * (1.0 - 0.72 * gap) * (1.0 - 0.34 * clamp(star, 0.0, 1.0));
        c *= smoothstep(r, r - 0.5, length(f)) * 0.4 + 0.6;
      } else {
        float solid = 0.0, nx = 0.0, shade = 1.0;
        // Between posts, turned balusters
        float step_ = PI / 30.0;
        float id = floor(a / step_ + 0.5);
        float x = (a - id * step_) * r;
        bool post = mod(id, 10.0) < 0.5;
        float t = clamp((y - 0.16) / 0.62, 0.0, 1.0);
        float half_ = post ? 0.105 : 0.028 + 0.040 * exp(-pow((t - 0.30) / 0.17, 2.0)) + 0.012 * exp(-pow((t - 0.74) / 0.10, 2.0)) + 0.018 * smoothstep(0.90, 0.96, t) + 0.020 * smoothstep(0.10, 0.04, t);
        solid = smoothstep(half_ + ps, half_ - ps, abs(x));
        nx = clamp(x / half_, -1.0, 1.0);
        float rail = smoothstep(0.785 - ps, 0.785 + ps, y), plinth = smoothstep(0.155 + ps, 0.155 - ps, y);
        float bar = max(rail, plinth);
        solid = max(solid, bar) * smoothstep(0.955 + ps, 0.955 - ps, y);
        float side = post ? 0.5 : 0.5 + 0.5 * dot(vec2(nx, sqrt(1.0 - nx * nx)), normalize(vec2(-sign(lampA) * min(abs(lampA) * 3.0, 1.0), 0.6)));
        side = mix(side * side, 0.62, bar);
        float mould = 1.0 - 0.45 * bar * (smoothstep(0.010 + ps, 0.0, abs(y - 0.905)) + smoothstep(0.008 + ps, 0.0, abs(y - 0.83)) + smoothstep(0.008 + ps, 0.0, abs(y - 0.06)));
        float grit = 0.82 + 0.36 * noise2(vec2(a * 90.0, y * 60.0));
        vec3 stone = (vec3(0.0075, 0.0100, 0.0235) * (0.4 + side) + vec3(0.17, 0.064, 0.017) * warm * side) * mould * grit;
        stone += vec3(0.030, 0.040, 0.080) * smoothstep(0.935 - ps, 0.950, y);
        c = mix(c, stone, solid);
      }
    }
    // A lantern stands on the rail and lights the stone
    vec2 q = vec2((a + PI / 3.0 * 1.3) * 2.4, 1.6 + el * 2.4 - 0.955);
    if (abs(q.x) < 0.9 && q.y > -0.3 && q.y < 1.1) {
      float ls = s * 2.4;
      float body = box(q - vec2(0.0, 0.135), vec2(0.058 + 0.012 * q.y, 0.105), ls);
      float bars = max(smoothstep(0.0055 + ls, 0.0055 - ls, abs(abs(q.x) - 0.056 - 0.012 * q.y)), smoothstep(0.004 + ls, 0.004 - ls, abs(q.x)));
      float cap = max(box(q - vec2(0.0, 0.015), vec2(0.074, 0.014), ls), smoothstep(0.078 - (q.y - 0.24) * 0.9 + ls, 0.078 - (q.y - 0.24) * 0.9 - ls, abs(q.x)) * step(0.238, q.y) * step(q.y, 0.31));
      float loop = smoothstep(0.005 + ls, 0.005 - ls, abs(length(q - vec2(0.0, 0.336)) - 0.026));
      float flick = 0.94 + 0.06 * sin(uTime * 7.0) * sin(uTime * 3.1);
      vec2 fl = q - vec2(0.0, 0.120);
      float flame = exp(-pow(fl.x / (0.013 - 0.05 * min(fl.y, 0.0) * 0.0), 2.0) - pow((fl.y - 0.012) / 0.040, 2.0));
      vec3 glass = vec3(1.0, 0.50, 0.16) * (0.24 + 0.85 * exp(-dot(fl, fl) * 240.0)) * flick + vec3(2.4, 1.55, 0.75) * flame;
      c = mix(c, glass, body);
      c = mix(c, vec3(0.012, 0.010, 0.014) + vec3(0.10, 0.045, 0.012) * step(q.y, 0.25), max(body * bars, max(cap, loop)));
      c += vec3(1.0, 0.42, 0.12) * 0.13 * exp(-dot(fl, fl) * 14.0) * flick;
    }
    return c;
  }

  float thin(float d, float w) { return clamp(0.5 + w - d, 0.0, 1.0); }
  void main() {
    vec3 ray = normalize(vFar - cameraPosition);
    float b = dot(ray, cameraPosition), c0 = dot(cameraPosition, cameraPosition) - 1.0;
    float disk = b * b - c0;
    vec3 c = vec3(0.0016, 0.0022, 0.0066) + vec3(0.004, 0.005, 0.014) * exp(-3.0 * max(-disk, 0.0));
    if (disk > 0.0) {
      float root = sqrt(disk);
      float away = -b + root;
      vec3 w = cameraPosition + ray * away;
      vec3 h = normalize(toLand(w));
      float px = uPixel * away / max(root, 0.12);
      vec3 heaven = air(h);
      // Seen from outside, the globe is only the thinnest air
      float out_ = smoothstep(-0.02, 0.35, c0);
      vec3 pale = vec3(0.0045, 0.0062, 0.0190) * (1.0 + 1.6 * pow(1.0 - root, 3.0));
      heaven = mix(heaven, pale, out_);
      heaven += milky(worldToSky(w)) * mix(0.42 * smoothstep(-0.02, 0.45, h.z), 0.11, 1.0 - uLand);
      if (uLand > 0.001 && h.z < 0.30) heaven = mix(heaven, land(h, heaven, px), uLand);
      c = heaven;
      if (uGrid > 0.001) {
        // Circles every 15 degrees, on the far half and on the near one
        for (int i = 0; i < 2; i++) {
          if (i == 1 && c0 < 0.0) break;
          vec3 g = worldToSky(i == 0 ? w : cameraPosition + ray * (-b - root));
          float p2 = uPixel * (i == 0 ? away : -b - root) / max(root, 0.12);
          float dec = asin(clamp(g.z, -1.0, 1.0)), ra = atan(g.y, g.x);
          float q15 = PI / 12.0;
          float m = thin(abs(fract(dec / q15 + 0.5) - 0.5) * q15 / p2, 0.35);
          m = max(m, thin(abs(fract(ra / q15 + 0.5) - 0.5) * q15 * cos(dec) / p2, 0.35) * step(abs(dec), 1.32));
          c += vec3(0.16, 0.24, 0.52) * m * uGrid * (i == 0 ? 0.10 : 0.16) * clamp(root * 1.8, 0.0, 1.0);
        }
        // The rim of the glass
        c += vec3(0.30, 0.42, 0.85) * uGrid * step(0.0, c0) * (0.34 * exp(-root * 26.0) + 0.055 * exp(-root * 5.0));
      }
    }
    gl_FragColor = vec4(c * uLight, 1.0);
  }
`;

/** Colour of a star by its B−V, a little richer than the eye sees it */
const TINT = /* glsl */ `
  vec3 tint(float bv) {
    vec3 c = mix(vec3(0.58, 0.72, 1.0), vec3(1.0, 0.97, 0.94), smoothstep(-0.25, 0.42, bv));
    c = mix(c, vec3(1.0, 0.80, 0.52), smoothstep(0.45, 1.15, bv));
    return mix(c, vec3(1.0, 0.56, 0.30), smoothstep(1.2, 1.9, bv));
  }
`;

export const STAR_VERTEX = /* glsl */ `
  attribute vec3 aStar;   // brightness, colour, luck
  uniform float uRows;    // height of the picture in pixels
  uniform float uSharp;   // pixels to a CSS pixel
  uniform float uTime;
  uniform float uLand;
  uniform float uFall;    // 0 in the sky, 1 when every star has reached the plane
  uniform float uPlane;   // distance of the plane from the south pole
  uniform float uCut;     // whether the drawing ends at the tropic
  uniform float uSeen;
  uniform float uSize;
  uniform float uSparkle;
  varying vec3 vColour;
  varying float vSpike;
  ${TURN}${HORIZON}${TINT}
  void main() {
    vec3 w = skyToWorld(position);
    vec3 h = toLand(w);
    float up = 1.0;
    if (uLand > 0.0) {
      float a = atan(h.x, h.y), el = h.z / max(length(h.xy), 1e-4);
      float edge = max(0.0, max(farHills(a), nearHills(a)));
      if (abs(a - 1.06) < 0.235) edge = max(edge, 0.128);
      if (abs(a - 1.105) < 0.085) edge = max(edge, 0.250);
      // Low stars are dimmed by the depth of the air
      up = mix(1.0, smoothstep(edge - 0.001, edge + 0.006, el) * (0.42 + 0.58 * smoothstep(0.0, 0.35, h.z)), uLand);
    }
    float mag = aStar.x;
    vec2 q = w.xy / max(1.0 + w.z, 0.02);
    vec3 at = w;
    float bright = pow(10.0, -0.40 * 0.66 * mag);
    float seen = uSeen * up;
    if (uFall > 0.0) {
      float t = clamp(uFall * 1.7 - aStar.z * 0.7, 0.0, 1.0);
      t = t * t * (3.0 - 2.0 * t);
      at = mix(w, vec3(q * uPlane, uPlane - 1.0), t);
      seen *= smoothstep(0.0, 0.06, t) * smoothstep(3.6, 2.4, length(q));
      seen *= mix(1.0, smoothstep(1.53, 1.50, length(q)), uCut);
    }
    gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.0);
    if (gl_Position.w < 0.02) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    float twinkle = 1.0 + uSparkle * 0.26 * sin(uTime * (2.2 + 3.7 * aStar.z) + aStar.z * 90.0) * (1.0 - 0.75 * smoothstep(0.1, 0.8, h.z));
    float size = uSize * uSharp * (1.9 + 11.0 * pow(bright, 0.80));
    vSpike = smoothstep(0.22, 0.95, bright);
    size *= mix(1.0, 2.1, vSpike);
    gl_PointSize = clamp(size, 1.6 * uSharp, uRows * 0.12);
    vColour = tint(aStar.y) * seen * twinkle * (0.26 + 2.3 * min(bright, 1.5));
  }
`;

export const STAR_FRAGMENT = /* glsl */ `
  varying vec3 vColour;
  varying float vSpike;
  void main() {
    vec2 p = gl_PointCoord * 2.0 - 1.0;
    float r = length(p);
    if (r > 1.0) discard;
    float tight = mix(1.0, 2.1, vSpike);
    float core = exp(-pow(r * 3.1 * tight, 2.0));
    float halo = 0.050 * vSpike * (1.0 / (0.06 + r * r * 5.0) - 0.19);
    // Fine glints up, down and across
    vec2 a = abs(p);
    float glint = vSpike * (exp(-a.x * 58.0) * exp(-a.y * 4.6) + exp(-a.y * 58.0) * exp(-a.x * 4.6)) * smoothstep(1.0, 0.5, r);
    gl_FragColor = vec4(vColour * (core * 1.5 + max(halo, 0.0) + 0.42 * glint) + vec3(0.7) * core * core * vSpike * length(vColour) * 0.5, 1.0);
  }
`;

const RIBBON = /* glsl */ `
  uniform vec2 uView;     // the picture in pixels
  /** A strip of constant width on the screen between two points, cut off behind the eye */
  vec4 ribbon(vec3 a, vec3 b, float t, float side, float wide) {
    vec4 p = projectionMatrix * viewMatrix * vec4(a, 1.0), q = projectionMatrix * viewMatrix * vec4(b, 1.0);
    const float near = 0.03;
    if (p.w < near && q.w < near) return vec4(2.0, 2.0, 2.0, 1.0);
    if (p.w < near) p = mix(p, q, (near - p.w) / (q.w - p.w));
    if (q.w < near) q = mix(q, p, (near - q.w) / (p.w - q.w));
    vec2 along = (q.xy / q.w - p.xy / p.w) * uView;
    vec2 across = normalize(vec2(-along.y, along.x) + 1e-6);
    vec4 at = mix(p, q, t);
    at.xy += across * side * wide * 2.0 / uView * at.w;
    return at;
  }
`;

/** Threads of light from the stars to the south pole of the sky */
export const THREAD_VERTEX = /* glsl */ `
  attribute vec3 aAt;     // the star, or an angle round a circle
  attribute vec4 aStar;   // brightness, colour, luck, number
  uniform vec4 uRing;     // pole and level of a circle that the threads start from
  uniform float uOnRing;
  uniform float uPlane;
  uniform float uBelow;   // draw the part from the plane down to the pole
  uniform float uLand;
  uniform float uGrow;    // how far the lines have run up from the pole
  uniform float uSeen;
  uniform float uHeld;    // the number of the chosen star
  uniform float uWide;
  uniform float uTime;
  uniform float uCut;
  varying float vSide;
  varying float vHalf;
  varying float vAlong;
  varying vec3 vColour;
  ${TURN}${HORIZON}${TINT}${RIBBON}
  void main() {
    vec3 w = skyToWorld(aAt);
    if (uOnRing > 0.5) {
      vec3 n = uRing.xyz;
      vec3 u = normalize(cross(n, abs(n.x) < 0.8 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0))), v = cross(n, u);
      w = n * uRing.w + sqrt(1.0 - uRing.w * uRing.w) * (u * cos(aAt.x) + v * sin(aAt.x));
    }
    vec2 q = w.xy / max(1.0 + w.z, 0.02);
    vec3 pole = vec3(0.0, 0.0, -1.0), foot = vec3(q * uPlane, uPlane - 1.0);
    float total = length(w - pole), first = length(foot - pole);
    float grown = clamp(uGrow * 1.6 - aStar.z * 0.6, 0.0, 1.0) * total;
    vec3 a = pole, b = foot;
    float lit;
    if (uBelow > 0.5) { b = mix(pole, foot, clamp(grown / first, 0.0, 1.0)); }
    else { a = foot; b = mix(foot, w, clamp((grown - first) / max(total - first, 1e-4), 0.0, 1.0)); }
    float t = position.x;
    float held = step(abs(aStar.w - uHeld), 0.1);
    float wide = uWide * (1.0 + 0.9 * held);
    vHalf = wide;
    vSide = position.y * (wide + 1.0);
    gl_Position = ribbon(a, b, t, position.y, wide + 1.0);
    vAlong = uBelow > 0.5 ? -t : 1.0 - t; // 0 at the star, 1 at the plane
    float up = mix(1.0, smoothstep(-0.008, 0.012, toLand(w).z), uLand * (1.0 - uOnRing));
    float bright = clamp(0.95 - 0.17 * aStar.x, 0.16, 1.1);
    vColour = mix(tint(aStar.y), vec3(1.0, 0.86, 0.62), 0.35) * uSeen * bright * up * step(length(q), mix(2.6, 1.5237, uCut));
    vColour = mix(vColour, vec3(1.0, 0.90, 0.68) * 2.6 * uSeen * up, held);
  }
`;

export const THREAD_FRAGMENT = /* glsl */ `
  varying float vSide;
  varying float vHalf;
  varying float vAlong;
  varying vec3 vColour;
  uniform float uTime;
  uniform float uBelow;
  uniform float uFlow;
  uniform vec2 uView;
  void main() {
    float a = clamp(vHalf + 0.5 - abs(vSide), 0.0, 1.0);
    // Brightest where it gathers, with a slow pulse running down
    float k = uBelow > 0.5 ? 0.50 : 0.26 + 0.74 * pow(vAlong, 2.2);
    float pulse = uFlow * exp(-pow((fract(vAlong * 0.5 - uTime * 0.045 + vColour.b * 7.0) - 0.5) * 16.0, 2.0));
    gl_FragColor = vec4(vColour * a * (k + pulse * 0.5) * mix(1.0, 0.30, smoothstep(0.76, 0.84, gl_FragCoord.y / uView.y)), 1.0);
  }
`;

/** A circle of the sky, on the globe or carried down along the threads to the plane */
export const RING_VERTEX = /* glsl */ `
  uniform vec4 uRing;     // pole and level
  uniform float uDown;    // 0 on the globe, 1 on the plane
  uniform float uPlane;
  uniform float uDraw;
  uniform float uWide;
  varying float vSide;
  varying float vAlong;
  varying float vAway;
  ${RIBBON}
  vec3 place(float a) {
    vec3 n = uRing.xyz;
    vec3 u = normalize(cross(n, abs(n.x) < 0.8 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0))), v = cross(n, u);
    vec3 w = n * uRing.w + sqrt(1.0 - uRing.w * uRing.w) * (u * cos(a) + v * sin(a));
    return mix(w, vec3(w.xy / (1.0 + w.z) * uPlane, uPlane - 1.0), uDown);
  }
  void main() {
    float step_ = 6.2831853 / 360.0;
    vec3 a = place(position.x), b = place(position.x + step_);
    vSide = position.y * (uWide + 1.0);
    vAlong = position.x / 6.2831853;
    gl_Position = ribbon(a, b, 0.0, position.y, uWide + 1.0);
    vAway = dot(normalize(mix(a, vec3(0.0, 0.0, 1.0), uDown)), normalize(cameraPosition));
  }
`;

export const RING_FRAGMENT = /* glsl */ `
  varying float vSide;
  varying float vAlong;
  varying float vAway;
  uniform float uWide;
  uniform float uDraw;
  uniform vec3 uColour;
  void main() {
    if (vAlong > uDraw) discard;
    float a = clamp(uWide + 0.5 - abs(vSide), 0.0, 1.0);
    gl_FragColor = vec4(uColour * a * mix(0.42, 1.0, smoothstep(-0.25, 0.25, vAway)), 1.0);
  }
`;

export const BRASS_VERTEX = /* glsl */ `
  uniform float uPlane;
  varying vec2 vAt;       // in units of the equator on the brass
  varying vec3 vWorld;
  void main() {
    vAt = position.xy;
    vWorld = vec3(position.xy * uPlane, uPlane - 1.0);
    gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
  }
`;

export const BRASS_FRAGMENT = /* glsl */ `
  varying vec2 vAt;
  varying vec3 vWorld;
  uniform sampler2D uLace;    // depth in the metal, and what is cut into it
  uniform sampler2D uThrone;
  uniform sampler2D uHours;
  uniform float uLaceHalf;
  uniform vec3 uThroneBox;    // half width, foot, height
  uniform float uMetal;       // the lacework: 0 none, 0 to 1 its outline runs round, 1 to 2 it fills
  uniform float uPlate;       // the plate and its rim: 0 none, 1 whole
  uniform float uSwing;       // which way the light plays
  uniform float uHorizon;     // the horizon line lights up
  uniform vec4 uHeight;       // height of the chosen star: its sine, how strongly it is shown, and where it lies
  ${TURN}${HORIZON}
  const float PI = 3.14159265;
  const float EDGE = 1.52363;
  float hash2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash2(i), hash2(i + vec2(1, 0)), f.x), mix(hash2(i + vec2(0, 1)), hash2(i + vec2(1, 1)), f.x), f.y); }
  float line(float d, float w, float px) { return clamp((w * 0.5 + px * 0.5 - abs(d)) / px, 0.0, 1.0) * min(1.0, w / px + 0.25); }
  float every(float x, float step_) { return (fract(x / step_ + 0.5) - 0.5) * step_; }

  /** What the metal mirrors: a warm lamp low on the left, the cold sky from the upper right, and darkness */
  vec3 around(vec3 r, float soft, float pale) {
    vec3 lamp = normalize(vec3(-0.62 + 0.10 * uSwing, -0.20, 0.76)), moonless = normalize(vec3(0.55 - 0.12 * uSwing, 0.62, 0.56));
    float a = max(dot(r, lamp), 0.0), b = max(dot(r, moonless), 0.0);
    vec3 c = vec3(1.0, 0.63, 0.30) * (0.74 * pow(a, soft) + 0.17 * pow(a, 3.0));
    c += vec3(0.62, 0.70, 0.86) * (0.62 * pow(b, soft * 0.8) + 0.10 * pow(b, 2.5));
    c += vec3(0.95, 0.72, 0.42) * pale * smoothstep(0.80, 0.99, r.z); // the pale stone of the terrace behind the visitor
    // A window of light that slides over the bends
    float bar = smoothstep(0.10, 0.0, abs(r.x * 0.9 + r.y * 0.45 - 0.30 * uSwing + 0.10));
    c += vec3(1.0, 0.80, 0.55) * 0.20 * bar;
    return c + vec3(0.030, 0.026, 0.034);
  }
  /** Turned metal shines in a bow, not a spot */
  float bow(vec2 along, vec3 v, vec3 l, float sharp) {
    vec3 half_ = normalize(v + l);
    float t = dot(vec3(along, 0.0), half_);
    return pow(max(1.0 - t * t, 0.0), sharp);
  }

  void main() {
    vec2 p = vAt;
    float r = length(p);
    float px = max(length(dFdx(p)), length(dFdy(p))); // units of the brass per pixel
    vec3 v = normalize(cameraPosition - vWorld);
    vec2 out_ = p / max(r, 1e-4), round_ = vec2(-out_.y, out_.x);
    vec3 lampDir = normalize(vec3(-0.62 + 0.10 * uSwing, -0.20, 0.76)), skyDir = normalize(vec3(0.55, 0.62, 0.56));
    // Lamplight falls off across the disc
    float lamp = 0.34 + 0.62 * exp(-0.26 * dot(p - vec2(-1.5, -0.9), p - vec2(-1.5, -0.9)));
    const vec3 GOLD = vec3(1.0, 0.68, 0.27);
    vec3 c = vec3(0.0);
    float alpha = 0.0;

    // The lacework turns with the stars: 6 hours of right ascension is up in the drawing
    vec2 q = vec2(uTurn.y * p.x + uTurn.x * p.y, uTurn.y * p.y - uTurn.x * p.x);
    vec2 uv = q / (2.0 * uLaceHalf) + 0.5;
    bool on = max(abs(q.x), abs(q.y)) < uLaceHalf;

    if (uPlate > 0.001 && p.y < 3.0) {
      float grow = uPlate * 1.02;
      // ---- the plate
      if (r < EDGE + 0.02) {
        float shown = smoothstep(EDGE + 0.02 - 1.55 * grow, EDGE + 0.14 - 1.62 * grow, r);
        if (uPlate > 0.995) shown = 1.0;
        vec3 w = vec3(2.0 * p, 1.0 - r * r) / (1.0 + r * r);
        vec3 h = toLand(w);
        float alt = asin(clamp(h.z, -1.0, 1.0)), az = atan(h.x, h.y);
        float unit = 0.5 * (1.0 + r * r); // brass per radian of sky
        float brush_ = 0.5 + 0.5 * noise2(vec2(r * 420.0, atan(p.y, p.x) * 3.0));
        float bowLamp = bow(round_, v, lampDir, 26.0), bowSky = bow(round_, v, skyDir, 20.0);
        vec3 base = vec3(0.020, 0.0115, 0.0058) * (0.4 + lamp) + GOLD * vec3(1.0, 0.72, 0.50) * (0.085 * bowLamp * lamp) * (0.7 + 0.5 * brush_) + vec3(0.022, 0.034, 0.066) * bowSky * (0.7 + 0.5 * brush_);
        // Old metal: stained in clouds, darker below the horizon
        base *= 0.62 + 0.60 * noise2(p * 3.1 + 5.0) * noise2(p * 9.0 + 2.0) + 0.22 * noise2(p * 34.0);
        float day = smoothstep(-px, px, alt * unit);
        base *= mix(0.55, 1.0, day);

        // ---- what is cut into it, each line in its true place
        vec2 dir = normalize(vec2(dFdx(alt), dFdy(alt)) + 1e-7);
        float glintA = pow(abs(dot(dir, normalize(vec2(-0.75, -0.55 + 0.25 * uSwing)))), 5.0);
        vec2 dir2 = vec2(-dir.y, dir.x);
        float glintB = pow(abs(dot(dir2, normalize(vec2(-0.75, -0.55 + 0.25 * uSwing)))), 5.0);
        const float D = PI / 180.0;
        float cutA = 0.0, cutB = 0.0;
        if (alt > -0.02) {
          float up = step(0.0, alt);
          cutA = 0.95 * line(every(alt, 10.0 * D) * unit, 0.0085, px) * up;
          cutA = max(cutA, 0.62 * line(every(alt, 5.0 * D) * unit, 0.0050, px) * up);
          float fine = smoothstep(2.6, 5.0, 1.0 * D * unit / px);
          cutA = max(cutA, 0.30 * fine * line(every(alt, 1.0 * D) * unit, 0.0022, px) * up);
          float ring_ = cos(alt) * unit;
          float keep = smoothstep(82.0 * D, 80.0 * D, alt);
          cutB = 0.72 * line(every(az, 10.0 * D) * ring_, 0.0050, px) * up * keep;
          cutB = max(cutB, 0.30 * line(every(az, 5.0 * D) * ring_, 0.0030, px) * up * smoothstep(66.0 * D, 64.0 * D, alt));
        }
        float dec = asin(clamp(w.z, -1.0, 1.0));
        if (day < 0.99) {
          // Below it, the night in twelve equal parts, however long it is
          float hour = atan(w.x, w.y); if (hour < 0.0) hour += 2.0 * PI;
          float half_ = acos(clamp(-tan(dec) * uLat.y / uLat.x, -1.0, 1.0));
          float night = max(2.0 * PI - 2.0 * half_, 1e-3);
          float u = (hour - half_) / night * 12.0;
          float gap = night / 12.0 * cos(dec) * unit;
          float under = 1.0 - day;
          cutB = max(cutB, 0.80 * line((fract(u + 0.5) - 0.5) * gap, 0.0065, px) * under);
          cutB = max(cutB, 0.24 * line((fract(u * 6.0 + 0.5) - 0.5) * gap / 6.0, 0.0024, px) * under * step(-1.7, -r));
          // The end of twilight, 18 degrees down
          cutA = max(cutA, 0.7 * line((alt + 18.0 * D) * unit, 0.0060, px) * step(0.35, fract(az * 24.0 / PI)));
        }
        float rings = max(line(r - 1.0, 0.0085, px), max(line(r - 0.65633, 0.0085, px), line(r - EDGE + 0.006, 0.010, px)));
        float cross_ = max(line(p.x, 0.0065, px), line(p.y, 0.0065, px) * step(r, 1.52));
        float horizon = line(alt * unit, 0.016, px);
        float facing = 0.24 + 1.9 * bow(round_, v, lampDir, 9.0);
        vec3 cut = GOLD * (cutA * (0.26 + 1.05 * glintA) + cutB * (0.22 + 0.95 * glintB)) + GOLD * max(rings, cross_ * 0.8) * facing * 0.55;
        base = mix(base, base * 0.45, clamp(cutA + cutB, 0.0, 1.0) * 0.5) + 1.25 * cut * (0.34 + 0.72 * lamp);
        base = mix(base, GOLD * (0.55 + 0.6 * lamp), horizon * 0.9);
        base += vec3(0.42, 0.68, 1.0) * uHorizon * (1.15 * horizon + 0.10 * exp(-abs(alt * unit) * 34.0));
        // The circle of the chosen star's height
        if (uHeight.y > 0.001) {
          float off = (alt - asin(uHeight.x)) * unit;
          base += vec3(1.0, 0.86, 0.58) * uHeight.y * (1.0 * line(off, 0.014, px) + 0.08 * exp(-abs(off) * 40.0)) * step(-0.0001, uHeight.x);
        }
        // Shadow of the lacework and of the rim, away from the lamp
        if (uMetal > 1.0) {
          vec2 s = p + vec2(-0.030, -0.014);
          vec2 sq = vec2(uTurn.y * s.x + uTurn.x * s.y, uTurn.y * s.y - uTurn.x * s.x);
          float sd = texture2D(uLace, sq / (2.0 * uLaceHalf) + 0.5).r;
          base *= mix(1.0, 0.26, smoothstep(-0.030, 0.016, sd) * (uMetal - 1.0) * step(length(s), 1.55));
        }
        base *= 0.45 + 0.55 * smoothstep(0.0, 0.10, EDGE + 0.012 - length(p + vec2(-0.035, -0.018)));
        c = base; alpha = shown;
      }
      // ---- the rim, with the crest and the ring on top of it
      float d = min(r - EDGE - 0.010, 1.80 - r);
      vec2 tuv = vec2(p.x / (2.0 * uThroneBox.x) + 0.5, (p.y - uThroneBox.y) / uThroneBox.z);
      vec2 crest = vec2(-1.0, 0.0);
      bool inBox = tuv.x > 0.005 && tuv.x < 0.995 && tuv.y > 0.01 && tuv.y < 0.99;
      if (inBox) crest = texture2D(uThrone, tuv).rg;
      bool onCrest = crest.x > d;
      float deep = max(d, crest.x);
      if (deep > -px) {
        float a = smoothstep(-0.6 * px, 0.6 * px, deep) * smoothstep(0.0, 0.25, uPlate);
        vec3 n = vec3(0.0, 0.0, 1.0);
        float turn = atan(p.x, p.y);           // clockwise from the top, as the hours run
        float ink = 0.0;
        vec3 metal;
        if (onCrest) {
          vec2 e = vec2(0.0032, 0.0);
          vec2 slope = vec2(texture2D(uThrone, tuv + e.xy).r - texture2D(uThrone, tuv - e.xy).r, texture2D(uThrone, tuv + e.yx).r - texture2D(uThrone, tuv - e.yx).r) / (2.0 * e.x * vec2(2.0 * uThroneBox.x, uThroneBox.z));
          float k = clamp(1.0 - deep / 0.024, 0.0, 1.0);
          n = normalize(vec3(-slope * k * 1.15, 0.72));
          ink = crest.y * smoothstep(0.004, 0.010, deep);
          metal = GOLD * around(reflect(-v, n), 9.0, 0.10) * (0.60 + 0.75 * lamp);
        } else {
          float k = clamp(1.0 - deep / 0.018, 0.0, 1.0);
          n = normalize(vec3(out_ * (r < 1.66 ? -1.0 : 1.0) * k * 1.1, 0.8));
          float brush_ = noise2(vec2(r * 520.0, turn * 4.0));
          metal = GOLD * around(reflect(-v, n), 11.0, 0.045) * (0.30 + 0.80 * lamp);
          metal += GOLD * (0.62 * bow(round_, v, lampDir, 150.0) * lamp + 0.10 * bow(round_, v, lampDir, 12.0) * lamp) * (0.55 + 0.8 * brush_) + vec3(0.22, 0.23, 0.26) * bow(round_, v, skyDir, 150.0) * (0.55 + 0.8 * brush_);
          // Degrees, and the hours
          float deg = PI / 180.0;
          float arc = r;
          float one = line(every(turn, deg) * arc, 0.0040, px) * step(1.752, r) * step(r, 1.785) * smoothstep(1.6, 3.0, deg * r / px);
          float five = line(every(turn, 5.0 * deg) * arc, 0.0055, px) * step(1.735, r) * step(r, 1.785);
          float hour = line(every(turn - 7.5 * deg, 15.0 * deg) * arc, 0.0060, px) * step(1.553, r) * step(r, 1.735);
          float bands = max(line(r - 1.735, 0.0050, px), max(line(r - 1.785, 0.0050, px), line(r - 1.553, 0.0050, px)));
          float word = 0.0;
          float t = (r - 1.564) / 0.1615;
          vec2 hv = vec2(turn / (2.0 * PI), t);
          if (t > 0.0 && t < 1.0) {
            vec2 dx = dFdx(hv), dy = dFdy(hv); dx.x -= floor(dx.x + 0.5); dy.x -= floor(dy.x + 0.5);
            word = textureGrad(uHours, vec2(fract(hv.x), hv.y), dx, dy).a;
          }
          ink = max(max(one, five), max(max(hour, bands), word));
        }
        metal *= 0.62 + 0.42 * noise2(p * 5.0) + 0.26 * noise2(p * 23.0);
        metal = mix(metal, metal * 0.10, ink * 0.92);
        c = mix(c * alpha, metal, a) / max(mix(alpha, 1.0, a), 1e-4);
        alpha = mix(alpha, 1.0, a);
      }
    }

    // ---- the lacework, above the plate
    if (uMetal > 0.001 && on) {
      vec2 lace = texture2D(uLace, uv).rg;
      float deep = lace.x;
      float fill = clamp(uMetal - 1.0, 0.0, 1.0);
      float a = smoothstep(-0.6 * px, 0.6 * px, deep) * fill;
      if (a > 0.0) {
        float e = 0.0013;
        vec2 slope = vec2(texture2D(uLace, uv + vec2(e, 0.0)).r - texture2D(uLace, uv - vec2(e, 0.0)).r, texture2D(uLace, uv + vec2(0.0, e)).r - texture2D(uLace, uv - vec2(0.0, e)).r);
        slope /= 4.0 * e * uLaceHalf;
        // Back from the drawing to the brass
        slope = vec2(uTurn.y * slope.x - uTurn.x * slope.y, uTurn.x * slope.x + uTurn.y * slope.y);
        float k = clamp(1.0 - deep / 0.021, 0.0, 1.0);
        vec3 n = normalize(vec3(-slope * k * 1.25 + 0.06 * (vec2(noise2(q * 14.0), noise2(q * 14.0 + 9.0)) - 0.5), 0.74));
        vec3 metal = GOLD * around(reflect(-v, n), 8.0, 0.17) * (0.85 + 1.0 * lamp);
        metal += GOLD * 0.24 * bow(round_, v, lampDir, 18.0) * lamp + vec3(0.12, 0.12, 0.12) * bow(round_, v, skyDir, 30.0);
        metal *= 0.86 + 0.24 * noise2(q * 11.0);
        metal = mix(metal, metal * 0.12, 0.9 * lace.y * smoothstep(0.002, 0.007, deep));
        // The pin in the middle
        float pin = length(p);
        if (pin < 0.080) {
          vec3 m = normalize(vec3(p / 0.080 * smoothstep(0.045, 0.080, pin) * 1.2, 0.8));
          metal = mix(metal, GOLD * around(reflect(-v, m), 12.0, 0.15) * 1.1, smoothstep(0.080, 0.078, pin));
          metal *= 1.0 - 0.85 * (line(pin - 0.040, 0.008, px) + smoothstep(0.014, 0.010, pin));
        }
        c = mix(c * alpha, metal, a) / max(mix(alpha, 1.0, a), 1e-4);
        alpha = mix(alpha, 1.0, a);
      }
      // Before it is metal it is a line of light, running round
      if (uMetal < 2.0) {
        float order = fract(atan(q.x, -q.y) / (2.0 * PI) * 2.0);
        float here = smoothstep(0.0, 0.04, uMetal * 1.05 - order) * (1.0 - smoothstep(1.3, 2.0, uMetal));
        float edge = line(deep, 0.006, px) + 0.10 * exp(-abs(deep) * 60.0);
        vec3 glow = vec3(1.0, 0.74, 0.38) * edge * here;
        c = (c * alpha + glow) ;
        float g = clamp(max(glow.r, alpha), 0.0, 1.0);
        c /= max(g, 1e-4);
        alpha = g;
      }
    }
    if (alpha < 0.002) discard;
    gl_FragColor = vec4(c, alpha);
  }
`;
