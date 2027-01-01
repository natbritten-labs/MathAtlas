const NOISE = /* glsl */ `
  float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float noise(vec2 p) {
    vec2 i = floor(p), g = fract(p); g = g * g * (3.0 - 2.0 * g);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), g.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), g.x), g.y);
  }
  float cloud(vec2 p) { return 0.5 * noise(p) + 0.3 * noise(p * 2.1 + 7.3) + 0.2 * noise(p * 4.3 + 1.7); }
`;

/**
 * Low sun through one tall arched opening, out of sight on the left, and the cool light of the sky that comes with it.
 * What stops the sun is looked up in a picture taken from the sun. Each of its four channels holds all the thread
 * in front of one depth, so sheets of thread shade one another softly, and the floor gets the shadow of every thread.
 */
const LIGHT = /* glsl */ `
  uniform vec3 uSun;     // towards the sun
  uniform mat4 uSunView; // to the picture from the sun, with depth in world units
  uniform sampler2D uStopped;
  uniform float uTime;
  const vec3 SUN = vec3(1.0, 0.80, 0.53) * 2.35;
  float opening(vec3 p) {
    vec3 s = (uSunView * vec4(p, 1.0)).xyz;
    vec2 q = s.xy * vec2(OPEN_X, OPEN_Y) + vec2(0.02, 0.10);
    float arch = 0.72, soft = 0.012 + 0.011 * max(0.0, s.z + 1.5);
    float d = q.y > arch ? length(vec2(q.x, (q.y - arch))) - 1.0 : abs(q.x) - 1.0;
    d = max(d, -q.y - 1.62);
    float leaves = mix(0.84, 1.03, smoothstep(0.30, 0.55, cloud(q * 1.7 + vec2(0.14 * sin(uTime * 0.19), 0.10 * sin(uTime * 0.14 + 1.0)))));
    return smoothstep(soft, -soft, d) * leaves;
  }
  float through(vec3 p, float blur) {
    vec3 s = (uSunView * vec4(p, 1.0)).xyz;
    vec2 uv = s.xy * 0.5 + 0.5;
    if (any(greaterThan(abs(s.xy), vec2(0.995)))) return 1.0;
    vec2 e = vec2(1.0 / float(textureSize(uStopped, 0).x));
    float lod = log2(max(1.0, blur));
    vec4 a = 0.25 * (textureLod(uStopped, uv + e * blur * vec2(0.6, 0.25), lod) + textureLod(uStopped, uv + e * blur * vec2(-0.25, 0.6), lod)
      + textureLod(uStopped, uv + e * blur * vec2(-0.6, -0.25), lod) + textureLod(uStopped, uv + e * blur * vec2(0.25, -0.6), lod));
    // Depths of the four channels: −0.75, 0, 0.75 and everything
    float z = clamp((s.z + 1.5) / 0.75, 0.0, 4.0);
    float d = mix(0.0, a.r, clamp(z, 0.0, 1.0));
    d = mix(d, a.g, clamp(z - 1.0, 0.0, 1.0)); d = mix(d, a.b, clamp(z - 2.0, 0.0, 1.0)); d = mix(d, a.a, clamp(z - 3.0, 0.0, 1.0));
    return exp(-d);
  }
  // The sky from the opening on the left, and what the sunny floor sends back up
  vec3 sky(vec3 p, vec3 n) {
    float side = 0.5 + 0.5 * dot(n, normalize(vec3(-0.75, 0.45, 0.48)));
    vec3 a = vec3(0.140, 0.160, 0.250) * (0.25 + 0.75 * side * side);
    a += vec3(0.215, 0.120, 0.062) * (0.5 - 0.5 * n.y) * exp(-0.30 * length(p.xz - vec2(0.5, -0.4)));
    return a * mix(1.15, 0.62, smoothstep(-4.0, 4.5, p.x));
  }
  // What polished bronze sees in this room
  vec3 around(vec3 d) {
    vec3 c = mix(vec3(0.34, 0.21, 0.125), vec3(0.12, 0.115, 0.15), smoothstep(-0.5, 0.15, d.y));
    c = mix(c, vec3(0.17, 0.155, 0.175), smoothstep(0.35, 0.9, d.y));
    vec3 w = normalize(vec3(-0.78, 0.38, 0.50));
    float a = dot(d, normalize(cross(w, vec3(0.0, 1.0, 0.0)))), b = d.y - w.y;
    return c + vec3(1.9, 1.75, 1.6) * smoothstep(0.24, 0.17, abs(a)) * smoothstep(0.46, 0.34, abs(b)) * step(0.0, dot(d, w));
  }
`.replace('OPEN_X', '1.28').replace('OPEN_Y', '1.28');

