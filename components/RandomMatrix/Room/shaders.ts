/** The evening: what the sky and the sun send along a ray. Shared by the sky, the water and the birds. */
const EVENING = /* glsl */ `
  uniform vec4 uSun;      // where its middle is, and its radius
  uniform float uTime;
  float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.0), f.x), f.y);
  }
  float cloud(vec2 p) { return 0.5 * noise(p) + 0.27 * noise(p * 2.03 + 7.1) + 0.15 * noise(p * 4.1 + 3.7) + 0.08 * noise(p * 8.3 + 1.9); }
  /** Colour of the open sky, by height and by distance from the sun */
  vec3 air(vec3 d) {
    float up = max(d.y, 0.0), side = abs(d.x);
    float e = up + 0.055 * smoothstep(0.1, 0.6, side);
    vec3 c = mix(vec3(0.98, 0.345, 0.105), vec3(0.78, 0.225, 0.120), smoothstep(0.0, 0.055, e));
    c = mix(c, vec3(0.44, 0.125, 0.155), smoothstep(0.035, 0.125, e));
    c = mix(c, vec3(0.155, 0.070, 0.165), smoothstep(0.10, 0.205, e));
    c = mix(c, vec3(0.028, 0.034, 0.105), smoothstep(0.17, 0.31, e));
    c = mix(c, vec3(0.010, 0.015, 0.050), smoothstep(0.28, 0.6, e));
    return c;
  }
  vec3 streaks(vec3 d, vec3 c) {
    // Long thin clouds, lit from below
    vec2 p = vec2(d.x * 2.6 + d.y * 1.4 + uTime * 0.0012, d.y * 15.0 - d.x * 1.1);
    float n = cloud(p + 1.6 * cloud(p * 0.6)), low = cloud(p + vec2(0.0, 0.35) + 1.6 * cloud(p * 0.6));
    float band = smoothstep(0.015, 0.06, d.y) * (1.0 - smoothstep(0.24, 0.40, d.y));
    float a = smoothstep(0.50, 0.80, n) * band;
    vec3 lit = mix(vec3(1.15, 0.36, 0.16), vec3(0.62, 0.17, 0.24), smoothstep(0.05, 0.24, d.y));
    return mix(c, lit * (0.75 + 1.6 * clamp(n - low + 0.1, 0.0, 0.5)), a * 0.62);
  }
  vec3 evening(vec3 from, vec3 d, float crowd, float soft) {
    vec3 c = streaks(d, air(d));
    // The sun is as far off as the birds that gather in front of it
    float t = (uSun.z - from.z) / min(d.z, -1e-3);
    vec2 q = (from + d * t).xy - uSun.xy;
    float r = length(q) / uSun.w;
    c += vec3(0.60, 0.17, 0.035) * exp(-max(r - 1.0, 0.0) * 3.4) * 0.55;
    vec3 disc = mix(vec3(1.35, 0.245, 0.075), vec3(1.62, 0.72, 0.200), smoothstep(0.0, 1.0, q.y / uSun.w));
    float w = max(fwidth(r), soft);
    return mix(c, disc * crowd, 1.0 - smoothstep(1.0 - w, 1.0 + w, r));
  }
  /** Hills and trees along the edge of the land: their height, as the slope of a ray */
  float ridge(float x) {
    float land = 0.0040 + 0.0022 * sin(x * 9.0) + 0.0012 * sin(x * 23.0 + 1.0), tree = 0.0;
    for (int k = -1; k <= 1; k++) {
      float i = floor(x * 62.0) + float(k), here = hash(vec2(i, 3.0));
      if (hash(vec2(floor(i / 5.0), 9.0)) + 0.45 * here < 0.62) continue;
      float off = (x * 62.0 - i - 0.5 - 0.5 * (here - 0.5)) / (0.30 + 0.45 * hash(vec2(i, 5.0)));
      tree = max(tree, (0.0022 + 0.0062 * pow(hash(vec2(i, 7.0)), 1.6)) * sqrt(max(0.0, 1.0 - off * off)));
    }
    return land + tree * (0.72 + 0.56 * noise(vec2(x * 420.0, 1.0)));
  }
`;

