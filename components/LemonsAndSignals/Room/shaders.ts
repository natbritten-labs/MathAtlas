import { HALF_WIDE, IRIDESCENCE, NOISE, PLUME, STEM_LONG } from './plume';
import { POSE } from './pose';

const f = (x: number) => x.toFixed(4);
const TAU = '6.2832';

/** The morning: a low sun that the visitor moves, and the green light of the garden */
const LIGHT = /* glsl */ `
  uniform vec3 uSun;    // where it is
  uniform float uLit;   // 0 while a bird is still out of sight
  const vec3 WARM = vec3(1.0, 0.93, 0.82);
  const vec3 SKY = vec3(0.40, 0.55, 0.62), LEAF = vec3(0.10, 0.16, 0.08);
  vec3 around(vec3 n) { return mix(LEAF, SKY, 0.5 + 0.5 * n.y); }
`;
/** In the second drawing everything is upside down, to be seen in the wet stone */
const FLIP = /* glsl */ `uniform float uFlip;`;

// ---- the train

export const TRAIN_VERTEX = /* glsl */ `
  attribute vec4 iFan;  // angle, distance of the eye, its size, and kind
  attribute vec2 iSelf; // how late it moves, and a number of its own
  uniform vec4 uRipple[3]; // place in the fan, age, strength
  varying vec2 vP;
  varying vec3 vAt, vN, vW, vT;
  varying vec4 vInfo; // kind, its own number, the ripple here, how far from the root
  ${FLIP}
  ${POSE}
  void main() {
    float reach = iFan.y, size = iFan.z;
    float from = iFan.w > 2.5 ? 0.05 : iFan.w > 1.5 ? max(0.02, reach - 1.6 * size) : 0.05;
    float d = mix(from, reach + ${f(HALF_WIDE)} * size, position.y);
    vec3 p = place(d, iFan.x, iSelf.x, iSelf.y);
    vec3 t = normalize(place(d + 0.012, iFan.x, iSelf.x, iSelf.y) - place(d - 0.012, iFan.x, iSelf.x, iSelf.y));
    vec2 s = stages(iFan.x, iSelf.x);
    float a = iFan.x * mix(0.02, 1.0, s.y), psi = iFan.x * 0.72, b = (1.0 - s.x) * 1.86;
    vec3 w = normalize(mix(vec3(cos(psi), 0.0, -sin(psi)), vec3(cos(a), -sin(a), 0.0), s.y));
    w.yz = vec2(w.y * cos(b) + w.z * sin(b), -w.y * sin(b) + w.z * cos(b));
    vec3 n = normalize(cross(w, t));
    w = cross(t, n);
    // A tap sends a ring outwards, and rattling a shimmer
    vec2 flat_ = vec2(sin(iFan.x), cos(iFan.x)) * d;
    float wave = 0.0;
    for (int i = 0; i < 3; i++) {
      float e = (distance(flat_, uRipple[i].xy) - uRipple[i].z * 0.75) / 0.085;
      wave += uRipple[i].w * exp(-e * e) * exp(-uRipple[i].z * 0.8);
    }
    float shiver = uHold.w * sin(uTime * 15.0 + iFan.x * 7.0 - d * 17.0 + iSelf.y * 1.2);
    p += n * (wave * 0.035 + shiver * 0.003);
    n = normalize(n + w * (0.55 * wave + 0.26 * shiver) + t * 0.35 * wave);
    p += w * position.x * ${f(HALF_WIDE)} * size * uHold.z * mix(0.72, 1.0, s.y) * (iFan.w > 1.5 ? 1.12 : 1.0) * smoothstep(0.0, 0.25, position.y + step(1.5, iFan.w));
    vP = vec2(position.x * ${f(HALF_WIDE)}, (d - reach) / size);
    vec4 at = modelMatrix * vec4(p, 1.0);
    mat3 m = mat3(modelMatrix);
    vAt = at.xyz; vN = m * n; vW = m * w; vT = m * t;
    vInfo = vec4(iFan.w, iSelf.y, wave, d);
    at.y *= uFlip;
    gl_Position = projectionMatrix * viewMatrix * at;
  }
`;

