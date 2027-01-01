import { DOOR, DOORS, LAMPS, PLAN } from './plan';

const f = (x: number) => x.toFixed(4);

const NOISE = /* glsl */ `
  float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float noise(vec2 p) {
    vec2 i = floor(p), g = fract(p); g = g * g * (3.0 - 2.0 * g);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), g.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), g.x), g.y);
  }
  // A line of half width w round 0, never thinner than a pixel, but paler then
  float line(float d, float w) { float a = fwidth(d) + 1e-6; return clamp((w - abs(d)) / a + 0.5, 0.0, 1.0) * min(1.0, 2.0 * w / a); }
`;

/** Where the sofa stands, and how far any place is from its edge */
const SOFA_PLACE = /* glsl */ `
  uniform vec4 uPose;        // inner corner in the sofa's frame, cosine and sine of the turn
  uniform sampler2D uEdge;   // distance to the back edge and to the front edge, and length along the back
  uniform vec4 uBox;         // where that map lies: corner, and one over its size
  vec2 toSofa(vec2 h) { return uPose.xy + vec2(uPose.z * h.x - uPose.w * h.y, uPose.w * h.x + uPose.z * h.y); }
  vec2 turnBack(vec2 d) { return vec2(uPose.z * d.x + uPose.w * d.y, -uPose.w * d.x + uPose.z * d.y); }
  float sofaGap(vec2 h) {
    vec2 q = (toSofa(h) - uBox.xy) * uBox.zw, e = clamp(q, 0.0, 1.0);
    vec2 d = texture2D(uEdge, e).xy;
    return length((q - e) / uBox.zw) - min(d.x, d.y);
  }
`;

/** Light from every lamp, stopped by the inner corner of the building and by the sofa */
const LIGHT = /* glsl */ `
  uniform vec4 uLamp[${LAMPS}]; // place and brightness
  uniform float uTall;          // height of the sofa, 0 when it is not there
  const vec3 WARM = vec3(1.0, 0.66, 0.34);
  float pastCorner(vec2 p, vec2 l) {
    if (p.x < 0.0 && l.y < 0.0) return smoothstep(-0.02, 0.14, mix(p.y, l.y, p.x / (p.x - l.x)));
    if (p.y < 0.0 && l.x < 0.0) return smoothstep(-0.02, 0.14, mix(p.x, l.x, p.y / (p.y - l.y)));
    return 1.0;
  }
  float pastSofa(vec3 p, vec3 l) {
    if (uTall < 0.01 || p.z > uTall) return 1.0;
    float top = min(1.0, (uTall - p.z) / max(0.01, l.z - p.z)), open = 1.0, far = length(l.xy - p.xy);
    for (int i = 0; i < 9; i++) {
      float k = top * (float(i) + 0.6) / 9.0;
      float g = sofaGap(mix(p.xy, l.xy, k));
      open = min(open, clamp(0.5 + g / (0.03 + 0.22 * k * far), 0.0, 1.0));
    }
    return open * open * (3.0 - 2.0 * open);
  }
  // How much of lamp i reaches a place whose surface faces n
  float reach(int i, vec3 p, vec3 n, float wrap, out vec3 to) {
    vec3 d = uLamp[i].xyz - p;
    float r = length(d);
    to = d / r;
    float w = uLamp[i].w * 0.27 / (r * r + 0.06) * max(0.0, (dot(n, to) + wrap) / (1.0 + wrap));
    float edge = clamp(1.0 - r * r / 9.0, 0.0, 1.0);
    w *= edge * edge;
    return w < 0.002 ? 0.0 : w * pastCorner(p.xy, uLamp[i].xy);
  }
  vec3 lampLight(vec3 p, vec3 n) {
    float all = 0.0;
    vec3 to;
    for (int i = 0; i < ${LAMPS}; i++) {
      float w = reach(i, p, n, 0.0, to);
      if (w > 0.004) w *= pastSofa(p, uLamp[i].xyz);
      all += w;
    }
    return WARM * all;
  }
  // Near the sofa less of everything arrives
  float crowd(vec3 p) { return uTall < 0.01 ? 1.0 : mix(1.0, smoothstep(-0.05, 0.16, sofaGap(p.xy)), 0.62 * clamp(1.0 - p.z / 0.4, 0.0, 1.0)); }
`;

const WORLD = /* glsl */ `
  varying vec3 vP;
`;

// ---- the floor

export const FLOOR_VERTEX = /* glsl */ `
  ${WORLD}
  void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`;
