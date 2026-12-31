/**
 * What the gold has to reflect. The lights stand round the table as they would for a photograph: a hot thin
 * strip and a soft glow on the left, a long narrow window on the right, a lit panel low at the back, and darkness between.
 */
const ROOM_LIGHT = /* glsl */ `
  uniform vec3 uLamp;
  uniform vec3 uAim;      // where the lamp points
  uniform vec2 uRig;      // cosine and sine of the angle by which the table has been turned under the lights
  uniform vec3 uLit;      // the part of the table that can be seen so far: place and reach
  uniform vec3 uPool;     // the pool of lamplight: place and reach
  float litAt(vec3 p) { return 1.0 - smoothstep(uLit.z * 0.45, uLit.z, length(p.xz - uLit.xy)); }
  float poolAt(vec3 p) {
    float d = length(p.xz - uPool.xy) / uPool.z;
    return 0.035 + 0.965 * exp(-d * d * (0.6 + 0.4 * d));
  }
  const vec3 WARM = vec3(1.0, 0.82, 0.58);
  float hump(float x, float w) { return exp(-x * x / (w * w)); }
  /** A light of width w, spread by the roughness without gaining any */
  float strip(float x, float w, float soft) { float s = sqrt(w * w + soft * soft); return hump(x, s) * w / s; }
  float band(float x, float a, float b, float soft) { return smoothstep(a - soft, a + soft, x) * (1.0 - smoothstep(b - soft, b + soft, x)); }
  vec3 roomLight(vec3 d, float rough) {
    float soft = 0.025 + rough * 0.30;
    vec2 q = vec2(uRig.x * d.x - uRig.y * d.z, -uRig.y * d.x - uRig.x * d.z);
    float round = atan(q.x, q.y); // 0 behind the table, positive to the right
    float level = smoothstep(0.0, 0.35, length(q));
    // Below the horizon there is only more gold
    vec3 c = mix(vec3(0.055, 0.016, 0.003), vec3(0.010, 0.011, 0.016), smoothstep(-0.22, 0.12, d.y));
    float wall = band(d.y, -0.72, 0.82, 0.10 + 0.5 * soft) * level;
    c += vec3(1.0, 0.90, 0.68) * 13.0 * strip(round + 1.18, 0.075, soft) * wall;
    c += vec3(1.0, 0.66, 0.34) * 0.42 * strip(round + 1.40, 0.34, soft) * wall;
    c += vec3(1.0, 0.94, 0.84) * 5.0 * strip(round - 1.55, 0.06, soft) * wall;
    // The panel at the back is what the faces of the coins see
    float back = 1.0 - smoothstep(0.55, 1.35, abs(round + 0.15));
    c += vec3(1.0, 0.80, 0.52) * back * (0.55 * strip(d.y - 0.30, 0.13, soft * 0.5) + 4.2 * strip(d.y - 0.255, 0.022, soft * 0.5));
    return c;
  }
`;

/** How much of the lamp can be seen from a place: soft where the thing in the way is far off */
const LAMP_SHADOW = /* glsl */ `
  uniform highp sampler2D uShadow;
  uniform mat4 uToLamp;
  uniform vec2 uLampRange;
  uniform float uLampSize;  // of the bulb, in the shadow picture at distance 1
  float grainAt(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
  float farness(float z) { return uLampRange.x * uLampRange.y / (uLampRange.y - z * (uLampRange.y - uLampRange.x)); }
  float lampSeen(vec3 p, vec3 n) {
    vec3 to = uLamp - p;
    vec4 q = uToLamp * vec4(p + n * 0.02 + normalize(to) * 0.02, 1.0);
    vec3 s = q.xyz / q.w * 0.5 + 0.5;
    if (s.x < 0.0 || s.x > 1.0 || s.y < 0.0 || s.y > 1.0) return 1.0;
    float here = farness(s.z);
    float turn = grainAt(gl_FragCoord.xy) * 6.2832;
    float near = 0.0, met = 0.0;
    float wide = uLampSize * 0.16;
    for (int i = 0; i < 7; i++) {
      float r = sqrt((float(i) + 0.5) / 7.0), a = float(i) * 2.39996 + turn;
      float z = farness(texture2D(uShadow, s.xy + wide * r * vec2(cos(a), sin(a))).r);
      if (z < here - 0.015) { near += z; met += 1.0; }
    }
    if (met < 0.5) return 1.0;
    near /= met;
    float spread = max(uLampSize * (here - near) / near, 1.1 / float(textureSize(uShadow, 0).x));
    float open = 0.0;
    for (int i = 0; i < 14; i++) {
      float r = sqrt((float(i) + 0.5) / 14.0), a = float(i) * 2.39996 + turn;
      open += step(here - 0.015, farness(texture2D(uShadow, s.xy + spread * r * vec2(cos(a), sin(a))).r));
    }
    return open / 14.0;
  }
  /** The lamp's cone, bright in the middle and fading over the table */
  float lampPower(vec3 p) {
    vec3 to = p - uLamp;
    float c = dot(normalize(to), normalize(uAim - uLamp));
    float r = length(to) / length(uAim - uLamp);
    return smoothstep(0.74, 0.985, c) / pow(max(r, 0.78), 1.3) * poolAt(p);
  }
`;

