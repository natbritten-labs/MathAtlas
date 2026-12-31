/** The dark room as glass and water see it: a warm lamp, a tall window at dusk, and two narrow lights at the sides */
export const STUDIO = /* glsl */ `
  float box(vec2 p, vec2 half_, float soft) {
    vec2 q = smoothstep(half_ + soft, half_ - soft, abs(p));
    return q.x * q.y;
  }
  vec3 studio(vec3 d) {
    vec3 c = mix(vec3(0.010, 0.008, 0.008), vec3(0.020, 0.024, 0.036), smoothstep(-0.2, 0.9, d.y));
    // The bench is warm where the lamp falls on it
    c += vec3(0.055, 0.028, 0.012) * smoothstep(0.0, -0.7, d.y);
    // The lamp, up on the left
    float lamp = dot(d, normalize(vec3(-0.62, 0.55, 0.56)));
    c += vec3(1.0, 0.62, 0.30) * (16.0 * smoothstep(0.978, 0.988, lamp) + 0.5 * smoothstep(0.75, 1.0, lamp));
    // The window behind you, on the right, with its glazing bars
    if (d.z > 0.0) {
      vec2 w = d.xy / d.z - vec2(1.25, 0.62);
      float panes = box(w, vec2(0.46, 0.72), 0.02) * smoothstep(0.012, 0.03, abs(w.x)) * smoothstep(0.012, 0.03, abs(abs(w.y) - 0.24));
      c += vec3(0.42, 0.62, 1.0) * 1.9 * panes;
    }
    // Narrow lights at the sides, a little behind, as a photographer lights glass
    float turn = atan(d.x, -d.z), tall = smoothstep(0.75, 0.3, abs(d.y - 0.1));
    vec2 side = (vec2(turn + 1.42, turn - 1.36)) / 0.085;
    side = exp(-side * side);
    c += tall * (vec3(1.0, 0.74, 0.48) * 3.8 * side.x + vec3(0.62, 0.78, 1.0) * 2.6 * side.y);
    return c;
  }
`;

const HASH = /* glsl */ `
  float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float hash3(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  float noise3(vec3 p) {
    vec3 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    vec2 e = vec2(0, 1);
    return mix(mix(mix(hash3(i), hash3(i + e.yxx), f.x), mix(hash3(i + e.xyx), hash3(i + e.yyx), f.x), f.y),
               mix(mix(hash3(i + e.xxy), hash3(i + e.yxy), f.x), mix(hash3(i + e.xyy), hash3(i + e.yyy), f.x), f.y), f.z);
  }
`;
export const NOISE = HASH;

/** The nets of light that the tanks throw on what they stand on */
export const CAUSTICS = /* glsl */ `
  uniform vec4 uThrow[4];
  uniform vec3 uThrowTint[4];
  uniform float uClock, uShow;
  float net(vec2 p, float t) {
    p = mod(p, 6.2831853) - 250.0;
    vec2 i = p;
    float c = 1.0;
    for (int n = 1; n < 5; n++) {
      float u = t * (1.0 - 3.5 / float(n));
      i = p + vec2(cos(u - i.x) + sin(u + i.y), sin(u - i.y) + cos(u + i.x));
      c += 1.0 / length(vec2(p.x / (sin(i.x + u) / 0.005), p.y / (cos(i.y + u) / 0.005)));
    }
    c = max(1.17 - pow(c / 4.0, 1.4), 0.0);
    return pow(c, 7.0);
  }
  vec3 thrown(vec2 p, float reach) {
    vec3 sum = vec3(0.0);
    for (int i = 0; i < 4; i++) {
      vec4 q = uThrow[i];
      vec2 d = (p - q.xy) * vec2(1.0, 0.75);
      float r = length(d);
      float fall = exp(-max(r - q.z, 0.0) / reach * 2.4) * smoothstep(q.z * 3.2 + reach, q.z, abs(d.x));
      // The net is drawn out along the way the light goes
      vec2 way = vec2(atan(d.x, d.y + 0.6) * 5.0, r * 2.6);
      sum += uThrowTint[i] * q.w * fall * (0.05 + 0.85 * net(way + float(i) * 1.7, uClock * 0.7));
    }
    return sum * uShow;
  }
`;

