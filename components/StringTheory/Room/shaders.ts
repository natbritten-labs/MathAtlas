/** The glass stands in dark water, whose face is y = 0, and time runs up it. Age is counted in rows of the mesh: the loops of this moment have age 0, and the older the glass, the lower it is. */
const HEAD = /* glsl */ `
  precision highp float;
  precision highp int;
`;

/**
 * How the glass is drawn. The moment now is not a flat floor but a soft hill, so that the outer mouths lean outwards and
 * no two are equally high. Towards the water it is flat again. And as glass ages it is drawn thin, like a pulled stem.
 */
export const HILL = { round: 0.10, flat: 0.05, wave: 0.34 };
const GROWTH = /* glsl */ `
  uniform float uLevel, uTall, uLip, uThin;
  float hill(vec2 p) {
    float r = dot(p, p);
    return -${HILL.round.toFixed(3)} * r / (1.0 + ${HILL.flat.toFixed(3)} * r) + ${HILL.wave.toFixed(3)} * sin(1.1 * p.x + 0.7) * sin(0.9 * p.y - 0.5);
  }
  float lifted(vec2 p, float y) { return y + hill(p) * smoothstep(0.0, uTall, y); }
`;

/** The hall: black, but for a few broad soft lamps out of the picture, and the warm floor below */
const HALL = /* glsl */ `
  uniform float uDawn;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  /** A lamp with soft edges. Seen in a wall that bends fast it is spread out, and as much fainter. */
  float lamp(vec2 to, vec2 half_, float soft) {
    vec2 d = 1.0 - smoothstep(max(vec2(0.0), half_ - soft), half_ + soft, abs(to));
    vec2 keep = min(vec2(1.0), half_ / soft + 0.15);
    return d.x * d.y * keep.x * keep.y;
  }
  vec3 hall(vec3 d, float blur) {
    float a = atan(d.x, d.z), up = d.y;
    float s = 0.055 + blur;
    vec3 c = vec3(0.86, 0.95, 1.0) * 6.0 * lamp(vec2(a + 1.05, up - 0.34), vec2(0.17, 0.44), s) * (0.6 + 0.8 * up);
    c += vec3(1.0, 0.84, 0.70) * 4.0 * lamp(vec2(a - 1.55, up - 0.24), vec2(0.10, 0.50), s);
    c += vec3(0.80, 0.86, 1.0) * 3.5 * lamp(vec2(abs(a) - 2.75, up - 0.30), vec2(0.15, 0.40), s);
    c += vec3(0.85, 0.93, 1.0) * 2.2 * smoothstep(0.90 - blur, 0.99, up);
    c += vec3(1.0, 0.42, 0.12) * 0.16 * smoothstep(0.1, -0.9, up);
    c += vec3(0.024, 0.030, 0.060) * (0.7 + up);
    return c * uDawn;
  }
`;

const GLASS_COLOURS = /* glsl */ `
  /** The colour of the glass this far under the loops: amber, gold, rose, then sea green, blue and violet */
  vec3 tint(float h) {
    vec3 c = mix(vec3(1.0, 0.43, 0.07), vec3(1.0, 0.60, 0.17), smoothstep(0.15, 0.45, h));
    c = mix(c, vec3(1.0, 0.31, 0.34), smoothstep(0.45, 0.95, h));
    c = mix(c, vec3(0.78, 0.62, 0.46), smoothstep(1.10, 1.32, h));
    c = mix(c, vec3(0.08, 0.80, 0.66), smoothstep(1.28, 1.60, h));
    c = mix(c, vec3(0.10, 0.44, 0.98), smoothstep(1.75, 2.25, h));
    c = mix(c, vec3(0.54, 0.24, 1.0), smoothstep(2.25, 2.80, h));
    return mix(c, vec3(0.74, 0.76, 1.0), smoothstep(6.0, 8.0, h));
  }
`;

