/** Two families of glass. Every block has its own tone and strength, which depend only on its place. */
const STAINS = /* glsl */ `
  const vec3 COBALT = vec3(3.10, 1.85, 0.62), AQUA = vec3(1.90, 0.42, 0.62);
  const vec3 HONEY = vec3(0.12, 0.62, 2.30), AMBER = vec3(0.62, 1.60, 3.20);
  float hash(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
  float noise(vec3 p) {
    vec3 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
      mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
  }
  /** What one unit of this block takes out of white light. kind holds the shares of the two cubes. */
  vec3 stainOf(vec2 kind, vec3 cell) {
    float tone = hash(cell + 71.0), strong = hash(cell + 83.0);
    vec3 first = mix(HONEY, AMBER, tone * tone), second = mix(COBALT, AQUA, smoothstep(0.30, 0.95, tone));
    return (kind.x * first + kind.y * second) * mix(0.55, 1.35, strong) * (strong < 0.09 ? 0.45 : 1.0);
  }
  vec3 tilt(vec3 cell) { return vec3(hash(cell + 5.0), hash(cell + 6.0), hash(cell + 7.0)) - 0.5; }
`;

/** Up to three stacks of blocks: the finished cube, and the two it is made from */
const STACKS = /* glsl */ `
  precision highp sampler3D;
  uniform sampler3D uCells;
  uniform vec3 uAtlas;      // size of that texture in cells
  uniform vec3 uSun;        // the way sunlight travels
  uniform vec3 uPos[3];     // middle of the underside
  uniform vec2 uTurn;       // cosine and sine
  uniform float uBlock[3];
  uniform vec3 uSize[3];
  uniform vec3 uOff[3];
  uniform float uFade[3];
  uniform float uTall[3];   // how high the blocks reach while the stack is being filled or emptied
  uniform float uSolid[3];  // 0 reads the texture, 1 and 2 are all of one colour
  uniform float uDense;     // strength of the glass in one block

  vec3 toLocal(vec3 v) { return vec3(uTurn.x * v.x - uTurn.y * v.z, v.y, uTurn.y * v.x + uTurn.x * v.z); }
  vec3 toWorld(vec3 v) { return vec3(uTurn.x * v.x + uTurn.y * v.z, v.y, -uTurn.y * v.x + uTurn.x * v.z); }
  vec3 inStack(int i, vec3 p) { return toLocal(p - uPos[i]) / uBlock[i] + vec3(uSize[i].x, 0.0, uSize[i].z) * 0.5; }
  vec2 slab(vec3 o, vec3 d, vec3 size, out vec3 near) {
    vec3 inv = 1.0 / (d + vec3(equal(d, vec3(0.0))) * 1e-6);
    vec3 a = -o * inv, b = (size - o) * inv;
    near = min(a, b);
    vec3 far = max(a, b);
    return vec2(max(near.x, max(near.y, near.z)), min(far.x, min(far.y, far.z)));
  }
  /** A block's place counted from the top corner, which stays the same when its list moves or the cube grows */
  vec3 placeIn(int i, vec3 cell) { return floor(uOff[i] + uSize[i] + 0.5) - 1.0 - cell; }
  vec2 cellAt(int i, vec3 cell, float lod) {
    if (uSolid[i] > 0.5) return uSolid[i] < 1.5 ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
    return textureLod(uCells, (cell + 0.5) / uAtlas, lod).rg;
  }
`;

/** The sun's own view: what each ray brings out of the glass on the far side */
export const SUN_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;
export const SUN_FRAGMENT = /* glsl */ `
  ${STAINS}
  ${STACKS}
  varying vec2 vUv;
  uniform vec3 uCentre, uAcross, uUp;
  uniform float uReach, uOpen, uCoarse, uLod, uStain;
  void main() {
    vec2 q = (vUv * 2.0 - 1.0) * uReach;
    vec3 ro = uCentre + uAcross * q.x + uUp * q.y - uSun * 30.0;
    vec3 T = vec3(1.0);
    float hit = 0.0;
    for (int i = 0; i < 3; i++) {
      if (uFade[i] < 0.003) continue;
      vec3 o = inStack(i, ro), d = toLocal(uSun) / uBlock[i];
      vec3 near;
      vec2 span = slab(o, d, uSize[i], near);
      if (span.y <= span.x) continue;
      hit = max(hit, uFade[i]);
      // Large cubes are read a few blocks at a time
      vec3 g = (o + d * (span.x + 1e-5) + uOff[i]) / uCoarse, v = d / uCoarse;
      vec3 cell = floor(g), step_ = sign(v), dt = 1.0 / max(abs(v), 1e-6), next = (step_ * (cell - g) + step_ * 0.5 + 0.5) * dt;
      float t = 0.0, end = span.y - span.x;
      vec3 sigma = vec3(0.0);
      for (int k = 0; k < 130; k++) {
        float stop = min(next.x, min(next.y, next.z));
        float leave = min(stop, end);
        vec2 kind = cellAt(i, cell * uCoarse + (uCoarse - 1.0) * 0.5, uLod);
        float l = (leave - t) * length(d) * uBlock[i] / uBlock[i];
        sigma += stainOf(kind, placeIn(i, floor(cell * uCoarse))) * l;
        t = leave;
        if (stop >= end) break;
        vec3 pick = step(next, vec3(stop));
        cell += pick * step_;
        next += pick * dt;
      }
      // One block already gives its colour, and many do not turn the light black
      vec3 through = exp(-sigma * uStain * pow(max(dot(sigma, vec3(0.333)), 1e-3), -0.52));
      // Each block gathers the light a little towards its middle as it leaves
      vec3 out_ = fract(o + d * span.y - d * 1e-5 + uOff[i]);
      vec3 near3 = min(out_, 1.0 - out_);
      vec3 size = uSize[i], e = abs(o + d * span.y - size * 0.5) / (size * 0.5);
      float rim = e.x > max(e.y, e.z) ? min(near3.y, near3.z) : e.y > e.z ? min(near3.x, near3.z) : min(near3.x, near3.y);
      float full = dot(cellAt(i, floor(o + d * (span.y - 1e-4 / length(d)) + uOff[i]), 0.0), vec2(1.0));
      through *= mix(1.0, 0.30 + 1.15 * smoothstep(0.01, 0.10, rim) - 0.32 * smoothstep(0.10, 0.5, rim), full * step(uCoarse, 1.5));
      T *= mix(vec3(1.0), through, uFade[i]);
    }
    // The open shutter: a tall window with two bars
    vec2 w = abs(q - vec2(0.0, 0.1)) / vec2(1.45, 1.25);
    float pane = (1.0 - smoothstep(0.94, 1.0, max(w.x, w.y))) * smoothstep(0.012, 0.03, min(abs(abs(q.x) - 0.5), abs(q.y - 0.1)));
    gl_FragColor = vec4(T * mix(pane * uOpen, 1.0, hit), hit);
  }
`;

