import { STEPS, TALL } from '@/lib/algebraic-geometry/staircase';

const num = (v: number) => v.toFixed(5);

/** The tower, in floor radii: its wall, the shaft, the thickness of a step, and the windows in each bay */
export const TOWER = { wall: 3.1, top: 4.7, bays: 18, shaft: 0.024, thick: 0.058, half: 0.27, sill: 0.62, spring: 2.05 };
/** Where the light is kept: six surfaces below each other, each `across` directions by `down` distances */
export const LIGHT = { across: 128, down: 28, panels: 6 };
/** Half the width of the path */
export const PATH = 0.044;

const SHARED = /* glsl */ `
  precision highp sampler2DShadow;
  const float PI = 3.14159265, HALF_PI = 1.57079633;
  const float TALL = ${num(TALL)}, STEPS = ${num(STEPS)}, THICK = ${num(TOWER.thick)}, SHAFT = ${num(TOWER.shaft)};
  const float WALL = ${num(TOWER.wall)}, TOP = ${num(TOWER.top)}, BAYS = ${num(TOWER.bays)}, PATH = ${num(PATH)};
  uniform vec3 uEye;
  uniform vec3 uSun;
  uniform vec4 uBeam; // a place on the axis of the sunbeam, and its radius
  uniform float uLift;
  uniform float uClock;
  uniform vec4 uTerm[4]; // the lifted curve: powers of cos, sin and distance, and the coefficient
  uniform vec2 uCurve; // its scale, and its smallest x
  uniform float uPath; // how brightly the path shines
  uniform sampler2DShadow uShade;
  uniform mat4 uShadeFrom;
  uniform sampler2D uLightMap;
  uniform sampler2D uStone;

  float ease(float x) { float t = clamp(x, 0.0, 1.0); return t * t * (3.0 - 2.0 * t); }
  /** The same as rise() in the library, for the share u of half a turn */
  float rise(float u) { return TALL * u * ease(1.5 * uLift - 0.5 * (1.0 - u)); }
  /** How fast the stairs climb, for each radian */
  float pitch(float u) { return (rise(u + 0.004) - rise(u - 0.004)) / (0.008 * PI); }
  float pw(float x, float n) { float v = 1.0; for (float k = 0.5; k < n; k += 1.0) v *= x; return v; }
  /** How far a place on the stairs is from the lifted curve: farFrom() in the library */
  float farFrom(float r, float a, float climb) {
    float C = cos(a), S = sin(a), R = r * uCurve.x;
    float g = 0.0, gr = 0.0, ga = 0.0;
    for (int n = 0; n < 4; n++) {
      vec4 t = uTerm[n];
      if (t.w == 0.0) continue;
      float ci = pw(C, t.x), sj = pw(S, t.y), rd = pw(R, t.z);
      g += t.w * ci * sj * rd;
      if (t.z > 0.5) gr += t.w * ci * sj * t.z * pw(R, t.z - 1.0);
      float turn = 0.0;
      if (t.y > 0.5) turn += t.y * pw(S, t.y - 1.0) * C * ci;
      if (t.x > 0.5) turn -= t.x * pw(C, t.x - 1.0) * S * sj;
      ga += t.w * rd * turn;
    }
    float slope = length(vec3(gr * uCurve.x, vec2(ga, 1.41421 * g) / length(vec3(r, climb, 1e-5))));
    return max(abs(g) / max(slope, 1e-6), uCurve.y - r * C);
  }
  /** A place of the floor as a line's share of the half-turn, and the signed distance along it */
  vec2 lineOf(vec2 q) { float s = q.x < 0.0 ? -1.0 : 1.0; return vec2(atan(q.y * s, max(q.x * s, 1e-7)) / PI + 0.5, s * length(q)); }

  /** How much of the sunbeam reaches a place, before anything stands in the way */
  float inBeam(vec3 p) {
    vec3 q = p - uBeam.xyz;
    float off = length(q - uSun * dot(q, uSun));
    return 1.0 - smoothstep(uBeam.w - 0.07, uBeam.w + 0.05, off);
  }
  float shade1(vec3 p) {
    vec3 s = (uShadeFrom * vec4(p, 1.0)).xyz;
    if (any(greaterThan(abs(s.xy - 0.5), vec2(0.499)))) return 1.0;
    return texture(uShade, vec3(s.xy, s.z - 0.0012));
  }
  vec4 light(float panel, float u, float v) {
    const float D = ${num(LIGHT.down)}, P = ${num(LIGHT.panels)};
    return texture2D(uLightMap, vec2(u, (panel + clamp(v, 0.5 / D, 1.0 - 0.5 / D)) / P));
  }
  /** Light kept for the two flights: u is the share of the half-turn. The two do not mix where one ends and the other begins. */
  vec3 lightStair(float panel, float side, float u, float r) {
    const float E = 1.0 / ${num(LIGHT.across)};
    return light(panel, 0.5 * ((side > 0.0 ? 1.0 : 0.0) + clamp(u, E, 1.0 - E)), r).rgb;
  }
  float around(vec2 q) { return atan(q.y, q.x) / (2.0 * PI); }

  const vec3 STONE = vec3(0.66, 0.605, 0.53);
  const vec3 SKY = vec3(0.12, 0.20, 0.40);
  const vec3 SUNLIGHT = vec3(3.1, 2.26, 1.37);
  const vec3 GLOW = vec3(2.1, 0.56, 0.06);

  /** How much of a window is at a place of the wall: round-headed, one to a bay */
  float window(float turn, float y, float w) {
    float x = (fract(turn * BAYS) - 0.5) * 2.0 * PI * WALL / BAYS;
    float off = (y < ${num(TOWER.spring)} ? abs(x) : length(vec2(x, y - ${num(TOWER.spring)}))) - ${num(TOWER.half)};
    return (1.0 - smoothstep(-w, w, off)) * smoothstep(-w, w, y - ${num(TOWER.sill)});
  }

  /** What a ray meets, and the light that comes back along it. The stairs are taken as one smooth ramp. */
  vec3 trace(vec3 o, vec3 d, int steps, float soft, float path) {
    float t = 1e4;
    vec3 c = vec3(0.0);
    vec2 q = vec2(o.x, -o.z), e = vec2(d.x, -d.z);
    float A = max(dot(e, e), 1e-9), B = dot(q, e), D = B * B - A * (dot(q, q) - WALL * WALL);
    float tw = (-B + sqrt(max(D, 0.0))) / A;
    float tf = d.y < -1e-5 ? -o.y / d.y : 1e4;
    float tt = d.y > 1e-5 ? (TOP - o.y) / d.y : 1e4;
    t = min(tw, min(tf, tt));
    // The ramp, inside its own round drum
    float D2 = B * B - A * (dot(q, q) - 1.0);
    if (D2 > 0.0 && uLift > 0.02) {
      float t0 = max((-B - sqrt(D2)) / A, 0.0), t1 = min((-B + sqrt(D2)) / A, t);
      float high = TALL + THICK;
      if (abs(d.y) > 1e-5) { float a0 = -o.y / d.y, a1 = (high - o.y) / d.y; t0 = max(t0, min(a0, a1)); t1 = min(t1, max(a0, a1)); }
      else if (o.y > high) t1 = -1.0;
      if (t1 > t0) {
        float dt = (t1 - t0) / float(steps), was = t0;
        float above = 1.0;
        for (int i = 0; i <= steps; i++) {
          float s = t0 + dt * (float(i) + (i == 0 ? 0.02 : 0.0));
          vec3 p = o + d * s;
          vec2 l = lineOf(vec2(p.x, -p.z));
          float up = p.y - rise(l.x) - THICK;
          if (up < 0.0 && up > -THICK * 1.5) {
            // Where along this stretch
            float a = was, b = s;
            for (int k = 0; k < 4; k++) {
              float m = 0.5 * (a + b); vec3 pm = o + d * m; vec2 lm = lineOf(vec2(pm.x, -pm.z));
              float um = pm.y - rise(lm.x) - THICK;
              if (um < 0.0 && um > -THICK * 1.5) b = m; else a = m;
            }
            p = o + d * b;
            l = lineOf(vec2(p.x, -p.z));
            float r = abs(l.y), side = sign(l.y);
            if (above > 0.0 && d.y < 0.0) {
              c = STONE * (lightStair(0.0, side, l.x, r) + SUNLIGHT * uSun.y * inBeam(p) * shade1(p + vec3(0.0, 0.03, 0.0)));
              c += path * 1.5 * uPath * GLOW * (1.0 - smoothstep(PATH * 0.7, PATH * 1.3 + soft, farFrom(l.y, (l.x - 0.5) * PI, pitch(l.x))));
            } else c = STONE * lightStair(above > 0.0 ? 2.0 : 1.0, side, l.x, r);
            return c;
          }
          above = up;
          was = s;
        }
      }
    }
    vec3 p = o + d * t;
    vec2 m = vec2(p.x, -p.z);
    float turn = around(m);
    if (t == tf) {
      float rho = length(m);
      c = STONE * 0.9 * (light(3.0, turn, rho / WALL).rgb + SUNLIGHT * uSun.y * inBeam(p) * shade1(p + vec3(0.0, 0.01, 0.0)));
    } else if (t == tw) {
      c = STONE * (light(4.0, turn, p.y / TOP).rgb + SUNLIGHT * max(-dot(vec2(p.x, p.z), uSun.xz) / WALL, 0.0) * inBeam(p));
      c = mix(c, SKY * (1.3 + 0.9 * p.y), window(turn, p.y, 0.02 + soft));
    } else {
      // The opening in the vault
      float r = length(m);
      c = mix(vec3(0.05, 0.055, 0.075), vec3(0.62, 0.74, 1.0), 1.0 - smoothstep(0.5, 1.7, r));
    }
    return c;
  }
`;

