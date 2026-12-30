const num = (v: number) => (Number.isInteger(v) ? `${v}.0` : String(v));

/** Your height above the lake, in metres */
const EYE = 55;
/** The land is worked out in a fan around you: how wide, how near and how far it reaches */
const FAN = (320 * Math.PI) / 180;
const NEAR = 24;
const REACH = Math.log(900);
/** Half the width of the picture of the light around a drop, in drop radii, and of the finer picture of the light inside it */
export const AROUND = 7;
export const WITHIN = 1.04;
/** The first reaches farther on the side where the light comes in and goes out */
export const ASTRIDE = -2.6;
/** The most light can be bent and reflected on its way through a drop: in, two chords and a third, out, and straight out */
export const LEGS = 6;
export const WAVES = 20;

const PLACE = /* glsl */ `
  const float PI = 3.14159265;
  vec2 fanPlace(vec2 uv) {
    float a = (uv.x - 0.5) * ${num(FAN)}, r = ${num(NEAR)} * exp(uv.y * ${num(REACH)});
    return r * vec2(sin(a), -cos(a));
  }
`;

const CAMERA = /* glsl */ `
  uniform mat3 uLook;   // right, up and ahead
  uniform float uTan, uShift, uAspect;
  vec4 project(vec3 v, float near, float far) {
    vec3 c = v * uLook;
    float z = (far + near) / (far - near) * c.z - 2.0 * far * near / (far - near);
    return vec4(c.x / (uTan * uAspect), c.y / uTan - uShift * c.z, z, c.z);
  }
`;

const NOISE = /* glsl */ `
  uniform sampler2D uNoise;
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return textureLod(uNoise, (i + f + 0.5) / 256.0, 0.0).x;
  }
  // Five sizes of noise added up, which was done once
  uniform sampler2D uCloud;
  float fbm(vec2 p) { return texture2D(uCloud, p / 32.0).x; }
`;

/** Worked out once: noise in five sizes, which repeats without a seam */
export const CLOUD_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec2 vScreen;
  uniform sampler2D uNoise;
  float noise(vec2 p, float cells) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
    vec4 c = vec4(0.0);
    for (int k = 0; k < 4; k++) c[k] = texture2D(uNoise, (mod(i + vec2(k & 1, k >> 1), cells) + 0.5) / 256.0).x;
    return mix(mix(c.x, c.y, f.x), mix(c.z, c.w, f.x), f.y);
  }
  void main() {
    vec2 p = (0.5 * vScreen + 0.5) * 32.0;
    float s = 0.0, a = 0.5, cells = 32.0;
    for (int i = 0; i < 5; i++) {
      s += a * noise(p + float(i) * vec2(5.0, 11.0), cells);
      a *= 0.5; p *= 2.0; cells *= 2.0;
    }
    gl_FragColor = vec4(s);
  }