// ---- things that are solid

/** Anything solid. `surface` is given the place, and sets colour, n, rough, metal and shade as it likes. */
const solid = (surface: string, place = '', put = 'vec3 p = position, q = normal;', blur = '1.5') => ({
  vertexShader: /* glsl */ `
    varying vec3 vP; varying vec3 vN; varying vec3 vL; varying vec3 vM; varying float vMark;
    ${place}
    void main() {
      vMark = 0.0;
      ${put}
      vec4 w = modelMatrix * vec4(p, 1.0);
      vP = w.xyz; vL = p; vM = normal;
      vN = normalize(mat3(modelMatrix) * q);
      gl_Position = projectionMatrix * viewMatrix * w;
    }
  `,
  fragmentShader: /* glsl */ `
    varying vec3 vP; varying vec3 vN; varying vec3 vL; varying vec3 vM; varying float vMark;
    ${NOISE}
    ${LIGHT}
    void main() {
      vec3 colour = vec3(0.5), n = normalize(vN), flat3 = n, eye = normalize(cameraPosition - vP);
      float rough = 0.5, metal = 0.0, gloss = 0.0, shade = 1.0, own = 0.0;
      ${surface}
      vec3 open = vec3(opening(vP) * through(vP + uSun * 0.10, ${blur}));
      float face = max(0.0, dot(n, uSun)) * smoothstep(-0.02, 0.10, dot(flat3, uSun));
      vec3 c = colour * (1.0 - metal) * (SUN * open * face + sky(vP, n) * shade);
      vec3 h = normalize(uSun + eye), tone = mix(vec3(1.0), colour, metal);
      float fresnel = 0.04 + 0.96 * pow(1.0 - max(0.0, dot(n, eye)), 5.0);
      c += SUN * open * tone * pow(max(0.0, dot(n, h)), mix(240.0, 8.0, rough)) * mix(gloss, 2.2 * (1.1 - rough), metal) * step(0.0, dot(flat3, uSun));
      c += around(reflect(-eye, n)) * tone * mix(fresnel * gloss, 1.0, metal) * shade * (0.72 + 0.28 * open.r);
      c += colour * own;
      gl_FragColor = vec4(c, 1.0);
    }
  `,
});

// Softness of a shadow grows with how far it falls
const FAR = '1.1 + 0.55 * max(0.0, (uSunView * vec4(vP, 1.0)).z)';
// The foot of the stand keeps the sky from the floor beside it
const FOOT = 'smoothstep(0.75, 2.6, length(vP.xz))';

/** Lime plaster, rubbed smooth by hand */
export const WALL = solid(/* glsl */ `
  vec2 q = abs(n.z) > 0.5 ? vP.xy : vP.zy;
  float e = 0.01;
  #define TROWEL(z) (0.030 * cloud((z) * vec2(0.9, 1.3)) + 0.007 * cloud((z) * vec2(4.0, 7.0) + 3.0) + 0.0012 * noise((z) * 38.0))
  float a = TROWEL(q);
  vec2 g = vec2(TROWEL(q + vec2(e, 0.0)) - a, TROWEL(q + vec2(0.0, e)) - a) / e;
  n = normalize(n - (abs(n.z) > 0.5 ? vec3(g, 0.0) : vec3(0.0, g.y, g.x)) * 1.2);
  colour = vec3(0.62, 0.50, 0.415) * (0.90 + 0.16 * cloud(q * 0.9 + 4.0));
  shade = mix(0.55, 1.0, smoothstep(0.0, 0.7, vP.y));
`, '', undefined, FAR);

