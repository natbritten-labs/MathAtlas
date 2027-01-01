/** At most this many fruits lie on the ledge, and this many clouds of dust cast a shadow */
export const BALLS = 5;
export const VEILS = 8;

/** Steady noise, made from whole numbers so that it looks the same on every device */
const NOISE = /* glsl */ `
  float hash(vec3 p) {
    uvec3 q = uvec3(ivec3(floor(p))) * uvec3(1597334673u, 3812015801u, 2798796415u);
    uint n = (q.x ^ q.y ^ q.z) * 1597334673u;
    n ^= n >> 15;
    return float(n * 2798796415u >> 8) / 16777216.0;
  }
  float noise(vec3 p) {
    vec3 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
      mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
  }
`;

/** The one window, what stands in its light, and the colour of the skin. Shared by stone, fruit, dust and leaf. */
const LIGHT = /* glsl */ `
  #define BALLS ${BALLS}
  #define VEILS ${VEILS}
  uniform vec4 uBall[BALLS]; // centre, and how solid it is
  uniform vec4 uVeil[VEILS]; // centre, and how much light it stops
  uniform vec3 uSun, uSunU, uSunV;
  uniform vec4 uPane; // middle and half size of the light that falls through the window
  uniform vec3 uEye;
  const vec3 DAY = vec3(1.72, 1.40, 0.98);
  const vec3 KNOT = vec3(0.3010, 0.7225, 0.6225); // where the stalk was

  float pane(float x, float half_, float soft) { return smoothstep(-half_ - soft, -half_ + soft, x) * (1.0 - smoothstep(half_ - soft, half_ + soft, x)); }
  float window(vec3 p, float soft) {
    vec2 w = vec2(dot(p, uSunU), dot(p, uSunV)) - uPane.xy;
    return pane(w.x, uPane.z, soft) * pane(w.y, uPane.w, soft);
  }
  float past(vec3 p, vec3 c, float soft) {
    vec3 o = c - p;
    float t = dot(o, uSun);
    float k = soft + 0.055 * max(t, 0.0);
    return mix(1.0, smoothstep(1.0 - k, 1.0 + k, length(o - uSun * t)), smoothstep(-0.2, 0.5, t));
  }
  /** Light that reaches p from the window, past the other fruits and the dust */
  float daylight(vec3 p, int self) {
    float l = window(p, 0.32);
    for (int i = 0; i < BALLS; i++) if (i != self && uBall[i].w > 0.01) l *= 1.0 - uBall[i].w * (1.0 - past(p, uBall[i].xyz, 0.03));
    return l;
  }
  float throughDust(vec3 p) {
    float l = 1.0;
    for (int i = 0; i < VEILS; i++) if (uVeil[i].w > 0.01) l *= 1.0 - uVeil[i].w * (1.0 - past(p, uVeil[i].xyz, 0.12));
    return l;
  }
  vec3 skin(vec3 q) {
    float m = 0.62 * noise(q * 1.9 + 7.0) + 0.38 * noise(q * 4.7);
    float k = dot(q, KNOT);
    vec3 c = mix(vec3(0.84, 0.335, 0.014), vec3(0.93, 0.52, 0.040), smoothstep(0.28, 0.66, m));
    c = mix(c, vec3(0.60, 0.40, 0.05), 0.55 * smoothstep(0.80, 1.0, k + 0.10 * (m - 0.5)));
    return mix(c, vec3(0.72, 0.20, 0.012), 0.42 * smoothstep(0.25, -0.9, k + 0.7 * (m - 0.5)));
  }
`;

const STONE_SPAN = '7.0';

/** The worn stone is worked out once into a picture that repeats: height, mottling and slopes */
export const STONE_BAKE = /* glsl */ `
  varying vec2 vUv;
  float hash(vec2 p, float n) { p = mod(p, n); return fract(sin(dot(p, vec2(127.1, 311.7)) + n) * 43758.5453); }
  float value(vec2 p, float n) {
    p *= n;
    vec2 i = floor(p), f = fract(p);
    f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
    return mix(mix(hash(i, n), hash(i + vec2(1, 0), n), f.x), mix(hash(i + vec2(0, 1), n), hash(i + vec2(1, 1), n), f.x), f.y);
  }
  float pits(vec2 p, float n) {
    p *= n;
    vec2 i = floor(p);
    float d = 1.0;
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
      vec2 c = i + vec2(x, y);
      float r = hash(c + 3.0, n);
      vec2 o = c + vec2(hash(c, n), hash(c + 17.0, n)) - p;
      d = min(d, length(o * vec2(0.8, 1.2)) / (0.10 + 0.42 * r * r * r));
    }
    return 1.0 - smoothstep(0.55, 1.0, d);
  }
  float high(vec2 p) {
    float h = 0.34 * value(p, 5.0) + 0.24 * value(p, 11.0) + 0.17 * value(p, 27.0) + 0.11 * value(p, 64.0) + 0.045 * value(p, 150.0) + 0.02 * value(p, 330.0);
    return h - 0.045 * pits(p, 47.0) * smoothstep(0.60, 0.78, value(p + 0.3, 7.0)) - 0.02 * pits(p + 0.37, 120.0) * smoothstep(0.5, 0.75, value(p + 0.7, 9.0));
  }
  void main() {
    float e = 1.0 / 1024.0, h = high(vUv);
    vec2 s = vec2(high(vUv + vec2(e, 0)) - h, high(vUv + vec2(0, e)) - h) / e;
    float mottled = 0.5 * value(vUv + 0.11, 6.0) + 0.3 * value(vUv, 19.0) + 0.2 * value(vUv + 0.5, 75.0);
    gl_FragColor = vec4(h, mottled, 0.5 + s * 0.02);
  }
`;
export const PLAIN_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