export const FLOOR_FRAGMENT = /* glsl */ `
  ${WORLD}
  ${NOISE}
  ${SOFA_PLACE}
  ${LIGHT}
  const vec3 BRASS = vec3(0.62, 0.40, 0.15), TEAL = vec3(0.010, 0.088, 0.092), INK = vec3(0.004, 0.022, 0.030), CREAM = vec3(0.60, 0.46, 0.28);
  // Fans in rows, each covering the foot of those behind it
  vec3 fans(vec2 p, float size) {
    vec2 q = p / size;
    float row = floor(q.y * 4.0);
    for (int k = 2; k >= 0; k--) {
      float r = row - float(k), shift = mod(r, 2.0) * 0.5;
      vec2 c = vec2(floor(q.x + shift) + 0.5 - shift, r * 0.25), d = q - c;
      float l = length(d);
      if (l < 0.5) return vec3(l, atan(d.x, d.y), 1.0 + mod(r, 3.0));
    }
    return vec3(0.5, 0.0, 1.0);
  }
  void main() {
    vec2 p = vP.xy;
    // Across the corridor from the inner wall to the outer, and along it. Both arms meet in a mitre on the diagonal.
    float m = max(p.x, p.y), s = min(p.x, p.y);
    vec3 n = vec3(0.0, 0.0, 1.0);
    vec3 colour;
    float shine = 0.0;
    float rim = min(m, 1.0 - m); // to the nearer wall
    if (m > 1.0) { // an alcove, in marble
      vec2 t = p * 6.0;
      float check = step(0.5, fract((floor(t.x) + floor(t.y)) * 0.5));
      float vein = noise(p * 14.0 + 3.0 * noise(p * 5.0));
      colour = mix(vec3(0.015, 0.02, 0.022), vec3(0.34, 0.30, 0.24), check) * (0.75 + 0.5 * vein);
      shine = 0.5;
    } else if (rim < 0.052) { // polished boards along the walls
      float grain = noise(vec2(s * 5.0, m * 160.0));
      colour = vec3(0.085, 0.030, 0.012) * (0.6 + 0.8 * grain);
      colour *= 1.0 - 0.7 * line(rim - 0.026, 0.0012);
      shine = 1.0;
    } else {
      float a = m - 0.5; // from the middle of the runner
      vec2 w = vec2(a, s);
      float in1 = rim - 0.052;
      if (in1 < 0.115) {
        // The border: a fine line, a row of lozenges between two stripes, and a fine line
        colour = INK;
        float cell = 0.0575;
        vec2 g = vec2((in1 - 0.0575) / cell, fract(s / (2.0 * cell)) * 2.0 - 1.0);
        float lozenge = abs(g.x) * 1.5 + abs(g.y) - 0.80;
        float aa = fwidth(lozenge);
        colour = mix(colour, vec3(0.30, 0.040, 0.022), clamp(0.5 - (lozenge + 0.30) / aa, 0.0, 1.0));
        colour = mix(colour, BRASS * 0.75, line(lozenge, 0.07));
        colour = mix(colour, CREAM, line(in1 - 0.013, 0.0042));
        colour = mix(colour, BRASS * 0.8, line(in1 - 0.100, 0.0050));
      } else {
        vec3 fan = fans(vec2(w.x + 0.0715, w.y), 0.143);
        colour = mix(TEAL, TEAL * 0.55, step(1.5, fan.z) * 0.8);
        colour = mix(colour, TEAL * 1.55, step(2.5, fan.z) * 0.7);
        float rays = line(fract(fan.y / 3.14159 * 11.0) - 0.5, 0.07) * smoothstep(0.20, 0.24, fan.x) * smoothstep(0.39, 0.37, fan.x);
        colour = mix(colour, BRASS * 0.45, rays * 0.6);
        colour = mix(colour, BRASS * 0.95, max(line(fan.x - 0.478, 0.021), 0.7 * line(fan.x - 0.405, 0.009)));
      }
      // Pile
      float pile = noise(p * 420.0) * 0.5 + noise(p * 170.0) * 0.5;
      colour *= 0.72 + 0.50 * pile;
      colour *= 0.90 + 0.22 * noise(p * vec2(3.0, 3.0) + 7.0);
    }
    vec3 light = lampLight(vP, n) + vec3(0.022, 0.025, 0.040);
    light *= crowd(vP);
    // The walls take their share of the sky
    light *= 0.45 + 0.55 * smoothstep(0.0, 0.09, m > 1.0 ? 0.05 : rim);
    vec3 c = colour * light;
    if (shine > 0.0) {
      vec3 eye = normalize(cameraPosition - vP), off = reflect(-eye, n);
      for (int i = 0; i < ${LAMPS}; i++) {
        vec3 to = normalize(uLamp[i].xyz - vP);
        c += WARM * uLamp[i].w * shine * 0.9 * pow(max(0.0, dot(off, to)), 90.0) * pastCorner(p, uLamp[i].xy);
      }
    }
    gl_FragColor = vec4(c, 1.0);
  }
`;

