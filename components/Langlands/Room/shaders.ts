import { END, QUAY } from './place';
import { SHEET } from './shapes';

const f = (x: number) => x.toFixed(4);

/** The night, seen in any direction. The water asks it too. */
const NIGHT = /* glsl */ `
  uniform sampler2D uNoise;
  uniform vec3 uMoon;
  uniform float uTime;
  float cloud(vec2 p) {
    float a = texture2D(uNoise, p * 0.021 + uTime * 0.00022).r, b = texture2D(uNoise, p * vec2(0.055, 0.08) - uTime * 0.0003).r, c = texture2D(uNoise, p * 0.23).r;
    return a * 0.62 + b * 0.28 + c * 0.10;
  }
  /** Air near the ground, where distant things go */
  vec3 air(vec3 d) {
    float m = max(0.0, dot(normalize(d.xz), normalize(uMoon.xz)));
    return mix(vec3(0.011, 0.028, 0.068), vec3(0.050, 0.062, 0.108), pow(m, 5.0));
  }
  /** The moon is soft when rough water shows it */
  vec3 night(vec3 d, float rough) {
    float up = max(d.y, 0.0);
    vec3 c = mix(air(d), vec3(0.0035, 0.0085, 0.028), 1.0 - exp(-up * 6.5));
    vec2 sheet = d.xz / (up + 0.10);
    float near = dot(d, uMoon), thick = smoothstep(0.40, 0.72, cloud(sheet * 2.0)), veil = smoothstep(0.30, 0.66, cloud(sheet * 1.3 + 9.0));
    float halo = exp((near - 1.0) * 60.0) * 0.050 + exp((near - 1.0) * 1700.0) * 0.30;
    float band = smoothstep(0.01, 0.10, up) ;
    c += vec3(0.95, 0.86, 0.74) * halo * (0.35 + 0.9 * veil) * (1.0 - 0.35 * thick);
    c = mix(c, c * 0.45 + vec3(0.006, 0.010, 0.024) + vec3(0.046, 0.050, 0.072) * exp((near - 1.0) * 14.0), thick * 0.7 * band);
    float disc = smoothstep(0.99993 - rough * 0.0011, 0.999942 + rough * 0.00003, near) * (1.0 - 0.78 * rough), sea = 0.72 + 0.28 * texture2D(uNoise, (d.xy - uMoon.xy) * 9.0 + 0.3).r;
    c += vec3(1.0, 0.91, 0.78) * disc * sea * (1.6 - 0.30 * thick * veil);
    // A few stars, where no cloud is
    vec3 g = d * 150.0, cell = floor(g);
    float h = fract(sin(dot(cell, vec3(12.99, 78.23, 37.72))) * 43758.5453);
    float star = step(0.9935, h) * smoothstep(0.42, 0.0, length(fract(g) - 0.5));
    c += vec3(0.75, 0.85, 1.0) * star * (h - 0.9935) * 150.0 * (1.0 - thick) * smoothstep(0.10, 0.35, up) * (1.0 - halo * 2.0);
    // Hills beyond the bay
    vec2 dir = normalize(d.xz);
    float ridge = 0.014 + 0.052 * texture2D(uNoise, dir * 0.19 + 0.37).r + 0.008 * texture2D(uNoise, dir * 1.7).r;
    float far = smoothstep(ridge, ridge - 0.0022, d.y);
    vec3 land = mix(vec3(0.0065, 0.010, 0.021), air(d) * 0.75, 0.38 + 0.4 * smoothstep(ridge, 0.0, d.y));
    return mix(c, land, far);
  }
`;

export const SKY_VERTEX = /* glsl */ `
  varying vec3 vWay;
  uniform mat4 uUnproject;
  void main() { vec4 p = uUnproject * vec4(position.xy, 1.0, 1.0); vWay = p.xyz / p.w - cameraPosition; gl_Position = vec4(position.xy, 1.0, 1.0); }
`;
export const SKY_FRAGMENT = /* glsl */ `
  ${NIGHT}
  varying vec3 vWay;
  void main() { gl_FragColor = vec4(night(normalize(vWay), 0.0), 1.0); }
`;

/** Heights are looked up for each tower: above, below, and how much each of the two is lit */
const STATE = /* glsl */ `
  uniform sampler2D uState;
  vec4 stateOf(float i) { int k = int(i + 0.5); return texelFetch(uState, ivec2(k % 64, k / 64), 0); }
`;
const HAZE = /* glsl */ `
  /** Mist lies on the water, thick below and thin above, so that each headland stands out against the one behind it. The lit town warms it. */
  vec3 distant(vec3 c, vec3 P) {
    vec3 way = P - cameraPosition;
    float far = length(way), a = max(cameraPosition.y, 0.0) / 5.5, b = max(P.y, 0.0) / 5.5, d = b - a;
    float thick = abs(d) < 0.02 ? exp(-a) : (exp(-a) - exp(-b)) / d;
    float drift = texture2D(uNoise, P.xz * 0.011 + vec2(uTime * 0.0011, P.y * 0.012)).r;
    vec3 mist = air(way / far) * 0.95 + vec3(0.105, 0.056, 0.026) * exp(-b * 0.75) + vec3(0.010, 0.010, 0.016);
    return mix(c, mist, 1.0 - exp(-far * (0.0011 + 0.0085 * thick * (0.25 + 1.3 * drift * drift * 2.0))));
  }
`;
const LOTS = /* glsl */ `
  float lot(vec3 p) { p = fract(p * vec3(0.1031, 0.1130, 0.0973)); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
`;
/** A window with an arch: below zero inside. Pointed or round. */
const ARCH = /* glsl */ `
  float arch(vec2 p, float w, float low, float top, float pointed) {
    p.x = abs(p.x);
    float head = mix(length(vec2(p.x, p.y - top)) - w, length(vec2(p.x + w, p.y - top)) - 2.0 * w, pointed);
    return max(p.y < top ? p.x - w : head, low - p.y);
  }
  float edge(float d, float soft) { return 1.0 - smoothstep(-soft, soft, d); }
`;