const COIN_PLACE = /* glsl */ `
  attribute vec4 aPlace;  // the middle of the coin, and its width
  attribute vec4 aTurn;   // a quaternion
  attribute vec4 aShape;  // thickness, metal (0 gold, 1 silver, 2 copper), chance, how deep it stands among other stacks
  attribute vec3 aAway;   // which way is out of the pile, and how brightly it is picked out (or, below 0, how dark it still is)
  vec3 turned(vec3 v) { return v + 2.0 * cross(aTurn.xyz, cross(aTurn.xyz, v) + aTurn.w * v); }
  vec3 placed() { return aPlace.xyz + turned(vec3(position.x * aPlace.w, position.y * aShape.x, position.z * aPlace.w)); }
`;

export const SHADOW_VERTEX = /* glsl */ `
  ${COIN_PLACE}
  void main() { gl_Position = projectionMatrix * viewMatrix * vec4(placed(), 1.0); }
`;
export const SHADOW_FRAGMENT = 'void main() { gl_FragColor = vec4(1.0); }';

export const COIN_VERTEX = /* glsl */ `
  ${COIN_PLACE}
  uniform float uFlip;  // −1 to draw the reflection
  varying vec3 vPlace, vNormal, vLocal, vAxisX, vAxisY, vAxisZ;
  varying vec3 vFlat;
  varying vec4 vShape;
  varying vec3 vAway;
  void main() {
    vPlace = placed();
    vNormal = turned(normal);
    vFlat = normal;
    vLocal = position;
    vAxisX = turned(vec3(1.0, 0.0, 0.0));
    vAxisY = turned(vec3(0.0, 1.0, 0.0));
    vAxisZ = turned(vec3(0.0, 0.0, 1.0));
    vShape = aShape;
    vAway = aAway;
    gl_Position = projectionMatrix * viewMatrix * vec4(vPlace.x, vPlace.y * uFlip, vPlace.z, 1.0);
  }
`;

