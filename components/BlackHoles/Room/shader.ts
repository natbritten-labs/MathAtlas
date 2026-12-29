import { COLOUR_TABLE_MAX_T, COLOUR_TABLE_MIN_T, COLOUR_TABLE_SIZE, fluxExact, peakFluxRadius } from '@/lib/black-holes/disk';
import { DISK_IN, DISK_OUT, ROOM_STEP, ROOM_STEPS } from '@/lib/black-holes/room';

export const FLASHES = 6;
const num = (v: number) => (Number.isInteger(v) ? `${v}.0` : String(v));

/** One ray of light for every pixel, followed backwards from the eye as in lib/black-holes/room.ts */
export const HOLE_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec2 vScreen;
  uniform vec3 uPos, uForward, uRight, uUp;
  uniform float uTan, uShift, uMass, uDisk, uDiskTime, uSky, uPixel;
  uniform vec4 uFlash[${FLASHES}]; // radius, angle, age, brightness
  uniform vec3 uColours[${COLOUR_TABLE_SIZE}];

  vec3 heat(float T) {
    float p = log(clamp(T, ${num(COLOUR_TABLE_MIN_T)}, ${num(COLOUR_TABLE_MAX_T)}) / ${num(COLOUR_TABLE_MIN_T)}) * ${num((COLOUR_TABLE_SIZE - 1) / Math.log(COLOUR_TABLE_MAX_T / COLOUR_TABLE_MIN_T))};
    int i = min(${COLOUR_TABLE_SIZE - 2}, int(p));
    return max(mix(uColours[i], uColours[i + 1], p - float(i)), 0.0);
  }
  float hash(vec3 p) {
    vec3 q = fract(p * 0.1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }
  float noise(vec3 p) {
    vec3 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
      mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
  }
  float cloud(vec3 p) {
    float s = 0.0, a = 0.5;
    for (int i = 0; i < 5; i++) { s += a * noise(p); p = p * 2.03 + 11.7; a *= 0.5; }
    return s;
  }

  // The gas. Every ring turns at its own true speed, so its texture is always being drawn out into streaks.
  float threads(float r, float angle, float age) {
    float a = angle + age * pow(r, -1.5);
    float x = r * 1.9;
    float s = 0.0;
    s += 0.55 * noise(vec3(x, 3.0 * cos(a), 3.0 * sin(a)));
    s += 0.30 * noise(vec3(x * 2.7 + 5.0, 6.0 * cos(a), 6.0 * sin(a)));
    s += 0.22 * noise(vec3(x * 7.1 + 9.0, 9.0 * cos(a), 9.0 * sin(a)));
    return s;
  }
  float gas(float r, float angle) {
    // Two copies that restart in turn, each while it is faded out, so the streaks never wind up too tight
    const float PERIOD = 150.0;
    float phase = fract(uDiskTime / PERIOD), other = fract(phase + 0.5);
    float w = 1.0 - abs(2.0 * phase - 1.0);
    float s = w * threads(r, angle, (phase + 0.6) * PERIOD) + (1.0 - w) * threads(r, angle + 2.0, (other + 0.6) * PERIOD);
    return 0.14 + 2.6 * pow(smoothstep(0.2, 0.95, s), 1.7);
  }
  float flux(float r) {
    float x = sqrt(max(r, 6.0001)), x0 = sqrt(6.0), s3 = sqrt(3.0);
    float b = x - x0 - 0.5 * s3 * log((x - s3) / (x0 - s3)) + 0.5 * s3 * log((x + s3) / (x0 + s3));
    return 0.1193662 * b / (x * x * x * x * (x * x * x - 3.0 * x));
  }
  // Light from one place on the disk: its glow, and how much it hides what lies behind
  vec4 disk(float r, float angle, float lambda, float fc) {
    // Redshift from gravity and from the speed of the gas: the side that comes towards you is brighter
    float g = sqrt(1.0 - 3.0 / r) / (sqrt(fc) * (1.0 - pow(r, -1.5) * lambda));
    float rel = pow(flux(r) / ${num(fluxExact(peakFluxRadius()))}, 0.25);
    float edge = smoothstep(${num(DISK_IN)}, ${num(DISK_IN + 0.5)}, r) * (1.0 - smoothstep(${num(DISK_OUT * 0.5)}, ${num(DISK_OUT)}, r));
    float shine = gas(r, angle);
    float rg = rel * g;
    vec3 c = pow(max(heat(4300.0 * rg), 0.0), vec3(1.25)) * rg * rg * rg * rg * shine * 0.8;
    // An eye gets used to the bright side, so that it keeps its detail
    c /= 1.0 + 0.6 * max(c.r, max(c.g, c.b));
    float alpha = edge * smoothstep(0.0, 0.3, shine) * 0.985;
    for (int i = 0; i < ${FLASHES}; i++) {
      vec4 f = uFlash[i];
      if (f.w <= 0.0) continue;
      // The same gas, wherever its orbit has carried it: a round flash is soon drawn out into an arc
      float a = mod(angle + pow(r, -1.5) * f.z - f.y + 3.14159265, 6.2831853) - 3.14159265;
      float d = ((r - f.x) * (r - f.x) + a * a * r * r) / 0.8;
      c += heat(11000.0 * g) * g * g * g * g * f.w * 5.0 * exp(-d);
    }
    return vec4(c * edge, alpha) * uDisk;
  }

  // The stars. 'wide' is how much sky this pixel covers, which bending makes smaller near the ring.
  vec3 sky(vec3 d, float wide) {
    float band = dot(d, normalize(vec3(0.34, 0.86, 0.38)));
    float dust = cloud(d * 3.2 + 4.0);
    float river = exp(-pow((band + 0.12 * (dust - 0.5)) / 0.23, 2.0));
    float lanes = smoothstep(0.38, 0.62, cloud(d * 5.5 + 20.0) + 0.35 * abs(band) / 0.2);
    vec3 c = mix(vec3(0.020, 0.016, 0.05), vec3(0.11, 0.065, 0.05), smoothstep(0.4, 0.7, dust)) * river * (0.25 + 0.9 * lanes) * 1.35;
    c += vec3(0.002, 0.0025, 0.007);
    for (int layer = 0; layer < 3; layer++) {
      float n = layer == 0 ? 24.0 : layer == 1 ? 60.0 : 130.0;
      vec3 q = d * n, cell = floor(q);
      float h = hash(cell + float(layer) * 17.0);
      float often = (layer == 0 ? 0.05 : 0.075) + (layer == 2 ? 0.16 * river : 0.0);
      if (h > often) continue;
      vec3 at = cell + 0.5 + 0.4 * (vec3(hash(cell + 7.0), hash(cell + 19.0), hash(cell + 31.0)) - 0.5);
      // Only stars whose cell the sphere really passes through
      vec3 off = q - normalize(at) * n;
      float size = max(layer == 0 ? 0.026 : 0.03, 0.75 * wide * n);
      float k = h / often;
      float bright = (layer == 0 ? 7.0 : layer == 1 ? 2.6 : 1.1) * (0.08 + 0.92 * k * k * k * k);
      float whole = 1.0 - smoothstep(0.3, 0.5, length(normalize(at) * n - at));
      c += heat(2800.0 + 11000.0 * hash(cell + 43.0)) * bright * whole * exp(-dot(off, off) / (size * size)) * min(1.0, 0.0011 / (wide * wide * 2000.0) + 0.35);
    }
    return c * uSky;
  }

  void main() {
    vec2 s0 = vec2(vScreen.x, vScreen.y + uShift) * uTan;
    vec3 dir = normalize(uForward + s0.x * uRight + s0.y * uUp);
    float r0 = length(uPos);
    vec3 e1 = uPos / r0;
    float c = dot(dir, e1);
    vec3 across = dir - c * e1;
    float s = max(length(across), 1e-6);
    vec3 e2 = across / s;
    float fc = 1.0 - 2.0 * uMass / r0;
    float u = 1.0 / r0, du = -u * sqrt(fc) * c / s;
    float lambda = (uPos.x * dir.z - uPos.z * dir.x) / sqrt(fc);
    float next = atan(-e1.y, e2.y);
    if (next <= 0.0) next += 3.14159265;
    const float h = ${num(ROOM_STEP)};
    vec3 light = vec3(0.0);
    float through = 1.0, out1 = -1.0;
    for (int i = 0; i < ${ROOM_STEPS}; i++) {
      float a1 = -u + 3.0 * uMass * u * u;
      float v = u + 0.5 * h * du;
      float a2 = -v + 3.0 * uMass * v * v;
      v += 0.25 * h * h * a1;
      float a3 = -v + 3.0 * uMass * v * v;
      v = u + h * du + 0.5 * h * h * a2;
      float a4 = -v + 3.0 * uMass * v * v;
      float nu = u + h * du + h * h / 6.0 * (a1 + a2 + a3);
      float ndu = du + h / 6.0 * (a1 + 2.0 * a2 + 2.0 * a3 + a4);
      float at = float(i) * h;
      if (at + h >= next) {
        float t = (next - at) / h;
        float w = u + t * (h * du + t * (3.0 * (nu - u) - h * (2.0 * du + ndu) + t * (2.0 * (u - nu) + h * (du + ndu))));
        float r = 1.0 / max(w, 1e-4);
        if (r > ${num(DISK_IN)} && r < ${num(DISK_OUT)} && uDisk > 0.0) {
          vec3 p = cos(next) * e1 + sin(next) * e2;
          vec4 d = disk(r, atan(p.z, p.x), lambda, fc);
          light += through * d.rgb;
          through *= 1.0 - d.a;
          if (through < 0.01) break;
        }
        next += 3.14159265;
      }
      if (nu <= 0.0) { // away to the stars
        float lo = u / max(u - nu, 1e-9);
        out1 = at + h * lo;
        break;
      }
      if (nu * uMass >= 0.5) break; // into the hole
      u = nu;
      du = ndu;
    }
    vec3 d = out1 >= 0.0 ? cos(out1) * e1 + sin(out1) * e2 : dir;
    float wide = clamp(max(length(dFdx(d)), length(dFdy(d))), uPixel * 0.05, uPixel * 4.0);
    if (out1 >= 0.0) light += through * sky(d, wide);
    gl_FragColor = vec4(min(light, vec3(40.0)), 1.0);
  }
`;