/** Blocks in the air: solid pieces of glass that hide one another, and their shadows for the sun */
export const FLIER_VERTEX = /* glsl */ `
  attribute vec3 aPos, aFrom;
  attribute vec4 aSpin, aTo; // the places it leaves and goes to give it its tone
  attribute vec3 aLook; // width, colour, and whether the cube hides it
  uniform float uSide;
  varying vec3 vIn, vDir, vNormalIn;
  varying float vFar;
  flat varying vec3 vFrom;
  flat varying vec4 vTo;
  flat varying vec4 vSpin;
  flat varying float vKind;
  uniform vec3 uEye;
  uniform float uFlat; // 1 when the sun looks
  uniform float uThin; // tiles are thinner than blocks
  uniform vec3 uSun;
  vec3 spin(vec4 q, vec3 v) { return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
  void main() {
    vec4 back = vec4(-aSpin.xyz, aSpin.w);
    vIn = position * vec3(1.0, 1.0, uThin);
    vec3 world = aPos + spin(aSpin, vIn * aLook.x);
    vNormalIn = normal;
    vFar = length(world - uEye);
    vDir = spin(back, mix(world - uEye, uSun, uFlat));
    vFrom = aFrom;
    vTo = aTo;
    vSpin = aSpin;
    vKind = aLook.y;
    gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.0);
    if (uSide > -0.5 && abs(aLook.z - uSide) > 0.5) gl_Position = vec4(0.0, 0.0, 2.0, 1.0);
  }
`;
export const FLIER_FRAGMENT = /* glsl */ `
  ${STAINS}
  uniform float uMode; // 0 tints sunlight, 1 is the block itself
  uniform float uSide, uDense, uShine, uThin, uRows, uWide;
  uniform vec3 uSun;
  uniform sampler2D uRoom;
  varying vec3 vIn, vDir, vNormalIn;
  varying float vFar;
  flat varying vec3 vFrom;
  flat varying vec4 vTo;
  flat varying vec4 vSpin;
  flat varying float vKind;
  float edge(vec3 p) { vec3 e = vec3(0.5, 0.5, 0.5 * uThin) - abs(p); return e.x < min(e.y, e.z) ? min(e.y, e.z) : e.y < e.z ? min(e.x, e.z) : min(e.x, e.y); }
  vec3 spin(vec4 q, vec3 v) { return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
  void main() {
    vec3 d = normalize(vDir);
    vec3 inv = 1.0 / (d + vec3(equal(d, vec3(0.0))) * 1e-6);
    vec3 h = vec3(0.5, 0.5, 0.5 * uThin), far = max((-h - vIn) * inv, (h - vIn) * inv);
    float l = clamp(min(far.x, min(far.y, far.z)), 0.0, 1.8);
    vec2 kind = vKind < 1.5 ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
    vec3 sigma = mix(stainOf(kind, vFrom), stainOf(kind, vTo.xyz), vTo.w);
    if (uMode < 0.5) { gl_FragColor = vec4(exp(-sigma * l * uDense * 1.5) * 0.95, 1.0); return; }
    float front = edge(vIn), back = edge(vIn + d * l), px = fwidth(front) + 1e-4;
    vec3 tint = exp(-sigma), n = spin(vSpin, vNormalIn), away = spin(vSpin, d);
    float line = 1.0 - smoothstep(0.0, 0.022 + px, abs(front - 0.05)), joint = 1.0 - smoothstep(0.008, 0.025 + px, front), inner = 1.0 - smoothstep(0.02, 0.06 + px, back);
    vec2 uv = gl_FragCoord.xy / vec2(uWide, uRows) + n.xy * 0.035;
    vec3 behind = uSide > 0.5 ? texture2D(uRoom, clamp(uv, 0.01, 0.99)).rgb : vec3(0.16, 0.15, 0.14);
    float lit = 0.46 + 0.5 * max(-dot(n, uSun), 0.0) + 0.30 * max(dot(away, -uSun), 0.0);
    vec3 c = behind * exp(-sigma * (0.25 + l) * 0.8) * 0.8;
    c += tint * lit * (0.28 + 0.42 * l) * (0.82 + 0.36 * noise(vIn * 2.4 + vTo.xyz));
    c += mix(tint, vec3(1.0, 0.95, 0.86), 0.45) * (line * (0.16 + 0.55 * lit) + inner * 0.10);
    c *= 1.0 - 0.55 * joint;
    float fres = 0.05 + 0.6 * pow(1.0 - clamp(-dot(d, vNormalIn), 0.0, 1.0), 4.0);
    c += vec3(0.85, 0.90, 0.95) * fres * (0.10 + 0.4 * max(n.y, 0.0));
    gl_FragColor = vec4(uSide > 0.5 ? mix(texture2D(uRoom, gl_FragCoord.xy / vec2(uWide, uRows)).rgb, c, uShine) : c * uShine, uSide > 0.5 ? 1.0 : vFar);
  }
`;

/** What the sun's view says about any point in the air or on a wall */
const LIT = /* glsl */ `
  uniform sampler2D uSunMap;
  uniform vec3 uCentre, uAcross, uUp;
  uniform float uReach, uOpen, uMapScale;
  uniform float uClock;
  uniform vec4 uHole;    // corner of the one empty place, and 1 if its light comes out clean
  vec2 sunUv(vec3 p) { p -= uCentre; return vec2(dot(p, uAcross), dot(p, uUp)) / uReach * 0.5 + 0.5; }
  /** Light at p: behind the glass it has the colour of the glass, and in front of it very little is drawn */
  vec3 lightAt(vec3 p, float before, float blur) {
    vec2 uv = sunUv(p);
    if (min(uv.x, uv.y) < 0.0 || max(uv.x, uv.y) > 1.0) return vec3(0.0);
    float away = dot(p - uCentre, uSun);
    // Sharp under the glass, softer the further the light has come
    float soft = log2(max(away - 0.45, 0.0) * 0.0135 * 512.0 * uMapScale / uReach + 1.0);
    vec3 c = textureLod(uSunMap, uv, max(soft, blur)).rgb;
    for (int i = 0; i < 3; i++) {
      if (uFade[i] < 0.01) continue;
      vec3 near;
      vec2 ahead = slab(inStack(i, p), toLocal(uSun) / uBlock[i], vec3(uSize[i].x, uTall[i], uSize[i].z), near);
      if (ahead.y > max(ahead.x, 0.0)) c = mix(c, vec3(max(before, uOpen)), uFade[i]);
    }
    return c;
  }
  /** Where p lies across the clean shaft: both numbers between −1 and 1 inside it */
  vec2 acrossShaft(vec3 q, vec3 s) {
    float back = (q.y - uSize[0].y) / s.y;
    return (q.xz - s.xz * back - uHole.xz) * 2.0 - 1.0;
  }
`;

