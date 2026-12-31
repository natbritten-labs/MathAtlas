/**
 * Places on the loom are (a, b, c): a runs with time, b with the price, and c
 * towards us. On a tall screen the whole loom is turned so that time runs down.
 */

const NOISE = /* glsl */ `
  float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float noise(vec2 p) {
    vec2 i = floor(p), g = fract(p);
    g = g * g * (3.0 - 2.0 * g);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), g.x), mix(hash(i + vec2(0, 1)), hash(i + 1.0), g.x), g.y);
  }
  float many(vec2 p) { return 0.5 * noise(p) + 0.25 * noise(p * 2.03 + 7.1) + 0.15 * noise(p * 4.1 + 3.3) + 0.1 * noise(p * 8.3 + 1.7); }
`;

/** One low window, up to the left and on our side of the loom */
const WINDOW = /* glsl */ `
  const vec3 SUN = normalize(vec3(-0.42, 0.50, 0.76));
  const vec3 WARM = vec3(1.0, 0.70, 0.40);
  uniform float uDawn;
  /** What polished things mirror: the dark workshop, the window with its bars, and a little sky from the far side */
  vec3 workshop(vec3 d) {
    vec3 c = mix(vec3(0.010, 0.0065, 0.0045), vec3(0.004, 0.005, 0.008), smoothstep(-0.3, 0.8, d.y));
    vec3 u = normalize(cross(vec3(0, 1, 0), SUN)), v = cross(SUN, u);
    float f = dot(d, SUN);
    vec2 q = vec2(dot(d, u), dot(d, v)) / max(f, 0.05);
    float pane = step(0.0, f) * smoothstep(0.42, 0.38, abs(q.x)) * smoothstep(0.62, 0.58, abs(q.y));
    pane *= smoothstep(0.02, 0.05, abs(q.x)) * smoothstep(0.02, 0.05, abs(fract(q.y * 1.7) - 0.5));
    c += WARM * 2.6 * pane + WARM * 0.10 * exp(-dot(q, q) * 2.0) * step(0.0, f);
    c += vec3(0.05, 0.10, 0.15) * pow(max(dot(d, normalize(vec3(0.9, 0.1, 0.1))), 0.0), 6.0);
    return c * uDawn;
  }
`;

/** Silk of two colours: teal and indigo in the shade, then plum, copper and gold as it turns to the light */
const DYE = /* glsl */ `
  vec3 dye(float u) {
    vec3 c = mix(vec3(0.004, 0.018, 0.050), vec3(0.006, 0.090, 0.120), smoothstep(0.0, 0.22, u));
    c = mix(c, vec3(0.170, 0.030, 0.085), smoothstep(0.20, 0.38, u));
    c = mix(c, vec3(0.560, 0.120, 0.085), smoothstep(0.36, 0.55, u));
    c = mix(c, vec3(0.980, 0.430, 0.120), smoothstep(0.53, 0.75, u));
    return mix(c, vec3(1.350, 1.000, 0.600), smoothstep(0.74, 1.0, u));
  }
`;

/** Turn a ribbon to face the eye, at least a pixel or so wide. Thinner threads are drawn fainter instead. */
const FACE = /* glsl */ `
  uniform vec2 uScreen; // half the drawing buffer, in pixels
  varying float vAcross; // pixels from the middle of the thread
  varying float vHalf, vThin;
  vec4 face(vec3 p, vec3 along, float side, float half_) {
    vec4 a = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
    vec4 b = projectionMatrix * modelViewMatrix * vec4(p + along * 0.004, 1.0);
    vec2 d = (b.xy / b.w - a.xy / a.w) * uScreen;
    d /= max(length(d), 1e-5);
    float px = half_ * projectionMatrix[1][1] * uScreen.y / a.w;
    vHalf = max(px, 0.5);
    vThin = px / vHalf;
    vAcross = side * (vHalf + 1.0);
    a.xy += vec2(-d.y, d.x) * vAcross / uScreen * a.w;
    return a;
  }
`;

