/**
 * The room. Metres-like units: x to the right, y up, z towards you.
 * The end wall is z = 0 and faces you. The side wall is x = −gap, on your left. The first screen is let into it,
 * and the second stands in front, at x = 0. The sun is low outside, and its light travels level, along (1, 0, −1).
 * So a ray that passes the second screen at depth z lands on the end wall at x = z, and the light there is the
 * product of the two screens at that one place.
 */

/** What every part of the picture needs to know about the screens */
const SCREENS = /* glsl */ `
  uniform sampler2D uFirst, uSecond;
  uniform vec2 uCells;   // cells across and down
  uniform float uCell;   // the size of one
  uniform vec2 uCorner;  // left end and top of the pierced part, as it falls on the wall
  uniform float uGap;
  uniform float uShift;  // how far the second screen is out of line, in cells
  uniform float uSun;
  const float R = 0.41;     // of a hole, in cells
  const float THICK = 0.13; // of a sheet, in cells
  // Plain metal around the holes, in cells. The first sheet is larger, so that it shows behind the second.
  const float RIM = 4.0;
  const vec2 WIDE = vec2(64.0, 40.0);

  float cellAt(sampler2D screen, vec2 cell) {
    if (cell.x < 0.0 || cell.y < 0.0 || cell.x >= uCells.x || cell.y >= uCells.y) return 0.0;
    return texelFetch(screen, ivec2(cell), 0).r;
  }
  /** Sunlight that gets through one sheet: it has to clear both ends of a slanting hole */
  float through(sampler2D screen, vec2 q, vec2 soft) {
    float open = cellAt(screen, floor(q));
    if (open < 0.1) return 0.0;
    vec2 f = fract(q) - 0.5;
    float d = max(length(f - vec2(THICK * 0.5, 0.0)), length(f + vec2(THICK * 0.5, 0.0))) - R;
    vec2 n = f / max(length(f), 1e-3);
    float s = length(soft * n);
    return smoothstep(s, -s, d);
  }
  vec2 onWall(vec2 p) { return vec2(p.x - uCorner.x, uCorner.y - p.y) / uCell; }
  /** How far inside its cut edge a place on the second sheet is. Its top follows the arch, so the first shows behind it. */
  float within(vec2 q) {
    float u = min(abs(q.x / uCells.x - 0.5) * 2.0, 1.0);
    float high = 0.62 * pow(1.0 - pow(u, 2.4), 0.6) + 0.38 * pow(1.0 - u, 1.3);
    return RIM + min(min(q.x, uCells.x - q.x), 0.8 * (q.y - 0.25 * min(uCells.x, uCells.y) * (1.0 - high)));
  }
  bool behindSecond(vec2 q) { q.x -= uShift; return q.x > -RIM && q.x < uCells.x + RIM; }
  float sunlight(vec2 q, vec2 soft) {
    float a = through(uFirst, q, soft);
    return a > 0.0 && behindSecond(q) ? a * through(uSecond, q - vec2(uShift, 0.0), soft) : a;
  }
`;

export const FLAT_VERTEX = /* glsl */ `varying vec2 vUv; void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

/** Height of trowelled plaster and worn metal, made once. It repeats without a seam. */
export const GRAIN_FRAGMENT = /* glsl */ `
  varying vec2 vUv;
  float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float noise(vec2 p, float n) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
    #define H(a, b) hash(mod(i + vec2(a, b), n) + n)
    return mix(mix(H(0, 0), H(1, 0), f.x), mix(H(0, 1), H(1, 1), f.x), f.y);
  }
  float fbm(vec2 p, float n) {
    float sum = 0.0, high = 0.5;
    for (int i = 0; i < 7; i++) { sum += high * noise(p * n, n); n *= 2.0; high *= 0.52; }
    return sum;
  }
  void main() {
    vec2 warp = vec2(fbm(vUv, 3.0), fbm(vUv + 0.37, 3.0)) - 0.5;
    float broad = fbm(vUv + warp * 0.18, 4.0);
    // Trowel marks: long, faint and curved
    float marks = fbm(vec2(vUv.x + 0.25 * warp.x, vUv.y) + warp * 0.1, 7.0);
    marks = smoothstep(0.44, 0.52, marks) - 0.5 * smoothstep(0.52, 0.64, marks);
    float fine = fbm(vUv, 48.0);
    // Hairline cracks, where two slow waves cross
    float crack = smoothstep(0.012, 0.0, abs(fbm(vUv + warp * 0.3, 5.0) - 0.5)) * smoothstep(0.50, 0.60, broad);
    gl_FragColor = vec4(broad, 0.6 * broad + 0.10 * marks + 0.10 * fine - 0.05 * crack, fine, crack);
  }
