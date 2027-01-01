const NOISE = /* glsl */ `
  float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float noise(vec2 p) {
    vec2 i = floor(p), g = fract(p); g = g * g * (3.0 - 2.0 * g);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), g.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), g.x), g.y);
  }
  float cloud(vec2 p) { return 0.5 * noise(p) + 0.3 * noise(p * 2.1 + 7.3) + 0.2 * noise(p * 4.3 + 1.7); }
`;

/**
 * Low sun through two windows in the left wall, and the blue sky they let in. The sun is stopped by the bars of
 * the windows, which are worked out, and by everything in the room, which is looked up in two pictures taken from the sun:
 * one of distance, for crisp shadows nearby, and one of colour, for the soft shadow that dyed cord throws on the wall.
 */
const LIGHT = /* glsl */ `
  uniform vec3 uSun;       // towards the sun
  uniform mat4 uSunView;
  uniform highp sampler2DShadow uDepth;
  uniform sampler2D uTint;
  uniform float uTime;
  const vec3 SUN = vec3(1.0, 0.845, 0.62) * 1.95;
  float pane(vec2 q, vec2 lo, vec2 hi, float b) {
    vec2 a = smoothstep(lo - b, lo + b, q) * smoothstep(hi + b, hi - b, q);
    vec2 cell = abs(fract((q - lo) / (hi - lo) * vec2(3.0, 4.0) + 0.5) - 0.5) * (hi - lo) / vec2(3.0, 4.0);
    // The first and last bar are the edge of the window itself
    vec2 bar = smoothstep(vec2(0.0), vec2(0.085), cell);
    return a.x * a.y * mix(0.46, 1.0, bar.x * bar.y);
  }
  float windows(vec3 p) {
    float t = (-5.5 - p.x) / uSun.x;
    vec2 q = p.zy + uSun.zy * t;
    float b = 0.016 * t;
    float sun = pane(q, vec2(2.18, 1.35), vec2(5.95, 5.60), b) + pane(q, vec2(-0.75, 1.35), vec2(1.95, 5.60), b);
    // A tree outside moves a little
    vec2 w = q * 1.25 + vec2(0.18 * sin(uTime * 0.21), 0.12 * sin(uTime * 0.16 + 1.0));
    return sun * mix(0.80, 1.05, smoothstep(0.26, 0.50, cloud(w)));
  }
  vec3 fromSun(vec3 p) { return (uSunView * vec4(p, 1.0)).xyz * 0.5 + 0.5; }
  float lit(vec3 p, vec3 n) {
    vec3 s = fromSun(p + n * 0.006 + uSun * 0.006);
    vec2 e = 0.85 / vec2(textureSize(uDepth, 0));
    return 0.25 * (texture(uDepth, s + vec3(e.x, e.y * 0.4, 0.0)) + texture(uDepth, s + vec3(-e.x, -e.y * 0.4, 0.0))
      + texture(uDepth, s + vec3(-e.x * 0.4, e.y, 0.0)) + texture(uDepth, s + vec3(e.x * 0.4, -e.y, 0.0)));
  }
  vec3 coloured(vec3 p) { vec2 s = fromSun(p).xy; return any(greaterThan(abs(s - 0.5), vec2(0.5))) ? vec3(1.0) : texture2D(uTint, s).rgb; }
  // Sky from the windows on the left, and what the sunny floor and walls send back
  vec3 sky(vec3 p, vec3 n) {
    float side = 0.5 + 0.5 * dot(n, normalize(vec3(-0.80, 0.30, 0.52)));
    vec3 a = vec3(0.325, 0.355, 0.415) * (0.22 + 0.78 * side * side);
    a += vec3(0.190, 0.135, 0.085) * (0.5 - 0.5 * n.y);
    return a * mix(1.14, 0.74, smoothstep(-3.0, 3.2, p.x)) * mix(0.28, 1.0, smoothstep(1.75, 0.35, p.y));
  }
  // What polished brass sees in this room
  vec3 around(vec3 d) {
    vec3 c = mix(vec3(0.13, 0.080, 0.045), vec3(0.50, 0.46, 0.41), smoothstep(-0.35, 0.25, d.y));
    c = mix(c, vec3(0.045, 0.030, 0.020), smoothstep(0.55, 0.85, d.y));
    vec2 w = vec2(d.z / max(0.05, -d.x), d.y / max(0.05, -d.x));
    float open = step(d.x, -0.05) * smoothstep(-0.1, 0.0, w.x) * smoothstep(1.1, 0.95, w.x) * smoothstep(-0.05, 0.05, w.y) * smoothstep(1.0, 0.9, w.y);
    return c + vec3(2.3, 2.2, 2.1) * open * (abs(fract(w.x * 2.0) - 0.5) > 0.44 ? 0.3 : 1.0);
  }
`;

