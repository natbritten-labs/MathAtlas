'use client';

import { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { misfit, universeOf } from '@/lib/cosmology/fits';
import { dimming, supernovaChi2 } from '@/lib/relativity/cosmology';
import { UNION3_INVERSE_COVARIANCE, UNION3_MU, UNION3_Z } from '@/lib/relativity/data/union3';
import { Callout, chart, clamp, disc, fmt, INK, Key, label, layout, Legend, line, Pair, Panel, PlayButtons, SMALL, Stage, type Axes } from '../shared/kit';
import { drawWalk, MOST, useWalk } from '../shared/walk';

const EVIDENCE = {
  sn: { supernovae: true, rulers: false, cmb: false },
  bao: { supernovae: false, rulers: true, cmb: false },
  both: { supernovae: true, rulers: true, cmb: false },
  all: { supernovae: true, rulers: true, cmb: true },
} as const;
const CHOICES = [{ value: 'sn', label: 'Supernovae' }, { value: 'bao', label: 'Sound ruler' }, { value: 'both', label: 'Both' }, { value: 'all', label: 'Both, and the oldest light' }] as const;
const ACROSS = [0, 0, 1.1] as const;
const UP = [1, -0.4, 1.7] as const;
const PLANE: Axes = { x: [0, 1.1], y: [-0.4, 1.7], xTicks: [0, 0.25, 0.5, 0.75, 1], yTicks: [0, 0.5, 1, 1.5], xText: (v) => `${100 * v}%`, yText: (v) => `${Math.round(100 * v)}%`, xName: 'matter', yName: 'dark energy', left: 42 };
const EMPTY = { matter: 0, radiation: 0, dark: 0, w0: -1, wa: 0, h0: 67.4 };
/** Errors of single points, from the diagonal of the inverse covariance; the shared parts are left out. */
const ERRORS = UNION3_Z.map((_, i) => 1 / Math.sqrt(UNION3_INVERSE_COVARIANCE[(i * (i + 3)) / 2]));
const ZS = Array.from({ length: 80 }, (_, i) => 0.03 * (2.5 / 0.03) ** (i / 79));
/** Fit the matter and dark energy of the universe to real supernovae and the sound ruler. */
export function FitSkyDemo() {
  const [choice, setChoice] = useState<keyof typeof EVIDENCE>('sn');
  const [at, setAt] = useState<[number, number]>([1, 0]);
  const box = useRef<HTMLDivElement>(null);
  const e = EVIDENCE[choice];
  const walk = useWalk('curved', e, ACROSS, UP, box);
  const u = useMemo(() => universeOf('curved', at), [at]);
  const chi = useMemo(() => misfit(u, e), [u, e]);
  const excess = chi - (walk.walk?.best.chi2 ?? chi);
  // How much fainter than in an empty universe: the model, and the data with their free brightness set by the model.
  const curve = useMemo(() => { const [m, z] = [dimming(u, ZS), dimming(EMPTY, ZS)]; return ZS.map((v, i) => [v, m[i] - z[i]] as [number, number]); }, [u]);
  const points = useMemo(() => { const z = dimming(EMPTY, UNION3_Z); const { offset } = supernovaChi2(u); return UNION3_Z.map((v, i) => [v, UNION3_MU[i] - offset - z[i], ERRORS[i]] as [number, number, number]); }, [u]);
  const place = (x: number, y: number, w: number, h: number) => { const c = layout(w, h, PLANE); setAt([clamp(Number(c.atX(x).toFixed(3)), 0, 1.1), clamp(Number(c.atY(y).toFixed(3)), -0.4, 1.7)]); };
  const f = walk.found;
  const noBang = !Number.isFinite(chi) || chi > 1e8;
  return (
    <DemoFrame>
      <div ref={box}>
        <Pair>
          <Panel title="Supernovae against your universe">
            <Stage
              label="Brightness of supernovae compared with an empty universe"
              height={(w) => clamp(w, 320, 420)}
              draw={(ctx, w, h) => {
                const c = chart(ctx, w, h, { x: [0.03, 2.5], y: [-0.75, 0.45], logX: true, xTicks: [0.05, 0.1, 0.5, 1, 2], yTicks: [-0.6, -0.3, 0, 0.3], xName: 'redshift', yName: 'fainter ↑ than in an empty universe, magnitudes', left: 42 });
                c.level(0, INK.axis);
                points.forEach(([x, y, s]) => c.dot(x, y, INK.data, 3.4, s));
                if (!noBang) c.curve(curve, INK.model, 2.6);
              }}
            />
          </Panel>
          <Panel title="All universes, and where a random walk goes">
            <Stage<true>
              label="Plane of matter and dark energy with the regions that fit the data. Drag to choose a universe."
              height={(w) => clamp(w, 320, 420)}
              pointer={{ start: (x, y, w, h) => (place(x, y, w, h), true), move: (x, y, _s, w, h) => place(x, y, w, h) }}
              onKeyDown={(ev) => {
                const d = { ArrowLeft: [-0.02, 0], ArrowRight: [0.02, 0], ArrowUp: [0, 0.02], ArrowDown: [0, -0.02] }[ev.key];
                if (!d) return;
                ev.preventDefault();
                setAt(([m, l]) => [clamp(m + d[0], 0, 1.1), clamp(l + d[1], -0.4, 1.7)]);
              }}
              draw={(ctx, w, h) => {
                const c = chart(ctx, w, h, PLANE);
                line(ctx, c.X(0), c.Y(1), c.X(1.1), c.Y(-0.1), INK.axis, 1.2);
                label(ctx, 'flat space', c.X(0.88), c.Y(0.2), INK.dim, 'left', SMALL);
                line(ctx, c.X(0), c.Y(0), c.X(1.1), c.Y(0.55), 'rgba(148, 163, 184, 0.35)', 1.2, [4, 4]);
                label(ctx, 'speeding up above', c.X(1.08), c.Y(0.63), INK.dim, 'right', SMALL);
                drawWalk(ctx, c, walk, ACROSS, UP, '232, 121, 249');
                ctx.lineWidth = 2.5;
                ctx.strokeStyle = INK.model;
                ctx.beginPath();
                ctx.arc(c.X(at[0]), c.Y(at[1]), 8, 0, 2 * Math.PI);
                ctx.stroke();
                disc(ctx, c.X(at[0]), c.Y(at[1]), 2.5, INK.model);
              }}
            />
          </Panel>
        </Pair>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.data} dot>supernovae, Union3</Key>
          <Key colour={INK.model}>your universe</Key>
          <Key colour={INK.energy} dot>universes that fit: 68% and 95% of the walk</Key>
        </Legend>
        <OptionGroup aria-label="Evidence" value={choice} onValueChange={setChoice} options={CHOICES} />
        <PlayButtons running={walk.running} onToggle={walk.toggle}>
          <ActionButton onClick={walk.again}>Start the walk again</ActionButton>
          <ActionButton onClick={() => setAt([1, 0])}>All matter</ActionButton>
          <ActionButton disabled={!walk.walk} onClick={() => walk.walk && setAt([Number(walk.walk.best.at[0].toFixed(3)), Number(walk.walk.best.at[1].toFixed(3))])}>Go to the best one</ActionButton>
        </PlayButtons>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={noBang ? '—' : fmt(Math.max(0, excess), excess < 10 ? 1 : 0)} label="your misfit χ² above the best so far" alarming={noBang || excess > 9} />
          <DemoStat value={f ? `${fmt(100 * f.mean[0], 0)} ± ${fmt(100 * f.spread[0], f.spread[0] < 0.02 ? 1 : 0)}%` : '…'} label="matter, from the walk" />
          <DemoStat value={f ? `${fmt(100 * f.mean[1], 0)} ± ${fmt(100 * f.spread[1], f.spread[1] < 0.02 ? 1 : 0)}%` : '…'} label="dark energy, from the walk" />
          <DemoStat value={walk.count.toLocaleString('en-US')} label={`universes tried, of ${MOST.toLocaleString('en-US')}`} />
        </div>
        <Callout>
          {noBang ? <>This universe never had a hot beginning, so it is out.</> : excess > 9 ? <>Your universe is far off{at[1] < 0.05 && at[0] > 0.2 ? '. Without dark energy, distant supernovae should be brighter than they are' : ''}. Drag the ring to where the walk spends its time.</> : choice === 'sn' && f ? <>Supernovae alone allow a long strip: more matter can be made up for by more dark energy. But the strip stays clear of the line without dark energy. That was the discovery of 1998.</> : choice === 'bao' && f ? <>The ruler allows a different strip. Where strips from different methods cross, the truth ought to be.</> : choice === 'all' && f ? <>A spot, and it lies on the line of flat space. Three kinds of evidence, with different mistakes to make, agree on about 30% matter and 70% dark energy.</> : <>This universe fits. The walk goes on to find out how much room there is around it.</>}
        </Callout>
        <p className="text-xs leading-relaxed text-muted-foreground">The walk steps to a random universe nearby. If it fits better, it stays there; if worse, it stays only sometimes. In the long run it visits each universe as often as the evidence supports it. Data: Union3, 2,087 supernovae in 22 groups; DESI DR2; the angle of the spots seen by Planck. The error bars leave out errors shared by all points, but the fit uses them.</p>
      </DemoControls>
    </DemoFrame>
  );
}
