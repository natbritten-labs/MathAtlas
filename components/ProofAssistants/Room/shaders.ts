import { BAYS, GALLERIES, RADIUS, RINGS } from '@/lib/proof-assistants/shelves';
import { EDGE, EYE, LAMP, STAIR_START, STOREY, TOP } from './hall';

const f = (x: number) => x.toFixed(5);
/** How wide the shaft of daylight is, from its middle */
const SHAFT = 2.5;
/** How much larger a book looks for each further step out of its shelf */
export const GROW = 0.6;

/** Light in the hall, worked out from the known shape of the building: the round window, the lamps, and the lit books */
const LIGHT = /* glsl */ `
  #define TAU 6.2831853
  uniform sampler2D uSpill;   // light of the books, smeared over the wall: angle by shelf
  uniform float uDay, uLamps, uQuiet, uTime;
  uniform vec3 uSunFrom, uSunTo;
  uniform sampler2D uExact;   // the same, sharp: which books are lit
  const vec3 WARM = vec3(1.0, 0.385, 0.066);
  const vec3 LAMP = vec3(1.0, 0.57, 0.23);
  const vec3 DAY = vec3(0.62, 0.78, 1.0);

  float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float noise(vec2 p) {
    vec2 i = floor(p), u = fract(p);
    u = u * u * (3.0 - 2.0 * u);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
  }
  float storey(float y) { return clamp(floor(y / ${f(STOREY)}), 0.0, ${f(GALLERIES - 1)}); }
  float shelfRow(float y) {
    float g = storey(y);
    return (g * 3.0 + clamp((y - g * ${f(STOREY)} - 0.16) / 0.93, 0.02, 2.98)) / ${f(RINGS)};
  }
  vec2 wallPlace(vec3 p) { return vec2(atan(p.z, p.x) / TAU, shelfRow(p.y)); }
  float litAt(vec2 at) { return texture2D(uExact, at).r * 1.8; }
  /** The depth of a bay: dark beside its pillars and up under the next gallery */
  float hollow(vec3 p) {
    float bay = abs(fract(atan(p.z, p.x) / TAU * ${f(BAYS)} + 0.5) - 0.5);
    float high = p.y - storey(p.y) * ${f(STOREY)};
    return mix(0.30, 1.0, smoothstep(0.03, 0.27, bay)) * mix(0.45, 1.0, smoothstep(2.95, 1.9, high));
  }

  /** How much of the round window is not hidden by the gallery above */
  float shelter(vec3 p) {
    float rho = length(p.xz);
    float above = (storey(p.y + 0.02) + 1.0) * ${f(STOREY)} - 0.2;
    if (above > ${f(TOP - 1)} || rho < ${f(EDGE - 0.02)} || p.y > above) return 1.0;
    float k = (above - p.y) / (${f(EYE.y)} - p.y);
    float soft = k * ${f(EYE.r)} + 0.02;
    return smoothstep(${f(EDGE)} + soft, ${f(EDGE)} - soft, rho * (1.0 - k));
  }
  vec3 dayOn(vec3 p, vec3 n) {
    vec3 l = vec3(0.0, ${f(EYE.y)}, 0.0) - p;
    float d2 = dot(l, l);
    l /= sqrt(d2);
    return DAY * uDay * shelter(p) * max(0.0, dot(n, l) * 0.85 + 0.15) * l.y * 95.0 / (d2 + 60.0);
  }
  /** The two nearest lamps of this gallery */
  vec3 lampsOn(vec3 p, vec3 n, vec3 v, float shine, out float gleam) {
    float g = storey(p.y);
    float rho = length(p.xz);
    float each = TAU * ${f(LAMP.each / BAYS)};
    float a = atan(p.z, p.x) / each - mod(g + 1.0, 2.0) * 0.5;
    float near = floor(a + 0.5);
    float other = near + (a > near ? 1.0 : -1.0);
    vec3 e = vec3(0.0);
    gleam = 0.0;
    for (int i = 0; i < 2; i++) {
      float at = ((i == 0 ? near : other) + mod(g + 1.0, 2.0) * 0.5) * each;
      vec3 lamp = vec3(${f(LAMP.r)} * cos(at), g * ${f(STOREY)} + ${f(LAMP.y)}, ${f(LAMP.r)} * sin(at));
      vec3 l = lamp - p;
      float d2 = dot(l, l);
      l /= sqrt(d2);
      float fall = 1.0 / (d2 + 0.12);
      float beam = 0.35 + 0.65 * smoothstep(-0.2, 0.7, l.y); // the shade sends most of it down
      e += LAMP * max(0.0, dot(n, l) * 0.8 + 0.2) * fall * beam;
      gleam += pow(max(0.0, dot(n, normalize(l + v))), shine) * fall * beam;
    }
    gleam *= uLamps;
    return e * uLamps * 0.52;
  }
  /** Where the shaft of daylight lands, with the shadow of the window's bars in it */
  vec3 sunOn(vec3 p) {
    vec3 along = uSunTo - uSunFrom;
    vec3 c = uSunFrom + along * ((p.y - uSunFrom.y) / along.y);
    vec2 q = (p.xz - c.xz) / ${f(SHAFT)};
    float r = length(q);
    float bars = smoothstep(0.012, 0.045, abs(fract(atan(q.y, q.x) / TAU * 12.0 + 0.5) - 0.5) * r * 0.52);
    bars *= smoothstep(0.015, 0.05, abs(r - 0.36)) * smoothstep(0.015, 0.05, abs(r - 0.7));
    // It keeps the colours of the sky it came from: blue, and gold round the edge
    return mix(vec3(0.34, 0.58, 1.25), vec3(1.5, 0.80, 0.30), smoothstep(0.66, 0.80, r)) * smoothstep(1.0, 0.95, r) * mix(0.22, 1.0, bars);
  }
  /** The shaft itself, seen from beside it: what the dust in it sends out sideways */
  vec3 shaftOn(vec3 p, vec3 n) {
    vec3 along = uSunTo - uSunFrom;
    vec3 c = uSunFrom + along * ((p.y - uSunFrom.y) / along.y);
    vec2 to = c.xz - p.xz;
    float d = length(to);
    return vec3(0.72, 0.84, 1.0) * uDay * (0.35 + 0.65 * max(0.0, dot(n.xz, to / max(d, 0.01)))) * 1.5 / (3.0 + d * d * 0.55);
  }
  vec3 booksOn(vec3 p, vec3 n) {
    vec2 at = wallPlace(p);
    float s = texture2D(uSpill, at).r;
    float out_ = dot(n.xz, normalize(p.xz));
    return WARM * s * (0.60 + 0.55 * abs(n.y) + 0.35 * max(0.0, out_));
  }
  /** What polished metal sees when it looks along r */
  vec3 around(vec3 p, vec3 r) {
    vec3 toEye = normalize(vec3(0.0, ${f(EYE.y)}, 0.0) - p);
    float sky = smoothstep(0.80, 0.97, dot(r, toEye));
    float band = 0.5 + 0.5 * sin(r.y * 17.0 + atan(r.z, r.x) * 5.0);
    float s = texture2D(uSpill, wallPlace(p)).r;
    return DAY * sky * uDay * 1.5 * shelter(p) + LAMP * uLamps * (0.045 + 0.25 * band * band * smoothstep(-0.6, 0.5, r.y)) + WARM * s * (0.35 + 0.5 * band) + vec3(0.012, 0.013, 0.018);
  }
`;

