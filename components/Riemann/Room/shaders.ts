/** ζ, read from the strip that lib/rh/flight.ts writes. Smooth between its points. */
const FIELD = /* glsl */ `
  precision highp sampler2D;
  uniform sampler2D uStrip; // rows of ζ, going round and round: a across, t along
  uniform float uRows;      // rows in the strip
  uniform float uNow;       // height t of the camera
  const float PER = 16.0, REACH = 5.0;
  vec4 four(float f) {
    float g = f * f, h = g * f;
    return vec4(-0.5 * f + g - 0.5 * h, 1.0 - 2.5 * g + 1.5 * h, 0.5 * f + 2.0 * g - 1.5 * h, -0.5 * g + 0.5 * h);
  }
  vec2 strip(vec2 at) { // at = (a, t)
    float c = clamp((at.x + REACH) * PER, 0.0, 2.0 * REACH * PER), r = at.y * PER;
    float ci = floor(c), ri = floor(r);
    vec4 u = four(c - ci), v = four(r - ri);
    vec2 z = vec2(0.0);
    for (int j = 0; j < 4; j++) {
      int y = int(mod(ri + float(j) - 1.0, uRows));
      for (int i = 0; i < 4; i++)
        z += u[i] * v[j] * texelFetch(uStrip, ivec2(clamp(int(ci) + i - 1, 0, int(2.0 * REACH * PER)), y), 0).xy;
    }
    return z;
  }
  // ln|ζ| from a value of the strip
  float level(vec2 z, vec2 at) {
    float l = 0.5 * log(dot(z, z) + 1e-9) - 0.5 * clamp(at.x, -REACH, REACH) * log(at.y / 6.2831853);
    return l * smoothstep(REACH, 3.0, at.x); // the sea is flat a long way out
  }
  // How high the ground is drawn: deep at a zero, and mountains that do not hide the sky
  float ground(float l) { return l > 0.0 ? 2.3 * (1.0 - exp(-l * 0.26)) : 0.62 * l / (1.0 - l * 0.13); }
`;

const SKY = /* glsl */ `
  uniform sampler2D uLights; // the sum of the waves, along ln x
  uniform vec2 uSpan;        // how far left and right the lights reach, as slopes
  uniform float uTime, uBright;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 x) {
    vec2 i = floor(x), f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  // Northern lights: curtains that hang where the waves add up. d points away from the eye, blur softens a reflection.
  vec3 sky(vec3 d, float blur) {
    float up = max(d.y, 0.0) / max(length(d.xz), 1e-3);
    vec3 c = mix(vec3(0.006, 0.010, 0.034), vec3(0.0006, 0.0010, 0.006), smoothstep(0.0, 0.55, up));
    c += vec3(0.012, 0.040, 0.060) * exp(-up * 15.0) * 0.8;
    if (d.z < -0.02) {
      float x = d.x / -d.z;
      float sway = 0.006 * sin(up * 21.0 + uTime * 0.5 + x * 9.0) + 0.004 * sin(up * 43.0 - uTime * 0.8 + x * 17.0);
      float u = (x + sway - uSpan.x) / (uSpan.y - uSpan.x);
      float inside = smoothstep(-0.01, 0.03, u) * smoothstep(1.01, 0.97, u);
      float sum = 0.0;
      if (blur > 0.0) { for (int i = -2; i <= 2; i++) sum += textureLod(uLights, vec2(u + float(i) * blur, 0.5), 0.0).r * 0.2; }
      else sum = textureLod(uLights, vec2(u, 0.5), 0.0).r;
      float power = max(sum, 0.0);
      float foot = 0.045 + 0.012 * sin(x * 6.0 + uTime * 0.13) + 0.008 * sin(x * 15.0 - uTime * 0.21);
      float tall = 0.13 + 0.50 * power;
      float h = (up - foot) / tall;
      float curtain = smoothstep(-0.10, 0.05, h) * exp(-max(h, 0.0) * 2.1);
      float rays = 0.62 + 0.55 * noise(vec2(x * 46.0, uTime * 0.35)) * noise(vec2(x * 13.0 + 7.0, uTime * 0.2 + up * 1.5) );
      vec3 hue = mix(vec3(0.10, 1.0, 0.52), vec3(0.16, 0.55, 1.0), smoothstep(0.1, 0.75, h));
      hue = mix(hue, vec3(0.75, 0.22, 1.0), smoothstep(0.6, 1.7, h));
      c += uBright * inside * hue * curtain * rays * (2.6 * power * power + 0.55 * power + 0.028);
      c += uBright * inside * vec3(0.75, 1.0, 0.85) * power * power * 1.3 * exp(-pow((h - 0.03) * 13.0, 2.0));
    }
    return c;
  }
`;

