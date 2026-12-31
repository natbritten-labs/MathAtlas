/** Light, air and shadows that every surface in the gallery shares. Lengths are metres. */
const SHARED = /* glsl */ `
  uniform sampler2D uSunMap;      // seen from the sun: how much is covered, and how far away that is
  uniform sampler2D uSkyMap;      // the same from a second, fainter window
  uniform mat4 uSunView;
  uniform mat4 uSkyView;
  uniform vec3 uSunWay;           // towards the light
  uniform vec3 uSkyWay;
  uniform vec2 uSunSpan;          // width and height that the picture from the sun covers
  uniform vec2 uSkySpan;
  uniform vec2 uDusk;             // up the picture: where the shade begins, and where it is full
  uniform float uRows;
  uniform vec2 uWords;            // up the picture: where wires begin to fade, and where the words begin
  uniform float uSunSize;         // texels across the picture from the sun

  const vec3 SUN = vec3(1.52, 1.38, 1.17);
  const vec3 SKY = vec3(0.48, 0.51, 0.55);
  const vec3 AIR = vec3(0.255, 0.292, 0.36);

  /** The upper part of the gallery lies in cool shade */
  vec3 dusk(vec3 c) {
    float t = smoothstep(uDusk.x, uDusk.y, (gl_FragCoord.y - 0.05 * gl_FragCoord.x) / uRows + 0.04);
    vec3 cool = c * vec3(0.028, 0.046, 0.094) + vec3(0.002, 0.004, 0.011) * t;
    // By way of blue, so that white never turns to plain grey
    vec3 blue = c * vec3(0.27, 0.39, 0.62);
    return t < 0.5 ? mix(c, blue, t * 2.0) : mix(blue, cool, t * 2.0 - 1.0);
  }

  /** Whatever hangs is lost in the dark before it reaches the words */
  float clearOfWords() { return 1.0 - smoothstep(uWords.x, uWords.y, gl_FragCoord.y / uRows); }

  /** The light of tall panes, as it falls: 1 inside, 0 behind the bars and beyond */
  float panes(vec2 p) {
    p.x += p.y * 0.16;
    float bar = smoothstep(0.02, 0.20, abs(fract(p.x / 5.4 + 0.18) - 0.5) * 5.4);
    float row = smoothstep(0.02, 0.17, abs(fract((p.y + 0.5) / 4.4) - 0.5) * 4.4);
    return mix(0.52, 1.0, bar) * mix(0.62, 1.0, row);
  }
`;

const SOFT = /* glsl */ `
  const vec2 RING[12] = vec2[12](vec2(0.13, 0.22), vec2(-0.37, 0.10), vec2(0.18, -0.42), vec2(0.52, 0.12), vec2(-0.28, -0.40), vec2(-0.12, 0.60),
    vec2(0.62, -0.38), vec2(-0.72, -0.18), vec2(0.50, 0.62), vec2(0.02, -0.82), vec2(-0.62, 0.58), vec2(0.92, 0.10));

  /** How much of the light is blocked at p. The edge of a shadow is softer the farther it has fallen. */
  float blocked(sampler2D map, mat4 view, vec2 span, float texels, vec3 p, float soft) {
    vec4 q = view * vec4(p, 1.0);
    vec2 uv = q.xy;
    if (any(greaterThan(abs(uv - 0.5), vec2(0.5)))) return 0.0;
    vec2 near = textureLod(map, uv, 5.0).rg;
    float fall = near.r > 0.002 ? max(q.z - near.g / near.r, 0.0) : 5.0;
    float wide = clamp(fall * soft, 0.02, 0.6);
    float lod = max(0.0, log2(wide / span.x * texels * 0.42));
    float sum = 0.0;
    for (int i = 0; i < 12; i++) sum += textureLod(map, uv + RING[i] * wide / span, lod).r;
    return sum / 12.0;
  }
`;

