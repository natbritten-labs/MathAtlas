/**
 * The storm is measured in kilometres, seen from just over the water: x to the right, y up, and the
 * lightning stands at z = −5. Its clouds are marched into a wide picture of the whole sky, a little of
 * it in every frame, and the sea and the lightning are drawn in front of that.
 */
export const STAND = -5;
/** How far up the lightning begins, inside the cloud */
export const TOP = 1.72;
/** The sky picture reaches this far to either side and this far up, in radians */
const SKY_REACH = { wide: 1.12, high: 0.82 } as const;

const f = (x: number) => x.toFixed(4);

/** Soft noise and round lumps that repeat without a seam, for one slice of a cube */
export const NOISE_FRAGMENT = /* glsl */ `
  precision highp float;
  uniform float uSlice;
  uniform float uSize;
  out vec4 color;
  vec3 hash3(vec3 p, float n) {
    p = mod(p, n);
    vec3 q = vec3(dot(p, vec3(127.1, 311.7, 74.7)), dot(p, vec3(269.5, 183.3, 246.1)), dot(p, vec3(113.5, 271.9, 124.6)));
    return fract(sin(q) * 43758.5453);
  }
  float soft(vec3 x, float n) {
    vec3 i = floor(x * n), g = fract(x * n), u = g * g * g * (g * (g * 6.0 - 15.0) + 10.0);
    float v = 0.0;
    for (int k = 0; k < 8; k++) {
      vec3 o = vec3(k & 1, (k >> 1) & 1, k >> 2);
      vec3 w = mix(1.0 - u, u, o);
      v += w.x * w.y * w.z * dot(hash3(i + o, n) * 2.0 - 1.0, g - o);
    }
    return v;
  }
  float lumps(vec3 x, float n) {
    vec3 i = floor(x * n), g = fract(x * n);
    float d = 1.0;
    for (int a = -1; a <= 1; a++) for (int b = -1; b <= 1; b++) for (int c = -1; c <= 1; c++) {
      vec3 o = vec3(a, b, c), r = o + hash3(i + o, n) - g;
      d = min(d, dot(r, r));
    }
    return 1.0 - sqrt(d);
  }
  void main() {
    vec3 p = vec3(gl_FragCoord.xy / uSize, uSlice);
    float s = 0.0, a = 0.5;
    for (float n = 4.0; n < 40.0; n *= 2.0) { s += a * soft(p, n); a *= 0.55; }
    color = vec4(
      clamp(s * 1.05 + 0.5, 0.0, 1.0),
      lumps(p, 4.0) * 0.62 + lumps(p, 8.0) * 0.26 + lumps(p, 16.0) * 0.12,
      lumps(p, 8.0) * 0.62 + lumps(p, 16.0) * 0.26 + lumps(p, 30.0) * 0.12,
      clamp(soft(p + 0.37, 6.0) * 1.1 + 0.5, 0.0, 1.0));
  }
`;

/** Where the low sun shines from, over the left edge of the picture */
const SUN = /* glsl */ `const vec3 SUN = vec3(-0.640, -0.012, -0.768);`;

/**
 * The clouds, as four pictures: red is the light of the dusk on them, green the light of the sky,
 * blue the light of the lightning inside them, and alpha how much of the sky behind shines through.
 */