export const SKY_VERTEX = /* glsl */ `
  varying vec3 vRay;
  void main() {
    vRay = position;
    vec4 p = projectionMatrix * viewMatrix * vec4(cameraPosition + position, 1.0);
    gl_Position = p.xyww;
  }
`;
export const SKY_FRAGMENT = /* glsl */ `
  ${EVENING}
  varying vec3 vRay;
  void main() {
    vec3 d = normalize(vRay);
    vec3 c = evening(cameraPosition, d, 1.0, 1e-4);
    float flat_ = d.x / max(-d.z, 0.05), slope = d.y / max(-d.z, 0.05);
    float w = fwidth(slope) + 1e-5;
    float far = ridge(flat_ * 0.7 + 4.0) * 1.5;
    c = mix(c, vec3(0.34, 0.095, 0.095), (1.0 - smoothstep(far - w, far + w, slope)) * 0.75);
    float near = ridge(flat_);
    c = mix(c, vec3(0.060, 0.028, 0.048), 1.0 - smoothstep(near - w, near + w, slope));
    gl_FragColor = vec4(c, 1.0);
  }
`;

/** Wet fields: still water between low banks, with young rice in some of them */
export const FIELD_VERTEX = /* glsl */ `
  varying vec3 vAt;
  void main() { vAt = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vAt, 1.0); }
`;
export const FIELD_FRAGMENT = /* glsl */ `
  ${EVENING}
  uniform float uCrowd;
  varying vec3 vAt;
  void main() {
    vec3 d = normalize(vAt - cameraPosition);
    float far = length(vAt.xz - cameraPosition.xz);
    vec2 p = vAt.xz;
    // Ripples, which the eye sees flattened far away
    vec2 ripple = vec2(noise(p * vec2(1.3, 3.1) + uTime * vec2(0.25, 0.4)) - 0.5, noise(p * vec2(0.9, 4.7) - uTime * vec2(0.2, 0.5)) - 0.5);
    ripple += 0.5 * vec2(noise(p * vec2(4.0, 9.0) + uTime * 0.7) - 0.5, noise(p * vec2(3.0, 13.0) - uTime * 0.8) - 0.5);
    // Small ripples melt together with distance, and long ones are left
    ripple *= 1.0 - 0.9 * smoothstep(14.0, 50.0, far);
    ripple += smoothstep(14.0, 50.0, far) * 1.1 * vec2(noise(vec2(p.x * 0.5, p.y * 0.35) + uTime * 0.2) - 0.5, noise(vec2(p.x * 0.35, p.y * 0.45) - uTime * 0.2) - 0.5);
    float calmness = 0.030 + 0.050 * cloud(p * 0.05);
    vec3 up = normalize(vec3(ripple.x * calmness * 2.4, 1.0, ripple.y * calmness));
    vec3 back = reflect(d, up);
    back.y = abs(back.y);
    vec3 c = evening(vAt, normalize(back), mix(0.95, 0.74, uCrowd), 0.13);
    float slope = back.y / max(-back.z, 0.05);
    c = mix(c, vec3(0.060, 0.028, 0.048), 1.0 - smoothstep(0.010, 0.016, slope + 0.01 * ripple.y));
    float mirror = 0.10 + 0.90 * pow(1.0 - clamp(-d.y, 0.0, 1.0), 5.0);
    c = c * mirror * 0.86 + vec3(0.010, 0.012, 0.026);

    // The fields lie at an angle, each with its own width
    vec2 g = mat2(0.970, 0.242, -0.242, 0.970) * p;
    g += 1.1 * (vec2(cloud(p * 0.045), cloud(p * 0.045 + 9.0)) - 0.5) * 7.0;
    float row = floor(g.y / 15.0);
    vec2 cell = vec2((g.x + 9.0 * hash(vec2(row, 2.0))) / 24.0, g.y / 15.0);
    vec2 edge = min(fract(cell), 1.0 - fract(cell)) * vec2(24.0, 15.0);
    float bank = min(edge.x, edge.y), w = max(length(fwidth(p)) * 0.55, 0.02);
    float blades = cloud(p * vec2(21.0, 8.0)), fine = cloud(p * vec2(57.0, 19.0));
    float tuft = 0.28 * blades + 0.16 * fine;
    float land = 1.0 - smoothstep(0.34 + tuft - w, 0.42 + tuft + w, bank);
    vec3 grass = mix(vec3(0.026, 0.024, 0.020), vec3(0.080, 0.056, 0.025), smoothstep(0.25, 0.75, fine));
    grass += vec3(0.28, 0.090, 0.028) * smoothstep(0.50, 0.85, blades * 0.5 + fine * 0.5);
    // Young rice, in some of the fields
    float planted = step(0.52, hash(floor(cell) + 0.5));
    float shoots = smoothstep(0.50, 0.72, cloud(p * vec2(9.0, 3.2) + 20.0));
    c = mix(c, vec3(0.030, 0.038, 0.022), planted * mix(shoots, 0.22, smoothstep(12.0, 40.0, far)) * 0.55);
    c = mix(c, grass, land * 0.94);
    // Evening haze
    c = mix(c, vec3(0.46, 0.130, 0.090), (1.0 - exp(-far * 0.0021)) * 0.85);
    gl_FragColor = vec4(c, 1.0);
  }
`;

