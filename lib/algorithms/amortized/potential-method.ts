/**
 * Potential Method Framework
 *
 * The potential method assigns a "potential energy" Φ to each state.
 * Amortized cost = actual cost + ΔΦ (change in potential)
 *
 * If Φ_final ≥ Φ_initial, then:
 * Total actual cost ≤ Total amortized cost
 *
 * Key insight: expensive operations decrease potential, "paying back"
 * the potential accumulated by cheap operations.
 */

interface PotentialOperation {
  name: string;
  actualCost: number;
  stateBefore: Record<string, number>;
  stateAfter: Record<string, number>;
  potentialBefore: number;
  potentialAfter: number;
  potentialChange: number;
  amortizedCost: number;
}

interface PotentialFunction {
  name: string;
  formula: string;
  description: string;
  calculate: (state: Record<string, number>) => number;
}

/**
 * Common potential functions for standard data structures.
 */
export const POTENTIAL_FUNCTIONS: Record<string, PotentialFunction> = {
  dynamicArray: {
    name: 'Dynamic Array',
    formula: 'Φ = 2n - capacity',
    description: 'Ensures amortized O(1) insertion with doubling',
    calculate: (state) => Math.max(0, 2 * (state.size || 0) - (state.capacity || 0)),
  },

  stack: {
    name: 'Stack with Multipop',
    formula: 'Φ = n (number of elements)',
    description: 'Each push adds 1 potential, multipop uses it',
    calculate: (state) => state.size || 0,
  },

  counter: {
    name: 'Binary Counter',
    formula: 'Φ = number of 1-bits',
    description: 'Incrementing flips 1s to 0s, paying back potential',
    calculate: (state) => state.ones || 0,
  },

  splayTree: {
    name: 'Splay Tree',
    formula: 'Φ = Σ rank(x) = Σ ⌊log₂(size(x))⌋',
    description: 'Rank-based potential for O(log n) amortized access',
    calculate: (state) => state.totalRank || 0,
  },

  fibonacci: {
    name: 'Fibonacci Heap',
    formula: 'Φ = trees + 2·marks',
    description: 'Accounts for cascading cuts in decrease-key',
    calculate: (state) => (state.trees || 0) + 2 * (state.marks || 0),
  },
};

/**
 * Binary counter simulation for amortized analysis demo.
 */
export function simulateBinaryCounter(n: number): {
  operations: PotentialOperation[];
  bits: boolean[][];
} {
  const bits: boolean[][] = [];
  const operations: PotentialOperation[] = [];
  const currentBits: boolean[] = [];

  for (let i = 0; i < n; i++) {
    const onesBefore = currentBits.filter(b => b).length;

    // Increment: flip trailing 1s to 0, then flip first 0 to 1
    let flips = 0;
    let j = 0;
    while (j < currentBits.length && currentBits[j]) {
      currentBits[j] = false;
      flips++;
      j++;
    }
    if (j < currentBits.length) {
      currentBits[j] = true;
    } else {
      currentBits.push(true);
    }
    flips++; // Final flip to 1

    const onesAfter = currentBits.filter(b => b).length;
    bits.push([...currentBits]);

    operations.push({
      name: `increment to ${i + 1}`,
      actualCost: flips,
      stateBefore: { ones: onesBefore, value: i },
      stateAfter: { ones: onesAfter, value: i + 1 },
      potentialBefore: onesBefore,
      potentialAfter: onesAfter,
      potentialChange: onesAfter - onesBefore,
      amortizedCost: flips + (onesAfter - onesBefore),
    });
  }

  return { operations, bits };
}

/**
 * Stack with multipop simulation.
 */
export function simulateStackMultipop(
  operations: Array<{ type: 'push' | 'multipop'; count?: number }>
): PotentialOperation[] {
  const results: PotentialOperation[] = [];
  let stackSize = 0;

  for (const op of operations) {
    const sizeBefore = stackSize;

    if (op.type === 'push') {
      stackSize++;
      results.push({
        name: 'push',
        actualCost: 1,
        stateBefore: { size: sizeBefore },
        stateAfter: { size: stackSize },
        potentialBefore: sizeBefore,
        potentialAfter: stackSize,
        potentialChange: 1,
        amortizedCost: 2, // 1 + 1
      });
    } else {
      const popCount = Math.min(op.count || stackSize, stackSize);
      stackSize -= popCount;
      results.push({
        name: `multipop(${popCount})`,
        actualCost: popCount,
        stateBefore: { size: sizeBefore },
        stateAfter: { size: stackSize },
        potentialBefore: sizeBefore,
        potentialAfter: stackSize,
        potentialChange: -popCount,
        amortizedCost: 0, // popCount + (-popCount)
      });
    }
  }

  return results;
}

/**
 * Demonstrate the accounting method.
 * Assign "credits" to operations that can be used later.
 */
interface AccountingOperation {
  name: string;
  actualCost: number;
  chargedCost: number;
  creditsUsed: number;
  creditsRemaining: number;
}

export function demonstrateAccountingMethod(n: number): {
  operations: AccountingOperation[];
  totalActual: number;
  totalCharged: number;
} {
  const operations: AccountingOperation[] = [];
  let totalActual = 0;
  let totalCharged = 0;
  let credits = 0;
  let capacity = 1;
  let size = 0;

  for (let i = 0; i < n; i++) {
    let actualCost = 1;
    const chargedCost = 3; // We charge 3 for each insert

    if (size >= capacity) {
      // Resize: pay for copying with saved credits
      actualCost += size;
      credits -= size;
      capacity *= 2;
    }

    size++;
    credits += 2; // Save 2 credits for future resize

    operations.push({
      name: `insert ${i}`,
      actualCost,
      chargedCost,
      creditsUsed: actualCost > 1 ? size - 1 : 0,
      creditsRemaining: credits,
    });

    totalActual += actualCost;
    totalCharged += chargedCost;
  }

  return { operations, totalActual, totalCharged };
}
