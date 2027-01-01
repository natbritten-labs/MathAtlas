/** Turning by a quaternion, and the room that everything polished reflects */
const COMMON = /* glsl */ `
  #define PI 3.14159265
  vec3 turned(vec4 q, vec3 v) { return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
  vec3 unturned(vec4 q, vec3 v) { return turned(vec4(-q.xyz, q.w), v); }
  float hash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float noise(vec3 x) {
    vec3 i = floor(x), f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
               mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
  }
  // A lit window: where it is round us and how high, half its size, and how soft its edge looks
  float pane(vec2 a, vec2 at, vec2 half_, float soft) {
    vec2 d = a - at;
    d.x = abs(mod(d.x + PI, 2.0 * PI) - PI);
    vec2 e = smoothstep(half_ + soft, half_ - soft, vec2(d.x, abs(d.y)));
    return e.x * e.y;
  }
  const vec3 KEY = vec3(-0.560, 0.600, 0.571);
  /** An old cabinet at night: a tall window, lamps, a little cold light from behind, and dark wood */
  vec3 room(vec3 d, float rough) {
    float soft = 0.025 + rough * 0.55;
    vec2 a = vec2(atan(d.x, d.z), d.y);
    vec3 c = mix(vec3(0.030, 0.017, 0.010), vec3(0.052, 0.036, 0.026), smoothstep(-0.6, 0.9, d.y));
    c += vec3(0.16, 0.085, 0.035) * smoothstep(0.1, -0.9, d.y);
    vec2 bar = (1.0 - smoothstep(vec2(0.0), vec2(0.02 + soft * 0.4), abs(a - vec2(-0.80, 0.55)))) * 0.8 * (1.0 - smoothstep(0.05, 0.3, rough));
    float bars = (1.0 - bar.x) * (1.0 - bar.y);
    c += vec3(3.9, 3.35, 2.6) * pane(a, vec2(-0.80, 0.52), vec2(0.34, 0.33), soft) * bars;
    c += vec3(2.7, 1.35, 0.48) * pane(a, vec2(1.15, 0.16), vec2(0.15, 0.42), soft);
    c += vec3(1.9, 0.90, 0.32) * pane(a, vec2(0.42, -0.42), vec2(0.30, 0.10), soft);
    c += vec3(2.2, 1.55, 0.9) * pane(a, vec2(2.55, 0.30), vec2(0.22, 0.45), soft);
    c += vec3(0.42, 0.62, 0.90) * pane(a, vec2(-2.35, 0.10), vec2(0.20, 0.60), soft);
    // A row of candles all round, low down
    vec2 flame = vec2(mod(a.x + 0.16, 0.5236) - 0.2618, a.y + 0.12);
    vec2 near_ = smoothstep(vec2(0.022, 0.075) + soft, max(vec2(0.022, 0.075) - soft, 0.0), abs(flame));
    c += vec3(3.4, 1.75, 0.62) * near_.x * near_.y / (1.0 + rough * 9.0);
    c += vec3(0.75, 0.62, 0.47) * smoothstep(0.80 - soft, 0.95 + soft, d.y);
    return c;
  }
  /** Light from all round on something that does not shine */
  vec3 around(vec3 n) {
    return vec3(0.145, 0.120, 0.102) + vec3(0.12, 0.10, 0.08) * n.y
      + vec3(0.20, 0.10, 0.04) * max(0.0, dot(n, normalize(vec3(0.9, 0.1, 0.45))))
      + vec3(0.05, 0.08, 0.13) * max(0.0, dot(n, normalize(vec3(-0.5, -0.5, 0.4))));
  }
  const vec3 SUN = vec3(1.85, 1.62, 1.30);
  const vec3 GOLD = vec3(1.0, 0.66, 0.25);
`;

