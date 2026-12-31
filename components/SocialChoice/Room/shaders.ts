/** How deep the middle of the dish lies below its edge, and how far the bench lies below that edge */
export const DEEP = 0.11;
export const BENCH = -0.2;
/** Radius of a gem at its widest, and how high that is above the enamel */
export const GEM = 0.066;
export const SEAT = 0.026;
/** Half the width of a gold wire */
const WIRE = 0.0070;

const NOISE = /* glsl */ `
  float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float noise(vec2 p) {
    vec2 i = floor(p), g = fract(p);
    g = g * g * (3.0 - 2.0 * g);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), g.x), mix(hash(i + vec2(0, 1)), hash(i + 1.0), g.x), g.y);
  }
  float many(vec2 p) { return 0.5 * noise(p) + 0.25 * noise(p * 2.03 + 7.1) + 0.15 * noise(p * 4.1 + 3.3) + 0.1 * noise(p * 8.3 + 1.7); }
`;

const DISH = /* glsl */ `
  uniform vec2 uShape;
  float bowl(vec2 p) { vec2 q = p / uShape; return -${DEEP.toFixed(3)} * max(1.0 - dot(q, q), 0.0); }
  vec3 bowlNormal(vec2 p) { return normalize(vec3(-${(2 * DEEP).toFixed(3)} * p / (uShape * uShape), 1.0)); }
`;

/** A dark workshop: one tall window behind on the left, a warm lamp on the right */
const LIGHT = /* glsl */ `
  uniform float uLamp;
  uniform float uSway;
  uniform vec3 uTints[5];
  const vec3 DAY = vec3(0.62, 0.80, 1.12);
  const vec3 WARM = vec3(1.0, 0.60, 0.27);
  vec3 windowWay() { return normalize(vec3(-0.50 + uSway, 0.62, 0.62)); }
  vec3 lampWay() { return normalize(vec3(0.80 + uSway, 0.10, 0.62)); }

  /** What is seen in a direction. More blur for rougher metal. */
  vec3 room(vec3 d, float blur) {
    float up = d.z;
    vec3 c = mix(vec3(0.020, 0.011, 0.006), vec3(0.010, 0.011, 0.020), smoothstep(-0.1, 0.8, up));
    // A low band of warm wood and brass round the walls, which gives gold something to mirror
    float az = atan(d.x, d.y);
    c += vec3(0.62, 0.34, 0.15) * exp(-70.0 * (up - 0.13) * (up - 0.13)) * (0.5 + 0.5 * sin(az * 3.0 + 1.0)) * uLamp;
    vec3 w = windowWay();
    float ahead = dot(d, w);
    if (ahead > 0.05) {
      vec3 side = normalize(cross(vec3(0, 0, 1), w));
      vec2 q = vec2(dot(d, side), dot(d, cross(w, side))) / ahead;
      vec2 edge = smoothstep(vec2(0.0), vec2(blur * 1.6 + 0.012), vec2(0.25, 0.40) - abs(q));
      float bars = smoothstep(0.006, 0.02 + blur, abs(q.x)) * smoothstep(0.006, 0.02 + blur, abs(fract(q.y / 0.27 + 0.5) - 0.5) * 0.27);
      c += DAY * 3.4 * edge.x * edge.y * mix(bars, 1.0, clamp(blur * 6.0, 0.35, 1.0)) * (0.7 + 0.6 * clamp(q.y + 0.4, 0.0, 1.0)) * mix(0.35, 1.0, uLamp);
    }
    float l = clamp(dot(d, lampWay()), 0.0, 1.0);
    float size = 0.985 - blur * 0.25;
    c += WARM * uLamp * (9.0 * smoothstep(size, size + 0.012 + blur * 0.3, l) / (1.0 + 9.0 * blur) + 0.75 * pow(l, 26.0) + 0.05 * pow(l, 4.0));
    return c;
  }
  const vec3 GOLD = vec3(1.0, 0.70, 0.31);
  vec3 gold(vec3 n, vec3 v, float blur) {
    vec3 r = reflect(-v, n);
    float edge = pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 5.0);
    vec3 c = mix(GOLD, vec3(1.0, 0.95, 0.86), edge) * room(r, blur);
    // A second bounce, off more gold, for what looks down into the work
    return c * 1.7 + GOLD * GOLD * 0.022 * (0.5 + 0.5 * n.z) * uLamp;
  }
  vec3 ember(float heat) { return vec3(1.0, 0.26 + 0.22 * heat, 0.03 + 0.10 * heat * heat) * heat; }
`;