const PLUMAGE = /* glsl */ `
  uniform vec3 uHaze;       // a colour
  uniform float uFade;      // how much of it lies over the birds
  varying vec3 vKind;
  varying vec3 vNormal;
  varying vec3 vAt;
  varying vec3 vOwn;
  uniform float uDim;       // the far birds stand against the light
  /** Blue-black above, cream below, rust at the throat and forehead. The last number is how much it shines. */
  vec4 plumage(vec3 k) {
    vec4 blue = vec4(0.011, 0.018, 0.050, 1.0), cream = vec4(0.70, 0.52, 0.37, 0.0), rust = vec4(0.40, 0.072, 0.016, 0.05);
    float part = floor(k.x + 0.5);
    if (part < 0.5) {
      float ragged = 0.0035 * sin(vOwn.z * 210.0 + 40.0 * vOwn.x) + 0.003 * sin(vOwn.z * 530.0 + vOwn.y * 90.0);
      #ifdef FLIES
        float up = vOwn.x - 0.145 + ragged, rear = k.z;
        vec4 under = mix(cream, blue, smoothstep(-0.02, 0.0, up) * (1.0 - smoothstep(0.02, 0.035, up)));
        under = mix(under, rust, smoothstep(0.02, 0.035, up));
        return mix(under, mix(blue, rust, smoothstep(0.155, 0.17, up)), smoothstep(-0.15, 0.10, rear));
      #else
        float up = vOwn.y + 0.35 * (vOwn.x - 0.1) + ragged, rear = k.z;
        up -= 0.9 * vOwn.z * vOwn.z * 3.0;
        vec4 under = mix(cream, blue, smoothstep(0.214, 0.232, up) * (1.0 - smoothstep(0.248, 0.262, up)));
        under = mix(under, rust, smoothstep(0.248, 0.262, up));
        under.rgb *= 1.0 - 0.16 * smoothstep(0.16, 0.05, vOwn.y);
        under.rgb *= 0.96 + 0.04 * sin(vOwn.z * 330.0 + 12.0 * sin(vOwn.y * 60.0)) * (1.0 - clamp(fwidth(vOwn.z) * 120.0, 0.0, 1.0));
        // A dark mask from the eyes back, and a dark crown over a rust forehead
        under = mix(under, blue, max(smoothstep(0.336, 0.346, vOwn.y) * smoothstep(0.030, 0.042, abs(vOwn.z)), smoothstep(0.360, 0.372, vOwn.y)));
        
        // Small overlapping feathers on the back
        float row = floor(vOwn.y * 62.0), shift = 0.5 * mod(row, 2.0);
        vec2 f = vec2(fract(vOwn.z * 52.0 + shift) - 0.5, fract(vOwn.y * 62.0));
        float edge = smoothstep(0.30, 0.52, length(f * vec2(1.0, 0.8))) * (1.0 - clamp(fwidth(vOwn.y) * 75.0, 0.0, 1.0));
        blue = vec4(blue.rgb + vec3(0.004, 0.010, 0.030) * edge, 0.55 + 0.45 * (1.0 - edge));
        return mix(under, blue, smoothstep(-0.18, 0.02, rear + 4.0 * ragged - 0.30 * smoothstep(0.30, 0.24, vOwn.y)));
      #endif
    }
    if (part < 1.5) return vec4(0.012, 0.011, 0.014, 0.5);
    if (part < 2.5 || part > 5.5) {
      // Small feathers near the shoulder, long ones behind them
      float feather = abs(fract(k.z * 7.0 + k.y * 1.3) - 0.5) * 2.0;
      float w = clamp(fwidth(k.z) * 9.0, 0.0, 1.0);
      float line = smoothstep(0.80, 0.97, feather) * (1.0 - w) * smoothstep(0.24, 0.42, k.y);
      float scale = smoothstep(0.75, 1.0, fract(k.y * 16.0 + 0.5 * sin(k.z * 24.0))) * (1.0 - smoothstep(0.25, 0.42, k.y)) * (1.0 - w);
      vec4 flight = vec4(0.017, 0.015, 0.019, 0.22);
      vec4 c = mix(blue, flight, smoothstep(0.28, 0.5, k.y));
      c.rgb += vec3(0.085, 0.072, 0.075) * line + vec3(0.02, 0.035, 0.085) * scale;
      return c;
    }
    if (part < 3.5) {
      // White windows in the tail
      float spot = smoothstep(0.10, 0.04, abs(k.y - 0.60 - 0.12 * k.z)) * smoothstep(0.1, 0.25, k.z) * (1.0 - smoothstep(0.82, 0.90, k.z));
      return mix(vec4(0.014, 0.017, 0.036, 0.5), vec4(0.55, 0.45, 0.38, 0.0), spot * 0.8);
    }
    if (part < 4.5) return vec4(0.030, 0.018, 0.018, 0.1);
    return vec4(0.003, 0.003, 0.004, 2.0);
  }
  void main() {
    vec3 n = normalize(vNormal), eye = normalize(cameraPosition - vAt);
    if (dot(n, eye) < 0.0) n = -n;
    vec4 own = plumage(vKind);
    // The open sky behind us is still bright, the land below is dim, and the sun stands behind the birds
    vec3 light = mix(vec3(0.34, 0.135, 0.095), vec3(0.46, 0.44, 0.74), n.y * 0.5 + 0.5) * 0.95;
    light += vec3(1.05, 0.72, 0.58) * (0.20 + 0.80 * max(0.0, dot(n, normalize(vec3(-0.55, 0.42, 0.72))))) * 0.88;
    vec3 c = own.rgb * light;
    vec3 glance = reflect(-eye, n);
    // Blue feathers shine like silk
    float silk = pow(max(0.0, dot(glance, normalize(vec3(-0.45, 0.72, 0.53)))), 11.0);
    c += own.a * (vec3(0.030, 0.064, 0.180) * silk * 0.62 + vec3(0.020, 0.020, 0.046) * max(0.0, glance.y));
    if (own.a > 1.5) c += vec3(1.3, 1.15, 1.1) * pow(max(0.0, dot(glance, normalize(vec3(-0.40, 0.55, 0.72)))), 60.0);
    float rim = pow(1.0 - max(0.0, dot(n, eye)), 3.0);
    c += vec3(1.10, 0.36, 0.11) * rim * (0.35 + 0.65 * max(0.0, n.y + 0.25)) * 0.62;
    gl_FragColor = vec4(mix(c * uDim, uHaze, uFade), 1.0);
  }
`;

