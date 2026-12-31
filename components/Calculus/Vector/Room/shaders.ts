import { BREEZE } from '@/lib/calculus/barley';

const f = (n: number) => n.toFixed(6);

/** Most whirls and outflows at one time */
export const SLOTS = 12;
/** The square of ground on which a loop can be laid: its left edge, its near edge and its side, in metres */
export const GROUND = { x: -46, y: -2, side: 92 };

/** The same wind as `windAt` in lib/calculus/barley.ts, and the gusts that change how far the stalks lean, never which way */
const WIND = /* glsl */ `
  uniform vec4 uWhirls[${SLOTS}]; // where, core size, unused
  uniform vec2 uPowers[${SLOTS}]; // turning and spreading
  uniform float uTime;
  vec2 wind(vec2 p) {
    vec2 v = vec2(${f(BREEZE.u)} + ${f(BREEZE.a)} * sin(${f(BREEZE.k)} * p.y + ${f(BREEZE.c)}), ${f(BREEZE.v)} + ${f(BREEZE.b)} * sin(${f(BREEZE.m)} * p.x));
    for (int i = 0; i < ${SLOTS}; i++) {
      vec2 d = p - uWhirls[i].xy;
      float rr = dot(d, d) + 1e-3;
      float g = (1.0 - exp(-rr / (uWhirls[i].z * uWhirls[i].z))) / (6.2831853 * rr);
      v += g * (uPowers[i].x * vec2(-d.y, d.x) + uPowers[i].y * d);
    }
    return v;
  }
  float hash(vec2 p) { p = fract(p * vec2(0.1031, 0.1137)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.31); }
  float noise(vec2 p) {
    vec2 i = floor(p), u = fract(p);
    u = u * u * (3.0 - 2.0 * u);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
  }
  float gust(vec2 p) {
    vec2 q = p - vec2(4.2, 0.9) * uTime;
    float broad = noise(q * vec2(0.15, 0.075));
    return smoothstep(0.30, 0.85, broad) * 0.75 + 0.25 * noise(q * vec2(0.55, 0.30) + 7.0);
  }
  /** How far from upright a stalk is bent, in radians */
  float leaning(float speed, float blown) { return 1.40 * (1.0 - exp(-speed * (0.30 + 0.34 * blown))); }
`;

const SKY = /* glsl */ `
  uniform vec3 uSun;
  vec3 skylight(vec3 d) {
    float h = max(d.z, 0.0);
    float s = dot(normalize(d.xy + 1e-5), normalize(uSun.xy)) * 0.5 + 0.5;
    float near = pow(s, 14.0);
    vec3 c = vec3(0.0050, 0.0060, 0.022);
    c = mix(c, vec3(0.030, 0.021, 0.075), exp(-h * 5.0));
    c = mix(c, vec3(0.30, 0.060, 0.082), exp(-h * 9.5) * (0.25 + 0.75 * near));
    c = mix(c, vec3(1.35, 0.42, 0.080), exp(-h * 17.0) * (0.14 + 0.86 * pow(s, 22.0)));
    float a = max(dot(d, uSun), 0.0);
    return c + vec3(1.0, 0.46, 0.12) * 0.30 * pow(a, 120.0);
  }
`;

/** Light on straw. A strand lying across the light catches it; one that points at the sun does not. */
const STRAW = /* glsl */ `
  vec3 straw(vec3 tangent, vec3 toEye, vec3 body, float clear, float through) {
    float along = dot(tangent, uSun);
    float across = 1.0 - along * along;
    float m = along + dot(tangent, toEye);
    float shine = exp(-m * m / 0.10);
    float facing = max(dot(-toEye, uSun), 0.0);
    float lit = mix(across * across * across, 1.0, 0.10) * clear;
    // Violet in the shade, straw where the light grazes, gold where it runs along the strands
    vec3 c = body * vec3(0.036, 0.024, 0.088) * (0.35 + 0.65 * clear);
    c += body * vec3(1.0, 0.43, 0.13) * lit * 0.13;
    c += body * vec3(1.0, 0.60, 0.25) * lit * lit * shine * (0.62 + 0.95 * facing);
    // The rose of the upper sky lies along the strands that turn towards it
    float up = dot(tangent, normalize(toEye + vec3(0.0, 0.25, 1.0)));
    c += vec3(0.24, 0.060, 0.115) * exp(-up * up / 0.05) * clear * clear * (0.10 + 0.5 * (1.0 - across));
    c += vec3(1.0, 0.56, 0.24) * through * lit * pow(facing, 4.0);
    return c;
  }
  /** The crest of each furrow stands a little proud, and the last light runs along it */
  vec3 crest(vec3 tangent, vec3 body, float furrow, float clear) {
    float top = smoothstep(0.50, 0.95, furrow);
    float along = abs(dot(tangent, uSun));
    return body * mix(vec3(1.0, 0.56, 0.22), vec3(1.0, 0.34, 0.30), along) * top * top * clear * 0.70;
  }
  vec3 hazy(vec3 c, vec3 eyeToPoint) {
    float d = length(eyeToPoint);
    vec3 air = skylight(normalize(vec3(eyeToPoint.xy, 0.05 * d)));
    return mix(c, air * 0.30, 1.0 - exp(-d * d / (d + 40.0) / 95.0));
  }
`;

