import { LIGHT_MAX_T, LIGHT_MIN_T, LIGHT_SIZE } from '@/lib/relativity/room';

const num = (v: number) => (Number.isInteger(v) ? `${v}.0` : String(v));

/** Half the width of an aisle, and half the length of a bay */
const HALF_X = 3.5;
export const BAY = 5.6;
/** The hall repeats after this many bays */
export const BAYS = 64;
/** Where the arches spring from the pillars, how high they rise above that, and where the lamps hang */
const SPRING = 4.3;
const RISE = 3.7;
const LAMP = 4.7;

/** Black-body light seen with its frequencies raised by D, which is black-body light at D times the temperature */
const LIGHT = /* glsl */ `
  uniform sampler2D uLight;
  uniform float uDark; // 0 to 1: how far the eye has got used to the dark behind you
  vec4 body(float T) {
    float x = log(clamp(T, ${num(LIGHT_MIN_T)}, ${num(LIGHT_MAX_T)}) / ${num(LIGHT_MIN_T)}) / ${num(Math.log(LIGHT_MAX_T / LIGHT_MIN_T))};
    return texture2D(uLight, vec2((x * ${num(LIGHT_SIZE - 1)} + 0.5) / ${num(LIGHT_SIZE)}, 0.5));
  }
  vec3 seen(float T, float D) {
    vec4 b = body(T * D);
    // The true change in brightness is far more than a screen can show, so its logarithm is squeezed
    float gain = b.a - body(T).a;
    return b.rgb * exp(gain * (gain > 0.0 ? 0.2 : mix(0.28, 0.15, uDark)) + 2.1 * uDark);
  }
`;

