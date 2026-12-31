export const FILL_VERTEX = /* glsl */ `
  varying vec2 vPage;
  void main() { vPage = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

/** One level of the block: two smooth fields that pass a whole number at each vein, how strong the veins are, and how milky the stone is */
export const VEIN_FRAGMENT = /* glsl */ `
  uniform float uLevel;
  varying vec2 vPage;
  vec3 hash(vec3 p) {
    p = fract(p * vec3(0.1031, 0.1030, 0.0973));
    p += dot(p, p.yxz + 33.33);
    return fract((p.xxy + p.yxx) * p.zyx) * 2.0 - 1.0;
  }
  float noise(vec3 p) {
    vec3 i = floor(p), f = fract(p), u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
    #define G(o) dot(hash(i + o + 50.0), f - o)
    return mix(
      mix(mix(G(vec3(0,0,0)), G(vec3(1,0,0)), u.x), mix(G(vec3(0,1,0)), G(vec3(1,1,0)), u.x), u.y),
      mix(mix(G(vec3(0,0,1)), G(vec3(1,0,1)), u.x), mix(G(vec3(0,1,1)), G(vec3(1,1,1)), u.x), u.y), u.z);
  }
  float cloud(vec3 p) { return noise(p) + 0.5 * noise(p * 2.03 + 7.1) + 0.25 * noise(p * 4.1 + 3.7) + 0.12 * noise(p * 8.3 + 1.9); }
  void main() {
    vec3 p = (vec3(vPage, uLevel) * 2.0 - 1.0) * 1.08;
    // The beds of the stone lie on a slant
    p = vec3(0.80 * p.x + 0.60 * p.y, -0.56 * p.x + 0.75 * p.y + 0.35 * p.z, 0.21 * p.x - 0.28 * p.y + 0.94 * p.z);
    vec3 bend = vec3(cloud(p * 1.1 + 11.0), cloud(p * 1.1 + 23.0), cloud(p * 1.1 + 37.0));
    // Counting the beds, rather than drawing level lines of noise, gives veins that run right through the block
    float broad = 1.45 * p.y + 0.25 * p.x + 0.95 * bend.x + 0.30 * cloud(p * 2.7 + 5.0);
    float fine = 2.1 * (0.55 * p.y + 0.8 * p.x) + 1.3 * bend.y + 0.35 * cloud(p * 3.4 + 61.0);
    gl_FragColor = vec4(broad, fine, cloud(p * 1.5 + 81.0), cloud(p * vec3(1.3, 3.2, 1.3) + 1.2 * bend + 97.0));
  }
