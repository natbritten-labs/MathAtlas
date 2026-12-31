/** Noise for everything that grows or is woven */
const NOISE = /* glsl */ `
  vec3 hash33(vec3 p) {
    p = fract(p * vec3(0.1031, 0.1030, 0.0973));
    p += dot(p, p.yxz + 33.33);
    return fract((p.xxy + p.yxx) * p.zyx);
  }
  float hash21(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * 0.1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }
  float noise3(vec3 p) {
    vec3 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(hash33(i).x, hash33(i + vec3(1,0,0)).x, f.x), mix(hash33(i + vec3(0,1,0)).x, hash33(i + vec3(1,1,0)).x, f.x), f.y),
      mix(mix(hash33(i + vec3(0,0,1)).x, hash33(i + vec3(1,0,1)).x, f.x), mix(hash33(i + vec3(0,1,1)).x, hash33(i + vec3(1,1,1)).x, f.x), f.y), f.z);
  }
  float noise2(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash21(i), hash21(i + vec2(1, 0)), f.x), mix(hash21(i + vec2(0, 1)), hash21(i + 1.0), f.x), f.y);
  }
  float many(vec3 p) { return 0.5 * noise3(p) + 0.25 * noise3(p * 2.03 + 7.1) + 0.15 * noise3(p * 4.1 + 3.3) + 0.1 * noise3(p * 8.3); }
  /** Distances to the nearest and second nearest of scattered points */
  vec2 cells(vec3 p) {
    vec3 i = floor(p), f = fract(p);
    vec2 d = vec2(9.0);
    for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) {
      vec3 o = vec3(x, y, z);
      vec3 r = o + 0.15 + 0.7 * hash33(i + o) - f;
      float l = dot(r, r);
      if (l < d.x) d = vec2(l, d.x); else if (l < d.y) d.y = l;
    }
    return sqrt(d);
  }
`;

/** The one soft light: a tall window high on the left, and what it does to a surface */
const LIGHT = /* glsl */ `
  uniform vec3 uWindow, uAcross, uUp;  // middle of the window, and its half sides
  uniform mat4 uSun;                   // from the world to the window's view of it
  uniform highp sampler2D uDepth;      // 1 / distance from the window
  uniform vec2 uSpread;                // tangent of half the angle the window's view covers, and size of the map
  uniform float uDay;
  uniform vec4 uPool;                  // middle and reach of the light on the table
  uniform float uOpen; // 0 while the light falls on one orange only, 1 when the whole table is lit
  uniform vec3 uEye;
  uniform vec4 uBalls[3];              // the fruits: middle and radius
  const vec3 DAYLIGHT = vec3(1.0, 0.87, 0.67);
  const vec3 ORANGE = vec3(0.95, 0.30, 0.03);

  vec3 edgeTerm(vec3 a, vec3 b) {
    float c = clamp(dot(a, b), -0.9999, 0.9999), t = acos(c);
    return cross(a, b) * t / sin(t);
  }
  /** Shutters let the light reach only a part of the table */
  float pool(vec3 p) {
    vec2 q = (p.xz - uPool.xy) / uPool.zw;
    float d = dot(q, q);
    return 0.012 * uOpen + 0.988 * pow(1.0 + d * d * (0.45 + 0.55 * d), uOpen * 2.0 - 3.0);
  }
  vec3 arriving(vec3 p) {
    vec3 a = normalize(uWindow - uAcross - uUp - p), b = normalize(uWindow + uAcross - uUp - p);
    vec3 c = normalize(uWindow + uAcross + uUp - p), d = normalize(uWindow - uAcross + uUp - p);
    return (edgeTerm(a, b) + edgeTerm(b, c) + edgeTerm(c, d) + edgeTerm(d, a)) / 6.2832 * pool(p);
  }
  /** Light from the whole window on a surface that faces n. The part below the horizon falls away softly. */
  float facing(vec3 f, vec3 n) {
    float l = length(f);
    return max(0.0, (l * l + dot(f, n)) / (l + 1.0));
  }
  float grainAt(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
  /** Soft shadow of a wide window: sharp where the thing that casts it is near, and softer further away */
  float shadow(vec3 p, vec3 n) {
    vec4 q = uSun * vec4(p + n * 0.006, 1.0);
    vec2 uv = q.xy / q.w * 0.5 + 0.5;
    if (max(abs(uv.x - 0.5), abs(uv.y - 0.5)) > 0.485) return 1.0;
    float here = 1.0 / q.w;
    vec3 off = p - uWindow;
    float away = min(dot(off, n), -0.12 * length(off));
    vec2 tilt = 2.0 * uSpread.x * vec2(dot(normalize(uAcross), n), dot(normalize(uUp), n)) / away;
    float slack = 0.012 * here * here * clamp(length(off) / -away, 1.0, 4.0);
    vec2 size = vec2(length(uAcross), length(uUp)) / (2.0 * uSpread.x);
    float spin = 6.2832 * grainAt(gl_FragCoord.xy);
    float block = 0.0, hits = 0.0;
    for (int i = 0; i < 14; i++) {
      float r = sqrt((float(i) + 0.5) / 14.0), a = float(i) * 2.39996 + spin;
      vec2 at = uv + size * 0.035 * r * vec2(cos(a), sin(a));
      at = (floor(at * uSpread.y) + 0.5) / uSpread.y;
      float d = texture2D(uDepth, at).r;
      if (d > here + dot(tilt, at - uv) + slack) { block += d; hits += 1.0; }
    }
    if (hits < 0.5) return 1.0;
    vec2 wide = max(size * clamp(block / hits - here, 0.0, 0.035), vec2(1.2 / uSpread.y));
    float lit = 0.0;
    for (int i = 0; i < 26; i++) {
      float r = sqrt((float(i) + 0.5) / 26.0), a = float(i) * 2.39996 + spin;
      vec2 at = uv + wide * r * vec2(cos(a), sin(a));
      at = (floor(at * uSpread.y) + 0.5) / uSpread.y;
      lit += step(texture2D(uDepth, at).r, here + dot(tilt, at - uv) + slack);
    }
    return lit / 26.0;
  }
  /** Light that the fruits throw on what lies beside them */
  vec3 thrown(vec3 p, vec3 n) {
    vec3 back = vec3(0.0), way = normalize(uWindow - p);
    for (int i = 0; i < 3; i++) {
      vec3 d = uBalls[i].xyz - p;
      float l = length(d), r = uBalls[i].w;
      if (r <= 0.0 || l < r * 1.02) continue;
      d /= l;
      float seen = clamp(dot(n, d) * 0.85 + 0.15, 0.0, 1.0) * r * r / (l * l);
      // The lit side sends light back, and a little comes through the fruit on the far side
      back += ORANGE * seen * (0.10 * max(0.0, dot(-d, way)) + 0.030 * pow(max(0.0, dot(d, way)), 2.0) + 0.008) * pool(uBalls[i].xyz);
    }
    return back * mix(pool(p), 1.0, uOpen);
  }
  /** The dark of the room, less what the fruits hide of it */
  vec3 dim(vec3 p, vec3 n) {
    vec3 c = vec3(0.0022, 0.0016, 0.0011) * (0.7 + 0.5 * n.y) + vec3(0.0078, 0.0050, 0.0028) * pow(max(0.0, dot(n, vec3(0.70, 0.30, 0.65))), 1.5);
    for (int i = 0; i < 3; i++) {
      vec3 d = uBalls[i].xyz - p;
      float l = length(d), r = uBalls[i].w;
      if (r > 0.0 && l > r * 1.02) c *= 1.0 - clamp(dot(n, d / l) * 0.9 + 0.1, 0.0, 1.0) * r * r / (l * l);
    }
    return c * mix(pool(p), 1.0, 0.25 * uOpen) + thrown(p, n);
  }
  /** What a shiny surface sees: the window with its bars, and a dim room */
  vec3 around(vec3 p, vec3 d, float blur) {
    vec3 c = mix(vec3(0.004, 0.005, 0.004), vec3(0.016, 0.011, 0.007), smoothstep(-0.3, 0.5, d.y)) * mix(pool(p), 1.0, uOpen);
    vec3 n = normalize(cross(uAcross, uUp));
    float t = dot(uWindow - p, n) / dot(d, n);
    if (t > 0.0) {
      vec3 q = p + d * t - uWindow;
      vec2 w = vec2(dot(q, uAcross) / dot(uAcross, uAcross), dot(q, uUp) / dot(uUp, uUp));
      float e = 0.03 + blur;
      vec2 in2 = 1.0 - smoothstep(1.0 - e, 1.0 + e, abs(w));
      float bars = mix(smoothstep(0.03, 0.03 + e, abs(w.x)), 1.0, clamp(blur * 2.5, 0.0, 1.0));
      bars *= mix(smoothstep(0.02, 0.02 + e, abs(abs(w.y) - 0.34)), 1.0, clamp(blur * 2.5, 0.0, 1.0));
      c += DAYLIGHT * in2.x * in2.y * bars * 11.0 * pool(p) / (1.0 + 1.2 * blur);
    }
    return c;
  }
  /** Bright places level off, and keep their colour */
  vec3 level(vec3 c, float top) {
    float m = max(c.r, max(c.g, c.b)), low = 0.55 * top, room = top - low;
    return m > low ? c * (low + room * (1.0 - exp((low - m) / room))) / m : c;
  }
  vec4 tame(vec3 c) { return vec4(level(c, 1.7), 1.0); }
  vec3 sunlight(vec3 p, vec3 n, float sun) { return DAYLIGHT * uDay * facing(arriving(p), n) * sun; }
`;

