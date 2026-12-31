export const FLAT_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

/**
 * The light in the hall. One row of warm lamps hangs behind the flowers and shines through their petals towards
 * the visitor. The blue before dawn comes in through the roof and from behind the visitor.
 */
const HALL_LIGHT = /* glsl */ `
  uniform vec3 uSun;       // the way to the lamps
  uniform vec4 uPool;      // the lit part of the hall: place, reach, and how bright the rest is
  uniform highp sampler2DShadow uShadow;
  uniform mat4 uToSun;
  uniform float uSoftness;
  const vec3 WARM = vec3(1.0, 0.80, 0.55);
  const vec3 COLD = vec3(0.42, 0.57, 0.88);
  float poolAt(vec3 p) {
    float d = length((p.xz - uPool.xy) * vec2(1.0, 0.72)) / uPool.z;
    // A pool of light under each pair of lamps, 9 apart, and half dark between them. The far end is darker still.
    float z = mod(p.z + 7.5, 9.0) - 4.5;
    float side = abs(p.x) - 4.6;
    side /= side > 0.0 ? 4.6 : 6.5;
    float lamps = 0.13 + 1.15 * exp(-z * z / 7.0 - side * side);
    lamps *= mix(0.30, 1.0, smoothstep(-33.0, -9.0, p.z));
    lamps = mix(1.0, lamps, smoothstep(7.0, 13.0, uPool.z));
    return uPool.w + (1.0 - uPool.w) * exp(-d * d) * lamps;
  }
  float sunSeen(vec3 p, vec3 n) {
    vec4 q = uToSun * vec4(p + n * 0.035 + uSun * 0.05, 1.0);
    vec3 s = q.xyz * 0.5 + 0.5;
    if (s.x < 0.0 || s.x > 1.0 || s.y < 0.0 || s.y > 1.0) return 1.0;
    float open = 0.0;
    for (int i = 0; i < 28; i++) {
      float r = sqrt((float(i) + 0.5) / 28.0) * uSoftness, a = float(i) * 2.39996;
      open += texture(uShadow, vec3(s.xy + r * vec2(cos(a), sin(a)), s.z - 0.0012));
    }
    return open / 28.0;
  }
  float hump(float x, float w) { return exp(-x * x / (w * w)); }
  /** What wet and polished things reflect: lamps in a row, high windows, and the dark */
  vec3 hallLight(vec3 d, float rough) {
    float soft = 0.05 + rough * 0.55;
    float up = d.y;
    vec3 c = mix(vec3(0.010, 0.012, 0.016), vec3(0.030, 0.045, 0.085), smoothstep(-0.2, 0.7, up));
    float w = 0.11 / (0.11 + soft);
    // Lamps behind the flowers, high up
    c += WARM * 5.0 * w * hump(up - 0.62, 0.10 + soft) * smoothstep(0.1, -0.5, d.z);
    // Tall windows on the visitor's left
    c += COLD * 1.5 * w * hump(d.x + 0.80, 0.09 + soft) * smoothstep(-0.25, 0.15, up) * smoothstep(0.95, 0.6, up);
    c += COLD * 0.6 * w * hump(d.x - 0.86, 0.05 + soft) * smoothstep(-0.2, 0.2, up);
    return c;
  }
`;

