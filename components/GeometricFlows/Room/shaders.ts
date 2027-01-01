import { POINTS } from '@/lib/geometric-flows/wild-lines';

/** Draws when the line first came by */
export const FIELD_VERTEX = /* glsl */ `
  attribute vec2 spot;
  attribute float moment;
  uniform vec2 uHalf;
  varying float vMoment;
  varying float vAlong;
  void main() {
    vMoment = moment;
    vAlong = float(gl_VertexID % ${POINTS}) / ${POINTS}.0;
    gl_Position = vec4(spot / uHalf, moment * 2.0 - 1.0, 1.0);
  }
`;
export const FIELD_FRAGMENT = /* glsl */ `
  varying float vMoment;
  varying float vAlong;
  void main() {
    // The line runs anticlockwise, so a strip that it sweeps inwards faces us
    gl_FragColor = vec4(sqrt(max(0.0, 1.0 - vMoment)), gl_FrontFacing ? 1.0 : -1.0, abs(2.0 * vAlong - 1.0), 1.0);
  }
`;
export const EDGE_VERTEX = /* glsl */ `
  attribute vec4 spot;
  uniform vec2 uHalf;
  varying vec2 vFar;
  void main() { vFar = spot.zw; gl_Position = vec4(spot.xy / uHalf, 0.0, 1.0); }
`;
export const EDGE_FRAGMENT = /* glsl */ `
  varying vec2 vFar;
  void main() { float d = abs(vFar.x); gl_FragColor = vFar.y < 0.5 ? vec4(d, 1.0, 1.0, 1.0) : vec4(1.0, d, 1.0, 1.0); }
`;

/** Smooth noise from one small picture of random numbers */
const NOISE = /* glsl */ `
  uniform sampler2D uNoise;
  float noise(vec2 p) { vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f); return texture2D(uNoise, (i + f + 0.5) / 256.0).r; }
  float cloud(vec2 p) { return 0.5 * noise(p) + 0.27 * noise(p * 2.13 + 7.7) + 0.15 * noise(p * 4.41 + 3.1) + 0.08 * noise(p * 8.9 + 1.3); }
`;

