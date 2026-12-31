import { MARS_HEIGHT, MARS_WIDTH } from '@/lib/codes/mars';
import { GLOBE, TALL, TAN } from './hill';
import { FALL, FLIGHT } from './sending';

/** Radius of the planet, in lamp spacings. Nothing between Mars and the field is to scale. */
export const PLANET = 60;

const NOISE = /* glsl */ `
  float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float hash3(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
  float noise3(vec3 p) {
    vec3 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(hash3(i), hash3(i + vec3(1, 0, 0)), f.x), mix(hash3(i + vec3(0, 1, 0)), hash3(i + vec3(1, 1, 0)), f.x), f.y),
      mix(mix(hash3(i + vec3(0, 0, 1)), hash3(i + vec3(1, 0, 1)), f.x), mix(hash3(i + vec3(0, 1, 1)), hash3(i + vec3(1, 1, 1)), f.x), f.y), f.z);
  }
`;

/** The planet: a dark ball with a thin lit edge, and dust in the air above it */
export const PLANET_FRAGMENT = /* glsl */ `
  varying vec2 vScreen;
  uniform mat4 uBack;
  uniform vec3 uPlanet, uSun; // from the camera to its centre; towards the sun
  uniform float uPixel, uShow, uAspect;
  ${NOISE}
  float fbm(vec3 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 6; i++) { s += a * noise3(p); p = p * 2.07 + 7.3; a *= 0.5; } return s; }
  void main() {
    vec4 far = uBack * vec4(vScreen.x / uAspect, vScreen.y, 1.0, 1.0);
    vec3 d = normalize(far.xyz / far.w - cameraPosition);
    float along = dot(uPlanet, d);
    vec3 across = d * along - uPlanet; // from the centre to the nearest point of the ray
    float b = length(across) / ${PLANET.toFixed(1)};
    if (along < 0.0 || b > 1.12) discard;
    float px = uPixel * along / ${PLANET.toFixed(1)};
    float inside = clamp((1.0 - b) / px + 0.5, 0.0, 1.0);
    vec3 c = vec3(0.0);
    if (b < 1.0) {
      vec3 n = across / ${PLANET.toFixed(1)} - d * sqrt(max(1.0 - b * b, 0.0));
      float close = smoothstep(0.02, 0.002, px);
      float rough = fbm(n * 9.0);
      float fine = fbm(n * 34.0 + 3.0);
      // Low sun picks out every rise in the ground
      float e = 0.012;
      vec3 slope = vec3(fbm((n + vec3(e, 0, 0)) * 26.0), fbm((n + vec3(0, e, 0)) * 26.0), fbm((n + vec3(0, 0, e)) * 26.0)) - fbm(n * 26.0);
      slope -= n * dot(slope, n);
      float day = dot(n, uSun);
      float relief = dot(normalize(n - 0.24 * close * slope), uSun);
      float light = max(relief, 0.0) * smoothstep(-0.02, 0.05, day);
      vec3 soil = mix(vec3(0.42, 0.17, 0.075), vec3(0.72, 0.38, 0.2), smoothstep(0.25, 0.7, rough)) * (0.72 + 0.5 * fine);
      c = soil * light * 2.3;
      // The dust veils the ground more and more towards the edge
      float veil = pow(clamp(b, 0.0, 1.0), 14.0);
      c = mix(c, vec3(0.74, 0.44, 0.27) * smoothstep(-0.06, 0.3, day) * 0.85, 0.75 * veil);
    }
    // Air above the edge: thick low down, with one thin layer floating clear of it
    float h = max(b - 1.0, 0.0);
    vec3 edge = across / max(length(across), 1e-4);
    float lit = smoothstep(-0.09, 0.34, dot(edge, uSun));
    float air = exp(-h / 0.0055) * 0.62 + 0.10 * exp(-pow(abs(h - 0.0185) / 0.0022, 2.0)) + 0.035 * exp(-h / 0.017);
    vec3 dust = mix(vec3(0.95, 0.62, 0.42), vec3(0.55, 0.62, 0.8), smoothstep(0.004, 0.02, h));
    c = mix(dust * air * lit * smoothstep(1.12, 1.05, b) * 1.15, c, inside);
    gl_FragColor = vec4(c * uShow, max(inside, 0.0));
  }
`;

