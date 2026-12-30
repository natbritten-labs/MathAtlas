import { ROWS } from '@/lib/probability/bead-fall';

/**
 * The machine, in units of the distance between two pins. The floor of the channels is at y = 0
 * and their middle at x = 0, and the front glass faces +z.
 */
export const MACHINE = {
  /** Height of the glass channels */
  tall: 9.2,
  /** Height of the lowest row of pins, and from one row to the next */
  pins: 10.9,
  step: 0.8,
  pinRadius: 0.12,
  /** Length of a pin, which goes from z = −deep / 2 to z = deep / 2 */
  deep: 1.2,
  /** The channels stand forward of the pins, like a basin: how deep they are, and the clear width of one */
  bed: 2.0,
  wide: 0.93,
  /** Half the width of the back plate */
  half: 13.2,
  /** The polished floor of the room */
  floor: -0.7,
  gravity: 26,
};
const f = (x: number) => x.toFixed(5);

/** What every part of the machine shares: the lights, and being drawn a second time upside down in the floor */
const ROOM = /* glsl */ `
  precision highp float;
  uniform float uFlip;    // 1 for the thing itself, −1 for its reflection
  uniform vec3 uEye;
  uniform vec4 uSpark;    // the bead that gives light: where, and how much
  uniform vec3 uLamp;     // where the lamp points
  uniform vec3 uTint;     // colour of the round
  uniform float uDim;     // 1, or less while one bead's path is shown
  const float FLOOR = ${f(MACHINE.floor)}, STEP = ${f(MACHINE.step)}, PINS = ${f(MACHINE.pins)}, TALL = ${f(MACHINE.tall)}, DEEP = ${f(MACHINE.deep)}, ROWS = ${f(ROWS)}, FRONT = ${f(MACHINE.bed - MACHINE.deep / 2)}, PIN = ${f(MACHINE.pinRadius)};
  vec3 eye() { return uFlip > 0.0 ? uEye : vec3(uEye.x, 2.0 * FLOOR - uEye.y, uEye.z); }

  float box(vec2 p, vec2 c, vec2 h, float b) {
    vec2 d = smoothstep(-h - b, -h + b, p - c) * smoothstep(h + b, h - b, p - c);
    return d.x * d.y;
  }
  // The room as polished things see it: a tall window on the left, a narrow one on the right, a lamp above
  vec3 studio(vec3 d, float blur) {
    float az = atan(d.x, d.z), el = asin(clamp(d.y, -1.0, 1.0)), b = 0.03 + blur;
    float gain = 1.0 / (1.0 + 2.5 * blur);
    vec3 c = vec3(1.0, 0.92, 0.80) * 6.0 * box(vec2(az, el), vec2(-0.80, 0.50), vec2(0.19, 0.34), b) * gain;
    c *= 1.0 - 0.8 * smoothstep(0.03 + 0.5 * blur, 0.0, abs(az + 0.80)) * smoothstep(0.12, 0.0, blur); // its middle bar
    c += vec3(0.95, 0.93, 1.0) * 2.6 * box(vec2(az, el), vec2(1.05, 0.20), vec2(0.06, 0.85), b * 0.8) * gain;
    c += vec3(1.0, 0.80, 0.55) * 1.3 * smoothstep(1.0 - blur, 1.3 + blur, el);
    c += vec3(0.9, 0.55, 0.28) * 0.22 * smoothstep(-0.25, -0.9, el); // the glow of the floor
    c += uTint * 0.20 * box(vec2(abs(az), el), vec2(2.6, 0.05), vec2(0.5, 0.35), 0.35);
    return c + vec3(0.016, 0.020, 0.040) * (1.0 + 0.8 * d.y);
  }
  // Brass takes the colour out of what it reflects, and puts in its own
  vec3 brass(vec3 d, float blur) {
    vec3 c = studio(d, blur);
    return vec3(1.0, 0.64, 0.27) * mix(c, vec3(dot(c, vec3(0.4, 0.4, 0.2))), 0.75);
  }
  // A pool of light in a dark room
  float pool(vec3 p) {
    vec2 q = (p.xy - uLamp.xy) / vec2(1.25, 1.0);
    return (0.05 + 0.95 * exp(-dot(q, q) / (uLamp.z * uLamp.z))) * uDim;
  }
  vec3 spark(vec3 p, vec3 n) {
    vec3 l = uSpark.xyz - p;
    float r2 = dot(l, l);
    return vec3(1.0, 0.62, 0.25) * uSpark.w * max(dot(n, l) / sqrt(r2 + 1e-4), 0.0) / (0.20 + 1.6 * r2);
  }
  // Black glass: what lies in it is darker, and darker still farther down
  vec3 inFloor(vec3 c, vec3 p) { return uFlip > 0.0 ? c : c * 0.50 * exp(-0.12 * (p.y - FLOOR)); }
`;
const OUT = /* glsl */ `
  vec4 onScreen(vec3 p) {
    if (uFlip < 0.0) p.y = 2.0 * FLOOR - p.y;
    return projectionMatrix * viewMatrix * vec4(p, 1.0);
  }
`;

