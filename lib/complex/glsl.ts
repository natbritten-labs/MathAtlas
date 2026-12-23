/**
 * The same program as runProgram, printed as GLSL.
 *
 * A number is a vec3 (x, y, k) standing for (x + iy)·2ᵏ, with the larger of |x| and |y| kept in
 * [1, 2). Single precision overflows at 10³⁸, which e^(e^z) passes almost at once; with its own
 * exponent the value stays usable for as long as its phase means anything. Results whose phase
 * is lost (e^(10⁷i), say) or that are truly undefined (0/0) carry an exponent beyond ±10⁸ and are
 * drawn grey.
 *
 * Every helper is written with scalar arithmetic only. That keeps it readable, and it lets the
 * tests run this very text, translated line by line to JavaScript, against the JavaScript
 * evaluator.
 */
import type { Complex } from './arithmetic';
import type { Program, UNARY } from './formula';
import { LANCZOS, LANCZOS_G } from './special';

const f = (v: number) => {
  const s = v.toPrecision(9);
  return /[.e]/.test(s) ? s : `${s}.0`;
};

export const GLSL_LIBRARY = `
const float PI = 3.14159265358979;
const float LN2 = 0.69314718055995;
const float BAD = 1.0e9;
// atan(y, x) itself may return 0 for a point exactly on the negative axis: the standard leaves room, and some drivers use it
float angle(float y, float x) {
  if (y == 0.0) { return x < 0.0 ? PI : 0.0; }
  return atan(y, x);
}
vec3 nrm(float x, float y, float k) {
  float m = max(abs(x), abs(y));
  if (m == 0.0) { return vec3(0.0, 0.0, 0.0); }
  if (abs(k) > 1.0e8) { return vec3(1.0, 0.0, BAD); }
  float e = floor(log2(m));
  float s = exp2(-e);
  return vec3(x * s, y * s, k + e);
}
float up(float x, float k) { return x * exp2(clamp(k, -100.0, 60.0)); }
float isZero(vec3 a) { return (a.x == 0.0 && a.y == 0.0) ? 1.0 : 0.0; }
float sinhs(float y) {
  float q = y * y;
  if (q < 0.25) { return y * (1.0 + q / 6.0 * (1.0 + q / 20.0 * (1.0 + q / 42.0))); }
  return 0.5 * (exp(y) - exp(-y));
}
float coshs(float y) { return 0.5 * (exp(y) + exp(-y)); }
vec3 c_neg(vec3 a) { return vec3(-a.x, -a.y, a.z); }
vec3 c_conj(vec3 a) { return vec3(a.x, -a.y, a.z); }
vec3 c_timesI(vec3 a) { return vec3(-a.y, a.x, a.z); }
vec3 c_overI(vec3 a) { return vec3(a.y, -a.x, a.z); }
vec3 c_add(vec3 a, vec3 b) {
  if (isZero(a) > 0.5) { return b; }
  if (isZero(b) > 0.5) { return a; }
  float d = a.z - b.z;
  if (d > 30.0) { return a; }
  if (d < -30.0) { return b; }
  if (d >= 0.0) { float s = exp2(-d); return nrm(a.x + b.x * s, a.y + b.y * s, a.z); }
  float t = exp2(d);
  return nrm(a.x * t + b.x, a.y * t + b.y, b.z);
}
vec3 c_sub(vec3 a, vec3 b) { return c_add(a, c_neg(b)); }
vec3 c_mul(vec3 a, vec3 b) { return nrm(a.x * b.x - a.y * b.y, a.x * b.y + a.y * b.x, a.z + b.z); }
vec3 c_div(vec3 a, vec3 b) {
  if (isZero(b) > 0.5) { return vec3(1.0, 0.0, isZero(a) > 0.5 ? BAD : 1.0e6); }
  float d = b.x * b.x + b.y * b.y;
  return nrm((a.x * b.x + a.y * b.y) / d, (a.y * b.x - a.x * b.y) / d, a.z - b.z);
}
vec3 c_exp(vec3 a) {
  if (abs(a.z) > 1.0e8) { return vec3(1.0, 0.0, BAD); }
  float r = up(a.x, a.z);
  float i = up(a.y, a.z);
  if (r < -6.0e5) { return vec3(0.0, 0.0, 0.0); }
  if (abs(i) > 1.0e5) { return vec3(1.0, 0.0, BAD); }
  float e = min(r / LN2, 1.0e6);
  float k = floor(e);
  float m = exp2(e - k);
  float w = i - 2.0 * PI * floor(i / (2.0 * PI) + 0.5);
  return nrm(m * cos(w), m * sin(w), k);
}
vec3 c_log(vec3 a) {
  if (abs(a.z) > 1.0e8) { return vec3(1.0, 0.0, BAD); }
  if (isZero(a) > 0.5) { return vec3(-1.0, 0.0, 20.0); }
  float w = angle(a.y, a.x);
  if (abs(a.z) < 1.5) {
    float x = up(a.x, a.z);
    float y = up(a.y, a.z);
    float u = (x - 1.0) * (x + 1.0) + y * y;
    if (abs(u) < 0.2) {
      float l = u * (1.0 - u * (0.5 - u * (0.333333333 - u * (0.25 - u * (0.2 - u * (0.166666667 - u * 0.142857143))))));
      return nrm(0.5 * l, w, 0.0);
    }
  }
  return nrm(0.5 * log(a.x * a.x + a.y * a.y) + a.z * LN2, w, 0.0);
}
vec3 c_sqrt(vec3 a) {
  if (isZero(a) > 0.5) { return a; }
  float k = floor(a.z / 2.0);
  float s = exp2(a.z - 2.0 * k);
  float x = a.x * s;
  float y = a.y * s;
  float m = sqrt(0.5 * (abs(x) + sqrt(x * x + y * y)));
  if (x >= 0.0) { return nrm(m, y / (2.0 * m), k); }
  return nrm(abs(y) / (2.0 * m), y < 0.0 ? -m : m, k);
}
vec3 c_sin(vec3 a) {
  if (a.z < -12.0) { return a; }
  float x = up(a.x, a.z);
  float y = up(a.y, a.z);
  if (abs(x) > 1.0e5) { return vec3(1.0, 0.0, BAD); }
  if (y > 12.0) { return c_mul(vec3(0.0, 1.0, -1.0), c_exp(c_overI(a))); }
  if (y < -12.0) { return c_mul(vec3(0.0, -1.0, -1.0), c_exp(c_timesI(a))); }
  return nrm(sin(x) * coshs(y), cos(x) * sinhs(y), 0.0);
}
vec3 c_cos(vec3 a) {
  float x = up(a.x, a.z);
  float y = up(a.y, a.z);
  if (abs(x) > 1.0e5) { return vec3(1.0, 0.0, BAD); }
  if (y > 12.0) { return c_mul(vec3(1.0, 0.0, -1.0), c_exp(c_overI(a))); }
  if (y < -12.0) { return c_mul(vec3(1.0, 0.0, -1.0), c_exp(c_timesI(a))); }
  return nrm(cos(x) * coshs(y), -sin(x) * sinhs(y), 0.0);
}
vec3 c_tan(vec3 a) { return c_div(c_sin(a), c_cos(a)); }
vec3 c_sinh(vec3 a) { return c_overI(c_sin(c_timesI(a))); }
vec3 c_cosh(vec3 a) { return c_cos(c_timesI(a)); }
vec3 c_tanh(vec3 a) { return c_overI(c_tan(c_timesI(a))); }
vec3 c_one() { return vec3(1.0, 0.0, 0.0); }
vec3 c_asin(vec3 a) {
  if (a.z < -12.0) { return a; }
  vec3 r = c_mul(c_sqrt(c_sub(c_one(), a)), c_sqrt(c_add(c_one(), a)));
  return c_overI(c_log(c_add(r, c_timesI(a))));
}
vec3 c_acos(vec3 a) { return c_sub(vec3(0.5 * PI, 0.0, 0.0), c_asin(a)); }
vec3 c_atan(vec3 a) {
  if (a.z < -12.0) { return a; }
  vec3 w = c_timesI(a);
  vec3 d = c_sub(c_log(c_sub(c_one(), w)), c_log(c_add(c_one(), w)));
  return c_mul(vec3(0.0, 1.0, -1.0), d);
}
vec3 c_Re(vec3 a) { return nrm(a.x, 0.0, a.z); }
vec3 c_Im(vec3 a) { return nrm(a.y, 0.0, a.z); }
vec3 c_abs(vec3 a) { return nrm(sqrt(a.x * a.x + a.y * a.y), 0.0, a.z); }
vec3 c_arg(vec3 a) { return nrm(angle(a.y, a.x), 0.0, 0.0); }
vec3 c_sinPi(vec3 a) {
  float x = up(a.x, a.z);
  float n = floor(x + 0.5);
  vec3 s = c_sin(nrm(PI * (x - n), PI * up(a.y, a.z), 0.0));
  return (n - 2.0 * floor(n / 2.0)) > 0.5 ? c_neg(s) : s;
}
vec3 c_gammaRight(vec3 a) {
  float x = up(a.x, a.z) - 1.0;
  float y = up(a.y, a.z);
  float re = ${f(LANCZOS[0])};
  float im = 0.0;
  float d = 0.0;
${LANCZOS.slice(1)
  .map((c, i) => `  d = ${f(c)} / ((x + ${f(i + 1)}) * (x + ${f(i + 1)}) + y * y); re += d * (x + ${f(i + 1)}); im -= d * y;`)
  .join('\n')}
  vec3 t = nrm(x + ${f(LANCZOS_G + 0.5)}, y, 0.0);
  vec3 main = c_sub(c_mul(nrm(x + 0.5, y, 0.0), c_log(t)), t);
  return c_mul(nrm(${f(Math.sqrt(2 * Math.PI))} * re, ${f(Math.sqrt(2 * Math.PI))} * im, 0.0), c_exp(main));
}
vec3 c_gamma(vec3 a) {
  if (up(a.x, a.z) >= 0.5) { return c_gammaRight(a); }
  return c_div(vec3(PI, 0.0, 0.0), c_mul(c_sinPi(a), c_gammaRight(c_sub(c_one(), a))));
}
vec3 c_psiRight(vec3 a) {
  vec3 w = a;
  vec3 shift = vec3(0.0, 0.0, 0.0);
  for (int j = 0; j < 8; j++) {
    if (up(w.x, w.z) < 6.0) { shift = c_add(shift, c_div(c_one(), w)); w = c_add(w, c_one()); }
  }
  vec3 u = c_div(c_one(), c_mul(w, w));
  vec3 s = c_add(nrm(${f(-1 / 120)}, 0.0, 0.0), c_mul(u, nrm(${f(1 / 252)}, 0.0, 0.0)));
  s = c_mul(u, c_add(nrm(${f(1 / 12)}, 0.0, 0.0), c_mul(u, s)));
  return c_sub(c_sub(c_sub(c_log(w), c_div(vec3(1.0, 0.0, -1.0), w)), s), shift);
}
vec3 c_psi(vec3 a) {
  if (up(a.x, a.z) >= 0.5) { return c_psiRight(a); }
  vec3 cot = c_div(c_sinPi(c_add(a, vec3(1.0, 0.0, -1.0))), c_sinPi(a));
  return c_sub(c_psiRight(c_sub(c_one(), a)), c_mul(vec3(PI, 0.0, 0.0), cot));
}
`;