export const STAR_VERTEX = /* glsl */ `
  attribute vec4 aStar; // brightness, then colour
  uniform float uSharp, uShow;
  varying vec3 vColour;
  void main() {
    vColour = aStar.yzw * aStar.x * uShow;
    // Stars lie beyond everything, so only the way the camera faces matters
    gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position * 100.0, 1.0);
    gl_PointSize = 5.0 * uSharp * (1.0 + 0.5 * smoothstep(0.6, 1.6, aStar.x));
  }
`;
export const STAR_FRAGMENT = /* glsl */ `
  varying vec3 vColour;
  void main() {
    vec2 q = (gl_PointCoord - 0.5) * 5.0;
    gl_FragColor = vec4(vColour * exp(-dot(q, q) * 1.7), 0.0);
  }
`;

/** Light from the nearest lamps on something at at. A face without a normal takes light from every side. */
const LAMPLIGHT = /* glsl */ `
  uniform sampler2D uLamps;
  uniform vec2 uRow[${MARS_HEIGHT}];
  vec3 lamplight(vec3 at, vec3 n, float row, float flat_) {
    vec3 light = vec3(0.0);
    ivec2 home = ivec2(floor(at.x + ${(MARS_WIDTH / 2).toFixed(1)}), floor(row + 0.5));
    for (int j = -2; j <= 2; j++) {
      int y = clamp(home.y, 0, ${MARS_HEIGHT - 1}) + j;
      if (y < 0 || y >= ${MARS_HEIGHT}) continue;
      for (int i = -4; i <= 4; i++) {
        int x = home.x + i;
        if (x < 0 || x >= ${MARS_WIDTH}) continue;
        vec3 to = vec3(float(x) - ${((MARS_WIDTH - 1) / 2).toFixed(1)}, uRow[y]) - at;
        float r2 = dot(to, to) + 0.05;
        float face = mix(max(dot(n, to) / sqrt(r2), 0.0), 0.8, flat_);
        light += texelFetch(uLamps, ivec2(x, y), 0).rgb * face / r2 * smoothstep(20.0, 4.0, r2);
      }
    }
    return light;
  }
`;

export const GROUND_VERTEX = /* glsl */ `
  attribute vec4 aPlace; // which row, how far along the ground, and its slope
  varying vec4 vPlace;
  varying vec3 vAt;
  void main() {
    vPlace = aPlace;
    vAt = position;
    gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
  }
`;
/** Dark soil and small stones, lit by the lamps standing on it and a very little by the sky */
export const GROUND_FRAGMENT = /* glsl */ `
  uniform float uShow;
  varying vec4 vPlace;
  varying vec3 vAt;
  ${NOISE}
  ${LAMPLIGHT}
  float bumps(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  // Each layer is turned against the last, so that no grid shows
  const mat2 TURN = mat2(0.8, 0.6, -0.6, 0.8);
  float soil(vec2 p) {
    float s = 0.0, a = 0.5;
    p = TURN * p * 1.7;
    for (int i = 0; i < 5; i++) { s += a * bumps(p); p = TURN * p * 2.03 + 5.0; a *= 0.5; }
    return s;
  }
  // Pebbles: a rounded height in some of the cells of a loose grid
  float stones(vec2 p) {
    vec2 i = floor(p);
    float h = 0.0;
    for (int a = -1; a <= 1; a++) for (int b = -1; b <= 1; b++) {
      vec2 q = i + vec2(a, b);
      float big = hash(q + 9.0);
      if (big < 0.55) continue;
      vec2 d = (p - q - 0.2 - 0.6 * vec2(hash(q), hash(q + 31.0))) * vec2(1.0, 1.0 + 0.7 * hash(q + 5.0));
      float r = 0.16 + 0.42 * (big - 0.55);
      h = max(h, sqrt(max(r * r - dot(d, d), 0.0)));
    }
    return h;
  }
  float height(vec2 p) { return 0.20 * soil(p) + 0.34 * stones(p * 2.6) + 0.12 * stones(p * 6.1 + 3.0); }
  void main() {
    vec2 p = vec2(vAt.x, vPlace.y);
    float wide = max(length(dFdx(p)), length(dFdy(p)));
    float near = smoothstep(0.45, 0.08, wide);
    float s = soil(p);
    vec2 tilt = vec2(0.0);
    float rock = 0.0;
    if (near > 0.0) {
      float e = max(0.02, wide * 0.7), h = height(p);
      tilt = near * vec2(height(p + vec2(e, 0.0)) - h, height(p + vec2(0.0, e)) - h) / e;
      rock = near * smoothstep(0.0, 0.05, max(stones(p * 2.6), 0.5 * stones(p * 6.1 + 3.0)));
    }
    // The way along the ground, away from you, and square to it
    vec3 along = vec3(0.0, vPlace.zw), out_ = vec3(0.0, -vPlace.w, vPlace.z);
    vec3 n = normalize(out_ - vec3(1.0, 0.0, 0.0) * tilt.x - along * tilt.y);
    vec3 c = lamplight(vAt, n, vPlace.x, 0.0) * mix(mix(vec3(0.020, 0.014, 0.011), vec3(0.060, 0.041, 0.031), s), vec3(0.085, 0.070, 0.060), rock);
    c += vec3(0.0013, 0.0016, 0.0025) * (0.4 + 1.2 * s) * (0.5 + 0.5 * n.y);
    gl_FragColor = vec4(c * uShow, 1.0);
  }
`;