`;

/** The storm sky, and the bow in front of it */
const SKY = /* glsl */ `
  uniform sampler2D uBow;
  uniform vec3 uRay;       // the way sunlight travels
  uniform vec3 uSun;       // its colour
  uniform vec2 uWind;
  uniform float uReach;    // how much of the rain the Sun shines on
  uniform float uMist;
  vec3 dusk(vec3 d) {
    float s = max(-dot(d, normalize(vec3(uRay.x, 0.0, uRay.z))), 0.0);
    float low = exp(-7.0 * abs(d.y));
    return uSun * vec3(1.0, 0.62, 0.30) * (0.8 * s * s * s * low + 0.05 * s * s);
  }
  vec3 haze(vec3 d) {
    float a = atan(d.x, -d.z);
    float curtain = fbm(vec2(a * 5.0 + uWind.x * 2.0, 3.0));
    vec3 c = vec3(0.010, 0.019, 0.034) * (0.3 + 1.6 * curtain * curtain * 1.6);
    return mix(c, vec3(0.085, 0.092, 0.102), uMist) + dusk(vec3(d.x, 0.0, d.z)) * 0.8;
  }
  vec3 sky(vec3 d) {
    float e = max(d.y, 0.0);
    vec2 q = d.xz / (e + 0.17);
    float w = fbm(q * 0.62 + uWind);
    float n = fbm(q * 1.25 + 2.2 * w + uWind * 1.6 + 11.0);
    float fine = fbm(q * 4.1 + 3.0 * n + uWind * 2.0);
    // Undersides of storm clouds: deep slate, with paler folds where they thin
    float fold = smoothstep(0.34, 0.68, 0.56 * n + 0.22 * w + 0.24 * fine);
    vec3 c = mix(vec3(0.0012, 0.0026, 0.0062), vec3(0.014, 0.027, 0.049), fold * fold);
    // The low Sun behind you catches the clouds in front
    c += uSun * vec3(0.170, 0.104, 0.040) * smoothstep(0.54, 0.76, n) * smoothstep(0.44, 0.66, fine) * max(dot(d, uRay), 0.0);
    c = mix(c, vec3(0.062, 0.069, 0.079), 0.8 * uMist);
    c += dusk(d) * (0.2 + 1.0 * fold);
    // Rain hangs below them in curtains
    float a = atan(d.x, -d.z);
    float fall = fbm(vec2(a * 7.0 + e * 1.3 + uWind.x * 3.0, e * 0.9 + 5.0));
    float veil = exp(-e * 6.5) * (0.35 + 0.85 * fall);
    return mix(c, haze(d), clamp(veil, 0.0, 1.0));
  }
  // Light sent back by the rain between you and something this far off
  vec3 bow(vec3 d, float away) {
    float a = acos(clamp(dot(d, uRay), -1.0, 1.0));
    vec3 b = texture2D(uBow, vec2(a / (0.5 * PI), 0.5)).rgb;
    float az = atan(d.x, -d.z);
    float thick = 0.45 + 1.10 * fbm(vec2(az * 1.6 - uWind.x * 4.0 + 20.0, d.y * 1.3 + uWind.y * 3.0));
    // The rain hangs in curtains, which show most where the light is spread out
    float a0 = a * 180.0 / PI;
    float curtain = smoothstep(0.30, 0.66, fbm(vec2(az * 7.0 + d.y * 2.6 + uWind.x * 6.0, d.y * 1.3 + 40.0)));
    thick *= mix(0.25 + 1.25 * curtain, 0.80 + 0.35 * curtain, smoothstep(33.0, 40.5, a0));
    return b * uReach * thick * (1.0 - exp(-pow(away / 2200.0, 1.5))) * step(a, 0.5 * PI);
  }
`;

/** What a drop shows is looked up in a wide picture of the world, taken from where you are */
const WORLD = /* glsl */ `
  uniform sampler2D uEnv;
  uniform mat3 uEnvLook;
  uniform float uEnvTan;
  vec3 dusky(vec3 d) {
    float s = max(-dot(d, normalize(vec3(uRay.x, 0.0, uRay.z))), 0.0);
    vec3 up = mix(vec3(0.012, 0.022, 0.038), vec3(0.004, 0.008, 0.016), smoothstep(0.0, 0.6, d.y));
    up += uSun * vec3(1.0, 0.62, 0.30) * (0.8 * s * s * s * exp(-6.0 * abs(d.y)) + 0.05 * s * s);
    vec3 land = uSun * vec3(0.045, 0.040, 0.010);
    return mix(land, up, smoothstep(-0.05, 0.04, d.y));
  }
  vec3 world(vec3 d, float lod) {
    vec3 v = d * uEnvLook;
    vec2 q = v.xy / max(v.z, 0.05) / uEnvTan;
    float inside = smoothstep(1.0, 0.82, max(abs(q.x), abs(q.y))) * step(0.1, v.z);
    vec3 far = dusky(d);
    return inside > 0.0 ? mix(far, textureLod(uEnv, 0.5 + 0.5 * q, lod).rgb, inside) : far;
  }
