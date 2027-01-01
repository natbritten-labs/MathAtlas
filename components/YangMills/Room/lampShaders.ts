/** The lamp's glass is a surface of revolution: its radius at six heights, joined by one polynomial */
const RADII = [0.300, 0.437, 0.470, 0.412, 0.318, 0.236];
export const GLASS = { base: 0.50, height: 2.05 };
/** World size of the calculated box. The glass fits inside it. */
export const BOX = { width: 1.0, height: 2.0 };

/** Coefficients of the polynomial through RADII at 0, 1/5 … 1, lowest power first (Newton's differences, multiplied out) */
const SHAPE = (() => {
  const x = RADII.map((_, i) => i / (RADII.length - 1));
  const d = [...RADII];
  for (let k = 1; k < d.length; k++) for (let i = d.length - 1; i >= k; i--) d[i] = (d[i] - d[i - 1]) / (x[i] - x[i - k]);
  let out = [0];
  for (let i = d.length - 1; i >= 0; i--) {
    const next = [...out, 0].map((_, k) => (out[k - 1] ?? 0) - x[i] * (out[k] ?? 0));
    next[0] += d[i];
    out = next;
  }
  return out.slice(0, RADII.length);
})();
export const radiusAt = (h: number) => SHAPE.reduceRight((s, c) => s * h + c, 0);

export const PROFILE = /* glsl */ `
  const float GLASS_BASE = ${GLASS.base.toFixed(4)};
  const float GLASS_TALL = ${GLASS.height.toFixed(4)};
  float radiusAt(float h) { return ${SHAPE.map((c) => c.toFixed(6)).reduceRight((s, c) => `(${c})${s ? ` + h * (${s})` : ''}`, '')}; }
`;

