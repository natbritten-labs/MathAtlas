import { SHELLS, TIE } from '@/lib/lie-groups/ribbons';

const f = (x: number) => x.toFixed(4);

/** The courtyard: twelve walls round a floor, open to the sky. Lengths are in the globe's own units. */
export const PLACE = { floor: -2.9, wall: 12, height: 7.2, sides: 12 };

/** Where the sun stands: behind the far wall, to the left */
export const SUN = [-0.47, 0.74, -0.48] as const;

const NOISE = /* glsl */ `
  float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float noise(vec2 p) {
    vec2 i = floor(p), g = fract(p);
    g = g * g * (3.0 - 2.0 * g);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), g.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), g.x), g.y);
  }
  float cloud(vec2 p) { return noise(p) * 0.55 + noise(p * 2.03 + 7.1) * 0.28 + noise(p * 4.1 + 3.7) * 0.17; }
`;

/** The same turns as lib/lie-groups/ribbons.ts, for the graphics card */
const TURNS = /* glsl */ `
  uniform float uAngle;   // how far the globe has turned
  uniform vec3 uAxis;
  uniform vec3 uAside;
  uniform float uFree;    // 1 for the belt trick, 0 for ordinary winding
  uniform float uPass;    // how far the wound ribbon has been passed round the globe
  const float PI = 3.14159265;
  vec4 times(vec4 a, vec4 b) { return vec4(a.w * b.xyz + b.w * a.xyz + cross(a.xyz, b.xyz), a.w * b.w - dot(a.xyz, b.xyz)); }
  vec3 turned(vec4 q, vec3 v) { return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
  vec4 about(vec3 axis, float angle) { return vec4(axis * sin(angle * 0.5), cos(angle * 0.5)); }
  float reach(float r) {
    float x = clamp(log(r / ${f(SHELLS.inner)}) / ${f(Math.log(SHELLS.still / SHELLS.inner))}, 0.0, 1.0);
    return 1.0 - x * x * (3.0 - 2.0 * x);
  }
  vec4 shellTurn(float r) {
    float s = reach(r);
    float part = uAngle * 0.5 * mix(s, 1.0, uFree);
    float lean = PI * mix(uPass, 1.0 - s, uFree);
    return times(about(uAxis, part), about(cos(lean) * uAxis + sin(lean) * uAside, part));
  }
`;

/** Seen from the sun: how far to the first thing, and whether it is silk */
const SEEN = /* glsl */ `
  uniform sampler2D uShade;
  uniform mat4 uShadeView;
`;

/** Light that every solid thing shares: the sun, what stands in its way, and the sky */
const LIGHT = /* glsl */ `
  ${SEEN}
  const vec3 SUN = normalize(vec3(${SUN.map(f).join(', ')}));
  const vec3 SUNLIGHT = vec3(1.0, 0.79, 0.52);
  const vec3 SKY = vec3(0.20, 0.33, 0.40);
  const vec3 BOUNCE = vec3(0.34, 0.25, 0.17);
  vec3 ambient(vec3 n) { return mix(BOUNCE, SKY, 0.5 + 0.5 * n.y); }
  // Clear, or how much is hidden by silk and by solid things. The edge is softer further from what casts it.
  vec2 hidden(vec3 p, float bias, float soft) {
    vec3 s = (uShadeView * vec4(p, 1.0)).xyz * 0.5 + 0.5;
    if (s.x < 0.01 || s.x > 0.99 || s.y < 0.01 || s.y > 0.99) return vec2(0.0);
    float a = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2831853;
    vec2 sum = vec2(0.0);
    for (int i = 0; i < 14; i++) {
      float r = sqrt((float(i) + 0.5) / 14.0), t = a + float(i) * 2.3999632;
      vec4 c = texture2D(uShade, s.xy + r * soft * vec2(cos(t), sin(t)));
      float behind = step(c.r + bias, s.z);
      sum += behind * vec2(c.g, 1.0 - c.g);
    }
    return sum / 14.0;
  }
  // Silk lets some of the light through, and colours it
  vec3 sunAt(vec3 p, float bias, float soft) {
    vec2 h = hidden(p, bias, soft);
    return SUNLIGHT * (1.0 - h.x - h.y) + SUNLIGHT * vec3(0.52, 0.085, 0.06) * h.x;
  }
`;

