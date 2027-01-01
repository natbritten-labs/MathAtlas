import { COLUMN, CROWDED } from './layout';
import { DOWN } from './lettering';
import { BANK, DU, FAR, NEAR, SAMPLES, SHEET_HALF, U0, U1 } from './way';

const f = (x: number) => x.toFixed(4);

/** The sheet, its light, and the course of the sea: shared by everything that lies on the chart */
const CHART = /* glsl */ `
  uniform float uTime, uRolled, uPixel, uRun, uRunOn, uSheen;
  uniform vec2 uRunAt;
  uniform vec3 uLight; // the way to the lamp, which is carried slowly to and fro
  uniform sampler2D uGrain;
  uniform highp sampler2D uWay;
  float sq(float x) { return x * x; }
  // How the vellum lies: never quite flat
  float lift(vec2 p) {
    return 0.10 + 0.060 * sin(p.x * 0.31 + 0.7) * cos(p.y * 0.38 + 0.3) + 0.026 * sin(p.x * 0.83 + p.y * 0.6) + 0.018 * sin(p.y * 1.25 - p.x * 0.22);
  }
  vec3 onTable(vec2 p, float up) { return vec3(p.x, lift(p) + up, -p.y); }
  // x and y on the sheet, the direction of the current, and how large the chart is drawn here
  vec4 wayAt(float u) {
    float g = clamp((u - ${f(U0)}) / ${DU.toFixed(7)}, 0.0, ${f(SAMPLES - 1.01)}); int i = int(g);
    return mix(texelFetch(uWay, ivec2(i, 0), 0), texelFetch(uWay, ivec2(i + 1, 0), 0), fract(g));
  }
  vec2 onSheet(vec2 c, vec4 w) { return w.xy + vec2(-sin(w.z), cos(w.z)) * c.y * w.w; }
  // One pool of lamplight, and dusk beyond it
  float lamps(vec2 p) {
    float pool = exp(-sq((p.x + 1.5) / 16.5) - sq((p.y - 11.0) / 14.5));
    float l = 0.085 + 1.50 * pool;
    l += 0.50 * uRunOn * exp(-dot(p - uRunAt, p - uRunAt) / 5.0);
    return l + uSheen * (0.55 + 0.35 * sin(p.x * 0.35 + p.y * 0.3 - uTime * 3.0));
  }
  const vec3 WARM = vec3(1.0, 0.79, 0.52);
  const vec3 DUSK = vec3(0.016, 0.021, 0.034);
  vec2 turnBy(vec2 a, vec2 b) { return vec2(a.x * b.x - a.y * b.y, a.x * b.y + a.y * b.x); }
  // How far out the coast lies in direction q: every island has bays and headlands of its own
  float coast(vec2 q, float seed) {
    float l = length(q);
    vec2 n = l > 1e-5 ? q / l : vec2(1.0, 0.0), n2 = turnBy(n, n), n3 = turnBy(n2, n), n4 = turnBy(n2, n2), n7 = turnBy(n4, n3), n11 = turnBy(n7, n4);
    float a = seed * 6.283, b = seed * 41.0, c = seed * 97.0, d = seed * 173.0, e = seed * 311.0;
    float s = 1.0 + 0.14 * dot(n2, vec2(cos(a), sin(a))) + 0.085 * dot(n3, vec2(cos(b), sin(b))) + 0.05 * dot(n4, vec2(cos(c), sin(c)));
    return s + 0.034 * dot(n7, vec2(cos(d), sin(d))) + 0.022 * dot(n11, vec2(cos(e), sin(e)));
  }
  float seedOf(float p, float k) { return fract(p * 0.3719 + k * 0.6180 + 0.13); }
  // Leaf laid on gesso: it mirrors a dark room and one lamp, and the burnisher has left its marks
  vec3 leaf(vec3 n, vec3 view, vec3 metal, float light, float polish) {
    vec3 l = normalize(uLight), r = reflect(-view, n);
    float s = max(dot(r, l), 0.0);
    float lamp = polish * (pow(s, 60.0) * 3.2 + pow(s, 14.0) * 1.05) + pow(s, 4.0) * 0.34;
    float room = 0.055 + 0.15 * smoothstep(0.1, 1.0, r.y) + 0.16 * sq(max(dot(n, l), 0.0));
    float shine = (room + lamp) * (0.10 + light) * 1.7;
    return mix(metal * metal * 0.9, metal, min(1.0, shine * 1.3)) * shine / (1.0 + 0.20 * shine);
  }
  // Fine cracks in old gesso
  float cracks(vec2 p) {
    float a = texture2D(uGrain, p * 0.9).g, b = texture2D(uGrain, p * 1.3 + 0.37).b;
    return max(smoothstep(0.014, 0.0, abs(a - 0.5)), smoothstep(0.012, 0.0, abs(b - 0.47)));
  }
`;

/** Calfskin: mottled, with the lie of its fibres, veins and pores */
const SKIN = /* glsl */ `
  vec3 vellum(vec2 p, out float rough) {
    vec4 g0 = texture2D(uGrain, p * 0.031), g1 = texture2D(uGrain, p * 0.17 + 0.3), g2 = texture2D(uGrain, mat2(0.94, 0.34, -0.34, 0.94) * p * vec2(0.42, 2.9)), g3 = texture2D(uGrain, p * 2.1), g4 = texture2D(uGrain, mat2(0.5, -0.87, 0.87, 0.5) * p * vec2(0.5, 4.3));
    float fibre = smoothstep(0.56, 0.78, g2.r) + 0.7 * smoothstep(0.60, 0.80, g4.g), vein = smoothstep(0.028, 0.0, abs(g1.b - 0.5)) * smoothstep(0.45, 0.7, g0.g);
    vec3 c = mix(vec3(0.60, 0.43, 0.245), vec3(0.86, 0.71, 0.485), clamp(0.15 + 0.85 * g0.r + 0.45 * (g1.r - 0.5), 0.0, 1.0));
    c *= 0.94 + 0.16 * (g3.b - 0.5) + 0.10 * fibre;
    c = mix(c, vec3(0.44, 0.27, 0.13), 0.13 * vein + 0.34 * smoothstep(0.66, 0.90, g0.b + 0.15 * (g1.a - 0.5)) + 0.10 * smoothstep(0.70, 0.80, g3.g));
    rough = 0.6 * g2.r + 0.4 * g3.r;
    return c;
  }
`;

