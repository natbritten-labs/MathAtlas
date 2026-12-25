import type { Standing } from '@/lib/schanuel/status';
import { INK } from '../shared/palette';

export const LOOK: Record<Standing, { color: string; label: string }> = {
  proved: { color: INK.good, label: 'Proved' },
  lean: { color: INK.algebraic, label: 'Lean proof, re-checked independently, not yet refereed' },
  deduced: { color: INK.free, label: 'Deduced on paper from the Lean proof' },
  open: { color: INK.bad, label: 'Open' },
};
