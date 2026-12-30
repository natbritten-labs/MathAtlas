import { GYROID_WAVES } from '@/lib/minimal-surfaces/gyroid';

const wave = Object.fromEntries(Object.entries(GYROID_WAVES).map(([k, v]) => [k, v.toFixed(9)]));

/**
 * Two lamps hang in each repeat of each labyrinth, at junctions half a repeat apart along the diagonals,
 * so that down a straight tunnel they form a row. Those of the other labyrinth are at minus these places.
 */
const LAMPS = /* glsl */ `
  const float PI = 3.14159265;
  const vec3 LAMP = vec3(2.35619449, 0.78539816, 5.49778714);
  const vec3 CANDLE = vec3(1.0, 0.71, 0.40);
  const vec3 MOON = vec3(0.34, 0.60, 1.0);
  uniform vec3 uLow, uHigh; // the labyrinth is cut off outside this box
  uniform vec4 uPlane;      // and where dot(p, xyz) is less than w
  // Where a ray enters and leaves the box
  vec2 box(vec3 o, vec3 d) {
    vec3 e = mix(d, vec3(1e-5), step(abs(d), vec3(1e-5)));
    vec3 a = (uLow - o) / e, b = (uHigh - o) / e;
    vec3 near = min(a, b), far = max(a, b);
    vec2 cut = vec2(max(near.x, max(near.y, near.z)), min(far.x, min(far.y, far.z)));
    float toward = dot(d, uPlane.xyz);
    if (abs(toward) < 1e-5) toward = 1e-5;
    float at = (uPlane.w - dot(o, uPlane.xyz)) / toward;
    if (toward > 0.0) cut.x = max(cut.x, at); else cut.y = min(cut.y, at);
    return cut;
  }
`;

