'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { analyseFrey, type FreyAnalysis } from '@/lib/abc/frey';
import { gcd, ln, shortBig } from '@/lib/abc/bigint';
import { INK, drawCurve, label, makePlot, useCanvas } from '../shared/canvas';
import { TRIPLE_CHOICES, parsePositive } from './shared';

/**
 * The Frey curve y² = x(x − a)(x + b) of a triple: its real graph (rescaled by c so every triple
 * fits), its discriminant 16(abc)², the minimal discriminant and the conductor from Tate's
 * algorithm, set beside rad(abc).
 */

type Mode = 'preset' | 'custom';

export function FreyCurveExplorer() {
  const [choice, setChoice] = useState<string>(TRIPLE_CHOICES[4].id);
  const [mode, setMode] = useState<Mode>('preset');
  const [aText, setAText] = useState('3');
  const [bText, setBText] = useState('125');

  const custom = useMemo(() => {
    const a = parsePositive(aText, 18);
    const b = parsePositive(bText, 18);
    if (a === null || b === null) return { error: 'Type two positive whole numbers of at most 18 digits each (so that a, b and c factor in a moment).' } as const;
    if (gcd(a, b) !== BigInt(1)) return { error: `${a} and ${b} share a factor; an abc triple needs coprime numbers.` } as const;
    return { a, b } as const;
  }, [aText, bText]);

  const pair = mode === 'preset' ? TRIPLE_CHOICES.find((t) => t.id === choice)! : 'error' in custom ? null : custom;
  const F = useMemo(() => (pair ? analyseFrey(pair.a, pair.b) : null), [pair]);

  return (
    <DemoFrame>
      <DemoControls className="border-b border-t-0">
        <OptionGroup
          aria-label="Triple source"
          options={[
            { value: 'preset', label: 'Pick a triple' },
            { value: 'custom', label: 'Type a and b' },
          ]}
          value={mode}
          onValueChange={setMode}
        />
        {mode === 'preset' ? (
          <OptionGroup aria-label="Triple" options={TRIPLE_CHOICES.map((t) => ({ value: t.id, label: t.label }))} value={choice} onValueChange={setChoice} />
        ) : (
          <div className="grid grid-cols-2 gap-3">
            <label className="text-xs text-muted-foreground">
              a
              <input
                type="text"
                inputMode="numeric"
                value={aText}
                onChange={(e) => setAText(e.target.value)}
                className="mt-1 w-full rounded-md border bg-background px-2 py-1.5 font-mono text-sm text-foreground"
              />
            </label>
            <label className="text-xs text-muted-foreground">
              b
              <input
                type="text"
                inputMode="numeric"
                value={bText}
                onChange={(e) => setBText(e.target.value)}
                className="mt-1 w-full rounded-md border bg-background px-2 py-1.5 font-mono text-sm text-foreground"
              />
            </label>
          </div>
        )}
      </DemoControls>
      {F ? <FreyBody F={F} /> : <div className="p-6 text-sm text-muted-foreground">{'error' in custom ? custom.error : ''}</div>}
    </DemoFrame>
  );
}

function FreyBody({ F }: { F: FreyAnalysis }) {
  const ratio = F.complete && F.conductor > BigInt(0) ? F.conductor * BigInt(1000) / F.rad : null;
  return (
    <>
      <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,340px)]">
        <div className="space-y-2">
          <div className="break-all font-mono text-sm text-foreground">
            y² = x(x − {F.a.toString()})(x + {F.b.toString()})
          </div>
          <CurvePlot a={F.a} b={F.b} />
        </div>
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <DemoStat value={shortBig(F.disc, 14)} label="Δ = 16(abc)² of this model" tone="rose" />
            <DemoStat value={F.complete ? shortBig(F.minimalDiscriminant, 14) : '—'} label="minimal discriminant Δmin" tone="rose" />
            <DemoStat value={F.complete ? shortBig(F.conductor, 14) : '—'} label="conductor N, by Tate’s algorithm" tone="violet" />
            <DemoStat value={shortBig(F.rad, 14)} label="rad(abc)" tone="rose" />
            <DemoStat value={F.complete ? F.quality.toFixed(4) : '—'} label="quality q = log c / log rad(abc)" />
            <DemoStat value={F.complete ? F.szpiro.toFixed(3) : '—'} label="Szpiro ratio log|Δmin| / log N" />
          </div>
          {F.complete && <LocalTable F={F} />}
        </div>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.c}>the real points of the Frey curve</Key>
          <Key colour={INK.a}>roots 0 and a</Key>
          <Key colour={INK.b}>root −b</Key>
        </Legend>
        <FreyCallout F={F} ratio={ratio} />
        <DemoNote>
          The picture is rescaled: x is divided by c and y by c<sup>3/2</sup>, so the roots sit at −b/c, 0 and a/c whatever the size of the
          triple. The conductor is computed prime by prime with Tate’s algorithm (full algorithm at 2 and 3, the valuations of c₄, c₆
          and Δ at larger primes), in exact BigInt arithmetic.
        </DemoNote>
      </DemoControls>
    </>
  );
}