/** The same towers stand above (warm stone) and hang below (ice blue glass). Each side asks for its own height. */
export const TOWER_VERTEX = /* glsl */ `
  ${STATE}
  attribute vec2 aAt;
  attribute vec2 aRise;
  attribute vec4 aFace;
  attribute vec3 aStorey; // where this part begins and ends, and its half width
  attribute vec4 aSpot; // where it stands, and which way it looks
  attribute vec4 aMake; // half width, which tower, height of its cap, lot
  varying vec3 vP;
  varying vec3 vN;
  varying vec3 vT;
  varying vec3 vFace;   // across the face, half the face, height above the foot
  varying vec4 vWall;   // where the wall ends, where the whole ends, half width, height under the eaves
  varying vec2 vOwn;    // lot, lit
  varying vec4 vStorey; // height above the floor of this storey, height of the storey, and where the axis of the tower stands
  flat varying ivec3 vId; // kind, side, number
  void main() {
    vec4 state = stateOf(aMake.y);
    #ifdef BELOW
      float top = state.y, lit = state.w, LEAST = 0.004;
    #else
      float top = state.x, lit = state.z, LEAST = -1.0;
    #endif
    float half_ = aMake.x, cap = aMake.z * half_, whole = top - ${f(QUAY)};
    if (whole < 0.03 || lit < LEAST) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
    float small = min(1.0, 0.5 * whole / cap), wall = whole - cap * small;
    float y = aRise.x * wall + aRise.y * half_ * small;
    vec2 e = aSpot.zw, o = vec2(-e.y, e.x), at = aAt * half_;
    vec3 P = vec3(aSpot.x + e.x * at.x + o.x * at.y, ${f(QUAY)} + y, aSpot.y + e.y * at.x + o.y * at.y);
    vN = vec3(e.x * normal.x + o.x * normal.z, normal.y, e.y * normal.x + o.y * normal.z);
    vT = normalize(vec3(-vN.z, 0.0, vN.x));
    vFace = vec3(aFace.x * half_, aFace.y * half_, y);
    // Which way x runs across the face
    vec2 t = vec2(-normal.z, normal.x);
    vWall = vec4(wall, whole, half_, aRise.y * half_ * small);
    vOwn = vec2(aMake.w, lit);
    vStorey = vec4(vec2(aRise.y - aStorey.x, aStorey.y - aStorey.x) * half_ * small, aSpot.xy);
    vId = ivec3(int(aFace.z + 0.5), int(aFace.w + 0.5), int(aMake.y + 0.5));
    #ifdef BELOW
      P.y = -P.y;
      vN.y = -vN.y;
    #endif
    vP = P;
    gl_Position = projectionMatrix * viewMatrix * vec4(P, 1.0);
  }
`;

const FACADE = /* glsl */ `
  varying vec3 vP;
  varying vec3 vN;
  varying vec3 vT;
  varying vec3 vFace;
  varying vec4 vWall;
  varying vec2 vOwn;
  varying vec4 vStorey;
  flat varying ivec3 vId;
  uniform int uPick;

  struct Pane { float front; float back; float near; float lit; vec2 at; float warm; float fine; float cell; float pitch; float row; };
  /** The window of this place on a wall, or the arch of an open storey. What lies behind is set back, so from the side one sees the thickness of the stone. */
  Pane pane(vec3 V, vec3 N) {
    Pane w;
    float seed = vOwn.x * 97.0, n, cell, wide, low, rise_, k, pointed = step(0.45, fract(seed * 1.9)), deep;
    vec2 p;
    bool open = vId.x == 1 || vId.x == 6;
    w.row = 9.0;
    if (open) {
      float h = max(vStorey.y, 0.05);
      n = max(1.0, floor(1.84 * vFace.y / (0.56 * h) + 0.5));
      cell = 1.84 * vFace.y / n;
      wide = min(cell * 0.34, h * 0.30);
      w.pitch = h;
      k = vId.x == 1 ? 50.0 : 90.0;
      low = vId.x == 1 ? -0.34 * h : -0.5 * h;
      rise_ = 0.38 * h - wide * mix(1.0, 1.73, pointed);
      deep = vId.x == 1 ? 0.24 : 0.34;
      p.y = clamp(vStorey.x, 0.0, h) - 0.5 * h;
    } else {
      w.pitch = mix(0.56, 0.74, fract(seed * 3.7));
      n = max(1.0, floor(1.78 * vFace.y / mix(0.36, 0.50, fract(seed * 7.3)) + 0.5));
      cell = 1.78 * vFace.y / n;
      wide = min(cell * 0.25, 0.115);
      low = -w.pitch * 0.25;
      rise_ = w.pitch * 0.13;
      deep = 0.085;
      w.row = (vWall.x - vFace.z) / w.pitch;
      k = floor(w.row);
      p.y = (0.5 - fract(w.row)) * w.pitch;
    }
    float col = clamp(floor(vFace.x / cell + 0.5 * n), 0.0, n - 1.0);
    p.x = vFace.x - (col + 0.5 - 0.5 * n) * cell;
    w.cell = abs(p.x) / cell;
    w.front = arch(p, wide, low, rise_, pointed);
    vec2 slide = vec2(dot(V, vT), V.y) / max(0.20, -dot(V, N)) * deep;
    #ifdef BELOW
      slide.y = -slide.y;
    #endif
    w.back = arch(p + slide, wide * 0.96, low, rise_, pointed);
    w.near = max(0.0, w.front) / 0.5;
    w.at = (p + slide) / vec2(wide, rise_ - low);
    float own = lot(vec3(float(vId.z) + 0.5, k * 7.0 + col, float(vId.y) * 3.0 + 1.0));
    // Floors differ, and so do towers: here everyone is at home, there hardly anyone
    float floor_ = lot(vec3(float(vId.z) + 0.5, k + 3.0, 5.0));
    w.lit = open ? 1.0 : step(own, 0.08 + 0.58 * floor_ * (0.5 + fract(seed * 5.1)));
    bool none = !open && (w.row < 0.3 || (k > 3.0 && floor_ < 0.10));
    if (none) { w.front = w.back = 1.0; w.near = 9.0; w.lit = 0.0; }
    w.warm = fract(own * 17.3);
    // Pixels to a window: too few to draw it means none is drawn, only the light of them all
    w.fine = max(fwidth(vFace.x), fwidth(vFace.z)) / min(cell, w.pitch);
    return w;
  }
`;