/** A floor of large pale slabs, a little worn */
export const FLOOR = solid(/* glsl */ `
  vec2 slab = vP.xz / vec2(2.3, 2.3) + vec2(0.37, 0.46);
  vec2 id = floor(slab), f = abs(fract(slab) - 0.5), w = fwidth(slab);
  float cut = 1.0 - min(smoothstep(0.5 - 0.0022 - w.x, 0.5 - 0.0022 + w.x * 0.5, f.x) , 1.0) ;
  cut *= 1.0 - smoothstep(0.5 - 0.0022 - w.y, 0.5 - 0.0022 + w.y * 0.5, f.y);
  float vein = cloud(vP.xz * 1.1 + id * 5.0);
  colour = vec3(0.56, 0.455, 0.37) * (0.84 + 0.20 * vein + 0.07 * noise(vP.xz * 34.0) + 0.08 * hash(id + 2.0));
  colour *= 0.42 + 0.58 * cut;
  n = normalize(n + 0.03 * vec3(cloud(vP.xz * 2.2) - 0.5, 0.0, cloud(vP.zx * 2.2 + 9.0) - 0.5));
  rough = 0.55; gloss = 0.10;
  shade = (0.35 + 0.65 * ${FOOT}) * (0.55 + 0.45 * smoothstep(0.0, 0.8, vP.z + 4.4));
`, '', undefined, FAR);

/** The turntable: honed dark stone */
export const STONE = solid(/* glsl */ `
  float r = length(vL.xz);
  colour = vec3(0.43, 0.365, 0.315) * (0.75 + 0.5 * cloud(vL.xz * 5.0) + 0.25 * noise(vL.xz * 60.0));
  rough = 0.35; gloss = 0.35;
  colour *= 1.0 - 0.6 * smoothstep(0.006, 0.002, abs(r - 1.28));
`, '', undefined, FAR);

/** Bronze: brown and green where nobody touches it, worn bright on the edges */
const PATINA = /* glsl */ `
  float old = cloud(vec2(atan(vL.z, vL.x) * 5.0, vL.y * 9.0 + length(vL.xz) * 7.0));
  float fine = noise(vec2(atan(vL.z, vL.x) * 160.0, (vL.y + length(vL.xz)) * 60.0));
  colour = mix(vec3(0.300, 0.165, 0.078), vec3(0.120, 0.135, 0.105), 0.55 * smoothstep(0.45, 0.85, old));
  colour *= 0.80 + 0.30 * fine;
  metal = 1.0; rough = 0.42 + 0.2 * old;
`;
export const BRONZE = solid(/* glsl */ `
  ${PATINA}
  float edge = 1.0 - max(max(abs(vM.y), abs(dot(normalize(vL.xz), vM.xz))), 0.72);
  colour = mix(colour, vec3(0.86, 0.56, 0.27), smoothstep(0.02, 0.22, edge) * 0.85);
  rough = mix(rough, 0.25, smoothstep(0.02, 0.22, edge));
`);
export const ROD = solid(/* glsl */ `
  ${PATINA}
  colour = mix(colour, vec3(0.62, 0.38, 0.18), 0.35);
`);

/** Pegs: radial pins on the inner face of each ring */
export const PEGS = solid(/* glsl */ `
  // A peg that holds no thread stays dull
  colour = mix(vec3(0.012, 0.011, 0.014), vec3(1.0, 0.64, 0.24), min(1.0, vMark));
  metal = min(1.0, vMark); gloss = 0.5; rough = mix(0.7, 0.28, min(1.0, vMark));
  own = 0.07 * min(1.0, vMark) + max(0.0, vMark - 1.0) * 1.6;
`, /* glsl */ `
  attribute vec4 aPeg; // angle, height, thickness, 0 bare, 1 holding, 2 lit
`, /* glsl */ `
  float s = sin(aPeg.x), c = cos(aPeg.x), fat = aPeg.z * (1.0 + 0.35 * max(0.0, aPeg.w - 1.0));
  vec3 a = vec3(position.x, position.y * fat, position.z * fat), b = normal;
  vec3 p = vec3(a.x * c - a.z * s, a.y + aPeg.y, a.x * s + a.z * c), q = vec3(b.x * c - b.z * s, b.y, b.x * s + b.z * c);
  vMark = aPeg.w;
  if (aPeg.z <= 0.0) p = vec3(0.0);
`);