`;

export const STONE_VERTEX = /* glsl */ `
  attribute float aPart;
  attribute vec4 iPlace; // x, y, z, and 1 for a cone
  attribute vec4 iCut;   // middle height, half thickness, height that sets the radius, open
  attribute vec4 iState; // curved, bevel, lit
  attribute vec4 iNear;
  attribute vec4 iTurn;  // lean, bank, turned over
  uniform float uMirror;
  varying vec3 vWorld;
  varying vec3 vNormal2;
  varying vec3 vLocal;
  varying vec2 vRadii;
  varying float vPolish;
  varying float vBevel;
  flat varying vec4 vCut;
  flat varying vec4 vState;
  flat varying vec4 vNear;
  flat varying float vCone;
  flat varying mat3 vTurn;
  flat varying float vOver;
  flat varying vec2 vHome;

  // The hole is open·|h| wide, and the edge keeps π(outer² − inner²) at π(1 − h²)
  vec2 radii(float h) {
    if (iPlace.w > 0.5) return vec2(0.0, abs(h));
    float inner = iCut.w * abs(h);
    return vec2(inner, sqrt(max(0.0, 1.0 - h * h + inner * inner)));
  }
  float setsRadius(float h) { return mix(iCut.z, h, iState.x); }

  void main() {
    float lo = iCut.x - iCut.y, hi = iCut.x + iCut.y;
    float u = position.z;
    vec2 middle = radii(setsRadius(iCut.x));
    float e = iState.y * min(min(0.011, 0.16 * iCut.y), 0.25 * (middle.y - middle.x));
    float hole = middle.x > 2.0 * e ? e : 0.0;
    bool up = aPart == 1.0 || aPart == 4.0 || aPart == 6.0;
    float face = up ? hi : lo;
    float side = up ? 1.0 : -1.0;
    vec2 atFace = radii(setsRadius(face));
    vec2 atWall = radii(setsRadius(face - side * e));
    float h = face, r = 0.0;
    vec2 n = vec2(0.0, side);
    if (aPart == 0.0) {
      // Even steps in latitude, so that the pole is as smooth as the equator
      float s = sin(mix(asin(clamp(lo, -1.0, 1.0)), asin(clamp(hi, -1.0, 1.0)), u));
      h = clamp(s, lo + e, hi - e);
      float q = setsRadius(h);
      r = radii(q).y;
      n = iPlace.w > 0.5 ? normalize(vec2(1.0, -sign(iCut.x))) : normalize(vec2(max(r, 1e-4), iState.x * q * (1.0 - iCut.w * iCut.w)));
    } else if (aPart == 2.0) {
      h = mix(lo + hole, hi - hole, u);
      r = radii(setsRadius(h)).x;
      n = normalize(vec2(-1.0, iState.x * iCut.w * sign(iCut.x)));
    } else if (aPart == 1.0 || aPart == 3.0) {
      r = mix(atFace.x + hole, max(atFace.y - e, atFace.x + hole), u);
    } else if (aPart < 6.0) {
      h = mix(face - side * e, face, u);
      r = mix(atWall.y, max(atFace.y - e, 0.0), u);
      n = normalize(vec2(1.0, side));
    } else {
      h = mix(face - side * hole, face, u);
      r = mix(atWall.x, atFace.x + hole, u);
      n = normalize(vec2(-1.0, side));
    }
    vPolish = (aPart == 1.0 || aPart == 3.0) ? 1.0 : 0.0;
    vBevel = aPart > 3.5 ? 1.0 : 0.0;
    vLocal = vec3(position.x * r, h, position.y * r);
    vNormal2 = vec3(position.x * n.x, n.y, position.y * n.x);
    vRadii = radii(setsRadius(h));
    vCut = iCut; vState = iState; vNear = iNear; vCone = iPlace.w;
    // In a closed joint the side runs on a hair's breadth, and the faces that touch are left out
    bool shutUp = iState.x > 0.99 && iNear.x < 1e-4, shutDown = iState.x > 0.99 && iNear.y < 1e-4;
    if (aPart == 0.0 || aPart == 2.0) h += u > 0.999 && shutUp ? 0.0012 : u < 0.001 && shutDown ? -0.0012 : 0.0;
    vec2 a = sin(iTurn.xy), b = cos(iTurn.xy);
    vTurn = mat3(b.y, a.y, 0.0, -a.y, b.y, 0.0, 0.0, 0.0, 1.0) * mat3(1.0, 0.0, 0.0, 0.0, b.x, a.x, 0.0, -a.x, b.x);
    vOver = iTurn.z;
    vHome = iPlace.xz;
    vWorld = iPlace.xyz + vTurn * vec3(vLocal.x, h - iCut.x, vLocal.z);
    gl_Position = projectionMatrix * viewMatrix * vec4(vWorld.x, vWorld.y * uMirror, vWorld.z, 1.0);
    if (aPart != 0.0 && aPart != 2.0 && (up ? shutUp : shutDown)) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  }
