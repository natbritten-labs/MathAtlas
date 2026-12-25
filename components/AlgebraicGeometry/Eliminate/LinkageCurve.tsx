'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';
import { couplerCurve, pose, rat, type Linkage } from '@/lib/algebraic-geometry/mechanisms';
import { degree, primitive, terms, text } from '@/lib/algebraic-geometry/poly';
import { DemoCallout, disc, Examples, INK, Key, Legend, polyline, useSimLoop, useStill } from '../shared/kit';
import { inkCurve, Plane } from '../shared/Plane';
import { pieceText, traceOrSay } from '../shared/curves';

type Lengths = { ground: number; crank: number; coupler: number; rocker: number; along: number; across: number };
const SETS: Record<string, Lengths> = {
  walker: { ground: 2, crank: 0.8, coupler: 2.4, rocker: 2, along: 1.3, across: -1.5 },
  watt: { ground: 2.8, crank: 1.5, coupler: 0.9, rocker: 1.5, along: 0.45, across: 0 },
  chebyshev: { ground: 2, crank: 2.5, coupler: 1, rocker: 2.5, along: 0.5, across: 0 },
  rocking: { ground: 2, crank: 0.7, coupler: 1.9, rocker: 1.4, along: 1.1, across: 1.1 },
};
const NAMES = [{ name: 'Walking foot', value: 'walker' }, { name: 'Watt’s linkage, 1784', value: 'watt' }, { name: 'Chebyshev’s linkage', value: 'chebyshev' }, { name: 'Loop', value: 'rocking' }];
const NOTE: Record<string, string> = {
  watt: 'James Watt used this to guide a piston rod. Near the middle, the long figure eight is almost a straight line.',
  chebyshev: 'Pafnuty Chebyshev designed this one so that part of the curve is very nearly straight.',
  walker: 'A flat stroke and a quick return: linkages like this one move the feet of walking machines.',
};