export const STONE_FRAGMENT = /* glsl */ `
  ${NIGHT}
  ${HAZE}
  ${LOTS}
  ${ARCH}
  ${FACADE}
  void main() {
    vec3 V = normalize(vP - cameraPosition), N = normalize(vN);
    if (dot(V, N) > 0.0) N = -N;
    float seed = vOwn.x, lit = vOwn.y;
    // Courses of stone, weathered: no two blocks of one tone, and dark streaks where the rain runs off the ledges
    vec2 on = vec2(vFace.x + float(vId.y) * 3.1 + seed * 40.0, vFace.z);
    float fine = length(fwidth(on)), close_ = 1.0 - smoothstep(0.02, 0.09, fine);
    float course = on.y / 0.105, shift = on.x / 0.24 + 0.5 * mod(floor(course), 2.0);
    vec2 in_ = abs(fract(vec2(shift, course)) - 0.5);
    float joint = max(smoothstep(0.44, 0.5, in_.x), smoothstep(0.38, 0.5, in_.y)) * close_;
    float block = lot(vec3(floor(shift), floor(course), float(vId.z)));
    float worn = texture2D(uNoise, on * 0.13).r, grit = texture2D(uNoise, on * 0.9).r, streak = texture2D(uNoise, vec2(on.x * 0.55, on.y * 0.035)).r;
    vec3 stone = seed < 0.34 ? vec3(0.40, 0.345, 0.275) : seed < 0.74 ? vec3(0.36, 0.345, 0.32) : vec3(0.33, 0.245, 0.20);
    stone *= (0.30 + 0.85 * worn + 0.55 * smoothstep(0.30, 0.62, streak)) * (1.0 + (0.42 * (block - 0.5) + 0.40 * (grit - 0.5)) * close_) * (1.0 - 0.42 * joint);

    // On the finest tips the height may be read from just beside the triangle, so it is kept within bounds
    float high = clamp(vFace.z, 0.0, vWall.y), rest = vWall.y - high, eaves = max(vWall.w, 0.0);
    vec3 warm = vec3(1.0, 0.56, 0.24);
    // The quay lamps light the foot of each tower, and the moon its shoulder
    vec3 toMoon = normalize(uMoon + vec3(0.0, 0.25, 0.0));
    vec3 light = vec3(0.030, 0.044, 0.082) * (0.6 + 0.4 * N.y) + vec3(0.20, 0.235, 0.30) * max(0.0, dot(N, toMoon));
    light += warm * lit * (0.62 * exp(-high / 1.5) + 0.050 * exp(-high / 7.0));
    Pane w;
    float seen = 0.0;
    vec3 inside = vec3(0.0);
    bool holes = vId.x < 2 || vId.x == 6, open = vId.x == 1 || vId.x == 6;
    if (holes) {
      w = pane(V, N);
      seen = 1.0 - smoothstep(0.15, 0.40, w.fine);
      float soft = max(0.6 * length(fwidth(vFace.xz)), 1e-4), hole = edge(w.front, soft), glass = edge(w.back, soft * 1.3) * hole;
      vec3 tint = mix(vec3(1.0, 0.36, 0.085), vec3(1.0, 0.62, 0.28), w.warm);
      float room = w.lit * lit * (vId.x == 1 ? 0.80 : vId.x == 6 ? 0.50 : 0.34 + 0.95 * w.warm * w.warm);
      // Bars, and a flame that stands low in the room
      float bars = open ? 1.0 : 1.0 - 0.7 * max(1.0 - smoothstep(0.06, 0.16, abs(w.at.x)), 1.0 - smoothstep(0.03, 0.08, abs(abs(w.at.y) - 0.2))) * (1.0 - smoothstep(0.03, 0.10, w.fine));
      vec2 lamp = w.at - vec2(0.15 * (w.warm - 0.5), vId.x == 6 ? 0.1 : -0.2);
      float fire = 0.30 + 1.15 * exp(-dot(lamp, lamp) * 2.2);
      vec3 lightIn = tint * room * fire * bars + vec3(0.003, 0.005, 0.011);
      vec3 side = stone * (tint * room * 1.25 + light * 0.25);
      vec3 flat_ = stone * light;
      // Shallow pilasters between the windows, and shade under the ledge at the top
      if (!open) flat_ *= (1.0 + 0.16 * smoothstep(0.40, 0.44, w.cell) * close_) * (1.0 - 0.45 * exp(-w.row * 2.2));
      vec3 near = mix(mix(flat_, side, hole), lightIn, glass);
      // Light spills on to the wall around
      near += stone * tint * room * 0.34 * exp(-w.near * 11.0) * (1.0 - hole);
      // A paler frame of dressed stone
      near *= 1.0 + 0.55 * (1.0 - hole) * (1.0 - smoothstep(0.035, 0.075, w.near)) * step(w.front, 0.9);
      // Too far away to tell windows apart, a wall shines with the average of them, a little more here and less there
      float some = smoothstep(0.28, 0.68, texture2D(uNoise, vec2(on.x * 0.16 + seed * 7.0, on.y * 0.10)).r);
      vec3 mean = flat_ + vec3(1.0, 0.56, 0.24) * lit * (vId.x == 1 ? 0.42 : vId.x == 6 ? 0.26 : (0.02 + 0.17 * some) * (0.5 + fract(seed * 97.0 * 5.1)) * step(0.3, w.row));
      vec3 c = mix(mean, near, seen);
      // Corners catch a little light
      c += stone * (toMoon.y * vec3(0.06, 0.075, 0.11) + warm * 0.09 * lit * exp(-high / 5.0)) * smoothstep(0.07, 0.01, (vFace.y - abs(vFace.x)) / vWall.z);
      gl_FragColor = vec4(c, 1.0);
    } else if (vId.x == 2) {
      // Slate, or copper that has turned green. The side towards the moon shines along its edge.
      bool copper = fract(seed * 13.7) > 0.52;
      float tile = vWall.w / 0.085, row = fract(tile), scale = abs(fract(vFace.x / (copper ? 0.22 : 0.12) + (copper ? 0.0 : 0.5 * mod(floor(tile), 2.0))) - 0.5);
      float rough = copper ? 1.0 + 0.5 * smoothstep(0.42, 0.5, scale) : 1.0 - 0.45 * smoothstep(0.7, 1.0, row) - 0.25 * smoothstep(0.40, 0.5, scale);
      vec3 roof = copper ? mix(vec3(0.060, 0.115, 0.100), vec3(0.105, 0.205, 0.175), smoothstep(0.35, 0.65, streak)) : vec3(0.075, 0.090, 0.118) * (0.8 + 0.5 * block);
      roof *= mix(1.0, rough * (0.75 + 0.5 * grit), close_);
      vec2 moonSide = normalize(uMoon.xz);
      float grazing = pow(1.0 - abs(dot(V, N)), 2.0), shine = pow(max(0.0, dot(reflect(V, N), toMoon)), 7.0), corner = smoothstep(0.10, 0.0, (vFace.y - abs(vFace.x)) / vWall.z);
      float moonward = smoothstep(-0.15, 0.7, dot(normalize(N.xz + 1e-4), moonSide));
      vec3 c = roof * (light * 1.7 + vec3(0.050, 0.062, 0.095)) + vec3(0.30, 0.35, 0.44) * (roof * 2.2 + 0.05) * (shine * 0.9 + moonward * (grazing * 0.9 + 0.12) + corner * 0.25 * (0.3 + moonward));
      // The open storey below shines up under the eaves
      c += roof * warm * lit * 0.5 * exp(-vStorey.x / vWall.z * 2.0);
      gl_FragColor = vec4(c, 1.0);
    } else if (vId.x == 5) {
      // A rail on small posts, with the light of the rooms behind it
      float posts = abs(fract(vFace.x / 0.085) - 0.5), up = vStorey.x / max(vStorey.y, 0.01), gaps = smoothstep(0.24, 0.16, posts) * step(0.12, up) * step(up, 0.78), many = smoothstep(0.02, 0.05, fine);
      vec3 solid = stone * 1.2 * (light + warm * lit * 0.10), through = warm * lit * 0.17 + 0.003;
      gl_FragColor = vec4(mix(mix(solid, through, gaps), mix(solid, through, 0.42), many), 1.0);
    } else if (vId.x == 4) {
      gl_FragColor = vec4(vec3(0.5, 0.33, 0.13) * (0.10 + 1.3 * lit * smoothstep(1.3, 0.0, rest / vWall.z)), 1.0);
    } else {
      // Ledges are lit from below by the floors under them
      gl_FragColor = vec4(stone * 1.15 * (light + warm * lit * (0.16 + 0.10 * max(0.0, -N.y))), 1.0);
    }
    vec3 c = clamp(gl_FragColor.rgb, 0.0, 3.0);
    if (uPick >= 0) c *= uPick == vId.z ? 1.35 : 0.42;
    gl_FragColor = vec4(distant(c, vP), 1.0);
  }
`;

