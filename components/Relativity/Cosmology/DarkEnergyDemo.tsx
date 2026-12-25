'use client';

import { useEffect, useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, ToggleButton } from '@/components/shared/DemoControls';
import { profileMatter, sigmasForTwo, type Evidence } from '@/lib/relativity/cosmology';
import { zeroContour } from '@/lib/relativity/lensing';
import { Callout, clamp, disc, fmt, Grip, INK, Keep, Key, label, Legend, line, makePlot, Pair, Panel, polyline, SMALL, Stage } from '../shared/kit';

/** What is searched. Below w_a = −6 one kind of evidence alone would go on without end. */
const W0 = [-1.6, 0.9] as const;
const WA = [-6, 1.8] as const;
const NX = 30;
const NY = 39;
const cell = (i: number, n: number, [a, b]: readonly [number, number]) => a + ((b - a) * i) / n;
/** Δχ² that encloses 68.3%, 95.4% and 99.7% of a normal distribution in two dimensions. */
const LEVELS = [2.3, 6.18, 11.83];
interface Survey {
  key: string;
  grid: Float64Array;
  done: number;
  best: { w0: number; wa: number; matter: number; chi2: number } | null;
  constant: number;
}

/** Weigh the evidence that dark energy is changing. */
export function DarkEnergyDemo() {
  const [e, setE] = useState<Evidence>({ supernovae: true, rulers: false, cmb: false });
  const [at, setAt] = useState<[number, number]>([-0.7, -1]);
  const [survey, setSurvey] = useState<Survey | null>(null);
  const none = !e.supernovae && !e.rulers;

  useEffect(() => {
    if (none) return;
    const key = JSON.stringify(e);
    const grid = new Float64Array((NX + 1) * (NY + 1)).fill(NaN);
    let k = 0;
    let id = 0;
    const constant = profileMatter(-1, 0, e).chi2;
    let best: Survey['best'] = null;
    const work = () => {
      const stop = performance.now() + 12;
      while (k < grid.length && performance.now() < stop) {
        const w0 = cell(k % (NX + 1), NX, W0);
        const wa = cell(Math.floor(k / (NX + 1)), NY, WA);
        // Dark energy that would have outweighed matter in the early universe is left out: worked out a
        // little past the edge, so that the lines run up to it, and covered up in the picture.
        const fit = w0 + wa < 0.4 ? profileMatter(w0, wa, e) : null;
        grid[k] = fit ? fit.chi2 : 1e4;
        if (fit && w0 + wa < -0.02 && (!best || fit.chi2 < best.chi2)) best = { w0, wa, ...fit };
        k++;
      }
      if (k >= grid.length && best) {
        // Polish the best cell by halving steps.
        for (let h = 0.06; h > 0.004; h /= 2)
          for (let moved = true; moved; ) {
            moved = false;
            for (const [a, b] of [[h, 0], [-h, 0], [0, 3 * h], [0, -3 * h], [h, -3 * h], [-h, 3 * h]]) {
              const from: NonNullable<Survey['best']> = best;
              const q = profileMatter(from.w0 + a, from.wa + b, e);
              if (q.chi2 < from.chi2 - 1e-6 && from.wa + b >= WA[0] && from.w0 + a + from.wa + b < -0.02) {
                best = { w0: from.w0 + a, wa: from.wa + b, ...q };
                moved = true;
              }
            }
          }
      }
      setSurvey({ key, grid, done: k / grid.length, best, constant });
      if (k < grid.length) id = requestAnimationFrame(work);
    };
    id = requestAnimationFrame(work);
    return () => cancelAnimationFrame(id);
  }, [e, none]);

  const ready = !none && survey && survey.done >= 1 && survey.key === JSON.stringify(e) ? survey : null;
  const here = useMemo(() => (none ? null : profileMatter(at[0], at[1], e)), [at, e, none]);
  const contours = useMemo(() => {
    if (!ready?.best) return [];
    const { grid, best } = ready;
    const f = (x: number, y: number) => {
      const i = clamp(Math.round(((x - W0[0]) / (W0[1] - W0[0])) * NX), 0, NX);
      const j = clamp(Math.round(((y - WA[0]) / (WA[1] - WA[0])) * NY), 0, NY);
      return grid[j * (NX + 1) + i] - best.chi2;
    };
    return LEVELS.map((l) => zeroContour((x, y) => Math.min(60, f(x, y)) - l, W0[0], W0[1], WA[0], WA[1], NX, NY));
  }, [ready]);
  // Does the 99.7% region reach the lower edge of what was searched?
  const open = !!ready?.best && ready.grid.subarray(0, NX + 1).some((v) => v - ready.best!.chi2 < LEVELS[2]);
  const drop = ready?.best ? ready.constant - ready.best.chi2 : 0;
  const sigma = sigmasForTwo(drop);
  const mine = ready?.best && here ? here.chi2 - ready.best.chi2 : NaN;
  const put = (x: number, y: number) => {
    const w0 = clamp(x, W0[0], W0[1]);
    setAt([w0, clamp(y, WA[0], Math.min(WA[1], -0.03 - w0))]);
  };
  const geo = (w: number, h: number) => makePlot(w, h, [W0[0], W0[1]], [WA[0], WA[1]], { left: 34, right: 12, top: 28, bottom: 40 });
  const crossing = at[1] !== 0 ? 1 + (1 + at[0]) / at[1] : NaN;

  return (
    <DemoFrame>
      <Pair>
        <Panel title="Every kind of dark energy, and what the data allow" tone={INK.data}>
          <Stage
            label="Allowed values of dark energy's pressure today and its change"
            height={(w) => clamp(w * 0.9, 310, 400)}
            draw={(ctx, w, h) => {
              const p = geo(w, h);
              label(ctx, 'wₐ: how it changes', 8, 13, INK.dim, 'left', SMALL);
              for (const v of [-6, -4, -2, 0]) {
                line(ctx, p.left, p.y(v), p.left + p.width, p.y(v), INK.grid);
                label(ctx, fmt(v, 0), p.left - 6, p.y(v), INK.dim, 'right', SMALL);
              }
              for (const v of [-1.5, -1, -0.5, 0, 0.5]) {
                line(ctx, p.x(v), p.top, p.x(v), p.top + p.height, INK.grid);
                label(ctx, fmt(v, 1), p.x(v), p.top + p.height + 12, INK.dim, 'center', SMALL);
              }
              label(ctx, 'w₀: pressure over density today', p.left + p.width / 2, h - 9, INK.dim, 'center', SMALL);
              if (ready?.best) {
                const [cw, ch] = [p.width / NX, p.height / NY];
                ready.grid.forEach((v, k) => {
                  const s = Math.exp(-Math.max(0, v - ready.best!.chi2) / 5);
                  if (s < 0.01) return;
                  ctx.fillStyle = `rgba(251,113,133,${0.42 * s})`;
                  const [x, y] = [p.x(cell(k % (NX + 1), NX, W0)), p.y(cell(Math.floor(k / (NX + 1)), NY, WA))];
                  const [l, r] = [Math.round(Math.max(p.left, x - cw / 2)), Math.round(Math.min(p.left + p.width, x + cw / 2))];
                  const [t, b] = [Math.round(Math.max(p.top, y - ch / 2)), Math.round(Math.min(p.top + p.height, y + ch / 2))];
                  ctx.fillRect(l, t, r - l, b - t);
                });
                contours.forEach((c, i) => c.forEach(([a, b]) => line(ctx, p.x(a[0]), p.y(a[1]), p.x(b[0]), p.y(b[1]), INK.data, [2.6, 1.8, 1.1][i])));
                // Left out: dark energy that would have outweighed matter early on.
                ctx.fillStyle = '#141829';
                ctx.beginPath();
                for (const [a, b] of [[W0[0], -W0[0]], [W0[0], WA[1]], [W0[1], WA[1]], [W0[1], -W0[1]]]) ctx.lineTo(p.x(a), p.y(b));
                ctx.fill();
                label(ctx, 'too strong early on', p.left + p.width - 6, p.top + 12, INK.dim, 'right', SMALL);
                if (open) {
                  line(ctx, p.left, p.y(WA[0]), p.left + p.width, p.y(WA[0]), INK.data, 1.4, [3, 4]);
                  label(ctx, 'goes on below: not searched', p.left + 6, p.y(WA[0]) - 9, INK.data, 'left', SMALL);
                }
                const [bx, by] = [p.x(ready.best.w0), p.y(ready.best.wa)];
                line(ctx, bx - 6, by, bx + 6, by, INK.event, 2.4);
                line(ctx, bx, by - 6, bx, by + 6, INK.event, 2.4);
              } else label(ctx, none ? 'no evidence chosen' : `weighing: ${fmt(100 * (survey?.done ?? 0), 0)}%`, w / 2, h / 2, INK.dim, 'center', SMALL);
              disc(ctx, p.x(-1), p.y(0), 6, INK.exact);
              label(ctx, 'constant', p.x(-1) - 10, p.y(0) + 13, INK.exact, 'right', SMALL);
            }}
            overlay={(w, h) => {
              const p = geo(w, h);
              return <Grip x={p.x(at[0])} y={p.y(at[1])} colour={INK.mover} name="Your dark energy" value={`pressure over density today ${fmt(at[0], 2)}, change ${fmt(at[1], 2)}`} onMove={(x, y) => put(p.xInv(x), WA[0] + ((p.top + p.height - y) / p.height) * (WA[1] - WA[0]))} onNudge={(d, q) => put(at[0] + 0.02 * d, at[1] + 0.06 * q)} />;
            }}
          />
        </Panel>
        <Panel title="How dense your dark energy has been" tone={INK.mover}>
          <Stage
            label="Dark energy density through time compared with a constant"
            height={(w) => clamp(w * 0.9, 290, 400)}
            draw={(ctx, w, h) => {
              const p = makePlot(w, h, [0.25, 1], [0, 1.6], { left: 40, right: 12, top: 28, bottom: 40 });
              label(ctx, 'density of dark energy, today = 1', 8, 13, INK.dim, 'left', SMALL);
              for (const v of [0, 0.5, 1, 1.5]) {
                line(ctx, p.left, p.y(v), p.left + p.width, p.y(v), v ? INK.grid : INK.axis);
                label(ctx, fmt(v, 1), p.left - 6, p.y(v), INK.dim, 'right', SMALL);
              }
              for (const a of [0.25, 0.5, 0.75, 1]) label(ctx, a === 1 ? 'today' : fmt(a, 2), clamp(p.x(a), 30, w - 22), p.y(0) + 12, INK.dim, 'center', SMALL);
              label(ctx, 'size of the universe →', p.left + p.width / 2, h - 9, INK.dim, 'center', SMALL);
              const rho = (a: number) => a ** (-3 * (1 + at[0] + at[1])) * Math.exp(-3 * at[1] * (1 - a));
              line(ctx, p.left, p.y(1), p.left + p.width, p.y(1), INK.exact, 2, [5, 4]);
              ctx.save();
              ctx.beginPath();
              ctx.rect(p.left, p.top, p.width, p.height);
              ctx.clip();
              polyline(ctx, Array.from({ length: 121 }, (_, i) => {
                const a = 0.25 + (0.75 * i) / 120;
                return [p.x(a), p.y(clamp(rho(a), 0, 4))] as [number, number];
              }), INK.mover, 3);
              ctx.restore();
            }}
          />
        </Panel>
      </Pair>
      <DemoControls>
        <Legend>
          <Key colour={INK.data} dot>allowed: 68%, 95% and 99.7% lines</Key>
          <Key colour={INK.event}>best fit (cross)</Key>
          <Key colour={INK.exact} dot>cosmological constant</Key>
          <Key colour={INK.mover} dot>your choice</Key>
        </Legend>
        <div>
          <p className="mb-2 text-sm text-muted-foreground">Evidence to count:</p>
          <div className="flex flex-wrap gap-2">
            <ToggleButton pressed={e.supernovae} onPressedChange={(v) => setE({ ...e, supernovae: v })} aria-label="Supernovae">Supernovae (Union3)</ToggleButton>
            <ToggleButton pressed={e.rulers} onPressedChange={(v) => setE({ ...e, rulers: v, cmb: v && e.cmb })} aria-label="Galaxy rulers">Galaxy rulers (DESI 2025)</ToggleButton>
            <ToggleButton pressed={e.cmb} onPressedChange={(v) => setE({ ...e, cmb: v, rulers: v || e.rulers })} aria-label="Microwave background angle">Angle in the microwave background</ToggleButton>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => ready?.best && put(ready.best.w0, ready.best.wa)}>Go to the best fit</ActionButton>
          <ActionButton onClick={() => setAt([-1, 0])}>Back to a constant</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={ready ? `${fmt(sigma, 1)}σ` : '…'} label="preference for change over a constant" />
          <DemoStat value={Number.isFinite(mine) ? fmt(Math.max(0, mine), 1) : '…'} label="misfit of your choice above the best" />
        </div>
        <Callout>
          {none ? (
            <>Without evidence everything is allowed. Switch on some.</>
          ) : !ready ? (
            <>Trying {(NX + 1) * (NY + 1)} kinds of dark energy, and for each the share of matter that suits it best.</>
          ) : e.supernovae && e.rulers ? (
            <>Together they prefer a dark energy that has been thinning out lately, at {fmt(sigma, 1)}σ. If it is really constant, chance alone would do this about once in {fmt(1 / Math.max(1e-9, Math.exp(-drop / 2)), 0)} tries. Interesting, and not a discovery: physicists ask for 5σ, once in 1.7 million.{Number.isFinite(crossing) && crossing > 0.3 && crossing < 1 && Math.abs(at[1]) > 0.1 ? ` Yours passed through the value of a constant when the universe was ${fmt(crossing, 2)} of its present size.` : ''}</>
          ) : (
            <>{e.cmb ? 'Rulers and the microwave angle still leave' : 'One kind of evidence leaves'} a long band open{here && mine < LEVELS[1] && at[0] === -1 && at[1] === 0 ? ', and a constant lies inside it' : sigma < 2 ? ', and a constant is not excluded' : ''}. {e.supernovae ? 'Add the galaxy rulers: their band is tilted another way.' : 'Add the supernovae: their band is tilted another way.'}</>
          )}
        </Callout>
        <p className="text-xs leading-relaxed text-muted-foreground">
          This is our own fit, made in your browser from published numbers: Union3 (D. Rubin and colleagues, 2023), DESI DR2 (DESI Collaboration, arXiv:2503.14738, 2025) and one angle from Planck (2018), in flat space. With the same supernovae and the full microwave data DESI itself finds 3.8σ. We get less because we
          use a single angle from the microwave background and let the length of the ruler float, where DESI also uses what that light says about matter and the ruler.
        </p>
      </DemoControls>
      <Keep name="across" value={at[0]} min={W0[0]} max={W0[1]} onRestore={(x) => setAt(([, y]) => [x, y])} />
      <Keep name="up" value={at[1]} min={WA[0]} max={WA[1]} onRestore={(y) => setAt(([x]) => [x, Math.min(y, -0.03 - x)])} />
    </DemoFrame>
  );
}
