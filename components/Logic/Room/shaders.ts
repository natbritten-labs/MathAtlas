import { CURL } from './body';

/** One low sun from the left, a blue sky and warm stone all round. Everything casts and takes real shadows. */
const LIGHT = /* glsl */ `
  uniform float uTime;
  uniform sampler2D uShade;    // how far the sun can see
  uniform mat4 uSunView;
  uniform vec3 uSun;           // towards the sun
  const vec3 SUN = vec3(2.70, 2.10, 1.26);
  float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + 1.0), f.x), f.y);
  }
  float fbm(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { s += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.1; a *= 0.5; } return s; }
  float sunAt(vec3 p, vec3 n, float soft) {
    vec3 q = (uSunView * vec4(p + n * 0.035, 1.0)).xyz * 0.5 + 0.5;
    if (q.x < 0.005 || q.y < 0.005 || q.x > 0.995 || q.y > 0.995 || q.z > 0.999) return 1.0;
    float s = 0.0;
    float a = hash(gl_FragCoord.xy) * 6.283;
    for (int i = 0; i < 6; i++) {
      float r = soft * sqrt((float(i) + 0.5) / 6.0), t = a + float(i) * 2.4;
      s += step(q.z - 0.0011, texture2D(uShade, q.xy + r * vec2(cos(t), sin(t))).r);
    }
    return s / 6.0;
  }
  vec3 around(vec3 n) { return mix(vec3(0.50, 0.40, 0.25), vec3(0.46, 0.60, 0.84), 0.5 + 0.5 * n.y) * 0.66; }
  /** Deeper shadows and fuller colours */
  vec3 rich(vec3 c) { return c * c / (c + 0.115) * 1.16; }
  /** Morning air, warmer towards the sun */
  vec3 air(vec3 c, vec3 p) {
    float d = max(0.0, distance(p, cameraPosition) - length(cameraPosition.xz) - 2.0);
    float f = 1.0 - exp(-d * 0.0105);
    return rich(mix(c, mix(vec3(0.62, 0.70, 0.74), vec3(1.05, 0.86, 0.56), smoothstep(6.0, -14.0, p.x)), f));
  }
`;

export const DEPTH_FRAGMENT = 'void main() {}';

