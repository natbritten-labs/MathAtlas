import { MEAN_INDEX, NOTCH, ZONES } from '@/lib/lemons-and-signals/train';

const f = (x: number) => x.toFixed(4);
/** One turn of the stem picture, in eye units: the stem repeats after this many barbs */
const STEM_BARBS = 48;
/** Barbs along the shaft for each eye unit */
const DENSE = 32;
export const STEM_LONG = STEM_BARBS / DENSE;
/** How far from the shaft a picture of a feather reaches */
export const HALF_WIDE = 1.2;
/** The spacings that the table of colours covers, and the smallest part of the head-on wavelength */
export const LUT = { from: 112, to: 196, least: 0.78 };

export const NOISE = /* glsl */ `
  float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  float fbm(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { s += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= 0.5; } return s; }
`;

/** What comes back from rods a given distance apart, by the law in lib/lemons-and-signals/train.ts */
export const IRIDESCENCE = /* glsl */ `
  uniform sampler2D uLut;
  vec3 iridescent(float spacing, float sinIn, float sinOut) {
    const float N2 = ${f(MEAN_INDEX ** 2)};
    float part = (sqrt(N2 - sinIn * sinIn) + sqrt(N2 - sinOut * sinOut)) / ${f(2 * MEAN_INDEX)};
    return texture2D(uLut, vec2((spacing - ${f(LUT.from)}) / ${f(LUT.to - LUT.from)}, (part - ${f(LUT.least)}) / ${f(1 - LUT.least)})).rgb;
  }
`;

/**
 * A feather by formula. Places are in units of the eye’s size, with the middle
 * of the eye at 0 and the tip up. Each barb is a line along which \`strand\` is
 * constant; it leaves the shaft sideways, then bends towards the tip.
 */