/** What glass and water have in common: the picture behind them, and how light splits at a surface */
const CLEAR = /* glsl */ `
  precision highp float;
  uniform vec3 uEye;
  uniform mat4 uToClip;
  uniform sampler2D uBack;  // everything already drawn
  uniform float uClock, uShow;
  ${STUDIO}
  ${HASH}
  // What a ray meets after it leaves: the picture, where the ray lands in it, or else the room at large
  vec3 behind(vec3 p, vec3 d, float far) {
    vec4 q = uToClip * vec4(p + d * far, 1.0);
    vec2 s = q.xy / max(q.w, 0.01);
    float in_ = smoothstep(1.0, 0.9, max(abs(s.x), abs(s.y))) * step(0.01, q.w);
    float bent = smoothstep(0.93, 0.62, dot(d, normalize(p - uEye)));
    vec3 seen = texture2D(uBack, clamp(s * 0.5 + 0.5, 0.001, 0.999)).rgb;
    return mix(studio(d) * uShow, min(seen, vec3(12.0)), in_ * (1.0 - bent));
  }
  // The lamps under the tanks light what is near them
  float low(float y) { float up = (y - 3.7) / 0.8; return 0.30 + 1.1 * exp(-max(y - 0.5, 0.0) * 1.05) + 0.6 * exp(-up * up); }
  float fresnel(float c, float eta) { // eta: from over to
    float k = 1.0 - eta * eta * (1.0 - c * c);
    if (k <= 0.0) return 1.0;
    k = sqrt(k);
    float a = (eta * c - k) / (eta * c + k), b = (c - eta * k) / (c + eta * k);
    return 0.5 * (a * a + b * b);
  }
`;

