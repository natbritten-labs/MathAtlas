import { COLS, ROWS } from '@/lib/economic-geography/night-country';

const LAND = `vec2(${COLS}.0, ${ROWS}.0)`;

/** What everything on the ground needs to know. Lengths are in cells of the model; x is east, z is south, y is up. */
const GROUND = /* glsl */ `
  precision highp float;
  precision highp sampler2D;
  uniform vec3 uEye;
  uniform float uBend;      // half the curvature of the planet, much stronger than the Earth's
  uniform float uClock, uShow, uMix;
  uniform sampler2D uTerrain; // height, and its slope east and south
  uniform float uFolds;       // folds of the ground mesh in each cell
  uniform sampler2D uNoise, uCloud, uGlowA, uGlowB; // white noise, soft noise, and town light
  const vec3 SODIUM = vec3(1.0, 0.50, 0.15);
  const vec3 MOON = vec3(0.50, 0.66, 1.0);
  float foldAt(vec2 p) { float h = textureLod(uTerrain, p / ${LAND}, 0.0).r; return h < 0.0 ? -0.03 : h; }
  // Height of the ground as it is drawn, in flat triangles, so that nothing floats above it or sinks in
  float heightAt(vec2 p) {
    vec2 q = p * uFolds, i = floor(q), f = q - i;
    float a = foldAt((i + vec2(1.0, 0.0)) / uFolds), b = foldAt((i + vec2(0.0, 1.0)) / uFolds);
    if (f.x + f.y < 1.0) { float c = foldAt(i / uFolds); return c + (a - c) * f.x + (b - c) * f.y; }
    float d = foldAt((i + 1.0) / uFolds);
    return d + (b - d) * (1.0 - f.x) + (a - d) * (1.0 - f.y);
  }
  vec3 bent(vec2 p, float h) { vec2 d = p - uEye.xz; return vec3(p.x, h - dot(d, d) * uBend, p.y); }
  // Light thrown up from the towns: near them, and far around
  vec2 glowAt(vec2 p) {
    vec2 q = p / ${LAND};
    vec2 e = smoothstep(vec2(0.0), vec2(0.02), q) * smoothstep(vec2(0.0), vec2(0.02), 1.0 - q);
    return mix(texture2D(uGlowA, q).rg, texture2D(uGlowB, q).rg, uMix) * e.x * e.y;
  }
  // How much of the ground the thin mist hides. 'wide' is the size of a pixel on it.
  float mistAt(vec2 p, float wide) {
    p += vec2(0.06, 0.02) * uClock;
    float lod = log2(max(wide, 1e-4) * 256.0);
    float a = 0.62 * textureLod(uCloud, p * 0.0065, lod - 7.3).r + 0.38 * textureLod(uCloud, p * 0.027 + 0.4, lod - 5.2).g;
    float m = smoothstep(0.50, 0.92, a);
    return 0.75 * m;
  }
`;

const OVER_LAND = /* glsl */ `
  varying vec2 vPlace;
  varying vec3 vWorld;
`;

export const LAND_VERTEX = GROUND + OVER_LAND + /* glsl */ `
  void main() {
    vPlace = position.xy;
    vWorld = bent(vPlace, foldAt(vPlace));
    gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
  }
`;
/** Moonlight and mist, for land and sea */
const AIR = GROUND + OVER_LAND + /* glsl */ `
  uniform vec3 uMoon;
  vec3 aired(vec3 c, float far, vec2 p) {
    // The mist floats above the ground, so it slides over it as you pass
    vec3 look = normalize(vWorld - uEye);
    vec2 above = p - look.xz / min(look.y, -0.12) * -1.6;
    float m = mistAt(above, far * 0.0016) * mix(1.0, 0.45, smoothstep(2.0, 5.0, uEye.y) * smoothstep(26.0, 14.0, uEye.y));
    vec2 g = glowAt(above);
    // From low down the light of towns would lie over everything as a brown veil, so there it stays close to them
    float up = smoothstep(9.0, 34.0, uEye.y);
    vec3 lit = MOON * (0.004 + 0.012 * m) + SODIUM * vec3(1.0, 0.90, 0.78) * min(0.30, 0.0011 * up * max(g.y - 38.0, 0.0) + 0.00030 * mix(0.15, 1.0, up) * max(g.x - 45.0, 0.0));
    c = mix(c, lit, m);
    // Air between here and there
    return mix(vec3(0.0025, 0.0052, 0.0125), c, exp(-far * 0.0042));
  }
`;
export const LAND_FRAGMENT = AIR + /* glsl */ `
  float grain(vec2 p, float k) { return texture2D(uCloud, p * k).r; }
  void main() {
    vec2 q = vPlace / ${LAND};
    vec4 t = texture2D(uTerrain, q);
    float shore = smoothstep(-0.5, 0.5, t.r / max(fwidth(t.r), 1e-4) + 0.5);
    if (shore < 0.004) discard;
    float far = length(vWorld - uEye);
    // Small folds in the ground, seen only from low down
    float fold = smoothstep(26.0, 4.0, far), low = smoothstep(9.0, 2.5, far);
    vec2 fine = vec2(grain(vPlace, 0.021) - grain(vPlace + vec2(0.30, 0.0), 0.021), grain(vPlace, 0.021) - grain(vPlace + vec2(0.0, 0.30), 0.021));
    vec3 n = normalize(vec3(-t.g * 1.5 - 0.9 * fold * fine.x, 1.0, -t.b * 1.5 - 0.9 * fold * fine.y));
    float woods = grain(vPlace, 0.0113) * 0.6 + grain(vPlace, 0.047) * 0.4;
    // Fields: patches a few to a cell, each with its own shade
    vec2 f = vPlace * 3.1 + 1.3 * vec2(grain(vPlace, 0.003), grain(vPlace + 40.0, 0.003));
    float patchy = texture2D(uNoise, (floor(f) + 0.5) / 256.0).g;
    vec2 hedge = abs(fract(f) - 0.5);
    float line = smoothstep(0.5 - 1.2 * fwidth(f.x) - 0.012 - 0.03 * low * grain(vPlace, 1.7), 0.5, max(hedge.x, hedge.y));
    float tilled = fold * smoothstep(0.6, 0.2, t.r);
    float albedo = mix(0.35 + 1.1 * woods, 0.35 + 1.1 * patchy - 0.3 * line, (0.10 + 0.62 * smoothstep(7.0, 2.0, far)) * tilled);
    if (low > 0.0) {
      // Furrows, each field ploughed its own way, and rough grass. Both fade where they are finer than a pixel.
      float a = 3.1416 * texture2D(uNoise, (floor(f) + 0.5) / 256.0).b, s = dot(vPlace, vec2(cos(a), sin(a))) * 90.0 + 2.0 * grain(vPlace, 0.4);
      float ploughed = step(0.4, patchy) * smoothstep(0.35, 0.08, fwidth(s) / 6.2832);
      float rough = 0.5 * grain(vPlace, 0.9) + 0.3 * grain(vPlace, 3.7) + 0.2 * grain(vPlace, 11.0);
      albedo *= mix(1.0, (0.10 + 1.5 * rough * rough) * (1.0 + 0.24 * ploughed * sin(s)), low);
    }
    float snow = smoothstep(1.5, 2.6, t.r + 0.5 * woods);
    albedo = mix(albedo, 2.6, snow);
    float moon = max(dot(n, uMoon), 0.0);
    vec3 c = mix(MOON, vec3(0.36, 0.62, 1.15), low) * albedo * (0.0016 + 0.021 * moon * moon + 0.050 * low * moon);
    // Town light comes from where the towns are, and catches the slopes that face them
    vec2 g = glowAt(vPlace);
    float e = 1.4;
    vec2 way = vec2(glowAt(vPlace + vec2(e, 0.0)).y - glowAt(vPlace - vec2(e, 0.0)).y, glowAt(vPlace + vec2(0.0, e)).y - glowAt(vPlace - vec2(0.0, e)).y);
    vec3 to = normalize(vec3(way.x, 0.22 * (g.y + 4.0), way.y));
    float facing = max(dot(n, to), 0.0);
    float town = max(g.x - 45.0, 0.0), sky = max(g.y - 38.0, 0.0);
    // Down among the villages the moon is what lights the fields
    float high = smoothstep(9.0, 34.0, uEye.y);
    c += SODIUM * albedo * (1.0 - 0.85 * fold) * (0.00055 * mix(0.25, 1.0, high) * sky * (0.06 + 2.0 * facing * facing * facing) + mix(0.000035, 0.00009, high) * town);
    // Between the lamps a town is never quite dark
    float built = smoothstep(22.0, 260.0, town * (0.35 + 1.3 * grain(vPlace, 0.083)));
    c += SODIUM * built * (0.4 + 1.2 * grain(vPlace, 0.31)) * 0.016;
    gl_FragColor = vec4(aired(c, far, vPlace) * uShow, shore);
  }
`;

