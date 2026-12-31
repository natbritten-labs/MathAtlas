/** The sky over the marsh, and what the water makes of it. Colours are linear light. */
const SKY = /* glsl */ `
  uniform sampler2D uCloud;     // fine-grained, soft noise that repeats
  uniform float uTime;
  const vec2 SUN = vec2(0.33, -0.012); // to the right of straight ahead, still below the horizon

  vec3 sky(vec3 d) {
    float up = max(d.y, 0.0);
    float round = atan(d.x, -d.z);
    vec3 c = mix(vec3(0.780, 0.565, 0.470), vec3(0.660, 0.625, 0.655), smoothstep(0.0, 0.040, up));
    c = mix(c, vec3(0.320, 0.415, 0.540), smoothstep(0.030, 0.115, up));
    c = mix(c, vec3(0.115, 0.172, 0.275), smoothstep(0.095, 0.205, up));
    c = mix(c, vec3(0.018, 0.031, 0.064), smoothstep(0.180, 0.370, up));
    // The gold of the first light, low and wide
    float near = exp(-pow((round - SUN.x) / 0.42, 2.0));
    c += vec3(0.62, 0.270, 0.020) * exp(-up * 30.0) * near;
    c += vec3(0.80, 0.50, 0.18) * exp(-length(vec2((round - SUN.x) * 0.50, d.y - SUN.y)) * 28.0);
    // Two decks of thin cloud, drawn out by the distance. Edges turned to the sun are lit from below.
    vec2 deck = d.xz / (up + 0.13);
    vec2 fold = texture2D(uCloud, deck * vec2(0.031, 0.05) + uTime * 0.0004).rg;
    vec2 seat = deck * vec2(0.060, 0.150) + fold * 0.34 + vec2(uTime * 0.0011, 0.3);
    float high = texture2D(uCloud, seat).r;
    float lift = high - texture2D(uCloud, seat + vec2(0.004, -0.020)).r;
    float low = texture2D(uCloud, deck * vec2(0.028, 0.21) + fold.yx * 0.16 + vec2(uTime * 0.0016, 0.71)).g;
    float veil = smoothstep(0.44, 0.62, high) * smoothstep(0.015, 0.09, up);
    float bars = smoothstep(0.51, 0.63, low) * smoothstep(0.010, 0.035, up) * (1.0 - smoothstep(0.11, 0.24, up)) * (1.0 - 0.6 * near * (1.0 - smoothstep(0.03, 0.08, up)));
    vec3 rose = mix(vec3(0.62, 0.50, 0.56), vec3(1.05, 0.62, 0.42), near);
    float low1 = 1.0 - smoothstep(0.05, 0.36, up);
    c = mix(c, c * 0.62 + vec3(0.020, 0.026, 0.042), 0.62 * veil);
    c += rose * veil * clamp(lift * 7.0 + 0.10, 0.0, 1.0) * (0.10 + 0.50 * low1);
    c = mix(c, c * 0.50 + vec3(0.035, 0.045, 0.080), 0.72 * bars);
    // The far bank: low ground, bare trees and one hill with a tower
    float trees = texture2D(uCloud, vec2(round * 2.6, 0.13)).r * 0.55 + texture2D(uCloud, vec2(round * 13.0, 0.57)).g * 0.45;
    float wood = smoothstep(0.40, 0.62, texture2D(uCloud, vec2(round * 0.42 + 0.17, 0.37)).r);
    float bank = 0.0035 + 0.016 * wood * trees;
    float hill = 0.030 * exp(-pow((round + 0.40) / 0.050, 2.0)) + 0.013 * exp(-pow((round + 0.45) / 0.12, 2.0));
    hill = max(hill, step(abs(round + 0.40), 0.0018) * 0.0515);
    float edge = fwidth(d.y) + 1e-5;
    vec3 haze = mix(vec3(0.40, 0.41, 0.48), vec3(0.78, 0.53, 0.36), near * 0.75);
    c = mix(c, mix(haze, vec3(0.16, 0.20, 0.29), 0.62), 1.0 - smoothstep(-edge, edge, d.y - hill));
    c = mix(c, mix(haze, vec3(0.040, 0.055, 0.095), 0.80), 1.0 - smoothstep(-edge, edge, d.y - bank));
    // Mist lying on the marsh
    float mist = exp(-up * 70.0) * (0.35 + 0.65 * texture2D(uCloud, vec2(round * 0.7 + uTime * 0.0012, up * 2.0 + 0.2)).r);
    return mix(c, haze * 1.12, 0.55 * mist);
  }
`;