/* ------------------------------------------------------------------ the building */

export const HALL_VERTEX = /* glsl */ `
  attribute float aKind;
  varying vec3 vP, vN;
  varying float vKind;
  void main() {
    vP = position;
    vN = normal;
    vKind = aKind;
    gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
  }
`;
export const HALL_FRAGMENT = /* glsl */ `
  ${LIGHT}
  varying vec3 vP, vN;
  varying float vKind;

  float line(float x, float half_) { float w = fwidth(x); return clamp((half_ - abs(x)) / max(w, 1e-5) + 0.5, 0.0, 1.0) * min(1.0, 2.0 * half_ / max(w, 1e-5) + 0.15); }

  void main() {
    vec3 p = vP;
    vec3 v = normalize(cameraPosition - p);
    vec3 n = normalize(vN);
    if (dot(n, v) < 0.0) n = -n;
    float turn = atan(p.z, p.x);
    float g = storey(p.y);
    float high = p.y - g * ${f(STOREY)};
    float rho = length(p.xz);
    vec3 outward = vec3(p.x / rho, 0.0, p.z / rho);
    vec3 c;
    float gleam;
    if (vKind < 1.5) {
      // Walnut: long streaks along each board, and slow changes from board to board
      bool upright = vKind > 0.5;
      float along = upright ? p.y : turn * rho;
      float across = upright ? turn * rho : (abs(n.y) > 0.6 ? rho : p.y) ;
      float board = floor(along / (upright ? 50.0 : 3.1));
      float streak = noise(vec2(along * 1.3 + board * 17.0, across * 34.0)) * 0.6 + noise(vec2(along * 5.0, across * 120.0)) * 0.4;
      // From near by: the long figure of the grain, and its pores as short dark strokes
      float fine = smoothstep(0.006, 0.0015, fwidth(across));
      float bend = across + 0.02 * noise(vec2(along * 1.9, across * 5.0 + board));
      float figure = 0.5 + 0.5 * sin(bend * 210.0 + 5.0 * noise(vec2(along * 0.9, bend * 22.0)));
      float strand = floor(across * 420.0);
      float pores = smoothstep(0.70, 0.90, noise(vec2(along * 13.0 + 60.0 * hash(vec2(strand * 0.37, board + 3.0)), 0.5))) * smoothstep(0.5, 0.2, abs(fract(across * 420.0) - 0.5));
      streak = mix(streak, streak * 0.55 + figure * 0.45, fine);
      vec3 wood = mix(vec3(0.034, 0.0145, 0.0072), vec3(0.130, 0.058, 0.025), streak * streak * 1.25) * (0.8 + 0.4 * hash(vec2(board, g)));
      wood *= 1.0 - 0.6 * pores * fine;
      float dent = 0.0;
      if (upright) {
        // Flutes down the front of a pillar
        float bay = (fract(turn / TAU * ${f(BAYS)} + 0.5) - 0.5) * ${f((2 * Math.PI * RADIUS) / BAYS)};
        float front = step(0.7, -dot(n, outward)) * smoothstep(0.22, 0.26, high) * smoothstep(2.74, 2.70, high) * smoothstep(0.16, 0.14, abs(bay));
        float flute = fract(bay / 0.075 + 0.5) - 0.5;
        dent = front * flute * 2.0 * step(abs(flute), 0.41);
        wood *= 1.0 - 0.62 * front * smoothstep(0.34, 0.40, abs(flute)) * smoothstep(0.5, 0.45, abs(flute));
        vec3 sideways = vec3(-outward.z, 0.0, outward.x);
        n = normalize(n - sideways * dent);
      }
      vec3 e = dayOn(p, n) + lampsOn(p, n, v, 60.0, gleam) + booksOn(p, n) + shaftOn(p, n) + vec3(0.022, 0.024, 0.034) * uQuiet;
      // Each lit book throws a pool of its own on the board it stands on
      if (!upright) e += WARM * litAt(vec2(turn / TAU, shelfRow(p.y + 0.12))) * 1.5 * smoothstep(${f(RADIUS - 0.35)}, ${f(RADIUS - 0.02)}, rho) * step(high, 2.3);
      e += sunOn(p) * uDay * 0.6 * max(0.0, n.y) * step(rho, ${f(EDGE + 0.4)});
      vec3 r = reflect(-v, n);
      float rim = 0.045 + 0.4 * pow(1.0 - max(0.0, dot(n, v)), 5.0);
      c = wood * e + around(p, r) * rim * 0.55 + LAMP * gleam * 0.075;
    } else if (vKind < 2.5) {
      vec3 r = reflect(-v, n);
      vec3 e = lampsOn(p, n, v, 90.0, gleam) + dayOn(p, n) * 0.5 + booksOn(p, n) * 0.5 + shaftOn(p, n) * 1.4;
      c = vec3(0.92, 0.60, 0.235) * (around(p, r) * 1.0 + e * 0.32 + gleam * LAMP * 0.35);
    } else if (vKind < 3.5) {
      vec3 r = reflect(-v, n);
      vec3 e = lampsOn(p, n, v, 40.0, gleam) + dayOn(p, n) + booksOn(p, n) + shaftOn(p, n) * 2.2;
      c = vec3(0.036, 0.033, 0.034) * e * 1.6 + around(p, r) * 0.05 + LAMP * gleam * 0.03;
      c += vec3(0.75, 0.5, 0.2) * e * 0.12 * step(0.9, n.y); // worn bright on the treads
    } else if (vKind < 4.5) {
      // The ceiling: plaster of a deep blue between gilded ribs
      float climb = (p.y - ${f(TOP)}) / ${f(EYE.y - TOP)};
      float ribs = turn / TAU * 24.0;
      float rib = line((fract(ribs) - 0.5) * rho * TAU / 24.0, 0.05);
      float level = asin(clamp(climb, 0.0, 1.0)) * 4.5;
      float hoop = line((fract(level) - 0.5) * 1.6, 0.035);
      vec2 cell = vec2((fract(ribs + 0.5) - 0.5) * rho * TAU / 24.0, (fract(level + 0.5) - 0.5) * 1.6);
      float star = length(cell) - 0.10 - 0.07 * cos(atan(cell.y, cell.x) * 8.0);
      float gold = max(max(rib, hoop), clamp(-star / fwidth(star) + 0.5, 0.0, 1.0) * 0.8);
      vec3 l = vec3(0.0, ${f(EYE.y)}, 0.0) - p;
      float glow = uDay * (0.16 + 1.1 * exp(-(rho - ${f(EYE.r)}) * 0.5));
      float s = texture2D(uSpill, vec2(turn / TAU, 0.98)).r;
      vec3 e = DAY * glow + LAMP * uLamps * 0.10 * (1.0 - climb) + WARM * s * 0.25 * (1.0 - climb);
      c = mix(vec3(0.018, 0.034, 0.075), vec3(0.75, 0.48, 0.18), gold) * e;
    } else {
      // The back of the shelves, where the lamps of the lit books are. Seen over their tops and between them.
      float lit = min(1.5, litAt(vec2(turn / TAU, shelfRow(p.y))));
      float s = texture2D(uSpill, wallPlace(p)).r;
      float shelf = clamp(fract(clamp((high - 0.16) / 0.93, 0.0, 2.999)), 0.0, 1.0);
      c = vec3(0.030, 0.014, 0.007) * (0.03 + lampsOn(p + outward * -0.6, -outward, v, 10.0, gleam) * 0.35);
      c += WARM * (lit * lit * (0.18 + 1.35 * exp(-(shelf - 0.72) * (shelf - 0.72) * 16.0)) + s * 0.08);
    }
    gl_FragColor = vec4(c, 1.0);
  }
`;

