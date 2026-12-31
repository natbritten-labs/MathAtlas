import { TANK } from '@/lib/particle-physics/bubble-chamber';

const num = (v: number) => (Number.isInteger(v) ? `${v}.0` : String(v));

/** Seconds for a bubble to reach its full size */
const GROW = 1.5;
/** Seconds over which the bubbles of one event let go, and then for one to rise and dissolve */
export const LINGER = 2, DISSOLVE = 3.6;

export const BUBBLE_VERTEX = /* glsl */ `
  const float BACK = ${num(-TANK.half - 6)};
  attribute vec4 aAt;    // place and full radius, cm
  attribute vec4 aLife;  // when it forms, a number of its own, the charge, and the track it belongs to
  uniform float uNow, uEnd, uRows, uTan, uFocus, uBlur, uPick, uPicked, uFine, uMirror;
  uniform vec3 uUp;
  uniform vec4 uWords;   // middle and half size of the words, on a screen from -1 to 1
  varying vec2 vP;       // pixels from the middle
  varying vec4 vShape;   // radius in focus, extra radius out of focus, brightness, charge
  varying float vDeep;   // 0 at the depth in focus, 1 far behind it
  void main() {
    float age = uNow - aLife.x;
    float loose = max(0.0, uNow - uEnd - aLife.y * ${num(LINGER)});
    float left = 1.0 - smoothstep(0.0, ${num(DISSOLVE)}, loose);
    vec3 at = aAt.xyz;
    // Once they let go they rise, the larger ones faster, and waver on the way
    at += uUp * loose * loose * (0.25 + 3.0 * aAt.w);
    at.xz += 0.35 * loose * vec2(sin(loose * 2.3 + aLife.y * 40.0), cos(loose * 1.9 + aLife.y * 70.0)) * 0.4;
    // The polished plate at the back shows a dim second image
    if (uMirror > 0.5) at.z = 2.0 * BACK - at.z;
    // Vapour gathers as heat reaches the bubble, so its radius grows as the square root of its age
    float r = aAt.w * sqrt(clamp(age / ${num(GROW)}, 0.0, 1.0)) * left;
    vec4 mv = viewMatrix * vec4(at, 1.0);
    float far = -mv.z;
    // The steel ring in front hides what lies behind it
    vec3 look = at - cameraPosition;
    vec3 gate = cameraPosition + look * ((${num(TANK.half + 2)} - cameraPosition.z) / min(look.z, -1e-3));
    if (age <= 0.0 || left <= 0.0 || far < 1.0 || length(gate.xy) > ${num(TANK.radius + 1)}) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
    float pixels = uRows / (2.0 * uTan * far);
    float size = r * pixels;
    // One smaller than the screen can show is drawn fainter instead
    float shown = max(size, uFine);
    float faint = pow(size / shown, 1.25);
    // A little depth either side is sharp. Nearer than that softens quickly, and farther only slowly.
    float off = (far - uFocus) / far;
    float blur = uRows * min(uBlur * (max(0.0, -off - 0.06) + 0.3 * max(0.0, off - 0.04)), 0.017);
    vDeep = smoothstep(0.0, 42.0, far - uFocus);
    float light = 1.0 - 0.45 * smoothstep(0.0, 70.0, length(at - vec3(-30.0, 26.0, 12.0)) - 30.0);
    light *= (1.0 - 0.62 * vDeep) * faint;
    if (uMirror > 0.5) light *= 0.13;
    light *= mix(1.0, abs(aLife.w - uPick) < 0.5 ? 1.7 : 0.26, uPicked);
    vec4 on = projectionMatrix * mv;
    // Nothing shines behind the words or above them
    vec2 aside = max(vec2(abs(on.x / on.w - uWords.x), uWords.y - on.y / on.w), 0.0) / uWords.zw;
    light *= smoothstep(0.85, 1.25, pow(pow(aside.x, 4.0) + pow(aside.y, 4.0), 0.25));
    vShape = vec4(shown, blur, light * (0.95 + 0.5 * fract(aLife.y * 17.0)), aLife.z);
    vP = position.xy * (shown + blur + 1.5);
    gl_Position = on;
    gl_Position.xy += position.xy * (shown + blur + 1.5) * 2.0 * gl_Position.w / uRows * vec2(projectionMatrix[0][0] / projectionMatrix[1][1], 1.0);
  }
`;

