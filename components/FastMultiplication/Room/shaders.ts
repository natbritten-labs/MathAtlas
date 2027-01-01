import { GROW, PACE, SINK } from '@/lib/fast-multiplication/flowers';

const f = (x: number) => x.toFixed(6);

/**
 * The picture is measured in its own heights: x = 0 is the middle, y = 0 is the waterline, and up is positive.
 * Every spark is worked out on the graphics card from its number alone, with the formulas of lib/fast-multiplication/flowers.ts.
 */
const PLACE = /* glsl */ `
  uniform float uAspect;
  uniform float uHorizon; // the waterline, as a part of the height, from the bottom
  vec4 onScreen(vec2 p) { return vec4(p.x * 2.0 / uAspect, (p.y + uHorizon) * 2.0 - 1.0, 0.0, 1.0); }
`;

const SPARK = /* glsl */ `
  precision highp int;
  ${PLACE}
  uniform int uLevel;
  uniform int uDepth;
  uniform int uProducts;
  uniform vec3 uWays[23];
  uniform float uReach[6];
  uniform float uTurn;
  uniform float uSpin;
  uniform int uSalt;
  uniform float uNow;    // seconds since the first burst, below zero while the shell climbs
  uniform float uRise;   // how long it climbs
  uniform vec2 uFrom;
  uniform vec2 uMiddle;
  uniform mat3 uView;
  uniform float uSeen;
  uniform vec3 uTrunk;
  uniform vec3 uTip;
  uniform vec3 uCool;
  uniform float uBright[6]; // of each level: many sparks in a small space share the light between them
  uniform int uPick;     // a chosen last spark, or −1
  uniform float uOnly[23]; // how bright the part of each first star is
  varying vec3 vLight;
  varying float vAcross;
  uniform float uSize;

  float lot(int star, int salt) {
    uint x = uint(star) * 1664525u + uint(salt) * 1013904223u + 12345u;
    x = (x ^ (x >> 16)) * 0x45d9f3bu;
    x = (x ^ (x >> 13)) * 0x3c6ef35fu;
    return float((x ^ (x >> 16)) >> 8) / 16777216.0;
  }
  float fall(float t, float speed) { return speed * (t - ${f(SINK.ease)} * (1.0 - exp(-t / ${f(SINK.ease)}))); }

  int star;          // this star, among those of its level
  vec3 heading[6];   // what each burst adds, for a star that has flown for long
  float starts[7];   // when each burst happens; the last is the end of this star
  float own;
  void setOut(int id) {
    star = id;
    own = lot(id, uSalt + 3);
    int digits[6];
    int rest = id;
    for (int j = uLevel; j >= 1; j--) { digits[j] = rest % uProducts; rest /= uProducts; }
    int prefix = 0;
    starts[0] = 0.0;
    starts[1] = 0.0;
    for (int j = 1; j <= uLevel; j++) {
      prefix = prefix * uProducts + digits[j];
      float a = uSpin + float(j) * uTurn, c = cos(a), s = sin(a);
      vec3 way = uWays[digits[j]];
      heading[j] = uReach[j] * (1.0 + 0.1 * (lot(prefix, uSalt + 7) - 0.5)) * vec3(c * way.x - s * way.y, s * way.x + c * way.y, way.z);
      starts[j + 1] = starts[j] + ${f(PACE.step)} * (1.0 + ${f(PACE.unrest)} * (lot(prefix, uSalt) - 0.5));
    }
  }
  vec2 at(float t) {
    if (uLevel == 0) {
      float k = clamp(1.0 + t / uRise, 0.0, 1.0), up = 1.0 - pow(1.0 - k, 2.1);
      float sway = 0.0022 * sin(k * 23.0) * k * (1.0 - k);
      return vec2(mix(uFrom.x, uMiddle.x, k * (0.55 + 0.45 * k)) + sway, mix(uFrom.y, uMiddle.y, up));
    }
    vec3 p = vec3(0.0);
    for (int j = 1; j <= uLevel; j++) p += heading[j] * (1.0 - exp(-max(0.0, t - starts[j]) / ${f(PACE.slow)}));
    p = uView * p * (1.0 + ${f(GROW.most)} * (1.0 - exp(-max(0.0, t - float(uDepth) * ${f(PACE.step)}) / ${f(GROW.slow)})));
    vec2 q = p.xy * 1.6 / (1.6 - p.z);
    q.y -= fall(max(0.0, t), ${f(SINK.early)}) + fall(max(0.0, t - float(uDepth) * ${f(PACE.step)}), ${f(SINK.late)}) * (0.7 + 0.6 * own);
    return uMiddle + q;
  }
  bool last() { return uLevel == uDepth; }
  /** When a last spark burns out */
  float end() { return float(uDepth) * ${f(PACE.step)} + 5.0 + 6.5 * own; }
  float born() { return uLevel == 0 ? -uRise : starts[uLevel]; }
  float gone() { return last() ? end() : uLevel == 0 ? 0.0 : starts[uLevel + 1]; }

  /** On the way to the chosen spark */
  bool chosen() {
    if (uPick < 0) return false;
    int p = uPick;
    for (int j = uDepth; j > uLevel; j--) p /= uProducts;
    return p == star;
  }
  float share() {
    if (uLevel == 0) return 1.0;
    int first = star;
    for (int j = uLevel; j > 1; j--) first /= uProducts;
    return uOnly[first];
  }
  /** Gold at the stem, its own colour towards the tips, and deeper as it cools. The rim of the flower cools first. */
  vec3 ember(float age, vec2 p) {
    float along = float(uLevel) / float(max(uDepth, 1)), out_ = uLevel == 0 ? 0.0 : length(p - uMiddle) / uSize;
    vec3 c = mix(uTrunk, uTip, smoothstep(0.2, 1.0, along) * (0.55 + 0.45 * smoothstep(0.1, 0.7, out_)));
    float cold = smoothstep(0.4, 1.15, out_ + 0.30 * (own - 0.5)) * 0.95 + smoothstep(1.0, 7.0, age) * 0.6;
    return mix(c, uCool, min(1.0, cold) * along * along);
  }
`;