/** The colours of the loop’s light, and of the ground inside it */
const GLOW = /* glsl */ `
  const vec3 LAMP = vec3(1.0, 0.82, 0.58);
  vec3 within(float amount) {
    // Anticlockwise or outward is rose, the other way is blue
    float a = abs(amount);
    return (amount > 0.0 ? vec3(1.0, 0.30, 0.24) : vec3(0.22, 0.36, 1.0)) * a / (a + 5.0);
  }
`;

/** The marks laid on the ground: red is the loop's light close by, blue its light further off, green how often the loop goes round */
const MARKS = /* glsl */ `
  uniform sampler2D uMarks;
  uniform sampler2D uComb;
  uniform float uLoop;   // how bright the loop is
  uniform vec2 uSwept;   // the inside is lit up to this x, and by how much
  uniform float uKind;   // 0 turning, 1 spreading
  float combed(vec2 p) {
    vec2 uv = (p - vec2(${f(GROUND.x)}, ${f(GROUND.y)})) / ${f(GROUND.side)};
    vec2 rim = smoothstep(0.0, 0.06, uv) * smoothstep(1.0, 0.90, uv);
    // Past the edge of the map the wind is nearly straight, and so are the furrows
    float beyond = noise(vec2(p.x * 0.05, p.y * 0.13)) * 0.65 + noise(vec2(p.x * 0.14, p.y * 0.42)) * 0.35;
    return mix(0.25 + 0.5 * smoothstep(0.2, 0.8, beyond), texture2D(uComb, clamp(uv, 0.0, 1.0)).r, rim.x * rim.y);
  }
  /** x, y the loop's light near and far; z how much the ground inside turns or spreads */
  vec3 marks(vec2 p) {
    vec2 uv = (p - vec2(${f(GROUND.x)}, ${f(GROUND.y)})) / ${f(GROUND.side)};
    if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return vec3(0.0);
    vec3 m = texture2D(uMarks, uv).rgb;
    float dense = 0.0;
    for (int i = 0; i < ${SLOTS}; i++) {
      vec2 d = p - uWhirls[i].xy;
      float a = uWhirls[i].z * uWhirls[i].z;
      dense += mix(uPowers[i].x, uPowers[i].y, uKind) * exp(-dot(d, d) / a) / (3.14159 * a);
    }
    float inside = m.g * uSwept.y * (1.0 - smoothstep(uSwept.x - 0.25, uSwept.x + 0.05, p.x));
    return vec3(m.r * uLoop, m.b * uLoop, inside * dense);
  }
`;

