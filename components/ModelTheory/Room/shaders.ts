import { ROW } from './row';
import { HANG } from './veil';

/** Noise drawn once and repeated: drifts, fine grain, paper fibres, and a number for each dot */
export const TEXTURE_VERTEX = /* glsl */ `
  varying vec2 vAt;
  void main() { vAt = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;
export const TEXTURE_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec2 vAt;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float slope(vec2 i, vec2 f, vec2 o, vec2 n) { float a = 6.2832 * hash(mod(i + o, n)); return dot(vec2(cos(a), sin(a)), f - o); }
  float noise(vec2 p, vec2 n) {
    p *= n;
    vec2 i = floor(p), f = p - i, u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
    return 1.5 * mix(mix(slope(i, f, vec2(0.0), n), slope(i, f, vec2(1.0, 0.0), n), u.x), mix(slope(i, f, vec2(0.0, 1.0), n), slope(i, f, vec2(1.0), n), u.x), u.y);
  }
  float rough(vec2 p, vec2 n) { float s = 0.0, a = 0.5; for (int i = 0; i < 6; i++) { s += a * noise(p, n); n *= 2.0; a *= 0.5; } return s; }
  void main() {
    vec2 bend = vec2(rough(vAt + 0.3, vec2(4.0)), rough(vAt + 0.6, vec2(4.0))) * 0.06;
    float fibres = abs(noise(vAt + bend, vec2(9.0, 60.0))) * 0.5 + abs(noise(vAt + bend * 1.7 + 0.4, vec2(34.0, 14.0))) * 0.5;
    gl_FragColor = vec4(rough(vAt, vec2(4.0)), rough(vAt + 0.5, vec2(32.0)), fibres, hash(floor(vAt * 512.0)));
  }
`;

const COMMON = /* glsl */ `
  uniform sampler2D uTex;
  uniform float uTime;
  uniform vec3 uEye;
  uniform float uGround;   // 1 over the snow, 0 beyond it
  float flame(float seed) {
    float t = uTime * (1.0 + 0.3 * seed) + seed * 91.0;
    return 1.0 + 0.055 * sin(t * 5.1) * sin(t * 2.3 + 1.0) + 0.045 * sin(t * 1.15) + 0.02 * sin(t * 11.0);
  }
  /** An even spread of numbers over the pixels, to dissolve things with */
  float dots(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
  vec3 sky(vec3 d) {
    float up = max(d.y, 0.0);
    vec3 dark = mix(vec3(0.0008, 0.0017, 0.0058), vec3(0.0017, 0.0040, 0.0125), exp(-abs(d.y) * 5.0));
    vec3 c = mix(vec3(0.0030, 0.0084, 0.0270), vec3(0.0009, 0.0024, 0.0090), smoothstep(0.0, 0.48, up));
    c += vec3(0.0060, 0.0165, 0.0420) * exp(-up * 12.0) + vec3(0.0100, 0.0190, 0.0340) * exp(-up * 50.0);
    return mix(dark, c, uGround);
  }
  /** Cold mist lies over the snow, and takes the far end of the row */
  vec3 mist(vec3 c, vec3 p, float thick) {
    vec3 d = p - uEye;
    float far = length(d);
    float fog = 1.0 - exp(-pow(far * 0.0078 * thick, 1.35));
    return mix(c, sky(vec3(d.x, 0.004 * far, d.z) / far), fog * uGround);
  }
`;

export const SKY_VERTEX = /* glsl */ `
  varying vec3 vFar;
  uniform mat4 uUnproject;
  void main() {
    vec4 far = uUnproject * vec4(position.xy, 1.0, 1.0);
    vFar = far.xyz / far.w;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;
export const SKY_FRAGMENT = /* glsl */ `
  varying vec3 vFar;
  ${COMMON}
  void main() {
    vec3 d = normalize(vFar);
    vec3 c = sky(d);
    // Slow veils of mist in the dark
    vec2 q = vec2(atan(d.x, -d.z), d.y) * vec2(0.45, 1.1);
    float n = texture2D(uTex, q + uTime * 0.0011).r + 0.5 * texture2D(uTex, q * 2.3 - uTime * 0.0017).r;
    gl_FragColor = vec4(c * (1.0 + 0.55 * n), 1.0);
  }