/** What every surface needs to be seen: soft shadows, and the beam in the air before it */
const SEEN = /* glsl */ `
  ${SHARED}
  varying vec3 vPlace;
  float speck(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
  /** The sun on a surface: what stands nearer throws a sharper shadow */
  float sunOn(vec3 p, vec3 n) {
    float here = inBeam(p);
    if (here < 0.002) return 0.0;
    vec3 s = (uShadeFrom * vec4(p + n * 0.004, 1.0)).xyz;
    if (any(greaterThan(abs(s.xy - 0.5), vec2(0.495)))) return here;
    float turn = speck(gl_FragCoord.xy) * 6.2832, lit = 0.0;
    for (int i = 0; i < 12; i++) {
      float k = sqrt((float(i) + 0.5) / 12.0), a = turn + float(i) * 2.39996;
      lit += texture(uShade, vec3(s.xy + 0.0019 * k * vec2(cos(a), sin(a)), s.z - 0.0009));
    }
    return here * lit / 12.0;
  }
  /** Sunlight caught by the dust between the eye and a place */
  vec3 air(vec3 c, vec3 p) {
    vec3 ray = p - uEye;
    float far = length(ray);
    vec3 d = ray / far;
    vec3 q = uEye - uBeam.xyz;
    vec3 a = d - uSun * dot(d, uSun), b = q - uSun * dot(q, uSun);
    float R = uBeam.w + 0.05;
    float A = max(dot(a, a), 1e-6), B = dot(a, b), D = B * B - A * (dot(b, b) - R * R);
    // A little blue haze, so that the far wall stands back
    float deep = max(0.0, min(far, far * 7.0 / max(abs(uEye.y), 7.0)) - 2.0);
    c = mix(vec3(0.011, 0.017, 0.036), c, exp(-deep * 0.06));
    if (D <= 0.0) return c;
    float t0 = max((-B - sqrt(D)) / A, 0.0), t1 = min((-B + sqrt(D)) / A, far);
    if (d.y < -1e-4) t0 = max(t0, (TOP - uEye.y) / d.y);
    if (t1 <= t0) return c;
    float lit = 0.0, dt = (t1 - t0) / 14.0, j = speck(gl_FragCoord.xy + 17.0);
    for (int i = 0; i < 14; i++) { vec3 m = uEye + d * (t0 + dt * (float(i) + j)); lit += inBeam(m) * shade1(m); }
    float toward = 0.5 + 0.5 * dot(d, uSun);
    return c + SUNLIGHT * vec3(1.0, 0.94, 0.84) * lit * dt * (0.014 + 0.075 * toward * toward * toward);
  }
  /** Travertine: soft clouds, fine beds and small pits. Gives a tone and a roughening. */
  vec2 stone(vec2 uv, float beds) {
    vec4 a = texture2D(uStone, uv * 0.37), b = texture2D(uStone, uv * 1.9 + 0.31);
    float bed = texture2D(uStone, vec2(uv.x * 0.11, uv.y * 1.35) + 0.17).g;
    float pit = 0.5 * smoothstep(0.66, 0.86, b.b) * smoothstep(0.45, 0.7, bed);
    return vec2(0.80 + 0.30 * (a.r - 0.5) + beds * 0.42 * (bed - 0.5) + 0.20 * (b.b - 0.5) + 0.18, pit);
  }
  vec3 paint(vec2 st) { return STONE * mix(vec3(1.06, 0.97, 0.86), vec3(0.98, 1.0, 1.03), smoothstep(0.75, 1.1, st.x)) * st.x * (1.0 - 0.45 * st.y); }
  vec3 marble(vec2 uv, vec3 dark, vec3 vein) {
    vec4 a = texture2D(uStone, uv * 0.9), b = texture2D(uStone, uv * 2.7 + a.rb * 0.25);
    float v = smoothstep(0.07, 0.0, abs(b.r - 0.5)) * smoothstep(0.35, 0.7, a.b);
    return mix(dark * (0.6 + 0.8 * a.g), vein, 0.55 * v);
  }
  const vec3 GREEN = vec3(0.045, 0.105, 0.085), ROSSO = vec3(0.24, 0.095, 0.07), BRASS = vec3(0.72, 0.46, 0.17);
`;