export const BACKDROP_VERTEX = /* glsl */ `
  uniform mat3 uLook;   // the camera's right, up and forward, scaled to the picture
  varying vec3 vRay;
  varying vec2 vUv;
  void main() {
    vRay = uLook * vec3(position.xy, 1.0);
    vUv = position.xy * 0.5 + 0.5;
    gl_Position = vec4(position.xy, 1.0, 1.0);
  }
`;

export const BACKDROP_FRAGMENT = /* glsl */ `
  uniform sampler2D uMirror;    // everything that stands over the water, upside down
  uniform vec3 uEye;
  varying vec3 vRay;
  varying vec2 vUv;
  ${SKY}
  void main() {
    vec3 d = normalize(vRay);
    if (d.y >= 0.0) { gl_FragColor = vec4(sky(d), 1.0); return; }
    float far = uEye.y / max(-d.y, 1e-4);
    vec2 at = uEye.xz + d.xz * far;
    // Still water: long slow swells, and patches where a breath of air roughens it
    vec2 a = texture2D(uCloud, at * vec2(0.55, 1.5) + vec2(uTime * 0.006, uTime * 0.010)).rg - 0.5;
    vec2 b = texture2D(uCloud, at * vec2(1.9, 5.6) - vec2(uTime * 0.012, uTime * 0.017)).rg - 0.5;
    float breath = smoothstep(0.46, 0.66, texture2D(uCloud, at * vec2(0.10, 0.34) + uTime * 0.002).r);
    float close = 1.0 / (1.0 + far * 0.16);
    vec2 tilt = (a * 0.9 + b * (0.35 + 1.1 * breath)) * vec2(0.007, 0.050) * mix(0.35, 1.0, close);
    vec3 r = normalize(vec3(d.x + tilt.x, abs(-d.y + tilt.y) + 0.0008, d.z));
    vec3 c = sky(r);
    // The birds and reeds in the water
    vec2 shift = vec2(tilt.x * 0.9, -tilt.y * 1.15);
    vec4 stand = vec4(0.0);
    float smear = (0.0016 + 0.008 * breath) * (0.4 + 3.0 * abs(d.y));
    for (int i = 0; i < 5; i++) stand += 0.2 * texture2D(uMirror, vUv + shift * (0.8 + 0.1 * float(i)) + vec2(0.0, (float(i) - 2.0) * smear));
    c = c * (1.0 - stand.a) + stand.rgb;
    float down = clamp(-d.y, 0.0, 1.0);
    float shine = mix(0.94, 0.40, smoothstep(0.0, 0.30, down));
    c = c * shine + vec3(0.008, 0.013, 0.022) * (1.0 - shine);
    c = mix(c, c * 0.80 + vec3(0.030, 0.034, 0.046), breath * 0.4 * smoothstep(0.004, 0.03, down));
    // A bright thread of light and mist where the water meets the far bank
    c += vec3(0.16, 0.145, 0.15) * exp(-down * 95.0);
    gl_FragColor = vec4(c, 1.0);
  }
`;