export const COIN_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec3 vPlace, vNormal, vLocal, vAxisX, vAxisY, vAxisZ;
  varying vec3 vFlat;
  varying vec4 vShape;
  varying vec3 vAway;
  uniform vec3 uEye;
  uniform float uFlip;
  uniform sampler2D uFaces;
  ${ROOM_LIGHT}
  ${LAMP_SHADOW}
  float hash(float x) { return fract(sin(x * 91.17) * 43758.5453); }
  float cell(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float cloud(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(cell(i), cell(i + vec2(1, 0)), f.x), mix(cell(i + vec2(0, 1)), cell(i + vec2(1, 1)), f.x), f.y);
  }
  const float REEDS = 84.0;

  void main() {
    vec3 eye = vec3(uEye.x, uEye.y * uFlip, uEye.z);
    vec3 v = normalize(eye - vPlace);
    float chance = vShape.z;
    float r = length(vLocal.xz) * 2.0;
    vec3 n = normalize(vNormal);
    float rough = 0.17 + 0.11 * hash(chance + 3.0);
    // No coin lies quite flat, so each catches the light at its own moment
    vec2 lean = 0.085 * (vec2(hash(chance + 21.0), hash(chance + 27.0)) - 0.5);
    float dirt = 0.0;
    float worn = 0.55 + 0.45 * hash(chance + 7.0);

    bool face = abs(vFlat.y) > 0.9;
    if (face) {
      float up = sign(vFlat.y);
      // Which side lies upwards is decided by chance, except for the coin that is tossed
      float side = up * (vShape.y > 1.5 ? 1.0 : (hash(chance + 1.0) < 0.5 ? 1.0 : -1.0));
      vec2 q = vec2(vLocal.x * up, vLocal.z);
      vec2 uv = vec2((q.x + 0.5) * 0.5 + (side > 0.0 ? 0.0 : 0.5), q.y + 0.5);
      vec4 art = texture2D(uFaces, uv);
      vec2 slope = (art.rg * 2.0 - 1.0) * worn * 1.15;
      n = normalize(up * vAxisY + (slope.x * up) * vAxisX + slope.y * vAxisZ);
      // Dark stays where a thumb does not reach
      dirt = (1.0 - smoothstep(0.05, 0.42, art.b)) * 0.42 * smoothstep(0.0, 0.1, art.b + 0.05) + 0.22 * smoothstep(0.80, 0.885, r) * (1.0 - smoothstep(0.885, 0.90, r));
      rough += 0.10 * (1.0 - art.b) - 0.05 * art.a;
      n = normalize(n + 0.10 * art.a * (vAxisX - vAxisZ));
      // Handled for years: clean and bright in some places, dull in others
      float age = 0.6 * cloud(vLocal.xz * 4.0 + chance * 90.0) + 0.4 * cloud(vLocal.xz * 11.0 - chance * 50.0);
      dirt += 0.16 * smoothstep(0.5, 0.85, age);
      rough += 0.16 * (age - 0.5);
      n = normalize(n + 0.05 * (age - 0.5) * vAxisX + 0.05 * (cloud(vLocal.xz * 5.0 + 31.0 * chance) - 0.5) * vAxisZ);
    } else if (abs(vFlat.y) < 0.5) {
      // The milled edge. Where the reeds are finer than a pixel they turn into a wider, softer shine.
      float around = atan(vLocal.z, vLocal.x) * REEDS;
      float per = REEDS * 2.0 * length(fwidth(vLocal.xz));
      float clear = 1.0 - smoothstep(0.7, 2.6, per);
      float reed = cos(around);
      vec3 out1 = normalize(vLocal.x * vAxisX + vLocal.z * vAxisZ);
      vec3 along = cross(vAxisY, out1);
      float deep = 0.62 * (0.6 + 0.4 * worn);
      n = normalize(n + along * deep * reed * clear);
      rough = sqrt(rough * rough + 0.10 * deep * deep * (1.0 - clear));
      dirt = 0.22 * clear * smoothstep(0.1, -0.9, sin(around));
    }
    n = normalize(n + lean.x * vAxisX + lean.y * vAxisZ);
    // The dark line between one coin and the next, again never thinner than a pixel
    float edge = 0.5 - abs(vLocal.y);
    float per = max(fwidth(vLocal.y), 1e-4);
    float line = smoothstep(0.46, 1.0, r);
    float groove = (1.0 - smoothstep(0.0, 0.16 + per, edge)) * line;
    float seen = 1.0 - smoothstep(0.25, 0.8, per);
    // Its upper side is polished by the light, and only the lower side is in the dark
    float under = smoothstep(0.30, -0.10, vLocal.y);
    dirt += mix(0.16, (0.30 + 0.45 * under) * groove, seen) * (face ? 0.0 : 1.0);

    // Bumps smaller than a pixel widen the shine, or it would glitter as you move
    vec3 dx = dFdx(n), dy = dFdy(n);
    rough = sqrt(rough * rough + min(0.22, 0.35 * (dot(dx, dx) + dot(dy, dy))));
    rough = clamp(rough, 0.13, 0.85);

    float tone = (hash(chance + 11.0) - 0.5) * mix(0.35, 1.0, seen);
    vec3 metal = vShape.y > 1.5 ? vec3(1.0, 0.44, 0.24)
      // A part of a coin is a little paler
      : mix(vec3(1.0, 0.60, 0.17), vec3(1.0, 0.71, 0.29), clamp(0.45 + tone + 0.5 * vShape.y, 0.0, 1.0));
    vec3 grime = vec3(0.19, 0.050, 0.010);
    vec3 f0 = mix(metal, grime, clamp(dirt, 0.0, 0.92));

    float nv = max(dot(n, v), 0.03);
    vec3 fresnel = f0 + (1.0 - f0) * pow(1.0 - nv, 5.0) * (1.0 - rough) * 0.6;

    // What a stack sees of the room: less near the table and less between other stacks
    vec2 way = vAway.xy;
    float outward = length(way) > 0.01 ? smoothstep(-0.7, 0.75, dot(normalize(way), n.xz) + max(n.y, 0.0)) : 1.0;
    float open = exp(-1.5 * vShape.w) * mix(0.22, 1.0, outward);
    open *= mix(0.42, 1.0, smoothstep(0.0, 1.5, vPlace.y + max(n.y, 0.0) * 1.2));

    vec3 lampTo = uLamp - vPlace;
    vec3 l = normalize(lampTo);
    float nl = dot(n, l);
    float lamp = lampPower(vPlace);
    float shade = nl > -0.1 && lamp > 0.001 ? lampSeen(vPlace, normalize(vNormal)) : 0.0;
    vec3 h = normalize(l + v);
    float a2 = pow(rough, 4.0), nh = max(dot(n, h), 0.0);
    float d = nh * nh * (a2 - 1.0) + 1.0;
    float shine = a2 / (3.1416 * d * d);
    float k = (rough + 1.0) * (rough + 1.0) / 8.0, nlc = max(nl, 0.0);
    float mask = 0.25 / ((nv * (1.0 - k) + k) * (nlc * (1.0 - k) + k));
    vec3 c = WARM * lamp * shade * nlc * fresnel * (min(shine * mask, 14.0) * 10.0 + 0.045);
    float pool = poolAt(vPlace);
    c += fresnel * roomLight(reflect(-v, n), rough) * open * pool;
    // Light that goes from gold to gold grows redder each time, so the gaps between stacks are deep and warm
    c += f0 * f0 * vec3(0.060, 0.034, 0.012) * pool * (0.35 + 0.65 * outward) * (0.45 + 0.55 * exp(-vPlace.y * 0.25));
    float picked = max(vAway.z, 0.0);
    c *= 1.0 + 0.45 * picked;
    c += f0 * 0.05 * picked;
    // Edges may glint. A whole face may not, or the relief on it would be lost.
    float peak = max(c.r, max(c.g, c.b));
    float most = face ? 0.75 : 2.2;
    float held = peak < 0.6 ? peak : 0.6 + most * (1.0 - exp(-(peak - 0.6) / most));
    c *= held / max(peak, 1e-3) * (1.0 + min(vAway.z, 0.0));
    gl_FragColor = vec4(max(c, 0.0), 1.0);
  }
