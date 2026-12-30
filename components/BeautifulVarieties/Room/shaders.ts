/**
 * Everything here happens in a ball of radius 1, where the sculpture stands. Along a ray the equation of the surface
 * becomes a polynomial in one variable, whose coefficients are multiplied out exactly. Its roots are the places
 * where the ray meets the surface.
 */
const SURFACE = /* glsl */ `
  uniform ivec2 uWho;      // which equation, and which one it is turning into
  uniform float uMix;      // how much of the second
  uniform vec2 uLevel;     // the number on the right of each
  uniform vec2 uWeight;    // brings both to a similar steepness
  uniform vec2 uRadius;    // how much of space the ball holds
  uniform int uDegree;
  const float PHI2 = 2.618033988749895;
  const float S = 1.4142135623730951;
  const float MU2 = 1.5;
  const float LAMBDA = 2.3333333333333333;
  float C[9]; // the polynomial along the ray, constant first

  vec3 pair(vec2 a, vec2 b) { return vec3(a.x * b.x, a.x * b.y + a.y * b.x, a.y * b.y); }
  void put(vec3 a, vec3 b, float w) {
    C[0] += w * a.x * b.x;
    C[1] += w * (a.x * b.y + a.y * b.x);
    C[2] += w * (a.x * b.z + a.y * b.y + a.z * b.x);
    C[3] += w * (a.y * b.z + a.z * b.y);
    C[4] += w * a.z * b.z;
  }
  float[5] four(vec3 a, vec3 b) {
    return float[5](a.x * b.x, a.x * b.y + a.y * b.x, a.x * b.z + a.y * b.y + a.z * b.x, a.y * b.z + a.z * b.y, a.z * b.z);
  }
  void along(int who, vec3 o, vec3 d, float w, float level) {
    vec2 x = vec2(o.x, d.x), y = vec2(o.y, d.y), z = vec2(o.z, d.z);
    vec3 x2 = pair(x, x), y2 = pair(y, y), z2 = pair(z, z);
    vec3 r2 = x2 + y2 + z2;
    vec3 one = vec3(1.0, 0.0, 0.0);
    C[0] -= w * level;
    if (who == 0) {
      put(r2, one, w);
      put(pair(x, y), vec3(z, 0.0), 2.0 * w);
    } else if (who == 1) {
      put(r2 - MU2 * one, r2 - MU2 * one, w);
      vec2 a = vec2(1.0, 0.0) - z, b = vec2(1.0, 0.0) + z;
      put(pair(a, a) - 2.0 * x2, pair(b, b) - 2.0 * y2, -w * LAMBDA);
    } else if (who == 2) {
      put(r2 - one, r2 - one, w * (2.0 * PHI2 - 1.0));
      float q[5] = four(PHI2 * x2 - y2, PHI2 * y2 - z2);
      vec3 c = -4.0 * w * (PHI2 * z2 - x2);
      for (int i = 0; i < 5; i++) { C[i] += q[i] * c.x; C[i + 1] += q[i] * c.y; C[i + 2] += q[i] * c.z; }
    } else {
      vec3 s = x2 + y2;
      vec3 k = 8.0 * (2.0 + S) * z2 + 2.0 * (2.0 + 7.0 * S) * one - 4.0 * (1.0 + S) * s;
      float q[5] = four(k, s);
      float h[5] = four(8.0 * (1.0 - 2.0 * S) * one - 16.0 * z2, z2);
      for (int i = 0; i < 5; i++) q[i] += h[i];
      q[0] -= 1.0 + 12.0 * S;
      vec3 m = pair(x + y, x + y), n = pair(x - y, x - y);
      float a[5] = four(x2 - one, y2 - one);
      float b[5] = four(m - 2.0 * one, n - 2.0 * one);
      for (int i = 0; i < 5; i++) for (int j = 0; j < 5; j++) C[i + j] += w * (q[i] * q[j] - 64.0 * a[i] * b[j]);
    }
  }
  /** Fill C for the ray p = o + t d */
  void trace(vec3 o, vec3 d) {
    for (int i = 0; i < 9; i++) C[i] = 0.0;
    if (uMix < 1.0) along(uWho.x, o * uRadius.x, d * uRadius.x, uWeight.x * (1.0 - uMix), uLevel.x);
    if (uMix > 0.0) along(uWho.y, o * uRadius.y, d * uRadius.y, uWeight.y * uMix, uLevel.y);
  }
  /** The left side minus the right, and its gradient first */
  vec4 one(int who, vec3 p, float level) {
    vec3 q = p * p;
    float r2 = q.x + q.y + q.z;
    if (who == 0) return vec4(2.0 * p + 2.0 * p.yzx * p.zxy, r2 + 2.0 * p.x * p.y * p.z - level);
    if (who == 1) {
      float k = r2 - MU2, a = (1.0 - p.z) * (1.0 - p.z) - 2.0 * q.x, b = (1.0 + p.z) * (1.0 + p.z) - 2.0 * q.y;
      return vec4(4.0 * k * p - LAMBDA * vec3(-4.0 * p.x * b, -4.0 * p.y * a, 2.0 * (a * (1.0 + p.z) - b * (1.0 - p.z))), k * k - LAMBDA * a * b - level);
    }
    if (who == 2) {
      vec3 c = PHI2 * q - q.yzx; // the three pairs of planes
      float k = r2 - 1.0, m = 2.0 * PHI2 - 1.0;
      vec3 e = c.yzx * c.zxy;
      return vec4(4.0 * m * k * p - 8.0 * p * (PHI2 * e - e.zxy), m * k * k - 4.0 * c.x * c.y * c.z - level);
    }
    float s = q.x + q.y;
    float k = -4.0 * (1.0 + S) * s * s + (8.0 * (2.0 + S) * q.z + 2.0 * (2.0 + 7.0 * S)) * s - 16.0 * q.z * q.z + 8.0 * (1.0 - 2.0 * S) * q.z - (1.0 + 12.0 * S);
    float ks = -8.0 * (1.0 + S) * s + 8.0 * (2.0 + S) * q.z + 2.0 * (2.0 + 7.0 * S);
    float kz = 8.0 * (2.0 + S) * s - 32.0 * q.z + 8.0 * (1.0 - 2.0 * S);
    float m = p.x + p.y, n = p.x - p.y;
    float a = q.x - 1.0, b = q.y - 1.0, c = m * m - 2.0, e = n * n - 2.0;
    vec3 g = vec3(
      2.0 * p.x * b * c * e + a * b * (2.0 * m * e + 2.0 * n * c),
      2.0 * p.y * a * c * e + a * b * (2.0 * m * e - 2.0 * n * c), 0.0);
    return vec4(4.0 * k * p * vec3(ks, ks, kz) - 64.0 * g, k * k - 64.0 * a * b * c * e - level);
  }
  vec4 field(vec3 p) {
    vec4 f = vec4(0.0);
    if (uMix < 1.0) f += uWeight.x * (1.0 - uMix) * one(uWho.x, p * uRadius.x, uLevel.x) * vec4(vec3(uRadius.x), 1.0);
    if (uMix > 0.0) f += uWeight.y * uMix * one(uWho.y, p * uRadius.y, uLevel.y) * vec4(vec3(uRadius.y), 1.0);
    return f;
  }

  const float FACT[9] = float[9](1.0, 1.0, 2.0, 6.0, 24.0, 120.0, 720.0, 5040.0, 40320.0);
  float Q[9];
  float horner(int n, float t) { float v = Q[n]; for (int i = n - 1; i >= 0; i--) v = v * t + Q[i]; return v; }
  /** The one root between a and b, where the polynomial of degree n is known to change sign once */
  float root(int n, float a, float b, float va, float vb) {
    float t = a + (b - a) * clamp(va / (va - vb), 0.05, 0.95);
    float went = b - a;
    for (int k = 0; k < 24; k++) {
      float v = Q[n], s = 0.0;
      for (int i = n - 1; i >= 0; i--) { s = s * t + v; v = v * t + Q[i]; }
      if ((v > 0.0) == (va > 0.0)) a = t; else b = t;
      float next = t - v / s;
      // Newton's step, or half of what is left where that does not settle quickly
      if (!(next > a && next < b) || abs(next - t) > 0.6 * went) next = 0.5 * (a + b);
      went = abs(next - t);
      if (went < 1e-6) return next;
      t = next;
    }
    return t;
  }
  float stops[10];
  float values[10];
  int pieces;
  /**
   * Cut the ray from a to b into pieces on which the polynomial only rises or only falls. The cuts are the roots of its
   * derivative, found in the same way from the derivative of that, and so on down to a straight line.
   */
  void cut(vec3 o, vec3 d, float a, float b) {
    int n = uDegree;
    stops[0] = a;
    pieces = 1;
    for (int m = 1; m < n; m++) {
      for (int j = 0; j <= m; j++) Q[j] = C[j + n - m] * FACT[j + n - m] / (FACT[n - m] * FACT[j]);
      int kept = 1;
      float from = a, vf = horner(m, a);
      for (int i = 1; i <= pieces; i++) {
        float to = i == pieces ? b : stops[i];
        float vt = horner(m, to);
        if ((vf > 0.0) != (vt > 0.0)) { stops[kept] = root(m, from, to, vf, vt); kept++; }
        from = to; vf = vt;
      }
      pieces = kept;
    }
    stops[pieces] = b;
    for (int i = 0; i <= n; i++) Q[i] = C[i];
    // Near a node the factors are more exact than the sum of their products, so take the last step with those
    for (int i = 0; i <= pieces; i++) {
      vec4 f = field(o + stops[i] * d);
      if (i > 0 && i < pieces) {
        float g = dot(f.xyz, d), k = dot(field(o + (stops[i] + 0.002) * d).xyz, d) - g;
        float to = clamp(stops[i] - clamp(0.002 * g * k / (k * k + 1e-14), -0.01, 0.01), stops[i - 1], stops[i + 1]);
        vec4 f2 = field(o + to * d);
        if (abs(dot(f2.xyz, d)) < abs(g)) { stops[i] = to; f = f2; }
      }
      values[i] = f.w;
    }
  }
  /** Where a ray is inside the ball */
  vec2 ball(vec3 o, vec3 d) {
    float b = dot(o, d), h = b * b - dot(o, o) + 1.0;
    if (h < 0.0) return vec2(1.0, -1.0);
    h = sqrt(h);
    return vec2(-b - h, -b + h);
  }
  /** How much stone a ray of light passes through, from p to the edge of the ball */
  float stoneAlong(vec3 p, vec3 l, int steps) {
    vec2 s = ball(p, l);
    float a = max(s.x, 0.0);
    if (s.y <= a) return 0.0;
    // Measured from the middle of the stretch, where the numbers stay small
    float half_ = 0.5 * (s.y - a);
    trace(p + (a + half_) * l, l);
    float dt = 2.0 * half_ / float(steps), sum = 0.0, last = 0.0;
    for (int i = 0; i <= steps; i++) {
      float t = dt * float(i) - half_, v = C[uDegree];
      for (int j = uDegree - 1; j >= 0; j--) v = v * t + C[j];
      if (i > 0) sum += (last < 0.0 && v < 0.0) ? 1.0 : (last < 0.0 || v < 0.0) ? min(last, v) / (min(last, v) - max(last, v)) : 0.0;
      last = v;
    }
    return sum * dt;
  }
`;

