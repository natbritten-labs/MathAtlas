/**
 * Every thread is a true tube around its circle in four-dimensional space, projected point by point.
 * Stereographic projection keeps angles, so the tube stays round. It gets thicker as it nears infinity,
 * which is exactly how it should look.
 */
const FIBRE = /* glsl */ `
  uniform vec4 uTurn;
  uniform float uReach;
  attribute vec4 aPair;
  attribute vec3 aColour;
  attribute vec4 aState; // grown, width, brightness, phase
  const float TAU = 6.28318530718;
  vec2 times(vec2 a, vec2 b) { return vec2(a.x * b.x - a.y * b.y, a.x * b.y + a.y * b.x); }
  vec2 bar(vec2 a) { return vec2(a.x, -a.y); }
  vec4 turned() {
    return vec4(
      times(uTurn.xy, aPair.xy) + times(uTurn.zw, aPair.zw),
      times(bar(uTurn.xy), aPair.zw) - times(bar(uTurn.zw), aPair.xy)
    );
  }
  // The room has its vertical axis up the screen
  vec3 stand(vec3 p) { return vec3(p.x, p.z, -p.y); }
`;

export const THREAD_VERTEX = /* glsl */ `
  ${FIBRE}
  varying vec3 vColour;
  varying vec3 vNormal;
  varying vec3 vView;
  varying vec3 vPlace;
  varying float vAlong;
  varying float vBright;
  void main() {
    float grown = aState.x;
    vec4 q0 = turned();
    // Space the samples evenly along the projected circle, not along the original
    float rho = min(length(q0.zw), 0.9999);
    float start = length(q0.zw) > 1e-4 ? atan(q0.w, q0.z) : 0.0;
    float k = max(sqrt((1.0 - rho) / (1.0 + rho)), 0.16);
    float beta = (position.x - 0.5) * TAU * grown * 0.99999;
    // Grow from the side nearest the middle of the room, outwards both ways
    float alpha = 3.14159265 + 2.0 * atan(tan(beta * 0.5) / k * 1.0);
    float s = alpha - start + 1.57079633;
    vec2 e = vec2(cos(s), sin(s));
    vec4 q = vec4(times(e, q0.xy), times(e, q0.zw));
    vec4 n1 = vec4(-bar(q.zw), bar(q.xy));
    vec4 n2 = vec4(-n1.y, n1.x, -n1.w, n1.z);
    vec4 side = cos(position.y) * n1 + sin(position.y) * n2;
    float tip = 1.0 - smoothstep(0.42, 0.5, abs(position.x - 0.5)) * (1.0 - smoothstep(0.9, 1.0, grown));
    // Far out, a thread tapers away to nothing. It has to reach zero: the thread through infinity would
    // otherwise be drawn as a tube wide enough to swallow the camera.
    float out0 = sqrt((1.0 + q.w) / max(1.0 - q.w, 0.004)); // its distance from the middle, safe at infinity
    float r = aState.y * (1.0 - smoothstep(uReach * 0.42, uReach * 1.05, out0)) * tip * step(0.0005, grown);
    vec4 p4 = cos(r) * q + sin(r) * side;
    vec4 out4 = cos(r) * side - sin(r) * q;
    float depth = max(1.0 - p4.w, 0.004);
    vec3 p = stand(p4.xyz / depth);
    vec3 n = normalize(stand(out4.xyz * depth + p4.xyz * out4.w));
    vec4 view = viewMatrix * vec4(p, 1.0);
    vNormal = mat3(viewMatrix) * n;
    vView = view.xyz;
    vPlace = p;
    vColour = aColour;
    vAlong = s + aState.w;
    vBright = aState.z;
    gl_Position = projectionMatrix * view;
    // Circles you chose are never hidden behind the rest of the field
    if (aState.z > 1.02) {
      vec4 nearer = projectionMatrix * vec4(view.xy, view.z + 6.0, 1.0);
      gl_Position.z = nearer.z / nearer.w * gl_Position.w;
    }
  }
`;

