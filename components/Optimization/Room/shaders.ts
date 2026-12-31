/** Shared by everything that lies on the ice. The world is in metres: x across, y up the picture, z height over the ice. */
const SUN = /* glsl */ `
  const vec3 SUN = vec3(0.7413, 0.6472, 0.1782); // low in the sky, to the upper right
  const vec2 SUNWARD = vec2(0.7533, 0.6577);
  const vec3 GOLD = vec3(1.0, 0.66, 0.40);
  const vec3 ROSE = vec3(0.95, 0.46, 0.44);
`;

export const ICE_VERTEX = /* glsl */ `
  varying vec2 vScreen;
  uniform float uAspect;
  void main() {
    vScreen = vec2(position.x * uAspect, position.y);
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

export const ICE_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec2 vScreen;
  uniform vec3 uEye;
  uniform mat3 uLook;
  uniform float uHalf;      // tangent of half the angle of view
  uniform float uRows;
  uniform float uTime;
  uniform float uAspect;
  uniform vec3 uShore;      // y of the shore in the middle, how far it comes down at the sides, half width
  uniform vec4 uSkater;     // where the skater is, and how strongly the line shines near him
  uniform vec2 uMiddle;
  uniform vec4 uCrown;      // the red patch: middle, half length, half height
  uniform vec3 uVeil;       // the route shows inside this circle
  uniform vec4 uRing;       // the finger's ring: middle, radius, brightness
  uniform sampler2D uRoute;
  uniform sampler2D uCloud;
  uniform sampler2D uCrack;
  ${SUN}
  float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float sheet(vec2 at) { float c = texture2D(uCrack, at).r; return c * c * (3.0 - 2.0 * c); }
  float shoreline(float x) {
    return uShore.x - uShore.y * pow(abs(x - uMiddle.x) / uShore.z, 2.4) + (texture2D(uCloud, vec2(x / 95.0, 0.2)).r - 0.5) * 16.0;
  }
  // How high the firs stand on the shore, along a line across the light
  float tops(float q) {
    float high = 0.0;
    for (int i = -1; i <= 1; i++) {
      float cell = floor(q / 5.2) + float(i);
      float chance = hash(vec2(cell, 4.7));
      float off = abs(q - (cell + 0.5 + 0.6 * (chance - 0.5)) * 5.2);
      high = max(high, (8.0 + 11.0 * hash(vec2(cell, 9.1))) * (1.0 - off / (2.5 + 1.2 * chance)));
    }
    return high;
  }
  vec3 sky(vec3 r) {
    float up = clamp(r.z, 0.0, 1.0);
    float near = 0.5 + 0.5 * dot(normalize(r.xy + 1e-4), SUNWARD);
    vec3 low = mix(vec3(0.075, 0.13, 0.27), mix(ROSE, GOLD, near * near) * 0.8, near * near);
    return mix(low, vec3(0.035, 0.085, 0.17), smoothstep(0.0, 0.75, sqrt(up)));
  }
  void main() {
    vec3 dir = normalize(uLook * vec3(vScreen * uHalf, -1.0));
    float t = uEye.z / max(-dir.z, 0.03);
    vec2 p = (uEye + dir * t).xy;
    float px = 2.0 * uHalf * t / uRows;                  // metres across one pixel
    float close = 1.0 - smoothstep(0.006, 0.05, px);
    vec2 uv = vec2(vScreen.x / uAspect, vScreen.y) * 0.5 + 0.5;

    float sunward = dot(p - uMiddle, SUNWARD);
    // Clear dark ice: slow changes of depth and colour
    vec4 broad = texture2D(uCloud, p / 210.0 + 0.13);
    vec4 middle = texture2D(uCloud, p / 47.0 + 0.4);
    float lying = smoothstep(-48.0, 88.0, sunward + (broad.g - 0.5) * 40.0);
    // The firs on the shore throw long pointed shadows over the ice
    float walk = 0.0;
    for (int i = 0; i < 5; i++) walk += max(0.0, shoreline(p.x + SUNWARD.x * walk) - p.y - SUNWARD.y * walk) / 1.15;
    float reach = walk * 0.185;                           // the height of the ray over the shore
    float shadowed = smoothstep(-0.5 - 0.012 * walk, 0.5 + 0.012 * walk, tops(dot(p, vec2(-SUNWARD.y, SUNWARD.x))) - reach);
    float sunlit = lying * (1.0 - 0.88 * shadowed);
    float depth = broad.r * 0.55 + middle.g * 0.45;
    vec3 ice = mix(vec3(0.0004, 0.0052, 0.0088), vec3(0.0015, 0.036, 0.046), smoothstep(0.32, 0.72, depth));
    ice += vec3(0.0, 0.016, 0.018) * smoothstep(0.52, 0.80, middle.b);

    // What is frozen in: sheets of fracture that go down into the ice, and strings of bubbles
    vec3 inward = refract(dir, vec3(0.0, 0.0, 1.0), 1.0 / 1.31);
    vec2 slide = inward.xy / max(-inward.z, 0.2);
    float great = 0.0;
    float fine = 0.0;
    for (int i = 0; i < 5; i++) {
      float k = float(i);
      great += sheet((p + slide * k * mix(0.13, 0.05, close)) / 74.0) * (1.0 - k * 0.17);
      fine += sheet((p.yx + slide.yx * k * 0.045) / 13.0 + 0.37) * (1.0 - k * 0.17);
    }
    float sheets = great * (0.36 - 0.31 * close) + fine * 0.30 * close * smoothstep(0.30, 0.62, middle.r);
    ice += vec3(0.20, 0.33, 0.37) * sheets * (0.62 + 0.5 * sunlit);
    float nearby = 1.0 - smoothstep(0.007, 0.022, px);
    if (nearby > 0.01) {
      float strings = 0.0;
      for (int i = 0; i < 6; i++) {
        float k = float(i);
        vec2 q = (p + slide * (0.05 + k * 0.075)) * 3.1;
        vec2 cell = floor(q);
        float born = hash(cell);
        vec2 at = q - cell - 0.5 - 0.22 * (vec2(hash(cell + 7.3), hash(cell + 3.1)) - 0.5);
        float radius = (0.03 + 0.11 * hash(cell + 1.7)) * (0.55 + 0.45 * hash(cell + k * 5.0));
        float d = length(at) - radius;
        float edge = px * 3.1;
        float here = step(0.80, born) * smoothstep(0.42, 0.62, texture2D(uCloud, cell / 3.1 / 19.0).a);
        strings += here * (0.35 * smoothstep(edge, -edge, d) + 0.5 * smoothstep(0.03 + edge, 0.0, abs(d))) * (1.0 - k * 0.12);
      }
      ice += vec3(0.30, 0.42, 0.45) * min(strings, 1.6) * 0.10 * nearby;
    }

    // The sky, lying on the ice
    float rough = texture2D(uCloud, p / 6.3).r - 0.5;
    vec3 normal = normalize(vec3((middle.rg - 0.5) * 0.05 + rough * 0.02, 1.0));
    vec3 mirrored = reflect(dir, normal);
    float cosine = clamp(-dir.z, 0.0, 1.0);
    float fresnel = 0.022 + 0.98 * pow(1.0 - cosine, 5.0);
    vec3 above = sky(mirrored);
    float smear = pow(clamp(dot(normalize(mirrored.xy + 1e-4), SUNWARD), 0.0, 1.0), 6.0);
    ice = mix(ice, above, min(0.55, fresnel * 1.1));
    // Low sun from the upper right, rose far out on the ice and gold where it is strongest, combed by the grain of the ice
    vec2 raked = vec2(dot(p, SUNWARD), dot(p, vec2(-SUNWARD.y, SUNWARD.x)));
    float grain = 0.45 + 0.75 * texture2D(uCloud, raked * vec2(0.0045, 0.045)).b + 0.45 * texture2D(uCloud, raked * vec2(0.013, 0.17)).r;
    vec3 dawn = mix(vec3(0.95, 0.24, 0.24), vec3(1.15, 0.55, 0.26), smoothstep(0.15, 0.95, sunlit));
    float raking = sunlit * sunlit * (0.30 + 0.70 * sunlit);
    ice = mix(ice, ice * vec3(0.9, 0.35, 0.35), raking);
    ice += dawn * raking * (0.36 + 0.10 * smear) * mix(grain, 0.35 + 1.3 * texture2D(uCloud, raked * vec2(0.03, 0.42)).r * grain, close) * (1.0 - 0.25 * close);

    // Powder snow, combed by the wind. It has blown off the middle of the lake and lies towards the sides.
    vec2 wind = vec2(dot(p, vec2(0.94, 0.34)), dot(p, vec2(-0.34, 0.94)));
    float combed = texture2D(uCloud, wind * vec2(0.0058, 0.019)).g * 0.60 + texture2D(uCloud, wind * vec2(0.024, 0.11)).r * 0.28 + texture2D(uCloud, wind * vec2(0.10, 0.31)).b * 0.12;
    float aside = length((p - uMiddle) / vec2(uShore.z, uShore.x - uMiddle.y));
    float drifted = combed + 0.21 * (smoothstep(0.42, 1.25, aside) - 0.62);
    float powder = smoothstep(0.495, 0.540 + px * 0.1, drifted) * (0.45 + 0.55 * smoothstep(0.50, 0.70, drifted));
    float crest = smoothstep(0.0, 0.05, drifted - (texture2D(uCloud, (wind + vec2(0.0, 1.6)) * vec2(0.024, 0.11)).r - texture2D(uCloud, wind * vec2(0.024, 0.11)).r) * 0.5 - 0.5);
    vec3 snowlight = mix(vec3(0.022, 0.080, 0.125), vec3(1.25, 0.58, 0.36), sunlit * sunlit) * (0.62 + 0.6 * crest) * (0.75 + 0.5 * texture2D(uCloud, p / 7.3).b);
    ice = mix(ice, snowlight, powder * mix(0.36, 0.12, close));
    // Thin veils of it still blow over the ice
    float veil = texture2D(uCloud, wind * vec2(0.0075, 0.034) + vec2(-uTime * 0.0065, 0.0)).a * texture2D(uCloud, wind * vec2(0.026, 0.13) + vec2(-uTime * 0.021, 0.3)).r;
    ice += snowlight * smoothstep(0.27, 0.50, veil) * 0.13;
    // Grains that catch the sun
    vec2 speck = floor(p / 0.34);
    float seed = hash(speck);
    ice += GOLD * step(0.9965, seed) * smoothstep(0.5, 0.15, length(p / 0.34 - speck - 0.5)) * sunlit * (0.25 + powder) * 1.1 * pow(0.5 + 0.5 * sin(uTime * (0.7 + seed * 40.0 - 38.0) + 90.0 * hash(speck + 3.0)), 6.0) * smoothstep(0.03, 0.07, px);

    // The shore: snow over the land, with a soft edge
    float line = shoreline(p.x) + (middle.a - 0.5) * 5.0;
    float inland = p.y - line;
    float bank = smoothstep(-1.2 - px, 1.4 + px, inland + (texture2D(uCloud, p / 9.0).g - 0.5) * 3.0);
    float drift = 0.65 + 0.7 * texture2D(uCloud, p / 31.0).a;
    float slope = dot(vec2(texture2D(uCloud, p / 23.0).r - texture2D(uCloud, p / 23.0 + 0.012 * SUNWARD).r), vec2(6.0));
    float dappled = smoothstep(0.40, 0.62, texture2D(uCloud, raked * vec2(0.010, 0.085)).g + 0.10 * lying);
    vec3 snow = mix(vec3(0.16, 0.31, 0.48), vec3(1.75, 1.08, 0.78), clamp(0.15 + 0.75 * dappled * (0.35 + 0.65 * lying) + slope * 0.7, 0.0, 1.0)) * drift;
    ice = mix(ice, snow, bank);
    ice += vec3(0.10, 0.13, 0.17) * smoothstep(-9.0, 0.0, inland) * (1.0 - bank) * 0.22;

    // The route. Red: cut into the ice; green: only light; blue: cut, on the side that faces the sun
    float veiled = 1.0 - smoothstep(0.55, 1.0, distance(p, uVeil.xy) / uVeil.z);
    vec4 route = texture2D(uRoute, uv) * veiled;
    vec2 pixel = 1.0 / (uRows * vec2(uAspect, 1.0));
    vec2 away = normalize((vec4(SUNWARD, 0.0, 0.0).xyz * uLook).xy + 1e-5) * pixel;
    float groove = clamp(0.035 / px, 1.3, 7.0);
    // Its dark wall is on the side of the sun, and the bright one across from it
    float shade = texture2D(uRoute, uv - away * groove).r * veiled;
    ice *= 1.0 - 0.80 * shade * (1.0 - route.r);
    float warm = smoothstep(-75.0, 55.0, sunward);
    // Frost thrown out beside it, in grains
    vec2 cell = floor(p / max(px * 1.3, 0.018));
    float thrown = 0.0;
    for (int i = 0; i < 4; i++) {
      float k = float(i);
      float turn = 6.283 * hash(cell + k * 3.7);
      thrown += texture2D(uRoute, uv + vec2(cos(turn), sin(turn)) * pixel * (1.0 + clamp(0.10 / px, 3.2, 26.0) * hash(cell + 11.0 + k))).r;
    }
    vec3 frost = mix(vec3(0.40, 0.68, 0.78), vec3(1.0, 0.66, 0.50), warm);
    ice += frost * thrown * veiled * (1.0 - route.r) * (0.020 + 0.13 * hash(cell + 5.1) * hash(cell + 2.3));
    float shine = uSkater.w * exp(-dot(p - uSkater.xy, p - uSkater.xy) / (2.0 * uSkater.z * uSkater.z));
    float crumbs = mix(1.0, 0.45 + 1.1 * texture2D(uCloud, p * 2.7).g * (0.5 + texture2D(uCloud, p * 7.9).r), close);
    vec3 lit = mix(vec3(0.95, 1.22, 1.30), vec3(1.55, 1.08, 0.78), warm);
    float facing = route.r > 0.001 ? clamp(route.b / route.r, 0.0, 1.0) : 0.0;
    vec3 cut = mix(mix(frost * 0.34, vec3(0.035, 0.085, 0.110), close), lit * 1.12, facing) * crumbs * (0.86 + 0.28 * texture2D(uCloud, p / 5.0).a + 0.35 * shine) * mix(1.0, 0.70, close);
    vec2 crown = (p - uCrown.xy) / uCrown.zw;
    cut = mix(cut, vec3(1.35, 0.075, 0.045), smoothstep(1.0, 0.8, dot(crown, crown)) * (1.0 - close));
    ice = mix(ice, cut, min(1.0, route.r));
    // A band of glints goes over the line as the light moves
    float band = pow(0.5 + 0.5 * sin(dot(p, SUNWARD) * 0.075 - uTime * 0.42), 14.0);
    float spark = hash(floor(p / max(px * 2.0, 0.02)) + 0.5);
    ice += mix(vec3(0.9, 1.0, 1.0), GOLD, warm) * route.b * (0.45 * band * facing + 1.6 * step(0.975, spark) * band);
    ice += mix(ROSE, GOLD, 0.7) * route.g * 0.80 + vec3(1.0, 0.74, 0.42) * route.a * 0.55;

    ice += vec3(1.0, 0.80, 0.58) * uRing.w * smoothstep(1.6 * px, 0.4 * px, abs(distance(p, uRing.xy) - uRing.z));

    gl_FragColor = vec4(max(ice, 0.0), 1.0);
  }
`;