export const DISH_VERTEX = /* glsl */ `
  ${DISH}
  varying vec3 vPos;
  void main() {
    vec2 p = position.xy * uShape;
    vPos = vec3(p, bowl(p));
    gl_Position = projectionMatrix * viewMatrix * vec4(vPos, 1.0);
  }
`;

export const DISH_FRAGMENT = /* glsl */ `
  ${NOISE}
  ${DISH}
  ${LIGHT}
  uniform sampler2D uMap;
  uniform sampler2D uStamp;
  uniform vec2 uReach;
  uniform float uTexel;  // one pixel of the map, as a length
  uniform float uSince;  // since the last change of picture
  uniform float uClock;
  uniform float uPour;   // 1 while the first enamel is being poured on bare gold
  uniform float uStir;   // a gem is being moved
  uniform vec2 uGems[5];
  uniform vec3 uGlass[5]; // what share of each colour of light gets through the enamel
  uniform float uPass;   // where a broad soft light stands as it passes over the dish
  uniform vec4 uRing;    // the middle of the crowd, its ring's radius, and how much of it is there
  varying vec3 vPos;

  /** The engine-turned ground: how high the cut metal is at a place. Each gem has its own pattern, struck from where it sits. */
  float turned(int gem, vec2 q) {
    q -= uGems[gem];
    float far = length(q) + 1e-5, round = atan(q.y, q.x);
    float ring = floor(log2(far / 0.055));
    float rays = 36.0 * exp2(clamp(ring, 0.0, 6.0));
    if (gem == 0) return sin(rays * round + 2.2 * sin(far * 44.0));
    if (gem == 1) return sin(6.2832 * (far + 0.0085 * sin(20.0 * round)) / 0.0128);
    if (gem == 2) { float k = far / 0.028; return sin(rays * round + 3.1416 * floor(k)) * abs(sin(3.1416 * k)) * 1.3; }
    if (gem == 3) return sin(rays * round + 13.0 * abs(fract(far / 0.115) - 0.5));
    return sin(6.2832 * (far + 0.030 * abs(sin(9.0 * round + far * 7.0))) / 0.0135);
  }

  /** Light thrown back by metal cut to a slope: from the window, and from the lamp */
  vec2 thrown(vec3 into, vec3 n, vec2 slope) {
    vec3 r = reflect(into, normalize(n + vec3(-slope, 0.0)));
    return pow(clamp(vec2(dot(r, windowWay()), dot(r, lampWay())), 0.0, 1.0), vec2(13.0));
  }
  /** The bare ground: a waved sunburst struck from the middle, in rings with twice the cuts each time. Slope, and how far a pixel goes through one cut. */
  vec3 sunburst(vec2 q, float pixel) {
    float far = length(q) + 1e-4;
    float ring = max(floor(log2(far / 0.10)), 0.0), inner = 0.10 * exp2(ring);
    float angle = atan(q.y, q.x);
    // The wave runs round in petals, so that light on it makes a rosette
    float even = mod(ring, 2.0), petals = 12.0 + 12.0 * even, wave = 54.0 - 14.0 * even, bend = 4.2 - 1.2 * even;
    float swing = ring < 1.5 ? 0.45 : 1.35;
    float rays = 120.0 * exp2(ring);
    vec2 out1 = q / far, round = vec2(-out1.y, out1.x);
    float w = far * wave + swing * sin(petals * angle);
    vec2 rate = round * (rays + bend * cos(w) * swing * petals * cos(petals * angle)) / far + out1 * bend * wave * cos(w);
    vec2 s = normalize(rate) * cos(rays * angle + bend * sin(w)) * 0.55;
    // Plain turned grooves part one ring from the next
    float edge = min(far - inner, 2.0 * inner - far);
    if (far > 0.095 && edge < 0.007) s = out1 * 0.6 * sin(6.2832 * edge / 0.0035);
    if (far < 0.04) s = out1 * 0.45 * sin(far * 420.0);
    return vec3(s, length(rate) * pixel);
  }

  void main() {
    vec2 p = vPos.xy;
    vec3 v = normalize(cameraPosition - vPos);
    vec3 n = bowlNormal(p);
    float pixel = max(length(dFdx(p)), length(dFdy(p)));
    vec2 uv = 0.5 * p / uReach + 0.5;

    float age = uSince - texture2D(uStamp, uv).r;
    float laid = mix(1.0, smoothstep(0.0, 0.30, age), uPour);
    float hot = smoothstep(-0.55, 0.15, age) * exp(-max(age - 0.1, 0.0) / 1.15);
    float heat = max(hot, 0.42 * uStir);
    // Molten glass wanders a little, for show, and is still again when it has set
    vec2 drift = vec2(noise(p * 9.0 + uClock * 0.7), noise(p * 9.0 + 31.0 - uClock * 0.6)) - 0.5;
    vec2 at = uv + drift * 0.028 * hot * smoothstep(0.0, 0.5, age) * (1.0 - uPour) / uReach;

    vec4 near = texture2D(uMap, at);
    ivec2 size = textureSize(uMap, 0);
    int gem = int(texelFetch(uMap, clamp(ivec2(at * vec2(size)), ivec2(0), size - 1), 0).z + 0.5);
    float off = length(near.xy) * uTexel;
    vec2 to = near.xy / max(length(near.xy), 1e-3);
    // The dish ends at its lip, and the enamel is drawn up there as it is at a wire
    vec2 q = p / uShape;
    float lip = (1.0 - length(q)) * length(p) / max(length(q), 1e-3);
    float wall = min(off - ${WIRE}, lip);

    // ---- the gold ground, seen through the glass
    // It lies thicker in the hollows, and nowhere quite evenly
    float pool = many(p * 3.1 + float(gem) * 5.7);
    float deep = 0.022 * (0.46 + (0.56 + 0.95 * pool) * smoothstep(0.0, 0.17, wall)) * laid;
    vec3 into = refract(-v, n, 1.0 / 1.52);
    vec2 g = p + into.xy / max(-into.z, 0.3) * deep;
    float eps = max(pixel * 0.55, 0.0009);
    int cut = laid > 0.02 ? gem : -1;
    vec2 lit;
    if (cut < 0) {
      vec3 cuts = sunburst(g, pixel);
      vec2 s1 = normalize(cuts.xy + 1e-5) * 0.55;
      // Cuts too fine for the eye run together into the sheen of all their slopes
      vec2 all = 0.25 * (thrown(into, n, s1 * 0.92) + thrown(into, n, s1 * 0.38) + thrown(into, n, -s1 * 0.38) + thrown(into, n, -s1 * 0.92));
      lit = mix(thrown(into, n, cuts.xy), all, smoothstep(1.1, 2.6, cuts.z));
    } else {
      float h = turned(cut, g);
      vec2 slope = vec2(turned(cut, g + vec2(eps, 0.0)) - h, turned(cut, g + vec2(0.0, eps)) - h) / eps * 0.00098;
      slope *= min(1.0, 0.62 / (length(slope) + 1e-4));
      vec3 r0 = reflect(into, n);
      vec2 plain = 0.30 * pow(clamp(vec2(dot(r0, windowWay()), dot(r0, lampWay())), 0.0, 1.0), vec2(4.0));
      lit = mix(thrown(into, n, slope), plain, 0.16);
    }
    // A broad soft light passes over, and the engraving flashes under it. It is seen through the glass, so the colour stays deep.
    float beam = dot(p, vec2(0.94, 0.34)) - uPass;
    float sweep = exp(-beam * beam * 7.0);
    lit *= 0.76 + 0.74 * sweep;
    float day = lit.x, lamp = lit.y;
    vec3 pale = vec3(1.0, 0.86, 0.62);
    vec3 ground = pale * (0.070 + 0.050 * sweep + 2.5 * day * vec3(0.92, 0.97, 1.08) + 3.2 * lamp * vec3(1.0, 0.80, 0.56) * uLamp);
    if (cut < 0) {
      ground = (ground - pale * 0.045) * vec3(1.0, 0.58, 0.185) * 0.50;
      // The gems throw their colours far over the bare metal
      for (int i = 0; i < 5; i++) ground += uTints[i] * (0.05 + 0.9 * (day + lamp)) * 0.60 * exp(-length(p - uGems[i]) / 0.17);
    }

    // ---- colour taken from the light, down through the glass and up again
    float path = deep / 0.022 * (1.0 / max(-into.z, 0.35) + 0.35);
    vec3 c = ground * pow(uGlass[gem], vec3(path * laid));
    c += uTints[gem] * 0.035 * laid * smoothstep(0.0, 0.05, wall);
    // Light from each gem falls through onto the ground round it
    for (int i = 0; i < 5; i++) {
      vec2 o = p - uGems[i] + 0.35 * ${GEM.toFixed(3)} * vec2(1.0, 0.2);
      float d = length(o) / ${GEM.toFixed(3)};
      c += uTints[i] * (0.5 + 0.5 * day) * 0.34 * exp(-max(d - 1.0, 0.0) * 1.9);
      vec2 s = p - uGems[i] - vec2(-0.028, -0.02);
      c *= 1.0 - 0.6 * smoothstep(1.75, 0.8, length(s) / ${GEM.toFixed(3)});
    }

    // Bubbles caught in the glass
    for (int k = 0; k < 2; k++) {
      vec2 b = (p + into.xy * 0.010 * float(k + 1)) * (34.0 + 27.0 * float(k)) + float(k) * 17.0;
      vec2 cell = floor(b);
      float pick = hash(cell);
      vec2 o = fract(b) - 0.5 - 0.6 * (vec2(hash(cell + 3.1), hash(cell + 9.7)) - 0.5);
      float wide = 0.07 + 0.09 * hash(cell + 5.3), d = length(o) / wide;
      float there = step(0.87, pick) * laid * smoothstep(0.01, 0.03, wall) * smoothstep(0.012, 0.004, pixel);
      c *= 1.0 - there * 0.35 * smoothstep(1.15, 0.9, d) * smoothstep(0.55, 0.9, d);
      c += there * (0.10 + 0.9 * uTints[gem]) * 0.55 * smoothstep(0.42, 0.0, length(o / wide - vec2(-0.35, 0.40)));
    }

    // ---- heat, brightest in the seams
    float veins = 1.0 - abs(many(p * 7.0 + drift * 2.5) - 0.5) * 16.0;
    float seam = exp(-max(wall, 0.0) / 0.020);
    float glow = heat * laid * (0.05 + 0.40 * max(veins, 0.0) * exp(-max(wall, 0.0) / 0.055) + 1.30 * seam);
    c = mix(c, c * vec3(1.10, 0.60, 0.45), 0.5 * hot * laid);
    c += ember(clamp(glow, 0.0, 1.3)) * 0.85;
    float front = uPour * smoothstep(0.17, 0.0, abs(age - 0.03));
    c = mix(c, ember(0.35 + 0.65 * front) * 1.25, front);

    // ---- the glassy surface, drawn up at the wires
    vec2 rise = to * (off < lip + ${WIRE} ? 1.0 : 0.0) - q * (off < lip + ${WIRE} ? 0.0 : 1.0);
    vec2 ripple = 0.0018 * (vec2(noise(p * 11.0), noise(p * 11.0 + 57.0)) - 0.5);
    float climb = exp(-max(wall, 0.0) / 0.010) * laid;
    vec3 top = normalize(n + vec3(-rise * 0.62 * climb + ripple, 0.0));
    vec3 back = reflect(-v, top);
    // Where the glass climbs a wire it catches a crisp light. Elsewhere only a breath of sheen lies on it.
    vec4 glint = pow(clamp(vec4(dot(back, windowWay()), dot(back, lampWay()), dot(back, vec3(-0.70, -0.10, 0.707)), dot(back, vec3(0.10, -0.45, 0.887))), 0.0, 1.0), vec4(150.0));
    c += climb * (DAY * (0.95 * glint.x + 0.55 * glint.z + 0.35 * glint.w) + WARM * 0.95 * glint.y * uLamp);
    c += laid * DAY * 0.007 * sweep;
    c *= mix(1.0, 0.45 + 0.55 * smoothstep(0.0, 0.012, wall), laid);

    // ---- the wires
    float side = off / ${WIRE};
    float aa = pixel / ${WIRE};
    float wire = smoothstep(1.0 + 0.6 * aa, 1.0 - 0.6 * aa, side) * laid;
    if (wire > 0.0) {
      float s = clamp(side, 0.0, 0.97);
      vec3 wn = normalize(n * sqrt(1.0 - s * s) + vec3(-to * s, 0.0) + 0.10 * vec3(noise(p * 150.0) - 0.5, noise(p * 150.0 + 40.0) - 0.5, 0.0));
      vec3 w = gold(wn, v, 0.20) * 1.3 + GOLD * (0.05 + 0.85 * pow(max(dot(wn, normalize(vec3(0.35, 0.10, 0.90))), 0.0), 7.0) * uLamp) * (0.75 + 0.5 * noise(p * 30.0));
      w = mix(w, ember(1.0) * 1.7, clamp(heat * 1.05, 0.0, 0.88));
      c = mix(c, w, wire);
    }

    // A fine ring of light round the middle of the crowd
    float ring = abs(length(p - uRing.xy) - uRing.z);
    c += vec3(1.0, 0.86, 0.6) * uRing.w * (0.9 * smoothstep(0.0016 + pixel, 0.0004, ring) + 0.10 * exp(-ring / 0.012));

    // The lip shades the edge
    c *= 0.62 + 0.38 * smoothstep(0.0, 0.05, lip);
    gl_FragColor = vec4(c, 1.0);
  }
`;