export const SILK_VERTEX = /* glsl */ `
  attribute float aSlot;
  attribute vec2 aKnot;
  uniform sampler2D uWalks, uState;
  uniform int uSteps;
  uniform float uVol, uRate, uLong, uFringe, uClock, uStrike, uPay, uCount, uChosen, uChose, uGleam, uFine, uSide;
  varying vec3 vColour;
  varying float vRun, vHead, vCover;
  ${FACE}
  ${WINDOW}
  ${DYE}
  float walk(int k, int row) { return texelFetch(uWalks, ivec2(clamp(k, 0, uSteps), row), 0).r; }
  float price(float w, float t) { return exp((uRate - 0.5 * uVol * uVol) * t + uVol * w); }
  void main() {
    int row = int(aSlot + 0.5);
    vec4 state = texelFetch(uState, ivec2(0, row), 0);
    float t = position.x;

    // The walk between two readings, bent smoothly through both
    float x = t * float(uSteps);
    int k = min(int(floor(x)), uSteps - 1);
    float f = x - float(k);
    float p0 = walk(k - 1, row), p1 = walk(k, row), p2 = walk(k + 1, row), p3 = walk(k + 2, row);
    vec3 m = vec3(2.0 * p1, p2 - p0, 2.0 * p0 - 5.0 * p1 + 4.0 * p2 - p3);
    float m3 = -p0 + 3.0 * p1 - 3.0 * p2 + p3;
    float w = 0.5 * (m.x + f * (m.y + f * (m.z + f * m3)));
    float dw = 0.5 * float(uSteps) * (m.y + f * (2.0 * m.z + 3.0 * f * m3));
    float s = price(w, t);
    float ds = s * (uRate - 0.5 * uVol * uVol + uVol * dw);

    // The sheet the threads lie on is pleated like a fan: each pleat keeps its place in the spread
    float root = sqrt(max(t, 1e-4));
    float q = w / root;
    float held = 1.0 - 0.80 * smoothstep(0.80, 1.0, t); // drawn flat towards the bar
    float air = 0.20 * sin(uClock * 0.37 + 3.0 * t + q) + 0.12 * sin(uClock * 0.61 - 5.0 * t);
    float phase = q * 3.1 + 0.4 + 1.5 * t + 0.9 * sin(q * 0.8 + 1.3) + air;
    float fine = q * 8.3 - 2.0 * t + 1.7 * sin(q * 1.7) + 2.0 * air; // smaller folds inside the broad ones
    float deep = 0.36 * uVol * held;
    float c = deep * root * (cos(phase) + 0.19 * cos(fine) - 0.20 * q * q) + (state.w - 0.5) * 0.10 * root * held;
    float lean = 0.36 * held * (-(3.1 + 0.72 * cos(q * 0.8 + 1.3)) * sin(phase) - 0.19 * (8.3 + 2.9 * cos(q * 1.7)) * sin(fine) - 0.40 * q) / s; // dc / db

    c += 0.035 * smoothstep(0.80, 0.98, t); // up and over the bar
    float ends = price(walk(uSteps, row), 1.0);
    float pays = max(ends - uStrike, 0.0);
    float past = smoothstep(uStrike - 0.004, uStrike + 0.004, ends);
    c += uPay * past * (0.02 + 0.10 * min(pays, 0.8)) * smoothstep(0.7, 0.98, t);

    // Over the bar, and out to its place in the heap
    float out_ = max(state.z * uFringe * position.z - aKnot.x, 0.0) * step(0.001, position.z);
    vec3 p = vec3(t * uLong + out_, s - 1.0, c - 0.05 * smoothstep(0.0, 0.12, out_));
    vec3 along = out_ > 0.0 || t > 0.9999 ? vec3(1.0, 0.0, 0.0) : normalize(vec3(uLong, ds, lean * ds));

    bool chosen = abs(aSlot - uChosen) < 0.5;
    float own = chosen ? uChose : 0.0;
    p.z += own * 0.05;
    gl_Position = face(p, along, position.y, uFine * aKnot.y * (1.0 + 3.2 * own) * mix(1.0, 0.55, smoothstep(1.4, 2.4, abs(q))));

    // Light: broad satin from the way the pleat faces, and a gleam where the thread lies across the light.
    // The fine shiver of a thread is left out here, so that neighbours shine together, as they do in cloth.
    mat3 turn = mat3(modelMatrix);
    vec3 lie = normalize(vec3(uLong, 0.30 * ds, 0.30 * lean * ds));
    vec3 n = normalize(turn * vec3(0.0, -lean, 1.0));
    vec3 e = normalize(cameraPosition - (modelMatrix * vec4(p, 1.0)).xyz);
    vec3 h = normalize(SUN + e);
    float across = dot(turn * lie, h);
    float gleam = pow(max(1.0 - across * across, 0.0), 16.0) * smoothstep(0.1, 1.0, dot(n, h));
    float broad = 0.5 + 0.5 * dot(normalize(vec3(0.0, -lean, 1.0)), normalize(vec3(-0.35, 0.86 * uSide, 0.38))); // across the pleats, whichever way the loom is turned
    // A slow band of light runs along the cloth as it moves in the air
    float run_ = fract(uClock * 0.075 + 0.35) * 1.9 - 0.4;
    float off_ = t + 0.07 * q - run_;
    float band = exp(-off_ * off_ * 26.0);
    float grain = hash1(aSlot);
    float u = 0.02 + 0.58 * pow(broad, 2.3) + uGleam * gleam + 0.20 * (state.w - 0.5) + 0.07 * (1.0 - t) + 0.15 * band * broad;
    // Each thread turns as it goes, and catches the light in places
    float place = t * 11.0 + grain * 57.0 + uClock * 0.05;
    float bit = mix(hash1(floor(place) + aSlot), hash1(floor(place) + 1.0 + aSlot), smoothstep(0.0, 1.0, fract(place)));
    float sheen = (0.34 + 1.25 * bit * bit) * (0.65 + 0.70 * grain);
    vec3 colour = dye(clamp(u, 0.0, 1.0)) * sheen * mix(0.40, 1.12, smoothstep(0.12, 0.62, broad)) * (0.86 + 1.0 * band * broad) * mix(0.60, 1.0, smoothstep(0.0, 0.40, t));
    // Far out, where threads are few, each is a filament that shows only where it glints
    float stray = smoothstep(1.7, 2.7, abs(q));
    colour *= mix(1.0, 0.45 + 2.6 * bit * bit * bit, stray);

    // With the rod in place the cloth keeps its colours. Threads that do not pay sink into shadow,
    // and those that do glow towards their ends, by as much as they pay.
    float counted = step(aSlot + 0.5, uCount);
    float near_ = smoothstep(0.76, 1.0, t);
    vec3 glow = mix(vec3(0.95, 0.30, 0.07), vec3(1.35, 0.70, 0.22), smoothstep(0.05, 0.9, pays)) * near_ * near_ * (0.10 + 1.25 * min(pays, 0.9)) * (0.5 + 0.8 * grain);
    vec3 shining = colour * 1.12 + glow * mix(0.25, 1.0, counted);
    vec3 dark = colour * 0.13 + dye(0.20 * broad) * 0.12;
    colour = mix(colour, mix(dark, shining, past), uPay);
    vColour = mix(colour * (1.0 - 0.45 * uChose), vec3(1.7, 1.35, 0.9), own);
    vRun = t + out_ / uLong;
    vHead = state.x;
    vCover = state.y * mix(0.62, 1.0, own);
  }
`.replace('void main() {', 'float hash1(float n) { return fract(sin(n * 12.9898) * 43758.5453); }\n  void main() {');

