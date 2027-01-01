/** Points of the skin lie in textures this many to a row */
export const ROW = 256;
/** Neighbours that are kept for each point */
export const MANY = 10;

export const FLAT_VERTEX = /* glsl */ `void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }`;

const AT = /* glsl */ `ivec2 cell(float i) { int j = int(i + 0.5); return ivec2(j % ${ROW}, j / ${ROW}); }`;

/**
 * One step of the chosen law at every point of the skin at once. The state holds the two substances, then warmth or the height of the wave, then
 * how fast that height changes.
 */
export const STEP_FRAGMENT = /* glsl */ `
  precision highp float;
  uniform highp sampler2D uState, uNear;
  uniform int uLaw;       // 0 pattern, 1 heat, 2 wave
  uniform float uStep;
  uniform vec4 uMix;      // a, b, how much faster the partner spreads, and how long one unit of the mixture is on the animal, squared
  uniform vec2 uWave;     // the square of its speed, and how fast it dies down
  ${AT}
  void main() {
    ivec2 c = ivec2(gl_FragCoord.xy);
    vec4 s = texelFetch(uState, c, 0);
    vec4 bend = vec4(0.0);
    for (int k = 0; k < ${MANY}; k++) {
      vec2 near = texelFetch(uNear, ivec2(c.x * ${MANY} + k, c.y), 0).xy;
      if (near.y <= 0.0) break;
      bend += near.y * (texelFetch(uState, cell(near.x), 0) - s);
    }
    if (uLaw == 0) {
      float made = s.x * s.x * s.y;
      s.xy += uStep * (uMix.w * vec2(1.0, uMix.z) * bend.xy + vec2(uMix.x - s.x + made, uMix.y - made));
    } else if (uLaw == 1) s.z += uStep * bend.z;
    else { s.w += uStep * (uWave.x * bend.z - uWave.y * s.w); s.z += uStep * s.w; }
    gl_FragColor = s;
  }
`;

/** Puts something on the skin, or wipes it off, within a distance of a place */
export const DAB_FRAGMENT = /* glsl */ `
  precision highp float;
  uniform highp sampler2D uState, uPlace, uWay;
  uniform vec4 uSpot;     // where, and how far it reaches
  uniform vec3 uFacing;
  uniform vec4 uGive;     // what is added
  uniform vec3 uWipe;     // the calm mixture, and how much of the way towards it
  void main() {
    ivec2 c = ivec2(gl_FragCoord.xy);
    vec4 s = texelFetch(uState, c, 0);
    float d = distance(texelFetch(uPlace, c, 0).xyz, uSpot.xyz) / uSpot.w;
    // A leg in front of the flank is another place, although it is close by
    float here = exp(-d * d * 2.5) * smoothstep(-0.2, 0.3, dot(texelFetch(uWay, c, 0).xyz, uFacing));
    s.xy = mix(s.xy, uWipe.xy, min(1.0, uWipe.z * smoothstep(0.1, 0.5, here)));
    gl_FragColor = s + uGive * here;
  }
`;

export const CLEAR_FRAGMENT = /* glsl */ `
  uniform highp sampler2D uState;
  void main() { gl_FragColor = vec4(texelFetch(uState, ivec2(gl_FragCoord.xy), 0).xy, 0.0, 0.0); }
`;

/** Plain skin with the faintest unevenness: strongest by the eye, so that the pattern begins there */
export const START_FRAGMENT = /* glsl */ `
  precision highp float;
  uniform highp sampler2D uWay;
  uniform vec2 uCalm;
  uniform float uSeed, uLean, uStrong;
  float roll(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031 + uSeed * 0.137); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  void main() {
    float away = texelFetch(uWay, ivec2(gl_FragCoord.xy), 0).w;
    float uneven = uStrong * max(exp(-away * uLean), 6e-6) * (roll(gl_FragCoord.xy) - 0.5);
    gl_FragColor = vec4(uCalm.x * (1.0 + uneven), uCalm.y, 0.0, 0.0);
  }
`;

