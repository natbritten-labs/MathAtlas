/** How far away the eye is. It never comes nearer: the picture is enlarged instead, which keeps the numbers in order across it. */
export const EYE = 13;

/** Everything is lit where it stands and only then mirrored, so the reflection in the water is of the same tree */
const COMMON = /* glsl */ `
  const float EYE = ${EYE.toFixed(1)};
  uniform float uTime;
  uniform float uWind;
  uniform float uMirror; // 1 for the thing itself, −1 for its reflection
  uniform vec4 uLamps[5]; // places in the crown lit from within, and how strongly
  float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + 1.0), f.x), f.y);
  }
  float fbm(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { s += a * noise(p); p = p * 2.03 + 17.1; a *= 0.5; } return s; }
  /**
   * Slow air. Sideways it depends only on the place across the picture, and changes less than that place does, and
   * moving nearer or further leaves that place alone. So seen from the front no number ever passes another.
   */
  vec3 air(vec3 p) {
    float h = max(0.0, p.y - 0.9) * uWind;
    float a = p.x / (1.0 - p.z / EYE), z = p.z + sin(uTime * 0.6 + a * 0.9 + 1.0) * 0.02 * h;
    a += sin(uTime * 0.7 + a * 0.5) * 0.03 * min(abs(a), 1.0) * uWind;
    return vec3(a * (1.0 - z / EYE), p.y + sin(uTime * 0.9 + p.x * 1.3) * 0.012 * h, z) - p;
  }
  vec3 lamps(vec3 p, float tight) {
    vec3 s = vec3(0.0);
    for (int i = 0; i < 5; i++) { vec3 d = p - uLamps[i].xyz; float q = 1.0 + dot(d, d) * tight; s += uLamps[i].w / (q * q); }
    return s;
  }
  const vec3 MOON = vec3(0.42, 0.52, -0.74);
`;

const PLACE = /* glsl */ `
  vec4 place(vec3 p) { return projectionMatrix * viewMatrix * vec4(p.x, p.y * uMirror, p.z, 1.0); }
`;

/** The limb between two forks: a smooth curve with a little wander, unless its seed is negative. The same one is worked out in `shapes.ts`. */
const CURVE = /* glsl */ `
  vec3 limb(float s, vec3 a, vec3 b, vec3 da, vec3 db, float seed) {
    float l = length(b - a) * 0.72, t = s * s, c = t * s;
    float w = pow(sin(3.14159265 * clamp(s, 0.0, 1.0)), 2.0) * sin(seed * 6.28 + 6.0 * s) * l * 0.16 * step(0.0, seed);
    return (2.0 * c - 3.0 * t + 1.0) * a + (c - 2.0 * t + s) * l * da + (3.0 * t - 2.0 * c) * b + (c - t) * l * db
      + vec3(cos(seed * 40.0) * 0.9, cos(seed * 91.0), sin(seed * 57.0)) * w;
  }
`;

export const LIMB_VERTEX = /* glsl */ `
  ${COMMON}${PLACE}${CURVE}
  attribute vec4 aFrom; // where it begins, and the radius there
  attribute vec4 aTo;
  attribute vec4 aOut; // its direction as it begins, and how brightly a search has lit it
  attribute vec4 aIn;
  uniform float uTrunk;
  uniform float uWither; // from 0 to 1 as an old limb dies back, the thinnest first
  varying vec3 vPlace;
  varying vec3 vNormal;
  varying vec3 vAlong;
  varying vec3 vBark; // round it, along it, and its radius
  varying float vLit;
  void main() {
    // position: how far along, which way round, and whether this is the rounded end
    float s = position.x;
    vec3 c = limb(s, aFrom.xyz, aTo.xyz, aOut.xyz, aIn.xyz, aIn.w);
    vec3 t = limb(s + 0.012, aFrom.xyz, aTo.xyz, aOut.xyz, aIn.xyz, aIn.w) - limb(s - 0.012, aFrom.xyz, aTo.xyz, aOut.xyz, aIn.xyz, aIn.w);
    t = normalize(t + vec3(0.0, 1e-6, 0.0));
    vec3 n = normalize(cross(t, vec3(0.13, -0.21, 0.97)));
    vec3 m = cross(t, n);
    float turn = position.y, l = length(aTo.xyz - aFrom.xyz);
    float r = mix(aFrom.w, aTo.w, smoothstep(0.0, 0.3, s));
    float knob = noise(vec2(s * l * 5.0 + aIn.w * 90.0, turn * 0.95 + 3.0)) - 0.5;
    r *= 1.0 + 0.32 * knob * smoothstep(0.02, 0.09, r);
    if (uTrunk > 0.5) {
      // An old trunk: ropes of wood that wind up it, and feet that grip the ground
      float rope = turn + s * 1.7;
      r *= 1.0 + 0.13 * cos(3.0 * rope) + 0.07 * cos(5.0 * rope + 1.3) + 0.04 * cos(11.0 * rope);
      r *= 1.0 + exp(-s * 7.0) * (0.75 + 0.45 * cos(5.0 * turn + 0.6));
    }
    vec3 round = n * cos(turn) + m * sin(turn);
    float late = 0.62 * sqrt(clamp(aTo.w / 0.3, 0.0, 1.0));
    r *= (1.0 - position.z) * (1.0 - smoothstep(late, late + 0.38, uWither));
    vec3 p = c + round * r + t * position.z * aTo.w * mix(0.6, 0.1, uTrunk);
    p += air(p);
    vPlace = p;
    vNormal = normalize(round + t * position.z * (1.0 - 1.4 * uTrunk));
    vAlong = t;
    vBark = vec3(turn, s * l + aIn.w * 50.0, max(aTo.w, 0.004));
    vLit = aOut.w;
    gl_Position = place(p);
  }
`;