/** The height the heaps should have by now, at any place across the machine */
const HEIGHT = /* glsl */ `
  uniform float uLanded;  // height of the heaps for a share of 1
  uniform sampler2D uShare;
  float line(float x) {
    float at = (x + 14.0) / 28.0 * 255.0, i = clamp(floor(at), 0.0, 254.0);
    return uLanded * mix(texelFetch(uShare, ivec2(int(i), 0), 0).r, texelFetch(uShare, ivec2(int(i) + 1, 0), 0).r, at - i);
  }
`;

/** Where a bead is, `t` seconds after it was let go. The random choices are in its 24 bits. */
const FALLING = /* glsl */ `
  const float G = ${f(MACHINE.gravity)};
  attribute float aBits;  // bit r is 1 if it goes right at row r
  attribute vec4 aRest;   // where it comes to rest, and a number of its own from 0 to 1
  attribute vec4 aFall;   // when it is let go, seconds for each row, channels it is thrown, speed after the last pin
  uniform float uBead;    // radius
  float turn(uint bits, float r) { return ((bits >> uint(r)) & 1u) == 1u ? 1.0 : -1.0; }
  float rights(uint bits, float r) {
    uint b = r > 31.0 ? bits : bits & ((1u << uint(r)) - 1u);
    b = b - ((b >> 1) & 0x55555555u);
    b = (b & 0x33333333u) + ((b >> 2) & 0x33333333u);
    return float((((b + (b >> 4)) & 0x0F0F0F0Fu) * 0x01010101u) >> 24);
  }
  // How far beside the top of a pin the bead touches it
  float beside(float r) { return r >= ROWS ? 0.0 : 0.02 + 0.09 * fract(sin(aRest.w * 91.7 + r * 12.9898) * 437.585); }
  float landing() {
    float drop = PINS - STEP + PIN + uBead - aRest.y;
    return ROWS * aFall.y + (sqrt(aFall.w * aFall.w + 2.0 * G * drop) - aFall.w) / G;
  }
  vec3 place(float t) {
    uint bits = uint(aBits);
    float s = t / aFall.y;
    float home = (aRest.z - (FRONT - DEEP * 0.5) * 0.5) * 0.42;
    float touch = PINS + PIN + uBead;
    if (s < 0.0) return vec3(beside(0.0) * turn(bits, 0.0), touch + STEP * (ROWS - 1.0) - s * STEP * (1.6 + 0.5 * s), home);
    if (s < ROWS) {
      float r = floor(s), u = s - r, dir = turn(bits, r);
      float x = rights(bits, r) - r * 0.5;
      float next = r + 1.0 < ROWS ? turn(bits, r + 1.0) : 0.0;
      x += mix(beside(r) * dir, dir * 0.5 + beside(r + 1.0) * next, u);
      return vec3(x, touch + STEP * (ROWS - 1.0 - r - 1.5 * u * u + 0.5 * u), home);
    }
    float tau = t - ROWS * aFall.y, v = aFall.w;
    float mouth = (sqrt(v * v + 2.0 * G * (touch - STEP - TALL)) - v) / G, end = landing() - ROWS * aFall.y;
    float x = rights(bits, 32.0) - ROWS * 0.5;
    float y = max(touch - STEP - v * tau - 0.5 * G * tau * tau, aRest.y);
    float in_ = smoothstep(mouth, max(end, mouth + 1e-3), tau);
    y += 0.10 * abs(sin(max(tau - end, 0.0) * 17.0)) * exp(-max(tau - end, 0.0) * 9.0) * step(end, tau);
    x += aFall.z * min(tau / mouth, 1.0);
    return vec3(mix(x, aRest.x, in_), y, mix(home, aRest.z, in_));
  }
`;