export const TRAIL_VERTEX = /* glsl */ `
  ${SPARK}
  attribute vec2 aAt; // along the trail, and its side
  uniform float uPixels; // in the height of the picture
  uniform float uSharp;  // drawn pixels for each pixel of the page
  uniform float uThick;
  void main() {
    setOut(gl_InstanceID);
    float from = born(), to = min(uNow, gone());
    if (last()) from = max(from, to - 3.4);
    if (uNow <= from || (last() && uNow > end() + 3.5)) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
    float bend = uLevel == 0 ? 1.0 : last() ? 1.35 : 2.0;
    float u = aAt.x, t = mix(from, to, pow(u, bend)), step_ = max(0.01, (to - from) * 0.02);
    vec2 p = at(t), ahead = at(t + step_), behind = at(t - step_);
    vec2 way = ahead - behind;
    way = length(way) > 1e-7 ? normalize(way) : vec2(0.0, 1.0);
    float age = uNow - t;
    p.y -= 0.00035 * min(age, 9.0) * min(age, 9.0) * (uLevel == 0 ? 0.0 : 1.0);
    bool picked = chosen();
    float wide = uThick * (uLevel == 0 ? 1.5 : uLevel == 1 ? 1.5 : uLevel == 2 ? 1.05 : 0.8);
    wide *= 0.55 + 0.45 * u;
    if (picked) wide = max(wide * 1.3, 1.5);
    float half_ = wide * uSharp * 0.5 + 1.0; // and one pixel for its soft edge
    p += vec2(-way.y, way.x) * aAt.y * half_ / uPixels;
    vAcross = aAt.y * half_;
    gl_Position = onScreen(p);

    float stay = uLevel == 0 ? 15.0 : last() ? 1.7 : uLevel == 1 ? 15.0 : uLevel == 2 ? 11.0 : 6.0;
    float glow = exp(-age / stay);
    // Glitter: a trail is made of grains that burn unevenly
    glow *= 0.72 + 0.56 * lot(star * 31 + int(u * 14.0), uSalt + 11);
    if (last()) glow *= smoothstep(0.0, 0.35, u) * (1.0 - smoothstep(end() - 2.6, end(), uNow)) * (1.0 - 0.4 * smoothstep(1.2, 5.0, uNow - float(uDepth) * ${f(PACE.step)}));
    else glow *= 1.0 - 0.6 * smoothstep(0.0, 0.5, 1.0 - u) * (uLevel == 0 ? 1.0 : 0.25);
    if (uLevel == 0) glow *= smoothstep(0.0, 0.18, u) * 0.75;
    glow *= smoothstep(from, from + 0.5, uNow);
    // Sparks are not alike: a few burn bright, and most are faint
    float vivid = uLevel < 2 ? 1.0 : 0.20 + 5.2 * pow(lot(star, uSalt + 19), 5.0);
    vec3 c = ember(age, p) * uBright[uLevel] * vivid * share();
    // The hottest grains, next to the star, are nearly silver
    c = mix(c, vec3(1.0, 0.93, 0.80) * max(c.r, max(c.g, c.b)), (uLevel < 3 ? 0.55 : 0.16) * exp(-age / 0.22));
    if (uPick >= 0) c = picked ? vec3(1.5, 1.4, 1.2) / max(glow, 0.25) : c * 0.42;
    vLight = c * glow * uSeen * min(1.0, wide * uSharp);
  }
`;
export const TRAIL_FRAGMENT = /* glsl */ `
  varying vec3 vLight;
  varying float vAcross;
  uniform float uSharp;
  void main() {
    float d = vAcross / max(0.62 * uSharp, 0.62);
    gl_FragColor = vec4(vLight * exp(-d * d * 1.15), 0.0);
  }
`;