const NOISE = /* glsl */ `
  float hash(vec3 p) { p = fract(p * 0.3183099 + vec3(0.1, 0.17, 0.13)); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float noise(vec3 x) {
    vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
      mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
  }
  float clouds(vec3 p) { return 0.5 * noise(p) + 0.27 * noise(p * 2.03 + 7.1) + 0.15 * noise(p * 4.1 + 3.7) + 0.08 * noise(p * 8.3 + 1.9); }
`;

/** The sun from the side, the shadow it casts, the soft green light of the leaves, and a cooler light from behind */
const LIGHT = /* glsl */ `
  uniform highp sampler2D uShade;
  uniform mat4 uSunView;
  uniform vec3 uSun, uEye, uFill, uRim;
  float lit(vec3 p, vec3 n) {
    vec4 q = uSunView * vec4(p + n * 0.030, 1.0);
    vec3 s = q.xyz * 0.5 + 0.5;
    if (s.x < 0.0 || s.x > 1.0 || s.y < 0.0 || s.y > 1.0) return 1.0;
    float total = 0.0;
    float turn = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2832;
    for (int i = 0; i < 8; i++) {
      float a = turn + float(i) * 2.39996, r = sqrt((float(i) + 0.5) / 8.0) * 0.0042;
      total += step(s.z - 0.0022, texture2D(uShade, s.xy + r * vec2(cos(a), sin(a))).r);
    }
    return total / 8.0;
  }
  vec3 shine(vec3 p, vec3 n, vec3 colour, float open, float gloss, float soft) {
    vec3 v = normalize(uEye - p);
    float shadow = lit(p, n);
    float facing = dot(n, uSun);
    // Light goes a little way into skin and leaves, and comes out redder
    vec3 wrap = max(vec3(0.0), (facing + soft * vec3(1.0, 0.55, 0.40)) / (1.0 + soft * vec3(1.0, 0.55, 0.40)));
    vec3 sun = vec3(4.15, 3.25, 2.10) * wrap * mix(vec3(0.07 + 0.10 * soft), vec3(1.0), shadow);
    float up = n.y * 0.5 + 0.5;
    vec3 sky = mix(vec3(0.036, 0.038, 0.018), vec3(0.205, 0.285, 0.290), up * up) + vec3(0.088, 0.086, 0.060) * max(0.0, dot(n, uFill));
    vec3 back = vec3(0.85, 1.05, 0.58) * pow(max(0.0, dot(n, uRim)), 1.6);
    vec3 c = colour * (sun + (sky + back) * open * open);
    // Skin in full light keeps its depth
    c = mix(c, c * c * 2.6, 0.10);
    vec3 h = normalize(v + uSun);
    float f = 0.035 + 0.6 * pow(1.0 - max(0.0, dot(v, h)), 5.0);
    c += vec3(3.4, 2.9, 2.2) * gloss * f * pow(max(0.0, dot(n, h)), 42.0) * 9.0 * shadow * max(0.0, facing);
    float rim = pow(1.0 - max(0.0, dot(n, v)), 3.0);
    c += vec3(0.16, 0.21, 0.15) * rim * open * (0.35 + gloss) * (0.3 + up);
    return c;
  }
`;

