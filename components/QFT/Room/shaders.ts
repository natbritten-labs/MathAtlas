/**
 * The needles live in a square texture: red is the angle, green the rate of turning. Its opposite edges are joined.
 * One needle is one unit wide on the table. The table is the plane z = 0.
 */
const HEAD = /* glsl */ `
  precision highp float;
  precision highp int;
`;

/** One step of the rule in lib/qft/needles.ts, and what your hand adds to it */
export const STEP_FRAGMENT = /* glsl */ `${HEAD}
  uniform sampler2D uState;
  uniform int uSize;
  uniform uint uSeed;
  uniform float uDt, uKeep, uNoise;
  uniform vec4 uMagnet;    // the pole of a magnet, which the needles near it point to: its place, strength and reach
  uniform vec4 uPoke;      // needles here are swung to and fro: place, torque, width
  uvec3 scramble(uvec3 v) {
    v = v * 1664525u + 1013904223u;
    v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
    v ^= v >> 16u;
    v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
    return v;
  }
  float at(ivec2 c) { return texelFetch(uState, (c + uSize) % uSize, 0).r; }
  vec2 near(vec2 d) { float n = float(uSize); return d - n * floor(d / n + 0.5); }
  void main() {
    ivec2 c = ivec2(gl_FragCoord.xy);
    vec2 now = texelFetch(uState, c, 0).rg;
    float torque = sin(at(c + ivec2(1, 0)) - now.r) + sin(at(c - ivec2(1, 0)) - now.r)
      + sin(at(c + ivec2(0, 1)) - now.r) + sin(at(c - ivec2(0, 1)) - now.r);
    vec2 p = vec2(c);
    float keep = uKeep;
    if (uMagnet.z > 0.0) {
      vec2 to = near(uMagnet.xy - p);
      float far = length(to), hold = exp(-far * far / (uMagnet.w * uMagnet.w));
      torque += uMagnet.z * hold * (to.y * cos(now.r) - to.x * sin(now.r)) / max(far, 0.3);
      keep *= exp(-0.9 * hold * uDt);
    }
    if (uPoke.z != 0.0) { vec2 d = near(p - uPoke.xy); torque += uPoke.z * exp(-dot(d, d) / (uPoke.w * uPoke.w)); }
    uvec3 dice = scramble(uvec3(uvec2(c), uSeed));
    float noise = sqrt(-2.0 * log((float(dice.x >> 8u) + 1.0) / 16777217.0)) * cos(6.2831853 * float(dice.y >> 8u) / 16777216.0);
    float kicked = now.g + uDt * torque;
    float next = kicked * keep + uNoise * noise;
    float angle = now.r + 0.5 * uDt * (kicked + next);
    gl_FragColor = vec4(angle - 6.2831853 * floor(angle / 6.2831853 + 0.5), next, 0.0, 1.0);
  }
`;
export const PAGE_VERTEX = /* glsl */ `void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }`;
/** The angle as waves of one to six turns, two at a time, which can be averaged over many needles. The sheen needs no more. */
export const PARTS_FRAGMENT = /* glsl */ `${HEAD}
  uniform sampler2D uState;
  uniform float uFirst;
  void main() {
    float a = texelFetch(uState, ivec2(gl_FragCoord.xy), 0).r;
    gl_FragColor = vec4(cos(a * uFirst), sin(a * uFirst), cos(a * (uFirst + 1.0)), sin(a * (uFirst + 1.0)));
  }
`;

/**
 * Light. A row of windows stands behind the table on the left and a lamp on the right. Every needle is pitched, bright
 * tip high, so it throws a light at you when it heads one way and is nearly black when it heads the other. With x the
 * angle from its best heading, the deep part of the colour goes as ((1 + cos x) / 2)³ and the pale flare as the square
 * of that. These hold just six harmonics, so their mean over any number of needles is exact, and far needles can melt
 * into their own mean colour.
 */
