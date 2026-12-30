import { LAYERS, SHEET } from '@/lib/machine-learning/silk';

const num = (v: number) => (Number.isInteger(v) ? `${v}.0` : String(v));

/** The network itself, on the graphics card: foldPoint of lib/machine-learning/silk.ts, and how it stretches the sheet */
const CARRY = /* glsl */ `
  uniform mat3 uStretch[${LAYERS}], uTurn[${LAYERS}];
  uniform vec3 uShift[${LAYERS}];
  uniform float uDepth; // how many layers the sheet has been through
  uniform mat3 uWorld;
  uniform vec3 uCentre;
  uniform float uBillow, uBreath; // the flat sheet hangs in moving air: how high the waves are, and the time
  vec3 billow(vec2 p) { // its height, and its slope along u and v
    vec3 a = vec3(1.5 * p.x + 0.7 * p.y + 0.55 * uBreath, 2.1 * p.y - 1.0 * p.x + 0.8 * uBreath + 1.3, 3.2 * p.x + 1.4 * p.y - 0.9 * uBreath);
    vec3 h = vec3(0.5, 0.32, 0.18), c = h * cos(a);
    return uBillow * vec3(dot(h, sin(a)), dot(c, vec3(1.5, -1.0, 3.2)), dot(c, vec3(0.7, 2.1, 1.4)));
  }
  float ease(float x) { x = clamp(x, 0.0, 1.0); return x * x * (3.0 - 2.0 * x); }
  void carry(vec2 uv, out vec3 p, out vec3 du, out vec3 dv) {
    vec3 air = uBillow > 0.0 ? billow(uv) : vec3(0.0);
    p = vec3(uv, air.x);
    du = vec3(1.0, 0.0, air.y);
    dv = vec3(0.0, 1.0, air.z);
    for (int l = 0; l < ${LAYERS}; l++) {
      float a = ease((uDepth - float(l)) / 0.55), q = ease((uDepth - float(l) - 0.45) / 0.55);
      if (a <= 0.0) break;
      mat3 T = uTurn[l], S = uStretch[l];
      p = mix(p, S * p + uShift[l], a);
      du = mix(du, S * du, a);
      dv = mix(dv, S * dv, a);
      vec3 h = tanh(p * T), d = 1.0 - h * h; // p * T is the transpose of T times p
      p = mix(p, T * h, q);
      du = mix(du, T * (d * (du * T)), q);
      dv = mix(dv, T * (d * (dv * T)), q);
    }
    p = uWorld * p - uCentre;
    du = uWorld * du;
    dv = uWorld * dv;
  }
`;

/**
 * Light through cloth: how much of it is stopped on the way to each depth, kept as a short Fourier
 * series per ray, so that any number of see-through layers can be added up without sorting. Once from the sun,
 * for soft shadows, and once from the eye, for how much of the farther layers is seen through the nearer ones
 */
const SHADOW = /* glsl */ `
  uniform mat4 uSun; // from the room to the light's view, all from 0 to 1
  uniform sampler2D uShadeA, uShadeB, uVeilA, uVeilB;
  uniform vec2 uScreen, uSpan; // pixels, and the distances from the eye between which the silk lies
  float stopped(vec4 a, vec4 b, float z) {
    vec3 k = 6.2831853 * vec3(1.0, 2.0, 3.0), w = k * z;
    return max(a.x * z + dot(2.0 * vec3(a.y, a.w, b.y) / k, sin(w)) + dot(2.0 * vec3(a.z, b.x, b.z) / k, 1.0 - cos(w)), 0.0);
  }
  // The shadow is softer the more the light only grazes the cloth
  float sunlight(vec3 p, float slant) {
    vec3 q = (uSun * vec4(p, 1.0)).xyz;
    float soft = 2.0 + 2.6 * slant * slant;
    return exp(-stopped(texture2D(uShadeA, q.xy, soft), texture2D(uShadeB, q.xy, soft), q.z));
  }
  // How much is seen from here through all the silk but the nearest layer, which is drawn over the rest afterwards
  float seenThrough(float far) {
    vec2 at = gl_FragCoord.xy / uScreen;
    return exp(-max(stopped(texture2D(uVeilA, at), texture2D(uVeilB, at), clamp((far - uSpan.x) / (uSpan.y - uSpan.x), 0.0, 1.0)) - 1.1, 0.0));
  }
`;
const COVER = /* glsl */ `
  // How much one layer hides: less where it is stretched thin, more where it is seen at a slant
  float thick(float area, float facing) { return 0.62 * clamp(pow(area, -0.25), 0.6, 1.8) / max(facing, 0.12); }
`;