const RIBBON_VERTEX = /* glsl */ `
  attribute vec2 aPlace;      // along the ribbon from the globe to the post, and −1 to 1 across it
  attribute vec4 aRibbon;     // bearing, number, how much of it is there, how strongly it is picked out
  uniform float uWidth;
  uniform float uEdge;        // 1 when the ribbons stand on edge, to wind like a spring
  uniform float uTime;
  uniform float uFlutter;
  uniform float uMirror;
  varying vec3 vWorld;
  varying vec3 vNormal;
  varying vec3 vAlong;
  varying vec2 vPlace;        // distance from the middle, and across
  varying vec2 vMarks;        // how much of it is there, how strongly it is picked out
  varying float vHalf;
  ${TURNS}
  float halfWidth(float r) {
    return uWidth * 0.5 * (0.5 + 0.5 * smoothstep(${f(SHELLS.rim)}, 1.5, r)) * (1.0 - 0.8 * smoothstep(3.3, ${f(SHELLS.post)}, r));
  }
  vec3 rest(float r, float v) {
    float t = max(0.0, (r - ${f(SHELLS.rim)}) / ${f(SHELLS.post - SHELLS.rim)});
    float rise = asin(${f(TIE)} * t * sqrt(t) / r);
    float c = cos(aRibbon.x), s = sin(aRibbon.x);
    vec3 out_ = vec3(cos(rise) * c, sin(rise), cos(rise) * s);
    vec3 level = vec3(-s, 0.0, c);
    vec3 above = cross(level, out_);
    float hold = smoothstep(${f(SHELLS.rim)}, 1.1, r) * (1.0 - smoothstep(3.3, ${f(SHELLS.post)}, r));
    float on = uEdge * hold * PI * 0.5;
    vec3 side = cos(on) * level + sin(on) * above;
    vec3 face = cross(side, out_);
    // A breath of air and a soft fold. Both stay inside the shell and leave the bearing alone, so ribbons still cannot meet.
    float wave = sin(r * 4.6 - uTime * 1.7 + aRibbon.y * 2.4) * 0.6 + sin(r * 7.9 - uTime * 2.3 + aRibbon.y * 4.1 + v) * 0.4;
    float fold = cos(v * 4.2 + r * 1.3 + aRibbon.y) * 0.07 * halfWidth(r) / 0.18;
    float off = hold * (1.0 - uEdge) * (wave * 0.03 * uFlutter + fold * 0.28);
    float a = v * halfWidth(r) / r;
    return r * normalize(out_ * cos(a) + side * sin(a) + face * off / r);
  }
  void main() {
    float r = ${f(SHELLS.rim)} * pow(${f(SHELLS.post / SHELLS.rim)}, aPlace.x);
    vec4 q = shellTurn(r);
    vec3 p = turned(q, rest(r, aPlace.y));
    vec3 along = turned(shellTurn(r + 0.004), rest(r + 0.004, aPlace.y)) - p;
    vec3 over = turned(q, rest(r, aPlace.y + 0.05) - rest(r, aPlace.y - 0.05));
    vAlong = normalize(along);
    vNormal = normalize(cross(over, along));
    vWorld = p;
    vPlace = vec2(r, aPlace.y);
    vMarks = aRibbon.zw;
    vHalf = halfWidth(r);
    if (uMirror > 0.5) p.y = 2.0 * ${f(PLACE.floor)} - p.y;
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
  }
`;

const HERE = /* glsl */ `
  // A ribbon comes from its post
  if (vPlace.x < mix(${f(SHELLS.post)}, ${f(SHELLS.rim)}, vMarks.x) || vMarks.x < 0.002) discard;
`;