const ROOM = /* glsl */ `
  uniform vec4 uPlinth;  // half width, height, half depth
  uniform vec4 uProps;   // where the window is, where the bench is (x and z), and how large the bench is now
  uniform float uDay, uGlow;
  uniform vec3 uGlowTint;
  const float WALL = -3.1;
  float soften = 0.0;    // how blurred the room looks, for the polish on the floor
  float box2(vec2 p, vec2 b) { vec2 d = abs(p) - b; return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0); }
  float fbm(vec3 p) { return noise(p) * 0.55 + noise(p * 2.1 + 7.0) * 0.28 + noise(p * 4.3 + 3.0) * 0.17; }
  void block(vec3 o, vec3 d, vec3 c, vec3 h, float id, inout float t, inout vec3 n, inout float kind, inout vec3 q) {
    vec3 near;
    vec2 s = slab(o - c + h, d, h * 2.0, near);
    if (s.y > s.x && s.x > 0.0 && s.x < t) { t = s.x; n = -sign(d) * step(near.yzx, near) * step(near.zxy, near); kind = id; q = (o + d * t - c) / h; }
  }
  /** A glassmaker's bench with a few finished blocks and plain panes, and a stool */
  void bench(vec3 ro, vec3 rd, inout float t, inout vec3 n, inout float kind, inout vec3 q) {
    float s = uProps.w;
    vec3 o = (ro - vec3(uProps.y, 0.0, uProps.z)) / s, near;
    float u = t / s;
    vec2 all_ = slab(o + vec3(1.15, 0.0, 0.5), rd, vec3(2.3, 1.05, 1.15), near);
    if (all_.y < max(all_.x, 0.0)) return;
    block(o, rd, vec3(0.0, 0.47, -0.22), vec3(1.05, 0.028, 0.24), 4.0, u, n, kind, q);
    block(o, rd, vec3(0.0, 0.13, -0.22), vec3(0.94, 0.014, 0.16), 4.0, u, n, kind, q);
    block(o, rd, vec3(0.0, 0.415, -0.01), vec3(0.94, 0.03, 0.012), 4.0, u, n, kind, q);
    for (int i = 0; i < 4; i++) {
      vec2 side = vec2(i < 2 ? -1.0 : 1.0, i == 0 || i == 2 ? -1.0 : 1.0);
      block(o, rd, vec3(0.93 * side.x, 0.22, -0.22 + 0.18 * side.y), vec3(0.034, 0.22, 0.034), 4.0, u, n, kind, q);
      block(o, rd, vec3(-0.52 + 0.115 * side.x, 0.145, 0.34 + 0.115 * side.y), vec3(0.015, 0.145, 0.015), 4.0, u, n, kind, q);
    }
    block(o, rd, vec3(-0.52, 0.305, 0.34), vec3(0.155, 0.017, 0.155), 4.0, u, n, kind, q);
    // Small things are lost in the polish
    if (soften > 0.0) { t = min(t, u * s); return; }
    block(o, rd, vec3(-0.70, 0.5535, -0.20), vec3(0.0555), 5.0, u, n, kind, q);
    block(o, rd, vec3(-0.55, 0.5535, -0.26), vec3(0.0555), 6.0, u, n, kind, q);
    block(o, rd, vec3(-0.645, 0.6645, -0.23), vec3(0.0555), 6.0, u, n, kind, q);
    block(o, rd, vec3(0.05, 0.5535, -0.16), vec3(0.0555), 5.0, u, n, kind, q);
    block(o, rd, vec3(0.52, 0.73, -0.40), vec3(0.17, 0.232, 0.007), 7.0, u, n, kind, q);
    block(o, rd, vec3(0.70, 0.68, -0.36), vec3(0.15, 0.182, 0.007), 8.0, u, n, kind, q);
    t = min(t, u * s);
  }
  /** The tall window, set deep in the wall. Alpha is 0 on the wall itself. */
  vec4 window(vec3 ro, vec3 rd) {
    vec3 p = ro + rd * ((WALL - ro.z) / rd.z);
    vec2 a = p.xy - vec2(uProps.x, 1.72);
    float outer = box2(a, vec2(0.43, 1.25));
    if (outer > soften) return vec4(0.0);
    vec3 b = ro + rd * ((WALL - 0.30 - ro.z) / rd.z);
    vec2 c = b.xy - vec2(uProps.x, 1.74);
    float in_ = box2(c, vec2(0.34, 1.16)), px = length(b - ro) * 0.0011 + soften;
    // The sloping sides of the opening catch the most light
    vec3 side = vec3(1.25, 1.00, 0.70) * (0.50 + 0.35 * smoothstep(0.10, 0.0, in_)) * (c.y < -1.16 ? 1.15 : c.x > 0.0 ? 1.0 : 0.66) * (0.9 + 0.2 * noise(vec3(p.xy * 14.0, 1.0)));
    float cloud = fbm(vec3(c * vec2(2.2, 1.4), 4.0));
    vec3 sky = mix(vec3(1.95, 1.50, 0.92), vec3(0.95, 1.20, 1.45), smoothstep(-1.1, 0.6, c.y)) * (0.92 + 0.45 * cloud);
    // Old panes are not quite alike
    vec2 pane = vec2(floor((c.x + 0.34) / 0.2267), floor(c.y / 0.29));
    sky *= 0.86 + 0.24 * hash(vec3(pane, 2.0));
    float bar = min(abs(mod(c.x + 0.34 + 0.1133, 0.2267) - 0.1133), abs(mod(c.y + 0.145, 0.29) - 0.145));
    sky *= mix(0.03 + 0.97 * smoothstep(0.0065 - px, 0.0065 + px, bar), 0.88, step(0.001, soften));
    return vec4(mix(sky, side, smoothstep(-px, px, in_)), 1.0 - smoothstep(-soften - 1e-4, soften, outer));
  }
  /** Daylight without the sun: cool from the window, warm from sunlit stone */
  vec3 daylight(vec3 p, vec3 n) {
    vec3 w = vec3(uProps.x, 1.5, WALL + 0.12) - p;
    float far2 = dot(w, w);
    float cool = (0.18 + max(dot(n, w) / sqrt(far2), 0.0)) / (0.75 + far2);
    vec3 warm = vec3(1.10, 0.35, 0.9) - p;
    float glow = (0.35 + 0.65 * max(dot(n, normalize(warm)), 0.0)) / (1.6 + dot(warm, warm));
    return vec3(0.200, 0.160, 0.122) + vec3(0.80, 0.90, 1.0) * cool * 1.35 + vec3(1.0, 0.66, 0.36) * glow * 0.95;
  }
`;

