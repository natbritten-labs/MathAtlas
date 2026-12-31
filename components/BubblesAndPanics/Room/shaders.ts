/**
 * Everything is drawn twice: once as it is, and once mirrored in the floor.
 * The mirror image is what an eye the same distance under the floor would
 * see, so all the shading is done from `eye()` and only the place on the
 * screen is turned over.
 */
const EYE = /* glsl */ `
  uniform vec3 uEye;
  uniform float uMirror; // 1, or −1 for the image in the floor
  uniform float uPixel;  // size of a pixel, at distance 1
  vec3 eye() { return vec3(uEye.x, uEye.y * uMirror, uEye.z); }
`;
const FLOOR = /* glsl */ `
  // Polished black stone: shinier the lower you look along it
  float polish(float down) { float c = 1.0 - clamp(abs(down), 0.0, 1.0); return 0.10 + 0.72 * c * c * c * c; }
  // How much of something at p comes back from the floor; what is high up is a little lost
  float seen(vec3 p) { return uMirror > 0.0 ? 1.0 : polish(normalize(p - eye()).y) * exp(-0.10 * max(p.y, 0.0)); }
`;

/** The dark hall: tall windows in the side walls, a dim row far behind, and the lamps of the globes */
const HALL = /* glsl */ `
  uniform samplerCube uLamps;
  uniform float uHall;
  vec3 hall(vec3 p, vec3 d, float soft) {
    vec2 e = vec2(d.x < 0.0 ? min(d.x, -1e-4) : max(d.x, 1e-4), d.z < 0.0 ? min(d.z, -1e-4) : max(d.z, 1e-4));
    vec2 t = (sign(e) * vec2(12.0, 17.0) - p.xz) / e;
    bool side = t.x < t.y;
    float far = min(t.x, t.y);
    vec3 q = p + d * far;
    float y = abs(q.y), along = side ? q.z : q.x;
    float s = 0.02 + soft * far;
    float across = abs(fract(along / 4.2 + 0.5) - 0.5) * 4.2;
    // A tall narrow window with a round head, a bar down the middle and bars across
    float head = 9.4;
    float edge = y < head ? across - 0.78 : length(vec2(across, y - head)) - 0.78;
    edge = max(edge, 1.5 - y);
    float pane = 1.0 - smoothstep(-s, s, edge);
    float bars = min(across, min(abs(fract(y / 1.15) - 0.5) * 1.15, abs(edge + 0.02)));
    pane *= smoothstep(0.035 - min(s, 0.03), 0.045 + s, bars) + 0.25 * smoothstep(0.05, 0.4, s);
    float light = side ? (d.x < 0.0 ? 2.6 : 0.55) : 0.030;
    if (!side && d.z > 0.0) {
      // Behind the camera is one great window, high on the left
      vec2 w = vec2(q.x + 6.5, y - 9.0);
      vec2 a = abs(w) - vec2(3.0, 3.9);
      edge = max(a.x, a.y);
      vec2 bar = abs(fract(w / vec2(2.0, 1.95) + vec2(0.5, 0.0)) - 0.5) * 2.0;
      pane = (1.0 - smoothstep(-s, s, edge)) * mix(smoothstep(0.05, 0.10 + s, min(1.0 - bar.x, 1.0 - bar.y)), 0.9, smoothstep(0.1, 0.5, s));
      light = 4.2;
    }
    vec3 night = mix(vec3(0.34, 0.52, 1.0), vec3(0.70, 0.82, 1.0), smoothstep(1.0, 9.0, y)) * light;
    // The light thrown on the stone beside each window
    vec3 c = night * (pane * (0.45 + 0.55 * smoothstep(1.0, 9.0, y)) + 0.010 * exp(-max(edge, 0.0) * 1.6));
    c += vec3(0.0012, 0.0014, 0.0026) * smoothstep(12.0, 2.0, y);
    if (q.y < 0.0) { float a = 1.0 - clamp(-d.y, 0.0, 1.0); c *= 0.08 + 0.6 * a * a * a * a; }
    #ifdef SEEN_DIRECTLY
    // The camera is set for the lamps, and the windows are quiet beside them
    return c * uHall * vec3(0.10, 0.12, 0.17) * (side ? 1.0 : 5.0);
    #else
    return c * uHall + textureLod(uLamps, d, clamp(soft * 60.0, 0.0, 4.0)).rgb;
    #endif
  }
`;

