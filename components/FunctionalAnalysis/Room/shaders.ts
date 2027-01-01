/**
 * Places are (x, height, towards us), as in the library with its y towards us. The sheet is a texture
 * of heights over the rectangle inside the frame.
 */
const PLACE = /* glsl */ `
  uniform vec4 uBox;   // the corner of the sheet with the least x and z, and its size
  uniform ivec2 uCells;
  vec2 onSheet(vec2 p) { return (p - uBox.xy) / uBox.zw; }
`;
const NOISE = /* glsl */ `
  float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float noise(vec2 p) {
    vec2 i = floor(p), g = fract(p);
    g = g * g * (3.0 - 2.0 * g);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), g.x), mix(hash(i + vec2(0, 1)), hash(i + 1.0), g.x), g.y);
  }
  float many(vec2 p) { return 0.5 * noise(p) + 0.25 * noise(p * 2.03 + 7.1) + 0.15 * noise(p * 4.1 + 3.3) + 0.1 * noise(p * 8.3 + 1.7); }
`;
/** A low light from a tall window behind the things, to the left */
const WINDOW = /* glsl */ `
  const vec3 SUN = normalize(vec3(-0.66, 0.46, -0.60));
  const vec3 DAY = vec3(1.0, 0.84, 0.64) * 2.6;
  uniform float uDay; // a cloud passing, very slowly
  /** The light that comes in reaches only so far to each side, and softly */
  float pool(vec3 p) {
    vec3 a = normalize(cross(vec3(0, 1, 0), SUN)), b = cross(SUN, a);
    vec2 q = vec2(dot(p, a), dot(p, b));
    return uDay * smoothstep(-4.2, -1.6, q.x) * smoothstep(3.9, 1.5, q.x) * smoothstep(3.4, 1.6, q.y) * smoothstep(-3.0, -1.0, q.y);
  }
  /** The unlit room, a little less dark towards the window */
  vec3 night(vec3 d) { float f = max(dot(d, normalize(vec3(-0.55, 0.10, -0.80))), 0.0); return vec3(0.0014, 0.0013, 0.0018) + vec3(0.013, 0.008, 0.0055) * pow(f, 9.0) + vec3(0.0030, 0.0024, 0.0030) * pow(f, 2.0); }
  vec3 around(vec3 n) { return mix(vec3(0.014, 0.010, 0.009), vec3(0.030, 0.036, 0.052), 0.5 + 0.5 * n.y) + vec3(0.050, 0.040, 0.030) * max(dot(n, SUN), 0.0); }
`;
/** How much of the view the silk stops when it is seen straight on */
const THIN = 0.13;
/** Cloth so thin that light goes through it nearly as well as it comes back */
const CHIFFON = /* glsl */ `
  /** How much of the view the threads stop: more where the cloth is seen along its surface */
  float stops(float thin, float look) { return 1.0 - pow(1.0 - thin, 1.0 / max(look, 0.05)); }
  /** Crests are so bright that their outlines would look jagged, so the last pixel is let go */
  float crest(float look) { return smoothstep(0.0, 1.6, look / max(fwidth(look), 1e-4)); }
  /** Two sets of threads, each shining like a bundle of fine hairs, all across its own length */
  float threads(vec3 along, vec3 h, float tight) { float c = dot(normalize(along), h); return pow(max(1.0 - c * c, 0.0), tight); }
  /** Light from a piece of cloth with normal n towards e. outer and inner: how much of the sun reaches it on its upper and under side. */
  vec3 glow(vec3 n, vec3 e, float day, float outer, float inner, float open) {
    float f = dot(n, SUN);
    bool same = (f > 0.0) == (dot(n, e) > 0.0);
    float sun = f > 0.0 ? outer : inner * 0.72;
    float towards = max(dot(-e, SUN), 0.0);
    // Coming through, the light keeps its way for the most part, so the cloth is brightest where the window is behind it
    vec3 light = same ? vec3(0.25, 0.235, 0.225) : vec3(0.92, 0.80, 0.66) * (0.62 + 1.6 * towards * towards);
    return DAY * day * (light * abs(f) * sun + vec3(0.085, 0.078, 0.072) * open) + around(n) * (0.4 + 0.6 * open); // the same on both sides where the light only grazes the cloth
  }
`;
export const SCREEN = /* glsl */ `
  varying vec2 vAt;
  void main() { vAt = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

/** Height, slopes, and the root of the gap beneath, smoothed from the grid to a finer picture */
export const SMOOTHED = /* glsl */ `
  uniform sampler2D uSheet; // height, root of the gap
  varying vec2 vAt;
  ${PLACE}
  vec2 cell(ivec2 i) { return texelFetch(uSheet, clamp(i, ivec2(0), uCells - 1), 0).rg; }
  /** Past the rim the sheet is taken to go straight on, so that its slope there is right */
  vec2 heights(ivec2 i) {
    ivec2 c = clamp(i, ivec2(0), uCells - 1);
    if (c == i) return cell(i);
    vec2 a = cell(c), b = cell(2 * c - i);
    return vec2(2.0 * a.r - b.r, b.g);
  }
  vec4 spread(float t) { float s = 1.0 - t; return vec4(s * s * s, 4.0 + t * t * (3.0 * t - 6.0), 4.0 + s * s * (3.0 * s - 6.0), t * t * t) / 6.0; }
  vec4 slope(float t) { float s = 1.0 - t; return vec4(-s * s, t * (3.0 * t - 4.0), s * (4.0 - 3.0 * s), t * t) / 2.0; }
  void main() {
    vec2 p = vAt * vec2(uCells - 1);
    ivec2 i = ivec2(floor(p));
    vec2 f = fract(p);
    vec4 bx = spread(f.x), by = spread(f.y), dx = slope(f.x), dy = slope(f.y);
    vec3 sum = vec3(0.0);
    float gap = 0.0;
    for (int b = 0; b < 4; b++) for (int a = 0; a < 4; a++) {
      vec2 h = heights(i + ivec2(a - 1, b - 1));
      sum += h.r * vec3(bx[a] * by[b], dx[a] * by[b], bx[a] * dy[b]);
      gap += h.g * bx[a] * by[b];
    }
    gl_FragColor = vec4(sum.x, sum.yz * vec2(uCells - 1) / uBox.zw, gap);
  }