const COLOURS = /* glsl */ `
  const vec3 IVORY = vec3(1.02, 0.86, 0.66), GOLD = vec3(0.47, 0.27, 0.075), INK = vec3(0.010, 0.026, 0.105);
  const vec3 KEY = vec3(1.0, 0.90, 0.76);
  // A dark studio with a few soft lights, as seen in something polished
  vec3 studio(vec3 d) {
    float box = smoothstep(0.80, 0.90, dot(d, vec3(-0.58, 0.72, 0.38))), strip = smoothstep(0.90, 0.95, dot(d, vec3(0.80, 0.10, 0.59)));
    return vec3(1.0, 0.94, 0.85) * box * 1.5 + vec3(0.62, 0.74, 1.0) * strip * 0.8 + vec3(0.09, 0.09, 0.11) * (0.5 + 0.5 * d.y);
  }
`;

const PATCH = /* glsl */ `
  attribute vec2 aPatch;
  uniform float uPatches;
  vec2 place() { return ((position.xy + aPatch) / uPatches * 2.0 - 1.0) * ${num(SHEET)}; }
`;

export const SILK_VERTEX = /* glsl */ `
  ${CARRY}
  ${PATCH}
  varying vec2 vUv;
  varying vec3 vAt;
  invariant gl_Position; // the same surface is drawn more than once, and has to be in the same place
  void main() {
    vUv = place();
    vec3 du, dv;
    carry(vUv, vAt, du, dv);
    gl_Position = projectionMatrix * viewMatrix * vec4(vAt, 1.0);
  }
`;

/** The silk as the sun sees it, or with EYE as the visitor does */
export const SHADE_VERTEX = /* glsl */ `
  ${CARRY}
  ${PATCH}
  uniform mat4 uSun;
  uniform vec3 uEye;
  uniform vec2 uSpan;
  varying vec3 vN, vAt;
  varying float vZ;
  void main() {
    vec3 du, dv;
    carry(place(), vAt, du, dv);
    vN = cross(du, dv);
    #ifdef EYE
      vZ = 0.0;
      gl_Position = projectionMatrix * viewMatrix * vec4(vAt, 1.0);
    #else
      vec3 q = (uSun * vec4(vAt, 1.0)).xyz;
      vZ = q.z;
      gl_Position = vec4(q.xy * 2.0 - 1.0, 0.0, 1.0);
    #endif
  }
`;
export const SHADE_FRAGMENT = /* glsl */ `
  precision highp float;
  layout(location = 0) out vec4 outA;
  layout(location = 1) out vec4 outB;
  uniform vec3 uToSun, uEye;
  uniform vec2 uSpan;
  in vec3 vN, vAt;
  in float vZ;
  ${COVER}
  void main() {
    float area = max(length(vN), 1e-4);
    #ifdef EYE
      vec3 v = uEye - vAt;
      float far = length(v), z = clamp((far - uSpan.x) / (uSpan.y - uSpan.x), 0.0, 1.0);
      float a = thick(area, abs(dot(vN, v)) / area / far);
    #else
      float z = vZ, a = min(0.75 / max(abs(dot(vN, uToSun)) / area, 0.15), 3.0);
    #endif
    vec3 w = 6.2831853 * vec3(1.0, 2.0, 3.0) * z;
    vec3 c = a * cos(w), s = a * sin(w);
    outA = vec4(a, c.x, s.x, c.y);
    outB = vec4(s.y, c.z, s.z, 1.0);
  }
`;

