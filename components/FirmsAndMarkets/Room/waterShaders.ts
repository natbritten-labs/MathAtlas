import { PLAN, STRETCH } from './place';
import { COMMON } from './shaders';

const f = (n: number) => n.toFixed(4);
/** Half the width of the square of plan that the ripples are worked out on */
const POND = 6.1;

/** The springs, as they are at this moment */
const SPRINGS = /* glsl */ `
  uniform vec3 uJet[24]; // x, z, and the height of the jet
  uniform int uCount;
  const float MOUTH = ${f(PLAN.mouth)};
  const float BRIM = ${f(PLAN.brim)};
  const float G = 9.8;
  const float SPREAD = 0.36; // how fast the drops drift outwards, metres a second
`;
const POND_AT = /* glsl */ `vec2 pondAt(vec2 p) { return vec2(p.x / KX, p.y) / ${f(POND * 2)} + 0.5; }`;

const BOW = /* glsl */ `
  uniform vec4 uBow; // where red, green and blue light come back from round drops, and the middle of the second bow, in degrees from the shadow of your head
  vec3 bow(vec3 d) {
    float a = degrees(acos(clamp(dot(d, -uSun), -1.0, 1.0)));
    vec3 in_ = uBow.xyz - a;
    vec3 c = mix(exp(-in_ * in_ / 0.45), exp(-in_ / 0.9), step(0.0, in_));
    c = max(c - 0.42 * c.yzx * vec3(1.0, 0.25, 0.0) - 0.10 * vec3(0.0, c.r, c.g * 0.4), 0.0);
    float second = a - uBow.w;
    vec3 s = exp(-pow(vec3(second + 0.9, second, second - 0.9), vec3(2.0)) / 0.9) * 0.16;
    // Inside the bow every drop sends back a little white light
    return c * vec3(1.15, 0.95, 1.25) + s + 0.055 * smoothstep(0.5, 3.0, in_.z);
  }
`;
/** How white water takes the light */
const SPRAY_LIGHT = /* glsl */ `
  vec3 whiteWater(vec3 p, vec3 n) {
    vec3 d = normalize(p - cameraPosition);
    float ahead = pow(max(dot(d, uSun), 0.0), 5.0);
    float shade = sunAt(p);
    return skyLight(vec3(0.0, 0.6, 0.0)) * 0.62 + sunLight() * shade * (0.03 + 0.60 * max(0.0, 0.10 + 0.90 * dot(n, uSun)) + 0.32 * ahead);
  }
`;

/** A light wind across the terrace */
const WIND = /* glsl */ `
  /** How far the air has carried water that left the mouth so long ago. It never changes the height. */
  vec3 blown(float age, float own) { return vec3(0.30, 0.0, -0.10) * (0.75 + 0.35 * sin(uTime * 0.55 + own * 0.4)) * age * age * 0.5; }
`;
export const FLAT_VERTEX = /* glsl */ `
  varying vec2 vAt;
  void main() { vAt = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;
/** Ripples: height, the height before, and foam */
export const RIPPLE_FRAGMENT = /* glsl */ `
  ${COMMON}${SPRINGS}
  varying vec2 vAt;
  uniform sampler2D uPond;
  uniform vec2 uStep;
  uniform float uBeat;
  void main() {
    vec4 was = texture2D(uPond, vAt);
    float l = texture2D(uPond, vAt - vec2(uStep.x, 0.0)).r, r = texture2D(uPond, vAt + vec2(uStep.x, 0.0)).r;
    float b = texture2D(uPond, vAt - vec2(0.0, uStep.y)).r, t = texture2D(uPond, vAt + vec2(0.0, uStep.y)).r;
    vec2 plan = (vAt * 2.0 - 1.0) * ${f(POND)};
    float far = length(plan);
    float h = was.r + (was.r - was.g) * 0.992 + 0.27 * (l + r - 2.0 * was.r) + 0.48 * (b + t - 2.0 * was.r);
    h *= 0.9985;
    vec2 p = vec2(plan.x * KX, plan.y);
    float foam = 0.0;
    for (int i = 0; i < 24; i++) {
      if (i >= uCount) break;
      vec3 j = uJet[i];
      if (j.z < 0.02) continue;
      float d = length(p - j.xy);
      // Water comes down where it runs off the bowl, and further out from a tall jet
      float reach = 0.10 + SPREAD * 2.2 * sqrt(2.0 * j.z / G);
      float ring = exp(-pow((d - 0.58) / 0.07, 2.0)) + 0.8 * smoothstep(reach, reach * 0.55, d) * smoothstep(0.35, 0.6, reach);
      float hit = noise(p * 13.0 + vec2(uBeat * 7.3, uBeat * 3.1) + float(i));
      h += ring * (hit - 0.5) * 0.0025 * min(1.4, 0.5 + 0.4 * j.z);
      h += exp(-pow((d - 0.58) / 0.12, 2.0)) * 0.0016 * sin(uBeat * 0.16 + float(i) * 2.0);
      foam = max(foam, ring * (0.35 + 0.9 * noise(p * 9.0 + uBeat * 0.11)));
    }
    float blur = 0.25 * (texture2D(uPond, vAt + uStep * vec2(1.6, 0.4)).b + texture2D(uPond, vAt - uStep * vec2(1.6, 0.4)).b + texture2D(uPond, vAt + uStep * vec2(-0.4, 1.6)).b + texture2D(uPond, vAt - uStep * vec2(-0.4, 1.6)).b);
    foam = max(foam, mix(was.b, blur, 0.5) * 0.978);
    float in_ = smoothstep(5.96, 5.88, far);
    gl_FragColor = vec4(h * in_, was.r * in_, min(foam, 1.0), 1.0);
  }