/** The five boxes of the jewel, for shade and reflections. `uBox` holds their directions and `uGrow` their sizes. */
const BOXES = /* glsl */ `
  uniform mat3 uBox[5];
  uniform float uGrow[5];
  float boxFar(vec3 p, float s) { vec3 q = abs(p) - s; return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0); }
  float nearest(vec3 p, int skip) {
    float d = 9.0;
    for (int j = 0; j < 5; j++) if (j != skip) d = min(d, boxFar(p * uBox[j], uGrow[j]));
    return d;
  }
  /** How far along a face, whose direction is n, the nearest other cube meets it */
  float joint(vec3 p, vec3 n, int skip) {
    float best = 9.0;
    for (int j = 0; j < 5; j++) if (j != skip) {
      vec3 c = p * uBox[j], b = abs(c) - uGrow[j];
      vec3 m = step(b.yzx, b) * step(b.zxy, b);
      float lean = dot(m * sign(c), n * uBox[j]);
      best = min(best, boxFar(c, uGrow[j]) / sqrt(max(1.0 - lean * lean, 0.03)));
    }
    return best;
  }
  /** How open a place is to light from all round */
  float openness(vec3 p, vec3 n, int skip) {
    float shut = 0.0, w = 1.0;
    for (int i = 1; i <= 4; i++) {
      float h = 0.05 * float(i * i) * 0.55 + 0.02;
      shut += w * max(0.0, h - nearest(p + n * h, skip)) / h;
      w *= 0.72;
    }
    return clamp(1.0 - shut * 0.52, 0.0, 1.0);
  }
  /** Where a ray enters one of the boxes, or a negative number */
  float enter(vec3 o, vec3 d, int j) {
    vec3 m = 1.0 / (d * uBox[j] + 1e-6), n = m * (o * uBox[j]), k = abs(m) * uGrow[j];
    vec3 a = -n - k, b = -n + k;
    float from = max(max(a.x, a.y), a.z), to = min(min(b.x, b.y), b.z);
    return from > to || to < 0.0 ? -1.0 : from;
  }
  /** Soft shadow of the boxes, by following the ray */
  float sunlit(vec3 o, vec3 d, int skip) {
    float s = 1.0, t = 0.02;
    for (int i = 0; i < 14; i++) {
      float h = nearest(o + d * t, skip);
      s = min(s, 0.5 + 0.5 * h * 11.0 / t);
      if (s < 0.0 || t > 2.6) break;
      t += clamp(h, 0.03, 0.4);
    }
    s = max(s, 0.0);
    return s * s * (3.0 - 2.0 * s);
  }
`;

export const STONE_VERTEX = /* glsl */ `
  attribute float aCube;
  attribute float aJewel;
  uniform mat3 uBox[5];
  uniform float uGrow[5];
  uniform vec4 uTurn[COPIES];
  uniform vec4 uSpot[COPIES]; // where it hangs, and how lit it is
  varying vec3 vIn;     // in the jewel
  varying vec3 vCube;   // in the cube
  varying vec3 vOut;    // in the world
  flat varying vec4 vTurn;
  flat varying vec2 vKind;
  vec3 turnBy(vec4 q, vec3 v) { return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
  void main() {
    int k = int(aCube + 0.5), j = int(aJewel + 0.5);
    vCube = position * uGrow[k];
    vIn = uBox[k] * vCube;
    vTurn = uTurn[j];
    vKind = vec2(aCube, uSpot[j].w);
    vOut = turnBy(vTurn, vIn) + uSpot[j].xyz;
    gl_Position = projectionMatrix * viewMatrix * vec4(vOut, 1.0);
  }
`;

