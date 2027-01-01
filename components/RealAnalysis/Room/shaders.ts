/** The most waves a crest can have in one picture */
export const MOST = 28;

/**
 * The land is worked out in the units of the picture, measured from the place that is looked at. Each dune has its own list of
 * waves (lib/real-analysis/dunes.ts), so the same few lines draw it at every magnification. On the line w = 0 the height is the
 * crest itself, and nothing else. To both sides every wave runs on down the slope as a fold, turned a little, and fades.
 */
const LAND = /* glsl */ `
  const float PI = 3.14159265;
  uniform vec4 uWaves[${2 * MOST}]; // height, half-turns for each unit, where it starts, and which way it is turned
  uniform ivec2 uMany[2];   // how many waves there are, and how many of them are broad enough to throw a shadow
  uniform vec3 uTilt[2];
  uniform vec4 uBase[2];    // how the slope falls away in front and behind, with which power, and how quickly folds fade
  uniform vec3 uHome[2];
  uniform vec2 uTurn[2];
  uniform vec3 uBend[2];    // the bend of the crest on the map: size, half-turns for each unit, start
  uniform vec2 uEnds[2];
  uniform float uZigzag[2];
  uniform vec4 uGround;     // where the picture's origin is on the map, and its height
  uniform vec2 uZoom;       // how much lengths and heights are magnified
  const float LEAN = 0.62;

  float swing(float zig, float x) { return zig < 0.5 ? cos(PI * x) : 1.0 - 2.0 * abs(x - 2.0 * floor(x * 0.5 + 0.5)); }
  /** swing(p + d) − swing(p), for any small d */
  float change(float zig, float p, float d) {
    if (zig < 0.5) return -2.0 * sin(PI * (p + 0.5 * d)) * sin(0.5 * PI * d);
    float s = p < 0.0 ? -1.0 : 1.0, v = p + d;
    if (abs(v) <= 1.0) return v * s >= 0.0 ? -2.0 * s * d : -2.0 * (abs(v) - abs(p));
    return swing(zig, v) - swing(zig, p);
  }
  float rise(float zig, float x) {
    if (zig < 0.5) return -PI * sin(PI * x);
    return x - 2.0 * floor(x * 0.5 + 0.5) < 0.0 ? 2.0 : -2.0;
  }
  float less(float x) { return x < 0.02 ? -x * (1.0 - 0.5 * x) : exp(-x) - 1.0; } // e^−x − 1
  float bend(int i, float u) { return -2.0 * uBend[i].x * sin(PI * (uBend[i].z + 0.5 * uBend[i].y * u)) * sin(0.5 * PI * uBend[i].y * u); }
  float bendSlope(int i, float u) { return -PI * uBend[i].x * uBend[i].y * sin(PI * (uBend[i].z + uBend[i].y * u)); }

  float land(int i, float u, float w, int many) {
    float a = abs(w), zig = uZigzag[i], fade = uBase[i].w;
    float h = uTilt[i].x * u + uTilt[i].y * LEAN * w - uTilt[i].z * fade * a - (w > 0.0 ? uBase[i].x : uBase[i].y) * pow(a + 1e-9, uBase[i].z);
    for (int k = 0; k < many; k++) {
      vec4 v = uWaves[i * ${MOST} + k];
      float gone = less(fade * v.y * a);
      h += v.x * ((1.0 + gone) * change(zig, v.z, v.y * (u + v.w * LEAN * w)) + gone * swing(zig, v.z));
    }
    return h;
  }
  /** How steeply it rises along the crest and away from it. Waves too fine for the picture do not take part. */
  vec2 rises(int i, float u, float w, float finest) {
    float a = max(abs(w), 0.012), side = w < 0.0 ? -1.0 : 1.0, zig = uZigzag[i], fade = uBase[i].w;
    vec2 g = vec2(uTilt[i].x, uTilt[i].y * LEAN - side * (uTilt[i].z * fade + (w > 0.0 ? uBase[i].x : uBase[i].y) * uBase[i].z * pow(a, uBase[i].z - 1.0)));
    for (int k = 0; k < uMany[i].x; k++) {
      vec4 v = uWaves[i * ${MOST} + k];
      float seen = smoothstep(1.0, 0.25, v.y * finest);
      if (seen <= 0.0) break;
      float x = v.z + v.y * (u + v.w * LEAN * w), here = exp(-fade * v.y * abs(w)) * v.x * v.y * seen;
      float r = here * rise(zig, x);
      g += vec2(r, r * v.w * LEAN - side * fade * here * swing(zig, x));
    }
    return g;
  }
  vec2 toLocal(int i, vec2 p) {
    p -= uHome[i].xz;
    vec2 q = vec2(dot(p, uTurn[i]), dot(p, vec2(-uTurn[i].y, uTurn[i].x)));
    return vec2(q.x, q.y - bend(i, clamp(q.x, uEnds[i].x, uEnds[i].y)));
  }
  float duneOver(int i, vec2 p) {
    vec2 q = toLocal(i, p);
    if (q.x < uEnds[i].x || q.x > uEnds[i].y) return -1e6;
    return uHome[i].y + land(i, q.x, q.y, uMany[i].y);
  }

  float hash2(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash2(i), hash2(i + vec2(1, 0)), f.x), mix(hash2(i + vec2(0, 1)), hash2(i + vec2(1, 1)), f.x), f.y);
  }
  /** The low dunes of the plain, on the map. Each has a long windward side and a short lee side. */
  float lowDune(float x) { x = fract(x); return x < 0.72 ? 0.5 - 0.5 * cos(PI * x / 0.72) : 0.5 + 0.5 * cos(PI * (x - 0.72) / 0.28); }
  float plain(vec2 p) {
    float far = length(p - vec2(0.0, -0.5));
    vec2 q = p + 0.7 * vec2(noise(p * 0.33 + 3.0), noise(p * 0.30 + 17.0));
    float h = 0.11 * lowDune(q.x * 0.30 + 0.16 * q.y + 0.25 * sin(q.y * 0.7)) + 0.012 * lowDune(q.x * 0.9 - 0.33 * q.y);
    float s = q.x * 0.085 + 0.030 * q.y + 0.22 * sin(q.y * 0.20 + 2.0) + 0.1 * sin(q.y * 0.47);
    return h * (0.45 + 0.55 * smoothstep(1.5, 5.0, far)) - 0.05 + 0.62 * smoothstep(6.0, 20.0, far) * lowDune(s) * (0.35 + 0.65 * noise(q * 0.12 + 5.0));
  }
  vec3 plainFacing(vec2 p, float e) {
    vec2 g = vec2(plain(p + vec2(e, 0.0)) - plain(p - vec2(e, 0.0)), plain(p + vec2(0.0, e)) - plain(p - vec2(0.0, e))) / (2.0 * e) * uZoom.y / uZoom.x;
    return normalize(vec3(-g.x, 1.0, -g.y));
  }
`;

