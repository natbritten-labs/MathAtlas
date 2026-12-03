/**
 * Surface Topology Utilities
 * Functions for working with topological surfaces
 */

/**
 * Represents a topological surface
 */
export interface Surface {
  name: string;
  genus: number;           // Number of "holes" or "handles"
  orientable: boolean;     // Can you consistently define "inside" and "outside"?
  boundaryComponents: number; // Number of boundary circles
  connected: boolean;      // Is the surface in one piece?
}

/**
 * Famous surfaces
 */
const FAMOUS_SURFACES = {
  sphere: {
    name: 'Sphere',
    genus: 0,
    orientable: true,
    boundaryComponents: 0,
    connected: true,
    description: 'The simplest closed surface - like a ball',
    examples: ['Basketball', 'Earth', 'Bubble'],
  },
  torus: {
    name: 'Torus',
    genus: 1,
    orientable: true,
    boundaryComponents: 0,
    connected: true,
    description: 'A surface with one hole - like a donut or coffee cup',
    examples: ['Donut', 'Coffee cup', 'Inner tube'],
  },
  doubleTorus: {
    name: 'Double Torus',
    genus: 2,
    orientable: true,
    boundaryComponents: 0,
    connected: true,
    description: 'A surface with two holes - like a pretzel',
    examples: ['Pretzel', 'Figure-8 surface'],
  },
  kleinBottle: {
    name: 'Klein Bottle',
    genus: 2, // Non-orientable genus = number of cross-caps: RP² # RP², so χ = 2 - 2 = 0
    orientable: false,
    boundaryComponents: 0,
    connected: true,
    description: 'A non-orientable closed surface - cannot be embedded in 3D without self-intersection',
    examples: ['Klein bottle (requires 4D for true embedding)'],
  },
  mobiusStrip: {
    name: 'Möbius Strip',
    genus: 1, // Non-orientable genus = number of cross-caps, so χ = 2 - 1 - 1 = 0
    orientable: false,
    boundaryComponents: 1,
    connected: true,
    description: 'The simplest non-orientable surface with boundary',
    examples: ['Möbius strip', 'Twisted paper loop'],
  },
  disk: {
    name: 'Disk',
    genus: 0,
    orientable: true,
    boundaryComponents: 1,
    connected: true,
    description: 'The simplest surface with boundary',
    examples: ['Circular disk', 'Pancake'],
  },
  annulus: {
    name: 'Annulus',
    genus: 0,
    orientable: true,
    boundaryComponents: 2,
    connected: true,
    description: 'A disk with a hole - has two boundary circles',
    examples: ['Washer', 'Ring'],
  },
  projectivePlane: {
    name: 'Projective Plane',
    genus: 1, // Non-orientable genus = number of cross-caps, so χ = 2 - 1 = 1
    orientable: false,
    boundaryComponents: 0,
    connected: true,
    description: 'A non-orientable closed surface - like a sphere with opposite points identified',
    examples: ['RP² (Real projective plane)'],
  },
};

/**
 * Calculate the Euler characteristic of a surface
 * χ = V - E + F (vertices - edges + faces)
 *
 * For closed orientable surfaces: χ = 2 - 2g (g = genus)
 * For closed non-orientable surfaces: χ = 2 - k (k = number of cross-caps)
 */
export function eulerCharacteristic(surface: Surface): number {
  if (surface.boundaryComponents > 0) {
    // Surface with boundary - more complex formula
    if (surface.orientable) {
      return 2 - 2 * surface.genus - surface.boundaryComponents;
    } else {
      // Non-orientable with boundary
      return 2 - surface.genus - surface.boundaryComponents;
    }
  }

  // Closed surface (no boundary)
  if (surface.orientable) {
    return 2 - 2 * surface.genus;
  } else {
    // Non-orientable closed surface: χ = 2 - k where k is the number of
    // cross-caps (projective plane k = 1 → χ = 1, Klein bottle k = 2 → χ = 0)
    return 2 - surface.genus;
  }
}

/**
 * Get detailed info about a famous surface
 */
export function getFamousSurfaceInfo(name: keyof typeof FAMOUS_SURFACES) {
  return FAMOUS_SURFACES[name];
}
