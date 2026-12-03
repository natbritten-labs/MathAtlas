/**
 * The fragment shader for flying inside the 3-torus, the Poincaré dodecahedral space and the {5,3,4}
 * honeycomb of hyperbolic space. One source, compiled three times with GEOM = 0 (flat), 1 (spherical)
 * or 2 (hyperbolic).
 *
 * Every ray is a true geodesic of the geometry: a straight line, a great circle p cos t + v sin t of S³
 * in ℝ⁴, or a hyperbola p cosh t + v sinh t on the hyperboloid. The ray only ever marches inside one
 * cell around the origin (0, 0, 0, 1). When it leaves through a face it is carried back in by the same
 * map `wrapIntoCell` in lib/poincare/geometries.ts uses for the camera: a translation by a room width
 * (3-torus), left multiplication by the inverse of the binary icosahedral element across that face
 * (dodecahedral space), or the reflection in that face (honeycomb). So a ray that passes through ten
 * faces sees ten cells deep, and the copies of the room are drawn by the topology, not by modelling them.
 *
 * Scene, the same in every cell: the cell's edges as glowing tubes (distance to an edge from the two
 * nearest faces, exactly: sin² or sinh² of the distance is the squared length of p projected onto the
 * span of the two face normals), a ball at the centre and a small marker ball off-centre along +x. Each
 * wall crossing adds a faint tint, which makes the faces visible as thin glass.
 */

export const VERTEX_SOURCE = `
attribute vec2 a_position;
void main() { gl_Position = vec4(a_position, 0.0, 1.0); }
`;

