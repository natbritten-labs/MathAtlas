'use client';

import React, { useRef } from 'react';
import { useSinglePointerDrag } from '@/hooks/useSinglePointerDrag';
import { clamp } from './kit';

/** How a solid is seen: turned about its upright axis, then tilted towards the reader (radians). */
export interface View {
  turn: number;
  tilt: number;
}

/**
 * A box whose contents turn as it is dragged. A finger drags sideways to turn it, and up or down
 * still scrolls the page; a mouse does both. The arrow keys turn and tilt it.
 */
export function Turntable({ view, onChange, label, className, children }: { view: View; onChange: (v: View) => void; label: string; className?: string; children: React.ReactNode }) {
  const latest = useRef(view);
  latest.current = view;
  const drag = useSinglePointerDrag<{ x: number; y: number; from: View }, HTMLDivElement>({
    onStart: (e) => ({ x: e.clientX, y: e.clientY, from: latest.current }),
    onMove: (e, s) =>
      onChange({
        turn: s.from.turn + (e.clientX - s.x) * 0.01,
        tilt: e.pointerType === 'touch' ? s.from.tilt : clamp(s.from.tilt + (e.clientY - s.y) * 0.01, -Math.PI / 2, Math.PI / 2),
      }),
  });
  return (
    <div
      role="group"
      tabIndex={0}
      aria-label={`${label}. Arrow keys turn it.`}
      data-keyboard-scope
      className={`cursor-grab outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white active:cursor-grabbing ${className ?? ''}`}
      style={{ touchAction: 'pan-y pinch-zoom' }}
      onKeyDown={(e) => {
        const d = { ArrowLeft: [-0.12, 0], ArrowRight: [0.12, 0], ArrowUp: [0, -0.12], ArrowDown: [0, 0.12] }[e.key];
        if (!d) return;
        e.preventDefault();
        onChange({ turn: view.turn + d[0], tilt: clamp(view.tilt + d[1], -Math.PI / 2, Math.PI / 2) });
      }}
      {...drag}
    >
      {children}
    </div>
  );
}