export const CLOUD_FRAGMENT = /* glsl */ `
  precision highp float;
  precision highp sampler3D;
  uniform sampler3D uNoise;
  uniform vec2 uPicture;
  uniform float uAge;
  uniform float uGap; // where the storm ends on the left, in radians from the middle
  uniform int uSteps;
  out vec4 color;
  ${SUN}
  vec4 cells(vec3 p) { return texture(uNoise, p); }
  /** How thick the cloud is, and in y how thick the rain */
  float tower(vec3 p, vec4 low) {
    vec3 q = p - vec3(-10.6, 0.0, -25.5);
    // A far thunderhead: a column of heaps, and the anvil it spreads at the top
    float lean = q.x - 0.16 * q.y;
    float r = 2.5 - 0.10 * q.y + 0.55 * sin(q.y * 1.5 + 0.7);
    float column = r - length(vec2(lean, q.z * 0.8));
    float shoulder = 1.9 - length(vec3(lean - 2.7, (q.y - 2.3) * 0.9, q.z * 0.7));
    float other = 1.5 - length(vec3(lean + 2.6, (q.y - 1.5) * 0.8, q.z * 0.7));
    float anvil = 0.55 - abs(q.y - 7.5) - 0.055 * length(vec2(lean - 1.6, q.z * 0.6)) ;
    float d = max(max(column, max(shoulder, other)), anvil * 1.5);
    d = min(d, min(8.0 - q.y, q.y - 0.5));
    vec4 a = cells(p * 0.11 + 0.3), b = cells(p * 0.33);
    return smoothstep(0.0, 0.55, d + (a.g - 0.62) * 2.3 + (b.g - 0.6) * 0.9);
  }
  float cloud(vec3 p, bool fine) {
    if (p.z < -15.5) return p.x < 0.0 ? tower(p, vec4(0.0)) * 1.3 : 0.0;
    vec3 w = p + vec3(uAge * 0.011, 0.0, uAge * 0.004);
    vec4 a = cells(w * vec3(0.085, 0.06, 0.085));
    vec4 b = cells(vec3(w.x, 0.3 * w.y - uAge * 0.002, w.z) * 0.23 + 0.17);
    // The underside hangs in pouches, and lowest where the lightning leaves it
    float here = length(vec2(p.x, p.z - ${f(STAND)}) * vec2(0.62, 0.8));
    float base = 1.78 - 0.42 * a.g - 0.52 * b.g * b.g * 1.25 + 0.30 * (a.r - 0.5) - 0.20 * exp(-here * here);
    vec4 e = cells(p * 0.16 + 0.61);
    float edge = (p.x * cos(uGap) - p.z * sin(-uGap)) + 1.7 * (e.g - 0.55) + 1.0 * (b.g - 0.55) + 0.8 * (cells(p * 0.7).b - 0.55);
    float away = -p.z;
    // A lower shelf on the right, with a torn front edge that steps down towards the horizon
    float shelf = smoothstep(-0.15, 0.45, p.x - 0.9 - 0.10 * away + 1.5 * (e.g - 0.55)) * smoothstep(5.6, 6.5, away + 1.7 * (b.g - 0.5)) * smoothstep(12.5, 10.0, away);
    base -= shelf * (0.50 + 0.45 * (b.g - 0.5));
    float inside = max(smoothstep(-0.35, 0.55, edge + 0.22 * (p.y - 1.3)), smoothstep(4.9, 3.6, away + 1.6 * (a.g - 0.5)));
    inside *= smoothstep(15.0, 11.0, away + 2.0 * (a.r - 0.5));
    float d = (p.y - base) * 1.35 - (1.0 - inside) * 2.4;
    if (fine) {
      vec4 c = cells(w * 0.62 + vec3(0.0, uAge * 0.006, 0.0));
      d += (c.b - 0.58) * 0.58 + (c.r - 0.5) * 0.14;
      if (p.z > -10.0) d += (cells(w * 1.7).b - 0.58) * 0.24;
    }
    return smoothstep(0.0, 0.26, d) * smoothstep(7.5, 5.5, p.y);
  }
  float rain(vec3 p) {
    if (p.z < -15.0 || p.y > 1.7) return 0.0;
    vec3 w = vec3(p.x + 0.16 * p.y, 0.05 * p.y, p.z);
    vec4 a = cells(w * vec3(0.10, 1.0, 0.07) + vec3(0.13 + uAge * 0.0006, 0.5, 0.2));
    vec4 b = cells(w * vec3(0.55, 1.0, 0.20) + vec3(0.4, 0.2, 0.0));
    float shaft = smoothstep(0.44, 0.62, a.r + 0.16 * (b.r - 0.5) + 0.05 * clamp(p.x * 0.3, -1.0, 1.4));
    float clear = smoothstep(-0.3, 1.2, p.x * cos(uGap) - p.z * sin(-uGap));
    return shaft * clear * smoothstep(5.2, 8.0, -p.z) * (0.3 + 3.2 * smoothstep(0.35, 0.75, b.r));
  }
  /** Light from a point inside the cloud, dimmed by what is in between */
  float lamp(vec3 p, vec3 from) {
    vec3 d = from - p;
    float way = length(d), thick = 0.0;
    for (int i = 0; i < 3; i++) thick += cloud(p + d * (float(i) + 0.5) / 3.0, false);
    return exp(-thick * way * 0.62) / (0.16 + way * way);
  }
  void main() {
    vec2 at = gl_FragCoord.xy / uPicture;
    float side = (at.x * 2.0 - 1.0) * ${f(SKY_REACH.wide)}, up = at.y * at.y * ${f(SKY_REACH.high)};
    vec3 ray = vec3(sin(side) * cos(up), sin(up), -cos(side) * cos(up));
    vec3 eye = vec3(0.0, 0.10, 0.0);
    float through = 1.0;
    vec3 sum = vec3(0.0);
    float ratio = pow(31.0 / 1.9, 1.0 / float(uSteps));
    float t = 1.9 * (1.0 + (ratio - 1.0) * fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453));
    for (int i = 0; i < uSteps + 40; i++) {
      vec3 p = eye + ray * t;
      // The far thunderhead has small heaps, and needs shorter steps
      float step_ = t > 15.5 ? 0.30 : t * (ratio - 1.0);
      float d = p.y > 0.55 && p.y < 9.0 ? cloud(p, true) : 0.0;
      float wet = rain(p);
      if (d + wet > 0.004) {
        float thick = d * 3.8 + wet * 0.24;
        float seen = exp(-thick * step_);
        float block = 0.0, reach = 0.10;
        for (int k = 0; k < 5; k++) { block += cloud(p + SUN * reach, k < 2) * reach * 0.9; reach *= 2.1; }
        float facing = dot(ray, SUN);
        float dusk = (p.z < -15.5 ? 1.5 : 1.0) * exp(-block * 1.5) * (0.75 + 1.3 * pow(max(facing, 0.0), 5.0)) + 0.35 * exp(-block * 0.35);
        dusk *= 1.0 - exp(-d * 5.0) * 0.5;
        // Hollows between the pouches are darker than what hangs out
        float open = p.z < -15.5 ? 1.0 - 0.85 * cloud(p + vec3(0.15, 0.55, 0.3), false) - 0.15
          : (1.0 - cloud(p + vec3(0.0, -0.13, 0.07), true)) * 0.62 + (1.0 - cloud(p + vec3(0.0, -0.36, 0.18), false)) * 0.38;
        float glow = p.z < -14.0 ? 0.0 : lamp(p, vec3(0.06, 1.98, ${f(STAND + 0.1)})) + 0.42 * lamp(p, vec3(-1.7, 2.05, ${f(STAND - 0.2)})) + 0.42 * lamp(p, vec3(1.75, 2.0, ${f(STAND - 0.1)}));
        float rainy = wet * 0.24 / max(thick, 1e-4);
        vec3 lit = vec3(mix(dusk, 0.30, rainy), mix(open, 0.42, rainy), mix(glow, 0.55 / (0.4 + dot(p.xz - vec2(0.0, ${f(STAND)}), p.xz - vec2(0.0, ${f(STAND)}))), rainy));
        float air = exp(-t * 0.018);
        sum += through * (1.0 - seen) * lit * vec3(air, air, 1.0);
        through *= mix(1.0, seen, air);
        if (through < 0.008) break;
      }
      t += step_;
      if (t > 33.0) break;
    }
    color = vec4(sum, through);
  }
`;