export const NECK_VERTEX = /* glsl */ `
  attribute vec3 aPart;
  attribute vec4 iFrom;  // where it starts, and how thick it is there
  attribute vec4 iTo;    // where it ends, and how thick
  attribute vec4 iStart; // the way it sets out, and how far it has unrolled
  attribute vec4 iEnd;   // the way it arrives, and a number of its own
  attribute vec4 iMore;  // family, on the ground or not, dark inside, leafy
  varying vec3 vPlace;
  varying vec3 vNormal2;
  varying vec4 vSkin;    // round it, along it, scales round it, part
  varying vec4 vMore;
  varying vec2 vLeaf;
  uniform float uTime;
  float span;
  vec3 along(float s) {
    float s2 = s * s, s3 = s2 * s;
    vec3 p = iFrom.xyz * (2.0 * s3 - 3.0 * s2 + 1.0) + iStart.xyz * span * (s3 - 2.0 * s2 + s) + iTo.xyz * (3.0 * s2 - 2.0 * s3) + iEnd.xyz * span * (s3 - s2);
    float w = sin(3.14159265 * s); w = w * w * span * 0.05 * (iMore.y > 0.5 ? 1.0 : 0.5);
    float at = s * 7.0 + iEnd.w * 2.5 + iMore.x * 1.7;
    return p + vec3(w * sin(at), 0.0, w * cos(at));
  }
  /** The rolled end of a young neck. The same sums are in body.ts. */
  vec3 rolled(float t) {
    float g = iStart.w;
    if (t <= g || g > 0.999) return along(t);
    vec3 e = along(g), b = normalize(along(min(1.0, g + 0.01)) - along(max(0.0, g - 0.01)));
    vec3 d = iTo.xyz - iFrom.xyz;
    vec3 c = normalize(vec3(d.y + 1e-3, -d.x, d.z * 0.15));
    c = normalize(c - b * dot(c, b));
    float turns = ${CURL.toFixed(1)} * (1.0 - g) + 0.01;
    float r = (1.0 - g) * span * (0.3 + 0.7 * g) / (turns * 0.62);
    float u = (t - g) / (1.0 - g), a = turns * u, s = r * (1.0 - 0.75 * u);
    return e + c * (r - s * cos(a)) + b * s * sin(a);
  }
  void main() {
    span = distance(iFrom.xyz, iTo.xyz) * 1.1;
    float t = position.y;
    float h = 0.012;
    vec3 p = rolled(t);
    vec3 way = normalize(rolled(min(1.0, t + h)) - rolled(max(0.0, t - h)) + vec3(0.0, 1e-5, 0.0));
    vec3 chord = iTo.xyz - iFrom.xyz;
    vec3 n = normalize(cross(chord, vec3(0.12, 0.0, 1.0)) + 1e-4);
    n = normalize(n - way * dot(n, way));
    vec3 m = cross(way, n);
    float young = mix(0.45, 1.0, iStart.w);
    float thick = mix(iFrom.w, iTo.w, smoothstep(0.0, 1.0, t)) * young;
    thick *= 1.0 + (iMore.y > 0.5 ? 0.55 * exp(-t * 9.0) : 0.12 * exp(-t * 12.0)) + 0.16 * exp(-(1.0 - t) * 14.0);
    vec3 normal2;
    vLeaf = vec2(0.0);
    float mid = mix(iFrom.w, iTo.w, 0.5);
    if (aPart.x < 0.5) {
      float a = position.x * 6.2831853;
      normal2 = n * cos(a) + m * sin(a);
      // The belly is a little flat
      p += normal2 * thick * (1.0 - 0.10 * smoothstep(0.5, 1.0, sin(a)));
    } else if (aPart.x < 1.5) {
      // Fins, on the side away from us
      vec3 back = normalize(-m + n * 0.25);
      p += back * thick * (0.90 + position.x * 0.85) + way * position.x * thick * 0.35;
      normal2 = n;
      vLeaf = aPart.yz;
    } else {
      float turn = position.x + iEnd.w * 40.0;
      vec3 out_ = n * cos(turn) + m * sin(turn);
      vec3 side = cross(way, out_);
      float size = clamp(mid * 3.1, 0.17, 0.34) * iMore.w * smoothstep(0.5, 1.0, iStart.w) * (0.75 + 0.5 * fract(iEnd.w * 17.0 + position.x));
      float v = position.z, flap = 0.12 * sin(uTime * 1.9 + turn * 3.0);
      float wide = 0.40 * pow(max(0.0, sin(3.14159 * (0.06 + 0.92 * v))), 0.8);
      vec3 go = normalize(out_ * 0.8 + way * 0.55 + vec3(0.0, 0.2, 0.0));
      vec3 lift = cross(side, go);
      p += out_ * thick * 0.8 + go * v * size + side * aPart.y * wide * size + lift * size * (abs(aPart.y) * 0.10 - v * v * (0.28 + flap));
      normal2 = normalize(lift + side * aPart.y * -0.35 + go * v * 0.5);
      vLeaf = aPart.yz;
    }
    vPlace = p; vNormal2 = normal2; vMore = iMore;
    // Round it there is a whole number of scales, and each is nearly as long as it is wide
    float many = max(8.0, floor(6.2831853 * mid / max(0.030, mid * 0.36)));
    vSkin = vec4(position.x, t * span * many / (6.2831853 * mid * 0.72), many, aPart.x);
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
  }
`;
export const NECK_FRAGMENT = /* glsl */ `
  varying vec3 vPlace;
  varying vec3 vNormal2;
  varying vec4 vSkin;
  varying vec4 vMore;
  varying vec2 vLeaf;
  ${LIGHT}
  void main() {
    vec3 n = normalize(vNormal2), v = normalize(cameraPosition - vPlace);
    float shade = mix(0.58, 1.0, vMore.z);
    if (vSkin.w > 0.5) {
      if (dot(n, v) < 0.0) n = -n;
      float sun = sunAt(vPlace, n, 0.0012), d = dot(n, uSun);
      bool fin = vSkin.w < 1.5;
      float rib = fin ? 0.0 : smoothstep(0.10, 0.03, abs(vLeaf.x));
      vec3 green = fin ? mix(vec3(0.06, 0.24, 0.12), vec3(0.72, 0.42, 0.20), vLeaf.y) : mix(vec3(0.075, 0.25, 0.060), vec3(0.17, 0.38, 0.075), vLeaf.y);
      vec3 c = green * (around(n) * shade + SUN * sun * max(0.0, d)) * (1.0 + 0.3 * rib);
      c += green * vec3(1.5, 1.8, 0.45) * SUN * sun * max(0.0, -d) * 0.9;
      c += SUN * sun * 0.10 * pow(max(0.0, dot(n, normalize(uSun + v))), 24.0);
      gl_FragColor = vec4(air(c, vPlace), 1.0);
      return;
    }
    // ---- scales that lap over one another like tiles
    float round_ = vSkin.z;
    vec2 q = vec2(vSkin.x * round_, vSkin.y);
    float px = length(fwidth(q));
    float line = floor(q.y), fy = fract(q.y);
    float fx = fract(q.x + 0.5 * mod(line, 2.0)) - 0.5;
    float in_ = step(fx * fx * 4.0 + fy * fy, 1.0);
    vec2 cell = vec2(floor(q.x + 0.5 * mod(line, 2.0)), line);
    if (in_ < 0.5) { line += 1.0; fy -= 1.0; fx = fract(q.x + 0.5 * mod(line, 2.0)) - 0.5; cell = vec2(floor(q.x + 0.5 * mod(line, 2.0)), line); }
    cell.x = mod(cell.x, round_);
    float rim = 1.0 - sqrt(min(1.0, fx * fx * 4.0 + max(0.0, fy) * max(0.0, fy)));
    float detail = 1.0 - smoothstep(0.35, 1.1, px);
    vec3 way = normalize(cross(n, normalize(cross(vec3(0.0, 1.0, 0.13), n) + 1e-4)));
    vec3 over = cross(way, n);
    vec3 bump = normalize(n + detail * (over * fx * 0.85 + way * (fy * 0.55 - 0.12)));
    float own = hash(cell + vMore.x * 7.0);
    float belly = smoothstep(0.35, 0.85, sin(vSkin.x * 6.2831853));
    vec3 skin = mix(vec3(0.022, 0.135, 0.075), vec3(0.060, 0.300, 0.140), own);
    skin = mix(skin, vec3(0.13, 0.42, 0.17), 0.55 * belly);
    // Older and darker at the foot, with bands of a bluer green
    float up = smoothstep(0.5, 3.4, vPlace.y);
    skin *= mix(vec3(0.62, 0.66, 0.70), vec3(1.12, 1.10, 0.95), up);
    skin = mix(skin, skin * vec3(0.55, 1.05, 1.35), 0.55 * smoothstep(0.2, 0.9, sin(vPlace.y * 7.0 + 1.5 * sin(vSkin.x * 6.28) + vMore.x * 2.0)));
    skin *= mix(1.0, 0.42 + 0.95 * smoothstep(0.0, 0.34, rim), detail);
    skin += detail * vec3(0.07, 0.10, 0.03) * smoothstep(0.25, 0.9, fy) * own;
    float sun = sunAt(vPlace, n, 0.0012);
    float d = dot(bump, uSun);
    float inner = shade * mix(0.55, 1.0, smoothstep(0.55, 1.9, vPlace.y));
    vec3 c = skin * (around(bump) * inner + SUN * sun * max(0.0, d * 0.94 + 0.06));
    vec3 hv = normalize(uSun + v);
    c += SUN * sun * (0.32 * pow(max(0.0, dot(bump, hv)), 42.0) + 0.06 * pow(max(0.0, dot(bump, hv)), 9.0));
    float edge = pow(1.0 - max(0.0, dot(bump, v)), 4.0);
    c += mix(vec3(0.20, 0.32, 0.34), vec3(0.50, 0.60, 0.66), 0.5 + 0.5 * bump.y) * edge * 0.55 * inner;
    gl_FragColor = vec4(air(c, vPlace), 1.0);
  }
`;

