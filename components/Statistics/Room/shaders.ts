import { COLUMNS, LAKE_DEPTH, LAKE_WIDTH, ROWS } from '@/lib/statistics/flamingos';
import { REACH } from './textures';

/** The early sun, up and to the right, and what all the shaders share */
const COMMON = /* glsl */ `
  uniform float uTime;
  uniform sampler2D uNoise;
  uniform sampler2D uLit;
  uniform float uDim;       // how far everything outside the chosen squares is darkened
  const vec3 SUN = vec3(0.685, 0.550, -0.478);
  const vec3 SUNLIGHT = vec3(1.78, 1.42, 1.00);
  const vec3 SKYLIGHT = vec3(0.34, 0.47, 0.60);
  const vec2 LAKE = vec2(${LAKE_WIDTH}.0, ${LAKE_DEPTH}.0);
  /** Soft shadows of high clouds, drifting */
  float cloud(vec2 p) {
    float c = texture2D(uNoise, p / 620.0 + vec2(uTime * 0.0011, 0.31)).r;
    return 1.0 - 0.13 * smoothstep(0.55, 0.82, c);
  }
  float litAt(vec2 p) {
    vec2 g = p / LAKE + 0.5;
    if (g.x < 0.0 || g.y < 0.0 || g.x >= 1.0 || g.y >= 1.0) return 0.0;
    return texelFetch(uLit, ivec2(g * vec2(${COLUMNS}.0, ${ROWS}.0)), 0).r;
  }
  /** How much light the lake gets at a place */
  float share(vec2 p) {
    float l = litAt(p);
    return cloud(p) * mix(1.0 - 0.34 * uDim * (1.0 - l), 1.16, l * 0.8);
  }
`;

const HAZE = /* glsl */ `
  uniform vec2 uScreen;
  /** More light where the finish and the shade behind the title will take some away */
  vec3 lens(vec3 c) {
    vec2 v = gl_FragCoord.xy / uScreen;
    vec2 d = (v - vec2(0.5, 0.56)) * vec2(min(uScreen.x / uScreen.y, 1.4), 1.0);
    return c / (1.0 - 0.35 * smoothstep(0.45, 1.1, length(d))) * (1.0 + 0.9 * smoothstep(0.66, 0.92, v.y));
  }
  vec3 haze(vec3 c, float far) { return mix(c, vec3(0.30, 0.44, 0.47), 0.20 * smoothstep(480.0, 1100.0, far)); }
`;

export const WATER_VERTEX = /* glsl */ `
  varying vec3 vAt;
  void main() { vAt = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }
`;