`;

export const SNOW_VERTEX = /* glsl */ `
  varying vec3 vAt;
  void main() { vAt = vec3(position.x, 0.0, position.y); gl_Position = projectionMatrix * viewMatrix * vec4(vAt, 1.0); }
`;
export const SNOW_FRAGMENT = /* glsl */ `
  ${COMMON}${ROW}
  varying vec3 vAt;
  uniform vec2 uScroll;
  uniform float uVeil;     // how many of the chains are lit
  uniform vec3 uRowTint;
  uniform vec4 uMark;      // the chosen lantern: steps ahead, and the colour it throws
  float drift(vec2 q) {
    return 1.9 * textureLod(uTex, q / 64.0, 3.0).r + 0.30 * textureLod(uTex, q * 3.0 / 64.0 + 0.3, 2.5).r + 0.014 * texture2D(uTex, q * 12.0 / 64.0).g;
  }
  /** Somebody has walked along the row from its beginning: how deep a print is here */
  float print_(vec2 p) {
    float along = (-p.y / SPACE + uRow.x) * 3.0, k = floor(along + 0.5), left = mod(k, 2.0) * 2.0 - 1.0;
    if (k < uRow.y * 3.0 - 0.5) return 0.0;
    vec2 d = vec2(p.x - side(k / 3.0 - uRow.x) + 1.15 - left * 0.13, (along - k) * SPACE / 3.0);
    d.x += d.y * 0.15 * left;
    return smoothstep(1.25, 0.70, length(d / vec2(0.085 + 0.02 * d.y, 0.19)));
  }
  void main() {
    vec2 q = vAt.xz + uScroll;
    vec3 to = uEye - vAt;
    float far = length(to);
    vec3 v = to / far;
    float e = max(0.03, far * 0.004);
    float h = drift(q);
    vec3 n = normalize(vec3(h - drift(q + vec2(e, 0.0)), e * 0.55, h - drift(q + vec2(0.0, e))));
    n = normalize(mix(vec3(0.0, 1.0, 0.0), n, 0.95 * exp(-far * 0.021)));

    float walked = far < 60.0 && uRow.w < 0.5 ? 1.0 : 0.0, dent = 0.0;
    if (walked > 0.0) {
      vec2 p = vAt.xz;
      dent = print_(p);
      n = normalize(n + 0.55 * vec3(print_(p + vec2(0.03, 0.0)) - dent, 0.0, print_(p + vec2(0.0, 0.03)) - dent));
    }
    vec3 light = vec3(0.0270, 0.0440, 0.0830) * (0.45 + 0.55 * n.y) + vec3(0.016, 0.026, 0.046) * max(0.0, -n.z + 0.3 * n.x);
    // The garlands beyond throw a last low light over the drifts
    light += vec3(0.060, 0.030, 0.019) * uVeil * max(0.0, dot(n, normalize(vec3(-0.25, 0.55, -1.0)))) * smoothstep(6.0, 60.0, far);
    light *= (0.94 + 0.34 * h * exp(-far * 0.012)) * (1.0 - 0.45 * dent);
    vec3 warm = vec3(0.0);
    float ahead = -vAt.z / SPACE + uRow.x, near = floor(ahead + 0.5), fast = smoothstep(0.25, 1.6, uRow.w);
    vec3 toLamp = vec3(0.0, 1.0, 0.0);
    float best = 0.0;
    for (int k = -4; k <= 4; k++) {
      float m = near + float(k);
      if (m < uRow.y - 0.5) continue;
      float a = m - uRow.x;
      vec3 d = vec3(side(a), HIGH - 0.10, -a * SPACE) - vAt;
      float r2 = dot(d, d), r = sqrt(r2);
      float lit = max(0.0, dot(n, d / r)) * 1.0 / (0.25 + r2);
      // The posts of the frame stand between the flame and the snow
      float round_ = atan(d.x, d.z) - 0.35 * sin((m - uRow.y) * 2.4);
      float spread = length(d.xz);
      float post = 1.0 - 0.50 * smoothstep(0.24, 0.02, abs(abs(mod(round_, 1.5708) - 0.7854))) * smoothstep(0.35, 0.9, spread) * smoothstep(6.5, 1.0, spread);
      float foot = mix(0.35, 1.0, smoothstep(0.15, 0.75, spread));
      bool marked = abs(m - uMark.x) < 0.5;
      vec3 tint = uRowTint * flame(fract((m - uRow.y) * 0.377));
      if (marked) tint = mix(tint, uMark.yzw * 1.7, step(0.01, uMark.y));
      vec3 one = tint * lit * post * foot;
      warm += one * (1.0 - fast);
      if (lit > best) { best = lit; toLamp = d / r; }
    }
    // At speed the pools run together into one band of light
    float off = vAt.x - side(ahead - uRow.x);
    warm += uRowTint * fast * 1.05 / (1.6 + off * off);
    light += warm * 0.62 * (1.0 - 0.35 * dent);
    vec3 c = light * (0.90 + 0.14 * texture2D(uTex, q * 20.0 / 64.0).g);
    // Light goes a little way into snow
    c += warm * vec3(0.10, 0.030, 0.008) * (1.0 - n.y) * 2.0;
    // Crystals that happen to face the right way
    for (int k = 0; k < 3; k++) {
      float scale = k == 0 ? 16.0 : k == 1 ? 5.0 : 2.0;
      vec2 s = q * scale;
      float bit = texture2D(uTex, (floor(s * 4.0) + 0.5) / 512.0).a;
      float turn = texture2D(uTex, (floor(s * 4.0) + 37.5) / 512.0).a;
      float facing = pow(max(0.0, 0.5 + 0.5 * sin(turn * 60.0 + dot(v, vec3(41.0, 13.0, 29.0)) + 0.35 * uTime)), 18.0);
      vec2 f = fract(s * 4.0) - 0.5;
      float glint = step(0.90, bit) * facing * smoothstep(0.45, 0.10, length(f)) * smoothstep(k == 0 ? 11.0 : k == 1 ? 34.0 : 75.0, k == 0 ? 3.0 : k == 1 ? 10.0 : 28.0, far) * (1.0 - fast);
      c += (warm * 2.6 + vec3(0.05, 0.085, 0.15)) * glint;
    }
    c = mist(c, vAt, 1.0);
    // Breaths of mist drift low over the far part of the plain
    float breath = texture2D(uTex, q / 90.0 + vec2(uTime * 0.0035, 0.0)).r + 0.5 * texture2D(uTex, q / 37.0 - vec2(uTime * 0.0050, 0.3)).r;
    c = mix(c, vec3(0.030, 0.043, 0.078) + 0.25 * warm, 0.30 * smoothstep(-0.05, 0.45, breath) * smoothstep(16.0, 60.0, far) * (1.0 - fast));
    gl_FragColor = vec4(mix(sky(-v), c, smoothstep(0.0, 0.6, uGround)), 1.0);
  }