// ---- walls

export const WALL_VERTEX = /* glsl */ `
  attribute vec3 aFace;  // which way the wall faces, and which kind it is
  attribute float aAlong;
  ${WORLD}
  varying vec3 vFace;
  varying float vAlong;
  void main() { vP = position; vFace = aFace; vAlong = aAlong; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`;
export const WALL_FRAGMENT = /* glsl */ `
  ${WORLD}
  varying vec3 vFace;
  varying float vAlong;
  uniform sampler2D uNumbers;
  ${NOISE}
  ${SOFA_PLACE}
  ${LIGHT}
  const vec3 BRASS = vec3(0.70, 0.44, 0.16);
  const float HIGH = ${f(PLAN.wall)};
  float box(vec2 p, vec2 c, vec2 h) { vec2 d = abs(p - c) - h; return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0); }
  // A raised field with a sloping frame: how high it stands
  float field(float d) { return smoothstep(0.0, -0.016, d) * 0.55 - 0.5 * smoothstep(0.014, 0.0, abs(d - 0.004)); }
  // Relief, and in y what it is made of: 0 panel, 1 brass, 2 door, 3 dark gap
  vec2 relief(vec2 q) {
    float kind = vFace.z;
    float h = 0.0, what = 0.0;
    float at = 99.0;
    ${DOORS.map((d) => `if (kind * ${f(d.arm)} > 0.5) at = abs(q.x - ${f(d.at)}) < abs(at) ? q.x - ${f(d.at)} : at;`).join('\n    ')}
    if (abs(at) < ${f(DOOR.wide / 2 + 0.05)} && q.y < ${f(DOOR.high + 0.05)}) {
      vec2 d = vec2(at, q.y);
      float leaf = box(d, vec2(0.0, ${f(DOOR.high / 2 - 0.2)}), vec2(${f(DOOR.wide / 2)}, ${f(DOOR.high / 2 + 0.2)}));
      if (leaf > 0.0) return vec2(0.9 - 0.5 * smoothstep(0.03, 0.05, leaf), leaf < 0.008 ? 1.0 : 2.5);
      if (q.y < 0.012) return vec2(-1.0, 4.0);
      h = -0.6;
      h += field(box(d, vec2(0.0, 0.17), vec2(0.13, 0.10)));
      h += field(box(d, vec2(0.0, 0.53), vec2(0.13, 0.075)));
      float plate = box(d, vec2(0.0, 0.365), vec2(0.105, 0.045));
      if (plate < 0.0) return vec2(h + 0.5, 5.0);
      float knob = length(d - vec2(0.165, 0.34));
      if (knob < 0.019) return vec2(h + 1.5 * sqrt(max(0.0, 1.0 - knob * knob / 0.000361)), 1.0);
      return vec2(h, 2.0);
    }
    // Panels between doors, 0.32 wide
    float cell = fract(q.x / 0.32) - 0.5;
    vec2 c = vec2(cell * 0.32, q.y);
    h += field(box(c, vec2(0.0, 0.125), vec2(0.125, 0.065)));
    h += field(box(c, vec2(0.0, 0.47), vec2(0.125, 0.205)));
    float rail = abs(q.y - 0.232);
    if (rail < 0.011) return vec2(1.2 * sqrt(1.0 - rail * rail / 0.000121), 1.0);
    float inlay = abs(box(c, vec2(0.0, 0.47), vec2(0.100, 0.180)));
    if (inlay < 0.0028) what = 1.0;
    if (q.y < 0.035) h = 0.5;
    if (q.y > 0.735) h = 0.6;
    return vec2(h, what);
  }
  void main() {
    vec2 q = vec2(vAlong, vP.z);
    const float E = 0.0022;
    vec2 r = relief(q);
    float hx = relief(q + vec2(E, 0.0)).x - relief(q - vec2(E, 0.0)).x, hz = relief(q + vec2(0.0, E)).x - relief(q - vec2(0.0, E)).x;
    vec3 face = vec3(vFace.xy, 0.0), side = vec3(-vFace.y, vFace.x, 0.0) * (vFace.x < -0.5 ? -1.0 : 1.0);
    vec3 n = normalize(face * 1.0 - side * clamp(hx * 1.3, -1.5, 1.5) * (abs(vFace.z) > 0.5 ? 1.0 : 0.3) - vec3(0.0, 0.0, 1.0) * clamp(hz * 1.3, -1.5, 1.5));
    float grain = noise(vec2(q.x * 46.0 + 4.0 * noise(q * vec2(5.0, 3.0)), q.y * 2.6)), fine = noise(vec2(q.x * 210.0, q.y * 9.0));
    vec3 wood = mix(vec3(0.055, 0.017, 0.006), vec3(0.20, 0.072, 0.024), 0.65 * grain + 0.35 * fine);
    vec3 colour = wood;
    float shine = 0.22, metal = 0.0;
    if (r.y > 4.5) {
      // The number of the room, on brass
      float best = 99.0, row = 0.0;
      ${DOORS.map((d, i) => `if (vFace.z * ${f(d.arm)} > 0.5 && abs(q.x - ${f(d.at)}) < abs(best)) { best = (q.x - ${f(d.at)}) * ${f(-d.arm)} * -1.0; row = ${f(i)}; }`).join('\n      ')}
      vec2 uv = vec2(best / 0.21 + 0.5, (q.y - 0.32) / 0.09);
      float ink = texture2D(uNumbers, vec2(uv.x, (3.0 - row + uv.y) / 4.0)).r;
      colour = mix(BRASS * 1.15, vec3(0.012, 0.006, 0.004), ink);
      metal = 1.0 - ink;
    } else if (r.y > 3.5) colour = vec3(0.0);
    else if (r.y > 1.5) { colour = mix(vec3(0.085, 0.014, 0.007), vec3(0.26, 0.050, 0.018), 0.55 * grain + 0.45 * fine); shine = 0.6; }
    else if (r.y > 0.5) { colour = BRASS; metal = 1.0; }
    vec3 eye = normalize(cameraPosition - vP);
    vec3 c = vec3(0.0), to;
    for (int i = 0; i < ${LAMPS}; i++) {
      float w = reach(i, vP, n, 0.12, to);
      if (w <= 0.0) continue;
      if (w > 0.004) w *= pastSofa(vP, uLamp[i].xyz);
      float gleam = pow(max(0.0, dot(n, normalize(to + eye))), 46.0);
      c += WARM * w * (colour * (1.0 - 0.6 * metal) + mix(vec3(0.5), BRASS * 2.4, metal) * gleam * mix(shine, 2.2, metal));
    }
    c += colour * vec3(0.045, 0.042, 0.050) * (0.5 + 0.8 * metal);
    c *= crowd(vP) * (0.45 + 0.55 * smoothstep(0.0, 0.12, vP.z));
    // Somebody is still awake: light under the door
    if (r.y > 3.5 && r.y < 4.5) c += vec3(1.0, 0.55, 0.2) * 0.9;
    gl_FragColor = vec4(c, 1.0);
  }
`;

