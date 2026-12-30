/** One stroke of the brush, carried to its place by one symmetry. The stroke's own points are a row of a texture. */
export const PETAL_VERTEX = /* glsl */ `
  precision highp sampler2D;
  attribute vec4 aTurn;  // axis and angle
  attribute vec3 aKind;  // reflected or not, when it leaves, and which family of colours
  uniform sampler2D uPoints; // xyz and width, one row to a stroke
  uniform float uRow, uCount, uOpen, uDrawn, uWide;
  uniform vec2 uGo;          // how far the copies have gone: those about the first corner, and all the others
  uniform mat3 uSpin;
  varying vec3 vPlace, vNormal;
  varying vec2 vUv;
  varying float vHue, vHere;
  vec4 row(float i) { return texelFetch(uPoints, ivec2(int(clamp(i, 0.0, uCount - 1.0)), int(uRow)), 0); }
  vec4 along(float s) {
    float x = s * (uCount - 1.0), i = floor(x), f = x - i;
    vec4 a = row(i - 1.0), b = row(i), c = row(i + 1.0), d = row(i + 2.0);
    return b + 0.5 * f * (c - a + f * (2.0 * a - 5.0 * b + 4.0 * c - d + f * (3.0 * (b - c) + d - a)));
  }
  vec3 turn(vec3 v, vec3 k, float angle) { float c = cos(angle), s = sin(angle); return v * c + cross(k, v) * s + k * dot(k, v) * (1.0 - c); }
  float ease(float x) { x = clamp(x, 0.0, 1.0); return x * x * x * (x * (6.0 * x - 15.0) + 10.0); }
  void main() {
    float s = position.x * uDrawn, y = position.y;
    vec4 here = along(s);
    vec3 t = normalize(along(min(1.0, s + 0.012)).xyz - along(max(0.0, s - 0.012)).xyz + 1e-5);
    vec3 out1 = normalize(here.xyz);
    vec3 side = normalize(cross(t, out1) + 1e-5);
    vec3 up = cross(side, t);
    // A veil, pointed at both ends and a little cupped, like a petal
    float w = here.w * uWide * pow(max(0.0, 1.0 - pow(abs(2.0 * position.x - 1.0), 2.2)), 0.8);
    vec3 p = here.xyz + side * y * w + up * (y * y - 0.3) * w * 0.55;
    vec3 n = normalize(up - side * y * 1.1);

    float go = aKind.y == 0.0 ? ease(uGo.x) : ease(uGo.y * 1.9 - aKind.y * 0.9);
    float flip = mix(1.0, aKind.x, go);
    p = turn(p, aTurn.xyz, aTurn.w * go) * flip;
    n = turn(n, aTurn.xyz, aTurn.w * go) * (aKind.x < 0.0 ? sign(flip + 1e-4) : 1.0);
    vPlace = uSpin * p * uOpen;
    vNormal = uSpin * n;
    vUv = position.xy;
    vHue = aKind.z * go;
    // Copies that have not left yet would only pile up on the first
    vHere = aTurn.w == 0.0 && aKind.x > 0.0 ? 1.0 : smoothstep(0.08, 0.7, go);
    gl_Position = projectionMatrix * viewMatrix * vec4(vPlace, 1.0);
  }
`;

export const PETAL_FRAGMENT = /* glsl */ `
  uniform vec3 uFrom, uTo, uFar;
  uniform float uLight, uLamp, uThreads;
  varying vec3 vPlace, vNormal;
  varying vec2 vUv;
  varying float vHue, vHere;
  uniform float uGlow, uSheer;
  void main() {
    vec3 v = normalize(cameraPosition - vPlace);
    float face = abs(dot(normalize(vNormal), v));
    float r = length(vPlace);
    vec3 body = mix(uFrom, uTo, smoothstep(0.0, 0.9, vUv.x));
    body = mix(body, uFar, 0.6 * vHue);
    // Threads of light, woven into a veil: the more edge-on it is, the more light you look through
    float thick = 1.0 / (uSheer + face);
    float x = vUv.y * uThreads, w = fwidth(x);
    float d = abs(fract(x) - 0.5);
    float thread = mix(0.22, smoothstep(0.10 + w, 0.02, d), smoothstep(0.7, 0.25, w));
    float y = abs(vUv.y);
    float hem = smoothstep(1.0, 0.95, y) * smoothstep(0.86, 0.95, y);
    float soft = smoothstep(1.0, 0.85, y) * smoothstep(0.0, 0.05, vUv.x) * smoothstep(1.0, 0.93, vUv.x);
    vec3 c = body * soft * (0.030 + 0.20 * thread) * thick * mix(1.25, 0.7, vUv.x) * uGlow;
    c += (body * 0.85 + 0.15) * hem * soft * 0.55 * uGlow;
    // Lit from the lamp in the middle
    c += uLamp * vec3(1.0, 0.62, 0.30) * soft * (0.01 + 0.10 * thread) * smoothstep(0.35, 0.0, vUv.x) / (0.3 + 1.2 * r * r);
    // The far side is dimmer, so that the near side stands out
    float near = dot(vPlace, normalize(cameraPosition));
    c *= mix(0.035, 1.0, smoothstep(-0.35, 0.85, near));
    gl_FragColor = vec4(c * uLight * vHere, 1.0);
  }
`;

export const EDGE_VERTEX = /* glsl */ `
  uniform mat3 uSpin;
  uniform float uSize;
  void main() { gl_Position = projectionMatrix * viewMatrix * vec4(uSpin * position * uSize, 1.0); }
`;
export const EDGE_FRAGMENT = /* glsl */ `
  uniform float uSeen;
  void main() { gl_FragColor = vec4(vec3(0.62, 0.80, 1.0) * uSeen, 1.0); }
`;

/** The lamp in the middle, and the faint light it throws on the air */
export const LAMP_VERTEX = /* glsl */ `
  varying vec2 vAt;
  void main() {
    vAt = position.xy;
    gl_Position = projectionMatrix * (viewMatrix * vec4(0.0, 0.0, 0.0, 1.0) + vec4(position.xy * 3.4, 0.0, 0.0));
  }
`;
export const LAMP_FRAGMENT = /* glsl */ `
  varying vec2 vAt;
  uniform float uLamp;
  void main() {
    float r = length(vAt) * 3.4;
    vec3 c = vec3(1.0, 0.72, 0.40) * 1.3 * exp(-r * r * 90.0) + vec3(1.0, 0.42, 0.14) * 0.10 * exp(-r * 2.6);
    gl_FragColor = vec4(c * uLamp * smoothstep(3.4, 2.2, r), 1.0);
  }
`;
