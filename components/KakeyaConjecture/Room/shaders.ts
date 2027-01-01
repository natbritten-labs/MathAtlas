/**
 * The table lies in the plane of x and y, both in needle lengths, and the silk floats a little above it.
 * Silk is drawn through the camera as strips, one over another. The rest is worked out pixel by pixel.
 */

const NOISE = /* glsl */ `
  float hash(vec2 p) { p = fract(p * vec2(0.1031, 0.1137)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  float fbm(vec2 p) { return 0.5 * noise(p) + 0.25 * noise(p * 2.03 + 7.1) + 0.125 * noise(p * 4.1 + 3.7) + 0.0625 * noise(p * 8.3 + 1.9); }
`;

const CAMERA = /* glsl */ `
  uniform vec3 uEye, uRight, uUp, uAhead;
  uniform vec2 uTan, uShift;
  /** From a place in the room to the screen */
  vec4 seenAt(vec3 p) {
    vec3 d = p - uEye;
    float far = dot(d, uAhead);
    return vec4(vec2(dot(d, uRight), dot(d, uUp)) / uTan + uShift * far, 0.0, far);
  }
`;

export const FLAT_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

/** Half the width of the part of the table that is painted. Beyond it the picture is mirrored. */
const REACH = '2.6';

/**
 * Gold leaf, laid once in squares that overlap a little, as on an old folding screen. Red holds how dense
 * the gold is, green how far it has worn away, blue its height, and alpha how each square is tilted.
 */
export const LEAF_FRAGMENT = /* glsl */ `
  varying vec2 vUv;
  ${NOISE}
  void main() {
    vec2 p = (vUv * 2.0 - 1.0) * ${REACH};
    vec2 q = p / 0.36 + 0.5;
    vec2 torn = vec2(noise(p * 34.0), noise(p * 34.0 + 50.0)) - 0.5;
    vec2 id = floor(q);
    float best = -1.0, layers = 0.0, edge = 1.0, tilt = 0.0;
    for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
      vec2 c = id + vec2(i, j);
      float a = 0.05 * (hash(c + 3.1) - 0.5);
      vec2 d = q - c - 0.5 - 0.045 * (vec2(hash(c + 7.7), hash(c + 19.3)) - 0.5);
      d = vec2(d.x + a * d.y, d.y - a * d.x) + 0.018 * torn;
      float within = 0.522 - max(abs(d.x), abs(d.y));
      if (within < 0.0) continue;
      layers += 1.0;
      float order = hash(c + 31.7);
      if (order > best) { best = order; edge = within; tilt = hash(c + 87.3); }
    }
    // Where no square quite reached, and where hands and years have rubbed
    float old = fbm(p * 2.1 + 4.0), fine = fbm(p * 26.0);
    float worn = smoothstep(0.58, 0.76, old * 0.72 + fine * 0.42);
    worn = max(worn, 0.75 * smoothstep(0.022, 0.0, edge) * smoothstep(0.38, 0.62, fbm(p * 9.0 + 2.0)));
    worn = max(worn, step(0.988, hash(floor(p * 210.0))) * 0.5);
    // The middle, where the silk lies, was spared
    worn *= 0.12 + 0.88 * smoothstep(0.75, 1.7, distance(p, vec2(-0.2, 0.45)));
    if (layers < 0.5) worn = 1.0;
    // Wrinkles from the laying, different on every square
    vec2 w = p * 11.0 + 30.0 * tilt;
    float crease = 1.0 - abs(2.0 * noise(w + 1.4 * vec2(noise(w * 0.6), noise(w * 0.6 + 9.0))) - 1.0);
    float height = 0.34 * fbm(p * 15.0) + 0.13 * pow(crease, 14.0) * smoothstep(0.45, 0.7, noise(w * 0.35)) + 0.10 * layers + 0.16 * fine;
    float dense = 0.62 + 0.16 * (layers - 1.0) + 0.46 * (tilt - 0.5) + 0.20 * (old - 0.5) + 0.12 * (fine - 0.45);
    gl_FragColor = vec4(dense, worn, height, tilt);
  }
`;

