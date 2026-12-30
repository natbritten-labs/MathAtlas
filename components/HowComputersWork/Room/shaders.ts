import { RELIEF, TILE, TOP } from './chip';

/** The light, the metals, and the colours of fine wiring, shared by everything */
const LIGHT = /* glsl */ `
  uniform vec3 uEye;
  uniform vec3 uSun;      // towards the middle of the big soft lamp

  float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  /** What a mirror sees in this studio: a long lamp behind soft cloth, a thin one beside it, a cold window opposite, and darkness */
  vec3 studio(vec3 r, float rough) {
    vec3 a = normalize(vec3(uSun.y, -uSun.x, 0.0) + vec3(1e-4, 0, 0));
    vec3 b = cross(a, uSun);
    float d = dot(r, uSun);
    vec2 q = vec2(dot(r, a), dot(r, b)) / max(d, 0.08);
    float s = 0.025 + rough;
    float lamp = smoothstep(0.46 + s, 0.46 - s, abs(q.x)) * smoothstep(0.07 + s, 0.07 - s, abs(q.y)) * step(0.0, d);
    float strip = smoothstep(0.7 + s, 0.7 - s, abs(q.x)) * smoothstep(0.02 + s, 0.02 - s * 0.5, abs(q.y - 0.36)) * step(0.0, d);
    vec3 w = normalize(vec3(-uSun.x * 1.6 - 0.5, -0.55, 0.42));
    float window = smoothstep(0.80 - rough * 0.4, 0.97, dot(r, w));
    vec3 sky = mix(vec3(0.006, 0.006, 0.014), vec3(0.028, 0.032, 0.085), smoothstep(-0.1, 0.95, r.z));
    // Looking down, a mirror sees the violet floor
    sky = mix(sky, vec3(0.022, 0.018, 0.075), smoothstep(0.05, -0.35, r.z));
    return sky + vec3(1.0, 0.93, 0.83) * (lamp * 1.4 + strip * 0.95) + vec3(0.30, 0.42, 0.95) * window * 0.55;
  }
  /** The colour of one wavelength, in nanometres */
  vec3 wavelength(float l) {
    vec3 x = (vec3(l) - vec3(618.0, 540.0, 455.0)) / vec3(46.0, 38.0, 30.0);
    vec3 c = exp(-x * x);
    c.r += 0.28 * exp(-pow((l - 415.0) / 22.0, 2.0));
    return c;
  }
  /** Fine parallel lines, d nanometres apart, send each colour its own way: d · u is a whole number of wavelengths */
  vec3 grating(float d, float u) {
    float path = d * abs(u);
    return wavelength(path) + 0.55 * wavelength(path * 0.5) + 0.3 * wavelength(path / 3.0);
  }
`;

const NET = /* glsl */ `
  uniform sampler2D uNets; // one column a signal, one row a copy: value, value before, when it changed
  uniform float uTile;
  uniform float uSwift;    // seconds a signal takes to cross its wiring
  uniform float uNow;
  /** How high the signal is at a point part of the way along its wiring */
  float signal(float net, float far) {
    if (net < 0.0) return 0.0;
    vec4 s = texelFetch(uNets, ivec2(int(net + 0.5), int(uTile + 0.5)), 0);
    float t = (uNow - s.z) / uSwift - far;
    return mix(s.y, s.x, smoothstep(0.0, 0.10, t));
  }
  /** Extra light right behind the front of a rising signal */
  float front(float net, float far) {
    if (net < 0.0) return 0.0;
    vec4 s = texelFetch(uNets, ivec2(int(net + 0.5), int(uTile + 0.5)), 0);
    float t = (uNow - s.z) / uSwift - far;
    return s.x * (1.0 - s.y) * smoothstep(0.0, 0.05, t) * exp(-max(t, 0.0) * 5.0);
  }
`;

