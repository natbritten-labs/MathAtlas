/** Light, stone and air, the same for everything in the quarry. One unit is a sixtieth of the box’s longest side. */
const COMMON = /* glsl */ `
  precision highp float;
  precision highp sampler3D;
  precision highp sampler2DShadow;
  #ifndef TAPS
  #define TAPS 1
  #endif
  uniform sampler3D uNoise;
  uniform vec3 uSun;
  uniform vec4 uBeam;   // how strong the sun is, how low its light has come, the glow of the seam where it ends, and the glow on the crest of the surf
  uniform vec3 uWay;    // towards the visitor
  uniform vec3 uAim;
  uniform float uLens;  // one over the distance of the visitor, 0 for a picture without depth
  uniform float uAlone; // 1 if everything but the box lies in the dark
  uniform float uMirror;
  uniform float uPool;
  uniform sampler2DShadow uShade; // what the sun sees
  uniform mat4 uShadeFrom;
  uniform vec2 uShadeStep;       // one dot of that picture, in the picture and in the world
  const vec3 SUN = vec3(1.84, 1.33, 0.88);

  vec3 toEye(vec3 p) { return normalize(uWay + uLens * (uAim - p)); }

  /** The sky opposite the rising sun: rose above the earth’s own blue shadow */
  vec3 sky(vec3 d) {
    float e = d.z + 0.03 * dot(d.xy, vec2(0.7, -0.7));
    vec3 c = mix(vec3(0.105, 0.160, 0.290), vec3(0.270, 0.235, 0.330), smoothstep(-0.02, 0.10, e));
    c = mix(c, vec3(0.240, 0.235, 0.370), smoothstep(0.10, 0.20, e));
    c = mix(c, vec3(0.070, 0.115, 0.255), smoothstep(0.17, 0.42, e));
    return mix(c, vec3(0.016, 0.036, 0.110), smoothstep(0.38, 0.95, e));
  }

  /** How much of the sun reaches a place. In the morning its light comes down from the heights, below the shadow of a far ridge. */
  float sunlit(vec3 p, out float seam) {
    float along = (p.y - p.x) * 0.030;
    float ridge = 5.0 * sin(along * 1.3 + 0.6) + 2.6 * sin(along * 3.7 + 2.0) + 1.2 * sin(along * 9.1);
    float over = p.z - 0.34 * p.x - 0.10 * p.y + ridge - uBeam.y;
    seam = exp(-over * over / 22.0) * uBeam.z;
    return uBeam.x * smoothstep(-1.6, 1.6, over);
  }
  /** Whether anything stands between a place and the sun */
  float clearOf(vec3 p, vec3 n) {
    vec3 q = (uShadeFrom * vec4(p + (n * (1.6 + 3.0 * (1.0 - abs(dot(n, uSun)))) + 2.0 * uSun) * uShadeStep.y, 1.0)).xyz;
    vec2 rim = abs(q.xy - 0.5) * 2.0;
    float off = smoothstep(0.90, 0.99, max(rim.x, rim.y));
    if (off >= 1.0) return 1.0;
    float sum = 0.0;
    for (int n = 0; n < TAPS; n++) {
      float a = 2.39996 * float(n), r = 1.5 * sqrt((float(n) + 0.3) / float(TAPS));
      sum += texture(uShade, vec3(q.xy + r * vec2(cos(a), sin(a)) * uShadeStep.x, q.z));
    }
    return mix(sum / float(TAPS), 1.0, off);
  }

  const mat3 TURN = mat3(0.36, 0.48, -0.80, -0.80, 0.60, 0.0, 0.48, 0.64, 0.60);
  float lot(float n) { return fract(sin(n * 91.7 + 3.1) * 4375.5); }
  /** Veins that follow the old beds of the sea floor: long, wavy, nearly parallel, each with its own strength */
  float beds(float t, float apart, float wide, float pixel, float gone) {
    float k = floor(t / apart);
    float d = abs(t - (k + 0.3 + 0.4 * lot(k)) * apart);
    float strong = lot(k + 40.0);
    float w = wide * (0.5 + 2.0 * strong * strong);
    return exp(-d / (w + 0.35 * pixel)) * w / (w + 0.35 * pixel) * smoothstep(gone, 1.0, strong);
  }
  /** White marble. Its veins are sheets in space, so they run on from one block into the next. */
  vec3 marble(vec3 p, float pixel) {
    vec3 q = TURN * p;
    vec3 a = texture(uNoise, q * 0.0052).rgb - 0.5;
    vec3 b = texture(uNoise, q * 0.0190 + 0.31).rgb - 0.5;
    vec3 c = texture(uNoise, q * 0.071 + 0.67).rgb - 0.5;
    vec3 stone = mix(vec3(0.955, 0.950, 0.935), vec3(0.80, 0.825, 0.855), smoothstep(-0.05, 0.42, 0.7 * b.g + 0.5 * a.b + 0.25 * c.r));
    stone *= 1.0 + 0.07 * c.g;
    float t = dot(p, vec3(0.50, -0.62, 0.61)) + 26.0 * a.r + 6.5 * b.r + 1.5 * c.r;
    float s = dot(p, vec3(0.74, 0.31, 0.60)) + 30.0 * a.g + 8.0 * b.b + 1.3 * c.b;
    float grey = beds(t, 12.0, 0.62, pixel, 0.0) + 0.5 * beds(t + 2.2 * c.g, 2.9, 0.08, pixel, 0.45) + 0.8 * beds(s, 26.0, 0.55, pixel, 0.0);
    // A soft cloud goes with the strong ones
    float cloud = beds(t + 1.5, 24.0, 3.4, pixel, 0.0);
    float ochre = beds(s + 7.0 + 3.0 * b.g, 21.0, 0.60, pixel, 0.1) * smoothstep(-0.25, 0.25, b.r + a.b);
    float near = 1.0 - smoothstep(0.02, 0.09, pixel);
    if (near > 0.0) {
      // Seen close to, there are hairlines and crystals as well
      vec3 d = texture(uNoise, q * 0.19 + 0.11).rgb;
      vec3 e = texture(uNoise, q * 1.7).rgb;
      float fine = t + 1.1 * (d.r - 0.5) + 0.25 * (texture(uNoise, q * 0.63 + 0.4).r - 0.5);
      stone = mix(stone, vec3(0.50, 0.53, 0.58), near * 0.55 * beds(fine, 0.62, 0.010, pixel, 0.5) * smoothstep(0.35, 0.65, d.b));
      stone *= 1.0 + near * (0.07 * (e.g - 0.5) + 0.07 * (d.g - 0.5));
    }
    stone = mix(stone, vec3(0.60, 0.635, 0.69), 0.75 * min(cloud, 1.0));
    stone = mix(stone, vec3(0.20, 0.23, 0.29), 0.90 * min(grey, 1.0));
    return mix(stone, vec3(0.74, 0.56, 0.34), 0.75 * min(ochre, 1.0));
  }

  /** Air between us and a far place */
  vec3 air(vec3 c, vec3 p, float thick) {
    float depth = max(0.0, dot(uAim - p, uWay) - 20.0);
    float low = exp(-max(0.0, p.z + 4.0) * 0.016);
    float a = 1.0 - exp(-depth * thick * (0.45 + 0.9 * low));
    return mix(c, mix(vec3(0.150, 0.195, 0.325), vec3(0.300, 0.255, 0.335), smoothstep(40.0, 330.0, p.z)), a);
  }
  const vec3 DARK = vec3(0.0065, 0.0105, 0.026);
`;

