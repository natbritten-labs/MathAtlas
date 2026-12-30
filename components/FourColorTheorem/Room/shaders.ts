/** Half the width between the two rows of pillars, the length of a bay, and how thick a pillar is */
export const ROW = 6.7;
export const BAY = 6.2;
export const STOUT = 0.62;
/** The arches between the pillars */
export const ARCADE = { w: BAY / 2 - STOUT, b: 0, s: 5.4, r: 3.4 };
/** Where the vault springs from, how high it rises above that, and where the side walls stand */
export const SPRING = 10.4;
export const RISE = 6.6;
export const AISLE = 12.2;
/** How wide the lead and the stone bars are, from the middle to the edge */
const LEAD = 0.0155;
const BAR = 0.075;
/** Patches of the window that light the stone */
export const PATCHES = 9;

const num = (v: number) => (Number.isInteger(v) ? `${v}.0` : String(v));

// ---- drawing the window flat, into textures

/** Distances to the nearest lead, stone and joint */
export const MARK_VERTEX = /* glsl */ `
  attribute vec4 aEnds;
  attribute float aKind; // 0 lead, 1 stone, 2 joint
  uniform vec4 uBox;
  varying vec2 vAt;
  varying vec4 vEnds;
  varying float vKind;
  void main() {
    vec2 a = aEnds.xy, b = aEnds.zw, d = b - a;
    float l = length(d);
    d = l > 1e-6 ? d / l : vec2(1.0, 0.0);
    vec2 p = mix(a, b, position.x) + 0.17 * (d * (position.x * 2.0 - 1.0) + vec2(-d.y, d.x) * position.y);
    vAt = p; vEnds = aEnds; vKind = aKind;
    gl_Position = vec4((p - uBox.xy) * uBox.zw * 2.0 - 1.0, 0.0, 1.0);
  }
`;
export const MARK_FRAGMENT = /* glsl */ `
  varying vec2 vAt;
  varying vec4 vEnds;
  varying float vKind;
  void main() {
    vec2 d = vEnds.zw - vEnds.xy, q = vAt - vEnds.xy;
    float r = length(q - d * clamp(dot(q, d) / max(dot(d, d), 1e-9), 0.0, 1.0));
    gl_FragColor = vec4(vKind < 1.5 ? r : 1.0, vKind > 0.5 && vKind < 1.5 ? r : 1.0, vKind > 1.5 ? r : 1.0, 1.0);
  }
`;
export const NAME_VERTEX = /* glsl */ `
  uniform vec4 uBox;
  varying float vPiece;
  void main() {
    vPiece = position.z;
    gl_Position = vec4((position.xy - uBox.xy) * uBox.zw * 2.0 - 1.0, 0.0, 1.0);
  }
`;
export const NAME_FRAGMENT = /* glsl */ `
  varying float vPiece;
  void main() { gl_FragColor = vec4(floor(vPiece + 0.5), 0.0, 0.0, 1.0); }
`;

const NOISE = /* glsl */ `
  uniform sampler2D uNoise; // four tiling clouds
`;

