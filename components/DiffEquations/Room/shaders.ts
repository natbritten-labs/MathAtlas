import { LIGHT_ROW } from './bank';
import { LEAF } from './beetle';

/**
 * This night is lit by the insects, one by one where they are near and clump by clump further off, and by a low moon behind
 * the bank. Light that has come through leaves on its way is greener, and the furthest is a deep blue-green. The whole world is drawn a second time, upside down, for the river.
 */
const COMMON = /* glsl */ `
  uniform float uTime;
  uniform float uAfter;   // what the eye still sees of the last flash
  uniform float uCrown;   // 0 in the close view, where the trees keep back, and 1 further off
  const vec3 GLOW = vec3(1.0, 0.75, 0.21);
  const vec3 MOON = vec3(0.30, 0.52, 0.95);
  const vec3 TO_MOON = vec3(-0.52, 0.72, 0.46); // the open sky over the leaf of the close view
  uniform vec3 uMoon; // towards the moon over the bank
  float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + 1.0), f.x), f.y);
  }
  float fbm(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { s += a * noise(p); p = p * 2.03 + 17.1; a *= 0.5; } return s; }
`;
const LIGHTS = /* glsl */ `
  uniform sampler2D uLights; // where each light is, and how bright
  vec4 light(float i) { int k = int(i + 0.5); return i < -0.5 ? vec4(0.0, -99.0, 0.0, 0.0) : texelFetch(uLights, ivec2(k % ${LIGHT_ROW}, k / ${LIGHT_ROW}), 0); }
`;

export const LEAF_VERTEX = /* glsl */ `
  attribute vec4 aPlace;
  attribute vec4 aTurn;
  attribute vec2 aKind;
  attribute vec3 aNear;
  attribute vec3 aFar;
  uniform float uSize;
  varying vec2 vAt;
  varying vec3 vFront;   // light of the nearest insects, of the clump, and of the whole tree
  varying float vThrough; // from behind the leaf
  varying float vMoon;
  varying vec3 vNormal2;
  varying vec3 vWay;     // towards most of the light
  varying vec3 vPlace;
  varying vec2 vKind;
  ${COMMON}${LIGHTS}
  vec3 turned(vec3 v) { return v + 2.0 * cross(aTurn.xyz, cross(aTurn.xyz, v) + aTurn.w * v); }
  void main() {
    vec3 q = position;
    q.z = abs(q.x) * 0.10 - 0.16 * q.y * q.y;
    vec3 n = normalize(vec3(-0.45 * sign(q.x) * step(0.01, abs(q.x)), 0.32 * q.y, 1.0));
    q.x *= 0.19;
    vec3 p = aPlace.xyz + turned(q) * aPlace.w * uSize;
    float breeze = sin(uTime * 0.7 + aPlace.x * 0.8 + aPlace.z) + 0.6 * sin(uTime * 1.9 + aPlace.x * 2.1 + aKind.x * 9.0);
    p += vec3(0.010, 0.004, 0.006) * breeze * (0.4 + q.y);
    n = turned(n);
    vec3 v = normalize(cameraPosition - p);
    if (dot(n, v) < 0.0) n = -n;
    float near = 0.0, front = 0.0, wide = 0.0, through = 0.0;
    float shade = 0.05 + 0.95 * aKind.y * aKind.y;
    vec3 way = vec3(0.0);
    for (int k = 0; k < 3; k++) {
      vec4 l = light(aNear[k]);
      vec3 d = l.xyz - p;
      float r2 = dot(d, d), c = dot(n, d) / sqrt(r2 + 1e-5), a = 0.0275 * l.w / (r2 + 0.014) * (0.25 + 0.75 * shade);
      near += a * max(0.0, c * 0.8 + 0.2);
      through += a * max(0.0, -c * 0.8 + 0.2);
      way += d / sqrt(r2 + 1e-5) * a;
    }
    for (int k = 0; k < 3; k++) {
      vec4 l = light(aFar[k]);
      vec3 d = l.xyz - p;
      float r2 = dot(d, d);
      // The light of a clump comes from all over it, so its leaves are lit from outside as well as from within
      vec3 to = k == 0 ? normalize(vec3(-d.x, 0.5 - d.y, 0.8 - d.z)) : d / sqrt(r2);
      float c = dot(n, to), a = (k == 2 ? 0.0012 : 0.0230) * l.w / (r2 * (k == 2 ? 0.5 : 1.0) + (k == 2 ? 14.0 : 1.5)) * shade;
      if (k == 2) wide += a; else front += a * (0.05 + 0.95 * max(0.0, c));
      through += a * 0.35 * max(0.0, -c);
      way += to * a * 0.4;
    }
    vFront = vec3(near, front + uAfter * 0.003 * shade, wide);
    vThrough = through;
    // The moonlit sky from above, and the moon itself along the edges
    vMoon = aKind.y * aKind.y * (0.10 + 0.55 * max(0.0, n.y) + 0.75 * max(0.0, dot(n, uMoon)) + 0.45 * max(0.0, dot(-n, uMoon)));
    vNormal2 = n; vWay = way; vPlace = p; vAt = vec2(position.x, position.y); vKind = aKind;
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
  }
`;
export const LEAF_FRAGMENT = /* glsl */ `
  varying vec2 vAt;
  varying vec3 vFront;
  varying float vThrough;
  varying float vMoon;
  varying vec3 vNormal2;
  varying vec3 vWay;
  varying vec3 vPlace;
  varying vec2 vKind;
  ${COMMON}
  void main() {
    vec3 n = normalize(vNormal2), v = normalize(cameraPosition - vPlace);
    float rib = smoothstep(0.10, 0.02, abs(vAt.x)) * smoothstep(1.0, 0.4, vAt.y);
    float vein = 0.86 + 0.14 * sin((vAt.y - abs(vAt.x) * 0.28) * 46.0);
    // Close to a light a leaf is gold or pale lime, further off it is green, and in the depth of the crown blue-green
    vec3 green = mix(vec3(0.012, 0.270, 0.075), vec3(0.055, 0.400, 0.060), vKind.x);
    vec3 bright = mix(green * 1.5, mix(vec3(1.18, 0.57, 0.055), vec3(0.88, 0.76, 0.110), smoothstep(0.50, 1.0, vKind.x)), smoothstep(0.03, 0.42, vFront.x));
    vec3 c = bright * vFront.x * (vein + 0.5 * rib) + green * vFront.y * (vein + 0.7 * rib) + vec3(0.004, 0.150, 0.125) * vFront.z;
    c += vec3(1.00, 0.69, 0.07) * vThrough * (0.9 - 0.45 * rib) * 0.75;
    vec3 way = normalize(vWay + 1e-5);
    c += GLOW * (vFront.x + 0.6 * vFront.y) * 0.55 * pow(max(0.0, dot(n, normalize(way + v))), 22.0);
    c += vec3(0.27, 0.56, 0.98) * vMoon * 0.080 * (0.7 + 0.6 * vKind.x);
    c += vec3(0.62, 0.82, 1.0) * 0.16 * vKind.y * vKind.y * vKind.y * smoothstep(-6.0, -3.0, vPlace.z) * pow(max(0.0, dot(n, normalize(uMoon + v))), 30.0);
    c *= uCrown;
    gl_FragColor = vec4(min(c, vec3(4.0)), 1.0);
  }
`;

