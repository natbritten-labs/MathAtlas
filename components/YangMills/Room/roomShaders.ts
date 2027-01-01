import { PROFILE } from './lampShaders';

/** What the things in the room are made of */
export const STUFF = { wall: 0, wood: 1, cloth: 2, paper: 3, brass: 4, curtain: 5, frame: 6, chair: 7, clay: 8 } as const;
/** Heights up the lamp, and directions round it, in which its light is kept */
export const LIGHT = { round: 24, up: 8 };

export const ROOM_VERTEX = /* glsl */ `
  varying vec3 vWorld;
  varying vec3 vTurned;
  varying vec2 vUv;
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.0);
    vWorld = w.xyz;
    vTurned = normalize(mat3(modelMatrix) * normal);
    vUv = uv;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;

const NOISE = /* glsl */ `
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  float cloudy(vec2 p) { return 0.5 * noise(p) + 0.25 * noise(p * 2.03 + 7.1) + 0.125 * noise(p * 4.1 + 3.7) + 0.0625 * noise(p * 8.3); }
`;

export const ROOM_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec3 vWorld;
  varying vec3 vTurned;
  varying vec2 vUv;
  uniform int uStuff;
  uniform vec3 uTint;
  uniform sampler2D uLight;     // what the lamp sends out, by direction and height
  uniform samplerCube uShade;   // how far light gets from the middle of the lamp
  uniform samplerCube uEnv;
  uniform float uReflect;       // 0 while the surroundings themselves are being drawn
  uniform vec3 uDusk;
  uniform vec4 uWindow;         // its middle, and the wall's z
  uniform float uOn;
  ${PROFILE}
  ${NOISE}
  const vec3 HEART = vec3(0.0, 1.45, 0.0);

  vec3 sent(float round, float up) { return texture2D(uLight, vec2(round / 6.2831853, up)).rgb; }
  float shade(vec3 p) {
    vec3 d = p - HEART;
    float far = length(d);
    float lit = 0.0;
    vec3 side = normalize(vec3(-d.z, 0.0, d.x));
    for (int i = 0; i < 9; i++) {
      float k = float(i) - 4.0;
      vec3 e = d / far + vec3(0.0, k * 0.026, 0.0) + side * 0.020 * sin(k * 2.4);
      lit += smoothstep(-0.10, -0.02, textureCube(uShade, e).r - far);
    }
    return lit / 9.0;
  }
  vec3 fromLamp(vec3 p, vec3 n) {
    vec3 sum = vec3(0.0);
    for (int k = 0; k < 5; k++) {
      float up = (float(k) + 0.5) / 5.0;
      vec3 d = vec3(0.0, GLASS_BASE + GLASS_TALL * up, 0.0) - p;
      float r2 = dot(d, d);
      float face = max(dot(n, d) / sqrt(r2) * 0.92 + 0.08, 0.0);
      sum += sent(atan(-d.z, -d.x), up) * face / (r2 + 0.12);
    }
    return sum * 1.7 * shade(p);
  }
  vec3 fromWindow(vec3 p, vec3 n) {
    vec3 d = uWindow.xyz - p;
    float r2 = dot(d, d);
    float out1 = max(d.z * -1.0, 0.0) / sqrt(r2); // the window looks into the room
    return uDusk * (0.10 + 3.4 * (dot(n, d) / sqrt(r2) * 0.5 + 0.5) * (0.25 + 0.75 * out1) / (r2 + 1.0));
  }

  void main() {
    vec3 p = vWorld;
    vec3 v = normalize(cameraPosition - p);
    vec3 n = normalize(vTurned);
    if (dot(n, v) < 0.0) n = -n;
    vec3 base = uTint;
    float gloss = 0.0;
    float rough = 4.0;
    float shut = 1.0;
    if (uStuff == ${STUFF.wall}) {
      vec2 on = vec2(p.x + p.z, p.y + p.z * abs(n.y));
      float c = cloudy(on * 1.7) + 0.3 * cloudy(on * 9.0);
      base *= 0.72 + 0.5 * c;
      vec2 e = vec2(0.012, 0.0);
      float g = cloudy(on * 7.0);
      n = normalize(n + 0.10 * vec3(g - cloudy((on + e) * 7.0), g - cloudy((on + e.yx) * 7.0), 0.0) / 0.1);
      shut = smoothstep(-0.25, 1.1, p.y) * 0.5 + 0.5;
    } else if (uStuff == ${STUFF.wood}) {
      float board = floor(p.z / 0.62 + 0.31);
      float gap = abs(fract(p.z / 0.62 + 0.31) - 0.5) * 2.0;
      vec2 g = vec2(p.x * 0.55 + board * 7.3, p.z * 9.0 + board * 3.1);
      float grain = cloudy(g + 1.6 * cloudy(g * vec2(0.9, 0.16)));
      base *= mix(0.40, 1.35, grain) * mix(0.30, 1.0, smoothstep(1.0, 0.965, gap));
      n = normalize(n + vec3(0.0, 0.0, 0.05 * (grain - 0.5)));
      gloss = 0.05 + 0.04 * grain;
      rough = 3.6;
      shut = mix(0.35, 1.0, smoothstep(0.34, 0.66, length(p.xz)));
    } else if (uStuff == ${STUFF.cloth}) {
      float weave = 0.5 + 0.25 * (sin(vUv.x * 900.0) + sin(vUv.y * 500.0)) * 0.3;
      base *= 0.8 + 0.4 * weave;
      // Gilt lines on the spine
      float gilt = smoothstep(0.010, 0.006, abs(abs(vUv.x - 0.5) - 0.36)) + smoothstep(0.020, 0.015, abs(abs(vUv.x - 0.5) - 0.39)) * 0.5;
      base = mix(base, vec3(0.62, 0.42, 0.16), gilt * step(0.5, n.z) * 0.8);
      gloss = 0.025;
    } else if (uStuff == ${STUFF.paper}) {
      base *= 0.62 + 0.38 * smoothstep(0.2, 0.8, noise(vec2(p.y * 210.0, p.x * 2.0)));
    } else if (uStuff == ${STUFF.brass}) {
      gloss = 0.9;
      base *= 0.35;
      rough = 2.2;
    } else if (uStuff == ${STUFF.curtain}) {
      base *= 0.85 + 0.3 * noise(p.xy * vec2(160.0, 90.0));
      shut = 0.35 + 0.65 * smoothstep(-0.10, 0.10, p.z - uWindow.w - 0.16);
    } else if (uStuff == ${STUFF.chair}) {
      gloss = 0.05;
      rough = 3.0;
      base *= 0.8 + 0.4 * noise(p.xy * vec2(30.0, 4.0));
    } else if (uStuff == ${STUFF.clay}) {
      gloss = 0.05;
      rough = 2.5;
    }
    vec3 light = fromLamp(p, n);
    if (uStuff == ${STUFF.curtain}) light += 0.35 * fromLamp(p, -n);
    vec3 dusk = fromWindow(p, n);
    vec3 c = base * (light * shut + dusk * mix(shut, 1.0, 0.3));
    if (gloss > 0.0) {
      vec3 r = reflect(-v, n);
      float fres = gloss + (1.0 - gloss) * (uStuff == ${STUFF.brass} ? 0.4 : 0.5) * pow(1.0 - max(dot(n, v), 0.0), 5.0);
      vec3 seen = textureLod(uEnv, r, rough).rgb * uReflect * (uStuff == ${STUFF.brass} ? 2.4 : 1.0);
      if (uStuff == ${STUFF.wood}) {
        // The lamp stands on the table: follow the mirrored ray to the upright plane through its axis
        float side = dot(r.xz, r.xz);
        float t = max(-dot(p.xz, r.xz) / max(side, 1e-4), 0.0);
        vec3 q = p + r * t;
        float h = (q.y - GLASS_BASE) / GLASS_TALL;
        float off = length(q.xz);
        float soft = 0.05 + 0.10 * t;
        float in1 = smoothstep(radiusAt(clamp(h, 0.0, 1.0)) + soft, radiusAt(clamp(h, 0.0, 1.0)) - soft, off) * smoothstep(-0.04, 0.05, h) * smoothstep(1.06, 0.95, h);
        float stem = smoothstep(0.30 + soft, 0.30 - soft, off) * smoothstep(0.0, -0.05, h);
        seen = mix(seen, sent(atan(p.z, p.x), clamp(h, 0.02, 0.98)) * 1.1, in1);
        seen *= 1.0 - 0.8 * stem;
        fres *= 1.5;
      }
      vec3 tint = uStuff == ${STUFF.brass} ? vec3(1.15, 0.70, 0.27) : vec3(1.0);
      c = c * (1.0 - fres) + seen * tint * fres;
      if (uStuff == ${STUFF.brass}) {
        // The lamp's own light runs down its foot
        float up = clamp((p.y - GLASS_BASE) / GLASS_TALL, 0.03, 0.97);
        float near = exp(-4.0 * min(abs(p.y - GLASS_BASE), abs(p.y - GLASS_BASE - GLASS_TALL)));
        c += uTint * sent(atan(p.z, p.x), up) * 0.34 * near * (0.25 + 0.75 * abs(n.y));
      }
    }
    gl_FragColor = vec4(max(c, 0.0), 1.0);
  }
`;