/** Dry grass between the nearest lamps, with their light coming through it */
export const GRASS_VERTEX = /* glsl */ `
  attribute vec4 aBlade; // where its foot is, and its row
  attribute vec4 aForm;  // height, lean both ways, and width
  uniform float uClock;
  varying vec3 vLight;
  varying float vUp;
  ${LAMPLIGHT}
  void main() {
    float t = position.y;
    vec2 lean = aForm.yz + 0.05 * vec2(sin(uClock * 1.1 + aBlade.x * 0.7 + aBlade.z * 0.4), 0.0);
    vec3 at = aBlade.xyz + vec3(lean.x * t * t, aForm.x * t * (1.0 - 0.22 * t * length(lean)), lean.y * t * t);
    at.x += position.x * aForm.w * (1.0 - t * t);
    vLight = lamplight(at, vec3(0.0, 1.0, 0.0), aBlade.w, 1.0);
    vUp = t;
    gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.0);
  }
`;
export const GRASS_FRAGMENT = /* glsl */ `
  uniform float uShow;
  varying vec3 vLight;
  varying float vUp;
  void main() {
    vec3 straw = mix(vec3(0.040, 0.029, 0.016), vec3(0.24, 0.185, 0.105), vUp);
    gl_FragColor = vec4((vLight * straw + vec3(0.0010, 0.0012, 0.0018)) * uShow, 1.0);
  }
`;