// ---- tops of walls, and the dark building

export const CAP_VERTEX = /* glsl */ `
  attribute float aAcross; // 0 at the corridor, 1 at the far side; −1 for a side
  ${WORLD}
  varying float vAcross;
  void main() { vP = position; vAcross = aAcross; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`;
export const CAP_FRAGMENT = /* glsl */ `
  ${WORLD}
  varying float vAcross;
  ${SOFA_PLACE}
  ${LIGHT}
  void main() {
    if (vAcross < -0.5) { gl_FragColor = vec4(vec3(0.0035, 0.0038, 0.0065) * (0.3 + 0.7 * smoothstep(0.0, 0.3, vP.z)), 1.0); return; }
    // Cut plaster, dark, with a brass strip along the corridor
    float a = fwidth(vAcross) + 1e-5;
    float strip = clamp((0.20 - vAcross) / a + 0.5, 0.0, 1.0);
    vec3 to;
    float near = 0.0;
    for (int i = 0; i < ${LAMPS}; i++) {
      vec2 d = uLamp[i].xy - vP.xy;
      near += uLamp[i].w * exp(-dot(d, d) * 5.0) * pastCorner(vP.xy, uLamp[i].xy);
    }
    vec3 c = vec3(0.012, 0.011, 0.015) * (1.0 + near);
    c = mix(c, vec3(0.72, 0.43, 0.14) * (0.16 + 0.62 * near), strip);
    gl_FragColor = vec4(c, 1.0);
  }
`;

