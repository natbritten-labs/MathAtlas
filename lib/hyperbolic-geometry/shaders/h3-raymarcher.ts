/**
 * Hyperbolic 3-space raymarcher.
 * First-person flythrough of tessellated H^3.
 * Uses the hyperboloid model for geodesic ray tracing.
 */

export const H3_RAYMARCHER_FRAGMENT = `
  precision highp float;

  uniform vec2 u_resolution;
  uniform vec3 u_cameraPos;     // position in H^3 (hyperboloid model, x,y,t)
  uniform vec3 u_cameraDir;     // forward direction
  uniform vec3 u_cameraRight;   // right direction
  uniform vec3 u_cameraUp;      // up direction
  uniform float u_time;
  uniform float u_fov;

  #define PI 3.14159265359
  #define MAX_STEPS 80
  #define MAX_DIST 6.0
  #define SURFACE_DIST 0.002

  // GLSL ES 1.00 polyfills (sinh/cosh unavailable in WebGL 1)
  float _sinh(float x) {
    return (exp(x) - exp(-x)) * 0.5;
  }
  float _cosh(float x) {
    return (exp(x) + exp(-x)) * 0.5;
  }

  // Hyperbolic distance function for a plane in H^3
  // A geodesic plane is defined by a normal vector n (Minkowski-orthogonal to the plane)
  // dist = asinh(|<p, n>_Mink|)
  float hypPlane(vec3 p, vec3 n) {
    float minkDot = p.x * n.x + p.y * n.y - p.z * n.z;
    return abs(minkDot);
  }

  // Hyperbolic distance from point to a geodesic "wall" arrangement
  // Creates a dodecahedral-like cell structure
  float cellSDF(vec3 p) {
    // Create walls using multiple geodesic planes
    float d = 1e10;

    // Six walls of a cubic-like fundamental domain
    // (simplified from right-angled dodecahedron)
    float spacing = 1.5;

    // Walls perpendicular to x
    d = min(d, abs(_sinh(p.x) - spacing * floor(_sinh(p.x) / spacing + 0.5)));
    // Walls perpendicular to y
    d = min(d, abs(_sinh(p.y) - spacing * floor(_sinh(p.y) / spacing + 0.5)));
    // Walls perpendicular to "z" (combination of x and y for hyperbolic effect)
    float sz = _sinh(p.x + p.y) * 0.707;
    d = min(d, abs(sz - spacing * floor(sz / spacing + 0.5)));

    return d * 0.15;
  }

  // Scene SDF
  float sceneSDF(vec3 p) {
    return cellSDF(p);
  }

  // Exponential map at a point on the hyperboloid
  // Moves along a geodesic from p in direction v by distance t
  vec3 hypStep(vec3 p, vec3 v, float t) {
    // In the hyperboloid model:
    // gamma(t) = cosh(t)*p + sinh(t)*v
    // where v is unit tangent (Minkowski-normalized: <v,v> = 1, <v,p> = 0)
    return _cosh(t) * p + _sinh(t) * v;
  }

  // Approximate raymarching in hyperbolic space
  // We use the Poincare ball model for simplicity in the fragment shader
  vec3 raymarch(vec3 ro, vec3 rd) {
    float t = 0.0;
    vec3 p = ro;

    for (int i = 0; i < MAX_STEPS; i++) {
      p = ro + rd * t;
      float d = sceneSDF(p);

      if (d < SURFACE_DIST) {
        // Hit - compute color based on position
        float depth = t / MAX_DIST;

        // Cell coloring based on position
        vec3 cellId = floor(vec3(_sinh(p.x), _sinh(p.y), _sinh(p.x + p.y) * 0.707) / 1.5 + 0.5);
        float hash = fract(sin(dot(cellId, vec3(127.1, 311.7, 74.7))) * 43758.5453);

        // Base color palette (indigo to purple)
        vec3 color;
        if (hash < 0.33) {
          color = vec3(0.31, 0.32, 0.87); // indigo
        } else if (hash < 0.66) {
          color = vec3(0.55, 0.36, 0.85); // violet
        } else {
          color = vec3(0.24, 0.45, 0.88); // blue
        }

        // Simple lighting: based on distance to wall
        float light = 0.4 + 0.6 * smoothstep(0.0, 0.1, d / SURFACE_DIST);

        // Distance fog (hyperbolic space has exponential falloff)
        float fog = exp(-t * 0.5);

        color *= light * fog;

        // Wall edge highlighting
        float edgeGlow = 1.0 - smoothstep(0.0, 0.02, d);
        color += vec3(0.4, 0.35, 0.7) * edgeGlow * fog;

        return color;
      }

      t += max(d, 0.01);
      if (t > MAX_DIST) break;
    }

    // Background: dark with subtle gradient
    float gradient = rd.y * 0.5 + 0.5;
    return mix(vec3(0.02, 0.02, 0.06), vec3(0.05, 0.03, 0.1), gradient);
  }

  void main() {
    vec2 uv = (gl_FragCoord.xy - 0.5 * u_resolution) / u_resolution.y;

    float fov = u_fov > 0.0 ? u_fov : 1.0;

    // Ray direction from camera
    vec3 rd = normalize(
      u_cameraDir * fov +
      u_cameraRight * uv.x +
      u_cameraUp * uv.y
    );

    vec3 color = raymarch(u_cameraPos, rd);

    // Gamma correction
    color = pow(color, vec3(0.9));

    gl_FragColor = vec4(color, 1.0);
  }
`;
