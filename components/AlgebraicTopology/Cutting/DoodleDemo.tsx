'use client';

import { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { countDrawing, isClosed, regionMap, type Dot } from '@/lib/algebraic-topology/doodle';
import { Callout, disc, HUES, INK, Key, Legend, plural, polyline, Stage } from '../shared/kit';

const [GW, GH] = [220, 130];
const closed = (f: (t: number) => Dot, n = 90): Dot[] => {
  const p = Array.from({ length: n }, (_, i) => f((2 * Math.PI * (i + 0.37)) / n));
  return [...p, p[0]];
};
const circle = (x: number, y: number, r: number) => closed((t) => [x + r * 0.6 * Math.cos(t), y + r * Math.sin(t)], 60);
const PRESETS: { id: string; name: string; strokes: Dot[][] }[] = [
  { id: 'flower', name: 'One long curve', strokes: [closed((t) => [0.5 + 0.23 * (Math.cos(2 * t) + 0.62 * Math.cos(3 * t)), 0.5 + 0.27 * (Math.sin(2 * t) - 0.62 * Math.sin(3 * t))], 150)] },
  { id: 'rings', name: 'Three rings', strokes: [circle(0.42, 0.42, 0.26), circle(0.58, 0.42, 0.26), circle(0.5, 0.63, 0.26)] },
  { id: 'apart', name: 'Rings inside rings', strokes: [circle(0.33, 0.5, 0.36), circle(0.33, 0.5, 0.19), circle(0.72, 0.5, 0.28)] },
  { id: 'open', name: 'A curve with ends', strokes: [Array.from({ length: 80 }, (_, i): Dot => { const t = i / 79; return [0.15 + 0.7 * t, 0.5 + 0.3 * Math.sin(9 * t)]; })] },
];
/** Draw anything in one or more strokes. The number of regions is fixed by the loops of the drawing. */
export function DoodleDemo() {
  const [strokes, setStrokes] = useState<Dot[][]>(PRESETS[0].strokes);
  const [preset, setPreset] = useState('flower');
  const [live, setLive] = useState<Dot[] | null>(null);
  const pen = useRef<Dot[]>([]);
  const count = useMemo(() => countDrawing(strokes), [strokes]);
  const map = useMemo(() => regionMap(strokes, GW, GH), [strokes]);
  const visible = map.sizes.filter((n) => n >= 6).length;
  const finish = () => {
    const p = pen.current;
    setLive(null);
    if (p.length < 4) return;
    const [a, b] = [p[0], p[p.length - 1]];
    let stroke = p;
    if (Math.hypot(1.7 * (a[0] - b[0]), a[1] - b[1]) < 0.07) stroke = [...p, a];
    else {
      // An end that stops just short of a line is carried a little way across it.
      const reach = (from: Dot, back: Dot): Dot[] => {
        const d = Math.hypot(from[0] - back[0], from[1] - back[1]) || 1;
        const tip: Dot = [from[0] + ((from[0] - back[0]) / d) * 0.035, from[1] + ((from[1] - back[1]) / d) * 0.035];
        return countDrawing([[from, tip], ...strokes, p.slice(4, -4)]).pieces < strokes.length + 1 ? [tip] : [];
      };
      stroke = [...reach(p[0], p[Math.min(3, p.length - 1)]), ...p, ...reach(b, p[Math.max(0, p.length - 4)])];
    }
    setPreset('');
    setStrokes([...strokes, stroke].slice(-12));
  };
  const ends = strokes.filter((s) => !isClosed(s)).length;
  return (
    <DemoFrame>
      <Stage
        label={`A drawing with ${plural(count.crossings.length, 'crossing')} that makes ${plural(count.regions, 'region')}`}
        height={(w) => Math.min(480, Math.max(260, w * 0.56))}
        draw={(ctx, w, h) => {
          const [bw, bh] = [w / GW, h / GH];
          const outside = map.cells.find((v) => v >= 0) ?? 0;
          for (let y = 0; y < GH; y++) for (let x = 0; x < GW; ) {
            const v = map.cells[y * GW + x];
            let e = x + 1;
            while (e < GW && map.cells[y * GW + e] === v) e++;
            if (v !== outside && v >= 0) {
              ctx.fillStyle = HUES[v % HUES.length];
              ctx.globalAlpha = 0.42;
              ctx.fillRect(x * bw - 1, Math.round(y * bh), (e - x) * bw + 2, Math.round((y + 1) * bh) - Math.round(y * bh));
            }
            x = e;
          }
          ctx.globalAlpha = 1;
          for (const s of [...strokes, ...(live ? [live] : [])]) polyline(ctx, s.map(([x, y]): [number, number] => [x * w, y * h]), INK.loop, 3.5);
          count.crossings.forEach(([x, y]) => disc(ctx, x * w, y * h, 5, INK.law));
          strokes.filter((s) => !isClosed(s)).forEach((s) => [s[0], s[s.length - 1]].forEach(([x, y]) => disc(ctx, x * w, y * h, 4.5, INK.mute)));
        }}
        pointer={{
          start: (x, y, w, h) => {
            pen.current = [[x / w, y / h]];
            setLive(pen.current);
            return 0;
          },
          move: (_, x, y, w, h) => {
            const p: Dot = [Math.max(0.01, Math.min(0.99, x / w)), Math.max(0.01, Math.min(0.99, y / h))];
            const last = pen.current[pen.current.length - 1];
            if (Math.hypot((p[0] - last[0]) * w, (p[1] - last[1]) * h) < 5 || pen.current.length > 500) return;
            pen.current = [...pen.current, p];
            setLive(pen.current);
          },
          end: finish,
        }}
      />
      <DemoControls>
        <OptionGroup aria-label="Ready-made drawings" value={preset} onValueChange={(v) => { setPreset(v); setStrokes(PRESETS.find((p) => p.id === v)!.strokes); }} options={PRESETS.map((p) => ({ value: p.id, label: p.name }))} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => { const r = 0.12 + 0.2 * Math.random(); setPreset(''); setStrokes([...strokes, circle(0.25 + 0.5 * Math.random(), 0.35 + 0.3 * Math.random(), r)].slice(-12)); }}>Drop a ring</ActionButton>
          <ActionButton disabled={!strokes.length} onClick={() => { setPreset(''); setStrokes(strokes.slice(0, -1)); }}>Take back the last stroke</ActionButton>
          <ActionButton disabled={!strokes.length} onClick={() => { setPreset(''); setStrokes([]); }}>Empty page</ActionButton>
        </div>
        <Legend><Key colour={INK.loop}>your strokes</Key><Key colour={INK.law} dot>crossings</Key><Key colour={INK.mute} dot>loose ends</Key></Legend>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={count.loops} label="independent loops in the drawing" tone="amber" />
          <DemoStat value={count.regions} label="regions = loops + 1, with the outside" />
          <DemoStat value={visible} label="regions found by flooding the page" tone="cyan" />
        </div>
        <Callout>{strokes.length === 0 ? 'An empty page is one region. Draw with a finger or the mouse, or drop a ring.' : `${count.edges} stretches − ${count.corners} corners + ${plural(count.pieces, 'piece')} = ${count.loops}. ${ends && count.loops === 0 ? 'A curve with two ends, however wild, never cuts the page if it does not meet itself.' : 'How the drawing sits on the page does not matter. The loops inside it already know how many regions there are.'}`}</Callout>
        <DemoNote>The flood works on a grid of {GW} by {GH} boxes and passes over regions smaller than about six boxes, so it may count fewer. For one closed curve without crossings the answer is 2: that is Jordan’s theorem.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