/** The sea is a wide disc that travels with you, as far as the horizon */
export const SEA_VERTEX = GROUND + OVER_LAND + /* glsl */ `
  uniform float uHorizon;
  void main() {
    float r = uHorizon * 1.02 * position.y * position.y;
    vPlace = uEye.xz + r * vec2(cos(position.x), sin(position.x));
    vWorld = bent(vPlace, 0.0);
    gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
  }
`;
export const SEA_FRAGMENT = AIR + /* glsl */ `
  uniform float uPixels;
  // Soft ripples, a few pixels long at any height. Two sizes are blended, so none appear or vanish suddenly.
  float ripples(vec2 p, float px) {
    float k = log2(1.0 / (256.0 * 1.3 * px)), i = floor(k);
    vec2 drift = vec2(0.0016, 0.0011) * uClock;
    float a = texture2D(uCloud, p * exp2(i) + drift).r + texture2D(uCloud, p.yx * exp2(i) * 0.83 - drift).g;
    float b = texture2D(uCloud, p * exp2(i + 1.0) + drift).r + texture2D(uCloud, p.yx * exp2(i + 1.0) * 0.83 - drift).g;
    return mix(a, b, k - i) - 1.0;
  }
  void main() {
    vec3 look = vWorld - uEye;
    float far = length(look);
    look /= far;
    // The horizon bends away, and the sea with it
    vec3 up = normalize(vec3((vPlace.x - uEye.x) * 2.0 * uBend, 1.0, (vPlace.y - uEye.z) * 2.0 * uBend));
    float px = sqrt(length(dFdx(vPlace)) * length(dFdy(vPlace)));
    float swell = texture2D(uCloud, vPlace * 0.021 + uClock * 0.0008).b;
    float ripple = ripples(vPlace, px);
    float c = max(-dot(up, look), 0.02);
    float mirror = 0.03 + 0.97 * pow(1.0 - c, 5.0);
    vec3 col = vec3(0.0004, 0.0011, 0.0030) + mirror * vec3(0.005, 0.010, 0.022);
    // The moon's path, like silk: countless glints far finer than a pixel
    float b = max(dot(up, normalize(uMoon - look)), 0.0);
    float tan2 = (1.0 - b * b) / max(b * b, 1e-3) * (1.0 + 0.35 * (swell - 0.5) + 0.25 * ripple);
    col += MOON * vec3(1.15, 1.05, 0.95) * (0.010 * exp(-tan2 / 0.06) + 0.085 * exp(-tan2 / 0.013) * (0.65 + 0.7 * swell)) * (1.0 + 0.7 * ripple);
    // Lights on the shore, drawn out towards you over the water in long threads that tremble
    vec2 off = vPlace - uEye.xz;
    float reach = clamp(uEye.y * 0.32, 0.8, 11.0), along = length(off);
    vec2 away = off / max(along, 1e-3);
    float turn = atan(away.x, -away.y) * uPixels / 256.0;
    float thread = texture2D(uCloud, vec2(turn * 0.75, along * 0.05 / reach + uClock * 0.004)).r * 0.6 + texture2D(uCloud, vec2(turn * 1.9, along * 0.16 / reach - uClock * 0.011)).g * 0.6;
    thread = smoothstep(0.40, 0.92, thread + 0.20 * ripple);
    float shine = 0.0;
    for (int i = 1; i <= 14; i++) {
      float k = float(i) / 14.0;
      shine += min(max(glowAt(vPlace + away * reach * k * (0.4 + 0.6 * k)).x - 38.0, 0.0), 1100.0) * exp(-2.4 * k) * k;
    }
    col += SODIUM * shine * (0.07 + 2.6 * thread * thread) * (0.10 + mirror) * 0.0036 + SODIUM * 0.00005 * glowAt(vPlace).y;
    gl_FragColor = vec4(aired(col, far, vPlace) * uShow, 1.0);
  }
`;