/** Colours of the three kinds of flower: coral, cream and deep magenta */
const PETALS = /* glsl */ `
  vec3 tipOf(float k) { return k < 0.5 ? vec3(0.98, 0.33, 0.20) : k < 1.5 ? vec3(0.92, 0.70, 0.42) : vec3(0.80, 0.055, 0.30); }
  vec3 footOf(float k) { return k < 0.5 ? vec3(0.66, 0.040, 0.055) : k < 1.5 ? vec3(0.78, 0.30, 0.17) : vec3(0.26, 0.006, 0.10); }
`;

export const FLOWER_VERTEX = /* glsl */ `
  attribute vec3 aPart;
  attribute vec4 iPlace; // and size
  attribute vec4 iFace;  // the way it looks, and how far it is open
  attribute vec4 iOwn;   // a number of its own, its kind, its eyelids (0 shut, 1 open), dark inside
  varying vec3 vPlace;
  varying vec3 vNormal2;
  varying vec3 vAt;
  varying vec4 vPart;
  varying vec4 vOwn;
  uniform float uTime;
  float open;
  vec3 petal(float u, float v, float ring, float angle, float n) {
    float kind = iOwn.y;
    float wob = sin(n * 12.9 + iOwn.x * 50.0);
    float flutter = 0.045 * sin(uTime * 2.3 + n * 1.7 + iOwn.x * 30.0);
    // How long, how wide and how far open
    float L, W, A, curl, r0 = 0.20, z0 = -0.02;
    if (ring < 0.5) { L = 0.96; W = kind < 0.5 ? 0.36 : kind < 1.5 ? 0.27 : 0.25; A = mix(0.20, 1.50, open); curl = 0.55; z0 = -0.10; }
    else if (ring < 1.5) { L = 0.76; W = kind < 0.5 ? 0.34 : kind < 1.5 ? 0.25 : 0.22; A = mix(0.12, 1.12, open); curl = 0.35; z0 = -0.06; }
    else if (ring < 2.5) { L = 0.30; W = 0.026; A = mix(0.10, 1.02, open); curl = 0.5; r0 = 0.37; z0 = 0.03; }
    else { L = 0.52; W = 0.17; A = mix(0.35, 1.95, open); curl = 0.5; r0 = 0.06; z0 = -0.15; }
    L *= 1.0 + 0.09 * wob;
    A += 0.10 * wob + flutter * v;
    float shape = ring > 1.5 && ring < 2.5 ? mix(0.8, 1.6, v) : kind < 0.5 ? pow(max(0.0, sin(3.14159 * (0.10 + 0.80 * v))), 0.62) * (0.55 + 0.6 * v) : pow(max(0.0, sin(3.14159 * (0.07 + 0.92 * pow(v, 1.15)))), 0.85);
    // The petal leans out more and more towards its tip
    float bend_ = A + curl * (v - 0.45);
    float mid = A - curl * 0.45 + curl * v * 0.5;
    float rho = r0 + L * v * sin(mid), z = z0 + L * v * cos(mid);
    float x = u * W * shape;
    vec2 back = vec2(cos(bend_), -sin(bend_)); // (outwards, forwards) across the petal, away from the face
    float cup = -(ring > 1.5 ? 0.06 : 0.20) * u * u * shape * W * 1.6 + 0.045 * v * v * sin(u * 5.0 + n * 2.0) * (kind < 0.5 ? 1.0 : 0.5);
    rho += back.x * cup; z += back.y * cup;
    vec2 e = vec2(cos(angle), sin(angle));
    return vec3(e * rho + vec2(-e.y, e.x) * x, z);
  }
  void main() {
    open = iFace.w;
    vec3 p, n;
    if (aPart.x < 0.5) {
      float u = position.x, v = position.y, h = 0.03;
      p = petal(u, v, position.z, aPart.y, aPart.z);
      vec3 a = petal(u + h, v, position.z, aPart.y, aPart.z) - petal(u - h, v, position.z, aPart.y, aPart.z);
      vec3 b = petal(u, v + h, position.z, aPart.y, aPart.z) - petal(u, max(0.0, v - h), position.z, aPart.y, aPart.z);
      n = normalize(cross(a, b) + 1e-6);
    } else {
      p = position; n = normal;
      p *= 1.38 * mix(0.55, 1.0, smoothstep(0.1, 0.7, open));
    }
    vAt = aPart.x < 0.5 ? p : position;
    vec3 f = normalize(iFace.xyz);
    vec3 x = normalize(cross(vec3(0.25 * (iOwn.x - 0.5), 1.0, 0.0), f));
    vec3 y = cross(f, x);
    vNormal2 = x * n.x + y * n.y + f * n.z;
    vPlace = iPlace.xyz + (x * p.x + y * p.y + f * (p.z - 0.05)) * iPlace.w;
    vPart = vec4(aPart.x, aPart.x < 0.5 ? position : vec3(0.0));
    vOwn = iOwn;
    gl_Position = projectionMatrix * viewMatrix * vec4(vPlace, 1.0);
  }
`;
export const FLOWER_FRAGMENT = /* glsl */ `
  varying vec3 vPlace;
  varying vec3 vNormal2;
  varying vec3 vAt;
  varying vec4 vPart;
  varying vec4 vOwn;
  ${LIGHT}${PETALS}
  void main() {
    vec3 n = normalize(vNormal2), v = normalize(cameraPosition - vPlace);
    float shade = mix(0.45, 1.0, vOwn.w);
    vec3 c;
    if (vPart.x < 0.5) {
      float front = dot(n, v);
      if (front < 0.0) n = -n;
      float ring = vPart.w, along_ = vPart.z, across_ = vPart.y;
      float sun = sunAt(vPlace, n, 0.0014), d = dot(n, uSun);
      vec3 tip = tipOf(vOwn.y), foot = footOf(vOwn.y), skin;
      float through = 0.85;
      if (ring > 2.5) { skin = mix(vec3(0.06, 0.20, 0.07), vec3(0.16, 0.36, 0.09), along_); through = 0.4; }
      else if (ring > 1.5) skin = mix(vOwn.y > 0.5 && vOwn.y < 1.5 ? vec3(0.30, 0.05, 0.34) : vec3(0.70, 0.30, 0.05), vec3(1.0, 0.78, 0.24), smoothstep(0.55, 0.95, along_));
      else {
        float vein = 0.5 + 0.5 * sin(across_ * (17.0 - 6.0 * along_) + 0.6 * sin(along_ * 9.0));
        float fine = noise(vec2(across_ * 14.0, along_ * 2.5) + vOwn.x * 30.0);
        skin = mix(foot, tip, smoothstep(0.05, 0.72, along_ + 0.14 * (fine - 0.5)));
        skin *= 0.84 + 0.20 * vein * (1.0 - 0.5 * along_) + 0.10 * fine;
        skin = mix(skin, mix(tip, vec3(1.0, 0.86, 0.74), 0.55), 0.55 * smoothstep(0.80, 1.0, max(abs(across_), along_)));
        skin *= 0.92 + 0.16 * fract(vOwn.x * 13.0);
      }
      // Shade deep between the petals
      float deep = smoothstep(0.10, 0.60, length(vAt.xy)) * 0.55 + 0.45;
      if (ring > 1.5 && ring < 2.5) deep = 0.9;
      c = skin * (around(n) * shade * deep + SUN * sun * max(0.0, d * 0.86 + 0.14) * (0.45 + 0.55 * deep));
      c += skin * skin * SUN * sun * through * max(0.0, 0.15 - d) * 1.25;       // light from behind shines through, and deepens the colour
      c += skin * 0.16 * shade * (0.4 + along_);
      c += SUN * sun * 0.05 * pow(max(0.0, dot(n, normalize(uSun + v))), 14.0);
    } else {
      float sun = sunAt(vPlace, n, 0.0012), d = dot(n, uSun);
      vec3 hv = normalize(uSun + v);
      bool eye = vPart.x > 1.5;
      vec3 skin = mix(vec3(0.10, 0.32, 0.13), vec3(0.66, 0.66, 0.30), smoothstep(0.12, -0.10, vAt.y + 0.10 * vAt.z));
      // Small round scales
      vec2 q = vec2(atan(vAt.x, vAt.z + 0.25) * 15.0, vAt.y * 34.0);
      q.x += 0.5 * mod(floor(q.y), 2.0);
      vec2 f = fract(q) - 0.5;
      float px = length(fwidth(q));
      float detail = 1.0 - smoothstep(0.3, 1.1, px);
      float bead = length(f);
      skin *= mix(1.0, 1.14 - 0.75 * smoothstep(0.30, 0.55, bead), detail);
      skin *= 0.9 + 0.2 * hash(floor(q)) * detail;
      float gloss = 0.16;
      if (eye) {
        float s = vPart.x < 2.5 ? -1.0 : 1.0;
        vec3 o = vec3((vAt.x - s * 0.172) / 0.116, (vAt.y - 0.112) / 0.124, (vAt.z - 0.235) / 0.116);
        // Eyes look a little outwards, as those of a deer do
        vec3 g = normalize(vec3(s * 0.20, 0.04, 1.0));
        float r = length(o - g * dot(o, g));
        float lid = mix(-0.75, 0.80, vOwn.z) - 0.18 * o.x * s;
        float lash = smoothstep(0.0, 0.10, o.y - lid) + smoothstep(-0.50, -0.62, o.y);
        vec3 iris = mix(vec3(0.98, 0.58, 0.09), vec3(0.42, 0.15, 0.02), smoothstep(0.60, 0.90, r));
        vec3 ball = mix(vec3(0.010, 0.008, 0.012), iris, smoothstep(0.58, 0.66, r));
        ball = mix(ball, vec3(0.02, 0.015, 0.015), smoothstep(0.84, 0.95, r));
        float in_ = 1.0 - clamp(lash, 0.0, 1.0);
        skin = mix(skin * 0.95, ball, in_);
        float line = exp(-pow((o.y - lid) * 9.0, 2.0));
        skin *= 1.0 - 0.75 * line;
        gloss = mix(0.16, 0.0, in_);
        c = skin * (around(n) * shade + SUN * sun * max(0.0, d));
        // The sun and the sky in the wet of the eye
        vec3 w = reflect(-v, n);
        c += in_ * (vec3(2.6, 2.4, 2.0) * smoothstep(0.90, 0.95, dot(w, normalize(vec3(-0.45, 0.62, 0.65)))) + vec3(0.18, 0.26, 0.36) * smoothstep(0.0, 0.9, w.y) * shade);
      } else {
        // A quiet mouth, turned up at its ends, and two nostrils
        float y = vAt.y + 0.122 - 1.15 * vAt.x * vAt.x;
        float mouth = exp(-pow(y * 78.0, 2.0)) * smoothstep(0.235, 0.20, abs(vAt.x)) * smoothstep(0.10, 0.2, vAt.z);
        vec2 nose = vec2(abs(vAt.x) - 0.060, vAt.y - 0.012);
        float hole = exp(-dot(nose * vec2(70.0, 90.0), nose * vec2(70.0, 90.0)));
        skin *= 1.0 - 0.80 * mouth * step(0.0, vAt.z);
        skin = mix(skin, vec3(0.05, 0.05, 0.03), 0.85 * hole * step(0.25, vAt.z));
        // Warm cheeks
        vec2 cheek = vec2(abs(vAt.x) - 0.20, vAt.y + 0.035);
        skin = mix(skin, tipOf(vOwn.y) * vec3(0.95, 0.75, 0.75), 0.40 * exp(-dot(cheek, cheek) * 210.0));
        c = skin * (around(n) * shade + SUN * sun * max(0.0, d * 0.9 + 0.1));
      }
      c += SUN * sun * gloss * pow(max(0.0, dot(n, hv)), 30.0);
      c += vec3(0.30, 0.38, 0.36) * gloss * 2.0 * pow(1.0 - max(0.0, dot(n, v)), 3.0) * shade;
    }
    gl_FragColor = vec4(air(c, vPlace), 1.0);
  }
`;