const HALL = /* glsl */ `
  uniform vec3 uKey;   // towards the main lamp
  uniform vec3 uBack;  // towards the lamp behind
  uniform float uShow;
  uniform float uPixel; // the size of a pixel one unit away
  const float HIGH = 1.16; // the middle of the sculpture above the floor
  const float POOL = 3.4;  // half the width of the patch of floor whose light is worked out
  /** The air of the hall, a little lighter low down in the middle */
  vec3 dark(vec3 d) { return vec3(0.0050, 0.0052, 0.0095) * exp(-3.0 * d.x * d.x - 9.0 * d.y * d.y); }
  const vec3 KEY = vec3(1.0, 0.95, 0.87);
  const vec3 BACK = vec3(0.55, 0.72, 1.0);
  float pane(vec3 d, vec3 at, vec2 size, float soft) {
    float k = dot(d, at);
    vec3 u = normalize(cross(vec3(0.0, 1.0, 0.0), at));
    vec2 q = abs(vec2(dot(d, u), dot(d, cross(at, u))) / max(k, 0.05));
    return step(0.05, k) * (1.0 - smoothstep(size.x - soft, size.x + soft, q.x)) * (1.0 - smoothstep(size.y - soft, size.y + soft, q.y));
  }
  /** The lamps and windows of the hall, as polished things reflect them */
  vec3 lamps(vec3 d, float soft) {
    vec3 c = KEY * 3.2 * pane(d, uKey, vec2(0.34, 0.5), soft);
    c += BACK * 2.0 * pane(d, uBack, vec2(0.22, 0.6), soft);
    c += vec3(0.9, 0.95, 1.0) * 1.1 * pane(d, normalize(vec3(-0.95, 0.2, 0.45)), vec2(0.07, 0.9), soft);
    c += vec3(0.9, 0.95, 1.0) * 0.8 * pane(d, normalize(vec3(-0.75, 0.2, 0.75)), vec2(0.05, 0.9), soft);
    c += mix(vec3(0.010, 0.010, 0.014), vec3(0.04, 0.048, 0.07), smoothstep(-0.2, 1.0, d.y));
    return c;
  }
  /** For glass: a few small bright lamps, so that most of what it mirrors is dark */
  vec3 sparks(vec3 d, float soft) {
    vec3 c = vec3(0.0);
    vec4 at[6] = vec4[6](vec4(uKey, 0.085), vec4(-0.62, 0.42, 0.66, 0.05), vec4(0.80, 0.50, 0.33, 0.045), vec4(0.10, 0.93, 0.35, 0.05), vec4(0.55, 0.12, -0.83, 0.06), vec4(-0.93, 0.05, -0.36, 0.05));
    for (int i = 0; i < 6; i++) {
      float r = at[i].w, a = sqrt(max(0.0, 2.0 - 2.0 * dot(d, normalize(at[i].xyz))));
      c += (i == 4 || i == 5 ? vec3(0.6, 0.75, 1.0) : vec3(1.0, 0.88, 0.70)) * 7.0 * (1.0 - smoothstep(r - min(soft, r), r + soft, a)) * r * r / (r * r + soft * soft);
    }
    // One long thin light, and the faint warmth of the lit floor
    float bar = abs(dot(d, normalize(vec3(0.75, -0.15, 0.6))));
    c += vec3(1.0, 0.92, 0.8) * 0.9 * (1.0 - smoothstep(0.012, 0.022 + soft, bar)) * 0.02 / (0.02 + soft) * smoothstep(0.1, 0.6, d.y);
    return c + vec3(0.012, 0.008, 0.005) * smoothstep(0.1, -0.9, d.y);
  }
  /** What light bent through glass can find: the same lamps, and three narrow hoops of light around the hall */
  vec3 beyond(vec3 d, float soft) {
    float w = 0.045 + soft;
    float a = d.y - 0.30 - 0.12 * sin(3.0 * atan(d.x, d.z));
    float b = dot(d, normalize(vec3(0.8, 0.35, -0.5))) - 0.35, c = dot(d, normalize(vec3(-0.5, 0.6, 0.62))) - 0.62;
    return sparks(d, soft) + (vec3(1.0, 0.8, 0.6) * exp(-a * a / (w * w)) + vec3(1.0, 0.72, 0.5) * exp(-b * b / (w * w)) + vec3(0.8, 0.88, 1.0) * exp(-c * c / (w * w))) * 1.1 * 0.05 / w
      + vec3(0.05) * smoothstep(-0.2, 1.0, d.y);
  }
`;