export const SCENE_VERTEX = /* glsl */ `
  uniform mat4 uUnproject;
  varying vec3 vRay;
  void main() {
    vec4 far = uUnproject * vec4(position.xy, 1.0, 1.0);
    vRay = far.xyz / far.w;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

/** Wall, ledge, the air in the light of the window, and the solid fruits, worked out ray by ray */
export const SCENE_FRAGMENT = /* glsl */ `
  precision highp float;
  ${NOISE}
  ${LIGHT}
  uniform sampler2D uStone;
  uniform mat3 uSpin[BALLS]; // from the room into the fruit
  uniform vec4 uKnife[BALLS]; // the part that is kept lies where q·xyz > w
  uniform float uDim[BALLS];
  uniform float uPixel; // size of a pixel at distance 1
  uniform float uEdge; // where the ledge ends
  uniform float uNight; // 1 when everything but the dust steps back
  uniform float uBeam; // dust in the air makes the light of the window visible
  varying vec3 vRay;

  /** Warm light that the lit fruits give back to the stone */
  vec3 glowOf(vec3 p, vec3 n) {
    vec3 sum = vec3(0.0);
    for (int i = 0; i < BALLS; i++) if (uBall[i].w > 0.01) {
      vec3 o = uBall[i].xyz - 0.25 * vec3(0.0, 1.0, 0.0) + 0.55 * normalize(vec3(uSun.x, 0.0, uSun.z)) - p;
      float d = dot(o, o);
      sum += uBall[i].w * uDim[i] * vec3(0.95, 0.36, 0.035) * max(dot(n, o) / sqrt(d), 0.0) / (0.55 + d * d * 0.9);
    }
    return sum;
  }
  float contact(vec3 p, vec3 n) {
    float a = 1.0;
    for (int i = 0; i < BALLS; i++) if (uBall[i].w > 0.01) {
      vec3 o = uBall[i].xyz - p;
      float d = dot(o, o);
      a *= 1.0 - uBall[i].w * 0.92 * max(dot(n, o) / sqrt(d), 0.0) / max(d, 1.0);
    }
    return a;
  }
  vec3 stone(vec3 p, vec3 n, vec4 s, float t) {
    vec3 c = mix(vec3(0.20, 0.150, 0.105), vec3(0.37, 0.295, 0.215), smoothstep(0.25, 0.75, s.g));
    c *= 0.50 + 0.85 * smoothstep(0.15, 0.62, s.r);
    // Crystals in the stone
    vec4 close = texture2D(uStone, p.xz * 0.61 + p.y * 0.37);
    c *= 0.78 + 0.44 * smoothstep(0.3, 0.7, close.g) * (0.6 + 0.8 * close.r);
    float ndl = max(dot(n, uSun), 0.0);
    float sun = window(p, 0.32);
    for (int i = 0; i < BALLS; i++) if (uBall[i].w > 0.01) {
      float shade;
      if (uKnife[i].w > -1.0) {
        // Half a fruit: how much of it the light has to pass
        vec3 o = uSpin[i] * (p - uBall[i].xyz), d = uSpin[i] * uSun;
        float b = dot(o, d), q = b * b - dot(o, o) + 1.0, den = dot(d, uKnife[i].xyz), cut = (uKnife[i].w - dot(o, uKnife[i].xyz)) / den;
        float a0 = -b - sqrt(max(q, 0.0)), a1 = -b + sqrt(max(q, 0.0));
        if (den > 0.0) a0 = max(a0, cut); else a1 = min(a1, cut);
        shade = q > 0.0 ? 1.0 - smoothstep(0.0, 0.5, a1 - max(a0, 0.0)) : 1.0;
      } else shade = past(p, uBall[i].xyz, 0.02);
      sun *= 1.0 - uBall[i].w * (1.0 - shade);
    }
    sun *= throughDust(p);
    vec3 light = DAY * sun * ndl * mix(1.0, 0.25, uNight) + vec3(0.018, 0.0150, 0.0135) * (0.6 + 0.4 * n.y) * contact(p, n);
    light += glowOf(p, n) * 0.40;
    vec3 r = reflect(vRay / length(vRay), n);
    float gleam = pow(max(dot(r, uSun), 0.0), 14.0) * 0.10 * sun;
    return c * light + DAY * gleam * mix(1.0, 0.2, uNight);
  }

  vec3 behind(vec3 ro, vec3 rd, out float far) {
    float wallAt = (-6.5 - ro.z) / rd.z;
    vec3 p = ro + rd * wallAt;
    far = wallAt;
    // Painters let the wall grow lighter on the shaded side of things, and darker on the lit side
    float m = noise(vec3(p.xy * 0.55, 3.0)) * 0.6 + noise(vec3(p.xy * 2.3, 9.0)) * 0.28 + noise(vec3(p.xy * vec2(9.0, 7.0), 1.0)) * 0.12;
    vec2 d = (p.xy - vec2(4.6, 1.3)) / vec2(5.4, 3.2);
    float pool = exp(-dot(d, d));
    vec3 c = vec3(0.034, 0.0215, 0.0130) * (0.07 + 0.93 * pool) * (0.45 + 1.0 * m) * smoothstep(-0.4, 1.6, p.y + 0.6);
    c *= mix(1.0, 0.3, uNight);
    float edge = uEdge + 0.085 * (texture2D(uStone, vec2(p.x, 0.0)).r - 0.5);
    if (rd.y < 0.0) {
      float t = -ro.y / rd.y;
      vec3 q = ro + rd * t;
      vec2 uv = q.xz / ${STONE_SPAN};
      // The rim is worn: its line wanders, and it is rounded before it drops
      float rim = uEdge + 0.11 * (texture2D(uStone, vec2(q.x / 9.0, 0.37)).r - 0.45) - 0.10 * smoothstep(0.52, 0.70, texture2D(uStone, vec2(q.x / 3.1, 0.71)).r);
      if (q.z < rim + 0.02 && t < wallAt) {
        vec4 s = texture2D(uStone, uv);
        float worn = smoothstep(0.13, 0.0, rim - q.z);
        vec3 n = normalize(vec3(-(s.b - 0.5) * 0.85, 1.0, -(s.a - 0.5) * 0.85 + worn * worn * 1.3));
        vec3 top = stone(q, n, s, t);
        float seam = smoothstep(0.0, 0.5, q.z + 6.5);
        c = mix(c, top * seam, 1.0 - smoothstep(rim - t * uPixel * 3.0, rim + 0.02, q.z));
        far = t;
      }
      if (q.z >= rim - t * uPixel * 3.0) {
        float tf = (rim - ro.z) / rd.z;
        vec3 f = ro + rd * tf;
        vec4 s = texture2D(uStone, vec2(f.x, f.y + 2.3) / ${STONE_SPAN});
        float worn = smoothstep(-0.10, 0.0, f.y);
        vec3 n = normalize(vec3(-(s.b - 0.5) * 0.8, -(s.a - 0.5) * 0.8 + worn * 1.2, 1.0));
        vec3 front = stone(f, n, s, tf) * (0.35 + 0.65 * worn) * smoothstep(-2.3, 0.05, f.y);
        c = mix(c, front, smoothstep(rim - t * uPixel * 3.0, rim + 0.02, q.z));
        far = tf;
      }
    }
    return c;
  }

  /** Nearest small pit in the skin: the way to its middle, and its own number */
  vec4 pore(vec3 q) {
    vec3 i = floor(q), f = fract(q);
    vec4 best = vec4(0.0, 0.0, 0.0, 9.0);
    float id = 0.0;
    for (int z = -1; z <= 1; z++) for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
      vec3 g = vec3(x, y, z);
      float h = hash(i + g);
      vec3 o = g + 0.5 + 0.42 * vec3(sin(h * 40.0), sin(h * 71.0 + 1.0), sin(h * 113.0 + 2.0)) - f;
      float d = dot(o, o);
      if (d < best.w) { best = vec4(o, d); id = h; }
    }
    return vec4(best.xyz, id);
  }

  /** The window seen in wax: two tall panes with a bar between them */
  float panes(vec3 r, float soft) {
    float front = dot(r, uSun);
    if (front < 0.2) return 0.0;
    vec2 w = vec2(dot(r, uSunU), dot(r, uSunV)) / front;
    float bars = (1.0 - 0.75 * pane(w.x, 0.010, soft * 0.6)) * (1.0 - 0.75 * pane(w.y - 0.05, 0.010, soft * 0.6));
    return pane(w.x, 0.125, soft) * pane(w.y, 0.21, soft) * bars;
  }

  vec3 around(int i, vec3 p, vec3 n) {
    float low = smoothstep(-0.05, 0.75, p.y);
    vec3 warm = vec3(0.15, 0.098, 0.050) * pow(max(0.5 - 0.5 * n.y, 0.0), 1.5) * (0.25 + 0.75 * low) * smoothstep(0.9, -0.5, dot(n, normalize(vec3(-uSun.x, 0.0, 0.25 * uSun.z))) * 0.8);
    vec3 a = vec3(0.011, 0.0095, 0.0100) * (0.6 + 0.4 * n.y) + warm * window(vec3(p.x, 0.0, p.z) + vec3(uSun.x, 0.0, uSun.z), 0.5);
    for (int j = 0; j < BALLS; j++) if (j != i && uBall[j].w > 0.01 && uKnife[j].w < -1.0) {
      vec3 o = uBall[j].xyz - p;
      float d = length(o);
      a += uBall[j].w * vec3(0.50, 0.17, 0.014) * max(dot(n, o / d), 0.0) / (d * d) * max(dot(-o / d, uSun) * 0.5 + 0.5, 0.0) * 0.55;
    }
    return a * (0.35 + 0.65 * low);
  }

  vec3 zest(int i, vec3 p, vec3 v, float t) {
    vec3 n = p - uBall[i].xyz;
    vec3 q = uSpin[i] * n;
    vec3 c = skin(q);
    float fine = t * uPixel;
    // Large pores and small ones between them. Each is a dimple, so it bends the light.
    vec4 big = pore(q * 26.0), less = pore(q * 58.0 + 5.0);
    float db = length(big.xyz), dl = length(less.xyz);
    float seenB = 1.0 - smoothstep(0.014, 0.045, fine), seenL = 1.0 - smoothstep(0.006, 0.02, fine);
    float holeB = exp(-db * db * 9.0) * seenB * (0.5 + 0.5 * big.w), holeL = exp(-dl * dl * 9.0) * seenL;
    vec3 dent = big.xyz * holeB * 1.15 + less.xyz * holeL * 0.45;
    float wave = noise(q * 7.0);
    vec3 roll = vec3(noise(q * 6.0 + vec3(0.2, 0, 0)) - noise(q * 6.0), noise(q * 6.0 + vec3(0, 0.2, 0)) - noise(q * 6.0), noise(q * 6.0 + vec3(0, 0, 0.2)) - noise(q * 6.0));
    // The knot where the stalk was: a small star of dry skin in a shallow dish
    float k = acos(clamp(dot(q, KNOT), -1.0, 1.0));
    vec3 away = normalize(q - KNOT * dot(q, KNOT) + 1e-4);
    vec3 e1 = normalize(cross(KNOT, vec3(0.0, 1.0, 0.0)));
    float arms = cos(5.0 * atan(dot(q, e1), dot(q, cross(KNOT, e1))) + 0.6);
    float star = 1.0 - smoothstep(0.045, 0.062, k - 0.014 * arms - 0.008 * wave);
    dent -= away * (0.55 * smoothstep(0.26, 0.10, k) * smoothstep(0.02, 0.08, k));
    vec3 nq = normalize(q + dent * 0.62 + roll * 0.16);
    vec3 m = normalize(nq * uSpin[i]); // back into the room
    c *= 1.0 - 0.34 * holeB - 0.16 * holeL;
    c = mix(c, vec3(0.24, 0.19, 0.075) * (0.55 + 0.8 * smoothstep(0.0, 0.05, k)), star);
    float sun = daylight(p + n * 0.02, i) * throughDust(p + n * 0.1);
    // Light goes a little way into the skin, and red goes furthest
    float d = dot(m, uSun), soft = dot(n, uSun);
    float mixed = mix(d, soft, 0.35);
    vec3 lit = vec3(smoothstep(-0.26, 1.02, mixed), smoothstep(-0.12, 1.04, mixed), smoothstep(-0.04, 1.06, mixed));
    lit = pow(lit, vec3(1.25));
    vec3 col = c * (DAY * lit * sun * 0.98 + around(i, p, m));
    vec3 r = reflect(-v, m);
    float facing = max(dot(n, v), 0.0);
    float fresnel = 0.05 + 0.5 * pow(1.0 - facing, 5.0);
    float sheen = pow(max(dot(normalize(uSun + v), m), 0.0), 26.0);
    float glint = panes(normalize(mix(r, reflect(-v, n), 0.45)), 0.045 + 0.02 * wave);
    col += DAY * sun * (1.0 - 0.8 * star) * (sheen * 0.075 + glint * 0.55 * (0.75 + 0.25 * wave));
    col += fresnel * 0.5 * (vec3(0.05, 0.036, 0.024) * smoothstep(-0.2, 0.6, r.x) + vec3(0.11, 0.075, 0.04) * smoothstep(0.1, -0.5, r.y)) * smoothstep(-0.1, 0.6, p.y);
    return col * uDim[i];
  }

  /** The cut face: rind, pith, ten segments with their thin walls, and the small drops of flesh */
  vec3 flesh(int i, vec3 p, vec3 v) {
    vec3 q = uSpin[i] * (p - uBall[i].xyz);
    vec3 e1 = normalize(cross(KNOT, vec3(0.0, 1.0, 0.0))), e2 = cross(KNOT, e1);
    vec2 f = vec2(dot(q, e1), dot(q, e2));
    float r = length(f) / sqrt(max(1.0 - uKnife[i].w * uKnife[i].w, 1e-4));
    float a = atan(f.y, f.x) * 10.0 / 6.28318 + 0.16 * sin(3.0 * atan(f.y, f.x)) + 0.06 * (noise(vec3(f * 7.0, 2.0)) - 0.5);
    float side = 0.5 - abs(fract(a) - 0.5);
    float number = floor(a);
    float wall = 1.0 - smoothstep(0.018, 0.045, side * r * 0.63);
    float corner = smoothstep(0.915, 0.865, r + 0.045 * pow(1.0 - 2.0 * side, 3.0));
    float juice = noise(vec3(fract(a) * 9.0, r * 5.5 + 3.0 * abs(fract(a) - 0.5), number + 11.0));
    float drops = noise(vec3(fract(a) * 22.0, r * 14.0 + 7.0 * abs(fract(a) - 0.5), number));
    vec3 wet = mix(vec3(0.80, 0.19, 0.004), vec3(1.0, 0.42, 0.025), 0.55 * juice + 0.45 * drops);
    vec3 pith = vec3(0.80, 0.58, 0.28);
    vec3 c = mix(pith, wet, corner * (1.0 - wall * 0.75) * smoothstep(0.055, 0.10, r));
    c = mix(c, vec3(0.86, 0.38, 0.03), smoothstep(0.945, 0.965, r));
    vec3 n = normalize(-uKnife[i].xyz * uSpin[i] + 0.16 * (vec3(juice, drops, juice * drops) - 0.4));
    float sun = daylight(p + n * 0.02, i);
    float d = dot(n, uSun);
    vec3 col = c * (DAY * sun * (0.16 + 0.66 * max(d, 0.0)) * vec3(1.0, 0.90, 0.76) * 0.78 + around(i, p, n) + 0.03);
    float gloss = pow(max(dot(normalize(uSun + v), n), 0.0), 40.0);
    return (col + DAY * sun * gloss * 0.16 * corner * drops) * uDim[i];
  }

  /** How much lit air lies along the ray: two shafts, one for each half of the window */
  float shafts(vec3 ro, vec3 rd, float far) {
    vec2 o = vec2(dot(ro, uSunU), dot(ro, uSunV)) - uPane.xy, d = vec2(dot(rd, uSunU), dot(rd, uSunV));
    d = mix(d, vec2(1e-4), vec2(lessThan(abs(d), vec2(1e-4))));
    float sum = 0.0;
    for (int k = 0; k < 4; k++) {
      float soft = 0.22 * (float(k) - 1.5);
      for (int s = 0; s < 2; s++) {
        // A wide shaft, and a narrow one above the bar
        vec2 mid = vec2(0.0, s == 0 ? -0.10 : 1.93), size = vec2(1.5, s == 0 ? 1.22 : 0.40) + soft;
        vec2 a = (mid - size - o) / d, b = (mid + size - o) / d;
        vec2 lo = min(a, b), hi = max(a, b);
        sum += max(0.0, min(min(hi.x, hi.y), far) - max(max(lo.x, lo.y), 2.0)) * (s == 0 ? 1.0 : 0.6);
      }
    }
    return sum / 4.0;
  }

  void main() {
    vec3 rd = normalize(vRay), ro = uEye;
    float far;
    vec3 c = behind(ro, rd, far);
    // The balls come sorted, the farthest first
    for (int i = 0; i < BALLS; i++) {
      if (uBall[i].w < 0.004) continue;
      vec3 o = ro - uBall[i].xyz;
      float b = dot(o, rd);
      vec3 near = o - rd * b;
      float h = length(near), px = -b * uPixel;
      if (b > 0.0 || h > 1.0 + px) continue;
      float half_ = sqrt(max(1.0 - h * h, 0.0)), t = -b - half_;
      float cover = 1.0 - smoothstep(1.0 - 0.6 * px, 1.0 + 0.9 * px, h);
      bool cut = uKnife[i].w > -1.0, face = false;
      if (cut) {
        vec3 k = uKnife[i].xyz * uSpin[i];
        float den = dot(rd, k), at = (uKnife[i].w - dot(o, k)) / den, t1 = -b + half_;
        if (den > 0.0) { if (at > t) { t = at; face = true; } } else t1 = min(t1, at);
        cover *= smoothstep(0.0, 6.0 * px, t1 - t);
      }
      vec3 p = ro + rd * t;
      if (!face && h > 0.999) p = uBall[i].xyz + normalize(p - uBall[i].xyz);
      if (uBall[i].w < 0.995) {
        // The skin comes and goes in grains, as the dust does
        vec3 q = uSpin[i] * (p - uBall[i].xyz);
        float up = dot(normalize(p - uBall[i].xyz), vec3(0.80, -0.42, -0.42));
        float g = 0.60 * (0.5 + 0.5 * up) + 0.17 * noise(q * 2.6 + 3.0) + 0.10 * noise(q * 9.0) + 0.13 * noise(q * 85.0);
        cover *= smoothstep(g - 0.05, g + 0.05, uBall[i].w * 1.1 - 0.05);
      }
      if (cover < 0.002) continue;
      c = mix(c, face ? flesh(i, p, -rd) : zest(i, p, -rd, t), cover);
      if (cover > 0.5) far = t;
    }
    float air = shafts(ro, rd, far);
    float drift = 0.75 + 0.5 * noise(vec3(vRay.xy / abs(vRay.z) * 3.0, 2.0));
    c += vec3(0.0088, 0.0060, 0.0034) * air * uBeam * drift * mix(1.0, 0.35, uNight);
    gl_FragColor = vec4(max(c, 0.0), 1.0);
  }
