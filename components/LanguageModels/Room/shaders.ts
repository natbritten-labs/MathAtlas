/** Lengths are in ems. x runs along the lines, y up from the face of the type, z down the page towards you. */

/** Draws bodies and letters flat, seen from above: distance to the letter's edge, distance to the body's edge, glow, and a number of its own.
 * The largest value wins, and nothing is 0, so the distances are raised a little. */
export const FORME_VERTEX = /* glsl */ `
  attribute vec4 aBox;    // middle, half size
  attribute vec4 aSquare; // where the letter is in the atlas; a body has none
  attribute vec3 aOwn;    // glow, number, 1 for a letter
  uniform vec4 uWindow;   // left, top, width, height
  varying vec2 vAt;
  varying vec2 vUv;
  flat varying vec2 vHalf;
  flat varying vec3 vOwn;
  void main() {
    vAt = position.xy * aBox.zw;
    vHalf = aBox.zw;
    vOwn = aOwn;
    vUv = aSquare.xy + (position.xy * 0.5 + 0.5) * aSquare.zw;
    vec2 p = (aBox.xy + vAt - uWindow.xy) / uWindow.zw;
    gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
  }
`;
export const FORME_FRAGMENT = /* glsl */ `
  uniform sampler2D uAtlas;
  varying vec2 vAt;
  varying vec2 vUv;
  flat varying vec2 vHalf;
  flat varying vec3 vOwn;
  void main() {
    if (vOwn.z > 0.5) { gl_FragColor = vec4(texture2D(uAtlas, vUv).r + 0.3, 0.0, 0.0, 0.0); return; }
    vec2 d = vHalf - abs(vAt);
    gl_FragColor = vec4(0.0, min(d.x, d.y) + 0.02, vOwn.x, vOwn.y);
  }
`;

export const SORTS = 9; // eight in the case, one on its way

