import { BOX } from './waterShaders';

/** Points round each sheet, points from its middle to its rim, and how many sheets lie side by side in the picture */
export const AROUND = 512;
export const OUT = 192;
export const SIDE = 4;
const SIZES = `const int AROUND = ${AROUND}, OUT = ${OUT}, SIDE = ${SIDE};`;

/** Carry every point of the dye with the water */
export const DRIFT_FRAGMENT = /* glsl */ `${BOX}
  uniform sampler2D uFlow;
  uniform sampler2D uPlace;
  uniform float uDt;
  uniform float uInBox; // 1 when the water in the box is being worked out, 0 while there are only ideal rings
  uniform vec4 uRing[2]; // x, radius, circulation, core
  out vec4 outColor;
  // The flow of an ideal ring round the x axis, with elliptic integrals (ringFlow in lib/navier-stokes/rings.ts)
  vec3 ringFlow(vec4 ring, vec3 p) {
    float along = p.x - ring.x;
    float o = length(p.yz);
    float d = along * along + o * o + ring.y * ring.y + ring.w * ring.w;
    float b = 2.0 * o * ring.y;
    float m = 2.0 * b / (d + b);
    float x = 1.0, y = sqrt(1.0 - m), c2 = 0.5 * m, power = 0.5;
    for (int i = 0; i < 5; i++) {
      float c = 0.5 * (x - y);
      float g = sqrt(x * y);
      x = 0.5 * (x + y);
      y = g;
      power *= 2.0;
      c2 += power * c * c;
    }
    float k = 1.5707963 / x;
    float e = k * (1.0 - c2);
    float root = sqrt(d + b);
    float plain = 4.0 * e / ((d - b) * root);
    float leaning = b < 0.02 * d ? 4.712389 * b / (d * d * sqrt(d)) : (d * plain - 4.0 * k / root) / b;
    float scale = ring.z * ring.y / 12.566371;
    return scale * vec3(ring.y * plain - o * leaning, along * leaning * p.yz / max(o, 1e-5));
  }
  vec3 flow(vec3 p) {
    if (uInBox > 0.5) {
      vec3 edge = vec3(uCells) * uCell * vec3(uMirror ? 1.0 : 0.5, 0.5, 0.5) - abs(p);
      if (min(edge.x, min(edge.y, edge.z)) <= 0.0) return vec3(0.0);
      return between(uFlow, toCell(p));
    }
    return (uRing[0].z == 0.0 ? vec3(0.0) : ringFlow(uRing[0], p)) + (uRing[1].z == 0.0 ? vec3(0.0) : ringFlow(uRing[1], p));
  }
  void main() {
    vec4 here = texelFetch(uPlace, ivec2(gl_FragCoord.xy), 0);
    vec3 mid = here.xyz + 0.5 * uDt * flow(here.xyz);
    outColor = vec4(here.xyz + uDt * flow(mid), here.w);
  }
`;

/**
 * Lay one body of dye in the water. Its first sheets are tubes, one inside another, round the core of the ring:
 * they turn with it and keep their shape. Then come thin discs, which the ring winds round the tubes and draws
 * out into the web of the crown. The last is a skirt outside the ring, most of which it leaves behind as a wisp.
 */
