/** How many threads each colour has: three, from dark to light, for nine colours */
const THREADS = 27;

/** A second copy of the wall that lifts off it, turns or slides, and lands. The mark that is drawn there uses it too. */
const CARRY = /* glsl */ `
  uniform vec2 uAt;     // where the copy is held
  uniform vec2 uLine;   // the direction it slides in, and the line it is turned over
  uniform vec4 uCarry;  // turn, turn over, slide, lift
  vec3 carry(vec3 p, float place) {
    vec2 r = p.xy - uAt * place;
    vec2 q = vec2(dot(r, uLine), dot(r, vec2(-uLine.y, uLine.x)));
    float c = cos(uCarry.y), s = sin(uCarry.y);
    float up = p.z * (c < 0.0 ? -1.0 : 1.0); // turned over, the raised side still faces you
    vec3 o = vec3(q.x, q.y * c + up * s, -q.y * s + up * c);
    o.xy = mat2(uLine, -uLine.y, uLine.x) * o.xy;
    float ct = cos(uCarry.x), st = sin(uCarry.x);
    o.xy = mat2(ct, st, -st, ct) * o.xy;
    return o + place * vec3(uAt + uLine * uCarry.z, uCarry.w);
  }
`;

export const SEWN_VERTEX = /* glsl */ `
  attribute vec3 aAlong;
  attribute vec4 aSurf; // along, across, half the width here, length
  attribute vec4 aLook; // how it is sewn and 16 × the thread, half the greatest width, a number of its own, how far it opens
  attribute vec4 aGrow; // what it grows out of, and when
  attribute vec4 iPlace; // x, y, turn, and turn over
  attribute vec3 iLife;  // grown, lifted, and size
  uniform vec4 uBreath;  // sway x, sway y, curl, how far the flowers are closed
  uniform float uClock;
  uniform vec3 uThreads[${THREADS}];
  ${CARRY}
  varying vec3 vWorld, vNormal, vAlong;
  varying vec4 vSurf;
  varying vec2 vRest;
  varying float vHigh;
  flat varying vec3 vDark, vMid, vLight;
  flat varying vec3 vKind;

  mat2 turned(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }

  void main() {
    // Growing: every part swells out of the place where it is joined on
    float s = clamp((iLife.x * 1.25 - aGrow.w) / 0.16, 0.0, 1.0);
    s = s * s * (3.0 - 2.0 * s) * (1.0 + 0.35 * s * (1.0 - s));
    vec3 r = (position - aGrow.xyz) * s;
    vec3 n = normal, a = aAlong;
    float sort = mod(aLook.x + 0.25, 16.0) - 0.25;
    float leafy = step(0.5, sort) * step(sort, 1.5);
    mat2 unfurl = turned(leafy * ((1.0 - s) * 1.1 + 0.05 * sin(uClock * 0.9 + aLook.z * 40.0)));
    r.xy = unfurl * r.xy; n.xy = unfurl * n.xy; a.xy = unfurl * a.xy;
    // Closing: petals stand up and draw together
    float shut = aLook.w * clamp(uBreath.w + 0.9 * (1.0 - s), 0.0, 1.0);
    r.z += shut * 0.42 * length(r.xy);
    r.xy *= 1.0 - 0.5 * shut;
    vec3 p = aGrow.xyz + r;
    // Wind, and the pull of a hand, bend the sprig from its root
    float up = p.y + 1.25;
    mat2 curl = turned(uBreath.z * up * 0.4);
    p.xy = vec2(0.0, -1.25) + curl * vec2(p.x, up) + uBreath.xy * up * up * 0.16;
    p.xy += 0.012 * vec2(sin(uClock * 1.1 + p.y * 2.3), cos(uClock * 0.9 + p.x * 2.7)) * min(up, 1.0);
    n.xy = curl * n.xy; a.xy = curl * a.xy;

    // The copy: turn it over if need be, turn it, and put it in its place
    float c = cos(iPlace.w), sn = sin(iPlace.w), face = c < 0.0 ? -1.0 : 1.0;
    mat2 turn = turned(iPlace.z);
    p *= iLife.z;
    p.z *= face; n.z *= face; a.z *= face;
    p = vec3(p.x * c + p.z * sn, p.y, -p.x * sn + p.z * c);
    n = vec3(n.x * c + n.z * sn, n.y, -n.x * sn + n.z * c);
    a = vec3(a.x * c + a.z * sn, a.y, -a.x * sn + a.z * c);
    p.xy = turn * p.xy + iPlace.xy; n.xy = turn * n.xy; a.xy = turn * a.xy;
    p.z += iLife.y;
    vHigh = p.z > 0.45 ? 0.45 + (p.z - 0.45) * 0.12 : p.z; // so that a copy in flight does not darken the whole wall
    vRest = p.xy;
    p = carry(p, 1.0);
    vWorld = p;
    vNormal = carry(n, 0.0);
    vAlong = carry(a, 0.0);
    vSurf = aSurf;
    vKind = vec3(sort, aLook.zy);
    int k = int((aLook.x - sort) / 16.0 + 0.5) * 3;
    vDark = uThreads[k]; vMid = uThreads[k + 1]; vLight = uThreads[k + 2];
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
  }
`;

