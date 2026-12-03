/**
 * Shared vertex shader for fullscreen quad rendering.
 * Used by the hyperbolic tiling, Escher limit, and other GPU-based demos.
 */

export const FULLSCREEN_QUAD_VERTEX = `
  attribute vec2 a_position;

  void main() {
    gl_Position = vec4(a_position, 0.0, 1.0);
  }
`;
