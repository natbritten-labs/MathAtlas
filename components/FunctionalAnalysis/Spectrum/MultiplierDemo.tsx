'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { sample, type Curve } from '@/lib/functional-analysis/curves';
import { almostEigen, farFromRange, plateaus } from '@/lib/functional-analysis/spectra';
import { Callout, clamp, disc, fmt, Grip, INK, Key, label, LabeledSlider, layout, Legend, line, region, SketchPad, SMALL } from '../shared/kit';

const PRESETS = {
  ramp: { name: 'A ramp', at: (x: number) => 1.6 * x - 0.8 },
  terrace: { name: 'A terrace', at: (x: number) => (x < 0.35 ? -0.9 + 3 * x : x < 0.65 ? 0.15 : 0.15 + 2 * (x - 0.65)) },
  stairs: { name: 'Stairs', at: (x: number) => -0.75 + 0.5 * Math.floor(4 * x) },
  wave: { name: 'A wave', at: (x: number) => 0.8 * Math.sin(2 * Math.PI * x) },
} as const;
const PAD = { y: [-1.2, 1.2] as const, x: [0, 1] as const, left: 34, right: 78, top: 24, bottom: 30 };
/** A step between neighbours bigger than this is a jump, and what it skips is not in the spectrum. */
const JUMP = 0.2;
export function MultiplierDemo() {
  const [m, setM] = useState<Curve>(() => sample(PRESETS.terrace.at));
  const [height, setHeight] = useState(0.45);
  const [w, setW] = useState(3);
  const width = 0.32 / 2 ** w;
  const flat = useMemo(() => plateaus(m), [m]);
  // The curve's unbroken stretches, each with its lowest and highest value.
  const runs = useMemo(() => {
    const out: { from: number; to: number; f: Curve }[] = [];
    let a = 0;
    for (let i = 1; i <= m.length; i++)
      if (i === m.length || Math.abs(m[i] - m[i - 1]) > JUMP) {
        const f = m.slice(a, i);
        out.push({ from: Math.min(...f), to: Math.max(...f), f });
        a = i;
      }
    return out;
  }, [m]);
  const far = Math.min(...runs.map((r) => farFromRange(r.f, height)));
  const on = flat.find((p) => Math.abs(p.height - height) < 0.012);
  const near = almostEigen(m, on ? on.height : height, width);
  const inside = far < 1e-9;
  return (
    <DemoFrame>
      <SketchPad
        f={m}
        onDraw={setM}
        colour={INK.crowd}
        name="The function to multiply by, and the spectrum beside it"
        axes={{ ...PAD, yName: 'm(x). Draw it', xTicks: [0, 0.5, 1] }}
        height={(q) => clamp(q * 0.55, 260, 380)}
        under={(ctx, c) => {
          const [a, b] = [near.centre - width / 2, near.centre + width / 2];
          ctx.fillStyle = INK.oneSoft;
          ctx.fillRect(c.X(clamp(a, 0, 1)), c.top, Math.max(2, c.X(clamp(b, 0, 1)) - c.X(clamp(a, 0, 1))), c.bottom - c.top);
          c.level(height, INK.two);
        }}
        over={(ctx, c, W) => {
          const x = W - 52;
          line(ctx, x, c.top, x, c.bottom, INK.grid, 8);
          for (const r of runs) line(ctx, x, c.Y(r.from), x, c.Y(r.to) - 0.5, INK.out, 8);
          for (const p of flat) disc(ctx, x, c.Y(p.height), 7, INK.one);
          // How far the level is from the spectrum.
          if (!inside) region(ctx, [[x - 5, c.Y(height - far)], [x + 5, c.Y(height - far)], [x + 5, c.Y(height + far)], [x - 5, c.Y(height + far)]], INK.gapSoft, INK.gap, 1);
          label(ctx, 'spectrum', x, 13, INK.out, 'center', SMALL);
        }}
        overlay={(W, H) => {
          const c = layout(W, H, PAD);
          return <Grip x={W - 20} y={c.Y(height)} colour={INK.two} name="The number λ" value={fmt(height, 2)} onMove={(_x, y) => setHeight(clamp(c.atY(y), -1.15, 1.15))} onNudge={(_dx, dy) => setHeight((h) => clamp(h + 0.02 * dy, -1.15, 1.15))} />;
        }}
      />
      <DemoControls>
        <Legend>
          <Key colour={INK.crowd}>m, the function to multiply by</Key>
          <Key colour={INK.out}>its spectrum: every height it takes</Key>
          <Key colour={INK.one} dot>true eigenvalues</Key>
          <Key colour={INK.two} dashed>λ</Key>
        </Legend>
        <div className="flex flex-wrap gap-2">
          {(Object.keys(PRESETS) as (keyof typeof PRESETS)[]).map((k) => <ActionButton key={k} onClick={() => setM(sample(PRESETS[k].at))}>{PRESETS[k].name}</ActionButton>)}
          <ActionButton onClick={() => setM((f) => { const i = Math.floor(near.centre * f.length); const v = f[i]; return f.map((q, k) => (Math.abs(k - i) < 9 ? v : q)); })}>Level it off here</ActionButton>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="λ" value={height} min={-1.15} max={1.15} step={0.01} onValueChange={setHeight} displayValue={fmt(height, 2)} />
          <LabeledSlider label="Width of the test function" value={w} min={0} max={5} onValueChange={setW} displayValue={fmt(width, 2)} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={on ? 'eigenvalue' : inside ? 'in the spectrum' : 'outside'} label="what λ is" />
          <DemoStat value={near.miss < 5e-4 ? '0' : fmt(near.miss, 3)} label="miss of the best test function, of length 1" />
          <DemoStat value={flat.length} label="level stretches, each an eigenvalue" />
        </div>
        <Callout tone={on ? 'teal' : inside ? undefined : 'orange'}>
          {on
            ? <>m stays level at λ over a whole stretch. Any function living there is just multiplied by λ, so λ is an eigenvalue, and with infinitely many independent eigenfunctions.</>
            : inside
              ? <>m passes through λ without stopping. A function living in the narrow strip is <em>nearly</em> multiplied by λ, and the narrower the strip, the smaller the miss. No function manages it exactly. So λ belongs to the spectrum and is no eigenvalue.</>
              : <>m never comes nearer than {fmt(far, 2)} to λ, so dividing by m − λ is harmless: the operator m − λ can be undone. λ is not in the spectrum.</>}
        </Callout>
        <DemoNote>The operator sends f(x) to m(x) f(x). A step of more than {JUMP} between neighbouring samples counts as a jump, and the heights it skips stay out of the spectrum. A matrix has a finite number of eigenvalues and no other spectrum; here a whole interval appears.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
