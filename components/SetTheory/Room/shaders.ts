import { FOOT, PATH_GLSL, SLOPE } from './path';
import { GREAT, GREAT_LAMP, LAMP, POST } from './solids';

const COMMON = /* glsl */ `
  uniform float uTime;
  uniform float uPixel; // what one pixel covers, one metre away
  uniform float uView; // 1 on the path, and smaller the nearer the eye is to the summit
  uniform float uHaze;
  uniform vec2 uFloor; // the height at which the mist lies in the valleys, and how deep it is
  uniform float uFirst; // the row that begins with gate 0
  uniform float uPaired; // how many gates have been given a whole number
  uniform float uDusk;
  uniform float uHigh; // 1 when the eye is above the mountain, and 0 on the path
  ${PATH_GLSL}
  float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + 1.0), f.x), f.y);
  }
  float fbm(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { s += a * noise(p); p = p * 2.03 + 17.1; a *= 0.5; } return s; }
  uniform vec2 uBand; // where the last light is
  uniform vec2 uTurned; // the rows left behind have turned the mountain by this angle: its cosine and sine

  /** The sky above the mist, without its stars */
  vec3 heaven(vec3 d) {
    float side = 0.5 + 0.5 * dot(normalize(d.xz + 1e-5), uBand);
    float up = max(d.y, 0.0);
    vec3 c = mix(vec3(0.042, 0.130, 0.290), vec3(0.0055, 0.018, 0.066), smoothstep(0.0, 0.55, up));
    // Rose above gold above the last of the daylight
    c = mix(c, vec3(0.19, 0.105, 0.23), exp(-up * 9.0) * pow(side, 5.0) * 0.85);
    c += vec3(0.80, 0.16, 0.13) * exp(-up * 14.0) * pow(side, 9.0) * 0.40;
    c += vec3(1.0, 0.47, 0.06) * exp(-up * 24.0) * pow(side, 14.0) * 0.74;
    return c * uDusk;
  }
  vec3 mistColour(vec3 d) {
    float side = 0.5 + 0.5 * dot(normalize(d.xz + 1e-5), uBand);
    return mix(vec3(0.011, 0.033, 0.078), vec3(0.044, 0.046, 0.096), pow(side, 6.0)) * uDusk;
  }
  /** From above, the last blue light comes from one side and shows every fold of the mountain */
  vec3 sideLight(vec3 n) {
    return vec3(0.42, 0.66, 1.15) * uHigh * uDusk * max(0.0, dot(n, normalize(vec3(uBand.y - 0.45 * uBand.x, 0.55, -(uBand.x) - 0.45 * uBand.y))));
  }
  /** What the air does to a colour on its way to the eye: thin blue haze, and mist lying in the valleys */
  vec3 air(vec3 c, vec3 p) {
    c = clamp(c, 0.0, 6.0); // at the very edge of a triangle the numbers can run wild
    vec3 d = p - cameraPosition;
    float l = length(d);
    d /= l;
    float haze = 1.0 - exp(-max(0.0, l / uView - 6.0) * uHaze);
    vec2 q = mat2(uTurned.x, uTurned.y, -uTurned.y, uTurned.x) * p.xz / uFloor.y;
    float drift = fbm(q * 0.62 + uTime * 0.008) * 2.6 + 0.8 * fbm(q * 2.1 - uTime * 0.014) - 1.6;
    float deep = smoothstep(0.7, -1.0, (p.y - uFloor.x) / uFloor.y - drift);
    // Thin wisps cross the slopes above it
    float wisp = smoothstep(0.50, 0.74, fbm(vec2(atan(q.y, q.x) * 3.0 + uTime * 0.010, p.y / uFloor.y * 0.9)));
    deep = max(deep, wisp * 0.5 * uHigh * smoothstep(4.6, 1.2, (p.y - uFloor.x) / uFloor.y));
    deep *= smoothstep(1.0, 9.0, l / uView);
    return mix(c, mistColour(d) * (1.0 + 0.53 * deep), 1.0 - (1.0 - haze) * (1.0 - deep * 0.97));
  }
`;