/** The colour of the glass at a place in the window */
const GLASS = /* glsl */ `
  uniform sampler2D uMarks, uNames, uPieces;
  uniform vec4 uBox;      // left, bottom, 1 / width, 1 / height
  uniform vec4 uOutline;  // w, b, s, r of the opening
  uniform float uRound;
  ${NOISE}
  /** The clouds again, rounded off so that no grid shows from close by */
  vec4 soft(vec2 uv) {
    vec2 g = uv * 256.0 + 0.5, i = floor(g), f = g - i;
    f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
    return textureGrad(uNoise, (i + f - 0.5) / 256.0, dFdx(uv), dFdy(uv));
  }
  float outline(vec2 p) {
    float u = abs(p.x);
    if (uRound > 0.5) return length(vec2(u, p.y - uOutline.z)) - uOutline.w;
    float side = p.y > uOutline.z ? length(vec2(u + uOutline.w - uOutline.x, p.y - uOutline.z)) - uOutline.w : u - uOutline.x;
    return max(side, uOutline.y - p.y);
  }
  float luck(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
  /** Transmission, and in alpha how much the piece is lit up to point it out */
  vec4 glass(vec2 p, vec2 uv, out float name) {
    name = floor(textureLod(uNames, uv, 0.0).r + 0.5);
    ivec2 at = ivec2(int(mod(name, 64.0)), 2 * int(name / 64.0));
    vec4 now = texelFetch(uPieces, at, 0), was = texelFetch(uPieces, at + ivec2(0, 1), 0);
    // A new colour spreads through the glass like dye in water
    float a = luck(name) * 6.283;
    vec2 g = mat2(cos(a), -sin(a), sin(a), cos(a)) * p + 7.0 * luck(name + 0.5);
    vec4 slow = soft(g * 0.23), streak = soft(g * vec2(0.9, 0.11));
    float dye = smoothstep(slow.g - 0.12, slow.g + 0.12, now.a * 1.25 - 0.12);
    vec3 c = mix(was.rgb, now.rgb, dye);
    // Uneven thickness: where the glass is thicker it takes out more of the other colours
    float thick = 0.84 + 1.5 * slow.r * slow.r + 0.75 * (streak.g - 0.5) + 0.8 * (luck(name + 0.2) - 0.4);
    // Every batch from the furnace came out a little different
    float deep = 1.0 - min(c.r, min(c.g, c.b)) / max(c.r, max(c.g, c.b));
    c *= 1.0 + mix(0.09, 0.36, deep) * (vec3(luck(name + 0.4), luck(name + 0.6), luck(name + 0.8)) - 0.5);
    c = pow(clamp(c, 1e-4, 1.0), vec3(mix(0.75 + 0.35 * thick, clamp(thick, 0.6, 3.0), deep)));
    return vec4(c * (1.0 + 0.35 * was.a), was.a);
  }
`;

/** The light that comes out of the window, seen flat. The stone, the air and the floor all look it up here. */
export const LIT_FRAGMENT = /* glsl */ `
  varying vec2 vUv;
  uniform float uDim;
  ${GLASS}
  void main() {
    vec2 p = uBox.xy + vUv / uBox.zw;
    float name;
    vec4 c = glass(p, vUv, name);
    vec4 d = texture2D(uMarks, vUv);
    float open = smoothstep(${num(LEAD - 0.004)}, ${num(LEAD + 0.010)}, d.r) * smoothstep(${num(BAR - 0.01)}, ${num(BAR + 0.01)}, d.g) * smoothstep(-0.02, -0.04, outline(p));
    // Old glass bends the light a little, which gathers it into brighter and darker places
    float a = texture2D(uNoise, p * 0.31).b, b = texture2D(uNoise, p * 0.9 + 0.3).a;
    float gather = 0.42 + 1.15 * smoothstep(0.25, 0.8, a) * (0.45 + 1.1 * b);
    gl_FragColor = vec4(c.rgb * open * gather * mix(1.0, 0.13 + 1.3 * c.a, uDim), 1.0);
  }
`;
export const FLAT_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

/** Sunlight through the window, and what stands in its way */
const SUN = /* glsl */ `
  uniform sampler2D uLit;
  uniform vec4 uBox;
  uniform vec3 uSun;    // the way the light travels, into the nave
  uniform float uPower;
  uniform vec3 uGold;   // the colour of the sunlight itself
  const float ROW = ${num(ROW)}, BAY = ${num(BAY)}, STOUT = ${num(STOUT)};
  vec3 windowAt(vec2 p, float lod) { return uGold * textureLod(uLit, (p - uBox.xy) * uBox.zw, lod).rgb; }
  vec2 back(vec3 p) { return p.xy - uSun.xy * (p.z / uSun.z); }
  float arcadeArch(float u, float y) {
    return y > ${num(ARCADE.s)} ? length(vec2(u + ${num(ARCADE.r - ARCADE.w)}, y - ${num(ARCADE.s)})) - ${num(ARCADE.r)} : u - ${num(ARCADE.w)};
  }
  /** 1 where a line from p, going to the window, gets past the pillars and the walls above them */
  float past(vec3 p, vec3 to, float soft) {
    float open = 1.0;
    for (int i = 0; i < 2; i++) {
      float t = ((i == 0 ? ROW : -ROW) - p.x) / (abs(to.x) < 1e-4 ? 1e-4 : to.x);
      vec3 q = p + to * t;
      if (t < 0.75 || q.z < 0.0) continue;
      float u = abs(mod(q.z, BAY) - 0.5 * BAY);
      open *= smoothstep(soft, -soft, arcadeArch(u, q.y));
    }
    return open;
  }
`;