/** From above, only how high things stand */
export const HEIGHT_FRAGMENT = /* glsl */ `
  precision highp float;
  varying float vHigh;
  void main() { gl_FragColor = vec4(vHigh, 0.0, 0.0, 1.0); }
`;

const LIGHT = /* glsl */ `
  uniform sampler2D uHeights;
  uniform vec4 uWindow;     // the part of the wall that uHeights shows: centre and half its size
  uniform vec3 uSun;        // towards the light
  uniform vec3 uSunRest;    // the same, seen from the wall before a copy of it was lifted
  uniform vec3 uCloth;
  uniform vec4 uCut;        // a round piece: centre, radius, and 1 to keep only what is inside it
  uniform vec4 uShade;      // the shadow of the lifted piece: centre, darkness, squash
  uniform float uTexel;     // size of a pixel of uHeights on the wall
  float heightAt(vec2 p, float lod) { return textureLod(uHeights, (p - uWindow.xy) / uWindow.zw * 0.5 + 0.5, lod).r; }

  // How much of the sun reaches a place: walk towards it, and look at an ever wider patch as it gets further away
  float sunlit(vec3 p) {
    vec2 way = uSunRest.xy / uSunRest.z;
    float dark = 0.0;
    for (int i = 0; i < 7; i++) {
      float t = 0.012 + 0.016 * float(i) + 0.0065 * float(i * i);
      float lod = max(0.0, log2(t * 0.5 / uTexel));
      dark = max(dark, (heightAt(p.xy + way * t, lod) - p.z - t) / (0.012 + t * 0.42));
    }
    return 1.0 - clamp(dark, 0.0, 1.0);
  }
  // Hollows are darker
  float open(vec3 p) {
    float base = log2(1.0 / uTexel), d = 0.0;
    d += max(0.0, heightAt(p.xy, max(0.0, base - 4.6)) - p.z) * 5.0;
    d += max(0.0, heightAt(p.xy, max(0.0, base - 3.4)) - p.z) * 4.0;
    d += max(0.0, heightAt(p.xy, max(0.0, base - 2.2)) - p.z) * 3.0;
    return exp(-d * 1.15);
  }
  // The lifted piece shades the wall below it, and only its own round part is drawn
  float cut(vec2 rest, vec2 here) {
    float d = length(rest - uCut.xy) - uCut.z;
    if (uCut.w > 0.5 && d > 0.0) discard;
    vec2 q = here - uShade.xy;
    vec2 along = uLine;
    q = vec2(dot(q, along), dot(q, vec2(-along.y, along.x)) / max(uShade.w, 0.08));
    return uCut.w > 0.5 ? 1.0 : 1.0 - uShade.z * (1.0 - smoothstep(-0.12, 0.16, (length(q) - uCut.z) / max(uCut.z, 0.01)));
  }
`;