/** How light comes back from a feather: colour from the rods, sheen from the barbs, which are fine parallel lines */
const FEATHER_LIGHT = /* glsl */ `
  vec3 feather(float spacing, float light, vec3 at, vec3 n, vec3 w, vec3 t, vec2 lie, float side, vec3 v) {
    vec3 l = normalize(uSun - at), h = normalize(l + v);
    // The two halves of a feather face a little away from each other
    vec3 m = normalize(n + 0.26 * side * w);
    float cin = clamp(dot(m, l), 0.0, 1.0), cout_ = clamp(dot(m, v), 0.0, 1.0);
    vec3 c = iridescent(spacing, sqrt(1.0 - cin * cin), sqrt(1.0 - cout_ * cout_));
    float bh = dot(normalize(lie.x * w + lie.y * t), h);
    float line = sqrt(max(0.0, 1.0 - bh * bh));
    float sheen = pow(line, 16.0), glint = pow(line, 180.0);
    float day = clamp((dot(m, l) + 0.18) / 1.18, 0.0, 1.0);
    return c * light * (0.10 * around(n) * 2.0 + WARM * day * (0.34 + 0.95 * sheen + 0.35 * glint)) + WARM * light * glint * day * 0.012;
  }
`;

export const TRAIN_FRAGMENT = /* glsl */ `
  uniform sampler2D uEye, uFish, uStem;
  uniform float uPick, uFar;
  varying vec2 vP;
  varying vec3 vAt, vN, vW, vT;
  varying vec4 vInfo;
  ${LIGHT}
  ${IRIDESCENCE}
  ${FEATHER_LIGHT}
  ${NOISE}
  vec2 frame(vec2 p) { return p / ${f(2 * HALF_WIDE)} + 0.5; }
  void main() {
    vec3 n = normalize(vN), w = normalize(vW), t = normalize(vT), v = normalize(cameraPosition - vAt);
    vec2 p = vP;
    float side = clamp(p.x * 9.0, -1.0, 1.0);
    float facing = smoothstep(0.0, 0.22, dot(n, v));
    vec2 d = vec2(abs(p.x), p.y - 0.2);
    float r = max(length(d), 0.02);
    vec2 g = vec2(d.x / r + 1.25, d.y / r - 1.0);
    vec2 lie = normalize(vec2(-g.y * sign(p.x + 1e-5), g.x));
    vec4 px; float shade, dark = 1.0;
    if (vInfo.x > 2.5) {
      // His real tail, short and brown
      float e = p.y > 0.3 ? length(vec2(p.x / 0.8, (p.y - 0.3) / 0.6)) : abs(p.x) / mix(0.8, 0.45, clamp((0.3 - p.y) / 4.0, 0.0, 1.0));
      float aa = fwidth(e) + 1e-4;
      px = vec4(1.0, 0.0, 1.0, 1.0) * (1.0 - smoothstep(1.0 - aa, 1.0 + aa, e));
      shade = 1.0 - smoothstep(0.9, 1.4, e);
      dark = (0.22 + 0.16 * step(0.0, sin(p.y * 7.0 + 2.0 * p.x * p.x))) * (1.0 - 0.4 * smoothstep(0.5, 1.0, e)) * (1.0 - 0.5 * exp(-pow(p.x / 0.06, 2.0)));
    } else if (vInfo.x > 1.5) {
      // A scale of the back: gold-green, a dark hem, and a bright line inside it
      float e = length(vec2(p.x / 0.92, p.y > -0.1 ? (p.y + 0.1) / 0.92 : 0.25 * (p.y + 0.1)));
      float aa = fwidth(e) + 1e-4;
      float barb = abs(fract((abs(p.x) * 1.1 - p.y + 0.4 * p.x * p.x) * 8.0) - 0.5) * 2.0;
      barb = mix(barb, 0.5, smoothstep(0.02, 0.09, fwidth(p.y)));
      float a = 1.0 - smoothstep(1.0 - aa - 0.03 * barb, 1.0 + aa, e);
      float hem = smoothstep(0.84, 0.93, e);
      side *= 0.25;
      float spacing = mix(182.0, 163.0, smoothstep(0.25, 0.80, e)) + 6.0 * (barb - 0.5);
      float light = mix(0.16 + 0.42 * smoothstep(0.1, 0.8, e), 0.03, hem) * (0.55 + 0.80 * barb);
      px = vec4((spacing - 112.0) / 84.0, light, 0.0, 1.0) * a;
      shade = 1.0 - smoothstep(0.8, 1.35, length((p + vec2(0.0, 0.06)) / vec2(0.95, 1.05)));
      dark = mix(0.45, 1.0, smoothstep(-0.9, 0.2, p.y));
    } else {
      vec4 head = vInfo.x > 0.5 ? texture2D(uFish, frame(p), -0.8) : texture2D(uEye, frame(p), -0.8);
      vec4 stem = texture2D(uStem, vec2(p.x / ${f(2 * HALF_WIDE)} + 0.5, p.y / ${f(STEM_LONG)} + vInfo.y), -0.8);
      float low = smoothstep(-0.82, -1.12, p.y);
      px = mix(head, stem, low);
      // The shadow is the feather itself, out of focus and a little lower
      vec2 off = p + vec2(0.05, 0.10);
      shade = mix(vInfo.x > 0.5 ? texture2D(uFish, frame(off), 5.0).a : texture2D(uEye, frame(off), 5.0).a, 0.55 * smoothstep(1.0, 0.2, abs(p.x)), low);
      shade *= smoothstep(1.0, 0.8, abs(p.x) / ${f(HALF_WIDE)}) * smoothstep(1.2, 0.95, p.y);
      dark = mix(1.0, 0.62, low);
      // From afar, deeper green between the eyes keeps them apart
      dark *= 1.0 - 0.55 * uFar * smoothstep(0.70, 1.0, length(p * vec2(1.15, 1.0)));
    }
    float cover = px.a;
    vec3 q = px.rgb / max(cover, 0.004);
    float spacing = 112.0 + 84.0 * clamp(q.r, 0.0, 1.0) + 3.0 * (vInfo.y - 0.5);
    vec3 c = feather(spacing, q.g * dark * (0.86 + 0.28 * vInfo.y), vAt, n, w, t, lie, side, v);
    c += c * vInfo.z * 1.3;
    float day = clamp(dot(n, normalize(uSun - vAt)), 0.0, 1.0);
    c = mix(c, vec3(0.62, 0.52, 0.36) * (0.05 + 0.40 * day) * dark, clamp(q.b, 0.0, 1.0));
    c *= uLit * (1.0 + 0.5 * uPick);
    // Lower and further in there is less sky to see
    c *= mix(0.55, 1.0, smoothstep(0.05, 0.6, vInfo.w));
    float a = facing * cover;
    gl_FragColor = vec4(c * a, a + facing * shade * 0.62 * (1.0 - cover));
  }
`;