export const SURFACE_VERTEX = /* glsl */ `
  varying vec3 vPlace;
  varying vec3 vNormal;
  void main() { vPlace = position; vNormal = normal; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }
`;

/** One half of a step: x runs across it from downhill to uphill, y outwards, z upwards */
export const STEP_VERTEX = /* glsl */ `
  ${SHARED}
  attribute vec2 aStep; // which step, and which side of the shaft
  varying vec3 vPlace;
  varying float vUp; // height within the step
  flat varying vec2 vStep;
  varying vec3 vNormal;
  flat varying float vFace;
  void main() {
    float a = ((aStep.x + 0.5 * position.x) / STEPS - 0.5) * PI;
    float r = position.y;
    vec2 along = aStep.y * vec2(cos(a), sin(a));
    float h = rise(aStep.x / STEPS) + position.z * THICK + (aStep.x > STEPS - 0.5 ? 0.0004 : 0.0);
    vPlace = vec3(along.x * r, h, -along.y * r);
    vUp = position.z;
    vStep = aStep;
    vFace = abs(normal.z) > 0.5 ? (normal.z > 0.0 ? 0.0 : 1.0) : abs(normal.x) > 0.5 ? (normal.x < 0.0 ? 2.0 : 3.0) : 5.0;
    vec2 flatward = normal.y * along + normal.x * aStep.y * vec2(-sin(a), cos(a));
    vNormal = vec3(flatward.x, normal.z, -flatward.y);
    gl_Position = projectionMatrix * viewMatrix * vec4(vPlace, 1.0);
  }
`;
export const DARK_FRAGMENT = /* glsl */ `void main() { gl_FragColor = vec4(1.0); }`;

