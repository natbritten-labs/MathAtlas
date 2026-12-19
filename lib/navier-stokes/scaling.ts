/**
 * Scaling, criticality and the a priori estimates behind the 2D theorem and the 3D gap.
 *
 * If u(x, t) solves Navier–Stokes in d dimensions then so does u_λ(x, t) = λ u(λx, λ²t). A
 * quantity is critical if it is unchanged by this rescaling, subcritical if it grows as λ → ∞
 * (zooming in makes it larger, so controlling it controls small scales), and supercritical if it
 * shrinks (it gives less and less information about small scales). Energy is critical in 2D and
 * supercritical in 3D, which is the whole difficulty in one line.
 */

export type NormKind = 'Lp' | 'Hs';

/**
 * The exponent e with ‖u_λ‖ = λᵉ ‖u‖ for the spatial norm at a fixed time:
 *   L^p(ℝᵈ): e = 1 − d/p;   Ḣ^s(ℝᵈ): e = 1 + s − d/2.
 * p = Infinity is allowed.
 */
export function normExponent(kind: NormKind, value: number, d: number): number {
  if (kind === 'Lp') return value === Infinity ? 1 : 1 - d / value;
  return 1 + value - d / 2;
}

export type Criticality = 'subcritical' | 'critical' | 'supercritical';

export function classify(exponent: number, tol = 1e-12): Criticality {
  if (Math.abs(exponent) <= tol) return 'critical';
  return exponent > 0 ? 'subcritical' : 'supercritical';
}

/** The critical L^p exponent p = d and Sobolev exponent s = d/2 − 1. */
export function criticalSpaces(d: number): { p: number; s: number } {
  return { p: d, s: d / 2 - 1 };
}

/**
 * Scaling of the quantities the energy method controls, for u_λ(x, t) = λu(λx, λ²t):
 * kinetic energy ½∫|u|² scales as λ^{2−d}; total dissipation ν∫∫|∇u|² as λ^{2−d}; enstrophy
 * ½∫|ω|² at a fixed time as λ^{4−d}.
 */
export function quantityExponents(d: number): { energy: number; dissipation: number; enstrophy: number } {
  return { energy: 2 - d, dissipation: 2 - d, enstrophy: 4 - d };
}

/**
 * The Reynolds number of a lump of fixed energy E squeezed into a region of size ℓ in d
 * dimensions: speed U ~ √(E/ℓᵈ), so Re = Uℓ/ν ~ √E ℓ^{1−d/2}/ν. In 2D it does not depend on ℓ; in
 * 3D it grows like ℓ^{−1/2} as the lump concentrates, so viscosity loses the competition at small
 * scales unless something other than energy stops the concentration.
 */
export function concentratedReynolds(energy: number, ell: number, nu: number, d: number): number {
  return (Math.sqrt(Math.max(0, energy)) * ell ** (1 - d / 2)) / nu;
}

/* ------------------------------------------------------------------------------------------------
 * Ladyzhenskaya's inequality, measured on concrete functions.
 * ---------------------------------------------------------------------------------------------- */

export type Shape = 'gaussian' | 'ring' | 'two-bumps';

/**
 * The integrals ∫f², ∫f⁴ and ∫|∇f|² of a bump of width w, computed by quadrature on a grid
 * covering [−L, L]ᵈ with L = 6w (and 3D only for modest grids). The shapes:
 * gaussian e^{−|x|²/w²}; ring e^{−(|x| − 2w)²/w²}; two-bumps, two Gaussians 3w apart.
 */