`;

const SWAY = /* glsl */ `
  /** A lantern hangs from its hook and swings a little */
  vec2 sway(float seed, float much) { return much * vec2(sin(uTime * (0.7 + 0.25 * seed) + seed * 40.0), sin(uTime * (0.6 + 0.3 * seed) + seed * 70.0)); }
`;

export const LANTERN_VERTEX = /* glsl */ `
  ${COMMON}${SWAY}
  attribute vec2 aPart;    // what it is made of, and where across a paper
  attribute vec4 aPlace;   // where, and how it is turned
  attribute vec4 aTint;    // colour of its paper, and how brightly it burns
  attribute vec4 aMore;    // seed, 1 when it hangs on a chain, letters, and how much of it is left when we pass by fast
  attribute vec4 aText0;
  attribute vec4 aText1;
  attribute vec4 aText2;
  varying vec3 vP;         // in the lantern's own frame
  varying vec3 vN;
  varying vec3 vWorld;
  varying vec2 vPart;
  varying vec4 vTint;
  varying vec3 vLocalEye;
  flat varying vec4 vMore;
  flat varying vec4 vText0;
  flat varying vec4 vText1;
  flat varying vec4 vText2;
  void main() {
    vec3 p = position;
    if (aPart.x > 2.5) p *= aMore.y;
    vec2 w = sway(aMore.x, mix(0.018, 0.045, aMore.y));
    float c = cos(aPlace.w), s = sin(aPlace.w);
    mat3 turn = mat3(c, 0.0, -s, 0.0, 1.0, 0.0, s, 0.0, c) * mat3(1.0, w.x, 0.0, -w.x, 1.0, w.y, 0.0, -w.y, 1.0);
    vec3 hook = vec3(0.0, 0.85, 0.0);
    vWorld = aPlace.xyz + hook + turn * (p - hook);
    vLocalEye = transpose(turn) * (uEye - aPlace.xyz - hook) + hook;
    vP = p; vN = normal; vPart = aPart; vTint = aTint; vMore = aMore;
    vText0 = aText0; vText1 = aText1; vText2 = aText2;
    gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
  }