`;
export const COPIED = /* glsl */ `
  uniform sampler2D uLook;
  varying vec2 vAt;
  void main() { gl_FragColor = vec4(texelFetch(uLook, ivec2(gl_FragCoord.xy), 0).rg, 0.0, 1.0); }
`;

/** How light crosses the silk and passes the things under it */
const LIGHT = /* glsl */ `
  uniform sampler2D uSmooth, uThings;
  uniform float uVeil; // 1 with the silk down, 0 with it taken away
  ${PLACE}
  ${WINDOW}
  bool off(vec2 q) { q = 2.0 * q - 1.0; return dot(q, q) > 1.0; }
  /** What the things leave of the light on its way to p. The window is wide, so shadows are soft far from what casts them. */
  float pastThings(vec3 p, float jitter) {
    float clear = 1.0;
    for (int i = 0; i < 48; i++) {
      float t = 0.02 + 2.9 * pow((float(i) + jitter) / 48.0, 1.5);
      vec3 q = p + SUN * t;
      vec2 at = onSheet(q.xz);
      if (q.y > 2.1 || off(at)) continue;
      vec2 thing = texture2D(uThings, at).rg;
      float soft = 0.03 + 0.13 * t;
      clear = min(clear, 1.0 - smoothstep(-soft, soft, thing.r - q.y) * smoothstep(-soft, soft, q.y - thing.g + 0.02) * step(0.005, thing.r));
    }
    return clear;
  }
  /** Whether the light to a place beside or under the silk comes through the cloth, or in below the edge */
  float throughCloth(vec3 p, float jitter) {
    vec2 at = onSheet(p.xz);
    bool inside = !off(at);
    float cover = 0.0;
    vec3 q = p;
    for (int i = 0; i < 56; i++) {
      float t = 0.03 + 5.6 * pow((float(i) + jitter) / 56.0, 1.4);
      q = p + SUN * t;
      at = onSheet(q.xz);
      if (off(at)) { if (inside) break; else continue; }
      float h = texture2D(uSmooth, at).r;
      float under = smoothstep(-0.03 - 0.07 * t, 0.03 + 0.07 * t, h - q.y);
      if (inside) { if (q.y > h + 0.05 * t + 0.03) return uVeil; cover = under; }
      else {
        // The sides of the sheet cast a soft edge too
        float rim = (1.0 - length(2.0 * at - 1.0)) * 0.5 * min(uBox.z, uBox.w);
        cover = max(cover, under * smoothstep(0.0, 0.03 + 0.09 * t, rim));
      }
    }
    if (!inside) return cover * uVeil;
    // It leaves at the edge of the frame: below the hem nothing is in the way
    vec2 end = 0.5 + 0.498 * normalize(at - 0.5) ;
    float hem = texture2D(uSmooth, end).r;
    return uVeil * smoothstep(-0.16, 0.16, q.y - hem + 0.05);
  }
