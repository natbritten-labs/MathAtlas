/** Side of the square of floor whose sand is stored, m */
export const SPAN = 2.5;
/** Earlier places of the bob that linger while time runs fast, as in a photograph with a flash lamp */
export const FLASHES = 8;
/** Slope of dry sand at rest, about 33° */
const REPOSE = 0.65;

/** Sand arriving. Each stroke is a line of sand blurred by the width of the stream, and strokes add up exactly. */
export const POUR_VERTEX = /* glsl */ `
  attribute vec4 aLine; // from, to
  attribute vec2 aSand; // m³, and its colour: 0 pale, 1 blue, −1 gold
  varying vec2 vAt;     // along and across the stroke, m
  varying vec3 vSand;
  void main() {
    vec2 run = aLine.zw - aLine.xy;
    float len = max(length(run), 1e-5);
    vec2 u = length(run) > 1e-7 ? run / length(run) : vec2(1.0, 0.0);
    float pad = 0.042;
    vAt = vec2(mix(-pad, len + pad, position.x), mix(-pad, pad, position.y));
    vec2 p = aLine.xy + u * vAt.x + vec2(-u.y, u.x) * vAt.y;
    vSand = vec3(aSand, len);
    gl_Position = vec4(p * ${(2 / SPAN).toFixed(6)}, 0.0, 1.0);
  }
`;
export const POUR_FRAGMENT = /* glsl */ `
  varying vec2 vAt;
  varying vec3 vSand;
  float erf(float x) {
    float a = abs(x);
    float d = 1.0 + a * (0.278393 + a * (0.230389 + a * (0.000972 + a * 0.078108)));
    d *= d;
    return sign(x) * (1.0 - 1.0 / (d * d));
  }
  float line(float width) {
    float k = 0.70710678 / width;
    float along = 0.5 * (erf(vAt.x * k) - erf((vAt.x - vSand.z) * k)) / vSand.z;
    return along * exp(-vAt.y * vAt.y * k * k) * 0.39894228 / width;
  }
  void main() {
    // Most grains fall in the thread. A few bounce and scatter.
    float deep = 1000.0 * vSand.x * (0.93 * line(0.0011) + 0.045 * line(0.0052) + 0.025 * line(0.0135)); // mm
    gl_FragColor = vec4(deep, deep * vSand.y, 0.0, 1.0);
  }
`;

/** Sand too steep to stay slides to its neighbours. What leaves one place arrives at the next, so none is lost. */
export const SLIDE_FRAGMENT = /* glsl */ `
  uniform sampler2D uSand;
  uniform float uSteep; // the largest step between neighbouring samples, mm
  uniform vec3 uArm;    // direction of the sweeping arm on the floor, and the angle it has moved through since the last picture
  varying vec2 vUv;
  void main() {
    ivec2 at = ivec2(gl_FragCoord.xy);
    vec2 here = texelFetch(uSand, at, 0).rg;
    vec2 sum = here;
    for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
      if (i == 0 && j == 0) continue;
      bool corner = i != 0 && j != 0;
      vec2 there = texelFetch(uSand, at + ivec2(i, j), 0).rg;
      float step = there.x - here.x;
      float moved = sign(step) * max(abs(step) - uSteep * (corner ? 1.41421 : 1.0), 0.0) * (corner ? 0.06 : 0.13);
      vec2 from = moved > 0.0 ? there : here;
      sum += moved * vec2(1.0, from.y / max(from.x, 1e-4));
    }
    if (uArm.z > 0.0) {
      vec2 p = vUv - 0.5;
      float side = dot(p, vec2(-uArm.y, uArm.x)) * sign(dot(p, uArm.xy)); // ahead of the arm is positive
      float swept = length(p) * uArm.z + 0.004;
      if (side < 0.0 && side > -swept) sum = vec2(0.0);
    }
    gl_FragColor = vec4(max(sum.x, 0.0), sum.y, 0.0, 1.0);
  }
`;
export const FLAT_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