export const STONE_FRAGMENT = /* glsl */ `
  ${COMMON}
  ${BOXES}
  uniform vec2 uGlint;  // a band of light: how far along it is, and how strong
  uniform float uClick; // a soft flash when it falls into place
  varying vec3 vIn;
  varying vec3 vCube;
  varying vec3 vOut;
  flat varying vec4 vTurn;
  flat varying vec2 vKind;
  #ifndef DISTANT
    uniform vec3 uBars[60]; // the two ends of each bar of the cage
    /** The slender shadows of the cage */
    float barred(vec3 o, vec3 d) {
      float s = 1.0;
      for (int i = 0; i < 30; i++) {
        vec3 a = uBars[2 * i], u = uBars[2 * i + 1] - a, w = o - a;
        float ud = dot(u, d), k = clamp((dot(u, w) - ud * dot(d, w)) / max(dot(u, u) - ud * ud, 1e-4), 0.0, 1.0);
        float t = ud * k - dot(d, w);
        if (t < 0.0) continue;
        float thick = 0.022 + 0.022 * smoothstep(0.10, 0.03, abs(k - 0.5)) + 0.05 * smoothstep(0.08, 0.0, min(k, 1.0 - k));
        s *= mix(0.22, 1.0, smoothstep(thick * 0.5, thick * 1.3 + t * 0.035, length(w + d * t - u * k)));
      }
      return s;
    }
  #endif

  struct Stone { vec3 body; float metal; float rough; vec3 tilt; vec3 inner; };

  /** What each cube is made of. uv runs from −1 to 1 over a face, p is the place in the cube, eye looks along the face's own directions. */
  Stone stone(int k, vec2 uv, vec3 p, vec3 eye, vec3 n, float px) {
    Stone s;
    s.tilt = vec3(0.0); s.inner = vec3(0.0); s.metal = 0.0; s.rough = 0.05;
    float fine = 1.0 - smoothstep(0.004, 0.018, px);
    if (k == 0) {
      // Gold, engraved with fine rays from the middle of each face, and a few rings across them
      float r = length(uv), a = atan(uv.y, uv.x);
      float ray = cos(a * 120.0), ring = cos(r * 42.0);
      s.body = vec3(1.0, 0.70, 0.27);
      s.metal = 1.0;
      s.rough = 0.15;
      s.tilt = vec3(vec2(-uv.y, uv.x) * ray * 0.060 + uv * smoothstep(0.80, 1.0, ring) * sin(r * 42.0) * 0.30, 0.0) / max(r, 0.01) * fine;
    } else if (k == 1) {
      // Deep red enamel over an engraved sunburst, seen through the glass
      vec2 deep = uv - eye.xy / max(eye.z, 0.35) * 0.07;
      float r = length(deep), a = atan(deep.y, deep.x);
      float ray = cos(a * 60.0), ring = cos(r * 46.0);
      vec2 side = (vec2(-deep.y, deep.x) * ray + deep * sin(r * 46.0) * 0.8) / max(r, 0.01) * mix(0.3, 1.0, fine);
      float flash = pow(max(0.0, 0.5 + 0.5 * dot(normalize(vec3(side * 1.3 + eye.xy * 1.2, 1.0)), normalize(vec3(-0.35, 0.5, 0.8)))), 9.0);
      s.body = vec3(0.19, 0.0042, 0.012) * (0.50 + 0.50 * mix(0.5, (0.5 + 0.5 * ray) * (0.6 + 0.4 * ring), fine));
      s.inner = vec3(1.0, 0.040, 0.030) * flash * 0.42 * mix(0.6, 1.0, fine);
    } else if (k == 2) {
      // Lapis lazuli: deep blue clouds, a few pale veins and flecks of fool's gold
      float cloud = noise(p * 3.1 + 7.0) * 0.6 + noise(p * 8.3) * 0.4;
      s.body = mix(vec3(0.0035, 0.011, 0.085), vec3(0.018, 0.070, 0.42), smoothstep(0.25, 0.75, cloud));
      float vein = abs(noise(p * 2.3 + 21.0) + 0.35 * noise(p * 7.0 + 3.0) - 0.70);
      s.body = mix(s.body, vec3(0.16, 0.22, 0.40), smoothstep(0.030, 0.0, vein) * 0.40);
      float speck = smoothstep(0.76, 0.82, noise(p * 58.0 + 40.0)) * smoothstep(0.35, 0.60, noise(p * 4.0 + 11.0));
      s.metal = speck * fine;
      s.body = mix(s.body, vec3(1.0, 0.78, 0.42), s.metal);
      s.rough = mix(0.05, 0.22, s.metal);
    } else if (k == 3) {
      // Malachite: rings grown one round another
      vec3 w = p + 0.30 * vec3(noise(p * 1.9), noise(p * 1.9 + 9.0), noise(p * 1.9 + 17.0));
      float r = min(length(w - vec3(0.95, 0.75, 1.15)), min(length(w - vec3(-0.75, 0.95, -0.95)), length(w - vec3(0.35, -1.15, 0.75))));
      r = min(r, length(w - vec3(-1.05, -0.65, 0.85)));
      float band = r * 15.0 + 1.3 * noise(p * 3.0);
      float tone = 0.5 + 0.42 * sin(band * 2.6) + 0.22 * sin(band * 7.9) * (1.0 - smoothstep(0.010, 0.03, px));
      tone *= 0.74 + 0.26 * sin(band * 0.83);
      tone = smoothstep(0.20, 0.72, tone);
      s.body = mix(vec3(0.0020, 0.040, 0.024), vec3(0.075, 0.44, 0.22), tone);
    } else {
      // Mother-of-pearl: pale, with colours that move as you do
      float flow = noise(vec3(uv * vec2(0.9, 2.2), 1.0) + p * 0.4) + 0.12 * noise(p * 5.0);
      vec3 film = 0.5 + 0.5 * cos(2.0 * PI * (flow * 1.25 + eye.z * 1.1 + vec3(0.0, 0.30, 0.62)));
      s.body = mix(vec3(0.56, 0.525, 0.47), vec3(0.62, 0.58, 0.56) * (0.66 + 0.50 * film), 0.36);
      s.body *= 0.93 + 0.07 * sin(flow * 46.0);
      s.rough = 0.11;
      s.tilt = vec3(0.05 * sin(flow * 17.0), 0.05 * cos(flow * 13.0), 0.0);
    }
    return s;
  }
  vec3 plain(int k) {
    return k == 0 ? vec3(0.62, 0.36, 0.11) : k == 1 ? vec3(0.16, 0.006, 0.012) : k == 2 ? vec3(0.012, 0.040, 0.22) : k == 3 ? vec3(0.030, 0.21, 0.115) : vec3(0.60, 0.55, 0.49);
  }

  void main() {
    int k = int(vKind.x + 0.5);
    float size = uGrow[k], lit = vKind.y;
    vec3 a = abs(vCube) / size;
    vec3 f = a.x > a.y && a.x > a.z ? vec3(1, 0, 0) : a.y > a.z ? vec3(0, 1, 0) : vec3(0, 0, 1);
    vec3 face = f * sign(vCube);
    vec2 uv = (f.x > 0.5 ? vCube.yz : f.y > 0.5 ? vCube.zx : vCube.xy) / size;
    vec3 ux = f.x > 0.5 ? vec3(0, 1, 0) : f.y > 0.5 ? vec3(0, 0, 1) : vec3(1, 0, 0), uy = cross(f, ux);
    float px = length(fwidth(vCube)) * 0.75;
    float edge = (1.0 - max(abs(uv.x), abs(uv.y))) * size;

    vec3 eyeWorld = normalize(cameraPosition - vOut), eye = unturned(vTurn, eyeWorld), eyeCube = eye * uBox[k];
    vec3 along = vec3(dot(eyeCube, ux), dot(eyeCube, uy), abs(dot(eyeCube, face)));
    // A rounded edge, as wide as a goldsmith would leave it
    float w = max(0.028, px * 1.2);
    vec3 n = normalize(sign(vCube) * max(a * size - (size - w), 0.0) + face * 1e-4);
    float seam = joint(vIn, uBox[k] * face, k);

    Stone s = stone(k, uv, vCube + float(k) * 3.7, along, face, px);
    // Gold wire let into the stone beside each edge, and run along every joint
    float wire = smoothstep(0.0085 + px * 0.9, 0.0085 - px * 0.4, abs(edge - 0.098));
    float weld = smoothstep(0.0125 + px * 0.9, 0.0125 - px * 0.4, seam);
    float gold = max(wire * (1.0 - smoothstep(0.012, 0.03, px)), weld * (1.0 - smoothstep(0.02, 0.05, px) * 0.75));
    vec3 round_ = wire > weld ? (abs(uv.x) > abs(uv.y) ? ux * sign(uv.x) : uy * sign(uv.y)) * clamp((0.098 - edge) / 0.0085, -1.0, 1.0) * 0.8 * (1.0 - smoothstep(0.003, 0.007, px)) : vec3(0.0);
    // Engraving stops short of the edge, and every face is ground very slightly round, so that light slides over it
    vec2 tilt = s.tilt.xy * smoothstep(0.035, 0.06, edge) * smoothstep(0.08, 0.45, along.z) + uv * 0.085;
    n = normalize(n + (1.0 - gold) * (ux * tilt.x + uy * tilt.y) + gold * round_);
    // The seam is a round bead of gold: bright along its top, dark where it meets the stone
    float bead = mix(1.0, 0.16 + 0.84 * smoothstep(0.0125, 0.003, seam) * smoothstep(-0.001, 0.0035, seam), 1.0 - smoothstep(0.003, 0.007, px));
    s.body = mix(s.body, vec3(1.0, 0.70, 0.28) * (weld > wire ? bead : 1.0), gold);
    s.metal = mix(s.metal, 1.0, gold);
    s.rough = mix(s.rough, 0.12, gold);
    s.inner *= 1.0 - gold;
    // A dark line on either side of the wire, where the stone was cut for it
    float groove = (1.0 - smoothstep(0.012, 0.03, px)) * smoothstep(0.018 + px, 0.010, abs(edge - 0.098)) * (1.0 - wire);
    s.body *= 1.0 - 0.6 * groove;

    vec3 nIn = uBox[k] * n, nWorld = turned(vTurn, nIn);
    vec3 facing = uBox[k] * face;
    float open = openness(vIn, facing, k);
    float contact = smoothstep(0.0, 0.10, seam);
    open *= mix(0.5, 1.0, contact);
    vec3 key = unturned(vTurn, normalize(KEY));
    float sun = max(0.0, dot(nIn, key));
    #ifndef DISTANT
      if (sun > 0.0) sun *= sunlit(vIn + facing * 0.004, key, k) * barred(vIn, key);
    #else
      sun *= open;
    #endif

    vec3 mirror = reflect(-eye, nIn), mirrorWorld = turned(vTurn, mirror);
    float look = max(0.0, dot(nIn, eye));
    vec3 back = room(mirrorWorld, s.rough + px * 1.5);
    float clear = mix(0.35, 1.0, open);
    #ifndef DISTANT
      // What the polish sees of the other cubes
      float near_ = 9.0;
      int hit = -1;
      for (int j = 0; j < 5; j++) if (j != k) { float t = enter(vIn + facing * 0.003, mirror, j); if (t > 0.0 && t < near_) { near_ = t; hit = j; } }
      if (hit >= 0) {
        vec3 at = vIn + mirror * near_, q = at * uBox[hit];
        vec3 b = abs(q), m = step(b.yzx, b) * step(b.zxy, b) * sign(q);
        vec3 there = turned(vTurn, uBox[hit] * m);
        float rim = 1.0 - max(min(b.x, b.y), min(max(b.x, b.y), b.z)) / uGrow[hit];
        vec3 c = plain(hit) * (around(there) + SUN * 0.5 * max(0.0, dot(there, normalize(KEY))));
        c = mix(c, GOLD * 0.45, smoothstep(0.02, 0.0, abs(rim - 0.098)));
        back = c * smoothstep(0.0, 0.22, near_);
        clear = 1.0;
      }
    #endif
    float glance = pow(1.0 - look, 5.0);
    vec3 shine = mix(vec3(0.024), s.body, s.metal);
    shine += (1.0 - shine) * glance * (1.0 - s.rough * 2.0);
    vec3 light = around(nWorld) * open + SUN * sun;
    vec3 c = s.body * (1.0 - s.metal) * light + s.inner * (0.25 * open + sun * 1.5);
    c += back * shine * clear;
    // Lamps are small and bright: a crisp point of each on anything polished
    vec3 halfway = normalize(key + eye);
    float tight = mix(900.0, 90.0, smoothstep(0.04, 0.2, s.rough));
    c += SUN * shine * pow(max(0.0, dot(nIn, halfway)), tight) * tight * 0.012 * sun;

    // A whole face can mirror the window. Hold it back, so that it stays gold and its engraving can be seen.
    float peak = max(c.r, max(c.g, c.b));
    c *= mix(peak > 0.62 ? (0.62 + (peak - 0.62) * 0.26) / peak : 1.0, 1.0, gold);

    // The travelling light, and the flash on settling, run along the gold
    float band = exp(-pow((dot(vIn, normalize(vec3(0.62, 0.55, 0.56))) - uGlint.x) / 0.13, 2.0)) * uGlint.y;
    c += GOLD * (band * 1.9 + uClick * 1.1) * max(weld * bead, wire * 0.45) + s.body * band * 0.20;
    c += (s.body * 0.22 + s.inner * 0.3) * uClick * open;
    gl_FragColor = vec4(min(c * lit, 9.0), 1.0);
  }
`;