export const BARK_FRAGMENT = /* glsl */ `
  ${COMMON}
  uniform vec3 uEye;
  varying vec3 vPlace;
  varying vec3 vNormal;
  varying vec3 vAlong;
  varying vec3 vBark;
  varying float vLit;
  /** Cherry bark: dark satin with long folds, and pale pores in short rings round the limb. Its height, along and round. */
  float bark(vec2 q, out vec2 pores) {
    float grain = fbm(vec2(q.x * 5.0, q.y * 3.0));
    float ring = smoothstep(0.60, 0.80, noise(vec2(q.x * 46.0 + grain * 3.0, q.y * 2.6))) * smoothstep(0.35, 0.65, noise(vec2(q.x * 9.0, q.y * 1.7 + 5.0)));
    pores = vec2(ring, grain);
    return grain * 0.045 + ring * 0.006 + 0.004 * noise(vec2(q.x * 50.0, q.y * 14.0));
  }
  void main() {
    if (uMirror < 0.0 && vPlace.y < 0.0) discard;
    float thick = smoothstep(0.015, 0.12, vBark.z);
    vec2 q = vBark.yx;
    vec2 pores;
    float h = bark(q, pores);
    float ring = pores.x, grain = pores.y;
    vec3 n = normalize(vNormal), t = normalize(vAlong), side = cross(n, t);
    if (thick > 0.0) {
      vec2 no;
      float a = bark(q + vec2(0.004, 0.0), no) - h, b = bark(q + vec2(0.0, 0.03), no) - h;
      n = normalize(n - thick * (t * a / 0.004 + side * b / (0.03 * max(vBark.z, 0.03))));
    }
    vec3 v = normalize(uEye - vPlace);
    vec3 wood = mix(vec3(0.028, 0.019, 0.024), vec3(0.085, 0.054, 0.056), grain) + ring * vec3(0.036, 0.026, 0.027) * thick;
    float up = 0.5 + 0.5 * n.y;
    vec3 light = mix(vec3(0.045, 0.05, 0.10), vec3(0.30, 0.36, 0.62), up * up) * 1.0;
    light += vec3(0.55, 0.62, 0.95) * pow(max(0.0, dot(n, normalize(MOON))), 1.4) * 1.5;
    // Blossom all round sends its own colour back
    light += vec3(0.62, 0.25, 0.32) * 0.5 * smoothstep(0.9, 2.6, vPlace.y) * (0.6 + 0.4 * n.y);
    light += vec3(1.0, 0.56, 0.30) * lamps(vPlace, 4.0) * 1.0;
    vec3 c = wood * light;
    // Thin twigs take the colour of the blossom round them
    c = mix(vec3(0.082, 0.040, 0.060) * (0.35 + 0.65 * up) * (0.6 + length(light)), c, smoothstep(0.004, 0.045, vBark.z));
    float rim = pow(1.0 - max(0.0, dot(n, v)), 3.0);
    c += rim * vec3(0.05, 0.075, 0.15) * (0.3 + up) * mix(0.35, 1.0, thick);
    vec3 half_ = normalize(v + normalize(vec3(-0.5, 0.7, 0.5)));
    c += pow(max(0.0, dot(n, half_)), 24.0) * vec3(0.10, 0.12, 0.2) * thick * 0.7;
    c += vLit * vec3(1.0, 0.55, 0.2) * (0.015 + 0.10 * rim + 0.025 * ring * thick);
    c *= mix(0.25, 1.0, smoothstep(0.1, 0.9, vPlace.y));
    gl_FragColor = vec4(c, 1.0);
  }
`;

