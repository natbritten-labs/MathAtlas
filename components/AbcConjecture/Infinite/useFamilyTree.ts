'use client';

import { useEffect, useState } from 'react';
import { familyRadical, MAX_FACTOR_J, treeFactor, type FamilyRadical } from '@/lib/abc/construction';

/**
 * Factor the tree of x^(2^k) − 1 one factor at a time, yielding to the browser between factors
 * (the larger ones take a few hundred milliseconds). Until a factor is done the radical is given
 * as an upper bound that counts the unfactored part at full size.
 */
export function useFamilyTree(x: number, k: number): { result: FamilyRadical; pending: number | null } {
  const [doneUpTo, setDoneUpTo] = useState<{ key: string; j: number }>({ key: '', j: -1 });
  const key = `${x}:${k}`;
  // Factors already cached (or small) are cheap; first render uses only those that are certainly cheap (j ≤ 5).
  const ready = doneUpTo.key === key ? doneUpTo.j : Math.min(k - 1, 5);

  useEffect(() => {
    let cancelled = false;
    let j = Math.min(k - 1, 5);
    const next = () => {
      if (cancelled) return;
      j++;
      if (j > Math.min(k - 1, MAX_FACTOR_J)) {
        setDoneUpTo({ key, j: k - 1 });
        return;
      }
      treeFactor(x, j);
      setDoneUpTo({ key, j });
      timer = window.setTimeout(next, 16);
    };
    let timer = window.setTimeout(next, 16);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [x, k, key]);

  // Attempt only the factors finished so far; the rest count at full size.
  const result = partialRadical(x, k, ready);
  const pending = ready < Math.min(k - 1, MAX_FACTOR_J) ? ready + 1 : null;
  return { result, pending };
}

function partialRadical(x: number, k: number, ready: number): FamilyRadical {
  if (ready >= Math.min(k - 1, MAX_FACTOR_J)) return familyRadical(x, k, true);
  // Same computation, attempting only j ≤ ready.
  const full = familyRadical(x, Math.min(k, ready + 1), true);
  const rest = familyRadical(x, k, false);
  const tree = [...full.tree, ...rest.tree.slice(full.tree.length)];
  const lnRadUpper = full.lnRadUpper + rest.tree.slice(full.tree.length).reduce((s, t) => s + t.lnValue - t.v2 * Math.LN2, 0);
  return { lnRadUpper, exact: false, rad: null, quality: (Math.pow(2, k) * Math.log(x)) / lnRadUpper, tree };
}
