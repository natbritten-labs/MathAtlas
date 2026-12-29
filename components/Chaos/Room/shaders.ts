import { BETA, CLOUD, RHO, SIGMA, STEP } from '@/lib/chaos/room';

const num = (v: number) => (Number.isInteger(v) ? `${v}.0` : String(v));

export const FILL_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

/** Moves every speck along Lorenz's equations, or gathers them all into a new cloud */
export const STEP_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D uPlaces;
  uniform vec3 uDrop, uStretch;
  uniform float uGather;
  uniform int uSteps;
  vec3 flow(vec3 p) {
    return vec3(${num(SIGMA)} * (p.y - p.x), p.x * (${num(RHO)} - p.z) - p.y, p.x * p.y - ${num(BETA)} * p.z);
  }
  float hash(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * 0.1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }
  void main() {
    if (uGather > 0.5) {
      // A small ball of starts. A speck's colour is its place along the way the ball will be stretched.
      vec2 at = gl_FragCoord.xy;
      float a = hash(at), b = hash(at + 71.3), c = hash(at + 153.7);
      float up = 2.0 * a - 1.0, ring = sqrt(1.0 - up * up), r = pow(c, 1.0 / 3.0);
      vec3 ball = r * vec3(up, ring * cos(6.2831853 * b), ring * sin(6.2831853 * b));
      float s = dot(ball, uStretch);
      gl_FragColor = vec4(uDrop + ${num(CLOUD / 2)} * ball, (2.0 + 3.0 * s - s * s * s) / 4.0); // every colour equally often
      return;
    }
    vec4 speck = texture2D(uPlaces, vUv);
    vec3 p = speck.xyz;
    const float h = ${num(STEP)};
    for (int i = 0; i < 8; i++) {
      if (i >= uSteps) break;
      vec3 a = flow(p), b = flow(p + 0.5 * h * a), c = flow(p + 0.5 * h * b), d = flow(p + h * c);
      p += h / 6.0 * (a + 2.0 * b + 2.0 * c + d);
    }
    gl_FragColor = vec4(p, speck.w);
  }
`;

export const SPECK_VERTEX = /* glsl */ `
  precision highp float;
  uniform sampler2D uPlaces;
  uniform vec3 uColours[7];
  uniform float uSize, uLight;
  varying vec3 vColour;
  void main() {
    vec4 speck = texture2D(uPlaces, position.xy);
    vec4 view = modelViewMatrix * vec4(speck.xyz, 1.0);
    float at = clamp(speck.w, 0.0, 1.0) * 5.999;
    int i = int(at);
    vec3 c = mix(uColours[i], uColours[i + 1], smoothstep(0.0, 1.0, at - float(i)));
    float size = uSize / -view.z;
    // Never smaller than a pixel: draw it fainter instead
    vColour = c * uLight * min(1.0, size * size) * mix(1.5, 0.5, smoothstep(5.0, 10.0, -view.z));
    gl_PointSize = max(size, 1.0);
    gl_Position = projectionMatrix * view;
  }
`;
export const SPECK_FRAGMENT = /* glsl */ `
  varying vec3 vColour;
  void main() {
    vec2 d = gl_PointCoord - 0.5;
    gl_FragColor = vec4(vColour * exp(-dot(d, d) * 9.0), 1.0);
  }
`;

export const PATH_VERTEX = /* glsl */ `
  attribute float aAt;
  uniform float uHead;
  varying float vAt;
  varying float vDepth;
  void main() {
    vec4 view = modelViewMatrix * vec4(position, 1.0);
    vAt = uHead - aAt;
    vDepth = -view.z;
    gl_Position = projectionMatrix * view;
  }
`;
export const PATH_FRAGMENT = /* glsl */ `
  uniform float uSilk, uLead;
  varying float vAt;
  varying float vDepth;
  void main() {
    if (vAt < 0.0) discard;
    float near = mix(1.6, 0.35, smoothstep(5.0, 10.0, vDepth));
    vec3 silk = vec3(0.10, 0.14, 0.42) * uSilk;
    vec3 lead = vec3(1.0, 0.62, 0.22) * (0.9 * exp(-vAt * 0.9) + 0.10 * exp(-vAt * 0.09)) * uLead;
    gl_FragColor = vec4((silk + lead) * near, 1.0);
  }
`;
