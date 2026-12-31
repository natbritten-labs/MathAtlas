/** The crystal's cells, from a twelfth of the plane, become a smooth sheet of ice for the whole of it */
export const SHEET_FRAGMENT = /* glsl */ `
  precision highp float;
  in vec2 vScreen;
  layout(location = 0) out vec4 oShape; // half the thickness, and its slope
  layout(location = 1) out vec4 oStory; // how lately it froze, at which step, and how deep inside the ice this is
  uniform sampler2D uCells; // 1 + depth in the ice or less for none, ice mass, step at which it joined, growth line
  uniform float uReach, uSpan, uNow, uFade;
  uniform float uDeep, uRise; // cells from the open side at which ice has its full thickness, and how much thicker it is there
  uniform vec4 uMarks; // what is written on this one crystal
  vec4 cell(vec2 c) {
    vec3 a = abs(vec3(c, c.x + c.y));
    float most = max(a.x, max(a.y, a.z)), least = min(a.x, min(a.y, a.z));
    if (most > uReach) return vec4(0.0, 0.0, -1e6, 0.0);
    return texelFetch(uCells, ivec2(most - least + 1.5, least + 1.5), 0);
  }
  float bump(float x, float w) { return exp(-x * x / (w * w)); }
  // Real plates are thicker along the lines to their corners, and carry hexagons and small hollows. The same on all six sides.
  float marks(vec2 p) {
    float far = length(p), turn = atan(p.y, p.x);
    float a = abs(mod(turn + 0.5235988, 1.0471976) - 0.5235988);
    vec2 q = far * vec2(cos(a), sin(a)); // along the nearest corner, and beside it
    float side = far * cos(0.5235988 - a); // towards the flat side
    float h = 0.9 * bump(q.y, 0.75 + 0.012 * far) * smoothstep(3.0, 9.0, far);
    h += 0.75 * bump(side - uMarks.x, 0.55) - 0.6 * bump(side - uMarks.x * 1.32, 0.8);
    h += 0.55 * bump(side - uMarks.y, 0.5);
    float r = length(q - vec2(uMarks.x * 1.6 + 2.0, uMarks.z));
    h += 0.5 * bump(r - 1.2, 0.4) - 0.35 * bump(r, 0.8);
    return 0.3 * h * smoothstep(46.0, 30.0, far);
  }
  void main() {
    const float K = 0.55;
    vec2 p = vScreen * uSpan;
    vec2 s = vec2(p.x - p.y * 0.57735027, p.y * 1.15470054);
    vec2 middle = floor(s + 0.5);
    // Sums over the cells nearby, and how each sum changes across the plane
    vec3 sum = vec3(0.0), ice = vec3(0.0), body = vec3(0.0), line = vec3(0.0);
    float when = 0.0, warm = 0.0, inside = 0.0;
    for (int j = -3; j <= 3; j++) for (int i = -3; i <= 3; i++) {
      if (abs(i + j) > 3) continue;
      vec2 c = middle + vec2(i, j);
      vec2 d = vec2(c.x + 0.5 * c.y, c.y * 0.8660254) - p;
      vec3 w = exp(-dot(d, d) * K) * vec3(1.0, 2.0 * K * d);
      vec4 v = cell(c);
      float there = min(v.x, 1.0), deep = max(v.x - 1.0, 0.0) / uDeep;
      sum += w;
      ice += w * there;
      // Thicker where the model has more ice, and rounded up from every side to a rib in the middle
      body += w * there * (1.3 + 0.7 * log2(1.0 + v.y) + uRise * deep * (2.0 - deep));
      line += w * there * v.w;
      inside += w.x * there * deep;
      when += w.x * there * max(v.z, 0.0);
      warm += w.x * there * exp(-max(uNow - v.z, 0.0) / uFade);
    }
    float some = max(ice.x, 1e-4), cover = ice.x / sum.x, thick = body.x / some, grew = line.x / some;
    inside /= some;
    vec2 dCover = (ice.yz - cover * sum.yz) / sum.x, dThick = (body.yz - thick * ice.yz) / some, dGrew = (line.yz - grew * ice.yz) / some;
    // Fine steps along the lines where the edge once was
    float turn = grew * 2.7, strong = 0.085 * (0.55 + 0.45 * sin(grew * 0.83 + uMarks.w)) * smoothstep(0.15, 0.6, inside) / max(length(dGrew), 1.0);
    thick += strong * sin(turn);
    dThick += strong * cos(turn) * 2.7 * dGrew;
    float open_ = smoothstep(0.55, 0.95, inside), m = marks(p);
    thick += open_ * m;
    dThick += open_ * vec2(marks(p + vec2(0.1, 0.0)) - m, marks(p + vec2(0.0, 0.1)) - m) * 10.0;
    // A rounded shoulder at the edge
    float x = clamp((cover - 0.42) / 0.55, 0.0, 1.0);
    float shoulder = x * (2.0 - x);
    oShape = vec4(shoulder * thick, (2.0 - 2.0 * x) * step(0.0001, x) * dCover / 0.55 * thick + shoulder * dThick, 1.0);
    oStory = vec4(warm / sum.x, when / some, inside * shoulder, 1.0);
  }
`;