const DYE = /* glsl */ `
  uniform vec3 uDyes[3];
  // Three dyes that run into one another round the ring
  vec3 dyeAt(float x) {
    float a = fract(x) * 3.0, f = smoothstep(0.0, 1.0, fract(a));
    int i = int(floor(a));
    return mix(i == 0 ? uDyes[0] : i == 1 ? uDyes[1] : uDyes[2], i == 0 ? uDyes[1] : i == 1 ? uDyes[2] : uDyes[0], f);
  }
`;
/** The turns of thread round a peg */
export const COILS = solid(/* glsl */ `
  colour = dyeAt(vLook.x) * (0.8 + 0.5 * noise(vec2(atan(vL.y, vL.z) * 9.0, length(vL.xz) * 900.0))) * (1.0 - 0.72 * vLook.z);
  gloss = 0.3; rough = 0.45;
  own = clamp(vLook.y, 0.0, 1.0) * 2.0;
`, /* glsl */ `
  attribute vec4 aPeg; // angle, height, thickness, shift along the peg
  attribute vec3 aLook;
  varying vec3 vLook;
`, /* glsl */ `
  float s = sin(aPeg.x), c = cos(aPeg.x);
  vec3 a = vec3(position.x + aPeg.w, position.yz * aPeg.z), b = normal;
  vec3 p = vec3(a.x * c - a.z * s, a.y + aPeg.y, a.x * s + a.z * c), q = vec3(b.x * c - b.z * s, b.y, b.x * s + b.z * c);
  vLook = aLook;
  if (aPeg.z <= 0.0) p = vec3(0.0);
`);
COILS.fragmentShader = `varying vec3 vLook;${DYE}${COILS.fragmentShader}`;

/** Numbers inlaid in the rings. They are always on the side that is up. */
export const NUMBERS = {
  vertexShader: /* glsl */ `
    attribute vec4 aSign; // angle, place from the middle, height of the figures, which number
    attribute vec2 aRing; // height of the ring, how bright
    uniform float uFace;  // 1, or −1 when the sculpture is upside down
    uniform float uHalf;
    varying vec2 vUv; varying vec3 vP; varying float vBright;
    void main() {
      vec3 out3 = vec3(cos(aSign.x), 0.0, sin(aSign.x)), side = vec3(out3.z, 0.0, -out3.x) * uFace;
      vec3 p = out3 * (aSign.y - position.y * aSign.z) + side * position.x * 2.0 * aSign.z + vec3(0.0, aRing.x + uFace * uHalf, 0.0);
      float id = aSign.w;
      vUv = (vec2(mod(id, 19.0), 18.0 - floor(id / 19.0)) + uv) / 19.0;
      vec4 w = modelMatrix * vec4(p, 1.0);
      vP = w.xyz; vBright = aRing.y;
      gl_Position = projectionMatrix * viewMatrix * w;
      if (aSign.z <= 0.0) gl_Position = vec4(2.0);
    }
  `,
  fragmentShader: /* glsl */ `
    varying vec2 vUv; varying vec3 vP; varying float vBright;
    uniform sampler2D uFigures;
    ${NOISE}
    ${LIGHT}
    void main() {
      float ink = texture2D(uFigures, vUv).r;
      vec3 gold = vec3(0.98, 0.70, 0.36);
      float open = opening(vP) * through(vP + uSun * 0.10, 1.5);
      vec3 c = gold * (0.20 + 0.42 * open) + vec3(1.0, 0.86, 0.62) * vBright * 0.9;
      gl_FragColor = vec4(c, ink * 0.95);
    }
  `,
};

// ---- the threads

