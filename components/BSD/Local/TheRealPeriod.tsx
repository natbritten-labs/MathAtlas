'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { makeBoard } from '@/components/Geometry/shared/board';
import { getEntry } from '@/lib/bsd/catalogue';
import { lDataOf, tamagawaNumbers } from '@/lib/bsd/formula';
import { complexPeriods, cumulativePeriod, periodIntegrand, type PeriodLatticeBasis, type PeriodPiece } from '@/lib/bsd/local';
import { realPeriod } from '@/lib/bsd/period';
import { torsionPoints } from '@/lib/bsd/torsion';
import { lValue } from '@/lib/langlands/lfunction';
import { INK, disc, drawAxes, label, makePlot, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { curveWindow, fixed, num, tickLabel, useAfterMount, type CurveWindow } from './shared';

/**
 * The real period, filled along the curve. The real points of a catalogue curve are drawn with
 * their thickness showing how much of the integral |dx/(2y + a₁x + a₃)| each stretch carries; Play
 * fills the integral piece by piece, the counter rising to Ω. Beside it, the period lattice Λ, with
 * each real piece of the curve the image of a horizontal segment of length ω₁ in ℂ/Λ, filled in
 * step. The isogeny class 11a shows Ω changing by factors of 5 while L(E, 1) stays put.
 */

const CURVES = ['11a1', '11a2', '11a3', '14a1', '37a1', '389a1', '5077a1'] as const;
type CurveId = (typeof CURVES)[number];
const ISOGENY: readonly CurveId[] = ['11a1', '11a2', '11a3'];

/** Seconds for one full fill. */
const FILL_SECONDS = 7;

export function TheRealPeriod() {
  const [id, setId] = useState<CurveId>('11a1');
  const entry = getEntry(id);
  return (
    <DemoFrame>
      <DemoControls className="border-b border-t-0">
        <OptionGroup
          aria-label="Curve"
          options={CURVES.map((c) => ({ value: c, label: c }))}
          value={id}
          onValueChange={setId}
        />
        <div className="text-xs text-muted-foreground">
          {entry.equation}. {entry.note}
        </div>
      </DemoControls>
      <PeriodPanel key={id} id={id} />
    </DemoFrame>
  );
}

interface Located {
  piece: number;
  /** Position on the curve, or null when the point is off towards O. */
  at: { x: number; y: number } | null;
}

/** Where the running integral `z` (over all pieces in order) has reached. */
function locate(pieces: PeriodPiece[], z: number): Located {
  let rest = z;
  for (let k = 0; k < pieces.length; k++) {
    const piece = pieces[k];
    if (rest <= piece.total || k === pieces.length - 1) {
      const nodes = piece.nodes;
      if (nodes.length === 0 || rest < nodes[0].z || rest > nodes[nodes.length - 1].z) return { piece: k, at: piece.kind === 'egg' && nodes.length > 0 ? { x: nodes[0].x, y: nodes[0].y } : null };
      let lo = 0;
      let hi = nodes.length - 1;
      while (hi - lo > 1) {
        const mid = (lo + hi) >> 1;
        if (nodes[mid].z <= rest) lo = mid;
        else hi = mid;
      }
      const a = nodes[lo];
      const b = nodes[hi];
      const t = b.z > a.z ? (rest - a.z) / (b.z - a.z) : 0;
      return { piece: k, at: { x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y) } };
    }
    rest -= piece.total;
  }
  return { piece: 0, at: null };
}

/** The part of the integral carried by stretches of the curve outside the window. */
function shareOutside(pieces: PeriodPiece[], w: CurveWindow, omega: number): number {
  let out = 0;
  for (const piece of pieces) {
    let prevZ = 0;
    let prevIn = false;
    piece.nodes.forEach((n, i) => {
      const inside = n.x >= w.x[0] && n.x <= w.x[1] && n.y >= w.y[0] && n.y <= w.y[1];
      if (i === 0 ? !inside : !(inside && prevIn)) out += n.z - prevZ;
      prevZ = n.z;
      prevIn = inside;
    });
    if (!prevIn) out += piece.total - prevZ;
  }
  return omega > 0 ? out / omega : 0;
}