export const WATER_FRAGMENT = /* glsl */ `
  ${COMMON}
  ${HAZE}
  varying vec3 vAt;
  uniform sampler2D uDepth;
  uniform sampler2D uShade;     // shadows of the birds, as seen on the screen
  uniform sampler2D uMirror;    // the birds upside down, as seen on the screen
  uniform float uNear;
  uniform float uClose;         // 1 beside the birds, 0 high above them
  uniform float uGrid;
  uniform float uFrame;         // how plainly the squares are framed
  vec4 look(float size, vec2 shift) { return texture2D(uNoise, vAt.xz / size + shift); }
  /** Two sets of ripples that cross each other */
  vec2 slopes(float size, float speed) {
    vec2 q = vAt.xz / size;
    float e = 1.0 / 180.0;
    vec2 a = q + vec2(0.021, 0.013) * uTime * speed;
    vec2 b = q.yx * 1.31 + vec2(-0.017, 0.024) * uTime * speed;
    float a0 = texture2D(uNoise, a).g, b0 = texture2D(uNoise, b).g;
    return vec2(texture2D(uNoise, a + vec2(e, 0.0)).g - a0, texture2D(uNoise, a + vec2(0.0, e)).g - a0)
      + vec2(texture2D(uNoise, b + vec2(0.0, e)).g - b0, texture2D(uNoise, b + vec2(e, 0.0)).g - b0);
  }
  void main() {
    vec2 p = vAt.xz;
    float foot = length(fwidth(p));
    vec2 uv = (p - vec2(${REACH.x}.0, ${REACH.z}.0)) / vec2(${REACH.w}.0, ${REACH.d}.0);
    vec4 broad = look(210.0, vec2(0.13, 0.4));
    vec4 mid = look(58.0, vec2(0.7, 0.2));
    vec4 fine = look(17.0, vec2(0.3, 0.9));
    vec4 grain = look(4.7, vec2(0.0));
    float d = texture2D(uDepth, uv).r;
    float edge = d + (mid.r - 0.5) * 0.075 + (fine.r - 0.5) * 0.042 + (grain.r - 0.5) * 0.02;

    // Water, from milk to jade to the dark of the pool
    vec3 deep = mix(vec3(0.002, 0.165, 0.215), vec3(0.005, 0.245, 0.275), mid.g);
    vec3 jade = mix(vec3(0.010, 0.420, 0.390), vec3(0.040, 0.540, 0.430), broad.g);
    vec3 milk = vec3(0.230, 0.800, 0.680);
    vec3 thin = vec3(0.640, 0.960, 0.780);
    float w = edge + (broad.r - 0.5) * 0.20;
    vec3 c = mix(thin, milk, smoothstep(0.015, 0.15, w));
    c = mix(c, jade, smoothstep(0.13, 0.42, w));
    c = mix(c, deep, smoothstep(0.40, 0.98, w));
    // Blooms of red and rose algae in the warm shallows, drawn out along the shore
    float bloom = smoothstep(0.42, 0.70, look(150.0, vec2(0.21, 0.66)).r + (fine.g - 0.5) * 0.16);
    float strands = smoothstep(0.30, 0.75, 0.5 + 0.5 * sin(edge * 105.0 + mid.g * 9.0));
    float where = smoothstep(-0.01, 0.03, edge) * smoothstep(0.20, 0.07, edge);
    c = mix(c, mix(vec3(0.62, 0.150, 0.085), vec3(0.78, 0.330, 0.250), strands), bloom * (1.0 - 0.75 * uNear) * where * (0.35 + 0.55 * strands));

    // Dry ground: a white crust at the waterline, tide marks behind it, then pale salt with cracks
    float dry = smoothstep(0.004, -0.004 - foot * 0.004, edge);
    float marks = 0.5 + 0.5 * sin(edge * 170.0 + fine.g * 5.0);
    vec3 sand = mix(vec3(0.50, 0.42, 0.34), vec3(0.74, 0.68, 0.62), mid.g);
    sand = mix(sand, vec3(0.62, 0.22, 0.13), 0.70 * bloom * smoothstep(-0.02, -0.08, edge) * smoothstep(-0.34, -0.14, edge));
    vec3 salt = vec3(0.92, 1.00, 1.10) * (0.86 + 0.20 * grain.a);
    float white = max(smoothstep(-0.055, -0.004, edge), smoothstep(0.40, 0.72, broad.r + marks * 0.20 - 0.4 * smoothstep(0.0, -0.4, edge) + 0.12));
    vec3 ground = mix(sand, salt, clamp(white, 0.0, 1.0) * (0.62 + 0.38 * marks));
    float cracks = 1.0 - smoothstep(0.02, 0.16, look(26.0, vec2(0.0)).b);
    ground *= 1.0 - 0.20 * cracks;
    c = mix(c, ground, dry);
    // A lace of salt just under the water
    c = mix(c, vec3(0.92, 0.95, 0.86), (1.0 - dry) * smoothstep(0.034, 0.002, edge) * (0.35 + 0.5 * grain.r));

    // Close to, the ripples and the net of light on the bottom can be seen
    float near = smoothstep(0.30, 0.03, foot);
    vec2 slope = slopes(4.4, 1.0) * 0.55 + slopes(1.7, 1.5) * 0.45;
    slope *= 1.0 - dry;
    if (near > 0.0) {
      float n1 = look(3.1, vec2(0.012, 0.009) * uTime + slope * 0.4).g;
      float n2 = texture2D(uNoise, p.yx / 2.6 - vec2(0.010, 0.013) * uTime + slope * 0.4).g;
      float net = pow(1.0 - min(1.0, abs(n1 - n2) * 2.6), 5.0);
      c *= 1.0 + near * (1.0 - dry) * (0.42 * net - 0.12);
      c *= 1.0 - 0.16 * near * smoothstep(0.35, 0.7, grain.r) * (1.0 - dry);
    }

    vec2 seen = gl_FragCoord.xy / uScreen;
    vec2 stir = slope * (1.0 - dry) * near;
    float shade = texture2D(uShade, seen + stir * 0.055).r;
    float light = share(p);
    c *= (SUNLIGHT * 0.80 + SKYLIGHT * 0.62) * light;
    c *= mix(vec3(1.0), vec3(0.30, 0.44, 0.53), shade);

    // What the water mirrors: the sky with its clouds, the sun, and the birds
    vec3 toEye = normalize(cameraPosition - vAt);
    vec3 n = normalize(vec3(-slope.x * 0.9 * near, 1.0, -slope.y * 0.9 * near));
    float glance = pow(1.0 - max(dot(toEye, n), 0.0), 4.0);
    vec3 up = reflect(-toEye, n);
    vec2 high = p / 520.0 + up.xz / max(up.y, 0.25) * 0.55 + vec2(uTime * 0.0016, 0.0);
    float puffs = smoothstep(0.42, 0.92, texture2D(uNoise, high).r);
    vec3 sky = mix(vec3(0.26, 0.45, 0.66), vec3(1.05, 1.08, 1.10), puffs);
    float wet = 1.0 - dry;
    c += wet * sky * (0.012 + 0.030 * puffs * smoothstep(0.15, 0.7, edge) + 0.55 * glance) * light * light;
    float glint = pow(max(dot(up, SUN), 0.0), 260.0) * near;
    c += wet * glint * vec3(3.4, 2.7, 1.9);
    // From high up, the sun breaks into sparks on the side where it stands
    vec2 q = p / 7.0;
    float spark = texture2D(uNoise, q + vec2(0.013, 0.006) * uTime).a * texture2D(uNoise, q.yx * 1.27 - vec2(0.009, 0.014) * uTime).a;
    float side = smoothstep(0.66, 0.90, dot(up, SUN));
    c += wet * (1.0 - near) * side * vec3(1.9, 1.55, 1.05) * smoothstep(0.52, 0.70, spark);
    c += wet * (1.0 - near) * side * side * vec3(0.05, 0.045, 0.03);
    if (uClose > 0.0) {
      vec4 bird = texture2D(uMirror, seen + stir * vec2(0.050, 0.11));
      c = mix(c, bird.rgb / max(bird.a, 0.01) * 0.60 + c * 0.12, wet * uClose * bird.a * 0.62);
    }

    // The squares: a fine white frame with more light inside
    float l = litAt(p);
    vec2 g = abs(fract(p / 10.0 + vec2(0.0, 0.5)) - 0.5);
    vec2 px = fwidth(p) / 10.0;
    vec2 away = (0.5 - g) / px;
    float line = 1.0 - smoothstep(0.7, 1.7, min(away.x, away.y));
    vec2 inside = step(abs(p), LAKE * 0.5);
    c = mix(c, vec3(1.7, 1.85, 1.75), line * inside.x * inside.y * max(uGrid * 0.07, smoothstep(0.05, 0.6, l) * uFrame));
    c += l * uFrame * vec3(0.05, 0.065, 0.06);

    gl_FragColor = vec4(lens(haze(c, distance(cameraPosition, vAt))), 1.0);
  }
`;