export const THREAD_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform float uReach;
  uniform float uAway;
  varying vec3 vColour;
  varying vec3 vNormal;
  varying vec3 vView;
  varying vec3 vPlace;
  varying float vAlong;
  varying float vBright;
  void main() {
    float far = 1.0 - smoothstep(uReach * 0.36, uReach, length(vPlace));
    if (far < 0.004) discard;
    vec3 n = normalize(vNormal);
    vec3 v = normalize(-vView);
    vec3 key = normalize(vec3(-0.45, 0.8, 0.55));
    float lit = 0.5 + 0.5 * dot(n, key);
    float edge = pow(1.0 - max(dot(n, v), 0.0), 2.5);
    float shine = pow(max(dot(n, normalize(key + v)), 0.0), 60.0);
    // A slow pulse of light runs once round every circle
    float pulse = pow(0.5 + 0.5 * cos(vAlong - uTime * 0.55), 14.0);
    // Threads further back sink into the dark
    float air = mix(1.0, 0.1, smoothstep(uAway - 1.6, uAway + 2.2, -vView.z));
    vec3 c = vColour * (0.03 + 0.62 * lit * lit * lit) + vColour * edge * 0.28;
    c += (vColour * 0.5 + 0.5) * shine * 0.35;
    c += (vColour * 1.7 + 0.05) * pulse;
    gl_FragColor = vec4(c * air * vBright * mix(0.1, 1.0, far), 1.0);
  }
`;

export const BEAD_VERTEX = /* glsl */ `
  ${FIBRE}
  uniform vec3 uBall;
  uniform float uBallSize;
  varying vec3 vColour;
  varying float vBright;
  void main() {
    vec4 q = turned();
    vec2 across = times(q.xy, bar(q.zw)) * 2.0;
    vec3 at = stand(vec3(across, dot(q.xy, q.xy) - dot(q.zw, q.zw)));
    vec3 centre = uBall + at * uBallSize;
    float front = dot(at, normalize(cameraPosition - centre));
    float size = uBallSize * (0.021 + 0.55 * aState.y) * smoothstep(0.0, 0.12, aState.x);
    vColour = aColour;
    vBright = aState.z * mix(0.08, 1.0, smoothstep(-0.12, 0.3, front));
    gl_Position = projectionMatrix * viewMatrix * vec4(centre + position * size, 1.0);
    gl_Position.z = (gl_Position.z / gl_Position.w * 0.001 - 0.99) * gl_Position.w;
  }
`;

export const BEAD_FRAGMENT = /* glsl */ `
  varying vec3 vColour;
  varying float vBright;
  void main() { gl_FragColor = vec4((vColour * 1.05 + 0.03) * vBright, 1.0); }
`;

export const BALL_VERTEX = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    vec4 view = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalMatrix * normal;
    vView = view.xyz;
    gl_Position = projectionMatrix * view;
    gl_Position.z = (gl_Position.z / gl_Position.w * 0.001 - 0.985) * gl_Position.w;
  }
`;

export const BALL_FRAGMENT = /* glsl */ `
  uniform float uHover;
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    vec3 n = normalize(vNormal);
    float edge = pow(1.0 - max(dot(n, normalize(-vView)), 0.0), 3.0);
    float sky = pow(max(dot(n, normalize(vec3(-0.45, 0.8, 0.55))), 0.0), 22.0);
    vec3 c = vec3(0.004, 0.006, 0.016) + vec3(0.30, 0.42, 0.72) * edge * (0.6 + 0.25 * uHover) + vec3(0.10, 0.12, 0.17) * sky;
    gl_FragColor = vec4(c, 0.965);
  }
`;

/** Last step: the dark of the room, film-like highlights, soft corners, and grain so gradients never band */
export const FINISH = {
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uAspect: { value: 1 }, uCentre: { value: 0.56 } },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform float uAspect;
    uniform float uCentre;
    varying vec2 vUv;
    float grain(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main() {
      vec2 d = (vUv - vec2(0.5, uCentre)) * vec2(min(uAspect, 1.4), 1.0);
      float glow = exp(-dot(d, d) * 5.0);
      vec3 room = mix(vec3(0.0012, 0.0015, 0.0042), vec3(0.0075, 0.0085, 0.024), glow);
      vec3 c = texture2D(tDiffuse, vUv).rgb + room;
      c *= 1.0 - 0.35 * smoothstep(0.45, 1.1, length(d));
      // Roll highlights off by brightness, so bright threads keep their colour
      float peak = max(c.r, max(c.g, c.b));
      float soft = 1.0 - exp(-peak * 1.25);
      c = mix(c * soft / max(peak, 1e-4), vec3(soft), 0.22 * smoothstep(0.75, 1.0, soft));
      c = mix(12.92 * c, 1.055 * pow(max(c, 0.0), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
      c += (grain(gl_FragCoord.xy + fract(uTime) * 61.0) - 0.5) * 0.018;
      gl_FragColor = vec4(c, 1.0);
    }
  `,
};
