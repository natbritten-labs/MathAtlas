/**
 * The valley at dawn. One unit is 100 metres. x points right, y up, and −z away from the viewer.
 * The heights of the land, and the height that the shadow of the mountains reaches at every place, are worked out once.
 */

/** Where the square map of the land lies: its left far corner, and its side */
export const LAND = { x: -130, z: -225, side: 260 };

const COMMON = /* glsl */ `
  const vec3 LAND = vec3(${LAND.x.toFixed(1)}, ${LAND.z.toFixed(1)}, ${LAND.side.toFixed(1)});
  vec2 onMap(vec2 p) { return (p - LAND.xy) / LAND.z; }
`;

const NOISE = /* glsl */ `
  float hash(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * 0.1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }
  /** Smooth noise from −1 to 1, and its slope */
  vec3 noised(vec2 x) {
    vec2 i = floor(x), f = fract(x);
    vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0), du = 30.0 * f * f * (f * (f - 2.0) + 1.0);
    float a = hash(i), b = hash(i + vec2(1, 0)), c = hash(i + vec2(0, 1)), d = hash(i + 1.0);
    float k1 = b - a, k2 = c - a, k4 = a - b - c + d;
    return vec3(2.0 * (a + k1 * u.x + k2 * u.y + k4 * u.x * u.y) - 1.0, 2.0 * du * vec2(k1 + k4 * u.y, k2 + k4 * u.x));
  }
`;

export const PAGE_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

/** Height of the land, and how far it has risen out of the valley floor */
export const LAND_BAKE = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  ${COMMON}
  ${NOISE}
  const mat2 TURN = mat2(0.8, -0.6, 0.6, 0.8);
  float valley(float z) { return 7.0 * sin(z * 0.021 + 0.5) - 3.4 + 16.0 * smoothstep(-60.0, -190.0, z); }
  float bump(vec2 p, vec2 at, vec2 size) { vec2 d = (p - at) / size; return exp(-dot(d, d)); }
  /** The great shapes, before water has worked on them */
  vec2 land(vec2 p) {
    vec2 bend = 7.0 * vec2(noised(p * 0.021 + 3.1).x, noised(p * 0.021 + 9.7).x);
    vec2 crook = 4.5 * vec2(noised(p * 0.075 + 1.3).x, noised(p * 0.075 + 6.1).x);
    vec2 q = p + bend;
    float off = q.x - valley(p.y);
    float wide = mix(17.0, 12.0, smoothstep(-20.0, -100.0, p.y));
    float side = smoothstep(wide * 0.62, wide + 38.0, abs(off));
    // The valley is closed at its far end
    float end = smoothstep(-118.0, -185.0, p.y + 0.12 * off);
    // A mountain with three summits stands out into the valley under the sun, and lower ones across from it
    vec2 m = p + bend * 0.6 + crook;
    float stand = max(bump(m, vec2(21.0, -62.0), vec2(17.0, 12.0)), max(0.80 * bump(m, vec2(36.0, -70.0), vec2(15.0, 13.0)), 0.52 * bump(m, vec2(7.0, -66.0), vec2(13.0, 10.0))));
    float other = max(bump(m, vec2(-31.0, -84.0), vec2(16.0, 12.0)), 0.6 * bump(m, vec2(-15.0, -97.0), vec2(12.0, 9.0)));
    float rise = min(1.0, max(max(side, end), 0.9 * max(stand, other)));
    // Long spurs run down from sharp crests
    float crest = 0.0, size = 1.0, sum = 0.0;
    vec2 r = q * 0.030 + 11.0, worn = vec2(0.0);
    for (int i = 0; i < 3; i++) {
      vec3 n = noised(r);
      float ridge = 1.0 - sqrt(n.x * n.x + 0.0025);
      worn -= sign(n.x) * n.yz * size * 0.5;
      crest += size * ridge * ridge / (1.0 + 0.55 * dot(worn, worn));
      sum += size;
      size *= 0.34;
      r = TURN * r * 2.05 + 5.3;
    }
    crest /= sum;
    float fine = 0.0;
    size = 1.0;
    vec2 d = vec2(0.0);
    r = q * 0.085 + 21.0;
    for (int i = 0; i < 6; i++) {
      vec3 n = noised(r);
      d += n.yz * size * 0.9;
      fine += size * n.x / (1.0 + dot(d, d));
      size *= 0.5;
      r = TURN * r * 2.0 + 1.7;
    }
    float high = 1.0 + 0.55 * end + 0.25 * noised(p * 0.012 + 2.0).x;
    float h = rise * (3.0 + 25.0 * pow(crest, 1.7)) * high + 8.2 * stand + 4.5 * other + (0.12 + 0.88 * smoothstep(0.0, 0.5, rise)) * fine * 1.8 * mix(0.25, 1.0, rise);
    return vec2(h + 0.5 * smoothstep(0.0, 0.25, rise) - 0.35 * rise, rise);
  }
  void main() { gl_FragColor = vec4(land(LAND.xy + vUv * LAND.z), 0.0, 1.0); }
