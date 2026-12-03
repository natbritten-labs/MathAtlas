/**
 * Point Cloud Generators
 *
 * Functions to generate synthetic point clouds for TDA demonstrations.
 * Each generator creates points sampled from a known topological shape,
 * optionally with Gaussian noise added.
 */

import type { Point2D, Point3D, PointCloud } from '../types';
import { POINT_CLOUD_DEFAULTS } from '../constants';

// ============================================================================
// 2D Point Cloud Generators
// ============================================================================

/**
 * Generate points sampled uniformly from a circle with optional noise
 *
 * Expected topology: H_0 = 1 (one component), H_1 = 1 (one loop)
 */
export function generateCircle(
  n: number = POINT_CLOUD_DEFAULTS.circle.n,
  radius: number = POINT_CLOUD_DEFAULTS.circle.radius,
  noise: number = POINT_CLOUD_DEFAULTS.circle.noise
): PointCloud<Point2D> {
  const points: Point2D[] = [];

  for (let i = 0; i < n; i++) {
    const theta = (2 * Math.PI * i) / n;
    const r = radius + gaussianNoise() * noise * radius;
    points.push({
      x: r * Math.cos(theta),
      y: r * Math.sin(theta),
    });
  }

  return { points, dimension: 2 };
}

/**
 * Generate points in a figure-8 (lemniscate) pattern
 *
 * Expected topology: H_0 = 1, H_1 = 2 (two loops)
 */
export function generateFigure8(
  n: number = POINT_CLOUD_DEFAULTS.figure8.n,
  scale: number = POINT_CLOUD_DEFAULTS.figure8.scale,
  noise: number = POINT_CLOUD_DEFAULTS.figure8.noise
): PointCloud<Point2D> {
  const points: Point2D[] = [];

  for (let i = 0; i < n; i++) {
    const t = (2 * Math.PI * i) / n;
    // Lemniscate of Bernoulli parametrization
    const denom = 1 + Math.sin(t) * Math.sin(t);
    const x = (scale * Math.cos(t)) / denom + gaussianNoise() * noise * scale;
    const y =
      (scale * Math.sin(t) * Math.cos(t)) / denom +
      gaussianNoise() * noise * scale;
    points.push({ x, y });
  }

  return { points, dimension: 2 };
}

/**
 * Generate points in a spiral pattern
 *
 * Expected topology: H_0 = 1, H_1 = 0 (contractible)
 */
export function generateSpiral(
  n: number = POINT_CLOUD_DEFAULTS.spiral.n,
  turns: number = POINT_CLOUD_DEFAULTS.spiral.turns,
  noise: number = POINT_CLOUD_DEFAULTS.spiral.noise
): PointCloud<Point2D> {
  const points: Point2D[] = [];

  for (let i = 0; i < n; i++) {
    const t = i / n;
    const theta = turns * 2 * Math.PI * t;
    const r = 0.2 + t; // Radius grows from 0.2 to 1.2
    points.push({
      x: r * Math.cos(theta) + gaussianNoise() * noise,
      y: r * Math.sin(theta) + gaussianNoise() * noise,
    });
  }

  return { points, dimension: 2 };
}

/**
 * Generate k clusters of points (Gaussian blobs)
 *
 * Expected topology: H_0 = k (k components), H_1 = 0
 */
export function generateClusters(
  k: number = POINT_CLOUD_DEFAULTS.clusters.k,
  pointsPerCluster: number = POINT_CLOUD_DEFAULTS.clusters.n,
  spread: number = POINT_CLOUD_DEFAULTS.clusters.spread
): PointCloud<Point2D> {
  const points: Point2D[] = [];
  const labels: string[] = [];

  // Place cluster centers evenly spaced
  for (let c = 0; c < k; c++) {
    const angle = (2 * Math.PI * c) / k;
    const cx = Math.cos(angle);
    const cy = Math.sin(angle);

    for (let i = 0; i < pointsPerCluster; i++) {
      points.push({
        x: cx + gaussianNoise() * spread,
        y: cy + gaussianNoise() * spread,
      });
      labels.push(`Cluster ${c + 1}`);
    }
  }

  return { points, labels, dimension: 2 };
}