/** How a bird sits in the air, and how it is drawn as one point: a smudge when small, a bird with wings when near */
const BIRD = /* glsl */ `
  uniform mat3 uShape;      // the matrix at this moment
  uniform mat3 uRate;       // how fast it changes
  uniform vec3 uHome;       // the middle of the flock
  uniform float uTime;
  uniform float uSide;      // 1 in the air, −1 for the picture in the water
  uniform float uScale;     // pixels per unit of length, at distance 1
  uniform float uSpan;      // half a wing span
  uniform float uFine;      // from this size in pixels on, a bird is drawn with its wings
  varying vec3 vForm;       // the smudge: how quickly it fades, across, down and slantwise
  varying vec4 vInk;        // colour and strength
  varying vec4 vWing;       // forward, and the inner right wing, in pixels
  varying vec4 vWings;      // the inner left wing, and the outer right
  varying vec4 vTip;        // the outer left wing, the size of the point, and how near it is

  void bird(vec3 place, vec3 go, float bank, float beat, float size, vec3 ink, float strength) {
    vec3 ahead = normalize(go + vec3(1e-5, 0.0, 2e-5));
    vec3 right = normalize(cross(ahead, vec3(0.0, 1.0, 0.0)) + vec3(1e-5));
    vec3 top = cross(right, ahead);
    vec3 r = right * cos(bank) + top * sin(bank);
    top = top * cos(bank) - right * sin(bank);
    vec3 wr = r * cos(beat) + top * sin(beat);
    vec3 wl = -r * cos(beat) + top * sin(beat);
    float droop = beat * 1.75 - 0.18;
    vec3 or = r * cos(droop) + top * sin(droop);
    vec3 ol = -r * cos(droop) + top * sin(droop);
    place.y *= uSide; ahead.y *= uSide; wr.y *= uSide; wl.y *= uSide; or.y *= uSide; ol.y *= uSide;
    vec4 at = viewMatrix * vec4(place, 1.0);
    gl_Position = projectionMatrix * at;
    float s = uSpan * size * uScale / max(-at.z, 1e-3);
    mat3 look = mat3(viewMatrix);
    vec3 f3 = look * ahead, r3 = look * wr, l3 = look * wl;
    vec2 f = f3.xy * s, a = r3.xy * s, b = l3.xy * s;
    vec3 n = normalize(at.xyz);
    // The dark that a bird puts in the picture is the area it shows
    float shown = s * s * (0.27 * (abs(dot(cross(f3, r3), n)) + abs(dot(cross(f3, l3), n))) + 0.13);
    float xx = 0.15 * (a.x * a.x + b.x * b.x) + 0.09 * f.x * f.x + 0.10;
    float yy = 0.15 * (a.y * a.y + b.y * b.y) + 0.09 * f.y * f.y + 0.10;
    float xy = 0.15 * (a.x * a.y + b.x * b.y) + 0.09 * f.x * f.y;
    float det = max(xx * yy - xy * xy, 1e-4);
    vForm = vec3(yy, xx, -xy) / det;
    float near = smoothstep(uFine, uFine * 1.8, s);
    vInk = vec4(ink, strength * mix(min(0.92, shown / (6.283 * sqrt(det))), 1.0, step(0.001, near)));
    vWing = vec4(f, a);
    vWings = vec4(b, (look * or).xy * s);
    float point = near > 0.0 ? s * 2.9 : min(6.4 * sqrt(max(xx, yy)) + 1.0, 64.0);
    vTip = vec4((look * ol).xy * s, point, near);
    gl_PointSize = point;
    if (strength < 0.004 || at.z > -0.02) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  }
`;

