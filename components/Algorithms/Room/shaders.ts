import { HUB_RADIUS, MAZE_RADIUS, RING_WIDTH } from '@/lib/algorithms/garden-maze';

/** Half the width of the ground that has hedges drawn on it, and of the part the lanterns light */
const GROUND = 26;
const LIT = MAZE_RADIUS + 0.9;
/** How far a lantern throws its light, and how many lanterns' shadows share one side of a texture */
const THROW = 2.7;
export const TILES = 17;
/** Height of a lantern's flame, of the maze's hedges, and of the water in flooded paths */
export const FLAME = 0.3;
export const HEDGE = 0.62;
/** Side of the patch of leaves that is repeated over the hedges */
const LEAF_PATCH = 1.7;

const f = (x: number) => x.toFixed(4);

const COMMON = /* glsl */ `
  float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float noise(vec2 p) {
    vec2 i = floor(p), g = fract(p);
    g = g * g * (3.0 - 2.0 * g);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), g.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), g.x), g.y);
  }
`;

// ---- once: a patch of overlapping leaves, seen from above. Colour: slope, height, which leaf.
export const LEAF_VERTEX = /* glsl */ `
  attribute vec4 aLeaf; // place, direction, size
  attribute vec2 aLay; // height, number
  attribute vec2 aWrap;
  varying vec2 vAt;
  varying vec2 vTurn;
  varying vec2 vLay;
  void main() {
    vTurn = vec2(cos(aLeaf.z), sin(aLeaf.z));
    vec2 q = position.xy * vec2(1.0, 0.55) * aLeaf.w;
    vAt = position.xy;
    vLay = aLay;
    gl_Position = vec4((aLeaf.xy + mat2(vTurn, -vTurn.y, vTurn.x) * q + aWrap) * 2.0 - 1.0, 0.0, 1.0);
  }
`;
export const LEAF_FRAGMENT = /* glsl */ `
  varying vec2 vAt;
  varying vec2 vTurn;
  varying vec2 vLay;
  void main() {
    float edge = 1.0 - vAt.x * vAt.x;
    float side = vAt.y / max(edge, 0.05);
    if (abs(side) > 1.0) discard;
    // Folded along the middle, and bent down at the tip
    vec2 slope = vec2(vAt.x * 0.55, sign(vAt.y) * 0.35 + side * 0.35);
    float vein = smoothstep(0.0, 0.12, abs(side));
    slope = mat2(vTurn, -vTurn.y, vTurn.x) * slope;
    float height = vLay.x * 0.8 + 0.2 * (1.0 - vAt.x * vAt.x * 0.6 - abs(side) * 0.4);
    gl_FragDepth = 1.0 - height;
    gl_FragColor = vec4(slope * 0.5 + 0.5, height * mix(0.9, 1.0, vein), vLay.y);
  }
`;

// ---- the ground plan: distance to the nearest hedge, its height, its roundness, its shade
export const PLAN_VERTEX = /* glsl */ `
  attribute vec4 aBox; // middle and half size
  attribute vec4 aShape; // arc: radius, middle angle, half angle. spoke: ends
  attribute vec4 aCentre; // middle of the arc, 0 for an arc or 1 for a spoke, half thickness
  attribute vec3 aTop; // height, roundness, shade
  varying vec2 vAt;
  varying vec4 vShape;
  varying vec4 vCentre;
  varying vec3 vTop;
  void main() {
    vAt = aBox.xy + position.xy * aBox.zw;
    vShape = aShape;
    vCentre = aCentre;
    vTop = aTop;
    gl_Position = aTop.x < 0.005 ? vec4(2.0) : vec4(vAt / ${f(GROUND)}, 0.0, 1.0);
  }
`;
export const PLAN_FRAGMENT = /* glsl */ `
  ${COMMON}
  varying vec2 vAt;
  varying vec4 vShape;
  varying vec4 vCentre;
  varying vec3 vTop;
  void main() {
    float d;
    if (vCentre.z < 0.5) {
      vec2 p = vAt - vCentre.xy;
      vec2 m = vec2(cos(vShape.y), sin(vShape.y));
      p = vec2(dot(p, m), abs(dot(p, vec2(-m.y, m.x))));
      vec2 e = vec2(cos(vShape.z), sin(vShape.z));
      d = vShape.z > 3.1 || p.x * e.y > p.y * e.x ? abs(length(p) - vShape.x) : length(p - e * vShape.x);
    } else {
      vec2 a = vAt - vShape.xy, b = vShape.zw - vShape.xy;
      d = length(a - b * clamp(dot(a, b) / dot(b, b), 0.0, 1.0));
    }
    // Clipped by hand: the tops and sides are not quite even, and trees much less so
    float loose = 0.035 + 0.15 * smoothstep(0.35, 1.0, vTop.y);
    float even = (noise(vAt * 2.3) - 0.5) * 1.3 + (noise(vAt * 5.1) - 0.5) * 0.7;
    d -= vCentre.w + even * loose * 0.55;
    vec3 top = vec3(vTop.x * (1.0 + even * loose * 1.9), vTop.yz);
    gl_FragDepth = clamp((d + 3.0) / 6.0, 0.0, 1.0);
    gl_FragColor = vec4(min(d, 1.2), top);
  }
`;

