/**
 * Curvature spectrum morpher shader.
 * Smoothly transitions a tiled pattern between spherical (K>0),
 * Euclidean (K=0), and hyperbolic (K<0) geometry.
 */

export const CURVATURE_MORPH_FRAGMENT = `
  precision highp float;

  uniform vec2 u_resolution;
  uniform float u_curvature;  // K: -1 to +1
  uniform float u_time;
  uniform float u_gridDensity;

  #define PI 3.14159265359

  // Project from the model of curvature K
  // K > 0: stereographic projection from sphere
  // K = 0: identity (Euclidean)
  // K < 0: Poincare disk projection
  vec2 projectFromModel(vec2 uv, float K) {
    float r2 = dot(uv, uv);

    if (abs(K) < 0.001) {
      return uv; // Euclidean
    }

    if (K > 0.0) {
      // Spherical: stereographic. Scale factor = 2/(1+K*r^2)
      float scale = 2.0 / (1.0 + K * r2);
      return uv * scale;
    } else {
      // Hyperbolic: Poincare disk metric factor = 2/(1-|K|*r^2)
      float absK = abs(K);
      if (absK * r2 >= 1.0) return uv * 100.0; // outside disk
      float scale = 2.0 / (1.0 - absK * r2);
      return uv * scale;
    }
  }

  // Grid pattern in the projected (metric-aware) space
  float gridPattern(vec2 p, float density) {
    vec2 g = abs(fract(p * density) - 0.5);
    float d = min(g.x, g.y);
    return smoothstep(0.0, 0.02, d);
  }

  // Triangle tiling pattern
  float trianglePattern(vec2 p, float density) {
    p *= density;
    // Hex grid
    vec2 s = vec2(1.0, 1.7320508);
    vec2 h = s * 0.5;
    vec2 a = mod(p, s) - h;
    vec2 b = mod(p + h, s) - h;
    vec2 gv = length(a) < length(b) ? a : b;
    float d = length(gv);
    return smoothstep(0.05, 0.08, d);
  }

  void main() {
    vec2 uv = (gl_FragCoord.xy - 0.5 * u_resolution) / min(u_resolution.x, u_resolution.y) * 2.0;

    float K = u_curvature;
    float r = length(uv);

    // Background
    vec3 bgColor = vec3(0.05, 0.05, 0.1);

    // Boundary check for hyperbolic case
    if (K < -0.001 && r >= 1.0 / sqrt(abs(K))) {
      gl_FragColor = vec4(bgColor, 1.0);
      return;
    }

    // Boundary check for spherical case (wrap around)
    if (K > 0.001 && r >= PI / sqrt(K)) {
      gl_FragColor = vec4(bgColor, 1.0);
      return;
    }

    // Project to get the "true" coordinates in the geometry
    vec2 projected = projectFromModel(uv, K);

    // Grid
    float density = u_gridDensity > 0.0 ? u_gridDensity : 3.0;
    float grid = gridPattern(projected, density);
    float triGrid = trianglePattern(projected, density * 0.5);

    // Color based on curvature
    vec3 positiveColor = vec3(0.94, 0.27, 0.27);  // red for spherical
    vec3 zeroColor = vec3(0.9, 0.9, 0.9);          // white for Euclidean
    vec3 negativeColor = vec3(0.23, 0.51, 0.96);   // blue for hyperbolic

    vec3 baseColor;
    if (K >= 0.0) {
      baseColor = mix(zeroColor, positiveColor, K);
    } else {
      baseColor = mix(zeroColor, negativeColor, -K);
    }

    // Metric distortion visualization: color intensity based on metric factor
    float metricFactor;
    if (abs(K) < 0.001) {
      metricFactor = 1.0;
    } else if (K > 0.0) {
      metricFactor = 2.0 / (1.0 + K * r * r);
    } else {
      float absK = abs(K);
      float denom = 1.0 - absK * r * r;
      metricFactor = denom > 0.01 ? 2.0 / denom : 10.0;
    }

    float metricViz = clamp(metricFactor * 0.3, 0.2, 1.0);

    // Compose
    vec3 color = baseColor * metricViz;
    color = mix(color * 0.3, color, grid);
    color = mix(color * 0.5, color, triGrid);

    // Boundary glow for hyperbolic
    if (K < -0.001) {
      float boundary = 1.0 / sqrt(abs(K));
      float glow = smoothstep(boundary, boundary * 0.8, r);
      color *= glow;

      // Disk boundary line
      float boundaryLine = 1.0 - smoothstep(0.0, 0.005, abs(r - boundary));
      color = mix(color, vec3(0.5, 0.5, 0.7), boundaryLine * 0.5);
    }

    gl_FragColor = vec4(color, 1.0);
  }
`;
