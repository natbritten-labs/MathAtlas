import { CORNER, EDGE, MIRRORS, WALLS, type Vec4 } from '@/lib/hyperbolic-geometry/honeycomb';

const vec4 = (v: Vec4) => `vec4(${v.map((x) => x.toFixed(9)).join(', ')})`;

/**
 * Every pixel follows a straight line of hyperbolic space. Whenever it passes a mirror of the honeycomb we
 * reflect it back, so it never leaves one small tetrahedron, and distances never grow too large to handle.
 */
export const HONEYCOMB_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec2 vScreen;
  uniform mat4 uFrame; // columns: right, up, forward, and where you are
  uniform float uTan, uShift, uPixel, uReveal, uParity;
  uniform vec4 uWall; // the window under the pointer
  uniform float uPointed;
  const vec4 A = ${vec4(MIRRORS[0])};
  const vec4 B = ${vec4(MIRRORS[1])};
  const vec4 C = ${vec4(MIRRORS[2])};
  const vec4 D = ${vec4(MIRRORS[3])};
  const vec4 E = ${vec4(EDGE[1])};
  const vec4 CORNER = ${vec4(CORNER)};
  const float BEAM = 0.034;
  const float KNOT = 0.066;
  float md(vec4 a, vec4 b) { return dot(a.xyz, b.xyz) - a.w * b.w; }

  vec3 lampColour(float parity) {
    return parity > 0.5 ? vec3(1.0, 0.42, 0.085) : vec3(0.13, 0.20, 1.0);
  }

  void main() {
    vec2 s = vec2(vScreen.x, vScreen.y + uShift) * uTan;
    vec4 p = uFrame[3];
    vec4 v = (s.x * uFrame[0] + s.y * uFrame[1] + uFrame[2]) / sqrt(1.0 + dot(s, s));
    vec4 p0 = p, v0 = v;
    float parity = uParity, far = 0.0;
    vec3 light = vec3(0.0);
    float clear = 1.0;
    float cone = uPixel / sqrt(1.0 + dot(s, s));
    vec3 mist = vec3(0.0);
    for (int i = 0; i < 110; i++) {
      for (int k = 0; k < 9; k++) {
        float a = md(p, A); if (a < 0.0) { p -= 2.0 * a * A; v -= 2.0 * md(v, A) * A; }
        float b = md(p, B); if (b < 0.0) { p -= 2.0 * b * B; v -= 2.0 * md(v, B) * B; }
        float c = md(p, C); if (c < 0.0) { p -= 2.0 * c * C; v -= 2.0 * md(v, C) * C; }
        float d = md(p, D); if (d < 0.0) { p -= 2.0 * d * D; v -= 2.0 * md(v, D) * D; parity = 1.0 - parity; }
        if (min(min(a, b), min(c, d)) >= 0.0) break;
      }
      float e1 = md(p, D), e2 = md(p, E);
      float beam = asinh(sqrt(e1 * e1 + e2 * e2));
      float knot = acosh(max(-md(p, CORNER), 1.0));
      // Far away a beam is thinner than a pixel. Keep it one pixel wide, and let it cover less of it instead.
      float pixel = cone * sinh(far);
      float wide = max(BEAM, 0.7 * pixel), big = max(KNOT, 0.9 * pixel);
      float near = min(beam - wide, knot - big);
      // The lamp in the middle of each cell leaves a little light in the air
      float air = p.w * p.w - 1.0;
      float shown = 1.0 - smoothstep(uReveal - 0.6, uReveal, far);
      float dim = exp(-max(far - 0.5, 0.0) * 0.62) * shown;
      if (near < 0.0006 + 0.1 * pixel) {
        bool isKnot = knot - big < beam - wide;
        vec4 g = isKnot ? -CORNER : e1 * D + e2 * E;
        g += md(g, p) * p;
        g /= sqrt(max(md(g, g), 1e-12));
        vec4 lamp = vec4(0.0, 0.0, 0.0, 1.0);
        lamp += md(lamp, p) * p;
        lamp /= sqrt(max(md(lamp, lamp), 1e-12));
        float facing = max(md(g, lamp), 0.0), toEye = max(-md(g, v), 0.0);
        vec4 half1 = lamp - v;
        half1 /= sqrt(max(md(half1, half1), 1e-12));
        float shine = pow(max(md(g, half1), 0.0), 70.0);
        vec3 hue = lampColour(parity), other = lampColour(1.0 - parity);
        vec3 c = hue * (0.02 + 0.85 * facing * facing / max(air, 0.3)) + (hue + 0.5) * shine * 0.9;
        c += mix(hue, other, 0.7) * pow(1.0 - toEye, 3.0) * 0.28;
        // Corners glow by themselves, and carry further than the beams
        if (isKnot) c = c * 0.6 + mix(vec3(1.0, 0.66, 0.34), hue, 0.25) * (0.35 + 1.9 * toEye * toEye) * exp(min(far, 6.0) * 0.30);
        float cover = isKnot ? KNOT * KNOT / (big * big) : BEAM / wide;
        light += clear * c * dim * cover;
        clear *= 1.0 - cover * shown;
        if (clear < 0.03 || shown < 0.01) break;
        // A beam that only half covers its pixel lets the ones behind show through
        near = 2.4 * wide;
      }
      float go = max(near, 0.002) * 0.98;
      mist += clear * lampColour(parity) * dim * go * 0.0030 / (air + 0.07);
      float ch = cosh(go), sh = sinh(go);
      vec4 q = p * ch + v * sh;
      v = p * sh + v * ch;
      p = q / sqrt(-md(q, q));
      v += md(v, p) * p;
      v /= sqrt(md(v, v));
      far += go;
      if (far > 8.5) break;
    }
    light += mist;
    // Past sight, the crowd of cells melts into one glow
    light += clear * vec3(0.006, 0.005, 0.022) * smoothstep(3.0, 9.0, uReveal);

    // The window you point at
    float reach = -md(p0, uWall) / md(v0, uWall);
    if (uPointed > 0.0 && reach > 0.0 && reach < 1.0) {
      vec4 at = (p0 + v0 * reach) / sqrt(1.0 - reach * reach);
      float edge = 1e3;
      ${WALLS.map((w) => `{ float d = md(at, ${vec4(w)}); if (abs(md(uWall, ${vec4(w)}) - 1.0) > 0.01) edge = min(edge, d); }`).join('\n      ')}
      if (edge > 0.0) light += uPointed * vec3(1.0, 0.72, 0.42) * (0.008 + 0.16 * exp(-edge * 11.0));
    }
    gl_FragColor = vec4(min(light, vec3(30.0)), 1.0);
  }
`;