/** One stretch of the route from mark to mark, as a ribbon on the ice, smooth where it meets the next */
export const ROUTE_VERTEX = /* glsl */ `
  attribute vec4 aEnds;   // the two marks, where the stretch comes in the visit, how bright it was born
  attribute vec3 aBorn;   // the place where it was tied to another, and when it was freed
  uniform sampler2D uMarks;
  uniform float uClock;
  uniform float uRows;
  uniform float uHalf;
  uniform vec3 uEye;
  uniform float uThin;    // pixels
  uniform float uPull;    // seconds that a freed stretch takes to pull tight
  varying vec3 vAlong;    // across, along the visit, age
  varying vec2 vSide;     // how far each edge faces the sun
  varying float vHot;
  ${SUN}
  vec4 mark(float i) { return texelFetch(uMarks, ivec2(int(mod(i, 128.0)), int(i / 128.0)), 0); }
  void main() {
    vec4 a = mark(aEnds.x);
    vec4 b = mark(aEnds.y);
    vec2 chord = b.xy - a.xy;
    float size = max(length(chord), 1e-4);
    vec2 u = dot(a.zw, chord) < 0.0 ? -a.zw : a.zw;
    vec2 v = dot(b.zw, chord) < 0.0 ? -b.zw : b.zw;
    vec2 p1 = a.xy + u * min(size * 0.30, 0.35);
    vec2 p2 = b.xy - v * min(size * 0.30, 0.35);
    // Just freed from a crossing, it still bends through the place where it crossed
    float age = uClock - aBorn.z;
    float slack = age < uPull ? 1.0 - age / uPull : 0.0;
    slack = slack * slack * (1.0 - 1.5 * (1.0 - slack));
    vec2 tug = (aBorn.xy - 0.5 * (a.xy + b.xy)) * slack * 1.333;
    p1 += tug; p2 += tug;
    float t = position.x;
    float s = 1.0 - t;
    vec2 at = s * s * s * a.xy + 3.0 * s * s * t * p1 + 3.0 * s * t * t * p2 + t * t * t * b.xy;
    vec2 way = 3.0 * s * s * (p1 - a.xy) + 6.0 * s * t * (p2 - p1) + 3.0 * t * t * (b.xy - p2);
    way /= max(length(way), 1e-5);
    vec2 across = vec2(-way.y, way.x);
    float px = 2.0 * uHalf * distance(uEye, vec3(at, 0.0)) / uRows;
    // Like a stroke of a brush: broader across the light, and never quite even
    float even = 0.55 + 0.75 * dot(across, SUNWARD) * dot(across, SUNWARD) + 0.28 * sin((aEnds.z + t) * 0.11) * sin((aEnds.z + t) * 0.037);
    float wide = max(0.030, 0.5 * uThin * even * px);
    vAlong = vec3(position.y * (wide + 0.75 * px) / wide, aEnds.z + t, age);
    vSide = vec2(dot(across, SUNWARD), wide / px);
    vHot = aEnds.w * exp(-max(age, 0.0) * 1.6);
    gl_Position = projectionMatrix * viewMatrix * vec4(at + across * position.y * (wide + 0.75 * px), 0.0, 1.0);
  }
`;