export const BOX_VERTEX = /* glsl */ `
  attribute vec3 aLow, aHigh;
  attribute vec4 aFrom;
  attribute vec3 aStuff;
  uniform vec2 uShift;
  uniform float uTile;
  varying vec3 vAt;    // in the world
  varying vec2 vHome;  // in this copy of the circuit
  varying vec3 vFace;
  varying vec3 vIn;    // distance from the low corner, and
  varying vec3 vSize;  // the size of the box
  flat varying vec4 vFrom;
  flat varying vec3 vStuff;
  void main() {
    vec3 low = aLow, high = aHigh;
    // Only the adder in the middle has tiles with numbers. The copies have small plain contacts.
    if (abs(aStuff.x - 10.0) < 0.5 && uTile > 0.5) {
      vec2 m = (low.xy + high.xy) * 0.5;
      low.xy = m - 0.5;
      high.xy = m + 0.5;
    }
    vec3 p = mix(low, high, position);
    vHome = p.xy;
    vIn = p - low;
    vSize = high - low;
    vFace = normal;
    vFrom = aFrom;
    // Only our own carry is picked out in white
    vStuff = vec3(aStuff.xy, uTile > 0.5 ? 0.0 : aStuff.z);
    vAt = p + vec3(uShift, 0.0);
    gl_Position = projectionMatrix * viewMatrix * vec4(vAt, 1.0);
  }
`;

/** What shines, seen from above: it lights the silicon and the wires around it */
export const GLOW_FRAGMENT = /* glsl */ `
  ${NET}
  varying vec2 vHome;
  flat varying vec4 vFrom;
  flat varying vec3 vStuff;
  void main() {
    if (vStuff.x > 8.5 && vStuff.x < 9.5) discard;
    float far = vFrom.z + (abs(vHome.x - vFrom.x) + abs(vHome.y - vFrom.y)) * vFrom.w;
    float s = signal(vStuff.y, far);
    gl_FragColor = vec4(mix(vec3(0.62, 0.28, 0.08), vec3(1.7, 1.35, 1.0), vStuff.z) * s * (1.0 + 2.0 * front(vStuff.y, far)) * (vStuff.x < 5.5 ? 0.25 : vStuff.x < 6.5 ? mix(0.4, 0.8, vStuff.z) : vStuff.x > 9.5 ? 0.45 : 1.0), 1.0);
  }
`;

const SURROUND = /* glsl */ `
  uniform sampler2D uRelief; // colour and height of the circuit from above
  uniform sampler2D uTall;   // its height alone, sharp
  uniform sampler2D uGlow;   // what shines, from above
  uniform vec4 uGlowBox;     // its middle, and one over its size
  uniform vec2 uCell;        // the size of one copy
  uniform vec2 uMiddle;      // the middle of the one with tiles
  uniform vec4 uPool;        // the pool of light: middle, size, and how dark it is outside
  float heightAt(vec2 p, float lod) { return textureLod(uRelief, p / uCell + 0.5, lod).a * ${RELIEF.toFixed(1)}; }
  vec3 glowAt(vec2 p, float lod) {
    vec2 uv = (p - uGlowBox.xy) * uGlowBox.zw + 0.5;
    vec2 e = smoothstep(vec2(0.0), vec2(0.04), uv) * smoothstep(vec2(1.0), vec2(0.96), uv);
    return textureLod(uGlow, uv, lod).rgb * e.x * e.y;
  }
  /** The copies have no tiles, so there they cast no shadow */
  float tall(vec2 p) {
    float h = textureLod(uTall, p / uCell + 0.5, 0.0).r * ${RELIEF.toFixed(1)};
    vec2 d = abs(p - uMiddle) / uCell;
    return h > ${(TILE - 0.1).toFixed(2)} && max(d.x, d.y) > 0.5 ? 0.0 : h;
  }
  /** Does anything stand between here and the lamp? Two looks, at two ends of the lamp. */
  float shadow(vec3 p, vec3 l) {
    vec2 k = l.xy / max(l.z, 0.3);
    vec2 wide = vec2(-l.y, l.x) * 0.05;
    vec2 dark = vec2(0.0);
    for (int i = 1; i <= 11; i++) {
      float up = 0.12 + float(i) * 0.6;
      float z = p.z + up;
      if (z > 7.4) break;
      vec2 h = vec2(tall(p.xy + (k + wide) * up), tall(p.xy + (k - wide) * up)) - z;
      // The tiles stand high above the silicon under a wide lamp, so their shadows are faint
      vec2 faint = mix(vec2(1.0), vec2(0.3), step(${(TILE - 0.1).toFixed(2)}, h + z));
      dark = max(dark, step(0.0, h) * smoothstep(1.1, 0.75, h) * faint);
    }
    return 1.0 - 0.5 * (dark.x + dark.y);
  }
  float open(vec3 p) {
    float near = clamp((heightAt(p.xy, 3.5) - p.z) * 0.34, 0.0, 1.0);
    float wide = clamp((heightAt(p.xy, 5.5) - p.z) * 0.30, 0.0, 1.0);
    return (1.0 - 0.75 * near) * (1.0 - 0.5 * wide);
  }
  float pool(vec2 p) {
    vec2 q = (p - uPool.xy) / (uPool.z * vec2(1.25, 0.85));
    return mix(uPool.w, 1.0, exp(-dot(q, q)));
  }
`;