/** Loose petals. Each knows when it was let go and when it will land, so nothing has to be counted on the way. */
export const LOOSE_VERTEX = /* glsl */ `
  attribute vec4 iFrom;  // and when
  attribute vec4 iWay;   // and how long until it lands
  attribute vec4 iOwn;   // kind, a number of its own, size, turn about the basin
  varying vec3 vPlace;
  varying vec3 vNormal2;
  varying vec3 vOwn;
  uniform float uTime;
  void main() {
    float t = uTime - iFrom.w, T = iWay.w;
    float s = clamp(t, 0.0, T);
    float e = (1.0 - exp(-1.5 * s)) / 1.5;
    vec3 p = iFrom.xyz + iWay.xyz * e + vec3(0.26 * s, -0.95 * (s - e), 0.10 * s);
    float a = iOwn.w * (1.0 - exp(-0.55 * s));
    p.xz = mat2(cos(a), -sin(a), sin(a), cos(a)) * p.xz;
    float fly = 1.0 - smoothstep(T - 0.35, T, t);
    float seed = iOwn.y * 50.0;
    p += fly * vec3(0.16 * sin(s * 2.1 + seed), 0.0, 0.14 * sin(s * 1.7 + seed * 1.3)) * min(1.0, s);
    // Tumbling in the air, and nearly flat on the ground
    float u = position.x, v = position.y - 0.5;
    float wide = 0.36 * pow(max(0.0, sin(3.14159 * (0.10 + 0.84 * position.y))), 0.7);
    vec3 q = vec3(u * wide, 0.0, v);
    q.y = 0.16 * (u * u - 0.3) * wide + 0.35 * (v * v - 0.1);
    vec3 m = normalize(vec3(-0.5 * u, 1.0, -0.9 * v));
    float b = seed + fly * s * (2.0 + 3.0 * iOwn.y), c = (0.25 * sin(seed * 3.0)) + fly * (seed * 2.0 + s * 3.1);
    mat3 R = mat3(cos(b), 0.0, -sin(b), 0.0, 1.0, 0.0, sin(b), 0.0, cos(b)) * mat3(1.0, 0.0, 0.0, 0.0, cos(c), sin(c), 0.0, -sin(c), cos(c));
    float size = iOwn.z * step(0.0, t);
    vPlace = p + R * q * size;
    vNormal2 = R * m;
    vOwn = vec3(iOwn.x, iOwn.y, position.y);
    gl_Position = projectionMatrix * viewMatrix * vec4(vPlace, 1.0);
    if (t < 0.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  }
`;
export const LOOSE_FRAGMENT = /* glsl */ `
  varying vec3 vPlace;
  varying vec3 vNormal2;
  varying vec3 vOwn;
  ${LIGHT}${PETALS}
  void main() {
    vec3 n = normalize(vNormal2), v = normalize(cameraPosition - vPlace);
    if (dot(n, v) < 0.0) n = -n;
    float d = dot(n, uSun), sun = sunAt(vPlace, n, 0.0012);
    vec3 skin = mix(footOf(vOwn.x), tipOf(vOwn.x), smoothstep(-0.1, 0.7, vOwn.z)) * (0.85 + 0.3 * vOwn.y);
    vec3 c = skin * (around(n) + SUN * sun * max(0.0, d * 0.85 + 0.15)) + skin * skin * SUN * sun * max(0.0, 0.1 - d) * 1.3;
    gl_FragColor = vec4(air(c, vPlace), 1.0);
  }
`;