export const FLOWER_VERTEX = /* glsl */ `
  ${COMMON}${PLACE}
  attribute vec3 aPetal; // across the petal, along it, and which part of the flower this is
  attribute vec4 aSpot; // where it is, and its size
  attribute vec4 aFace; // the way it faces, and its turn
  attribute vec4 aMood; // how open, how shaded, how lit by a search, and its own chance
  attribute vec4 aForm; // out from the middle of its cloud
  uniform float uClose;
  varying vec3 vForm;
  varying vec3 vPetal;
  varying vec3 vPlace;
  varying vec3 vNormal;
  varying vec3 vMood;
  void main() {
    vec3 z = normalize(aFace.xyz), x = normalize(cross(vec3(0.31, 0.9, 0.17), z)), y = cross(z, x);
    float a = aFace.w + uWind * 0.09 * sin(uTime * 1.3 + aMood.w * 40.0);
    mat2 turn = mat2(cos(a), sin(a), -sin(a), cos(a));
    vec3 p = position, n = normal;
    // A flower opens by letting its petals down
    float shut = 1.0 - smoothstep(0.0, 1.0, aMood.x);
    float far = length(p.xy);
    vec2 way = p.xy / max(far, 1e-4);
    p = mix(p, vec3(way * far * 0.35, far * 0.85), shut * step(aPetal.z, 1.5));
    p.xy = turn * p.xy; n.xy = turn * n.xy;
    // Each has its own way of cupping
    p.z += far * far * (aMood.w - 0.45) * 0.35;
    float big = aSpot.w * smoothstep(0.0, 0.35, aMood.x);
    // Loose petals and buds come in as the flowers grow small
    if (aPetal.z > 2.5) big *= 1.0 - smoothstep(0.1, 0.6, uClose);
    vec3 w = aSpot.xyz + (x * p.x + y * p.y + z * p.z) * big;
    w += air(w) ;
    vPetal = aPetal;
    vPlace = w;
    vNormal = x * n.x + y * n.y + z * n.z;
    vMood = aMood.yzw;
    vForm = aForm.xyz;
    gl_Position = place(w);
  }
`;