/** How things under water reach the eye. Alpha says how deep they are, so that only what is deep wavers. */
const DEEP = /* glsl */ `
  uniform float uClear;
  /** Light comes up from the deep and fills the water between near and far */
  vec3 depths(float y) { return mix(vec3(0.0025, 0.012, 0.028), vec3(0.008, 0.075, 0.115), smoothstep(1.0, 22.0, -y)); }
  vec4 drowned(vec3 c, vec3 P) {
    float far = length(P - cameraPosition), drift = texture2D(uNoise, P.xz * 0.013 - uTime * 0.0012 + P.y * 0.009).r;
    c = mix(c, depths(P.y) * (0.55 + 0.9 * drift), 1.0 - exp(-far * (0.0010 + 0.0060 * drift)));
    return vec4(c, clamp(-P.y / 20.0, 0.02, 1.0));
  }
  float caustic(vec3 P) {
    vec2 p = vec2(P.x + P.z * 0.35, P.z - P.x * 0.2 + P.y * 0.55);
    float a = texture2D(uNoise, p * 0.060 + uTime * vec2(0.008, 0.005)).r, b = texture2D(uNoise, p * 0.071 - uTime * vec2(0.006, 0.009) + 0.4).r;
    return pow(1.0 - min(1.0, abs(a - b) * 7.0), 3.0);
  }
`;
export const GLASS_FRAGMENT = /* glsl */ `
  ${NIGHT}
  ${DEEP}
  ${LOTS}
  ${ARCH}
  ${FACADE}
  void main() {
    vec3 V = normalize(vP - cameraPosition), N = normalize(vN);
    if (dot(V, N) > 0.0) N = -N;
    float seed = vOwn.x, lit = min(vOwn.y, 1.0), flash = max(0.0, vOwn.y - 1.0);
    // It grows out of the depth: first its point, then the rest, up to the surface
    // On the finest tips the height may be read from just beside the triangle, so it is kept within bounds
    float from = clamp((vWall.y - vFace.z) / max(vWall.y, 0.01), 0.0, 1.0); // 0 at the point, 1 at the waterline
    float ragged = texture2D(uNoise, vec2(vFace.x * 0.19 + seed * 9.0 + float(vId.y) * 0.13, vFace.z * 0.10)).r;
    float crumbs = texture2D(uNoise, vec2(vFace.x + vFace.z * 0.4 + seed * 31.0, vFace.z) * 0.9).r;
    float front = lit * 1.42 - (from * 0.95 + ragged * 0.34 + crumbs * 0.07);
    if (front < 0.0) discard;
    float young = exp(-front * 16.0) * (1.0 - smoothstep(0.93, 1.0, lit));

    float facing = abs(dot(V, N)), rim = pow(1.0 - facing, 2.5), glow = (0.30 + 1.75 * exp(-from * 2.1)) * (0.55 + 0.85 * fract(seed * 3.3));
    // Solid glass, greener or bluer, with a column of light down its middle. How near the line of sight passes to the axis says how much of it is seen.
    vec3 pale = mix(vec3(0.34, 0.90, 0.98), vec3(0.44, 0.68, 1.0), fract(seed * 7.7)), body = mix(vec3(0.006, 0.125, 0.165), vec3(0.012, 0.070, 0.215), fract(seed * 7.7));
    vec2 run = normalize(V.xz), to = vStorey.zw - cameraPosition.xz;
    float miss = abs(run.x * to.y - run.y * to.x) / vWall.z, thick = exp(-miss * miss * 2.6), fine = length(fwidth(vFace.xz)) / 0.5, close_ = 1.0 - smoothstep(0.10, 0.5, fine);
    float pulse = 0.72 + 0.28 * sin(vFace.z * 0.55 - uTime * 0.7 + seed * 40.0), wire = exp(-miss * miss * 34.0);
    // Light travels inside: slanted planes behind the face, seen at two depths
    vec3 in1 = vP + V * 0.5, in2 = vP + V * 1.3;
    float a = texture2D(uNoise, vec2(in1.x + in1.z, in1.y * 0.45) * 0.23 + seed).r, b = texture2D(uNoise, vec2(in2.z - in2.x, in2.y * 0.30 + in2.x) * 0.16 + seed * 3.0).r;
    float veins = pow(1.0 - min(1.0, abs(a - 0.5) * 9.0), 2.0) * 0.6 + pow(1.0 - min(1.0, abs(b - 0.48) * 8.0), 2.0) * 0.5;
    vec3 c = body * (0.05 + 0.40 * b + 0.95 * thick * thick) * glow + pale * (wire * 0.50 * pulse + thick * 0.045) * glow;
    c += pale * veins * 0.085 * (0.4 + close_) * glow;
    // Cut edges catch the light, and the point shines
    float corner = smoothstep(0.075, 0.0, (vFace.y - abs(vFace.x)) / vWall.z);
    c += pale * (rim * 0.16 + corner * 0.34) * glow * (1.0 - 0.45 * smoothstep(0.2, 1.0, fine));
    c += pale * 0.34 * exp(-from * 7.0) * (0.4 + b);
    if (vId.x < 2 || vId.x == 6) {
      // The windows are only engraved. Open storeys hold a soft lantern.
      Pane w = pane(V, N);
      float line = exp(-abs(w.front) / max(0.016, 0.8 * length(fwidth(vFace.xz)))) * (1.0 - smoothstep(0.12, 0.35, w.fine)), hole = edge(w.front, 0.02);
      c = mix(c, c * (vId.x == 0 ? 0.62 : 0.8) , hole * close_) + pale * line * (0.05 + 0.20 * w.lit * w.warm) * glow;
      if (vId.x == 1) c += pale * (0.62 * thick + 0.06) * (0.35 + 0.65 * hole);
    } else if (vId.x == 4) c = pale * 0.85;
    else if (vId.x == 3 || vId.x == 5) c += pale * 0.05 * glow;
    // Slow nets of light wander over everything
    c += pale * caustic(vP) * (0.07 + 0.13 * max(0.0, -N.y + 0.4)) * (0.35 + 0.65 * uClear) * (0.35 + 0.65 * exp(min(vP.y, 0.0) / 12.0));
    c += vec3(0.42, 0.86, 1.0) * (young * 0.95 + flash * 0.40 * (0.4 + rim));
    c *= 0.30 + 0.70 * smoothstep(0.35, 1.0, lit);
    if (uPick >= 0) c *= uPick == vId.z ? 1.5 : 0.40;
    gl_FragColor = drowned(clamp(c, 0.0, 3.0), vP);
  }
`;

