/**
 * The picture lies in the plane of complex numbers, measured from the place the eye looks at, in units of half the
 * height of the view. Places are whole numbers of 2^−26, so that they stay exact when the eye is very close.
 */
export const GRID = 2 ** 26;

const TRAVEL = /* glsl */ `
  uniform float uWind;   // 0 the first sky, 1 the second
  uniform float uLift;   // how far the sheets stand apart while it winds
  uniform vec2 uFocus;
  uniform float uScale;
  /** The sheets rise like a spiral stair, those far out less steeply */
  float rise(float turn) { return uLift * turn / (1.0 + abs(turn) / 9.0); }
  vec2 times(vec2 a, vec2 b) { return vec2(a.x * b.x - a.y * b.y, a.x * b.y + a.y * b.x); }
  /** t + (e^(tz) − 1) / t, as in lib/schanuel/two-skies.ts */
  vec2 travel(vec2 z, float t) {
    vec2 a = t * z;
    vec2 near = z + times(z, a) * 0.5 + times(z, times(a, a)) / 6.0 + times(z, times(a, times(a, a))) / 24.0;
    vec2 far = (exp(a.x) * vec2(cos(a.y), sin(a.y)) - vec2(1.0, 0.0)) / max(t, 1e-3);
    return vec2(t, 0.0) + (dot(a, a) < 0.01 ? near : far);
  }
`;

/** Rose where the sky was wound one way, violet where it was wound the other way */
const TINTS = /* glsl */ `
  vec3 wound(float turn) { return mix(vec3(0.20, 0.17, 1.0), vec3(1.0, 0.13, 0.42), smoothstep(-2.6, 2.6, turn)); }
`;

export const STAR_VERTEX = /* glsl */ `
  attribute ivec2 aFrom;
  attribute ivec2 aTo;
  attribute vec4 aKind;  // burden of the equation, its degree, whether the number is real, and a lot
  uniform ivec2 uCell;   // the focus: whole part, and the rest
  uniform vec2 uRest;
  uniform float uPixel;  // buffer pixels to one CSS pixel
  uniform float uGain;
  uniform float uSize;
  uniform float uDegree;
  uniform float uTime;
  uniform float uLimit;  // largest star, in CSS pixels
  uniform float uSeen;
  varying vec3 vColour;
  varying float vSpread;
  varying float vSpike;
  ${TRAVEL}${TINTS}
  void main() {
    vec2 z = vec2(aFrom) / ${GRID.toFixed(1)};
    vec3 at;
    #ifdef SECOND
      if (uWind > 0.9999) at = vec3((vec2(aTo - uCell) / ${GRID.toFixed(1)} - uRest) / uScale, 0.0);
      else at = vec3((travel(z, uWind) - uFocus) / uScale, rise(z.y) / uScale);
      float turn = z.y;
      vec3 tint = wound(turn);
      // Where the sheet is stretched the stars grow with it, and where it is squeezed they shrink
      float stretch = clamp(exp(uWind * z.x * 0.6), 0.3, 1.5);
      // Few stars start far from the real line, and they are long equations. A little more light shows the outer sheets.
      stretch *= 1.0 + (0.9 + 2.2 * uLift) * smoothstep(1.7, 3.4, abs(turn));
    #else
      at = vec3((vec2(aFrom - uCell) / ${GRID.toFixed(1)} - uRest) / uScale, 0.0);
      float pale = fract(aKind.w * 7.13);
      vec3 tint = mix(vec3(1.0, 0.62, 0.26), vec3(0.96, 0.90, 0.84), pale * pale);
      float stretch = 1.0;
    #endif
    vec4 eye = modelViewMatrix * vec4(at, 1.0);
    gl_Position = projectionMatrix * eye;
    float simple = 9.0 / (aKind.x + 1.0);
    float flux = uGain * pow(simple, 3.0) * (aKind.z > 0.5 ? mix(0.0015, 1.0, smoothstep(0.62, 1.9, simple)) : 1.0);
    float across = 2.75 / max(-eye.z, 0.15);
    float r = uSize * stretch * sqrt(flux) * mix(1.0, across, 0.8);
    r = uLimit * r / (uLimit + r);
    float least = 0.62;
    float dim = min(1.0, pow(r / least, 2.0));
    r = max(r, least);
    vSpike = smoothstep(5.0, 11.0, r);
    vSpread = mix(3.2, 9.0, vSpike);
    gl_PointSize = 2.0 * r * vSpread * uPixel;
    float twinkle = 1.0 + 0.22 * sin(uTime * (0.7 + 1.9 * aKind.w) + aKind.w * 400.0) * smoothstep(0.9, 0.2, vSpike);
    bool hidden = uDegree > 0.5 && abs(min(aKind.y, 5.0) - uDegree) > 0.5;
    if (hidden || eye.z > -0.12 || uSeen < 0.002) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 0.0; }
    vColour = mix(tint, vec3(1.0, 0.94, 0.90), 0.35 * vSpike) * dim * twinkle * uSeen * mix(0.34, 1.0, smoothstep(0.62, 2.6, r)) * smoothstep(0.12, 0.7, -eye.z);
  }
`;
export const STAR_FRAGMENT = /* glsl */ `
  varying vec3 vColour;
  varying float vSpread;
  varying float vSpike;
  void main() {
    vec2 p = (gl_PointCoord * 2.0 - 1.0) * vSpread;
    float d = dot(p, p);
    float edge = smoothstep(1.0, 0.55, sqrt(d) / vSpread);
    float core = exp(-d * 1.5);
    float halo = (0.055 / (0.45 + d)) * edge;
    vec2 q = abs(p);
    float spikes = vSpike * 0.24 * (exp(-q.x * 5.0 - q.y * 0.62) + exp(-q.y * 5.0 - q.x * 0.62)) * edge;
    vec3 c = vColour * (core * 1.25 + halo + spikes) + vec3(0.9, 0.85, 0.8) * vSpike * exp(-d * 3.5);
    gl_FragColor = vec4(c, 1.0);
  }
`;