export const PLACE_VERTEX = /* glsl */ `
  varying vec3 vWorld;
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.0);
    vWorld = w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;

/**
 * A glass tank with water in it, followed ray by ray: into the glass, through to
 * the water or the air, bouncing where the light cannot get out, and on into the
 * picture behind.
 */
export const TANK_FRAGMENT = /* glsl */ `
  ${CLEAR}
  varying vec3 vWorld;
  uniform vec3 uAt;
  uniform vec4 uSize;       // outside and inside radius, height, thickness of the base
  uniform float uLevel;     // height of the water above the foot of the tank
  uniform vec3 uDye;        // how much of each colour the water takes out
  uniform vec3 uLamp;       // the light in the water
  uniform vec4 uPour[4];    // where a stream falls in: x, z, its radius, and how hard
  uniform float uFar;       // where the things behind the tank stand
  uniform float uRays;
  const float OUT = 0.0, GLASS = 1.0, WATER = 2.0, AIR = 3.0;

  float medium(vec3 p) {
    float r = length(p.xz);
    if (p.y < 0.0 || p.y > uSize.z || r > uSize.x) return OUT;
    if (r > uSize.y || p.y < uSize.w) return GLASS;
    return p.y < uLevel ? WATER : AIR;
  }
  float index(float m) { return m == GLASS ? 1.5 : m == WATER ? 1.333 : 1.0; }

  // The surface: rings running out from every stream, and the edge drawn up the glass
  vec3 surface(vec2 p, out float foam) {
    vec2 s = vec2(0.0);
    foam = 0.0;
    for (int i = 0; i < 4; i++) {
      vec4 q = uPour[i];
      if (q.w <= 0.0) continue;
      vec2 e = p - q.xy;
      float r = length(e) + 1e-4, k = 62.0;
      float ring = sin(k * r - uClock * 17.0 + 3.0 * noise(e * 9.0 + uClock)) * exp(-r * 4.2);
      s += e / r * ring * 0.34 * q.w;
      float edge = q.z * 1.5 + 0.035;
      vec2 way = e / r;
      float froth = noise3(vec3(way * 4.0, r * 60.0 - uClock * 7.0)) * 0.6 + noise3(vec3(way * 11.0 * (r / 0.1 + 0.3), r * 90.0 - uClock * 5.0)) * 0.4;
      foam += q.w * smoothstep(0.36, 0.72, froth + 0.55 * smoothstep(edge + 0.07, edge - 0.05, r) - 0.25) * smoothstep(edge + 0.10, edge, r);
    }
    s += 0.07 * (vec2(noise(p * 9.0 + uClock * 0.9), noise(p * 9.0 + 7.0 - uClock * 0.8)) - 0.5);
    float r = length(p);
    s -= p / max(r, 1e-3) * 0.9 * exp((r - uSize.y) / 0.014);
    return normalize(vec3(-s.x, 1.0, -s.y));
  }

  // Light in the water between two points, looking back from the first
  vec3 within(vec3 a, vec3 b, float jitter) {
    vec3 sum = vec3(0.0);
    float L = length(b - a), step_ = L / 5.0;
    for (int i = 0; i < 5; i++) {
      float t = (float(i) + jitter) / 5.0;
      vec3 p = mix(a, b, t);
      float r = length(p.xz) / uSize.y, up = p.y - uSize.w, down = uLevel - p.y;
      // A lamp under the glass base, whose light fades on its way up
      float lit = 0.006 + 1.25 * exp(-up * 7.5) + 0.75 * exp(-(1.0 - r) * 15.0) * (0.10 + exp(-up * 2.6));
      // Shafts of light, broken by the moving surface
      float shaft = noise3(vec3(p.x * 11.0, p.y * 1.3 - uClock * 0.35, p.z * 11.0 + uClock * 0.5));
      vec3 c = uLamp * lit * (0.2 + 2.6 * shaft * shaft);
      // The round tank is a lens too, and gathers the lamp on the side away from it
      vec2 g = p.xz / uSize.y - vec2(0.60, -0.42);
      c += (uLamp * 0.9 + vec3(0.02)) * exp(-dot(g, g) * 26.0) * (0.3 + shaft) * smoothstep(0.0, 0.1, down) * 0.45;
      for (int k = 0; k < 4; k++) {
        vec4 q = uPour[k];
        if (q.w <= 0.0) continue;
        // Air dragged under by the stream
        float spread = q.z + 0.02 + 0.17 * down, e = length(p.xz - q.xy) / spread;
        float cloud = noise3(vec3(p.x * 24.0, p.y * 13.0 + uClock * 9.0, p.z * 24.0));
        float air = exp(-e * e * 1.6) * exp(-down * 4.6) * smoothstep(0.25, 0.8, cloud) * step(0.0, down);
        c += (uLamp * 1.1 + vec3(0.36, 0.33, 0.30)) * air * 2.6 * q.w;
      }
      sum += c * exp(-uDye * L * t) * step_;
    }
    return sum;
  }

  // Everything one ray meets. px is the width of a pixel here.
  vec3 trace(vec3 d, float px, float jitter) {
    vec3 o = uEye - uAt;
    // Into the outside of the tank
    float t = 1e9;
    vec3 n = vec3(0.0);
    float A = dot(d.xz, d.xz), B = dot(o.xz, d.xz), C = dot(o.xz, o.xz) - uSize.x * uSize.x, k = B * B - A * C;
    if (k > 0.0) {
      float s = (-B - sqrt(k)) / A, y = o.y + d.y * s;
      if (s > 0.0 && y > 0.0 && y < uSize.z) { t = s; n = vec3((o.xz + d.xz * s) / uSize.x, 0.0).xzy; }
    }
    float s = (uSize.z - o.y) / d.y;
    if (s > 0.0 && s < t && d.y < 0.0 && length(o.xz + d.xz * s) < uSize.x) { t = s; n = vec3(0.0, 1.0, 0.0); }
    if (t > 1e8) return behind(uEye + d * length(uAt - uEye), d, 0.0); // past the edge of the glass
    vec3 p = o + d * t;
    // Rounded lips
    float lip = uSize.z - p.y;
    if (n.y < 0.5) n = normalize(n + vec3(0.0, 1.0, 0.0) * smoothstep(0.02, 0.0, lip));
    vec3 col = vec3(0.0), left = vec3(1.0);
    float m = OUT;
    for (int i = 0; i < 11; i++) {
      float to = medium(p + d * 6e-4);
      if (i > 0 && to == OUT && m == OUT) break;
      if (to != m) {
        float foam = 0.0;
        bool top = (m == WATER && to == AIR) || (m == AIR && to == WATER);
        if (top) {
          vec3 w = surface(p.xz, foam);
          n = d.y > 0.0 ? -w : w;
          if (dot(n, d) > -0.03) n = normalize(n - d * (dot(n, d) + 0.03));
          foam = min(foam, 1.0);
          // From below the surface is a silver mirror, brightest where a ripple tips it towards the lamp
          if (m == WATER) col += left * (uLamp * 0.5 + vec3(0.20, 0.19, 0.18)) * (0.22 + 1.5 * smoothstep(0.0, 0.10, dot(w.xz, vec2(-0.75, 0.66)))) * uShow;
          // Froth is a crowd of small bubbles, thinner towards its edge
          float grit = noise(p.xz * 70.0 + 3.0 * noise(p.xz * 12.0 + uClock)) * 0.6 + noise(p.xz * 150.0 - uClock) * 0.4;
          foam *= smoothstep(0.15, 0.75, grit + 0.45 * foam - 0.15);
          col += left * foam * (uLamp * 0.6 + vec3(0.40, 0.36, 0.32)) * (0.25 + 0.7 * grit);
          left *= 1.0 - 0.75 * foam;
        }
        if (m == GLASS && (to == WATER || to == AIR) && abs(n.y) < 0.5) {
          // Where the surface meets the glass, the water climbs a little and catches the light
          float h = (p.y - uLevel - 0.004) / max(0.006, 0.8 * px);
          col += left * exp(-h * h) * (uLamp * 0.9 + vec3(0.34, 0.29, 0.24)) * (0.35 + 0.65 * max(dot(n.xz, vec2(-0.75, 0.66)), 0.0)) * uShow;
        }
        float eta = index(m) / index(to), c = clamp(-dot(n, d), 0.0, 1.0), F = fresnel(c, eta);
        if (F < 0.999) {
          if (m != GLASS || i < 3) col += left * F * studio(reflect(d, n)) * uShow * (i == 0 || top ? 1.0 : 0.3);
          left *= 1.0 - F;
          d = normalize(refract(d, n, eta));
          m = to;
          if (m == OUT) break;
        } else d = reflect(d, n);
      }
      // On to the next surface
      t = 1e9;
      float a = dot(d.xz, d.xz), b = dot(p.xz, d.xz), q, r2 = dot(p.xz, p.xz);
      vec3 next = vec3(0.0);
      if (a > 1e-8) {
        q = b * b - a * (r2 - uSize.x * uSize.x);
        if (q > 0.0) { float u = (-b + sqrt(q)) / a; if (u > 1e-4) { t = u; next = -vec3((p.xz + d.xz * u) / uSize.x, 0.0).xzy; } }
        q = b * b - a * (r2 - uSize.y * uSize.y);
        if (q > 0.0) {
          q = sqrt(q);
          for (int j = 0; j < 2; j++) {
            float u = (-b + (j == 0 ? -q : q)) / a;
            if (u > 1e-4 && u < t && p.y + d.y * u > uSize.w) { t = u; next = vec3((p.xz + d.xz * u) / uSize.y, 0.0).xzy * (j == 0 ? 1.0 : -1.0); }
          }
        }
      }
      for (int j = 0; j < 4; j++) {
        float y = j == 0 ? 0.0 : j == 1 ? uSize.w : j == 2 ? uSize.z : uLevel;
        float u = (y - p.y) / (abs(d.y) < 1e-6 ? 1e-6 : d.y);
        if (u > 1e-4 && u < t) {
          float r = length(p.xz + d.xz * u);
          if ((j == 1 || j == 3) && r > uSize.y) continue;
          t = u;
          next = vec3(0.0, -sign(d.y), 0.0);
        }
      }
      if (t > 1e8) break;
      vec3 e = p + d * t;
      if (m == WATER) { col += left * within(p, e, jitter); left *= exp(-uDye * t); }
      else if (m == GLASS) left *= exp(-vec3(0.85, 0.38, 0.5) * t);
      p = e;
      n = next;
    }
    float far = d.z < -0.05 ? clamp((uFar - p.z) / d.z, 0.03, 2.5) : 1.5;
    return col + left * behind(p + uAt, d, far);
  }

  void main() {
    // Several rays for each pixel, so that edges inside the glass are smooth
    vec3 dx = dFdx(vWorld), dy = dFdy(vWorld), sum = vec3(0.0);
    float grain = fract(52.9829 * fract(dot(gl_FragCoord.xy, vec2(0.06711, 0.00584))));
    for (int k = 0; k < 4; k++) {
      if (float(k) >= uRays) break;
      vec2 o = uRays < 3.0 ? (k == 0 ? vec2(-0.25) : vec2(0.25)) : k == 0 ? vec2(-0.125, -0.375) : k == 1 ? vec2(0.375, -0.125) : k == 2 ? vec2(-0.375, 0.125) : vec2(0.125, 0.375);
      vec3 w = vWorld + dx * o.x + dy * o.y;
      sum += min(trace(normalize(w - uEye), length(dx), fract((float(k) + 0.5 * grain + 0.25) / uRays)), vec3(5.0));
    }
    gl_FragColor = vec4(sum / uRays, 1.0);
  }
