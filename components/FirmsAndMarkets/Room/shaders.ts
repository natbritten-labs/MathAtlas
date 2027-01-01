import { STRETCH } from './place';

const f = (n: number) => n.toFixed(4);

/** Light, air and chance, shared by everything in the picture */
export const COMMON = /* glsl */ `
  uniform float uTime;
  uniform float uPass; // 0 for the eye, 1 for the mirror in the water, 2 for the sun's own view
  uniform float uDay; // 0 early, 1 in full morning
  uniform float uLevel; // how high the water stands in the basin
  uniform vec3 uSun;
  uniform float uRows; // how many there are in the picture
  uniform mat4 uShadeView;
  uniform sampler2D uShade;
  uniform sampler2D uNoise;
  const float KX = ${f(STRETCH)};
  float noise(vec2 p) { vec2 i = floor(p), f = fract(p); return texture2D(uNoise, (i + f * f * (3.0 - 2.0 * f) + 0.5) / 256.0).r; }
  float fbm(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { s += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 17.1; a *= 0.5; } return s; }
  float hash(float n) { return fract(sin(n * 127.1 + 3.7) * 43758.5453); }
  vec3 sunLight() { return mix(vec3(2.9, 1.95, 1.05), vec3(3.25, 2.62, 1.80), uDay); }
  vec3 skyLight(vec3 n) { return mix(vec3(0.13, 0.17, 0.10), mix(vec3(0.30, 0.42, 0.66), vec3(0.33, 0.49, 0.78), uDay), 0.5 + 0.5 * n.y) * 0.82; }

  vec3 farOff(vec3 d) {
    float side = 0.5 + 0.5 * dot(normalize(d.xz + 1e-5), normalize(uSun.xz));
    return mix(mix(vec3(0.30, 0.43, 0.62), vec3(0.60, 0.71, 0.82), uDay), vec3(1.05, 0.78, 0.48), side * side * (0.8 - 0.25 * uDay));
  }
  vec3 sky(vec3 d) {
    float up = max(d.y, 0.0);
    // Warm light lies over the hills, and above it a clean blue that soon grows deep
    vec3 c = mix(mix(farOff(d) * 1.35, vec3(1.45, 0.92, 0.50), 0.66), vec3(0.34, 0.64, 1.08), smoothstep(-0.005, 0.085, up));
    c = mix(c, vec3(0.11, 0.38, 1.02), smoothstep(0.03, 0.22, up));
    c = mix(c, vec3(0.030, 0.11, 0.38), smoothstep(0.3, 0.8, up));
    vec2 q = d.xz / (up + 0.16);
    float veil = fbm(q * vec2(0.55, 1.25) + uTime * 0.006 + 0.8 * fbm(q * 0.7));
    c = mix(c, vec3(0.92, 0.88, 0.84), smoothstep(0.50, 0.84, veil) * smoothstep(0.02, 0.16, up) * 0.45);
    float s = max(dot(d, uSun), 0.0);
    c += vec3(1.0, 0.66, 0.32) * (0.55 * pow(s, 9.0) + 2.4 * pow(s, 240.0)) + vec3(9.0, 7.0, 4.0) * smoothstep(0.99975, 0.99990, s);
    return c;
  }
  /** Blue haze, thicker low down in the valley */
  vec3 air(vec3 c, vec3 p) {
    vec3 d = p - cameraPosition;
    float l = length(d);
    float low = smoothstep(4.0, -42.0, p.y);
    float a = 1.0 - exp(-max(0.0, l - 16.0) * (0.0010 + 0.0010 * low));
    return mix(clamp(c, 0.0, 12.0), farOff(d / l) * (0.80 + 0.15 * low), a);
  }
  /** Whether the sun reaches a place, looked up once: enough where many such places are added up */
  float sunOnce(vec3 p) {
    vec4 s = uShadeView * vec4(p, 1.0);
    if (abs(s.x) > 0.98 || abs(s.y) > 0.98) return 1.0;
    return step(s.z * 0.5 + 0.499, texture2D(uShade, s.xy * 0.5 + 0.5).r);
  }
  float sunAt(vec3 p) {
    vec4 s = uShadeView * vec4(p, 1.0);
    vec2 q = s.xy * 0.5 + 0.5;
    if (abs(s.x) > 0.98 || abs(s.y) > 0.98) return 1.0;
    float z = s.z * 0.5 + 0.5 - 0.0012, sum = 0.0;
    float turn = 6.283 * texture2D(uNoise, gl_FragCoord.xy / 256.0).r;
    mat2 m = mat2(cos(turn), sin(turn), -sin(turn), cos(turn));
    for (int i = 0; i < 12; i++) {
      float a = float(i) * 2.4;
      vec2 o = m * vec2(cos(a), sin(a)) * sqrt((float(i) + 0.5) / 12.0) * 0.0028;
      sum += step(z, texture2D(uShade, q + o).r);
    }
    return sum / 12.0;
  }
  /** The page lays a dark veil over the top third, for the words. This gives back part of the light it takes. */
  vec3 lift(vec3 c, float much) {
    if (uPass > 0.5) return c;
    float down = (1.0 - gl_FragCoord.y / uRows) / 0.34;
    float veil = down < 0.5 ? mix(0.85, 0.45, down * 2.0) : mix(0.45, 0.0, min(down * 2.0 - 1.0, 1.0));
    c *= pow(1.0 - veil, -much);
    float peak = max(c.r, max(c.g, c.b));
    return peak > 2.6 ? c * 2.6 / peak : c;
  }
  /** What the sun and the mirror do not need to see is left out of their views */
  #define VIEWS(p) if (uPass > 1.5) { gl_FragColor = vec4(gl_FragCoord.z, 0.0, 0.0, 1.0); return; } if (uPass > 0.5 && p.y < uLevel - 0.01) discard;
`;