/** What a place in the stone looks like. Shared by the large stone and the small pictures of the others. */
const STONE = /* glsl */ `
  uniform sampler2D uArrival;
  uniform sampler2D uEdge;
  uniform sampler2D uBands;
  uniform vec2 uHalf;
  uniform float uNow;    // radius left at the moment shown: what the line has not reached yet is larger than this
  uniform float uVeil;   // how much of its colour a place shows before the line has come by
  uniform float uLight;
  uniform vec2 uLamp;    // where the light behind the stone is, in units of the line
  uniform vec2 uEyeAt;   // where the line vanishes
  uniform vec2 uOval;    // size of an uncut slab, for drawing on
  uniform float uBlank;  // 1 for an uncut slab, 0 for the stone
  ${NOISE}
  struct Spot { float left; float side; float along; float there; };
  Spot spotAt(vec2 p) {
    vec4 f = texture2D(uArrival, p / uHalf * 0.5 + 0.5);
    float m = max(f.a, 0.02);
    // The last of the line is too small to draw: what is left is a circle
    float last = length(p - uEyeAt);
    if (last < 0.016 && uBlank < 0.5) return Spot(last, 1.0, 0.5, 1.0);
    return Spot(f.r / m, f.g / m, f.b / m, f.a);
  }
  /** Distance past the bands, or 0 in them */
  float beyond(vec2 p) {
    vec2 q = p / uHalf * 0.5 + 0.5;
    float d = texture2D(uEdge, clamp(q, 0.002, 0.998)).r;
    d *= smoothstep(0.01, 0.03, length(p - uEyeAt));
    vec2 o = abs(p) / uOval;
    float oval = (pow(pow(o.x, 2.6) + pow(o.y, 2.6), 1.0 / 2.6) - 1.0) * min(uOval.x, uOval.y);
    return mix(d, clamp(oval, 0.0, 0.3), uBlank);
  }
  /** Width of the plain rock round the bands */
  float rind(vec2 p) { return 0.018 + 0.040 * smoothstep(0.3, 0.8, cloud(p * 2.3 + 11.0)) + 0.007 * (noise(p * 24.0) - 0.5) + 0.004 * (noise(p * 61.0) - 0.5); }
  float depthOf(vec2 p) { return beyond(p) - rind(p); }
  /** The sun behind the stone: sharp through clear stone, spread out by milky stone */
  vec3 lamp(vec2 p, float spread) {
    vec2 d = p - uLamp;
    float r = dot(d, d);
    return vec3(1.0, 0.90, 0.75) * mix(0.36 + 1.60 * exp(-r * 1.2) + 1.0 * exp(-r * 7.0), 0.52 + 1.10 * exp(-r * 0.8), spread);
  }
  /**
   * A ring of quartz points that grow inwards from the wall of the eye. R: the lean of the face here, to either
   * side of the ridge. G: share covered by a crystal. B: distance to the nearest edge or ridge. A: which crystal.
   */
  vec4 points(vec2 from, float many, float seed, float reach, float uneven) {
    float r = length(from);
    float a = (atan(from.y, from.x) / 6.28318 + 0.5) * many + seed;
    float k = floor(a);
    vec4 best = vec4(0.0);
    for (int i = -1; i <= 1; i++) {
      float id = mod(k + float(i) - floor(seed), many) + seed * 7.0;
      vec3 rnd = texture2D(uNoise, vec2(id * 3.0 + 0.5, 11.5 + seed) / 256.0).rgb;
      float across = (a - k - float(i) - 0.5 - 0.8 * (rnd.x - 0.5)) * 6.28318 / many * r;
      float tip = reach + uneven * (rnd.y - 0.5);
      float wide = min((0.55 + 0.35 * rnd.z) * 6.28318 / many * r, (r - tip) * 0.85);
      float in1 = wide - abs(across);
      if (in1 > 0.0 && (best.g < 0.5 || rnd.z > best.a)) best = vec4(sign(across) * (0.5 + 0.5 * rnd.x) + 0.5 * (rnd.y - 0.5), 1.0, min(in1, abs(across)), rnd.z);
    }
    return best;
  }
  /** How strongly the bands swallow each colour here */
  vec4 swallow(Spot s, float blur) {
    return textureGrad(uBands, vec2(s.left, 0.5), vec2(blur, 0.0), vec2(0.0));
  }
  /** Light that comes through at p, looking in along \`slant\` (units of the line across the whole thickness) */
  vec3 through(vec2 p, vec2 slant, float pixel) {
    Spot s = spotAt(p);
    // In cloudy places the finest lines fade out, and in clear ones they are sharp. They never move.
    float mist = smoothstep(0.42, 0.72, cloud(p * 2.1 + 5.0));
    float near = clamp(fwidth(s.left), 0.0002, 0.03);
    vec4 a = swallow(s, max(near, 0.007 * mist));
    vec3 sum = a.rgb * 0.76;
    float milk = a.a;
    float weight = 0.76;
    // Deeper layers are seen a little to the side, and less sharply
    for (int k = 1; k <= 3; k++) {
      float f = float(k) / 3.0;
      Spot t = spotAt(p + slant * f);
      float w = 0.08 * smoothstep(0.4, 1.0, t.there) * step(0.0, t.side * s.side);
      sum += swallow(t, near + 0.010 * f).rgb * w;
      weight += w;
    }
    sum /= weight;
    // The light spreads in the stone, so a band takes a little colour from its neighbours
    sum = mix(sum, swallow(s, 0.06).rgb, 0.05 + 0.10 * mist);
    float thick = 0.78 + 0.55 * cloud(p * 1.4 + 3.0) + 0.30 * mist + 0.10 * (noise(p * 70.0) - 0.5);
    // Rusty plumes that grow in from the rim
    vec2 curl = p * 5.0 + 1.6 * vec2(cloud(p * 3.0 + 31.0), cloud(p * 3.0 + 47.0));
    float plume = smoothstep(0.42, 0.78, cloud(curl) + 0.10 * (noise(p * 38.0) - 0.5)) * smoothstep(0.70, 0.98, s.left + 0.35 * (noise(p * 1.9 + 70.0) - 0.5));
    sum += vec3(0.35, 1.25, 2.3) * plume * 0.60;
    vec3 c = exp(-sum * thick) * (1.0 + 0.35 * milk) * lamp(p, clamp(milk * 0.9 + 0.45 * mist, 0.0, 1.0));
    // A few healed cracks: a bright thread with a shadow along it
    float where = noise(p * 1.25 + 17.3) - 0.5 + 0.05 * (noise(p * 7.0) - 0.5) + 0.012 * (noise(p * 29.0) - 0.5);
    float some = smoothstep(0.52, 0.72, noise(p * 1.5 + 83.0));
    float fall = max(fwidth(where), 1e-4);
    c *= 1.0 - some * 0.22 * smoothstep(0.05, 0.0, where) * step(0.0, where);
    c = mix(c, lamp(p, 1.0) * vec3(0.85, 0.74, 0.60), 0.42 * some * smoothstep(1.4 * fall, 0.2 * fall, abs(where)));
    // Outside the first line, in its bays, the same moments have the same colours in a stone full of rust and grit
    float grit = cloud(p * 19.0 + 60.0);
    float crumb = noise(p * 110.0) * noise(p * 47.0 + 8.0);
    vec3 rusty = lamp(p, 1.0) * (vec3(0.115, 0.042, 0.018) * (0.25 + 2.4 * grit * grit) + vec3(0.16, 0.085, 0.045) * smoothstep(0.30, 0.60, crumb));
    c = mix(c, 0.50 * c + 0.8 * rusty, smoothstep(0.30, -0.30, s.side + 0.5 * (noise(p * 40.0) - 0.5)));
    // Large clear crystals fill the eye
    vec2 from = p - uEyeAt;
    from += 0.006 * (vec2(noise(p * 24.0), noise(p * 24.0 + 30.0)) - 0.5);
    float rag = s.left + 0.030 * (noise(p * 9.0 + 9.0) - 0.5) + 0.012 * (noise(p * 31.0) - 0.5);
    float eye = smoothstep(0.262, 0.256, rag);
    c *= 1.0 - 0.5 * smoothstep(0.016, 0.0, abs(rag - 0.264));
    if (eye > 0.0) {
      // the hollow where the line vanished, then crystals further back, then the ones in front
      float r = length(from);
      vec3 clear = lamp(p, 0.0) * vec3(0.62, 0.44, 0.30) * (0.22 + 0.55 * cloud(from * 22.0)) + lamp(p, 0.0) * 0.9 * exp(-r * r * 3000.0);
      float fine = pixel * 1.2 + 0.0008;
      for (int k = 0; k < 3; k++) {
        float f = float(k);
        vec2 off = from - 0.055 * vec2(cos(f * 2.3 + 0.6), sin(f * 2.3 + 0.6)) * (1.0 - 0.3 * f);
        vec4 q = points(off, 9.0 + 5.0 * f, 3.0 + f * 5.0, 0.060 + 0.045 * f, 0.13);
        vec2 side = vec2(-off.y, off.x) / max(length(off), 0.01);
        float turned = dot(side, normalize(uLamp + vec2(0.45, 0.6) - p)) * q.r;
        // Each face bends the light from another place, so some are bright and some are dark
        vec3 face = lamp(p + side * q.r * 0.5, 0.2) * mix(vec3(0.97, 0.84, 0.66), vec3(0.90, 0.94, 1.02), q.a) * clamp(0.56 + 0.17 * turned + 0.42 * (q.a - 0.5) + 0.55 * (cloud(from * 26.0 + q.a * 30.0) - 0.5) + 0.14 * (noise(vec2(q.a * 60.0 + r * 9.0, r * 150.0)) - 0.5), 0.05, 1.2);
        // a little shadow in the gaps between them
        face *= 0.62 + 0.38 * smoothstep(0.0, 0.016, q.b);
        face += lamp(p, 1.0) * 0.30 * smoothstep(fine * 1.6, 0.0, q.b);
        // milky where it grows from the wall, clear towards its point
        face = mix(face * (0.55 + 0.27 * f), lamp(p, 1.0) * vec3(0.90, 0.85, 0.80) * 0.8, 0.55 * smoothstep(0.13, 0.25, r));
        clear = mix(clear, face, q.g * 0.94);
      }
      c = mix(c, clear, eye);
    }
    return c;
  }
  /** The stone seen from the front with the light behind it, and how much of it there is */
  vec4 stone(vec2 p, vec2 slant, float pixel) {
    float d = beyond(p);
    float w = rind(p);
    float solid = smoothstep(pixel, -pixel, d - w);
    if (solid <= 0.0) return vec4(0.0);
    Spot s = spotAt(p);
    vec3 seen = through(p, slant, pixel);
    vec3 glow = lamp(p, 1.0);
    // the first line itself: a pale seam that can hardly be seen
    float first = texture2D(uEdge, p / uHalf * 0.5 + 0.5).g;
    seen += glow * vec3(0.07, 0.035, 0.016) * smoothstep(0.0016 + pixel, 0.0004, first);
    // not reached yet
    float grain = cloud(p * 6.0 + 20.0);
    vec3 raw = glow * vec3(0.050, 0.056, 0.072) * (0.35 + 0.9 * grain * grain);
    float soft = clamp(fwidth(s.left), 1e-4, 0.004);
    float reached = uNow > 0.9995 ? 0.0 : smoothstep(uNow - soft, uNow + soft, s.left);
    seen = mix(mix(raw, seen, uVeil), seen, reached * (1.0 - uBlank));
    // a skin of plain rock, and light that leaks round its thin edge
    float rough = cloud(p * 15.0);
    vec3 rock = glow * vec3(0.060, 0.027, 0.013) * (0.25 + 1.5 * rough * rough);
    rock += glow * vec3(0.24, 0.085, 0.02) * exp(-d / 0.007) * (0.3 + 0.6 * rough);
    rock += glow * vec3(0.95, 0.42, 0.12) * 0.5 * noise(p * 5.0 + 80.0) * smoothstep(-0.010, 0.0, d - w) * (0.4 + 0.8 * rough);
    // Before the line has started, the rim shows nothing of the bands to come
    rock = mix(rock, raw, max(uBlank, step(0.9995, uNow) * 0.8));
    vec3 c = mix(seen, rock, max(smoothstep(0.0, 0.004, d), step(s.there, 0.3)) * step(0.0001, d));
    if (uBlank > 0.99) c = raw;
    return vec4(c * uLight, solid);
  }
`;