/** Light of the lanterns, worked out from where the gates stand. Everything is in metres of the row: how much of it is left, how far out, and how high. */
const LAMPS = /* glsl */ `
  const float POST = ${POST.toFixed(3)};
  float gapAt(float left) { return left * (1.0 - RATIO); }
  /** Gates grow thin where they crowd together, so they never touch */
  float thinAt(float gap) { return min(1.0, gap * 1.4); }
  float pairNumber(float row, float step_) { float w = row + step_; return 0.5 * w * (w + 1.0) + step_; }
  const vec3 WARM = vec3(1.0, 0.50, 0.17);
  const vec3 JADE = vec3(0.42, 0.95, 0.80);
  vec3 lampColour(float row, float k) {
    float n = pairNumber(row - uFirst, k);
    return mix(WARM, JADE, smoothstep(n, n + 0.6, uPaired));
  }
  float flicker(float row, float k) { return 0.90 + 0.10 * sin(uTime * (2.1 + 0.7 * sin(k * 7.1)) + k * 2.4 + row); }
  /** How much light gets between the posts of the row to a point outside them */
  float between(float left, float out_, float to, float reach) {
    float a = abs(out_);
    if (a < POST) return 1.0;
    float c = left + (to - left) * (1.0 - POST / a);
    if (c <= 0.02 || c >= ROW) return 1.0;
    float k = floor(log(c / ROW) / LOG + 0.5);
    float at = ROW * pow(RATIO, k), half_ = 0.15 * thinAt(gapAt(at)), soft = 0.04 + 0.11 * (a - POST) * reach;
    return smoothstep(half_ - soft, half_ + soft, abs(c - at));
  }
  /** Diffuse light in rgb. The normal and the view are along the path, outward, and up. */
  vec3 lamps(float w, vec2 q, vec3 n, vec3 v, float wrap, float shine, out vec3 gleam) {
    gleam = vec3(0.0);
    float row = floor(w), left = leftOf(w);
    if (row < uFirst - 1.0) return vec3(0.0);
    vec3 sum = vec3(0.0);
    float own = max(row, uFirst);
    // On the way to gate 0 there is more than a whole row ahead
    if (row < uFirst) left = ROW + (exp(LOG * (w - uFirst)) - 1.0) * ROW / (1.0 - RATIO);
    float dense = smoothstep(1.5, 0.6, gapAt(left));
    float from = max(0.0, floor(log(max(left, 1e-4) / ROW) / LOG));
    if (dense < 1.0) for (int i = -1; i <= 2; i++) {
      float k = from + float(i);
      if (k < 0.0 || (k < 0.5 && own > uFirst)) continue;
      float at = ROW * pow(RATIO, k);
      vec3 to = vec3(left - at, -q.x, ${LAMP.toFixed(2)} - q.y);
      float d2 = dot(to, to);
      vec3 l = to / sqrt(d2);
      float power = min(1.0, gapAt(at) / 1.5) * flicker(own, k) * between(left, q.x, at, 1.0);
      vec3 colour = lampColour(own, k) * power;
      sum += colour * max(0.0, (dot(n, l) + wrap) / (1.0 + wrap)) / (0.30 + d2);
      gleam += colour * pow(max(0.0, dot(n, normalize(l + v))), shine) / (0.5 + 0.35 * d2);
    }
    sum *= 1.0 - dense;
    gleam *= 1.0 - dense;
    if (dense > 0.0) {
      // So many lanterns that they make one line of light
      vec2 to = vec2(-q.x, ${LAMP.toFixed(2)} - q.y);
      float d = length(to);
      vec3 l = normalize(vec3(0.0, to / d));
      float past = abs(q.x) > POST ? 0.55 : 1.0;
      vec3 colour = lampColour(own, from) * dense * past * 0.667;
      sum += colour * 2.0 * max(0.0, (dot(n, l) + wrap) / (1.0 + wrap)) / (0.2 + d);
      vec3 h = normalize(l + vec3(0.0, normalize(v.yz + 1e-4)));
      gleam += colour * pow(max(0.0, dot(normalize(vec3(0.0, n.yz) + 1e-4), h)), shine) / (0.4 + 0.3 * d);
    }
    // The two lanterns of the nearest great gate
    bool start = left > ROW * 0.5;
    if (!(start && own <= uFirst)) {
      float size = ${GREAT.toFixed(2)};
      for (int i = -1; i <= 1; i += 2) {
        vec3 to = vec3(left - (start ? ROW : 0.0), float(i) * ${GREAT_LAMP.out.toFixed(2)} * size - q.x, ${GREAT_LAMP.high.toFixed(2)} * size - q.y);
        float d2 = dot(to, to);
        vec3 l = to / sqrt(d2);
        vec3 colour = lampColour(start ? own : own + 1.0, 0.0) * 1.9;
        sum += colour * max(0.0, (dot(n, l) + wrap) / (1.0 + wrap)) / (0.5 + d2);
        gleam += colour * pow(max(0.0, dot(n, normalize(l + v))), shine) / (0.8 + 0.3 * d2);
      }
    }
    return sum;
  }
  /** How open the sky is above a place on the path: the beams close over it as the gates crowd together */
  float openAbove(float w, float out_) {
    float row = floor(w);
    if (row < uFirst) return 1.0;
    float gap = gapAt(leftOf(w)), shut = clamp(0.42 * thinAt(gap) / max(gap, 1e-5) * 1.35, 0.0, 0.86);
    return 1.0 - shut * smoothstep(2.4, 0.9, abs(out_));
  }
  /** The last of the daylight, low and from one side, cut into stripes by the posts. l is the way to it, along and outward. */
  float stripes(float w, vec2 q, vec2 l) {
    if (floor(w) < uFirst) return 1.0;
    float side = l.y > 0.0 ? POST : -POST;
    float t = (side - q.x) / (abs(l.y) < 0.05 ? 0.05 * sign(l.y + 1e-4) : l.y);
    float lit = 1.0, left = leftOf(w);
    for (int i = 0; i < 2; i++) {
      float far = i == 0 ? t : t - 2.0 * POST / max(abs(l.y), 0.05);
      if (far < 0.0) continue;
      float c = left - l.x * far;
      if (c < 0.02 || c > ROW) continue;
      float k = floor(log(c / ROW) / LOG + 0.5), at = ROW * pow(RATIO, k);
      float half_ = 0.16 * thinAt(gapAt(at)) / max(abs(l.y), 0.25), soft = 0.03 + 0.07 * far;
      float hit = smoothstep(half_ + soft, half_ - soft, abs(c - at)) * smoothstep(3.4, 2.9, q.y + far * 0.16);
      lit *= 1.0 - hit;
    }
    return lit;
  }
  float pathHeight(float w) { return -${(SLOPE * FOOT).toFixed(5)} * exp(LOG * w); }
`;

const FRAME = /* glsl */ `
  vec3 local(vec3 n, vec2 a) { return vec3(dot(n.xz, a), dot(n.xz, vec2(-a.y, a.x)), n.y); }
`;

export const GROUND_VERTEX = /* glsl */ `
  attribute vec3 aMark; // rows along the path, metres outward from its middle, and how thick the wood stands
  attribute vec2 aWay; // forward along the path, in x and z
  varying vec3 vMark;
  varying vec2 vWay;
  varying vec3 vPlace;
  varying vec3 vNormal;
  void main() {
    vMark = aMark;
    vWay = aWay;
    vPlace = position;
    vNormal = normal;
    gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
  }
`;