export const ROUTE_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec3 vAlong;
  varying vec2 vSide;
  varying float vHot;
  uniform float uDrawn;   // how much of the visit can be seen
  uniform float uCut;     // how much of it has been skated
  uniform float uLight;   // how bright the rest is
  uniform float uFrost;
  uniform float uTrail;   // how quickly the glow fades behind the front
  void main() {
    if (vAlong.y > uDrawn) discard;
    float cover = clamp((1.0 - abs(vAlong.x)) * vSide.y + 0.5, 0.0, 1.0);
    float skated = step(vAlong.y, uCut);
    float front = exp(-max(0.0, (skated > 0.5 ? uCut : uDrawn) - vAlong.y) * uTrail) * step(uDrawn, 1e6);
    float wall = vSide.x * sign(vAlong.x);
    float bevel = clamp(0.35 + 0.75 * wall * smoothstep(0.0, 0.3, abs(vAlong.x)), 0.0, 1.0);
    bevel = mix(0.10 + 0.90 * abs(vSide.x), bevel, smoothstep(1.2, 3.0, vSide.y));
    float heart = exp(-vAlong.x * vAlong.x * 3.0);
    gl_FragColor = vec4(skated * uFrost * cover, (1.0 - skated) * uLight * cover, skated * uFrost * cover * bevel, cover * heart * (vHot + front * 0.55 * max(uLight, skated * uFrost)));
  }