function PeriodPanel({ id }: { id: CurveId }) {
  const entry = getEntry(id);
  const E = entry.curve;
  const pieces = useMemo(() => cumulativePeriod(E, 240), [E]);
  const lattice = useMemo(() => complexPeriods(E), [E]);
  const omega = useMemo(() => realPeriod(E), [E]);
  const win = useMemo(() => curveWindow(E), [E]);
  const outside = useMemo(() => shareOutside(pieces, win, omega), [pieces, win, omega]);
  const [progress, setProgress] = useState(omega);
  const [running, setRunning] = useState(false);

  useAnimationLoop((dt) => {
    const next = Math.min(omega, progress + (dt * omega) / FILL_SECONDS);
    setProgress(next);
    if (next >= omega) setRunning(false);
  }, running);

  // Rounding-level, so computed after mount (the server's and the browser's last digits can differ).
  const residual = useAfterMount(() => Math.abs(pieces.reduce((s, p) => s + p.total, 0) - omega), id);
  const here = locate(pieces, progress);
  const integrandHere = here.at ? periodIntegrand(E, here.at.x) : null;
  const ref = entry.ref?.realPeriod;
  const done = progress >= omega - 1e-15;

  return (
    <>
      <div className="grid gap-3 p-4 lg:grid-cols-[3fr_2fr]">
        <CurveCanvas id={id} pieces={pieces} win={win} omega={omega} progress={progress} here={here} />
        <LatticeCanvas lattice={lattice} progress={progress} />
      </div>
      <DemoControls>
        <SimButtons
          running={running}
          onToggle={() => {
            if (done) setProgress(0);
            setRunning((r) => !r);
          }}
          onStep={() => setProgress((p) => (p >= omega - 1e-15 ? omega / 24 : Math.min(omega, p + omega / 24)))}
          onReset={() => {
            setRunning(false);
            setProgress(0);
          }}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fixed(progress, 10)} label="integral so far" tone="orange" />
          <DemoStat value={fixed(omega, 10)} label="Ω by Gauss’s mean (AGM)" tone="orange" />
          <DemoStat value={ref !== undefined ? fixed(ref, 10) : '—'} label={ref !== undefined ? 'Ω in the LMFDB (the check)' : 'no LMFDB value stored for this curve'} />
          <DemoStat
            value={`${lattice.components} × ${fixed(lattice.omega1.re, 6)}`}
            label={lattice.components === 2 ? 'two pieces, each worth ω_1' : 'one piece, worth ω_1'}
          />
          <DemoStat
            value={integrandHere !== null && integrandHere < 1e4 ? num(integrandHere, 5) : '—'}
            label={
              !here.at
                ? 'integrand: the point is off towards O'
                : integrandHere !== null && integrandHere < 1e4
                  ? `integrand 1/√f at x = ${num(here.at.x, 4)}`
                  : 'integrand: infinite where the curve turns vertical'
            }
          />
          <DemoStat value={`${num(100 * outside, 3)}%`} label="of Ω lies beyond the picture" />
          <DemoStat value={`${lattice.omega2.re === 0 ? '0' : fixed(lattice.omega2.re, 6)} + ${fixed(lattice.omega2.im, 6)}i`} label="ω_2, the other period" />
          <DemoStat value={residual !== null ? num(residual, 2) : '—'} label="filled total minus AGM value" />
        </div>
        {ISOGENY.includes(id) ? <IsogenyTable id={id} /> : <ShapeCallout components={lattice.components} />}
        <Legend>
          <Key colour={INK.curve}>the real curve (thicker where it carries more of Ω)</Key>
          <Key colour={INK.period}>the integral filled so far</Key>
          <Key colour={INK.chord} dashed>
            the period parallelogram
          </Key>
        </Legend>
        <DemoNote>
          The integral is computed along each piece after substitutions that remove the square-root ends (Gauss–Legendre on 480 cells per piece), independently of
          the AGM; the last stat shows how far apart the two are. Ω follows the LMFDB convention: the integral over the whole real curve, so it is ω<sub>1</sub> times the
          number of pieces.
        </DemoNote>
      </DemoControls>
    </>
  );
}

function ShapeCallout({ components }: { components: 1 | 2 }) {
  return (
    <DemoCallout tone="orange">
      {components === 2
        ? 'The discriminant is positive, so the real curve has two pieces, the egg and the branch through O. They carry exactly the same share of the integral, ω_1 each: in ℂ/Λ they are two parallel segments of the same length, and the lattice is a rectangle.'
        : 'The discriminant is negative, so the real curve is one piece, and the integral over it is ω_1 itself. In ℂ/Λ the piece is the horizontal segment from 0 to ω_1, and the lattice is slanted, with ω_2 sitting over the midpoint of ω_1.'}
    </DemoCallout>
  );
}

interface IsogenyRow {
  id: CurveId;
  omega: number;
  torsion: number;
  c11: number;
  lAtOne: number;
}