/** Colours of a flamingo's plumage, for the standing birds and the flying ones */
const PLUMAGE = /* glsl */ `
  uniform float uNear;
  vec3 plumage(vec3 kind, float tint) {
    vec3 pale = mix(vec3(1.0, 0.56, 0.50), vec3(1.0, 0.34, 0.31), tint);
    vec3 coral = mix(vec3(0.96, 0.23, 0.19), vec3(0.88, 0.12, 0.13), tint);
    if (kind.x < 0.5) {
      // Crimson along the folded wing, and dark feathers showing behind it
      float wing = smoothstep(0.55, 0.15, abs(kind.z - 0.25)) * smoothstep(0.30, 0.52, kind.y);
      vec3 c = mix(pale, coral, 0.35 + 0.5 * wing);
      // Long soft feathers that lie along the body
      float barbs = texture2D(uNoise, vec2(kind.y * 0.42 + tint, kind.z * 0.95 + kind.y * 0.3)).a;
      c *= 1.0 - 0.42 * uNear * smoothstep(0.40, 0.72, barbs) * (0.45 + 0.55 * wing);
      return mix(c, vec3(0.20, 0.012, 0.025), smoothstep(0.70, 0.86, kind.y) * smoothstep(0.55, 0.1, abs(kind.z)) * 0.85 * uNear);
    }
    if (kind.x < 1.5) return mix(pale, coral, 0.30);
    if (kind.x < 2.5) return mix(mix(pale, coral, 0.4), vec3(0.055, 0.008, 0.014), smoothstep(0.80, 0.86, kind.y));
    if (kind.x < 3.5) return vec3(0.80, 0.090, 0.115);
    // A wing: rose in front, crimson coverts, black flight feathers with a paler edge to each
    float s = kind.y, a = kind.z;
    vec3 c = mix(pale * 1.05, coral, smoothstep(0.02, 0.20, a));
    c = mix(c, vec3(0.90, 0.016, 0.045), smoothstep(0.14, 0.26, a) * (0.75 + 0.25 * sin(s * 95.0)));
    float black = smoothstep(0.43, 0.48, a + 0.42 * smoothstep(0.58, 0.92, s));
    float vanes = 0.5 + 0.5 * sin(s * 94.0);
    return mix(c, vec3(0.0015, 0.0012, 0.0024) + 0.0035 * vanes, black);
  }
`;