export const PUFF_FRAGMENT = /* glsl */ `
  precision highp float;
  precision highp int;
  ${SIZES}
  uniform highp sampler2D uPlace;
  uniform int uBody;
  uniform int uSheets; // in each body
  uniform int uTubes; // how many of them are tubes
  uniform bool uSkirt;
  uniform vec3 uCentre;
  uniform vec3 uAxis;
  uniform vec3 uSide;
  uniform vec3 uOther;
  uniform vec3 uSize; // radius, depth, and how wide the widest tube is
  uniform float uTube; // how dense the tubes are
  uniform float uHeart; // more dye in the middle, which will become the web
  out vec4 outColor;
  float rough(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  // Uneven dye, the same after a whole turn
  float cloudy(vec2 p, float turn) {
    vec2 i = floor(p), f = p - i;
    f = f * f * (3.0 - 2.0 * f);
    float l = mod(i.y, turn), m = mod(i.y + 1.0, turn);
    return mix(mix(rough(vec2(i.x, l)), rough(vec2(i.x + 1.0, l)), f.x), mix(rough(vec2(i.x, m)), rough(vec2(i.x + 1.0, m)), f.x), f.y);
  }
  void main() {
    ivec2 here = ivec2(gl_FragCoord.xy);
    ivec2 tile = here / ivec2(AROUND, OUT);
    int sheet = tile.y * SIDE + tile.x;
    if (sheet / uSheets != uBody) { outColor = texelFetch(uPlace, here, 0); return; }
    int own = sheet % uSheets;
    float n = float(sheet);
    vec2 mark = vec2(here - tile * ivec2(AROUND, OUT));
    float q = mark.y / float(OUT - 1);
    float turn = mark.x / float(AROUND);
    vec3 away = cos(6.2831853 * turn) * uSide + sin(6.2831853 * turn) * uOther;
    float step_ = 6.2831853 / float(AROUND) / float(OUT - 1);
    if (own < uTubes) {
      float wide = uSize.z * (float(own) + 0.8) / (float(uTubes) - 0.2) * (0.92 + 0.16 * cloudy(vec2(3.0 * n, turn * 24.0), 24.0));
      float round_ = 6.2831853 * q;
      float r = uSize.x + wide * cos(round_);
      float streak = 0.55 + 0.9 * cloudy(vec2(7.0 * n, turn * 90.0), 90.0);
      outColor = vec4(uCentre + r * away + wide * sin(round_) * uAxis, uTube * streak * r * step_ * 6.2831853 * wide);
      return;
    }
    int flat_ = uSheets - uTubes - (uSkirt ? 1 : 0);
    bool skirt = own - uTubes >= flat_;
    float t = flat_ > 1 ? 2.0 * float(own - uTubes) / float(flat_ - 1) - 1.0 : 0.0;
    float from = skirt ? 0.9 * uSize.x : 0.0;
    float reach = (skirt ? 1.45 : 0.9) * uSize.x;
    float r = mix(from, reach, q);
    float bump = cloudy(vec2(q * 5.0 + 9.0 * n, turn * 14.0), 14.0) - 0.5;
    float along = skirt ? uSize.y * (-0.9 - 0.5 * q + 0.3 * bump) : uSize.y * (0.2 * t - 0.35 * q * q + 0.1 * bump);
    vec3 p = uCentre + along * uAxis + r * away;
    // The volume of dye that goes with each point: how thick it is, times the area it stands for
    float edge = 1.0 - pow(max(0.0, (q - 0.9) / 0.1), 2.0);
    float streak = 0.45 + 1.1 * cloudy(vec2(q * 23.0 + 5.0 * n, turn * 48.0), 48.0) * (0.5 + cloudy(vec2(q * 70.0 + n, turn * 9.0), 9.0));
    if (skirt) { edge *= smoothstep(0.0, 0.15, q); streak *= 1.6 * smoothstep(0.35, 0.75, cloudy(vec2(n, turn * 11.0), 11.0)); }
    float heart = skirt ? 1.0 : 1.0 + uHeart * exp(-14.0 * q * q);
    outColor = vec4(p, edge * streak * heart * r * (reach - from) * step_);
  }
`;

/**
 * A sheet of dye as it is stretched and folded. Water keeps its volume, so a piece of the sheet with area A is
 * V/A thick, and a look through it at an angle passes V / (A cos) of dye. Optical depths add in any order.
 */