/** Where a bird of the great crowd is, and how long until it lands (below 0 once it has) */
const PATH = /* glsl */ `
  attribute vec3 iFrom;
  attribute vec3 iTo;
  attribute vec4 iWhen;     // when it leaves, how long it flies, its ribbon, and a number of its own
  uniform float uNow;
  uniform vec4 uSun;
  uniform float uNear;      // where the near wires are, as a distance before the crowd
  uniform vec2 uSize;       // of a bird in the crowd, and of one near the camera
  vec3 ribbon(float t) {
    float turn = iWhen.z * 2.399, side = mod(iWhen.z, 2.0) < 0.5 ? -1.0 : 1.0;
    float wide = smoothstep(0.0, 4.5, t) * uSun.w;
    vec3 p = vec3(uSun.x, uSun.y + uSun.w * 0.55, uSun.z);
    p += wide * vec3(1.25 * sin(0.62 * t + turn), -0.08 + 0.32 * sin(1.07 * t + 2.0 * turn), 0.75 + 0.75 * cos(0.62 * t + turn));
    float gone = max(0.0, t - 5.0);
    p += uSun.w * gone * vec3(side * (0.34 + 0.05 * sin(turn)), 0.025 + 0.025 * cos(turn), 0.10 * sin(turn * 3.0));
    vec3 own = fract(iWhen.w * vec3(91.7, 47.3, 23.9)) + fract(iWhen.w * vec3(17.1, 131.3, 71.7)) - 1.0;
    return p + own * uSun.w * vec3(0.10, 0.075, 0.16) * (1.0 + 0.5 * sin(0.9 * t + turn));
  }
  vec3 placeAt(float now) {
    float left = iWhen.x + iWhen.y - now, since = now - iWhen.x;
    vec3 p = mix(ribbon(left), iTo, 1.0 - smoothstep(0.0, 2.4, left));
    return mix(iFrom, p, smoothstep(0.0, 2.2, since));
  }
`;