export const WOOD_VERTEX = /* glsl */ `
  attribute vec3 aAlong;
  attribute vec2 aFrom;
  uniform float uFirst; // where the clumps begin among the lights, and the trees
  uniform float uTrees;
  varying vec3 vLit;
  varying vec3 vPlace;
  varying vec3 vNormal2;
  varying vec3 vAlong;
  varying vec3 vWay;
  ${COMMON}${LIGHTS}
  void main() {
    vec3 p = position, n = normal;
    float sum = 0.0;
    vec3 way = vec3(0.0);
    bool all = aFrom.y > 100.0;
    float from = all ? uTrees : uFirst + aFrom.x;
    int count = all ? 9 : int(aFrom.y);
    for (int k = 0; k < count; k++) {
      vec4 l = light(from + float(k));
      vec3 d = l.xyz - p;
      float r2 = dot(d, d);
      float a = (all ? 0.0190 : 0.0150) * l.w / (r2 + 1.6) * pow(max(0.0, 0.12 + 0.88 * dot(n, d) / sqrt(r2)), 1.4);
      sum += a;
      way += d * a / sqrt(r2);
    }
    vLit = (GLOW * (sum + uAfter * 0.004) + MOON * (0.030 * max(0.0, n.y) + 0.10 * max(0.0, dot(n, uMoon)))) * uCrown;
    vPlace = p; vNormal2 = n; vAlong = aAlong; vWay = way;
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
  }
`;
export const WOOD_FRAGMENT = /* glsl */ `
  varying vec3 vLit;
  varying vec3 vPlace;
  varying vec3 vNormal2;
  varying vec3 vAlong;
  varying vec3 vWay;
  ${COMMON}
  void main() {
    vec3 n = normalize(vNormal2), v = normalize(cameraPosition - vPlace);
    vec3 skin;
    float wet;
    if (vAlong.z > 5.0) { // the mud
      float g = fbm(vPlace.xz * vec2(1.6, 3.0));
      n = normalize(n + vec3(noise(vPlace.xz * 7.0) - 0.5, 0.0, noise(vPlace.xz * 7.0 + 9.0) - 0.5) * 0.7);
      skin = vec3(0.075, 0.055, 0.034) * (0.4 + g);
      wet = 0.6 * smoothstep(0.35, 0.65, g);
    } else {
      float ring = noise(vec2(vAlong.x * 9.0, vAlong.y * 2.2)) * 0.6 + noise(vec2(vAlong.x * 26.0, vAlong.y * 7.0)) * 0.4;
      skin = mix(vec3(0.13, 0.085, 0.055), vec3(0.46, 0.34, 0.22), ring * ring * 1.3);
      // The tide leaves the feet of the roots dark and wet
      float tide = smoothstep(0.75, 0.30, vPlace.y + 0.25 * ring);
      skin *= 1.0 - 0.62 * tide;
      wet = 0.15 + 0.75 * tide;
    }
    vec3 c = skin * vLit * 1.25;
    c += vLit * wet * pow(max(0.0, dot(n, normalize(normalize(vWay + 1e-5) + v))), 26.0);
    c += MOON * uCrown * 0.16 * wet * pow(max(0.0, dot(n, normalize(uMoon + v))), 20.0);
    gl_FragColor = vec4(clamp(c, 0.0, 0.7), 1.0);
  }
`;