/** Clouds: how crowded the first sky is, painted on the sheet and carried along with it */
export const CLOUD_VERTEX = /* glsl */ `
  attribute vec2 aZ;
  varying vec2 vZ;
  varying float vThin;
  ${TRAVEL}
  void main() {
    vZ = aZ;
    #ifdef SECOND
      vec2 w = travel(aZ, uWind);
      float h = rise(aZ.y);
      vThin = exp(-2.0 * uWind * aZ.x);
    #else
      vec2 w = aZ;
      float h = 0.0;
      vThin = 1.0;
    #endif
    vec4 eye = modelViewMatrix * vec4((w - uFocus) / uScale, h / uScale, 1.0);
    gl_Position = projectionMatrix * eye;
  }
`;
export const CLOUD_FRAGMENT = /* glsl */ `
  uniform sampler2D uCrowd;
  uniform vec2 uReach;   // the texture covers −reach to reach
  uniform float uSeen;
  uniform float uLift;
  varying vec2 vZ;
  varying float vThin;
  ${TINTS}
  void main() {
    float c = max(0.0, texture2D(uCrowd, vZ / uReach * 0.5 + 0.5).r - 0.08);
    vec2 rim = smoothstep(vec2(1.0), vec2(0.8), abs(vZ) / uReach);
    #ifdef SECOND
      vec3 tint = mix(wound(vZ.y), vec3(0.10, 0.10, 0.60), 0.25);
    #else
      vec3 tint = mix(vec3(0.12, 0.20, 0.55), vec3(1.0, 0.50, 0.18), smoothstep(0.02, 0.75, c));
    #endif
    // Far from the real line the few stars stand in rows, which make clouds only while the sheets are up
    tint *= mix(smoothstep(3.6, 2.0, abs(vZ.y)), 1.0, min(1.0, uLift));
    gl_FragColor = vec4(tint * min(0.5, c * c * min(vThin, 2.0)) * uSeen * rim.x * rim.y, 1.0);
  }
`;

/** A few lights placed by hand: the star on its way, the meeting, and the rings round a place */
export const LIGHT_VERTEX = /* glsl */ `
  attribute vec4 aLight; // kind (0 spark, 1 ring, 2 meeting, 3 star), radius in CSS pixels, brightness, unused
  attribute vec3 aTint;
  uniform float uPixel;
  varying vec3 vTint;
  varying float vKind;
  varying float vRadius;
  void main() {
    vTint = aTint * aLight.z;
    vKind = aLight.x;
    vRadius = aLight.y * uPixel;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = aLight.z > 0.002 ? 2.0 * aLight.y * uPixel : 0.0;
  }
`;
export const LIGHT_FRAGMENT = /* glsl */ `
  varying vec3 vTint;
  varying float vKind;
  varying float vRadius;
  uniform float uTime;
  void main() {
    vec2 p = gl_PointCoord * 2.0 - 1.0;
    float r = length(p);
    vec3 c;
    if (vKind < 0.5) c = vTint * (exp(-r * r * 22.0) * 1.6 + 0.10 * exp(-r * 5.0)) * smoothstep(1.0, 0.6, r);
    else if (vKind < 1.5) c = vTint * smoothstep(1.6, 0.5, abs(r - 0.88) * vRadius);
    else {
      vec2 q = abs(p);
      float fade = smoothstep(1.0, 0.35, r);
      float arms = (exp(-q.x * 95.0) * exp(-q.y * 5.0) + exp(-q.y * 95.0) * exp(-q.x * 5.0)) * fade;
      vec2 s = abs(vec2(p.x + p.y, p.x - p.y)) * 0.7071;
      float small = (exp(-s.x * 130.0) * exp(-s.y * 12.0) + exp(-s.y * 130.0) * exp(-s.x * 12.0)) * fade;
      float ring = exp(-pow((r - 0.34) * 24.0, 2.0)) * 0.035;
      c = vec3(1.0, 0.93, 0.86) * (1.7 * exp(-r * r * 900.0) + 0.9 * arms + 0.35 * small) * vTint.g
        + mix(vec3(1.0, 0.66, 0.30), vec3(0.95, 0.22, 0.62), 0.5 + 0.5 * p.y) * (0.10 * exp(-r * 11.0) + ring) * fade * vTint.g;
    }
    gl_FragColor = vec4(c, 1.0);
  }
`;