// ---- one feather, very close

export const HERO_VERTEX = /* glsl */ `
  uniform float uBend;
  varying vec2 vP;
  varying vec3 vAt, vN, vW, vT;
  void main() {
    vP = position.xy;
    // It curls a little towards us along its middle and at the tip
    vec3 p = position;
    p.z = uBend * (0.10 * p.y * p.y - 0.16 * p.x * p.x);
    vec3 n = normalize(vec3(uBend * 0.32 * p.x, -uBend * 0.20 * p.y, 1.0));
    mat3 m = mat3(modelMatrix);
    vAt = (modelMatrix * vec4(p, 1.0)).xyz;
    vN = normalize(m * n); vW = normalize(m * vec3(1.0, 0.0, -n.x)); vT = normalize(m * vec3(0.0, 1.0, -n.y));
    gl_Position = projectionMatrix * viewMatrix * vec4(vAt, 1.0);
  }
`;
export const HERO_FRAGMENT = /* glsl */ `
  uniform float uSeen, uTime;
  varying vec2 vP;
  varying vec3 vAt, vN, vW, vT;
  ${LIGHT}
  ${IRIDESCENCE}
  ${FEATHER_LIGHT}
  ${NOISE}
  ${PLUME}
  void main() {
    float pixel = max(length(dFdx(vP)), length(dFdy(vP)));
    vec3 n = normalize(vN), w = normalize(vW), t = normalize(vT), v = normalize(cameraPosition - vAt);
    vec4 sum = vec4(0.0);
    for (int i = 0; i < 2; i++) {
      vec2 p = vP + (i == 0 ? 0.25 : -0.25) * vec2(1.0, 0.6) * pixel;
      Plume o = plume(p, pixel);
      float side = clamp(p.x * 9.0, -1.0, 1.0);
      // Every barb is round, and beaded with side branches that each catch the light at their own angle
      vec2 across = vec2(o.lie.y, -o.lie.x);
      float run = dot(p, o.lie) * 118.0 + o.round * 1.6;
      float bead = hash(vec2(floor(run), floor(strand(p, 1.25) * 16.0) + side * 31.0));
      float near = smoothstep(0.011, 0.004, pixel);
      float cut = abs(fract(run) - 0.5) * 2.0;
      vec3 m = normalize(n + near * ((across.x * w + across.y * t) * o.round * 0.9 + (o.lie.x * w + o.lie.y * t) * (bead - 0.5) * 0.26));
      float light = o.light * mix(1.0, (0.62 + 0.52 * smoothstep(0.05, 0.6, cut)) * (0.78 + 0.44 * bead), near);
      vec3 c = feather(o.spacing + near * (bead - 0.5) * 2.6, light, vAt, m, w, t, o.lie, side, v);
      float day = clamp(dot(n, normalize(uSun - vAt)), 0.0, 1.0);
      float shaft = sqrt(max(0.0, 1.0 - pow(abs(p.x) / 0.034, 2.0)));
      c = mix(c, vec3(0.70, 0.60, 0.42) * (0.03 + 0.42 * day) * (0.35 + 0.65 * shaft), clamp(o.quill, 0.0, 1.0));
      sum += vec4(c, 1.0) * o.cover;
    }
    sum *= 0.5 * uSeen;
    gl_FragColor = sum;
  }
`;