/** A flat picture of a stone, for the ones that stand further away, and for reflections and light on the ledge */
export const PICTURE_VERTEX = /* glsl */ `
  varying vec2 vAt;
  void main() { vAt = position.xy; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;
export const PICTURE_FRAGMENT = /* glsl */ `
  varying vec2 vAt;
  ${STONE}
  void main() {
    vec2 p = vAt * uHalf;
    vec4 c = stone(p, vec2(0.0), fwidth(p.x));
    gl_FragColor = vec4(c.rgb * c.a, c.a);
  }
`;

/** The large stone: a slab with a front, a back and a rough side */
export const SLAB_VERTEX = /* glsl */ `
  uniform vec2 uSpan; // width and height of the picture, in units of the line
  varying vec3 vAt;
  void main() { vAt = vec3(position.xy * uSpan, 0.0); gl_Position = projectionMatrix * modelViewMatrix * vec4(vAt, 1.0); }
`;
export const SLAB_FRAGMENT = /* glsl */ `
  varying vec3 vAt;
  uniform vec3 uFrom;
  uniform float uThick;
  uniform float uFront; // light in the room in front of the stone
  uniform float uFlash;
  ${STONE}
  /** What the polish mirrors: a dark room with one tall window */
  vec3 room(vec3 r) {
    vec2 a = r.xy / max(r.z, 0.05);
    vec2 w = a - vec2(-0.62, 0.44);
    w.x += 0.16 * w.y;
    float pane = smoothstep(0.17, 0.11, abs(w.x)) * smoothstep(0.36, 0.28, abs(w.y)) * smoothstep(0.008, 0.022, abs(w.x)) * smoothstep(0.008, 0.022, abs(w.y - 0.05));
    float sheen = exp(-dot(w, w) * 1.6);
    return vec3(0.60, 0.74, 1.0) * (pane * 0.7 + sheen * 0.08) + vec3(1.0, 0.62, 0.32) * 0.05 * smoothstep(0.2, 1.6, a.x);
  }
  void main() {
    vec3 p = vAt;
    vec3 v = normalize(p - uFrom);
    float pixel = length(fwidth(p.xy)) * 0.7;
    vec2 run = v.xy / max(-v.z, 0.15) * uThick;
    float d = depthOf(p.xy);
    vec4 c = vec4(0.0);
    if (d < pixel) {
      c = stone(p.xy, run * 0.66, pixel);
      float blank = uBlank;
      vec3 n = normalize(vec3(0.0025 * sin(p.x * 5.0 + 2.0 * sin(p.y * 3.0)), 0.0025 * sin(p.y * 6.0 + 2.0 * sin(p.x * 4.0)), 1.0));
      // the rock is not polished quite flat
      float rough = smoothstep(0.0005, 0.006, beyond(p.xy)) * (1.0 - blank);
      n = normalize(n + rough * 0.25 * vec3(noise(p.xy * 60.0) - 0.5, noise(p.xy * 60.0 + 9.0) - 0.5, 0.0));
      vec3 r = reflect(v, n);
      float mirror = 0.045 + 0.95 * pow(1.0 - max(0.0, dot(-v, n)), 5.0);
      c.rgb += room(r) * mirror * uFront * mix(1.0, 0.35, rough);
      c.rgb += uFront * vec3(0.019, 0.019, 0.022) * (0.15 + 0.5 * cloud(p.xy * 6.0 + 20.0)) * mix(1.0, 0.25, uLight);
      // a polished bevel round the rim catches the light
      float bevel = smoothstep(-0.020, -0.004, d) * smoothstep(0.0, 0.006, beyond(p.xy));
      vec2 out2 = vec2(depthOf(p.xy + vec2(0.006, 0.0)) - d, depthOf(p.xy + vec2(0.0, 0.006)) - d);
      out2 /= max(length(out2), 1e-5);
      c.rgb += bevel * (vec3(0.45, 0.58, 0.85) * uFront * 0.07 * max(0.0, dot(out2, vec2(-0.55, 0.83))) + vec3(1.0, 0.6, 0.3) * uLight * 0.10 * max(0.0, dot(out2, vec2(0.6, 0.5)))) * (0.4 + noise(p.xy * 50.0));
      // the line vanishes
      vec2 e = p.xy - uEyeAt;
      float star = exp(-length(e) * 16.0) + 0.5 * exp(-abs(e.x) * 90.0 - abs(e.y) * 7.0) + 0.5 * exp(-abs(e.y) * 90.0 - abs(e.x) * 7.0);
      c.rgb += uFlash * star * vec3(3.4, 3.0, 2.4);
      c.rgb *= c.a;
    }
    if (c.a < 0.99) {
      // The side of the slab, further in
      for (int i = 1; i <= 14; i++) {
        vec2 q = p.xy + run * float(i) / 14.0;
        float e = depthOf(q);
        if (e < 0.0) {
          vec2 g = vec2(depthOf(q + vec2(0.008, 0.0)) - e, depthOf(q + vec2(0.0, 0.008)) - e);
          g /= max(length(g), 1e-5);
          float rough = noise(q * 40.0 + float(i) * 2.0) * 0.6 + noise(q * 110.0 + float(i) * 5.0) * 0.4;
          float back = float(i) / 14.0;
          vec3 side = vec3(0.10, 0.065, 0.045) * (0.3 + rough) * (uLight * (0.20 + 2.6 * back * back * (0.4 + max(0.0, dot(g, vec2(0.3, 0.9))))) + 0.16 * uFront * max(0.0, dot(g, vec2(-0.5, 0.8))));
          c = vec4(c.rgb + side * (1.0 - c.a), 1.0);
          break;
        }
      }
    }
    gl_FragColor = vec4(c.rgb, c.a);
  }