const RIBBON_FRAGMENT = /* glsl */ `
  uniform float uPicked;     // 1 while some ribbon is picked out
  uniform float uMirror;
  varying vec3 vWorld;
  varying vec3 vNormal;
  varying vec3 vAlong;
  varying vec2 vPlace;
  varying vec2 vMarks;
  varying float vHalf;
  ${NOISE}
  ${LIGHT}
  void main() {
    ${HERE}
    vec3 view = normalize(cameraPosition - vWorld);
    if (uMirror > 0.5) view = normalize(vec3(cameraPosition.x, 2.0 * ${f(PLACE.floor)} - cameraPosition.y, cameraPosition.z) - vWorld);
    vec3 n = normalize(vNormal);
    float facing = dot(n, view);
    float front = step(0.0, facing);
    n *= front * 2.0 - 1.0;

    vec3 crimson = mix(vec3(0.60, 0.018, 0.050), vec3(0.015, 0.27, 0.34), vMarks.y);
    vec3 ivory = mix(vec3(0.74, 0.575, 0.36), vec3(0.90, 0.60, 0.16), vMarks.y);
    vec3 silk = mix(ivory, crimson, front);
    // Threads run along the ribbon. From far away they are too fine to see, and only the sheen is left.
    float across = vPlace.y * vHalf;
    float fine = 1.0 - smoothstep(0.25, 0.7, fwidth(across * 230.0));
    float thread = mix(0.5, noise(vec2(across * 230.0, vPlace.x * 5.0)), fine);
    float slub = noise(vec2(across * 34.0, vPlace.x * 1.6));
    silk *= 0.86 + 0.18 * thread + 0.12 * slub;
    // Small gold buds woven down the middle, and dots between them
    vec2 cell = vec2(log(vPlace.x) * 6.5, vPlace.y);
    vec2 q = vec2((fract(cell.x) - 0.5) / 6.5 * vPlace.x, across);
    float turn = atan(q.y, q.x);
    float bud = length(q) - 0.036 * (0.62 + 0.38 * cos(turn * 4.0));
    vec2 q2 = vec2((fract(cell.x + 0.5) - 0.5) / 6.5 * vPlace.x, abs(across) - vHalf * 0.55);
    bud = min(bud, length(q2) - 0.009);
    float bw = fwidth(across) + 1e-4;
    float woven = smoothstep(bw, -bw, bud) * smoothstep(0.95, 1.2, vPlace.x) * (1.0 - smoothstep(3.3, 3.6, vPlace.x));
    silk = mix(silk, mix(vec3(0.62, 0.30, 0.10), vec3(0.95, 0.60, 0.20), front), woven * 0.72);
    // A hem of gold thread
    float edge = (1.0 - abs(vPlace.y)) * vHalf;
    float w = fwidth(edge) + 1e-4;
    float hem = smoothstep(0.010 - w, 0.010 + w, edge) * (1.0 - smoothstep(0.019 - w, 0.019 + w, edge));
    silk = mix(silk, vec3(0.80, 0.50, 0.17), hem * 0.75);

    vec3 sun = sunAt(vWorld + n * 0.02, 0.004, 0.0022);
    float cosine = dot(n, SUN);
    vec3 lit = silk * sun * max(cosine, 0.0) * 1.55;
    // Lit from behind, the silk glows with the colours of both faces
    vec3 through = mix(vec3(0.92, 0.12, 0.055), vec3(0.10, 0.56, 0.42), vMarks.y) * mix(vec3(1.0, 0.86, 0.62), vec3(1.0), front);
    lit += through * sun * max(-cosine, 0.0) * 0.72;
    lit += silk * ambient(n) * 0.62;
    // Satin shines in a band across its threads
    vec3 h = normalize(SUN + view);
    float th = dot(normalize(vAlong), h);
    float satin = pow(sqrt(max(0.0, 1.0 - th * th)), 26.0) * pow(max(dot(n, h), 0.0), 3.0);
    vec3 shine = mix(silk, vec3(1.0, 0.86, 0.70), 0.30);
    lit += shine * sun * satin * 0.62 * (0.7 + 0.5 * slub) * step(0.0, cosine);
    float rim = pow(1.0 - min(abs(facing), 1.0), 3.0);
    lit += shine * SKY * rim * 0.55;
    // While one ribbon is picked out, the rest step back
    float back = uPicked * (1.0 - vMarks.y);
    float grey = dot(lit, vec3(0.3, 0.5, 0.2));
    lit = mix(lit, mix(vec3(grey), lit, 0.35) * vec3(0.52, 0.56, 0.58), back);
    gl_FragColor = vec4(lit, 1.0);
  }
`;