`;

/** Gullies, cut by water straight down every slope and joining on the way, and at last the slopes and hollows of the finished land */
export const GULLY_BAKE = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform highp sampler2D uRaw;
  uniform float uTexel;
  uniform float uLast;
  ${COMMON}
  vec4 raw(ivec2 at) { return texelFetch(uRaw, clamp(at, ivec2(0), textureSize(uRaw, 0) - 1), 0); }
  ${NOISE}
  vec2 hash2(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
  /** Stripes that run along the fall of the slope, from many scattered middles. Height and its slope. */
  vec3 stripes(vec2 p, vec2 across) {
    vec2 i = floor(p), f = fract(p);
    vec3 sum = vec3(0.0);
    float all = 0.0;
    for (int x = -2; x <= 1; x++) for (int y = -2; y <= 1; y++) {
      vec2 o = vec2(x, y), at = f - o - hash2(i + o) * 0.5 - 0.25;
      float w = exp(-2.0 * dot(at, at)), k = 6.2832 * dot(at, across);
      sum += vec3(cos(k), -sin(k) * across) * w;
      all += w;
    }
    return sum / all;
  }
  void main() {
    ivec2 at = ivec2(gl_FragCoord.xy);
    vec4 here = raw(at);
    if (uLast > 0.5) {
      float x0 = raw(at - ivec2(1, 0)).r, x1 = raw(at + ivec2(1, 0)).r, z0 = raw(at - ivec2(0, 1)).r, z1 = raw(at + ivec2(0, 1)).r;
      // Hollow or proud, near by and further off
      float hollow = 0.0;
      for (int k = 0; k < 8; k++) {
        vec2 way = vec2(cos(float(k) * 0.7854), sin(float(k) * 0.7854));
        hollow += raw(at + ivec2(round(way * 0.55 / uTexel))).r / 0.55 * 0.09 + raw(at + ivec2(round(way * 2.4 / uTexel))).r / 2.4 * 0.16;
      }
      hollow -= here.r * 8.0 * (0.09 / 0.55 + 0.16 / 2.4);
      gl_FragColor = vec4(here.r, vec2(x1 - x0, z1 - z0) / (2.0 * uTexel), clamp(hollow, -1.0, 1.0));
      return;
    }
    vec2 p = LAND.xy + vUv * LAND.z;
    int e = 3;
    vec2 fall = vec2(raw(at + ivec2(e, 0)).r - raw(at - ivec2(e, 0)).r, raw(at + ivec2(0, e)).r - raw(at - ivec2(0, e)).r) / (2.0 * float(e) * uTexel);
    float steep = length(fall);
    vec2 across = vec2(fall.y, -fall.x) / (0.35 + steep) * 1.15;
    vec3 cut = vec3(0.0);
    float deep = 0.82 * smoothstep(0.10, 0.75, steep) * smoothstep(0.02, 0.4, here.g), f = 0.20;
    // Summits stand clear of the gullies, which begin some way below them
    float round1 = 0.0;
    for (int k = 0; k < 6; k++) round1 += raw(at + ivec2(round(2.2 / uTexel * vec2(cos(float(k) * 1.0472), sin(float(k) * 1.0472))))).r / 6.0;
    deep *= 1.0 - 0.85 * smoothstep(0.5, 2.0, here.r - round1);
    for (int i = 0; i < 5; i++) {
      vec3 s = stripes(p * f, across * mix(0.8, 1.35, noised(p * f * 0.31 + 4.0).x * 0.5 + 0.5) + cut.zy * vec2(1.0, -1.0) * 0.75);
      cut += s * deep * vec3(1.0, f * 2.2, f * 2.2);
      deep *= 0.47;
      f *= 1.95;
    }
    // Frost has taken the thin spikes off the summits
    float near = 0.0;
    for (int k = 0; k < 6; k++) near += raw(at + ivec2(round(1.0 / uTexel * vec2(cos(float(k) * 1.0472), sin(float(k) * 1.0472))))).r / 6.0;
    float spike = max(0.0, here.r - near - 0.32);
    gl_FragColor = vec4(here.r - 0.7 * spike + cut.x, 0.0, 0.0, 1.0);
  }
`;

/** Up to what height each place lies in the shadow of the mountains, and how far away the crest is that casts it */
export const SHADE_BAKE = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D uLand;
  uniform vec3 uSun;
  ${COMMON}
  void main() {
    vec2 p = LAND.xy + vUv * LAND.z, way = normalize(uSun.xz);
    float fall = uSun.y / length(uSun.xz), top = -9.0, far = 0.0;
    for (int i = 0; i < 220; i++) {
      float t = 0.35 + 0.0036 * float(i) * float(i);
      vec2 q = onMap(p + way * t);
      if (q.x < 0.0 || q.y < 0.0 || q.x > 1.0 || q.y > 1.0) break;
      float s = texture2D(uLand, q).r - t * fall;
      if (s > top) { top = s; far = t; }
    }
    gl_FragColor = vec4(top, far, 0.0, 1.0);
  }