`;

// ---------------------------------------------------------------- the land

/** Worked out once: height, slope and trees */
export const LAND_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec2 vScreen;
  ${PLACE}
  float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  // Value noise and its slope
  vec3 noised(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0), du = 30.0 * f * f * (f * (f - 2.0) + 1.0);
    float a = hash(i), b = hash(i + vec2(1, 0)), c = hash(i + vec2(0, 1)), d = hash(i + vec2(1, 1));
    return vec3(a + (b - a) * u.x + (c - a) * u.y + (a - b - c + d) * u.x * u.y,
      du * vec2(b - a + (a - b - c + d) * u.y, c - a + (a - b - c + d) * u.x));
  }
  // Hills whose steep parts are smoother, as rain leaves them
  float hills(vec2 p, int octaves) {
    float s = 0.0, a = 0.5;
    vec2 slope = vec2(0.0);
    for (int i = 0; i < 11; i++) {
      if (i >= octaves) break;
      vec3 n = noised(p);
      slope += n.yz;
      s += a * n.x / (1.0 + dot(slope, slope));
      a *= 0.5;
      p = mat2(1.6, 1.2, -1.2, 1.6) * p;
    }
    return s;
  }
  float soft(vec2 p) { return 0.55 * noised(p).x + 0.28 * noised(p * 2.1 + 3.0).x + 0.17 * noised(p * 4.3 + 9.0).x; }
  float bare(vec2 p) {
    float r = length(p);
    vec2 c = (p - vec2(150.0, -770.0)) / vec2(1060.0, 745.0);
    float shore = length(c) + 0.55 * (soft(p / 330.0) - 0.5) + 0.16 * (soft(p / 70.0) - 0.5);
    float land = smoothstep(0.88, 1.7, shore);
    float h = -5.0 + 9.0 * smoothstep(0.82, 1.02, shore) + land * (8.0 + 150.0 * hills(p / 760.0 + 3.1, 9));
    h += smoothstep(1700.0, 7500.0, r) * 1050.0 * hills(p / 2700.0 + 8.7, 11);
    return h;
  }
  // Round tree tops
  float trees(vec2 p, float wood) {
    if (wood < 0.02) return 0.0;
    vec2 i = floor(p / 5.0);
    float top = 0.0;
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
      vec2 k = i + vec2(x, y);
      float a = hash(k + 17.0);
      vec2 q = p / 5.0 - k - 0.2 - 0.6 * vec2(hash(k), hash(k + 91.0));
      top = max(top, step(a, wood) * (0.6 + 0.5 * hash(k + 5.0)) * sqrt(max(0.0, 1.0 - dot(q, q) * 3.0)));
    }
    return 7.0 * top;
  }
  float wooded(vec2 p, float h) {
    float r = length(p);
    return smoothstep(0.49, 0.57, soft(p / 260.0 + 40.0) + 0.14 * (soft(p / 45.0) - 0.2)) * smoothstep(2.0, 6.0, h) * smoothstep(330.0, 190.0, h) * smoothstep(11000.0, 6000.0, r) * smoothstep(450.0, 800.0, r);
  }
  vec2 land(vec2 p) {
    float h = bare(p), wood = wooded(p, h);
    return vec2(h + trees(p, wood * 0.93), wood);
  }
  void main() {
    vec2 uv = 0.5 * vScreen + 0.5;
    vec2 p = fanPlace(uv);
    float e = max(0.35, length(p) * 0.0022);
    vec2 m = land(p);
    float dx = land(p + vec2(e, 0.0)).x - land(p - vec2(e, 0.0)).x, dz = land(p + vec2(0.0, e)).x - land(p - vec2(0.0, e)).x;
    gl_FragColor = vec4(m.x, dx / (2.0 * e), dz / (2.0 * e), m.y);
  }
`;

export const LAND_VERTEX = /* glsl */ `
  uniform sampler2D uLand;
  varying vec2 vUv;
  varying vec3 vAt;
  ${PLACE}
  ${CAMERA}
  void main() {
    vUv = position.xy;
    vec2 p = fanPlace(vUv);
    vAt = vec3(p.x, max(textureLod(uLand, vUv, 0.0).x, 0.0) - ${num(EYE)}, p.y);
    gl_Position = project(vAt, 8.0, 40000.0);
  }
`;

