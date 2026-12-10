'use client';

import { useEffect, useRef, useState } from 'react';
import { type Polygon, UnionAreaJob } from '@/lib/kakeya/geometry';
import { useChunkedLoop } from '../shared/canvas';

export interface UnionState {
  /** The exact union area once finished, NaN while working. */
  area: number;
  done: boolean;
  progress: number;
}

/**
 * The exact area of a union of convex polygons, computed in chunks of about 12 ms per frame so that
 * large Perron trees never freeze the page. Restarts whenever `polys` changes identity.
 */
export function useUnionArea(polys: readonly Polygon[] | null): UnionState {
  const job = useRef<UnionAreaJob | null>(null);
  const [state, setState] = useState<UnionState>({ area: NaN, done: false, progress: 0 });
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!polys) {
      job.current = null;
      setState({ area: NaN, done: false, progress: 0 });
      setRunning(false);
      return;
    }
    const j = new UnionAreaJob(polys);
    job.current = j;
    j.step(8);
    if (j.done) {
      setState({ area: j.area, done: true, progress: 1 });
      setRunning(false);
    } else {
      setState({ area: NaN, done: false, progress: j.progress });
      setRunning(true);
    }
  }, [polys]);

  useChunkedLoop(
    (budget) => {
      const j = job.current;
      if (!j) {
        setRunning(false);
        return false;
      }
      j.step(budget);
      setState({ area: j.done ? j.area : NaN, done: j.done, progress: j.progress });
      if (j.done) {
        setRunning(false);
        return false;
      }
      return true;
    },
    running,
    { budgetMs: 12 }
  );

  return state;
}