export const SHEET_VERTEX = /* glsl */ `
  precision highp float;
  precision highp int;
  uniform highp sampler2D uPlace;
  uniform vec2 uInk[24]; // how much crimson and how much blue is in each sheet
  out vec3 vArea;
  out vec3 vLook;
  out vec2 vInk;
  ${SIZES}
  vec4 point(int i, int j) {
    ivec2 corner = ivec2(gl_InstanceID % SIDE, gl_InstanceID / SIDE) * ivec2(AROUND, OUT);
    return texelFetch(uPlace, corner + ivec2((i + AROUND) % AROUND, clamp(j, 0, OUT - 1)), 0);
  }
  void main() {
    vInk = uInk[gl_InstanceID];
    if (vInk.x + vInk.y <= 0.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
    int i = gl_VertexID % AROUND, j = gl_VertexID / AROUND;
    vec4 p = point(i, j);
    vec3 round_ = 0.5 * (point(i + 1, j).xyz - point(i - 1, j).xyz);
    vec3 out_ = (point(i, j + 1).xyz - point(i, j - 1).xyz) / (j == 0 || j == OUT - 1 ? 1.0 : 2.0);
    vArea = cross(round_, out_);
    vec4 world = modelMatrix * vec4(p.xyz, 1.0);
    vLook = world.xyz - cameraPosition;
    vInk *= p.w;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

export const SHEET_FRAGMENT = /* glsl */ `
  precision highp float;
  uniform vec3 uSun;
  uniform float uMiddle; // how far away the middle of the picture is
  uniform bool uCrown; // the dye lies about the plane x = 0
  in vec3 vArea;
  in vec3 vLook;
  in vec2 vInk;
  layout(location = 0) out vec4 outDepth; // crimson, blue, and both again with the front counting most
  layout(location = 1) out vec4 outLight; // the light on those two
  void main() {
    float away = length(vLook);
    vec3 look = vLook / away;
    float area = max(length(vArea), 1e-9);
    vec3 n = vArea / area;
    float slant = abs(dot(n, look));
    vec2 ink = clamp(vInk / (area * max(slant, 0.06)), 0.0, 3.0);
    // How far behind the meeting plane, or behind the middle, along this look
    float behind = uCrown ? (cameraPosition.x + vLook.x) / (look.x + (look.x < 0.0 ? -0.05 : 0.05)) : 0.5 * (away - uMiddle);
    vec2 front = ink * exp(clamp(-6.0 * behind, -8.0, 8.0));
    float facing = dot(n, uSun) * -sign(dot(n, look));
    float shine = pow(max(0.0, 1.0 - slant), 3.0);
    float light = 0.16 + 0.95 * smoothstep(-0.75, 1.0, facing) + 0.25 * shine;
    outDepth = vec4(ink, front);
    outLight = vec4(front * light, 0.0, 0.0);
  }