export const BAKE_VERTEX = /* glsl */ `
  varying vec3 vWay;
  void main() { vWay = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`;
/** Three skins, worked out once for every direction from the middle of the fruit: slope of the relief, and a mark */
const bake = (body: string) => /* glsl */ `
  precision highp float;
  varying vec3 vWay;
  ${NOISE}
  ${body}
  void main() {
    vec3 p = normalize(vWay);
    vec2 h = relief(p);
    float e = 0.0011;
    vec3 g = vec3(relief(normalize(p + vec3(e, 0, 0))).x, relief(normalize(p + vec3(0, e, 0))).x, relief(normalize(p + vec3(0, 0, e))).x) - h.x;
    g /= e;
    gl_FragColor = vec4(g - dot(g, p) * p, h.y);
  }
`;
export const ZEST_BAKE = bake(/* glsl */ `
  vec2 relief(vec3 p) {
    vec3 q = p + 0.02 * (vec3(noise3(p * 9.0), noise3(p * 9.0 + 5.0), noise3(p * 9.0 + 11.0)) - 0.5);
    float big = cells(q * 21.0).x, little = cells(q * 37.0 + 4.0).x;
    float a = exp(-pow(big / 0.30, 2.0)), b = exp(-pow(little / 0.27, 2.0));
    float h = -0.0066 * a - 0.0024 * b + 0.022 * noise3(p * 3.1) + 0.008 * noise3(p * 7.0) + 0.0022 * noise3(p * 30.0);
    // The skin is drawn in a little round the stem and the other end
    h -= 0.03 * exp(-pow(acos(clamp(p.y, -1.0, 1.0)) / 0.17, 2.0));
    return vec2(h, max(a, 0.6 * b));
  }
`);
export const PITH_BAKE = bake(/* glsl */ `
  vec2 relief(vec3 p) {
    vec3 w = p + 0.10 * (vec3(noise3(p * 6.0), noise3(p * 6.0 + 5.0), noise3(p * 6.0 + 11.0)) - 0.5);
    vec2 c = cells(w * vec3(8.0, 5.0, 8.0));
    float net = 1.0 - smoothstep(0.0, 0.16, c.y - c.x);
    vec2 f = cells(w * 24.0);
    float fine = 1.0 - smoothstep(0.0, 0.22, f.y - f.x);
    float h = 0.0035 * net + 0.0025 * fine + 0.034 * many(p * 9.0) + 0.012 * noise3(p * 34.0) + 0.006 * noise3(p * 80.0);
    return vec2(h, 0.65 * net + 0.35 * fine);
  }
`);
/** Ten segments under a thin skin, with white threads that run along the seams and branch */
export const FLESH_BAKE = bake(/* glsl */ `
  vec2 relief(vec3 p) {
    float turn = atan(p.z, p.x) / 6.2832 * 10.0 + 0.35 * (noise3(p * 2.0) - 0.5) + 0.10 * (noise3(p * 9.0) - 0.5);
    float wide = sqrt(max(0.0, 1.0 - p.y * p.y));
    float seam = abs(fract(turn) - 0.5) * 0.6283 * wide; // distance to the seam
    float line = exp(-pow(seam / (0.012 + 0.016 * noise3(p * 14.0)), 2.0));
    vec3 w = p * vec3(4.6, 2.5, 4.6) + 0.75 * (vec3(noise3(p * 4.0), noise3(p * 4.0 + 5.0), noise3(p * 4.0 + 11.0)) - 0.5);
    vec2 c = cells(w);
    float net = 1.0 - smoothstep(0.012, 0.045 + 0.05 * noise3(p * 11.0), c.y - c.x);
    net *= smoothstep(0.34, 0.6, noise3(p * 5.0 + 20.0));
    vec2 f = cells(w * 2.7 + 3.0);
    float hair = (1.0 - smoothstep(0.0, 0.05, f.y - f.x)) * smoothstep(0.5, 0.75, noise3(p * 7.0 + 40.0));
    float ends = exp(-pow(wide / 0.16, 2.0)) * (0.5 + 0.7 * many(p * 14.0));
    float white = clamp(max(max(0.85 * line, 0.9 * net), max(0.5 * hair, ends)), 0.0, 1.0);
    // The little juice sacs show through the skin as long drops
    float sac = cells(p * vec3(17.0, 7.0, 17.0) + 9.0).x;
    float h = 0.012 * max(net, 0.5 * hair) + 0.012 * line - 0.006 * sac + 0.010 * noise3(p * 6.0);
    return vec2(h, white);
  }
`);

