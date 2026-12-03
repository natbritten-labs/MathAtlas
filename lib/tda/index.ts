/**
 * Topological Data Analysis Library
 *
 * Main entry point for TDA utilities.
 * Re-exports what the demo components consume; everything else stays internal
 * to the module and is imported from its own file.
 */

// ============================================================================
// Types
// ============================================================================

export type {
  // Point Cloud
  Point2D,
  PointCloud,
  // Simplicial Complex
  SimplicialComplex,
  // Persistence
  PersistencePair,
} from './types';

// ============================================================================
// Constants
// ============================================================================

export { DIMENSION_COLORS } from './constants';

// ============================================================================
// Point Cloud Generators
// ============================================================================

export {
  generateCircle,
  generateFigure8,
  generateSpiral,
  generateClusters,
  generateAnnulus,
  maxPairwiseDistance,
  normalizePointCloud,
} from './point-cloud/generators';

// ============================================================================
// Vietoris-Rips Complex
// ============================================================================

export { buildVietorisRips } from './complex/vietoris-rips';

// ============================================================================
// Filtration
// ============================================================================

export { buildFiltration } from './complex/filtration';

// ============================================================================
// Persistent Homology
// ============================================================================

export { computePersistentHomology } from './homology/persistent-homology';