const PLAN = /* glsl */ `
  uniform sampler2D uPlan;
  vec4 plan(vec2 p) {
    vec2 uv = p / ${f(2 * GROUND)} + 0.5;
    if (abs(uv.x - 0.5) > 0.499 || abs(uv.y - 0.5) > 0.499) return vec4(1.2, 0.0, 0.05, 0.0);
    return textureLod(uPlan, uv, 0.0);
  }
`;

export const QUAD_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;
/** How high the moon's shadow reaches over each place */
export const SHADE_FRAGMENT = /* glsl */ `
  ${PLAN}
  uniform vec3 uMoon;
  varying vec2 vUv;
  void main() {
    vec2 p = (vUv - 0.5) * ${f(2 * GROUND)};
    vec2 to = normalize(uMoon.xz);
    float fall = uMoon.y / length(uMoon.xz);
    float top = 0.0;
    float t = 0.02;
    for (int i = 0; i < 56; i++) {
      vec4 h = plan(p + to * t);
      if (h.x < 0.0) top = max(top, h.y - h.z * 0.4 * smoothstep(-0.12, 0.0, h.x) - t * fall);
      t += max(0.05, h.x * 0.9);
      if (t * fall > 3.3) break;
    }
    gl_FragColor = vec4(top, 0.0, 0.0, 1.0);
  }
`;

// ---- what each lantern can see, once for each garden
export const TILE_VERTEX = /* glsl */ `
  attribute vec2 aPlace;
  attribute float aNumber;
  varying vec2 vAt;
  varying vec2 vPlace;
  void main() {
    vPlace = aPlace;
    vAt = position.xy * ${f(THROW)};
    vec2 tile = vec2(mod(aNumber, ${f(TILES)}), floor(aNumber / ${f(TILES)}));
    gl_Position = vec4((tile + position.xy * 0.5 + 0.5) / ${f(TILES)} * 2.0 - 1.0, 0.0, 1.0);
  }
`;
export const TILE_FRAGMENT = /* glsl */ `
  ${PLAN}
  varying vec2 vAt;
  varying vec2 vPlace;
  void main() {
    float far = length(vAt);
    vec2 way = vAt / max(far, 1e-3);
    // March from the lantern. The nearest miss gives the soft edge of the shadow.
    float open = 1.0;
    float t = 0.05;
    for (int i = 0; i < 26 && t < far; i++) {
      vec4 h = plan(vPlace + way * t);
      if (h.y > 0.25) open = min(open, 0.5 + h.x / (0.07 * t + 0.01));
      if (open <= 0.0) break;
      t += clamp(h.x, 0.03, 0.4);
    }
    float edge = 1.0 - far / ${f(THROW)};
    gl_FragColor = vec4(clamp(open, 0.0, 1.0) * smoothstep(0.0, 0.45, edge) / (1.0 + 13.0 * far * far), 0.0, 0.0, 1.0);
  }
`;

// ---- every frame: the light of all the lanterns on the ground, and where it comes from
export const LIGHT_VERTEX = /* glsl */ `
  in vec3 position;
  in vec2 aPlace;
  in float aNumber;
  in vec3 aGlow;
  out vec2 vAt;
  out vec2 vTile;
  out vec3 vGlow;
  void main() {
    vAt = position.xy * ${f(THROW)};
    vec2 tile = vec2(mod(aNumber, ${f(TILES)}), floor(aNumber / ${f(TILES)}));
    vTile = (tile + position.xy * 0.496 + 0.5) / ${f(TILES)};
    vGlow = aGlow;
    gl_Position = aGlow.r < 0.002 ? vec4(2.0) : vec4((aPlace + vAt) / ${f(LIT)}, 0.0, 1.0);
  }
`;
export const LIGHT_FRAGMENT = /* glsl */ `
  precision highp float;
  uniform sampler2D uTiles;
  in vec2 vAt;
  in vec2 vTile;
  in vec3 vGlow;
  layout(location = 0) out vec4 outLight;
  layout(location = 1) out vec4 outFrom;
  void main() {
    float seen = texture(uTiles, vTile).r;
    // A dying flame lights only what is close to it
    seen = pow(max(seen, 0.0), mix(2.7, 1.0, smoothstep(0.4, 2.2, vGlow.r + vGlow.g + vGlow.b)));
    // Bright gold beside the flame, a deeper red farther off
    float far = smoothstep(0.55, 0.06, seen);
    vec3 light = vGlow * seen * mix(vec3(1.0), vec3(1.0, 0.72, 0.48), far);
    float much = dot(light, vec3(0.5, 0.4, 0.1));
    outLight = vec4(light, 1.0);
    outFrom = vec4(-vAt * much, much, 1.0);
  }
`;