/** Standing birds. SHADOW lays them flat along the sun's rays, and MIRROR turns them upside down. */
export const WADER_VERTEX = /* glsl */ `
  ${COMMON}
  attribute vec3 aKind;
  attribute vec4 iBird;     // x, z, which way it looks, and its own number from 0 to 1, with 2 added if it is also drawn in detail
  uniform float uGrow;
  uniform float uSwap;      // what share of the detailed birds have given way to plain ones
  varying vec3 vKind;
  varying vec3 vNormal;
  varying vec3 vAt;
  varying float vTint;
  varying float vLight;
  varying float vRose;
  void main() {
    vec2 home = iBird.xy;
    float own = fract(iBird.w);
    bool plain = iBird.w < 2.0 || fract(own * 311.7) < uSwap;
    #ifdef DETAIL
      plain = !plain;
    #endif
    // The flock stirs in slow streams, and every bird shifts a little by itself
    vec2 q = home / 34.0;
    vec2 stream = vec2(sin(q.y * 2.1 + uTime * 0.21 + sin(q.x)), cos(q.x * 1.7 - uTime * 0.17 + sin(q.y * 1.3))) * 0.34;
    stream += 0.12 * vec2(sin(uTime * 0.31 + own * 91.0), cos(uTime * 0.27 + own * 57.0));
    vec3 at = position * (plain ? 1.0 : 0.0) * uGrow * (0.92 + 0.16 * fract(own * 17.0));
    // Heads sway as they feed
    float head = smoothstep(0.1, 0.36, position.x);
    at.z += head * 0.05 * sin(uTime * (0.7 + own) + own * 40.0);
    at.x += head * 0.025 * sin(uTime * 1.3 + own * 70.0) * smoothstep(0.3, 0.0, position.y);
    float turn = iBird.z + 0.12 * sin(uTime * 0.19 + own * 33.0);
    float c = cos(turn), s = sin(turn);
    mat2 spin = mat2(c, s, -s, c);
    at.xz = spin * at.xz + home + stream;
    vec3 n = normal;
    n.xz = spin * n.xz;
    vNormal = n;
    vKind = aKind;
    vTint = own;
    // Some parts of the flock are deeper in colour than others
    vRose = clamp(0.45 * fract(own * 997.0) + 1.5 * (texture2D(uNoise, home / 330.0 + 0.37).g - 0.32), 0.0, 1.0);
    #ifdef SHADOW
      at.xz -= SUN.xz / SUN.y * max(at.y, 0.0);
      at.y = 0.0;
    #endif
    #ifdef MIRROR
      if (at.y < 0.0) at.y = 0.0;
      at.y = -at.y;
      vNormal.y = -vNormal.y;
    #endif
    vAt = at;
    vLight = share(home);
    gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.0);
  }
`;