export const FLOWER_FRAGMENT = /* glsl */ `
  ${COMMON}
  uniform vec3 uEye;
  uniform vec3 uMoon;
  uniform float uClose;
  varying vec3 vPetal;
  varying vec3 vPlace;
  varying vec3 vNormal;
  varying vec3 vMood;
  varying vec3 vForm;
  void main() {
    if (uMirror < 0.0 && vPlace.y < 0.0) discard;
    vec3 v = normalize(uEye - vPlace);
    vec3 n = normalize(vNormal);
    if (dot(n, v) < 0.0) n = -n;
    float along = vPetal.y, open = vMood.x, crowd = 1.0 - uClose;
    // White at the edge, pink towards the heart, fine veins. Some trees are all one colour, and this one is not.
    float kind = vMood.z;
    vec3 rim = kind < 0.44 ? vec3(0.98, 0.91, 0.92) : kind < 0.84 ? vec3(0.96, 0.72, 0.78) : vec3(0.84, 0.36, 0.50);
    vec3 heart = kind < 0.44 ? vec3(0.95, 0.62, 0.70) : kind < 0.84 ? vec3(0.90, 0.42, 0.54) : vec3(0.62, 0.13, 0.27);
    rim = mix(vec3(0.98, 0.85, 0.87), rim, crowd);
    heart = mix(vec3(0.93, 0.36, 0.47), heart, crowd);
    float vein = sin(vPetal.x * 15.0 + noise(vec2(vPetal.x * 3.0, along * 5.0)) * 1.5);
    vec3 petal = mix(heart, rim, smoothstep(0.02, 0.58, along));
    petal *= 1.0 - uClose * 0.10 * smoothstep(0.2, 1.0, vein) * smoothstep(1.0, 0.3, along);
    if (vPetal.z > 3.5) petal = mix(vec3(0.30, 0.10, 0.13), vec3(0.88, 0.40, 0.52), along);
    // A cloud of blossom is lit as one thing: blue in its hollows and beneath, silver where the moon is
    vec3 body = normalize(mix(n, vForm, 0.62 * crowd) + 1e-4);
    float up = 0.5 + 0.5 * body.y;
    float shade = open * open;
    vec3 light = mix(vec3(0.040, 0.042, 0.160), vec3(0.42, 0.45, 0.76), up * up) * (0.22 + 0.78 * shade);
    light += vec3(0.86, 0.92, 1.12) * pow(max(0.0, dot(body, normalize(vec3(0.78, 0.50, 0.08)))), 2.2) * mix(0.45, 1.25 + 0.13 * clamp(vPlace.x, -4.0, 4.0), crowd) * shade;
    // Petals let light through: the moon behind them, and the lamps among them
    vec3 moon = normalize(uMoon);
    float behind = max(0.0, dot(-v, moon));
    light += vec3(1.0, 0.66, 0.76) * (pow(behind, 30.0) * 0.75 + pow(behind, 6.0) * 0.14) * shade;
    vec3 warm = lamps(vPlace, mix(6.5, 1.5, uClose)) * vec3(1.0, 0.56, 0.36);
    light += warm * (0.95 + 0.35 * dot(n, v)) * mix(0.95, 1.35, uClose);
    light += uClose * vec3(0.24, 0.14, 0.18);
    vec3 c = petal * light * mix(0.92 + 0.5 * kind, 1.55, crowd);
    if (vPetal.z > 1.5 && vPetal.z < 2.5) c = mix(vec3(0.55, 0.10, 0.16), vec3(1.0, 0.80, 0.42), along) * (light + 0.1 * uClose);
    c += vMood.y * mix(vec3(1.0, 0.50, 0.22), vec3(1.0, 0.86, 0.62), along) * 0.5;
    gl_FragColor = vec4(c, 1.0);
  }
`;

/** What stands round the tree. `sky` is asked by the water too. */
const SKY = /* glsl */ `
  uniform vec3 uMoon;
  uniform float uDisc; // half its width, as an angle
  float ridge(float a, float f, float seed) { return fbm(vec2(a * f + seed, seed * 3.1)) - 0.45; }
  vec3 sky(vec3 d, float still) {
    float e = d.y, a = atan(d.x, -d.z);
    vec3 c = mix(vec3(0.115, 0.115, 0.205), vec3(0.028, 0.085, 0.150), smoothstep(0.0, 0.10, e));
    c = mix(c, vec3(0.010, 0.026, 0.075), smoothstep(0.06, 0.34, e));
    // The last of the day, low on the left
    float west = exp(-pow((a + 0.42) * 1.7, 2.0));
    c += vec3(0.56, 0.205, 0.15) * west * exp(-max(e, 0.0) * 17.0);
    c += vec3(0.13, 0.045, 0.105) * west * exp(-max(e, 0.0) * 7.0);
    float cloud = fbm(vec2(a * 3.0 + 4.0 + uTime * 0.0015, e * 24.0));
    c += vec3(0.055, 0.045, 0.075) * smoothstep(0.52, 0.85, cloud) * smoothstep(0.03, 0.12, e) * (0.5 + west);
    // The moon, with its seas
    vec3 m = normalize(uMoon);
    float r = acos(clamp(dot(d, m), -1.0, 1.0)) / uDisc;
    vec2 at = vec2(a - atan(m.x, -m.z), e - m.y) / uDisc;
    float seas = smoothstep(0.35, 0.7, fbm(at * 1.7 + 5.0));
    // It hangs in haze: a soft edge, a glow close round it, and a wide faint ring
    float veil = 0.75 + 0.5 * fbm(vec2(a * 7.0 + uTime * 0.004, e * 40.0));
    c = mix(c, vec3(1.42, 1.36, 1.32) * (1.0 - 0.34 * seas) * (0.80 + 0.20 * sqrt(max(0.0, 1.0 - r * r))), smoothstep(1.12, 0.86, r) * 0.94);
    c += (vec3(0.27, 0.29, 0.38) * exp(-max(0.0, r - 0.8) * 0.85) * smoothstep(0.7, 1.2, r) + vec3(0.075, 0.088, 0.135) * exp(-r * 0.20) + vec3(0.030, 0.028, 0.040) * exp(-pow((r - 8.2) * 0.75, 2.0))) * veil;
    if (still > 0.5) {
      vec2 g = vec2(a * 150.0, e * 150.0), i = floor(g);
      float s = hash(i);
      vec2 o = g - i - vec2(hash(i + 3.0), hash(i + 7.0)) * 0.6 - 0.2;
      c += vec3(0.6, 0.7, 0.9) * step(0.965, s) * smoothstep(0.14, 0.03, length(o)) * smoothstep(0.10, 0.26, e) * step(1.4, r) * (0.55 + 0.45 * sin(uTime * (0.6 + s) + s * 90.0));
    }
    // Hills on the far shore, each paler with distance, and mist at their feet
    float h1 = 0.052 + 0.060 * ridge(a, 3.1, 2.0), h2 = 0.032 + 0.055 * ridge(a, 5.3, 7.0), h3 = 0.012 + 0.030 * ridge(a, 11.0, 4.0) + 0.006 * noise(vec2(a * 190.0, 2.0));
    float w = fwidth(e) + 0.0012;
    c = mix(c, vec3(0.040, 0.070, 0.125) + vec3(0.05, 0.02, 0.02) * west, smoothstep(w, -w, e - h1));
    c = mix(c, vec3(0.018, 0.042, 0.078), smoothstep(w, -w, e - h2));
    c = mix(c, vec3(0.006, 0.018, 0.034), smoothstep(w, -w, e - h3));
    float mist = exp(-pow(max(e, 0.0) * 46.0, 1.3)) * (0.45 + 0.75 * fbm(vec2(a * 6.0 - uTime * 0.008, e * 60.0 + uTime * 0.01)));
    return mix(c, vec3(0.066, 0.096, 0.170) + vec3(0.24, 0.085, 0.070) * west, clamp(mist, 0.0, 0.8)) * vec3(0.46, 0.50, 0.57);
  }
`;

