/**
 * Complex number operations for FFT
 */

export interface Complex {
  re: number;
  im: number;
}

export function complex(re: number, im: number = 0): Complex {
  return { re, im };
}

export function add(a: Complex, b: Complex): Complex {
  return { re: a.re + b.re, im: a.im + b.im };
}

export function subtract(a: Complex, b: Complex): Complex {
  return { re: a.re - b.re, im: a.im - b.im };
}

export function multiply(a: Complex, b: Complex): Complex {
  return {
    re: a.re * b.re - a.im * b.im,
    im: a.re * b.im + a.im * b.re,
  };
}

export function divide(a: Complex, b: Complex): Complex {
  const denom = b.re * b.re + b.im * b.im;
  return {
    re: (a.re * b.re + a.im * b.im) / denom,
    im: (a.im * b.re - a.re * b.im) / denom,
  };
}

export function conjugate(z: Complex): Complex {
  return { re: z.re, im: -z.im };
}

export function magnitude(z: Complex): number {
  return Math.sqrt(z.re * z.re + z.im * z.im);
}

export function phase(z: Complex): number {
  return Math.atan2(z.im, z.re);
}

export function fromPolar(r: number, theta: number): Complex {
  return { re: r * Math.cos(theta), im: r * Math.sin(theta) };
}

export function equals(a: Complex, b: Complex, epsilon: number = 1e-10): boolean {
  return Math.abs(a.re - b.re) < epsilon && Math.abs(a.im - b.im) < epsilon;
}

export function formatComplex(z: Complex, precision: number = 2): string {
  const re = z.re.toFixed(precision);
  const im = Math.abs(z.im).toFixed(precision);

  if (Math.abs(z.im) < 1e-10) {
    return re;
  }
  if (Math.abs(z.re) < 1e-10) {
    return z.im >= 0 ? `${im}i` : `-${im}i`;
  }
  return z.im >= 0 ? `${re} + ${im}i` : `${re} - ${im}i`;
}