export const STALK_VERTEX = /* glsl */ `
  attribute vec2 aFan;   // for awns: where on the ear, and which way out
  attribute vec4 aRoot;  // where it stands, its thickness, its length
  attribute vec4 aWild;  // four random numbers
  uniform float uPixel;  // the size of a pixel, at one metre away
  uniform float uStill;
  uniform float uGrown;
  varying vec3 vTangent;
  varying vec3 vPlace;
  varying vec3 vMarks;
  varying vec4 vAt;      // along the part, across it, which part, how high up the stalk
  varying vec3 vTone;
  varying float vCover;
  ${WIND} ${MARKS}
  vec3 dir;
  vec3 heading(float a) { return dir * sin(a) + vec3(0.0, 0.0, cos(a)); }
  /** Along an arc that starts at angle a from upright and bends by b over its length l */
  vec3 arc(float a, float b, float l, float t) {
    b = abs(b) < 1e-3 ? 1e-3 : b;
    float e = a + b * t;
    return (dir * (cos(a) - cos(e)) + vec3(0.0, 0.0, sin(e) - sin(a))) * l / b;
  }
  void main() {
    vec2 root = aRoot.xy;
    vec2 v = wind(root);
    float speed = length(v);
    float blown = gust(root);
    float quiver = sin(uTime * (3.1 + 2.0 * aWild.x) + aWild.y * 6.28) + 0.6 * sin(uTime * (6.3 + aWild.w) + aWild.z * 6.28);
    float comb = combed(root);
    float lean = leaning(speed, blown) * (0.93 + 0.14 * aWild.x) + 0.05 + 0.022 * quiver * uStill + (0.5 - comb) * 0.42 * smoothstep(1.0, 4.0, speed);
    // No two stalks are quite alike, least of all where the wind is weak
    float turn = (aWild.y - 0.5) * (0.16 + 1.5 * exp(-speed * 1.1)) + 0.03 * quiver * uStill;
    vec2 along = speed > 1e-4 ? v / speed : vec2(1.0, 0.0);
    dir = vec3(along.x * cos(turn) - along.y * sin(turn), along.x * sin(turn) + along.y * cos(turn), 0.0);

    // Those kept short for the first view grow as the eye leaves them
    float tall = aRoot.w < 0.5 ? aRoot.w * (1.0 + 2.2 * uGrown) : aRoot.w;
    float stem = tall * 0.87, ear = 0.115;
    float t = position.x;
    float part = position.z;
    float nod = (0.55 + 0.5 * aWild.z) * (1.0 - 0.35 * lean);
    vec3 p = vec3(root, 0.0);
    vec3 tangent;
    float wide;
    float high = 0.0;
    if (part < 0.5) {
      p += arc(0.0, lean, stem, t);
      tangent = heading(lean * t);
      wide = 0.0024 * (1.15 - 0.4 * t);
      high = t * 0.86;
    } else if (part < 1.5) {
      p += arc(0.0, lean, stem, 1.0) + arc(lean, nod, ear, t);
      tangent = heading(lean + nod * t);
      wide = 0.0078 * pow(max(sin(3.14159 * (0.07 + 0.90 * t)), 0.0), 0.55);
      high = 0.9 + 0.1 * t;
    } else if (part < 2.5) {
      float s = aFan.x;
      p += arc(0.0, lean, stem, 1.0) + arc(lean, nod, ear, s);
      vec3 axis = heading(lean + nod * s);
      vec3 side = vec3(-dir.y, dir.x, 0.0);
      vec3 out_ = cos(aFan.y) * cross(side, axis) + sin(aFan.y) * side;
      float open = 0.16 + 0.10 * aWild.w;
      tangent = normalize(axis + out_ * open + dir * 0.10 * t + vec3(0.0, 0.0, -0.10 * t));
      p += (axis + out_ * (open * (0.35 + 0.65 * t)) + (dir - vec3(0.0, 0.0, 1.0)) * 0.05 * t) * t * 0.165 * (0.8 + 0.4 * fract(aFan.y * 3.7 + aWild.x)) + out_ * 0.005;
      wide = 0.00075 * (1.15 - t);
      high = 1.0;
    } else {
      // A dry leaf that leaves the stem and hangs
      p += arc(0.0, lean, stem, aFan.x);
      float way = aFan.y + aWild.w * 6.28;
      dir = vec3(cos(way), sin(way), 0.0);
      p += arc(0.5, 1.9, 0.24, t);
      tangent = heading(0.5 + 1.9 * t);
      wide = 0.0055 * sin(3.14159 * (0.12 + 0.88 * t));
      high = aFan.x * 0.86;
    }
    vec3 look = cameraPosition - p;
    float far = length(look);
    vec3 across = cross(look / far, tangent);
    across /= max(length(across), 0.05);
    float real = wide * aRoot.z;
    float least = uPixel * far * (part > 1.5 && part < 2.5 ? 0.70 : 0.60);
    float half_ = max(real, least);
    vCover = clamp(real / least, 0.0, 1.0);
    p += across * half_ * position.y;
    vTangent = tangent;
    vPlace = p;
    vMarks = marks(p.xy);
    // Short stalks stand in the shade of the others
    vAt = vec4(t, position.y, part, high * smoothstep(0.1, 0.8, tall));
    vTone = vec3(aWild.xz, comb);
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
  }
`;

