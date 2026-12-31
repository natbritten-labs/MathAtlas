/** Edge of a grid cell in marble radii, and how many cells the grid has each way */
export const CELL = 1.25;
export const GRID = [56, 40, 56] as const;
/** Cells to a block, for leaping over empty space */
export const BLOCK = 4;
/** Half the width of the square of table that light is gathered on */
const REACH = 40;

/** Finding the marbles a ray meets, and what the glass of a marble is made of */
const MARBLES = /* glsl */ `
  precision highp float;
  precision highp int;
  precision highp usampler3D;
  uniform sampler2D uMarbles;  // by column: a marble. By row: place and glow, turn, and kind, seed, daylight, openness
  uniform usampler3D uGrid;    // up to eight marbles that reach into the cell, two to a number, counted from 1
  uniform usampler3D uBlocks;  // how many blocks away the nearest marble is
  uniform sampler2D uReached;  // daylight that finds its way to each marble, and how open it is to the sky
  uniform vec3 uSun;           // towards the window
  uniform vec3 uDay;           // colour of the light that comes in by it
  uniform float uInner;        // how much the glass itself lights up when the sun is behind it
  const float CELL = ${CELL.toFixed(4)};
  const ivec3 GRID = ivec3(${GRID.join(', ')});
  const vec3 LOW = vec3(${(-GRID[0] / 2) * CELL}, 0.0, ${(-GRID[2] / 2) * CELL});
  const float FAR = 1e6;
  const float GLASS = 1.52;

  /** Distance to the first marble other than skip along the ray, and which one it is, or −1 */
  float meet(vec3 from, vec3 way, int skip, float limit, out int who) {
    who = -1;
    vec3 inv = 1.0 / (way + vec3(lessThan(abs(way), vec3(1e-7))) * 1e-7);
    vec3 size = vec3(GRID) * CELL;
    vec3 a = (LOW - from) * inv, b = (LOW + size - from) * inv;
    vec3 lo = min(a, b), hi = max(a, b);
    float t = max(max(lo.x, lo.y), max(lo.z, 0.0)) + 1e-4;
    float end = min(min(hi.x, hi.y), min(hi.z, limit));
    float best = limit;
    vec3 ahead = step(0.0, way);
    for (int i = 0; i < 90 && t < end; i++) {
      vec3 g = (from + way * t - LOW) / CELL;
      ivec3 c = clamp(ivec3(floor(g)), ivec3(0), GRID - 1);
      uvec4 held = texelFetch(uGrid, c, 0);
      vec3 low = vec3(c), high = low + 1.0;
      if (held.x == 0u) {
        ivec3 k = c / ${BLOCK};
        float free = float(texelFetch(uBlocks, k, 0).r);
        if (free > 0.0) {
          low = (vec3(k) - free + 1.0) * ${BLOCK.toFixed(1)};
          high = (vec3(k) + free) * ${BLOCK.toFixed(1)};
        }
      } else {
        for (int n = 0; n < 8; n++) {
          uint pair = held[n >> 1];
          int id = int((n & 1) == 0 ? pair & 65535u : pair >> 16) - 1;
          if (id < 0) break;
          if (id == skip) continue;
          vec3 o = from - texelFetch(uMarbles, ivec2(id, 0), 0).xyz;
          float h = dot(o, way);
          float d = h * h - dot(o, o) + 1.0;
          if (d <= 0.0) continue;
          float s = -h - sqrt(d);
          if (s > 1e-4 && s < best) { best = s; who = id; }
        }
      }
      vec3 leave = (mix(low, high, ahead) * CELL + LOW - from) * inv;
      t = min(leave.x, min(leave.y, leave.z));
      if (best <= t) break;
      t += 1e-3;
    }
    return best;
  }

  vec3 unturn(vec4 q, vec3 v) { return v + 2.0 * cross(cross(v, q.xyz) + q.w * v, q.xyz); }
  float mirror(float c) { return 0.0426 + 0.9574 * pow(clamp(1.0 - c, 0.0, 1.0), 5.0); }

  struct Glass { vec3 body; vec3 core; vec3 band; float bands; float twist; float style; };
  /** Ruby and gold thread at 0, cobalt at 1 passing into sea green at 2, clear ice at 3, honey gold at 4. No two marbles come out quite alike. */
  Glass glassOf(float kind, float seed) {
    const float DEEP = 0.75;
    float v = fract(seed * 7.31) - 0.5, style = fract(seed * 13.7);
    float turns = 1.6 + 1.4 * fract(seed * 29.3);
    if (kind < 0.5) return Glass(DEEP * vec3(0.02, 0.34 + v * 0.25, 0.62), vec3(1.0, 0.66, 0.2), vec3(1.0, 0.035 + 0.05 * max(v, 0.0), 0.012), 3.0, turns, style);
    if (kind > 3.5) return Glass(DEEP * vec3(0.015, 0.16 + v * 0.06, 0.6), vec3(1.0, 0.9, 0.62), vec3(1.0, 0.42 + 0.1 * v, 0.03), 3.0, turns, style);
    if (kind > 2.5) return Glass(DEEP * vec3(0.07, 0.035, 0.02), vec3(0.95, 0.97, 1.0), vec3(0.8, 0.9, 1.0), 1.0, turns, style);
    float k = clamp(kind - 1.0, 0.0, 1.0);
    return Glass(DEEP * mix(vec3(0.6 + v * 0.1, 0.3 + v * 0.06, 0.015), vec3(0.52, 0.075, 0.085 + v * 0.05), k),
      mix(vec3(0.5, 0.7, 1.0), vec3(0.45, 1.0, 0.82), k), mix(vec3(0.015, 0.09, 0.95), vec3(0.0, 0.42, 0.36), k), 3.0, turns, style);
  }
`;