/** Distance from the middle of the lamp, for the shadows that things throw */
export const SHADE_FRAGMENT = /* glsl */ `
  varying vec3 vWorld;
  void main() { gl_FragColor = vec4(distance(vWorld, vec3(0.0, 1.45, 0.0)), 0.0, 0.0, 1.0); }
`;

/** Dusk over the town, out of focus, behind a pane with rain on it */
export const PANE_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  varying vec3 vWorld;
  uniform float uClock;
  uniform vec2 uSize;
  ${NOISE}
  vec3 town(vec2 p) {
    float y = p.y / uSize.y;
    vec3 c = mix(vec3(0.115, 0.165, 0.27), vec3(0.016, 0.034, 0.092), smoothstep(0.18, 1.0, y));
    c += vec3(0.24, 0.10, 0.055) * exp(-pow((y - 0.27) / 0.12, 2.0)) * 0.75;
    c *= 0.86 + 0.28 * cloudy(p * vec2(0.8, 2.2) + 3.0);
    // Roofs
    float roof = 0.27 + 0.10 * cloudy(vec2(p.x * 3.1, 2.0)) + 0.05 * smoothstep(0.35, 0.65, noise(vec2(p.x * 7.0, 9.0)));
    float soft = 0.05;
    c = mix(c, vec3(0.0075, 0.011, 0.024), smoothstep(roof + soft, roof - soft, p.y / uSize.y * 1.05));
    return c;
  }
  vec3 lights(vec2 p, float size) {
    vec3 c = vec3(0.0);
    for (int i = 0; i < 22; i++) {
      float k = float(i);
      vec2 at = vec2(hash(vec2(k, 1.7)), 0.06 + 0.28 * hash(vec2(k, 9.2))) * uSize;
      float r = (0.030 + 0.050 * hash(vec2(k, 4.4))) * size;
      float d = length(p - at) / r;
      vec3 tint = hash(vec2(k, 6.1)) < 0.72 ? vec3(1.0, 0.56, 0.20) : vec3(0.62, 0.76, 1.0);
      c += tint * smoothstep(1.0, 0.86, d) * (0.55 + 0.45 * smoothstep(0.4, 1.0, d)) * (0.25 + 0.5 * hash(vec2(k, 2.2)));
    }
    return c;
  }
  // A drop is a small lens that shows the town upside down. Returns its offset, and how much of a drop is here.
  vec3 drops(vec2 p, float n, float cut) {
    vec2 g = p * n, id = floor(g), f = fract(g) - 0.5;
    vec2 o = (vec2(hash(id + 3.1), hash(id + 8.7)) - 0.5) * 0.5;
    float r = mix(0.08, 0.26, hash(id + 1.3)) * step(cut, hash(id + 5.5));
    vec2 d = f - o;
    d.y *= 0.86;
    float l = length(d) / max(r, 1e-3);
    return vec3(d / n, smoothstep(1.0, 0.72, l));
  }
  void main() {
    vec2 p = vUv * uSize;
    vec3 c = town(p) + lights(p, 1.0) * 0.50;
    vec3 a = drops(p, 15.0, 0.52), b = drops(p + 1.7, 31.0, 0.45);
    // Some drops run
    float lane = floor(p.x * 7.0);
    float speed = 0.05 + 0.10 * hash(vec2(lane, 2.0));
    float wander = (hash(vec2(lane, 5.0)) - 0.5) * 0.06 + 0.012 * sin(p.y * 9.0 + lane);
    float x = (fract(p.x * 7.0) - 0.5) / 7.0 - wander;
    float run = fract(p.y / 2.6 + uClock * speed + hash(vec2(lane, 7.0)));
    float head = exp(-pow(length(vec2(x, (run - 0.03) * 2.6 * 0.6)) / 0.014, 4.0));
    float wake = smoothstep(0.03, 0.05, run) * smoothstep(0.42, 0.10, run) * smoothstep(0.008, 0.004, abs(x)) * step(0.45, hash(vec2(lane, 3.3)));
    float wet = max(max(a.z, b.z * 0.8), max(head * step(0.45, hash(vec2(lane, 3.3))), wake * 0.35));
    vec2 bend = a.xy * a.z * -7.0 + b.xy * b.z * -9.0 + vec2(-x * 8.0, 0.05) * max(head, wake);
    vec3 turned = town(vec2(p.x, uSize.y * 0.62 - 0.2 * p.y) + bend * 4.0) * 1.25 + lights(p + bend * 2.5, 1.5) * 0.9;
    c = mix(c, turned, wet);
    c += vec3(0.30, 0.38, 0.60) * 0.045 * (a.z * smoothstep(0.0, 0.016, a.y) + b.z * smoothstep(0.0, 0.008, b.y) * 0.6);
    gl_FragColor = vec4(c, 1.0);
  }
`;