`;

/** Light comes through the water from behind. Dye takes its colours out of it, and gives back a little of its own. */
export const WATER_VERTEX = /* glsl */ `
  uniform float uAspect;
  out vec2 vScreen;
  void main() {
    vScreen = vec2(position.x * uAspect, position.y);
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;
const ROOM = /* glsl */ `
    // ---- the tank: a lamp behind the far wall, the floor, the glass corners and the surface from below
    vec2 from = (s - vec2(0.0, -0.10)) / vec2(0.50 + 0.72 * uAspect, 1.12);
    float far = dot(from, from);
    float lamp = exp(-2.0 * pow(far, 1.2));
    vec3 water = mix(mix(vec3(0.010, 0.030, 0.070), vec3(0.20, 0.52, 0.86), sqrt(lamp)), vec3(1.04, 1.07, 1.06), lamp * sqrt(lamp));
    vec2 wall = s + uPan;
    float across = s.x + 0.35 * s.y;
    float shafts = sin(across * 5.0 + 0.11 * uClock) * sin(across * 8.3 - 0.07 * uClock + 1.0) + 0.5 * sin(across * 17.0 + 0.13 * uClock);
    water *= 1.0 + 0.05 * shafts * smoothstep(-0.9, 0.9, s.y);
    water *= 1.0 + 0.10 * (net(wall * 3.2, 0.35 * uClock) - 0.2);
    // The floor
    float foot = -0.60 + 0.25 * uPan.y;
    float below = foot - s.y;
    if (below > 0.0) {
      float deep = 0.34 / (below + 0.13);
      vec2 on = vec2((s.x + uPan.x) * deep * 1.5, deep * 2.6);
      float gleam = net(on * 2.2, 0.5 * uClock);
      water = water * 0.55 * vec3(0.72, 0.86, 1.0) + vec3(0.34, 0.50, 0.60) * gleam * lamp * exp(-2.5 * below);
      water *= mix(1.0, 0.10, smoothstep(0.0, 0.40, below));
    }
    water *= 1.0 - 0.30 * exp(-abs(below) * 130.0);
    // The far corners, where the side walls begin
    float corner = min(1.34, 0.93 * uAspect);
    float beyond = abs(s.x + 0.4 * uPan.x) - corner;
    water *= mix(vec3(1.0), vec3(0.50, 0.66, 0.78), smoothstep(-0.004, 0.006, beyond));
    water += vec3(0.30, 0.42, 0.46) * lamp * exp(-abs(beyond - 0.012) * 260.0);
    // The surface from below is a dark mirror with a few gleams
    float top = 0.50 + 0.25 * uPan.y + 0.006 * sin(9.0 * s.x + 0.6 * uClock) + 0.004 * sin(23.0 * s.x - 0.8 * uClock);
    float above = s.y - top;
    water *= mix(vec3(1.0), vec3(0.16, 0.24, 0.34), smoothstep(-0.55, 0.05, above));
    if (above > 0.0) {
      float deep = 0.30 / (above + 0.10);
      float ripple = sin(deep * 26.0 + 3.0 * sin(s.x * deep * 2.2 + 0.4 * uClock) + 0.7 * uClock) * sin(s.x * deep * 5.0 - 0.3 * uClock);
      water = water * (0.66 + 0.10 * ripple) * mix(1.0, 0.16, smoothstep(0.0, 0.42, above));
    }
    water += vec3(0.25, 0.42, 0.55) * exp(-abs(above) * 240.0) * (0.35 + 0.35 * sin(5.0 * s.x + 0.5 * uClock)) * exp(-0.6 * s.x * s.x);
    water += vec3(0.55, 0.62, 0.62) * (motes(s + 0.6 * uPan, 7.0, uClock) + motes(s + 1.1 * uPan + 4.0, 12.0, uClock)) * lamp;
`;
export const WATER_FRAGMENT = /* glsl */ `
  precision highp float;
  uniform sampler2D uDepth;
  uniform sampler2D uLight;
  uniform float uAspect;
  uniform float uClock;
  uniform float uThick; // how strong the dye is
  uniform vec2 uPan; // how far we have turned, which moves the far wall a little
  uniform mat4 uCamera;
  uniform vec3 uLens; // the tangent of half the view, how far down the middle of the picture is, and how far away is sharp
  uniform float uBlur; // 0 when all of it is sharp
  in vec2 vScreen;
  out vec4 outColor;
  float rough(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  // Light that a rippled surface gathers into a net of lines
  float net(vec2 p, float t) {
    p = mod(p, 6.2831853) - 250.0;
    vec2 i = p;
    float sum = 0.0;
    for (int n = 1; n < 5; n++) {
      float u = t * (1.0 - 3.5 / float(n));
      i = p + vec2(cos(u - i.x) + sin(u + i.y), sin(u - i.y) + cos(u + i.x));
      sum += 1.0 / length(0.005 * p / vec2(sin(i.x + u), cos(i.y + u)));
    }
    return min(1.0, pow(abs(1.17 - pow(0.25 * sum, 1.4)), 8.0));
  }
  float motes(vec2 s, float scale, float drift) {
    vec2 p = s * scale + vec2(0.06 * drift, -0.035 * drift);
    vec2 cell = floor(p);
    float chance = rough(cell);
    vec2 at = vec2(rough(cell + 3.1), rough(cell + 7.7)) * 0.7 + 0.15;
    at += 0.1 * vec2(sin(0.3 * drift + 40.0 * chance), cos(0.23 * drift + 60.0 * chance));
    return step(0.62, chance) * smoothstep(0.055, 0.0, length(p - cell - at)) * (chance - 0.5);
  }
  vec2 lift(vec2 at, float level) { return log(1.0 + 4.0 * uThick * textureLod(uDepth, at, level).xy); }
  void main() {
    vec2 s = vScreen;
    ${ROOM}
    // ---- the dye, softer where it is not as far away as the sharp part
    vec2 uv = gl_FragCoord.xy / vec2(textureSize(uDepth, 0));
    float soft = 0.0;
    if (uBlur > 0.0) {
      vec3 look = mat3(uCamera) * normalize(vec3(s.x * uLens.x, (s.y + uLens.y) * uLens.x, -1.0));
      float away = -uCamera[3].x / (abs(look.x) < 0.02 ? 0.02 : look.x);
      if (away < 0.0 || away > 60.0) away = 60.0;
      soft = uBlur * max(0.0, abs(1.0 - uLens.z / away) - 0.07) * float(textureSize(uDepth, 0).y);
    }
    vec4 d = vec4(0.0);
    vec2 l = vec2(0.0);
    if (soft < 0.7) { d = texelFetch(uDepth, ivec2(gl_FragCoord.xy), 0); l = texelFetch(uLight, ivec2(gl_FragCoord.xy), 0).xy; }
    else {
      float level = log2(max(1.0, 0.62 * soft));
      vec2 spread = soft / vec2(textureSize(uDepth, 0));
      for (int i = 0; i < 8; i++) {
        vec2 o = sqrt((float(i) + 0.5) / 8.0) * vec2(cos(2.4 * float(i)), sin(2.4 * float(i))) * spread;
        d += textureLod(uDepth, uv + o, level) / 8.0;
        l += textureLod(uLight, uv + o, level).xy / 8.0;
      }
    }
    vec2 ink = d.xy * uThick;
    // The sheets have their own light, and the billows they make have light and shade by how thick they are
    vec2 px = 1.0 / vec2(textureSize(uDepth, 0));
    float rows = float(textureSize(uDepth, 0).y);
    vec2 light = 0.5 * l / max(d.zw, 1e-6);
    for (int k = 0; k < 2; k++) {
      float wide = (k == 0 ? 0.013 : 0.0035) * rows + 0.5 * soft;
      float level = log2(max(1.0, wide));
      vec2 over = lift(uv + vec2(-0.55, 0.83) * wide * px, level), under = lift(uv - vec2(-0.55, 0.83) * wide * px, level);
      vec2 slope = (under - over) * (k == 0 ? 1.0 : 0.8);
      light += (k == 0 ? 0.42 : 0.26) * slope / sqrt(1.0 + slope * slope);
    }
    light = clamp(light + 0.12, 0.0, 1.15);
    // Each colour hides what is behind it as it thickens, and thin dye only tints
    vec2 cover = 1.0 - exp(-vec2(1.5, 1.35) * ink);
    vec2 solid = cover * cover * 0.96;
    vec3 redThrough = exp(-vec3(0.05, 2.1, 1.55) * ink.x), blueThrough = exp(-vec3(2.3, 1.25, 0.10) * ink.y);
    float lit = 0.30 + 0.70 * clamp(dot(water, vec3(0.36)), 0.0, 1.0);
    vec3 red = mix(vec3(0.33, 0.002, 0.014), vec3(1.0, 0.030, 0.055), light.x) * lit * 0.9;
    vec3 blue = mix(vec3(0.004, 0.010, 0.17), vec3(0.030, 0.120, 1.0), light.y) * lit * 0.9;
    vec3 redFirst = mix(mix(water * blueThrough, blue, solid.y) * redThrough, red, solid.x);
    vec3 blueFirst = mix(mix(water * redThrough, red, solid.x) * blueThrough, blue, solid.y);
    float which = smoothstep(0.25, 0.75, d.z / max(d.z + d.w, 1e-6));
    outColor = vec4(mix(blueFirst, redFirst, which), 1.0);
  }
`;