/** Bends the flat sheets of `tulips.ts` into a plant */
const GROW = /* glsl */ `
  attribute vec4 aSpot;   // where its stem stands, and which way it is turned
  attribute vec4 aForm;   // height of its flower, how open, its size, chance
  attribute vec4 aLook;   // painting, ruffled edge, pointed tips, brightness
  attribute vec3 aLean;   // how far it leans, and the height of the flowers around it
  uniform float uClock;
  float chance(float k) { return fract(sin(aForm.w * 71.3 + k * 17.17) * 43758.5453); }
  vec2 leanNow() {
    float t = uClock * 0.7 + aForm.w * 40.0;
    return aLean.xy * min(1.0, (aForm.x - aSpot.y) / 2.6) + 0.018 * vec2(sin(t), cos(t * 0.83)) * (aForm.x - aSpot.y);
  }
  float headFoot() { return aForm.x - 0.48 * aForm.z; }
  vec3 stemAt(float t, vec2 lean) {
    float h = headFoot() - aSpot.y;
    float bow = (chance(3.0) - 0.5) * 0.22 * sin(t * 3.1416);
    return vec3(aSpot.x + lean.x * t * t + bow, aSpot.y + h * t, aSpot.z + lean.y * t * t + bow * 0.6);
  }
  vec3 bez(vec2 a, vec2 b, vec2 c, vec2 d, float t) {
    float s = 1.0 - t;
    return vec3(a * s * s * s + 3.0 * b * s * s * t + 3.0 * c * s * t * t + d * t * t * t, 0.0);
  }
  /** One petal in the flower's own space: x and z across, y up, one unit high */
  vec3 petalAt(float part, float u, float v) {
    float inner = part < 2.5 ? 1.0 : 0.0;
    float k = chance(20.0 + part);
    float open = aForm.y * (0.80 + 0.45 * k) + (1.0 - inner) * 0.10 * aForm.y;
    // Now and then one petal has fallen outwards
    open += inner < 0.5 && k > 0.88 ? 0.22 * aForm.y : 0.0;
    float awake = smoothstep(0.0, 0.3, aForm.y);
    float point = aLook.z;
    vec2 b = mix(vec2(0.50, -0.01), vec2(0.64, -0.05), open);
    vec2 c = mix(vec2(0.49, 0.62), vec2(0.62, 0.54), open);
    vec2 d = mix(vec2(0.035, 1.0), vec2(0.62 + 0.14 * point, 0.93 - 0.09 * open), open);
    vec3 mid = bez(vec2(0.03, 0.0), b, c, d, v);
    float r = mid.x + mix(0.030, 0.060, awake) * (1.0 - inner) * smoothstep(0.0, 0.2, v) * (1.0 - 0.6 * v * (1.0 - awake));
    float y = mid.y * (0.95 + 0.08 * chance(30.0 + part));
    float wide = mix(0.13, 0.49 - 0.07 * point, smoothstep(0.0, 0.46, v));
    float tip = clamp((v - 0.42) / 0.58, 0.0, 1.0);
    wide *= pow(max(1.0 - pow(tip, mix(3.3, 2.0, point)), 0.0), mix(0.56, 0.72, point));
    // In a bud every petal lies on one smooth egg. Open, each has a cup of its own.
    float rc = max(mix(r, max(r * mix(0.99, 0.84, inner) + 0.01, 0.80 * wide), awake), 0.012);
    float a = clamp(u * wide / rc, -1.25, 1.25);
    // The waves of the edge die out where the petal narrows, or its tip would crumple
    float edge = u * u * min(1.0, wide / 0.26);
    float wave = sin(v * 8.0 + k * 20.0 + u * 2.0) * 0.6 + sin(v * 17.0 + k * 50.0 + u) * 0.4;
    float out1 = r - rc * (1.0 - cos(a)) + awake * wave * edge * v * (0.024 + 0.06 * aLook.y);
    // A shallow keel down the middle
    out1 += 0.014 * exp(-u * u * 30.0) * (1.0 - v) * awake;
    // The lip rolls: outwards in an open flower, inwards in one that is still half closed
    float lip = smoothstep(0.62, 1.0, v);
    out1 += awake * lip * lip * mix(mix(-0.02, -0.06, inner), 0.10, smoothstep(0.25, 0.75, open + 0.25 * (k - 0.5))) + awake * 0.03 * edge * lip;
    y -= awake * lip * lip * (0.05 + 0.05 * k) * (0.4 + open);
    y += awake * wave * edge * v * (0.012 + 0.04 * aLook.y);
    float across = rc * sin(a) + 0.03 * (k - 0.5) * v * awake;
    float turn = part * 2.0944 + (1.0 - inner) * 1.0472 + (k - 0.5) * 0.16 + 0.30 * v * (1.0 - awake);
    return vec3(out1 * cos(turn) - across * sin(turn), y, out1 * sin(turn) + across * cos(turn));
  }
  vec3 leafAt(float part, float u, float v, vec2 lean) {
    float k = part - 7.0, c1 = chance(40.0 + k), c2 = chance(50.0 + k);
    float h = headFoot() - aSpot.y;
    float len = min(h * 0.95 + 0.25, 3.0) * (0.70 + 0.40 * c1);
    float turn = aSpot.w + k * 2.3 + c2;
    vec3 out1 = vec3(cos(turn), 0.0, sin(turn)), side = vec3(-out1.z, 0.0, out1.x);
    float droop = 0.12 + 0.55 * c2 * c2;
    vec3 p = stemAt(0.04 + 0.05 * k, lean);
    p += out1 * len * (0.05 + (0.20 + 0.22 * c1) * v + droop * 0.5 * v * v) * smoothstep(0.0, 0.1, v);
    p.y += len * (v - droop * v * v * v);
    float wide = 0.25 * aForm.z * pow(max(sin(3.1416 * pow(v * 0.97 + 0.03, 0.62)), 0.0), 0.75) + 0.012;
    float twist = (c1 - 0.5) * 1.6 * v;
    side = normalize(side * cos(twist) + vec3(0.0, 1.0, 0.0) * sin(twist) * 0.6);
    // Folded like a gutter along its middle, with a slow wave in the edge
    p += side * u * wide - out1 * abs(u) * wide * (0.75 - 0.45 * v) * -1.0;
    p.y += 0.05 * u * sin(v * 8.0 + c1 * 9.0);
    return p;
  }
  vec3 up1, right1, front1;
  void headFrame(vec2 lean) {
    float h = max(headFoot() - aSpot.y, 0.3);
    up1 = normalize(vec3(2.0 * lean.x + 0.10 * (chance(5.0) - 0.5), h, 2.0 * lean.y + 0.10 * (chance(6.0) - 0.5)));
    vec3 f = vec3(cos(aSpot.w), 0.0, sin(aSpot.w));
    right1 = normalize(cross(up1, f));
    front1 = cross(right1, up1);
  }
  /** The rows of a petal lie closer together near its tip, where its outline turns quickly */
  float along(float part, float y) { return part < 5.5 ? 1.0 - pow(1.0 - y, 1.9) : y; }
  vec3 grow(float part, float u, float v, vec2 lean) {
    if (part < 5.5) {
      vec3 p = petalAt(part, u, v) * aForm.z;
      return stemAt(1.0, lean) + right1 * p.x + up1 * p.y + front1 * p.z;
    }
    if (part < 6.5) {
      float r = 0.050 * aForm.z * (1.0 + 0.5 * smoothstep(0.93, 1.0, v));
      return stemAt(v, lean) + r * vec3(cos(u * 3.1416), 0.0, sin(u * 3.1416));
    }
    if (part < 9.5) return leafAt(part, u, v, lean);
    // The heart: a pale pistil, and six dark anthers round it
    float a = u * 3.1416, i = part - 11.0;
    vec3 p;
    if (i < -0.5) p = vec3(cos(a), 0.0, sin(a)) * (0.045 + 0.030 * smoothstep(0.8, 0.95, v)) * step(0.001, 1.0 - v) + vec3(0.0, 0.04 + 0.42 * v, 0.0);
    else {
      float t = i * 1.0472, r = 0.013 + 0.022 * smoothstep(0.45, 0.6, v);
      p = vec3(cos(t), 0.0, sin(t)) * (0.07 + 0.11 * v) + vec3(cos(a), 0.0, sin(a)) * r * step(0.001, 1.0 - v) + vec3(0.0, 0.03 + 0.40 * v, 0.0);
    }
    p *= aForm.z;
    return stemAt(1.0, lean) + right1 * p.x + up1 * p.y + front1 * p.z;
  }
`;