/** The lights of the studio, seen in a direction. They stand still while the crystal turns. */
const STUDIO = /* glsl */ `
  uniform vec2 uLamp;
  uniform vec3 uMirror, uAcross; // where the crystal's flat face reflects you from, and across that
  float wide; // how far apart neighbouring pixels look: a lamp narrower than that is spread over it
  float box(vec2 p, vec2 at, vec2 half_, float soft) {
    float s = max(soft, wide);
    vec2 d = abs(p - at) - half_;
    return smoothstep(s, -s, d.x) * smoothstep(s, -s, d.y) * min(1.0, (min(half_.x, half_.y) + soft) / s);
  }
  vec3 studio(vec3 d) {
    vec2 e = d.xy / (1.0 + abs(d.z)) ;
    if (d.z > 0.0) e = e / max(dot(e, e), 1e-3);
    e += uLamp;
    vec3 c = vec3(0.0010, 0.0022, 0.008) + vec3(0.0, 0.005, 0.022) * exp(-dot(e - vec2(-0.1, -0.35), e - vec2(-0.1, -0.35)) * 9.0);
    c += mix(vec3(0.10, 0.72, 1.35), vec3(0.03, 0.24, 0.85), smoothstep(-0.32, -0.7, e.x)) * (0.45 + 0.55 * smoothstep(-0.5, 0.45, e.y)) * box(e, vec2(-0.58, 0.02), vec2(0.30, 0.55), 0.10);
    c += vec3(0.35, 0.85, 1.5) * box(e, vec2(-0.30, 0.10), vec2(0.035, 0.30), 0.03) * 1.6;
    vec3 rose = mix(vec3(1.25, 0.16, 0.42), vec3(1.5, 0.62, 0.16), smoothstep(-0.25, 0.3, e.y));
    c += rose * mix(0.85, 0.35, smoothstep(0.34, 0.75, e.x)) * box(e, vec2(0.55, 0.04), vec2(0.24, 0.42), 0.10);
    c += vec3(1.9, 1.25, 0.75) * box(e, vec2(0.30, 0.06), vec2(0.022, 0.24), 0.025) * 1.5;
    c += vec3(1.3, 1.7, 2.2) * box(e, vec2(0.02, 0.36), vec2(0.20, 0.03), 0.03) * 1.5;
    c += vec3(0.10, 0.22, 0.75) * box(e, vec2(0.05, -0.55), vec2(0.4, 0.16), 0.14);
    return c;
  }
`;