/** Shader names of the one-argument steps. */
const NAMES: Record<(typeof UNARY)[number], string> = {
  neg: 'c_neg', exp: 'c_exp', log: 'c_log', sqrt: 'c_sqrt', sin: 'c_sin', cos: 'c_cos', tan: 'c_tan', sinh: 'c_sinh', cosh: 'c_cosh', tanh: 'c_tanh',
  asin: 'c_asin', acos: 'c_acos', atan: 'c_atan', conj: 'c_conj', Re: 'c_Re', Im: 'c_Im', abs: 'c_abs', arg: 'c_arg', gamma: 'c_gamma', psi: 'c_psi',
};

function constant({ re, im }: Complex): string {
  if (Number.isNaN(re) || Number.isNaN(im)) return 'vec3(1.0, 0.0, BAD)';
  const m = Math.max(Math.abs(re), Math.abs(im));
  if (m === 0) return 'vec3(0.0, 0.0, 0.0)';
  if (!Number.isFinite(m)) return 'vec3(1.0, 0.0, 1.0e6)';
  const e = Math.floor(Math.log2(m));
  return `vec3(${f(re / 2 ** e)}, ${f(im / 2 ** e)}, ${f(e)})`;
}

/** `vec3 f_eval(vec3 z)` for a program; its parameters come from `uniform vec2 u_param[…]`. */
export function programGlsl(p: Program): string {
  const lines = p.steps.map((s, i) => {
    let rhs: string;
    if (s.op === 'z') rhs = 'z';
    else if (s.op === 'const') rhs = constant(s.value);
    else if (s.op === 'param') rhs = `nrm(u_param[${s.index}].x, u_param[${s.index}].y, 0.0)`;
    else if ('b' in s) rhs = `c_${s.op}(r${s.a}, r${s.b})`;
    else rhs = `${NAMES[s.op]}(r${s.a})`;
    return `  vec3 r${i} = ${rhs};`;
  });
  return `vec3 f_eval(vec3 z) {\n${lines.join('\n')}\n  return r${p.steps.length - 1};\n}\n`;
}
