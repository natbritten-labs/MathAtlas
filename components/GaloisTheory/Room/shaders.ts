/** Shared by everything in the hall. `uMirror` is −1 while the reflection in the floor is drawn. */
const COMMON = /* glsl */ `
  uniform float uMirror;
  uniform vec3 uEye;
  uniform float uTime;
  uniform vec4 uLamp[3]; // place and strength: two chandeliers and the candle on the table
  const float TAU = 6.2831853;
  float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  vec3 eye() { return uEye; }
  const vec3 WARM = vec3(1.0, 0.60, 0.29);
  const vec3 DUSK = vec3(0.16, 0.30, 0.72);
`;
const PLACE = /* glsl */ `
  vec4 place(vec3 p) { return projectionMatrix * viewMatrix * vec4(p.x, p.y * uMirror, p.z, 1.0); }
`;
/** Seen from under the floor, the reflected world is lit as the real one, from an eye that is mirrored */
const LIGHT = /* glsl */ `
  vec3 toEye(vec3 p) { return normalize(vec3(uEye.x, uEye.y * uMirror, uEye.z) - p); }
  /** Soft light from the lamps */
  vec3 plain(vec3 p, vec3 n, vec3 v, vec3 colour, float sheen, float gloss) {
    vec3 sum = colour * (WARM * 0.055 + DUSK * 0.06 * (0.6 + 0.4 * n.y));
    for (int i = 0; i < 3; i++) {
      vec3 l = uLamp[i].xyz - p; float d = length(l); l /= d;
      float power = uLamp[i].w / (1.0 + 0.045 * d * d);
      float wrap = clamp((dot(n, l) + 0.28) / 1.28, 0.0, 1.0);
      vec3 h = normalize(l + v);
      float s = pow(clamp(dot(n, h), 0.0, 1.0), gloss);
      sum += power * WARM * (colour * wrap * wrap * 1.15 + mix(colour, vec3(1.0), 0.45) * s * sheen);
    }
    return sum;
  }
  /** Cloth, skin and wax, with a cool edge from the windows behind */
  vec3 soft(vec3 p, vec3 n, vec3 v, vec3 colour, float sheen, float gloss) {
    vec3 sum = plain(p, n, v, colour, sheen, gloss);
    float edge = pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 2.6);
    float behind = clamp(-n.z * 0.75 + n.y * 0.35 + 0.1, 0.0, 1.0);
    sum += DUSK * edge * behind * (0.9 * mix(colour, vec3(0.7), 0.35) + 0.12) * 1.5;
    return sum + WARM * colour * edge * 0.16;
  }
`;

// ---------------------------------------------------------------------------------------------------- dancers