/** The rim, which follows the edge of the dish at a distance */
export const RIM_VERTEX = /* glsl */ `
  ${DISH}
  attribute vec4 aCut; // out from the edge, up from it, and which way the metal faces
  attribute float aRound;
  attribute float aAcross;
  varying vec3 vPos, vNormal, vAlong;
  varying vec2 vPlace;
  varying vec2 vEdge;
  void main() {
    vec2 way = position.xy;
    vec2 edge = way * uShape;
    vec2 out2 = normalize(way / uShape);
    vEdge = edge;
    vPos = vec3(edge + out2 * aCut.x, aCut.y);
    vNormal = vec3(out2 * aCut.z, aCut.w);
    vAlong = vec3(-out2.y, out2.x, 0.0);
    vPlace = vec2(aRound, aAcross);
    gl_Position = projectionMatrix * viewMatrix * vec4(vPos, 1.0);
  }
`;

/** Where the parts of the rim begin and end, across it */
export const PARTS = { bead: 0.034, swell: 0.118, rope: 0.156 };

export const RIM_FRAGMENT = /* glsl */ `
  ${NOISE}
  ${DISH}
  ${LIGHT}
  uniform sampler2D uMap;
  uniform vec2 uReach;
  uniform float uSince;
  varying vec3 vPos, vNormal, vAlong;
  varying vec2 vPlace, vEdge;
  /** Chased work: beads at the lip, slanting lobes with a leaf between each two, and a twisted rope outside */
  float chased(vec2 w) {
    if (w.y < ${PARTS.bead}) {
      vec2 q = vec2(fract(w.x * 216.0) - 0.5, (w.y - 0.017) / 0.0265);
      return 0.0065 * sqrt(max(1.0 - 4.4 * dot(q, q), 0.0));
    }
    if (w.y < ${PARTS.swell}) {
      float t = (w.y - ${PARTS.bead}) / ${(PARTS.swell - PARTS.bead).toFixed(3)};
      float x = abs(fract(w.x * 72.0 + 0.55 * t) - 0.5) * 2.0; // 0 in the middle of a lobe
      float wide = 0.80 * sqrt(max(1.0 - pow(abs(t * 1.9 - 0.95), 3.0), 0.0));
      float lobe = sqrt(max(1.0 - x * x / (wide * wide + 1e-4), 0.0));
      float vein = 0.18 * smoothstep(0.06, 0.0, abs(1.0 - x)) * smoothstep(0.4, 0.9, t);
      return 0.017 * (lobe + vein);
    }
    if (w.y < ${PARTS.rope}) return 0.0042 * abs(sin(3.1416 * (w.x * 260.0 + (w.y - ${PARTS.swell}) * 42.0)));
    return 0.0;
  }
  void main() {
    vec3 v = normalize(cameraPosition - vPos);
    vec3 n = normalize(vNormal), along = normalize(vAlong), across = normalize(cross(along, n));
    float length1 = length(dFdx(vPos)) / max(length(dFdx(vPlace)), 1e-7);
    float ring = 6.2832 * length(vEdge);
    float e = 0.0009;
    float h = chased(vPlace);
    float hx = (chased(vPlace + vec2(e / ring, 0.0)) - h) / e, hy = (chased(vPlace + vec2(0.0, e)) - h) / e;
    float sign1 = dot(across, vec3(normalize(vEdge / (uShape * uShape)), 0.0)) + 0.6 * across.z < 0.0 ? -1.0 : 1.0;
    n = normalize(n - clamp(hx, -2.2, 2.2) * along - clamp(hy, -2.2, 2.2) * across * sign1);
    n = normalize(n + 0.05 * (vec3(noise(vPos.xy * 130.0), noise(vPos.xy * 130.0 + 9.0), 0.5) - 0.5));
    float hollow = vPlace.y < ${PARTS.swell} ? smoothstep(-0.001, 0.0075, h) : 1.0;
    vec3 c = gold(n, v, 0.10) * (0.22 + 0.78 * hollow);
    // The enamel beside the lip is mirrored in it
    vec3 r = reflect(-v, n);
    vec2 uv = 0.5 * vEdge * 0.94 / uReach + 0.5;
    int gem = int(texelFetch(uMap, ivec2(uv * vec2(textureSize(uMap, 0))), 0).z + 0.5);
    c += uTints[gem] * GOLD * 0.30 * smoothstep(0.07, 0.0, vPlace.y) * clamp(0.25 - dot(r.xy, normalize(vEdge)), 0.0, 1.0);
    c *= smoothstep(${(BENCH - 0.03).toFixed(2)}, 0.0, vPos.z);
    gl_FragColor = vec4(c, 1.0);
  }
`;

