import { SLANT, SUN } from '@/lib/twin-primes/screens';
import { HALL, LEFT, PANE, RIGHT } from './hall';
import { DRAWN, f, LIGHT, SHAPES } from './light';

const SOLID_VERTEX = /* glsl */ `
  varying vec3 vWorld;
  varying vec3 vNormal;
  varying vec3 vOwn;
  uniform float uMirror;
  void main() {
    mat4 m = modelMatrix;
    #ifdef USE_INSTANCING
      m = m * instanceMatrix;
    #endif
    vec4 p = m * vec4(position, 1.0);
    vOwn = position;
    vNormal = mat3(m) * normal;
    vWorld = p.xyz;
    if (uMirror > 0.5) p.y = -p.y;
    gl_Position = projectionMatrix * viewMatrix * p;
  }
`;

const HEAD = /* glsl */ `
  varying vec3 vWorld;
  varying vec3 vNormal;
  varying vec3 vOwn;
  ${LIGHT}
  ${DRAWN}
  // The middle of an arch is at 0, its columns at −3 and 3
  float inBay() { return mod(vWorld.z + 3.0, 6.0) - 3.0; }
  vec3 normalHere() { vec3 n = normalize(vNormal); return dot(n, eye() - vWorld) < 0.0 ? -n : n; }
  const vec3 STONE = vec3(0.88, 0.70, 0.46);
  const vec3 DUSK = vec3(0.30, 0.17, 0.20);      // the second stone of the arches
  const vec3 VIOLET = vec3(0.060, 0.034, 0.20);
  const vec3 TURQUOISE = vec3(0.018, 0.15, 0.21);
  const vec3 CREAM = vec3(0.80, 0.71, 0.55);
`;

/** The walls that stand on the columns */
const ARCADE = /* glsl */ `
  ${HEAD}
  // Plaster carved with interlaced rings and small leaves
  float plaster(vec2 p) {
    vec2 c = abs(fract(p) - 0.5);
    float ring = min(abs(length(c) - 0.46), abs(length(c - 0.5) - 0.34));
    float leaf = length(c - vec2(0.25)) - 0.085 - 0.03 * cos(atan(c.y - 0.25, c.x - 0.25) * 4.0);
    return max(smoothstep(0.065, 0.030, ring), 0.8 * smoothstep(0.02, -0.05, leaf));
  }
  void main() {
    vec3 n = normalHere();
    vec2 p = vec2(inBay(), vWorld.y);
    float face = step(0.7, abs(n.x));
    float w = fwidth(p.y) + fwidth(vWorld.z) * 0.5, near = 1.0 - smoothstep(0.02, 0.07, w);
    float r = length(vec2(abs(p.x) + 0.1, p.y - 3.55));
    float round_ = clamp(atan(p.y - 3.55, p.x) / 3.14159265, 0.0, 1.0) * 21.0;
    float rough = cloud(vec2(p.x + vWorld.x * 1.3, p.y + vWorld.x * 0.4) * 1.9);
    // The arch: wedges of pale and dark stone in turn, through its whole thickness
    float wedge = 1.0 - smoothstep(-0.01, 0.01, r - 2.80);
    float odd = mod(floor(round_), 2.0);
    vec3 pale = STONE * (0.86 + 0.30 * rough) * (0.92 + 0.16 * hash(vec2(floor(round_), 3.0)));
    vec3 arch = mix(pale, DUSK * (0.80 + 0.5 * rough), odd);
    float seam = min(fract(round_), 1.0 - fract(round_)) * 0.40;
    // Above it, carved plaster in a plain frame
    float frame = max(abs(p.x) - 2.72, p.y - 6.02);
    float field = step(2.90, r) * smoothstep(0.01, -0.01, frame) * step(3.56, p.y);
    float cut = plaster(p / 0.46);
    float h = 0.0;
    h += 0.022 * smoothstep(0.0, 0.035, seam) * wedge;
    h += 0.045 * cut * field * near;
    h += 0.050 * smoothstep(0.05, 0.0, abs(r - 2.85)) * step(3.5, p.y);
    h += 0.040 * smoothstep(0.045, 0.0, abs(frame - 0.03));
    vec3 c = mix(STONE * (0.84 + 0.32 * rough), arch, wedge);
    c *= 1.0 - 0.50 * (1.0 - cut) * field * mix(0.7, 1.0, near);
    c *= 1.0 - 0.55 * smoothstep(0.016, 0.004, seam) * wedge * near;
    // One quiet band of glazed tiles
    float band = smoothstep(0.02, 0.0, abs(p.y - 6.26) - 0.09) * face;
    float saw = abs(fract(p.x * 2.0) - 0.5) * 0.36 - (p.y - 6.17);
    c = mix(c, mix(TURQUOISE * 1.5, VIOLET * 1.3, smoothstep(-0.02, 0.02, saw)), band);
    if (face > 0.5) n = carved(n, vWorld, h * near * (1.0 - band));
    else {
      // Under the arch the scallops are lit from below, by the floor
      n = carved(normalize(n + vec3(0.0, -0.55, 0.0)), vWorld, h * near);
      c *= 0.90 + 0.25 * line(abs(vOwn.x) - 0.45, 0.05);
    }
    float shade = mix(0.80, 1.0, face) * (0.62 + 0.38 * smoothstep(3.38, 4.3, p.y));
    gl_FragColor = vec4(through(c * around(vWorld, n) * shade, vWorld), 1.0);
  }
`;