export const BACK_VERTEX = /* glsl */ `
  uniform mat4 uUnproject;
  uniform vec3 uEye;
  varying vec3 vRay;
  void main() {
    vec4 far = uUnproject * vec4(position.xy, 1.0, 1.0);
    vRay = far.xyz / far.w - uEye;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

/** The empty gallery: white walls, a doorway, a polished floor, and the shadows on them */
export const BACK_FRAGMENT = /* glsl */ `
  ${SHARED}
  ${SOFT}
  uniform vec3 uEye;
  uniform vec3 uRoom;             // left wall, back wall, and the left side of the doorway
  uniform sampler2D uMirror;
  uniform vec2 uPixels;
  varying vec3 vRay;

  const vec2 DOOR = vec2(1.75, 3.15);

  float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }

  vec3 lit(vec3 p, vec3 n, vec3 paint, float crisp) {
    vec4 q = uSunView * vec4(p, 1.0);
    float sun = max(dot(n, uSunWay), 0.0) * panes((q.xy - 0.5) * uSunSpan);
    float sky = max(dot(n, uSkyWay), 0.0);
    if (crisp > 0.5) {
      if (sun > 0.0) sun *= 1.0 - blocked(uSunMap, uSunView, uSunSpan, uSunSize, p, 0.0115);
      if (sky > 0.0) sky *= 1.0 - blocked(uSkyMap, uSkyView, uSkySpan, uSunSize * 0.5, p, 0.030);
    }
    return paint * (SUN * sun + SKY * sky + AIR);
  }

  vec3 backWall(vec3 p, float crisp) {
    float left = p.x - uRoom.x;
    // Corners and the foot of the wall hold a little shade
    float corner = 1.0 - 0.22 * exp(-left * 1.1) - 0.16 * exp(-max(p.y, 0.0) * 2.4);
    vec3 paint = vec3(0.93, 0.925, 0.91) * (0.985 + 0.03 * noise(p.xy * 0.9) + 0.012 * (noise(p.xy * 9.0) - 0.5));
    float gap = smoothstep(0.075, 0.055, p.y);       // the shadow gap above the floor
    return lit(p, vec3(0, 0, 1), paint, crisp) * corner * (1.0 - 0.72 * gap);
  }

  vec3 sideWall(vec3 p) {
    float away = p.z - uRoom.y;
    return vec3(0.93, 0.93, 0.93) * (AIR * 1.12 + SKY * 0.62) * (1.0 - 0.24 * exp(-away * 1.1) - 0.14 * exp(-p.y * 2.4)) * (1.0 - 0.72 * smoothstep(0.075, 0.055, p.y));
  }

  vec3 floorPaint(vec3 p) {
    float cloud = noise(p.xz * 0.7) * 0.6 + noise(p.xz * 2.3) * 0.3 + noise(p.xz * 11.0) * 0.1;
    vec3 c = mix(vec3(0.70, 0.665, 0.61), vec3(0.84, 0.81, 0.755), cloud);
    vec2 slab = abs(fract(p.xz / vec2(3.6, 3.0) + vec2(0.22, 0.1)) - 0.5) * vec2(3.6, 3.0);
    vec2 w = max(fwidth(p.xz), vec2(1e-4));
    vec2 line = smoothstep(vec2(0.006) + w, vec2(0.0), vec2(1.8, 1.5) - slab) * min(vec2(1.0), 0.012 / w);
    return c * (1.0 - 0.45 * max(line.x, line.y));
  }

  /** Through the doorway: the thickness of the wall, and another room with light of its own */
  vec3 beyond(vec3 o, vec3 d) {
    float x0 = uRoom.z, x1 = uRoom.z + DOOR.x, back = uRoom.y;
    float side = d.x > 0.0 ? (x1 - o.x) / d.x : (x0 - o.x) / d.x;
    float top = d.y > 0.0 ? (DOOR.y - o.y) / d.y : 1e5;
    vec3 s = o + d * side, u = o + d * top;
    if (side < top && s.z > back - 0.5) return vec3(0.93) * AIR * mix(0.55, 1.0, (s.z - back + 0.5) / 0.5);
    if (top < side && u.z > back - 0.5) return vec3(0.93) * AIR * 0.5;
    float wall = (back - 5.5 - o.z) / d.z;
    float ground = d.y < 0.0 ? -o.y / d.y : 1e5;
    vec3 p = o + d * min(wall, ground);
    // Out of focus: a tall window on a garden, and one red shape on a white plinth before it
    float middle = uRoom.z + DOOR.x * 0.5;
    vec2 w = p.xy - vec2(middle * 1.30 + 0.22, 1.95);
    float pane = smoothstep(0.10, -0.10, max(abs(w.x) - 0.52, abs(w.y) - 1.15));
    float bars = smoothstep(0.0, 0.07, abs(w.x)) * smoothstep(0.0, 0.07, abs(abs(w.y) - 0.40));
    vec3 garden = mix(vec3(0.34, 0.52, 0.27), vec3(1.15, 1.45, 1.75), smoothstep(-0.75, 0.15, w.y + 0.12 * sin(w.x * 7.0)));
    vec3 next = vec3(0.92) * (AIR * 1.35 + vec3(0.42, 0.38, 0.30) * smoothstep(2.6, 0.0, length(w))) * (1.0 - 0.3 * exp(-p.y * 2.0));
    next = mix(next, garden * 1.15, pane * mix(0.55, 1.0, bars));
    if (ground < wall) {
      float lane = smoothstep(0.75, 0.1, abs(p.x - middle * 1.24 - 0.15));
      next = floorPaint(p) * (AIR * 1.1 + vec3(0.30, 0.26, 0.20) + vec3(0.75, 0.72, 0.66) * lane);
    }
    vec2 s2 = (o + d * ((back - 2.6 - o.z) / d.z)).xy - vec2(middle * 1.142 - 0.16, 0.0);
    float plinth = smoothstep(0.03, -0.03, max(abs(s2.x) - 0.24, abs(s2.y - 0.45) - 0.45));
    next = mix(next, vec3(0.90) * AIR * mix(1.9, 1.0, smoothstep(-0.2, 0.24, s2.x)), plinth);
    vec2 leaf = mat2(0.94, 0.34, -0.34, 0.94) * (s2 - vec2(0.02, 1.42));
    float shape = smoothstep(0.035, -0.035, length(leaf * vec2(1.0 + 0.5 * leaf.y, 0.52)) - 0.255);
    next = mix(next, vec3(0.80, 0.05, 0.015) * mix(1.35, 0.55, smoothstep(-0.25, 0.28, leaf.x)), shape);
    return next;
  }

  vec3 upright(vec3 o, vec3 d, float crisp) {
    float back = (uRoom.y - o.z) / d.z;
    float left = d.x < 0.0 ? (uRoom.x - o.x) / d.x : 1e5;
    if (left < back) return sideWall(o + d * left);
    vec3 p = o + d * back;
    vec2 in_ = vec2(p.x - uRoom.z, p.y);
    if (crisp > 0.5) return in_.x > 0.0 && in_.x < DOOR.x && in_.y < DOOR.y ? beyond(p, d) : backWall(p, crisp);
    // In the floor the doorway is only a soft, darker place
    vec2 far = abs(in_ - DOOR * vec2(0.5, 0.0)) - DOOR * vec2(0.5, 1.0);
    return backWall(p, crisp) * mix(vec3(0.62, 0.64, 0.69), vec3(1.0), smoothstep(-0.45, 0.45, max(far.x, far.y)));
  }

  void main() {
    vec3 d = normalize(vRay);
    float ground = d.y < 0.0 ? -uEye.y / d.y : 1e5;
    float back = d.z < 0.0 ? (uRoom.y - uEye.z) / d.z : 1e5;
    float left = d.x < 0.0 ? (uRoom.x - uEye.x) / d.x : 1e5;
    vec3 g = uEye + d * ground;
    vec3 paint = floorPaint(g);
    vec3 c;
    if (ground < min(back, left)) {
      c = lit(g, vec3(0, 1, 0), paint, 1.0);
      c *= 1.0 - 0.30 * exp(-(g.z - uRoom.y) * 1.3) - 0.2 * exp(-(g.x - uRoom.x) * 1.3);
      // Polished: a soft mirror, stronger towards the far wall
      vec3 r = vec3(d.x, -d.y, d.z);
      vec3 mirror = upright(g, r, 0.0);
      vec2 uv = gl_FragCoord.xy / uPixels;
      vec4 seen = vec4(0.0);
      for (int i = 0; i < 6; i++) seen += textureLod(uMirror, uv + RING[i * 2] * vec2(0.006, 0.020), 2.6);
      seen /= 6.0;
      mirror = mirror * (1.0 - seen.a) + seen.rgb;
      float f = 0.15 + 0.60 * pow(1.0 - min(1.0, -d.y), 5.0);
      c = mix(c, mirror, f);
    } else c = upright(uEye, d, 1.0);
    gl_FragColor = vec4(dusk(c), 1.0);
  }
