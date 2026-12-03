/**
 * Escher Circle Limit shader.
 * Renders Escher-style tilings with procedural tile motifs,
 * real-time Mobius rotation, and configurable {p,q} and color palette.
 */

export const ESCHER_CIRCLE_LIMIT_FRAGMENT = `
  precision highp float;

  uniform vec2 u_resolution;
  uniform float u_p;
  uniform float u_q;
  uniform float u_time;
  uniform vec2 u_mobiusA;
  uniform vec2 u_mobiusB;
  uniform int u_motifType;   // 0=geometric, 1=fish-like, 2=angular
  uniform vec3 u_color1;
  uniform vec3 u_color2;
  uniform vec3 u_color3;

  #define PI 3.14159265359
  #define MAX_ITER 150

  // GLSL ES 1.00 polyfills (acosh/tanh unavailable in WebGL 1)
  float _acosh(float x) {
    return log(x + sqrt(x * x - 1.0));
  }
  float _tanh(float x) {
    float e2x = exp(2.0 * x);
    return (e2x - 1.0) / (e2x + 1.0);
  }

  vec2 cmul(vec2 a, vec2 b) {
    return vec2(a.x*b.x - a.y*b.y, a.x*b.y + a.y*b.x);
  }

  vec2 cdiv(vec2 a, vec2 b) {
    float d = dot(b, b);
    return vec2(a.x*b.x + a.y*b.y, a.y*b.x - a.x*b.y) / d;
  }

  vec2 cconj(vec2 z) {
    return vec2(z.x, -z.y);
  }

  vec2 mobius(vec2 z, vec2 a, vec2 b) {
    vec2 num = cmul(a, z) + b;
    vec2 den = cmul(cconj(b), z) + cconj(a);
    return cdiv(num, den);
  }

  vec2 circleInversion(vec2 z, vec2 c, float r) {
    vec2 dz = z - c;
    float d2 = dot(dz, dz);
    return c + (r * r / d2) * dz;
  }

  vec3 geodesicCircle(vec2 p1, vec2 p2) {
    float det = 2.0 * (p1.x * p2.y - p2.x * p1.y);
    if (abs(det) < 1e-8) return vec3(0.0, 0.0, 1e10);
    float p1r2 = dot(p1, p1);
    float p2r2 = dot(p2, p2);
    float cx = (p2.y * (p1r2 + 1.0) - p1.y * (p2r2 + 1.0)) / det;
    float cy = (p1.x * (p2r2 + 1.0) - p2.x * (p1r2 + 1.0)) / det;
    float r = sqrt(max(0.0, cx*cx + cy*cy - 1.0));
    return vec3(cx, cy, r);
  }

  // Procedural motif within the fundamental domain
  float motif(vec2 z, float p, int mtype) {
    float angle = atan(z.y, z.x);
    float r = length(z);

    if (mtype == 0) {
      // Geometric: concentric arcs
      return sin(r * 20.0 + angle * p) * 0.5 + 0.5;
    } else if (mtype == 1) {
      // Fish-like: curved body shape
      float body = smoothstep(0.0, 0.3, r) * smoothstep(0.8, 0.3, r);
      float fin = sin(angle * 3.0) * 0.3 * smoothstep(0.2, 0.5, r);
      return body + fin;
    } else {
      // Angular: sharp triangular motif
      float sector = fract(angle / (2.0 * PI) * p);
      return step(0.3, sector) * step(sector, 0.7);
    }
  }

  void main() {
    vec2 uv = (gl_FragCoord.xy - 0.5 * u_resolution) / min(u_resolution.x, u_resolution.y) * 2.2;

    // Apply Mobius transform
    if (length(u_mobiusB) > 1e-6 || abs(u_mobiusA.x - 1.0) > 1e-6 || abs(u_mobiusA.y) > 1e-6) {
      uv = mobius(uv, u_mobiusA, u_mobiusB);
    }

    float r = length(uv);
    if (r >= 1.0) {
      gl_FragColor = vec4(0.02, 0.02, 0.05, 1.0);
      return;
    }

    float p = u_p;
    float q = u_q;
    // cosh(circumradius) = cot(pi/p) * cot(pi/q); cos(pi/q)/sin(pi/p) would be the inradius
    float circumR = _tanh(0.5 * _acosh(max(1.0, (cos(PI/p) * cos(PI/q)) / (sin(PI/p) * sin(PI/q)))));

    vec2 z = uv;
    int reflections = 0;
    bool odd = false;

    for (int iter = 0; iter < MAX_ITER; iter++) {
      bool reflected = false;

      for (int edge = 0; edge < 20; edge++) {
        if (float(edge) >= p) break;

        float a1 = 2.0 * PI * float(edge) / p;
        float a2 = 2.0 * PI * float(edge + 1) / p;
        vec2 v1 = circumR * vec2(cos(a1), sin(a1));
        vec2 v2 = circumR * vec2(cos(a2), sin(a2));

        vec3 gc = geodesicCircle(v1, v2);

        if (gc.z < 1e8) {
          float dz = length(z - gc.xy);
          if (dz < gc.z) {
            z = circleInversion(z, gc.xy, gc.z);
            reflected = true;
            reflections++;
            odd = !odd;
            break;
          }
        }
      }

      if (!reflected) break;
    }

    // Generate color from motif and reflection parity
    float m = motif(z, p, u_motifType);

    vec3 color;
    if (odd) {
      color = mix(u_color1, u_color2, m);
    } else {
      color = mix(u_color2, u_color3, m);
    }

    // Subtle time-based shimmer
    color += 0.03 * sin(u_time * 0.5 + float(reflections) * 0.7);

    // Edge lines (thin)
    float edgeDist = 1e10;
    for (int edge = 0; edge < 20; edge++) {
      if (float(edge) >= p) break;
      float a1 = 2.0 * PI * float(edge) / p;
      float a2 = 2.0 * PI * float(edge + 1) / p;
      vec2 v1 = circumR * vec2(cos(a1), sin(a1));
      vec2 v2 = circumR * vec2(cos(a2), sin(a2));
      vec3 gc = geodesicCircle(v1, v2);
      if (gc.z < 1e8) {
        edgeDist = min(edgeDist, abs(length(z - gc.xy) - gc.z));
      }
    }
    float lineWeight = 1.0 - smoothstep(0.0, 0.005, edgeDist);
    color = mix(color, vec3(0.0), lineWeight * 0.8);

    // Boundary fade
    float edgeFade = smoothstep(1.0, 0.97, r);
    color *= edgeFade;

    gl_FragColor = vec4(color, 1.0);
  }
`;