/** The distance to the nearest coast, for the ink and the shadows on the water */
const COASTS = /* glsl */ `
  uniform sampler2D uColumns, uFind, uBig;
  // In a bend, places on the inner side lie closer together than the chart says
  float squeeze; vec2 heading;
  vec2 off(vec2 q) { q.x *= squeeze; return q; }
  float round_(vec2 q, float r, float seed) { q = off(q); return length(q) - r * coast(turnBy(q, heading), seed); }
  // The nearest island of a row or a net, and the one beyond it while they are large enough to tell
  float smallCoast(vec2 c, vec4 a, vec4 b, inout float r) {
    float q = c.y / b.x, lo = -floor((a.y - 1.0) / 2.0), hi = floor(a.y / 2.0), k = clamp(floor(q + 0.5), lo, hi);
    r = b.y;
    float d = round_(c - vec2(a.x, k * b.x), b.y, seedOf(a.y, k));
    if (a.y < 24.0) { float n = clamp(k + (q > k ? 1.0 : -1.0), lo, hi); d = min(d, round_(c - vec2(a.x, n * b.x), b.y, seedOf(a.y, n))); }
    return d;
  }
  float crowd(vec2 c, vec4 a, vec4 b) {
    if (a.y > ${f(CROWDED + 0.5)}) return 99.0;
    vec2 q = vec2((c.x - a.x) / (0.95 * b.x) - 1.0, c.y / b.x), lo = vec2(0.0, -floor((a.y - 1.0) / 2.0)), hi = vec2(max(0.0, (a.y - 3.0) / 2.0), floor(a.y / 2.0));
    if (a.y < 2.5) lo.y = 1.0;
    vec2 m = clamp(floor(q + 0.5), lo, hi), n = clamp(m + sign(q - m), lo, hi);
    float d = 99.0;
    for (int i = 0; i < 4; i++) {
      vec2 w = vec2(i < 2 ? m.x : n.x, i == 0 || i == 2 ? m.y : n.y);
      d = min(d, round_(c - vec2(a.x + b.x * (0.95 + 0.95 * w.x), w.y * b.x), b.z, seedOf(a.y + 0.37 * (w.x + 1.0), w.y)));
    }
    return d;
  }
  float coastAt(vec2 c, int i, vec4 a0, vec4 a1, vec4 b0, vec4 b1, out float r) {
    float ra, rb, a = smallCoast(c, a0, a1, ra), b = smallCoast(c, b0, b1, rb), d = a;
    r = ra;
    if (b < d) { d = b; r = rb; }
    a = crowd(c, a0, a1);
    if (a < d) { d = a; r = a1.z; }
    for (int s = 0; s < 3; s++) {
      vec4 g = texelFetch(uBig, ivec2(i, s), 0);
      if (g.z > 0.001) { a = round_(c - g.xy, g.z, g.w); if (a < d) { d = a; r = g.z; } }
    }
    return d;
  }
`;

const LINE = /* glsl */ `
  float line(float d, float w, float px) { return clamp((w - abs(d)) / px + 0.5, 0.0, 1.0) * min(1.0, 2.0 * w / px + 0.25); }
`;