`;

/** Turning, and the paint, that plates and rods share */
const THING = /* glsl */ `
  ${SHARED}
  uniform vec3 uEye;
  uniform float uFlip;            // −1 for the picture in the polished floor
  /** Satin paint in the gallery's light. Two tall windows shine on it, and the room is white all round. */
  vec3 satin(vec3 p, vec3 n, vec3 paint, float gloss) {
    vec3 v = normalize(uEye - p);
    if (uFlip < 0.0) v = normalize(vec3(uEye.x, -uEye.y, uEye.z) - p);
    vec4 q = uSunView * vec4(p, 1.0);
    vec2 cover = textureLod(uSunMap, q.xy, 1.2).rg;
    float open = 1.0 - smoothstep(0.35, 0.65, cover.r * step(cover.g / max(cover.r, 1e-3), q.z - 0.10));
    float sun = max(dot(n, uSunWay), 0.0) * open * mix(0.45, 1.0, panes((q.xy - 0.5) * uSunSpan));
    float sky = max(dot(n, uSkyWay), 0.0);
    vec3 around = AIR * (0.80 + 0.32 * n.y + 0.22 * n.z);
    vec3 c = paint * (SUN * sun + SKY * sky + around) * 0.80;
    vec3 r = reflect(-v, n);
    float f = 0.012 + 0.6 * pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 5.0);
    float pane = smoothstep(0.30, 0.0, abs(abs(r.x + 0.34) - 0.27)) * smoothstep(-0.05, 0.25, r.y) * smoothstep(0.95, 0.6, r.y) * smoothstep(0.1, 0.5, r.z);
    vec3 world = mix(vec3(0.50, 0.48, 0.45), mix(vec3(0.72, 0.74, 0.76), vec3(0.05, 0.07, 0.12), smoothstep(0.15, 0.8, r.y)), smoothstep(-0.25, 0.1, r.y));
    return c + (world + vec3(6.5, 6.2, 5.8) * pane * mix(0.5, 1.0, open)) * f * gloss;
  }