`;

export const BASIN_VERTEX = /* glsl */ `
  uniform float uLevel;
  varying vec3 vPlace;
  void main() { vPlace = vec3(position.x, uLevel, position.z); gl_Position = projectionMatrix * viewMatrix * vec4(vPlace, 1.0); }
`;
export const BASIN_FRAGMENT = /* glsl */ `
  ${COMMON}${POND_AT}
  varying vec3 vPlace;
  uniform sampler2D uPond;
  uniform sampler2D uMirror;
  uniform vec2 uView;
  uniform vec2 uStep;
  void main() {
    if (uPass > 0.5) discard;
    vec3 p = vPlace, v = normalize(cameraPosition - p);
    float away = length(cameraPosition - p);
    vec2 at = pondAt(p.xz);
    vec4 here = texture2D(uPond, at);
    vec2 slope = vec2(texture2D(uPond, at + vec2(uStep.x, 0.0)).r - texture2D(uPond, at - vec2(uStep.x, 0.0)).r, texture2D(uPond, at + vec2(0.0, uStep.y)).r - texture2D(uPond, at - vec2(0.0, uStep.y)).r) / vec2(0.064, 0.048);
    float near = 1.0 - smoothstep(9.0, 30.0, away);
    vec2 w = p.xz * 5.0 + uTime * vec2(0.35, 0.22);
    slope += (vec2(noise(w) - noise(w + vec2(0.4, 0.0)), noise(w + 7.0) - noise(w + vec2(7.0, 7.4)))) * 0.05 * (0.4 + 0.6 * near);
    slope *= 1.25;
    slope += (vec2(noise(p.xz * 1.5 + uTime * 0.21), noise(p.xz * 1.5 + 31.0 - uTime * 0.17)) - 0.5) * 0.075;
    vec3 n = normalize(vec3(-slope.x, 1.0, -slope.y));
    float shade = sunAt(p);
    // The floor, seen through the water
    vec3 into = refract(-v, n, 0.752);
    float path = uLevel / max(-into.y, 0.2);
    vec3 floor_ = p + into * path;
    float out_ = length(vec2(floor_.x / KX, floor_.z));
    vec2 tile = floor_.xz * 1.5;
    vec2 edge = 0.5 - abs(fract(tile) - 0.5);
    vec3 bed = mix(vec3(0.24, 0.27, 0.15), vec3(0.50, 0.46, 0.30), fbm(floor_.xz * 1.7)) * (0.84 + 0.3 * hash(floor(tile.x) + 13.0 * floor(tile.y)));
    bed *= 0.55 + 0.45 * smoothstep(0.01, 0.05, min(edge.x, edge.y));
    vec2 k = floor_.xz * 1.9 + slope * 1.2;
    float net = 1.0 - abs(noise(k + uTime * vec2(0.22, 0.13)) + noise(k * 1.27 + 9.0 - uTime * vec2(0.15, 0.21)) - 1.0);
    net = pow(net, 9.0);
    vec3 light = skyLight(vec3(0.0, 1.0, 0.0)) * 0.8 + sunLight() * shade * (0.26 + 0.62 * net);
    vec3 c = bed * light * exp(-vec3(1.05, 0.30, 0.36) * (path + uLevel) * 0.72) * mix(1.0, 0.35, smoothstep(5.9, 6.4, out_));
    c += vec3(0.006, 0.040, 0.038) * (0.5 + 0.8 * shade) * (1.0 - exp(-path * 0.7));

    // What is mirrored, a little torn by the ripples
    float facing = max(dot(n, v), 0.0);
    float mirrored = 0.05 + 0.95 * pow(1.0 - facing, 3.0);
    vec2 on = gl_FragCoord.xy / uView + vec2(slope.x, slope.y * 1.4 + 0.25 * length(slope)) * vec2(0.24, 0.42) * min(1.0, 11.0 / away);
    vec3 seen = texture2D(uMirror, clamp(on, 0.002, 0.998)).rgb;
    c = mix(c, seen * vec3(0.90, 0.98, 1.02), clamp(mirrored, 0.0, 1.0));
    vec3 r = reflect(-v, n);
    c += sunLight() * shade * pow(max(dot(r, uSun), 0.0), 220.0) * 3.0;

    float foam = smoothstep(0.34, 0.85, here.b * (0.50 + 0.85 * noise(p.xz * 17.0 + slope * 3.0)) + 0.10 * here.b);
    c = mix(c, (skyLight(vec3(0.0, 1.0, 0.0)) + sunLight() * shade * 0.52) * 0.88, foam * 0.78);
    // A wet dark line along the wall
    c *= 1.0 - 0.35 * smoothstep(5.78, 5.92, length(vec2(p.x / KX, p.z)));
    gl_FragColor = vec4(air(c, p), 1.0);
  }