export const SHEET = {
  vertexShader: /* glsl */ `
    ${CHART}
    uniform float uCurl;
    varying vec2 vC; varying vec3 vP; varying vec3 vN; varying float vBend;
    // A corner that has been rolled so long that it will not lie down
    void curl(vec2 corner, float depth, float r, vec2 away, inout vec2 p, inout float up, inout vec3 n) {
      float d = dot(p - corner, away) + depth;
      if (d <= 0.0) return;
      float a = min(d / r, 3.6) * uCurl;
      vec2 flatTo = p - away * d;
      p = flatTo + away * mix(d, r * sin(a), uCurl);
      up += r * (1.0 - cos(a)) * uCurl;
      n = vec3(-away.x * sin(a), cos(a), away.y * sin(a));
      vBend = a;
    }
    void main() {
      vC = vec2(position.x, -position.z);
      vBend = 0.0;
      vec2 p = vC; float up = 0.0, k = 0.05;
      vec3 n = normalize(vec3(-(lift(p + vec2(k, 0.0)) - lift(p)) / k, 1.0, (lift(p + vec2(0.0, k)) - lift(p)) / k));
      curl(vec2(${f(SHEET_HALF)}, ${f(FAR)}), 4.6, 1.15, normalize(vec2(0.80, 0.60)), p, up, n);
      curl(vec2(${f(-SHEET_HALF)}, ${f(NEAR + 6)}), 1.5, 1.0, vec2(-1.0, 0.0), p, up, n);
      vec3 w = onTable(p, up);
      vP = w; vN = n;
      gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    ${CHART}
    ${SKIN}
    ${LINE}
    uniform float uCurl;
    varying vec2 vC; varying vec3 vP; varying vec3 vN; varying float vBend;
    float rhumb(vec2 q, float px) {
      float l = length(q), a = atan(q.y, q.x) / 6.28318 * 32.0;
      float d = abs(fract(a + 0.5) - 0.5) / 32.0 * 6.28318 * l;
      return line(d, 0.006, px) * smoothstep(2.1, 2.6, l) * exp(-l * 0.05);
    }
    void main() {
      vec2 c = vC;
      if (c.y > uRolled) discard;
      vec4 e1 = texture2D(uGrain, c * 0.11), e2 = texture2D(uGrain, c * 0.63);
      vec2 near = vec2(${f(SHEET_HALF)} - abs(c.x), min(c.y - ${f(NEAR)}, ${f(FAR)} - c.y));
      float edge = min(near.x, near.y) - 0.16 + (e1.r - 0.5) * 0.24 + (e2.g - 0.5) * 0.07;
      if (edge < 0.0) discard;
      vec2 fx = dFdx(c), fy = dFdy(c);
      float px = max(1e-4, sqrt(abs(fx.x * fy.y - fx.y * fy.x))), rough;
      vec3 skin = vellum(c, rough), col = skin;
      // handled for centuries: brown along the edges
      col = mix(col, vec3(0.30, 0.155, 0.062), 0.62 * exp(-edge * 1.15) + 0.16 * exp(-edge * 0.28) * e1.g);
      vec3 ink = vec3(0.085, 0.040, 0.020);
      bool back = !gl_FrontFacing;
      float gilt = 0.0;
      if (!back) {
        // ---- border: rules, a scale of fine steps, and a plait
        float in2 = min(near.x, near.y) - 0.62, along = near.x < near.y ? c.y : c.x, away = near.x < near.y ? near.x : near.y;
        float rule = max(max(line(in2, 0.012, px), line(in2 - 0.085, 0.006, px)), max(line(in2 - 0.24, 0.006, px), max(line(in2 - 0.76, 0.006, px), line(in2 - 0.84, 0.014, px))));
        float stepw = max(0.5 * px, 1e-3), tick = clamp((abs(fract(along * 2.0) - 0.5) - 0.25) / (2.0 * stepw) + 0.5, 0.0, 1.0);
        float scale = tick * step(0.125, in2) * step(in2, 0.200);
        float w = along * 3.1416 * 1.35, m = in2 - 0.50, amp = 0.155;
        float s1 = amp * sin(w), s2 = -s1, slope1 = sqrt(1.0 + sq(amp * 3.1416 * 1.35 * cos(w)));
        float over = step(0.0, sin(w * 0.5)) , a1 = (m - s1) / slope1, a2 = (m - s2) / slope1;
        float cord1 = line(abs(a1) - 0.030, 0.0065, px), cord2 = line(abs(a2) - 0.030, 0.0065, px), body1 = step(abs(a1), 0.034), body2 = step(abs(a2), 0.034);
        float plait = mix(max(cord1, cord2 * (1.0 - body1)), max(cord2, cord1 * (1.0 - body2)), step(0.0, cos(w)));
        float bud = line(length(vec2((fract(w / 3.14159) - 0.5) * 3.14159 / (3.1416 * 1.35), m)), 0.030, px);
        float inked = max(rule, max(scale * 0.86, plait));
        float corner = step(0.86, near.x - 0.0) * step(0.86, near.y);
        col = mix(col, ink, 0.78 * inked * (0.7 + 0.5 * e2.r) * smoothstep(-0.35, -0.30, in2 - 0.0));
        gilt = bud * 0.9 + (body1 + body2) * 0.0 * corner;
        // lines of the winds
        float winds = (rhumb(c - vec2(-19.5, 1.9), px) + rhumb(c - vec2(19.4, 16.0), px)) * step(0.90, in2);
        col = mix(col, vec3(0.34, 0.10, 0.045), 0.30 * min(winds, 1.0));
      } else col = mix(col, skin * vec3(0.93, 0.88, 0.80), 0.8);

      // ---- light
      vec2 k = vec2(0.02, 0.0);
      float g = texture2D(uGrain, c * 0.9).r, gx = texture2D(uGrain, (c + k) * 0.9).r, gy = texture2D(uGrain, (c + k.yx) * 0.9).r;
      vec3 n = normalize(back ? -vN : vN);
      n = normalize(n + vec3((g - gx) * 0.9 + (rough - 0.5) * 0.07, 0.0, (gy - g) * 0.9));
      vec3 l = normalize(uLight), view = normalize(cameraPosition - vP);
      float facing = max(dot(n, l), 0.0), light = lamps(vec2(vP.x, -vP.z));
      // a little light comes through the skin where it stands up
      facing = max(facing, 0.34 * smoothstep(0.5, 1.6, vBend));
      // the shadow that a curled corner throws on the sheet
      float d1 = dot(c - vec2(${f(SHEET_HALF)}, ${f(FAR)}), normalize(vec2(0.80, 0.60))) + 4.6;
      float shade = uCurl * 0.55 * smoothstep(-1.5, -0.1, d1) * step(d1, 0.0);
      float roll = smoothstep(0.0, 2.2, uRolled - c.y);
      vec3 lit = WARM * light * (0.12 + 1.30 * facing) * (1.0 - shade) * (0.3 + 0.7 * roll) + DUSK;
      vec3 outc = col * lit;
      outc += WARM * light * 0.05 * pow(max(dot(n, normalize(view + l)), 0.0), 18.0) * (1.0 - shade);
      outc = mix(outc, leaf(n, view, vec3(1.0, 0.64, 0.20), light, 0.6), clamp(gilt, 0.0, 1.0) * 0.85);
      outc *= 0.45 + 0.55 * smoothstep(0.0, 0.05, edge);
      gl_FragColor = vec4(outc, 1.0);
    }
  `,
};

