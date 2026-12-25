/** lib/relativity/street.ts, line for line, in GLSL. The tests pin the TypeScript; keep the two together. */
export const STREET_SHADER = `#version 300 es
precision highp float;
out vec4 outColour;
uniform vec2 u_size;
uniform float u_beta, u_z, u_yaw, u_pitch, u_tan;
uniform int u_contraction, u_delay, u_colour, u_beaming;

float hash(float n) { return fract(sin(n * 127.1 + 11.7) * 43758.5453); }
vec3 paint(int k) {
  if (k == 0) return vec3(0.86, 0.42, 0.3);
  if (k == 1) return vec3(0.93, 0.76, 0.42);
  if (k == 2) return vec3(0.42, 0.62, 0.78);
  if (k == 3) return vec3(0.55, 0.72, 0.5);
  return vec3(0.8, 0.8, 0.76);
}
bool slab(vec3 o, vec3 d, vec3 lo, vec3 hi, out float t, out int axis) {
  vec3 inv = 1.0 / mix(d, vec3(1e-6), lessThan(abs(d), vec3(1e-6)));
  vec3 a = (lo - o) * inv, b = (hi - o) * inv;
  vec3 n = min(a, b), f = max(a, b);
  t = max(n.x, max(n.y, n.z));
  axis = n.x >= n.y && n.x >= n.z ? 0 : (n.y >= n.z ? 1 : 2);
  return t < min(f.x, min(f.y, f.z)) && t > 1e-3;
}
vec3 trace(vec3 o, vec3 d) {
  float best = 1e9;
  vec3 sky = vec3(0.05 + 0.1 * max(0.0, d.y), 0.07 + 0.13 * max(0.0, d.y), 0.16 + 0.24 * max(0.0, 1.0 - abs(d.y)));
  vec3 colour = sky;
  if (d.y < -1e-6) {
    float t = -o.y / d.y;
    vec2 p = o.xz + t * d.xz;
    if (abs(p.x) < 3.2) {
      best = t;
      float s = mod(floor(p.x + 50.0) + floor(p.y), 2.0) < 0.5 ? 0.34 : 0.26;
      colour = abs(p.x) < 0.06 && mod(p.y, 2.0) < 1.0 ? vec3(0.95, 0.9, 0.7) : vec3(s, s, s * 1.12);
      // Far tiles blend to their mean instead of shimmering.
      colour = mix(colour, vec3(0.3, 0.3, 0.33), smoothstep(12.0, 45.0, t));
    }
  }
  if (abs(d.x) > 1e-6) {
    float side = d.x > 0.0 ? 1.0 : -1.0;
    float t = (3.2 * side - o.x) / d.x;
    vec2 q = o.yz + t * d.yz;
    float cell = floor(q.y / 4.0);
    float id = mod(cell, 32.0) * 2.0 + (side > 0.0 ? 1.0 : 0.0);
    float tall = 3.0 + 2.6 * hash(id);
    if (t < best && q.x > 0.0 && q.x < tall) {
      best = t;
      vec3 base = paint(int(mod(floor(hash(id + 0.37) * 5.0), 5.0)));
      float u = q.y - cell * 4.0;
      float wx = fract(u), wy = mod(q.x - 0.35, 1.15);
      bool open = wx > 0.26 && wx < 0.74 && wy > 0.3 && wy < 0.95 && u > 0.05 && u < 3.95;
      float k = u < 0.07 ? 0.45 : 0.85;
      colour = open ? (hash(id * 7.0 + floor(u) + 13.0 * floor((q.x - 0.35) / 1.15)) > 0.45 ? vec3(1.0, 0.86, 0.5) : vec3(0.13, 0.17, 0.24)) : base * k;
    }
  }
  float dir = d.z >= 0.0 ? 1.0 : -1.0;
  float start = floor(o.z / 4.0 + 0.5);
  for (int i = -1; i < 40; i++) {
    float c = start + float(i) * dir;
    float z = c * 4.0;
    float nearest = ((dir > 0.0 ? z - 0.2 : z + 2.6) - o.z) * dir;
    if (nearest > 0.0 && nearest / max(1e-6, abs(d.z)) > best) break;
    float s = mod(c, 2.0) > 0.5 ? 1.0 : -1.0;
    for (int k = 0; k < 4; k++) {
      vec3 lo, hi, p;
      if (k == 0) { lo = vec3(-2.6, 0.0, z - 0.12); hi = vec3(-2.3, 3.0, z + 0.12); p = vec3(0.92, 0.35, 0.3); }
      else if (k == 1) { lo = vec3(2.3, 0.0, z - 0.12); hi = vec3(2.6, 3.0, z + 0.12); p = vec3(0.3, 0.62, 0.95); }
      else if (k == 2) { lo = vec3(-2.6, 3.0, z - 0.12); hi = vec3(2.6, 3.3, z + 0.12); p = vec3(0.94, 0.94, 0.9); }
      else { lo = vec3(s * 1.45 - 0.4, 0.0, z + 1.6); hi = vec3(s * 1.45 + 0.4, 0.8, z + 2.4); p = vec3(0.96, 0.72, 0.22); }
      float t; int axis;
      if (slab(o, d, lo, hi, t, axis) && t < best) {
        best = t;
        colour = p * (axis == 0 ? 0.72 : axis == 1 ? 1.0 : (d.z < 0.0 ? 0.55 : 0.9));
      }
    }
    vec3 q = o - vec3(-s * 1.5, 1.35, z + 2.0);
    float b = dot(q, d), inside = b * b - (dot(q, q) - 0.25);
    float t = -b - sqrt(max(0.0, inside));
    if (inside > 0.0 && t > 1e-3 && t < best) {
      best = t;
      vec3 n = (q + t * d) / 0.5;
      colour = (mod(floor(atan(n.z, n.x) * 5.0 / 3.14159265 + 10.0), 2.0) > 0.5 ? vec3(0.95, 0.93, 0.88) : vec3(0.9, 0.3, 0.34)) * (0.78 + 0.22 * n.y);
    }
  }
  float fog = best > 1e8 ? 1.0 : 1.0 - exp(-best / 70.0);
  return mix(colour, sky, fog);
}
float bump(float nm, float at, float w) { float x = (nm - at) / w; return exp(-x * x); }
float sunlight(float nm, float over) {
  float k = 2480.65;
  return min(2.4, pow(over / nm, 5.0) * ((exp(min(80.0, k / over)) - 1.0) / (exp(min(80.0, k / nm)) - 1.0)));
}
float spectrum(vec3 c, float nm, float D) {
  float m = (c.r + c.g + c.b) / 3.0;
  return c.r * bump(nm, 620.0, 48.0) + c.g * bump(nm, 540.0, 42.0) + c.b * bump(nm, 460.0, 42.0)
    + 0.85 * m * sunlight(nm, 560.0 * D) * (1.0 / (1.0 + exp(clamp((nm - 410.0) / 12.0, -40.0, 40.0))) + 1.0 / (1.0 + exp(clamp((690.0 - nm) / 14.0, -40.0, 40.0))));
}
vec3 look(vec2 pixel) {
  vec2 p = (2.0 * pixel - u_size) / u_size.x * u_tan;
  vec3 d = normalize(vec3(p, 1.0));
  float c = cos(u_pitch), s = sin(u_pitch);
  d = vec3(d.x, c * d.y + s * d.z, c * d.z - s * d.y);
  c = cos(u_yaw); s = sin(u_yaw);
  d = vec3(c * d.x + s * d.z, d.y, c * d.z - s * d.x);
  float g = 1.0 / sqrt(1.0 - u_beta * u_beta);
  vec3 r = normalize(vec3(d.xy, (u_contraction == 1 ? g : 1.0) * (d.z - (u_delay == 1 ? u_beta : 0.0))));
  vec3 col = trace(vec3(0.0, 1.35, u_z), r);
  float D = 1.0 / (g * (1.0 - u_beta * d.z));
  if (u_colour == 1) col = vec3(spectrum(col, 620.0 * D, D), spectrum(col, 540.0 * D, D), spectrum(col, 460.0 * D, D));
  if (u_beaming == 1) { vec3 e = col * (exp(4.42973) - 1.0) / (exp(min(80.0, 4.42973 / D)) - 1.0); col = 1.6 * e / (0.6 + e); }
  return col;
}
void main() {
  vec3 c = 0.5 * (look(gl_FragCoord.xy + vec2(-0.25, 0.2)) + look(gl_FragCoord.xy + vec2(0.25, -0.2)));
  outColour = vec4(clamp(c, 0.0, 1.0), 1.0);
}`;