`;

/** A mark, lying in the ice */
export const MARK_VERTEX = /* glsl */ `
  attribute float aMark;
  uniform sampler2D uMarks;
  uniform float uRows;
  uniform float uHalf;
  uniform vec3 uEye;
  uniform vec4 uReach;    // marks show inside a circle that grows: middle, radius, brightness
  varying vec2 vAt;
  varying float vPixels;
  varying float vSeen;
  void main() {
    vec2 m = texelFetch(uMarks, ivec2(int(mod(aMark, 128.0)), int(aMark / 128.0)), 0).xy;
    float px = 2.0 * uHalf * distance(uEye, vec3(m, 0.0)) / uRows;
    float wide = max(0.042, 1.0 * px);
    vPixels = wide / px;
    vAt = position.xy * (1.0 + 1.0 / vPixels);
    float far = uReach.z - distance(m, uReach.xy);
    vSeen = smoothstep(0.0, 9.0, far) * uReach.w * (1.0 + 2.0 * exp(-max(far, 0.0) * 0.16));
    gl_Position = projectionMatrix * viewMatrix * vec4(m + vAt * wide, 0.002, 1.0);
  }
`;
export const MARK_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec2 vAt;
  varying float vPixels;
  varying float vSeen;
  void main() {
    float r = length(vAt);
    float cover = clamp((1.0 - r) * vPixels + 0.5, 0.0, 1.0);
    float ring = mix(1.0, 0.62 + 0.55 * smoothstep(0.5, 0.8, r), smoothstep(2.0, 6.0, vPixels));
    gl_FragColor = vec4(mix(vec3(0.62, 0.80, 0.86), vec3(1.0, 0.72, 0.52), 0.3) * ring * cover * vSeen * 0.8, 0.0);
  }
`;