// ---- the bird

export const BIRD_VERTEX = /* glsl */ `
  attribute vec3 aLie;
  attribute vec4 aLook; // spacing, light, pattern, and a number of its own
  attribute vec2 aShape;
  uniform vec2 uSway;
  varying vec3 vAt, vN, vLie, vLocal;
  varying vec4 vLook;
  varying vec2 vShape;
  ${FLIP}
  void main() {
    vec3 p = position;
    float k = clamp((p.y - 0.45) / 0.25, 0.0, 1.0);
    k = k * k * (3.0 - 2.0 * k) * step(aLook.z, 5.5);
    p.xz += uSway * k;
    vLocal = position; vLook = aLook; vShape = aShape;
    mat3 m = mat3(modelMatrix);
    vN = m * normal; vLie = m * aLie;
    vec4 at = modelMatrix * vec4(p, 1.0);
    vAt = at.xyz;
    at.y *= uFlip;
    gl_Position = projectionMatrix * viewMatrix * at;
  }
`;
export const BIRD_FRAGMENT = /* glsl */ `
  uniform float uPick;
  varying vec3 vAt, vN, vLie, vLocal;
  varying vec4 vLook;
  varying vec2 vShape;
  ${LIGHT}
  ${IRIDESCENCE}
  ${FEATHER_LIGHT}
  ${NOISE}
  void main() {
    vec3 v = normalize(cameraPosition - vAt), n = normalize(vN);
    if (dot(n, v) < 0.0 && vShape.x < 5.0) n = -n;
    vec3 t = normalize(vLie - n * dot(vLie, n)), w = cross(t, n);
    vec3 l = normalize(uSun - vAt), h = normalize(l + v);
    float day = clamp((dot(n, l) + 0.12) / 1.12, 0.0, 1.0), nh = clamp(dot(n, h), 0.0, 1.0);
    float rim = pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 3.0);
    float pattern = vLook.z, seed = vLook.w, a = 1.0, up = 1.0, barb = 0.5;
    vec2 s = vShape;
    bool loose = s.x < 5.0;
    vec3 c;
    if (loose && pattern < 6.5) {
      // The outline of a small feather, a little frayed
      float e = s.y > 0.55 ? length(vec2(s.x, (s.y - 0.55) / 0.45)) : abs(s.x) / mix(0.55, 1.0, s.y / 0.55);
      float f = (abs(s.x) * 0.9 - s.y * 2.2) * 5.0;
      barb = abs(fract(f) - 0.5) * 2.0;
      barb = mix(barb, 0.5, smoothstep(0.35, 0.9, fwidth(f)));
      a = 1.0 - smoothstep(0.86 - 0.12 * barb, 1.0, e);
      up = mix(0.32, 1.0, smoothstep(0.25, 0.85, s.y));
      n = normalize(n + 0.22 * s.x * w + 0.10 * (seed - 0.5) * w - 0.10 * (s.y - 0.5) * t);
    }
    vec2 lie = normalize(vec2(0.35 * sign(s.x + 1e-4), 1.0));
    if (pattern < 0.5) {
      c = feather(vLook.x + 5.0 * (seed - 0.5), vLook.y * up * (0.72 + 0.56 * barb), vAt, n, w, t, lie, clamp(s.x * 2.0, -1.0, 1.0) * float(loose), v);
      // Satin: a broad soft light along the neck
      c += iridescent(vLook.x + 6.0, 0.55, 0.3) * (pow(nh, 9.0) * 0.34 * up + rim * 0.16) * vLook.y;
    } else if (pattern < 1.5) {
      float e = length(vec2(s.x, (s.y - 0.5) / 0.5));
      float hem = smoothstep(0.62, 0.78, e);
      c = feather(vLook.x, mix(0.75, 0.05, hem) * up * (0.7 + 0.6 * barb), vAt, n, w, t, lie, clamp(s.x * 2.0, -1.0, 1.0), v);
    } else if (pattern < 2.5) {
      float bars = sin(s.y * vLook.x * (1.5 + 0.7 * seed) + seed * 17.0 + 3.2 * noise(vec2(s.x * 2.0 + 9.0, seed * 40.0 + s.y * 4.0)) - 1.8 * abs(s.x));
      c = mix(vec3(0.034, 0.026, 0.019), mix(vec3(0.36, 0.25, 0.135), vec3(0.27, 0.19, 0.115), fract(seed * 7.0)), smoothstep(-0.05, 0.75, bars)) * up;
      // Each lies over the next, so its edges are dark and its shaft shows
      c *= mix(1.0, 0.35, smoothstep(0.45, 0.95, abs(s.x))) * (1.0 - 0.45 * exp(-pow(s.x / 0.07, 2.0)));
      c *= 0.12 + 0.85 * day * (0.75 + 0.5 * barb);
    } else if (pattern < 3.5) {
      c = mix(vec3(0.20, 0.072, 0.022), vec3(0.060, 0.026, 0.014), smoothstep(0.45, 1.0, s.y)) * mix(0.45, 1.0, smoothstep(0.05, 0.4, s.y));
      c *= mix(1.0, 0.12, smoothstep(0.35, 0.90, abs(s.x))) * (1.0 - 0.5 * exp(-pow(s.x / 0.06, 2.0)));
      c *= 0.10 + 0.95 * day * (0.72 + 0.56 * barb);
    } else if (pattern < 4.5) {
      c = vec3(0.020, 0.022, 0.020) * up * (0.5 + 1.6 * day * (0.6 + 0.8 * barb)) + feather(150.0, 0.12 * up, vAt, n, w, t, lie, 0.0, v);
    } else if (pattern < 5.5) {
      float ring = 0.75 + 0.25 * smoothstep(-0.3, 0.3, sin(vLocal.y * 520.0));
      c = vec3(0.15, 0.125, 0.105) * ring * (0.15 + day) + vec3(0.10) * pow(nh, 30.0);
    } else if (pattern < 6.5) {
      // The head: blue, with bare white skin above and below a dark stripe through the eye
      vec3 q = vec3(abs(vLocal.x), vLocal.yz);
      float grain = noise(q.zy * vec2(420.0, 900.0));
      vec3 blue = feather(141.0 + 4.0 * grain, 0.95 * (0.7 + 0.6 * grain), vAt, n, w, t, vec2(0.0, 1.0), 0.0, v) + iridescent(146.0, 0.5, 0.3) * (pow(nh, 10.0) * 0.30 + 0.14 * rim);
      float edge = 0.0016;
      float above = 0.0435 + 0.10 * (q.z - 0.030) * (1.0 - 9.0 * (q.z - 0.03));
      float top = (1.0 - smoothstep(0.0028 - edge, 0.0028 + edge, abs(q.y - above - 0.0045))) * smoothstep(-0.004, 0.004, q.z) * smoothstep(0.066, 0.058, q.z);
      vec2 u = (q.zy - vec2(0.024, 0.0245)) / vec2(0.021, 0.0075);
      u.y += 0.35 * u.x * u.x;
      float under = 1.0 - smoothstep(0.86, 1.04, length(u));
      float stripe = (1.0 - smoothstep(0.0040, 0.0062, abs(q.y - 0.0375 + 0.06 * (q.z - 0.03)))) * smoothstep(0.000, 0.008, q.z);
      c = mix(blue, vec3(0.010, 0.011, 0.016) * (0.4 + day), stripe);
      c = mix(c, vec3(0.80, 0.79, 0.75) * (0.10 + 0.55 * day) * (0.85 + 0.3 * grain), max(top, under) * smoothstep(0.010, 0.018, q.x));
    } else if (pattern < 7.5) {
      // A plume of the crest: a bare shaft with a small fan at its end
      float shaft = 1.0 - smoothstep(0.05, 0.05 + fwidth(s.x) + 0.02, abs(s.x));
      vec2 u = vec2(s.x, (s.y - 0.86) / 0.14);
      float fan = 1.0 - smoothstep(0.80, 1.0, length(u) + 0.10 * sin(atan(u.x, u.y + 1.4) * 34.0));
      a = max(shaft * step(s.y, 0.86), fan);
      c = mix(vec3(0.05, 0.05, 0.045) * (0.3 + day), feather(142.0, 1.1, vAt, n, w, t, lie, 0.0, v) + iridescent(142.0, 0.3, 0.2) * 0.12, fan);
    } else if (pattern < 8.5) {
      c = vec3(0.24, 0.21, 0.18) * (0.12 + 0.9 * day) * mix(0.5, 1.1, smoothstep(0.010, 0.026, vLocal.y)) + vec3(0.5) * pow(nh, 40.0) * 0.35;
    } else {
      vec3 r = reflect(-v, n);
      c = vec3(0.022, 0.010, 0.005) + WARM * 1.8 * smoothstep(0.93, 0.98, dot(r, l)) + SKY * 0.10 * smoothstep(0.2, 0.9, r.y);
    }
    if (a < 0.35 && !loose) a = 1.0;
    if (a < 0.02) discard;
    // The breast hides the root of the train from the sun, and the ground is dark
    c *= mix(0.45, 1.0, smoothstep(0.24, 0.42, vAt.y));
    c *= uLit * (1.0 + 0.5 * uPick);
    gl_FragColor = vec4(c, a);
  }
`;