`;

/** One grain for each place. What moves it is the turn and the way of its whole piece, and nothing else. */
export const DUST_VERTEX = /* glsl */ `
  ${NOISE}
  ${LIGHT}
  attribute vec4 aWord; // last turn, the turn before it, how many turns, which starting point
  attribute float aSeed;
  uniform mat3 uTurn[4];
  uniform mat3 uLie[4]; // where in the fruit each grain lies now
  uniform vec3 uAt[4];
  uniform vec4 uShow[4]; // alpha, colour of the place where it lies, gold of the skin, spare
  uniform vec3 uInk[5];
  uniform float uGrow; // how many turns have been made
  uniform float uStarts;
  uniform float uRows; // drawing buffer height over the tangent of half the view
  uniform float uSize;
  uniform float uSide; // −1 for the far side, 1 for the near side
  uniform float uClock;
  uniform float uNight;
  varying vec4 vInk;
  void main() {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    gl_PointSize = 0.0;
    vInk = vec4(0.0);
    int l = int(aWord.x + 0.5);
    if (l == 4) l = 0;
    vec4 show = uShow[l];
    float born = clamp(uGrow - aWord.z + 1.0, 0.0, 1.0), start = clamp(uStarts - aWord.w, 0.0, 1.0);
    if (show.x < 0.004 || start <= 0.0 || (aWord.z > 0.5 && born <= 0.0)) return;
    vec3 p = position;
    float way = 1.0 - born * born * (3.0 - 2.0 * born);
    if (way > 0.0 && aWord.z > 0.5) {
      // Still on its way from the place before, making its last turn
      float t = (aWord.x == 1.0 || aWord.x == 3.0 ? 1.0 : -1.0) * ${Math.acos(0.6)} * way;
      float c = cos(t), s = sin(t);
      p = l < 2 ? vec3(c * p.x - s * p.y, s * p.x + c * p.y, p.z) : vec3(p.x, c * p.y - s * p.z, s * p.y + c * p.z);
    }
    vec3 n = uTurn[l] * p;
    vec3 w = uAt[l] + n;
    vec3 v = uEye - w;
    float dist = length(v);
    v /= dist;
    float facing = dot(n, v);
    if (facing * uSide < 0.0) return;
    vec3 rd = -v;
    float hidden = 1.0;
    for (int i = 0; i < BALLS; i++) if (uBall[i].w > 0.3) {
      vec3 o = uEye - uBall[i].xyz;
      float b = dot(o, rd), q = b * b - dot(o, o) + 1.0;
      if (q > 0.0 && -b - sqrt(q) < dist - 0.03) hidden *= 1.0 - smoothstep(0.45, 0.85, uBall[i].w);
    }
    if (w.y < 0.002) hidden *= 0.0;
    float alpha = show.x * start * hidden;
    if (alpha < 0.004) return;
    int under = int(aWord.y + 0.5);
    vec3 ink = mix(uInk[l], uInk[under], show.y);
    float vary = 0.72 + 0.56 * fract(aSeed * 17.31);
    ink *= vary;
    vec3 own = skin(uLie[l] * p);
    ink = mix(ink, own * 0.92, show.z);
    float d = dot(n, uSun);
    // Dust lets light through, so the far side of a veil glows a little too
    float lit = mix(0.022 + 1.75 * pow(smoothstep(-0.32, 1.05, d), 1.7) + 0.05 * max(-d, 0.0), smoothstep(-0.2, 1.02, d), 0.7 * show.z);
    float day = window(w, 0.32);
    for (int i = 0; i < BALLS; i++) if (uBall[i].w > 0.3 && distance(uBall[i].xyz, uAt[l]) > 0.6) day *= 1.0 - uBall[i].w * (1.0 - past(w, uBall[i].xyz, 0.03));
    vec3 col = ink * (DAY * lit * mix(day, 1.0, 0.35 * uNight) * 0.92 + vec3(0.028, 0.024, 0.024));
    // A few grains are flakes, and catch the window as they drift
    float flake = step(0.972, fract(aSeed * 91.7));
    float flash = pow(0.5 + 0.5 * sin(uClock * (0.5 + aSeed) + aSeed * 900.0), 24.0);
    col += flake * flash * (ink + 0.05) * DAY * 0.6 * day * (1.0 - show.z);
    col *= uSide < 0.0 ? 0.34 : 1.0;
    float size = uSize * (0.62 + 0.75 * aSeed * aSeed) * (1.0 + 3.4 * exp(-0.75 * aWord.z));
    size *= 1.0 + 2.2 * exp(-0.7 * uGrow) + flake * 0.35;
    float px = size * uRows / dist;
    // Seen from the edge, grains crowd: let each cover less there
    alpha *= mix(0.20, 0.96, smoothstep(0.0, 0.5, abs(facing)));
    alpha *= min(1.0, px * px / 1.6) * (uSide < 0.0 ? 0.62 : 1.0);
    gl_PointSize = 3.0 * max(px, 1.1) + 1.0;
    vInk = vec4(col * alpha, alpha);
    gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
  }
