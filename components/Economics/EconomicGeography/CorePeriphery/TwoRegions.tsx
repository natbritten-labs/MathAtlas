'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { drawScreenText, useAnimationFrame, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { FKV, breakPoint, migrate, shortRun, sustainPoint } from '@/lib/economics/economic-geography/core-periphery';
import { seededRandom } from '@/lib/economics/economic-geography/zipf';
import { FARMER, REGION, SMALL_FONT, TINY_FONT, withAlpha } from '../shared/map';

/**
 * Krugman's two regions, alive. Farmers (green) stay where they are; factory
 * workers drift toward whichever region pays the higher real wage. Crates
 * of manufactures cross the bridge both ways and melt as they go: iceberg
 * transport costs, where part of every shipment is used up getting there.
 * When shipping is dear, each region makes most of what it consumes and the
 * even split is stable. Make shipping cheap and a small accidental advantage
 * snowballs: industry piles into one region, which becomes the core.
 */

const HEIGHT = 330;
const TIMELINE = 130;
const WORKERS = 80;
const FARMERS = 36;
const CRATES = 16;
const HISTORY = 600;

export function TwoRegions() {
  const [T, setT] = useState(2.0);
  const [lambda, setLambda] = useState(0.5);
  const [running, setRunning] = useState(true);
  const [history, setHistory] = useState<number[]>([0.5]);
  const time = useRef(0);
  const sample = useRef(0);
  const rand = useRef(seededRandom(1991)).current;

  const spots = useMemo(() => {
    const r = seededRandom(5);
    const pick = () => {
      const a = 2 * Math.PI * r();
      const d = Math.sqrt(r());
      return [Math.cos(a) * d, Math.sin(a) * d] as const;
    };
    return {
      workers: Array.from({ length: WORKERS }, () => [pick(), pick()] as const),
      farmers: Array.from({ length: FARMERS }, (_, i) => [i % 2, ...pick()] as const),
    };
  }, []);
  // where each worker is drawn, eased toward its home region
  const shown = useRef<number[]>(Array.from({ length: WORKERS }, (_, k) => (k < WORKERS / 2 ? 0 : 1)));

  useAnimationFrame((dt) => {
    time.current += dt;
    const p = { ...FKV, T };
    // migration, plus a whisper of random shocks so a knife-edge never stays balanced
    const next = Math.min(1, Math.max(0, migrate(p, lambda, dt * 2.5) + (rand() - 0.5) * 2e-4));
    setLambda(next);
    sample.current += dt;
    if (sample.current > 0.05) {
      sample.current = 0;
      setHistory((h) => [...h.slice(-HISTORY + 1), next]);
    }
  }, running);

  const tb = breakPoint(FKV);
  const ts = sustainPoint(FKV);
  const sr = shortRun({ ...FKV, T }, lambda);

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = ECON.background;
      ctx.fillRect(0, 0, width, height);
      const R = Math.min(width * 0.2, height * 0.36);
      const centres = [
        [width * 0.25, height * 0.56],
        [width * 0.75, height * 0.56],
      ] as const;
      // the road between them
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(centres[0][0] + R * 0.9, centres[0][1]);
      ctx.lineTo(centres[1][0] - R * 0.9, centres[1][1]);
      ctx.stroke();
      ctx.setLineDash([8, 8]);
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.25)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.setLineDash([]);
      // the regions, glowing in proportion to their share of industry
      [0, 1].forEach((i) => {
        const share = i === 0 ? lambda : 1 - lambda;
        const [cx, cy] = centres[i];
        const g = ctx.createRadialGradient(cx, cy, R * 0.1, cx, cy, R * 1.15);
        g.addColorStop(0, withAlpha(REGION[i], 0.1 + 0.35 * share));
        g.addColorStop(1, withAlpha(REGION[i], 0.03));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx, cy, R * 1.12, 0, 2 * Math.PI);
        ctx.fill();
        ctx.strokeStyle = withAlpha(REGION[i], 0.6);
        ctx.lineWidth = 1.5;
        ctx.stroke();
        // factories: chimneys in the middle, more of them with more industry
        const n = Math.round(share * 8);
        for (let f = 0; f < n; f++) {
          const fx = cx - 36 + (f % 4) * 20;
          const fy = cy - 8 + Math.floor(f / 4) * 22;
          ctx.fillStyle = 'rgba(203, 213, 225, 0.65)';
          ctx.fillRect(fx, fy, 14, 10);
          ctx.fillRect(fx + 9, fy - 9, 3, 9);
          // smoke
          const t = time.current * 0.8 + f;
          for (let s = 0; s < 3; s++) {
            const u = (t + s / 3) % 1;
            ctx.beginPath();
            ctx.arc(fx + 10.5 + u * 6, fy - 11 - u * 16, 1.5 + u * 3, 0, 2 * Math.PI);
            ctx.fillStyle = `rgba(226, 232, 240, ${0.25 * (1 - u)})`;
            ctx.fill();
          }
        }
        const label = i === 0 ? 'West' : 'East';
        drawScreenText(ctx, `${label}: ${Math.round(share * 100)}% of industry`, cx, cy - R * 1.12 - 6, { color: REGION[i], align: 'center', baseline: 'bottom', font: SMALL_FONT });
        const w = i === 0 ? sr.omega1 : sr.omega2;
        drawScreenText(ctx, `real wage ${w.toFixed(3)}`, cx, cy + R * 1.12 + 4, { color: ECON.muted, align: 'center', font: TINY_FONT });
      });
      // farmers stay put
      for (const [i, x, y] of spots.farmers) {
        ctx.fillStyle = FARMER;
        ctx.beginPath();
        ctx.arc(centres[i][0] + x * R * 0.95, centres[i][1] + y * R * 0.95, 2.6, 0, 2 * Math.PI);
        ctx.fill();
      }
      // workers walk toward their region; the first λN live in the West
      const west = Math.round(lambda * WORKERS);
      spots.workers.forEach(([a, b], k) => {
        const target = k < west ? 0 : 1;
        const s = shown.current;
        s[k] += (target - s[k]) * 0.06;
        const u = s[k];
        const xa = centres[0][0] + a[0] * R * 0.8;
        const ya = centres[0][1] + a[1] * R * 0.8;
        const xb = centres[1][0] + b[0] * R * 0.8;
        const yb = centres[1][1] + b[1] * R * 0.8;
        // in transit, workers bend onto the road
        const lift = Math.sin(Math.PI * u);
        const x = xa + (xb - xa) * u;
        const y = ya + (yb - ya) * u + (centres[0][1] - (ya + (yb - ya) * u)) * lift;
        ctx.fillStyle = u < 0.5 ? REGION[0] : REGION[1];
        ctx.fillRect(x - 2.2, y - 2.2, 4.4, 4.4);
      });
      // crates of manufactures shipped both ways, shrinking by the iceberg cost
      const x0 = centres[0][0] + R * 0.95;
      const x1 = centres[1][0] - R * 0.95;
      for (let c = 0; c < CRATES; c++) {
        const dir = c % 2;
        const u = (time.current * 0.18 + c / CRATES) % 1;
        const x = dir ? x1 + (x0 - x1) * u : x0 + (x1 - x0) * u;
        const size = 9 * Math.pow(T, -u);
        ctx.fillStyle = withAlpha(REGION[dir], 0.85);
        ctx.fillRect(x - size / 2, centres[0][1] - (dir ? 12 : -4) - size / 2, size, size);
      }
      drawScreenText(ctx, `crates shrink to 1/${T.toFixed(2)} on the way`, width / 2, centres[0][1] + 16, { color: ECON.muted, align: 'center', font: TINY_FONT });
      drawScreenText(ctx, '■ factory workers  ● farmers', 10, 8, { color: ECON.muted, font: TINY_FONT });
    },
    [lambda, T, sr.omega1, sr.omega2, history.length]
  );

  const { canvasRef: lineRef } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = ECON.background;
      ctx.fillRect(0, 0, width, height);
      const Y = (l: number) => 10 + (1 - l) * (height - 24);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.15)';
      ctx.lineWidth = 1;
      for (const l of [0, 0.5, 1]) {
        ctx.beginPath();
        ctx.moveTo(0, Y(l));
        ctx.lineTo(width, Y(l));
        ctx.stroke();
      }
      drawScreenText(ctx, 'all in West', 6, Y(1) + 2, { color: REGION[0], font: TINY_FONT });
      drawScreenText(ctx, 'even split', 6, Y(0.5) + 2, { color: ECON.muted, font: TINY_FONT });
      drawScreenText(ctx, 'all in East', 6, Y(0) - 14, { color: REGION[1], font: TINY_FONT });
      const n = history.length;
      ctx.strokeStyle = ECON.price;
      ctx.lineWidth = 2;
      ctx.beginPath();
      history.forEach((l, i) => {
        const x = width - 8 - ((n - 1 - i) / (HISTORY - 1)) * (width - 80);
        if (i) ctx.lineTo(x, Y(l));
        else ctx.moveTo(x, Y(l));
      });
      ctx.stroke();
      drawScreenText(ctx, 'West’s share of industry over the last 30 seconds', width - 8, height - 13, { color: ECON.muted, align: 'right', font: TINY_FONT });
    },
    [history]
  );

  const nudge = (d: number) => setLambda((l) => Math.min(1, Math.max(0, l + d)));
  const gap = sr.omega1 - sr.omega2;
  const regime = T > ts ? 'dear' : T > tb ? 'middling' : 'cheap';

  return (
    <DemoFrame>
      <canvas ref={canvasRef} className="block w-full" style={{ height: HEIGHT }} role="img" aria-label={`Two regions. West has ${Math.round(lambda * 100)}% of industry; transport cost ${T.toFixed(2)}.`} />
      <canvas ref={lineRef} className="block w-full border-t" style={{ height: TIMELINE }} role="img" aria-label="Timeline of West's share of industry." />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${Math.round(lambda * 100)}%`} label="of industry in the West" tone="teal" />
          <DemoStat value={sr.omega1.toFixed(3)} label="real wage in the West" tone="teal" />
          <DemoStat value={sr.omega2.toFixed(3)} label="real wage in the East" tone="fuchsia" />
          <DemoStat value={T.toFixed(2)} label="units shipped per unit that arrives" tone="amber" />
        </div>
        <DemoCallout>
          {regime === 'dear' ? (
            <>
              Shipping is dear, so each region’s factories mainly serve their own farmers, and a region with more factories has to
              compete harder for the same local market. Nudge the workers and they drift back: the even split is stable.
            </>
          ) : regime === 'middling' ? (
            <>
              In between. A small nudge dies away, but a big one tips the balance: with cheap enough imports, the bigger region’s
              larger market and lower prices draw ever more workers. Both the even split and a single core are stable here.
            </>
          ) : (
            <>
              Shipping is cheap. Factories can serve the whole country from one place, so they crowd where the market is biggest,
              and the market is biggest where the factories are. Any tiny imbalance snowballs until{' '}
              {lambda > 0.5 ? 'the West' : 'the East'} holds nearly all the industry{Math.abs(gap) < 0.002 && (lambda < 0.02 || lambda > 0.98) ? ', and stays there' : ''}.
            </>
          )}
        </DemoCallout>
        <LabeledSlider label="Transport cost T (units shipped per unit that arrives)" value={T} displayValue={T.toFixed(2)} min={1.1} max={2.4} step={0.01} tone="amber" onValueChange={setT} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setRunning((r) => !r)}>{running ? 'Pause' : 'Resume'}</ActionButton>
          <ActionButton onClick={() => nudge(0.1)}>Send 8 workers West</ActionButton>
          <ActionButton onClick={() => nudge(-0.1)}>Send 8 workers East</ActionButton>
          <ActionButton onClick={() => { setLambda(0.5); shown.current = shown.current.map((_, k) => (k < WORKERS / 2 ? 0 : 1)); }}>Even split</ActionButton>
        </div>
        <DemoNote>
          Krugman (1991) with σ = 5 (how easily one variety substitutes for another) and 40% of spending on manufactures. Workers
          move at a rate proportional to the real-wage gap. The even split breaks below T ≈ {tb.toFixed(2)}; a single core can
          survive below T ≈ {ts.toFixed(2)}.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