export const GLASS_VERTEX = /* glsl */ `${HEAD}
  attribute vec4 aSkin;
  attribute vec2 aGrid;
  attribute vec4 aHeart;
  uniform float uNow, uLast, uRows, uRise, uMirror;
  ${GROWTH}
  varying vec3 vPlace, vNormal;
  varying float vPush, vAge;
  varying vec2 vOn;
  varying float vWarp;
  void main() {
    float row = -position.y / uRise;
    vAge = uNow - row + (aGrid.y > uLast + 0.25 ? uRows : 0.0);
    float y = uLevel - vAge * uRise;
    float young = exp(-max(0.0, vAge) * uRise / uLip), thin = mix(uThin, 1.0, young);
    vec2 off = position.xz - aHeart.xy, at = aHeart.xy + thin * off;
    // The normal turns with it
    vec2 lean = (vAge > 0.0 ? (1.0 - uThin) / uLip * young : 0.0) * off + (1.0 - thin) * aHeart.zw / uRise;
    vec3 n = vec3(aSkin.x, -aSkin.y, aSkin.z);
    n = vec3(n.x, n.y * thin - dot(n.xz, lean), n.z);
    float t = clamp(y / uTall, 0.0, 1.0), h = hill(at), w = t * t * (3.0 - 2.0 * t);
    vec2 slope = vec2(hill(at + vec2(0.01, 0.0)) - h, hill(at + vec2(0.0, 0.01)) - h) * 100.0 * w;
    n.y /= 1.0 + h * 6.0 * t * (1.0 - t) / uTall;
    n.xz -= slope * n.y;
    vec4 p = modelMatrix * vec4(at.x, y + h * w, at.y, 1.0);
    vPlace = p.xyz;
    vNormal = mat3(modelMatrix) * n;
    vPush = aSkin.w;
    // It does not cool equally fast everywhere
    vWarp = 1.0 + 0.24 * sin(1.5 * position.x + 1.1 * position.z) + 0.12 * sin(2.3 * position.z - 1.7 * position.x + 2.0);
    vOn = vec2(aGrid.x, row);
    p.y *= uMirror;
    gl_Position = projectionMatrix * viewMatrix * p;
  }
`;

/**
 * Blown glass. Each wall takes a little of what is behind it, more where you look along it, and adds what it mirrors:
 * broad lamps out of the picture on its outer face, and again, tinted, on its inner one. The glass near the loops is hot
 * and shines by itself. Its light runs on up inside the walls, takes their colour, and leaves where they curve away.
 */
export const GLASS_FRAGMENT = /* glsl */ `${HEAD}
  uniform float uGrown, uMirror, uCells, uTime, uRise, uTall, uHue, uBack;
  varying vec3 vPlace, vNormal;
  varying float vPush, vAge;
  varying vec2 vOn;
  varying float vWarp;
  ${HALL}
  ${GLASS_COLOURS}
  void main() {
    if (vAge < 0.0 || vAge > uGrown || vPlace.y < 0.0) discard;
    vec3 v = normalize(cameraPosition - vPlace);
    vec3 n = normalize(vNormal);
    float out_ = dot(n, v) < 0.0 ? -1.0 : 1.0;
    if (out_ > 0.0 ? uBack > 0.5 : uBack < 0.5) discard;
    vec3 m = n * out_;
    float c = clamp(dot(m, v), 0.0, 1.0);
    float h = vAge * uRise;
    // It dissolves in the dark water
    float top = mix(0.12, 1.0, smoothstep(0.0, 0.2 * uTall, vPlace.y));
    // Where a triangle is seen edge on, what varies over it can run far out of bounds
    float cooled = h * clamp(vWarp, 0.6, 1.4);
    vec3 colour = tint(cooled * uHue);

    // The way through the wall, longer at a slant, and longer still in the thick of a rib
    float slant = 1.0 / sqrt(1.0 - (1.0 - c * c) / 2.31);
    float edge = pow(1.0 - c, 2.6), rim = pow(1.0 - c, 7.0);
    float thick = (1.0 + 2.0 * clamp(vPush * 6.0, -0.3, 0.8)) * (slant + 2.2 * edge);

    // Mirrored lamps, on each face of the wall. Where the wall turns fast from pixel to pixel they are spread out.
    float glance = 0.05 + 0.95 * pow(1.0 - c, 5.0);
    vec3 r = reflect(-v, m);
    float bend = min(0.6, 1.1 * length(fwidth(m)));
    vec3 skin = hall(r, bend);
    vec3 under = hall(normalize(r + 0.35 * m), 0.12 + bend) * colour;
    vec3 through = hall(refract(-v, m, 0.72), 0.20 + bend) * colour;
    vec3 light = skin * min(glance * 1.3, 0.6) + under * 0.10 * (1.0 - glance) + through * (0.05 + 0.16 * edge);

    // Light carried inside the glass, strongest near the loops it comes from
    float side = 0.7 + 0.3 * dot(m.xz, normalize(vec2(-0.8, 0.35)));
    float carried = 0.70 + 0.50 * exp(-h / 2.2);
    vec3 deep = pow(colour, vec3(1.7));
    light += (deep * (0.052 * thick + 0.55 * edge * side) + mix(colour, vec3(1.0), 0.25) * 0.75 * rim) * carried * uDawn;

    // Heat
    float shimmer = 1.0 + 0.10 * sin(vPlace.x * 7.0 + vPlace.y * 4.0 + uTime * 2.1) * sin(vPlace.z * 9.0 - vPlace.y * 11.0 + uTime * 1.3);
    float hot = exp(-h / 0.16) * shimmer, warm = exp(-cooled / 0.62);
    light += (vec3(3.4, 1.25, 0.22) * hot + vec3(0.46, 0.105, 0.012) * warm) * (0.10 + 0.075 * thick + 0.6 * edge);

    // Seeds: a few small bubbles, drawn out along the glass, seen from close by
    vec2 cell = vec2(vOn.x / uCells * 6.2832, vOn.y * uRise);
    vec2 q = cell / vec2(0.10, 0.19), id = floor(q);
    float pixel = length(fwidth(vPlace));
    // Not in the one strip of the mesh where the count of cells starts again
    if (hash(id) > 0.90 && fwidth(vOn.x) < 1.2 * uCells * (length(dFdx(vPlace)) + length(dFdy(vPlace)))) {
      vec2 d = (fract(q) - 0.5 - 0.3 * (vec2(hash(id + 7.0), hash(id + 13.0)) - 0.5)) * vec2(0.10, 0.19) / vec2(1.0, 1.7);
      float size = 0.0045 + 0.010 * hash(id + 3.0) * hash(id + 5.0), far = length(d);
      float w = max(pixel, 1e-4);
      float ring = (1.0 - smoothstep(size, size + w, far)) * smoothstep(size * 0.45 - w, size, far);
      float gleam = 1.0 - smoothstep(size * 0.2, size * 0.2 + w, length(d - vec2(-0.35, 0.35) * size));
      light += (colour * 0.35 * ring + vec3(0.9, 0.95, 1.0) * 0.5 * gleam) * uDawn * (1.0 - smoothstep(0.004, 0.012, pixel));
    }

    // A wall lets most of what is behind it pass
    float pass = exp(-0.075 * thick - 0.9 * edge) * (1.0 - glance);
    gl_FragColor = vec4(light * top, mix(1.0, pass, top));
  }
`;