`;
export const DUST_FRAGMENT = /* glsl */ `
  varying vec4 vInk;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    // A fine grain, and the little light that it scatters about it
    float a = (1.0 - smoothstep(0.20, 0.42, d)) * 0.78 + 0.19 * (1.0 - d) * (1.0 - d * d * 0.5) * step(d, 1.0);
    if (a * vInk.a < 0.004) discard;
    gl_FragColor = vInk * a;
  }
`;

/** The way of one point from turn to turn */
export const THREAD_VERTEX = /* glsl */ `
  uniform vec3 uEye;
  attribute vec2 aAlong; // turns made so far, and 1 for a place where it stopped
  uniform mat3 uTurnAll;
  uniform vec3 uMiddle;
  uniform vec3 uInk[5];
  uniform float uLetters[10];
  uniform float uDone;
  uniform float uAlpha;
  uniform float uRows;
  varying vec4 vInk;
  varying float vHead;
  void main() {
    vec3 n = uTurnAll * position, w = uMiddle + n * 1.006;
    vec3 v = uEye - w;
    float dist = length(v), facing = dot(n, v / dist);
    bool head = aAlong.y > 1.5, stop_ = aAlong.y > 0.5 && !head;
    float seen = head ? 1.0 : step(aAlong.x, uDone + 0.001);
    int k = int(uLetters[int(clamp(ceil(aAlong.x - 0.001), 0.0, 9.0))] + 0.5);
    vec3 ink = head || aAlong.x < 0.001 ? vec3(1.0, 0.86, 0.62) : uInk[k] * 0.95 + 0.03;
    float a = uAlpha * seen * mix(0.10, 1.0, smoothstep(-0.05, 0.12, facing));
    vHead = head ? 1.0 : 0.0;
    gl_PointSize = (head ? 0.155 : stop_ ? 0.066 : 0.017) * uRows / dist + 1.0;
    vInk = vec4(ink * (head ? 1.7 : stop_ ? 1.5 : 1.05), a);
    gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
  }