const SCREEN_RAY = /* glsl */ `
  varying vec2 vUv;
  uniform mat4 uInverse;
  uniform vec3 uEye;
  vec3 rayAt(vec2 uv) { vec4 a = uInverse * vec4(uv * 2.0 - 1.0, 1.0, 1.0); return normalize(a.xyz / a.w - uEye); }
`;

/** A quick look through the blocks, for reflections on the floor */
const GLANCE = /* glsl */ `
  uniform float uLod;
  uniform sampler3D uInside;
  vec3 lightIn(int i, vec3 q) {
    vec3 u = clamp(q / uSize[i], 0.045, 0.955);
    return texture(uInside, vec3((u.x + float(i)) / 3.0, u.y, u.z)).rgb;
  }
  vec4 glance(vec3 p, vec3 rd, float limit) {
    vec4 best = vec4(0.0);
    for (int i = 0; i < 3; i++) {
      if (uFade[i] < 0.01) continue;
      vec3 o = inStack(i, p), d = toLocal(rd) / uBlock[i], near;
      vec2 span = slab(o, d, uSize[i], near);
      if (span.y <= max(span.x, 0.0) || span.x > limit) continue;
      // In large cubes several blocks are taken together
      float many = max(1.0, uSize[i].x / 20.0);
      vec3 g = (o + d * max(span.x, 0.0) + d * 1e-4) / many, v = d / many, cell = floor(g), way = sign(v);
      vec3 dt = 1.0 / max(abs(v), 1e-6), next = (way * (cell - g) + way * 0.5 + 0.5) * dt, c = vec3(0.0);
      float T = 1.0, t = 0.0, end = span.y - max(span.x, 0.0);
      for (int k = 0; k < 9; k++) {
        float stop = min(next.x, min(next.y, next.z));
        vec3 mid = (cell + 0.5) * many;
        vec2 kind = cellAt(i, floor(mid + uOff[i]), uLod);
        float a = (kind.x + kind.y) * (1.0 - exp(-1.3 * (min(stop, end) - t) * length(v)));
        c += T * a * exp(-stainOf(kind, placeIn(i, floor(mid + uOff[i])))) * lightIn(i, mid);
        T *= 1.0 - a;
        t = stop;
        if (t > end || T < 0.05) break;
        vec3 pick = step(next, vec3(stop));
        cell += pick * way;
        next += pick * dt;
      }
      best = mix(best, vec4(c, 1.0 - T), uFade[i] * step(best.a, 1.0 - T));
    }
    return best;
  }
`;