const STONE = /* glsl */ `
  uniform mat3 uTurn;      // from the hall to the sculpture
  uniform vec3 uStone[2];  // the colour of each stone
  uniform vec3 uMurk[2];   // how fast it swallows light, by colour
  uniform vec4 uLineAt[24];  // a point of each line, and how far it is lit
  uniform vec3 uLineTo[24];  // its direction
  uniform float uLines;
  uniform vec2 uGlass;     // 1 for clear glass, 0 for stone that scatters light
  uniform vec2 uVein;      // how much gold runs through it
  float hash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float noise(vec3 x) {
    vec3 i = floor(x), f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
      mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
  }
  /** Light reaching the surface at p, facing n, through whatever stone is in the way */
  vec3 lit(vec3 p, vec3 n, vec3 towards, vec3 colour, vec3 murk, float inner) {
    vec3 l = uTurn * towards;
    float c = dot(n, l);
    float way = stoneAlong(p + n * 0.006 * (c > 0.0 ? 1.0 : -1.0), l, LIGHT_STEPS);
    vec3 through = exp(-murk * way);
    // Facing the lamp, or lit from behind through the stone
    return colour * through * (max(c, 0.0) + inner * 0.5 * (1.0 - smoothstep(-0.2, 0.25, c)));
  }
  /** Follow a ray inside the stone to where it leaves. True if that is through the surface and not the edge of the ball. */
  bool leave(vec3 from, vec3 r, out float hit) {
    trace(from, r);
    float end = ball(from, r).y, last = -1e-4;
    hit = end;
    for (int i = 1; i <= GOLD_STEPS; i++) {
      float t = end * float(i) / float(GOLD_STEPS), v = C[uDegree];
      for (int j = uDegree - 1; j >= 0; j--) v = v * t + C[j];
      if (v > 1e-4) { hit = t - end / float(GOLD_STEPS) * v / (v - last); return true; }
      last = min(v, -1e-5); // so that the division above stays between the two steps
    }
    return false;
  }
  /** Light on the surface at x from the lines that are lit */
  vec2 lineLight(vec3 x, float thin) {
    float glow = 0.0, core = 0.0;
    for (int i = 0; i < 24; i++) {
      vec3 v = x - uLineAt[i].xyz;
      float s = dot(v, uLineTo[i]);
      float dist = length(v - s * uLineTo[i]);
      float reach = 1.0 - smoothstep(uLineAt[i].w - 0.25, uLineAt[i].w, abs(s));
      core = max(core, reach * (1.0 - smoothstep(max(0.011, thin) - thin * 0.6, max(0.011, thin) + thin * 0.6, dist)));
      glow += reach * 0.0022 / (dist * dist + 0.006);
    }
    return vec2(core, glow);
  }
  /** Coloured glass: bent once going in and once coming out, darker the farther light has to come through it */
  vec3 glass(vec3 p, vec3 d, vec3 e, vec3 back, float facing, float open, float soft, float behind, float vein, vec3 stone, vec3 murk) {
    vec3 r = refract(d, e, 1.0 / 1.5);
    vec3 from = p - e * 0.006;
    float way;
    bool wall = leave(from, r, way);
    vec3 w = from + r * way;
    vec3 m = normalize(field(w).xyz + 1e-6);
    // Even the thinnest glass keeps its colour
    vec3 through = exp(-murk * (way + 0.06));
    vec3 seen = vec3(0.0);
    float blur = min(0.4, 0.02 + soft * 1.5);
    if (wall) {
      vec3 on = refract(r, -m, 1.5);
      vec3 again = reflect(r, m) * uTurn;
      seen = dot(on, on) < 0.01 ? 0.95 * beyond(again, blur) : 0.9 * beyond(on * uTurn, blur) + 0.12 * sparks(again, blur);
      // Gold leaf on parts of the far side
      seen += vec3(1.0, 0.62, 0.20) * (0.03 + 0.55 * sparks(again, 0.10)) * smoothstep(0.5, 0.7, noise(w * 5.0));
    } else seen = vec3(1.0, 0.66, 0.26) * (0.10 + 0.4 * sparks(r * uTurn, 0.25));
    vec3 c = through * seen * 1.7;
    // Light from the lamp soaks in and comes out where the glass is thin
    float against = 0.10 + 0.90 * smoothstep(-0.2, 0.9, dot(d * uTurn, uKey));
    c += stone * exp(-murk * (behind + 0.004) * 1.7 - 30.0 * behind) * against * 0.8;
    c += stone * stone * 0.10 * lit(p, e, uKey, KEY, murk * 1.6, 0.8) * open;
    float mirror = 0.05 + 0.95 * pow(1.0 - facing, 5.0);
    c = c * (1.0 - mirror) + mirror * sparks(back, soft) * (0.2 + 0.8 * open);
    if (vein > 0.0) {
      vec3 q = p * 3.1;
      float bend = noise(q) + 0.5 * noise(q * 2.1 + 3.0) + 0.25 * noise(q * 4.3);
      float line = abs(sin(3.4 * dot(q, vec3(0.55, -0.45, 0.7)) + 4.2 * bend));
      float wide = 0.02 + 0.09 * noise(q * 1.7 + 9.0);
      float fleck = smoothstep(0.80, 0.90, noise(p * 42.0)) * smoothstep(0.55, 0.8, noise(q * 1.3 + 4.0));
      float leaf = vein * max((1.0 - smoothstep(wide * 0.5, wide * 0.5 + 0.03 + soft, line)) * smoothstep(0.42, 0.62, noise(q * 1.1 + 2.0)), fleck);
      c = mix(c, vec3(1.0, 0.64, 0.24) * (0.04 + 0.35 * open * max(dot(e * uTurn, uKey), 0.0) + 0.7 * lamps(back, 0.25)), leaf);
    }
    // What stands farther back falls away into the dark
    return c * mix(0.07, 1.0, smoothstep(-0.62, 0.35, -dot(p, d)));
  }
  /** The colour of the surface at p (in the sculpture's space), seen along d, with so much stone behind it */
  vec3 shade(vec3 p, vec3 d, float far, float behind, float side) {
    vec4 f = field(p);
    float steep = length(f.xyz);
    vec3 n = f.xyz / max(steep, 1e-5);
    vec3 stone = mix(uStone[0], uStone[1], uMix);
    vec3 murk = mix(uMurk[0], uMurk[1], uMix);
    vec3 e = n * side;
    vec3 back = reflect(d, e) * uTurn; // in the hall
    float facing = clamp(-dot(e, d), 0.0, 1.0);
    // Corners and hollows are darker
    float open = clamp(0.5 + 0.5 * side * field(p + e * 0.16).w / (0.16 * steep + 1e-4), 0.0, 1.0);
    vec3 up = e * uTurn;
    vec3 sky = mix(vec3(0.016, 0.015, 0.02), vec3(0.06, 0.07, 0.10), 0.5 + 0.5 * up.y) * open;
    // Where the surface bends within a pixel, so do the edges of what it reflects
    vec3 a1 = normalize(cross(e, d) + 1e-5), a2 = cross(e, a1);
    float step_ = far * uPixel;
    float soft = 0.015 + 1.6 * (length(normalize(field(p + a1 * step_).xyz) - n) + length(normalize(field(p + a2 * step_).xyz) - n) / max(facing, 0.15));
    soft = min(soft, 0.5);
    vec3 c;
    if (side > 0.0) {
      c = vec3(0.0);
      float clear = mix(uGlass.x, uGlass.y, uMix);
      if (clear < 1.0) {
        // Clouds and soft bands in the stone
        vec3 q = p * 2.2;
        float cloud = noise(q) + 0.5 * noise(q * 2.3 + 5.0) + 0.25 * noise(q * 5.1);
        float band = 0.5 + 0.5 * sin(8.0 * dot(q, vec3(0.5, 0.75, -0.4)) + 6.0 * cloud);
        float dense = 0.7 + 0.45 * band + 0.25 * cloud;
        vec3 light = 0.75 * lit(p, n, uKey, KEY, murk * 1.3, 0.9) + 0.13 * lit(p, n, uBack, BACK, murk, 0.2);
        c = stone * (1.15 - 0.3 * band) * (light * (0.2 + 0.8 * open) + sky * 0.35);
        // Looking towards the light through the stone: pale where it is thin, then deep in colour, then dark
        float against = 0.10 + 0.90 * smoothstep(-0.35, 0.75, dot(d * uTurn, uKey));
        c += vec3(1.0, 0.95, 0.88) * exp(-murk * (behind + 0.07) * dense) * against * 0.72;
        float mirror = 0.08 + 0.85 * pow(1.0 - facing, 5.0);
        c += mirror * lamps(back, soft) * (0.25 + 0.75 * open);
      }
      if (clear > 0.0) c = mix(c, glass(p, d, e, back, facing, open, soft, behind, mix(uVein.x, uVein.y, uMix), stone, murk), clear);
    } else {
      vec3 gold = vec3(1.0, 0.66, 0.24);
      // What the gold sees: the hall through the opening, or more gold
      vec3 r = reflect(d, e);
      vec3 from = p + e * 0.01;
      float hit;
      bool wall = leave(from, r, hit);
      vec3 seen = lamps(r * uTurn, max(0.05, soft)) + 0.5 * sparks(r * uTurn, soft);
      if (wall) {
        vec3 w = from + r * hit;
        vec3 m = -normalize(field(w).xyz) * uTurn;
        vec3 on = reflect(r * uTurn, m);
        seen = gold * (0.02 + 0.40 * max(dot(m, uKey), 0.0) + 0.35 * lamps(on, 0.3) * smoothstep(0.5, 1.0, length(w)) + 0.45 * sparks(on, 0.05 + soft));
        if (uLines > 0.0) {
          vec2 l = lineLight(w * uRadius.x, 0.03 + 3.0 * soft);
          seen += vec3(1.0, 0.74, 0.38) * (0.8 * l.x + 0.22 * min(l.y, 1.5));
        }
      }
      c = gold * seen;
      c += gold * 0.30 * lit(p, n * side, uKey, KEY, murk * 0.8, 0.0);
    }
    // Where the ball cuts the stone, a fine polished rim
    float edge = 1.0 - length(p);
    float w = max(0.006, far * uPixel * 1.2);
    c = mix(c, vec3(1.0, 0.70, 0.30) * (0.35 + 1.4 * lamps(back, 0.4)), (1.0 - smoothstep(w * 0.7, w * 1.3, edge)) * 0.9);
    if (uLines > 0.0) {
      vec2 l = lineLight(p * uRadius.x, far * uPixel * uRadius.x * 0.8);
      float core = l.x, glow = l.y;
      float mine = side > 0.0 ? 1.0 : 0.35;
      c += uLines * mine * (vec3(1.0, 0.80, 0.45) * 2.2 * core + vec3(1.0, 0.55, 0.18) * 0.45 * min(glow, 1.0) * (0.3 + stone));
    }
    return c;
  }
  /** The sculpture along a ray: its colour in front of whatever is behind it, and how much of that still shows */
  vec4 sculpture(vec3 eye, vec3 ray, out float first) {
    vec3 o = uTurn * eye, d = uTurn * ray;
    first = 1e3;
    // Measure along the ray from the point nearest the middle, where the numbers stay small
    float shift = dot(o, d);
    vec3 m = o - shift * d;
    float h = 1.0 - dot(m, m);
    if (h <= 0.0 || shift > 0.0 && dot(o, o) > 1.0) return vec4(0.0, 0.0, 0.0, 1.0);
    h = sqrt(h);
    float from = max(-h, shift + 0.02);
    trace(m, d);
    cut(m, d, from, h);
    // Where the ray only just touches or misses the surface, look again with the numbers centred on that place
    float close = 0.02, centre = 1e3;
    for (int i = 1; i < pieces; i++) {
      float gap = abs(values[i]) / (length(field(m + stops[i] * d).xyz) + 1e-4);
      if (gap < close) { close = gap; centre = stops[i]; }
    }
    if (centre < 1e2) {
      m += centre * d;
      shift -= centre;
      trace(m, d);
      cut(m, d, from - centre, h - centre);
    }
    float at[3], cover[3], behind[3], side[3];
    int found = 0;
    bool skip = false;
    for (int i = 0; i < pieces && found < 3; i++) {
      float a = stops[i], b = stops[i + 1];
      if (i > 0 && !skip && (values[i - 1] > 0.0) == (values[i] > 0.0) && (values[i] > 0.0) == (values[i + 1] > 0.0) && abs(values[i]) < min(abs(values[i - 1]), abs(values[i + 1]))) {
        // A near miss covers part of the pixel
        float gap = abs(values[i]) / (length(field(m + a * d).xyz) + 1e-4);
        float k = 0.5 - gap / ((a - shift) * uPixel);
        if (k > 0.02) { at[found] = a; cover[found] = k; behind[found] = 0.0; side[found] = sign(values[i]); found++; if (found == 3) break; }
      }
      if ((values[i] > 0.0) != (values[i + 1] > 0.0)) {
        if (skip) { skip = false; continue; }
        float t = root(uDegree, a, b, values[i], values[i + 1]);
        vec4 f = field(m + t * d);
        float s = dot(f.xyz, d);
        t = clamp(t - clamp(f.w * s / (s * s + 1e-9), -0.004, 0.004), a, b);
        float k = 1.0;
        if (i + 1 < pieces && (values[i + 2] > 0.0) != (values[i + 1] > 0.0)) {
          // It barely dips under the surface and comes out again
          k = min(1.0, 0.5 + abs(values[i + 1]) / (length(field(m + b * d).xyz) + 1e-4) / ((b - shift) * uPixel));
          skip = k < 1.0;
        }
        // The ball ends in a clean edge as well
        k *= clamp(0.5 + (1.0 - length(m + t * d)) / ((t - shift) * uPixel), 0.0, 1.0);
        at[found] = t; cover[found] = k; behind[found] = values[i] > 0.0 ? b - t : 0.0; side[found] = sign(values[i]);
        found++;
        if (k > 0.98) break;
      } else skip = false;
    }
    vec4 c = vec4(0.0, 0.0, 0.0, 1.0);
    for (int i = 0; i < found; i++) {
      vec3 p = m + at[i] * d;
      if (i == 0) first = at[i] - shift;
      // Kept within what a screen can show, so that half a pixel of it is half as bright
      c.rgb += c.a * cover[i] * min(shade(p, d, at[i] - shift, behind[i], side[i]), vec3(2.2));
      c.a *= 1.0 - cover[i];
    }
    return c;
  }
`;