export const GROUND_FRAGMENT = /* glsl */ `
  ${COMMON}${LAMPS}${FRAME}
  varying vec3 vMark;
  varying vec2 vWay;
  varying vec3 vPlace;
  varying vec3 vNormal;
  /** Old paving: how high it is, how much of it is a joint, and which stone this is */
  vec3 paving(vec2 q, float step_) {
    float lane = q.y * 1.35 + 0.35 * (hash(vec2(step_, 3.0)) - 0.5) + 0.05 * sin(q.x * 9.0);
    float cut = floor(lane + 0.5);
    float along = q.x + 0.5 * hash(vec2(cut, step_)) + 0.03 * sin(q.y * 11.0);
    float stone = floor(along);
    vec2 e = vec2(abs(fract(along) - 0.5), abs(lane - cut));
    float edge = max(smoothstep(0.445, 0.49, e.x), smoothstep(0.44, 0.49, e.y));
    float id = hash(vec2(stone + cut * 7.0, step_ + 0.5));
    return vec3((1.0 - edge) * (0.6 + 0.4 * id), edge, id);
  }
  void main() {
    float w = vMark.x, row = floor(w), left = leftOf(w), inRow = exp(LOG * fract(w));
    float size = exp(LOG * row);
    vec2 q = vec2(vMark.y * inRow, (vPlace.y - pathHeight(w)) / size);
    float gone = ROW - left; // metres since the row began
    float far = length(vPlace - cameraPosition);
    float pixel = far * uPixel / size;
    vec2 a = normalize(vWay);
    vec3 n = normalize(vNormal), v = normalize(cameraPosition - vPlace);
    // Down the bank as well as across it, and down the front of each step as well as along it
    vec2 at = abs(vMark.y) < 1.3 ? vec2(gone - q.y, vMark.y) : vec2(gone, vMark.y - q.y);
    float fine = 1.0 - smoothstep(0.02, 0.14, pixel);

    float onStone = smoothstep(1.16, 1.06, abs(vMark.y) + 0.14 * (noise(at * 3.1) - 0.5));
    float step_ = floor(gone / ROW * STEPS);
    vec3 pave = paving(vec2(gone * 1.05, vMark.y), step_);
    float grain = fbm(at * 5.0), patches = fbm(at * vec2(0.9, 1.2) + row * 3.0);
    float moss = smoothstep(0.50, 0.72, patches + 0.16 * abs(vMark.y) + 0.20 * pave.y + 0.12 * (grain - 0.5));
    moss = mix(1.0, moss * 0.9, onStone);

    // Bumps, from the heights a little further on
    if (fine > 0.0) {
      vec2 e = vec2(0.025, 0.0);
      vec3 px = paving(vec2((gone + e.x) * 1.05, vMark.y), step_), pz = paving(vec2(gone * 1.05, vMark.y + e.x), step_);
      vec2 rough = vec2(fbm((at + e.xy) * 5.0) - grain, fbm((at + e.yx) * 5.0) - grain);
      float tufts = noise(at * 17.0) + 0.5 * noise(at * 6.0);
      vec2 tuft = vec2(noise((at + e.xy * 0.6) * 17.0) + 0.5 * noise((at + e.xy * 0.6) * 6.0) - tufts, noise((at + e.yx * 0.6) * 17.0) + 0.5 * noise((at + e.yx * 0.6) * 6.0) - tufts);
      vec2 tip = mix(rough * 2.3 + tuft * 0.9, rough * 0.65 + (vec2(px.x, pz.x) - pave.x) * 0.22, onStone * (1.0 - 0.7 * moss));
      tip *= fine;
      n = normalize(n - vec3(a.x, 0.0, a.y) * tip.x - vec3(-a.y, 0.0, a.x) * tip.y);
    }
    vec3 ln = local(n, a), lv = local(v, a);

    float front = smoothstep(0.93, 0.5, normalize(vNormal).y); // of a step
    vec3 stone = mix(vec3(0.052, 0.058, 0.070), vec3(0.105, 0.105, 0.110), pave.z) * (0.62 + 0.75 * grain);
    stone = mix(stone, vec3(0.012, 0.016, 0.016), pave.y * 0.85) * (1.0 - 0.6 * front);
    vec3 green = mix(vec3(0.016, 0.036, 0.012), vec3(0.055, 0.090, 0.020), noise(at * 2.3 + 9.0)) * (0.35 + 0.8 * noise(at * 19.0) + 0.55 * noise(at * 47.0) * fine);
    // Moss grows in cushions of small stars
    vec2 tuftAt = at * 27.0 + 1.6 * vec2(noise(at * 7.0), noise(at * 7.0 + 5.0));
    tuftAt.x += 0.5 * floor(tuftAt.y);
    float kind = hash(floor(tuftAt));
    vec2 star = fract(tuftAt) - 0.5 - 0.42 * (vec2(kind, fract(kind * 17.0)) - 0.5);
    float close = 1.0 - smoothstep(0.003, 0.012, pixel);
    green *= 1.0 + close * ((0.35 + 0.8 * kind) * smoothstep(0.30 + 0.2 * kind, 0.0, length(star)) - 0.25);
    vec3 needles = mix(vec3(0.022, 0.019, 0.013), vec3(0.050, 0.034, 0.019), noise(at * vec2(31.0, 9.0)));
    float litter = smoothstep(0.48, 0.70, fbm(at * 0.8 + 31.0)) * smoothstep(1.3, 2.6, abs(vMark.y));
    vec3 skin = mix(mix(green, needles, litter), stone, onStone * (1.0 - moss));

    // Bare rock where it is steep, and grass in the clearings
    float wild = smoothstep(2.6, 4.5, abs(vMark.y));
    vec3 lie = vPlace / size;
    float layers = fbm(vec2(lie.y * 0.55 + 0.8 * noise(lie.xz * 0.16), gone * 0.12)), cracks = fbm(vec2(gone * 0.55, lie.y * 0.24));
    float seam = smoothstep(0.10, 0.0, abs(cracks - 0.47)) + smoothstep(0.07, 0.0, abs(layers - 0.5));
    float bare = wild * smoothstep(0.50, 0.40, normalize(vNormal).y + 0.24 * (cracks - 0.5));
    float grass = wild * smoothstep(-0.30, -0.75, vMark.z) * (1.0 - bare);
    skin = mix(skin, mix(vec3(0.030, 0.050, 0.022), vec3(0.070, 0.085, 0.034), grain), grass);
    skin = mix(skin, mix(vec3(0.030, 0.034, 0.044), vec3(0.150, 0.145, 0.150), layers) * (0.55 + 0.8 * cracks) * (1.0 - 0.42 * seam), bare);
    n = normalize(n + bare * vec3(cracks - 0.5, layers - 0.5, grain - 0.5) * 1.1);
    float open = openAbove(w, q.x);
    float up = 0.5 + 0.5 * n.y;
    vec3 light = mix(vec3(0.05, 0.08, 0.13), vec3(0.26, 0.44, 0.88), up * up) * (0.25 + 0.75 * open) * 0.46 * uDusk;
    vec3 band = normalize(vec3(uBand.x, 0.16, uBand.y));
    vec2 lb = local(band, a).xy;
    float low = max(0.0, dot(n, band)) * stripes(w, q, lb) * (0.35 + 0.65 * smoothstep(0.35, 0.65, noise(at * 0.13 + 4.0)));
    light += vec3(0.95, 0.46, 0.34) * low * 0.85 * uDusk;
    float wet = onStone * (1.0 - moss) * (1.0 - 0.8 * front) * (1.0 - 0.8 * pave.y);
    vec3 gleam;
    vec3 warm = lamps(w, q, ln, lv, 0.05, mix(9.0, 90.0, wet), gleam);
    light += warm * mix(5.2, 15.0, uHigh);
    light += vec3(0.20, 0.32, 0.55) * uHigh * uDusk * 0.5 * up;
    light += sideLight(n) * 1.5;
    vec3 c = skin * light;

    // Wet stone: the sky, the lanterns, and the posts beside it
    float fresnel = 0.05 + 0.85 * pow(1.0 - max(0.0, dot(n, v)), 5.0);
    float film = wet * (0.45 + 0.55 * smoothstep(0.35, 0.6, patches + 0.2 * noise(at * 7.0)));
    vec3 r = reflect(-v, normalize(mix(n, vec3(0.0, 1.0, 0.0), 0.3)));
    vec3 lr = local(r, a);
    c += film * fresnel * heaven(vec3(r.x, abs(r.y), r.z)) * open * 0.9;
    if (row >= uFirst && fine > 0.0) {
      float t = ((lr.y > 0.0 ? POST : -POST) - q.x) / (abs(lr.y) < 0.02 ? 0.02 : lr.y);
      float hit = left - lr.x * t, high = lr.z * t;
      if (hit > 0.02 && hit < ROW && high < 2.9) {
        float k = floor(log(hit / ROW) / LOG + 0.5), post = ROW * pow(RATIO, k);
        float wide = 0.15 * thinAt(gapAt(post)), blur = 0.02 + 0.04 * t;
        c += film * fresnel * fine * smoothstep(wide + blur, wide - blur, abs(hit - post)) * smoothstep(0.35, 0.6, high) * vec3(0.95, 0.11, 0.03) * 1.1;
      }
    }
    c += gleam * mix(0.010, 0.85, film) * (0.55 + 0.9 * pave.z);
    gl_FragColor = vec4(air(c, vPlace), 1.0);
  }
`;