/** The workshop, with the coloured light that falls into it. Alpha keeps the distance. */
export const ROOM_FRAGMENT = /* glsl */ `
  ${STAINS}
  ${STACKS}
  ${LIT}
  ${ROOM}
  ${SCREEN_RAY}
  ${GLANCE}
  /** What lies along this ray, lit. A floor that is looked at directly is polished afterwards. */
  vec3 look(vec3 ro, vec3 rd, out float t, out float kind, out vec3 n) {
    t = 60.0; kind = 0.0; n = vec3(0, 0, 1);
    vec3 q = vec3(0.0);
    if (rd.y < 0.0) { t = -ro.y / rd.y; n = vec3(0, 1, 0); kind = 1.0; }
    float tw = (WALL - ro.z) / rd.z;
    if (rd.z < 0.0 && tw < t) { t = tw; n = vec3(0, 0, 1); kind = 2.0; }
    vec3 near, d = toLocal(rd);
    vec2 s = slab(toLocal(ro) + vec3(uPlinth.x, 0.0, uPlinth.z), d, vec3(uPlinth.x * 2.0, uPlinth.y, uPlinth.z * 2.0), near);
    if (s.y > s.x && s.x > 0.0 && s.x < t) { t = s.x; kind = 3.0; n = toWorld(-sign(d) * step(near.yzx, near) * step(near.zxy, near)); }
    if (uProps.w > 0.08) bench(ro, rd, t, n, kind, q);
    vec3 p = ro + rd * t, albedo;
    vec4 pane = vec4(0.0);
    if (kind > 1.5 && kind < 2.5) { pane = window(ro, rd); if (pane.a > 0.999) return pane.rgb * uDay; }
    vec3 day = daylight(p, n), own = vec3(0.0);
    if (kind > 3.5 && kind < 4.5) {
      // Old wood, with the grain along the longer side
      float grain = fbm(vec3(p.x * 5.0, p.y * 40.0 + p.z * 60.0, 2.0));
      albedo = mix(vec3(0.15, 0.085, 0.048), vec3(0.34, 0.21, 0.125), grain);
    } else if (kind > 4.5) {
      vec2 two = kind < 5.5 ? vec2(1.0, 0.0) : kind < 6.5 ? vec2(0.0, 1.0) : vec2(0.0);
      vec3 tint = kind < 6.5 ? (two.x > 0.5 ? vec3(0.92, 0.50, 0.10) : vec3(0.10, 0.28, 0.62)) : kind < 7.5 ? vec3(0.66, 0.78, 0.76) : vec3(0.80, 0.68, 0.46);
      vec3 e = 1.0 - abs(q) + abs(n) * 9.0;
      float rim = 1.0 - smoothstep(0.05, 0.13, min(e.x, min(e.y, e.z)));
      albedo = tint * (kind < 6.5 ? 1.3 : 0.42);
      own = (tint * 0.10 + rim * mix(tint, vec3(1.0), 0.5) * 0.22) * uDay;
      if (kind > 6.5) own += vec3(0.05, 0.06, 0.062) * smoothstep(0.25, 0.0, abs(q.x + q.y * 0.5 - 0.2));
    } else if (kind > 2.5) {
      vec3 l = toLocal(p);
      albedo = mix(vec3(0.44, 0.395, 0.33), vec3(0.62, 0.565, 0.48), fbm(l * vec3(5.0, 9.0, 5.0))) * (0.86 + 0.16 * noise(l * 70.0));
      day *= 0.62 + 0.38 * smoothstep(0.0, uPlinth.y, p.y);
    } else if (kind > 1.5) {
      // Limewash: broad brush strokes over an uneven wall, worn off low down
      float cloud = fbm(vec3(p.xy * vec2(0.9, 1.1), 2.0)), brush = noise(vec3(p.x * 7.0 + 2.0 * noise(vec3(p.xy * 3.0, 1.0)), p.y * 21.0, 5.0)), cast_ = noise(vec3(p.xy * 17.0, 8.0));
      albedo = mix(vec3(0.54, 0.475, 0.39), vec3(0.74, 0.69, 0.60), cloud) * (0.86 + 0.16 * brush + 0.08 * cast_);
      albedo = mix(albedo, vec3(0.40, 0.31, 0.23), 0.55 * smoothstep(0.52, 0.66, fbm(vec3(p.xy * vec2(2.2, 3.4), 9.0))) * smoothstep(0.95, 0.15, p.y));
      float round_ = box2(p.xy - vec2(uProps.x, 1.72), vec2(0.43, 1.25));
      day += vec3(1.0, 0.84, 0.60) * 0.62 * exp(-round_ * 2.2);
      // The bench keeps light off the wall behind it
      vec2 b = (p.xy - vec2(uProps.y, 0.24 * uProps.w)) / uProps.w;
      day *= 1.0 - 0.45 * exp(-max(box2(b, vec2(1.0, 0.2)), 0.0) * 7.0) * step(0.08, uProps.w);
      day *= 0.55 + 0.45 * smoothstep(0.0, 0.5, p.y);
      // What the floor throws back, very soft
      vec2 back = vec2(0.30 + 0.20 * (p.x - 0.4), 0.22 + 0.30 * p.y);
      day += textureLod(uSunMap, back, 5.2).rgb * uGlow * 0.34 * exp(-pow((p.x - 1.5) * 0.75, 2.0)) * smoothstep(1.9, 0.2, p.y);
    } else {
      // Worn stone, laid in uneven courses
      vec2 g = mat2(0.94, 0.34, -0.34, 0.94) * p.xz / vec2(1.02, 0.72) + vec2(0.37, 0.18);
      g.x += 0.5 * mod(floor(g.y), 2.0) + 0.13 * hash(vec3(floor(g.y), 2.0, 2.0));
      vec2 f = min(fract(g), 1.0 - fract(g));
      float joint = smoothstep(0.003, 0.014 + t * 0.0016, min(f.x, f.y));
      float worn = fbm(vec3(p.xz * 2.6, hash(vec3(floor(g), 1.0)) * 9.0)), fine = noise(vec3(p.xz * 46.0, 1.0));
      albedo = mix(vec3(0.43, 0.36, 0.285), vec3(0.62, 0.55, 0.455), worn) * (0.80 + 0.12 * fine + 0.22 * hash(vec3(floor(g), 4.0))) * mix(0.60, 1.0, joint);
      vec3 l = toLocal(p);
      day *= 0.38 + 0.62 * smoothstep(-0.04, 0.45, box2(l.xz, uPlinth.xz));
      vec2 b = (p.xz - vec2(uProps.y, uProps.z - 0.22 * uProps.w)) / uProps.w;
      day *= 1.0 - 0.5 * exp(-max(box2(b, vec2(0.9, 0.15)), 0.0) * 5.0) * step(0.08, uProps.w);
    }
    // Uneven glass makes the light on the floor swim a little
    float away = max(dot(p - uCentre, uSun) - 0.4, 0.0);
    vec3 at = p;
    vec2 swim = vec2(noise(vec3(p.xz * 9.0, uClock * 0.22)), noise(vec3(p.zx * 9.0 + 4.0, uClock * 0.19 + 3.0))) - 0.5;
    at.xz += swim * 0.030 * min(away, 1.2);
    vec3 light = lightAt(at + n * 0.002, 0.0, 0.0);
    light = max(mix(vec3(dot(light, vec3(0.3, 0.5, 0.2))), light, 1.45), 0.0);
    float web = abs(noise(vec3(p.xz * 13.0 + swim * 2.0, uClock * 0.16)) - 0.5) * 2.0;
    light *= 0.84 + 0.62 * pow(1.0 - web, 5.0) * smoothstep(0.0, 0.7, away) * (1.0 - min(uOpen * 2.5, 0.8));
    // The clean patch is sharp at any size of cube
    if (uHole.w > 0.01) {
      vec3 h = inStack(0, p);
      vec2 e = abs(acrossShaft(h, toLocal(uSun)));
      float soft = 0.08 + 1.6 * t * 0.0012 / uBlock[0], grow = 1.0 + 1.2 * t * 0.0012 / uBlock[0];
      float m = (1.0 - smoothstep(grow - soft, grow + soft, e.x)) * (1.0 - smoothstep(grow - soft, grow + soft, e.y));
      if (h.y < uSize[0].y - 0.999) light = mix(light, vec3(2.5, 2.35, 2.05), m * uHole.w);
    }
    vec3 c = own + albedo * (day * uDay + light * max(-dot(uSun, n), 0.0) * vec3(3.9, 3.35, 2.9));
    vec3 to = vec3(0.0, uPlinth.y + 0.5, 0.0) - p;
    c += albedo * uGlowTint * uGlow * (0.35 + 0.65 * max(dot(normalize(to), n), 0.0)) / (0.6 + dot(to, to));
    return mix(c, pane.rgb * uDay, pane.a);
  }
  void main() {
    vec3 rd = rayAt(vUv), n;
    float t, kind;
    vec3 colour = look(uEye, rd, t, kind, n);
    if (kind > 0.5 && kind < 1.5) {
      // Centuries of feet have polished it
      vec3 p = uEye + rd * t, r = reflect(rd, n), m;
      float worn = fbm(vec3(p.xz * 1.9, 8.0));
      r.xz += (vec2(noise(vec3(p.xz * 11.0, 0.0)), noise(vec3(p.zx * 11.0, 6.0))) - 0.5) * vec2(0.008, 0.030);
      r = normalize(r);
      float f = (0.05 + 0.75 * pow(1.0 - max(-dot(rd, n), 0.0), 4.0)) * smoothstep(0.15, 0.75, worn) * 1.9, t2, k2;
      soften = 0.07;
      vec3 seen = look(p + n * 0.001, r, t2, k2, m);
      vec4 g = glance(p, r, t2);
      colour = mix(colour, mix(seen, g.rgb * 1.5, g.a), clamp(f, 0.0, 0.62));
    }
    // The upper part is kept dark for the words
    colour *= mix(1.0, 0.30, smoothstep(0.66, 0.96, vUv.y));
    gl_FragColor = vec4(colour, t);
  }
`;

