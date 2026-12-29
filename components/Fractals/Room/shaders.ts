/**
 * Works out one picture of the Mandelbrot set. Every point is followed through its difference d from
 * the orbit of the dive's centre, as in lib/fractals/escape.ts, so that ordinary numbers are enough.
 * It keeps: the colour's place on its circle (xy), log2 of the distance to the set (z), and 1 outside the set (w).
 */
export const PICTURE_FRAGMENT = /* glsl */ `
  precision highp float;
  precision highp int;
  varying vec2 vUv;
  uniform sampler2D uOrbit;
  uniform int uEnd, uSteps;
  uniform vec2 uCentre, uTurn, uGuide, uSize;
  uniform float uHalf, uAspect;
  uniform bool uShallow;
  vec2 mul(vec2 a, vec2 b) { return vec2(a.x * b.x - a.y * b.y, a.x * b.y + a.y * b.x); }
  vec2 orbit(int m) { return texelFetch(uOrbit, ivec2(m & 1023, m >> 10), 0).xy; }
  bool inBody(vec2 c) {
    float x = c.x - 0.25, y2 = c.y * c.y, q = x * x + y2;
    return q * (q + x) < 0.25 * y2 || (c.x + 1.0) * (c.x + 1.0) + y2 < 0.0625;
  }
  void main() {
    vec2 at = (vUv * 2.0 - 1.0) * vec2(uAspect, 1.0);
    vec2 e = uCentre + uHalf * mul(uTurn, at);
    gl_FragColor = vec4(0.0, 0.0, -14.0, 0.0);
    // Inside the two largest parts of the set, or of the copy at the bottom, there is nothing to work out
    if (uShallow && inBody(uGuide + e)) return;
    if (!uShallow && inBody(mul(e / uSize.x, vec2(cos(uSize.y), -sin(uSize.y))) )) return;
    vec2 d = vec2(0.0), g = vec2(0.0);
    int m = 0;
    for (int n = 0; n <= uSteps; n++) {
      vec2 Z = orbit(m), z = Z + d;
      float size = dot(z, z);
      if (size > 1e6) {
        float logz = 0.5 * log(size);
        float steps = max(0.0, float(n) + 1.0 - log2(logz / 0.6931472));
        float big = max(abs(g.x), abs(g.y));
        float away = big > 0.0 ? sqrt(size) * logz / (big * length(g / big)) : 1e4;
        float phase = 5.0 * log(steps + 8.0);
        gl_FragColor = vec4(cos(phase), sin(phase), clamp(log2(max(away, 1e-6)), -14.0, 6.0), 1.0);
        return;
      }
      if (size < dot(d, d) || m == uEnd) { d = z; m = 0; Z = vec2(0.0); }
      g = 2.0 * mul(z, g);
      g.x += uHalf;
      d = mul(2.0 * Z + d, d) + e;
      m++;
    }
  }
`;

/** Lays the pictures over each other, the closest last, and lights the result */
export const VIEW_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec2 vScreen;
  uniform sampler2D uPicture[5];
  uniform vec4 uPlace[5]; // where the screen lies in each picture: a turn and scale (xy), then a shift (zw)
  uniform vec4 uFit[5];   // the picture's shape, how far it shows, log2 of its size next to the view, and how much to shrink it
  uniform float uDrift, uLight, uPixel, uShift;
  uniform vec3 uTouch;
  void lay(inout vec4 all, sampler2D picture, vec4 place, vec4 fit, vec2 p) {
    if (fit.y <= 0.0) return;
    vec2 q = vec2(place.x * p.x - place.y * p.y, place.x * p.y + place.y * p.x) + place.zw;
    q.x /= fit.x;
    float edge = max(abs(q.x), abs(q.y));
    if (edge >= 1.0) return;
    vec4 v = textureLod(picture, q * 0.5 + 0.5, fit.w);
    v.z += fit.z;
    all = mix(all, v, fit.y * smoothstep(1.0, 0.86, edge));
  }
  vec4 look(vec2 p) {
    vec4 all = vec4(0.0, 0.0, 2.0, 1.0);
    lay(all, uPicture[0], uPlace[0], uFit[0], p);
    lay(all, uPicture[1], uPlace[1], uFit[1], p);
    lay(all, uPicture[2], uPlace[2], uFit[2], p);
    lay(all, uPicture[3], uPlace[3], uFit[3], p);
    lay(all, uPicture[4], uPlace[4], uFit[4], p);
    return all;
  }
  vec3 palette(float t) {
    // Sea, midnight, violet, rose, ember, and back
    vec3 c[6];
    c[0] = vec3(0.01, 0.20, 0.30); c[1] = vec3(0.02, 0.07, 0.42); c[2] = vec3(0.16, 0.04, 0.46);
    c[3] = vec3(0.55, 0.05, 0.30); c[4] = vec3(0.80, 0.22, 0.05); c[5] = vec3(0.16, 0.05, 0.22);
    float at = fract(t / 6.2831853) * 6.0;
    vec3 sum = vec3(0.0);
    for (int i = 0; i < 6; i++) {
      float d = abs(at - float(i));
      d = min(d, 6.0 - d);
      sum += c[i] * smoothstep(1.0, 0.0, d);
    }
    return sum;
  }
  float relief(vec4 v) { return clamp(v.z + 7.0, 0.0, 9.0); }
  void main() {
    vec2 p = vScreen + vec2(0.0, uShift);
    vec4 v = look(p);
    float o = 1.6 * uPixel;
    vec2 slope = vec2(relief(look(p + vec2(o, 0.0))) - relief(v), relief(look(p + vec2(0.0, o))) - relief(v)) / o;
    float near = exp2(v.z); // distance to the set, in half screens
    vec3 normal = normalize(vec3(-slope * 0.045, 1.0));
    vec2 lamp = vec2(cos(uDrift * 1.7 + 2.2), sin(uDrift * 1.7 + 2.2));
    float lit = dot(normal, normalize(vec3(lamp, 0.55)));
    float gleam = pow(max(0.0, dot(normal, normalize(vec3(lamp, 1.6)))), 24.0);
    float hue = atan(v.y, v.x + 1e-6) + uDrift;
    vec3 c = palette(hue);
    float tone = 0.3 + 0.7 * length(v.xy);
    float x = log2(near / uPixel); // the same distance in pixels
    vec3 field = c * (0.16 + 1.5 * max(0.0, lit) * lit) * mix(0.32, tone, smoothstep(-1.0, 4.0, x));
    // The set's own edge glows, finer than a thread. Where threads crowd together they grow dark again.
    float line = exp(-(x - 1.2) * (x - 1.2) * 0.62);
    vec3 warm = mix(vec3(1.0, 0.47, 0.13), vec3(0.30, 0.62, 1.0), 0.5 - 0.5 * cos(hue));
    vec3 thread = mix(warm, vec3(1.0, 0.93, 0.82), 0.35 * line) * 1.25 * line;
    vec3 colour = (field + thread + (c * 1.5 + 0.05) * gleam) * v.w;
    float d = length(vScreen - uTouch.xy);
    colour *= 1.0 + 1.5 * uTouch.z * exp(-d * d * 40.0);
    gl_FragColor = vec4(colour * uLight, 1.0);
  }
`;