/** The strip of peel: on the ball, on the table, and turning over in between */
const STRIP = /* glsl */ `
  attribute vec3 aAcross;   // on the ball, across the strip
  attribute vec4 aFlat;     // on the table: a point of the middle line, and the direction across
  attribute vec4 aStrip;    // length along the strip, distance off its middle, great circle, layer (0 zest, 1 pith)
  attribute vec2 aKind;     // 0 zest, 1 pith, 2 cut side; which edge
  attribute float aMiddle;  // distance of the middle line from the upper pole
  uniform mat3 uTurn;       // the fruit
  uniform vec3 uCentre;
  uniform vec4 uFront;      // great circle and length where the fruit touches the table, how far the cut has gone, width
  uniform vec4 uLay;        // cos, sin and place of the flat strip on the table
  uniform vec4 uOver;       // how far it has turned over, and the axis: x along, half its length, half its breadth
  uniform float uCurl, uThick;
  varying float vEdge;      // distance to the nearer cut edge
  varying vec3 vPlace, vBall, vBallAcross, vAcross, vNormal;
  varying vec4 vStrip;
  varying vec2 vKind;
  varying vec2 vLaid;       // length laid behind the fruit, middle
  vec2 lay(vec2 p) { return vec2(uLay.x * p.x - uLay.y * p.y, uLay.y * p.x + uLay.x * p.y); }
  vec3 stripNow() {
    vBall = position;
    vBallAcross = aAcross;
    vStrip = aStrip;
    vKind = aKind;
    vLaid = vec2(uFront.y - aStrip.x, aMiddle);
    float off = aStrip.y;
    // The knife leaves a slit
    float cutTo = uFront.z - (aKind.y > 0.0 ? 0.0 : 6.2832);
    float slit = 0.007 * smoothstep(0.0, 0.5, cutTo - aStrip.z);
    float in1 = abs(aKind.y) * min(slit, 0.3 * uFront.w);
    off -= sign(aKind.y) * in1;
    float half1 = 0.5 * uFront.w;
    vEdge = max(0.0, half1 - abs(aStrip.y));
    // The coloured skin draws back from a cut, so the edge is round
    float deep = aStrip.w;
    if (abs(aKind.y) > 0.0) deep = max(deep, 0.34 * smoothstep(0.0, 0.5, cutTo - aStrip.z));
    vec3 place, n, x;
    if (aStrip.z > uFront.x) {
      vec3 b = normalize(position - aAcross * sign(aKind.y) * in1);
      place = uCentre + uTurn * b * (1.0 - uThick * deep);
      n = uTurn * b;
      x = uTurn * aAcross;
    } else {
      float laid = max(0.0, vLaid.x);
      vec3 b = vec3(aFlat.x, 0.0, aFlat.y);
      float far = length(uCentre.xz - lay(aFlat.xy) - uLay.zw);
      float free = uCentre.y > 0.99 ? smoothstep(0.7, 2.4, far) : 1.0;
      float curl = mix(1.0, uCurl * free, smoothstep(0.0, 0.7, laid));
      curl = max(curl, 0.02);
      // Peel springs back a little: it lifts off the cloth here and there, and leans to one side
      float ease = free * smoothstep(0.4, 2.2, laid);
      float lean = ease * 0.20 * (sin(aStrip.x * 0.83 + 0.7) + 0.6 * sin(aStrip.x * 2.1 + 2.0));
      curl *= 1.0 + 0.5 * ease * sin(aStrip.x * 1.37 + 1.0);
      float a = curl * off + lean;
      vec3 side = vec3(aFlat.z, 0.0, aFlat.w);
      n = vec3(0.0, -cos(a), 0.0) + side * sin(a);
      x = side * cos(a) + vec3(0.0, sin(a), 0.0);
      float lift = ease * 0.075 * pow(0.5 + 0.5 * sin(aStrip.x * 0.71 + 2.0 * sin(aStrip.x * 0.23)), 2.0);
      // The height of the lowest edge, whichever side is down
      float down = (1.0 - cos(curl * half1)) / curl, tip = sin(abs(lean)) * half1;
      place = b + side * (sin(a) - sin(lean)) / curl + vec3(0.0, (cos(lean) - cos(a)) / curl + max(0.0, tip - down), 0.0) - n * uThick * deep;
      if (uOver.x > 0.0) {
        float q = smoothstep(0.0, 1.0, uOver.x * 1.45 - 0.45 * (0.5 + 0.5 * (place.x - uOver.y) / uOver.z));
        float r = 3.14159265 * q, mid = 0.5 * uThick;
        float up = down + tip + max(0.0, tip - down);
        vec2 yz = vec2(place.y - mid, place.z);
        place.y = mid + yz.x * cos(r) + yz.y * sin(r) + uOver.w * abs(sin(r)) + up * smoothstep(0.5, 1.0, q);
        place.z = yz.y * cos(r) - yz.x * sin(r);
        n = vec3(n.x, n.y * cos(r) + n.z * sin(r), n.z * cos(r) - n.y * sin(r));
        x = vec3(x.x, x.y * cos(r) + x.z * sin(r), x.z * cos(r) - x.y * sin(r));
      }
      place.y += lift;
      place.xz = lay(place.xz) + uLay.zw;
      n.xz = lay(n.xz);
      x.xz = lay(x.xz);
    }
    vPlace = place;
    vNormal = n;
    vAcross = x;
    return place;
  }
`;
/** Where the peel has come apart, because its edges are too short for the table */
const SPLITS = /* glsl */ `
  uniform float uSplit; // how far apart the splits are
  uniform vec4 uFront;
  /**
   * Distance to the nearest split, less half its opening. Each side has its own splits, three to a stretch, at uneven places
   * and of uneven depth. However they share it, at every distance from the middle they open by what is missing there.
   */
  float split(vec4 s, vec2 laid) {
    if (laid.x <= 0.0) return 1.0;
    float off = s.y, wide = sin(laid.y) + off * cos(laid.y);
    float left = 1.0 - sin(laid.y + off) / max(wide, 1e-4);
    float far = 2.0 * abs(off) / uFront.w, span = 3.0 * uSplit;
    float k = floor(s.x / span), best = 1.0, turn = off > 0.0 ? 17.0 : 5.0;
    float gone = smoothstep(0.1, 1.3, laid.x);
    for (float i = -1.0; i <= 1.0; i++) {
      vec3 h = fract(sin((k + i) * vec3(91.7, 57.3, 33.1) + turn) * 4375.5);
      vec3 g = fract(sin((k + i) * vec3(41.3, 77.9, 19.7) + 2.0 * turn) * 2713.7);
      // One goes deep, the others only part of the way
      vec3 share = vec3(1.0, 0.9 * g.y * smoothstep(0.35 + 0.35 * h.x, 1.0, far), 0.7 * g.z * smoothstep(0.55 + 0.25 * h.y, 1.0, far));
      share /= share.x + share.y + share.z;
      vec3 at = (k + i + (vec3(0.0, 1.0, 2.0) + 0.12 + 0.76 * g.zxy) / 3.0) * span;
      at += (h - 0.5) * 0.35 * off + 0.012 * sin(off * 31.0 + h * 40.0) + 0.006 * sin(off * 77.0 + g * 60.0);
      vec3 d = abs(s.x - at) * wide / max(sin(laid.y), 1e-3) - 0.5 * span * left * gone * share + 0.03 * smoothstep(0.0022, 0.0, 0.5 * span * left * share);
      best = min(best, min(d.x, min(d.y, d.z)));
    }
    return best;
  }
`;

