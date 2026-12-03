/**
 * GPU fragment shader for regular hyperbolic tilings {p,q}.
 * Iteratively reflects each pixel into the fundamental domain using
 * edge reflections of the regular polygon tiling.
 */

export const POINCARE_TILING_FRAGMENT = `
  precision highp float;

  uniform vec2 u_resolution;
  uniform float u_p;        // sides per polygon
  uniform float u_q;        // polygons at each vertex
  uniform float u_time;
  uniform vec2 u_mobiusA;   // Mobius transform parameter (re, im) of a
  uniform vec2 u_mobiusB;   // Mobius transform parameter (re, im) of b
  uniform int u_colorMode;  // 0=alternating, 1=depth gradient, 2=rainbow
  uniform int u_maxIter;

  #define PI 3.14159265359
  #define MAX_ITER 200

  // GLSL ES 1.00 polyfills (acosh/tanh unavailable in WebGL 1)
  float _acosh(float x) {
    return log(x + sqrt(x * x - 1.0));
  }
  float _tanh(float x) {
    float e2x = exp(2.0 * x);
    return (e2x - 1.0) / (e2x + 1.0);
  }

  // Complex number operations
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

  float cabs(vec2 z) {
    return length(z);
  }

  // Apply Mobius transform: T(z) = (a*z + b) / (conj(b)*z + conj(a))
  vec2 mobius(vec2 z, vec2 a, vec2 b) {
    vec2 num = cmul(a, z) + b;
    vec2 den = cmul(cconj(b), z) + cconj(a);
    return cdiv(num, den);
  }

  // Reflect z across a circle with center c and radius r
  vec2 circleInversion(vec2 z, vec2 c, float r) {
    vec2 dz = z - c;
    float d2 = dot(dz, dz);
    return c + (r * r / d2) * dz;
  }

  // Reflect z across a line through the origin at angle theta
  vec2 lineReflect(vec2 z, float theta) {
    float c2 = cos(2.0 * theta);
    float s2 = sin(2.0 * theta);
    return vec2(z.x * c2 + z.y * s2, z.x * s2 - z.y * c2);
  }

  // Compute the geodesic circle (orthogonal to unit circle) through two points
  // Returns (center.x, center.y, radius)
  vec3 geodesicCircle(vec2 p1, vec2 p2) {
    float det = 2.0 * (p1.x * p2.y - p2.x * p1.y);
    if (abs(det) < 1e-8) {
      return vec3(0.0, 0.0, 1e10); // diameter
    }
    float p1r2 = dot(p1, p1);
    float p2r2 = dot(p2, p2);
    float cx = (p2.y * (p1r2 + 1.0) - p1.y * (p2r2 + 1.0)) / det;
    float cy = (p1.x * (p2r2 + 1.0) - p2.x * (p1r2 + 1.0)) / det;
    float r = sqrt(cx*cx + cy*cy - 1.0);
    return vec3(cx, cy, r);
  }

  void main() {
    vec2 uv = (gl_FragCoord.xy - 0.5 * u_resolution) / min(u_resolution.x, u_resolution.y) * 2.2;

    // Apply Mobius transform for user-controlled rotation/translation
    if (length(u_mobiusB) > 1e-6 || abs(u_mobiusA.x - 1.0) > 1e-6 || abs(u_mobiusA.y) > 1e-6) {
      uv = mobius(uv, u_mobiusA, u_mobiusB);
    }

    float r = length(uv);
    if (r >= 1.0) {
      gl_FragColor = vec4(0.05, 0.05, 0.1, 1.0);
      return;
    }

    // Compute vertices of the central polygon
    float p = u_p;
    float q = u_q;
    // cosh(circumradius) = cot(pi/p) * cot(pi/q); cos(pi/q)/sin(pi/p) would be the inradius
    float circumR = _tanh(0.5 * _acosh(max(1.0, (cos(PI/p) * cos(PI/q)) / (sin(PI/p) * sin(PI/q)))));

    // Iteratively reflect into the fundamental domain
    vec2 z = uv;
    int reflections = 0;
    int iMaxIter = u_maxIter > 0 ? u_maxIter : 100;

    for (int iter = 0; iter < MAX_ITER; iter++) {
      if (iter >= iMaxIter) break;

      bool reflected = false;

      // Check each edge of the polygon centered at z's "parent"
      for (int edge = 0; edge < 20; edge++) {
        if (float(edge) >= p) break;

        float a1 = 2.0 * PI * float(edge) / p;
        float a2 = 2.0 * PI * float(edge + 1) / p;

        vec2 v1 = circumR * vec2(cos(a1), sin(a1));
        vec2 v2 = circumR * vec2(cos(a2), sin(a2));

        vec3 gc = geodesicCircle(v1, v2);

        if (gc.z > 1e8) {
          // Diameter: reflect across line
          float lineAngle = atan(v1.y + v2.y, v1.x + v2.x);
          vec2 zr = lineReflect(z, lineAngle);
          // Check if we crossed the edge (toward outside)
          float d1 = length(z);
          float d2 = length(zr);
          if (d2 < d1) {
            z = zr;
            reflected = true;
            reflections++;
            break;
          }
        } else {
          // Check if z is on the "outside" of this edge circle
          float dz = length(z - gc.xy);
          if (dz < gc.z) {
            // Reflect through the geodesic circle
            z = circleInversion(z, gc.xy, gc.z);
            reflected = true;
            reflections++;
            break;
          }
        }
      }

      if (!reflected) break;
    }

    // Color based on mode
    vec3 color;
    float t = float(reflections) / float(iMaxIter);

    if (u_colorMode == 0) {
      // Alternating
      if (reflections == 0 || (reflections / 1) % 2 == 0) {
        color = vec3(0.387, 0.400, 0.945); // indigo-500
      } else {
        color = vec3(0.780, 0.824, 0.996); // indigo-200
      }
    } else if (u_colorMode == 1) {
      // Depth gradient
      color = mix(vec3(0.387, 0.400, 0.945), vec3(0.118, 0.227, 0.541), t);
    } else {
      // Rainbow
      float hue = fract(float(reflections) * 0.1 + u_time * 0.05);
      color = 0.5 + 0.5 * cos(6.283 * (hue + vec3(0.0, 0.33, 0.67)));
    }

    // Fade toward boundary
    float edgeFade = smoothstep(1.0, 0.95, r);
    color *= edgeFade;

    // Edge lines
    float edgeDist = 1e10;
    for (int edge = 0; edge < 20; edge++) {
      if (float(edge) >= p) break;
      float a1 = 2.0 * PI * float(edge) / p;
      vec2 v1 = circumR * vec2(cos(a1), sin(a1));
      float a2 = 2.0 * PI * float(edge + 1) / p;
      vec2 v2 = circumR * vec2(cos(a2), sin(a2));

      vec3 gc = geodesicCircle(v1, v2);
      if (gc.z < 1e8) {
        edgeDist = min(edgeDist, abs(length(z - gc.xy) - gc.z));
      }
    }

    float lineWeight = 1.0 - smoothstep(0.0, 0.008, edgeDist);
    color = mix(color, vec3(0.15), lineWeight * 0.6);

    gl_FragColor = vec4(color, 1.0);
  }
`;