/** The walls of the labyrinth, met ray by ray. The gyroid is where `gyroid` is zero, as in lib/minimal-surfaces/gyroid.ts. */
const LABYRINTH = /* glsl */ `
  uniform float uCone;
  #ifdef LITE
    #define SHADOW 9
  #else
    #define SHADOW 16
  #endif
  uniform sampler2D uFilm;      // the colours of a thin film, by how much farther light goes inside it
  uniform vec4 uHole;           // where a wall has been opened, and how wide
  uniform vec3 uTouch, uAlong, uAcross; // a point on a wall, and the two ways in which it bends most
  uniform float uArc, uBend;    // how far the lines through that point reach, and how sharply they bend

  // Within 0.02 of the true value, never changes faster than √3 per unit, and is quick to work out
  float near(vec3 p) { return dot(sin(p), cos(p.yzx)); }
  float gyroid(vec3 p, out vec3 g) {
    vec3 s = sin(p), c = cos(p);
    vec3 s2 = 2.0 * s * c, c2 = 1.0 - 2.0 * s * s;
    vec3 s3 = s * (3.0 - 4.0 * s * s), c3 = c * (4.0 * c * c - 3.0);
    vec3 s4 = 2.0 * s2 * c2, c4 = 1.0 - 2.0 * s2 * s2;
    g = c * c.yzx - s.zxy * s
      + 2.0 * ${wave.a} * (c * c3.yzx - 3.0 * s.zxy * s3 - 3.0 * c3 * c.yzx + s3.zxy * s)
      + 8.0 * ${wave.b} * c2 * s2.yzx * s2.zxy
      - 4.0 * ${wave.c} * (-3.0 * s3 * c2.yzx * s.zxy - 2.0 * c3.zxy * s2 * s.yzx + c3.yzx * c2.zxy * c
        - 2.0 * s2 * s3.yzx * c.zxy + 3.0 * c2.zxy * c3 * c.yzx - c2.yzx * s3.zxy * s)
      - 6.0 * ${wave.d} * (c3 * c3.yzx - s3.zxy * s3)
      - 4.0 * ${wave.e} * (-4.0 * s4 * s.yzx * c.zxy + c4.zxy * c * c.yzx - c4.yzx * s.zxy * s);
    return dot(s, c.yzx) + 2.0 * ${wave.a} * (dot(s, c3.yzx) - dot(s3, c.yzx))
      + 4.0 * ${wave.b} * s2.x * s2.y * s2.z
      - 4.0 * ${wave.c} * (dot(c3, c2.yzx * s.zxy) + dot(c2, s3.yzx * c.zxy))
      - 2.0 * ${wave.d} * dot(s3, c3.yzx) - 4.0 * ${wave.e} * dot(c4, s.yzx * c.zxy);
  }

  ${LAMPS}

  // How much of a lamp can be seen from p, with a soft edge
  float seen(vec3 p, vec3 to, float far, float side) {
    float open = 1.0, t = 0.05;
    for (int i = 0; i < SHADOW; i++) {
      float v = side * near(p + to * t);
      open = min(open, 9.0 * v / t);
      if (open < 0.01 || t > far) break;
      t += clamp(v * 0.7, 0.03, 0.6);
    }
    return smoothstep(0.0, 1.0, open);
  }

  // Lamplight on a surface that faces n. x: spread. y: mirrored towards the viewer, who is along r.
  vec2 lamplight(vec3 p, vec3 n, vec3 r, float side, float sharp, bool shadows) {
    vec2 sum = vec2(0.0);
    for (int i = 0; i < 2; i++) {
      vec3 off = side * LAMP + float(i) * PI - p;
      off -= 2.0 * PI * floor(off / (2.0 * PI) + 0.5);
      vec3 reach = cos(off * 0.5);
      reach *= reach;
      float w = reach.x * reach.y * reach.z, r2 = dot(off, off), far = sqrt(r2);
      vec3 to = off / far;
      float faces = dot(n, to);
      if (w < 0.002 || faces < 0.0) continue;
      if (shadows) w *= seen(p + n * 0.03, to, far, side);
      float gloss = max(dot(r, to), 0.0);
      sum += w * vec2(faces / (0.35 + 0.5 * r2), sharp * pow(gloss, 900.0 * sharp) + 0.03 * pow(gloss, 40.0));
    }
    return sum;
  }

  // Hair-fine gilded lines where evenly spaced parallel planes cut the wall: closer together near the eye,
  // so that they are always some pixels apart
  float gilding(vec3 p, vec3 n, vec3 d, float t) {
    const float LINES = 2.54647909; // per unit: sixteen for each repeat. A third of a step aside, they miss the flat points.
    vec3 slope = vec3(1.0, 0.0, 0.0) - n * n.x;
    float face = max(-dot(n, d), 0.05);
    float toward = dot(slope, normalize(d + n * face + 1e-5));
    float blur = 2.0 * uCone * t * LINES * sqrt(max(dot(slope, slope) + toward * toward * (1.0 / (face * face) - 1.0), 1e-6));
    float level = clamp(-log2(blur * 30.0), -1.0, 3.0);
    float sum = 0.0;
    for (int i = 0; i < 2; i++) {
      float many = exp2(floor(level) + float(i));
      float u = fract((p.x * LINES - 0.3333) * many + 0.5) - 0.5, w = max(0.002, 0.75 * blur * many);
      sum += exp(-u * u / (w * w)) * (i == 0 ? 1.0 - fract(level) : fract(level)) * smoothstep(0.35, 0.08, blur * many);
    }
    return sum;
  }

  // The light that leaves a wall at p towards a viewer who looks along d. n faces the viewer.
  // Seen from outside (rich = 1) the two labyrinths keep the full colours of their lamps.
  vec3 lit(vec3 p, vec3 n, vec3 d, float side, float t, float rich) {
    bool gold = side > 0.0;
    float face = clamp(-dot(n, d), 0.0, 1.0);
    // Nacre: layers about as thin as the film was, seen best at a slant
    vec3 tint = texture2D(uFilm, vec2((640.0 - 250.0 * face) / 3000.0, 0.5)).rgb;
    vec3 body = mix(vec3(1.0), 0.5 + 0.7 * tint, 0.35 * (1.0 - face) * (1.0 - face));
    // The hollows are darker
    float hollow = clamp(side * near(p + n * 0.25) / 0.42, 0.0, 1.0) * clamp(side * near(p + n * 0.8) / 1.15, 0.0, 1.0);
    // A highlight smaller than a pixel would sparkle, so it spreads
    float blur = 45.0 * uCone * t / max(face, 0.03);
    vec2 light = lamplight(p, n, reflect(d, n), side, 1.0 / (1.0 + blur * blur), true);
    float key = light.x * mix(5.8, 6.0, rich) * (0.35 + 0.65 * hollow);
    key *= key / (key + 0.40);
    key = mix(0.96, 1.08, rich) * (1.0 - exp(-1.2 * key)); // never burnt out
    // Fully lit it is ivory or pearl, half lit it takes the colour of the lamp, and the shade is blue-black
    vec3 own = gold ? CANDLE : MOON;
    vec3 full = mix(gold ? vec3(1.0, 0.87, 0.70) : vec3(0.68, 0.83, 1.0), mix(own, vec3(1.0), 0.30), rich);
    vec3 dusk = mix(gold ? vec3(0.62, 0.50, 0.62) : vec3(0.16, 0.34, 1.0), own * own, rich);
    vec3 half_ = mix(gold ? vec3(1.0, 0.77, 0.54) : vec3(0.30, 0.56, 1.0), own, rich);
    vec3 shade = mix(gold ? vec3(0.13, 0.25, 0.90) : vec3(0.10, 0.22, 0.95), own * own * own, 0.6 * rich);
    vec3 c = body * mix(mix(dusk, half_, smoothstep(0.0, 0.22, key)), full, smoothstep(0.18, 0.75, key)) * key;
    c += body * shade * (0.014 + 0.060 * hollow * (0.55 + 0.45 * n.y));
    // Porcelain: small hard reflections of the lamps, and a sheen along every curve that turns away
    float edge = pow(1.0 - face, 3.0);
    c += mix(full, vec3(1.0), 0.5) * light.y * 8.0 + mix(shade, full, 0.25) * edge * 0.14 * (1.0 - 0.6 * rich);
    // Thin edges let through the light of the other labyrinth
    vec3 other = gold ? vec3(0.10, 0.34, 1.0) : vec3(1.0, 0.50, 0.14);
    #ifdef LITE
      float through = 0.12;
    #else
      float through = lamplight(p, -n, -n, -side, 0.0, true).x;
    #endif
    c += other * (edge * edge * (0.08 + 2.2 * through) + 0.5 * through * through / (1.0 + 40.0 * light.x)) * (1.0 - 0.75 * rich);
    // The gilding catches the light
    c += (gold ? vec3(1.0, 0.74, 0.40) : vec3(0.70, 0.86, 1.0)) * gilding(p, n, d, t) * (0.05 + 0.30 * key + 3.0 * light.y);
    return c;
  }

  vec3 surface(vec3 o, vec3 d, float t, float side, float face) {
    vec3 p = o + d * t, g;
    // Settle on the true surface
    float v = gyroid(p, g);
    p -= g * v / max(dot(g, g), 0.2);
    gyroid(p, g);
    vec3 n = side * normalize(g);
    float turned = dot(n, d);
    if (turned > -0.02) n = normalize(n - d * (turned + 0.02));
    vec3 c = lit(p, n, d, side, t, smoothstep(0.0, 5.0, face));
    // Two lines through a touched point
    vec3 off = p - uTouch;
    if (uArc > 0.0 && dot(off, off) < 4.0) {
      float w = 0.010 + 1.2 * uCone * t;
      vec2 a = vec2(dot(off, uAlong), dot(off, uAcross));
      vec2 line = exp(-a.yx * a.yx / (w * w)) * smoothstep(uArc, uArc - 0.25, abs(a));
      // Only on this part of the wall, not where it folds back
      float height = dot(off, cross(uAlong, uAcross)) - 0.5 * uBend * (a.x * a.x - a.y * a.y);
      line *= smoothstep(0.40, 0.25, abs(height));
      c += line.x * vec3(1.0, 0.62, 0.22) * 2.6 + line.y * vec3(0.35, 0.65, 1.0) * 2.6;
    }
    // A bright lip round an opening
    if (uHole.w > 0.0) {
      float lip = (distance(p, uHole.xyz) - uHole.w) / (0.02 + 1.2 * uCone * t);
      c += vec3(1.0, 0.92, 0.82) * 1.6 * exp(-lip * lip);
    }
    return c;
  }

  // The nearest walls are a little darker, and in the distance daylight seems to wait
  vec3 deep(vec3 c, float side, float t, float face) {
    float in1 = t - face;
    c *= mix(mix(vec3(0.42, 0.46, 0.60), vec3(1.0), smoothstep(0.8, 5.0, in1)), vec3(1.0), smoothstep(0.0, 4.0, face));
    vec3 far = side > 0.0 ? vec3(0.62, 0.72, 0.95) : vec3(0.55, 0.70, 1.0);
    return mix(far * 0.62, c, exp(-in1 * in1 * in1 / 30000.0));
  }

  vec3 labyrinth(vec3 o, vec3 d, float t, vec3 empty) {
    vec2 cut = box(o, d);
    if (cut.x > cut.y || cut.y < 0.0) return empty;
    float face = max(cut.x, 0.0); // how far outside the block the eye is
    t = max(t, cut.x);
    float side = near(o + d * t) < 0.0 ? -1.0 : 1.0;
    float grazed = 1.0, grazedAt = 0.0, grazedSide = side; // the closest miss, for a soft edge
    float rim = 0.0;
    if (cut.x > 0.0) {
      // The sawn edge of the wall
      vec3 h = o + d * t, gap = min(abs(h - uLow), abs(h - uHigh));
      float level = abs(dot(h, uPlane.xyz) - uPlane.w);
      float square = gap.x < min(gap.y, gap.z) ? abs(d.x) : gap.y < gap.z ? abs(d.y) : abs(d.z);
      if (level < min(gap.x, min(gap.y, gap.z))) square = abs(dot(d, uPlane.xyz));
      float w = 0.025 + 1.6 * uCone * t / max(square, 0.05); // a face seen at a slant has long pixels
      float e = near(o + d * t) / (1.45 * w);
      rim = exp(-e * e * 1.5) * min(1.0, 0.09 / w);
    }
    bool hit = true;
    for (int i = 0; i < 120; i++) {
      vec3 p = o + d * t;
      float v = side * near(p);
      float wide = max(uCone * t, 0.0008);
      if (t > cut.y) { hit = false; break; }
      if (v < 0.35 * wide) {
        if (uHole.w > 0.0 && distance(p, uHole.xyz) < uHole.w) {
          t += 0.03 + wide;
          side = near(o + d * t) < 0.0 ? -1.0 : 1.0;
          continue;
        }
        break;
      }
      float miss = v / (1.45 * wide);
      if (miss < grazed && t > face + 0.02 && !(uHole.w > 0.0 && distance(p, uHole.xyz) < uHole.w + 0.05)) { grazed = miss; grazedAt = t; grazedSide = side; }
      t += max(v * 0.62, 0.4 * wide);
      if (t - face > 75.0) { hit = false; break; }
    }
    vec3 c = empty;
    if (hit) c = deep(surface(o, d, t, side, face), side, t, face);
    else if (t <= cut.y) c = deep(c, side, 75.0, 0.0);
    if (grazed < 1.0 && t > grazedAt + 12.0 * uCone * t) {
      vec3 edge = deep(surface(o, d, grazedAt, grazedSide, face), grazedSide, grazedAt, face);
      c = mix(edge, c, clamp(0.5 + 0.5 * grazed, 0.0, 1.0));
    }
    return mix(c, vec3(1.0, 0.93, 0.84) * 0.75, rim);
  }
`;