`;

/** The light on the wall at low resolution, for its glow in the room and its reflection in the floor */
export const LIGHT_FRAGMENT = /* glsl */ `
  varying vec2 vUv;
  ${SCREENS}
  void main() {
    vec2 q = (vec2(vUv.x, 1.0 - vUv.y) * 2.0 - 0.5) * uCells;
    gl_FragColor = vec4(uSun * sunlight(q, vec2(0.3)));
  }
`;

export const ROOM_VERTEX = /* glsl */ `
  varying vec2 vScreen;
  void main() { vScreen = position.xy; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

export const ROOM_FRAGMENT = /* glsl */ `
  varying vec2 vScreen;
  ${SCREENS}
  uniform vec3 uEye;
  uniform mat3 uLook;     // right, up, ahead
  uniform vec4 uLens;     // half width, half height, and where the middle of the picture looks
  uniform float uPixel;
  uniform sampler2D uGrain, uGlow;
  uniform vec4 uMark;     // a dot being looked at: column, row, 0, how strongly
  uniform float uShow, uClock, uLock;
  uniform float uBlur;    // of what is close to the eye, once the camera has drawn back

  const vec3 GOLD = vec3(1.0, 0.575, 0.215);
  const vec3 PLASTER = vec3(0.80, 0.68, 0.55);

  /** The light on the wall near q, blurred */
  float glow(vec2 q, float level) {
    vec2 uv = q / uCells * 0.5 + 0.25;
    uv.y = 1.0 - uv.y;
    vec2 e = 0.35 * exp2(level) / vec2(textureSize(uGlow, 0));
    vec2 k = vec2(e.x, -e.y);
    return 0.25 * (textureLod(uGlow, uv + e, level).r + textureLod(uGlow, uv - e, level).r + textureLod(uGlow, uv + k, level).r + textureLod(uGlow, uv - k, level).r);
  }

  /** Sunlight from deep amber to pale gold, by its strength */
  vec3 sunny(float v) { return v * mix(mix(vec3(1.0, 0.40, 0.075), vec3(1.0, 0.60, 0.21), smoothstep(0.25, 1.4, v)), vec3(1.0, 0.77, 0.43), smoothstep(1.3, 3.6, v)); }

  /** One spot of light on the wall, bright in the middle and soft at the rim, a little longer than it is high */
  float spot(vec2 q, float px) {
    float lit = sunlight(q, vec2(0.13 + 0.45 * px));
    vec2 f = (fract(q) - 0.5) * vec2(0.86, 1.0);
    return lit * mix(1.75 * exp(-dot(f, f) * 9.0), 1.0, smoothstep(0.25, 0.8, px));
  }

  /** What is outside: evening sky, and its reflection in a pool */
  vec3 outside(vec3 rd) {
    // Hazy hills lie along the horizon, and below them the pool gives the sky back, darker
    float up = abs(rd.y);
    vec3 sky = mix(vec3(1.05, 0.60, 0.30), vec3(0.42, 0.46, 0.62), smoothstep(0.02, 0.20, up));
    sky = mix(sky, vec3(0.09, 0.20, 0.44), smoothstep(0.10, 0.5, up));
    sky *= mix(0.45, 1.0, smoothstep(0.0, 0.05, up));
    return sky * mix(0.5, 1.0, smoothstep(-0.03, 0.03, rd.y)) * 0.8;
  }

  /** The end wall, lit by whatever gets through both screens */
  vec3 wall(vec3 p, float foot, float blur) {
    foot += 0.03 * blur;
    vec2 uv = p.xy * 0.19;
    vec4 g = textureGrad(uGrain, uv, vec2(foot * 0.19, 0.0), vec2(0.0, foot * 0.19));
    float e = max(0.0011, foot * 0.19);
    float hx = textureLod(uGrain, uv + vec2(e, 0.0), log2(e * 1024.0)).g - textureLod(uGrain, uv - vec2(e, 0.0), log2(e * 1024.0)).g;
    float hy = textureLod(uGrain, uv + vec2(0.0, e), log2(e * 1024.0)).g - textureLod(uGrain, uv - vec2(0.0, e), log2(e * 1024.0)).g;
    vec3 n = normalize(vec3(-vec2(hx, hy) / e * 0.022, 1.0));
    vec3 paint = PLASTER * (0.62 + 0.62 * g.r) * (1.0 - 0.45 * g.a);
    paint = mix(paint, paint * vec3(0.72, 0.70, 0.74), smoothstep(0.52, 0.68, g.r));
    vec2 q = onWall(p.xy);
    float lit;
    if (blur > 0.5) lit = glow(q, blur);
    else {
      // The light comes in at a slant, so where the plaster stands out it lands a little to the left
      vec2 at = q - vec2((g.g - 0.42) * 0.045 / uCell, 0.0);
      float px = foot / uCell;
      vec2 e = vec2(0.36, 0.14) * px;
      lit = uSun * 0.25 * (spot(at + e, px * 0.6) + spot(at - e, px * 0.6) + spot(at + vec2(-e.y, e.x), px * 0.6) + spot(at + vec2(e.y, -e.x), px * 0.6));
    }
    // The sun stands behind the middle of the arch, and leaves far outside stir in front of it
    vec2 mid = (q / uCells - vec2(0.5, 0.42)) * vec2(1.25, 1.1);
    float leaves = texture2D(uGrain, q / uCells * 0.16 + vec2(uClock * 0.0011, 0.3)).r;
    lit *= mix(0.34, 1.25, exp(-dot(mid, mid) * 3.4)) * (0.45 + 1.15 * leaves);
    float slant = max(dot(n, normalize(vec3(-1.0, 0.0, 1.0))), 0.0) / 0.7071;
    vec3 c = paint * sunny(lit * 4.4 * mix(1.0, slant * slant, 0.75));
    // Light scattered from the bright part on to the rest
    float far = glow(q, 6.9);
    c += paint * GOLD * (0.15 * far) * (0.8 + 0.5 * uLock) * (0.6 + 0.4 * n.x + 0.4 * n.y);
    // A little blue from the sky, falling off with the distance from the screens
    c += paint * vec3(0.0065, 0.0150, 0.044) * (0.75 + 1.3 * exp(-p.x * 0.22)) * (0.55 + 0.45 * n.y - 0.5 * n.x);
    float corner = (1.0 - 0.75 * exp(-(p.x + uGap) * 1.8)) * (1.0 - 0.6 * exp(-p.y * 2.5));
    c *= mix(corner, 1.0, min(1.0, lit * 2.0));
    if (uMark.w > 0.0) {
      vec2 b = abs(q - 2.0 * uMark.xy - 1.0);
      float d = max(b.x, b.y) - 2.7;
      float px = foot / uCell;
      c += vec3(1.0, 0.86, 0.62) * uMark.w * 0.9 * smoothstep(0.3 + px, 0.3, abs(d));
    }
    return c;
  }

  /** What polished metal at p sees in direction r */
  vec3 around(vec3 p, vec3 r, float rough) {
    vec3 c = vec3(0.045, 0.040, 0.040) + vec3(0.05, 0.06, 0.09) * smoothstep(-0.1, 0.5, r.y);
    float t = p.z / max(-r.z, 0.3);
    c += GOLD * 1.7 * glow(onWall(p.xy + r.xy * t), rough) * smoothstep(0.35, -0.6, r.z);
    // A doorway far away on the right
    float a = r.z / max(r.x, 0.05);
    c += vec3(0.30, 0.34, 0.45) * smoothstep(0.55, 0.0, abs(a - 0.62)) * smoothstep(-0.32, 0.0, r.y) * smoothstep(0.60, 0.15, r.y) * step(0.0, r.x);
    return c;
  }

  /** Old brass, facing into the room. q is the place on it in cells. */
  vec3 brass(vec3 p, vec3 rd, vec2 q, vec2 foot, float open, float shade, float margin) {
    vec2 uv = q * 0.021;
    float lod = log2(max(foot.x, foot.y) * 0.021 * 1024.0 + 1.0);
    vec4 g = textureLod(uGrain, uv, lod);
    float e = 0.0012;
    // Fine brushing, mostly across
    float brushed = textureLod(uGrain, q * vec2(0.045, 1.9), lod + 3.6).b - 0.5;
    brushed *= smoothstep(0.5, 0.15, max(foot.x, foot.y));
    vec2 bump = vec2(textureLod(uGrain, uv + vec2(e, 0.0), lod).r - g.r, textureLod(uGrain, uv + vec2(0.0, e), lod).r - g.r) / e;
    vec2 f = fract(q) - 0.5;
    float d = length(f);
    vec2 out2 = f / max(d, 1e-3);
    float sharp = smoothstep(0.55, 0.2, max(foot.x, foot.y));
    vec2 inside = step(vec2(0.0), q) * step(q, uCells);
    float drilled = inside.x * inside.y;
    // A chamfer around each hole, and a small punch mark where the coin said no
    float soft = length(foot * out2);
    float chamfer = open * smoothstep(R + 0.085 + soft, R + 0.05, d);
    float punch = (1.0 - open) * drilled * smoothstep(0.075, 0.03, d) * sharp;
    vec2 tilt = out2 * (0.85 * chamfer + 0.6 * punch) * sharp;
    // Two lines engraved around the edge
    vec2 rim = max(-q, q - uCells);
    float edge = max(rim.x, rim.y);
    float groove = smoothstep(0.22, 0.0, abs(edge - 1.6)) + smoothstep(0.22, 0.0, abs(edge - 2.5));
    tilt += (rim.x > rim.y ? vec2(sign(q.x), 0.0) : vec2(0.0, sign(q.y))) * groove * 0.5 * sign(fract(edge + 0.4) - 0.5) * sharp;
    // Cells run away from the wall and down
    vec3 n = normalize(vec3(1.0, bump.y * 0.007 + 0.16 * brushed + tilt.y, -(bump.x * 0.007 + tilt.x)));
    float worn = smoothstep(0.30, 0.75, g.r + 0.5 * (g.b - 0.5) + 0.25 * brushed);
    vec3 metal = mix(vec3(0.30, 0.19, 0.095), vec3(0.80, 0.52, 0.24), worn);
    float patina = smoothstep(0.56, 0.36, g.r) * smoothstep(0.35, 0.70, g.b + 0.25 * g.r);
    metal = mix(metal, vec3(0.16, 0.24, 0.20), 0.55 * patina);
    // Rough metal: small dents change how bright the reflection is more than what is in it
    vec3 r = reflect(rd, normalize(mix(vec3(1.0, 0.0, 0.0), n, 0.3)));
    float catches = clamp(1.0 + 2.2 * (n.z * -0.8 + n.y), 0.25, 2.2);
    float rough = 6.2;
    float fresnel = pow(clamp(1.0 - dot(n, -rd), 0.0, 1.0), 5.0);
    vec3 c = around(p, r, rough) * catches * mix(metal, vec3(1.0), 0.6 * fresnel);
    // Dull light from the wall
    c += metal * metal * GOLD * 0.36 * glow(vec2(uCells.x * 0.35, q.y), 6.4) * (0.35 + 0.65 * exp(-p.z * 0.16)) * max(0.25 + n.x * 0.5 - n.z * 0.6, 0.0);
    c *= 1.0 - 0.35 * groove * sharp;
    // Light catches the cut edge of the sheet
    c += metal * 0.42 * smoothstep(0.7 + 2.0 * foot.x, 0.0, margin);
    return c * shade;
  }

  /** One pierced sheet at x = p.x. Returns its light and how much of the pixel it covers. */
  vec4 sheet(sampler2D screen, vec3 p, vec3 rd, vec2 q, float foot, float before, float shade, float thick, float margin) {
    vec2 feet = foot / uCell * vec2(length(rd.xz) / max(-rd.x, 0.02), 1.0);
    vec2 cell = floor(q), f = fract(q) - 0.5;
    float open = cellAt(screen, cell);
    float d = length(f);
    vec2 soft = feet * 0.6;
    float s = length(soft * f / max(d, 1e-3));
    float hole = open * smoothstep(s, -s, d - R);
    vec3 c = brass(p, rd, q, feet, open, shade, margin);
    // Holes too small to see one by one melt into an even sheen
    float melt = smoothstep(0.40, 1.1, max(feet.x, feet.y));
    vec2 drilled = step(vec2(0.0), q) * step(q, uCells);
    float some = 0.27 * drilled.x * drilled.y;
    vec3 side = vec3(0.0);
    float cover = 1.0 - hole;
    if (hole > 0.0) {
      // Through the hole you see its own side, where the sun strikes the metal
      vec2 run = thick * vec2(rd.z, -rd.y) / max(-rd.x, 0.02);
      vec2 g = f + run;
      float far = smoothstep(-s, s, length(g) - R);
      float a = dot(run, run), b = dot(f, run), k = d * d - R * R;
      float t = clamp((-b + sqrt(max(b * b - a * k, 0.0))) / max(a, 1e-5), 0.0, 1.0);
      vec2 hit = f + run * t;
      float sun = smoothstep(0.03, -0.03, length(hit + vec2((1.0 - t) * thick, 0.0)) - R) * max(-hit.x / R, 0.0);
      side = vec3(1.0, 0.62, 0.24) * (0.02 + 2.1 * uSun * before * sun * (0.55 + 0.45 * t));
      cover = mix(cover, 1.0, hole * far);
      side *= hole * far;
    }
    vec3 light = c * (1.0 - hole) + side;
    float shut = clamp(thick * length(rd.yz) / max(-rd.x, 0.02) * 1.2, 0.0, 1.0);
    vec3 even = c * (1.0 - some) + some * shut * vec3(1.0, 0.62, 0.24) * uSun * 0.85 * before;
    return vec4(mix(light, even, melt), mix(cover, 1.0 - some * (1.0 - shut), melt));
  }

  /** Everything but the floor */
  vec3 look(vec3 ro, vec3 rd, float far, float blur) {
    vec3 c = vec3(0.0);
    float left = 1.0;
    float tw = rd.z < 0.0 ? -ro.z / rd.z : 1e5;
    if (rd.x < 0.0) {
      // The second screen
      float t = -ro.x / rd.x;
      vec3 p = ro + rd * t;
      if (t > 0.0 && p.z > 0.0) {
        vec2 q = onWall(vec2(p.z, p.y));
        q.x -= uShift;
        float margin = within(q);
        if (margin > 0.0) {
          float before = through(uFirst, floor(q + vec2(uShift, 0.0)) + 0.5, vec2(0.1));
          before = mix(before, 0.27, smoothstep(0.004, 0.012, (t + far) * uPixel / -rd.x));
          vec4 s = sheet(uSecond, p, rd, q, (t + far) * uPixel + blur * 0.02 + uBlur * max(1.0 - t / uEye.z, 0.0), before, 1.0, 0.07, margin);
          c += s.rgb;
          left = 1.0 - s.a;
        }
      }
      // The side wall, with the first screen let into it
      t = (-uGap - ro.x) / rd.x;
      p = ro + rd * t;
      if (t > 0.0 && p.z > 0.0 && left > 0.003) {
        vec2 q = onWall(vec2(p.z - uGap, p.y));
        float foot = (t + far) * uPixel + blur * 0.02;
        vec2 rim = max(-q, q - uCells);
        float margin = min(WIDE.x - rim.x, WIDE.y - rim.y);
        // Shade behind the second screen
        float shade = mix(0.06, 1.7, smoothstep(-8.0, -52.0, within(q - vec2(uShift, 0.0))));
        if (margin > 0.0) {
          vec4 b = sheet(uFirst, p, rd, q, foot, 1.0, shade, 0.2, margin);
          c += left * (b.rgb + (1.0 - b.a) * outside(rd));
        } else {
          vec4 g = textureLod(uGrain, p.zy * 0.19, log2(foot * 0.19 * 1024.0 + 1.0));
          vec3 paint = PLASTER * (0.55 + 0.75 * g.g);
          float lip = smoothstep(0.0, 4.0, -margin);
          vec3 light = vec3(0.007, 0.010, 0.018) + GOLD * 0.30 * glow(vec2(uCells.x * 0.3, q.y), 6.6) * exp(-p.z * 0.2);
          c += left * paint * light * shade * (0.35 + 0.65 * lip);
        }
        return c;
      }
      if (t > 0.0 && p.z > 0.0) return c;
    }
    if (rd.z < 0.0) c += left * wall(ro + rd * tw, (tw + far) * uPixel, blur);
    return c;
  }

  void main() {
    vec3 rd = normalize(uLook * vec3(vScreen * uLens.xy + uLens.zw, 1.0));
    vec3 ro = uEye;
    vec3 c;
    float tf = rd.y < 0.0 ? -ro.y / rd.y : 1e5;
    float tw = rd.z < 0.0 ? -ro.z / rd.z : 1e5;
    float ts = rd.x < 0.0 ? (-uGap - ro.x) / rd.x : 1e5;
    // The second screen stands on the floor, in front of the side wall
    vec3 stand = ro - rd * ro.x / min(rd.x, -1e-4);
    bool brassFirst = rd.x < 0.0 && stand.y > 0.0 && stand.z > 0.0 && behindSecond(onWall(vec2(stand.z, 0.0)));
    if (!brassFirst && tf < min(tw, ts)) {
      // Polished stone: the same room upside down, in large slabs
      vec3 p = ro + rd * tf;
      float foot = tf * uPixel;
      vec4 g = textureLod(uGrain, p.xz * 0.23, log2(foot * 0.23 * 1024.0 / max(-rd.y, 0.05) + 1.0));
      vec2 slab = abs(fract(p.xz / vec2(1.55, 1.55) + vec2(0.2, 0.0)) - 0.5) * 1.55;
      float w = foot / max(-rd.y, 0.04);
      float joint = min(smoothstep(0.012 + foot, 0.0, 0.775 - slab.x), 1.0) + min(smoothstep(0.012 + w, 0.0, 0.775 - slab.y) * min(1.0, 0.03 / w), 1.0);
      vec3 r = vec3(rd.x, -rd.y, rd.z);
      r = normalize(r + vec3(0.0, 0.035, 0.0) * (g.r - 0.5) + vec3(0.02, 0.0, 0.0) * (g.g - 0.4));
      float away = tw - tf;
      vec3 seen = look(p, r, tf, clamp(2.6 + 0.3 * away, 2.6, 4.8));
      float shine = 0.15 + 0.75 * pow(1.0 - max(-rd.y, 0.0), 5.0);
      c = seen * shine * (0.6 + 0.8 * g.r);
      c += vec3(0.10, 0.075, 0.06) * (0.5 + g.r) * (GOLD * 0.30 * glow(vec2(p.x - uCorner.x, uCorner.y) / uCell, 6.4) * exp(-p.z * 0.28) + vec3(0.006, 0.009, 0.016));
      c *= 1.0 - 0.7 * min(joint, 1.0);
    } else c = look(ro, rd, 0.0, 0.0);
    gl_FragColor = vec4(max(c, 0.0) * uShow * (1.0 + 0.10 * uLock), 1.0);
  }
`;

const PROJECT = /* glsl */ `
  uniform vec3 uEye;
  uniform mat3 uLook;
  uniform vec4 uLens;
  uniform vec2 uPixels; // of the drawing buffer
  uniform float uClock;
  vec3 seen(vec3 p) { return (p - uEye) * uLook; }
  vec4 lens(vec3 v) { return vec4((v.xy - uLens.zw * v.z) / uLens.xy, 0.0, v.z); }
`;

/** One thin shaft for each hole of the first screen, from the screens to the wall, if it gets that far */
export const SHAFT_VERTEX = /* glsl */ `
  attribute vec3 aHole; // column, row, chance
  varying vec3 vAlong;
  varying float vAcross;
  varying float vFrom; // the distance from the screen
  varying float vBright;
  ${SCREENS}
  ${PROJECT}
  uniform vec4 uMark;
  uniform float uBold; // brighter close by
  void main() {
    vec2 q = aHole.xy + 0.5;
    float x = uCorner.x + q.x * uCell, y = uCorner.y - q.y * uCell;
    bool screened = behindSecond(q);
    float light = 1.0;
    if (screened) {
      // The part of this hole that the nearest hole of the second screen leaves open
      vec2 other = q - vec2(uShift, 0.0);
      float best = 0.0;
      for (int k = -1; k <= 1; k++) {
        vec2 c = floor(other) + vec2(float(k), 0.0);
        best = max(best, cellAt(uSecond, c) * smoothstep(0.62, 0.0, abs(other.x - c.x - 0.5)));
      }
      light = best;
    }
    float marked = uMark.w * step(max(abs(q.x - 2.0 * uMark.x - 1.0), abs(q.y - 2.0 * uMark.y - 1.0)), 1.0);
    vec3 a = screened ? vec3(0.0, y, x) : vec3(-uGap, y, x + uGap);
    vec3 b = vec3(x, y, 0.0);
    vec3 va = seen(a), vb = seen(b);
    const float NEAR = 0.03;
    float ta = va.z < NEAR ? (NEAR - va.z) / (vb.z - va.z) : 0.0;
    float tb = vb.z < NEAR ? (NEAR - va.z) / (vb.z - va.z) : 1.0;
    float t = mix(ta, tb, position.y);
    vec3 v = mix(va, vb, t);
    vec4 A = lens(mix(va, vb, ta)), B = lens(mix(va, vb, tb));
    vec2 dir = normalize((B.xy / B.w - A.xy / A.w) * uPixels + 1e-5);
    float wide = 0.24 * uCell / uLens.y / max(v.z, NEAR) * 0.5 * uPixels.y;
    float drawn = max(wide, 0.75);
    vec4 at = lens(v);
    at.xy += vec2(-dir.y, dir.x) * position.x * (drawn + 0.6) * 2.0 / uPixels * at.w;
    gl_Position = at;
    vAcross = position.x * (drawn + 0.6) / drawn;
    float chance = aHole.z;
    vBright = uSun * light * (wide / drawn) * ((0.05 + 0.20 * chance * chance) * uBold + 0.7 * marked);
    vFrom = t * distance(a, b);
    vAlong = vec3(mix(a, b, t).xz, chance * 90.0);
    if (vBright < 0.0004 || max(va.z, vb.z) < NEAR) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  }
`;
export const SHAFT_FRAGMENT = /* glsl */ `
  varying vec3 vAlong;
  varying float vAcross;
  varying float vFrom; // the distance from the screen
  varying float vBright;
  uniform float uClock;
  uniform float uShow, uBack;
  uniform vec3 uEye;
  uniform vec2 uCorner;
  void main() {
    float edge = 1.0 - vAcross * vAcross;
    // Dust drifts through the shafts in slow veils
    float veil = 0.55 + 0.45 * sin(vAlong.x * 1.7 + vAlong.z + uClock * 0.23) * sin(vAlong.y * 1.1 - uClock * 0.17 + vAlong.z * 0.3);
    // They fade before they would cross the picture
    float behind = uEye.x + (vAlong.x - uEye.x) * uEye.z / max(uEye.z - vAlong.y, 0.05);
    veil *= mix(1.0, smoothstep(0.05, -0.75, behind - uCorner.x), uBack);
    gl_FragColor = vec4(vec3(1.0, 0.60, 0.22) * vBright * veil * max(edge, 0.0) * smoothstep(0.0, 0.09, vFrom) * uShow, 1.0);
  }
`;

/** Dust, seen only where the sun reaches it */
export const DUST_VERTEX = /* glsl */ `
  attribute vec4 aDust;
  varying float vBright;
  ${SCREENS}
  ${PROJECT}
  uniform float uSharp;
  void main() {
    vec3 u = fract(aDust.xyz + uClock * vec3(0.0011, -0.0007, 0.0016) * (0.4 + aDust.w)
      + 0.006 * sin(uClock * 0.21 * (0.5 + aDust.w) + aDust.yzx * 40.0));
    float x = uCorner.x + u.x * uCells.x * uCell;
    float y = uCorner.y - u.y * uCells.y * uCell;
    float along = u.z * x;
    float lit = sunlight(onWall(vec2(x, y)), vec2(0.12));
    vec3 v = seen(vec3(along, y, x - along));
    gl_Position = v.z < 0.1 || lit < 0.02 ? vec4(2.0, 2.0, 2.0, 1.0) : lens(v);
    float size = uPixels.y * 0.0016 / uLens.y / v.z * (0.6 + aDust.w);
    gl_PointSize = clamp(size, 1.6 * uSharp, 5.0 * uSharp);
    vBright = uSun * lit * (0.4 + 3.0 * pow(aDust.w, 6.0)) * min(1.0, size / 1.6);
  }
`;
export const DUST_FRAGMENT = /* glsl */ `
  varying float vBright;
  uniform float uShow;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    gl_FragColor = vec4(vec3(1.0, 0.72, 0.40) * vBright * smoothstep(1.0, 0.1, d) * uShow, 1.0);
  }
`;