/** Each lamp is a flat square that faces you, with a globe, a socket and a stem drawn on it */
export const LAMP_VERTEX = /* glsl */ `
  attribute float aDot;
  uniform sampler2D uLamps;
  uniform vec2 uRow[${MARS_HEIGHT}];
  uniform vec3 uRight, uUp;
  varying vec2 vP;
  varying vec3 vLight;
  varying float vStem, vSoft;
  uniform float uFocus;
  void main() {
    int dot_ = int(aDot + 0.5);
    ivec2 q = ivec2(dot_ % ${MARS_WIDTH}, dot_ / ${MARS_WIDTH});
    vLight = texelFetch(uLamps, q, 0).rgb;
    vec3 at = vec3(float(q.x) - ${((MARS_WIDTH - 1) / 2).toFixed(1)}, uRow[q.y]);
    vP = position.xy * 3.6;
    vStem = ${(TALL / GLOBE).toFixed(3)} * uUp.y;
    // The nearest are a little out of focus
    float depth = max(-(viewMatrix * vec4(at, 1.0)).z, 0.1);
    vSoft = clamp(0.62 * (uFocus / depth - 1.0), 0.0, 0.2);
    // Drawn a little nearer than it is, in the same place on the screen, or the slope behind would cut into it
    gl_Position = projectionMatrix * vec4((viewMatrix * vec4(at + ${GLOBE} * (vP.x * uRight + vP.y * uUp), 1.0)).xyz * 0.98, 1.0);
  }
`;
export const LAMP_FRAGMENT = /* glsl */ `
  uniform float uShow;
  varying vec2 vP;
  varying vec3 vLight;
  varying float vStem, vSoft;
  float band(float x, float w, float px) { return clamp((w - abs(x)) / px + 0.5, 0.0, 1.0) * min(1.0, 2.0 * w / px); }
  float seg(vec2 p, vec2 a, vec2 b) { vec2 e = b - a; return length(p - a - e * clamp(dot(p - a, e) / dot(e, e), 0.0, 1.0)); }
  void main() {
    float px = max(fwidth(vP.x), 1e-4) + vSoft;
    float r = length(vP);
    float globe = clamp((1.0 - r) / px + 0.5, 0.0, 1.0);
    float close = smoothstep(0.35, 0.08, px - vSoft); // near enough to see how the lamp is made
    float z = sqrt(max(1.0 - r * r, 0.0));
    // Pearl glass: light from the filament fills it, and thins towards the edge
    vec3 glass = vLight * mix(0.72, 0.07 + 0.30 * z * z, close);
    // The filament, a coil held between two posts
    float x = clamp(vP.x, -0.36, 0.36);
    float coil = length(vec2(vP.x - x, vP.y - 0.10 - 0.10 * (1.0 - x * x / 0.13) - 0.035 * sin(x * 52.0)));
    glass += close * vLight * (8.0 / (1.0 + 16.0 * vSoft) * exp(-coil * coil * 900.0 / (1.0 + 90.0 * vSoft * vSoft * 9.0)) + 1.0 * exp(-coil * 6.5));
    float posts = min(seg(vP, vec2(-0.36, 0.1), vec2(-0.10, -0.85)), seg(vP, vec2(0.36, 0.1), vec2(0.10, -0.85)));
    glass *= 1.0 - 0.5 * close * band(posts, 0.016, px);
    // Night sky on the glass
    float rim = pow(1.0 - z, 3.0);
    glass += close * (vec3(0.030, 0.036, 0.052) * rim * smoothstep(-0.5, 0.9, dot(vP, vec2(0.6, 0.8))) + vec3(0.10, 0.11, 0.13) * exp(-dot(vP - vec2(0.42, 0.5), vP - vec2(0.42, 0.5)) * 160.0)) + vLight * rim * 0.22 * close;
    // Below it a brass socket and a thin dark stem
    float socket = clamp((0.30 - abs(vP.x)) / px + 0.5, 0.0, 1.0) * clamp((vP.y + 1.42) / px + 0.5, 0.0, 1.0) * step(vP.y, -0.8) * step(-vStem, vP.y);
    float stem = band(vP.x, 0.055, px) * step(vP.y, -1.2) * clamp((vP.y + vStem) / px + 0.5, 0.0, 1.0);
    float round_ = sqrt(max(1.0 - vP.x * vP.x / 0.09, 0.0));
    float ridge = 0.7 + 0.3 * sin(vP.y * 62.0) * close;
    vec3 metal = vLight * vec3(0.20, 0.14, 0.08) * (0.25 + round_) * ridge * exp((vP.y + 0.9) * 1.4) + vec3(0.0015);
    float under = max(socket, stem) * (1.0 - globe);
    vec3 c = glass * globe + metal * under;
    // A little light hangs about each lamp
    float out_ = max(r - 1.0, 0.0);
    c += vLight * (1.0 - globe) * (0.075 * exp(-out_ * 2.2)) * smoothstep(3.6, 2.4, r);
    float solid = max(globe * mix(1.0, 0.74, close), under);
    gl_FragColor = vec4(c * uShow, solid);
  }
`;