/** A starling is at places given by its vector and the matrix, and heads where it is going */
export const FLOCK_VERTEX = /* glsl */ `
  attribute vec4 aOdd;      // four chances of its own
  uniform float uTurn;      // how far the flock has turned inside its shape
  uniform float uTurning;   // and how fast
  uniform float uGather;    // 0 before the flock comes, 1 when every bird has its place
  uniform vec3 uKeep[3];    // directions kept by the matrix
  uniform vec3 uKeepOn;
  uniform vec4 uLevel;      // a whole layer that the matrix keeps: what stands upright on it, and its light
  uniform float uLayer;     // −1 for the far half of the flock, 1 for the near half
  ${BIRD}

  vec3 about(vec3 v, vec3 n, float t) { float c = cos(t); return v * c + cross(n, v) * sin(t) + n * dot(n, v) * (1.0 - c); }
  // The flock turns within the ball, some of it a little ahead, so that its folds open and close.
  // No bird changes its distance from the middle, so the ball stays the same ball.
  vec3 flight(vec3 v, float t) {
    const vec3 n = vec3(0.2873, 0.9285, -0.2349), m = vec3(0.8452, -0.2817, 0.4539);
    float r = dot(v, v);
    v = about(v, m, 0.75 * sin(0.43 * t + 2.6 * dot(v, m) + 1.2 * r));
    return about(v, n, t + 0.70 * sin(0.31 * t + 2.2 * r));
  }

  // A river of birds from the far left, which winds once round the middle and there spreads into the ball
  vec3 river(vec3 place, float way) {
    const vec3 up = vec3(0.0, 1.0, 0.0), ring = vec3(0.35, 0.15, 1.25);
    const float round = 4.6;
    // It swells and thins along its length, and frays at the edges
    vec3 band = place * vec3(0.26, 0.17, 0.26) * (1.0 + 0.45 * sin(uGather * 17.0 - way * 9.0) + 0.55 * smoothstep(0.55, 1.0, dot(place, place)));
    float w = clamp((way - 0.45) / 0.55, 0.0, 1.0);
    w = 1.0 - pow(1.0 - w, 1.5);
    if (way >= 0.45) {
      float open = smoothstep(0.30, 1.0, w);
      vec3 on = ring * mix(1.0, 0.55, open) + vec3(0.0, 0.35 * sin(w * 5.0), 0.0) + band;
      return about(mix(on, place, open), up, round * (1.0 - w));
    }
    float r = way / 0.45;
    vec3 end = about(ring + band, up, round);
    vec3 from = vec3(-10.5, -0.25, -7.5) + band * 1.7;
    vec3 bend = vec3(-4.6, 1.15, -3.2) + band;
    vec3 last = end + vec3(-2.6, -0.25, -0.5);
    vec3 a = mix(from, bend, r), b = mix(bend, last, r), c = mix(last, end, r);
    return mix(mix(a, b, r), mix(b, c, r), r) + vec3(0.0, 0.16 * sin(r * 9.0) * (1.0 - r), 0.0);
  }

  void main() {
    vec3 v = flight(position, uTurn);
    vec3 go = uRate * v + uShape * (flight(position, uTurn + 0.03) - v) / 0.03 * uTurning;
    float own = aOdd.x * 6.2832;
    vec3 place = uShape * v;
    place += 0.0055 * vec3(sin(uTime * 1.7 + own), sin(uTime * 2.1 + own * 3.0), sin(uTime * 1.4 + own * 5.0));
    // Before they have their places they pour in over the marsh, one behind another
    float way = clamp((uGather - 0.44 * aOdd.w) / 0.56, 0.0, 1.0);
    if (way < 1.0) {
      vec3 here = river(place, way);
      go = mix(river(place, way + 0.01) - here, go * 0.01, smoothstep(0.93, 1.0, way));
      place = here;
    }

    // Ripples run through the flock as one bird after another rolls on its side
    float run = dot(v, vec3(1.5, 0.7, 0.9)) + 0.35 * sin(3.1 * v.y - 2.0 * v.z);
    float roll = pow(0.5 + 0.5 * sin(4.2 * run - uTime * 1.15), 5.0) + 0.8 * pow(0.5 + 0.5 * sin(3.0 * dot(v, vec3(-0.8, 1.4, 0.5)) + uTime * 0.8 + 2.0), 7.0);
    float bank = 0.22 + 1.15 * roll + 0.25 * (aOdd.y - 0.5);
    float beat = 0.08 + 0.62 * sin(uTime * (15.0 + 5.0 * aOdd.y) + own) * smoothstep(-0.5, 0.1, sin(uTime * 0.9 + own * 7.0));

    // Dark against the light, paler with distance, and silver where a turned wing catches the sky
    vec4 seen = viewMatrix * vec4(uHome + place, 1.0);
    float deep = clamp(-(viewMatrix * vec4(place, 0.0)).z * 0.5 + 0.5, 0.0, 1.0);
    float layer = step(0.0, ((viewMatrix * vec4(place, 0.0)).z - 0.2) * uLayer);
    vec3 ink = mix(vec3(0.006, 0.010, 0.022), vec3(0.026, 0.037, 0.066), deep);
    float sheen = smoothstep(0.35, 1.0, roll) * (0.5 + 0.5 * v.y);
    ink = mix(ink, vec3(0.30, 0.37, 0.50), 0.16 * sheen * aOdd.y);
    // Here and there a wing low on the right has caught the first light
    ink += vec3(0.38, 0.19, 0.075) * step(0.82, aOdd.z) * smoothstep(0.3, 1.7, place.x - place.y) * (0.3 + 0.7 * roll);
    // A bird of the flock that happens to be on a golden line shares its light
    float gold = 0.0;
    for (int i = 0; i < 3; i++) gold += uKeepOn[i] * 0.7 * smoothstep(0.013, 0.004, length(cross(v, uKeep[i])));
    gold += uLevel.w * smoothstep(0.030, 0.012, abs(dot(v, uLevel.xyz)));
    ink = mix(ink, vec3(0.95, 0.56, 0.17), min(gold, 1.0) * 0.8);
    float there = smoothstep(0.0, 0.03, way) * (way < 1.0 ? smoothstep(0.35, 1.0, -seen.z) : 1.0);
    bird(uHome + place, go, bank, beat, 0.72 + 0.56 * aOdd.z, ink, there * layer * (0.74 + 0.26 * roll) * smoothstep(0.03, 0.12, -seen.z));
  }
`;

