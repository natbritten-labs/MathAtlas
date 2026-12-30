/**
 * The cloud, ray by ray, coloured by where the electron's wave is in its cycle. Shells of glass stand where the
 * chance of finding it passes uLevels, inside a faint glow that is brighter where it is likelier.
 */
export const CLOUD_FRAGMENT = /* glsl */ `
  precision highp float;
  precision highp int;
  precision highp sampler2D;
  varying vec2 vScreen;
  uniform mat3 uTurn;       // from the screen to the atom
  uniform vec3 uEye;
  uniform float uTan, uShift, uTime;
  uniform float uScale;     // Bohr radii to a unit of the room
  uniform sampler2D uTables; // R(r) of the two states, one row each
  uniform vec2 uReach;
  uniform vec4 uPolyA, uPolyB;
  uniform ivec2 uM;
  uniform ivec2 uReal;
  uniform vec4 uMix;        // the share of each state, as (re, im) pairs
  uniform float uGain, uLight;
  uniform vec3 uLevels;     // ln of |ψ|²·uGain on each shell, the innermost first
  uniform vec3 uWave;       // the colour of the light given out or taken in
  uniform vec4 uRings;      // radius of the outermost ring, how many, their spacing, brightness

  vec2 state(int i, vec3 p, float r) {
    float t = r / uReach[i] * 1023.0;
    if (t >= 1022.0) return vec2(0.0);
    int k = int(t);
    float R = mix(texelFetch(uTables, ivec2(k, i), 0).r, texelFetch(uTables, ivec2(k + 1, i), 0).r, fract(t));
    float c = p.z / r;
    vec4 q = i == 0 ? uPolyA : uPolyB;
    vec2 psi = vec2(R * (q.x + c * (q.y + c * (q.z + c * q.w))), 0.0);
    int m = uM[i];
    vec2 e = p.xy / r;
    for (int j = 0; j < 4; j++) { if (j >= abs(m)) break; psi = vec2(psi.x * e.x - psi.y * e.y, psi.x * e.y + psi.y * e.x); }
    if (m < 0) psi.y = -psi.y;
    return uReal[i] == 1 && m != 0 ? vec2(1.41421356 * psi.x, 0.0) : psi;
  }
  vec2 mul(vec2 a, vec2 b) { return vec2(a.x * b.x - a.y * b.y, a.x * b.y + a.y * b.x); }
  float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  // Round once: sapphire, violet, rose, amber, green, aqua
  vec3 jewel(float turn) {
    float x = fract(turn) * 6.0;
    vec3 a = vec3(0.04, 0.24, 1.0), b = vec3(0.40, 0.08, 1.0), c = vec3(1.0, 0.10, 0.42), d = vec3(0.86, 0.32, 0.03), e = vec3(0.10, 0.50, 0.08), g = vec3(0.0, 0.46, 0.55);
    float f = smoothstep(0.0, 1.0, fract(x));
    return x < 1.0 ? mix(a, b, f) : x < 2.0 ? mix(b, c, f) : x < 3.0 ? mix(c, d, f) : x < 4.0 ? mix(d, e, f) : x < 5.0 ? mix(e, g, f) : mix(g, a, f);
  }
  vec2 wave(vec3 x) {
    vec3 p = x * uScale;
    float r = max(length(p), 1e-3);
    return mul(uMix.xy, state(0, p, r)) + (uMix.z != 0.0 || uMix.w != 0.0 ? mul(uMix.zw, state(1, p, r)) : vec2(0.0));
  }
  float thick(vec2 psi) { return log(dot(psi, psi) * uGain + 1e-7); }
  void main() {
    vec3 ray = uTurn * normalize(vec3(vScreen.x * uTan, (vScreen.y + uShift) * uTan, -1.0));
    float middle = -dot(uEye, ray);
    float miss = dot(uEye, uEye) - middle * middle;
    vec3 light = vec3(0.0);
    float through = 1.0;
    const float BALL = 2.9;
    if (miss < BALL * BALL && uLight > 0.0) {
      float half1 = sqrt(BALL * BALL - miss);
      float go = 2.0 * half1 / 100.0;
      float t = middle - half1 + go * hash(gl_FragCoord.xy + fract(uTime) * 17.0);
      float before = -16.0;
      vec3 lamp = uTurn * normalize(vec3(-0.5, 0.75, 0.55)), lamp2 = uTurn * normalize(vec3(0.85, -0.25, 0.1));
      for (int i = 0; i < 100; i++) {
        vec3 x = uEye + ray * t;
        vec2 psi = wave(x);
        float now = thick(psi);
        for (int k = 0; k < 3; k++) {
          float level = uLevels[k];
          if ((before - level) * (now - level) >= 0.0) continue;
          vec3 h = x - ray * go * clamp((now - level) / (now - before), 0.0, 1.0);
          vec2 there = wave(h);
          const float e = 0.012;
          float mid = thick(there);
          vec3 n = normalize(vec3(thick(wave(h + vec3(e, 0, 0))), thick(wave(h + vec3(0, e, 0))), thick(wave(h + vec3(0, 0, e)))) - mid + 1e-6);
          float face = abs(dot(n, ray));
          if (dot(n, ray) > 0.0) n = -n;
          vec3 hue = jewel(atan(there.y, there.x) / 6.2831853 + 0.1);
          float rim = pow(1.0 - face, 2.6);
          float gloss = pow(max(0.0, dot(n, normalize(lamp - ray))), 90.0) + 0.5 * pow(max(0.0, dot(n, normalize(lamp2 - ray))), 40.0);
          float body = 0.05 + 0.13 * max(0.0, dot(n, lamp)) + 0.07 * max(0.0, dot(n, lamp2));
          float strong = k == 0 ? 1.0 : k == 1 ? 0.75 : 0.42;
          light += through * strong * (hue * (body * 0.8 + 1.0 * rim) + vec3(1.0, 0.96, 0.92) * (0.42 * gloss + 0.10 * rim * rim));
          through *= 1.0 - strong * (0.12 + 0.38 * rim);
        }
        float d = exp(now * 0.7);
        d /= 1.0 + 0.3 * d;
        if (d > 0.004) {
          light += through * jewel(atan(psi.y, psi.x) / 6.2831853 + 0.1) * d * go * 0.16;
          through *= exp(-d * go * 0.10);
        }
        before = now;
        t += go;
      }
    }
    // The nucleus
    float near = sqrt(max(miss, 0.0));
    vec3 c = light * uLight + vec3(1.0, 0.86, 0.66) * (0.9 * exp(-near * near * 9000.0) + 0.05 * exp(-near * 22.0)) * mix(1.0, through, uLight);
    // Rings of light going out, or coming in. Like any wave from something that sways, they are weakest along one line.
    if (uRings.w > 0.0 && near < uRings.x + 0.3) {
      vec3 at = uEye + ray * middle;
      float side = at.z / max(near, 1e-3);
      float ring = 0.0;
      for (int i = 0; i < 12; i++) {
        if (float(i) >= uRings.y) break;
        float R = uRings.x - float(i) * uRings.z;
        if (R <= 0.0) continue;
        float w = 0.006 + 0.0035 * R, u = (near - R) / w;
        float env = pow(sin(3.14159265 * (float(i) + 0.5) / uRings.y), 1.5);
        // A shell of light, seen from outside, is brightest at its rim
        ring += env * (exp(-u * u) + 0.07 * exp(-abs(u) * 0.06) * (near < R ? 1.0 : 0.3)) / (1.0 + 0.9 * R);
      }
      c += uWave * ring * uRings.w * (1.0 - 0.85 * side * side) * 1.5;
    }
    gl_FragColor = vec4(c, 1.0);
  }
`;