export const BACK_VERTEX = /* glsl */ `
  varying vec3 vWay;
  uniform vec3 uRight, uUp, uAhead;
  void main() { vWay = uAhead + uRight * position.x + uUp * position.y; gl_Position = vec4(position.xy, 1.0, 1.0); }
`;
export const BACK_FRAGMENT = /* glsl */ `
  #define SEEN_DIRECTLY
  ${EYE}
  ${HALL}
  varying vec3 vWay;
  void main() { gl_FragColor = vec4(hall(uEye, normalize(vWay), 0.0012), 1.0); }
`;

export const GLOBE_VERTEX = /* glsl */ `
  ${EYE}
  attribute vec4 iPlace; // middle and radius
  attribute vec4 iState; // oil as a share of the volume’s height, lamp, heat, and how much of it is there
  attribute vec4 iTint;  // what the glass takes out of light, and a number of its own
  varying vec3 vAt;
  varying vec4 vPlace, vState, vTint;
  void main() {
    vec3 to = iPlace.xyz - eye();
    float far = length(to);
    to /= far;
    vec3 right = normalize(cross(to, vec3(0.0, 1.0, 0.0)));
    float size = iPlace.w / sqrt(max(0.05, 1.0 - iPlace.w * iPlace.w / (far * far))) + 2.0 * uPixel * far;
    vAt = iPlace.xyz + (right * position.x + cross(right, to) * position.y) * size;
    vPlace = iPlace; vState = iState; vTint = iTint;
    gl_Position = projectionMatrix * viewMatrix * vec4(vAt.x, vAt.y * uMirror, vAt.z, 1.0);
  }
`;

/** Marks where the globes are, so that threads can be told to be in front of them or behind */
export const GLOBE_MARK = /* glsl */ `
  ${EYE}
  varying vec3 vAt;
  varying vec4 vPlace, vState, vTint;
  void main() {
    vec3 d = normalize(vAt - eye()), o = vPlace.xyz - eye();
    if (length(o - d * dot(o, d)) > vPlace.w || vState.w < 0.5) discard;
    gl_FragColor = vec4(0.0);
  }
`;