/** The stroke that cuts: a thin silver sickle, there and gone */
export const STROKE_VERTEX = /* glsl */ `
  attribute vec4 iFrom;
  attribute vec2 iTurn; // angle and size
  varying vec2 vAt;
  varying float vAge;
  uniform float uTime;
  void main() {
    vAge = (uTime - iFrom.w) / 0.42;
    vAt = position.xy * 2.0;
    vec2 q = mat2(cos(iTurn.x), sin(iTurn.x), -sin(iTurn.x), cos(iTurn.x)) * position.xy * iTurn.y * 2.0;
    vec4 p = viewMatrix * vec4(iFrom.xyz, 1.0);
    p.xy += q; p.z += 0.5;
    gl_Position = vAge < 0.0 || vAge > 1.0 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * p;
  }
`;
export const STROKE_FRAGMENT = /* glsl */ `
  varying vec2 vAt;
  varying float vAge;
  void main() {
    float a = atan(vAt.y, vAt.x) / 2.6; // −1 to 1 along the sickle
    float head = mix(-1.1, 1.5, smoothstep(0.0, 0.45, vAge));
    float there = smoothstep(head, head - 0.25, a) * smoothstep(head - 1.9, head - 0.5, a) * (1.0 - smoothstep(0.35, 1.0, vAge));
    float wide = 0.085 * sqrt(max(0.0, 1.0 - a * a)) * (1.0 - 0.6 * vAge);
    float r = length(vAt) - 0.72;
    float line = smoothstep(wide, wide * 0.25, abs(r + wide * 0.5)) * step(abs(a), 1.0);
    float glow = exp(-abs(r) * 16.0) * 0.16 * sqrt(max(0.0, 1.0 - a * a));
    gl_FragColor = vec4(vec3(1.5, 1.7, 1.9) * (line + glow) * there, 1.0);
  }
`;

