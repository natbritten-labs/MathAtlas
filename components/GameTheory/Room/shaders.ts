/** Half the width of the courtyard: the players, and then a stone border */
export const BORDER = 3.5;
/** How large a star is drawn, so that there is a joint around it */
export const STAR = 0.965;
/** Thickness of a tile */
export const THICK = 0.11;
/** Height of the crosses between the stars: the joints are shallow */
const BED = 0.075;

const COMMON = /* glsl */ `
  precision highp float;
  uniform sampler2D uPlayers; // for each player: its mood before and now (see mosaic.ts), when it began to change, and for how long
  uniform float uNow, uSize, uHalf, uShow, uTurning, uPixel;
  uniform vec3 uEye, uMoon;
  const float PI = 3.14159265;

  float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float ease(float x) { x = clamp(x, 0.0, 1.0); return x * x * x * (x * (x * 6.0 - 15.0) + 10.0); }
  vec4 player(vec2 cell) {
    vec2 at = cell + (uSize - 1.0) * 0.5;
    if (at.x < -0.5 || at.y < -0.5 || at.x > uSize - 0.5 || at.y > uSize - 0.5) return vec4(9.0, 9.0, -9.0, 1.0);
    return texelFetch(uPlayers, ivec2(at + 0.5), 0);
  }
  float moved(vec4 k) { return ease((uNow - k.z) / k.w); }
  bool turns(vec4 k) { return k.x * k.y < 0.0; }
  float lift(float m) { return 0.62 * sin(PI * m); }
  // Tiles turn away from the middle of the floor, about a line that leaves the star's outline as it was
  vec2 axle(vec2 cell) {
    float a = floor(atan(cell.y, cell.x + 1e-4) / (PI / 4.0) + 0.5) * (PI / 4.0);
    return vec2(-sin(a), cos(a));
  }

  // ---- glazes. Turquoise deepens to lapis and gold to garnet, the longer a player goes on doing the same.
  vec3 glaze(float mood) {
    float a = abs(mood);
    vec3 c = mood > 0.0
      ? mix(mix(vec3(0.010, 0.40, 0.42), vec3(0.008, 0.17, 0.50), smoothstep(1.0, 2.0, a)), vec3(0.006, 0.055, 0.36), smoothstep(2.0, 4.0, a))
      : mix(mix(vec3(0.98, 0.47, 0.050), vec3(0.62, 0.060, 0.012), smoothstep(1.0, 2.0, a)), vec3(0.36, 0.008, 0.018), smoothstep(2.0, 4.0, a));
    return mix(c, mood > 0.0 ? vec3(0.006, 0.028, 0.235) : vec3(0.205, 0.003, 0.020), smoothstep(4.0, 9.0, a));
  }
  float lustre(float mood) { return mood < 0.0 ? smoothstep(-2.0, -1.0, mood) : 0.0; }
  // Thin cloud drifting past the moon
  float cloud(vec2 p) {
    p = p * 0.075 + uNow * vec2(0.021, 0.013);
    float v = sin(p.x + 1.3 * sin(p.y * 0.8)) * sin(p.y * 1.1 + 1.1 * sin(p.x * 0.7 + 2.0)) + 0.5 * sin(p.x * 2.1 - p.y * 1.4 + 1.0);
    return 0.5 + 0.36 * v;
  }

  // ---- the courtyard, as seen along a ray. Its reflection in the floor comes from the same place.
  float opening(vec2 q, float a, float spring) {
    q.x = abs(q.x);
    return q.y < spring ? q.x - a : length(vec2(q.x + 0.55 * a, q.y - spring)) - 1.55 * a;
  }
  vec3 sky(vec3 d) {
    float up = max(d.y, 0.0);
    vec3 c = mix(vec3(0.016, 0.045, 0.15), vec3(0.004, 0.010, 0.040), smoothstep(0.0, 0.5, up));
    float west = max(dot(normalize(d.xz + 1e-4), normalize(uMoon.xz)), 0.0);
    c += vec3(0.20, 0.085, 0.05) * exp(-up * 9.0) * west * west * west;
    float near = max(dot(d, uMoon), 0.0);
    return c + vec3(0.30, 0.34, 0.42) * (0.045 * pow(near, 16.0) + 0.35 * pow(near, 160.0));
  }
  vec3 court(vec3 p, vec3 d, float soft) {
    vec2 far = (uHalf - sign(d.xz) * p.xz) / (abs(d.xz) + 1e-5);
    float t = min(far.x, far.y);
    // Built so that a great arch and seven small ones on each side fill a wall
    float size = uHalf / 54.4;
    vec3 h = (p + d * t) / size;
    float u = far.x < far.y ? h.z : h.x;
    float w = max(soft * t / size, 0.03);
    bool great = abs(u) < 9.6;
    float top = great ? 13.2 : 8.4;
    if (h.y > top + w) return sky(d);
    const float BAY = 6.4;
    float bay = great ? 0.0 : floor((abs(u) - 9.6) / BAY);
    float x = great ? u : abs(u) - 9.6 - (bay + 0.5) * BAY;
    float a = great ? 6.0 : 2.25, spring = great ? 5.2 : 3.3;
    float o = opening(vec2(x, h.y), a, spring);
    // Tiled wall, lit by the sky and by what comes out of the arches
    vec3 wall = vec3(0.007, 0.018, 0.050) + vec3(0.13, 0.055, 0.014) * exp(-max(o, 0.0) * 1.3) * (0.35 + 0.65 * exp(-h.y * 0.12));
    float frame = abs(abs(x) - (great ? 8.4 : 2.95));
    float line = smoothstep(0.10 + w, 0.02, frame) + smoothstep(0.10 + w, 0.02, abs(o - 0.32)) + smoothstep(0.12 + w, 0.03, abs(h.y - top + 0.55));
    wall += vec3(0.24, 0.125, 0.035) * line * 0.7;
    // Lamplight inside, brightest around the lamp, and a second arch behind
    vec2 lamp = vec2(x, h.y - (great ? 6.8 : 3.9));
    float r = length(lamp);
    float inner = opening(vec2(x, h.y), a * 0.62, spring * 0.78);
    vec3 deep = vec3(1.0, 0.36, 0.060) * (great ? 1.25 * exp(-r * 0.24) + 0.05 : 1.9 * exp(-r * 0.80) + 0.05);
    // A pierced screen closes the second arch, with the light behind it
    float f = great ? 3.6 : 6.5;
    float holes = abs(sin(x * f) * cos(h.y * f)) + abs(sin((x + h.y) * f * 0.707) * cos((x - h.y) * f * 0.707)) * 0.8;
    float screen = mix(smoothstep(0.55, 0.85, holes) * 2.3 + 0.12, 0.95, smoothstep(0.05, 0.4, w * f));
    deep *= mix(1.15, screen, smoothstep(w, -w, inner));
    deep += vec3(1.0, 0.42, 0.09) * smoothstep(0.08 + w, 0.0, abs(inner)) * 0.55 * exp(-r * 0.25);
    vec3 c = mix(deep, wall, smoothstep(-w, w, o));
    return mix(c, sky(d), smoothstep(top - w, top + w, h.y));
  }

  // The tiles in the air near p, met along the ray d: how much they cover, and the colour of the first
  vec4 turned(vec3 p, vec3 d, vec2 self, float blur) {
    vec4 found = vec4(0.0);
    if (uTurning < 0.5) return found;
    vec2 way = normalize(d.xz + 1e-5);
    float rise = d.y / max(length(d.xz), 1e-3);
    for (int i = 0; i < 4; i++) {
      float s = 0.45 + float(i) * 0.8;
      if (s * rise > 1.25) break;
      vec2 cell = floor(p.xz + way * s + 0.5);
      if (cell == self) continue;
      vec4 k = player(cell);
      if (!turns(k)) continue;
      float m = moved(k);
      if (m <= 0.0 || m >= 1.0) continue;
      vec2 ax = axle(cell);
      vec3 n = vec3(-ax.y * sin(PI * m), cos(PI * m), ax.x * sin(PI * m));
      vec3 c = vec3(cell.x, lift(m), cell.y);
      float t = dot(c - p, n) / (dot(d, n) + 1e-4);
      if (t < 0.02) continue;
      float hit = smoothstep(0.46, 0.40 - blur * t, length(p + d * t - c));
      if (hit > found.a) found = vec4(glaze(m < 0.5 ? k.x : k.y), hit);
    }
    return found;
  }

  // Light on a glazed surface. metal 1 is lustre, and rough is the size of a pixel on it, which blurs what it mirrors.
  vec3 lit(vec3 p, vec3 n, vec3 body, float metal, float shade, float rough, vec2 self) {
    vec3 v = normalize(uEye - p);
    float far = length(uEye - p);
    float nv = max(dot(n, v), 0.02);
    float beam = shade * mix(0.22, 1.45, clamp(cloud(p.xz), 0.0, 1.0));
    float sun = max(dot(n, uMoon), 0.0) * beam;
    vec3 moon = vec3(1.0, 0.93, 0.84);
    vec3 half_ = normalize(v + uMoon);
    float nh = max(dot(n, half_), 0.0);
    // From far off, the glints of many tiles run together
    float shine = pow(nh, 50.0) * 0.06 + pow(nh, 700.0) * 0.9 * smoothstep(0.05, 0.012, uPixel * far);
    vec3 r = reflect(-v, n);
    r.y = abs(r.y) + 0.004;
    r = normalize(r);
    // Light from the great arches slides over the glaze as you move
    float lamps = 0.0;
    for (int i = 0; i < 4; i++) {
      vec2 way = i == 0 ? vec2(0.0, -1.0) : i == 1 ? vec2(1.0, 0.0) : i == 2 ? vec2(-1.0, 0.0) : vec2(0.0, 1.0);
      vec3 to = normalize(vec3(way.x * uHalf, 3.6, way.y * uHalf) - p);
      lamps += pow(max(dot(n, normalize(v + to)), 0.0), 36.0);
    }
    float fresnel = 0.075 + 0.93 * pow(1.0 - nv, 4.0);
    vec3 mirror = court(p, r, 0.012 + 0.5 * uPixel + 0.25 * min(rough, 0.4));
    vec4 other = turned(p, r, self, 0.0);
    mirror = mix(mirror, other.rgb * 0.45, other.a);
    // The lamps in the arches light the floor along the walls
    float wall = uHalf - max(abs(p.x), abs(p.z));
    vec3 warm = vec3(1.0, 0.50, 0.18) * 0.55 * exp(-wall * 0.14);
    vec3 c = body * (moon * sun * 1.9 + vec3(0.17, 0.21, 0.30) * (0.55 + 0.45 * n.y) + warm + vec3(1.0, 0.55, 0.24) * 0.75 * (1.0 - n.y * n.y));
    c += mirror * mix(vec3(fresnel), mix(body, vec3(1.0), fresnel) * 0.9, metal);
    c += lamps * vec3(1.0, 0.46, 0.14) * mix(body * 0.6 + 0.012, body * 0.8, metal);
    c += shine * beam * moon * mix(vec3(0.42), body * 0.8, metal);
    return c;
  }
`;