/** The figure: a skater on one leg, leaning forward, the other leg long behind and the arms open, with a red scarf. In metres, facing x, standing at the origin. */
const FIGURE = /* glsl */ `
  uniform float uStride;
  uniform float uFlutter;
  float rod(vec3 p, vec3 a, vec3 b, float r, float s) {
    vec3 q = p - a, d = b - a;
    float h = clamp(dot(q, d) / dot(d, d), 0.0, 1.0);
    return length(q - d * h) - mix(r, s, h);
  }
  float melt(float a, float b, float k) { float h = max(k - abs(a - b), 0.0) / k; return min(a, b) - h * h * k * 0.25; }
  float leg(vec3 p, float side, float under) {
    vec3 hip = vec3(-0.04, side * 0.075, 0.90);
    float lift = sin(3.1416 * under) * 0.10;
    vec3 foot = mix(vec3(-0.98, side * 0.15, 0.60), vec3(0.05, side * 0.01, 0.12), under) + vec3(0.0, side * lift, 0.0);
    vec3 knee = mix(vec3(-0.50, side * 0.11, 0.78), vec3(0.20, side * 0.04, 0.51), under) + vec3(0.0, side * lift * 0.6, 0.0);
    float d = melt(rod(p, hip, knee, 0.092, 0.058), rod(p, knee, foot, 0.060, 0.034), 0.07);
    vec3 toe = foot + mix(vec3(-0.15, 0.0, -0.07), vec3(0.17, 0.0, -0.030), under);
    d = melt(d, rod(p, foot, toe, 0.040, 0.026), 0.04);
    vec3 along = normalize(toe - foot);
    vec3 drop = vec3(along.z, 0.0, -along.x) * (along.x > 0.0 ? 1.0 : -1.0);
    return min(d, rod(p, foot - along * 0.05 + drop * 0.072, toe + along * 0.06 + drop * 0.060, 0.008, 0.006));
  }
  // Distance, and which stuff: 0 coat, 1 scarf, 2 cap
  vec2 figure(vec3 p) {
    float left = smoothstep(-0.5, 0.5, sin(uStride));
    float d = min(leg(p, 1.0, left), leg(p, -1.0, 1.0 - left));
    // A long back in one curve from the hip to the neck
    vec3 waist = vec3(0.12, 0.0, 1.07), chest = vec3(0.32, 0.0, 1.25);
    d = melt(d, melt(rod(p, vec3(-0.05, 0.0, 0.92), waist, 0.120, 0.105), rod(p, waist, chest, 0.105, 0.132), 0.10), 0.09);
    // The skirt of the coat streams back
    float w = sin(uFlutter);
    vec3 thinner = vec3(1.0, 0.80, 1.25);
    d = melt(d, rod(p * thinner, vec3(0.04, 0.0, 1.00) * thinner, vec3(-0.27, 0.02 * w, 0.84 + 0.015 * w) * thinner, 0.110, 0.135), 0.10);
    // Arms held low and open, the hands soft
    vec3 q = vec3(p.x, abs(p.y), p.z);
    vec3 elbow = vec3(0.10, 0.38, 1.10), hand = vec3(-0.13, 0.55, 1.03);
    d = melt(d, melt(rod(q, vec3(0.32, 0.13, 1.28), elbow, 0.070, 0.045), rod(q, elbow, hand, 0.045, 0.026), 0.05), 0.07);
    d = melt(d, rod(q, hand, hand + vec3(-0.09, 0.035, -0.005), 0.026, 0.014), 0.02);
    d = melt(d, rod(p, chest, vec3(0.46, 0.0, 1.42), 0.075, 0.050), 0.06);
    vec2 best = vec2(d, 0.0);
    float cap = length((p - vec3(0.52, 0.0, 1.50)) / vec3(1.10, 0.90, 1.05)) - 0.094;
    // Hair in a knot
    cap = melt(cap, length(p - vec3(0.425, 0.0, 1.595)) - 0.044, 0.02);
    if (cap < best.x) best = vec2(cap, 2.0);
    vec3 neck = p - vec3(0.44, 0.0, 1.385);
    neck.xz = mat2(0.80, 0.60, -0.60, 0.80) * neck.xz;
    float scarf = length(vec2(length(neck.xy) - 0.070, neck.z * 0.75)) - 0.036;
    float w2 = sin(uFlutter - 1.1), w3 = sin(uFlutter - 2.2), w4 = sin(uFlutter - 3.3);
    vec3 thin = vec3(1.0, 2.2, 1.0);
    vec3 a = vec3(0.38, 0.05, 1.41), b = vec3(0.10, 0.07 + 0.015 * w, 1.43 + 0.020 * w), c = vec3(-0.20, 0.06 + 0.03 * w2, 1.40 + 0.035 * w2), e = vec3(-0.50, 0.04 + 0.05 * w3, 1.34 + 0.055 * w3), f = vec3(-0.80, 0.02 + 0.07 * w4, 1.27 + 0.075 * w4);
    vec3 even = p * thin;
    float tail = melt(melt(rod(even, a * thin, b * thin, 0.030, 0.038), rod(even, b * thin, c * thin, 0.038, 0.036), 0.16), melt(rod(even, c * thin, e * thin, 0.036, 0.028), rod(even, e * thin, f * thin, 0.028, 0.008), 0.16), 0.16);
    scarf = min(scarf, tail * 0.5);
    if (scarf < best.x) best = vec2(scarf, 1.0);
    return best;
  }
`;

