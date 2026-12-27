'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { eulerIntegral } from '@/lib/algebraic-topology/counting';
import { random } from '@/lib/polytopes/vec';
import { Callout, fmt, Grip, INK, LabeledSlider, plural, signed, Stage } from '../shared/kit';
import { blendHex } from '../shared/draw';

/** The field is 120 by 72, with two sensors along each unit of length. */
const [WIDE, HIGH, FINE] = [120, 72, 2];
const [W, H] = [WIDE * FINE, HIGH * FINE];
interface Target { x: number; y: number; r: number }
const make = (seed: number, n: number): Target[] => {
  const rnd = random(seed);
  return Array.from({ length: n }, () => ({ x: 16 + 88 * rnd(), y: 14 + 44 * rnd(), r: 8 + 7 * rnd() }));
};
const colour = (n: number) => (n === 0 ? '#10162b' : blendHex('#5b1230', '#fecdd3', Math.min(1, (n - 1) / 5)));
/** A field of sensors that can count but not tell things apart. The Euler integral says how many things there are. */
export function SensorsDemo() {
  const [targets, setTargets] = useState(() => make(5, 9));
  const [seed, setSeed] = useState(5);
  const [rings, setRings] = useState<'disc' | 'ring'>('disc');
  const [reveal, setReveal] = useState(false);
  const [pick, setPick] = useState(1);
  const count = useMemo(() => {
    const c = new Uint8Array(W * H);
    for (const t of targets) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const d = Math.hypot((x + 0.5) / FINE - t.x, (y + 0.5) / FINE - t.y);
      if (d < t.r && (rings === 'disc' || d > t.r - 3.6)) c[y * W + x]++;
    }
    return c;
  }, [targets, rings]);
  const { layers, total } = useMemo(() => eulerIntegral(count, W, H), [count]);
  const sum = count.reduce((a, b) => a + b, 0);
  const size = (n: number) => setTargets((t) => (n < t.length ? t.slice(0, n) : [...t, ...make(seed + 77 + n, n).slice(t.length)]));
  const level = Math.min(pick, Math.max(1, layers.length));
  const truth = rings === 'disc' ? targets.length : 0;
  return (
    <DemoFrame>
      <Stage
        label={`${W * H} sensors watching ${targets.length} things`}
        height={(w) => (w * HIGH) / WIDE}
        draw={(ctx, w) => {
          const k = w / W;
          // Sensors in a row that hear the same are painted in one go.
          for (let y = 0; y < H; y++) for (let x = 0; x < W; ) {
            const from = x;
            while (x < W && count[y * W + x] === count[y * W + from]) x++;
            ctx.fillStyle = colour(count[y * W + from]);
            ctx.fillRect(from * k, y * k, (x - from) * k + 0.5, k + 0.5);
          }
          // The edge of the chosen layer.
          ctx.strokeStyle = INK.loop;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          const on = (x: number, y: number) => x >= 0 && y >= 0 && x < W && y < H && count[y * W + x] >= level;
          for (let y = 0; y <= H; y++) for (let x = 0; x <= W; x++) {
            if (on(x, y) !== on(x - 1, y)) {
              ctx.moveTo(x * k, y * k);
              ctx.lineTo(x * k, (y + 1) * k);
            }
            if (on(x, y) !== on(x, y - 1)) {
              ctx.moveTo(x * k, y * k);
              ctx.lineTo((x + 1) * k, y * k);
            }
          }
          ctx.stroke();
          if (reveal) for (const t of targets) {
            ctx.strokeStyle = INK.law;
            ctx.beginPath();
            ctx.arc(t.x * FINE * k, t.y * FINE * k, t.r * FINE * k, 0, 2 * Math.PI);
            ctx.stroke();
          }
        }}
        overlay={(w) => (reveal ? targets.map((t, i) => {
          const k = w / WIDE;
          const go = (x: number, y: number) => setTargets((l) => l.map((q, j) => (j === i ? { ...q, x: Math.max(t.r + 1, Math.min(WIDE - t.r - 1, x)), y: Math.max(t.r + 1, Math.min(HIGH - t.r - 1, y)) } : q)));
          return <Grip key={i} x={t.x * k} y={t.y * k} size={11} colour={INK.law} name={`Thing ${i + 1}`} value={`${fmt(t.x, 0)}, ${fmt(t.y, 0)}`} onMove={(px, py) => go(px / k, py / k)} onNudge={(dx, dy) => go(t.x + dx, t.y - dy)} />;
        }) : null)}
      />
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup aria-label="What is out there" value={rings} onValueChange={setRings} options={[{ value: 'disc', label: 'Each covers a disc' }, { value: 'ring', label: 'Each covers a ring' }]} />
          <ActionButton primary onClick={() => { const s = seed + 1; setSeed(s); setTargets(make(s, 3 + ((s * 7) % 11))); setReveal(false); }}>A new secret number</ActionButton>
          <ToggleButton pressed={reveal} onPressedChange={setReveal}>Show the things</ToggleButton>
        </div>
        {reveal && <LabeledSlider label="How many there are" value={targets.length} min={1} max={14} onValueChange={size} />}
        <LabeledSlider label="Layer outlined in yellow" value={level} min={1} max={Math.max(1, layers.length)} onValueChange={setPick} displayValue={`at least ${level} heard`} />
        <div className="overflow-x-auto">
          <table className="text-sm">
            <tbody>
              <tr className="text-xs text-muted-foreground"><th className="pr-4 text-left font-normal">heard at least</th>{layers.map((_, i) => <td key={i} className={`px-2 text-center font-mono ${i + 1 === level ? 'text-foreground' : ''}`}>{i + 1}</td>)}<td className="px-2">together</td></tr>
              <tr><th className="pr-4 text-left text-xs font-normal text-muted-foreground">pieces − holes</th>{layers.map((v, i) => <td key={i} className="px-2 text-center font-mono text-foreground">{signed(v)}</td>)}<td className="px-2 text-center font-mono font-bold text-module">{signed(total)}</td></tr>
            </tbody>
          </table>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={signed(total)} label="the sum over all layers" tone="amber" />
          <DemoStat value={sum.toLocaleString('en-US')} label="all readings added up, which says little" />
        </div>
        <Callout>
          {rings === 'ring' ? 'A ring has one piece and one hole, 1 − 1 = 0, so rings are invisible to this way of counting. The method needs things whose footprint has a known number that is not zero.'
            : total === truth ? <>Nobody in the field knows which sound came from where. Take each layer, count its pieces minus its holes, and add: {signed(total)}.{reveal ? ` There are ${plural(targets.length, 'thing')} indeed. Drag them over one another.` : ' Now look whether that is right.'}</>
              : `The sum is ${signed(total)}, but there are ${targets.length}. Two edges run so close together here that the gap falls between the sensors. With a finer field it would come out right.`}
        </Callout>
        <DemoNote>There are {(W * H).toLocaleString('en-US')} sensors, and the brighter a place, the more things are heard there. Yuliy Baryshnikov and Robert Ghrist described this in 2009. It works because pieces − holes behaves like an area: for two overlapping shapes, both numbers together make the number of the union plus the number of the overlap.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
