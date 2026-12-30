import { HAT_MIDDLE, KITE_CENTRES, RIM, RIM_LENGTH } from '@/lib/aperiodic/floor';
import type { Point } from '@/lib/aperiodic/hat';

const vec2 = (p: Point) => `vec2(${p.x.toFixed(7)}, ${p.y.toFixed(7)})`;

/** Lengths are in units where the hat's shortest side is ½ */
const LANDING = /* glsl */ `
  precision highp float;
  precision highp int;
  uniform float uTime;    // seconds since the start
  uniform vec2 uStart;    // the first hat, from the hexagon the picture is measured from
  uniform float uScale;   // the height of the camera
  const vec2 MIDDLE = ${vec2(HAT_MIDDLE)};
  // When a hat comes to rest. The first one is alone for a while, and then the ring runs outwards.
  float landing(vec2 middle, uint bits) {
    float r = length(middle - uStart);
    if (r < 0.2) return 1.5;
    return 4.9 + log(1.0 + r / 2.6) / 0.62 + 0.9 * float(bits >> 19) / 8192.0;
  }
`;

/**
 * One hat of enamel in gold wire. `at` is a place on the hat measured from its own corner, as
 * lib/aperiodic/floor.ts has it.
 */
const ENAMEL = /* glsl */ `
  ${LANDING}
  uniform float uAge;     // seconds since a hat was tapped, below 0 for never
  uniform float uLevel;   // generation of cluster that has its own colour, below 0 for none
  uniform vec3 uRake;     // towards the low light that goes round the hall
  uniform vec3 uLamp;     // the lamp, in the world
  uniform float uLampOn;

  // The hall the floor reflects: a ring of tall windows, and the dark above them
  vec3 hall(vec3 r, float blur) {
    float up = asin(clamp(r.y, -1.0, 1.0));
    float round1 = atan(r.x, -r.z) / 0.2618 + 0.5;
    float x = abs(fract(round1) - 0.5) * 0.2618;
    float b = 0.004 + blur;
    float arch = 0.60 - 1.5 * x - 5.0 * x * x;
    float w = smoothstep(b, -b, x - 0.062) * smoothstep(-b, b, up - 0.10) * smoothstep(b, -b, up - arch);
    float bars = 1.0 - 0.75 * smoothstep(0.007 + b, 0.007, x) * smoothstep(0.05, 0.0, blur);
    vec3 tint = mix(vec3(0.22, 0.50, 1.0), vec3(0.42, 0.68, 1.0), sin(floor(round1) * 2.4) * 0.5 + 0.5);
    vec3 c = tint * w * bars * 2.2 / (1.0 + 5.0 * blur);
    c += vec3(0.006, 0.012, 0.045) * (0.4 + 0.6 * up);
    c += vec3(0.030, 0.045, 0.10) * exp(-pow((up - 0.12) * 4.5, 2.0));
    return c;
  }

  // Part of a strip of ground, fp wide and d from the line, that the line covers
  float strip(float d, float half_, float fp) {
    return clamp((min(d + 0.5 * fp, half_) - max(d - 0.5 * fp, -half_)) / fp, 0.0, 1.0);
  }

  float speck(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float bump(vec2 x) {
    vec2 i = floor(x), f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(speck(i), speck(i + vec2(1, 0)), f.x), mix(speck(i + vec2(0, 1)), speck(i + vec2(1, 1)), f.x), f.y);
  }
  // The slopes of gold leaf that has been beaten flat
  vec2 beaten(vec2 p) {
    vec2 a = vec2(bump(p * 8.0), bump(p * 8.0 + 31.0)), b = vec2(bump(p.yx * 19.0 + 7.0), bump(p.yx * 19.0 + 53.0));
    return a + 0.5 * b - 0.75;
  }

  vec3 jewel(uint kind, float shade) {
    vec3 c = kind == 0u ? vec3(0.004, 0.035, 0.48) : kind == 1u ? vec3(0.58, 0.006, 0.05)
           : kind == 2u ? vec3(0.002, 0.24, 0.17) : vec3(0.17, 0.012, 0.42);
    return c * (0.62 + 0.8 * shade);
  }
  uint kindAt(uvec4 t, int level) { return (t.x >> uint(7 + 2 * level)) & 3u; }
  float shadeAt(uvec4 t, int level) {
    return level < 4 ? float((t.z >> uint(12 + 5 * level)) & 31u) / 31.0 : float((t.w >> uint(5 + 4 * (level - 4))) & 15u) / 15.0;
  }

  // place: in the world. turn: from the hat's own directions to the world's, with its upward side last.
  vec3 enamel(vec2 at, uvec4 t, mat3 turn, vec3 place, float fp, float grown) {
    const vec2 A[${RIM_LENGTH}] = vec2[${RIM_LENGTH}](${RIM.map((e) => vec2(e.from)).join(', ')});
    const vec2 B[${RIM_LENGTH}] = vec2[${RIM_LENGTH}](${RIM.map((e) => vec2(e.to)).join(', ')});
    int low = int(floor(uLevel));
    // The next generation takes over in a wave that runs away from the camera
    float part = smoothstep(0.0, 0.14, (uLevel - float(low)) * 1.14 - min(length(place - cameraPosition) / (uScale * 9.0), 1.0));
    float d = 1e3, dLow = 1e3, dHigh = 1e3;
    vec2 away = vec2(1.0, 0.0);
    for (int i = 0; i < ${RIM_LENGTH}; i++) {
      vec2 e = B[i] - A[i], p = at - A[i];
      vec2 q = p - e * clamp(dot(p, e) / dot(e, e), 0.0, 1.0);
      float l = dot(q, q);
      int border = int(((i < 10 ? t.y >> uint(3 * i) : t.z >> uint(3 * (i - 10)))) & 7u);
      if (l < d) { d = l; away = q; }
      if (border >= low + 2) dLow = min(dLow, l);
      if (border >= low + 3) dHigh = min(dHigh, l);
    }
    d = sqrt(d); dLow = sqrt(dLow); dHigh = sqrt(dHigh);
    away /= max(d, 1e-4);

    vec3 up = turn[2];
    vec3 V = normalize(cameraPosition - place);
    bool over = (t.x & 15u) >= 6u;
    float dice = float((t.x >> 19) & 127u) / 127.0, dice2 = float((t.x >> 26) & 63u) / 63.0;
    float blurry = smoothstep(0.12, 1.0, fp); // a pixel holds more than one hat
    float soft = smoothstep(0.09, 0.40, fp);  // hats are a few pixels wide, and their glints would twinkle

    // Colour: blues that go with the way the hat is turned, or the jewel of its cluster
    float way = float((t.x & 15u) % 6u) / 5.0;
    vec3 plain = mix(vec3(0.004, 0.022, 0.46), vec3(0.002, 0.15, 0.36), way * way) * (0.55 + 0.8 * dice);
    plain = mix(plain, vec3(0.003, 0.065, 0.42), blurry);
    vec3 tint = plain;
    if (uLevel > -1.0) {
      vec3 a = low < 0 ? plain : jewel(kindAt(t, low), shadeAt(t, low));
      vec3 b = low > 4 ? a : jewel(kindAt(t, low + 1), shadeAt(t, low + 1));
      tint = mix(a, b, part) * (1.0 + 0.25 * (dice - 0.5) * (1.0 - blurry));
    }

    // Engraved silver below the enamel: lines that fan out from the middle
    vec2 from = at - MIDDLE;
    float r = length(from), angle = atan(from.y, from.x);
    float phase = 96.0 * angle + 3.0 * sin(r * 13.0);
    float fine = smoothstep(1.6, 0.5, fp * 96.0 / max(r, 0.05)) * smoothstep(0.03, 0.22, r);
    vec2 g = normalize(from + vec2(1e-4)) ;
    g = mat2(0.88, 0.47, -0.47, 0.88) * g;
    vec3 groove = normalize(turn * vec3(g, 0.0));
    vec3 tilt = normalize(up + turn * vec3((dice - 0.5) * 0.045, (dice2 - 0.5) * 0.045, 0.0) * (1.0 - soft));

    // The wire is round, and the enamel is a little hollow beside it
    float wire = 0.020 + 0.0008 * uScale * step(0.0, uLevel);
    float seam = max(dLow < 1e2 ? strip(dLow, wire * 2.2, fp) * (1.0 - part) : 0.0, dHigh < 1e2 ? strip(dHigh, wire * 2.2, fp) * part : 0.0);
    seam *= step(0.0, uLevel + 0.999) * smoothstep(-1.0, 0.0, uLevel);
    float thin = strip(d, 0.020, fp) * mix(1.0, 0.55, smoothstep(-1.0, 0.0, uLevel));
    float gold = max(seam, thin);
    float hollow = smoothstep(0.11, 0.02, d) * (1.0 - blurry) * smoothstep(0.12, 0.03, fp);
    vec3 N = normalize(tilt - turn * vec3(away, 0.0) * 0.16 * hollow);

    float face = clamp(dot(N, V), 0.0, 1.0);
    float coat = 0.035 + 0.965 * pow(1.0 - face, 5.0);
    float rough = 0.006 + 0.10 * blurry + 0.04 * soft;
    vec3 shine = hall(reflect(-V, N), rough) * mix(1.0, 0.42, smoothstep(9.0, 45.0, uScale));

    vec3 toLamp = uLamp - place;
    float reach = dot(toLamp, toLamp) / (uScale * uScale);
    toLamp = normalize(toLamp);
    float lamp = uLampOn / (1.0 + 9.0 * reach);

    // Light that goes down through the colour, off the silver, and back
    vec3 h1 = normalize(uRake + V), h2 = normalize(toLamp + V);
    float a1 = dot(groove, h1), a2 = dot(groove, h2);
    float fan = pow(max(1.0 - a1 * a1, 0.0), mix(26.0, 9.0, smoothstep(0.04, 0.2, fp))) * max(dot(up, uRake), 0.0) * 3.6;
    float fan2 = pow(max(1.0 - a2 * a2, 0.0), 16.0) * max(dot(up, toLamp), 0.0) * lamp;
    float lines = 1.0 + 0.42 * fine * cos(phase);
    fan = mix(fan, 0.42, soft);
    // The low light comes in through the windows too, so it lies in pools
    vec2 q = vec2(place.x, -place.z) - uStart;
    float pool = 0.5 + 0.25 * (sin(q.x * 0.071 + 1.3 * sin(q.y * 0.043 + uTime * 0.05) + 1.0) + sin(q.y * 0.083 - uTime * 0.07 + 1.7 * sin(q.x * 0.037)));
    fan *= 0.30 + 1.25 * pool * pool * (3.0 - 2.0 * pool);
    vec3 deep = tint * (0.075 + (0.95 * fan + 2.4 * fan2) * lines);
    deep += tint * tint * 1.2 * (fan + 2.0 * fan2);
    if (over) {
      // Turned over: gold leaf instead of enamel
      vec3 leaf = normalize(tilt + turn * vec3(beaten(at) * 0.11, 0.0) * (1.0 - soft));
      float glow = 0.10 + 0.85 * fan * lines + 2.0 * fan2 * lines;
      deep = vec3(1.0, 0.60, 0.17) * (glow * 0.55 + dot(hall(reflect(-V, leaf), 0.12 + 0.1 * blurry), vec3(0.6)) * 0.75);
      deep *= mix(1.0, 0.62, smoothstep(0.0, 1.5, uLevel));
    }
    vec3 c = deep * (1.0 - coat) * mix(1.0, 0.55, hollow) + shine * coat;

    // Gold wire
    vec3 M = normalize(up + turn * vec3(away, 0.0) * 0.9 * clamp(d / 0.022, 0.0, 1.0) * smoothstep(0.012, 0.004, fp));
    vec3 metal = vec3(1.0, 0.66, 0.26) * (dot(hall(reflect(-V, M), mix(0.12, 0.30, smoothstep(0.004, 0.012, fp))), vec3(0.6)) * 1.8 + 0.12 + 1.3 * lamp * pow(max(dot(M, h2), 0.0), 20.0));
    metal = mix(metal, metal * 0.8 + vec3(1.0, 0.50, 0.10) * 0.75, seam);
    c = mix(c, metal, gold);

    // After a tap: its clusters one after another, and then the same group everywhere else
    if (uAge >= 0.0) {
      int mark = int((t.w >> 1) & 7u);
      float seen = 0.0;
      if (mark > 0 && mark < 6) seen = smoothstep(0.0, 0.7, uAge - (mark == 1 ? 0.0 : 0.7 + 1.5 * float(mark - 2))) * (1.6 - 0.26 * float(mark));
      float again = ((t.w >> 4) & 1u) == 1u ? 1.0 : 0.0;
      float turnOver = smoothstep(7.6, 8.8, uAge);
      seen = mix(seen, again * 1.15, turnOver);
      float on = smoothstep(0.0, 0.5, uAge) * smoothstep(17.0, 15.0, uAge);
      c *= mix(1.0, 0.22 + 1.05 * seen, on);
      c += on * seen * (1.0 - gold) * (over ? vec3(0.42, 0.21, 0.035) : tint * 0.34);
    }
    return c * grown;
  }
`;