/** The picture: air, glass, and the room behind them */
export const GLASS_FRAGMENT = /* glsl */ `
  ${STAINS}
  ${STACKS}
  ${LIT}
  ${SCREEN_RAY}
  ${GLANCE}
  uniform sampler2D uRoom;
  uniform vec4 uPick;    // a cell of the finished cube, and how brightly it shows
  uniform float uMilk, uPixel, uRing, uBeam, uDust, uDay, uTwice;
  uniform vec2 uTexel;
  uniform vec4 uGlint;   // the empty place of a large cube, and how brightly it sparkles
  const int STEPS = 60;

  /** The bright windows and the dark roof, as the polished faces see them */
  vec3 mirror(vec3 d) {
    vec3 c = mix(vec3(0.10, 0.08, 0.06), vec3(0.03, 0.03, 0.035), smoothstep(-0.1, 0.8, d.y));
    // One window behind the cube and one behind us
    vec2 a = vec2(dot(d, normalize(vec3(0.55, 0.0, -0.75))) + 0.15, d.y - 0.62), b = vec2(d.x + 0.16, d.y - 0.26);
    c += step(d.z, 0.5) * smoothstep(0.34, 0.28, abs(a.x)) * smoothstep(0.26, 0.2, abs(a.y)) * vec3(0.80, 0.92, 1.05) * 1.1 * smoothstep(0.012, 0.03, min(abs(a.x), abs(a.y)));
    c += step(0.5, d.z) * smoothstep(0.115, 0.095, abs(b.x)) * smoothstep(0.17, 0.15, abs(b.y)) * vec3(0.95, 0.96, 0.95) * 2.6 * smoothstep(0.006, 0.014, abs(b.y));
    return c * uDay;
  }

  /** All the blocks of one stack along this ray: light added, and what is left of the light behind */
  void stack(int i, vec3 ro, vec3 rd, vec2 span, vec3 near, inout vec3 C, inout vec3 T, inout vec2 bend, inout float entry) {
    float scale = uBlock[i];
    vec3 dir = toLocal(rd), low = uOff[i], top = uOff[i] + uSize[i];
    // One unit is the width of a block from here on
    vec3 p = inStack(i, ro) + dir / scale * max(span.x, 0.0) + low;
    vec3 axis = step(near.yzx, near) * step(near.zxy, near), way = sign(dir);
    vec3 cell = clamp(floor(p + dir * 1e-4), floor(low), ceil(top) - 1.0), toLight = -toLocal(uSun);
    float px = uPixel * max(span.x, 0.1) / scale, before = 0.0, layer = 0.0;
    float fine = 1.0 - smoothstep(0.26, 0.60, px), grid = 1.0 - smoothstep(0.34, 0.72, px);
    for (int k = 0; k < STEPS; k++) {
      if (any(lessThan(cell + 0.5, floor(low))) || any(greaterThan(cell + 0.5, ceil(top)))) break;
      vec2 kind = cellAt(i, cell, uLod);
      float full = clamp(kind.x + kind.y, 0.0, 1.0);
      vec3 f = clamp(p - cell, 0.0, 1.0), n = -way * axis;
      if (full > 0.01) {
        vec3 id = placeIn(i, cell), wavy = p - cell - id;
        float seed = hash(id + 11.0), outer = 1.0 - before;
        // Where on the face the ray comes in: distance to the joints, and the rounded edge beside them
        vec3 off = f - 0.5, side = sign(off), e3 = 0.5 - abs(off) + axis * 9.0;
        // Blocks that are cut by the edge of the picture's cube, like thin tiles, have their edge there
        e3 = min(e3, min(p - low, top - p) + axis * 9.0);
        vec3 corner = max(0.13 - e3, 0.0); // rounded corners
        float e = max(dot(corner, corner) > 0.0 ? 0.13 - length(corner) : min(e3.x, min(e3.y, e3.z)), 0.0), wide = 0.10;
        vec3 round_ = side * (1.0 - axis) * smoothstep(wide, 0.0, e3) * fine;
        vec3 wave = (vec3(noise(wavy * 1.9 + seed * 9.0), noise(wavy * 1.9 + 20.0), noise(wavy * 1.9 + 40.0)) - 0.5) * (1.0 - axis);
        vec3 lean = tilt(id) * (1.0 - axis) * fine;
        vec3 nn = normalize(n + lean * 0.16 + wave * 0.16 * fine + round_ * 0.85);
        float soft = px + 0.006 * layer;
        float joint = (1.0 - smoothstep(0.010, 0.022 + soft, e)) * grid;
        float line = (1.0 - smoothstep(0.0, 0.014 + soft, abs(e - 0.045))) * fine;
        vec3 was = dir;
        if (outer > 0.5) {
          if (layer < 0.5) { entry = max(span.x, 0.0); bend = nn.xy * vec2(0.022, 0.016) * fine; }
          dir = refract(dir, nn, 1.0 / 1.34);
          if (dot(dir, dir) < 0.5) dir = was;
        } else dir = normalize(dir + lean * 0.10 / (1.0 + layer)); // each block passes on its own, slightly shifted view
        way = sign(dir);
        vec3 sigma = stainOf(kind, id), tint = exp(-sigma * mix(0.92, 1.0, seed));
        vec3 room_ = abs((step(vec3(0.0), dir) - f) / max(abs(dir), vec3(1e-6)));
        vec3 rest = abs((mix(low, top, step(0.0, dir)) - p) / max(abs(dir), vec3(1e-6)));
        float l = min(min(room_.x, min(room_.y, room_.z)), min(rest.x, min(rest.y, rest.z)));
        vec3 in_ = lightIn(i, cell + 0.5 - low);
        in_ *= 0.45 + 1.15 * in_;
        // Brighter on the side the sun comes from
        float slope = 0.66 + 1.05 * dot(off + dir * l * 0.5, toLight);
        float cast_ = mix(1.0, 0.72 + 0.56 * noise((wavy + dir * 0.35) * 2.7 + seed * 20.0), fine);
        vec3 body = tint * in_ * slope * cast_ * (0.34 + 0.46 * min(l, 1.2)) * uMilk;
        float catches = 0.16 + 1.25 * max(dot(round_, toLight), 0.0) + 0.5 * in_.g;
        vec3 edges = mix(tint, vec3(1.0, 0.95, 0.86), 0.42) * line * catches * (0.16 + in_ * 0.84) * mix(0.34, 0.95, outer);
        float ring = 1.0 + 2.6 * uRing * exp(-pow((length(cell + 0.5 - 0.5 * (low + top)) / uSize[i].x - (1.0 - uRing) * 0.9) * 6.0, 2.0));
        if (layer < 2.5 && fine > 0.3) {
          for (int b = 0; b < 3; b++) {
            float w = float(b);
            vec3 at = vec3(hash(id + 21.0 + w), hash(id + 31.0 + w), hash(id + 41.0 + w)) * 0.72 + 0.14 - f;
            float along = dot(at, dir), far = length(at - dir * along), r = 0.010 + 0.022 * pow(hash(id + 51.0 + w), 2.0);
            if (along > 0.0 && along < l) body += (in_ + 0.05) * (1.0 - smoothstep(0.0, 0.007 + px, abs(far - r))) * 0.26 * (0.3 + tint);
          }
        }
        // The walls of the empty place are clean and full of light, and its floor lies in the sun
        vec3 from = cell - sign(was) * axis - low;
        float open_ = i == 0 && outer > 0.5 && uHole.w > 0.01 && all(lessThan(abs(from - uHole.xyz), vec3(0.5))) ? uHole.w : 0.0;
        if (open_ > 0.0) {
          body += open_ * fine * (axis.y > 0.5 ? vec3(1.05, 0.98, 0.84) * (1.5 + 0.8 * f.x) : mix(tint, vec3(1.0, 0.95, 0.82), 0.70) * (0.85 + 1.1 * f.y));
          edges *= 1.0 - open_;
        }
        if (uPick.w > 0.01 && i == 0 && all(lessThan(abs(cell - uPick.xyz), vec3(0.5)))) body += uPick.w * (tint * 0.7 + 0.2) * (0.5 + line);
        C += T * full * (body * (1.0 - 0.75 * joint) * ring + edges * (1.0 - joint)) * uFade[i];
        if (outer > 0.5) {
          float face = clamp(-dot(was, nn), 0.0, 1.0), fres = 0.05 + 0.75 * pow(1.0 - face, 5.0);
          vec3 r = toWorld(reflect(was, nn));
          C += T * (mirror(r) * fres * 2.2 + vec3(1.0, 0.92, 0.78) * max(dot(nn, toLight), 0.0) * 0.07 * uDay) * uFade[i] * (1.0 - joint);
        }
        vec3 pass = exp(-sigma * uDense * (0.45 + 0.75 * l)) * mix(0.90, 0.80, outer) * (1.0 - mix(0.42, 0.72, outer) * joint);
        T *= mix(vec3(1.0), pass, uFade[i] * full);
        p += dir * l;
        layer += full;
      } else {
        vec3 rest = abs((step(vec3(0.0), dir) - f) / max(abs(dir), vec3(1e-6)));
        p += dir * min(rest.x, min(rest.y, rest.z));
      }
      before = full;
      if (max(T.x, max(T.y, T.z)) < 0.025) break;
      // Into the next place
      vec3 g = abs(p - cell - step(0.0, dir));
      axis = step(g, g.yzx) * step(g, g.zxy);
      if (axis.x + axis.y + axis.z > 1.5) axis = axis.x > 0.5 ? vec3(1, 0, 0) : vec3(0, 1, 0);
      if (axis.x + axis.y + axis.z < 0.5) axis = vec3(0, 0, 1);
      cell += axis * way;
      if (any(lessThan(p, low - 1e-3)) || any(greaterThan(p, top + 1e-3))) break;
      // Nothing shows through this many blocks
      if (k == STEPS - 1) T *= 1.0 - uFade[i];
    }
  }

  /** Light that the dust in the air sends our way, between two points of the ray */
  vec3 air(vec3 ro, vec3 rd, float t0, float t1, float jitter) {
    // Only where sunlight can be
    vec2 a = sunUv(ro), b = sunUv(ro + rd) - a;
    vec2 inv = 1.0 / (b + vec2(equal(b, vec2(0.0))) * 1e-6), u = -a * inv, v = (1.0 - a) * inv;
    t0 = max(t0, max(min(u.x, v.x), min(u.y, v.y)));
    t1 = min(t1, min(max(u.x, v.x), max(u.y, v.y)));
    if (t1 <= t0) return vec3(0.0);
    vec3 sum = vec3(0.0);
    float dt = (t1 - t0) / 40.0;
    for (int k = 0; k < 40; k++) {
      vec3 p = ro + rd * (t0 + (float(k) + 0.5 + 0.4 * (jitter - 0.5)) * dt);
      sum += lightAt(p, 0.025, 3.4) * exp(-0.32 * max(dot(p - uCentre, uSun), 0.0));
    }
    return sum * dt * uDust * vec3(1.0, 0.95, 0.86);
  }
  /** The clean shaft, worked out exactly: how far the ray runs inside it */
  float shaft(vec3 ro, vec3 rd, float t1) {
    if (uHole.w < 0.01) return 0.0;
    vec3 s = toLocal(uSun), q = inStack(0, ro), d = toLocal(rd) / uBlock[0];
    vec2 a = acrossShaft(q, s), b = acrossShaft(q + d, s) - a;
    float width = 1.0 + 1.1 * uPixel * length(ro) / uBlock[0];
    vec2 inv = 1.0 / (b + vec2(equal(b, vec2(0.0))) * 1e-6), u = (-width - a) * inv, v = (width - a) * inv;
    float t0 = max(0.0, max(min(u.x, v.x), min(u.y, v.y)));
    t1 = min(t1, min(max(u.x, v.x), max(u.y, v.y)));
    // It begins in the empty place
    float start = (uSize[0].y - q.y) / d.y;
    if (d.y < 0.0) t0 = max(t0, start); else t1 = min(t1, start);
    float run = max(t1 - t0, 0.0) / uBlock[0];
    vec3 p = ro + rd * 0.5 * (t0 + t1);
    float fall = max(dot(p - uPos[0] - vec3(0.0, uSize[0].y * uBlock[0], 0.0), uSun), 0.0);
    return (1.0 - exp(-run * 0.55)) * exp(-0.20 * fall) * smoothstep(0.0, 1.3, fall / uBlock[0]) * uHole.w;
  }
  vec3 picture(vec2 uv) {
    vec3 rd = rayAt(uv), C = vec3(0.0), T = vec3(1.0);
    vec3 nearest[3];
    vec2 spans[3];
    for (int i = 0; i < 3; i++) {
      spans[i] = uFade[i] > 0.003 ? slab(inStack(i, uEye), toLocal(rd) / uBlock[i], uSize[i], nearest[i]) : vec2(1e9, -1e9);
      if (spans[i].y <= max(spans[i].x, 0.0)) spans[i] = vec2(1e9, -1e9);
    }
    vec2 bend = vec2(0.0);
    float entry = 1e9;
    for (int pass = 0; pass < 3; pass++) {
      int i = spans[0].x <= spans[1].x && spans[0].x <= spans[2].x ? 0 : spans[1].x <= spans[2].x ? 1 : 2;
      if (spans[i].x > 1e8) break;
      float was = entry;
      stack(i, uEye, rd, spans[i], nearest[i], C, T, bend, entry);
      entry = min(entry, was);
      spans[i] = vec2(1e9, -1e9);
    }
    // What the loop gave up on is dark, so that bright brass does not show through
    T = max(T - 0.025, 0.0) / 0.975;
    C /= 1.0 + 0.45 * max(C.r, max(C.g, C.b));
    return C + T * texture2D(uRoom, clamp(uv + bend, 0.001, 0.999)).rgb;
  }
  void main() {
    vec3 rd = rayAt(vUv), near;
    float end = texture2D(uRoom, vUv).a, entry = 1e9;
    for (int i = 0; i < 3; i++) {
      if (uFade[i] < 0.003) continue;
      vec2 span = slab(inStack(i, uEye), toLocal(rd) / uBlock[i], vec3(uSize[i].x, uTall[i], uSize[i].z), near);
      if (span.y > max(span.x, 0.0)) entry = min(entry, span.x);
    }
    vec3 colour;
    // Joints are thinner than a pixel on a coarse screen, so two rays share it
    vec2 half_ = vec2(0.25, 0.25) * uTexel;
    if (uTwice > 0.5) colour = 0.5 * (picture(vUv + half_) + picture(vUv - half_)); else colour = picture(vUv);
    float jitter = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
    colour += air(uEye, rd, 0.0, min(end, entry), jitter);
    if (entry < end) colour += 0.12 * air(uEye, rd, entry, end, jitter);
    colour += shaft(uEye, rd, end) * uBeam * vec3(1.0, 0.94, 0.82);
    if (uGlint.w > 0.01) {
      vec3 to = uGlint.xyz - uEye;
      float off = length(to - rd * dot(to, rd)) / (uPixel * length(to));
      colour += uGlint.w * vec3(1.0, 0.95, 0.84) * (2.2 * exp(-off * off * 0.06) + 0.60 / (1.0 + off * off * 0.02));
    }
    gl_FragColor = vec4(colour, 1.0);
  }
`;