/** The sky and the far dunes: they hang on the direction alone, and stay where they are however near one goes */
const AIR = /* glsl */ `
  uniform vec3 uSun;
  vec3 hazeAt(vec3 d) {
    float s = max(0.0, dot(normalize(d.xz + 1e-5), normalize(uSun.xz)));
    vec3 c = mix(vec3(0.72, 0.420, 0.330), vec3(1.75, 1.02, 0.40), 0.30 * s + 0.70 * s * s * s);
    return mix(c, vec3(0.200, 0.130, 0.245), 0.85 * smoothstep(-0.02, -0.42, d.y)); // the valleys are still in the shade
  }
  vec3 sky(vec3 d) {
    float up = max(d.y, 0.0);
    vec3 c = mix(vec3(0.105, 0.245, 0.56), vec3(0.010, 0.030, 0.130), smoothstep(0.03, 0.36, up));
    c = mix(c, vec3(0.56, 0.36, 0.43), exp(-pow(up * 19.0, 2.0)) * 0.80);
    c = mix(c, hazeAt(d), exp(-pow(up * 32.0, 1.4)));
    float near = max(0.0, dot(d, uSun));
    c += vec3(1.0, 0.50, 0.17) * (0.22 * pow(near, 12.0) + 0.55 * pow(near, 90.0));
    return c;
  }
`;