export const GROUND_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  varying vec3 vAt;
  uniform sampler2D uLand;
  uniform float uClock, uTaking;
  const float PI = 3.14159265;
  ${NOISE}
  ${SKY}
  ${WORLD}
  void main() {
    vec4 land = texture2D(uLand, vUv);
    float away = length(vAt);
    vec3 d = vAt / away;
    vec2 p = vAt.xz;
    // Sunlight comes through gaps in the clouds, and the gaps move
    float gap = smoothstep(0.40, 0.56, fbm(p / 900.0 + uWind * 9.0));
    float lit = mix(0.07, 1.0, gap);
    // Gullies and hummocks too small for the shape of the land
    vec2 bump = vec2(fbm(p / 55.0 + 1.0) - fbm(p / 55.0 + vec2(1.12, 1.0)), fbm(p / 55.0 + 1.0) - fbm(p / 55.0 + vec2(1.0, 1.12))) * 3.2;
    vec3 n = normalize(vec3(-land.y + bump.x, 1.0, -land.z + bump.y));
    float rough = 0.45 * fbm(p / 9.0) + 0.75 * fbm(p / 38.0 + 3.0) - 0.08;
    float patches = fbm(p / 210.0);
    vec3 grass = mix(vec3(0.066, 0.108, 0.016), vec3(0.220, 0.150, 0.034), smoothstep(0.35, 0.65, patches));
    grass = mix(grass, vec3(0.105, 0.098, 0.090), smoothstep(0.35, 0.75, length(land.yz)) * smoothstep(60.0, 200.0, land.x));
    vec3 paint = mix(grass * (0.25 + 1.5 * rough), vec3(0.034, 0.050, 0.012) * (0.7 + 0.6 * rough), land.w);
    paint = mix(vec3(0.110, 0.080, 0.042), paint, smoothstep(0.2, 2.4, land.x + 1.2 * rough));
    // Grass and leaves stand up, and from the Sun's side you see their lit faces, even on flat ground
    float sun = 1.1 * max(dot(n, -uRay), 0.0) + 0.24 * max(dot(d, uRay), 0.0) * (0.35 + 0.65 * smoothstep(-0.5, 0.25, dot(normalize(n + vec3(0.0, 0.02, 0.0)), normalize(vec3(-uRay.x, 0.35, -uRay.z)))));
    float clear = 1.0 - 0.9 * uMist;
    vec3 c = paint * (uSun * vec3(1.0, 0.80, 0.52) * 7.8 * sun * lit * clear + vec3(0.06, 0.09, 0.15) * (0.5 + 0.5 * n.y));
    // Everything is wet, and at a glance it shines like the sky
    float glance = pow(1.0 - clamp(-dot(n, d), 0.0, 1.0), 5.0);
    c += 0.10 * glance * haze(d) * (0.4 + rough);

    float shore = clamp(0.5 - land.x / max(fwidth(land.x), 1e-3), 0.0, 1.0);
    if (shore > 0.0) {
      // Small waves, flattened where they are finer than a pixel
      float fine = exp(-away / 900.0);
      vec2 w = vec2(0.0);
      vec2 q = vec2(p.x, p.y * 1.0);
      w += (vec2(noise(q / 7.0 + uClock * vec2(0.11, 0.17)), noise(q / 7.0 + 60.0 - uClock * vec2(0.13, 0.10))) - 0.5) * 0.055 * fine;
      w += (vec2(noise(q / 2.3 + uClock * vec2(-0.3, 0.2)), noise(q / 2.3 + 30.0 + uClock * vec2(0.2, 0.3))) - 0.5) * 0.03 * fine * fine;
      w += (vec2(noise(q / 60.0 + uClock * 0.02), noise(q / 60.0 + 9.0)) - 0.5) * 0.012;
      vec3 nw = normalize(vec3(w.x, 1.0, w.y));
      vec3 seen = vec3(0.0);
      // The finest waves smear what is mirrored, mostly up and down
      for (int i = 0; i < 4; i++) {
        vec3 r = reflect(d, normalize(vec3(w.x, 1.0, w.y) + (float(i) - 1.5) * vec3(0.0025, 0.0, 0.013)));
        r.y = abs(r.y);
        vec3 one = sky(r) + bow(r, 1e5);
        vec3 v = r * uEnvLook;
        if (uTaking < 0.5) {
          vec4 hills = texture2D(uEnv, 0.5 + 0.5 * v.xy / max(v.z, 0.05) / uEnvTan);
          one = mix(one, hills.rgb, hills.a);
        }
        seen += 0.25 * one;
      }
      float f = 0.02 + 0.98 * pow(1.0 - clamp(dot(nw, -d), 0.0, 1.0), 5.0);
      // Gusts roughen the water in patches, which catch less of the sky
      float gust = 0.72 + 0.5 * smoothstep(0.35, 0.65, fbm(p / vec2(420.0, 90.0) + uClock * 0.01));
      vec3 water = vec3(0.002, 0.015, 0.025) + seen * clamp(f * 1.35 + 0.10, 0.0, 1.0) * gust;
      c = mix(c, water, shore);
    }
    float air = 1.0 - exp(-pow(away / mix(26000.0, 1100.0, uMist), 1.2));
    c = mix(c, haze(d), air);
    gl_FragColor = vec4(max(c + bow(d, away), 0.0), 1.0);
  }
`;

export const SKY_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec2 vScreen;
  uniform mat3 uLook;
  uniform float uTan, uShift;
  const float PI = 3.14159265;
  ${NOISE}
  ${SKY}
  void main() {
    vec3 d = normalize(uLook * vec3(vec2(vScreen.x, vScreen.y + uShift) * uTan, 1.0));
    gl_FragColor = vec4(max(sky(d) + bow(d, 1e5), 0.0), 0.0);
  }
`;