/** One thin glass globe with a lamp burning on oil in it, followed ray by ray: wall, air, oil, wall */
export const GLOBE_FRAGMENT = /* glsl */ `
  ${EYE}
  ${FLOOR}
  ${HALL}
  varying vec3 vAt;
  varying vec4 vPlace, vState, vTint;
  uniform float uDepth;
  const float GLASS = 1.5, OIL = 1.42, INNER = 0.958;
  float mirrorShare(float c) { float m = 1.0 - clamp(c, 0.0, 1.0), m2 = m * m; return 0.04 + 0.96 * m2 * m2 * m; }
  float soft;
  vec3 look(vec3 p, vec3 d) { return hall(vPlace.xyz + vPlace.w * p, d, soft); }
  vec3 flame; float burn, fine;
  // The flame as a ray passes it: a small crisp point
  vec3 spark(vec3 p, vec3 d, float len) {
    vec3 to = flame - p;
    float s = clamp(dot(to, d), 0.0, len);
    vec3 off = to - d * s;
    off.y *= off.y > 0.0 ? 0.55 : 1.25; // drawn up into a point
    float r2 = dot(off, off);
    float w = 0.026 + fine * 0.5;
    return burn * (vec3(1.0, 0.72, 0.36) * 14.0 * exp(-r2 / (w * w)) + vec3(1.0, 0.46, 0.14) * 0.0030 / (r2 + 0.010));
  }
  // Light from the flame scattered to the eye by the oil along the ray
  vec3 shine(vec3 p, vec3 d, float len) {
    vec3 to = flame - p;
    float b = dot(to, d);
    float h = sqrt(max(dot(to, to) - b * b, 1e-3));
    return burn * vec3(1.0, 0.56, 0.17) * 0.027 * (atan((len - b) / h) + atan(b / h)) / (h * h + 0.035);
  }
  void main() {
    vec3 e = (eye() - vPlace.xyz) / vPlace.w;
    vec3 d = normalize(vAt - eye());
    float far = length(e);
    float px = uPixel * far;  // a pixel, in radii
    fine = px;
    soft = 0.004 + px * 0.6;
    float b = dot(e, d);
    float miss = sqrt(max(0.0, dot(e, e) - b * b));
    float cover = smoothstep(1.0 + 0.7 * px, 1.0 - 0.7 * px, miss) * vState.w;
    if (cover < 0.004) discard;
    float h = max(0.0, 1.0 - miss * miss);
    vec3 n = normalize(e + d * (-b - sqrt(h)));
    float level = vState.x;
    burn = vState.y;
    flame = vec3(0.0, level + 0.13, 0.0);
    vec3 take = vTint.rgb;

    float f = mirrorShare(dot(-d, n));
    vec3 c = look(n, reflect(d, n)) * f;
    vec3 T = vec3(1.0 - f);
    vec3 g = refract(d, n, 1.0 / GLASS);
    vec3 out_ = d;
    float gb = dot(n, g), gh = gb * gb - (1.0 - INNER * INNER);
    vec3 p = n, v = g;
    bool inside = gh > 0.0;
    float path = -2.0 * gb;
    if (inside) {
      float t = -gb - sqrt(gh);
      p = n + g * t;
      bool wet = p.y < level;
      vec3 m = p / INNER;
      v = refract(g, m, wet ? GLASS / OIL : GLASS);
      if (dot(v, v) < 0.5) { v = reflect(g, m); inside = false; path = t; }
      else {
        path = t;
        T *= 1.0 - mirrorShare(dot(-d, n)) * 0.8;
        // Through the air or the oil, and perhaps through the surface between them
        float len = -2.0 * dot(p, v);
        float up = (level - p.y) / (abs(v.y) < 1e-4 ? 1e-4 : v.y);
        bool crosses = up > 0.0 && up < len;
        float first = crosses ? up : len;
        if (wet) { T *= exp(-vec3(0.10, 0.50, 1.9) * first); c += T * shine(p, v, first); }
        else c += T * spark(p, v, first);
        p += v * first;
        if (crosses) {
          vec3 face = vec3(0.0, wet ? -1.0 : 1.0, 0.0);
          vec3 back = reflect(v, face);
          vec3 on = refract(v, face, wet ? OIL : 1.0 / OIL);
          float r = dot(on, on) < 0.5 ? 1.0 : mirrorShare(wet ? abs(on.y) : abs(v.y));
          // The little brass float that carries the wick
          float disc = smoothstep(0.075 + px, 0.075 - px, length(p.xz)) * smoothstep(0.0, 0.1, burn);
          c += T * disc * vec3(0.85, 0.46, 0.14) * (wet ? 0.10 : 0.9);
          T *= 1.0 - disc;
          // The rim of oil that climbs the glass
          float edge = smoothstep(0.022 + px, 0.0, INNER - length(p));
          if (!wet) c += T * r * (look(p, back) + spark(p, back, 2.0)) + T * burn * vec3(1.0, 0.66, 0.28) * 0.8 * edge;
          else if (r < 1.0) c += T * r * shine(p, back, 1.0);
          if (r >= 1.0) on = back; else { T *= 1.0 - r; wet = !wet; }
          v = on;
          len = max(0.0, -dot(p, v) + sqrt(max(0.0, dot(p, v) * dot(p, v) + INNER * INNER - dot(p, p))));
          if (wet) { T *= exp(-vec3(0.10, 0.50, 1.9) * len); c += T * shine(p, v, len); }
          else c += T * spark(p, v, len);
          p += v * len;
        }
        // The far wall sends some back: the second, upside-down picture of the windows
        m = p / max(length(p), 1e-3);
        float r = mirrorShare(dot(v, m));
        vec3 back = reflect(v, -m);
        c += T * r * (look(p, back) + spark(p, back, 2.0)) * (wet ? 0.4 : 1.0);
        T *= 1.0 - r;
        vec3 w = refract(v, -m, (wet ? OIL : 1.0) / GLASS);
        v = dot(w, w) < 0.5 ? back : w;
      }
    }
    // Out through the outer face
    float left = max(0.0, -dot(p, v) + sqrt(max(0.0, dot(p, v) * dot(p, v) + 1.0 - dot(p, p))));
    path += inside ? left : 0.0;
    if (inside) p += v * left; else p = normalize(p + v * path);
    vec3 m = normalize(p);
    out_ = refract(v, -m, GLASS);
    if (dot(out_, out_) < 0.5) out_ = reflect(v, -m);
    T *= exp(-take * path);
    // Straight through you see what is really behind. Where the glass bends the light, you see the hall.
    float bent = smoothstep(0.02, 0.30, length(out_ - d));
    c += T * bent * look(p, out_);
    // The edge of the globe is glass seen end on, and gathers light from the windows and the lamp
    float rim = smoothstep(0.955 - px, 0.992, miss);
    c += rim * exp(-take * 0.25) * uHall * (vec3(0.42, 0.58, 1.0) * (0.05 + 0.9 * pow(max(0.0, -n.x * 0.9 + 0.35 * n.y), 1.5) + 0.30 * pow(max(0.0, n.x), 3.0)) + burn * vec3(1.0, 0.55, 0.2) * 0.22 * smoothstep(0.7, -0.6, n.y));
    // Molten glass shines by itself
    float heat = vState.z;
    c += heat * heat * (vec3(3.6, 0.62, 0.07) * (0.010 + 5.5 * path * path) * (0.55 + 0.45 * n.y) + vec3(1.6, 0.42, 0.05) * pow(max(0.0, n.y), 5.0));
    float through = dot(T, vec3(0.333)) * (1.0 - bent) * (1.0 - 0.35 * heat);
    // A tint is seen against the light, so colour what comes through a little here
    float jewel = smoothstep(2.0, 5.0, max(take.r, max(take.g, take.b)));
    float near = 1.0 / (0.10 + dot(n - flame, n - flame));
    c += jewel * (1.0 - exp(-7.0 * path * path - 0.6 * path)) * exp(-take * 0.55) * (burn * near * 0.55 + 0.10 * uHall * (0.4 + max(0.0, -n.x)));
    // The air of the hall takes a little from what is far away
    c *= mix(1.0, 0.42, smoothstep(9.0, 16.0, distance(vPlace.xyz, eye())) * uDepth);
    gl_FragColor = vec4(min(c, vec3(14.0)) * cover * seen(vAt), 1.0 - mix(1.0, through, cover));
  }
`;