/** One dancer is a handful of surfaces, each a function of (u, v), so that cloth and arms can move freely */
export const DANCER_VERTEX = /* glsl */ `
  attribute float aPart;
  ${COMMON}${PLACE}
  uniform vec3 uAt;      // place on the floor, and the way the body faces
  uniform vec2 uLean;    // tilt of the whole body
  uniform vec2 uDrag;    // how far the hem trails behind
  uniform float uHem;    // radius of the skirt at the floor
  uniform float uWhirl;  // 0 standing, 1 in full turn
  uniform float uSeed;
  uniform float uBeat;
  uniform vec3 uElbow[2];
  uniform vec3 uHand[2];
  uniform vec3 uHead;    // turn, nod, tilt
  varying vec3 vPos;
  varying vec3 vNormal;
  varying vec2 vUv2;
  varying float vFold;
  varying float vPart;

  float folds(float a, float v) {
    float t = a - v * uWhirl * 0.75;
    return 0.46 * sin(9.0 * t + uSeed) + 0.30 * sin(14.0 * t + 2.1 * uSeed) + 0.24 * sin(23.0 * t - uSeed);
  }
  vec3 shape(float u, float v) {
    float a = TAU * u;
    vec2 c = vec2(sin(a), cos(a));
    if (aPart < 0.5) { // skirt
      float w = mix(pow(v, 0.66), pow(v, 0.86), uWhirl);
      float r = mix(0.108, uHem, w);
      float f = folds(a, v);
      r += f * (0.066 - 0.016 * uWhirl) * pow(v, 1.15) * (uHem / 0.7);
      float flounce = smoothstep(0.80, 1.0, v);
      r += flounce * (0.018 + 0.010 * sin(64.0 * a + 9.0 * v));
      float wave = sin(2.0 * a + uBeat * 1.7) * 0.5 + sin(3.0 * a - uBeat * 2.3 + uSeed) * 0.5;
      float y = 1.05 - (1.035 - 0.075 * uWhirl) * mix(pow(v, 1.25), pow(v, 1.5), uWhirl);
      y += wave * 0.040 * uWhirl * v * v + f * 0.012 * v * v;
      return vec3(c.x * r, max(y, 0.008), c.y * r * 1.0);
    }
    if (aPart < 1.5) { // bodice
      float rx = mix(0.112, 0.158, smoothstep(0.0, 0.75, v)) + 0.006 * smoothstep(0.8, 1.0, v);
      float rz = mix(0.098, 0.116, smoothstep(0.0, 0.6, v)) - 0.030 * smoothstep(0.7, 1.0, v);
      float bust = 0.028 * exp(-pow((v - 0.66) / 0.20, 2.0)) * max(c.y, 0.0);
      float dip = 0.05 * (1.0 - smoothstep(0.0, 0.3, v)) * pow(max(c.y, 0.0), 3.0);
      return vec3(c.x * rx, mix(0.995, 1.335 - 0.018 * abs(c.y), v) - dip, c.y * rz + bust + 0.004);
    }
    if (aPart < 2.5) { // shoulders and neck
      float s = smoothstep(0.0, 0.62, v);
      float rx = mix(0.166, 0.041, pow(s, 0.85)), rz = mix(0.088, 0.041, s);
      float y = mix(1.30, 1.395, smoothstep(0.0, 0.6, v)) + 0.110 * smoothstep(0.5, 1.0, v);
      return vec3(c.x * rx, y, c.y * rz + 0.004 + 0.012 * smoothstep(0.5, 1.0, v));
    }
    float b = 3.14159265 * v;
    vec3 q = vec3(c.x * sin(b), -cos(b), c.y * sin(b));
    vec3 p = vec3(0.0);
    if (aPart < 5.5) {
      if (aPart < 3.5) { // head
        float jaw = smoothstep(0.15, -0.95, q.y);
        p = q * vec3(0.066 * (1.0 - 0.34 * jaw), 0.100, 0.080 * (1.0 - 0.16 * jaw));
        p.z += 0.014 * jaw * step(0.0, q.z) + 0.010 * exp(-pow(length(vec2(q.x * 3.2, q.y + 0.12)) / 0.30, 2.0)) * step(0.0, q.z);
        p += vec3(0.0, 0.118, 0.016);
      } else if (aPart < 4.5) { // hair, parted in the middle
        p = q * vec3(0.077, 0.092, 0.087);
        p += vec3(0.0, 0.137, -0.004);
        p.y -= 0.010 * exp(-pow(q.x / 0.10, 2.0)) * max(q.y, 0.0);
        p.xyz += normalize(q) * 0.0015 * sin(40.0 * atan(q.x, q.y));
      } else { // the knot
        p = q * vec3(0.044, 0.040, 0.044) * (1.0 + 0.05 * sin(5.0 * a + 9.0 * v));
        p += vec3(0.0, 0.222, -0.070);
      }
      float co = cos(uHead.x), si = sin(uHead.x);
      p = vec3(co * p.x + si * p.z, p.y, co * p.z - si * p.x);
      p.z += uHead.y * p.y; p.x += uHead.z * p.y;
      return p * 1.12 + vec3(0.0, 1.428, 0.014);
    }
    float side = mod(aPart, 2.0) < 0.5 ? 1.0 : -1.0; // 6 and 8 left, 7 and 9 right
    int i = side > 0.0 ? 0 : 1;
    vec3 shoulder = vec3(0.158 * side, 1.335, 0.0);
    vec3 way = normalize(uElbow[i] - shoulder);
    if (aPart < 7.5) { // puffed sleeve
      vec3 o = shoulder + way * 0.055;
      float pleat = 1.0 + 0.05 * sin(14.0 * a) * sin(b);
      vec3 x = normalize(cross(way, vec3(0.0, 0.0, 1.0))), z = cross(x, way);
      return o + (x * q.x * 0.072 + z * q.z * 0.068) * pleat + way * q.y * 0.078;
    }
    // arm and long glove, a bow through the elbow
    vec3 bow = 2.0 * uElbow[i] - 0.5 * (shoulder + uHand[i]);
    float m = 1.0 - v;
    vec3 o = m * m * shoulder + 2.0 * m * v * bow + v * v * uHand[i];
    vec3 d = normalize(2.0 * m * (bow - shoulder) + 2.0 * v * (uHand[i] - bow));
    vec3 x = normalize(cross(d, vec3(0.13, 0.2, 1.0))), z = cross(x, d);
    float r = mix(0.034, 0.0185, smoothstep(0.0, 0.86, v)) + 0.0045 * sin(3.14159 * clamp(v / 0.5, 0.0, 1.0));
    r += 0.0015 * step(0.34, v);
    float palm = smoothstep(0.83, 0.89, v);
    r = mix(r, 0.022, palm) * (1.0 - 0.62 * smoothstep(0.90, 0.99, v)) * sqrt(max(0.0, 1.0 - pow(smoothstep(0.96, 1.0, v), 2.0)));
    return o + x * c.x * r + z * c.y * r * (1.0 - 0.55 * palm);
  }
  vec3 whole(float u, float v) {
    vec3 p = shape(u, v);
    float skirt = aPart < 0.5 ? v * v : 0.0;
    float co = cos(uAt.z), si = sin(uAt.z);
    p = vec3(co * p.x + si * p.z, p.y, co * p.z - si * p.x);
    p.xz += uLean * (p.y * (0.55 + 0.30 * p.y)) + uDrag * skirt;
    return p + vec3(uAt.x, 0.0, uAt.y);
  }
  void main() {
    vec2 k = uv;
    float e = 0.004;
    float vv = clamp(k.y, 0.004, 0.996);
    vec3 p = whole(k.x, k.y);
    vec3 du = whole(k.x + e, vv) - whole(k.x - e, vv);
    vec3 dv = whole(k.x, min(vv + e, 1.0)) - whole(k.x, max(vv - e, 0.0));
    vec3 n = cross(dv, du);
    vNormal = n;
    vPos = p;
    vUv2 = k;
    vPart = aPart;
    vFold = aPart < 0.5 ? folds(TAU * k.x, k.y) : 0.0;
    gl_Position = place(p);
  }
`;
export const DANCER_FRAGMENT = /* glsl */ `
  ${COMMON}${LIGHT}
  uniform vec3 uSilk;
  uniform float uHem;
  uniform float uGlow; // chosen by the finger
  varying vec3 vPos;
  varying vec3 vNormal;
  varying vec2 vUv2;
  varying float vFold;
  varying float vPart;
  void main() {
    vec3 v = toEye(vPos);
    vec3 n = normalize(vNormal);
    float facing = dot(n, v);
    bool inside = vPart < 0.5 && facing < 0.0;
    if (facing < 0.0) n = -n;
    vec3 c;
    if (vPart < 1.5) {
      float a = vUv2.x * TAU, h = vUv2.y;
      c = uSilk * (0.90 + 0.20 * noise(vec2(a * 26.0, h * 5.0)));
      float sheen = 0.50, gloss = 15.0;
      if (vPart < 0.5) {
        c *= 0.50 + 0.60 * smoothstep(-0.8, 0.7, vFold) ;
        // gold thread: two lines and a running vine above the flounce
        float turns = 34.0;
        float vine = abs(h - 0.745 - 0.017 * sin(a * turns)) - 0.0034;
        float buds = length(vec2(fract(a * turns / TAU) - 0.25, (h - 0.745 + 0.013) * 9.0)) - 0.17;
        buds = min(buds, length(vec2(fract(a * turns / TAU) - 0.75, (h - 0.745 - 0.013) * 9.0)) - 0.17);
        float lines = min(abs(h - 0.705), abs(h - 0.785)) - 0.0022;
        float w = fwidth(h) + 1e-5;
        float gold = max(1.0 - smoothstep(0.0, w, min(vine, lines)), (1.0 - smoothstep(0.0, 0.06 + fwidth(a * turns / TAU), buds)) * 0.9);
        gold *= 1.0 - smoothstep(0.004, 0.016, w);
        c = mix(c, vec3(0.95, 0.66, 0.30), gold * 0.85);
        sheen += gold * 0.5;
        float lace = smoothstep(0.962, 0.970, h + 0.006 * abs(sin(a * 32.0)));
        c = mix(c, vec3(0.86, 0.78, 0.66), lace * 0.85);
        c *= mix(1.0, 0.72, smoothstep(0.55, 1.0, h));
        if (inside) { c = mix(vec3(0.50, 0.42, 0.34), uSilk, 0.25) * 0.28; sheen = 0.05; }
      } else {
        float seam = min(abs(fract(vUv2.x * 8.0) - 0.5), 1.0);
        c *= 0.78 + 0.30 * smoothstep(0.0, 0.16, seam);
        float trim = smoothstep(0.90, 0.93, h);
        c = mix(c, vec3(0.90, 0.82, 0.70), trim);
      }
      gl_FragColor = vec4(soft(vPos, n, v, c, sheen, gloss) * (1.0 + 0.7 * uGlow), 1.0);
      return;
    }
    vec3 skin = vec3(0.70, 0.43, 0.30), glove = vec3(0.90, 0.85, 0.76);
    float sheen = 0.10, gloss = 12.0;
    if (vPart < 3.5) {
      c = skin;
      if (vPart > 2.5) {
        float under = smoothstep(0.55, 0.2, vUv2.y);
        c *= 1.0 - 0.28 * under;
        float a = vUv2.x * TAU, b = 3.14159265 * vUv2.y;
        vec2 q = vec2(sin(a) * sin(b), -cos(b));
        if (cos(a) > 0.0) {
          vec2 e = vec2(abs(q.x) - 0.40, q.y - 0.02);
          float soft1 = 0.02 + fwidth(q.x);
          float lash = 1.0 - smoothstep(0.022, 0.022 + soft1, abs(e.y + 0.9 * e.x * e.x + 0.02)); lash *= 1.0 - smoothstep(0.15, 0.19, abs(e.x));
          float brow = 1.0 - smoothstep(0.016, 0.016 + soft1, abs(e.y - 0.20 + 1.1 * e.x * e.x)); brow *= 1.0 - smoothstep(0.17, 0.22, abs(e.x));
          float socket = exp(-dot(e * vec2(3.6, 5.0), e * vec2(3.6, 5.0)));
          vec2 l = vec2(q.x, q.y + 0.50);
          float lips = 1.0 - smoothstep(0.7, 1.15, length(l * vec2(5.6, 15.0)) - 0.15 * abs(q.x) * 5.0);
          float cheek = exp(-dot(vec2(abs(q.x) - 0.50, q.y + 0.28) * 4.0, vec2(abs(q.x) - 0.50, q.y + 0.28) * 4.0));
          c *= 1.0 - 0.22 * socket;
          c = mix(c, vec3(0.72, 0.26, 0.20), cheek * 0.28);
          c = mix(c, vec3(0.50, 0.075, 0.070), lips * 0.85);
          c = mix(c, vec3(0.05, 0.022, 0.016), max(lash * 0.9, brow * 0.55));
        }
      }
    }
    else if (vPart < 5.5) { c = vec3(0.060, 0.032, 0.022); sheen = 0.16; gloss = 22.0; }
    else if (vPart < 7.5) { c = uSilk * (0.8 + 0.25 * sin(vUv2.x * TAU * 14.0)); sheen = 0.45; }
    else { c = vUv2.y > 0.30 ? glove : skin; sheen = 0.16; }
    gl_FragColor = vec4(soft(vPos, n, v, c, sheen, gloss), 1.0);
  }
`;