export const PEEL_VERTEX = /* glsl */ `
  ${STRIP}
  void main() { gl_Position = projectionMatrix * viewMatrix * vec4(stripNow(), 1.0); }
`;
export const PEEL_DEPTH_VERTEX = /* glsl */ `
  ${STRIP}
  varying float vFar;
  void main() { gl_Position = projectionMatrix * viewMatrix * vec4(stripNow(), 1.0); vFar = gl_Position.w; }
`;
export const PEEL_DEPTH_FRAGMENT = /* glsl */ `
  precision highp float;
  varying float vFar;
  varying vec4 vStrip;
  varying vec2 vLaid;
  ${SPLITS}
  void main() {
    if (split(vStrip, vLaid) < 0.0) discard;
    gl_FragColor = vec4(1.0 / vFar, 0.0, 0.0, 1.0);
  }
`;
export const DEPTH_VERTEX = /* glsl */ `
  varying float vFar;
  void main() { gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0); vFar = gl_Position.w; }
`;
export const DEPTH_FRAGMENT = /* glsl */ `
  varying float vFar;
  void main() { gl_FragColor = vec4(1.0 / vFar, 0.0, 0.0, 1.0); }
`;

/** How the outside of an orange and its pith look */
const SKIN = /* glsl */ `
  uniform samplerCube uZest, uPith;
  vec3 zest(vec3 p, vec3 n, vec3 v, vec3 ball, vec3 slope, float pore, float sun) {
    vec3 m = normalize(n - 1.35 * slope);
    vec3 way = normalize(uWindow - p);
    vec3 f = arriving(p);
    float blotch = smoothstep(0.2, 0.8, noise3(ball * 2.3 + 3.0)), fine = noise3(ball * 9.0);
    vec3 base = mix(vec3(0.80, 0.115, 0.0015), vec3(0.96, 0.285, 0.008), 0.65 * blotch + 0.35 * fine);
    // Less ripe towards both ends
    float raw = smoothstep(0.70, 1.0, abs(ball.y) + 0.22 * (noise3(ball * 3.7 + 11.0) - 0.5));
    base = mix(base, vec3(0.88, 0.40, 0.015), 0.75 * raw);
    base = mix(base, vec3(0.36, 0.34, 0.025), 0.62 * smoothstep(0.90, 1.0, abs(ball.y) + 0.10 * (fine - 0.5)));
    base = mix(base, vec3(0.30, 0.13, 0.02), 0.5 * smoothstep(0.80, 0.86, noise3(ball * 19.0 + 5.0)));
    base *= 1.0 - 0.45 * pore;
    float lit = facing(f, m) * sun, wrap = facing(f, normalize(n + 0.55 * way));
    vec3 c = base * DAYLIGHT * uDay * lit;
    c += vec3(0.55, 0.07, 0.0) * 0.06 * uDay * max(0.0, wrap - facing(f, n)) * (0.35 + 0.65 * sun);
    c = level(c + base * dim(p, m) * uDay, 0.95);
    float nv = max(dot(m, v), 0.0);
    float shine = 0.045 + 0.5 * pow(1.0 - max(dot(n, v), 0.0), 5.0);
    float open = mix(0.12, 1.0, sun) * step(0.0, nv);
    float small = smoothstep(0.004, 0.018, length(fwidth(ball)));
    // Wax: a wide sheen, and in it the window itself, broken up by the pores
    c += shine * around(p, reflect(-v, normalize(n - 0.45 * slope)), 0.75) * uDay * 0.16 * open;
    c += shine * around(p, reflect(-v, normalize(n - (0.85 - 0.45 * small) * slope)), 0.12 + 0.25 * small) * uDay * 0.24 * open * (1.0 - 0.5 * pore);
    return c;
  }
  vec3 pith(vec3 p, vec3 n, vec3 v, vec3 slope, float net, float sun) {
    vec3 m = normalize(n + 0.9 * slope);
    vec3 way = normalize(uWindow - p);
    vec3 f = arriving(p);
    vec3 base = mix(vec3(0.86, 0.72, 0.49), vec3(0.95, 0.91, 0.82), 0.7 + 0.3 * net);
    vec3 c = base * DAYLIGHT * uDay * (facing(f, m) * 0.85 + 0.15 * facing(f, normalize(n + way))) * sun;
    c += base * vec3(0.9, 0.58, 0.30) * 0.09 * uDay * length(f) * (0.3 + 0.7 * sun);
    return level(c + base * dim(p, m) * uDay, 0.95);
  }
`;
export const PEEL_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec3 vPlace, vBall, vBallAcross, vAcross, vNormal;
  varying vec4 vStrip;
  varying vec2 vKind;
  varying vec2 vLaid;
  varying float vEdge;
  ${NOISE}
  ${LIGHT}
  ${SPLITS}
  ${SKIN}
  void main() {
    float near = split(vStrip, vLaid);
    // Part of a pixel may be open: the samples in it are shared out
    float whole = clamp(near / max(fwidth(near), 1e-5) + 0.5, 0.0, 1.0);
    if (whole <= 0.0) discard;
    vec3 v = normalize(uEye - vPlace);
    vec3 n = normalize(vNormal), x = normalize(vAcross), y = cross(x, n);
    vec3 b = normalize(vBall), bx = normalize(vBallAcross), by = cross(bx, b);
    float sun, side = step(1.5, vKind.x);
    vec3 c;
    if (vKind.x < 0.5) {
      sun = shadow(vPlace, n);
      vec4 s = textureCube(uZest, b);
      c = zest(vPlace, n, v, b, dot(s.xyz, bx) * x + dot(s.xyz, by) * y, s.a, sun);
      // At the rim the skin is thin and light comes through it, and a tear shows the pith
      vec3 f = arriving(vPlace);
      float thin = smoothstep(0.045, 0.0, vEdge) * step(0.0, vLaid.x);
      c += thin * vec3(1.0, 0.36, 0.03) * uDay * length(f) * 0.30 * (0.35 + 0.65 * sun);
      float torn = smoothstep(0.016, 0.003, near) * step(0.0, vLaid.x);
      c = mix(c, vec3(0.90, 0.74, 0.50) * (sunlight(vPlace, n, sun) + dim(vPlace, n) * uDay), 0.42 * torn);
    } else {
      vec3 face = side > 0.5 ? x * sign(vKind.y) : -n;
      sun = shadow(vPlace, face);
      vec4 s = textureCube(uPith, b * vec3(1.0, 1.0 + 0.3 * side * vStrip.w, 1.0));
      vec3 slope = dot(s.xyz, bx) * x + dot(s.xyz, by) * y;
      c = pith(vPlace, face, v, side > 0.5 ? 0.5 * slope : slope, s.a, sun);
      // The coloured skin is thin, and it shines through at the rim
      float rim = side * smoothstep(0.50, 0.36, vStrip.w + 0.10 * (s.a - 0.5));
      float edge = (1.0 - side) * smoothstep(0.035, 0.0, 0.5 * uFront.w - abs(vStrip.y));
      vec3 oil = vec3(0.95, 0.30, 0.012) * (sunlight(vPlace, face, sun) + dim(vPlace, face) * uDay + 0.05 * uDay * vec3(1.0, 0.8, 0.6) * sun);
      c = mix(c, oil, max(rim, 0.35 * edge));
      c *= mix(0.75, 1.0, smoothstep(0.0, 0.012, near));
      // Light comes through the thin cut side
      c += side * vec3(0.95, 0.55, 0.20) * uDay * length(arriving(vPlace)) * 0.13 * (0.3 + 0.7 * sun);
    }
    gl_FragColor = vec4(tame(c).rgb, whole);
  }