export const BENCH_VERTEX = /* glsl */ `
  varying vec3 vPos;
  void main() { vPos = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }
`;

/** How many loose stones lie on the bench */
export const LOOSE = 7;

/** Dark velvet, laid in soft folds */
export const BENCH_FRAGMENT = /* glsl */ `
  ${NOISE}
  ${DISH}
  ${LIGHT}
  uniform vec4 uThings[${LOOSE}]; // loose stones: where, how large, and which colour
  uniform vec3 uCoil;    // a coil of wire: where, and its radius
  varying vec3 vPos;
  float folds(vec2 p) {
    float bend = many(p * 0.9 + 4.0);
    return 0.10 * sin(p.x * 2.1 + p.y * 1.1 + 5.5 * bend) + 0.13 * many(p * 1.7 + 2.0 * bend);
  }
  void main() {
    vec2 p = vPos.xy;
    vec3 v = normalize(cameraPosition - vPos);
    vec2 e = vec2(0.01, 0.0);
    float h = folds(p);
    vec2 q = p / (uShape + 0.13);
    float out1 = (length(q) - 1.0) * length(p) / max(length(q), 1e-3);
    float flat1 = smoothstep(0.0, 0.7, out1);
    vec3 n = normalize(vec3(-vec2(folds(p + e.xy) - h, folds(p + e.yx) - h) / 0.01 * 0.85 * flat1, 1.0));
    float pixel = max(length(dFdx(p)), length(dFdy(p)));
    float pile = mix(1.0, 0.72 + 0.56 * noise(p * vec2(420.0, 330.0)), smoothstep(0.004, 0.0012, pixel)) * (0.86 + 0.28 * many(p * 14.0));
    vec3 lampAt = vec3(2.1, 0.5, 1.5);
    vec3 l = lampAt - vPos;
    float near = 2.6 / dot(l, l);
    l = normalize(l);
    vec3 w = windowWay();
    // Velvet is dark face on and light at a slant
    float sheen = pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 2.2);
    float sl = pow(1.0 - clamp(dot(n, l), 0.0, 1.0), 2.0), sw = pow(1.0 - clamp(dot(n, w), 0.0, 1.0), 2.0);
    vec3 dye = vec3(0.034, 0.010, 0.030);
    vec3 nap = vec3(0.20, 0.085, 0.17);
    vec3 c = dye * (WARM * near * max(dot(n, l), 0.0) * 1.6 * uLamp + DAY * 0.9 * max(dot(n, w), 0.0));
    c += nap * sheen * (WARM * near * sl * 1.5 * uLamp + DAY * 0.5 * sw + 0.03);
    // The dish keeps the light from the cloth round it
    float shade = 1.0 - 0.9 * exp(-max(out1, 0.0) / 0.075);
    vec2 away = (p - vec2(-0.12, -0.05)) / (uShape + 0.13);
    shade *= 1.0 - 0.55 * smoothstep(1.22, 0.92, length(away));
    c *= shade * pile * smoothstep(3.6, 1.2, length(p * vec2(0.8, 1.0)));
    // and its gold throws some back
    c += dye * WARM * 0.9 * exp(-abs(out1 - 0.10) / 0.05) * (0.5 + 0.5 * sin(atan(p.y, p.x) * 72.0 + 9.0 * noise(p * 7.0))) * uLamp * clamp(0.4 - p.x * 0.5, 0.0, 1.0);
    vec2 fall = vec2(-0.55, -0.12);
    for (int i = 0; i < ${LOOSE}; i++) {
      vec2 o = (p - uThings[i].xy) / uThings[i].z;
      vec2 s = o - fall * clamp(dot(o, fall) / dot(fall, fall), 0.0, 1.6);
      c *= 1.0 - 0.75 * smoothstep(1.35, 0.7, length(s));
      // Coloured light thrown through the stone, on the side away from the lamp
      vec2 b = o - fall * 2.9;
      c += uTints[int(uThings[i].w)] * WARM * uLamp * 0.16 * exp(-dot(b, b) * 0.9) * (0.4 + 1.2 * noise(o * 3.4));
    }
    float wound = abs(length(p - uCoil.xy + vec2(0.018, 0.004)) - uCoil.z);
    c *= 1.0 - 0.7 * smoothstep(0.045, 0.012, wound);
    gl_FragColor = vec4(c, 1.0);
  }
`;

