/**
 * Spin networks: graphs whose links carry SU(2) spins and whose nodes carry
 * intertwiners. These are not drawings of a space sitting in a space -- they are
 * an orthonormal basis of the kinematical Hilbert space of the gravitational
 * field, and only the combinatorics of the graph carries physical information.
 */

export interface SpinNetworkLink {
  id: string;
  /** Node ids at the two ends. A link may start and end at the same node. */
  from: string;
  to: string;
  /** SU(2) spin label, a positive half-integer. */
  spin: number;
}

interface SpinNetworkNode {
  id: string;
  /** Layout position only -- it carries no physical meaning. */
  x: number;
  y: number;
}

export interface SpinNetwork {
  nodes: SpinNetworkNode[];
  links: SpinNetworkLink[];
}

/** Is j a valid SU(2) spin label: a positive multiple of 1/2? */
function isValidSpin(j: number): boolean {
  return j > 0 && Number.isInteger(Math.round(2 * j)) && Math.abs(2 * j - Math.round(2 * j)) < 1e-9;
}

/** Render a spin as "1/2", "1", "3/2", ... */
export function formatSpin(j: number): string {
  const twoJ = Math.round(2 * j);
  return twoJ % 2 === 0 ? String(twoJ / 2) : `${twoJ}/2`;
}

/**
 * The Clebsch-Gordan admissibility condition at a three-valent node: the three
 * spins must satisfy the triangle inequalities and sum to an integer. Exactly
 * then is there an invariant vector in the tensor product, and it is unique.
 */
export function isAdmissibleTriple(j1: number, j2: number, j3: number): boolean {
  if (j1 < 0 || j2 < 0 || j3 < 0) return false;
  const sum = j1 + j2 + j3;
  if (Math.abs(sum - Math.round(sum)) > 1e-9) return false;
  return j3 >= Math.abs(j1 - j2) - 1e-9 && j3 <= j1 + j2 + 1e-9;
}

/**
 * Multiplicities of each total spin in a tensor product of SU(2) irreps,
 * built by fusing one factor at a time. Keys are twice the spin.
 */
function fuseSpins(spins: number[]): Map<number, number> {
  let current = new Map<number, number>([[0, 1]]);
  for (const j of spins) {
    const next = new Map<number, number>();
    const twoJ = Math.round(2 * j);
    for (const [twoK, mult] of current) {
      for (let twoL = Math.abs(twoK - twoJ); twoL <= twoK + twoJ; twoL += 2) {
        next.set(twoL, (next.get(twoL) ?? 0) + mult);
      }
    }
    current = next;
  }
  return current;
}

/**
 * Dimension of the intertwiner space at a node whose links carry the given
 * spins: the number of independent SU(2)-invariant tensors. Zero means no
 * gauge-invariant state can live at that node, so the labelling is illegal.
 */
export function intertwinerDimension(spins: number[]): number {
  if (spins.length === 0) return 1;
  return fuseSpins(spins).get(0) ?? 0;
}

/**
 * The recoupling basis of a four-valent intertwiner: the allowed values of the
 * virtual spin k obtained by first fusing (j1, j2) and then pairing the result
 * against (j3, j4). The number of allowed k is the dimension of the space, and
 * k has a direct geometric reading -- it is the area of the parallelogram-like
 * internal face separating the two pairs.
 */
export function recouplingBasis(j1: number, j2: number, j3: number, j4: number): number[] {
  const lo = Math.max(Math.abs(j1 - j2), Math.abs(j3 - j4));
  const hi = Math.min(j1 + j2, j3 + j4);
  const out: number[] = [];
  const twoLo = Math.round(2 * lo);
  const twoHi = Math.round(2 * hi);
  for (let twoK = twoLo; twoK <= twoHi; twoK += 2) {
    const k = twoK / 2;
    if (isAdmissibleTriple(j1, j2, k) && isAdmissibleTriple(j3, j4, k)) out.push(k);
  }
  return out;
}

/** Every link incident to a node, counting a self-loop twice. */
function incidentSpins(network: SpinNetwork, nodeId: string): number[] {
  const spins: number[] = [];
  for (const link of network.links) {
    if (link.from === nodeId) spins.push(link.spin);
    if (link.to === nodeId) spins.push(link.spin);
  }
  return spins;
}

export interface GaussCheck {
  nodeId: string;
  spins: number[];
  valence: number;
  dimension: number;
  admissible: boolean;
}

/**
 * Check the Gauss constraint everywhere: a spin network state exists only if
 * every node carries at least one intertwiner. This is the quantum remnant of
 * SU(2) gauge invariance, and geometrically it is the closure condition saying
 * the faces of the grain of space at that node actually shut into a polyhedron.
 */
export function checkGaussConstraint(network: SpinNetwork): GaussCheck[] {
  return network.nodes.map((node) => {
    const spins = incidentSpins(network, node.id);
    const dimension = intertwinerDimension(spins);
    return {
      nodeId: node.id,
      spins,
      valence: spins.length,
      dimension,
      admissible: dimension > 0,
    };
  });
}

/** Is the whole labelling legal? */
export function isValidSpinNetwork(network: SpinNetwork): boolean {
  return (
    network.links.every((l) => isValidSpin(l.spin)) &&
    checkGaussConstraint(network).every((c) => c.admissible)
  );
}