/** The stars themselves */
export const STAR_VERTEX = /* glsl */ `
  ${SPARK}
  uniform float uSharp;
  uniform float uTime;
  uniform float uThick;
  varying float vSize;
  void main() {
    setOut(gl_VertexID);
    vAcross = 0.0;
    float from = born(), to = gone();
    bool picked = last() && star == uPick;
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    if (uNow <= from || (uNow > to + 0.5 && !picked)) return;
    vec2 p = at(min(uNow, to + 0.5));
    gl_Position = onScreen(p);
    float few = uLevel <= 1 ? 1.0 : 0.0;
    float size = uLevel == 0 ? 15.0 : uLevel == 1 ? 34.0 : uLevel == 2 ? 13.0 : uLevel == 3 ? 6.0 : 3.0;
    if (picked) size = 34.0;
    size *= uThick;
    float light = smoothstep(from, from + mix(0.35, 0.6, few), uNow) * (1.0 - smoothstep(to - (last() ? 2.0 : 0.15), to + (last() ? 0.0 : 0.5), uNow));
    light *= 0.80 + 0.20 * sin(uTime * (5.0 + 6.0 * own) + own * 50.0);
    if (last()) light *= mix(1.0, 0.45, smoothstep(from + 0.5, from + 5.0, uNow));
    // Silver tips, but only on the sparks that burn brightest
    float vivid = uLevel < 2 ? 1.0 : 0.16 + 3.4 * pow(lot(star, uSalt + 19), 6.0);
    vec3 c = mix(ember(uNow - from, p), vec3(1.0, 0.94, 0.84), uLevel < 3 ? 0.6 : 0.72 * smoothstep(0.5, 2.2, vivid)) * uBright[uLevel] * 1.75 * vivid * share();
    if (uPick >= 0) c *= picked ? 0.0 : 0.3;
    if (picked) { c = vec3(1.5, 1.4, 1.2); light = 1.0; }
    vLight = c * light * uSeen;
    vSize = size * uSharp;
    gl_PointSize = vSize;
  }
`;
export const STAR_FRAGMENT = /* glsl */ `
  varying vec3 vLight;
  varying float vSize;
  void main() {
    float r = length(gl_PointCoord - 0.5) * 2.0;
    if (r > 1.0) discard;
    float big = smoothstep(7.0, 20.0, vSize), fall = 1.0 - r;
    float small_ = exp(-r * r * 3.2);
    float jewel = 1.35 * exp(-r * r * 75.0) + 0.16 * exp(-r * r * 9.0) + 0.05 * fall * fall;
    gl_FragColor = vec4(vLight * mix(small_, jewel, big), 0.0);
  }
`;

