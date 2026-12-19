/**
 * A growable array simulated push by push: when it is full, a push allocates a block `factor` times
 * larger and copies every element across. The cost of a push is 1 (the write) plus the copies.
 * The three classic ways to show the average cost is constant are computed alongside:
 *  - aggregate: total cost divided by the number of pushes;
 *  - accounting: charge every push a fixed fee and keep the change in a bank that pays for copies;
 *  - potential: Φ = 2·size − capacity for doubling, so actual cost + ΔΦ is exactly 3 on every push.
 */

export interface PushRecord {
  size: number;
  capacity: number;
  /** Elements copied by this push (0 unless it triggered a resize). */
  copies: number;
  cost: number;
  totalCost: number;
  /** Accounting method: bank balance after paying for this push out of the fixed fee. */
  bank: number;
  /** Potential Φ = 2·size − capacity after this push (meaningful for doubling). */
  potential: number;
  /** Actual cost + ΔΦ. */
  amortised: number;
}

/** The fee per push that always covers a growth factor g: 1 for the write plus g/(g − 1) saved for copies. */
export function accountingFee(factor: number): number {
  return 1 + factor / (factor - 1);
}

/** Simulate n pushes onto an empty array that starts with `initial` slots and grows by `factor`. */
export function simulatePushes(n: number, factor = 2, initial = 1): PushRecord[] {
  const g = Math.max(1.05, Math.min(4, factor));
  const count = Math.max(0, Math.min(1_000_000, Math.floor(n)));
  const fee = accountingFee(g);
  let size = 0;
  let capacity = Math.max(1, Math.floor(initial));
  let total = 0;
  let bank = 0;
  let phi = 2 * size - capacity;
  const out: PushRecord[] = [];
  for (let i = 0; i < count; i++) {
    let copies = 0;
    if (size === capacity) {
      copies = size;
      capacity = Math.max(capacity + 1, Math.ceil(capacity * g));
    }
    size++;
    const cost = 1 + copies;
    total += cost;
    bank += fee - cost;
    const nextPhi = 2 * size - capacity;
    out.push({ size, capacity, copies, cost, totalCost: total, bank, potential: nextPhi, amortised: cost + nextPhi - phi });
    phi = nextPhi;
  }
  return out;
}

/** Total elements copied and the largest share of allocated memory left unused, over n pushes. */
export function growthSummary(n: number, factor: number): { copiesPerPush: number; worstWaste: number; resizes: number; finalCapacity: number } {
  const recs = simulatePushes(n, factor);
  let copies = 0;
  let worstWaste = 0;
  let resizes = 0;
  for (const r of recs) {
    copies += r.copies;
    if (r.copies) resizes++;
    worstWaste = Math.max(worstWaste, 1 - r.size / r.capacity);
  }
  return { copiesPerPush: recs.length ? copies / recs.length : 0, worstWaste, resizes, finalCapacity: recs.length ? recs[recs.length - 1].capacity : 1 };
}

/** When a shrinking array halves its capacity. */
export type ShrinkPolicy = 'half' | 'quarter' | 'never';

export interface ArrayOpRecord {
  op: 'push' | 'pop';
  size: number;
  capacity: number;
  copies: number;
  cost: number;
}

/**
 * Run pushes and pops on an array that doubles when full and halves when it gets sparse:
 * 'half' halves as soon as it is half empty (and thrashes at the boundary), 'quarter' waits until it
 * is a quarter full, which keeps the amortised cost constant.
 */
export function runPushPop(ops: readonly ('push' | 'pop')[], policy: ShrinkPolicy): ArrayOpRecord[] {
  let size = 0;
  let capacity = 1;
  const out: ArrayOpRecord[] = [];
  for (const op of ops.slice(0, 200_000)) {
    let copies = 0;
    if (op === 'push') {
      if (size === capacity) {
        copies = size;
        capacity *= 2;
      }
      size++;
    } else {
      if (size === 0) {
        out.push({ op, size, capacity, copies: 0, cost: 0 });
        continue;
      }
      size--;
      const threshold = policy === 'half' ? capacity / 2 : policy === 'quarter' ? capacity / 4 : -1;
      if (capacity > 1 && size <= threshold) {
        copies = size;
        capacity = Math.max(1, capacity / 2);
      }
    }
    out.push({ op, size, capacity, copies, cost: 1 + copies });
  }
  return out;
}

/** The adversary's sequence: fill to just past a power of two, then alternate pop and push across the boundary. */
export function boundaryWorkload(fill: number, rounds: number): ('push' | 'pop')[] {
  const ops: ('push' | 'pop')[] = [];
  const f = Math.max(1, Math.min(4096, Math.floor(fill)));
  for (let i = 0; i < f; i++) ops.push('push');
  for (let r = 0; r < Math.min(10_000, rounds); r++) ops.push('pop', 'push');
  return ops;
}