export function bumpIntegrals(shape: Shape, w: number, d: 2 | 3, points = d === 2 ? 160 : 48): { l2: number; l4: number; grad: number } {
  const L = 6 * w + (shape === 'ring' ? 2 * w : shape === 'two-bumps' ? 1.5 * w : 0);
  const h = (2 * L) / points;
  const centres = shape === 'two-bumps' ? [[-1.5 * w, 0, 0], [1.5 * w, 0, 0]] : [[0, 0, 0]];
  const value = (x: number, y: number, z: number): [number, number, number, number] => {
    // Returns f and its gradient.
    if (shape === 'ring') {
      const r = Math.hypot(x, y, z);
      const f = Math.exp(-((r - 2 * w) ** 2) / (w * w));
      const dfdr = (-2 * (r - 2 * w) * f) / (w * w);
      const s = r > 0 ? dfdr / r : 0;
      return [f, s * x, s * y, s * z];
    }
    let f = 0;
    let gx = 0;
    let gy = 0;
    let gz = 0;
    for (const [cx, cy, cz] of centres) {
      const dx = x - cx;
      const dy = y - cy;
      const dz = z - cz;
      const e = Math.exp(-(dx * dx + dy * dy + dz * dz) / (w * w));
      f += e;
      gx += (-2 * dx * e) / (w * w);
      gy += (-2 * dy * e) / (w * w);
      gz += (-2 * dz * e) / (w * w);
    }
    return [f, gx, gy, gz];
  };
  let l2 = 0;
  let l4 = 0;
  let grad = 0;
  const zs = d === 3 ? points : 1;
  for (let k = 0; k < zs; k++) {
    const z = d === 3 ? -L + (k + 0.5) * h : 0;
    for (let j = 0; j < points; j++) {
      const y = -L + (j + 0.5) * h;
      for (let i = 0; i < points; i++) {
        const x = -L + (i + 0.5) * h;
        const [f, gx, gy, gz] = value(x, y, z);
        const f2 = f * f;
        l2 += f2;
        l4 += f2 * f2;
        grad += gx * gx + gy * gy + (d === 3 ? gz * gz : 0);
      }
    }
  }
  const vol = h ** d;
  return { l2: l2 * vol, l4: l4 * vol, grad: grad * vol };
}

/**
 * The two ratios that Ladyzhenskaya's inequalities bound:
 *   2D form  ‖f‖₄⁴ / (‖f‖₂² ‖∇f‖₂²), bounded by a constant for every f in 2D;
 *   3D form  ‖f‖₄⁴ / (‖f‖₂ ‖∇f‖₂³), bounded by a constant for every f in 3D.
 * Applying the 2D form to 3D functions gives a ratio that grows without bound as f concentrates,
 * which is why the 2D argument breaks in 3D.
 */
export function ladyzhenskayaRatios(ints: { l2: number; l4: number; grad: number }): { form2: number; form3: number } {
  const l2n = Math.sqrt(ints.l2);
  const gn = Math.sqrt(ints.grad);
  return { form2: ints.l4 / (ints.l2 * ints.grad), form3: ints.l4 / (l2n * gn ** 3) };
}

/* ------------------------------------------------------------------------------------------------
 * The enstrophy estimates, in units where the constants are 1.
 * ---------------------------------------------------------------------------------------------- */

/**
 * The 3D enstrophy inequality dZ/dt ≤ c Z³/ν³ (Z = ‖∇u‖₂²), integrated: Z(t) ≤ Z₀ / √(1 − 2cZ₀²t/ν³).
 * It guarantees smoothness up to T = ν³/(2cZ₀²) and says nothing after.
 */
export function enstrophyBound(z0: number, nu: number, t: number, c = 1): number {
  const s = 1 - (2 * c * z0 * z0 * t) / nu ** 3;
  return s > 0 ? z0 / Math.sqrt(s) : Infinity;
}

export function guaranteedTime(z0: number, nu: number, c = 1): number {
  return nu ** 3 / (2 * c * z0 * z0);
}

/**
 * Leray's eventual regularity. With E₀ = ‖u₀‖₂², energy gives ∫₀^∞ ‖∇u‖₂² dt ≤ E₀/(2ν). The small-data
 * theorem gives a smooth solution for ever once ‖u(t)‖₂‖∇u(t)‖₂ < cν², which must happen at some
 * time before T* = E₀²/(2c²ν⁵): if not, ‖∇u‖₂² > c²ν⁴/E₀ on [0, T*] and the dissipation integral
 * would exceed E₀/(2ν). Returns T*.
 */
export function lerayEventualTime(e0: number, nu: number, c = 1): number {
  return (e0 * e0) / (2 * c * c * nu ** 5);
}

/** The small-data condition ‖u₀‖₂‖∇u₀‖₂ < cν² (with ‖u₀‖₂² = E₀ and ‖∇u₀‖₂² = Z₀). */
export function smallData(e0: number, z0: number, nu: number, c = 1): boolean {
  return Math.sqrt(e0 * z0) < c * nu * nu;
}
