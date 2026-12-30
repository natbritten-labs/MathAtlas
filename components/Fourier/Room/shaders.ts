/** Lines of light: rows of a texture, each a list of places, drawn as strips with a width in pixels */
export const LINE_VERTEX = /* glsl */ `
  precision highp sampler2D;
  attribute vec2 aRow;      // which row, and 1 or −1 for the reflection
  uniform sampler2D uPlaces; // where, and how bright
  uniform sampler2D uLooks; // for each row: colour and strength, then width in pixels, how quickly it cools behind the pen (0 for a line that was never hot), and how bright it stays
  uniform vec2 uScreen;     // in CSS pixels
  uniform float uWide;      // wider strips, for the light that falls on the glass
  varying float vAcross, vHalf, vTime, vHeight, vMirror, vBright, vSoft;
  varying vec4 vLook, vMore;
  vec4 clip(vec3 p) { return projectionMatrix * viewMatrix * vec4(p.x, p.y * aRow.y, p.z, 1.0); }
  vec3 at(int i, int row) { return texelFetch(uPlaces, ivec2(clamp(i, 0, POINTS - 1), row), 0).xyz; }
  vec2 onScreen(vec4 p) { return p.xy / p.w * uScreen; }
  void main() {
    // One short piece of the line, from place x to the next. z says which end this is.
    int from = int(position.x), row = int(aRow.x), end = int(position.z), i = from + end;
    vec4 here = texelFetch(uPlaces, ivec2(i, row), 0);
    vLook = texelFetch(uLooks, ivec2(0, row), 0);
    vMore = texelFetch(uLooks, ivec2(1, row), 0);
    vTime = float(i) / float(POINTS - 1);
    vHeight = here.y;
    vBright = here.w;
    vMirror = aRow.y;
    vec4 c = clip(here.xyz);
    vec2 a = onScreen(clip(at(from, row))), b = onScreen(clip(at(from + 1, row)));
    vec2 piece = b - a;
    vec2 next = end == 0 ? a - onScreen(clip(at(from - 1, row))) : onScreen(clip(at(from + 2, row))) - b;
    piece = length(piece) > 1e-4 ? normalize(piece) : vec2(1.0, 0.0);
    next = length(next) > 1e-4 ? normalize(next) : piece;
    // Pieces share an edge where the line bends. Where it turns back on itself, each just stops.
    vec2 along = dot(piece, next) > 0.0 ? normalize(piece + next) : piece;
    vec2 side = vec2(-along.y, along.x) / max(dot(along, piece), 0.7);
    if (aRow.y < 0.0) {
      // A wide soft line takes its bends more gently
      vec2 gentle = onScreen(clip(at(i + 6, row))) - onScreen(clip(at(i - 6, row)));
      if (length(gentle) > 3.0) side = normalize(vec2(-gentle.y, gentle.x));
    }
    // A reflection is softer the further it is from the glass
    vSoft = aRow.y < 0.0 ? 1.0 + 0.03 * uScreen.y * here.y : 0.0;
    // Wide enough for the core and its halo
    vHalf = uWide > 0.0 ? uWide * uScreen.y / c.w : vMore.x * 4.0 + 3.0 * vSoft;
    vAcross = position.y;
    c.xy += side * position.y * vHalf / uScreen * c.w;
    if (vLook.a <= 0.001 || (uWide > 0.0 && aRow.y < 0.0)) c = vec4(0.0, 0.0, 2.0, 1.0);
    gl_Position = c;
  }
`;

export const LINE_FRAGMENT = /* glsl */ `
  uniform float uPen, uLaps, uFaint, uWide;
  uniform vec3 uInks[2];
  uniform vec2 uMeet; // where one ink gives way to the other
  varying float vAcross, vHalf, vTime, vHeight, vMirror, vBright, vSoft;
  varying vec4 vLook, vMore;
  void main() {
    float d = abs(vAcross) * vHalf;
    float age = fract(uPen - vTime);
    bool hot = vMore.y > 0.0;
    float drawn = hot ? mix(uFaint, 1.0, smoothstep(uLaps + 0.001, uLaps - 0.001, age)) : 1.0;
    // White at the tip, then gold, and then the colour the line keeps
    float white = hot ? exp(-age * vMore.y * 6.0) : 0.0;
    float gold = hot ? exp(-age * vMore.y) : 0.0;
    vec3 colour = vLook.rgb;
    if (hot) {
      colour = mix(uInks[0], uInks[1], smoothstep(uMeet.x, uMeet.y, 0.5 - 0.5 * cos(6.2831853 * vTime)));
      colour = mix(colour, vec3(1.0, 0.50, 0.13), smoothstep(0.15, 0.75, gold));
      colour = mix(colour, vec3(1.0, 0.93, 0.80), 0.9 * white);
    }
    float light = vMore.z + 0.45 * gold + 1.3 * white;
    vec3 c;
    if (uWide > 0.0) {
      float x = 1.0 - abs(vAcross);
      c = colour * x * x * x * 0.014 * (0.4 + 1.2 * gold);
    } else if (vMirror < 0.0) {
      // Glass gives back less of what is further above it
      float w = vMore.x * 0.5 + vSoft;
      c = colour * light * exp(-d * d / (w * w)) * 0.18 * vMore.x / w * exp(-vHeight * 2.2) * smoothstep(1.0, 0.8, abs(vAcross));
    } else {
      float w = vMore.x;
      float core = smoothstep(w * 0.5 + 0.55, w * 0.5 - 0.45, d);
      float halo = exp(-d / w * 1.6) * smoothstep(1.0, 0.7, abs(vAcross));
      c = mix(colour, vec3(1.0), hot ? 0.12 : 0.0) * core * light + colour * halo * 0.15 * light;
    }
    gl_FragColor = vec4(c * vLook.a * drawn * vBright, 1.0);
  }
`;