export const SILK_FRAGMENT = /* glsl */ `
  precision highp float;
  ${COLOURS}
  ${SHADOW}
  ${COVER}
  uniform vec3 uEye, uToSun;
  uniform vec4 uPane;     // the pane of light: normal and offset, in the room
  uniform float uFront;   // 1 for the nearest layer alone, 0 for all of them
  uniform float uDye, uBorder, uShow, uFlash;
  uniform sampler2D uSewn; // round each bead: its contact shadow, the light it throws, its colour, and the stitches
  uniform float uSweep;
  varying vec2 vUv;
  varying vec3 vAt;
  ${CARRY}
  uniform vec3 uNormal;
  uniform float uOffset;
  // What the whole network says about this place on the sheet, however far it is folded now
  float answer(vec2 uv) {
    vec3 p = vec3(uv, 0.0);
    for (int l = 0; l < ${LAYERS}; l++) p = uTurn[l] * tanh((uStretch[l] * p + uShift[l]) * uTurn[l]);
    return dot(uNormal, p) + uOffset;
  }

  float hash(vec2 p) { p = fract(p * vec2(0.1031, 0.1137)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  // Uneven threads: many sizes at once, each left out where it would be finer than a pixel
  float slub(float across, float along, float fine) {
    float sum = 0.0, k = 40.0;
    for (int i = 0; i < 4; i++) {
      sum += 0.25 * (noise(vec2(across * k + 9.0 * float(i), along * (1.0 + 0.5 * float(i)))) - 0.5) * smoothstep(0.55, 0.2, fine * k);
      k *= 2.4;
    }
    return sum;
  }
  // The fall of the cloth: folds too small to belong to the network. They only turn the light, and move nothing.
  float fall(vec2 p) {
    p = mat2(0.88, -0.47, 0.47, 0.88) * p;
    float a = 3.6 * p.x + 1.1 * sin(0.9 * p.y + 0.6) + 0.8 * sin(1.7 * p.x - 0.8 * p.y + 2.0);
    float b = 9.4 * p.x + 1.7 * sin(1.3 * p.y + 1.0) + 1.2 * sin(2.3 * p.x + 0.7 * p.y);
    float ridge = 0.5 + 0.5 * sin(a), fine = 0.5 + 0.5 * sin(b);
    return 0.15 * ridge * ridge * (0.62 + 0.38 * sin(1.1 * p.y + 0.9 * p.x)) + 0.024 * fine * fine * (0.5 + 0.5 * sin(1.6 * p.y - 1.3 * p.x));
  }
  // Folded, it also ripples where it is drawn tight, in the room's own directions, so that the light runs over it as it bends
  float ripple(vec3 p) {
    float a = dot(p, vec3(3.3, 2.1, -2.6)) + 0.5 * sin(dot(p, vec3(-0.9, 1.4, 0.7))), b = dot(p, vec3(-6.8, 5.1, 5.6)) + 1.3 * sin(dot(p, vec3(1.9, 1.2, -1.5)) + 1.0);
    float ridge = 0.5 + 0.5 * sin(a), fine = 0.5 + 0.5 * sin(b);
    return 0.165 * ridge * ridge + 0.016 * fine * fine * ridge;
  }
  // How one crossing of the threads leans each way, and how deep the gap beside it is
  vec3 weave(vec2 uv) {
    vec2 w = uv * vec2(150.0, 110.0), cell = floor(w), in_ = fract(w) - 0.5;
    bool tie = mod(cell.x * 2.0 + cell.y, 5.0) < 0.5;
    return vec3(tie ? vec2(0.0, in_.y) : vec2(in_.x, 0.0), smoothstep(0.28, 0.5, abs(tie ? in_.y : in_.x)));
  }
  // Satin: smooth along its threads (t) and rough across them (b), so light is drawn out into bands across the threads
  float satin(vec3 n, vec3 t, vec3 b, vec3 v, vec3 l, float along, float over) {
    float nl = dot(n, l);
    if (nl <= 0.0) return 0.0;
    vec3 h = normalize(v + l);
    vec3 q = vec3(dot(h, t) / along, dot(h, b) / over, dot(h, n));
    float d = dot(q, q);
    return nl / (12.566 * along * over * d * d * (max(nl, abs(dot(n, v))) + 0.12));
  }

  void main() {
    // Once the sheet is through every layer, its place in the room says it too, and more smoothly where it is stretched
    float saw = uDepth >= ${num(LAYERS)} ? (dot(uPane.xyz, vAt) + uPane.w) * length(uNormal) : answer(vUv);
    float width = fwidth(saw);
    // Which way the cloth lies is worked out at every pixel, since creases can be finer than the drawn pieces
    vec3 exact, vU, vV;
    carry(vUv, exact, vU, vV);
    vec3 V = uEye - vAt;
    float far = length(V);
    V /= far;
    vec3 across = cross(vU, vV);
    float area = max(length(across), 1e-4);
    vec3 up = across / area, N = dot(up, V) < 0.0 ? -up : up;
    float facing = abs(dot(N, V));
    vec3 flatN = N;

    // Small folds lie flat where the cloth is stretched, and crowd where it is gathered
    const float E = 0.006;
    float h = fall(vUv);
    vec2 slope = vec2(fall(vUv + vec2(E, 0.0)) - h, fall(vUv + vec2(0.0, E)) - h) / E;
    vec3 lean = (slope.x * cross(vV, up) + slope.y * cross(up, vU)) / area;
    float drawn = smoothstep(0.8, 3.0, area) * smoothstep(0.5, 2.0, uDepth);
    if (drawn > 0.0) {
      float at = ripple(vAt);
      vec3 rise = (vec3(ripple(vAt + vec3(0.01, 0.0, 0.0)), ripple(vAt + vec3(0.0, 0.01, 0.0)), ripple(vAt + vec3(0.0, 0.0, 0.01))) - at) / 0.01;
      lean += drawn * (dot(up, V) < 0.0 ? -1.0 : 1.0) * (rise - up * dot(rise, up));
      h = mix(h, dot(up, V) < 0.0 ? 0.13 - 0.7 * at : 0.7 * at, drawn);
    }
    lean *= min(1.0, 0.95 / max(length(lean), 1e-4)) * smoothstep(0.05, 0.4, facing);
    N = normalize(N - (dot(up, N) < 0.0 ? -1.0 : 1.0) * lean);
    float hollow = smoothstep(-0.005, 0.07, dot(up, V) < 0.0 ? 0.10 - h : h);

    float su = slub(vUv.x, vUv.y, fwidth(vUv.x)), sv = slub(vUv.y + 7.3, vUv.x, fwidth(vUv.y));
    vec3 T = normalize(vV - N * dot(vV, N)), B = cross(N, T);
    N = normalize(N + 0.16 * su * B + 0.05 * sv * T);

    // The weave, from close by: long floating threads one way, each tied down by every fifth thread of the other.
    // Stretched cloth shows finer threads, so that they are never wider than a few pixels
    vec2 fw = fwidth(vUv) * vec2(150.0, 110.0);
    float size = max(fw.x, fw.y), level = max(0.0, log2(0.17 / max(size, 1e-6))), whole = floor(level), next = smoothstep(0.3, 1.0, level - whole);
    float near = smoothstep(0.42, 0.17, size) * smoothstep(2.4, 1.1, far);
    vec3 woven = mix(weave(vUv * exp2(whole)), weave(vUv * exp2(whole + 1.0)), next) * near;
    N = normalize(N + 0.30 * (woven.x * B + woven.y * T));

    // Tinted by the network's answer, more deeply where it is surer
    float sure = tanh(saw * 0.55) * uDye, tint = 0.90 * smoothstep(0.0, 0.9, abs(sure));
    vec3 cloth = mix(IVORY, sure > 0.0 ? INK : GOLD, tint);
    vec3 gloss = mix(vec3(1.0, 0.94, 0.85), sure > 0.0 ? vec3(0.17, 0.31, 0.74) : vec3(1.0, 0.76, 0.40), tint);
    vec3 through = mix(vec3(0.78, 0.66, 0.54), sure > 0.0 ? vec3(0.014, 0.050, 0.26) : vec3(0.56, 0.27, 0.05), tint);

    vec4 sewn = texture2D(uSewn, vUv / ${num(2 * SHEET)} + 0.5);
    sewn *= smoothstep(0.0, 0.12, uSweep - length(vUv));
    sewn.rg /= max(area, 1.0); // stretched cloth is far from its beads

    float sun = sunlight(vAt + flatN * 0.02, 1.0 - abs(dot(flatN, uToSun)));
    float toSun = dot(N, uToSun), open = mix(0.30, 1.0, sqrt(sun)) * mix(0.35, 1.0, hollow);
    float threads = 1.0 + 0.5 * su + 0.2 * sv;
    vec3 c = cloth * (KEY * 0.62 * max(toSun, 0.0) * sun + vec3(0.050, 0.050, 0.056) * open * (1.0 + N.y)) * threads;
    // The light behind comes through one layer, less through two, and hardly through three
    c += through * KEY * 1.0 * max(-toSun, 0.0) * sun * mix(0.6, 1.0, hollow) * threads;
    vec3 L1 = normalize(vec3(-0.62, 0.62, 0.48)), L2 = normalize(vec3(0.85, 0.05, 0.40));
    float key = satin(N, T, B, V, uToSun, 0.13, 0.42) * sun;
    float soft = satin(N, T, B, V, L1, 0.18, 0.46) * open, low = satin(N, T, B, V, L2, 0.16, 0.42) * open;
    c += gloss * (1.5 * key * KEY + 0.95 * soft * vec3(1.0, 0.95, 0.88) + 0.34 * low * vec3(0.72, 0.82, 1.0)) * mix(0.45, 1.0, hollow) * (1.0 + 0.9 * su);
    c *= 1.0 - 0.22 * woven.z;

    // Beads: the shade where they touch, a little of their colour, and the thread that holds them
    c = c * (1.0 - 0.88 * sewn.r) + (sewn.b > 0.5 ? vec3(0.01, 0.05, 0.40) : vec3(0.55, 0.25, 0.03)) * sewn.g * 0.16 * sun;
    c = mix(c, vec3(0.50, 0.42, 0.30) * (0.05 + 0.6 * abs(toSun) * sun), 0.6 * sewn.a * smoothstep(0.8, 0.2, uDepth));
    // Light never burns the colour out of cloth
    c /= 1.0 + 0.7 * max(c.r, max(c.g, c.b));

    // A narrow rolled hem
    float edge = ${num(SHEET)} - max(abs(vUv.x), abs(vUv.y)), fe = max(fwidth(edge), 1e-6);
    float hem = smoothstep(0.016 + fe, 0.016, edge), roll = clamp(edge / 0.016, 0.0, 1.0);
    c = mix(c, vec3(0.80, 0.62, 0.38) * (0.05 + 0.55 * sin(3.1416 * roll) * (0.25 + sun)), hem * 0.85);
    c *= 1.0 - 0.55 * smoothstep(0.012, 0.0, abs(edge - 0.021)) * smoothstep(0.02, 0.006, fe);

    // Where the network changes its mind
    float line = smoothstep(1.5, 0.35, abs(saw) / max(width, 1e-5)) * uBorder;
    c = mix(c, vec3(1.25, 1.10, 0.88) * (1.0 + 1.2 * uFlash), line * 0.92);
    c += vec3(1.0, 0.84, 0.62) * exp(-abs(saw) * 3.6) * uBorder * (0.045 + 0.35 * uFlash);

    float cover = 1.0 - exp(-thick(area, facing));
    if (uFront > 0.5) cover = max(cover, 0.60);
    cover = max(cover, max(hem * 0.9, line));
    // Outlines fade over the last pixel, where cloth turns away and at its edge
    cover *= smoothstep(0.0, 1.0, edge / fe) * smoothstep(0.1, 1.3, facing / max(fwidth(facing), 1e-5));
    float fog = exp(-max(far - 5.5, 0.0) * 0.05) * uShow;
    // The nearest layer is laid over the others, which have been added up in whatever order
    gl_FragColor = vec4(c * cover * fog * (uFront > 0.5 ? 1.0 : seenThrough(far)), uFront * cover * uShow);
  }
`;
/** Only how near the cloth is, so that its nearest layer can be drawn once more, whole */
export const DEPTH_FRAGMENT = 'void main() { gl_FragColor = vec4(0.0); }';