`;
const SILK_LETS_IN = 0.72;

/** On the sheet: the sun from outside, the sun from inside through the cloth, and how open the place is */
export const SHADED = /* glsl */ `
  varying vec2 vAt;
  ${LIGHT}
  void main() {
    vec4 here = texture2D(uSmooth, vAt);
    vec3 p = vec3(uBox.xy + vAt * uBox.zw, here.r).xzy;
    vec3 n = normalize(vec3(-here.g, 1.0, -here.b));
    float clear = 1.0;
    vec3 s = p + n * 0.012;
    for (int i = 1; i <= 80; i++) {
      float t = 3.8 * pow(float(i) / 80.0, 1.5);
      vec3 q = s + SUN * t;
      vec2 at = onSheet(q.xz);
      if (q.y > 3.4 || off(at)) break;
      float soft = 0.014 + 0.11 * t;
      clear = min(clear, 1.0 - smoothstep(-soft, soft, texture2D(uSmooth, at).r - q.y));
    }
    float within = pastThings(p - n * 0.02, 0.5);
    float open = 0.0;
    for (int a = 0; a < 10; a++) {
      float way = 6.2832 * (float(a) + 0.5) / 10.0, top = 0.0;
      for (int i = 1; i <= 5; i++) {
        float t = 0.05 * pow(1.9, float(i));
        vec2 at = onSheet(p.xz + t * vec2(cos(way), sin(way)));
        if (off(at)) continue;
        top = max(top, (texture2D(uSmooth, at).r - p.y) / length(vec2(t, texture2D(uSmooth, at).r - p.y)));
      }
      open += 1.0 - top;
    }
    gl_FragColor = vec4(clear, within, open / 10.0, 1.0);
  }
`;

export const SILK_VERTEX = /* glsl */ `
  uniform sampler2D uSheet, uSmooth;
  ${PLACE}
  varying vec3 vPlace;
  varying vec2 vAt;
  void main() {
    vAt = uv;
    float h = texelFetch(uSheet, ivec2(uv * vec2(uCells - 1) + 0.5), 0).r;
    vec2 s = texture2D(uSmooth, uv).gb;
    vec3 p = vec3(uBox.x + uv.x * uBox.z, h, uBox.y + uv.y * uBox.w);
    vPlace = p + 0.014 * normalize(vec3(-s.x, 1.0, -s.y)) * smoothstep(0.0, 0.03, 1.0 - length(2.0 * uv - 1.0));
    gl_Position = projectionMatrix * viewMatrix * vec4(vPlace, 1.0);
  }