`;

/** The sun, the sky and the haze between, for everything in the picture */
const DAWN = /* glsl */ `
  uniform sampler2D uShade;
  uniform vec3 uSun;
  uniform highp sampler3D uNoise;
  uniform float uClock;
  ${COMMON}
  const vec3 GOLD = vec3(1.0, 0.60, 0.27);
  const vec3 COOL = vec3(0.17, 0.29, 0.56);
  /** 1 in the sun, 0 in the shadow of the mountains */
  float sunlit(vec3 p) {
    vec2 s = texture2D(uShade, onMap(p.xz)).rg;
    float soft = 0.10 + 0.012 * s.y;
    return smoothstep(-soft, soft, p.y - s.x);
  }
  float lobe(float c, float g) { float k = 1.0 + g * g - 2.0 * g * c; return (1.0 - g * g) / (k * sqrt(k)); }
`;

export const GROUND_VERTEX = /* glsl */ `
  uniform sampler2D uLand;
  ${COMMON}
  varying vec3 vPlace;
  void main() {
    vec3 p = position;
    vec2 at = onMap(p.xz), edge = min(at, 1.0 - at);
    // The land falls away before its map ends
    p.y = textureLod(uLand, at, 0.0).r * smoothstep(0.0, 0.07, min(edge.x, edge.y + (at.y > 0.5 ? 1.0 : 0.0)));
    vPlace = p;
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
  }
`;
export const GROUND_FRAGMENT = /* glsl */ `
  uniform sampler2D uLand;
  ${DAWN}
  varying vec3 vPlace;
  float grain(vec3 p) { return texture(uNoise, p).r; }
  void main() {
    vec4 land = texture2D(uLand, onMap(vPlace.xz));
    float away = distance(cameraPosition, vPlace);
    vec3 q = vPlace;
    float a = grain(q * 0.11), b = grain(q * 0.43), c = grain(q * 1.7);
    vec3 slope = normalize(vec3(-land.gb, 1.0).xzy);
    float steep = 1.0 - slope.y;
    float hollow = land.a;
    float y = q.y + 3.0 * (a - 0.5) + 1.6 * (b - 0.5);
    // Beds of rock, tilted a little, harder and softer in turn
    float bed = q.y * 1.15 + 0.10 * q.x - 0.06 * q.z + 1.5 * (a - 0.5) + 0.5 * (b - 0.5);
    float hard = smoothstep(0.25, 0.75, grain(vec3(bed * 0.105, 0.21, 0.4)));
    float line = smoothstep(0.30, 0.02, abs(fract(bed) - 0.5)) * hard;
    // Rough rock
    vec2 rough = vec2(grain(q * 0.9 + 0.3), grain(q * 0.9 + 0.71)) - 0.5;
    rough += (vec2(grain(q * 3.1 + 0.3), grain(q * 3.1 + 0.71)) - 0.5) * smoothstep(80.0, 20.0, away);
    vec3 n = normalize(vec3(-land.gb * 1.15 + rough * 1.15, 1.0).xzy);
    vec3 rock = mix(vec3(0.075, 0.080, 0.100), vec3(0.235, 0.200, 0.180), 0.25 * b + 0.75 * hard) * (0.55 + 0.9 * c);
    rock *= 1.0 - 0.45 * line;
    vec3 scree = vec3(0.21, 0.20, 0.205) * (0.65 + 0.7 * c);
    vec3 grass = mix(vec3(0.050, 0.068, 0.030), vec3(0.115, 0.100, 0.045), a) * (0.7 + 0.6 * b);
    // Trees: dark crowns with gaps, thinning out towards their line and reaching higher on the ribs than in the gullies
    float crowns = grain(q * vec3(2.3, 1.2, 2.3)), wood = smoothstep(9.2, 6.4, y + 2.6 * hollow) * smoothstep(0.66, 0.44, steep) * smoothstep(0.2, 0.7, q.y);
    wood = smoothstep(0.30, 0.42, wood * (0.45 + 0.9 * crowns));
    vec3 pines = mix(vec3(0.006, 0.014, 0.013), vec3(0.036, 0.056, 0.034), crowns * crowns * 1.6);
    vec3 skin = mix(rock, scree, smoothstep(0.02, 0.22, hollow) * smoothstep(0.55, 0.36, steep) * smoothstep(4.5, 7.0, y));
    skin = mix(skin, grass, smoothstep(0.32, 0.16, steep) * smoothstep(11.0, 8.0, y));
    skin = mix(skin, pines, wood);
    // Snow lies on the heights, and far down in the gullies
    float snow = smoothstep(9.0, 11.0, y + 6.0 * hollow) * smoothstep(0.50, 0.38, steep - 0.42 * hollow + 0.34 * (c - 0.5) + 0.22 * (b - 0.5) + 0.10 * hard);
    skin = mix(skin, vec3(0.80, 0.85, 0.94), snow);
    float sun = sunlit(q + slope * 0.12) * max(0.0, dot(n, uSun));
    float open = clamp(0.95 - 2.1 * hollow, 0.18, 1.35);
    // The bright low sky rakes across from the side of the sun, and the cold blue one from the other
    float warm = max(0.0, dot(n, normalize(vec3(0.86, 0.22, -0.34)))), cold = max(0.0, dot(n, normalize(vec3(-0.80, 0.42, 0.42))));
    vec3 light = GOLD * 7.5 * sun + COOL * open * (0.10 + 0.20 * n.y + 1.05 * cold * cold) + vec3(1.0, 0.58, 0.36) * 0.50 * open * warm * warm;
    // Snow throws blue light back on the rock around it
    light += COOL * 0.30 * smoothstep(6.0, 13.0, q.y) * (1.0 - snow) * open;
    gl_FragColor = vec4(skin * light, 1.0 / away);
  }
