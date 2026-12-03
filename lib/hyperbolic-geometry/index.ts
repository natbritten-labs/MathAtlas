/**
 * Hyperbolic Geometry Library
 *
 * Provides mathematical computations for:
 * - Points and vectors in multiple models (Poincare, half-plane, Klein, hyperboloid)
 * - Model conversions and coordinate transforms
 * - Hyperbolic metric and distance computations
 * - Geodesic computation in each model
 * - Mobius transformations and isometries
 * - Regular hyperbolic tiling generation
 * - Visualization helpers (color mapping, mesh generation)
 */
export * from './types';
export * from './models';
export * from './metrics';
export * from './geodesics';
export * from './transformations';
export * from './tessellations';
export * from './visualization';