`;

/** Stones that stand further off, mirror pictures in the ledge, and the coloured light that falls on it */
export const SHOW_VERTEX = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorld;
  void main() { vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vWorld = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }
`;
export const SHOW_FRAGMENT = /* glsl */ `
  uniform sampler2D uPicture;
  uniform vec2 uBlur;    // as shares of the picture, at the foot and per share of height
  uniform float uBright;
  uniform float uShown;
  uniform float uMode;   // 0 a stone, 1 its mirror picture, 2 its light on the ledge
  uniform vec3 uEye;
  uniform float uFoot;   // where it stands, as a share of its width
  uniform vec2 uWide;    // width and height, for round blur
  varying vec2 vUv;
  varying vec3 vWorld;
  void main() {
    float b = uBlur.x + uBlur.y * vUv.y;
    float level = log2(max(1.0, b * 700.0)) - 1.6;
    vec4 c = vec4(0.0);
    float turn = 6.28 * fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(0.0671, 0.00584)))) * step(0.5, uMode);
    for (int i = 0; i < 16; i++) {
      float a = float(i) * 2.39996 + turn;
      vec2 o = b * sqrt((float(i) + 0.5) / 16.0) * vec2(cos(a), sin(a)) / uWide * uWide.y;
      vec2 q = vUv + o;
      c += textureLod(uPicture, q, max(0.0, level)) * step(abs(q.x - 0.5), 0.5) * step(abs(q.y - 0.5), 0.5);
    }
    c /= 16.0;
    if (uMode > 1.5) {
      // The stone keeps the sun off the ledge, and its colours fall there instead. They spread and die away.
      float here = smoothstep(1.0, 0.25, vUv.y);
      vec2 foot = vec2((vUv.x - uFoot) * uWide.x, vUv.y * uWide.y);
      foot = (foot / uWide.y - vec2(0.0, 0.05)) * vec2(5.5, 16.0);
      float stand = exp(-dot(foot, foot));
      here *= smoothstep(0.0, 0.03, vUv.y);
      c.rgb *= 0.62 * here * (1.0 - 0.7 * stand);
      c.a = max(c.a * 0.86 * here, 0.85 * stand);
    } else if (uMode > 0.5) {
      vec3 ray = vWorld - uEye;
      vec3 hit = uEye + ray * (uEye.y / max(1e-3, uEye.y - vWorld.y));
      c *= (0.03 + 0.24 * pow(1.0 - clamp(uEye.y / length(hit - uEye), 0.0, 1.0), 4.0)) * smoothstep(0.8, 0.1, vUv.y);
      c.a = 0.0;
    }
    gl_FragColor = vec4(c.rgb * uBright, c.a * uShown);
  }
`;