/** Wrought iron between two brass rails: slim bars, and in each bay a row of rings with a lozenge between */
export const IRON_VERTEX = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vP;
  void main() { vUv = uv; vP = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }
`;
export const IRON_FRAGMENT = /* glsl */ `
  ${LIGHT}
  varying vec2 vUv;
  varying vec3 vP;
  float wire(float d, float half_) { float w = max(fwidth(d), 1e-5); return clamp((half_ - abs(d)) / w + 0.5, 0.0, 1.0) * min(1.0, 2.0 * half_ / w); }
  void main() {
    vec2 q = vec2((fract(vUv.x * 6.0) - 0.5) * 0.487, (vUv.y - 0.5) * 0.51);
    vec2 h = vec2((fract(vUv.x * 6.0 + 0.5) - 0.5) * 0.487, q.y);
    float d = wire(length(q) - 0.185, 0.011);
    d = max(d, wire(length(q) - 0.085, 0.008));
    d = max(d, wire(length(h) - 0.185, 0.008) * 0.8);
    float a = max(d, wire(h.x, 0.009));
    float dot_ = clamp((0.032 - length(q)) / max(fwidth(length(q)), 1e-5) + 0.5, 0.0, 1.0);
    a = max(a, dot_);
    // The rail is open where a stair arrives
    float g = storey(vP.y);
    float open = fract((atan(vP.z, vP.x) - (${f(STAIR_START)} + (g - 1.0) * TAU / 12.0 + ${f((Math.PI / 12) * 1.72)})) / (TAU * 0.5) + 0.5) - 0.5;
    if (abs(open + 0.012) < 0.013) a = 0.0;
    if (a < 0.02) discard;
    vec3 n = -normalize(vec3(vP.x, 0.0, vP.z));
    vec3 v = normalize(cameraPosition - vP);
    if (dot(n, v) < 0.0) n = -n;
    float gleam;
    vec3 e = lampsOn(vP, n, v, 20.0, gleam) + dayOn(vP, n) + booksOn(vP, n) + shaftOn(vP, n) * 1.6;
    vec3 c = mix(vec3(0.05, 0.042, 0.036), vec3(0.75, 0.46, 0.17), max(dot_, 0.25)) * e;
    gl_FragColor = vec4(c, a * 0.96);
  }
