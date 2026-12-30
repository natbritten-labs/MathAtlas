import { SLOTS } from '@/lib/complex/ink';

/**
 * Ink on water, seen from straight above. There is one fixed marbled pattern on the plane of all values w, and every
 * point z of the tray shows the ink found at w = f(z). The pattern is laid out in ln w, where a turn round 0 is a
 * step of 24 cells sideways, so it looks alike at every size and never runs out near a zero or a pole.
 *
 * Every edge is softened by its true width on the screen. `J` carries that width along: how the place in the pattern
 * changes from one pixel to the next, through f and through every stroke of the comb.
 */
export const BANDS = 22;

export const INK_FRAGMENT = /* glsl */ `
  varying vec2 vScreen;
  uniform vec2 uZeros[${SLOTS}];
  uniform vec2 uPoles[${SLOTS}];
  uniform vec2 uGain;
  uniform vec3 uPull;    // strength, and where
  uniform vec3 uView;    // the middle of the screen, and half its height
  uniform float uPixel;  // one pixel, in units of z
  uniform float uClock, uShow;
  uniform float uSpread; // how far the first ink has spread, as ln of its radius
  uniform float uComb, uDrops;
  uniform vec3 uRings[4]; // where the water was touched, and how long ago
  uniform vec4 uLoop;     // a circle to look at: middle, radius, brightness
  uniform float uBead;    // how far round it a bead has gone
  uniform vec2 uTitle;    // half width and depth of the quiet place for the words

  const float TURN = 24.0;
  const float UNIT = TURN / 6.2831853;
  const int BANDS = ${BANDS};

  float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  vec2 cdiv(vec2 a, vec2 b) { return vec2(a.x * b.x + a.y * b.y, a.y * b.x - a.x * b.y) / max(dot(b, b), 1e-12); }

  // The inks: how thick each ring of a period is, and its colour in each of four kinds of period. Alpha 0 is water.
  uniform float uWide[BANDS];
  uniform vec4 uInk[BANDS * 4];
  uniform float uPeriod;
  uniform vec4 uDrop[36];

  int kind(float n) {
    return n < 0.0 ? (mod(n, 2.0) < 0.5 ? 0 : 1) : (mod(n, 2.0) < 0.5 ? 2 : 3);
  }
  // All the ink between two depths of the stack; how near the closest edge is, how thick the ring there, and on which side the edge lies
  vec4 inks(float s, float h, out float edge, out float ring, out float side) {
    h = max(h, 1e-5);
    float a = (s - h) / uPeriod, b = (s + h) / uPeriod, na = floor(a), nb = floor(b);
    float fa = (a - na) * uPeriod, fb = (b - nb) * uPeriod, m = fract(s / uPeriod) * uPeriod;
    int ka = kind(na), kb = kind(nb);
    vec4 wholeA = vec4(0), wholeB = vec4(0), below = vec4(0), above = vec4(0);
    float at = 0.0;
    edge = 1e3;
    ring = side = 1.0;
    for (int i = 0; i < BANDS; i++) {
      float wide = uWide[i];
      vec4 A = uInk[ka * BANDS + i], B = uInk[kb * BANDS + i];
      wholeA += A * wide;
      wholeB += B * wide;
      below += A * clamp(fa - at, 0.0, wide);
      above += B * clamp(fb - at, 0.0, wide);
      if (m >= at && m < at + wide) { ring = wide; edge = min(m - at, at + wide - m); side = m - at < edge + 1e-6 ? -1.0 : 1.0; }
      at += wide;
    }
    return (nb > na ? wholeA + wholeB * (nb - na - 1.0) + above - below : above - below) / (2.0 * h);
  }

  // A drop of radius r falling at c pushes the ink round it aside, but leaves everything beyond R where it was.
  // Returns where the ink at p was before. Inside the drop it returns p itself.
  float drop(inout vec2 p, inout mat2 J, vec2 c, float r, float R) {
    vec2 d = p - c;
    float x = dot(d, d), r2 = r * r, R2 = R * R;
    if (x < r2 || x >= R2 || r <= 0.0) return sqrt(x);
    float left = 1.0 - (x - r2) / (R2 - r2);
    float y = max(x - r2 * left * left, 1e-9);
    float k = sqrt(y / x);
    float dy = 1.0 + 2.0 * r2 * left / (R2 - r2);
    float dk = 0.5 * (dy / y - 1.0 / x) * k; // by x
    vec2 grad = 2.0 * (d * J) * dk;
    J = J * k + outerProduct(d, grad);
    p = c + d * k;
    return sqrt(x);
  }

  void main() {
    vec2 z = uView.xy + vScreen * uView.z;

    // ---- the function
    vec2 l = uGain, g = vec2(0); // ln f and f'/f
    for (int i = 0; i < ${SLOTS}; i++) {
      vec2 a = z - uZeros[i], b = z - uPoles[i];
      float aa = max(dot(a, a), 1e-12), bb = max(dot(b, b), 1e-12);
      l.x += 0.5 * (log(aa / (1.0 + dot(uZeros[i], uZeros[i]))) - log(bb / (1.0 + dot(uPoles[i], uPoles[i]))));
      l.y += atan(a.y, a.x) - atan(b.y, b.x);
      g += vec2(a.x, -a.y) / aa - vec2(b.x, -b.y) / bb;
    }
    if (uPull.x != 0.0) {
      vec2 d = cdiv(vec2(1, 0), z - uPull.yz);
      l += uPull.x * d;
      g -= uPull.x * vec2(d.x * d.x - d.y * d.y, 2.0 * d.x * d.y);
    }
    float grow = length(g) * uPixel * UNIT; // cells to a pixel
    vec2 q = l * UNIT;
    mat2 J = mat2(g.x, g.y, -g.y, g.x) * uPixel * UNIT;
    vec2 p = q; // where the ink here lay before the strokes that made the pattern

    // ---- small round drops, which fell last
    vec4 dropInk = vec4(0);
    float dropShade = 1.0;
    {
      vec2 cell = vec2(floor(p.x / 2.0), 0.0);
      float shift = mod(cell.x, 2.0);
      cell.y = floor((p.y - shift) / 2.0);
      vec2 id = vec2(cell.x, mod(cell.y, TURN / 2.0));
      float luck = hash(id + 7.3);
      float r = (0.20 + 0.50 * hash(id + 1.7) * hash(id + 8.2)) * step(0.42, luck) * uDrops;
      vec2 c = cell * 2.0 + vec2(1.0, 1.0 + shift) + (vec2(hash(id + 3.1), hash(id + 5.9)) - 0.5) * 0.44;
      if (r > 0.0) {
        float far = drop(p, J, c, r, 0.78);
        float px = max(grow, 1e-6);
        float cover = clamp((r - far) / px + 0.5, 0.0, 1.0);
        if (cover > 0.0) {
          // Several inks let fall one inside another
          int k = l.x > 0.0 ? 0 : 2;
          if (luck > 0.8) k += 1;
          vec2 from = q - c;
          float petals = 5.0 + floor(hash(id + 9.1) * 4.0);
          vec4 body = vec4(0);
          float th = atan(from.y, from.x), x = far / r;
          x *= 1.0 + 0.62 * x * (1.0 - x) * cos(petals * th + 6.28 * luck); // pricked out into petals
          float h = 0.6 * px / r, at = 0.0, near = 1.0;
          for (int i = 0; i < 9; i++) {
            float wide = i == 0 ? 0.17 : i == 1 ? 0.045 : i == 2 ? 0.19 : i == 3 ? 0.03 : i == 4 ? 0.09 : i == 5 ? 0.03 : i == 6 ? 0.25 : i == 7 ? 0.03 : 0.165;
            vec3 ink = uDrop[k * 9 + i].rgb;
            body += vec4(ink, 1.0) * max(0.0, min(x + h, at + wide) - max(x - h, at));
            near = min(near, abs(x - at - wide));
            at += wide;
          }
          vec3 seen = body.rgb / max(body.a, 1e-5);
          seen *= 1.0 - 0.45 * exp(-near / max(1.3 * px / r, 0.022));
          dropInk = vec4(seen, cover);
        }
        dropShade = 1.0 - 0.55 * exp(-abs(far - r) / max(1.4 * px, 0.03));
      }
    }

    // ---- the strokes, last one first. Each slides the ink along one direction by an amount that depends on the other,
    // which moves it about without thinning it. All of them repeat after a whole turn.
    #define ALONG(by, slope) { p.x += (by); J[0].x += (slope) * J[0].y; J[1].x += (slope) * J[1].y; }
    #define ROUND(by, slope) { p.y += (by); J[0].y += (slope) * J[0].x; J[1].y += (slope) * J[1].x; }
    const float FULL = 6.2831853;
    float w;
    // a slow stir
    w = FULL / 9.7; ROUND(uComb * 0.55 * sin(p.x * w + 1.0), uComb * 0.55 * w * cos(p.x * w + 1.0));
    w = FULL * 2.0 / TURN; ALONG(uComb * 0.55 * sin(p.y * w + 0.6), uComb * 0.55 * w * cos(p.y * w + 0.6));
    // a fine rake, six teeth to a petal, stronger in some places than in others
    {
      float t = (fract(p.y * 3.0) - 0.5) / 3.0, e = sqrt(t * t + 0.0012);
      float k = uComb * 0.17;
      float y = exp(-e / 0.075);
      ALONG(k * y, -k * y * t / (e * 0.075));
    }
    // the comb, drawn outwards between the petals and inwards along the middle of each
    {
      float t = (fract(p.y / 2.0) - 0.5) * 2.0, e = sqrt(t * t + 0.006);
      float u = fract(p.y / 2.0 + 0.5) - 0.5; u *= 2.0;
      float v = sqrt(u * u + 0.05);
      float y = exp(-e / 0.24), x = exp(-v / 0.55);
      ALONG(uComb * (2.1 * y - 1.15 * x), uComb * (-2.1 * y * t / (e * 0.24) + 1.15 * x * u / (v * 0.55)));
    }
    w = FULL / 4.3; ROUND(uComb * 0.22 * sin(p.x * w), uComb * 0.22 * w * cos(p.x * w));
    w = FULL * 5.0 / TURN; ALONG(uComb * 0.24 * sin(p.y * w), uComb * 0.24 * w * cos(p.y * w));
    // even still water carries a ring a little out of true
    w = FULL * 3.0 / TURN; ALONG(0.10 * sin(p.y * w), 0.10 * w * cos(p.y * w));

    // ---- the ink
    float across = length(vec2(J[0].x, J[1].x)); // depth of ink to a pixel
    float edge, ring, side;
    vec4 ink = inks(p.x - uSpread * UNIT, 0.62 * across, edge, ring, side);
    float fine = clamp(0.30 / max(across, 1e-6) - 0.5, 0.0, 1.0); // 0 where the lines are too fine to tell apart
    // Pigment gathers at the edge of a ring as it settles, and lies thinner in the middle
    float pool = exp(-edge / max(0.035, 1.1 * across));
    float thin = smoothstep(0.0, 0.5, edge) * smoothstep(0.2, 0.6, ring);
    ink.rgb *= mix(1.0, (1.0 - 0.55 * pool) * (1.0 + 0.55 * thin), fine);
    // The film of ink has a rounded edge, which catches the light on one side
    vec2 tilt = side * vec2(J[0].x, J[1].x) / max(across, 1e-6);
    ink.rgb *= 1.0 + 0.60 * fine * dot(tilt, vec2(0.75, 0.66)) * exp(-edge / max(0.045, 1.5 * across))
      * (1.0 - 2.0 * edge / ring) * smoothstep(0.7, 2.5, ring / max(across, 1e-6));
    // Grains that belong to the ink and stay a few pixels wide
    float octave = log2(max(grow, 1e-6)) + 1.3, o = floor(octave);
    vec2 grainAt = vec2(q.x, mod(q.y, TURN));
    float grains = mix(noise(grainAt * exp2(-o)), noise(grainAt * exp2(-o - 1.0)), octave - o);
    vec2 turnAt = vec2(cos(q.y * FULL / TURN), sin(q.y * FULL / TURN));
    float cloud = 0.6 * noise(vec2(q.x * 1.6, 0.0) + turnAt * 7.0) + 0.4 * noise(vec2(q.x * 4.1, 9.0) + turnAt * 19.0);
    ink.rgb *= 0.50 + 0.22 * grains + 1.15 * cloud * cloud;
    // Specks, where the ink has drawn back from the water, and droplets that splashed
    {
      vec2 at = vec2(p.x, p.y) * 4.0, cell = floor(at);
      vec2 id = vec2(cell.x, mod(cell.y, TURN * 4.0));
      float luck = hash(id + 11.0);
      vec2 d = (at - cell - 0.5 - (vec2(hash(id + 2.0), hash(id + 6.0)) - 0.5) * 0.6) / 4.0;
      float spread = length(d * J) / max(length(d), 1e-5);
      float r = 0.02 + 0.045 * hash(id + 4.0);
      float is = clamp((r - length(d)) / max(spread, 1e-6) + 0.5, 0.0, 1.0) * step(0.62, luck) * uComb * clamp(0.09 / max(spread, 1e-6) - 0.5, 0.0, 1.0);
      ink = mix(ink, luck > 0.86 ? vec4(0.62, 0.50, 0.32, 1.0) * 0.8 : vec4(0), is * step(0.16, ring) * smoothstep(0.02, 0.08, edge));
    }
    ink *= dropShade;
    ink = mix(ink, vec4(dropInk.rgb * (0.80 + 0.22 * grains + 0.2 * cloud), 1.0), dropInk.a);

    // The first ink spreads from the middle
    float open = uSpread < -0.001 ? clamp((uSpread + 1.72 - p.x / UNIT) * UNIT / max(across, 1e-6) + 0.5, 0.0, 1.0) : 1.0;
    ink *= open;

    // ---- the water under it, and its wet surface
    vec2 slope = vec2(0);
    for (int i = 0; i < 4; i++) {
      float age = uRings[i].z;
      if (age < 0.0 || age > 6.0) continue;
      vec2 d = z - uRings[i].xy;
      float r = length(d), x = r - 0.55 * age;
      slope += d / max(r, 0.02) * sin(x * 34.0) * exp(-x * x * 26.0 - age * 0.75) * smoothstep(0.0, 0.2, age) * 0.7;
    }
    vec2 s = z * 1.1;
    slope += 0.10 * vec2(cos(s.x * 2.1 + s.y * 1.3 + uClock * 0.5) + 0.6 * cos(s.x * 4.3 - s.y * 2.9 - uClock * 0.7),
                         cos(s.y * 2.4 - s.x * 0.9 - uClock * 0.43) + 0.6 * cos(s.y * 4.7 + s.x * 2.2 + uClock * 0.61));
    vec3 water = vec3(0.0022, 0.0058, 0.0125);
    // Daylight falls in from the right, and the waves tilt it
    vec2 lamp = (vScreen - vec2(0.45, 0.0)) * vec2(0.62, 0.8);
    float light = 0.52 + 0.72 * exp(-dot(lamp, lamp) * 0.9) + 0.75 * slope.x + 0.5 * slope.y;
    vec3 c = water * (1.0 - ink.a) + ink.rgb * max(light, 0.0);

    // ---- gold leaf: the line where f is a positive number. And the pale line where f has size 1.
    float px = max(length(g) * uPixel, 1e-7);
    float v = abs(mod(l.y + 3.14159265, 6.2831853) - 3.14159265) / px;
    float circle = abs(l.x) / px;
    float still = clamp(0.25 / (px * UNIT) , 0.0, 1.0);
    float lineW = clamp(0.0028 / uPixel, 1.0, 2.2);
    float gold = clamp(lineW * 1.05 + 0.5 - v, 0.0, 1.0) * still * uDrops * open;
    float rim = clamp(lineW * 1.7 + 0.5 - v, 0.0, 1.0) * still * uDrops * open;
    float glint = 0.55 + 0.9 * pow(clamp(0.5 + 0.5 * sin(q.x * 1.7 + slope.x * 7.0 + uClock * 0.4), 0.0, 1.0), 6.0);
    c = mix(c, vec3(0.02, 0.008, 0.002), rim * 0.8);
    c = mix(c, vec3(1.0, 0.56, 0.14) * glint, gold);
    float paleRim = clamp(lineW * 2.0 + 0.5 - circle, 0.0, 1.0) * still * open;
    float pale = clamp(lineW * 1.25 + 0.5 - circle, 0.0, 1.0) * still * open;
    c = mix(c, vec3(0.02, 0.01, 0.01), paleRim * 0.8 * uDrops);
    c = mix(c, vec3(0.86, 0.74, 0.54) * (0.7 + 0.4 * grains), pale * uDrops);

    // A leaf of gold lies where f is close to 0, and there is bare water where f is enormous
    float size = 1.0 / px;
    float heartRim = clamp((-3.55 - l.x) * size + 0.5, 0.0, 1.0) * open;
    float heart = clamp((-3.65 - l.x) * size + 0.5, 0.0, 1.0) * open;
    c = mix(c, vec3(0.03, 0.008, 0.002), heartRim);
    float leaf = noise(z * 38.0 + 4.0) + 0.5 * noise(z * 90.0);
    float crease = smoothstep(0.10, 0.0, abs(noise(z * 26.0 + 9.0) - 0.5)) * 0.5;
    c = mix(c, vec3(0.95, 0.50, 0.12) * (0.30 + 0.55 * leaf * leaf + crease + 1.2 * slope.x), heart);
    float wellRim = clamp((l.x - 3.5) * size + 0.5, 0.0, 1.0) * open, well = clamp((l.x - 3.5 - min(0.06, 3.0 * px)) * size + 0.5, 0.0, 1.0);
    c = mix(c, vec3(0.42, 0.55, 0.50), wellRim);
    c = mix(c, water * 0.5, well);

    // ---- a window reflected in the surface
    vec2 glass = (vScreen + slope * 0.07 - vec2(0.66, 0.02)) * mat2(0.94, 0.34, -0.34, 0.94) / vec2(0.42, 0.62);
    vec2 pane = abs(fract(glass * vec2(1.0, 1.5) + 0.5) - 0.5);
    float window = smoothstep(1.06, 0.9, abs(glass.x)) * smoothstep(1.06, 0.9, abs(glass.y)) * smoothstep(0.02, 0.07, min(pane.x, pane.y * 0.8));
    c += vec3(0.35, 0.48, 0.70) * window * 0.028;
    // and the light sky between the clouds, broken up by the waves
    float sky = vScreen.x * 0.55 - vScreen.y * 0.9 + 0.35 * sin(vScreen.x * 1.7 + 0.8) + slope.x * 1.5 - slope.y * 1.1 + 0.02 * uClock;
    float streak = smoothstep(0.30, 0.0, abs(fract(sky * 0.42 + 0.27) - 0.5)) * smoothstep(0.46, 0.5, 0.5 + slope.x * 0.35 + slope.y * 0.2);
    c += vec3(0.30, 0.42, 0.62) * streak * 0.045;
    c += vec3(0.75, 0.85, 1.0) * pow(clamp(slope.x * 1.3 - slope.y * 0.9, 0.0, 1.0), 3.0) * 1.1;

    // ---- a circle to go round
    float loop = abs(length(z - uLoop.xy) - uLoop.z) / uPixel;
    c = mix(c, vec3(0.0), clamp(4.0 - loop, 0.0, 1.0) * uLoop.w * 0.7);
    c = mix(c, vec3(1.3, 1.25, 1.15), clamp(1.8 - loop, 0.0, 1.0) * uLoop.w);

    vec2 bead = z - uLoop.xy - uLoop.z * vec2(cos(uBead), sin(uBead));
    c = mix(c, vec3(2.2, 1.9, 1.4), clamp(5.5 - length(bead) / uPixel, 0.0, 1.0) * uLoop.w);

    // ---- quiet for the words
    vec2 t = vec2(vScreen.x / uTitle.x, (1.0 - vScreen.y) / uTitle.y);
    c *= mix(1.0, 0.035, smoothstep(1.2, 0.5, length(vec2(t.x, max(t.y - 0.25, 0.0)))));
    c *= mix(1.0, 0.45, smoothstep(0.5, 0.0, 1.0 - vScreen.y));
    gl_FragColor = vec4(c * uShow, 1.0);
  }
`;