/** The sea, painted and engraved on the sheet along its winding course */
export const SEA = {
  vertexShader: /* glsl */ `
    ${CHART}
    varying vec2 vC; varying vec3 vP; varying vec4 vWay; varying vec3 vN; varying float vSqueeze;
    void main() {
      vC = position.xy;
      vec4 w = wayAt(vC.x), w2 = wayAt(vC.x + 0.25);
      vec2 p = onSheet(vC, w);
      vSqueeze = max(0.05, 1.0 - (w2.z - w.z) / 0.25 * vC.y);
      vWay = w;
      float k = 0.05;
      vN = normalize(vec3(-(lift(p + vec2(k, 0.0)) - lift(p)) / k, 1.0, (lift(p + vec2(0.0, k)) - lift(p)) / k));
      vP = onTable(p, 0.004);
      gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    ${CHART}
    ${COASTS}
    ${LINE}
    uniform vec4 uPick;
    uniform float uColumn, uColumnOn;
    varying vec2 vC; varying vec3 vP; varying vec4 vWay; varying vec3 vN; varying float vSqueeze;
    // A flow past a round island: the same lines that a stream would take
    float past(vec2 q, float r) { q = off(q); float m = dot(q, q), e = m / (r * r * 8.0); return e < 1.0 ? q.y * min(r * r * 1.35 / max(m, 1e-5), 1.0) * sq(1.0 - e) : 0.0; }
    float pastColumn(vec2 c, vec4 a, vec4 b) {
      float s = 0.0, k0 = floor(c.y / b.x + 0.5), lo = -floor((a.y - 1.0) / 2.0), hi = floor(a.y / 2.0);
      for (float j = -1.0; j < 1.5; j++) { float k = k0 + j; if (k >= lo && k <= hi) s += past(c - vec2(a.x, k * b.x), b.y); }
      return s;
    }
    void main() {
      vec2 c = vC, p = vec2(vP.x, -vP.z);
      if (p.y > uRolled) discard;
      squeeze = vSqueeze; heading = vec2(cos(vWay.z), sin(vWay.z));
      vec4 g0 = texture2D(uGrain, p * 0.05), g1 = texture2D(uGrain, p * 0.31), g2 = texture2D(uGrain, p * 1.1), g3 = texture2D(uGrain, p * 4.1);
      vec2 fx = dFdx(c) * vec2(squeeze, 1.0), fy = dFdy(c) * vec2(squeeze, 1.0);
      float px = max(1e-4, sqrt(0.5 * (dot(fx, fx) + dot(fy, fy)))), fine = max(1e-4, sqrt(abs(fx.x * fy.y - fx.y * fy.x)));

      // ---- the bank: a painter's edge, following a drawn shore
      float side = clamp(c.y * 0.5, -1.0, 1.0), shore = 0.11 * sin(c.x * 0.83 + side * 2.0) + 0.08 * sin(c.x * 1.97 + side) + 0.045 * sin(c.x * 4.3 + side * 4.0) + 0.05 * (g2.r - 0.5);
      shore *= smoothstep(0.0, 0.55, squeeze);
      float u0 = ${f(U0 + BANK + 0.6)}, u1 = ${f(U1 - BANK - 0.3)}, reach = c.x < u0 ? length(vec2(c.x - u0, c.y)) : c.x > u1 ? length(vec2(c.x - u1, c.y)) : abs(c.y);
      float bank = ${f(BANK)} + shore - reach;
      if (bank < -0.55) discard;

      // ---- which columns are these
      int i = int(texelFetch(uFind, ivec2(int(clamp((c.x + 7.0) * 10.0, 0.0, 4095.0)), 0), 0).r);
      if (texelFetch(uColumns, ivec2(i, 0), 0).x > c.x && i > 0) i--;
      vec4 a0 = texelFetch(uColumns, ivec2(i, 0), 0), a1 = texelFetch(uColumns, ivec2(i, 1), 0);
      int i2 = min(i + 1, ${COLUMN.length - 1});
      vec4 b0 = texelFetch(uColumns, ivec2(i2, 0), 0), b1 = texelFetch(uColumns, ivec2(i2, 1), 0);
      float r, r2, d = coastAt(c, i, a0, a1, b0, b1, r);

      // ---- azurite, ground coarse and laid wet: it gathers at every shore and dries lighter in the open
      float unit = clamp(r * 0.27, 0.010, 0.072), close = exp(-max(d, 0.0) / (unit * 2.4)), edge = exp(-max(bank, 0.0) / 0.13);
      vec3 blue = mix(vec3(0.010, 0.072, 0.200), vec3(0.018, 0.145, 0.275), smoothstep(0.10, 0.90, g0.a + 0.35 * (g1.g - 0.5)));
      blue = mix(blue, vec3(0.055, 0.245, 0.320), 0.45 * smoothstep(0.42, 0.95, g0.r + 0.3 * (g1.r - 0.5)));
      blue *= vec3(0.66, 0.70, 0.84) * (0.84 + 0.34 * g3.b + 0.16 * (g2.b - 0.5));
      blue = mix(blue, vec3(0.004, 0.024, 0.085), 0.62 * edge);
      // the shallows, in green earth
      vec3 col = mix(blue, vec3(0.175, 0.385, 0.330), 0.72 * close * step(0.0, d));
      col = mix(col, vec3(0.44, 0.50, 0.36), 0.30 * exp(-max(d, 0.0) / (unit * 0.8)));

      // ---- engraved water
      vec3 pale = vec3(0.42, 0.58, 0.58);
      float near = exp(-max(d, 0.0) / (unit * 3.6));
      float t = d / (unit * (0.62 + 0.75 * max(d, 0.0) / (unit * 5.0))) - uTime * 0.10, rings = abs(fract(t) - 0.5), wide = min(fwidth(t), px / unit * 1.9);
      float cut = smoothstep(0.34, 0.52, texture2D(uGrain, p * 1.7).b + 0.45 * near);
      float ring = clamp((0.085 * near - rings) / max(wide, 1e-3) + 0.5, 0.0, 1.0) * cut * smoothstep(0.7, 0.25, wide) * smoothstep(0.22, 0.42, near);
      // the same rings along the banks
      float tb = bank / (0.085 + 0.06 * bank) + uTime * 0.05, rb = abs(fract(tb) - 0.5), wb = min(fwidth(tb), 1.0), nb = exp(-max(bank, 0.0) / 0.26);
      ring = max(ring, clamp((0.11 * nb - rb) / max(wb, 1e-3) + 0.5, 0.0, 1.0) * smoothstep(0.8, 0.3, wb) * step(0.05, bank));
      float flow = c.y;
      if (a0.y < 140.0) {
        flow -= pastColumn(c, a0, a1) + pastColumn(c, b0, b1);
        vec4 big = texelFetch(uBig, ivec2(i, 0), 0);
        if (big.z > 0.001) flow -= past(c - big.xy, big.z);
      }
      flow += 0.010 * sin(c.x * 13.0 + sin(c.y * 3.0) * 2.0 - uTime * 0.6) + 0.035 * sin(c.x * 0.9 + c.y * 0.6);
      float gapv = 0.066, row = flow / gapv, id = floor(row), h = fract(id * 0.618) * 7.0, fw = max(fwidth(flow), 1e-4) / gapv;
      if (fw > 1.5) fw = px / gapv;
      float swell = smoothstep(0.46, 0.72, texture2D(uGrain, vec2(c.x * 0.16 + h - uTime * 0.0060 * (1.0 + 0.5 * sin(h * 9.0)), h * 0.37)).r);
      float wave = clamp((0.085 * swell - abs(fract(row) - 0.5)) / max(fw, 1e-3) + 0.5, 0.0, 1.0) * step(0.02, swell);
      wave = mix(wave, 0.085 * swell, smoothstep(0.3, 0.8, fw)) * (1.0 - 0.9 * near) * (1.0 - 0.9 * nb);
      col = mix(col, pale, 0.55 * max(ring, wave * 0.80) * step(0.0, d) * step(0.0, bank));
      // the coast itself, a fine dark line
      col = mix(col, vec3(0.022, 0.020, 0.020), 0.85 * line(d - 0.06 * unit, max(0.07 * unit, 0.22 * fine), fine));
      // columns whose islands are too fine to raise: the line they make
      float stem = min(abs(c.x - a0.x), abs(c.x - b0.x)) * squeeze;
      col = mix(col, vec3(0.66, 0.60, 0.44), 0.40 * step(50.0, a0.y) * line(stem, 0.008, px) * step(abs(c.y), 3.8) * smoothstep(0.08, 0.02, a1.x));
      float half_ = 0.5 * (c.x - a0.x < b0.x - c.x ? a0.y * a1.x : b0.y * b1.x);
      col = mix(col, vec3(0.95, 0.78, 0.45), 0.22 * uColumnOn * exp(-sq((c.x - uColumn) * squeeze / 0.07)) * smoothstep(half_ + 0.12, half_ - 0.15, abs(c.y)));

      // ---- a ring of vermilion round whatever was tapped
      vec2 pq = off(c - uPick.xy);
      float pick = length(pq), about = uPick.z * 1.32 + max(0.035, 3.0 * px);
      col = mix(col, vec3(0.70, 0.060, 0.018), uPick.w * line(pick - about - 0.006 * sin(atan(pq.y, pq.x) * 3.0), max(0.009, 0.9 * px), fine));

      // ---- light
      vec3 l = normalize(uLight);
      vec2 lu = vec2(l.x, -l.z); lu = vec2(lu.x * heading.x + lu.y * heading.y, -lu.x * heading.y + lu.y * heading.x);
      lu = normalize(lu); lu.x /= max(squeeze, 0.2);
      float s1 = coastAt(c + lu * r * 0.17, i, a0, a1, b0, b1, r2), s2 = coastAt(c + lu * r * 0.42, i, a0, a1, b0, b1, r2);
      float shade = max(smoothstep(r * 0.07, -r * 0.10, s1), 0.55 * smoothstep(r * 0.14, -r * 0.24, s2)) * smoothstep(0.012, 0.03, r);
      vec3 n = normalize(vN + vec3((g3.r - 0.5) * 0.10 + (g2.r - 0.5) * 0.12, 0.0, (g3.a - 0.5) * 0.10 + (g2.a - 0.5) * 0.12)), view = normalize(cameraPosition - vP);
      float facing = max(dot(n, l), 0.0), light = lamps(p), roll = smoothstep(0.0, 2.2, uRolled - p.y);
      vec3 lit = (vec3(1.0, 0.87, 0.68) * light * (0.12 + 1.42 * facing) * (1.0 - 0.74 * shade)) * (0.3 + 0.7 * roll) + DUSK * 1.2;
      vec3 outc = col * lit + WARM * light * 0.05 * pow(max(dot(n, normalize(view + l)), 0.0), 30.0) * (0.5 + g3.g) * (1.0 - shade);

      // ---- on land: the drawn shore, and the short strokes beside it
      float land = smoothstep(0.5 * fine, -0.5 * fine, bank), stroke = abs(fract(p.y / (0.075 * vWay.w / 0.6)) - 0.5), sw = fwidth(p.y) / (0.075 * vWay.w / 0.6);
      float lengthOf = 0.13 + 0.16 * texture2D(uGrain, vec2(floor(p.y / (0.075 * vWay.w / 0.6)) * 0.13, c.x * 0.01)).r;
      float strokes = clamp((0.11 - stroke) / max(sw, 1e-3) + 0.5, 0.0, 1.0) * smoothstep(-lengthOf, -lengthOf * 0.5, bank) * smoothstep(0.9, 0.4, sw);
      float firm = line(bank + 0.012, 0.020, fine), alpha = mix(1.0, max(0.62 * strokes, 0.26 * smoothstep(-0.5, 0.0, bank)), land);
      vec3 shoreInk = vec3(0.10, 0.045, 0.020) * lit;
      outc = mix(outc, shoreInk, land);
      outc = mix(outc, shoreInk * 0.6, firm); alpha = max(alpha, 0.9 * firm);
      gl_FragColor = vec4(outc, alpha);
    }
  `,
};