/** Numbers written in small lights */
export const LAMP_VERTEX = /* glsl */ `
  ${PLACE}
  attribute vec4 aLamp; // where, which part of the sum it belongs to, its own number
  uniform float uParts[8];
  uniform vec3 uPlace;  // of the writing, and its size
  uniform float uSharp;
  uniform float uTime;
  varying vec3 vLight;
  varying float vSize;
  void main() {
    int part = int(aLamp.z);
    float own = aLamp.w, lit = uParts[part];
    vec2 p = uPlace.xy + aLamp.xy * uPlace.z;
    gl_Position = lit > 0.003 ? onScreen(p) : vec4(2.0, 2.0, 2.0, 1.0);
    vec3 c = part >= 6 ? vec3(0.95, 0.93, 0.90) : part == 5 ? vec3(0.55, 0.60, 0.70) : part >= 3 ? vec3(0.42, 0.72, 1.0) : vec3(1.0, 0.66, 0.26);
    vLight = c * lit * (0.62 + 0.5 * own) * (0.88 + 0.12 * sin(uTime * (1.5 + 3.0 * own) + own * 40.0));
    vSize = (part == 5 ? 2.4 : 3.4) * uSharp * clamp(uPlace.z * 2.0, 0.8, 1.3);
    gl_PointSize = vSize;
  }
`;

export const FILL_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;
/** A smaller copy of the fire, from which the smoke takes its light */
export const COPY_FRAGMENT = /* glsl */ `
  varying vec2 vUv;
  uniform sampler2D uFire;
  uniform vec2 uCell;
  void main() {
    vec3 c = vec3(0.0);
    for (int i = -1; i <= 1; i += 2) for (int j = -1; j <= 1; j += 2) c += min(texture2D(uFire, vUv + vec2(i, j) * uCell).rgb, vec3(3.0));
    gl_FragColor = vec4(c * 0.25, 1.0);
  }
`;

