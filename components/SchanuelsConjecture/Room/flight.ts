/**
 * The smoothest way from one view of a plane to another, which moves out, across and in at a steady apparent speed
 * (J. J. van Wijk and W. A. A. Nuij, 2003). Gives x, y and the size of the view for u from 0 to 1. A larger `rho` climbs higher.
 */
export function flightPath(from: readonly [number, number, number], to: readonly [number, number, number], rho: number): (u: number) => [number, number, number] {
  const [[x0, y0, w0], [x1, y1, w1]] = [from, to];
  const far = Math.hypot(x1 - x0, y1 - y0);
  if (far < 1e-9 * Math.max(w0, w1) || far < 1e-14) return (u) => [x1, y1, w0 * (w1 / w0) ** u];
  const k = rho * rho;
  const steep = (w: number, sign: number) => -Math.asinh((w1 * w1 - w0 * w0 + sign * k * k * far * far) / (2 * w * k * far));
  const [r0, r1] = [steep(w0, 1), steep(w1, -1)];
  return (u) => {
    const r = r0 + u * (r1 - r0);
    const along = (w0 / k / far) * (Math.cosh(r0) * Math.tanh(r) - Math.sinh(r0));
    return [x0 + along * (x1 - x0), y0 + along * (y1 - y0), (w0 * Math.cosh(r0)) / Math.cosh(r)];
  };
}