const WATER = /* glsl */ `
  uniform float uFlood; // 0 dry, 1 full
  uniform sampler2D uLow;
  ${COMMON}
  // Depth of the water over a place, from how low the ground is and how full the paths are
  float water(vec2 p) {
    float r = length(p);
    if (r > ${f(MAZE_RADIUS)} || uFlood < 0.002) return -1.0;
    float low = textureLod(uLow, p / ${f(2 * MAZE_RADIUS)} + 0.5, 4.2).r;
    // The edge wanders, and follows the paving where it is shallow
    low += (noise(p * 2.7) - 0.5) * 0.42 + (noise(p * 8.0) - 0.5) * 0.16 + (noise(p * 23.0) - 0.5) * 0.05;
    return low - mix(1.35, 0.52, uFlood);
  }
`;

// ---- the garden, ray by ray
export const GARDEN_VERTEX = /* glsl */ `
  varying vec2 vNdc;
  void main() { vNdc = position.xy; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;
export const GARDEN_FRAGMENT = /* glsl */ `
  varying vec2 vNdc;
  uniform vec3 uEye;
  uniform mat4 uRay; // from the screen to the direction of sight
  uniform mat4 uProject;
  uniform vec3 uMoon;
  uniform float uClock;
  uniform float uPixel;
  uniform float uShow;
  uniform vec3 uLamp; // light of the pavilion
  uniform sampler2D uShade;
  uniform sampler2D uLeaves;
  uniform sampler2D uLight;
  uniform sampler2D uFrom;
  ${PLAN}
  ${WATER}

  const float TAU = 6.2831853;
  const vec3 MOONLIGHT = vec3(0.25, 0.43, 0.68);
  const vec3 NIGHT = vec3(0.005, 0.015, 0.032);

  float round2(vec2 q, float r) { q += r; return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - r; }

  // ---- the pavilion: three steps, eight columns, a ring and a dome
  float pavilion(vec3 p) {
    float r = length(p.xz);
    float steps = round2(vec2(r - 1.22, abs(p.y - 0.03) - 0.05), 0.01);
    steps = min(steps, round2(vec2(r - 1.08, abs(p.y - 0.09) - 0.07), 0.01));
    steps = min(steps, round2(vec2(r - 0.95, abs(p.y - 0.13) - 0.09), 0.01));
    float a = atan(p.z, p.x);
    float k = TAU / 8.0;
    a = mod(a + k * 0.5, k) - k * 0.5;
    vec2 c = r * vec2(cos(a), sin(a)) - vec2(0.76, 0.0);
    float y = p.y;
    float swell = 0.062 - 0.012 * smoothstep(0.3, 1.1, y) + 0.03 * smoothstep(0.05, 0.0, min(y - 0.22, 1.08 - y));
    float columns = max(length(c) - swell, abs(y - 0.65) - 0.46);
    float ring = round2(vec2(abs(r - 0.76) - 0.12, abs(y - 1.16) - 0.07), 0.015);
    ring = min(ring, round2(vec2(abs(r - 0.78) - 0.14, abs(y - 1.225) - 0.018), 0.01));
    float dome = abs(length(p - vec3(0.0, 1.2, 0.0)) - 0.77) - 0.03;
    dome = max(dome, 1.22 - y);
    // Ribs down the dome
    dome -= 0.012 * smoothstep(0.9, 1.0, cos(atan(p.z, p.x) * 16.0)) * smoothstep(0.1, 0.5, r);
    float finial = min(length(p - vec3(0.0, 2.06, 0.0)) - 0.055, max(r - 0.018, abs(y - 2.08) - 0.16));
    return min(min(steps, columns), min(min(ring, dome), finial));
  }

  struct Hit { float t; int kind; vec4 h; }; // 0 ground, 1 hedge, 2 pavilion, 3 nothing

  float leafy(vec2 p, vec2 out2, float y, float top, float lod) {
    vec2 uv = (p + out2 * (top - y)) / ${f(LEAF_PATCH)};
    return textureLod(uLeaves, uv, lod).b;
  }
  vec2 outward(vec2 p) {
    const float e = 0.03;
    vec2 g = vec2(plan(p + vec2(e, 0)).x - plan(p - vec2(e, 0)).x, plan(p + vec2(0, e)).x - plan(p - vec2(0, e)).x);
    return g / max(length(g), 1e-4);
  }

  // "before" is how far the light had already come, for a reflection: it blurs the leaves
  Hit trace(vec3 o, vec3 d, float t, int most, float before) {
    Hit hit;
    hit.kind = 3;
    // Nothing stands higher than this
    if (o.y > 3.3) t = max(t, (o.y - 3.3) / max(-d.y, 1e-3));
    float floorAt = d.y < -1e-4 ? -o.y / d.y : 1e4;
    for (int i = 0; i < most; i++) {
      if (t > floorAt) break;
      vec3 p = o + d * t;
      vec4 h = plan(p.xz);
      float s;
      if (h.y > 0.005) {
        s = round2(vec2(h.x, p.y - h.y), h.z);
        if (s < 0.1) {
          float lod = log2(max((before + t) * uPixel / ${f(LEAF_PATCH)} * 1024.0, 1.0));
          s += 0.065 * (1.0 - leafy(p.xz, outward(p.xz), p.y, h.y, lod)) * smoothstep(0.0, 0.3, h.y);
        }
      } else s = max(h.x, 0.1);
      // Outside the maze something tall may stand behind something low
      if (dot(p.xz, p.xz) > ${f((MAZE_RADIUS + 0.4) ** 2)}) s = min(s, max(h.x, 0.0) + 0.3);
      float r = length(p.xz);
      bool near = false;
      if (r < 2.4) {
        float q = r > 1.6 ? r - 1.4 : pavilion(p) * 0.9;
        near = q < s;
        s = min(s, q);
      }
      if (s < 0.0012 + 0.3 * uPixel * (before + t)) { hit.t = t; hit.kind = near ? 2 : 1; hit.h = h; return hit; }
      t += s * 0.88;
      if (t > 118.0 || (d.y > 0.0 && p.y > 3.4)) return hit;
    }
    if (floorAt < 118.0) { hit.kind = 0; hit.t = floorAt; hit.h = plan((o + d * floorAt).xz); }
    return hit;
  }

  vec3 lanterns(vec2 p, float lod) {
    vec2 uv = p / ${f(2 * LIT)} + 0.5;
    if (max(abs(uv.x - 0.5), abs(uv.y - 0.5)) > 0.499) return vec3(0.0);
    return textureLod(uLight, uv, lod).rgb;
  }
  // From here to the lanterns, on average
  vec3 toLantern(vec3 p, vec2 at) {
    vec4 m = textureLod(uFrom, at / ${f(2 * LIT)} + 0.5, 0.0);
    return vec3(m.x / max(m.z, 1e-4), ${f(FLAME)} - p.y, m.y / max(m.z, 1e-4));
  }
  float moonOn(vec3 p) {
    vec2 uv = p.xz / ${f(2 * GROUND)} + 0.5;
    return smoothstep(-0.05, 0.06, p.y - textureLod(uShade, uv, 0.0).r);
  }
  // The pavilion's lamp shines out between its columns
  float lampOn(vec3 p) {
    float r = length(p.xz);
    float k = TAU / 8.0;
    float a = abs(mod(atan(p.z, p.x) + k * 0.5, k) - k * 0.5);
    float between = r < 0.7 ? 1.0 : smoothstep(0.075, 0.13, a);
    return between * smoothstep(${f(HUB_RADIUS + 0.4)}, 1.2, r) / (0.35 + r * r * 0.55);
  }

  vec3 hedgeColour(vec3 p, vec3 d, vec4 h, float t) {
    vec2 o2 = outward(p.xz);
    float up = smoothstep(-0.10, 0.03, p.y - (h.y - h.z) + min(0.0, -h.x * 0.6));
    up = max(up, smoothstep(0.05, 0.14, -h.x));
    // The tops rise and fall, so the moon finds one side of every swell
    const vec2 e = vec2(0.09, 0.0);
    vec2 swell = vec2(plan(p.xz - e.xy).y - plan(p.xz + e.xy).y, plan(p.xz - e.yx).y - plan(p.xz + e.yx).y) / 0.18;
    vec3 n = normalize(mix(vec3(o2.x, 0.12, o2.y), normalize(vec3(clamp(swell, -1.0, 1.0) * 1.5 + o2 * smoothstep(-0.14, 0.0, h.x) * 0.7, 1.0).xzy), up));
    float lod = log2(max(t * uPixel / ${f(LEAF_PATCH)} * 1024.0, 1.0));
    vec4 leaf = textureLod(uLeaves, (p.xz + o2 * (h.y - p.y)) / ${f(LEAF_PATCH)}, max(lod - 0.6, 0.0));
    vec2 s = leaf.xy * 2.0 - 1.0;
    vec3 side = vec3(-o2.y, 0.0, o2.x);
    vec3 m = normalize(n + 1.1 * (up > 0.5 ? vec3(s.x, 0.0, s.y) : side * dot(s, side.xz) - vec3(0.0, dot(s, o2), 0.0)));
    float hollow = smoothstep(0.25, 0.95, leaf.b);
    float big = noise(p.xz * 1.7 + h.w * 9.0) * 0.6 + noise(p.xz * 6.0) * 0.4;
    vec3 green = mix(vec3(0.020, 0.052, 0.028), vec3(0.046, 0.088, 0.036), leaf.a * 0.5 + big * 0.5);
    green = mix(green, green * vec3(0.70, 1.0, 1.40), h.w * 0.7);
    green *= 0.12 + 1.1 * hollow * hollow;
    // By moonlight the eye sees little colour
    vec3 pale = mix(green, vec3(dot(green, vec3(0.3, 0.6, 0.1))) * vec3(0.60, 1.0, 0.86), 0.42);
    float foot = smoothstep(-0.05, 0.45, p.y);

    // The moon
    float moon = moonOn(p + m * 0.03);
    vec3 c = pale * MOONLIGHT * (2.6 * pow(max(dot(m, uMoon), 0.0), 1.6) * moon);
    vec3 half1 = normalize(uMoon - d);
    c += MOONLIGHT * moon * hollow * hollow * 0.24 * pow(max(dot(m, half1), 0.0), 34.0);
    c += pale * NIGHT * 5.0 * (0.35 + 0.65 * up) * mix(0.4, 1.0, foot);

    // The lanterns: read their light from the path beside the hedge
    vec2 beside = p.xz + o2 * (max(-h.x, 0.0) + 0.07);
    vec3 light = lanterns(beside, 0.0);
    vec3 to = toLantern(p, beside);
    vec3 l = normalize(to);
    float face = clamp(dot(m, l) * 0.75 + 0.25, 0.0, 1.0);
    // Leaves let a little through, which is warmer and greener than what they reflect
    float over = 1.0 - smoothstep(${f(HEDGE - 0.2)}, ${f(HEDGE + 0.02)}, p.y) * 0.75;
    c += light * green * vec3(0.78, 1.0, 1.5) * (4.2 * hollow * face * over * (1.0 - up * 0.8));
    // Warm light catches the raised edges of the leaves
    float edge = smoothstep(0.62, 0.95, leaf.b) * smoothstep(0.15, 0.6, length(s));
    c += light * edge * face * over * 0.062 * (1.0 - up);
    c += light * hollow * 0.10 * pow(max(dot(m, normalize(l - d)), 0.0), 22.0) * (1.0 - up);
    vec3 bounce = lanterns(p.xz, 4.0);
    c += bounce * green * (0.5 + 0.35 * up);
    if (length(p.xz) < ${f(HUB_RADIUS + 0.5)}) c += uLamp * green * 3.0 * lampOn(p) * max(dot(m, normalize(vec3(-p.x, 0.5 - p.y, -p.z))), 0.0);
    return c;
  }

  vec3 marble(vec3 p, vec3 d) {
    const vec2 e = vec2(0.004, 0.0);
    vec3 n = normalize(vec3(
      pavilion(p + e.xyy) - pavilion(p - e.xyy), pavilion(p + e.yxy) - pavilion(p - e.yxy), pavilion(p + e.yyx) - pavilion(p - e.yyx)));
    vec3 stone = vec3(0.62, 0.62, 0.60) * (0.88 + 0.12 * noise(p.xz * 14.0 + p.y * 9.0));
    float r = length(p.xz);
    bool inside = p.y < 1.93 && r < 0.735 && p.y > 0.2 && length(p - vec3(0.0, 1.2, 0.0)) < 0.765 || (p.y < 1.15 && r < 0.66);
    // Under the dome there is no moonlight, except what comes in low between the columns
    float moon = inside ? 0.0 : 1.0;
    if (p.y < 1.1) {
      vec3 q = p + uMoon * ((1.2 - p.y) / uMoon.y);
      moon *= smoothstep(0.85, 0.95, length(q.xz));
    }
    vec3 c = stone * MOONLIGHT * (1.15 * max(dot(n, uMoon), 0.0) * moon + 0.05 + 0.04 * n.y);
    vec3 to = vec3(0.0, 0.62, 0.0) - p;
    float away = dot(to, to);
    float seen = inside || p.y < 0.3 ? 1.0 : smoothstep(0.0, 0.25, dot(n, normalize(to)));
    if (r > 0.72) seen *= p.y < 0.3 ? smoothstep(0.06, 0.12, abs(mod(atan(p.z, p.x) + TAU / 16.0, TAU / 8.0) - TAU / 16.0)) : 0.6;
    c += uLamp * stone * seen * (0.9 * max(dot(n, normalize(to)), 0.0) + 0.1) / (0.35 + 1.4 * away);
    return c;
  }

  // Worn flagstones, laid roughly in rings: slope, tone, and which stone
  vec4 flags(vec2 p, float t) {
    p += (vec2(noise(p * 1.3), noise(p * 1.3 + 9.0)) - 0.5) * 0.10;
    float r = length(p);
    float course = r / 0.46;
    float row = floor(course);
    float many = floor((row + 0.5) * 0.46 * TAU / 0.66);
    float a = (atan(p.y, p.x) / TAU + hash(vec2(row, 3.0))) * many;
    float id = hash(vec2(row, mod(floor(a), many) + 7.0));
    vec2 in2 = (0.5 - abs(vec2(fract(course), fract(a)) - 0.5)) * vec2(0.46, 0.66);
    float close = smoothstep(0.045, 0.012, t * uPixel);
    float worn = noise(p * 9.0) * 0.016;
    float joint = smoothstep(0.015 + worn, 0.003 + worn * 0.4, min(in2.x, in2.y));
    // Feet have hollowed the stones, and the rain left them pitted
    vec2 slope = vec2(noise(p * 4.0) - noise(p * 4.0 + vec2(0.3, 0.0)), noise(p * 4.0) - noise(p * 4.0 + vec2(0.0, 0.3))) * 0.34;
    slope += (vec2(noise(p * 47.0), noise(p * 47.0 + 5.0)) - 0.5) * 0.34 * close;
    float tone = 0.90 + 0.10 * id + 0.16 * (noise(p * 2.6) - 0.5) + (0.20 * (noise(p * 23.0) - 0.5) + 0.22 * (noise(p * 61.0) - 0.5) + 0.16 * (noise(p * 140.0) - 0.5)) * close;
    return vec4(slope, tone * (1.0 - joint * mix(0.12, 0.46, close)), id);
  }

  vec3 groundLight(vec3 p, vec3 d, vec3 n, vec3 stone, float wet) {
    // Some stones have dried and some have not
    wet *= 0.35 + 1.5 * smoothstep(0.35, 0.75, noise(p.xz * 1.9 + 5.0));
    float moon = moonOn(p + vec3(0.0, 0.01, 0.0));
    vec3 light = lanterns(p.xz, 0.0);
    vec3 l = normalize(toLantern(p, p.xz));
    vec3 c = stone * (MOONLIGHT * vec3(0.8, 1.0, 1.15) * 0.25 * max(dot(n, uMoon), 0.0) * moon + NIGHT * 0.8);
    c += light * stone * (0.25 + 1.0 * max(dot(n, l), 0.0));
    c += lanterns(p.xz, 4.0) * stone * 0.3;
    // Wet stone: the lanterns and the moon, stretched toward you
    c += light * wet * 0.45 * pow(max(dot(n, normalize(l - d)), 0.0), 40.0);
    c += MOONLIGHT * moon * wet * 0.12 * pow(max(dot(n, normalize(uMoon - d)), 0.0), 60.0);
    float r = length(p.xz);
    if (r < ${f(HUB_RADIUS + 0.5)}) c += uLamp * stone * 0.9 * lampOn(p);
    return c;
  }

  vec3 sky(vec3 d) {
    float m = max(dot(d, uMoon), 0.0);
    // Thin cloud, lit from behind near the moon
    vec2 q = d.xz / (d.y + 0.35) * 2.2;
    float cloud = noise(q) * 0.6 + noise(q * 2.3 + 4.0) * 0.4;
    vec3 c = vec3(0.001, 0.004, 0.010) + vec3(0.006, 0.026, 0.055) * smoothstep(0.40, 0.95, cloud) * (0.25 + 1.6 * m * m * m);
    // The moon, drawn nearly twice its true size
    c += vec3(0.80, 0.92, 1.0) * (2.6 * smoothstep(0.99995, 0.99997, m) + 0.12 * pow(m, 5000.0) + 0.02 * pow(m, 120.0));
    return c;
  }

  vec3 dryGround(vec3 p, vec3 d, float t, float damp) {
    float r = length(p.xz);
    float a = atan(p.z, p.x);
    if (r < ${f(MAZE_RADIUS + 0.35)}) {
      vec4 s = flags(p.xz, t);
      vec3 n = normalize(vec3(s.x, 1.0, s.y));
      vec3 stone = mix(vec3(0.27, 0.27, 0.265), vec3(0.33, 0.315, 0.285), s.w) * s.z;
      // Moss creeps out from the feet of the hedges, and the ground is dark right beside them
      float beside = plan(p.xz).x;
      float moss = smoothstep(0.20, 0.02, beside + (noise(p.xz * 7.0) - 0.5) * 0.22 + (noise(p.xz * 21.0) - 0.5) * 0.10);
      stone = mix(stone, vec3(0.055, 0.105, 0.040) * (0.7 + 0.6 * noise(p.xz * 40.0)), moss * 0.85);
      stone *= 0.55 + 0.45 * smoothstep(0.0, 0.17, beside);
      return groundLight(p, d, n, stone * (1.0 - 0.45 * damp), 0.6 + 0.8 * damp);
    }
    // Outside: a raked walk, then mown grass in two shades
    float walk = smoothstep(0.04, 0.0, abs(r - ${f(MAZE_RADIUS + 1.35)}) - 0.72);
    float spokes = smoothstep(0.03, 0.0, abs(sin((a + TAU / 16.0) * 4.0)) * r / 4.0 - 0.55);
    walk = max(walk, spokes * smoothstep(${f(MAZE_RADIUS)}, ${f(MAZE_RADIUS + 0.5)}, r));
    float grit = noise(p.xz * 31.0) * 0.5 + noise(p.xz * 13.0) * 0.5;
    float lod = log2(max(t * uPixel / 0.9 * 1024.0, 1.0));
    vec4 blade = textureLod(uLeaves, p.xz / 0.9, lod);
    float mown = smoothstep(-0.1, 0.1, sin(r * 5.2));
    vec3 grass = mix(vec3(0.030, 0.085, 0.060), vec3(0.055, 0.140, 0.085), mown) * (0.5 + 0.9 * blade.b);
    vec3 n = normalize(vec3((blade.xy - 0.5) * 0.9, 1.0).xzy);
    vec3 stone = mix(grass, vec3(0.27, 0.26, 0.24) * (0.75 + 0.45 * grit), walk);
    return groundLight(p, d, mix(n, vec3(0.0, 1.0, 0.0), walk), stone, 0.08);
  }

  vec3 shade(vec3 o, vec3 d, Hit hit, float before) {
    vec3 p = o + d * hit.t;
    if (hit.kind == 1) return hedgeColour(p, d, hit.h, before + hit.t);
    if (hit.kind == 2) return marble(p, d);
    return hit.kind == 0 ? dryGround(p, d, before + hit.t, 0.0) : sky(d);
  }

  vec3 waterColour(vec3 p, vec3 d, float t, float depth) {
    // Nearly still, with a slow stir
    vec2 q = p.xz * 2.3;
    vec2 stir = vec2(noise(q + vec2(uClock * 0.21, 3.0)) - noise(q + vec2(uClock * 0.21 + 0.4, 3.0)),
                     noise(q + vec2(7.0, uClock * 0.17)) - noise(q + vec2(7.0, uClock * 0.17 + 0.4))) * 0.009;
    vec3 n = normalize(vec3(stir.x, 1.0, stir.y));
    vec3 m = reflect(d, n);
    m.y = max(m.y, 0.02);
    float mirror = 0.05 + 0.95 * pow(1.0 - max(dot(n, -d), 0.0), 5.0);
    Hit up = trace(p + vec3(0.0, 0.004, 0.0), m, 0.01, 32, t);
    vec3 seen = shade(p, m, up, t);
    vec3 under = vec3(0.0);
    vec3 light = lanterns(p.xz, 1.0);
    // What the water itself takes from the light: a clear blue green
    under += light * vec3(0.010, 0.070, 0.088) * (0.5 + 0.5 * min(depth * 3.0, 1.0));
    under += light * vec3(0.10, 0.09, 0.07) * exp(-depth * 14.0) * flags(p.xz, t).z;
    if (length(p.xz) < ${f(HUB_RADIUS)}) under += uLamp * vec3(0.008, 0.034, 0.056) * lampOn(p);
    vec3 l = normalize(toLantern(p, p.xz));
    under += light * 1.5 * pow(max(dot(n, normalize(l - d)), 0.0), 500.0) * 0.4;
    return under + vec3(0.0004, 0.0016, 0.0032) + seen * (mirror * 1.8 + 0.30);
  }

  void main() {
    vec4 way = uRay * vec4(vNdc, 0.0, 1.0);
    vec3 d = normalize(way.xyz);
    Hit hit = trace(uEye, d, 0.0, 70, 0.0);
    vec3 p = uEye + d * hit.t;
    vec3 c;
    if (hit.kind == 0) {
      p.y = 0.0;
      float r = length(p.xz);
      float pool = r < ${f(HUB_RADIUS - 0.16)} ? 1.0 : -1.0;
      // The bridges are cut out of the pool by the plan of open ways in
      float depth = pool > 0.0 ? 1.0 : water(p.xz);
      if (pool > 0.0 && textureLod(uLow, p.xz / ${f(2 * MAZE_RADIUS)} + 0.5, 0.0).g > 0.5) depth = -1.0;
      if (depth > 0.0) c = waterColour(p, d, hit.t, depth);
      else c = dryGround(p, d, hit.t, pool > 0.0 ? 0.0 : smoothstep(-0.16, 0.0, depth));
    } else c = shade(uEye, d, hit, 0.0);
    // Damp air: a breath of light over the brightest paths
    c += lanterns(p.xz, 5.0) * 0.012;
    // The far garden sinks into the night
    float far = smoothstep(${f(MAZE_RADIUS + 3)}, ${f(GROUND + 9)}, length(p.xz));
    c = mix(c, vec3(0.0008, 0.0028, 0.0062), far * 0.93);
    gl_FragColor = vec4(max(c, 0.0) * uShow, 1.0);
    vec4 clip = uProject * vec4(min(hit.kind == 3 ? 118.0 : hit.t, 118.0) * d + uEye, 1.0);
    gl_FragDepth = clip.z / clip.w * 0.5 + 0.5;
  }
