/**
 * Finger Tree (Simplified) Implementation
 *
 * Finger trees provide:
 * - O(1) amortized access to both ends (push/pop front and back)
 * - O(log n) split and concatenation
 * - O(log n) random access with monoid annotations
 *
 * This is a simplified educational implementation focusing on the key concepts.
 */

export type FingerTree<T> =
  | { type: 'Empty' }
  | { type: 'Single'; value: T }
  | { type: 'Deep'; prefix: T[]; middle: FingerTree<T[]>; suffix: T[] };

/**
 * Create an empty finger tree.
 */
export function emptyTree<T>(): FingerTree<T> {
  return { type: 'Empty' };
}

/**
 * Get the leftmost element.
 */
export function peekLeft<T>(tree: FingerTree<T>): T | undefined {
  switch (tree.type) {
    case 'Empty': return undefined;
    case 'Single': return tree.value;
    case 'Deep': return tree.prefix[0];
  }
}

/**
 * Get the rightmost element.
 */
export function peekRight<T>(tree: FingerTree<T>): T | undefined {
  switch (tree.type) {
    case 'Empty': return undefined;
    case 'Single': return tree.value;
    case 'Deep': return tree.suffix[tree.suffix.length - 1];
  }
}

/**
 * Add element to the left (front). O(1) amortized.
 */
export function pushLeft<T>(tree: FingerTree<T>, value: T): FingerTree<T> {
  switch (tree.type) {
    case 'Empty':
      return { type: 'Single', value };

    case 'Single':
      return {
        type: 'Deep',
        prefix: [value],
        middle: { type: 'Empty' },
        suffix: [tree.value],
      };

    case 'Deep':
      if (tree.prefix.length < 4) {
        return {
          type: 'Deep',
          prefix: [value, ...tree.prefix],
          middle: tree.middle,
          suffix: tree.suffix,
        };
      } else {
        // Prefix is full, push overflow to middle
        const [a, b, c, d] = tree.prefix;
        return {
          type: 'Deep',
          prefix: [value, a],
          middle: pushLeft(tree.middle, [b, c, d]),
          suffix: tree.suffix,
        };
      }
  }
}

/**
 * Add element to the right (back). O(1) amortized.
 */
export function pushRight<T>(tree: FingerTree<T>, value: T): FingerTree<T> {
  switch (tree.type) {
    case 'Empty':
      return { type: 'Single', value };

    case 'Single':
      return {
        type: 'Deep',
        prefix: [tree.value],
        middle: { type: 'Empty' },
        suffix: [value],
      };

    case 'Deep':
      if (tree.suffix.length < 4) {
        return {
          type: 'Deep',
          prefix: tree.prefix,
          middle: tree.middle,
          suffix: [...tree.suffix, value],
        };
      } else {
        // Suffix is full, push overflow to middle
        const [a, b, c, d] = tree.suffix;
        return {
          type: 'Deep',
          prefix: tree.prefix,
          middle: pushRight(tree.middle, [a, b, c]),
          suffix: [d, value],
        };
      }
  }
}

/**
 * Remove leftmost element. O(1) amortized.
 */
export function popLeft<T>(tree: FingerTree<T>): { value: T; rest: FingerTree<T> } | undefined {
  switch (tree.type) {
    case 'Empty':
      return undefined;

    case 'Single':
      return { value: tree.value, rest: { type: 'Empty' } };

    case 'Deep': {
      const [first, ...restPrefix] = tree.prefix;

      if (restPrefix.length > 0) {
        return {
          value: first,
          rest: { type: 'Deep', prefix: restPrefix, middle: tree.middle, suffix: tree.suffix },
        };
      }

      // Prefix is now empty, need to pull from middle
      if (tree.middle.type === 'Empty') {
        if (tree.suffix.length === 1) {
          return { value: first, rest: { type: 'Single', value: tree.suffix[0] } };
        }
        const [sfirst, ...restSuffix] = tree.suffix;
        return {
          value: first,
          rest: {
            type: 'Deep',
            prefix: [sfirst],
            middle: { type: 'Empty' },
            suffix: restSuffix,
          },
        };
      }

      const middlePop = popLeft(tree.middle);
      if (!middlePop) {
        return { value: first, rest: { type: 'Empty' } };
      }

      return {
        value: first,
        rest: {
          type: 'Deep',
          prefix: middlePop.value,
          middle: middlePop.rest,
          suffix: tree.suffix,
        },
      };
    }
  }
}

/**
 * Remove rightmost element. O(1) amortized.
 */
export function popRight<T>(tree: FingerTree<T>): { value: T; rest: FingerTree<T> } | undefined {
  switch (tree.type) {
    case 'Empty':
      return undefined;

    case 'Single':
      return { value: tree.value, rest: { type: 'Empty' } };

    case 'Deep': {
      const last = tree.suffix[tree.suffix.length - 1];
      const restSuffix = tree.suffix.slice(0, -1);

      if (restSuffix.length > 0) {
        return {
          value: last,
          rest: { type: 'Deep', prefix: tree.prefix, middle: tree.middle, suffix: restSuffix },
        };
      }

      // Suffix is now empty, need to pull from middle
      if (tree.middle.type === 'Empty') {
        if (tree.prefix.length === 1) {
          return { value: last, rest: { type: 'Single', value: tree.prefix[0] } };
        }
        const restPrefix = tree.prefix.slice(0, -1);
        const plast = tree.prefix[tree.prefix.length - 1];
        return {
          value: last,
          rest: {
            type: 'Deep',
            prefix: restPrefix,
            middle: { type: 'Empty' },
            suffix: [plast],
          },
        };
      }

      const middlePop = popRight(tree.middle);
      if (!middlePop) {
        return { value: last, rest: { type: 'Empty' } };
      }

      return {
        value: last,
        rest: {
          type: 'Deep',
          prefix: tree.prefix,
          middle: middlePop.rest,
          suffix: middlePop.value,
        },
      };
    }
  }
}

/**
 * Convert finger tree to array.
 */
export function toArray<T>(tree: FingerTree<T>): T[] {
  const result: T[] = [];
  let current = tree;

  while (current.type !== 'Empty') {
    const pop = popLeft(current);
    if (!pop) break;
    result.push(pop.value);
    current = pop.rest;
  }

  return result;
}

/**
 * Get the size of the tree.
 */
export function treeSize<T>(tree: FingerTree<T>): number {
  return toArray(tree).length;
}

/**
 * Demonstrate finger tree operations with timing.
 */
interface FingerTreeDemo {
  operation: string;
  time: 'O(1)' | 'O(log n)' | 'O(n)';
  description: string;
}

export function fingerTreeOperations(): FingerTreeDemo[] {
  return [
    { operation: 'pushLeft', time: 'O(1)', description: 'Add to front (amortized)' },
    { operation: 'pushRight', time: 'O(1)', description: 'Add to back (amortized)' },
    { operation: 'popLeft', time: 'O(1)', description: 'Remove from front (amortized)' },
    { operation: 'popRight', time: 'O(1)', description: 'Remove from back (amortized)' },
    { operation: 'peekLeft', time: 'O(1)', description: 'View front element' },
    { operation: 'peekRight', time: 'O(1)', description: 'View back element' },
    { operation: 'concat', time: 'O(log n)', description: 'Concatenate two trees' },
    { operation: 'split', time: 'O(log n)', description: 'Split at position' },
    { operation: 'index', time: 'O(log n)', description: 'Access by index (with annotation)' },
  ];
}