export const PLANT_SHADOW_VERTEX = /* glsl */ `
  ${GROW}
  void main() {
    vec2 lean = leanNow();
    headFrame(lean);
    gl_Position = projectionMatrix * viewMatrix * vec4(grow(position.z, position.x, along(position.z, position.y), lean), 1.0);
  }
`;
export const SOLID_SHADOW_VERTEX = 'void main() { gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0); }';
export const SHADOW_FRAGMENT = 'void main() { gl_FragColor = vec4(1.0); }';

export const PLANT_VERTEX = /* glsl */ `
  ${GROW}
  uniform float uFlip;  // −1 to draw the reflection
  varying vec3 vPlace, vNormal;
  varying vec3 vSheet;
  varying vec4 vLook;   // painting, ruffled edge, how open, brightness
  varying vec4 vPlant;  // chance, size, height of the flowers around it, height of its own flower
  void main() {
    vec2 lean = leanNow();
    headFrame(lean);
    float part = position.z;
    float u = position.x, whole = along(part, position.y), v = min(whole, 0.985);
    vec3 p = grow(part, u, whole, lean);
    float e = 0.012;
    vec3 du = grow(part, u + e, v, lean) - grow(part, u - e, v, lean);
    vec3 dv = grow(part, u, min(v + e, 0.997), lean) - grow(part, u, max(v - e, 0.0), lean);
    vec3 n = cross(dv, du);
    if (part > 5.5 && part < 6.5) n = vec3(cos(u * 3.1416), 0.0, sin(u * 3.1416));
    vNormal = n / max(length(n), 1e-7);
    vPlace = p;
    vSheet = vec3(u, whole, part);
    vLook = vec4(aLook.xy, aForm.y, aLook.w);
    vPlant = vec4(aForm.w, aForm.z, aLean.z, aForm.x);
    gl_Position = projectionMatrix * viewMatrix * vec4(p.x, p.y * uFlip, p.z, 1.0);
  }
`;