/** One ring of the machine: a band seen as two fine lines with a scale of degrees between them, and a pane of glass inside */
export const RING_VERTEX = /* glsl */ `
  attribute vec4 aWhere;  // the middle, and the radius
  attribute vec4 aHow;    // angle it has turned through, which way it turns, strength, band width
  uniform float uMirror;
  varying float vIn, vTurn, vHeight;
  varying vec4 vHow;
  varying float vRadius, vAngle;
  void main() {
    // position.x goes round, and position.y across: 0 at the middle, 1 at the inside of the band and 2 a little beyond the rim
    float band = aHow.w;
    float r = position.y < 0.5 ? 0.0 : position.y < 1.5 ? aWhere.w - band * 1.2 : aWhere.w + band * 0.35;
    vec3 p = aWhere.xyz + vec3(cos(position.x), 0.0, -sin(position.x)) * max(r, 0.0);
    vIn = r;
    vAngle = position.x;
    vTurn = aHow.x;
    vHow = aHow;
    vRadius = aWhere.w;
    vHeight = p.y;
    p.y *= uMirror;
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
    if (aHow.z <= 0.001) gl_Position = vec4(0.0, 0.0, 2.0, 1.0);
  }
`;
export const RING_FRAGMENT = /* glsl */ `
  uniform float uMirror;
  uniform vec3 uWays[2];
  varying float vIn, vTurn, vHeight, vRadius, vAngle;
  varying vec4 vHow;
  float hair(float x, float w) {
    float f = fwidth(x);
    // In the glass it is softer, more so further from it
    float soft = uMirror < 0.0 ? 1.2 + vHeight * 5.0 : 0.0;
    return smoothstep(f * (w + 0.5 + soft), f * max(w - 0.5 - soft, 0.0), abs(x)) / (1.0 + soft);
  }
  void main() {
    vec3 colour = vHow.y > 0.0 ? uWays[0] : uWays[1];
    float band = vHow.w;
    float rim = hair(vIn - vRadius, 0.8);
    float inner = hair(vIn - vRadius + band, 0.45);
    // A scale of degrees that turns with the ring
    float turn = (vAngle - vTurn) / 6.2831853;
    float n = floor(clamp(vRadius * 22.0, 2.0, 18.0)) * 10.0;
    float x = fract(turn * n + 0.5) - 0.5;
    float w = fwidth(turn * n);
    float big = fract((floor(turn * n + 0.5) + 0.25) / 10.0) < 0.1 ? 1.0 : 0.0;
    float reach = mix(0.38, 0.85, big) * band;
    float tick = smoothstep(w * 1.1, w * 0.2, abs(x)) * step(vRadius - reach, vIn) * step(vIn, vRadius) * smoothstep(0.6, 0.25, w);
    // The pane: almost nothing, a little brighter to the rim, with a soft gleam like turned metal
    float inside = step(vIn, vRadius);
    float gleam = pow(max(0.0, abs(cos(vAngle - 2.2 + 0.25 * vTurn))), 26.0);
    float s = clamp(vIn / vRadius, 0.0, 1.0);
    vec3 c = colour * (rim * 0.95 + inner * 0.20 + (uMirror < 0.0 ? 0.0 : tick * (0.13 + 0.25 * big)));
    c += inside * colour * (0.0015 + 0.012 * pow(s, 6.0) + 0.030 * gleam * s * s);
    if (uMirror < 0.0) c *= 0.55 * exp(-vHeight * 2.2);
    gl_FragColor = vec4(c * vHow.z, 1.0);
  }
`;