export const STALK_FRAGMENT = /* glsl */ `
  varying vec3 vTangent;
  varying vec3 vPlace;
  varying vec3 vMarks;
  varying vec4 vAt;
  varying vec3 vTone;
  varying float vCover;
  ${SKY} ${STRAW} ${GLOW}
  void main() {
    // On strips thinner than a pixel these can be guessed far outside the strip
    vec4 at = vec4(clamp(vAt.x, 0.0, 1.0), clamp(vAt.y, -1.0, 1.0), vAt.z, clamp(vAt.w, 0.0, 1.0));
    vec3 toEye = normalize(cameraPosition - vPlace);
    vec3 t = normalize(vTangent);
    float part = at.z;
    float round_ = sqrt(max(1.0 - at.y * at.y, 0.0));
    float cover = clamp(vCover, 0.0, 1.0);
    float furrow = vTone.z;
    vec3 body = mix(vec3(0.62, 0.35, 0.13), vec3(0.80, 0.52, 0.25), vTone.x);
    float through = 0.05;
    float clear = smoothstep(0.10, 1.0, at.w);
    clear = mix(clear * clear, clear, 0.35) * mix(0.20, 1.25, smoothstep(0.15, 0.9, furrow));
    if (part > 0.5 && part < 1.5) {
      // Grains in two slanting rows
      float fine = 1.0 - smoothstep(0.35, 1.1, fwidth(at.y));
      float row = fract(at.x * 11.0 - abs(at.y) * 0.9 + step(0.0, at.y) * 0.5);
      float grain = smoothstep(0.0, 0.30, row) * (1.0 - smoothstep(0.62, 1.0, row));
      body = mix(vec3(0.72, 0.42, 0.17), vec3(0.95, 0.62, 0.30), vTone.y);
      body *= mix(1.0, (0.34 + 0.95 * grain) * (0.45 + 0.55 * smoothstep(0.02, 0.22, abs(at.y))), fine);
      body *= mix(1.0, 0.62, fine);
      through = mix(0.10, 0.03 + 0.95 * pow(abs(at.y), 5.0) * (0.4 + 0.6 * grain), fine);
    } else if (part > 1.5 && part < 2.5) {
      body = vec3(1.0, 0.68, 0.38);
      through = 1.15 * (0.55 + 0.45 * at.x);
      cover *= 1.0 - 0.6 * at.x;
    } else if (part > 2.5) {
      body *= vec3(0.75, 0.62, 0.55);
      through = 0.12;
    } else body *= 0.55 + 0.45 * round_;
    vec3 c = straw(t, toEye, body, clear, through) + crest(t, body, furrow, clear * clear);
    // The loop lies low among the stalks and lights them from within
    float low = (vPlace.z - 0.30) / 0.34;
    low = exp(-low * low);
    c += LAMP * body * (vMarks.x * (0.35 + 1.5 * low) + vMarks.y * 0.24) * (0.35 + 0.65 * round_);
    c += within(vMarks.z) * body * (0.22 + 0.30 * clear) * (0.4 + 0.6 * round_);
    c = hazy(c, vPlace - cameraPosition);
    gl_FragColor = vec4(c, cover);
  }
`;

export const FIELD_VERTEX = /* glsl */ `
  uniform vec2 uGone; // the stalks thin out between these distances
  varying vec3 vPlace;
  void main() {
    vPlace = (modelMatrix * vec4(position, 1.0)).xyz;
    float d = length(vPlace.xy - cameraPosition.xy);
    vPlace.z = 0.66 * smoothstep(uGone.x, uGone.y, d);
    gl_Position = projectionMatrix * viewMatrix * vec4(vPlace, 1.0);
  }
`;