/** Stars, and the thin shell of air along the edge of the planet */
export const SKY_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec2 vScreen;
  uniform mat3 uLook;
  uniform float uTan, uDip, uPixel, uShow;
  uniform vec3 uMoon;
  vec3 hash(vec3 p) {
    p = fract(p * vec3(0.1031, 0.1030, 0.0973));
    p += dot(p, p.yxz + 33.33);
    return fract((p.xxy + p.yxx) * p.zyx);
  }
  void main() {
    vec3 d = normalize(uLook * vec3(vScreen * uTan, 1.0));
    float up = asin(clamp(d.y, -1.0, 1.0)) + uDip; // angle above the horizon
    float moonside = 0.55 + 0.45 * dot(normalize(d.xz), normalize(uMoon.xz));
    vec3 c = vec3(0.020, 0.044, 0.095) * exp(-max(up, 0.0) / 0.020) * moonside
           + vec3(0.0035, 0.0085, 0.022) * exp(-max(up, 0.0) / 0.085)
           + vec3(0.010, 0.026, 0.014) * exp(-pow((up - 0.052) / 0.010, 2.0)) * (0.6 + 0.4 * moonside);
    // One star at most in each cell of a grid drawn on a cube
    vec3 s = d * 34.0, cell = floor(s), r = hash(cell);
    vec3 at = normalize(cell + 0.2 + 0.6 * hash(cell + 7.0));
    float off = length(d - at) / max(uPixel, 1e-5);
    float mag = pow(r.x, 14.0) * 0.9 + 0.05 * step(0.6, r.x);
    c += mix(vec3(0.7, 0.8, 1.0), vec3(1.0, 0.85, 0.7), r.y) * mag * exp(-off * off * 0.9) * smoothstep(0.0, 0.10, up);
    gl_FragColor = vec4(c * (0.25 + 0.75 * uShow), 1.0);
  }
`;

const CELLS = /* glsl */ `
  uniform sampler2D uCells; // village x and z, workers' lights before and now
  uniform float uPixels;    // drawing buffer pixels per unit, one unit away
  uniform float uSharp;
  ivec2 cellAt(float c) { int i = int(c + 0.5); return ivec2(i % ${COLS}, i / ${COLS}); }
  // Beyond the horizon, and in the mist
  float clear(vec2 p, float far) {
    float edge = sqrt(max(uEye.y, 0.2) / uBend);
    return (1.0 - smoothstep(0.85, 1.15, far / edge)) * (1.0 - 0.8 * mistAt(p, far * 0.0016)) * exp(-far * 0.0030);
  }
`;

/** Where the lights stand, and the houses with them */
const HOMES = GROUND + CELLS + /* glsl */ `
  attribute vec4 aRand;
  float wave(float a, float k, float s) { return sin(a * k + s * 6.283 * k); }
  // Where in its town a light stands, and how near the middle
  float crowd(float cell) { vec4 t = texelFetch(uCells, cellAt(cell), 0); return mix(t.z, t.w, uMix); }
  vec3 place(float cell) {
    vec4 t = texelFetch(uCells, cellAt(cell), 0);
    float n = mix(t.z, t.w, uMix), seed = fract(cell * 0.6180339);
    float R = 0.052 * sqrt(n + 7.0);
    float a = aRand.y * 6.28318, r = 0.40 * pow(-log(1.0 - 0.985 * aRand.x), 0.95); // crowded in the middle, thinning out without an edge
    vec2 o;
    float kind = aRand.z;
    if (kind > 0.88 && n > 60.0) {
      // Along the roads out of town
      float many = 3.0 + floor(seed * 4.0), way = floor(aRand.y * many);
      a = (way + 0.5 + 0.32 * sin(41.0 * seed + way * 2.4)) / many * 6.28318 + seed * 6.0;
      a += 0.5 * r * sin(17.0 * seed + way * 1.7);
      r *= 1.2 + 0.4 * sin(29.0 * seed + way * 3.1);
      o = R * r * vec2(cos(a), sin(a)) + (0.02 + 0.22 * R * r) * (fract(aRand.zw * 91.7) - 0.5);
    } else {
      r *= 0.92 + 0.20 * wave(a, 3.0, seed) + 0.13 * wave(a, 5.0, seed * 1.7) + 0.07 * wave(a, 9.0, seed * 2.3);
      o = R * r * vec2(cos(a), sin(a));
    }
    // Nobody lives in the sea
    for (int i = 0; i < 4; i++) if (textureLod(uTerrain, (t.xy + o) / ${LAND}, 0.0).r < 0.012) o *= 0.45;
    return vec3(t.xy + o, r);
  }
  vec2 farmstead(float cell) {
    vec2 v = texelFetch(uCells, cellAt(cell), 0).xy;
    float a = aRand.y * 6.28318;
    vec2 o = (aRand.z < 0.62 ? 0.20 * aRand.x : 0.80 * sqrt(aRand.x)) * vec2(cos(a), sin(a));
    if (textureLod(uTerrain, (v + o) / ${LAND}, 0.0).r < 0.012) o *= 0.1;
    return v + o;
  }