export const SKY_VERTEX = /* glsl */ `
  varying vec2 vAt;
  void main() { vAt = position.xy; gl_Position = vec4(position.xy, 0.99999, 1.0); }
`;
export const SKY_FRAGMENT = /* glsl */ `
  ${COMMON}
  varying vec2 vAt;
  uniform mat4 uUnproject;
  float ridge(float a, float n) { return fbm(vec2(a * (2.0 + n * 1.1) + n * 7.3, n * 3.1)) + 0.05 * fbm(vec2(a * 26.0 + n, n)); }
  void main() {
    if (uPass > 1.5) discard;
    vec4 q = uUnproject * vec4(vAt, 1.0, 1.0);
    vec3 d = normalize(q.xyz / q.w - cameraPosition);
    vec3 c = sky(d);
    float a = atan(d.x, -d.z);
    vec3 off = farOff(d);
    // Wooded hills one behind the other, each bluer than the one before it
    for (int i = 0; i < 5; i++) {
      float n = float(i);
      float top = 0.030 - 0.017 * n + (0.135 - 0.012 * n) * (ridge(a, n) - 0.5);
      float below = top - d.y;
      if (below > -0.002) {
        float tree = fbm(vec2(a * (120.0 - 14.0 * n), d.y * (210.0 - 24.0 * n)));
        float slope = ridge(a + 0.012, n) - ridge(a - 0.012, n);
        vec3 wood = mix(vec3(0.030, 0.085, 0.050), vec3(0.11, 0.19, 0.055), smoothstep(0.35, 0.65, tree)) * (1.0 - 2.4 * slope) * mix(0.9, 1.5, uDay);
        float mead = smoothstep(0.55, 0.60, fbm(vec2(a * 15.0 + n * 5.0, d.y * 60.0 + n)));
        wood = mix(wood, vec3(0.19, 0.27, 0.085) * mix(0.9, 1.35, uDay), mead * step(1.5, n));
        float haze = 0.80 - 0.135 * n + 0.20 * smoothstep(0.0, 0.05, below);
        c = mix(c, mix(wood, off * 0.92, clamp(haze, 0.0, 1.0)), smoothstep(-0.0008, 0.0008, below));
      }
    }
    gl_FragColor = vec4(lift(c, 1.0), 1.0);
  }
`;