/** Beyond the stalks, a carpet that bends and shines by the same wind */
export const FIELD_FRAGMENT = /* glsl */ `
  uniform vec2 uGone;
  varying vec3 vPlace;
  ${WIND} ${SKY} ${STRAW} ${GLOW} ${MARKS}
  void main() {
    vec2 p = vPlace.xy;
    vec3 look = cameraPosition - vPlace;
    vec3 toEye = normalize(look);
    float d = length(look.xy);
    float there = smoothstep(uGone.x, uGone.y, d);
    vec2 v = wind(p);
    float speed = length(v);
    vec2 along = v / max(speed, 1e-3);
    float lean = leaning(speed, gust(p));
    vec3 t = vec3(along * sin(lean + 0.25), cos(lean + 0.25));
    float lines = combed(p);
    vec3 body = mix(vec3(0.70, 0.42, 0.17), vec3(0.86, 0.56, 0.27), noise(p * 0.3));
    vec3 c = straw(t, toEye, body, mix(0.10, 0.88, there) * mix(1.0, 0.24, smoothstep(65.0, 260.0, d)) * mix(0.20, 1.25, smoothstep(0.15, 0.9, lines)), 0.06 * there) + crest(t, body, lines, there * 0.8);
    vec3 m = marks(p);
    c += LAMP * body * (m.x * 0.55 + m.y * 0.16) + within(m.z) * body * 0.10;
    gl_FragColor = vec4(hazy(c, -look), 1.0);
  }
`;

export const SKY_VERTEX = /* glsl */ `
  varying vec3 vWay;
  void main() {
    vWay = position;
    vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0);
    gl_Position = p.xyww;
  }
`;

export const SKY_FRAGMENT = /* glsl */ `
  varying vec3 vWay;
  ${SKY}
  float hash(vec2 p) { p = fract(p * vec2(0.1031, 0.1137)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.31); }
  float noise(vec2 p) {
    vec2 i = floor(p), u = fract(p);
    u = u * u * (3.0 - 2.0 * u);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
  }
  float clouds(vec2 p) { return noise(p) * 0.5 + noise(p * 2.1 + 3.0) * 0.27 + noise(p * 4.3 + 9.0) * 0.15 + noise(p * 8.9) * 0.08; }
  void main() {
    vec3 d = normalize(vWay);
    vec3 c = skylight(d);
    // The sun has just gone down behind the hills
    c += vec3(0.60, 0.19, 0.035) * exp(-acos(clamp(dot(d, uSun), -1.0, 1.0)) * 22.0);
    float turn = atan(d.x, d.y);
    // Long thin clouds, lit from below
    float bank = smoothstep(0.50, 0.78, clouds(vec2(turn * 3.2 + 2.0, d.z * 34.0 + turn * 0.8)));
    float under = smoothstep(0.50, 0.78, clouds(vec2(turn * 3.2 + 2.0, d.z * 34.0 + turn * 0.8 - 0.22)));
    float band = smoothstep(0.015, 0.05, d.z) * (1.0 - smoothstep(0.10, 0.24, d.z));
    float sunny = pow(max(dot(normalize(d.xy), normalize(uSun.xy)), 0.0), 6.0);
    c = mix(c, vec3(0.040, 0.021, 0.050) + vec3(0.62, 0.17, 0.09) * max(bank - under * 0.8, 0.0) * (0.2 + 0.8 * sunny), bank * band * 0.62);
    // Far hedges and low hills
    float hill = 0.003 + 0.009 * noise(vec2(turn * 5.0, 1.0)) + 0.0030 * noise(vec2(turn * 60.0, 4.0)) + 0.002 * noise(vec2(turn * 190.0, 8.0));
    float edge = max(fwidth(d.z), 1e-4);
    vec3 hills = skylight(vec3(d.xy, 0.012)) * 0.17 + vec3(0.006, 0.004, 0.010);
    c = mix(hills, c, smoothstep(hill - edge, hill + edge, d.z));
    vec2 cell = floor(vec2(turn, d.z) * 150.0);
    vec2 in_ = fract(vec2(turn, d.z) * 150.0) - 0.5;
    float star = step(0.986, hash(cell + 40.0)) * smoothstep(0.16, 0.0, length(in_)) * smoothstep(0.16, 0.45, d.z);
    gl_FragColor = vec4(c + star * vec3(0.5, 0.55, 0.7) * hash(cell + 3.0), 1.0);
  }
`;