/** A long silk sash, a strip along a chain of points worked out on the processor */
export const SASH_VERTEX = /* glsl */ `
  attribute float aAlong;
  attribute vec3 normal2;
  ${COMMON}${PLACE}
  varying vec3 vPos;
  varying vec3 vNormal;
  varying vec2 vAt;
  void main() { vPos = position; vNormal = normal2; vAt = vec2(uv.x, aAlong); gl_Position = place(position); }
`;
export const SASH_FRAGMENT = /* glsl */ `
  ${COMMON}${LIGHT}
  uniform vec3 uSilk;
  varying vec3 vPos;
  varying vec3 vNormal;
  varying vec2 vAt;
  void main() {
    vec3 v = toEye(vPos), n = normalize(vNormal);
    if (dot(n, v) < 0.0) n = -n;
    float crease = 0.72 + 0.36 * sin(vAt.x * 14.0 + sin(vAt.y * 5.0) * 1.4);
    vec3 c = mix(uSilk, vec3(1.0, 0.86, 0.66), 0.16) * crease;
    float edge = smoothstep(0.90, 0.95, abs(vAt.x * 2.0 - 1.0)) + smoothstep(0.955, 0.965, vAt.y);
    c = mix(c, vec3(0.95, 0.66, 0.30), min(edge, 1.0) * 0.8);
    vec3 through = uSilk * WARM * 0.10;
    gl_FragColor = vec4(soft(vPos, n, v, c, 0.5, 14.0) + through, 1.0);
  }
`;