/** Seen from the sun: depth in red, silk in green */
const SHADE = (silk: boolean) => /* glsl */ `
  ${silk ? 'varying vec2 vPlace; varying vec2 vMarks;' : ''}
  void main() {
    ${silk ? HERE : ''}
    gl_FragColor = vec4(gl_FragCoord.z, ${silk ? '1.0' : '0.0'}, 0.0, 1.0);
  }
`;

const SOLID_VERTEX = /* glsl */ `
  varying vec3 vWorld;
  varying vec3 vNormal;
  varying vec3 vOwn;
  uniform float uMirror;
  void main() {
    mat4 m = modelMatrix;
    #ifdef USE_INSTANCING
      m = m * instanceMatrix;
    #endif
    vec4 p = m * vec4(position, 1.0);
    vOwn = position;
    vNormal = normalize(mat3(m) * normal);
    vWorld = p.xyz;
    if (uMirror > 0.5) p.y = 2.0 * ${f(PLACE.floor)} - p.y;
    gl_Position = projectionMatrix * viewMatrix * p;
  }
`;

const METAL = /* glsl */ `
  // Gold: it shows the bright yard below, the shaded walls, and the sky
  vec3 gold(vec3 n, vec3 view, vec3 sun, float rough) {
    vec3 r = reflect(-view, n);
    // Bright arches and dark wall between them, all the way round
    float round_ = r.x * r.x + r.z * r.z > 1e-6 ? atan(r.z, r.x) : 0.0;
    float arches = smoothstep(-0.25, 0.75, sin(round_ * 4.0 + 0.6)) * (0.55 + 0.45 * sin(round_ + 3.9));
    vec3 wall = mix(vec3(0.022, 0.030, 0.030), vec3(0.95, 0.72, 0.42), arches * smoothstep(0.34, 0.05, abs(r.y - 0.04)));
    vec3 yard = vec3(0.66, 0.48, 0.31) * (0.22 + 0.95 * smoothstep(-0.5, 0.9, sin(round_ * 3.0 + 1.1)));
    vec3 seen = mix(yard, wall, smoothstep(-0.36, -0.12, r.y));
    seen = mix(seen, vec3(0.42, 0.56, 0.62), smoothstep(0.32, 0.62, r.y));
    float s = max(dot(r, SUN), 0.0);
    vec3 tint = vec3(1.0, 0.68, 0.30);
    return tint * (seen * 0.95 + sun * (pow(s, rough) * 2.8 + 0.12 * max(dot(n, SUN), 0.0)));
  }
`;