export const SEWN_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec3 vWorld, vNormal, vAlong;
  varying vec4 vSurf;
  varying vec2 vRest;
  varying float vHigh;
  flat varying vec3 vDark, vMid, vLight;
  flat varying vec3 vKind;
  uniform float uPixel; // size of a screen pixel on the wall
  uniform vec2 uLine;
  ${LIGHT}
  float hash(float n) { return fract(sin(n * 91.345 + 7.13) * 47453.5453); }
  void main() {
    float shade = cut(vRest, vWorld.xy);
    float u = vSurf.x, v = vSurf.y, w = vSurf.z, len = vSurf.w, s = abs(v);
    float kind = vKind.x;
    // A tiny nudge, since a stretched-out corner can have no direction at all
    vec3 N = normalize(vNormal + vec3(0.0, 0.0, 1e-4)), U = normalize(vAlong - N * dot(vAlong, N) + vec3(1e-4, 2e-4, 0.0)), V = cross(N, U);
    vec3 E = normalize(cameraPosition - vWorld);
    if (dot(N, E) < 0.0) { N = -N; V = -V; }

    // ---- which way the stitches run, and how far across them we are
    vec3 T = U;
    float across, along = u, metal = 0.0;
    vec3 colour;
    float edge = min((1.0 - s) * w, min(u + 0.03, 1.0 - u) * len * 0.9);
    if (kind < 0.5) {
      // A twisted cord
      float twist = u * len / 0.045 + v * 0.55;
      across = twist * 2.0;
      T = normalize(U + V * 0.9);
      colour = mix(vMid, vLight, 0.4);
      colour *= 0.72 + 0.4 * (1.0 - s * s);
      metal = 0.5;
    } else if (kind < 1.5) {
      // A leaf: slanting stitches on both sides of the rib
      float slant = u * len - s * w * 0.75;
      across = slant / 0.0105;
      T = normalize(U * 0.8 + V * sign(v) * 0.62);
      float jag = hash(floor(across) + vKind.y * 91.0) - 0.5;
      float t = s + jag * 0.26;
      vec3 one = v > 0.0 ? vMid : mix(vDark, vMid, 0.35), two = v > 0.0 ? vLight : vMid;
      colour = mix(mix(vDark, one, smoothstep(0.1, 0.16, t)), two, smoothstep(0.52, 0.58, t));
      // Side veins, in a lighter thread
      float vein = abs(fract((u * len - s * w * 0.75) / (len * 0.105)) - 0.5) * len * 0.105;
      colour = mix(vLight * 1.1, colour, smoothstep(0.0, max(0.006, uPixel), vein - 0.0015) * 0.55 + 0.45);
      float rib = s * w - 0.007 * (1.2 - u);
      colour = mix(vLight * 1.35, colour, smoothstep(-uPixel * 0.6, uPixel * 0.6, rib));
      metal = 0.25;
    } else if (kind < 2.5) {
      // A petal: long and short stitches from the tip towards the heart
      vec2 round_ = vec2((u - 0.62) / 0.38, v * w / vKind.z);
      if (round_.x > 0.0) edge = (1.0 - length(round_)) / length(round_ / vec2(0.38 * len, vKind.z)) * length(round_);
      across = v * w * 0.6 / 0.0095 + v * 6.0;
      float jag = hash(floor(across) + vKind.y * 57.0);
      float jag2 = hash(floor(across) + 31.0 + vKind.y * 57.0);
      float t = u + 0.12 * s;
      colour = mix(vDark, vMid, smoothstep(0.0, 0.05, t - 0.34 - 0.16 * jag));
      colour = mix(colour, vLight, smoothstep(0.0, 0.05, t - 0.74 - 0.14 * jag2));
      // A few long dark stitches out of the heart
      float ray = abs(fract(v * 3.5 + 0.5) - 0.5) / 3.5 * w;
      colour = mix(colour, vDark, (1.0 - smoothstep(0.004, 0.004 + max(0.003, uPixel), ray)) * step(u, 0.62 + 0.12 * cos(v * 9.0)) * 0.8);
    } else if (kind < 3.5) {
      // Knots and berries: stitches laid side by side over padding
      across = v * w / 0.0095;
      float light = smoothstep(-0.7, 1.0, dot(N, normalize(vec3(-0.45, 0.6, 0.65))));
      colour = mix(vDark, mix(vMid, vLight, smoothstep(0.55, 1.0, light)), smoothstep(0.12, 0.6, light));
      metal = 0.35;
      edge = 1.0;
    } else {
      // A feather: barbs slant from the quill
      float slant = u * len + s * w * 1.1;
      across = slant / 0.0105;
      T = normalize(U * 0.75 - V * sign(v) * 0.66);
      float jag = hash(floor(across) + vKind.y * 91.0) - 0.5;
      colour = mix(vDark, vMid, smoothstep(0.2, 0.3, u + jag * 0.1));
      colour = mix(colour, vLight, smoothstep(0.66, 0.72, u + jag * 0.12));
      colour = mix(vLight, colour, smoothstep(-uPixel * 0.5, uPixel * 0.5, s * w - 0.0035));
    }

    // ---- single threads, while they are wide enough to be seen
    float wide = fwidth(across);
    float seen = 1.0 - smoothstep(0.28, 0.75, wide);
    float f = fract(across) * 2.0 - 1.0;
    vec3 side = normalize(cross(N, T) + vec3(1e-4, 0.0, 0.0));
    vec3 n = normalize(N + side * f * 0.62 * seen);
    float own = hash(floor(across) * 1.7 + vKind.y * 13.0);
    colour *= mix(1.0, (0.86 + 0.28 * own) * (1.0 - 0.42 * f * f * f * f), seen);

    // ---- a drawn outline: gold thread, and a dark one inside it
    if (kind > 0.5 && edge < 0.9) {
      float gold = 0.0062;
      vec3 cordGold = vec3(0.78, 0.42, 0.09);
      // From far away a line covers only part of a pixel, and is fainter by as much
      float soft = max(uPixel, 0.0012), part = min(1.0, gold / soft * 1.3);
      float ink = 1.0 - smoothstep(gold * 1.5, gold * 2.3 + soft, edge);
      colour = mix(colour, vDark * 0.45, ink * 0.75 * part);
      float g = (1.0 - smoothstep(-0.5, 0.6, (edge - gold) / soft)) * part;
      colour = mix(colour, cordGold, g);
      metal = mix(metal, 1.0, g);
      T = normalize(mix(T, U, g));
    }

    // ---- light on silk
    float sun = sunlit(vec3(vRest, vHigh)), air = open(vec3(vRest, vHigh));
    float facing = dot(n, uSun);
    float day = clamp((facing + 0.18) / 1.18, 0.0, 1.0) * mix(0.1, 1.0, sun);
    vec3 H = normalize(uSun + E);
    float th = dot(T, H);
    float sheen = pow(max(0.0, 1.0 - th * th), 26.0) * pow(max(0.0, dot(n, H)), 5.0);
    vec3 c = colour * (day * vec3(1.32, 1.18, 0.98) + air * mix(vec3(0.05, 0.07, 0.14), vec3(0.13, 0.145, 0.19), n.z * 0.5 + 0.5));
    c += (colour * 1.1 + 0.05) * vec3(1.0, 0.9, 0.74) * sheen * mix(0.12, 1.0, sun) * mix(0.3, 1.15, metal);
    c *= mix(0.55, 1.0, air) * shade;
    gl_FragColor = vec4(clamp(c, 0.0, 8.0), 1.0);
  }