/** Birds that are picked out: on the golden lines, on one plain straight line, and the one bird of the opening */
export const MARKED_VERTEX = /* glsl */ `
  attribute vec4 aOdd;
  attribute vec3 aSeat;     // which line, where along it from −1 to 1, and where across
  uniform vec3 uMiddle[5];  // where each line has its middle, and which way it runs
  uniform vec3 uAlong[5];
  uniform vec3 uAcross[5];  // a second direction, when a whole layer is kept
  uniform float uBright[5];
  uniform float uFirst;     // how large the first bird is drawn
  uniform float uDrift;
  uniform float uFill[3];   // what share of its birds each line needs to look equally full
  uniform float uShare;     // how much of their light this drawing of them has
  ${BIRD}
  void main() {
    int line = int(aSeat.x + 0.5);
    float own = aOdd.x * 6.2832;
    vec3 along = uAlong[line], across = uAcross[line];
    float layer = step(0.01, dot(across, across));
    float t = aSeat.y;
    float shine = uBright[line];
    vec3 v;
    if (line == 4) v = uMiddle[4];
    else {
      // They drift slowly outwards, and fade out at the end to begin again at the middle
      if (line < 3) { float s = fract(abs(t) + uDrift * (0.5 + aOdd.y)); shine *= smoothstep(1.0, 0.96, s) * mix(0.72, 1.15, s) * (layer > 0.5 ? 1.0 : step(aOdd.x, uFill[line])); t = s * sign(t); }
      float wide = aSeat.z;
      v = uMiddle[line] + (layer > 0.5 ? along * t * cos(wide * 3.1416) + across * t * sin(wide * 3.1416) : along * t);
      shine *= mix(1.0, 0.5 * abs(t) + 0.3, layer);
    }
    vec3 place = uShape * v;
    float apart = line == 4 ? 0.0 : line == 3 ? 0.005 : 0.004 + 0.010 * aOdd.w;
    place += apart * vec3(sin(uTime * 1.3 + own), sin(uTime * 1.7 + own * 3.0), sin(uTime * 1.1 + own * 5.0));
    vec3 go = line == 4 ? vec3(0.9, 0.12, -0.55) + uRate * v : line == 3 ? vec3(1.0, 0.1, -0.4) + 2.0 * (uRate * v) : (uShape * (along * sign(t))) + vec3(1e-4);
    float beat = line == 4
      ? 0.12 + 0.62 * sin(uTime * 9.0) * smoothstep(-0.75, -0.2, sin(uTime * 0.8 + 1.0))
      : 0.08 + 0.55 * sin(uTime * (13.0 + 4.0 * aOdd.y) + own) * smoothstep(-0.4, 0.2, sin(uTime * 0.9 + own * 7.0));
    vec3 ink = line == 3 ? vec3(0.82, 0.92, 1.10) : mix(vec3(1.00, 0.50, 0.12), vec3(1.62, 1.04, 0.42), aOdd.z * aOdd.z) * (0.85 + 0.45 * pow(0.5 + 0.5 * sin(uTime * 1.9 + own * 3.0), 4.0));
    float size = line == 4 ? mix(1.0, 2.6, uFirst) : line == 3 ? 1.1 : 1.02 + 0.75 * aOdd.z * aOdd.z;
    // In the water the line breaks up into glints that come and go
    if (uSide < 0.0 && line < 4) shine *= smoothstep(0.25, 0.75, sin(uTime * 1.6 + own * 2.0) + 0.35);
    if (line == 4) ink = mix(vec3(0.020, 0.026, 0.045), vec3(1.15, 0.92, 0.60), uFirst);
    bird(uHome + place, go, line == 4 ? mix(-0.62, 0.3, uFirst) + 0.12 * sin(uTime * 0.7) : 0.35, beat, size, ink, shine * uShare);
  }
`;