/** Petals and leaves are thin: light falls on them, and light from behind comes through them, coloured */
export const PLANT_FRAGMENT = /* glsl */ `
  precision highp float;
  precision highp sampler2DArray;
  varying vec3 vPlace, vNormal;
  varying vec3 vSheet;
  varying vec4 vLook;
  varying vec4 vPlant;
  uniform vec3 uEye;
  uniform float uFlip;
  uniform sampler2DArray uPetals;
  ${HALL_LIGHT}
  float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  /**
   * Dew: which way the surface of a drop leans, and how much of a drop there is here. scale is the
   * true size of the sheet along each of its directions, so that every drop is round.
   */
  vec3 dew(vec2 sheet, vec2 cells, vec2 scale, float many) {
    vec2 q = sheet * cells, cell = floor(q);
    vec3 best = vec3(0.0);
    for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
      vec2 c = cell + vec2(float(i), float(j));
      if (hash(c + vPlant.x * 91.0) > many) continue;
      vec2 at = c + 0.5 + 0.6 * (vec2(hash(c + 3.7), hash(c + 9.1)) - 0.5);
      float r = 0.007 + 0.017 * pow(hash(c + 5.5), 4.0);
      vec2 d = (q - at) / cells * scale / r;
      float m = 1.0 - smoothstep(0.85, 1.0, length(d));
      if (m > best.z) best = vec3(d, m);
    }
    return best;
  }
  void main() {
    vec3 v = normalize(vec3(uEye.x, uEye.y * uFlip, uEye.z) - vPlace);
    float far = length(vec3(uEye.x, uEye.y * uFlip, uEye.z) - vPlace);
    float part = vSheet.z;
    bool petal = part < 5.5, leaf = part > 6.5 && part < 9.5;
    vec3 n = vNormal / max(length(vNormal), 1e-4);
    float outside = 1.0;
    if (part < 5.5 || leaf) { outside = dot(n, v) < 0.0 ? 0.0 : 1.0; if (outside < 0.5) n = -n; }

    // Directions along the sheet, for relief and drops
    vec3 px = dFdx(vPlace), py = dFdy(vPlace);
    vec2 ux = dFdx(vSheet.xy), uy = dFdy(vSheet.xy);
    float det = ux.x * uy.y - ux.y * uy.x;
    vec3 tu = (px * uy.y - py * ux.y) * sign(det), tv = (py * ux.x - px * uy.x) * sign(det);
    vec2 scale = vec2(length(tu), length(tv)) / max(abs(det), 1e-12);
    tu = tu / max(length(tu), 1e-9);
    tv = tv / max(length(tv), 1e-9);

    vec3 albedo, through;
    float rough = 0.42, shine = 0.035, thin = 0.0, silk = 0.0;
    float soak = 1.0, tucked = 1.0;
    vec2 cells = vec2(0.0);
    if (petal) {
      float u = vSheet.x, h = vSheet.y, bud = 1.0 - smoothstep(0.0, 0.3, vLook.z);
      bool wraps = part > 2.5; // one of the three outer petals
      float layer = floor(vLook.x + 0.5) * 2.0 + mod(part + floor(vPlant.x * 9.0), 2.0);
      vec4 paint = texture(uPetals, vec3(u * 0.5 + 0.5, h, layer));
      albedo = paint.rgb * paint.rgb;
      // Relief along the fibres, only where it can be made out
      float close = 1.0 - smoothstep(5.0, 13.0, far);
      if (close > 0.0) {
        float side = texture(uPetals, vec3(u * 0.5 + 0.503, h, layer)).a - texture(uPetals, vec3(u * 0.5 + 0.497, h, layer)).a;
        n = normalize(n - tu * side * 0.42 * close);
      }
      silk = 0.55 + 0.9 * (paint.a - 0.5);
      // Tints of one kind differ from plant to plant
      albedo *= mix(vec3(1.0), 0.86 + 0.28 * vec3(hash(vec2(vPlant.x, 1.0)), hash(vec2(vPlant.x, 2.0)), hash(vec2(vPlant.x, 3.0))), 0.6);
      // A cool bloom on the outside, near the foot
      albedo = mix(albedo, dot(albedo, vec3(0.35, 0.45, 0.2)) * vec3(0.72, 0.86, 1.05) + vec3(0.035, 0.050, 0.065), outside * 0.36 * (1.0 - bud) * smoothstep(0.42, 0.02, h));
      // Buds are still green, and colour only shows at their tips and seams
      float green = bud * (0.80 - 0.62 * smoothstep(0.20, 0.95, h + 0.30 * u * u));
      albedo = mix(albedo, vec3(0.20, 0.32, 0.075) * (0.85 + 0.35 * paint.a), green);
      // Thickest at the foot and along the rib, thinnest at the edge
      thin = (1.0 - 0.6 * smoothstep(0.40, 0.0, h)) * (0.80 + 0.35 * smoothstep(0.1, 0.95, abs(u))) * (1.0 - 0.5 * bud);
      // Against the light the fibres and veins stand out dark
      through = pow(albedo, vec3(1.22)) * 0.98 * clamp(1.0 + 2.6 * (paint.a - 0.5), 0.35, 1.5);
      // Pure red would otherwise fill its channel and lose every vein
      through *= mix(0.42, 1.0, smoothstep(0.05, 0.40, (albedo.g + albedo.b) / (2.0 * albedo.r + 1e-4)));
      // It is dark down in the cup, and where one petal tucks behind another
      soak = outside > 0.5
        ? (wraps ? mix(0.62, 1.0, smoothstep(0.0, 0.40, h)) : mix(0.20, 1.0, smoothstep(1.0, 0.30, abs(u)) * smoothstep(0.25, 0.80, h)))
        : mix(0.10, 0.95, smoothstep(0.10, 0.95, h));
      // In a clump the cups touch, and little light gets down between them
      tucked = 1.0 - 0.62 * smoothstep(-0.7, 0.4, vPlant.z - vPlant.w) * smoothstep(0.80, 0.10, h);
      soak *= tucked;
      rough = 0.66;
      shine = 0.016;
      cells = vec2(4.0, 9.0);
    } else if (leaf) {
      float vein = 0.5 + 0.5 * sin(vSheet.x * 46.0);
      float clear = 1.0 - smoothstep(6.0, 14.0, far);
      float tone = hash(vec2(vPlant.x, part));
      albedo = mix(vec3(0.050, 0.135, 0.052), vec3(0.115, 0.225, 0.105), tone) * (0.9 + 0.2 * vein * clear);
      // The grey bloom on tulip leaves
      albedo = mix(albedo, vec3(0.17, 0.26, 0.22), 0.28);
      n = normalize(n + tu * 0.10 * cos(vSheet.x * 46.0) * clear);
      through = vec3(0.13, 0.26, 0.030);
      thin = 0.62;
      rough = 0.36;
      shine = 0.045;
      cells = vec2(2.5, 20.0);
    } else if (part < 6.5) {
      albedo = mix(vec3(0.075, 0.17, 0.045), vec3(0.20, 0.28, 0.09), smoothstep(0.6, 1.0, vSheet.y));
      through = albedo;
      thin = 0.12;
      cells = vec2(2.0, 26.0);
    } else {
      albedo = part < 10.5 ? mix(vec3(0.42, 0.50, 0.16), vec3(0.75, 0.68, 0.30), smoothstep(0.75, 0.9, vSheet.y)) : mix(vec3(0.45, 0.42, 0.16), vec3(0.030, 0.012, 0.030), smoothstep(0.45, 0.55, vSheet.y));
      through = albedo;
      soak = 0.45;
    }
    float drop = 0.0;
    float dewy = (1.0 - smoothstep(6.5, 11.0, far)) * smoothstep(0.15, 0.4, dot(n, v));
    if (dewy > 0.0 && part < 9.5) {
      vec3 d = dew(vSheet.xy + part * 0.37, cells, scale, 0.20);
      drop = d.z * dewy;
      n = normalize(mix(n, normalize(n * 0.7 + (tu * d.x + tv * d.y) * 0.9), drop));
      rough = mix(rough, 0.10, drop);
      shine = mix(shine, 0.04, drop);
    }

    // Under the heads of its neighbours it is dark and green
    float under = clamp(vPlant.z - vPlace.y + 0.12, 0.0, 6.0);
    float open = exp(-under * 1.15);
    float sun = sunSeen(vPlace, n * sign(dot(n, uSun) + 1e-4));
    // A petal in the way colours the light more than it stops it
    sun = 0.16 * open + (1.0 - 0.16 * open) * sun;
    float pool = poolAt(vPlace);
    float nl = dot(n, uSun);
    vec3 key = WARM * 3.5 * pool * sun * tucked;
    vec3 c = albedo * key * max(nl, 0.0) * 0.55;
    // Light that has come through: strongest looking towards the lamps
    float along = 0.55 + 0.9 * pow(max(dot(-v, uSun) * 0.5 + 0.5, 0.0), 3.0);
    c += through * key * thin * max(-nl * 0.85 + 0.15, 0.0) * along * mix(soak, 1.0, 0.25) * (1.0 - 0.45 * drop);
    // Dawn from above and from behind the visitor, and light from flower to flower
    float sky = 0.5 + 0.5 * n.y;
    vec3 soft = COLD * (0.09 * sky + 0.34 * pow(max(dot(n, normalize(vec3(-0.75, 0.35, 0.55))), 0.0), 1.3)) + WARM * 0.05 * (1.0 - 0.5 * sky) * pool;
    c += albedo * soft * open * soak * (0.45 + 0.55 * pool) * 1.5;
    c += through * WARM * 0.05 * open * pool;

    float nv = max(dot(n, v), 0.02);
    vec3 h = normalize(uSun + v);
    float a2 = pow(rough, 4.0), nh = max(dot(n, h), 0.0), dd = nh * nh * (a2 - 1.0) + 1.0;
    float f = shine + (1.0 - shine) * pow(1.0 - nv, 5.0) * (1.0 - rough * 0.8);
    c += WARM * 3.0 * pool * sun * max(nl, 0.0) * min(a2 / (3.1416 * dd * dd), 40.0) * 0.25 * f / max(nv, 0.25);
    c += hallLight(reflect(-v, n), rough) * f * open * (0.3 + 0.7 * pool) * (0.6 + 0.4 * soak);
    // A velvet edge
    c += albedo * COLD * 0.22 * pow(1.0 - nv, 3.0) * open * pool * (petal ? 1.0 : 0.4);
    if (petal) {
      // Silk: a broad, weak sheen across the fibres
      float tl = dot(tv, normalize(normalize(vec3(-0.55, 0.65, 0.5)) + v));
      c += (albedo * 0.75 + 0.05) * mix(COLD, vec3(1.0), 0.4) * 0.16 * silk * pow(max(1.0 - tl * tl, 0.0), 9.0) * open * soak * (0.35 + 0.65 * pool) * (1.0 - drop);
    }
    // A drop is a lens: dim where the light enters, bright on the far side, with one small spark
    float top = n.y;
    c *= 1.0 - drop * 0.38 * smoothstep(-0.2, 0.8, top);
    c += drop * (albedo * 0.9 + 0.03) * WARM * 0.8 * pool * smoothstep(0.35, -0.55, top);
    c += drop * vec3(1.0, 0.95, 0.88) * 1.1 * pool * smoothstep(0.975, 0.992, dot(n, normalize(normalize(vec3(-0.45, 0.80, 0.1)) + v)));
    if (petal) {
      // Bright petals level off before they clip, all channels together, so that their veins stay visible
      float peak = max(max(c.r, c.g), c.b);
      // The one for sale stands alone, and may shine a little more than those in the beds
      float knee = vPlant.z > 0.0 ? 0.30 : 0.50;
      if (peak > knee) c *= (knee + 0.42 * (1.0 - exp((knee - peak) / 0.42))) / peak;
    }
    c *= vLook.w;
    gl_FragColor = vec4(max(c, 0.0), 1.0);
  }
`;