/** Close to a drop, everything far away is out of focus */
export const BACKDROP_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec2 vScreen;
  uniform mat3 uLook;
  uniform float uTan, uShift, uClose, uLight;
  const float PI = 3.14159265;
  ${NOISE}
  ${SKY}
  ${WORLD}
  void main() {
    if (uClose < 0.004) discard;
    vec3 sum = vec3(0.0);
    for (int i = 0; i < 14; i++) {
      float a = float(i) * 2.39996, r = sqrt((float(i) + 0.5) / 14.0) * 0.085 * uClose;
      vec2 q = vec2(vScreen.x, vScreen.y + uShift) * uTan + r * vec2(cos(a), sin(a));
      sum += world(normalize(uLook * vec3(q, 1.0)), 2.6);
    }
    // Kept quiet, so that the drop and its light stand out
    sum /= 14.0;
    sum *= mix(1.0, 0.15 / (1.0 + 14.0 * max(sum.r, max(sum.g, sum.b))), uLight);
    gl_FragColor = vec4(sum, smoothstep(0.0, 0.35, uClose));
  }
`;

// ---------------------------------------------------------------- the rain

/** How light passes through a round drop of radius 1 */
const DROP = /* glsl */ `
  const float WATER = 1.3335;
  float fresnel(float c, float n) {
    float g = sqrt(max(n * n - 1.0 + c * c, 0.0));
    float s = (c - g) / (c + g), p = (n * n * c - g) / (n * n * c + g);
    return 0.5 * (s * s + p * p);
  }
`;

export const RAIN_VERTEX = /* glsl */ `
  attribute vec3 aCorner;
  attribute vec4 aDrop;    // a place in the box, and a size
  uniform vec3 uFrom, uBox, uHero;
  uniform float uSize, uRows, uFall, uDrift, uClose, uFocus, uShow, uStreak;
  varying vec2 vAt;
  varying vec3 vWay;
  varying float vBead;
  varying vec4 vKind;      // size on the screen, sharpness, share of light, and streak
  ${CAMERA}
  void main() {
    // A few drops are large and near. They are slowed down, so that you can look into them.
    float bead = step(0.9955, aDrop.w);
    vec3 box = uBox * mix(1.0, 0.42, bead);
    vec3 p = (fract(aDrop.xyz + (vec3(0.0, -mix(uFall * (0.85 + 0.3 * fract(aDrop.w * 37.0)), uDrift, bead), 0.0) - uFrom) / box) - 0.5) * box;
    vec3 v = p * uLook;
    float radius = uSize * mix(mix(0.075, 0.42, uClose), 0.8 + 200.0 * (aDrop.w - 0.9955), bead);
    float pixel = 2.0 * uTan / uRows;               // width of a pixel, one unit away
    float true_ = radius / max(v.z, 0.1) / pixel;   // radius in pixels
    // Out of focus, a drop is spread over a disc
    float blur = uClose * 0.035 * abs(1.0 / max(v.z, 0.1) - 1.0 / uFocus) * uFocus / pixel;
    float size = sqrt(true_ * true_ + blur * blur);
    float drawn = max(size, 1.1);
    float share = (true_ * true_) / (drawn * drawn);
    float edge = 0.5 * length(box) * 0.55;
    share *= smoothstep(edge, 0.6 * edge, length(p)) * smoothstep(2.5, 7.0, v.z) * uShow;
    // Streaks that would pass right in front of your eyes are left out
    share *= mix(smoothstep(22.0, 42.0, v.z), 1.0, max(bead, uClose));
    share *= smoothstep(2.5, 5.0, length(p + uFrom - uHero));
    float streak = uStreak * (1.0 - bead) / max(v.z, 0.1) / pixel;
    vec2 half_ = vec2(drawn, drawn + streak) + 1.5;
    vAt = aCorner.xy * half_;
    vWay = normalize(p);
    vKind = vec4(drawn, clamp(true_ / drawn, 0.0, 1.0), share, streak);
    vBead = bead;
    if (v.z < 1.0 || share < 0.002) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
    gl_Position = project(p, 0.5, 1000.0);
    gl_Position.xy += vAt * 2.0 / uRows * vec2(1.0 / uAspect, 1.0) * gl_Position.w;
    gl_Position.z = 0.0;
  }