/** How the animal moves: breath, a slow turn of the head, and eyes that turn on their own */
const POSE = /* glsl */ `
  uniform highp sampler2D uState, uPlace, uWay;
  uniform mat3 uGaze[2];  // the eye towards the visitor, and the other
  uniform mat3 uHead;
  uniform vec2 uBreath;   // flank and throat
  uniform float uSway;
  uniform vec4 uSocket;   // the middle of the near eye, and how large it is
  ${AT}
  void pose(inout vec3 p, inout vec3 n) {
    vec3 eye = vec3(uSocket.xy, p.z > 0.0 ? uSocket.z : -uSocket.z);
    float turret = 1.0 - smoothstep(uSocket.w * 1.0, uSocket.w * 1.34, distance(p, eye));
    if (turret > 0.0 && abs(p.z) > uSocket.z * 0.8) {
      mat3 g = p.z > 0.0 ? uGaze[0] : uGaze[1];
      p = mix(p, eye + g * (p - eye), turret);
      n = normalize(mix(n, g * n, turret));
    }
    float flank = smoothstep(-1.15, -0.5, p.x) * (1.0 - smoothstep(0.45, 0.95, p.x)) * smoothstep(-0.60, -0.45, p.y) * (1.0 - smoothstep(0.30, 0.335, abs(p.z)));
    p += n * flank * uBreath.x;
    float throat = smoothstep(0.98, 1.2, p.x) * (1.0 - smoothstep(1.5, 1.75, p.x)) * (1.0 - smoothstep(-0.25, -0.12, p.y));
    p.y -= throat * uBreath.y;
    float head = smoothstep(0.80, 1.18, p.x) * smoothstep(-0.48, -0.32, p.y);
    vec3 neck = vec3(0.98, 0.0, 0.0);
    p = mix(p, neck + uHead * (p - neck), head);
    n = normalize(mix(n, uHead * n, head));
    float end = smoothstep(-1.35, -2.1, p.x + 0.3 * step(0.16, p.z));
    p.z += end * uSway * 0.05;
  }
`;

/** What the skin looks like with so much of the first substance in it, above or below the calm */
const COAT = /* glsl */ `
  uniform float uShow, uWarm;
  uniform vec4 uScale;    // calm, one over the rise to a crest, one over the fall to a trough, height of the wave
  // Small ripples are drawn larger than they are, and large ones smaller
  float crest(float z) { return uScale.w * z / (1.0 + abs(uScale.w * z)); }
  float own(float s, float k) { return fract(sin(s * 91.7 + k * 37.3) * 4375.85); }
  vec3 coat(vec4 s, vec3 at, float seed) {
    float back = smoothstep(-0.35, 0.50, at.y);
    float head = smoothstep(0.95, 1.25, at.x);
    float limb = smoothstep(-0.50, -0.66, at.y) * step(-1.3, at.x) + smoothstep(0.30, 0.34, abs(at.z)) * step(-1.2, at.x);
    float blot = 0.5 + 0.5 * sin(at.x * 5.1 + 2.0 * sin(at.y * 4.3 + 1.0)) * sin(at.y * 6.7 + at.x * 1.9 + at.z * 3.0);
    vec3 jade = mix(vec3(0.046, 0.138, 0.084), vec3(0.046, 0.100, 0.034), back);
    jade = mix(jade, vec3(0.024, 0.126, 0.126), smoothstep(-0.35, 0.0, at.y) * (1.0 - smoothstep(0.10, 0.45, at.y)) * (1.0 - head) * (0.55 + 0.45 * blot));
    jade = mix(jade, vec3(0.185, 0.215, 0.085), smoothstep(-0.20, -0.48, at.y) * step(-1.2, at.x) * (1.0 - clamp(limb, 0.0, 1.0)) * 0.85);
    jade = mix(jade, mix(vec3(0.050, 0.140, 0.058), vec3(0.105, 0.155, 0.034), blot), head * 0.85);
    jade *= 0.72 + 0.5 * blot;
    float t = s.x - uScale.x;
    t *= t > 0.0 ? uScale.y : uScale.z;
    t *= uShow;
    vec3 c = mix(jade, jade * vec3(0.95, 1.34, 1.38) + vec3(0.004, 0.016, 0.017), smoothstep(0.1, 0.9, -t));
    // Rust on head and legs, indigo on trunk and tail, each with a pale edge
    float red = clamp(max(smoothstep(0.80, 1.20, at.x), limb), 0.0, 1.0);
    vec3 edge = mix(vec3(0.40, 0.35, 0.19), vec3(0.43, 0.25, 0.050), red);
    vec3 core = mix(vec3(0.012, 0.016, 0.074), vec3(0.142, 0.029, 0.014), red);
    t += 0.12 * (own(seed, 1.0) - 0.5) * smoothstep(0.02, 0.2, t);
    c = mix(c, edge, 0.92 * smoothstep(0.03, 0.17, t));
    c = mix(c, core, smoothstep(0.20, 0.34, t));
    c = mix(c, core * 0.7 + vec3(0.0, 0.002, 0.012), smoothstep(0.6, 1.0, t));
    // Warmth, from saffron to ember
    float w = s.z * uWarm;
    c = mix(c, vec3(0.50, 0.30, 0.035), smoothstep(0.02, 0.42, w));
    c = mix(c, vec3(0.62, 0.105, 0.016), smoothstep(0.34, 1.05, w));
    c = mix(c, vec3(0.72, 0.15, 0.025), smoothstep(1.0, 1.5, w));
    float high = crest(s.z);
    c *= 1.0 + 0.95 * clamp(high, -0.75, 1.0);
    c = mix(c, vec3(0.50, 0.66, 0.44), 0.62 * smoothstep(0.10, 0.75, high));
    return c * (0.74 + 0.52 * own(seed, 2.0)) * mix(vec3(1.0), vec3(1.10, 1.0, 0.86), own(seed, 3.0));
  }
`;