export const FLOOR_VERTEX = /* glsl */ `
  varying vec3 vRay;
  uniform mat3 uView; // right, up and backwards, as long as the picture is wide and tall at distance 1
  void main() {
    vRay = uView * vec3(position.xy, -1.0);
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

/**
 * The floor, worked out for each pixel. uKites has six texels side by side for every hexagon:
 * x: pose (4 bits), which of the hat's kites this is (3), the type of its cluster at each of six generations (2 each), chance (13)
 * y, z: for each of the 14 sides, how far up the clusters part (3 bits each); then a shade for generations 0 to 3 (5 each)
 * w: laid (1), nearness to the hat that was tapped (3), repeat (1), shades for 4 and 5 (4 each), and which piece of ground this is (12)
 */
export const FLOOR_FRAGMENT = /* glsl */ `
  ${ENAMEL}
  precision highp usampler2D;
  varying vec3 vRay;
  uniform usampler2D uKites;
  uniform ivec2 uBase; // the hexagon the picture is measured from: column, and an even row
  uniform int uCells;  // hexagons along each side of the texture
  uniform float uFar;
  const vec2 KITES[8] = vec2[8](${KITE_CENTRES.map(vec2).join(', ')});

  vec3 ground(vec2 p, vec3 place, float fp) {
    // The hexagon: the nearer of the centres in the two rows around p
    float row = floor(p.y / 1.5);
    vec2 hexagon = vec2(0.0), centre = vec2(0.0);
    float near = 1e9;
    for (int i = 0; i < 2; i++) {
      float j = row + float(i), odd = 0.5 * mod(j, 2.0);
      float k = floor(p.x / 1.7320508 - odd + 0.5);
      vec2 c = vec2(1.7320508 * (k + odd), 1.5 * j);
      float l = dot(p - c, p - c);
      if (l < near) { near = l; centre = c; hexagon = vec2(k, j); }
    }
    vec2 in_ = p - centre;
    int kite = int(floor(atan(in_.y, in_.x) / 1.0471976 + 6.0)) % 6;
    ivec2 cell = ivec2(hexagon) + uBase;
    ivec2 wrap = ivec2(((cell.x % uCells) + uCells) % uCells, ((cell.y % uCells) + uCells) % uCells);
    uvec4 t = texelFetch(uKites, ivec2(wrap.x * 6 + kite, wrap.y), 0);
    uvec2 piece = uvec2((cell >> 5) & 63);
    if ((t.w & 1u) == 0u || ((t.w >> 14) & 63u) != piece.x || ((t.w >> 20) & 63u) != piece.y) return vec3(0.0);

    uint pose = t.x & 15u;
    float a = float(pose % 6u) * 1.0471976, co = cos(a), si = sin(a), m = pose >= 6u ? -1.0 : 1.0;
    mat2 turn = mat2(co * m, si * m, -si, co);
    vec2 at = transpose(turn) * in_ + KITES[(t.x >> 4) & 7u];
    vec2 middle = p - turn * (at - MIDDLE);
    float since = uTime - landing(middle, t.x);
    if (since < 0.0) return vec3(0.0);
    mat3 world = mat3(vec3(turn[0].x, 0.0, -turn[0].y), vec3(turn[1].x, 0.0, -turn[1].y), vec3(0.0, 1.0, 0.0));
    return enamel(at, t, world, place, fp, smoothstep(0.0, 0.01, since) * (1.0 + 1.6 * exp(-since * 3.0)));
  }

  void main() {
    vec3 ray = normalize(vRay);
    vec3 c = vec3(0.0);
    float down = max(-ray.y, 1e-4);
    float far = cameraPosition.y / down;
    vec3 place = cameraPosition + ray * far;
    vec2 p = vec2(place.x, -place.z);
    // The ground under this pixel is a long narrow shape. Look at several places along it.
    float across = far * length(vec2(dFdx(ray.x), dFdx(ray.z)));
    vec2 along = normalize(vec2(ray.x, -ray.z) + 1e-6) * far * length(dFdy(ray)) / down;
    float tall = length(along);
    if (ray.y < -0.004 && far < uFar * 1.3) {
      int n = int(clamp(ceil(tall / max(across, 0.03)), across > 0.045 ? 4.0 : 1.0, 5.0));
      vec2 aside = across * vec2(-along.y, along.x) / max(tall, 1e-6);
      float fp = max(max(across * (n > 3 ? 0.75 : 1.0), tall / float(n)), 1e-4);
      for (int i = 0; i < n; i++) {
        vec2 off = along * ((float(i) + 0.5) / float(n) - 0.5);
        if (n > 3) off += aside * (fract(float(i) * 0.5 + 0.1) - 0.35 + 0.12 * float(i / 2));
        c += ground(p + off, place + vec3(off.x, 0.0, -off.y), fp);
      }
      c /= float(n);
    }
    float air = exp(-pow(far / uFar, 2.0) * 1.5) * smoothstep(1.25, 0.75, far / uFar);
    air *= 1.0 + 0.2 * smoothstep(12.0, 50.0, uScale); // small tiles hide their own glints
    c = c * air;
    gl_FragColor = vec4(min(c, vec3(12.0)), 1.0);
  }
