'use client';

import { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { drawScreenText, useAnimationFrame, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { TINY, panel, scaler, useOnScreen, useThrottle, yTicks, type Box } from '@/components/Economics/EmergentEconomies/shared/sim';
import { Playback } from '@/components/Economics/EmergentEconomies/shared/Playback';
import { DEFAULT_MARKET, createMarket, moments, stepMarket, type Market, type MarketParams } from '@/lib/economics/bubbles-and-panics/bubbles';
import { CHARTIST, FUNDAMENTALIST } from '../shared/colors';

/**
 * Fat tails. The same market runs for years in fast-forward, and every
 * day's price change lands in a histogram of returns measured in standard
 * deviations, on a log scale so the rare days show. The white curve is the
 * bell curve with the same spread. Near the middle they agree; out in the
 * tails the market has far more extreme days than the bell curve allows.
 * The strip beneath shows the latest returns in order: calm stretches and
 * stormy ones, bunched together. With fundamentalists alone, the tails and
 * the bunching disappear.
 */

const HEIGHT = 420;
const MAX_DAYS = 50000;
const BIN = 0.25;
const RANGE = 7;
const BINS = (2 * RANGE) / BIN;
const STRIP = 900;
/** Two-sided chance that a normal variable is more than 4 standard deviations from its mean. */
const NORMAL_BEYOND_4 = 6.334e-5;

type Mode = 'mixed' | 'fundamentalists';
const MODES = [
  { value: 'mixed' as const, label: 'Fundamentalists and chartists' },
  { value: 'fundamentalists' as const, label: 'Fundamentalists only' },
];

function params(mode: Mode): MarketParams {
  // a strong predisposition keeps every trader a fundamentalist
  return mode === 'mixed' ? DEFAULT_MARKET : { ...DEFAULT_MARKET, a0: 50 };
}

export function FatTails() {
  const [mode, setMode] = useState<Mode>('mixed');
  const [playing, setPlaying] = useState(false);
  const seedRef = useRef(5);
  const marketRef = useRef<Market>(createMarket(params('mixed'), 5));
  const returnsRef = useRef<number[]>([]);
  const [, setVersion] = useState(0);
  const throttle = useThrottle(0.25);
  const frameRef = useRef<HTMLDivElement>(null);
  const visible = useOnScreen(frameRef);

  function reset(next: Mode = mode) {
    seedRef.current++;
    marketRef.current = createMarket(params(next), seedRef.current);
    returnsRef.current = [];
    setVersion((v) => v + 1);
  }

  useAnimationFrame((dt) => {
    const m = marketRef.current;
    const r = returnsRef.current;
    for (let k = 0; k < 250 && r.length < MAX_DAYS; k++) {
      stepMarket(m);
      const n = m.p.length;
      r.push(m.p[n - 1] - m.p[n - 2]);
      if (m.p.length > 4000) {
        m.p.splice(0, 2000);
        m.nf.splice(0, 2000);
      }
    }
    if (r.length >= MAX_DAYS) setPlaying(false);
    throttle(dt, () => setVersion((v) => v + 1));
    redraw();
  }, playing && visible);

  const { canvasRef, redraw } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = ECON.background;
      ctx.fillRect(0, 0, width, height);
      const r = returnsRef.current;
      const color = mode === 'mixed' ? CHARTIST : FUNDAMENTALIST;
      const hb: Box = { x: 10, y: 10, w: width - 20, h: height - 130 };
      const b = panel(ctx, hb, 'Daily returns, in standard deviations (log scale)', { padLeft: 40, padBottom: 22 });
      const lo = 1e-5;
      const hi = 1;
      yTicks(ctx, b, [1e-4, 1e-3, 1e-2, 1e-1, 1], lo, hi, (v) => (v >= 0.01 ? String(v) : `1e${Math.round(Math.log10(v))}`), true);
      const sy = scaler(b, lo, hi, true);
      const sx = (z: number) => b.x + ((z + RANGE) / (2 * RANGE)) * b.w;
      for (let z = -6; z <= 6; z += 2) drawScreenText(ctx, z > 0 ? `+${z}` : String(z).replace('-', '−'), sx(z), b.y + b.h + 4, { color: ECON.muted, align: 'center', font: TINY });
      if (r.length > 50) {
        const { mean, sd } = moments(r);
        const counts = new Array<number>(BINS).fill(0);
        for (const v of r) {
          const z = (v - mean) / sd;
          const i = Math.floor((z + RANGE) / BIN);
          if (i >= 0 && i < BINS) counts[i]++;
        }
        for (let i = 0; i < BINS; i++) {
          if (!counts[i]) continue;
          const density = counts[i] / (r.length * BIN);
          const y = sy(Math.max(lo, density));
          ctx.fillStyle = color;
          ctx.globalAlpha = 0.75;
          ctx.fillRect(sx(-RANGE + i * BIN) + 0.5, y, (b.w / BINS) - 1, b.y + b.h - y);
        }
        ctx.globalAlpha = 1;
      }
      // the bell curve with the same spread
      ctx.save();
      ctx.beginPath();
      ctx.rect(b.x, b.y, b.w, b.h);
      ctx.clip();
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 1.75;
      ctx.beginPath();
      for (let i = 0; i <= 280; i++) {
        const z = -RANGE + (i / 280) * 2 * RANGE;
        const d = Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI);
        const y = sy(Math.max(lo * 0.5, d));
        if (i) ctx.lineTo(sx(z), y);
        else ctx.moveTo(sx(z), y);
      }
      ctx.stroke();
      ctx.restore();
      drawScreenText(ctx, 'bell curve', sx(2.3), sy(0.03), { color: '#f8fafc', font: TINY });
      drawScreenText(ctx, 'tails', sx(4.6), sy(2e-4) - 14, { color, font: TINY });
      // returns in order, the latest on the right
      const sb: Box = { x: 10, y: height - 112, w: width - 20, h: 102 };
      const s = panel(ctx, sb, 'Latest returns, in order', { padLeft: 40, padBottom: 6 });
      const recent = r.slice(-STRIP);
      if (recent.length) {
        const { sd } = moments(r.length > 50 ? r : recent);
        const mid = s.y + s.h / 2;
        const bw = s.w / STRIP;
        ctx.fillStyle = color;
        for (let i = 0; i < recent.length; i++) {
          const h = Math.max(-s.h / 2, Math.min(s.h / 2, (recent[i] / sd) * (s.h / 12)));
          ctx.fillRect(s.x + i * bw, Math.min(mid, mid - h), Math.max(1, bw), Math.abs(h) || 0.5);
        }
      }
    },
    [mode]
  );

  const r = returnsRef.current;
  const m = r.length > 50 ? moments(r) : null;
  const beyond4 = m ? r.filter((v) => Math.abs(v - m.mean) > 4 * m.sd).length : 0;
  const expected = r.length * NORMAL_BEYOND_4;

  return (
    <DemoFrame>
      <div ref={frameRef}>
        <canvas
          ref={canvasRef}
          className="block w-full"
          style={{ height: HEIGHT }}
          role="img"
          aria-label={`Histogram of ${r.length} daily returns against a bell curve.${m ? ` Kurtosis ${m.kurtosis.toFixed(1)}, where a bell curve has 3. ${beyond4} days beyond 4 standard deviations, against ${expected.toFixed(1)} expected for a bell curve.` : ''}`}
        />
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={r.length.toLocaleString('en-US')} label="trading days" />
          <DemoStat value={m ? m.kurtosis.toFixed(1) : '–'} label="kurtosis (bell curve: 3)" alarming={!!m && m.kurtosis > 4} />
          <DemoStat value={beyond4} label="days beyond 4 standard deviations" tone="rose" />
          <DemoStat value={expected.toFixed(1)} label="a bell curve would give" tone="cyan" />
        </div>
        <DemoCallout>
          {r.length < 2000 ? (
            <>Press Play to run the market for decades of trading days and pile up its daily price changes.</>
          ) : mode === 'mixed' ? (
            <>
              The middle hugs the bell curve, but the bars run out far past it: days of four, five, six standard deviations,
              which a bell curve says should almost never happen. And in the strip they come in clusters, when chartists are
              in charge. Switch to fundamentalists only.
            </>
          ) : (
            <>
              With only fundamentalists trading, returns are just their random orders added up, and the histogram sits on the
              bell curve: kurtosis near 3, no extreme days, no clusters. Fat tails come from the traders switching.
            </>
          )}
        </DemoCallout>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Market</span>
          <OptionGroup
            options={MODES}
            value={mode}
            onValueChange={(v) => {
              setMode(v);
              reset(v);
            }}
            aria-label="Who trades"
          />
        </div>
        <Playback
          playing={playing}
          onPlayingChange={(on) => {
            if (on && r.length >= MAX_DAYS) reset();
            setPlaying(on);
          }}
          onReset={() => {
            setPlaying(false);
            reset();
          }}
        />
        <DemoNote>
          Real daily stock returns show the same two features, fat tails and volatility clustering, and have been documented
          since Mandelbrot’s study of cotton prices in 1963. This model reproduces them qualitatively; it is not fitted to any
          market.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