export const STONE_VERTEX = /* glsl */ `
  attribute vec3 aFace;
  varying vec3 vPlace;
  varying vec3 vNormal;
  varying vec3 vFace;
  varying float vOwn;
  void main() {
    mat4 m = modelMatrix;
    vOwn = 0.0;
    #ifdef USE_INSTANCING
      m = m * instanceMatrix;
      vOwn = float(gl_InstanceID);
    #endif
    vec4 p = m * vec4(position, 1.0);
    vPlace = p.xyz;
    vNormal = mat3(m) * normal;
    vFace = aFace;
    gl_Position = projectionMatrix * viewMatrix * p;
  }
`;
export const STONE_FRAGMENT = /* glsl */ `
  ${COMMON}
  varying vec3 vPlace;
  varying vec3 vNormal;
  varying vec3 vFace;
  varying float vOwn;
  uniform float uRuns; // how much water runs over the brim
  void main() {
    VIEWS(vPlace)
    vec3 p = vPlace, n = normalize(vNormal), v = normalize(cameraPosition - p);
    if (dot(n, v) < 0.0) n = -n;
    float stuff = vFace.z;
    float shade = sunAt(p + n * 0.03);
    if (stuff > 3.5) {
      // Gilded bronze, a white ring for the cost
      vec3 r = reflect(-v, n);
      vec3 seen = mix(vec3(0.10, 0.12, 0.05), sky(vec3(r.x, abs(r.y), r.z)) * 1.2, smoothstep(-0.25, 0.25, r.y));
      float spark = pow(max(dot(r, uSun), 0.0), 60.0);
      vec3 gold = vec3(1.0, 0.64, 0.19);
      vec3 c = gold * (seen * 0.85 + sunLight() * shade * (0.42 * max(dot(n, uSun), 0.0) + 2.6 * spark) + 0.10);
      if (stuff > 4.5) c = vec3(0.10, 0.32, 0.24) * (skyLight(n) + sunLight() * shade * max(dot(n, uSun), 0.0)) + 0.35 * spark;
      gl_FragColor = vec4(air(c, p), 1.0);
      return;
    }
    float away = length(cameraPosition - p);
    vec2 side = abs(n.y) > 0.7 ? p.xz : vec2(p.x + p.z, p.y);
    float broad = fbm(side * 0.9 + vOwn * 3.1), fine = fbm(side * 9.0 + vOwn);
    vec3 skin = mix(vec3(0.50, 0.41, 0.285), vec3(0.70, 0.62, 0.47), broad) * (0.76 + 0.48 * fine);
    vec2 cell = vec2(0.0);
    float joint = 0.0;
    if (stuff > 0.5) {
      // Courses of cut stone, or slabs underfoot, each a little different from the next
      vec2 size = stuff < 1.5 ? vec2(0.92, 0.36) : stuff < 2.5 ? vec2(0.95, 0.70) : vec2(1.15, 9.0);
      vec2 q = vFace.xy / size;
      q.x += 0.5 * mod(floor(q.y), 2.0) + 0.13 * floor(q.y);
      cell = floor(q);
      vec2 edge = (0.5 - abs(fract(q) - 0.5)) * size;
      float wide = 0.005 + 0.0005 * away;
      joint = 1.0 - smoothstep(wide * 0.5, wide * 1.7, min(edge.x, edge.y) + 0.006 * (fine - 0.5));
      skin *= 0.84 + 0.30 * hash(cell.x + 17.0 * cell.y) ;
      skin = mix(skin, skin * vec3(1.05, 0.93, 0.78), step(0.72, hash(cell.x * 3.1 + cell.y * 7.7)));
    }
    // Water leaves ochre where it runs and green where it lingers
    float upright = 1.0 - abs(n.y);
    float run = fbm(vec2(vFace.x * 3.4 + vOwn * 9.0, p.y * 0.35)) + 0.35 * (fbm(vec2(vFace.x * 15.0, p.y * 1.3)) - 0.5);
    float inBasin = 1.0 - smoothstep(5.96, 6.10, length(vec2(p.x / KX, p.z)));
    float ochre = smoothstep(0.50, 0.72, run) * upright * (stuff < 2.5 ? 1.0 : 0.0) * (0.45 + 0.55 * inBasin);
    skin = mix(skin, vec3(0.50, 0.235, 0.070) * (0.6 + 0.8 * fine), ochre * 0.66);
    float moss = smoothstep(0.50, 0.68, fbm(side * 2.3 + 40.0) + 0.30 * (fine - 0.5) + 0.16 * joint + 0.10 * n.y - 0.10 * step(1.5, stuff) * step(stuff, 2.5));
    float wetland = stuff > 2.5 ? 1.0 : inBasin * (1.0 - 0.5 * upright);
    moss *= 0.22 + 0.44 * wetland;
    vec3 green = mix(vec3(0.060, 0.115, 0.020), vec3(0.17, 0.235, 0.040), fine);
    skin = mix(skin, green, moss);
    skin = mix(skin, skin * vec3(0.42, 0.41, 0.30), joint * 0.8);
    float wet = inBasin * smoothstep(0.30, 0.02, p.y - uLevel - 0.10 * fine);
    if (stuff > 2.5) wet = max(wet, smoothstep(0.0, 1.5, uRuns));
    skin = mix(skin, skin * skin * 1.1 + skin * 0.10, wet * 0.9);
    // A little relief from the grain
    float e = 0.05;
    vec3 bump = vec3(fbm(side * 9.0 + vec2(e * 9.0, 0.0) + vOwn) - fine, 0.0, fbm(side * 9.0 + vec2(0.0, e * 9.0) + vOwn) - fine);
    n = normalize(n - bump * 0.55 * (1.0 - smoothstep(6.0, 22.0, away)));
    float nd = max(dot(n, uSun), 0.0);
    // Corners and hollows get less of the sky
    float open = 0.62 + 0.38 * smoothstep(-0.1, 1.1, p.y + 0.5 * n.y) ;
    vec3 c = skin * (skyLight(n) * open + sunLight() * nd * shade + vec3(0.30, 0.22, 0.12) * (0.5 - 0.5 * n.y) * 0.5);
    vec3 r = reflect(-v, n);
    c += wet * smoothstep(0.90, 0.97, n.y + 0.1 * inBasin) * (0.05 + 0.5 * pow(1.0 - max(dot(n, v), 0.0), 4.0)) * min(sky(vec3(r.x, abs(r.y), r.z)), vec3(0.7)) + wet * shade * sunLight() * pow(max(dot(r, uSun), 0.0), 50.0) * 0.15;
    gl_FragColor = vec4(air(c, p), 1.0);
  }
`;