const SOLID_VERTEX = /* glsl */ `
  varying vec3 vP; varying vec3 vN; varying vec3 vL; varying vec2 vUv;
  void main() {
    #ifdef USE_INSTANCING
      mat4 m = modelMatrix * instanceMatrix;
    #else
      mat4 m = modelMatrix;
    #endif
    vec4 p = m * vec4(position, 1.0);
    vP = p.xyz; vL = position; vUv = uv;
    vN = normalize(transpose(inverse(mat3(m))) * normal);
    gl_Position = projectionMatrix * viewMatrix * p;
  }
`;

/** Anything solid. `surface` is given the place, and sets colour, n, rough, metal, sheen and soft as it likes. */
const solid = (surface: string, far = false) => ({
  vertexShader: SOLID_VERTEX,
  fragmentShader: /* glsl */ `
    varying vec3 vP; varying vec3 vN; varying vec3 vL; varying vec2 vUv;
    ${NOISE}
    ${LIGHT}
    uniform vec3 uColour;
    void main() {
      vec3 colour = uColour, n = normalize(vN), eye = normalize(cameraPosition - vP);
      float rough = 0.5, metal = 0.0, gloss = 0.25, shade = 1.0;
      ${surface}
      vec3 open = windows(vP) * ${far ? 'coloured(vP)' : 'vec3(lit(vP, normalize(vN)))'};
      float face = max(0.0, dot(n, uSun)) * smoothstep(-0.05, 0.1, dot(normalize(vN), uSun));
      vec3 c = colour * (1.0 - metal) * (SUN * open * face + sky(vP, n) * shade);
      vec3 h = normalize(uSun + eye);
      float tight = mix(260.0, 9.0, rough);
      float fresnel = 0.04 + 0.96 * pow(1.0 - max(0.0, dot(n, eye)), 5.0);
      vec3 tone = mix(vec3(1.0), colour, metal);
      c += SUN * open * tone * pow(max(0.0, dot(n, h)), tight) * mix(gloss * 0.5, 2.6, metal) * step(0.0, dot(vN, uSun));
      c += around(reflect(-eye, n)) * tone * mix(fresnel * gloss * (1.0 - rough), 1.0, metal) * shade;
      gl_FragColor = vec4(c, 1.0);
    }
  `,
});

// A line of half width w at each whole number, paler when it is thinner than a pixel
const LINES = /* glsl */ `
  float near(float x) { return abs(fract(x + 0.5) - 0.5); }
  float seam(float x, float w) { float a = fwidth(x) + 1e-5; return clamp((w - near(x)) / a + 0.5, 0.0, 1.0) * min(1.0, 2.0 * w / a); }
`;
const withLines = (s: { vertexShader: string; fragmentShader: string }) => ({ ...s, fragmentShader: LINES + s.fragmentShader });

/** Lime wash over rough plaster */
export const WALL = withLines(solid(/* glsl */ `
  vec2 q = vP.xy;
  float e = 0.006;
  #define PLASTER(z) (0.020 * cloud((z) * vec2(1.6, 2.3)) + 0.0065 * cloud((z) * vec2(7.0, 11.0) + 3.0) + 0.0012 * noise((z) * 46.0))
  float a = PLASTER(q);
  n = normalize(n - vec3((PLASTER(q + vec2(e, 0.0)) - a) / e, (PLASTER(q + vec2(0.0, e)) - a) / e, 0.0) * 1.5);
  colour *= 0.93 + 0.10 * cloud(q * 1.3 + 4.0);
  // Brush strokes, and the wash worn thin low down
  colour *= 0.975 + 0.05 * noise(vec2(q.x * 3.0 + q.y * 1.3, q.y * 38.0 - q.x * 20.0));
  colour = mix(colour, vec3(0.50, 0.40, 0.29), 0.35 * smoothstep(-0.5, -1.45, q.y) * cloud(q * 3.0));
  gloss = 0.0;
`, true));