export const GATE_VERTEX = /* glsl */ `
  ${PATH_GLSL}${FRAME}
  attribute float aPart;
  attribute vec4 aGate; // rows along the path, its row, its number in the row, and its place on the sheet of names
  attribute vec4 aFoot; // where it stands, and its size
  attribute vec4 aSlim; // how thin it is along the path, how large its lantern is, and the way forward
  varying vec2 vWay;
  uniform float uFirst;
  uniform float uView;
  uniform float uHigh;
  uniform vec2 uNear; // within this distance the fine gates are drawn, and beyond it the plain ones. The second number says which these are.
  varying vec3 vPlace;
  varying vec3 vNormal;
  varying vec3 vOwn;
  varying vec2 vUv;
  varying float vPart;
  varying vec4 vGate;
  void main() {
    vec3 p = position;
    float size = aFoot.w;
    if ((aPart > 1.5 && aPart < 2.5) || aPart > 6.5) { // a lantern
      p.y = LAMP_HIGH + (p.y - LAMP_HIGH) * aSlim.y; p.x = LAMP_OUT * sign(p.x) + (p.x - LAMP_OUT * sign(p.x)) * aSlim.y; }
    p.z *= aSlim.x;
    // The gate at the summit stands astride the peak, on piers that go down to the rock
    if (aGate.y > 9e3 && p.y < 0.0) p.y -= 1.9;
    // Drawn a little larger from far above, or the red could not be seen
    if (uNear.y < 1.5) p.xy *= 1.0 + 0.45 * uHigh;
    vec2 a = aSlim.zw;
    vWay = a;
    vec3 ahead = vec3(a.x, 0.0, a.y), side = vec3(-a.y, 0.0, a.x);
    // The builder looks along −z, with +x to the right and outward
    vPlace = aFoot.xyz + (side * p.x + vec3(0.0, p.y, 0.0) - ahead * p.z) * size;
    vNormal = side * normal.x + vec3(0.0, normal.y, 0.0) - ahead * normal.z / max(aSlim.x, 0.15);
    vOwn = vec3(position.x, uNear.y < 1.5 ? position.y : p.y, p.z);
    vUv = uv;
    vPart = aPart;
    vGate = aGate;
    float near = step(distance(aFoot.xyz, cameraPosition), uNear.x * uView);
    // Gate 0 is an ordinary one, and the first of every other row is great
    float shown = uNear.y > 1.5 ? step(uFirst + 0.5, aGate.y) : step(uFirst - 0.5, aGate.y) * step(abs(near - uNear.y), 0.5) * (aGate.z < 0.5 ? step(aGate.y, uFirst + 0.5) : 1.0);
    gl_Position = shown < 0.5 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * viewMatrix * vec4(vPlace, 1.0);
  }
`;