`;

/** Haze, and mist lying in the valley, gathered along every line of sight. The sun shines into it between the crests. */
export const MIST_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D uGround;
  uniform vec3 uEye, uRight, uUp, uAhead;
  uniform float uSteps;
  uniform float uThick;
  ${DAWN}
  const float ROOF = 3.7;
  /** Cloud on the valley floor. The second number adds the small curls that its edges break up into. */
  float mist(vec3 p, float fine) {
    vec3 wind = vec3(uClock * 0.045, 0.0, uClock * 0.018);
    float roll = texture(uNoise, vec3(p.xz * 0.017, 0.31) + wind.xzy * 0.02).r;
    float lump = texture(uNoise, p * vec3(0.062, 0.085, 0.062) + wind * 0.05).r;
    float curl = texture(uNoise, p * vec3(0.19, 0.24, 0.19) + wind * 0.10).r;
    float roof = 0.1 + 3.3 * smoothstep(0.32, 0.70, roll);
    float d = roof * (0.45 + 1.05 * lump) - p.y - 1.5 * abs(2.0 * curl - 1.0);
    if (fine > 0.0 && d > -0.5) {
      float wisp = texture(uNoise, p * vec3(0.57, 0.66, 0.57) + wind * 0.21 + 0.4).r;
      d -= fine * (0.75 * abs(2.0 * wisp - 1.0) + 0.5 * texture(uNoise, p * 1.55 + wind * 0.3).r) - 0.28;
    }
    return clamp(d * 2.1, 0.0, 1.0);
  }
  void main() {
    vec2 s = vUv * 2.0 - 1.0;
    vec3 way = normalize(uAhead + uRight * s.x + uUp * s.y);
    float ground = texture2D(uGround, vUv).a;
    float end = ground > 0.0 ? 1.0 / ground : 260.0;
    end = min(end, 260.0);
    float cosine = dot(way, uSun);
    float hazy = 0.045 * lobe(cosine, 0.66) + 0.13, misty = 0.12 * lobe(cosine, 0.55) + 0.50;
    // Between which distances the line passes through the mist
    // It is measured to the level valley floor, not to the rough ground, so that neighbouring lines are divided alike
    float t0 = 0.0, t1 = end;
    if (way.y < -1e-4) { t0 = uEye.y > ROOF ? (ROOF - uEye.y) / way.y : 0.0; t1 = (uEye.y + 0.3) / -way.y; }
    else if (uEye.y > ROOF) t0 = end;
    else t1 = (ROOF - uEye.y) / max(way.y, 1e-4);
    t0 = min(t0, end);
    t1 = max(t0, min(t1, t0 + 110.0));
    // Every sixteen neighbouring lines of sight start at sixteen different depths, which are then averaged
    ivec2 cell = ivec2(gl_FragCoord.xy) & 3;
    int order[16] = int[16](0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5);
    float jitter = (float(order[cell.y * 4 + cell.x]) + 0.5) / 16.0;
    vec3 light = vec3(0.0);
    float clear = 1.0;
    float first = 7.0, middle = uSteps, after = 13.0;
    // Inside the mist the light is gathered at the same distances for every line of sight. Otherwise it would show as stripes.
    float grow = uSteps > 50.0 ? 0.050 : 0.066, shell = floor(log(max(t0, 0.5)) / grow), reached = min(t0, end);
    for (float i = 0.0; i < 90.0; i++) {
      if (i >= first + middle + after || clear < 0.01) break;
      float a, b, k, n;
      float part = i < first ? 0.0 : i < first + middle ? 1.0 : 2.0;
      if (part < 0.5) { a = 0.0; b = t0; k = i; n = first; }
      else if (part < 1.5) { a = exp((shell + i - first) * grow); b = a * exp(grow); if (a > min(t1, end)) { i = first + middle - 1.0; continue; } reached = min(b, end); k = 0.0; n = 1.0; }
      else { a = reached; b = end; k = i - first - middle; n = after; }
      if (b - a < 1e-3) continue;
      float u0 = k / n, u1 = (k + 1.0) / n;
      u0 = pow(u0, 1.9); u1 = pow(u1, 1.9);
      float dt = (b - a) * (u1 - u0);
      float at = a + (b - a) * mix(u0, u1, jitter);
      if (at > end || (part > 0.5 && part < 1.5 && at < t0)) continue;
      vec3 p = uEye + way * at;
      float haze = 0.0095 * exp(-max(p.y, 0.0) / 6.0);
      // Thin sheets of mist hang between the far ridges
      if (part > 1.5) {
        float sheet = texture(uNoise, vec3(p.x * 0.012, p.z * 0.02, 0.77) + uClock * 0.0006).r;
        float level = 3.8 + 3.4 * sheet;
        haze += 0.075 * smoothstep(-38.0, -80.0, p.z) * smoothstep(0.42, 0.66, sheet) * exp(-pow((p.y - level) / 1.0, 2.0));
      }
      float sun = sunlit(p);
      vec3 lit = haze * (GOLD * 0.95 * sun * hazy + COOL * 0.46);
      float thick = haze;
      if (part > 0.5 && part < 1.5) {
        float m = mist(p, 1.0);
        if (m > 0.0) {
          // Brighter where the mist thins towards the sun and towards the sky
          float cover = 0.6 * mist(p + uSun * 0.9 + vec3(0.0, 0.25, 0.0), 0.0) + 0.55 * mist(p + uSun * 0.28 + vec3(0.0, 0.12, 0.0), 1.0);
          float d = m * uThick;
          lit += d * (GOLD * 2.6 * sun * misty * exp(-2.2 * cover) + COOL * (0.20 + 0.42 * exp(-1.8 * cover)) + GOLD * 0.035);
          thick += d;
        }
      }
      float through = exp(-thick * dt);
      light += clear * lit * (1.0 - through) / max(thick, 1e-5);
      clear *= through;
    }
    gl_FragColor = vec4(light, clear);
  }
`;