export const WADER_FRAGMENT = /* glsl */ `
  ${COMMON}
  ${HAZE}
  ${PLUMAGE}
  varying vec3 vKind;
  varying vec3 vNormal;
  varying vec3 vAt;
  varying float vTint;
  varying float vLight;
  varying float vRose;
  void main() {
    #ifdef SHADOW
      gl_FragColor = vec4(mix(0.55, 1.0, uNear));
    #else
      vec3 n = normalize(vNormal);
      vec3 eye = normalize(cameraPosition - vAt);
      #ifdef MIRROR
        n.y = -n.y;
      #else
        if (dot(n, eye) < 0.0) n = -n;
      #endif
      vec3 c = plumage(vKind, vRose);
      float sun = max(0.0, dot(n, SUN) * 0.80 + 0.20);
      vec3 light = SUNLIGHT * sun * 1.75 + SKYLIGHT * (0.62 + 0.40 * n.y);
      // Light thrown up by the pale water, and through the feathers
      light += vec3(0.16, 0.20, 0.17) * max(0.0, -n.y) + vec3(0.30, 0.10, 0.08) * pow(max(0.0, 1.0 - dot(n, eye)), 2.0);
      gl_FragColor = vec4(lens(haze(c * light * vLight, distance(cameraPosition, vAt))), 1.0);
    #endif
  }
`;

/** Rings that spread from the legs of the nearer birds */
export const RING_VERTEX = /* glsl */ `
  ${COMMON}
  attribute vec4 iBird;
  varying vec2 vPlace;
  varying float vOwn;
  void main() {
    vec2 q = iBird.xy / 34.0;
    vec2 stream = vec2(sin(q.y * 2.1 + uTime * 0.21 + sin(q.x)), cos(q.x * 1.7 - uTime * 0.17 + sin(q.y * 1.3))) * 0.34;
    stream += 0.12 * vec2(sin(uTime * 0.31 + iBird.w * 91.0), cos(uTime * 0.27 + iBird.w * 57.0));
    vPlace = position.xy;
    vOwn = iBird.w;
    vec2 p = iBird.xy + stream + position.xy * 1.15;
    gl_Position = projectionMatrix * viewMatrix * vec4(p.x, 0.004, p.y, 1.0);
  }
`;
export const RING_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform float uClose;
  varying vec2 vPlace;
  varying float vOwn;
  void main() {
    float r = length(vPlace);
    if (r > 1.0) discard;
    float wave = sin(r * 34.0 - uTime * (2.6 + vOwn) - vOwn * 40.0);
    float fade = (1.0 - r) * (1.0 - r) * smoothstep(0.02, 0.10, r) * (0.55 + 0.45 * sin(uTime * 0.6 + vOwn * 70.0)) * uClose;
    // Bright on the side that faces the sun
    float side = dot(normalize(vPlace + 1e-4), normalize(vec2(0.64, -0.54)));
    float h = wave * mix(0.55, 1.0, abs(side)) * sign(side + 0.001);
    float bright = smoothstep(0.35, 1.0, h) * fade, dark = smoothstep(0.35, 1.0, -h) * fade;
    gl_FragColor = vec4(vec3(1.5, 1.45, 1.3) * bright * 0.42, bright * 0.42 + dark * 0.30);
  }