export const ROOMS_FRAGMENT = /* glsl */ `
  ${WORLD}
  ${NOISE}
  uniform float uMoon;
  void main() {
    vec2 p = vP.xy;
    // Herringbone
    vec2 h = p * 9.0;
    vec2 i = floor(h);
    float k = mod(i.x - i.y, 4.0);
    vec2 plank = k < 2.0 ? vec2(i.x - k, i.y) : vec2(i.x, i.y - (k - 2.0));
    float tone = hash(plank + (k < 2.0 ? 0.0 : 31.0));
    float grain = noise(k < 2.0 ? h * vec2(0.9, 14.0) : h * vec2(14.0, 0.9));
    vec2 q = k < 2.0 ? vec2((fract(h.x) + k) / 2.0, fract(h.y)) : vec2(fract(h.x), (fract(h.y) + k - 2.0) / 2.0);
    vec2 lip = min(q, 1.0 - q) * (k < 2.0 ? vec2(2.0, 1.0) : vec2(1.0, 2.0));
    float seam = smoothstep(0.0, 0.05, min(lip.x, lip.y));
    vec3 wood = vec3(0.5, 0.55, 0.8) * (0.55 + 0.35 * tone + 0.3 * grain) * (0.5 + 0.5 * seam);
    // Moonlight through tall windows, one for each room
    bool inner = p.x < 0.0 && p.y < 0.0;
    vec2 at = inner ? -p : p - 1.0;
    float deep = inner ? min(at.x, at.y) : max(at.x, at.y), side = inner ? max(at.x, at.y) : -min(at.x, at.y);
    vec2 w = vec2(fract(side / 1.55 + (inner ? 0.06 : 0.33)) * 1.55 - 0.78, deep - (inner ? 0.95 : 0.72));
    w.x += w.y * 0.45;
    vec2 pane = abs(w) - vec2(0.27, 0.34);
    float pool = smoothstep(0.05, -0.05, max(pane.x, pane.y));
    pool *= smoothstep(0.0, 0.035, abs(w.x)) * smoothstep(0.0, 0.035, abs(mod(w.y + 0.34, 0.2267) - 0.1133) + 0.0) ;
    vec3 c = wood * (vec3(0.0045, 0.0052, 0.0105) + vec3(0.020, 0.034, 0.072) * pool * uMoon);
    gl_FragColor = vec4(c, 1.0);
  }
`;

// ---- the sofa