`;

/** The cloth itself */
export const CLOTH_VERTEX = /* glsl */ `
  varying vec2 vRest;
  varying vec3 vWorld;
  ${CARRY}
  void main() {
    vec3 p = (modelMatrix * vec4(position, 1.0)).xyz;
    vRest = p.xy;
    vWorld = carry(p, 1.0);
    gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
  }
`;
export const CLOTH_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec2 vRest;
  varying vec3 vWorld;
  uniform float uPixel;
  uniform vec2 uLine;
  ${LIGHT}
  void main() {
    float shade = cut(vRest, vWorld.xy);
    vec3 E = normalize(cameraPosition - vWorld), H = normalize(uSun + E);
    // Twill: slanting ribs
    float rib = (vRest.x + vRest.y) / 0.02;
    float seen = 1.0 - smoothstep(0.25, 0.7, fwidth(rib));
    float f = fract(rib) * 2.0 - 1.0;
    vec3 n = normalize(vec3(vec2(0.7071) * f * 0.5 * seen, 1.0));
    float sun = sunlit(vec3(vRest, 0.0)), air = open(vec3(vRest, 0.0));
    float day = clamp(dot(n, uSun), 0.0, 1.0) * mix(0.08, 1.0, sun);
    float th = dot(vec3(0.7071, -0.7071, 0.0), H);
    vec3 c = uCloth * (day * vec3(1.15, 1.1, 1.05) + air * vec3(0.14, 0.16, 0.22)) * (1.0 - 0.25 * f * f * seen);
    c += (uCloth + 0.004) * pow(max(0.0, 1.0 - th * th), 30.0) * pow(max(0.0, H.z), 6.0) * 1.1 * mix(0.1, 1.0, sun);
    gl_FragColor = vec4(c * mix(0.45, 1.0, air) * shade, 1.0);
  }
`;