export const HARBOUR_FRAGMENT = /* glsl */ `
  varying vec2 vUv;
  uniform sampler2D uFire;
  uniform sampler2D uSoft;
  uniform sampler2D uShore;  // lamps, what the fire can light, other lamps, and how solid it is
  uniform sampler2D uBoats;  // the same for what floats in front
  uniform sampler2D uNoise;
  uniform float uAspect;
  uniform float uHorizon;
  uniform float uTime;
  uniform float uSquash;     // the mirror image is drawn a little shorter, so that the whole flower finds room in the water
  uniform vec2 uShoreSize;   // half its width and its height
  uniform vec2 uBoatSize;
  uniform vec4 uSmoke[6];    // middle, radius, and how thick
  uniform vec4 uFigures[2]; // where, how dark, and one over their size
  uniform float uOpen;
  uniform float uPixels;

  vec3 held(vec3 c) { float p = max(c.r, max(c.g, c.b)); return c * (1.0 - exp(-p * 1.15)) / max(p, 1e-4); }
  float noise(vec2 p) { // smooth between its dots, so that no creases show
    vec2 q = p * 256.0 - 0.5, i = floor(q), f = fract(q);
    return textureLod(uNoise, (i + f * f * (3.0 - 2.0 * f) + 0.5) / 256.0, 0.0).r;
  }
  vec2 uvOf(vec2 p) { return vec2(p.x / uAspect + 0.5, p.y + uHorizon); }

  float puffs(vec2 p) {
    vec2 drift = vec2(uTime * 0.0035, -uTime * 0.0007);
    vec2 q = p * 0.024 - drift * 0.15;
    float sum = 0.0, part = 0.5;
    for (int i = 0; i < 5; i++) { // billows: round at their edges, as smoke is
      sum += part * (1.0 - abs(2.0 * noise(q) - 1.0));
      q = mat2(0.8, 0.6, -0.6, 0.8) * q * 1.93 + 0.137;
      part *= 0.52;
    }
    return smoothstep(0.34, 0.92, sum);
  }
  /** Everything above the water except the crisp sparks */
  vec3 air(vec2 p, float coarse) {
    float up = max(p.y, 0.0);
    vec3 c = mix(vec3(0.0022, 0.0078, 0.0205), vec3(0.0005, 0.0012, 0.0050), smoothstep(0.0, 0.48, up));
    // The lights of the town glow in the air above it
    c += (vec3(0.034, 0.0165, 0.0065) * exp(-up * 26.0) + vec3(0.0075, 0.0052, 0.0060) * exp(-up * 9.0)) * (0.45 + 0.55 * smoothstep(0.12, 0.75, abs(p.x)));
    c *= 0.82 + 0.5 * noise(vec2(p.x * 0.10 - uTime * 0.0006, p.y * 0.34) + 0.2);
    vec2 uv = uvOf(p);
    vec3 near = textureLod(uSoft, uv, 3.2).rgb, wide = textureLod(uSoft, uv, 5.0).rgb, far = textureLod(uSoft, uv, 6.6).rgb;
    float thick = 0.0;
    for (int i = 0; i < 6; i++) {
      vec2 d = (p - uSmoke[i].xy) / max(uSmoke[i].z, 1e-3);
      thick += uSmoke[i].w * exp(-dot(d, d) * 1.5);
    }
    float puff = puffs(p);
    vec3 lit = near * 0.06 + wide * 0.30 + far * 0.62;
    lit = max(mix(vec3(dot(lit, vec3(0.3, 0.5, 0.2))), lit, 1.55), 0.0); // thin smoke, not mud
    c += held(lit * (0.05 + 1.35 * thick * puff)) * 0.55 + vec3(0.0030, 0.0036, 0.0050) * thick * puff;
    return c;
  }
  vec3 stars(vec2 p) {
    vec2 g = p * 62.0, i = floor(g), q = fract(g) - 0.5;
    vec4 n = texture2D(uNoise, (i + 0.5) / 256.0);
    vec4 m = texture2D(uNoise, (i.yx + vec2(91.5, 37.5)) / 256.0);
    float there = step(0.90, fract(n.g * 7.0 + m.r * 5.0));
    vec2 d = q - (vec2(fract(m.g * 9.0), fract(m.b * 9.0)) - 0.5) * 0.7;
    float size = 1.05 * 62.0 / uPixels;
    return mix(vec3(0.6, 0.75, 1.0), vec3(1.0, 0.8, 0.6), fract(n.b * 9.0)) * there * exp(-dot(d, d) / (size * size)) * pow(fract(m.a * 11.0), 4.0) * 0.45 * smoothstep(0.03, 0.30, p.y);
  }
  vec4 shore(vec2 p) {
    vec2 uv = vec2(p.x / uShoreSize.x * 0.5 + 0.5, p.y / uShoreSize.y);
    if (uv.y > 1.0 || uv.y < 0.0) return vec4(0.0);
    return texture2D(uShore, uv);
  }
  vec3 town(vec4 s, vec2 p) {
    vec3 light = textureLod(uSoft, uvOf(vec2(p.x, p.y + 0.12)), 5.5).rgb;
    return vec3(0.0006, 0.0010, 0.0022) + s.g * (vec3(0.0016, 0.0026, 0.0054) + held(light) * 0.24) + vec3(1.0, 0.56, 0.20) * s.r * s.r * 2.1 + vec3(0.75, 0.16, 0.10) * s.b * s.b;
  }
  void main() {
    vec2 p = vec2((vUv.x - 0.5) * uAspect, vUv.y - uHorizon);
    vec3 c;
    if (p.y >= 0.0) {
      c = air(p, 0.0) + stars(p);
      vec4 s = shore(p);
      c = mix(c, town(s, p), s.a);
      c += held(texture2D(uFire, vUv).rgb);
    } else {
      // Waves are as long as they are near, and close to the horizon they are too small to see one by one
      float down = -p.y, far = 0.055 / (down + 0.0045);
      vec2 on = vec2(p.x * far, far) * 1.0;
      vec2 tilt = vec2(0.0);
      float size = log2(far * 1.3), whole = floor(size);
      for (int k = 0; k < 4; k++) {
        float o = whole + float(k), scale = exp2(-o), part = smoothstep(0.0, 1.0, o - size + 1.0) * smoothstep(4.0, 2.0, o - size);
        vec2 q = on * scale * vec2(0.30, 0.55) + vec2(o * 0.37, o * 0.61);
        vec2 move = vec2(0.011, 0.017) * uTime * (0.7 + 0.15 * float(k));
        tilt += ((texture2D(uNoise, q * 0.42 + move).rg - 0.5) + 0.7 * (texture2D(uNoise, q * vec2(0.9, 1.3) - move * 1.4).ba - 0.5)) * part;
      }
      float breeze = smoothstep(0.30, 0.72, noise(vec2(p.x * 0.5, log(down + 0.01) * 0.11) + uTime * 0.0012));
      tilt *= mix(0.55, 1.15, breeze);
      float stretch = 0.012 + 0.085 * down;
      vec2 mirror = vec2(p.x + tilt.x * stretch * 0.34, down / uSquash + tilt.y * stretch * 1.5);
      vec3 seen = vec3(0.0);
      float smear = (0.0028 + 0.016 * down) * (0.6 + 0.8 * breeze);
      float shake = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5, sum = 0.0;
      for (int k = 0; k < 7; k++) {
        float t = (float(k) + shake - 3.0) / 3.0, w = 1.0 - 0.7 * t * t;
        vec2 m = vec2(mirror.x, max(mirror.y + t * smear, 0.0));
        vec3 l = texture2D(uFire, uvOf(m)).rgb;
        vec4 s = shore(m);
        l += s.a * (vec3(1.0, 0.56, 0.20) * s.r * s.r + vec3(0.75, 0.16, 0.10) * s.b * s.b) * 2.6;
        seen += l * w;
        sum += w;
      }
      seen = held(seen / sum * 1.25);
      for (int i = 0; i < 2; i++) { // calm dark water under the figures
        vec2 d = (p - uFigures[i].xy) / vec2(0.135, 0.046) * uFigures[i].w;
        seen *= 1.0 - 0.86 * uFigures[i].z * exp(-dot(d * d, d * d));
      }
      vec3 sky = air(vec2(mirror.x, max(mirror.y, 0.0)), 1.0);
      vec4 s = shore(vec2(mirror.x, max(mirror.y, 0.0)));
      sky = mix(sky, vec3(0.0022, 0.0032, 0.0060), s.a * 0.85);
      // The facets that lean towards the viewer show the dark water itself
      float face = clamp(0.80 - 1.5 * tilt.y - 0.55 * down, 0.10, 1.0);
      c = (seen + sky * 0.9) * face + vec3(0.0003, 0.0014, 0.0032) * (0.5 + 1.6 * down);
      vec3 spread = held(textureLod(uSoft, uvOf(vec2(mirror.x, down / uSquash)), 5.0).rgb);
      c += spread * 0.10 * smoothstep(0.02, 0.45, tilt.y + 0.12);
      c += vec3(0.012, 0.016, 0.024) * exp(-down * 130.0) * 0.5;
    }
    // Boats at their moorings, each on its own mirror image
    vec2 b = vec2(p.x / uBoatSize.x * 0.5 + 0.5, (p.y + uBoatSize.y * 0.6) / uBoatSize.y);
    if (b.y > 0.0 && b.y < 1.0) {
      vec4 s = texture2D(uBoats, b);
      c = mix(c, town(s, p) * vec3(0.9, 0.95, 1.1), s.a);
    }
    gl_FragColor = vec4(c * uOpen, 1.0);
  }
`;