export const BEAD_VERTEX = /* glsl */ `
  ${CARRY}
  attribute vec3 aFacet; // which way the cut face looks, for the stones
  attribute vec3 aBead; // where on the sheet, and its colour
  attribute vec2 aState; // how large it has grown, and a flash when it comes to the right side
  uniform float uBead;
  varying vec3 vN, vAt;
  varying float vBlue, vFlash;
  void main() {
    vec3 p, du, dv;
    carry(aBead.xy, p, du, dv);
    // Crowded beads would hide each other, so they are drawn smaller where the sheet has shrunk
    vec3 up = cross(du, dv);
    float room = clamp(sqrt(length(up)) * 1.15, 0.5, 1.0);
    // They lie on the cloth, whichever way it faces, and sink into it by half
    vec3 z = normalize(up), x = normalize(du), y = cross(z, x);
    mat3 lie = mat3(x, y, z);
    vN = lie * mix(position, aFacet, aBead.z);
    vAt = p + lie * (position * vec3(1.0, 1.0, 0.82)) * uBead * room * aState.x;
    vBlue = aBead.z;
    vFlash = aState.y;
    gl_Position = projectionMatrix * viewMatrix * vec4(vAt, 1.0);
  }
`;
export const BEAD_FRAGMENT = /* glsl */ `
  precision highp float;
  ${COLOURS}
  ${SHADOW}
  uniform vec3 uEye, uToSun;
  uniform float uShow;
  varying vec3 vN, vAt;
  varying float vBlue, vFlash;
  void main() {
    vec3 N = normalize(vN), V = normalize(uEye - vAt), H = normalize(uToSun + V);
    float sun = sunlight(vAt + uToSun * 0.02, 0.0), f = clamp(dot(N, V), 0.0, 1.0), rim = pow(1.0 - f, 4.0);
    float nl = max(dot(N, uToSun), 0.0), shine = pow(max(dot(N, H), 0.0), 240.0);
    vec3 R = reflect(-V, N);
    vec3 c;
    if (vBlue > 0.5) {
      // A cut stone: light goes in, turns at the far faces and comes out blue
      vec3 inside = refract(-V, N, 0.565);
      float lamp = pow(clamp(dot(reflect(inside, normalize(N * vec3(1.0, -1.0, 1.0) + 0.3)), uToSun) * 0.5 + 0.5, 0.0, 1.0), 4.0);
      c = vec3(0.004, 0.022, 0.135) * (0.35 + 2.6 * lamp * (0.3 + 0.7 * sun) + 1.2 * nl * sun) + studio(R) * (0.16 + 0.9 * rim) * vec3(0.75, 0.88, 1.15) + vec3(0.7, 0.8, 1.0) * shine * 5.0 * (0.25 + 0.75 * sun);
    } else {
      // A gold pearl: soft metal under a clear skin
      vec3 soft = vec3(1.0, 0.62, 0.22) * (0.05 + 0.50 * nl * sun + 0.22 * pow(max(dot(N, H), 0.0), 9.0) * (0.4 + 0.6 * sun));
      c = soft * vec3(0.85, 0.62, 0.40) + studio(R) * (vec3(0.52, 0.32, 0.12) + 0.4 * rim) + KEY * shine * 3.0 * (0.25 + 0.75 * sun);
    }
    c += mix(vec3(0.9, 0.55, 0.2), vec3(0.15, 0.3, 1.0), vBlue) * vFlash * 0.5;
    gl_FragColor = vec4(c * uShow * seenThrough(length(uEye - vAt)), 1.0);
  }
`;