// ---- the stone

export const STONE_VERTEX = /* glsl */ `
  varying vec3 vAt;
  varying vec3 vFacing;
  invariant gl_Position; // drawn twice, first for the depth alone
  void main() {
    vAt = position;
    vFacing = normal;
    gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
  }
`;
export const DEPTH_FRAGMENT = /* glsl */ `
  void main() { gl_FragColor = vec4(0.0); }
`;
export const STONE_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec3 vAt;
  varying vec3 vFacing;
  uniform vec3 uEye;
  uniform vec3 uPatchAt[${PATCHES}];
  uniform vec3 uPatch[${PATCHES}];
  uniform float uFloor;   // 1 for the floor
  uniform float uCourses; // 1 where there are blocks
  ${NOISE}
  ${SUN}
  float height(vec3 p, vec3 w) {
    return dot(w, vec3(texture2D(uNoise, p.zy * 0.37).g, texture2D(uNoise, p.xz * 0.37).g, texture2D(uNoise, p.xy * 0.37).g))
      + 0.5 * dot(w, vec3(texture2D(uNoise, p.zy * 1.7).r, texture2D(uNoise, p.xz * 1.7).r, texture2D(uNoise, p.xy * 1.7).r));
  }
  void main() {
    vec3 p = vAt, n = normalize(vFacing), d = p - uEye;
    float far = length(d);
    d /= far;
    if (dot(n, d) > 0.0) n = -n;
    vec3 w = abs(n); w = w * w; w /= w.x + w.y + w.z;
    float fine = exp(-far * 0.06);
    // Tool marks and wear
    float h = height(p, w);
    vec3 px = dFdx(p), py = dFdy(p);
    vec3 r1 = cross(py, n), r2 = cross(n, px);
    float det = dot(px, r1);
    vec3 slope = (dFdx(h) * r1 + dFdy(h) * r2) * sign(det);
    n = normalize(abs(det) * n - (uFloor > 0.5 ? 0.012 : 0.03) * fine * slope);
    float tone = 0.72 + 0.55 * dot(w, vec3(texture2D(uNoise, p.zy * 0.09).b, texture2D(uNoise, p.xz * 0.09).b, texture2D(uNoise, p.xy * 0.09).b));
    // Joints between blocks, or between the slabs of the floor
    vec2 g = uFloor > 0.5 ? p.zx / vec2(1.55, 1.12) : vec2(w.x > 0.5 ? p.z : p.x, p.y) / vec2(1.1, 0.52);
    float line = 0.0, shine = 1.0, tilt = 0.5;
    if (uCourses > 0.5) {
      float row = floor(g.y);
      g.x += 0.5 * mod(row, 2.0) + 0.13 * sin(row * 7.1);
      vec2 cell = vec2(floor(g.x), row), f = abs(fract(g) - 0.5), wide = fwidth(uFloor > 0.5 ? p.zx / vec2(1.55, 1.12) : g);
      vec2 gap = (0.5 - f) / max(wide, vec2(1e-4));
      vec2 size = vec2(uFloor > 0.5 ? 0.011 : 0.008) / max(wide, vec2(1e-4));
      vec2 on = clamp(size + 0.5 - gap, 0.0, 1.0) * clamp(size * 2.0, 0.0, 1.0);
      line = max(on.x, on.y);
      float k = fract(sin(dot(cell, vec2(127.1, 311.7))) * 43758.5);
      tone *= 0.74 + 0.5 * k;
      shine = 0.6 + 0.8 * fract(k * 7.3);
      tilt = k;
    }
    vec3 stone = vec3(0.47, 0.45, 0.42) * tone * (1.0 - 0.6 * line);

    // The sun, through the window. Shadows soften the farther they fall.
    vec2 q = back(p);
    float away = p.z / uSun.z, e = 0.006 + away * 0.0052, lod = clamp(log2(1.0 + away * 0.22), 0.0, 4.0);
    // Worn slabs lie at slightly different angles, and their hollows break up the edges of the light
    q += away * (0.007 * (vec2(tilt, fract(tilt * 5.7)) - 0.5) + 0.007 * (vec2(h, texture2D(uNoise, p.xz * 0.9 + 0.4).b) - 0.6)) * uFloor;
    vec3 sun = vec3(0.0);
    vec2 u1 = (q - uBox.xy) * uBox.zw;
    if (dot(n, uSun) < 0.0 && all(greaterThan(u1, vec2(0.0))) && all(lessThan(u1, vec2(1.0)))) {
      sun = 0.16 * windowAt(q, lod);
      for (int i = 0; i < 7; i++) {
        float a = float(i) * 2.39996 + 0.5;
        sun += 0.12 * windowAt(q + e * sqrt((float(i) + 1.0) / 7.0) * vec2(cos(a), sin(a)), lod);
      }
    }
    // A pillar shades its own far side
    vec2 off = vec2(p.x - sign(p.x) * ROW, mod(p.z + 0.5 * BAY, BAY) - 0.5 * BAY);
    float near = length(off), self1 = near < 0.95 && uFloor < 0.5 && p.y < ${num(SPRING)} ? smoothstep(-0.25, 0.15, dot(off, -normalize(uSun.xz)) / max(near, 0.01)) : 1.0;
    vec3 light = sun * max(dot(n, -uSun), 0.0) * past(p, -uSun, 0.06) * self1 * uPower * 3.1;

    // The window itself is a wide soft lamp, and so are the pools of light on the floor
    vec3 lamp = vec3(0.0);
    for (int i = 0; i < ${PATCHES}; i++) {
      vec3 v = uPatchAt[i] - p;
      float r2 = dot(v, v);
      v /= sqrt(r2);
      lamp += uPatch[i] * max(dot(n, v), 0.0) * max(-v.z, 0.0) / (r2 + 3.0);
      if (uFloor < 0.5) {
        vec3 pool = uPatchAt[i] + uSun * (uPatchAt[i].y / -uSun.y);
        v = pool - p;
        r2 = dot(v, v);
        v /= sqrt(r2);
        lamp += 1.1 * uPatch[i] * (0.15 + max(dot(n, v), 0.0)) * max(-v.y, 0.0) / (r2 + 4.0) * step(abs(pool.x), ${num(AISLE)});
      }
    }
    // By now it has bounced off so much stone that little of its colour is left
    lamp = mix(vec3(1.0, 0.90, 0.76) * dot(lamp, vec3(0.3, 0.5, 0.2)), lamp, 0.55);
    light += lamp * lamp / (lamp + 0.06) * uPower * 0.42;
    // Less light finds its way to the foot of a pillar, or behind the row
    if (uFloor > 0.5) light *= 0.35 + 0.65 * smoothstep(0.7, 1.9, near);
    light *= mix(1.0, 0.45, smoothstep(ROW, ROW + 1.5, abs(p.x)));
    light += vec3(0.0022, 0.0024, 0.0030) * (0.6 + 0.4 * n.y);
    vec3 c = stone * light;

    if (uFloor > 0.5) {
      // Centuries of feet have polished the floor. It mirrors the window, more so at a low angle.
      vec3 m = reflect(d, normalize(vec3(n.x * 0.5, n.y, n.z * 0.5)));
      if (m.z < -0.01) {
        float t = p.z / -m.z;
        vec2 s = p.xy + m.xy * t;
        float up = 1.0 - max(dot(-d, vec3(0.0, 1.0, 0.0)), 0.0);
        float f = (0.05 + 0.75 * pow(up, 4.0)) * shine * (0.55 + 0.7 * texture2D(uNoise, p.xz * 0.21).r);
        vec3 seen = windowAt(s, 2.9 + 1.6 * smoothstep(1.0, 14.0, t) + 0.8 * texture2D(uNoise, p.xz * 0.6).g);
        c += seen * f * 0.62 * uPower * past(p, m, 0.12) * (1.0 - line);
      }
    }
    gl_FragColor = vec4(c, far);
  }