const LIGHT = /* glsl */ `
  uniform vec3 uEye;
  uniform float uLevel;   // the part of a threefold step that the magnification is past
  uniform float uFarShade; // near the crest, far heights cast no shadow, so that no level lies wholly in the dark
  uniform float uMist;    // blown sand, when one travels fast
  uniform float uPixel;   // what a pixel covers at a distance of 1
  varying vec3 vAt;

  float shadowAt(vec3 p) {
    vec2 way = normalize(uSun.xz);
    float climb = uSun.y / length(uSun.xz), clear = 1.0, t = 0.035;
    for (int i = 0; i < 16; i++) {
      vec2 q = p.xz + way * t;
      float h = max(duneOver(0, q), duneOver(1, q));
      clear = min(clear, max(0.5 + (p.y + climb * t - h + 0.012) / (0.065 * t + 0.008), uFarShade * smoothstep(0.5, 2.4, t)));
      if (clear < 0.0) break;
      t *= 1.36;
    }
    clear = clamp(clear, 0.0, 1.0);
    return clear * clear * (3.0 - 2.0 * clear);
  }
  /** Wind ripples. They belong to the sand: three sizes at a time, and as one goes nearer the next comes in. */
  vec2 ripples(vec2 q, float far, out float grain) {
    vec2 g = vec2(0.0);
    grain = 0.0;
    for (int o = 0; o < 3; o++) {
      float size = pow(3.0, float(o) - uLevel), share = clamp(1.5 - abs(float(o) - uLevel - 0.5), 0.0, 1.0);
      vec2 s = q * size * 15.0;
      float waver = noise(s * vec2(0.22, 0.5)) * 2.4 + noise(s * vec2(0.9, 1.1) + 9.0) * 0.55;
      float x = s.y * 1.25 + s.x * 0.28 + waver, wide = 0.55 / (size * 15.0);
      float seen = share * smoothstep(1.6, 6.0, wide / (far * uPixel));
      g += vec2(0.22, 0.97) * cos(x * 2.0 * PI + 0.7 * sin(x * 2.0 * PI)) * seen;
      grain += (noise(s * 5.0) - 0.5) * share;
    }
    return g;
  }
  vec3 sand(vec3 n, vec3 broad, vec2 q, float far, float rock) {
    vec3 v = normalize(uEye - vAt);
    float grain;
    vec2 r = ripples(q, far, grain);
    float gentle = smoothstep(0.50, 0.86, n.y);
    // Where it is steep, sand runs down in fine rills, and the rock shows its layers
    float rill = 0.0, layers = 0.0;
    if (rock > 0.0) {
      for (int o = 0; o < 3; o++) {
        float size = pow(3.0, float(o) - uLevel), share = clamp(1.5 - abs(float(o) - uLevel - 0.5), 0.0, 1.0);
        share *= smoothstep(1.0, 4.0, 0.030 / size / (far * uPixel));
        vec2 s = vec2(q.x + 0.10 * noise(q * size * 4.0) / size, q.y * 0.24) * size * 24.0;
        rill += (abs(noise(s) - 0.5) - abs(noise(s + vec2(0.35, 0.0)) - 0.5)) * share;
        layers += (noise(vec2(vAt.y * size * 11.0 + 1.1 * noise(q * size * 2.0), 3.0 + float(o))) - 0.5) * share;
      }
    }
    vec3 m = normalize(n + vec3(r.x, 0.0, r.y) * 0.095 * gentle + vec3(rill * 1.15, 0.0, 0.0) * rock * (1.0 - 0.7 * gentle));
    float facing = max(0.0, dot(broad, uSun));
    float lit = smoothstep(0.0, 0.10, dot(broad, uSun));
    lit *= lit > 0.0 ? shadowAt(vAt + n * 0.01) : 0.0;
    float sun = pow(max(0.0, dot(m, uSun)), 0.72) * lit;
    vec3 body = mix(vec3(0.80, 0.390, 0.165), vec3(0.72, 0.270, 0.110), rock) * (1.0 + 0.12 * grain + 0.34 * rock * layers);
    // Paler where the wind has polished it, and deep rust low down
    body *= mix(vec3(1.0), mix(vec3(0.78, 0.58, 0.60), vec3(1.05, 1.16, 1.26), smoothstep(-2.4, 1.1, vAt.y)), rock);
    vec3 light = vec3(1.84, 1.15, 0.60) * sun * mix(0.82 + 0.25 * facing, 0.46 + 0.56 * facing, rock);
    // In the shade: the blue of the sky from above, and warm light that the sand across throws back
    light += vec3(0.066, 0.132, 0.68) * (1.0 - 0.45 * sun) * (0.34 + 0.34 * m.y + 0.55 * max(0.0, dot(m, normalize(vec3(0.75, 0.45, 0.35))))) + vec3(0.150, 0.060, 0.045) * max(0.0, 0.35 - 0.45 * m.y - 0.35 * m.x + 0.25 * m.z);
    vec3 c = body * light;
    // A soft sheen where the light grazes
    float graze = pow(1.0 - max(0.0, dot(m, v)), 4.0);
    c += (vec3(0.95, 0.52, 0.27) * lit * (0.25 + sun) + vec3(0.050, 0.062, 0.125)) * graze * (0.42 - 0.30 * rock);
    return c;
  }
  vec3 through(vec3 c, float low) {
    vec3 d = vAt - uEye;
    float far = length(d);
    d /= far;
    float fog = 1.0 - exp(-pow(far * 0.024, 1.8));
    fog = max(fog, 0.72 * low);
    vec3 haze = hazeAt(d) * vec3(0.78, 0.80, 0.90);
    c = mix(c, haze, clamp(fog, 0.0, 1.0));
    return mix(c, haze * 0.9, uMist * smoothstep(1.0, 7.0, far) * 0.8);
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
  uniform vec3 uMoon;
  uniform float uMist;
  ${AIR}
  const float PI = 3.14159265;
  float hash1(float n) { return fract(sin(n * 127.1) * 43758.5453); }
  /** A row of far dunes */
  float row(float a, float seed, float wide) {
    float x = a / wide + seed, i = floor(x), best = 0.0;
    for (float k = -1.0; k <= 1.0; k++) {
      float j = i + k, top = j + 0.3 + 0.4 * hash1(j + seed), high = 0.45 + 0.55 * hash1(j * 1.7 + seed);
      float s = x - top, run = s < 0.0 ? 0.95 : 0.60;
      float h = high * (1.0 - smoothstep(0.0, run, abs(s)) * 1.0) * (1.0 - 0.12 * abs(s));
      best = max(best, h);
    }
    return best;
  }
  void main() {
    vec3 d = normalize(vFar);
    vec3 c = sky(d);
    float a = atan(d.x, -d.z), up = d.y / length(d.xz);
    for (int k = 0; k < 4; k++) {
      float f = float(k);
      float r = row(a + 0.5 * f, 11.0 + 7.3 * f, 0.34 - 0.055 * f);
      float top = (0.046 - 0.009 * f) * r - 0.005 - 0.006 * f;
      float in_ = smoothstep(0.0009, -0.0009, up - top);
      vec3 haze = hazeAt(d);
      vec3 body = haze * vec3(0.62, 0.58, 0.82);
      c = mix(c, mix(body, haze, 0.72 - 0.15 * f + 0.25 * smoothstep(0.0, 0.05, top - up)), in_);
    }
    c = mix(c, hazeAt(d) * vec3(0.78, 0.80, 0.90), smoothstep(0.002, -0.03, up));
    // The thin moon
    vec3 side = normalize(cross(uMoon, vec3(0.0, 1.0, 0.0))), over = cross(side, uMoon);
    vec2 m = vec2(dot(d, side), dot(d, over)) / 0.0155;
    if (dot(d, uMoon) > 0.9 && dot(m, m) < 4.0) {
      float e = fwidth(m.x) * 1.2, r = length(m);
      float disc = smoothstep(1.0 + e, 1.0 - e, r), dark = smoothstep(0.985 - e, 0.985 + e, length(m - vec2(0.30, 0.24)));
      c += disc * (vec3(2.6, 2.3, 1.9) * dark + vec3(0.012, 0.014, 0.024)) + vec3(0.05, 0.05, 0.06) * exp(-r * 1.8);
    }
    vec3 star = normalize(vec3(-0.33, 0.118, -0.90));
    c += vec3(0.85, 0.88, 1.0) * exp(-pow(length(d - star) / 0.0011, 2.0)) * 5.0;
    c = mix(c, hazeAt(d) * 0.85, uMist * 0.55 * smoothstep(0.35, 0.0, up));
    gl_FragColor = vec4(c, 1.0);
  }
`;