`;
export const SILK_FRAGMENT = /* glsl */ `
  uniform sampler2D uSmooth, uShade, uLook, uBehind;
  uniform vec3 uColours[8];
  uniform vec4 uPeaks[8]; // the middle of each thing, how far it reaches, and how many folds run from it
  uniform vec2 uScreen;   // the drawing buffer, in pixels
  uniform float uCover, uShow, uHot, uPixel;
  uniform int uCount;
  varying vec3 vPlace;
  varying vec2 vAt;
  ${PLACE}
  ${WINDOW}
  ${NOISE}
  ${CHIFFON}
  /** What stands behind the cloth, less sharp the further behind it stands */
  vec4 behind(vec2 at, float far) {
    vec4 close = textureLod(uBehind, at, 0.0);
    float gap = max(min(textureLod(uBehind, at, 2.0).a, close.a) - far, 0.0);
    float wide = 0.060 * gap / (0.30 + gap) / far / uPixel; // in pixels
    if (wide < 0.7) return vec4(close.rgb, gap);
    float level = max(log2(wide) - 1.0, 0.0), turn = 6.2832 * hash(gl_FragCoord.xy);
    vec3 sum = textureLod(uBehind, at, level).rgb * 1.5;
    for (int i = 0; i < 9; i++) {
      float a = float(i) * 2.39996 + turn * 0.15, d = sqrt((float(i) + 0.5) / 9.0) * wide;
      sum += textureLod(uBehind, at + vec2(cos(a), sin(a)) * d / uScreen, level).rgb;
    }
    return vec4(sum / 10.5, gap);
  }
  void main() {
    vec2 oval = 2.0 * vAt - 1.0;
    if (dot(oval, oval) > 1.0) discard;
    vec4 here = texture2D(uSmooth, vAt);
    vec3 shade = texture2D(uShade, vAt).rgb;
    vec3 e = cameraPosition - vPlace;
    float far = length(e);
    e /= far;
    vec2 p = vPlace.xz;
    float pixel = far * uPixel;
    float touch = 1.0 - smoothstep(0.0, 0.24, here.a);

    // Fine pleats where the cloth is drawn towards a thing. They turn the light only, not the sheet.
    vec2 pull = vec2(0.0);
    for (int i = 0; i < uCount; i++) {
      vec2 d = p - uPeaks[i].xy;
      float r = max(length(d), 0.02);
      vec2 u = d / r, v = vec2(-u.y, u.x), o = vec2(float(i) * 7.0 + 20.0, 9.0);
      float held = smoothstep(0.02, 0.35, r) * exp(-pow(max(r - uPeaks[i].z * 0.55, 0.0) / 0.52, 1.5)) * (1.0 - 0.75 * touch), w = uPeaks[i].w;
      held *= 1.0 - smoothstep(0.10, 0.30, texture2D(uSmooth, onSheet(uPeaks[i].xy)).a); // only where the thing holds the cloth up
      float broad = noise((u + 0.03 * v) * w + o) - noise((u - 0.03 * v) * w + o), slight = noise((u + 0.012 * v) * w * 2.6 + o) - noise((u - 0.012 * v) * w * 2.6 + o);
      pull += v / max(r, 0.12) * (broad * 0.11 + slight * 0.05) * held;
    }
    // Slubs: threads that are a little thicker here and there, as in real silk
    float seen = smoothstep(0.018, 0.005, pixel);
    float slub = ((noise(vec2(p.x * 2.2, p.y * 95.0)) - 0.5) + 0.6 * (noise(vec2(p.x * 80.0, p.y * 1.8)) - 0.5)) * seen;
    vec2 lean = here.gb + pull * 0.85;
    vec3 n = normalize(vec3(-lean.x, 1.0, -lean.y) + vec3(0.006, 0.0, 0.014) * slub);
    float look = abs(dot(n, e));

    float day = pool(vPlace);
    float cover = stops(${THIN} * (1.0 + 0.10 * slub) * mix(1.0, 0.55, touch), look), last = crest(abs(dot(normalize(vec3(-here.g, 1.0, -here.b)), e)));
    cover *= last;
    vec3 own = glow(n, e, day, mix(0.45, 1.0, shade.r), mix(0.30, 1.0, shade.g), shade.b);

    // The sheen lies across the threads, in long soft bands that follow the cloth
    vec3 h = normalize(SUN + e);
    vec3 across = vec3(1.0, lean.x, 0.0), down = vec3(0.0, lean.y, 1.0);
    float sheen = threads(across, h, 9.0) * threads(down, h, 46.0) * (1.0 + 0.35 * slub);
    vec3 shine = DAY * vec3(1.0, 0.94, 0.85) * day * mix(0.35, 1.0, shade.r) * sheen * 0.95 * last;

    vec2 at = gl_FragCoord.xy / uScreen;
    vec4 back = behind(at, far);
    // Close to the cloth a thing has its full colour, and it grows paler with the gap
    float clear = exp(-2.2 * back.a);
    vec3 c = own * cover + back.rgb * (1.0 - cover) * mix(0.80, 1.12, clear) + shine;

    // The colour of what it lies on, soaked into the threads
    int owner = int(floor(texelFetch(uLook, ivec2(vAt * vec2(uCells - 1) + 0.5), 0).b + 0.5));
    if (owner >= 0) {
      float near = exp(-here.a * here.a * 16.0);
      float hot = abs(float(owner) - uHot) < 0.5 ? 1.0 : 0.0;
      vec3 dye = uColours[owner] * (own * 1.5 + 0.05 + 0.16 * day);
      c = mix(c, dye + 0.5 * shine, near * near * (0.12 + 0.25 * hot) * (1.0 - uShow));
      float only = 1.0 - smoothstep(0.016, 0.030, here.a);
      c = mix(c, uColours[owner] * (own * 1.9 + 0.20) + shine, 0.9 * only * uShow);
    }
    c *= 1.0 - 0.45 * uShow * smoothstep(0.016, 0.030, here.a);

    // The weave itself, only when it is large enough to be seen
    float fine = smoothstep(0.0030, 0.0020, pixel);
    if (fine > 0.0) {
      vec2 w = p / 0.0100;
      float odd = mod(floor(w.x) + floor(w.y), 2.0);
      vec2 r = abs(fract(w) - 0.5);
      float thread = mix(0.5 - r.x * r.x * 2.4, 0.5 - r.y * r.y * 2.4, odd) + 0.12 * odd;
      c *= mix(1.0, 0.90 + 0.25 * thread, fine);
    }
    // At the hoop it ends in a clean line
    float held = uCover * clamp((1.0 - length(oval)) / fwidth(length(oval)) - 0.3, 0.0, 1.0);
    gl_FragColor = vec4(min(c, vec3(3.0)) * held, held);
  }