`;

// ---- low ground in red, and the bridges over the pool in green
export const LOW_VERTEX = /* glsl */ `
  attribute vec3 aCell; // radius, angle, half angle
  attribute vec2 aIs; // flooded, bridge
  varying vec2 vIs;
  void main() {
    vIs = aIs;
    vec2 p;
    if (aIs.y > 0.5) {
      vec2 m = vec2(cos(aCell.y), sin(aCell.y));
      p = m * mix(0.8, ${f(HUB_RADIUS + 0.2)}, position.x * 0.5 + 0.5) + vec2(-m.y, m.x) * position.y * 0.26;
    } else {
      float a = aCell.y + position.x * aCell.z;
      p = vec2(cos(a), sin(a)) * (aCell.x + position.y * ${f(RING_WIDTH / 2)});
    }
    gl_Position = vec4(p / ${f(MAZE_RADIUS)}, 0.0, 1.0);
  }
`;
export const LOW_FRAGMENT = /* glsl */ `
  varying vec2 vIs;
  void main() { gl_FragColor = vec4(vIs, 0.0, 1.0); }
`;

// ---- lanterns: a small case of iron and glass, and its flame
export const LANTERN_VERTEX = /* glsl */ `
  attribute vec2 aPlace;
  attribute vec3 aGlow;
  varying vec3 vNormal2;
  varying vec3 vAt;
  varying vec3 vGlow;
  varying vec3 vWorld;
  void main() {
    vAt = position;
    vNormal2 = normal;
    vGlow = aGlow;
    vWorld = position + vec3(aPlace.x, 0.0, aPlace.y);
    gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
  }