export const PLUME = /* glsl */ `
  const float TIP = 0.20;
  uniform int uKind; // 0 an eye, 1 a fishtail, 2 the stem, which repeats
  float strand(vec2 p, float lean) {
    vec2 d = vec2(abs(p.x), p.y - TIP);
    if (uKind == 2) return -2.0 * p.y + lean * d.x + 0.30 * d.x * d.x;
    return length(d) - d.y + lean * d.x;
  }
  // Which way the barb runs, outwards
  vec2 along(vec2 p) {
    vec2 d = vec2(abs(p.x), p.y - TIP);
    float r = max(length(d), 1e-3);
    vec2 g = vec2(d.x / r + 1.25, d.y / r - 1.0);
    return normalize(vec2(-g.y * (p.x < 0.0 ? -1.0 : 1.0), g.x));
  }
  float heartEdge(vec2 q) { float a = atan(q.x, -q.y) / ${f(NOTCH.wide)}; return 1.0 - ${f(NOTCH.deep)} * exp(-a * a); }

  struct Plume { float cover, spacing, light, quill; vec2 lie; float round; };

  Plume plume(vec2 p, float pixel) {
    Plume o;
    float side = p.x < 0.0 ? 7.0 : 0.0;
    float wrap = uKind == 2 ? ${f(STEM_BARBS)} : 1e4;
    // ---- how far out of the closed vane
    float out_;
    if (uKind == 0) out_ = length(p / vec2(${f(ZONES[0].w)}, p.y > 0.0 ? ${f(ZONES[0].h)} : 0.80));
    else if (uKind == 1) out_ = 1.0 + 0.6 * abs(p.x);
    else out_ = 1.4 + abs(p.x);
    float loose = smoothstep(0.97, 1.5, out_);

    float cover = 0.0, best = 0.0, spacing = 160.0, light = 0.0, ring = 0.0;
    for (int layer = 0; layer < 2; layer++) {
      // The second layer lies under the first, and crosses it where the barbs are loose
      float lean = layer == 0 ? 1.25 : 1.25 - 0.45 * loose;
      float bend = uKind == 2 ? 0.0 : loose * 0.05 * (noise(p * 5.0 + side + float(layer) * 9.0) - 0.5);
      float c = (strand(p, lean) + bend) * ${f(DENSE / 2)} + float(layer) * 0.5;
      if (uKind == 2) c += 0.8 * sin(6.2832 * c / ${f(STEM_BARBS)} * 7.0 + abs(p.x) * 6.0 + side) * abs(p.x);
      float n = floor(c), t = fract(c) - 0.5;
      float id = mod(n, wrap) + side * 211.0 + float(layer) * 577.0;
      float h = hash(vec2(id, 3.7)), h2 = hash(vec2(id, 9.1));
      // Loose barbs hang together in twos and threes
      float clump = hash(vec2(floor(id / 3.0), 5.3));
      float px = pixel * ${f(DENSE / 2)} * 2.2;
      float wide = mix(0.5, (layer == 0 ? 0.22 : 0.15) + 0.12 * h2, loose);
      float edge = max(px, 0.02);
      float thin = smoothstep(0.15, 0.55, hash(vec2(floor(id / 3.0), 8.9)) + 0.25 * h);
      float a = loose < 0.001 ? 1.0 : 1.0 - smoothstep(wide - edge * 0.5, wide + edge * 0.5, abs(t + (clump - 0.5) * 0.5 * loose));
      a *= min(1.0, mix(1.0, 2.0 * wide / max(px, 1e-3), smoothstep(0.7, 1.6, px) * loose) );
      if (px > 1.0) a = mix(a, 2.0 * wide, smoothstep(1.0, 2.0, px) * loose);
      // Where each barb ends
      float far;
      if (uKind == 0) far = length(vec2(p.x / 0.98, max(p.y, 0.0) / 1.12)) - (0.80 + 0.30 * h);
      else if (uKind == 1) far = max(p.y - (-0.42 + 1.22 * abs(p.x) + 0.16 * h), abs(p.x) - (0.80 + 0.22 * h2));
      else far = abs(p.x) - (0.42 + 0.72 * h * h);
      a *= 1.0 - smoothstep(-0.05, 0.05, far);
      a *= mix(1.0, thin, loose);
      if (layer == 1) a *= loose;

      float s = 160.0, l = 0.4, r = 0.0;
      if (uKind == 0) {
        // The rings, each barb a little out of step with the next
        vec2 q = p * (1.0 + 0.035 * (h - 0.5));
        float soft = 0.022 + pixel * 0.5;
        s = mix(159.0, 182.0, smoothstep(1.0, 1.45, out_ + 0.4 * (h2 - 0.5)));
        l = mix(0.58, 0.14, smoothstep(1.0, 1.42, out_));
        ${ZONES.map((z, i) => `{ vec2 v = (q - vec2(0.0, ${f(z.y)})) / vec2(${f(z.w)}, ${f(z.h)}); float e = ${i === ZONES.length - 1 ? 'heartEdge(v)' : '1.0'};
          float m = 1.0 - smoothstep(-soft, soft, (length(v) - e) * ${f(Math.min(z.w, z.h))});
          s = mix(s, ${f(z.spacing)}, m); l = mix(l, ${f(z.light)}, m); ${i > 0 ? `r = max(r, m * exp(-pow((length(v) - e) * 9.0, 2.0)));` : ''} }`).join('\n        ')}
        l *= 1.0 - 0.18 * r;
      } else if (uKind == 1) {
        float tip = smoothstep(-0.9, 0.5, p.y - 0.6 * abs(p.x));
        s = mix(164.0, 182.0, tip * h2); l = mix(0.14, 0.42, tip) * (0.6 + 0.8 * h);
      } else {
        s = 160.0 + 24.0 * h2; l = 0.045 + 0.17 * h * h + 0.05 * abs(p.x);
      }
      // A barb is round, and its fine side branches show close by
      float dome = sqrt(max(0.0, 1.0 - 3.2 * t * t));
      l *= mix(mix(0.50, 1.12, dome), 0.90, smoothstep(0.25, 0.9, px)) * (0.84 + 0.32 * h) * mix(1.0, 0.45 + 1.1 * clump, loose);
      float show = layer == 0 ? 1.0 : 1.0 - cover;
      cover += a * show;
      spacing = mix(spacing, s, a * show / max(cover, 1e-3));
      light += l * a * show * (layer == 0 ? 1.0 : 0.6);
      if (layer == 0) ring = t;
    }
    o.cover = clamp(cover, 0.0, 1.0);
    o.light = light / max(o.cover, 1e-3);
    // The shaft, pale and tapering, which ends inside the eye
    float end = uKind == 1 ? -0.30 : TIP - 0.18;
    float wide = uKind == 2 ? 0.030 : 0.030 * smoothstep(end + 0.05, -1.4, p.y) + 0.004;
    float q = 1.0 - smoothstep(wide - pixel, wide + pixel, abs(p.x));
    q *= 1.0 - smoothstep(end - 0.1, end, p.y);
    q *= min(1.0, wide / pixel);
    o.quill = q * (uKind == 0 ? mix(0.25, 1.0, smoothstep(-0.25, -0.75, p.y)) : 1.0);
    o.cover = max(o.cover, q);
    o.spacing = spacing;
    o.lie = along(p);
    o.round = ring;
    return o;
  }
`;

export const BAKE_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;
/** The picture of a feather, kept as spacings and not as colours: spacing, light and shaft, each times the cover, and the cover */
export const BAKE_FRAGMENT = /* glsl */ `
  uniform vec4 uFrame; // where the picture starts, and how large it is
  uniform float uPixel;
  varying vec2 vUv;
  ${NOISE}
  ${PLUME}
  void main() {
    vec4 sum = vec4(0.0);
    for (int i = 0; i < 4; i++) {
      vec2 at = uFrame.xy + vUv * uFrame.zw + (vec2(float(i % 2), float(i / 2)) - 0.5) * 0.5 * uPixel;
      Plume o = plume(at, uPixel);
      sum += vec4((o.spacing - ${f(LUT.from)}) / ${f(LUT.to - LUT.from)}, o.light, o.quill, 1.0) * o.cover;
    }
    gl_FragColor = sum / 4.0;
  }
`;