`;

export const BALL_VERTEX = /* glsl */ `
  varying vec3 vPlace, vBall, vNormal;
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.0);
    vPlace = w.xyz;
    vBall = position;
    vNormal = mat3(modelMatrix) * normal;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;
export const WHOLE_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec3 vPlace, vBall, vNormal;
  uniform mat3 uTurn;
  ${NOISE}
  ${LIGHT}
  ${SKIN}
  void main() {
    vec3 b = normalize(vBall), n = normalize(vNormal);
    vec4 s = textureCube(uZest, b);
    gl_FragColor = vec4(min(zest(vPlace, n, normalize(uEye - vPlace), b, uTurn * s.xyz, s.a, shadow(vPlace, n)), vec3(2.2)), 1.0);
  }
`;
export const FLESH_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec3 vPlace, vBall, vNormal;
  uniform mat3 uTurn;
  uniform samplerCube uFlesh;
  ${NOISE}
  ${LIGHT}
  void main() {
    vec3 p = vPlace, v = normalize(uEye - p), b = normalize(vBall), n = normalize(vNormal);
    vec4 s = textureCube(uFlesh, b);
    vec3 slope = uTurn * s.xyz, m = normalize(n - 1.1 * slope);
    float white = s.a, sun = shadow(p, n);
    vec3 way = normalize(uWindow - p), f = arriving(p);
    float film = noise3(b * 4.0 + 9.0) * 0.6 + 0.4 * noise3(b * 13.0);
    vec3 juice = mix(vec3(0.86, 0.150, 0.002), vec3(0.95, 0.30, 0.012), film);
    vec3 skin = mix(juice, vec3(0.93, 0.66, 0.34), clamp(0.72 * white + 0.05 * smoothstep(0.5, 0.85, film), 0.0, 1.0));
    vec3 c = skin * DAYLIGHT * uDay * facing(f, m) * sun * 0.95;
    // Light crosses the fruit and comes out again, redder and weaker the longer its way was
    float chord = 1.9 * max(0.0, dot(n, -way)) + 0.10 + 0.25 * film;
    float seam = 1.0 - 0.55 * white;
    c += exp(-chord * vec3(0.95, 2.7, 7.0)) * vec3(1.0, 0.50, 0.12) * uDay * length(f) * (0.37 - 0.16 * max(0.0, dot(n, way))) * seam * (0.35 + 0.65 * max(sun, step(0.0, dot(n, -way))));
    c = level(c + skin * dim(p, m) * uDay * 1.3, 1.0);
    // Moist: a film of juice over everything
    float shine = 0.05 + 0.65 * pow(1.0 - max(dot(n, v), 0.0), 5.0), open = mix(0.12, 1.0, sun);
    c += shine * around(p, reflect(-v, normalize(n - 0.30 * slope)), 0.02) * uDay * 0.50 * open * (1.0 - 0.4 * white);
    c += shine * around(p, reflect(-v, normalize(n - 0.55 * slope)), 0.55) * uDay * 0.14 * open;
    gl_FragColor = tame(c);
  }
`;