export const BOX_FRAGMENT = /* glsl */ `
  ${LIGHT}
  ${NET}
  ${SURROUND}
  uniform float uTurn;  // which way up the digits are, in quarter turns
  uniform vec4 uPick;   // the box round what was tapped: low x, low y, high x, high y
  uniform float uPicked;
  varying vec3 vAt;
  varying vec2 vHome;
  varying vec3 vFace;
  varying vec3 vIn;
  varying vec3 vSize;
  flat varying vec4 vFrom;
  flat varying vec3 vStuff;

  /** A nought or a one, drawn about the middle of its pad */
  float digit(vec2 p, float one) {
    float w = max(fwidth(p.x), fwidth(p.y));
    vec2 o = p / vec2(0.60, 0.92);
    float ring = abs(length(o) - 0.82) * 0.70 - 0.115 - 0.05 * abs(o.x);
    vec2 a = abs(p) - vec2(0.13, 0.86);
    float stem = max(a.x, a.y);
    vec2 f = abs(p - vec2(0.0, -0.80)) - vec2(0.46, 0.07);
    vec2 g = p - vec2(-0.22, 0.68);
    float flag = max(abs(g.y - g.x * 0.62) - 0.085, abs(g.x) - 0.24);
    float bar = min(stem, min(max(f.x, f.y), flag));
    return smoothstep(w, -w, mix(ring, bar, step(0.5, one)));
  }

  void main() {
    int stuff = int(vStuff.x + 0.5);
    if (stuff == 10 && uTile > 0.5) stuff = 8;
    bool carry = vStuff.z > 0.5;
    vec3 v = normalize(uEye - vAt);
    bool upper = stuff == 11;
    float net = vStuff.y;
    float far = vFrom.z + (abs(vHome.x - vFrom.x) + abs(vHome.y - vFrom.y)) * vFrom.w;

    // The channel under a gate line: gold where p-type conducts, blue where n-type does
    if (stuff == 9) {
      float s = signal(net, 0.8);
      bool n = vFrom.w > 0.0;
      float on = n ? s : 1.0 - s;
      vec3 c = n ? vec3(0.10, 0.42, 1.0) : vec3(1.0, 0.56, 0.12);
      gl_FragColor = vec4(c * (0.02 + 1.25 * on * (uTile < 0.5 ? 1.0 : 0.4)) * pool(vAt.xy), 1.0);
      return;
    }

    // Round the edges a little. A far edge is one pixel of highlight.
    vec3 m = min(vIn, vSize - vIn);
    vec3 side = sign(vIn - vSize * 0.5);
    float unit = upper ? vSize.z * 0.055 : 0.055;
    vec3 grain = max(fwidth(vIn), vec3(1e-5));
    vec3 near = (1.0 - abs(vFace)) * side * (1.0 - smoothstep(vec3(0.0), max(vec3(unit), grain * 1.1), m));
    near.z = max(near.z, 0.0);
    // Where a wire runs into another of the same height there is no edge
    if (!upper && vFace.z > 0.5) {
      float h = heightAt(vAt.xy + near.xy * (unit + 0.16), 0.0);
      near *= smoothstep(0.03, 0.12, abs(h - vAt.z));
    }
    vec3 n = normalize(vFace + near * 0.95);
    // Polishing leaves each wire very slightly domed, so a lamp draws a line along it
    float along = step(vSize.y, vSize.x);
    if (stuff > 2 && vFace.z > 0.5) {
      vec2 dome = (vIn.xy / vSize.xy - 0.5) * vec2(1.0 - along, along);
      if (stuff == 10 || stuff == 4) dome = (vIn.xy / vSize.xy - 0.5) * 0.4;
      n.xy += dome * 0.46 * min(1.0, (upper ? 12.0 : 0.6) / min(vSize.x, vSize.y));
    }
    float broad = noise(vAt.xy * (upper ? 0.05 : 0.55) + vFrom.xy) - 0.5;
    float grit = noise(vAt.xy * (upper ? 0.9 : 6.0)) - 0.5;
    n = normalize(n + vec3(broad, -broad, 0.0) * 0.024 + vec3(grit, -grit, 0.0) * 0.007);

    vec3 r = reflect(-v, n);
    vec3 metal; float rough = 0.035; float body = 0.018;
    if (stuff == 1) { metal = vec3(0.03, 0.11, 0.17); rough = 0.12; }
    else if (stuff == 2) { metal = vec3(0.17, 0.035, 0.16); rough = 0.12; }
    else if (stuff == 3) { metal = vec3(0.30, 0.27, 0.36); rough = 0.14; }
    else if (stuff == 4) { metal = vec3(0.52, 0.50, 0.50); }
    else if (stuff == 5) { metal = vec3(0.80, 0.30, 0.16); }
    else if (stuff == 6) { metal = vec3(0.92, 0.45, 0.22); }
    else if (stuff == 7) { metal = vec3(0.98, 0.66, 0.33); }
    else if (stuff == 8 || stuff == 10) { metal = vec3(1.0, 0.77, 0.43); }
    else metal = mix(vec3(0.85, 0.34, 0.17), vec3(1.0, 0.72, 0.38), vFrom.z / 3.0);

    float shade = 1.0, ao = 1.0;
    vec3 spill = vec3(0.0);
    if (!upper) {
      shade = shadow(vAt + n * 0.03, uSun);
      ao = open(vAt);
      if (vFace.z < 0.5) ao *= 0.35 + 0.65 * smoothstep(-0.2, 1.0, vIn.z / vSize.z);
      spill = (glowAt(vAt.xy + n.xy * 0.5, 3.0) * 0.30 + glowAt(vAt.xy + n.xy * 1.2, 4.6) * 0.55) * (1.0 - 0.10 * vAt.z);
    } else ao = 0.35 + 0.65 * smoothstep(100.0, 250.0, vAt.z);
    float fresnel = pow(clamp(1.0 - dot(n, v), 0.0, 1.0), 5.0);
    vec3 f = metal + (1.0 - metal) * fresnel * 0.6;
    vec3 c = f * studio(r, rough) * mix(0.22, 1.0, shade) * ao;
    c += metal * metal * (max(dot(n, uSun), 0.0) * 0.09 * shade + body) * ao;
    float light = upper ? 1.0 : pool(vAt.xy) * (uTile < 0.5 ? 1.0 : 0.34);
    c *= light;
    // Power rails and posts carry no signal, so the lamp must not make them look as if they did
    if ((stuff == 5 || stuff == 7) && net < 0.0) c *= stuff == 5 ? 0.55 : 0.38;
    float s = signal(net, far);
    c += metal * spill * (vFace.z > 0.5 ? 0.26 : 0.34) * (1.0 - s);

    // A high signal: the metal itself is hot with light, brighter along its middle
    if (s > 0.001 || stuff == 10) {
      float flash = front(net, far);
      float dimmed = uTile < 0.5 ? 1.0 : 0.20;
      vec2 mid = abs(vIn.xy / vSize.xy - 0.5) * 2.0;
      float across = along > 0.5 ? mid.y : mid.x;
      if (vFace.z < 0.5) across = 0.75;
      float power = stuff == 3 ? 0.12 : stuff == 4 ? 0.25 : stuff == 5 ? 0.20 : stuff == 6 ? 0.30 : stuff == 7 ? 0.62 : 0.7;
      if (vFace.z < 0.5) power *= 0.25 + 0.45 * vIn.z / vSize.z;
      float core = pow(max(1.0 - across * across, 0.0), 1.5);
      float tone = clamp(core + 0.5 * flash, 0.0, 1.0);
      // Signals inside a gate glow like copper, signals between gates like gold, and the carry nearly white
      vec3 hot = stuff < 7 ? mix(vec3(1.0, 0.24, 0.05), vec3(1.0, 0.50, 0.20), tone) : mix(vec3(1.0, 0.34, 0.06), vec3(1.0, 0.70, 0.32), tone);
      if (carry) {
        hot = mix(vec3(1.0, 0.70, 0.42), vec3(1.0, 0.95, 0.86), tone);
        power = stuff == 3 ? 0.35 : stuff == 4 ? 0.8 : stuff == 5 ? 0.8 : stuff == 6 ? 1.25 : 1.9;
      }
      if (stuff == 10) {
        vec2 q = vIn.xy - vSize.xy * 0.5;
        if (uTurn > 0.5) q = vec2(q.y, -q.x);
        float mark = vFace.z > 0.5 ? digit(q / 1.28, step(0.5, s)) : 0.0;
        float rim = vFace.z > 0.5 ? smoothstep(0.34, 0.20, abs(min(m.x, m.y) - 0.34) * 2.2) : 0.0;
        c *= mix(0.42, 0.34, s); // brushed, so that a plain pad is never as bright as a lit one
        c += metal * 0.085 * light * (1.0 - s);
        c *= 1.0 - 0.93 * mark * (1.0 - s);
        c += hot * (mark * 1.7 + rim * 0.45 + 0.06) * s * dimmed;
      } else {
        c = mix(c, c * 0.8, s) + hot * s * power * (0.16 + 1.05 * core) * dimmed * (1.0 + 1.1 * flash);
      }
    }
    // What was tapped stands out, and the rest steps back
    vec2 inside = smoothstep(uPick.xy - 0.8, uPick.xy + 0.2, vHome) * smoothstep(uPick.zw + 0.8, uPick.zw - 0.2, vHome);
    c *= mix(1.0, mix(0.42, 1.25, inside.x * inside.y * (uTile < 0.5 ? 1.0 : 0.0)), uPicked);
    gl_FragColor = vec4(max(c, 0.0), 1.0);
  }
`;