const HEAD = /* glsl */ `
  precision highp float;
  precision highp int;
  varying vec2 vScreen;
  uniform vec3 uEye;       // from the middle of the sculpture
  uniform mat3 uLook;      // right, up, ahead
  uniform float uTan;
  uniform float uShift;    // the middle of the picture sits lower than the middle of the screen
  ${SURFACE}
  ${HALL}
  ${STONE}
  vec3 rayAt(vec2 s) { return normalize(uLook * vec3(s.x * uTan, (s.y + uShift) * uTan, 1.0)); }
`;

/** The sculpture as the floor sees it, drawn small and then blurred */
export const MIRROR_FRAGMENT = /* glsl */ `
  #define LIGHT_STEPS 9
  #define GOLD_STEPS 6
  ${HEAD}
  void main() {
    vec3 ray = rayAt(vScreen);
    if (ray.y >= 0.0) { gl_FragColor = vec4(0.0); return; }
    vec3 eye = uEye;
    eye.y = -2.0 * HIGH - eye.y;
    ray.y = -ray.y;
    float first;
    vec4 c = sculpture(eye, ray, first);
    gl_FragColor = vec4(min(c.rgb, vec3(6.0)), 1.0 - c.a);
  }
`;

export const ROOM_FRAGMENT = /* glsl */ `
  ${HEAD}
  uniform sampler2D uMirror;
  uniform float uAspect;
  uniform vec3 uBeamAt;    // a straight line through the sculpture, in its own space
  uniform vec3 uBeamTo;
  uniform vec2 uBeam;      // how far it has come, and how bright it is
  uniform float uHits[8];  // where along it the surface is met
  uniform int uHitCount;
  /** The straight line and a bead of light at each crossing, dimmer where the stone is in front */
  vec3 beam(vec3 o, vec3 d, float first) {
    vec3 w = o - uBeamAt;
    float b = dot(d, uBeamTo), dw = dot(d, w), ew = dot(uBeamTo, w), k = max(1.0 - b * b, 1e-4);
    float t = (b * ew - dw) / k, s = (ew - b * dw) / k;
    float px = max(t, 0.05) * uPixel;
    float off = length(w + t * d - s * uBeamTo);
    float wide = max(0.0035, px);
    float reach = (1.0 - smoothstep(uBeam.x - 0.1, uBeam.x, abs(s))) * (1.0 - smoothstep(1.0, 1.9, abs(s)));
    float seen = t < first + 0.01 ? 1.0 : 0.22;
    vec3 c = reach * step(0.0, t) * seen * (vec3(1.0, 0.95, 0.85) * (1.0 - smoothstep(wide - px * 0.6, wide + px * 0.6, off)) + vec3(1.0, 0.6, 0.25) * 0.00010 / (off * off + 0.0005));
    for (int i = 0; i < uHitCount; i++) {
      vec3 v = uBeamAt + uHits[i] * uBeamTo - o;
      float far = dot(v, d), miss = length(v - far * d);
      float there = (1.0 - smoothstep(uBeam.x - 0.1, uBeam.x, abs(uHits[i]))) * step(0.0, far);
      float size = 0.017;
      c += there * (far < first + 0.03 ? 1.0 : 0.3) * (vec3(1.0, 0.97, 0.9) * 1.6 * (1.0 - smoothstep(size - far * uPixel, size + far * uPixel, miss)) + vec3(1.0, 0.55, 0.2) * 0.0007 / (miss * miss + 0.0012));
    }
    return c * uBeam.y;
  }
  uniform sampler2D uPool;
  vec3 floorAt(vec3 p, vec3 ray, float far) {
    vec3 light = texture2D(uPool, p.xz / POOL * 0.5 + 0.5).rgb;
    // Dark marble with a little gold in it
    vec3 q = vec3(p.xz * 1.3, 2.0);
    float bend = noise(q) + 0.5 * noise(q * 2.3) + 0.25 * noise(q * 4.7);
    float vein = pow(1.0 - abs(sin(2.6 * q.x + 1.4 * q.y + 2.6 * bend)), 30.0);
    vec3 stone = vec3(0.020, 0.0195, 0.021) * (0.35 + 0.75 * bend) + vec3(0.050, 0.036, 0.020) * vein * smoothstep(0.5, 1.2, bend);
    vec3 c = stone * light * vec3(3.6, 3.0, 2.3);
    // The reflection blurs with the distance it has to travel
    float near = clamp(length(p.xz) - 0.3, 0.0, 3.0);
    vec2 uv = vScreen / vec2(uAspect, 1.0) * 0.5 + 0.5;
    vec4 seen = vec4(0.0);
    float blur = 0.012 + 0.006 * near;
    float turn = 6.2832 * fract(52.9829 * fract(dot(gl_FragCoord.xy, vec2(0.06711, 0.00584))));
    for (int i = 0; i < 12; i++) {
      float a = 2.39996 * float(i) + turn, r = sqrt((float(i) + 0.5) / 12.0);
      seen += texture2D(uMirror, uv + r * blur * vec2(cos(a) / uAspect, 1.7 * sin(a)));
    }
    seen /= 12.0;
    vec3 up = vec3(ray.x, -ray.y, ray.z);
    float mirror = 0.24 + 0.76 * pow(1.0 - max(-ray.y, 0.0), 5.0);
    c += mirror * seen.rgb;
    // The floor goes on into the dark, with no edge to be seen
    return c * exp(-0.085 * dot(p.xz, p.xz)) + mirror * (1.0 - seen.a) * dark(up);
  }
  void main() {
    vec3 ray = rayAt(vScreen);
    float first;
    vec4 c = sculpture(uEye, ray, first);
    if (c.a > 0.004) {
      vec3 behind = vec3(0.0);
      if (ray.y < -0.001) {
        float t = (-HIGH - uEye.y) / ray.y;
        behind = floorAt(uEye + t * ray, ray, t);
      }
      // Both sides of the horizon run into the same darkness
      behind = mix(dark(ray), behind, smoothstep(0.0, 0.16, -ray.y));
      c.rgb += c.a * behind;
    }
    if (uBeam.y > 0.0) c.rgb += beam(uTurn * uEye, uTurn * ray, first);
    gl_FragColor = vec4(min(max(c.rgb, 0.0), vec3(8.0)) * uShow, 1.0);
  }
`;