/** What turns a shape into a bird in its place. NEAR birds are told everything; the others work it out from the time. */
export const PERCHED_VERTEX = /* glsl */ `
  attribute vec3 aKind;
  attribute float aHead;
  #ifdef NEAR
    attribute vec4 iPlace;  // where its feet are, and how large it is
    attribute vec4 iPose;   // which way it faces, how its head is turned and bent, and how far it leans along the wire
    attribute vec4 iLife;   // wing stretched, tail, feathers puffed, and a number of its own
  #else
    ${PATH}
  #endif
  varying vec3 vKind;
  varying vec3 vNormal;
  varying vec3 vAt;
  varying vec3 vOwn;
  vec3 spun(vec3 p, float a) { float c = cos(a), s = sin(a); return vec3(c * p.x - s * p.z, p.y, s * p.x + c * p.z); }
  vec3 bent(vec3 p, float a) { float c = cos(a), s = sin(a); return vec3(c * p.x - s * p.y, s * p.x + c * p.y, p.z); }
  vec3 rolled(vec3 p, float a) { float c = cos(a), s = sin(a); return vec3(p.x, c * p.y - s * p.z, s * p.y + c * p.z); }
  void main() {
    vec3 at = position, n = normal;
    #ifndef NEAR
      float seed = iWhen.w;
      vec4 iPlace = vec4(iTo, uSize.x);
      float look = floor(uNow * 0.31 + seed * 37.0);
      vec4 iPose = vec4((fract(seed * 7.7) < 0.55 ? 1.5708 : -1.5708) + 1.5 * (fract(seed * 19.3) - 0.5), 1.6 * (fract(sin(look * 12.9 + seed * 78.0) * 437.5) - 0.5), 0.0, 0.0);
      vec4 iLife = vec4(0.0, 0.0, 0.0, seed);
      if (uNow < iWhen.x + iWhen.y && uNow > iWhen.x) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
      if (uNow <= iWhen.x) iPlace.xyz = iFrom;
    #endif
    float part = floor(aKind.x + 0.5);
    if (aHead > 0.0) {
      vec3 neck = vec3(0.110, 0.285, 0.0);
      float a = iPose.y * aHead, b = iPose.z * aHead;
      at = neck + spun(bent(at - neck, b), a);
      n = spun(bent(n, b), a);
    }
    if (part == 0.0) at.xz += n.xz * iLife.z * 0.020 * (1.0 - aHead);
    #ifdef NEAR
      // A wing that opens: past 1, both do. The folded one shrinks away as the long one comes out.
      if (part == 2.0 || part == 6.0) {
        float side = normal.y + position.z * 1e3 > 0.0 ? 1.0 : -1.0;
        float open = abs(iLife.x) > 1.0 ? abs(iLife.x) - 1.0 : max(0.0, iLife.x * side);
        vec3 shoulder = vec3(0.055, 0.250, 0.062 * side);
        if (part == 2.0) at = mix(at, shoulder + (at - shoulder) * vec3(0.35, 0.35, 0.2), smoothstep(0.1, 0.8, open));
        else {
          float s = abs(position.z) - 0.045;
          float both = step(1.0005, abs(iLife.x)), back = mix(0.62, 0.15, both) + 0.9 * (1.0 - open);
          vec3 flat_ = vec3((position.x - 0.10) * smoothstep(0.0, 0.7, open) - s * back, 0.0, side * s * open * 0.78);
          at = shoulder + bent(rolled(flat_, side * mix(0.62, -0.45, both)), 0.62);
          n = bent(rolled(vec3(0.0, 1.0, 0.0), side * mix(0.62, -0.45, both)), 0.62);
          if (open < 0.02) at = shoulder;
        }
      }
    #endif
    if (part == 3.0) {
      vec3 root = vec3(-0.148, 0.004, 0.0);
      at = root + bent(at - root, iLife.y);
      at.z *= 1.0 + 0.9 * abs(iLife.y);
      n = bent(n, iLife.y);
    }
    at = spun(at, iPose.x);
    n = spun(n, iPose.x);
    // Leaning is a tilt about the feet, along the wire
    float c = cos(iPose.w), s = sin(iPose.w);
    at.xy = vec2(c * at.x + s * at.y, -s * at.x + c * at.y);
    n.xy = vec2(c * n.x + s * n.y, -s * n.x + c * n.y);
    vAt = iPlace.xyz + at * iPlace.w;
    vNormal = n;
    vKind = aKind;
    vOwn = position;
    gl_Position = projectionMatrix * viewMatrix * vec4(vAt, 1.0);
  }
`;

