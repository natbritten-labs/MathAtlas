import { PULL_WIDTH, RING_RADIUS, RINGS, RIPPLE, SWAY } from '@/lib/loop-quantum-gravity/weave';

/** At most this many sizes of fold at once, and this many pulls */
export const MOST_FOLDS = 7;
export const MOST_PULLS = 2;
/** Boxes along each edge of the table of nearest rings */
export const TABLE = 44;

const num = (x: number) => (Number.isInteger(x) ? `${x}.0` : String(x));

/** The weave, its folds and its pulls, for all that has to know where a thread is */
const WEAVE = /* glsl */ `
  precision highp sampler3D;
  const float RADIUS = ${num(RING_RADIUS)};
  uniform sampler3D uTable;
  uniform vec3 uCentres[${RINGS.length}];
  uniform vec3 uNormals[${RINGS.length}];
  uniform vec4 uFolds[${MOST_FOLDS}]; // direction times wave number, height, phase
  uniform float uTurns[${MOST_FOLDS}];
  uniform int uFoldCount;
  uniform float uSway;
  uniform int uPullCount;
  uniform vec4 uPullAt[${MOST_PULLS}];  // where, and how much is held
  uniform vec4 uPullBy[${MOST_PULLS}];  // which way, and the height of the ripple
  uniform float uPullGone[${MOST_PULLS}];
  uniform vec3 uAxis;    // the diagonal of the cube that the eye looks along
  uniform float uWire;
  uniform vec3 uRest;    // the point of the resting weave in the middle of the picture
  uniform float uFront;  // rings whose middles stand further out than this are left out, whole layers at a time

  float fold(vec2 q) {
    float sum = 0.0;
    for (int i = 0; i < uFoldCount; i++) {
      vec4 f = uFolds[i];
      float a = f.x * q.x + f.y * q.y, b = f.x * q.y - f.y * q.x;
      sum += f.z * (sin(a + 0.9 * sin(0.34 * b + uTurns[i]) + f.w) + 0.30 * sin(0.30 * b - 1.6 * a + 1.7 - 0.7 * f.w));
    }
    return sum;
  }
  vec3 unpulled(vec3 p) {
    vec3 sum = vec3(0.0);
    for (int i = 0; i < uPullCount; i++) {
      float r = distance(p, uPullAt[i].xyz), o = r - uPullGone[i];
      sum += uPullBy[i].xyz * (uPullAt[i].w * exp(-r * r / ${num(2 * PULL_WIDTH ** 2)})
        + uPullBy[i].w * exp(-o * o / ${num(2 * RIPPLE.width ** 2)}) * cos(${num(RIPPLE.wave)} * o) / (1.0 + r));
    }
    return p - sum;
  }
  /** The place of the flat, regular weave that is shown at p */
  vec3 resting(vec3 p) {
    if (uPullCount > 0) p = unpulled(p);
    p.y -= fold(p.xz);
    p.x -= ${num(SWAY.height)} * sin(${num(SWAY.y)} * p.y + ${num(SWAY.z)} * p.z + uSway);
    return p;
  }

  /** The nearest ring: its middle, and its number */
  vec3 nearest(vec3 X, out int id) {
    vec3 cube = floor(X);
    vec4 t = floor(texture(uTable, X) * 255.0 + 0.5);
    id = int(t.x);
    float c = t.y;
    vec3 move = vec3(mod(c, 3.0), mod(floor(c / 3.0), 3.0), floor(c / 9.0)) - 1.0;
    return cube + move + uCentres[id];
  }

  /** Distance from a point of the resting weave to the nearest wire */
  float gap(vec3 X) {
    int id;
    vec3 v = X - nearest(X, id), n = uNormals[id];
    float h = dot(v, n);
    return length(vec2(h, length(v - n * h) - RADIUS)) - uWire;
  }
`;

/**
 * The whole picture, ray by ray. Far away it is a folded, shining surface. Close up the ray is followed
 * from thread to thread through the same folds, and each thread is drawn as finely as the pixel allows.
 */