export const GATE_FRAGMENT = /* glsl */ `
  ${COMMON}${LAMPS}${FRAME}
  uniform sampler2D uNames;
  uniform vec2 uCells; // names across the sheet, and down it
  varying vec3 vPlace;
  varying vec3 vNormal;
  varying vec3 vOwn;
  varying vec2 vUv;
  varying float vPart;
  varying vec4 vGate;
  varying vec2 vWay;
  void main() {
    float w = vGate.x, size = exp(LOG * vGate.y);
    vec3 v = normalize(cameraPosition - vPlace), n = normalize(vNormal);
    vec3 own = vOwn * SIZE;
    float pixel = distance(vPlace, cameraPosition) * uPixel / size;
    float fine = 1.0 - smoothstep(0.004, 0.03, pixel);
    vec3 lampHue = lampColour(vGate.y, vGate.z);
    float part = floor(vPart + 0.5);
    if (part == 3.0 && vGate.w < 0.0) discard; // too far along the row to have its number written
    if (part == 2.0) {
      // Paper on thin ribs, brightest where the flame is
      float rib = 0.5 + 0.5 * cos(vUv.y * 6.283 * 9.0);
      float facing = max(0.0, dot(n, v));
      vec3 c = lampHue * (0.50 + 1.25 * pow(facing, 1.6)) * mix(1.0, 0.72 + 0.28 * rib, fine) * (1.0 - 0.45 * abs(2.0 * vUv.y - 1.0));
      c += vec3(1.0, 0.86, 0.60) * pow(facing, 5.0) * 0.55 * (1.0 - abs(2.0 * vUv.y - 1.0));
      gl_FragColor = vec4(air(c * 1.35 * flicker(vGate.y, vGate.z), vPlace), 1.0);
      return;
    }
    vec2 a = vWay;
    float grit = hash(vec2(vGate.z, vGate.y) + 0.7);
    // Wear runs down the posts and along the beams
    bool upright = part == 6.0;
    if (upright) part = 0.0;
    if (part == 7.0) part = 1.0;
    vec2 g = upright ? vec2(vUv.x * 9.0 + grit * 40.0, own.y * 0.9) : vec2(own.y * 9.0 + own.z * 7.0, own.x * 1.1 + grit * 40.0);
    float grain = fine > 0.0 ? fbm(g * vec2(2.2, 1.3)) : 0.45;
    float streak = fine > 0.0 ? noise(g * vec2(9.0, 0.8)) : 0.5;
    vec3 skin;
    float gloss = 46.0, polish = 0.05;
    bool dark = GREAT_ONE > 0.5;
    if (part == 0.0 && !dark) {
      skin = mix(vec3(0.40, 0.034, 0.010), vec3(0.62, 0.100, 0.020), grain + 0.25 * (streak - 0.5));
      // Worn through near the ground, and darkened by rain below the beams
      float worn = smoothstep(0.62, 0.78, grain + 0.22 * streak + 0.16 * smoothstep(1.5, 0.45, own.y) * (upright ? 1.0 : 0.0));
      skin = mix(skin, vec3(0.16, 0.055, 0.030), worn * 0.62);
      skin *= 0.72 + 0.28 * smoothstep(0.0, 0.5, streak);
      polish = 0.075 * (1.0 - 0.8 * worn);
    } else if (part == 0.0 || part == 1.0) {
      skin = mix(vec3(0.010, 0.010, 0.013), vec3(0.030, 0.027, 0.028), grain);
      polish = dark ? 0.16 : 0.05;
      gloss = dark ? 80.0 : 30.0;
    } else if (part == 4.0) {
      skin = vec3(0.78, 0.45, 0.13) * (0.7 + 0.5 * grain);
      polish = 0.75;
      gloss = 34.0;
    } else if (part == 5.0) {
      skin = vec3(0.075, 0.080, 0.085) * (0.6 + 0.9 * grain);
    } else {
      // The board with the number: gold on black, in a thin gold border
      vec2 cell = vec2(mod(vGate.w, uCells.x), floor(vGate.w / uCells.x));
      float ink = vGate.w < 0.0 ? 0.0 : texture2D(uNames, vec2((cell.x + vUv.x) / uCells.x, 1.0 - (cell.y + 1.0 - vUv.y) / uCells.y)).r;
      vec2 e = min(vUv, 1.0 - vUv) * vec2(BOARD, 1.0);
      float border = smoothstep(0.035, 0.05, min(e.x, e.y)) * smoothstep(0.09, 0.075, min(e.x, e.y));
      skin = mix(vec3(0.012, 0.011, 0.014), vec3(0.95, 0.62, 0.22), max(ink, border * 0.7));
      polish = 0.03 + 0.3 * max(ink, border);
    }
    if (fine > 0.0) n = normalize(n + (vec3(noise(g * vec2(14.0, 2.0)), noise(g * vec2(14.0, 2.0) + 9.0), noise(g * vec2(14.0, 2.0) + 5.0)) - 0.5) * 0.10 * fine);
    vec3 ln = local(n, a), lv = local(v, a);
    // Just inside its own row
    vec3 gleam, warm = lamps(w + 2e-5, own.xy, ln, lv, 0.12, gloss, gleam);
    float gap = gapAt(ROW * pow(RATIO, vGate.z));
    // Crowded gates hide their sides from the sky
    float tight = smoothstep(1.6, 0.25, gap) * (vGate.z < 0.5 ? 0.0 : 1.0);
    float inside = smoothstep(POST * 1.05, POST * 0.8, abs(own.x)) * step(own.y, 2.9);
    float open = 1.0 - tight * mix(0.45, 0.85, inside);
    float up = 0.5 + 0.5 * n.y;
    vec3 sky = mix(vec3(0.035, 0.050, 0.085), vec3(0.26, 0.44, 0.88), up * up) * 0.48 * open * uDusk;
    vec3 band = normalize(vec3(uBand.x, 0.16, uBand.y));
    float low = max(0.0, dot(n, band)) * open * (own.x * local(band, a).y > 0.0 ? 1.0 : stripes(w, own.xy, local(band, a).xy));
    vec3 light = sky + vec3(0.95, 0.46, 0.34) * low * 0.95 * uDusk + warm * mix(2.0, 9.0, uHigh);
    light += sky * uHigh + sideLight(n);
    if (vGate.y > 9e3) light += WARM * 4.2 * exp(-abs(own.y / SIZE - 0.3) * 0.8) * (0.75 - 0.25 * n.y); // the rows of light at its feet
    vec3 c = skin * light;
    float rim = pow(1.0 - max(0.0, dot(n, v)), 4.0);
    vec3 r = reflect(-v, n);
    vec3 seen = heaven(vec3(r.x, abs(r.y), r.z)) * (r.y < 0.0 ? 0.25 : 1.0) * open;
    vec3 tint = part == 4.0 ? skin * 1.4 : vec3(vGate.y > 9e3 ? 0.35 : 1.0);
    c += tint * (polish + (1.0 - polish) * rim * 0.5) * seen * 0.9;
    c += tint * gleam * polish * 5.5;
    gl_FragColor = vec4(air(c, vPlace), 1.0);
  }
`;