`;

// ---- the glass, seen from inside

export const GLASS_VERTEX = STONE_VERTEX;
export const GLASS_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec3 vAt;
  uniform vec3 uEye, uSun;
  uniform float uPower, uDim, uClock;
  uniform vec3 uGold;
  ${GLASS}
  /** The sun behind old glass: a small hot disc in a wide glow */
  float glare(vec3 way) {
    float f = max(dot(normalize(way), -uSun), 0.0);
    return 1.5 * pow(f, 9.0) * (1.0 - 0.35 * uSun.z * uSun.z * uSun.z * uSun.z) + 1.3 * pow(f, 80.0) + 5.0 * pow(f, 1400.0);
  }
  void main() {
    vec2 p = vAt.xy, uv = (p - uBox.xy) * uBox.zw;
    vec3 d = vAt - uEye;
    float far = length(d);
    d /= far;
    float pixel = max(length(fwidth(p)) * 0.7, 1e-5);
    float close = smoothstep(0.012, 0.002, pixel);
    // The glass is not flat, so what is behind it swims
    float name;
    name = floor(textureLod(uNames, uv, 0.0).r + 0.5);
    vec2 g = p * 1.9 + 5.0 * luck(name);
    vec4 n0 = soft(g * 0.35);
    // Slow ripples from when the sheet was drawn, and finer ones across them
    vec2 bend = 0.35 * (vec2(luck(name + 0.1), luck(name + 0.7)) - 0.5);
    float turn = 6.283 * luck(name + 0.9), size1 = 7.0, high = 0.30;
    for (int i = 0; i < 5; i++) {
      vec2 dir = vec2(cos(turn), sin(turn));
      bend += dir * high * cos(dot(dir, p) * size1 + 2.2 * sin(dot(dir.yx, p) * size1 * 0.43 + turn) + 3.0 * n0.b);
      turn += 2.1; size1 *= 1.72; high *= 0.58;
    }
    vec4 c = glass(p, uv, name);
    vec4 marks = texture2D(uMarks, uv);
    // Bubbles, caught when the glass was made
    float glint = 0.0;
    if (close > 0.0) {
      vec2 b = p * 13.0 + 3.0 * luck(name + 0.3), cell = floor(b - 0.5);
      for (int j = 0; j < 4; j++) {
        vec2 k = cell + vec2(float(j % 2), float(j / 2));
        float r = luck(dot(k, vec2(1.7, 9.3)));
        if (r < 0.62) continue;
        vec2 o = b - k - vec2(luck(r * 91.0), luck(r * 57.0));
        o.x *= 1.0 + 1.2 * luck(r * 23.0);
        float size = 0.03 + 0.17 * pow(luck(r * 37.0), 3.0), q = length(o) / size;
        glint += (1.5 * exp(-pow((q - 0.92) * 5.0, 2.0)) * (0.35 + 0.65 * smoothstep(-0.6, 1.0, dot(normalize(o + 1e-4), vec2(-0.5, 0.85)))) - 0.3 * smoothstep(1.0, 0.7, q)) * step(q, 1.6);
      }
    }
    float lead = marks.r - ${num(LEAD)}, bar = marks.g - ${num(BAR)}, rim = max(min(lead, bar), 0.0);
    vec2 e = vec2(1.0 / uBox.z, 1.0 / uBox.w) * 0.0009;
    vec2 tilt = vec2(texture2D(uMarks, uv + vec2(e.x * uBox.z, 0.0)).r - marks.r, texture2D(uMarks, uv + vec2(0.0, e.y * uBox.w)).r - marks.r) / e;
    // The cut edge of a piece is a small prism
    float edge = exp(-rim / 0.011) * close;
    bend += tilt * edge * 1.3;
    // The sky outside, brightest round the sun
    vec3 way = normalize(d + vec3(bend * mix(0.14, 0.26, close), 0.0));
    float sky = 0.24 + 0.18 * smoothstep(-0.1, 0.7, way.y);
    // Trees and clouds, far out of focus
    vec2 out1 = way.xy / max(-way.z, 0.2);
    float cloud = soft(out1 * 0.05 + 0.1).b, leaf = soft(out1 * 0.12).g;
    float tree = smoothstep(0.02, -0.22, out1.y + 0.55 * (cloud - 0.5) + 0.28 * (leaf - 0.5));
    sky *= mix(1.0, (0.75 + 0.8 * cloud) * mix(1.0, 0.35 + 0.5 * leaf, tree), 0.35 + 0.6 * close);
    // Red bends least and blue most
    float split = 0.012 + 0.05 * edge;
    vec2 lean1 = normalize(bend + 1e-4);
    vec3 fire = vec3(glare(way - vec3(lean1 * split, 0.0)), glare(way), glare(way + vec3(lean1 * split, 0.0)));
    float grainy = 0.80 + 0.40 * n0.g + close * (1.1 * (soft(g * vec2(0.6, 0.05)).r - 0.5) + dot(bend, vec2(0.16, 0.26)) * (1.0 - edge));
    vec3 behind = max(vec3(sky) + fire, 0.02) * clamp(grainy, 0.25, 1.9);
    // Sparks where a bubble or a streak catches the sun
    float spark = pow(max(soft(g * vec2(2.6, 0.5) + 0.3).a, 0.0), 9.0) * close * min(fire.g, 2.0);
    vec3 light = c.rgb * uGold * behind * (1.0 + close * glint * (1.0 + 0.8 * min(fire.g, 2.0))) + uGold * (0.5 * spark * (0.25 + c.rgb) + close * 0.10 * max(glint, 0.0) * min(fire, vec3(3.0)));
    // Glaziers' paint and old dirt darken each piece towards its lead
    light *= 0.30 + 0.70 * smoothstep(-0.004, 0.062, rim + 0.03 * (n0.a - 0.5)) + 0.9 * edge * min(fire.g, 1.0);
    light += c.a * (0.10 * c.rgb + 0.30 * exp(-rim / 0.03) * mix(vec3(1.0, 0.9, 0.7), c.rgb, 0.65));
    light *= uPower * mix(1.85, 1.35, close) * mix(1.0, 0.24 + 1.0 * c.a, uDim);

    // Lead: slim strips, H-shaped in section, with a flat worn face and soldered joints
    float across = clamp(marks.r / ${num(LEAD)}, 0.0, 1.0);
    float solder = smoothstep(0.027, 0.018, marks.b + 0.008 * (n0.b - 0.5));
    vec3 up = normalize(vec3(tilt * smoothstep(0.62, 0.95, across) * 1.6 + bend * 0.10, 1.0));
    float worn = 0.35 + 1.1 * soft(p * 2.3).a * soft(p * 0.7 + 0.2).r * 1.6;
    vec3 metal = vec3(0.030, 0.029, 0.028) * worn * (0.7 + 0.5 * up.y);
    metal += vec3(0.34, 0.31, 0.26) * pow(max(dot(up, normalize(vec3(0.30, 0.55, 0.9))), 0.0), 26.0) * (0.10 + 0.35 * solder) * worn;
    // Light creeps round the edges of the strip
    metal += 0.20 * c.rgb * uGold * pow(across, 6.0) * min(behind, vec3(2.5));
    metal *= uPower * mix(1.0, 0.4, uDim);
    // Stone bars between the lights, dark against the sky
    vec2 lean = vec2(texture2D(uMarks, uv + vec2(e.x * uBox.z, 0.0)).g - marks.g, texture2D(uMarks, uv + vec2(0.0, e.y * uBox.w)).g - marks.g) / e;
    float part = clamp(marks.g / ${num(BAR)}, 0.0, 1.0);
    vec3 m = normalize(vec3(lean * smoothstep(0.25, 0.7, part) * 1.4 + bend * 0.05, 0.7));
    vec3 grit = vec3(0.50, 0.46, 0.41) * (0.55 + 0.6 * texture2D(uNoise, p * 1.3).g);
    vec3 stone = grit * (0.016 + 0.07 * max(dot(m, normalize(vec3(-0.3, -0.7, 0.45))), 0.0) + 0.06 * max(m.z, 0.0)) * uPower * mix(1.0, 0.4, uDim);
    stone += c.rgb * 0.13 * pow(part, 4.0) * uPower;

    // Lines keep a least width on the screen, so that they never break up
    float half1 = max(${num(LEAD)}, 0.62 * pixel), half2 = max(${num(BAR)}, 0.9 * pixel);
    float seen = smoothstep(half1 - 0.6 * pixel, half1 + 0.6 * pixel, marks.r);
    vec3 all = mix(mix(metal, metal * 1.35, solder), light, seen * (1.0 - solder * close));
    all = mix(stone, all, smoothstep(half2 - 0.6 * pixel, half2 + 0.6 * pixel, marks.g));
    gl_FragColor = vec4(min(all, vec3(6.0)), far);
  }
`;