/** One blade, or as much of a blade as moves together, wide enough for its soft edge and its shadow */
export const BLADE_VERTEX = /* glsl */ `
  attribute vec4 aPiece; // its first sliver and the one after its last, how far it has slid, and whether the next one is joined to it
  attribute vec4 aLook;  // how brightly it is lit, how fast it slides, a number of its own, and 1 in the second fan
  uniform float uWidth;  // of a sliver, along the base
  uniform float uOpen;   // 1 when the first fan is spread
  uniform vec3 uSecond;  // how far the second fan has been turned, how high it is held, how much of it is there
  uniform vec2 uPivot;
  uniform float uHigh;
  uniform float uPixel;
  uniform float uSkirt;
  varying vec2 vAt;      // across the table and up the blade, before any turn
  varying vec3 vPlace;
  flat varying vec4 vPiece;
  flat varying vec4 vLook;
  flat varying vec2 vTurn;
  ${CAMERA}
  void main() {
    float spare = 3.2 * uPixel + uSkirt;
    float y = mix(-0.045 - spare, 1.0 + spare, position.y);
    float l = aPiece.x * uWidth * (1.0 - y) + y, r = aPiece.y * uWidth * (1.0 - y) + y;
    vec2 at = vec2(mix(l - 1.5 * spare, r + 1.5 * spare, position.x), y);
    vAt = at;
    vec2 p = at - vec2(1.0, 1.0);
    // Shut, the blades are turned about the pin until they lie on one another, and are all as long as the middle one
    float lean = atan(1.0 - 0.5 * (aPiece.x + aPiece.y) * uWidth);
    p *= mix(1.0, cos(lean), 1.0 - uOpen);
    lean *= 1.0 - uOpen;
    vec2 turn = vec2(cos(lean), sin(lean));
    p = vec2(turn.x * p.x - turn.y * p.y, turn.y * p.x + turn.x * p.y) + vec2(1.0 + aPiece.z, 1.0);
    float z = uHigh + 0.012 * (aPiece.x / 512.0 + aLook.w) + 0.02 * aLook.x;
    if (aLook.w > 0.5) {
      float c = cos(uSecond.x), s = sin(uSecond.x);
      p -= uPivot;
      p = vec2(c * p.x - s * p.y, s * p.x + c * p.y) + uPivot;
      turn = vec2(c, s);
      z += uSecond.y;
    }
    vPlace = vec3(p, z);
    vPiece = aPiece;
    vLook = aLook;
    vTurn = turn;
    gl_Position = seenAt(vPlace);
  }
`;

const DYES = /* glsl */ `
  // Undyed cream, persimmon, madder, plum, indigo, a paler indigo, moss, and a straw that leads back to cream
  const vec3 DYE[9] = vec3[9](
    vec3(0.78, 0.63, 0.41), vec3(0.62, 0.205, 0.060), vec3(0.375, 0.062, 0.052), vec3(0.150, 0.034, 0.062), vec3(0.030, 0.046, 0.098),
    vec3(0.052, 0.115, 0.145), vec3(0.090, 0.118, 0.045), vec3(0.34, 0.285, 0.105), vec3(0.78, 0.63, 0.41));
  /** The dye at a place on a fan: x is 0 to 1 across the two fans together, so each direction keeps its own colour */
  vec3 dyeAt(float x, float y, float own) {
    float t = x * 8.0 + 0.55 * (noise(vec2(x * 36.0, y * 3.0)) - 0.5) + 0.5 * (own - 0.5);
    t = clamp(t, 0.0, 7.999);
    float i = floor(t), f = smoothstep(0.18, 0.82, t - i);
    vec3 c = mix(DYE[int(i)], DYE[int(i) + 1], f);
    // Hand dipped: deeper towards the foot, with a wandering tide line
    float tide = y + 0.10 * noise(vec2(x * 30.0, 2.0)) - 0.05;
    return pow(c, vec3(mix(1.16, 0.88, smoothstep(0.02, 0.45, tide)) + 0.24 * smoothstep(0.55, 1.0, y)));
  }
`;