export const THREAD_VERTEX = /* glsl */ `
  ${EYE}
  uniform float uClock;
  uniform vec2 uView; // drawing buffer in pixels
  attribute vec4 iFrom, iTo;  // ends, how far it has been spun, and its width
  attribute vec4 iCut;        // when the borrower was lost, whether a loss runs along it, when it fell apart, a number of its own
  attribute vec2 aAlong;      // −1 or 1 across; where along
  attribute float aPiece;
  varying float vAlong, vAcross, vWidth, vLight;
  varying vec3 vAt, vDir;
  varying vec4 vCut;
  float hash(float x) { return fract(sin(x * 91.7) * 43758.5); }
  vec3 along(float u) {
    vec3 p = mix(iFrom.xyz, iTo.xyz, u);
    p.y -= 0.16 * length(iTo.xz - iFrom.xz) * u * (1.0 - u) * step(0.0, iCut.w);
    return p;
  }
  void main() {
    float u = aAlong.y;
    vec3 a = along(u), b = along(u + 0.01);
    vDir = normalize(b - a);
    // Once cut it drops in pieces
    float fell = uClock - iCut.z;
    vLight = 1.0;
    if (fell > 0.0) {
      float luck = hash(aPiece + iCut.w * 57.0), late = luck * 0.25;
      float t = max(0.0, fell - late);
      vec3 mid = along((aPiece + 0.5) / 12.0);
      float turn = t * (luck - 0.5) * 5.0;
      vec3 arm = a - mid;
      arm = vec3(arm.x * cos(turn) - arm.y * sin(turn), arm.x * sin(turn) + arm.y * cos(turn), arm.z);
      vDir = vec3(vDir.x * cos(turn) - vDir.y * sin(turn), vDir.x * sin(turn) + vDir.y * cos(turn), vDir.z);
      a = mid + arm;
      a.y -= 0.8 * t * t;
      a.y = max(a.y, 0.01);
      vLight = smoothstep(3.2, 1.2, fell);
    }
    vAt = a;
    vec4 at = projectionMatrix * viewMatrix * vec4(a.x, a.y * uMirror, a.z, 1.0);
    vec3 c = a + vDir * 0.02;
    vec4 on = projectionMatrix * viewMatrix * vec4(c.x, c.y * uMirror, c.z, 1.0);
    vec2 way = (on.xy / on.w - at.xy / at.w) * uView;
    way = length(way) < 1e-5 ? vec2(1.0, 0.0) : normalize(way);
    float real = iTo.w / (uPixel * distance(a, eye())); // width in pixels
    float wide = max(real, 1.0) * 0.5 + 0.75;
    vWidth = min(real, 1.0);
    vAcross = aAlong.x * wide;
    at.xy += vec2(-way.y, way.x) * aAlong.x * wide * 2.0 / uView * at.w;
    vAlong = u; vCut = iCut;
    vLight *= step(u - 0.001, iFrom.w);
    gl_Position = vLight > 0.0 ? at : vec4(0.0, 0.0, 2.0, 1.0);
  }
`;
export const THREAD_FRAGMENT = /* glsl */ `
  ${EYE}
  ${FLOOR}
  uniform float uClock, uShow, uThin; // with more threads, each shows less
  varying float vAlong, vAcross, vWidth, vLight;
  varying vec3 vAt, vDir;
  varying vec4 vCut;
  // Light along a glass fibre shows only where the fibre turns the right way
  float gleam(vec3 way, vec3 light, float sharp) {
    float a = dot(vDir, normalize(way + light));
    return pow(max(0.0, 1.0 - a * a), sharp);
  }
  void main() {
    vec3 way = normalize(eye() - vAt);
    vec3 dir = normalize(vDir);
    float line = smoothstep(1.0, 0.0, abs(vAcross) - 0.35) ;
    vec3 c;
    if (vCut.w < 0.0) {
      // A wire up to the ceiling
      c = vec3(0.10, 0.12, 0.17) * exp(-0.55 * max(0.0, vAt.y - 2.4)) * 0.55;
    } else {
      c = vec3(0.020, 0.028, 0.048);
      c += vec3(0.75, 0.86, 1.0) * 1.0 * gleam(way, normalize(vec3(-1.0, 0.35, 0.15)), 420.0);
      c += vec3(0.75, 0.86, 1.0) * 0.6 * gleam(way, normalize(vec3(-0.35, 0.5, 1.0)), 600.0);
      // Warm where it leaves a lit globe
      c += vec3(1.0, 0.55, 0.20) * 0.20 * (exp(-vAlong * 9.0) + exp(-(1.0 - vAlong) * 9.0));
      c *= uThin;
      // The loss runs from the bank that failed, at the far end, to the one that lent
      float head = 1.0 - (uClock - vCut.x) / 0.55;
      float back = vAlong - head;
      if (vCut.y > 0.5 && back > 0.0 && head > -0.6) c += vec3(1.0, 0.16, 0.22) * 3.2 * exp(-back * 5.0) * smoothstep(-0.6, 0.0, head) + vec3(1.0, 0.7, 0.6) * 7.0 * exp(-back * 60.0);
    }
    gl_FragColor = vec4(c * line * vWidth * vLight * uShow * seen(vAt), 0.0);
  }
`;