// ---------------------------------------------------------------------------------------------------- the hall

export const HALL_VERTEX = /* glsl */ `
  attribute vec3 aWall; // the way the wall faces
  ${COMMON}${PLACE}
  varying vec3 vPos;
  varying vec3 vWall;
  void main() { vPos = position; vWall = aWall; gl_Position = place(position); }
`;
/** Tall arched windows at dusk between white and gold piers, with velvet curtains */
export const HALL_FRAGMENT = /* glsl */ `
  ${COMMON}${LIGHT}
  uniform vec2 uHalfHall;
  varying vec3 vPos;
  varying vec3 vWall;
  float arch(vec2 q, float w, float spring) { // distance to an arched opening that reaches the floor
    float top = length(vec2(q.x, max(q.y - spring, 0.0))) - w;
    return q.y > spring ? top : abs(q.x) - w;
  }
  float ridge(float d, float w, float px) { return 1.0 - smoothstep(w - px, w + px, abs(d)); }
  void main() {
    bool back = abs(vWall.z) > 0.5;
    float along = back ? vPos.x : vPos.z - uHalfHall.y * -1.0 - 2.0;
    const float BAY = 4.0;
    float bay = floor(along / BAY + 0.5);
    vec2 q = vec2(along - bay * BAY, vPos.y);
    float px = length(fwidth(vec2(along, vPos.y))) * 0.7 + 1e-4;
    vec3 v = toEye(vPos);
    vec3 n = vWall, side = back ? vec3(1, 0, 0) : vec3(0, 0, 1);

    float open = arch(q - vec2(0.0, 0.0), 0.86, 4.1);
    float frame = arch(q, 1.06, 4.1);
    vec3 colour = vec3(0.070, 0.085, 0.092); // dark green-grey panelling
    float gold = 0.0, bevel = 0.0;

    // panels above and beside
    vec2 pier = vec2(abs(q.x) - 2.0, q.y);
    float pil = abs(pier.x);
    float flute = pil < 0.30 && q.y > 1.1 && q.y < 5.0 ? sin(pier.x * 62.0) : 0.0;
    if (pil < 0.34) { colour = vec3(0.15, 0.145, 0.13); bevel += flute * 0.5; }
    gold += ridge(pil - 0.34, 0.018, px);
    gold += step(pil, 0.42) * (ridge(q.y - 5.06, 0.05, px) + ridge(q.y - 5.22, 0.02, px) + ridge(q.y - 1.04, 0.03, px) + ridge(q.y - 0.24, 0.02, px));
    gold += ridge(frame, 0.022, px) + ridge(open - 0.02, 0.022, px);
    gold += ridge(q.y - 6.1, 0.05, px) + ridge(q.y - 6.34, 0.02, px) + 0.8 * ridge(q.y - 6.9, 0.03, px);
    float inner = max(abs(q.x) - 1.5, 0.0);
    bevel += sin(clamp(frame / 0.10, -1.0, 1.0) * 3.14) * 0.4 * step(abs(frame), 0.1);

    n = normalize(n + side * bevel * 0.6);
    vec3 c = plain(vPos, n, v, colour, 0.06, 20.0);

    // light of the sconces on the piers
    vec2 s = vec2(pier.x, q.y - 2.75);
    float glow = exp(-dot(s, s) * vec2(1.0, 0.55).x * 1.3);
    c += colour * WARM * glow * 5.0;
    c += WARM * (0.020 / (dot(s, s) * 18.0 + 0.16)) * 0.6;

    // the evening outside, and the bars of the window
    if (open < 0.0) {
      vec3 ray = -v;
      float up = ray.y / max(0.2, length(ray.xz)) + 0.10;
      float rise = up + 0.07 * (q.y - 2.0);
      vec3 sky = mix(vec3(0.030, 0.050, 0.17), vec3(0.004, 0.008, 0.034), smoothstep(0.02, 0.50, rise));
      sky = mix(vec3(0.34, 0.115, 0.095), sky, smoothstep(-0.06, 0.15, rise));
      // looking down from above one sees the dark garden
      sky = mix(vec3(0.007, 0.011, 0.030), sky, smoothstep(-0.34, -0.06, ray.y / max(0.2, length(ray.xz))));
      float trees = 0.9 + 0.35 * noise(vec2(vPos.x * 0.9 + ray.x * 9.0, 3.0)) + 0.18 * noise(vec2(vPos.x * 5.0 + ray.x * 30.0, 8.0));
      sky = mix(vec3(0.006, 0.009, 0.020), sky, smoothstep(-0.10, 0.14, q.y - trees * 1.25));
      float bars = max(ridge(abs(q.x) - 0.0, 0.028, px), max(ridge(abs(q.x) - 0.45, 0.014, px), ridge(fract(q.y / 0.82) * 0.82 - 0.41, 0.014, px)));
      bars = max(bars, ridge(q.y - 4.1, 0.03, px));
      c = mix(sky, plain(vPos, vWall, v, vec3(0.12, 0.10, 0.08), 0.1, 20.0), bars);
    }
    // curtains, drawn back and tied at a third of their height
    float tie = smoothstep(0.0, 2.1, q.y) * smoothstep(5.4, 2.1, q.y);
    float hang = mix(0.60, 1.02, q.y < 2.1 ? smoothstep(0.2, 2.1, q.y) : smoothstep(5.1, 2.1, q.y));
    float ax = abs(q.x);
    float fall = q.y > 2.1 ? pow(smoothstep(2.1, 5.2, q.y), 1.6) : 0.0;
    float inside = ax - mix(0.99, 0.16, fall) + (q.y < 2.1 ? 0.20 * smoothstep(2.1, 0.2, q.y) : 0.0);
    float outer = 1.42 - ax;
    float cover = smoothstep(-px, px, inside) * smoothstep(-px, px, outer) * smoothstep(5.12 + px, 5.12 - px, q.y);
    if (cover > 0.001) {
      float fold = sin((ax - mix(0.99, 0.16, fall)) / max(0.1, outer + inside) * 27.0);
      vec3 velvet = vec3(0.23, 0.022, 0.034) * (0.45 + 0.55 * smoothstep(-1.0, 1.0, fold));
      vec3 vn = normalize(vWall + side * sign(q.x) * cos((ax - mix(0.99, 0.16, fall)) / max(0.1, outer + inside) * 27.0) * 0.7);
      vec3 cloth = plain(vPos, vn, v, velvet, 0.16, 6.0);
      float cord = ridge(q.y - 2.1 - 0.12 * (ax - 1.2), 0.045, px) + ridge(q.y - 5.07, 0.05, px) + 0.6 * ridge(inside - 0.03, 0.02, px);
      cloth = mix(cloth, plain(vPos, n, v, vec3(0.75, 0.46, 0.17), 0.6, 16.0), clamp(cord, 0.0, 1.0));
      c = mix(c, cloth, cover);
    }
    gold = clamp(gold, 0.0, 1.0) * (1.0 - cover);
    c = mix(c, plain(vPos, normalize(n + vec3(0, 0.5, 0)), v, vec3(0.80, 0.50, 0.19), 0.9, 14.0) * 1.15, gold);
    c *= mix(1.0, 0.10, smoothstep(4.6, 8.2, vPos.y));
    c *= mix(0.55, 1.0, smoothstep(0.0, 0.5, vPos.y));
    gl_FragColor = vec4(c, 1.0);
  }
`;

