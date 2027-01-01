/** How many soft lamps light the hall */
export const LAMPS = 6;

/** The hall as it is seen in the metal and in the floor: a few large soft lamps, and darkness */
const HALL = /* glsl */ `
  #define LAMPS ${LAMPS}
  uniform vec3 uLamp[LAMPS], uAcross[LAMPS], uUp[LAMPS], uGlow[LAMPS];
  uniform float uDay;
  /** What comes from the direction d to the place p. The lamps fade softly to all sides, more so for a larger blur. */
  vec3 hall(vec3 p, vec3 d, float blur) {
    vec3 sum = vec3(0.012, 0.011, 0.013) + vec3(0.022, 0.026, 0.038) * smoothstep(-0.1, 1.0, d.y)
      + vec3(0.040, 0.022, 0.015) * pow(max(0.0, dot(d, vec3(-0.80, 0.10, 0.59))), 3.0) + vec3(0.016, 0.028, 0.050) * pow(max(0.0, dot(d, vec3(0.85, 0.15, 0.50))), 3.0);
    sum += vec3(0.085, 0.066, 0.064) * smoothstep(0.1, -0.95, d.z) * (1.0 - 0.6 * abs(d.y));
    if (d.y < -0.01) {
      // The floor, where a pool of light lies on it
      vec2 q = p.xz - d.xz * max(p.y, 0.05) / d.y - vec2(-1.2, 2.6);
      sum += vec3(0.085, 0.047, 0.028) * exp(-dot(q, q) * 0.10) * smoothstep(0.0, 0.25, -d.y);
    }
    // The polished floor shows the lamps once more, upside down and dimmer
    float above = d.y > 0.0 ? 1.0 : mix(1.0, 0.13, smoothstep(0.0, 0.08, -d.y));
    if (d.y < 0.0) { p.y = -p.y; d.y = -d.y; }
    for (int i = 0; i < LAMPS; i++) {
      vec3 n = cross(uAcross[i], uUp[i]);
      float way = dot(d, n), t = dot(uLamp[i] - p, n) / (abs(way) < 1e-4 ? 1e-4 : way);
      if (t <= 0.0) continue;
      vec3 q = p + d * t - uLamp[i];
      float a = dot(q, uAcross[i]) / dot(uAcross[i], uAcross[i]), b = dot(q, uUp[i]) / dot(uUp[i], uUp[i]);
      float wa = 1.0 + pow(blur * t / length(uAcross[i]), 2.0), wb = 1.0 + pow(blur * t / length(uUp[i]), 2.0);
      b *= b;
      sum += above * uGlow[i] * exp(-a * a / wa * 1.4 - b * b / (wb * wb) * 0.8 - b / wb * 0.4) / sqrt(wa * wb);
    }
    return sum * uDay;
  }
`;