const COLUMN = /* glsl */ `
  ${HEAD}
  void main() {
    vec3 n = normalHere();
    float y = vWorld.y, a = atan(vOwn.z, vOwn.x);
    float vein = cloud(vec2(a * 0.8 + y * 0.5, y * 1.3) + 2.0 * cloud(vec2(a, y * 0.7)));
    float thread = smoothstep(0.035, 0.0, abs(vein - 0.52));
    vec3 c = vec3(0.90, 0.80, 0.64) * (0.80 + 0.30 * vein) * (1.0 - 0.16 * thread);
    // The carving is darker in its hollows: two rows of leaves, each with a rib
    float round_ = length(vOwn.xz);
    float low = smoothstep(2.55, 2.60, y) * smoothstep(2.84, 2.82, y), top = smoothstep(2.83, 2.86, y) * smoothstep(3.07, 3.04, y);
    float lobe = abs(cos(a * 4.0 + top * 1.5708));
    float leaf = low + top;
    c *= 1.0 - leaf * 0.62 * smoothstep(0.55, 0.08, lobe);
    float rib = smoothstep(0.985, 0.999, lobe);
    c *= 1.0 + leaf * (0.22 * rib - 0.16 * smoothstep(0.3, 0.9, abs(sin(y * 62.0 - lobe * 5.0))) * smoothstep(0.2, 0.5, lobe));
    vec3 v = normalize(eye() - vWorld);
    // Dark where it meets the floor and under the block it carries
    float shade = (0.30 + 0.70 * smoothstep(0.0, 0.42, y)) * (1.0 - 0.45 * smoothstep(0.12, 0.0, abs(y - 3.07)));
    vec3 l = c * around(vWorld, n) * shade * 1.35;
    // Polished: a narrow highlight from the opening, and another from the gold on the floor
    vec3 m = reflect(-v, n);
    vec2 up = normalize(FACING * 12.6 - vWorld.xy), down = normalize(vec2(0.0, 0.3) - vWorld.xy);
    float smooth_ = (1.0 - leaf) * shade;
    l += SKY * 0.30 * pow(max(dot(normalize(m.xy + 1e-4), up), 0.0), 40.0) * smooth_;
    l += around(vWorld, vec3(down, 0.0)) * 0.30 * pow(max(dot(normalize(m.xy + 1e-4), down), 0.0), 24.0) * smooth_;
    gl_FragColor = vec4(through(l, vWorld), 1.0);
  }
`;