export const BEAD_VERTEX = /* glsl */ `
  ${ROOM}
  ${OUT}
  ${FALLING}
  ${HEIGHT}
  attribute float aWave;  // what its wave is made of: 0 for gold, 1 to 3 for a shade of glass
  uniform float uClock;   // seconds since the round began
  uniform float uDrain;   // when the channels open below
  uniform float uPixel;   // size of a pixel at distance 1
  uniform float uPart;    // 0 for the bead, 1 for its image in the glass wall beside it, 2 for the light it trails
  varying vec2 vAt;
  varying vec3 vRight, vUp, vToEye, vPlace;
  varying float vSoft, vShade, vKey, vGlow, vSeen;
  flat varying vec2 vKind;
  void main() {
    float t = uClock - aFall.x, end = landing();
    vec3 p = place(t);
    // Opened from the middle outwards, and from the bottom up, so each column stretches as it falls
    float go = max(aFall.x + end, uDrain + 0.06 * abs(aRest.x) + 0.08 * aRest.y + 0.08 * aRest.w);
    float falling = max(uClock - go, 0.0);
    // How far it moves while a shutter is open
    vec3 streak = vec3(0.0);
    if (t < end && t > 0.0) streak = p - place(t - 0.036);
    if (falling > 0.0) streak = vec3(0.0, -11.0 * falling * 0.036, 0.0);
    p.y -= 5.5 * falling * falling;
    p.xz += (vec2(fract(aRest.w * 57.0), fract(aRest.w * 131.0)) - 0.5) * 0.5 * falling * falling;
    float still = step(end, t) * (1.0 - smoothstep(0.0, 0.5, falling));
    float top = line(p.x);
    vPlace = p;
    vec3 e = eye();
    vSeen = 1.0;
    if (uPart == 1.0) {
      // The wall on the far side of its channel shows it again, as far behind the glass as it is in front
      float side = sign(p.x - e.x), wall = floor(p.x + 0.5) + 0.5 * side;
      vec3 through = normalize(vec3(wall, p.yz) - e);
      vSeen = (0.05 + 0.95 * pow(1.0 - abs(through.x), 5.0)) * 3.5;
      p.x = 2.0 * wall - p.x;
      if (p.y < line(p.x) - 0.6) vSeen = 0.0;
    }
    vec3 away = p - e;
    float far = length(away);
    away /= far;
    vRight = normalize(cross(away, vec3(0.0, 1.0, 0.0)));
    vUp = cross(vRight, away);
    vToEye = -away;
    float pixel = far * uPixel;
    float size = uBead + 0.6 * pixel, tall = size;
    if (uPart == 2.0) {
      // A thin streak from the bead back along the way it came
      float long_ = max(length(streak), 1e-4);
      vRight = normalize(cross(away, streak / long_ + vec3(0.0, 1e-4, 0.0)));
      vUp = cross(vRight, away);
      size = max(uBead * 0.42, 0.7 * pixel);
      tall = 0.5 * long_;
      p -= 0.5 * streak;
      vSeen = smoothstep(uBead, uBead * 4.0, long_);
    }
    vAt = uPart == 2.0 ? position.xy : position.xy * size / uBead;
    vSoft = pixel / uBead;
    vKind = vec2(aWave, aRest.w);
    // In a heap, light comes through the front glass and from above, and less of it the deeper you go
    float shade = max(exp(-(FRONT - uBead - p.z) * 3.6), 0.8 * exp(-max(top - vPlace.y, 0.0) * 2.2));
    vShade = mix(1.0, shade, still);
    // The lamp is low on the left, so the heap throws its own shadow to the right
    float lit = 1.0;
    for (int i = 1; i < 5; i++) {
      float k = float(i) * float(i) * 0.45;
      lit = min(lit, smoothstep(-0.9, 0.3, vPlace.y + 0.62 * k - line(vPlace.x - k)));
    }
    float open = smoothstep(1.4, 0.0, FRONT - p.z); // the front of the heap is lit across its face as well
    vKey = mix(1.0, max(lit, open * (0.16 + 0.55 * smoothstep(5.5, -5.0, vPlace.x))), still);
    vGlow = still * exp(-max(top - vPlace.y, 0.0) * 0.75) * smoothstep(0.0, 1.5, top);
    gl_Position = onScreen(p + vRight * position.x * size + vUp * position.y * tall);
    if (t < -1.2 * aFall.y || uClock < aFall.x - 1.2 * aFall.y || aFall.x > uDrain || vPlace.y < FLOOR - uBead || (uPart == 1.0 && (still < 0.5 || vSeen < 0.01 || FRONT - p.z > 0.7)) || (uPart == 2.0 && vSeen < 0.01)) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  }
`;
export const BEAD_FRAGMENT = /* glsl */ `
  ${ROOM}
  varying vec2 vAt;
  varying vec3 vRight, vUp, vToEye, vPlace;
  varying float vSoft, vShade, vKey, vGlow, vSeen;
  flat varying vec2 vKind;
  uniform vec3 uGlassA, uGlassB, uGlassC;
  uniform float uLineOn, uPart;
  void main() {
    if (vPlace.y < FLOOR) discard;
    vec3 tint = vKind.x < 0.5 ? vec3(1.0, 0.62, 0.22) : vKind.x < 1.5 ? uGlassA : vKind.x < 2.5 ? uGlassB : uGlassC;
    if (uPart == 2.0) {
      float along = 0.5 + 0.5 * vAt.y;
      float on = (1.0 - vAt.x * vAt.x) * along * along * (0.35 + fract(vKind.y * 7.7)) * vSeen;
      gl_FragColor = vec4(inFloor((tint + 0.06) * on * 0.36 * mix(1.0, pool(vPlace), 0.75) * uDim, vPlace), 1.0);
      return;
    }
    float r = length(vAt);
    float cover = clamp((1.0 - r) / vSoft + 0.5, 0.0, 1.0);
    if (cover <= 0.0) discard;
    vec2 q = r > 0.995 ? vAt * 0.995 / r : vAt;
    float z = sqrt(1.0 - dot(q, q));
    vec3 n = vRight * q.x + vUp * q.y + vToEye * z;
    float blur = clamp(vSoft * 0.40, 0.0, 0.5);
    vec3 shine = studio(reflect(-vToEye, n), blur);
    float edge = pow(1.0 - z, 4.0);
    float chance = 0.75 + 0.5 * fract(vKind.y * 7.7);
    vec3 above = vec3(1.0, 0.56, 0.20) * vGlow * uLineOn; // from the line of light
    // Where beads touch, hardly any light gets in
    float between = mix(1.0, smoothstep(0.05, 0.85, z), 0.75 * (1.0 - vShade * 0.35) * step(0.001, 1.0 - vShade));
    vec3 c;
    if (vKind.x < 0.5) {
      vec3 gold = mix(vec3(1.0, 0.60, 0.19), vec3(1.0, 0.72, 0.36), vKind.y);
      c = gold * (shine * 1.1 * vKey + 0.03 + above * (0.25 + 1.1 * max(n.y, 0.0)));
      c = mix(c, shine * vKey, 0.25 * edge);
    } else {
      // A ball of coloured glass is a lens: it shows the room behind it upside down, and gathers light on its far side
      vec3 in1 = refract(-vToEye, n, 0.66);
      vec3 far = n - 2.0 * dot(n, in1) * in1;
      vec3 through = refract(in1, -far, 1.0 / 0.66);
      // The light it gathers falls opposite the highlight, low on the right, and from the line above, at the foot
      vec2 k = vAt - vec2(0.36, -0.38), d = vAt - vec2(0.0, -0.56);
      float key = exp(-dot(k, k) * 6.5), down = exp(-dot(d, d) * 8.0);
      c = tint * ((studio(through, 0.05 + blur) * 0.30 + 0.012 + 1.9 * key) * vKey + 0.012);
      c += (tint * 2.2 + 0.03) * above * (0.06 + 1.3 * down);
      c += shine * vKey * (0.12 + 0.60 * edge);
    }
    c *= 1.0 + 0.9 * min(vSoft, 0.5); // seen from far off, the glints that a pixel cannot show still count
    c *= vShade * between * chance * mix(1.0, pool(vPlace), 0.75) * uDim;
    c += (tint + 0.03) * min(spark(vPlace, n) * 0.6, vec3(0.9));
    c = min(c, vec3(6.0)) * (uPart == 1.0 ? vSeen * cover : 1.0);
    gl_FragColor = vec4(inFloor(c, vPlace), cover);
  }
`;