`;
export const LANTERN_FRAGMENT = /* glsl */ `
  ${COMMON}
  uniform sampler2D uLetters;
  varying vec3 vP;
  varying vec3 vN;
  varying vec3 vWorld;
  varying vec2 vPart;
  varying vec4 vTint;
  varying vec3 vLocalEye;
  flat varying vec4 vMore;
  flat varying vec4 vText0;
  flat varying vec4 vText1;
  flat varying vec4 vText2;
  float letter(float i) { vec4 t = i < 4.0 ? vText0 : i < 8.0 ? vText1 : vText2; return t[int(mod(i, 4.0))]; }
  float ink(vec2 at) {
    float count = vMore.z;
    if (count < 0.5) return 0.0;
    // Long names are written smaller
    float wide = min(0.185, 0.43 / count), tall = wide * 1.9;
    vec2 g = vec2(at.x / wide + count * 0.5, (at.y + 0.02) / tall + 0.5);
    if (g.x < 0.0 || g.x >= count || g.y < 0.0 || g.y > 1.0) return 0.0;
    vec2 uv = vec2((letter(floor(g.x)) + 0.14 + 0.72 * fract(g.x)) / 16.0, g.y);
    vec2 a = at / wide / 16.0 * 0.72;
    return textureGrad(uLetters, uv, dFdx(vec2(a.x, at.y / tall)), dFdy(vec2(a.x, at.y / tall))).r;
  }
  void main() {
    if (vMore.w < 0.999 && dots(gl_FragCoord.xy) > vMore.w) discard;
    vec3 v = normalize(vLocalEye - vP);
    vec3 n = normalize(vN);
    vec3 fire = vec3(0.0, -0.17, 0.0);
    float burn = vTint.w * flame(vMore.x), far = distance(uEye, vWorld);
    vec3 tint = vTint.rgb, c;
    vec3 night = mix(vec3(0.0030, 0.0055, 0.0120), vec3(0.0090, 0.0210, 0.0560), uGround);
    if (vPart.x > 0.5 && vPart.x < 1.5) {
      vec3 d = fire - vP;
      float r2 = dot(d, d), fall = abs(dot(n, d)) / sqrt(r2) / (r2 + 0.035);
      vec2 on = abs(n.x) > 0.5 ? vec2(-vP.z * sign(n.x), vP.y) : vec2(vP.x * sign(n.z), vP.y);
      vec4 tex = texture2D(uTex, on * vec2(0.9, 0.7) + vMore.x * 5.0);
      float fibre = texture2D(uTex, on * vec2(1.7, 1.3) + vMore.x * 3.0).b;
      // Paper glows all over, most where the flame is close behind it
      float glow = 0.17 + 0.165 * fall;
      float half_ = 0.2725 + 0.094 * vP.y, edge = half_ - abs(on.x);
      glow *= 0.55 + 0.45 * smoothstep(0.0, 0.075, edge);
      glow *= 0.72 + 0.28 * smoothstep(-0.40, -0.31, vP.y) * smoothstep(0.42, 0.25, vP.y);
      glow *= (1.0 + 0.42 * tex.r) * (1.11 - 0.75 * fibre * fibre - 0.28 * fibre);
      // The flame itself, blurred by the paper
      vec3 ray = -v;
      float t = dot(fire - vP, ray);
      vec3 q = vP + ray * t - fire;
      float drop = exp(-dot(q.xz, q.xz) * 150.0 - pow(max(q.y - 0.01, 0.0) * 9.0, 2.0) - pow(min(q.y, 0.0) * 19.0, 2.0));
      c = pow(tint, vec3(1.0 + 0.55 * exp(-glow * 1.6))) * glow * 1.30 + mix(tint, vec3(1.0, 0.70, 0.34), 0.6) * drop * 1.7;
      c *= burn;
      c *= 1.0 - 0.97 * ink(on) * (0.9 + 0.1 * tex.g);
      c += night * 0.4;
      // Thin paper has a faint sheen
      c += night * 1.2 * pow(1.0 - abs(dot(n, v)), 4.0);
    } else if (vPart.x > 1.5 && vPart.x < 2.5) {
      c = mix(tint, vec3(1.0, 0.75, 0.42), 0.5) * 1.05 * burn;
    } else if (vPart.x > 2.5) {
      float thread = 0.6 + 0.4 * sin(atan(vP.x, vP.z) * 16.0);
      c = tint * tint * thread * (0.10 + 0.42 * smoothstep(-0.85, -0.45, vP.y)) * burn;
    } else {
      vec3 d = fire - vP;
      float grain = 0.75 + 0.5 * texture2D(uTex, vec2(vP.y * 0.25, (vP.x + vP.z) * 3.0) + vMore.x).r;
      vec3 wood = vec3(0.115, 0.052, 0.026) * grain;
      float inside = max(0.0, dot(n, normalize(d))) / (0.06 + dot(d, d));
      float round_ = smoothstep(0.42, 0.20, length(vP.xz));
      c = wood * (night * 9.0 * (0.55 + 0.45 * n.y) + tint * burn * (0.30 * inside + 0.16 * round_ + 0.05));
      c += night * 0.55 * pow(1.0 - max(dot(n, v), 0.0), 4.0);
      // Snow has settled on the roofs of the first row
      float snow = (1.0 - vMore.y) * smoothstep(0.35, 0.62, n.y) * step(0.43, vP.y) * step(length(vP.xz), 0.5) * smoothstep(-0.55, 0.05, texture2D(uTex, vP.xz * 1.3 + vMore.x).r + 0.20);
      c = mix(c, vec3(0.86, 0.86, 0.84) * (night * 1.7 * (0.4 + 0.6 * n.y) + tint * burn * 0.035), snow);
    }
    if (vMore.y < 0.5) c = mist(c, vWorld, 0.8);
    gl_FragColor = vec4(max(c, 0.0), 1.0);
  }