`;

const LIGHTS = /* glsl */ `
  uniform vec3 uKey;      // towards the high window
  uniform vec3 uLamp;     // towards the warm lamp behind the stone
  uniform vec4 uColumn[2]; // x, radius, bottom, top
  uniform vec2 uDepth;     // z of each
  uniform float uDawn;
  const vec3 KEY = vec3(0.90, 0.975, 1.06);
  const vec3 SKY = vec3(0.17, 0.27, 0.36);
  const vec3 HONEY = vec3(1.0, 0.69, 0.29);
  /** How much of the light from that way gets past a column of slices. "own" is 1 for the stone of that column itself. */
  float past(vec3 p, vec3 way, vec4 c, float z, float own) {
    if (c.y <= 0.0) return 1.0;
    vec2 d = vec2(c.x, z) - p.xz, w = normalize(way.xz);
    float along = dot(d, w);
    // A column does not count as its own shade: the angle to the light does that
    if (along < 0.0 || own >= 1.0) return 1.0;
    float off = length(d - w * along);
    float y = p.y + way.y / length(way.xz) * along;
    float wide = 0.25 + 0.35 * along;
    float middle = 0.5 * (c.z + c.w), half2 = 0.5 * (c.w - c.z);
    return 1.0 - (1.0 - own) * (1.0 - smoothstep(c.y - wide, c.y + wide, off)) * (1.0 - smoothstep(half2 - wide, half2 + wide, abs(y - middle)));
  }
  /** The shaft of light from a high window: how bright it is at a place, with the shadows of two glazing bars */
  float shaft(vec3 p) {
    vec3 u = normalize(cross(uKey, vec3(0.0, 0.0, 1.0))), v = cross(uKey, u);
    vec3 d = p - vec3(0.0, 1.0, 0.0);
    vec2 q = vec2(dot(d, u), dot(d, v));
    float bars = 1.0 - 0.45 * (1.0 - smoothstep(0.03, 0.11, abs(abs(q.x) - 0.62)));
    return smoothstep(1.72, 1.52, abs(q.x)) * smoothstep(2.0, 1.6, abs(q.y)) * bars;
  }