const STACK_COMMON = /* glsl */ `
  uniform sampler2D uStack; // heights along z by (x, y), along x by (y, z), along y by (z, x), and how far the next block of a column has come
  uniform vec3 uBox;        // blocks each way
  uniform float uBlock;     // size of a block
`;

export const STACK_VERTEX = /* glsl */ `
  precision highp float;
  ${STACK_COMMON}
  attribute vec4 aCell; // column, kind of face, and whether it belongs to a block on its way
  uniform vec3 uSlide;  // where blocks come from
  uniform float uScatter; // 1 if blocks set out one after the other, and not all at once
  varying vec3 vAt;
  varying vec3 vHome;
  flat varying vec3 vCell;
  flat varying float vKind;
  flat varying float vFly;
  float solid(vec2 k) {
    if (k.x < 0.0 || k.y < 0.0) return uBox.z;
    if (k.x >= uBox.x || k.y >= uBox.y) return 0.0;
    return floor(texelFetch(uStack, ivec2(k), 0).r * 255.0 + 0.5);
  }
  void main() {
    vec2 k = aCell.xy;
    float h = solid(k);
    vec3 p;
    vCell = vec3(k, h);
    vKind = aCell.z;
    vFly = 0.0;
    float grow = 0.006 / uBlock;
    if (aCell.w > 0.5) {
      float come = texelFetch(uStack, ivec2(k), 0).a;
      float wait = 0.45 * uScatter * fract(sin(dot(k, vec2(12.99, 78.23)) + h) * 4375.85);
      come = clamp((come - wait) / (1.0 - wait), 0.0, 1.0);
      float gap = 1.0 - come;
      float size = come > 0.0 ? smoothstep(0.0, 0.28, come) : 0.0;
      float away = gap * gap * (0.35 + 0.65 * gap);
      p = vec3(k, h) + 0.5 + (position - 0.5) * size + uSlide * away;
      vFly = come > 0.0 ? 1.0 : 0.0;
      vHome = position;
    } else if (aCell.z < 0.5) {
      p = vec3(k + position.xy + (position.xy - 0.5) * 2.0 * grow, h);
    } else {
      bool x = aCell.z < 1.5;
      float foot = solid(k + (x ? vec2(1.0, 0.0) : vec2(0.0, 1.0)));
      float z = foot < h ? mix(foot - grow, h + grow, position.z) : h;
      float across = (x ? position.y : position.x) * (1.0 + 2.0 * grow) - grow;
      p = x ? vec3(k.x + 1.0, k.y + across, z) : vec3(k.x + across, k.y + 1.0, z);
    }
    vAt = p;
    gl_Position = projectionMatrix * viewMatrix * vec4(p * uBlock, 1.0);
  }
`;