export const METAL_VERTEX = /* glsl */ `
  attribute vec3 aPlain;
  uniform mat4 uBody;
  uniform float uMirror; // 1 to draw it upside down below the floor
  varying vec3 vPlace, vOut, vWorld, vPlain;
  void main() {
    vPlace = position;
    vOut = normal;
    vPlain = aPlain;
    vec4 world = uBody * vec4(position, 1.0);
    vWorld = world.xyz;
    if (uMirror > 0.5) world.y = -world.y;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

/**
 * Brushed metal. The strokes are noise smeared along the calculated flow, followed from each point a short
 * way forwards and back. Light is then spread across the strokes, as fine parallel scratches spread it.
 */
export const METAL_FRAGMENT = (reach: number, looks: number) => /* glsl */ `
  precision highp float;
  precision highp sampler3D;
  #define REACH ${reach}
  #define LOOKS ${looks}
  uniform sampler3D uFlow, uSpecks, uFar;
  uniform vec3 uFrom, uSpan, uRoomFrom, uRoomSpan, uEye, uEyeHere;
  uniform vec4 uInlay; // a loop laid into the metal: 0 through or 1 round, the middle of its hole, its strength
  uniform mat4 uBody;
  uniform float uCell, uNext, uPace, uPixel, uDrift, uMirror;
  uniform sampler3D uOther; // the distance to another body, which a mirror shows
  uniform vec3 uOtherFrom, uOtherSpan;
  uniform mat4 uOtherWay;
  uniform float uOtherSeen;
  varying vec3 vPlace, vOut, vWorld, vPlain;
  ${HALL}
  vec3 flowAt(vec3 p) { return texture(uFlow, (p - uFrom) / uSpan).xyz; }
  float farAt(vec3 p) { return texture(uFar, (p - uRoomFrom) / uRoomSpan).r; }

  float otherAt(vec3 q) {
    vec3 u = (q - uOtherFrom) / uOtherSpan, c = clamp(u, 0.01, 0.99);
    return texture(uOther, c).r + length((u - c) * uOtherSpan);
  }
  /** The other body as seen from p along d, with its light in rgb and whether it is there in a */
  vec4 other(vec3 p, vec3 d) {
    vec3 o = (uOtherWay * vec4(p, 1.0)).xyz, w = mat3(uOtherWay) * d;
    float t = 0.05, near = 9.0;
    for (int i = 0; i < 36 && t < 9.0; i++) { float h = otherAt(o + w * t); near = min(near, h / (0.006 + 0.004 * t)); if (h < 0.004) break; t += h * 0.85; }
    if (near > 1.0) return vec4(0.0);
    vec3 q = o + w * t;
    vec2 e = vec2(0.06, 0.0);
    vec3 m = normalize(vec3(otherAt(q + e.xyy) - otherAt(q - e.xyy), otherAt(q + e.yxy) - otherAt(q - e.yxy), otherAt(q + e.yyx) - otherAt(q - e.yyx))) * mat3(uOtherWay);
    vec3 bronze = vec3(0.90, 0.54, 0.31), seen = vec3(0.0);
    for (int i = -1; i < 2; i++) seen += hall(p + d * t, reflect(d, normalize(m + 0.16 * float(i) * vec3(0.0, 1.0, 0.0))), 0.16) / 3.0;
    return vec4(min(seen, 6.0) * (bronze + (1.0 - bronze) * pow(clamp(1.0 + dot(d, m), 0.0, 1.0), 5.0)), 1.0 - near * near);
  }

  /** Fine strokes, and broader bands among them, both about −1 to 1 */
  vec2 strokes(vec3 p, vec3 n, vec3 first) {
    #if REACH > 0
    // Seen aslant, several strokes fall on one pixel, so they fade into their average there
    float block = uCell * 64.0, lod = max(0.0, log2(uPixel / max(0.12, dot(n, normalize(uEyeHere - p))) / uCell * 0.8));
    float sum = 0.0, all = 0.0, squares = 0.0, broad = 0.0, broadAll = 0.0, more = 0.0;
    for (int way = 0; way < 2; way++) {
      vec3 q = p, dir = first * (way == 0 ? 1.0 : -1.0);
      for (int i = 0; i < REACH; i++) {
        float far = (float(i) + (way == 0 ? 0.0 : 1.0)) / float(REACH), side = way == 0 ? far : -far;
        float w = (1.0 - far * far) * (1.0 + 0.55 * cos(6.2832 * (side * 0.9 - uDrift)));
        float s = textureLod(uSpecks, q / block, lod).r;
        if (uNext > 0.01) s = mix(s, textureLod(uSpecks, q / (block * 2.0), max(0.0, lod - 1.0)).r, uNext);
        sum += w * s;
        all += w;
        squares += w * w;
        if (i % 2 == 0) {
          broad += (1.0 - far) * textureLod(uSpecks, q / (block * 5.3), 0.0).r;
          broadAll += 1.0 - far;
          vec3 v = flowAt(q);
          v -= n * dot(v, n);
          float l = length(v);
          if (l > 1e-4) { v /= l; dir = dot(v, dir) < 0.0 ? -v : v; }
        }
        q += dir * uPace;
      }
    }
    float gain = all / sqrt(squares);
    return vec2((sum / all - 0.5) * gain * 4.6 * mix(1.0, 1.25, uNext * (1.0 - uNext) * 4.0), (broad / broadAll - 0.5) * 9.0);
    #else
    return vec2(0.0);
    #endif
  }

  void main() {
    vec3 n = normalize(vOut), flow = flowAt(vPlace);
    flow -= n * dot(flow, n);
    float speed = length(flow);
    vec3 along = speed > 1e-4 ? flow / speed : normalize(cross(n, vec3(0.3, 0.9, 0.2)));
    // The stronger the flow, the deeper the brushing. Where it stands still the metal is polished.
    float depth = smoothstep(0.02, 0.55, speed);
    float loop = uInlay.x < 0.5 ? max(abs(vPlain.x - uInlay.y), 9.0 * step(0.0, vPlain.y)) : max(abs(length(vPlain.xy - vec2(uInlay.y, 0.0)) - 1.0), 9.0 * step(vPlain.z, 0.0));
    float gold = uInlay.z * (1.0 - smoothstep(0.034, 0.034 + 1.5 * uPixel, loop)), rim = uInlay.z * (1.0 - smoothstep(0.0, 0.016, abs(loop - 0.042)));
    depth *= 1.0 - gold;
    vec2 grain = clamp(strokes(vPlace, n, along), -2.5, 2.5);

    mat3 turn = mat3(uBody);
    vec3 N = normalize(turn * n), A = normalize(turn * along), B = cross(N, A);
    vec3 V = normalize((uMirror > 0.5 ? vec3(uEye.x, -uEye.y, uEye.z) : uEye) - vWorld);
    float facing = max(0.02, dot(N, V));

    // Shade: how much room there is around, and along the way the light comes
    float open = 1.0;
    for (int i = 1; i <= 4; i++) { float h = 0.11 * float(i * i) * 0.55; open -= clamp((h - farAt(vPlace + n * h)) / h, 0.0, 1.0) * 0.34 / float(i); }
    open = clamp(open, 0.0, 1.0);
    vec3 R = reflect(-V, N), r = transpose(turn) * R;
    float clear = 1.0;
    for (float t = 0.14; t < 1.7; t *= 1.65) clear = min(clear, farAt(vPlace + r * t + n * 0.02) / (0.30 * t) + 0.35);
    clear = smoothstep(0.0, 1.0, clear);

    // Each pixel looks at the hall along several directions, fanned out across the strokes
    float spread = mix(0.010, 0.40, depth), mean = depth * (grain.x * 0.020 + grain.y * 0.014);
    vec3 light = vec3(0.0);
    float weights = 0.0;
    for (int i = 0; i < LOOKS; i++) {
      float s = (float(i) + 0.5) / float(LOOKS) * 2.0 - 1.0, w = exp(-2.6 * s * s);
      vec3 m = normalize(N + B * (s * spread + mean) + A * (float(i % 3) - 1.0) * 0.035 * depth);
      vec3 d = reflect(-V, m);
      light += w * hall(vWorld, d, spread / float(LOOKS) * 2.4 + 0.05 + 0.025 * depth);
      weights += w;
    }
    light /= weights;
    if (uOtherSeen > 0.5 && depth < 0.98) { vec4 seen = other(vWorld, R); light = mix(light, seen.rgb, seen.a * (1.0 - depth)); }
    vec3 bronze = mix(vec3(0.90, 0.54, 0.31), vec3(1.0, 0.80, 0.42), gold);
    vec3 shine = bronze + (1.0 - bronze) * pow(clamp(1.0 - facing, 0.0, 1.0), 5.0);
    vec3 colour = light * shine * (1.0 + 0.11 * grain.x * depth) * mix(0.35, 1.0, clear) * mix(0.25, 1.0, open);
    // Light that has already been once to the metal comes back darker and redder
    colour += bronze * bronze * vec3(0.045, 0.030, 0.022) * (1.0 - clear) * open * uDay;
    colour = mix(colour, colour * 1.7 + vec3(0.17, 0.105, 0.035) * (0.5 + facing) * uDay * open, gold) * (1.0 - 0.75 * rim * (1.0 - gold));
    // The brightest light loses its colour, as it does to the eye
    float peak = max(colour.r, max(colour.g, colour.b));
    colour *= min(1.0, 3.5 / max(peak, 1e-3)); // no single point outshines the rest
    colour = mix(colour, vec3(peak) * vec3(1.0, 0.95, 0.88), 0.62 * smoothstep(0.5, 2.6, peak));
    gl_FragColor = vec4(colour, 1.0);
  }