export const SHOP_VERTEX = /* glsl */ `
  varying vec2 vNdc;
  void main() { vNdc = position.xy; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

export const SHOP_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec2 vNdc;
  uniform mat4 uRay;      // from the screen to the shop
  uniform mat4 uProject;
  uniform vec3 uEye;
  uniform vec3 uLamp;
  uniform float uSway;    // how far the lamp's reflection has swung
  uniform float uPixel;   // ems across one pixel, at one em away
  uniform sampler2D uForme;
  uniform vec4 uWindow;
  uniform sampler2D uTray; // faces of the sorts in the case, and their labels
  uniform sampler2D uNoise;
  uniform sampler2D uWear; // scratches, and dents
  uniform float uTwice;
  uniform float uScroll;  // how far the bed has moved
  uniform vec2 uHalf;     // half the width of the paper, and of the bed
  uniform vec4 uSheet;    // where the paper leaves the type, its front edge, how high that is, and how high all of it is
  uniform float uInk;     // how far down the page the ink has come
  uniform vec4 uGap;      // x, z, half width, open
  uniform vec4 uCase;     // back of the trough, front of the trough, half width, front of the labels
  uniform float uTroughs; // one, or two on a narrow screen
  uniform vec4 uSort[${SORTS}];  // x, z, half width, top
  uniform vec4 uMore[${SORTS}];  // bottom, strip, glow, label shown
  uniform vec3 uThread;
  uniform vec4 uWords;    // the light stops between these heights below the title, and between these above the buttons

  const float FACE = 0.0, SHOULDER = -0.13, LOW = -0.30, HALF = 0.545;
  const vec3 LAMP = vec3(1.0, 0.70, 0.42);
  const vec3 LEAD = vec3(0.80, 0.83, 0.88);
  const vec3 NIGHT = vec3(0.24, 0.40, 0.85);
  const vec3 BRASS = vec3(1.0, 0.63, 0.24);
  float sat(float x) { return clamp(x, 0.0, 1.0); }
  vec4 noise(vec2 p) { return texture2D(uNoise, p); }

  // ---- what is being looked at: the bed, or one of the sorts in the case
  bool gSort = false;
  vec2 gMid; float gStrip;
  float gFoot; // ems across a pixel here
  const float WIDE = 7.0; // ems in half of the tray texture
  vec4 raised(vec2 p) {
    if (!gSort) return textureLod(uForme, (p - uWindow.xy) / uWindow.zw, max(0.0, log2(gFoot * float(textureSize(uForme, 0).x) / uWindow.z)));
    vec2 q = p - gMid;
    if (abs(q.y) > 0.59) return vec4(0.0);
    return textureLod(uTray, vec2(0.25 + q.x / (2.0 * WIDE), (gStrip + 0.5 + q.y / 1.2) / ${SORTS}.0), max(0.0, log2(gFoot * float(textureSize(uTray, 0).x) / (2.0 * WIDE))));
  }
  vec4 plan(vec2 p) { return raised(p) - vec4(0.3, 0.02, 0.0, 0.0); }
  float height(vec4 m) {
    float h = mix(LOW, SHOULDER, smoothstep(0.0, 0.028, m.g));
    return mix(h, FACE, sat((m.r + 0.070) / 0.066));
  }
  float height(vec2 p) { return height(plan(p)); }
  /** Which way the metal faces. The walls of letters take theirs from the outline, or they come out in steps. */
  vec3 facingAt(vec2 q, vec4 m) {
    float e = max(0.011, gFoot * 0.8);
    vec4 a = plan(q + vec2(e, 0.0)), b = plan(q - vec2(e, 0.0)), c = plan(q + vec2(0.0, e)), d = plan(q - vec2(0.0, e));
    vec3 n = normalize(vec3(height(b) - height(a), 2.0 * e, height(d) - height(c)));
    vec2 out1 = vec2(b.r - a.r, d.r - c.r);
    float wall = smoothstep(-0.082, -0.070, m.r) * smoothstep(-0.003, -0.012, m.r);
    return normalize(mix(n, normalize(vec3(normalize(out1 + 1e-5), 0.45).xzy), wall));
  }

  // ---- light: one low lamp on the right, and a little of the night
  float boxShade(vec3 p, vec3 l, vec3 lo, vec3 hi, float soft) {
    vec3 a = (lo - p) / l, b = (hi - p) / l;
    vec3 n = min(a, b), f = max(a, b);
    float t0 = max(max(n.x, n.y), n.z), t1 = min(min(f.x, f.y), f.z);
    if (t1 < 0.0) return 1.0;
    float w = 0.03 + soft * max(t0, 0.0);
    return 1.0 - smoothstep(-w, w, t1 - max(t0, 0.0));
  }
  float shade(vec3 p, int self) {
    vec3 l = normalize(uLamp - p);
    float s = 1.0;
    for (int i = 0; i < ${SORTS}; i++) {
      vec4 b = uSort[i];
      if (i == self || b.z <= 0.0 || b.w < p.y + 0.02) continue;
      s = min(s, boxShade(p, l, vec3(b.x - b.z, uMore[i].x, b.y - HALF), vec3(b.x + b.z, b.w, b.y + HALF), 0.045));
    }
    return s;
  }
  float relief(vec2 p, float y, vec3 l) {
    float s = 1.0;
    float reach = (FACE - y) / max(l.y, 0.1);
    float j = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
    for (int i = 0; i < 10; i++) {
      float t = reach * (float(i) + 0.4 + 0.6 * j) / 10.0;
      float over = height(p + l.xz * t) - (y + l.y * t);
      s = min(s, 1.0 - smoothstep(0.0, 0.03 + 0.10 * t, over));
    }
    return s;
  }
  /** The lamp's pool of light, which ends well inside the picture */
  float pool(vec3 p) {
    vec2 q = (p.xz - vec2(1.4, 0.9)) / vec2(uHalf.y * 1.15, p.z < 0.9 ? 6.8 : 6.0);
    return exp(-dot(q, q) * 1.1);
  }
  /** The lamp's shade, reflected: a soft upright band that slides as the lamp or the view moves */
  float band(vec3 r, float wide) {
    float x = r.x / max(r.y, 0.05) - uSway;
    return exp(-x * x / (wide * wide));
  }
  float glint(vec3 n, vec3 v, vec3 l, float power) { return pow(max(dot(n, normalize(l + v)), 0.0), power); }

  /** Type metal: dull grey lead, worn, with old ink wherever a cloth cannot reach */
  vec3 metal(vec2 own, vec3 n, vec3 v, float sh, vec4 m, vec3 at) {
    float up = smoothstep(-0.024, -0.008, m.r);
    vec4 w = noise(own * 0.31), f = noise(own * 0.83 + m.a * 5.0);
    vec4 mark = texture2D(uWear, own * 0.21 + m.a * vec2(3.0, 7.0));
    vec3 l = normalize(uLamp - at);
    // No two sorts lie quite level, and none is quite flat
    vec3 flatly = normalize(vec3((m.a - 0.5) * 0.10 + (w.x - 0.5) * 0.09 + (f.x - 0.5) * 0.05, 1.0, (f.y - 0.5) * 0.08));
    vec3 r = reflect(-v, flatly);
    float dull = 0.78 + 0.26 * (f.z - 0.5) + 0.24 * (w.y - 0.5);
    vec3 top = LEAD * (0.080 + 0.030 * NIGHT) + LEAD * mix(vec3(1.0), LAMP, 0.42) * (0.52 * band(r, 0.10) + 0.17 * band(r, 0.30)) * mix(0.35, 1.0, sh);
    top += LAMP * 0.05 * sh;
    top *= dull;
    // Scratches catch the lamp, dents hold ink
    top *= 1.0 + 0.9 * mark.r * (0.4 + band(r, 0.25));
    top *= 1.0 - 0.75 * mark.g;
    top *= 1.0 - 0.22 * smoothstep(0.60, 0.80, noise(own * 0.55 + 0.3).w);
    // Down the sides of the letters it is nearly all ink
    float steep = 1.0 - smoothstep(0.75, 0.98, n.y);
    float facing = max(dot(normalize(vec3(n.x, 0.0, n.z) + 1e-4), normalize(vec3(l.x, 0.0, l.z))), 0.0) * steep;
    vec3 low = vec3(0.0065, 0.0068, 0.0085) + LEAD * 0.014 * smoothstep(-0.08, -0.16, m.r) * (0.4 + w.x);
    low += LAMP * 0.05 * band(reflect(-v, vec3(0.0, 1.0, 0.0)), 0.22) * smoothstep(-0.10, -0.26, m.r) * sh;
    low += LAMP * (0.27 * facing * facing) * sh + NIGHT * 0.045 * steep * max(-n.x, 0.0);
    vec3 c = mix(low, top, up);
    // The edge of a face, where it is turned towards the lamp
    float edge = smoothstep(-0.030, -0.012, m.r) * smoothstep(0.014 + gFoot * 0.4, 0.0, m.r);
    c += mix(LAMP, vec3(1.0), 0.45) * edge * facing * 0.62 * sh * (0.55 + 0.9 * f.w);
    return c * pool(at) * 1.25;
  }

  /** Walnut, oiled and old. The grain runs along x. */
  vec3 walnut(vec2 p, vec3 v, vec3 n, float sh, vec3 at) {
    vec4 a = noise(p * vec2(0.022, 0.21)), b = noise(p * vec2(0.055, 1.30) + 0.4), c = noise(p * vec2(0.012, 0.05) + 0.7);
    float ring = 0.5 + 0.5 * sin((p.y * 1.7 + a.y * 10.0 + c.x * 9.0) * 3.2);
    float g = sat(0.55 * a.x + 0.45 * ring * a.z + 0.35 * (b.x - 0.5));
    vec3 wood = mix(vec3(0.016, 0.0052, 0.0022), vec3(0.150, 0.052, 0.017), g * g);
    wood *= 0.45 + 0.55 * smoothstep(0.30, 0.52, b.y); // pores
    vec3 l = normalize(uLamp - at);
    n = normalize(n + vec3(b.z - 0.5, 0.0, b.x - 0.5) * 0.10);
    vec3 o = wood * (LAMP * 3.0 * max(dot(n, l), 0.0) * sh + NIGHT * 0.05);
    o += LAMP * vec3(1.0, 0.8, 0.6) * (0.030 * band(reflect(-v, n), 0.13) + 0.007 * band(reflect(-v, n), 0.4)) * (0.5 + b.y) * mix(0.15, 1.0, sh);
    return o * pool(at);
  }
  vec3 brass(vec3 n, vec3 v, float sh, vec3 at) {
    vec3 l = normalize(uLamp - at);
    vec3 r = reflect(-v, n);
    return BRASS * (0.030 + 0.62 * band(r, 0.16) * mix(0.3, 1.0, sh) + 0.45 * max(dot(n, l), 0.0) * sh) * (0.75 + 0.5 * noise(at.xz * vec2(0.5, 0.9)).x) * pool(at);
  }

  // ---- the paper
  float lifted(float z) {
    float s = sat((z - uSheet.x) / max(uSheet.y - uSheet.x, 0.01));
    return uSheet.w + 0.03 + uSheet.z * s * s;
  }
  /** Where a ray meets the sheet, or a negative number */
  float sheetAt(vec3 ro, vec3 rd) {
    float t = (uSheet.w + 0.03 - ro.y) / rd.y;
    if (ro.z + rd.z * t < uSheet.x) return t;
    float L = max(uSheet.y - uSheet.x, 0.01), k = uSheet.z / (L * L);
    float o = ro.z - uSheet.x;
    float A = k * rd.z * rd.z, B = 2.0 * k * o * rd.z - rd.y, C = k * o * o + uSheet.w + 0.03 - ro.y;
    if (A < 1e-7) return t;
    float D = B * B - 4.0 * A * C;
    if (D < 0.0) return -1.0;
    // The curve rises past the eye behind you, so the nearer meeting is not the one that is seen
    return (-B + sqrt(D)) / (2.0 * A);
  }
  float deckle(vec2 p) {
    float side = uHalf.x + (noise(vec2(p.y + uScroll, 3.0) * 0.21).x - 0.5) * 0.12 - abs(p.x);
    float front = uSheet.y + (noise(vec2(p.x * 0.19, 0.6)).y - 0.5) * 0.12 - p.y;
    return min(side, front);
  }
  vec3 paper(vec3 p, vec3 v) {
    gSort = false;
    vec2 own = p.xz + vec2(0.0, uScroll);
    float e = max(0.011, gFoot * 0.8);
    // The letters bite as the sheet comes down on them, and the ink follows
    float down = p.z < uWindow.y ? 0.0 : smoothstep(uSheet.x + 0.9, uSheet.x - 0.5, p.z) * (1.0 - sat(uSheet.w));
    float taken = smoothstep(uInk + 0.5, uInk - 0.5, p.z);
    vec4 m = plan(p.xz);
    float depth = 0.045 * down;
    #define BITE(q) (-smoothstep(-0.05, 0.012, plan(q).r))
    float hx = BITE(p.xz + vec2(e, 0.0)) - BITE(p.xz - vec2(e, 0.0)), hz = BITE(p.xz + vec2(0.0, e)) - BITE(p.xz - vec2(0.0, e));
    vec4 f = noise(own * 0.62), g = noise(own * 0.11);
    float slope = (lifted(p.z + 0.02) - lifted(p.z - 0.02)) / 0.04;
    // Blank, the type stands up through the sheet; inked, it has bitten in
    float way = mix(-0.8, 1.0, taken) * depth;
    vec3 n = normalize(vec3(-way * hx / (2.0 * e) + (f.x - 0.5) * 0.08 + (g.x - 0.5) * 0.10, 1.0, -slope - way * hz / (2.0 * e) + (f.y - 0.5) * 0.08));
    vec3 l = normalize(uLamp - p);
    vec3 c = mix(vec3(0.70, 0.62, 0.49), vec3(0.80, 0.73, 0.60), g.z) * (0.98 + 0.04 * f.z);
    vec3 o = c * (mix(LAMP, vec3(1.0, 0.86, 0.68), 0.75) * 1.45 * max(dot(n, l), 0.0) + NIGHT * 0.022);
    float aa = max(0.010, gFoot * 0.55);
    float ink = smoothstep(-aa - 0.006, aa - 0.006, m.r) * taken;
    ink *= 0.975 - 0.12 * smoothstep(0.50, 0.70, noise(own * 0.8).z);
    o = mix(o, vec3(0.010, 0.0085, 0.008), ink);
    vec2 q = (p.xz - vec2(1.6, uSheet.y + 0.4)) / vec2(uHalf.x * 1.25, 6.4);
    return o * exp(-dot(q, q) * 1.0);
  }

  // ---- the bed the type stands on, and the case in front of it
  float trough(float z) { return clamp(floor((z - uCase.x) / (uCase.w - uCase.x)), 0.0, uTroughs - 1.0); }

  /** A step down or up at the edges of a strip of wood or brass, rounded over */
  vec3 rounded(float near, float far, float r) {
    return normalize(vec3(0.0, 1.0, 1.1 * (smoothstep(r, 0.0, far) - smoothstep(r, 0.0, near))));
  }

  vec3 bench(vec3 ro, vec3 rd, float t0, inout float t) {
    vec3 p = ro + rd * t0;
    float side = abs(p.x), z = p.z;
    float depth = uCase.w - uCase.x;
    float end = uCase.w + depth * (uTroughs - 1.0);
    float edge = uCase.x - 0.62; // where the bed stops
    vec3 v = -rd;
    if (z < edge && side < uHalf.y) {
      gSort = false;
      // ---- down into the relief
      vec2 dir = rd.xz / -rd.y;
      float y = 0.0, last = 0.0;
      for (int i = 0; i < 18; i++) {
        if (height(p.xz - dir * y) >= y) break;
        last = y;
        y += LOW / 17.0;
      }
      float lo = y, hi = last;
      for (int i = 0; i < 5; i++) {
        float mid = 0.5 * (lo + hi);
        if (height(p.xz - dir * mid) >= mid) lo = mid; else hi = mid;
      }
      y = max(lo, LOW);
      vec2 q = p.xz - dir * y;
      vec3 at = vec3(q.x, y, q.y);
      t = t0 + y / rd.y;
      vec4 m = plan(q);
      vec3 l = normalize(uLamp - at);
      float sh = shade(at, -1) * relief(q, y + 0.004, l);
      // Under a sheet that is still in the air
      float over = q.y < uSheet.y + 0.6 && side < uHalf.x + 0.6 ? smoothstep(uSheet.y + 0.6, uSheet.y - 0.8, q.y) * exp(-uSheet.w * 0.35) : 0.0;
      sh *= 1.0 - 0.80 * over;
      vec2 own = q + vec2(0.0, uScroll);
      vec3 o;
      if (m.g < 0.0) {
        // The wooden bed, darker close to the type
        float foot = min(uHalf.y - side, edge - q.y);
        o = walnut(own, v, vec3(0.0, 1.0, 0.0), sh, at) * mix(0.30, 1.0, smoothstep(0.0, 0.5, foot));
        vec2 g = abs(q - uGap.xy) - vec2(uGap.z, HALF);
        float out1 = max(g.x, g.y);
        // The slot for the next piece, lined with brass
        o *= mix(1.0, 0.03, smoothstep(0.03, -0.01, out1) * uGap.w);
        float lip = smoothstep(0.030 + gFoot, 0.018, abs(out1 - 0.035));
        vec3 ln = normalize(vec3(g.x > g.y ? sign(q.x - uGap.x) * -0.5 : 0.0, 1.0, g.x > g.y ? 0.0 : -0.4 * sign(q.y - uGap.y)));
        o = mix(o, brass(ln, v, 1.0, at) * 1.3, lip * uGap.w);
      } else {
        o = metal(own, facingAt(q, m), v, sh, m, at) * mix(0.35, 1.0, smoothstep(0.0, 0.03, m.g));
        o += uThread * m.b * 0.055 * smoothstep(-0.02, 0.0, m.r);
      }
      return o * (1.0 - 0.6 * over);
    }
    float sh = shade(p, -1);
    if (z < edge) {
      // A brass rule, and the frame outside it
      float s = side - uHalf.y;
      if (s < 0.13) return brass(normalize(vec3(sign(p.x) * (s - 0.065) * 9.0, 1.0, 0.0)), v, sh, p);
      vec3 n = normalize(vec3(-sign(p.x) * smoothstep(0.10, 0.0, s - 0.13), 1.0, 0.0));
      return walnut(p.zx + vec2(9.0, 3.0), v, n, sh, p) * smoothstep(0.0, 0.06, s - 0.13);
    }
    if (z < edge + 0.13) return brass(normalize(vec3(0.0, 1.0, (z - edge - 0.065) * 9.0)), v, sh, p);
    float back = trough(z) * depth;
    z -= back;
    if (z < uCase.x || z > uCase.y || side > uCase.z) {
      float near = z < uCase.x ? z - edge - 0.13 : z - uCase.y, far = z < uCase.x ? uCase.x - z : uCase.w - z;
      if (p.z > end) { near = 1.0; far = 1.0; }
      bool between = side < uCase.z;
      vec3 n = between ? rounded(near, far, 0.09) : vec3(0.0, 1.0, 0.0);
      vec3 o = walnut(p.xz + vec2(4.0, 1.7), v, n, sh, p) * (between ? 0.25 + 0.75 * smoothstep(0.0, 0.05, min(near, far)) : 1.0);
      // ---- labels: a card in a brass holder in front of each sort
      for (int i = 0; i < ${SORTS - 1}; i++) {
        if (uMore[i].w < 0.01) continue;
        vec2 q = p.xz - vec2(uSort[i].x, uSort[i].y + 1.13);
        vec2 d = abs(q) - vec2(0.80, 0.31);
        float out1 = max(d.x, d.y);
        if (out1 > 0.10) continue;
        float text = -0.3 + textureLod(uTray, vec2(0.75 + q.x / (2.0 * WIDE) / 0.55, (float(i) + 0.5 + q.y / 1.2 / 0.55) / ${SORTS}.0), 0.0).r;
        vec3 l = normalize(uLamp - p);
        vec3 card = vec3(0.74, 0.64, 0.48) * (0.9 + 0.2 * noise(p.xz * 0.6).x) * mix(LAMP, vec3(1.0), 0.35) * (1.05 * l.y * mix(0.30, 1.0, sh) + 0.05);
        card = mix(card, vec3(0.010), smoothstep(-0.02, 0.02, text) * uMore[i].w);
        vec3 bn = normalize(vec3(d.x > d.y ? sign(q.x) * (out1 - 0.05) * 14.0 : 0.0, 1.0, d.x > d.y ? 0.0 : sign(q.y) * (out1 - 0.05) * 14.0));
        o = mix(o, mix(card * pool(p) * 1.25, brass(bn, v, sh, p) * 1.2, smoothstep(-0.005, 0.01, out1)), 1.0 - smoothstep(0.09, 0.10, out1));
      }
      return o;
    }
    // ---- the trough the sorts stand in
    float deep = 1.4;
    float ty = -deep / rd.y;
    float wall = (uCase.x + back - p.z) / rd.z;
    vec3 q = p + rd * (wall > 0.0 && wall < ty ? wall : ty);
    t = t0 + min(ty, wall > 0.0 ? wall : ty);
    return walnut(q.xy + 2.0, v, vec3(0.0, 0.4, 0.9), 0.25, p) * 0.7 * smoothstep(1.1, 0.0, -q.y);
  }

  vec3 sortColour(int i, vec3 ro, vec3 rd, float t0, vec3 n, inout float t) {
    vec4 b = uSort[i];
    vec3 p = ro + rd * t0, v = -rd;
    gSort = true; gMid = b.xy; gStrip = uMore[i].y;
    if (n.y > 0.5) {
      vec2 dir = rd.xz / -rd.y;
      float y = 0.0, last = 0.0;
      for (int k = 0; k < 14; k++) {
        if (height(p.xz - dir * y) >= y) break;
        last = y;
        y -= 0.012;
      }
      float lo = y, hi = last;
      for (int k = 0; k < 4; k++) { float mid = 0.5 * (lo + hi); if (height(p.xz - dir * mid) >= mid) lo = mid; else hi = mid; }
      y = max(lo, SHOULDER - 0.03);
      vec2 q = p.xz - dir * y;
      vec4 m = plan(q);
      vec3 nn = facingAt(q, m);
      vec3 at = vec3(q.x, b.w + y, q.y);
      t = t0 + y / rd.y;
      float sh = shade(at, i) * relief(q, y + 0.004, normalize(uLamp - at));
      vec3 o = metal(q - b.xy + float(i) * 3.1, nn, v, sh, m, at);
      return o;
    }
    // ---- the side: a cast body, with the nicks a compositor feels for
    vec2 s = n.z > 0.5 ? vec2(p.x - b.x, b.z) : vec2(p.z - b.y, HALF);
    float under = b.w - p.y + SHOULDER;
    vec4 w = noise(vec2(s.x * 0.21, p.y * 0.24) + float(i) * 0.17), f = noise(vec2(s.x, p.y) * 0.9 + float(i) * 0.31);
    vec4 mark = texture2D(uWear, vec2(s.x, p.y) * 0.17 + float(i) * 0.23);
    float nick = 0.0, lip = 0.0;
    for (int k = 0; k < 2; k++) { float a = (under - 0.62 - 0.17 * float(k)) / 0.045; nick += exp(-a * a); lip += exp(-(a - 1.7) * (a - 1.7) * 2.0); }
    float sh = shade(p, i);
    float across = s.x / s.y;
    vec3 o;
    if (n.x > 0.5) o = LEAD * LAMP * 0.27 * sh + LEAD * 0.012; // towards the lamp
    else if (n.x < -0.5) o = LEAD * (NIGHT * 0.045 + 0.006);
    else {
      vec3 r = reflect(rd, normalize(n + vec3((w.x - 0.5) * 0.10, 0.0, 0.0)));
      o = LEAD * (vec3(0.022, 0.024, 0.030) + LAMP * (0.050 * smoothstep(-1.0, 1.0, across) + 0.060 * exp(-pow((across - 0.55 - uSway) / 0.33, 2.0))) * mix(0.35, 1.0, sh) + NIGHT * 0.030 * smoothstep(0.4, -1.0, across));
      o *= 1.0 + 0.15 * r.x;
    }
    o *= (0.86 + 0.28 * w.y) * (0.86 + 0.28 * f.x) * (1.0 + 1.0 * mark.r) * (1.0 - 0.7 * mark.g);
    o *= 1.0 - 0.80 * min(nick, 1.0);
    o += LEAD * LAMP * 0.05 * lip * step(0.5, n.z) * sh;
    // Worn edges
    float corner = s.y - abs(s.x);
    o += LEAD * mix(LAMP, vec3(1.0), 0.3) * 0.16 * smoothstep(0.022 + gFoot, 0.004, abs(corner - 0.012)) * (s.x > 0.0 ? 1.0 : 0.25) * (0.4 + f.y) * mix(0.06, 1.0, sh);
    o += LEAD * mix(LAMP, vec3(1.0), 0.3) * 0.10 * smoothstep(0.020 + gFoot, 0.004, abs(under - 0.012)) * (0.4 + f.z);
    o *= mix(0.12, 1.0, smoothstep(-0.5, 1.0, p.y));
    return o * pool(p) * 1.25;
  }

  vec3 look(vec2 at, out vec3 seen) {
    vec4 h = uRay * vec4(at, 1.0, 1.0);
    vec3 ro = uEye, rd = normalize(h.xyz / h.w - uEye);
    float t0 = -ro.y / rd.y, t = t0;
    gFoot = t0 * uPixel;
    int what = -1;
    vec3 n = vec3(0.0, 1.0, 0.0);
    float best = t0;
    vec3 over = ro + rd * t0;
    float z = over.z - trough(over.z) * (uCase.w - uCase.x);
    bool inTrough = z > uCase.x && z < uCase.y && abs(over.x) < uCase.z;
    for (int i = 0; i < ${SORTS}; i++) {
      vec4 b = uSort[i];
      if (b.z <= 0.0) continue;
      vec3 a = (vec3(b.x - b.z, uMore[i].x, b.y - HALF) - ro) / rd, c = (vec3(b.x + b.z, b.w, b.y + HALF) - ro) / rd;
      vec3 lo = min(a, c), hi = max(a, c);
      float s = max(max(lo.x, lo.y), lo.z), e = min(min(hi.x, hi.y), hi.z);
      if (s > e || s < 0.0 || (s > t0 && !inTrough)) continue;
      // Sorts stand in a trough below the bench, so only what is above it can hide the bench
      if (what < 0 || s < best) { best = s; what = i; n = lo.y >= lo.x && lo.y >= lo.z ? vec3(0.0, 1.0, 0.0) : lo.z >= lo.x ? vec3(0.0, 0.0, 1.0) : vec3(-sign(rd.x), 0.0, 0.0); }
    }
    t = best;
    // The light does not reach the title, nor the buttons
    float up = at.y * 0.5 + 0.5;
    float lit = (1.0 - smoothstep(uWords.x, uWords.y, up)) * smoothstep(uWords.z, uWords.w, up);
    vec3 c = vec3(0.0);
    if (lit > 0.0) {
      float ts = sheetAt(ro, rd);
      vec3 ps = ro + rd * ts;
      float in1 = ts > 0.0 && ts < best + 0.05 ? deckle(ps.xz) : -1.0;
      float cover = smoothstep(-gFoot, gFoot, in1);
      if (cover < 1.0) {
        if (what >= 0) c = sortColour(what, ro, rd, best, n, t);
        else c = bench(ro, rd, t0, t);
      }
      if (cover > 0.0) {
        c = mix(c, paper(ps, -rd) * (0.80 + 0.35 * smoothstep(0.10, 0.0, in1)), cover);
        if (cover > 0.5) t = ts;
      }
      c *= lit;
    }
    seen = ro + rd * t;
    return max(c, 0.0);
  }

  void main() {
    vec3 seen, c;
    // On a screen with large pixels, look twice in each
    if (uTwice > 0.5) {
      vec2 off = vec2(dFdx(vNdc.x), dFdy(vNdc.y)) * vec2(0.25, 0.25);
      c = look(vNdc + off, seen);
      c = 0.5 * (c + look(vNdc - off, seen));
    } else c = look(vNdc, seen);
    gl_FragColor = vec4(c, 1.0);
    vec4 clip = uProject * vec4(seen, 1.0);
    gl_FragDepth = clamp(clip.z / clip.w * 0.5 + 0.5, 0.0, 1.0);
  }
`;