const VAULT = /* glsl */ `
  ${HEAD}
  void main() {
    vec3 n = normalHere();
    float a = atan(vWorld.y - ${f(HALL.spring)}, vWorld.x - ${f(HALL.middle)}) * ${f(HALL.radius)};
    float s = inBay();
    // Thin bricks laid along the gallery
    vec2 q = vec2(s / 0.75, a / 0.235);
    q.x += 0.5 * mod(floor(q.y), 2.0);
    vec2 g = (0.5 - abs(fract(q) - 0.5)) * vec2(0.75, 0.235);
    float far = smoothstep(0.02, 0.09, fwidth(a));
    float joint = smoothstep(0.022, 0.008, min(g.x, g.y)) * (1.0 - far);
    float tone = mix(hash(floor(q) + 3.0), 0.5, far);
    vec3 c = vec3(0.74, 0.545, 0.40) * (0.80 + 0.30 * tone) * (0.84 + 0.30 * cloud(vec2(s, a) * 0.8));
    c *= 1.0 - 0.34 * joint;
    // Soft dark where the ribs meet the vault
    float shade = 0.55 + 0.45 * smoothstep(0.22, 1.5, 3.0 - abs(s));
    // The polished tiles throw each shaft back up, so every lit number has a glimmer here
    vec3 back = vec3(vWorld.x + ${f(SUN[0] / SUN[1])} * vWorld.y, 0.0, vWorld.z + ${f(SUN[2] / SUN[1])} * vWorld.y);
    vec2 q2 = vec2(vWorld.z * 1.7, a * 1.4);
    back.xz += 0.16 * vec2(noise(q2 + uTime * 0.11) - 0.5, noise(q2 + 9.0 - uTime * 0.09) - 0.5);
    vec3 glimmer = colour(beamAt(sunward(back), 1.6).rg) * (0.35 + 1.0 * noise(q2 * 2.3 + uTime * 0.14)) * smoothstep(0.0, 0.2, n.x);
    gl_FragColor = vec4(through(c * (around(vWorld, n) * shade + glimmer * 0.42 * uAdapt), vWorld), 1.0);
  }
`;

const RIB = /* glsl */ `
  ${HEAD}
  void main() {
    vec3 n = normalHere();
    vec2 p = vec2(atan(vWorld.y - ${f(HALL.spring)}, vWorld.x - ${f(HALL.middle)}) * 6.0, vWorld.z);
    vec3 c = STONE * (0.84 + 0.26 * cloud(p * 2.1));
    c *= 1.0 - 0.28 * smoothstep(0.03, 0.01, abs(fract(p.x / 0.7) - 0.5) * 0.7) * (1.0 - smoothstep(0.02, 0.08, fwidth(p.x)));
    gl_FragColor = vec4(through(c * around(vWorld, n) * 1.06, vWorld), 1.0);
  }
`;

/** The walls and ceilings of the walks behind the columns */
const AISLE = /* glsl */ `
  ${HEAD}
  void main() {
    vec3 n = normalHere();
    vec2 p = vec2(inBay(), vWorld.y);
    vec3 c = STONE * vec3(0.92, 0.95, 1.0) * (0.80 + 0.3 * cloud(vec2(vWorld.z, p.y) * 1.1));
    // Glazed tiles to the height of a hand: lozenges in two colours
    vec2 q = vec2(p.x + p.y, p.x - p.y) * 2.0;
    vec2 g = 0.5 - abs(fract(q) - 0.5);
    float far = smoothstep(0.15, 0.6, fwidth(q.x));
    float odd = mod(floor(q.x) + floor(q.y), 2.0);
    vec3 tiles = mix(mix(TURQUOISE, VIOLET * 1.3, odd), (TURQUOISE + VIOLET * 1.3) * 0.5, max(far, 0.55));
    tiles = mix(tiles, CREAM * 0.45, smoothstep(0.045, 0.025, min(g.x, g.y)) * (1.0 - far));
    float low = smoothstep(0.02, -0.02, p.y - 1.75) * step(0.5, abs(n.x));
    c = mix(c, tiles, low);
    c = mix(c, CREAM * 0.8, line(p.y - 1.80, 0.045) * step(0.5, abs(n.x)));
    // A blind arch in each wall, in shade
    float niche = max(abs(p.x) - 1.1, length(vec2(p.x, max(p.y - 3.5, 0.0))) - 1.1);
    c *= 1.0 - 0.45 * smoothstep(0.02, -0.02, niche) * step(1.85, p.y) * step(0.5, abs(n.x));
    float shade = (0.34 * smoothstep(6.6, 3.0, p.y) + 0.05) * (0.45 + 0.55 * smoothstep(0.0, 1.0, p.y));
    gl_FragColor = vec4(through(c * (around(vWorld, n) * shade + vec3(0.014, 0.016, 0.060)), vWorld), 1.0);
  }
`;