// ---- the garden

/** The garden is painted once, at the start */
export const HEDGE_BAKE = /* glsl */ `
  uniform vec4 uFrame;
  varying vec2 vUv;
  ${NOISE}
  mat2 turn(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
  void main() {
    vec2 p = uFrame.xy + vUv * uFrame.zw;
    float form = fbm(p * vec2(0.9, 1.1) + 4.0), dapple = smoothstep(0.42, 0.70, fbm(p * 1.3 + vec2(9.0, 2.0)));
    vec3 c = vec3(0.0010, 0.0022, 0.0018);
    // Leaves in layers, the inner ones nearly black
    for (int k = 0; k < 7; k++) {
      float z = float(k) / 6.0, size = mix(0.042, 0.055, z);
      vec2 q = p / size + vec2(float(k) * 17.3, float(k) * 5.1), cell = floor(q);
      for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) {
        vec2 id = cell + vec2(float(i), float(j));
        float h = hash(id + float(k) * 3.1), h2 = hash(id * 1.7 + 11.0), h3 = hash(id + 41.0);
        if (h3 < 0.12 + 0.25 * z) continue;
        vec2 d = turn((h - 0.5) * 4.2 + 0.5) * (q - id - vec2(h, h2));
        float along = d.y / 0.62, wide = 0.27 * (1.0 - along * along) * (1.0 - 0.25 * along);
        float aa = 0.10;
        float m = (1.0 - smoothstep(wide - aa, wide + aa * 0.4, abs(d.x))) * step(abs(along), 1.0);
        float half_ = d.x > 0.0 ? 1.0 : 0.72;
        float rib = exp(-pow(d.x / 0.035, 2.0));
        vec3 leaf = mix(vec3(0.0045, 0.0145, 0.0075), vec3(0.016, 0.040, 0.012), h2) * (half_ + 0.5 * rib);
        leaf += vec3(0.022, 0.034, 0.030) * pow(max(0.0, 1.0 - abs(d.x - 0.09) / 0.09), 2.0) * step(0.55, h);
        leaf *= mix(0.10, 1.15, z * z) * (0.45 + 1.2 * form);
        leaf += vec3(0.026, 0.044, 0.018) * z * z * dapple * (0.25 + h) * half_;
        c = mix(c * mix(1.0, 0.75, m), leaf, m);
      }
    }
    // Darker towards the ground
    c *= mix(0.30, 1.0, smoothstep(-0.05, 0.75, p.y));
    gl_FragColor = vec4(c, 1.0);
  }
`;

