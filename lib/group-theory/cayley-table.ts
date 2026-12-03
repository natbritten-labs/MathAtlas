/**
 * Cayley table construction and coloring
 */

/**
 * Color palette for multiplication table cells
 */
const TABLE_COLORS = [
  '#0d9488', '#f59e0b', '#ef4444', '#8b5cf6', '#3b82f6',
  '#ec4899', '#10b981', '#f97316', '#06b6d4', '#84cc16',
  '#a855f7', '#14b8a6', '#e11d48', '#6366f1', '#d946ef',
  '#0ea5e9', '#eab308', '#22c55e', '#f43f5e', '#8b5cf6',
  '#2dd4bf', '#fb923c', '#38bdf8', '#a3e635',
];

/**
 * Generate a color mapping for table cells based on element index
 */
export function elementColorMap(order: number): string[] {
  return Array.from({ length: order }, (_, i) => TABLE_COLORS[i % TABLE_COLORS.length]);
}

/**
 * Check if a Cayley table represents an abelian group
 * (table is symmetric across the diagonal)
 */
export function isTableSymmetric(table: number[][]): boolean {
  for (let i = 0; i < table.length; i++) {
    for (let j = i + 1; j < table.length; j++) {
      if (table[i][j] !== table[j][i]) return false;
    }
  }
  return true;
}

/**
 * Verify the Latin square property: each element appears exactly once in each row and column
 */
export function isLatinSquare(table: number[][]): boolean {
  const n = table.length;
  for (let i = 0; i < n; i++) {
    const rowSet = new Set(table[i]);
    if (rowSet.size !== n) return false;
    const colSet = new Set<number>();
    for (let j = 0; j < n; j++) colSet.add(table[j][i]);
    if (colSet.size !== n) return false;
  }
  return true;
}