export const LAND_VERTEX = /* glsl */ `
  varying vec3 vPlace;
  varying vec3 vNormal;
  void main() { vPlace = position; vNormal = normal; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }
`;
export const LAND_FRAGMENT = /* glsl */ `
  ${COMMON}
  varying vec3 vPlace;
  varying vec3 vNormal;
  void main() {
    VIEWS(vPlace)
    vec3 p = vPlace, n = normalize(vNormal);
    if (length(vec2(p.x / KX, p.z)) < 6.3) discard;
    float away = length(cameraPosition - p);
    float broad = fbm(p.xz * 0.16), fine = fbm(p.xz * vec2(4.1, 6.3)), blade = noise(p.xz * 31.0);
    vec3 grass = mix(vec3(0.060, 0.125, 0.022), vec3(0.20, 0.27, 0.055), smoothstep(0.3, 0.7, 0.6 * broad + 0.4 * fine)) * (0.72 + 0.5 * mix(blade, 0.5, smoothstep(5.0, 25.0, away)));
    // Daisies close by, and strips of field far down in the valley
    float daisy = step(0.962, noise(floor(p.xz * 13.0) + 0.5)) * smoothstep(0.45, 0.62, fbm(p.xz * 0.5 + 9.0)) * smoothstep(0.35, 0.18, length(fract(p.xz * 13.0) - 0.5));
    grass = mix(grass, vec3(0.9, 0.86, 0.74), daisy * (1.0 - smoothstep(12.0, 30.0, away)));
    float down = smoothstep(-14.0, -34.0, p.y);
    vec2 q = mat2(0.94, 0.34, -0.34, 0.94) * p.xz / vec2(17.0, 31.0);
    float strip = hash(floor(q.x + 0.3 * sin(q.y)) + 31.0 * floor(q.y + 0.5 * mod(floor(q.x), 2.0)));
    vec3 field = mix(vec3(0.13, 0.21, 0.045), vec3(0.40, 0.34, 0.12), smoothstep(0.55, 0.80, strip));
    field = mix(field, vec3(0.11, 0.24, 0.055), step(strip, 0.30)) * (0.85 + 0.3 * fine);
    grass = mix(grass, field, down);
    // The river
    float bank = abs(p.z + 250.0 + 22.0 * sin(p.x * 0.021) + 6.0 * sin(p.x * 0.06)) - 5.5;
    float river = (1.0 - smoothstep(0.0, 1.2, bank)) * step(p.y, -32.0);
    vec3 v = normalize(cameraPosition - p);
    vec3 c = grass * (skyLight(n) + sunLight() * max(dot(n, uSun), 0.0) * sunAt(p + vec3(0.0, 0.04, 0.0)));
    c = mix(c, vec3(0.62, 0.78, 0.95), river);
    gl_FragColor = vec4(air(c, p), 1.0);
  }
`;

