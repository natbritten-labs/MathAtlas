import { POINTS } from '@/lib/poincare/workshop';
import { BENCH, CAUSTIC, FURNACE } from './workplace';

/** Balls that light and shade the bench, and that are seen through one another */
export const BALLS = 12;
export const BUBBLES = 9;

/** Colours of heat, the bench and its light, and what a ray meets when it has left a piece of glass */
const WORLD = /* glsl */ `
  uniform samplerCube uRoom;
  uniform sampler2D uBench, uCaustic;
  uniform vec4 uBall[${BALLS}];   // centre and radius
  uniform vec4 uDye[${BALLS}];    // what it lets through, and how hot it is
  uniform vec2 uKin[${BALLS}];    // whose it is, and how tightly curved
  uniform vec4 uRing;             // centre and radius
  uniform vec3 uRingAxis;
  uniform float uRingThick;
  uniform vec3 uSun;              // towards the lamp
  uniform float uFlicker, uLamp;
  uniform vec4 uFlare;            // where the glass is parting, and how brightly

  // From curvature: 1 is a round sphere of the same volume
  float heatOf(float k) { return clamp(0.06 + (k < 1.0 ? 0.03 : 0.165) * log(max(k, 0.08)), 0.0, 1.0); }
  // Dull cherry, orange, yellow, and nearly white
  vec3 hot(float h) {
    vec3 c = mix(vec3(0.060, 0.003, 0.002), vec3(0.50, 0.040, 0.007), smoothstep(0.0, 0.26, h));
    c = mix(c, vec3(1.60, 0.40, 0.030), smoothstep(0.22, 0.52, h));
    c = mix(c, vec3(2.90, 1.62, 0.26), smoothstep(0.48, 0.76, h));
    return mix(c, vec3(6.0, 4.9, 2.8), smoothstep(0.72, 1.05, h));
  }
  float fresnel(float c, float index) {
    float s = sqrt(max(0.0, 1.0 - (1.0 - c * c) / (index * index)));
    float a = (c - index * s) / (c + index * s), b = (s - index * c) / (s + index * c);
    return 0.5 * (a * a + b * b);
  }

  // Light that falls on the bench: the lamp through and past the glass, the glow of the hot pieces, and a little from the room
  void falling(vec3 p, out vec3 lamp, out vec3 glow, out vec3 spill, out float open) {
    float pool = length((p.xz - vec2(-0.1, 0.25)) * vec2(0.62, 1.0));
    lamp = vec3(1.0, 0.76, 0.50) * 1.55 * uLamp * (0.05 + 0.95 * smoothstep(3.0, 0.3, pool));
    glow = spill = vec3(0.0);
    open = 1.0;
    for (int i = 0; i < ${BALLS}; i++) {
      float r = uBall[i].w;
      if (r <= 0.0) break;
      vec3 to = uBall[i].xyz - p;
      float d2 = dot(to, to), up = to.y / sqrt(d2);
      float heat = uDye[i].a;
      glow += hot(heatOf(uKin[i].y) + 0.28) * heat * r * r / d2 * (0.35 + 0.65 * up);
      open *= 1.0 - 0.80 * clamp(up, 0.0, 1.0) * r * r / d2;
      float along = dot(to, uSun), off = length(to - along * uSun) / r;
      if (along > 0.0 && off < ${CAUSTIC.wide.toFixed(2)}) {
        vec3 through = textureLod(uCaustic, vec2(off / ${CAUSTIC.wide.toFixed(2)}, along / r / ${CAUSTIC.far.toFixed(1)}), 0.0).rgb;
        through *= smoothstep(${CAUSTIC.wide.toFixed(2)}, ${(0.7 * CAUSTIC.wide).toFixed(2)}, off);
        vec3 dyed = mix(pow(uDye[i].rgb, vec3(0.75)) * 1.5, vec3(1.0, 0.42, 0.12), heat);
        // What the ball gathers, and a little that its glass scatters, which spills past the shadow
        vec3 thrown = dyed * (through / (1.0 + 0.10 * through) + 0.45 * exp(-0.9 * off * off - 0.5 * max(0.0, along / r - 1.0)) * smoothstep(${CAUSTIC.wide.toFixed(2)}, 1.4, off));
        // The wax sends some of it back in its own colour, before the oak can darken it
        spill += lamp * thrown;
        lamp *= smoothstep(0.94, 1.04, off) + thrown;
      }
    }
    vec3 spark = uFlare.xyz - p;
    glow += vec3(3.4, 1.7, 0.55) * uFlare.w * 0.62 / (0.16 + dot(spark, spark)) * (0.3 + 0.7 * max(spark.y, 0.0) / length(spark));
    // The ring: a shaded band with a bright line down its middle
    vec3 to = p - uRing.xyz;
    float t = -dot(to, uRingAxis) / dot(uSun, uRingAxis);
    if (uRing.w > 0.0) {
      float band = (length(to + t * uSun) - uRing.w) / uRingThick;
      float in1 = smoothstep(1.05, 0.9, abs(band)) * step(0.0, t);
      lamp *= mix(vec3(1.0), vec3(0.42, 0.62, 0.62) + vec3(1.9, 2.4, 2.3) * exp(-14.0 * band * band), in1);
    }
  }

  // A ball met by a ray that has already been through other glass. Exact for a round ball.
  vec3 ball(vec3 at, vec3 ray, int i) {
    vec3 n = (at - uBall[i].xyz) / uBall[i].w;
    float f = fresnel(max(dot(-ray, n), 0.02), 1.5);
    vec3 in1 = refract(ray, n, 1.0 / 1.5);
    float path = -2.0 * dot(in1, n);
    vec3 m = normalize(n + path * in1);
    vec3 out1 = refract(in1, -m, 1.5);
    vec3 back = textureLod(uRoom, out1, 1.0).rgb;
    if (out1.y < 0.0) back = textureLod(uBench, vec2(0.5) + (at.xz - out1.xz / min(out1.y, -0.1) * at.y) / 11.0, 4.0).rgb * 0.8;
    vec3 c = back * pow(uDye[i].rgb, vec3(path / 1.6));
    // Hot at the heart and dark at the rim
    c = mix(c, hot(heatOf(uKin[i].y) - 0.10 + 0.24 * path) * 0.50 * path, uDye[i].a);
    return mix(c, textureLod(uRoom, reflect(ray, n), 1.0).rgb, f);
  }

  vec3 bench(vec3 p, vec3 ray, float blur) {
    // Past the painted part the nearest boards go on, to and fro
    float z = p.z < 2.4 ? p.z : 2.4 + abs(mod(p.z - 2.4 + 1.5, 3.0) - 1.5);
    vec2 uv = vec2(p.x, z) / vec2(${(2 * BENCH.wide).toFixed(1)}, ${(2 * BENCH.deep).toFixed(1)}) + 0.5;
    vec4 top = textureLod(uBench, uv, blur);
    vec2 e = vec2(exp2(blur) / 3072.0, exp2(blur) / 2048.0);
    float hx = textureLod(uBench, uv + vec2(e.x, 0.0), blur).a - top.a, hz = textureLod(uBench, uv + vec2(0.0, e.y), blur).a - top.a;
    vec3 n = normalize(vec3(-hx * 0.5, 1.0, -hz * 0.5));
    vec3 lamp, glow, spill; float open;
    falling(p, lamp, glow, spill, open);
    vec3 fire = vec3(1.0, 0.40, 0.12) * 0.085 * uFlicker * smoothstep(5.0, -5.0, p.x);
    vec3 c = top.rgb * (lamp * max(dot(n, uSun), 0.0) * 1.25 + glow * 2.1 + (fire + vec3(0.016, 0.022, 0.042)) * open);
    // Shine: the room, blurred, and the pieces themselves
    vec3 r = reflect(ray, n);
    float face = max(dot(-ray, n), 0.0);
    float shine = 0.06 + 0.62 * pow(1.0 - face, 4.0); // waxed
    vec3 seen = textureLod(uRoom, r, 4.8).rgb * open;
    vec3 shown = seen;
    r = reflect(ray, normalize(mix(vec3(0.0, 1.0, 0.0), n, 0.25))); // the fine grain would break the pieces into specks
    for (int i = 0; i < ${BALLS}; i++) {
      float size = uBall[i].w;
      if (size <= 0.0) break;
      vec3 to = uBall[i].xyz - p;
      float along = dot(to, r);
      if (along <= 0.0) continue;
      float miss = length(to - along * r) / size, soft = min(1.0, 0.10 + 0.5 * along);
      float cover = 1.0 - smoothstep(1.0 - soft, 1.0 + soft, miss);
      if (cover <= 0.0) continue;
      vec3 body = hot(min(0.5, heatOf(uKin[i].y) + 0.16)) * uDye[i].a;
      if (uDye[i].a < 1.0) {
        vec3 side = (along * r - to) / size;
        side /= max(1.0, 1.02 * length(side));
        // The lamp in it would only be a speck on the wood
        body += (1.0 - uDye[i].a) * min(vec3(0.5), ball(uBall[i].xyz + size * normalize(side - r * sqrt(max(0.0, 1.0 - dot(side, side)))), r, i));
      }
      shown = mix(shown, body, cover);
    }
    c += shown * shine + 0.085 * spill;
    c += vec3(1.0, 0.8, 0.55) * 0.05 * pow(max(dot(r, uSun), 0.0), 40.0) * lamp;
    return c;
  }

  vec3 world(vec3 from, vec3 ray, float own, float blur) {
    int hit = -1;
    float near = 1e6;
    for (int i = 0; i < ${BALLS}; i++) {
      if (uBall[i].w <= 0.0) break;
      if (abs(uKin[i].x - own) < 0.5) continue;
      vec3 to = uBall[i].xyz - from;
      float b = dot(to, ray), d = b * b - dot(to, to) + uBall[i].w * uBall[i].w;
      if (b > 0.0 && d > 0.0 && b - sqrt(d) < near) { near = b - sqrt(d); hit = i; }
    }
    float down = ray.y < -1e-4 ? -from.y / ray.y : 1e6;
    vec3 p = from + down * ray;
    if (hit >= 0 && near < down) return ball(from + near * ray, ray, hit);
    if (down < 1e5 && abs(p.x) < ${BENCH.wide.toFixed(1)} && p.z > -2.7 && p.z < 9.0) return bench(p, ray, blur);
    return textureLod(uRoom, ray, max(0.0, blur - 1.0)).rgb;
  }
`;

