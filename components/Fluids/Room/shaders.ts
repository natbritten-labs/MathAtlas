/** The water is a grid of small squares. Places run from −1 to 1 up it, and further across if it is wide. */
export const GRID_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;
const HEAD = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform vec2 uReach; // half the width and height of the water
  uniform vec2 uCell;  // one square, as a part of the whole
`;

/** Carry something along with the flow */
export const CARRY_FRAGMENT = /* glsl */ `${HEAD}
  uniform sampler2D uFlow, uThing;
  uniform float uDt;
  void main() { gl_FragColor = texture2D(uThing, vUv - uDt * texture2D(uFlow, vUv).xy / (2.0 * uReach)); }
`;
/** Carry it back again, see what the round trip changed, and take half of that away. This keeps fine threads sharp. */
export const MEND_FRAGMENT = /* glsl */ `${HEAD}
  uniform sampler2D uFlow, uThing, uCarried;
  uniform float uDt, uKeep;
  void main() {
    vec2 step = uDt * texture2D(uFlow, vUv).xy / (2.0 * uReach);
    vec4 now = texture2D(uCarried, vUv);
    vec4 mended = now + 0.5 * (texture2D(uThing, vUv) - texture2D(uCarried, vUv + step));
    vec2 from = (floor((vUv - step) / uCell - 0.5) + 0.5) * uCell;
    vec4 a = texture2D(uThing, from), b = texture2D(uThing, from + vec2(uCell.x, 0.0));
    vec4 c = texture2D(uThing, from + vec2(0.0, uCell.y)), d = texture2D(uThing, from + uCell);
    gl_FragColor = clamp(mended, min(min(a, b), min(c, d)), max(max(a, b), max(c, d))) * uKeep;
  }
`;
/** Pushes from your finger, jets from the edges, and the petals of a drop */
export const PUSH_FRAGMENT = /* glsl */ `${HEAD}
  uniform sampler2D uFlow;
  uniform vec4 uJet[3];   // place, direction, speed
  uniform float uNozzle;  // half its width
  uniform vec4 uLine;     // your finger went from here to there
  uniform vec3 uPush;     // and pushed this hard, over this width
  uniform vec4 uDrop;     // place, strength, size
  uniform float uPetals, uTilt;
  void main() {
    vec2 p = (vUv * 2.0 - 1.0) * uReach;
    vec2 v = texture2D(uFlow, vUv).xy;
    for (int i = 0; i < 3; i++) {
      if (uJet[i].w <= 0.0) continue;
      vec2 way = vec2(cos(uJet[i].z), sin(uJet[i].z)), d = p - uJet[i].xy;
      float along = dot(d, way) / uNozzle, across = (d.y * way.x - d.x * way.y) / uNozzle;
      v = mix(v, way * uJet[i].w, smoothstep(1.25, 0.85, abs(across)) * smoothstep(1.6, 1.0, abs(along)));
    }
    if (uPush.z > 0.0) {
      vec2 way = uLine.zw - uLine.xy;
      vec2 d = p - uLine.xy - way * clamp(dot(p - uLine.xy, way) / max(dot(way, way), 1e-8), 0.0, 1.0);
      v = mix(v, uPush.xy, 0.85 * exp(-dot(d, d) / (uPush.z * uPush.z)));
    }
    if (uDrop.z > 0.0) {
      vec2 d = p - uDrop.xy;
      float r = length(d) / uDrop.w;
      v += uDrop.z * d / uDrop.w * exp(-r * r) * 2.0 * cos(uPetals * atan(d.y, d.x) + uTilt);
    }
    gl_FragColor = vec4(v, 0.0, 1.0);
  }
`;
export const SPREAD_FRAGMENT = /* glsl */ `${HEAD}
  uniform sampler2D uFlow;
  void main() {
    float l = texture2D(uFlow, vUv - vec2(uCell.x, 0.0)).x, r = texture2D(uFlow, vUv + vec2(uCell.x, 0.0)).x;
    float b = texture2D(uFlow, vUv - vec2(0.0, uCell.y)).y, t = texture2D(uFlow, vUv + vec2(0.0, uCell.y)).y;
    vec2 c = texture2D(uFlow, vUv).xy;
    if (vUv.x < uCell.x) l = -c.x;
    if (vUv.x > 1.0 - uCell.x) r = -c.x;
    if (vUv.y < uCell.y) b = -c.y;
    if (vUv.y > 1.0 - uCell.y) t = -c.y;
    gl_FragColor = vec4(0.5 * (r - l + t - b), 0.0, 0.0, 1.0);
  }
`;
/** One round of finding the pressure that stops the water from piling up anywhere */
export const PRESSURE_FRAGMENT = /* glsl */ `${HEAD}
  uniform sampler2D uPressure, uSpread;
  void main() {
    float s = texture2D(uPressure, vUv - vec2(uCell.x, 0.0)).x + texture2D(uPressure, vUv + vec2(uCell.x, 0.0)).x
      + texture2D(uPressure, vUv - vec2(0.0, uCell.y)).x + texture2D(uPressure, vUv + vec2(0.0, uCell.y)).x;
    gl_FragColor = vec4(0.25 * (s - texture2D(uSpread, vUv).x), 0.0, 0.0, 1.0);
  }