export const HALL_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec2 vScreen;
  uniform mat3 uLook;        // right, up and ahead of the camera; you fly along +z
  uniform float uTan, uShift, uBeta, uGamma, uPixel, uClock, uShow;
  uniform vec3 uEye;
  ${LIGHT}
  const float HX = ${num(HALF_X)}, HZ = ${num(BAY / 2)}, SPRING = ${num(SPRING)}, RISE = ${num(RISE)}, LAMP = ${num(LAMP)};
  const float DIAGONAL = ${num(Math.hypot(HALF_X, BAY / 2))};
  const float WARM = 2500.0, COOL = 9000.0, BAYS = ${num(BAYS)};

  // ---- the hall: one bay, folded over and over
  // Distance to a round arch in its own plane, half of an ellipse that stands a apart from the middle
  float arch(vec2 q, float a) {
    if (q.y < 0.0) return length(vec2(q.x - a, q.y));
    vec2 k = q / vec2(a, RISE);
    float f = length(k);
    return abs(f * (f - 1.0) / max(length(k / vec2(a, RISE)), 1e-4)) * 0.95;
  }
  float aisle(float x) { return clamp(floor(x / (2.0 * HX) + 0.5), -1.0, 1.0) * 2.0 * HX; }
  vec3 fold(vec3 p) { return vec3(abs(p.x - aisle(p.x)), p.y, abs(mod(p.z + HZ, 2.0 * HZ) - HZ)); }
  // The hall changes as you go. Rows of pillars are numbered, and row k stands at the far end of bay k.
  float between(float k, float a, float b) { return step(a, k) * step(k, b); }
  bool hoops(float row) { return between(mod(row, BAYS), 44.0, 55.0) > 0.5; }
  bool vaulted(float bay) { float k = mod(bay, BAYS); return between(k, 1.0, 21.0) + between(k, 32.0, 43.0) > 0.5; }
  // Lamps hang from the vaults. Where there are none, they float on the water, clear of your way.
  float lampHeight(float bay) { return vaulted(bay) ? LAMP : 0.16; }
  float shaft(float y) {
    float r = 0.036 + 0.012 * smoothstep(SPRING - 0.7, SPRING, y);
    r += 0.014 * smoothstep(0.03, 0.0, abs(y - SPRING + 0.95) - 0.025);  // a ring below them
    return r + 0.018 * smoothstep(0.22, 0.19, y);
  }
  // Distance to the nearest thing, how thick it is, and what it is: 0 stone, 1 lamp, 2 cord
  vec3 hall(vec3 p) {
    vec3 q = fold(p);
    vec2 c = abs(vec2(HX - q.x, HZ - q.z));
    float y = q.y - SPRING;
    float bay = floor(p.z / (2.0 * HZ) + 0.5), row = floor(p.z / (2.0 * HZ));
    vec3 best;
    if (hoops(row)) {
      // Half a circle, which its reflection completes. However fast you go, a circle is still seen as a circle.
      float r = abs(length(vec2(q.x, q.y)) - HX + 0.08);
      best = vec3(length(vec2(r, c.y)) - 0.075, 0.075, 0.0);
    } else {
      // Four thin shafts and a core make a pillar. They draw together where the arches begin.
      float apart = 0.088 * (1.0 - smoothstep(SPRING - 0.8, SPRING + 0.05, q.y));
      float r = shaft(q.y);
      best = vec3(max(min(length(c - apart) - r, length(c) - r - 0.012), y) * 0.92, 0.1, 0.0);
      float rib = length(vec2(arch(vec2(q.x, y), HX), c.y)) - 0.06;
      if (rib < best.x) best = vec3(rib, 0.06, 0.0);
    }
    bool vault = vaulted(bay);
    if (vault) {
      float rib = length(vec2(arch(vec2(q.z, y), HZ), c.x)) - 0.05;
      vec2 along = vec2(HX, HZ) / DIAGONAL;
      float u = dot(q.xz, along), v = abs(q.x * along.y - q.z * along.x);
      rib = min(rib, length(vec2(arch(vec2(u, y), DIAGONAL), v)) - 0.036);
      if (rib < best.x) best = vec3(rib, 0.042, 0.0);
      float cord = max(length(q.xz) - 0.01, max(LAMP - q.y, q.y - SPRING - RISE));
      if (cord < best.x) best = vec3(cord, 0.01, 2.0);
    }
    float lamp = length(vec3(q.x, q.y - (vault ? LAMP : 0.16), q.z)) - 0.12;
    if (lamp < best.x && (vault || abs(p.x) > HX)) best = vec3(lamp, 0.12, 1.0);
    // Do not step past the edge of the middle aisle without seeing the lamps beyond
    if (!vault && abs(p.x) <= HX) best.x = min(best.x, HX - q.x + 0.35);
    // What stands in the next bay, or half a bay on, may be of another kind: do not step past the line between
    float line = 1e3;
    if (vault != vaulted(bay + 1.0) || vault != vaulted(bay - 1.0)) line = HZ - q.z + 0.35;
    if (hoops(row) != hoops(row + 1.0) || hoops(row) != hoops(row - 1.0)) line = min(line, q.z + 0.35);
    if (line < best.x) best = vec3(line, 0.0, 2.0);
    return best;
  }
  vec3 normalAt(vec3 p, float e) {
    vec2 k = vec2(1.0, -1.0);
    return normalize(k.xyy * hall(p + k.xyy * e).x + k.yyx * hall(p + k.yyx * e).x + k.yxy * hall(p + k.yxy * e).x + k.xxx * hall(p + k.xxx * e).x);
  }

  // Light from a piece of the hall towards -d, in the two parts that come from the lamps and the sky
  vec2 lit(vec3 p, vec3 d, float wide, float thick) {
    vec3 n = normalAt(p, max(0.004, wide * 0.5));
    if (dot(n, d) > 0.0) n = normalize(n - 1.02 * dot(n, d) * d);
    float bay = floor(p.z / (2.0 * HZ) + 0.5), mid = aisle(p.x);
    float side = p.x > mid ? 1.0 : -1.0, end = p.z > bay * 2.0 * HZ ? 1.0 : -1.0;
    // A highlight narrower than a pixel is spread over it
    float sharp = 60.0 / (1.0 + 60.0 * min(1.0, 4.0 * wide * wide / (thick * thick)));
    float warm = 0.0;
    for (int i = 0; i < 4; i++) {
      float x = mid + (i == 1 || i == 3 ? side * 2.0 * HX : 0.0), k = bay + (i >= 2 ? end : 0.0);
      if (abs(x) > 2.5 * HX || (abs(x) < 1.0 && !vaulted(k))) continue;
      vec3 to = vec3(x, lampHeight(k), k * 2.0 * HZ) - p;
      float r2 = dot(to, to);
      to /= sqrt(r2);
      float shine = pow(max(dot(n, normalize(to - d)), 0.0), sharp) * (sharp + 4.0) / 64.0;
      warm += (max(dot(n, to), 0.0) + 5.0 * shine) / (0.3 + r2 * (0.55 + 0.045 * r2));
    }
    // Less light finds its way in between the shafts
    vec2 c = abs(vec2(HX, HZ) - fold(p).xz);
    float open = p.y < SPRING ? 0.25 + 0.75 * smoothstep(0.05, 0.16, length(c)) : 1.0;
    float edge = pow(1.0 + min(dot(n, d), 0.0), 3.0);
    float cool = 0.008 + 0.05 * max(dot(n, vec3(-0.55, 0.62, -0.56)), 0.0) + mix(0.10, 0.004, uDark) * edge * (0.4 + 0.6 * n.y * n.y);
    return open * vec2(7.0 * warm, 1.5 * cool);
  }

  // Slow small waves. t is the hall's own time, at the moment the light left the water.
  vec2 waves(vec2 p, float t, float wide) {
    vec2 s = vec2(0.0);
    float k = 0.9, a = 0.0032;
    vec2 way = vec2(0.8, 0.6);
    for (int i = 0; i < 4; i++) {
      s += way * a * cos(dot(way, p) * k + t * sqrt(k) * 0.45 + float(i) * 2.1) * exp(-k * k * wide * wide * 0.6);
      way = vec2(way.x * 0.36 - way.y * 0.93, way.x * 0.93 + way.y * 0.36);
      k *= 1.9;
      a *= 0.92;
    }
    return s;
  }

  // The glow round the lamps behind you, which are too red for the glow that the others get
  float halo(vec3 d) {
    float sum = 0.0, here = floor(uEye.z / (2.0 * HZ) + 0.5);
    for (int i = -2; i < 12; i++) {
      float k = here - float(i);
      bool vault = vaulted(k);
      for (int j = -1; j < 2; j++) {
        if (j == 0 && !vault) continue;
        for (int m = 0; m < 2; m++) {
          vec3 to = vec3(float(j) * 2.0 * HX, lampHeight(k) * (m == 0 ? 1.0 : -1.0), k * 2.0 * HZ) - uEye;
          float r = length(to), x = length(d - to / r) * r / 0.12;
          sum += (m == 0 ? 1.0 : 0.35) * exp(-x * 0.55) / (1.0 + r * 0.05);
        }
      }
    }
    return 0.13 * sum;
  }

  void main() {
    vec3 look = normalize(uLook * vec3(vec2(vScreen.x, vScreen.y + uShift) * uTan, 1.0));
    // From your frame to the hall's: the direction this light really came from, and its change of frequency
    float D = 1.0 / (uGamma * (1.0 - uBeta * look.z));
    vec3 d = normalize(vec3(look.xy * D, (look.z - uBeta) / (1.0 - uBeta * look.z)));
    // Aberration keeps small shapes, so a round pixel is still a round pixel there, D times as wide
    float cone = 0.5 * uPixel * D * dot(look, uLook[2]);
    vec3 way = d;
    vec3 p = uEye;
    float behind = smoothstep(1.0, 0.6, D);
    cone *= 1.0 + 0.7 * behind;
    // From here on the bays crowd closer than a few pixels, and melt into their average.
    // Ahead at high speed they are left sharp, all the way in.
    float melt = sqrt(2.0 * HX * HZ / (2.2 * cone)) / max(max(behind, 1.0 - smoothstep(0.5, 0.8, uBeta)), 0.02);
    float t = 0.0, last = 0.0;
    float left = 1.0;          // how much still gets past what was met so far
    vec2 stone = vec2(0.0);
    float lamps = 0.0;
    // Behind you everything looks larger, so there you can see farther along the hall
    float far = min(220.0 / min(1.0, sqrt(D)), 0.9 / cone);
    float nearest = 1e3, nearT = 0.0, before = 1e3;
    float leg = 0.0;           // distance at which this straight piece began
    vec3 from = p;
    bool leaving = false;
    for (int i = 0; i < 180; i++) {
      p = from + d * (t - leg);
      float soft = smoothstep(0.35, 1.0, t / melt);
      if (soft > 0.0 && abs(p.x) < 3.0 * HX && p.y < SPRING + RISE) {
        // Past the melting distance, all that is left of the way through the hall is taken in one go
        float run = t - last;
        if (soft > 0.99) run = min((3.0 * HX - p.x * sign(d.x)) / max(abs(d.x), 1e-4), (SPRING + RISE - p.y * sign(d.y)) / max(abs(d.y), 1e-4));
        float veil = 1.0 - exp(-0.03 * soft * run);
        stone += left * veil * mix(vec2(0.13, 0.03), vec2(0.07, 0.0), behind) * exp(-mix(1.6, 2.8, behind) * t / melt);
        left *= 1.0 - veil;
        if (soft > 0.99) { t = 1e4; break; }
      }
      last = t;
      if (d.y > 0.0 && p.y > SPRING + RISE + 0.3) { t = 1e4; break; }
      if (t > far || left < 0.01) break;
      if (abs(p.x) > 3.0 * HX + 0.6 && p.x * d.x > 0.0 && d.y >= 0.0) { t = 1e4; break; }
      vec3 h = hall(p);
      float wide = max(cone * t, 1e-4);
      // Something already counted is left behind before the next is looked for
      if (leaving && (h.x < before || h.x > wide)) { leaving = false; nearest = 1e3; }
      before = h.x;
      if (!leaving) {
        if (h.x < nearest) { nearest = h.x; nearT = t; }
        bool done = nearest < -wide;
        if (done || h.x > nearest + 1e-5) {
          float w = max(cone * nearT, 1e-4);
          if (nearest < w) {
            // Past the closest point to something: it covers this much of the pixel
            vec3 q = from + d * (nearT - leg);
            vec3 g = hall(q);
            float cover = done ? 1.0 : clamp(0.5 - 0.5 * nearest / w, 0.0, 1.0) * min(1.0, 1.3 * g.y / w);
            cover *= 1.0 - soft;
            if (g.z < 0.5) stone += left * cover * exp(-1.6 * nearT / melt) * lit(q, d, w, g.y);
            else if (g.z < 1.5) {
              // A flame is brightest in the middle
              float mid = max(-dot(normalAt(q, 0.01), d), 0.0);
              lamps += left * cover * mix(1.0, 0.08 + 0.55 * mid * mid * mid, uDark);
            }
            left *= 1.0 - cover;
            leaving = true;
            if (done && soft == 0.0) break;
          } else { nearest = h.x; nearT = t; }
        }
      }
      float go = max(h.x, 0.6 * wide);
      if (d.y < 0.0 && p.y + d.y * go < 0.0) {
        // Meet the water, and carry on upwards
        t += max(p.y / -d.y, 0.0);
        from = p + d * max(p.y / -d.y, 0.0);
        from.y = 0.0;
        leg = t;
        float wet = cone * t / max(-d.y, 0.02) * (1.0 + 5.0 * behind);
        vec2 s = waves(from.xz, uClock - t, wet) * (1.0 - 0.6 * behind);
        vec3 n = normalize(vec3(-s.x, 1.0, -s.y));
        float c = max(-dot(n, d), 0.0);
        d = reflect(d, n);
        d.y = max(d.y, 0.002);
        d = normalize(d);
        left *= 0.10 + 0.90 * pow(1.0 - c, 4.0);
        nearest = before = 1e3;
        leaving = false;
        t += 0.02;
        continue;
      }
      t += go;
    }
    if (t < 9e3 && t >= far && left > 0.01) {
      // Too far to tell pillars from arches: what the hall looks like on average
      float shut = 0.7 * smoothstep(0.35, 0.02, abs(d.y)) * smoothstep(3.0, 1.5, abs(p.x) / HX);
      stone += left * shut * vec2(0.025, 0.01) * smoothstep(0.7, 1.0, D);
      lamps += left * shut * 0.004 * smoothstep(0.7, 1.0, D);
      left *= 1.0 - shut;
    }
    if (uDark > 0.0) lamps += uDark * halo(way);
    // Down the middle of the hall the farthest lamps run together into one point of light
    float axis = length(way.xy) / max(way.z, 0.01);
    lamps += (1.0 - smoothstep(0.3, 0.7, uBeta)) * (0.07 * exp(-axis * 45.0) + 0.10 * exp(-axis * axis * 9000.0)) * step(0.0, way.z);
    vec3 c = stone.x * seen(WARM, D) + stone.y * seen(COOL, D) + 9.0 * lamps * seen(WARM, D);
    gl_FragColor = vec4(min(c, vec3(30.0)) * uShow, 1.0 - left);
  }