/** Brass, crystal, marble and wax */
export const SOLID_VERTEX = /* glsl */ `
  attribute vec3 aColour;
  attribute float aKind; // 0 brass, 1 crystal, 2 wax, 3 the top of the table, 4 dark wood
  ${COMMON}${PLACE}
  uniform vec3 uShift;
  varying vec3 vPos;
  varying vec3 vNormal;
  varying vec3 vColour;
  varying float vKind;
  void main() { vPos = position + uShift; vNormal = normal; vColour = aColour; vKind = aKind; gl_Position = place(vPos); }
`;
export const SOLID_FRAGMENT = /* glsl */ `
  ${COMMON}${LIGHT}
  uniform vec3 uTable;    // its middle on the floor, and metres for each unit of t
  uniform sampler2D uTrace;
  uniform float uReach;   // half the side of the square the trace covers, in metres
  uniform vec2 uMeet[4];
  uniform float uMeets;
  varying vec3 vPos;
  varying vec3 vNormal;
  varying vec3 vColour;
  varying float vKind;
  void main() {
    // The chandeliers hardly show in the floor: blurred, they would look like stains on it
    float faint = uMirror < 0.0 && vPos.y > 3.0 ? 0.12 : 1.0;
    vec3 v = toEye(vPos), n = normalize(vNormal);
    if (dot(n, v) < 0.0) n = -n;
    if (vKind > 0.5 && vKind < 1.5) {
      // cut glass: a little of everything around it, and sparks
      vec3 r = reflect(-v, n);
      float spark = pow(hash(floor(r.xy * 7.0) + floor(vPos.xz * 31.0)), 7.0);
      float tw = 0.6 + 0.4 * sin(uTime * 2.1 + 40.0 * hash(floor(vPos.xz * 37.0)));
      vec3 c = vec3(0.10, 0.075, 0.055) + WARM * (0.20 + 2.6 * spark * tw) + DUSK * 0.16 * clamp(r.y, 0.0, 1.0);
      gl_FragColor = vec4(c * 0.8 * faint, 1.0);
      return;
    }
    vec3 c = vColour;
    float sheen = vKind < 0.5 ? 1.1 : 0.25, gloss = vKind < 0.5 ? 18.0 : 30.0;
    if (vKind > 2.5 && vKind < 3.5) {
      vec2 q = vPos.xz - uTable.xy; float d = length(q);
      vec2 t = vec2(q.x, -q.y) / uTable.z;
      float px = fwidth(d) + 1e-5;
      float vein = noise(q * 5.0 + 3.0 * noise(q * 3.0));
      c = mix(vec3(0.014, 0.026, 0.034), vec3(0.07, 0.10, 0.11), pow(vein, 6.0));
      float inlay = 0.0;
      for (float k = 1.0; k < 2.5; k++) inlay = max(inlay, 0.55 * (1.0 - smoothstep(0.003, 0.003 + px, abs(length(t) - k) * uTable.z)));
      inlay = max(inlay, 0.5 * (1.0 - smoothstep(0.002, 0.002 + px, min(abs(q.x), abs(q.y)))));
      for (int i = 0; i < 4; i++) {
        if (float(i) >= uMeets) break;
        vec2 o = (t - uMeet[i]) * uTable.z; float a = atan(o.y, o.x), l = length(o);
        float star = l - uReach * mix(0.018, 0.060, pow(abs(cos(2.0 * a)), 5.0));
        inlay = max(inlay, 1.0 - smoothstep(0.0, px, star));
      }
      c = mix(c, vec3(0.90, 0.58, 0.24), inlay);
      sheen = mix(0.35, 1.0, inlay); gloss = 24.0;
      vec3 wax = texture2D(uTrace, t * uTable.z / uReach * 0.5 + 0.5).rgb;
      vec3 lit = soft(vPos, n, v, c, sheen, gloss);
      gl_FragColor = vec4(lit + wax * wax * vec3(1.0, 0.78, 0.48) * 0.9, 1.0);
      return;
    }
    vec3 lit = soft(vPos, n, v, c, sheen, gloss);
    if (vKind > 1.5 && vKind < 2.5) lit += c * WARM * 0.55;
    gl_FragColor = vec4(lit * faint, 1.0);
  }
`;