export const TILE_VERTEX = /* glsl */ `
  attribute vec2 aCell;
  varying vec3 vAt, vNormal;
  varying vec2 vStar;
  varying float vUpper;
  flat varying vec2 vCell;
  ${COMMON}
  void main() {
    vec4 k = player(aCell);
    float m = turns(k) ? moved(k) : 1.0;
    vec3 p = position, n = normal;
    vStar = p.xz;
    vUpper = p.y;
    vCell = aCell;
    p.y -= ${(THICK / 2).toFixed(3)};
    // The face that is up at the end is the top one, so it begins half a turn away
    float a = PI * (1.0 - m), c = cos(a), s = sin(a);
    vec2 ax2 = axle(aCell);
    vec3 ax = vec3(ax2.x, 0.0, ax2.y);
    p = p * c + cross(ax, p) * s + ax * dot(ax, p) * (1.0 - c);
    n = n * c + cross(ax, n) * s + ax * dot(ax, n) * (1.0 - c);
    p.y += ${(THICK / 2).toFixed(3)} + (m < 1.0 ? lift(m) : 0.0);
    // Laid by hand
    vec2 lean = (vec2(hash(aCell + 3.1), hash(aCell + 7.7)) - 0.5) * 0.045;
    p.y += dot(lean, p.xz) + (hash(aCell) - 0.5) * 0.012;
    n = normalize(n - vec3(lean.x, 0.0, lean.y));
    vAt = p + vec3(aCell.x, 0.0, aCell.y);
    vNormal = n;
    gl_Position = projectionMatrix * viewMatrix * vec4(vAt, 1.0);
  }
`;