/** Loops read from a texture: x, z, how far pushed out, size; and in the second row, the cells before and after */
const RING = /* glsl */ `
  attribute vec2 corner;
  uniform sampler2D uRing;
  ${GROWTH}
  ivec2 beside(int i) { return ivec2(texelFetch(uRing, ivec2(i, 1), 0).xy + 0.5); }
  vec4 cell(int i) { return texelFetch(uRing, ivec2(i, 0), 0); }
`;

export const LOOP_VERTEX = /* glsl */ `${HEAD}
  ${RING}
  uniform float uWide, uMirror, uPixel;
  varying vec2 vAt;
  varying vec3 vSide, vEye;
  varying float vThin, vNear;
  void main() {
    int i = gl_InstanceID;
    ivec2 near = beside(i);
    int me = corner.x < 0.5 ? i : near.x;
    ivec2 around = beside(me);
    vec4 here = cell(me);
    vec2 a = cell(around.x).xy, b = cell(around.y).xy;
    vec3 p = (modelMatrix * vec4(here.x, lifted(here.xy, uLevel), here.y, 1.0)).xyz;
    vec3 t = normalize(mat3(modelMatrix) * vec3(a.x - b.x, lifted(a, uLevel) - lifted(b, uLevel), a.y - b.y));
    vec3 v = normalize(cameraPosition - p);
    vec3 side = normalize(cross(t, v));
    float wide = uWide * mix(0.7, 1.0, min(1.0, here.w));
    float least = 0.9 * distance(cameraPosition, p) / uPixel;
    vThin = min(1.0, wide / least);
    vSide = side; vEye = v;
    vNear = smoothstep(3.0, 7.0, wide / least);
    // Close by, there is clear glass round the hot thread
    wide *= 1.0 + 1.6 * vNear;
    p += side * corner.y * max(wide, least);
    vAt = vec2(float(me), corner.y);
    p.y *= uMirror;
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
  }
`;
/** The string itself, a thread of melted glass: white hot down its middle, orange where it turns away */
export const LOOP_FRAGMENT = /* glsl */ `${HEAD}
  uniform float uTime, uGain, uTurn;
  varying vec2 vAt;
  varying vec3 vSide, vEye;
  varying float vThin, vNear;
  ${HALL}
  void main() {
    float x = abs(vAt.y);
    float flicker = 0.92 + 0.08 * sin(vAt.x * 0.37 + uTime * 1.7) * sin(vAt.x * 0.11 - uTime * 2.3);
    float inner = min(1.0, x * (1.0 + 1.6 * vNear) * (1.0 + 0.5 * vNear));
    float z = sqrt(max(0.0, 1.0 - inner * inner));
    // Not equally hot everywhere
    float heat = 0.5 + 0.5 * sin(vAt.x * uTurn * 3.0 + uTime * 0.7) * sin(vAt.x * uTurn * 5.0 - uTime * 0.9 + 1.0);
    vec3 c = mix(vec3(1.1, 0.16, 0.01), mix(vec3(2.0, 0.85, 0.16), vec3(3.1, 2.1, 1.0), heat), smoothstep(0.25, 0.95, z)) * flicker;
    float a = 1.0 - smoothstep(1.0 - min(0.9, 1.5 * fwidth(x)), 1.0, x);
    c *= mix(1.0, smoothstep(0.0, 0.5, z), vNear);
    // The rod of glass: lit from within, brightest where it turns away, with the lamps in it
    vec3 n = normalize(vSide * vAt.y + vEye * sqrt(max(0.0, 1.0 - x * x)));
    vec3 rod = vec3(0.85, 0.25, 0.035) * (0.10 + 1.1 * pow(x, 6.0)) * (0.5 + heat) + hall(reflect(-vEye, n), 0.03) * (0.05 + 0.4 * pow(x, 4.0));
    c += rod * vNear;
    gl_FragColor = vec4(c * uGain * a * vThin, 1.0 - a * vThin * mix(1.0, 0.45, vNear));
  }
`;