export const STEP_FRAGMENT = /* glsl */ `
  ${SEEN}
  varying float vUp;
  flat varying vec2 vStep;
  varying vec3 vNormal;
  flat varying float vFace;
  uniform vec2 uPick; // a chosen step, and how brightly it is lit
  uniform vec4 uRunner; // a light that runs along the path, and its strength
  void main() {
    vec3 n = normalize(vNormal);
    float k = vStep.x, side = vStep.y, mid0 = (k / STEPS - 0.5) * PI;
    // Worked out from the place itself, since a wedge is not a square that has been stretched evenly
    vec2 q = side * vec2(vPlace.x, -vPlace.z), own0 = vec2(dot(q, vec2(cos(mid0), sin(mid0))), dot(q, vec2(-sin(mid0), cos(mid0))));
    vec3 vAt = vec3(clamp(atan(own0.y, max(own0.x, 1e-6)) * 2.0 * STEPS / PI, -1.0, 1.0), length(q), vUp);
    float r = vAt.y;
    float u = clamp((k + 0.5 * vAt.x) / STEPS, 0.0, 1.0), a = ((k + 0.5 * vAt.x) / STEPS - 0.5) * PI;
    float px = max(length(fwidth(vPlace)), 1e-5) * 0.6;
    float wide = PI / STEPS * r; // how deep the step is here
    float up = rise((k + 1.0) / STEPS) - rise(k / STEPS), down = rise(k / STEPS) - rise((k - 1.0) / STEPS);
    float own = fract(sin((k + 61.0 * side) * 12.9898) * 43758.5453);
    bool ends = k < 0.5 || k > STEPS - 0.5;

    vec2 uv = vFace < 1.5 ? vec2(r, 0.5 * vAt.x * wide) : vFace < 4.0 ? vec2(r, vAt.z * THICK + 0.3) : vec2(0.5 * vAt.x * wide, vAt.z * THICK);
    uv += vec2(own * 7.1, own * 3.7);
    vec2 st = stone(uv * vec2(1.5, 1.1), 0.3);
    st.x *= 0.93 + 0.13 * own;
    vec3 c = paint(st);
    if (ends) c = marble(uv, GREEN, vec3(0.34, 0.46, 0.38));

    // Worn edges: the stone is rounder and a little paler where feet have been
    float nose = 0.5 * (1.0 + vAt.x) * wide, back = 0.5 * (1.0 - vAt.x) * wide, rim = 1.0 - r;
    float worn = 0.0;
    vec3 light3;
    if (vFace < 0.5) {
      float round3 = (1.0 - smoothstep(0.0, 0.006, nose)) * step(1e-4, down);
      worn = round3;
      float rimmed = 1.0 - smoothstep(0.0, 0.006, rim);
      vec2 dir = normalize(vec2(vPlace.x, vPlace.z));
      vec3 lower = vec3(-dir.y, 0.0, dir.x);
      n = normalize(n + 0.55 * round3 * lower + 0.55 * rimmed * vec3(dir.x, 0.0, dir.y) + 0.10 * (texture2D(uStone, uv * 3.1).rgb - 0.5));
      light3 = lightStair(0.0, side, u, r);
      light3 *= 0.5 + 0.5 * back / sqrt(back * back + up * up + 1e-9);
      // The joint between two slabs, when they lie level
      float flatNow = 1.0 - smoothstep(0.0, 0.004, down);
      c *= 1.0 - 0.55 * flatNow * (1.0 - smoothstep(0.0012, 0.0012 + 2.0 * px, min(nose, back))) * smoothstep(0.02, 0.09, r);
      c *= 1.0 - 0.12 * (1.0 - smoothstep(0.0, 0.012, back)) * step(1e-4, up);
      // A band of brass and green round the rim
      float band = smoothstep(0.945 - px, 0.945 + px, r) * (1.0 - smoothstep(0.975 - px, 0.975 + px, r));
      c = mix(c, GREEN * (0.7 + 0.6 * st.x), 0.9 * band);
      c = mix(c, BRASS * 1.1, (1.0 - smoothstep(0.003, 0.003 + 1.5 * px, abs(r - 0.945))) + (1.0 - smoothstep(0.003, 0.003 + 1.5 * px, abs(r - 0.975))));
    } else if (vFace < 1.5) light3 = lightStair(1.0, side, u, r);
    else if (vFace < 2.5) {
      float y = vAt.z * THICK - (THICK - max(down, 0.0));
      if (y < -0.002) discard;
      light3 = lightStair(2.0, side, u, r) * (0.45 + 0.55 * clamp(y / sqrt(y * y + wide * wide * 0.5), 0.0, 1.0));
      worn = smoothstep(0.006, 0.0, (1.0 - vAt.z) * THICK);
    } else if (vFace < 3.5) light3 = lightStair(1.0, side, u, r) * 0.9;
    else { light3 = light(5.0, 0.5 * ((side > 0.0 ? 1.0 : 0.0) + u), 0.5).rgb; worn = smoothstep(0.005, 0.0, (1.0 - vAt.z) * THICK); }
    c *= 1.0 + 0.22 * worn;

    float sun = max(dot(n, uSun), 0.0);
    sun = sun > 0.0 ? sun * sunOn(vPlace, normalize(vNormal)) : 0.0;
    vec3 seen = c * (light3 + SUNLIGHT * sun);
    // A dull polish on the treads
    if (vFace < 0.5) {
      vec3 v = normalize(uEye - vPlace), half3 = normalize(v + uSun);
      seen += SUNLIGHT * 0.05 * pow(max(dot(n, half3), 0.0), 60.0) * sun * (1.0 - st.y);
    }

    // The path lies on the treads and runs up the risers between them
    if (vFace < 0.5 || (vFace > 1.5 && vFace < 2.5) || vFace > 4.0) {
      float d = farFrom(side * r, a, pitch(u));
      float in3 = 1.0 - smoothstep(PATH - px, PATH + px, d);
      float vein = texture2D(uStone, vPlace.xz * 1.6).r * 0.6 + texture2D(uStone, vPlace.xz * 5.0).b * 0.4;
      float mid = 1.0 - clamp(d / PATH, 0.0, 1.0);
      vec3 glow = mix(GLOW * 0.42, vec3(2.45, 0.98, 0.15), smoothstep(0.0, 0.85, mid)) * (0.62 + 0.76 * vein);
      vec3 near = vPlace - uRunner.xyz;
      float run = uRunner.w * exp(-dot(near, near) * 190.0), halo = uRunner.w * exp(-dot(near, near) * 26.0);
      seen += c * (vec3(1.3, 0.62, 0.22) * halo + GLOW * 0.16 * uPath * exp(-max(d - PATH, 0.0) * 22.0) * step(0.0, d - PATH));
      vec3 lamp = mix(c * vec3(0.9, 0.5, 0.2) * (light3 + SUNLIGHT * sun), glow * (vFace > 1.0 ? 0.72 : 1.0), uPath) + vec3(4.6, 3.9, 2.9) * run;
      seen = mix(seen, lamp, in3);
      float line = (1.0 - smoothstep(0.0035, 0.0035 + 1.5 * px, abs(d - PATH - 0.0035)));
      seen = mix(seen, BRASS * (light3 * 1.3 + SUNLIGHT * sun * 0.9 + 0.35 * uPath * GLOW * 0.5), line * 0.9);
    }
    float chosen = uPick.y * (abs(k - uPick.x) < 0.5 || (ends && (uPick.x < 0.5 || uPick.x > STEPS - 0.5)) ? 1.0 : 0.0);
    seen += chosen * (c + 0.05) * vec3(1.35, 1.25, 0.95) * (vFace < 0.5 ? 1.0 : 0.6);
    gl_FragColor = vec4(air(seen, vPlace), 1.0);
  }
`;