`;
export const THREAD_FRAGMENT = /* glsl */ `
  varying vec4 vInk;
  varying float vHead;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    float a = vHead > 0.5 ? exp(-d * d * 22.0) + 0.16 * exp(-d * d * 4.0) * (1.0 - smoothstep(0.7, 1.0, d)) : 1.0 - smoothstep(0.62, 1.0, d);
    gl_FragColor = vec4(vInk.rgb * a * vInk.a, a * vInk.a * (vHead > 0.5 ? 0.5 : 1.0));
  }
`;

/** Ordinary motes that always hang in the light of a window. They belong to no piece. */
export const MOTE_VERTEX = /* glsl */ `
  ${LIGHT.replace(/vec3 skin[\s\S]*$/, '')}
  attribute float aSeed;
  uniform float uClock;
  uniform float uRows;
  varying float vLight;
  void main() {
    vec3 w = position + 0.35 * vec3(sin(uClock * 0.11 + aSeed * 60.0), sin(uClock * 0.07 + aSeed * 90.0), cos(uClock * 0.09 + aSeed * 40.0));
    float dist = distance(uEye, w);
    vLight = daylight(w, -1) * (0.25 + 0.75 * pow(0.5 + 0.5 * sin(uClock * 0.6 * (0.5 + aSeed) + aSeed * 300.0), 3.0));
    gl_PointSize = max(1.4, 0.011 * (0.6 + aSeed) * uRows / dist);
    gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
  }