export const FLYING_VERTEX = /* glsl */ `
  attribute vec3 aKind;
  #ifdef NEAR
    attribute vec4 iPlace;  // where it is, and how large
    attribute vec4 iWay;    // where it is going, and its bank
    attribute vec2 iBeat;   // where its wings are, and how hard they beat
  #else
    ${PATH}
  #endif
  varying vec3 vKind;
  varying vec3 vNormal;
  varying vec3 vAt;
  varying vec3 vOwn;
  void main() {
    #ifndef NEAR
      float left = iWhen.x + iWhen.y - uNow, since = uNow - iWhen.x;
      if (left <= 0.0 || since < 0.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
      vec3 here = placeAt(uNow), before = placeAt(uNow - 0.10), after = placeAt(uNow + 0.10);
      vec3 way = after - before, turning = after + before - 2.0 * here;
      float speed = length(way) + 1e-4;
      vec3 ahead0 = way / speed;
      vec3 flat_ = normalize(vec3(-ahead0.z, 0.0, ahead0.x) + 1e-5);
      vec4 iWay = vec4(ahead0, clamp(dot(turning, flat_) / speed * 9.0, -1.1, 1.1));
      float ends = 1.0 - smoothstep(0.3, 1.5, min(left, since));
      float beat = sin(uNow * 1.1 + iWhen.w * 60.0);
      vec2 iBeat = vec2(uNow * (34.0 + 9.0 * iWhen.w) + iWhen.w * 200.0, mix(smoothstep(-0.1, 0.5, beat), 1.0, ends));
      float near = clamp((here.z - uSun.z) / uNear, 0.0, 1.0);
      vec4 iPlace = vec4(here, mix(uSize.x * 1.12, uSize.y, near));
    #endif
    vec3 at = position, n = normal;
    float part = floor(aKind.x + 0.5);
    float swing = iBeat.y * sin(iBeat.x), late = iBeat.y * sin(iBeat.x - 0.9);
    if (part == 2.0) {
      float side = sign(position.z), s = abs(position.z) - 0.045;
      // The arm beats, and the long hand follows
      float arm = 0.12 + 0.72 * swing, hand = -0.02 + 1.05 * late;
      float a = min(s, 0.26), b = max(0.0, s - 0.26);
      at.z = side * (0.045 + a * cos(arm) + b * cos(hand));
      at.y += a * sin(arm) + b * sin(hand);
      at.x -= b * 0.35 * iBeat.y * max(0.0, late);
      float bend = mix(arm, hand, smoothstep(0.2, 0.34, s));
      n = vec3(0.1, cos(bend), -side * sin(bend));
    } else at.y -= 0.04 * swing;
    if (part == 3.0) at.y += 0.06 * aKind.y * aKind.y * late;
    vec3 ahead = normalize(iWay.xyz);
    vec3 side2 = normalize(cross(ahead, vec3(0.0, 1.0, 0.0)) + vec3(0.0, 0.0, 1e-4)), up = cross(side2, ahead);
    float c = cos(iWay.w), s2 = sin(iWay.w);
    vec3 right = side2 * c - up * s2, above = up * c + side2 * s2;
    mat3 turn = mat3(ahead, above, right);
    vAt = iPlace.xyz + turn * at * iPlace.w;
    vNormal = turn * n;
    vKind = aKind;
    vOwn = position;
    gl_Position = projectionMatrix * viewMatrix * vec4(vAt, 1.0);
  }
`;
export const BIRD_FRAGMENT = PLUMAGE;