`;

/** A falling stream. Its width at each height follows from its flow and its speed there. */
export const STREAM_VERTEX = /* glsl */ `
  uniform vec3 uFrom, uSpeed;
  uniform float uTime;   // seconds from the nozzle to the end
  uniform float uFlow;   // volume a second
  uniform float uGravity, uClock;
  varying vec3 vWorld, vNormal, vWay;
  varying float vAge, vRadius;
  vec3 path(float t) { return uFrom + uSpeed * t - vec3(0.0, 0.5 * uGravity * t * t, 0.0); }
  float thick(float t) {
    float v = length(uSpeed - vec3(0.0, uGravity * t, 0.0)), born = uClock - t;
    // Every slice keeps the bulge it was born with, and bulges grow as it falls
    float wave = 0.6 * sin(born * 61.0) + 0.4 * sin(born * 97.0 + 1.0) + 0.35 * sin(born * 23.0);
    return sqrt(uFlow / (3.14159 * v)) * (1.0 + wave * min(0.2, 0.035 + 1.1 * t * t));
  }
  void main() {
    float t = position.y * uTime;
    vec3 way = normalize(uSpeed - vec3(0.0, uGravity * t, 0.0));
    vec3 side = normalize(cross(way, vec3(0.0, 0.0, 1.0))), other = cross(side, way);
    vec3 out_ = position.x * side + position.z * other;
    float r = thick(t), e = 0.004;
    float slope = (thick(t + e) - r) / (e * length(uSpeed - vec3(0.0, uGravity * t, 0.0)));
    vWorld = path(t) + out_ * r;
    vNormal = normalize(out_ - way * slope);
    vWay = way;
    vAge = uClock - t;
    vRadius = r;
    gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
  }