const LIGHT = /* glsl */ `
  uniform vec3 uWindow, uLamp; // directions towards them
  uniform vec2 uRight, uAhead, uAim;
  uniform float uFar, uLit, uPixel, uDawn, uGain;
  uniform vec3 uSteel, uBright;
  const vec3 SAPPHIRE = vec3(0.04, 0.34, 2.1), ICE = vec3(3.2, 4.7, 5.6), EMBER = vec3(2.0, 0.17, 0.03), ROSE = vec3(6.4, 2.75, 1.45);
  const float FLARE = 0.36;    // each side of a needle slopes a little its own way
  vec2 best(vec3 lamp, vec3 eye) { return -normalize((normalize(lamp + eye)).xy); }
  vec3 cool(vec2 f) { return SAPPHIRE * f.x + ICE * f.y; }
  vec3 warm(vec2 f) { return EMBER * f.x + ROSE * f.y; }
  // A third, weak and silver light comes over your shoulder, for the headings that the other two leave dark
  vec3 silver(vec2 f) { return vec3(0.62, 0.72, 0.86) * (0.16 + 1.25 * f.x + 0.9 * f.y); }
  /** How much of the windows (x) and of the lamp (y) falls here */
  vec2 pools(vec2 p) {
    vec2 d = p - uAim;
    float across = dot(d, uRight) / uFar, along = dot(d, uAhead) / uFar;
    return vec2(exp(-0.9 * pow(max(0.0, across + 0.28), 2.0) - 0.5 * pow(along - 0.15, 2.0)),
      exp(-1.1 * pow(min(0.0, across - 0.32), 2.0) - 0.7 * pow(along - 0.05, 2.0)));
  }
  /** At first only one needle is lit. The light then spreads, a whole needle at a time. */
  float present(vec2 cell) { return 1.0 - smoothstep(uLit * 0.8, uLit, length(cell)); }
`;