/** The skin under the scales: dark, and seen only between them */
export const SKIN_VERTEX = /* glsl */ `
  ${POSE}
  ${COAT}
  varying vec3 vAt, vWay, vCoat;
  varying float vOpen;
  void main() {
    ivec2 c = cell(float(gl_VertexID));
    vec4 place = texelFetch(uPlace, c, 0);
    vec3 p = place.xyz, n = texelFetch(uWay, c, 0).xyz;
    vec4 s = texelFetch(uState, c, 0);
    // The folds round the turret open as it turns, and are not dark
    vCoat = coat(s, p, 0.3) * mix(3.6, 1.0, smoothstep(uSocket.w * 1.3, uSocket.w * 1.5, distance(vec3(p.xy, abs(p.z)), uSocket.xyz)));
    vOpen = place.w;
    pose(p, n);
    p += n * (crest(s.z) * 0.024 - 0.0045);
    vec4 w = modelMatrix * vec4(p, 1.0);
    vAt = w.xyz;
    vWay = mat3(modelMatrix) * n;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;
export const SKIN_FRAGMENT = /* glsl */ `
  ${LIGHT}
  varying vec3 vAt, vWay, vCoat;
  varying float vOpen;
  void main() { gl_FragColor = vec4(shine(vAt, normalize(vWay), vCoat * 0.14, vOpen * 0.5, 0.0, 0.3), 1.0); }
`;
/** Only the shape, for the sun’s view */
export const DEPTH_FRAGMENT = /* glsl */ `void main() { gl_FragColor = vec4(1.0); }`;

/** One scale: a low dome that takes its colour from the equation where it sits. Neighbours cut into each other, which gives each its straight edges. */
export const SCALE_VERTEX = /* glsl */ `
  attribute vec4 iSpot, iWay;
  attribute vec3 iCorners;
  ${POSE}
  ${COAT}
  varying vec3 vAt, vWay, vCoat, vAcross, vAlong;
  varying vec3 vOn;       // place on the dome, and its own number
  varying float vOpen;
  void main() {
    ivec2 a = cell(iCorners.x), b = cell(iCorners.y), c = cell(iCorners.z);
    vec4 pa = texelFetch(uPlace, a, 0), pb = texelFetch(uPlace, b, 0), pc = texelFetch(uPlace, c, 0);
    vec4 sa = texelFetch(uState, a, 0), sb = texelFetch(uState, b, 0), sc = texelFetch(uState, c, 0);
    vec4 s = (sa + sb + sc) / 3.0;
    vec3 p = iSpot.xyz, n = normalize(iWay.xyz);
    float r = iSpot.w;
    vCoat = iWay.w < 0.0 ? vec3(0.020, 0.014, 0.010) : coat(s, p, iWay.w);
    vOpen = (pa.w + pb.w + pc.w) / 3.0;
    vec3 along = normalize(cross(n, abs(n.y) < 0.9 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0)));
    vec3 across = cross(n, along);
    // Each dome leans a little its own way, and with the slope of a passing wave
    float turn = iWay.w * 6.2832;
    vec3 lean = (along * cos(turn) + across * sin(turn)) * 0.11;
    vec3 u = pb.xyz - pa.xyz, v = pc.xyz - pa.xyz, m = cross(u, v);
    lean -= (cross(m, u) * (sc.z - sa.z) + cross(v, m) * (sb.z - sa.z)) / max(dot(m, m), 1e-9) * 0.050 * uScale.w / pow(1.0 + abs(uScale.w * s.z), 2.0);
    pose(p, n);
    along = normalize(along - n * dot(along, n));
    across = cross(n, along);
    vOn = vec3(position.xy, iWay.w);
    float wide = r * 1.62;
    vec3 q = p + n * crest(s.z) * 0.024 + (along * position.x + across * position.y) * wide + n * r * (iWay.w < 0.0 ? 0.55 : 0.34 * (1.0 - position.z * position.z * 2.6));
    mat3 m3 = mat3(modelMatrix);
    vec4 w = modelMatrix * vec4(q, 1.0);
    vAt = w.xyz;
    vWay = m3 * normalize(n + lean);
    vAlong = m3 * along;
    vAcross = m3 * across;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;