`;
export const MOTE_FRAGMENT = /* glsl */ `
  varying float vLight;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    gl_FragColor = vec4(vec3(1.0, 0.74, 0.44) * 0.16 * vLight * (1.0 - smoothstep(0.1, 1.0, d)), 1.0);
  }
`;

/** A sprig with its leaf. The same mesh, laid flat along the light, is its shadow. */
export const LEAF_VERTEX = /* glsl */ `
  ${LIGHT.replace(/vec3 skin[\s\S]*$/, '')}
  attribute vec3 aLeaf; // along the leaf, across it, and 1 for wood
  uniform float uFlat;
  varying vec3 vAt, vNormal, vLeaf;
  void main() {
    vec3 p = position;
    if (uFlat > 0.5) p -= uSun * ((p.y - 0.006) / uSun.y);
    vAt = p;
    vNormal = normal;
    vLeaf = aLeaf;
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
  }
`;
export const LEAF_FRAGMENT = /* glsl */ `
  ${NOISE}
  ${LIGHT}
  uniform float uFlat;
  uniform float uNight;
  varying vec3 vAt, vNormal, vLeaf;
  void main() {
    vec3 v = uEye - vAt;
    float dist = length(v);
    v /= dist;
    for (int i = 0; i < BALLS; i++) if (uBall[i].w > 0.5) {
      vec3 o = uEye - uBall[i].xyz;
      float b = dot(o, -v), q = b * b - dot(o, o) + 1.0;
      if (q > 0.0 && -b - sqrt(q) < dist) discard;
    }
    float across = abs(vLeaf.y);
    float edge = vLeaf.z > 0.5 ? 1.0 : 1.0 - smoothstep(1.0 - fwidth(across) * 1.5, 1.0, across);
    if (uFlat > 0.5) { gl_FragColor = vec4(0.0, 0.0, 0.0, 0.80 * edge * window(vAt, 0.32)); return; }
    vec3 n = normalize(vNormal);
    bool back = dot(n, v) < 0.0;
    if (back) n = -n;
    float sun = daylight(vAt, -1) * throughDust(vAt) * mix(1.0, 0.25, uNight);
    vec3 col;
    if (vLeaf.z > 0.5) {
      vec3 c = mix(vec3(0.10, 0.060, 0.028), vec3(0.20, 0.145, 0.06), noise(vAt * vec3(30.0, 60.0, 30.0)));
      col = c * (DAY * sun * max(dot(n, uSun), 0.0) + 0.05);
    } else {
      float mid = 1.0 - smoothstep(0.012, 0.045, across);
      float slant = fract((vLeaf.x - 0.28 * across) * 11.0);
      float vein = (1.0 - smoothstep(0.03, 0.12, min(slant, 1.0 - slant))) * (1.0 - across * 0.6);
      float age = noise(vec3(vLeaf.xy * vec2(7.0, 2.0), 4.0));
      vec3 c = mix(vec3(0.030, 0.088, 0.020), vec3(0.085, 0.145, 0.026), 0.6 * age + 0.4 * vein);
      c = mix(c, vec3(0.20, 0.24, 0.07), 0.75 * mid);
      c = mix(c, vec3(0.30, 0.17, 0.03), 0.6 * smoothstep(0.80, 1.0, across + 0.5 * age * vLeaf.x));
      if (back) c = mix(c, vec3(0.12, 0.17, 0.07), 0.5);
      float d = dot(n, uSun);
      col = c * (DAY * sun * max(d, 0.0) + 0.05);
      col += vec3(0.20, 0.30, 0.02) * DAY * sun * max(-d, 0.0) * (0.55 - 0.35 * vein - 0.3 * mid);
      col += DAY * sun * pow(max(dot(normalize(uSun + v), n), 0.0), 34.0) * 0.14 * (1.0 - 0.6 * vein);
    }
    gl_FragColor = vec4(col, edge);
  }
`;