export const NEEDLE_VERTEX = /* glsl */ `${HEAD}
  attribute vec2 aCell;
  attribute float aPart; // 0 the needle, 1 its brass cap, 2 the pin, 3 the jewel
  uniform sampler2D uState;
  uniform int uSize;
  uniform vec2 uMelt, uShift;
  uniform float uRise, uPitch, uWide, uMirror;
  varying vec3 vPlace, vNormal;
  varying vec2 vOn;
  varying float vPart, vAngle, vClear, vLarge;
  ${LIGHT}
  void main() {
    vec2 cell = aCell + uShift;
    float angle = texelFetch(uState, ((ivec2(cell) % uSize) + uSize) % uSize, 0).r;
    vec2 way = vec2(cos(angle), sin(angle));
    float c = cos(uPitch), s = sin(uPitch);
    float far = distance(cameraPosition, vec3(cell, uRise));
    vLarge = uPixel / far;
    // A needle thinner than a pixel is drawn a pixel wide and that much fainter, so that it does not flicker
    float swell = max(1.0, 0.75 / (uWide * vLarge));
    vec3 p = position, n = normal;
    vOn = p.xy;
    p.y *= swell;
    if (aPart != 2.0) { p = vec3(c * p.x - s * p.z, p.y, s * p.x + c * p.z + uRise); n = vec3(c * n.x - s * n.z, n.y, s * n.x + c * n.z); }
    p.xy = way * p.x + vec2(-way.y, way.x) * p.y + cell;
    n.xy = way * n.x + vec2(-way.y, way.x) * n.y;
    vPlace = p; vNormal = n; vPart = aPart; vAngle = angle;
    vClear = (1.0 - smoothstep(uMelt.x, uMelt.y, far)) * present(cell) / swell;
    gl_Position = projectionMatrix * viewMatrix * vec4(p.xy, p.z * uMirror, 1.0);
    if (vClear <= 0.0) gl_Position = vec4(0.0, 0.0, 2.0, 1.0);
  }
`;
export const NEEDLE_FRAGMENT = /* glsl */ `${HEAD}
  varying vec3 vPlace, vNormal;
  varying vec2 vOn;
  varying float vPart, vAngle, vClear, vLarge;
  uniform float uHalf, uWide, uMirror;
  ${LIGHT}
  /** What a mirror sees: a row of tall windows behind the table, a skylight, a lamp on the right, and a dark room */
  vec3 room(vec3 r) {
    float round = atan(dot(r.xy, uAhead), dot(r.xy, uRight)), high = asin(clamp(r.z, -1.0, 1.0));
    float pane = round / 0.30, w = 0.02 + fwidth(pane);
    float bar = smoothstep(0.045, 0.045 + w, 0.5 - abs(fract(pane) - 0.5));
    float cross = smoothstep(0.012, 0.012 + fwidth(high) + 0.004, abs(high - 0.52));
    float tall = smoothstep(0.16, 0.18, high) * (1.0 - smoothstep(0.86, 0.90, high));
    float row = smoothstep(1.02, 1.08, round) * (1.0 - smoothstep(2.88, 2.94, round));
    float sky = mix(0.55, 1.25, smoothstep(0.16, 0.9, high)) * mix(0.35, 1.0, smoothstep(1.0, 2.3, round));
    // Panes too small to see one by one run together
    bar = mix(bar, 0.85, smoothstep(0.15, 0.6, fwidth(pane)));
    vec2 up = (vec2(dot(r.xy, uRight), dot(r.xy, uAhead)) - vec2(-0.20, 0.03)) / vec2(0.20, 0.17), e = fwidth(up) + 0.02;
    vec2 frame = 1.0 - smoothstep(1.0 - e, vec2(1.0), abs(up)), mullion = smoothstep(vec2(0.05), 0.05 + e, abs(fract(up * vec2(1.5, 1.0) + 0.5 * vec2(1.0, 1.0)) - 0.5));
    vec3 c = vec3(0.62, 0.84, 1.0) * (1.5 * sky * bar * cross * tall * row + 2.4 * frame.x * frame.y * mullion.x * mullion.y * step(0.0, r.z));
    c += vec3(0.15, 0.17, 0.20) * smoothstep(0.45, 1.0, r.z);
    float lamp = dot(r, uLamp);
    c += vec3(1.0, 0.46, 0.27) * (5.0 * smoothstep(0.955, 0.965, lamp) + 0.30 * pow(max(0.0, lamp), 6.0));
    return (c + vec3(0.010, 0.014, 0.024) * (1.0 + 2.0 * max(0.0, r.z))) * uDawn;
  }
  vec2 flash(vec2 to, float shift) { float x = 0.5 + 0.5 * cos(vAngle - atan(to.y, to.x) + shift); x *= x * x; return vec2(x, x * x); }
  /** Steel heated at the middle: the oxide on it goes from deep blue through purple to straw, and the north end is polished */
  vec3 temper(float x) {
    vec3 c = mix(vec3(0.05, 0.13, 0.62), vec3(0.09, 0.10, 0.60), smoothstep(-0.36, -0.12, x));
    c = mix(c, vec3(0.34, 0.09, 0.48), smoothstep(-0.10, 0.03, x));
    c = mix(c, vec3(0.62, 0.24, 0.20), smoothstep(0.02, 0.075, x));
    c = mix(c, vec3(0.92, 0.68, 0.30), smoothstep(0.065, 0.115, x));
    return mix(c, vec3(0.96, 0.95, 0.92), smoothstep(0.115, 0.165, x));
  }
  void main() {
    vec3 eye = normalize(cameraPosition - vPlace);
    vec3 n = normalize(vNormal);
    if (dot(n, eye) < 0.0) n = -n;
    vec2 light = pools(vPlace.xy);
    float near = smoothstep(120.0, 420.0, vLarge);
    vec3 c = vec3(0.0);
    if (vPart > 0.5) {
      vec3 metal = vPart > 2.5 ? vec3(0.75, 0.03, 0.06) : vPart > 1.5 ? vec3(0.62, 0.64, 0.68) : vec3(0.95, 0.62, 0.24);
      c = metal * (room(reflect(-eye, n)) * mix(0.35, 1.0, near) + 0.05 * light.x * max(0.0, dot(n, uWindow)) + vec3(0.10, 0.05, 0.03) * light.y * max(0.0, dot(n, uLamp)));
      // The jewel lets light through to its far side
      if (vPart > 2.5) c += vec3(0.55, 0.012, 0.03) * pow(max(0.0, dot(-n, uWindow) * 0.5 + 0.5), 2.0) + 0.6 * room(reflect(-eye, n)) * pow(1.0 - max(0.0, dot(n, eye)), 2.0);
      if (vPart > 1.5 && vPart < 2.5) c *= smoothstep(0.0, 0.10, vPlace.z);
    } else {
      float wide = uWide * (1.0 - pow(min(1.0, abs(vOn.x) / uHalf), 1.7));
      float across = clamp(abs(vOn.y) / max(wide, 1e-4), 0.0, 1.0);
      if (near < 1.0) {
        float side = vOn.y > 0.0 ? 1.0 : -1.0;
        // Most of the light runs down the middle of a side, as it does on a real blade. The mean is one.
        float streak = 0.30 + 1.75 * exp(-pow((across - 0.36) / 0.25, 2.0));
        // And a blade is bowed, so the glint sits at one place along it, and runs along it as it turns
        float turn = vAngle - atan(eye.y, eye.x);
        float glint = 0.16 + 2.2 * exp(-pow((vOn.x / uHalf - 0.42 * sin(2.0 * turn)) / 0.42, 2.0));
        streak = mix(1.0, streak * glint, smoothstep(12.0, 45.0, vLarge));
        vec3 metal = mix(uSteel, uBright, smoothstep(0.09, 0.14, vOn.x));
        c = metal * (cool(flash(best(uWindow, eye), side * FLARE)) * light.x + warm(flash(best(uLamp, eye), side * FLARE)) * light.y + silver(flash(-uAhead, side * FLARE))) * streak;
        c = uGain * c / (1.0 + 0.24 * max(c.r, max(c.g, c.b))) + metal * vec3(0.006, 0.010, 0.020);
      }
      if (near > 0.0) {
        // Seen close, a mirror with a fine grain along it, and a ground edge
        float grain = fract(sin(floor(vOn.y * 1400.0) * 12.9898) * 43758.5453);
        vec3 r = reflect(-eye, normalize(n + vec3(0.0, 0.0, 0.010) * (grain - 0.5)));
        vec3 metal = temper(vOn.x);
        float glance = pow(1.0 - max(0.0, dot(n, eye)), 4.0);
        vec3 close = mix(metal, vec3(1.0), glance) * room(r) * (0.93 + 0.14 * grain);
        float edge = 1.0 - smoothstep(0.0025, 0.0045, wide - abs(vOn.y));
        vec3 bevel = normalize(vec3(0.0, 0.0, 0.6) + vec3(n.xy, 0.0) * 1.6);
        close = mix(close, mix(metal, vec3(0.8), 0.6) * min(room(reflect(-eye, bevel)), vec3(0.7)) + 0.03, edge);
        c = mix(c, close, near);
      }
    }
    float glass = uMirror < 0.0 ? 0.035 + 0.16 * pow(1.0 - eye.z, 3.0) : 1.0;
    gl_FragColor = vec4(c * glass, vClear);
  }
`;