export const SCALE_FRAGMENT = /* glsl */ `
  ${LIGHT}
  varying vec3 vAt, vWay, vCoat, vAcross, vAlong;
  varying vec3 vOn;
  varying float vOpen;
  void main() {
    // Beyond this a dome has sunk below the skin
    if (dot(vOn.xy, vOn.xy) > 0.80) discard;
    float r = length(vOn.xy) * 1.62;
    vec2 tilt = vOn.xy * 1.62 * (0.22 + 0.30 * r * r);
    vec3 n = normalize(normalize(vWay) + vAlong * tilt.x + vAcross * tilt.y);
    // The crevices between scales lie deep
    float crease = 1.0 - smoothstep(0.62, 1.22, r);
    float deep = mix(0.16, 1.0, crease);
    gl_FragColor = vec4(shine(vAt, n, vCoat * mix(0.5, 1.0, crease), vOpen * deep, 0.30 * crease, 0.26), 1.0);
  }
`;

/** Crest cones and claws */
export const CONE_VERTEX = /* glsl */ `
  attribute vec4 iSpot, iWay;
  attribute vec3 iCorners;
  ${POSE}
  ${COAT}
  varying vec3 vAt, vWay, vCoat;
  varying float vTip;
  void main() {
    vec3 p = iSpot.xyz, n = normalize(iWay.xyz);
    bool claw = iCorners.x < 0.0;
    vCoat = claw ? vec3(0.10, 0.075, 0.05) : mix(coat(texelFetch(uState, cell(iCorners.x), 0), p, iWay.w), vec3(0.30, 0.34, 0.16), claw ? 0.0 : 0.04 + 0.3 * step(iSpot.y, -0.1) * step(0.9, iSpot.x));
    vec3 way = normalize(iWay.xyz);
    if (!claw) pose(p, n);
    vec3 side = normalize(cross(n, vec3(0.0, 0.0, 1.0)));
    vec3 out2 = cross(side, n);
    float h = position.y;
    vec3 q = p + n * (h * (claw ? 2.4 : 1.5) - 0.25) * iSpot.w + (side * position.x + out2 * position.z) * iSpot.w * (claw ? 0.42 : 0.56);
    // The points lean back along the animal
    q += side * iSpot.w * 0.5 * h * h * (claw ? 0.0 : 1.0);
    vTip = h;
    vec4 w = modelMatrix * vec4(q, 1.0);
    vAt = w.xyz;
    vWay = mat3(modelMatrix) * normalize(side * position.x + out2 * position.z + n * 0.35);
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;
export const CONE_FRAGMENT = /* glsl */ `
  ${LIGHT}
  varying vec3 vAt, vWay, vCoat;
  varying float vTip;
  void main() { gl_FragColor = vec4(shine(vAt, normalize(vWay), vCoat * mix(0.45, 1.25, vTip), mix(0.5, 1.0, vTip), 0.35, 0.35), 1.0); }