/** Gold that is turned with a jewel: the bars and knobs of the cage */
export const CAGE_VERTEX = /* glsl */ `
  attribute vec3 aFrom;
  attribute vec3 aTo;
  attribute float aJewel;
  uniform vec4 uTurn[COPIES];
  uniform vec4 uSpot[COPIES];
  uniform float uThick;
  varying vec3 vIn;
  varying vec3 vNormalIn;
  varying vec3 vOut;
  flat varying vec4 vTurn;
  flat varying float vLit;
  vec3 turnBy(vec4 q, vec3 v) { return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
  void main() {
    int j = int(aJewel + 0.5);
    vec3 run = aTo - aFrom;
    float len = length(run);
    vec3 y = len > 0.0 ? run / len : vec3(0, 1, 0);
    vec3 x = len > 0.0 ? normalize(cross(y, aFrom + aTo)) : vec3(1, 0, 0), z = cross(x, y);
    mat3 m = mat3(x, y, z);
    // Bars have their length from 0 to 1 up the y axis; knobs have no length
    vec3 p = len > 0.0 ? vec3(position.x * uThick, position.y * len, position.z * uThick) : position * uThick;
    vIn = aFrom + m * p;
    vNormalIn = m * normal;
    vTurn = uTurn[j];
    vLit = uSpot[j].w;
    vOut = turnBy(vTurn, vIn) + uSpot[j].xyz;
    gl_Position = projectionMatrix * viewMatrix * vec4(vOut, 1.0);
  }
`;