/** The mark of the rule that holds at a place, drawn as thin lines of light over the wall */
export const MARK_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec2 vRest;
  varying vec3 vWorld;
  uniform vec2 uLine;
  uniform vec2 uCentre;  // of the mark
  uniform vec4 uMark;    // sides of the shape at a turning point, or −1 for a mirror, −2 for a glide, −3 for a step; strength; rim radius; rim strength
  uniform float uPixel, uSize;
  float line(float d, float half_) { return 1.0 - smoothstep(half_ - uPixel * 0.3, half_ + uPixel, d) + 0.16 * exp(-max(d - half_, 0.0) / (uPixel * 4.0)); }
  void main() {
    vec2 r = vRest - uCentre;
    vec2 q = vec2(dot(r, uLine), dot(r, vec2(-uLine.y, uLine.x)));
    float a = 0.0, thin = uPixel * 1.1;
    if (uMark.x > 0.5) {
      float k = uMark.x, turn = 6.2831853 / max(k, 2.0);
      float angle = atan(r.x, r.y);
      float d;
      if (k < 2.5) d = (length(vec2(max(abs(r.y) - uSize * 0.45, 0.0), abs(r.x) * 1.0 + abs(r.y) * 0.5)) - uSize * 0.42); // a lens for a half turn
      else d = cos(floor(0.5 + angle / turn) * turn - angle) * length(r) - uSize * 0.62;
      a = max(line(abs(d), thin), 0.55 * (1.0 - smoothstep(-uPixel, uPixel, d)));
    } else if (uMark.x > -1.5) a = line(abs(abs(q.y) - uPixel * 3.0), thin * 0.6);
    else if (uMark.x > -2.5) a = line(abs(q.y), thin) * smoothstep(-0.05, 0.05, sin(q.x / uSize * 9.0) + 0.35);
    float fade = uMark.x > 0.5 ? 1.0 : 1.0 - smoothstep(uSize * 6.0, uSize * 34.0, length(r));
    a *= uMark.y * fade;
    a = max(a, uMark.w * line(abs(length(vRest - uCentre) - uMark.z), thin * 1.6));
    if (a < 0.004) discard;
    gl_FragColor = vec4(vec3(1.0, 0.78, 0.4) * 1.3 * a, a);
  }
`;