export const ROOM_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec2 vScreen;
  uniform sampler2D uSheet, uStory, uBehind;
  uniform float uAspect;
  uniform vec2 uSweep; // a warm lamp goes round, and every arm has its turn
  uniform mat3 uLook;
  uniform vec3 uEye;          // in cells, over the crystal's plane z = 0
  uniform float uTan, uShift, uSpan, uTexel, uPixel, uShow, uRing, uRingLight, uDrop, uWarm, uBack, uFull;
  ${STUDIO}
  const float N = 1.31, TOP = 12.0;
  float lod;
  float high(vec2 p) { return textureLod(uSheet, p / uSpan * 0.5 + 0.5, lod).x; }
  vec2 slope(vec2 p) { return textureLod(uSheet, p / uSpan * 0.5 + 0.5, lod).yz; }
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  vec2 part; // where on the crystal: the lamps are near, so they stand elsewhere for each part of it
  vec3 seen(vec3 d) { vec3 v = d * uLook; v.xy += part * 0.12; return studio(normalize(v)); }
  // Tall lamps and their reflections in the flat faces. They stand so near that each face shows a different part.
  vec3 mirrored(vec3 d) {
    vec2 e = vec2(dot(d, uAcross), dot(d - uMirror, cross(uAcross, uMirror))) + part * vec2(0.85, 0.7);
    float x = e.x + 0.35 * e.y; // they lean
    vec2 q = vec2(x, e.y);
    float fall = smoothstep(-0.75, 0.55, e.y);
    vec3 c = vec3(0.06, 0.36, 0.95) * box(q, vec2(-0.42, 0.0), vec2(0.13, 0.9), 0.05) * smoothstep(-0.56, -0.28, x) * fall;
    c += vec3(0.5, 1.9, 4.8) * box(q, vec2(0.02, 0.0), vec2(0.045, 0.9), 0.05) * fall;
    c += vec3(2.0, 0.42, 0.62) * box(q, vec2(0.40, 0.0), vec2(0.12, 0.9), 0.05) * smoothstep(0.54, 0.27, x) * (1.0 - fall * 0.7);
    return c * max(dot(d, uMirror), 0.0);
  }

  // Glints drifting behind the crystal, where a ray from p meets them
  vec3 glints(vec3 p, vec3 d) {
    vec3 v = (p + d * uBack - uEye) * uLook;
    vec2 at = v.xy / max(-v.z, 1.0) / uTan - vec2(0.0, uShift);
    return textureLod(uBehind, vec2(at.x / uAspect, at.y) * 0.5 + 0.5, 0.0).rgb;
  }
  // Light from a ring round the camera's axis, as a microscope has it: flat ice stays clear, and the least slope is bright
  vec3 ringed(vec3 bend, float arm) {
    vec2 b = (bend * uLook).xy;
    float r = length(b);
    vec2 way = b / max(r, 1e-4);
    float lit = smoothstep(0.015, 0.34, r) * (1.0 - 0.85 * smoothstep(0.34, 0.85, r));
    float from = (0.5 + 0.5 * dot(way, vec2(-0.45, 0.89))) * (0.88 + 0.12 * sin(9.0 * part.x - 7.0 * part.y + 1.0));
    vec3 cold = mix(vec3(0.03, 0.15, 0.32), vec3(1.05, 1.45, 1.7), from * from * from * from);
    // A weaker lamp opposite, and a thin one all round that draws bright lines along rounded ice
    cold += vec3(0.16, 0.52, 0.85) * pow(1.0 - from, 5.0);
    float line = (r - 0.24) / 0.045;
    cold += vec3(0.9, 1.3, 1.5) * exp(-line * line) * (0.35 + 0.65 * from);
    vec3 gold = mix(vec3(0.55, 0.05, 0.12), vec3(2.4, 1.25, 0.42), from * from);
    return lit * mix(cold, gold, arm * smoothstep(-0.3, 0.7, dot(way, uSweep)));
  }

  // Where the ray d, which meets the ice at p, goes in the end
  vec3 through(vec3 p, vec3 d, vec3 n) {
    vec3 q = refract(d, n, 1.0 / N);
    vec3 went = d;
    // The far side is seen through the near one, a little less sharply
    lod += 1.0;
    for (int bounce = 0; bounce < 3; bounce++) {
      float h = max(high(p.xy), 0.5);
      float go = max(2.0 * h / max(abs(q.z), 0.3) / 8.0, 0.2);
      p += q * go * 0.1;
      for (int i = 0; i < 15; i++) {
        p += q * go;
        if (abs(p.z) > high(p.xy)) break;
      }
      for (int i = 0; i < 6; i++) {
        go *= 0.5;
        p += q * (abs(p.z) > high(p.xy) ? -go : go);
      }
      vec3 m = normalize(vec3(-slope(p.xy), p.z > 0.0 ? 1.0 : -1.0));
      vec3 o = refract(q, -m, N);
      if (dot(o, o) > 0.1) { went = o; break; }
      q = reflect(q, m);
      went = q;
    }
    lod -= 1.0;
    return went;
  }

  // A drop of water in the middle
  vec4 drop(vec3 d) {
    float b = dot(uEye, d), c = dot(uEye, uEye) - uDrop * uDrop, k = b * b - c;
    float away = sqrt(max(dot(uEye, uEye) - b * b, 0.0));
    float cover = smoothstep(uPixel, -uPixel, away - uDrop);
    if (cover <= 0.0) return vec4(0.0);
    vec3 p = uEye + d * (-b - sqrt(max(k, 0.0)));
    vec3 n = normalize(p);
    vec3 q = refract(d, n, 1.0 / 1.333);
    vec3 p2 = p - 2.0 * dot(p, q) * q;
    vec3 o = refract(q, -normalize(p2), 1.333);
    if (dot(o, o) < 0.1) o = q;
    float f = 0.02 + 0.98 * pow(1.0 - clamp(-dot(n, d), 0.0, 1.0), 5.0);
    return vec4((seen(o) * 1.6 + glints(p, o)) * (1.0 - f) + seen(reflect(d, n)) * f, 1.0) * cover;
  }

  void main() {
    vec3 d = normalize(uLook * vec3(vScreen.x * uTan, (vScreen.y + uShift) * uTan, -1.0));
    lod = max(0.0, log2(uPixel / uTexel) + 0.35);
    // Darkness, a little blue towards the bottom
    vec3 c = vec3(0.0004, 0.0008, 0.003) + vec3(0.0, 0.0022, 0.011) * smoothstep(0.6, -1.1, vScreen.y + 0.25 * abs(vScreen.x));
    float flat_ = -uEye.z / d.z;
    vec2 on = uEye.xy + d.xy * flat_;
    part = on / uSpan;
    part = vec2(dot(part, uAcross.xy), dot(part, vec2(-uAcross.y, uAcross.x)));
    float cover = 0.0;
    c += glints(uEye, d);
    vec3 best = vec3(0.0), n = vec3(0.0, 0.0, 1.0), went = d;
    if (d.z < 0.0 && max(abs(on.x), abs(on.y)) < uSpan * 0.99) {
      // Warmth leaving the ice that has just formed
      vec2 uv = on / uSpan * 0.5 + 0.5;
      float near = textureLod(uStory, uv, 3.2).x, far = textureLod(uStory, uv, 5.0).x, wider = textureLod(uStory, uv, 6.4).x;
      c += uWarm * (vec3(1.0, 0.42, 0.10) * near * 0.17 + vec3(1.0, 0.34, 0.08) * far * 0.26 + vec3(0.7, 0.20, 0.08) * wider * 0.26);
      // The slab that holds all of the ice
      float t0 = (uEye.z - TOP) / -d.z, dt = 2.0 * TOP / -d.z / 30.0;
      vec2 run = d.xy * 15.0 * dt;
      float guess = textureLod(uSheet, uv, 4.0).x + textureLod(uSheet, (on + run * 0.7) / uSpan * 0.5 + 0.5, 4.0).x + textureLod(uSheet, (on - run * 0.7) / uSpan * 0.5 + 0.5, 4.0).x;
      if (guess > 0.002) {
        vec3 p = uEye + d * t0;
        best = p;
        float gap = 1e3;
        bool hit = false;
        for (int i = 0; i < 31; i++) {
          float h = high(p.xy), g = abs(p.z) - h;
          if (h > 0.02 && g < gap) { gap = g; best = p; }
          if (h > 0.02 && g < 0.0) { hit = true; break; }
          p += d * dt;
        }
        if (hit) {
          float go = dt;
          for (int i = 0; i < 6; i++) { go *= 0.5; p += d * (abs(p.z) < high(p.xy) ? -go : go); }
          best = p;
        }
        cover = hit ? 1.0 : 1.0 - smoothstep(0.0, 1.3 * uPixel, gap);
        if (cover > 0.0) {
          n = normalize(vec3(-slope(best.xy), best.z > 0.0 ? 1.0 : -1.0));
          if (dot(n, d) > -0.02) n = normalize(n - (dot(n, d) + 0.02) * d);
          went = through(best, d, n);
        }
      }
    }
    vec3 back = reflect(d, n);
    float spreadThrough = min(length(fwidth(went)) * 0.6, 0.7), spreadBack = min(length(fwidth(back)) * 0.6, 0.7);
    vec3 here = textureLod(uStory, best.xy / uSpan * 0.5 + 0.5, lod).xyz;
    float moment = fwidth(here.y);
    if (cover > 0.0) {
      float far = length(best.xy) / uSpan;
      float arm = pow(max(dot(best.xy / max(length(best.xy), 1e-3), uSweep), 0.0), 5.0) * smoothstep(0.08, 0.4, far);
      wide = spreadThrough;
      // Blue light bends a little more than red
      vec3 bend = went - d;
      vec3 ice = vec3(seen(normalize(d + bend * 0.965)).r, seen(went).g, seen(normalize(d + bend * 1.04)).b) * vec3(1.3 + 1.6 * arm, 1.3 + 0.8 * arm, 1.3);
      ice += ringed(bend, arm) + glints(best, went) * 1.2;
      // Light that has got lost inside, most where the ice is thick
      ice += mix(vec3(0.004, 0.014, 0.034) + vec3(0.025, 0.07, 0.11) * uFull * here.z * here.z, vec3(0.16, 0.06, 0.025) * (1.0 + 2.0 * uFull), arm) * here.z;
      float f = 0.018 + 0.982 * pow(1.0 - clamp(-dot(n, d), 0.0, 1.0), 5.0);
      wide = spreadBack;
      ice = ice * (1.0 - f) + (seen(back) + mirrored(back)) * min(f * 1.6, 1.0);
      // Strong light is held back a little, as film does, so that wide faces never burn out
      ice /= 1.0 + 0.45 * max(ice.r, max(ice.g, ice.b));
      ice *= 1.5;
      // Tiny faces that flash when they catch a lamp
      vec2 grid = floor(best.xy * 0.5);
      float r = hash(grid), own = hash(grid + 5.3);
      if (r > 0.955) {
        // Each has its own slant, so a small turn puts out some and lights others
        float turn = 6.2831853 * own + dot(d, vec3(hash(grid + 3.1), hash(grid + 7.7), own) - 0.5) * 60.0 + 3.0 * atan(uSweep.y, uSweep.x);
        vec2 off = (fract(best.xy * 0.5) - 0.5) * 2.0 / uPixel;
        ice += mix(vec3(4.5, 6.0, 7.0), vec3(7.0, 4.6, 2.2), max(arm, step(0.8, own))) * smoothstep(0.9, 1.0, sin(turn)) * exp(-dot(off, off) * mix(0.4, 0.09, own * own));
      }
      ice += vec3(1.6, 0.62, 0.14) * here.x * here.x * here.x * 0.45 * uWarm;
      // The outline the crystal had at one moment
      ice += vec3(1.2, 1.5, 1.7) * uRingLight * smoothstep(1.6, 0.4, abs(here.y - uRing) / max(moment, 1.0));
      c = mix(c, ice, cover);
    }
    wide = 0.0;
    if (uDrop > 0.5) { vec4 w = drop(d); c = c * (1.0 - w.a) + w.rgb; cover = max(cover, w.a); }
    gl_FragColor = vec4(min(c, vec3(8.0)) * uShow, cover);
  }