export const LAND_VERTEX = /* glsl */ `
  ${FIELD}
  varying vec2 vAt;
  varying vec3 vPlace;
  void main() {
    vAt = vec2(position.x, uNow + position.y);
    vec2 z = strip(vAt);
    vPlace = vec3(position.x, ground(level(z, vAt)), -position.y);
    gl_Position = projectionMatrix * viewMatrix * vec4(vPlace, 1.0);
  }
`;

export const LAND_FRAGMENT = /* glsl */ `
  ${FIELD}
  ${SKY}
  varying vec2 vAt;
  varying vec3 vPlace;
  uniform float uFront; // the zeros are alight up to this height
  float net(float v, float width) { // thin lines at whole numbers, the same width on screen everywhere
    float w = fwidth(v);
    float d = abs(fract(v + 0.5) - 0.5);
    float line = 1.0 - smoothstep(w * (width - 0.6), w * (width + 0.6), d);
    return line * smoothstep(0.75, 0.16, w);
  }
  // Round once: sapphire, violet, rose, gold, emerald
  vec3 jewel(float turn) {
    float x = fract(turn) * 5.0;
    vec3 a = vec3(0.05, 0.28, 1.0), b = vec3(0.42, 0.12, 1.0), c = vec3(1.0, 0.13, 0.42), d = vec3(1.0, 0.56, 0.12), e = vec3(0.04, 0.80, 0.62);
    float f = smoothstep(0.0, 1.0, fract(x));
    return x < 1.0 ? mix(a, b, f) : x < 2.0 ? mix(b, c, f) : x < 3.0 ? mix(c, d, f) : x < 4.0 ? mix(d, e, f) : mix(e, a, f);
  }
  void main() {
    vec2 at = vAt;
    vec2 z = strip(at);
    float l = level(z, at);
    const float e = 0.03;
    float lx = level(strip(at + vec2(e, 0.0)), at + vec2(e, 0.0));
    float lt = level(strip(at + vec2(0.0, e)), at + vec2(0.0, e));
    float g = ground(l);
    vec3 n = normalize(vec3(-(ground(lx) - g) / e, 1.0, (ground(lt) - g) / e));
    vec3 ray = normalize(vPlace - cameraPosition);
    float far = length(vPlace - cameraPosition);
    float face = max(0.0, -dot(n, ray));

    // Dark glass that mirrors the lights in the sky
    vec3 r = reflect(ray, n);
    r.y = abs(r.y);
    float fresnel = 0.05 + 0.95 * pow(1.0 - face, 4.0);
    vec3 c = sky(r, 0.006) * (0.16 + 0.95 * fresnel);

    // The direction ζ points in colours the ground, and its size and direction rule a net of small squares over it
    float turn = atan(z.y, z.x) / 6.2831853;
    vec3 tint = jewel(turn);
    float slope = smoothstep(0.0, 1.2, abs(l));
    c += tint * (0.004 + 0.075 * slope * (0.35 + 0.65 * face * n.y));
    float whole = turn * 12.0;
    // The angle jumps from ½ to −½ somewhere; there, measure it from the other side
    float other = atan(-z.y, -z.x) / 6.2831853 * 12.0;
    float lines = max(fwidth(whole) < fwidth(other) + 1e-4 ? net(whole, 0.75) : net(other, 0.75), net(l * 12.0 / 6.2831853, 0.75));
    float fade = exp(-far * 0.055) * smoothstep(4.6, 3.0, at.x);
    c += (tint + 0.04) * lines * (0.07 + 0.95 * slope) * fade;

    // Light comes up out of the zeros
    float lit = smoothstep(uFront + 0.3, uFront - 0.8, at.y);
    float well = exp(l * 1.5) ;
    c += lit * vec3(1.0, 0.62, 0.24) * (1.5 * exp(-well * 6.0) + 0.16 * exp(-well * 3.2));
    // The wave of light that runs ahead and finds them
    c += vec3(1.0, 0.7, 0.35) * 0.55 * exp(-pow((at.y - uFront) * 1.6, 2.0)) * exp(-abs(at.x) * 0.55);

    vec3 air = sky(normalize(vec3(ray.x, 0.012, ray.z)), 0.0) * 0.8;
    c = mix(air, c, exp(-pow(far * 0.019, 2.0)));
    gl_FragColor = vec4(c, 1.0);
  }
`;

