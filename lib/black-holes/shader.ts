import { COLOUR_TABLE_MAX_T, COLOUR_TABLE_MIN_T, COLOUR_TABLE_SIZE, fluxExact, peakFluxRadius } from './disk';
import { DISK_TEXTURE_PERIOD, MIN_TRANSMISSION, RAY_MAX_STEPS, RAY_STEP, SKY_MODES } from './raytrace';

/**
 * The GLSL (WebGL 2) version of the ray tracer in ./raytrace.ts, line for line: the same camera,
 * Binet RK4 step, disk crossing test, redshift factor, sky and tone mapping. Constants are written
 * in from the TypeScript so the two cannot drift apart; the tests check that they are.
 */

const num = (v: number) => {
  const s = String(v);
  return /[.e]/.test(s) ? s : `${s}.0`;
};

export const PEAK_FLUX = fluxExact(peakFluxRadius());

export const VERTEX_SHADER = `#version 300 es
in vec2 a_pos;
void main() { gl_Position = vec4(a_pos, 0.0, 1.0); }
`;

export const FRAGMENT_SHADER = `#version 300 es
precision highp float;
precision highp int;

uniform vec2 u_res;
uniform vec3 u_pos;
uniform vec3 u_fwd;
uniform vec3 u_right;
uniform vec3 u_up;
uniform float u_tanHalf;
uniform float u_camR;
uniform int u_diskOn;
uniform int u_beam;
uniform int u_sky;
uniform float u_rIn;
uniform float u_rOut;
uniform float u_peakT;
uniform float u_exposure;
uniform float u_time;
uniform vec3 u_galaxy;
uniform vec3 u_colours[${COLOUR_TABLE_SIZE}];

out vec4 outColour;

const float STEP = ${num(RAY_STEP)};
const int MAX_STEPS = ${RAY_MAX_STEPS};
const float PEAK_FLUX = ${num(PEAK_FLUX)};
const float T_MIN = ${num(COLOUR_TABLE_MIN_T)};
const float T_MAX = ${num(COLOUR_TABLE_MAX_T)};
const int SKY_GRID = ${SKY_MODES.indexOf('grid')};
const int SKY_GALAXY = ${SKY_MODES.indexOf('galaxy')};
const float MIN_TRANSMISSION = ${num(MIN_TRANSMISSION)};
const float TEXTURE_PERIOD = ${num(DISK_TEXTURE_PERIOD)};

vec3 tableColour(float T) {
  float x = log(clamp(T, T_MIN, T_MAX) / T_MIN) / log(T_MAX / T_MIN);
  float p = x * float(${COLOUR_TABLE_SIZE - 1});
  int i = min(${COLOUR_TABLE_SIZE - 2}, int(floor(p)));
  float t = p - float(i);
  return mix(u_colours[i], u_colours[i + 1], t);
}

float flux(float r) {
  if (r <= 6.0) return 0.0;
  float x = sqrt(r);
  float x0 = sqrt(6.0);
  float s3 = sqrt(3.0);
  float br = x - x0 - 0.5 * s3 * log((x - s3) / (x0 - s3)) + 0.5 * s3 * log((x + s3) / (x0 + s3));
  return (3.0 / (8.0 * 3.14159265358979)) * br / (x * x * x * x * (x * x * x - 3.0 * x));
}

float hash13(vec3 p) {
  vec3 q = fract(p * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

float diskStreaks(float r, float angle, float t) {
  float a = angle + t * pow(r, -1.5);
  float lr = log(r);
  float s1 = sin(7.0 * a + 9.0 * lr) * sin(13.0 * a - 5.0 * lr + 1.3);
  float s2 = sin(17.0 * a + 13.0 * lr + 0.7);
  return 0.14 * s1 + 0.06 * s2;
}

float diskTexture(float r, float angle) {
  float ph = fract(u_time / TEXTURE_PERIOD);
  float ph2 = fract(ph + 0.5);
  float w = 1.0 - abs(2.0 * ph - 1.0);
  return 0.8 + w * diskStreaks(r, angle, ph * TEXTURE_PERIOD) + (1.0 - w) * diskStreaks(r, angle, ph2 * TEXTURE_PERIOD);
}

float diskOpacity(float r) {
  return 1.0 - smoothstep(u_rOut * 0.45, u_rOut, r);
}

vec3 diskColour(float r, float angle, float lambda, float fc) {
  float g = 1.0;
  if (u_beam == 1) {
    float ut = 1.0 / sqrt(1.0 - 3.0 / r);
    float omega = pow(r, -1.5);
    g = 1.0 / (sqrt(fc) * ut * (1.0 - omega * lambda));
  }
  float rel = pow(max(0.0, flux(r) / PEAK_FLUX), 0.25);
  float T = u_peakT * rel * g;
  float rg = rel * g;
  float I = rg * rg * rg * rg * diskTexture(r, angle);
  return tableColour(T) * max(0.0, I) * 1.4;
}

vec3 sky(vec3 d) {
  if (u_sky == SKY_GRID) {
    float lat = asin(clamp(d.y, -1.0, 1.0));
    float lon = atan(d.z, d.x);
    float stp = 3.14159265358979 / 12.0;
    float a = lat / stp;
    float b = lon / stp;
    float checker = mod(floor(a) + floor(b), 2.0) < 0.5 ? 1.0 : 0.0;
    float la = abs(fract(a + 0.5) - 0.5);
    float lb = abs(fract(b + 0.5) - 0.5) * cos(lat);
    float line = max(1.0 - smoothstep(0.02, 0.06, la), 1.0 - smoothstep(0.02, 0.06, lb));
    vec3 base = checker > 0.5 ? vec3(0.05, 0.11, 0.16) : vec3(0.1, 0.06, 0.14);
    float hemi = d.y > 0.0 ? 1.0 : 0.65;
    return base * hemi + line * vec3(0.35, 0.38, 0.42);
  }
  vec3 col = vec3(0.004, 0.005, 0.012);
  float band = d.x * 0.28 + d.y * 0.93 + d.z * 0.24;
  float glow = exp(-(band / 0.2) * (band / 0.2)) * (0.65 + 0.35 * sin(5.0 * d.x + 3.0 * d.z) * sin(4.0 * d.y - 2.0 * d.x));
  col += vec3(0.05, 0.045, 0.06) * glow;
  for (int layer = 0; layer < 2; layer++) {
    float n = layer == 0 ? 90.0 : 34.0;
    float density = layer == 0 ? 0.82 : 0.86;
    float size = layer == 0 ? 0.09 : 0.07;
    float gain = layer == 0 ? 1.6 : 6.0;
    vec3 q = d * n;
    vec3 c = floor(q);
    float h = hash13(c);
    if (h > density) {
      vec3 s = c + 0.5 + (vec3(hash13(c + vec3(7.0, 0.0, 0.0)), hash13(c + vec3(0.0, 7.0, 0.0)), hash13(c + vec3(0.0, 0.0, 7.0))) - 0.5) * 0.6;
      vec3 dq = q - s;
      float k = (h - density) / (1.0 - density);
      float bright = gain * k * k * exp(-dot(dq, dq) / (2.0 * size * size));
      col += tableColour(3500.0 + 9000.0 * hash13(c + vec3(0.0, 3.0, 5.0))) * bright;
    }
  }
  if (u_sky == SKY_GALAXY) {
    float ang = acos(clamp(dot(d, u_galaxy), -1.0, 1.0));
    float core = exp(-(ang / 0.012) * (ang / 0.012)) * 30.0 + exp(-(ang / 0.045) * (ang / 0.045)) * 1.5;
    col += vec3(1.0, 0.85, 0.65) * core;
  }
  return col;
}

vec3 toDisplay(vec3 c) {
  vec3 x = 1.0 - exp(-u_exposure * max(c, vec3(0.0)));
  vec3 lo = 12.92 * x;
  vec3 hi = 1.055 * pow(x, vec3(1.0 / 2.4)) - 0.055;
  return clamp(mix(hi, lo, vec3(lessThanEqual(x, vec3(0.0031308)))), 0.0, 1.0);
}

void main() {
  vec2 px = gl_FragCoord.xy;
  float x = (2.0 * px.x / u_res.x - 1.0) * u_tanHalf * (u_res.x / u_res.y);
  float y = (2.0 * px.y / u_res.y - 1.0) * u_tanHalf;
  vec3 dir = normalize(u_fwd + x * u_right + y * u_up);

  float r0 = length(u_pos);
  vec3 e1 = u_pos / r0;
  float c = dot(dir, e1);
  vec3 perp = dir - c * e1;
  float s = length(perp);
  vec3 col = vec3(0.0);
  if (s < 1e-7) {
    col = c < 0.0 ? vec3(0.0) : sky(dir);
    outColour = vec4(toDisplay(col), 1.0);
    return;
  }
  vec3 e2 = perp / s;
  float fc = 1.0 - 2.0 / r0;
  float u = 1.0 / r0;
  float du = -u * sqrt(fc) * c / s;
  float phi = 0.0;
  float prevY = u_pos.y;
  float lambda = (u_pos.x * dir.z - u_pos.z * dir.x) / sqrt(fc);
  float h = STEP;
  int kind = 0; // 0 captured, 1 sky, 2 stopped in the disk
  vec3 outDir = vec3(0.0);
  float trans = 1.0;
  for (int i = 0; i < MAX_STEPS; i++) {
    float k1u = du;
    float k1v = -u + 3.0 * u * u;
    float u2 = u + 0.5 * h * k1u;
    float k2u = du + 0.5 * h * k1v;
    float k2v = -u2 + 3.0 * u2 * u2;
    float u3 = u + 0.5 * h * k2u;
    float k3u = du + 0.5 * h * k2v;
    float k3v = -u3 + 3.0 * u3 * u3;
    float u4 = u + h * k3u;
    float k4u = du + h * k3v;
    float k4v = -u4 + 3.0 * u4 * u4;
    float nu = u + (h / 6.0) * (k1u + 2.0 * k2u + 2.0 * k3u + k4u);
    float ndu = du + (h / 6.0) * (k1v + 2.0 * k2v + 2.0 * k3v + k4v);
    if (nu <= 0.0) {
      float pe = phi + h * (u / (u - nu));
      outDir = normalize(cos(pe) * e1 + sin(pe) * e2);
      kind = 1;
      break;
    }
    float nphi = phi + h;
    float yy = (cos(nphi) * e1.y + sin(nphi) * e2.y) / nu;
    if (u_diskOn == 1 && prevY * yy < 0.0) {
      float t = prevY / (prevY - yy);
      float rh = 1.0 / (u + t * (nu - u));
      if (rh >= u_rIn && rh <= u_rOut) {
        float ph = phi + t * h;
        vec3 p = (cos(ph) * e1 + sin(ph) * e2) * rh;
        float alpha = diskOpacity(rh);
        col += trans * alpha * diskColour(rh, atan(p.z, p.x), lambda, fc);
        trans *= 1.0 - alpha;
        if (trans < MIN_TRANSMISSION) {
          kind = 2;
          break;
        }
      }
    }
    if (nu >= 0.5) break;
    u = nu;
    du = ndu;
    phi = nphi;
    prevY = yy;
  }
  if (kind == 1) col += trans * sky(outDir);
  outColour = vec4(toDisplay(col), 1.0);
}
`;
