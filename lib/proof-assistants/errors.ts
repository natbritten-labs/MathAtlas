import type { RuleName } from './kernel';
import type { Term } from './term';

/** A refusal by the kernel, or, with the rule `limit`, a check that was given up. */
export class KernelError extends Error {
  constructor(message: string, readonly rule: RuleName | 'limit', readonly at?: Term) {
    super(message);
  }
}