export const BACK_VERTEX = /* glsl */ `
  varying vec3 vWay;
  void main() { vWay = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.0); gl_Position = p.xyww; }
`;
export const BACK_FRAGMENT = /* glsl */ `
  varying vec3 vWay;
  uniform samplerCube uSoft;
  uniform float uFlicker, uTime;
  uniform vec4 uFlare;
  void main() {
    vec3 c = textureCube(uSoft, vWay).rgb * 0.46;
    c *= mix(1.0, uFlicker, smoothstep(0.05, 0.4, c.r - c.b));
    if (vWay.z < 0.0) {
      // Flames licking up in the furnace mouth, as far out of focus as the rest
      vec2 q = vWay.xy / -vWay.z * ${(-FURNACE[2]).toFixed(2)} - vec2(${FURNACE[0].toFixed(2)}, ${FURNACE[1].toFixed(2)});
      float up = q.y - 1.5 * uTime;
      float lick = sin(8.0 * q.x + 1.4 * sin(3.1 * up)) * sin(5.3 * up + 2.0 * sin(5.0 * q.x + 0.9 * uTime));
      float mouth = smoothstep(0.46, 0.14, length(q * vec2(1.0, 0.9)));
      c = c * (1.0 + 0.40 * lick * mouth) + vec3(0.42, 0.13, 0.012) * mouth * max(0.0, lick);
      c += vec3(0.055, 0.015, 0.002) * uFlicker * exp(-1.1 * dot(q, q));
    }
    c *= smoothstep(-0.34, -0.27, normalize(vWay).y); // the floor, under the near end of the bench
    // A flare where the glass parts reaches the shelves
    c = c * (1.0 + 2.0 * uFlare.w) + vec3(0.010, 0.004, 0.001) * uFlare.w;
    gl_FragColor = vec4(c, 1.0);
  }
`;