export const LEAF_VERTEX = /* glsl */ `
  uniform float uTime;
  attribute vec4 aWhere;
  attribute vec4 aAbout;
  varying vec3 vPlace;
  varying vec3 vNormal;
  varying vec2 vAt;
  varying float vTree;
  varying float vOwn;
  void main() {
    float own = fract(aAbout.w * 7.31);
    vec3 n = normalize(aAbout.xyz);
    // Sprays hang across the way they face, each turned a little
    vec3 side = normalize(cross(n + vec3(0.13, 0.07, 0.21), vec3(0.0, 1.0, 0.0)));
    vec3 over = cross(side, n);
    float a = own * 6.283 + 0.10 * sin(uTime * 1.1 + aWhere.x + own * 9.0);
    vec2 q = mat2(cos(a), sin(a), -sin(a), cos(a)) * position.xy * aWhere.w * 1.55;
    vec3 p = aWhere.xyz + side * q.x + over * q.y * 0.8 + n * 0.22 * (own - 0.5);
    p += vec3(0.05, 0.02, 0.04) * sin(uTime * 0.7 + aWhere.xzy * 0.5);
    vPlace = p; vNormal = n; vTree = floor(aAbout.w); vOwn = own;
    vAt = (position.xy * 0.5 + 0.5 + vec2(floor(mod(aAbout.w * 97.0, 2.0)), floor(mod(aAbout.w * 53.0, 2.0)))) * 0.5;
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
  }
`;
export const LEAF_FRAGMENT = /* glsl */ `
  ${COMMON}
  varying vec3 vPlace;
  varying vec3 vNormal;
  varying vec2 vAt;
  varying float vTree;
  varying float vOwn;
  uniform sampler2D uLeaves;
  void main() {
    vec4 t = texture2D(uLeaves, vAt);
    float there = clamp((t.a - 0.40) / max(fwidth(t.a), 0.02) + 0.5, 0.0, 1.0);
    if (there < 0.3) discard;
    VIEWS(vPlace)
    vec3 n = normalize(vNormal), v = normalize(vPlace - cameraPosition);
    float kind = hash(vTree);
    vec3 skin = mix(vec3(0.034, 0.090, 0.024), vec3(0.090, 0.150, 0.032), 0.55 * kind + 0.45 * vOwn) * (0.55 + 0.75 * t.r);
    float shade = sunAt(vPlace + uSun * 0.5);
    float face = 0.25 + 0.75 * max(dot(n, uSun), 0.0);
    vec3 c = skin * (skyLight(n) * (0.45 + 0.55 * max(n.y, 0.0)) + sunLight() * face * shade);
    // Sun comes through the leaves as a brighter, yellower green
    float through = pow(max(dot(v, uSun), 0.0), 2.0) + 0.16;
    c += vec3(0.20, 0.27, 0.045) * sunLight() * through * shade * (0.45 + 0.55 * t.g) * 0.55;
    gl_FragColor = vec4(lift(air(c, vPlace), 0.6), there);
  }
`;

