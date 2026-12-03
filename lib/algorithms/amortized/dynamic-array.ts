/**
 * Dynamic Array Amortized Analysis
 *
 * A dynamic array doubles its capacity when full.
 * Individual inserts can be O(n), but amortized cost is O(1).
 *
 * Potential function: Φ = 2n - capacity
 * where n = number of elements
 *
 * When we resize (double):
 * - Actual cost: n (copy all elements)
 * - Potential change: (2n - 2n) - (2n - n) = -n
 * - Amortized cost: n + (-n) = O(1)
 */

interface DynamicArrayState {
  elements: number[];
  capacity: number;
  size: number;
  potential: number;
}

interface DynamicArrayOperation {
  type: 'insert' | 'resize';
  actualCost: number;
  potentialBefore: number;
  potentialAfter: number;
  potentialChange: number;
  amortizedCost: number;
  state: DynamicArrayState;
}

/**
 * Calculate the potential function for a dynamic array.
 * Φ = 2n - capacity
 *
 * This ensures:
 * - Φ ≥ 0 when array is at least half full
 * - When we double, we "pay back" the accumulated potential
 */
function calculatePotential(size: number, capacity: number): number {
  return Math.max(0, 2 * size - capacity);
}

/**
 * Simulate dynamic array operations with amortized analysis.
 */
class DynamicArraySimulator {
  private elements: number[] = [];
  private capacity: number;
  private history: DynamicArrayOperation[] = [];

  constructor(initialCapacity: number = 1) {
    this.capacity = initialCapacity;
  }

  /**
   * Insert an element and track the operation.
   */
  insert(value: number): DynamicArrayOperation {
    const potentialBefore = calculatePotential(this.elements.length, this.capacity);
    let actualCost = 1; // Base cost of insertion

    // Check if resize needed
    if (this.elements.length >= this.capacity) {
      // Double the capacity
      actualCost += this.elements.length; // Cost to copy all elements
      this.capacity *= 2;
    }

    this.elements.push(value);
    const potentialAfter = calculatePotential(this.elements.length, this.capacity);
    const potentialChange = potentialAfter - potentialBefore;

    const operation: DynamicArrayOperation = {
      type: actualCost > 1 ? 'resize' : 'insert',
      actualCost,
      potentialBefore,
      potentialAfter,
      potentialChange,
      amortizedCost: actualCost + potentialChange,
      state: {
        elements: [...this.elements],
        capacity: this.capacity,
        size: this.elements.length,
        potential: potentialAfter,
      },
    };

    this.history.push(operation);
    return operation;
  }

  /**
   * Get all operations history.
   */
  getHistory(): DynamicArrayOperation[] {
    return [...this.history];
  }

  /**
   * Get current state.
   */
  getState(): DynamicArrayState {
    return {
      elements: [...this.elements],
      capacity: this.capacity,
      size: this.elements.length,
      potential: calculatePotential(this.elements.length, this.capacity),
    };
  }

  /**
   * Calculate statistics.
   */
  getStats(): {
    totalActualCost: number;
    totalAmortizedCost: number;
    numResizes: number;
    avgActualCost: number;
    avgAmortizedCost: number;
  } {
    const totalActualCost = this.history.reduce((sum, op) => sum + op.actualCost, 0);
    const totalAmortizedCost = this.history.reduce((sum, op) => sum + op.amortizedCost, 0);
    const numResizes = this.history.filter(op => op.type === 'resize').length;
    const n = this.history.length;

    return {
      totalActualCost,
      totalAmortizedCost,
      numResizes,
      avgActualCost: n > 0 ? totalActualCost / n : 0,
      avgAmortizedCost: n > 0 ? totalAmortizedCost / n : 0,
    };
  }

  /**
   * Reset the simulator.
   */
  reset(initialCapacity: number = 1): void {
    this.elements = [];
    this.capacity = initialCapacity;
    this.history = [];
  }
}

/**
 * Generate data for visualizing costs over time.
 */
export function simulateInsertions(n: number): {
  operations: DynamicArrayOperation[];
  cumulativeActual: number[];
  cumulativeAmortized: number[];
} {
  const simulator = new DynamicArraySimulator(1);
  const cumulativeActual: number[] = [];
  const cumulativeAmortized: number[] = [];

  let totalActual = 0;
  let totalAmortized = 0;

  for (let i = 0; i < n; i++) {
    const op = simulator.insert(i);
    totalActual += op.actualCost;
    totalAmortized += op.amortizedCost;
    cumulativeActual.push(totalActual);
    cumulativeAmortized.push(totalAmortized);
  }

  return {
    operations: simulator.getHistory(),
    cumulativeActual,
    cumulativeAmortized,
  };
}