const FLOOR = /* glsl */ `
  ${HEAD}
  uniform sampler2D uDigits;
  uniform vec4 uMark;        // first and last number of the chosen pair, how strongly; the number being looked at
  float ink(vec2 p, int m) {
    int size = 1, top = 1;
    for (int i = 0; i < 7; i++) if (m >= top * 10) { top *= 10; size++; }
    float w = min(0.235, 1.6 / float(size));
    vec2 q = vec2((p.x + 0.10) / w + float(size) * 0.5, p.y / 0.80 + 0.5);
    vec2 dx = dFdx(vec2(p.x / w * 0.1, p.y / 0.80)), dy = dFdy(vec2(p.x / w * 0.1, p.y / 0.80));
    float here = step(0.0, q.x) * step(q.x, float(size)) * step(0.0, q.y) * step(q.y, 1.0);
    int at = clamp(int(q.x), 0, size - 1);
    for (int i = 0; i < 7; i++) if (i < at) top /= 10;
    return textureGrad(uDigits, vec2((float((m / top) % 10) + clamp(q.x - float(at), 0.03, 0.97)) * 0.1, q.y), dx, dy).r * here;
  }
  void main() {
    vec3 p = vWorld;
    vec3 v = normalize(cameraPosition - p);
    float along = -p.z;
    float w = fwidth(p.x) + fwidth(p.z) + 1e-4;
    float aside = abs(p.x) - 1.02;
    // The field: dark polished tiles in two close tones, with a small square at each corner
    vec2 q = p.xz / 0.75;
    vec2 cell = floor(q), g = abs(fract(q) - 0.5);
    float corner = 0.5 - g.x + 0.5 - g.y;
    float far = smoothstep(0.25, 0.9, fwidth(q.y));
    float odd = mod(cell.x + cell.y, 2.0);
    vec3 eight = mix(vec3(0.030, 0.046, 0.120), vec3(0.052, 0.032, 0.125), odd) * (0.78 + 0.44 * hash(cell + 0.5));
    vec3 c = mix(eight, vec3(0.13, 0.095, 0.10), smoothstep(0.02, -0.02, corner - 0.20));
    float grout = min(abs(corner - 0.20) * 0.7, corner < 0.20 ? 1.0 : 0.5 - max(g.x, g.y));
    c *= 1.0 - 0.60 * smoothstep(0.024, 0.010, grout);
    c = mix(c, vec3(0.043, 0.041, 0.118), far);
    // Worn by feet along both sides of the row
    float worn = smoothstep(2.4, 0.4, abs(abs(p.x) - 3.2)) * cloud(p.xz * vec2(1.3, 0.5));

    // The row of numbers
    float n = floor(along + 0.5);
    int whole = int(n) + uBase;
    vec2 t = vec2(p.x, along - n);
    float edge = min(0.96 - abs(p.x), 0.5 - abs(t.y));
    vec3 tile = CREAM * (0.94 + 0.16 * hash(vec2(n, float(uBase % 997)))) * (0.90 + 0.16 * cloud(p.xz * 2.4));
    bool six = whole % 6 == 0;
    float tiny = smoothstep(0.35, 1.1, w * 2.0);
    tile = mix(tile, six ? TURQUOISE : VIOLET * 1.2, line(edge - 0.085, 0.022) * (1.0 - tiny) + 0.18 * tiny);
    tile *= 1.0 - 0.6 * smoothstep(0.022, 0.008, edge) * (1.0 - tiny);
    float black = whole >= 2 ? smoothstep(0.12, 0.72, ink(t, whole)) : 0.0;
    tile = mix(tile, vec3(0.006, 0.004, 0.010), black);
    float row = smoothstep(w * 0.5, -w * 0.5, aside + 0.06) * step(1.5, along + float(uBase));
    c = mix(c, tile, row);
    float brass = line(aside, 0.035);
    // A brass bracket beside the chosen pair
    float pair = max(uMark.x - along, along - uMark.y);
    float bracket = line(p.x + 1.22, 0.035) * step(pair, 0.0);
    bracket = max(bracket, max(line(along - uMark.x, 0.035), line(along - uMark.y, 0.035)) * step(abs(p.x + 1.13), 0.12));
    float looked = line(max(abs(p.x) - 0.87, abs(along - uMark.w) - 0.41), 0.030);

    vec3 up = vec3(0.0, 1.0, 0.0);
    vec3 sun = sunOn(p);
    vec3 e = around(p, up) * 0.62;
    float i = clamp(along + 16.0, 0.0, 254.0);
    vec2 back = texelFetch(uNumbers, ivec2(int(i), 0), 0).ba;
    e += colour(back) * uAdapt * mix(0.40, 0.16, row);
    e *= 0.45 + 0.55 * smoothstep(${f(LEFT - 1.0)}, ${f(LEFT + 1.8)}, p.x) * smoothstep(${f(RIGHT + 1.0)}, ${f(RIGHT - 1.8)}, p.x);
    // Columns and fountain darken the tiles they stand on
    float foot = length(vec2(min(abs(p.x - ${f(LEFT - HALL.thick / 2)}), abs(p.x - ${f(RIGHT + HALL.thick / 2)})), abs(inBay()) - 3.0));
    float touch = smoothstep(0.30, 1.15, foot);
    float pool = length(vec2(p.x - 4.5, mod(along + float(uBase % 60) + 6.0, 60.0) - 30.0));
    touch *= 0.25 + 0.75 * smoothstep(0.35, 1.3, pool);
    e *= 0.12 + 0.88 * touch;
    vec3 l = c * (e + sun * 1.35 * clamp(uAdapt * 1.3, 0.55, 1.0));
    l = mix(l, vec3(0.95, 0.56, 0.20) * (e * 1.1 + sun * 0.7 + 0.05), brass * 0.85);
    l = mix(l, vec3(1.5, 0.78, 0.22), bracket * uMark.z);
    l = mix(l, vec3(0.75, 0.34, 1.5), looked * step(-900.0, uMark.w));
    // Glaze, duller where it is worn. What is clear shows the reflection, which is drawn below the floor.
    float shine = 0.16 + 0.84 * pow(1.0 - max(v.y, 0.0), 4.0);
    shine *= (1.0 - 0.40 * worn) * (0.84 + 0.24 * hash(cell)) * (1.0 - 0.72 * row);
    float clear = exp(-pow(distance(cameraPosition, p) * 0.0070, 1.9));
    l *= 1.0 - shine;
    // The glowing dust in front of a number is held back a little, so that it stays black
    vec3 seen = through(l, p);
    seen = mix(seen, l * clear + (seen - l * clear) * 0.05, black * row);
    gl_FragColor = vec4(seen, shine * clear * (1.0 - black * row));
  }
`;