`;
/** A lamp is a small bright point with a faint wide glow round it. Far off only the point is left. */
const LAMP = /* glsl */ `
  varying vec3 vColour;
  varying vec2 vSize; // of the point and of its glow, as parts of the sprite
  void lamp(vec3 w, float far, float size, vec3 colour) {
    gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
    // Tested a little nearer, because far off the ground hides what stands on it too soon
    vec4 near = projectionMatrix * viewMatrix * vec4(mix(w, uEye, min(0.3, mix(0.03, 0.35, smoothstep(2.0, 12.0, far)) / far)), 1.0);
    gl_Position.z = near.z / near.w * gl_Position.w;
    float point = max(0.85 * uSharp, min(0.0020 * size * uPixels / far, 1.9 * uSharp)), glow = min(0.016 * size * uPixels / far, 24.0 * uSharp);
    gl_PointSize = 2.0 * max(2.5 * point, glow > 2.0 * point ? 2.4 * glow : 0.0);
    vSize = 2.0 * vec2(point, glow) / gl_PointSize;
    vColour = colour;
    if (max(colour.r, colour.b) < 0.002) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  }
`;
export const LIGHT_VERTEX = HOMES + LAMP + /* glsl */ `
  attribute vec3 aHome;  // the cell it left, the cell it belongs to, and when it set out
  uniform float uGain;   // fewer lights are each made brighter
  uniform float uFarms;  // the first lights are farms, which stay where they are
  void main() {
    bool farm = float(gl_VertexID) < uFarms;
    vec3 p;
    float bright, many = 0.0, moving = 0.0;
    if (farm) {
      p = vec3(farmstead(aHome.y), 1.0);
      bright = 0.34;
    } else {
      p = place(aHome.y);
      many = crowd(aHome.y);
      bright = 0.55 + 0.75 * smoothstep(8.0, 400.0, many);
      if (aHome.x != aHome.y) {
        vec3 q = place(aHome.x);
        float t = clamp((uClock - aHome.z) / (1.6 + 0.12 * distance(p.xy, q.xy)), 0.0, 1.0);
        t = t * t * (3.0 - 2.0 * t);
        moving = 4.0 * t * (1.0 - t);
        vec2 side = (p.yx - q.yx) * vec2(1.0, -1.0) * 0.12 * (aRand.w - 0.5);
        p = vec3(mix(q.xy, p.xy, t) + side * moving, mix(q.z, p.z, t));
      }
    }
    vec3 w = bent(p.xy, heightAt(p.xy) + 0.005);
    float far = length(w - uEye);
    float mag = 0.35 + 1.6 * pow(aRand.w, 3.0);
    // A light keeps its strength as it shrinks to a point. From high up the eye opens, so it falls off slower than it would.
    float flux = 0.42 * uGain * bright * mag * pow(18.0 / (far + 4.0), 0.72) * clear(p.xy, far);
    float pick = fract(aRand.w * 57.31 + aRand.z * 13.7);
    float middle = farm ? 0.0 : smoothstep(0.55, 0.05, p.z);
    vec3 tint = mix(vec3(1.0, 0.50, 0.17), vec3(1.0, 0.70, 0.36), fract(pick * 7.3));
    tint = mix(tint, vec3(0.80, 0.90, 1.0), step(pick, 0.04 * smoothstep(40.0, 200.0, many) + 0.33 * middle * smoothstep(150.0, 900.0, many)));
    tint = mix(tint, vec3(1.0, 0.62, 0.28), 0.8 * moving);
    // From low down the houses have windows of their own, and fewer have a lamp outside as well
    flux *= mix(step(0.72, fract(aRand.w * 23.7)), 1.0, smoothstep(2.0, 7.0, far));
    // In a town whose streets are drawn, these are the windows between the lamps
    flux *= 1.0 - 0.4 * smoothstep(150.0, 400.0, many) * smoothstep(34.0, 22.0, far);
    lamp(w, far, 0.7 + 0.3 * mag, tint * flux * (1.0 - 0.45 * moving) * uShow);
  }
`;
export const LIGHT_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec3 vColour;
  varying vec2 vSize;
  void main() {
    vec2 q = gl_PointCoord * 2.0 - 1.0;
    float r2 = dot(q, q);
    if (r2 > 1.0) discard;
    float glow = vSize.y > 2.0 * vSize.x ? 0.13 * exp(-r2 / (vSize.y * vSize.y) * 1.6) : 0.0;
    gl_FragColor = vec4(vColour * (1.25 * exp(-r2 / (vSize.x * vSize.x) * 1.1) + glow) * (1.0 - r2), 1.0);
  }
`;

/** Lamps along the streets of the few towns nearest to the camera */
export const STREET_VERTEX = GROUND + CELLS + LAMP + /* glsl */ `
  attribute vec4 aLamp;      // x, z, strength (above 2 on an avenue), and the size of town that lights it
  uniform vec4 uTowns, uLaid; // the cell of each town, and how far its streets have faded in
  uniform float uMost;
  void main() {
    int slot = int(float(gl_VertexID) / uMost);
    vec4 t = texelFetch(uCells, cellAt(max(uTowns[slot], 0.0)), 0);
    float reach = 0.047 * sqrt(mix(t.z, t.w, uMix));
    float lit = uLaid[slot] * smoothstep(reach, 0.7 * reach, aLamp.w);
    if (lit <= 0.0 || aLamp.z <= 0.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
    vec3 w = bent(aLamp.xy, heightAt(aLamp.xy) + 0.008);
    float far = length(w - uEye), middle = exp(-3.2 * aLamp.w / reach);
    float avenue = step(2.0, aLamp.z), strength = aLamp.z - 2.0 * avenue;
    vec3 tint = mix(vec3(1.0, 0.45, 0.11), vec3(1.0, 0.74, 0.42), clamp(0.9 * middle + 0.30 * avenue, 0.0, 1.0));
    // Newer lamps, cool and white, mostly in the middle
    tint = mix(tint, vec3(0.80, 0.91, 1.12), step(1.0 - 0.05 - 0.30 * middle, fract(aLamp.x * 517.3 + aLamp.y * 291.7)));
    float flux = strength * (0.11 + 0.95 * middle + 0.26 * avenue) * pow(18.0 / (far + 4.0), 0.72) * 1.35 * smoothstep(40.0, 24.0, far);
    lamp(w, far, 0.8 + 0.4 * avenue, tint * flux * lit * clear(aLamp.xy, far) * uShow);
  }
`;