/** Velvet in long folds. Where the peel goes, their crests are level and only the valleys sink; further out they rise. */
const FOLDS = /* glsl */ `
  uniform vec4 uFlat;  // half the size of the level part, and its middle
  uniform vec3 uClear; // the paper lies level too
  float crest(float x) { float r = 1.0 - sqrt((2.0 * x - 1.0) * (2.0 * x - 1.0) + 0.012); return r * r * (1.6 - 0.6 * r); }
  float folds(vec2 p) {
    vec2 q = abs(p - uFlat.zw) / uFlat.xy;
    float out1 = smoothstep(0.90, 1.45, pow(pow(q.x, 5.0) + pow(q.y, 5.0), 0.2)) * smoothstep(uClear.z, uClear.z * 1.7, length(p - uClear.xy));
    vec2 w = p + 0.9 * vec2(noise2(p * 0.33 + 5.0), noise2(p * 0.33 + 31.0));
    float a = crest(noise2(vec2(0.82 * w.x + 0.57 * w.y, 0.82 * w.y - 0.57 * w.x) * vec2(0.20, 0.72)));
    float b = crest(noise2(vec2(0.45 * w.x - 0.89 * w.y, 0.45 * w.y + 0.89 * w.x) * vec2(0.24, 1.15) + 40.0));
    b *= 0.72;
    float h = 0.5 * (a + b + sqrt((a - b) * (a - b) + 0.01)) + 0.18 * a * b;
    return mix(0.17 * (min(h, 1.0) - 1.0), 0.95 * h - 0.10, out1);
  }
`;
export const CLOTH_VERTEX = /* glsl */ `
  ${NOISE}
  ${FOLDS}
  varying vec3 vPlace;
  varying float vFar;
  void main() {
    vPlace = position;
    vPlace.y += folds(position.xz);
    gl_Position = projectionMatrix * viewMatrix * vec4(vPlace, 1.0);
    vFar = gl_Position.w;
  }
`;
export const CLOTH_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec3 vPlace;
  ${NOISE}
  ${FOLDS}
  ${LIGHT}
  void main() {
    vec2 p = vPlace.xz;
    vec3 v = normalize(uEye - vPlace), way = normalize(uWindow - vPlace);
    float e = 0.035, h0 = folds(p);
    vec2 slope = vec2(folds(p + vec2(e, 0.0)) - h0, folds(p + vec2(0.0, e)) - h0) / e;
    vec3 n = normalize(vec3(-slope.x, 1.0, -slope.y));
    // The pile: short hairs, brushed this way and that
    float near = 1.0 - smoothstep(0.004, 0.022, length(fwidth(p)));
    vec2 hair = vec2(noise2(p * vec2(95.0, 60.0)), noise2(p * vec2(60.0, 95.0) + 50.0)) - 0.5;
    float brushed = noise2(p * 1.1 + 3.0) * 0.6 + 0.4 * noise2(p * 3.7);
    vec3 m = normalize(n + near * 0.75 * vec3(hair.x, 0.0, hair.y));
    vec3 f = arriving(vPlace);
    float sun = shadow(vPlace, n), lit = facing(f, m) * sun;
    vec3 base = mix(vec3(0.0022, 0.0066, 0.0044), vec3(0.0050, 0.0130, 0.0082), brushed);
    vec3 c = base * (DAYLIGHT * uDay * lit * 1.1 + dim(vPlace, n) * uDay);
    // Velvet is dark where you look into the pile, and light where a fold shows it from the side
    float side = pow(1.0 - max(dot(m, v), 0.0), 3.2), toward = pow(max(dot(m, normalize(vec3(way.x, 0.35, way.z))), 0.0), 2.5);
    c += vec3(0.125, 0.148, 0.074) * DAYLIGHT * uDay * length(f) * sun * (0.55 * side + 0.42 * toward * toward) * (0.6 + 0.8 * brushed);
    c += vec3(0.055, 0.050, 0.035) * thrown(vPlace, n) * uDay * 1.1;
    gl_FragColor = vec4(c, 1.0);
  }
`;

/** Small plain things: thread, pearl, twig, horn, brass, steel */
export const PLAIN_VERTEX = /* glsl */ `
  varying vec3 vPlace, vNormal, vOwn;
  varying vec2 vUv;
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.0);
    vPlace = w.xyz;
    vOwn = position;
    vNormal = mat3(modelMatrix) * normal;
    vUv = uv;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;
export const PLAIN_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec3 vPlace, vNormal, vOwn;
  varying vec2 vUv;
  uniform vec3 uBase;
  uniform vec4 uKind; // shine, blur of what it mirrors, metal, pattern (1 twisted thread, 2 horn, 3 brushed steel, 4 bark)
  ${NOISE}
  ${LIGHT}
  void main() {
    vec3 n = normalize(vNormal), v = normalize(uEye - vPlace), base = uBase;
    if (!gl_FrontFacing) n = -n;
    if (uKind.w == 1.0) base *= 0.45 + 0.55 * abs(sin(vUv.x * 90.0 + vUv.y * 6.2832));
    if (uKind.w == 2.0) base *= mix(vec3(0.10, 0.07, 0.05), vec3(1.6, 1.3, 0.9), smoothstep(0.30, 0.72, many(vOwn * vec3(1.3, 7.0, 7.0))));
    if (uKind.w == 3.0) n = normalize(n + 0.030 * (noise3(vOwn * vec3(1.3, 1.0, 3.0)) - 0.5));
    if (uKind.w == 4.0) { base *= 0.5 + many(vOwn * vec3(30.0, 9.0, 30.0)); n = normalize(n + 0.5 * (noise3(vOwn * 40.0) - 0.5)); }
    float sun = shadow(vPlace, n);
    vec3 c = base * (1.0 - uKind.z) * (sunlight(vPlace, n, sun) + dim(vPlace, n) * uDay);
    vec3 r = reflect(-v, n);
    vec3 seen = around(vPlace, r, uKind.y) * mix(0.25, 1.0, sun);
    // Polished metal mirrors the fruit beside it, and the cloth
    if (uKind.z > 0.0) {
      // The room is all but black in it, and only the window is bright
      seen *= 0.10 + 0.90 * smoothstep(0.02, 0.12, seen.r);
      if (r.y < 0.0) seen = vec3(0.001, 0.002, 0.0015);
      for (int i = 0; i < 3; i++) {
        vec3 o = vPlace - uBalls[i].xyz;
        float b = dot(o, r), h = b * b - dot(o, o) + uBalls[i].w * uBalls[i].w;
        if (h > 0.0 && b < 0.0) {
          vec3 q = vPlace + r * (-b - sqrt(h)), m = normalize(q - uBalls[i].xyz);
          seen = mix(seen, ORANGE * (0.006 + facing(arriving(q), m) * 1.4 + 0.25 * length(arriving(q)) * exp(-2.0 * max(0.0, dot(m, -normalize(uWindow - q))))), smoothstep(0.0, 0.10, h));
        }
        // Fine scratches spread the mirrored fruit out along the blade
        float l = length(o);
        seen += ORANGE * 0.35 * length(arriving(uBalls[i].xyz)) * pow(max(0.0, dot(-o / l, normalize(r - vec3(0.0, 0.45, 0.0)))), 5.0) * uBalls[i].w * uBalls[i].w / (l * l);
      }
    }
    if (uKind.w == 3.0) {
      // Hammered flat by hand, so one part of it leans to the window and gleams softly
      float g = (vUv.x - 0.30 + 0.6 * vUv.y) / 0.20;
      seen += 0.016 * exp(-g * g) * around(vPlace, reflect(-v, normalize(n + vec3(-0.55, 0.0, 0.10))), 0.9) * mix(0.25, 1.0, sun);
    }
    vec3 tint = mix(vec3(1.0), uBase, uKind.z);
    c += tint * seen * uDay * 0.32 * (uKind.x + (1.0 - uKind.x) * 0.7 * pow(1.0 - max(dot(n, v), 0.0), 5.0));
    // The ground edge is round enough to find the window from any side
    if (uKind.w == 3.0) c += DAYLIGHT * uDay * length(arriving(vPlace)) * sun * 0.9 * smoothstep(0.026, 0.008, vUv.y + 0.23 - 0.28 * pow(vUv.x, 2.6));
    gl_FragColor = tame(c);
  }
