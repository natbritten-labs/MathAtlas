import { CURVE } from '@/lib/goldbach/sky';

/**
 * The world: the lake is the plane y = 0, which is also the height of a number with no ways at all. x runs along the comet from its
 * head, and z towards the viewer. The mountains, the sky and the far shore are so far off that they do not move when the viewer does.
 * Everything is drawn twice, once upside down for the lake: uMirror is then −1.
 */

const FAR = /* glsl */ `
  const float PI = 3.14159265;
  const float CROWD = 0.6;  // the ridge in front of the opening picture gets more of the painting than the one behind it
  const float TALL = 0.34;  // slope up to the top of the painting
  vec2 landAt(vec3 d) { float a = atan(d.x, -d.z); return vec2((a + CROWD * sin(a + 0.45)) / (2.0 * PI) + 0.5, d.y / max(length(d.xz), 1e-4) / TALL); }
`;

const NOISE = /* glsl */ `
  float hash2(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  /** Value and slope */
  vec3 noised(vec2 p) {
    vec2 i = floor(p), f = fract(p), u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0), du = 30.0 * f * f * (f * (f - 2.0) + 1.0);
    float a = hash2(i), b = hash2(i + vec2(1, 0)), c = hash2(i + vec2(0, 1)), d = hash2(i + vec2(1, 1));
    return vec3(a + (b - a) * u.x + (c - a) * u.y + (a - b - c + d) * u.x * u.y, du * (vec2(b - a, c - a) + (a - b - c + d) * u.yx));
  }
`;