export const TILE_FRAGMENT = /* glsl */ `
  varying vec3 vAt, vNormal;
  varying vec2 vStar;
  varying float vUpper;
  flat varying vec2 vCell;
  ${COMMON}
  void main() {
    vec4 k = player(vCell);
    bool flips = turns(k);
    float m = moved(k);
    bool upper = vUpper > ${(THICK / 2).toFixed(3)};
    vec2 q = vStar / ${STAR.toFixed(3)};
    float seed = hash(vCell + (upper ? 11.0 : 47.0));
    // One side shows what the player did, the other what it does now. If it did not turn, its glaze only deepens.
    float kind = upper ? k.y : k.x;
    vec3 body = flips ? glaze(kind) : mix(glaze(k.x), glaze(k.y), m);
    float metal = flips ? lustre(kind) : mix(lustre(k.x), lustre(k.y), m);
    bool pact = kind > 0.0; // cooperates

    // Painted on it: a star line, and a rosette for cooperators or a wheel of flames for defectors
    float star = min((abs(q.x) + abs(q.y)) * 2.0, max(abs(q.x), abs(q.y)) * 2.8284);
    float r = length(q), w = max(fwidth(r) * 1.2, 0.002);
    float fine = smoothstep(0.16, 0.03, w);
    // The drawing fades before it blurs: first its lines, and last its coloured petals and flames
    float drawn = smoothstep(0.085, 0.022, w), filled = smoothstep(0.30, 0.10, w);
    float a = atan(q.y, q.x);
    float line = smoothstep(w * 2.0 + 0.012, 0.012, abs(star - 0.80));
    float mark;
    float tint = 0.0; // a second, lighter glaze inside the drawing
    if (pact) {
      float c4 = abs(cos(a * 4.0)), s4 = abs(sin(a * 4.0));
      float petal = r - 0.11 - 0.135 * sqrt(c4), bud = r - 0.075 - 0.045 * sqrt(s4);
      mark = smoothstep(w, -w, abs(petal) - 0.006) + smoothstep(w, -w, abs(bud) - 0.005) + smoothstep(w, -w, r - 0.034);
      mark += smoothstep(w, -w, length(vec2(r - 0.268, 0.268 * asin(clamp(cos(a * 4.0), -1.0, 1.0)) / 4.0)) - 0.012);
      tint = smoothstep(w, -w, petal) * smoothstep(-w, w, bud);
    } else {
      float flame = abs(fract(a * 8.0 / (2.0 * PI) + r * 3.2) - 0.5) * 2.0;
      float tongue = (flame - 0.55 * (1.0 - r / 0.285)) * r * 0.39;
      mark = smoothstep(w, -w, abs(tongue) - 0.006) * step(0.06, r) * step(r, 0.285) + smoothstep(w, -w, abs(r - 0.056) - 0.006) + smoothstep(w, -w, r - 0.024);
      tint = smoothstep(w, -w, tongue) * step(0.06, r) * step(r, 0.285);
    }
    vec3 ink = metal > 0.5 ? vec3(0.16, 0.022, 0.006) : pact ? vec3(0.86, 0.76, 0.56) : vec3(0.90, 0.44, 0.08);
    float pooled = 1.0 + mix(0.24, 0.62, fine) * (hash(vCell * 1.7 + 5.0) - 0.5);
    // No two firings give quite the same colour
    float fired = (hash(vCell * 2.3 + 1.0) - 0.5) * fine * (1.0 - metal);
    body *= pact ? vec3(1.0 + 3.0 * max(fired, 0.0), 1.0 - 0.9 * fired, 1.0) : vec3(1.0, 1.0 + 1.2 * max(fired, 0.0), 1.0 - 1.6 * min(fired, 0.0));
    vec3 paint = body * pooled * mix(1.0, 1.0 + 0.35 * sin(q.x * 9.0 + seed * 40.0) * sin(q.y * 8.0 - seed * 30.0), fine);
    paint *= 1.0 - 0.25 * drawn * smoothstep(0.6, 0.95, star);
    paint = mix(paint, pact ? vec3(0.010, 0.24, 0.42) : vec3(0.66, 0.11, 0.015), tint * filled * 0.55 * (1.0 - metal));
    float inked = clamp(mark + line * 0.8, 0.0, 1.0) * drawn * mix(0.45, 0.85, drawn);
    paint = mix(paint, ink, inked);
    // The lines are painted in lustre, which catches the lamps
    metal = max(metal * 0.6, inked * 0.55);
    bool side = abs(vUpper - ${(THICK / 2).toFixed(3)}) < ${(THICK / 2 - 0.036).toFixed(3)};
    if (side) paint = mix(vec3(0.26, 0.15, 0.09), body, 0.25);

    // The glaze stands a little higher in the middle
    vec3 n = normalize(vNormal);
    // Far off, a rim is thinner than a pixel and would crawl as a dark line, so it takes the look of the face
    if (!flips || m >= 1.0) {
      float thin = smoothstep(0.007, 0.022, uPixel * length(uEye - vAt)) * (1.0 - smoothstep(0.80, 0.98, n.y));
      n = normalize(mix(n, vec3(0.0, 1.0, 0.0), thin));
      paint = mix(paint, body, thin);
    }
    if (!side) {
      float swell = smoothstep(0.08, 0.02, w);
      // ... and is never quite flat
      vec2 dip = 0.022 * vec2(sin(q.x * 13.0 + q.y * 7.0 + seed * 60.0), sin(q.y * 15.0 - q.x * 6.0 + seed * 90.0));
      n = normalize(n + vec3(q.x * 0.07 + dip.x, 0.0, q.y * 0.07 + dip.y) * swell);
    }
    // Rims and leaning tiles smaller than a pixel would glitter, so far off the floor is one smooth sheet
    if (abs(n.y) > 0.5) n = normalize(mix(n, vec3(0.0, sign(n.y), 0.0), smoothstep(0.07, 0.30, w) * (flips && m < 1.0 ? 0.0 : 1.0)));
    float shade = 1.0 - turned(vAt + vec3(0.0, 0.01, 0.0), uMoon, vCell, 0.05).a;
    vec3 c = lit(vAt, n, paint, metal, shade, w * w, vCell);
    gl_FragColor = vec4(min(c, vec3(12.0)) * uShow, 1.0);
  }
`;