`;

export const PLATE_VERTEX = /* glsl */ `
  attribute vec4 aPlace;          // the middle, and metres to a unit of its cut
  attribute vec4 aTurn;           // a quaternion
  attribute vec4 aLetter;         // which letter, height of the drawn letter's cell, and where that cell is
  attribute vec4 aPaint;          // colour, and 1 when the letter is cut through
  attribute vec2 aMore;           // bend, and how far it has stepped back
  uniform sampler2D uEdges;
  uniform float uFlip;
  varying vec3 vPlace;
  varying vec3 vNormal;
  varying vec2 vFlat;
  varying vec4 vPaint;
  varying vec4 vLetter;
  varying vec3 vOut;              // away from the middle, along the sheet
  varying vec2 vEdge;             // how far out towards the edge, and whether this is the rim
  varying float vFade;
  vec3 turn(vec4 q, vec3 p) { return p + 2.0 * cross(q.xyz, cross(q.xyz, p) + q.w * p); }
  void main() {
    ivec2 at = ivec2(int(position.x), int(aLetter.x));
    vec2 edge = texelFetch(uEdges, at, 0).xy;
    vec2 p = edge * position.y;
    // Gently rolled sheet metal
    float bend = aMore.x;
    float z = bend * (p.x * p.x - 0.18) + bend * 0.45 * p.x * p.y;
    vec3 n = normalize(vec3(-bend * (2.0 * p.x + 0.45 * p.y), -bend * 0.45 * p.x, 1.0));
    float half_ = 0.0065 / max(aPlace.w, 0.05);
    vec3 q = vec3(p, z) + n * half_ * sign(position.z);
    vec3 facing = n * sign(position.z);
    if (abs(position.z) > 1.5) {
      vec2 next = texelFetch(uEdges, ivec2((at.x + 1) % ${96}, at.y), 0).xy - texelFetch(uEdges, ivec2((at.x + ${95}) % ${96}, at.y), 0).xy;
      facing = normalize(vec3(next.y, -next.x, 0.0));
    }
    vec3 world = aPlace.xyz + turn(aTurn, q * aPlace.w);
    vNormal = turn(aTurn, facing);
    vOut = turn(aTurn, vec3(normalize(edge), 0.0));
    vPlace = world;
    vFlat = p;
    vPaint = aPaint;
    vLetter = aLetter;
    vEdge = vec2((1.0 - position.y) * length(edge) * aPlace.w, step(1.5, abs(position.z)));
    vFade = aMore.y;
    world.y *= uFlip;
    gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.0);
  }