/** Flames and motes of dust */
export const FLAME_VERTEX = /* glsl */ `
  attribute vec3 aFlame; // size in metres, chance, 1 if it belongs to the candle on the table
  ${COMMON}${PLACE}
  uniform float uRows;
  uniform vec3 uShift;
  varying float vChance;
  void main() {
    vec3 p = position + uShift * aFlame.z;
    vChance = aFlame.y;
    gl_Position = place(p);
    gl_PointSize = aFlame.x * projectionMatrix[1][1] * uRows * 0.5 / gl_Position.w;
  }
`;
export const FLAME_FRAGMENT = /* glsl */ `
  ${COMMON}
  varying float vChance;
  void main() {
    vec2 q = (gl_PointCoord - 0.5) * 2.0; q.y *= -uMirror;
    float sway = 0.06 * sin(uTime * 5.0 + vChance * 40.0) * (q.y + 0.3);
    q.x += sway;
    float halo = exp(-dot(q, q) * 5.0) * 0.16 * smoothstep(1.0, 0.6, length(q));
    vec2 f = vec2(q.x * 7.5, (q.y - 0.02) * (q.y > 0.02 ? 2.9 : 5.5));
    float core = exp(-pow(length(f), 2.0) * 2.4);
    gl_FragColor = vec4((vec3(1.0, 0.72, 0.36) * core * 8.0 + WARM * halo * 2.4) * (0.93 + 0.07 * sin(uTime * 9.0 + vChance * 70.0)) * (uMirror < 0.0 ? 0.16 : 1.0), 1.0);
  }
`;