`;

/** The stars, moved and shifted one by one. The second set is their reflection. */
export const STAR_VERTEX = /* glsl */ `
  attribute vec2 aStar; // magnitude and temperature
  uniform float uBeta, uGamma, uShow, uTan, uShift, uFlip, uAspect, uSharp;
  uniform mat3 uLook;
  varying vec3 vColour;
  ${LIGHT}
  void main() {
    vec3 n = position;
    float k = uGamma * (1.0 + uBeta * n.z); // the Doppler factor, for light from n
    vec3 d = vec3(n.xy / k, (n.z + uBeta) / (1.0 + uBeta * n.z));
    d.y *= uFlip;
    vec3 v = d * uLook;
    float peak = 0.55 * pow(10.0, -0.4 * (aStar.x - 3.2) * 0.8);
    // Aberration also packs the light of a star into a smaller patch of sky
    vColour = seen(aStar.y, k) * peak * exp(-2.0 * log(k) * 0.34) * uShow;
    float size = 1.35 * uSharp;
    float over = max(vColour.r, max(vColour.g, vColour.b));
    size *= 1.0 + 0.5 * smoothstep(0.8, 4.0, over);
    gl_PointSize = 6.0 * size;
    gl_Position = n.y < 0.0 || v.z < 0.01 || over < 0.004 ? vec4(2.0, 2.0, 2.0, 1.0)
      : vec4(v.x / (v.z * uTan * uAspect), v.y / (v.z * uTan) - uShift, 0.0, 1.0);
  }
`;
export const STAR_FRAGMENT = /* glsl */ `
  varying vec3 vColour;
  void main() {
    vec2 q = (gl_PointCoord - 0.5) * 6.0;
    gl_FragColor = vec4(vColour * exp(-dot(q, q) * 1.1), 1.0);
  }
`;