export const SEED_VERTEX = /* glsl */ `
  attribute vec3 aAt;
  attribute vec3 aGo;   // which way it drifts, and how brightly it shows
  uniform float uPixel;
  varying vec2 vAt;
  varying float vBright;
  varying float vFine;
  void main() {
    vec3 look = cameraPosition - aAt;
    float far = length(look);
    vec3 go = vec3(aGo.xy, 0.0);
    vec3 across = normalize(cross(look / far, normalize(go + vec3(1e-4, 0.0, 0.0))));
    float half_ = max(0.016, uPixel * far * 1.1);
    float tail = position.x < 0.0 ? length(go) * 0.10 : 0.0;
    vec3 p = aAt + across * position.y * half_ + normalize(go + vec3(1e-4, 0.0, 0.0)) * (position.x * half_ - tail);
    vAt = position.xy;
    vFine = smoothstep(0.004, 0.012, 0.016 / far);
    vBright = aGo.z * min(1.0, 0.016 / (uPixel * far * 1.1) + 0.45) * smoothstep(4.0, 11.0, far);
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
  }
`;

export const SEED_FRAGMENT = /* glsl */ `
  varying vec2 vAt;
  varying float vBright;
  varying float vFine;
  void main() {
    float head = exp(-dot(vAt - vec2(0.55, 0.0), vAt - vec2(0.55, 0.0)) * 9.0);
    float tail = exp(-vAt.y * vAt.y * 7.0) * smoothstep(-1.0, 0.6, vAt.x) * smoothstep(1.0, 0.5, vAt.x) * 0.28;
    gl_FragColor = vec4(vec3(1.0, 0.70, 0.42) * vBright * (head * 1.1 + tail), 1.0);
  }
`;

export const LOOP_VERTEX = /* glsl */ `
  attribute vec4 aEnds;
  attribute vec2 aGone;  // how far round its two ends are, from 0 to 1
  uniform float uPixel;
  uniform float uHigh;
  uniform float uWide;
  varying vec3 vCap;     // along and across in half widths, and the length
  varying float vGone;
  void main() {
    vec3 a = vec3(aEnds.xy, uHigh), b = vec3(aEnds.zw, uHigh);
    vec3 middle = (a + b) * 0.5;
    vec3 look = cameraPosition - middle;
    float far = length(look);
    float half_ = max(uWide, uPixel * far * 1.7);
    vec3 way = b - a;
    float long_ = max(length(way), 1e-5);
    way /= long_;
    vec3 across = normalize(cross(look, way));
    float x = position.x < 0.0 ? -half_ : long_ + half_;
    vCap = vec3(x / half_, position.y, long_ / half_);
    vGone = mix(aGone.x, aGone.y, clamp(x / long_, 0.0, 1.0));
    gl_Position = projectionMatrix * viewMatrix * vec4(a + way * x + across * position.y * half_, 1.0);
  }
`;

export const LOOP_FRAGMENT = /* glsl */ `
  uniform float uDrawn;
  uniform float uHead;   // where the walker is
  uniform float uBright;
  varying vec3 vCap;
  varying float vGone;
  void main() {
    if (vGone > uDrawn) discard;
    float d = length(vec2(vCap.x - clamp(vCap.x, 0.0, vCap.z), vCap.y));
    float line = smoothstep(0.62, 0.22, d) + 0.16 * smoothstep(1.0, 0.0, d);
    float behind = uHead < 0.0 ? 0.0 : exp(-fract(uHead - vGone + 1.0) * 16.0);
    gl_FragColor = vec4(mix(vec3(1.0, 0.68, 0.34), vec3(1.0, 0.90, 0.72), min(1.0, line * 0.6 + behind)) * line * uBright * (0.80 + 1.5 * behind), 1.0);
  }
`;

export const LAMP_VERTEX = /* glsl */ `
  uniform vec3 uAt;
  uniform float uPixel;
  varying vec2 vAt;
  void main() {
    vAt = position.xy;
    vec4 p = viewMatrix * vec4(uAt, 1.0);
    p.xy += position.xy * max(0.42, uPixel * -p.z * 9.0);
    gl_Position = projectionMatrix * p;
  }
`;

export const LAMP_FRAGMENT = /* glsl */ `
  uniform float uBright;
  varying vec2 vAt;
  void main() {
    float r = length(vAt);
    float c = smoothstep(0.13, 0.05, r) * 2.4 + 0.30 * exp(-r * 6.5) * smoothstep(1.0, 0.5, r);
    gl_FragColor = vec4(vec3(1.0, 0.82, 0.56) * c * uBright, 1.0);
  }
`;

