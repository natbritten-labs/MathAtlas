/**
 * Branch predictors run on real branch traces (the outcome of every conditional branch a program
 * executed on the simulator, from cpu.ts's branchTrace):
 *  - static: always taken, or never taken;
 *  - 1-bit: a table, indexed by the branch's address, remembering each branch's last outcome;
 *  - 2-bit saturating counters (strongly/weakly not taken, weakly/strongly taken), which need two
 *    wrong guesses in a row to change their mind (J. E. Smith, "A study of branch prediction
 *    strategies", ISCA 1981);
 *  - gshare: 2-bit counters indexed by the address XORed with a register of the last few
 *    outcomes, so a branch can be predicted from the path that led to it (S. McFarling,
 *    "Combining branch predictors", DEC WRL Technical Note TN-36, 1993).
 */
import type { BranchOutcome } from './cpu';

export type PredictorKind = 'always-taken' | 'never-taken' | 'one-bit' | 'two-bit' | 'gshare';

export interface PredictorConfig {
  kind: PredictorKind;
  /** Table entries (a power of two). */
  tableSize: number;
  /** Global history bits for gshare. */
  historyBits: number;
}

export interface Prediction {
  pc: number;
  taken: boolean;
  predicted: boolean;
  /** Table entry used, and its state before the update (0–3 for counters, 0–1 for one-bit). */
  index: number;
  state: number;
}

export class Predictor {
  readonly config: PredictorConfig;
  readonly table: Uint8Array;
  history = 0;
  correct = 0;
  total = 0;

  constructor(config: PredictorConfig) {
    this.config = config;
    // Counters start weakly not taken; one-bit entries start "not taken".
    this.table = new Uint8Array(Math.max(1, config.tableSize)).fill(config.kind === 'two-bit' || config.kind === 'gshare' ? 1 : 0);
  }

  index(pc: number) {
    const k = (pc >>> 2) & (this.table.length - 1);
    if (this.config.kind === 'gshare') return (k ^ (this.history & ((1 << this.config.historyBits) - 1))) & (this.table.length - 1);
    return k;
  }

  predict(pc: number): { predicted: boolean; index: number; state: number } {
    switch (this.config.kind) {
      case 'always-taken':
        return { predicted: true, index: 0, state: 0 };
      case 'never-taken':
        return { predicted: false, index: 0, state: 0 };
      case 'one-bit': {
        const i = this.index(pc);
        return { predicted: this.table[i] === 1, index: i, state: this.table[i] };
      }
      default: {
        const i = this.index(pc);
        return { predicted: this.table[i] >= 2, index: i, state: this.table[i] };
      }
    }
  }

  update(pc: number, taken: boolean): Prediction {
    const p = this.predict(pc);
    const i = p.index;
    if (this.config.kind === 'one-bit') this.table[i] = taken ? 1 : 0;
    else if (this.config.kind === 'two-bit' || this.config.kind === 'gshare') this.table[i] = taken ? Math.min(3, this.table[i] + 1) : Math.max(0, this.table[i] - 1);
    if (this.config.kind === 'gshare') this.history = ((this.history << 1) | (taken ? 1 : 0)) & 0xffff;
    this.total++;
    if (p.predicted === taken) this.correct++;
    return { pc, taken, predicted: p.predicted, index: i, state: p.state };
  }

  get accuracy() {
    return this.total ? this.correct / this.total : 0;
  }
}

/** Run a predictor over a whole trace. */
export function runPredictor(config: PredictorConfig, trace: readonly BranchOutcome[]): { correct: number; total: number; accuracy: number } {
  const p = new Predictor(config);
  for (const b of trace) p.update(b.pc, b.taken);
  return { correct: p.correct, total: p.total, accuracy: p.accuracy };
}

/** Names of the 2-bit counter states. */
export const COUNTER_STATES = ['strongly not taken', 'weakly not taken', 'weakly taken', 'strongly taken'] as const;
