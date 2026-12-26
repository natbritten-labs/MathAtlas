'use client';

import { useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote } from '@/components/shared/DemoControls';
import { useSinglePointerDrag } from '@/hooks/useSinglePointerDrag';
import { weigh } from '@/lib/number-systems/bases';
import { BOLD, Callout, clamp, fade, INK, Key, label, LabeledSlider, Legend, line, roundRect, SMALL, stamp, Stage, useGlide } from '../shared/kit';

const WEIGHTS = [1, 3, 9, 27, 81];
type Pan = -1 | 0 | 1;
const SIZE = [24, 28, 32, 37, 42];
/** Where a weight sits: in the tray below, on the pan with the load (−1), or on the free pan (1). */
function spots(w: number, h: number, pans: readonly Pan[], tilt: number): { x: number; y: number }[] {
  const arm = Math.min(w * 0.29, 190);
  const pan = (side: -1 | 1) => ({ x: w / 2 + side * arm * Math.cos(tilt), y: 78 + side * arm * Math.sin(tilt) + 92 });
  const used = { [-1]: 0, [1]: 0 } as Record<number, number>;
  const total = (s: number) => pans.reduce<number>((t, p, i) => t + (p === s ? SIZE[i] + 3 : 0), 0);
  return pans.map((p, i) => {
    if (p === 0) return { x: (w * (i + 0.7)) / (WEIGHTS.length + 0.4), y: h - 28 };
    const c = pan(p);
    const x = c.x - total(p) / 2 + used[p] + (SIZE[i] + 3) / 2;
    used[p] += SIZE[i] + 3;
    return { x, y: c.y - SIZE[i] / 2 };
  });
}
function Weight({ x, y, i, pan, onDrop, onCycle }: { x: number; y: number; i: number; pan: Pan; onDrop: (x: number, y: number) => void; onCycle: (d: 1 | -1) => void }) {
  const [shift, setShift] = useState<[number, number] | null>(null);
  const drag = useSinglePointerDrag<{ x: number; y: number; far: boolean }, HTMLButtonElement>({
    onStart: (e) => ({ x: e.clientX, y: e.clientY, far: false }),
    onMove: (e, s) => { const d: [number, number] = [e.clientX - s.x, e.clientY - s.y]; if (Math.hypot(...d) > 5) s.far = true; if (s.far) setShift(d); },
    onEnd: (s) => { if (s.far && shift) onDrop(x + shift[0], y + shift[1]); else onCycle(1); setShift(null); },
    onCancel: () => setShift(null),
  });
  const s = SIZE[i];
  const [dx, dy] = shift ?? [0, 0];
  return (
    <button
      type="button"
      aria-label={`Weight ${WEIGHTS[i]}, ${pan === 0 ? 'not in use' : pan === 1 ? 'on the free pan' : 'beside the load'}`}
      className="absolute flex cursor-grab items-center justify-center rounded-md border-2 text-sm font-semibold outline-none focus-visible:ring-2 focus-visible:ring-white active:cursor-grabbing"
      style={{ left: x + dx - s / 2, top: y + dy - s / 2, width: s, height: s, touchAction: 'pinch-zoom', color: '#0a0a1a', borderColor: '#0a0a1a', background: pan === -1 ? INK.bad : pan === 1 ? INK.good : '#94a3b8' }}
      onKeyDown={(e) => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); onCycle(e.key === 'ArrowRight' ? 1 : -1); } else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onCycle(1); } }}
      {...drag}
    >
      {WEIGHTS[i]}
    </button>
  );
}
export function ScalesDemo() {
  const [load, setLoad] = useState(16);
  const [pans, setPans] = useState<Pan[]>([0, 0, 0, 1, 0]);
  const pull = WEIGHTS.reduce((s, w, i) => s + w * pans[i], 0);
  const off = pull - load;
  const tilt = useGlide(clamp(off / 40, -0.24, 0.24), 5);
  const set = (i: number, p: Pan) => setPans((v) => v.map((o, k) => (k === i ? p : o)));
  const H = 330;
  const numeral = pans.slice().reverse().map((p) => (p < 0 ? 'T' : String(p))).join('').replace(/^0+(?=.)/, '');
  const [free, beside] = [WEIGHTS.filter((_, i) => pans[i] === 1), WEIGHTS.filter((_, i) => pans[i] === -1)];
  return (
    <DemoFrame>
      <Stage
        height={() => H}
        label={`Scales. The load weighs ${load}. On the free pan: ${free.join(', ') || 'nothing'}. Beside the load: ${beside.join(', ') || 'nothing'}. ${off === 0 ? 'Balanced.' : off > 0 ? 'The free pan is too heavy.' : 'The load is too heavy.'}`}
        draw={(ctx, w, h) => {
          const arm = Math.min(w * 0.29, 190);
          line(ctx, w / 2, 78, w / 2, 236, INK.faint, 6);
          line(ctx, w / 2 - 44, 238, w / 2 + 44, 238, INK.faint, 6);
          const end = (s: -1 | 1): [number, number] => [w / 2 + s * arm * Math.cos(tilt), 78 + s * arm * Math.sin(tilt)];
          line(ctx, ...end(-1), ...end(1), off === 0 ? INK.good : INK.exact, 5);
          for (const s of [-1, 1] as const) {
            const [x, y] = end(s);
            const half = Math.min(78, w * 0.2);
            line(ctx, x, y, x - half, y + 92, INK.faint, 1.4);
            line(ctx, x, y, x + half, y + 92, INK.faint, 1.4);
            line(ctx, x - half, y + 93, x + half, y + 93, s < 0 ? INK.one : INK.two, 5);
          }
          // The load stands on its pan above any weights put beside it.
          const [x, y] = end(-1);
          const size = 34 + load / 6;
          const lift = pans.includes(-1) ? 45 : 0;
          roundRect(ctx, x - size / 2, y + 92 - lift - size * 0.72, size, size * 0.72, 8);
          ctx.fillStyle = INK.one;
          ctx.fill();
          stamp(ctx, String(load), x, y + 92 - lift - size * 0.36, '#0a0a1a', BOLD);
          label(ctx, off === 0 ? 'balanced' : off > 0 ? `free pan too heavy by ${off}` : `load too heavy by ${-off}`, w / 2, 22, off === 0 ? INK.good : INK.text, 'center', BOLD);
          ctx.fillStyle = fade(INK.exact, 0.05);
          ctx.fillRect(0, h - 56, w, 56);
          label(ctx, 'weights not in use', 8, h - 64, INK.dim, 'left', SMALL);
        }}
        overlay={(w, h) => spots(w, h, pans, tilt).map((p, i) => (
          <Weight key={i} x={p.x} y={p.y} i={i} pan={pans[i]} onCycle={(d) => set(i, ((((pans[i] + 1 + d) % 3) + 3) % 3 - 1) as Pan)} onDrop={(x, y) => set(i, y > h - 70 ? 0 : x < w / 2 ? -1 : 1)} />
        ))}
      />
      <Legend>
        <Key colour={INK.one}>the load</Key>
        <Key colour={INK.good}>counts as +1</Key>
        <Key colour={INK.bad}>beside the load: counts as −1</Key>
      </Legend>
      <DemoControls>
        <LabeledSlider label="The load" value={load} min={1} max={121} onValueChange={setLoad} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setPans(weigh(load, 5) as Pan[])}>Balance it for me</ActionButton>
          <ActionButton onClick={() => setPans([0, 0, 0, 0, 0])}>Clear the pans</ActionButton>
        </div>
        <Callout tone={off === 0 ? 'emerald' : undefined}>
          {off === 0 ? <><strong>{load} = {free.join(' + ')}{beside.length ? ` − ${beside.join(' − ')}` : ''}.</strong> Write 1 for a weight on the free pan, T for one beside the load and 0 for one not in use, the heaviest first, and you have {load} in balanced ternary: {numeral}. It is the only way to do it.</>
            : 'Drag a weight to a pan, or tap it to send it round: free pan, beside the load, back to the tray. A weight beside the load works against you, and that is just what is needed when the others weigh too much.'}
        </Callout>
        <DemoNote>With five weights 1, 3, 9, 27, 81 there are 3<sup>5</sup> = 243 ways to place them. They balance every load from −121 to 121, each in one way, where a negative load is one standing on the other pan. No other five weights reach further without a gap. The numerals with 1, 0 and T are what the Soviet computer Setun calculated with from 1958.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
