/**
 * Curvature computations for surfaces
 * Fundamental forms, Gaussian curvature, mean curvature, principal curvatures
 */

import { Vec2, ParametricSurface, FirstFundamentalForm, FundamentalForms, ChristoffelSymbols, vec3 } from './types';
import { partialU, partialV, partialUU, partialVV, partialUV } from './surfaces';

const EPSILON = 1e-8;

/**
 * Compute the first fundamental form coefficients (metric tensor)
 * E = <Su, Su>, F = <Su, Sv>, G = <Sv, Sv>
 */
export function computeFirstFundamentalForm(
  surface: ParametricSurface,
  u: number,
  v: number
): FirstFundamentalForm {
  const Su = partialU(surface, u, v);
  const Sv = partialV(surface, u, v);

  return {
    E: vec3.dot(Su, Su),
    F: vec3.dot(Su, Sv),
    G: vec3.dot(Sv, Sv),
  };
}

/**
 * Compute both fundamental forms at once (more efficient)
 */
export function computeFundamentalForms(
  surface: ParametricSurface,
  u: number,
  v: number
): FundamentalForms {
  const Su = partialU(surface, u, v);
  const Sv = partialV(surface, u, v);
  const normal = vec3.normalize(vec3.cross(Su, Sv));

  const Suu = partialUU(surface, u, v);
  const Suv = partialUV(surface, u, v);
  const Svv = partialVV(surface, u, v);

  return {
    first: {
      E: vec3.dot(Su, Su),
      F: vec3.dot(Su, Sv),
      G: vec3.dot(Sv, Sv),
    },
    second: {
      L: vec3.dot(Suu, normal),
      M: vec3.dot(Suv, normal),
      N: vec3.dot(Svv, normal),
    },
    normal,
    Su,
    Sv,
  };
}

/**
 * Compute Gaussian curvature K from fundamental forms
 * K = (LN - M²) / (EG - F²)
 */
export function gaussianCurvature(forms: FundamentalForms): number {
  const { E, F, G } = forms.first;
  const { L, M, N } = forms.second;

  const denom = E * G - F * F;
  if (Math.abs(denom) < EPSILON) return 0;

  return (L * N - M * M) / denom;
}

/**
 * Compute mean curvature H from fundamental forms
 * H = (EN + GL - 2FM) / (2(EG - F²))
 */
export function meanCurvature(forms: FundamentalForms): number {
  const { E, F, G } = forms.first;
  const { L, M, N } = forms.second;

  const denom = E * G - F * F;
  if (Math.abs(denom) < EPSILON) return 0;

  return (E * N + G * L - 2 * F * M) / (2 * denom);
}

/**
 * Compute principal curvatures k1 and k2
 * They are the eigenvalues of the shape operator
 * k1, k2 = H ± √(H² - K)
 */
export function principalCurvatures(forms: FundamentalForms): [number, number] {
  const K = gaussianCurvature(forms);
  const H = meanCurvature(forms);

  const discriminant = H * H - K;
  if (discriminant < 0) {
    // Should not happen for real surfaces, but handle numerical errors
    return [H, H];
  }

  const sqrtDisc = Math.sqrt(discriminant);
  return [H + sqrtDisc, H - sqrtDisc];
}

/**
 * Compute principal directions (eigenvectors of shape operator)
 * Returns directions in parameter space (u, v)
 */