`;

/** The ball behind the opening of a turret */
export const BALL_VERTEX = /* glsl */ `
  varying vec3 vAt, vWay, vRest;
  void main() {
    vRest = position;
    vec4 w = modelMatrix * vec4(position, 1.0);
    vAt = w.xyz;
    vWay = mat3(modelMatrix) * normal;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;
export const BALL_FRAGMENT = /* glsl */ `
  ${LIGHT}
  varying vec3 vAt, vWay, vRest;
  void main() {
    vec3 n = normalize(vWay), v = normalize(uEye - vAt);
    float r = length(normalize(vRest).xy);
    float a = atan(vRest.y, vRest.x);
    vec3 iris = mix(vec3(0.62, 0.30, 0.05), vec3(0.24, 0.07, 0.015), smoothstep(0.52, 0.78, r)) * (0.8 + 0.35 * sin(a * 31.0) * sin(a * 17.0 + 1.0));
    vec3 c = mix(vec3(0.004), iris, smoothstep(0.47, 0.53, r));
    c = mix(c, vec3(0.012, 0.008, 0.006), smoothstep(0.80, 0.90, r));
    vec3 light = shine(vAt, n, c, 0.9, 0.0, 0.1);
    vec3 m = reflect(-v, n);
    light += vec3(5.0, 4.5, 3.8) * smoothstep(0.955, 0.975, dot(m, normalize(uSun + vec3(0.0, 0.25, 0.25))));
    light += vec3(0.10, 0.14, 0.12) * smoothstep(0.1, 0.8, m.y);
    gl_FragColor = vec4(light, 1.0);
  }
`;

/** The branch, with bark that cracks along it and lichen in grey-green and ochre */
export const BRANCH_VERTEX = /* glsl */ `
  attribute vec2 aOn;
  ${NOISE}
  varying vec3 vAt, vWay, vRest;
  varying vec2 vOn;
  void main() {
    vRest = position;
    vOn = aOn;
    vec3 p = position + normal * 0.020 * (clouds(vec3(position.x * 2.2, position.yz * 7.0)) - 0.5);
    vec4 w = modelMatrix * vec4(p, 1.0);
    vAt = w.xyz;
    vWay = mat3(modelMatrix) * normal;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;
export const BRANCH_FRAGMENT = /* glsl */ `
  ${NOISE}
  ${LIGHT}
  varying vec3 vAt, vWay, vRest;
  varying vec2 vOn;
  float bark(vec3 p) {
    float cracks = abs(noise(vec3(p.x * 5.0 + 2.0 * noise(p * 6.0), p.yz * 26.0)) - 0.5) * 2.0;
    return 0.6 * smoothstep(0.0, 0.45, cracks) + 0.4 * clouds(vec3(p.x * 14.0, p.yz * 30.0));
  }
  void main() {
    vec3 p = vRest;
    float ragged = 0.16 * (noise(p * 38.0) - 0.5) + 0.12 * (noise(p * 90.0) - 0.5);
    float grey = smoothstep(0.52, 0.58, clouds(p * 4.6 + 3.0) + ragged + 0.05 * vWay.y) * (0.35 + 0.65 * smoothstep(0.25, 0.5, noise(p * 60.0 + 5.0)));
    float gold = smoothstep(0.64, 0.68, clouds(p * 9.5 + 21.0) + ragged + 0.03 * vWay.y) * (1.0 - grey * 0.5);
    float frill = noise(p * 70.0) * 0.6 + noise(p * 140.0) * 0.4;
    float e = 0.004;
    float here = bark(p);
    vec3 slope = vec3(bark(p + vec3(e, 0, 0)), bark(p + vec3(0, e, 0)), bark(p + vec3(0, 0, e))) - here;
    vec3 n = normalize(vWay - slope * mix(1.5, 0.5, max(grey, gold)) + 0.55 * max(grey, gold) * (vec3(frill, noise(p * 70.0 + 9.0), noise(p * 70.0 + 17.0)) - 0.5));
    vec3 c = mix(vec3(0.032, 0.021, 0.014), vec3(0.130, 0.092, 0.062), here) * (0.7 + 0.6 * clouds(p * 3.0));
    c = mix(c, mix(vec3(0.075, 0.105, 0.075), vec3(0.270, 0.325, 0.245), frill), grey * 0.9);
    c = mix(c, mix(vec3(0.13, 0.075, 0.012), vec3(0.37, 0.23, 0.04), frill), gold * 0.8);
    float moss = smoothstep(0.50, 0.66, clouds(p * 3.1 + 40.0) + 0.22 * vWay.y) * smoothstep(0.1, 0.7, vWay.y);
    c = mix(c, mix(vec3(0.03, 0.06, 0.008), vec3(0.16, 0.22, 0.03), noise(p * 110.0)), moss);
    gl_FragColor = vec4(shine(vAt, n, c, 0.55 + 0.45 * here, 0.10, 0.08), 1.0);
  }
`;

/** Leaves: a folded blade with a midrib and veins. Against the sun they glow. */
export const LEAF_VERTEX = /* glsl */ `
  attribute mat4 iFrame;
  attribute vec2 iKind;   // its own number, and how far its edges are folded up
  uniform float uTime;
  varying vec3 vAt, vWay;
  varying vec3 vOn;
  void main() {
    vec3 p = position;
    float flutter = 0.035 * sin(uTime * 1.3 + iKind.x * 30.0) * p.x;
    p.y += iKind.y * abs(position.z) - 0.30 * p.x * p.x + flutter;
    p.y += 0.012 * sin(p.x * 24.0) * abs(position.z) * 4.0;
    vOn = vec3(position.x, position.z, iKind.x);
    vec4 w = modelMatrix * iFrame * vec4(p, 1.0);
    vAt = w.xyz;
    vec3 n = normalize(vec3(0.60 * p.x, 1.0, -iKind.y * sign(position.z) * smoothstep(0.0, 0.02, abs(position.z))));
    vWay = mat3(modelMatrix) * mat3(iFrame) * n;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;
export const LEAF_FRAGMENT = /* glsl */ `
  ${NOISE}
  ${LIGHT}
  varying vec3 vAt, vWay;
  varying vec3 vOn;
  void main() {
    vec3 v = normalize(uEye - vAt);
    vec3 n = normalize(vWay);
    bool under = dot(n, v) < 0.0;
    if (under) n = -n;
    float side = abs(vOn.y);
    float vein = abs(fract((vOn.x - side * 0.9) * 11.0) - 0.5) * 2.0;
    float line = smoothstep(0.86, 0.97, vein) * 0.6 + (1.0 - smoothstep(0.004, 0.012, side));
    float spots = clouds(vec3(vOn.xy * 9.0, vOn.z * 50.0));
    vec3 c = mix(vec3(0.018, 0.066, 0.016), vec3(0.046, 0.115, 0.022), spots);
    c = mix(c, vec3(0.11, 0.16, 0.04), line * 0.5);
    float worn = clouds(vec3(vOn.xy * vec2(5.0, 9.0), vOn.z * 90.0)) + 0.35 * smoothstep(0.55, 1.0, vOn.x) + 0.10 * fract(vOn.z * 7.3);
    c = mix(c, vec3(0.17, 0.13, 0.025), smoothstep(0.66, 0.90, worn));
    c = mix(c, vec3(0.060, 0.030, 0.012), smoothstep(0.90, 0.98, worn));
    n = normalize(n + 0.25 * (vein - 0.5) * vec3(0.3, 0.0, 0.3));
    vec3 light = shine(vAt, n, under ? c * 1.25 : c, 0.9, under ? 0.04 : 0.16, 0.15);
    float through = max(0.0, -dot(n, uSun));
    light += vec3(0.60, 0.70, 0.12) * c * 3.2 * through * lit(vAt, -n) * (1.0 - 0.5 * line);
    gl_FragColor = vec4(light, 1.0);
  }
`;

/** Foliage far out of focus, painted once: big soft leaves from dusk green to ochre, and a few discs of light */
export const FOLIAGE_FRAGMENT = /* glsl */ `
  uniform vec2 uSize;
  float roll(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  vec3 tone(vec2 p) {
    vec3 c = mix(vec3(0.004, 0.011, 0.009), vec3(0.021, 0.038, 0.017), smoothstep(-1.0, 0.6, p.x * 0.6 - p.y * 0.35));
    c += vec3(0.100, 0.056, 0.011) * exp(-dot(p - vec2(1.15, -0.28), p - vec2(1.15, -0.28)) * 2.1);
    c += vec3(0.020, 0.048, 0.030) * exp(-dot(p - vec2(-0.7, 0.05), p - vec2(-0.7, 0.05)) * 1.6);
    return c;
  }
  void main() {
    vec2 p = (gl_FragCoord.xy / uSize * 2.0 - 1.0) * vec2(uSize.x / uSize.y, 1.0);
    vec3 c = tone(p);
    for (int layer = 0; layer < 4; layer++) {
      float size = 0.62 - 0.11 * float(layer);
      vec2 g = p / size;
      for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) {
        vec2 at = floor(g) + vec2(i, j) + 31.0 * float(layer);
        vec2 mid = floor(g) + vec2(i, j) + 0.5 + 0.8 * (vec2(roll(at), roll(at + 7.0)) - 0.5);
        float a = roll(at + 3.0) * 3.1416;
        vec2 d = mat2(cos(a), sin(a), -sin(a), cos(a)) * (g - mid);
        float leaf = length(vec2(d.x * 1.15, d.y * 2.5 * (1.0 + 0.5 * d.x)));
        float soft = 0.16 + 0.05 * float(3 - layer);
        float on = 1.0 - smoothstep(0.62 - soft, 0.62 + soft, leaf);
        float bright = 0.30 + 1.55 * roll(at + 11.0);
        c = mix(c, tone(mid * size) * bright * vec3(0.9 + 0.3 * roll(at + 5.0), 1.0, 0.8), on * 0.74);
      }
    }
    for (int i = 0; i < 22; i++) {
      float k = float(i);
      vec2 mid = vec2(-1.7 + 3.5 * roll(vec2(k, 2.0)), -0.55 + 0.95 * roll(vec2(k, 5.0)));
      float r = 0.045 + 0.060 * roll(vec2(k, 9.0));
      float d = length(p - mid);
      float disc = (1.0 - smoothstep(r - 0.014, r + 0.010, d)) * (0.72 + 0.45 * smoothstep(r * 0.5, r, d));
      c += mix(vec3(0.060, 0.085, 0.035), vec3(0.17, 0.115, 0.030), roll(vec2(k, 13.0))) * disc * (0.25 + 0.6 * roll(vec2(k, 17.0)));
    }
    gl_FragColor = vec4(c, 1.0);
  }
`;
export const BACK_VERTEX = /* glsl */ `varying vec2 vUv; void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.99999, 1.0); }`;
export const BACK_FRAGMENT = /* glsl */ `
  uniform sampler2D uFoliage;
  uniform vec3 uWindow;   // how much of it is seen, and how far the look round has moved it
  uniform float uAspect, uRoll;
  varying vec2 vUv;
  void main() {
    vec2 p = vUv - 0.5;
    p.x *= uAspect;
    p = mat2(cos(uRoll), sin(uRoll), -sin(uRoll), cos(uRoll)) * p;
    p = p * uWindow.x / vec2(1.6, 1.0) + uWindow.yz + 0.5;
    gl_FragColor = vec4(texture2D(uFoliage, p).rgb, 1.0);
  }
`;