export const MARK_VERTEX = /* glsl */ `
  attribute vec4 aEnds;
  varying vec2 vPlace;
  varying vec4 vEnds;
  void main() {
    vec2 a = aEnds.xy, b = aEnds.zw;
    vec2 way = b - a;
    float l = max(length(way), 1e-5);
    way /= l;
    vPlace = a + way * (position.x < 0.0 ? -2.6 : l + 2.6) + vec2(-way.y, way.x) * position.y * 2.6;
    vEnds = aEnds;
    gl_Position = vec4((vPlace - vec2(${f(GROUND.x)}, ${f(GROUND.y)})) / ${f(GROUND.side)} * 2.0 - 1.0, 0.0, 1.0);
  }
`;

export const MARK_FRAGMENT = /* glsl */ `
  varying vec2 vPlace;
  varying vec4 vEnds;
  void main() {
    vec2 way = vEnds.zw - vEnds.xy, p = vPlace - vEnds.xy;
    float d = length(p - way * clamp(dot(p, way) / max(dot(way, way), 1e-9), 0.0, 1.0));
    float end = smoothstep(2.6, 1.6, d);
    gl_FragColor = vec4(exp(-d * d / 0.05) + 0.35 * exp(-d / 0.24) * end, 0.0, exp(-d / 0.75) * end, 1.0);
  }
`;

export const ROUND_VERTEX = /* glsl */ `
  varying vec2 vPlace;
  void main() { vPlace = position.xy; gl_Position = vec4((position.xy - vec2(${f(GROUND.x)}, ${f(GROUND.y)})) / ${f(GROUND.side)} * 2.0 - 1.0, 0.0, 1.0); }
`;
/** A fan of triangles from one corner of the loop: adding plus or minus one for each counts how often the loop goes round */
export const ROUND_FRAGMENT = /* glsl */ `
  void main() { gl_FragColor = vec4(0.0, gl_FrontFacing ? 1.0 : -1.0, 0.0, 0.0); }
`;

/** Random patches averaged along the stream through each place */
export const COMB_FRAGMENT = /* glsl */ `
  varying vec2 vPlace;
  ${WIND}
  float patches(vec2 p) { return 0.62 * noise(p * 2.3) + 0.38 * noise(p * 5.2 + 11.0); }
  void main() {
    float sum = patches(vPlace), weight = 1.0;
    for (int way = -1; way <= 1; way += 2) {
      vec2 p = vPlace;
      for (int i = 1; i <= 16; i++) {
        vec2 v = wind(p);
        p += float(way) * 0.27 * v / (length(v) + 0.15);
        float w = 1.0 - float(i) / 17.0;
        sum += patches(p) * w;
        weight += w;
      }
    }
    gl_FragColor = vec4(clamp((sum / weight - 0.5) * 3.6 + 0.5, 0.0, 1.0), 0.0, 0.0, 1.0);
  }
`;

export const WHEEL_VERTEX = /* glsl */ `
  attribute vec3 aTint;
  varying vec3 vPlace;
  varying vec3 vNormal;
  varying vec3 vTint;
  void main() {
    vec4 p = modelMatrix * vec4(position, 1.0);
    vPlace = p.xyz;
    vNormal = mat3(modelMatrix) * normal;
    vTint = aTint;
    gl_Position = projectionMatrix * viewMatrix * p;
  }
`;

export const WHEEL_FRAGMENT = /* glsl */ `
  uniform float uThere;
  varying vec3 vPlace;
  varying vec3 vNormal;
  varying vec3 vTint;
  ${SKY} ${STRAW}
  void main() {
    vec3 toEye = normalize(cameraPosition - vPlace);
    vec3 n = normalize(vNormal);
    if (dot(n, toEye) < 0.0) n = -n;
    float front = max(dot(n, uSun), 0.0);
    float back = max(-dot(n, uSun), 0.0);
    vec3 half_ = normalize(uSun + toEye);
    vec3 c = vTint * (vec3(0.13, 0.10, 0.19) * (0.55 + 0.45 * n.z) + vec3(1.0, 0.55, 0.25) * (front * 0.9 + back * 0.85));
    c += vec3(1.0, 0.62, 0.34) * pow(max(dot(n, half_), 0.0), 40.0) * 0.12;
    c += vTint * vec3(1.0, 0.6, 0.5) * pow(1.0 - max(dot(n, toEye), 0.0), 3.0) * 0.2;
    gl_FragColor = vec4(hazy(c, vPlace - cameraPosition), uThere);
  }
`;