export const QUAD_VERTEX = /* glsl */ `
  void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

/** The whole scene: the sky from its picture, the sea that mirrors it, the far lighthouse, and the lightning on top */
export const SCENE_VERTEX = /* glsl */ `
  uniform mat4 uUnproject;
  varying vec3 vRay;
  varying vec2 vAt;
  void main() {
    vec4 far = uUnproject * vec4(position.xy, 1.0, 1.0);
    vRay = far.xyz / far.w - cameraPosition;
    vAt = position.xy * 0.5 + 0.5;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;
export const SCENE_FRAGMENT = /* glsl */ `
  uniform sampler2D uOld, uNew, uBolt, uMirror, uSoft;
  uniform highp sampler3D uNoise;
  uniform float uBlend, uTime, uLit, uGloom, uHigh, uLight, uSea, uGap;
  uniform vec2 uStrike;         // where the lightning meets the sea
  varying vec3 vRay;
  varying vec2 vAt;
  ${SUN}
  const vec3 DUSK = vec3(1.0, 0.43, 0.27), ROSE = vec3(0.62, 0.20, 0.30), SLATE = vec3(0.105, 0.150, 0.270), FLASH = vec3(0.50, 0.46, 1.0);
  vec4 cloudAt(float side, float up) {
    vec2 at = vec2(side / ${f(SKY_REACH.wide)} * 0.5 + 0.5, sqrt(clamp(up / ${f(SKY_REACH.high)}, 0.0, 1.0)));
    // Four places close together, which takes out the grain that the marching leaves
    vec2 px = 0.8 / vec2(textureSize(uOld, 0)), py = vec2(px.x, -px.y);
    vec4 old = texture2D(uOld, at + px) + texture2D(uOld, at - px) + texture2D(uOld, at + py) + texture2D(uOld, at - py);
    vec4 fresh = texture2D(uNew, at + px) + texture2D(uNew, at - px) + texture2D(uNew, at + py) + texture2D(uNew, at - py);
    return mix(old, fresh, uBlend) * 0.25;
  }
  vec3 skyAt(vec3 ray, float limbs) {
    float side = atan(ray.x, -ray.z), up = asin(clamp(ray.y, 0.0, 1.0));
    float west = exp(-pow((side + 0.60) / 0.46, 2.0));
    vec3 c = mix(vec3(0.020, 0.032, 0.070), vec3(0.008, 0.012, 0.030), smoothstep(0.0, 0.45, up));
    c += vec3(0.060, 0.034, 0.095) * exp(-up / 0.15) * (0.25 + west);
    c += ROSE * 0.50 * exp(-up / 0.060) * (0.13 + west);
    c += DUSK * vec3(1.0, 0.92, 0.70) * 0.85 * exp(-up / 0.020) * (0.20 + west);
    vec4 v = cloudAt(side, up);
    vec3 warm = mix(DUSK, ROSE, smoothstep(0.02, 0.22, up)) * (0.05 + 0.95 * west) * mix(1.0, 0.45, smoothstep(0.10, 0.34, up));
    vec3 cold = vec3(0.20, 0.26, 0.44) * (1.0 - west);
    vec3 lit = v.r * (warm * 0.42 + cold * 0.26) + pow(max(v.g, 0.0), 2.3) * SLATE * 0.74;
    // Light from within, held back where it is strongest so that the folds of the cloud stay visible
    float glow = (pow(v.b, 1.35) * uLit * 1.25 + limbs * 0.20) * (0.02 + 3.0 * pow(max(v.g, 0.0), 4.0)) * mix(1.0, 0.30, smoothstep(0.265, 0.38, up));
    lit += FLASH * glow / (1.0 + 0.48 * glow);
    return (c * v.a + lit) * uGloom;
  }
  /** The glow of the channels, blurred over about a tenth of the picture */
  float wide(vec2 at) {
    float sum = textureLod(uSoft, at, 3.0).r * 2.0, all = 2.0;
    for (int i = 0; i < 10; i++) {
      float a = float(i) * 2.39996, r = sqrt(float(i) + 0.7) * 0.020;
      sum += textureLod(uSoft, at + vec2(cos(a) * r, sin(a) * r * 1.5), 3.0).r;
      all += 1.0;
    }
    return sum / all;
  }
  /** A tower on a rock, black against the last light: in x its shape, in y its lamp */
  vec2 lighthouse(float side, float up) {
    vec2 p = vec2(side - uLight, up) / 0.0235;
    float px = fwidth(p.y) * 0.8;
    float rock = p.y - 0.20 * exp(-pow(p.x * 1.15, 4.0)) - 0.10 * exp(-pow((p.x - 0.75) * 1.9, 2.0)) - 0.05 * sin(p.x * 17.0) * exp(-p.x * p.x);
    float shaft = max(abs(p.x) - mix(0.105, 0.066, clamp(p.y / 0.9, 0.0, 1.0)), p.y - 0.90);
    float gallery = max(abs(p.x) - 0.105, abs(p.y - 0.91) - 0.018);
    float room = max(abs(p.x) - 0.050, abs(p.y - 0.99) - 0.075);
    float roof = max(abs(p.x) + (p.y - 1.06) * 0.75 - 0.075, 1.06 - p.y);
    float house = max(abs(p.x - 0.36) - 0.15, abs(p.y - 0.22) - 0.11);
    float gable = max(abs(p.x - 0.36) * 0.62 + (p.y - 0.33) - 0.105, 0.33 - p.y);
    float d = min(min(min(rock, shaft), min(gallery, roof)), min(min(house, gable), room));
    float lamp = exp(-dot(p - vec2(0.0, 0.99), p - vec2(0.0, 0.99)) * 420.0) * 3.2 + 0.030 / (0.05 + dot(p - vec2(0.0, 0.99), p - vec2(0.0, 0.99)) * 9.0) * exp(-length(p - vec2(0.0, 0.99)) * 1.5);
    float window = smoothstep(px, -px, max(abs(p.x - 0.31) - 0.022, abs(p.y - 0.225) - 0.030));
    return vec2(smoothstep(px, -px, d), lamp + window * 0.8);
  }
  vec3 waves(vec2 p, float far) {
    // Slopes of the water, from noise running in several directions. Ripples too small to see are left out.
    vec2 s = vec2(0.0);
    float size = 0.42, strength = 0.055, turn = 0.35;
    for (int i = 0; i < 6; i++) {
      mat2 m = mat2(cos(turn), sin(turn), -sin(turn), cos(turn));
      float seen = smoothstep(0.0, 1.0, size * uHigh / (far * far * 190.0));
      vec2 q = m * p / size * vec2(0.55, 1.0) + vec2(0.0, uTime * 0.016 / sqrt(size) * 0.55) + float(i) * 0.37;
      vec2 g = vec2(texture(uNoise, vec3(q * 0.25, 0.2)).r, texture(uNoise, vec3(q * 0.25 + 0.5, 0.7)).r) - 0.5;
      s += g * m * strength * mix(0.25, 1.0, seen);
      size *= 0.52; strength *= 0.94; turn += 1.1;
    }
    return normalize(vec3(-s.x * 1.5, 1.0, -s.y * 2.2));
  }
  void main() {
    vec3 ray = normalize(vRay);
    float horizon = ray.y;
    vec3 c;
    float side = atan(ray.x, -ray.z);
    if (horizon > 0.0) {
      // The limbs light the folds of the cloud they run under
      float limbs = wide(vAt) * max(smoothstep(uGap - 0.10, uGap + 0.06, side), smoothstep(0.20, 0.27, horizon));
      c = skyAt(ray, limbs / (1.0 + 0.9 * limbs));
      vec2 l = lighthouse(side, horizon);
      c = mix(c, vec3(0.006, 0.007, 0.013) + FLASH * 0.02 * uLit, l.x) + vec3(1.0, 0.60, 0.26) * l.y;
    } else {
      float t = cameraPosition.y / max(-horizon, 1e-4);
      vec3 p = cameraPosition + ray * t;
      vec3 n = waves(p.xz, t);
      vec3 back = reflect(ray, n);
      back.y = abs(back.y) + 0.008;
      float facing = max(dot(-ray, n), 0.0);
      float shine = 0.03 + 0.97 * pow(1.0 - facing, 5.0);
      c = vec3(0.0035, 0.0075, 0.0130) * uGloom + skyAt(normalize(back), 0.0) * shine * 0.86;
      // The lightning in the water: its own mirror image, shaken by the slopes, and drawn out towards the eye
      vec3 m = vec3(0.0);
      float total = 0.0;
      for (int i = -3; i <= 3; i++) {
        float k = float(i) / 3.0, w = exp(-k * k * 1.3);
        vec2 at = vAt + vec2(n.x * 0.16, n.z * 0.95 + k * 0.016 * (1.0 + 6.0 * abs(n.z)));
        m += texture2D(uMirror, at).rgb * w;
        total += w;
      }
      c += m / total * (0.35 + 0.65 * shine) * 1.05;
      // Under the limbs the whole sea shimmers a little
      float above = wide(vec2(vAt.x + n.x * 0.1, uSea * 2.0 - vAt.y + 0.10 + n.z * 0.9));
      c += FLASH * 0.16 * above / (1.0 + above) * (0.35 + shine);
      vec2 off = p.xz - uStrike;
      // The water round the place it strikes is lit, and so are the faces of the waves that lean towards it
      float pool = exp(-dot(off, off * vec2(1.0, 0.03)) / 0.55);
      float lean = max(dot(normalize(vec3(-off.x, 0.55, -off.y)), n), 0.0);
      c += FLASH * vec3(0.9, 1.0, 1.0) * uLit * (0.16 * pool * lean * lean + 0.055 * pow(lean, 6.0) * exp(-dot(off, off) * 0.06));
      float across = (atan(p.x, -p.z) - uLight + n.x * 0.10) / 0.0035;
      c += vec3(1.0, 0.55, 0.22) * 0.34 * exp(-across * across) * smoothstep(0.0, 0.02, n.z + 0.03) * exp(horizon * 26.0);
      c = mix(c, skyAt(vec3(ray.x, 0.004, ray.z), 0.0) * 0.72, exp(horizon * 260.0) * 0.75);
    }
    vec3 b = texture2D(uBolt, vAt).rgb;
    float haze = texture2D(uSoft, vAt).r * step(0.0, horizon);
    b += vec3(0.20, 0.15, 0.62) * 0.36 * haze / (1.0 + 1.1 * haze);
    gl_FragColor = vec4(max(c, 0.0) + b, 1.0);
  }
`;

/**
 * Channels. Every stretch is a strip that always faces the eye, a little wider than it looks, so that
 * the glow can be drawn as a distance from its middle line. Strips are joined by keeping the brightest,
 * so neither joints nor crossings add up.
 */
export const LINE_VERTEX = /* glsl */ `
  attribute vec3 aFrom, aTo;
  attribute vec4 aWhen; // when it begins and ends to grow, when the search gives it up, and how far down the path of the answer it lies (−1: not on it)
  attribute float aRank;
  uniform float uClock, uMirrored, uTurn, uPixel, uGlow, uThick, uSweep, uSoft;
  uniform vec2 uView;
  uniform vec3 uPlace;
  varying vec2 vPlace, vEnd;
  varying float vRank, vAlong, vHeat, vHere, vHeight, vWide, vHalo;
  vec4 look(vec3 p) {
    p += uPlace;
    float c = cos(uTurn), s = sin(uTurn);
    p.xz = mat2(c, -s, s, c) * p.xz + vec2(0.0, ${f(STAND)});
    p.y *= uMirrored;
    return projectionMatrix * viewMatrix * vec4(p, 1.0);
  }
  void main() {
    float grown = clamp((uClock - aWhen.x) / max(aWhen.y - aWhen.x, 1e-4), 0.0, 1.0);
    vec3 to = mix(aFrom, aTo, grown);
    vec4 a = look(aFrom), b = look(to);
    vec2 pa = a.xy / a.w * 0.5 * uView, pb = b.xy / b.w * 0.5 * uView;
    vec2 d = pb - pa;
    float far = length(d);
    d = far > 1e-3 ? d / far : vec2(0.0, 1.0);
    bool path = aWhen.w >= 0.0;
    vWide = uPixel * uThick * (path ? 1.45 : 0.32 + 1.9 * aRank * aRank);
    vHalo = uPixel * (path ? 11.0 : 1.6 + 6.0 * aRank) * uThick;
    float pad = path ? mix(vHalo * 1.5, vHalo * 5.0, uGlow) : vHalo * 2.6;
    if (uSoft > 0.5) { vHalo = uPixel * 15.0; pad = vHalo * 2.2; }
    vec2 corner = vec2(position.x * (far * 0.5 + pad), position.y * pad);
    vPlace = corner + vec2(far * 0.5, 0.0);
    vEnd = vec2(far, 0.0);
    vec2 at = (pa + pb) * 0.5 + d * corner.x + vec2(-d.y, d.x) * corner.y;
    vRank = aRank;
    vAlong = aWhen.w;
    vHere = aFrom.y;
    float age = uClock - aWhen.y;
    vHeat = age > 0.0 ? exp(-age / 0.55) : 1.0;
    float alive = uClock < aWhen.z ? 1.0 : exp(-(uClock - aWhen.z) / 0.9);
    float again = (uSweep - aWhen.y) / 0.16;
    vHeat = max(max(vHeat, alive * 0.62), 0.30 * exp(-again * again));
    vHeight = mix(aFrom.y, aTo.y, 0.5);
    gl_Position = grown <= 0.0 || a.w <= 0.0 ? vec4(2.0, 2.0, 2.0, 1.0) : vec4(at / (0.5 * uView), 0.0, 1.0);
  }
`;
export const LINE_FRAGMENT = /* glsl */ `
  uniform float uGhost, uFront, uLit, uSeen, uGlow, uCeiling, uSoft;
  uniform vec3 uTint;
  varying vec2 vPlace, vEnd;
  varying float vRank, vAlong, vHeat, vHere, vHeight, vWide, vHalo;
  void main() {
    float d = length(vec2(vPlace.x - clamp(vPlace.x, 0.0, vEnd.x), vPlace.y));
    if (uSoft > 0.5) {
      // Every stretch gives a little light to the air around it, so that where hundreds lie close together the rain glows
      float much = exp(-d * d / (vHalo * vHalo)) * min(1.0, vEnd.x / vHalo) * (uGhost * (0.30 + 1.4 * vRank) + vHeat * 0.16) * 0.34;
      gl_FragColor = vec4(vec3(vAlong < 0.0 ? much : 0.0) * uSeen * (1.0 - step(0.001, uTint.x)), 1.0);
      return;
    }
    float core = smoothstep(vWide + 0.75, max(vWide - 0.75, 0.0), d) * min(1.0, vWide + 0.35);
    float halo = exp(-d / vHalo * 1.9);
    vec3 violet = mix(vec3(0.24, 0.15, 0.80), vec3(0.80, 0.72, 1.08), smoothstep(0.15, 0.62, vRank));
    float ghost = uGhost * (0.05 + 3.6 * pow(vRank, 1.6));
    float heat = vHeat * (0.07 + 0.93 * pow(vRank, 1.4));
    vec3 c = violet * (core * (ghost + heat * 0.95) + halo * (ghost * 0.16 + heat * 0.15)) + vec3(0.55, 0.5, 0.75) * core * heat * 0.35;
    if (vAlong >= 0.0) {
      // The return stroke climbs from the sea to the cloud
      float lit = uLit * smoothstep(0.0, 0.10, vAlong - 1.0 + uFront * 1.10);
      float heart = smoothstep(vWide * 1.25 + 0.9, vWide * 0.55, d);
      c = max(c, lit * (vec3(1.0, 0.94, 1.02) * 3.1 * heart + vec3(0.50, 0.42, 1.0) * 0.85 * halo + vec3(0.20, 0.14, 0.62) * 0.30 * uGlow * exp(-d / vHalo * 0.62)));
    }
    c = mix(c, uTint * (core * 1.5 + halo * 0.35), step(0.001, uTint.x));
    // The cloud hides where the channels begin
    float veil = smoothstep(uCeiling, uCeiling - 0.34, vHere);
    gl_FragColor = vec4(c * veil * uSeen, 1.0);
  }
`;