`;

/** Water running down the stair. `uRuns` is how much goes over the brim, and `uFoot` how far down it has come. */
export const STAIR_VERTEX = /* glsl */ `
  uniform float uRuns;
  uniform float uLevel;
  attribute vec3 aFace;
  varying vec3 vPlace;
  varying vec3 vNormal;
  varying vec3 vFace;
  void main() {
    vec3 p = position + normal * (0.012 + 0.008 * min(uRuns, 8.0));
    if (length(vec2(position.x / ${f(STRETCH)}, position.z)) < 6.2) p.y = max(p.y, uLevel + 0.004);
    vPlace = p; vNormal = normal; vFace = aFace;
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
  }
`;
export const STAIR_FRAGMENT = /* glsl */ `
  ${COMMON}${SPRAY_LIGHT}
  varying vec3 vPlace;
  varying vec3 vNormal;
  varying vec3 vFace;
  uniform float uRuns;
  uniform float uFoot;
  float tex(vec2 p) { return texture2D(uNoise, p / 256.0).r; }
  void main() {
    if (uPass > 0.5 || uRuns < 0.01) discard;
    vec3 p = vPlace, n = normalize(vNormal), v = normalize(cameraPosition - p);
    float across = vFace.x, along = vFace.y;
    float far = length(vec2(p.x / KX, p.z));
    float upright = smoothstep(0.80, 0.40, n.y);
    float on = (far - 6.59) / 0.84;
    // A step and the fall at its edge go together, and the next one begins where the water lands
    float stage = max(0.0, floor(on - 0.25) + 1.0), in_ = on < 0.25 ? 1.0 : on > 4.12 ? 0.25 : fract(on - 0.25);
    float lot = clamp(uRuns / 4.0, 0.0, 1.0);
    float there = smoothstep(0.0, 0.25, uFoot - 1.1 * fbm(vec2(across * 1.3, 2.0)) - along);
    if (there < 0.01) discard;
    // It holds together in broad tongues, and leaves dry stone between them. Each step parts it a little differently.
    float wander = 0.25 * sin(uTime * 0.45 + across * 0.7 + stage * 2.0);
    float tongue = fbm(vec2(across * 0.95 + wander * 0.3 + stage * 3.7, stage * 5.3)) + 0.16 * (noise(vec2(across * 4.5 + wander, stage * 9.0 + 3.0)) - 0.5);
    float edge = 0.60 - 0.27 * lot;
    float dropped = upright * clamp(fract((1.40 - p.y) / 0.52) * 1.04, 0.0, 1.0); // 0 at the edge of a step, 1 where the water lands
    // Falling water draws together, so the tongues grow narrower on the way down
    float wet = smoothstep(edge - 0.015, edge + 0.045, tongue - 0.055 * dropped * (1.0 + noise(vec2(across * 9.0, stage))));
    float body = smoothstep(edge, edge + 0.20, tongue);
    float pull = along * 0.9 - uTime * 2.4; // how far the water here has come
    // Long soft folds in the glassy part
    float fold = 0.6 * tex(vec2(across * 7.0 + stage * 11.0, pull * 0.35)) + 0.4 * tex(vec2(across * 19.0 + 9.0, pull * 0.8));
    // Each tongue breaks at a height of its own
    float breaks = 0.18 + 0.95 * noise(vec2(across * 2.3 + wander, stage * 4.0 + 1.0)) - 0.25 * (1.0 - body);
    float torn = 0.45 * tex(vec2(across * 24.0, pull * 2.6)) + 0.35 * tex(vec2(across * 55.0 + 5.0, pull * 6.0)) + 0.20 * tex(vec2(across * 11.0 + 31.0, pull * 1.4));
    float white = smoothstep(0.40, 0.85, torn + 0.50 * smoothstep(breaks - 0.35, breaks + 0.45, dropped) - 0.22);
    // Where it lands it splashes, and the foam runs out along the tread
    float q = in_ / (0.10 + 0.42 * noise(vec2(across * 1.7 + wander, stage * 3.0 + uTime * 0.25)));
    float churn = 0.6 * noise(vec2(across * 9.0, in_ * 7.0 - uTime * 2.2)) + 0.4 * noise(vec2(across * 27.0, in_ * 19.0 - uTime * 4.0));
    float foam = step(0.0, on) * (1.0 - upright) * wet * smoothstep(0.42, 0.72, churn + 0.45 * (1.0 - q));
    float splash = smoothstep(0.80, 1.0, dropped) * wet * smoothstep(0.25, 0.60, churn + 0.1) + foam;

    // In the gutter at the foot it is one stream, which runs along to the right
    float gutter = smoothstep(4.20, 4.28, on);
    float drawn = across + uTime * 1.3;
    fold = mix(fold, 0.5 * fbm(vec2(far * 6.0, drawn * 1.2)) + 0.5 * noise(vec2(far * 11.0, drawn * 3.0)), gutter);
    float eddy = smoothstep(0.52, 0.75, 0.6 * noise(vec2(far * 13.0, drawn * 2.6)) + 0.4 * noise(vec2(far * 29.0, drawn * 7.0)) + 0.30 * smoothstep(4.75, 4.30, on) - 0.04);
    wet = mix(wet, 1.0, gutter);
    splash = mix(splash, eddy, gutter);
    body = max(body, gutter);

    float shade = sunAt(p + n * 0.05);
    vec3 m = normalize(n + vec3((fold - 0.5) * 0.9, 0.0, (fold - 0.5) * 0.5 + (churn - 0.5) * 0.35 * (1.0 - upright)));
    vec3 r = reflect(-v, m);
    float skim = 0.10 + 0.75 * pow(1.0 - max(dot(m, v), 0.0), 3.0);
    vec3 mirrored = sky(vec3(r.x, abs(r.y), r.z));
    vec3 glass = mix(vec3(0.040, 0.105, 0.085) * (0.5 + 0.7 * shade), mirrored * 0.85, clamp(skim + 0.35 * smoothstep(0.52, 0.72, fold), 0.0, 1.0)) + sunLight() * shade * (pow(max(dot(r, uSun), 0.0), 40.0) * 0.9 + 0.10 * smoothstep(0.60, 0.74, fold));
    vec3 milk = whiteWater(p, normalize(n + vec3(0.0, 0.5, 0.0))) * (0.50 + 0.55 * torn);
    vec3 c = mix(glass, milk, clamp(max(white * upright * 0.85, splash), 0.0, 1.0));
    float a = mix(0.42 + 0.20 * body, 0.55 + 0.30 * body + 0.15 * white, upright);
    a = mix(a, 0.84, gutter);
    a = mix(a, 0.90, clamp(splash, 0.0, 1.0)) * wet;
    // The lip bends over the edge in one smooth bright line
    float lip = smoothstep(0.35, 0.70, n.y) * (1.0 - smoothstep(0.90, 0.99, n.y));
    c = mix(c, mix(glass, farOff(vec3(0.3, 0.2, -0.9)) * (0.9 + 0.7 * shade), 0.45 + 0.35 * fold), lip * 0.8);
    a = max(a, lip * 0.75 * wet);
    gl_FragColor = vec4(air(c, p), clamp(a, 0.0, 1.0) * there * smoothstep(0.0, 0.25, uRuns));
  }