export const SKATER_VERTEX = /* glsl */ `
  uniform vec3 uAt;
  uniform float uSize;
  uniform float uSide;    // −1 for the reflection in the ice
  varying vec3 vWorld;
  void main() {
    vec3 middle = uAt + vec3(0.0, 0.0, 0.85 * uSize * uSide);
    vec3 across = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
    vec3 up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
    vWorld = middle + (across * position.x + up * position.y) * 1.45 * uSize;
    gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
  }
`;
export const SKATER_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec3 vWorld;
  uniform vec3 uAt;
  uniform float uSize;
  uniform float uSeen;
  uniform vec3 uEye;
  uniform mat3 uBody;     // from the world to the body
  uniform float uPixel;   // metres across one pixel, at the skater
  uniform float uSide;
  uniform float uFar;     // 1 when seen from high up, where he would be lost in the dark
  ${SUN}
  ${FIGURE}
  void main() {
    // What the ice reflects is the figure as seen from below
    vec3 turned = vec3(1.0, 1.0, uSide);
    vec3 o = uBody * (uEye * turned - uAt) / uSize;
    vec3 d = normalize(uBody * ((vWorld - uEye) * turned));
    float t = max(0.0, dot(vec3(0.0, 0.0, 0.85) - o, d) - 1.5);
    float end = t + 3.0;
    vec2 hit = vec2(1.0, 0.0);
    float nearest = 1.0;
    float stuff = 0.0;
    float edge = uPixel / uSize;
    for (int i = 0; i < 60; i++) {
      hit = figure(o + d * t);
      if (hit.x < nearest) { nearest = hit.x; stuff = hit.y; }
      if (hit.x < 0.0012) { nearest = 0.0; break; }
      if (t > end) break;
      t += hit.x * 0.8;
    }
    float cover = clamp(0.8 - nearest / edge, 0.0, 1.0) * uSeen;
    if (cover < 0.004 || (uSide < 0.0 && uFar > 0.9)) discard;
    vec3 p = o + d * t;
    vec2 e = vec2(max(0.006, edge * 0.5), 0.0);
    vec3 n = normalize(vec3(figure(p + e.xyy).x - figure(p - e.xyy).x, figure(p + e.yxy).x - figure(p - e.yxy).x, figure(p + e.yyx).x - figure(p - e.yyx).x) + 1e-6);
    vec3 sun = uBody * SUN;
    vec3 stuffColour = stuff > 1.5 ? mix(vec3(0.075, 0.040, 0.030), vec3(0.50, 0.36, 0.30), uFar) : stuff > 0.5 ? vec3(1.0, 0.040, 0.022) : vec3(0.020, 0.030, 0.050);
    float rim = pow(clamp(1.0 + dot(n, d), 0.0, 1.0), 3.0) * (nearest > 0.0 ? 0.2 : 1.0);
    float light = clamp(dot(n, sun), 0.0, 1.0);
    vec3 up = uBody * vec3(0.0, 0.0, 1.0);
    vec3 c = stuffColour * ((vec3(0.26, 0.36, 0.48)) * (0.7 + 0.5 * dot(n, up)) + GOLD * 3.0 * light);
    c += mix(vec3(0.06, 0.10, 0.14), GOLD * 2.2, smoothstep(-0.3, 0.6, dot(n, sun))) * rim * (stuff > 0.5 ? 0.25 : 0.80) * (1.0 + 0.9 * uFar);
    c *= 1.0 + uFar * (stuff > 0.5 ? 1.4 : 1.2);
    if (uSide < 0.0) cover *= 0.34 * exp(-1.1 * max(0.0, dot(p, up))) * (1.0 - uFar);
    gl_FragColor = vec4(c * cover, cover);
  }
