import { ANSWERS } from '@/lib/quantum/register';
import { CABLE, DISCS, PUCK, TOP } from './machine';

/** The crystals stand on a circle this far from the middle, and an amplitude of 1 is this long */
export const RING = 1.78;
export const LENGTH = 2.1;
/** From the middle of a crystal to one of its six edges, at the shoulder where it is widest */
export const THICK = 0.064;
/** The still black water under the machine */
export const WATER = -0.56;

const f = (x: number) => x.toFixed(4);
const ALL = [TOP, ...DISCS, PUCK];

/** A dark studio with a few large lamps. It turns with the camera, as when the machine is turned on its hook. */
const STUDIO = /* glsl */ `
  uniform vec2 uYaw; // cosine and sine of the camera's angle
  uniform float uLamp;
  /** A lamp with soft edges: which way it is, half its size, and how blurred it looks */
  float lamp(vec3 d, vec3 c, vec2 size, float blur) {
    float t = dot(d, c);
    if (t <= 0.02) return 0.0;
    vec3 u = normalize(cross(vec3(0.0, 1.0, 0.0), c));
    vec2 p = abs(vec2(dot(d, u), dot(d, cross(c, u))) / t);
    vec2 e = smoothstep(size + blur, size - blur, p);
    return e.x * e.y * min(1.0, (size.x * size.y * 4.0) / ((size.x + blur * 0.6) * (size.y + blur * 0.6) * 4.0));
  }
  vec3 studio(vec3 w, float blur) {
    vec3 d = vec3(uYaw.x * w.x - uYaw.y * w.z, w.y, uYaw.y * w.x + uYaw.x * w.z);
    float up = d.y;
    vec3 c = vec3(0.011, 0.012, 0.016) * (1.0 + 1.5 * smoothstep(-0.2, 0.9, up));
    // The large warm lamp on the left, brighter at its top
    vec3 key = normalize(vec3(-0.80, 0.30, 0.52));
    c += vec3(1.0, 0.90, 0.76) * 5.2 * lamp(d, key, vec2(0.24, 0.85), blur) * (0.65 + 0.7 * smoothstep(-0.4, 0.8, up));
    // A narrow strip on the right
    c += vec3(1.0, 0.95, 0.88) * 4.2 * lamp(d, normalize(vec3(0.93, 0.12, 0.34)), vec2(0.075, 1.15), blur);
    // One cool lamp behind, for the edges
    c += vec3(0.36, 0.62, 1.0) * 4.0 * lamp(d, normalize(vec3(0.66, 0.10, -0.74)), vec2(0.13, 1.0), blur);
    c += vec3(0.42, 0.66, 1.0) * 1.3 * lamp(d, normalize(vec3(-0.80, 0.0, -0.60)), vec2(0.06, 0.9), blur);
    // A low warm wall of light behind, which the tops of the plates catch, with dark bars across it
    float side = atan(d.x, -d.z);
    float bars = 0.16 + 0.84 * smoothstep(0.62 + blur, 0.10, abs(side + 0.50)) + 0.5 * smoothstep(0.16 + blur, 0.02, abs(side - 0.72));
    c += vec3(1.0, 0.80, 0.55) * 0.95 * smoothstep(0.50 + blur, 0.05, up) * smoothstep(-0.02 - blur, 0.10, up) * smoothstep(0.25, -0.5, d.z) * bars;
    // Overhead, and a little from the floor
    c += vec3(1.0, 0.93, 0.84) * 1.7 * smoothstep(0.80 - blur, 0.93 + blur * 0.3, up);
    c += vec3(1.0, 0.72, 0.45) * 0.24 * smoothstep(0.35, 0.95, -up);
    return c * uLamp;
  }
`;