export const GEM_VERTEX = /* glsl */ `
  uniform vec3 uAt;
  uniform float uSize;
  uniform float uTurn;
  varying vec3 vHere, vNormal, vEye;
  void main() {
    mat2 t = mat2(cos(uTurn), sin(uTurn), -sin(uTurn), cos(uTurn));
    vHere = position;
    vNormal = normal;
    vec3 eye = (cameraPosition - uAt) / uSize;
    eye.xy = eye.xy * t;
    vEye = eye;
    vec3 p = position;
    p.xy = t * p.xy;
    gl_Position = projectionMatrix * viewMatrix * vec4(uAt + p * uSize, 1.0);
  }
`;

/** A cut stone: light is followed in through a facet, round inside, and out again */
export const GEM_FRAGMENT = (planes: string, count: number) => /* glsl */ `
  ${LIGHT}
  uniform vec3 uGlassy;  // share of light left after one radius of stone
  uniform float uTurn;
  uniform float uShine;
  uniform vec3 uOwn;
  varying vec3 vHere, vNormal, vEye;
  const vec4 PLANES[${count}] = vec4[${count}](${planes});
  vec3 around(vec3 d) {
    float c = cos(uTurn), s = sin(uTurn);
    d.xy = mat2(c, s, -s, c) * d.xy;
    if (d.z < 0.0) return GOLD * 0.34 * uLamp * (0.6 + 0.4 * sin(atan(d.y, d.x) * 7.0));
    vec3 far = room(d, 0.05);
    // Small bright things about the workshop, which make a stone sparkle
    vec2 q = d.xy * 7.0;
    vec2 cell = floor(q), o = fract(q) - 0.5;
    float pick = fract(sin(dot(cell, vec2(12.99, 78.23))) * 43758.5);
    far += mix(DAY, WARM, step(0.45, fract(pick * 7.0))) * 9.0 * step(0.62, pick) * smoothstep(0.34, 0.2, length(o));
    return far;
  }
  void main() {
    vec3 n = normalize(vNormal), d = normalize(vHere - vEye);
    vec3 lost = vec3(1.0), c = vec3(0.0);
    float f = 0.076 + 0.924 * pow(1.0 - clamp(-dot(n, d), 0.0, 1.0), 5.0);
    c += f * room(reflect(d, n).xyz, 0.05) * 1.2;
    vec3 at = vHere, way = refract(d, n, 1.0 / 1.74);
    float left = 1.0 - f;
    for (int k = 0; k < 6; k++) {
      float t = 1e3;
      vec3 m = vec3(0, 0, 1);
      for (int i = 0; i < ${count}; i++) {
        float along = dot(PLANES[i].xyz, way);
        if (along < 1e-4) continue;
        float s = (PLANES[i].w - dot(PLANES[i].xyz, at)) / along;
        if (s > 1e-4 && s < t) { t = s; m = PLANES[i].xyz; }
      }
      if (t > 50.0) break;
      at += way * t;
      lost *= pow(uGlassy, vec3(t));
      vec3 out1 = refract(way, -m, 1.74);
      if (dot(out1, out1) > 0.1) {
        float g = 0.076 + 0.924 * pow(1.0 - clamp(dot(out1, m), 0.0, 1.0), 5.0);
        c += left * (1.0 - g) * lost * around(out1) * 1.5;
        left *= g;
      }
      if (left < 0.02) break;
      way = reflect(way, m);
    }
    c += uOwn * (0.05 + 0.22 * uShine);
    gl_FragColor = vec4(c, 1.0);
  }
`;

