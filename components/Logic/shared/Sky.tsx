'use client';

import React, { useMemo, useState } from 'react';
import { useSinglePointerDrag } from '@/hooks/useSinglePointerDrag';
import { NEAR, RADIUS, type Thing } from '@/lib/logic/sky';
import { PixelSvg } from './kit';
import { INK } from './palette';
import { holdStill } from '@/components/Functions/shared/Plot';

const clampTo = (v: number) => Math.max(5, Math.min(95, Math.round(v * 10) / 10));
const SIZE = ['', 'small', 'medium', 'large'];
export const thingName = (t: Thing, i: number) => t.name ?? String(i + 1);
export const thingText = (t: Thing, i: number) => `${SIZE[t.size]} ${t.body} ${thingName(t, i)}`;

export function Body({ t, r }: { t: Thing; r: number }) {
  if (t.body === 'sun')
    return (
      <g>
        <circle r={r * 1.75} fill="#fbbf24" opacity={0.13} />
        {Array.from({ length: 12 }, (_, k) => <path key={k} d={`M0,${-r * 1.12}L${r * 0.13},${-r * 1.02}L0,${-r * (k % 2 ? 1.38 : 1.55)}L${-r * 0.13},${-r * 1.02}Z`} transform={`rotate(${k * 30})`} fill="#fbbf24" />)}
        <circle r={r} fill="#fcd34d" />
        <circle cx={-r * 0.25} cy={-r * 0.3} r={r * 0.45} fill="#fef3c7" opacity={0.7} />
      </g>
    );
  if (t.body === 'moon')
    return (
      <g>
        <circle r={r * 1.35} fill="#cbd5e1" opacity={0.1} />
        <circle r={r} fill="#334155" />
        <path d={`M${r * 0.35},${-r * 0.94}A${r},${r} 0 1 0 ${r * 0.35},${r * 0.94}A${r * 1.05},${r * 1.05} 0 0 1 ${r * 0.35},${-r * 0.94}Z`} fill="#e2e8f0" />
        <circle cx={-r * 0.55} cy={r * 0.2} r={r * 0.13} fill="#94a3b8" />
      </g>
    );
  return (
    <g>
      <path d={`M${r * 0.2},${-r * 0.8}Q${r * 2},${-r * 1.5} ${r * 2.9},${-r * 2.1}Q${r * 1.9},${-r * 0.6} ${r * 0.8},${r * 0.35}Z`} fill="#38bdf8" opacity={0.42} />
      <circle r={r * 0.92} fill="#7dd3fc" />
      <path d={`M0,${-r * 0.7}L${r * 0.6},0L0,${r * 0.7}L${-r * 0.6},0Z`} fill="#e0f2fe" opacity={0.85} />
    </g>
  );
}

/** The sky the sentences are about. Things can be dragged, or moved with the arrow keys. */
export function Sky({ things, onMove, picked, onPick, marks, ring, label = 'The sky', locked = false }: { things: readonly Thing[]; onMove?: (i: number, x: number, y: number) => void; picked?: number | null; onPick?: (i: number | null) => void; /** Colored halos, with a note for each. */ marks?: ReadonlyMap<number, { ink: string; text?: string }>; ring?: number | null; label?: string; locked?: boolean }) {
  const [held, setHeld] = useState<number | null>(null);
  const stars = useMemo(() => Array.from({ length: 70 }, (_, i) => ({ x: (i * 61.8) % 100, y: (i * 37.7 + ((i * i) % 13)) % 100, r: 0.4 + (i % 5) * 0.18 })), []);
  const drag = useSinglePointerDrag<{ i: number; k: number; x: number; y: number; sx: number; sy: number }, SVGGElement>({
    onStart: (e) => {
      const i = Number(e.currentTarget.dataset.thing);
      onPick?.(i);
      if (locked || !onMove) return null;
      const box = e.currentTarget.ownerSVGElement!.getBoundingClientRect();
      setHeld(i);
      return { i, k: 100 / (box.width || 1), x: things[i].x, y: things[i].y, sx: e.clientX, sy: e.clientY };
    },
    onMove: (e, s) => onMove?.(s.i, clampTo(s.x + (e.clientX - s.sx) * s.k), clampTo(s.y - (e.clientY - s.sy) * s.k)),
    onEnd: () => setHeld(null),
    onCancel: (s) => {
      setHeld(null);
      onMove?.(s.i, s.x, s.y);
    },
  });
  const around = held ?? ring ?? null;
  return (
    <div data-keyboard-scope className="overflow-hidden rounded-lg" style={{ background: 'linear-gradient(#0b1030, #131a3d 70%, #1b2350)' }}>
      <PixelSvg height={(w) => w} label={`${label}: ${things.length ? things.map((t, i) => thingText(t, i)).join(', ') : 'nothing in it'}`}>
        {(w) => {
          const u = w / 100;
          return (
            <>
              <rect width={w} height={w} fill="transparent" onPointerDown={() => onPick?.(null)} />
              {stars.map((s, i) => <circle key={i} cx={s.x * u} cy={s.y * u} r={s.r} fill="#c7d2fe" opacity={0.45} />)}
              {around !== null && things[around] && <circle cx={things[around].x * u} cy={(100 - things[around].y) * u} r={NEAR * u} fill="rgba(253,224,71,0.05)" stroke={INK.picked} strokeDasharray="4 6" opacity={0.7} pointerEvents="none" />}
              {things.map((t, i) => {
                const r = RADIUS[t.size] * u;
                const mark = marks?.get(i);
                return (
                  <g key={i} ref={holdStill} data-thing={i} transform={`translate(${t.x * u} ${(100 - t.y) * u})`} role="button" tabIndex={0} aria-label={`${thingText(t, i)}${mark?.text ? `, ${mark.text}` : ''}${locked || !onMove ? '' : '. Arrow keys move it.'}`} aria-pressed={picked === i} className="focus:outline-none focus-visible:[outline:2px_solid_#fde047]" style={{ cursor: locked || !onMove ? 'pointer' : 'grab', touchAction: 'pinch-zoom' }} {...drag}
                    onKeyDown={(e) => {
                      const d = ({ ArrowLeft: [-3, 0], ArrowRight: [3, 0], ArrowUp: [0, 3], ArrowDown: [0, -3] } as Record<string, [number, number]>)[e.key];
                      if (d && onMove && !locked) onMove(i, clampTo(t.x + d[0]), clampTo(t.y + d[1]));
                      else if (e.key === 'Enter' || e.key === ' ') onPick?.(i);
                      else return;
                      e.preventDefault();
                    }}>
                    <circle r={Math.max(22, r * 1.5)} fill="transparent" />
                    {mark && <circle r={r * 1.55 + 5} fill="none" stroke={mark.ink} strokeWidth={4} />}
                    {picked === i && <circle r={r * 1.55 + 10} fill="none" stroke={INK.picked} strokeWidth={2.5} strokeDasharray="6 4" />}
                    <Body t={t} r={r} />
                    <text y={r * 1.3 + 15} textAnchor="middle" fontSize={13} fontWeight={700} fontFamily="ui-monospace, monospace" fill={INK.text} stroke="#0b1030" strokeWidth={3} paintOrder="stroke">{thingName(t, i)}{mark?.text ? ` ${mark.text}` : ''}</text>
                  </g>
                );
              })}
            </>
          );
        }}
      </PixelSvg>
    </div>
  );
}