export const CAGE_FRAGMENT = /* glsl */ `
  ${COMMON}
  ${BOXES}
  uniform float uClick;
  uniform vec2 uGlint;
  uniform float uSeen;
  varying vec3 vIn;
  varying vec3 vNormalIn;
  varying vec3 vOut;
  flat varying vec4 vTurn;
  flat varying float vLit;
  vec3 plain(int k) {
    return k == 0 ? vec3(0.62, 0.36, 0.11) : k == 1 ? vec3(0.22, 0.008, 0.014) : k == 2 ? vec3(0.014, 0.05, 0.28) : k == 3 ? vec3(0.035, 0.24, 0.13) : vec3(0.60, 0.55, 0.49);
  }
  void main() {
    vec3 n = normalize(vNormalIn), eyeWorld = normalize(cameraPosition - vOut), eye = unturned(vTurn, eyeWorld);
    if (dot(n, eye) < 0.0) n = normalize(n - eye * dot(n, eye) * 1.02);
    vec3 mirror = reflect(-eye, n), world = turned(vTurn, n);
    vec3 back = room(turned(vTurn, mirror), 0.07);
    #ifndef DISTANT
      float near_ = 9.0;
      for (int j = 0; j < 5; j++) {
        float t = enter(vIn, mirror, j);
        if (t > 0.0 && t < near_) {
          near_ = t;
          vec3 q = (vIn + mirror * t) * uBox[j], b = abs(q), m = step(b.yzx, b) * step(b.zxy, b) * sign(q), there = turned(vTurn, uBox[j] * m);
          back = plain(j) * (around(there) + SUN * 0.6 * max(0.0, dot(there, normalize(KEY))));
        }
      }
    #endif
    float open = smoothstep(-0.10, 0.28, nearest(vIn + n * 0.16, -1));
    vec3 f = vec3(1.0, 0.655, 0.27);
    f += (1.0 - f) * pow(1.0 - max(0.0, dot(n, eye)), 5.0);
    vec3 c = f * (back * mix(0.5, 1.0, open) + around(world) * 0.20 * open);
    vec3 key = unturned(vTurn, normalize(KEY));
    c += f * SUN * pow(max(0.0, dot(n, normalize(key + eye))), 260.0) * 3.0 * open;
    float band = exp(-pow((dot(vIn, normalize(vec3(0.62, 0.55, 0.56))) - uGlint.x) / 0.20, 2.0)) * uGlint.y;
    c += f * (uClick * 0.55 + band * 0.5) * (0.3 + 0.7 * open);
    gl_FragColor = vec4(min(c * vLit, 9.0), uSeen);
  }
`;