export const FLOOR_FRAGMENT = /* glsl */ `
  ${SEEN}
  uniform vec2 uPick;
  float ring(float rho, float a, float b, float px) { return smoothstep(a - px, a + px, rho) * (1.0 - smoothstep(b - px, b + px, rho)); }
  float line(float off, float w, float px) { return 1.0 - smoothstep(w, w + 1.5 * px, abs(off)); }
  /** How far from the nearest of n joints, and which slab */
  vec2 sector(vec2 m, float n, float turn) {
    float t = (around(m)) * n + turn, f = fract(t) - 0.5;
    return vec2((0.5 - abs(f)) * 2.0 * PI / n * length(m), mod(floor(t), n));
  }
  void main() {
    vec2 m = vec2(vPlace.x, -vPlace.z);
    float rho = length(m), px = max(length(fwidth(m)), 1e-5) * 0.6;
    vec2 wedge = rho < 1.0 ? sector(m, 96.0, 0.5) : rho < 1.66 ? sector(m, 36.0, 0.0) : sector(m, 36.0, 0.5);
    float own = fract(sin(wedge.y * 7.31 + floor(rho * 1.5) * 3.7) * 4375.85);
    vec2 uv = vec2(rho, around(m) * 6.2832 * max(rho, 0.3)) + own * 5.0;
    vec2 st = stone(uv * 0.9, 0.22);
    st.x *= 0.90 + 0.17 * own;
    vec3 c = paint(st) * 0.92;
    float joint = line(wedge.x, 0.0016, px) * smoothstep(0.03, 0.14, rho);
    vec3 green = marble(m * 1.3, GREEN, vec3(0.34, 0.46, 0.38)), red = marble(m * 1.1 + 3.0, ROSSO, vec3(0.52, 0.36, 0.28));
    float lines = 0.0;
    if (rho > 1.0) {
      c *= mix(vec3(1.0), vec3(0.50, 0.49, 0.50), smoothstep(1.03 - px, 1.03 + px, rho)) * (1.0 - 0.25 * smoothstep(1.4, 2.9, rho));
      c = mix(c, green, ring(rho, 1.03, 1.15, px));
      c = mix(c, red, ring(rho, 2.28, 2.44, px));
      // Long darts of red stone point away from the stairs
      vec2 dart = sector(m, 36.0, 0.5);
      float inside = ring(rho, 1.18, 2.24, px), edge = (PI / 36.0 * rho) * (2.24 - rho) / 1.9;
      float off = PI / 36.0 * rho - dart.x;
      c = mix(c, red * 0.9, inside * (1.0 - smoothstep(-px, px, off - edge)) * 0.85);
      lines = line(rho - 1.0, 0.004, px) + line(rho - 1.03, 0.0035, px) + line(rho - 1.15, 0.0035, px) + line(rho - 1.18, 0.003, px) + line(rho - 2.24, 0.003, px) + line(rho - 2.28, 0.0035, px) + line(rho - 2.44, 0.0035, px);
      lines += 0.5 * inside * line(off - edge, 0.0014, px);
      joint *= 1.0 - ring(rho, 1.0, 1.18, px) - ring(rho, 2.24, 2.46, px);
      joint = max(joint, line(rho - 1.66, 0.0016, px));
    }
    c *= 1.0 - 0.5 * joint;
    c = mix(c, BRASS, clamp(lines, 0.0, 1.0));
    vec2 l = lineOf(m);
    float d = farFrom(l.y, (l.x - 0.5) * PI, 0.0);
    if (rho < 1.0) c = mix(c, BRASS * (0.75 + 0.5 * st.x), 1.0 - smoothstep(PATH * 0.5 - px, PATH * 0.5 + px, d));

    vec3 kept = light(3.0, around(m), rho / WALL).rgb;
    float sun = uSun.y * sunOn(vPlace, vec3(0.0, 1.0, 0.0));
    vec3 seen = c * (kept + SUNLIGHT * sun);
    // Polished by centuries of feet: it mirrors the stairs and the windows
    vec3 v = normalize(vPlace - uEye);
    vec3 n = normalize(vec3(0.0, 1.0, 0.0) + 0.016 * (texture2D(uStone, m * 0.5, 4.0).rgr - 0.5) * vec3(1.0, 0.0, 1.0));
    float gloss = 0.08 + 0.80 * pow(1.0 - max(-v.y, 0.0), 4.0);
    if (v.y > -0.985) seen += gloss * (1.0 - 0.6 * st.y) * (1.0 - 0.7 * joint) * trace(vPlace + vec3(0.0, 0.002, 0.0), reflect(v, n), 30, 0.03, 1.0);
    // The line that was lifted to the chosen step
    if (uPick.y > 0.0) {
      float a = (uPick.x / STEPS - 0.5) * PI;
      float off = abs(dot(m, vec2(-sin(a), cos(a))));
      float w = rho * 0.5 * PI / STEPS;
      seen += uPick.y * (1.0 - smoothstep(w - px, w + px, off)) * step(rho, 1.0) * (c + 0.08) * vec3(1.9, 1.7, 1.2);
    }
    gl_FragColor = vec4(air(seen, vPlace), 1.0);
  }
`;