/** The insects from afar: a spark and a halo, or a soft disc when the eye is on something nearer */
export const FLY_VERTEX = /* glsl */ `
  attribute vec2 aFly; // its number, and a number of its own
  uniform float uRows;    // drawing buffer pixels up the screen
  uniform float uLens;    // one over the tangent of half the angle of view
  uniform float uFocus;   // one over the distance that is sharp
  uniform float uSharp;   // pixels of the buffer for one of the screen
  uniform float uShow;
  varying float vBright;
  varying float vBlur;
  varying float vSize;
  varying vec3 vColour;
  ${LIGHTS}
  void main() {
    vec4 l = light(aFly.x);
    vec4 q = viewMatrix * vec4(l.xyz, 1.0);
    float far = -q.z;
    gl_Position = projectionMatrix * q;
    float blur = 0.0009 * abs(uFocus - 1.0 / max(far, 0.01)) * uRows * uLens;
    vBlur = smoothstep(4.0, 14.0, blur / uSharp);
    float size = max(mix(17.0 * uSharp, blur, vBlur), min(0.16 * uRows * uLens / far, 60.0 * uSharp));
    vSize = size / uSharp;
    vBright = l.w * uShow;
    // Of those far out of focus only some are shown, and none behind the title
    vBright *= mix(1.0, step(0.45, fract(aFly.x * 0.618034)) * smoothstep(0.72, 0.42, gl_Position.y / gl_Position.w), vBlur);
    if (vBright < 0.004 || aFly.x < 1.5) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    vColour = mix(vec3(0.92, 1.0, 0.26), vec3(1.0, 0.68, 0.17), aFly.y);
    gl_PointSize = size;
  }
`;
export const FLY_FRAGMENT = /* glsl */ `
  varying float vBright;
  varying float vBlur;
  varying float vSize;
  varying vec3 vColour;
  void main() {
    float r = length(gl_PointCoord - 0.5) * 2.0;
    if (r > 1.0) discard;
    float px = r * vSize * 0.5; // screen pixels from the middle
    float edge = (1.0 - r) * (1.0 - r);
    vec3 spark = vColour * (0.105 * exp(-px * 0.62) + 0.016 * exp(-px * 0.25)) * edge + mix(vColour, vec3(1.0, 0.94, 0.62), 0.55) * 2.3 * exp(-px * px * 1.25);
    vec3 disc = vColour * (0.15 + 0.11 * smoothstep(0.70, 0.93, r)) * smoothstep(1.0, 0.94, r);
    gl_FragColor = vec4(mix(spark, disc, vBlur) * vBright, 1.0);
  }
`;

