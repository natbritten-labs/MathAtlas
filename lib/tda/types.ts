/**
 * Core Type Definitions for Topological Data Analysis
 *
 * These types define the fundamental data structures used throughout
 * the TDA module for point clouds, simplicial complexes, filtrations,
 * and persistent homology computations.
 */

// ============================================================================
// Point Cloud Types
// ============================================================================

/**
 * A 2D point in Euclidean space
 */
export interface Point2D {
  x: number;
  y: number;
}

/**
 * A 3D point in Euclidean space
 */
export interface Point3D {
  x: number;
  y: number;
  z: number;
}

/**
 * Generic point type (2D or 3D)
 */
type Point = Point2D | Point3D;

/**
 * A collection of points representing data to be analyzed
 */
export interface PointCloud<T extends Point = Point> {
  points: T[];
  labels?: string[];
  dimension: 2 | 3;
}

// ============================================================================
// Simplicial Complex Types
// ============================================================================

/**
 * A simplex is the n-dimensional analog of a triangle
 * - 0-simplex: vertex (point)
 * - 1-simplex: edge (line segment)
 * - 2-simplex: triangle
 * - 3-simplex: tetrahedron
 */
export interface Simplex {
  /** Indices into the point cloud array, always sorted ascending */
  vertices: number[];
  /** Dimension of the simplex (0 = vertex, 1 = edge, 2 = triangle, etc.) */
  dimension: number;
  /** Unique identifier string (e.g., "0,1,2" for a triangle) */
  id: string;
  /** Optional filtration value at which this simplex appears */
  filtrationValue?: number;
}

/**
 * A simplicial complex is a collection of simplices
 * satisfying closure under taking faces
 */
export interface SimplicialComplex {
  /** All simplices in the complex, organized by dimension */
  simplices: Simplex[];
  /** Maximum dimension of any simplex in the complex */
  maxDimension: number;
  /** Number of vertices (0-simplices) */
  numVertices: number;
}

// ============================================================================
// Filtration Types
// ============================================================================

/**
 * A filtration is a sequence of nested simplicial complexes
 * indexed by a real parameter (typically distance/radius)
 */
export interface Filtration {
  /** The full simplicial complex */
  complex: SimplicialComplex;
  /** Map from simplex id to its filtration value */
  values: Map<string, number>;
  /** Simplices ordered by their filtration value (birth time) */
  sequence: string[];
  /** Maximum filtration value */
  maxValue: number;
}

// ============================================================================
// Persistence Types
// ============================================================================

/**
 * A persistence pair records the birth and death of a topological feature
 */
export interface PersistencePair {
  /** Filtration value at which the feature appears */
  birth: number;
  /** Filtration value at which the feature disappears (Infinity if essential) */
  death: number;
  /** Dimension of the feature (0 = component, 1 = loop, 2 = void) */
  dimension: number;
  /** ID of the simplex that creates the feature */
  birthSimplex: string;
  /** ID of the simplex that destroys the feature (null if essential) */
  deathSimplex: string | null;
  /** Persistence = death - birth */
  persistence: number;
}

/**
 * Result of computing persistent homology
 */
export interface PersistenceResult {
  /** All birth-death pairs */
  pairs: PersistencePair[];
  /** Betti numbers at the final filtration value */
  bettiNumbers: number[];
  /** Maximum filtration value */
  maxFiltration: number;
  /** Number of essential features per dimension (never die) */
  essentialCounts: number[];
}

/**
 * Intermediate state during matrix reduction (for visualization)
 */
export interface ReductionStep {
  /** Current column being processed */
  column: number;
  /** Type of operation performed */
  operation: 'reduce' | 'pivot' | 'zero' | 'skip';
  /** Column added (if reduce operation) */
  addedColumn?: number;
  /** Current pivot positions */
  pivots: Map<number, number>;
  /** Description of what happened */
  description: string;
}

// ============================================================================
// Boundary Matrix Types
// ============================================================================

/**
 * Sparse representation of a boundary matrix column
 * Uses mod 2 arithmetic, so we only track which rows have a 1
 */
export type SparseColumn = Set<number>;

/**
 * Boundary matrix representation for persistent homology
 * Columns are indexed by simplex order in the filtration
 */
export interface BoundaryMatrix {
  /** Number of rows */
  rows: number;
  /** Number of columns */
  cols: number;
  /** Sparse column representation: column index -> set of row indices */
  columns: Map<number, SparseColumn>;
  /** Map from simplex id to column index */
  simplexToCol: Map<string, number>;
  /** Map from column index to simplex id */
  colToSimplex: Map<number, string>;
}