const FORM = /* glsl */ `
  float s(float a, float b, float x) { return smoothstep(a, b, x); }
  // A low hill with a flat top, and one more slope for each degree
  float form(float x, float deg) {
    if (deg < 1.5) return 0.06 * s(1.0, 0.97, x) + 0.94 * s(1.02, 0.50, x);
    if (deg < 2.5) return 0.05 * s(1.0, 0.97, x) + 0.45 * s(1.02, 0.80, x) + 0.50 * s(0.82, 0.58, x);
    return 0.05 * s(1.0, 0.97, x) + 0.30 * s(1.02, 0.84, x) + 0.32 * s(0.86, 0.68, x) + 0.33 * s(0.70, 0.52, x);
  }
`;

/** Islands in low relief, hachured like hills on a chart, with leaf on those the equation touches */
export const ISLAND = {
  vertexShader: /* glsl */ `
    ${CHART}
    ${FORM}
    attribute vec4 aPlace; // u, v, radius, seed
    attribute vec4 aKind;  // degree, label, 0 for vellum or the number of its metal, column
    attribute float aGoing; // 1 when it belongs to the equation that is leaving
    uniform float uTurn, uShow, uReach;
    varying vec2 vQ; varying vec4 vKind; varying vec4 vPlace; varying vec3 vP; varying float vSlope;
    void main() {
      vKind = aKind; vPlace = aPlace;
      vec4 way = wayAt(aPlace.x);
      vec2 middle = onSheet(aPlace.xy, way);
      float w = smoothstep(0.0, 1.0, clamp((uTurn - aKind.w * 0.0058) / 0.9, 0.0, 1.0));
      float here = aKind.z > 0.5 ? mix(w, 1.0 - w, aGoing) * uShow : 1.0;
      here *= smoothstep(0.1, 1.5, uRolled - middle.y);
      // an island is gilded when the gold arrives. Until then a larger one that stands alone is plain.
      float come = smoothstep(-0.1, 0.35, uReach - aPlace.x);
      if (aKind.x > 1.5 && aKind.w > 3.5) { if (come < 0.5) vKind.z = 0.0; } else if (aKind.z > 0.5) here *= come;
      vQ = position.xy;
      float r = aPlace.z * way.w * (aKind.z > 0.5 ? 1.02 + 0.02 * aKind.z : 1.0);
      // Gold must still show where a pixel is wide
      if (aKind.z > 0.5) r = max(r, distance(cameraPosition, vec3(middle.x, 0.0, -middle.y)) * uPixel * 2.5);
      vPlace.z = r;
      float high = r * (0.17 + 0.035 * aKind.x) * (aKind.z > 0.5 ? 1.12 : 1.0);
      vSlope = high / r;
      vec3 p = onTable(middle + position.xy * r * coast(position.xy, aPlace.w), form(length(position.xy), aKind.x) * high * here - (1.0 - here) * 0.02 + 0.007);
      vP = p;
      gl_Position = here < 0.01 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * viewMatrix * vec4(p, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    ${CHART}
    ${FORM}
    uniform sampler2D uAtlas;
    uniform float uFace, uTall;
    varying vec2 vQ; varying vec4 vKind; varying vec4 vPlace; varying vec3 vP; varying float vSlope;
    void main() {
      float x = length(vQ), e = 0.02, r = vPlace.z, pixels = r / (uPixel * distance(cameraPosition, vP)), near = smoothstep(9.0, 24.0, pixels);
      vec2 dir = x > 1e-4 ? vQ / x : vec2(0.0), c = vec2(vP.x, -vP.z);
      float slope = (form(x + e, vKind.x) - form(x - e, vKind.x)) / (2.0 * e), steep = clamp(-slope * 0.42, 0.0, 1.0);
      vec4 g1 = texture2D(uGrain, c * 1.3 + vPlace.w), g3 = texture2D(uGrain, c * 5.0), g5 = texture2D(uGrain, c * 11.0);
      vec3 n = normalize(vec3(-dir.x * slope * vSlope, 1.0, dir.y * slope * vSlope));
      vec3 view = normalize(cameraPosition - vP), l = normalize(uLight);
      float light = lamps(c);

      // the number, written so that it can be read from where you stand
      float cf = cos(uFace), sf = sin(uFace), word = 0.0;
      if (vKind.y > -0.5) {
        vec2 q = vQ * coast(vQ, vPlace.w);
        q = vec2(cf * q.x - sf * q.y, (sf * q.x + cf * q.y) / uTall);
        bool two = vKind.x > 1.5;
        vec2 cell = q / (two ? 1.36 : 1.85) + 0.5;
        if (cell.x > 0.0 && cell.x < 1.0 && cell.y > 0.0 && cell.y < 1.0) {
          float col = mod(vKind.y, 32.0), row = floor(vKind.y / 32.0);
          float n = two ? 2.0 : 1.0;
          word = texture2D(uAtlas, vec2((col + cell.x * n) / 32.0, 1.0 - (row + n * (1.0 - cell.y)) / ${f(DOWN)})).r;
        }
      }
      // hachures: strokes that run down the slope, heavier on the side away from the lamp
      float ang = atan(vQ.y, vQ.x) / 6.28318, count = floor(30.0 + 12.0 * vKind.x), away = 0.5 - 0.5 * dot(dir, normalize(vec2(l.x, -l.z)));
      float turn = ang * count + 0.35 * sin(x * 9.0 + vPlace.w * 40.0) + (g3.r - 0.5) * 0.5, stroke = abs(fract(turn) - 0.5) * 2.0, aa = 2.0 * count / (6.28318 * max(x, 0.2) * pixels);
      float long_ = 0.10 * sin(floor(turn) * 2.4) + 0.05 * sin(floor(turn) * 5.1);
      float band = vKind.x < 1.5 ? s(0.66, 0.74, x + long_) * s(1.0, 0.95, x - long_ * 0.2)
        : vKind.x < 2.5 ? max(s(0.64, 0.69, x + long_ * 0.4) * s(0.81, 0.78, x), s(0.83, 0.87, x + long_ * 0.2) * s(1.0, 0.96, x))
        : max(s(0.56, 0.60, x + long_ * 0.4) * s(0.71, 0.68, x), max(s(0.715, 0.74, x) * s(0.845, 0.82, x), s(0.855, 0.88, x) * s(1.0, 0.96, x)));
      float hatch = clamp((0.14 + 0.42 * away * (0.4 + 0.6 * s(1.0, 0.7, x)) - stroke) / max(aa, 0.02) + 0.5, 0.0, 1.0) * band * (1.0 - smoothstep(0.7, 1.6, aa)) + 0.10 * band * smoothstep(0.7, 1.6, aa);

      vec3 skin = vec3(0.90, 0.80, 0.60) * (0.84 + 0.20 * g1.r + 0.16 * (g3.b - 0.5) + 0.10 * (g5.r - 0.5));
      skin = mix(skin, vKind.x < 1.5 ? vec3(0.36, 0.44, 0.25) : vec3(0.56, 0.36, 0.16), 0.40 * smoothstep(0.66, 0.97, x + 0.12 * (g1.a - 0.5)));
      skin = mix(skin, vec3(0.085, 0.040, 0.018), 0.78 * hatch);
      skin = mix(skin, vec3(0.050, 0.026, 0.016), 0.94 * word);
      vec3 lit = WARM * light * (0.13 + 1.34 * max(dot(n, l), 0.0)) + DUSK, col = skin * lit;
      if (vKind.z > 0.5) {
        vec3 metal = vKind.z < 1.5 ? vec3(1.0, 0.62, 0.17) : vKind.z < 2.5 ? vec3(0.74, 0.79, 0.85) : vec3(0.93, 0.36, 0.18);
        vec3 rough = normalize(n + 0.26 * vec3(g3.r - 0.5, 0.0, g3.a - 0.5) + 0.22 * vec3(g1.g - 0.5, 0.0, g1.b - 0.5));
        float worn = smoothstep(0.63, 0.78, g3.g * 0.6 + g1.b * 0.5) * near, flatTop = 1.0 - steep;
        col = leaf(rough, view, metal, light, mix(0.9, 0.30, flatTop)) + metal * metal * 0.34 * light * (0.4 + 0.6 * flatTop);
        col = mix(col, vec3(0.34, 0.055, 0.02) * lit, 0.42 * worn); // red bole, where the leaf is thin
        col *= (1.0 - 0.46 * hatch) * (1.0 - 0.40 * cracks(c * 1.6) * near);
        col = mix(col, vec3(0.040, 0.014, 0.006) * (0.3 + light), 0.95 * word);
      }
      gl_FragColor = vec4(col, 1.0);
    }
  `,
};