export const TABLE_VERTEX = /* glsl */ `
  varying vec3 vPlace;
  uniform vec2 uAim;
  void main() { vPlace = vec3(position.xy + uAim, 0.0); gl_Position = projectionMatrix * viewMatrix * vec4(vPlace, 1.0); }
`;
export const TABLE_FRAGMENT = /* glsl */ `${HEAD}
  varying vec3 vPlace;
  uniform sampler2D uState, uParts0, uParts1, uParts2;
  uniform int uSize;
  uniform vec2 uMelt;
  uniform float uHalf, uWide, uRise, uPitch, uCover, uClose;
  uniform vec4 uMark; // a ring round the vortex you tapped: place, size, brightness
  ${LIGHT}
  /** The mean flash of all the needles that this pixel covers, deep and pale. The numbers are binomial coefficients. */
  vec2 meanFlash(vec2 to, vec4 a, vec4 b, vec4 c) {
    vec2 t = normalize(to), k = t;
    vec2 wave[6];
    wave[0] = a.xy; wave[1] = a.zw; wave[2] = b.xy; wave[3] = b.zw; wave[4] = c.xy; wave[5] = c.zw;
    vec2 much[6];
    much[0] = vec2(15.0 / 32.0, 1584.0 / 4096.0); much[1] = vec2(6.0 / 32.0, 990.0 / 4096.0); much[2] = vec2(1.0 / 32.0, 440.0 / 4096.0);
    much[3] = vec2(0.0, 132.0 / 4096.0); much[4] = vec2(0.0, 24.0 / 4096.0); much[5] = vec2(0.0, 2.0 / 4096.0);
    vec2 sum = vec2(10.0 / 32.0, 924.0 / 4096.0);
    for (int i = 0; i < 6; i++) {
      sum += much[i] * cos(float(i + 1) * FLARE) * dot(wave[i], k);
      k = vec2(k.x * t.x - k.y * t.y, k.x * t.y + k.y * t.x);
    }
    return max(sum, 0.0);
  }
  /** How much of a light the needle at this place hides from the table at p */
  float hidden(vec2 p, vec2 way, vec3 lamp) {
    vec2 slope = lamp.xy / lamp.z;
    float along = dot(p, way), lean = dot(slope, way), pitch = tan(uPitch);
    // The point of the needle in the way is as high as its own place along it says
    float high = clamp((uRise + pitch * along) / max(0.3, 1.0 - pitch * lean), 0.04, 0.3);
    vec2 q = p + slope * high;
    float x = dot(q, way), y = dot(q, vec2(-way.y, way.x));
    float wide = uWide * (1.0 - pow(min(1.0, abs(x) / uHalf), 1.7));
    float soft = 0.006 + 0.13 * high;
    float body = (1.0 - smoothstep(-soft, soft, abs(y) - wide)) * (1.0 - smoothstep(uHalf - soft, uHalf + soft, abs(x)));
    float cap = 1.0 - smoothstep(0.015, 0.06, length(p + slope * uRise));
    float along2 = clamp(dot(p, -slope) / dot(slope, slope), 0.0, uRise);
    float pin = 0.7 - 0.7 * smoothstep(0.002, 0.016 + 0.05 * along2, length(p + slope * along2));
    return max(max(body, cap), pin);
  }
  float line(float d, float half_, float w) { return 1.0 - smoothstep(half_, half_ + w, abs(d)); }
  void main() {
    vec2 p = vPlace.xy;
    float far = distance(cameraPosition, vPlace);
    vec3 eye = (cameraPosition - vPlace) / far;
    vec2 light = pools(p);
    float clear = 1.0 - smoothstep(uMelt.x, uMelt.y, far);
    vec2 uv = (p + 0.5) / float(uSize);
    vec4 a = texture2D(uParts0, uv), b = texture2D(uParts1, uv), d = texture2D(uParts2, uv);
    vec2 shade = vec2(0.0);
    float dial = 0.0;
    if (clear > 0.0) {
      vec2 home = floor(p + 0.5);
      for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
        vec2 cell = home + vec2(i, j);
        float angle = texelFetch(uState, ((ivec2(cell) % uSize) + uSize) % uSize, 0).r;
        vec2 way = vec2(cos(angle), sin(angle));
        shade = max(shade, present(cell) * vec2(hidden(p - cell, way, uWindow), hidden(p - cell, way, uLamp)));
      }
      shade *= clear;
      // An engraved dial, seen only from close by: a stroke every two degrees, longer at ten and thirty
      if (uClose > 0.0) {
        vec2 q = p - home;
        float r = length(q), w = fwidth(r) * 1.2, turn = atan(q.y, q.x) / 6.2831853;
        float inner = 0.436, stroke = 0.0;
        stroke = line((fract(turn * 180.0 + 0.5) - 0.5) / 180.0 * 6.2831853 * r, 0.0006, w) * step(inner - 0.012, r) * 0.7;
        stroke = max(stroke, line((fract(turn * 36.0 + 0.5) - 0.5) / 36.0 * 6.2831853 * r, 0.0008, w) * step(inner - 0.024, r));
        stroke = max(stroke, line((fract(turn * 12.0 + 0.5) - 0.5) / 12.0 * 6.2831853 * r, 0.0014, w) * step(inner - 0.042, r));
        dial = stroke * step(r, inner) + line(r - inner, 0.0008, w) + line(r - 0.452, 0.0012, w) + 0.6 * line(r - 0.075, 0.0008, w);
        dial = min(dial, 1.0) * uClose * present(home);
      }
    }
    // Black lacquer: a little of the light it stands in, so that a shadow can be seen
    float lit = mix(1.0, 1.0 - smoothstep(0.35, 1.25, length(p)), uClose);
    vec3 fall = vec3(0.35, 0.62, 1.0) * light.x * (1.0 - 0.96 * shade.x) + vec3(1.0, 0.34, 0.16) * 0.55 * light.y * (1.0 - 0.96 * shade.y);
    fall *= uDawn;
    vec3 c = fall * mix(0.0010, 0.0048, uClose) * lit;
    // Engraving filled with silver, which shines most towards the windows
    float gleam = 0.35 + 0.9 * pow(max(0.0, 0.5 + 0.5 * dot(normalize(p - floor(p + 0.5) + 1e-5), -uRight)), 2.0);
    c += dial * fall * 0.34 * gleam * lit;
    // Far needles, by their mean
    vec3 metal = mix(uSteel, uBright, 0.36);
    vec3 sheen = metal * (cool(meanFlash(best(uWindow, eye), a, b, d)) * light.x + warm(meanFlash(best(uLamp, eye), a, b, d)) * light.y + silver(meanFlash(-uAhead, a, b, d)));
    c += sheen * mix(uGain * uCover, 0.0018, clear) * (1.0 - uClose);
    float ring = abs(distance(p, uMark.xy) - uMark.z) / max(fwidth(distance(p, uMark.xy)), 1e-4);
    c += vec3(0.95, 0.97, 1.0) * uMark.w * (1.0 - smoothstep(0.3, 1.3, ring)) * 0.5;
    gl_FragColor = vec4(c, 1.0);
  }
`;