export const BIRD_FRAGMENT = /* glsl */ `
  varying vec3 vForm;
  varying vec4 vInk;
  varying vec4 vWing;
  varying vec4 vWings;
  varying vec4 vTip;

  // How far a place is inside a stretch of wing, which runs along w and has its breadth along f
  float wing(vec2 p, vec2 f, vec2 w, float from, float to, out float a, out float b) {
    float area = f.x * w.y - f.y * w.x;
    area = abs(area) < 1.0 ? (area < 0.0 ? -1.0 : 1.0) : area;
    a = (p.x * w.y - p.y * w.x) / area;
    b = (f.x * p.y - f.y * p.x) / area;
    float span = from + b;
    float lead = 0.15 + 0.19 * span - 0.40 * span * span;
    float trail = -0.31 + 0.10 * span + 0.012 * sin(span * 75.0) * smoothstep(0.5, 0.7, span);
    trail = mix(trail, lead, smoothstep(0.62, 1.04, span));
    float d = min(min(lead - a, a - trail), min(b + 0.03, to - span));
    return clamp(d / max(fwidth(d), 1e-3) + 0.5, 0.0, 1.0);
  }
  float taper(vec2 p, vec2 a, vec2 b, float ra, float rb) {
    vec2 ab = b - a;
    float h = clamp(dot(p - a, ab) / max(dot(ab, ab), 1e-3), 0.0, 1.0);
    return clamp(mix(ra, rb, h) - length(p - a - ab * h) + 0.5, 0.0, 1.0);
  }

  void main() {
    vec2 p = (gl_PointCoord - 0.5) * vec2(vTip.z, -vTip.z);
    if (vTip.w <= 0.0) {
      float fall = vForm.x * p.x * p.x + vForm.y * p.y * p.y + 2.0 * vForm.z * p.x * p.y;
      float ink = vInk.a * exp(-0.5 * fall);
      if (ink < 0.004) discard;
      gl_FragColor = vec4(vInk.rgb * ink, ink);
      return;
    }
    vec2 f = vWing.xy, r = vWing.zw, l = vWings.xy;
    float s = vTip.z / 2.9, a, b;
    float right = wing(p, f, r, 0.0, 0.47, a, b);
    float vein = right * (0.5 + 0.5 * sin(b * 46.0 + a * 9.0)) * smoothstep(0.1, -0.25, a);
    float left = wing(p, f, l, 0.0, 0.47, a, b);
    vein += left * (0.5 + 0.5 * sin(b * 46.0 + a * 9.0)) * smoothstep(0.1, -0.25, a);
    float outer = wing(p - r * 0.44, f, vWings.zw, 0.44, 1.05, a, b);
    vein += outer * (0.5 + 0.5 * sin((b - a * 0.8) * 58.0)) * smoothstep(0.05, -0.2, a);
    float other = wing(p - l * 0.44, f, vTip.xy, 0.44, 1.05, a, b);
    vein += other * (0.5 + 0.5 * sin((b - a * 0.8) * 58.0)) * smoothstep(0.05, -0.2, a);
    outer = max(outer, other);
    float wings = max(max(right, left), outer);
    float body = max(taper(p, f * -0.26, f * 0.22, s * 0.050, s * 0.088), taper(p, f * 0.22, f * 0.37, s * 0.088, s * 0.056));
    body = max(body, taper(p, f * 0.36, f * 0.53, s * 0.030, 0.0));
    // A short tail, a little wider at its end and cut off square
    float back = dot(p, f) / max(dot(f, f), 1.0);
    float off = length(p - f * back) / s;
    body = max(body, clamp(min((0.030 - 0.085 * (back + 0.24)) - off, min(back + 0.60, -0.2 - back)) * s + 0.5, 0.0, 1.0));
    float all = max(wings, body);
    if (all < 0.01) discard;
    // Light comes through the hind feathers, and pale specks lie on the breast
    vec3 c = vInk.rgb + vec3(0.075, 0.062, 0.060) * vein * (1.0 - body);
    vec2 q = p / s * 34.0;
    float speck = smoothstep(0.86, 1.0, sin(q.x) * sin(q.y + sin(q.x * 0.7))) * smoothstep(20.0, 60.0, s);
    c += vec3(0.20, 0.18, 0.15) * speck * body;
    float ink = all * vInk.a;
    gl_FragColor = vec4(c * ink, ink);
  }
`;