export const SILK_FRAGMENT = /* glsl */ `
  varying vec3 vColour;
  varying float vRun, vHead, vCover;
  varying float vAcross, vHalf, vThin;
  void main() {
    if (vRun > vHead) discard;
    float cover = clamp(vHalf + 0.5 - abs(vAcross), 0.0, 1.0) * vThin * vCover;
    // The end that is still being woven catches the light
    float tip = exp(-(vHead - vRun) * 110.0) * step(vHead, 1.9);
    gl_FragColor = vec4((vColour + vec3(0.60, 0.30, 0.10) * tip) * cover, cover);
  }
`;

export const YARN_VERTEX = /* glsl */ `
  attribute vec3 aAlong;
  attribute vec2 aMore; // which side, and how far along
  uniform float uHalf;
  varying float vRun, vGleam;
  ${FACE}
  ${WINDOW}
  void main() {
    gl_Position = face(position, aAlong, aMore.x, uHalf);
    vRun = aMore.y;
    vec3 e = normalize(cameraPosition - (modelMatrix * vec4(position, 1.0)).xyz);
    float x = dot(mat3(modelMatrix) * aAlong, normalize(SUN + e));
    vGleam = pow(max(1.0 - x * x, 0.0), 14.0);
  }
`;

/** Twisted silk, seen close enough to show its strands */
export const YARN_FRAGMENT = /* glsl */ `
  ${DYE}
  uniform float uWoven, uBright, uHalf;
  varying float vRun, vGleam;
  varying float vAcross, vHalf, vThin;
  void main() {
    if (vRun > uWoven) discard;
    float y = clamp(vAcross / vHalf, -1.0, 1.0);
    float ply = 0.5 + 0.5 * sin(vRun / uHalf * 1.1 + asin(y) * 1.6);
    float close = smoothstep(1.5, 4.0, vHalf);
    float round = sqrt(max(1.0 - y * y, 0.0));
    float u = 0.60 + 0.30 * vGleam + close * (0.22 * (ply - 0.5) + 0.25 * (round - 0.7) - 0.14 * y);
    float cover = clamp(vHalf + 0.5 - abs(vAcross), 0.0, 1.0) * vThin;
    float tip = exp(-(uWoven - vRun) * 40.0);
    vec3 c = dye(clamp(u, 0.0, 1.0)) * mix(1.0, 0.35 + 0.85 * ply * round, close) * uBright + vec3(1.0, 0.75, 0.42) * tip * 0.5;
    gl_FragColor = vec4(c * cover, cover);
  }
`;