`;

/** The last picture of a crystal, with nothing round it */
export const KEEP_FRAGMENT = /* glsl */ `
  varying vec2 vScreen;
  uniform sampler2D uFine;
  uniform float uAspect;
  void main() {
    vec4 c = texture2D(uFine, vec2(vScreen.x / uAspect, vScreen.y) * 0.5 + 0.5);
    gl_FragColor = vec4(min(c.rgb, vec3(2.0)) * c.a, c.a);
  }
`;

/** A crystal that has had its time sinks out of focus, all in one piece */
export const PAST_FRAGMENT = /* glsl */ `
  varying vec2 vScreen;
  uniform sampler2D uKept;
  uniform vec2 uFrom; // where on the screen it was
  uniform float uAspect, uGone; // 0 when it lets go, 1 when it is out of sight
  void main() {
    float a = 0.35 * uGone, blur = 0.075 * uGone;
    vec2 p = vScreen - uFrom + vec2(0.0, 0.55 * uGone * uGone + 0.12 * uGone);
    p = mat2(cos(a), -sin(a), sin(a), cos(a)) * p * (1.0 + 0.5 * uGone) + uFrom;
    vec4 c = vec4(0.0);
    // Out of focus, each point is a disc
    for (int i = 0; i < 24; i++) {
      float t = float(i) * 2.399963;
      vec2 q = p + blur * sqrt((float(i) + 0.5) / 24.0) * vec2(cos(t), sin(t));
      c += textureLod(uKept, vec2(q.x / uAspect, q.y) * 0.5 + 0.5, 6.0 * sqrt(uGone));
    }
    float stay = 1.0 - smoothstep(0.1, 1.0, uGone);
    gl_FragColor = c / 24.0 * vec4(vec3(stay), stay * 0.8);
  }