/** Fine threads through the air, as wide on the screen as they are asked to be */
export const THREAD_VERTEX = /* glsl */ `
  attribute vec2 aWhich;    // which thread, and which side of it
  uniform vec3 uFrom[5];
  uniform vec3 uTo[5];
  uniform vec4 uTint[5];    // colour, and how wide in pixels
  uniform vec2 uPixel;      // the size of the picture in pixels
  varying vec4 vTint;
  varying vec2 vAt;
  void main() {
    int i = int(aWhich.x + 0.5);
    vec4 a = projectionMatrix * viewMatrix * vec4(uFrom[i], 1.0), b = projectionMatrix * viewMatrix * vec4(uTo[i], 1.0);
    a.w = max(a.w, 0.02); b.w = max(b.w, 0.02);
    vec4 p = mix(a, b, position.x);
    vec2 go = (b.xy / b.w - a.xy / a.w) * uPixel;
    vec2 side = length(go) > 0.001 ? normalize(vec2(-go.y, go.x)) : vec2(0.0);
    p.xy += side * aWhich.y * uTint[i].w * 2.0 / uPixel * p.w;
    vTint = uTint[i];
    vAt = vec2(position.x, aWhich.y);
    gl_Position = p;
  }
`;

export const THREAD_FRAGMENT = /* glsl */ `
  varying vec4 vTint;
  varying vec2 vAt;
  void main() {
    float across = exp(-vAt.y * vAt.y * 5.0) - 0.0067;
    float ends = smoothstep(0.0, 0.03, vAt.x) * smoothstep(1.0, 0.94, vAt.x);
    gl_FragColor = vec4(vTint.rgb * across * ends, 0.0);
  }
`;

export const REED_VERTEX = /* glsl */ `
  attribute vec4 aRoot;     // where it stands, how tall it is, and a chance
  attribute float aLean;
  uniform vec3 uBank;       // where the eye is on the water, and which way it is turned
  uniform float uTime;
  uniform float uSide;
  uniform float uScale;
  varying vec2 vAt;
  varying float vFar;
  varying float vThin;
  varying float vChance;
  void main() {
    float t = position.y;
    float tall = aRoot.z;
    float sway = aLean + 0.030 * sin(uTime * 0.55 + aRoot.x * 5.0 + aRoot.w * 2.0);
    vec3 p = vec3(aRoot.x + sway * tall * t * t, tall * t * (1.0 - 0.22 * aLean * aLean * t), aRoot.y + uBank.y);
    vec4 at = viewMatrix * vec4(p.x, p.y * uSide, p.z, 1.0);
    vFar = -at.z;
    // Stems with a feathery head that hangs to one side, and plain leaves
    float leaf = step(0.55, aRoot.w);
    float head = smoothstep(0.70, 0.76, t) * (1.0 - leaf);
    float wide = mix(0.00042 * (1.0 - 0.6 * t), 0.0027, head);
    wide = mix(wide, 0.00115 * sqrt(max(1.0 - t, 0.0)) * (0.5 + 1.5 * t), leaf) * mix(0.8, 1.3, fract(aRoot.w * 7.0));
    float least = 0.55 * vFar / uScale;
    vThin = min(1.0, wide / least);
    at.x += (position.x + 0.45 * sign(sway) * head * (t - 0.7) * 3.0) * max(wide, least);
    vAt = vec2(position.x, t);
    vChance = aRoot.w;
    gl_Position = projectionMatrix * at;
  }
`;