export const BUBBLE_FRAGMENT = /* glsl */ `
  uniform vec2 uLamp; // which way the light comes from, on the screen
  varying vec2 vP;
  varying vec4 vShape;
  varying float vDeep;
  void main() {
    float R = vShape.x, blur = vShape.y;
    float d = length(vP);
    vec3 silver = vec3(0.86, 0.93, 1.0);
    vec3 tint = vShape.w > 0.0 ? vec3(1.0, 0.70, 0.34) : vec3(0.46, 0.76, 1.0);
    // Clear as it is, so much liquid still takes the warmth out of what lies far back
    vec3 hue = mix(mix(silver, tint, 0.8), vec3(0.20, 0.42, 0.92), 0.72 * vDeep);

    // In focus: a sphere of vapour in liquid. Light only gets to the eye where it grazes the edge,
    // and as two small images of the lamp.
    vec2 n = vP / R;
    float x = d / R;
    float lit = dot(n / max(x, 1e-3), uLamp);
    float cover = smoothstep(R + 0.75, R - 0.75, d);
    float edge = smoothstep(0.62, 0.95, x);
    float rim = edge * edge * (0.2 + 1.7 * pow(max(lit, 0.0), 1.6) + 0.75 * pow(max(-lit, 0.0), 4.0));
    vec2 a = n - uLamp * 0.56, b = n + uLamp * 0.66;
    float glint = 3.4 * exp(-dot(a, a) * 70.0) + 0.7 * exp(-dot(b, b) * 38.0);
    vec3 large = hue * (rim + 0.025 + 0.05 * (1.0 - x)) + silver * glint;
    // Too small to show all that: a bright point
    vec3 small = hue * (1.25 - 0.5 * x * x) + silver * 0.2 * (1.0 - x * x);
    float close = smoothstep(2.6, 7.5, R);
    vec3 sharp = mix(small, large, close) * cover;

    // Out of focus the same light is spread over a wider disc, a little brighter at its edge
    float D = R + blur;
    float disc = smoothstep(D + 0.8, D - 0.8, d) * (0.16 + 1.5 * smoothstep(0.62, 0.92, d / D));
    float spread = (R * R) / (D * D);
    vec3 soft = hue * disc * sqrt(spread) * spread * mix(2.5, 1.1, close);
    float out_ = smoothstep(0.35, 1.6, blur / max(R, 1.0) * 1.6 + 0.12 * blur);
    vec3 c = mix(sharp, soft, out_) * vShape.z;
    float solid = mix(cover * mix(0.85, 0.3, close), disc * spread * 0.12, out_);
    gl_FragColor = vec4(c, solid);
  }
`;

/** The way a neutral particle went, shown when you ask */
export const PATH_VERTEX = /* glsl */ `
  attribute float aAlong;
  varying float vAlong;
  void main() { vAlong = aAlong; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }
`;
export const PATH_FRAGMENT = /* glsl */ `
  uniform float uShow;
  varying float vAlong;
  void main() {
    if (fract(vAlong) > 0.42) discard;
    gl_FragColor = vec4(vec3(0.85, 0.92, 1.0) * uShow, uShow);
  }
`;