/** Shared by the pieces of glass and the dust: thrown out, falling, and coming down on the floor */
const FALL = /* glsl */ `
  uniform float uClock;
  const float G = 1.5; // slow motion
  // Height and speed after time t, with two small bounces; w is the time of the first landing
  vec4 drop(vec3 from, vec3 v, float t, float bounce, out float land) {
    float high = max(from.y - 0.015, 0.0);
    land = (v.y + sqrt(v.y * v.y + 2.0 * G * high)) / G;
    if (t < land) return vec4(from.x + v.x * t, from.y + v.y * t - 0.5 * G * t * t, from.z + v.z * t, 0.0);
    float hit = sqrt(v.y * v.y + 2.0 * G * high) * bounce, s = t - land, y = 0.0, slide = land;
    float one = 2.0 * hit / G, two = one * bounce;
    if (s < one) y = hit * s - 0.5 * G * s * s;
    else if (s < one + two) { s -= one; y = hit * bounce * s - 0.5 * G * s * s; }
    slide += 0.5 * min(t - land, one + two);
    return vec4(from.x + v.x * slide, 0.015 + y, from.z + v.z * slide, min(t - land, one + two) / (one + two + 1e-3));
  }
  // The first moment is slower still
  float slowed(float t) { return t > 0.0 ? t - 0.5 * (1.0 - exp(-1.3 * t)) : t; }
  vec3 turned(vec3 p, vec4 q) { return p + 2.0 * cross(q.xyz, cross(q.xyz, p) + q.w * p); }
`;