export const SKY_VERTEX = /* glsl */ `
  varying vec3 vFar;
  uniform mat4 uUnproject;
  void main() {
    vec4 far = uUnproject * vec4(position.xy, 1.0, 1.0);
    vFar = far.xyz / far.w;
    gl_Position = vec4(position.xy, 1.0, 1.0);
  }
`;
export const SKY_FRAGMENT = /* glsl */ `
  varying vec3 vFar;
  uniform float uFlash;
  uniform float uNear; // 1 in the close view
  ${COMMON}
  void main() {
    vec3 d = normalize(vFar);
    float up = max(d.y, 0.0);
    vec3 c = mix(vec3(0.0012, 0.0052, 0.0105), vec3(0.0004, 0.0014, 0.0048), smoothstep(0.0, 0.42, up));
    c += vec3(0.0008, 0.0040, 0.0052) * exp(-up * 9.0);
    // Stars, each in its own cell of the sky
    vec2 q = vec2(atan(d.x, -d.z), asin(clamp(d.y, -1.0, 1.0)));
    for (int k = 0; k < 2; k++) {
      vec2 s = q * (k == 0 ? 58.0 : 104.0) + float(k) * 7.7, cell = floor(s), f = fract(s) - 0.5;
      float r = hash(cell), big = hash(cell + 31.0);
      if (r > 0.87) {
        vec2 at = (vec2(hash(cell + 5.0), hash(cell + 11.0)) - 0.5) * 0.7;
        float px = length((f - at) / max(fwidth(s), vec2(1e-4)));
        float twinkle = 0.8 + 0.2 * sin(uTime * (1.0 + 2.0 * big) + r * 90.0);
        c += mix(vec3(0.65, 0.8, 1.0), vec3(1.0, 0.86, 0.66), big) * exp(-px * px * 0.9) * (0.04 + 0.60 * pow(big, 6.0)) * twinkle * smoothstep(0.02, 0.22, up);
      }
    }
    // A low moon, and thin cloud that it shines through
    float off = acos(clamp(dot(d, uMoon), -1.0, 1.0));
    vec2 m = vec2(q.x - atan(uMoon.x, -uMoon.z), q.y - asin(uMoon.y));
    float drift = uTime * 0.0035;
    float cloud = smoothstep(0.42, 0.78, fbm(vec2(q.x * 3.2 + drift, q.y * 15.0 + 0.5 * sin(q.x * 3.0))) + 0.18 * exp(-m.y * m.y * 60.0));
    cloud *= 0.55 + 0.45 * fbm(vec2(q.x * 9.0 + drift * 2.0, q.y * 34.0));
    float disc = smoothstep(0.0150, 0.0138, off);
    float seas = 0.70 + 0.42 * smoothstep(0.30, 0.62, fbm(m * 150.0 + 3.0));
    c *= 1.0 - 0.55 * cloud;
    c += vec3(0.115, 0.170, 0.215) * cloud * (0.075 + 0.95 * exp(-off * 7.5)) * smoothstep(0.62, 0.16, up);
    c += vec3(0.055, 0.080, 0.100) * exp(-off * 11.0) + vec3(0.32, 0.33, 0.30) * exp(-off * 62.0) * 0.55;
    c = mix(c, vec3(1.05, 0.97, 0.80) * seas * (1.0 - 0.52 * cloud), disc);
    // Woods far down the river
    float a = q.x * 24.0;
    float wood = 0.018 + 0.016 * noise(vec2(a * 0.35, 1.0)) + 0.010 * noise(vec2(a * 1.4, 4.0)) + 0.006 * noise(vec2(a * 6.0, 8.0));
    float slope = d.y / length(d.xz);
    c = mix(c, vec3(0.0014, 0.0032, 0.0052) + GLOW * vec3(0.4, 0.6, 0.3) * 0.004 * uFlash, smoothstep(wood + 0.002, wood - 0.002, slope));
    // Behind the leaf of the close view the same moonlit wood is far out of focus
    float gap_ = fbm(q * vec2(5.0, 7.0) + 4.0) + 0.35 * noise(q * vec2(13.0, 15.0));
    vec3 soft = mix(vec3(0.0012, 0.0050, 0.0080), vec3(0.0150, 0.0400, 0.0580), smoothstep(0.42, 0.95, gap_)) * smoothstep(0.10, -0.16, d.y);
    gl_FragColor = vec4(c * uCrown + soft * uNear, 1.0);
  }
`;

export const RIVER_VERTEX = /* glsl */ `
  varying vec3 vPlace;
  void main() { vPlace = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }
`;
export const RIVER_FRAGMENT = /* glsl */ `
  varying vec3 vPlace;
  uniform sampler2D uMirrored; // the world upside down, as seen from here
  uniform vec2 uPixels;
  uniform float uLens;
  uniform float uFlash;
  uniform vec4 uRings[5]; // where something touched the water, when, and how strongly
  ${COMMON}
  vec2 slopeAt(vec2 p) {
    float e = 0.02;
    #define HIGH(q) (noise((q) * vec2(1.0, 2.3) + vec2(uTime * 0.16, uTime * 0.05)) + 0.5 * noise((q) * vec2(2.3, 5.1) - vec2(uTime * 0.21, 0.0)) + 0.22 * noise((q) * vec2(6.0, 11.0) + uTime * 0.3))
    float h = HIGH(p);
    return vec2(HIGH(p + vec2(e, 0.0)) - h, HIGH(p + vec2(0.0, e)) - h) / e;
  }
  void main() {
    vec2 at = gl_FragCoord.xy / uPixels;
    vec3 d = vPlace - cameraPosition;
    float far = length(d);
    d /= far;
    float patch_ = smoothstep(0.32, 0.72, noise(vPlace.xz * vec2(0.09, 0.22) + uTime * 0.012));
    vec2 slope = slopeAt(vPlace.xz) * mix(0.0032, 0.0095, patch_) * smoothstep(90.0, 8.0, far);
    float crest = 0.0;
    for (int k = 0; k < 5; k++) {
      vec4 ring = uRings[k];
      float age = uTime - ring.z;
      if (ring.w <= 0.0 || age < 0.0 || age > 8.0) continue;
      vec2 v = vPlace.xz - ring.xy;
      float r = length(v), front = age * 0.62;
      float wave = sin((r - front) * 15.0) * exp(-pow((r - front * 0.72) / (0.10 + front * 0.30), 2.0)) * exp(-age * 0.42) * smoothstep(0.0, 0.2, age) * ring.w;
      slope += v / max(r, 1e-3) * wave * 0.075;
      crest += abs(wave);
    }
    // Every small facet of the water shows another height of the bank, which draws each light out into a long streak
    float rough = mix(0.008, 0.022, patch_) * mix(1.0, 0.40, smoothstep(14.0, 30.0, far));
    vec3 sum = vec3(0.0);
    float all = 0.0, jitter = hash(gl_FragCoord.xy) - 0.5;
    for (int k = -7; k <= 7; k++) {
      float t = (float(k) + 0.7 * jitter) / 7.0;
      float w = exp(-t * t * 2.2);
      vec2 s = slope + vec2(0.0, t * rough);
      vec2 u = at + vec2(s.x * 0.35 * uPixels.y / uPixels.x, -s.y * 2.0) * uLens * 0.5;
      sum += textureLod(uMirrored, vec2(clamp(u.x, 0.002, 0.998), clamp(u.y, 0.002, 0.998)), 1.6).rgb * w; // a little blurred, or each spark becomes grain
      all += w;
    }
    vec3 c = sum / all;
    float grazing = 1.0 - max(0.0, -d.y);
    c *= (1.0 + 0.25 * pow(grazing, 5.0)) * mix(vec3(1.0), vec3(1.42, 1.06, 0.60), smoothstep(0.0, 0.06, c.r - 0.9 * c.b)); // the brown water of a mangrove river warms the gold
    c += vec3(0.0004, 0.0011, 0.0019);
    // Silver, where a facet is tilted just so that it shows the moon
    vec3 half_ = normalize(uMoon - d);
    vec2 need = half_.xz / half_.y;
    vec2 facet = vec2(noise(vPlace.xz * vec2(1.6, 7.0) + vec2(uTime * 0.5, 0.0)), noise(vPlace.xz * vec2(2.1, 9.0) - vec2(uTime * 0.4, 3.0))) - 0.5;
    float miss = length((need + facet * vec2(0.05, 0.16) + slope * 5.0) / vec2(0.022, 0.075));
    c += vec3(0.60, 0.80, 1.0) * 0.34 * exp(-miss * miss);
    c += GLOW * crest * 0.004 * uFlash;
    gl_FragColor = vec4(c * uCrown, 1.0);
  }
`;