export const HALL_FRAGMENT = /* glsl */ `
  varying vec2 vScreen;
  uniform sampler2D uSand;
  uniform vec3 uEye;
  uniform mat3 uLook;       // right, up, ahead
  uniform float uTan;
  uniform float uPixel;     // angle covered by one pixel
  uniform float uTexel;     // m
  uniform float uShow;
  uniform vec2 uTurn;       // cosine and sine of the angle the floor has turned
  uniform vec3 uLamp;
  uniform vec3 uTip;        // tip of the bob
  uniform vec4 uFlash[${FLASHES}]; // where it was a moment ago, oldest first, and how much of that is still seen
  uniform float uFast;      // 0 when time runs as it does in life, 1 when it runs fast
  uniform vec3 uHook;       // where the wire goes
  uniform vec3 uLand;       // where the sand lands
  uniform float uPour;
  uniform float uTime;      // s, in the time of the pendulum
  uniform vec4 uArm;        // direction, height, sand gathered

  const float R = 0.062;    // the bob
  const float NECK = 0.040; // the brass nozzle under it
  const float CAP = 0.024;  // higher than any heap of sand
  const vec3 KEY = vec3(1.0, 0.83, 0.60);
  const vec3 FILL = vec3(0.14, 0.24, 0.80);

  float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  vec3 hash3(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
    q += dot(q, q.yxz + 33.33);
    return fract((q.xxy + q.yzz) * q.zyx);
  }
  vec2 toFloor(vec2 p) { return vec2(uTurn.x * p.x + uTurn.y * p.y, uTurn.x * p.y - uTurn.y * p.x); }
  vec2 fromFloor(vec2 p) { return vec2(uTurn.x * p.x - uTurn.y * p.y, uTurn.x * p.y + uTurn.y * p.x); }

  /** The dark hall: tall windows far away, with a little of the night in them */
  vec3 hall(vec3 d) {
    float round = atan(d.y, d.x) * 14.0 / 6.2831853;
    float up = d.z / max(length(d.xy), 1e-3);
    float x = (fract(round) - 0.5) * 2.0;
    float top = 1.30 - 0.9 * x * x;
    float pane = smoothstep(0.30, 0.25, abs(x)) * smoothstep(0.05, 0.075, up) * smoothstep(top, top - 0.05, up);
    pane *= 0.35 + 0.65 * smoothstep(0.012, 0.03, abs(x)) * smoothstep(0.004, 0.012, abs(fract(up * 7.0) - 0.5));
    vec3 c = vec3(0.0008, 0.0011, 0.0030) * (1.0 + 2.0 * exp(-up * up * 14.0));
    c += pane * vec3(0.010, 0.018, 0.052) * (0.5 + 0.5 * hash(vec2(floor(round), 3.0)));
    return c;
  }

  /** Height of the sand, m, at a place in the turning axes of the floor */
  vec2 sandAt(vec2 p, float lod) { return textureLod(uSand, p / ${SPAN.toFixed(2)} + 0.5, lod).rg; }
  float crest(vec2 p) {
    if (uArm.w <= 0.0) return 0.0;
    float along = dot(p, uArm.xy);
    float ahead = dot(p, vec2(-uArm.y, uArm.x)) * sign(along) - 0.008;
    float r = abs(along);
    float size = uArm.w * (0.6 + 0.4 * sin(r * 61.0) * sin(r * 23.0 + 1.0)) * smoothstep(1.12, 1.0, r) * smoothstep(0.0, 0.1, r);
    return ahead < 0.0 ? 0.0 : max(size - abs(ahead - size * 0.7) * 0.62, 0.0);
  }
  float height(vec2 p, float lod) { return sandAt(p, lod).x * 1e-3 + crest(p); }

  /** How much of the lamp reaches a point on the sand past the ridges beside it. The slope limit lets it take long steps safely. */
  float lampReaches(vec2 p, float z, vec3 l, float lod) {
    float across = length(l.xy);
    float reach = 1.0;
    float t = 0.0012;
    for (int i = 0; i < 16; i++) {
      float rise = z + 0.00012 + l.z * t;
      if (rise > CAP || t > 0.13) break;
      float gap = rise - height(p + l.xy * t, lod);
      reach = min(reach, 0.5 + gap / (0.018 * t + 0.00022));
      if (reach <= 0.0) return 0.0;
      t += max(gap, 0.0002) / (${REPOSE.toFixed(2)} * across - l.z + 0.12) + 0.0004;
    }
    return smoothstep(0.0, 1.0, reach);
  }

  /** The shadow of the bob */
  float bobShade(vec3 p, vec3 l, float far) {
    vec3 c = uTip + normalize(uHook - uTip) * (NECK + R) - p;
    float t = clamp(dot(c, l), 0.0, far);
    float soft = 0.002 + 0.028 * t;
    float lit = smoothstep(R - soft, R + soft, length(c - l * t));
    vec3 neck = uTip + vec3(0.0, 0.0, 0.02) - p;
    float tn = max(dot(neck, l), 0.0);
    return lit * mix(1.0, smoothstep(0.004, 0.014 + 0.03 * tn, length((neck - l * tn).xy)), step(abs(neck.z - l.z * tn), 0.022));
  }

  vec3 lampOn(vec3 p, out vec3 l, out float far) {
    vec3 to = uLamp - p;
    far = length(to);
    l = to / far;
    // Its shade keeps the light on the drawing, and the hall beyond stays black
    return KEY * 2.35 * pow(2.6 / far, 0.55) * (1.0 - smoothstep(1.08, 1.62, length(p.xy)));
  }

  vec3 sandColour(float tone) { return mix(vec3(0.93, 0.87, 0.75), tone > 0.0 ? vec3(0.055, 0.155, 1.0) : vec3(0.96, 0.40, 0.055), abs(tone)); }

  /** The floor itself: black stone, with just enough light in it to show a shadow */
  const vec3 STONE = vec3(0.0085, 0.0088, 0.0105);

  /** Specks of mica at some depth under the polish */
  float mica(vec2 p, float size, float px) {
    vec2 c = floor(p / size);
    vec3 w = hash3(c + 311.0);
    float wide = max(size * 0.03, px * 0.7);
    return step(0.80, w.z) * smoothstep(wide, wide * 0.4, length(p - (c + 0.2 + 0.6 * w.xy) * size)) * min(1.0, size * 0.045 / px) * (0.3 + w.x);
  }
  float cloud(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + 1.0), f.x), f.y);
  }

  /** Sand and floor as the bob mirrors them: the same light, less detail */
  vec3 floorInSteel(vec3 ro, vec3 rd, float spread) {
    float t = ro.z / max(-rd.z, 1e-3);
    vec3 p = ro + rd * t;
    float r = length(p.xy);
    float lod = clamp(log2(spread * t / (sqrt(max(-rd.z, 0.05)) * uTexel)), 0.0, 9.0);
    vec3 l; float far;
    vec3 key = lampOn(p, l, far);
    vec3 c = STONE * key * l.z * bobShade(p, l, far) + vec3(0.0010, 0.0014, 0.003);
    if (r < 1.2) {
      vec2 q = toFloor(p.xy);
      float e = uTexel * exp2(lod);
      vec2 s = sandAt(q, lod);
      vec2 lf = toFloor(l.xy);
      float slope = (sandAt(q - normalize(lf) * e, lod).x - sandAt(q + normalize(lf) * e, lod).x) * 1e-3 / (2.0 * e);
      float cover = 1.0 - exp(-s.x * 5.0);
      float lit = max((l.z - slope * length(l.xy)) / sqrt(1.0 + slope * slope), 0.0);
      c += sandColour(clamp(s.y / max(s.x, 1e-3), -1.0, 1.0)) * cover * (key * lit * bobShade(p, l, far) + FILL * 0.05);
      c += smoothstep(0.012, 0.004, abs(r - 1.165)) * vec3(0.8, 0.5, 0.2) * 0.12;
    }
    return c;
  }

  /** Distance to the bob, in the plane through its axis: x outwards, y up from the tip */
  vec2 bobShape(vec2 q) {
    float ball = length(q - vec2(0.0, NECK + R)) - R;
    float s = clamp(q.y / (NECK + 0.006), 0.0, 1.0);
    float neck = max((q.x - mix(0.0028, 0.0145, s * s * (1.4 - 0.4 * s))) * 0.93, max(-q.y, q.y - NECK - 0.006));
    float ring = length(max(abs(q - vec2(0.0, NECK + 0.0035)) - vec2(0.0165, 0.0016), 0.0)) - 0.0012;
    float top = NECK + 2.0 * R;
    float cap = length(max(abs(q - vec2(0.0, top + 0.002)) - vec2(0.013, 0.005), 0.0)) - 0.0015;
    float stem = max(q.x - mix(0.0075, 0.0025, clamp((q.y - top) / 0.034, 0.0, 1.0)), max(top - q.y, q.y - top - 0.034));
    float brass = min(min(neck, ring), min(cap, stem));
    return ball < brass ? vec2(ball, 0.0) : vec2(brass, 1.0);
  }

  /** The bob at one instant. Returns its colour, and how much of the pixel it covers. */
  vec4 bobSeen(vec3 ro, vec3 rd, vec3 tip) {
    vec3 axis = normalize(uHook - tip);
    vec3 c = tip + axis * (NECK + R);
    vec3 oc = c - ro;
    float mid = dot(oc, rd);
    if (mid < 0.0) return vec4(0.0);
    float miss = length(oc - rd * mid);
    if (miss > 0.105) return vec4(0.0);
    float t = max(mid - 0.105, 0.0);
    float px = uPixel * mid;
    float near = 1.0, tNear = t;
    vec2 d;
    vec3 p, q;
    bool hit = false;
    for (int i = 0; i < 40; i++) {
      p = ro + rd * t;
      q = p - tip;
      float y = dot(q, axis);
      d = bobShape(vec2(length(q - axis * y), y));
      if (d.x < near) { near = d.x; tNear = t; }
      if (d.x < px * 0.25) { hit = true; break; }
      t += d.x;
      if (t > mid + 0.105) break;
    }
    float cover = hit ? 1.0 : clamp(1.0 - near / px, 0.0, 1.0);
    if (cover <= 0.0) return vec4(0.0);
    p = ro + rd * tNear;
    q = p - tip;
    float y = dot(q, axis);
    vec3 out3 = q - axis * y;
    float x = max(length(out3), 1e-5);
    const vec2 e = vec2(0.0006, 0.0);
    vec2 g = vec2(bobShape(vec2(x, y) + e.xy).x - bobShape(vec2(x, y) - e.xy).x, bobShape(vec2(x, y) + e.yx).x - bobShape(vec2(x, y) - e.yx).x);
    float brass = bobShape(vec2(x, y)).y;
    float belt = abs(y - NECK - R);
    if (brass < 0.5) brass = smoothstep(px, -px, belt - 0.0042);
    vec3 n = normalize(out3 / x * g.x + axis * g.y + rd * -1e-4);
    float facing = max(-dot(n, rd), 0.0);
    vec3 r = reflect(rd, n);
    vec3 l; float far;
    vec3 key = lampOn(p, l, far);
    // What the metal mirrors
    vec3 seen;
    if (r.z < -0.002) seen = floorInSteel(p, r, 2.5 * px / (R * max(facing, 0.12)) + 0.004);
    else seen = hall(r) * 5.0 + vec3(0.030, 0.045, 0.090) * smoothstep(0.35, 1.0, r.z);
    float towards = max(dot(r, l), 0.0);
    // The lamp has a tall narrow shade
    vec3 off = r - l * dot(r, l);
    float lampShape = smoothstep(0.075, 0.045, length(off.xy)) * smoothstep(0.20, 0.15, abs(off.z)) * step(0.0, dot(r, l));
    seen += KEY * (11.0 * lampShape + 0.12 * pow(towards, 40.0) + 0.05 * pow(towards, 4.0));
    vec3 metal = mix(vec3(0.80, 0.83, 0.88), vec3(1.0, 0.63, 0.26), brass);
    metal = mix(metal, vec3(1.0), pow(1.0 - facing, 5.0));
    vec3 col = metal * seen;
    // Machining marks scatter a little light
    float turned = 0.6 + 0.4 * hash(vec2(floor(y * 2600.0), 1.0));
    col += metal * key * max(dot(n, l), 0.0) * mix(0.010, 0.045, brass) * turned;
    col += metal * FILL * 0.010 * max(dot(n, normalize(vec3(0.7, 0.3, 0.5))), 0.0);
    // A fine groove on either side of the belt
    if (bobShape(vec2(x, y)).y < 0.5) col *= smoothstep(0.0, 0.0016, abs(belt - 0.0046));
    return vec4(col, cover);
  }

  /** Everything on the floor along one ray */
  vec3 ground(vec3 ro, vec3 rd) {
    float down = max(-rd.z, 1e-4);
    float tFlat = ro.z / down;
    vec3 flat3 = ro + rd * tFlat;
    float r = length(flat3.xy);
    float px = uPixel * tFlat;
    float slant = 1.0 / down;
    vec3 l; float far;
    vec3 key = lampOn(flat3, l, far);

    // Polished black stone
    vec3 up = reflect(rd, vec3(0.0, 0.0, 1.0));
    float clear = 0.10 + 0.75 * pow(1.0 - down, 5.0);
    vec3 col = hall(up) * clear * 1.5;
    float shade = bobShade(flat3, l, far);
    float speck = mix(1.0, 0.7 + 0.6 * hash(floor(toFloor(flat3.xy) / 0.0008)), smoothstep(0.0011, 0.0004, px));
    // Light goes a little way into the stone, so its veins and specks lie under the surface
    vec2 inside = toFloor(flat3.xy);
    vec2 sink = toFloor(rd.xy) / sqrt(1.0 - 0.45 * dot(rd.xy, rd.xy)) * 0.66;
    vec2 q = (inside + sink * 0.02) * 2.3;
    float vein = 1.0 - abs(2.0 * cloud(q + 1.7 * cloud(q * 1.9)) - 1.0);
    vein = vein * vein * vein * vein;
    vec3 deepLight = key * (0.0007 * vein + 0.045 * mica(inside + sink * 0.006, 0.013, px) + 0.030 * mica(inside + sink * 0.03, 0.021, px));
    vec3 stoneLit = STONE * speck * key * l.z * shade;
    if (r >= 1.22) col += stoneLit + deepLight * 0.5;

    // The ring: 360 marks, let into the floor, turning with it
    vec2 on = toFloor(flat3.xy);
    float line = px * mix(1.0, slant, 0.35) * 0.6;
    if (r > 1.1 && r < 1.3) {
      float degrees = atan(on.y, on.x) * 57.29578;
      float tick = abs(fract(degrees) - 0.5);
      float ten = abs(fract(degrees * 0.1) - 0.5) * 10.0;
      float w = r / 57.29578;
      float aa = line;
      float band = smoothstep(0.0275 + aa, 0.0275 - aa, abs(r - 1.195));
      float cut = smoothstep(0.0011 + aa, 0.0011 - aa, (0.5 - tick) * w) * smoothstep(1.196 - aa, 1.196 + aa, r) * smoothstep(1.214 + aa, 1.214 - aa, r);
      cut = max(cut, smoothstep(0.0016 + aa, 0.0016 - aa, (5.0 - ten) * w) * smoothstep(1.180 - aa, 1.180 + aa, r) * smoothstep(1.214 + aa, 1.214 - aa, r));
      vec2 round = flat3.yx * vec2(-1.0, 1.0) / r;
      // Brushed round and round, so it shines across the brushing
      vec3 h = normalize(l - rd);
      float along = dot(h.xy, round);
      float shine = pow(max(1.0 - along * along, 0.0), 60.0);
      vec3 brass = vec3(1.0, 0.62, 0.25) * (key * l.z * (0.10 + 0.9 * shine) * shade * 0.30 + FILL * 0.022 + hall(up) * 2.0);
      col = mix(col, brass * (1.0 - 0.88 * cut), band);
      col *= 1.0 - 0.7 * smoothstep(0.0035 + aa, 0.0, abs(abs(r - 1.195) - 0.030));
    }
    // The hall floor beyond: large slabs
    if (r > 1.24) {
      vec2 slab = abs(fract(flat3.xy / 1.7 + 0.25) - 0.5) * 1.7;
      float joint = smoothstep(0.004 + px * slant, 0.0, min(0.85 - slab.x, 0.85 - slab.y));
      col *= 1.0 - 0.6 * joint;
    }

    if (r < 1.22) {
      // Walk down the ray to the surface of the sand
      vec2 a = toFloor(ro.xy), d = toFloor(rd.xy);
      float slope = length(rd.xy);
      float lod = max(0.0, log2(px / uTexel));
      float t = (ro.z - CAP) / down;
      float z = CAP, h = 0.0;
      for (int i = 0; i < 18; i++) {
        z = ro.z - down * t;
        h = height(a + d * t, lod);
        if (z - h < 0.00006 || t > tFlat) break;
        t += (z - h) / (down + 0.78 * slope);
      }
      t = min(t, tFlat);
      vec2 p = a + d * t;
      // One pixel covers more of the floor along the line of sight than across it
      vec2 u = d / max(slope, 1e-4);
      vec2 gx = vec2(-u.y, u.x) * px / ${SPAN.toFixed(2)}, gy = u * px * min(slant, 12.0) / ${SPAN.toFixed(2)};
      vec2 uv = p / ${SPAN.toFixed(2)} + 0.5;
      vec2 s = textureGrad(uSand, uv, gx, gy).rg;
      float e = max(uTexel, px * 0.75);
      float k = e / ${SPAN.toFixed(2)};
      vec2 grad = vec2(
        textureGrad(uSand, uv + vec2(k, 0.0), gx, gy).r - textureGrad(uSand, uv - vec2(k, 0.0), gx, gy).r,
        textureGrad(uSand, uv + vec2(0.0, k), gx, gy).r - textureGrad(uSand, uv - vec2(0.0, k), gx, gy).r) * 1e-3 / (2.0 * e);
      float heap = crest(p);
      if (uArm.w > 0.0) grad += vec2(crest(p + vec2(e, 0.0)) - crest(p - vec2(e, 0.0)), crest(p + vec2(0.0, e)) - crest(p - vec2(0.0, e))) / (2.0 * e);
      float deep = s.x + heap * 1e3; // mm
      vec3 lf = vec3(toFloor(l.xy), l.z);
      float reach = lampReaches(p, max(ro.z - down * t, 0.0), lf, lod) * shade;
      if (r < 1.165) {
        // The lit sand glows softly in the polish, and close up each ridge is mirrored in it
        vec2 glow = 0.6 * sandAt(p, lod + 4.0) + 0.4 * sandAt(p, lod + 5.5);
        col += STONE * speck * key * l.z * reach + deepLight * (0.35 + 0.65 * reach);
        col += sandColour(clamp(glow.y / max(glow.x, 1e-3), -1.0, 1.0)) * key * (1.0 - exp(-glow.x * 1.2)) * 0.013;
        if (down < 0.5 && s.x < 0.4) {
          float rise = 0.0;
          for (int i = 0; i < 8; i++) {
            float up2 = height(p + d * rise, lod);
            float gap = down * rise - up2;
            if (gap < 0.00005 && up2 > 0.0003) {
              vec2 m = p + d * rise;
              vec2 ms = sandAt(m, lod);
              float back = (sandAt(m + lf.xy * 0.001, lod).x - sandAt(m - lf.xy * 0.001, lod).x) * 0.5;
              col += sandColour(clamp(ms.y / max(ms.x, 1e-3), -1.0, 1.0)) * (key * clamp(l.z - back, 0.0, 1.0) + FILL * 0.05) * clear * 1.6;
              break;
            }
            rise += max(gap, 0.0) / max(0.7 * slope - down, 0.05) + 0.0006;
            if (rise > 0.03) break;
          }
        }
      }
      if (deep > 0.002) {
        float tone = heap > 0.0 ? 0.0 : clamp(s.y / max(s.x, 1e-3), -1.0, 1.0);
        vec3 n = normalize(vec3(-grad, 1.0));
        vec3 vf = -vec3(d, rd.z);

        // Single grains, where the eye is close enough to tell them apart
        const float G = 0.00085;
        float close = smoothstep(0.62, 0.22, px / G);
        float cover = 1.0 - exp(-deep * 4.2);
        vec3 stone = vec3(1.0);
        if (close < 1.0) {
          // From farther off a speck stands for a few grains: as many specks as there is sand to cover the floor
          float level = log2(max(px * 1.3, G) / G);
          float some = 0.0, tint = 0.0;
          for (float i = 0.0; i < 2.0; i++) {
            float size = G * exp2(floor(level) + i);
            float w = hash(floor(p / size) + 31.0 * (floor(level) + i));
            float part = i < 0.5 ? 1.0 - fract(level) : fract(level);
            some += part * step(w, cover);
            tint += part * fract(w * 57.0);
          }
          cover = mix(some, cover, smoothstep(0.75, 0.99, cover));
          stone *= 0.72 + 0.56 * tint;
        }
        if (close > 0.0) {
          vec2 cell = floor(p / G), at = p / G;
          float best = 9.0;
          vec2 to = vec2(0.0), who = vec2(0.0);
          for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
            vec2 c = cell + vec2(float(i), float(j));
            vec3 w = hash3(c + 700.0);
            // Where the sand is thin there are only some
            if (w.z > deep * 2.6) continue;
            vec2 o = at - c - 0.15 - 0.7 * w.xy;
            float dd = dot(o, o) / (0.55 + 0.6 * hash(c));
            if (dd < best) { best = dd; to = o; who = c; }
          }
          float ball = smoothstep(0.50, 0.34, best);
          float solid = smoothstep(0.35, 0.9, deep);
          vec3 kind = hash3(who + 91.0);
          vec3 tint = mix(vec3(1.0), kind.x > 0.86 ? vec3(0.95, 0.62, 0.34) : kind.x > 0.74 ? vec3(0.42, 0.34, 0.30) : vec3(1.12, 1.10, 1.08), 0.75);
          vec3 gn = normalize(vec3(to * 1.5, sqrt(max(1.0 - dot(to, to) * 1.6, 0.08))));
          gn = normalize(gn + (kind - 0.5) * 0.35);
          n = normalize(mix(n, normalize(n + vec3(gn.xy, 0.0) * 0.95), close));
          stone = mix(vec3(1.0), tint * (0.72 + 0.5 * kind.y) * mix(0.42, 1.0, smoothstep(0.85, 0.2, best)), close) * mix(stone, vec3(1.0), close);
          cover = mix(cover, max(ball, solid), close);
        }

        float lit = max(dot(n, lf), 0.0) * reach;
        float lower = textureLod(uSand, uv, lod + 4.0).r;
        float open = clamp(1.0 + (s.x - lower) * 0.35, 0.35, 1.1);
        vec3 fillFrom = normalize(vec3(toFloor(vec2(0.86, -0.35)), 0.42));
        vec3 body = sandColour(tone) * stone * (key * lit + FILL * open * (0.022 + 0.085 * max(dot(n, fillFrom), 0.0)));

        // Here and there a crystal face catches the lamp, at whatever size the eye can still see
        float level = log2(max(px * 1.6, 0.0009) / 0.0009);
        vec3 half3 = normalize(lf + vf);
        for (float i = 0.0; i < 2.0; i++) {
          float size = 0.0009 * exp2(floor(level) + i);
          vec2 c = floor(p / size + i * 0.5);
          vec3 w = hash3(c + 17.0 * floor(level) + 17.0 * i);
          vec3 face = normalize(vec3((w.xy - 0.5) * 2.4, 1.0) + vec3(n.xy, 0.0));
          float flash = pow(max(dot(face, half3), 0.0), 220.0) * step(0.45, w.z);
          float weight = i < 0.5 ? 1.0 - fract(level) : fract(level);
          vec2 o = fract(p / size + i * 0.5) - 0.5;
          body += key * flash * weight * 5.0 * reach * smoothstep(0.5, 0.2, length(o));
        }
        col = mix(col, body, clamp(cover, 0.0, 1.0));
      }
    }
    return col;
  }

  /** The bar that sweeps the floor */
  float barHit(vec3 ro, vec3 rd, out vec3 n) {
    vec3 half3 = vec3(1.145, 0.0055, 0.5 * uArm.z);
    vec2 dir = fromFloor(uArm.xy);
    vec3 o = vec3(dot(ro.xy, dir), dot(ro.xy, vec2(-dir.y, dir.x)), ro.z - half3.z);
    vec3 d = vec3(dot(rd.xy, dir), dot(rd.xy, vec2(-dir.y, dir.x)), rd.z);
    vec3 m = 1.0 / (abs(d) + 1e-6) * sign(d + 1e-9);
    vec3 k = abs(m) * half3;
    vec3 t1 = -m * o - k, t2 = -m * o + k;
    float tn = max(max(t1.x, t1.y), t1.z), tf = min(min(t2.x, t2.y), t2.z);
    if (tn > tf || tf < 0.0) return -1.0;
    vec3 f = -sign(d) * step(t1.yzx, t1.xyz) * step(t1.zxy, t1.xyz);
    n = vec3(f.x * dir + f.y * vec2(-dir.y, dir.x), f.z);
    return tn;
  }

  /** Closest approach of the ray to a straight thread: distance from it, how far along it, and how far away */
  vec3 threadAt(vec3 ro, vec3 rd, vec3 a, vec3 b) {
    vec3 ab = b - a, w = ro - a;
    float B = dot(rd, ab), C = dot(ab, ab), D = dot(rd, w), E = dot(ab, w);
    float den = max(C - B * B, 1e-9);
    float s = clamp((E - B * D) / den, 0.0, 1.0);
    float t = max(dot(a + ab * s - ro, rd), 0.0);
    return vec3(length(ro + rd * t - a - ab * s), s, t);
  }

  /** The wire: a hair of light that goes up into the dark. "more" widens it for a ray that has already come some way. */
  float wireSeen(vec3 ro, vec3 rd, vec3 tip, float more) {
    vec3 top = normalize(uHook - tip);
    vec3 w = threadAt(ro, rd, tip + top * (NECK + 2.0 * R + 0.03), tip + top * 12.0);
    float px = uPixel * w.z + more;
    float high = w.y * 12.0;
    return smoothstep(1.0, 0.0, w.x / max(0.0008, px * 0.95)) * min(1.0, 0.0024 / px + 0.35) / (1.0 + 0.5 * high * high);
  }

  void main() {
    vec3 rd = normalize(uLook * vec3(vScreen * uTan, 1.0));
    vec3 ro = uEye;
    vec3 col;
    if (rd.z < -0.002) {
      col = ground(ro, rd);
      // The bob in the polish of the floor, where no sand lies
      vec3 p = ro + rd * (ro.z / -rd.z);
      float bare = exp(-sandAt(toFloor(p.xy), 1.0).x * 9.0);
      float clear = 0.12 + 0.85 * pow(1.0 + rd.z, 5.0);
      if (bare * clear > 0.004) {
        vec3 up = vec3(rd.xy, -rd.z);
        vec4 b = bobSeen(p, up, uTip);
        col = mix(col, b.rgb * clear + col * (1.0 - clear) * 0.4, b.a * bare * min(1.0, clear * 4.0));
        col += (1.0 - b.a) * bare * clear * KEY * 0.9 * exp(-2.2 * length(p.xy - uTip.xy)) * wireSeen(p, up, uTip, uPixel * length(p - ro));
      }
      if (uArm.z > 0.0005) {
        vec3 n;
        float t = barHit(ro, rd, n);
        vec3 l; float far;
        if (t > 0.0) {
          vec3 q = ro + rd * t;
          vec3 key = lampOn(q, l, far);
          vec3 h = normalize(l - rd);
          col = vec3(1.0, 0.63, 0.27) * (key * (0.12 * max(dot(n, l), 0.0) + 0.35 * pow(max(dot(n, h), 0.0), 40.0)) + FILL * 0.03 + hall(reflect(rd, n)) * 3.0) * bobShade(q, l, far);
        } else {
          lampOn(p, l, far);
          if (barHit(p + l * 0.0005, l, n) > 0.0) col *= 0.12;
        }
      }
    } else {
      col = hall(rd);
    }

    // The falling sand
    if (uPour > 0.0) {
      vec3 s = threadAt(ro, rd, uTip, uLand);
      float px = uPixel * s.z;
      float fell = sqrt(2.0 * s.y * length(uLand - uTip) / 9.80665); // s since it left
      float batch = (uTime - fell) * 900.0;
      float real = 1.0 - uFast;
      float wide = mix(0.0013, 0.0009, s.y);
      vec3 beside = cross(uLand - uTip, rd);
      float across = dot(ro + rd * s.z - mix(uTip, uLand, s.y), normalize(beside)) / wide;
      // Grains side by side, each falling faster than the one above it
      float lane = floor(across * 2.3 + 0.5);
      float each = batch + 7.0 * hash(vec2(lane, 2.0));
      float kind = hash(vec2(floor(each), lane + 9.0));
      vec2 inside = vec2(fract(across * 2.3 + 0.5), fract(each)) - 0.35 - 0.3 * vec2(kind, fract(kind * 7.0));
      float space = 4.4 * sqrt(max(s.y, 0.01)) * sqrt(length(uLand - uTip)) / 900.0;
      float grainy = real * smoothstep(px * 0.8, px * 2.5, space);
      float cover = clamp((wide - s.x) / px + 0.5, 0.0, 1.0) * min(1.0, wide / px * 2.0);
      cover *= mix(1.0, step((0.12 + 0.14 * abs(lane)) * smoothstep(0.0, 0.6, s.y), kind) * mix(1.0, smoothstep(0.34, 0.18, dot(inside, inside)), smoothstep(0.0, 0.35, s.y)), grainy);
      vec3 l; float far;
      vec3 key = lampOn(uLand, l, far);
      col = mix(col, vec3(0.9, 0.8, 0.64) * (key * 0.40 + FILL * 0.05) * (1.1 - 0.5 * min(s.x / wide, 1.0)) * mix(1.0, (0.45 + 0.8 * kind) * (1.15 - 1.6 * dot(inside, inside)), grainy), cover * uPour);
      // Grains that bounce where the thread lands, each on its own small arc
      if (real > 0.5 && px < 0.0006) for (float i = 0.0; i < 18.0; i++) {
        float beat = uTime * (9.0 + 5.0 * hash(vec2(i, 1.0))) + i * 0.37;
        vec3 w = hash3(vec2(i, floor(beat)));
        float t = fract(beat);
        float turn = 6.2831853 * w.x, out2 = (0.004 + 0.022 * w.y * w.y) * t;
        vec3 g = uLand + vec3(cos(turn) * out2, sin(turn) * out2, 0.0022 + (0.001 + 0.009 * w.z * w.z) * 4.0 * t * (1.0 - t)) - ro;
        float d = length(g - rd * dot(g, rd));
        col = mix(col, vec3(0.9, 0.8, 0.64) * key * (0.15 + 0.35 * w.x), uPour * clamp((0.00022 + 0.00018 * w.y - d) / px + 0.5, 0.0, 1.0));
      }
    }

    // The bob, over the places it was seen a moment ago
    for (int i = 0; i < ${FLASHES}; i++) {
      vec4 f = uFlash[i];
      if (f.w < 0.01) continue;
      vec4 b = bobSeen(ro, rd, f.xyz);
      col = mix(col, b.rgb, b.a * f.w) + (1.0 - b.a) * KEY * wireSeen(ro, rd, f.xyz, 0.0) * f.w * 0.35;
    }
    vec4 b = bobSeen(ro, rd, uTip);
    col = mix(col + KEY * 1.3 * wireSeen(ro, rd, uTip, 0.0), b.rgb, b.a);
    gl_FragColor = vec4(max(col, 0.0) * uShow, 1.0);
  }
`;