`;

/* ------------------------------------------------------------------ the books */

export const BOOK_VERTEX = /* glsl */ `
  #define TAU 6.2831853
  attribute float aFace;
  attribute vec4 aPlace;  // angle, height of its middle, how it is turned, how far its spine is set back
  attribute vec3 aSize;   // thickness, height, depth
  attribute vec4 aLook;   // leather, and a number of its own
  attribute vec2 aState;  // its light, from −1 for taken away to 1 for lit, and how far it is drawn out: 1 to show it, more to hang in the hall, larger
  uniform float uArrive;
  varying vec3 vP, vN, vColour, vRight;
  varying vec2 vUv;
  varying vec2 vSize;
  varying float vFace, vSeed, vLit, vPull, vDeep;
  void main() {
    vDeep = max(0.0, -position.z);
    vUv = vec2(position.x, position.y);
    vSize = aSize.xy;
    vFace = aFace;
    vSeed = aLook.w;
    vColour = aLook.rgb * uArrive;
    vLit = aState.x * uArrive;
    vPull = aState.y;
    float big = 1.0 + ${f(GROW)} * max(0.0, aState.y - 1.0);
    vec2 flat_ = vec2(position.x * aSize.x, (position.y - 0.5) * aSize.y) * big;
    float c = cos(aPlace.z), s = sin(aPlace.z);
    vec2 q = vec2(c * flat_.x - s * flat_.y, s * flat_.x + c * flat_.y);
    float out_ = position.z > 0.0 ? position.z * min(aSize.x * 0.17, 0.035) : position.z * aSize.z;
    float r = ${f(RADIUS)} + aPlace.w - out_ * big - aState.y * 0.42;
    vec3 inward = vec3(-cos(aPlace.x), 0.0, -sin(aPlace.x));
    vec3 right = vec3(inward.z, 0.0, -inward.x);
    vP = -inward * r + right * q.x + vec3(0.0, aPlace.y + q.y, 0.0);
    vRight = right * c + vec3(0.0, s, 0.0);
    vec3 up = vec3(0.0, c, 0.0) - right * s;
    vN = right * 0.0 + vRight * normal.x + up * normal.y + inward * normal.z;
    gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0);
  }