export const SOLID_VERTEX = /* glsl */ `
  attribute float aStuff;  // 0 zinc, 1 brass, 2 dark iron, 3 soil and shadow, 4 a lamp, 5 a thread of light
  uniform float uFlip;
  varying vec3 vPlace, vNormal;
  varying float vStuff;
  void main() {
    vec4 p = modelMatrix * vec4(position, 1.0);
    vPlace = p.xyz;
    vNormal = mat3(modelMatrix) * normal;
    vStuff = aStuff;
    gl_Position = projectionMatrix * viewMatrix * vec4(p.x, p.y * uFlip, p.z, 1.0);
  }
`;
/** Buckets, troughs, trolley and rails */
export const SOLID_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec3 vPlace, vNormal;
  varying float vStuff;
  uniform vec3 uEye;
  uniform float uFlip;
  ${HALL_LIGHT}
  vec2 hash2(vec2 p) { return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453); }
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  void main() {
    vec3 v = normalize(vec3(uEye.x, uEye.y * uFlip, uEye.z) - vPlace);
    vec3 n = normalize(vNormal);
    if (dot(n, v) < 0.0) n = -n;
    vec3 f0 = vec3(0.46, 0.50, 0.54);
    float rough = 0.34, body = 0.0;
    if (vStuff < 0.5) {
      // Crystals of zinc, and streaks where water has run
      vec2 s = abs(n.y) > 0.7 ? vPlace.xz : vec2(vPlace.x * 0.8 + vPlace.z * 1.1, vPlace.y);
      vec2 cell = floor(s * 8.0), best = vec2(9.0);
      for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
        vec2 c = cell + vec2(float(i), float(j));
        float d = length(s * 8.0 - c - hash2(c));
        if (d < best.x) best = vec2(d, hash(c + 4.0));
      }
      f0 *= 0.86 + 0.22 * best.y;
      rough = 0.30 + 0.14 * best.y;
      float run = noise(vec2(s.x * 9.0, s.y * 0.8));
      f0 *= 0.66 + 0.28 * run;
      n = normalize(n + 0.05 * vec3(best.y - 0.5, 0.0, run - 0.5));
    } else if (vStuff < 1.5) { f0 = vec3(0.98, 0.66, 0.26); rough = 0.17; }
    else if (vStuff < 2.5) { f0 = vec3(0.045, 0.047, 0.050); rough = 0.42; body = 0.008; }
    else { f0 = vec3(0.012); rough = 0.7; body = 0.010; }
    float pool = poolAt(vPlace);
    float sun = sunSeen(vPlace, n);
    float nl = max(dot(n, uSun), 0.0), nv = max(dot(n, v), 0.03);
    vec3 h = normalize(uSun + v);
    float a2 = pow(rough, 4.0), nh = max(dot(n, h), 0.0), d = nh * nh * (a2 - 1.0) + 1.0;
    vec3 f = f0 + (1.0 - f0) * pow(1.0 - nv, 5.0) * 0.5;
    vec3 c = f * WARM * 3.0 * pool * sun * nl * min(a2 / (3.1416 * d * d), vStuff < 0.5 && n.y > 0.7 ? 0.25 : 5.0) * 0.25 / max(nv, 0.3);
    // Seen from above, a bucket reflects what is low in the hall
    vec3 back = reflect(-v, n);
    if (vStuff < 0.5) back = normalize(back + vec3(0.0, 0.55, 0.0));
    c += f * hallLight(back, rough) * (0.25 + 0.75 * pool) * (vStuff > 0.5 && vStuff < 1.5 ? 1.5 : 1.0);
    c += (f0 * 0.20 + body) * (WARM * 1.2 * sun * nl * pool + COLD * 0.55 * (0.6 + 0.4 * n.z) * (0.3 + 0.7 * pool));
    if (vStuff > 3.5) c = vStuff > 4.5 ? vec3(1.0, 0.86, 0.62) * 1.25 : vec3(1.0, 0.70, 0.36) * 1.7;
    gl_FragColor = vec4(c, 1.0);
  }
`;

export const PLACE_VERTEX = /* glsl */ `
  uniform float uFlip;
  varying vec3 vPlace;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec4 p = modelMatrix * vec4(position, 1.0);
    vPlace = p.xyz;
    gl_Position = projectionMatrix * viewMatrix * vec4(p.x, p.y * uFlip, p.z, 1.0);
  }