/** The gold cup that holds a gem, with a row of beads round its edge */
export const CUP_VERTEX = /* glsl */ `
  uniform vec3 uAt;
  uniform float uSize;
  varying vec3 vPos, vNormal, vHere;
  void main() {
    vHere = position;
    vNormal = normal;
    vPos = uAt + position * uSize;
    gl_Position = projectionMatrix * viewMatrix * vec4(vPos, 1.0);
  }
`;
export const CUP_FRAGMENT = /* glsl */ `
  ${LIGHT}
  uniform vec3 uOwn;
  uniform float uShine;
  varying vec3 vPos, vNormal, vHere;
  void main() {
    vec3 n = normalize(vNormal), v = normalize(cameraPosition - vPos);
    float round = atan(vHere.y, vHere.x);
    float bead = sin(round * 26.0);
    float where = smoothstep(1.02, 1.06, length(vHere.xy)) ;
    n = normalize(n + 0.75 * bead * where * vec3(-sin(round), cos(round), 0.0));
    vec3 c = gold(n, v, 0.12) * mix(1.0, 0.45 + 0.55 * abs(cos(round * 13.0)), where);
    c += uOwn * GOLD * 0.10 * (1.0 + 2.0 * uShine) * (1.0 - where);
    gl_FragColor = vec4(c, 1.0);
  }
`;