/** Chains, and the pin that a turn goes round */
export const METAL_VERTEX = /* glsl */ `
  attribute float aLit;
  varying vec3 vNormalOut;
  varying vec3 vOut;
  varying float vAlong;
  varying float vLit;
  void main() {
    mat4 m = modelMatrix * instanceMatrix;
    vec4 at = m * vec4(position, 1.0);
    vOut = at.xyz;
    vAlong = position.y * length(m[1].xyz);
    vNormalOut = normalize(mat3(m) * (normal / vec3(dot(m[0].xyz, m[0].xyz), dot(m[1].xyz, m[1].xyz), dot(m[2].xyz, m[2].xyz))));
    vLit = aLit;
    gl_Position = projectionMatrix * viewMatrix * at;
  }
`;
export const METAL_FRAGMENT = /* glsl */ `
  ${COMMON}
  uniform float uLinks; // links to a unit of length, or none
  uniform float uSeen;
  varying vec3 vNormalOut;
  varying vec3 vOut;
  varying float vAlong;
  varying float vLit;
  void main() {
    vec3 n = normalize(vNormalOut), eye = normalize(cameraPosition - vOut);
    float link = 1.0;
    if (uLinks > 0.0) {
      float s = vAlong * uLinks, blur = fwidth(s);
      n = normalize(n + vec3(0.0, 0.9 * sin(s * 2.0 * PI), 0.0) * (1.0 - smoothstep(0.2, 0.6, blur)));
      link = mix(smoothstep(0.0, 0.25, abs(fract(s) - 0.5)) * 0.9 + 0.1, 0.7, smoothstep(0.2, 0.6, blur));
    }
    vec3 c = vec3(0.98, 0.60, 0.215) * (room(reflect(-eye, n), 0.10) + around(n) * 0.25) * link;
    // Chains go up into the dark, behind the words
    gl_FragColor = vec4(min(c * vLit, 9.0), uSeen);
  }
`;