`;

/** What is the same for a far lantern in the row and on a chain: a small picture that always faces the eye */
const SPRITE_VERTEX = /* glsl */ `
  uniform float uBend;     // pixels for something one unit wide at distance 1
  uniform float uNear;     // closer than this a lantern has a body of its own
  varying vec2 vB;         // place on the lantern, its height being 0.8
  varying vec4 vTint;
  varying vec4 vKind;      // pixels high, how much body, how much halo, seed
  varying float vReach;    // how far the picture goes round it
  varying float vTrail;    // how much longer it is drawn because of our speed
  vec4 sprite(vec3 at, vec3 tint, float burn, float seed, float halo, float body) {
    vec4 view = viewMatrix * vec4(at, 1.0);
    float far = length(at - uEye), high = 0.8 * uBend / max(-view.z, 0.01);
    float reach = mix(1.15, 2.7, smoothstep(2.0, 12.0, high)) * mix(1.0, 0.6, smoothstep(60.0, 160.0, high));
    // Never smaller than two pixels: then it is fainter instead
    float grow = max(1.0, 2.2 / high);
    vB = position.xy * reach;
    vReach = reach;
    vTint = vec4(tint * burn * flame(seed), 1.0 / (grow * grow));
    vKind = vec4(high * grow, body * smoothstep(uNear * 0.86, uNear * 0.97, far), halo * body, seed);
    vTrail = 0.0;
    view.xy += position.xy * reach * grow;
    if (burn < 0.004 || -view.z < 0.3) return vec4(2.0, 2.0, 2.0, 1.0);
    view.z += 0.35;
    return projectionMatrix * view;
  }