/** Pins: brass rods with a slot in the end, as screws have. The slot leans the way the odds do. */
export const PIN_VERTEX = /* glsl */ `
  ${ROOM}
  ${OUT}
  attribute vec2 aPin;
  varying vec3 vAt, vPlace;
  void main() {
    vAt = position;
    vPlace = vec3(aPin, 0.0) + position;
    gl_Position = onScreen(vPlace);
  }
`;
export const PIN_FRAGMENT = /* glsl */ `
  ${ROOM}
  uniform float uLean;
  varying vec3 vAt, vPlace;
  void main() {
    float r = length(vAt.xy), front = DEEP * 0.5;
    vec3 radial = vec3(vAt.xy / max(r, 1e-4), 0.0);
    float fp = length(fwidth(vPlace)) * 0.7;
    float cap = smoothstep(front - 0.05, front - 0.001, vAt.z);
    float flat_ = smoothstep(PIN - 0.012, PIN - 0.045, r);
    // The end is turned and polished to a very slight dome
    vec3 n = normalize(mix(radial, vec3(0.0, 0.0, 1.0) + radial * 1.6 * r, cap * mix(0.5, 1.0, flat_)));
    vec3 V = normalize(eye() - vPlace);
    float blur = 0.03 + clamp(fp * 5.0, 0.0, 0.4);
    vec3 gold = vec3(1.0, 0.64, 0.27);
    vec3 c = brass(reflect(-V, n), blur) * 1.15 + gold * 0.045;
    // Turning leaves fine rings, and fine rings gather light into a fan
    vec3 h = normalize(normalize(vec3(-0.55, 0.60, 0.62)) + V);
    float across = dot(radial, h);
    c += gold * cap * flat_ * (0.9 * pow(max(1.0 - across * across, 0.0), 14.0) + 0.05);
    float a = uLean;
    vec2 s = vec2(sin(a), cos(a));
    float slot = smoothstep(0.013 + fp, 0.013 - 0.3 * fp, abs(vAt.x * s.y - vAt.y * s.x)) * smoothstep(PIN - 0.02, PIN - 0.035, r) * step(front - 0.004, vAt.z);
    c = mix(c, c * 0.12, slot);
    // The rod is darker towards the plate it stands in
    c *= mix(1.0, 0.30, smoothstep(front, -front, vAt.z) * (1.0 - cap));
    c = c * pool(vPlace) + gold * spark(vPlace, n) * (1.0 - 0.7 * slot);
    gl_FragColor = vec4(inFloor(min(c, vec3(6.0)), vPlace), 1.0);
  }
`;