/** Light that hangs in the air above a town */
export const HAZE_VERTEX = GROUND + CELLS + /* glsl */ `
  attribute float aCell;
  varying vec2 vAt;
  varying float vLight, vUp;
  void main() {
    vec4 t = texelFetch(uCells, cellAt(aCell), 0);
    float n = mix(t.z, t.w, uMix), reach = 0.047 * sqrt(n);
    vec3 w = bent(t.xy, 0.25 * reach);
    float far = length(w - uEye);
    vAt = position.xy;
    vUp = uEye.y;
    vLight = smoothstep(60.0, 2500.0, n) * mix(0.3, 1.0, smoothstep(60.0, 20.0, far)) * clear(t.xy, far) * uShow;
    vec4 c = viewMatrix * vec4(w, 1.0);
    c.xy += position.xy * reach * vec2(2.4, 1.5);
    gl_Position = projectionMatrix * c;
  }
`;
export const HAZE_FRAGMENT = /* glsl */ `
  precision highp float;
  uniform sampler2D uNoise;
  varying vec2 vAt;
  varying float vLight, vUp;
  void main() {
    float r2 = dot(vAt, vAt);
    float haze = max(exp(-3.2 * r2) - 0.04, 0.0) * vLight * mix(0.018, 0.045, smoothstep(14.0, 30.0, vUp));
    // A little noise, or so faint a glow would show steps
    gl_FragColor = vec4(vec3(1.0, 0.50, 0.17) * haze * (0.94 + 0.12 * texture2D(uNoise, gl_FragCoord.xy / 256.0).r), 1.0);
  }
`;

/** Thin cloud below the camera, silver from above and gold over the towns */
export const CLOUD_VERTEX = GROUND + OVER_LAND + /* glsl */ `
  uniform float uHorizon;
  void main() {
    vPlace = uEye.xz + uHorizon * 1.2 * position.y * position.y * vec2(cos(position.x), sin(position.x));
    vWorld = bent(vPlace, 4.5);
    gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
  }
`;
export const CLOUD_FRAGMENT = AIR + /* glsl */ `
  float thick(vec2 p) {
    p += vec2(0.22, 0.07) * uClock;
    return 0.56 * texture2D(uCloud, p * 0.0083).b + 0.29 * texture2D(uCloud, p * 0.029 + 0.3).a + 0.15 * texture2D(uCloud, p * 0.093).r;
  }
  void main() {
    float far = length(vWorld - uEye), d = thick(vPlace);
    float a = smoothstep(0.50, 0.80, d);
    if (a <= 0.0) discard;
    float lit = clamp(0.5 + 3.0 * (d - thick(vPlace + 1.1 * normalize(uMoon.xz))), 0.0, 1.0);
    vec2 g = glowAt(vPlace);
    vec3 c = MOON * (0.008 + 0.036 * lit) + SODIUM * min(0.10, 0.00045 * max(g.y - 38.0, 0.0));
    // Seen only from well above it, and thinner towards the horizon
    a *= 0.62 * smoothstep(12.0, 26.0, uEye.y) * exp(-far * 0.004);
    gl_FragColor = vec4(c * uShow, 1.0) * a;
  }
`;

