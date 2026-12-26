'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { approaches, breaking, closedOrbit, residue, valueOf } from '@/lib/chaos/islands';
import { Callout, chart, clamp, fmt, INK, Key, LabeledSlider, Legend, Pair, Panel, Stage, tens, TextField } from '../shared/kit';

const LARGEST = 150;
const SAVED = ['1', '2', '3', '51', '12'];
function digitsOf(text: string): number[] | { problem: string } {
  const t = text.replace(/[\s,.;]/g, '');
  if (!t) return { problem: 'Type some digits from 1 to 9.' };
  if (/[^1-9]/.test(t)) return { problem: 'Only digits from 1 to 9, please.' };
  if (t.length > 8) return { problem: 'Keep it to 8 digits.' };
  return [...t].map(Number);
}
/** The curve that holds out longest against the kicks, and the closed orbits that tell when it breaks. */
export function LastCurveDemo() {
  const [text, setText] = useState('1');
  const [K, setK] = useState(0.95);
  const [tried, setTried] = useState<{ word: string; at: number; value: number }[]>([]);
  const parsed = digitsOf(text);
  const word = Array.isArray(parsed) ? parsed.join('') : '1';
  const { list, value, best, threshold } = useMemo(() => {
    const d = [...word].map(Number);
    const list = approaches(d, LARGEST);
    const best = list[list.length - 1];
    return { list, best, value: valueOf(d), threshold: breaking(best) };
  }, [word]);
  const rows = useMemo(() => list.map((r) => ({ q: r.q, r: residue(r, K) })), [list, K]);
  const orbit = useMemo(() => closedOrbit(best, K), [best, K]);
  const last = rows[rows.length - 1].r;
  const whole = threshold === null ? null : K < threshold;
  const name = (w: string) => `${[...w].join(', ')}, ${w[w.length - 1]}, …`;
  const keep = () => {
    if (threshold !== null && !tried.some((t) => t.word === word)) setTried((l) => [...l, { word, at: threshold, value }].slice(-8));
  };
  return (
    <DemoFrame>
      <Pair>
        <Panel title={`A closed orbit of ${best.q} kicks, standing in for the curve`}>
          <Stage
            label="Points of a long closed orbit close to the chosen curve"
            height={(w) => clamp(w * 0.8, 260, 360)}
            draw={(ctx, w, h) => {
              const mid = value;
              const c = chart(ctx, w, h, { x: [0, 1], y: [mid - 0.3, mid + 0.3], xTicks: [0, 0.5, 1], yTicks: [mid - 0.2, mid, mid + 0.2], yText: (v) => fmt(v), xName: 'angle, in turns', yName: 'turns per kick' });
              for (const [x, y] of orbit ?? []) for (const k of [-1, 0, 1]) c.dot(x, y + k, whole ? INK.calm : INK.limit, 2.6);
            }}
          />
        </Panel>
        <Panel title="How shaky are the closed orbits beside it?">
          <Stage
            label="Residues of the closed orbits against their length, with the critical value one quarter"
            height={(w) => clamp(w * 0.8, 260, 360)}
            draw={(ctx, w, h) => {
              const c = chart(ctx, w, h, { x: [0.9, 200], y: [1e-5, 1e5], logX: true, logY: true, xTicks: [1, 3, 10, 30, 100], yTicks: [1e-4, 1e-2, 1, 100, 1e4], yText: tens, xName: 'kicks in the closed orbit', yName: 'Greene’s residue' });
              c.level(0.25, INK.theory);
              const pts = rows.filter((r) => r.r !== null && r.r > 0).map((r): [number, number] => [r.q, r.r!]);
              c.curve(pts, whole ? INK.calm : INK.limit, 1.8);
              pts.forEach((p) => c.dot(...p, whole ? INK.calm : INK.limit, 4));
            }}
          />
        </Panel>
      </Pair>
      <DemoControls>
        <Legend>
          <Key colour={INK.calm} dot>the curve should be whole</Key>
          <Key colour={INK.limit} dot>it should be broken</Key>
          <Key colour={INK.theory} dashed>one quarter</Key>
        </Legend>
        <TextField label="Digits of the curve’s continued fraction; the last one is repeated for ever" value={text} onChange={setText} problem={Array.isArray(parsed) ? null : parsed.problem} mono />
        <div className="flex flex-wrap gap-2">
          {SAVED.map((s) => <ActionButton key={s} onClick={() => setText(s)}>{name(s)}</ActionButton>)}
        </div>
        <LabeledSlider label="Strength of the kicks" value={K} min={0.3} max={1.2} step={0.001} displayValue={fmt(K, 3)} onValueChange={setK} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={fmt(value, 5)} label={<>turns per kick: 1/({[...word].slice(0, 3).join(' + 1/(')} + …</>} />
          <DemoStat value={threshold === null ? 'not found' : fmt(threshold, 4)} label="this curve breaks at about" />
        </div>
        {tried.length ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead><tr className="text-xs text-muted-foreground"><th className="py-1 pr-3 font-medium">Digits</th><th className="py-1 pr-3 font-medium">Turns per kick</th><th className="py-1 font-medium">Breaks at</th></tr></thead>
              <tbody>{[...tried].sort((a, b) => b.at - a.at).map((t) => <tr key={t.word} className="border-t"><td className="py-1 pr-3">{name(t.word)}</td><td className="py-1 pr-3 tabular-nums">{fmt(t.value, 4)}</td><td className="py-1 tabular-nums">{fmt(t.at, 4)}</td></tr>)}</tbody>
            </table>
          </div>
        ) : null}
        <ActionButton onClick={keep} disabled={threshold === null || tried.some((t) => t.word === word)}>Write this one down</ActionButton>
        <Callout>
          {whole === null
            ? 'For this list the closed orbits could not be followed far enough to tell. Try smaller digits.'
            : whole
              ? `Along the row the residues sink ${last !== null && last < 0.25 ? 'below one quarter' : 'in the end'}, so nearby orbits are safe and the curve should still be whole. It is a fence that nothing in the plane can cross.`
              : 'The residues grow along the row. The closed orbits nearby have lost their hold, and the points gather in clumps with gaps between them. The fence has holes.'}{' '}
          {/^1+$/.test(word) ? 'All ones is the golden ratio’s fraction, and no other is known to hold out longer.' : 'Compare it with all ones.'}
        </Callout>
        <DemoNote>John Greene’s method (1979), with closed orbits of up to {LARGEST} kicks. With longer orbits, the threshold for all ones comes out as 0.971635. That this is where the last curve breaks is supported by strong numerical evidence and by computer-assisted proofs near it, not by a full proof.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