`;
const SPRITE_FRAGMENT = /* glsl */ `
  varying vec2 vB;
  varying vec4 vTint;
  varying vec4 vKind;
  varying float vTrail;
  varying float vReach;
  uniform float uGround;
  void main() {
    float e = 1.0 / vKind.x;            // a pixel and a bit, in lantern units
    vec2 b = vB;
    float half_ = 0.272 + 0.094 * b.y + 0.02;
    float body = smoothstep(half_ + e, half_ - e, abs(b.x)) * smoothstep(0.42 + e, 0.42 - e, abs(b.y));
    float fine = smoothstep(7.0, 20.0, vKind.x);
    vec2 f = (b - vec2(0.0, -0.15)) * vec2(1.0, 0.8);
    float glow = 0.30 + 0.95 * exp(-dot(f, f) * 15.0);
    vec3 c = pow(vTint.rgb, vec3(1.0 + 0.3 * smoothstep(0.1, 0.4, length(f)))) * glow;
    // The posts of the frame, seen from a corner
    float post = (vKind.w - 0.5) * 0.52 * (half_ / 0.27);
    c *= 1.0 - fine * 0.72 * max(smoothstep(0.030 + e, 0.0, abs(b.x - post)), max(smoothstep(0.045, 0.0, half_ - abs(b.x)), smoothstep(0.055, 0.0, 0.42 - abs(b.y))));
    // Roof and hook
    float up = b.y - 0.44, roof = smoothstep(e, -e, abs(b.x) - 0.40 * (1.0 - up / 0.19)) * smoothstep(-e, e, up) * smoothstep(0.17 + e, 0.17 - e, up) * smoothstep(4.0, 12.0, vKind.x);
    c = mix(c, vTint.rgb * 0.035 + vec3(0.004, 0.008, 0.018) * uGround, roof);
    float solid = max(body, roof) * vKind.y * vTint.a;
    float away = length(b * vec2(1.0, 0.85));
    vec3 halo = vTint.rgb * vKind.z * vTint.a * exp(-away * 3.0) * smoothstep(1.0, 0.45, length(b) / vReach);
    gl_FragColor = vec4(c * solid + halo * (1.0 - 0.8 * max(body, roof)), solid);
  }
`;

export const CHAIN_VERTEX = /* glsl */ `
  ${COMMON}${HANG}${SPRITE_VERTEX}
  attribute vec3 aStep;    // which chain, which step, seed
  uniform float uWake;     // seconds since c was lit
  uniform float uC;        // the chain of c
  uniform vec4 uLit;       // up to three chains that stand out, and how much the others give way
  void main() {
    int strand = int(aStep.x + 0.5);
    vec4 more = texelFetch(uStrands, ivec2(strand, 3), 0);
    float delay = texelFetch(uStrands, ivec2(strand, 2), 0).w;
    vec3 at = hang(strand, aStep.y);
    float far = length(at - uEye);
    float on = smoothstep(0.0, 0.7, uWake - delay - sqrt(abs(aStep.y)) * 0.34 - step(0.5, abs(aStep.y)) * more.w);
    float out_ = any(lessThan(abs(uLit.xyz - aStep.x), vec3(0.5))) ? 1.25 : 1.0 - uLit.w;
    float burn = on * out_ * exp(-max(0.0, far - 16.0) * 0.0062) * (0.62 + 0.55 * aStep.z);
    // c itself burns red, like the lanterns that met the first demands
    vec3 tint = aStep.x == uC && aStep.y == 0.0 ? vec3(1.0, 0.20, 0.045) : pow(more.rgb, vec3(1.0 + 0.65 * smoothstep(18.0, 160.0, far)));
    gl_Position = sprite(at, tint, burn, aStep.z, 0.10, on * smoothstep(5.0, 2.2, far / texelFetch(uStrands, ivec2(strand, 0), 0).w));
  }