`;

const LETTER = /* glsl */ `
  uniform sampler2D uLetters;
  /** 1 inside the letter, with an edge one pixel wide */
  float letter(float which, vec2 uv, float sharp) {
    vec2 cell = vec2(mod(which, 8.0), floor(which / 8.0));
    vec2 at = clamp(vec2(uv.x, 1.0 - uv.y), 0.01, 0.99);
    // Never so coarse that the neighbours in the drawing show
    float d = textureLod(uLetters, (cell + at) / 8.0, clamp(log2(sharp * 1.6), 0.0, 4.0)).r - 0.502;
    return any(greaterThan(abs(uv - 0.5), vec2(0.49))) ? 0.0 : clamp(d / max(sharp, 0.004) + 0.5, 0.0, 1.0);
  }
`;

export const PLATE_FRAGMENT = /* glsl */ `
  ${THING}
  ${LETTER}
  varying vec3 vPlace;
  varying vec3 vNormal;
  varying vec2 vFlat;
  varying vec4 vPaint;
  varying vec4 vLetter;
  varying vec3 vOut;
  varying vec2 vEdge;
  varying float vFade;
  void main() {
    if (uFlip < 0.0 && vPlace.y < 0.0) discard;
    vec2 uv = (vFlat - vLetter.zw) / vLetter.y + 0.5;
    // The drawing holds distances of 8 steps in 255 to a pixel of its 160
    float ink = letter(vLetter.x + (1.0 - vPaint.w) * 26.0, uv, max(fwidth(uv.x), fwidth(uv.y)) * 160.0 * 8.0 / 255.0) * (1.0 - vEdge.y);
    vec3 n = normalize(vNormal);
    vec3 paint = mix(vPaint.rgb, vec3(0.014, 0.015, 0.019), ink * (1.0 - vPaint.w));
    // Paint wears thin and catches the light along the edge
    float rim = max(vEdge.y, 1.0 - smoothstep(0.0, max(0.010, fwidth(vEdge.x) * 1.2), vEdge.x));
    paint = mix(paint, paint * 1.25 + 0.05, rim * 0.7);
    vec3 c = satin(vPlace, n, paint, 1.0);
    // The edge that faces the light shines
    float lip = 1.0 - smoothstep(0.4, 1.0, vEdge.x / max(0.007, fwidth(vEdge.x) * 1.3));
    c += vec3(0.62, 0.58, 0.52) * lip * smoothstep(0.1, 0.9, dot(normalize(vOut), normalize(vec3(-0.5, 0.85, 0.2))));
    c = mix(c, vec3(0.98, 0.97, 0.96), vFade);
    float cover = 1.0 - ink * vPaint.w;
    #ifndef FROM_LIGHT
      cover *= clearOfWords();
    #endif
    #ifdef FROM_LIGHT
      if (cover < 0.5) discard;
      float far = (uFromLight * vec4(vPlace, 1.0)).z;
      gl_FragColor = vec4(1.0, far, 0.0, 1.0);
    #else
      if (cover < 0.02) discard;
      gl_FragColor = vec4(dusk(c), cover);
    #endif
  }