export const DUNE_VERTEX = /* glsl */ `
  uniform int uWhich;
  uniform vec4 uSpread;     // how far the net of points reaches along the crest to both sides, and how it crowds to the middle
  uniform vec3 uReach;      // the same away from the crest
  varying vec2 vPlace;
  varying vec2 vMap;
  varying float vFoot;
  varying vec3 vAt;
  ${LAND}
  void main() {
    float t = position.x, r = position.y;
    float u = t < 0.0 ? -uSpread.x * sinh(-t * uSpread.z) / sinh(uSpread.z) : uSpread.y * sinh(t * uSpread.w) / sinh(uSpread.w);
    float w = sign(r) * uReach.x * (exp(uReach.y * abs(r)) - 1.0) / (exp(uReach.y) - 1.0);
    vPlace = vec2(u, w);
    float h = land(uWhich, u, w, uMany[uWhich].x);
    vec2 q = vec2(u, w + bend(uWhich, u)), e = uTurn[uWhich];
    vAt = uHome[uWhich] + vec3(q.x * e.x - q.y * e.y, h, q.x * e.y + q.y * e.x);
    // The feet run out into the sand of the plain
    vMap = uGround.xy + vAt.xz / uZoom.x;
    vFoot = 1.0;
    if (uGround.w > 0.0) {
      float p = (plain(vMap) - uGround.z) * uZoom.y, soft = 0.30 * uZoom.y;
      vFoot = clamp(0.5 + 0.5 * (vAt.y - p) / soft, 0.0, 1.0);
      float joined = mix(p - 0.012, vAt.y, vFoot) + soft * vFoot * (1.0 - vFoot);
      vAt.y = mix(vAt.y, joined, uGround.w);
      vFoot = mix(1.0, vFoot, uGround.w);
    }
    gl_Position = projectionMatrix * viewMatrix * vec4(vAt, 1.0);
  }
`;
export const DUNE_FRAGMENT = /* glsl */ `
  uniform int uWhich;
  uniform float uRock;
  uniform float uSlide;     // how far one has gone along the crest, so that the ripples stay in the sand
  varying vec2 vPlace;
  varying vec2 vMap;
  varying float vFoot;
  ${LAND}${AIR}${LIGHT}
  vec3 facing(vec2 g) {
    float along = g.x - g.y * bendSlope(uWhich, vPlace.x);
    vec2 e = uTurn[uWhich];
    return normalize(vec3(-(along * e.x - g.y * e.y), 1.0, -(along * e.y + g.y * e.x)));
  }
  void main() {
    float far = distance(uEye, vAt), pixel = far * uPixel;
    vec3 n = facing(rises(uWhich, vPlace.x, vPlace.y, pixel * 3.0));
    vec3 broad = facing(rises(uWhich, vPlace.x, vPlace.y, pixel * 6.0));
    if (vFoot < 0.99) {
      vec3 flat_ = plainFacing(vMap, 0.02);
      n = normalize(mix(flat_, n, vFoot));
      broad = normalize(mix(flat_, broad, vFoot));
    }
    vec3 c = sand(n, broad, vPlace + vec2(uSlide, 0.0), far, uRock * vFoot);
    float low = (1.0 - smoothstep(-6.5, -1.5, vAt.y)) * smoothstep(1.0, 3.0, uZoom.x);
    gl_FragColor = vec4(through(c, low), 1.0);
  }
`;