const LEAFY = /* glsl */ `
  attribute vec4 aFoot; // where it grows, and its height
  attribute vec4 aSpot; // rows along the path, metres outward from it, chance, and whether it has a fine and a plain form
  attribute vec4 aWay; // forward along the path, in x and z, and the same of the way up from the ground
  uniform vec2 uNear;
  float shownAt(vec3 foot, float both) {
    float near = step(distance(foot, cameraPosition), uNear.x * uView);
    return both < 0.5 ? 1.0 - uNear.y : abs(near - uNear.y) < 0.5 ? 1.0 : 0.0;
  }
`;

export const TREE_VERTEX = /* glsl */ `
  ${COMMON}${LAMPS}${FRAME}${LEAFY}
  attribute float aPart;
  varying vec3 vPlace;
  varying vec3 vNormal;
  varying vec3 vWarm;
  varying vec4 vLeaf; // which part, uv, chance
  varying vec2 vHigh;
  varying vec3 vSlope;
  void main() {
    vSlope = vec3(aWay.z, sqrt(max(0.0, 1.0 - dot(aWay.zw, aWay.zw))), aWay.w);
    float turn = aSpot.z * 40.0, c = cos(turn), s = sin(turn);
    vec3 p = position, n = normal;
    p.xz = mat2(c, s, -s, c) * p.xz;
    n.xz = mat2(c, s, -s, c) * n.xz;
    float broad = 0.85 + 0.45 * fract(aSpot.z * 7.3);
    if (aPart > 0.5) p.xz *= broad;
    // A slow sway, more towards the top
    p.xz += vec2(sin(uTime * 0.7 + turn), cos(uTime * 0.6 + turn * 1.7)) * 0.006 * p.y * p.y;
    // None is quite upright
    p.xz += vec2(cos(turn * 2.3), sin(turn * 2.3)) * p.y * 0.075 * fract(aSpot.z * 17.0);
    vPlace = aFoot.xyz + p * aFoot.w;
    vNormal = n;
    vLeaf = vec4(aPart, uv, aSpot.z);
    vHigh = vec2(position.y, length(position.xz));
    float w = aSpot.x, size = exp(LOG * floor(w)), inRow = exp(LOG * fract(w));
    vec2 a = aWay.xy;
    vec3 off = vPlace - aFoot.xyz;
    vec2 q = vec2(aSpot.y * inRow + dot(off.xz, vec2(-a.y, a.x)) / size, (vPlace.y - pathHeight(w)) / size);
    vec3 no;
    vWarm = lamps(w, q, local(normalize(n), a), vec3(0.0, 0.0, 1.0), aPart > 0.5 ? 0.9 : 0.15, 2.0, no);
    gl_Position = shownAt(aFoot.xyz, aSpot.w) < 0.5 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * viewMatrix * vec4(vPlace, 1.0);
  }
`;

export const TREE_FRAGMENT = /* glsl */ `
  ${COMMON}
  varying vec3 vPlace;
  varying vec3 vNormal;
  varying vec3 vWarm;
  varying vec4 vLeaf;
  varying vec2 vHigh;
  varying vec3 vSlope;
  uniform vec2 uNear;
  void main() {
    vec3 n = normalize(vNormal), v = normalize(cameraPosition - vPlace);
    vec3 skin, c;
    float alpha = 1.0;
    float shade = 1.0;
    if (vLeaf.x < 0.5) {
      // Cedar bark: long red-brown strips
      vec2 g = vec2(vLeaf.y * 12.0 + vLeaf.w * 30.0, vHigh.x * 14.0);
      float strip = noise(g * vec2(3.0, 0.5) + 0.6 * noise(g * vec2(1.0, 1.5))), fibre = noise(g * vec2(11.0, 1.1));
      float crack = smoothstep(0.40, 0.18, strip);
      skin = mix(vec3(0.060, 0.034, 0.025), vec3(0.150, 0.088, 0.060), strip * 0.6 + fibre * 0.5) * (1.0 - 0.75 * crack);
      skin = mix(skin, vec3(0.030, 0.052, 0.020), smoothstep(0.5, 0.75, noise(g * vec2(0.6, 1.0) + 7.0)) * smoothstep(0.32, 0.02, vHigh.x) * 0.8);
      n = normalize(n + (vec3(strip, 0.5, fibre) - 0.5) * 0.7);
      shade = mix(1.0, 0.35, smoothstep(0.32, 0.5, vHigh.x));
    } else {
      if (uNear.y > 0.5) {
        // Sprays of needles on either side of a stem, cut out of the bough
        float t = vLeaf.z, s = abs(vLeaf.y);
        float shape = (1.0 - pow(t, 2.6)) * (0.25 + 0.95 * smoothstep(0.0, 0.25, t));
        float comb = abs(fract((t - s * 0.42) * 11.0 + 0.17 * sin(vLeaf.w * 70.0 + t * 9.0)) - 0.5) * 2.0;
        float tuft = noise(vec2(t * 15.0 + vLeaf.w * 50.0, vLeaf.y * 7.0));
        alpha = shape * (0.72 + 0.5 * tuft) - s - 0.40 * comb * smoothstep(0.12, 0.5, s);
        float soft = max(fwidth(alpha), 1e-4);
        alpha = clamp(alpha / soft + 0.5, 0.0, 1.0);
        if (alpha < 0.04) discard;
        shade = 0.35 + 0.65 * t;
        skin = mix(vec3(0.013, 0.030, 0.017), vec3(0.034, 0.062, 0.026), tuft) * (0.7 + 0.5 * (1.0 - comb));
      } else {
        // Boughs side by side, each with its own length, and sprays along their edges
        float turn = vLeaf.y * 9.0 + vLeaf.w * 31.0, t = vLeaf.z;
        float bough = abs(fract(turn) - 0.5) * 2.0, id = hash(vec2(floor(turn), vLeaf.w * 90.0));
        float spray = noise(vec2(vLeaf.y * 90.0 + id * 20.0, t * 12.0 + vLeaf.w * 60.0));
        float cut = t - (0.04 + 0.22 * id + 0.34 * bough * bough + 0.24 * (spray - 0.35));
        alpha = clamp(cut / max(fwidth(cut), 1e-4) + 0.5, 0.0, 1.0);
        if (alpha < 0.04) discard;
        skin = mix(vec3(0.011, 0.029, 0.020), vec3(0.042, 0.074, 0.034), spray * (1.0 - 0.6 * bough));
        // Bright at the tips, dark where the tier above hides it
        shade = mix(1.15, 0.26, smoothstep(0.1, 0.8, t)) * (0.55 + 0.65 * vHigh.x);
      }
      skin *= mix(vec3(0.62, 0.90, 1.10), vec3(1.22, 1.08, 0.78), pow(fract(vLeaf.w * 13.0), 1.6)) * (0.75 + 0.5 * fract(vLeaf.w * 29.0));
    }
    if (dot(n, v) < 0.0 && vLeaf.x > 0.5) n = -n * vec3(1.0, -1.0, 1.0);
    float up = 0.5 + 0.5 * n.y;
    vec3 light = mix(vec3(0.045, 0.070, 0.12), vec3(0.34, 0.55, 1.0), up * up) * 0.78 * uDusk;
    vec3 band = normalize(vec3(uBand.x, 0.22, uBand.y));
    light += vec3(1.0, 0.44, 0.30) * pow(max(0.0, dot(n, band) * 0.8 + 0.2), 1.5) * 2.3 * uDusk;
    light += sideLight(normalize(n * 0.75 + vSlope)) * 2.6;
    c = skin * (light * shade + vWarm * mix(4.6, 22.0, uHigh) * mix(1.0, shade, 0.6));
    gl_FragColor = vec4(air(c, vPlace), alpha);
  }
`;