/** Bridges hang between two neighbours, at half the height of the lower one */
export const BRIDGE_VERTEX = /* glsl */ `
  ${STATE}
  attribute vec4 aFrom; // x, z and half width of one tower, and its number
  attribute vec4 aTo;
  varying vec3 vP;
  varying vec3 vN;
  varying vec3 vIn;
  varying float vLit;
  void main() {
    vec4 a = stateOf(aFrom.w), b = stateOf(aTo.w);
    vec2 way = aTo.xy - aFrom.xy, e = normalize(way), o = vec2(-e.y, e.x);
    float span = length(way);
    #ifdef BELOW
      float low = min(a.y, b.y), lit = smoothstep(0.96, 1.0, min(a.w, b.w));
    #else
      float low = min(a.x, b.x), lit = smoothstep(0.7, 1.0, min(a.z, b.z));
    #endif
    if (lit < 0.01) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
    float y = ${f(QUAY)} + (low - ${f(QUAY)}) * 0.46, size = min(1.0, span * 0.33);
    vec2 at = mix(aFrom.xy, aTo.xy, position.x + 0.5) + o * position.z * 0.34;
    vP = vec3(at.x, y + position.y * size, at.y);
    vN = normalize(vec3(o.x * normal.z, normal.y, o.y * normal.z));
    vIn = vec3(position.x * span, position.y * size, 0.0);
    vLit = lit;
    #ifdef BELOW
      vP.y = -vP.y; vN.y = -vN.y;
    #endif
    gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0);
  }
`;
export const BRIDGE_FRAGMENT = /* glsl */ `
  ${NIGHT}
  #ifdef BELOW
    ${DEEP}
  #else
    ${HAZE}
  #endif
  varying vec3 vP;
  varying vec3 vN;
  varying vec3 vIn;
  varying float vLit;
  uniform int uPick;
  void main() {
    float wide = 0.34, soft = fwidth(vIn.x) + 1e-4, x = abs(fract(vIn.x / wide) - 0.5) * wide, tall = step(0.18, vIn.y) * step(vIn.y, 0.56);
    float window = (1.0 - smoothstep(0.085 - soft, 0.085 + soft, x)) * tall, grit = texture2D(uNoise, vIn.xy * 0.4).r;
    #ifdef BELOW
      vec3 c = vec3(0.004, 0.030, 0.065) * (0.5 + grit) + vec3(0.38, 0.76, 1.0) * (window * 0.30 + 0.015);
      if (uPick >= 0) c *= 0.4;
      gl_FragColor = drowned(c * vLit, vP);
    #else
      vec3 c = vec3(0.40, 0.33, 0.26) * (0.6 + 0.7 * grit) * (vec3(0.05, 0.055, 0.08) + vec3(1.0, 0.56, 0.24) * (0.10 + 0.14 * max(0.0, -vN.y))) * vLit;
      c = mix(c, vec3(1.0, 0.56, 0.22) * 0.9, window * vLit);
      if (uPick >= 0) c *= 0.42;
      gl_FragColor = vec4(distant(c, vP), 1.0);
    #endif
  }
`;