export const PLAIN_VERTEX = /* glsl */ `
  varying vec2 vMap;
  varying vec3 vAt;
  ${LAND}
  void main() {
    vec2 p = sign(position.xy) * 70.0 * sinh(abs(position.xy) * 4.0) / sinh(4.0);
    vMap = uGround.xy + p / uZoom.x;
    vAt = vec3(p.x, (plain(vMap) - uGround.z) * uZoom.y, p.y);
    gl_Position = projectionMatrix * viewMatrix * vec4(vAt, 1.0);
  }
`;
export const PLAIN_FRAGMENT = /* glsl */ `
  varying vec2 vMap;
  ${LAND}${AIR}${LIGHT}
  void main() {
    float far = distance(uEye, vAt), e = 0.012 + 0.002 * far;
    vec3 n = plainFacing(vMap, e);
    gl_FragColor = vec4(through(sand(n, n, vAt.xz, far, 0.0), 0.0), 1.0);
  }
`;

/** Grains that the wind takes off the crest */
export const GRAIN_VERTEX = /* glsl */ `
  uniform int uWhich;
  uniform float uTime;
  uniform float uBlow;
  uniform float uSharp;
  uniform vec3 uEye;
  varying float vLit;
  varying vec3 vAt;
  ${LAND}
  void main() {
    vec3 own = position; // three numbers between 0 and 1
    float turn = uTime * (0.22 + 0.16 * own.y) + own.z * 7.0, age = fract(turn), again = floor(turn);
    float u = mix(max(uEnds[uWhich].x * 0.92, -5.5), min(uEnds[uWhich].y * 0.92, 5.5), fract(own.x + again * 0.618034));
    float gust = smoothstep(0.45, 0.80, noise(vec2(u * 1.1 - again * 0.3, uTime * 0.10 + 4.0)));
    vec2 q = vec2(u, bend(uWhich, u)), e = uTurn[uWhich];
    vAt = uHome[uWhich] + vec3(q.x * e.x - q.y * e.y, land(uWhich, u, 0.0, uMany[uWhich].x), q.x * e.y + q.y * e.x);
    float away = age * (0.35 + 0.65 * own.y);
    vAt += vec3(0.95, 0.06, -0.12) * away + vec3(0.0, 0.16 * own.z - 0.02, 0.10 * (own.y - 0.5)) * sqrt(age) + 0.05 * age * vec3(0.0, sin(u * 9.0 + uTime * 2.0), 0.0);
    float far = distance(vAt, uEye);
    vLit = gust * uBlow * smoothstep(0.0, 0.03, age) * pow(1.0 - age, 1.5) * (0.35 + 0.65 * own.z);
    gl_Position = vLit < 0.004 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * viewMatrix * vec4(vAt, 1.0);
    gl_PointSize = uSharp * clamp(9.0 / far, 1.0, 2.6);
  }
`;
export const GRAIN_FRAGMENT = /* glsl */ `
  varying float vLit;
  void main() {
    float r = length(gl_PointCoord - 0.5) * 2.0;
    gl_FragColor = vec4(vec3(1.5, 0.86, 0.42) * vLit * smoothstep(1.0, 0.2, r), 0.0);
  }
`;