export const FLAT_VERTEX = /* glsl */ `
  varying vec3 vAt;
  varying vec3 vFace;
  void main() {
    vec4 p = modelMatrix * vec4(position, 1.0);
    vAt = p.xyz;
    vFace = normal;
    gl_Position = projectionMatrix * viewMatrix * p;
  }
`;

/** The silicon under everything: dark, polished, and violet blue from the thin glass on it */
export const GROUND_FRAGMENT = /* glsl */ `
  ${LIGHT}
  ${SURROUND}
  uniform vec4 uWell; // where the n-type wells run: bottom and top of one, and of the other
  uniform vec2 uModel; // how far out there are real boxes, from the middle
  uniform float uPicked;
  varying vec3 vAt;
  void main() {
    vec3 v = normalize(uEye - vAt);
    vec3 n = normalize(vec3((noise(vAt.xy * 0.22) - 0.5) * 0.02, (noise(vAt.yx * 0.22 + 7.0) - 0.5) * 0.02, 1.0));
    vec3 r = reflect(-v, n);
    vec3 c;
    vec2 past = abs(vAt.xy) - uModel;
    if (max(past.x, past.y) < 0.0) {
      float ao = open(vAt);
      float shade = shadow(vAt, uSun);
      // Doping changes the tone of the silicon only a little, and its edges are soft
      float y = mod(vAt.y - uMiddle.y + uCell.y * 0.5, uCell.y) + uMiddle.y - uCell.y * 0.5;
      vec2 in2 = smoothstep(uWell.xz - 1.8, uWell.xz + 1.8, vec2(y)) * smoothstep(uWell.yw + 1.8, uWell.yw - 1.8, vec2(y));
      float well = in2.x + in2.y;
      vec2 off = min(abs(vec2(y) - uWell.xz), abs(vec2(y) - uWell.yw));
      float seam = smoothstep(0.16, 0.05, min(off.x, off.y));
      // Thin glass over silicon: near black, and its colour drifts with its thickness and the angle
      float thick = noise(vAt.xy * 0.035) + 0.4 * noise(vAt.xy * 0.11);
      vec3 film = mix(vec3(0.021, 0.019, 0.044), vec3(0.013, 0.025, 0.046), smoothstep(0.35, 1.05, thick + 1.6 * (v.z - 0.75)));
      film = mix(film, vec3(0.034, 0.017, 0.044), well * 0.5);
      c = film * (0.05 + 0.10 * max(uSun.z, 0.0)) * mix(0.3, 1.0, shade) * ao;
      // Polished: the lamp and the wires above are mirrored in it, more so at a low angle
      float gloss = 0.05 + 0.55 * pow(1.0 - v.z, 3.0);
      c += studio(r, 0.05) * (film * 1.3 + gloss * vec3(0.10, 0.10, 0.12)) * mix(0.35, 1.0, shade) * ao;
      vec2 k = r.xy / max(r.z, 0.25);
      vec3 seen = vec3(0.0);
      for (int i = 0; i < 3; i++) {
        float h = i == 0 ? 6.4 : i == 1 ? 4.5 : 3.0;
        vec4 t = textureLod(uRelief, (vAt.xy + k * h) / uCell + 0.5, 1.6 + 0.2 * h);
        float there = smoothstep(1.1, 0.3, abs(t.a * ${RELIEF.toFixed(1)} - h - 0.2));
        seen = mix(seen, pow(t.rgb, vec3(2.2)), there);
      }
      c += seen * (0.10 + gloss * 1.2) * vec3(0.85, 0.85, 1.0);
      c += seam * vec3(0.003, 0.003, 0.005);
      c *= pool(vAt.xy);
      // And the shining ones, brighter
      vec3 bright = glowAt(vAt.xy + k * 3.0, 1.0) * 0.4 + glowAt(vAt.xy + k * 4.5, 1.2) * 0.4 + glowAt(vAt.xy + k * 6.4, 1.4) * 0.5;
      c += bright * (film * 2.6 + gloss * 0.42);
      c += film * (glowAt(vAt.xy, 3.5) * 1.3 + glowAt(vAt.xy, 5.0) * 1.6);
    } else {
      // Further off, a picture of the same circuit will do
      vec4 t = texture2D(uRelief, vAt.xy / uCell + 0.5);
      vec3 m = pow(t.rgb, vec3(2.2));
      c = m * (studio(r, 0.3) + 0.12) * mix(0.35, 1.0, smoothstep(0.0, 6.0, t.a * ${RELIEF.toFixed(1)}));
      c *= pool(vAt.xy);
    }
    c *= mix(1.0, 0.42, uPicked);
    gl_FragColor = vec4(max(c, 0.0), 1.0);
  }
`;