export const BENCH_VERTEX = /* glsl */ `
  varying vec3 vAt;
  void main() { vec4 p = modelMatrix * vec4(position, 1.0); vAt = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }
`;
export const BENCH_FRAGMENT = /* glsl */ `
  varying vec3 vAt;
  ${WORLD}
  void main() {
    vec3 ray = normalize(vAt - cameraPosition);
    vec2 uv = vAt.xz / vec2(${(2 * BENCH.wide).toFixed(1)}, ${(2 * BENCH.deep).toFixed(1)}) * vec2(3072.0, 2048.0);
    // Between the sharpness across and the sharpness into the distance
    float blur = 0.5 * log2(max(1e-6, length(dFdx(uv)) * length(dFdy(uv))));
    vec3 c = bench(vAt, ray, max(0.0, blur - 0.4));
    // The far edge, and the near end, are lost in the dark
    gl_FragColor = vec4(c * smoothstep(-2.75, -2.3, vAt.z) * mix(1.0, 0.10, smoothstep(2.2, 5.5, vAt.z)), 1.0);
  }
`;

/** The surface of one piece. Its local z is the axis; positions come from the outline. */
const OUTLINE = /* glsl */ `
  uniform sampler2D uOutline;
  uniform float uRow, uLong;
  // q, dq/dz and curvature at height z, by the cubic that has the right slopes
  vec3 at(float z) {
    float u = clamp(z / uLong + 0.5, 0.0, 1.0) * ${POINTS.toFixed(1)};
    int i = min(int(u), ${POINTS - 1});
    float f = u - float(i), h = uLong / ${POINTS.toFixed(1)};
    vec3 a = texelFetch(uOutline, ivec2(i, int(uRow)), 0).xyz, b = texelFetch(uOutline, ivec2(i + 1, int(uRow)), 0).xyz;
    float q = a.x + f * f * (3.0 - 2.0 * f) * (b.x - a.x) + f * (1.0 - f) * h * ((1.0 - f) * a.y - f * b.y);
    float over = abs(z) - 0.5 * uLong;
    return vec3(over > 0.0 ? -2.0 * over : q, mix(a.yz, b.yz, f));
  }
`;
export const GLASS_VERTEX = /* glsl */ `
  centroid varying vec3 vLocal;
  #ifndef RING
  ${OUTLINE}
  #endif
  void main() {
    #ifdef RING
    vLocal = position;
    #else
    float z = -0.5 * uLong * cos(3.14159265 * position.x);
    vLocal = vec3(sqrt(max(0.0, at(z).x)) * vec2(cos(position.y), sin(position.y)), z);
    #endif
    gl_Position = projectionMatrix * modelViewMatrix * vec4(vLocal, 1.0);
  }
`;
export const GLASS_FRAGMENT = /* glsl */ `
  centroid varying vec3 vLocal;
  ${WORLD}
  uniform mat3 uTurn;      // from the piece to the room
  uniform vec3 uCentre;
  uniform float uSize, uGlow, uOwn, uShear;
  uniform vec3 uTint;
  uniform vec4 uBubble[${BUBBLES}];
  #ifdef RING
  uniform vec2 uTube;
  vec3 at(float z) { return vec3(0.0); }
  float inside(vec3 p) { return uTube.y - length(vec2(length(p.xy) - uTube.x, p.z)); }
  vec3 normalAt(vec3 p) { vec2 c = normalize(p.xy) * uTube.x; return normalize(p - vec3(c, 0.0)); }
  #else
  ${OUTLINE}
  // How deep a point is, or a little less
  float inside(vec3 p) {
    vec3 o = at(p.z);
    float r = sqrt(max(o.x, 1e-6)), lean = 0.5 * o.y / r;
    return (r - length(p.xy)) / sqrt(1.0 + lean * lean) + min(0.0, o.x) * 4.0;
  }
  vec3 normalAt(vec3 p) { return normalize(vec3(2.0 * p.xy, -at(p.z).y)); }
  #endif

  // Goes through the glass from p, and returns how far it is to the other side
  float through(vec3 p, vec3 d, int steps) {
    float t = 0.0, last = 0.0;
    for (int i = 0; i < steps; i++) {
      float depth = inside(p + t * d);
      if (depth < 0.0) {
        // Too far: come back to the surface
        float a = last, b = t;
        for (int k = 0; k < 6; k++) { float m = 0.5 * (a + b); if (inside(p + m * d) > 0.0) a = m; else b = m; }
        return a;
      }
      last = t;
      t += max(depth * 0.92, 0.022);
    }
    return t;
  }

  // What the glass adds on the way from p, and what it lets through
  void gather(vec3 p, vec3 d, float path, int steps, inout vec3 glow, inout vec3 left) {
    float go = path / float(steps);
    #ifdef RING
    left *= pow(uTint, vec3(path / 1.7));
    #else
    vec3 dyed = -log(uTint) / 1.7;
    for (int i = 0; i < steps; i++) {
      vec3 m = p + (float(i) + 0.5) * go * d;
      vec3 o = at(m.z);
      float body = clamp(1.0 / sqrt(max(o.z, 0.5)), 0.10, 1.0); // the radius of a ball as tightly curved
      float deep = clamp(inside(m) / body, 0.0, 1.0);           // 0 at the skin, 1 at the heart
      // It cools from the skin inwards
      float edge = 1.45 * uGlow, warm = 1.0 - smoothstep(edge - 0.45, edge, 1.0 - deep);
      // Veils that turn with the glass, some faster than others
      float r = length(m.xy) / sqrt(max(o.x, 1e-4));
      float turn = atan(m.y, m.x) + uShear * sin(1.9 * m.z + 0.7) + 1.1 * sin(2.1 * m.z + 2.0 * r);
      float veil = sin(2.0 * turn + 5.5 * r + 2.2 * m.z) * smoothstep(0.05, 0.45, r);
      float streak = smoothstep(0.55, 1.0, sin(5.0 * turn - 7.0 * r + 3.0 * m.z)) * smoothstep(0.15, 0.5, r);
      float skin = exp(-4.5 * deep);
      float heat = heatOf(o.z) + 0.56 * deep * deep - 0.16 * skin + 0.05 * veil - 0.09 * streak;
      vec3 off = uCentre + uTurn * m * uSize - uFlare.xyz;
      heat += 0.40 * uFlare.w * exp(-dot(off, off) / 0.035);
      vec3 stop = mix(dyed * (1.0 + 0.25 * veil), vec3(0.16, 1.05, 2.5) * (0.40 + 2.6 * skin + 0.35 * veil + 0.9 * streak), warm);
      vec3 pass = exp(-stop * go);
      glow += left * hot(heat) * warm * mix(0.62, 0.52, uGlow) * go / body * (0.5 + 0.5 * pass);
      left *= pass;
    }
    #endif
  }

  void main() {
    vec3 eye = transpose(uTurn) * (cameraPosition - uCentre) / uSize;
    vec3 p = vLocal, d = normalize(p - eye);
    #ifndef RING
    // From the flat facet on to the true surface
    p.xy *= clamp(sqrt(max(at(p.z).x, 0.0)) / max(length(p.xy), 1e-4), 0.85, 1.15);
    #endif
    vec3 n = normalAt(p);
    float face = dot(-d, n);
    if (face < 0.0) { n = normalize(n - 1.02 * dot(n, d) * d); face = max(dot(-d, n), 0.01); }
    // At the very rim a pixel sees far too much of the room to show one sharp point of it
    float f = fresnel(face, 1.5) * mix(0.30, 1.0, smoothstep(0.04, 0.34, face));
    vec3 here = uCentre + uTurn * p * uSize;
    vec3 mirror = uTurn * reflect(d, n);
    vec3 shine = min(world(here, mirror, uOwn, 1.0 + 5.0 * pow(1.0 - face, 3.0)), vec3(mix(0.16, 6.0, smoothstep(0.12, 0.5, face))));

    // Hot glass is less dense, and bends light less
    float index = mix(1.5, 1.30, uGlow);
    vec3 in1 = refract(d, n, 1.0 / index);
    vec3 glow = vec3(0.0), left = vec3(1.0);
    float path = through(p - 0.004 * n, in1, 30);
    gather(p, in1, path, 16, glow, left);
    vec3 q = p + path * in1, m = normalAt(q);
    vec3 out1 = refract(in1, -m, index);
    float all = path;
    if (dot(out1, out1) < 0.5) {
      // Held inside by its own surface: once more across
      vec3 in2 = reflect(in1, -m);
      float more = through(q - 0.01 * m, in2, 14);
      gather(q, in2, more, 8, glow, left);
      all += more;
      q += more * in2;
      m = normalAt(q);
      out1 = refract(in2, -m, index);
      if (dot(out1, out1) < 0.5) out1 = in2;
    }
    vec3 way = uTurn * out1;
    // As blurred as the picture is small
    float blur = max(clamp(log2(length(fwidth(way)) * 700.0), 0.0, 5.0), 5.0 * smoothstep(0.40, 0.08, face));
    vec3 behind = world(uCentre + uTurn * q * uSize, way, uOwn, 1.0 + blur);
    #ifdef RING
    behind = min(behind, vec3(1.4));
    glow = uTint * vec3(0.08, 0.20, 0.22) * all;
    #else
    behind = min(behind, vec3(mix(0.25, 3.0, smoothstep(0.08, 0.40, face))));
    #endif
    vec3 c = glow + behind * left * mix(3.4, 1.8, uGlow);
    // Glass scatters a little of the lamp, most where it faces the lamp
    c += uTint * all * (0.009 + 0.13 * pow(max(0.0, dot(uTurn * m, -uSun)), 3.0)) * (1.0 - uGlow);

    for (int i = 0; i < ${BUBBLES}; i++) {
      if (uBubble[i].w <= 0.0) continue;
      vec3 to = uBubble[i].xyz - p, ray = in1;
      #ifndef RING
      // Drawn out long where the glass is
      float pull = clamp(0.42 / sqrt(max(at(uBubble[i].z).x, 1e-4)), 1.0, 4.0);
      to.z /= pull; ray.z /= pull;
      #endif
      float t = dot(to, ray) / dot(ray, ray);
      if (t < 0.0 || t > path) continue;
      vec3 off = to - t * ray;
      float s = length(off) / uBubble[i].w;
      if (s > 1.0) continue;
      float rim = smoothstep(0.55, 0.92, s) * smoothstep(1.0, 0.95, s);
      vec3 lit = mix(uTint * 0.5 + 0.16, vec3(1.6, 0.85, 0.28), uGlow);
      c = mix(c, c * 0.62, smoothstep(1.0, 0.85, s) * 0.6) + lit * rim * 0.30;
      c += lit * 1.4 * smoothstep(0.30, 0.0, length(off / uBubble[i].w - (transpose(uTurn) * vec3(-0.35, 0.45, 0.0))));
    }
    c = mix(c, shine, f);
    gl_FragColor = vec4(min(c, vec3(12.0)), 1.0);
  }
`;

export const THREAD_VERTEX = /* glsl */ `
  attribute vec3 aOut;
  attribute float aAlong;
  varying vec3 vOut;
  varying vec3 vAt;
  varying float vAlong;
  void main() {
    vec4 p = modelMatrix * vec4(position, 1.0);
    vAt = p.xyz; vOut = mat3(modelMatrix) * aOut; vAlong = aAlong;
    gl_Position = projectionMatrix * viewMatrix * p;
  }
`;
export const THREAD_FRAGMENT = /* glsl */ `
  varying vec3 vOut;
  varying vec3 vAt;
  varying float vAlong;
  uniform float uSeen;
  uniform vec3 uSun;
  void main() {
    if (uSeen <= 0.01) discard;
    vec3 n = normalize(vOut);
    float twist = 0.72 + 0.28 * sin(vAlong * 260.0 + 2.5 * dot(n, vec3(0.3, 1.0, 0.2)));
    float lit = 0.30 + 0.85 * max(dot(n, uSun), 0.0) + 0.45 * pow(1.0 - abs(dot(n, normalize(cameraPosition - vAt))), 2.0);
    gl_FragColor = vec4(vec3(1.0, 0.93, 0.78) * lit * twist * 1.1 * uSeen, 1.0);
  }
`;