export const STACK_FRAGMENT = /* glsl */ `
  ${COMMON}
  ${STACK_COMMON}
  uniform sampler2D uTrays;
  uniform float uLoose;  // 1 if piles stand about and throw shadows on the floor
  uniform vec4 uFocus;   // centre of the picture and size of the small box it is about, and how dark the rest is
  uniform vec3 uArctic;
  uniform vec2 uCentre;
  uniform vec2 uCircle;  // how bright the circle is, and how much of it has been traced
  uniform vec4 uMark;    // the block under the pointer, and whether it is there (1) or could be (2)
  uniform float uPulse;
  uniform float uTime;
  uniform float uCrest;  // how far out the surf has come
  varying vec3 vAt;
  varying vec3 vHome;
  flat varying vec3 vCell;
  flat varying float vKind;
  flat varying float vFly;

  float cellHash(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
  vec3 dims;
  float top(vec2 k) {
    if (k.x < 0.0 || k.y < 0.0) return dims.z;
    if (k.x >= dims.x || k.y >= dims.y) return 0.0;
    vec4 t = texelFetch(uStack, ivec2(k), 0);
    return floor((vKind < 0.5 ? t.r : vKind < 1.5 ? t.g : t.b) * 255.0 + 0.5);
  }
  float hill(vec2 at) {
    if (at.x < 0.0 || at.y < 0.0) return uBox.z;
    return at.x > uBox.x || at.y > uBox.y ? 0.0 : texture(uStack, at / vec2(textureSize(uStack, 0))).r * 255.0;
  }
  float smoothTop(vec2 at, float soft) {
    vec4 t = texture(uStack, at / vec2(textureSize(uStack, 0)));
    float h = (vKind < 0.5 ? t.r : vKind < 1.5 ? t.g : t.b) * 255.0;
    vec2 in_ = smoothstep(vec2(-0.5 * soft), vec2(0.5 * soft), at);
    return mix(dims.z, h, in_.x * in_.y);
  }
  /** How much of the light a row of walls takes away, seen from a place at distance d in front of it */
  float walls(float d, float t, float cell, vec2 step_, vec2 first, float w) {
    float sum = 0.0;
    d = max(d, 0.02);
    for (int n = -REACH; n <= REACH; n++) {
      float h = top(first + step_ * float(n)) - w;
      if (h <= 0.0) continue;
      float y0 = cell + float(n) - t;
      float a0 = atan(y0 / d), a1 = atan((y0 + 1.0) / d);
      if (n == -REACH) a0 = -1.5708;
      if (n == REACH) a1 = 1.5708;
      float c = cos(0.5 * (a0 + a1));
      float rise = h * c / d;
      sum += (a1 - a0) * rise * rise / (1.0 + rise * rise);
    }
    return sum / 6.28318;
  }
  float beyond(vec2 at, vec2 way, float w) {
    float worst = 0.0;
    for (int n = 0; n < 4; n++) {
      float d = 2.6 * pow(1.95, float(n));
      float rise = max(0.0, smoothTop(at - way * d, d) - w) / d;
      worst = max(worst, rise * rise / (1.0 + rise * rise));
    }
    return worst * 0.25;
  }
  /** How far the whole hillside here, steps and all, leans towards the sun */
  float slope() {
    vec2 at = vFly > 0.5 ? vCell.xy : vAt.xy;
    vec2 rise = vec2(0.0);
    for (int n = 0; n < 3; n++) {
      float d = 3.0 * float(n + 1);
      rise += vec2(hill(at + vec2(d, 0)) - hill(at - vec2(d, 0)), hill(at + vec2(0, d)) - hill(at - vec2(0, d))) / (6.0 * d);
    }
    return smoothstep(-0.25, 0.95, dot(normalize(vec3(-rise, 1.0)), uSun));
  }
  float line(float d, float wide, float pixel) { return (1.0 - smoothstep(wide, wide + pixel, d)) * min(1.0, 2.0 * wide / pixel); }

  float pile(vec2 k) {
    if (k.x < 0.0 || k.y < 0.0) return uBox.z;
    if (k.x >= uBox.x || k.y >= uBox.y) return 0.0;
    return floor(texelFetch(uStack, ivec2(k), 0).r * 255.0 + 0.5);
  }
  void main() {
    vec3 world = vAt * uBlock;
    vec3 way = vKind < 0.5 ? vec3(0, 0, 1) : vKind < 1.5 ? vec3(1, 0, 0) : vec3(0, 1, 0);
    // Every face is treated alike: w along the way it looks, s and t in it. The walls behind it stand at lower s and t.
    vec3 m = vKind < 0.5 ? vAt : vKind < 1.5 ? vAt.yzx : vAt.zxy;
    dims = vKind < 0.5 ? uBox : vKind < 1.5 ? uBox.yzx : uBox.zxy;
    vec3 S = vKind < 0.5 ? vec3(1, 0, 0) : vKind < 1.5 ? vec3(0, 1, 0) : vec3(0, 0, 1);
    vec3 T = vKind < 0.5 ? vec3(0, 1, 0) : vKind < 1.5 ? vec3(0, 0, 1) : vec3(1, 0, 0);
    float w = floor(m.z + 0.5);
    vec2 size = fwidth(m.xy);
    float pixel = max(size.x, size.y);
    vec2 cell = vKind < 0.5 ? vCell.xy : vKind < 1.5 ? vec2(vCell.y, floor(m.y)) : vec2(floor(m.x), vCell.x);
    vec2 f = clamp(m.xy - cell, 0.0, 1.0);
    if (vFly > 0.5) f = clamp(vKind < 0.5 ? vHome.xy : vKind < 1.5 ? vHome.yz : vHome.zx, 0.0, 1.0);
    vec3 block = floor(vAt - 0.5 * way + 0.0001);
    if (vFly > 0.5) block = vCell;
    float luck = cellHash(block + 7.0);

    float shut = 0.0;
    vec3 bounce = vec3(0.0);
    vec2 edge = vec2(1.0);
    vec3 shineS = vKind < 0.5 ? vec3(1.00, 0.60, 0.34) : vKind < 1.5 ? vec3(0.16, 0.25, 0.46) : vec3(0.72, 0.60, 0.56);
    vec3 shineT = vKind < 0.5 ? vec3(0.16, 0.25, 0.46) : vKind < 1.5 ? vec3(0.72, 0.60, 0.56) : vec3(1.00, 0.60, 0.34);
    if (vFly > 0.5) {
      shut = vKind < 0.5 ? 0.25 : 0.40;
      bounce = vec3(0.5, 0.45, 0.45) * shut;
    } else if (uLoose > 0.5) {
      float low = vKind < 0.5 ? 0.0 : m.z;
      if (vKind < 0.5) {
        float a = walls(f.x, m.y, cell.y, vec2(0, 1), cell + vec2(-1, 0), w), b = walls(f.y, m.x, cell.x, vec2(1, 0), cell + vec2(0, -1), w);
        // and those in front, which were never there in a stack
        float c = walls(1.0 - f.x, m.y, cell.y, vec2(0, 1), cell + vec2(1, 0), w), d = walls(1.0 - f.y, m.x, cell.x, vec2(1, 0), cell + vec2(0, 1), w);
        shut = a + b + 0.8 * (c + d);
        bounce = a * shineS + b * shineT;
        edge = vec2(w - top(cell + vec2(1, 0)), w - top(cell + vec2(0, 1)));
      } else {
        vec3 front = block + way;
        float floor_ = floor(texelFetch(uStack, ivec2(front.xy), 0).r * 255.0 + 0.5);
        shut = 0.34 + 0.16 * exp(-2.0 * (vAt.z - floor_));
        bounce = vec3(0.62, 0.50, 0.44) * 0.36;
        float beside = vAt.z < pile(front.xy - way.xy + (vKind < 1.5 ? vec2(0, 1) : vec2(1, 0))) ? 0.0 : 1.0;
        float above = floor(vAt.z) + 1.5 < pile(block.xy) ? 0.0 : 1.0;
        edge = vKind < 1.5 ? vec2(beside, above) : vec2(above, beside);
      }
    } else {
      float a = walls(f.x, m.y, cell.y, vec2(0, 1), cell + vec2(-1, 0), w), b = walls(f.y, m.x, cell.x, vec2(1, 0), cell + vec2(0, -1), w);
      float a2 = beyond(m.xy, vec2(1, 0), w) + 0.5 * beyond(m.xy, vec2(0.8, 0.6), w), b2 = beyond(m.xy, vec2(0, 1), w) + 0.5 * beyond(m.xy, vec2(0.6, 0.8), w);
      a = max(a, a2); b = max(b, b2);
      shut = min(1.25 * (a + b), 0.84);
      bounce = a * shineS + b * shineT;
      edge = vec2(w - top(cell + vec2(1, 0)), w - top(cell + vec2(0, 1)));
    }
    // Under a block that is about to land
    if (vFly < 0.5 && vKind < 0.5) shut += 0.5 * smoothstep(0.4, 1.0, texelFetch(uStack, ivec2(max(cell, 0.0)), 0).a) * (1.0 - shut);
    // Where many faces lie in one plane they make a great quiet sheet
    float sheet = 0.0;
    if (vFly < 0.5 && uLoose < 0.5) {
      for (int n = 0; n < 8; n++) {
        vec2 k = cell + (n < 4 ? 1.0 : 2.0) * (n % 4 == 0 ? vec2(1, 0) : n % 4 == 1 ? vec2(-1, 0) : n % 4 == 2 ? vec2(0, 1) : vec2(0, -1));
        bool out_ = k.x < 0.0 || k.y < 0.0 || k.x >= dims.x || k.y >= dims.y;
        sheet += out_ || abs(top(k) - w) < 0.5 ? 0.125 : 0.0;
      }
      sheet = smoothstep(0.55, 1.0, sheet);
    }

    // Rounded edges, where the next block is lower, and hairline joints, where it is level
    bool free_ = vFly > 0.5;
    vec2 open = free_ ? vec2(1.0) : step(vec2(0.5), edge);
    vec2 clear = clamp(0.20 / size, 0.0, 1.0) * clamp(0.25 / size, 0.0, 1.0);
    float round_ = 0.055;
    vec2 tilt = smoothstep(1.0 - round_ - size, vec2(1.0), f) * open * clear;
    if (free_) tilt -= smoothstep(round_ + size, vec2(0.0), f) * clear;
    vec2 crack = vec2(line(min(f.x, 1.0 - f.x), 0.006, size.x), line(min(f.y, 1.0 - f.y), 0.006, size.y)) * clear;
    crack *= 1.0 - vec2(step(0.5, f.x) * open.x, step(0.5, f.y) * open.y);
    if (free_) crack = vec2(0.0);

    vec3 stone = marble(world + (luck - 0.5) * 0.35, max(pixel * uBlock, 0.0));
    float seen = clamp(0.16 / pixel, 0.25, 1.0);
    stone *= 1.0 + (luck - 0.5) * mix(0.20, 0.06, sheet) * seen;
    stone = mix(stone, stone * vec3(1.02, 0.99, 0.945), step(0.80, luck) * seen);
    // Some faces are polished, and some still show the saw
    float pick = cellHash(block * 1.7 + 3.0 * vKind + 1.0);
    float polish = max(smoothstep(0.45, 0.75, pick), sheet);
    float closeUp = 1.0 - smoothstep(0.006, 0.022, pixel);
    vec2 turned = pick < 0.22 ? f.yx : f;
    float saw = sin((turned.x * 74.0 + 3.0 * sin(turned.y * 2.1 + luck * 6.0)) * 2.0) * closeUp * (1.0 - polish);
    stone *= 1.0 + 0.025 * saw;
    stone *= 1.0 - 0.34 * max(crack.x, crack.y);

    vec3 n = normalize(way + S * (0.75 * tilt.x + 0.003 * saw) + T * 0.75 * tilt.y);
    // No two blocks are set quite true
    float wobble = 0.030 * (1.0 - sheet) * clamp(0.3 / pixel, 0.0, 1.0);
    vec3 nShine = normalize(n + wobble * (vec3(luck, pick, fract(luck * 37.0)) - 0.5));
    float seam;
    float risen = sunlit(world, seam);
    float facing = max(dot(n, uSun), 0.0);
    float sun = facing > 0.0 ? smoothstep(0.0, 0.08, facing) * risen * clearOf(world, way) : 0.0;
    vec3 up = vec3(0.235, 0.345, 0.545), side = vec3(0.050, 0.112, 0.282), lee = vec3(0.105, 0.138, 0.225);
    vec3 blue = max(n.z, 0.0) * up + max(n.x, 0.0) * lee + max(n.y, 0.0) * side;
    float open_ = 1.0 - shut * (vKind > 1.5 ? 0.75 : 1.0);
    bounce *= vKind > 1.5 ? 0.35 : vKind < 0.5 ? 0.5 : 1.0;
    float lean = mix(slope(), 0.6, uAlone);
    vec3 light = blue * open_ * mix(0.60, 1.0, uBeam.x) + bounce * (0.05 + 0.13 * risen * lean) + SUN * (vKind < 0.5 ? vec3(0.55, 0.69, 0.96) : vec3(1.20, 1.09, 0.96)) * facing * sun * mix(0.72, 1.0, open_);
    light *= mix(0.55, 1.30, lean);
    // While the blocks pour in, the first rose light rolls over whatever stands out
    float swell = 0.5 + 0.5 * sin((world.z - 0.5 * (world.x + world.y)) * 0.105 + 0.5 * sin((world.y - world.x) * 0.045 + uTime * 0.5) - uTime * 1.9);
    float crest = smoothstep(-16.0, 12.0, dot(world, vec3(1.0)) - uCrest) * (0.22 + 1.25 * swell * swell) * uBeam.w * (1.0 - clamp(risen, 0.0, 1.0));
    light += vec3(1.55, 0.74, 0.44) * crest * (vKind < 0.5 ? 0.42 : vKind < 1.5 ? 0.95 : 0.03) * open_;
    if (vFly > 0.5) light += vec3(0.95, 0.50, 0.20) * uBeam.w * (vKind < 0.5 ? 0.25 : vKind < 1.5 ? 0.7 : 0.05);
    // Light goes a little way into marble and comes out round the corner
    vec2 in_ = exp(-(1.0 - f) / 0.16) * open * clamp(0.5 / size, 0.0, 1.0);
    float warm = vKind < 0.5 ? in_.x : vKind < 1.5 ? 0.0 : in_.y;
    light += SUN * vec3(0.20, 0.12, 0.08) * warm * sun;
    light += vec3(1.1, 0.36, 0.14) * seam * (0.3 + facing);
    vec3 c = stone * light;

    vec3 eye = toEye(world);
    vec3 r = reflect(-eye, nShine);
    float glance = mix(0.05, 0.16, sheet) + 0.95 * pow(clamp(1.0 - dot(nShine, eye), 0.0, 1.0), 4.0);
    float shine = mix(0.25, 1.0, polish) * open_;
    // The polish mirrors the sky, and the glow round the sun
    float glow = max(dot(r, uSun), 0.0);
    vec3 mirrored = sky(r.z < 0.0 ? r * vec3(1, 1, -0.4) : r) * 1.3 + SUN * vec3(1.0, 0.85, 0.75) * mix(0.9, 1.3, sheet) * pow(glow, mix(5.0, 2.5, sheet)) * uBeam.x;
    c = mix(c, mirrored, min(0.85 * glance, 0.6) * shine);
    c += SUN * pow(glow, mix(14.0, 120.0, polish)) * (0.05 + 0.22 * polish) * sun;

    // Here and there an edge throws the sun at us
    vec2 rim = smoothstep(1.0 - 1.1 * size - 0.02, vec2(1.0), f) * open;
    float flash = step(0.955, cellHash(block + 31.0 * vKind)) * smoothstep(0.0, 0.8, sin(luck * 90.0 + dot(eye, vec3(37.0, -53.0, 41.0))));
    c += SUN * sun * max(rim.x, rim.y) * clear.x * (0.10 + 8.0 * flash * smoothstep(0.03, 0.08, pixel));

    // Inlaid squares on the floor show where a pile may stand
    if (uLoose > 0.5 && vKind < 0.5 && w < 0.5) {
      ivec2 k = ivec2(cell);
      float me = texelFetch(uTrays, k, 0).r;
      float gold = 0.0;
      if (texelFetch(uTrays, k + ivec2(1, 0), 0).r != me) gold = max(gold, line(1.0 - f.x, 0.035, size.x));
      if (texelFetch(uTrays, k + ivec2(0, 1), 0).r != me) gold = max(gold, line(1.0 - f.y, 0.035, size.y));
      if (cell.x > 0.0 && texelFetch(uTrays, k - ivec2(1, 0), 0).r != me) gold = max(gold, line(f.x, 0.035, size.x));
      if (cell.y > 0.0 && texelFetch(uTrays, k - ivec2(0, 1), 0).r != me) gold = max(gold, line(f.y, 0.035, size.y));
      c = mix(c, vec3(0.95, 0.44, 0.10) * (light * 0.7 + 0.15), gold * 2.0 * (uLoose - 0.5));
    }

    vec2 flat_ = vec2((vAt.y - vAt.x) * 0.8660254, vAt.z - 0.5 * (vAt.x + vAt.y));
    if (uFocus.w > 0.0) {
      vec2 o = abs(flat_ - uFocus.xy);
      float far_ = max(o.x / 0.8660254, o.y + o.x * 0.5773503 * 1.0) - uFocus.z;
      c *= 1.0 - 0.86 * uFocus.w * smoothstep(0.0, 0.12, far_);
    }
    if (uCircle.x > 0.0) {
      // A circle only for somebody who looks along the diagonal
      vec2 o = flat_ - uCentre;
      float e = sqrt(uArctic.x * o.x * o.x + 2.0 * uArctic.y * o.x * o.y + uArctic.z * o.y * o.y);
      float d = abs(e - 1.0) / max(fwidth(e), 1e-5);
      float round2 = fract(atan(o.x, o.y) / 6.2831853 + 1.0);
      float head = uCircle.y - round2;
      float on = smoothstep(0.0, 0.01, head) * uCircle.x;
      c = mix(c, vec3(2.3, 1.15, 0.28) * (1.0 + 1.6 * exp(-max(head, 0.0) * 30.0) * step(uCircle.y, 1.01)), on * (1.0 - smoothstep(0.9, 1.9, d)));
      c += vec3(0.5, 0.26, 0.08) * on * exp(-d * 0.22) * 0.5;
    }
    if (uMark.w > 0.5) {
      vec3 here = uMark.w < 1.5 ? block : block + way;
      if (all(lessThan(abs(here - uMark.xyz), vec3(0.3)))) {
        float rim = max(line(min(f.x, 1.0 - f.x), 0.05, size.x), line(min(f.y, 1.0 - f.y), 0.05, size.y));
        c = mix(c, uMark.w < 1.5 ? vec3(2.0, 1.15, 0.40) : vec3(0.35, 1.25, 1.55), (0.22 + 0.68 * rim) * uPulse);
      }
    }
    if (uMirror > 0.5 && world.z < uPool) discard;
    gl_FragColor = vec4(max(air(c, world, 0.00085), 0.0), 1.0);
  }
`;

