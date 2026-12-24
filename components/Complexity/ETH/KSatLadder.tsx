'use client';

import React, { useMemo, useState } from 'react';
import {
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  OptionGroup,
  ToggleButton,
} from '@/components/shared/DemoControls';
import { baseFromRate, ppszRate, schoningRate } from '@/lib/complexity/bounds';
import { INK, drawAxes, drawCurve, disc, label, makePlot, pointerPos, useCanvas } from '../shared/canvas';
import { MathText } from '@/components/shared/MathText';

/**
 * The k-SAT ladder. For each clause width k, the exponent per variable of the
 * best known algorithms (Schöning, PPSZ) against brute force at 1 and 2-SAT at
 * 0. A toggle overlays what ETH and SETH would say about the true exponent
 * s_k — which nobody knows; only upper bounds are drawn as hard lines.
 */

type World = 'neither' | 'eth' | 'seth';

const K_MIN = 2;
const K_MAX = 12;
const HEIGHT = 380;
const MARGIN = { left: 52, right: 18, top: 18, bottom: 40 };

interface Row {
  k: number;
  schoning: number;
  ppsz: number;
}

/** A schematic SETH-world curve: positive at k = 3, climbing towards 1. Shape only. */
function sethSchematic(k: number): number {
  if (k < 3) return NaN;
  return 1 - 0.78 / (k - 2) ** 0.85;
}