export const SKY_VERTEX = /* glsl */ `
  varying vec3 vRay;
  void main() {
    vRay = position;
    vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.0);
    gl_Position = p.xyww;
  }
`;
export const SKY_FRAGMENT = /* glsl */ `
  ${SKY}
  varying vec3 vRay;
  void main() {
    vec3 d = normalize(vRay);
    vec3 c = sky(d, 0.0);
    // Stars, fixed to the sky
    vec2 q = vec2(atan(d.x, -d.z), d.y) * 95.0;
    vec2 cell = floor(q);
    float h = hash(cell);
    if (h > 0.93 && d.y > 0.02) {
      vec2 at = cell + 0.2 + 0.6 * vec2(hash(cell + 3.1), hash(cell + 7.7));
      float size = length(q - at);
      c += vec3(0.8, 0.88, 1.0) * exp(-size * size * 60.0) * (0.15 + 1.3 * pow(hash(cell + 1.3), 4.0)) * smoothstep(0.02, 0.2, d.y)
        * (0.75 + 0.25 * sin(uTime * (1.0 + 2.0 * h) + h * 400.0));
    }
    gl_FragColor = vec4(c, 1.0);
  }
`;

/** One beam of light for each zero, always turned to face the camera */
export const BEAM_VERTEX = /* glsl */ `
  attribute float aZero;   // the height t of the zero
  uniform float uNow, uFront, uPicked;
  varying vec2 vUv;
  varying float vLight;
  void main() {
    vUv = position.xy;
    float ahead = aZero - uNow;
    vec3 foot = vec3(0.0, 0.0, -ahead);
    vec3 across = normalize(cross(vec3(0.0, 1.0, 0.0), cameraPosition - foot));
    float far = length(cameraPosition - foot);
    float chosen = 1.0 - smoothstep(0.0, 0.01, abs(aZero - uPicked));
    float since = uFront - aZero;
    float rise = smoothstep(0.0, 1.6, since);
    float tall = (2.7 + 1.6 * chosen) * rise;
    vec3 p = foot + across * position.x * (0.20 + 0.006 * far) + vec3(0.0, mix(-2.6, tall, position.y), 0.0);
    float fade = smoothstep(0.6, 3.6, ahead) * exp(-pow(max(ahead, 0.0) * 0.019, 2.0));
    vLight = fade * rise * (1.0 + 2.2 * exp(-pow(since - 0.8, 2.0)) + 1.6 * chosen) * (uPicked > 0.0 ? mix(0.35, 1.0, chosen) : 1.0);
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
  }
`;
export const BEAM_FRAGMENT = /* glsl */ `
  varying vec2 vUv;
  varying float vLight;
  void main() {
    float x = min(abs(vUv.x), 1.0), y = clamp(vUv.y, 0.0, 1.0);
    float core = exp(-x * x * 160.0), halo = exp(-x * x * 9.0) * (1.0 - x);
    float up = pow(1.0 - y, 1.3) * smoothstep(0.0, 0.25, y);
    vec3 c = vec3(1.0, 0.90, 0.72) * core * 3.6 + vec3(1.0, 0.50, 0.16) * halo * 0.36;
    gl_FragColor = vec4(c * up * vLight, 1.0);
  }
`;

/** The numbers under the lights */
export const NUMBER_FRAGMENT = /* glsl */ `
  uniform sampler2D uText;
  uniform float uSeen;
  varying vec2 vUv;
  void main() { gl_FragColor = vec4(vec3(0.80, 1.0, 0.90) * texture2D(uText, vUv).a * uSeen, 1.0); }
`;