`;

/** Wet stone flags: puddles lie as smooth as glass, and the rest is rough and dark */
export const FLOOR_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec3 vPlace;
  uniform vec3 uEye;
  uniform sampler2D uMirror;
  uniform vec2 uCells;
  uniform float uClock;
  ${HALL_LIGHT}
  float grainAt(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  float height(vec2 p) { return 0.64 * noise(p * 1.3) + 0.36 * noise(p * 3.1); }
  void main() {
    vec2 p = vPlace.xz;
    float far = length(uEye - vPlace);
    vec3 v = normalize(uEye - vPlace);
    // Flags in courses
    float row = floor(p.y / 1.5);
    vec2 s = vec2(p.x + (mod(row, 2.0) < 0.5 ? 0.0 : 1.1), p.y) / vec2(2.2, 1.5);
    vec2 f = fract(s), id = floor(s);
    vec2 gap = min(f, 1.0 - f) * vec2(2.2, 1.5);
    float w = max(0.03, 1.2 * fwidth(p.y));
    float joint = (1.0 - smoothstep(0.0, w, min(gap.x, gap.y))) * min(1.0, 0.05 / w + 0.25);
    // Water stands nearly everywhere. Only some flags have begun to dry, in soft patches.
    float wet = 0.55 + 0.45 * smoothstep(0.30, 0.55, height(p * 0.40 + 3.0) + 0.10 * (hash(id) - 0.5));
    vec2 e = vec2(0.03, 0.0);
    vec2 slope = vec2(height(p + e.xy) - height(p - e.xy), height(p + e.yx) - height(p - e.yx)) / 0.06;
    slope = slope * mix(0.012, 0.002, wet) + 0.006 * (vec2(hash(id + 1.0), hash(id + 2.0)) - 0.5);
    slope += 0.0016 * vec2(sin(p.x * 5.0 + uClock * 1.1), sin(p.y * 4.0 - uClock * 0.9)) * wet;
    float fresnel = 0.05 + 0.95 * pow(1.0 - max(v.y, 0.0), 5.0);
    vec2 at = gl_FragCoord.xy / uCells + slope * vec2(1.0, 2.2) * 0.55;
    vec2 px = (0.8 + 9.0 * (1.0 - wet)) / uCells;
    vec3 mirror = vec3(0.0);
    float turn = grainAt(gl_FragCoord.xy) * 6.2832;
    for (int i = 0; i < 14; i++) {
      float r = sqrt((float(i) + 0.5) / 14.0), a = float(i) * 2.39996 + turn;
      mirror += texture2D(uMirror, at + r * px * vec2(cos(a), 2.4 * sin(a))).rgb;
    }
    mirror /= 14.0;
    float pool = poolAt(vPlace);
    float sun = sunSeen(vPlace, vec3(0.0, 1.0, 0.0));
    vec3 stone = mix(vec3(0.030, 0.031, 0.036), vec3(0.018, 0.020, 0.026), hash(id + 7.0)) * (0.65 + 0.7 * noise(p * 5.0)) * (1.0 - 0.6 * joint);
    vec3 c = stone * mix(1.0, 0.4, wet) * (WARM * 1.6 * pool * sun * uSun.y + COLD * 0.12);
    c += mirror * (fresnel * 0.9 + 0.20) * mix(0.55, 1.2, wet) * (1.0 - 0.35 * joint);
    gl_FragColor = vec4(c, 1.0);
  }
`;

/** The far end of the hall: tall iron windows with the first blue behind them */
export const HALL_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec3 vPlace;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  void main() {
    vec2 p = vPlace.xy;
    float bay = 8.0;
    vec2 q = vec2(mod(p.x, bay) - bay * 0.5, p.y);
    float arch = 13.5 + sqrt(max(7.0 - q.x * q.x, 0.0)) - 2.6;
    float inside = smoothstep(2.65, 2.5, abs(q.x)) * smoothstep(arch, arch - 0.15, p.y) * smoothstep(4.8, 5.0, p.y);
    float bars = max(smoothstep(0.10, 0.05, abs(mod(q.x + 0.42, 0.84) - 0.42)), smoothstep(0.10, 0.05, abs(mod(p.y, 1.25) - 0.62)));
    vec3 dawn = mix(vec3(0.030, 0.070, 0.150), vec3(0.007, 0.020, 0.062), smoothstep(5.0, 16.0, p.y));
    dawn *= (0.65 + 0.6 * noise(p * 0.23)) * (0.45 + 1.1 * smoothstep(30.0, -45.0, p.x));
    vec3 c = dawn * inside * (1.0 - 0.9 * bars) * (0.45 + 0.75 * hash(floor(vec2(p.x / 0.84, p.y / 1.25))) );
    c += vec3(0.0030, 0.0042, 0.0085);
    gl_FragColor = vec4(c, 1.0);
  }
`;

/** The bidders' desk lamps, out in the dark */
export const LAMP_VERTEX = /* glsl */ `
  attribute vec4 aLamp;   // place, and how bright it burns
  uniform float uFlip;
  uniform float uSpread;
  varying vec2 vAt;
  varying float vBurn;
  void main() {
    vAt = position.xy;
    vBurn = aLamp.w;
    vec4 p = viewMatrix * vec4(aLamp.x, aLamp.y * uFlip, aLamp.z, 1.0);
    p.xy += position.xy * uSpread;
    gl_Position = projectionMatrix * p;
  }
`;
export const LAMP_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec2 vAt;
  varying float vBurn;
  void main() {
    float r = length(vAt);
    float disc = 1.0 - smoothstep(0.40, 0.46, r);
    vec3 c = vec3(1.0, 0.60, 0.22) * disc * (0.55 + 0.75 * smoothstep(0.18, 0.42, r)) + vec3(1.0, 0.45, 0.12) * 0.035 * exp(-r * r * 5.0) * (1.0 - smoothstep(0.8, 1.0, r));
    gl_FragColor = vec4(c * vBurn, 1.0);
  }
`;

