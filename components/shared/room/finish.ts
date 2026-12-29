/** Last step: the dark of the room, film-like highlights, soft corners, and grain so gradients never band */
export const FINISH = {
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uAspect: { value: 1 }, uCentre: { value: 0.56 }, uGlow: { value: 1 } },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform float uAspect;
    uniform float uCentre;
    uniform float uGlow; // how much the dark of the room itself glows
    varying vec2 vUv;
    float grain(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main() {
      vec2 d = (vUv - vec2(0.5, uCentre)) * vec2(min(uAspect, 1.4), 1.0);
      float glow = exp(-dot(d, d) * 5.0);
      vec3 room = mix(vec3(0.0012, 0.0015, 0.0042), vec3(0.0075, 0.0085, 0.024), glow);
      vec3 c = texture2D(tDiffuse, vUv).rgb + room * uGlow;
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