`;
export const BOOK_FRAGMENT = /* glsl */ `
  ${LIGHT}
  uniform sampler2D uTitles, uNames;
  uniform float uClose; // how much of its light a drawn book keeps: less when it fills the picture
  varying vec3 vP, vN, vColour, vRight;
  varying vec2 vUv;
  varying vec2 vSize;
  varying float vFace, vSeed, vLit, vPull, vDeep;
  /** A line of a given width, whose brightness is right even when it is thinner than a pixel */
  float rule(float d, float half_, float w) { return clamp((half_ - abs(d)) / w + 0.5, 0.0, 1.0) * min(1.0, 2.0 * half_ / w); }
  void main() {
    // At the edge of a book the place can come out far beyond the book itself
    vec2 uv = clamp(vUv, vec2(-0.5, 0.0), vec2(0.5, 1.0));
    vec3 v = normalize(cameraPosition - vP);
    vec3 n = normalize(vN);
    vec3 leather = vColour;
    float seed = vSeed < 4.0 ? vSeed : (fract(vSeed) - 0.05) / 0.9; // from 4 up it also says where its name is
    float out1 = min(vPull, 1.0);
    float gold = 0.0, gleam, lit = max(vLit, 0.0), gone = max(-vLit, 0.0);
    float shade = 1.0;
    float edge = 0.0;
    float gloss = 1.0;
    float low = 0.4, band_ = 0.0; // near its foot, and the soft highlight that runs along a whole row
    vec3 inward = -normalize(vec3(vP.x, 0.0, vP.z));
    if (vFace < 0.5) {
      float u = uv.x * 2.0;                       // −1 to 1 across the spine
      float y = uv.y * vSize.y;                   // height on the spine, as a length
      float px = fwidth(y), pxu = fwidth(u);
      float fine = smoothstep(0.02, 0.004, px);    // near enough to see the small things
      vec3 up = normalize(cross(inward, vRight));
      n = normalize(inward * sqrt(max(0.02, 1.0 - 0.72 * u * u)) + vRight * u * 0.85);
      // Raised bands, each between two gold lines
      float kinds = floor(seed * 4.0);
      float bands = kinds < 1.0 ? 4.0 : kinds < 3.0 ? 5.0 : 3.0;
      float t = uv.y * (bands + 1.0);
      float k = floor(t + 0.5);
      float d = (t - k) / (bands + 1.0) * vSize.y;
      float inside = step(0.5, k) * step(k, bands + 0.5);
      float band = inside * smoothstep(0.021 + px, 0.012, abs(d));
      n = normalize(n + up * clamp(d / 0.014, -1.0, 1.0) * band * 0.75 * smoothstep(0.05, 0.012, px));
      gold = inside * (rule(d - 0.029, 0.0032, px) + rule(d + 0.029, 0.0032, px));
      gold = max(gold, rule(y - 0.028, 0.004, px) + rule(vSize.y - y - 0.028, 0.004, px));
      // A second piece of leather for the title, and lines of gilt letters too small to read
      float cell = floor(t);
      float in_ = fract(t);
      float titled = step(abs(cell - (bands - 1.0)), 0.1) * step(vSeed, 3.9);
      float patch_ = titled * smoothstep(0.10, 0.12, in_) * smoothstep(0.90, 0.88, in_);
      float dark = step(0.45, fract(seed * 7.7));
      leather = mix(leather, mix(leather * 0.28, vec3(0.13, 0.022, 0.018), step(0.8, fract(seed * 5.3))), patch_ * dark);
      float rows = fract(in_ * 5.0) - 0.5;
      float letters = step(0.22, in_) * step(in_, 0.80) * step(0.35, hash(vec2(floor(u * 5.0 + seed * 40.0), floor(in_ * 5.0) + seed * 90.0)))
        * step(abs(rows), 0.20) * step(abs(u), 0.66) * step(0.42, fract(u * 11.0)) * step(0.25, hash(vec2(floor(u * 33.0), floor(in_ * 15.0) + seed * 70.0)));
      gold += titled * letters * mix(0.16, 0.85, fine);
      // A small flower in one of the other panels
      vec2 q = vec2(u * vSize.x * 0.5, (in_ - 0.5) / (bands + 1.0) * vSize.y);
      float a = atan(q.y, q.x);
      float petal = length(q) - min(0.026, vSize.x * 0.2) * (0.72 + 0.34 * cos(a * (kinds < 2.0 ? 4.0 : 6.0)));
      float flower = clamp(-petal / max(px, 0.0015) + 0.5, 0.0, 1.0) * clamp(abs(petal + 0.011) / 0.003, 0.35, 1.0);
      gold += (1.0 - titled) * step(0.3, fract(seed * 3.1)) * flower * 0.85;
      // The nearest neighbours of the first book carry their files' own names, written down the spine
      if (vSeed >= 4.0) {
        float name = floor(vSeed - 4.0), long_ = min(3.3 * vSize.x, 0.68 * vSize.y);
        vec2 on = vec2((0.5 - uv.y) * vSize.y / long_ + 0.5, uv.x * vSize.x * 4.0 / long_ + 0.5);
        float field = step(abs(uv.y - 0.5) * vSize.y, long_ * 0.5 + 0.02);
        gold = mix(gold, 0.0, field);
        band *= 1.0 - field;
        leather = mix(leather, vColour, field);
        if (abs(on.x - 0.5) < 0.5 && abs(on.y - 0.5) < 0.5) gold = texture2D(uNames, vec2((mod(name, 3.0) + on.x) * 0.3125, 1.0 - (floor(name / 3.0) + 1.0 - on.y) * 0.078125)).r;
        n = normalize(inward * sqrt(max(0.02, 1.0 - 0.72 * u * u)) + vRight * u * 0.85 + up * clamp(d / 0.014, -1.0, 1.0) * band * 0.75 * smoothstep(0.05, 0.012, px));
      }
      #ifdef TITLES
      if (vSeed > 1.5 && vSeed < 3.5) {
        gold = inside * (rule(d - 0.029, 0.0032, px) + rule(d + 0.029, 0.0032, px)) + rule(y - 0.028, 0.004, px) + rule(vSize.y - y - 0.028, 0.004, px);
        vec4 title = texture2D(uTitles, vec2((uv.x + 0.5 + floor(vSeed - 1.5)) * 0.5, uv.y));
        gold = max(gold * (1.0 - title.g), title.r);
        leather = vColour * mix(1.0, 0.34, title.g);
      }
      #endif
      // Gilt that hands have rubbed away in places
      float worn = noise(vec2(u * 6.0 + seed * 30.0, y * 24.0 + seed * 70.0));
      gold = min(1.0, gold) * (0.55 + 0.45 * smoothstep(0.18, 0.55, worn));
      // Grain, scuffs, and paler leather where it bends
      vec2 hide = vec2(u * vSize.x, y * 2.0);
      float grain = noise(hide * 105.0 + seed * 50.0) * 0.6 + noise(hide * 260.0) * 0.4 - 0.5;
      leather *= 1.0 + grain * 0.7 * fine + 0.34 * (worn - 0.5);
      // Rubbed pale where hands and shelves have touched it: the hinges, the bands, the head and the tail
      float rub = max(smoothstep(0.70, 1.0, abs(u)), max(band * 0.8, smoothstep(0.022, 0.0, min(y, vSize.y - y))));
      leather = mix(leather, (leather + vec3(0.075, 0.050, 0.030)) * 1.35, rub * smoothstep(0.35, 0.8, noise(hide * 34.0 + seed * 9.0) * 0.6 + worn * 0.5) * (0.35 + 0.65 * fine));
      n = normalize(n + (vRight * (noise(hide * 120.0 + 9.0) - 0.5) + up * grain) * 0.34 * fine * (1.0 - gold * 0.5));
      shade = 1.0 - 0.72 * smoothstep(0.62, 1.0 + pxu * 0.5, abs(u)) * (1.0 - out1);
      shade *= mix(1.0, 0.62, smoothstep(0.10, 0.0, y) * (1.0 - out1));
      edge = smoothstep(0.6, 1.0, abs(u)) * 0.35 + smoothstep(0.05, 0.0, vSize.y - y) * 0.9;
      low = exp(-y * 5.5);
      band_ = exp(-(uv.y - 0.76) * (uv.y - 0.76) * 34.0) * (1.0 - u * u);
    } else if (vFace < 1.5) {
      // The pages from above, gilt on a few of the books
      vec3 paper = mix(vec3(0.46, 0.36, 0.22), vec3(0.55, 0.36, 0.12), step(0.72, fract(seed * 11.0)));
      float board = smoothstep(0.40, 0.42, abs(uv.x));
      float leaf = uv.x * vSize.x;
      float seen_ = smoothstep(0.004, 0.0012, fwidth(leaf));
      paper *= 0.72 + 0.28 * noise(vec2(uv.x * 60.0, seed * 9.0)) - 0.34 * seen_ * smoothstep(0.45, 0.8, noise(vec2(leaf * 720.0, vDeep * 3.0)));
      // The headband, in two threads, where the pages meet the spine
      float head = smoothstep(0.075, 0.06, vDeep);
      paper = mix(paper, mix(vec3(0.30, 0.03, 0.03), vec3(0.5, 0.42, 0.25), step(0.5, fract(leaf * 95.0))) * 0.7, head);
      leather = mix(paper, vColour, max(board, smoothstep(0.03, 0.015, vDeep)));
      shade = mix(0.55, 1.0, out1) * mix(1.0, 0.55, smoothstep(0.36, 0.41, abs(uv.x)) * (1.0 - board));
      edge = 0.55 * (1.0 - out1);
      gloss = 0.2;
    } else {
      // The cover: hidden among its neighbours, and plain leather with a gilt border when the book is drawn out
      vec2 q = vec2(vDeep * 0.5, uv.y * vSize.y);
      float px = max(fwidth(q.y), 0.0008), pxd = max(fwidth(q.x), 0.0008);
      float in1 = max(max(0.035 - q.x, q.x - 0.465), max(0.035 - q.y, q.y - vSize.y + 0.035));
      float in2 = max(max(0.055 - q.x, q.x - 0.445), max(0.055 - q.y, q.y - vSize.y + 0.055));
      gold = max(rule(in1, 0.0035, max(px, pxd)), rule(in2, 0.0015, max(px, pxd))) * out1;
      float grain = noise(q * 170.0);
      leather *= 0.8 + 0.4 * grain + 0.3 * (noise(q * 9.0) - 0.5);
      n = normalize(n + (grain - 0.5) * 0.2 * vec3(0.0, 1.0, 0.0));
      shade = mix(0.45, 1.0, out1);
      edge = 0.3 * (1.0 - out1);
    }
    float deep = mix(hollow(vP), 1.0, out1);
    vec3 dusk = vec3(0.060, 0.066, 0.092) * uQuiet;
    vec3 l = dayOn(vP, n) + lampsOn(vP, n, v, 34.0, gleam) + booksOn(vP, n) * 0.22 + shaftOn(vP, n) + dusk;
    l += vec3(0.80, 0.90, 1.0) * 0.55 * clamp(vPull - 1.0, 0.0, 1.0); // a book held out in the hall has the shaft's light on it
    vec3 c = leather * l * shade * 1.35 * deep;
    c += (leather * 1.5 + 0.010) * band_ * shade * deep * (l * 0.55 + dusk);
    vec3 r = reflect(-v, n);
    vec3 seen = around(vP, r);
    float rim = pow(1.0 - max(0.0, dot(n, v)), 4.0);
    c += (seen * (0.018 + 0.10 * rim) + LAMP * gleam * 0.045) * shade * gloss * deep;
    // Gilt: dark until it finds a lamp, then bright
    float glint = noise(vP.xy * 260.0 + vP.z * 170.0);
    vec3 metal = vec3(1.0, 0.68, 0.27) * (l * 0.24 + seen * (0.45 + 0.5 * glint) + LAMP * gleam * (0.8 + 3.6 * glint * glint)) * shade * deep;
    c = mix(c, metal, gold);
    // Lit from behind: the leather glows in its own colour, like glass, over a lamp at its foot
    float own = 0.62 + 0.62 * fract(seed * 17.0);
    float top = max(vColour.r, max(vColour.g, vColour.b));
    vec3 jewel = vColour / max(top, 0.004);
    jewel = jewel * jewel * 0.8 + jewel * 0.2;
    float glow = mix(0.24, 0.50, low) * (0.62 + 0.38 * shade);
    vec3 through = jewel * glow + (WARM * 0.42 + jewel * 0.40) * low * low + WARM * edge * 0.3 + vec3(1.0, 0.60, 0.20) * gold * 0.5;
    c += min(lit, 1.0 + 0.5 * out1) * own * mix(1.0, uClose, out1) * through;
    c += max(0.0, lit - 1.0) * (1.0 - out1) * (jewel * 0.5 + WARM * 0.9) * (0.35 + low); // the front of the wave
    c *= 1.0 - 0.93 * gone;
    gl_FragColor = vec4(clamp(c, 0.0, 4.0), 1.0);
  }