export const SOLID_VERTEX = /* glsl */ `
  varying vec3 vPos, vNormal, vLocal;
  void main() {
    vLocal = (modelMatrix * vec4(position, 1.0)).xyz;
    vPos = vLocal;
    vLocal = position;
    vNormal = mat3(modelMatrix) * normal;
    gl_Position = projectionMatrix * viewMatrix * vec4(vPos, 1.0);
  }
`;

/** Worn walnut, brass and silver */
export const SOLID_FRAGMENT = /* glsl */ `
  ${NOISE}
  ${WINDOW}
  uniform float uKind; // 0 walnut, 1 brass, 2 silver
  uniform float uNear; // how much of the light reaches it
  uniform float uThin; // 1 for wires too thin to mirror anything without sparkling
  varying vec3 vPos, vNormal, vLocal;
  void main() {
    vec3 n = normalize(vNormal);
    vec3 view = normalize(cameraPosition - vPos);
    vec3 r = reflect(-view, n);
    float lit = max(dot(n, SUN), 0.0);
    float edge = 1.0 - clamp(dot(n, view), 0.0, 1.0);
    float fresnel = 0.04 + 0.96 * edge * edge * edge * edge * edge;
    vec3 c;
    if (uKind < 0.5) {
      // The grain runs along y in the piece's own frame
      float round = atan(vLocal.x, vLocal.z) * 0.12 + vLocal.x;
      vec2 q = vec2(vLocal.y, round);
      float wave = many(vec2(q.x * 1.6, q.y * 9.0));
      float rings = noise(vec2(q.x * 1.3 + 3.0 * wave, (q.y + 0.03 * wave) * 90.0));
      float pore = smoothstep(0.70, 0.9, noise(vec2(q.x * 24.0, q.y * 700.0)));
      vec3 wood = mix(vec3(0.014, 0.0050, 0.0024), vec3(0.092, 0.034, 0.0135), clamp(0.15 + 0.7 * rings * rings + 0.4 * (wave - 0.4), 0.0, 1.0)) * (1.0 - 0.45 * pore);
      c = wood * (WARM * lit * 1.7 + vec3(0.03, 0.045, 0.06));
      c += workshop(normalize(r + 0.05 * (vec3(wave, rings, pore) - 0.5))) * (0.6 * fresnel + 0.025);
    } else {
      vec3 metal = uKind < 1.5 ? vec3(1.0, 0.60, 0.23) : vec3(0.86, 0.90, 0.96);
      float worn = 0.8 + 0.4 * many(vLocal.xy * vec2(40.0, 9.0));
      c = metal * worn * (workshop(r) * (uKind < 1.5 ? 1.25 : 0.6) + WARM * (0.10 * lit + (uKind < 1.5 ? 0.9 : 0.35) * pow(max(dot(r, SUN), 0.0), 24.0)) + 0.018);
      c = mix(c, metal * (0.07 + WARM * (0.12 * lit + 0.45 * pow(max(dot(r, SUN), 0.0), 5.0))), uThin);
      if (uKind > 1.5) c += vec3(0.07, 0.10, 0.13) * (0.4 + 0.6 * max(n.y, 0.0) + edge);
    }
    gl_FragColor = vec4(c * uNear * uDawn, 1.0);
  }
`;