/** One thread for each glance, as thin as the screen allows */
export const THREAD_VERTEX = /* glsl */ `
  attribute vec3 aFrom;
  attribute vec3 aTo;
  attribute vec4 aLook; // weight, layer 0 to 1, a number of its own, shown
  uniform vec2 uScreen;
  uniform float uWide;
  varying vec2 vAlong;
  varying vec4 vClip;
  flat varying vec4 vLook;
  vec3 path(float u) {
    vec3 p = mix(aFrom, aTo, u);
    float span = length(aTo - aFrom);
    float up = (0.30 + 0.75 * aLook.y + 0.22 * (aLook.z - 0.5)) * (0.45 + 0.17 * min(span, 9.0));
    p.y += up * 4.0 * u * (1.0 - u);
    return p;
  }
  void main() {
    float u = position.x;
    vec4 a = projectionMatrix * viewMatrix * vec4(path(u), 1.0);
    vec4 b = projectionMatrix * viewMatrix * vec4(path(u + 0.01), 1.0);
    vec2 d = normalize((b.xy / b.w - a.xy / a.w) * uScreen + 1e-5);
    a.xy += vec2(-d.y, d.x) * position.y * uWide / uScreen * a.w;
    gl_Position = a;
    vAlong = vec2(u, position.y);
    vLook = aLook;
    vClip = a;
  }
`;
export const THREAD_FRAGMENT = /* glsl */ `
  uniform float uClock;
  uniform float uWide;
  uniform float uCalm;
  uniform vec4 uWords;
  uniform vec3 uNear;
  uniform vec3 uFar;
  varying vec2 vAlong;
  varying vec4 vClip;
  flat varying vec4 vLook;
  void main() {
    // It leaves the gap, and reaches the word it is looking for
    float reach = smoothstep(vAlong.x - 0.05, vAlong.x + 0.02, vLook.w * 1.07);
    float across = abs(vAlong.y) * uWide;
    float core = exp(-across * across * 3.2);
    // A glint runs back along it, as if along spider silk
    float run = fract(vAlong.x - uClock * 0.16 + vLook.z * 3.7);
    float bead = exp(-pow((run - 0.5) * 17.0, 2.0)) * (1.0 - uCalm) + uCalm * exp(-pow((vAlong.x - 0.25 - 0.5 * fract(vLook.z * 3.7)) * 9.0, 2.0));
    // Quiet at both ends, where threads meet, and at the edges of the picture
    float ends = smoothstep(0.0, 0.16, vAlong.x) * mix(1.0, 0.45, smoothstep(0.85, 1.0, vAlong.x));
    vec2 at = vClip.xy / vClip.w;
    float seen = smoothstep(1.0, 0.86, abs(at.x)) * (1.0 - smoothstep(uWords.x - 0.10, uWords.x + 0.02, at.y * 0.5 + 0.5));
    gl_FragColor = vec4(mix(uNear, uFar, vLook.y) * min(vLook.x, 0.9) * reach * core * (0.18 + 0.82 * ends) * seen * (0.75 + 1.9 * bead), 1.0);
  }
`;