/** For the picture that the sun sees, only the distance counts */
export const SHADE_FRAGMENT = /* glsl */ `
  void main() { gl_FragColor = vec4(1.0); }
`;

export const QUARRY_VERTEX = /* glsl */ `
  attribute vec3 aWay;
  attribute vec4 aSpot; // how open it lies, where its wall begins and ends, and whether it is rock, iron or the mouth of a cave
  attribute vec4 aRect; // the mouth of the cave
  varying vec3 vAt;
  varying vec4 vSpot;
  flat varying vec3 vWay;
  flat varying vec4 vRect;
  void main() {
    vAt = position;
    vWay = aWay;
    vSpot = aSpot;
    vRect = aRect;
    gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
  }
`;
export const QUARRY_FRAGMENT = /* glsl */ `
  ${COMMON}
  varying vec3 vAt;
  varying vec4 vSpot;
  flat varying vec3 vWay;
  flat varying vec4 vRect;
  float cut(float t, float wide, float pixel) { float d = abs(fract(t) - 0.5); return exp(-d / (wide + pixel)) * wide / (wide + pixel); }
  void main() {
    if (uMirror > 0.5 && vAt.z < uPool) discard;
    vec3 p = vAt;
    vec3 dx = dFdx(p), dy = dFdy(p);
    float pixel = max(length(dx), length(dy));
    vec3 eye = toEye(p);
    vec3 n = normalize(cross(dx, dy));
    if (dot(n, eye) < 0.0) n = -n;
    if (vSpot.w < 0.5 && dot(n, vWay) > 0.6) n = normalize(n + vWay);
    bool level = vWay.z > 0.5;
    float across = abs(vWay.x) > 0.5 ? p.y : p.x;
    float open_ = vSpot.x;
    vec3 stone = marble(p * 0.55 + 31.0, pixel * 0.55);
    vec3 rough = texture(uNoise, p * 0.021).rgb, grit = texture(uNoise, p * 0.13).rgb;
    float shine = 0.0;
    if (vSpot.w > 1.5) {
      // Look into the cave: a square room with a floor, pale near the mouth and black at the back
      vec3 d = -eye;
      float into = -dot(d, vWay), side = abs(vWay.x) > 0.5 ? d.y : d.x;
      vec2 at = vec2(across, p.z), go = vec2(side, d.z) / max(into, 0.02);
      vec2 ends = mix(vRect.xz, vRect.yw, step(0.0, go));
      vec2 t = (ends - at) / (go + vec2(1e-5));
      float deep = min(min(t.x, t.y), 46.0);
      vec3 hit = p + (d / max(into, 0.02)) * deep;
      vec3 wall = marble(hit * 0.55 + 31.0, 0.3) * (0.75 + 0.5 * texture(uNoise, hit * 0.05).r);
      float floor_ = t.y < t.x && go.y < 0.0 ? 1.0 : 0.45;
      // Somebody has hung up a lamp
      vec2 middle = vec2(0.5 * (vRect.x + vRect.y), 0.72 * vRect.w + 0.28 * vRect.z);
      vec3 gap = vec3((abs(vWay.x) > 0.5 ? hit.y : hit.x) - middle.x, hit.z - middle.y, deep - 13.0);
      vec3 lamp = vec3(1.0, 0.50, 0.17) * 2.2 / (3.0 + 0.45 * dot(gap, gap));
      vec3 c = wall * (vec3(0.14, 0.19, 0.31) * floor_ * exp(-deep * 0.16) + lamp);
      gl_FragColor = vec4(mix(air(c, p, 0.0030), DARK, uAlone), 1.0);
      return;
    }
    if (vSpot.w > 0.5) {
      stone = vec3(0.16, 0.10, 0.075);
      n = vWay;
    } else if (level) {
      // Dust and broken stone lie on the ledges, and wheels have worn tracks in them
      stone = mix(stone, vec3(0.80, 0.775, 0.73) * (0.80 + 0.35 * grit.r), 0.55 + 0.35 * smoothstep(0.35, 0.7, rough.r));
      n = normalize(n + 0.30 * (grit - 0.5) * vec3(1, 1, 0) + 0.25 * (rough - 0.5) * vec3(1, 1, 0));
    } else {
      float below = vSpot.z - p.z, tall = vSpot.z - vSpot.y;
      // Each bed of blocks was cut on its own: long level saw lines, and upright ones that stop at them
      float bed = p.z / 6.0 + 0.03 * sin(across * 0.05);
      float row = floor(bed);
      float post = across / 11.0 + 0.37 * lot(row) + 0.5;
      float column = floor(post);
      float tone = lot(row * 7.0 + column * 3.0 + vWay.x * 5.0);
      stone *= 0.80 + 0.28 * tone;
      stone = mix(stone, vec3(0.62, 0.655, 0.70), 0.35 * step(0.72, lot(row * 3.0 + column * 11.0)));
      float lines_ = max(cut(bed + 0.5, 0.012, pixel / 6.0), 0.7 * cut(post + 0.5, 0.006, pixel / 11.0));
      stone *= 1.0 - 0.75 * lines_;
      // The wire leaves fine arcs, the drill leaves half pipes
      float fine = clamp(0.16 / pixel - 0.3, 0.0, 1.0);
      stone *= 1.0 + 0.05 * fine * sin((p.z + 0.012 * pow(mod(across, 11.0) - 5.0, 2.0)) * 11.0);
      float drilled = step(0.90, lot(row * 5.0 + column + 9.0)) * smoothstep(0.2, 0.5, fract(bed));
      stone *= 1.0 - 0.30 * drilled * clamp(0.30 / pixel - 0.3, 0.0, 1.0) * pow(abs(sin(across * 2.9)), 6.0);
      // Rain has carried rust and soot down the old faces
      vec3 streak = texture(uNoise, vec3(across * 0.034, p.z * 0.0035, 0.1 + vWay.x * 0.4)).rgb;
      vec3 thin = texture(uNoise, vec3(across * 0.16, p.z * 0.007, 0.6)).rgb;
      float run = exp(-below / (14.0 + 30.0 * streak.b));
      float old = smoothstep(36.0, 110.0, tall);
      stone = mix(stone, vec3(0.50, 0.335, 0.205), (0.24 + 0.10 * old) * smoothstep(0.52, 0.80, 0.65 * streak.r + 0.35 * thin.r) * (0.35 + 0.65 * run));
      stone = mix(stone, vec3(0.24, 0.255, 0.29), (0.30 + 0.15 * old) * smoothstep(0.52, 0.78, 0.55 * streak.g + 0.45 * thin.g) * run);
      // Above the first cut is the mountain’s own weathered skin
      float skin = old * (1.0 - smoothstep(5.0, 12.0, below + 9.0 * (rough.g - 0.5) + 4.0 * (grit.g - 0.5)));
      stone = mix(stone, mix(vec3(0.30, 0.285, 0.27), vec3(0.47, 0.44, 0.40), grit.b), 0.85 * skin);
      n = normalize(n + (0.10 + 0.7 * skin) * (grit - 0.5) + 0.06 * (rough - 0.5));
      // Dust at the foot
      stone = mix(stone, vec3(0.82, 0.79, 0.74), 0.55 * exp(-(p.z - vSpot.y) / 1.2) * smoothstep(0.3, 0.6, grit.r));
      // Wet where it meets the water
      float wet = 1.0 - smoothstep(0.2, 1.5, p.z - uPool + (grit.g - 0.5));
      stone *= mix(vec3(1.0), vec3(0.42, 0.52, 0.53), wet);
      shine = 0.3 + wet;
    }
    float seam;
    float facing = max(dot(n, uSun), 0.0);
    float sun = sunlit(p, seam);
    sun *= facing > 0.0 ? clearOf(p, vWay) : 0.0;
    vec3 blue = max(n.z, 0.0) * vec3(0.24, 0.33, 0.49) + max(n.x, 0.0) * vec3(0.110, 0.145, 0.235) + max(n.y, 0.0) * vec3(0.135, 0.205, 0.345);
    // Close to the pool the water throws some of its colour back
    vec3 bounce = vec3(0.10, 0.085, 0.07) * (1.0 - open_) * uBeam.x + vec3(0.0, 0.06, 0.065) * exp(-max(p.z, 0.0) / 9.0) * (level ? 0.0 : 1.0);
    vec3 light = blue * open_ * open_ * mix(0.60, 1.0, uBeam.x) + bounce + SUN * facing * sun * 0.92;
    vec3 c = stone * light;
    vec3 r = reflect(-eye, n);
    c += sky(vec3(r.xy, abs(r.z))) * shine * 0.5 * pow(1.0 - max(dot(n, eye), 0.0), 4.0) * open_;
    gl_FragColor = vec4(mix(max(air(c, p, 0.0030), 0.0), DARK, uAlone), 1.0);
  }
`;