`;

export const STONE_FRAGMENT = /* glsl */ `
  precision highp sampler3D;
  uniform sampler3D uVeins;
  uniform float uPixel;
  uniform float uMirror;
  varying vec3 vWorld;
  varying vec3 vNormal2;
  varying vec3 vLocal;
  varying vec2 vRadii;
  varying float vPolish;
  varying float vBevel;
  flat varying vec4 vCut;
  flat varying vec4 vState;
  flat varying vec4 vNear;
  flat varying float vCone;
  flat varying mat3 vTurn;
  flat varying float vOver;
  flat varying vec2 vHome;
  /** Whether this slice is part of that column, judged by where its middle is */
  float belongs(vec4 c, float z) { return 1.0 - smoothstep(0.6, 1.1, distance(vHome, vec2(c.x, z))); }
  ${LIGHTS}

  /** The place in the uncut block. The stone of a disc is spread over its ring so that every patch keeps its area. */
  vec3 inBlock(vec3 p) {
    float r = length(p.xz);
    float from = sqrt(max(0.0, r * r - vRadii.x * vRadii.x));
    float to = mix(from, r, smoothstep(0.0, 1.0, vCut.w));
    return vec3(p.xz * (to / max(r, 1e-4)), p.y).xzy;
  }
  vec4 fields(vec3 p) {
    vec3 at = inBlock(p);
    vec4 own = texture(uVeins, at / 2.16 + 0.5);
    // A slice that turns over takes on the veins of the place it goes to, so that they meet those of its neighbours there
    return vOver > 0.0 ? mix(own, texture(uVeins, at * vec3(-1.0, -1.0, 1.0) / 2.16 + 0.5), vOver) : own;
  }

  float toVein(float f) { return abs(fract(f) - 0.5); }

  /** How much stone lies between p and the open air, that way */
  float through(vec3 p, vec3 way) {
    float a = max(dot(way.xz, way.xz), 1e-4), b = dot(p.xz, way.xz), r2 = dot(p.xz, p.xz);
    float wall = max(0.0, (-b + sqrt(max(0.0, b * b - a * (r2 - vRadii.y * vRadii.y)))) / a);
    float up = max(abs(way.y), 1e-3);
    float y = p.y - vCut.x;
    float face = max(0.0, (way.y > 0.0 ? vCut.y - y : vCut.y + y) / up);
    float gap = way.y > 0.0 ? vNear.x : vNear.y;
    float fill = 2.0 * vCut.y / (2.0 * vCut.y + gap);
    float rest = max(0.0, min(wall, (way.y > 0.0 ? 1.0 - p.y : 1.0 + p.y) / up) - face) * fill * sqrt(fill);
    float path = min(wall, face) + rest;
    // Light that crosses the hole meets no stone there
    float inside = b * b - a * (r2 - vRadii.x * vRadii.x);
    if (b < 0.0 && inside > 0.0) path = max(0.02, path - 2.0 * sqrt(inside) / a * min(1.0, path / max(wall, 1e-3)));
    return path;
  }
  /** Is the way out open, or does the neighbouring slice cover it? */
  float open(vec3 p, vec3 way, float soft) {
    float gap = way.y > 0.0 ? vNear.x : vNear.y;
    float edge = way.y > 0.0 ? vNear.z : vNear.w;
    float r = length(p.xz + way.xz / max(abs(way.y), 0.05) * gap);
    return smoothstep(edge - soft, edge + soft, r);
  }
  /** What a polished face sees: a tall window with bars on the left, a warm lamp behind, and a cool dark hall */
  vec3 hall(vec3 r) {
    float round = atan(r.x, -r.z);
    float high = r.y / max(length(r.xz), 1e-3);
    vec3 c = SKY * (0.05 + 0.13 * smoothstep(-0.1, 1.0, r.y));
    float across = (round + 0.17) / 0.2;
    float pane = smoothstep(1.0, 0.86, abs(across)) * smoothstep(0.12, 0.2, high) * smoothstep(1.9, 1.6, high);
    float bars = smoothstep(0.03, 0.07, abs(fract(across * 1.5) - 0.5)) * smoothstep(0.02, 0.05, abs(fract(high * 2.2) - 0.5));
    c += vec3(0.95, 1.0, 1.08) * pane * mix(0.35, 1.0, bars);
    float lamp = smoothstep(0.55, 0.0, abs(round - 0.95)) * smoothstep(0.9, 0.1, abs(high - 0.45));
    return c + HONEY * lamp * 0.55;
  }

  void main() {
    vec3 n = normalize(vNormal2);
    // Slices that are thin and rest on each other are seen as one round body, not as so many walls and ledges
    float gapHere = vPolish < 0.5 ? min(vNear.x, vNear.y) : n.y > 0.0 ? vNear.x : vNear.y;
    float closed = (1.0 - smoothstep(0.004, 0.02, gapHere)) * step(vCone, 0.5);
    float fine = closed * (1.0 - smoothstep(0.03, 0.085, vCut.y));
    vec2 out2 = vLocal.xz / max(length(vLocal.xz), 1e-4);
    bool inner = vRadii.x > 0.0 && length(vLocal.xz) < 0.5 * (vRadii.x + vRadii.y);
    vec2 slope = inner ? vec2(-1.0, sign(vCut.x)) : vec2(vRadii.y, vCut.x * (1.0 - vCut.w * vCut.w));
    n = normalize(mix(n, normalize(vec3(out2.x * slope.x, slope.y, out2.y * slope.x)), 0.82 * fine));
    float polish = vPolish * (1.0 - fine);
    // The reflection shows the stone as seen from as far below the floor as the eye is above it
    vec3 sight = cameraPosition * vec3(1.0, uMirror, 1.0) - vWorld;
    // From here on, directions are those of the slice itself, which may be turned
    vec3 eye = normalize(sight) * vTurn;
    vec3 key = uKey * vTurn, lamp = uLamp * vTurn;
    float facing = clamp(dot(n, eye), 0.0, 1.0);
    float pixel = uPixel * length(sight);

    // The veins at the surface: hairlines with a soft stain round them
    vec4 f = fields(vLocal);
    float strong = smoothstep(-0.30, 0.45, f.z);
    float d1 = toVein(f.x), d2 = toVein(f.y);
    float w1 = 0.0025 + 0.012 * strong * strong, w2 = 0.002 + 0.005 * strong;
    float s1 = max(fwidth(f.x), 1e-5), s2 = max(fwidth(f.y), 1e-5);
    float line = (1.0 - smoothstep(w1 - s1, w1 + 1.6 * s1, d1)) * mix(0.3, 1.0, strong) * min(1.0, 3.0 * w1 / s1);
    float hair = (1.0 - smoothstep(w2 - s2, w2 + 1.6 * s2, d2)) * smoothstep(-0.25, 0.35, f.z + 0.4 * f.w) * min(1.0, 3.0 * w2 / s2);
    // A third set, finer still, crosses the others
    float f3 = 1.7 * f.x - 1.3 * f.y + 2.2 * f.w, s3 = max(fwidth(f3), 1e-5);
    float gold = (1.0 - smoothstep(0.012 - s3, 0.012 + 1.6 * s3, toVein(f3))) * smoothstep(0.0, 0.4, f.w - 0.5 * f.z) * min(1.0, 0.036 / s3);
    float stain = exp(-d1 * 15.0) * strong;
    float milk = smoothstep(-0.55, 0.6, f.w);
    // Crystals, seen from near by
    milk = clamp(milk + 0.55 * texture(uVeins, vLocal * 3.7).w * (1.0 - smoothstep(0.004, 0.02, pixel)), 0.0, 1.0);
    vec3 pale = mix(vec3(0.735, 0.735, 0.70), vec3(0.95, 0.945, 0.915), milk);
    if (vCone > 0.5) pale *= vec3(0.86, 0.60, 0.36);
    pale = mix(pale, pale * vec3(0.74, 0.71, 0.58), 0.7 * stain);
    vec3 thread = mix(vec3(0.17, 0.19, 0.165), vec3(0.23, 0.155, 0.10), smoothstep(-0.25, 0.3, f.w));
    pale = mix(pale, vec3(0.50, 0.31, 0.10), 0.6 * gold);
    pale = mix(pale, vec3(0.25, 0.28, 0.25), 0.5 * hair);
    pale = mix(pale, thread, 0.85 * line);

    // Light on the surface
    float turned = dot(n, key);
    float lit = pow(clamp((turned + 0.10) / 1.10, 0.0, 1.0), 1.5);
    float crowd = 1.0;
    if (polish > 0.5) {
      float gap = n.y > 0.0 ? vNear.x : vNear.y;
      float cover = max(0.0, (n.y > 0.0 ? vNear.z : vNear.w) - length(vLocal.xz));
      crowd = 1.0 - 0.96 * cover / sqrt(cover * cover + 1.7 * gap * gap + 1e-6);
      lit = max(turned, 0.0) * open(vLocal, key, 0.03 + 0.35 * gap);
    } else {
      // The hole is dark lower down, and slices that stick out shade the one beneath
      float ledge = max(0.0, vNear.z - vRadii.y), below = max(0.0, vCut.x + vCut.y - vLocal.y) + vNear.x + 0.01;
      crowd = 1.0 - 0.7 * (1.0 - 0.8 * fine) * ledge / (ledge + below + 1e-4) * step(0.0, dot(n.xz, vLocal.xz));
      if (inner) crowd = (0.30 + 0.70 * smoothstep(0.0, 1.0, abs(vLocal.y)));
    }
    float free = past(vWorld, uKey, uColumn[0], uDepth.x, belongs(uColumn[0], uDepth.x)) * past(vWorld, uKey, uColumn[1], uDepth.y, belongs(uColumn[1], uDepth.y));
    lit *= mix(0.22, 1.0, free);
    float sky = 0.5 + 0.5 * (vTurn * n).y;
    vec3 c = pale * (KEY * lit * 0.98 + SKY * (0.05 + 0.17 * sky) * crowd);

    // Light inside the stone, gathered along the line of sight from the lamp behind and from the window
    const vec3 LOSS = vec3(1.55, 1.90, 3.5);
    vec3 into = normalize(refract(-eye, n, 1.0 / 1.5));
    float deep = min(through(vLocal - n * 0.001, into), 1.1);
    vec3 inside = vec3(0.0);
    float before = 0.0;
    float murk = 0.0;
    for (int i = 0; i < 4; i++) {
      float at = float(i + 1) / 4.0;
      float reach = deep * at * at;
      vec3 p = vLocal + into * 0.5 * (reach + before);
      float step2 = reach - before;
      before = reach;
      vec4 g = fields(p);
      murk += step2 * (0.6 + 7.0 * exp(-toVein(g.x) * 12.0) * smoothstep(-0.3, 0.5, g.z) + 2.2 * smoothstep(0.1, -0.6, g.w));
      vec3 lampLight = HONEY * exp(-LOSS * through(p, lamp)) * 1.9;
      vec3 keyLight = KEY * exp(-LOSS * 1.15 * through(p, key)) * 0.5 * free;
      vec3 core = HONEY * vec3(0.045, 0.04, 0.03);
      inside += (lampLight + keyLight + core) * exp(-LOSS * 0.8 * 0.5 * (reach + before) - murk * vec3(0.8, 1.05, 1.3)) * step2;
    }
    // Light thrown up by the floor comes through a slice that is thin, or that has moved clear of the rest
    vec3 low = vec3(uLamp.x, -uLamp.y, uLamp.z) * vTurn;
    inside += HONEY * exp(-LOSS * through(vLocal - n * 0.002, low)) * mix(0.08, 0.20, polish);
    // A thin slice with the window behind it lights up
    inside += mix(KEY, HONEY, 0.42) * exp(-LOSS * through(vLocal - n * 0.002, key)) * max(0.0, -turned) * 0.85 * free * (1.0 - closed);
    if (vCone > 0.5) inside *= vec3(0.95, 0.66, 0.42);
    c += inside * 1.25 * (1.0 + 0.55 * vState.z) * (1.0 - 0.5 * line);
    c *= mix(0.72 + 0.28 * crowd, 0.10 + 0.90 * crowd, polish);

    // The cut faces are polished, the outside is honed
    vec3 r = reflect(-eye, n);
    float grazing = pow(1.0 - facing, 5.0);
    if (polish > 0.5) {
      vec3 seen = mix(HONEY * 0.05 * crowd, hall(vTurn * r), open(vLocal, r, 0.05));
      c += seen * (0.06 + 1.0 * grazing) * (1.0 + 0.4 * vState.z);
    } else {
      vec3 halfway = normalize(key + eye);
      c += KEY * pow(max(dot(n, halfway), 0.0), 26.0) * 0.10 * free;
      c += SKY * grazing * 0.35 * crowd;
    }
    // Eased edges catch the light in a thin line, if they are wide enough to be seen
    float edge = vBevel * smoothstep(0.4, 1.6, min(0.011, 0.16 * vCut.y) / pixel) * (1.0 - 0.6 * fine);
    c += edge * (KEY * 0.42 * max(0.0, turned) * free + HONEY * 0.16 * max(0.0, dot(n, lamp)));
    // Between slices that rest on each other there is a hairline, which goes when they are too thin to tell apart
    float toJoint = vCut.y - abs(vLocal.y - vCut.x);
    float joint = (1.0 - smoothstep(0.0, max(0.0028, 0.8 * pixel), toJoint)) * min(1.0, 0.0045 / pixel) * smoothstep(3.0, 14.0, 2.0 * vCut.y / pixel);
    c *= 1.0 - 0.62 * joint * closed * vState.y * (1.0 - vPolish);

    gl_FragColor = vec4(clamp(c, 0.0, 1.5) * uDawn, 1.0);
  }