/** Houses, trees and river mist, only round the village where a flight begins */
export const HOUSE_VERTEX = HOMES + /* glsl */ `
  attribute vec2 aHouse; // its cell, and whether it is a farm
  varying vec3 vAt, vFace, vNormal;
  varying float vKind;
  void main() {
    vec2 p = aHouse.y > 0.5 ? farmstead(aHouse.x) : place(aHouse.x).xy;
    float size = (0.8 + 0.5 * aRand.w) * smoothstep(14.0, 8.0, distance(vec3(p.x, 0.0, p.y), uEye));
    float a = fract(aHouse.x * 0.6180339) * 6.283 + 1.5708 * floor(aRand.w * 37.0) + 0.5 * (aRand.z - 0.5), c = cos(a), s = sin(a);
    vAt = position;
    vFace = normal;
    vKind = aRand.w;
    vNormal = vec3(c * normal.x - s * normal.z, normal.y, s * normal.x + c * normal.z);
    vec3 q = position * size;
    vec3 w = bent(p + vec2(c * q.x - s * q.z, s * q.x + c * q.z), heightAt(p) - 0.0015 + q.y);
    gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
  }
`;
export const HOUSE_FRAGMENT = /* glsl */ `
  precision highp float;
  uniform sampler2D uCloud;
  uniform vec3 uMoon;
  uniform float uShow;
  varying vec3 vAt, vFace, vNormal;
  varying float vKind;
  void main() {
    float moon = max(dot(normalize(vNormal), uMoon), 0.0), roof = step(0.3, vFace.y);
    float along = abs(vFace.x) > 0.5 ? vAt.z : vAt.x;
    // Old tiles and plaster: no surface is one even colour
    float worn = 0.35 + 1.3 * texture2D(uCloud, vec2(along, vAt.y) * vec2(9.0, 14.0) + vKind * 17.0).r;
    float courses = 1.0 - 0.35 * roof * smoothstep(0.5, 0.1, fwidth(vAt.y) / 0.0011) * (0.5 + 0.5 * sin(vAt.y * 5700.0));
    vec3 c = vec3(0.42, 0.62, 1.0) * worn * courses * (mix(0.0025, 0.013, roof) + mix(0.030, 0.13, roof) * moon * moon);
    // The ridge and the eaves catch the moon
    c += vec3(0.42, 0.62, 1.0) * roof * 0.05 * smoothstep(0.0174, 0.0184, vAt.y);
    // Lamplight from the lane climbs the walls and just reaches the eaves
    c += vec3(1.0, 0.44, 0.11) * worn * step(0.35, fract(vKind * 53.0)) * (1.0 - roof) * 0.10 * exp(-vAt.y / 0.004) * (0.55 + 0.45 * sin(along * 260.0 + vKind * 40.0));
    vec2 grid = vec2(along / 0.0058 + 0.5 + 0.3 * vKind, (vAt.y - 0.0050) / 0.006 + 0.5), pane = abs(fract(grid) - 0.5), soft = fwidth(grid);
    vec2 in2 = smoothstep(vec2(0.14, 0.19) + soft, vec2(0.14, 0.19) - soft, pane);
    float draw = fract(sin(dot(floor(grid) + 7.0 * vFace.xz, vec2(12.9, 78.2)) + vKind * 91.0) * 437.5);
    // Behind some curtains the light is low
    c += vec3(1.0, 0.50, 0.15) * (0.35 + 1.9 * fract(draw * 7.0)) * in2.x * in2.y * step(0.55, draw) * (1.0 - roof) * step(0.0, grid.y) * step(grid.y, 1.0);
    gl_FragColor = vec4(c * uShow, 1.0);
  }
`;
/** Light from doors and windows, lying on the ground round each house */
export const POOL_VERTEX = HOMES + /* glsl */ `
  attribute vec2 aHouse;
  varying vec2 vAt, vPlace;
  varying float vLight;
  void main() {
    vec2 p = aHouse.y > 0.5 ? farmstead(aHouse.x) : place(aHouse.x).xy;
    float a = aRand.w * 97.0;
    vPlace = p + 0.010 * vec2(cos(a), sin(a)) + position.xy * (0.026 + 0.026 * aRand.z);
    vAt = position.xy;
    vec3 w = bent(vPlace, heightAt(vPlace) + 0.0008);
    vLight = (0.25 + 0.75 * step(0.5, fract(aRand.w * 53.0))) * smoothstep(9.0, 4.0, distance(w, uEye)) * uShow;
    gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
  }
`;
export const POOL_FRAGMENT = /* glsl */ `
  precision highp float;
  uniform sampler2D uCloud;
  varying vec2 vAt, vPlace;
  varying float vLight;
  void main() {
    float r2 = dot(vAt, vAt);
    float rough = 0.25 + 1.3 * texture2D(uCloud, vPlace * 5.0).r * texture2D(uCloud, vPlace * 1.7).g * 1.6;
    gl_FragColor = vec4(vec3(1.0, 0.44, 0.11) * 0.24 * exp(-5.0 * r2) * max(1.0 - r2, 0.0) * rough * vLight, 1.0);
  }
`;
export const TREE_VERTEX = GROUND + /* glsl */ `
  attribute vec4 aTree; // x, z, its size, and its own number
  attribute float aWarm; // how much lamplight reaches it
  varying vec2 vAt;
  varying float vOwn, vWarm;
  void main() {
    vec3 base = bent(aTree.xy, heightAt(aTree.xy) - 0.001);
    vec3 look = base - uEye;
    float size = aTree.z * smoothstep(12.0, 7.0, length(look));
    vec2 right = normalize(vec2(-look.z, look.x) + 1e-5);
    vAt = position.xy;
    vOwn = aTree.w;
    vWarm = aWarm;
    vec3 w = base + vec3(right.x, 0.0, right.y) * position.x * size * 1.25 + vec3(0.0, size * 1.25 * (position.y + 1.0), 0.0);
    gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
  }
`;
export const TREE_FRAGMENT = /* glsl */ `
  precision highp float;
  uniform sampler2D uCloud;
  uniform float uShow;
  varying vec2 vAt;
  varying float vOwn, vWarm;
  // How far inside the crown: a few boughs, with twigs and leaves that break up the edge
  float crown(vec2 q) {
    vec2 seat = vec2(fract(vOwn * 13.7), fract(vOwn * 37.1));
    float boughs = texture2D(uCloud, q * 0.045 + seat).r, twigs = texture2D(uCloud, q * 0.17 + seat.yx).g, leaves = texture2D(uCloud, q * 0.52 + seat).b;
    float broad = 0.66 - length((q - vec2(0.12 * (seat.x - 0.5), 0.14)) * vec2(1.05 + 0.4 * seat.y, 1.05));
    // Firs and poplars: narrow, and drooping in tiers
    float tall = 0.42 * (0.92 - q.y) * (0.8 + 0.2 * sin(q.y * 26.0 + 5.0 * boughs)) - abs(q.x) * 1.15 - 0.5 * max(-0.72 - q.y, 0.0);
    float a = mix(broad, tall, step(0.72, vOwn));
    a += 1.15 * (boughs - 0.54) * mix(1.0, 0.25, step(0.72, vOwn)) + 0.70 * (twigs - 0.52) + 0.42 * (leaves - 0.5) + 0.22 * (texture2D(uCloud, q * 1.6 + seat).a - 0.5);
    // Never bare, and never cut off by the edge of the picture it is drawn on
    a = max(a, step(vOwn, 0.72) * (0.34 - length(q - vec2(0.0, 0.1)) + 0.5 * (twigs - 0.5)));
    return a - 1.6 * smoothstep(0.62, 1.0, max(abs(q.x), q.y));
  }
  void main() {
    float in1 = crown(vAt), trunk = 0.045 + 0.02 * vAt.y - abs(vAt.x + 0.03 * sin(vAt.y * 5.0));
    trunk = min(trunk, -vAt.y) * 3.0;
    float d = max(in1, trunk), soft = max(fwidth(d), 0.02);
    float a = smoothstep(-soft, soft, d);
    if (a < 0.02) discard;
    // The moon is behind them, so only the thin outer leaves on top let it through
    float up = in1 - crown(vAt + vec2(0.05, 0.13));
    float rim = smoothstep(0.02, 0.30, up) * smoothstep(0.42, 0.0, in1) * step(0.0, in1);
    vec3 c = vec3(0.0010, 0.0017, 0.0030) + vec3(0.42, 0.66, 1.0) * 0.036 * rim;
    c += vec3(1.0, 0.44, 0.11) * vWarm * 0.055 * smoothstep(0.3, -0.9, vAt.y) * (0.3 + texture2D(uCloud, vAt * 0.4 + vOwn).a);
    gl_FragColor = vec4(c * uShow, a);
  }
`;
export const MIST_VERTEX = GROUND + /* glsl */ `
  attribute vec4 aPuff; // x, z, its size (less than 0 for smoke from a chimney), and where in the noise it is cut from
  varying vec2 vAt;
  varying float vLight, vPhase, vSmoke;
  void main() {
    vSmoke = step(aPuff.z, 0.0);
    vec2 p = aPuff.xy + (1.0 - vSmoke) * 0.05 * sin(uClock * 0.11 + aPuff.w * 6.0);
    vec4 c = viewMatrix * vec4(bent(p, heightAt(p) + mix(0.022, 0.018, vSmoke)), 1.0);
    vAt = position.xy;
    vPhase = aPuff.w;
    // It thins out before you fly through it, and again once you are above it
    vLight = mix(smoothstep(0.15, 0.6, -c.z), smoothstep(0.08, 0.2, -c.z), vSmoke) * smoothstep(2.4, 0.7, uEye.y) * uShow;
    c.xy += vSmoke > 0.5 ? vec2(position.x * 0.5, position.y + 1.0) * -aPuff.z : position.xy * aPuff.z * vec2(1.0, 0.13);
    gl_Position = projectionMatrix * c;
  }
`;
export const MIST_FRAGMENT = /* glsl */ `
  precision highp float;
  uniform sampler2D uCloud;
  uniform float uClock;
  varying vec2 vAt;
  varying float vLight, vPhase, vSmoke;
  void main() {
    float r = max(1.0 - dot(vAt, vAt), 0.0);
    float a = r * r * smoothstep(0.25, 0.8, texture2D(uCloud, vAt * vec2(0.11, 0.035) + vPhase * 7.0 + uClock * 0.0025).r) * 0.46 * vLight;
    if (vSmoke > 0.5) {
      // It rises straight, then the night air bends it and spreads it thin
      float y = 0.5 * vAt.y + 0.5, curl = texture2D(uCloud, vec2(vPhase, 0.10 * y - uClock * 0.010)).g - 0.5;
      float x = (vAt.x - 0.6 * y * y - 0.9 * y * curl) / (0.035 + 0.26 * y);
      a = exp(-x * x) * (1.0 - y) * smoothstep(0.0, 0.05, y) * (0.35 + 1.1 * texture2D(uCloud, vec2(0.12 * vAt.x + vPhase, 0.16 * y - uClock * 0.022)).r) * 0.6 * vLight * step(abs(vAt.x), 0.999);
    }
    gl_FragColor = vec4(vec3(0.42, 0.62, 1.0) * 0.062, 1.0) * a;
  }
`;