export function KSatLadder() {
  const [world, setWorld] = useState<World>('eth');
  const [k, setK] = useState(3);
  const [showSchoning, setShowSchoning] = useState(true);
  const [showPpsz, setShowPpsz] = useState(true);
  const [phase, setPhase] = useState(0);

  const rows: Row[] = useMemo(() => {
    const out: Row[] = [];
    for (let kk = K_MIN; kk <= K_MAX; kk++) out.push({ k: kk, schoning: schoningRate(kk), ppsz: ppszRate(kk) });
    return out;
  }, []);
  const row = rows[k - K_MIN];

  // a slow shimmer on the unknown edge of the forbidden zone
  React.useEffect(() => {
    if (world === 'neither') return;
    let id = 0;
    const start = performance.now();
    const tick = (now: number) => {
      setPhase(((now - start) / 1000) % (2 * Math.PI));
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [world]);

  const canvasRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [K_MIN - 0.4, K_MAX + 0.4], [0, 1.08], MARGIN);
      const ks = rows.map((r) => r.k);
      drawAxes(ctx, plot, ks, [0, 0.2, 0.4, 0.6, 0.8, 1], {
        xLabel: 'clause width k',
        yLabel: 'exponent per variable (time 2^(rate·n))',
        fmtY: (v) => v.toFixed(1),
      });

      const x0 = plot.x(K_MIN - 0.4);
      const x1 = plot.x(K_MAX + 0.4);
      const x3 = plot.x(3) - (plot.x(3) - plot.x(2)) / 2;

      // forbidden zones
      if (world === 'eth') {
        // s₃ > 0, and s_k ≥ s₃ for k ≥ 3: a band from 0 up to an unknown positive height
        const wobble = 0.06 + 0.02 * Math.sin(phase * 1.5);
        const top = plot.y(wobble + 0.08);
        const g = ctx.createLinearGradient(0, plot.y(0), 0, top);
        g.addColorStop(0, 'rgba(251, 113, 133, 0.42)');
        g.addColorStop(0.55, 'rgba(251, 113, 133, 0.2)');
        g.addColorStop(1, 'rgba(251, 113, 133, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(x3, top, x1 - x3, plot.y(0) - top);
        for (let i = 0; i < 4; i++) {
          const kk = 4 + i * 2.5;
          label(ctx, '?', plot.x(kk), plot.y(0.11 + 0.025 * Math.sin(phase + i)), INK.no, 'center', 'bold 15px ui-sans-serif, system-ui');
        }
        label(ctx, 'ETH: forbidden below the true s₃ > 0', x3 + 8, plot.y(0.035), INK.no);
        label(ctx, 'height of the band: unknown', x3 + 8, plot.y(0.2), INK.dim);
      } else if (world === 'seth') {
        const pts: [number, number][] = [];
        for (let kk = 3; kk <= K_MAX + 0.4; kk += 0.05) pts.push([kk, sethSchematic(kk)]);
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(plot.x(3), plot.y(0));
        for (const [a, b] of pts) ctx.lineTo(plot.x(a), plot.y(b));
        ctx.lineTo(plot.x(pts[pts.length - 1][0]), plot.y(0));
        ctx.closePath();
        ctx.fillStyle = 'rgba(251, 113, 133, 0.16)';
        ctx.fill();
        ctx.restore();
        drawCurve(ctx, plot, pts, INK.no, 1.5, [6, 5]);
        const lk = 7.6;
        label(ctx, 'SETH: true s_k → 1 (schematic curve)', plot.x(lk), plot.y(sethSchematic(lk)) + 22, INK.no, 'center');
        label(ctx, 'forbidden zone below it', plot.x(lk), plot.y(sethSchematic(lk)) + 38, INK.dim, 'center');
      }

      // 2-SAT is in P
      ctx.save();
      ctx.fillStyle = 'rgba(56, 189, 248, 0.12)';
      ctx.fillRect(x0, plot.top, x3 - x0, plot.height);
      ctx.restore();

      // brute force at 1
      drawCurve(ctx, plot, [[K_MIN - 0.4, 1], [K_MAX + 0.4, 1]], INK.brute, 2);
      label(ctx, 'brute force 2ⁿ', plot.x(K_MAX), plot.y(1) - 10, INK.brute, 'right');

      const seriesOf = (key: 'schoning' | 'ppsz'): [number, number][] => rows.map((r) => [r.k, r[key]]);
      if (showSchoning) {
        drawCurve(ctx, plot, seriesOf('schoning'), INK.accent, 2);
        for (const r of rows) disc(ctx, plot.x(r.k), plot.y(r.schoning), r.k === k ? 6 : 3.5, INK.accent);
      }
      if (showPpsz) {
        drawCurve(ctx, plot, seriesOf('ppsz'), INK.warm, 2);
        for (const r of rows) disc(ctx, plot.x(r.k), plot.y(r.ppsz), r.k === k ? 6 : 3.5, INK.warm);
      }
      if (showSchoning) label(ctx, 'Schöning', plot.x(K_MAX) - 4, plot.y(rows[rows.length - 1].schoning) + 14, INK.accent, 'right');
      if (showPpsz) label(ctx, 'PPSZ', plot.x(K_MAX) - 4, plot.y(rows[rows.length - 1].ppsz) + (showSchoning ? 28 : 14), INK.warm, 'right');

      disc(ctx, plot.x(2), plot.y(0), 7, INK.cool);
      label(ctx, '2-SAT: in P', plot.x(2), plot.y(0) - 16, INK.cool, 'center');

      // selected k: the gap to brute force
      const px = plot.x(k);
      drawCurve(ctx, plot, [[k, 0], [k, 1.08]], INK.accentSoft, 1, [3, 4]);
      if (k >= 3) {
        const best = Math.min(row.ppsz, row.schoning);
        ctx.save();
        ctx.strokeStyle = INK.brute;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(px + 9, plot.y(1));
        ctx.lineTo(px + 9, plot.y(best));
        ctx.moveTo(px + 5, plot.y(1));
        ctx.lineTo(px + 13, plot.y(1));
        ctx.moveTo(px + 5, plot.y(best));
        ctx.lineTo(px + 13, plot.y(best));
        ctx.stroke();
        ctx.restore();
        const right = k > 9;
        label(
          ctx,
          `gap ${(1 - best).toFixed(3)}`,
          px + (right ? -8 : 17),
          plot.y((1 + best) / 2),
          INK.text,
          right ? 'right' : 'left'
        );
      }
    },
    [rows, world, k, showSchoning, showPpsz, phase, row]
  );

  const pick = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px] = pointerPos(e);
    const plot = makePlot(e.currentTarget.clientWidth, HEIGHT, [K_MIN - 0.4, K_MAX + 0.4], [0, 1.08], MARGIN);
    const kk = Math.round(plot.xInv(px));
    if (kk >= K_MIN && kk <= K_MAX && kk !== k) setK(kk);
  };

  const fmtBase = (rate: number) => (rate <= 1e-9 ? 'polynomial' : `${baseFromRate(rate).toFixed(3)}ⁿ`);
  const gapPpsz = 1 - row.ppsz;

  const worldText: Record<World, React.ReactNode> = {
    eth: (
      <>
        <strong>ETH world.</strong> Here the true exponent s₃ is some positive number, at most
        PPSZ’s 0.386 because that algorithm exists. Since s<sub>k</sub> never decreases
        with k, the whole ladder from k = 3 up stays off the floor.
      </>
    ),
    seth: (
      <>
        <strong>SETH world.</strong> Here the true s<sub>k</sub> climbs all the way to 1: for every ε &gt; 0 some k-SAT needs
        2<sup>(1−ε)n</sup>. The dashed curve is a schematic shape, not data; SETH says only where it ends up.
      </>
    ),
    neither: (
      <>
        <strong>No hypothesis.</strong> The coloured upper bounds are proved, and nothing holds the exponents off the floor. The Lean proofs
        of October 2026, re-checked independently and not yet refereed, put every s<sub>k</sub> at 0: a 2<sup>o(n)</sup> algorithm for k-SAT, which would not contradict P ≠ NP.
      </>
    ),
  };

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full cursor-pointer touch-none"
        style={{ height: HEIGHT }}
        aria-label="Exponent per variable of k-SAT algorithms against k; tap a column to choose k"
        onPointerDown={pick}
        onPointerMove={pick}
      />
      <DemoControls>
        <div className="flex flex-wrap items-center gap-3">
          <OptionGroup<World>
            aria-label="Hypothesis"
            value={world}
            onValueChange={setWorld}
            options={[
              { value: 'eth', label: 'ETH world' },
              { value: 'seth', label: 'SETH world' },
              { value: 'neither', label: 'Neither' },
            ]}
          />
          <ToggleButton pressed={showSchoning} onPressedChange={setShowSchoning}>
            Schöning
          </ToggleButton>
          <ToggleButton pressed={showPpsz} onPressedChange={setShowPpsz} tone="amber">
            PPSZ
          </ToggleButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`k = ${k}`} label="clause width (hover or tap the chart)" />
          <DemoStat value={fmtBase(row.schoning)} label="Schöning, (2 − 2/k)ⁿ" />
          <DemoStat value={fmtBase(row.ppsz)} label="PPSZ" tone="amber" />
          <DemoStat
            value={k >= 3 ? `${(gapPpsz * k).toFixed(2)}` : '—'}
            label="k × (1 − PPSZ rate): roughly constant, so the gap shrinks like 1/k"
          />
        </div>
        <DemoCallout tone={world === 'neither' ? undefined : 'rose'}>
          {k === 2 ? (
            <>2-SAT is solvable in linear time: its exponent is 0, a genuinely different world from k ≥ 3.</>
          ) : (
            <>
              {k}-SAT: brute force 2ⁿ, Schöning <MathText>{fmtBase(row.schoning)}</MathText>, PPSZ <MathText>{fmtBase(row.ppsz)}</MathText>. Both families
              save a fraction of the exponent that shrinks like 1/k, so as k grows they creep up towards 2ⁿ — evidence
              that motivates SETH, not a proof of it.{' '}
            </>
          )}{' '}
          {worldText[world]}
        </DemoCallout>
        <DemoNote>
          A bound 2<sup>r·n</sup> is plotted at height r: 1 is brute force, 0 is subexponential. The solid lines are proved
          algorithms (Schöning 1999; PPSZ with Hertli’s 2011 analysis), so they are upper bounds on the true exponent
          s<sub>k</sub>. Rose shading is what a hypothesis would forbid — the true s<sub>k</sub> lies between the shading and the lowest
          line. The blue column is 2-SAT, which is in P.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