/** Fills the screen behind everything */
export const SKY_VERTEX = /* glsl */ `
  uniform mat4 uInverse;
  varying vec3 vRay;
  void main() {
    vec4 far = uInverse * vec4(position.xy, 1.0, 1.0);
    vRay = far.xyz / far.w;
    gl_Position = vec4(position.xy, 1.0, 1.0);
  }
`;

export const SKY_FRAGMENT = /* glsl */ `
  ${COMMON}${SKY}
  uniform vec3 uEye;
  varying vec3 vRay;
  void main() { gl_FragColor = vec4(sky(normalize(vRay - uEye), 1.0), 1.0); }
`;

export const WATER_VERTEX = /* glsl */ `
  varying vec3 vPlace;
  varying vec4 vScreen;
  void main() {
    vPlace = position;
    gl_Position = vScreen = projectionMatrix * viewMatrix * vec4(position, 1.0);
  }
`;

export const WATER_FRAGMENT = /* glsl */ `
  ${COMMON}${SKY}
  uniform vec3 uEye;
  uniform sampler2D uSeen; // the tree and its hill, upside down
  uniform vec4 uRing[4]; // rings on the water: where, when, how strong
  varying vec3 vPlace;
  varying vec4 vScreen;
  vec2 slope(vec2 p) {
    vec2 s = vec2(0.0);
    // Long lazy swell, with small wrinkles where the air touches down
    float gust = smoothstep(0.42, 0.75, fbm(p * vec2(0.16, 0.34) + uTime * 0.02));
    for (int i = 0; i < 4; i++) {
      float f = float(i), k = 1.5 * pow(2.15, f), a = 1.35 + 0.7 * sin(f * 2.4);
      vec2 d = vec2(cos(a), sin(a));
      float ph = dot(p, d) * k + uTime * sqrt(k) * 0.55 + f * 2.0 + 2.2 * noise(p * 0.5 + f * 9.0);
      s += d * cos(ph) * (i < 2 ? 1.0 : 0.35 + 1.1 * gust);
    }
    s *= 0.0085;
    for (int i = 0; i < 4; i++) {
      vec2 d = p - uRing[i].xy;
      float t = uTime - uRing[i].z, r = length(d) + 1e-3, w = r - t * 0.42;
      s += d / r * sin(w * 32.0) * exp(-w * w * 26.0) * exp(-t * 0.75) * uRing[i].w * 0.05;
    }
    return s;
  }
  void main() {
    vec3 v = vPlace - uEye;
    float far = length(v);
    v /= far;
    vec2 s = slope(vPlace.xz) * smoothstep(90.0, 8.0, far);
    vec3 r = normalize(vec3(v.x - s.x * 0.7, -v.y + s.y * 2.6, v.z));
    r.y = abs(r.y) + 0.001;
    vec3 c = sky(r, 0.0);
    vec2 uv = vScreen.xy / vScreen.w * 0.5 + 0.5;
    vec2 off = vec2(s.x * 0.75, s.y * 1.9);
    // Sharp at the shore, and softer the further the image has come over the water
    float soft = smoothstep(1.2, 7.5, vPlace.z) * 0.0085 + 0.0010;
    vec4 tree = vec4(0.0);
    for (int i = 0; i < 9; i++) {
      float a = float(i) * 2.4, q = sqrt(float(i) / 8.0);
      tree += texture2D(uSeen, uv + off * (0.7 + 0.12 * float(i)) + vec2(cos(a) * 0.45, sin(a) * 1.7) * q * soft);
    }
    tree /= 9.0;
    c = c * (1.0 - tree.a) + tree.rgb * vec3(0.60, 0.62, 0.74);
    float fresnel = 0.36 + 0.64 * pow(1.0 + v.y, 6.0);
    c = c * fresnel * vec3(0.86, 0.95, 1.0) + vec3(0.0014, 0.0060, 0.0088);
    // Mist lies on the water, thicker towards the far shore
    float mist = smoothstep(16.0, 60.0, far) * 0.75 + smoothstep(11.0, 22.0, far) * 0.32 * fbm(vec2(vPlace.x * 0.22 - uTime * 0.03, vPlace.z * 0.16));
    float west = exp(-pow((atan(v.x, -v.z) + 0.42) * 1.7, 2.0));
    c = mix(c, vec3(0.020, 0.036, 0.070) + vec3(0.095, 0.034, 0.030) * west, clamp(mist, 0.0, 0.75));
    gl_FragColor = vec4(c, 1.0);
  }
`;