export const PLACE_VERTEX = /* glsl */ `
  varying vec3 vAt;
  void main() { vec4 at = modelMatrix * vec4(position, 1.0); vAt = at.xyz; gl_Position = projectionMatrix * viewMatrix * at; }
`;

const BIRDS = /* glsl */ `
  uniform vec4 uBirds[7]; // where each stands, how long his train is as shown, and whether he can be seen
`;

export const HEDGE_FRAGMENT = /* glsl */ `
  uniform sampler2D uPaint;
  uniform vec4 uFrame;
  uniform float uDay, uSoft, uRow;
  uniform vec3 uSun;
  varying vec3 vAt;
  ${BIRDS}
  void main() {
    vec2 uv = (vAt.xy - uFrame.xy) / uFrame.zw;
    vec3 c = texture2D(uPaint, uv, uSoft).rgb;
    // Light falls across it from the side where the sun is
    float a = dot(vAt.xy - vec2(0.0, 0.8), normalize(vec2(uSun.x, 1.6)));
    c *= 0.62 + 0.75 * smoothstep(-1.2, 2.2, a);
    // Behind the row, low warm light rakes through the garden and catches the outer leaves
    float beam = smoothstep(0.35, 0.75, 0.5 + 0.5 * sin(dot(vAt.xy, vec2(0.62, 1.0)) * 2.1 + 0.9 * sin(vAt.x * 1.3)));
    float lit = dot(c, vec3(0.3, 0.6, 0.1));
    c *= 1.0 + uRow * vec3(3.1, 1.55, 0.40) * (0.28 + 1.0 * beam) * smoothstep(0.004, 0.030, lit) * smoothstep(0.1, 1.1, vAt.y);
    vec2 slip = normalize(uSun.xy) * -0.16;
    float dark = 0.0;
    for (int i = 0; i < 7; i++) {
      vec4 b = uBirds[i];
      vec2 d = vAt.xy - vec2(b.x, 0.42) - slip;
      dark = max(dark, b.w * smoothstep(1.0, 0.3, b.y) * smoothstep(0.12, 0.5, b.z) * (1.0 - smoothstep(0.75, 1.5, length(d) / (b.z * 1.02 + 0.12))));
    }
    c *= 1.0 - 0.80 * dark;
    gl_FragColor = vec4(c * uDay, 1.0);
  }
`;