`;
/** The far side of a peak, where we look at the cloth from beneath. It is drawn with the things, so that it too is seen through the near side. */
export const FAR_SILK_FRAGMENT = /* glsl */ `
  uniform sampler2D uSmooth, uShade;
  uniform float uCover;
  varying vec3 vPlace;
  varying vec2 vAt;
  ${WINDOW}
  ${CHIFFON}
  void main() {
    vec2 oval = 2.0 * vAt - 1.0;
    vec4 here = texture2D(uSmooth, vAt);
    vec3 shade = texture2D(uShade, vAt).rgb, e = normalize(cameraPosition - vPlace), n = normalize(vec3(-here.g, 1.0, -here.b));
    if (dot(oval, oval) > 1.0 || dot(n, e) > 0.0) discard;
    float look = abs(dot(n, e)), cover = stops(${THIN}, look) * crest(look) * uCover;
    gl_FragColor = vec4(glow(n, e, pool(vPlace), mix(0.45, 1.0, shade.r), mix(0.30, 1.0, shade.g), shade.b) * cover, cover);
  }
`;
/** The things and the table, drawn beforehand so that the silk can look through to them, with how far away each point is */
export const BACKDROP_FRAGMENT = /* glsl */ `
  uniform sampler2D uBehind;
  uniform float uHalf, uAspect;
  uniform vec2 uReach; // the nearest and the furthest the eye can see
  varying vec2 vAt;
  void main() {
    vec4 c = texture2D(uBehind, vAt);
    vec2 q = (2.0 * vAt - 1.0) * uHalf * vec2(uAspect, 1.0);
    float deep = clamp(c.a / sqrt(1.0 + dot(q, q)), uReach.x * 1.01, uReach.y * 0.99);
    gl_FragDepth = (uReach.y / (uReach.y - uReach.x)) * (1.0 - uReach.x / deep);
    gl_FragColor = vec4(c.rgb, 1.0);
  }
`;

/** The layer of the faint second sheet, which is only ever drawn under the silk */
export const GHOST = 7;
/** Many sheer sheets, one on each layer. Their slopes are worked out at the corners of the mesh. */
export const SHEER_VERTEX = /* glsl */ `
  uniform highp sampler2DArray uLayers;
  ${PLACE}
  uniform float uOver; // 1 when drawn over the silk. The faint second sheet stays under it.
  attribute vec4 aTint;
  varying vec3 vPlace, vUp;
  varying vec4 vTint;
  varying vec2 vAt;
  uniform sampler2D uSmooth;
  varying float vApart; // how far it is from the silk, and from where it will come to rest
  float cell(ivec2 i) { return texelFetch(uLayers, ivec3(clamp(i, ivec2(0), uCells - 1), gl_InstanceID), 0).r; }
  vec4 spread(float t) { float s = 1.0 - t; return vec4(s * s * s, 4.0 + t * t * (3.0 * t - 6.0), 4.0 + s * s * (3.0 * s - 6.0), t * t * t) / 6.0; }
  vec4 slope(float t) { float s = 1.0 - t; return vec4(-s * s, t * (3.0 * t - 4.0), s * (4.0 - 3.0 * s), t * t) / 2.0; }
  /** How high above its resting place, which the layer of the faint sheet holds */
  float above(ivec2 i) { return cell(i) - texelFetch(uLayers, ivec3(clamp(i, ivec2(0), uCells - 1), ${GHOST}), 0).r; }
  /** For the height itself: a curve through the readings, so that no thing pokes out */
  vec4 through(float t) { return 0.5 * vec4(t * (t * (2.0 - t) - 1.0), t * t * (3.0 * t - 5.0) + 2.0, t * (t * (4.0 - 3.0 * t) + 1.0), t * t * (t - 1.0)); }
  void main() {
    vTint = aTint;
    vAt = uv;
    if (aTint.a < 0.002 || (uOver > 0.5 && gl_InstanceID == ${GHOST})) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
    vec2 p = uv * vec2(uCells - 1);
    ivec2 i = ivec2(floor(p));
    vec2 f = fract(p);
    vec4 bx = spread(f.x), by = spread(f.y), dx = slope(f.x), dy = slope(f.y);
    vec4 cx = through(f.x), cy = through(f.y);
    vec3 sum = vec3(0.0);
    for (int b = 0; b < 4; b++) for (int a = 0; a < 4; a++) sum += cell(i + ivec2(a - 1, b - 1)) * vec3(cx[a] * cy[b], dx[a] * by[b], bx[a] * dy[b]);
    vec2 s = sum.yz * vec2(uCells - 1) / uBox.zw;
    vUp = normalize(vec3(-s.x, 1.0, -s.y));
    vPlace = vec3(uBox.x + uv.x * uBox.z, sum.x + 0.02, uBox.y + uv.y * uBox.w);
    vApart = abs(sum.x - textureLod(uSmooth, uv, 0.0).r);
    if (gl_InstanceID != ${GHOST}) vApart = min(vApart, 3.5 * abs(mix(mix(above(i), above(i + ivec2(1, 0)), f.x), mix(above(i + ivec2(0, 1)), above(i + 1), f.x), f.y)));
    gl_Position = projectionMatrix * viewMatrix * vec4(vPlace, 1.0);
  }