/** Quay, steps and the land behind */
export const LAND_VERTEX = /* glsl */ `
  attribute vec4 aAlong; // along the shore, inland, height, the way the shore runs
  varying vec3 vP;
  varying vec4 vAlong;
  void main() { vP = position; vAlong = aAlong; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }
`;
export const LAND_FRAGMENT = /* glsl */ `
  ${NIGHT}
  ${LOTS}
  #ifdef BELOW
    ${DEEP}
  #else
    ${HAZE}
  #endif
  varying vec3 vP;
  varying vec4 vAlong;
  uniform float uReached; // how far along the shore the lamps burn
  void main() {
    vec3 N = normalize(cross(dFdx(vP), dFdy(vP)));
    if (dot(N, vP - cameraPosition) > 0.0) N = -N;
    bool flat_ = abs(N.y) > 0.6;
    vec2 on = flat_ ? vAlong.xy : vec2(vAlong.x, vP.y);
    vec2 size = flat_ ? vec2(0.42, 0.30) : vec2(0.52, 0.19);
    float fine = length(fwidth(on)), close_ = 1.0 - smoothstep(0.05, 0.25, fine);
    vec2 g = on / size;
    g.x += 0.5 * mod(floor(g.y), 2.0);
    vec2 in_ = abs(fract(g) - 0.5) * size;
    float joint = smoothstep(0.02, 0.0, min(size.x * 0.5 - in_.x, size.y * 0.5 - in_.y)) * close_;
    float block = mix(0.5, lot(vec3(floor(g), 3.0)), close_), worn = texture2D(uNoise, on * 0.13).r;
    vec3 stone = vec3(0.34, 0.30, 0.26) * (0.55 + 0.6 * worn + 0.4 * (block - 0.5)) * (1.0 - 0.6 * joint);
    #ifdef BELOW
      vec3 c = vec3(0.002, 0.011, 0.024) * (0.4 + worn) * (1.0 - 0.5 * joint) * (0.5 + 0.5 * smoothstep(-1.1, 0.0, vP.y)) + vec3(0.2, 0.55, 0.8) * 0.035 * caustic(vP);
      gl_FragColor = drowned(c * uClear, vP);
    #else
      float lamp = exp(-pow(abs(fract((vAlong.x + 56.0) / 6.0 + 0.5) - 0.5) * 6.0, 2.0) * 0.20);
      float lit = (0.24 + 0.55 * lamp) * smoothstep(uReached + 3.0, uReached - 5.0, vAlong.x) * exp(-max(0.0, vAlong.y - 3.0) / 2.4);
      // Wet and dark where the water has been
      float wet = flat_ ? 0.0 : smoothstep(0.34, 0.16, vP.y + 0.10 * worn);
      stone *= 1.0 - 0.7 * wet;
      vec3 c = stone * (vec3(0.022, 0.030, 0.052) + vec3(1.0, 0.56, 0.24) * lit * (flat_ ? 0.60 : 0.30));
      c = distant(c, vP);
      // The dark country behind the town
      if (vAlong.y > 7.0) {
        vec3 way = vP - cameraPosition;
        float far = length(way), field = texture2D(uNoise, vP.xz * 0.006).r;
        vec3 dark = mix(vec3(0.0045, 0.0065, 0.0125) * (0.4 + 1.2 * field), air(way / far) * 0.55, 1.0 - exp(-far / 420.0));
        c = mix(c, dark, smoothstep(7.0, 7.8, vAlong.y));
      }
      gl_FragColor = vec4(c, 1.0);
    #endif
  }
`;