`;

/** The stream from the foot of the stair to the river: its stony bed, and the water on it once it has come so far */
export const STREAM_FRAGMENT = /* glsl */ `
  ${COMMON}
  varying vec3 vPlace;
  varying vec3 vNormal;
  varying vec3 vFace;
  varying float vOwn;
  uniform float uRuns;
  uniform float uFoot;
  void main() {
    VIEWS(vPlace)
    vec3 p = vPlace, n = normalize(vNormal), v = normalize(cameraPosition - p);
    float side = abs(vFace.x), along = vFace.y, half_ = vFace.z, shade = sunAt(p + n * 0.05);
    float bank = side + 0.22 * (fbm(vec2(along * 1.3 / half_, vFace.x * 2.0)) - 0.5);
    if (bank > 1.13) discard;
    vec2 q = vec2(vFace.x * half_, along);
    float pebble = noise(q * 7.0), broad = fbm(q * 1.4);
    vec3 skin = mix(vec3(0.17, 0.145, 0.095), vec3(0.46, 0.41, 0.31), pebble * 0.6 + 0.4 * broad);
    vec3 c = skin * (skyLight(n) + sunLight() * max(dot(n, uSun), 0.0) * shade);
    float come = pow(max(uFoot - 5.0, 0.0), 2.0);
    float there = smoothstep(0.0, 2.0 + 0.1 * along, come - along) * smoothstep(0.0, 0.4, uRuns);
    float wet = there * smoothstep(0.98, 0.84, bank);
    if (wet > 0.0) {
      float steep = smoothstep(0.985, 0.90, n.y);
      float pull = along - uTime * 1.5;
      float fold = fbm(vec2(q.x * 3.0, pull * 1.1)), fleck = noise(vec2(q.x * 9.0, pull * 2.6));
      vec3 m = normalize(n + vec3(fold - 0.45, 0.0, fleck - 0.5) * 0.30);
      vec3 r = reflect(-v, m);
      vec3 water = mix(skin * vec3(0.20, 0.30, 0.28), sky(vec3(r.x, abs(r.y), r.z)) * 0.95, 0.22 + 0.70 * pow(1.0 - max(dot(m, v), 0.0), 2.0)) + sunLight() * shade * pow(max(dot(r, uSun), 0.0), 60.0);
      float foam = smoothstep(0.56, 0.78, fleck * 0.6 + fold * 0.5 + 0.20 * steep + 0.14 * smoothstep(0.6, 0.95, bank));
      water = mix(water, skyLight(vec3(0.0, 1.0, 0.0)) * 0.8 + sunLight() * shade * 0.42, foam * 0.75);
      c = mix(c, water, wet);
    }
    gl_FragColor = vec4(air(c, p), 1.0);
  }