/** Old boards */
export const FLOOR = withLines(solid(/* glsl */ `
  float board = vP.x / 0.34 + 0.3, id = floor(board);
  float grain = noise(vec2(vP.x * 70.0 + 3.0 * noise(vec2(vP.x * 9.0, vP.z * 1.2)), vP.z * 1.8 + id * 7.0));
  colour *= 0.55 + 0.55 * grain + 0.25 * hash(vec2(id, 3.0));
  colour *= 1.0 - 0.8 * seam(board, 0.012);
  n = normalize(n + vec3((grain - 0.5) * 0.10, 0.0, 0.0));
  rough = 0.55; gloss = 0.5;
  // The foot of the loom takes the sky away
  shade = smoothstep(0.30, 0.95, length(vP.xz * vec2(1.0, 1.2)));
`, true));

/** Pale wood bent into the ring: the grain runs round */
const ASH = /* glsl */ `
  float veins(vec2 g) { return noise(vec2(g.x * 2.2, g.y * 62.0 + 5.0 * noise(vec2(g.x * 1.3, g.y * 7.0)))); }
  vec3 ash(vec2 g, vec3 colour) {
    float v = veins(g), pores = noise(vec2(g.x * 9.0, g.y * 420.0 + 6.0 * v)), rays = smoothstep(0.62, 0.9, noise(vec2(g.x * 26.0, g.y * 330.0 + 40.0)));
    return (1.0 - 0.22 * rays) * mix(colour, colour * vec3(0.66, 0.50, 0.34), 0.75 * smoothstep(0.35, 0.95, v)) * (0.86 + 0.20 * pores);
  }
`;
export const RING = withLines(solid(/* glsl */ `
  float r = length(vL.xy), turn = atan(vL.y, vL.x);
  // Two layers of ash, glued, with a long slanting joint in each
  float outer = step(1.075, r);
  colour = ash(vec2(turn * 1.1 + outer * 9.0, r + vL.z * 0.8 + outer * 3.0), colour);
  float glue = smoothstep(0.0028, 0.0012, abs(r - 1.075));
  float joint = fract(turn / 6.28318 * 3.0 + outer * 0.5 + 0.13 + (r - 1.0) * 0.55) - 0.5;
  glue = max(glue, 0.8 * smoothstep(0.0012, 0.0004, abs(joint)));
  // The brass channel in which the pegs slide
  float track = abs(r - 1.0);
  float front = step(0.9, abs(normal_z)), soft = max(0.0012, fwidth(r));
  float slot = front * clamp((0.0075 - track) / soft + 0.5, 0.0, 1.0);
  float brass = front * clamp((0.0140 - track) / soft + 0.5, 0.0, 1.0) * (1.0 - slot);
  colour = mix(colour, vec3(0.20, 0.10, 0.04), 0.7 * glue);
  colour = mix(colour, vec3(0.02, 0.012, 0.008), slot);
  colour = mix(colour, vec3(0.74, 0.50, 0.20), brass); metal = brass;
  rough = mix(0.45, 0.25, brass); gloss = 0.55;
`, false));
RING.vertexShader = RING.vertexShader.replace('varying vec2 vUv;', 'varying vec2 vUv; varying float normal_z;').replace('vUv = uv;', 'vUv = uv; normal_z = normal.z;');
RING.fragmentShader = RING.fragmentShader.replace('varying vec2 vUv;', 'varying vec2 vUv; varying float normal_z;').replace('uniform vec3 uColour;', `uniform vec3 uColour;${ASH}`);

/** Plain boards and turned wood: the grain runs along x */
export const WOOD = solid(/* glsl */ `
  vec2 g = abs(vN.y) > 0.7 ? vP.xz * vec2(1.0, 1.0) : vec2(vP.x, vP.y + vP.z);
  float v = noise(vec2(g.x * 2.4, g.y * 46.0 + 4.0 * noise(vec2(g.x * 1.4, g.y * 6.0))));
  colour *= (0.62 + 0.55 * v) * (0.86 + 0.22 * noise(vec2(g.x * 12.0, g.y * 190.0)));
  rough = 0.6; gloss = 0.35;
`);