const HEAD = /* glsl */ `
  precision highp float;
  precision highp int;
  varying vec2 vScreen;
  // The dark round everything, a little lighter in the middle
  vec3 dark() { return vec3(0.006, 0.008, 0.017) * exp(-1.2 * dot(vScreen, vScreen)); }
  // Darker behind the words
  float hush() {
    vec2 q = (vScreen - vec2(0.0, 0.68)) / vec2(1.15, 0.36);
    return 1.0 - 0.70 * exp(-dot(q, q) * 1.3);
  }
  uniform mat3 uTurn;
  uniform vec3 uEye;
  uniform float uTan, uShift, uShow;
`;

export const LABYRINTH_FRAGMENT = /* glsl */ `
  ${HEAD}
  ${LABYRINTH}
  void main() {
    vec3 d = uTurn * normalize(vec3(vScreen.x * uTan, (vScreen.y + uShift) * uTan, -1.0));
    gl_FragColor = vec4(min(labyrinth(uEye, d, 0.05, dark()), vec3(8.0)) * hush() * uShow, 1.0);
  }
`;

/**
 * The two rings and their film, in a dark studio. Here the rings have radius 1 and stand at x = ±uHalf.
 * Once the film has snapped, the labyrinth can be seen through the nearer ring.
 */
export const STUDIO_FRAGMENT = /* glsl */ `
  ${HEAD}
  ${LABYRINTH}
  uniform vec3 uRingAt;   // the middle of the nearer ring, in the labyrinth
  uniform mat3 uRingTurn; // from the studio's directions to the labyrinth's
  uniform float uRingSize;
  uniform float uHalf, uWaist, uDrain, uOpen, uAge;
  uniform vec2 uFunnel;   // once snapped: how deep each film still is, and how blunt. x is ignored until uSnapped.
  uniform float uSnapped;
  uniform float uDoor, uRings; // how wide the labyrinth has grown out of the ring, and how much of the rings is left

  float hash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float noise(vec3 x) {
    vec3 i = floor(x), f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
      mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
  }

  // The studio's lights, as the film and the rings reflect them
  vec3 studio(vec3 d) {
    float a = atan(d.z, d.x);
    float up = d.y;
    vec3 c = vec3(0.9, 0.95, 1.0) * (0.10 + 0.40 * smoothstep(-0.3, 0.9, up));
    c += vec3(1.0, 0.97, 0.92) * 1.5 * smoothstep(0.35, 0.75, cos(a * 2.0 - 1.1)) * smoothstep(-0.55, -0.2, up) * smoothstep(0.85, 0.55, up);
    c += vec3(1.0, 0.80, 0.58) * 0.5 * smoothstep(-0.2, -0.9, up);
    return c;
  }

  // Zero on the film. Between the rings while it is whole, and a shallow funnel on each ring after.
  float film(vec3 p) {
    float r = length(p.yz);
    if (uSnapped < 0.5) return r - uWaist * cosh(p.x * acosh(1.0 / uWaist) / uHalf);
    float b = uFunnel.y * uFunnel.y;
    return uHalf - abs(p.x) - uFunnel.x * log((1.0 + b) / (r * r + b)) / log((1.0 + b) / b);
  }
  float rings(vec3 p) { return length(vec2(length(p.yz) - 1.0, abs(p.x) - uHalf)) - 0.013; }

  // Nanometres: thicker towards the bottom, and thinner as time goes on
  float thickness(vec3 p) {
    vec3 q = p * vec3(1.7, 1.2, 1.7) + vec3(0.0, -0.10 * uAge, 0.0);
    q += 0.35 * vec3(noise(q * 1.6 + 3.0), noise(q * 1.6 + 7.0), noise(q * 1.6 + 11.0));
    float swirl = noise(q * 1.5) - 0.5 + 0.35 * (noise(q * 4.5) - 0.5);
    float low = 0.5 - 0.5 * p.y;
    return max(0.0, mix(1150.0, 420.0, uDrain) * pow(max(low, 0.0), 1.15) + 60.0 * (1.0 - uDrain) + swirl * (15.0 + 220.0 * low) * mix(1.0, 0.6, uDrain));
  }

  vec4 filmLight(vec3 p, vec3 d) {
    const float E = 0.002;
    float m = film(p);
    vec3 n = normalize(vec3(film(p + vec3(E, 0, 0)), film(p + vec3(0, E, 0)), film(p + vec3(0, 0, E))) - m);
    if (dot(n, d) > 0.0) n = -n;
    float face = clamp(-dot(n, d), 0.0, 1.0);
    float inside = sqrt(1.0 - (1.0 - face * face) / 1.77);
    vec3 tint = texture2D(uFilm, vec2(2.0 * 1.33 * thickness(p) * inside / 3000.0, 0.5)).rgb;
    float mirror = 0.045 + 0.95 * pow(1.0 - face, 5.0);
    vec3 shine = tint * studio(reflect(d, n)) * mirror * 3.6 * (1.0 - 0.65 * uOpen);
    // Bright parts keep their colour instead of burning out
    shine /= 1.0 + 0.75 * max(shine.r, max(shine.g, shine.b));
    return vec4(shine, clamp(2.0 * mirror * max(tint.r, max(tint.g, tint.b)) * (1.0 - 0.5 * uOpen), 0.0, 0.92));
  }

  void main() {
    vec3 d = uTurn * normalize(vec3(vScreen.x * uTan, (vScreen.y + uShift) * uTan, -1.0));
    vec3 o = (uEye - uRingAt) * uRingTurn / uRingSize + vec3(uHalf, 0.0, 0.0);
    vec3 e = d * uRingTurn;
    vec3 c = vec3(0.0);
    float left = 1.0;
    vec3 back = dark();
    float b = dot(o, e), reach = b * b - dot(o, o) + 1.0 + uHalf * uHalf + 0.08;
    float door = (uHalf - o.x) / e.x; // where the ray crosses the nearer ring's plane
    vec3 at = o + e * door;
    bool through = e.x < 0.0 && door > 0.0 && dot(at.yz, at.yz) < uDoor * uDoor;
    vec3 seen = vec3(0.0);
    if (through && uOpen > 0.0) seen = labyrinth(uEye, d, 0.05, back);
    if (uRings <= 0.0) { c = through ? seen : back; left = 0.0; }
    else if (reach > 0.0) {
      float t = max(-b - sqrt(reach), 0.0), end = -b + sqrt(reach);
      float was = film(o + e * t), from = t;
      float ringDone = -1.0;
      bool opened = false;
      for (int i = 0; i < 120; i++) {
        if (t > end || left < 0.02) break;
        vec3 p = o + e * t;
        float now = film(p);
        if (was * now < 0.0) {
          float s0 = from, s1 = t, f0 = was;
          for (int k = 0; k < 7; k++) {
            float mid = 0.5 * (s0 + s1), f = film(o + e * mid);
            if (f * f0 > 0.0) { s0 = mid; f0 = f; } else s1 = mid;
          }
          vec3 h = o + e * s1;
          if (dot(h.yz, h.yz) < 1.0) {
            vec4 got = filmLight(h, e);
            c += left * got.rgb * uRings;
            left *= 1.0 - got.a * uRings;
          }
        }
        if (through && !opened && uOpen > 0.0 && (t > door || uDoor > 1.0)) {
          opened = true;
          c += left * uOpen * seen;
          left *= 1.0 - uOpen;
        }
        float ring = rings(p);
        float wide = uCone * t;
        if (ring < 2.0 * wide && t > ringDone) {
          // Find how deep the ray goes into the ring, or how closely it misses, and cover that much of the pixel
          float s0 = t - 0.01, s1 = t + 0.08;
          for (int k = 0; k < 14; k++) {
            float m0 = mix(s0, s1, 0.382), m1 = mix(s0, s1, 0.618);
            if (rings(o + e * m0) < rings(o + e * m1)) s1 = m1; else s0 = m0;
          }
          float middle = 0.5 * (s0 + s1), deep = rings(o + e * middle);
          float cover = clamp(0.5 - 0.5 * deep / wide, 0.0, 1.0) * uRings;
          if (cover > 0.0) {
            float across = clamp((0.013 + deep) / 0.013, 0.0, 1.0);
            vec3 h = o + e * (middle - 0.013 * sqrt(1.0 - across * across));
            vec3 n = normalize(h - vec3(sign(h.x) * uHalf, normalize(h.yz)));
            float f = pow(1.0 - max(-dot(n, e), 0.0), 3.0);
            c += left * cover * vec3(1.0, 0.90, 0.78) * (studio(reflect(e, n)) * (0.35 + 0.6 * f) + 0.015);
            left *= 1.0 - cover;
          }
          ringDone = middle + 0.05;
        }
        was = now;
        from = t;
        t += clamp(min(abs(now) * 0.45 + 0.004, t > ringDone ? ring * 0.8 : 0.02), 0.3 * wide, 0.09);
      }
    }
    // Grown past the ring, it is seen beside the ring too
    if (through && uDoor > 1.0) c += left * seen; else c += left * back;
    gl_FragColor = vec4(min(c, vec3(8.0)) * hush() * uShow, 1.0);
  }
`;