`;
export const STREAM_FRAGMENT = /* glsl */ `
  ${CLEAR}
  varying vec3 vWorld, vNormal, vWay;
  varying float vAge, vRadius;
  uniform vec3 uDye, uLamp;
  void main() {
    vec3 d = normalize(vWorld - uEye), n = normalize(vNormal);
    float turn = atan(n.z, n.x);
    // Fine cords in the surface, carried down with the water
    n = normalize(n + 0.9 * (noise3(vec3(turn * 1.6, vAge * 42.0, 1.0)) - 0.5) * vWay + 0.7 * (noise3(vec3(turn * 2.2, vAge * 19.0, 4.0)) - 0.5) * cross(n, vWay));
    float c = clamp(-dot(n, d), 0.02, 1.0), F = fresnel(c, 1.0 / 1.333);
    vec3 in_ = refract(d, n, 1.0 / 1.333);
    // Across the round of the stream and out at the back
    vec3 flat_ = in_ - vWay * dot(in_, vWay), nf = normalize(n - vWay * dot(n, vWay));
    float across = -2.0 * dot(flat_, nf) * vRadius / max(dot(flat_, flat_), 0.05);
    vec3 far = nf * vRadius + flat_ * across;
    vec3 out_ = refract(in_, -normalize(far), 1.333);
    if (dot(out_, out_) < 0.1) out_ = reflect(in_, -normalize(far));
    vec3 col = behind(vWorld, out_, 1.4) * exp(-uDye * across * 2.2) * (1.0 - F);
    col += uLamp * (0.35 + 0.65 * c) * across * 0.7 * low(vWorld.y);
    // Each bulge gathers the lamp into a bright patch on the far side from it
    float focus = max(dot(normalize(in_), normalize(vec3(0.62, -0.42, -0.66))), 0.0);
    float gather = max(dot(nf, normalize(vec3(0.75, 0.0, 0.45))), 0.0);
    col += (uLamp * 0.9 + vec3(0.06, 0.05, 0.04)) * pow(gather, 7.0) * (0.3 + 2.2 * smoothstep(0.42, 0.72, noise3(vec3(turn * 1.4, vAge * 30.0, 8.0)))) * (0.4 + focus);
    col += F * studio(reflect(d, n)) * uShow * 1.25;
    gl_FragColor = vec4(min(col, vec3(20.0)), 1.0);
  }
`;

/** A glass pipe full of moving water */
export const PIPE_VERTEX = /* glsl */ `
  attribute vec3 aTangent;
  attribute float aAlong;
  varying vec3 vWorld, vNormal, vWay;
  varying float vAlong;
  void main() {
    vWorld = position;
    vNormal = normal;
    vWay = aTangent;
    vAlong = aAlong;
    gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
  }
`;
export const PIPE_FRAGMENT = /* glsl */ `
  ${CLEAR}
  varying vec3 vWorld, vNormal, vWay;
  varying float vAlong;
  uniform vec3 uDye, uLamp, uDyeAfter, uLampAfter;
  uniform float uRadius, uRun, uRunning, uValve;
  const float WALL = 0.76; // inside radius over outside
  void main() {
    vec3 d = normalize(vWorld - uEye), n = normalize(vNormal), way = normalize(vWay);
    // Past the valve the water takes the colour of the tank it is going to
    vec3 dye = mix(uDye, uDyeAfter, smoothstep(-0.02, 0.02, vAlong - uValve));
    vec3 lamp = mix(uLamp, uLampAfter, smoothstep(-0.02, 0.02, vAlong - uValve));
    float c = clamp(-dot(n, d), 0.02, 1.0), F = fresnel(c, 1.0 / 1.5);
    vec3 flat_ = normalize(d - way * dot(d, way));
    float x = dot(cross(n, way), flat_);              // −1 to 1 across the pipe
    // Seen through its own thick wall the bore looks 1.5 times as wide
    float bore = abs(x) / min(0.985, WALL * 1.5 / 1.12);
    vec3 col = min(2.2 * F * studio(reflect(d, n)), vec3(0.9)) * uShow;
    vec3 side = cross(way, flat_);
    if (bore < 1.0) {
      float h = sqrt(1.0 - bore * bore), L = 2.0 * h * uRadius * WALL;
      vec3 out_ = normalize(d + side * sign(dot(side, n)) * -1.1 * abs(x) * (0.6 + 0.6 * bore));
      col += (1.0 - F) * min(behind(vWorld, out_, 0.9), vec3(1.3)) * exp(-dye * L * 2.0) * 0.9;
      float swirl = noise(vec2(vAlong * 6.0 - uRun * 6.0, x * 2.5));
      col += lamp * L * (0.35 + 0.5 * swirl) * low(vWorld.y);
      // Water in a round pipe is a lens: it gathers the lamp into a line on the far side from it
      float line = (dot(side * x, vec3(0.62, -0.3, 0.72)) - 0.40 - 0.10 * (swirl - 0.5)) / 0.13;
      col += (lamp * 0.62 + vec3(0.03, 0.02, 0.01)) * exp(-line * line) * h * (0.55 + 0.6 * swirl);
      // Bubbles carried along
      float fine = max(length(fwidth(vWorld)), 1e-4) * 0.6;
      for (int i = 0; i < 2; i++) {
        float size = i == 0 ? 0.020 : 0.012;
        vec2 q = vec2((vAlong - uRun) / size * 0.42, x * uRadius / size + (i == 0 ? 0.0 : 0.5));
        vec2 id = floor(q), f = fract(q) - 0.5;
        float h1 = hash(id + float(i) * 31.0);
        if (h1 > (i == 0 ? 0.9 : 0.86)) {
          f += (vec2(hash(id + 3.0), hash(id + 7.0)) - 0.5) * 0.4;
          f.x /= 0.42;
          float r = length(f), w = fine / size, own = 0.13 + 0.17 * hash(id + 11.0);
          float disc = 1.0 - smoothstep(own - w, own + w, r), hollow = 1.0 - smoothstep(own * 0.72 - w, own * 0.72 + w, r);
          col += uRunning * h * (lamp * 0.8 + vec3(0.22)) * max(disc - 0.8 * hollow, 0.0) * min(1.0, own / w);
        }
      }
      col += lamp * 0.09 * smoothstep(0.8, 1.0, bore);
    } else col += (1.0 - F) * min(behind(vWorld, normalize(d - side * sign(x) * 0.9), 0.9), vec3(0.7)) * vec3(0.8, 0.92, 0.9);
    // The bright line inside the wall
    col += vec3(0.20, 0.22, 0.23) * smoothstep(0.05, 0.0, abs(abs(x) - 0.93)) * uShow;
    gl_FragColor = vec4(min(col, vec3(20.0)), 1.0);
  }