/** All the stone. What it is made of is told by a number: 0 wall, 1 dressed stone, 2 the basin, 3 soil, 4 the ground. */
export const STONE_VERTEX = /* glsl */ `
  attribute float aWhat;
  varying vec3 vPlace;
  varying vec3 vNormal2;
  varying float vWhat;
  void main() {
    vPlace = position; vNormal2 = normal; vWhat = aWhat;
    gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
  }
`;
export const STONE_FRAGMENT = /* glsl */ `
  varying vec3 vPlace;
  varying vec3 vNormal2;
  varying float vWhat;
  uniform vec4 uArch; // from one arch to the next, its radius, where it springs, and where the back wall stands
  uniform vec3 uBeast; // its width, its height, and how much of it there is
  ${LIGHT}
  /** Courses of stone: how far the nearest joint is, and a number for each block */
  vec3 blocks(vec2 p, vec2 size) {
    float row = floor(p.y / size.y);
    float w = size.x * (0.75 + 0.6 * hash(vec2(row, 3.0)));
    float x = p.x / w + hash(vec2(row, 7.0)) * 5.0;
    vec2 f = vec2(fract(x) * w, fract(p.y / size.y) * size.y);
    float joint = min(min(f.x, w - f.x), min(f.y, size.y - f.y));
    return vec3(joint, hash(vec2(floor(x), row)), 0.0);
  }
  void main() {
    vec3 n = normalize(vNormal2), v = normalize(cameraPosition - vPlace);
    vec3 a = abs(n);
    vec2 q = a.y > 0.7 ? vPlace.xz : a.x > a.z ? vPlace.zy : vPlace.xy;
    float grain = fbm(q * 7.0), broad = fbm(q * 0.6 + 3.0), soft = 0.0;
    vec3 c, skin;
    float joint = 1.0, moss = 0.0, gloss = 0.0;
    vec2 tilt = vec2(noise(q * 23.0) - 0.5, noise(q * 23.0 + 40.0) - 0.5);
    if (vWhat < 0.5) {
      vec3 b = blocks(q, vec2(0.95, 0.42));
      bool back = a.z > 0.7 && vPlace.z < uArch.w + 1.0;
      float along_ = mod(back ? vPlace.x : vPlace.z + 0.35, uArch.x); along_ = min(along_, uArch.x - along_) * sign(uArch.x * 0.5 - along_);
      vec2 e = vec2(along_, vPlace.y - uArch.z);
      float r = length(e), ring = 1.0;
      if (a.y < 0.6 && e.y > 0.0 && r < uArch.y + 0.46) {
        // Wedge-shaped stones round each arch
        float k = atan(e.y, e.x) / 3.14159 * 15.0;
        b = vec3(min(min(fract(k), 1.0 - fract(k)) * r * 0.209, uArch.y + 0.46 - r), hash(vec2(floor(k), 9.0)), 0.0);
        ring = 1.12;
      }
      joint = smoothstep(0.0, 0.032, b.x + 0.010 * (grain - 0.5));
      vec3 stone = mix(vec3(0.60, 0.43, 0.235), vec3(0.74, 0.57, 0.35), b.y) * (0.72 + 0.56 * grain) * ring;
      // Old limewash, mostly fallen off
      float wash = ring > 1.0 ? 0.0 : smoothstep(0.50, 0.57, fbm(q * 0.55 + 11.0) + 0.16 * (grain - 0.5));
      vec3 lime = vec3(0.90, 0.78, 0.58) * (0.84 + 0.28 * fbm(q * 2.3)) * (1.0 - 0.10 * smoothstep(0.52, 0.60, noise(q * vec2(5.0, 1.1))));
      skin = mix(stone * mix(0.40, 1.0, joint), lime, wash);
      joint = mix(joint, 1.0, wash);
      tilt += (1.0 - wash) * vec2(b.y - 0.5, fract(b.y * 7.0) - 0.5) * 0.30;
      moss = smoothstep(0.62, 0.95, broad + 0.55 * exp(-vPlace.y * 1.5) + 0.35 * max(0.0, n.y));
      // Rain has left dark streaks
      skin *= 1.0 - 0.34 * smoothstep(0.50, 0.80, noise(vec2(q.x * 3.1, q.y * 0.22))) * smoothstep(1.2, 5.0, vPlace.y);
    } else if (vWhat < 1.5) {
      skin = mix(vec3(0.72, 0.56, 0.36), vec3(0.88, 0.74, 0.53), broad) * (0.74 + 0.5 * grain);
      moss = 0.5 * smoothstep(0.66, 0.92, broad + 0.5 * exp(-vPlace.y * 2.0));
    } else if (vWhat < 2.5) {
      float round_ = atan(vPlace.x, vPlace.z), up = vPlace.y;
      float flute = abs(sin(round_ * 16.0));
      float band = smoothstep(0.17, 0.20, up) * smoothstep(0.52, 0.49, up);
      skin = mix(vec3(0.64, 0.56, 0.43), vec3(0.84, 0.76, 0.61), fbm(vec2(round_ * 6.0, up * 5.0))) * (0.74 + 0.5 * grain);
      skin *= mix(1.0, 0.40 + 0.70 * smoothstep(0.0, 0.5, flute), band);
      vec3 over = normalize(vec3(vPlace.z, 0.0, -vPlace.x));
      n = normalize(n + over * band * 0.75 * cos(round_ * 16.0) * sign(sin(round_ * 16.0)));
      // A crack or two
      float crack = abs(round_ - 0.52 - 0.10 * (noise(vec2(up * 9.0, 2.0)) - 0.5) * 3.0);
      skin *= 1.0 - 0.7 * smoothstep(0.016, 0.004, crack);
      moss = smoothstep(0.58, 0.84, fbm(vec2(round_ * 4.0, up * 2.5) + 5.0) + 0.22 * exp(-up * 5.0) + 0.22 * smoothstep(0.68, 0.80, up));
    } else if (vWhat < 3.5) {
      skin = vec3(0.13, 0.085, 0.045) * (0.5 + grain);
      moss = smoothstep(0.34, 0.60, fbm(q * 2.6));
    } else {
      // Paving, in rings round the basin and in courses beyond
      float r = length(vPlace.xz);
      vec2 w = vPlace.xz + 0.05 * (vec2(noise(vPlace.xz * 1.9), noise(vPlace.xz * 1.9 + 9.0)) - 0.5);
      float rim = 3.35;
      vec3 b;
      if (r < rim) {
        float k = floor((r - 1.75) / 0.53);
        float many = floor(6.2831853 * (2.0 + k * 0.53) / 0.80);
        float t = (atan(w.x, w.y) / 6.2831853 + 0.5 + hash(vec2(k, 2.0))) * many;
        float f = fract((r - 1.75) / 0.53) * 0.53;
        b = vec3(min(min(fract(t), 1.0 - fract(t)) * 6.28 * r / many, min(f, 0.53 - f)), hash(vec2(floor(t), k + 40.0)), 0.0);
      } else { b = blocks(w.yx, vec2(1.15, 0.78)); b.x = min(b.x, r - rim); }
      joint = smoothstep(0.010, 0.042, b.x + 0.030 * (noise(vPlace.xz * 11.0) - 0.5));
      // Some flags are cracked across
      float split = abs(dot(fract(vPlace.xz * 0.9 + b.y * 3.0) - 0.5, vec2(cos(b.y * 50.0), sin(b.y * 50.0))) + 0.10 * (noise(vPlace.xz * 6.0) - 0.5));
      joint *= 1.0 - step(0.70, b.y) * smoothstep(0.016, 0.005, split) * 0.8;
      skin = mix(vec3(0.50, 0.40, 0.27), vec3(0.78, 0.66, 0.48), b.y) * (0.70 + 0.6 * grain);
      tilt += (vec2(b.y, fract(b.y * 9.0)) - 0.5) * 0.09;
      vec3 earth = mix(vec3(0.14, 0.10, 0.055), vec3(0.10, 0.19, 0.035), smoothstep(0.35, 0.60, broad + 0.25 * (grain - 0.5)));
      skin = mix(earth, skin, joint);
      moss = 0.75 * smoothstep(0.60, 0.80, broad + 0.25 * (1.0 - smoothstep(0.0, 0.16, b.x)));
      // Contact shadow round the basin
      soft = 0.55 * exp(-max(0.0, r - 1.75) * 3.4);
    }
    vec3 green = mix(vec3(0.10, 0.17, 0.030), vec3(0.24, 0.30, 0.06), grain);
    skin = mix(skin, green, clamp(moss, 0.0, 1.0) * 0.72);
    vec3 over2 = normalize(cross(n, vec3(0.31, 0.57, 0.76)));
    n = normalize(n + 0.55 * (over2 * tilt.x + cross(n, over2) * tilt.y) * (1.0 - smoothstep(8.0, 30.0, distance(vPlace, cameraPosition))));
    float d = dot(n, uSun);
    float sun = d > 0.0 ? sunAt(vPlace, normalize(vNormal2), 0.0017) : 0.0;
    float low = vWhat > 2.5 ? 1.0 : 0.66 + 0.34 * smoothstep(0.0, 1.6, vPlace.y);
    vec3 sky = around(n) * low * (1.0 - soft);
    if (vWhat > 2.5 && vWhat < 3.5) sky *= 0.5;
    c = skin * (sky + SUN * sun * max(0.0, d));
    gl_FragColor = vec4(air(c, vPlace), 1.0);
  }
`;

