'use client';

import { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { drawScreenText, useAnimationFrame, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { useCanvasDrag } from '@/components/Economics/FirmsAndMarkets/shared/chart';
import { TINY, panel, useOnScreen, yTicks, type Box } from '@/components/Economics/EmergentEconomies/shared/sim';
import { contagionPoint, type BalanceSheet } from '@/lib/economics/bubbles-and-panics/contagion';
import { FAILED } from '../shared/colors';

/**
 * Haldane's "robust yet fragile" curve, filled in live by simulation. For
 * each connectivity, thousands of random 100-bank networks have one bank
 * knocked out. The rose curve is how often the failure spreads to more than
 * 5% of the system; the gold curve is how much of the system goes down when
 * it does. Sparse networks are safe because shocks can't travel; dense ones
 * because each bank is diversified. In between lies a window where
 * contagion is likely and, when it happens, it takes almost everything.
 * Near the right edge of the window the system is quiet almost always, and
 * catastrophic on the rare occasions it is not.
 */

const HEIGHT = 360;
const N = 100;
const Z_MAX = 12;
const ZS = Array.from({ length: 48 }, (_, i) => (i + 1) * 0.25);
const TRIALS = 240;
const BATCH = 20;
const CAPITALS = [
  { value: 0.03, label: '3%' },
  { value: 0.04, label: '4%' },
  { value: 0.06, label: '6%' },
];

interface Tally {
  trials: number;
  hits: number;
  /** sum of cascade sizes over the hits */
  extent: number;
}

const empty = () => ZS.map((): Tally => ({ trials: 0, hits: 0, extent: 0 }));

export function RobustYetFragile() {
  const [capital, setCapital] = useState(0.04);
  const [z, setZ] = useState(6);
  const tallyRef = useRef<Tally[]>(empty());
  const nextRef = useRef(0);
  const [done, setDone] = useState(false);
  const [, setVersion] = useState(0);
  const frameRef = useRef<HTMLDivElement>(null);
  const visible = useOnScreen(frameRef);
  const boxRef = useRef<Box | null>(null);

  useAnimationFrame(() => {
    const sheet: BalanceSheet = { interbank: 0.2, capital };
    // a few connectivities per frame, round-robin, so the whole curve sharpens together
    for (let k = 0; k < 3; k++) {
      const i = nextRef.current % ZS.length;
      const t = tallyRef.current[i];
      if (t.trials >= TRIALS) {
        setDone(true);
        break;
      }
      const p = contagionPoint(N, ZS[i], BATCH, sheet, 1 + i * 7919 + t.trials);
      const hits = Math.round(p.frequency * BATCH);
      t.trials += BATCH;
      t.hits += hits;
      t.extent += p.extent * hits;
      nextRef.current++;
    }
    setVersion((v) => v + 1);
    redraw();
  }, visible && !done);

  const drag = useCanvasDrag((px) => {
    const b = boxRef.current;
    if (!b) return;
    setZ(Math.max(0.25, Math.min(Z_MAX, Math.round((((px - b.x) / b.w) * Z_MAX) * 4) / 4)));
  });

  const { canvasRef, redraw } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = ECON.background;
      ctx.fillRect(0, 0, width, height);
      const b = panel(ctx, { x: 10, y: 10, w: width - 20, h: height - 20 }, 'One bank fails: what happens to the system?', { padLeft: 38, padBottom: 30 });
      boxRef.current = b;
      yTicks(ctx, b, [0, 0.25, 0.5, 0.75, 1], 0, 1, (v) => `${Math.round(v * 100)}%`);
      const X = (v: number) => b.x + (v / Z_MAX) * b.w;
      const Y = (v: number) => b.y + b.h - v * b.h;
      for (let v = 0; v <= Z_MAX; v += 2) drawScreenText(ctx, String(v), X(v), b.y + b.h + 4, { color: ECON.muted, align: 'center', font: TINY });
      drawScreenText(ctx, 'connectivity: average loans per bank →', b.x + b.w, b.y + b.h + 16, { color: ECON.muted, align: 'right', font: TINY });
      const tally = tallyRef.current;
      const freq = tally.map((t) => (t.trials ? t.hits / t.trials : NaN));
      const ext = tally.map((t) => (t.hits ? t.extent / t.hits : NaN));
      // shade the contagion window
      ctx.fillStyle = 'rgba(244, 63, 94, 0.07)';
      ZS.forEach((v, i) => {
        if (freq[i] > 0.02) ctx.fillRect(X(v - 0.125), b.y, X(0.25) - X(0), b.h);
      });
      const curve = (vals: number[], color: string, width = 2.5) => {
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        let on = false;
        vals.forEach((v, i) => {
          if (!Number.isFinite(v)) {
            on = false;
            return;
          }
          if (on) ctx.lineTo(X(ZS[i]), Y(v));
          else ctx.moveTo(X(ZS[i]), Y(v));
          on = true;
        });
        ctx.stroke();
        vals.forEach((v, i) => {
          if (!Number.isFinite(v)) return;
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(X(ZS[i]), Y(v), 2.2, 0, Math.PI * 2);
          ctx.fill();
        });
      };
      curve(ext, ECON.price, 2);
      ctx.save();
      ctx.shadowColor = FAILED;
      ctx.shadowBlur = 8;
      curve(freq, '#fb7185');
      ctx.restore();
      drawScreenText(ctx, '● how often contagion breaks out', b.x + 8, b.y + 4, { color: '#fb7185', font: TINY });
      drawScreenText(ctx, '● share of banks lost when it does', b.x + 8, b.y + 18, { color: ECON.price, font: TINY });
      // the reader's connectivity
      const zx = X(z);
      ctx.strokeStyle = 'rgba(248, 250, 252, 0.7)';
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(zx, b.y);
      ctx.lineTo(zx, b.y + b.h);
      ctx.stroke();
      ctx.setLineDash([]);
    },
    [z, capital]
  );

  const i = Math.max(0, Math.min(ZS.length - 1, Math.round(z / 0.25) - 1));
  const t = tallyRef.current[i];
  const freq = t.trials ? t.hits / t.trials : 0;
  const ext = t.hits ? t.extent / t.hits : 0;
  const totalTrials = tallyRef.current.reduce((s, x) => s + x.trials, 0);

  return (
    <DemoFrame>
      <div ref={frameRef}>
        <canvas
          ref={canvasRef}
          className="block w-full touch-none cursor-ew-resize"
          style={{ height: HEIGHT }}
          role="img"
          aria-label={`At connectivity ${z}, one failure spreads to more than 5% of banks in ${Math.round(freq * 100)}% of simulated networks, taking down ${Math.round(ext * 100)}% of banks on average when it does.`}
          {...drag}
        />
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={z.toFixed(2)} label="loans per bank" tone="cyan" />
          <DemoStat value={`${Math.round(freq * 100)}%`} label="chance of contagion" alarming={freq > 0.05} />
          <DemoStat value={t.hits ? `${Math.round(ext * 100)}%` : '–'} label="banks lost, if it spreads" tone="amber" />
          <DemoStat value={totalTrials.toLocaleString('en-US')} label="networks simulated" />
        </div>
        <DemoCallout>
          {z < 1 ? (
            <>Too few links: most banks are islands, and a failure has nowhere to spread.</>
          ) : freq > 0.3 ? (
            <>
              Inside the window: the vulnerable banks form a connected web, so a single failure usually spreads, and when it
              does it takes nearly everything.
            </>
          ) : freq > 0.005 ? (
            <>
              The edge of the window, robust yet fragile. Contagion is rare here, so the system looks safe year after year, but
              when it does break out it is still close to total. Drag right to see the danger fade.
            </>
          ) : (
            <>
              Dense enough that every bank is diversified: almost no single loss can sink anyone, and the shock nearly always stops at once. Drag
              across the chart to explore, or change the capital buffer and watch the window move.
            </>
          )}
        </DemoCallout>
        <LabeledSlider label="Connectivity: average loans per bank" value={z} displayValue={z.toFixed(2)} min={0.25} max={Z_MAX} step={0.25} tone="cyan" onValueChange={setZ} />
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Capital buffer</span>
          <OptionGroup
            options={CAPITALS}
            value={capital}
            onValueChange={(v) => {
              setCapital(v);
              tallyRef.current = empty();
              nextRef.current = 0;
              setDone(false);
            }}
            aria-label="Capital buffer"
          />
        </div>
        <DemoNote>
          {TRIALS} random networks of {N} banks at each connectivity; contagion means more than 5% of banks fail, as in Gai and
          Kapadia (2010). The dots fill in as the simulation runs.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