export const BRASS = solid(/* glsl */ `
  metal = 1.0; rough = 0.16;
  colour *= 0.92 + 0.12 * noise(vL.zz * 90.0);
`);
export const IRON = solid(/* glsl */ ` metal = 0.75; rough = 0.35; colour *= 0.8 + 0.4 * cloud(vP.xy * 30.0); `);
export const GLAZE = solid(/* glsl */ `
  // White glaze, and dye standing inside
  colour = mix(vec3(0.70, 0.66, 0.58), uColour, step(length(vL.xz), 0.163) * step(0.1, vL.y));
  rough = 0.06; gloss = 1.0;
`);

/** Yarn in a hank: many strands side by side along the tube */
export const HANK = solid(/* glsl */ `
  float w = vUv.y * 34.0 + vUv.x * 46.0 + 0.9 * noise(vec2(vUv.x * 40.0, vUv.y * 8.0)), id = floor(w), u = fract(w) * 2.0 - 1.0;
  float soft = 1.0 - smoothstep(0.25, 0.8, fwidth(w));
  float ply = sin((vUv.x * 620.0 + u * 2.2 + hash(vec2(id, 1.0)) * 6.0));
  colour *= (0.70 + 0.50 * hash(vec2(mod(id, 34.0), 7.0))) * (0.86 + 0.28 * noise(vec2(vUv.x * 30.0, vUv.y * 5.0)));
  colour *= mix(0.72, (0.42 + 0.58 * sqrt(max(0.0, 1.0 - u * u))) * (0.9 + 0.14 * ply), soft);
  n = normalize(n + soft * 0.55 * u * normalize(cross(n, vec3(0.0, 1.0, 0.05))));
  rough = 0.8; gloss = 0.12;
`);

/** A ball of yarn: bands wound in several directions, the latest on top */
export const BALL = solid(/* glsl */ `
  vec3 q = normalize(vL);
  vec3 axis = vec3(0.0, 1.0, 0.0);
  float across = q.y, id = 9.0;
  for (int i = 0; i < 7; i++) {
    float k = float(i);
    vec3 a = normalize(vec3(sin(k * 2.4 + 0.3), cos(k * 1.7), sin(k * 3.9 + 1.0)));
    float d = dot(q, a);
    if (abs(d) < 0.30) { across = d; axis = a; id = k; }
  }
  float w = across * 15.0, u = fract(w) * 2.0 - 1.0, soft = 1.0 - smoothstep(0.25, 0.8, fwidth(across) * 15.0);
  colour *= 0.85 + 0.22 * hash(vec2(id, floor(w)));
  colour *= mix(0.72, 0.40 + 0.60 * sqrt(max(0.0, 1.0 - u * u)), soft);
  n = normalize(n + 0.5 * soft * u * axis);
  rough = 0.8; gloss = 0.1;
`);

/** Thread wound on a spool: lines round it */
export const REEL = solid(/* glsl */ `
  float w = vL.y * 90.0, u = fract(w) * 2.0 - 1.0, soft = 1.0 - smoothstep(0.25, 0.8, fwidth(w));
  colour *= mix(0.72, 0.42 + 0.58 * sqrt(max(0.0, 1.0 - u * u)), soft);
  n = normalize(n + vec3(0.0, 0.5 * u * soft, 0.0));
  rough = 0.6; gloss = 0.3;
`);

/** Willow, over and under */
export const WILLOW = solid(/* glsl */ `
  vec2 g = vec2(vUv.x * 30.0, vL.y * 34.0);
  float row = floor(g.y), flip = mod(row, 2.0) * 0.5;
  float u = fract(g.y) * 2.0 - 1.0, over = sin((g.x + flip * 2.0) * 3.14159);
  colour *= (0.34 + 0.66 * sqrt(max(0.0, 1.0 - u * u))) * (0.66 + 0.34 * over) * (0.8 + 0.3 * hash(vec2(row, 2.0)));
  n = normalize(n + vec3(0.0, 0.6 * u, 0.0));
  rough = 0.6; gloss = 0.3;
`);

// ---- the cords