/** Leaves of the garden and the ivy, and blades of grass */
export const GREEN_VERTEX = /* glsl */ `
  attribute vec4 iPlace; // and size
  attribute vec4 iWay;   // the way it faces, and a number of its own
  attribute vec3 iOwn;   // how deep in the leaves, how yellow, and 1 for a blade of grass
  varying vec3 vPlace;
  varying vec3 vNormal2;
  varying vec4 vOwn;
  uniform float uTime;
  void main() {
    float u = position.x, v = position.y, own = iWay.w;
    vec3 f = normalize(iWay.xyz);
    float a = own * 6.283;
    vec3 x = normalize(cross(f, vec3(0.02, 1.0, 0.03))), y = cross(x, f);
    vec3 X = x * cos(a) + y * sin(a), Y = y * cos(a) - x * sin(a);
    float breeze = sin(uTime * 1.3 + iPlace.x * 1.1 + iPlace.y * 0.7) + 0.6 * sin(uTime * 2.7 + own * 30.0);
    vec3 p;
    if (iOwn.z > 0.5) {
      p = iPlace.xyz + (vec3(cos(a), 0.0, sin(a)) * u * 0.045 * (1.0 - v) + vec3(0.0, v, 0.0) + vec3(cos(a * 3.0), 0.0, sin(a * 3.0)) * v * v * 0.45 + vec3(0.06 * breeze, 0.0, 0.0) * v * v) * iPlace.w;
      vNormal2 = normalize(vec3(-sin(a) * 0.5, 0.9, cos(a) * 0.5));
    } else {
      float wide = 0.34 * pow(max(0.0, sin(3.14159 * (0.05 + 0.93 * v))), 0.75);
      p = iPlace.xyz + (X * u * wide + Y * v + f * (0.10 * abs(u) - 0.25 * v * v + 0.05 * breeze * v)) * iPlace.w;
      vNormal2 = normalize(f - X * u * 0.35 + Y * v * 0.4);
    }
    vPlace = p; vOwn = vec4(iOwn, v);
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
  }
`;
export const GREEN_FRAGMENT = /* glsl */ `
  varying vec3 vPlace;
  varying vec3 vNormal2;
  varying vec4 vOwn;
  ${LIGHT}
  void main() {
    vec3 n = normalize(vNormal2), v = normalize(cameraPosition - vPlace);
    if (dot(n, v) < 0.0) n = -n;
    float d = dot(n, uSun), sun = sunAt(vPlace, n, 0.0014);
    vec3 skin = mix(vec3(0.050, 0.150, 0.030), vec3(0.235, 0.330, 0.050), vOwn.y) * (0.8 + 0.4 * vOwn.w);
    float deep = vOwn.x;
    vec3 c = skin * (around(n) * deep + SUN * sun * max(0.0, d) * (0.3 + 0.7 * deep));
    c += skin * vec3(1.35, 1.5, 0.4) * SUN * sun * max(0.0, -d) * 0.8 * deep;
    c += SUN * sun * 0.07 * deep * pow(max(0.0, dot(n, normalize(uSun + v))), 18.0);
    gl_FragColor = vec4(air(c, vPlace), 1.0);
  }
`;