/** Ω, torsion and c₁₁ for the three curves of 11a, and L(E, 1) from each curve’s own point counts. */
function IsogenyTable({ id }: { id: CurveId }) {
  const rows = useAfterMount<IsogenyRow[]>(
    () =>
      ISOGENY.map((c) => {
        const e = getEntry(c);
        return {
          id: c,
          omega: realPeriod(e.curve),
          torsion: torsionPoints(e.curve).length,
          c11: tamagawaNumbers(e).find((t) => t.p === 11)?.c ?? 1,
          lAtOne: lValue(lDataOf(e), 1),
        };
      }),
    'isogeny',
  );
  if (!rows) return <div className="text-sm text-muted-foreground">computing L(E, 1) for the three curves…</div>;
  const base = rows[0].omega;
  return (
    <div className="space-y-2">
      <div className="relative overflow-x-auto rounded-lg border">
        <table className="w-full min-w-[520px] text-xs tabular-nums">
          <caption className="px-2 pt-2 text-left text-xs text-muted-foreground">
            The isogeny class 11a: three curves, one L-function. Each L(E, 1) is computed from that curve’s own point counts.
          </caption>
          <thead>
            <tr className="text-left text-muted-foreground">
              <th className="px-2 py-1 font-normal">curve</th>
              <th className="px-2 py-1 text-right font-normal">Ω</th>
              <th className="px-2 py-1 text-right font-normal">Ω ÷ Ω(11a1)</th>
              <th className="px-2 py-1 text-right font-normal">torsion</th>
              <th className="px-2 py-1 text-right font-normal">
                c<sub>11</sub>
              </th>
              <th className="px-2 py-1 text-right font-normal">Ω · c ÷ torsion²</th>
              <th className="px-2 py-1 text-right font-normal">L(E, 1)</th>
            </tr>
          </thead>
          <tbody className="font-mono">
            {rows.map((r) => (
              <tr key={r.id} style={{ color: r.id === id ? INK.period : undefined }}>
                <td className="px-2 py-0.5">{r.id}</td>
                <td className="px-2 py-0.5 text-right">{fixed(r.omega, 10)}</td>
                <td className="px-2 py-0.5 text-right">{num(r.omega / base, 6)}</td>
                <td className="px-2 py-0.5 text-right">{r.torsion}</td>
                <td className="px-2 py-0.5 text-right">{r.c11}</td>
                <td className="px-2 py-0.5 text-right">{fixed((r.omega * r.c11) / (r.torsion * r.torsion), 10)}</td>
                <td className="px-2 py-0.5 text-right" style={{ color: INK.analytic }}>
                  {fixed(r.lAtOne, 10)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-muted-foreground">
        Ω changes by factors of 5 between the curves, yet L(E, 1) does not move. The torsion and the Tamagawa number move too, and the combination in the last
        two columns comes out the same. The Full Formula lesson puts every term together.
      </p>
    </div>
  );
}

function CurveCanvas({
  id,
  pieces,
  win,
  omega,
  progress,
  here,
}: {
  id: string;
  pieces: PeriodPiece[];
  win: CurveWindow;
  omega: number;
  progress: number;
  here: Located;
}) {
  const ref = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, win.x, win.y, { left: 46, right: 12, top: 24, bottom: 28 });
      drawAxes(ctx, plot, win.xTicks, win.yTicks, { fmtX: tickLabel, fmtY: tickLabel });
      ctx.save();
      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 1;
      if (win.y[0] < 0 && win.y[1] > 0) {
        ctx.beginPath();
        ctx.moveTo(plot.left, plot.y(0));
        ctx.lineTo(plot.left + plot.width, plot.y(0));
        ctx.stroke();
      }
      if (win.x[0] < 0 && win.x[1] > 0) {
        ctx.beginPath();
        ctx.moveTo(plot.x(0), plot.top);
        ctx.lineTo(plot.x(0), plot.top + plot.height);
        ctx.stroke();
      }
      ctx.restore();

      // Screen length of the visible curve, to normalise the thickness.
      let visibleLength = 0;
      let visibleZ = 0;
      const inside = (x: number, y: number) => x >= win.x[0] && x <= win.x[1] && y >= win.y[0] && y <= win.y[1];
      for (const piece of pieces) {
        for (let i = 1; i < piece.nodes.length; i++) {
          const a = piece.nodes[i - 1];
          const b = piece.nodes[i];
          if (!inside(a.x, a.y) || !inside(b.x, b.y)) continue;
          visibleLength += Math.hypot(plot.x(b.x) - plot.x(a.x), plot.y(b.y) - plot.y(a.y));
          visibleZ += b.z - a.z;
        }
      }
      const average = visibleLength > 0 ? visibleZ / visibleLength : 1;

      ctx.save();
      ctx.beginPath();
      ctx.rect(plot.left, plot.top, plot.width, plot.height);
      ctx.clip();
      ctx.lineCap = 'round';
      let offset = 0;
      for (const piece of pieces) {
        for (let i = 1; i < piece.nodes.length; i++) {
          const a = piece.nodes[i - 1];
          const b = piece.nodes[i];
          if (!inside(a.x, a.y) && !inside(b.x, b.y)) continue;
          const ax = plot.x(a.x);
          const ay = plot.y(a.y);
          const bx = plot.x(b.x);
          const by = plot.y(b.y);
          const length = Math.hypot(bx - ax, by - ay);
          const density = length > 0 ? (b.z - a.z) / length / average : 4;
          const filled = offset + b.z <= progress + 1e-12;
          ctx.strokeStyle = filled ? INK.period : INK.curve;
          ctx.globalAlpha = filled ? 1 : 0.55;
          ctx.lineWidth = Math.max(1, Math.min(9, 1 + 2.2 * density));
          ctx.beginPath();
          ctx.moveTo(ax, ay);
          ctx.lineTo(bx, by);
          ctx.stroke();
        }
        offset += piece.total;
      }
      ctx.globalAlpha = 1;
      ctx.restore();

      if (here.at && inside(here.at.x, here.at.y)) {
        const x = plot.x(here.at.x);
        const y = plot.y(here.at.y);
        disc(ctx, x, y, 7, INK.background);
        disc(ctx, x, y, 5, INK.period);
      } else if (progress > 0 && progress < omega) {
        label(ctx, 'off towards O →', plot.left + plot.width - 6, plot.top + 10, INK.period, 'right');
      }
      label(ctx, `${id}: the real points`, plot.left + 6, 11, INK.dim);
    },
    [id, pieces, win, omega, progress, here],
  );
  return (
    <canvas
      ref={ref}
      className="h-[320px] w-full rounded-lg sm:h-[360px]"
      aria-label="The real points of the curve, drawn thicker where they carry more of the period integral, with the part already integrated in orange and a marker where the integral has reached."
    />
  );
}

function LatticeCanvas({ lattice, progress }: { lattice: PeriodLatticeBasis; progress: number }) {
  const ref = useCanvas(
    (ctx, width, height) => {
      const w1 = lattice.omega1.re;
      const w2 = lattice.omega2;
      const xs = [0, w1, w2.re, w1 + w2.re];
      const size = Math.max(w1, w2.im);
      const m = 0.28 * size;
      const b = makeBoard(ctx, width, height, {
        xMin: Math.min(...xs) - m,
        xMax: Math.max(...xs) + m,
        yMin: -m,
        yMax: w2.im + m,
      });
      const at = (s: number, t: number) => ({ x: s * w1 + t * w2.re, y: t * w2.im });
      // Neighbouring lattice points.
      for (let s = -3; s <= 4; s++) for (let t = -2; t <= 3; t++) b.point(at(s, t), INK.muted, 2);
      b.polygon([at(0, 0), at(1, 0), at(1, 1), at(0, 1)], { colour: INK.chord, dash: [5, 4], width: 1.2, fill: 'rgba(148, 163, 184, 0.08)' });
      // The real pieces: horizontal segments of length ω₁.
      const segments = lattice.components === 2 ? [0, 0.5] : [0];
      segments.forEach((t, k) => {
        const start = at(0, t);
        const end = at(1, t);
        b.segment(start, end, { colour: INK.curve, width: 2.5 });
        const filled = Math.max(0, Math.min(w1, progress - k * w1));
        if (filled > 0) b.segment(start, { x: start.x + filled, y: start.y }, { colour: INK.period, width: 5 });
        if (progress > k * w1 && progress < (k + 1) * w1) {
          b.point({ x: start.x + filled, y: start.y }, INK.background, 7);
          b.point({ x: start.x + filled, y: start.y }, INK.period, 5);
        }
        b.text({ x: start.x + w1 / 2, y: start.y }, k === 0 ? 'the piece through O' : 'the egg', { colour: INK.curve, align: 'center', dy: -12 });
      });
      b.point(at(0, 0), INK.text, 3.5);
      b.text(at(0, 0), '0', { colour: INK.text, dx: -6, dy: 12, align: 'right' });
      b.arrow(at(0, 0), at(1, 0), INK.measured, 1.2);
      b.text(at(1, 0), 'ω_1', { colour: INK.measured, dx: 6, dy: 12 });
      b.arrow(at(0, 0), at(0, 1), INK.measured, 1.2);
      b.text(at(0, 1), 'ω_2', { colour: INK.measured, dx: -8, dy: -6, align: 'right' });
      label(ctx, 'ℂ/Λ: the curve over the complex numbers', 8, 11, INK.dim);
    },
    [lattice, progress],
  );
  return (
    <canvas
      ref={ref}
      className="h-[260px] w-full rounded-lg sm:h-[360px]"
      aria-label="The period lattice: the fundamental parallelogram spanned by omega 1 and omega 2, with each real piece of the curve drawn as a horizontal segment of length omega 1, filled in step with the integral."
    />
  );
}