`;

/** One card for each jet, in which the whole plume is worked out: a column that rises, breaks, and falls back round itself */
export const JET_VERTEX = /* glsl */ `
  uniform float uTime;
  ${SPRINGS}${WIND}
  uniform float uLevel;
  uniform sampler2D uNoise;
  attribute float aOwn;
  varying vec2 vAt;
  varying vec3 vPlace;
  varying vec3 vRight;
  flat varying float vHigh;
  flat varying float vOwn;
  void main() {
    int i = int(aOwn);
    vec3 j = uJet[i];
    float high = i < uCount ? j.z : 0.0;
    // The top is never quite still
    high *= 1.0 + 0.055 * (texture2D(uNoise, vec2(uTime * 2.2 + aOwn * 17.0, aOwn * 5.5) / 256.0).r - 0.5);
    float wide = 0.16 + SPREAD * 2.35 * sqrt(2.0 * max(high, 0.0) / G) + length(blown(2.3 * sqrt(2.0 * max(high, 0.0) / G), aOwn));
    vec3 foot = vec3(j.x, MOUTH, j.y);
    vec3 away = foot - cameraPosition;
    vRight = normalize(vec3(-away.z, 0.0, away.x));
    float low = uLevel - MOUTH;
    vAt = vec2(position.x * wide, mix(low, high * 1.04 + 0.05, position.y * 0.5 + 0.5));
    vPlace = foot + vRight * vAt.x + vec3(0.0, vAt.y, 0.0);
    vHigh = high; vOwn = aOwn;
    gl_Position = high < 0.03 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * viewMatrix * vec4(vPlace, 1.0);
  }