/** The sky, and the far side of the garden out of focus */
export const SKY_VERTEX = /* glsl */ `
  varying vec3 vPlace;
  void main() { vPlace = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }
`;
export const SKY_FRAGMENT = /* glsl */ `
  varying vec3 vPlace;
  ${LIGHT}
  void main() {
    vec3 d = normalize(vPlace - cameraPosition);
    float up = max(0.0, d.y);
    vec3 c = mix(vec3(0.66, 0.78, 0.84), vec3(0.060, 0.205, 0.50), smoothstep(0.0, 0.42, up));
    float side = max(0.0, dot(d, normalize(vec3(-0.80, 0.30, -0.55))));
    c += vec3(0.80, 0.52, 0.22) * pow(side, 5.0) * 0.75;
    // Thin morning cloud
    vec2 q = d.xz / (d.y + 0.16) * 1.1;
    float cloud = smoothstep(0.46, 0.80, fbm(q * vec2(0.9, 1.9) + vec2(uTime * 0.006, 0.0)));
    c = mix(c, vec3(1.05, 0.93, 0.82), cloud * 0.50 * smoothstep(0.02, 0.18, up) * (1.0 - smoothstep(0.26, 0.48, up)));
    // Trees a long way behind the wall
    vec2 w = vec2(atan(d.x, -d.z) * 10.0, d.y * 10.0);
    for (int k = 0; k < 3; k++) {
      float f = float(k);
      float top = 1.55 - f * 0.42 + 1.5 * (fbm(vec2(w.x * (0.42 + 0.2 * f) + f * 9.0, f)) - 0.45) + 0.30 * (noise(vec2(w.x * 4.0, f)) - 0.5);
      float in_ = smoothstep(top + 0.05, top - 0.05, w.y);
      float clump = fbm(w * (1.4 + 0.5 * f) + f * 20.0), lit = smoothstep(0.40, 0.72, clump + 0.20 * (w.y - top + 1.0) - 0.04 * w.x / 6.0);
      vec3 tree = mix(vec3(0.045, 0.120, 0.050), vec3(0.34, 0.44, 0.095), lit);
      tree = mix(tree, mix(vec3(0.52, 0.66, 0.60), vec3(0.95, 0.80, 0.46), smoothstep(3.0, -6.0, w.x)), 0.46 - 0.17 * f);
      c = mix(c, tree, in_);
    }
    gl_FragColor = vec4(rich(c), 1.0);
  }
`;

/** Broad beams of light from the left, and pollen in them */
export const BEAM_VERTEX = /* glsl */ `
  varying vec2 vAt;
  varying vec3 vPlace;
  void main() { vAt = uv; vPlace = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }
`;
export const BEAM_FRAGMENT = /* glsl */ `
  varying vec2 vAt;
  varying vec3 vPlace;
  ${LIGHT}
  void main() {
    float s = noise(vec2(vAt.x * 7.0 + uTime * 0.02, vPlace.z * 3.0)) * 0.7 + noise(vec2(vAt.x * 19.0 - uTime * 0.03, vPlace.z)) * 0.3;
    float a = smoothstep(0.42, 0.85, s) * smoothstep(0.0, 0.2, vAt.x) * smoothstep(1.0, 0.8, vAt.x) * smoothstep(0.0, 0.45, vAt.y) * smoothstep(1.0, 0.75, vAt.y);
    gl_FragColor = vec4(vec3(1.0, 0.80, 0.46) * a * 0.055, 1.0);
  }
`;
export const POLLEN_VERTEX = /* glsl */ `
  attribute float aOwn;
  varying float vBright;
  uniform float uTime;
  uniform float uSharp;
  void main() {
    vec3 p = position + vec3(0.5 * sin(uTime * 0.11 + aOwn * 40.0) + 0.2 * sin(uTime * 0.37 + aOwn * 90.0), 0.35 * sin(uTime * 0.17 + aOwn * 70.0), 0.4 * sin(uTime * 0.13 + aOwn * 55.0));
    vec4 q = viewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * q;
    gl_PointSize = uSharp * clamp(26.0 / -q.z, 1.6, 6.0) * (0.6 + 0.8 * fract(aOwn * 7.0));
    vBright = (0.45 + 0.55 * sin(uTime * (0.4 + fract(aOwn * 3.0)) + aOwn * 60.0)) * smoothstep(1.5, 4.0, -q.z);
  }
`;
export const POLLEN_FRAGMENT = /* glsl */ `
  varying float vBright;
  void main() {
    float r = length(gl_PointCoord - 0.5) * 2.0;
    gl_FragColor = vec4(vec3(1.0, 0.84, 0.50) * smoothstep(1.0, 0.1, r) * max(0.0, vBright) * 0.55, 1.0);
  }
`;