/** Wires: each piece has a true thickness, but is never drawn thinner than about a pixel. It pales instead. */
export const WIRE_VERTEX = /* glsl */ `
  attribute vec3 iFrom;
  attribute vec3 iTo;
  attribute vec2 iThick;    // thickness, and how dark it is drawn
  uniform vec2 uScreen;     // in pixels
  varying vec3 vRun;        // across it, in pixels, its half-width, and how dark
  varying float vShine;
  void main() {
    vec4 a = projectionMatrix * viewMatrix * vec4(iFrom, 1.0), b = projectionMatrix * viewMatrix * vec4(iTo, 1.0);
    vec2 pa = a.xy / a.w * uScreen * 0.5, pb = b.xy / b.w * uScreen * 0.5;
    vec2 along = normalize(pb - pa + 1e-4);
    vec4 at = mix(a, b, position.x * 0.5 + 0.5);
    float thick = iThick.x * projectionMatrix[1][1] * uScreen.y * 0.5 / at.w, drawn = max(thick, 1.15);
    float reach = drawn * 0.5 + 1.0;
    vec2 p = mix(pa, pb, position.x * 0.5 + 0.5) + vec2(-along.y, along.x) * position.y * reach;
    vRun = vec3(position.y * reach, drawn * 0.5, iThick.y * min(1.0, thick / drawn + 0.35));
    vShine = smoothstep(2.0, 5.0, thick);
    gl_Position = vec4(p / (uScreen * 0.5) * at.w, at.z, at.w);
  }
`;
export const WIRE_FRAGMENT = /* glsl */ `
  varying vec3 vRun;
  varying float vShine;
  void main() {
    float y = clamp(vRun.x / vRun.y, -1.0, 1.0);
    float a = vRun.z * (1.0 - smoothstep(vRun.y - 0.5, vRun.y + 0.5, abs(vRun.x)));
    // Copper gone dark, with the evening along its upper edge
    vec3 c = mix(vec3(0.016, 0.011, 0.020), vec3(0.95, 0.34, 0.12), vShine * smoothstep(0.25, 0.9, y) * 0.75);
    gl_FragColor = vec4(c, a);
  }
`;