/** The equation: raised leaf, drawn as with a broad pen, and its shadow */
export const CURRENT = {
  vertexShader: /* glsl */ `
    ${CHART}
    uniform highp sampler2D uStrands;
    uniform float uShow;
    varying float vOff; varying float vWide; varying vec2 vC; varying vec2 vT; varying vec3 vP;
    void main() {
      vec4 s = texelFetch(uStrands, ivec2(int(position.x), int(position.z)), 0), w = wayAt(s.x);
      vec2 at = onSheet(s.xy, w);
      float away = distance(cameraPosition, vec3(at.x, 0.1, -at.y)), cw = cos(w.z), sw = sin(w.z);
      // the direction on the sheet, once the bend of the current is counted in
      vec4 w2 = wayAt(s.x + 0.25);
      vec2 along = normalize(vec2(s.z * max(0.1, 1.0 - (w2.z - w.z) / 0.25 * s.y), s.w));
      vT = vec2(along.x * cw - along.y * sw, along.x * sw + along.y * cw);
      // a broad nib held at a slant: thin one way, full the other
      float nib = 0.30 + 1.28 * abs(along.x * 0.62 - along.y * 0.785) + 0.08 * sin(s.x * 2.3);
      nib = min(nib, s.x < ${f(COLUMN[4].u)} ? 0.86 : 1.35);
      float wide = max(0.046 * nib * w.w, uPixel * away * (0.90 + 0.85 * nib));
      vOff = position.y * 2.1 * wide; vWide = wide;
      vec2 p = at + vec2(-vT.y, vT.x) * vOff;
      vC = vec2(s.x, vOff / w.w);
      vP = onTable(p, 0.010 + 0.0006 * position.z);
      gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0);
      gl_Position.z -= 0.00006 * gl_Position.w;
      if (uShow < 0.01) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    ${CHART}
    uniform vec3 uMetal;
    uniform float uReach, uShow;
    varying float vOff; varying float vWide; varying vec2 vC; varying vec2 vT; varying vec3 vP;
    void main() {
      vec2 p = vec2(vP.x, -vP.z), across = vec2(-vT.y, vT.x);
      if (vC.x > uReach || p.y > uRolled - 0.05) discard;
      float vS = vOff / vWide, aa = fwidth(vS), ragged = (texture2D(uGrain, p * 3.3).g - 0.5) * 0.07, close = smoothstep(0.35, 0.08, aa);
      float body = clamp((1.0 + ragged * close - abs(vS)) / max(aa, 1e-3) + 0.5, 0.0, 1.0), s = clamp(vS, -1.0, 1.0);
      // a flat ribbon of leaf on its bed of gesso, rounded off only at the edges
      float e = abs(s), round_ = e * e * e * e;
      vec2 side = across * sign(s) * (0.10 * e + 0.95 * round_);
      vec4 g = texture2D(uGrain, p * 4.0), g2 = texture2D(uGrain, p * 1.1), g3 = texture2D(uGrain, vec2(vC.x * 0.9, vS * 0.11 + vC.x * 0.05));
      vec3 n = normalize(vec3(side.x, 0.92, -side.y) + close * (0.16 * vec3(g.r - 0.5, 0.0, g.a - 0.5) + 0.20 * vec3(g2.g - 0.5, 0.0, g2.b - 0.5)));
      vec3 view = normalize(cameraPosition - vP), l = normalize(uLight), r = reflect(-view, n);
      float light = lamps(p), run = uRunOn * exp(-sq((vC.x - uRun) / (1.2 + 0.03 * max(uRun, 0.0))));
      // The lamp finds first one stretch of the ribbon and then another. Between them the gold is deep and brown.
      float facing = 0.5 + 0.5 * dot(vT, normalize(vec2(uLight.z, uLight.x)));
      float gleam = pow(0.5 + 0.5 * sin(p.x * 0.62 + p.y * 0.95 + 2.6 * g2.a + 1.8 * facing + uLight.x * 7.0), 3.0);
      float s1 = max(dot(r, l), 0.0), brush = mix(1.0, 0.45 + 1.1 * g3.r, close);
      float edge = pow(max(dot(n, normalize(l + view)), 0.0), 26.0) * smoothstep(0.35, 0.9, e);
      // laid leaf by leaf, each a little different, with a hair of overlap between them
      float sheetOf = vC.x / 0.47 + 0.10 * vS + 0.3 * (g2.r - 0.5), tone = fract(floor(sheetOf) * 0.618), seam = smoothstep(0.465, 0.495, abs(fract(sheetOf) - 0.5));
      float shine = (0.13 + 0.95 * gleam * brush + 1.4 * pow(s1, 22.0) * brush + 2.2 * edge) * (0.20 + light) * mix(1.0, 0.72 + 0.56 * tone, close) + 0.8 * run;
      vec3 deep = uMetal * vec3(0.46, 0.39, 0.30), pale = mix(uMetal, vec3(1.0, 0.95, 0.62), 0.50);
      vec3 col = deep * (0.25 + 0.75 * light) + mix(uMetal, pale, smoothstep(0.75, 2.0, shine)) * shine * 0.98;
      col *= (1.0 - 0.28 * seam * close) * (1.0 - 0.34 * smoothstep(0.60, 0.98, e));
      col *= 1.0 - 0.60 * smoothstep(0.62, 1.0, e) * step(dot(across * s, vec2(l.x, -l.z)), 0.0);
      col *= 1.0 - 0.55 * cracks(p * 1.9) * close;
      col = mix(col, vec3(0.30, 0.05, 0.018) * (0.1 + light), 0.42 * close * smoothstep(0.63, 0.76, g.g * 0.6 + g2.r * 0.45));
      col /= 1.0 + 0.16 * col;
      // the wet head of the stroke, while it is being laid
      col += uMetal * 1.5 * exp(-max(0.0, uReach - vC.x) * 2.5) * step(uReach, 900.0);
      float off = dot(normalize(vec2(uLight.x, -uLight.z)), across);
      float shadow = 0.66 * smoothstep(1.95, 0.75, abs(vS + 0.65 * off)) * (1.0 - body);
      float a = max(body, shadow) * uShow;
      gl_FragColor = vec4(mix(vec3(0.003, 0.005, 0.009), col, body / max(body + shadow * (1.0 - body), 1e-4)), a);
    }
  `,
};