`;
export const JET_FRAGMENT = /* glsl */ `
  ${COMMON}${SPRINGS}${SPRAY_LIGHT}${WIND}
  varying vec2 vAt;
  varying vec3 vPlace;
  varying vec3 vRight;
  flat varying float vHigh;
  flat varying float vOwn;
  float tex(vec2 p) { return texture2D(uNoise, p / 256.0).r; }
  void main() {
    if (uPass > 1.5 || (uPass > 0.5 && vPlace.y < uLevel)) discard;
    float x = vAt.x, y = vAt.y, H = vHigh;
    float fast = sqrt(2.0 * G * H), here = sqrt(2.0 * G * max(H - y, 0.0));
    float rise = (fast - here) / G; // how long ago water now at this height left the mouth
    vec3 toward = normalize(cross(vec3(0.0, 1.0, 0.0), vRight));
    if (dot(toward, cameraPosition - vPlace) < 0.0) toward = -toward;

    // The falling water, in shells one inside the other
    float cover = 0.0, bright = 0.0;
    for (int k = 0; k < 6; k++) {
      float n = float(k);
      // The drops that drift furthest out did not get so high, which makes the crown round
      float top = H * (1.0 - (0.13 + 0.07 * hash(vOwn + 3.0)) * pow((n + 0.5) / 6.0, 1.6));
      if (y > top) continue;
      float quick = sqrt(2.0 * G * top), down = (quick + sqrt(2.0 * G * (top - y))) / G;
      float drift = SPREAD * (0.10 + 0.90 * (n + 0.5) / 6.0);
      float R = 0.035 + drift * (down - 0.55 * quick / G);
      R *= 1.0 + 0.30 * (tex(vec2(n * 9.1 + vOwn * 3.0, (uTime - down) * 5.0)) - 0.5);
      float q = (x - dot(blown(down, vOwn), vRight)) / R;
      if (abs(q) >= 1.0) continue;
      float a = asin(q) * 0.3183, edge = min(1.0 / sqrt(1.0 - q * q), 2.0);
      for (int s = 0; s < 2; s++) {
        float turn = s == 0 ? a : 1.0 - a;
        vec2 t = vec2(turn * (13.0 + 6.0 * n) + n * 31.7 + vOwn * 13.1, (uTime - down) * (12.0 + 2.0 * n) + n * 7.0);
        float strand = 0.50 * tex(t) + 0.32 * tex(t * vec2(2.3, 2.9) + 5.0) + 0.18 * tex(t * vec2(5.1, 6.3) + 11.0);
        float d = (0.04 + 0.96 * smoothstep(0.52 + 0.03 * hash(vOwn), 0.66, strand)) * edge * 0.20;
        cover += d;
        bright += d * (s == 0 ? 1.0 : 0.55) * (0.35 + 1.3 * tex(t * vec2(3.1, 2.1) + 3.0));
      }
    }
    bright = cover > 1e-3 ? bright / cover : 1.0;
    // It thins out where it has fallen past the bowl
    cover *= mix(1.0, 0.50, smoothstep(0.1, -0.4, y));
    // and it is thickest where it turns over at the crown
    cover *= 0.75 + 0.75 * smoothstep(0.62, 0.92, y / H);
    float veil = 1.0 - exp(-cover * 1.5);

    // The rising column: clear as glass at the mouth, torn and white further up
    float up = clamp(y / H, 0.0, 1.0);
    float torn = smoothstep(0.50, 0.92, up + 0.20 * (tex(vec2(vOwn * 9.0, (uTime - rise) * 9.0)) - 0.5));
    float core = (0.072 + 0.006 * H) * pow(max(1.0 - up, 0.12), -0.25);
    core *= 1.0 + torn * (0.55 + 1.5 * (tex(vec2(3.0 + vOwn * 7.0, (uTime - rise) * 16.0)) - 0.35));
    float off = x - dot(blown(rise, vOwn), vRight) + torn * core * 0.7 * (tex(vec2(50.0 + vOwn * 5.0, (uTime - rise) * 10.0)) - 0.5);
    float q = off / core;
    float soft = fwidth(x) / core;
    float body = (1.0 - smoothstep(1.0 - soft - 0.5 * torn, 1.0 + soft, abs(q))) * step(-0.02, y) * smoothstep(0.985, 0.86, up + 0.12 * abs(q));
    vec3 n = normalize(vRight * clamp(q, -1.0, 1.0) + toward * sqrt(max(0.0, 1.0 - q * q)) + 0.001);
    float streak = tex(vec2(q * 2.1 + vOwn * 4.0, (uTime - rise) * 13.0)), fine = tex(vec2(q * 5.0 + 9.0, (uTime - rise) * 31.0));

    vec3 lit = whiteWater(vPlace + n * 0.05, normalize(n + vec3(0.0, 0.35, 0.0)));
    vec3 around = normalize(vRight * clamp(x / (0.08 + SPREAD * (0.5 * fast + here) / G), -1.0, 1.0) + toward * 0.7 + vec3(0.0, 0.35, 0.0));
    vec3 falling = whiteWater(vPlace, around) * (0.36 + 0.80 * bright) + sunLight() * sunAt(vPlace) * 0.16 * pow(clamp(0.5 - 0.5 * dot(around, vRight), 0.0, 1.0), 3.0);
    vec3 d = normalize(vPlace - cameraPosition);
    // Seen through the glassy part the world is upside down and squeezed
    vec3 bent = refract(d, n, 0.752);
    vec3 glass = mix(vec3(0.030, 0.085, 0.050), sky(vec3(bent.x, abs(bent.y + 0.3 * (streak - 0.5)) , bent.z)), smoothstep(-0.25, 0.35, q * 0.5 + 0.9 * (streak - 0.5)) * 0.75);
    vec3 r = reflect(d, n);
    glass += sky(vec3(r.x, abs(r.y), r.z)) * (0.04 + 0.9 * pow(1.0 - abs(dot(n, d)), 3.0)) + sunLight() * smoothstep(0.66, 0.86, fine) * 0.55 + sunLight() * pow(max(dot(d, uSun), 0.0), 3.0) * 0.45 * smoothstep(0.35, 0.7, streak);
    vec3 column = mix(glass, lit * (0.62 + 0.75 * streak), torn);
    float solid = body * mix(0.86, 0.60 + 0.5 * streak, torn);
    vec3 c = mix(falling, column, clamp(solid, 0.0, 1.0));
    float a = 1.0 - (1.0 - veil) * (1.0 - clamp(solid, 0.0, 1.0));
    if (a < 0.004) discard;
    gl_FragColor = vec4(air(c, vPlace), a * smoothstep(0.03, 0.12, H));
  }
`;

/** The thin sheet that runs off each bowl into the basin */
export const VEIL_VERTEX = /* glsl */ `
  ${SPRINGS}
  uniform float uLevel;
  varying vec3 vPlace;
  varying vec3 vNormal;
  varying vec2 vAt;
  flat varying float vFlow;
  void main() {
    vec3 j = uJet[gl_InstanceID];
    vFlow = gl_InstanceID < uCount ? j.z : 0.0;
    float down = 1.0 - position.y, drop = 1.655 - uLevel;
    float R = 0.50 + 0.16 * sqrt(max(drop, 0.0)) * sqrt(down);
    vPlace = vec3(j.x + R * position.x, 1.655 - drop * down, j.y + R * position.z);
    vNormal = normalize(vec3(position.x, 0.25, position.z));
    vAt = vec2(atan(position.z, position.x), down * drop);
    gl_Position = vFlow < 0.03 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * viewMatrix * vec4(vPlace, 1.0);
  }