export const TANK_VERTEX = /* glsl */ `
  uniform mat4 uBack; // from the screen to the world
  varying vec3 vRay;
  void main() {
    vec4 p = uBack * vec4(position.xy, 1.0, 1.0);
    vRay = p.xyz / p.w - cameraPosition;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

/** The vessel, worked out ray by ray: a steel ring in front, a wall, and a polished plate at the back with lamps */
export const TANK_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec3 vRay;
  uniform float uNow, uShow, uPixel, uFocus, uSoft;
  const float R = ${num(TANK.radius + 2)}, FRONT = ${num(TANK.half + 2)}, BACK = ${num(-TANK.half - 6)};
  const vec3 LAMP = vec3(-46.0, 44.0, 26.0);

  float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  // Light bent by the restless liquid gathers in a fine net
  float net(vec2 p, float t) {
    float a = 0.0;
    for (int i = 0; i < 3; i++) {
      p = mat2(0.8, 0.6, -0.6, 0.8) * p * 1.35 + 3.1;
      vec2 q = p + 0.9 * vec2(noise(p * 0.8 + t), noise(p * 0.8 - t + 9.0));
      a += pow(1.0 - abs(2.0 * noise(q) - 1.0), 9.0);
    }
    return a / 3.0;
  }
  // A thin line of this half-width about zero, never thinner than a pixel, but then fainter
  float line(float d, float w, float px) {
    float wide = max(w, 0.7 * px);
    return smoothstep(wide + 0.7 * px, wide - 0.7 * px, abs(d)) * w / wide;
  }
  // The small crosses on the glass, from which places in the picture are measured
  float crosses(vec2 p, float gap, float arm, float px) {
    vec2 q = abs(mod(p + 0.5 * gap, gap) - 0.5 * gap);
    return max(line(q.x, 0.05, px) * step(q.y, arm), line(q.y, 0.05, px) * step(q.x, arm));
  }

  // The image of a lamp in the curved glass: a short bright smear that follows the rim
  float glint(vec2 q, vec2 lamp) {
    vec2 outward = normalize(lamp);
    q -= lamp;
    float along = dot(q, vec2(-outward.y, outward.x));
    float across = dot(q, outward) + along * along / (2.0 * length(lamp));
    return exp(-across * across * 3.5 - along * along / 34.0) + 0.07 * exp(-across * across * 0.3 - along * along / 160.0);
  }

  void main() {
    vec3 rd = normalize(vRay), ro = cameraPosition;
    vec3 c = vec3(0.0);
    float shown = uShow;

    vec3 f = ro + rd * ((FRONT - ro.z) / min(rd.z, -1e-3));
    float fr = length(f.xy);
    float fpx = uPixel * (ro.z - FRONT) / -rd.z;
    // For the opening the eye is in the liquid itself
    bool outside = ro.z > FRONT + 0.5;
    if (outside && fr > R - 0.4) {
      // The ring: dark steel, which shows its brushing only where the lamp grazes it.
      // It draws back into the dark when the tank is turned and it would stand in front.
      float turn = atan(f.y, f.x);
      float toLamp = dot(f.xy / fr, normalize(LAMP.xy));
      float graze = pow(max(toLamp, 0.0), 14.0) + 0.45 * pow(max(-toLamp, 0.0), 26.0);
      float quiet = 1.0 - 0.75 * smoothstep(0.12, 0.5, length(ro.xy) / length(ro));
      float face = smoothstep(R - 0.4, R + 0.2, fr) * smoothstep(R + 7.0, R + 6.4, fr);
      float brushed = 0.35 + 1.3 * pow(noise(vec2(fr * 14.0, turn * 5.0)), 2.0);
      c += face * (0.05 + graze * brushed) * vec3(0.036, 0.045, 0.058);
      c += line(fr - R - 0.1, 0.12, fpx) * (0.05 + graze) * vec3(0.40, 0.50, 0.62);
      float k = (floor(turn / 6.2831853 * 44.0) + 0.5) / 44.0 * 6.2831853;
      vec2 b = f.xy - (R + 3.6) * vec2(cos(k), sin(k));
      float br = length(b);
      float knob = pow(max(dot(b / max(br, 1e-3), normalize(LAMP.xy - f.xy)), 0.0), 2.0) * smoothstep(0.4, 1.0, br);
      c = mix(c, (0.03 + knob * (0.06 + graze)) * vec3(0.12, 0.15, 0.19), smoothstep(1.0 + fpx, 1.0 - fpx, br));
      c *= quiet;
    } else {
      // Through the glass, to the plate or the wall
      float A = dot(rd.xy, rd.xy), B = dot(ro.xy, rd.xy), C = dot(ro.xy, ro.xy) - R * R;
      float wall = A > 1e-7 ? (-B + sqrt(max(B * B - A * C, 0.0))) / A : 1e6;
      float plate = (BACK - ro.z) / min(rd.z, -1e-4);
      if (plate < wall) {
        vec3 p = ro + rd * plate;
        float px = uPixel * plate / -rd.z;
        // From close by, the plate is far out of focus
        float soft = px + uSoft * max(0.0, plate - uFocus - 40.0);
        float pr = length(p.xy);
        vec2 way = p.xy / max(pr, 1e-3);
        // Light rakes across from the upper left
        float pool = exp(-dot(p.xy - vec2(-38.0, 24.0), p.xy - vec2(-38.0, 24.0)) / 1100.0);
        c += vec3(0.0008, 0.0024, 0.0066) * (0.35 + 2.7 * pool);
        // Turned on a lathe, the plate throws it back in one narrow wedge, thread by thread
        float groove = mix(1.7 * pow(noise(vec2(pr * 7.0, 3.0)), 1.6), 0.6, smoothstep(0.02, 0.2, soft));
        float wedge = pow(max(dot(way, normalize(vec2(-0.86, 0.52))), 0.0), 90.0) + 0.3 * pow(max(dot(way, normalize(vec2(0.80, -0.60))), 0.0), 70.0);
        c += groove * wedge * smoothstep(6.0, 44.0, pr) * vec3(0.0075, 0.0155, 0.0270);
        c += net(p.xy * 0.075, uNow * 0.08) * (0.05 + 1.1 * pool) * vec3(0.0032, 0.0092, 0.0165);
        c += crosses(p.xy, 20.0, 0.8, px) * smoothstep(0.012, 0.0, uSoft) * vec3(0.035, 0.058, 0.085);
        c *= smoothstep(R + 0.5, R - 10.0, pr) * 0.9 + 0.1;
      } else {
        vec3 p = ro + rd * wall;
        float deepness = (p.z - BACK) / (FRONT - BACK);
        float toLamp = dot(-p.xy / R, normalize(LAMP.xy));
        // Ridges in the wall, no two quite alike
        float rib = pow(0.5 + 0.5 * cos(p.z * 0.95), 14.0) * (0.2 + 0.8 * hash(vec2(floor(p.z * 0.95 / 6.2831853 + 0.5), 2.0)));
        c += vec3(0.0005, 0.0014, 0.0040) * (0.3 + 1.0 * deepness);
        c += rib * (0.02 + 0.9 * pow(max(toLamp, 0.0), 5.0) + 0.3 * pow(max(-toLamp, 0.0), 10.0)) * (0.2 + deepness) * vec3(0.010, 0.020, 0.032);
      }
      // The same crosses on the glass in front, nearer and so sharper
      if (outside) {
        c += crosses(f.xy + 10.0, 20.0, 0.8, fpx) * vec3(0.12, 0.16, 0.20) * smoothstep(R, R - 6.0, fr);
        // The lamps stand behind the eye, and the glass shows a small image of each
        vec2 back = f.xy - rd.xy / rd.z * 150.0;
        c += vec3(0.62, 0.78, 1.0) * (0.55 * glint(back, vec2(-136.0, 52.0)) + 0.4 * glint(back, vec2(108.0, -66.0)) + 0.2 * glint(back, vec2(-122.0, -78.0)));
      }
    }
    gl_FragColor = vec4(c * shown, 1.0);
  }
`;