export const SCREEN = /* glsl */ `
  varying vec3 vFar;
  uniform mat4 uUnproject;
  void main() {
    vec4 far = uUnproject * vec4(position.xy, 1.0, 1.0);
    vFar = far.xyz / far.w;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

/** The mountains round the lake, painted once: colour, and how much of the sky they cover */
export const LAND_VERTEX = /* glsl */ `
  varying vec2 vAt;
  void main() { vAt = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;
export const LAND_FRAGMENT = /* glsl */ `
  varying vec2 vAt;
  ${FAR}${NOISE}
  const mat2 ROT = mat2(0.8, 0.6, -0.6, 0.8);
  float crest(float a) { // where the high ground is
    return 0.40 + 0.30 * smoothstep(0.15, 0.9, a) * smoothstep(2.2, 1.0, a) + 0.26 * exp(-pow((a + 1.10) / 0.24, 2.0)) - 0.21 * exp(-pow((a + 0.40) / 0.44, 2.0)) + 0.07 * sin(a * 3.0 + 1.0);
  }
  float land(vec2 p, int fine) {
    float r = length(p), a = atan(p.x, -p.y);
    vec2 q = p * 1.35 + 21.7, slope = vec2(0.0);
    float sum = 0.0, amp = 0.5, weight = 1.0;
    for (int i = 0; i < 12; i++) {
      if (i >= fine) break;
      vec3 n = noised(q);
      float ridge = 1.0 - abs(2.0 * n.x - 1.0);
      ridge *= ridge;
      slope += n.yz * amp * 0.55;
      sum += amp * ridge * weight / (1.0 + 0.8 * dot(slope, slope));
      weight = clamp(ridge * 1.7, 0.0, 1.0);
      amp *= 0.49;
      q = ROT * q * 2.03;
    }
    return smoothstep(1.02, 2.5, r) * crest(a) * (sum * 1.42 - 0.13) + 0.02 * smoothstep(1.0, 1.1, r);
  }
  void main() {
    float s = (vAt.x - 0.5) * 2.0 * PI, a = s;
    for (int i = 0; i < 6; i++) a -= (a + CROWD * sin(a + 0.45) - s) / (1.0 + CROWD * cos(a + 0.45) + 0.05);
    vec2 way = vec2(sin(a), -cos(a));
    float slope = vAt.y * TALL, eye = 0.006;
    float r = 1.0, last = 1.0;
    bool hit = false;
    for (int i = 0; i < 420; i++) {
      float gap = eye + slope * r - land(way * r, 9);
      if (gap < 0.0) { hit = true; break; }
      last = r;
      r += max(0.0020 * r, 0.30 * gap);
      if (r > 6.5) break;
    }
    vec4 c = vec4(0.0);
    if (hit) {
      for (int i = 0; i < 7; i++) { float m = 0.5 * (last + r); if (eye + slope * m - land(way * m, 9) < 0.0) r = m; else last = m; }
      vec2 p = way * r, e = vec2(0.0016 * r, 0.0);
      float h = land(p, 12);
      vec3 n = normalize(vec3(land(p - e.xy, 12) - land(p + e.xy, 12), 2.0 * e.x, land(p - e.yx, 12) - land(p + e.yx, 12)));
      vec2 wide = e * 9.0;
      float hollow = clamp(0.5 + (h - 0.25 * (land(p + wide.xy, 8) + land(p - wide.xy, 8) + land(p + wide.yx, 8) + land(p - wide.yx, 8))) / (wide.x * 0.9), 0.0, 1.0);
      // Snow lies by the broad shape of the slope, not by every stone, so that it keeps to whole fields
      vec2 e2 = vec2(0.0065 * r, 0.0);
      vec3 broad = normalize(vec3(land(p - e2.xy, 7) - land(p + e2.xy, 7), 2.0 * e2.x, land(p - e2.yx, 7) - land(p + e2.yx, 7)));
      float edge = noised(p * 9.0).x - 0.5;
      float snow = smoothstep(0.545, 0.590, broad.y + 0.06 * edge + 0.30 * (h - 0.12) + 0.30 * (n.y - broad.y) - 0.22 * (hollow - 0.5)) * smoothstep(0.03, 0.09, h + 0.03 * edge);
      vec3 calm = normalize(mix(n, broad, 0.38));
      // Cool light from the open sky on the right, and on the left sides the last alpenglow
      float cool = max(0.0, dot(calm, normalize(vec3(0.62, 0.50, 0.60)))), glow = max(0.0, dot(calm, normalize(vec3(-0.86, 0.22, 0.30))));
      float west = 0.04 + 0.96 * exp(-(a + 0.5) * (a + 0.5) * 0.9);
      vec3 rock = vec3(0.0032, 0.0046, 0.0098) * (0.5 + n.y) + vec3(0.007, 0.011, 0.024) * max(0.0, dot(n, normalize(vec3(0.62, 0.50, 0.60)))) + vec3(0.055, 0.016, 0.014) * glow * glow * west;
      vec3 white = vec3(0.0095, 0.0200, 0.056) * (0.45 + 0.55 * calm.y) + vec3(0.034, 0.066, 0.145) * cool * cool + vec3(0.42, 0.105, 0.085) * pow(glow, 2.6) * west;
      c.rgb = mix(rock, white, snow) * mix(0.34, 1.0, hollow);
      float mist = 1.0 - exp(-max(0.0, r - 2.2) * 0.10);
      c.rgb = mix(c.rgb, vec3(0.008, 0.020, 0.058), mist);
      c.rgb = mix(vec3(0.0024, 0.0040, 0.0082), c.rgb, smoothstep(0.022, 0.075, h)); // dark woods at the foot
      c.a = 1.0;
    }
    // Firs along the shore
    float firs = 0.0;
    for (int k = 0; k < 3; k++) {
      float cell = a * (330.0 + 90.0 * float(k)) + 17.0 * float(k), i = floor(cell), f = fract(cell) - 0.5;
      float grow = noised(vec2(a * 9.0 + 5.0, float(k))).x;
      float high = (0.0022 + 0.0125 * grow * grow) * (0.45 + 0.85 * hash2(vec2(i, float(k) + 3.0)));
      float up = slope / high;
      float half_ = 0.46 * (1.0 - up) * (0.72 + 0.28 * abs(fract(up * 6.0) * 2.0 - 1.0));
      firs = max(firs, step(up, 1.0) * smoothstep(half_ + 0.10, half_ - 0.10, abs(f + 0.12 * (hash2(vec2(i, 9.0)) - 0.5))));
    }
    firs = max(firs, smoothstep(0.0014, 0.0008, slope));
    c.rgb = mix(c.rgb, vec3(0.0010, 0.0017, 0.0036), firs);
    c.a = max(c.a, firs);
    gl_FragColor = vec4(sqrt(clamp(c.rgb * 3.0, 0.0, 1.0)), c.a);
  }
`;

export const SKY_FRAGMENT = /* glsl */ `
  varying vec3 vFar;
  uniform sampler2D uLand;
  uniform sampler2D uLake; // the world upside down
  uniform float uMirror;
  uniform float uTime;
  uniform float uSeen;     // the painting of the mountains is ready
  uniform vec3 uEye;
  uniform vec2 uPixels;
  uniform float uSlope;    // of the top of the picture, seen from its middle
  uniform vec4 uRings[4];  // where the lake was touched, when, and how wide the ripples are
  ${FAR}${NOISE}
  /** Deep blue overhead, turquoise lower down, and embers where the sun has gone */
  vec3 air(vec3 d) {
    float up = max(d.y, 0.0), a = atan(d.x, -d.z) + 0.46;
    a -= 2.0 * PI * floor(a / (2.0 * PI) + 0.5);
    float west = exp(-a * a * 1.15);
    vec3 c = mix(vec3(0.0030, 0.0165, 0.062), vec3(0.0009, 0.0030, 0.0150), smoothstep(0.0, 0.50, up));
    c += vec3(0.001, 0.050, 0.110) * exp(-up * 6.0) * (0.15 + 0.85 * west);
    c += vec3(0.42, 0.085, 0.080) * exp(-up * 15.0) * west * west;
    c += vec3(2.3, 0.62, 0.040) * exp(-up * 25.0) * pow(west, 3.0);
    return c;
  }
  float box(vec2 p, vec2 b, float soft) { vec2 d = abs(p) - b; return 1.0 - smoothstep(-soft, soft, max(d.x, d.y)); }
  /** One small house on the far shore with a lamp in its window */
  vec4 hut(vec3 d) {
    float a = atan(d.x, -d.z) + 0.085, up = d.y / length(d.xz);
    if (abs(a) > 0.03 || up > 0.03) return vec4(0.0);
    vec2 p = vec2(a, up - 0.0016) * 1000.0;
    float s = 0.9;
    float body = box(p - vec2(0.0, 2.6), vec2(6.0, 2.8), s);
    float roof = 1.0 - smoothstep(-s, s, max(abs(p.x) * 0.72 + p.y - 10.8, 4.9 - p.y));
    float flue = box(p - vec2(3.6, 9.4), vec2(0.7, 2.2), s);
    float solid = max(body, max(roof, flue));
    float lamp = box(p - vec2(-2.4, 2.9), vec2(1.15, 1.35), 0.6) + box(p - vec2(2.3, 2.9), vec2(1.15, 1.35), 0.6);
    vec3 c = vec3(0.0014, 0.0020, 0.0040) + vec3(0.030, 0.045, 0.085) * roof * smoothstep(5.0, 9.5, p.y) + vec3(2.6, 1.15, 0.30) * lamp;
    return vec4(c, solid);
  }
  vec3 heaven(vec3 d) {
    vec3 c = air(d);
    vec2 at = landAt(d);
    if (at.y < 1.0) {
      vec4 land = texture2D(uLand, at);
      c = mix(c, land.rgb * land.rgb / 3.0, land.a * uSeen);
      vec4 h = hut(d);
      c = mix(c, h.rgb, h.a * uSeen);
      vec2 g = vec2(atan(d.x, -d.z) + 0.085, d.y - 0.004);
      c += vec3(0.10, 0.040, 0.010) * exp(-dot(g, g) * 9000.0) * uSeen;
    }
    return c;
  }
  void main() {
    vec3 d = normalize(vFar);
    if (uMirror < 0.0) { gl_FragColor = vec4(d.y < 0.012 ? heaven(vec3(d.x, max(-d.y, 0.0), d.z)) : vec3(0.0), 1.0); return; }
    if (d.y > 0.0) { gl_FragColor = vec4(heaven(d), 1.0); return; }

    // The lake. Its waves are as small as the viewer is near, so the head of the comet floats on still water too.
    float far = uEye.y / max(-d.y, 1e-4);
    vec2 p = uEye.xz + d.xz * far;
    vec2 tilt = vec2(0.0);
    float base = log2(max(far, 1e-3) * 0.012), whole = floor(base);
    for (int k = 0; k < 4; k++) {
      float o = whole + float(k), size = exp2(o);
      float share = smoothstep(0.0, 1.0, o - base + 1.0) * smoothstep(4.0, 2.0, o - base);
      vec2 q = p / size + vec2(0.31, 0.17) * uTime * (0.55 + 0.1 * float(k)) + o * 7.3;
      tilt += (noised(q * vec2(0.55, 1.0)).yz + 0.6 * noised(q * vec2(1.2, 1.9) - uTime * 0.21).yz) * share;
    }
    float breeze = smoothstep(0.35, 0.75, noised(vec2(p.x * 0.35, p.y) / (0.5 * uEye.y + 1e-3) * 0.05 + uTime * 0.01).x);
    tilt *= mix(0.0016, 0.0046, breeze);
    float glint = 0.0;
    for (int k = 0; k < 4; k++) {
      vec4 ring = uRings[k];
      float age = uTime - ring.z;
      if (ring.w <= 0.0 || age > 7.0) continue;
      vec2 v = p - ring.xy;
      float r = length(v) / ring.w, front = age * 1.5;
      float wave = sin((r - front) * 7.5) * exp(-pow((r - front * 0.62) / (0.35 + front * 0.36), 2.0)) * exp(-age * 0.55) * smoothstep(0.0, 0.15, age);
      tilt += v / max(length(v), 1e-5) * wave * 0.045;
      glint += abs(wave);
    }
    vec2 across = normalize(vec2(-d.z, d.x) + 1e-6), ahead = normalize(d.xz + 1e-6);
    vec2 shift = vec2(dot(tilt, across) * 0.8, dot(tilt, ahead) * 2.0) / uSlope * 0.5;
    vec2 uv = gl_FragCoord.xy / uPixels;
    vec3 c = vec3(0.0);
    float smear = 0.0030 + 0.0045 * breeze; // waves too small to draw pull the lights out downwards
    float jitter = hash2(gl_FragCoord.xy) - 0.5;
    for (int k = 0; k < 6; k++) {
      float t = (float(k) + jitter - 2.5) / 2.5;
      c += texture2D(uLake, clamp(uv + shift + vec2(0.0, t * smear), 0.001, 0.999)).rgb * (1.0 - 0.6 * t * t);
    }
    c /= 4.32;
    float steep = -d.y;
    float shine = 0.10 + 0.80 * pow(1.0 - clamp(steep + tilt.x * 2.0, 0.0, 1.0), 4.5);
    c = c * shine + vec3(0.0006, 0.0022, 0.0062) * (0.4 + steep * 2.0);
    c += vec3(0.05, 0.10, 0.17) * glint * 0.20;
    // A little mist where the lake meets the shore
    c += vec3(0.010, 0.020, 0.036) * exp(-steep * 150.0);
    gl_FragColor = vec4(c, 1.0);
  }
`;

export const STAR_VERTEX = /* glsl */ `
  attribute vec4 aStar; // brightness, warmth, its own time, size
  uniform mat4 uTurnOnly;
  uniform sampler2D uLand;
  uniform float uMirror;
  uniform float uSharp;
  uniform float uTime;
  uniform float uSeen;
  varying vec3 vLight;
  ${FAR}
  void main() {
    vec4 c = uTurnOnly * vec4(position.x, position.y * uMirror, position.z, 1.0);
    vec2 at = landAt(position);
    float hidden = at.y < 1.0 ? textureLod(uLand, at, 0.0).a * uSeen : 0.0;
    float low = exp(-position.y * 7.0);
    float twinkle = 1.0 + (0.10 + 0.40 * low) * sin(uTime * (2.0 + 3.0 * aStar.z) + aStar.z * 60.0);
    vLight = mix(vec3(0.62, 0.78, 1.0), vec3(1.0, 0.72, 0.46), aStar.y) * aStar.x * twinkle * (1.0 - 0.8 * low);
    gl_Position = hidden > 0.3 ? vec4(2.0, 2.0, 2.0, 1.0) : vec4(c.xy, 0.0, c.w);
    gl_PointSize = aStar.w * uSharp;
  }
`;
export const STAR_FRAGMENT = /* glsl */ `
  varying vec3 vLight;
  void main() {
    float r = length(gl_PointCoord - 0.5) * 2.0;
    gl_FragColor = vec4(vLight * (exp(-r * r * 7.0) + 0.05 * max(0.0, 1.0 - r)), 0.0);
  }
`;

/** Where a grain is and what colour it has. Both come from the counts: the texture holds what lib/goldbach/sky.ts worked out. */
const GRAIN = /* glsl */ `
  ${NOISE}
  uniform highp sampler2D uGrains;
  uniform float uMirror;
  uniform float uPixel;  // pixels that something 1 wide fills at a distance of 1
  uniform float uLeast;
  uniform float uWide;   // of a grain
  uniform float uHue;    // from the pale light of the whole comet to the colours of the bands
  uniform vec4 uBand;    // lit: 3, 5, 7, and how much the rest is dimmed
  uniform float uEnd;    // how far along the last grain is
  uniform float uGain;
  uniform float uTime;
  uniform float uBody;   // how far grains may stray from the curve of the tail
  vec4 grain(int i) {
    vec4 g = texelFetch(uGrains, ivec2(i & 1023, i >> 10), 0);
    float curve = ${CURVE} * g.x * g.x;
    g.z = curve + (g.z - curve) * uBody;
    return g;
  }
  vec3 light(vec4 g) {
    int kind = int(g.w);
    float own = fract(g.w) / 0.98;
    bool three = (kind & 1) > 0, five = (kind & 2) > 0, seven = (kind & 4) > 0;
    vec3 c = three ? (five ? vec3(1.0, 0.30, 0.17) : vec3(1.0, 0.56, 0.13)) : (five ? vec3(0.40, 0.86, 1.0) : vec3(0.10, 0.36, 1.0));
    if (seven) c = mix(c, vec3(1.0, 0.96, 0.90), 0.16);
    float grey = dot(c, vec3(0.30, 0.55, 0.15));
    c = mix(mix(vec3(0.80, 0.92, 1.0) * grey * 1.25, c, 0.38), c, uHue);
    float lit = max(max(uBand.x * float(three), uBand.y * float(five)), uBand.z * float(seven));
    c *= mix(1.0, lit > 0.5 ? 1.35 : 0.045, uBand.w);
    float along = g.x / uEnd;
    // Streamers: long brighter and darker stretches inside every band
    float level = log(max(g.y, 1e-3)) - 1.36 * log(g.x);
    float stream = noised(vec2(log(g.x) * 7.0, level * 26.0)).x * 0.65 + noised(vec2(log(g.x) * 19.0 + 4.0, level * 60.0)).x * 0.35;
    c *= mix(1.0, 0.12 + 2.7 * stream * stream, smoothstep(3.0, 14.0, g.x));
    // Towards its end the tail thins out to separate grains
    float thin = smoothstep(0.55, 0.97, along);
    c *= mix(1.0, 3.6 * pow(own, 6.0), thin);
    // and every streamer ends in its own place, so that the last number counted does not draw an edge across the sky
    float reach = 0.66 + 0.34 * fract(own * 57.0) * (0.55 + 0.45 * noised(vec2(3.0, level * 14.0)).x);
    c *= 1.0 - (0.97 + 0.03 * smoothstep(0.75, 0.97, along)) * smoothstep(reach - 0.10, reach, along);
    c *= (0.50 + 2.6 * pow(own, 9.0)) * pow(clamp(along, 0.02, 1.0), -0.16);
    return c * (1.0 + 0.35 * own * sin(uTime * (0.7 + own * 1.6) + own * 50.0));
  }
`;
export const GRAIN_VERTEX = /* glsl */ `
  ${GRAIN}
  uniform mat4 uBefore;  // the view one picture ago, to see how fast a grain passes
  uniform vec2 uPixels;
  uniform float uRush;
  uniform float uComa;   // from far off, the smallest numbers glow together round the head
  uniform float uSpan;   // how much of the comet is being looked at
  varying vec3 vLight;
  varying float vSize;
  void main() {
    vec4 g = grain(gl_VertexID);
    vec4 world = vec4(g.x, g.y * uMirror, g.z, 1.0);
    vec4 view = viewMatrix * world;
    gl_Position = projectionMatrix * view;
    float dist = max(-view.z, 1e-4);
    float own = fract(g.w);
    float size = uWide * (0.82 + 0.5 * own) * uPixel / dist;
    size *= 1.0 + 0.7 * smoothstep(5.0, 14.0, size); // room for a halo, once there is one to see
    float least = uLeast * (1.0 + 0.9 * pow(own, 8.0)), coma = uComa * exp(-g.x * 0.6) * (0.3 + 0.7 * own);
    float shown = clamp(size, least * (1.0 + 11.0 * coma), mix(110.0, 24.0, uRush));
    float dim = pow(min(1.0, size / uLeast), 0.72) / (1.0 + 26.0 * coma);
    dim *= smoothstep(0.0, 1.0, dist / (uWide * 22.0) - 0.4); // do not fly into the viewer's eye
    float beyond = max(0.0, dist / uSpan - 1.5) / 2.6;
    dim /= 1.0 + beyond * beyond; // what lies far behind would only be a glare
    if (uRush > 0.0) {
      vec4 was = uBefore * world;
      float move = length((gl_Position.xy / gl_Position.w - was.xy / max(was.w, 1e-4)) * uPixels * 0.5);
      dim /= 1.0 + uRush * move / shown;
    }
    vLight = light(g) * dim * uGain;
    vSize = shown;
    gl_PointSize = shown;
    if (max(vLight.r, vLight.b) < 0.0006) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  }
`;
export const GRAIN_FRAGMENT = /* glsl */ `
  varying vec3 vLight;
  varying float vSize;
  void main() {
    float r = length(gl_PointCoord - 0.5) * 2.0;
    if (r > 1.0) discard;
    float soft = exp(-r * r * 2.6);
    // Close to, a grain is a jewel: a bright point, a fine halo, and a glint
    vec2 q = abs(gl_PointCoord - 0.5) * 2.0;
    float edge = (1.0 - r) * (1.0 - r);
    float glint = (exp(-q.x * 30.0 - q.y * 5.0) + exp(-q.y * 30.0 - q.x * 5.0)) * edge;
    float jewel = 0.95 * exp(-r * r * 26.0) + 0.30 * edge * edge + 0.35 * glint;
    float big = smoothstep(6.0, 16.0, vSize);
    vec3 c = vLight * mix(soft, jewel, big);
    c += dot(vLight, vec3(0.33)) * exp(-r * r * 170.0) * big * 3.0;
    gl_FragColor = vec4(c, 0.0);
  }
`;
/** Grains that pass quickly leave a fine stroke, as they would on film */
export const STROKE_VERTEX = /* glsl */ `
  ${GRAIN}
  uniform mat4 uBefore;
  uniform vec2 uPixels;
  uniform float uRush;
  varying vec3 vLight;
  void main() {
    vec4 g = grain(gl_VertexID >> 1);
    vec4 world = vec4(g.x, g.y * uMirror, g.z, 1.0);
    vec4 now = projectionMatrix * viewMatrix * world, was = uBefore * world;
    float move = length((now.xy / max(now.w, 1e-4) - was.xy / max(was.w, 1e-4)) * uPixels * 0.5);
    float size = uWide * uPixel / max(now.w, 1e-4);
    float near = smoothstep(0.0, 1.0, now.w / (uWide * 22.0) - 0.4);
    vLight = light(g) * uGain * uRush * near * min(1.4, size * 0.55) / (1.0 + move * 0.05) * smoothstep(1.5, 4.0, move);
    gl_Position = (gl_VertexID & 1) > 0 ? mix(now, was, 0.9) : now;
    if (now.w < 0.0 || was.w < 0.0 || max(vLight.r, vLight.b) < 0.002) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  }
`;
export const PLAIN_FRAGMENT = /* glsl */ `
  varying vec3 vLight;
  void main() { gl_FragColor = vec4(vLight, 0.0); }
`;

/** Single lights: a chosen grain, the primes on the water, and the glow round the head */
export const BEAD_VERTEX = /* glsl */ `
  attribute vec4 aGlow; // colour, and how many pixels wide
  uniform float uMirror;
  uniform float uSharp;
  varying vec3 vLight;
  void main() {
    gl_Position = projectionMatrix * viewMatrix * vec4(position.x, position.y * uMirror, position.z, 1.0);
    gl_PointSize = aGlow.w * uSharp;
    vLight = aGlow.rgb;
  }
`;
export const BEAD_FRAGMENT = /* glsl */ `
  varying vec3 vLight;
  void main() {
    float r = length(gl_PointCoord - 0.5) * 2.0;
    float fall = max(0.0, 1.0 - r);
    gl_FragColor = vec4(vLight * (exp(-r * r * 190.0) * 1.8 + 0.12 * exp(-r * r * 24.0) + 0.026 * fall * fall), 0.0);
  }
`;
export const THREAD_VERTEX = /* glsl */ `
  attribute vec3 aNext;
  attribute float aSide;
  attribute vec3 aLight;
  uniform float uMirror;
  uniform float uSharp;
  uniform vec2 uPixels;
  varying vec3 vLight;
  varying float vSide;
  void main() {
    vec3 up = vec3(1.0, uMirror, 1.0);
    vec4 a = projectionMatrix * viewMatrix * vec4(position * up, 1.0), b = projectionMatrix * viewMatrix * vec4(aNext * up, 1.0);
    vec2 d = (b.xy / b.w - a.xy / a.w) * uPixels;
    d = length(d) > 1e-4 ? normalize(d) : vec2(1.0, 0.0);
    a.xy += vec2(-d.y, d.x) * aSide * uSharp * 4.0 / uPixels * a.w;
    vSide = aSide;
    vLight = aLight;
    gl_Position = a;
  }
`;
export const THREAD_FRAGMENT = /* glsl */ `
  varying vec3 vLight;
  varying float vSide;
  void main() {
    float x = abs(vSide);
    gl_FragColor = vec4(vLight * (smoothstep(0.42, 0.18, x) + 0.10 * (1.0 - x) * (1.0 - x)), 0.0);
  }
`;
