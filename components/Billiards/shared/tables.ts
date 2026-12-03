import {
  type Table,
  bounds,
  circleTable,
  ellipseTable,
  mushroomTable,
  sinaiTable,
  stadiumTable,
} from '@/lib/billiards/table';

export type TableKey = 'circle' | 'ellipse' | 'stadium' | 'sinai' | 'mushroom';

export interface TableEntry {
  label: string;
  table: Table;
  box: { xMin: number; xMax: number; yMin: number; yMax: number };
}

function entry(label: string, table: Table): TableEntry {
  return { label, table, box: bounds(table.walls) };
}

const CACHE = new Map<TableKey, TableEntry>();

export function getTable(key: TableKey): TableEntry {
  if (!CACHE.has(key)) {
    const make: Record<TableKey, () => TableEntry> = {
      circle: () => entry('Circle', circleTable(1.2)),
      ellipse: () => entry('Ellipse', ellipseTable(1.8, 1.1)),
      stadium: () => entry('Stadium', stadiumTable(0.8, 1)),
      sinai: () => entry('Sinai', sinaiTable(1.1, 0.45)),
      mushroom: () => entry('Mushroom', mushroomTable(1.3, 0.6, 1.1)),
    };
    CACHE.set(key, make[key]());
  }
  return CACHE.get(key)!;
}