const PLACE = /* glsl */ `
  attribute vec4 aEnds;  // the two pegs, in the plane of the loom
  attribute vec4 aState; // how much is strung, colour (0 red, 1 blue), glow, lift
  attribute vec4 aMore;  // row in the picture of heights, 1 if strung from the far end, pluck, shade
  uniform sampler2D uRise;
  uniform float uThick;
  uniform float uTwist;
  float rise(float t) {
    float x = clamp(t, 0.0, 1.0) * float(textureSize(uRise, 0).x - 1), i = min(floor(x), float(textureSize(uRise, 0).x - 2));
    return mix(texelFetch(uRise, ivec2(int(i), int(aMore.x)), 0).r, texelFetch(uRise, ivec2(int(i) + 1, int(aMore.x)), 0).r, x - i);
  }
  const float PI = 3.14159265;
  // A point on the skin of the cord, t along it and turned by w, and the frame there
  vec3 cord(float t, float w, out vec3 along, out vec3 side, out vec3 up, out float run) {
    vec2 a = aEnds.xy, b = aEnds.zw;
    float far = length(b - a);
    t = aMore.y > 0.5 ? 1.0 - (1.0 - t) * aState.x : t * aState.x;
    float arch = pow(max(0.0, sin(PI * t)), 0.55);
    vec3 c = vec3(mix(a, b, t), rise(t) + aState.w * arch);
    vec2 d = (b - a) / max(far, 1e-4);
    c.xy += vec2(-d.y, d.x) * aMore.z * sin(PI * t);
    along = normalize(vec3(d * far * 0.04, rise(t + 0.02) - rise(t - 0.02)));
    side = vec3(-d.y, d.x, 0.0);
    up = cross(along, side);
    float thick = uThick * (1.0 + 0.16 * min(1.0, aState.z));
    run = t * far / uThick;
    float lobe = abs(cos(1.5 * (w + run * uTwist)));
    return c + (side * cos(w) + up * sin(w)) * thick * (0.84 + 0.16 * lobe) * smoothstep(0.0, 0.004, aState.x);
  }
`;
export const CORD = {
  vertexShader: /* glsl */ `
    ${PLACE}
    varying vec3 vP; varying vec3 vAlong; varying vec3 vSide; varying vec3 vUp; varying vec4 vState; varying vec3 vAt; varying float vShade;
    void main() {
      float run;
      vec3 p = cord(position.x, position.y, vAlong, vSide, vUp, run);
      mat3 m = mat3(modelMatrix);
      vAlong = m * vAlong; vSide = m * vSide; vUp = m * vUp;
      vAt = vec3(run, position.y, p.z); vState = vec4(aState.xyz, position.x); vShade = aMore.w;
      vec4 w = modelMatrix * vec4(p, 1.0);
      vP = w.xyz;
      gl_Position = projectionMatrix * viewMatrix * w;
    }
  `,
  fragmentShader: /* glsl */ `
    varying vec3 vP; varying vec3 vAlong; varying vec3 vSide; varying vec3 vUp; varying vec4 vState; varying vec3 vAt; varying float vShade;
    uniform float uTwist;
    uniform vec2 uDeep; // the heights of the lowest and the topmost cords
    uniform float uWound; // 1 for the turns round the pegs
    ${NOISE}
    ${LIGHT}
    const vec3 MADDER = vec3(0.60, 0.048, 0.028), INDIGO = vec3(0.014, 0.040, 0.150);
    void main() {
      float w = vAt.y, lay = (w + vAt.x * uTwist) * 3.0 / 6.2831853, px = fwidth(w * 0.4775 + vAt.x * uTwist * 0.4775) * 2.0;
      float crisp = 1.0 - smoothstep(0.55, 1.5, px);
      float u = fract(lay) * 2.0 - 1.0;
      vec3 out3 = vSide * cos(w) + vUp * sin(w), round3 = -vSide * sin(w) + vUp * cos(w);
      vec3 along = normalize(vAlong);
      vec3 n = normalize(out3 + crisp * 0.72 * u * (round3 + uTwist * along));
      vec3 strand = normalize(along - uTwist * round3);
      // Dye creeps in from the ends
      float dye = smoothstep(0.0, 0.3, vState.y * 1.3 - min(vState.w, 1.0 - vState.w) * 2.0 * 0.999);
      dye = vState.y <= 0.0 ? 0.0 : vState.y >= 1.0 ? 1.0 : dye;
      vec3 dyed = mix(MADDER, INDIGO, dye);
      float hair = u * 7.0 + floor(lay) * 11.0, thin = 1.0 - smoothstep(0.35, 1.0, px * 7.0);
      float fibre = mix(0.5, noise(vec2(u * 3.0 + floor(lay) * 5.0, vAt.x * 0.45)), crisp);
      fibre = mix(fibre, 0.45 * fibre + 0.55 * noise(vec2(hair, vAt.x * 0.8)), thin);
      // Close to, single filaments and a few that have come loose
      float finest = 1.0 - smoothstep(0.35, 1.0, px * 24.0);
      fibre = mix(fibre, 0.35 * fibre + 0.65 * noise(vec2(hair * 3.4 + 1.5 * noise(vec2(vAt.x * 0.9, lay)), vAt.x * 1.3)), finest);
      n = normalize(n + thin * 0.55 * (noise(vec2(hair + 0.35, vAt.x * 0.8)) - noise(vec2(hair - 0.35, vAt.x * 0.8))) * (round3 + uTwist * along));
      float lot = noise(vec2(vAt.x * 0.05, vShade * 90.0));
      vec3 colour = dyed * (0.42 + 0.84 * fibre + 0.26 * lot);
      float groove = mix(0.80, 0.16 + 0.84 * sqrt(max(0.0, 1.0 - u * u * 0.97)), crisp);
      vec3 eye = normalize(cameraPosition - vP);
      float open = windows(vP) * lit(vP, normalize(out3));
      float deep = mix(0.42, 1.0, smoothstep(uDeep.x, uDeep.y, vAt.z));
      float face = dot(n, uSun);
      float sunny = mix(max(0.0, face), max(0.0, (face + 0.35) / 1.35), 0.35) * open;
      vec3 c = colour * (SUN * sunny * 1.18 + sky(vP, n) * deep * 1.25) * groove;
      // Silk shines across its strands
      vec3 h = normalize(uSun + eye);
      float cross1 = dot(strand, h), cross2 = dot(strand, normalize(vec3(-0.80, 0.30, 0.52) + eye));
      vec3 silk = mix(vec3(1.0, 0.44, 0.30), vec3(0.34, 0.52, 1.0), dye);
      c += silk * groove * (SUN * open * (0.05 + 0.22 * fibre) * pow(max(0.0, 1.0 - cross1 * cross1), 26.0) * smoothstep(-0.1, 0.5, face)
        + 0.030 * deep * pow(max(0.0, 1.0 - cross2 * cross2), 20.0));
      float rim = pow(1.0 - max(0.0, dot(normalize(out3), eye)), 3.0);
      c += dyed * rim * 0.5 * (0.35 + open) * deep;
      // A cord of a group that was found: as if the sun were behind it
      float glow = vState.z;
      vec3 through = mix(vec3(1.0, 0.16, 0.045), vec3(0.055, 0.20, 0.74), dye);
      c = mix(c, through * (0.16 + 1.25 * groove * (0.35 + 0.8 * fibre)) * 1.1, clamp(glow, 0.0, 1.0) * 0.82);
      c *= 1.0 - 0.2 * uWound;
      gl_FragColor = vec4(c, 1.0);
    }
  `,
};
/** Turns of cord round the pegs: the same dye, bent into rings */
export const TURNS = {
  vertexShader: /* glsl */ `
    attribute vec3 aAt;   // the peg, and the height
    attribute vec3 aLook; // colour, size, glow
    uniform float uThick;
    uniform float uCore;
    varying vec3 vP; varying vec3 vAlong; varying vec3 vSide; varying vec3 vUp; varying vec4 vState; varying vec3 vAt; varying float vShade;
    void main() {
      float a = position.x, w = position.y;
      vec3 out3 = vec3(cos(a), sin(a), 0.0);
      float big = uCore + uThick * 0.8;
      vec3 n = out3 * cos(w) + vec3(0.0, 0.0, 1.0) * sin(w);
      vec3 p = vec3(aAt.xy, aAt.z) + (out3 * big + n * uThick * 0.92) * aLook.y;
      mat3 m = mat3(modelMatrix);
      vAlong = m * vec3(-sin(a), cos(a), 0.0); vSide = m * out3; vUp = m * vec3(0.0, 0.0, 1.0);
      vAt = vec3(a * big / uThick, w, aAt.z); vState = vec4(1.0, aLook.x, aLook.z, 0.5); vShade = 0.4;
      vec4 q = modelMatrix * vec4(p, 1.0);
      vP = q.xyz;
      gl_Position = projectionMatrix * viewMatrix * q;
    }
  `,
  fragmentShader: CORD.fragmentShader,
};