/** The prime of each tower, cut into the quay and lit from within */
export const NUMBER_VERTEX = /* glsl */ `
  ${STATE}
  attribute vec4 aPlace; // x, z, which way, which tower
  attribute float aWide;
  varying vec2 vUv;
  varying vec3 vP;
  varying float vLit;
  flat varying float vOwn;
  void main() {
    vec2 e = vec2(cos(aPlace.z), sin(aPlace.z)), o = vec2(-e.y, e.x);
    vec2 at = aPlace.xy + e * position.x * aWide + o * 0.02;
    // Where the towers stand close, the numbers go in two rows
    vP = vec3(at.x, (aWide > 0.95 ? 0.62 : mod(aPlace.w, 2.0) < 0.5 ? 0.80 : 0.42) + position.y * aWide * 0.5, at.y);
    float col = mod(aPlace.w, ${f(SHEET.across)}), row = floor(aPlace.w / ${f(SHEET.across)});
    vUv = vec2((col + position.x + 0.5) / ${f(SHEET.across)}, 1.0 - (row + 0.5 - position.y) / ${f(SHEET.down)});
    vLit = stateOf(aPlace.w).z;
    vOwn = aPlace.w;
    gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0);
  }
`;
export const NUMBER_FRAGMENT = /* glsl */ `
  ${NIGHT}
  ${HAZE}
  uniform sampler2D uSheet;
  uniform int uPick;
  varying vec2 vUv;
  varying vec3 vP;
  varying float vLit;
  flat varying float vOwn;
  void main() {
    float ink = texture2D(uSheet, vUv).r, soft = clamp(fwidth(ink) * 0.9, 0.06, 0.5);
    ink = smoothstep(0.48 - soft, 0.48 + soft, ink) * smoothstep(0.25, 0.9, vLit);
    // Too small to read is too small to show
    ink *= smoothstep(5.0, 10.0, 1.0 / (length(fwidth(vUv)) * ${f(SHEET.down)}));
    if (ink < 0.02) discard;
    vec3 c = vec3(1.0, 0.74, 0.42) * 1.05;
    if (uPick >= 0) c *= uPick == int(vOwn + 0.5) ? 1.3 : 0.4;
    gl_FragColor = vec4(distant(c, vP), ink);
  }
`;

/** Lamps on the quay, and the bright points on the towers' tips */
export const LAMP_VERTEX = /* glsl */ `
  ${STATE}
  attribute vec4 aLamp; // where; a lamp's place along the shore, or minus the number of a tower less one
  uniform float uPixel; // pixels for something one unit tall, one unit away
  uniform float uReached;
  varying vec3 vP;
  varying float vShine;
  void main() {
    vec3 P = aLamp.xyz;
    float size = 0.62, lit = smoothstep(uReached + 1.0, uReached - 3.0, aLamp.w);
    if (aLamp.w < -0.5) {
      vec4 s = stateOf(-aLamp.w - 1.0);
      size = 0.5;
      #ifdef BELOW
        P.y = s.y; lit = smoothstep(0.1, 0.5, s.w) * 0.9;
      #else
        P.y = s.x; lit = s.z * 0.55;
      #endif
    }
    #ifdef BELOW
      P.y = -P.y;
    #endif
    vec4 eye = viewMatrix * vec4(P, 1.0);
    gl_Position = projectionMatrix * eye;
    float want = size * uPixel / max(0.1, -eye.z), shown = max(want, 2.4);
    gl_PointSize = min(shown, 160.0);
    vShine = lit * min(1.0, pow(want / shown, 1.1));
    if (lit < 0.004) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    vP = P;
  }
`;
export const LAMP_FRAGMENT = /* glsl */ `
  varying vec3 vP;
  varying float vShine;
  uniform float uClear;
  void main() {
    float r = length(gl_PointCoord - 0.5) * 2.0;
    if (r > 1.0) discard;
    float core = exp(-r * r * 60.0) * 2.2 + exp(-r * r * 7.0) * 0.30 * (1.0 - r);
    #ifdef BELOW
      float glow = vP.y > -3.0 ? uClear * 0.35 : 0.8;
      gl_FragColor = vec4(vec3(0.50, 0.84, 1.0) * core * vShine * glow, 0.0);
    #else
      gl_FragColor = vec4(vec3(1.0, 0.62, 0.28) * core * vShine, 0.0);
    #endif
  }
`;

/** Damp air behind the towers that takes their light */
export const MIST_VERTEX = /* glsl */ `
  attribute vec4 aAlong;
  varying vec4 vAlong;
  varying vec3 vP;
  void main() { vP = position; vAlong = aAlong; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }
`;
export const MIST_FRAGMENT = /* glsl */ `
  uniform sampler2D uNoise;
  uniform float uTime;
  uniform float uReached;
  uniform float uClear;
  varying vec4 vAlong;
  varying vec3 vP;
  void main() {
    float n = texture2D(uNoise, vec2(vAlong.x * 0.011 + uTime * 0.0012, vP.y * 0.016)).r, m = texture2D(uNoise, vec2(vAlong.x * 0.034 - uTime * 0.0016, vP.y * 0.05)).r;
    float seen = exp(-abs(vP.y) / 5.2) * (0.35 + 1.1 * n * m * 2.0) * smoothstep(uReached + 4.0, uReached - 14.0, vAlong.x) * smoothstep(-10.0, 12.0, vAlong.x) * smoothstep(${f(END + 6)}, ${f(END - 30)}, vAlong.x) * smoothstep(15.0, 4.0, abs(vP.y)) * smoothstep(14.0, 80.0, length(vP - cameraPosition));
    #ifdef BELOW
      gl_FragColor = vec4(vec3(0.010, 0.060, 0.105) * seen * uClear * smoothstep(0.0, 3.5, -vP.y), 0.0);
    #else
      gl_FragColor = vec4(vec3(0.13, 0.062, 0.026) * seen, 0.0);
    #endif
  }
`;