`;
export const LANTERN_FRAGMENT = /* glsl */ `
  uniform vec3 uMoon;
  uniform float uShow;
  varying vec3 vNormal2;
  varying vec3 vAt;
  varying vec3 vGlow;
  varying vec3 vWorld;
  void main() {
    vec3 n = normalize(vNormal2);
    vec3 d = normalize(vWorld - cameraPosition);
    bool glass = vAt.y > 0.115 && vAt.y < 0.375 && abs(n.y) < 0.5;
    // Bars at the six corners of the glass, and one across
    float corner = abs(fract(atan(vAt.z, vAt.x) / 6.2831853 * 6.0 + 0.5) - 0.5);
    if (glass && (corner < 0.09 || abs(vAt.y - 0.305) < 0.006)) glass = false;
    float shine = pow(max(dot(n, normalize(uMoon - d)), 0.0), 20.0);
    vec3 c = vec3(0.012, 0.016, 0.018) * (0.4 + max(dot(n, uMoon), 0.0)) + vec3(0.25, 0.4, 0.5) * shine * 0.16;
    if (glass) c = vec3(0.008, 0.014, 0.018) + vec3(0.3, 0.45, 0.55) * shine + vGlow * 0.42 * (0.25 + 0.75 * exp(-abs(vAt.y - 0.22) * 9.0));
    else c += vGlow * 0.03;
    gl_FragColor = vec4(c * uShow, 1.0);
  }