/** The cabinet behind: a niche lined with velvet for each family, in dark wood with a brass moulding */
export const WALL_VERTEX = /* glsl */ `
  varying vec2 vAt;
  void main() {
    vec4 at = modelMatrix * vec4(position, 1.0);
    vAt = at.xy;
    gl_Position = projectionMatrix * viewMatrix * at;
  }
`;
export const WALL_FRAGMENT = /* glsl */ `
  ${COMMON}
  uniform vec4 uBay[5];  // centre, and half the width and height
  uniform float uRise;   // how far the arch rises
  uniform float uBayLit[5];
  uniform float uSoft;
  varying vec2 vAt;
  float niche(vec2 p, vec4 b) {
    vec2 q = p - b.xy;
    // A flat bottom, straight sides, and a round or flattened arch
    float spring = b.w - uRise;
    if (q.y > spring) {
      vec2 e = vec2(q.x / b.z, (q.y - spring) / uRise);
      float k = length(e);
      return k * (k - 1.0) / max(length(vec2(e.x / b.z, e.y / uRise)), 1e-3);
    }
    vec2 d = vec2(abs(q.x) - b.z, -b.w - q.y);
    return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
  }
  void main() {
    float d = 99.0, lit = 0.0;
    vec4 b = uBay[0];
    for (int i = 0; i < 5; i++) { float e = niche(vAt, uBay[i]); if (e < d) { d = e; b = uBay[i]; lit = uBayLit[i]; } }
    vec2 q = (vAt - b.xy) / b.zw;
    // Walnut, with its grain running upright
    float grain = noise(vec3(vAt.x * 1.9, vAt.y * 0.10, 2.0)) * 0.6 + noise(vec3(vAt.x * 7.0, vAt.y * 0.35, 5.0)) * 0.4;
    vec3 wood = mix(vec3(0.0105, 0.0048, 0.0026), vec3(0.046, 0.0215, 0.0098), grain * grain * 1.5);
    wood *= 0.55 + 0.9 * exp(-d * 0.30);
    // Velvet, hanging in folds, lit from above
    float fold = 0.5 + 0.5 * sin(vAt.x * 2.1 + 1.4 * noise(vec3(vAt.x * 0.25, vAt.y * 0.10, 1.0)) * 6.0);
    fold = mix(fold, 0.5, smoothstep(0.3, 1.2, uSoft));
    vec3 velvet = mix(vec3(0.0105, 0.0016, 0.0032), vec3(0.085, 0.0100, 0.0160), pow(fold, 1.6));
    float pool = exp(-dot(q * vec2(0.9, 0.75) - vec2(0.0, 0.30), q * vec2(0.9, 0.75) - vec2(0.0, 0.30)) * 1.5);
    velvet *= (0.14 + 1.5 * pool) * (0.18 + 0.95 * lit) * smoothstep(0.0, -1.5, d);
    float px = fwidth(d) + uSoft * 0.12;
    vec3 c = mix(velvet, wood, smoothstep(-px, px, d));
    // Two brass mouldings. The light catches the left shoulder of each arch.
    vec2 up = normalize(vec2(dFdx(d), dFdy(d)) + 1e-6);
    float catch_ = 0.20 + 1.5 * pow(max(0.0, dot(up, normalize(vec2(-0.62, 0.78)))), 5.0) + 0.35 * pow(max(0.0, dot(up, normalize(vec2(0.9, 0.3)))), 8.0);
    float bead = smoothstep(0.20 + px, 0.06, abs(d - 0.30)) + 0.5 * smoothstep(0.08 + px, 0.0, abs(d - 0.95));
    c += vec3(0.30, 0.155, 0.046) * bead * catch_ * (0.45 + 0.75 * lit);
    c *= smoothstep(62.0, 16.0, length(vAt * vec2(0.9, 1.25)));
    gl_FragColor = vec4(c, 1.0);
  }
`;