/** Sky, land and mist put together, behind everything that flies */
export const SCENE_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D uGround, uMist;
  uniform vec2 uMistSize;
  uniform vec3 uRight, uUp, uAhead;
  ${DAWN}
  float veil(vec2 p) {
    vec2 w = vec2(texture(uNoise, vec3(p * 0.05, 0.1)).r, texture(uNoise, vec3(p * 0.05, 0.6)).r) - 0.5;
    p += w * 5.0;
    float d = 0.0, size = 0.5;
    for (int i = 0; i < 5; i++) { d += size * texture(uNoise, vec3(p * vec2(0.045, 0.085), 0.37 + 0.13 * float(i))).r; p = mat2(0.86, 0.5, -0.5, 0.86) * p * 2.1; size *= 0.52; }
    return d;
  }
  vec3 sky(vec3 way) {
    float c = dot(way, uSun), up = max(way.y, 0.0);
    float side = pow(0.5 + 0.5 * dot(normalize(way.xz), normalize(uSun.xz)), 9.0);
    vec3 low = mix(vec3(0.20, 0.27, 0.50), vec3(1.0, 0.52, 0.22), side);
    vec3 mid = mix(vec3(0.045, 0.095, 0.26), vec3(0.17, 0.17, 0.28), side);
    vec3 col = mix(low, mid, 1.0 - exp(-up * 9.5));
    col = mix(col, vec3(0.010, 0.022, 0.075), 1.0 - exp(-up * up * 16.0));
    float glow = max(c, 0.0);
    col += GOLD * (0.35 * pow(glow, 26.0) + 0.7 * pow(glow, 220.0));
    // Thin high cloud, lit from below
    vec2 at = way.xz / (up + 0.10) + vec2(uClock * 0.004, 0.0);
    float d = veil(at * 1.7), toSun = veil(at * 1.7 + normalize(uSun.xz) * 0.35);
    float cloud = smoothstep(0.47, 0.74, d) * smoothstep(0.02, 0.10, up) * smoothstep(0.62, 0.22, up);
    float rim = clamp(0.5 + 3.5 * (d - toSun), 0.0, 1.5);
    vec3 lit = mix(vec3(0.16, 0.15, 0.24), vec3(1.05, 0.56, 0.32), (0.25 + 0.75 * side) * rim) * (0.35 + 0.65 * exp(-up * 3.0));
    col = mix(col, lit + GOLD * 0.8 * pow(glow, 30.0), 0.62 * cloud);
    float disc = smoothstep(0.99986, 0.99993, c);
    return col + vec3(1.0, 0.78, 0.48) * 14.0 * disc * (1.0 - 0.6 * cloud);
  }
  void main() {
    vec2 s = vUv * 2.0 - 1.0;
    vec4 ground = texture2D(uGround, vUv);
    // Smooth the mist over sixteen lines of sight, but never across the edge of a mountain
    vec4 sum = vec4(0.0);
    float all = 0.0;
    vec2 texel = 1.0 / uMistSize;
    for (int x = -2; x <= 2; x++) for (int y = -2; y <= 2; y++) {
      vec2 at = (floor(vUv * uMistSize) + vec2(x, y) + 0.5) * texel, share = clamp(2.5 - abs((at - vUv) * uMistSize), 0.0, 1.0);
      float there = texture2D(uGround, at).a;
      float apart = (there - ground.a) / max(max(there, ground.a), 0.004);
      float k = share.x * share.y * (0.01 + exp(-10.0 * apart * apart));
      sum += k * texture2D(uMist, at);
      all += k;
    }
    vec4 mist = sum / all;
    // How much of this point the land covers, where it stands against the sky
    float most = ground.a, least = ground.a;
    ivec2 here = ivec2(gl_FragCoord.xy), last = textureSize(uGround, 0) - 1;
    for (int i = 0; i < 4; i++) {
      float a = texelFetch(uGround, clamp(here + ivec2(i < 2 ? 2 * i - 1 : 0, i < 2 ? 0 : 2 * i - 5), ivec2(0), last), 0).a;
      most = max(most, a);
      least = min(least, a);
    }
    float cover = least > 0.0 ? 1.0 : ground.a / max(most, 1e-5);
    vec3 far = ground.rgb;
    if (cover < 1.0) far += (1.0 - cover) * sky(normalize(uAhead + uRight * s.x + uUp * s.y));
    vec3 c = far * mist.a + mist.rgb;
    // Deeper shadows
    gl_FragColor = vec4(c * 1.16 * c / (c + 0.055), 1.0);
  }