export const FLAT_VERTEX = /* glsl */ `
  varying vec2 vAt;
  void main() { vAt = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`;

/** The far wall, out of focus: boards, the window's light lying on them, and shelves of silk on bobbins */
export const WALL_FRAGMENT = /* glsl */ `
  ${NOISE}
  ${DYE}
  uniform float uDawn;
  varying vec2 vAt;
  float soft(float x, float from, float to, float blur) { return smoothstep(from - blur, from + blur, x) * smoothstep(to + blur, to - blur, x); }
  void main() {
    vec2 p = vAt;
    float board = p.x / 0.46;
    float seam = abs(fract(board) - 0.5);
    float tone = hash(vec2(floor(board), 3.0));
    float grain = many(vec2(p.x * 16.0 + tone * 30.0, p.y * 0.9));
    vec3 wood = mix(vec3(0.030, 0.014, 0.008), vec3(0.090, 0.043, 0.022), 0.25 + 0.4 * tone + 0.6 * (grain - 0.4));
    wood *= 1.0 - 0.75 * smoothstep(0.44, 0.50, seam);

    // Light through the window's bars, thrown aslant
    vec2 q = p - vec2(-1.75, -0.25);
    q.x += q.y * 0.42;
    float light = soft(q.x, -0.95, 0.95, 0.09) * soft(q.y, -1.25, 1.35, 0.14);
    light *= 1.0 - 0.75 * exp(-pow(q.x / 0.05, 2.0));
    light *= 1.0 - 0.75 * exp(-pow((abs(q.y - 0.05) - 0.45) / 0.05, 2.0));
    vec3 c = wood * (WARM_ * light * 0.62 + WARM_ * 0.22 * exp(-dot(q, q) * 0.28) + vec3(0.045, 0.06, 0.09));

    // Shelves to the right, each with a row of bobbins
    vec2 s = p - vec2(1.0, 0.0);
    float high = 0.78;
    float shelf = floor((s.y + 0.2) / high);
    float up = s.y + 0.2 - shelf * high;
    float there = smoothstep(0.0, 0.5, s.x) ;
    float k = floor(s.x / 0.30);
    float in_ = (fract(s.x / 0.30) - 0.5) * 0.30;
    float pick = hash(vec2(k, shelf + 7.0));
    float half_ = 0.105 - 0.05 * up;
    float cone = smoothstep(half_ + 0.045, half_ - 0.045, abs(in_)) * soft(up, 0.05, 0.40 + 0.08 * pick, 0.045) * step(0.12, pick);
    float round = clamp(in_ / half_, -1.0, 1.0);
    float facing = max(0.0, 0.75 - 0.65 * round - 0.6 * round * round);
    float wound = 0.85 + 0.15 * sin(up * 260.0);
    vec3 yarn = dye(0.12 + 0.75 * hash(vec2(k, shelf))) * facing * wound * 0.060;
    vec3 back = wood * vec3(0.05, 0.06, 0.08);
    vec3 rack = mix(back, yarn, cone);
    rack = mix(rack, wood * (WARM_ * 0.16 + 0.03), soft(up, -0.01, 0.035, 0.03));
    c = mix(c, rack * exp(-0.18 * max(s.x, 0.0)), there);
    gl_FragColor = vec4(c * uDawn, 1.0);
  }
`.replaceAll('WARM_', 'vec3(1.0, 0.64, 0.34)');

