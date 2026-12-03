/**
 * Configuration for Quantum Mechanics & Computing module pages
 */

interface QuantumPageInfo {
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  demoCount: number;
}

export const QUANTUM_PAGES: QuantumPageInfo[] = [
  {
    slug: 'wave-particle',
    title: 'Wave-Particle Duality',
    shortTitle: 'Wave-Particle',
    description: 'The double-slit experiment and the quantum nature of light and matter',
    demoCount: 5,
  },
  {
    slug: 'superposition',
    title: 'Superposition & Measurement',
    shortTitle: 'Superposition',
    description: 'Quantum states, probability amplitudes, and the mystery of measurement',
    demoCount: 5,
  },
  {
    slug: 'bloch-sphere',
    title: 'The Bloch Sphere',
    shortTitle: 'Bloch Sphere',
    description: 'Visualize any single-qubit state as a point on a 3D sphere',
    demoCount: 4,
  },
  {
    slug: 'entanglement',
    title: 'Quantum Entanglement',
    shortTitle: 'Entanglement',
    description: 'Spooky action at a distance - Bell states and nonlocal correlations',
    demoCount: 5,
  },
  {
    slug: 'gates',
    title: 'Quantum Gates',
    shortTitle: 'Gates',
    description: 'The building blocks of quantum computation - rotations, flips, and entanglement',
    demoCount: 5,
  },
  {
    slug: 'circuit-builder',
    title: 'Circuit Builder',
    shortTitle: 'Circuits',
    description: 'Drag-and-drop quantum circuit construction with live state evolution',
    demoCount: 3,
  },
  {
    slug: 'grovers',
    title: "Grover's Search",
    shortTitle: 'Grover',
    description: 'Quadratic speedup for unstructured search via amplitude amplification',
    demoCount: 4,
  },
  {
    slug: 'qft',
    title: 'Quantum Fourier Transform',
    shortTitle: 'QFT',
    description: 'The quantum analog of the FFT - exponential speedup for frequency analysis',
    demoCount: 4,
  },
  {
    slug: 'shors',
    title: "Shor's Algorithm",
    shortTitle: 'Shor',
    description: 'Breaking RSA - period finding and integer factorization on a quantum computer',
    demoCount: 4,
  },
];

export function getQuantumPageInfo(slug: string): QuantumPageInfo | undefined {
  return QUANTUM_PAGES.find((page) => page.slug === slug);
}

export function getPreviousQuantumPage(slug: string): QuantumPageInfo | undefined {
  const index = QUANTUM_PAGES.findIndex((page) => page.slug === slug);
  if (index > 0) {
    return QUANTUM_PAGES[index - 1];
  }
  return undefined;
}

export function getNextQuantumPage(slug: string): QuantumPageInfo | undefined {
  const index = QUANTUM_PAGES.findIndex((page) => page.slug === slug);
  if (index >= 0 && index < QUANTUM_PAGES.length - 1) {
    return QUANTUM_PAGES[index + 1];
  }
  return undefined;
}

export function getTotalQuantumDemos(): number {
  return QUANTUM_PAGES.reduce((sum, page) => sum + page.demoCount, 0);
}