/** The lamps themselves, as points. Each one looks for walls between it and the eye. */
export const LAMP_VERTEX = /* glsl */ `
  uniform mat3 uTurn;
  uniform vec3 uEye, uCell;
  uniform float uTan, uShift, uAspect, uCone, uShow, uLamps;
  varying vec3 vColour;
  ${LAMPS}
  void main() {
    int which = gl_VertexID % 4;
    float side = which < 2 ? 1.0 : -1.0;
    vec3 at = (uCell + position) * 2.0 * PI + side * LAMP + float(which % 2) * PI;
    vec3 way = at - uEye;
    float far = length(way);
    vec3 v = way * uTurn, d = way / far;
    vec2 cut = box(uEye, d);
    float outside = max(cut.x, 0.0);
    gl_PointSize = 1.0;
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    float bright = exp(-0.05 * (far - outside)) * smoothstep(0.4, 2.0, far) * uShow * uLamps;
    if (v.z > -0.1 || far > cut.y || far < outside || bright < 0.02) return;
    float t = outside + 0.02, open = 1.0;
    for (int i = 0; i < 60; i++) {
      float value = side * dot(sin(uEye + d * t), cos((uEye + d * t).yzx));
      open = min(open, value * 22.0);
      if (open <= 0.0) return;
      t += max(value * 0.6, 0.02);
      if (t > far) break;
    }
    vColour = mix(side > 0.0 ? CANDLE : MOON, vec3(1.0), 0.25) * bright * open;
    // Always a fine point; only its halo grows as it comes near
    gl_PointSize = clamp(0.35 / (uCone * far), 14.0, 90.0);
    gl_Position = vec4(v.x / (-v.z * uTan * uAspect), v.y / (-v.z * uTan) - uShift, 0.0, 1.0);
  }
`;
export const LAMP_FRAGMENT = /* glsl */ `
  varying vec3 vColour;
  void main() {
    float r = length(gl_PointCoord - 0.5) * 2.0;
    float px = fwidth(gl_PointCoord.x) * 2.0; // one pixel
    float core = max(0.045, 1.1 * px);
    float edge = max(1.0 - r, 0.0);
    float halo = edge * edge * edge * 0.030 / (r * r + 0.03);
    gl_FragColor = vec4(vColour * (halo + 7.0 * exp(-r * r / (core * core))) + 3.0 * vColour.g * exp(-r * r * 2.5 / (core * core)), 1.0);
  }
`;

