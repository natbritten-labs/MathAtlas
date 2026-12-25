/** Looks up, for each pixel of the sky, the place in the source picture its light came from. Twin of deflection() in lib/relativity/lensing.ts. */
export const LENS_SHADER = `#version 300 es
precision highp float;
uniform sampler2D u_image;
uniform vec2 u_size;    // pixels
uniform float u_unit;   // pixels per Einstein unit
uniform float u_width;  // width of the picture, Einstein units
uniform vec2 u_lens;
uniform int u_kind;     // 0 none, 1 point, 2 galaxy, 3 ellipse, 4 pair
uniform vec3 u_shape;   // strength, flattening, gap
out vec4 colour;
vec2 bend(vec2 p) {
  float s = u_shape.x;
  if (u_kind == 1) return p * s * s / max(1e-6, dot(p, p));
  if (u_kind == 2) return p * s / sqrt(dot(p, p) + 0.0009);
  if (u_kind == 3) {
    vec2 q = vec2(1.0 - u_shape.y, 1.0 + u_shape.y);
    return q * p * s / sqrt(dot(q, p * p) + 0.0009);
  }
  if (u_kind == 4) {
    vec2 a = p - vec2(u_shape.z * 0.5, 0.0);
    vec2 b = p + vec2(u_shape.z * 0.5, 0.0);
    return 0.5 * s * s * (a / max(1e-6, dot(a, a)) + b / max(1e-6, dot(b, b)));
  }
  return vec2(0.0);
}
void main() {
  vec2 sky = (gl_FragCoord.xy - 0.5 * u_size) / u_unit;
  vec2 source = sky - bend(sky - u_lens);
  colour = vec4(textureLod(u_image, 0.5 + source / u_width, 0.0).rgb, 1.0);
}`;