`;

/* ------------------------------------------------------------------ the floor */

export const FLOOR_VERTEX = /* glsl */ `
  varying vec3 vP;
  void main() { vP = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }
`;
export const FLOOR_FRAGMENT = /* glsl */ `
  ${LIGHT}
  uniform sampler2D uLeathers;
  varying vec3 vP;
  float cover(float d) { return clamp(-d / max(fwidth(d), 1e-5) + 0.5, 0.0, 1.0); }
  float inlay(float d, float half_) { float w = max(fwidth(d), 1e-5); return clamp((half_ - abs(d)) / w + 0.5, 0.0, 1.0) * min(1.0, 2.0 * half_ / w); }
  /** A star with sharp points: below 0 inside */
  float star(vec2 p, float points, float outer, float inner, float turn) {
    float a = atan(p.y, p.x) + turn;
    float w = TAU / points;
    a = abs(mod(a + w * 0.5, w) - w * 0.5);
    vec2 q = length(p) * vec2(cos(a), sin(a));
    vec2 tip = vec2(outer, 0.0), dip = inner * vec2(cos(w * 0.5), sin(w * 0.5));
    vec2 e = dip - tip;
    return -(e.x * (q.y - tip.y) - e.y * (q.x - tip.x)) / length(e);
  }
  void main() {
    vec2 p = vP.xz;
    float r = length(p), a = atan(p.y, p.x);
    vec3 black = vec3(0.010, 0.011, 0.014), green = vec3(0.010, 0.034, 0.028), red = vec3(0.058, 0.014, 0.012), cream = vec3(0.23, 0.18, 0.12);
    float vein = noise(p * 1.7 + noise(p * 3.1) * 2.4);
    vein = smoothstep(0.035, 0.0, abs(vein - 0.5)) * 0.5;
    // Wedges round the outside, a ring of lozenges, and a star in the middle
    float wedge = fract(a / TAU * 24.0) - 0.5;
    vec3 c = mix(black, green, cover((abs(wedge) - 0.25) * r * TAU / 24.0));
    float big = star(p, 16.0, 7.6, 4.3, 0.0), mid = star(p, 8.0, 6.4, 2.3, TAU / 32.0), small_ = star(p, 8.0, 4.2, 1.5, 0.0);
    c = mix(c, black, cover(r - 8.0));
    c = mix(c, green, cover(big));
    c = mix(c, red, cover(mid));
    c = mix(c, cream, cover(small_));
    c = mix(c, black, cover(r - 1.05));
    vec2 q = vec2((fract(a / TAU * 48.0) - 0.5) * r * TAU / 48.0, r - 8.75);
    float lozenge = (abs(q.x) * 1.25 + abs(q.y)) - 0.44;
    float girdle = cover(abs(r - 8.75) - 0.6);
    c = mix(c, mix(black, cream * 0.8, cover(lozenge)), girdle);
    float metal = inlay(big, 0.022) + inlay(mid, 0.022) + inlay(small_, 0.022) + inlay(r - 8.0, 0.03) + inlay(r - 8.15, 0.016) + inlay(r - 9.35, 0.016) + inlay(r - 9.5, 0.03) + inlay(r - 1.05, 0.03) + inlay(r - 11.3, 0.03);
    metal = min(1.0, metal);
    c += vein * 0.035 * (0.4 + c);
    vec3 n = vec3(0.0, 1.0, 0.0), v = normalize(cameraPosition - vP);
    vec3 l = dayOn(vP, n) * 0.55 + vec3(0.02);
    vec3 sun = sunOn(vP);
    l += sun * uDay * 4.5 + shaftOn(vP, n) * 0.8;
    // Light from the lowest shelves
    float s = 0.0;
    for (int i = 0; i < 6; i++) s += texture2D(uSpill, vec2(a / TAU + (float(i) - 2.5) * 0.02, 0.06)).r / 6.0;
    l += (WARM * s * 0.8 + LAMP * uLamps * 0.16) * smoothstep(3.0, 12.0, r);
    vec3 col = c * l + sun * uDay * 0.085; // the marble is bright under it even where it is black
    // The polish: follow the mirrored ray to the wall and see which books are there
    vec3 d = reflect(-v, n);
    d.xz += (vec2(noise(p * 2.3), noise(p * 2.3 + 40.0)) - 0.5) * 0.012;
    float A = dot(d.xz, d.xz), B = dot(p, d.xz), C = r * r - ${f(RADIUS * RADIUS)};
    float t = (-B + sqrt(max(0.0, B * B - A * C))) / max(A, 1e-5);
    vec3 w = vP + d * t;
    vec3 mirror;
    if (w.y < ${f(TOP)}) {
      vec2 at = wallPlace(w);
      float high = mod(w.y, ${f(STOREY)});
      float open = smoothstep(0.1, 0.25, high) * smoothstep(3.0, 2.8, high);
      vec3 book = texture2D(uLeathers, at).rgb;
      float lit = min(1.3, litAt(at));
      float around_ = fract(atan(w.z, w.x) / TAU * ${f(BAYS / LAMP.each)} - mod(storey(w.y) + 1.0, 2.0) * 0.5 + 0.5) - 0.5;
      float lamp = exp(-(around_ * around_ * 60.0 + (high - 2.4) * (high - 2.4) * 1.6));
      mirror = open * (book * (0.20 + lamp * uLamps * 1.6) + lit * (book / max(0.02, max(book.r, max(book.g, book.b))) * 0.28 + WARM * 0.30)) + LAMP * uLamps * exp(-(around_ * around_ * 3000.0 + (high - 2.5) * (high - 2.5) * 60.0)) * 2.0;
    } else {
      float at = length((vP + d * ((${f(EYE.y)} - vP.y) / max(d.y, 1e-4))).xz);
      mirror = DAY * uDay * (0.05 + 1.3 * smoothstep(${f(EYE.r)}, ${f(EYE.r - 0.5)}, at));
    }
    float rim = 0.07 + 0.8 * pow(1.0 - max(0.0, v.y), 4.0);
    col += mirror * rim * 1.5;
    col = mix(col, vec3(0.95, 0.62, 0.25) * (l * 0.55 + mirror * 0.7 + 0.015), metal);
    gl_FragColor = vec4(col, 1.0);
  }