/** The lacquered plate behind the pins, with the shadow of every rod on it */
export const PLATE_VERTEX = /* glsl */ `
  ${ROOM}
  ${OUT}
  varying vec3 vPlace;
  void main() {
    vPlace = position;
    gl_Position = onScreen(position);
  }
`;
export const PLATE_FRAGMENT = /* glsl */ `
  ${ROOM}
  varying vec3 vPlace;
  void main() {
    vec2 p = vPlace.xy;
    float fp = length(fwidth(p)) * 0.7;
    vec3 V = normalize(eye() - vPlace);
    float dark = 1.0, ring = 0.0;
    float top = PINS + STEP * (ROWS - 1.0);
    for (int j = 0; j < 3; j++) {
      float row = floor((top - p.y) / STEP + 0.5) + float(j) - 2.0;
      if (row < 0.0 || row > ROWS - 1.0) continue;
      float half_ = 0.5 * mod(row, 2.0), y = top - row * STEP;
      for (int i = 0; i < 2; i++) {
        float x = floor(p.x - half_) + half_ + float(i);
        vec2 q = p - vec2(x, y), along = vec2(0.62, -1.15);
        float s = clamp(dot(q, along) / dot(along, along), 0.0, 1.0);
        float d = length(q - along * s) - PIN;
        dark *= 1.0 - 0.75 * (1.0 - s * 0.75) * smoothstep(0.10 + 0.25 * s + fp, -0.02 - fp, d);
        ring = max(ring, smoothstep(0.010 + fp, 0.010 - fp, abs(length(q) - PIN - 0.030)) * smoothstep(0.03, 0.01, fp));
      }
    }
    // The lacquer is polished: every rod goes on into it, upside down in depth
    vec3 back = vec3(-V.xy, V.z);
    vec2 slope = back.xy / max(back.z, 0.15);
    float reach = DEEP, hit = 0.0;
    vec3 rods = vec3(0.0);
    float len = length(slope);
    vec2 way = slope / max(len, 1e-4);
    for (int j = 0; j < 3; j++) {
      float row = floor((top - p.y - 0.5 * slope.y * DEEP) / STEP + 0.5) + float(j) - 1.0;
      if (row < 0.0 || row > ROWS - 1.0) continue;
      float half_ = 0.5 * mod(row, 2.0), y = top - row * STEP;
      for (int i = 0; i < 3; i++) {
        float x = floor(p.x + 0.5 * slope.x * DEEP - half_ + 0.5) + half_ + float(i) - 1.0;
        vec2 q = vec2(x, y) - p;
        float along = dot(q, way), off = abs(q.x * way.y - q.y * way.x);
        float cover = smoothstep(PIN + fp, PIN - fp, off);
        float first = along - sqrt(max(PIN * PIN - off * off, 0.0));
        float z = first / max(len, 1e-3);
        if (cover > 0.0 && first > 0.0 && z < reach) {
          reach = z;
          vec2 m = normalize(way * first - q);
          rods = (brass(reflect(back, vec3(m, 0.0)), 0.25) + vec3(0.14, 0.09, 0.04)) * mix(0.3, 1.0, z / DEEP) * cover;
          hit = cover;
        }
      }
    }
    vec3 n = vec3(0.0, 0.0, 1.0);
    vec3 lacquer = mix(vec3(0.003, 0.007, 0.034), uTint * 0.036, 0.8);
    float window_ = smoothstep(7.5, 0.0, length(p - uLamp.xy - vec2(-1.5, 2.5)));
    vec3 c = lacquer * (0.35 + 2.6 * window_ * window_) * dark;
    float coat = 0.10 + 0.90 * pow(1.0 - max(V.z, 0.0), 5.0);
    c += mix(studio(back, 0.30) * 0.25, rods * 1.6, hit) * coat * mix(0.6, 1.0, dark);
    c = mix(c, vec3(0.62, 0.36, 0.13) * (0.12 + 0.45 * window_), ring * 0.8);
    c *= p.y < TALL ? mix(0.30, 1.0, smoothstep(TALL - 4.0, TALL, p.y)) : 1.0;
    c = c * pool(vPlace) + lacquer * 9.0 * spark(vPlace, n);
    gl_FragColor = vec4(inFloor(c, vPlace), 1.0);
  }
`;