/** The crosses between the stars, all in one sheet, and the stone border */
export const BED_VERTEX = /* glsl */ `
  varying vec3 vAt;
  void main() { vAt = position + vec3(0.0, ${BED.toFixed(3)}, 0.0); gl_Position = projectionMatrix * viewMatrix * vec4(vAt, 1.0); }
`;
export const BED_FRAGMENT = /* glsl */ `
  varying vec3 vAt;
  ${COMMON}
  vec3 dyed(vec2 cell) { vec4 k = player(cell); return mix(glaze(k.x), glaze(k.y), moved(k)); }
  float outline(vec2 q) { q = abs(q); return min((q.x + q.y) * 2.0, max(q.x, q.y) * 2.8284); }
  void main() {
    vec2 cell = floor(vAt.xz + 0.5), q = vAt.xz - cell;
    float edge = max(abs(vAt.x), abs(vAt.z)) - uSize * 0.5;
    float w = max(max(fwidth(vAt.x), fwidth(vAt.z)), 0.002);
    float fine = smoothstep(0.13, 0.02, w);
    vec3 n = vec3(0.0, 1.0, 0.0), body;
    float metal = 0.0, open = 1.0;
    if (edge > 0.0) {
      body = vec3(0.030, 0.034, 0.050) * (0.7 + 0.6 * hash(floor(vAt.xz * 0.5)));
      float gold = smoothstep(0.10 + w, 0.10, abs(edge - 0.55)) + smoothstep(0.05 + w, 0.05, abs(edge - 1.0));
      body = mix(body, vec3(0.7, 0.36, 0.07), min(gold, 1.0));
    } else {
      float star = outline(q);
      vec2 corner = floor(vAt.xz) + 0.5, c = vAt.xz - corner;
      // Each cross takes a deep shade of the four players it lies between
      body = 0.25 * (dyed(corner + vec2(0.5, 0.5)) + dyed(corner + vec2(-0.5, 0.5)) + dyed(corner + vec2(0.5, -0.5)) + dyed(corner - vec2(0.5, 0.5)));
      body = body * mix(0.80, 0.38, fine) + vec3(0.002, 0.004, 0.014);
      float thread = smoothstep(0.035 + w * 2.0, 0.03, abs(star - 1.17));
      float dot_ = smoothstep(w, -w, abs(c.x) + abs(c.y) - 0.055 - 0.03 * abs(cos(atan(c.y, c.x) * 2.0)));
      // Too small to draw from far off, so there the gold is spread evenly
      float gilt = mix(0.07, clamp(thread * 0.75 + dot_, 0.0, 1.0), smoothstep(0.075, 0.02, w));
      body = mix(body, vec3(0.80, 0.42, 0.09), gilt);
      metal = gilt * 0.7 * smoothstep(0.075, 0.02, w);
      open = smoothstep(0.98, 1.05 + w * 2.0, star);
      open = mix(1.0, open, fine);
      vec2 lean = (vec2(hash(corner + 1.3), hash(corner + 9.2)) - 0.5) * 0.05;
      n = normalize(vec3(lean.x + c.x * 0.16 * fine, 1.0, lean.y + c.y * 0.16 * fine));
    }
    float shade = 1.0 - turned(vAt, uMoon, vec2(1e4), 0.05).a;
    vec3 col = lit(vAt, n, body, metal, shade, w * w, vec2(1e4)) * open;
    gl_FragColor = vec4(min(col, vec3(12.0)) * uShow, 1.0);
  }
`;