/** Black marble, with a few pale veins: how much light it throws back */
const STONE = /* glsl */ `
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  float cloud(vec2 p) { return 0.5 * noise(p) + 0.25 * noise(p * 2.1 + 3.0) + 0.125 * noise(p * 4.3 + 7.0) + 0.07 * noise(p * 9.1); }
  float stone(vec2 p) {
    vec2 q = p + 0.9 * vec2(cloud(p * 0.9), cloud(p * 0.9 + 11.0));
    float a = abs(cloud(q * 1.1) - 0.47), b = abs(cloud(q * 2.3 + 5.0) - 0.47);
    float vein = 0.9 * exp(-a * 210.0) + 0.45 * exp(-b * 190.0);
    return 0.28 + 0.75 * cloud(p * 3.0) + vein * cloud(p * 1.3 + 20.0) * 1.8;
  }
`;

/**
 * Light from the loops on the floor. Every bit of a loop throws a ray outwards and one inwards, turned aside by the
 * slope of its waves as a lens would turn it. Where neighbouring rays close up, the floor is bright.
 */
export const CAUSTIC_VERTEX = /* glsl */ `${HEAD}
  ${RING}
  varying float vArea, vReach, vInner, vStrong;
  varying vec2 vPlace;
  vec2 way(int i, float size) {
    ivec2 a = beside(i), b = ivec2(beside(a.x).x, beside(a.y).y);
    vec4 p = cell(a.x), q = cell(a.y);
    vec2 along = p.xy - q.xy;
    float step_ = max(length(along), 1e-4);
    // The slope of the push, over a wider piece so that fine waves do not scatter everything
    float slope = (cell(b.x).z - cell(b.y).z) / (2.0 * step_);
    vec2 n = vec2(along.y, -along.x) / step_, t = along / step_;
    return normalize(n + t * slope * 1.1);
  }
  void main() {
    int i = gl_InstanceID;
    int next = beside(i).x;
    vec4 p = cell(i), q = cell(next);
    float size = p.w;
    float s = corner.y;
    float reach = s > 0.0 ? s * s * 2.9 * sqrt(size) : s * 1.35 * size;
    vec2 d = way(i, size), e = way(next, size);
    vec2 a = p.xy + reach * d, b = q.xy + reach * e;
    // How much wider the pencil of light is here than where it left. It may pass through nothing and turn over.
    vec2 mid = normalize(d + e);
    vec2 gap = b - a, gap0 = q.xy - p.xy;
    vArea = (gap.x * mid.y - gap.y * mid.x) / (abs(gap0.x * mid.y - gap0.y * mid.x) + 1e-5);
    vReach = abs(s);
    // Small loops stand in a crowd, and throw their light on less floor
    vStrong = min(2.6, pow(size, -0.6));
    vInner = s < 0.0 ? 1.0 : 0.0;
    vec2 at = corner.x < 0.5 ? a : b;
    vec4 place = modelMatrix * vec4(at.x, 0.004, at.y, 1.0);
    vPlace = place.xz;
    gl_Position = projectionMatrix * viewMatrix * place;
  }
`;
export const CAUSTIC_FRAGMENT = /* glsl */ `${HEAD}
  uniform float uGain;
  varying float vArea, vReach, vInner, vStrong;
  varying vec2 vPlace;
  ${STONE}
  void main() {
    float bright = pow(1.0 / (abs(vArea) + 0.09), 1.3);
    float fade = pow(max(0.0, 1.0 - vReach), 2.6);
    vec3 c = mix(vec3(1.0, 0.44, 0.12), vec3(1.0, 0.30, 0.05), vReach);
    gl_FragColor = vec4(c * bright * fade * vStrong * uGain * stone(vPlace) * mix(0.085, 0.11, vInner), 1.0);
  }
`;