// ---- pictures taken from the sun

/** What light is left after passing each thing, multiplied together. A cord lets some of its dye through. */
export const TINT_CORD = {
  vertexShader: /* glsl */ `
    ${PLACE}
    varying float vDye;
    void main() { vec3 a, b, c; float r; vDye = aState.y; gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(cord(position.x, position.y, a, b, c, r), 1.0); }
  `,
  fragmentShader: /* glsl */ `
    varying float vDye;
    void main() { gl_FragColor = vec4(mix(vec3(0.80, 0.34, 0.26), vec3(0.20, 0.29, 0.56), vDye), 1.0); }
  `,
};
export const TINT_SOLID = {
  vertexShader: /* glsl */ `
    void main() {
      #ifdef USE_INSTANCING
        gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.0);
      #else
        gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0);
      #endif
    }
  `,
  fragmentShader: 'uniform vec3 uLeft; void main() { gl_FragColor = vec4(uLeft, 1.0); }',
};
export const BLUR_FRAGMENT = /* glsl */ `
  varying vec2 vScreen;
  uniform sampler2D uFrom;
  uniform vec2 uStep;
  void main() {
    vec2 p = vScreen * 0.5 + 0.5;
    vec3 c = vec3(0.0);
    float all = 0.0;
    for (int i = -6; i <= 6; i++) { float x = float(i) / 2.6, w = exp(-0.5 * x * x); c += w * texture2D(uFrom, p + uStep * float(i)).rgb; all += w; }
    gl_FragColor = vec4(c / all, 1.0);
  }
`;