const RELIEF = /* glsl */ `
  vec2 hash2(vec2 p) { p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3))); return -1.0 + 2.0 * fract(sin(p) * 43758.5453); }
  float noise2(vec2 p) {
    vec2 i = floor(p), f = fract(p), u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
    return mix(mix(dot(hash2(i), f), dot(hash2(i + vec2(1, 0)), f - vec2(1, 0)), u.x), mix(dot(hash2(i + vec2(0, 1)), f - vec2(0, 1)), dot(hash2(i + 1.0), f - 1.0), u.x), u.y);
  }
  float ridges(vec2 p) {
    p += 0.35 * vec2(noise2(p * 0.9 + 5.0), noise2(p * 0.9 + 17.0));
    float sum = 0.0, size = 0.55, last = 1.0;
    for (int n = 0; n < 9; n++) {
      float r = 1.0 - abs(noise2(p)) * 1.75;
      r *= r;
      sum += r * size * last;
      last = clamp(r * 1.25, 0.0, 1.0);
      size *= 0.50;
      p = mat2(1.62, 1.18, -1.18, 1.62) * p + 3.1;
    }
    return sum;
  }
`;
/** Rounds from the quarry’s edge to the horizon: u turns, v goes out */
const POLAR = /* glsl */ `
  const float SPREAD = 2.3;
  vec2 place(vec2 uv) { float a = 3.9269908 + (uv.x - 0.5) * 2.0 * SPREAD; float r = 62.0 * pow(50.0, uv.y); return r * vec2(cos(a), sin(a)); }
`;
export const LAND_BAKE = /* glsl */ `
  precision highp float;
  varying vec2 vScreen;
  ${RELIEF}
  ${POLAR}
  void main() {
    vec2 uv = vScreen * 0.5 + 0.5;
    vec2 p = place(uv);
    float r = length(p), a = (uv.x - 0.5) * 2.0;
    float far_ = smoothstep(180.0, 1300.0, r);
    float high = mix(50.0, 270.0, far_);
    // The range is lower in the middle and has its summit to the right of it
    float shape = 0.62 + 0.55 * exp(-pow((a + 0.03) / 0.085, 2.0)) + 0.34 * exp(-pow((a + 0.20) / 0.10, 2.0)) + 0.22 * exp(-pow((a - 0.43) / 0.07, 2.0)) - 0.20 * exp(-pow((a - 0.20) / 0.08, 2.0));
    float h = ridges(p / 620.0 + vec2(3.7, 1.9));
    float z = mix(36.0, 20.0, far_) * smoothstep(90.0, 300.0, r) - 9.0 * (1.0 - smoothstep(70.0, 260.0, r)) + high * mix(0.9, shape, far_) * mix(0.75 * h, h, far_) * mix(0.22, 1.0, smoothstep(105.0, 320.0, r));
    z *= 1.0 - 0.75 * smoothstep(1700.0, 3000.0, r);
    // A lake lies between it and the quarry, and on both sides it runs down into the water
    z -= 70.0 * (1.0 - smoothstep(420.0, 820.0, r + 160.0 * (h - 0.5)));
    z -= 90.0 * smoothstep(0.72, 0.98, abs(a) + 0.10 * (h - 0.5));
    gl_FragColor = vec4(z, 0.0, 0.0, 1.0);
  }
`;
export const LAND_VERTEX = /* glsl */ `
  precision highp float;
  uniform sampler2D uLand;
  varying vec3 vAt;
  varying vec2 vUv2;
  ${POLAR}
  void main() {
    vec2 uv = position.xy;
    vUv2 = uv;
    vAt = vec3(place(uv), texture(uLand, uv).r);
    gl_Position = projectionMatrix * viewMatrix * vec4(vAt, 1.0);
  }
`;
export const LAND_FRAGMENT = /* glsl */ `
  ${COMMON}
  uniform sampler2D uLand;
  varying vec3 vAt;
  varying vec2 vUv2;
  ${POLAR}
  vec3 at(vec2 uv) { return vec3(place(uv), texture(uLand, uv).r); }
  void main() {
    vec2 e = vec2(1.0) / vec2(textureSize(uLand, 0));
    vec3 n = normalize(cross(at(vUv2 + vec2(e.x, 0)) - at(vUv2 - vec2(e.x, 0)), at(vUv2 + vec2(0, e.y)) - at(vUv2 - vec2(0, e.y))));
    if (n.z < 0.0) n = -n;
    vec3 grit = texture(uNoise, vAt * 0.006).rgb;
    vec3 fine = texture(uNoise, vAt * 0.03).rgb;
    vec3 finer = texture(uNoise, vAt * 0.11).rgb;
    n = normalize(n + 0.16 * (grit - 0.5) + 0.34 * (fine - 0.5) + 0.26 * (finer - 0.5));
    float snow = smoothstep(0.44, 0.52, n.z + 0.08 * (grit.r - 0.5) + 0.20 * smoothstep(150.0, 420.0, vAt.z) - 0.14);
    vec3 rock = mix(vec3(0.15, 0.165, 0.20), vec3(0.29, 0.285, 0.30), fine.g);
    vec3 stone = mix(rock, vec3(0.86, 0.88, 0.92), snow);
    // The track to the quarry climbs the lower slope in hairpins
    float climb = (length(vAt.xy) - 540.0) / 260.0, round_ = atan(-vAt.y, -vAt.x) - 0.84;
    float bends = abs(fract(climb * 3.5) * 2.0 - 1.0) * 2.0 - 1.0;
    float off = abs(round_ - bends * 0.055 * (1.15 - 0.6 * climb)) * 1000.0;
    stone = mix(stone, vec3(0.10, 0.09, 0.085), 0.95 * (1.0 - smoothstep(2.5, 5.0, off)) * step(0.0, climb) * step(climb, 1.0));
    // First light is on the summits only
    float lit = smoothstep(60.0, 190.0, vAt.z + 40.0 * (grit.b - 0.5)) * (0.25 + 0.75 * uBeam.x);
    float facing = max(dot(n, normalize(vec3(uSun.xy, 0.24))), 0.0);
    vec3 light = vec3(0.20, 0.28, 0.52) * (0.45 + 0.55 * n.z) + SUN * vec3(1.95, 1.22, 0.92) * facing * lit;
    vec3 c = stone * light;
    float away = length(vAt.xy);
    c = mix(c, mix(vec3(0.125, 0.170, 0.300), vec3(0.255, 0.225, 0.325), smoothstep(40.0, 420.0, vAt.z)), (1.0 - exp(-away * 0.00036)) * mix(1.0, 0.62, smoothstep(80.0, 480.0, vAt.z)));
    c = mix(c, vec3(0.165, 0.195, 0.325), 0.55 * exp(-max(vAt.z - 30.0, 0.0) * 0.030) * smoothstep(150.0, 500.0, away));
    gl_FragColor = vec4(mix(max(c, 0.0), DARK, min(1.0, uAlone * 1.07)), 1.0);
  }
`;