// ---- the air

/** The shafts are soft, so they are worked out at half size. Alpha keeps how far each line of sight went. */
export const AIR_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec2 vScreen;
  uniform sampler2D uNave;
  uniform vec3 uEye, uRight, uUp, uAhead;
  uniform float uTan, uAspect, uClock, uHaze;
  uniform vec4 uOutline;
  uniform float uTop;
  ${NOISE}
  ${SUN}
  float grain(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
  void main() {
    vec4 nave = texture2D(uNave, vec2(vScreen.x / uAspect, vScreen.y) * 0.5 + 0.5);
    vec3 d = normalize(uAhead + uTan * (vScreen.x * uRight + vScreen.y * uUp));
    // The part of this line of sight whose air can see the sun through the window
    vec3 k = vec3(d.xy - uSun.xy * (d.z / uSun.z), 0.0), o = vec3(back(uEye), 0.0);
    vec2 lo = (vec2(-uOutline.x, uOutline.y) - o.xy) / k.xy, hi = (vec2(uOutline.x, uTop) - o.xy) / k.xy;
    vec2 a = min(lo, hi), b = max(lo, hi);
    float t0 = max(max(a.x, a.y), 0.0), t1 = min(min(b.x, b.y), nave.a - 0.02);
    if (d.z > 0.0) t1 = min(t1, (34.0 - uEye.z) / d.z);
    vec3 air = vec3(0.0);
    if (t1 > t0 && uHaze > 0.0) {
      float step1 = (t1 - t0) / float(STEPS);
      float t = t0 + step1 * grain(gl_FragCoord.xy);
      float lod = clamp(log2(step1 * length(k.xy) * 75.0) - 0.9, 1.5, 5.0);
      for (int i = 0; i < STEPS; i++) {
        vec3 p = uEye + d * t;
        // Fine rays, inside a softer beam that fills the gaps between them
        vec2 w = back(p);
        vec3 c = 0.5 * windowAt(w, lod) + 0.5 * windowAt(w, 4.6);
        float dust = texture2D(uNoise, p.xy * 0.035 + vec2(p.z * 0.021 + uClock * 0.0035, -uClock * 0.002)).r;
        dust = 0.35 + 1.3 * smoothstep(0.25, 0.8, dust);
        air += c * dust * past(p, -uSun, 0.1) * exp(-0.02 * t);
        t += step1;
      }
      air *= step1;
    }
    // Dust throws most of the light onwards, so shafts are brightest looking into the sun
    float facing = max(dot(d, -uSun), 0.0);
    air *= uHaze * uPower * (0.55 + 1.6 * facing * facing * facing);
    // Many colours along one line of sight would add up to grey
    float grey = dot(air, vec3(0.30, 0.55, 0.15));
    air = max(mix(vec3(grey), air, 1.55), 0.0);
    gl_FragColor = vec4(air, nave.a);
  }
`;

/** The church with its air. Near an edge, only air that ends at the same distance is used, so that nothing bleeds round the pillars. */
export const JOIN_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec2 vScreen;
  uniform sampler2D uNave, uAir;
  uniform float uAspect, uShow;
  void main() {
    vec2 uv = vec2(vScreen.x / uAspect, vScreen.y) * 0.5 + 0.5, size = vec2(textureSize(uAir, 0));
    vec4 nave = texture2D(uNave, uv);
    vec2 g = uv * size - 0.5, f = fract(g);
    ivec2 at = ivec2(floor(g));
    vec4 sum = vec4(0.0);
    for (int i = 0; i < 4; i++) {
      ivec2 o = ivec2(i & 1, i >> 1);
      vec4 air = texelFetch(uAir, clamp(at + o, ivec2(0), ivec2(size) - 1), 0);
      float w = (o.x == 1 ? f.x : 1.0 - f.x) * (o.y == 1 ? f.y : 1.0 - f.y) + 1e-3;
      sum += vec4(air.rgb, 1.0) * w / (0.03 + abs(air.a - nave.a) / max(nave.a, 0.1));
    }
    gl_FragColor = vec4((nave.rgb + sum.rgb / sum.a) * uShow, 1.0);
  }
`;

/** Specks of dust, which light up as they drift through a shaft */
export const DUST_VERTEX = /* glsl */ `
  attribute vec2 aLuck;
  uniform sampler2D uNave;
  uniform vec3 uEye, uRight, uUp, uAhead;
  uniform float uTan, uAspect, uClock, uShow, uSharp;
  varying vec3 vColour;
  ${SUN}
  void main() {
    vec3 box = vec3(13.0, 12.0, 26.0);
    vec3 p = position * box + uClock * vec3(0.035 * sin(aLuck.x * 40.0), -0.022 - 0.03 * aLuck.y, 0.03 * cos(aLuck.x * 70.0));
    p += 0.25 * sin(uClock * vec3(0.23, 0.17, 0.19) * (0.6 + aLuck.y) + aLuck.x * 50.0);
    p = mod(p, box) - vec3(6.5, 0.0, 0.0);
    vec3 v = p - uEye;
    float z = dot(v, uAhead);
    vec2 s = vec2(dot(v, uRight) / uAspect, dot(v, uUp)) / (z * uTan);
    vec3 c = windowAt(back(p), 2.0) * past(p, -uSun, 0.1);
    float facing = max(dot(normalize(v), -uSun), 0.0);
    // A tumbling speck flashes now and then
    float flash = 0.5 + 0.5 * sin(uClock * (0.7 + 2.0 * aLuck.y) + aLuck.x * 90.0);
    float size = clamp(0.012 / (z * uTan) * 450.0, 1.1, 7.0);
    float soft = clamp(size / 2.2, 1.0, 9.0);
    vColour = c * uPower * uShow * (0.4 + 2.2 * facing * facing) * (0.15 + 1.6 * flash * flash * flash * flash) * 1.1 / soft;
    float far = textureLod(uNave, s * 0.5 + 0.5, 0.0).a;
    gl_PointSize = 2.0 * size * uSharp;
    gl_Position = z < 0.35 || length(v) > far || max(c.r, max(c.g, c.b)) < 0.01 ? vec4(2.0, 2.0, 2.0, 1.0) : vec4(s, 0.0, 1.0);
  }
`;
export const DUST_FRAGMENT = /* glsl */ `
  varying vec3 vColour;
  void main() {
    vec2 q = gl_PointCoord * 2.0 - 1.0;
    gl_FragColor = vec4(vColour * exp(-dot(q, q) * 4.0), 1.0);
  }
`;