export const WEAVE_FRAGMENT = /* glsl */ `
  #define TAU 6.2831853
  #define PI 3.1415927
  const float CLEAR = 0.178;
  varying vec2 vScreen;
  ${WEAVE}
  uniform vec3 uEye;
  uniform mat3 uView;
  uniform float uLens;   // tangent of half the angle of view
  uniform float uPixel;  // width of a pixel, one unit away
  uniform float uSize;   // distance from the eye to what it looks at
  uniform float uAperture;
  uniform vec3 uShown;   // where uRest is shown
  uniform float uInside; // 1 among the rings, 0 above the cloth
  uniform float uTime;
  uniform float uDawn;
  uniform int uSteps;
  uniform vec3 uSheetAt;
  uniform vec3 uSheetN;
  uniform vec3 uSheetU;
  uniform vec3 uSheetV;
  uniform float uSheetHalf;
  uniform float uSheet;  // its brightness

  const vec3 MOON = normalize(vec3(-0.42, 0.80, -0.44));
  const vec3 LAMP = normalize(vec3(0.86, 0.20, 0.30));
  // Among the rings the moon stands over the eye's left shoulder, so that every ring shows its form
  const vec3 KEY = normalize(vec3(-0.42, 1.06, 0.24));
  const vec3 SIDE = normalize(vec3(0.91, -0.12, -0.16));
  const vec3 COOL = vec3(0.80, 0.91, 1.12);
  const vec3 WARM = vec3(1.10, 0.74, 0.44);

  float hash(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
  float hash2(vec2 p) { return hash(vec3(p, 7.0)); }

  vec2 slope(vec2 q) {
    vec2 sum = vec2(0.0);
    for (int i = 0; i < uFoldCount; i++) {
      vec4 f = uFolds[i];
      vec2 da = f.xy, db = vec2(-f.y, f.x);
      float a = dot(da, q), b = dot(db, q), c = 0.34 * b + uTurns[i];
      sum += f.z * (cos(a + 0.9 * sin(c) + f.w) * (da + 0.306 * cos(c) * db) + 0.30 * cos(0.30 * b - 1.6 * a + 1.7 - 0.7 * f.w) * (0.30 * db - 1.6 * da));
    }
    return sum;
  }
  /** What a polished thing reflects: a night with a moon and one lamp */
  vec3 night(vec3 r, float rough) {
    float up = r.y * 0.5 + 0.5;
    vec3 c = mix(vec3(0.004, 0.006, 0.014), vec3(0.030, 0.046, 0.095), up * up);
    float m = max(dot(r, MOON), 0.0), l = max(dot(r, LAMP), 0.0);
    c += COOL * (0.16 * pow(m, 5.0) + 0.55 * pow(m, 26.0) + mix(2.6 * pow(m, 420.0), 0.0, rough));
    c += WARM * (0.012 * pow(l, 5.0) + 0.16 * pow(l, 40.0));
    return c;
  }

  /** The cloth far away: heavy silk by moonlight, folded */
  vec3 satin(vec3 p, vec3 rd, out float shine) {
    const vec2 ACROSS = vec2(0.54, 0.84), ALONG = vec2(-0.84, 0.54);
    vec2 g = slope(p.xz);
    // Fine creases run along the folds, always of the size the eye can just see
    float u = dot(p.xz, ACROSS), v = dot(p.xz, ALONG), size = log2(uSize * uLens * 0.05), first = floor(size), crease = 0.0;
    for (int k = 0; k < 4; k++) {
      float long_ = exp2(first + float(k)), share = sin(PI * (float(k) + 1.0 - size + first) / 5.0);
      float a = TAU * v / (long_ * 24.0) + 1.7 * (first + float(k));
      crease += share * share * smoothstep(3.0, 9.0, long_) * cos(TAU * u / long_ + 3.0 * sin(a) + 1.1 * sin(2.3 * a + 1.0)) * (0.5 + 0.5 * sin(0.7 * a + TAU * u / (long_ * 5.3)));
    }
    // Silk shines across its threads: a flank that leans to the moon is bright from end to end, the other lies in the dark
    float s = -dot(g, ACROSS) - 0.12 * dot(g, ALONG) + 0.075 * crease;
    float face = smoothstep(-0.25, 1.0, s), away = smoothstep(0.02, 0.55, -s);
    float bright = 0.46 * pow(smoothstep(0.08, 1.6, s), 2.0) * (0.72 + 0.4 * crease) + 0.42 * face * face * pow(clamp(0.5 + 0.42 * crease, 0.0, 1.0), 7.0);
    float lit = 0.035 * face + bright;
    vec3 n = normalize(vec3(-g.x, 1.0, -g.y));
    float edge = pow(1.0 - max(dot(n, -rd), 0.0), 3.0);
    vec3 c = COOL * bright + vec3(0.012, 0.019, 0.046) * face + vec3(0.0022, 0.0042, 0.0135) * (1.0 + 7.0 * edge);
    c += vec3(0.60, 0.24, 0.36) * (0.055 * away * away + 0.035 * face * (1.0 - face));
    shine = 1.5 * lit;
    return c;
  }

  vec3 metal(vec3 T, vec3 N, vec3 rd, float kind, float fine) {
    vec3 V = -rd;
    // Light on a thread lies in a cone, so each ring catches it in two or three short arcs
    vec3 hm = normalize(MOON + V), hl = normalize(LAMP + V);
    float sm = sqrt(max(0.0, 1.0 - pow(dot(T, hm), 2.0))), sl = sqrt(max(0.0, 1.0 - pow(dot(T, hl), 2.0)));
    float km = 0.035 + 0.13 * sm * sm + 0.34 * pow(sm, 40.0) + 1.8 * pow(sm, 700.0);
    float kl = 0.10 * pow(sl, 160.0) + 0.9 * pow(sl, 1100.0);
    float across = 0.35 + 0.65 * smoothstep(-0.3, 0.9, dot(N, hm));
    vec3 body = night(reflect(rd, N), 0.0);
    vec3 silver = vec3(0.92, 0.96, 1.04), gold = vec3(1.10, 0.93, 0.74), stone = vec3(0.66, 0.84, 1.22);
    vec3 tint = kind < 0.24 ? gold : kind < 0.70 ? silver : stone;
    vec3 c = (COOL * km * mix(1.0, across, fine) + WARM * kl) * tint + body * tint * mix(0.6, 1.3, fine);
    // A thin film of colour, strongest on the moonstone
    float ph = dot(N, V) * 1.2 + dot(T, MOON) * 0.8 + kind * 3.0;
    vec3 film = 0.5 + 0.5 * cos(TAU * (ph + vec3(0.0, 0.33, 0.62)));
    c *= mix(vec3(1.0), 0.55 + 0.95 * film, kind > 0.70 ? 0.42 : 0.14);
    c += (kind > 0.70 ? 0.028 : 0.008) * vec3(0.35, 0.62, 1.25);
    return c;
  }

  /** How much of the moon a place on a wire sees: other rings throw soft shadows on it */
  float moonlit(vec3 X, vec3 N) {
    vec3 p = X + N * 0.012;
    float open_ = 1.0, s = 0.035;
    for (int i = 0; i < 9; i++) {
      float g = gap(p + KEY * s);
      open_ = min(open_, 0.5 + 0.5 * g / (0.10 * s + 0.004));
      s += clamp(g, 0.03, 0.12);
    }
    return smoothstep(0.0, 1.0, clamp(open_, 0.0, 1.0));
  }
  /** Polished wire close up: a dark night, a cool wide sky, the moon's bright window and one warm lamp */
  vec3 polished(vec3 X, vec3 N, vec3 rd, float kind, bool first) {
    vec3 r = reflect(rd, N);
    float sun = moonlit(X, N);
    float close_ = clamp(gap(X + N * 0.09) / 0.09, 0.0, 1.0) * (0.45 + 0.55 * clamp(gap(X + N * 0.20) / 0.17, 0.0, 1.0));
    float m = dot(r, KEY), l = dot(r, SIDE), f = max(dot(N, KEY), 0.0);
    float up = dot(r, normalize(vec3(-0.41, 0.82, -0.41)));
    vec3 sky = mix(vec3(0.005, 0.007, 0.016), vec3(0.10, 0.145, 0.26), smoothstep(-0.25, 0.85, up));
    sky += vec3(0.05, 0.07, 0.13) * smoothstep(0.30, 0.0, abs(up + 0.12)); // the far horizon
    vec3 c = sky * mix(0.35, 1.0, close_);
    c += COOL * sun * (0.15 * f + 0.36 * smoothstep(0.60, 0.92, m) + 0.95 * smoothstep(0.90, 0.95, m) + 2.2 * smoothstep(0.945, 0.985, m));
    c += WARM * close_ * (0.05 * max(dot(N, SIDE), 0.0) + 0.42 * smoothstep(0.86, 0.95, l));
    float rim = pow(1.0 - max(dot(N, -rd), 0.0), 3.0);
    c += vec3(0.05, 0.075, 0.15) * rim * close_;
    vec3 film = 0.5 + 0.5 * cos(TAU * (dot(N, -rd) * 1.1 + kind * 3.0 + vec3(0.0, 0.33, 0.62)));
    // White gold for the rings that face the eye, silver and moonstone for those that join them
    vec3 tint = first ? vec3(1.14, 1.01, 0.86) : mix(vec3(0.90, 0.96, 1.06), vec3(0.62, 0.80, 1.18), smoothstep(0.45, 0.75, kind));
    c *= tint * mix(vec3(1.0), 0.6 + 0.8 * film, first ? 0.06 : 0.10 + 0.22 * kind);
    return c * mix(0.5, 1.0, close_);
  }

  float inSheet(vec3 p, float soft) {
    vec3 d = p - uSheetAt;
    vec2 a = abs(vec2(dot(d, uSheetU), dot(d, uSheetV)));
    return smoothstep(soft, -soft, max(a.x, a.y) - uSheetHalf);
  }
  /** How strongly the veil of light lies on a place in the plane of the sheet */
  float veiled(vec3 p) {
    vec3 d = p - uSheetAt;
    vec2 a = vec2(dot(d, uSheetU), dot(d, uSheetV));
    float e = max(abs(a.x), abs(a.y)) - uSheetHalf;
    float soft = 0.05 + 0.02 * uSheetHalf;
    float silk = 0.86 + 0.14 * sin(3.1 * a.x + 1.3 * a.y + 0.3 * uTime) * sin(2.3 * a.y - 0.9 * a.x - 0.2 * uTime);
    return smoothstep(soft, -soft, e) * silk * (0.26 + 0.60 * smoothstep(-0.7 * uSheetHalf, 0.0, e)) + 0.9 * exp(-pow((e + soft) / (0.35 * soft), 2.0));
  }
  /** Dust drifting in the light */
  float dust(vec3 p, float t) {
    vec3 d = p - uSheetAt;
    vec2 q = vec2(dot(d, uSheetU), dot(d, uSheetV)) * 9.0 + vec2(0.05, 0.03) * uTime, c = floor(q);
    float h = hash2(c), w = max(0.03, 7.0 * uPixel * t);
    return step(0.72, h) * exp(-pow(length(q - c - 0.2 - 0.6 * vec2(hash2(c + 3.1), hash2(c + 7.7))) / w, 2.0)) * (0.5 + 0.5 * sin(uTime * (0.5 + h) + 40.0 * h)) * min(1.0, 0.04 / w);
  }

  void main() {
    vec3 rd = normalize(uView * vec3(vScreen * uLens, -1.0));
    float cone = uPixel * 0.75;
    vec3 back = mix(vec3(0.0010, 0.0018, 0.0055), vec3(0.0025, 0.0050, 0.0140), smoothstep(-0.7, 0.5, rd.y));
    vec3 col = vec3(0.0);
    float T = 1.0;

    // ---- the cloth
    float top = 0.0;
    for (int i = 0; i < uFoldCount; i++) top += 1.35 * uFolds[i].z;
    float over = uEye.y - fold(uEye.xz) - RADIUS;
    bool above = over > 0.0;
    float ts = 1e30;
    vec3 cloth = vec3(0.0);
    float shine = 0.0;
    if (above && rd.y < 0.02) {
      float t = max(0.0, (top - uEye.y) / min(rd.y, -1e-4));
      for (int i = 0; i < 36; i++) {
        vec3 p = uEye + rd * t;
        t += (p.y - fold(p.xz)) / (abs(rd.y) + 0.55);
      }
      if (rd.y < -0.01) {
        ts = t;
        vec3 p = uEye + rd * t;
        cloth = satin(p, rd, shine);
        float haze = exp(-max(0.0, t / uSize - 1.1) * 0.55);
        cloth *= haze;
      }
    }
    float w = above ? cone * ts : 0.0; // threads per pixel, about
    float woven = 1.0 - smoothstep(0.05, 0.23, w);

    // ---- the threads
    if (woven > 0.0) {
      // Nothing stands before the first layer
      float t = max(0.0, (dot(uEye - uShown, uAxis) - uFront - RADIUS - 0.45) / max(0.2, -dot(rd, uAxis)));
      if (above) t = max(t, ts - 1.6 * RADIUS / max(0.12, -rd.y));
      float plane = dot(rd, uSheetN);
      float tSheet = uSheet > 0.0 && abs(plane) > 1e-4 ? dot(uSheetAt - uEye, uSheetN) / plane : -1.0;
      if (tSheet > 0.0 && inSheet(uEye + rd * tSheet, 0.03) <= 0.0) tSheet = -1.0;
      float far = (above ? max(ts, t) : t) + 4.4;
      vec3 through = vec3(1.0); // what the sheet lets by
      vec3 used = vec3(1e5); // the ring just drawn
      float coming = 0.0;
      for (int i = 0; i < uSteps && uInside > 0.0; i++) {
        vec3 p = uEye + rd * t;
        if (tSheet > 0.0 && t >= tSheet) {
          vec3 q = uEye + rd * tSheet;
          float v = veiled(q) * uSheet;
          col += T * vec3(1.0, 0.70, 0.34) * (0.046 * v + 0.30 * v * dust(q, tSheet));
          through = mix(vec3(1.0), vec3(0.98, 0.84, 0.62), min(v, 1.0));
          tSheet = -1.0;
        }
        vec3 X = resting(p);
        int id;
        vec3 c = nearest(X, id), n = uNormals[id], v = X - c;
        float h = dot(v, n);
        vec3 radial = normalize(v - n * h + 1e-6), away = v - radial * RADIUS;
        float d = length(away), g = d - uWire;
        vec3 N = away / max(d, 1e-5);
        float leaving = dot(N, rd);
        // Which layer the ring is in, and how deep this place is under the first one, or under the cloth
        float stands = dot(c - uRest, uAxis), under = min(uFront + 0.05 - dot(X - uRest, uAxis), 0.35 - 1.73 * X.y);
        float blur = cone * t + uInside * uAperture * clamp(under - 1.0, 0.0, 2.0);
        bool same = dot(c - used, c - used) < 1e-4;
        float there = c.y < 0.0 ? smoothstep(uFront + 0.25, uFront, stands) : 0.0;
        // Either the ray meets the wire, or it has just gone by so near that part of the pixel is wire
        bool meets = g < 0.0006 + 0.15 * cone * t;
        bool brushes = !meets && leaving > 0.0 && coming < 0.0 && g < blur;
        if (!same && there > 0.0 && (meets || brushes)) {
          float inner = uWire * (1.0 - sqrt(max(0.0, 1.0 - leaving * leaving)));
          float cover = there * (meets ? clamp(0.5 + 0.5 * inner / blur, 0.5, 1.0) : clamp(0.5 - 0.5 * g / blur, 0.0, 0.5));
          float kind = hash(floor(c) * 1.7 + float(id) * 3.3 + 11.0);
          vec3 F = normalize(N - rd * max(0.0, leaving + 0.02));
          vec3 light = under < 2.4 ? polished(X, F, rd, kind, id == 0) : vec3(0.0);
          float deep = max(0.0, under - 0.42);
          float grey = dot(light, vec3(0.3, 0.5, 0.2));
          // The first layer is clear, the next darker and bluer, and then it is night
          light = mix(light, grey * vec3(0.50, 0.78, 1.50), 0.9 * smoothstep(0.0, 1.0, deep)) * exp(-deep * 3.0);
          vec3 level = vec3(0.31, 0.95, 0.05);
          float run = fract(atan(dot(radial, cross(n, level)), dot(radial, level)) / TAU - uTime * (0.035 + 0.02 * kind) + kind * 7.0);
          light *= 1.0 + 0.9 * exp(-pow((run - 0.5) * 11.0, 2.0)); // a slow gleam goes round each ring
          // Moonlight falls in a pool in the middle, and the weave goes on into the dark round it
          vec2 aside = vScreen - vec2(0.0, 0.04);
          light *= 0.13 + 1.55 * exp(-dot(aside, aside) * 0.95);
          if (uInside < 1.0) light = mix(metal(cross(n, radial), F, rd, kind, 1.0) * (0.42 + 2.3 * min(shine, 0.8)) * exp(-max(0.0, under - 0.3) * 0.9), light, uInside);
          // Where the sheet meets the metal it draws a fine line round the wire
          float s3 = dot(p - uSheetAt, uSheetN), thin = max(0.007, 1.2 * cone * t);
          light = light * through + uSheet * inSheet(p, 0.01) * vec3(1.0, 0.66, 0.25) * (2.6 * exp(-s3 * s3 / (thin * thin)) + 0.10 * exp(-abs(s3) * 22.0));
          col += T * cover * light;
          T *= 1.0 - cover;
          used = c;
        }
        coming = leaving;
        // A place in the table may name the second nearest ring, by less than a box
        t += same && g < 0.03 ? max(0.02, g) : there <= 0.0 ? max(0.05, d - 0.05) : max(g > 0.07 ? g - 0.03 : 0.85 * g, 0.004);
        if (T < 0.02 || t > far) break;
      }
      for (int i = 0; i < uSteps && uInside <= 0.0; i++) {
        vec3 p = uEye + rd * t;
        vec3 X = resting(p);
        int id;
        vec3 c = nearest(X, id);
        vec3 n = uNormals[id];
        vec3 v = X - c;
        float h = dot(v, n);
        vec3 flat_ = v - n * h;
        vec3 radial = normalize(flat_ + 1e-6);
        vec3 away = v - radial * RADIUS;
        float d = length(away);
        vec3 T1 = cross(n, radial);
        // Where the ray comes closest to this piece of thread
        vec3 D = rd - T1 * dot(rd, T1);
        float s = -dot(away, D) / max(dot(D, D), 0.02);
        // No other thread is nearer than CLEAR to this one, so this far ahead there is nothing but it
        float free = max(0.02, max(d, CLEAR - d) * (uPullCount > 0 ? 0.6 : 1.0) - (uPullCount > 0 ? 0.02 : 0.04));
        // A ray that grazes a ring comes close to it twice, so it must not leap past the second place
        if (dot(D, D) < 0.3 && d < 0.12) free = min(free, 0.022 + 0.25 * d);
        float next = t + (s > 0.0 ? min(free, max(0.75 * s, 0.03)) : free);
        bool hit = s > 0.0 && s < max(free, 0.06) && d < 0.4;
        float th = t + s;
        if (hit) {
          vec3 X2 = resting(uEye + rd * th);
          vec3 dm = (X2 - X) / s; // the way of the ray through the resting weave
          v += X2 - X;
          X = X2;
          for (int k = 0; k < 5; k++) {
            h = dot(v, n);
            vec3 q = v - n * h;
            float rho = max(length(q), 1e-4);
            radial = q / rho;
            away = v - radial * RADIUS;
            float along = dot(dm, cross(n, radial));
            float ds = -dot(away, dm) / max(dot(dm, dm) - along * along * min(1.0, RADIUS / rho), 0.035);
            ds = clamp(ds, -0.09, 0.09);
            v += dm * ds;
            th += ds;
          }
          h = dot(v, n);
          radial = normalize(v - n * h + 1e-6);
          away = v - radial * RADIUS;
          T1 = cross(n, radial);
          p = uEye + rd * th;
          next = max(th + 0.012, t + 0.02);
        }
        if (hit && c.y < 0.0) {
          float off = length(away - T1 * dot(away, T1));
          float blur = cone * th;
          // Far off, threads finer than a pixel stand in for the many behind them
          float a = max(uWire, 0.45 * cone * th);
          float cover = max(0.0, min(off + blur, a) - max(off - blur, -a)) / (2.0 * blur);
          cover *= smoothstep(uFront + 0.25, uFront, dot(c - uRest, uAxis)) * woven;
          if (cover > 0.003) {
            float side = clamp(off / a, 0.0, 0.995);
            vec3 out_ = off > 1e-5 ? normalize(away - T1 * dot(away, T1)) : vec3(0.0);
            vec3 toEye = normalize(-rd + T1 * dot(rd, T1));
            vec3 N = normalize(out_ * side + toEye * sqrt(1.0 - side * side));
            vec3 cube = floor(c);
            float kind = hash(cube * 1.7 + float(id) * 3.3 + 11.0);
            float fine = smoothstep(1.2, 0.4, blur / a);
            vec3 light = metal(T1, N, rd, kind, fine);
            // The light of the folds runs on through the weave
            vec2 g = slope(X.xz + 0.55 * X.y);
            vec3 nf = normalize(vec3(-g.x, 1.0, -g.y));
            float band = night(reflect(rd, nf), 0.4).b + 0.35 * max(0.0, dot(nf, MOON) - 0.62);
            light *= mix(0.45 + 1.6 * min(band, 0.6), mix(0.42, 0.16, smoothstep(0.004, 0.03, w)) + 2.3 * min(shine, 0.8), above ? smoothstep(3.0, 0.5, th - ts) : 0.0);
            light *= above ? exp(-max(0.0, th - ts) / 0.74) : 1.0;
            col += T * cover * light;
            T *= 1.0 - cover * 0.97;
          }
        }
        t = next;
        if (T < 0.03 || t > far) break;
      }
      if (tSheet > 0.0) col += T * vec3(1.0, 0.70, 0.34) * 0.046 * uSheet * veiled(uEye + rd * tSheet);
      // Behind the first layers the sheen closes again while the rings are small
      back = mix(back, cloth * 0.9 + back * 0.4, smoothstep(0.004, 0.11, w));
    }
    if (above && ts < 1e29) {
      // Glitter: before a ring can be seen, single ones flash
      col = mix(cloth, col + T * back, woven);
      float shown = smoothstep(0.9, 0.2, w) * smoothstep(0.012, 0.06, w);
      if (shown > 0.0) {
        vec3 X = resting(uEye + rd * ts);
        float level = max(1.0, exp2(ceil(log2(w * 5.0))));
        vec2 q = X.xz / level, c = floor(q);
        float h = hash2(c + level);
        vec2 o = (q - c - 0.5) * level / w;
        float spot = exp(-dot(o, o) * 1.1) * step(0.72, h) * pow(max(0.0, sin(uTime * (0.8 + 1.4 * h) + 70.0 * h)), 6.0);
        col += COOL * spot * shown * (0.02 + 3.5 * min(shine, 0.7));
      }
    } else {
      col += T * back;
    }
    gl_FragColor = vec4(col * uDawn, 1.0);
  }
`;