export const FLOOR_VERTEX = /* glsl */ `
  varying vec3 vPlace;
  void main() { vec4 p = modelMatrix * vec4(position, 1.0); vPlace = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }
`;
/** Black polished stone. It mirrors the glass softly, more at a low angle, and less sharply the higher the thing it mirrors. */
export const FLOOR_FRAGMENT = /* glsl */ `${HEAD}
  uniform float uGlow, uTime;
  uniform vec2 uScreen;
  uniform sampler2D uMirrored;
  varying vec3 vPlace;
  ${STONE}
  void main() {
    vec3 v = normalize(cameraPosition - vPlace);
    float glance = 0.13 + 0.75 * pow(1.0 - v.y, 5.0);
    float grain = stone(vPlace.xz);
    vec2 at = gl_FragCoord.xy / uScreen;
    // Ripples run out from the stem, and shake what is mirrored
    float far = length(vPlace.xz);
    at += normalize(vPlace.xz + 1e-4) * vec2(1.0, 0.5) * sin(far * 9.0 - uTime * 1.5) * exp(-0.55 * far) * 0.006 * (1.0 - uGlow);
    // The polish is not perfect
    vec3 seen = vec3(0.0);
    float all = 0.0;
    vec2 wide = vec2(0.0045 * uScreen.y / uScreen.x, 0.0075);
    for (int i = -2; i <= 2; i++) for (int j = -2; j <= 2; j++) {
      vec2 f = vec2(i, j);
      float w = exp(-0.35 * dot(f, f));
      seen += textureLod(uMirrored, at + f * wide, 2.0).rgb * w;
      all += w;
    }
    seen /= all;
    float pool = exp(-dot(vPlace.xz, vPlace.xz) * 0.05);
    vec3 c = vec3(0.0052, 0.0021, 0.0008) * 1.7 * pool * (0.25 + 0.75 * uGlow) * grain;
    c += seen * glance * (0.75 + 0.35 * min(1.0, grain));
    // Far off, the stone is lost in the haze
    gl_FragColor = vec4(c * (1.0 - smoothstep(5.0, 15.0, length(vPlace.xz))), 1.0);
  }
`;

/** A faint haze behind everything, violet above, and over the floor warm and then blue */
export const HAZE_FRAGMENT = /* glsl */ `${HEAD}
  uniform float uHaze, uLevel;
  varying vec2 vScreen;
  void main() {
    vec2 p = vScreen - vec2(0.0, uLevel);
    float high = exp(-dot((p - vec2(0.05, 0.75)) * vec2(0.85, 1.25), (p - vec2(0.05, 0.75)) * vec2(0.85, 1.25)));
    float low = exp(-dot(p * vec2(0.75, 2.6), p * vec2(0.75, 2.6)));
    vec3 c = vec3(0.0070, 0.0052, 0.0230) * high + mix(vec3(0.0110, 0.0040, 0.0020), vec3(0.0030, 0.0060, 0.0150), smoothstep(0.35, 1.0, uHaze)) * low;
    gl_FragColor = vec4(c * uHaze, 1.0);
  }
`;