export const PANE_VERTEX = /* glsl */ `
  varying vec2 vPane;
  varying vec3 vAt;
  void main() {
    vPane = position.xy;
    vec4 at = modelMatrix * vec4(position, 1.0);
    vAt = at.xyz;
    gl_Position = projectionMatrix * viewMatrix * at;
  }
`;
export const PANE_FRAGMENT = /* glsl */ `
  precision highp float;
  uniform vec3 uEye;
  uniform vec4 uPane;
  uniform float uOpen, uClock, uPass, uFlash, uRows, uBehind;
  varying vec2 vPane;
  varying vec3 vAt;
  void main() {
    vec2 q = abs(vPane) - 0.95;
    float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.05;
    float w = max(fwidth(d), 1e-5);
    if (d > w) discard;
    vec3 V = normalize(uEye - vAt);
    float f = pow(1.0 - abs(dot(V, uPane.xyz)), 4.0);
    float s = vPane.x * 0.8 + vPane.y * 0.55 - uClock * 0.05;
    float bands = pow(0.5 + 0.5 * sin(s * 5.0), 14.0) * 0.6 + pow(0.5 + 0.5 * sin(s * 5.0 + 0.8), 60.0) * 0.5;
    // Until the colours are apart there is only a breath of it. Then the glass comes down between them.
    float front = mix(1.12, -1.12, uPass), down = smoothstep(front - 0.004, front + 0.004, vPane.y);
    float lead = exp(-abs(vPane.y - front) * 26.0) * step(0.001, uPass) * step(uPass, 0.999);
    float rim = smoothstep(1.9, 0.5, abs(d + 1.2 * w) / w);
    vec3 c = vec3(0.60, 0.76, 1.0) * (0.004 + 0.03 * f + 0.022 * bands) * mix(0.35, 1.0, down);
    c += vec3(1.0, 0.92, 0.80) * (rim * 0.30 * down + lead * 0.9 + 0.10 * uFlash * down);
    // The glass melts into the dark away from the silk, and well before the words
    float reach = smoothstep(1.25, 0.35, length(vPane * vec2(0.9, 1.0)));
    reach *= smoothstep(0.80, 0.52, gl_FragCoord.y / uRows) * smoothstep(0.08, 0.22, gl_FragCoord.y / uRows);
    gl_FragColor = vec4(c * smoothstep(w, 0.0, d) * uOpen * reach * uBehind, 0.0);
  }
`;