export const SKY_VERTEX = /* glsl */ `
  varying vec2 vScreen;
  void main() { vScreen = position.xy; gl_Position = vec4(position.xy, 1.0, 1.0); }
`;
export const SKY_FRAGMENT = /* glsl */ `
  ${COMMON}
  uniform vec3 uRight;
  uniform vec3 uUp;
  uniform vec4 uPicture; // half the width and height of the picture at the place we look at, and where that place lies in it
  uniform float uTime;
  varying vec2 vScreen;
  void main() {
    vec2 o = (vScreen - uPicture.zw) * uPicture.xy;
    vec3 d = -normalize(uWay - uLens * (uRight * o.x + uUp * o.y));
    vec3 c = sky(d);
    if (d.z > 0.0) {
      // Long thin clouds, rose below
      vec2 q = d.xy / (d.z + 0.12);
      vec3 w = texture(uNoise, vec3(q * vec2(0.020, 0.060) + uTime * 0.00025, 0.3)).rgb;
      vec3 w2 = texture(uNoise, vec3(q * vec2(0.07, 0.21) + uTime * 0.0005, 0.7)).rgb;
      float cloud = smoothstep(0.54, 0.92, w.r * 0.72 + w2.g * 0.36) * smoothstep(0.03, 0.14, d.z) * (1.0 - smoothstep(0.30, 0.60, d.z));
      c = mix(c, vec3(0.50, 0.33, 0.36), 0.50 * cloud);
    }
    gl_FragColor = vec4(mix(c, DARK, min(1.0, uAlone * 1.07)), 1.0);
  }
`;