`;

export const RAIN_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec2 vAt;
  varying vec3 vWay;
  varying float vBead;
  varying vec4 vKind;
  uniform mat3 uLook;
  uniform float uGlint, uClose;
  const float PI = 3.14159265;
  ${NOISE}
  ${SKY}
  ${WORLD}
  ${DROP}
  void main() {
    float size = vKind.x;
    vec2 q = vec2(vAt.x, vAt.y - clamp(vAt.y, -vKind.w, vKind.w)) / size;
    float r2 = dot(q, q), r = sqrt(r2);
    float cover = clamp((1.0 - r) * size + 0.5, 0.0, 1.0);
    if (cover <= 0.0) discard;
    q *= min(1.0, 0.985 / max(r, 1e-3));
    vec3 right = normalize(cross(vWay, uLook[1])), up = cross(right, vWay);
    vec3 n = normalize(q.x * right + q.y * up - sqrt(max(1.0 - dot(q, q), 0.0)) * vWay);
    float c = clamp(-dot(n, vWay), 0.0, 1.0);
    vec3 inside = refract(vWay, n, 1.0 / WATER);
    vec3 back = n - 2.0 * dot(n, inside) * inside;   // where the ray meets the far side
    vec3 leave = refract(inside, -back, WATER);
    float f = fresnel(c, WATER);
    float lod = clamp(5.6 - log2(size), 0.0, 5.0);
    vec3 look = world(leave, lod) * (1.0 - f) * (1.0 - f) + world(reflect(vWay, n), lod + 1.0) * f;
    // A drop at this angle sends you this colour, from one bright point near its edge
    float a = acos(clamp(dot(vWay, uRay), -1.0, 1.0));
    vec3 sent = texture2D(uBow, vec2(a / (0.5 * PI), 0.5)).rgb * step(a, 0.5 * PI) * uReach;
    vec3 flat_ = vWay - uRay;
    vec2 toward = vec2(dot(flat_, right), dot(flat_, up));
    vec2 spot = normalize(toward + 1e-4) * 0.86;
    float small = smoothstep(7.0, 2.0, size);
    float point = mix(exp(-dot(q - spot, q - spot) * min(90.0, size * size * 0.8)) * 15.0, 3.6 * exp(-r2 * 1.5), max(small, 1.0 - vKind.y));
    // And a white point where the Sun is mirrored in its skin
    float shine = pow(max(dot(reflect(vWay, n), -uRay), 0.0), 500.0) * 14.0 * (1.0 - small) * vKind.y;
    vec3 light = look + max(sent, 0.0) * point * uGlint + uSun * shine * (0.3 + 0.7 * uReach);
    float alpha = cover * vKind.z;
    if (vBead < 0.5 && uClose < 1.0) {
      // Fine rain: a short bright streak, thin at both ends, in the colour that comes to you from there
      float along = clamp(1.0 - abs(vAt.y) / (vKind.w + size), 0.0, 1.0);
      vec3 glint = max(sent, 0.0) * 5.0 * uGlint + uSun * vec3(1.0, 0.85, 0.65) * 0.16 + 0.8 * look;
      float line = 2.1 * cover * along * (0.35 + 0.65 * fract(vWay.x * 91.7 + vWay.z * 57.3));
      vec4 streak = vec4(glint * line * sqrt(vKind.z), 0.0);
      gl_FragColor = mix(streak, vec4(light * alpha, alpha * mix(0.75, 1.0, vKind.y)), uClose);
      return;
    }
    // A crisp bright rim
    light += (0.10 * dusky(reflect(vWay, n)) + 0.05 * uSun) * smoothstep(0.80, 0.97, r) * smoothstep(5.0, 14.0, size);
    gl_FragColor = vec4(light * alpha, alpha * mix(0.75, 1.0, vKind.y));
  }
`;

// ---------------------------------------------------------------- one drop

/**
 * Sunlight followed through the drop, a great many rays at once: each bends by Snell's law, reflects,
 * and bends out again. Rays are drawn as faint lines that add up, so light is bright where rays crowd.
 */