function LocalTable({ F }: { F: FreyAnalysis }) {
  return (
    <div className="overflow-x-auto rounded-md border">
      <table className="w-full text-xs">
        <thead className="bg-muted/40 text-muted-foreground">
          <tr>
            <th className="px-2 py-1 text-left font-medium">p</th>
            <th className="px-2 py-1 text-left font-medium">type</th>
            <th className="px-2 py-1 text-left font-medium">reduction</th>
            <th className="px-2 py-1 text-right font-medium">exponent in N</th>
          </tr>
        </thead>
        <tbody className="font-mono">
          {F.local.map((L) => (
            <tr key={L.p.toString()} className="border-t">
              <td className="px-2 py-1">{L.p.toString()}</td>
              <td className="px-2 py-1">{L.kodaira}</td>
              <td className="px-2 py-1 font-sans">{L.kind}</td>
              <td className="px-2 py-1 text-right">{L.f}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function FreyCallout({ F, ratio }: { F: FreyAnalysis; ratio: bigint | null }) {
  if (!F.complete) {
    return <DemoCallout tone="rose">One of a, b, c has prime factors too large to split in the time allowed, so the conductor is not shown.</DemoCallout>;
  }
  const two = F.local.find((L) => L.p === BigInt(2));
  const twoText = !two || two.f === 0 ? 'good reduction at 2, so N is rad(abc)/2' : two.f === 1 ? 'multiplicative reduction at 2, so N = rad(abc) exactly' : `additive reduction at 2 (type ${two.kodaira}), so 2 appears to the power ${two.f}`;
  const hit = F.rad < F.c;
  const r = ratio === null ? '' : ` N/rad(abc) = ${(Number(ratio) / 1000).toString()}.`;
  return (
    <DemoCallout>
      Every odd prime of abc gives multiplicative reduction, exponent 1, so the odd part of N is the odd part of rad(abc); here there is {twoText}.{r}{' '}
      {hit
        ? `This is a hit, rad(abc) < c, so |Δmin| is large compared with N: log|Δmin| is ${F.szpiro.toFixed(2)} times log N. Szpiro’s conjecture says this ratio exceeds 6 + ε only finitely often.`
        : `Not a hit (rad(abc) ≥ c), and the Szpiro ratio ${F.szpiro.toFixed(2)} is modest.`}
      {ln(F.c) > 40 ? ' The minimal discriminant has ' + F.minimalDiscriminant.toString().replace('-', '').length + ' digits.' : ''}
    </DemoCallout>
  );
}

function CurvePlot({ a, b }: { a: bigint; b: bigint }) {
  const c = a + b;
  // Roots in units of c: −b/c, 0, a/c.
  const ra = Number((a * BigInt(1_000_000)) / c) / 1_000_000;
  const rb = Number((b * BigInt(1_000_000)) / c) / 1_000_000;
  const ref = useCanvas(
    (ctx, w, h) => {
      const xMin = -rb - 0.25;
      const xMax = Math.max(ra, 0) + 0.9;
      const f = (x: number) => x * (x - ra) * (x + rb);
      let yMax = 0.3;
      for (let i = 0; i <= 400; i++) {
        const x = xMin + ((xMax - xMin) * i) / 400;
        const v = f(x);
        if (v > 0 && x < xMax - 0.3) yMax = Math.max(yMax, Math.sqrt(v));
      }
      yMax *= 1.25;
      const plot = makePlot(w, h, [xMin, xMax], [-yMax, yMax], { left: 12, right: 12, top: 12, bottom: 12 });
      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(plot.left, plot.y(0));
      ctx.lineTo(plot.left + plot.width, plot.y(0));
      ctx.moveTo(plot.x(0), plot.top);
      ctx.lineTo(plot.x(0), plot.top + plot.height);
      ctx.stroke();
      // Sample densely near the roots so the egg closes.
      const xs: number[] = [];
      for (let i = 0; i <= 1600; i++) xs.push(xMin + ((xMax - xMin) * i) / 1600);
      xs.push(-rb, 0, ra);
      xs.sort((u, v) => u - v);
      const upper: [number, number][] = [];
      const lower: [number, number][] = [];
      for (const x of xs) {
        const v = f(x);
        if (v >= -1e-15) {
          const y = Math.sqrt(Math.max(0, v));
          upper.push([x, y]);
          lower.push([x, -y]);
        } else {
          upper.push([Number.NaN, Number.NaN]);
          lower.push([Number.NaN, Number.NaN]);
        }
      }
      drawCurve(ctx, plot, upper, INK.c, 2.2);
      drawCurve(ctx, plot, lower, INK.c, 2.2);
      // Close the egg and the branch at the roots.
      for (const r of [-rb, 0, ra]) {
        ctx.fillStyle = r === -rb ? INK.b : INK.a;
        ctx.beginPath();
        ctx.arc(plot.x(r), plot.y(0), 4, 0, Math.PI * 2);
        ctx.fill();
      }
      label(ctx, '−b/c', plot.x(-rb), plot.y(0) + 14, INK.b, 'center');
      label(ctx, '0', plot.x(0) - 8, plot.y(0) + 14, INK.a, 'center');
      if (ra > 0.03) label(ctx, 'a/c', plot.x(ra) + 8, plot.y(0) + 14, INK.a, 'center');
    },
    [ra, rb],
  );
  return <canvas ref={ref} className="h-64 w-full rounded-md sm:h-72" aria-label="The real points of the Frey curve" />;
}