/** The clock: white enamel, a brass rim and one brass hand. Lights round the numbers show what the flower is worth to each bidder. */
export const DIAL_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec3 vPlace;
  varying vec2 vUv;
  uniform vec3 uEye;
  uniform float uFlip;
  uniform sampler2D uFigures;
  uniform float uPrice;
  uniform vec4 uBids[12];    // value, plan, how lit, and whether it is the visitor's
  uniform float uPlan;       // how far the lights have been drawn back to the plans
  uniform float uFlash;
  uniform float uDialLight;
  const float SWEEP = 5.7596; // 330 degrees from 100, at the top, round to 0
  const vec3 WARM = vec3(1.0, 0.80, 0.55);
  float angleOf(float price) { return (1.0 - price) * SWEEP; }
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  vec3 brass(vec3 n, vec3 v, float grime) {
    vec3 r = reflect(-v, n);
    float s = 0.22 + 2.6 * exp(-pow((r.y - 0.52) / 0.20, 2.0)) + 1.1 * exp(-pow((r.x + 0.55) / 0.13, 2.0)) + 0.5 * exp(-pow((r.x - 0.7) / 0.1, 2.0));
    return vec3(0.92, 0.56, 0.19) * s * (1.0 - 0.6 * grime);
  }
  /** Distance to the hand, pointing up: a tapered blade with a pear near its tip, and a round tail */
  float handAt(vec2 p) {
    float wide = mix(0.030, 0.013, clamp(p.y / 0.70, 0.0, 1.0));
    float blade = max(abs(p.x) - wide, max(-p.y - 0.20, p.y - 0.72));
    float tipY = clamp((p.y - 0.60) / 0.19, 0.0, 1.0);
    float pear = max(abs(p.x) - 0.040 * sin(3.1416 * pow(tipY, 0.62)) - 0.002, max(0.60 - p.y, p.y - 0.79));
    float tail = length(p + vec2(0.0, 0.235)) - 0.055;
    float eye = 0.026 - length(p + vec2(0.0, 0.235));
    return min(min(blade, pear), min(max(tail, eye), length(p) - 0.066));
  }
  void main() {
    vec2 p = (vUv - 0.5) * 2.2;
    float r = length(p), aa = fwidth(r) * 1.2;
    if (r > 1.09) discard;
    vec3 v = normalize(vec3(uEye.x, uEye.y * uFlip, uEye.z) - vPlace);
    float a = atan(p.x, p.y);
    if (a < 0.0) a += 6.2832;
    // Enamel, slightly domed and stained with age
    float age = noise(p * 3.0) * 0.6 + noise(p * 9.0) * 0.4;
    vec3 enamel = vec3(0.84, 0.85, 0.83) * (0.90 + 0.14 * age);
    enamel *= 1.0 - 0.20 * smoothstep(0.75, 1.0, r);
    float ink = texture2D(uFigures, vUv).r;
    enamel = mix(enamel, vec3(0.020, 0.022, 0.030), ink * 0.96);
    float light = 0.34 + 0.44 * exp(-dot(p - vec2(-0.25, 0.75), p - vec2(-0.25, 0.75)) * 0.9);
    vec3 glow = vec3(0.0);
    // From what it was worth to them back to where they mean to stop
    for (int i = 0; i < 12; i++) {
      vec4 b = uBids[i];
      if (b.z < 0.002) continue;
      vec3 hue = b.w > 0.5 ? vec3(0.42, 0.66, 1.0) : vec3(1.0, 0.50, 0.12);
      float t = angleOf(b.x);
      vec2 at = 0.925 * vec2(sin(t), cos(t));
      float d = length(p - at);
      float bulb = 1.0 - smoothstep(0.031 - aa, 0.031 + aa, d);
      float cap = smoothstep(0.044 + aa, 0.044 - aa, d);
      enamel = mix(enamel, vec3(0.10, 0.055, 0.015), cap * b.z);
      glow += hue * b.z * (bulb * (1.5 + 2.4 * exp(-d * d * 5000.0)) + 0.13 * exp(-d * 13.0));
      float back = angleOf(mix(b.x, b.y, uPlan));
      if (uPlan > 0.0) {
        float lane = 0.855 - 0.030 * float(i);
        float on = step(t, a) * step(a, back) * (1.0 - smoothstep(0.0045, 0.0045 + aa, abs(r - lane)));
        vec2 end = lane * vec2(sin(back), cos(back));
        float peg = 1.0 - smoothstep(0.013, 0.013 + aa, length(p - end));
        float mark = max(on, peg);
        enamel = mix(enamel, hue * vec3(0.62, 0.42, 0.55), mark * b.z);
        glow += hue * mark * b.z * 0.30;
      }
    }
    vec3 c = enamel * vec3(1.0, 0.86, 0.68) * light * uDialLight;
    // The hand and its shadow
    float t = angleOf(uPrice);
    vec2 sc = vec2(sin(t), cos(t));
    vec2 q = vec2(p.x * sc.y - p.y * sc.x, p.x * sc.x + p.y * sc.y);
    vec2 ps = p - vec2(0.018, -0.030);
    vec2 qs = vec2(ps.x * sc.y - ps.y * sc.x, ps.x * sc.x + ps.y * sc.y);
    c *= 1.0 - 0.62 * smoothstep(0.022, -0.022, handAt(qs));
    float hand = handAt(q);
    float on = smoothstep(aa, -aa, hand);
    if (on > 0.0) {
      vec2 g = vec2(handAt(q + vec2(0.003, 0.0)) - handAt(q - vec2(0.003, 0.0)), handAt(q + vec2(0.0, 0.003)) - handAt(q - vec2(0.0, 0.003))) / 0.006;
      float bevel = smoothstep(-0.020, 0.0, hand);
      vec2 w = vec2(g.x * sc.y + g.y * sc.x, -g.x * sc.x + g.y * sc.y);
      vec3 n = normalize(vec3(w * bevel * 0.85 + 0.03 * (noise(q * vec2(160.0, 12.0)) - 0.5), 1.0));
      vec3 metal = brass(normalize(n + vec3(0.0, 0.20, 0.0)), v, 0.35 * noise(q * 14.0));
      c = mix(c, metal * (0.85 + uFlash) * uDialLight, on);
    }
    // Glass over it: a window's faint reflection
    float pane = smoothstep(0.02, 0.0, abs(p.x * 0.88 + p.y * 0.47 + 0.42) - 0.13) + 0.5 * smoothstep(0.02, 0.0, abs(p.x * 0.88 + p.y * 0.47 + 0.10) - 0.06);
    c += vec3(0.30, 0.44, 0.80) * 0.045 * pane * smoothstep(0.96, 0.80, r) * uDialLight;
    // The brass rim
    float ring = (r - 1.02) / 0.055;
    if (abs(ring) < 1.0) {
      vec3 n = normalize(vec3(p / r * ring * 1.25, sqrt(max(1.0 - ring * ring, 0.0)) + 0.15));
      vec3 metal = brass(n, v, 0.7 * noise(vec2(a * 9.0, r * 30.0))) * 0.8 * uDialLight;
      c = mix(c, metal, smoothstep(0.965 - aa, 0.965 + aa, r));
    } else if (r > 1.0) c = vec3(0.004);
    c += glow;
    gl_FragColor = vec4(c, smoothstep(1.075, 1.075 - aa, r));
  }