export const POOL_VERTEX = /* glsl */ `
  varying vec3 vAt;
  varying vec4 vClip;
  void main() { vAt = position; vClip = projectionMatrix * viewMatrix * vec4(position, 1.0); gl_Position = vClip; }
`;
export const POOL_FRAGMENT = /* glsl */ `
  ${COMMON}
  uniform sampler2D uImage;
  uniform float uTime;
  uniform vec2 uShore; // how far the floor in front of the box reaches
  varying vec3 vAt;
  varying vec4 vClip;
  void main() {
    vec2 q = vAt.xy;
    vec3 a = texture(uNoise, vec3(q * 0.016, uTime * 0.006)).rgb - 0.5, b = texture(uNoise, vec3(q * 0.060 + 0.4, uTime * 0.013)).rgb - 0.5;
    // Still water: here and there a breath of wind
    vec2 ripple = (a.xy * 0.35 + b.xy * 0.65) * (0.25 + 1.3 * smoothstep(0.05, 0.35, a.z));
    vec3 eye = toEye(vAt);
    vec2 uv = vClip.xy / vClip.w * 0.5 + 0.5;
    vec4 image = texture(uImage, uv + ripple * vec2(0.0025, 0.007));
    vec3 n = normalize(vec3(ripple * 0.05, 1.0));
    vec3 r = reflect(-eye, n);
    vec3 above = mix(sky(vec3(r.xy, abs(r.z))), image.rgb, image.a);
    float mirror = 0.34 + 0.66 * pow(1.0 - clamp(dot(n, eye), 0.0, 1.0), 3.0);
    // Marble dust makes the water turquoise, and paler where it is shallow
    float out_ = max(min(length(max(q - uShore, 0.0)), min(q.y + 12.0 * smoothstep(90.0, 60.0, q.x), q.x + 14.0)), 0.0);
    float shallow = exp(-min(out_, 400.0) * 0.030);
    vec3 deep = mix(vec3(0.006, 0.105, 0.145), vec3(0.070, 0.430, 0.420), shallow) * (1.0 + 0.25 * a.z);
    vec3 c = mix(deep * (0.50 + 0.35 * uBeam.x), above, mirror);
    c = air(c, vAt, 0.0016);
    gl_FragColor = vec4(mix(max(c, 0.0), DARK, uAlone), 1.0);
  }
`;