/**
 * The light on the floor. Many rays leave the lamp in even rows. Each is bent where it enters and leaves the stone,
 * loses light on the way through, and lands as a soft spot. Where the stone gathers them, the floor is brighter.
 */
export const POOL_VERTEX = /* glsl */ `
  precision highp float;
  precision highp int;
  #define GOLD_STEPS 16
  #define BEND 1.10 // gentler than real glass, so that the light still lands near the stone
  uniform mat3 uTurn;
  uniform vec3 uMurk[2];
  uniform vec2 uGlass;
  uniform float uSpot;  // pixels to the width of a spot
  varying vec3 vLight;
  uniform vec3 uAbove;  // towards the lamp over the floor
  ${SURFACE}
  ${HALL}
  void main() {
    vec3 u = normalize(cross(vec3(0.0, 1.0, 0.0), uAbove)), v = cross(uAbove, u);
    float off = length(position.xy);
    vec3 p = uTurn * (u * position.x + v * position.y), d = uTurn * -uAbove;
    vec3 murk = mix(uMurk[0], uMurk[1], uMix);
    float clear = mix(uGlass.x, uGlass.y, uMix);
    vec3 light = vec3(1.0);
    float met = 0.0;
    p -= d * 1.3;
    for (int turn = 0; turn < 3; turn++) {
      vec2 s = ball(p, d);
      float a = max(s.x, 0.0);
      if (s.y <= a) break;
      // Find the next way in
      trace(p + a * d, d);
      float end = s.y - a, last = 1e-4, hit = -1.0;
      for (int i = 1; i <= 26; i++) {
        float t = end * float(i) / 26.0, f = C[uDegree];
        for (int j = uDegree - 1; j >= 0; j--) f = f * t + C[j];
        if (f < 0.0) { hit = t - end / 26.0 * f / (f - last); break; }
        last = f;
      }
      if (hit < 0.0) break;
      met = 1.0;
      vec3 x = p + (a + hit) * d;
      vec3 n = normalize(field(x).xyz + 1e-6);
      vec3 r = refract(d, dot(n, d) < 0.0 ? n : -n, 1.0 / BEND);
      // Inside, as far as the next way out
      vec3 from = x - n * 0.006;
      trace(from, r);
      end = max(ball(from, r).y, 0.0); last = -1e-4; hit = end;
      bool wall = false;
      for (int i = 1; i <= GOLD_STEPS; i++) {
        float t = end * float(i) / float(GOLD_STEPS), f = C[uDegree];
        for (int j = uDegree - 1; j >= 0; j--) f = f * t + C[j];
        if (f > 1e-4) { hit = t - end / float(GOLD_STEPS) * f / (f - last); wall = true; break; }
        last = f;
      }
      p = from + r * hit;
      light *= exp(-murk * hit * mix(0.6, 0.45, clear)) * 0.97;
      vec3 m = normalize(field(p).xyz + 1e-6);
      vec3 on = wall ? refract(r, -m, BEND) : r;
      d = dot(on, on) < 0.01 ? reflect(r, -m) : on;
      p += m * 0.006;
    }
    p = p * uTurn; d = d * uTurn;
    // Leave out the few rays thrown far to the side: alone on the floor they would look like dust
    light *= smoothstep(0.86, 0.975, -dot(d, uAbove));
    float t = (-HIGH - p.y) / min(d.y, -0.05);
    vec2 land = (p + d * t).xz;
    float wide = 1.0 + met * (1.0 - clear) * 3.0;
    // An even field of rays adds up to 1 on the floor
    // Coloured light is shown brighter than it would be beside the white
    vLight = light * (1.0 + 2.6 * met * clear) * exp(-0.9 * off * off) * (1.0 - smoothstep(1.5, 1.95, off)) * 1.5 / (wide * wide);
    gl_PointSize = uSpot * wide;
    gl_Position = d.y > -0.05 || off > 1.95 ? vec4(2.0, 2.0, 2.0, 1.0) : vec4(land / POOL, 0.0, 1.0);
  }
`;
export const POOL_FRAGMENT = /* glsl */ `
  precision highp float;
  uniform float uEach;
  varying vec3 vLight;
  void main() {
    vec2 q = (gl_PointCoord - 0.5) * 6.0; // in widths of the bell
    gl_FragColor = vec4(vLight * uEach * exp(-0.5 * dot(q, q)), 1.0);
  }
`;