/** Brass bars of the frame, with rounded edges */
export const FRAME_VERTEX = /* glsl */ `
  ${ROOM}
  ${OUT}
  varying vec3 vPlace, vNormal_;
  void main() {
    vPlace = position;
    vNormal_ = normal;
    gl_Position = onScreen(position);
  }
`;
export const FRAME_FRAGMENT = /* glsl */ `
  ${ROOM}
  varying vec3 vPlace, vNormal_;
  void main() {
    vec3 V = normalize(eye() - vPlace), n = normalize(vNormal_);
    vec3 c = min(brass(reflect(-V, n), 0.10 + min(length(fwidth(n)), 0.6)), vec3(1.1)) * vec3(1.0, 0.88, 0.75) + vec3(0.02, 0.012, 0.005);
    c = c * pool(vPlace) * 0.9 + vec3(1.0, 0.62, 0.25) * spark(vPlace, n);
    gl_FragColor = vec4(inFloor(min(c, vec3(4.0)), vPlace), 1.0);
  }
`;

/** The sheets of glass between the channels: clear, so that little shows but their polished edges */
export const GLASS_VERTEX = /* glsl */ `
  ${ROOM}
  ${OUT}
  attribute float aSheet;
  varying vec3 vPlace, vNormal_;
  varying float vAcross;
  void main() {
    vPlace = position + vec3(aSheet, 0.0, 0.0);
    vAcross = position.x;
    vNormal_ = normal;
    gl_Position = onScreen(vPlace);
  }
`;
export const GLASS_FRAGMENT = /* glsl */ `
  ${ROOM}
  ${HEIGHT}
  uniform float uLineOn;
  varying vec3 vPlace, vNormal_;
  varying float vAcross;
  void main() {
    vec3 V = normalize(eye() - vPlace), n = normalize(vNormal_);
    float coat = 0.04 + 0.96 * pow(1.0 - abs(dot(n, V)), 5.0);
    float near = exp(-abs(vPlace.y - line(vPlace.x)) * 1.3) * uLineOn; // light of the line that the glass has caught
    vec3 c;
    if (abs(n.x) > 0.5) {
      c = studio(reflect(-V, n), 0.06) * coat * 0.10 * step(0.0, dot(n, V));
      // The corner towards you is ground to a bevel and catches the lamp
      float bevel = smoothstep(0.018 + fwidth(vPlace.z), 0.008, FRONT - vPlace.z);
      c += vec3(0.80, 0.90, 1.0) * 0.14 * bevel;
    } else {
      float fp = fwidth(vAcross) + 1e-5;
      float rim = smoothstep(0.006 + fp, 0.002, 0.025 - abs(vAcross));
      float run = 0.25 + 0.75 * smoothstep(-0.1, 1.0, sin(vPlace.y * 0.45 + vPlace.x * 0.35 + uEye.x * 0.4));
      c = mix(uTint, vec3(0.80, 0.92, 1.0), 0.75) * 0.27 * rim * run;
      c += vec3(1.0, 0.60, 0.25) * near * (0.03 + 0.5 * rim);
      c += vec3(1.0, 0.78, 0.5) * smoothstep(0.06, 0.0, TALL - vPlace.y) * 0.5;
    }
    gl_FragColor = vec4(inFloor(c * pool(vPlace), vPlace), 1.0);
  }
`;