`;
export const SHEER_FRAGMENT = /* glsl */ `
  uniform sampler2D uBehind;
  uniform vec2 uScreen;
  varying float vApart;
  uniform float uSeen; // how well it is seen: less through the silk
  varying vec3 vPlace, vUp;
  varying vec4 vTint;
  varying vec2 vAt;
  ${WINDOW}
  ${CHIFFON}
  void main() {
    vec2 oval = 2.0 * vAt - 1.0;
    vec3 e = cameraPosition - vPlace;
    // Nothing is seen through the things themselves
    if (dot(oval, oval) > 1.0 || length(e) > textureLod(uBehind, gl_FragCoord.xy / uScreen, 0.0).a) discard;
    e = normalize(e);
    vec3 n = normalize(vUp);
    float day = pool(vPlace);
    float cover = stops(vTint.a, max(abs(dot(n, e)), 0.045));
    vec3 h = normalize(SUN + e);
    float sheen = threads(vec3(1.0, -n.x / n.y, 0.0), h, 9.0) * threads(vec3(0.0, -n.z / n.y, 1.0), h, 26.0);
    vec3 light = glow(n, e, day, 1.0, 0.95, 1.0);
    vec3 c = vTint.rgb * (light * 2.3 + 0.25 * day) + DAY * day * sheen * 0.10;
    // Where sheets have come together there is one sheet to see, and it is the silk
    cover *= uSeen * smoothstep(1.0, 0.94, length(oval)) * crest(abs(dot(n, e))) * smoothstep(0.01, 0.22, vApart);
    gl_FragColor = vec4(c * cover, cover);
  }
`;

export const SOLID_VERTEX = /* glsl */ `
  varying vec3 vPlace, vUp, vOwn;
  void main() {
    vOwn = position;
    vec4 p = modelMatrix * vec4(position, 1.0);
    vPlace = p.xyz;
    vUp = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * p;
  }
`;
/** Glazed clay, turned wood, a shell, and the dark hoop */
export const SOLID_FRAGMENT = /* glsl */ `
  uniform vec3 uColour;
  uniform float uKind; // 0 glaze, 1 turned wood, 2 shell, 3 the dark hoop
  uniform float uWarm; // a little light of its own while it is pointed at
  varying vec3 vPlace, vUp, vOwn;
  ${NOISE}
  ${LIGHT}
  vec3 mirrored(vec3 d) {
    vec3 c = mix(vec3(0.030, 0.021, 0.016), vec3(0.012, 0.014, 0.020), smoothstep(-0.2, 0.7, d.y));
    vec3 a = normalize(cross(vec3(0, 1, 0), SUN)), b = cross(SUN, a);
    float f = dot(d, SUN);
    vec2 q = vec2(dot(d, a), dot(d, b)) / max(f, 0.05);
    float pane = step(0.0, f) * smoothstep(0.30, 0.25, abs(q.x)) * smoothstep(0.62, 0.55, abs(q.y)) * smoothstep(0.012, 0.03, abs(q.x)) * smoothstep(0.02, 0.05, abs(fract(q.y * 1.9) - 0.5));
    return c + DAY * 1.5 * pane + DAY * 0.05 * exp(-dot(q, q) * 1.5) * step(0.0, f);
  }
  void main() {
    vec3 n = normalize(vUp), e = normalize(cameraPosition - vPlace);
    if (!gl_FrontFacing) n = -n;
    vec3 body = uColour;
    float gloss = 0.05;
    if (uKind < 0.5) body *= 0.88 + 0.24 * many(vOwn.xz * 5.0 + vOwn.y * 3.0);
    else if (uKind < 1.5) { body *= 0.72 + 0.5 * many(vec2(atan(vOwn.x, vOwn.z) * 2.0, vOwn.y * 46.0)); gloss = 0.025; }
    else if (uKind < 2.5) {
      float far = length(vOwn.xz + vec2(0.0, 0.52));
      body = mix(body, vec3(0.36, 0.42, 0.80), 0.05 + 0.35 * smoothstep(0.35, 0.65, noise(vec2(far * 17.0, 3.0))));
      gloss = 0.03;
    }
    float day = pool(vPlace);
    vec3 from = vPlace + n * 0.03;
    float cloth = throughCloth(from, hash(gl_FragCoord.xy));
    float sun = pastThings(from, 0.5) * mix(1.0, ${SILK_LETS_IN}, cloth);
    float under = uVeil * (off(onSheet(vPlace.xz)) ? 0.0 : 1.0);
    vec3 light = DAY * mix(vec3(1.0), vec3(1.0, 0.80, 0.58), cloth) * day * sun;
    // Silk overhead glows all over, and lights what is under it from every side
    vec3 dim = around(n) * mix(1.0, 0.55, under) + DAY * vec3(1.0, 0.78, 0.54) * (0.200 * under + 0.055 * (1.0 - uVeil)) * (0.6 + 0.4 * n.y) * day;
    float foot = mix(0.35, 1.0, smoothstep(0.0, 0.30, vPlace.y));
    vec3 c;
    float fresnel = gloss + (1.0 - gloss) * pow(1.0 - max(dot(n, e), 0.0), 5.0);
    if (uKind > 2.5) c = uColour * (min(mirrored(reflect(-e, n)), vec3(0.34)) * 1.1 + light * 0.5 * max(dot(n, SUN), 0.0) + dim);
    else {
      c = body * (light * smoothstep(-0.10, 1.0, dot(n, SUN)) * 1.08 + dim * 1.6 * foot);
      c += fresnel * mirrored(reflect(-e, n)) * mix(0.35, 1.0, sun) * foot;
      c += body * 0.06 * uWarm;
    }
    gl_FragColor = vec4(c, length(cameraPosition - vPlace));
  }