/** The gold shaft: one place for every direction */
export const SHAFT_VERTEX = /* glsl */ `
  ${SHARED}
  varying vec3 vPlace;
  varying vec3 vNormal;
  void main() {
    float top = rise(1.0) + THICK + 0.085 * uLift - 0.004 * (1.0 - smoothstep(0.0, 0.05, uLift));
    float ball = smoothstep(0.05, 0.5, uLift);
    vPlace = position.y > 1.0001 ? vec3(0.0, top, 0.0) + (position - vec3(0.0, 1.0, 0.0)) * ball : vec3(position.x, position.y * top, position.z);
    vNormal = normal;
    gl_Position = projectionMatrix * viewMatrix * vec4(vPlace, 1.0);
  }
`;
export const SHAFT_FRAGMENT = /* glsl */ `
  ${SEEN}
  varying vec3 vNormal;
  uniform vec4 uRunner;
  uniform vec2 uPick;
  void main() {
    vec3 n = normalize(vNormal);
    vec3 v = normalize(vPlace - uEye);
    float y = vPlace.y - THICK, px = max(fwidth(vPlace.y), 1e-5);
    // Which direction this height belongs to
    float a = 0.0, b = 1.0;
    for (int i = 0; i < 9; i++) { float m = 0.5 * (a + b); if (rise(m) < y) a = m; else b = m; }
    float u = 0.5 * (a + b);
    vec3 gold = vec3(1.0, 0.70, 0.29);
    vec3 r = reflect(v, n);
    vec3 seen = gold * (1.25 * trace(vPlace + n * 0.004, r, 14, 0.15, 0.5) * vec3(1.25, 0.96, 0.50) + vec3(0.16, 0.13, 0.09));
    seen += gold * SUNLIGHT * sunOn(vPlace, n) * (0.16 * max(dot(n, uSun), 0.0) + 1.4 * pow(max(dot(r, uSun), 0.0), 24.0));
    // One fine ring for each step
    if (y > 0.0 && y < rise(1.0)) {
      float at = abs(fract(u * STEPS + 0.5) - 0.5) / STEPS * TALL;
      seen *= 1.0 - 0.30 * uLift * (1.0 - smoothstep(0.0012, 0.0012 + 1.5 * px, at));
      float climb = pitch(u), d = climb > 1e-4 ? min(farFrom(0.0, (u - 0.5) * PI, climb), farFrom(SHAFT * sign(vPlace.x + 1e-6), (u - 0.5) * PI, climb)) : 0.0;
      float in3 = (1.0 - smoothstep(PATH - px, PATH + px, d)) * uPath;
      vec3 near = vPlace - uRunner.xyz;
      seen = mix(seen, vec3(1.95, 0.92, 0.18), in3 * 0.85) + vec3(4.6, 3.9, 2.9) * uRunner.w * exp(-dot(near, near) * 150.0) * in3;
      seen += uPick.y * vec3(2.2, 1.9, 1.1) * (1.0 - smoothstep(0.5, 0.9, abs(u * STEPS - uPick.x)));
    }
    gl_FragColor = vec4(air(seen, vPlace), 1.0);
  }
`;