const THREAD = /* glsl */ `
  attribute vec4 aEnds; // angle at the top, angle at the foot, how much is strung, quiver
  attribute vec3 aLook; // place round the ring from 0 to 1, lit, dimmed
  uniform float uHigh;  // half the height between the rings
  uniform float uThick;
  vec3 tied(float a, float y) { return vec3(cos(a), y, sin(a)); }
  vec3 along(float t) {
    vec3 a = tied(aEnds.x, uHigh), b = tied(aEnds.y, -uHigh), p = mix(a, b, t * aEnds.z);
    // A loose end hangs, and a thread that has just been tied quivers
    p.xz *= 1.0 + aEnds.w * 0.035 * sin(3.14159 * t * 2.0);
    p.y += aEnds.w * 0.02 * sin(3.14159 * t);
    return p;
  }
`;
export const THREADS = {
  vertexShader: /* glsl */ `
    ${THREAD}
    uniform float uPixel; // size of a pixel one unit away
    varying vec3 vP; varying vec3 vT; varying vec3 vS; varying vec3 vO; varying vec4 vAt; varying vec3 vLook;
    void main() {
      vec3 w = (modelMatrix * vec4(along(position.y), 1.0)).xyz;
      vT = normalize((modelMatrix * vec4(tied(aEnds.y, -uHigh) - tied(aEnds.x, uHigh), 0.0)).xyz);
      vec3 eye = cameraPosition - w;
      float px = uPixel * length(eye), thick = uThick * (1.0 + 0.55 * min(1.0, aLook.y) - 0.45 * aLook.z);
      vS = normalize(cross(vT, eye));
      float half1 = max(thick, 0.5 * px) + px;
      w += vS * position.x * half1;
      vP = w; vO = w - uThick * 2.0 * vS * position.x;
      vAt = vec4(position.x * half1, thick, px, position.y);
      vLook = aLook;
      gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
      if (aEnds.z <= 0.001) gl_Position = vec4(2.0);
    }
  `,
  fragmentShader: /* glsl */ `
    varying vec3 vP; varying vec3 vT; varying vec3 vS; varying vec3 vO; varying vec4 vAt; varying vec3 vLook;
    ${DYE}
    ${NOISE}
    ${LIGHT}
    void main() {
      float cover = clamp((vAt.y - abs(vAt.x)) / vAt.z + 0.5, 0.0, 1.0) * min(1.0, 2.0 * vAt.y / vAt.z);
      if (cover < 0.04) discard;
      vec3 eye = normalize(cameraPosition - vP), T = normalize(vT), S = normalize(vS);
      float u = clamp(vAt.x / vAt.y, -1.0, 1.0);
      vec3 n = normalize(S * u + normalize(cross(S, T)) * sqrt(max(0.0, 1.0 - u * u)) * sign(dot(cross(S, T), eye)));
      vec3 dye = dyeAt(vLook.x);
      // Close to, the filaments twist round the thread
      float near1 = smoothstep(1.5, 5.0, vAt.y / vAt.z);
      float twist = mix(1.0, 0.74 + 0.40 * noise(vec2(u * 3.0 + vAt.w * 700.0, vAt.w * 160.0 - u * 2.0)), near1);
      float sun = opening(vP) * through(vP + uSun * 0.34, 1.6);
      float face = clamp((dot(n, uSun) + 0.45) / 1.45, 0.0, 1.0);
      vec3 c = dye * twist * (SUN * sun * (0.20 + 0.95 * face) + sky(vP, n) * 1.35);
      // Silk shines where the light grazes across it, in bands that follow the sheet
      vec3 h = normalize(uSun + eye), w = normalize(normalize(vec3(-0.78, 0.38, 0.50)) + eye);
      float s1 = 1.0 - pow(dot(T, h), 2.0), s2 = 1.0 - pow(dot(T, w), 2.0);
      vec3 sheen = mix(vec3(1.0), dye / max(0.05, max(dye.r, max(dye.g, dye.b))), 0.62);
      c += twist * sheen * (SUN * sun * (0.20 * pow(s1, 90.0) + 0.13 * pow(s1, 14.0)) * (0.3 + 0.7 * face) + vec3(0.30, 0.34, 0.44) * 0.26 * pow(s2, 40.0));
      c *= 0.72 + 0.28 * sqrt(max(0.0, 1.0 - u * u));
      c *= 1.0 - 0.72 * vLook.z;
      c = mix(c, vec3(1.0, 0.80, 0.46) * (0.85 + 0.55 * (1.0 - u * u)), clamp(vLook.y, 0.0, 1.0) * 0.92);
      gl_FragColor = vec4(c, cover);
    }
  `,
};

// ---- the picture from the sun

const STOP = /* glsl */ `
  varying float vZ;
  uniform float uDark;
  void main() { gl_FragColor = vec4(step(vZ, -0.75), step(vZ, 0.0), step(vZ, 0.75), 1.0) * uDark; }
`;
export const STOP_THREAD = {
  vertexShader: /* glsl */ `
    ${THREAD}
    uniform vec3 uSun;
    uniform mat4 uSunView;
    varying float vZ;
    void main() {
      vec3 w = (modelMatrix * vec4(along(position.y), 1.0)).xyz, t = mat3(modelMatrix) * (tied(aEnds.y, -uHigh) - tied(aEnds.x, uHigh));
      w += normalize(cross(t, uSun)) * position.x * uThick * 1.15;
      vec3 s = (uSunView * vec4(w, 1.0)).xyz;
      vZ = s.z;
      gl_Position = aEnds.z <= 0.001 ? vec4(2.0) : vec4(s.xy, 0.0, 1.0);
    }
  `,
  fragmentShader: STOP,
};
export const STOP_SOLID = {
  vertexShader: /* glsl */ `
    uniform mat4 uSunView;
    varying float vZ;
    void main() { vec3 s = (uSunView * modelMatrix * vec4(position, 1.0)).xyz; vZ = s.z; gl_Position = vec4(s.xy, 0.0, 1.0); }
  `,
  fragmentShader: STOP,
};
