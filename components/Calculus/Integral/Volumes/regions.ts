import type { PlaneRegion } from '@/lib/calculus/volumes';

/**
 * The plane regions that the volume demos spin. Exact volumes are recorded
 * for the standard axes so the readouts can quote them.
 */
export interface RegionPreset extends PlaneRegion {
  id: string;
  label: string;
  topLabel: string;
  bottomLabel: string;
  /** exact volume about the x-axis */
  aboutX: string;
  /** exact volume about the y-axis */
  aboutY: string;
}

export const REGION_PRESETS: RegionPreset[] = [
  {
    id: 'sqrt',
    label: 'Under √x',
    top: (x) => Math.sqrt(Math.max(0, x)),
    bottom: () => 0,
    a: 0,
    b: 4,
    topLabel: 'y = √x',
    bottomLabel: 'y = 0',
    aboutX: '8π',
    aboutY: '128π/5',
  },
  {
    id: 'lens',
    label: 'Between x and x²',
    top: (x) => x,
    bottom: (x) => x * x,
    a: 0,
    b: 1,
    topLabel: 'y = x',
    bottomLabel: 'y = x²',
    aboutX: '2π/15',
    aboutY: 'π/6',
  },
  {
    id: 'sine',
    label: 'Under sin x',
    top: Math.sin,
    bottom: () => 0,
    a: 0,
    b: Math.PI,
    topLabel: 'y = sin x',
    bottomLabel: 'y = 0',
    aboutX: 'π²/2',
    aboutY: '2π²',
  },
  {
    id: 'bowl',
    label: 'A bowl',
    top: (x) => Math.sqrt(2 * Math.max(0, x)),
    bottom: (x) => (x < 0.5 ? 0 : Math.sqrt(2 * x - 1)),
    a: 0,
    b: 2,
    topLabel: 'y = √(2x)',
    bottomLabel: 'y = √(2x − 1)',
    aboutX: '7π/4',
    aboutY: '2π(16 − 7√3)/5',
  },
];

export function regionPreset(id: string): RegionPreset {
  return REGION_PRESETS.find((r) => r.id === id) ?? REGION_PRESETS[0];
}

/** Volume as a multiple of π, for readouts like “2.513 = 0.800π”. */
export function piMultiple(v: number): string {
  return `${(v / Math.PI).toFixed(4)}π`;
}