/** Moss, grass and stones share one light */
const EARTH = /* glsl */ `
  uniform vec3 uGlowAt; // light that comes down from the blossom, and its strength
  vec3 earthly(vec3 c, vec3 p, vec3 n, float shade) {
    float up = 0.5 + 0.5 * n.y;
    vec3 light = mix(vec3(0.05, 0.07, 0.13), vec3(0.26, 0.36, 0.58), up) * shade;
    light += vec3(0.6, 0.7, 1.0) * max(0.0, dot(n, normalize(MOON))) * 0.5 * shade;
    float under = exp(-dot(p.xz, p.xz) * 0.22);
    light += vec3(1.0, 0.52, 0.42) * uGlowAt.z * under * (0.35 + 0.65 * up) * shade;
    return c * light;
  }
`;

export const HILL_VERTEX = /* glsl */ `
  ${COMMON}${PLACE}
  varying vec3 vPlace;
  varying vec3 vNormal;
  void main() { vPlace = position; vNormal = normal; gl_Position = place(position); }
`;

export const HILL_FRAGMENT = /* glsl */ `
  ${COMMON}${EARTH}
  uniform vec3 uEye;
  varying vec3 vPlace;
  varying vec3 vNormal;
  void main() {
    if (uMirror < 0.0 && vPlace.y < 0.0) discard;
    vec2 q = vPlace.xz;
    float cushion = fbm(q * 5.0), fine = noise(q * 46.0) * 0.6 + noise(q * 110.0) * 0.4;
    float e = 0.02;
    vec3 n = normalize(vNormal + vec3(cushion - fbm((q + vec2(e, 0.0)) * 5.0), 0.0, cushion - fbm((q + vec2(0.0, e)) * 5.0)) * 5.0
      + vec3(noise(q * 46.0 + 9.0) - 0.5, 0.0, noise(q * 46.0 + 31.0) - 0.5) * 0.9);
    vec3 moss = mix(vec3(0.008, 0.020, 0.020), vec3(0.028, 0.056, 0.042), smoothstep(0.3, 0.75, cushion) * (0.4 + 0.8 * fine));
    vec3 soil = vec3(0.035, 0.030, 0.034) * (0.5 + fine);
    vec3 c = mix(soil, moss, smoothstep(0.03, 0.10, vPlace.y + 0.05 * (cushion - 0.5)));
    c = earthly(c, vPlace, n, 0.35 + 0.8 * cushion * fine + 0.2);
    // Dew, a drop here and there, each catching the moon in its turn
    vec2 g = q * 21.0, cell = floor(g);
    float s = hash(cell + 3.0);
    float drop = smoothstep(0.13, 0.02, length(g - cell - 0.25 - 0.5 * vec2(hash(cell + 11.0), hash(cell + 23.0))));
    c += vec3(0.42, 0.52, 0.72) * drop * step(0.86, s) * pow(0.5 + 0.5 * sin(uTime * (0.4 + s) + s * 300.0), 3.0) * smoothstep(0.06, 0.16, vPlace.y);
    // wet at the edge
    c *= mix(0.35, 1.0, smoothstep(0.0, 0.07, vPlace.y));
    gl_FragColor = vec4(c, 1.0);
  }
`;