const INSIDE = /* glsl */ `
  /** A line across a repeating pattern, always at least a pixel wide but fainter when it should be thinner */
  float thread(float x, float wide, float soft) {
    float d = abs(fract(x) - 0.5);
    float w = max(wide, soft);
    return smoothstep(w + soft, w - soft, d) * wide / w;
  }
  /** Coloured glass that a ray crosses inside a marble: its light and how much it hides */
  vec4 swirl(int id, vec3 p, vec3 d, float len, float blur, vec4 look, vec3 sun, bool fine, out vec3 through) {
    vec4 turn = texelFetch(uMarbles, ivec2(id, 1), 0);
    p = unturn(turn, p);
    d = unturn(turn, d);
    sun = unturn(turn, sun);
    Glass g = glassOf(look.x, look.y);
    bool clear = look.x > 2.5 && look.x < 3.5;
    through = exp(-g.body * len);
    // Glass that glows shows its own colour, so that it is not lost against the dark
    vec4 sum = vec4(0.0);
    vec4 got = texelFetch(uReached, ivec2(id, 0), 0);
    float glow = texelFetch(uMarbles, ivec2(id, 0), 0).w;
    vec3 light = got.rgb * uDay + glow * vec3(1.0, 0.96, 0.9);
    float open = got.a;
    // Four sheets: the bands near the surface and the net round the core, each crossed on the way in and out
    vec3 squashB = vec3(1.0 / 0.84, 1.0 / 0.84, 1.0 / 0.93), squashC = vec3(1.0 / 0.4, 1.0 / 0.4, 1.0 / 0.86);
    float at[4];
    for (int k = 0; k < 2; k++) {
      vec3 s = k == 0 ? squashB : squashC;
      vec3 o = p * s, e = d * s;
      float aa = dot(e, e), h = dot(o, e), disc = h * h - aa * (dot(o, o) - 1.0);
      float r = disc > 0.0 ? sqrt(disc) : -1.0;
      at[k] = r < 0.0 ? -1.0 : (-h - r) / aa;
      at[3 - k] = r < 0.0 ? -1.0 : (-h + r) / aa;
    }
    for (int k = 0; k < 4; k++) {
      if (at[k] < 0.0) continue;
      bool net = k == 1 || k == 2;
      vec3 q = p + d * at[k];
      vec3 n = normalize(q * (net ? squashC * squashC : squashB * squashB));
      float slant = 1.0 / max(abs(dot(n, d)), 0.12);
      float round = max(length(q.xy), 0.03);
      float angle = atan(q.y, q.x) / 6.2831853;
      float soft = blur * slant / (6.2831853 * round);
      float a;
      vec3 tint;
      if (net) {
        // Style decides: a net of fine threads, or a plain twisted core, or clear glass
        if (g.style > (clear ? 0.3 : 0.8)) continue;
        float lean = 0.42 * g.twist * q.z;
        bool lace = g.style < 0.45 || clear;
        if (lace) a = max(thread((angle + lean) * 9.0, 0.09, soft * 9.0), thread((angle - lean * 0.6) * 9.0, 0.07, soft * 9.0));
        else a = thread((angle + lean) * 3.0, 0.2, soft * 3.0) * mix(0.3, 0.9, thread((angle + lean) * 18.0, 0.3, soft * 18.0));
        tint = lace ? g.core : mix(g.core, g.band, 0.5);
      } else {
        float u = (angle + 0.2 * g.twist * q.z + look.y) * g.bands;
        float strand = thread(u * 5.0, 0.3, soft * g.bands * 5.0);
        float ribbon = thread(u, clear ? 0.045 : 0.13 + 0.05 * sin(look.y * 40.0), soft * g.bands);
        a = ribbon * mix(0.35, 0.95, strand);
        tint = mix(g.band, g.core, 0.8 * thread(u + 0.17, 0.02, soft * g.bands));
      }
      a *= smoothstep(0.03, 0.12, round);
      float facing = dot(n, sun);
      // Light comes through the glass threads as well as off them, and the marble gathers it on the far side
      vec3 lit = light * (0.12 + 0.45 * abs(facing) + 2.6 * pow(max(-dot(q, sun), 0.0), 4.0)) + vec3(0.10, 0.12, 0.155) * open;
      vec3 c = tint * lit * exp(-g.body * at[k]);
      sum.rgb += (1.0 - sum.a) * a * c;
      sum.a += (1.0 - sum.a) * a;
    }
    if (fine) {
      // A few bubbles, each a bright ring
      for (int k = 0; k < 4; k++) {
        vec3 b = fract(sin(vec3(12.9, 78.2, 37.7) * (look.y + float(k) * 0.37)) * 4375.85) - 0.5;
        vec3 o = b * 1.15 - p;
        float s = dot(o, d), r = 0.018 + 0.03 * fract(look.y * 91.0 + float(k) * 0.61);
        float m = length(o - d * s) / r, w = blur / r;
        float ring = smoothstep(0.55, 0.95, m) * smoothstep(1.0 + w, 1.0 - w, m);
        sum.rgb += (1.0 - sum.a) * ring * (0.6 * light + 0.08 * open) * through;
      }
    }
    sum.rgb += (1.0 - sum.a) * glow * 0.018 * len * exp(-g.body * 2.5);
    // Glass is never perfectly clean: with the sun behind it, a marble fills with its own colour
    sum.rgb += (1.0 - sum.a) * uInner * got.rgb * uDay * len * exp(-g.body * 6.0);
    return sum;
  }
`;