/** A straight rule of light between two places on the screen, or a bead where they are the same */
export const RULE_VERTEX = /* glsl */ `
  uniform vec4 uFromTo; // pixels from the lower left corner
  uniform vec2 uPixels;
  uniform float uWide;
  varying vec2 vPixel;
  void main() {
    vec2 a = uFromTo.xy, b = uFromTo.zw, d = b - a;
    d = length(d) > 0.01 ? normalize(d) : vec2(1.0, 0.0);
    float room = uWide * 12.0;
    vPixel = mix(a - d * room, b + d * room, position.x * 0.5 + 0.5) + vec2(-d.y, d.x) * position.y * room;
    gl_Position = vec4(vPixel / uPixels * 2.0 - 1.0, 0.0, 1.0);
  }
`;
export const RULE_FRAGMENT = /* glsl */ `
  uniform vec4 uFromTo;
  uniform float uWide;
  uniform vec4 uInk;
  varying vec2 vPixel;
  void main() {
    vec2 ab = uFromTo.zw - uFromTo.xy, p = vPixel - uFromTo.xy;
    float t = clamp(dot(p, ab) / max(dot(ab, ab), 1e-4), 0.0, 1.0), r = length(p - ab * t) / uWide;
    float core = smoothstep(1.35, 0.55, r), halo = exp(-r * 0.62);
    gl_FragColor = vec4(uInk.rgb * (core * 1.2 + halo * 0.20) * uInk.a, core * 0.85 * uInk.a);
  }
`;