// ---- fine cloth between the pegs of a group

export const CLOTH = {
  vertexShader: /* glsl */ `
    varying vec3 vP; varying vec2 vUv; varying vec3 vN;
    void main() { vec4 p = modelMatrix * vec4(position, 1.0); vP = p.xyz; vUv = position.xy; vN = normalize(mat3(modelMatrix) * vec3(0.0, 0.0, 1.0)); gl_Position = projectionMatrix * viewMatrix * p; }
  `,
  fragmentShader: /* glsl */ `
    varying vec3 vP; varying vec2 vUv; varying vec3 vN;
    uniform vec4 uDye; // colour, and how much of it there is
    ${NOISE}
    ${LIGHT}
    ${LINES}
    void main() {
      vec2 q = vUv * 62.0;
      float fine = 1.0 - smoothstep(0.3, 0.9, max(fwidth(q.x), fwidth(q.y)));
      float mesh = mix(0.55, max(smoothstep(0.34, 0.16, near(q.x)), smoothstep(0.34, 0.16, near(q.y))), fine);
      float slub = noise(vec2(q.x * 0.09, q.y)) * 0.5 + noise(vec2(q.x, q.y * 0.09)) * 0.5;
      float sun = windows(vP);
      float fold = 0.75 + 0.5 * cloud(vUv * 2.6 + 3.0);
      float body = (0.14 + 0.44 * mesh * (0.40 + 1.1 * slub)) * uDye.a;
      gl_FragColor = vec4(uDye.rgb * fold * (0.55 + 0.75 * sun), body);
    }
  `,
};

// ---- dust in the sunlight

export const MOTES = {
  vertexShader: /* glsl */ `
    attribute float aSeed;
    uniform float uDots;
    ${NOISE}
    ${LIGHT}
    varying float vLight;
    void main() {
      vec3 p = position;
      p += 0.16 * vec3(sin(uTime * 0.11 + aSeed * 40.0), sin(uTime * 0.083 + aSeed * 71.0), cos(uTime * 0.097 + aSeed * 23.0));
      vLight = windows(p) * (0.45 + 0.55 * sin(uTime * 0.7 * (0.5 + aSeed) + aSeed * 50.0));
      vec4 v = viewMatrix * vec4(p, 1.0);
      gl_Position = projectionMatrix * v;
      gl_PointSize = uDots * (0.6 + 0.9 * aSeed) / -v.z;
    }
  `,
  fragmentShader: /* glsl */ `
    varying float vLight;
    void main() { float d = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vec3(1.0, 0.90, 0.72) * max(0.0, vLight) * smoothstep(1.0, 0.0, d) * 0.55, 1.0); }
  `,
};