export const GRASS_VERTEX = /* glsl */ `
  ${COMMON}${PLACE}
  attribute vec4 aRoot; // place and height
  attribute vec2 aLean;
  varying vec3 vPlace;
  varying float vUp;
  varying float vKind;
  void main() {
    float h = position.y;
    vec2 lean = aLean * (1.0 + 0.0) + vec2(sin(uTime * 1.1 + aRoot.x * 2.0 + aRoot.z), cos(uTime * 0.8 + aRoot.x)) * 0.12 * uWind;
    vec3 p = aRoot.xyz + vec3(position.x * 0.006 * (1.0 - h * h), h * aRoot.w, 0.0) + vec3(lean.x, 0.0, lean.y) * h * h * aRoot.w;
    vPlace = p; vUp = h; vKind = fract(aRoot.x * 91.7);
    gl_Position = place(p);
  }
`;

export const GRASS_FRAGMENT = /* glsl */ `
  ${COMMON}${EARTH}
  varying vec3 vPlace;
  varying float vUp;
  varying float vKind;
  void main() {
    if (uMirror < 0.0 && vPlace.y < 0.0) discard;
    vec3 c = mix(vec3(0.008, 0.020, 0.018), mix(vec3(0.030, 0.066, 0.042), vec3(0.052, 0.078, 0.050), vKind), vUp);
    gl_FragColor = vec4(earthly(c, vPlace, normalize(vec3(0.0, 1.0, 0.35)), 0.25 + 0.75 * vUp), 1.0);
  }
`;

export const STONE_FRAGMENT = /* glsl */ `
  ${COMMON}${EARTH}
  varying vec3 vPlace;
  varying vec3 vNormal;
  void main() {
    if (uMirror < 0.0 && vPlace.y < 0.0) discard;
    float g = fbm(vPlace.xz * 9.0 + vPlace.y * 7.0);
    vec3 n = normalize(vNormal);
    vec3 c = mix(vec3(0.035, 0.04, 0.05), vec3(0.11, 0.115, 0.13), g);
    c = mix(c, vec3(0.022, 0.050, 0.032), smoothstep(0.55, 0.8, n.y * 0.8 + g * 0.4));
    gl_FragColor = vec4(earthly(c, vPlace, n, 1.0) * mix(0.3, 1.0, smoothstep(0.0, 0.05, vPlace.y)), 1.0);
  }
`;