/** Heddles: fine wires that part the threads of a loom, each with an eye in its middle */
export const HEDDLE_FRAGMENT = /* glsl */ `
  ${NOISE}
  uniform float uDawn, uGap, uThere;
  varying vec2 vAt;
  void main() {
    float x = vAt.x / uGap;
    float id = floor(x);
    float d = abs(fract(x) - 0.5 + 0.10 * (hash(vec2(id, 1.0)) - 0.5)) * uGap;
    float e = max(fwidth(vAt.x), 1e-5);
    float eye = vAt.y - 0.05 * (hash(vec2(id, 5.0)) - 0.5);
    float open = 0.010 * sqrt(max(1.0 - eye * eye / 0.0016, 0.0));
    float wire = clamp((0.0024 + e * 0.5 - abs(d - open)) / e, 0.0, 1.0) * min(1.0, 0.0048 / e);
    float glint = 0.25 + 0.75 * noise(vec2(id * 3.7, vAt.y * 2.2)) + 0.6 * step(abs(eye), 0.04);
    float far = smoothstep(1.7, 0.2, abs(vAt.y));
    gl_FragColor = vec4(vec3(0.44, 0.23, 0.09) * glint * far * uDawn, wire * 0.30 * uThere);
  }
`;

export const DUST_VERTEX = /* glsl */ `
  attribute float aOwn;
  uniform float uClock, uSize;
  varying float vLight;
  void main() {
    vec3 p = position;
    p.x += 0.25 * sin(uClock * 0.05 + aOwn * 40.0) + 0.05 * sin(uClock * 0.21 + aOwn * 90.0);
    p.y += 0.22 * sin(uClock * 0.037 + aOwn * 70.0);
    p.z += 0.15 * sin(uClock * 0.06 + aOwn * 20.0);
    // Seen only where it crosses the light from the window
    float beam = smoothstep(0.75, 0.0, abs(p.y + 0.62 * p.x - 0.1));
    vLight = beam * (0.4 + 0.6 * sin(uClock * (0.3 + aOwn) + aOwn * 60.0) * 0.5 + 0.2);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
    gl_PointSize = uSize * (0.5 + aOwn) / gl_Position.w;
  }
`;

export const DUST_FRAGMENT = /* glsl */ `
  uniform float uDawn;
  varying float vLight;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    gl_FragColor = vec4(vec3(1.0, 0.72, 0.42) * vLight * exp(-d * d * 5.0) * 0.30 * uDawn, 1.0);
  }
`;