export const FRAGMENT_SOURCE = `
precision highp float;

uniform vec2 u_res;
uniform vec4 u_p;
uniform vec4 u_r;
uniform vec4 u_u;
uniform vec4 u_f;
uniform int u_steps;
uniform float u_eps;
uniform float u_zoom;
uniform vec4 u_n[12];
uniform float u_cadj;
uniform float u_glen;
uniform vec3 u_edgeColour;
uniform vec3 u_ballColour;
uniform vec3 u_markColour;
uniform vec3 u_bg;
uniform float u_tube;
uniform float u_ballR;
uniform float u_markR;
uniform vec4 u_mark;
uniform float u_fog;
uniform float u_tint;
uniform float u_maxDist;

#define MAX_STEPS 200

float sinh_(float x) { float e = exp(x); return 0.5 * (e - 1.0 / e); }
float cosh_(float x) { float e = exp(x); return 0.5 * (e + 1.0 / e); }
float asinh_(float x) { return log(x + sqrt(x * x + 1.0)); }
float acosh_(float x) { return log(x + sqrt(max(x * x - 1.0, 0.0))); }

#if GEOM == 1
float gdot(vec4 a, vec4 b) { return dot(a, b); }
#elif GEOM == 2
float gdot(vec4 a, vec4 b) { return dot(a.xyz, b.xyz) - a.w * b.w; }
#else
float gdot(vec4 a, vec4 b) { return dot(a.xyz, b.xyz); }
#endif

// Quaternion product with the real part in w.
vec4 qmul(vec4 a, vec4 b) {
  return vec4(a.w * b.xyz + b.w * a.xyz + cross(a.xyz, b.xyz), a.w * b.w - dot(a.xyz, b.xyz));
}

// Distance from p to the point c of the space.
float pointDist(vec4 p, vec4 c) {
#if GEOM == 1
  return acos(clamp(dot(p, c), -1.0, 1.0));
#elif GEOM == 2
  return acosh_(max(-gdot(p, c), 1.0));
#else
  return length(p.xyz - c.xyz);
#endif
}

// The unit tangent at p pointing towards c (for shading balls).
vec4 towards(vec4 p, vec4 c) {
#if GEOM == 1
  vec4 m = c - dot(c, p) * p;
  return m / max(length(m), 1e-6);
#elif GEOM == 2
  vec4 m = c + gdot(c, p) * p;
  return m / sqrt(max(gdot(m, m), 1e-12));
#else
  vec4 m = vec4(c.xyz - p.xyz, 0.0);
  return m / max(length(m.xyz), 1e-6);
#endif
}

// Everything about where p sits in the cell.
struct Probe {
  float face;     // distance to the nearest wall (negative once outside)
  float edge;     // distance to the nearest edge tube's surface
  float facing;   // for shading an edge hit
  vec4 n1;        // the nearest wall's normal
};

Probe probe(vec4 p, vec4 v) {
  Probe q;
#if GEOM == 0
  vec3 a = abs(p.xyz);
  vec3 sg = vec3(p.x >= 0.0 ? 1.0 : -1.0, p.y >= 0.0 ? 1.0 : -1.0, p.z >= 0.0 ? 1.0 : -1.0);
  // The largest and second largest coordinates name the nearest wall and edge of the cube [-1, 1]^3.
  vec3 isBig = (a.x >= a.y && a.x >= a.z) ? vec3(1.0, 0.0, 0.0) : (a.y >= a.z ? vec3(0.0, 1.0, 0.0) : vec3(0.0, 0.0, 1.0));
  vec3 rest = a - 10.0 * isBig;
  vec3 isMid = (rest.x >= rest.y && rest.x >= rest.z) ? vec3(1.0, 0.0, 0.0) : (rest.y >= rest.z ? vec3(0.0, 1.0, 0.0) : vec3(0.0, 0.0, 1.0));
  float big = dot(a, isBig);
  float mid = dot(a, isMid);
  q.face = 1.0 - big;
  q.edge = length(vec2(1.0 - big, 1.0 - mid)) - u_tube;
  vec3 onEdge = p.xyz * (1.0 - isBig - isMid) + sg * (isBig + isMid);
  vec3 toEdge = onEdge - p.xyz;
  q.facing = max(0.0, dot(v.xyz, toEdge) / max(length(toEdge), 1e-6));
  q.n1 = vec4(-sg * isBig, 0.0);
#else
  float d1 = 1e9;
  float d2 = 1e9;
  vec4 n1 = vec4(0.0);
  vec4 n2 = vec4(0.0);
  for (int k = 0; k < 12; k++) {
    float s = gdot(p, u_n[k]);
    if (s < d1) { d2 = d1; n2 = n1; d1 = s; n1 = u_n[k]; }
    else if (s < d2) { d2 = s; n2 = u_n[k]; }
  }
  q.n1 = n1;
  #if GEOM == 1
  q.face = asin(clamp(d1, -1.0, 1.0));
  #else
  q.face = asinh_(d1);
  #endif
  float c = gdot(n1, n2);
  q.edge = 1e3;
  q.facing = 0.0;
  if (abs(c - u_cadj) < 1e-3) {
    float den = 1.0 - c * c;
    float s2 = max((d1 * d1 + d2 * d2 - 2.0 * c * d1 * d2) / den, 0.0);
    #if GEOM == 1
    float rho = asin(min(sqrt(s2), 1.0));
    #else
    float rho = asinh_(sqrt(s2));
    #endif
    q.edge = rho - u_tube;
    // The part of p along the two normals points from the edge towards p.
    vec4 s = ((d1 - c * d2) * n1 + (d2 - c * d1) * n2) / den;
    #if GEOM == 1
    vec4 st = s - dot(s, p) * p;
    float len = length(st);
    #else
    vec4 st = s + gdot(s, p) * p;
    float len = sqrt(max(gdot(st, st), 0.0));
    #endif
    q.facing = len > 1e-6 ? max(0.0, -gdot(v, st) / len) : 1.0;
  }
#endif
  return q;
}

// Carry p and v back into the cell through the wall with normal n.
void wrap(inout vec4 p, inout vec4 v, vec4 n) {
#if GEOM == 0
  // n points inward, so the room width is subtracted along the wall's outward direction.
  p.xyz += 2.0 * n.xyz;
#elif GEOM == 1
  // n = (1 - g)/|1 - g|, so g = 1 - |1 - g| n; move by g^-1 = conj(g).
  vec4 g = vec4(0.0, 0.0, 0.0, 1.0) - u_glen * n;
  vec4 gi = vec4(-g.xyz, g.w);
  p = qmul(gi, p);
  v = qmul(gi, v);
  p = normalize(p);
  v = normalize(v - dot(v, p) * p);
#else
  p = p - 2.0 * gdot(p, n) * n;
  v = v - 2.0 * gdot(v, n) * n;
  p /= sqrt(max(-gdot(p, p), 1e-12));
  v += gdot(v, p) * p;
  v /= sqrt(max(gdot(v, v), 1e-12));
#endif
}

void march(inout vec4 p, inout vec4 v, float t) {
#if GEOM == 1
  float c = cos(t); float s = sin(t);
  vec4 np = c * p + s * v;
  v = -s * p + c * v;
  p = np;
#elif GEOM == 2
  float c = cosh_(t); float s = sinh_(t);
  vec4 np = c * p + s * v;
  v = s * p + c * v;
  p = np;
#else
  p.xyz += t * v.xyz;
#endif
}

void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * u_res) / u_res.y;
  vec4 p = u_p;
  vec4 v = u_zoom * u_f + uv.x * u_r + uv.y * u_u;
  v /= sqrt(u_zoom * u_zoom + dot(uv, uv));

  float travelled = 0.0;
  vec3 glow = vec3(0.0);
  vec3 tint = vec3(0.0);
  vec3 colour = u_bg;
  float hitFog = 0.0;
  vec4 centre = vec4(0.0, 0.0, 0.0, 1.0);
  bool hit = false;
  // What the ray was closest to when it ran out of steps.
  float lastScene = 1e3;
  vec3 lastBase = u_bg;

  for (int i = 0; i < MAX_STEPS; i++) {
    if (i >= u_steps || travelled > u_maxDist) break;
    Probe q = probe(p, v);
    float fog = exp(-travelled * u_fog);
    if (q.face < 0.0) {
      wrap(p, v, q.n1);
      tint += u_edgeColour * u_tint * fog;
      continue;
    }
    float dBall = pointDist(p, centre) - u_ballR;
    float dMark = pointDist(p, u_mark) - u_markR;
    float scene = min(q.edge, min(dBall, dMark));
    glow += u_edgeColour * (0.012 / (1.0 + 900.0 * q.edge * q.edge)) * fog;
    float eps = u_eps * (1.0 + travelled);
    vec3 base = scene == q.edge ? u_edgeColour : scene == dBall ? u_ballColour : u_markColour;
    if (scene < eps) {
      float facing;
      if (scene == q.edge) facing = q.facing;
      else if (scene == dBall) facing = max(0.0, gdot(v, towards(p, centre)));
      else facing = max(0.0, gdot(v, towards(p, u_mark)));
      colour = base * (0.25 + 0.85 * facing);
      hitFog = fog;
      hit = true;
      break;
    }
    lastScene = scene;
    lastBase = base;
    float stepLen = min(scene, q.face + 0.003);
    march(p, v, max(stepLen, 0.0015));
    travelled += max(stepLen, 0.0015);
  }
  // A ray that ran out of steps while grazing something is drawn as a dim hit, not a hole.
  if (!hit) {
    colour = lastBase * 0.55;
    hitFog = exp(-travelled * u_fog) * (1.0 - smoothstep(0.0, 0.012, lastScene));
  }
  vec3 outColour = mix(u_bg, colour, hitFog) + glow + tint;
  gl_FragColor = vec4(outColour, 1.0);
}
`;