export const BRASS_VERTEX = /* glsl */ `
  varying vec3 vN, vW;
  void main() {
    vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0);
    vW = w.xyz;
    vN = mat3(modelMatrix) * mat3(instanceMatrix) * normal;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;
export const BRASS_FRAGMENT = /* glsl */ `
  varying vec3 vN, vW;
  uniform vec3 uEye;
  uniform float uShow;
  void main() {
    vec3 n = normalize(vN), v = normalize(vW - uEye), r = reflect(v, n);
    float window = smoothstep(0.45, 0.95, dot(r, normalize(vec3(-0.55, 0.62, -0.35)))), sky = 0.5 + 0.5 * r.y;
    vec3 c = vec3(1.0, 0.66, 0.25) * (0.20 + 0.55 * sky * sky + 2.4 * window);
    c += vec3(0.9, 0.7, 0.4) * 0.16 * pow(1.0 - abs(dot(n, v)), 3.0);
    gl_FragColor = vec4(c, length(vW - uEye)) * vec4(vec3(uShow), 1.0);
  }
`;

export const DUST_VERTEX = /* glsl */ `
  ${STACKS}
  ${LIT}
  attribute vec3 aSeed;
  uniform float uRows;
  uniform vec3 uHome;
  varying vec3 vC;
  void main() {
    vec3 drift = vec3(sin(uClock * 0.07 + aSeed.y * 40.0), sin(uClock * 0.05 + aSeed.z * 40.0) * 0.7, cos(uClock * 0.06 + aSeed.x * 40.0)) * 0.10;
    vec3 p = uHome + (aSeed - 0.5) * vec3(3.4, 2.2, 3.0) + drift;
    vC = lightAt(p, 0.25, 0.0);
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
    gl_PointSize = clamp(uRows * 0.0060 * (0.5 + aSeed.x) / gl_Position.w * 3.0, 1.0, 5.0);
  }
`;
export const DUST_FRAGMENT = /* glsl */ `
  varying vec3 vC;
  uniform float uShow;
  void main() {
    float r = length(gl_PointCoord - 0.5) * 2.0;
    gl_FragColor = vec4(vC * 0.55 * uShow * smoothstep(1.0, 0.0, r), 1.0);
  }
`;

/** A wooden ladder thirty blocks high, to show how large the great cube is */
export const LADDER_FRAGMENT = /* glsl */ `
  varying vec3 vN, vW;
  uniform float uLadder;
  void main() {
    float light = 0.45 + 0.55 * max(dot(normalize(vN), normalize(vec3(-0.3, 0.6, 0.7))), 0.0);
    gl_FragColor = vec4(vec3(0.10, 0.052, 0.028) * light, uLadder);
  }
`;
