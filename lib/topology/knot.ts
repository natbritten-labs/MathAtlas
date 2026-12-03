/**
 * Knot Theory Utilities
 * Core data structures and operations for representing and manipulating knots
 */

import * as THREE from 'three';

/**
 * Parametric curve function for generating 3D knot coordinates
 */
type ParametricKnotFunction = (t: number) => THREE.Vector3;

/**
 * Famous knots with their parametric equations
 */
export const FAMOUS_KNOTS = {
  /**
   * Unknot (trivial knot) - just a circle
   */
  unknot: {
    name: 'Unknot',
    parametric: (t: number): THREE.Vector3 => {
      return new THREE.Vector3(
        2 * Math.cos(t),
        2 * Math.sin(t),
        0
      );
    },
    crossingNumber: 0,
    components: 1,
    description: 'The trivial knot - topologically equivalent to a circle',
  },

  /**
   * Trefoil knot (3_1 in knot table)
   * The simplest non-trivial knot
   */
  trefoil: {
    name: 'Trefoil Knot',
    parametric: (t: number): THREE.Vector3 => {
      return new THREE.Vector3(
        Math.sin(t) + 2 * Math.sin(2 * t),
        Math.cos(t) - 2 * Math.cos(2 * t),
        -Math.sin(3 * t)
      );
    },
    crossingNumber: 3,
    components: 1,
    tricolorable: true,
    description: 'The simplest non-trivial knot with 3 crossings',
  },

  /**
   * Figure-Eight knot (4_1 in knot table)
   */
  figureEight: {
    name: 'Figure-Eight Knot',
    parametric: (t: number): THREE.Vector3 => {
      return new THREE.Vector3(
        (2 + Math.cos(2 * t)) * Math.cos(3 * t),
        (2 + Math.cos(2 * t)) * Math.sin(3 * t),
        Math.sin(4 * t)
      );
    },
    crossingNumber: 4,
    components: 1,
    tricolorable: false,
    description: 'The unique knot with 4 crossings',
  },

  /**
   * Cinquefoil knot (5_1 in knot table)
   */
  cinquefoil: {
    name: 'Cinquefoil Knot',
    parametric: (t: number): THREE.Vector3 => {
      // (2,5) torus knot
      return new THREE.Vector3(
        Math.cos(2 * t) * (2 + Math.cos(5 * t)),
        Math.sin(2 * t) * (2 + Math.cos(5 * t)),
        Math.sin(5 * t)
      );
    },
    crossingNumber: 5,
    components: 1,
    tricolorable: false,
    description: 'A 5-crossing torus knot',
  },

  /**
   * Hopf link (2²_1)
   * The simplest non-trivial link
   */
  hopfLink: {
    name: 'Hopf Link',
    parametric: (t: number): THREE.Vector3 => {
      // This returns one component; need special handling for links
      const component = Math.floor(t / Math.PI) % 2;
      if (component === 0) {
        return new THREE.Vector3(
          2 * Math.cos(t),
          2 * Math.sin(t),
          0
        );
      } else {
        return new THREE.Vector3(
          2,
          2 * Math.cos(t - Math.PI),
          2 * Math.sin(t - Math.PI)
        );
      }
    },
    crossingNumber: 2,
    components: 2,
    linkingNumber: 1,
    description: 'Two linked circles - the simplest link',
  },
};

/**
 * Custom curve class for parametric knots
 */
class ParametricCurve extends THREE.Curve<THREE.Vector3> {
  constructor(private parametric: ParametricKnotFunction) {
    super();
  }

  getPoint(t: number): THREE.Vector3 {
    return this.parametric(t * Math.PI * 2);
  }
}

/**
 * Create a Three.js tube mesh from a knot
 */
export function createKnotMesh(
  parametric: ParametricKnotFunction,
  tubularSegments: number = 200,
  radius: number = 0.15,
  radialSegments: number = 8,
  color: number = 0x8b5cf6 // Purple
): THREE.Mesh {
  // Create a custom curve from the parametric function
  const curve = new ParametricCurve(parametric);

  // Create tube geometry
  const geometry = new THREE.TubeGeometry(
    curve,
    tubularSegments,
    radius,
    radialSegments,
    true // closed
  );

  // Create material with nice shading
  const material = new THREE.MeshStandardMaterial({
    color: color,
    roughness: 0.4,
    metalness: 0.6,
  });

  return new THREE.Mesh(geometry, material);
}