export const WOOD_VERTEX = /* glsl */ `
  attribute vec4 aWhere;
  varying vec3 vPlace;
  varying vec2 vAt;
  varying float vOwn;
  varying vec3 vRight;
  varying float vSize;
  void main() {
    float size = mod(aWhere.w, 1000.0);
    vOwn = floor(aWhere.w / 1000.0) / 997.0;
    vec3 right = normalize(vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]));
    vec3 up = normalize(vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]) + vec3(0.0, 0.8, 0.0));
    // Some are spires
    vec2 form = size > 1.5 && fract(vOwn * 13.0) > 0.66 ? vec2(0.52, 1.75) : vec2(1.0, 1.0 + 0.35 * vOwn);
    vPlace = aWhere.xyz + (right * position.x * form.x + up * position.y * form.y) * size;
    vAt = position.xy; vRight = right; vSize = size;
    gl_Position = projectionMatrix * viewMatrix * vec4(vPlace, 1.0);
  }
`;
export const WOOD_FRAGMENT = /* glsl */ `
  ${COMMON}
  varying vec3 vPlace;
  varying vec2 vAt;
  varying float vOwn;
  varying vec3 vRight;
  varying float vSize;
  void main() {
    float s = vOwn * 91.0;
    vec2 q = vAt;
    float fine = vSize < 1.5 ? 1.7 : 1.0;
    float spire = step(0.66, fract(vOwn * 13.0)) * step(1.5, vSize);
    float body = mix(0.80 - length(q * vec2(1.0, 0.94)), 0.62 * (1.0 - 0.52 * (q.y + 1.0)) + 0.02 - abs(q.x) + 0.22 * (noise(q * vec2(5.0, 15.0) + s) - 0.5), spire) + 0.44 * (1.0 - spire) * (fbm(q * 2.3 * fine + s) - 0.5) + 0.16 * (noise(q * 12.0 * fine + s) - 0.5) + 0.14 * (noise(q * 29.0 * fine + s) - 0.5);
    float soft = max(fwidth(body), 0.01), there = smoothstep(-soft, soft, body);
    if (there < 0.35) discard;
    VIEWS(vPlace)
    float lumps = fbm(q * 3.3 * fine + s + vec2(0.0, 0.25)) - fbm(q * 3.3 * fine + s - vec2(0.0, 0.25));
    float leaf = 0.55 * noise(q * 15.0 * fine + s) + 0.45 * noise(q * 37.0 * fine + s);
    if (vSize < 1.5) leaf = clamp(0.5 + 1.7 * (0.35 * leaf + 0.65 * noise(q * 62.0 + s) - 0.5), 0.0, 1.0);
    vec3 n = normalize(vRight * (q.x * 0.9 + 1.2 * (leaf - 0.5)) + vec3(0.0, 0.25 + 0.75 * q.y - 2.3 * lumps, 0.0) + normalize(vec3(cameraPosition.x - vPlace.x, 0.0, cameraPosition.z - vPlace.z)) * 0.6);
    vec3 skin = mix(vec3(0.030, 0.085, 0.020), vec3(0.105, 0.175, 0.032), 0.7 * fract(vOwn * 7.0) + 0.5 * (leaf - 0.3)) * (0.55 + 0.8 * leaf);
    vec3 c = skin * (skyLight(n) * (0.5 + 0.5 * smoothstep(-0.9, 0.5, q.y)) + sunLight() * max(0.0, 0.12 + 0.88 * dot(n, uSun)) * sunAt(vPlace + uSun * 0.9));
    gl_FragColor = vec4(lift(air(c, vPlace), 0.6), there);
  }
`;

/** Clipped hedges and yews, and cypresses */
export const HEDGE_FRAGMENT = /* glsl */ `
  ${COMMON}
  varying vec3 vPlace;
  varying vec3 vNormal;
  varying vec3 vFace;
  varying float vOwn;
  void main() {
    VIEWS(vPlace)
    vec3 p = vPlace, n = normalize(vNormal);
    if (dot(n, cameraPosition - p) < 0.0) n = -n;
    vec2 q = abs(n.y) > 0.7 ? p.xz : vec2(vFace.x + vFace.z * 3.0, p.y);
    float tuft = fbm(q * vec2(3.2, 2.4)), leaf = 0.6 * noise(q * 17.0) + 0.4 * noise(q * 41.0);
    n = normalize(n + vec3(leaf - 0.5, 0.7 * (tuft - 0.45), noise(q * 17.0 + 5.0) - 0.5) * 1.1);
    vec3 skin = mix(vec3(0.022, 0.066, 0.022), vec3(0.085, 0.155, 0.034), leaf * 0.8 + 0.5 * (tuft - 0.4)) * (0.6 + 0.7 * leaf);
    vec3 c = skin * (skyLight(n) * smoothstep(-0.6, 0.9, p.y + 0.4) + sunLight() * (0.10 + 0.95 * max(dot(n, uSun), 0.0)) * sunAt(p + uSun * 0.15));
    gl_FragColor = vec4(air(c, p), 1.0);
  }
`;