`;

/* ------------------------------------------------------------------ window, shaft, dust, lamps, threads */

export const WINDOW_VERTEX = /* glsl */ `
  varying vec2 vQ;
  void main() { vQ = position.xz; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }
`;
export const WINDOW_FRAGMENT = /* glsl */ `
  uniform float uDay;
  varying vec2 vQ;
  float bar(float d, float half_) { float w = max(fwidth(d), 1e-5); return clamp((half_ - abs(d)) / w + 0.5, 0.0, 1.0); }
  void main() {
    float r = length(vQ) / ${f(EYE.r)};
    float a = atan(vQ.y, vQ.x) / 6.2831853;
    float bars = max(bar((fract(a * 24.0) - 0.5) * r * 1.047, 0.022) * step(0.36, r), bar((fract(a * 12.0) - 0.5) * r * 2.094, 0.03) * step(0.12, r));
    bars = max(bars, max(bar((r - 0.36) * 4.0, 0.05), max(bar((r - 0.7) * 4.0, 0.05), bar((r - 0.12) * 4.0, 0.06))));
    // The evening sky: deep blue overhead, and the last gold of the day round its edge
    vec3 sky = mix(vec3(0.10, 0.26, 0.92), vec3(0.24, 0.46, 1.0), r * r);
    sky = mix(sky, vec3(1.35, 0.68, 0.26), smoothstep(0.66, 1.02, r + 0.16 * (vQ.x * 0.6 + vQ.y * 0.8) / ${f(EYE.r)}));
    gl_FragColor = vec4(mix(sky * 1.25 * uDay, vec3(0.03, 0.022, 0.014), bars), 1.0);
  }
`;
export const SHAFT_VERTEX = /* glsl */ `
  uniform vec3 uSunFrom, uSunTo;
  varying vec3 vP, vN;
  varying float vA;
  void main() {
    vec3 c = mix(uSunFrom, uSunTo, position.y);
    vP = c + vec3(position.x, 0.0, position.z) * ${f(SHAFT)};
    vN = vec3(position.x, 0.0, position.z);
    vA = atan(position.z, position.x);
    gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0);
  }
`;
export const SHAFT_FRAGMENT = /* glsl */ `
  uniform float uDay, uTime;
  varying vec3 vP, vN;
  varying float vA;
  void main() {
    vec3 v = normalize(cameraPosition - vP);
    vec2 side = normalize(v.xz);
    float through = abs(dot(normalize(vN.xz), side));
    // Thin rays, from the gaps between the window's bars
    float rays = 0.86 + 0.14 * sin(vA * 24.0 + 1.0) * sin(vA * 7.0 + uTime * 0.05);
    // Its edges fade, and it thins a little on the way down
    float thin = mix(0.75, 1.25, vP.y / ${f(EYE.y)}) * smoothstep(3.0, 14.0, distance(cameraPosition, vP));
    gl_FragColor = vec4(vec3(0.52, 0.70, 1.0) * uDay * 0.032 * pow(through, 1.7) * rays * thin, 1.0);
  }
