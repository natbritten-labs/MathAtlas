import { Complex, add, multiply, subtract } from './arithmetic';

/**
 * Interpolate along a path of complex points
 * @param path Array of complex points defining the path
 * @param t Parameter in [0, 1], where 0 is start and 1 is end
 * @returns Complex number at parameter t along the path
 */
function interpolatePath(path: Complex[], t: number): Complex {
  if (path.length === 0) return { re: 0, im: 0 };
  if (path.length === 1) return path[0];

  // Clamp t to [0, 1]
  t = Math.max(0, Math.min(1, t));

  // Find which segment we're on
  const totalSegments = path.length - 1;
  const segmentIndex = Math.floor(t * totalSegments);
  const localT = (t * totalSegments) - segmentIndex;

  // Handle edge case where t = 1
  if (segmentIndex >= totalSegments) {
    return path[path.length - 1];
  }

  // Linear interpolation between path[segmentIndex] and path[segmentIndex + 1]
  const p0 = path[segmentIndex];
  const p1 = path[segmentIndex + 1];

  return {
    re: p0.re + localT * (p1.re - p0.re),
    im: p0.im + localT * (p1.im - p0.im),
  };
}

/**
 * Compute derivative dz/dt at parameter t along path (numerical)
 * @param path Array of complex points
 * @param t Parameter in [0, 1]
 * @param h Step size for numerical derivative
 * @returns dz/dt at parameter t
 */
function pathDerivative(path: Complex[], t: number, h: number = 1e-4): Complex {
  const z1 = interpolatePath(path, t - h);
  const z2 = interpolatePath(path, t + h);

  return {
    re: (z2.re - z1.re) / (2 * h),
    im: (z2.im - z1.im) / (2 * h),
  };
}

/**
 * Integrate f(z) along a path using the trapezoidal rule
 * ∫_path f(z) dz ≈ Σ f(z(t)) · (dz/dt) · dt
 *
 * @param fn Complex function to integrate
 * @param path Array of complex points defining the path
 * @param numSegments Number of integration segments (default 1000)
 * @returns Complex integral value
 */
export function integrateAlongPath(
  fn: (z: Complex) => Complex,
  path: Complex[],
  numSegments: number = 1000
): Complex {
  if (path.length < 2) {
    return { re: 0, im: 0 };
  }

  let result: Complex = { re: 0, im: 0 };
  const dt = 1 / numSegments;

  // Trapezoidal rule: sum over all segments
  for (let i = 0; i < numSegments; i++) {
    const t = i / numSegments;

    // Get z(t) and dz/dt
    const z = interpolatePath(path, t);
    const dzdt = pathDerivative(path, t);

    // Evaluate f(z)
    let fz: Complex;
    try {
      fz = fn(z);
    } catch {
      // If function evaluation fails, skip this point
      continue;
    }

    // Integrand = f(z) · dz/dt
    const integrand = multiply(fz, dzdt);

    // Add to result
    result = add(result, integrand);
  }

  // Multiply by dt
  result = multiply(result, { re: dt, im: 0 });

  return result;
}

/**
 * Create a circular contour centered at center with given radius
 * @param center Center of circle
 * @param radius Radius of circle
 * @param numPoints Number of points to sample (default 100)
 * @param counterclockwise Direction (default true)
 * @returns Array of complex points forming a circle
 */
export function createCircularContour(
  center: Complex,
  radius: number,
  numPoints: number = 100,
  counterclockwise: boolean = true
): Complex[] {
  const points: Complex[] = [];
  const direction = counterclockwise ? 1 : -1;

  for (let i = 0; i <= numPoints; i++) {
    const theta = direction * (2 * Math.PI * i) / numPoints;
    points.push({
      re: center.re + radius * Math.cos(theta),
      im: center.im + radius * Math.sin(theta),
    });
  }

  return points;
}

/**
 * Create a rectangular contour
 * @param xMin Left edge
 * @param xMax Right edge
 * @param yMin Bottom edge
 * @param yMax Top edge
 * @param pointsPerSide Number of points per side (default 25)
 * @param counterclockwise Direction (default true)
 * @returns Array of complex points forming a rectangle
 */
export function createRectangularContour(
  xMin: number,
  xMax: number,
  yMin: number,
  yMax: number,
  pointsPerSide: number = 25,
  counterclockwise: boolean = true
): Complex[] {
  const points: Complex[] = [];

  if (counterclockwise) {
    // Bottom: left to right
    for (let i = 0; i <= pointsPerSide; i++) {
      const t = i / pointsPerSide;
      points.push({ re: xMin + t * (xMax - xMin), im: yMin });
    }
    // Right: bottom to top
    for (let i = 1; i <= pointsPerSide; i++) {
      const t = i / pointsPerSide;
      points.push({ re: xMax, im: yMin + t * (yMax - yMin) });
    }
    // Top: right to left
    for (let i = 1; i <= pointsPerSide; i++) {
      const t = i / pointsPerSide;
      points.push({ re: xMax - t * (xMax - xMin), im: yMax });
    }
    // Left: top to bottom
    for (let i = 1; i < pointsPerSide; i++) {
      const t = i / pointsPerSide;
      points.push({ re: xMin, im: yMax - t * (yMax - yMin) });
    }
  } else {
    // Clockwise (reverse of above)
    // Bottom: right to left
    for (let i = 0; i <= pointsPerSide; i++) {
      const t = i / pointsPerSide;
      points.push({ re: xMax - t * (xMax - xMin), im: yMin });
    }
    // Left: bottom to top
    for (let i = 1; i <= pointsPerSide; i++) {
      const t = i / pointsPerSide;
      points.push({ re: xMin, im: yMin + t * (yMax - yMin) });
    }
    // Top: left to right
    for (let i = 1; i <= pointsPerSide; i++) {
      const t = i / pointsPerSide;
      points.push({ re: xMin + t * (xMax - xMin), im: yMax });
    }
    // Right: top to bottom
    for (let i = 1; i < pointsPerSide; i++) {
      const t = i / pointsPerSide;
      points.push({ re: xMax, im: yMax - t * (yMax - yMin) });
    }
  }

  return points;
}

/**
 * Check if a point is inside a closed contour (winding number test)
 * @param point Point to test
 * @param contour Closed contour (path)
 * @returns True if point is inside contour
 */
export function isPointInsideContour(point: Complex, contour: Complex[]): boolean {
  if (contour.length < 3) return false;

  // Compute winding number
  let windingNumber = 0;

  for (let i = 0; i < contour.length - 1; i++) {
    const p1 = contour[i];
    const p2 = contour[i + 1];

    // Translate so point is at origin
    const v1 = subtract(p1, point);
    const v2 = subtract(p2, point);

    // Compute angle change
    const angle1 = Math.atan2(v1.im, v1.re);
    const angle2 = Math.atan2(v2.im, v2.re);

    let dAngle = angle2 - angle1;

    // Normalize to [-π, π]
    while (dAngle > Math.PI) dAngle -= 2 * Math.PI;
    while (dAngle < -Math.PI) dAngle += 2 * Math.PI;

    windingNumber += dAngle;
  }

  // Winding number in units of 2π
  const w = Math.round(windingNumber / (2 * Math.PI));

  return w !== 0;
}