const ROOM = /* glsl */ `
  uniform vec3 uAcross, uOver;  // the window's own right and up
  uniform vec3 uLamp;           // towards a small bright window behind the eye
  uniform sampler2D uTable;     // light that lands on the table, and how open the table is to the sky
  uniform float uClock, uPool;  // uPool: how strongly the light that came through glass shows on the stone
  float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = p - i;
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  float pane(vec2 q, vec2 half_, vec2 panes) {
    vec2 e = smoothstep(half_ + 0.012, half_ - 0.012, abs(q));
    vec2 g = abs(fract((q / half_ * 0.5 + 0.5) * panes) - 0.5);
    vec2 bars = smoothstep(vec2(0.5), vec2(0.455), g);
    return e.x * e.y * bars.x * bars.y;
  }
  /** What there is to see in a direction that meets neither marble nor table */
  vec3 around(vec3 d) {
    float c = dot(d, uSun);
    vec3 sum = vec3(0.006, 0.009, 0.017) * exp(-3.0 * (1.0 - c)) * smoothstep(0.02, 0.5, d.y) + 0.0015;
    if (c > 0.3) {
      vec2 q = vec2(dot(d, uAcross), dot(d, uOver)) / c;
      sum += uDay * pane(q, vec2(0.36, 0.5), vec2(3.0, 4.0)) * (7.5 + 3.0 * q.y);
    }
    float l = dot(d, uLamp);
    if (l > 0.7) {
      vec3 side = normalize(cross(vec3(0, 1, 0), uLamp));
      vec2 q = vec2(dot(d, side), dot(d, cross(uLamp, side))) / l;
      sum += vec3(1.0, 0.8, 0.58) * 16.0 * pane(q, vec2(0.16, 0.22), vec2(2.0, 2.0));
    }
    return sum;
  }
  /** Riven slate: its colour under the light that falls on it */
  vec3 slate(vec3 p, float t) {
    vec2 s = p.xz;
    float far = smoothstep(${REACH.toFixed(1)}, ${(REACH * 0.8).toFixed(1)}, max(abs(s.x), abs(s.y)));
    vec4 lit = mix(vec4(vec3(0.004), 1.0), texture(uTable, s / ${(2 * REACH).toFixed(1)} + 0.5), far);
    float grain = 0.6 * noise(s * 1.7) + 0.3 * noise(s * vec2(5.0, 6.0)) + 0.25 * noise(s * 23.0) * smoothstep(45.0, 12.0, t);
    vec3 stone = mix(vec3(0.006, 0.007, 0.009), vec3(0.015, 0.016, 0.019), grain);
    float fade = exp(-dot(s, s) / 1500.0);
    // The brightest lines are brought out a little, as a photographer would print them
    vec3 day = lit.rgb * (0.55 + 0.45 * min(lit.rgb, vec3(4.0)));
    // and so are their colours. The faintest stray light is left out.
    day *= day / (day + 0.05);
    day = max(mix(vec3(dot(day, vec3(0.3, 0.5, 0.2))), day, 1.2 + uPool / 85.0), 0.0);
    return stone * (day * uDay * uPool + lit.a * vec3(0.03, 0.04, 0.06)) * fade + 0.0015 * (1.0 - fade);
  }
`;