/** Specks of light that rise out of the depth and gather where a tower is being built */
export const MOTE_VERTEX = /* glsl */ `
  ${STATE}
  attribute vec4 aMote; // x, z, which tower, half its width
  attribute vec4 aLots;
  uniform float uTime;
  uniform float uPixel;
  varying float vShine;
  void main() {
    vec4 s = stateOf(aMote.z);
    float age = fract(aLots.x + uTime * (0.10 + 0.08 * aLots.y)), turn = aLots.z * 6.283 + age * 3.0 + uTime * 0.2;
    float wide = aMote.w * mix(6.0, 1.05, smoothstep(0.0, 0.85, age));
    vec3 P = vec3(aMote.x + cos(turn) * wide, mix(-26.0 - 6.0 * aLots.w, -s.y * mix(1.0, 0.25, aLots.w), smoothstep(0.0, 1.0, age)), aMote.y + sin(turn) * wide * 0.7);
    vec4 eye = viewMatrix * vec4(P, 1.0);
    gl_Position = projectionMatrix * eye;
    float want = 0.085 * uPixel / max(0.1, -eye.z), shown = max(want, 1.8);
    gl_PointSize = shown;
    float working = smoothstep(0.0, 0.15, s.w) * (1.0 - smoothstep(0.90, 1.0, s.w));
    vShine = working * smoothstep(0.0, 0.25, age) * (1.0 - smoothstep(0.85, 1.0, age)) * min(1.0, want / shown) * (0.5 + aLots.y);
    if (vShine < 0.004) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  }
`;
export const MOTE_FRAGMENT = /* glsl */ `
  varying float vShine;
  void main() {
    float r = length(gl_PointCoord - 0.5) * 2.0;
    gl_FragColor = vec4(vec3(0.50, 0.86, 1.0) * exp(-r * r * 4.0) * vShine * 0.9, 0.0);
  }
`;

export const WATER_VERTEX = /* glsl */ `
  uniform vec2 uAround;
  varying vec3 vP;
  void main() { vP = vec3(position.x + uAround.x, 0.0, position.y + uAround.y); gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0); }
`;
/**
 * The water shows what lies under it: the picture of the hanging city, drawn beforehand. It mirrors only the sky, and that
 * only once it has cleared. The city above is never mirrored, anywhere.
 */
export const WATER_FRAGMENT = /* glsl */ `
  ${NIGHT}
  uniform sampler2D uUnder;
  uniform vec2 uView;
  uniform float uClear;
  uniform vec4 uRings[4]; // where, when, how strong
  varying vec3 vP;
  void main() {
    vec3 way = vP - cameraPosition;
    float far = length(way);
    vec3 V = way / far;
    vec2 p = vP.xz, slope = vec2(0.0);
    float calm_ = 1.0 / (1.0 + far * 0.018);
    // Long slow swell and a fine shiver
    float e = 0.02;
    vec2 a1 = p * 0.021 + uTime * vec2(0.0042, 0.0026), a2 = p * 0.083 - uTime * vec2(0.006, 0.009);
    float h1 = texture2D(uNoise, a1).r, h2 = texture2D(uNoise, a2).r;
    slope += (vec2(texture2D(uNoise, a1 + vec2(e, 0.0)).r, texture2D(uNoise, a1 + vec2(0.0, e)).r) - h1) * 0.050;
    slope += (vec2(texture2D(uNoise, a2 + vec2(e, 0.0)).r, texture2D(uNoise, a2 + vec2(0.0, e)).r) - h2) * 0.035 * calm_;
    float crest = 0.0;
    for (int i = 0; i < 4; i++) {
      vec4 r = uRings[i];
      if (r.w < 0.001) continue;
      vec2 d = p - r.xy;
      float l = max(length(d), 0.001), age = uTime - r.z, front = l - age * 3.4;
      float wave = exp(-front * front * 0.22) * exp(-age * 0.42) * r.w / (1.0 + l * 0.05);
      slope += d / l * cos(front * 3.2) * wave * 0.10;
      crest += wave * max(0.0, cos(front * 3.2 + 0.8));
    }
    vec2 at = gl_FragCoord.xy / uView;
    vec2 side = normalize(vec2(-V.z, V.x));
    vec2 push = vec2(dot(slope, side), dot(slope, normalize(V.xz)));
    float first = texture2D(uUnder, at).a;
    // What hangs deep wavers, and the line of the water stays exact
    vec4 under = texture2D(uUnder, at + push * vec2(0.17, 0.50) * min(1.0, max(first, 0.10) * 1.6));
    vec3 N = normalize(vec3(-slope.x, 1.0, -slope.y));
    vec3 R = reflect(V, N);
    R.y = abs(R.y);
    float F = 0.02 + 0.98 * pow(1.0 - max(0.0, dot(-V, N)), 5.0);
    vec3 above = night(normalize(R), 1.0);
    // The moon's path over the water breaks into flakes
    float line = dot(normalize(vP.xz - cameraPosition.xz), normalize(uMoon.xz)), flakes = texture2D(uNoise, vec2(p.x + p.y, p.y - p.x) * vec2(0.030, 0.012) * 3.0 + uTime * 0.006).r * texture2D(uNoise, p * 0.31 - uTime * 0.011).r;
    above += vec3(0.60, 0.56, 0.52) * exp((line - 1.0) * 3800.0) * smoothstep(0.24, 0.42, flakes) * 0.62;
    vec3 c = vec3(0.0016, 0.0042, 0.0088) + under.rgb;
    c += above * F * mix(0.16, 0.52, uClear) * (1.0 - 0.85 * smoothstep(0.0, 0.05, under.a));
    c += vec3(0.45, 0.62, 0.80) * crest * 0.20;
    gl_FragColor = vec4(c, 1.0);
  }
`;