/** Its height over every place, used for the surface and for the way it faces */
const SHAPE = /* glsl */ `
  uniform float uBack;  // 1 with a back, 0 for a stool
  uniform float uCloth; // 1 while it is only a bolt of cloth
  uniform float uBase;
  const float WIDE = 0.165;  // of the back
  const float RIB = 0.098;   // of one channel in the back
  const float TUFT = 0.158;  // between buttons
  vec4 edges(vec2 p) { return texture2D(uEdge, (p - uBox.xy) * uBox.zw); }
  // To the nearest button, and the cushion between the seams
  vec2 button(vec2 p) {
    vec2 q = vec2(p.x + p.y * 1.0, p.x - p.y * 1.0) / TUFT + vec2(0.5, 0.5) - vec2(uBase, -uBase) / TUFT;
    return (fract(q + 0.5) - 0.5) * TUFT;
  }
  float cushion(vec2 p) {
    vec2 b = button(p) / TUFT; // −½ to ½, with the button at 0
    float puff = abs(sin(3.14159 * b.x) * sin(3.14159 * b.y));
    float seam = min(abs(b.x), abs(b.y));
    return 0.030 * pow(puff, 0.38) - 0.010 * exp(-dot(b, b) * 110.0) - 0.004 * exp(-seam * seam * 1500.0);
  }
  float surface(vec2 p, float soft) {
    vec4 e = edges(p);
    float back = max(e.x, 0.0), front = max(e.y, 0.0), d = min(back, front);
    float up = smoothstep(0.02, 0.62, p.y - uBase);
    // The back: a roll with channels that run over it
    float x = clamp(back / WIDE, 0.0, 1.0) * 2.0 - 1.0;
    float rib = abs(fract(e.z / RIB) - 0.5) * 2.0; // 1 in the groove
    float roll = mix(0.285, 0.375, up) - 0.088 * (1.0 - sqrt(max(0.0, 1.0 - 0.94 * x * x))) - (0.024 * pow(rib, 5.0) + 0.008 * rib * rib) * (1.0 - 20.0 * soft);
    // The seat: buttons, a smooth front, and a fold where it meets the back
    float inside = back - WIDE * uBack;
    float even = smoothstep(0.045, 0.085, front) * smoothstep(0.0, 0.05, mix(back - 0.04, inside, uBack));
    float seat = mix(0.225, 0.215, uBack) + 0.012 * (1.0 - even) + (cushion(p) - 0.008) * even - 0.022 * exp(-max(inside, 0.0) * 55.0) * uBack;
    float z = mix(seat, roll, uBack * smoothstep(0.006 + soft, -0.012 - soft, inside));
    // Piping round the front, and round the back of the back
    float pipe = front - 0.040;
    z += 0.011 * sqrt(max(0.0, 1.0 - pipe * pipe / 0.00012)) * (1.0 - uBack * smoothstep(0.02, -0.01, inside));
    float wave = p.x * 7.5 + 1.1 * sin(p.y * 3.1 + 0.6) + 0.8 * sin(p.x * 2.3);
    float cloth = 0.040 + (0.011 * sin(wave) + 0.005 * sin(wave * 2.7 + p.y * 4.0) + 0.0022 * sin(p.x * 31.0 - p.y * 17.0)) * smoothstep(0.0, 0.12, d);
    z = mix(z, cloth, uCloth);
    float r = mix(0.034, 0.008, uCloth), q = clamp(1.0 - d / r, 0.0, 1.0);
    return z - r * (1.0 - sqrt(max(0.0, 1.0 - q * q * 0.98)));
  }
`;
export const SOFA_VERTEX = /* glsl */ `
  attribute vec4 aEdge; // for the sides: which way they face, and 1 at the top or 0 at the bottom; w is 1 on a side
  ${SOFA_PLACE}
  ${SHAPE}
  varying vec3 vP;
  varying vec2 vS;
  varying vec4 vEdge;
  void main() {
    vS = position.xy;
    vEdge = aEdge;
    float top = surface(position.xy, 0.022); // the mesh is too coarse for the seams, which are drawn by shading
    vec2 h = turnBack(position.xy - uPose.xy);
    float foot = mix(0.072, 0.004, uCloth);
    vP = vec3(h, aEdge.w > 0.5 ? mix(foot, top, aEdge.z) : top);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(vP, 1.0);
  }
`;
export const SOFA_FRAGMENT = /* glsl */ `
  varying vec3 vP;
  varying vec2 vS;
  varying vec4 vEdge;
  uniform float uGlow; // the fresh cut
  uniform float uTold; // somebody tapped it
  ${NOISE}
  ${SOFA_PLACE}
  ${LIGHT}
  ${SHAPE}
  void main() {
    vec4 e = edges(vS);
    vec3 n;
    float trim = 0.0, knob = 0.0, hollow = 1.0;
    float back = max(e.x, 0.0), front = max(e.y, 0.0);
    if (vEdge.w > 0.5) {
      float rib = (fract(e.z / RIB) - 0.5) * 2.0;
      float fluted = uBack * step(e.x, e.y) * (1.0 - uCloth);
      n = vec3(vEdge.xy, 0.15) + vec3(-vEdge.y, vEdge.x, 0.0) * -pow(abs(rib), 4.0) * sign(rib) * 0.9 * fluted;
      hollow = (0.35 + 0.65 * smoothstep(0.05, 0.2, vP.z)) * (1.0 - 0.4 * fluted * pow(abs(rib), 6.0));
      trim = (1.0 - uCloth) * smoothstep(0.086, 0.083, vP.z);
    } else {
      const float E = 0.0032;
      n = vec3(surface(vS - vec2(E, 0.0), 0.0) - surface(vS + vec2(E, 0.0), 0.0), surface(vS - vec2(0.0, E), 0.0) - surface(vS + vec2(0.0, E), 0.0), 2.0 * E);
      float inside = back - WIDE * uBack;
      float seat = (1.0 - uBack * smoothstep(0.004, -0.008, inside)) * (1.0 - uCloth);
      trim = seat * smoothstep(0.0125, 0.0100, abs(front - 0.040));
      vec2 b = button(vS);
      float even = smoothstep(0.055, 0.075, front) * smoothstep(0.02, 0.04, mix(back - 0.04, inside, uBack));
      float r = length(b) / 0.0135;
      if (r < 1.0 && even > 0.5 && uCloth < 0.5) {
        knob = 1.0;
        vec2 q = vec2(b.x + b.y, b.x - b.y) * 0.7071 / 0.0135;
        n = vec3(q * 1.1, 0.8);
      }
      vec2 c = b / TUFT;
      float seam = min(abs(c.x), abs(c.y));
      hollow = 1.0 - seat * even * (0.55 * exp(-seam * seam * 500.0) + 0.35 * exp(-dot(c, c) * 60.0)) * (1.0 - knob);
      hollow *= 1.0 - 0.72 * uBack * (1.0 - uCloth) * smoothstep(-0.008, 0.0, inside) * exp(-max(inside, 0.0) * 22.0);
      float rib = abs(fract(e.z / RIB) - 0.5) * 2.0;
      hollow *= 1.0 - 0.6 * uBack * (1.0 - uCloth) * (1.0 - seat) * pow(rib, 9.0);
    }
    // The nap lies towards the front, brushed a little this way and that
    float brushed = noise(vS * 4.3 + 1.7) + 0.5 * noise(vS * vec2(21.0, 9.0) + 3.0) - 0.75;
    vec3 nap = vec3(0.35 * brushed, -0.42 + 0.25 * brushed, 0.0);
    n = normalize(vec3(turnBack(n.xy), n.z));
    nap = vec3(turnBack(nap.xy), 0.0);
    vec3 lay = normalize(n + nap);
    vec3 eye = normalize(cameraPosition - vP);
    vec3 deep = vec3(0.27, 0.006, 0.012), body = vec3(0.80, 0.045, 0.030), bloom = vec3(1.0, 0.28, 0.17);
    float facing = max(0.0, dot(n, eye));
    vec3 velvet = mix(body, deep, clamp(0.78 * facing * facing - 0.75 * brushed, 0.0, 1.0));
    float thread = 0.86 + 0.28 * noise(vS * 330.0);
    vec3 gold = vec3(0.80, 0.50, 0.17);
    vec3 c = vec3(0.0), to;
    for (int i = 0; i < ${LAMPS}; i++) {
      float w = reach(i, vP, lay, 0.25, to);
      if (w <= 0.0) continue;
      // Velvet is brightest where it is seen edge-on, and where the light meets the lie of the nap
      float rim = pow(1.0 - facing, 2.0) * 0.9 + pow(max(0.0, 1.0 - abs(dot(lay, normalize(to + eye)))), 2.0) * 1.1;
      vec3 cloth = velvet * thread + bloom * rim * 0.55;
      float gleam = pow(max(0.0, dot(n, normalize(to + eye))), 30.0);
      c += WARM * w * mix(cloth, gold * (0.35 + 1.6 * gleam), trim);
      c += WARM * w * bloom * knob * gleam * 0.8;
    }
    // What comes down from above
    vec3 sky = vec3(0.17, 0.135, 0.16) * (0.15 + 0.85 * pow(max(0.0, lay.z), 2.0));
    c += sky * mix(velvet * thread + bloom * 0.35 * pow(1.0 - facing, 2.0), gold * 0.5, trim);
    c *= hollow;
    c *= 1.0 + 0.5 * uTold;
    float cut = min(back, front);
    c += vec3(1.0, 0.62, 0.25) * uGlow * 1.5 * (vEdge.w > 0.5 ? 1.0 : exp(-cut * cut * 9000.0));
    gl_FragColor = vec4(c, 1.0);
  }
`;