`;
export const VEIL_FRAGMENT = /* glsl */ `
  ${COMMON}${SPRAY_LIGHT}
  varying vec3 vPlace;
  varying vec3 vNormal;
  varying vec2 vAt;
  flat varying float vFlow;
  void main() {
    if (uPass > 1.5 || (uPass > 0.5 && vPlace.y < uLevel)) discard;
    float a = fract(vAt.x / 6.2832 + 0.5) * 112.0;
    float t = vAt.y * 1.3 - uTime * 3.2;
    float strand = 0.55 * texture2D(uNoise, vec2(a * 1.0, t) / 256.0).r + 0.45 * texture2D(uNoise, vec2(a * 2.7 + 9.0, t * 2.3) / 256.0).r;
    // Water parts at the lobes of the bowl
    float lobe = 0.5 + 0.5 * cos(vAt.x * 12.0);
    float lot = clamp(0.30 + 0.16 * vFlow, 0.0, 0.85);
    float there = smoothstep(0.66 - 0.36 * lot, 0.86 - 0.28 * lot, strand + 0.07 * lobe);
    vec3 n = normalize(vNormal);
    vec3 v = normalize(cameraPosition - vPlace);
    vec3 c = whiteWater(vPlace, n) * (0.55 + 0.6 * strand);
    vec3 r = reflect(-v, dot(n, v) < 0.0 ? -n : n);
    float film = 0.10 + 0.5 * pow(1.0 - abs(dot(n, v)), 2.0);
    c = mix(sky(vec3(r.x, abs(r.y), r.z)) * 0.8, c, there);
    gl_FragColor = vec4(air(c, vPlace), clamp(film * lot + there * 0.80, 0.0, 0.95));
  }
`;

/** Single drops on their true paths, drawn as long as they move while a shutter is open */
export const DROP_VERTEX = /* glsl */ `
  uniform float uTime;
  ${SPRINGS}${WIND}
  uniform float uLevel;
  uniform float uPixel;
  attribute float aOwn;
  varying vec2 vAt;
  varying vec3 vPlace;
  flat varying float vSeen;
  flat varying float vSpark;
  float chance(float n) { return fract(sin(n * 91.17 + 4.1) * 47453.5453); }
  void main() {
    int count = max(uCount, 1);
    vec3 j = uJet[int(aOwn) % count];
    vec4 s = vec4(chance(aOwn), chance(aOwn + 0.37), chance(aOwn + 0.71), chance(aOwn + 0.13));
    float H = j.z * (0.72 + 0.32 * s.x);
    float fast = sqrt(2.0 * G * max(H, 0.0));
    float low = uLevel - MOUTH;
    float life = (fast + sqrt(max(fast * fast - 2.0 * G * low, 0.0))) / G;
    float age = fract(uTime / max(life, 0.1) + s.y) * life;
    float turn = 6.2832 * s.z + floor(uTime / max(life, 0.1) + s.y) * 2.4;
    float drift = SPREAD * (0.35 + 0.95 * s.w);
    vec3 speed = vec3(cos(turn) * drift, fast - G * age, sin(turn) * drift);
    vec3 p = vec3(j.x, MOUTH, j.y) + vec3(speed.x * age, fast * age - 0.5 * G * age * age, speed.z * age) + blown(age, float(int(aOwn) % count));
    float away = length(cameraPosition - p), pixel = away * uPixel;
    float r = mix(0.0035, 0.0095, s.x * s.w);
    float wide = max(r, 0.62 * pixel);
    vec3 d = normalize(p - cameraPosition);
    vec3 long_ = speed * 0.009;
    vec3 side = normalize(cross(d, speed + 1e-4));
    vPlace = p + side * position.x * wide + (normalize(speed) * wide + long_) * position.y;
    vAt = position.xy;
    vSeen = min(1.0, r / wide * 1.5) * smoothstep(0.06, 0.25, j.z) * smoothstep(0.0, 0.08, age);
    vSpark = s.x;
    // One spring alone does not need them all
    gl_Position = j.z < 0.05 || int(aOwn) / count > 1300 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * viewMatrix * vec4(vPlace, 1.0);
  }
`;
export const DROP_FRAGMENT = /* glsl */ `
  ${COMMON}${SPRAY_LIGHT}
  varying vec2 vAt;
  varying vec3 vPlace;
  flat varying float vSeen;
  flat varying float vSpark;
  void main() {
    if (uPass > 0.5) discard;
    float a = (1.0 - smoothstep(0.55, 1.0, abs(vAt.x))) * (1.0 - smoothstep(0.6, 1.0, abs(vAt.y)));
    vec3 c = whiteWater(vPlace, vec3(0.0, 1.0, 0.0)) * (0.9 + 1.3 * step(0.93, vSpark));
    gl_FragColor = vec4(air(c, vPlace), a * vSeen);
  }