`;
export const DUST_VERTEX = /* glsl */ `
  attribute vec4 aMote;
  uniform vec3 uSunFrom, uSunTo;
  uniform float uTime, uRows, uDay;
  varying float vSee;
  void main() {
    float fall = fract(aMote.y - uTime * (0.0012 + 0.0022 * aMote.w));
    vec3 c = mix(uSunTo, uSunFrom, fall);
    float a = aMote.x * 6.2831853 + uTime * 0.02 * (aMote.w - 0.5) + sin(uTime * 0.11 + aMote.w * 40.0) * 0.12;
    vec3 p = c + vec3(cos(a), 0.0, sin(a)) * sqrt(aMote.z) * ${f(SHAFT * 0.97)};
    vec4 at = viewMatrix * vec4(p, 1.0);
    vSee = uDay * (0.35 + 0.65 * aMote.w) * (0.65 + 0.35 * sin(uTime * (0.4 + aMote.w) + aMote.x * 50.0)) * smoothstep(0.5, 3.0, -at.z);
    gl_PointSize = clamp(uRows * 0.030 / -at.z, 1.4, 7.0);
    gl_Position = projectionMatrix * at;
  }
`;
export const DUST_FRAGMENT = /* glsl */ `
  varying float vSee;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    gl_FragColor = vec4(vec3(1.0, 0.88, 0.7) * vSee * 0.95 * smoothstep(1.0, 0.2, d), 1.0);
  }
`;

export const LAMP_VERTEX = /* glsl */ `
  attribute vec3 aAt;
  attribute float aPart;
  varying vec3 vP, vN;
  varying float vPart, vHigh;
  void main() {
    vec3 out_ = normalize(vec3(aAt.x, 0.0, aAt.z));
    vec3 side = vec3(-out_.z, 0.0, out_.x);
    vP = aAt + out_ * position.x + vec3(0.0, position.y, 0.0) + side * position.z;
    vN = out_ * normal.x + vec3(0.0, normal.y, 0.0) + side * normal.z;
    vPart = aPart;
    vHigh = position.y;
    gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0);
  }
`;
export const LAMP_FRAGMENT = /* glsl */ `
  ${LIGHT}
  varying vec3 vP, vN;
  varying float vPart, vHigh;
  void main() {
    vec3 v = normalize(cameraPosition - vP), n = normalize(vN);
    if (dot(n, v) < 0.0) n = -n;
    vec3 c;
    if (vPart > 1.5) c = vec3(1.0, 0.70, 0.34) * (0.05 + uLamps * 3.2); // the bulb
    else if (vPart > 0.5 && dot(cameraPosition - vP, vN) < 0.0) c = vec3(1.0, 0.60, 0.24) * (0.03 + uLamps * mix(0.55, 1.5, smoothstep(0.06, -0.03, vHigh))); // inside the shade
    else {
      vec3 e = dayOn(vP, n) + shaftOn(vP, n) + booksOn(vP, n) * 0.5;
      // Spun brass: one long bright streak down it, a dimmer one beside that, and the finest turning marks
      vec3 out_ = normalize(vec3(vP.x, 0.0, vP.z));
      float a = dot(reflect(-v, n), normalize(vec3(out_.z, 0.35, -out_.x) - out_ * 0.5));
      float streak = 0.10 + 1.25 * exp(-(a - 0.72) * (a - 0.72) * 60.0) + 0.38 * exp(-(a + 0.35) * (a + 0.35) * 22.0);
      streak *= 0.92 + 0.08 * sin(vHigh * 2600.0) * smoothstep(0.0012, 0.0004, fwidth(vHigh));
      c = vec3(0.92, 0.60, 0.235) * (vec3(1.0, 0.72, 0.42) * uLamps * streak * 0.85 + e * 0.35);
    }
    gl_FragColor = vec4(c, 1.0);
  }
`;

/** A thread of light: a strip that is always the same few pixels wide, drawn out from its first end */
export const THREAD_VERTEX = /* glsl */ `
  attribute vec3 aNext;
  attribute vec3 aRun; // place along the thread, which side, and when it starts
  uniform float uAspect, uRows;
  varying float vAlong, vSide, vStart, vFar;
  void main() {
    vec4 a = projectionMatrix * viewMatrix * vec4(position, 1.0), b = projectionMatrix * viewMatrix * vec4(aNext, 1.0);
    vec2 d = b.xy / max(b.w, 0.05) - a.xy / max(a.w, 0.05);
    d.x *= uAspect;
    d = normalize(d + 1e-6);
    a.xy += vec2(-d.y / uAspect, d.x) * aRun.y * 4.6 / uRows * a.w * 1.6;
    vAlong = aRun.x;
    vSide = aRun.y;
    vStart = aRun.z;
    vFar = a.w;
    gl_Position = a;
  }
`;
export const THREAD_FRAGMENT = /* glsl */ `
  uniform float uGrow, uFade;
  varying float vAlong, vSide, vStart, vFar;
  void main() {
    float head = clamp((uGrow - vStart) / 1.6, 0.0, 1.0) * 1.02;
    if (vAlong > head) discard;
    float core = exp(-vSide * vSide * 26.0), halo = exp(-vSide * vSide * 4.0) * 0.12;
    float tip = exp(-(head - vAlong) * 26.0) * step(head, 1.015);
    float b = (core + halo) * (0.42 + 1.5 * tip) * uFade * mix(1.0, 0.36, smoothstep(3.0, 18.0, vFar)) * smoothstep(0.6, 1.6, vFar);
    gl_FragColor = vec4(vec3(1.0, 0.63, 0.25) * b, 1.0);
  }
`;