/** One picture, a ray for each pixel. The last number is how far the first thing is. */
export const TRACE_FRAGMENT = /* glsl */ `
  ${MARBLES}
  ${INSIDE}
  ${ROOM}
  in vec2 vScreen;
  out vec4 outColour;
  uniform vec3 uEye;
  uniform mat3 uLook;
  uniform float uTan, uShift, uPixel, uLens, uSharpAt, uGlint, uDim; // uDim darkens all but the marbles that are held up
  uniform vec2 uJitter, uSpot;
  void main() {
    vec2 s = (vScreen + uJitter * 2.0 * uPixel / uTan + vec2(0.0, uShift)) * uTan;
    vec3 way = normalize(uLook * vec3(s, 1.0));
    // Rays leave from all over a small lens and meet again at the sharp distance
    vec3 point = uEye + uLook * vec3(s, 1.0) * uSharpAt;
    vec3 from = uEye + uLook * vec3(uSpot * uLens, 0.0);
    way = normalize(point - from);
    vec3 sum = vec3(0.0), left = vec3(1.0);
    float first = 200.0, gone = 0.0;
    float dim = 0.0; // the window itself is only ever seen in glass, or as a glint on the stone
    int skip = -1;
    float cone = uPixel;
    for (int bounce = 0; bounce < 7; bounce++) {
      float ground = way.y < -1e-4 ? -from.y / way.y : FAR;
      int id;
      float t = meet(from, way, skip, min(ground, 400.0), id);
      gone += min(t, 400.0);
      if (bounce == 0) first = min(t, 200.0);
      if (id < 0) {
        if (ground < 400.0) {
          vec3 p = from + way * ground;
          if (bounce == 0) left *= uDim;
          sum += left * slate(p, gone);
          if (bounce > 2) break;
          // Polished enough to hold a dim reflection
          float f = mirror(-way.y) * 0.8;
          vec2 rough = (vec2(noise(p.xz * 1.1), noise(p.zx * 1.3 + 9.0)) - 0.5) * 0.035 + (vec2(hash(gl_FragCoord.xy + 61.0 * fract(uClock * 7.3)), hash(gl_FragCoord.yx + 89.0 * fract(uClock * 5.7))) - 0.5) * 0.012;
          left *= f;
          from = p + vec3(0.0, 1e-3, 0.0);
          dim = bounce == 0 ? uGlint : 1.0;
          way = normalize(vec3(way.x + rough.x, -way.y, way.z + rough.y));
          skip = -1;
          if (f < 0.012) break;
          continue;
        }
        sum += left * dim * around(way);
        break;
      }
      vec4 at = texelFetch(uMarbles, ivec2(id, 0), 0);
      vec4 look = texelFetch(uMarbles, ivec2(id, 2), 0);
      vec3 p = from + way * t;
      vec3 n = normalize(p - at.xyz);
      float c = max(-dot(way, n), 0.0);
      float f = mirror(c);
      // What the surface mirrors: worked out properly for the marble you look at, and guessed for those seen through it
      vec3 r = reflect(way, n);
      vec3 seen;
      if (bounce == 0) {
        int other;
        float low = r.y < -1e-4 ? -p.y / r.y : FAR;
        meet(p, r, id, min(low, 60.0), other);
        if (other >= 0) {
          vec4 its = texelFetch(uMarbles, ivec2(other, 2), 0), got = texelFetch(uReached, ivec2(other, 0), 0);
          seen = exp(-glassOf(its.x, its.y).body * 1.8) * (0.2 * got.rgb * uDay + 0.03 * got.a);
        } else seen = low < 60.0 ? slate(p + r * low, gone) : around(r);
      } else seen = around(r) * min(texelFetch(uReached, ivec2(id, 0), 0).a, 1.0) * step(0.0, r.y);
      float shade = bounce == 0 ? mix(uDim, 1.0, min(at.w * 2.0, 1.0)) : 1.0;
      left *= shade;
      sum += left * f * seen;
      left *= 1.0 - f;
      vec3 d = refract(way, n, 1.0 / GLASS);
      float len = -2.0 * dot(d, n);
      vec3 through;
      // Seen through other marbles everything is smaller than it is, so its lines are drawn softer
      vec4 inner = swirl(id, p - at.xyz, d, len, max(cone * gone, 0.0015) * (1.0 + 1.5 * float(bounce)), look, uSun, bounce < 2, through);
      dim = 1.0;
      sum += left * inner.rgb;
      left *= (1.0 - inner.a) * through;
      vec3 out_ = p + d * len;
      vec3 m = normalize(at.xyz - out_);
      way = refract(d, m, GLASS);
      left *= 1.0 - f;
      from = out_;
      skip = id;
      if (max(left.r, max(left.g, left.b)) < 0.015) break;
      // Deep in the pile the rest is guessed from the light that is about there
      if (bounce == 6) sum += left * texelFetch(uReached, ivec2(id, 0), 0).rgb * uDay * 0.25;
    }
    outColour = vec4(min(sum, vec3(14.0)), first);
  }
`;

