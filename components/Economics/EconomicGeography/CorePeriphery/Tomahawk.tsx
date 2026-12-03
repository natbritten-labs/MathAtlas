'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { drawScreenText, makeView, useAnimationFrame, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { breakPoint, equilibria, migrate, sustainPoint } from '@/lib/economics/economic-geography/core-periphery';
import { seededRandom } from '@/lib/economics/economic-geography/zipf';
import { REGION, SMALL_FONT, TINY_FONT } from '../shared/map';

/**
 * The tomahawk: every long-run equilibrium for every transport cost. The
 * handle is the even split, stable at high transport costs; the blade is
 * the pair of full cores at low ones; between the break point and the
 * sustain point both are stable, separated by unstable tipping points. The
 * glowing dot is an actual economy, its industry share following the
 * migration dynamics as you scrub the transport cost: lower it and the even
 * split suddenly collapses into a core; raise it again and the core hangs on
 * well past where it formed. History matters.
 */

const HEIGHT = 400;
const SIGMA = 5;
const T_MIN = 1.02;
const TRAIL = 900;

export function Tomahawk() {
  const [mu, setMu] = useState(0.4);
  const [T, setT] = useState(2.2);
  const [lambda, setLambda] = useState(0.5);
  const [sweep, setSweep] = useState<0 | -1 | 1>(0);
  const [trail, setTrail] = useState<[number, number][]>([]);
  const rand = useRef(seededRandom(2008)).current;

  const base = useMemo(() => ({ mu, sigma: SIGMA }), [mu]);
  const tb = breakPoint(base);
  const ts = sustainPoint(base);
  const tMax = Math.max(2.4, Math.ceil(ts * 1.25 * 10) / 10);

  // the bifurcation diagram, computed once per manufacturing share
  const diagram = useMemo(() => {
    const out: { T: number; eqs: ReturnType<typeof equilibria> }[] = [];
    const steps = 90;
    for (let i = 0; i <= steps; i++) {
      const t = T_MIN + ((tMax - T_MIN) * i) / steps;
      out.push({ T: t, eqs: equilibria({ ...base, T: t }, 30) });
    }
    return out;
  }, [base, tMax]);

  useAnimationFrame((dt) => {
    let t = T;
    if (sweep) {
      t = Math.min(tMax, Math.max(T_MIN + 0.03, T + sweep * 0.12 * dt));
      if (t === tMax || t === T_MIN + 0.03) setSweep(0);
      setT(t);
    }
    const next = Math.min(1, Math.max(0, migrate({ ...base, T: t }, lambda, dt * 3) + (rand() - 0.5) * 2e-4));
    setLambda(next);
    setTrail((tr) => {
      const last = tr[tr.length - 1];
      if (last && Math.abs(last[0] - t) < 0.002 && Math.abs(last[1] - next) < 0.002) return tr;
      return [...tr.slice(-TRAIL + 1), [t, next]];
    });
  }, true);

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const view = makeView({ xMin: T_MIN - (tMax - T_MIN) * 0.07, xMax: tMax + 0.02, yMin: -0.1, yMax: 1.08 }, width, height);
      ctx.fillStyle = ECON.background;
      ctx.fillRect(0, 0, width, height);
      // the bistable zone
      if (Number.isFinite(ts) && Number.isFinite(tb)) {
        ctx.fillStyle = 'rgba(253, 230, 138, 0.06)';
        ctx.fillRect(view.sx(tb), view.sy(1), view.sx(ts) - view.sx(tb), view.sy(0) - view.sy(1));
        drawScreenText(ctx, 'both stable', view.sx((tb + ts) / 2), view.sy(1) + 4, { color: 'rgba(253, 230, 138, 0.7)', align: 'center', font: TINY_FONT });
      }
      // axes
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.12)';
      ctx.lineWidth = 1;
      for (let t = Math.ceil(T_MIN * 5) / 5; t <= tMax + 1e-9; t += 0.2) {
        ctx.beginPath();
        ctx.moveTo(view.sx(t), view.sy(0));
        ctx.lineTo(view.sx(t), view.sy(1));
        ctx.stroke();
        drawScreenText(ctx, t.toFixed(1), view.sx(t), view.sy(0) + 6, { color: ECON.muted, align: 'center', font: TINY_FONT });
      }
      for (const [l, label] of [[0, 'all East'], [0.5, '½'], [1, 'all West']] as const) {
        drawScreenText(ctx, label, view.sx(T_MIN) - 4, view.sy(l), { color: l === 1 ? REGION[0] : l === 0 ? REGION[1] : ECON.muted, align: 'right', baseline: 'middle', font: TINY_FONT });
      }
      // the diagram: stable branches solid, unstable dashed
      const seg = (a: [number, number], b: [number, number], stable: boolean) => {
        ctx.strokeStyle = stable ? ECON.equilibrium : 'rgba(148, 163, 184, 0.75)';
        ctx.lineWidth = stable ? 3 : 1.5;
        ctx.setLineDash(stable ? [] : [5, 4]);
        ctx.beginPath();
        ctx.moveTo(view.sx(a[0]), view.sy(a[1]));
        ctx.lineTo(view.sx(b[0]), view.sy(b[1]));
        ctx.stroke();
        ctx.setLineDash([]);
      };
      for (let i = 0; i < diagram.length - 1; i++) {
        const a = diagram[i];
        const b = diagram[i + 1];
        // corners and the even split
        for (const l of [0, 1]) {
          if (a.eqs.some((e) => e.lambda === l) && b.eqs.some((e) => e.lambda === l)) seg([a.T, l], [b.T, l], true);
        }
        const ha = a.eqs.find((e) => e.lambda === 0.5)!;
        const hb = b.eqs.find((e) => e.lambda === 0.5)!;
        seg([a.T, 0.5], [b.T, 0.5], ha.stable && hb.stable);
        // the unstable tipping points between them: the inner edges of the blade
        const ia = a.eqs.filter((e) => e.lambda > 0 && e.lambda < 0.5);
        const ib = b.eqs.filter((e) => e.lambda > 0 && e.lambda < 0.5);
        if (ia.length && ib.length) {
          seg([a.T, ia[0].lambda], [b.T, ib[0].lambda], false);
          seg([a.T, 1 - ia[0].lambda], [b.T, 1 - ib[0].lambda], false);
        }
      }
      // where the even split breaks and the core can last
      for (const [t, label] of [[tb, 'break point'], [ts, 'sustain point']] as const) {
        if (!Number.isFinite(t) || t > tMax) continue;
        ctx.strokeStyle = 'rgba(226, 232, 240, 0.3)';
        ctx.setLineDash([2, 4]);
        ctx.beginPath();
        ctx.moveTo(view.sx(t), view.sy(-0.02));
        ctx.lineTo(view.sx(t), view.sy(1.04));
        ctx.stroke();
        ctx.setLineDash([]);
        drawScreenText(ctx, `${label} ${t.toFixed(2)}`, view.sx(t), view.sy(1.04) - 2, { color: ECON.text, align: 'center', baseline: 'bottom', font: TINY_FONT });
      }
      // the economy's history, fading with age
      trail.forEach(([t, l], i) => {
        ctx.fillStyle = `rgba(56, 189, 248, ${0.08 + 0.5 * (i / trail.length)})`;
        ctx.fillRect(view.sx(t) - 1, view.sy(l) - 1, 2, 2);
      });
      ctx.save();
      ctx.shadowColor = '#38bdf8';
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.arc(view.sx(T), view.sy(lambda), 7, 0, 2 * Math.PI);
      ctx.fillStyle = '#e0f2fe';
      ctx.fill();
      ctx.restore();
      drawScreenText(ctx, 'West’s share of industry', 8, 6, { color: ECON.text, font: SMALL_FONT });
      drawScreenText(ctx, 'transport cost T → dearer', view.sx(tMax), view.sy(0) + 20, { color: ECON.muted, align: 'right', font: TINY_FONT });
      drawScreenText(ctx, '● the economy  — stable  - - unstable', width - 8, 6, { color: ECON.muted, align: 'right', font: TINY_FONT });
    },
    [diagram, trail, T, lambda, tb, ts, tMax]
  );

  const zone = T > ts ? 'high' : T > tb ? 'middle' : 'low';
  const cored = lambda < 0.05 || lambda > 0.95;

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full"
        style={{ height: HEIGHT }}
        role="img"
        aria-label={`Tomahawk bifurcation diagram. Break point ${tb.toFixed(2)}, sustain point ${ts.toFixed(2)}. The economy is at transport cost ${T.toFixed(2)} with ${Math.round(lambda * 100)}% of industry in the West.`}
      />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={T.toFixed(2)} label="transport cost now" tone="amber" />
          <DemoStat value={`${Math.round(lambda * 100)}%`} label="of industry in the West" tone="cyan" />
          <DemoStat value={tb.toFixed(2)} label="break point" />
          <DemoStat value={ts.toFixed(2)} label="sustain point" />
        </div>
        <DemoCallout>
          {zone === 'high' ? (
            cored ? (
              <>Transport is now so dear that the core cannot hold: firms in the empty region would pay more, and industry flows back toward an even split.</>
            ) : (
              <>On the handle: transport is dear and the even split is the only stable outcome. Lower the cost slowly and watch the economy ride along it.</>
            )
          ) : zone === 'middle' ? (
            cored ? (
              <>Inside the bistable zone with a core. Raise the cost and the core hangs on, all the way to the sustain point at {ts.toFixed(2)}, even though the even split would also be stable here. History decides.</>
            ) : (
              <>Inside the bistable zone, still evenly split. The even split is stable here, but so would be a core. Keep lowering the cost.</>
            )
          ) : cored ? (
            <>Below the break point: the even split has collapsed and industry has piled into one region. Now try raising the cost again.</>
          ) : (
            <>Below the break point the even split is unstable: the tiniest imbalance grows. Watch it go.</>
          )}
        </DemoCallout>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Transport cost T" value={T} displayValue={T.toFixed(2)} min={T_MIN + 0.03} max={tMax} step={0.01} tone="amber" onValueChange={(v) => { setSweep(0); setT(v); }} />
          <LabeledSlider label="Share of spending on manufactures μ" value={mu} displayValue={`${Math.round(mu * 100)}%`} min={0.2} max={0.6} step={0.05} onValueChange={(v) => { setMu(v); setTrail([]); }} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setSweep(-1)}>Let transport costs fall</ActionButton>
          <ActionButton onClick={() => setSweep(1)}>Let them rise again</ActionButton>
          <ActionButton onClick={() => { setSweep(0); setT(tMax - 0.1); setLambda(0.5); setTrail([]); }}>Start over</ActionButton>
        </div>
        <DemoNote>
          σ = {SIGMA}. Break point from Fujita, Krugman and Venables’s closed form; sustain point where a lone firm in the empty
          region would earn exactly the core’s real wage. With a larger share of spending on manufactures, agglomeration starts
          at higher transport costs. Small random shocks keep the economy from balancing on a knife-edge.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