/** The floor itself: black and polished, with a pool of light on it */
export const FLOOR_FRAGMENT = /* glsl */ `
  ${ROOM}
  ${HEIGHT}
  uniform float uLineOn;
  varying vec3 vPlace;
  void main() {
    vec2 q = vec2(vPlace.x - uLamp.x, vPlace.z - 2.0);
    float lamp = exp(-dot(q * vec2(0.085, 0.16), q * vec2(0.085, 0.16)));
    vec3 c = mix(uTint, vec3(1.0, 0.85, 0.7), 0.25) * 0.055 * lamp;
    // What the line of light throws in front of the machine
    float ahead = max(vPlace.z - FRONT, 0.0);
    c += vec3(1.0, 0.52, 0.18) * 0.012 * line(vPlace.x) * exp(-ahead * 0.38) * smoothstep(17.0, 11.0, abs(vPlace.x)) * smoothstep(-16.0, 0.0, vPlace.z) * uLineOn;
    gl_FragColor = vec4(c * uDim, 1.0);
  }
`;

/** Darkness behind the words. What is drawn here is what is left of the picture. */
export const WORDS_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;
export const WORDS_FRAGMENT = /* glsl */ `
  varying vec2 vUv;
  uniform float uAspect;
  void main() {
    vec2 d = (vUv - vec2(0.5, 0.86)) / vec2(min(0.62, 0.52 / uAspect), 0.17);
    float words = exp(-pow(dot(d, d), 1.5) * 0.55);
    float top = smoothstep(0.62, 0.95, vUv.y);
    gl_FragColor = vec4(0.0, 0.0, 0.0, (1.0 - 0.93 * words) * (1.0 - 0.6 * top));
  }
`;