`;

/** The spare cloth past the hoop, falling in folds and running out over the table. Only for the eye. */
export const HEM_VERTEX = /* glsl */ `
  varying float vFacing;
  attribute vec3 aOut; // away from the sheet
  attribute vec2 aHem; // once round the hoop, and out along the cloth from 0 to 1
  varying vec3 vPlace, vUp;
  varying vec2 vAt;
  float wave(float s) { return 0.62 * sin(s * 37.0 + 2.4 * sin(s * 3.0) + 1.3 * sin(s * 7.0)) + 0.30 * sin(s * 61.0 + 3.0 * sin(s * 5.0)) + 0.30 * sin(s * 17.0 + 1.0); }
  vec3 laid(float s, float d, vec3 rim, vec3 along) {
    float way = d * (0.56 + 0.05 * sin(s * 3.0 + 1.0) + 0.03 * sin(s * 7.0));
    float fall = rim.y - way;
    float y = 0.008 + 0.5 * (fall + sqrt(fall * fall + 0.003)); // down, and then along the table
    float gone = max(rim.y - y, 0.0);
    float fold = wave(s - 0.02 * sin(d * 3.0 + s * 9.0)), deep = 0.050 * pow(smoothstep(0.0, 0.8, d), 0.8);
    float hangs = smoothstep(0.01, 0.14, y);
    vec3 p = rim + aOut * (0.026 + 0.16 * gone + max(way - gone, 0.0) * 0.85 + deep * fold * mix(0.55, 1.0, hangs)) + along * deep * 0.55 * cos(s * 29.0);
    p.y = y + deep * 0.55 * (fold + 1.0) * (1.0 - hangs);
    return p;
  }
  void main() {
    vec3 rim = (modelMatrix * vec4(position, 1.0)).xyz;
    vec3 along = normalize(cross(aOut, vec3(0, 1, 0)));
    float s = aHem.x, d = aHem.y, k = 0.002;
    vPlace = laid(s, d, rim, along);
    vec3 a = laid(s + k, d, rim, along) - laid(s - k, d, rim, along) + along * 2.0 * k * 2.1;
    vec3 b = laid(s, d + 0.02, rim, along) - laid(s, d - 0.02, rim, along);
    vUp = normalize(cross(a, b));
    vAt = aHem;
    vFacing = dot(aOut, cameraPosition - rim);
    gl_Position = projectionMatrix * viewMatrix * vec4(vPlace, 1.0);
  }