export const SHARD_VERTEX = /* glsl */ `
  ${EYE}
  ${FALL}
  attribute vec3 aMiddle, aLuck;
  attribute float aInside;
  attribute vec4 iPlace, iTurn, iTint;
  attribute vec2 iWhen; // when it breaks, and when its pieces fade
  varying vec3 vAt, vNormal2;
  varying vec4 vTint;
  varying float vInside, vCrack, vFade, vFlash, vOut, vGlint, vApart;
  void main() {
    float t = slowed(uClock - iWhen.x);
    vec3 p = turned(position, iTurn), m = turned(aMiddle, iTurn);
    vec3 at = p, n = p;
    // Before it breaks a crack runs round from where it was struck
    float reach = acos(clamp(position.z, -1.0, 1.0)) / 3.1416;
    float run = 0.62 * (1.0 + t / 0.6);
    vCrack = t < 0.0 ? smoothstep(run + 0.02, run - 0.05, reach) * (1.0 + 3.0 * smoothstep(0.22, 0.0, abs(run - reach))) : 0.0;
    vFlash = 0.0;
    vFade = 1.0 - smoothstep(0.0, 1.6, uClock - iWhen.y);
    if (t > 0.0) {
      vec3 struck = turned(vec3(0.0, 0.0, 1.0), iTurn);
      float close = max(0.0, dot(m, struck));
      vec3 v = m * (0.34 + 0.75 * aLuck.x * aLuck.x) - struck * close * 0.5 + (aLuck - 0.5) * 0.35;
      v.y += 0.12;
      float land;
      vec4 c = drop(iPlace.xyz + m * iPlace.w, v, t, 0.20 + 0.16 * aLuck.y, land);
      // It tumbles, and ends up lying on the floor like a dish
      vec3 axis = normalize(aLuck.yzx - 0.5 + 0.001);
      float angle = min(t, land + 0.25) * (0.8 + 2.6 * aLuck.z);
      vec3 arm = p - m;
      vec3 spun = arm * cos(angle) + cross(axis, arm) * sin(angle) + axis * dot(axis, arm) * (1.0 - cos(angle));
      vec3 facing = p * cos(angle) + cross(axis, p) * sin(angle) + axis * dot(axis, p) * (1.0 - cos(angle));
      if (c.w > 0.0) {
        vec3 a = cross(m, vec3(0.0, -1.0, 0.0));
        float k = 1.0 / (1.0 - m.y + 0.02);
        vec3 flat_ = arm * -m.y + cross(a, arm) + a * dot(a, arm) * k;
        vec3 up = p * -m.y + cross(a, p) + a * dot(a, p) * k;
        float s = smoothstep(0.0, 1.0, c.w);
        spun = mix(spun, flat_, s);
        facing = mix(facing, up, s);
      }
      at = c.xyz + spun * iPlace.w * mix(0.6, 1.0, vFade);
      at.y = max(at.y, 0.004);
      n = facing;
      vFlash = exp(-abs(t - land) * 14.0) * step(land, t);
    } else at = iPlace.xyz + p * iPlace.w * 1.002;
    vOut = dot(n, eye() - at); vAt = at; vNormal2 = n; vInside = aInside; vTint = iTint; vGlint = aLuck.z; vApart = smoothstep(0.0, 0.9, t);
    gl_Position = projectionMatrix * viewMatrix * vec4(at.x, at.y * uMirror, at.z, 1.0);
  }
`;
export const SHARD_FRAGMENT = /* glsl */ `
  ${EYE}
  ${FLOOR}
  ${HALL}
  varying vec3 vAt, vNormal2;
  varying vec4 vTint;
  varying float vInside, vCrack, vFade, vFlash, vOut, vGlint, vApart;
  uniform float uClock;
  void main() {
    float wide = max(fwidth(vInside), 1e-4);
    // A broken edge as thick as the glass, and never thinner than a pixel
    float edge = 1.0 - smoothstep(0.35, 1.0, vInside / max(1.5 * wide, 0.05));
    if (vFade <= 0.0) discard;
    vec3 d = normalize(vAt - eye());
    vec3 n = normalize(vNormal2);
    if (dot(n, d) > 0.0) n = -n;
    vec3 back = reflect(d, n);
    vec3 clear = exp(-vTint.rgb * 0.35);
    if (vCrack > 0.0) { gl_FragColor = vec4(vec3(1.0, 0.94, 0.86) * (1.0 - smoothstep(0.0, 0.8, vInside / wide)) * vCrack * 0.45 * (vOut > 0.0 ? 0.9 : 0.16) * seen(vAt), 0.0); return; }
    float m = 1.0 - clamp(dot(-d, n), 0.0, 1.0);
    float f = 0.10 + 0.9 * m * m * m * m;
    vec3 c = hall(vAt, back, 0.01) * f * 2.2;
    // Broken edges gather light from everywhere
    vec3 rimLight = hall(vAt, normalize(d + n * 0.9), 0.05) * 0.5 + vec3(0.046, 0.050, 0.055);
    c += edge * rimLight * clear * ((0.25 + 1.3 * vGlint * vGlint) * mix(2.6, 0.25 + 0.75 * vApart, smoothstep(0.03, 0.10, wide)) + 7.0 * vFlash);
    c += (1.0 - clear) * clear * 0.05;
    gl_FragColor = vec4(min(c, vec3(9.0)) * vFade * seen(vAt), (0.10 + 0.4 * f) * vFade);
  }
`;

