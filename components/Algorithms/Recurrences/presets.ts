import type { DivideConquer } from '@/lib/algorithms/core/recurrence';

/** Recurrences of well-known algorithms: T(n) = a·T(n/b) + nᵈ. */
export const RECURRENCE_PRESETS: { value: string; label: string; rec: DivideConquer }[] = [
  { value: 'binary', label: 'Binary search', rec: { a: 1, b: 2, d: 0 } },
  { value: 'merge', label: 'Merge sort', rec: { a: 2, b: 2, d: 1 } },
  { value: 'karatsuba', label: 'Karatsuba', rec: { a: 3, b: 2, d: 1 } },
  { value: 'strassen', label: 'Strassen', rec: { a: 7, b: 2, d: 2 } },
  { value: 'matrix', label: 'Matrix, 8 halves', rec: { a: 8, b: 2, d: 2 } },
  { value: 'select', label: 'One half, linear work', rec: { a: 1, b: 2, d: 1 } },
];