/** The evening outside the window, far out of focus. Places are measured from the far edge of the ledge, straight behind the stone. */
const EVENING = /* glsl */ `
  uniform float uDusk;
  vec3 evening(float x, float h, float soft) {
    float up = max(h, 0.0);
    vec3 c = mix(vec3(0.016, 0.011, 0.030), vec3(0.0016, 0.0028, 0.0110), smoothstep(0.02, 0.20, up));
    c += vec3(0.20, 0.050, 0.028) * exp(-up * 19.0) * (0.35 + 0.65 * exp(-x * x * 9.0));
    // the sun itself is hidden by the stone
    vec2 d = vec2(x, h - 0.085);
    c += vec3(0.60, 0.23, 0.12) * exp(-length(d) * 19.0) + vec3(0.040, 0.013, 0.014) * exp(-length(d) * 7.0);
    // two rows of hills
    float far = 0.050 + 0.014 * sin(x * 7.0 + 1.0) + 0.006 * sin(x * 19.0);
    float close = 0.022 + 0.012 * sin(x * 5.0 + 4.0) + 0.004 * sin(x * 23.0 + 1.0);
    c = mix(c, c * 0.42 + vec3(0.010, 0.0050, 0.0080), smoothstep(soft, -soft, h - far));
    c = mix(c, vec3(0.0060, 0.0036, 0.0060), 0.85 * smoothstep(soft, -soft, h - close));
    // the frame of the window
    float bar = min(abs(abs(x) - 0.272) - 0.0085, h - 0.007);
    c = mix(c, vec3(0.0020, 0.0016, 0.0024) + c * 0.05, smoothstep(0.5 * soft, -0.5 * soft, bar));
    return c * uDusk;
  }
`;
export const SKY_VERTEX = /* glsl */ `
  uniform mat4 uUnproject;
  varying vec3 vRay;
  void main() { vec4 a = uUnproject * vec4(position.xy, 1.0, 1.0); vRay = a.xyz / a.w; gl_Position = vec4(position.xy, 1.0, 1.0); }
`;
export const SKY_FRAGMENT = /* glsl */ `
  varying vec3 vRay;
  uniform float uLow;
  ${EVENING}
  void main() {
    float far = max(0.2, -vRay.z);
    gl_FragColor = vec4(evening(vRay.x / far, vRay.y / far + uLow, 0.010), 1.0);
  }
`;