/** Where a thread passes through the sheet: a small star */
export const CROSSING_VERTEX = /* glsl */ `
  attribute vec4 aAt;   // where, and how long ago the crossing began, in seconds
  uniform float uScale; // pixels for a thing of size 1, one unit away
  uniform float uGain;
  uniform vec3 uSheetN;
  ${WEAVE}
  varying vec2 vAt;
  varying float vLight;
  void main() {
    // The light sits on the skin of the wire, on the side one sees, in the middle of the line the sheet draws there
    vec3 X = resting(aAt.xyz), way = normalize(cameraPosition - aAt.xyz);
    int id;
    vec3 v = X - nearest(X, id), T = normalize(cross(uNormals[id], v));
    vec3 side = normalize(way - T * dot(way, T) + 1e-5);
    float steep = dot(T, uSheetN);
    vec3 skin = uWire * (side - T * clamp(dot(side, uSheetN) / (abs(steep) < 0.05 ? 0.05 : steep), -2.5, 2.5));
    // Rings nearer to the eye cover it
    float bare = 1.0, s = 0.09;
    for (int i = 0; i < 40; i++) {
      vec3 Y = resting(aAt.xyz + skin + way * s);
      vec3 c = nearest(Y, id);
      float g = gap(Y);
      if (dot(c - uRest, uAxis) < uFront + 0.1) bare = min(bare, smoothstep(-0.01, 0.012, g));
      s += max(0.02, 0.8 * g);
      if (s > 2.6) break;
    }
    vec4 eye = viewMatrix * vec4(aAt.xyz + skin, 1.0);
    float fresh = exp(-aAt.w * 3.0);
    vAt = position.xy;
    vLight = uGain * mix(0.10, 1.0, bare) * (0.42 + 1.1 * fresh);
    gl_Position = projectionMatrix * eye;
    float wide = max(0.06, 8.0 * -eye.z / uScale) * (1.0 + 0.8 * fresh);
    gl_Position.xy += position.xy * wide * vec2(projectionMatrix[0][0], projectionMatrix[1][1]);
  }
`;
export const CROSSING_FRAGMENT = /* glsl */ `
  varying vec2 vAt;
  varying float vLight;
  void main() {
    float r = length(vAt);
    if (r > 1.0) discard;
    float star = exp(-r * r * 60.0) * 3.4 + 0.10 * exp(-r * r * 9.0)
      + 0.35 * exp(-abs(vAt.x) * 45.0 - abs(vAt.y) * 6.0) + 0.35 * exp(-abs(vAt.y) * 45.0 - abs(vAt.x) * 6.0);
    gl_FragColor = vec4(vec3(1.0, 0.76, 0.40) * star * vLight * (1.0 - r * r), 1.0);
  }
`;