export const MIST_VERTEX = /* glsl */ `
  varying vec3 vPlace;
  void main() { vPlace = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }
`;
export const MIST_FRAGMENT = /* glsl */ `
  varying vec3 vPlace;
  uniform float uFlash;
  ${COMMON}
  void main() {
    float drift = fbm(vec2(vPlace.x * 0.16 + uTime * 0.022 + vPlace.z, vPlace.y * 1.1 - uTime * 0.01));
    float high = vPlace.y - (vPlace.z < -1.0 ? 0.55 : 0.0); // the furthest veil lies on the bank
    float a = exp(-max(high, 0.0) * 1.5) * smoothstep(0.0, 0.55, high) * smoothstep(0.34, 0.74, drift);
    float near = exp(-pow((vPlace.x - 2.0) / 15.0, 2.0));
    vec3 c = vec3(0.0085, 0.0160, 0.0250) + GLOW * vec3(1.0, 0.95, 0.8) * 0.062 * uFlash * uFlash * near;
    gl_FragColor = vec4(c * a * uCrown, a * 0.35 * uCrown);
  }
`;

// ---------------------------------------------------------------------------
// The close view, in millimetres
// ---------------------------------------------------------------------------

const CLOSE = /* glsl */ `
  uniform vec4 uLamp[2];  // the two lanterns: where, and how bright
  uniform vec3 uEye;      // in millimetres
  uniform float uSeen;
  /** Light of the lanterns on a surface, and the gloss it makes */
  vec3 lamps(vec3 p, vec3 n, vec3 v, float wrap, float shine, float gloss) {
    vec3 c = vec3(0.0);
    for (int k = 0; k < 2; k++) {
      vec3 d = uLamp[k].xyz - p;
      float r2 = dot(d, d);
      vec3 l = d / sqrt(r2);
      c.x += uLamp[k].w * max(0.0, (dot(n, l) + wrap) / (1.0 + wrap)) * 7.0 / (r2 + 1.2);
      c.y += uLamp[k].w * pow(max(0.0, dot(n, normalize(l + v))), shine) * gloss * 9.0 / (r2 + 9.0);
      c.z += uLamp[k].w * max(0.0, -dot(n, l)) * 7.0 / (r2 + 2.2);
    }
    return c;
  }
`;
export const CLOSE_VERTEX = /* glsl */ `
  attribute vec2 aAt;
  attribute float aPart;
  varying vec3 vPlace;
  varying vec3 vBody; // before the insect is turned and set down
  varying vec3 vNormal2;
  varying vec2 vAt;
  varying float vPart;
  uniform mat4 uSet;
  uniform float uLive; // 0 for the leaf, and a number of its own for each insect
  uniform float uTime;
  void main() {
    vec3 q = position;
    if (uLive > 0.5) {
      // It breathes and shifts its weight over feet that stay where they are, feels about, and now and then sets one foot again
      float t = uTime + uLive * 5.3, off = smoothstep(0.06, 0.62, q.y);
      q.y += off * (0.022 * q.y * sin(t * 2.4) + 0.030 * sin(t * 1.1));
      q.x += off * (0.13 * sin(t * 0.55) + 0.04 * sin(t * 1.7));
      float side = sign(q.z);
      if (abs(aPart - 7.0) < 0.5) {
        float bend = aAt.x * aAt.x;
        q += bend * vec3(0.30 * sin(t * 1.1 + side), 0.62 * sin(t * 1.45 + side * 1.4), 0.45 * sin(t * 0.9 + side * 0.8));
      } else if (aPart > 4.02 && aPart < 4.5) {
        float turn = fract(t * 0.13 - floor((aPart - 4.0) * 20.0 + 0.5) * 0.17) / 0.085;
        if (turn < 1.0) q += sin(3.14159 * turn) * vec3(0.22, 0.30, 0.0) * smoothstep(0.7, 2.0, abs(q.z));
      }
    }
    vec4 p = uSet * vec4(q, 1.0);
    vPlace = p.xyz; vBody = position; vAt = aAt; vPart = aPart;
    vNormal2 = mat3(uSet) * normal;
    gl_Position = projectionMatrix * modelViewMatrix * p;
  }
`;
export const BEETLE_FRAGMENT = /* glsl */ `
  varying vec3 vPlace;
  varying vec3 vBody;
  varying vec3 vNormal2;
  varying vec2 vAt;
  varying float vPart;
  uniform float uOwn; // how bright its own lantern is
  uniform vec2 uBodyWay; // the way it faces
  ${COMMON}${CLOSE}
  void main() {
    vec3 n = normalize(vNormal2), v = normalize(uEye - vPlace);
    if (dot(n, v) < 0.0) n = -n;
    vec3 skin = vec3(0.0), glow = vec3(0.0);
    float gloss = 0.35, shine = 30.0;
    if (vPart < 0.5) { // wing cases: tawny with dark tips, finely pitted, with three fine ribs and a pale rim
      float across = vAt.y;
      vec2 g = vec2(vBody.x * 9.0, across * 16.0);
      float pits = noise(g * 1.9), hairs = noise(vec2(vBody.x * 5.0, across * 60.0));
      float to = min(min(abs(across - 0.24), abs(across - 0.46)), abs(across - 0.68));
      float rib = smoothstep(0.030, 0.0, to);
      vec3 out_ = vec3(-uBodyWay.y, 0.0, uBodyWay.x) * sign(vBody.z);
      float lean = across < 0.24 ? 1.0 : across < 0.46 ? sign(across - 0.35) : across < 0.68 ? sign(across - 0.57) : -1.0;
      n = normalize(n + 0.34 * smoothstep(0.80, 0.55, across) * vec3(noise(g * 1.9 + 3.0) - 0.5, 0.0, noise(g * 1.9 + 8.0) - 0.5) - out_ * lean * 0.30 * smoothstep(0.045, 0.012, to));
      skin = mix(vec3(0.25, 0.105, 0.030), vec3(0.46, 0.225, 0.065), hairs * 0.7 + 0.3 * pits) * (1.0 + 0.45 * rib);
      skin = mix(skin, vec3(0.030, 0.020, 0.018), smoothstep(0.74, 0.90, vAt.x + 0.05 * hairs));
      float rim = max(smoothstep(0.85, 0.93, across), 0.75 * smoothstep(0.055, 0.02, across));
      skin = mix(skin, vec3(0.80, 0.56, 0.24), rim * (1.0 - 0.8 * smoothstep(0.80, 0.92, vAt.x)));
      skin *= 0.35 + 0.65 * smoothstep(0.0, 0.022, across);
      // The lantern shines through them from below
      glow = vec3(1.0, 0.36, 0.045) * uOwn * 0.40 * exp(-pow((vBody.x + 2.9) / 0.9, 2.0)) * (0.5 + 0.7 * across) * (0.55 + 0.8 * pits) * (1.0 - 0.45 * rib);
      gloss = 0.55; shine = 38.0;
    } else if (vPart < 1.5) { // the shield, with a clear rim that light passes through
      float pits = noise(vBody.xz * 13.0), rimmed = smoothstep(0.80, 0.93, vAt.x);
      float mid = exp(-pow(vBody.z / 0.42, 2.0)) * smoothstep(1.0, 0.55, vAt.x);
      n = normalize(n + 0.30 * (1.0 - rimmed) * vec3(pits - 0.5, 0.0, noise(vBody.xz * 13.0 + 5.0) - 0.5));
      skin = mix(vec3(0.78, 0.30, 0.055), vec3(0.24, 0.045, 0.015), mid * 0.9) * (0.75 + 0.45 * pits);
      skin = mix(skin, vec3(0.95, 0.66, 0.27), rimmed * 0.85);
      gloss = 0.6; shine = 44.0;
    } else if (vPart < 2.5) { skin = vec3(0.035, 0.022, 0.018); gloss = 0.5; }
    else if (vPart < 3.5) { // eyes, with their many small faces
      vec2 g = vAt * vec2(46.0, 84.0);
      g.x += 0.5 * mod(floor(g.y), 2.0);
      vec2 f = fract(g) - 0.5;
      n = normalize(n + 0.13 * vec3(f.x, 0.0, f.y));
      skin = vec3(0.010, 0.007, 0.010); gloss = 2.6; shine = 90.0;
    } else if (vPart < 4.5) { skin = mix(vec3(0.075, 0.038, 0.020), vec3(0.20, 0.105, 0.045), noise(vBody.xz * 16.0)); gloss = 0.7; }
    else if (vPart < 5.5) { skin = vec3(0.13, 0.062, 0.030); gloss = 0.35; }
    else if (vPart < 6.5) { // the lantern: a layer of glowing cells under a clear skin, thickest in the middle of each plate
      float ring = fract(vAt.x * 7.0), seam = smoothstep(0.0, 0.17, ring) * smoothstep(1.0, 0.86, ring);
      float cells = 0.62 + 0.55 * noise(vec2(vAt.x * 150.0, vAt.y * 74.0)) + 0.22 * (noise(vec2(vAt.x * 40.0, vAt.y * 20.0)) - 0.5);
      float deep = pow(abs(dot(n, v)), 0.75), below = 0.5 - 0.5 * cos(vAt.y * 6.2832);
      float b = (0.10 + 0.90 * seam) * (0.30 + 0.70 * deep) * (0.55 + 0.45 * below) * cells;
      skin = mix(vec3(0.07, 0.055, 0.03), vec3(0.20, 0.195, 0.12), seam) * (0.75 + 0.3 * cells); // little of its own light falls on it from outside
      n = normalize(n + 0.10 * vec3(noise(vAt * vec2(90.0, 12.0)) - 0.5));
      vec3 hue = mix(vec3(0.16, 0.42, 0.010), vec3(0.62, 1.0, 0.085), smoothstep(0.02, 0.45, b));
      glow = mix(hue, vec3(1.0, 1.0, 0.36), smoothstep(0.42, 0.95, b)) * b * (1.75 * uOwn + 0.022);
      gloss = 0.9; shine = 60.0;
    } else if (vPart < 7.5) { skin = vec3(0.080, 0.045, 0.026); gloss = 0.4; }
    else { // short hairs, that catch the light from behind
      vec3 lit = lamps(vPlace, n, v, 1.0, 10.0, 0.4);
      vec3 c = vec3(0.90, 0.55, 0.20) * (GLOW * lit.x * 0.7 + MOON * 0.26) + vec3(1.0, 0.45, 0.06) * uOwn * 0.55 * exp(-pow((vBody.x + 3.1) / 0.8, 2.0));
      gl_FragColor = vec4(clamp(c, 0.0, 0.8) * uSeen * mix(0.35, 1.0, clamp(vAt.x, 0.0, 1.0)), 1.0);
      return;
    }
    vec3 lit = lamps(vPlace, n, v, 0.25, shine, gloss);
    float edge = pow(1.0 - abs(dot(n, v)), 4.0);
    vec3 c = skin * (GLOW * lit.x + MOON * (0.035 + 0.30 * max(0.0, dot(n, TO_MOON))));
    c += GLOW * lit.y * 0.55 + MOON * gloss * (0.42 * pow(max(0.0, dot(n, normalize(TO_MOON + v))), shine) + 0.05 * edge);
    gl_FragColor = vec4(min(c + glow, vec3(5.0)) * uSeen, 1.0);
  }
`;
export const HERO_LEAF_FRAGMENT = /* glsl */ `
  varying vec3 vPlace;
  varying vec3 vNormal2;
  varying vec2 vAt;
  uniform vec4 uBodies[2]; // where the insects stand, and which way they face
  ${COMMON}${CLOSE}
  /** Distance, in millimetres, to the nearest side vein. They leave the middle at a slant and bend towards the tip. */
  float sideVein(vec2 p, float side) {
    float gap = 5.2, a = abs(p.y - ${LEAF.middle.toFixed(1)});
    float s = p.x * -1.0 - a * 0.62 + a * a * 0.0125 + side * 1.9;
    float cell = s / gap + 0.25 * noise(vec2(floor(s / gap), side));
    return abs(fract(cell) - 0.5) * gap;
  }
  float veins(vec2 p, out float fine) {
    float side = sign(p.y - ${LEAF.middle.toFixed(1)}), a = abs(p.y - ${LEAF.middle.toFixed(1)});
    float mid = a - 0.52, branch = sideVein(p, side);
    // The net between them: the borders of scattered cells
    vec2 q = p * 1.35 + 0.5 * vec2(noise(p * 0.8), noise(p * 0.8 + 7.0)), i = floor(q);
    float d1 = 9.0, d2 = 9.0;
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
      vec2 g = i + vec2(x, y), o = g + 0.15 + 0.7 * vec2(hash(g), hash(g + 40.0)) - q;
      float d = dot(o, o);
      if (d < d1) { d2 = d1; d1 = d; } else d2 = min(d2, d);
    }
    fine = smoothstep(0.16, 0.03, sqrt(d2) - sqrt(d1));
    return max(smoothstep(0.35, -0.25, mid), 0.75 * smoothstep(0.30, 0.03, branch));
  }
  void main() {
    vec2 p = vPlace.xz;
    float fine, thick = veins(p, fine);
    // Bumps from the veins themselves
    float e = 0.10, f1, f2;
    float hx = veins(p + vec2(e, 0.0), f1), hz = veins(p + vec2(0.0, e), f2);
    vec3 n = normalize(vNormal2);
    if (n.y < 0.0) n = -n;
    n = normalize(n + 0.24 * vec3(hx - thick + 0.07 * (f1 - fine), 0.0, hz - thick + 0.07 * (f2 - fine)) / e * 0.30 + 0.05 * vec3(noise(p * 2.0) - 0.5, 0.0, noise(p * 2.0 + 5.0) - 0.5));
    vec3 v = normalize(uEye - vPlace);
    vec3 skin = mix(vec3(0.060, 0.170, 0.048), vec3(0.085, 0.215, 0.050), fbm(p * 0.22));
    skin = mix(skin, vec3(0.20, 0.34, 0.095), thick * 0.75);
    skin *= 1.0 - 0.26 * fine * (1.0 - thick);
    float rim = smoothstep(0.93, 1.0, abs(vAt.y));
    skin = mix(skin, vec3(0.34, 0.36, 0.10), rim * 0.7);
    float under = 1.0;
    for (int k = 0; k < 2; k++) {
      vec2 d = p - uBodies[k].xy, w = uBodies[k].zw;
      vec2 b = vec2(dot(d, w), dot(d, vec2(-w.y, w.x))) / vec2(3.6, 1.7);
      under *= 1.0 - 0.80 * exp(-dot(b, b) * 1.1);
    }
    vec3 lit = lamps(vPlace, n, v, 0.0, 46.0, 1.0);
    vec3 c = skin * (GLOW * lit.x * 3.2 + MOON * under * (0.026 + 0.22 * max(0.0, dot(n, TO_MOON))));
    c += GLOW * lit.y * 0.30 * (1.0 - 0.4 * thick);
    // Some of the light goes into the leaf and spreads there, and shows its veins from within
    for (int k = 0; k < 2; k++) {
      float r = length(vPlace - uLamp[k].xyz);
      c += mix(vec3(0.105, 0.34, 0.018) * (1.0 - 0.35 * fine), vec3(0.72, 0.86, 0.20), max(thick * 0.85, 0.30 * fine * smoothstep(9.0, 2.0, r))) * uLamp[k].w * (0.62 * exp(-r / 3.0) + 0.10 * exp(-r / 9.0));
    }
    // The waxy skin carries the sky, more so further off
    float edge = pow(1.0 - max(0.0, dot(n, v)), 4.0);
    c += MOON * under * (0.030 * edge + 0.16 * pow(max(0.0, dot(n, normalize(TO_MOON + v))), 40.0));
    // Out of focus towards its far end, it simply grows dim
    c *= smoothstep(-74.0, -26.0, p.x) * smoothstep(66.0, 26.0, p.x);
    gl_FragColor = vec4(min(c, vec3(4.0)) * uSeen, 1.0);
  }
`;
export const DROP_VERTEX = /* glsl */ `
  attribute vec4 aDrop; // where, and how large
  varying vec3 vPlace;
  varying vec3 vNormal2;
  varying vec4 vDrop;
  void main() {
    vec3 p = aDrop.xyz + position * vec3(1.0, 0.62, 1.0) * aDrop.w;
    vPlace = p; vDrop = aDrop;
    vNormal2 = normalize(position * vec3(1.0, 1.6, 1.0));
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;
export const DROP_FRAGMENT = /* glsl */ `
  varying vec3 vPlace;
  varying vec3 vNormal2;
  varying vec4 vDrop;
  ${COMMON}${CLOSE}
  void main() {
    vec3 n = normalize(vNormal2), v = normalize(uEye - vPlace);
    float edge = pow(1.0 - max(0.0, dot(n, v)), 3.0);
    // A drop is a lens: light that comes in on one side gathers on the leaf at the other
    vec3 c = vec3(0.0);
    vec2 in_ = (vPlace.xz - vDrop.xz) / vDrop.w;
    for (int k = 0; k < 2; k++) {
      vec3 d = uLamp[k].xyz - vDrop.xyz;
      float r2 = dot(d, d), a = uLamp[k].w * 7.0 / (r2 + 8.0);
      vec2 l = normalize(d.xz);
      c += vec3(0.42, 0.72, 0.10) * a * (0.10 + 1.6 * smoothstep(0.1, 0.95, dot(in_, -l)));
      c += vec3(1.0, 0.95, 0.6) * a * 9.0 * pow(max(0.0, dot(n, normalize(normalize(d) + v))), 150.0);
    }
    vec2 m = normalize(TO_MOON.xz);
    c += vec3(0.10, 0.24, 0.24) * (0.05 + 0.32 * smoothstep(0.2, 1.0, dot(in_, -m)));
    c += MOON * (0.16 * edge + 5.0 * pow(max(0.0, dot(n, normalize(TO_MOON + v))), 320.0));
    gl_FragColor = vec4(min(c, vec3(6.0)) * uSeen, 0.80 + 0.2 * edge);
  }
`;