// ---------------------------------------------------------------------------------------------------- the floor

export const FLOOR_VERTEX = /* glsl */ `
  ${COMMON}${PLACE}
  varying vec3 vPos;
  void main() { vPos = position; gl_Position = place(position); }
`;
/** Dark polished wood that mirrors the hall, with the chalk on top */
export const FLOOR_FRAGMENT = /* glsl */ `
  ${COMMON}${LIGHT}
  uniform sampler2D uMirrored;
  uniform vec2 uScreen;
  uniform sampler2D uChalk;
  uniform float uSpan;        // half the side of the square the chalk covers
  uniform vec4 uHome[5];      // where each began: place, radius, 1 if in use
  uniform vec3 uSilks[5];
  uniform vec4 uGown[5];      // where each is: place, radius, 1 if in use
  uniform vec3 uTable;
  uniform float uRings;
  varying vec3 vPos;
  void main() {
    vec2 p = vPos.xz;
    vec3 v = toEye(vPos);
    float far = length(uEye - vPos);
    // Blocks of planks laid in a basket pattern, turned by 45 degrees
    vec2 w = mat2(0.70710678, -0.70710678, 0.70710678, 0.70710678) * p / 1.1;
    vec2 cell = floor(w), q = fract(w);
    bool across = mod(cell.x + cell.y, 2.0) < 0.5;
    vec2 g = across ? q : q.yx;
    float plank = floor(g.y * 6.0);
    float tone = hash(cell * 1.7 + plank * 3.1);
    vec2 pw = fwidth(w) * 1.2 + 1e-4;
    float fine = 1.0 - smoothstep(0.02, 0.10, pw.x + pw.y);
    float gap = min(abs(fract(g.y * 6.0) - 0.5), 0.5);
    float seam = smoothstep(0.5 - 0.03 - 6.0 * max(pw.x, pw.y), 0.5, gap) * fine;
    float rim = smoothstep(0.492 - max(pw.x, pw.y), 0.5, max(abs(q.x - 0.5), abs(q.y - 0.5)));
    float grain = noise(vec2(g.x * 9.0 + tone * 50.0, g.y * 150.0));
    vec3 wood = mix(vec3(0.020, 0.0078, 0.0056), vec3(0.050, 0.0195, 0.0105), tone * 0.75 + 0.25 * grain * fine);
    wood *= 1.0 - 0.55 * seam - 0.45 * rim * (0.4 + 0.6 * fine);
    // a border of pale wood round the dancing place
    float r = length(p), px = fwidth(r) + 1e-5;
    float band = max(1.0 - smoothstep(0.035, 0.035 + px, abs(r - 7.05)), 1.0 - smoothstep(0.015, 0.015 + px, abs(r - 6.88)));
    wood = mix(wood, vec3(0.30, 0.175, 0.080), band * 0.8);

    vec3 n = normalize(vec3((tone - 0.5) * 0.016, 1.0, (hash(cell + plank) - 0.5) * 0.016));
    vec3 c = plain(vPos, n, v, wood, 0.0, 30.0);

    // polish: the mirrored hall, blurred along the line of sight
    vec2 at = gl_FragCoord.xy / uScreen + n.xz * vec2(0.55, 0.9);
    vec3 m = vec3(0.0); float sum = 0.0;
    for (int i = -3; i <= 3; i++) {
      float k = exp(-float(i * i) * 0.16);
      m += min(textureLod(uMirrored, at + vec2(0.0, float(i) * 0.0052), 2.2).rgb, vec3(2.0)) * k; sum += k;
    }
    m /= sum;
    m *= 0.30 + 0.70 * smoothstep(0.02, 0.5, max(m.r, m.g));
    float shine = 0.15 + 0.50 * pow(1.0 - clamp(v.y, 0.0, 1.0), 3.0);

    // shadows under the gowns
    float shade = 1.0;
    for (int i = 0; i < 5; i++) {
      if (uGown[i].w < 0.5) continue;
      vec2 d = p - uGown[i].xy; float R = uGown[i].z;
      shade *= 1.0 - 0.80 * exp(-dot(d, d) / (R * R) * 0.95);
      for (int l = 0; l < 2; l++) {
        vec2 off = normalize(uGown[i].xy - uLamp[l].xz);
        vec2 e = d - off * 0.9; float s = dot(e, off), t = dot(e, vec2(-off.y, off.x));
        shade *= 1.0 - 0.30 * exp(-(s * s * 0.9 + t * t * 3.6));
      }
    }
    vec2 td = p - uTable.xy;
    shade *= 1.0 - 0.75 * exp(-dot(td, td) * 1.5);
    c = c * shade + m * shine * (0.35 + 0.65 * shade);

    // where each dancer began: a ring in the colour of that gown
    for (int i = 0; i < 5; i++) {
      if (uHome[i].w < 0.5) continue;
      float d = length(p - uHome[i].xy), a = atan(p.y - uHome[i].y, p.x - uHome[i].x);
      float e = fwidth(d) + 1e-5;
      float line = 1.0 - smoothstep(0.021, 0.021 + e, abs(d - uHome[i].z));
      line = max(line, 0.7 * (1.0 - smoothstep(0.008, 0.008 + e, abs(d - uHome[i].z - 0.085))));
      float bead = length(vec2((fract(a * 48.0 / TAU) - 0.5) * uHome[i].z * TAU / 48.0, d - uHome[i].z - 0.045)) - 0.014;
      line = max(line, 0.8 * (1.0 - smoothstep(0.0, e, bead)));
      c = mix(c, uSilks[i] * 1.15 + 0.03, line * 0.88 * uRings);
    }
    // chalk: stored as its square root, caught by the light of the lamps
    vec2 uvc = vec2(p.x, -p.y) / uSpan * 0.5 + 0.5;
    if (abs(p.x) < uSpan && abs(p.y) < uSpan) {
      vec3 chalk = texture2D(uChalk, uvc).rgb; chalk *= chalk;
      float dust = 0.72 + 0.28 * noise(p * 90.0) ;
      float light = 0.0;
      for (int i = 0; i < 3; i++) { vec3 l = uLamp[i].xyz - vPos; light += uLamp[i].w / (1.0 + 0.045 * dot(l, l)); }
      c = mix(c, vec3(0.0), clamp(max(chalk.r, chalk.g) * 0.6, 0.0, 0.8));
      c += chalk * dust * (0.52 + 0.90 * light) * mix(0.35, 1.0, shade);
    }
    c *= 1.0 - smoothstep(13.0, 19.0, vPos.z);
    gl_FragColor = vec4(c + far * 0.0, 1.0);
  }
`;