export function LinkageCurve() {
  const still = useStill();
  const [s, setS] = useState<Lengths>(SETS.walker);
  const [name, setName] = useState('walker');
  const [angle, setAngle] = useState(1.1);
  const [way, setWay] = useState<1 | -1>(1);
  const [run, setRun] = useState(true);
  const dir = useRef(1);
  const box = useRef<HTMLDivElement>(null);
  const L: Linkage = useMemo(() => ({ ground: rat(s.ground, 20), crank: rat(s.crank, 20), coupler: rat(s.coupler, 20), rocker: rat(s.rocker, 20), along: rat(s.along, 20), across: rat(s.across, 20) }), [s]);
  const f = useMemo(() => couplerCurve(L), [L]);
  const traced = useMemo(() => (f && degree(f) > 0 ? traceOrSay(f) : { c: null, message: 'No single equation came out for these lengths.' }), [f]);
  const now = pose(L, angle, way);
  useSimLoop((dt) => {
    const step = Math.min(dt, 0.05) * 1.3;
    const next = angle + dir.current * step;
    if (pose(L, next, way)) setAngle(next % (2 * Math.PI));
    else {
      // the crank has gone as far as it can: the linkage flips to its other shape and comes back
      dir.current = -dir.current;
      setWay((w) => (w === 1 ? -1 : 1));
    }
  }, run && !still, box);
  const edit = (k: keyof Lengths) => (v: number) => {
    setName('');
    setS((o) => ({ ...o, [k]: v }));
  };
  // a pose to show when the crank angle does not fit the new lengths
  const shown = now ?? Array.from({ length: 72 }, (_, i) => pose(L, (i * Math.PI) / 36, way)).find((p) => p) ?? null;
  return (
    <DemoFrame>
      <div ref={box}>
        <Plane
          window={{ cx: s.ground / 2, cy: 0, span: 3 }}
          label={`A four-bar linkage and the curve its pen draws. ${traced.c ? pieceText(traced.c) : ''}`}
          grid={false}
          deps={[traced.c, shown, s]}
          draw={(ctx, fr) => {
            inkCurve(ctx, fr, traced.c, INK.curve, { width: 2.4 });
            const P = ([x, y]: readonly [number, number]): [number, number] => [fr.x(x), fr.y(y)];
            for (const [x, r] of [[0, s.crank], [s.ground, s.rocker]]) {
              ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
              ctx.lineWidth = 1;
              ctx.beginPath();
              ctx.arc(fr.x(x), fr.y(0), r * fr.unit, 0, 7);
              ctx.stroke();
            }
            for (const x of [0, s.ground]) {
              ctx.fillStyle = '#64748b';
              ctx.beginPath();
              ctx.moveTo(fr.x(x), fr.y(0));
              ctx.lineTo(fr.x(x) - 11, fr.y(0) + 18);
              ctx.lineTo(fr.x(x) + 11, fr.y(0) + 18);
              ctx.fill();
            }
            if (!shown) return;
            const [A, B, M] = [P(shown.A), P(shown.B), P(shown.pen)];
            ctx.fillStyle = 'rgba(251, 191, 36, 0.18)';
            ctx.beginPath();
            ctx.moveTo(...A);
            ctx.lineTo(...B);
            ctx.lineTo(...M);
            ctx.fill();
            polyline(ctx, [A, M, B], 'rgba(251, 191, 36, 0.6)', 2);
            polyline(ctx, [P([0, 0]), A], '#e2e8f0', 7);
            polyline(ctx, [P(shown.ground), B], '#e2e8f0', 7);
            polyline(ctx, [A, B], INK.other, 7);
            for (const p of [P([0, 0]), P(shown.ground), A, B]) disc(ctx, p[0], p[1], 4.5, '#0a0a1a');
            disc(ctx, M[0], M[1], 8, '#0a0a1a');
            disc(ctx, M[0], M[1], 6, INK.found);
          }}
        />
      </div>
      <DemoControls>
        <Examples label="Linkage" items={NAMES} onPick={(v) => { setS(SETS[v]); setName(v); }} />
        <div className="grid gap-x-4 gap-y-3 sm:grid-cols-3">
          <LabeledSlider label="Crank" value={s.crank} min={0.3} max={3} step={0.05} displayValue={s.crank.toFixed(2)} onValueChange={edit('crank')} />
          <LabeledSlider label="Coupler" value={s.coupler} min={0.3} max={3} step={0.05} displayValue={s.coupler.toFixed(2)} onValueChange={edit('coupler')} />
          <LabeledSlider label="Rocker" value={s.rocker} min={0.3} max={3} step={0.05} displayValue={s.rocker.toFixed(2)} onValueChange={edit('rocker')} />
          <LabeledSlider label="Pen, along the coupler" value={s.along} min={-1.5} max={3} step={0.05} displayValue={s.along.toFixed(2).replace('-', '−')} onValueChange={edit('along')} />
          <LabeledSlider label="Pen, to the side" value={s.across} min={-2} max={2} step={0.05} displayValue={s.across.toFixed(2).replace('-', '−')} onValueChange={edit('across')} />
          <LabeledSlider label="Crank angle" value={((angle % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)} min={0} max={6.28} step={0.01} displayValue={`${Math.round((((angle % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) * 180 / Math.PI)}°`} onValueChange={(v) => { setRun(false); setAngle(v); }} />
        </div>
        <div className="flex flex-wrap gap-2">
          {!still && <ActionButton primary onClick={() => setRun((r) => !r)}>{run ? 'Pause' : 'Turn the crank'}</ActionButton>}
          <ActionButton onClick={() => setWay((w) => (w === 1 ? -1 : 1))}>Flip the linkage</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={f ? degree(f) : '—'} label="degree of the pen’s curve" />
          <DemoStat value={f ? terms(f).length : '—'} label="terms in its equation" />
        </div>
        <Legend>
          <Key colour={INK.found} dot>pen</Key>
          <Key colour={INK.curve}>every solution of the pen’s equation</Key>
          <Key colour={INK.other}>coupler</Key>
        </Legend>
        <DemoCallout>
          {f && traced.c ? (
            <p>
              <strong>The equation knew the curve before the crank moved.</strong> Nothing here was traced from the motion: the violet curve is drawn from one equation of degree {degree(f)}, with the direction of the coupler eliminated. It covers both ways of putting the linkage together. {NOTE[name] ?? ''}
              {!shown ? ' With these lengths the bars cannot be joined at all.' : ''}
            </p>
          ) : (
            <p>{shown ? traced.message : 'With these lengths the bars cannot be joined.'}</p>
          )}
          {f && <p className="mt-2 max-h-20 overflow-auto break-words font-mono text-xs text-muted-foreground"><MathText>{`${text(primitive(f), 'xy', { max: 30 })} = 0`}</MathText></p>}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