`;

/** Flying birds */
export const FLIER_VERTEX = /* glsl */ `
  attribute vec3 aKind;
  attribute vec4 iPlace;    // where it is, and how large
  attribute vec4 iTurn;     // heading, climb, bank, and where its wings are in the beat
  attribute vec3 iMark;     // its own number, whether it is picked out, and how hard it beats its wings (0 when it glides)
  varying vec3 vKind;
  varying vec3 vNormal;
  varying vec3 vAt;
  varying vec2 vMark;
  const vec3 SUN = vec3(0.685, 0.550, -0.478);
  void main() {
    vec3 at = position;
    vec3 n = normal;
    if (aKind.x > 3.5) {
      // The arm swings, and the hand follows a little later
      float s = abs(position.z) - 0.05, side = sign(position.z);
      float held = (1.0 - iMark.z) * (0.75 * iMark.x - 0.30);
      float arm = 0.26 + held + 0.92 * iMark.z * sin(iTurn.w), hand = 0.24 + 0.6 * held + 1.20 * iMark.z * sin(iTurn.w - 0.95);
      float a = min(s, 0.27), b = max(0.0, s - 0.27);
      at.z = side * (0.05 + a * cos(arm) + b * cos(hand));
      at.y += a * sin(arm) + b * sin(hand);
      float bend = mix(arm, hand, smoothstep(0.20, 0.34, s));
      n = normalize(vec3(0.12, cos(bend), -side * sin(bend)));
    } else {
      at.y -= 0.03 * iMark.z * sin(iTurn.w);
      if (n.y < -0.2) n.y *= 0.9;
    }
    float ch = cos(iTurn.x), sh = sin(iTurn.x), cp = cos(iTurn.y), sp = sin(iTurn.y), cr = cos(iTurn.z), sr = sin(iTurn.z);
    vec3 ahead = vec3(ch * cp, sp, sh * cp);
    vec3 side = vec3(-sh, 0.0, ch);
    vec3 up = cross(side, ahead);
    vec3 side2 = side * cr + up * sr, up2 = up * cr - side * sr;
    mat3 turn = mat3(ahead, up2, side2);
    at = turn * at * iPlace.w + iPlace.xyz;
    vNormal = turn * n;
    vKind = aKind;
    vMark = iMark.xy;
    #ifdef SHADOW
      at.xz -= SUN.xz / SUN.y * max(at.y, 0.0);
      at.y = 0.0;
    #endif
    vAt = at;
    gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.0);
  }
`;
export const FLIER_FRAGMENT = /* glsl */ `
  ${COMMON}
  ${PLUMAGE}
  varying vec3 vKind;
  varying vec3 vNormal;
  varying vec3 vAt;
  varying vec2 vMark;
  void main() {
    #ifdef SHADOW
      gl_FragColor = vec4(0.95);
    #else
      vec3 n = normalize(vNormal), eye = normalize(cameraPosition - vAt);
      if (dot(n, eye) < 0.0) n = -n;
      vec3 c = plumage(vKind, 0.40 * vMark.x - 0.65);
      // The sun falls full on some wings and past others
      float sun = max(0.0, dot(n, SUN) * 1.12 - 0.06);
      vec3 light = SUNLIGHT * sun * 1.80 + SKYLIGHT * (0.72 + 0.35 * n.y);
      light += vec3(0.10, 0.12, 0.13) * pow(max(0.0, 1.0 - dot(n, eye)), 2.0);
      c *= light;
      gl_FragColor = vec4(mix(c, c * 1.25 + vec3(0.16, 0.11, 0.04), vMark.y), 1.0);
    #endif
  }
`;

/** Lines in the air, a set number of pixels wide */
export const LINE_VERTEX = /* glsl */ `
  attribute vec3 iFrom;
  attribute vec3 iTo;
  attribute vec4 iInk;
  attribute float iWide;
  uniform vec2 uSize;       // in CSS pixels
  varying vec4 vInk;
  varying vec2 vRun;
  void main() {
    vec4 a = projectionMatrix * viewMatrix * vec4(iFrom, 1.0), b = projectionMatrix * viewMatrix * vec4(iTo, 1.0);
    vec2 pa = a.xy / a.w * uSize * 0.5, pb = b.xy / b.w * uSize * 0.5;
    vec2 along = pb - pa;
    float run = max(length(along), 1e-3);
    along /= run;
    float end = position.x * 0.5 + 0.5, reach = iWide * 0.5 + 4.0;
    vec2 p = mix(pa, pb, end) + vec2(-along.y, along.x) * position.y * reach + along * position.x * 0.5;
    vec4 at = mix(a, b, end);
    vInk = iInk;
    vRun = vec2(position.y * reach, iWide * 0.5);
    gl_Position = vec4(p / (uSize * 0.5) * at.w, at.z, at.w);
  }
`;
export const LINE_FRAGMENT = /* glsl */ `
  varying vec4 vInk;
  varying vec2 vRun;
  void main() {
    float a = vInk.a * (1.0 - smoothstep(vRun.y - 0.35, vRun.y + 0.65, abs(vRun.x)));
    // A soft dark edge keeps a pale line clear of pale ground
    float edge = vInk.a * 0.34 * pow(1.0 - smoothstep(0.0, 4.0, abs(vRun.x) - vRun.y), 1.6);
    gl_FragColor = vec4(vInk.rgb * a, max(a, edge));
  }
`;