/** The line that probability predicts, drawn on the front glass at the height the heaps should have now */
export const LINE_VERTEX = /* glsl */ `
  ${ROOM}
  ${OUT}
  uniform sampler2D uShare;
  uniform float uLanded, uPixel, uWide;
  varying float vSide, vWide, vX;
  varying vec3 vPlace;
  float line(int i) { return uLanded * texelFetch(uShare, ivec2(clamp(i, 0, 255), 0), 0).r; }
  void main() {
    int i = int(position.x);
    vec2 slope = normalize(vec2(28.0 / 255.0 * 2.0, line(i + 1) - line(i - 1)));
    vPlace = vec3(-14.0 + position.x * 28.0 / 255.0, line(i), FRONT + 0.04);
    float pixel = uPixel * length(vPlace - eye());
    vWide = max(0.012 * uWide, 0.75 * pixel) / pixel;
    vSide = position.y * (vWide + 1.0);
    vX = vPlace.x;
    vPlace.xy += vec2(-slope.y, slope.x) * vSide * pixel;
    gl_Position = onScreen(vPlace);
  }
`;
export const LINE_FRAGMENT = /* glsl */ `
  ${ROOM}
  uniform vec3 uColour;
  uniform float uOn;
  varying float vSide, vWide, vX;
  varying vec3 vPlace;
  void main() {
    float on = clamp(vWide - abs(vSide) + 0.5, 0.0, 1.0) * uOn * smoothstep(12.9, 11.5, abs(vX)) * smoothstep(0.02, 0.5, vPlace.y);
    gl_FragColor = vec4(inFloor(uColour * on, vPlace), 1.0);
  }
`;

/** The way one bead came, as a thread. It uses the same fall as the beads, so it cannot differ. */
export const THREAD_VERTEX = /* glsl */ `
  ${ROOM}
  ${OUT}
  ${FALLING}
  attribute float aChief;
  uniform float uPixel;
  varying float vSide, vAlong, vChief, vFade;
  varying vec3 vPlace;
  void main() {
    float all = landing(), t = position.x * all;
    vPlace = place(t);
    vec3 on = place(min(t + 0.004 * all, all)) - place(max(t - 0.004 * all, 0.0));
    vec3 V = normalize(eye() - vPlace);
    vec3 side = normalize(cross(on + vec3(0.0, -1e-5, 0.0), V));
    vChief = aChief;
    vAlong = t / aFall.y;
    vFade = aRest.w;
    float wide = aChief > 0.5 ? 1.7 : 0.8;
    vSide = position.y * (wide + 1.0);
    vPlace += side * vSide * uPixel * length(vPlace - eye());
    gl_Position = onScreen(vPlace);
  }
`;
export const THREAD_FRAGMENT = /* glsl */ `
  ${ROOM}
  uniform float uRun, uSeen;  // rows the bead has passed on its way down again, and how clear the threads are
  varying float vSide, vAlong, vChief, vFade;
  varying vec3 vPlace;
  void main() {
    float on = clamp((vChief > 0.5 ? 1.7 : 0.8) - abs(vSide) + 0.5, 0.0, 1.0) * uSeen;
    vec3 c;
    if (vChief > 0.5) c = vec3(1.0, 0.66, 0.26) * (1.1 + 2.0 * exp(-(uRun - vAlong) * 0.7)) * smoothstep(vAlong - 0.05, vAlong, uRun);
    else c = mix(uTint, vec3(0.55, 0.72, 1.0), 0.45) * (0.06 + 0.36 * vFade * vFade) * smoothstep(ROWS + 2.5, ROWS, vAlong) * smoothstep(ROWS - 4.0, ROWS + 4.0, uRun);
    gl_FragColor = vec4(inFloor(c * on, vPlace), 1.0);
  }
`;

/** Lamps far off in the dark, out of focus */
export const BOKEH_VERTEX = /* glsl */ `
  ${ROOM}
  ${OUT}
  attribute vec4 aDisc;
  varying vec2 vAt;
  varying vec3 vColour;
  void main() {
    vAt = position.xy;
    float chance = fract(aDisc.w * 7.31);
    vColour = (chance < 0.55 ? vec3(1.0, 0.50, 0.16) : uTint) * (0.4 + 0.6 * fract(aDisc.w * 3.7)) * 0.05;
    vec4 at = viewMatrix * vec4(aDisc.x, uFlip > 0.0 ? aDisc.y : 2.0 * FLOOR - aDisc.y, aDisc.z, 1.0);
    at.xy += position.xy * (0.25 + 0.9 * aDisc.w * aDisc.w);
    gl_Position = projectionMatrix * at;
  }
`;
export const BOKEH_FRAGMENT = /* glsl */ `
  ${ROOM}
  varying vec2 vAt;
  varying vec3 vColour;
  void main() {
    float r = length(vAt);
    float on = smoothstep(1.0, 0.94, r) * (0.65 + 0.35 * smoothstep(0.7, 0.95, r));
    gl_FragColor = vec4(vColour * on * uDim * (uFlip > 0.0 ? 1.0 : 0.3), 1.0);
  }
`;