`;

/** What is left of income, spilling over the rim of the bowl in a thin sheet */
export const SHEET_VERTEX = /* glsl */ `
  uniform vec3 uFrom;
  uniform float uTime, uGravity, uClock, uFlow, uRim;
  varying vec3 vWorld, vNormal;
  varying float vAge, vTurn, vThick, vFall;
  void main() {
    float t = position.y * uTime, a = 6.2831853 * uv.x;
    vec3 out_ = vec3(cos(a), 0.0, sin(a));
    float born = uClock - t;
    float r = uRim + 0.16 * t + t * t * (0.5 * sin(3.0 * a + born * 2.0) + 0.4 * sin(7.0 * a - born * 3.1));
    float v = 0.7 + uGravity * t;
    vWorld = uFrom + out_ * r - vec3(0.0, 0.7 * t + 0.5 * uGravity * t * t, 0.0);
    vNormal = out_;
    vAge = born;
    vTurn = a;
    vFall = t / uTime;
    vThick = uFlow / (6.2831853 * r * v); // the same water passes every height
    gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
  }
`;
export const SHEET_FRAGMENT = /* glsl */ `
  ${CLEAR}
  varying vec3 vWorld, vNormal;
  varying float vAge, vTurn, vThick, vFall;
  uniform vec3 uDye, uLamp;
  // Cords and thin places, carried down with the water. It wraps round without a seam.
  float cords(vec2 q) {
    vec2 c = vec2(cos(q.x), sin(q.x));
    return 0.55 * noise3(vec3(c * 5.0, q.y * 9.0)) + 0.30 * noise3(vec3(c * 13.0, q.y * 16.0)) + 0.15 * noise3(vec3(c * 34.0, q.y * 30.0));
  }
  void main() {
    vec3 d = normalize(vWorld - uEye), n = normalize(vNormal);
    if (dot(n, d) > 0.0) n = -n;
    vec2 q = vec2(vTurn, vAge);
    float w = cords(q), e = 0.05;
    float gx = (cords(q + vec2(e, 0.0)) - w) / e, gy = (cords(q + vec2(0.0, 0.01)) - w) / 0.01;
    vec3 side = normalize(vec3(-n.z, 0.0, n.x));
    vec3 bumpy = normalize(n + side * gx * 0.55 + vec3(0.0, 1.0, 0.0) * gy * 0.03);
    float c = clamp(-dot(bumpy, d), 0.03, 1.0), F = fresnel(c, 1.0 / 1.333);
    float body = vThick * (0.3 + 1.4 * w) / max(-dot(n, d), 0.18);
    // Lower down the sheet is torn into threads
    float holes = smoothstep(0.30, 0.42, w + 0.26 * (1.0 - vFall));
    vec3 col = F * studio(reflect(d, bumpy)) * uShow * 1.5 + uLamp * body * 2.6 * low(vWorld.y);
    // Cords in the sheet flash as they pass
    col += (uLamp * 0.8 + vec3(0.10, 0.085, 0.065)) * smoothstep(0.56, 0.72, w) * (0.35 + 0.65 * max(dot(n, normalize(vec3(-0.5, 0.0, 0.8))), 0.0)) * 0.9;
    float edge = pow(1.0 - clamp(-dot(n, d), 0.0, 1.0), 3.0);
    col += uLamp * edge * 0.12;
    float cover = clamp(0.04 + body * 1.8 + 0.3 * edge, 0.0, 0.7);
    gl_FragColor = vec4(min(col, vec3(20.0)) * holes, cover * holes);
  }