export const REED_FRAGMENT = /* glsl */ `
  uniform sampler2D uCloud;
  varying vec2 vAt;
  varying float vFar;
  varying float vThin;
  varying float vChance;
  void main() {
    float leaf = step(0.55, vChance);
    float head = smoothstep(0.70, 0.74, vAt.y) * (1.0 - leaf);
    // The head frays into fine hairs that point up and outwards
    float up = clamp((vAt.y - 0.70) / 0.30, 0.0, 1.0);
    float hair = texture2D(uCloud, vec2((abs(vAt.x) * 1.1 - up * 1.1) * 1.5 + vChance * 9.0, vAt.x * 0.12 + up * 0.07 + vChance)).r;
    float full = pow(max(up, 0.0), 0.5) * pow(max(1.0 - up, 0.0), 0.9) * 1.7;
    float plume = smoothstep(0.07, -0.05, abs(vAt.x) - full * (0.12 + 1.5 * clamp(hair - 0.18, 0.0, 1.0))) + smoothstep(0.10, 0.03, abs(vAt.x)) * step(up, 0.9);
    float ink = mix(1.0, clamp(plume, 0.0, 1.0) * 0.92, head) * vThin;
    float fade = 1.0 - exp(-max(vFar - 0.8, 0.0) * 0.11);
    vec3 near = vec3(0.005, 0.008, 0.016) + vec3(0.060, 0.030, 0.012) * head * smoothstep(0.5, 1.0, abs(vAt.x) / max(full, 0.05));
    vec3 c = mix(near, vec3(0.30, 0.31, 0.37), fade * 0.72);
    if (ink < 0.01) discard;
    gl_FragColor = vec4(c * ink, ink);
  }
`;

/** The few reeds near the eye, strand by strand */
export const STRAND_VERTEX = /* glsl */ `
  attribute vec2 aAlong;
  attribute vec3 aRoot;     // where the reed stands, seen from the eye, and how tall it is
  attribute vec3 aLook;     // half its breadth, 0 for a stem to 1 at the tip of a hair, and a chance
  uniform vec3 uBank;
  uniform float uTime;
  uniform float uSide;
  uniform float uScale;
  varying vec3 vLook;
  varying float vAcross;
  varying float vEdge;
  varying float vHigh;
  void main() {
    // The group keeps its place in the picture as the eye drifts
    float c = cos(uBank.z), s = sin(uBank.z);
    vec3 foot = vec3(aRoot.x * c + aRoot.y * s + uBank.x, 0.0, aRoot.y * c - aRoot.x * s + uBank.y);
    vHigh = position.y / aRoot.z;
    float wind = 0.022 * sin(uTime * 0.62 + aRoot.x * 9.0) + 0.012 * sin(uTime * 1.37 + aRoot.x * 23.0);
    float play = 0.006 * aLook.y * sin(uTime * 2.3 + aLook.z * 40.0);
    vec3 p = foot + vec3(position.x + aRoot.z * (wind * vHigh * vHigh + play), position.y * uSide, 0.0);
    vec4 at = viewMatrix * vec4(p, 1.0);
    float pixel = -at.z / uScale;
    // A little out of focus: a soft edge about a pixel and a half wide
    float soft = 1.5 * pixel;
    vec2 way = normalize(vec2(aAlong.x, aAlong.y * uSide) + 1e-7);
    at.xy += vec2(-way.y, way.x) * position.z * (aLook.x + soft);
    vAcross = position.z * (aLook.x + soft) / soft;
    vEdge = aLook.x / soft;
    vLook = aLook;
    gl_Position = projectionMatrix * at;
  }
`;

export const STRAND_FRAGMENT = /* glsl */ `
  uniform float uSide;
  varying vec3 vLook;
  varying float vAcross;
  varying float vEdge;
  varying float vHigh;
  void main() {
    float d = abs(vAcross) - vEdge;
    float ink = 1.0 - smoothstep(-0.5, 1.0, d);
    ink *= mix(1.0, min(1.0, 0.30 + 1.6 * vEdge) * (1.0 - 0.45 * vLook.y), step(0.01, vLook.y));
    // In the water only their feet show, and then the ripples lose them
    if (uSide < 0.0) ink *= 0.7 * (1.0 - smoothstep(0.02, 0.24, vHigh));
    if (ink < 0.01) discard;
    float hair = vLook.y;
    vec3 c = mix(vec3(0.007, 0.010, 0.020), vec3(0.070, 0.045, 0.036), smoothstep(0.0, 0.4, hair));
    c += vec3(0.80, 0.43, 0.22) * hair * hair * (0.20 + 0.80 * vLook.z);
    // Thin stems are edged with the light behind them
    c += vec3(0.16, 0.085, 0.045) * step(hair, 0.001) * smoothstep(0.35, 0.9, abs(vAcross) / (vEdge + 1.0)) * smoothstep(0.35, 0.9, vHigh);
    gl_FragColor = vec4(c * ink, ink);
  }
`;