export const LIGHT_VERTEX = /* glsl */ `
  attribute vec4 aRay;     // where it enters (0 to 1), its colour, which leg of the way, and which end of that
  uniform float uIndex[${WAVES}];
  uniform vec3 uColour[${WAVES}];
  uniform float uTurns, uStrength, uScale, uCentre, uFull, uSheets;
  uniform vec2 uBand;      // the middle and half width of the sheet
  varying vec3 vColour;
  const float PI = 3.14159265;
  vec2 on(float a) { return vec2(cos(a), sin(a)); }
  void main() {
    int w = int(aRay.y + 0.5);
    float b = aRay.x, n = uIndex[w], leg = aRay.z;
    float i = asin(b), r = asin(b / n), turn = PI - 2.0 * r;
    float sum = i + r, less = i - r;
    float rs = b < 0.001 ? 0.0204 : pow(sin(less) / sin(sum), 2.0), rp = b < 0.001 ? 0.0204 : pow(tan(less) / tan(sum), 2.0);
    float mirror = 0.5 * (rs + rp), pass = 1.0 - mirror;
    // The light that reflects is a few hundredths of the whole. It is shown stronger, so that you can see it.
    float show = pow(mirror, 0.33);
    vec2 a, z;
    float power = pass;
    if (leg < 0.5) { a = vec2(-14.0, b); z = on(PI - i); power = mix(1.0, 0.34, uFull); }
    else if (leg < uTurns + 1.5) {
      a = on(PI - i - (leg - 1.0) * turn);
      z = on(PI - i - leg * turn);
      power *= pow(show, leg - 1.0) * (leg < 1.5 ? mix(1.0, 0.34, uFull) : 1.0);
    } else if (leg < uTurns + 2.5) {
      a = on(PI - i - (uTurns + 1.0) * turn);
      z = a + 14.0 * on(-(2.0 * less + uTurns * turn));
      power *= pass * pow(show, uTurns) * 2.2;
    } else if (leg > 4.5 && leg < 5.5) {
      a = on(PI - i - turn);
      z = a + 14.0 * on(-2.0 * less);
      power *= pass * 0.35;
    } else { a = z = vec2(9.0); power = 0.0; }
    // A line covers one pixel for each step along its longer side
    vec2 run = abs(z - a);
    power *= length(run) / max(max(run.x, run.y), 1e-4);
    // The middle of a sheet is brightest
    float off = (b - uBand.x) / uBand.y;
    power *= mix(1.9 * exp(-5.0 * off * off), smoothstep(1.0, 0.8, abs(off)), uFull) * step(abs(off), 1.0);
    // Sunlight everywhere is shown as many thin sheets, so that you can see where they crowd together
    float slat = abs(fract(b * uSheets) - 0.5);
    power *= mix(1.0, 0.02 + 3.4 * exp(-pow((0.5 - slat) / 0.085, 2.0)), uFull);
    vColour = uColour[w] * power * uStrength;
    vec2 p = (mix(a, z, aRay.w) - vec2(uCentre, 0.0)) / uScale;
    gl_Position = power > 0.0 ? vec4(p, 0.0, 1.0) : vec4(2.0, 2.0, 2.0, 1.0);
  }
`;
export const LIGHT_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec3 vColour;
  void main() { gl_FragColor = vec4(vColour, 1.0); }