`;
export const LEAF_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec3 vPlace, vNormal, vOwn;
  varying vec2 vUv; // along the leaf, and from −1 to 1 across it
  ${NOISE}
  ${LIGHT}
  void main() {
    vec3 n = normalize(vNormal), v = normalize(uEye - vPlace);
    float under = gl_FrontFacing ? 0.0 : 1.0;
    n *= 1.0 - 2.0 * under;
    float y = abs(vUv.y), rib = vUv.x * 9.0 - y * 2.4;
    float vein = max(smoothstep(0.05, 0.0, y), 0.7 * smoothstep(0.10, 0.0, abs(fract(rib) - 0.5)) * smoothstep(1.0, 0.7, y));
    float net = cells(vec3(vUv.x * 34.0, vUv.y * 13.0, 1.0)).x;
    vec3 base = mix(vec3(0.018, 0.070, 0.010), vec3(0.052, 0.125, 0.018), noise2(vUv * vec2(5.0, 2.0)));
    base = mix(base, vec3(0.16, 0.24, 0.055), 0.55 * vein);
    base = mix(base, vec3(0.13, 0.19, 0.07), 0.6 * under);
    base = mix(base, vec3(0.22, 0.13, 0.03), 0.8 * smoothstep(0.90, 1.0, y + 0.15 * noise2(vUv * 30.0)));
    vec3 m = normalize(n + 0.16 * (net - 0.5) + 0.25 * vec3(cos(rib * 6.2832), 0.0, 0.0) * smoothstep(1.0, 0.2, y));
    float sun = shadow(vPlace, n);
    vec3 c = base * (sunlight(vPlace, m, sun) + dim(vPlace, m) * uDay);
    c += base * vec3(1.6, 2.2, 0.5) * uDay * facing(arriving(vPlace), -n) * 0.55;
    c += (0.045 + 0.4 * pow(1.0 - max(dot(m, v), 0.0), 5.0)) * around(vPlace, reflect(-v, normalize(n + 0.35 * (m - n))), 0.6) * uDay * 0.05 * mix(0.2, 1.0, sun) * (1.0 - 0.7 * under);
    gl_FragColor = tame(c);
  }
`;
/** Half an orange: the cut face */
export const FACE_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec3 vPlace, vNormal, vOwn;
  varying vec2 vUv;
  ${NOISE}
  ${LIGHT}
  void main() {
    vec2 q = vOwn.xz;
    float r = length(q), a = atan(q.y, q.x);
    vec3 n = normalize(vNormal), v = normalize(uEye - vPlace), way = normalize(uWindow - vPlace);
    float wob = 0.10 * (noise2(q * 3.0) - 0.5);
    float turn = (a / 6.2832) * 10.0 + 1.6 * wob;
    float edge = abs(fract(turn) - 0.5), id = floor(turn);
    float wall = (0.5 - edge) * 0.6283 * r;            // distance to the wall between two segments
    float rim = 0.885 + 0.020 * noise2(vec2(a * 5.0, 2.0)) - 0.055 * exp(-pow(wall / 0.045, 2.0));
    float heart = 0.10 + 0.03 * noise2(vec2(a * 3.0, 7.0));
    float in1 = min(min(wall - 0.012, rim - r), r - heart); // how deep inside a segment
    float flesh = smoothstep(0.0, 0.014, in1);
    // Juice sacs: long drops that point to the middle
    vec2 p = vec2(r * 8.5 + 1.3 * hash21(vec2(id, 1.0)), turn * 6.5 * (0.35 + 0.80 * r));
    p.y += 0.35 * noise2(p * vec2(1.0, 0.6));
    vec2 c0 = cells(vec3(p, id));
    float sac = smoothstep(-0.05, 0.42, c0.y - c0.x);
    float e = 0.05;
    vec2 dx = vec2(cells(vec3(p + vec2(e, 0.0), id)).x, cells(vec3(p + vec2(0.0, e), id)).x) - c0.x;
    vec2 out1 = q / max(r, 1e-3);
    vec2 g = (dx.x * out1 + dx.y * vec2(-out1.y, out1.x)) / e;
    // The face lies in the fruit's own plane: carry the slope there
    vec3 ux = normalize(dFdx(vPlace) * dFdy(vOwn.z) - dFdy(vPlace) * dFdx(vOwn.z)), uz;
    ux *= sign(dFdx(vOwn.x) * dFdy(vOwn.z) - dFdy(vOwn.x) * dFdx(vOwn.z));
    uz = cross(ux, n);
    float skin = 0.5 * (noise2(q * 40.0) - 0.5);
    vec3 m = normalize(n + mix(vec3(skin) * 0.25, 0.50 * (g.x * ux + g.y * uz), flesh));
    float sun = shadow(vPlace, n), lit = facing(arriving(vPlace), m) * sun;
    float deep = hash21(floor(p * 1.3) + id);
    vec3 juice = mix(vec3(0.80, 0.105, 0.001), vec3(0.98, 0.34, 0.010), 0.30 + 0.40 * sac + 0.3 * deep);
    vec3 pale = mix(vec3(0.86, 0.62, 0.32), vec3(0.95, 0.84, 0.60), noise2(q * 26.0));
    pale = mix(pale, vec3(0.90, 0.22, 0.006), smoothstep(0.960, 0.975, r));
    vec3 base = mix(pale, juice, flesh);
    vec3 f = arriving(vPlace);
    vec3 c = base * (DAYLIGHT * uDay * lit * mix(0.95, 0.60, flesh) + dim(vPlace, n) * uDay);
    // Light comes in through the side that faces the window, and every sac is a small lens
    float in2 = exp(-1.7 * (0.75 + dot(normalize(vPlace - uBalls[2].xyz), -way) * r));
    vec3 tilt = g.x * ux + g.y * uz, to = way - n * dot(way, n);
    float lens = 0.5 + 0.5 * dot(normalize(tilt + 1e-4), -normalize(to));
    c += mix(0.12, 1.0, flesh) * mix(vec3(1.0, 0.13, 0.002), vec3(1.0, 0.44, 0.035), sac * (0.35 + 0.65 * lens)) * uDay * length(f) * in2 * (0.45 + 0.75 * sac) * (0.35 + 0.65 * sun);
    c = level(c, 1.0);
    // Juice stands on the cut
    float shine = 0.05 + 0.5 * pow(1.0 - max(dot(n, v), 0.0), 5.0), open = mix(0.12, 1.0, sun);
    float wet = noise2(q * 4.0 + 3.0);
    vec3 film = around(vPlace, reflect(-v, normalize(n + flesh * 0.10 * tilt + 0.05 * vec3(wet - 0.5, 0.0, noise2(q * 5.0 + 9.0) - 0.5))), 0.10);
    c += shine * (film * 0.42 + 0.35 * around(vPlace, reflect(-v, m), 0.5)) * uDay * open * mix(0.22, 1.0, flesh);
    gl_FragColor = tame(c);
  }
