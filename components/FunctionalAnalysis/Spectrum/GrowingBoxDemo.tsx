'use client';

import { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { boxLevels, endlessSpectrum, POTENTIALS, type PotentialId } from '@/lib/functional-analysis/spectra';
import { Callout, chart, clamp, fmt, INK, Key, label, LabeledSlider, layout, Legend, line, Pair, Panel, SMALL, Stage, trace } from '../shared/kit';
import { useSliced } from '../shared/sliced';

const IDS = Object.keys(POTENTIALS) as PotentialId[];
const TOP = 8;
const LOW = -4.2;
/** The chart of all lengths, with room at its side for the spectrum without walls. */
const AXES = { x: [2, 40] as const, y: [LOW, TOP] as const, xTicks: [10, 20, 30, 40], yTicks: [-4, 0, 4, 8], yName: 'energy', xName: 'length of the box', right: 58 };
const LENGTHS = Array.from({ length: 77 }, (_, i) => 2 + i / 2);
const SAYS: Record<PotentialId, string> = {
  empty: 'The levels crowd together until every number from 0 up is as near to a level as you like. Without walls the spectrum is all of them, and not one is an eigenvalue: a wave that goes on for ever has no finite length.',
  well: 'Two levels stay put below 0, however far away the walls are: these are true eigenvalues, with waves that die away outside the well. Above 0 the levels crowd together into a continuous stretch.',
  crystal: 'The levels gather in bands with gaps between them, and the gaps stay open however long the row is. A level that crosses a gap as the box grows belongs to a wave clinging to a wall, and has no part in the spectrum of the endless row. Bands and gaps are why some crystals conduct and others don’t.',
  bowl: 'The bowl holds every wave in by itself, so the walls soon stop mattering and all the levels stay apart for ever. This operator has nothing but eigenvalues.',
  mess: 'Nothing repeats here, and the levels keep shuffling as the box grows. For ground that varies without a pattern, the kind of spectrum is a hard question, so no strip stands beside the picture.',
};
export function GrowingBoxDemo() {
  const [id, setId] = useState<PotentialId>('crystal');
  const [k, setK] = useState(36);
  const L = LENGTHS[k];
  const { value: all } = useSliced(function* () {
    const out: number[][] = [];
    for (const l of LENGTHS) {
      out.push(boxLevels(id, l, TOP, 80));
      yield out.slice();
    }
  }, id);
  const levels = useMemo(() => boxLevels(id, L, TOP, 80), [id, L]);
  const V = POTENTIALS[id].at;
  const endless = useMemo(() => endlessSpectrum(id, TOP), [id]);
  const gaps = levels.slice(1).map((v, i) => v - levels[i]);
  const widest = gaps.length ? Math.max(...gaps) : 0;
  const pick = (px: number, w: number, h: number) => setK(clamp(Math.round((layout(w, h, AXES).atX(px) - 2) * 2), 0, LENGTHS.length - 1));
  return (
    <DemoFrame>
      <Pair>
        <Panel title={`A box of length ${L}, and its levels`} tone={INK.one}>
          <Stage
            label={`${levels.length} levels in a box of length ${L}`}
            height={(w) => clamp(w * 0.85, 260, 360)}
            draw={(ctx, w, h) => {
              const c = chart(ctx, w, h, { x: [-20, 20], y: [LOW, TOP], xTicks: [-20, -10, 0, 10, 20], yTicks: [-4, 0, 4, 8], yName: 'energy', xName: 'place' });
              for (const e of levels) line(ctx, c.X(-L / 2), c.Y(e), c.X(L / 2), c.Y(e), INK.one, 1);
              c.curve(trace((x) => V(x), -L / 2, L / 2, 500), INK.crowd, 2);
              for (const s of [-1, 1]) line(ctx, c.X((s * L) / 2), c.top, c.X((s * L) / 2), c.bottom, INK.exact, 3);
            }}
          />
        </Panel>
        <Panel title="The levels for every length of the box. Drag across" tone={INK.crowd}>
          <Stage<number>
            label="Levels against the length of the box"
            height={(w) => clamp(w * 0.85, 260, 360)}
            pointer={{ start: (px, _y, w, h) => { pick(px, w, h); return 0; }, move: (px, _y, _s, w, h) => pick(px, w, h) }}
            draw={(ctx, w, h) => {
              const c = chart(ctx, w, h, AXES);
              if (endless) {
                const x = w - 28;
                line(ctx, x, c.top, x, c.bottom, INK.grid, 12);
                for (const [lo, hi] of endless.bands) {
                  c.inside(() => {
                    ctx.fillStyle = 'rgba(45, 212, 191, 0.1)';
                    ctx.fillRect(c.left, c.Y(hi), c.right - c.left, c.Y(lo) - c.Y(hi));
                  });
                  line(ctx, x, c.Y(lo), x, Math.min(c.Y(hi), c.Y(lo) - 2), INK.out, 12);
                }
                for (const e of endless.points) line(ctx, x - 8, c.Y(e), x + 8, c.Y(e), INK.out, 3);
                label(ctx, 'no walls', x, c.top - 12, INK.out, 'center', SMALL);
              }
              const most = all?.length ?? 0;
              for (let q = 0; q < 80; q++) {
                const pts: [number, number][] = [];
                for (let i = 0; i < most; i++) if (all![i][q] !== undefined) pts.push([LENGTHS[i], all![i][q]]);
                if (!pts.length) break;
                c.curve(pts, INK.crowd, 1.1);
              }
              c.upright(L, INK.one, [], 2);
              for (const e of levels) c.dot(L, e, INK.one, 2.4);
            }}
          />
        </Panel>
      </Pair>
      <DemoControls>
        <Legend>
          <Key colour={INK.one}>levels in this box</Key>
          <Key colour={INK.crowd}>the ground they live on; the levels as the box grows</Key>
          {endless ? <Key colour={INK.out}>spectrum of the endless problem: bars for stretches, lines for eigenvalues</Key> : null}
        </Legend>
        <OptionGroup aria-label="Ground" value={id} onValueChange={setId} options={IDS.map((q) => ({ value: q, label: POTENTIALS[q].name }))} />
        <LabeledSlider label="Length of the box" value={L} min={2} max={40} step={0.5} onValueChange={(v) => setK(Math.round((v - 2) * 2))} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={levels.length} label={`levels below ${TOP}`} />
          <DemoStat value={levels.length ? fmt(levels[0], 3) : 'none'} label="lowest level" />
          <DemoStat value={gaps.length ? fmt(widest, 2) : '—'} label="widest gap between neighbours" />
        </div>
        <Callout>{L < 12 ? <>In a short box the levels are few and far between. Pull the walls apart and watch where they go.</> : SAYS[id]}</Callout>
        <DemoNote>The operator is −<em>u</em>″ + V<em>u</em> with <em>u</em> = 0 at both walls, worked out on points 0.1 apart. No box is infinite. The strip marked “no walls” is worked out separately: exactly for no ground, the well and the bowl, and for the row of wells from a single cell, by a theorem that goes back to Gaston Floquet. It is cut off at energy {TOP}, but goes on for ever.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