`;

/** Bubbles under each stream, and drops thrown up by it */
export const FIZZ_VERTEX = /* glsl */ `
  attribute vec4 aSeed;
  attribute float aPour;
  uniform vec4 uPlace[12];   // where a stream lands: x, y, z, and how hard
  uniform vec2 uInside[12];  // the radius of that tank, and how deep its water is
  uniform vec3 uTint[12];
  uniform vec2 uMiddle[12];  // the middle of that tank
  uniform float uClock, uTall;
  uniform vec3 uEye;
  varying vec3 vTint;
  varying float vDrop, vFade;
  void main() {
    int i = int(aPour + 0.5);
    vec4 at = uPlace[i];
    vec2 in_ = uInside[i];
    vDrop = step(0.74, aSeed.x);
    float life = vDrop > 0.5 ? 0.28 + 0.16 * aSeed.y : 0.9 + 1.3 * aSeed.y;
    float turn = uClock / life + aSeed.z * 7.0, t = fract(turn), n = floor(turn);
    float a = 6.2831853 * fract(aSeed.w * 13.7 + n * 0.618), far = fract(aSeed.w * 71.3 + n * 0.377);
    vec3 p = at.xyz;
    vec2 way = vec2(cos(a), sin(a));
    float size;
    if (vDrop > 0.5) {
      float s = t * life, up = 1.1 + 1.6 * far;
      p.xz += way * (0.06 + s * (0.25 + 0.5 * far));
      p.y += up * s - 0.5 * 9.0 * s * s;
      size = 0.005 + 0.006 * aSeed.y;
      vFade = smoothstep(1.0, 0.85, t) * step(at.y, p.y);
    } else {
      // Driven down, then drifting outwards and up again
      float deep = min(in_.y * 0.85, 0.16 + 0.75 * far) * at.w;
      p.y -= deep * sin(3.14159 * pow(t, 0.62)) + 0.01;
      p.xz += way * (0.03 + (0.10 + 0.24 * aSeed.y) * t) + 0.012 * vec2(sin(uClock * 7.0 + aSeed.w * 40.0), cos(uClock * 6.0 + aSeed.z * 50.0)) * t;
      size = 0.004 + 0.008 * aSeed.y * aSeed.y * aSeed.y;
      vFade = smoothstep(0.0, 0.08, t) * smoothstep(1.0, 0.94, t);
      // Water makes them look a third farther out from the middle than they are
      vec2 mid = uMiddle[i];
      vec2 q = p.xz - mid;
      float r = length(q);
      if (r > in_.x * 0.72) q *= in_.x * 0.72 / r;
      p.xz = mid + q * 1.28;
    }
    vFade *= step(0.02, at.w);
    vTint = uTint[i];
    vec4 view = viewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * view;
    gl_PointSize = max(1.5, size * uTall / -view.z);
  }
`;
export const FIZZ_FRAGMENT = /* glsl */ `
  varying vec3 vTint;
  varying float vDrop, vFade;
  uniform float uShow;
  void main() {
    vec2 q = gl_PointCoord * 2.0 - 1.0;
    float r = length(q);
    if (r > 1.0) discard;
    float rim = smoothstep(0.55, 0.85, r) * smoothstep(1.0, 0.9, r);
    float glint = smoothstep(0.34, 0.1, length(q - vec2(-0.32, -0.36)));
    vec3 c = vTint * (0.10 + 0.9 * rim) + vec3(0.20, 0.18, 0.15) * rim + vec3(1.1, 0.95, 0.8) * glint;
    // A drop in the air is a bright point
    if (vDrop > 0.5) c = (vTint * 0.5 + vec3(0.9, 0.78, 0.62)) * exp(-r * r * 4.0);
    gl_FragColor = vec4(c * vFade * uShow * 0.62, 0.0);
  }
