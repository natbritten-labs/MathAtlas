'use client';

import { useEffect, useRef, useState, type PointerEvent } from 'react';
import type { Room } from './scene';

/** What the opening says, and when, in seconds */
const OPENING: [number, string][] = [
  [0.9, 'Every point on this ball is a circle.'],
  [3.6, 'Any two of the circles are linked, like a chain.'],
  [8.6, 'Together they fill all of space.'],
  [13.5, 'Roll the ball. Tap it to choose your own.'],
];

export function HopfRoom() {
  const stage = useRef<HTMLDivElement>(null);
  const room = useRef<Room | null>(null);
  const press = useRef<{ x: number; y: number; moved: number } | null>(null);
  const [ball, setBall] = useState<{ x: number; y: number; r: number } | null>(null);
  const [picks, setPicks] = useState(0);
  const [line, setLine] = useState(-1);
  const [used, setUsed] = useState(false);

  useEffect(() => {
    let gone = false;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timers: number[] = [];
    import('./scene').then(({ createRoom }) => {
      if (gone || !stage.current) return;
      room.current = createRoom(stage.current, { calm, onPicks: setPicks, onBall: setBall });
      if (!room.current) return;
      if (calm) setLine(OPENING.length - 1);
      else OPENING.forEach(([at], i) => timers.push(window.setTimeout(() => setLine(i), at * 1000)));
    });
    return () => {
      gone = true;
      timers.forEach(clearTimeout);
      room.current?.dispose();
      room.current = null;
    };
  }, []);

  const local = (e: PointerEvent) => {
    const box = stage.current!.getBoundingClientRect();
    return { x: e.clientX - box.left, y: e.clientY - box.top };
  };
  const down = (e: PointerEvent) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    press.current = { x: e.clientX, y: e.clientY, moved: 0 };
  };
  const drag = (e: PointerEvent, go: (dx: number, dy: number) => void) => {
    const p = press.current;
    if (!p) return;
    const [dx, dy] = [e.clientX - p.x, e.clientY - p.y];
    p.moved += Math.hypot(dx, dy);
    p.x = e.clientX;
    p.y = e.clientY;
    if (p.moved > 5) go(dx, dy);
  };

  const said = used ? (picks ? (picks > 1 ? 'Every one of them is linked with every other.' : 'Now tap somewhere else.') : '') : (OPENING[line]?.[1] ?? '');

  return (
    <div className="relative h-svh min-h-[540px] w-full overflow-hidden bg-[#04050c] text-white select-none">
      <div
        ref={stage}
        className="absolute inset-0 cursor-grab touch-pan-y active:cursor-grabbing"
        onPointerDown={down}
        onPointerMove={(e) => drag(e, (dx, dy) => room.current?.orbit(dx, e.pointerType === 'touch' ? 0 : dy))}
        onPointerUp={() => { press.current = null; }}
        onPointerCancel={() => { press.current = null; }}
      />
      {/* Quiet for the words and the ball */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[34svh] bg-gradient-to-b from-[#04050c]/85 via-[#04050c]/45 to-transparent" />
      {ball && (
        <button
          type="button"
          aria-label="The ball. Drag or use the arrow keys to roll it, and press to show the circle over the point facing you."
          className="absolute cursor-pointer touch-none rounded-full outline-offset-8 focus-visible:outline-2 focus-visible:outline-white/70"
          style={{ left: ball.x - ball.r - 6, top: ball.y - ball.r - 6, width: 2 * ball.r + 12, height: 2 * ball.r + 12 }}
          onPointerDown={(e) => { down(e); room.current?.grab(); if (e.pointerType === 'touch') room.current?.hover(local(e)); }}
          onPointerMove={(e) => {
            drag(e, (dx, dy) => { room.current?.roll(dx, dy); setUsed(true); });
            if (e.pointerType !== 'touch' || press.current) room.current?.hover(local(e));
          }}
          onPointerUp={(e) => {
            if (press.current && press.current.moved <= 5) { room.current?.tap(local(e)); setUsed(true); }
            press.current = null;
            room.current?.release();
            if (e.pointerType === 'touch') room.current?.hover(null);
          }}
          onPointerCancel={() => { press.current = null; room.current?.release(); room.current?.hover(null); }}
          onPointerLeave={() => { if (!press.current) room.current?.hover(null); }}
          onKeyDown={(e) => {
            const step = { ArrowLeft: [-14, 0], ArrowRight: [14, 0], ArrowUp: [0, -14], ArrowDown: [0, 14] }[e.key];
            if (step) { e.preventDefault(); room.current?.roll(step[0], step[1]); setUsed(true); }
            if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); room.current?.tapFront(); setUsed(true); }
          }}
        />
      )}

      <div className="pointer-events-none absolute inset-x-0 top-[max(4.25rem,7.5svh)] px-6 text-center font-[Georgia,serif]">
        <h1 className="text-3xl italic tracking-tight text-white/95 sm:text-5xl">The Hopf fibration</h1>
        <p key={said} aria-live="polite" className="animate-fade-in mt-3 min-h-7 text-base text-white/65 sm:text-xl">{said}</p>
      </div>

      {picks > 0 && (
        <button
          type="button"
          onClick={() => room.current?.fill()}
          className="absolute bottom-6 left-1/2 -translate-x-1/2 cursor-pointer px-4 py-2 font-[Georgia,serif] text-base italic text-white/70 transition-colors hover:text-white"
        >
          Fill space again
        </button>
      )}
      {picks === 0 && (
        <a
          href="#lessons"
          className="absolute bottom-6 left-1/2 -translate-x-1/2 px-4 py-2 font-[Georgia,serif] text-base italic text-white/50 transition-colors hover:text-white"
        >
          How it works
        </a>
      )}
    </div>
  );
}
