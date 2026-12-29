'use client';

import { useEffect, useRef, useState, type PointerEvent } from 'react';
import type { Room, RoomOptions } from './stage';

interface RoomFrameProps {
  /** The page's h1 */
  title: string;
  /** What the opening says, and when, in seconds. The last line stays, and tells you what to do. */
  opening: [number, string][];
  /** What it says after your first tap, your second and so on. The last line stays. */
  replies: string[];
  /** Describes the scene and its keys to a screen reader */
  label: string;
  /** Load the scene. This has to keep its identity between renders. */
  load: () => Promise<(container: HTMLElement, options: RoomOptions) => Room | null>;
}

/** A full-screen exhibit at the top of a module page: a picture to touch, a title and a few words */
export function RoomFrame({ title, opening, replies, label, load }: RoomFrameProps) {
  const stage = useRef<HTMLDivElement>(null);
  const room = useRef<Room | null>(null);
  const press = useRef<{ x: number; y: number; moved: number } | null>(null);
  const [line, setLine] = useState(-1);
  const [taps, setTaps] = useState(0);
  const [told, setTold] = useState<string | null>(null);

  useEffect(() => {
    let gone = false;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timers: number[] = [];
    load().then((create) => {
      if (gone || !stage.current) return;
      room.current = create(stage.current, { calm, say: setTold });
      if (!room.current) return;
      if (calm) setLine(opening.length - 1);
      else opening.forEach(([at], i) => timers.push(window.setTimeout(() => setLine(i), at * 1000)));
    });
    return () => {
      gone = true;
      timers.forEach(clearTimeout);
      room.current?.dispose();
      room.current = null;
    };
  }, [load, opening]);

  const local = (e: PointerEvent) => {
    const box = stage.current!.getBoundingClientRect();
    return { x: e.clientX - box.left, y: e.clientY - box.top };
  };
  const tap = (x: number, y: number) => {
    if (!room.current) return;
    setTold(null);
    room.current.tap(x, y);
    setTaps((n) => n + 1);
  };
  const said = told ?? (taps ? replies[Math.min(taps, replies.length) - 1] : (opening[line]?.[1] ?? ''));

  return (
    <div className="relative h-svh min-h-[540px] w-full overflow-hidden bg-[#04050c] text-white select-none">
      <div
        ref={stage}
        role="application"
        aria-label={label}
        tabIndex={0}
        className="absolute inset-0 cursor-grab touch-pan-y outline-offset-[-6px] focus-visible:outline-2 focus-visible:outline-white/60 active:cursor-grabbing"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          press.current = { x: e.clientX, y: e.clientY, moved: 0 };
        }}
        onPointerMove={(e) => {
          const p = press.current;
          if (!p) { if (e.pointerType !== 'touch') room.current?.hover?.(local(e)); return; }
          const [dx, dy] = [e.clientX - p.x, e.clientY - p.y];
          p.moved += Math.hypot(dx, dy);
          p.x = e.clientX;
          p.y = e.clientY;
          // A finger moving up or down scrolls the page
          if (p.moved > 5) { room.current?.hover?.(null); room.current?.drag(dx, e.pointerType === 'touch' ? 0 : dy, local(e)); }
        }}
        onPointerUp={(e) => {
          const at = local(e);
          if (press.current && press.current.moved <= 5) tap(at.x, at.y);
          press.current = null;
        }}
        onPointerCancel={() => { press.current = null; }}
        onPointerLeave={() => room.current?.hover?.(null)}
        onKeyDown={(e) => {
          const step = { ArrowLeft: [30, 0], ArrowRight: [-30, 0], ArrowUp: [0, 20], ArrowDown: [0, -20] }[e.key];
          if (step) { e.preventDefault(); room.current?.drag(step[0], step[1]); }
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            tap(e.currentTarget.clientWidth * 0.62, e.currentTarget.clientHeight * 0.6);
          }
        }}
      />
      {/* Quiet for the words */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[34svh] bg-gradient-to-b from-[#04050c]/85 via-[#04050c]/45 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 top-[max(4.25rem,7.5svh)] px-6 text-center font-[Georgia,serif] [text-shadow:0_1px_14px_rgb(4_5_12/0.9)]">
        <h1 className="text-3xl italic tracking-tight text-white/95 sm:text-5xl">{title}</h1>
        <p key={said} aria-live="polite" className="animate-fade-in mx-auto mt-3 min-h-7 max-w-2xl text-base text-balance text-white/70 sm:text-xl">{said}</p>
      </div>
      <a
        href="#lessons"
        className="absolute bottom-6 left-1/2 -translate-x-1/2 rounded-full bg-[#04050c]/40 px-4 py-2 font-[Georgia,serif] text-base italic text-white/60 transition-colors hover:text-white"
      >
        How it works
      </a>
    </div>
  );
}