const SCREEN = /* glsl */ `
  ${HEAD}
  ${SHAPES}
  uniform int uPrime;        // 0 for the frame that holds all the finer screens
  uniform float uHeight;
  uniform float uLook;       // the number being looked at
  uniform vec2 uSlid;        // how far it still has to slide, and where it begins
  const float HALF = ${f(PANE.screen)};
  // Above zero in the wood. Also how far along, and whether this place is shut.
  float wood(vec2 s, out vec2 own, out float closed, out float pane) {
    float n = floor(s.x + 0.5);
    own = vec2(s.x - n, s.y);
    closed = shut(int(n), uPrime) ? 1.0 : 0.0;
    pane = window(own);
    return closed > 0.5 ? max(0.12, pane) : pane;
  }
  // Fine piercings, above zero in a hole. A shutter has a flower with one petal for each unit of the
  // prime, and the borders have rows of eight-pointed stars.
  float lace(vec2 s, vec2 own, float closed, float pane) {
    if (pane < -0.02) {
      if (closed < 0.5) return -1.0;
      float petals = uPrime == 0 ? 17.0 : float(uPrime);
      float r = length(own * vec2(1.0, 0.80)), turn = atan(own.x, own.y) * petals / 6.2831853;
      float off = abs(fract(turn + 0.5) - 0.5) * 6.2831853 / petals;
      float wide = min(0.62, 2.0 / petals);
      float petal = min(0.30 - r, r - 0.075) * 0.9;
      petal = min(petal, (wide * (0.35 + 0.65 * sin(clamp((r - 0.06) / 0.25, 0.0, 1.0) * 3.14159)) - off) * r);
      petal = max(petal, 0.040 - r);
      // Small lights in the corners that the flower leaves free
      vec2 c = abs(own) - vec2(0.235, 0.400);
      return max(petal, 0.050 - length(c));
    }
    if (pane < 0.075 || abs(s.y) > HALF - 0.10) return -1.0;
    vec2 c = vec2(fract(s.x * 4.0) - 0.5, fract((abs(s.y) - 0.60) * 4.0) - 0.5) / 4.0;
    vec2 a = abs(c);
    float star = max(0.072 - max(a.x, a.y), 0.072 - (a.x + a.y) * 0.70711);
    vec2 b = 0.125 - a;
    return max(star, 0.030 - (b.x + b.y) * 0.70711);
  }
  void main() {
    vec3 o = eye(), d = normalize(vWorld - o);
    float deep = 0.13 / max(0.14, abs(dot(d.xy, FACING)));
    vec3 s = sunward(vWorld);
    if (uMirror > 0.5) {
      // In the polished floor only dark wood and soft windows can be made out
      vec3 dim = vec3(0.20, 0.090, 0.045) * around(vWorld, -vec3(FACING, 0.0));
      dim += 0.28 * uAdapt * colour(beamAt(vec3(s.x, clamp(s.y, -0.5, 0.5), uHeight + 0.05), 2.4).rg) * smoothstep(0.75, 0.35, abs(s.y));
      gl_FragColor = vec4(through(dim, vWorld), 1.0);
      return;
    }
    vec2 a = vec2(${f(SLANT)} * uHeight - vWorld.z - uSlid.x, s.y);
    vec3 P = vWorld + d * deep;
    vec2 b = vec2(${f(SLANT)} * uHeight - P.z - uSlid.x, sunward(P).y);
    vec2 own, other; float closed, shutBack, pane, paneBack;
    float front = wood(a, own, closed, pane), back = wood(b, other, shutBack, paneBack);
    float w = fwidth(a.x) * 0.7 + fwidth(a.y) * 0.5 + 1e-4;
    float rim = uSlid.y - a.x, rimBack = max(abs(b.y) - HALF, uSlid.y - b.x);
    float far = smoothstep(0.12, 0.26, w), farther = smoothstep(0.35, 1.1, w);
    float bare = smoothstep(-w, w, front), cover = bare * step(rim, 0.0);
    float behind = smoothstep(-w, w, back) * smoothstep(w, -w, rimBack);
    // From far away the light behind the windows is painted on, which has no ragged edges
    cover = mix(cover, step(rim, 0.0), far);
    float alpha = max(cover, behind * (1.0 - far));
    if (alpha < 0.01) discard;

    vec3 under = -vec3(FACING, 0.0);
    float grain = noise(vec2(a.x * 1.2, a.y * 26.0)) * 0.6 + noise(vec2(a.x * 3.0, a.y * 70.0)) * 0.4;
    vec3 cedar = vec3(0.34, 0.150, 0.062) * (0.66 + 0.55 * mix(grain, 0.5, smoothstep(0.01, 0.05, w)));
    float hole = lace(a, own, closed, pane), holeBack = lace(b, other, shutBack, paneBack);
    // Beads and mouldings stand out from the wood
    float fine = 1.0 - smoothstep(0.03, 0.09, w);
    float h = 0.030 * smoothstep(0.035, 0.0, abs(pane - 0.035)) + 0.016 * smoothstep(0.022, 0.0, abs(hole + 0.014));
    h += 0.030 * smoothstep(0.035, 0.0, abs(abs(a.y) - HALF + 0.045));
    vec3 n = carved(under, vWorld, h * fine);
    vec3 e = around(vWorld, n);
    vec3 face = cedar * e * 1.45;
    face += vec3(0.9, 0.5, 0.2) * e * 0.55 * smoothstep(0.03, 0.0, abs(pane - 0.035)) * fine;
    // Sun on the upper side: what reaches a shutter has come through all the screens above it
    vec3 above = colour(beamAt(vec3(a.x + uSlid.x, clamp(a.y, -0.45, 0.45), uHeight + 0.05), 1.5).rg);
    vec3 blaze = mix(IVORY * 0.55, above * 0.95 + IVORY * 0.07, step(pane, 0.0)) * (0.75 + 0.5 * noise(a * vec2(1.3, 2.0))) * uAdapt;
    float open = smoothstep(-w, w, hole) * (1.0 - farther);
    float straight = smoothstep(-w, w, min(hole, holeBack));
    vec3 pierced = mix(cedar * (e + blaze * 1.3), blaze * 1.15, straight);
    face = mix(face, pierced, mix(open, 0.34, smoothstep(0.05, 0.12, w) * step(0.0, abs(a.y) - 0.55)));
    // The edges of the windows catch the sun that comes through them
    vec3 inside = cedar * e + vec3(0.95, 0.56, 0.26) * 0.85 * uAdapt * colour(beamAt(vec3(b.x + uSlid.x, clamp(b.y, -0.42, 0.42), uHeight + 0.05), 2.0).rg);
    vec3 c = mix(inside, face, cover / max(alpha, 1e-3));
    vec3 beyond = cedar * e + 0.55 * uAdapt * colour(beamAt(vec3(a.x + uSlid.x, clamp(a.y, -0.45, 0.45), uHeight - 0.05), clamp(log2(w * 8.0), 0.0, 3.5)).rg);
    c = mix(c, mix(mix(beyond, face, bare), (beyond + face) * 0.5, farther), far);
    // The shutter that shades the number being looked at
    c += closed * vec3(0.42, 0.16, 1.0) * step(abs(a.x - uLook), 0.5) * (0.20 + open) * step(pane, 0.0) * step(rim, 0.0);
    gl_FragColor = vec4(through(c, vWorld), alpha);
  }
`;