/** Loose petals: some fall, some float, some lie on the moss */
export const PETAL_VERTEX = /* glsl */ `
  ${COMMON}${PLACE}
  attribute vec3 aPetal;
  attribute vec4 aStart; // where, and a chance
  attribute float aKind; // 0 falls, 1 floats, 2 lies
  uniform vec4 uCrown; // its width, floor, height and how full it is
  uniform float uPetal;
  varying vec3 vPetal;
  varying vec3 vPlace;
  varying vec3 vNormal;
  varying vec3 vMood;
  varying vec3 vForm;
  void main() {
    float c = aStart.w, t = uTime;
    vec3 at, n;
    float big = uPetal * (0.75 + 0.5 * fract(c * 17.0));
    if (aKind < 0.5) {
      float period = 11.0 + 9.0 * c, age = fract(t / period + c * 7.0), fall = age * period * 0.42;
      float a = t * (0.7 + c) + c * 40.0;
      at = vec3(aStart.x * uCrown.x, uCrown.y + aStart.y * uCrown.z - fall, aStart.z * uCrown.x * 0.55);
      at.x += fall * (0.16 + 0.1 * c) + 0.16 * sin(a);
      at.z += 0.16 * cos(a * 0.8);
      big *= step(0.015, at.y) * smoothstep(0.0, 0.05, age) * step(fract(c * 31.0), uCrown.w);
      n = normalize(vec3(sin(a * 1.3), 0.6 + 0.4 * cos(a), cos(a * 1.1)));
    } else if (aKind < 1.5) {
      at = vec3(aStart.x + mod(t * 0.02 + c * 3.0, 2.0) - 1.0, 0.006, aStart.z + 0.05 * sin(t * 0.1 + c * 20.0));
      n = normalize(vec3(0.05 * sin(t * 0.5 + c * 30.0), 1.0, 0.05 * cos(t * 0.4 + c * 9.0)));
      big *= 1.15 * smoothstep(1.0, 0.8, abs(mod(t * 0.02 + c * 3.0, 2.0) - 1.0)) * step(fract(c * 13.0), uCrown.w);
    } else {
      at = aStart.xyz; n = normalize(vec3(sin(c * 60.0) * 0.4, 1.0, cos(c * 77.0) * 0.4 + 0.2));
      big *= step(fract(c * 13.0), uCrown.w);
    }
    vec3 x = normalize(cross(vec3(sin(c * 50.0), 0.02, cos(c * 50.0)), n)), y = cross(n, x);
    vec3 p = at + (x * position.x + y * (position.y - 0.5) + n * position.z) * big;
    vPetal = vec3(aPetal.xy, 0.0); vPlace = p; vNormal = n; vMood = vec3(aKind > 1.5 ? 0.62 : 0.8, 0.0, c); vForm = vec3(0.0, 0.7, 0.0);
    gl_Position = place(p);
  }
`;

/** Lights: the search, the numbers on their way, the lamps in the crown */
export const SPARK_VERTEX = /* glsl */ `
  ${COMMON}${PLACE}
  attribute vec4 aLight; // colour, and size in units of the picture
  uniform float uPixel;
  varying vec3 vColour;
  void main() {
    vec3 p = position;
    p += air(p);
    vColour = aLight.rgb;
    gl_Position = place(p);
    gl_PointSize = clamp(aLight.w * uPixel, 0.0, 300.0);
  }
`;

export const SPARK_FRAGMENT = /* glsl */ `
  varying vec3 vColour;
  void main() {
    float r = length(gl_PointCoord - 0.5) * 2.0;
    float f = exp(-r * r * 60.0) * 2.6 + exp(-r * r * 9.0) * 0.30 + 0.10 * exp(-r * 3.4);
    gl_FragColor = vec4(vColour * f * smoothstep(1.0, 0.6, r), 0.0);
  }
`;

/** The thread of light a search leaves behind it */
export const THREAD_VERTEX = /* glsl */ `
  ${COMMON}${PLACE}
  attribute vec3 aNext;
  attribute vec2 aSide; // which edge, and how far along the path in shares of the whole
  uniform vec2 uPage;
  uniform float uThick;
  varying vec2 vSide;
  void main() {
    vec4 a = place(position + air(position)), b = place(aNext + air(aNext));
    vec2 d = normalize((b.xy / b.w - a.xy / a.w) * uPage + 1e-6);
    a.xy += vec2(-d.y, d.x) * aSide.x * uThick / uPage * a.w * 2.0;
    vSide = aSide;
    gl_Position = a;
  }
`;

export const THREAD_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform float uHead;
  uniform float uGleam;
  varying vec2 vSide;
  void main() {
    float r = abs(vSide.x);
    float f = exp(-r * r * 26.0) * 1.15 + exp(-r * r * 4.5) * 0.20 * (1.0 - r);
    float run = 0.72 + 0.5 * exp(-pow((fract(vSide.y - uTime * 0.22) - 0.5) * 9.0, 2.0));
    gl_FragColor = vec4(mix(vec3(1.0, 0.52, 0.16), vec3(1.0, 0.85, 0.55), exp(-r * r * 20.0)) * f * run * uGleam * step(vSide.y, uHead), 0.0);
  }
`;
