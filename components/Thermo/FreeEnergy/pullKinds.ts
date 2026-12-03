import type { PullKind } from '@/lib/thermo/free-energy';

/** The two molecules of the pulling demo. */
export const KINDS: { value: PullKind; label: string }[] = [
  { value: 'hairpin', label: 'A hairpin' },
  { value: 'spring', label: 'A springy molecule' },
];
