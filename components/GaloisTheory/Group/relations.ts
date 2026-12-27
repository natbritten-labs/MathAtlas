/** True relations between the roots of a few equations, written with the letters A, B, C, … for the roots in their listed order. */
import type { FieldId } from '@/lib/galois/fields';

export const RELATIONS: Record<string, { id: FieldId; label: string; rules: string[] }> = {
  v: { id: 'v', label: '(x^{2} − 2)(x^{2} − 3)', rules: ['A + B = 0', 'C + D = 0', 'A^2 = 2', 'C^2 = 3'] },
  d4: { id: 'd4', label: 'x^{4} − 2', rules: ['A + C = 0', 'B + D = 0', 'A^2 + B^2 = 0', 'ABCD = -2'] },
  c3: { id: 'c3', label: 'x^{3} − 3x + 1', rules: ['A + B + C = 0', 'ABC = -1', '(A - B)(B - C)(C - A) = -9'] },
  s3: { id: 's3', label: 'x^{3} − 2', rules: ['A + B + C = 0', 'ABC = 2', 'A^3 = B^3'] },
  z5: { id: 'z5', label: 'the 5-gon', rules: ['A + B + C + D = -1', 'A^2 = B', 'A^3 = C', 'AD = 1'] },
  z8: { id: 'z8', label: 'x^{4} + 1', rules: ['A + C = 0', 'B + D = 0', 'AD = 1', 'A^3 = B'] },
};
