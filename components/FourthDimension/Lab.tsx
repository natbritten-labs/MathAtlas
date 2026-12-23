'use client';
import { useState, useRef, useEffect } from 'react';
import { Play, Pause, RotateCcw } from 'lucide-react';
import { DemoShare } from '@/components/shared/DemoShare';
import { choice, numeric } from '@/lib/share/demo';
import type { Chapter } from '@/lib/fourth-dimension-config';
import { planes } from '@/lib/fourth-dimension/geometry';
import { initial, mazeKinds, view, maze, moves, gray, type State } from '@/lib/fourth-dimension/lab';
import { Scene } from './Scene';

const wrap = (x: number) => ((x % 360) + 360) % 360;
const button =
  'rounded-lg px-3 py-2 text-sm font-medium transition hover:bg-white/15 disabled:opacity-35 disabled:cursor-not-allowed';
function Slider({
  name,
  value,
  min,
  max,
  change,
  step = 1,
}: {
  name: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  change: (v: number) => void;
}) {
  return (
    <label className="block min-w-0">
      <span className="mb-1 flex justify-between gap-1 text-xs font-medium text-slate-300">
        {name}
        <span className="font-mono text-cyan-200">{Number(value.toFixed(3))}</span>
      </span>
      <input
        aria-label={name}
        type="range"
        className="block w-full accent-cyan-300"
        value={value}
        min={min}
        max={max}
        step={step}
        onChange={(e) => change(Number(e.target.value))}
      />
    </label>
  );
}
export function Lab({ chapter }: { chapter: Chapter }) {
  const items = chapter.experiments;
  const [index, setIndex] = useState(0);
  const item = items[index],
    kind = item.kind;
  const [s, set] = useState(() => initial(items[0].kind));
  const [playing, play] = useState(false);
  const drag = useRef<{ x: number; y: number; id: number } | null>(null);
  function update(values: Partial<State>) {
    play(false);
    set((prev) => ({ ...prev, ...values }));
  }
  function choose(i: number) {
    setIndex(i);
    play(false);
    set(initial(items[i].kind));
  }
  const turning = ['double', 'left', 'right', 'conjugate'].includes(kind);
  const section = ['slice', 'tip', 'middle', 'truncated', 'flat', 'pair', 'sphere'].includes(kind);
  const puzzle = mazeKinds.includes(kind);
  const higher = ['five', 'eight', 'shell'].includes(kind);
  const curve = ['trefoil', 'lift', 'unknot'].includes(kind);
  const goal = kind === 'path' ? gray[15] : 15;
  const drawing = view(kind, s);
  const available = puzzle ? moves(maze(kind), s.room) : [];
  useEffect(() => {
    if (!playing) return;
    let frame = 0,
      previous = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(60, now - previous);
      if (dt >= 32) {
        previous = now;
        set((prev) => {
          if (turning) return { ...prev, turn: wrap(prev.turn + dt * 0.03) };
          const angles = [...prev.angles];
          angles[3] = wrap(angles[3] + dt * 0.023);
          return { ...prev, angles };
        });
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, turning]);
  const address = (v: number) => v.toString(2).padStart(4, '0');
  const setAngle = (i: number, v: number) => update({ angles: s.angles.map((x, j) => (i === j ? v : x)) });
  return (
    <div
      data-keyboard-scope
      className="overflow-hidden rounded-2xl border border-indigo-300/20 bg-[#0b1125] text-white shadow-xl"
    >
      <div className="flex flex-wrap gap-1 border-b border-white/10 p-2" role="group" aria-label="Experiments">
        {items.map((e, i) => (
          <button
            type="button"
            key={e.name}
            aria-pressed={index === i}
            className={button + ' ' + (index === i ? 'bg-cyan-300/15 text-cyan-200' : 'text-slate-300')}
            onClick={() => choose(i)}
          >
            {e.name}
          </button>
        ))}
      </div>
      <p className="px-5 pt-4 text-sm leading-relaxed text-slate-200">{item.task}</p>
      <div className="relative m-3 overflow-hidden rounded-xl border border-white/10 bg-[radial-gradient(ellipse_at_center,#19284b,#06091a_80%)]">
        <div className="flex items-center justify-between gap-2 px-4 pt-3 font-mono text-xs text-cyan-100">
          <span>{drawing.label}</span>
          <span className="text-slate-400">Drag to orbit</span>
        </div>
        <div
          className="relative h-[clamp(270px,46vw,430px)] touch-none cursor-grab active:cursor-grabbing"
          role="img"
          aria-label={item.name + ' · ' + drawing.label}
          onPointerDown={(e) => {
            drag.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onLostPointerCapture={() => {
            drag.current = null;
          }}
          onPointerMove={(e) => {
            const p = drag.current;
            if (!p || p.id !== e.pointerId) return;
            const dx = (e.clientX - p.x) * 0.5,
              dy = (e.clientY - p.y) * 0.5;
            p.x = e.clientX;
            p.y = e.clientY;
            set((prev) => ({
              ...prev,
              yaw: wrap(prev.yaw + dx + 180) - 180,
              pitch: Math.max(-90, Math.min(90, prev.pitch + dy)),
            }));
          }}
        >
          <Scene
            drawing={{
              ...drawing,
              room: puzzle ? s.room : kind === 'order' ? 0 : undefined,
              goal: puzzle ? goal : undefined,
            }}
          />
        </div>
        <div className="flex items-center justify-between gap-1 px-2 pb-2">
          <div className="flex items-center gap-2 px-2 text-xs text-slate-300">
            <span className="h-2 w-12 rounded-full bg-gradient-to-r from-violet-400 to-teal-300" />
            {kind === 'shell' ? 'Outer to inner' : 'Low to high W'}
          </div>
          <div className="flex">
            {!section && !higher && !puzzle && (
              <button type="button" className={button + ' flex items-center gap-1'} onClick={() => play(!playing)}>
                {playing ? <Pause size={14} /> : <Play size={14} />}
                {playing ? 'Pause' : 'Spin'}
              </button>
            )}
            <button type="button" className={button} onClick={() => choose(index)} aria-label="Reset experiment">
              <RotateCcw size={16} />
            </button>
          </div>
        </div>
      </div>
      <div className="space-y-5 px-5 pb-5">
        {puzzle && (
          <div className="space-y-2">
            <p className="text-sm" role="status">
              White · {address(s.room)}　 Gold · {address(goal)} {s.room === goal ? ' · Solved!' : ''}
            </p>
            <div className="grid grid-cols-4 gap-2">
              {['X', 'Y', 'Z', 'W'].map((axis, i) => {
                const next = s.room ^ (1 << i);
                return (
                  <button
                    type="button"
                    key={axis}
                    className={button + ' bg-white/10'}
                    disabled={!available.includes(next)}
                    onClick={() => update({ room: next })}
                  >
                    {axis}
                    <span className="block font-mono text-xs">{address(next)}</span>
                  </button>
                );
              })}
            </div>
            <p className="text-xs text-slate-300">
              Read bits from right to left, starting with X. Dimmed doors are closed.
            </p>
          </div>
        )}
        {section && (
          <Slider
            name="Slice height"
            min={-1}
            max={1}
            value={s.height}
            step={0.01}
            change={(height) => update({ height })}
          />
        )}
        {turning && (
          <Slider name="Turn (degrees)" min={0} max={360} value={s.turn} change={(turn) => update({ turn })} />
        )}
        {kind === 'cell' && (
          <div className="flex flex-wrap gap-1">
            {['−X', '+X', '−Y', '+Y', '−Z', '+Z', '−W', '+W'].map((name, i) => (
              <button
                type="button"
                key={name}
                className={button + (s.cell === i ? ' bg-cyan-300/20' : '')}
                aria-pressed={s.cell === i}
                onClick={() => update({ cell: i })}
              >
                {name}
              </button>
            ))}
          </div>
        )}
        {kind === 'order' && (
          <button
            type="button"
            className={button + ' bg-white/10'}
            onClick={() => update({ reverse: !s.reverse })}
          >
            Reverse order · {s.reverse ? 'last to first' : 'first to last'}
          </button>
        )}
        {higher && (
          <Slider
            name="Dimensions"
            min={kind === 'shell' ? 2 : 5}
            max={8}
            value={s.dimension}
            change={(dimension) => update({ dimension })}
          />
        )}
        {(curve || kind === 'torus' || kind === 'shell') && (
          <Slider
            name={curve ? 'Deformation' : kind === 'torus' ? 'First circle share' : 'Layer thickness'}
            min={0}
            max={kind === 'shell' ? 0.49 : 1}
            value={s.amount}
            step={0.01}
            change={(amount) => update({ amount })}
          />
        )}
        {!section && !higher && (
          <div className="flex flex-wrap gap-1" aria-label="Projection" role="group">
            {['Orthographic', 'Perspective', 'Stereographic'].map((label, i) => (
              <button
                type="button"
                className={button + (s.mode === i ? ' bg-white/10 text-cyan-200' : '')}
                key={label}
                aria-pressed={s.mode === i}
                onClick={() => update({ mode: i })}
              >
                {label}
              </button>
            ))}
          </div>
        )}
        {!turning && !['flat', 'pair', 'sphere'].includes(kind) && (
          <div className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-3">
            {planes.map((p, i) => (
              <Slider
                key={p}
                name={p + ' °'}
                value={s.angles[i]}
                min={0}
                max={360}
                change={(v) => setAngle(i, v)}
              />
            ))}
          </div>
        )}
        <details>
          <summary className="cursor-pointer text-sm text-slate-300">Camera angles</summary>
          <div className="mt-3 grid grid-cols-2 gap-5">
            <Slider name="Yaw" min={-180} max={180} value={s.yaw} change={(yaw) => update({ yaw })} />
            <Slider name="Pitch" min={-90} max={90} value={s.pitch} change={(pitch) => update({ pitch })} />
          </div>
        </details>
        <div className="rounded-xl bg-white/5 p-4 text-sm leading-relaxed text-slate-200">
          <h3 className="mb-1 font-semibold text-cyan-200">What to notice</h3>
          {item.explanation}
        </div>
      </div>
      <DemoShare
        name="fourth"
        fields={() => [
          choice('experiment', item, items, (v) => choose(items.indexOf(v))),
          ...s.angles.map((x, i) => numeric(planes[i], x, 0, 360, (v) => setAngle(i, v))),
          numeric('yaw', s.yaw, -180, 180, (yaw) => update({ yaw })),
          numeric('pitch', s.pitch, -90, 90, (pitch) => update({ pitch })),
          numeric('height', s.height, -1, 1, (height) => update({ height })),
          numeric('amount', s.amount, 0, 1, (amount) => update({ amount })),
          choice('mode', s.mode, [0, 1, 2], (mode) => update({ mode })),
          choice(
            'room',
            s.room,
            Array.from({ length: 16 }, (_, i) => i),
            (room) => update({ room }),
          ),
          choice('cell', s.cell, [0, 1, 2, 3, 4, 5, 6, 7], (cell) => update({ cell })),
          choice('dimension', s.dimension, [2, 3, 4, 5, 6, 7, 8], (dimension) => update({ dimension })),
          numeric('turn', s.turn, 0, 360, (turn) => update({ turn })),
          choice('reverse', s.reverse, [false, true], (reverse) => update({ reverse })),
        ]}
      />
    </div>
  );
}