`;

export const HALL_FRAGMENT = /* glsl */ `
  uniform mat4 uUnproject;
  uniform sampler2D uMirrored;
  uniform vec2 uTexel;
  uniform vec4 uGlow[2]; // warm light from each column: x, height, strength, z
  uniform float uTime;
  varying vec2 vPage;
  ${LIGHTS}
  float hash(vec2 p) {
    vec3 q = fract(p.xyx * 0.1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.0), f.x), f.y);
  }
  /** The far end of the hall: a wall behind a row of pillars, hardly lit */
  vec3 wall(vec3 from, vec3 way, float blur) {
    if (way.z > -0.02) return SKY * 0.004;
    vec3 p = from + way * ((-8.5 - from.z) / way.z);
    float k = p.x / 3.1 + 0.5;
    float x = (fract(k) - 0.5) * 3.1;
    float wide = p.y < 0.30 ? 0.80 : p.y < 0.44 ? 0.70 : 0.58; // the foot of each pillar
    float pillar = 1.0 - smoothstep(wide - blur, wide + blur, abs(x));
    float turn = clamp(x / wide, -1.0, 1.0);
    float flute = p.y < 0.44 ? 1.0 : 0.72 + 0.28 * cos(asin(turn) * 16.0) * (1.0 - smoothstep(0.02, 0.25, blur));
    float height = exp(-max(0.0, p.y - 1.0) * 0.17) * (0.55 + 0.45 * smoothstep(-0.2, 1.6, p.y));
    float reach = exp(-pow((p.x + 5.5) / 8.0, 2.0)) + 0.18;
    vec3 back = SKY * 0.018 * (0.75 + 0.35 * noise(p.xy * 0.5));
    vec3 front = SKY * (0.030 + 0.42 * pow(max(0.0, 0.35 - 0.94 * turn), 1.8)) * flute + HONEY * 0.012 * smoothstep(0.2, 1.0, turn);
    return mix(back, front, pillar) * height * reach;
  }
  /** Dust in the shaft, gathered along the line of sight */
  vec3 dust(vec3 from, vec3 way, float far) {
    float near = max(0.0, dot(vec3(0.0, 1.0, 0.0) - from, way) - 5.0);
    float step2 = (min(far, near + 10.0) - near) / 16.0;
    if (step2 <= 0.0) return vec3(0.0);
    float at = near + step2 * hash(gl_FragCoord.xy + 7.0), sum = 0.0;
    for (int i = 0; i < 16; i++) {
      vec3 p = from + way * at;
      float up = dot(p - vec3(0.0, 1.0, 0.0), uKey);
      float swirl = 0.55 + 0.9 * noise(p.xy * 1.3 + p.z * 0.7 + vec2(0.05, -0.03) * uTime) * noise(p.zy * 2.1 - 0.04 * uTime);
      sum += shaft(p) * smoothstep(-2.0, 1.5, up) * swirl;
      at += step2;
    }
    return vec3(0.46, 0.62, 0.86) * sum * step2 * 0.019;
  }
  void main() {
    vec2 page = vPage * 2.0 - 1.0;
    vec4 far = uUnproject * vec4(page, 1.0, 1.0);
    vec3 way = normalize(far.xyz / far.w - cameraPosition);
    vec3 c;
    float t = way.y < -1e-4 ? -cameraPosition.y / way.y : 1e5;
    vec3 p = cameraPosition + way * t;
    if (p.z < -8.5 || t > 1e4) {
      c = wall(cameraPosition, way, 0.012) + dust(cameraPosition, way, 60.0);
    } else {
      // Dark polished stone in large slabs
      vec2 slab = p.xz / 1.9 + vec2(0.5, 0.18);
      vec2 cell = floor(slab), part = abs(fract(slab) - 0.5) * 1.9;
      float seam = 0.95 - max(part.x, part.y);
      float wide = fwidth(slab.y) * 1.9 + fwidth(slab.x) * 1.9;
      float joint = (1.0 - smoothstep(0.004, 0.004 + wide, seam)) * min(1.0, 0.012 / max(wide, 1e-4));
      float cloudy = noise(p.xz * 2.1 + 4.0 * noise(p.xz * 0.9)) * 0.6 + noise(p.xz * 7.0) * 0.4;
      vec3 ground = vec3(0.0075, 0.0085, 0.0115) * (0.7 + 0.6 * cloudy) * (0.85 + 0.3 * hash(cell));
      float light = past(p, uKey, uColumn[0], uDepth.x, 0.0) * past(p, uKey, uColumn[1], uDepth.y, 0.0);
      float pool = shaft(p);
      vec3 on = KEY * (0.25 + 0.75 * light) * pool * 5.0 + SKY * 0.5;
      float dim = 1.0;
      for (int i = 0; i < 2; i++) {
        if (uColumn[i].y <= 0.0) continue;
        vec2 d = p.xz - vec2(uColumn[i].x, uDepth[i]);
        float low = max(uColumn[i].z, 0.0) + 0.02, r = length(d);
        dim *= 1.0 - 0.9 * exp(-low * 1.4) * (1.0 - smoothstep(uColumn[i].y * 0.4, uColumn[i].y + 0.25 + low, r));
        float up = uGlow[i].y;
        on += HONEY * uGlow[i].z * up / pow(r * r + up * up, 1.5) * 0.9;
      }
      // The reflection is sharp where the stone stands on the floor, and softer the higher up it began
      vec3 beneath = cameraPosition + way * (cameraPosition.z / max(-way.z, 1e-3));
      float height = clamp(-beneath.y, 0.0, 4.0);
      float spread = (0.004 + 0.016 * height) * 0.5;
      vec3 seen = vec3(0.0);
      float turn = 6.283 * hash(gl_FragCoord.xy);
      for (int i = 0; i < 12; i++) {
        float a = turn + 2.39996 * float(i);
        vec2 off = vec2(cos(a), sin(a)) * sqrt((float(i) + 0.5) / 12.0) * spread;
        vec4 s = texture2D(uMirrored, vPage + off * vec2(uTexel.x / uTexel.y, 1.0));
        seen += mix(wall(p, vec3(way.x, -way.y, way.z), 0.25), s.rgb, s.a);
      }
      float fresnel = 0.16 + 0.75 * pow(1.0 - abs(way.y), 5.0);
      c = ground * on * dim + seen / 12.0 * fresnel * (1.0 - 0.7 * joint) * (0.82 + 0.3 * cloudy);
      c *= 1.0 - 0.6 * joint;
      c = mix(c, wall(cameraPosition, way, 0.1), smoothstep(-5.0, -8.5, p.z) * 0.6);
      c += dust(cameraPosition, way, t);
    }
    gl_FragColor = vec4(c * uDawn, 1.0);
  }
`;

export const MOTE_VERTEX = /* glsl */ `
  attribute float aSize;
  uniform float uTime;
  uniform float uRows;
  varying float vBright;
  ${LIGHTS}
  void main() {
    vec3 p = position + vec3(0.16, 0.10, 0.12) * sin(uTime * (0.05 + 0.09 * aSize) + position.zxy * 7.0);
    vec4 seen = viewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * seen;
    float wide = (0.004 + 0.010 * aSize * aSize) * uRows / -seen.z * projectionMatrix[1][1] * 0.5;
    gl_PointSize = max(1.5, wide);
    vBright = shaft(p) * uDawn * (0.25 + 0.75 * aSize) * min(1.0, wide * wide / 2.25) * (0.7 + 0.3 * sin(uTime * 0.7 + position.x * 40.0));
  }
`;

export const MOTE_FRAGMENT = /* glsl */ `
  varying float vBright;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    gl_FragColor = vec4(vec3(0.72, 0.84, 1.0) * vBright * 0.5 * smoothstep(1.0, 0.2, d), 1.0);
  }
`;
