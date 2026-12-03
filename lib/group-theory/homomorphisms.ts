/**
 * Homomorphism verification and analysis
 */

/**
 * Check if two groups are isomorphic by comparing Cayley tables
 */
export function checkIsomorphism(
  tableA: number[][],
  tableB: number[][],
): boolean {
  if (tableA.length !== tableB.length) return false;
  const n = tableA.length;

  // Try all permutations (brute force for small groups)
  // Map element 0 -> 0 (identity maps to identity)
  function tryMapping(mapping: number[], used: Set<number>): boolean {
    if (mapping.length === n) {
      // Verify homomorphism via table
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
          if (mapping[tableA[i][j]] !== tableB[mapping[i]][mapping[j]]) {
            return false;
          }
        }
      }
      return true;
    }

    for (let target = 0; target < n; target++) {
      if (used.has(target)) continue;
      mapping.push(target);
      used.add(target);
      if (tryMapping(mapping, used)) return true;
      mapping.pop();
      used.delete(target);
    }
    return false;
  }

  // Identity must map to identity
  return tryMapping([0], new Set([0]));
}