`;

/** Is something in the air hidden by a mountain? And how much haze lies in front of it? */
const IN_AIR = /* glsl */ `
  uniform sampler2D uGround;
  uniform vec2 uScreen;
  bool hidden(float away) { return texture2D(uGround, gl_FragCoord.xy / uScreen).a * away > 1.01; }
`;

/** Silk: narrow where the glider has just let it go, then thinning out, spreading and drifting away like smoke */
const SILK = /* glsl */ `
  uniform float uHead;   // how far the glider has come, in seconds of flight
  uniform float uTail;   // for how many of them the silk stays bright
  uniform float uTips;   // 1 for two threads, one from each wing tip
  uniform float uKey;
  float loose(float old) { return smoothstep(0.35 * uTail, 2.4 * uTail, old); }
`;
export const RIBBON_VERTEX = /* glsl */ `
  attribute vec4 aSide;  // along the wing, and which edge
  attribute float aTime;
  uniform float uWide, uPixel;
  ${SILK}
  varying vec3 vPlace, vFace;
  varying float vTime, vEdge, vThin;
  void main() {
    float away = distance(position, cameraPosition), old = max(0.0, uHead - aTime), gone = loose(old);
    float sway = 0.80 + 0.34 * sin(aTime * 0.19 + uKey) * sin(aTime * 0.071 + 2.0 * uKey);
    float wide = uWide * mix(sway * (0.10 + 0.90 * smoothstep(0.0, 5.0, old)) * (1.0 + 2.6 * gone), 1.0, uTips);
    // Never thinner than a pixel, but fainter instead
    float least = 0.75 * away / uPixel;
    vThin = min(1.0, wide / least);
    vec3 p = position + aSide.xyz * aSide.w * max(wide, least);
    float stray = gone * (1.0 - uTips);
    p += vec3(-0.62, -0.05, 0.10) * stray * old / 260.0;
    p += 0.10 * stray * vec3(sin(position.y * 2.3 + aTime * 0.11 + uKey), 0.7 * sin(aTime * 0.17 + 3.0 * uKey), sin(position.y * 1.9 + aTime * 0.13));
    vPlace = p;
    vec2 level = normalize(aSide.xz);
    vFace = vec3(-level.x * aSide.y, sqrt(1.0 - aSide.y * aSide.y), -level.y * aSide.y);
    // The tips of the wings curve up
    p += vFace * uTips * uWide * 0.19;
    vPlace = p;
    vEdge = aSide.w;
    vTime = aTime;
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
  }