/** Glass dust: each speck flashes when it turns the right way */
export const DUST_VERTEX = /* glsl */ `
  ${EYE}
  ${FALL}
  uniform float uDot;
  attribute vec3 aLuck;
  attribute vec4 iPlace, iTurn;
  attribute vec2 iWhen;
  varying float vLight;
  void main() {
    float t = slowed(uClock - iWhen.x);
    vec3 m = turned(normalize(position), iTurn);
    float land;
    vec4 c = drop(iPlace.xyz + m * iPlace.w, m * (0.15 + 1.1 * aLuck.x * aLuck.x) + vec3(0.0, 0.25 * aLuck.y, 0.0), max(t, 0.0), 0.3, land);
    float turn = min(t, land + 0.8) * (3.0 + 9.0 * aLuck.z) + aLuck.y * 40.0;
    float a = abs(sin(turn));
    a *= a; a *= a; a *= a; a *= a;
    vLight = (0.035 + 3.0 * a) * step(0.0, t) * (1.0 - smoothstep(0.0, 1.6, uClock - iWhen.y)) * exp(-0.18 * max(t, 0.0));
    gl_Position = projectionMatrix * viewMatrix * vec4(c.x, c.y * uMirror, c.z, 1.0);
    float size = uDot * (0.7 + 0.9 * aLuck.x);
    gl_PointSize = max(size, 1.0);
    if (vLight <= 0.0) gl_Position = vec4(0.0, 0.0, 2.0, 1.0);
    if (uMirror < 0.0) vLight *= 0.3;
  }
`;
export const DUST_FRAGMENT = /* glsl */ `
  varying float vLight;
  void main() {
    float r = length(gl_PointCoord - 0.5) * 2.0;
    gl_FragColor = vec4(vec3(1.0, 0.95, 0.88) * vLight * smoothstep(1.0, 0.2, r), 0.0);
  }
`;

/** The other globes as they show, tiny, in each globe: a lamp in a ring of glass, seen from the middle of them all */
export const LAMP_VERTEX = /* glsl */ `
  attribute vec4 iPlace, iState;
  uniform vec3 uMiddle;
  uniform float uFlip;
  varying float vLamp, vThere;
  void main() {
    vec3 p = vec3(iPlace.x, iPlace.y * uFlip, iPlace.z);
    vec3 to = p - uMiddle;
    float far = max(length(to), 1.4);
    vLamp = iState.y * (uFlip > 0.0 ? 1.0 : 0.25);
    vThere = iState.w * (uFlip > 0.0 ? 1.0 : 0.25);
    gl_Position = projectionMatrix * viewMatrix * vec4(uMiddle + normalize(to) * far, 1.0);
    gl_PointSize = 256.0 * iPlace.w / far;
  }
`;
export const LAMP_FRAGMENT = /* glsl */ `
  varying float vLamp, vThere;
  void main() {
    float r = length(gl_PointCoord - 0.5) * 2.0;
    float ring = smoothstep(0.72, 0.92, r) * smoothstep(1.0, 0.94, r);
    vec3 c = vec3(1.0, 0.60, 0.24) * vLamp * (7.0 * exp(-r * r * 60.0) + 0.10 * smoothstep(1.0, 0.0, r));
    gl_FragColor = vec4(c + vec3(0.10, 0.14, 0.22) * ring * vThere, 0.0);
  }
`;