export const LAMP_VERTEX = /* glsl */ `
  varying vec3 vWorld;
  varying vec3 vNormal2;
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.0);
    vWorld = w.xyz;
    vNormal2 = normal;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;

/** Through the glass, into the liquid, and along the bent ray past whatever floats in it */
export const lampFragment = (steps: number) => /* glsl */ `
  precision highp float;
  precision highp sampler3D;
  varying vec3 vWorld;
  varying vec3 vNormal2;
  uniform sampler3D uField;   // twist and energy, each divided by its usual strength
  uniform samplerCube uEnv;
  uniform vec3 uGrid;         // points of uField along each side
  uniform float uFine;        // points of uField per lattice point
  uniform float uSpin;
  uniform float uRise;
  uniform float uIso;
  uniform float uEnergy;      // 0 shows twist, 1 energy
  uniform float uOn;
  uniform float uSpark;
  uniform float uBody;
  uniform float uBend;        // 1 bends light as glass does, 0 not at all
  uniform float uInside;
  uniform float uPixel;
  uniform float uScramble;
  uniform float uSeed;
  uniform float uNear;        // 1 close to the glass, where the lumps have to light the picture alone
  uniform vec4 uPick;         // where a chosen lump is, and how brightly it is marked
  uniform vec4 uBeadA;        // two beads, and how far they have appeared
  uniform vec4 uBeadB;
  ${PROFILE}
  const float WALL = 0.026;

  vec3 boxed(vec3 p) {
    float c = cos(uSpin), s = sin(uSpin);
    vec2 q = vec2(c * p.x - s * p.z, s * p.x + c * p.z) / ${BOX.width.toFixed(3)};
    return vec3(q + 0.5, (p.y - GLASS_BASE) / ${BOX.height.toFixed(3)} - uRise);
  }
  vec2 fieldAt(vec3 b) { return texture(uField, b + 0.5 / uGrid).rg; }
  float heightOf(vec3 p) { return (p.y - GLASS_BASE) / GLASS_TALL; }
  // Quiet where the glass meets the metal
  float ends(float h) { return smoothstep(-0.005, 0.07, h) * smoothstep(1.005, 0.93, h); }
  // The lumps are rounded off before they would meet the glass or the metal
  float clearOf(vec3 p) { float h = heightOf(p); return ends(h) * smoothstep(0.0, 0.085, radiusAt(h) - WALL - length(p.xz)) * mix(1.0, smoothstep(0.06, 0.24, distance(p, cameraPosition)), uInside); }
  float strength(vec3 p) {
    vec2 f = fieldAt(boxed(p));
    return mix(abs(f.r), f.g, uEnergy) * clearOf(p) - uIso;
  }
  vec3 slope(vec3 p) {
    const vec2 e = vec2(0.026, -0.026);
    return e.xyy * strength(p + e.xyy) + e.yyx * strength(p + e.yyx) + e.yxy * strength(p + e.yxy) + e.xxx * strength(p + e.xxx);
  }
  vec3 sky(vec3 d, float blur) { return textureLod(uEnv, d, blur).rgb; }
  float hash(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
  float hash3(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719)) + uSeed) * 43758.5453); }

  // Normal of the surface of revolution, and the wall's slight waves
  vec3 outward(vec3 p) {
    float h = heightOf(p);
    float slopeR = (radiusAt(h + 0.01) - radiusAt(h - 0.01)) / (0.02 * GLASS_TALL);
    return normalize(vec3(p.x, -slopeR * length(p.xz), p.z) / max(length(p.xz), 1e-4));
  }
  // Distance along d to the surface of revolution drawn in by w, from inside it
  float toWall(vec3 p, vec3 d, float w) {
    float t = 0.0;
    for (int i = 0; i < 14; i++) {
      vec3 q = p + d * t;
      float h = clamp(heightOf(q), -0.1, 1.1);
      float r = max(radiusAt(h) - w, 0.02);
      float side = dot(d.xz, d.xz);
      // The cylinder of this radius, met from here
      float b = dot(q.xz, d.xz), c = dot(q.xz, q.xz) - r * r;
      float k = (-b + sqrt(max(b * b - side * c, 0.0))) / max(side, 1e-5);
      t += clamp(k, -0.3, 0.5) * 0.72;
    }
    float floorT = d.y < 0.0 ? (GLASS_BASE - p.y) / d.y : d.y > 0.0 ? (GLASS_BASE + GLASS_TALL - p.y) / d.y : 9.0;
    return max(min(t, floorT), 0.0);
  }

  // Edge and heart of each kind of body
  void paint(float q, out vec3 edge, out vec3 heart) {
    float warm = smoothstep(-0.15, 0.15, q);
    edge = mix(vec3(0.030, 0.055, 0.52), vec3(0.78, 0.045, 0.085), warm);
    heart = mix(vec3(0.045, 0.56, 0.72), vec3(1.10, 0.44, 0.075), warm);
    edge = mix(edge, vec3(0.62, 0.36, 0.25), uEnergy);
    heart = mix(heart, vec3(1.50, 1.20, 0.78), uEnergy);
  }

  vec3 inside(vec3 p, vec3 d, float far, float noise) {
    vec3 sum = vec3(0.0);
    float clear = 1.0;
    float form = 0.6;       // how the body that the ray is in faces the bulb
    float before = strength(p);
    bool within = before > 0.0;
    vec3 last = vec3(-99.0);
    float cell = ${BOX.width.toFixed(3)} / (uGrid.x / uFine);
    // Long steps through clear liquid, short ones near a skin and in the wax
    const float FINE = ${(1.02 / steps).toFixed(4)};
    float t = 0.0, dt = FINE * (0.3 + 0.7 * noise);
    for (int i = 0; i < ${Math.round(steps * 1.25)}; i++) {
      t += dt;
      if (t > far || clear < 0.015) break;
      vec3 q = p + d * t;
      vec3 b = boxed(q);
      float h = heightOf(q);
      vec2 f = fieldAt(b);
      float s = mix(abs(f.r), f.g, uEnergy) * clearOf(q) - uIso;
      float lift = mix(exp(-1.05 * h), 1.15 - 0.45 * h, uNear); // the bulb is below
      if (uBody > 0.002) {
        if (s > 0.0 && !within) {
          // Find the skin between the last two places
          float lo = t - dt, hi = t;
          for (int k = 0; k < 5; k++) { float m = 0.5 * (lo + hi); if (strength(p + d * m) > 0.0) hi = m; else lo = m; }
          vec3 at = p + d * hi;
          vec3 n = -normalize(slope(at) + 1e-9);
          float face = clamp(-dot(n, d), 0.0, 1.0);
          float fres = 0.035 + 0.75 * pow(1.0 - face, 4.0);
          vec3 edge, heart;
          paint(fieldAt(boxed(at)).r, edge, heart);
          // Lit from the bulb below, unless another body is in the way
          vec3 down = normalize(vec3(0.0, GLASS_BASE - 0.1, 0.0) - at);
          float veil = clamp(1.0 - 0.55 * smoothstep(-0.2, 1.2, strength(at + down * 0.13)) - 0.35 * smoothstep(-0.2, 1.2, strength(at + down * 0.28)), 0.12, 1.0);
          float glow = max(dot(n, down) * 0.62 + 0.38, 0.0) * veil * lift;
          form = mix(0.16, 1.0, smoothstep(0.0, 1.0, dot(n, down) * 0.5 + 0.5)) * mix(0.45, 1.0, veil);
          vec3 skin = edge * (0.06 + 1.25 * glow) + heart * 0.5 * glow * glow;
          // Wax shines a little: the window, and the lit wall
          vec3 h1 = normalize(vec3(-0.80, 0.42, 0.52) - d);
          skin += sky(reflect(d, n), 2.0) * fres * 1.4 + vec3(0.62, 0.74, 1.0) * 0.50 * pow(max(dot(n, h1), 0.0), 70.0);
          float cover = (0.16 + 0.60 * pow(1.0 - face, 2.0)) * uBody * smoothstep(0.02, 0.22, strength(at - n * 0.035)); // none for a mere crumb
          sum += clear * cover * skin * mix(0.25, 1.0, uOn);
          clear *= 1.0 - cover;
        }
        within = s > 0.0;
        if (within) {
          vec3 edge, heart;
          paint(f.r, edge, heart);
          float deep = smoothstep(0.0, 3.6, s);
          float a = 1.0 - exp(-dt * mix(3.0, 20.0, deep) * uBody);
          float under = clamp(1.0 - 0.6 * smoothstep(0.0, 2.0, strength(q + vec3(0.0, -0.16, 0.0))), 0.0, 1.0);
          vec3 glow = mix(edge * 0.7, heart, smoothstep(0.10, 1.0, deep)) * (0.10 + 2.3 * lift * mix(0.30, 1.0, under) * form) * uOn;
          // The deepest places are the hottest
          glow *= mix(0.66, 1.34, smoothstep(0.6, 6.0, s)) * mix(1.0, 0.62, uNear);
          sum += clear * a * glow;
          clear *= 1.0 - a;
        }
      }
      dt = s > 0.0 || uBody < 0.002 ? FINE : clamp(-s * 0.040, 0.0055, 0.042);
      if (uSpark + uScramble > 0.002) {
        // One light at each lattice point
        vec3 near = floor(b * uGrid / uFine + 0.5);
        if (near != last) {
          last = near;
          vec3 o = (near * uFine / uGrid - b) * vec3(${BOX.width.toFixed(3)}, ${BOX.height.toFixed(3)}, ${BOX.width.toFixed(3)}).xzy;
          float c = cos(uSpin), sn = sin(uSpin);
          vec3 w = vec3(c * o.x + sn * o.y, o.z, -sn * o.x + c * o.y);
          float along = dot(w, d);
          float off = length(w - d * along);
          vec2 v = fieldAt(near * uFine / uGrid);
          float power = mix(abs(v.r), v.g, uEnergy);
          vec3 edge, heart;
          paint(v.r, edge, heart);
          float px = uPixel * (length(q - cameraPosition) + 0.2);
          float size = max(0.0036 + 0.0030 * min(power, 3.0), px * 0.9);
          float dot2 = exp(-off * off / (size * size)) + 0.10 * exp(-off * off / (size * size * 14.0));
          float live = uSpark * uOn * ends(h) * pow(min(power, 3.2), 1.7) * 0.55 * (0.45 + 0.8 * lift);
          sum += clear * (mix(edge, heart, 0.6) * live) * dot2;
          if (uScramble > 0.002) {
            float one = hash3(mod(near, uGrid / uFine));
            vec3 turn = mix(vec3(0.62, 0.52, 0.95), vec3(1.0, 0.80, 0.50), one) * (0.25 + 0.75 * fract(one * 7.0));
            sum += clear * turn * uScramble * 0.55 * ends(h) * exp(-off * off / (px * px * 2.2));
          }
        }
      }
    }
    // Two beads and the tube between them, drawn in
    if (uBeadA.w > 0.002) {
      vec3 ab = uBeadB.xyz - uBeadA.xyz;
      vec3 r = p - uBeadA.xyz;
      float a = dot(ab, ab), bb = dot(ab, d), c = dot(ab, r), e = dot(d, r);
      float den = max(a - bb * bb, 1e-5);
      float u = clamp((c - bb * e) / den, 0.0, 1.0);
      vec3 on = uBeadA.xyz + ab * u;
      float t = dot(on - p, d);
      float off = length(p + d * t - on);
      float seen = step(0.0, t) * step(t, far) * uBeadA.w;
      float tube = exp(-off * off / 0.0011) * 1.1 + exp(-off * off / 0.00012) * 1.2;
      sum += seen * tube * vec3(1.0, 0.80, 0.50) * 0.55 * mix(0.55, 1.0, clear);
      for (int k = 0; k < 2; k++) {
        vec3 o = k == 0 ? uBeadA.xyz : uBeadB.xyz;
        float tb = dot(o - p, d);
        float g = length(p + d * tb - o) / 0.036;
        float ball = smoothstep(1.0, 0.86, g) * uBeadA.w * step(0.0, tb);
        float shade = 0.35 + 0.65 * sqrt(max(1.0 - g * g, 0.0));
        sum = mix(sum, vec3(0.95, 0.93, 0.88) * shade, ball);
        clear *= 1.0 - ball;
      }
    }
    if (uPick.w > 0.002) {
      float t = dot(uPick.xyz - p, d);
      float off = length(p + d * t - uPick.xyz);
      float ring = exp(-pow((off - 0.115) / max(0.0035, uPixel * 9.0), 2.0));
      sum += uPick.w * ring * vec3(1.0, 0.94, 0.84) * 0.75;
    }
    // What lies behind: the bulb, the cap, or the room seen through the far wall
    vec3 end = p + d * far;
    float h = heightOf(end);
    float ground = smoothstep(0.02, 0.0, h);
    float warm = exp(-dot(end.xz, end.xz) * 26.0);
    vec3 back;
    vec3 n = outward(end);
    vec3 out2 = refract(d, -n, mix(1.0, 1.36, uBend));
    if (dot(out2, out2) < 0.1) out2 = reflect(d, -n);
    // The liquid is deep and clear, and darkens what is behind it
    back = sky(out2, mix(1.0, 2.5, uNear)) * mix(vec3(0.86), vec3(0.34, 0.33, 0.42), uOn * mix(0.75, 1.0, uNear));
    back = mix(back, vec3(0.006), smoothstep(0.985, 1.0, h));
    back = mix(back, vec3(0.012, 0.010, 0.009) + uOn * vec3(1.35, 0.86, 0.50) * (0.16 + 1.1 * warm), ground);
    sum += clear * back;
    // The liquid itself catches a little of the bulb's light
    float mist = exp(-2.6 * max(heightOf(p + d * far * 0.5), 0.0)) * far;
    sum += uOn * mist * vec3(0.055, 0.021, 0.016);
    return sum;
  }

  void main() {
    vec3 eye = cameraPosition;
    vec3 d = normalize(vWorld - eye);
    float noise = hash(gl_FragCoord.xy);
    vec3 colour;
    if (uInside > 0.5) {
      colour = inside(eye, d, toWall(eye, d, WALL), noise);
    } else {
      if (!gl_FrontFacing) discard;
      vec3 n = outward(vWorld);
      // Blown glass is never quite even
      float a = atan(vWorld.z, vWorld.x);
      n = normalize(n + 0.016 * vec3(sin(vWorld.y * 7.3 + 2.0 * a), 0.7 * sin(vWorld.y * 11.0 + 3.0 * a + 1.3), cos(vWorld.y * 6.1 - 2.0 * a)) * uBend);
      float face = clamp(-dot(n, d), 0.0, 1.0);
      float fres = 0.04 + 0.96 * pow(1.0 - face, 5.0);
      vec3 into = refract(d, n, 1.0 / mix(1.0, 1.50, uBend));
      // Near the edge of the lamp the ray stays in the wall and never meets the liquid
      vec3 p = vWorld;
      float side = dot(into.xz, into.xz);
      float r = radiusAt(heightOf(p)) - WALL;
      float b = dot(p.xz, into.xz), c = dot(p.xz, p.xz) - r * r;
      float disc = b * b - side * c;
      vec3 rim = sky(refract(into, n, 1.3) + reflect(d, n) * 0.35, 1.5) * 1.25;
      if (disc > 0.0) {
        float t = (-b - sqrt(disc)) / side;
        p += into * max(t, 0.0);
        vec3 m = outward(p);
        vec3 wet = refract(into, m, mix(1.0, 1.50 / 1.36, uBend));
        if (dot(wet, wet) < 0.1) wet = into;
        colour = inside(p, wet, toWall(p, wet, WALL), noise);
        float band = smoothstep(0.0, 0.10, disc / (r * r));
        colour = mix(rim * 0.9 + colour * 0.25, colour, band);
      } else colour = rim;
      vec3 mirror = sky(reflect(d, n), 2.0);
      colour = mix(colour, mirror, fres * uBend) + (mirror * 0.07 + mirror * mirror * 7.0) * uBend;
      // A second, fainter image from the inner wall
      colour += sky(reflect(d, normalize(n + vec3(0.05, 0.02, 0.0))), 2.0) * 0.028 * uBend;
    }
    gl_FragColor = vec4(max(colour, 0.0), 1.0);
  }
`;