/** The whole chip, from a hand's breadth away down to its top layer of wiring */
export const DIE_FRAGMENT = /* glsl */ `
  ${LIGHT}
  uniform sampler2D uPlan;
  uniform vec4 uDie;  // its middle, and half its size
  uniform float uTurn; // a tall screen shows the chip turned by a quarter
  uniform vec2 uHole; // half the size of the pit
  varying vec3 vAt;
  varying vec3 vFace;

  vec2 turned(vec2 a) { return uTurn > 0.5 ? vec2(a.y, -a.x) : a; }
  /** Lines w wide every p, drawn sharply, and fading to their average where they are too fine to see */
  float lines(float x, float p, float w) {
    float f = max(fwidth(x), 1e-3);
    float d = abs(mod(x + p * 0.5, p) - p * 0.5);
    float l = smoothstep(w * 0.5 + f * 0.7, w * 0.5 - f * 0.7, d);
    return mix(l, w / p, smoothstep(0.22, 0.5, f / p));
  }

  void main() {
    vec2 q = vAt.xy - uDie.xy;
    vec3 v = normalize(uEye - vAt);
    vec2 edge = uDie.zw - abs(q);
    if (vFace.z < 0.5) {
      // The sawn sides: grey silicon under the thin bright line of the wiring
      vec3 r = reflect(-v, normalize(vFace + vec3(0, 0, 0.15)));
      float depth = ${TOP.toFixed(1)} - vAt.z;
      vec3 c = vec3(0.30, 0.31, 0.36) * (studio(r, 0.3) + 0.02) * (0.6 + 0.4 * noise(vec2(dot(vAt.xy, vec2(1.0)) * 0.012, depth * 0.05)));
      c += vec3(0.5, 0.34, 0.22) * smoothstep(90.0, 30.0, depth) * 0.25;
      gl_FragColor = vec4(c, 1.0);
      return;
    }
    if (abs(vAt.x) < uHole.x && abs(vAt.y) < uHole.y) discard;
    vec2 uv = q / uDie.zw * 0.5 + 0.5;
    vec4 plan = texture2D(uPlan, uv);
    float memory = smoothstep(0.35, 0.5, plan.g) * smoothstep(0.65, 0.5, plan.g);
    float logic = smoothstep(0.75, 0.95, plan.g);
    // Pads for the outside world, all round the rim
    vec2 pitch = abs(mod(q, 320.0) - 160.0);
    float beside = min(edge.x, edge.y);
    float gap = edge.x < edge.y ? pitch.y : pitch.x;
    float corner = step(1300.0, max(edge.x, edge.y));
    float px = max(length(fwidth(vAt.xy)), 1e-3);

    float pad = smoothstep(105.0 + px, 105.0 - px, gap) * smoothstep(170.0 + px, 170.0 - px, abs(beside - 590.0)) * corner;

    // What is inside each kind of block, coarse to fine
    float rows = memory * (1.0 - (1.0 - lines(q.y, 820.0, 60.0)) * (1.0 - lines(q.x, 1230.0, 90.0) ) );
    float banks = memory * lines(q.x, 410.0, 24.0);
    float felt = noise(q / 210.0) * 0.5 + noise(q / 74.0) * 0.32 + noise(q / 520.0) * 0.45;
    float cells = mix(0.9, 0.35 + 0.95 * felt, logic);
    float bright = plan.b * cells * (1.0 - 0.72 * max(rows, banks * 0.6));

    // The wiring of the top layer, which we will fly down between
    float wire = lines(vAt.x, 66.0, 28.0);
    float under = lines(vAt.y, 36.0, 15.0);
    float close = smoothstep(15.0, 4.0, px);

    // Which colours come this way? The lines of each block have their own spacing and direction.
    vec3 lamp = normalize(uSun * 60000.0 + vec3(uDie.xy, 0.0) - vAt);
    vec3 cold = normalize(vec3(-turned(uSun.xy).x * 0.9 - 0.55, -0.35, 0.75));
    float d = mix(620.0, 1240.0, plan.r);
    vec2 across = turned(v.xy);
    // A tall screen sees the chip from another side, so its lamps stand elsewhere
    float tallScreen = step(0.5, uTurn);
    vec2 u = turned(lamp.xy) + across + vec2(-0.3, 0.35) * tallScreen;
    vec2 w = cold.xy + across + vec2(0.2, -0.2) * tallScreen;
    vec2 k = cold.yx * vec2(-1.2, 0.7) + across + vec2(-0.2, 0.2) * tallScreen;
    float turn = plan.a;
    vec3 rainbow = mix(grating(d, u.x) * exp(-u.y * u.y * 1.6), grating(d, u.y) * exp(-u.x * u.x * 5.0), turn);
    vec3 rainbow2 = mix(grating(d * 0.9, w.x), grating(d * 0.9, w.y), 1.0 - turn);
    vec3 rainbow3 = mix(grating(d * 0.75, k.x), grating(d * 0.75, k.y), turn);
    vec3 c = mix(1.0, 1.5, tallScreen) * (rainbow * 1.25 + rainbow2 * 0.50 + rainbow3 * 0.42) * bright * (memory + 0.62 * logic + 0.05);

    // And the plain shine of flat metal
    vec3 n = normalize(vec3((felt - 0.6) * 0.012 * logic, 0.0, 1.0));
    vec3 r = reflect(-v, n);
    vec3 shine = studio(r, 0.12);
    vec3 metal = mix(vec3(0.26, 0.17, 0.20), vec3(0.15, 0.17, 0.34), plan.r);
    c += metal * max(shine - 0.03, 0.0) * (0.3 + 1.3 * bright);
    c = mix(c, vec3(1.0, 0.74, 0.40) * (shine * 0.8 + 0.12), pad * 0.9);
    // Streets between the blocks are dark
    c *= mix(0.35, 1.0, smoothstep(0.02, 0.12, plan.g));

    // Close by, the colour breaks up into separate wires
    float lip = abs(mod(vAt.x + 33.0, 66.0) - 33.0);
    float rim = smoothstep(2.4 + px, 1.0, abs(lip - 13.0)) * wire;
    vec3 copper = vec3(0.88, 0.46, 0.20) * (shine * (0.55 + 0.4 * noise(vec2(vAt.x * 0.4, vAt.y * 0.02))) + 0.05) + vec3(1.0, 0.72, 0.42) * rim * 0.22;
    vec3 deep = vec3(0.35, 0.17, 0.12) * under * (shine + 0.08) + vec3(0.010, 0.008, 0.035);
    c *= mix(1.0, 0.12 + 1.9 * wire, smoothstep(34.0, 18.0, px));
    c = mix(c, mix(deep, copper + c * 0.22, wire), close);

    // The rim of the chip: a seal ring, and a fine bright edge
    float ring = smoothstep(26.0 + px, 12.0, abs(min(edge.x, edge.y) - 190.0));
    c += vec3(0.75, 0.6, 0.42) * (shine + 0.10) * ring * 0.5;
    c = mix(c, vec3(0.6, 0.62, 0.7) * (shine + 0.18), smoothstep(40.0 + px, 0.0, min(edge.x, edge.y)));
    gl_FragColor = vec4(max(c, 0.0), 1.0);
  }
`;

/** The dark polished table the chip lies on */
export const TABLE_FRAGMENT = /* glsl */ `
  ${LIGHT}
  uniform vec4 uDie;
  uniform float uDrop; // how far the table is below the top of the chip
  varying vec3 vAt;
  void main() {
    vec3 v = normalize(uEye - vAt);
    vec3 r = reflect(-v, vec3(0, 0, 1));
    vec2 q = abs(vAt.xy - uDie.xy) - uDie.zw;
    float off = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
    vec3 c = vec3(0.018, 0.018, 0.027) * studio(r, 0.22);
    // It sees the side of the chip, and lies in its shadow close by
    c += vec3(0.05, 0.05, 0.075) * exp(-max(off, 0.0) / (uDrop * 0.7)) * 0.5;
    c *= mix(0.15, 1.0, smoothstep(-200.0, 1500.0, off));
    c *= exp(-pow(length(vAt.xy - uDie.xy) / 34000.0, 2.0));
    gl_FragColor = vec4(max(c, 0.0), 1.0);
  }
`;