`;

export const DROP_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec2 vScreen;
  uniform mat3 uLook;
  uniform mat3 uPlane;     // along the sunlight, across it, and out of the plane the light stays in
  uniform sampler2D uWithin, uAround;
  uniform vec3 uFrom, uHero;
  uniform float uTan, uShift, uPixel, uLight, uClock, uWobble, uShown, uFineness;
  const float PI = 3.14159265;
  ${NOISE}
  ${SKY}
  ${WORLD}
  ${DROP}
  vec3 field(vec2 q) {
    float r = length(q);
    // How blurred to read the pictures is worked out here, since the card's own guess fails at the drop's edge
    float wide = uPixel * length(uFrom - uHero) * uFineness;
    vec3 c = r < 1.0 ? textureLod(uWithin, 0.5 + 0.5 * q / ${num(WITHIN)}, log2(max(wide * ${num(0.25 / WITHIN)}, 1.0))).rgb
      : 1.25 * textureLod(uAround, 0.5 + 0.5 * vec2(q.x - ${num(ASTRIDE)}, q.y) / ${num(AROUND)}, log2(max(wide * ${num(0.5 / AROUND)}, 1.0))).rgb * smoothstep(9.4, 3.0, r);
    // Colours stay clear where they are pure, and run to white-gold where the light is strongest
    float grey = dot(c, vec3(0.2126, 0.7152, 0.0722));
    c = max(mix(vec3(grey), c, 1.35), 0.0) * vec3(1.0, 0.98, 0.94) * 3.0;
    return c / (1.0 + 0.10 * max(c.r, max(c.g, c.b)));
  }
  // The sheet of light where this ray crosses it
  vec3 crossing(vec3 o, vec3 d, float to, bool wet) {
    float s = -dot(o, uPlane[2]) / dot(d, uPlane[2]);
    if (s < 0.0 || s > to) return vec3(0.0);
    vec3 p = o + d * s;
    vec2 q = vec2(dot(p, uPlane[0]), dot(p, uPlane[1]));
    if (wet) return field(q);
    float edge = smoothstep(1.0 - uPixel * 3.0, 1.0 + uPixel * 3.0, length(q));
    if (edge <= 0.0) return vec3(0.0);
    // In air you see light by the finest mist it passes through
    float motes = 0.72 + 0.56 * textureLod(uCloud, (q * 3.0 + vec2(uClock * 0.05, uClock * 0.03)) / 32.0, 0.0).x;
    return 0.8 * edge * field(q) * motes;
  }
  vec3 sunAt(vec3 d) {
    float c = dot(d, -uRay);
    return uSun * (60.0 * smoothstep(0.99955, 0.9999, c) + 1.2 * pow(max(c, 0.0), 700.0));
  }
  vec4 seen(vec3 o, vec3 d) {
    float along = -dot(o, d);
    vec3 nearest = o + d * along;
    float miss = length(nearest);
    float pixel = uPixel * along;
    float cover = clamp((1.0 - miss) / pixel + 0.5, 0.0, 1.0);
    vec3 air = vec3(0.0), water = vec3(0.0);
    float hit = along - sqrt(max(1.0 - miss * miss, 0.0));
    if (uLight > 0.0) {
      air = crossing(o, d, cover > 0.0 ? hit : 1e4, false);
      if (cover > 0.0 && cover < 1.0) air = mix(crossing(o, d, 1e4, false), air, cover);
    }
    if (cover > 0.0) {
      vec3 p = normalize(o + d * hit);
      if (miss > 0.999) p = normalize(nearest - 0.03 * d);
      // It is still trembling a little
      float t = uClock * 1.9;
      vec3 bend = vec3(sin(3.0 * p.y + t) + 0.5 * sin(5.0 * p.x - 1.7 * t), 1.6 * sin(3.6 * p.y - 1.2 * t), cos(3.0 * p.x + 0.9 * t));
      vec3 n = normalize(p + uWobble * (bend - dot(bend, p) * p));
      float c = clamp(-dot(n, d), 0.02, 1.0);
      float f = fresnel(c, WATER);
      vec3 inside = refract(d, n, 1.0 / WATER);
      float chord = max(-2.0 * dot(p, inside), 0.0);
      vec3 far = normalize(p + inside * chord);
      vec3 nf = normalize(far + uWobble * (bend.zxy - dot(bend.zxy, far) * far));
      vec3 out_ = refract(inside, -nf, WATER);
      if (dot(out_, out_) < 0.5) out_ = reflect(inside, -nf);
      float through = (1.0 - f) * (1.0 - fresnel(clamp(dot(out_, nf), 0.02, 1.0), WATER));
      water = through * (world(out_, 0.0) + sunAt(out_));
      vec3 r = reflect(d, n);
      water += f * (world(r, 1.0) * 1.3 + sunAt(r));
      // A thin highlight along the edge, on one side
      float side = max(dot(p, normalize(uLook * vec3(-0.75, 0.65, 0.0))), 0.0);
      water += 0.9 * uSun * vec3(1.0, 0.86, 0.62) * smoothstep(0.982, 0.997, miss) * side * side * side;
      // A second, fainter reflection from the far side
      vec3 once = reflect(inside, -far);
      vec3 near = normalize(far - 2.0 * dot(far, once) * once);
      vec3 back = refract(once, -near, WATER);
      if (dot(back, back) > 0.5) water += (1.0 - f) * 0.05 * (world(back, 1.0) * 1.6 + sunAt(back));
      if (uLight > 0.0) {
        water += uLight * (1.0 - f) * crossing(p, inside, chord, true);
        water += uLight * (through * crossing(far, out_, 1e4, false) + f * crossing(p, reflect(d, p), 1e4, false));
      }
    }
    return vec4(water * cover + air * uLight, cover);
  }
  void main() {
    if (uShown < 0.004) discard;
    vec3 o = uFrom - uHero;
    vec3 d = normalize(uLook * vec3(vec2(vScreen.x, vScreen.y + uShift) * uTan, 1.0));
    float along = -dot(o, d), miss = length(o + d * along), pixel = uPixel * along;
    vec4 c;
    if (abs(miss - 1.0) < max(3.0 * pixel, 0.03) && uShown > 0.5) {
      // Everything bends sharply near the drop's edge, so there each pixel is looked at nine times
      c = vec4(0.0);
      for (int i = 0; i < 9; i++) {
        vec2 q = (vec2(float(i % 3), float(i / 3)) - 1.0) * 0.45 * uPixel;
        c += seen(o, normalize(uLook * vec3(vec2(vScreen.x, vScreen.y + uShift) * uTan + q, 1.0))) / 9.0;
      }
    } else c = seen(o, d);
    gl_FragColor = c * uShown;
  }
`;
