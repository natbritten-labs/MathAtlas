'use client';

import { useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { drawScreenText, useAnimationFrame, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { Playback } from '@/components/Economics/EmergentEconomies/shared/Playback';
import { TINY, panel, useOnScreen, type Box } from '@/components/Economics/EmergentEconomies/shared/sim';
import { COBWEB_DEFAULTS, lyapunov, simulateMarket } from '@/lib/economics/cycles-and-chaos/chaotic-cobweb';
import { FUCHSIA, TWIN, withAlpha } from '../shared/colors';
import { useMounted } from '../shared/useMounted';

/**
 * Sensitive dependence. Two markets obey identical rules and start with
 * expected prices that differ in the eighth decimal place. In a cycling
 * market the difference shrinks away; in a chaotic one it grows by a factor
 * of about e^λ₁ a year (λ₁ the Lyapunov exponent) until the two price paths
 * have nothing to do with each other. The lower chart puts the gap on a log
 * scale, where exponential growth is a straight line.
 */

const YEARS = 80;
type Regime = 'cycle' | 'chaos';
const REGIMES = [
  { value: 'cycle' as const, label: '4-year cycle (λ 4.6)' },
  { value: 'chaos' as const, label: 'Chaos (λ 12)' },
];
const LAMBDA: Record<Regime, number> = { cycle: 4.6, chaos: 12 };

export function TwinMarkets() {
  const [regime, setRegime] = useState<Regime>('chaos');
  const [digits, setDigits] = useState(8);
  const [playing, setPlaying] = useState(true);
  const yearRef = useRef(0);
  const wrapRef = useRef<HTMLDivElement>(null);
  const visible = useOnScreen(wrapRef);
  const mounted = useMounted();
  const show = (text: string) => (mounted ? text : '…');
  const [, setVersion] = useState(0);
  const params = { ...COBWEB_DEFAULTS, lambda: LAMBDA[regime] };
  const eps = Math.pow(10, -digits);
  const a = useMemo(() => simulateMarket({ ...COBWEB_DEFAULTS, lambda: LAMBDA[regime] }, YEARS, 3.3), [regime]);
  const b = useMemo(() => simulateMarket({ ...COBWEB_DEFAULTS, lambda: LAMBDA[regime] }, YEARS, 3.3 + eps), [regime, eps]);
  const lyap = useMemo(() => lyapunov(params), [regime]); // eslint-disable-line react-hooks/exhaustive-deps
  const gaps = a.map((m, i) => Math.abs(m.expected - b[i].expected));
  const apart = gaps.findIndex((g) => g > 0.2);

  useAnimationFrame((dt) => {
    const before = Math.floor(yearRef.current);
    yearRef.current = Math.min(YEARS, yearRef.current + dt * 8);
    if (Math.floor(yearRef.current) !== before) setVersion((x) => x + 1);
    if (yearRef.current >= YEARS) setPlaying(false);
    redraw();
  }, playing && visible);

  const { canvasRef, redraw } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = ECON.background;
      ctx.fillRect(0, 0, width, height);
      const n = Math.max(1, Math.floor(yearRef.current));
      const topBox: Box = { x: 8, y: 8, w: width - 16, h: height * 0.55 - 12 };
      const botBox: Box = { x: 8, y: height * 0.55 + 4, w: width - 16, h: height * 0.45 - 12 };
      // price paths
      const p = panel(ctx, topBox, 'Market price in two nearly identical markets', { padLeft: 34, padBottom: 14 });
      const pMax = 8.4;
      const py = (v: number) => p.y + p.h - (v / pMax) * p.h;
      const px = (i: number) => p.x + (i / (YEARS - 1)) * p.w;
      for (const v of [0, 4, 8]) drawScreenText(ctx, String(v), p.x - 4, py(v), { color: ECON.muted, align: 'right', baseline: 'middle', font: TINY });
      for (const [path, color, w] of [
        [a, FUCHSIA, 2.4],
        [b, TWIN, 1.5],
      ] as const) {
        ctx.beginPath();
        for (let i = 0; i < n; i++) (i ? ctx.lineTo : ctx.moveTo).call(ctx, px(i), py(path[i].price));
        ctx.strokeStyle = color;
        ctx.lineWidth = w;
        ctx.lineJoin = 'round';
        ctx.stroke();
      }
      drawScreenText(ctx, 'market A', p.x + 6, p.y + 2, { color: FUCHSIA, font: TINY });
      drawScreenText(ctx, `market B: starts ${eps.toExponential(0)} higher`, p.x + 64, p.y + 2, { color: TWIN, font: TINY });
      if (apart >= 0 && apart < n) {
        ctx.strokeStyle = 'rgba(244, 63, 94, 0.6)';
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(px(apart), p.y);
        ctx.lineTo(px(apart), p.y + p.h);
        ctx.stroke();
        ctx.setLineDash([]);
        drawScreenText(ctx, `visibly apart, year ${apart + 1}`, px(apart) + 4, p.y + p.h - 4, { color: 'rgba(244, 63, 94, 0.9)', baseline: 'bottom', font: TINY });
      }
      // gap on a log scale
      const g = panel(ctx, botBox, 'Gap between their expected prices (log scale)', { padLeft: 34, padBottom: 16 });
      const lo = -16;
      const hi = 1;
      const gy = (v: number) => g.y + g.h - ((Math.log10(Math.max(v, 1e-16)) - lo) / (hi - lo)) * g.h;
      const gx = (i: number) => g.x + (i / (YEARS - 1)) * g.w;
      for (const d of [-15, -10, -5, 0]) {
        const y = Math.round(gy(Math.pow(10, d))) + 0.5;
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.1)';
        ctx.beginPath();
        ctx.moveTo(g.x, y);
        ctx.lineTo(g.x + g.w, y);
        ctx.stroke();
        drawScreenText(ctx, `10${sup(d)}`, g.x - 4, y, { color: ECON.muted, align: 'right', baseline: 'middle', font: TINY });
      }
      // the Lyapunov prediction: gap ≈ ε·e^(λ₁t)
      ctx.strokeStyle = withAlpha('#fde68a', 0.6);
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(gx(0), gy(eps));
      ctx.lineTo(gx(YEARS - 1), gy(eps * Math.exp(lyap * (YEARS - 1))));
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.save();
      ctx.beginPath();
      ctx.rect(g.x, g.y, g.w, g.h);
      ctx.clip();
      ctx.beginPath();
      for (let i = 0; i < n; i++) (i ? ctx.lineTo : ctx.moveTo).call(ctx, gx(i), gy(gaps[i]));
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 1.75;
      ctx.stroke();
      ctx.restore();
      drawScreenText(ctx, `dashed: growth at the Lyapunov rate, e^(${lyap.toFixed(2)} × years)`, g.x + g.w - 4, g.y + 2, { color: '#fde68a', align: 'right', font: TINY });
      drawScreenText(ctx, `year ${n}`, g.x + g.w, g.y + g.h + 3, { color: ECON.muted, align: 'right', font: TINY });
    },
    [a, b, lyap]
  );

  const n = Math.max(1, Math.floor(yearRef.current));
  const restart = () => {
    yearRef.current = 0;
    setPlaying(true);
  };

  return (
    <DemoFrame>
      <div ref={wrapRef}>
        <canvas
          ref={canvasRef}
          className="block h-[420px] w-full"
          role="img"
          aria-label={`Two cobweb markets starting ${eps.toExponential(0)} apart. ${regime === 'chaos' ? show(`They are visibly apart by year ${apart + 1}.`) : 'The gap shrinks away.'}`}
        />
      </div>
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={show(gaps[n - 1].toExponential(1))} label={`gap in year ${n}`} />
          <DemoStat value={show(lyap.toFixed(3))} label="Lyapunov exponent per year" alarming={lyap > 0} />
          <DemoStat value={show(apart >= 0 ? `year ${apart + 1}` : 'never')} label="when the markets visibly part" tone="fuchsia" />
        </div>
        <DemoCallout>
          {regime === 'chaos'
            ? `The gap grows by a factor of about ${show(Math.exp(lyap).toFixed(2))} a year on average. Add another decimal place of accuracy to the starting point and you only buy about ${show((Math.log(10) / lyap).toFixed(0))} more years of prediction: long-range forecasts of a chaotic market are impossible even with the rules known exactly.`
            : 'In the cycling market the two paths converge: the gap shrinks every year and the markets become indistinguishable. Small errors in where you start don’t matter.'}
        </DemoCallout>
        <div className="flex flex-wrap items-center gap-3">
          <OptionGroup
            aria-label="Market regime"
            options={REGIMES}
            value={regime}
            onValueChange={(r) => {
              setRegime(r);
              restart();
            }}
          />
        </div>
        <LabeledSlider
          label="Starting difference (decimal places)"
          value={digits}
          min={2}
          max={14}
          step={1}
          displayValue={eps.toExponential(0)}
          onValueChange={(d) => {
            setDigits(d);
            restart();
          }}
        />
        <Playback
          playing={playing}
          onPlayingChange={(pl) => {
            if (pl && yearRef.current >= YEARS) yearRef.current = 0;
            setPlaying(pl);
          }}
          onReset={restart}
          resetLabel="Restart"
        />
        <DemoNote>
          Both markets use the same illustrative rules as the demos above. The gap saturates once it reaches the size of the
          price swings themselves; computer rounding near 10⁻¹⁶ sets the floor.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

const SUPERSCRIPT: Record<string, string> = { '-': '⁻', '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' };

function sup(n: number): string {
  return String(n)
    .split('')
    .map((c) => SUPERSCRIPT[c] ?? c)
    .join('');
}