export const GROUND_BAKE = /* glsl */ `
  uniform vec4 uFrame;
  varying vec2 vUv;
  ${NOISE}
  void main() {
    vec2 p = uFrame.xy + vUv * uFrame.zw;
    p += 0.018 * (vec2(noise(p * 7.0), noise(p * 7.0 + 30.0)) - 0.5);
    // Old flagstones in uneven rows
    float row = floor(p.y / 0.52), in_ = fract(p.y / 0.52) * 0.52;
    float wide = 0.72 + 0.35 * hash(vec2(row, 1.0)), x = p.x + 3.0 * hash(vec2(row, 5.0));
    float col = floor(x / wide), across = fract(x / wide) * wide;
    float gap = min(min(across, wide - across), min(in_, 0.52 - in_));
    float h = hash(vec2(row, col));
    float grit = fbm(p * 46.0), blot = fbm(p * 5.0 + h * 9.0);
    vec3 stone = mix(vec3(0.030, 0.033, 0.031), vec3(0.068, 0.066, 0.056), h * 0.6 + 0.5 * blot) * (0.60 + 0.75 * grit);
    float lichen = smoothstep(0.60, 0.66, fbm(p * 11.0 + 3.0)) * smoothstep(0.5, 0.7, fbm(p * 2.0 + 13.0));
    stone = mix(stone, vec3(0.085, 0.090, 0.062) * (0.7 + 0.6 * grit), lichen * 0.6);
    float creep = 0.020 + 0.045 * smoothstep(0.45, 0.75, fbm(p * 3.0 + 7.0)) + 0.03 * (noise(p * 40.0) - 0.5);
    float moss = 1.0 - smoothstep(creep, creep + 0.018, gap);
    float tuft = fbm(p * 90.0);
    vec3 green = mix(vec3(0.004, 0.012, 0.003), vec3(0.030, 0.056, 0.010), tuft * tuft * 1.8);
    float worn = smoothstep(creep, creep + 0.09, gap);
    vec3 c = mix(stone * (0.45 + 0.55 * worn), green, moss);
    // Wet stone is a mirror, moss is not
    float wet = (1.0 - moss) * smoothstep(0.35, 0.65, fbm(p * 2.4 + 31.0)) * (0.55 + 0.45 * worn);
    gl_FragColor = vec4(c, wet);
  }
`;