`;

/** Water molecules, warmth on its way out, and ice dust far behind. Out of focus they are discs. */
export const SPECK_VERTEX = /* glsl */ `
  attribute vec4 aLook; // colour and size in pixels at the focus
  uniform float uFocus, uSharp, uBlur;
  uniform float uSide; // 1 for those in front of the crystal's plane, −1 for those behind, 0 for all
  varying vec3 vColour;
  varying float vSize;
  void main() {
    vec4 v = modelViewMatrix * vec4(position, 1.0);
    float out_ = abs(1.0 / -v.z - 1.0 / uFocus) * uFocus;
    float size = (aLook.w + min(out_, 3.0) * uBlur) * uSharp;
    vSize = size;
    float room = aLook.w * uSharp / size;
    vColour = aLook.rgb * mix(room * room, room, 0.35);
    gl_PointSize = v.z > -0.1 || position.z * uSide < 0.0 ? 0.0 : size + 2.0;
    gl_Position = projectionMatrix * v;
  }
`;
export const SPECK_FRAGMENT = /* glsl */ `
  varying vec3 vColour;
  varying float vSize;
  void main() {
    float r = length(gl_PointCoord - 0.5) * (vSize + 2.0);
    float x = r / (vSize * 0.5);
    float disc = 1.1 * smoothstep(1.0, 0.45, x) * (0.75 + 0.35 * x * x);
    float point = exp(-r * r / max(vSize * vSize * 0.09, 0.2)) * 1.3;
    gl_FragColor = vec4(vColour * mix(point, disc, smoothstep(4.0, 10.0, vSize)), 1.0);
  }
`;

/** The ice is drawn finer than the screen where the device can, because its edges are finer too */
export const COPY_FRAGMENT = /* glsl */ `
  varying vec2 vScreen;
  uniform sampler2D uFine;
  uniform float uAspect;
  uniform vec2 uStep; // a quarter of a screen pixel
  void main() {
    vec2 uv = vec2(vScreen.x / uAspect, vScreen.y) * 0.5 + 0.5;
    vec3 c = vec3(0.0);
    for (int i = 0; i < 4; i++) c += min(texture2D(uFine, uv + uStep * vec2(i < 2 ? -1.0 : 1.0, i % 2 == 0 ? -1.0 : 1.0)).rgb, vec3(4.0));
    gl_FragColor = vec4(c * 0.25, 1.0);
  }
`;