`;

/** How far out of focus a place is: positive behind the sharp part of the picture and negative in front of it */
const OUT_OF_FOCUS = /* glsl */ `
  uniform sampler2D uSharp;
  uniform highp sampler2D uDepth;
  uniform vec2 uRange;
  uniform vec4 uFocus;    // where the sharp part begins and ends, and the width of the blur behind and before it, in parts of the picture's height
  uniform float uRows;
  float blurAt(ivec2 at) {
    float z = texelFetch(uDepth, clamp(at, ivec2(0), textureSize(uDepth, 0) - 1), 0).r;
    float d = uRange.x * uRange.y / (uRange.y - z * (uRange.y - uRange.x));
    if (d > uFocus.y) return uFocus.z * smoothstep(0.0, 0.75, 1.0 - uFocus.y / d);
    return d < uFocus.x ? -uFocus.w * smoothstep(0.0, 1.0, uFocus.x / d - 1.0) : 0.0;
  }
`;

/** Half size, with how far out of focus each place is kept beside its light */
export const HALF_FRAGMENT = /* glsl */ `
  precision highp float;
  precision highp int;
  ${OUT_OF_FOCUS}
  void main() {
    ivec2 corner = ivec2(gl_FragCoord.xy) * 2;
    vec4 sum = vec4(0.0);
    float all = 0.0;
    for (int i = 0; i < 4; i++) {
      ivec2 at = corner + ivec2(i % 2, i / 2);
      float b = blurAt(at);
      // What is sharp must not leak into the blur around it, nor may the pixels its edge runs through
      float beside = min(min(abs(blurAt(at + ivec2(1, 0))), abs(blurAt(at - ivec2(1, 0)))), min(abs(blurAt(at + ivec2(0, 1))), abs(blurAt(at - ivec2(0, 1)))));
      float w = abs(b) * uRows < 0.3 ? 0.0005 : beside * uRows < 0.3 ? 0.02 : 1.0;
      sum += vec4(min(texelFetch(uSharp, clamp(at, ivec2(0), textureSize(uSharp, 0) - 1), 0).rgb, 1.4), b) * w;
      all += w;
    }
    gl_FragColor = sum / all;
  }
`;

/** Spreads the light of each place as wide as it is out of focus */
export const SOFT_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D uHalf;
  uniform vec4 uFocus;
  uniform float uAspect;
  uniform float uRows;
  void main() {
    vec4 here = texture2D(uHalf, vUv);
    float own = 0.02 + 0.98 * smoothstep(0.2, 1.0, abs(here.a) * uRows);
    vec3 sum = here.rgb * own;
    float widest = max(uFocus.z, uFocus.w);
    float all = own, near = 0.0, room = 0.0;
    for (int i = 0; i < 64; i++) {
      float r = sqrt((float(i) + 0.5) / 64.0) * widest, a = float(i) * 2.39996;
      vec4 there = texture2D(uHalf, vUv + r * vec2(cos(a) / uAspect, sin(a)));
      float reach = there.a < 0.0 ? -there.a : own < 0.5 ? there.a : min(there.a, max(here.a, 0.0) * 1.5);
      float w = smoothstep(r * 0.75, r * 1.05 + 1e-5, reach) * step(0.3, abs(there.a) * uRows);
      sum += there.rgb * w;
      all += w;
      if (there.a < 0.0) { near += w; room = max(room, -there.a); }
    }
    // How much of what is blurred in front covers this place
    float cover = room > 0.0 ? near / max(64.0 * room * room / (widest * widest), 1.0) : 0.0;
    gl_FragColor = vec4(sum / all, max(max(-here.a, 0.0), min(cover * 1.6, 1.0) * min(room, 2.4 / uRows)));
  }
`;

export const DEVELOP_FRAGMENT = /* glsl */ `
  precision highp float;
  precision highp int;
  varying vec2 vUv;
  uniform sampler2D uSoft;
  uniform float uShow;
  ${OUT_OF_FOCUS}
  float softness(ivec2 at) { return smoothstep(0.6, 2.2, max(blurAt(at), 0.0) * uRows); }
  void main() {
    ivec2 at = ivec2(gl_FragCoord.xy);
    vec4 soft = texture2D(uSoft, vUv);
    float behind = (2.0 * softness(at) + softness(at + ivec2(1, 0)) + softness(at - ivec2(1, 0)) + softness(at + ivec2(0, 1)) + softness(at - ivec2(0, 1))) / 6.0;
    vec3 c = mix(texelFetch(uSharp, at, 0).rgb, soft.rgb, max(behind, smoothstep(0.6, 2.2, soft.a * uRows)));
    gl_FragColor = vec4(max(c, 0.0) * uShow, 1.0);
  }
`;