export const WALL_FRAGMENT = /* glsl */ `
  ${SEEN}
  varying vec3 vNormal;
  void main() {
    vec2 m = vec2(vPlace.x, -vPlace.z);
    vec3 n = normalize(vNormal), inward = -normalize(vec3(vPlace.x, 0.0, vPlace.z));
    if (dot(inward, uEye - vPlace) < 0.0) discard;
    float turn = around(m), px = max(length(fwidth(vPlace)), 1e-5) * 0.6;
    float s = turn * 2.0 * PI * WALL;
    // Courses of cut stone, every other one shifted by half a block
    float course = vPlace.y / 0.21, row = floor(course), x = s / 0.47 + 0.5 * mod(row, 2.0);
    vec2 cell = vec2(floor(x), row);
    float own = fract(sin(dot(cell, vec2(12.9898, 78.233))) * 43758.5453);
    vec2 st = stone(vec2(s, vPlace.y) + own * 4.0, 0.35);
    st.x *= 0.86 + 0.20 * own;
    vec3 c = paint(st);
    vec2 f = abs(fract(vec2(x, course)) - 0.5);
    float joint = max(1.0 - smoothstep(0.002, 0.002 + 1.5 * px, (0.5 - f.x) * 0.47), 1.0 - smoothstep(0.002, 0.002 + 1.5 * px, (0.5 - f.y) * 0.21));
    c *= 1.0 - 0.35 * joint * step(0.5, dot(n, inward));
    vec3 kept = light(4.0, turn, vPlace.y / TOP).rgb;
    // What looks sideways or down gets less of the room's light, and the sides of a window get the sky's
    float faces = dot(n, inward);
    float deep = smoothstep(WALL + 0.01, WALL + 0.22, length(m) * cos((fract(turn * BAYS) - 0.5) * 2.0 * PI / BAYS));
    kept *= 0.62 + 0.38 * max(faces, 0.0) - 0.25 * max(-n.y, 0.0) + 0.25 * max(n.y, 0.0);
    kept += SKY * 0.9 * deep * (1.0 - max(faces, 0.0));
    vec3 seen = c * (kept + SUNLIGHT * max(dot(n, uSun), 0.0) * sunOn(vPlace, n));
    gl_FragColor = vec4(air(seen, vPlace), 1.0);
  }
`;

export const GLASS_FRAGMENT = /* glsl */ `
  ${SEEN}
  void main() {
    float turn = around(vec2(vPlace.x, -vPlace.z));
    float x = (fract(turn * BAYS) - 0.5) * 2.0 * PI * (WALL + 0.2) / BAYS, px = max(length(fwidth(vPlace)), 1e-5) * 0.6;
    // Small panes in lead, each a slightly different blue
    vec2 g = vec2(x, vPlace.y) / 0.108;
    vec2 f = abs(fract(g) - 0.5);
    float own = fract(sin(dot(floor(g), vec2(12.9898, 78.233)) + floor(turn * BAYS) * 3.1) * 43758.5453);
    float lead = 1.0 - smoothstep(0.004, 0.004 + 1.5 * px, (0.5 - max(f.x, f.y)) * 0.108);
    float bar = 1.0 - smoothstep(0.012, 0.012 + 1.5 * px, abs(x));
    vec3 sky = SKY * (0.9 + 0.75 * vPlace.y) * (0.72 + 0.5 * own);
    vec3 seen = mix(sky, vec3(0.010, 0.012, 0.02), max(lead * 0.85, bar));
    gl_FragColor = vec4(air(seen, vPlace), 1.0);
  }
`;

export const DUST_VERTEX = /* glsl */ `
  ${SHARED}
  attribute vec4 aSeed;
  uniform float uDot;
  varying float vLit;
  void main() {
    // Along the beam, and across it, drifting very slowly
    vec3 a = normalize(cross(uSun, vec3(0.0, 0.0, 1.0))), b = cross(uSun, a);
    float turn = aSeed.x * 6.2832, r = sqrt(aSeed.y) * uBeam.w;
    vec3 p = uBeam.xyz + a * r * cos(turn) + b * r * sin(turn) + uSun * (fract(aSeed.z - uClock * 0.0035) * 3.4 - 0.9);
    p += 0.07 * vec3(sin(uClock * 0.21 + aSeed.w * 40.0), sin(uClock * 0.17 + aSeed.x * 50.0), sin(uClock * 0.19 + aSeed.z * 60.0));
    vec2 l = lineOf(vec2(p.x, -p.z));
    vLit = inBeam(p) * shade1(p) * step(0.0, p.y) * (0.35 + 0.65 * aSeed.w) * (0.6 + 0.4 * sin(uClock * (0.4 + aSeed.w) + aSeed.x * 70.0));
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
    gl_PointSize = uDot * (0.6 + 0.9 * aSeed.w * aSeed.w);
  }
`;
export const DUST_FRAGMENT = /* glsl */ `
  varying float vLit;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    gl_FragColor = vec4(vec3(1.0, 0.82, 0.58) * vLit * 0.75 * exp(-d * d * 5.0) * step(d, 1.0), 1.0);
  }
`;