const GLOBE_FRAGMENT = /* glsl */ `
  uniform float uMirror;
  varying vec3 vWorld;
  varying vec3 vNormal;
  varying vec3 vOwn;
  ${NOISE}
  ${LIGHT}
  ${METAL}
  void main() {
    vec3 n = normalize(vNormal);
    vec3 view = normalize(cameraPosition - vWorld);
    if (uMirror > 0.5) view = normalize(vec3(cameraPosition.x, 2.0 * ${f(PLACE.floor)} - cameraPosition.y, cameraPosition.z) - vWorld);
    vec3 d = normalize(vOwn);
    // Twelve gores of enamel between gold wires, each with a pointed leaf, and a gold belt that holds the ribbons
    float lon = atan(d.z, d.x), lat = asin(clamp(d.y, -1.0, 1.0));
    float gore = 6.2831853 / 12.0;
    float half_ = abs(mod(lon + gore * 0.5, gore) - gore * 0.5);      // from the middle of a ribbon's gore
    float seam = (gore * 0.5 - half_) * cos(lat);
    float al = abs(lat);
    float leafWidth = 0.200 * cos(lat) * sin(clamp((al - 0.16) / 1.12, 0.0, 1.0) * 3.14159) ;
    float leaf = leafWidth - half_ * cos(lat);
    float inner = leafWidth * 0.48 - half_ * cos(lat) - 0.012;
    float belt = 0.125 - al;
    float fw = max(fwidth(lat), 0.002);
    float wire = 0.0;
    #define WIRE(x, w) wire = max(wire, 1.0 - smoothstep((w) - fw, (w) + fw, abs(x)));
    WIRE(seam, 0.008)
    WIRE(leaf, 0.011)
    WIRE(inner, 0.006)
    WIRE(al - 0.155, 0.010)
    WIRE(al - 1.30, 0.014)
    float beltIn = smoothstep(-fw, fw, belt);
    float cap = smoothstep(1.30 - fw, 1.30 + fw, al);
    float metal = max(max(wire, beltIn), cap);
    vec3 deep = vec3(0.006, 0.050, 0.135), sea = vec3(0.010, 0.20, 0.235), cream = vec3(0.72, 0.60, 0.40);
    vec3 enamel = mix(deep, sea, smoothstep(-fw, fw, leaf));
    enamel = mix(enamel, cream, smoothstep(-fw, fw, inner) * 0.92);
    enamel *= 0.82 + 0.36 * noise(vec2(lon * 14.0, lat * 14.0));
    // One white star, so that a turn can be counted
    vec2 at = vec2(lon + gore * 3.5, lat - 0.62) * vec2(cos(lat), 1.0);
    float ring = length(at);
    float arm = cos(floor(0.5 + atan(at.x, at.y) * 8.0 / 6.2831853) * 6.2831853 / 8.0 - atan(at.x, at.y)) * ring;
    float star = 0.165 - mix(arm * 1.35, ring, 0.35);
    float plate = 0.245 - ring;
    enamel = mix(enamel, vec3(0.34, 0.012, 0.030), smoothstep(-fw, fw, plate));
    metal = mix(metal, 0.0, smoothstep(-fw, fw, plate));
    enamel = mix(enamel, vec3(0.95, 0.88, 0.74), smoothstep(-fw, fw, star));
    metal = max(metal, 1.0 - smoothstep(0.011 - fw, 0.011 + fw, abs(plate)));
    // Small beads along the belt
    float bead = length(vec2((mod(lon, gore / 6.0) - gore / 12.0), lat)) ;
    vec3 bump = n;
    if (beltIn > 0.5) bump = normalize(n + vec3(0.0, sign(lat) * 0.35 * smoothstep(0.03, 0.0, abs(bead - 0.034)), 0.0));

    vec3 sun = sunAt(vWorld + n * 0.03, 0.006, 0.0025);
    vec3 r = reflect(-view, n);
    float fres = 0.04 + 0.96 * pow(1.0 - max(dot(n, view), 0.0), 5.0);
    vec3 glass = enamel * (sun * max(dot(n, SUN), 0.0) * 1.35 + ambient(n) * 0.95);
    glass += sun * pow(max(dot(r, SUN), 0.0), 260.0) * 2.2;
    glass += fres * mix(vec3(0.30, 0.22, 0.14), vec3(0.32, 0.46, 0.54), smoothstep(-0.1, 0.5, r.y));
    gl_FragColor = vec4(mix(glass, gold(bump, view, sun, 60.0), metal), 1.0);
  }
`;

const POST_FRAGMENT = /* glsl */ `
  uniform float uMirror;
  varying vec3 vWorld;
  varying vec3 vNormal;
  varying vec3 vOwn;
  ${LIGHT}
  ${METAL}
  void main() {
    vec3 n = normalize(vNormal);
    vec3 view = normalize(cameraPosition - vWorld);
    if (uMirror > 0.5) view = normalize(vec3(cameraPosition.x, 2.0 * ${f(PLACE.floor)} - cameraPosition.y, cameraPosition.z) - vWorld);
    vec3 sun = sunAt(vWorld + n * 0.03, 0.006, 0.002);
    gl_FragColor = vec4(gold(n, view, sun, 34.0) * 0.86, 1.0);
  }
`;