/** The shade of a jewel on the velvet */
export const SHADE_VERTEX = /* glsl */ `
  attribute vec3 aSpot;
  varying vec2 vAt;
  void main() { vAt = position.xy; gl_Position = projectionMatrix * viewMatrix * vec4(aSpot + vec3(position.xy * 2.9, 0.0), 1.0); }
`;
export const SHADE_FRAGMENT = /* glsl */ `
  varying vec2 vAt;
  void main() { gl_FragColor = vec4(0.0, 0.0, 0.0, 0.78 * smoothstep(1.0, 0.45, length(vAt))); }
`;

/** The picture of the cabinet, as sharp or as soft as the lens makes it */
export const LENS_FRAGMENT = /* glsl */ `
  uniform sampler2D uPicture;
  uniform float uBlur; // radius, as a part of the screen's height
  uniform float uAspect;
  uniform float uRows;
  varying vec2 vScreen;
  void main() {
    vec2 uv = vec2(vScreen.x / uAspect, vScreen.y) * 0.5 + 0.5;
    vec3 c = texture2D(uPicture, uv).rgb;
    if (uBlur > 0.0004) {
      // A round opening: places spread evenly over a disc
      float all = 1.0, level = max(0.0, log2(uBlur * uRows * 1.5 / sqrt(float(TAPS))));
      c = textureLod(uPicture, uv, level).rgb;
      for (int i = 1; i < TAPS; i++) {
        float r = sqrt(float(i) / float(TAPS)), a = float(i) * 2.399963;
        vec2 o = vec2(cos(a) / uAspect, sin(a)) * r * uBlur;
        vec3 s = textureLod(uPicture, uv + o, level).rgb;
        float w = 0.8 + 0.5 * r;
        c += s * w; all += w;
      }
      c /= all;
    }
    gl_FragColor = vec4(c, 1.0);
  }
`;
