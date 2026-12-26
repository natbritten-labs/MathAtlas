'use client';

import { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { cornerEigenvalues, symbolAt, windingAbout, type Symbol } from '@/lib/functional-analysis/matrices';
import { Callout, clamp, disc, fmt, Grip, INK, KeepPoint, Key, label, LabeledSlider, Legend, paste, picture, planeAxes, planeOf, region, SMALL, Stage } from '../shared/kit';

/** Numbers on the diagonals, from the highest above the main one to the lowest below. */
const SYMBOLS: Record<string, { name: string; s: Symbol; half: number }> = {
  shift: { name: 'The shift', s: { c: [0, 0, 1] }, half: 1.5 },
  heart: { name: 'Two steps and one', s: { c: [0, 0, 0, 0.8, 0.8] }, half: 2 },
  oval: { name: 'Uneven neighbours', s: { c: [0.5, 0, 1.5] }, half: 2.4 },
  fish: { name: 'A knot', s: { c: [0.7, 0, 0, 1.2, 0.5] }, half: 2.7 },
  even: { name: 'Even neighbours', s: { c: [1, 0, 1] }, half: 2.4 },
};
const SIZES = [4, 8, 12, 16, 24, 32, 48];
const CELLS = 150;
export function TruncationDemo() {
  const [id, setId] = useState('oval');
  const [k, setK] = useState(4);
  const [z, setZ] = useState<[number, number]>([0.6, 0.35]);
  const { s, half } = SYMBOLS[id];
  const n = SIZES[k];
  const own = useMemo(() => cornerEigenvalues(s, n), [s, n]);
  const curve = useMemo(() => Array.from({ length: 361 }, (_, i) => symbolAt(s, (i * Math.PI) / 180)), [s]);
  const inside = useMemo(() => picture(CELLS, CELLS, (d) => {
    for (let j = 0; j < CELLS; j++)
      for (let i = 0; i < CELLS; i++) {
        const w = windingAbout(s, -half + (2 * half * (i + 0.5)) / CELLS, half - (2 * half * (j + 0.5)) / CELLS, 90);
        if (!w) continue;
        const o = 4 * (j * CELLS + i);
        [d[o], d[o + 1], d[o + 2]] = w > 0 ? [56, 189, 248] : [163, 230, 53];
        d[o + 3] = 45 + 40 * Math.min(3, Math.abs(w));
      }
  }), [s, half]);
  const wind = windingAbout(s, ...z);
  const least = Math.min(...curve.map(([x, y]) => Math.hypot(x - z[0], y - z[1])));
  const onCurve = least < 0.02;
  const allAtZero = own.every(([x, y]) => x === 0 && y === 0);
  return (
    <DemoFrame>
      <Stage
        label="The spectrum of the endless matrix, with the eigenvalues of a finite corner of it"
        height={(w) => clamp(w * 0.7, 300, 460)}
        draw={(ctx, w, h) => {
          const v = planeOf(w, h, half);
          planeAxes(ctx, w, h, v);
          paste(ctx, inside, v.X(-half), v.Y(half), 2 * half * v.unit, 2 * half * v.unit, true);
          region(ctx, curve.map(([x, y]) => [v.X(x), v.Y(y)] as const), null, INK.out, 2.4);
          for (const [x, y] of own) disc(ctx, v.X(x), v.Y(y), 4, INK.one);
          label(ctx, `${n} eigenvalues of the ${n} × ${n} corner${allAtZero ? ', all at 0' : ''}`, 10, 14, INK.one, 'left', SMALL);
        }}
        overlay={(w, h) => {
          const v = planeOf(w, h, half);
          const set = (x: number, y: number) => setZ([clamp(x, -half, half), clamp(y, -half, half)]);
          return <Grip x={v.X(z[0])} y={v.Y(z[1])} colour={INK.two} name="The number z" value={`${fmt(z[0], 2)} and ${fmt(z[1], 2)} i, winding ${wind}`} onMove={(px, py) => set(...v.at(px, py))} onNudge={(dx, dy) => set(z[0] + 0.04 * dx, z[1] + 0.04 * dy)} />;
        }}
      />
      <DemoControls>
        <Legend>
          <Key colour={INK.out}>the matrix that is endless both ways: spectrum is this curve</Key>
          <Key colour={INK.crowd}>endless one way: the curve and all it winds round</Key>
          <Key colour={INK.one} dot>eigenvalues of a finite corner</Key>
        </Legend>
        <OptionGroup aria-label="Matrix" value={id} onValueChange={(v) => { setId(v); setZ([z[0] > SYMBOLS[v].half ? 0.5 : z[0], z[1] > SYMBOLS[v].half ? 0.3 : z[1]]); }} options={Object.keys(SYMBOLS).map((q) => ({ value: q, label: SYMBOLS[q].name }))} />
        <LabeledSlider label="Rows in the corner" value={k} min={0} max={SIZES.length - 1} onValueChange={setK} displayValue={n} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={onCurve ? 'on the curve' : wind} label="times the curve winds round z" />
          <DemoStat value={wind || onCurve ? 'yes' : 'no'} label="is z in the spectrum of the one-way matrix?" />
          <DemoStat value={fmt(Math.min(...own.map(([x, y]) => Math.hypot(x - z[0], y - z[1]))), 2)} label="from z to the nearest eigenvalue of the corner" />
        </div>
        <Callout tone={id === 'even' ? 'teal' : undefined}>
          {id === 'even'
            ? <>With equal numbers above and below the diagonal the matrix is symmetric. The curve is flat, folded onto the stretch from −2 to 2, and here the corners do tell the truth: their eigenvalues fill it.</>
            : <>The endless matrix has a whole region as its spectrum. A corner of it, however large, has eigenvalues that gather somewhere quite different{allAtZero ? ': all of them sit at 0' : id === 'fish' ? ', along a few thin lines inside' : ', along a thin line inside'}. Cutting an infinite problem down to a finite one can change the answer completely.</>}
        </Callout>
        <DemoNote>These matrices have the same number all along each diagonal and are named after Otto Toeplitz. A point off the curve belongs to the one-way spectrum exactly when the curve winds round it at least once. Where a matrix has numbers on one side of the main diagonal only, the eigenvalues of a corner are the numbers on that diagonal. Otherwise they are computed; in large corners they are very sensitive to rounding, so the corner stops at {SIZES[SIZES.length - 1]} rows.</DemoNote>
        <KeepPoint name="z" x={z[0]} y={z[1]} max={4} onRestore={(x, y) => setZ([x, y])} />
      </DemoControls>
    </DemoFrame>
  );
}