/** What a wall looks like, and how much sun its screens let through */
const WALLS = /* glsl */ `
  const float SIDE = ${f(PLACE.wall * Math.tan(Math.PI / PLACE.sides))};
  // Below zero inside the pointed arch. x along the wall from its middle, y up from the floor.
  float arch(vec2 p) {
    p.x = abs(p.x);
    float d = p.y < 3.1 ? p.x - 2.25 : length(vec2(p.x + 0.55, p.y - 3.1)) - 2.8;
    return max(d, 0.85 - p.y);
  }
  // Distance to the bars of a pierced stone screen: overlapping eight-pointed stars
  float bars(vec2 p) {
    vec2 c = mod(p, 0.62) - 0.31;
    vec2 a = abs(c);
    float square = abs(max(a.x, a.y) - 0.205);
    float diamond = abs((a.x + a.y) * 0.70711 - 0.205);
    float join = min(max(abs(a.y - 0.0) , 0.205 * 1.414 - a.x), max(abs(a.x), 0.205 * 1.414 - a.y));
    return min(min(square, diamond), join);
  }
  float holes(vec2 p, float blur) {
    float frame = smoothstep(0.0, blur + 0.01, -arch(p) - 0.10);
    return frame * mix(smoothstep(0.022 - blur, 0.026 + blur, bars(p)), 0.70, smoothstep(0.02, 0.09, blur));
  }
  // The wall that a ray from inside meets: along it, up it, and how far away
  vec3 meet(vec3 p, vec3 dir) {
    float best = 1e4, along = 0.0;
    for (int i = 0; i < ${PLACE.sides}; i++) {
      float a = (float(i) + 0.5) * ${f((2 * Math.PI) / PLACE.sides)};
      vec2 n = vec2(cos(a), sin(a));
      float toward = dot(n, dir.xz);
      if (toward < 1e-4) continue;
      float t = (${f(PLACE.wall)} - dot(n, p.xz)) / toward;
      if (t < best) { best = t; along = dot(vec2(-n.y, n.x), p.xz + dir.xz * t); }
    }
    return vec3(along, p.y + dir.y * best - ${f(PLACE.floor)}, best);
  }
  // Sun over the wall and through its screens
  float past(vec3 p) {
    vec3 m = meet(p, SUN);
    float blur = m.z * 0.0045;
    return max(smoothstep(-0.05, 0.05, m.y - ${f(PLACE.height)}), holes(m.xy, blur));
  }
`;

const WALL_FRAGMENT = /* glsl */ `
  varying vec3 vWorld;
  varying vec3 vNormal;
  varying vec3 vOwn;
  varying vec2 vUvw;
  ${NOISE}
  ${LIGHT}
  ${WALLS}
  void main() {
    // Seen from outside, a wall is open
    if (dot(vNormal, cameraPosition - vWorld) < 0.0) discard;
    vec2 p = vUvw;
    float w = max(fwidth(p.y), fwidth(p.x)) * 0.8 + 1e-4;
    float a = arch(p);
    float grain = cloud(p * 1.6 + floor(vWorld.x));
    vec3 stone = vec3(0.60, 0.66, 0.66) * (0.80 + 0.32 * grain);
    vec3 shadeLight = mix(vec3(0.085, 0.085, 0.070), vec3(0.030, 0.062, 0.074), smoothstep(0.0, 4.5, p.y));
    vec3 c = stone * shadeLight;
    // Mouldings round the arch and a frieze above it
    float band = smoothstep(w, -w, abs(a - 0.16) - 0.035) + smoothstep(w, -w, abs(a - 0.34) - 0.014);
    c = mix(c, vec3(0.30, 0.17, 0.055) * (0.30 + 0.5 * smoothstep(5.0, 0.0, p.y)), clamp(band, 0.0, 1.0) * 0.85);
    c *= 1.0 - 0.45 * smoothstep(0.30, 0.0, a) * step(0.0, a);
    c *= mix(1.0, 0.55, smoothstep(${f(PLACE.wall * Math.tan(Math.PI / PLACE.sides) - 0.5)}, SIDE, abs(p.x)));
    // Beyond the screen: a garden in full sun, brightest near the ground
    float tree = cloud(p * vec2(0.55, 0.42) + vec2(floor(vWorld.z * 0.2) * 5.0, 0.0));
    float leaves = noise(p * 7.0) * 0.5 + noise(p * 15.0) * 0.5;
    vec3 garden = mix(vec3(1.05, 0.66, 0.27), vec3(0.24, 0.40, 0.33), smoothstep(1.0, 4.0, p.y));
    garden *= 1.0 - 0.45 * smoothstep(0.46, 0.60, tree + (leaves - 0.5) * 0.22);
    garden *= mix(1.0, 0.16, smoothstep(1.6, 5.0, p.y));
    float open = smoothstep(w, -w, a + 0.10);
    float bar = 1.0 - smoothstep(0.024 - w, 0.024 + w, bars(p));
    vec3 screen = mix(garden * 0.95, stone * shadeLight * 0.62, clamp(bar, 0.0, 1.0));
    c = mix(c, screen, open);
    gl_FragColor = vec4(c, 1.0);
  }
`;