/**
 * Generate points in an annulus (ring shape)
 *
 * Expected topology: H_0 = 1, H_1 = 1
 */
export function generateAnnulus(
  n: number = POINT_CLOUD_DEFAULTS.annulus.n,
  innerRadius: number = POINT_CLOUD_DEFAULTS.annulus.innerRadius,
  outerRadius: number = POINT_CLOUD_DEFAULTS.annulus.outerRadius,
  noise: number = POINT_CLOUD_DEFAULTS.annulus.noise
): PointCloud<Point2D> {
  const points: Point2D[] = [];

  for (let i = 0; i < n; i++) {
    const theta = Math.random() * 2 * Math.PI;
    // Sample radius uniformly in the annulus
    const r =
      Math.sqrt(
        Math.random() * (outerRadius * outerRadius - innerRadius * innerRadius) +
          innerRadius * innerRadius
      ) +
      gaussianNoise() * noise;
    points.push({
      x: r * Math.cos(theta),
      y: r * Math.sin(theta),
    });
  }

  return { points, dimension: 2 };
}

// ============================================================================
// Utility Functions
// ============================================================================

/**
 * Generate Gaussian (normal) distributed random number
 * Uses Box-Muller transform
 */
function gaussianNoise(): number {
  const u1 = Math.random();
  const u2 = Math.random();
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

/**
 * Compute Euclidean distance between two points
 */
export function distance(p1: Point2D | Point3D, p2: Point2D | Point3D): number {
  const dx = p1.x - p2.x;
  const dy = p1.y - p2.y;

  if ('z' in p1 && 'z' in p2) {
    const dz = p1.z - p2.z;
    return Math.sqrt(dx * dx + dy * dy + dz * dz);
  }

  return Math.sqrt(dx * dx + dy * dy);
}

/**
 * Find the maximum pairwise distance in a point cloud
 */
export function maxPairwiseDistance(cloud: PointCloud): number {
  let maxDist = 0;
  const n = cloud.points.length;

  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const d = distance(cloud.points[i], cloud.points[j]);
      if (d > maxDist) maxDist = d;
    }
  }

  return maxDist;
}

/**
 * Normalize a point cloud to fit within [-1, 1] box
 */
export function normalizePointCloud<T extends Point2D | Point3D>(
  cloud: PointCloud<T>
): PointCloud<T> {
  if (cloud.points.length === 0) return cloud;

  // Find bounds
  let minX = Infinity,
    maxX = -Infinity;
  let minY = Infinity,
    maxY = -Infinity;
  let minZ = Infinity,
    maxZ = -Infinity;

  for (const p of cloud.points) {
    minX = Math.min(minX, p.x);
    maxX = Math.max(maxX, p.x);
    minY = Math.min(minY, p.y);
    maxY = Math.max(maxY, p.y);
    if ('z' in p) {
      minZ = Math.min(minZ, p.z);
      maxZ = Math.max(maxZ, p.z);
    }
  }

  // Find scale factor
  const rangeX = maxX - minX || 1;
  const rangeY = maxY - minY || 1;
  const rangeZ = maxZ - minZ || 1;
  const scale = 2 / Math.max(rangeX, rangeY, cloud.dimension === 3 ? rangeZ : 0);

  // Center and scale
  const centerX = (minX + maxX) / 2;
  const centerY = (minY + maxY) / 2;
  const centerZ = (minZ + maxZ) / 2;

  const normalizedPoints = cloud.points.map((p) => {
    const normalized: Point2D | Point3D = {
      x: (p.x - centerX) * scale,
      y: (p.y - centerY) * scale,
    };
    if ('z' in p) {
      (normalized as Point3D).z = (p.z - centerZ) * scale;
    }
    return normalized as T;
  });

  return {
    ...cloud,
    points: normalizedPoints,
  };
}