`;

/** The long shadow of the figure on the ice */
export const SHADOW_VERTEX = /* glsl */ `
  uniform vec3 uAt;
  uniform float uSize;
  varying vec3 vWorld;
  ${SUN}
  void main() {
    vec2 across = vec2(-SUNWARD.y, SUNWARD.x);
    vec2 at = uAt.xy + (-SUNWARD * (position.x * 11.5 - 0.7) + across * (position.y - 0.5) * 2.4) * uSize;
    vWorld = vec3(at, 0.0);
    gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
  }
`;
export const SHADOW_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec3 vWorld;
  uniform vec3 uAt;
  uniform float uSize;
  uniform float uSeen;
  uniform mat3 uBody;
  uniform float uPixel;
  ${SUN}
  ${FIGURE}
  void main() {
    vec3 o = uBody * (vWorld - uAt) / uSize;
    vec3 d = uBody * SUN;
    float t = max(0.0, dot(vec3(0.0, 0.0, 0.85) - o, d) - 1.4);
    float open = 1.0;
    for (int i = 0; i < 26; i++) {
      float h = figure(o + d * t).x;
      open = min(open, 0.5 + 0.5 * h / (0.012 + 0.011 * t + 0.35 * uPixel / uSize));
      if (open <= 0.0) break;
      t += max(0.02, h * 0.9);
    }
    open = clamp(open, 0.0, 1.0);
    float away = length(o.xy);
    float dark = (1.0 - open * open * (3.0 - 2.0 * open)) * (0.90 - 0.040 * away) * uSeen;
    gl_FragColor = vec4(vec3(0.0004, 0.0028, 0.006) * dark, dark);
  }
`;

/** Chips of ice from the blade */
export const SPRAY_VERTEX = /* glsl */ `
  attribute vec4 aChip;    // speed in three directions, and the moment it set off
  uniform float uClock;
  uniform float uRows;
  varying float vLeft;
  void main() {
    float age = uClock - aChip.w;
    vec3 at = position + aChip.xyz * age * (1.0 - 0.35 * age) - vec3(0.0, 0.0, 4.9) * age * age;
    at.z = max(at.z, 0.004);
    vLeft = age < 0.0 ? 0.0 : 1.0 - smoothstep(0.25, 0.85, age);
    vec4 seen = viewMatrix * vec4(at, 1.0);
    gl_Position = projectionMatrix * seen;
    gl_PointSize = clamp(0.020 * uRows * projectionMatrix[1][1] * 0.5 / -seen.z, 1.0, 7.0) * step(0.001, vLeft);
  }
`;
export const SPRAY_FRAGMENT = /* glsl */ `
  precision highp float;
  varying float vLeft;
  void main() {
    float r = length(gl_PointCoord - 0.5) * 2.0;
    gl_FragColor = vec4(vec3(1.25, 0.96, 0.78) * smoothstep(1.0, 0.1, r) * vLeft * 0.8, 0.0);
  }
`;