`;
export const CHAIN_FRAGMENT = SPRITE_FRAGMENT;

export const ROW_VERTEX = /* glsl */ `
  ${COMMON}${ROW}${SPRITE_VERTEX}
  attribute vec2 aAhead;   // steps ahead of here, and 1 for the streak it leaves at speed
  uniform vec3 uRowTint;
  uniform vec4 uMark;
  void main() {
    float m = aAhead.x, a = m - uRow.x, n = m - uRow.y, seed = fract(n * 0.377 + 0.11);
    float fast = smoothstep(0.25, 1.2, uRow.w);
    vec3 tint = abs(m - uMark.x) < 0.5 && uMark.y > 0.01 ? uMark.yzw * 1.25 : uRowTint;
    vec3 at = vec3(side(a), HIGH, -a * SPACE);
    float far = length(at - uEye);
    float burn = (n > -0.5 ? 1.0 : 0.0) * uGround * 1.12 * exp(-far * 0.0030);
    gl_Position = sprite(at, tint, burn * (1.0 - fast) * (1.0 - aAhead.y), seed, 0.14, (1.0 - fast) * exp(-far * 0.0065));
    if (aAhead.y > 0.5 && fast > 0.0 && n > -0.5) {
      // Drawn as a streak from where it was to where it will be
      float long_ = 3.0, far_ = a + long_ * 0.5, near_ = max(a - long_ * 0.5, -uEye.z / SPACE + 0.35);
      if (far_ <= near_) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
      float along = position.x * 0.5 + 0.5, here = mix(near_, far_, along);
      vec3 p = vec3(side(here), HIGH, -here * SPACE);
      vec4 clip = projectionMatrix * viewMatrix * vec4(p + vec3(0.0, 0.95 * position.y, 0.0), 1.0);
      gl_Position = clip;
      vTrail = fast;
      vB = vec2(along, position.y);
      vKind = vec4(here, smoothstep(150.0, 60.0, here), 0.0, 0.0);
      vTint = vec4(0.0, 0.0, 0.0, 1.0);
      vTint.rgb = uRowTint * fast * exp(-length(p - uEye) * 0.0052) * uGround;
    }
  }