`;

/** The hats that are still in the air */
export const TILE_VERTEX = /* glsl */ `
  attribute vec2 aCorner;  // from the hexagon the picture is measured from
  attribute uvec4 aBits;
  ${LANDING}
  varying vec2 vAt;
  varying vec3 vPlace;
  varying vec3 vSide;
  varying float vTop, vSeen;
  flat varying uvec4 vBits;
  flat varying mat3 vTurn;
  attribute vec2 aOut;
  void main() {
    uint pose = aBits.x & 15u;
    float a = float(pose % 6u) * 1.0471976, co = cos(a), si = sin(a), m = pose >= 6u ? -1.0 : 1.0;
    mat2 lay = mat2(co * m, si * m, -si, co);
    vec2 middle = aCorner + lay * MIDDLE;
    float left = landing(middle, aBits.x) - uTime;
    float s = clamp(left / 1.5, 0.0, 1.0);
    float ease = s * s * (3.0 - 2.0 * s);
    // It comes down turning about a level axis, and is flat when it arrives
    float chance = float(aBits.x >> 19) / 8192.0;
    vec2 axis = normalize(vec2(middle.y - uStart.y, uStart.x - middle.x) + 1e-4); // so that it folds in towards the first
    float tip = ease * (0.5 + 0.7 * chance);
    vec3 k = vec3(axis.x, 0.0, -axis.y);
    mat3 K = mat3(0.0, k.z, -k.y, -k.z, 0.0, k.x, k.y, -k.x, 0.0);
    mat3 roll = mat3(1.0) + sin(tip) * K + (1.0 - cos(tip)) * K * K;
    mat3 flat_ = mat3(vec3(lay[0].x, 0.0, -lay[0].y), vec3(lay[1].x, 0.0, -lay[1].y), vec3(0.0, 1.0, 0.0));
    vTurn = roll * flat_;
    vBits = aBits;
    vSeen = smoothstep(1.0, 0.55, s);
    vAt = position.xy;
    vTop = position.z;
    vSide = vTurn * vec3(aOut, 0.0);
    vec3 centre = vec3(middle.x, (1.0 + 0.9 * chance) * ease * uScale / 4.0, -middle.y);
    vPlace = centre + vTurn * vec3(position.xy - MIDDLE, position.z);
    gl_Position = projectionMatrix * viewMatrix * vec4(vPlace, 1.0);
    if (left < 0.0 || left > 1.5) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  }
`;
export const TILE_FRAGMENT = /* glsl */ `
  ${ENAMEL}
  varying vec2 vAt;
  varying vec3 vPlace;
  varying vec3 vSide;
  varying float vTop, vSeen;
  flat varying uvec4 vBits;
  flat varying mat3 vTurn;
  void main() {
    vec3 V = normalize(cameraPosition - vPlace);
    vec3 c;
    if (vTop > -0.001 && dot(vTurn[2], V) > 0.0) {
      c = enamel(vAt, vBits, vTurn, vPlace, max(length(fwidth(vAt)) * 0.7, 1e-4), vSeen);
    } else {
      vec3 N = vTop > -0.139 ? normalize(vSide) : -vTurn[2];
      c = vec3(1.0, 0.62, 0.24) * (dot(hall(reflect(-V, N), 0.12), vec3(0.4)) + 0.05) * vSeen;
    }
    gl_FragColor = vec4(min(c, vec3(12.0)), 1.0);
  }
`;