export const FERN_VERTEX = /* glsl */ `
  ${COMMON}${LAMPS}${FRAME}${LEAFY}
  varying vec3 vPlace;
  varying vec3 vNormal;
  varying vec3 vWarm;
  varying vec3 vLeaf;
  void main() {
    float turn = aSpot.z * 60.0, c = cos(turn), s = sin(turn);
    vec3 p = position, n = normal;
    p.xz = mat2(c, s, -s, c) * p.xz;
    n.xz = mat2(c, s, -s, c) * n.xz;
    p.xz += vec2(sin(uTime * 1.1 + turn), cos(uTime * 0.9 + turn)) * 0.02 * p.y;
    vPlace = aFoot.xyz + p * aFoot.w;
    vNormal = n;
    vLeaf = vec3(uv, aSpot.z);
    float w = aSpot.x, size = exp(LOG * floor(w));
    vec2 a = aWay.xy;
    vec3 off = vPlace - aFoot.xyz;
    vec2 q = vec2(aSpot.y * exp(LOG * fract(w)) + dot(off.xz, vec2(-a.y, a.x)) / size, (vPlace.y - pathHeight(w)) / size);
    vec3 no;
    vWarm = lamps(w, q, local(normalize(n), a), vec3(0.0, 0.0, 1.0), 0.6, 2.0, no);
    bool near = distance(aFoot.xyz, cameraPosition) < uNear.x * uView;
    gl_Position = near ? projectionMatrix * viewMatrix * vec4(vPlace, 1.0) : vec4(2.0, 2.0, 2.0, 1.0);
  }
`;

export const FERN_FRAGMENT = /* glsl */ `
  ${COMMON}
  varying vec3 vPlace;
  varying vec3 vNormal;
  varying vec3 vWarm;
  varying vec3 vLeaf;
  void main() {
    float s = abs(vLeaf.x), t = vLeaf.y;
    float leaflet = abs(fract((t * 1.0 - s * 0.10) * 17.0) - 0.5) * 2.0;
    float shape = (1.0 - pow(t, 1.7)) * smoothstep(0.02, 0.22, t);
    float cut = max(0.05 - s, min(shape - s, 0.62 - leaflet - 0.25 * s));
    float alpha = clamp(cut / max(fwidth(cut), 1e-4) + 0.5, 0.0, 1.0);
    if (alpha < 0.04) discard;
    vec3 n = normalize(vNormal), v = normalize(cameraPosition - vPlace);
    vec3 skin = mix(vec3(0.018, 0.046, 0.014), vec3(0.060, 0.105, 0.028), vLeaf.z) * (0.5 + 0.6 * t);
    vec3 light = mix(vec3(0.05, 0.08, 0.13), vec3(0.32, 0.50, 0.90), 0.5 + 0.5 * n.y) * 0.55 * uDusk;
    vec3 c = skin * (light + vWarm * 4.4);
    c += pow(1.0 - abs(dot(n, v)), 3.0) * vec3(0.010, 0.017, 0.028) * uDusk;
    gl_FragColor = vec4(air(c, vPlace), alpha);
  }
`;