`;
export const RIBBON_FRAGMENT = /* glsl */ `
  ${DAWN}
  ${IN_AIR}
  ${SILK}
  uniform float uFade;
  varying vec3 vPlace, vFace;
  varying float vTime, vEdge, vThin;
  void main() {
    float old = uHead - vTime;
    if (old < 0.0) discard;
    float away = distance(vPlace, cameraPosition);
    if (hidden(away)) discard;
    vec3 face = normalize(vFace), view = (cameraPosition - vPlace) / away;
    float sun = sunlit(vPlace), gone = loose(old);
    float e = abs(vEdge), pix = fwidth(vEdge);
    float rim = 1.0 - smoothstep(1.0 - min(1.0, 1.5 * pix), 1.0, e);
    if (uTips > 0.5) {
      float thread = smoothstep(1.0 - max(0.012, 2.2 * pix), 1.0 - max(0.004, 1.1 * pix), e) * rim;
      float a = thread * uFade * (0.16 + 0.75 * exp(-old / 14.0)) * smoothstep(0.0, 0.5, old);
      gl_FragColor = vec4(mix(vec3(0.45, 0.62, 1.0), vec3(1.5, 1.0, 0.56), sun) * a, 0.5 * a);
      return;
    }
    // Long strands, which come apart as the silk grows old
    float slow = texture(uNoise, vec3(vTime * 0.0065 + uKey, 0.37 * uKey, 0.5)).r;
    float strand = texture(uNoise, vec3(vTime * 0.011 + uKey, vEdge * 0.22 + 0.9 * slow, 0.13 * uKey)).r;
    float thread = texture(uNoise, vec3(vTime * 0.017 + uKey, vEdge * 0.75 + 1.4 * slow, 0.6)).r;
    float silk = 0.16 + 0.9 * smoothstep(0.35, 0.8, strand) * smoothstep(0.2, 0.7, thread) + 0.7 * smoothstep(0.75, 0.97, vEdge * sign(slow - 0.5));
    float smoke = 1.15 * exp(-3.2 * e * e) * smoothstep(0.30, 0.80, 0.6 * strand + 0.4 * thread) * smoothstep(0.25, 0.6, slow + 0.25 * (1.0 - gone));
    float body = mix(silk * rim, smoke * (1.0 - smoothstep(0.7, 1.0, e)), smoothstep(0.0, 0.7, gone));
    // The low sun shines on it only where the banked silk leans towards it: on one side of every circle
    float lean = clamp(dot(face, uSun) * 1.7, 0.0, 1.0), glint = lean * lean * lean;
    float sheen = pow(1.0 - abs(dot(face, view)), 6.0);
    float forward = pow(max(0.0, dot(-view, uSun)), 12.0);
    vec3 warm = mix(vec3(0.95, 0.34, 0.16), vec3(1.0, 0.76, 0.42), smoothstep(0.1, 0.75, glint)) * (1.1 * lean + 2.4 * glint * (0.4 + strand) + 1.2 * forward);
    vec3 cold = vec3(0.26, 0.42, 0.88);
    vec3 c = mix(cold * 0.62, cold * 0.95 * (1.0 - 0.9 * lean) + warm, sun);
    float solid = mix(0.22, 0.30 + 0.62 * lean * lean, sun) + 0.22 * sheen;
    float last = 0.80 * exp(-old / uTail) + 0.20 * exp(-old / (3.0 * uTail)) + 0.35 * exp(-old / 9.0);
    float a = clamp(body * solid * last * 1.7, 0.0, 1.0) * vThin * uFade;
    a *= smoothstep(0.0, 1.6, vPlace.y - 0.4) * smoothstep(26.0, 15.0, length(vPlace.xz));
    gl_FragColor = vec4(c * a * 1.25, a * 0.62);
  }
`;

export const GLIDER_VERTEX = /* glsl */ `
  attribute vec3 aPart;  // 0 body, 1 glass or 2 wing. On a wing, how far back it is, and how far out.
  varying vec3 vPlace, vNormal;
  varying vec3 vPart;
  void main() {
    vec4 p = modelMatrix * vec4(position, 1.0);
    vPlace = p.xyz;
    vNormal = mat3(modelMatrix) * normal;
    vPart = aPart;
    gl_Position = projectionMatrix * viewMatrix * p;
  }