const COVER = /* glsl */ `
  varying vec2 vAt;
  varying vec3 vPlace;
  flat varying vec4 vPiece;
  flat varying vec4 vLook;
  flat varying vec2 vTurn;
  uniform float uWidth;
  /** Left edge, right edge, width of a pixel across the blade, and how much of the pixel is blade */
  vec4 edges() {
    float open = max(0.0, 1.0 - vAt.y);
    float l = vPiece.x * uWidth * open + vAt.y, r = vPiece.y * uWidth * open + vAt.y;
    float mid = vAt.x - 0.5 * (l + r);
    float px = max(1e-5, length(vec2(dFdx(mid), dFdy(mid))));
    // A little goes under the next blade where the two are joined, so the table never shows between them
    float right = r + vPiece.w * min(0.5 * px, 0.25 * (r - l));
    float is = clamp(min(right, vAt.x + 0.5 * px) - max(l, vAt.x - 0.5 * px), 0.0, px) / px;
    return vec4(l, r, px, is);
  }
  float ends() {
    float py = max(1e-5, length(vec2(dFdx(vAt.y), dFdy(vAt.y))));
    return clamp(vAt.y / py + 0.5, 0.0, 1.0) * clamp((1.0 - vAt.y) / py + 0.5, 0.0, 1.0);
  }
`;

/** How strongly the layers colour the light that comes through them, added up in any order */
export const DYE_FRAGMENT = /* glsl */ `
  uniform vec3 uSecond;
  ${NOISE}
  ${DYES}
  ${COVER}
  void main() {
    vec4 e = edges();
    float is = e.w * ends() * (vLook.w > 0.5 ? uSecond.z : 1.0);
    if (is <= 0.0) discard;
    float mid = 0.25 * (vPiece.x + vPiece.y) / 512.0;
    vec3 dye = dyeAt(mid + 0.5 * vLook.w, vAt.y, vLook.z);
    gl_FragColor = vec4(-log(clamp(pow(dye, vec3(0.62)) + 0.03, 0.0, 0.97)) * is, is);
  }
`;