/** Roads, and rivers when RIVER is defined: thin strips that never get narrower than about a pixel */
export const ROAD_VERTEX = GROUND + CELLS + /* glsl */ `
  attribute vec4 aEnds;  // a river's two ends, or a road's two cells and whether it is an old lane
  attribute vec2 aBusy;  // how bright it was and is, or how wide a river
  uniform sampler2D uBends;
  varying vec2 vAlong;   // across, −1 to 1, and along, in cells
  varying float vLight, vPx, vFar, vLane;
  varying vec2 vPlace;
  varying vec3 vWorld;
  // Where a road passes in a cell, and which way
  vec4 bend(float c) {
    vec4 a = texelFetch(uBends, cellAt(c), 0), b = texelFetch(uBends, cellAt(c) + ivec2(0, ${ROWS}), 0);
    if (dot(a.zw, b.zw) < 0.0) b.zw = -b.zw;
    return mix(a, b, uMix);
  }
  // The curve leaves along the road's direction there, or straight for the other end where roads meet
  vec2 leave(vec2 way, vec2 chord) {
    float k = dot(way, chord), l = max(length(chord), 1e-4);
    return mix(chord, way * sign(k) * l, smoothstep(0.2, 0.7, abs(k) / l));
  }
  void main() {
    float t = position.x;
    #ifdef RIVER
      vec2 p = mix(aEnds.xy, aEnds.zw, t * 1.04 - 0.02), way = aEnds.zw - aEnds.xy;
      float wide = aBusy.x, span = length(way);
      vLight = 1.0;
      vLane = 0.0;
    #else
      vec4 a = bend(aEnds.x), b = bend(aEnds.y);
      vec2 chord = b.xy - a.xy, m = leave(a.zw, chord), n = leave(b.zw, chord);
      vec2 p = mix(a.xy, b.xy, t * t * (3.0 - 2.0 * t)) + t * (1.0 - t) * ((1.0 - t) * m - t * n);
      vec2 way = 6.0 * t * (1.0 - t) * chord + (1.0 - t) * (1.0 - 3.0 * t) * m + t * (3.0 * t - 2.0) * n;
      float span = length(chord);
      p += 0.30 * (textureLod(uCloud, p * 0.043, 0.0).rg - 0.5);
      vLight = mix(aBusy.x, aBusy.y, uMix);
      float wide = 0.007 + 0.007 * vLight;
    #endif
    // It lies flat on the ground. Thinner than a pixel, it is drawn a pixel wide and fainter.
    way = normalize(way + 1e-5);
    vec3 look = bent(p, heightAt(p)) - uEye;
    vFar = length(look);
    #ifdef RIVER
      // Broader from low down, where a river to scale would be lost among the trees
      wide *= mix(1.0, 3.0, smoothstep(6.0, 2.0, vFar));
    #endif
    float side = dot(way, normalize(look.zx * vec2(1.0, -1.0) + 1e-5));
    float least = 0.75 * uSharp * vFar / uPixels * mix(1.0, 1.0 / clamp(-look.y / vFar, 0.25, 1.0), side * side);
    vPx = wide / max(wide, least);
    p += vec2(-way.y, way.x) * position.y * 1.9 * max(wide, least);
    vPlace = p;
    vWorld = bent(p, heightAt(p) + 0.001);
    #ifndef RIVER
      vLane = aEnds.z * smoothstep(12.0, 4.0, vFar);
    #endif
    if (max(vLight, vLane) < 0.012) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
    vAlong = vec2(position.y, t * span + aEnds.x * 0.37);
    vec4 c = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
    vec4 near = projectionMatrix * viewMatrix * vec4(mix(vWorld, uEye, min(0.3, mix(0.014, 0.4, smoothstep(1.0, 12.0, vFar)) / vFar)), 1.0);
    c.z = near.z / near.w * c.w;
    gl_Position = c;
    #ifndef RIVER
      vLight *= clear(p, vFar);
    #endif
  }
`;
export const ROAD_FRAGMENT = AIR + /* glsl */ `
  varying vec2 vAlong;
  varying float vLight, vPx, vFar, vLane;
  void main() {
    float across = exp(-vAlong.x * vAlong.x * 3.6);
    vec2 g = glowAt(vPlace);
    #ifdef RIVER
      vec3 look = normalize(vWorld - uEye), h = normalize(uMoon - look);
      float px = max(length(fwidth(vPlace)), 1e-4), tan2 = (1.0 - h.y * h.y) / max(h.y * h.y, 1e-3);
      // Slow currents, and small waves that catch the moon while they are large enough to see
      vec2 flow = vPlace + 0.03 * vec2(0.6, -0.4) * uClock;
      float current = texture2D(uCloud, vPlace * 0.7 + uClock * 0.003).r;
      float wave = texture2D(uCloud, flow * 2.6).g * 0.5 + texture2D(uCloud, flow.yx * 6.1 - uClock * 0.01).b * 0.5;
      float glint = mix(0.35, smoothstep(0.46, 0.78, wave), smoothstep(0.02, 0.004, px));
      float bank = 0.62 + 0.28 * (texture2D(uCloud, vPlace * 0.9).g - 0.5), edge = max(fwidth(vAlong.x), 0.05);
      float water = mix(across, smoothstep(bank + edge, bank - edge, abs(vAlong.x)), smoothstep(0.7, 1.0, vPx));
      float mirror = 0.04 + 0.96 * pow(1.0 - max(-look.y, 0.0), 5.0);
      // The banks stand dark in the water
      float open = mix(1.0, smoothstep(1.0, 0.45, abs(vAlong.x) / bank), smoothstep(0.8, 1.0, vPx));
      vec3 c = vec3(0.0006, 0.0014, 0.0034) + mirror * open * vec3(0.016, 0.034, 0.075);
      c += MOON * vec3(1.1, 1.05, 0.95) * open * exp(-tan2 / 0.14) * (0.016 + 0.07 * current + 0.75 * glint * (0.25 + current)) * mix(0.5, 1.0, vPx);
      // From higher up it mirrors a wide piece of bright sky, and is never darker than the land
      c += MOON * 0.020 * smoothstep(1.5, 6.0, vFar);
      c += SODIUM * 0.00010 * min(g.x, 900.0);
      float a = water * mix(0.45, 1.0, vPx) * (1.0 - mistAt(vPlace, vFar * 0.0016));
      a *= smoothstep(-0.03, 0.015, texture2D(uTerrain, vPlace / ${LAND}).r); // it ends at the sea
      gl_FragColor = vec4(c * exp(-vFar * 0.004) * uShow, 1.0) * a;
    #else
      // Lamps at uneven distances, some brighter, some missing. Too fine to tell apart, they become a thread of light.
      float s = vAlong.y * 13.0, k = floor(s), fine = fwidth(vAlong.y);
      vec4 r = texture2D(uNoise, (vec2(k, floor(k / 256.0) + 9.0) + 0.5) / 256.0, -9.0);
      float off = (s - k - 0.2 - 0.6 * r.x) / 13.0, wide = max(0.0035, 0.8 * fine);
      float post = exp(-off * off / (wide * wide)) * step(0.22, r.y) * (0.25 + 1.5 * r.z * r.z) * exp(-pow((vAlong.x - 0.5 * sign(r.w - 0.5) * vPx) * 1.9, 2.0));
      float patchy = 0.45 + 1.1 * texture2D(uCloud, vPlace * 0.11).b;
      float lamps = mix(post * 1.7, across * 0.42 * patchy, smoothstep(0.012, 0.028, fine));
      // Far from any town few are lit
      lamps *= mix(0.20, 1.0, smoothstep(30.0, 190.0, g.x));
      // Cars: white lights coming one way, red going the other
      float lane = vAlong.x * 2.2, u = vAlong.y * 2.3;
      float cw = max(fwidth(u) * 1.2, 0.02), near = smoothstep(0.16, 0.05, fwidth(u));
      // Some gaps between them are empty, so that they never march in step
      vec2 car = vec2(u - uClock * 0.30, u * 0.83 + uClock * 0.25), some = step(0.5, fract(sin(floor(car) * vec2(12.99, 78.23)) * 4375.5));
      float to = some.x * exp(-pow((fract(car.x) - 0.5) / cw, 2.0) - pow(lane - 0.55, 2.0) * 2.5);
      float fro = some.y * exp(-pow((fract(car.y) - 0.5) / cw, 2.0) - pow(lane + 0.55, 2.0) * 2.5);
      vec3 c = SODIUM * vec3(1.0, 1.15, 1.35) * lamps * mix(0.35, 1.0, vPx);
      c += near * 0.8 * (vec3(0.95, 0.95, 0.9) * to + vec3(1.0, 0.12, 0.05) * fro);
      c *= vLight * mix(0.35 + 0.65 * vLight, 0.75, vPx) * pow(22.0 / (vFar + 6.0), 0.4);
      // From low down, the pale track itself
      c += MOON * 0.016 * max(vLane, 0.6 * vLight * smoothstep(12.0, 4.0, vFar)) * smoothstep(0.62, 0.40, abs(vAlong.x)) * vPx;
      gl_FragColor = vec4(c * uShow, 1.0);
    #endif
  }
`;

/** The ring that opens where a town is moved to */
export const RING_VERTEX = GROUND + /* glsl */ `
  uniform vec3 uRing; // where, and how long ago
  varying vec2 vAt;
  void main() {
    vAt = position.xy;
    vec2 p = uRing.xy + position.xy * 2.6;
    gl_Position = projectionMatrix * viewMatrix * vec4(bent(p, heightAt(uRing.xy) + 0.05), 1.0);
  }
`;
export const RING_FRAGMENT = /* glsl */ `
  precision highp float;
  uniform vec3 uRing;
  varying vec2 vAt;
  void main() {
    float r = length(vAt), at = 0.9 * (1.0 - exp(-uRing.z * 1.1));
    float w = fwidth(r) * 1.1 + 0.004;
    float line = exp(-pow((r - at) / w, 2.0)) * exp(-uRing.z * 0.8);
    gl_FragColor = vec4(vec3(1.0, 0.86, 0.62) * 0.8 * line, 1.0);
  }
`;