// ---- lamps, brass, luggage, leaves

export const THING_VERTEX = /* glsl */ `
  attribute vec4 aColour; // w: how much like metal
  varying vec3 vP;
  varying vec3 vN;
  varying vec4 vColour;
  void main() {
    vN = normal;
    vColour = aColour;
    vP = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
export const THING_FRAGMENT = /* glsl */ `
  varying vec3 vP;
  varying vec3 vN;
  varying vec4 vColour;
  ${SOFA_PLACE}
  ${LIGHT}
  void main() {
    vec3 n = normalize(vN), eye = normalize(cameraPosition - vP), c = vec3(0.0), to;
    if (dot(n, eye) < 0.0) n = -n;
    for (int i = 0; i < ${LAMPS}; i++) {
      float w = reach(i, vP, n, 0.15, to);
      float gleam = pow(max(0.0, dot(n, normalize(to + eye))), 36.0);
      c += WARM * w * (vColour.rgb * (1.0 - 0.5 * vColour.w) + mix(vec3(0.12), vColour.rgb * 3.5, vColour.w) * gleam);
    }
    c += vColour.rgb * vec3(0.055, 0.055, 0.07) * (0.6 + 0.6 * n.z);
    gl_FragColor = vec4(c, 1.0);
  }
`;
export const GLOBE_VERTEX = /* glsl */ `
  attribute float aLit;
  varying vec3 vN;
  varying vec3 vP;
  varying float vLit;
  void main() {
    vLit = aLit;
    vN = mat3(instanceMatrix) * normal;
    vec4 w = instanceMatrix * vec4(position, 1.0);
    vP = w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;
export const GLOBE_FRAGMENT = /* glsl */ `
  varying vec3 vN;
  varying vec3 vP;
  varying float vLit;
  void main() {
    vec3 eye = normalize(cameraPosition - vP), n = normalize(vN);
    float face = max(0.0, dot(n, eye));
    vec3 lit = mix(vec3(1.0, 0.42, 0.12) * 0.9, vec3(1.0, 0.80, 0.50) * 2.0, pow(face, 1.3));
    vec3 dark = vec3(0.05, 0.05, 0.06) * (0.5 + n.z) + 0.25 * pow(max(0.0, dot(n, normalize(vec3(0.3, 0.5, 1.0)))), 60.0);
    gl_FragColor = vec4(mix(dark, lit, vLit), 1.0);
  }
`;
export const LEAF_VERTEX = /* glsl */ `
  attribute vec2 aLeaf; // along the frond, and across it from −1 to 1
  varying vec2 vLeaf;
  varying vec3 vP;
  varying vec3 vN;
  void main() { vLeaf = aLeaf; vP = position; vN = normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`;
export const LEAF_FRAGMENT = /* glsl */ `
  varying vec2 vLeaf;
  varying vec3 vP;
  varying vec3 vN;
  ${SOFA_PLACE}
  ${LIGHT}
  void main() {
    float a = abs(vLeaf.y), l = vLeaf.x;
    float cell = fract(l * 15.0 - a * 0.9) - 0.5;
    float blade = 0.36 * sqrt(max(0.0, 1.0 - a * a)) - abs(cell);
    if (blade < 0.0 && a > 0.07) discard;
    vec3 n = normalize(vN), eye = normalize(cameraPosition - vP), to, c = vec3(0.0);
    if (dot(n, eye) < 0.0) n = -n;
    n = normalize(n + vec3(0.0, 0.0, cell * 0.8));
    vec3 green = mix(vec3(0.006, 0.035, 0.012), vec3(0.085, 0.25, 0.045), l) * (0.7 + 0.5 * smoothstep(0.0, 0.3, blade));
    for (int i = 0; i < ${LAMPS}; i++) {
      float w = reach(i, vP, n, 0.6, to);
      c += WARM * w * (green * 1.5 + 0.20 * pow(max(0.0, dot(n, normalize(to + eye))), 24.0));
    }
    c += green * vec3(0.05, 0.06, 0.09);
    gl_FragColor = vec4(c, 1.0);
  }
`;

// ---- threads of light: where the walls have been

export const THREAD_VERTEX = /* glsl */ `
  attribute vec4 aThread; // along from −1 to 1, across from −1 to 1, when it was there, and which kind
  attribute vec2 aSide;
  uniform vec4 uPose;
  uniform float uPixel; // the size of a pixel on the floor
  varying vec4 vThread;
  varying float vWide;
  void main() {
    vThread = aThread;
    float w = max(0.0016, uPixel * 0.75);
    vWide = 0.0016 / w;
    vec2 p = position.xy + aSide * aThread.y * w * 1.5 - uPose.xy;
    vec2 h = vec2(uPose.z * p.x + uPose.w * p.y, -uPose.w * p.x + uPose.z * p.y);
    gl_Position = projectionMatrix * viewMatrix * vec4(h, position.z, 1.0);
  }
`;
export const THREAD_FRAGMENT = /* glsl */ `
  varying vec4 vThread;
  varying float vWide;
  uniform float uShare;
  uniform float uSeen;
  void main() {
    if (vThread.z > uShare + 0.001) discard;
    float age = uShare - vThread.z;
    float end = 1.0 - vThread.x * vThread.x;
    float a = (1.0 - abs(vThread.y)) * end * (0.25 + 1.6 * exp(-age * 24.0)) * uSeen * (0.4 + 0.6 * vWide);
    gl_FragColor = vec4(mix(vec3(1.0, 0.52, 0.16), vec3(0.45, 0.85, 0.80), vThread.w) * a * 1.25, 1.0);
  }
`;