/** Plain gold wire */
export const WIRE_FRAGMENT = /* glsl */ `
  ${LIGHT}
  varying vec3 vPos, vNormal;
  void main() {
    vec3 n = normalize(vNormal), v = normalize(cameraPosition - vPos);
    vec3 c = gold(n, v, 0.14) * (0.45 + 0.55 * smoothstep(-0.6, 0.6, n.z));
    gl_FragColor = vec4(c + GOLD * 0.35 * uLamp * pow(max(dot(n, normalize(vec3(0.5, 0.0, 0.86))), 0.0), 9.0), 1.0);
  }
`;

/** Voters: grains of gold, each tinted by the gem that has its vote */
export const GRAIN_VERTEX = /* glsl */ `
  ${DISH}
  attribute vec2 aOff;
  attribute vec3 aLuck;
  uniform vec2 uCrowd;
  uniform vec2 uGems[5];
  uniform float uIn[5];
  uniform vec3 uTints[5];
  uniform float uSpread, uGather, uVote, uHop, uClock, uPixels, uLeast, uThere;
  uniform vec2 uLag;
  varying vec3 vTint;
  varying float vThere;
  void main() {
    vec2 mine = uCrowd + uSpread * aOff;
    // Before they gather, the grains lie scattered all over
    float in1 = smoothstep(0.0, 1.0, uGather * 1.5 - 0.5 * aLuck.x);
    vec2 loose = (aLuck.yz - 0.5) * 3.4;
    vec2 p = mix(loose, mine, in1) - uLag * aLuck.x;
    vec2 q = p / uShape;
    float edge = length(q);
    float z = edge < 1.0 ? bowl(p) : 0.03;
    if (edge > 1.13) z = ${BENCH.toFixed(2)};
    z += 0.0075 + uHop * 0.05 * abs(sin(uClock * (5.0 + 3.0 * aLuck.y) + aLuck.z * 6.28)) + 0.35 * sin(3.1416 * in1) * (0.3 + aLuck.y);
    float best = 1e9;
    vec3 tint = vec3(0.0);
    for (int i = 0; i < 5; i++) {
      float d = distance(mine, uGems[i]);
      if (uIn[i] > 0.5 && d < best) { best = d; tint = uTints[i]; }
    }
    vTint = mix(vec3(1.0, 0.70, 0.31), tint * 1.15 + 0.20, uVote);
    vThere = uThere * smoothstep(1.75, 1.5, edge);
    vec4 e = viewMatrix * vec4(p, z, 1.0);
    gl_Position = projectionMatrix * e;
    gl_PointSize = max(uPixels * (0.0128 + 0.004 * aLuck.z) / -e.z, uLeast);
  }
`;
export const GRAIN_FRAGMENT = /* glsl */ `
  uniform float uLamp;
  varying vec3 vTint;
  varying float vThere;
  void main() {
    vec2 q = (gl_PointCoord - 0.5) * 2.0 * 1.12;
    float r = length(q);
    float solid = smoothstep(1.0, 0.82, r);
    if (r > 1.12 || vThere < 0.01) discard;
    vec3 n = vec3(q.x, -q.y, sqrt(max(1.0 - r * r, 0.0)));
    float day = pow(max(dot(n, normalize(vec3(-0.45, 0.62, 0.64))), 0.0), 14.0);
    float lamp = pow(max(dot(n, normalize(vec3(0.72, 0.40, 0.56))), 0.0), 14.0);
    vec3 c = vTint * (0.10 + 0.55 * max(n.y * 0.6 + n.z * 0.5, 0.0)) + mix(vTint, vec3(1.0), 0.55) * (1.1 * day + 1.0 * lamp * uLamp);
    float shade = smoothstep(1.12, 0.9, r) * 0.5;
    gl_FragColor = vec4(c, vThere * max(solid, shade));
    gl_FragColor.rgb *= solid;
  }
`;