/** Walls and sky, behind everything */
export const COURT_VERTEX = /* glsl */ `
  varying vec3 vWay;
  uniform mat4 uUnproject;
  void main() {
    vec4 far = uUnproject * vec4(position.xy, 1.0, 1.0);
    vWay = far.xyz / far.w;
    gl_Position = vec4(position.xy, 1.0, 1.0);
  }
`;
export const COURT_FRAGMENT = /* glsl */ `
  varying vec3 vWay;
  ${COMMON}
  void main() {
    vec3 d = normalize(vWay - uEye);
    vec3 c = court(uEye, d, uPixel);
    if (d.y > 0.0) {
      // Stars, each a point in a coarse net over the sky
      vec2 g = vec2(atan(d.x, -d.z), d.y) * 46.0, id = floor(g);
      float s = hash(id + 0.5);
      vec2 f = fract(g) - 0.5 - 0.6 * (vec2(hash(id + 2.2), hash(id + 8.4)) - 0.5);
      vec2 far = (uHalf - sign(d.xz) * uEye.xz) / (abs(d.xz) + 1e-5);
      float height = (uEye.y + d.y * min(far.x, far.y)) * 54.4 / uHalf;
      c += step(0.86, s) * vec3(0.8, 0.88, 1.0) * exp(-dot(f, f) * 900.0) * (0.25 + 5.0 * (s - 0.86)) * smoothstep(13.5, 16.0, height);
    }
    gl_FragColor = vec4(c * uShow, 1.0);
  }
`;