/** Each lantern as a point of light: its glow when it is near, and the whole of it when it is far */
export const SPARK_VERTEX = /* glsl */ `
  ${COMMON}${LAMPS}
  attribute vec4 aLamp; // its radius, its row, its number in the row, and 1 for a great gate
  uniform float uRows;
  uniform float uPulse; // where the traveller is, in rows
  varying vec3 vColour;
  varying vec2 vCore;
  void main() {
    vec4 at = viewMatrix * vec4(position + vec3(0.0, aLamp.w > 0.5 ? 0.0 : ${(0.45 * LAMP).toFixed(3)} * uHigh * exp(LOG * aLamp.y), 0.0), 1.0);
    float d = length(at.xyz), r = aLamp.x / (d * uPixel);
    // A lantern smaller than a pixel is drawn as a pixel, only dimmer
    float drawn = max(r, 0.8);
    float halo = 7.0;
    float strong = pow(r / drawn, 0.62);
    vec3 hue = lampColour(aLamp.y, aLamp.z);
    float w = aLamp.y + log(1.0 - (1.0 - RATIO) * (1.0 - pow(RATIO, aLamp.z))) / LOG;
    float met = exp(-pow((w - uPulse) * 60.0, 2.0)) * step(uFirst, aLamp.y);
    float n = pairNumber(aLamp.y - uFirst, aLamp.z);
    float struck = uPaired > n ? exp(-(uPaired - n) / (1.0 + 0.10 * uPaired)) : 0.0;
    float fog = exp(-max(0.0, d / uView - 6.0) * uHaze * 0.8);
    vColour = (hue + vec3(0.5) * met + vec3(0.6, 0.8, 0.7) * struck) * strong * flicker(aLamp.y, aLamp.z) * fog * (1.0 + 1.4 * met + 1.6 * struck);
    // Near ones have their own paper, so only the glow round it is added
    float close = smoothstep(2.5, 7.0, r);
    vCore = vec2(halo, 1.0 - close);
    vColour *= mix(5.0, 0.26, close);
    gl_PointSize = min(2.0 * drawn * halo + 1.0, 420.0);
    gl_Position = aLamp.y < uFirst - 0.5 || (aLamp.w < 0.5 && aLamp.z < 0.5 && aLamp.y > uFirst + 0.5) || (aLamp.w > 0.5 && aLamp.y < uFirst + 0.5)
      ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * at;
  }
`;

export const SPARK_FRAGMENT = /* glsl */ `
  varying vec3 vColour;
  varying vec2 vCore;
  void main() {
    float r = length(gl_PointCoord - 0.5) * 2.0 * vCore.x; // in radii of the lantern
    if (r > vCore.x) discard;
    float core = smoothstep(1.35, 0.55, r) * vCore.y;
    float glow = mix(0.075, 0.11, vCore.y) * pow(max(0.0, 1.0 - r / vCore.x), 2.6);
    gl_FragColor = vec4(vColour * (core * 1.5 + glow * 1.5) + vec3(0.35, 0.28, 0.18) * core * dot(vColour, vec3(0.4)), 1.0);
  }
`;

export const SKY_VERTEX = /* glsl */ `
  uniform mat4 uUnproject;
  varying vec3 vWay;
  void main() {
    vec4 p = uUnproject * vec4(position.xy, 1.0, 1.0);
    vWay = p.xyz / p.w - cameraPosition;
    gl_Position = vec4(position.xy, 1.0, 1.0);
  }
`;

export const SKY_FRAGMENT = /* glsl */ `
  ${COMMON}
  varying vec3 vWay;
  /** A crest line of peaks and shoulders. Whole numbers of waves, so the line meets itself behind us. */
  float ridge(float a, float seed) {
    float h = 0.0, large = 0.5;
    vec4 many = vec4(5.0, 11.0, 23.0, 47.0);
    for (int i = 0; i < 6; i++) {
      float m = i < 4 ? many[i] : i == 4 ? 101.0 : 211.0;
      h += large * (1.0 - 2.0 * abs(sin(0.5 * (a * m + seed * (1.7 + float(i))) + 0.35 * sin(a * (m - 2.0) + seed))));
      large *= 0.56;
    }
    return h;
  }
  void main() {
    vec3 d = normalize(vWay);
    vec3 c = heaven(d);
    vec2 still = mat2(uTurned.x, uTurned.y, -uTurned.y, uTurned.x) * d.xz;
    float a = atan(still.y, still.x);
    // Stars, few and small, where the sky is dark
    vec2 g = vec2(a * 60.0, d.y * 75.0), cell = floor(g);
    float star = hash(cell);
    vec2 at = fract(g) - 0.5 - 0.6 * (vec2(hash(cell + 3.0), hash(cell + 7.0)) - 0.5);
    c += vec3(0.75, 0.85, 1.0) * step(0.93, star) * smoothstep(0.075, 0.0, length(at)) * smoothstep(0.10, 0.45, d.y) * (star - 0.92) * 9.0 * (0.75 + 0.25 * sin(uTime * 1.3 + star * 900.0));
    // Thin cloud low over the last light
    vec2 round_ = normalize(still);
    float streak = fbm(round_ * 5.0 + vec2(d.y * 46.0, d.y * 9.0) + 3.0);
    c = mix(c, c * vec3(0.45, 0.42, 0.55), smoothstep(0.50, 0.72, streak) * exp(-pow((d.y - 0.085) * 16.0, 2.0)) * 0.75);
    // Far mountains, one behind another, with mist between them
    vec3 mist = mistColour(d);
    float glow = pow(0.5 + 0.5 * dot(normalize(d.xz), uBand), 5.0);
    for (int i = 0; i < 5; i++) {
      float f = float(i);
      float tall = 0.036 + 0.010 * f;
      float top = mix(0.000, -0.235, pow(f / 4.0, 1.2)) + tall * ridge(a, f * 2.7 + 1.3);
      float under = top - d.y;
      float edge = smoothstep(-0.0009, 0.0009, under);
      if (edge <= 0.0) continue;
      // Their sides turn towards the light or away from it
      float face = ridge(a + 0.006 + 0.10 * under, f * 2.7 + 1.3) - ridge(a - 0.006 + 0.10 * under, f * 2.7 + 1.3);
      vec3 rock = mix(vec3(0.030, 0.060, 0.125), vec3(0.008, 0.021, 0.050), f / 4.0) * (1.0 + 0.75 * clamp(face * 1.5, -1.0, 1.0) * exp(-under * 70.0)) * uDusk;
      rock = mix(rock, vec3(0.115, 0.062, 0.110) * uDusk, glow * (0.75 - 0.15 * f));
      float sunk = smoothstep(0.0, 0.085 + 0.02 * f, under);
      float bank = fbm(round_ * (6.0 - f) + vec2(d.y * 24.0, d.y * 7.0) + f * 5.0 + uTime * 0.004 * (1.0 + f));
      c = mix(c, mix(rock, mist * (1.25 + 0.6 * bank), sunk * (0.45 + 0.6 * bank)), edge);
    }
    // A sea of mist in the valleys
    c = mix(c, mist * 1.5, smoothstep(-0.13, -0.34, d.y + 0.05 * fbm(round_ * 7.0 + uTime * 0.006)));
    gl_FragColor = vec4(c, 1.0);
  }
`;