export const DUST_VERTEX = /* glsl */ `
  attribute float aLuck;
  uniform vec3 uAim;
  uniform float uSpan;
  uniform float uTime;
  uniform float uRows;
  varying float vSeen;
  void main() {
    vec3 drift = vec3(sin(uTime * 0.11 + aLuck * 40.0), cos(uTime * 0.09 + aLuck * 71.0), 0.35 * uTime * (0.3 + aLuck)) * 0.05;
    vec3 p = uAim + (fract(position + drift + uAim / uSpan * 0.5) - 0.5) * uSpan;
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
    vSeen = (0.35 + 0.65 * sin(uTime * (0.5 + aLuck) + aLuck * 50.0)) * smoothstep(0.0, 0.05 * uSpan, p.z + 0.02 * uSpan);
    gl_PointSize = uRows * (0.0016 + 0.0026 * aLuck * aLuck * aLuck) / max(gl_Position.w, 0.45);
    vSeen *= smoothstep(0.15, 0.5, gl_Position.w);
  }
`;
export const DUST_FRAGMENT = /* glsl */ `
  precision highp float;
  uniform float uBright;
  varying float vSeen;
  void main() {
    float r = length(gl_PointCoord - 0.5) * 2.0;
    gl_FragColor = vec4(vec3(1.0, 0.72, 0.42) * max(vSeen, 0.0) * uBright * pow(max(0.0, 1.0 - r), 1.5), 1.0);
  }
`;