export const TOWN_FRAGMENT = /* glsl */ `
  ${COMMON}
  varying vec3 vPlace;
  varying vec3 vNormal;
  varying vec3 vFace;
  varying float vOwn;
  void main() {
    VIEWS(vPlace)
    vec3 n = normalize(vNormal);
    if (dot(n, cameraPosition - vPlace) < 0.0) n = -n;
    float kind = floor(vFace.z), tint = fract(vFace.z);
    vec3 skin;
    if (kind < 10.5) {
      skin = mix(vec3(0.78, 0.68, 0.50), vec3(0.82, 0.77, 0.68), tint);
      skin = mix(skin, vec3(0.74, 0.50, 0.33), step(0.8, tint));
      vec2 w = vec2(vFace.x / 2.1, (vFace.y - 1.6) / 2.7);
      vec2 in_ = abs(fract(w) - 0.5);
      float glass = step(in_.x, 0.22) * step(in_.y, 0.28) * step(0.0, w.y) * step(vFace.x, 8.9);
      skin = mix(skin, vec3(0.07, 0.08, 0.10), glass * 0.85);
    } else if (kind < 11.5) skin = mix(vec3(0.27, 0.085, 0.040), vec3(0.37, 0.165, 0.080), tint) * (0.8 + 0.4 * noise(vFace.xy * 2.0 + tint * 40.0));
    else skin = vec3(0.17, 0.36, 0.28);
    vec3 c = skin * (skyLight(n) * 1.05 + sunLight() * max(dot(n, uSun), 0.0));
    gl_FragColor = vec4(air(c, vPlace), 1.0);
  }
`;

export const FLOWER_VERTEX = /* glsl */ `
  uniform float uTime;
  attribute vec4 aWhere;
  varying vec3 vPlace;
  varying vec2 vAt;
  varying float vKind;
  void main() {
    vKind = floor(aWhere.w / 10.0);
    float size = mod(aWhere.w, 10.0) * (vKind < 0.5 ? 1.5 : 0.95);
    vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
    vPlace = aWhere.xyz + (right * position.x + up * position.y) * size + 0.006 * sin(uTime * 1.7 + aWhere.zxy * 9.0);
    vAt = position.xy;
    gl_Position = projectionMatrix * viewMatrix * vec4(vPlace, 1.0);
  }
`;
export const FLOWER_FRAGMENT = /* glsl */ `
  ${COMMON}
  varying vec3 vPlace;
  varying vec2 vAt;
  varying float vKind;
  void main() {
    float r = length(vAt), a = atan(vAt.y, vAt.x) + vPlace.x * 9.0;
    float edge = vKind < 0.5 ? 0.55 + 0.4 * abs(cos(a * 1.5)) : 0.72 + 0.24 * abs(cos(a * 2.5));
    if (r > edge) discard;
    VIEWS(vPlace)
    vec3 skin = vKind < 0.5 ? vec3(0.055, 0.15, 0.030) : vKind < 1.5 ? vec3(0.80, 0.075, 0.050) : vKind < 2.5 ? vec3(0.86, 0.26, 0.30) : vec3(0.92, 0.80, 0.66);
    skin *= 0.55 + 0.6 * r;
    vec3 n = normalize(vec3(vAt.x, 0.7 + vAt.y, 0.5));
    gl_FragColor = vec4(air(skin * (skyLight(n) + sunLight() * (0.25 + 0.6 * max(dot(n, uSun), 0.0)) * sunAt(vPlace + uSun * 0.3)), vPlace), 1.0);
  }
`;
