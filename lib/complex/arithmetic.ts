/**
 * Complex Number Arithmetic
 * Core operations for complex numbers
 */

export interface Complex {
  re: number;
  im: number;
}

/**
 * Create a complex number from polar coordinates
 */
export function fromPolar(r: number, theta: number): Complex {
  return {
    re: r * Math.cos(theta),
    im: r * Math.sin(theta),
  };
}

/**
 * Addition: z1 + z2
 */
export function add(z1: Complex, z2: Complex): Complex {
  return {
    re: z1.re + z2.re,
    im: z1.im + z2.im,
  };
}

/**
 * Subtraction: z1 - z2
 */
export function subtract(z1: Complex, z2: Complex): Complex {
  return {
    re: z1.re - z2.re,
    im: z1.im - z2.im,
  };
}

/**
 * Multiplication: z1 * z2
 */
export function multiply(z1: Complex, z2: Complex): Complex {
  return {
    re: z1.re * z2.re - z1.im * z2.im,
    im: z1.re * z2.im + z1.im * z2.re,
  };
}

/**
 * Division: z1 / z2
 */
export function divide(z1: Complex, z2: Complex): Complex {
  const denominator = z2.re * z2.re + z2.im * z2.im;
  if (denominator === 0) {
    return { re: Infinity, im: Infinity };
  }
  return {
    re: (z1.re * z2.re + z1.im * z2.im) / denominator,
    im: (z1.im * z2.re - z1.re * z2.im) / denominator,
  };
}

/**
 * Complex conjugate: z̄
 */
export function conjugate(z: Complex): Complex {
  return {
    re: z.re,
    im: -z.im,
  };
}

/**
 * Modulus (absolute value): |z|
 */
export function modulus(z: Complex): number {
  return Math.sqrt(z.re * z.re + z.im * z.im);
}

/**
 * Argument (phase angle): arg(z)
 * Returns value in [-π, π]
 */
export function arg(z: Complex): number {
  return Math.atan2(z.im, z.re);
}

/**
 * Square: z²
 */
function square(z: Complex): Complex {
  return multiply(z, z);
}

/**
 * Power: z^n (integer n)
 */
export function power(z: Complex, n: number): Complex {
  if (n === 0) return { re: 1, im: 0 };
  if (n === 1) return z;
  if (n === 2) return square(z);

  // Use polar form for integer powers
  const r = modulus(z);
  const theta = arg(z);
  return fromPolar(Math.pow(r, n), n * theta);
}

/**
 * Exponential: e^z = e^x * (cos(y) + i*sin(y))
 */
export function exp(z: Complex): Complex {
  const expReal = Math.exp(z.re);
  return {
    re: expReal * Math.cos(z.im),
    im: expReal * Math.sin(z.im),
  };
}

/**
 * Natural logarithm: log(z) = log|z| + i*arg(z)
 * Principal branch (imaginary part in (-π, π])
 */
export function log(z: Complex): Complex {
  return {
    re: Math.log(modulus(z)),
    im: arg(z),
  };
}

/**
 * Sine: sin(z) = (e^(iz) - e^(-iz)) / (2i)
 */
export function sin(z: Complex): Complex {
  // sin(z) = sin(x)cosh(y) + i*cos(x)sinh(y)
  const { re: x, im: y } = z;
  return {
    re: Math.sin(x) * Math.cosh(y),
    im: Math.cos(x) * Math.sinh(y),
  };
}

/**
 * Cosine: cos(z) = (e^(iz) + e^(-iz)) / 2
 */
export function cos(z: Complex): Complex {
  // cos(z) = cos(x)cosh(y) - i*sin(x)sinh(y)
  const { re: x, im: y } = z;
  return {
    re: Math.cos(x) * Math.cosh(y),
    im: -Math.sin(x) * Math.sinh(y),
  };
}

/**
 * Tangent: tan(z) = sin(z) / cos(z)
 */
export function tan(z: Complex): Complex {
  return divide(sin(z), cos(z));
}

/**
 * Square root: √z
 * Returns principal square root
 */
export function sqrt(z: Complex): Complex {
  const r = modulus(z);
  const theta = arg(z);
  return fromPolar(Math.sqrt(r), theta / 2);
}

/**
 * Check if complex number is zero
 */
function isZero(z: Complex, tolerance: number = 1e-10): boolean {
  return Math.abs(z.re) < tolerance && Math.abs(z.im) < tolerance;
}

/**
 * Check if complex number is real
 */
function isReal(z: Complex, tolerance: number = 1e-10): boolean {
  return Math.abs(z.im) < tolerance;
}

/**
 * Check if complex number is imaginary
 */
function isImaginary(z: Complex, tolerance: number = 1e-10): boolean {
  return Math.abs(z.re) < tolerance;
}

/**
 * Format complex number as string
 */
export function toString(z: Complex, precision: number = 4): string {
  const re = z.re.toFixed(precision);
  const im = Math.abs(z.im).toFixed(precision);

  if (isZero(z)) return '0';
  if (isReal(z)) return re;
  if (isImaginary(z)) {
    return z.im > 0 ? `${im}i` : `-${im}i`;
  }

  const sign = z.im >= 0 ? '+' : '-';
  return `${re} ${sign} ${im}i`;
}