`;
export const FLAME_VERTEX = /* glsl */ `
  attribute vec3 aSpark; // place
  attribute vec4 aLook; // colour, size
  uniform float uRows;
  uniform float uMirror; // 1 for the reflections in the water
  varying vec4 vLook;
  varying vec3 vWhere;
  void main() {
    vLook = aLook;
    vWhere = aSpark * vec3(1.0, 1.0 - 2.0 * uMirror, 1.0);
    vec4 at = modelViewMatrix * vec4(vWhere, 1.0);
    // In front of the glass
    at.xyz *= 1.0 - 0.13 / -at.z;
    gl_Position = projectionMatrix * at;
    // Never smaller than a couple of pixels: dimmer instead
    float size = aLook.w * projectionMatrix[1][1] * uRows / -at.z;
    gl_PointSize = max(size, 3.0);
    vLook.rgb *= min(1.0, size * size / 9.0);
    vWhere = mix(vWhere, cameraPosition, vWhere.y / (vWhere.y - cameraPosition.y));
  }
`;
export const FLAME_FRAGMENT = /* glsl */ `
  uniform float uShow;
  uniform float uMirror;
  uniform float uClock;
  uniform mat4 uProject;
  ${WATER}
  varying vec4 vLook;
  varying vec3 vWhere; // for a reflection, where on the water it is seen
  void main() {
    vec2 q = gl_PointCoord * 2.0 - 1.0;
    float much = 1.0;
    gl_FragDepth = gl_FragCoord.z;
    if (uMirror > 0.5) {
      vec4 at = uProject * vec4(vWhere, 1.0);
      gl_FragDepth = at.z / at.w * 0.5 + 0.4999;
      much = 0.42 * smoothstep(0.0, 0.04, water(vWhere.xz));
      if (much < 0.01) discard;
      // Drawn out and broken by the ripples
      q.x += 0.35 * (noise(vec2(q.y * 5.0 + uClock * 0.9, vWhere.x * 9.0)) - 0.5) * (1.0 + q.y);
      q.y *= 0.62;
    }
    q.x *= 1.35;
    float r = length(q);
    float core = exp(-r * r * 14.0);
    float halo = max(0.0, 1.0 - r);
    vec3 c = vLook.rgb * much * (core * 2.4 + halo * halo * halo * 0.22);
    gl_FragColor = vec4(c * uShow, 1.0);
  }
`;