/** Puts the finished picture on the screen and smooths its edges, after Timothy Lottes's FXAA */
export const SMOOTH_FRAGMENT = /* glsl */ `
  varying vec2 vScreen;
  uniform sampler2D uPicture;
  uniform vec2 uTexel;
  uniform float uAspect;
  float tone(vec3 c) { float l = dot(c, vec3(0.3, 0.59, 0.11)); return sqrt(l / (1.0 + l)); }
  void main() {
    vec2 uv = vec2(vScreen.x / uAspect, vScreen.y) * 0.5 + 0.5;
    // Four samples, because the picture is finer than the screen
    vec2 half_ = 0.4 * uTexel, turned = vec2(half_.x, -half_.y);
    vec3 middle = 0.25 * (texture2D(uPicture, uv + half_).rgb + texture2D(uPicture, uv - half_).rgb + texture2D(uPicture, uv + turned).rgb + texture2D(uPicture, uv - turned).rgb);
    float a = tone(texture2D(uPicture, uv + vec2(-1.0, 1.0) * uTexel).rgb), b = tone(texture2D(uPicture, uv + uTexel).rgb);
    float c = tone(texture2D(uPicture, uv - uTexel).rgb), d = tone(texture2D(uPicture, uv + vec2(1.0, -1.0) * uTexel).rgb), m = tone(middle);
    float low = min(m, min(min(a, b), min(c, d))), high = max(m, max(max(a, b), max(c, d)));
    if (high - low < max(0.012, high * 0.06)) { gl_FragColor = vec4(middle, 1.0); return; }
    // Average along the edge
    vec2 way = vec2((c + d) - (a + b), (a + c) - (b + d));
    way *= vec2(1.0, 1.0) / (min(abs(way.x), abs(way.y)) + max((a + b + c + d) * 0.03, 0.008));
    way = clamp(way, -8.0, 8.0) * uTexel;
    vec3 inner = 0.5 * (texture2D(uPicture, uv - way / 6.0).rgb + texture2D(uPicture, uv + way / 6.0).rgb);
    vec3 outer = 0.5 * inner + 0.25 * (texture2D(uPicture, uv - way * 0.5).rgb + texture2D(uPicture, uv + way * 0.5).rgb);
    float o = tone(outer);
    gl_FragColor = vec4(o < low || o > high ? inner : outer, 1.0);
  }
`;
