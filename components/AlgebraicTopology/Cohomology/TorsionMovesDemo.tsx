'use client';

import { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { cohomologyFrom, dualComplex, groupName, homology, lensComplex, product, projectiveComplex, wordComplex, type ChainComplex } from '@/lib/algebraic-topology/algebra';
import { arrow, Callout, disc, INK, Key, label, LabeledSlider, Legend, LETTER, low, Pair, Panel, signed, SMALL, Stage, sup } from '../shared/kit';

const SPACES: { id: string; name: string; make: (p: number) => ChainComplex }[] = [
  { id: 'disc', name: 'This disc and circle', make: (p) => wordComplex(1, [new Array<number>(p).fill(1)]) },
  { id: 'klein', name: 'Klein bottle', make: () => wordComplex(2, [[1, 2, 1, -2]]) },
  { id: 'p4', name: 'ℝP⁴', make: () => projectiveComplex(4) },
  { id: 'lens', name: 'Lens space L(p)', make: (p) => lensComplex(p) },
  { id: 'both', name: 'ℝP² × L(p)', make: (p) => product(projectiveComplex(2), lensComplex(p)) },
];
/** A disc glued p times round a circle, read forwards for homology and backwards for cohomology. */
export function TorsionMovesDemo() {
  const [p, setP] = useState(3);
  const [v, setV] = useState(1);
  const [t, setT] = useState(4);
  const [id, setId] = useState('disc');
  const c = useMemo(() => SPACES.find((s) => s.id === id)!.make(p), [id, p]);
  const { down, up, same } = useMemo(() => {
    const h = homology(c);
    const direct = homology(dualComplex(c)).reverse();
    return { down: h, up: direct, same: cohomologyFrom(h).every((g, k) => groupName(g) === groupName(direct[k])) };
  }, [c]);
  const left = t - p * v;
  return (
    <DemoFrame>
      <Pair>
        <Panel title={`A disc whose rim runs ${p} time${p === 1 ? '' : 's'} round the circle a`}>
          <Stage
            label={`A rule that gives a the value ${v} gives the disc ${p * v}`}
            height={(w) => Math.min(380, Math.max(280, w * 0.92))}
            draw={(ctx, w, h) => {
              const R = Math.min(w, h) / 2 - 38;
              const at = (a: number, r: number): [number, number] => [w / 2 + r * Math.sin(a), h / 2 - r * Math.cos(a)];
              disc(ctx, w / 2, h / 2, R, left === 0 ? 'rgba(45, 212, 191, 0.35)' : 'rgba(251, 113, 133, 0.28)');
              for (let i = 0; i < p; i++) {
                const [s, e] = [(2 * Math.PI * i) / p, (2 * Math.PI * (i + 1)) / p];
                ctx.strokeStyle = LETTER[0];
                ctx.lineWidth = 5;
                ctx.beginPath();
                ctx.arc(w / 2, h / 2, R, s - Math.PI / 2 + 0.03, e - Math.PI / 2 - 0.03);
                ctx.stroke();
                const m = (s + e) / 2;
                arrow(ctx, ...at(m - 0.05, R), ...at(m + 0.07, R), LETTER[0], 5, 14);
                label(ctx, `a: ${signed(v)}`, ...at(m, R + 20), LETTER[0], 'center');
                disc(ctx, ...at(s, R), 5, INK.law);
              }
              label(ctx, `round the rim: ${p} × ${v < 0 ? `(${signed(v)})` : v} = ${signed(p * v)}`, w / 2, h / 2 - 26, INK.text, 'center');
              label(ctx, `wanted on the disc: ${signed(t)}`, w / 2, h / 2, INK.loop, 'center');
              label(ctx, left === 0 ? 'explained' : `left over: ${signed(left)}`, w / 2, h / 2 + 26, left === 0 ? INK.fill : INK.wrong, 'center');
            }}
          />
        </Panel>
        <Panel title="Homology above, cohomology below">
          <Stage
            label={`Homology ${down.map(groupName).join(', ')}; cohomology ${up.map(groupName).join(', ')}`}
            height={(w) => Math.min(380, Math.max(300, w * 0.92))}
            draw={(ctx, w, h) => {
              const n = down.length;
              const wide = Math.min(80, (w - 16) / n);
              const x0 = (w - wide * n) / 2;
              const most = Math.max(2, ...[...down, ...up].map((g) => g.rank + g.torsion.length));
              const unit = Math.min(30, (h / 2 - 54) / most);
              const base = [h / 2 - 26, h - 26];
              [down, up].forEach((groups, row) => groups.forEach((g, k) => {
                const x = x0 + k * wide;
                [...new Array<number>(g.rank).fill(0), ...g.torsion].forEach((o, i) => {
                  ctx.fillStyle = o ? INK.twist : row ? INK.hollow : INK.space;
                  ctx.fillRect(x + 4, base[row] - (i + 1) * unit + 1, wide - 8, unit - 2);
                  if (!o || unit < 10) return;
                  ctx.fillStyle = '#1b0b2e';
                  ctx.font = `600 ${Math.min(14, unit * 0.8)}px ui-sans-serif, system-ui`;
                  ctx.textAlign = 'center';
                  ctx.textBaseline = 'middle';
                  ctx.fillText(String(o), x + wide / 2, base[row] - (i + 0.5) * unit);
                });
                ctx.fillStyle = INK.axis;
                ctx.fillRect(x + 4, base[row], wide - 8, 1.5);
                label(ctx, row ? `H${sup(k)}` : `H${low(k)}`, x + wide / 2, base[row] + 14, INK.text, 'center', SMALL);
                if (!row && g.torsion.length && k + 1 < n) arrow(ctx, x + wide * 0.62, base[0] + 24, x + wide * 1.35, base[1] - unit * (up[k + 1].rank + up[k + 1].torsion.length) - 6, 'rgba(192, 132, 252, 0.75)', 1.8, 9);
              }));
            }}
          />
        </Panel>
      </Pair>
      <DemoControls>
        <LabeledSlider label="How often the rim runs round" value={p} min={1} max={8} step={1} onValueChange={setP} displayValue={String(p)} />
        <div className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
          <LabeledSlider label="Value of the rule on the loop a" value={v} min={-5} max={5} step={1} onValueChange={setV} displayValue={signed(v)} />
          <LabeledSlider label="Number wanted on the disc" value={t} min={-10} max={10} step={1} onValueChange={setT} displayValue={signed(t)} />
        </div>
        <OptionGroup aria-label="Space in the second picture" value={id} onValueChange={setId} options={SPACES.map((s) => ({ value: s.id, label: s.name }))} />
        <Legend><Key colour={INK.space}>free parts of homology</Key><Key colour={INK.hollow}>free parts of cohomology</Key><Key colour={INK.twist}>cyclic parts</Key></Legend>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={p === 1 ? '0' : `${((t % p) + p) % p} in ℤ/${p}`} label="class in H² of the number wanted on the disc" tone="amber" />
          <DemoStat value={same ? 'same groups' : 'differ'} label="transposed matrices against the universal coefficient theorem" />
        </div>
        <Callout>{p === 1 ? 'A rim that runs round once explains every number on the disc, so nothing is left in H².' : t % p === 0 ? `${signed(t)} is a multiple of ${p}, so a rule on the loop explains it: give a the value ${signed(t / p)}.` : `Rules on the loop explain only multiples of ${p}. ${signed(t)} is not one, so its remainder survives.`} In homology the twist of order {p} sat on the loop, in dimension 1. In cohomology it sits on the disc, in dimension 2.</Callout>
        <DemoNote>The matrix is the same number {p} in both, read as “the rim of the disc is {p}a” or as “a value v on a gives {p}v on the disc”. No rule on the loop alone sees the twist: a rule must give the rim 0, and {p}v = 0 forces v = 0.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