`;

export const TABLE_VERTEX = /* glsl */ `
  varying vec3 vPlace;
  void main() { vPlace = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vPlace, 1.0); }
`;

/** Black lacquer: a clear mirror over something almost black, with fine wiping marks that catch the lamp */
export const TABLE_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec3 vPlace;
  uniform vec3 uEye;
  uniform sampler2D uMirror;
  uniform vec2 uCells;
  uniform vec4 uRing;     // round the pile you asked about: place, reach, strength
  ${ROOM_LIGHT}
  ${LAMP_SHADOW}
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  void main() {
    vec3 v = normalize(uEye - vPlace);
    vec3 l = normalize(uLamp - vPlace);
    float lamp = lampPower(vPlace);
    float shade = lampSeen(vPlace, vec3(0.0, 1.0, 0.0));
    float far = length(uEye - vPlace);
    float smear = noise(vPlace.xz * vec2(0.35, 1.3)) * 0.6 + noise(vPlace.xz * vec2(1.1, 4.1) + 7.0) * 0.4;
    float up = max(v.y, 0.0);
    float fresnel = 0.085 + 0.915 * pow(1.0 - up, 5.0);
    vec2 at = gl_FragCoord.xy / uCells;
    float px = 0.0011 + 0.0006 * smear;
    vec3 mirror = texture2D(uMirror, at).rgb * 0.36;
    for (int i = 0; i < 4; i++) {
      float s = i < 2 ? 1.0 : -1.0, m = i == 0 || i == 2 ? 1.0 : 2.2;
      mirror += texture2D(uMirror, at + s * m * px * vec2(0.6, 1.5)).rgb * 0.16;
    }
    vec2 q = normalize(-v.xz);
    float round = atan(uRig.x * q.x - uRig.y * q.y, -uRig.y * q.x - uRig.x * q.y);
    vec3 sky = vec3(0.007, 0.010, 0.022) + vec3(0.10, 0.062, 0.030) * hump(round + 0.10, 0.30) * poolAt(vPlace);
    // The mirror picture is black wherever no coin is
    float filled = smoothstep(0.0, 0.02, max(mirror.r, mirror.b));
    vec3 c = fresnel * (mirror * 1.7 + sky * (1.0 - filled));
    // The lamp on the wood under the lacquer, and its broad gleam on the wiping marks
    vec3 h = normalize(l + v);
    float gleam = pow(max(h.y, 0.0), 26.0);
    c += WARM * lamp * shade * (vec3(0.050, 0.027, 0.014) * l.y * (0.75 + 0.5 * smear) + 0.034 * gleam * (0.55 + 0.9 * smear));
    c += vec3(0.0016, 0.0026, 0.0066) * exp(-far * 0.02);
    float off = length(vPlace.xz - uRing.xy) - uRing.z;
    float wide = max(fwidth(off), 0.012);
    c *= litAt(vPlace) * (1.0 - smoothstep(16.0, 40.0, length(vPlace.xz)));
    c += uRing.w * vec3(1.0, 0.88, 0.66) * (0.75 * (1.0 - smoothstep(0.5 * wide, 1.7 * wide, abs(off))) + 0.07 * exp(-abs(off) * 5.0));
    gl_FragColor = vec4(c, 1.0);
  }
`;