`;

/** The far wall, out of focus */
export const WALL_FRAGMENT = /* glsl */ `
  varying vec3 vWorld;
  uniform float uShow;
  uniform vec2 uWindow;
  ${HASH}
  const vec2 LAMP = vec2(-5.9, 4.1);
  void main() {
    vec2 p = vWorld.xy, l = (p - LAMP) * vec2(0.72, 1.0);
    // Boards, with the lamp's light falling down them
    float board = floor(p.x / 0.9), seam = abs(fract(p.x / 0.9) - 0.5);
    float grain = 0.55 * noise(vec2(p.x * 9.0 + board * 7.0, p.y * 0.8)) + 0.45 * noise(vec2(p.x * 3.0, p.y * 0.35 + board * 3.0));
    float pool = exp(-dot(l, l) * 0.20) * smoothstep(0.55, -0.35, l.y - 0.12 * l.x * l.x);
    vec3 c = vec3(0.095, 0.036, 0.011) * pool * (0.35 + 0.9 * grain) * (0.75 + 0.25 * hash(vec2(board, 4.0))) * smoothstep(0.5, 0.455, seam);
    c += vec3(0.0006, 0.0007, 0.0016) * (0.5 + grain);
    // Two shelves of bottles, each lit on the side towards the lamp
    for (int s = 0; s < 2; s++) {
      float at = s == 0 ? 1.45 : 2.95, y = p.y - at;
      float ends = smoothstep(-2.7, -2.95, p.x);
      c *= 1.0 - 0.65 * ends * smoothstep(-0.55, -0.05, y) * step(y, 0.0); // the shadow under it
      c = mix(c, vec3(0.16, 0.070, 0.022) * pool * (0.5 + 0.5 * grain) * smoothstep(-0.07, 0.05, y), ends * smoothstep(0.075, 0.04, abs(y)));
      float cell = floor(p.x / 0.56), u = (fract(p.x / 0.56) - 0.5) * 0.56;
      float a = hash(vec2(cell, float(s) + 2.0)), b = hash(vec2(cell, float(s) + 9.0));
      if (p.x > -2.95 || a < 0.24) continue;
      float wide = 0.11 + 0.10 * b, tall = 0.42 + 0.62 * a, h = (y - 0.05) / tall;
      float neck = mix(wide, wide * 0.32, smoothstep(0.58, 0.76, h));
      float in_ = smoothstep(neck + 0.022, neck - 0.022, abs(u)) * smoothstep(-0.03, 0.03, h) * smoothstep(1.03, 0.98, h);
      float x = clamp(u / neck, -1.0, 1.0), side = clamp((LAMP.x - (cell + 0.5) * 0.56) * 0.6, -1.0, 1.0);
      vec3 tint = b < 0.33 ? vec3(1.0, 0.36, 0.06) : b < 0.66 ? vec3(0.12, 0.62, 0.30) : vec3(0.80, 0.58, 0.32);
      float glint = exp(-pow((x - 0.55 * side) / 0.13, 2.0)), through = exp(-pow((x + 0.5 * side) / 0.36, 2.0));
      vec3 glass = tint * tint * 0.10 * pool * through + vec3(0.62, 0.34, 0.14) * pool * glint * smoothstep(0.02, 0.1, h) * (0.35 + 0.65 * smoothstep(0.72, 0.5, h)) + tint * 0.0012;
      c = mix(c, glass, in_);
    }
    // A small window with the moon in it
    vec2 w = p - uWindow, half_ = vec2(0.52, 0.74);
    vec2 in_ = smoothstep(half_ + 0.03, half_ - 0.03, abs(w));
    float frame = max(smoothstep(0.045, 0.02, abs(w.x)), smoothstep(0.045, 0.02, abs(w.y - 0.05)));
    vec2 m = w - vec2(0.25, 0.42);
    float cloud = noise(p * vec2(1.6, 4.0) + 3.0);
    vec3 sky = mix(vec3(0.002, 0.007, 0.030), vec3(0.005, 0.020, 0.080), smoothstep(-0.9, 0.9, w.y)) * (0.7 + 0.6 * cloud);
    sky += vec3(0.10, 0.20, 0.42) * exp(-dot(m, m) * 9.0) * (0.4 + 0.6 * cloud) + vec3(1.5, 1.7, 2.0) * smoothstep(0.080, 0.062, length(m));
    c = mix(c, vec3(0.0010, 0.0014, 0.0030), smoothstep(half_.x + 0.15, half_.x + 0.11, abs(w.x)) * smoothstep(half_.y + 0.15, half_.y + 0.11, abs(w.y)));
    c = mix(c, sky, in_.x * in_.y * (1.0 - frame));
    // The moon on the edges of the frame
    c += vec3(0.10, 0.17, 0.32) * in_.x * in_.y * smoothstep(0.012, 0.004, abs(abs(w.x + 0.004) - 0.040)) * step(w.x, 0.0);
    c += vec3(0.16, 0.26, 0.46) * smoothstep(0.016, 0.004, abs(w.y + half_.y + 0.035)) * smoothstep(half_.x + 0.05, 0.1, abs(w.x));
    gl_FragColor = vec4(c * uShow, 1.0);
  }
`;