`;

/** Rods and wires: a tube from a to b, no thinner on the screen than a fine line */
export const LINE_VERTEX = /* glsl */ `
  attribute vec4 aFrom;           // and the thickness (radius)
  attribute vec4 aTo;             // and how far a rod bows down on its way
  attribute vec4 aPaint;          // and how far it has stepped back
  uniform vec3 uEye;
  uniform float uFlip;
  uniform float uPixel;           // metres to a pixel, a metre away
  uniform float uLeast;
  varying vec3 vPlace;
  varying vec3 vNormal;
  varying vec4 vPaint;
  varying float vThin;
  void main() {
    float u = position.x;
    vec3 a = aFrom.xyz, way = aTo.xyz - a;
    vec3 p = a + way * u + vec3(0.0, aTo.w * (u - u * u), 0.0);
    vec3 t = normalize(way + vec3(0.0, aTo.w * (1.0 - 2.0 * u), 0.0) + vec3(1e-5, 0.0, 0.0));
    vec3 s = normalize(cross(t, abs(t.y) > 0.9 ? vec3(0, 0, 1) : vec3(0, 1, 0)));
    vec3 n = s * position.y + cross(s, t) * position.z;
    float least = uPixel * distance(uEye, p) * uLeast;
    float r = max(aFrom.w, least * step(1e-5, aFrom.w));
    vThin = aFrom.w / max(r, 1e-6);
    p += n * r;
    vPlace = p;
    vNormal = n;
    vPaint = aPaint;
    p.y *= uFlip;
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
  }
`;

export const LINE_FRAGMENT = /* glsl */ `
  ${THING}
  varying vec3 vPlace;
  varying vec3 vNormal;
  varying vec4 vPaint;
  varying float vThin;
  void main() {
    if (uFlip < 0.0 && vPlace.y < 0.0) discard;
    #ifdef FROM_LIGHT
      gl_FragColor = vec4(1.0, (uFromLight * vec4(vPlace, 1.0)).z, 0.0, 1.0);
    #else
      vec3 c = satin(vPlace, normalize(vNormal), vPaint.rgb, 1.1);
      c = mix(c, vec3(0.98, 0.97, 0.96), vPaint.w);
      float clear = clearOfWords();
      if (clear < 0.01) discard;
      gl_FragColor = vec4(dusk(c), clamp(0.25 + 0.75 * vThin, 0.0, 1.0) * clear);
    #endif
  }
`;

/** Small signs that always face you: a letter beside a plate too small to read, and the 0s and 1s of a code */
export const SIGN_VERTEX = /* glsl */ `
  attribute vec4 aAt;             // and the height in pixels
  attribute vec3 aKind;           // which drawing, how clear, and 1 when it stands on a disc
  uniform vec2 uView;             // the screen in CSS pixels
  varying vec2 vUv;
  varying vec3 vKind;
  void main() {
    vUv = position.xy;
    vKind = aKind;
    vec4 p = projectionMatrix * viewMatrix * vec4(aAt.xyz, 1.0);
    p.xy += position.xy * aAt.w * 2.0 / uView * p.w;
    gl_Position = p;
  }
`;

export const SIGN_FRAGMENT = /* glsl */ `
  ${LETTER}
  varying vec2 vUv;
  varying vec3 vKind;
  uniform vec2 uWords;
  uniform float uRows;
  void main() {
    vec2 uv = vUv * (vKind.z > 0.5 ? 0.80 : 0.62) + 0.5;
    float ink = letter(vKind.x, uv, max(fwidth(uv.x), 1e-4) * 160.0 * 8.0 / 255.0);
    vec3 c = vec3(0.03, 0.035, 0.05);
    float a = ink;
    if (vKind.z > 0.5) {
      float r = length(vUv);
      float w = fwidth(r);
      a = 1.0 - smoothstep(1.0 - w * 1.5, 1.0, r);
      c = mix(vec3(0.012, 0.013, 0.02), vec3(1.5), ink);
    }
    a *= 1.0 - smoothstep(uWords.x, uWords.y, gl_FragCoord.y / uRows);
    if (a * vKind.y < 0.01) discard;
    gl_FragColor = vec4(c, a * vKind.y);
  }
`;