export function principalDirections(forms: FundamentalForms): [Vec2, Vec2] {
  const { E, F, G } = forms.first;
  const { L, M, N } = forms.second;

  // Shape operator matrix in {Su, Sv} basis:
  // S = (first form)^(-1) * (second form)
  // We need eigenvectors of S

  const det = E * G - F * F;
  if (Math.abs(det) < EPSILON) {
    return [{ u: 1, v: 0 }, { u: 0, v: 1 }];
  }

  // Inverse of first form
  const invE = G / det;
  const invF = -F / det;
  const invG = E / det;

  // Shape operator S = [a, b; c, d]
  const a = invE * L + invF * M;
  const b = invE * M + invF * N;
  const c = invF * L + invG * M;
  const d = invF * M + invG * N;

  // Eigenvalue equation: det(S - λI) = 0
  // λ² - (a+d)λ + (ad - bc) = 0
  const trace = a + d;
  const detS = a * d - b * c;
  const discriminant = trace * trace - 4 * detS;

  if (discriminant < EPSILON) {
    // Umbilic point - any direction is principal
    return [{ u: 1, v: 0 }, { u: 0, v: 1 }];
  }

  const sqrtDisc = Math.sqrt(Math.max(0, discriminant));
  const lambda1 = (trace + sqrtDisc) / 2;
  const lambda2 = (trace - sqrtDisc) / 2;

  // Eigenvectors
  const getEigenvector = (lambda: number): Vec2 => {
    // (S - λI)v = 0
    // We need to solve: (a - λ)x + by = 0, cx + (d - λ)y = 0
    const m11 = a - lambda;
    const m12 = b;

    if (Math.abs(m12) > Math.abs(m11)) {
      return { u: -m12, v: m11 };
    } else if (Math.abs(m11) > EPSILON) {
      return { u: m12, v: -m11 };
    } else {
      return { u: 1, v: 0 };
    }
  };

  const dir1 = getEigenvector(lambda1);
  const dir2 = getEigenvector(lambda2);

  // Normalize
  const len1 = Math.sqrt(dir1.u * dir1.u + dir1.v * dir1.v);
  const len2 = Math.sqrt(dir2.u * dir2.u + dir2.v * dir2.v);

  return [
    { u: dir1.u / len1, v: dir1.v / len1 },
    { u: dir2.u / len2, v: dir2.v / len2 },
  ];
}

/**
 * Compute Christoffel symbols Γ^k_ij
 * Used for geodesic equations and parallel transport
 */
export function computeChristoffelSymbols(
  surface: ParametricSurface,
  u: number,
  v: number
): ChristoffelSymbols {
  const h = 1e-5;

  // First fundamental form and its derivatives
  const ff = computeFirstFundamentalForm(surface, u, v);
  const ffU = computeFirstFundamentalForm(surface, u + h, v);
  const ffUm = computeFirstFundamentalForm(surface, u - h, v);
  const ffV = computeFirstFundamentalForm(surface, u, v + h);
  const ffVm = computeFirstFundamentalForm(surface, u, v - h);

  // Derivatives of E, F, G
  const Eu = (ffU.E - ffUm.E) / (2 * h);
  const Ev = (ffV.E - ffVm.E) / (2 * h);
  const Fu = (ffU.F - ffUm.F) / (2 * h);
  const Fv = (ffV.F - ffVm.F) / (2 * h);
  const Gu = (ffU.G - ffUm.G) / (2 * h);
  const Gv = (ffV.G - ffVm.G) / (2 * h);

  const { E, F, G } = ff;
  const det = E * G - F * F;

  if (Math.abs(det) < EPSILON) {
    return { G111: 0, G112: 0, G122: 0, G211: 0, G212: 0, G222: 0 };
  }

  // Christoffel symbols of the first kind
  const c111 = 0.5 * Eu;
  const c112 = 0.5 * Ev;
  const c122 = Fv - 0.5 * Gu;
  const c211 = Fu - 0.5 * Ev;
  const c212 = 0.5 * Gu;
  const c222 = 0.5 * Gv;

  // Raise index using inverse metric
  const invDet = 1 / det;

  return {
    G111: invDet * (G * c111 - F * c211),
    G112: invDet * (G * c112 - F * c212),
    G122: invDet * (G * c122 - F * c222),
    G211: invDet * (E * c211 - F * c111),
    G212: invDet * (E * c212 - F * c112),
    G222: invDet * (E * c222 - F * c122),
  };
}

/**
 * Compute normal curvature in a given direction
 * k_n(θ) = k1 cos²θ + k2 sin²θ (Euler's formula)
 */
export function normalCurvature(
  forms: FundamentalForms,
  direction: Vec2
): number {
  const { E, F, G } = forms.first;
  const { L, M, N } = forms.second;

  const du = direction.u;
  const dv = direction.v;

  // Normalize the direction using the metric
  const normSq = E * du * du + 2 * F * du * dv + G * dv * dv;
  if (normSq < EPSILON) return 0;

  // Normal curvature = II(v,v) / I(v,v)
  const II = L * du * du + 2 * M * du * dv + N * dv * dv;

  return II / normSq;
}

/**
 * Check if a point is an umbilic point (k1 ≈ k2)
 */
export function isUmbilicPoint(forms: FundamentalForms, tolerance: number = 1e-4): boolean {
  const [k1, k2] = principalCurvatures(forms);
  return Math.abs(k1 - k2) < tolerance;
}