const WALL_VERTEX = /* glsl */ `
  attribute vec2 aWall;
  varying vec3 vWorld;
  varying vec3 vNormal;
  varying vec3 vOwn;
  varying vec2 vUvw;
  void main() {
    vWorld = position; vNormal = normal; vOwn = position; vUvw = aWall;
    gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
  }
`;

const COLUMN_FRAGMENT = /* glsl */ `
  varying vec3 vWorld;
  varying vec3 vNormal;
  varying vec3 vOwn;
  ${NOISE}
  void main() {
    if (dot(normalize(vWorld.xz), cameraPosition.xz) > 6.0) discard; // never between the eye and the ribbons
    vec3 n = normalize(vNormal);
    vec3 view = normalize(cameraPosition - vWorld);
    float y = vWorld.y - ${f(PLACE.floor)};
    float a = atan(vOwn.z, vOwn.x);
    float flute = 0.80 + 0.20 * sqrt(abs(sin(a * 8.0)));
    vec3 stone = vec3(0.62, 0.66, 0.65) * (0.82 + 0.3 * cloud(vec2(a * 0.7, y * 0.9))) * flute;
    // The garden shines round the edges from behind, and the sunlit floor from below
    float rim = pow(1.0 - max(dot(n, view), 0.0), 2.5);
    vec3 light = mix(vec3(0.11, 0.095, 0.070), vec3(0.030, 0.060, 0.070), smoothstep(0.0, 4.5, y));
    light += vec3(0.40, 0.30, 0.12) * rim * smoothstep(5.0, 0.5, y) * 0.8;
    gl_FragColor = vec4(stone * light, 1.0);
  }
`;

const FLOOR_FRAGMENT = /* glsl */ `
  varying vec3 vWorld;
  varying vec3 vNormal;
  varying vec3 vOwn;
  ${NOISE}
  ${LIGHT}
  ${WALLS}
  float inlay(vec2 p, float w, out float line) {
    // Twenty-four equal circles through a ring of centres. A stone is dark where an odd number of circles cover it.
    float side = 1.0;
    line = 1.0;
    for (int i = 0; i < 24; i++) {
      float a = float(i) * 0.2617994;
      float d = length(p - 2.35 * vec2(cos(a), sin(a))) - 2.05;
      side *= clamp(d / w, -1.0, 1.0);
      line = min(line, abs(d));
    }
    return 0.5 - 0.5 * side;
  }
  void main() {
    vec2 p = vWorld.xz;
    float r = length(p);
    float w = length(fwidth(p)) * 0.6 + 1e-4;
    float line;
    float dark = inlay(p, w, line);
    float inside = smoothstep(w, -w, r - 4.40);
    float vein = cloud(p * 1.3 + 3.0 * cloud(p * 0.6));
    float crack = 1.0 - smoothstep(0.0, 0.05, abs(cloud(p * 0.9 + 11.0) - 0.5));
    vec3 white = vec3(0.72, 0.665, 0.585) * (0.88 + 0.22 * vein) * (1.0 - 0.05 * crack);
    vec3 green = vec3(0.115, 0.225, 0.205) * (0.75 + 0.55 * vein);
    vec3 red = vec3(0.36, 0.125, 0.085) * (0.75 + 0.5 * vein);
    vec3 c = mix(white, green, dark * inside);
    float brass = inside * smoothstep(w, -w, line - 0.011);
    // Two borders, then paving in rings
    float a = atan(p.y, p.x);
    float ringed = smoothstep(w, -w, abs(r - 4.66) - 0.17);
    float tooth = smoothstep(-w, w, abs(fract(a * 48.0 / 6.2831853) - 0.5) * (6.2831853 * r / 48.0) - (4.83 - r) * 0.9);
    c = mix(c, mix(red, white, tooth), ringed);
    brass = max(brass, smoothstep(w, -w, abs(abs(r - 4.66) - 0.20) - 0.013));
    float course = fract((r - 4.9) / 1.35);
    float joints = r > 4.9 ? min(min(course, 1.0 - course) * 1.35, abs(fract(a * 24.0 / 6.2831853 + 0.5 * mod(floor((r - 4.9) / 1.35), 2.0)) - 0.5) * 6.2831853 * r / 24.0) : 1.0;
    c *= 1.0 - 0.42 * smoothstep(w, -w, joints - 0.010);
    if (r > 4.9) c *= 0.90 + 0.18 * hash(floor(vec2((r - 4.9) / 1.35, a * 24.0 / 6.2831853 + 0.5 * mod(floor((r - 4.9) / 1.35), 2.0) + 0.5)));

    vec3 view = normalize(cameraPosition - vWorld);
    float open = past(vWorld);
    vec3 sun = sunAt(vWorld, 0.004, 0.0085) * open;
    vec3 lit = c * (sun * SUN.y * 1.62 + SKY * vec3(0.50, 0.62, 0.68) * (0.55 + 0.45 * smoothstep(11.5, 5.0, r)));
    lit = mix(lit, vec3(0.9, 0.55, 0.2) * (sun * 0.55 + 0.10), brass * 0.8);
    // Polished: the walls and their screens show in it
    float fres = 0.085 + 0.75 * pow(1.0 - max(view.y, 0.0), 5.0);
    vec3 m = meet(vWorld, reflect(-view, vec3(0.0, 1.0, 0.0)));
    float glow = holes(m.xy, 0.05) * smoothstep(5.0, 0.8, m.y) * step(m.y, ${f(PLACE.height)});
    lit += fres * vec3(0.50, 0.42, 0.18) * glow;
    // What is left clear shows the ribbons' own reflection, drawn below the floor
    gl_FragColor = vec4(lit, 1.0 - fres * 1.3);
  }
`;