/** Follows a ray from one gold plate to the next, so that they show in each other, and the glass rods in all of them */
const TRACE = /* glsl */ `
  uniform sampler2D uAmps;
  uniform float uIce;
  const vec3 GOLD = vec3(1.0, 0.745, 0.33);
  vec2 DISC[${ALL.length}];
  void setDiscs() { ${ALL.map((d, i) => `DISC[${i}] = vec2(${f(d.y)}, ${f(d.r)});`).join(' ')} }
  /** The nearest plate: how far, and which way it faces, or no way at all */
  vec2 meet(vec3 p, vec3 r) {
    vec2 best = vec2(1e5, 0.0);
    for (int i = 0; i < ${ALL.length}; i++) {
      float t = (DISC[i].x - sign(r.y) * 0.025 - p.y) / r.y;
      vec2 q = p.xz + r.xz * t;
      if (t > 0.002 && t < best.x && dot(q, q) < DISC[i].y * DISC[i].y) best = vec2(t, -sign(r.y));
    }
    return best;
  }
  /** Light of the glass rods along a ray that leaves the machine */
  vec3 rods(vec3 p, vec3 r, float far, float blur) {
    if (uIce < 0.01) return vec3(0.0);
    float a = dot(r.xz, r.xz), b = dot(p.xz, r.xz), c = dot(p.xz, p.xz) - ${f(RING * RING)};
    float h = b * b - a * c;
    if (h < 0.0 || a < 1e-5) return vec3(0.0);
    float t = (-b + sqrt(h)) / a;
    if (t < 0.0 || t > far) return vec3(0.0);
    vec3 q = p + r * t;
    float k = fract(atan(q.x, q.z) / 6.2831853) * ${ANSWERS}.0;
    vec2 one = texture2D(uAmps, vec2((mod(floor(k + 0.5), ${ANSWERS}.0) + 0.5) / ${ANSWERS}.0, 0.5)).rg;
    float amp = one.r;
    float tall = amp * ${f(LENGTH)};
    float off = abs(k - floor(k + 0.5)) * ${f((2 * Math.PI * RING) / ANSWERS)};
    float w = 0.045 + 0.05 * blur;
    float along = smoothstep(min(0.0, tall) - w, min(0.0, tall) + w, q.y) * smoothstep(max(0.0, tall) + w, max(0.0, tall) - w, q.y);
    return vec3(0.45, 0.74, 1.0) * uIce * along * smoothstep(w, 0.3 * w, off) * (0.35 + 2.4 * one.g);
  }
  #ifdef PLATE
  /** What stands between two plates, seen in the polish of either: the bundles, the rods and the cans, as round walls with gaps */
  vec4 standing(vec3 p, vec3 r, float far, float blur) {
    // Which storey the ray is in: the circle of its cables, how far they lean over, how many in a bundle, and the can in its middle
    float y = p.y + 0.05 * sign(r.y);
    vec4 storey = y > 4.8 ? vec4(1.24, 0.0, 12.0, 0.0) : y > 3.65 ? vec4(1.16, 0.0, 14.0, 0.22) : y > 2.6 ? vec4(1.02, 0.62, 3.0, 0.18) : y > 1.8 ? vec4(0.92, 0.0, 11.0, 0.34) : y > 1.0 ? vec4(0.80, 0.0, 11.0, 0.32) : vec4(0.74, 0.0, 8.0, 0.0);
    float groups = y > 1.0 ? 6.0 : 4.0;
    float apart = y > 3.65 ? 0.036 : y < 1.0 ? 0.055 : 0.043;
    float a = dot(r.xz, r.xz), b = dot(p.xz, r.xz);
    vec4 c = vec4(0.0); // light so far, and how much of the way is blocked
    if (a < 1e-5) return c;
    vec3 walls = storey.xwx;
    for (int k = 0; k < 3; k++) {
      // The near side of the cables, the can, and the far side of the cables
      float h = b * b - a * (dot(p.xz, p.xz) - walls[k] * walls[k]);
      if (h < 0.0) continue;
      float t = (-b + (k == 2 ? 1.0 : -1.0) * sqrt(h)) / a;
      if (t < 0.001 || t > far) continue;
      vec3 q = p + r * t;
      vec3 outward = vec3(q.x, 0.0, q.z) / walls[k];
      vec3 back = reflect(r, k == 2 ? -outward : outward);
      if (k == 1) { c.rgb += (1.0 - c.a) * vec3(0.9, 0.62, 0.33) * studio(back, 0.12 + blur); c.a = 1.0; break; }
      float turn = atan(q.x, q.z);
      if (groups < 5.0) turn -= 0.785398;
      if (storey.y > 0.0) { float s = clamp((3.6 - q.y) / 0.95, 0.0, 1.0); turn += 0.31 - storey.y * smoothstep(0.1, 0.85, s); }
      float wide = 6.2831853 / groups;
      float at = (fract(turn / wide + 0.5) - 0.5) * wide;
      float w = 0.02 + 0.5 * blur * apart;
      float inside = smoothstep(storey.z * apart * 0.5 + w, storey.z * apart * 0.5 - w, abs(at));
      float one = abs(fract(at / apart + 0.5 * mod(storey.z + 1.0, 2.0)) - 0.5) * 2.0;
      float soft = 0.12 + blur + fwidth(at) / apart;
      float solid = inside * mix(0.5, smoothstep(0.5 - soft, 0.5 + soft, one), smoothstep(1.4, 0.5, soft));
      vec3 light = (studio(back, 0.35) * 0.9 + vec3(0.05, 0.045, 0.04)) * (k == 2 ? 0.45 : 1.0);
      c += (1.0 - c.a) * solid * vec4(light, 1.0);
    }
    return c;
  }
  #endif
  vec3 seen(vec3 p, vec3 r, float blur) {
    vec3 tint = vec3(1.0);
    vec3 c = vec3(0.0);
    for (int k = 0; k < BOUNCES; k++) {
      if (abs(r.y) < 1e-4) r.y = 1e-4;
      vec2 hit = meet(p, r);
      c += tint * rods(p, r, hit.x, blur);
      #ifdef PLATE
        if (k == 0) {
          vec4 things = standing(p, r, hit.x, blur);
          c += tint * things.rgb;
          tint *= 1.0 - things.a;
        }
      #endif
      if (hit.x > 1e4) return c + tint * studio(r, blur);
      p += r * hit.x;
      r.y = -r.y;
      // Cables and cans in the middle of the machine keep some of the light out
      float d = length(p.xz);
      tint *= GOLD * mix(0.42, 0.9, smoothstep(0.2, 1.3, d));
      blur += 0.05;
    }
    return c + tint * 0.05;
  }
`;