`;

export const FLOOR_VERTEX = /* glsl */ `
  varying vec3 vWorld;
  void main() { vWorld = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0); }
`;
/** The far wall, hardly lit, where a point of the screen shows it */
const WALL = /* glsl */ `
  uniform float uLevel; // where the floor ends on the screen
  vec3 wall(vec2 p) {
    p.y -= uLevel;
    vec2 a = (p - vec2(-0.75, 0.10)) * vec2(0.9, 1.5), b = (p - vec2(1.0, 0.05)) * vec2(0.9, 1.5);
    return vec3(0.0030, 0.0029, 0.0036) + exp(-dot(a, a) * 1.6) * vec3(0.024, 0.0135, 0.0095) + exp(-dot(b, b) * 1.6) * vec3(0.007, 0.011, 0.0185);
  }
`;
export const WALL_FRAGMENT = /* glsl */ `
  varying vec2 vScreen;
  uniform float uDay;
  ${WALL}
  void main() { gl_FragColor = vec4(wall(vScreen) * uDay, 1.0); }
`;

/** Dark polished stone. The mirror picture of the metal is blurred more, the higher up it comes from. */
export const FLOOR_FRAGMENT = (bodies: number) => /* glsl */ `
  precision highp float;
  precision highp sampler3D;
  #define BODIES ${bodies}
  uniform sampler2D uSeen;
  uniform vec2 uView;
  uniform vec3 uEye;
  uniform vec4 uFoot[BODIES]; // x, z, width, strength of the shade under each body
  varying vec3 vWorld;
  ${HALL}
  ${WALL}
  float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f *= f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.0), f.x), f.y); }
  void main() {
    vec2 uv = gl_FragCoord.xy / uView;
    vec3 V = normalize(uEye - vWorld);
    float facing = max(0.0, V.y), fresnel = 0.06 + 0.94 * pow(1.0 - facing, 5.0);
    vec3 seen = vec3(0.0);
    float all = 0.0, turn = hash(gl_FragCoord.xy) * 6.2832;
    for (int i = 0; i < 14; i++) {
      float r = sqrt((float(i) + 0.5) / 14.0), a = turn + float(i) * 2.39996;
      seen += min(textureLod(uSeen, uv + vec2(cos(a), 1.7 * sin(a)) * r * 0.012, 1.7).rgb, 1.5);
      all += 1.0;
    }
    seen /= all;
    float shade = 1.0;
    for (int i = 0; i < BODIES; i++) { vec2 q = (vWorld.xz - uFoot[i].xy) / uFoot[i].z; shade *= 1.0 - uFoot[i].w * exp(-dot(q, q) * 1.6); }
    float vein = noise(vWorld.xz * 1.3) * 0.6 + noise(vWorld.xz * 3.1) * 0.3 + noise(vWorld.xz * 9.0) * 0.1;
    float pool = exp(-dot(vWorld.xz - vec2(-0.3, 0.6), vWorld.xz - vec2(-0.3, 0.6)) * 0.035);
    vec3 stone = vec3(0.024, 0.019, 0.016) * (0.6 + 0.8 * vein) * pool * shade * uDay;
    vec3 colour = stone + seen * (0.16 + 0.55 * fresnel);
    vec2 screen = vec2((uv.x * 2.0 - 1.0) * uView.x / uView.y, uv.y * 2.0 - 1.0);
    gl_FragColor = vec4(mix(colour, wall(screen) * uDay, smoothstep(2.5, 15.0, length(vWorld.xz))), 1.0);
  }
`;