/** Follow one ray of daylight through the marbles until it lands on the table */
export const LIGHT_VERTEX = /* glsl */ `
  ${MARBLES}
  uniform vec3 uAcross, uOver;
  uniform float uSide;   // rays along one side of the square
  uniform float uSize;   // of a spot, in pixels
  uniform bool uOnMarbles; // tell what reaches each marble, not the table
  out vec4 vLight;
  uniform uint uRound;
  uint stir(uint v) { v = v * 747796405u + 2891336453u; v = ((v >> ((v >> 28u) + 4u)) ^ v) * 277803737u; return (v >> 22u) ^ v; }
  uint state;
  float rnd() { state = stir(state); return float(state >> 8u) / 16777216.0; }
  void main() {
    float n = float(gl_VertexID);
    state = stir(uint(gl_VertexID) + stir(uRound));
    vec2 cell = vec2(mod(n, uSide), floor(n / uSide));
    vec2 aim = fract((cell + vec2(rnd(), rnd())) / uSide) * 2.0 - 1.0;
    // One ray in six comes from anywhere in the sky, and tells how open the table is
    bool sky = (uint(gl_VertexID) + uRound) % 6u == 0u;
    vec3 back = normalize(uSun + 0.015 * (rnd() - 0.5) * uAcross + 0.02 * (rnd() - 0.5) * uOver);
    if (sky) {
      float u = rnd(), a = 6.2831853 * rnd();
      back = vec3(sqrt(u) * cos(a), sqrt(1.0 - u) + 0.05, sqrt(u) * sin(a));
      back = normalize(back);
    }
    vec3 from = vec3(aim.x, 0.0, aim.y) * ${REACH.toFixed(1)};
    float high = float(GRID.y) * CELL - 0.01;
    from += back * high / back.y;
    // Aimed at a little above the table, so that a low sun still reaches the marble on top
    if (!sky) from -= vec3(back.x, 0.0, back.z) * 3.0 / back.y;
    vec3 way = -back;
    vec3 left = vec3(1.0);
    int skip = -1;
    vec3 land = vec3(FAR);
    int stop = uOnMarbles ? (sky ? 0 : int(floor(rnd() * 8.0))) : 99;
    int struck = -1;
    bool bare = true;
    for (int bounce = 0; bounce < (uOnMarbles ? 9 : 14); bounce++) {
      float ground = way.y < -1e-4 ? -from.y / way.y : FAR;
      int id;
      float t = meet(from, way, skip, min(ground, 300.0), id);
      if (id < 0) { if (ground < 300.0) land = from + way * ground; break; }
      if (bounce == stop) { struck = id; break; }
      if (sky) break;
      bare = false;
      vec3 c = texelFetch(uMarbles, ivec2(id, 0), 0).xyz;
      vec4 look = texelFetch(uMarbles, ivec2(id, 2), 0);
      vec3 p = from + way * t, m = normalize(p - c);
      vec3 d = refract(way, m, 1.0 / GLASS);
      float len = -2.0 * dot(d, m);
      Glass g = glassOf(look.x, look.y);
      float f = mirror(-dot(way, m));
      // The threads in the middle stop some of the light and colour the rest
      vec3 middle = cross(p - c, d);
      float core = smoothstep(0.62, 0.3, length(middle));
      left *= exp(-g.body * len * (bounce < 2 ? 1.0 : 0.55)) * (1.0 - f) * (1.0 - f) * mix(vec3(1.0), 0.3 + 0.6 * g.core, core * (g.style > 0.8 ? 0.0 : 0.25));
      from = p + d * len;
      way = refract(d, normalize(c - from), GLASS);
      skip = id;
      if (max(left.r, max(left.g, left.b)) < 0.01) break;
    }
    vLight = sky ? vec4(0.0, 0.0, 0.0, 6.0) : vec4(left * 1.2, 0.0);
    gl_PointSize = sky ? uSize * 2.4 : uSize;
    if (uOnMarbles) {
      // A marble in the open catches as many rays as fall on 4.44 squares of table
      vLight = (sky ? vec4(0.0, 0.0, 0.0, 6.0) : vec4(left * 1.2 * 8.0, 0.0)) * ${(4 * REACH * REACH).toFixed(1)} / (uSide * uSide * 4.44);
      gl_PointSize = 1.0;
      gl_Position = struck < 0 ? vec4(2.0, 2.0, 2.0, 1.0) : vec4((float(struck) + 0.5) / float(textureSize(uMarbles, 0).x) * 2.0 - 1.0, 0.0, 0.0, 1.0);
      return;
    }
    // Light that met no glass is held back, so that the stone stays dark and the pools of colour show
    if (bare) vLight.rgb *= 0.004;
    vLight /= gl_PointSize * gl_PointSize * 0.5;
    gl_Position = land.x > 1e5 ? vec4(2.0, 2.0, 2.0, 1.0) : vec4(land.xz / ${REACH.toFixed(1)}, 0.0, 1.0);
  }
`;
export const LIGHT_FRAGMENT = /* glsl */ `
  precision highp float;
  in vec4 vLight;
  out vec4 outColour;
  uniform float uDensity;
  uniform bool uOnMarbles;
  void main() {
    if (uOnMarbles) { outColour = vLight; return; }
    vec2 q = gl_PointCoord * 2.0 - 1.0;
    float w = max(1.0 - dot(q, q), 0.0);
    // A disc that fades like this holds π/4 · ½ of its square
    outColour = vLight * w * (0.5 / 0.3927) * uDensity;
  }
`;

