/**
 * Change of variables. A map T(u, v) = (x, y) carries a small cell
 * [u, u + Δu] × [v, v + Δv] to a curved quadrilateral whose area is close to
 * |det J| Δu Δv, J the Jacobian matrix of partial derivatives. In space the
 * spherical box has volume ≈ ρ² sin φ Δρ Δφ Δθ and the cylindrical box
 * r Δr Δθ Δz; here are their exact volumes for comparison.
 */

export type Map2 = (u: number, v: number) => [number, number];

/** The Jacobian matrix [[x_u, x_v], [y_u, y_v]] by central differences. */
export function numericJacobian(T: Map2, u: number, v: number, h = 1e-5): [[number, number], [number, number]] {
  const [xu1, yu1] = T(u + h, v);
  const [xu0, yu0] = T(u - h, v);
  const [xv1, yv1] = T(u, v + h);
  const [xv0, yv0] = T(u, v - h);
  return [
    [(xu1 - xu0) / (2 * h), (xv1 - xv0) / (2 * h)],
    [(yu1 - yu0) / (2 * h), (yv1 - yv0) / (2 * h)],
  ];
}

/**
 * The boundary of the image of the cell [u0, u0 + du] × [v0, v0 + dv],
 * traversed in the image of the counterclockwise direction, `perEdge` points
 * per side (the closing point is not repeated).
 */
export function cellImage(T: Map2, u0: number, v0: number, du: number, dv: number, perEdge = 24): [number, number][] {
  const pts: [number, number][] = [];
  for (let i = 0; i < perEdge; i++) pts.push(T(u0 + (du * i) / perEdge, v0));
  for (let i = 0; i < perEdge; i++) pts.push(T(u0 + du, v0 + (dv * i) / perEdge));
  for (let i = 0; i < perEdge; i++) pts.push(T(u0 + du - (du * i) / perEdge, v0 + dv));
  for (let i = 0; i < perEdge; i++) pts.push(T(u0, v0 + dv - (dv * i) / perEdge));
  return pts;
}

/** The signed area of a closed polygon (shoelace): positive when it runs counterclockwise. */
export function signedArea(pts: readonly (readonly [number, number])[]): number {
  let s = 0;
  for (let i = 0; i < pts.length; i++) {
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[(i + 1) % pts.length];
    s += x0 * y1 - x1 * y0;
  }
  return s / 2;
}

/**
 * The signed area of the image of a cell. Positive if T keeps orientation,
 * negative if it flips it. Exact up to the polygonal approximation of the
 * curved sides (error O(1/perEdge²)).
 */
export function cellImageArea(T: Map2, u0: number, v0: number, du: number, dv: number, perEdge = 24): number {
  return signedArea(cellImage(T, u0, v0, du, dv, perEdge));
}

// ---------------------------------------------------------------- coordinates in space

/** Spherical (ρ, θ, φ) with θ the azimuth in the xy-plane and φ the angle down from +z. */
export function spherical(rho: number, theta: number, phi: number): [number, number, number] {
  const s = Math.sin(phi);
  return [rho * s * Math.cos(theta), rho * s * Math.sin(theta), rho * Math.cos(phi)];
}

/** Cylindrical (r, θ, z). */
export function cylindrical(r: number, theta: number, z: number): [number, number, number] {
  return [r * Math.cos(theta), r * Math.sin(theta), z];
}

/** The exact volume of the spherical box [ρ, ρ+dρ] × [φ, φ+dφ] × [θ, θ+dθ]. */
export function sphericalBoxVolume(rho: number, dRho: number, phi: number, dPhi: number, dTheta: number): number {
  const r1 = rho + dRho;
  return ((r1 ** 3 - rho ** 3) / 3) * (Math.cos(phi) - Math.cos(phi + dPhi)) * dTheta;
}

/** The volume element ρ² sin φ dρ dφ dθ evaluated at the corner (ρ, φ). */
export function sphericalElement(rho: number, dRho: number, phi: number, dPhi: number, dTheta: number): number {
  return rho * rho * Math.sin(phi) * dRho * dPhi * dTheta;
}

/** The exact volume of the cylindrical box [r, r+dr] × [θ, θ+dθ] × [z, z+dz]. */
export function cylindricalBoxVolume(r: number, dr: number, dTheta: number, dz: number): number {
  return (((r + dr) ** 2 - r * r) / 2) * dTheta * dz;
}

/** The volume element r dr dθ dz at the corner r. */
export function cylindricalElement(r: number, dr: number, dTheta: number, dz: number): number {
  return r * dr * dTheta * dz;
}

/**
 * Build a ball of radius R from n spherical shells, each approximated by
 * surface area × thickness at its middle radius, 4πρ̄² Δρ. Returns the
 * running sums after each shell. The exact volume of the first k shells is
 * (4/3)π(kΔρ)³; the midpoint sum falls short of it by kπΔρ³/3.
 */
export function shellSums(R: number, n: number): number[] {
  const h = R / n;
  const sums: number[] = [];
  let s = 0;
  for (let k = 0; k < n; k++) {
    const m = (k + 0.5) * h;
    s += 4 * Math.PI * m * m * h;
    sums.push(s);
  }
  return sums;
}