/** A glint at every node, hidden when the surface is in front of it */
export const NODE_VERTEX = /* glsl */ `
  uniform vec3 uEye;
  uniform mat3 uLook, uTurn;
  uniform float uTan, uShift, uAspect, uSize, uFlash;
  attribute float aSeed;
  varying float vLight;
  ${SURFACE}
  void main() {
    vec3 o = uTurn * uEye, d = o - position;
    float far = length(d);
    d /= far;
    trace(position, d);
    float open = 1.0, last = 0.0, end = min(ball(position, d).y, far);
    for (int i = 0; i <= 28; i++) {
      float t = mix(0.05, end, float(i) / 28.0), v = C[uDegree];
      for (int j = uDegree - 1; j >= 0; j--) v = v * t + C[j];
      if (i > 0 && v * last < 0.0) open = 0.0;
      last = v;
    }
    vec3 v = (position * uTurn - uEye) * uLook;
    vLight = uFlash * open * (0.75 + 0.25 * aSeed);
    gl_PointSize = uSize * (0.5 + 0.5 * min(uFlash, 1.6)) * min(4.0 / far, 7.0);
    gl_Position = v.z < 0.05 || vLight < 0.01 || length(position) > 1.0 ? vec4(2.0, 2.0, 2.0, 1.0)
      : vec4(v.x / (v.z * uTan * uAspect), v.y / (v.z * uTan) - uShift, 0.0, 1.0);
  }
`;
export const NODE_FRAGMENT = /* glsl */ `
  varying float vLight;
  void main() {
    vec2 q = (gl_PointCoord - 0.5) * 2.0;
    float r = dot(q, q);
    float star = exp(-r * 90.0) * 1.6 + 0.012 / (r + 0.03) * exp(-r * 6.0) + 0.35 * (exp(-abs(q.x) * 60.0 - q.y * q.y * 9.0) + exp(-abs(q.y) * 60.0 - q.x * q.x * 9.0));
    gl_FragColor = vec4(vec3(1.0, 0.86, 0.62) * star * vLight * (1.0 - smoothstep(0.7, 1.0, r)), 1.0);
  }
`;