`;

/** Fine spray that hangs over the basin and the stair. The sun lights it, and the bow stands in it. */
export const SPRAY_FRAGMENT = /* glsl */ `
  ${COMMON}${BOW}
  varying vec2 vAt;
  uniform mat4 uUnproject;
  uniform vec2 uSpray; // how much there is over the basin, and over the stair
  void main() {
    if (uPass > 0.5) discard;
    vec4 q = uUnproject * vec4(vAt, 1.0, 1.0);
    vec3 d = normalize(q.xyz / q.w - cameraPosition);
    // Beams: the sun reaches only part of the spray, between the trees
    float thick = 0.0, lit = 0.0, mist = 0.0;
    float start = texture2D(uNoise, gl_FragCoord.xy / 256.0).r;
    float reach = length(cameraPosition.xz);
    for (int i = 0; i < 24; i++) {
      float t = reach - 12.0 + 1.1 * (float(i) + start);
      if (t < 0.5) continue;
      vec3 p = cameraPosition + d * t;
      vec2 plan = vec2(p.x / KX, p.z);
      float far = length(plan);
      float over = uSpray.x * exp(-pow(far / 6.8, 4.0)) * exp(-max(p.y - 1.3, 0.0) / 1.7) * step(0.9, p.y);
      float round_ = atan(plan.x, -plan.y) - ${f(PLAN.spill)};
      float foot = -max(0.0, far - 6.2) * 0.55 + 1.2;
      float beside = uSpray.y * smoothstep(0.62, 0.15, abs(atan(sin(round_), cos(round_)))) * smoothstep(5.0, 7.2, far) * smoothstep(13.0, 9.0, far) * exp(-abs(p.y - foot) / 0.8);
      float drift = smoothstep(0.25, 0.78, noise(p.xz * 0.55 + uTime * vec2(0.22, 0.05)) * 0.6 + 0.5 * noise(vec2(p.x * 1.3 + uTime * 0.3, p.y * 1.7 - uTime * 0.16)));
      // The bow stands in the same spray, over the stair and the springs beside it
      float side = exp(-pow(length(vec3(p.x - 7.5, (p.y - 3.6) * 1.2, p.z + 1.0)) / 5.2, 4.0));
      float here = (0.35 * over + beside) * (0.3 + drift) + 0.045 * uSpray.x * exp(-max(p.y, 0.0) / 5.0) * exp(-pow(far / 13.0, 6.0)) * step(0.0, p.y);
      thick += here;
      lit += here * sunOnce(p);
      mist += side * uSpray.y;
    }
    float a = 1.0 - exp(-thick * 0.052);
    vec3 c = skyLight(vec3(0.0, 1.0, 0.0)) * 0.45 * a + sunLight() * 0.40 * (1.0 - exp(-lit * 0.052));
    gl_FragColor = vec4(c * 0.75 + bow(d) * sunLight() * (1.0 - exp(-mist * 0.15)) * 0.125, a * 0.5);
  }
`;

/** Golden balls that float round a spring: one for every ten dollars it earns in a day */
export const BALL_VERTEX = /* glsl */ `
  const float KX = ${f(STRETCH)};
  uniform float uLevel;
  ${POND_AT}
  attribute vec4 aBall; // where it floats, its size, and a number of its own
  uniform sampler2D uPond;
  varying vec2 vAt;
  varying vec3 vPlace;
  varying vec3 vMiddle;
  flat varying float vSize;
  flat varying float vNumber;
  void main() {
    float bob = texture2D(uPond, pondAt(aBall.xy)).r;
    vMiddle = vec3(aBall.x, uLevel + aBall.z * 0.35 + 1.6 * bob, aBall.y);
    vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
    vPlace = vMiddle + (right * position.x + up * position.y) * aBall.z * 1.08;
    vAt = position.xy * 1.08; vSize = aBall.z; vNumber = aBall.w;
    gl_Position = aBall.z < 0.004 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * viewMatrix * vec4(vPlace, 1.0);
  }
`;
export const BALL_FRAGMENT = /* glsl */ `
  ${COMMON}
  varying vec2 vAt;
  varying vec3 vPlace;
  varying vec3 vMiddle;
  flat varying float vSize;
  flat varying float vNumber;
  void main() {
    if (uPass > 1.5) discard;
    float r = length(vAt), there = clamp((1.0 - r) / fwidth(r) + 0.5, 0.0, 1.0);
    if (there < 0.02) discard;
    vec3 v = normalize(cameraPosition - vMiddle);
    vec3 right = normalize(cross(vec3(0.0, 1.0, 0.0), v)), up = cross(v, right);
    vec3 n = right * vAt.x + up * vAt.y + v * sqrt(max(0.0, 1.0 - r * r));
    vec3 p = vMiddle + n * vSize;
    if (p.y < uLevel) discard;
    float shade = sunAt(vMiddle + vec3(0.0, vSize, 0.0));
    vec3 look = reflect(-v, n);
    vec3 seen = mix(vec3(0.045, 0.085, 0.050), sky(vec3(look.x, abs(look.y), look.z)) * 1.1, smoothstep(-0.12, 0.20, look.y));
    vec3 c = vec3(1.0, 0.60, 0.15) * (seen * 0.85 + 0.10 + sunLight() * shade * (0.34 * max(dot(n, uSun), 0.0) + 2.6 * pow(max(dot(look, uSun), 0.0), 70.0)));
    c *= 0.55 + 0.45 * smoothstep(0.0, 0.7, (p.y - uLevel) / vSize);
    gl_FragColor = vec4(air(c, p), there);
  }
`;
