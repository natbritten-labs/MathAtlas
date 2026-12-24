'use client';

import { useCallback, useRef, useState } from 'react';
import { useSinglePointerDrag } from '@/hooks/useSinglePointerDrag';
import { cssPoint } from './kit';

/** Pencil lines on a canvas, as flat x, y lists in shares of its width, from the top. */
export function useDrawing(initial: number[][] = []) {
  const [strokes, setStrokes] = useState<number[][]>(initial);
  const live = useRef<number[] | null>(null);
  const at = (e: React.PointerEvent<HTMLCanvasElement>): [number, number] => {
    const [x, y] = cssPoint(e);
    const w = e.currentTarget.getBoundingClientRect().width || 1;
    return [x / w, y / w];
  };
  const drag = useSinglePointerDrag<number, HTMLCanvasElement>({
    onStart: (e) => {
      live.current = at(e);
      setStrokes((s) => [...s, live.current!]);
      return 0;
    },
    onMove: (e) => {
      const line = live.current;
      if (!line || line.length > 6000) return;
      const [x, y] = at(e);
      if (Math.hypot(x - line[line.length - 2], y - line[line.length - 1]) < 0.003) return;
      const next = [...line, x, y];
      live.current = next;
      setStrokes((s) => [...s.slice(0, -1), next]);
    },
    onEnd: () => (live.current = null),
    onCancel: () => {
      live.current = null;
      setStrokes((s) => s.slice(0, -1));
    },
  });
  const clear = useCallback(() => setStrokes([]), []);
  const undo = useCallback(() => setStrokes((s) => s.slice(0, -1)), []);
  return { strokes, setStrokes, drag, clear, undo };
}