export const METAL_VERTEX = /* glsl */ `
  uniform float uCome; // how much of the ring of crystals there is
  varying vec3 vPlace;
  varying vec3 vNormal;
  varying float vOne; // tells one copy from the next
  #ifdef CABLE
    attribute vec3 aAlong;
    varying vec3 vAlong;
  #endif
  void main() {
    mat4 m = modelMatrix;
    #ifdef USE_INSTANCING
      m = m * instanceMatrix;
    #endif
    vOne = fract(sin(m[0][0] * 91.7 + m[0][2] * 47.3 + m[3].y * 13.1) * 4375.85);
    vec3 p = position;
    #ifdef CAP
      p *= smoothstep(0.0, 1.0, uCome * 2.16 - fract(atan(m[3].x, m[3].z) / 6.2831853) * 1.15);
    #endif
    vec4 w = m * vec4(p, 1.0);
    vPlace = w.xyz;
    vNormal = mat3(m) * normal;
    #ifdef CABLE
      vAlong = mat3(m) * aAlong;
    #endif
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;

/** Set by the metal: BOUNCES, and PLATE for the plates, CABLE for the cables */
export const METAL_FRAGMENT = /* glsl */ `
  varying vec3 vPlace;
  varying vec3 vNormal;
  varying float vOne;
  #ifdef CABLE
    varying vec3 vAlong;
  #endif
  uniform vec3 uColour;
  uniform float uBlur;
  uniform float uPick;     // the height of the plate that was tapped
  uniform float uPicked;
  uniform float uPixel;    // the width of a pixel at a distance of 1
  uniform vec4 uLights[3]; // the marked crystal and the two fronts of the swing: where, and how bright
  uniform float uTall;     // how long the marked one is
  uniform float uCome;
  uniform vec3 uPulse;     // where the signal is on its way down, how bright, and how long its tail is
  ${STUDIO}
  ${TRACE}
  float grain(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  float cloud(vec2 p) {
    vec2 i = floor(p), u = fract(p);
    u = u * u * (3.0 - 2.0 * u);
    return mix(mix(grain(i), grain(i + vec2(1, 0)), u.x), mix(grain(i + vec2(0, 1)), grain(i + vec2(1, 1)), u.x), u.y);
  }
  void main() {
    setDiscs();
    vec3 n = normalize(vNormal);
    vec3 v = normalize(cameraPosition - vPlace);
    if (dot(n, v) < 0.0) n = -n;
    float blur = uBlur;
    float r = length(vPlace.xz);
    float hole = 0.0;
    #ifdef RAIL
      if (fract(atan(vPlace.x, vPlace.z) / 6.2831853) > uCome) discard;
    #endif
    #ifdef PLATE
      if (abs(n.y) > 0.9) {
        // Polished by hand: never quite flat, with the finest rings from the lathe
        vec2 q = vPlace.xz * 2.6 + vPlace.y * 7.0;
        n.xz += 0.016 * (vec2(cloud(q), cloud(q + 31.7)) - 0.5) + 0.006 * (vPlace.xz / max(r, 0.01)) * (cloud(vec2(r * 150.0, vPlace.y)) - 0.5);
        n = normalize(n);
        // Rows of small threaded holes, as on an optical bench
        vec2 cell = vPlace.xz * 11.0;
        vec2 c = (fract(cell) - 0.5) / 11.0;
        float edge = fwidth(length(vPlace.xz)) + 0.0015;
        vec2 middle = (floor(cell) + 0.5) / 11.0;
        float R = 9.0;
        for (int i = 0; i < ${ALL.length}; i++) if (abs(DISC[i].x - vPlace.y) < 0.06) R = DISC[i].y;
        float open = step(length(middle), R - 0.11) * step(0.45, length(middle));
        float d = length(c);
        hole = open * smoothstep(0.0095 + edge, 0.0095 - edge, d);
        float lip = open * smoothstep(0.0135 + edge, 0.0125, d) * (1.0 - hole);
        n = normalize(n + vec3(c.x, 0.0, c.y) * 60.0 * lip);
      }
    #endif
    #ifdef CABLE
      // From afar a cable is one or two pixels wide, and each pixel sees all of its width
      float pixels = ${f(2 * CABLE)} / (length(cameraPosition - vPlace) * uPixel);
      float thin = smoothstep(7.0, 3.0, pixels);
      vec3 way = normalize(vAlong);
      vec3 front = normalize(v - way * dot(v, way));
      vec3 side = cross(way, front);
    #endif
    vec3 mirror = reflect(-v, n);
    // Where the metal curves away within a pixel, that pixel sees a wide stretch of the studio
    blur = min(0.75, blur + 0.42 * length(fwidth(mirror)));
    vec3 F = uColour + (1.0 - uColour) * pow(clamp(1.0 - dot(n, v), 0.0, 1.0), 5.0);
    vec3 c = F * seen(vPlace + n * 0.003, mirror, blur);
    #ifdef CABLE
      if (thin > 0.0) {
        vec3 all = vec3(0.0);
        for (int k = -2; k <= 2; k++) {
          vec3 m = normalize(front + side * 0.62 * float(k));
          all += seen(vPlace + m * 0.003, reflect(-v, m), 0.12) * (1.0 - 0.18 * float(k * k));
        }
        // Its edges stay darker, so that neighbours are told apart, until it is too thin for that to show
        float across = clamp(dot(n, front), 0.0, 1.0);
        float shape = mix(0.05 + 1.15 * across * across * across, 0.55, smoothstep(2.4, 1.2, pixels));
        c = mix(c, uColour * (all * 0.25 + 0.015) * (0.65 + 0.7 * vOne) * shape, thin);
      }
    #endif
    // A little of the warm light inside the machine reaches every side
    c += uColour * vec3(0.020, 0.015, 0.009) * uLamp * (0.5 + 0.5 * n.y);
    #ifdef CABLE
      // Deep inside a bundle there is less light
      c *= 0.55 + 0.45 * smoothstep(0.5, 1.15, r) + 0.12 * (vOne - 0.5);
      float behind = vPlace.y - (uPulse.x + 0.35 * vOne);
      c += vec3(0.35, 0.68, 1.0) * uPulse.y * smoothstep(-0.02, 0.0, behind) * exp(-max(behind, 0.0) / uPulse.z) * step(0.45, fract(vOne * 7.3));
    #endif
    // Light of the crystals, from the side
    for (int k = 0; k < 3; k++) {
      if (uLights[k].w < 0.004) continue;
      vec3 l = uLights[k].xyz;
      if (k == 0) l.y = clamp(vPlace.y, min(0.0, uTall), max(0.0, uTall));
      l -= vPlace;
      float d2 = dot(l, l);
      l /= sqrt(d2);
      #ifdef CABLE
        float gleam = pow(max(0.0, 1.0 - pow(dot(way, normalize(l + v)), 2.0)), 24.0) * (0.25 + 0.75 * max(0.0, dot(n, l)));
      #else
        float gleam = 1.3 * pow(max(0.0, dot(mirror, l)), 14.0) + 0.13 * max(0.0, dot(n, l));
      #endif
      c += (0.35 + 0.65 * F) * vec3(0.42, 0.72, 1.0) * uLights[k].w * gleam / (0.35 + d2) * smoothstep(0.15, 0.9, r);
    }
    c *= 1.0 - 0.93 * hole;
    c += F * uPicked * smoothstep(0.05, 0.03, abs(vPlace.y - uPick)) * (0.05 + 0.25 * pow(1.0 - abs(dot(n, v)), 2.0));
    // The far side falls back into the dark
    float depth = dot(vPlace.xz, vec2(uYaw.y, uYaw.x));
    c *= mix(0.34, 1.0, smoothstep(-1.3, 0.35, depth));
    gl_FragColor = vec4(c, 1.0);
  }
`;

export const CHIP_VERTEX = /* glsl */ `
  varying vec3 vPlace;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec4 w = modelMatrix * vec4(position, 1.0);
    vPlace = w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;
export const CHIP_FRAGMENT = /* glsl */ `
  varying vec3 vPlace;
  varying vec2 vUv;
  uniform sampler2D uPlan;
  uniform float uQubits[6]; // how brightly each is lit
  ${STUDIO}
  ${TRACE}
  void main() {
    setDiscs();
    vec3 v = normalize(cameraPosition - vPlace);
    vec3 plan = texture2D(uPlan, vUv).rgb;
    // The metal stands a little above the silicon, and its edges catch the light
    vec2 px = vec2(1.6 / 1024.0, 0.0);
    vec2 slope = vec2(texture2D(uPlan, vUv + px.xy).r - texture2D(uPlan, vUv - px.xy).r, texture2D(uPlan, vUv + px.yx).r - texture2D(uPlan, vUv - px.yx).r);
    float edge = min(1.0, length(slope));
    vec3 n = normalize(vec3(-slope.x * 0.55, 1.0, slope.y * 0.55));
    vec3 r = reflect(-v, n);
    vec3 light = seen(vPlace + vec3(0.0, 0.002, 0.0), r, 0.05);
    vec3 niobium = vec3(0.62, 0.74, 0.88) * (0.55 * light + vec3(0.055, 0.075, 0.105) * (0.35 + 2.6 * pow(0.5 + 0.5 * sin(3.2 * (vUv.x * 0.8 + vUv.y) - 0.9 + 1.5 * uYaw.y), 3.0)));
    vec3 silicon = vec3(0.05, 0.12, 0.30) * (0.25 * light + 0.035);
    vec3 c = mix(silicon, niobium, plan.r);
    vec3 key = normalize(vec3(-0.80 * uYaw.x + 0.45 * uYaw.y, 0.42, 0.80 * uYaw.y + 0.45 * uYaw.x));
    c += vec3(1.0, 0.92, 0.80) * edge * (0.28 + 2.6 * pow(max(0.0, dot(normalize(key + v), n)), 18.0));
    vec2 p = vUv * 1024.0;
    vec3 cool = vec3(0.32, 0.68, 1.0);
    for (int k = 0; k < 6; k++) {
      int column = k - (k / 3) * 3;
      vec2 q = p - vec2(212.0 + 300.0 * float(column), k < 3 ? 644.0 : 380.0);
      float lit = uQubits[k];
      c += cool * lit * (plan.g * (0.55 + 1.3 * exp(-dot(q, q) / 700.0)) * step(max(abs(q.x), abs(q.y)), 75.0) + 0.16 * exp(-dot(q, q) / 7000.0));
    }
    vec2 e = min(vUv, 1.0 - vUv);
    c += vec3(0.3, 0.45, 0.7) * 0.5 * smoothstep(0.008, 0.002, min(e.x, e.y)) * light;
    gl_FragColor = vec4(c, 1.0);
  }
`;

const SIDE = THICK * Math.cos(Math.PI / 6);
/** Like the prisms of a chandelier it is narrower at the foot, by this much */
const FOOT = 0.5;
/** How long the pointed end is, on a crystal this long */
const POINT = /* glsl */ `float pointOf(float tall) { return min(0.21, 0.52 * tall); }`;

/** A crystal: six sides and a long point, unit shape from 0 at the foot, by 1 where the point begins, to 2 at its tip */
export const GLASS_VERTEX = /* glsl */ `
  attribute vec4 aOne;  // which it is, its amplitude, how far it is turned over, and its light
  attribute vec3 aEdge;
  varying vec3 vPlace;
  varying vec3 vLocal;
  varying vec3 vNormal;
  varying vec3 vEdge;
  varying vec4 vOne;
  ${POINT}
  void main() {
    float a = aOne.x * ${f((2 * Math.PI) / ANSWERS)};
    float tall = abs(aOne.y) * ${f(LENGTH)};
    float tip = pointOf(tall);
    float thin = smoothstep(0.0, 0.05, tall);
    thin *= mix(${f(FOOT)}, 1.0, min(1.0, position.y)) * (tall > 1e-4 ? 1.0 : 0.0);
    vec3 p = vec3(position.x * thin, position.y <= 1.0 ? position.y * (tall - tip) : tall - tip + (position.y - 1.0) * tip, position.z * thin);
    vec3 away = vec3(sin(a), 0.0, cos(a));
    vec3 side = vec3(cos(a), 0.0, -sin(a));
    // A negative amplitude hangs down: it is turned right over, outwards
    float turn = aOne.z + (aOne.y < 0.0 ? 3.14159265 : 0.0);
    vec3 up = vec3(0.0, cos(turn), 0.0) + away * sin(turn);
    vec3 outward = away * cos(turn) - vec3(0.0, sin(turn), 0.0);
    vPlace = away * ${f(RING)} + side * p.x + up * p.y + outward * p.z;
    vLocal = p;
    // The slope of the point depends on how long it is
    vNormal = normal.y > 0.01 ? normalize(vec3(normalize(normal.xz) * tip, ${f(SIDE)}).xzy) : normalize(vec3(normal.x * (tall - tip), ${f(-SIDE * (1 - FOOT))}, normal.z * (tall - tip)));
    vEdge = aEdge;
    vOne = vec4(a, tall, turn, aOne.w);
    gl_Position = projectionMatrix * viewMatrix * vec4(vPlace, 1.0);
  }
`;
export const GLASS_FRAGMENT = /* glsl */ `
  varying vec3 vPlace;
  varying vec3 vLocal;
  varying vec3 vNormal;
  varying vec3 vEdge;
  varying vec4 vOne;
  uniform float uClip;
  uniform float uFlash;
  ${STUDIO}
  ${TRACE}
  ${POINT}
  /** Where a ray inside the crystal meets its skin: how far, and the face */
  vec4 skin(vec3 p, vec3 d, float tall, float tip) {
    vec4 best = vec4(0.0, -1.0, 0.0, 1e3);
    if (d.y < -1e-4) best = vec4(0.0, -1.0, 0.0, max(0.0, p.y / -d.y));
    float reach = length(vec2(tip, ${f(SIDE)}));
    vec2 slope = vec2(tip, ${f(SIDE)}) / reach;
    vec2 lean = normalize(vec2(tall - tip, ${f(-SIDE * (1 - FOOT))}));
    for (int k = 0; k < 6; k++) {
      float a = (float(k) + 0.5) * 1.04719755;
      vec3 way = vec3(sin(a), 0.0, cos(a));
      vec3 n = vec3(way.x * lean.x, lean.y, way.z * lean.x);
      float g = dot(d, n);
      if (g > 1e-4) { float t = (${f(SIDE)} * lean.x + (tall - tip) * lean.y - dot(p, n)) / g; if (t < best.w) best = vec4(n, max(0.0, t)); }
      n = vec3(way.x * slope.x, slope.y, way.z * slope.x);
      g = dot(d, n);
      if (g > 1e-4) { float t = (${f(SIDE)} * slope.x + (tall - tip) * slope.y - dot(p, n)) / g; if (t < best.w) best = vec4(n, max(0.0, t)); }
    }
    return best;
  }
  void main() {
    if (vPlace.y < uClip) discard;
    setDiscs();
    float a = vOne.x, tall = vOne.y, turn = vOne.z, light = vOne.w;
    float tip = pointOf(tall);
    vec3 away = vec3(sin(a), 0.0, cos(a));
    vec3 up = vec3(0.0, cos(turn), 0.0) + away * sin(turn);
    mat3 world = mat3(vec3(cos(a), 0.0, -sin(a)), up, away * cos(turn) - vec3(0.0, sin(turn), 0.0));
    vec3 v = normalize(cameraPosition - vPlace);
    vec3 d = -v * world; // into the crystal's own space
    vec3 n = normalize(vNormal);
    if (dot(n, d) > 0.0) n = -n;
    vec3 ice = vec3(0.26, 0.60, 1.0);
    float skinny = 0.04 + 0.96 * pow(clamp(1.0 + dot(n, d), 0.0, 1.0), 5.0);
    vec3 c = seen(vPlace, world * reflect(d, n), 0.03) * skinny * 1.4;
    // Follow the ray inside, bent and turned back by the far faces, until it finds its way out
    vec3 p = vLocal;
    float left = 1.0 - skinny;
    vec3 inner = vec3(0.0);
    d = refract(d, n, 1.0 / 1.54);
    for (int k = 0; k < 5; k++) {
      vec4 face = skin(p, d, tall, tip);
      // A thread of light runs up the middle. Its images show in the facets.
      float crosswise = d.x * d.x + d.z * d.z;
      float t = clamp(-(p.x * d.x + p.z * d.z) / max(crosswise, 1e-4), 0.0, face.w);
      vec3 near = p + d * t;
      float off = length(near.xz) / ${f(THICK)};
      float high = near.y / max(tall, 1e-3);
      inner += left * ice * (exp(-off * off * 60.0) * (0.35 + 0.75 * high) + 0.035 * min(3.0, face.w / ${f(THICK)}));
      p += d * face.w;
      if (face.y < -0.999) {
        // At the foot it stands in gold
        c += left * GOLD * 0.12 * studio(world * reflect(d, face.xyz), 0.2);
        inner += left * ice * 0.35;
        break;
      }
      vec3 outward = refract(d, -face.xyz, 1.54);
      if (dot(outward, outward) > 0.01) {
        vec3 w = world * outward;
        vec3 at = seen(vPlace + world * (p - vLocal), w, 0.05);
        // Red bends a little less than blue
        vec3 red = refract(d, -face.xyz, 1.51), blue = refract(d, -face.xyz, 1.57);
        if (dot(red, red) > 0.01 && dot(blue, blue) > 0.01) {
          vec3 here = studio(w, 0.05);
          at += 0.8 * vec3(studio(world * red, 0.05).r - here.r, 0.0, studio(world * blue, 0.05).b - here.b);
        }
        c += left * 0.92 * max(at, 0.0) * vec3(0.80, 0.92, 1.0);
        left *= 0.10;
        if (left < 0.03) break;
      }
      d = reflect(d, face.xyz);
      left *= 0.94;
    }
    c += inner * (0.20 + 1.5 * light) * (1.0 + 2.2 * uFlash);
    // The cut edges
    vec3 w = fwidth(vEdge);
    vec3 line = smoothstep(w * 1.3, w * 0.3, vEdge);
    c += mix(ice, vec3(0.9, 0.97, 1.0), 0.5) * max(line.x, max(line.y, line.z)) * (0.20 + 0.45 * light);
    // Under water it is dimmer the deeper it goes
    c *= exp(min(0.0, vPlace.y - (${f(WATER)})) * 0.55);
    float depth = dot(vPlace.xz, vec2(uYaw.y, uYaw.x)) / ${f(RING)};
    gl_FragColor = vec4(c * mix(0.62, 1.0, 0.5 + 0.5 * depth), 1.0);
  }
`;

/** A small cut stone in each gold setting, which stays when its crystal has shrunk away */
export const GEM_FRAGMENT = /* glsl */ `
  varying vec3 vPlace;
  varying vec3 vNormal;
  varying float vOne;
  uniform float uFlash;
  ${STUDIO}
  ${TRACE}
  void main() {
    setDiscs();
    vec3 n = normalize(vNormal);
    vec3 v = normalize(cameraPosition - vPlace);
    float k = fract(atan(vPlace.x, vPlace.z) / 6.2831853) * ${ANSWERS}.0;
    float light = texture2D(uAmps, vec2((mod(floor(k + 0.5), ${ANSWERS}.0) + 0.5) / ${ANSWERS}.0, 0.5)).g;
    float rim = pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 3.0);
    vec3 c = seen(vPlace + n * 0.004, reflect(-v, n), 0.08) * (0.25 + 0.75 * rim);
    vec3 through = refract(-v, n, 0.62);
    c += vec3(0.75, 0.90, 1.0) * studio(reflect(through, vec3(n.z, n.y, -n.x)), 0.1) * 0.5;
    c += vec3(0.40, 0.72, 1.0) * (0.16 + 0.35 * rim + 0.9 * light + 0.6 * uFlash);
    gl_FragColor = vec4(c, 1.0);
  }
`;

export const RING_VERTEX = /* glsl */ `
  varying vec3 vPlace;
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.0);
    vPlace = w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;
export const RING_FRAGMENT = /* glsl */ `
  varying vec3 vPlace;
  uniform float uShow;
  uniform vec2 uYaw;
  void main() {
    float depth = dot(vPlace.xz, vec2(uYaw.y, uYaw.x)) / ${f(RING)};
    gl_FragColor = vec4(vec3(2.0, 1.32, 0.52) * uShow * mix(0.55, 1.0, 0.5 + 0.5 * depth), 1.0);
  }
`;

/** Darkness, and one soft light far behind the machine */
const BACKDROP = /* glsl */ `
  uniform vec2 uYaw;
  uniform float uLamp;
  vec3 backdrop(vec3 w) {
    vec3 d = vec3(uYaw.x * w.x - uYaw.y * w.z, w.y, uYaw.y * w.x + uYaw.x * w.z);
    float g = exp(-(d.x * d.x * 16.0 + d.y * d.y * 30.0)) * step(d.z, 0.0);
    return uLamp * (vec3(0.0058, 0.0080, 0.0130) * g + vec3(0.0004, 0.0005, 0.0009));
  }
`;
export const DARK_VERTEX = /* glsl */ `
  varying vec3 vFar;
  uniform mat4 uUnproject;
  void main() {
    vec4 far = uUnproject * vec4(position.xy, 1.0, 1.0);
    vFar = far.xyz / far.w;
    gl_Position = vec4(position.xy, 1.0, 1.0);
  }
`;
export const DARK_FRAGMENT = /* glsl */ `
  varying vec3 vFar;
  ${BACKDROP}
  void main() { gl_FragColor = vec4(backdrop(normalize(vFar - cameraPosition)), 1.0); }
`;

/** The water gives back what a second camera sees from below it, moved a little by the ripples */
export const WATER_FRAGMENT = /* glsl */ `
  varying vec3 vPlace;
  uniform sampler2D uMirror;
  uniform mat4 uMirrored; // from the world to that camera's picture
  uniform vec4 uDrops[3]; // where something went in or came out, how long ago, and how hard
  uniform float uTime;
  ${BACKDROP}
  void main() {
    vec3 v = normalize(cameraPosition - vPlace);
    vec2 p = vPlace.xz;
    float far = length(cameraPosition - vPlace);
    float calm = 1.0 / (1.0 + 0.02 * far * far);
    vec2 slope = 0.0035 * vec2(sin(p.x * 3.1 + p.y * 1.7 + uTime * 0.50) + 0.6 * sin(p.x * 7.3 - p.y * 4.1 - uTime * 0.83), sin(p.y * 3.7 - p.x * 1.3 + uTime * 0.44) + 0.6 * sin(p.y * 6.1 + p.x * 5.2 + uTime * 0.71));
    float crest = 0.0;
    for (int k = 0; k < 3; k++) {
      vec2 q = p - uDrops[k].xy;
      float r = max(length(q), 0.02), t = uDrops[k].z;
      // A train of rings that spreads and dies away
      float s = r - 0.62 * t;
      float wave = uDrops[k].w * exp(-s * s * 9.0 / (0.25 + 0.3 * t)) * exp(-t * 0.85) * smoothstep(0.0, 0.15, t) / (0.5 + r);
      slope += q / r * wave * 0.05 * cos(s * 30.0);
      crest += wave * max(0.0, cos(s * 30.0 + 0.8));
    }
    vec4 at = uMirrored * vec4(vPlace, 1.0);
    vec2 uv = at.xy / at.w;
    vec2 across = vec2(uYaw.x * slope.x - uYaw.y * slope.y, uYaw.y * slope.x + uYaw.x * slope.y);
    uv += across * vec2(1.0, 2.6) * (2.2 * calm + 0.2);
    vec4 mirrored = texture2D(uMirror, uv);
    vec3 r = reflect(-v, normalize(vec3(-slope.x * calm, 1.0, -slope.y * calm)));
    vec3 c = mirrored.rgb + backdrop(r) * (1.0 - mirrored.a);
    float shine = 0.24 + 0.76 * pow(1.0 - clamp(v.y, 0.0, 1.0), 3.5);
    c = c * shine + vec3(0.30, 0.55, 0.85) * crest * 0.10;
    gl_FragColor = vec4(c, mix(0.25, 1.0, shine));
  }
`;