/** Poles and insulators */
export const POST_VERTEX = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vAt;
  varying vec3 vOwn;
  void main() {
    vOwn = position;
    vec4 at = modelMatrix * vec4(position, 1.0);
    vec3 n = normal;
    #ifdef USE_INSTANCING
      at = modelMatrix * instanceMatrix * vec4(position, 1.0);
      n = mat3(instanceMatrix) * (normal / vec3(dot(instanceMatrix[0], instanceMatrix[0]), dot(instanceMatrix[1], instanceMatrix[1]), dot(instanceMatrix[2], instanceMatrix[2])));
    #endif
    vAt = at.xyz;
    vNormal = normalize(n);
    gl_Position = projectionMatrix * viewMatrix * at;
  }
`;
export const POST_FRAGMENT = /* glsl */ `
  ${EVENING}
  uniform vec3 uHaze;
  uniform float uFade;
  varying vec3 vNormal;
  varying vec3 vAt;
  varying vec3 vOwn;
  void main() {
    vec3 n = normalize(vNormal), eye = normalize(cameraPosition - vAt);
    float rim = pow(1.0 - max(0.0, dot(n, eye)), 3.0);
    #ifdef GLASS
      // Old bottle-green glass with the sky in it
      vec3 through = refract(-eye, n, 0.72);
      vec3 c = air(normalize(vec3(through.x, abs(through.y) * 0.5, -abs(through.z)))) * vec3(0.30, 0.72, 0.58);
      c += vec3(0.9, 0.85, 0.8) * pow(max(0.0, dot(reflect(-eye, n), normalize(vec3(-0.45, 0.6, 0.66)))), 40.0) + vec3(0.85, 0.42, 0.20) * rim * 0.8;
    #else
      float round_ = atan(vOwn.z, vOwn.x);
      float grain = noise(vec2(round_ * 9.0, vAt.y * 1.6)) * 0.6 + noise(vec2(round_ * 26.0, vAt.y * 3.5)) * 0.4;
      float crack = smoothstep(0.62, 0.74, noise(vec2(round_ * 15.0 + 2.0, vAt.y * 1.1)));
      vec3 wood = mix(vec3(0.060, 0.042, 0.040), vec3(0.20, 0.145, 0.125), grain) * (1.0 - 0.65 * crack);
      vec3 light = mix(vec3(0.30, 0.13, 0.10), vec3(0.40, 0.38, 0.62), n.y * 0.5 + 0.5) + vec3(0.72, 0.50, 0.42) * max(0.0, dot(n, normalize(vec3(-0.55, 0.42, 0.72))));
      vec3 c = wood * light + vec3(1.0, 0.33, 0.10) * rim * 0.30;
    #endif
    gl_FragColor = vec4(mix(c, uHaze, uFade), 1.0);
  }
`;