/** Where the glass enters the water: a line of light in its own colour, and ripples running out from it */
export const WAKE_VERTEX = /* glsl */ `${HEAD}
  ${RING}
  varying float vOut;
  varying vec2 vPlace;
  vec2 rim(int i) {
    ivec2 n = beside(i);
    vec2 a = cell(n.x).xy, b = cell(n.y).xy;
    vec2 along = normalize(a - b + 1e-6);
    return cell(i).xy + vec2(along.y, -along.x) * corner.y * 1.5;
  }
  void main() {
    int i = gl_InstanceID;
    vec2 at = rim(corner.x < 0.5 ? i : beside(i).x);
    vOut = corner.y;
    vec4 p = modelMatrix * vec4(at.x, 0.0, at.y, 1.0);
    p.y = 0.006;
    vPlace = p.xz;
    gl_Position = projectionMatrix * viewMatrix * p;
  }
`;
export const WAKE_FRAGMENT = /* glsl */ `${HEAD}
  uniform float uGain, uTime, uLevel, uHue;
  varying float vOut;
  varying vec2 vPlace;
  ${GLASS_COLOURS}
  ${STONE}
  void main() {
    vec3 c = tint(uLevel * uHue);
    float crest = pow(0.5 + 0.5 * cos(vOut * 34.0 - uTime * 1.5 + 1.5 * cloud(vPlace * 1.5)), 5.0);
    float fade = exp(-vOut * 3.4) * (1.0 - vOut);
    float line = exp(-vOut * 45.0);
    gl_FragColor = vec4(c * uGain * (0.5 * line + fade * (0.03 + 0.11 * crest)) * (0.6 + 0.4 * stone(vPlace)), 1.0);
  }
`;

/** The histories of points: thin straight lines that meet at a corner, along the axis of the glass */
export const LINES_VERTEX = /* glsl */ `${HEAD}
  attribute vec3 aFrom, aTo; // x, z and row
  attribute vec2 corner;
  uniform float uNow, uRise, uPixel;
  varying float vAge, vSide, vOut;
  ${GROWTH}
  vec3 at(vec3 p) { return (modelMatrix * vec4(p.x, lifted(p.xy, uLevel - (uNow - p.z) * uRise), p.y, 1.0)).xyz; }
  void main() {
    vec3 a = at(aFrom), b = at(aTo), p = mix(a, b, corner.x);
    vAge = uNow - mix(aFrom.z, aTo.z, corner.x);
    vec3 side = normalize(cross(b - a, cameraPosition - p));
    p += side * corner.y * 1.7 * distance(cameraPosition, p) / uPixel;
    vSide = corner.y;
    // The two that leave fade away at their ends
    vOut = aTo.x == 0.0 ? 0.0 : corner.x;
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
  }
`;
export const LINES_FRAGMENT = /* glsl */ `${HEAD}
  uniform float uGain;
  varying float vAge, vSide, vOut;
  void main() {
    if (vAge < 0.0) discard;
    float a = 1.0 - smoothstep(0.35, 1.0, abs(vSide));
    gl_FragColor = vec4(vec3(0.86, 0.94, 1.0) * a * uGain * (1.0 - smoothstep(0.7, 1.0, vOut)) * (1.1 + 1.6 * exp(-vAge * 0.12)), 1.0);
  }
`;

/** Dust in the warm air over the loops */
export const DUST_VERTEX = /* glsl */ `${HEAD}
  attribute vec4 aDust;
  uniform float uTime, uPixel, uWide;
  varying float vLight;
  void main() {
    float high = fract(aDust.y + uTime * 0.006 * (0.5 + aDust.w));
    vec3 p = vec3((aDust.x - 0.5) * uWide, high * 6.0, (aDust.z - 0.5) * 6.0);
    p.xz += 0.14 * vec2(sin(uTime * 0.21 + aDust.w * 40.0), cos(uTime * 0.17 + aDust.w * 70.0));
    vLight = (0.25 + 0.75 * exp(-high * 3.0)) * smoothstep(0.0, 0.08, high) * (1.0 - smoothstep(0.8, 1.0, high)) * (0.6 + 0.4 * sin(uTime * 0.9 + aDust.w * 90.0));
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
    gl_PointSize = clamp(uPixel * 0.012 * (0.5 + aDust.w) / gl_Position.w, 1.0, 5.0);
  }
`;
export const DUST_FRAGMENT = /* glsl */ `${HEAD}
  uniform float uGain;
  varying float vLight;
  void main() {
    float r = length(gl_PointCoord - 0.5) * 2.0;
    gl_FragColor = vec4(vec3(1.0, 0.62, 0.30) * (1.0 - smoothstep(0.2, 1.0, r)) * vLight * uGain * 0.32, 1.0);
  }
`;