`;
export const PAPER_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec3 vPlace, vNormal, vOwn;
  varying vec2 vUv;
  uniform sampler2D uInk;
  uniform vec2 uSheet;  // size
  uniform vec4 uAnt;    // place, heading, stride
  ${NOISE}
  ${LIGHT}
  float line(vec2 p, vec2 a, vec2 b, float w) { vec2 d = b - a; return length(p - a - d * clamp(dot(p - a, d) / dot(d, d), 0.0, 1.0)) - w; }
  float ant(vec2 p) {
    float d = min(length((p - vec2(0.052, 0.0)) * vec2(1.0, 1.15)) - 0.017, length((p - vec2(0.012, 0.0)) * vec2(0.75, 1.25)) - 0.014);
    d = min(d, length((p + vec2(0.042, 0.0)) * vec2(0.70, 1.0)) - 0.023);
    for (int i = 0; i < 6; i++) {
      float s = i < 3 ? 1.0 : -1.0, k = float(i % 3) - 1.0;
      float swing = 0.014 * sin(uAnt.w + (mod(float(i), 2.0) + (i < 3 ? 0.0 : 1.0)) * 3.14159);
      vec2 hip = vec2(0.012 + 0.010 * k, 0.0), knee = vec2(0.012 + 0.030 * k + 0.5 * swing, s * 0.034), foot = vec2(0.012 + 0.056 * k + swing, s * 0.058);
      d = min(d, min(line(p, hip, knee, 0.0032), line(p, knee, foot, 0.0022)));
    }
    for (int i = 0; i < 2; i++) { float s = i == 0 ? 1.0 : -1.0; d = min(d, min(line(p, vec2(0.062, 0.0), vec2(0.080, s * 0.018), 0.0018), line(p, vec2(0.080, s * 0.018), vec2(0.104, s * 0.020), 0.0018))); }
    return d;
  }
  void main() {
    vec3 n = normalize(vNormal), v = normalize(uEye - vPlace);
    float back = gl_FrontFacing ? 0.0 : 1.0;
    n *= 1.0 - 2.0 * back;
    vec2 p = (vUv - 0.5) * uSheet;
    float spots = noise2(p * 1.3 + 4.0) * 0.6 + 0.4 * noise2(p * 7.0);
    vec3 base = mix(vec3(0.74, 0.60, 0.38), vec3(0.86, 0.76, 0.56), spots);
    vec2 rim = 0.5 * uSheet - abs(p);
    base *= mix(0.62, 1.0, smoothstep(0.0, 0.22, min(rim.x, rim.y) + 0.05 * noise2(p * 6.0)));
    base *= 1.0 - 0.05 * smoothstep(0.35, 0.5, abs(fract(p.y * 24.0) - 0.5)); // marks of the paper mould
    float ink = texture2D(uInk, vUv).r;
    base = mix(base, vec3(0.055, 0.025, 0.010), (1.0 - back * 0.85) * ink);
    float sun = shadow(vPlace, n);
    vec3 m = normalize(n + 0.10 * (vec3(noise2(p * 60.0), noise2(p * 60.0 + 9.0), noise2(p * 60.0 + 23.0)) - 0.5));
    if (back < 0.5) {
      vec2 q = p - uAnt.xy;
      float c = cos(uAnt.z), s = sin(uAnt.z);
      q = vec2(c * q.x + s * q.y, c * q.y - s * q.x) / 1.55;
      if (length(q) < 0.14) {
        float w = fwidth(q.x) + fwidth(q.y);
        base *= mix(0.55, 1.0, smoothstep(-0.004, 0.022, ant(q - vec2(-0.006, 0.010))));
        base = mix(vec3(0.028, 0.010, 0.006), base, smoothstep(-0.4 * w, 0.5 * w, ant(q)));
      }
    }
    vec3 c = base * (sunlight(vPlace, m, sun) + dim(vPlace, m) * uDay);
    c += base * vec3(1.0, 0.72, 0.42) * uDay * facing(arriving(vPlace), -n) * 0.30 * (1.0 - 0.6 * ink);
    gl_FragColor = tame(c);
  }
`;
/** Oil that sprays from the cut */
export const MIST_VERTEX = /* glsl */ `
  attribute vec4 aDrop; // way it flies, and when it left
  uniform float uNow, uPixel;
  varying float vGlow;
  void main() {
    float age = uNow - aDrop.w;
    vec3 p = position + aDrop.xyz * (1.0 - exp(-3.0 * age)) * 0.42 - vec3(0.0, 0.32 * age * age, 0.0);
    vGlow = age < 0.0 || age > 1.3 || p.y < 0.0 ? 0.0 : (1.0 - age / 1.3) * smoothstep(0.0, 0.05, age);
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
    gl_PointSize = max(1.0, uPixel * 0.013 / gl_Position.w);
  }
`;
export const MIST_FRAGMENT = /* glsl */ `
  varying float vGlow;
  uniform float uDay;
  void main() {
    float r = length(gl_PointCoord - 0.5) * 2.0;
    if (vGlow <= 0.0 || r > 1.0) discard;
    gl_FragColor = vec4(vec3(1.0, 0.72, 0.36) * vGlow * (1.0 - r * r) * 0.030 * uDay, 1.0);
  }
`;