/**
 * A flash on its way, drawn as a point with a short trail: a square stretched from where it was to where it is.
 * There are three ways to come: across from Mars, straight down in a thread, and across to be shown to you.
 */
export const FLASH_VERTEX = /* glsl */ `
  attribute vec4 aFlash; // when it lands, on which lamp, which kind (plus twice the way it comes), its luck
  uniform vec2 uRow[${MARS_HEIGHT}];
  uniform vec3 uDish, uLeave, uArrive; // the camera sets out from one place and arrives at the other
  uniform vec2 uAside; // level, and square to the way home
  uniform vec4 uWords; // half the width and the bottom of the words, and the top of the field
  uniform float uNow, uNoise, uSharp, uRows, uSteep, uAspect;
  varying vec3 vColour;
  varying vec2 vP;
  varying float vLong, vWrong, vSize, vSoft;
  float s(float x) { return 1.0 / (1.0 + exp(-x)); }
  vec2 pair(float x) { return fract(sin(vec2(x, x + 1.7) * vec2(12.9898, 78.233)) * 43758.5453) - 0.5; }
  vec3 lamp;
  float way, reach, gone;
  vec3 place(float age) {
    age = clamp(age, 0.0, 1.0);
    if (way > 0.5 && way < 1.5) return lamp + vec3(0.30, 1.0, 0.0) * reach * (1.0 - age);
    float whole = length(lamp - uDish);
    if (way > 1.5) {
      // Only the last stretch is in view, so it is crossed at an even pace, in over the hill
      float left = whole * (1.0 - age) / (1.0 + 25.4 * age);
      return mix(lamp, uDish, left / whole) + vec3(0.0, 0.6, 0.8) * left * 0.72 / (1.0 + left * left / 3000.0);
    }
    // Slow at both ends and very fast between, so that the crossing can be watched at all
    float low = s(-0.5 * uSteep);
    float f = (s(uSteep * (age - 0.5)) - low) / (1.0 - 2.0 * low);
    gone = whole * f * (1.0 - f);
    // Loosely spread, so that each can be told from the next. Every one still ends at its own lamp.
    vec2 loose = pair(aFlash.w * 91.0 + aFlash.y * 0.013);
    // On the way they keep close to the camera's own path, so that they pass on every side of it
    vec3 near = mix(uLeave - uDish, uArrive - lamp, f) * 3.6 * f * (1.0 - f);
    return mix(uDish, lamp, f) + near + (vec3(uAside.x, 0.0, uAside.y) * loose.x + vec3(0.0, 1.0, 0.0) * loose.y) * 0.05 * gone;
  }
  void main() {
    way = floor(aFlash.z * 0.5 + 0.01);
    float falling = step(0.5, way) * step(way, 1.5), shown = step(1.5, way);
    float flight = mix(${FLIGHT.toFixed(2)}, ${FALL.toFixed(2)}, falling);
    float age = 1.0 + (uNow - aFlash.x) / flight;
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    vColour = vec3(0.0);
    vP = vec2(0.0);
    vLong = vWrong = vSize = vSoft = 0.0;
    if (age < 0.0 || age > 1.0) return;
    int dot_ = int(aFlash.y + 0.5);
    lamp = vec3(float(dot_ % ${MARS_WIDTH}) - ${((MARS_WIDTH - 1) / 2).toFixed(1)}, uRow[dot_ / ${MARS_WIDTH}]);
    // A thread is equally long on the screen wherever it falls
    reach = 0.105 * max(-(viewMatrix * vec4(lamp, 1.0)).z, 1.0);
    gone = 0.0;
    vec4 at = viewMatrix * vec4(place(age), 1.0);
    float swell = 1.0 + 0.03 * gone;
    vec4 was = viewMatrix * vec4(place(age - mix(0.010, 0.05, max(falling, 0.5 * shown))), 1.0);
    if (at.z > -0.3) return;
    vec4 a = projectionMatrix * at, b = was.z > -0.3 ? a : projectionMatrix * was;
    float wrong = step(aFlash.w, uNoise) * (falling > 0.5 ? 1.0 : smoothstep(0.0, 0.03, age - 0.16 - 0.22 * fract(aFlash.w * 977.0 + aFlash.x * 3.7)));
    // Half its width in pixels: never too fine to see, and when it passes close by, large and out of focus
    float size = uRows * 0.034 * swell / -at.z * (1.0 + 0.35 * wrong);
    float least = (falling > 0.5 ? 0.85 : mix(1.2, 2.6, shown)) * uSharp;
    float r = clamp(size, least, 36.0 * uSharp) * (1.0 - falling) + falling * clamp(size * 0.7, least, 2.0 * uSharp);
    vSoft = smoothstep(5.0, 18.0, r / uSharp) * (1.0 - falling);
    vSize = r / uSharp;
    vec2 half_ = 0.5 * vec2(uAspect, 1.0) * uRows * ${TAN.toFixed(5)};
    vec2 pa = a.xy / a.w * half_, pb = b.xy / b.w * half_;
    vec2 d = pb - pa;
    float l = min(length(d), mix(9.0 * r, 14.0 * r, falling));
    vec2 e = length(d) > 0.01 ? normalize(d) : vec2(1.0, 0.0);
    // Along the trail from the flash itself, in half widths
    vP = vec2(mix(-3.0, l / r + 3.0, position.x * 0.5 + 0.5), position.y * 3.0);
    vLong = l / r;
    vec2 p = pa + (e * vP.x + vec2(-e.y, e.x) * vP.y) * r;
    gl_Position = vec4(p / half_, 0.0, 1.0);
    vec3 kind = mix(vec3(0.13, 0.32, 1.0), vec3(1.0, 0.80, 0.46), mod(aFlash.z, 2.0));
    vColour = mix(kind, vec3(1.0, 0.045, 0.02) * 1.9, wrong) * 1.7;
    // They arrive fainter than they left, and light spreads and thins far off
    if (way < 0.5) vColour *= mix(1.0, 0.55, smoothstep(0.1, 0.8, age)) * clamp(pow(size / least, 1.5), 0.02, 1.0) * mix(1.0, 0.42, vSoft) * mix(1.0, 0.2, smoothstep(0.86, 0.97, age));
    vColour *= smoothstep(0.0, falling > 0.5 ? 0.45 : 0.03, age);
    // Nothing passes behind the words, and threads begin at the top of the field
    vec2 seen = pa / half_;
    vColour *= 1.0 - smoothstep(uWords.x + 0.12, uWords.x, abs(seen.x)) * smoothstep(uWords.y - 0.05, uWords.y + 0.03, seen.y);
    vColour *= 1.0 - falling * smoothstep(uWords.z, uWords.z + 0.05, seen.y);
    vWrong = wrong;
  }
`;
export const FLASH_FRAGMENT = /* glsl */ `
  varying vec3 vColour;
  varying vec2 vP;
  varying float vLong, vWrong, vSize, vSoft;
  void main() {
    float r = length(vP);
    float big = smoothstep(2.0, 5.0, vSize);
    // Sharp: a small bright disc. Out of focus: a wide even one with a slightly brighter edge, as a lens makes.
    float sharp = mix(exp(-r * r * 1.5), smoothstep(1.12, 0.82, r) * (0.7 + 0.6 * exp(-r * r * 3.0)), big);
    float soft = exp(-r * r * 1.15) * smoothstep(2.7, 1.2, r);
    // Close up a wrong flash is also ringed, so it does not depend on colour alone
    float ring = exp(-(r - 1.5) * (r - 1.5) * 70.0) * big * vWrong * (1.0 - vSoft);
    float k = clamp(vP.x / max(vLong, 0.01), 0.0, 1.0);
    float width = mix(0.8, 0.15, k);
    float trail = vP.x > 0.0 && vP.x < vLong ? 0.38 * (1.0 - k) * (1.0 - k) * exp(-vP.y * vP.y / (width * width)) : 0.0;
    gl_FragColor = vec4(vColour * (mix(sharp, soft, vSoft) + ring + trail * (1.0 - vSoft)), 0.0);
  }
`;