/** The table: a black mirror in a dark room, with the light of the pen lying on it */
export const TABLE_VERTEX = /* glsl */ `
  varying vec3 vPlace;
  void main() {
    vPlace = vec3(position.x, 0.0, -position.y);
    gl_Position = projectionMatrix * viewMatrix * vec4(vPlace, 1.0);
  }
`;
export const TABLE_FRAGMENT = /* glsl */ `
  uniform vec3 uTip;
  uniform float uTipLight;
  varying vec3 vPlace;
  void main() {
    vec3 ray = normalize(vPlace - cameraPosition);
    float fresnel = 0.04 + 0.96 * pow(1.0 - max(-ray.y, 0.0), 5.0);
    // A long soft window, somewhere behind the table, seen in the glass
    vec3 r = vec3(ray.x, -ray.y, ray.z);
    float across = r.x / max(r.y, 0.05) + 0.28 * r.z / max(r.y, 0.05);
    float window = exp(-pow((across + 0.62) * 2.6, 2.0)) + 0.6 * exp(-pow((across - 0.95) * 4.0, 2.0));
    vec3 c = vec3(0.0010, 0.0016, 0.0042) * exp(-dot(vPlace, vPlace) * 0.10);
    c += vec3(0.30, 0.46, 1.0) * window * fresnel * 0.12;
    // The pool of light under the tip
    vec3 to = uTip - vPlace;
    float far = dot(to.xz, to.xz);
    c += uTipLight * vec3(1.0, 0.52, 0.17) * (0.060 * exp(-far * 26.0) + 0.013 / (1.0 + far * 14.0) * exp(-far * 1.2));
    gl_FragColor = vec4(c, 1.0);
  }
`;

/** Specks: embers that the pen leaves behind, and still dust in the air */
export const SPECK_VERTEX = /* glsl */ `
  precision highp sampler2D;
  attribute vec4 aSeed;
  uniform sampler2D uPlaces;
  uniform float uPen, uClock, uLap, uDots, uEmbers;
  varying float vLight, vDust;
  void main() {
    vec3 p;
    float size;
    vDust = position.x;
    if (vDust < 0.5) {
      float life = 1.2 + 3.0 * aSeed.w;
      float age = fract(uClock / life + aSeed.x) * life;
      int i = int(fract(uPen - age / uLap) * float(POINTS - 1));
      p = texelFetch(uPlaces, ivec2(i, LINE_ROW), 0).xyz;
      float a = aSeed.y * 6.2831853, s = age / life;
      p += vec3(cos(a), 0.0, sin(a)) * (0.09 * aSeed.z * sqrt(age)) + vec3(0.0, 0.16 * aSeed.w * age * (1.0 - 0.45 * s), 0.0);
      vLight = pow(1.0 - s, 2.0) * smoothstep(0.0, 0.08, s) * uEmbers;
      size = 0.0045 + 0.006 * aSeed.z * aSeed.z;
    } else {
      p = (aSeed.xyz - 0.5) * vec3(7.0, 1.7, 6.0) + vec3(0.0, 0.87, 0.0);
      p += 0.05 * sin(uClock * 0.15 + aSeed.wxy * 40.0);
      vLight = 0.12 + 0.2 * aSeed.w * aSeed.w * (0.7 + 0.3 * sin(uClock * 0.7 + aSeed.x * 60.0));
      size = 0.004;
    }
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
    float pixels = size * uDots / gl_Position.w;
    gl_PointSize = clamp(pixels, 1.5, 9.0);
    vLight *= min(1.0, pixels * pixels / 2.25);
  }
`;
export const SPECK_FRAGMENT = /* glsl */ `
  varying float vLight, vDust;
  void main() {
    float r = length(gl_PointCoord - 0.5) * 2.0;
    vec3 c = vDust > 0.5 ? vec3(0.45, 0.6, 1.0) : vec3(1.0, 0.62, 0.26) * 1.8;
    gl_FragColor = vec4(c * vLight * smoothstep(1.0, 0.2, r), 1.0);
  }
`;

/** The light at the tip */
export const TIP_VERTEX = /* glsl */ `
  uniform vec3 uTip;
  varying vec2 vAt;
  void main() {
    vAt = position.xy;
    vec4 p = viewMatrix * vec4(uTip, 1.0);
    gl_Position = projectionMatrix * (p + vec4(position.xy * 0.2, 0.0, 0.0));
  }
`;
export const TIP_FRAGMENT = /* glsl */ `
  uniform float uTipLight;
  varying vec2 vAt;
  void main() {
    float r = length(vAt);
    float star = exp(-abs(vAt.x) * 70.0) * exp(-abs(vAt.y) * 7.0) + exp(-abs(vAt.y) * 70.0) * exp(-abs(vAt.x) * 7.0);
    vec3 c = vec3(1.0, 0.95, 0.88) * (3.2 * exp(-r * r * 420.0) + 0.5 * star) + vec3(1.0, 0.55, 0.2) * 0.22 * exp(-r * 9.0);
    gl_FragColor = vec4(c * uTipLight * smoothstep(1.0, 0.6, r), 1.0);
  }
`;