`;
export const GLIDER_FRAGMENT = /* glsl */ `
  ${DAWN}
  uniform float uShow;
  varying vec3 vPlace, vNormal;
  varying vec3 vPart;
  vec3 around(vec3 d) {
    float side = pow(0.5 + 0.5 * dot(d, uSun), 6.0);
    vec3 up = mix(mix(vec3(0.24, 0.30, 0.52), vec3(1.25, 0.66, 0.28), side), vec3(0.03, 0.06, 0.17), smoothstep(0.0, 0.7, d.y));
    return mix(vec3(0.05, 0.07, 0.13), up, smoothstep(-0.12, 0.06, d.y));
  }
  float seam(float x, float at) { float w = fwidth(x); return smoothstep(0.004 + w, 0.001, abs(x - at)) * min(1.0, 0.012 / max(w, 1e-5)); }
  void main() {
    vec3 n = normalize(vNormal), v = normalize(cameraPosition - vPlace);
    if (dot(n, v) < 0.0) n = -n;
    float sun = sunlit(vPlace), k = dot(n, uSun);
    float glass = step(0.5, vPart.x) * step(vPart.x, 1.5), wing = step(1.5, vPart.x);
    vec3 skin = mix(vec3(0.88, 0.89, 0.90), vec3(0.012, 0.018, 0.03), glass);
    // Hinges of the ailerons and flaps
    float hinge = wing * max(seam(vPart.y, 0.80), step(0.79, vPart.y) * max(seam(vPart.z, 0.60), seam(vPart.z, 0.36)));
    skin *= 1.0 - 0.55 * hinge;
    // The back of the wing is thin enough for the sun to shine through it, and lights up along its edge
    float back = wing * smoothstep(0.45, 1.0, vPart.y);
    float against = pow(max(0.0, dot(-v, uSun)), 3.0);
    vec3 c = skin * (GOLD * 3.0 * sun * max(0.0, k)
      + mix(vec3(0.050, 0.070, 0.125), vec3(0.17, 0.27, 0.50), 0.5 + 0.5 * n.y) * 1.5 + vec3(1.0, 0.60, 0.36) * 0.30 * max(0.0, dot(n, normalize(vec3(uSun.x + 0.5, 0.1, uSun.z)))));
    c += vec3(1.0, 0.56, 0.20) * (0.20 + 0.80 * sun) * back * back * (0.42 + 1.5 * against);
    float f = 0.045 + 0.955 * pow(1.0 - max(0.0, dot(n, v)), 5.0);
    c += around(reflect(-v, n)) * f * mix(0.9, 2.6, glass);
    vec3 half1 = normalize(v + uSun);
    c += GOLD * (0.25 + 0.75 * sun) * pow(max(0.0, dot(n, half1)), 90.0) * 4.0;
    // The canopy catches the bright sky
    c += glass * vec3(1.0, 0.78, 0.52) * 3.5 * pow(max(0.0, dot(reflect(-v, n), normalize(vec3(uSun.x, 0.55, uSun.z)))), 28.0);
    gl_FragColor = vec4(c * uShow, uShow);
  }
`;

/** Specks that the rising air carries up. They show what the glider cannot see. */
export const SPECK_VERTEX = /* glsl */ `
  attribute vec4 aSpeck;   // distance from the middle, direction, place on the way up, size
  attribute vec4 aColumn;  // middle, radius, strength
  attribute vec2 aBorn;    // when it began, and which way it wanders
  uniform float uPixel, uAir, uShow, uTop;
  uniform vec2 uWander;
  varying float vLight;
  varying vec3 vPlace;
  void main() {
    float r = aSpeck.x, u = r * r;
    float lift = aColumn.w * (1.0 - u) * exp(-u);
    float high = fract(aSpeck.z + uAir * lift / uTop);
    float turn = aSpeck.y + 0.5 * sin(high * 9.0 + aSpeck.w * 40.0);
    vec3 p = vec3(aColumn.x + cos(turn) * r * aColumn.z, high * uTop, aColumn.y + sin(turn) * r * aColumn.z);
    p.xz += uWander.x * vec2(sin(p.y / uWander.y + aBorn.y), -sin(p.y / (1.3 * uWander.y) + 2.0 * aBorn.y));
    vPlace = p;
    float grown = clamp((uAir - aBorn.x) * aColumn.w / uTop * 1.4, 0.0, 1.0);
    vLight = uShow * smoothstep(0.0, 0.12, high) * smoothstep(1.0, 0.82, high) * step(high, grown + 0.001) * (0.35 + 0.65 * (1.0 - u));
    vec4 q = viewMatrix * vec4(p, 1.0);
    // A column that the visitor has made shows more clearly, most of all when it is new
    float fresh = aBorn.x > -1e5 ? 1.0 + 2.0 * exp(-(uAir - aBorn.x) / 260.0) : 0.0;
    vLight *= 1.0 + 0.7 * fresh;
    float px = uPixel * (0.013 + 0.007 * fresh) * (0.6 + aSpeck.w) / -q.z;
    gl_PointSize = clamp(px, 1.5, 9.0);
    vLight *= min(1.0, px / 1.5);
    gl_Position = projectionMatrix * q;
  }
`;
export const SPECK_FRAGMENT = /* glsl */ `
  ${DAWN}
  ${IN_AIR}
  varying float vLight;
  varying vec3 vPlace;
  void main() {
    if (vLight < 0.004 || hidden(distance(vPlace, cameraPosition))) discard;
    vec2 d = gl_PointCoord - 0.5;
    float a = smoothstep(0.5, 0.05, length(d)) * vLight;
    vec3 c = mix(vec3(0.16, 0.24, 0.42), vec3(1.25, 0.74, 0.30), sunlit(vPlace));
    gl_FragColor = vec4(c * a, 0.0);
  }
`;