/** The cloth itself: one blade of gauze laid over those before it, with the shadow it drops on them */
export const SILK_FRAGMENT = /* glsl */ `
  uniform vec3 uEye, uLamp, uSecond;
  uniform float uSkirt, uGauze;
  ${NOISE}
  ${DYES}
  ${COVER}
  void main() {
    vec4 e = edges();
    float l = e.x, r = e.y, px = e.z, y = vAt.y;
    float there = vLook.w > 0.5 ? uSecond.z : 1.0;
    float end = ends();
    float is = e.w * end;
    float wide = max(r - l, 1e-5);
    float big = clamp(wide / (6.0 * px) - 0.5, 0.0, 1.0); // 1 when the blade is wide enough on screen to show its shape
    // The contact shadow falls from both edges on whatever lies under them. Thin slivers drop a thin one.
    float skirt = min(uSkirt, 0.6 * wide + 0.002);
    float beyond = max(max(l - vAt.x, vAt.x - r), max(-y, y - 1.0));
    float shadow = 0.44 * min(1.0, wide / 0.02 + 0.10) * (0.35 + 0.65 * big) * pow(max(0.0, 1.0 - max(beyond, 0.0) / skirt), 2.0);

    vec2 along = normalize(vec2(1.0 - 0.5 * (vPiece.x + vPiece.y) * uWidth, 1.0));
    along = vec2(vTurn.x * along.x - vTurn.y * along.y, vTurn.y * along.x + vTurn.x * along.y);
    vec2 across = vec2(along.y, -along.x);
    float fold = clamp((vAt.x - l) / wide, 0.0, 1.0);
    float foot = (clamp(vAt.x, l, r) - y) / max(1.0 - y, 0.01); // where this thread meets the base
    float hue = 0.25 * foot + 0.5 * vLook.w;

    // Pleats: each blade bows up in the middle and lifts a little at its edges, and the cloth is never quite flat
    float s = fold * 2.0 - 1.0;
    float bow = 0.72 * s - 1.25 * s * s * s * s * s;
    float drape = noise(vec2(foot * 7.0 + vLook.z * 9.0, y * 3.4 + vLook.z * 5.0)) - 0.5;
    float drape2 = noise(vec2(foot * 7.0 + 31.0, y * 6.0 + 4.0)) - 0.5;
    vec3 n = vec3(across * (bow * big + 0.42 * (vLook.z - 0.5) + 0.55 * drape) + along * 0.34 * drape2, 1.0);

    // Threads, seen one by one when near and as streaks from further off
    vec2 yarn = vec2(foot * (1.0 - y) * 150.0, y * 170.0);
    float seen = smoothstep(0.34, 0.12, 150.0 * px);
    vec2 wave = sin(6.2832 * yarn);
    float over = wave.x * wave.y;
    n.xy += seen * 0.30 * (across * cos(6.2832 * yarn.x) * step(0.0, over) + along * cos(6.2832 * yarn.y) * step(over, 0.0));
    float slub = noise(vec2(foot * 150.0, y * 5.0)) * 0.6 + noise(vec2(foot * 46.0, y * 2.0 + 7.0)) * 0.4;
    n = normalize(n);

    vec3 lamp = normalize(uLamp - vPlace), eye = normalize(uEye - vPlace);
    vec3 half_ = normalize(lamp + eye);
    vec3 warp = normalize(vec3(along, -dot(n.xy, along)));
    vec3 weft = normalize(vec3(across, -dot(n.xy, across)));
    float light = 0.14 + 0.98 * pow(max(0.0, dot(n, lamp)), 1.7);
    // Silk shines in bands across its threads
    float a = dot(warp, half_), b = dot(weft, half_);
    float sheen = pow(max(0.0, 1.0 - a * a), 48.0) * (0.12 + 0.88 * pow(max(0.0, 1.0 - b * b), 16.0));

    vec3 dye = dyeAt(hue, y, vLook.z);
    dye *= 0.80 + 0.40 * slub;
    dye *= 1.0 + seen * 0.30 * over;
    // Woven with a second colour the other way, which shows when the cloth is seen aslant
    vec3 other = dyeAt(fract(hue + 0.06), y, 0.5);
    dye = mix(dye, other, 0.35 * smoothstep(0.1, 0.6, abs(dot(eye.xy, across))));
    vec3 c = dye * light * vec3(1.0, 0.92, 0.80) * 0.90;
    c += (dye * 1.5 + vec3(0.050, 0.040, 0.028)) * sheen * (0.6 + 0.8 * slub);
    c += (dye * 1.6 + vec3(0.16, 0.10, 0.04)) * vLook.y * (0.4 + sheen);
    c += (dye * 0.9 + vec3(0.20, 0.13, 0.055)) * vLook.x;

    // Edges are rolled and sewn: a fine bright line, and gold bound round the foot and the point
    float rim = big * smoothstep(0.0035 + px, 0.0010, min(vAt.x - l, r - vAt.x));
    c = mix(c, (dye * 1.4 + 0.03) * light, 0.55 * rim);
    float tip = smoothstep(0.935 + 0.03 * vLook.z, 0.950 + 0.03 * vLook.z, y);
    float hem = smoothstep(0.6, 1.0, big) * smoothstep(0.0130, 0.0115, y) * smoothstep(0.0035, 0.0050, y);
    float bound = max(tip, hem);
    float wound = 0.72 + 0.28 * sin(6.2832 * y * 260.0) * smoothstep(0.5, 0.2, 260.0 * px);
    float glint = pow(max(0.0, dot(reflect(-eye, n), lamp)), 10.0);
    vec3 thread = vec3(0.95, 0.56, 0.18) * wound * (0.20 + 0.5 * light + 1.5 * glint + 1.2 * vLook.x);
    // Gold would be lost against gold, so the point is first wound with dark silk
    thread = mix(thread, vec3(0.030, 0.010, 0.010) * (0.6 + light), tip * smoothstep(0.988, 0.984, y));
    c = mix(c, thread, bound);

    // Hundreds of slivers as sheer as a whole blade would be lost against the gold
    float alpha = mix(mix(0.95, uGauze, big), 0.95, max(bound, 0.5 * rim)) * (1.0 - seen * 0.14 * (1.0 - abs(over)));
    // Points far thinner than a pixel still glint
    is = max(is, smoothstep(0.5, 0.95, y) * end * 0.58 * smoothstep(1.1, 0.3, abs(vAt.x - 0.5 * (l + r)) / px));
    // The fringe at the foot
    float strand = smoothstep(0.35, 0.75, noise(vec2(foot * 260.0, 3.0))) * smoothstep(-0.040 * (0.55 + 0.45 * noise(vec2(foot * 90.0, 1.0))), -0.012, y) * step(y, 0.002);
    float fringe = strand * e.w * 0.85;
    c = mix(c, dye * light * 1.1, step(y, 0.0));
    float solid = max(is * alpha, fringe) * there;
    shadow *= there * (1.0 - solid);
    gl_FragColor = vec4(c * solid, solid + shadow);
  }
`;