const METAL = /* glsl */ `
  ${HEAD}
  void main() {
    vec3 n = normalHere();
    vec3 v = normalize(eye() - vWorld);
    vec3 e = around(vWorld, n);
    vec3 c = vec3(0.30, 0.17, 0.085) * e + vec3(1.0, 0.62, 0.30) * around(vWorld, reflect(-v, n)) * 0.14;
    gl_FragColor = vec4(through(c, vWorld), 1.0);
  }
`;

/** The far end is lost in the dusty air */
const END = /* glsl */ `
  ${HEAD}
  void main() { gl_FragColor = vec4(GLARE + air(eye(), vWorld) * step(0.0, vWorld.y), 1.0); }
`;

const OUTSIDE = /* glsl */ `
  ${HEAD}
  void main() {
    vec3 c = mix(vec3(0.42, 0.62, 0.95), vec3(1.0, 0.92, 0.78), smoothstep(-1.5, 2.5, sunward(vWorld).y) * 0.55);
    c *= 0.86 + 0.3 * cloud(vWorld.xz * 0.06 + uTime * 0.004);
    gl_FragColor = vec4(through(c * mix(1.05, 0.16, uMirror), vWorld), 1.0);
  }
`;

const BOWL = /* glsl */ `
  ${HEAD}
  void main() {
    vec3 n = normalHere();
    float a = atan(vOwn.z, vOwn.x), r = length(vOwn.xz);
    vec3 v = normalize(eye() - vWorld);
    if (vOwn.y > 0.97 && r < 1.02) {
      // Water, with rings that spread from the middle
      float wave = sin(r * 26.0 - uTime * 3.2) * exp(-r * 1.8);
      vec3 m = normalize(vec3(vOwn.x / max(r, 0.05) * wave * 0.20, 1.0, vOwn.z / max(r, 0.05) * wave * 0.20));
      vec3 look = reflect(-v, m);
      vec3 seen = mix(vec3(0.20, 0.13, 0.085), SKY * 0.5, smoothstep(0.55, 0.98, dot(look.xy, FACING)));
      vec3 c = TURQUOISE * 0.16 + seen * (0.12 + 0.75 * pow(1.0 - max(dot(v, m), 0.0), 3.0));
      c += vec3(0.9, 0.8, 0.65) * smoothstep(0.10, 0.02, r) * 0.5;
      gl_FragColor = vec4(through(c, vWorld), 1.0);
      return;
    }
    vec3 c = vec3(0.86, 0.79, 0.68) * (0.78 + 0.34 * cloud(vec2(a * 2.0, vOwn.y * 3.0)));
    c *= 0.72 + 0.28 * sqrt(abs(sin(a * 8.0)));
    gl_FragColor = vec4(through(c * around(vWorld, n), vWorld), 1.0);
  }
`;