`;
export const ROW_FRAGMENT = SPRITE_FRAGMENT.replace('void main() {', `uniform sampler2D uTex;
  uniform float uTime;
  void main() {
    if (vTrail > 0.0) {
      float y = vB.y * 0.95, core = smoothstep(0.43, 0.36, abs(y));
      // Long threads of light rush by
      float rush = smoothstep(-0.35, 0.45, texture2D(uTex, vec2(vKind.x * 0.011 + uTime * 1.9, y * 0.9)).r + 0.5 * texture2D(uTex, vec2(vKind.x * 0.019 + uTime * 2.7, y * 3.1 + 0.4)).r);
      float flame_ = exp(-pow((y + 0.15) * 9.0, 2.0)), vent = exp(-pow((y - 0.44) * 42.0, 2.0)), rails = 1.0 - 0.5 * exp(-pow((abs(y) - 0.26) * 60.0, 2.0));
      vec3 c = vTint.rgb * (core * rails * (0.05 + 0.13 * (0.5 - y) + 1.05 * flame_ * (0.55 + 0.9 * rush) + 0.10 * rush) + 0.60 * vent * (0.6 + 0.8 * rush) + 0.05 * smoothstep(0.95, 0.3, abs(y))) * vKind.y / 3.0;
      gl_FragColor = vec4(c, core * 0.24 * vKind.y);
      return;
    }`);

export const POLE_VERTEX = /* glsl */ `
  ${COMMON}${ROW}
  attribute float aAhead;
  varying vec3 vN;
  varying vec3 vWorld;
  varying vec3 vP;
  void main() {
    float a = aAhead - uRow.x;
    vP = position; vN = normal;
    vWorld = position + vec3(side(a), 0.0, -a * SPACE);
    gl_Position = aAhead < uRow.y - 0.5 || uRow.w > 1.2 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
  }
`;
export const POLE_FRAGMENT = /* glsl */ `
  ${COMMON}
  uniform vec3 uRowTint;
  uniform vec4 uRow;
  varying vec3 vN;
  varying vec3 vWorld;
  varying vec3 vP;
  void main() {
    if (uRow.w > 0.25 && dots(gl_FragCoord.xy) > 1.0 - (uRow.w - 0.25) / 0.95) discard;
    vec3 n = normalize(vN), d = vec3(0.0, 1.55, 0.0) - vP;
    float lit = max(0.0, dot(n, normalize(d)) * 0.7 + 0.3) / (0.3 + dot(d, d));
    vec3 c = vec3(0.085, 0.045, 0.028) * (vec3(0.05, 0.11, 0.28) * (0.5 + 0.5 * n.y) + uRowTint * lit * 0.9);
    c = mix(c, vec3(0.04, 0.085, 0.20), smoothstep(0.5, 0.9, n.y) * 0.5);
    gl_FragColor = vec4(mist(c, vWorld, 0.9) * smoothstep(0.0, 0.5, uGround), 1.0);
  }
`;

/** The cords that the chains hang on */
export const CORD_VERTEX = /* glsl */ `
  ${COMMON}${HANG}
  attribute vec3 aCord;    // which chain, where along it, which side
  uniform float uWake;
  uniform vec4 uLit;
  uniform float uBend;
  varying vec3 vC;
  void main() {
    int strand = int(aCord.x + 0.5);
    vec4 more = texelFetch(uStrands, ivec2(strand, 3), 0);
    float delay = texelFetch(uStrands, ivec2(strand, 2), 0).w, part = fract(aCord.y + 1000.0);
    vec3 drop = vec3(0.0, 0.85 - 0.34 * part * (1.0 - part), 0.0);
    vec3 at = hang(strand, aCord.y) + drop, next = hang(strand, aCord.y + 0.02) + drop;
    vec4 a = viewMatrix * vec4(at, 1.0), b = viewMatrix * vec4(next, 1.0);
    vec2 dir = normalize(b.xy / -b.z - a.xy / -a.z + 1e-9);
    float one = -a.z / uBend, wide = max(0.011, 0.75 * one);
    float since = uWake - delay - sqrt(abs(aCord.y)) * 0.34, on = max(smoothstep(0.0, 0.7, since - more.w), smoothstep(0.0, 0.7, since) * smoothstep(0.45, 0.0, abs(aCord.y)));
    float out_ = any(lessThan(abs(uLit.xyz - aCord.x), vec3(0.5))) ? 1.2 : 1.0 - uLit.w;
    vC = more.rgb * on * out_ * (0.030 + 0.10 * pow(abs(part - 0.5) * 2.0, 4.0)) * min(1.0, 0.011 / (0.75 * one)) * smoothstep(70.0, 30.0, -a.z) + vec3(0.002, 0.004, 0.009) * on;
    a.xy += vec2(-dir.y, dir.x) * wide * aCord.z;
    gl_Position = a.z > -0.3 || on < 0.01 || -a.z > 70.0 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * a;
  }
`;
export const CORD_FRAGMENT = /* glsl */ `
  varying vec3 vC;
  void main() { gl_FragColor = vec4(vC, 1.0); }
`;

export const FLAKE_VERTEX = /* glsl */ `
  ${COMMON}${ROW}
  attribute vec4 aFlake;   // where in its box, and a number of its own
  uniform float uBend;
  uniform vec3 uRowTint;
  uniform vec2 uScroll;
  varying vec2 vF;
  varying vec4 vC;
  void main() {
    const vec3 BOX = vec3(22.0, 13.0, 26.0);
    float own = aFlake.w;
    vec3 fall = vec3(sin(uTime * (0.3 + 0.4 * own) + own * 50.0) * 0.5 + uTime * 0.16, -uTime * (0.45 + 0.35 * own), cos(uTime * 0.3 + own * 30.0) * 0.4);
    vec3 p = aFlake.xyz * BOX + fall - uEye - vec3(uScroll.x, 0.0, uScroll.y);
    p = mod(p, BOX) - BOX * vec3(0.5, 0.5, 0.92);
    vec3 at = uEye + p;
    vec4 a = viewMatrix * vec4(at, 1.0);
    float far = -a.z, size = 0.011 + 0.014 * own * own;
    // Close to the lens it is out of focus
    float blur = 0.012 * max(0.0, 2.4 - far) + 0.9 / uBend * far, grown = size + blur;
    float ahead = -at.z / SPACE + uRow.x, m = floor(ahead + 0.5);
    vec3 d = vec3(side(m - uRow.x), HIGH, -(m - uRow.x) * SPACE) - at;
    vec3 c = vec3(0.100, 0.130, 0.185) + (m > uRow.y - 0.5 ? uRowTint * 0.85 / (0.35 + dot(d, d)) : vec3(0.0));
    vC = vec4(c * uGround * (size * size) / (grown * grown) * smoothstep(23.0, 12.0, far) * smoothstep(0.0, 0.2, at.y) * (1.0 - smoothstep(0.1, 0.6, uRow.w)), grown);
    vF = position.xy;
    a.xy += position.xy * grown;
    gl_Position = far < 0.35 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * a;
  }
`;
export const FLAKE_FRAGMENT = /* glsl */ `
  varying vec2 vF;
  varying vec4 vC;
  void main() { float r = length(vF); gl_FragColor = vec4(vC.rgb * smoothstep(1.0, 0.45, r), 0.0); }
`;