export const FILL_VERTEX = /* glsl */ `
  out vec2 vUv;
  void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;
/** Mix the light that has just landed with what landed before */
export const GATHER_FRAGMENT = /* glsl */ `
  precision highp float;
  in vec2 vUv;
  out vec4 outColour;
  uniform sampler2D uFresh, uBefore;
  uniform float uShare;
  void main() { outColour = mix(texture(uBefore, vUv), texture(uFresh, vUv), uShare); }
`;

/** Mix this picture with the ones before it, following each point as the view moves */
export const BLEND_FRAGMENT = /* glsl */ `
  precision highp float;
  in vec2 vUv;
  out vec4 outColour;
  uniform sampler2D uFresh, uBefore;
  uniform vec3 uEye, uEyeWas;
  uniform mat3 uLook, uLookWas;
  uniform float uTan, uTanWas, uShift, uShiftWas, uAspect, uShare;
  uniform bool uStill;
  vec3 code(vec3 c) { c /= 1.0 + max(c.r, max(c.g, c.b)); return vec3(dot(c, vec3(0.25, 0.5, 0.25)), c.r - c.b, c.g - 0.5 * (c.r + c.b)); }
  vec3 decode(vec3 y) { float m = y.x - 0.5 * y.z; vec3 c = vec3(m + 0.5 * y.y, y.z + m, m - 0.5 * y.y); return c / max(1.0 - max(c.r, max(c.g, c.b)), 0.02); }
  void main() {
    ivec2 at = ivec2(gl_FragCoord.xy), top = textureSize(uFresh, 0) - 1;
    vec4 now = texelFetch(uFresh, at, 0);
    vec3 fresh = code(now.rgb);
    if (uStill) {
      vec3 old = code(texelFetch(uBefore, at, 0).rgb);
      outColour = vec4(max(decode(mix(old, fresh, uShare)), 0.0), 1.0);
      return;
    }
    vec3 mean = vec3(0.0), square = vec3(0.0);
    for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) {
      vec3 c = code(texelFetch(uFresh, clamp(at + ivec2(i, j), ivec2(0), top), 0).rgb);
      mean += c; square += c * c;
    }
    mean /= 9.0;
    vec3 wide = sqrt(max(square / 9.0 - mean * mean, 0.0)) * 1.5 + 0.002;
    vec2 s = (vUv * 2.0 - 1.0) * vec2(uAspect, 1.0) + vec2(0.0, uShift);
    vec3 p = uEye + normalize(uLook * vec3(s * uTan, 1.0)) * now.a;
    vec3 v = transpose(uLookWas) * (p - uEyeWas);
    vec2 was = ((v.xy / (max(v.z, 0.01) * uTanWas) - vec2(0.0, uShiftWas)) / vec2(uAspect, 1.0)) * 0.5 + 0.5;
    if (was != clamp(was, 0.0, 1.0)) { outColour = vec4(now.rgb, 1.0); return; }
    vec3 old = clamp(code(texture(uBefore, was).rgb), mean - wide, mean + wide);
    outColour = vec4(max(decode(mix(old, fresh, uShare)), 0.0), 1.0);
  }
`;
export const SHOW_FRAGMENT = /* glsl */ `
  precision highp float;
  in vec2 vUv;
  out vec4 outColour;
  uniform sampler2D uPicture;
  uniform float uShow;
  void main() { outColour = vec4(texture(uPicture, vUv).rgb * uShow, 1.0); }
`;