/** Drawings and lettering on the sheet, in ink or in colour */
export const MARK = {
  vertexShader: /* glsl */ `
    ${CHART}
    attribute vec4 aPlace; // x, y, half width, half height
    attribute vec4 aCell;  // where in the picture: left, bottom, width, height
    attribute vec4 aInk;   // colour, and 1 to turn towards the reader
    uniform float uFace, uTall;
    varying vec2 vUv; varying vec2 vC; varying vec4 vInk;
    void main() {
      vec2 q = position.xy * aPlace.zw * vec2(1.0, mix(1.0, uTall, aInk.w));
      float a = uFace * aInk.w, cf = cos(a), sf = sin(a);
      vC = aPlace.xy + vec2(cf * q.x + sf * q.y, -sf * q.x + cf * q.y);
      vUv = aCell.xy + (position.xy * 0.5 + 0.5) * aCell.zw;
      vInk = aInk;
      gl_Position = projectionMatrix * viewMatrix * vec4(onTable(vC, 0.007), 1.0);
      gl_Position.z -= 0.00005 * gl_Position.w;
    }
  `,
  fragmentShader: /* glsl */ `
    ${CHART}
    uniform sampler2D uPicture;
    uniform float uInk; // 1 when the picture holds its own colours
    varying vec2 vUv; varying vec2 vC; varying vec4 vInk;
    void main() {
      if (vC.y > uRolled - 0.05) discard;
      vec4 t = texture2D(uPicture, vUv);
      float a = mix(t.r, t.a, uInk) * (0.80 + 0.30 * texture2D(uGrain, vC * 4.0).r);
      if (a < 0.01) discard;
      vec3 col = mix(vInk.rgb, pow(t.rgb / max(t.a, 1e-3), vec3(2.0)), uInk);
      gl_FragColor = vec4(col * (WARM * lamps(vC) * 1.05 + DUSK), clamp(a, 0.0, 1.0));
    }
  `,
};