// ---------------------------------------------------------------------------------------------------- chalk

/** Short strokes with round ends, laid side by side into a picture of the floor */
export const STROKE_VERTEX = /* glsl */ `
  attribute vec4 aEnds;
  attribute vec4 aInk; // colour and half the width
  uniform float uSpan;
  varying vec2 vA;
  varying vec2 vB;
  varying vec2 vP;
  varying vec4 vInk;
  uniform float uTexel;
  void main() {
    vec2 a = aEnds.xy, b = aEnds.zw, d = b - a; float l = length(d);
    d = l > 1e-6 ? d / l : vec2(1.0, 0.0);
    float w = aInk.w + 1.5 * uTexel;
    vec2 p = mix(a - d * w, b + d * w, position.x) + vec2(-d.y, d.x) * w * (position.y * 2.0 - 1.0);
    vA = a; vB = b; vP = p; vInk = aInk;
    gl_Position = vec4(p / uSpan, 0.0, 1.0);
  }
`;
export const STROKE_FRAGMENT = /* glsl */ `
  varying vec2 vA;
  varying vec2 vB;
  varying vec2 vP;
  varying vec4 vInk;
  uniform float uTexel;
  void main() {
    vec2 d = vB - vA, p = vP - vA;
    float t = clamp(dot(p, d) / max(dot(d, d), 1e-9), 0.0, 1.0);
    float off = length(p - d * t);
    float core = 1.0 - smoothstep(vInk.w - uTexel, vInk.w + uTexel, off);
    gl_FragColor = vec4(sqrt(vInk.rgb * core), 1.0);
  }
`;