const DUST_VERTEX = /* glsl */ `
  attribute vec4 aMote;
  uniform float uScale;
  uniform float uStation;    // how far along the gallery the eye is
  varying vec3 vShine;
  ${LIGHT}
  void main() {
    float t = uTime * 0.06;
    float h = position.y, u = position.x;
    // Scattered through the sheet of light, and carried along with the eye
    float n = mod(position.z + sin(t * aMote.x + aMote.w) * 0.6 - uStation, 34.0) + uStation - 1.0;
    u += sin(t * aMote.y * 3.0 + aMote.w * 3.0) * 0.25;
    h += cos(t * aMote.z * 2.0 + aMote.w) * 0.4;
    vec3 p = vec3(FACING.x * h + FACING.y * u, FACING.y * h - FACING.x * u, ${f(SLANT)} * h - n);
    vec4 e = viewMatrix * vec4(p, 1.0);
    vShine = p.y < 0.05 ? vec3(0.0) : colour(beamAt(sunward(p), 0.0).ba) * (0.4 + 0.6 * sin(uTime * aMote.y * 1.3 + aMote.w * 6.0)) * smoothstep(1.5, 4.0, -e.z) * smoothstep(34.0, 20.0, -e.z);
    gl_PointSize = max(1.2, uScale * (0.014 + 0.026 * aMote.z * aMote.z) / -e.z);
    gl_Position = projectionMatrix * e;
  }
`;
const DUST = /* glsl */ `
  varying vec3 vShine;
  void main() { gl_FragColor = vec4(max(vShine, 0.0) * 1.6, smoothstep(1.0, 0.2, length(gl_PointCoord - 0.5) * 2.0)); }
`;

const solid = (fragmentShader: string) => ({ vertexShader: SOLID_VERTEX, fragmentShader });
export const SHADERS = {
  arcade: solid(ARCADE), column: solid(COLUMN), vault: solid(VAULT), rib: solid(RIB), aisle: solid(AISLE), floor: solid(FLOOR),
  screen: solid(SCREEN), metal: solid(METAL), outside: solid(OUTSIDE), end: solid(END), bowl: solid(BOWL),
  dust: { vertexShader: DUST_VERTEX, fragmentShader: DUST },
};