/** The end that is still rolled up */
export const ROLL = {
  vertexShader: /* glsl */ `
    varying vec3 vN; varying vec3 vP; varying vec3 vO;
    void main() {
      vO = position; vN = normalize(mat3(modelMatrix) * normal);
      vec4 p = modelMatrix * vec4(position, 1.0);
      vP = p.xyz;
      gl_Position = projectionMatrix * viewMatrix * p;
    }
  `,
  fragmentShader: /* glsl */ `
    ${CHART}
    ${SKIN}
    varying vec3 vN; varying vec3 vP; varying vec3 vO;
    void main() {
      float a = atan(vO.y, vO.z), rr = length(vO.yz), cap = step(0.5, abs(vN.x)), rough;
      vec3 col = vellum(vec2(vO.x, a * 1.4 + uRolled * 0.3), rough) * vec3(0.92, 0.86, 0.78);
      col *= 1.0 - 0.72 * cap * smoothstep(0.5, 0.0, fract(rr * 14.0 - a / 6.28318));
      vec3 n = normalize(vN), l = normalize(uLight);
      float light = lamps(vec2(vP.x, -vP.z));
      gl_FragColor = vec4(col * (WARM * light * (0.15 + 0.32 * smoothstep(0.4, -1.0, n.y) + 1.2 * max(dot(n, l), 0.0)) + DUSK), 1.0);
    }
  `,
};

export const TABLE = {
  vertexShader: /* glsl */ `
    varying vec3 vP;
    void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
  `,
  fragmentShader: /* glsl */ `
    ${CHART}
    varying vec3 vP;
    void main() {
      vec2 c = vec2(vP.x, -vP.z);
      float plank = floor((c.y + 40.0) / 3.6), h = fract(plank * 0.618);
      vec4 g = texture2D(uGrain, vec2(c.x * 0.018 + h * 5.0, c.y * 0.22 + h)), g2 = texture2D(uGrain, vec2(c.x * 0.07 + h, c.y * 1.5)), g4 = texture2D(uGrain, vec2(c.x * 0.16 + h * 3.0, c.y * 6.0));
      float rings = 0.5 + 0.5 * sin(c.y * 4.0 + g.r * 15.0 + g.b * 5.0);
      vec3 col = mix(vec3(0.014, 0.007, 0.004), vec3(0.046, 0.021, 0.010), 0.45 * rings + 0.5 * (g2.r - 0.3) + 0.45 * (g4.r - 0.5));
      // the sheet keeps the light from the wood beside it
      vec2 q = vec2(abs(c.x) - ${f(SHEET_HALF)}, max(${f(NEAR)} - c.y, c.y - min(${f(FAR)}, uRolled + 1.0)));
      float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
      float shade = 1.0 - 0.92 * exp(-max(d, 0.0) * (c.x > 0.0 ? 0.9 : 1.6));
      gl_FragColor = vec4(col * WARM * lamps(c) * shade * 1.1 * smoothstep(60.0, 30.0, c.y), 1.0);
    }
  `,
};