/** A ledge of honed limestone, and the thin dark metal stands */
export const SOLID_VERTEX = /* glsl */ `
  varying vec3 vWorld;
  varying vec3 vNormal2;
  void main() { vec4 w = modelMatrix * vec4(position, 1.0); vWorld = w.xyz; vNormal2 = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * w; }
`;
export const LEDGE_FRAGMENT = /* glsl */ `
  varying vec3 vWorld;
  varying vec3 vNormal2;
  uniform vec3 uEye;
  uniform float uLight;
  uniform float uMetal; // 1 for the stands
  uniform float uShown;
  ${NOISE}
  ${EVENING}
  void main() {
    vec3 v = normalize(vWorld - uEye);
    vec3 n = normalize(vNormal2);
    vec3 c;
    if (uMetal > 0.5) {
      vec3 r = reflect(v, n);
      float back = pow(1.0 - clamp(dot(-v, n), 0.0, 1.0), 3.0);
      c = vec3(0.0035, 0.0032, 0.0040) + vec3(0.30, 0.13, 0.065) * back * (1.0 - 0.72 * step(0.5, n.y)) + vec3(0.05, 0.03, 0.018) * uLight * pow(max(0.0, r.y), 6.0);
      c += vec3(0.020, 0.024, 0.034) * pow(max(0.0, dot(n, normalize(vec3(-0.5, 0.5, 0.7)))), 12.0);
      c *= uDusk;
    } else {
      vec2 q = vWorld.xz;
      float vein = cloud(q * 1.1 + 2.0 * cloud(q * 0.9));
      float fine = cloud(q * 13.0 + 4.0);
      float speck = noise(q * 85.0);
      float pale = (0.55 + 0.55 * vein) * (0.82 + 0.25 * fine + 0.10 * speck);
      // Low sun from behind, weaker towards the room
      float near = vWorld.z + 1.0;
      float sun = exp(-max(0.0, near) * 0.42 - max(0.0, near) * max(0.0, near) * 0.05) * (0.25 + 0.75 * exp(-q.x * q.x * 0.045));
      // the bars of the window cast their shadows too
      float bar = smoothstep(0.10, 0.34, abs(abs(q.x) - 1.95));
      c = pale * (vec3(0.105, 0.053, 0.035) * sun * (0.45 + 0.55 * bar) * uDusk + vec3(0.0030, 0.0036, 0.0078));
      n = normalize(n + 0.030 * vec3(fine - 0.5, 0.0, vein - 0.5));
      vec3 r = reflect(v, n);
      float far = max(0.15, -r.z);
      c = mix(c, vec3(0.0020, 0.0016, 0.0024), smoothstep(-4.3, -4.95, q.y));
      c += evening(r.x / far, r.y / far, 0.05) * (0.03 + 0.55 * pow(1.0 - clamp(dot(-v, n), 0.0, 1.0), 4.0));
    }
    gl_FragColor = vec4(c, uShown);
  }
`;

