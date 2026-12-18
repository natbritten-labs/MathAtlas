/**
 * Stacks and queues: a bracket checker that records every push and pop, a fixed-size ring buffer
 * whose head and tail wrap round, a double-ended queue on the same buffer, and the two stacks behind
 * undo and redo.
 */

export const OPENERS: Record<string, string> = { '(': ')', '[': ']', '{': '}' };
const CLOSERS: Record<string, string> = { ')': '(', ']': '[', '}': '{' };

export interface BracketStep {
  index: number;
  char: string;
  action: 'push' | 'pop' | 'mismatch' | 'unexpected';
  /** The stack after this step, as the positions of the open brackets on it. */
  stack: number[];
}

export interface BracketResult {
  steps: BracketStep[];
  ok: boolean;
  /** Where it went wrong: a closer that does not match, a closer with nothing open, or an opener never closed. */
  error: { index: number; kind: 'mismatch' | 'unexpected' | 'unclosed' } | null;
  maxDepth: number;
}

/** Check that every bracket in `text` is closed by its partner in the right order. Other characters are ignored. */
export function matchBrackets(text: string): BracketResult {
  const stack: number[] = [];
  const steps: BracketStep[] = [];
  let maxDepth = 0;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c in OPENERS) {
      stack.push(i);
      maxDepth = Math.max(maxDepth, stack.length);
      steps.push({ index: i, char: c, action: 'push', stack: stack.slice() });
    } else if (c in CLOSERS) {
      if (!stack.length) {
        steps.push({ index: i, char: c, action: 'unexpected', stack: [] });
        return { steps, ok: false, error: { index: i, kind: 'unexpected' }, maxDepth };
      }
      const top = stack[stack.length - 1];
      if (text[top] !== CLOSERS[c]) {
        steps.push({ index: i, char: c, action: 'mismatch', stack: stack.slice() });
        return { steps, ok: false, error: { index: i, kind: 'mismatch' }, maxDepth };
      }
      stack.pop();
      steps.push({ index: i, char: c, action: 'pop', stack: stack.slice() });
    }
  }
  if (stack.length) return { steps, ok: false, error: { index: stack[stack.length - 1], kind: 'unclosed' }, maxDepth };
  return { steps, ok: true, error: null, maxDepth };
}

/**
 * A double-ended queue in a fixed array of `capacity` slots. `head` is the slot of the front item;
 * the back is at (head + size − 1) mod capacity. Both ends wrap round, so nothing is ever shifted.
 * As a queue: pushBack and popFront. As a stack: pushBack and popBack.
 */
export class RingBuffer<T> {
  readonly capacity: number;
  slots: (T | undefined)[];
  head = 0;
  size = 0;

  constructor(capacity: number) {
    this.capacity = Math.max(1, Math.min(1 << 16, Math.floor(capacity)));
    this.slots = new Array(this.capacity).fill(undefined);
  }

  get full() {
    return this.size === this.capacity;
  }

  /** Slot index of the back item (or where it would be). */
  get tail() {
    return (this.head + this.size - 1 + this.capacity) % this.capacity;
  }

  pushBack(x: T): number | null {
    if (this.full) return null;
    const at = (this.head + this.size) % this.capacity;
    this.slots[at] = x;
    this.size++;
    return at;
  }

  pushFront(x: T): number | null {
    if (this.full) return null;
    this.head = (this.head - 1 + this.capacity) % this.capacity;
    this.slots[this.head] = x;
    this.size++;
    return this.head;
  }

  popFront(): { value: T; at: number } | null {
    if (!this.size) return null;
    const at = this.head;
    const value = this.slots[at] as T;
    this.slots[at] = undefined;
    this.head = (this.head + 1) % this.capacity;
    this.size--;
    return { value, at };
  }

  popBack(): { value: T; at: number } | null {
    if (!this.size) return null;
    const at = this.tail;
    const value = this.slots[at] as T;
    this.slots[at] = undefined;
    this.size--;
    return { value, at };
  }

  /** Items from front to back. */
  toArray(): T[] {
    return Array.from({ length: this.size }, (_, i) => this.slots[(this.head + i) % this.capacity] as T);
  }
}

/** Undo and redo as two stacks of states: a new edit pushes onto undo and clears redo. */
export interface History<S> {
  present: S;
  undo: S[];
  redo: S[];
}

export function startHistory<S>(present: S): History<S> {
  return { present, undo: [], redo: [] };
}

export function edit<S>(h: History<S>, next: S, limit = 200): History<S> {
  const undo = [...h.undo, h.present];
  return { present: next, undo: undo.length > limit ? undo.slice(undo.length - limit) : undo, redo: [] };
}

export function undo<S>(h: History<S>): History<S> {
  if (!h.undo.length) return h;
  return { present: h.undo[h.undo.length - 1], undo: h.undo.slice(0, -1), redo: [...h.redo, h.present] };
}

export function redo<S>(h: History<S>): History<S> {
  if (!h.redo.length) return h;
  return { present: h.redo[h.redo.length - 1], undo: [...h.undo, h.present], redo: h.redo.slice(0, -1) };
}