/** Firs from above: whorls of branches, one over the other, with snow on them */
export const FIR_VERTEX = /* glsl */ `
  attribute vec4 aFir;     // where, how high, how wide
  attribute vec3 aWhorl;   // which whorl (0 at the foot, 1 at the top), chance, number of branches
  varying vec2 vAt;
  varying vec4 vKind;
  varying float vPixels;
  uniform float uRows;
  uniform float uHalf;
  uniform vec3 uEye;
  void main() {
    float k = aWhorl.x;
    float wide = aFir.w * (pow(1.0 - k, 0.85) + 0.045);
    vAt = position.xy;
    vKind = vec4(k, aWhorl.y, aWhorl.z, wide);
    vec3 at = vec3(aFir.xy + position.xy * wide, aFir.z * (0.06 + 0.94 * k) - 0.16 * wide * dot(position.xy, position.xy));
    vPixels = wide * uRows / (2.0 * uHalf * distance(uEye, at));
    gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.0);
  }
`;
export const FIR_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec2 vAt;
  varying vec4 vKind;
  varying float vPixels;
  uniform sampler2D uCloud;
  ${SUN}
  void main() {
    float r = length(vAt);
    float a = atan(vAt.y, vAt.x) + vKind.y * 6.283;
    float rag = texture2D(uCloud, vec2(a * 0.318 * 0.5, vKind.y * 7.1)).r;
    float turn = a * vKind.z / 6.2832 + (rag - 0.5) * 0.9;
    float bough = abs(fract(turn) - 0.5) * 2.0;           // 0 in the middle of a branch
    float reach = 0.66 + 0.55 * (rag - 0.35);
    float leaf = reach - r - 0.42 * bough * r;
    float needles = texture2D(uCloud, vAt * 1.9 + vKind.y * 3.7).b;
    leaf += (needles - 0.5) * 0.22;
    float cover = clamp(leaf * vPixels * 0.5 + 0.5, 0.0, 1.0);
    if (cover < 0.01) discard;
    float sunny = clamp(0.5 + 0.6 * dot(vAt / max(r, 0.05), SUNWARD), 0.0, 1.0);
    float white = smoothstep(0.42, 0.75, needles + 0.25 * (1.0 - bough) - 0.15 * r) * (0.45 + 0.55 * vKind.x);
    vec3 c = mix(vec3(0.0025, 0.012, 0.014), vec3(0.012, 0.046, 0.042), needles) + GOLD * 0.10 * sunny * sunny * needles * vKind.x;
    c = mix(c, mix(vec3(0.20, 0.36, 0.52), vec3(2.0, 1.2, 0.82), sunny * sunny * (0.35 + 0.65 * vKind.x)), white * 0.85);
    c *= 0.28 + 0.62 * vKind.x + 0.45 * r * r;
    gl_FragColor = vec4(c * cover, cover);
  }
`;

/** Mist that lifts from the ice along the shore */
export const MIST_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec2 vScreen;
  uniform vec3 uEye;
  uniform mat3 uLook;
  uniform float uHalf;
  uniform float uTime;
  uniform vec3 uShore;
  uniform vec2 uMiddle;
  uniform sampler2D uCloud;
  ${SUN}
  void main() {
    vec3 dir = normalize(uLook * vec3(vScreen * uHalf, -1.0));
    vec2 p = (uEye + dir * (uEye.z / max(-dir.z, 0.05))).xy;
    float beside = abs(p.x - uMiddle.x) / uShore.z;
    float line = uShore.x - uShore.y * pow(beside, 2.4);
    float at = p.y - line;
    float body = texture2D(uCloud, p / vec2(120.0, 60.0) + vec2(uTime * 0.0016, 0.1)).r * 0.6 + texture2D(uCloud, p / vec2(38.0, 21.0) + vec2(uTime * 0.0042, uTime * 0.001)).g * 0.4;
    float band = smoothstep(-20.0, 2.0, at) * (1.0 - smoothstep(6.0, 44.0, at));
    float a = smoothstep(0.42, 0.78, body) * band * 0.30;
    vec3 c = mix(vec3(0.10, 0.17, 0.25), vec3(0.80, 0.46, 0.35), smoothstep(-60.0, 90.0, dot(p - uMiddle, SUNWARD)));
    gl_FragColor = vec4(c * a, a);
  }
`;
