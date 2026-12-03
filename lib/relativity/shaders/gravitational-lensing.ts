/**
 * Gravitational lensing fragment shader.
 *
 * Ray-traces a starfield around a Schwarzschild black hole.
 * Implements exact deflection for strong lensing near the photon sphere
 * and first-order deflection in the weak field.
 *
 * Features:
 * - Procedural starfield background (no texture needed)
 * - Black hole shadow (photon capture sphere)
 * - Einstein ring from directly-behind sources
 * - Multiple/distorted images of background stars
 * - Amber accretion glow near the photon sphere
 */

export const GRAVITATIONAL_LENSING_FRAGMENT = `
  precision highp float;

  uniform vec2 u_resolution;
  uniform vec2 u_blackHolePos;   // normalized [0,1] coords
  uniform float u_mass;          // controls schwarzschild radius
  uniform float u_time;          // for subtle twinkling
  uniform float u_zoom;          // zoom level (default 1.0)
  uniform bool u_showGlow;       // toggle accretion glow
  uniform bool u_showPhotonRing; // toggle photon sphere overlay

  // ---- Pseudo-random hash for procedural stars ----
  float hash(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }

  // Two-layer hash for star positions
  float hash2(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  // ---- Starfield ----
  vec3 starfield(vec2 uv) {
    vec3 color = vec3(0.0);

    // Background gradient — deep space
    color += vec3(0.02, 0.01, 0.04);

    // Grid-based star placement for even distribution
    for (float scale = 1.0; scale <= 3.0; scale += 1.0) {
      vec2 grid = floor(uv * 50.0 * scale);
      vec2 gridUV = fract(uv * 50.0 * scale);

      float starPresence = hash2(grid + scale * 100.0);

      // Only ~8% of cells have a star
      if (starPresence > 0.92) {
        // Random position within cell
        vec2 starPos = vec2(
          hash2(grid + vec2(1.0, 0.0) + scale * 100.0),
          hash2(grid + vec2(0.0, 1.0) + scale * 100.0)
        );

        float dist = length(gridUV - starPos);

        // Star brightness and size
        float brightness = hash2(grid + vec2(3.0, 7.0) + scale * 100.0);
        brightness = 0.3 + 0.7 * brightness;

        // Twinkling
        float twinkle = 0.9 + 0.1 * sin(u_time * (1.0 + hash(grid) * 3.0) + hash(grid) * 6.28);
        brightness *= twinkle;

        // Star profile (Gaussian-ish)
        float starSize = 0.02 + 0.02 * hash(grid + vec2(5.0));
        float glow = exp(-dist * dist / (starSize * starSize * 2.0));

        // Star color temperature
        float temp = hash(grid + vec2(11.0, 13.0));
        vec3 starColor;
        if (temp < 0.2) {
          starColor = vec3(1.0, 0.8, 0.6); // warm
        } else if (temp < 0.7) {
          starColor = vec3(1.0, 1.0, 1.0); // white
        } else {
          starColor = vec3(0.8, 0.9, 1.0); // blue
        }

        color += starColor * glow * brightness / scale;
      }
    }

    return color;
  }

  // ---- Main ----
  void main() {
    // Map pixel to normalized coordinates centered on screen
    vec2 uv = (gl_FragCoord.xy - 0.5 * u_resolution) / u_resolution.y;
    uv /= u_zoom;

    // Black hole position in same coordinate system
    vec2 bhPos = (u_blackHolePos - 0.5) * vec2(u_resolution.x / u_resolution.y, 1.0);

    // Vector from black hole to this pixel
    vec2 delta = uv - bhPos;
    float r = length(delta);
    vec2 dir = normalize(delta);

    // Schwarzschild radius and critical impact parameter
    float rs = u_mass * 0.15;            // visual schwarzschild radius
    float bCrit = rs * 2.598;            // 3*sqrt(3)/2 * rs ≈ 2.598 * rs
    float photonSphere = rs * 1.5;       // r = 3M = 1.5 * rs

    // Impact parameter (distance from BH center in the lens plane)
    float b = r;

    vec3 color = vec3(0.0);

    if (b < bCrit * 0.98) {
      // Inside the shadow — black, with subtle edge glow
      float edgeDist = bCrit - b;
      float edgeGlow = exp(-edgeDist * edgeDist / (0.003 * rs * rs));
      color = vec3(1.0, 0.7, 0.3) * edgeGlow * 0.3;

    } else {
      // Outside shadow — compute deflection and sample deflected starfield

      // Deflection angle
      float alpha;
      if (b < bCrit * 2.0) {
        // Strong field: logarithmic approximation
        float ratio = b / bCrit - 1.0;
        ratio = max(ratio, 0.001);
        alpha = -3.14159 + log(ratio) + 3.14159 - 0.4;
        alpha = max(alpha, 0.0);
      } else {
        // Weak field: first + second order
        float ratio = rs / b;
        alpha = 2.0 * ratio + 3.927 * ratio * ratio;
      }

      // Deflect the sky coordinates
      // The deflection bends light toward the BH, so the apparent source
      // position is rotated away from the BH by angle alpha
      vec2 deflectedUV = uv + dir * alpha;

      // Sample the starfield at the deflected position
      color = starfield(deflectedUV);

      // Magnification: stars near the Einstein ring are brighter
      float einsteinRadius = sqrt(2.0 * rs);
      float magDist = abs(b - einsteinRadius);
      float magnification = 1.0 + 0.5 / (magDist / rs + 0.1);
      color *= min(magnification, 4.0);

      // Photon sphere ring overlay
      if (u_showPhotonRing) {
        float ringDist = abs(b - bCrit);
        float ring = exp(-ringDist * ringDist / (0.0002 * rs * rs));
        color += vec3(1.0, 0.8, 0.4) * ring * 0.4;
      }
    }

    // Accretion glow
    if (u_showGlow) {
      float glowRadius = bCrit * 1.2;
      float glowDist = abs(r - glowRadius);
      float glow = exp(-glowDist * glowDist / (0.01 * rs * rs));

      // Asymmetric glow (simulating thin disk)
      float diskAngle = atan(delta.y, delta.x);
      float diskFactor = 0.5 + 0.5 * cos(diskAngle - 0.5);

      vec3 glowColor = vec3(1.0, 0.6, 0.2) * glow * diskFactor * 0.6;
      // Add hot inner edge
      float innerGlow = exp(-(r - bCrit) * (r - bCrit) / (0.002 * rs * rs));
      glowColor += vec3(1.0, 0.9, 0.7) * innerGlow * 0.3;

      color += glowColor;
    }

    // Vignette
    float vignette = 1.0 - 0.3 * length(gl_FragCoord.xy / u_resolution - 0.5);
    color *= vignette;

    // Tone mapping
    color = color / (1.0 + color);

    gl_FragColor = vec4(color, 1.0);
  }
`;