/** Each place where the electron has been found: a flash, and then a speck that slowly goes out */
export const LOOK_VERTEX = /* glsl */ `
  attribute vec2 aWhen; // when it was found, and how long it is remembered
  uniform mat3 uBack;   // from the atom to the screen
  uniform float uScale, uClock, uFar, uTan, uShift, uAspect, uRows, uSize;
  varying float vLight, vFlash;
  void main() {
    vec3 p = uBack * (position / uScale);
    float depth = uFar - p.z;
    gl_Position = vec4(p.x / (depth * uTan * uAspect), p.y / (depth * uTan) - uShift, 0.0, 1.0);
    float age = uClock - aWhen.x;
    vFlash = exp(-max(age, 0.0) * 7.0);
    float left = clamp(1.0 - age / aWhen.y, 0.0, 1.0);
    vLight = age < 0.0 || depth < 0.5 ? 0.0 : left * left * mix(0.45, 1.25, smoothstep(-2.2, 2.2, p.z));
    gl_PointSize = vLight > 0.0 ? uRows / 800.0 * (uSize + 22.0 * vFlash * smoothstep(2.0, 5.5, uSize)) * (5.5 / depth) : 0.0;
  }
`;
export const LOOK_FRAGMENT = /* glsl */ `
  uniform float uSpeck;
  varying float vLight, vFlash;
  void main() {
    vec2 q = 2.0 * gl_PointCoord - 1.0;
    float r2 = dot(q, q);
    if (r2 > 1.0) discard;
    float s = exp(-r2 * 5.0) + vFlash * exp(-r2 * 40.0) * 2.0;
    gl_FragColor = vec4(mix(vec3(0.62, 0.78, 1.0), vec3(1.0, 0.95, 0.85), vFlash) * s * vLight * (uSpeck + 0.9 * vFlash), 1.0);
  }
`;
