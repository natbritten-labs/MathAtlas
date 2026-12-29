/**
 * A knot of wire with a film stretched across it, drawn ray by ray. Both come from one function f of
 * lib/knots/pages.ts: the wire is where f = 0, and the film is where f points in the direction uPage.
 */
export const FILM_FRAGMENT = /* glsl */ `
  precision highp float;
  precision highp int;
  varying vec2 vScreen;
  uniform mat3 uTurn;
  uniform vec3 uEye;
  uniform float uTan, uShift, uPixel, uTime;
  uniform ivec2 uPQ;
  uniform vec2 uUV;
  uniform float uPage, uWobble;
  uniform vec2 uDrawn;   // how much of the wire is there: from, to, in radians along it
  uniform float uGrown;  // how far the film has closed in from the wire
  uniform vec4 uHole;    // where the film was popped, and how wide the hole is
  uniform float uLight;
  const float WIRE = 0.034;
  const float TAU = 6.2831853;

  vec2 mul(vec2 a, vec2 b) { return vec2(a.x * b.x - a.y * b.y, a.x * b.y + a.y * b.x); }
  vec2 power(vec2 a, int n) {
    vec2 r = vec2(1.0, 0.0);
    for (int i = 0; i < 5; i++) { if (i >= n) break; r = mul(r, a); }
    return r;
  }
  // f, and how it changes along x, y and z
  vec2 field(vec3 x, out mat3x2 slope, out vec2 z, out vec2 w) {
    float N = 1.0 + dot(x, x);
    z = 2.0 * x.xy / N;
    w = vec2(2.0 * x.z, N - 2.0) / N;
    vec2 zp = power(z, uPQ.x - 1), wq = power(w, uPQ.y - 1);
    vec2 a = float(uPQ.x) * zp, b = float(uPQ.y) * wq;
    for (int i = 0; i < 3; i++) {
      float d = 2.0 * x[i] / N;
      vec2 dz = -z * d, dw = -w * d;
      if (i == 0) dz.x += 2.0 / N;
      if (i == 1) dz.y += 2.0 / N;
      if (i == 2) dw.x += 2.0 / N;
      dw.y += d;
      slope[i] = mul(a, dz) + mul(b, dw);
    }
    return mul(zp, z) + mul(wq, w);
  }
  float wrap(float a) { return a - TAU * floor(a / TAU + 0.5); }
  float ripple(vec3 x) {
    return uWobble * (0.10 * sin(3.1 * x.x + 2.3 * x.y - 1.9 * uTime) + 0.08 * sin(4.3 * x.y - 3.7 * x.z + 1.4 * uTime)
      + 0.05 * sin(6.1 * x.z + 5.2 * x.x - 2.7 * uTime));
  }

  float hash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float noise(vec3 x) {
    vec3 i = floor(x), f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
      mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
  }

  // The room the film reflects: tall soft windows, a lamp above, and a warm floor
  vec3 room(vec3 d) {
    float a = atan(d.x, d.z);
    float windows = smoothstep(0.55, 0.95, cos(a * 3.0 + 0.6)) * smoothstep(-0.35, 0.05, d.y) * smoothstep(0.95, 0.5, d.y);
    vec3 c = vec3(0.75, 0.88, 1.0) * windows * 2.6;
    c += vec3(1.0, 0.86, 0.66) * 5.0 * smoothstep(0.86, 0.97, dot(d, normalize(vec3(0.35, 0.9, 0.3))));
    c += vec3(1.0, 0.45, 0.22) * 0.5 * smoothstep(0.0, -0.9, d.y);
    return c + vec3(0.05, 0.07, 0.13) * (0.6 + 0.6 * d.y);
  }
  // Light reflected by a thin film: each colour is strongest at its own thickness (in nanometres)
  vec3 interference(float thick, float cosine) {
    float inside = sqrt(1.0 - (1.0 - cosine * cosine) / 1.77);
    vec3 s = sin(TAU * 1.33 * thick * inside / vec3(630.0, 532.0, 460.0));
    return s * s;
  }

  void main() {
    vec3 ray = uTurn * normalize(vec3(vScreen.x * uTan, (vScreen.y + uShift) * uTan, -1.0));
    vec3 light = vec3(0.0);
    float through = 1.0;
    float middle = -dot(uEye, ray);
    float reach = 4.2 * 4.2 - dot(uEye, uEye) + middle * middle;
    float t = max(0.15, middle - sqrt(max(0.0, reach))), end = middle + sqrt(max(0.0, reach));
    float before = 0.0, back = t, nearest = 1e3;
    float cover = 0.0;
    mat3x2 slope;
    vec2 z, w;
    for (int i = 0; i < 150; i++) {
      if (t > end || through < 0.03 || reach < 0.0) break;
      vec3 x = uEye + ray * t;
      vec2 f = field(x, slope, z, w);
      float size2 = max(dot(f, f), 1e-12), size = sqrt(size2);
      float steep = sqrt(0.5 * (dot(slope[0], slope[0]) + dot(slope[1], slope[1]) + dot(slope[2], slope[2])));
      float wire = size / max(steep, 1e-4) - WIRE;
      // How far along the wire this is, and whether that part has been drawn
      float along = mod(uUV.x * (atan(z.y, z.x) - 3.14159265 / float(uPQ.x)) + uUV.y * atan(w.y, w.x), TAU);
      bool drawn = along >= uDrawn.x && along <= uDrawn.y;
      float tip = uDrawn.y < TAU ? exp(-pow((along - uDrawn.y) * 16.0, 2.0)) : 0.0;
      if (drawn) nearest = min(nearest, max(wire, 0.0) / (uPixel * t));
      if (tip > 0.01 && wire < 0.3) light += through * tip * vec3(1.0, 0.7, 0.35) * 0.12 * exp(-wire * 48.0);
      if (drawn && wire < 0.0008 + 0.4 * uPixel * t) {
        vec3 n = normalize(vec3(dot(f, slope[0]), dot(f, slope[1]), dot(f, slope[2])));
        vec3 bounce = reflect(ray, n);
        float face = max(0.0, -dot(n, ray));
        vec3 gold = vec3(1.0, 0.63, 0.27);
        vec3 c = gold * (room(bounce) * 0.55 + 0.07 + 0.5 * pow(1.0 - face, 3.0));
        c += tip * vec3(3.0, 2.2, 1.2);
        light += through * c;
        through = 0.0;
        break;
      }
      float side = wrap(atan(f.y, f.x) - uPage - ripple(x));
      vec3 up = vec3(f.x * slope[0].y - f.y * slope[0].x, f.x * slope[1].y - f.y * slope[1].x, f.x * slope[2].y - f.y * slope[2].x) / size2;
      if (i > 0 && side * before < 0.0 && abs(side) + abs(before) < 3.0 && uGrown > 0.0) {
        // The ray has gone through the film between the last two steps
        float s = mix(back, t, before / (before - side));
        vec3 h = uEye + ray * s;
        mat3x2 there;
        vec2 hz, hw;
        vec2 g = field(h, there, hz, hw);
        float g2 = max(dot(g, g), 1e-12);
        vec3 normal = normalize(vec3(g.x * there[0].y - g.y * there[0].x, g.x * there[1].y - g.y * there[1].x, g.x * there[2].y - g.y * there[2].x));
        float facing = dot(normal, ray);
        float cosine = abs(facing);
        vec3 n = facing > 0.0 ? -normal : normal;
        float torn = noise(h * 5.0) * 0.16 + noise(h * 13.0) * 0.06;
        float hole = distance(h, uHole.xyz) - uHole.w * (1.0 + torn);
        float inner = uGrown - sqrt(g2) - 0.10 * torn; // closing in from the wire
        float there2 = smoothstep(0.0, 0.012, min(hole, inner * 0.5));
        if (there2 > 0.0) {
          // The film drains downwards in bands, and slow currents bend them
          vec3 q = h * 0.75 + vec3(0.0, -0.05 * uTime, 0.03 * uTime);
          q += 0.5 * vec3(noise(q * 1.3), noise(q * 1.3 + 9.2), noise(q * 1.3 + 4.1));
          float swirl = noise(q * 1.7) * 0.8 + noise(q * 4.3) * 0.2;
          float thick = 330.0 + 260.0 * swirl - 95.0 * h.z;
          vec3 tint = interference(thick, cosine);
          tint = mix(vec3(dot(tint, vec3(0.333))), tint, 0.72);
          float edge = pow(1.0 - cosine, 3.0);
          // One side of the film faces gold, the other blue
          vec3 body = facing > 0.0 ? vec3(0.06, 0.26, 0.95) : vec3(1.0, 0.40, 0.09);
          vec3 glass = room(reflect(ray, n));
          vec3 c = tint * glass * (0.30 + 1.1 * edge) + (0.45 + 0.55 * tint) * body * (0.15 + 0.75 * edge);
          float rim = exp(-max(0.0, min(hole, inner * 0.5)) * 38.0) * step(0.001, uHole.w + step(uGrown, 1.9));
          c += rim * vec3(1.0, 0.93, 0.85) * 0.8;
          float far = smoothstep(3.6, 1.9, length(h)) * smoothstep(0.2, 1.4, s);
          float solid = there2 * far;
          light += through * c * solid;
          through *= 1.0 - solid * (0.16 + 0.42 * edge);
        }
      }
      before = side;
      back = t;
      float film = uGrown > 0.0 ? abs(side) / max(length(up), 0.05) : 1.0;
      float go = max(0.010, 0.62 * film);
      if (wire < go) go = max(wire * 0.8, 0.003);
      t += min(go, 0.16);
    }
    // Soft edges for the wire, and the light it gives off
    if (through > 0.0) light += through * vec3(1.0, 0.55, 0.2) * (0.35 * exp(-nearest * nearest * 0.8) + 0.05 * exp(-nearest * 0.045));
    gl_FragColor = vec4(light * uLight, 1.0);
  }
`;