export const GROUND_FRAGMENT = /* glsl */ `
  uniform sampler2D uPaint, uMirror;
  uniform vec4 uFrame;
  uniform vec2 uScreen;
  uniform float uDay, uTime;
  uniform vec3 uSun;
  varying vec3 vAt;
  ${BIRDS}
  ${NOISE}
  void main() {
    vec4 g = texture2D(uPaint, (vAt.xz - uFrame.xy) / uFrame.zw);
    vec3 v = normalize(cameraPosition - vAt);
    float fresnel = 0.04 + 0.96 * pow(1.0 - v.y, 4.0);
    vec2 bump = vec2(noise(vAt.xz * 9.0), noise(vAt.xz * 9.0 + 50.0)) - 0.5;
    // The sun comes over the hedge in patches
    float patch_ = smoothstep(0.40, 0.72, fbm(vAt.xz * vec2(0.8, 1.5) - 0.05 * uSun.xy + 6.0)) * smoothstep(-1.4, 0.8, vAt.z);
    float dark = 0.0;
    for (int i = 0; i < 7; i++) {
      vec4 b = uBirds[i];
      vec2 d = vAt.xz - b.xy;
      dark = max(dark, b.w * (0.92 * exp(-dot(d * vec2(8.0, 7.0), d)) + 0.0));
      d -= vec2(-uSun.x * 0.12, -0.10);
      dark = max(dark, b.w * 0.72 * (1.0 - smoothstep(0.2, 1.15, length(d / vec2(b.z * 0.95 + 0.16, 0.42)))));
    }
    vec3 c = g.rgb * (0.40 + 1.6 * patch_ * vec3(1.0, 0.88, 0.62));
    vec2 uv = gl_FragCoord.xy / uScreen + bump * vec2(0.010, 0.030) * (0.5 + g.a);
    vec3 seen = texture2D(uMirror, uv, 2.2).rgb;
    c *= 1.0 - 0.86 * dark;
    c += seen * g.a * fresnel * 1.15 + vec3(0.020, 0.030, 0.032) * g.a * fresnel;
    // Dew
    vec2 q = vAt.xz * 64.0, id = floor(q);
    float drop = step(0.955, hash(id)) * smoothstep(0.32, 0.05, length(fract(q) - 0.5 - 0.3 * (vec2(hash(id + 3.0), hash(id + 9.0)) - 0.5)));
    float wink = pow(0.5 + 0.5 * sin(uTime * (0.4 + hash(id + 5.0)) + hash(id + 1.0) * ${TAU} + uSun.x * 3.0), 6.0);
    c += vec3(0.9, 0.95, 0.85) * drop * (0.06 + 0.65 * wink) * (1.0 - dark) * smoothstep(0.55, 0.12, fwidth(q.x)) * (0.3 + patch_);
    c *= smoothstep(-1.75, -1.0, vAt.z) * smoothstep(4.15, 2.0, vAt.z);
    gl_FragColor = vec4(c * uDay, 1.0);
  }
`;

/** Petals on the air, and motes in the sun */
export const DRIFT_VERTEX = /* glsl */ `
  attribute vec4 iSeed;
  uniform float uTime;
  uniform vec3 uBox, uMid;
  varying vec2 vP;
  varying float vKind, vLight;
  void main() {
    vP = position.xy;
    vKind = step(0.86, iSeed.w);
    float t = uTime * mix(0.012, 0.045, vKind) * (0.6 + iSeed.x);
    vec3 at = fract(vec3(iSeed.x + 0.02 * sin(uTime * 0.3 + iSeed.y * 40.0) + t * 0.25, iSeed.y - t, iSeed.z)) - 0.5;
    at.x = mix(at.x, sign(at.x) * (0.30 + 0.38 * abs(at.x)), vKind); // petals keep clear of his face
    vec3 c = uMid + at * uBox;
    float a = uTime * (0.4 + iSeed.x) + iSeed.y * ${TAU};
    float size = mix(0.0022 + 0.0028 * iSeed.x, 0.013 + 0.008 * iSeed.x, vKind);
    vec3 p = vec3(position.xy * size, 0.0);
    if (vKind > 0.5) { p.y *= 0.62; p.xy = mat2(cos(a), -sin(a), sin(a), cos(a)) * p.xy; p.x *= 0.35 + 0.65 * abs(sin(a * 0.7)); }
    vLight = smoothstep(0.5, 0.36, abs(at.y)) * smoothstep(0.5, 0.4, abs(at.x)) * mix(0.35 + 0.65 * sin(a) * sin(a), 1.0, vKind);
    vec4 e = viewMatrix * vec4(c, 1.0);
    gl_Position = projectionMatrix * (e + vec4(p.xy, 0.0, 0.0));
  }
`;
export const DRIFT_FRAGMENT = /* glsl */ `
  uniform float uDay;
  varying vec2 vP;
  varying float vKind, vLight;
  void main() {
    float r = length(vP);
    float a = vKind > 0.5 ? 1.0 - smoothstep(0.86, 1.0, r + 0.2 * smoothstep(0.5, 1.0, vP.x)) : exp(-r * r * 4.0) - 0.018;
    vec3 c = vKind > 0.5 ? mix(vec3(0.42, 0.17, 0.17), vec3(0.62, 0.40, 0.36), vP.x * 0.5 + 0.5) * 0.75 : vec3(1.0, 0.86, 0.55) * 0.42;
    a = max(a, 0.0) * vLight * uDay;
    gl_FragColor = vec4(c * a, vKind > 0.5 ? a : 0.0);
  }
`;