/** Lines of light on the face of the stone: the living line, and the arrows of its speed */
export const LIGHT_VERTEX = /* glsl */ `
  attribute vec3 across; // −1 to 1 over the width, along 0 to 1, and how strongly it shines
  varying vec3 vAcross;
  void main() { vAcross = across; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`;
export const LIGHT_FRAGMENT = /* glsl */ `
  varying vec3 vAcross;
  uniform vec3 uInk;
  uniform float uShow;
  uniform float uDrawn;  // share of the line that has been drawn
  uniform float uNeedle; // 1 for the arrows
  void main() {
    float a = abs(vAcross.x);
    float w = fwidth(vAcross.x);
    float core = uNeedle > 0.5 ? smoothstep(1.0, 1.0 - 2.0 * w, a) : smoothstep(0.17 + w, 0.17 - w * 0.5, a) + 0.20 * exp(-a * a * 9.0) * (1.0 - a);
    float here = smoothstep(uDrawn, uDrawn - 0.004, vAcross.y);
    float tip = uNeedle > 0.5 || uDrawn > 1.0 ? 0.0 : 2.5 * exp(-max(0.0, uDrawn - vAcross.y) * 90.0) * here;
    float b = core * here * (1.0 + tip) * vAcross.z * uShow;
    gl_FragColor = vec4(uInk * b, b * 0.55);
  }
`;
