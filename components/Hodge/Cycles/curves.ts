import { F1, F2, graphCurve, type Curve } from '@/lib/hodge/cycles';
import { SERIES } from '../shared/canvas';

/** The curves on E × E the lesson's first demo offers, with a colour each. */
export type CurveKey = 'F1' | 'F2' | 'G1' | 'G2' | 'G3' | 'Gm1' | 'Gi';

export interface CurveEntry {
  key: CurveKey;
  curve: Curve;
  colour: string;
  /** what the curve is, in words */
  description: string;
  /** the integer n for a graph Γₙ, null otherwise */
  n: number | null;
  /** only exists when τ = i */
  square: boolean;
}

export const CURVES: CurveEntry[] = [
  { key: 'F1', curve: F1, colour: SERIES[3], description: 'the horizontal fibre E × {0}: w = 0', n: null, square: false },
  { key: 'F2', curve: F2, colour: SERIES[4], description: 'the vertical fibre {0} × E: z = 0', n: null, square: false },
  { key: 'G1', curve: graphCurve(1), colour: SERIES[0], description: 'the diagonal Δ: w = z', n: 1, square: false },
  { key: 'G2', curve: graphCurve(2), colour: SERIES[1], description: 'the graph of z ↦ 2z', n: 2, square: false },
  { key: 'G3', curve: graphCurve(3), colour: '#f87171', description: 'the graph of z ↦ 3z', n: 3, square: false },
  { key: 'Gm1', curve: graphCurve(-1), colour: SERIES[6], description: 'the graph of z ↦ −z', n: -1, square: false },
  { key: 'Gi', curve: graphCurve({ re: 0, im: 1 }), colour: SERIES[5], description: 'the graph of z ↦ iz (only when τ = i)', n: null, square: true },
];

export const CURVE_BY_KEY = Object.fromEntries(CURVES.map((c) => [c.key, c])) as Record<CurveKey, CurveEntry>;