`;
export const HEM_FRAGMENT = /* glsl */ `
  uniform float uCover, uFront; // the side away from us is drawn with the things, and the near side over the silk
  varying vec3 vPlace, vUp;
  varying vec2 vAt;
  ${NOISE}
  ${WINDOW}
  ${CHIFFON}
  varying float vFacing;
  void main() {
    if ((vFacing > 0.0) != (uFront > 0.5)) discard;
    vec3 n = normalize(vUp), e = normalize(cameraPosition - vPlace);
    float day = pool(vPlace);
    float slub = noise(vec2(vAt.x * 160.0, vAt.y * 5.0)) - 0.5;
    float cover = stops(0.15, abs(dot(n, e)));
    // The hem is turned over, and so twice as thick
    float edge = smoothstep(0.955, 0.965, vAt.y);
    cover = mix(cover, 1.0 - (1.0 - cover) * (1.0 - cover), edge);
    vec3 c = glow(n, e, day, 0.9, 0.55, 0.7) * vec3(0.93, 0.95, 1.0) * (1.0 + 0.10 * slub);
    vec3 h = normalize(SUN + e);
    c += DAY * day * pow(max(dot(n, h), 0.0), 18.0) * 0.30;
    cover *= uCover;
    gl_FragColor = vec4(c * cover, cover);
  }
`;

export const NIGHT_FRAGMENT = /* glsl */ `
  uniform vec3 uRight, uUp, uAhead; // across and up half the picture, and straight on
  varying vec2 vAt;
  ${WINDOW}
  void main() { gl_FragColor = vec4(night(normalize(uAhead + uRight * (2.0 * vAt.x - 1.0) + uUp * (2.0 * vAt.y - 1.0))), 50.0); }
`;
/** The dark stone table, which runs off into the dark */
export const GROUND_FRAGMENT = /* glsl */ `
  uniform vec4 uFeet[8]; // where each thing stands, and how wide its foot is
  uniform int uCount;
  varying vec3 vPlace, vUp, vOwn;
  ${NOISE}
  ${LIGHT}
  void main() {
    vec3 n = normalize(vUp), e = normalize(cameraPosition - vPlace);
    float day = pool(vPlace);
    vec2 p = vPlace.xz;
    float cloud = many(p * 1.3 + 4.0), grit = noise(p * 90.0);
    float vein = smoothstep(0.035, 0.0, abs(many(p * 0.8 + vec2(2.0 * many(p * 0.9), 7.0)) - 0.48));
    vec3 stone = mix(vec3(0.012, 0.010, 0.010), vec3(0.027, 0.021, 0.018), cloud) * (0.93 + 0.14 * grit) + vec3(0.006, 0.005, 0.004) * vein;
    vec3 from = vPlace + vec3(0.0, 0.004, 0.0);
    float cloth = throughCloth(from, hash(gl_FragCoord.xy));
    float sun = pastThings(from, 0.5) * mix(1.0, ${SILK_LETS_IN}, cloth);
    float open = 1.0;
    for (int i = 0; i < uCount; i++) { float d = length(p - uFeet[i].xy) - uFeet[i].z; open *= 1.0 - 0.80 * exp(-max(d + 0.02, 0.0) / uFeet[i].w); }
    vec2 at = onSheet(p);
    float under = uVeil * smoothstep(1.04, 0.90, length(2.0 * at - 1.0));
    vec3 c = stone * (DAY * day * sun * SUN.y * 1.25 * mix(1.0, open, 0.3) + (around(n) * vec3(1.15, 0.90, 0.68) * mix(1.0, 0.45, under) + DAY * vec3(1.0, 0.78, 0.54) * 0.030 * under * day) * open * 1.5);
    // Honed, not polished: a broad dull gleam towards the window
    vec3 h = normalize(SUN + e);
    c += DAY * day * sun * pow(max(dot(n, h), 0.0), 34.0) * 0.050 * (0.5 + cloud);
    c = mix(night(-e), c, smoothstep(-7.0, -0.8, vPlace.z) * smoothstep(6.5, 2.0, abs(vPlace.x)));
    gl_FragColor = vec4(c, length(cameraPosition - vPlace));
  }
`;
export const MOTE_VERTEX = /* glsl */ `
  attribute vec4 aMote;
  uniform float uClock, uRows;
  ${WINDOW}
  varying float vBright;
  void main() {
    vec3 p = position + 0.16 * vec3(sin(uClock * 0.11 * aMote.x + aMote.y), sin(uClock * 0.13 * aMote.z + aMote.w), cos(uClock * 0.09 * aMote.x + aMote.z));
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
    vBright = pool(p) * (0.5 + 0.5 * sin(uClock * 0.5 * aMote.x + aMote.w)) * 0.30;
    gl_PointSize = clamp(uRows * 0.0085 / gl_Position.w, 1.0, 4.0);
  }
`;
export const MOTE_FRAGMENT = /* glsl */ `
  varying float vBright;
  void main() {
    vec2 q = gl_PointCoord - 0.5;
    gl_FragColor = vec4(vec3(1.0, 0.86, 0.66) * vBright * smoothstep(0.5, 0.1, length(q)), 0.0);
  }
`;