/** What the needle has swept: every place keeps the latest time it was passed over */
export const TRACE_VERTEX = /* glsl */ `
  attribute float aTime;
  varying float vTime;
  void main() { vTime = aTime; gl_Position = vec4(position.xy / 0.8, 0.0, 1.0); }
`;
export const TRACE_FRAGMENT = /* glsl */ `
  varying float vTime;
  void main() { gl_FragColor = vec4(vTime, 1.0, 0.0, 1.0); }
`;

/** The whole picture: the gold ground, what is drawn on it, coloured shadow, silk, needle */
export const VIEW_FRAGMENT = /* glsl */ `
  varying vec2 vUv;
  ${CAMERA}
  uniform sampler2D uSilk, uDye, uTrace, uGround;
  uniform float uHigh;     // how far the silk floats over the table
  uniform vec3 uLamp;
  uniform vec2 uPool;      // where the lamplight falls
  uniform vec2 uWords;     // how much of the screen at the top and at the foot is kept dark
  uniform vec2 uFocus;     // how far away things are sharp, and how soft the rest is
  uniform vec4 uNeedle;    // its top, and its direction from there
  uniform vec2 uLift;      // how high it is over the table, and over what its shadow falls on
  uniform vec4 uGhost;     // where the lit blade was at first: two ends
  uniform float uGhostly;
  uniform vec3 uSwept;     // how much of the trace shows, the latest time, and where its middle is
  uniform vec3 uRim;       // which curve is drawn, how strongly, and where its middle is
  uniform vec4 uPins;      // where the rivets of the two fans are
  uniform vec2 uPinned;    // and how much of each shows
  ${NOISE}
  const vec3 GOLD = vec3(1.0, 0.585, 0.175);

  vec2 onScreen(vec3 p) { vec4 s = seenAt(p); return s.xy / s.w * 0.5 + 0.5; }
  float inside(vec2 u) { vec2 e = smoothstep(vec2(0.0), vec2(0.02), min(u, 1.0 - u)); return e.x * e.y; }
  /** Six looks round a small ring hide the steps of a coarse copy */
  vec4 soften(sampler2D t, vec2 u, float r, float coarse) {
    vec4 sum = vec4(0.0);
    vec2 ring = r / uTan;
    for (int i = 0; i < 6; i++) {
      float a = 0.4 + 1.0472 * float(i);
      sum += texture2D(t, u + ring * vec2(cos(a), sin(a)), coarse);
    }
    return sum / 6.0;
  }

  /** Steel: how much of the pixel it fills, which way round it the surface faces, and the place along it */
  vec3 needleAt(vec2 p, vec2 top, vec2 dir, float soft) {
    vec2 q = p - top;
    float s = dot(q, dir), w = dot(q, vec2(-dir.y, dir.x));
    float r = 0.0098 * smoothstep(0.0, 0.014, s) * (1.0 - smoothstep(0.35, 1.0, s) * 0.90) * (1.0 + 0.20 * smoothstep(0.10, 0.05, s));
    float is = smoothstep(soft, -soft, abs(w) - max(r, 0.0)) * smoothstep(-soft, soft, s) * smoothstep(-soft, soft, 1.0 - s);
    float eye = length(vec2(w / 0.0036, (s - clamp(s, 0.034, 0.078)) / 0.0036)) - 1.0;
    is *= smoothstep(-0.2, 0.6, eye + max(0.0, soft * 120.0 - 0.6));
    return vec3(is, clamp(w / max(r, soft), -1.0, 1.0), s);
  }

  void main() {
    vec2 ndc = (vUv * 2.0 - 1.0 - uShift) * uTan;
    vec3 dir = normalize(uAhead + ndc.x * uRight + ndc.y * uUp);
    vec2 slope = dir.xy / -dir.z;
    vec2 Q = uEye.xy + slope * uEye.z;
    vec2 P = uEye.xy + slope * (uEye.z - uHigh);
    float px = 0.6 * length(vec2(length(dFdx(Q)), length(dFdy(Q))));
    float far = uEye.z / -dir.z * dot(dir, uAhead);
    float blur = uFocus.y * max(0.0, abs(far / uFocus.x - 1.0) - 0.05);

    // ---- the ground
    vec2 g = Q / ${REACH} * 0.5 + 0.5;
    vec4 leaf = texture2D(uGround, g, 1.2 * blur);
    vec2 texel = vec2(1.0 / 1024.0, 0.0);
    vec2 bump = vec2(texture2D(uGround, g + texel.xy).b - texture2D(uGround, g - texel.xy).b, texture2D(uGround, g + texel.yx).b - texture2D(uGround, g - texel.yx).b);
    vec3 lamp = normalize(uLamp - vec3(Q, 0.0));
    float fine = (noise(Q * 210.0) - 0.5) * 0.4;
    vec2 d = (Q - uPool);
    float pool = 0.08 + 0.86 * exp(-dot(d, d) * 0.95);
    vec3 n = normalize(vec3(-0.55 * bump + 0.15 * vec2(leaf.a - 0.5, fract(leaf.a * 7.3) - 0.5) + 0.02 * fine, 1.0));
    vec3 back = reflect(dir, n);
    float shine = max(0.0, dot(back, lamp));
    vec3 metal = pow(GOLD, vec3(1.0 + 0.35 * (1.0 - leaf.r))) * (0.13 + 0.46 * leaf.r * max(0.0, dot(n, lamp)) + 0.46 * pow(shine, 6.0) + 0.95 * pow(shine, 44.0));
    vec3 bole = vec3(0.105, 0.030, 0.012) * (0.5 + 0.7 * max(0.0, dot(n, lamp)));
    vec3 c = mix(metal * (0.92 + 0.3 * fine), bole, 0.82 * leaf.g);

    // ---- what the needle has swept, as a wash of colour, and the curve that holds it in raised gold
    if (uSwept.x > 0.0) {
      vec2 u = (Q - vec2(0.0, uSwept.z)) / 1.6 + 0.5;
      vec4 trace = texture2D(uTrace, u) * inside(u);
      if (trace.g > 0.0) {
        float t = trace.r / max(trace.g, 1e-3);
        float line = abs(fract(t * 38.1972) - 0.5);
        float wide = fwidth(t * 38.1972);
        float strokes = smoothstep(0.10 + min(wide, 0.4), 0.02, line) * smoothstep(0.7, 0.2, wide);
        float fresh = exp(-abs(uSwept.y - t) * 2.6);
        float much = trace.g * uSwept.x;
        c *= mix(vec3(1.0), vec3(0.44, 0.105, 0.095), much * (0.62 + 0.25 * fresh));
        c *= 1.0 - 0.45 * strokes * much;
        c += vec3(0.30, 0.10, 0.03) * much * fresh * fresh * 0.5;
      }
    }
    if (uRim.y > 0.0) {
      vec2 q = Q - vec2(0.0, uRim.z);
      float e;
      vec2 outward;
      if (uRim.x < 0.5) { e = length(q) - 0.5; outward = normalize(q); }
      else {
        // This quartic is zero on the deltoid, and dividing it by its slope gives a distance
        vec2 v = 4.0 * vec2(-q.y, q.x);
        float rr = dot(v, v);
        float f = rr * rr + 18.0 * rr - 27.0 - 8.0 * (v.x * v.x * v.x - 3.0 * v.x * v.y * v.y);
        vec2 up = (4.0 * rr + 36.0) * v - 24.0 * vec2(v.x * v.x - v.y * v.y, -2.0 * v.x * v.y);
        e = f / max(length(up), 0.5) / 4.0;
        if (rr > 9.0) e = 1.0;
        outward = normalize(vec2(up.y, -up.x) + 1e-5);
      }
      // Running out to nothing at the three points
      float WIDE = 0.0085 * (uRim.x < 0.5 ? 1.0 : smoothstep(9.0, 7.9, 16.0 * dot(q, q)));
      vec2 fall = normalize(lamp.xy);
      c *= 1.0 - 0.62 * uRim.y * (WIDE / 0.0085) * smoothstep(0.030, 0.0, abs(e + 0.010 * dot(outward, fall)) - 0.3 * WIDE);
      float x = clamp(e / max(WIDE, 1e-4), -1.0, 1.0);
      vec3 m = normalize(vec3(outward * x * 1.5, 1.0));
      vec3 b = reflect(dir, m);
      vec3 raised = GOLD * (0.10 + 0.50 * max(0.0, dot(m, lamp)) + 1.5 * pow(max(0.0, dot(b, lamp)), 14.0)) * (0.9 + 0.25 * noise(Q * 60.0));
      c = mix(c, raised, uRim.y * smoothstep(WIDE + px, WIDE - px, abs(e)));
    }

    // ---- the lamp comes down through the silk and leaves its colours on the gold
    vec2 S = Q + (uLamp.xy - Q) * (uHigh / uLamp.z);
    vec2 s1 = onScreen(vec3(S, uHigh));
    vec4 laid = 0.55 * soften(uDye, s1, 0.0035, 1.6 + blur) + 0.45 * soften(uDye, s1, 0.011, 3.0 + blur);
    laid *= inside(s1);
    float shade = 1.0 - exp(-1.6 * laid.a);
    vec3 stain = exp(-laid.rgb / max(laid.a, 1e-3) * (0.62 + 0.26 * log2(1.0 + laid.a)));
    c *= mix(vec3(1.0), 0.48 * stain + 0.02, shade);
    // Gold turns brown, not grey, as the light fails
    c *= pow(vec3(pool), vec3(1.0, 1.22, 1.5)) * vec3(1.0, 0.94, 0.86);

    // ---- silk
    vec4 silk = uFocus.y > 0.0 ? soften(uSilk, vUv, 0.0024 * blur, blur) : texture2D(uSilk, vUv);
    vec4 dyed = texture2D(uDye, vUv, blur);
    float layers = max(0.0, log2(max(dyed.a, 1.0)));
    vec3 deep = exp(-dyed.rgb / max(dyed.a, 1e-3) * 0.10 * layers);
    vec2 dp = P - uPool;
    c = c * (1.0 - silk.a) + silk.rgb * deep * (0.30 + 0.85 * exp(-dot(dp, dp) * 0.6));

    // ---- where the lit blade came from
    if (uGhostly > 0.0) {
      vec2 e = uGhost.zw - uGhost.xy, q = P - uGhost.xy;
      float s = clamp(dot(q, e) / dot(e, e), 0.0, 1.0);
      float off = length(q - e * s);
      float dash = smoothstep(0.35, 0.5, abs(fract(s * 26.0) - 0.5) * 2.0);
      c *= 1.0 - 0.6 * uGhostly * dash * smoothstep(0.006 + px, 0.001, off);
      c = mix(c, vec3(1.0, 0.86, 0.62), uGhostly * 0.85 * dash * smoothstep(0.0018 + px, 0.0006, off));
    }

    // ---- the pins that hold the fans
    for (int i = 0; i < 2; i++) {
      float much = uPinned[i];
      vec2 q = (P - (i == 0 ? uPins.xy : uPins.zw)) / 0.017;
      float r = length(q);
      if (much <= 0.0 || r > 2.0) continue;
      c *= 1.0 - 0.5 * much * smoothstep(1.9, 0.9, r);
      float up = sqrt(max(0.0, 1.0 - r * r));
      vec3 knob = GOLD * (0.12 + 0.5 * up * up + 1.4 * pow(max(0.0, dot(normalize(vec3(q, up + 0.01)), normalize(vec3(-0.5, 0.45, 0.75)))), 18.0));
      c = mix(c, knob, smoothstep(1.0 + px / 0.017, 1.0 - px / 0.017, r) * much);
    }

    // ---- the needle, over everything, with a shadow that parts from it when it is lifted
    vec2 N = uEye.xy + slope * (uEye.z - uLift.x);
    vec2 T = uEye.xy + slope * (uEye.z - uLift.x + uLift.y);
    T += (uLamp.xy - T) * (uLift.y / uLamp.z);
    float soft = 1.5 * px + 0.004 * blur;
    float dark = needleAt(T, uNeedle.xy, uNeedle.zw, soft + 0.002 + 0.05 * uLift.y).x;
    c *= 1.0 - 0.72 * dark / (1.0 + 6.0 * uLift.y);
    vec3 is = needleAt(N, uNeedle.xy, uNeedle.zw, soft);
    if (is.x > 0.0) {
      vec2 side = vec2(-uNeedle.w, uNeedle.z);
      vec3 m = vec3(side * is.y, sqrt(max(0.0, 1.0 - is.y * is.y)));
      vec3 b = reflect(dir, m);
      float lampward = max(0.0, dot(b, normalize(uLamp - vec3(N, 0.0))));
      // Polished steel shows a dark room, a band of sky from the window, and the lamp
      vec3 steel = mix(vec3(0.030, 0.026, 0.028), vec3(0.50, 0.56, 0.66), smoothstep(-0.15, 0.75, dot(b.xy, normalize(vec2(-0.5, 0.8))) + 0.35 * b.z));
      steel += vec3(1.0, 0.92, 0.80) * (0.55 * pow(lampward, 6.0) + 2.0 * pow(lampward, 60.0));
      c = mix(c, steel, is.x);
    }

    // Quiet brown dark behind the words
    float top = smoothstep(uWords.x + 0.16, uWords.x - 0.10, 1.0 - vUv.y), low = smoothstep(uWords.y + 0.12, uWords.y - 0.06, vUv.y);
    float quiet = max(top, low);
    c = mix(c, pow(max(c, 0.0), vec3(1.12)) * vec3(0.20, 0.155, 0.13), quiet);
    gl_FragColor = vec4(max(c, 0.0), 1.0);
  }
`;