`;
export const RELEASE_FRAGMENT = /* glsl */ `${HEAD}
  uniform sampler2D uFlow, uPressure;
  void main() {
    vec2 slope = 0.5 * vec2(
      texture2D(uPressure, vUv + vec2(uCell.x, 0.0)).x - texture2D(uPressure, vUv - vec2(uCell.x, 0.0)).x,
      texture2D(uPressure, vUv + vec2(0.0, uCell.y)).x - texture2D(uPressure, vUv - vec2(0.0, uCell.y)).x);
    vec2 v = texture2D(uFlow, vUv).xy;
    vec2 around = 0.25 * (texture2D(uFlow, vUv + vec2(uCell.x, 0.0)).xy + texture2D(uFlow, vUv - vec2(uCell.x, 0.0)).xy
      + texture2D(uFlow, vUv + vec2(0.0, uCell.y)).xy + texture2D(uFlow, vUv - vec2(0.0, uCell.y)).xy);
    gl_FragColor = vec4(mix(v, around, 0.05) - slope, 0.0, 1.0); // the mix is the water's viscosity
  }
`;
export const INK_FRAGMENT = /* glsl */ `${HEAD}
  uniform sampler2D uInk;
  uniform vec4 uJet[3];
  uniform vec3 uJetInk[6]; // each side of a jet has its own colour
  uniform float uNozzle, uClock;
  uniform vec4 uBlob[2];   // place, size, how much
  uniform vec3 uColour[2];
  uniform vec4 uLine;
  uniform vec4 uTrail;   // colour and how much
  uniform float uWidth;
  void main() {
    vec2 p = (vUv * 2.0 - 1.0) * uReach;
    vec3 c = texture2D(uInk, vUv).rgb;
    for (int i = 0; i < 3; i++) {
      if (uJet[i].w <= 0.0) continue;
      vec2 way = vec2(cos(uJet[i].z), sin(uJet[i].z)), d = p - uJet[i].xy;
      float along = dot(d, way) / uNozzle, across = (d.y * way.x - d.x * way.y) / uNozzle;
      float mask = smoothstep(1.1, 0.95, abs(across)) * smoothstep(1.4, 1.1, abs(along));
      // Fine layers of paler ink, so that you can see how they get wound up
      vec3 own = across > 0.0 ? uJetInk[i * 2] : uJetInk[i * 2 + 1];
      float layer = 0.5 + 0.5 * cos(across * 14.0 + 0.8 * sin(uClock * 9.0));
      vec3 wanted = mix(own * 1.5, mix(own, vec3(1.0, 0.80, 0.55), 0.6) * 1.25, smoothstep(0.75, 1.0, layer));
      wanted *= mix(1.0, 0.12, smoothstep(0.3, 0.0, layer));
      c = mix(c, wanted, mask);
    }
    for (int i = 0; i < 2; i++) {
      float r = length(p - uBlob[i].xy) / max(uBlob[i].z, 1e-4);
      c += uColour[i] * uBlob[i].w * smoothstep(1.0, 0.9, r) * (0.55 + 0.45 * cos(r * 19.0));
    }
    vec2 way = uLine.zw - uLine.xy;
    vec2 d = p - uLine.xy - way * clamp(dot(p - uLine.xy, way) / max(dot(way, way), 1e-8), 0.0, 1.0);
    c += uTrail.rgb * uTrail.a * exp(-dot(d, d) / (uWidth * uWidth));
    gl_FragColor = vec4(min(c, vec3(2.5)), 1.0);
  }
`;

/** Lights the ink as if it had depth: thick ink stands up, catches the lamp, and throws a shadow */
export const LIT_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec2 vScreen;
  uniform sampler2D uInk;
  uniform vec2 uReach, uInkCell;
  uniform float uLight, uShift;
  vec3 ink(vec2 p) { return texture2D(uInk, p / (2.0 * uReach) + 0.5).rgb; }
  float thick(vec2 p) { vec3 c = ink(p); return 1.0 - exp(-0.9 * (c.r + c.g + c.b)); }
  float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  void main() {
    vec2 p = vScreen;
    vec3 c = ink(p);
    float h = 1.0 - exp(-0.9 * (c.r + c.g + c.b));
    float o = 1.5 * uInkCell.y * uReach.y * 2.0;
    vec2 slope = vec2(thick(p + vec2(o, 0.0)) - thick(p - vec2(o, 0.0)), thick(p + vec2(0.0, o)) - thick(p - vec2(0.0, o))) / (2.0 * o);
    vec3 n = normalize(vec3(-slope * 0.075, 1.0));
    vec3 lamp = normalize(vec3(-0.45, 0.65, 0.62));
    // Shadows: look towards the lamp for thicker ink in the way
    float shade = 0.0;
    float jitter = hash(gl_FragCoord.xy);
    for (int i = 0; i < 12; i++) {
      float s = (float(i) + jitter) / 12.0;
      s = 0.012 + 0.30 * s * s;
      shade += max(0.0, thick(p + lamp.xy * s) - h - s * 1.4) * (1.0 - float(i) / 14.0);
    }
    shade = exp(-shade * 1.1);
    float lit = 0.14 + 1.15 * max(0.0, dot(n, lamp));
    float gleam = pow(max(0.0, dot(n, normalize(lamp + vec3(0.0, 0.0, 1.0)))), 60.0);
    float peak = max(c.r, max(c.g, c.b));
    vec3 pure = c / max(peak, 1e-3);
    pure = mix(pure, pure * pure, 0.8);
    vec3 colour = pure * h * h * lit * shade * 0.95;
    colour += pure * h * (1.0 - h) * 0.9;            // thin ink glows from within
    colour += (pure * 0.6 + 0.4) * gleam * h * shade * 0.32;
    gl_FragColor = vec4(colour * uLight, 1.0);
  }
`;