/** Half size, with how far out of focus each place is kept beside its light */
export const HALF_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D uSharp;
  uniform highp sampler2D uDepth;
  uniform vec2 uRange;
  uniform vec2 uFocus;    // the distance that is sharp, and the width of the blur far behind it, in parts of the picture's height
  // Positive behind the sharp distance and negative in front of it
  float blurAt(vec2 uv) {
    float z = texture2D(uDepth, uv).r;
    float d = uRange.x * uRange.y / (uRange.y - z * (uRange.y - uRange.x));
    float c = 1.0 - uFocus.x / d;
    return uFocus.y * (c > 0.0 ? smoothstep(0.08, 0.62, c) : -smoothstep(0.10, 0.95, -c));
  }
  void main() {
    vec2 px = 1.0 / vec2(textureSize(uSharp, 0));
    vec3 sum = vec3(0.0);
    float least = 1.0;
    // Where a sharp edge crosses, all of it counts as sharp, or its rim would be smeared over what lies behind
    for (int i = 0; i < 4; i++) {
      vec2 s = vec2(i < 2 ? -1.0 : 1.0, i == 0 || i == 2 ? -1.0 : 1.0);
      sum += texture2D(uSharp, vUv + s * 0.5 * px).rgb;
      for (int k = 0; k < 3; k++) least = min(least, blurAt(vUv + s * (0.5 + 1.25 * float(k)) * px));
    }
    gl_FragColor = vec4(sum / 4.0, least);
  }
`;

/** Spreads the light of each place as wide as it is out of focus */
export const SOFT_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D uHalf;
  uniform vec2 uFocus;
  uniform float uAspect;
  uniform float uRows;
  void main() {
    vec4 here = texture2D(uHalf, vUv);
    vec3 sum = here.rgb;
    float all = 1.0, near = 0.0, room = 0.0;
    for (int i = 0; i < 72; i++) {
      float r = sqrt((float(i) + 0.5) / 72.0) * uFocus.y, a = float(i) * 2.39996;
      vec4 there = texture2D(uHalf, vUv + r * vec2(cos(a) / uAspect, sin(a)));
      // Light from there reaches here only if it is spread that wide. What is in front spreads over everything.
      float w = smoothstep(r * 0.75, r * 1.05 + 1e-5, there.a < 0.0 ? -there.a : min(there.a, max(here.a, 0.0) * 1.5));
      sum += there.rgb * w;
      all += w;
      if (there.a < 0.0) { near += w; room = max(room, -there.a); }
    }
    // How much of what is in front covers this place
    float cover = room > 0.0 ? near / max(72.0 * room * room / (uFocus.y * uFocus.y), 1.0) : 0.0;
    gl_FragColor = vec4(sum / all, max(abs(here.a), min(cover * 1.6, 1.0) * min(room, 2.4 / uRows)));
  }
`;

export const DEVELOP_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D uSharp;
  uniform sampler2D uSoft;
  uniform float uShow;
  uniform float uRows;
  void main() {
    vec4 soft = texture2D(uSoft, vUv);
    vec3 c = mix(texture2D(uSharp, vUv).rgb, soft.rgb, smoothstep(0.6, 2.2, soft.a * uRows));
    gl_FragColor = vec4(c * 1.16 * uShow, 1.0);
  }
`;

export const FLAT_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;