const DUST_VERTEX = /* glsl */ `
  attribute vec4 aMote;
  uniform float uTime;
  uniform float uScale;
  varying float vLight;
  ${SEEN}
  void main() {
    vec3 p = position;
    float t = uTime * 0.05;
    p += vec3(sin(t * aMote.x * 3.0 + aMote.w), sin(t * aMote.y * 2.0 + aMote.z), cos(t * aMote.z * 3.0 + aMote.x)) * 0.5;
    vec4 s = uShadeView * vec4(p, 1.0);
    vec3 at = s.xyz * 0.5 + 0.5;
    float clear = step(at.z, texture2D(uShade, at.xy).r + 0.002);
    vec4 e = viewMatrix * vec4(p, 1.0);
    vLight = clear * (0.35 + 0.65 * sin(uTime * aMote.y + aMote.w * 6.0)) * smoothstep(2.0, 4.0, -e.z);
    gl_PointSize = uScale * (0.010 + 0.012 * fract(aMote.w)) / -e.z;
    gl_Position = projectionMatrix * e;
  }
`;
const DUST_FRAGMENT = /* glsl */ `
  varying float vLight;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    gl_FragColor = vec4(vec3(1.0, 0.82, 0.55) * 0.75, max(0.0, vLight) * smoothstep(1.0, 0.2, d));
  }
`;

export const SHADERS = {
  ribbon: { vertexShader: RIBBON_VERTEX, fragmentShader: RIBBON_FRAGMENT },
  ribbonShade: { vertexShader: RIBBON_VERTEX, fragmentShader: SHADE(true) },
  globe: { vertexShader: SOLID_VERTEX, fragmentShader: GLOBE_FRAGMENT },
  post: { vertexShader: SOLID_VERTEX, fragmentShader: POST_FRAGMENT },
  solidShade: { vertexShader: SOLID_VERTEX, fragmentShader: SHADE(false) },
  wall: { vertexShader: WALL_VERTEX, fragmentShader: WALL_FRAGMENT },
  column: { vertexShader: SOLID_VERTEX, fragmentShader: COLUMN_FRAGMENT },
  floor: { vertexShader: SOLID_VERTEX, fragmentShader: FLOOR_FRAGMENT },
  dust: { vertexShader: DUST_VERTEX, fragmentShader: DUST_FRAGMENT },
};