const FILL = /* glsl */ `void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }`;
export const FILL_VERTEX = FILL;

/** Light that has bounced: from every kept place, look out in a few directions and remember what came back, picture after picture */
export const BOUNCE_FRAGMENT = /* glsl */ `
  ${SHARED}
  uniform float uRound;
  uniform float uBlend;
  void main() {
    vec2 cell = floor(gl_FragCoord.xy);
    float panel = floor(cell.y / ${num(LIGHT.down)}), v = (mod(cell.y, ${num(LIGHT.down)}) + 0.5) / ${num(LIGHT.down)}, h = (cell.x + 0.5) / ${num(LIGHT.across)};
    vec3 p, n;
    if (panel < 2.5 || panel > 4.5) {
      float side = h > 0.5 ? 1.0 : -1.0, u = fract(h * 2.0), a = (u - 0.5) * PI, r = panel > 4.5 ? 1.004 : max(v, 0.05);
      vec2 way = side * vec2(cos(a), sin(a)), low = side * vec2(sin(a), -cos(a));
      float top = rise(u) + THICK;
      p = vec3(way.x * r, top, -way.y * r);
      if (panel < 0.5) { n = vec3(0.0, 1.0, 0.0); p.y += 0.02; }
      else if (panel < 1.5) { n = vec3(0.0, -1.0, 0.0); p.y = max(top - THICK * 1.5 - 0.012, 0.004); }
      else if (panel < 2.5) { n = vec3(low.x, 0.0, -low.y); p += n * 0.03 + vec3(0.0, 0.016, 0.0); }
      else { n = vec3(way.x, 0.0, -way.y); p.y -= THICK * 0.5; }
    } else {
      float a = h * 2.0 * PI;
      vec2 way = vec2(cos(a), sin(a));
      if (panel < 3.5) { n = vec3(0.0, 1.0, 0.0); p = vec3(way.x, 0.0, -way.y) * v * WALL + n * 0.004; }
      else { n = vec3(-way.x, 0.0, way.y); p = vec3(way.x, 0.0, -way.y) * (WALL - 0.01) + vec3(0.0, v * TOP, 0.0); }
    }
    vec3 a = normalize(abs(n.y) > 0.5 ? vec3(1.0, 0.0, 0.0) : cross(n, vec3(0.0, 1.0, 0.0))), b = cross(n, a);
    vec3 sum = vec3(0.0);
    const int RAYS = 20;
    for (int i = 0; i < RAYS; i++) {
      vec2 s = fract(vec2(0.7548776662, 0.5698402910) * (float(i) + uRound * float(RAYS)) + 0.5);
      float r = sqrt(s.x), t = s.y * 2.0 * PI;
      vec3 d = a * r * cos(t) + b * r * sin(t) + n * sqrt(max(1.0 - s.x, 0.0));
      sum += min(trace(p, normalize(d), 22, 0.05, 1.0), vec3(6.0));
    }
    vec3 old = texture2D(uLightMap, gl_FragCoord.xy / vec2(${num(LIGHT.across)}, ${num(LIGHT.down * LIGHT.panels)})).rgb;
    gl_FragColor = vec4(mix(old, sum / float(RAYS), uBlend), 1.0);
  }
`;

/** A square of stone that repeats: clouds, beds, grain */
export const STONE_FRAGMENT = /* glsl */ `
  float hash(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13); }
  float noise(vec2 p, float n) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
    vec2 j = mod(i + 1.0, n); i = mod(i, n);
    return mix(mix(hash(i), hash(vec2(j.x, i.y)), f.x), mix(hash(vec2(i.x, j.y)), hash(j), f.x), f.y);
  }
  float cloud(vec2 p, float n, float keep) { float v = 0.0, a = 0.5, s = 0.0; for (int i = 0; i < 6; i++) { v += a * noise(p * n + float(i) * 17.0, n); s += a; n *= 2.0; a *= keep; } return v / s; }
  void main() {
    vec2 p = gl_FragCoord.xy / 1024.0;
    float a = cloud(p, 4.0, 0.55), b = cloud(p, 8.0, 0.62), c = cloud(p, 32.0, 0.85);
    float beds = cloud(vec2(p.x + 0.06 * (b - 0.5), p.y + 0.05 * (a - 0.5)), 16.0, 0.6);
    gl_FragColor = vec4(clamp((a - 0.5) * 1.6 + 0.5, 0.0, 1.0), clamp((beds - 0.5) * 1.8 + 0.5, 0.0, 1.0), clamp((c - 0.5) * 2.4 + 0.5, 0.0, 1.0), 1.0);
  }
`;
