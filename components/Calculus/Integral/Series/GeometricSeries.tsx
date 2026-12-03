'use client';

import React, { useRef, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
} from '@/components/shared/DemoControls';
import {
  INK,
  clamp,
  clear,
  drawAxes,
  drawScreenText,
  drawSegment,
  makeView,
  ramp,
  useAnimationFrame,
  useCanvas,
} from '@/components/Calculus/shared/plot';

/**
 * The geometric series, three ways. A unit square halved again and again:
 * the tiles 1/2, 1/4, 1/8, … fill it exactly, so their sum is 1. A ratio
 * slider: the partial sums a + ar + … + arⁿ⁻¹ = a(1 − rⁿ)/(1 − r) settle on
 * a/(1 − r) when |r| < 1, and run off or flip for ever when |r| ≥ 1. And
 * Zeno’s runner, who must first cover half the track, then half of what is
 * left, and so on, yet finishes in finite time because the times form a
 * convergent geometric series too.
 */

const HEIGHT = 420;
type Mode = 'square' | 'ratio' | 'zeno';

const MAX_SQUARE = 14;
const MAX_TERMS = 40;

function tile(k: number): [number, number, number, number] {
  // the k-th tile (k ≥ 1) of the halving square, as [x, y, w, h] in the unit square
  let x = 0;
  const y = 0;
  let w = 1;
  let h = 1;
  for (let i = 1; i <= k; i++) {
    if (i % 2) {
      // split vertically: the tile is the left half
      w /= 2;
      if (i === k) return [x, y, w, h];
      x += w;
    } else {
      // split horizontally: the tile is the top half
      h /= 2;
      if (i === k) return [x, y + h, w, h];
    }
  }
  return [x, y, w, h];
}

const fracLabel = (k: number) => (k <= 10 ? `1/${2 ** k}` : `2⁻${String(k).split('').map((d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+d]).join('')}`);

export function GeometricSeries() {
  const [mode, setMode] = useState<Mode>('square');
  const [nSquare, setNSquare] = useState(4);
  const [r, setR] = useState(0.6);
  const [a, setA] = useState(1);
  const [nTerms, setNTerms] = useState(10);
  const [time, setTime] = useState(0.7); // Zeno: seconds since the start
  const [playing, setPlaying] = useState(false);
  const acc = useRef(0);

  useAnimationFrame((dt) => {
    if (mode === 'zeno') {
      setTime((t) => {
        const next = t + dt * 0.35;
        if (next >= 1.25) {
          setPlaying(false);
          return 1.25;
        }
        return next;
      });
      return;
    }
    acc.current += dt;
    if (acc.current < 0.45) return;
    acc.current = 0;
    if (mode === 'square') {
      setNSquare((v) => {
        if (v >= MAX_SQUARE) setPlaying(false);
        return Math.min(MAX_SQUARE, v + 1);
      });
    } else {
      setNTerms((v) => {
        if (v >= MAX_TERMS) setPlaying(false);
        return Math.min(MAX_TERMS, v + 1);
      });
    }
  }, playing);

  // ratio mode numbers
  const converges = Math.abs(r) < 1;
  const limit = converges ? a / (1 - r) : NaN;
  const Sn = Math.abs(1 - r) < 1e-12 ? a * nTerms : (a * (1 - r ** nTerms)) / (1 - r);
  const remainder = converges ? (a * r ** nTerms) / (1 - r) : NaN;

  // Zeno numbers: the runner moves at 1 track per second
  const stagesDone = time >= 1 ? Infinity : Math.floor(-Math.log2(1 - time));

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      clear(ctx, { width, height });

      if (mode === 'square') {
        const side = Math.min(height - 40, width - 40);
        const view = makeView({ xMin: 0, xMax: 1, yMin: 0, yMax: 1 }, side, side);
        const ox = (width - side) / 2;
        const oy = 20;
        ctx.save();
        ctx.translate(ox, oy);
        ctx.fillStyle = INK.panel;
        ctx.fillRect(0, 0, side, side);
        for (let k = 1; k <= nSquare; k++) {
          const [x, y, w, h] = tile(k);
          const [cr, cg, cb] = ramp(0.2 + (0.75 * (k - 1)) / MAX_SQUARE);
          const px = view.sx(x);
          const py = view.sy(y + h);
          const pw = w * view.scaleX;
          const ph = h * view.scaleY;
          ctx.fillStyle = `rgba(${cr}, ${cg}, ${cb}, ${k === nSquare ? 0.95 : 0.7})`;
          ctx.fillRect(px + 0.5, py + 0.5, pw - 1, ph - 1);
          if (Math.min(pw, ph) > 26) {
            ctx.fillStyle = 'rgba(10, 10, 26, 0.9)';
            ctx.font = `${Math.min(22, Math.max(11, Math.min(pw, ph) / 4))}px ui-sans-serif, system-ui, sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(fracLabel(k), px + pw / 2, py + ph / 2);
          }
        }
        ctx.strokeStyle = INK.white;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(0.75, 0.75, side - 1.5, side - 1.5);
        ctx.restore();
        drawScreenText(ctx, '1 × 1', ox + side + 8, oy, { color: INK.muted });
        drawScreenText(ctx, `${nSquare} tiles`, 10, 8, { color: INK.text });
        drawScreenText(ctx, 'unfilled', 10, 26, { color: INK.muted });
        drawScreenText(ctx, fracLabel(nSquare), 10, 42, { color: INK.highlight });
        return;
      }

      if (mode === 'ratio') {
        // partial sums as bars, the terms as thin stems, the limit as a line
        const sums: number[] = [];
        let s = 0;
        for (let k = 0; k < nTerms; k++) {
          s += a * r ** k;
          sums.push(s);
        }
        let lo = Math.min(0, ...sums);
        let hi = Math.max(0, ...sums);
        if (converges) {
          lo = Math.min(lo, limit);
          hi = Math.max(hi, limit);
        }
        const cap = 60;
        lo = Math.max(lo, -cap);
        hi = Math.min(hi, cap);
        const pad = (hi - lo) * 0.1 + 0.2;
        const view = makeView({ xMin: -0.2, xMax: nTerms + 1, yMin: lo - pad, yMax: hi + pad }, width, height);
        drawAxes(ctx, view, { xLabel: 'n', yLabel: 'Sₙ' });
        const bw = Math.max(1, view.scaleX * 0.7);
        sums.forEach((v, i) => {
          const n = i + 1;
          const px = view.sx(n) - bw / 2;
          const y0 = view.sy(0);
          const y1 = clamp(view.sy(v), -4, height + 4);
          ctx.fillStyle = i === sums.length - 1 ? 'rgba(129, 140, 248, 0.9)' : 'rgba(129, 140, 248, 0.45)';
          ctx.fillRect(px, Math.min(y0, y1), bw, Math.abs(y1 - y0));
          // the term just added, as a pink cap on top of the previous sum
          const prev = i ? sums[i - 1] : 0;
          ctx.fillStyle = INK.df;
          const t0 = clamp(view.sy(prev), -4, height + 4);
          ctx.fillRect(px + bw * 0.35, Math.min(t0, y1), bw * 0.3, Math.abs(y1 - t0));
        });
        if (converges) {
          drawSegment(ctx, view, view.xMin, limit, view.xMax, limit, { color: INK.good, width: 1.5, dash: [6, 4] });
          drawScreenText(ctx, `a/(1 − r) = ${limit.toFixed(4)}`, width - 8, view.sy(limit) - 18, { color: INK.good, align: 'right' });
        } else {
          drawScreenText(ctx, Math.abs(r) === 1 && r < 0 ? 'Sₙ flips between a and 0 for ever' : r <= -1 ? 'Sₙ swings ever wider: no limit' : 'Sₙ grows without bound', width - 8, 8, {
            color: INK.bad, align: 'right',
          });
        }
        drawScreenText(ctx, 'bars: partial sums Sₙ', 10, 8, { color: INK.areaStrong });
        drawScreenText(ctx, 'pink: the term arⁿ⁻¹ just added', 10, 26, { color: INK.df });
        return;
      }

      // Zeno: a track from 0 to 1, a runner, and a timeline of the stages
      const trackY = height * 0.32;
      const view = makeView({ xMin: -0.06, xMax: 1.06, yMin: 0, yMax: 1 }, width, height);
      const x0 = view.sx(0);
      const x1 = view.sx(1);
      ctx.strokeStyle = INK.gridStrong;
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x0, trackY);
      ctx.lineTo(x1, trackY);
      ctx.stroke();
      ctx.lineCap = 'butt';
      // stage marks 1/2, 3/4, 7/8 …
      for (let k = 1; k <= 12; k++) {
        const m = 1 - 2 ** -k;
        const px = view.sx(m);
        const passed = time >= m;
        ctx.strokeStyle = passed ? INK.highlight : INK.muted;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(px, trackY - 14);
        ctx.lineTo(px, trackY + 14);
        ctx.stroke();
        if (k <= 4) drawScreenText(ctx, `${2 ** k - 1}/${2 ** k}`, px, trackY + 18, { align: 'center', color: passed ? INK.highlight : INK.muted, font: '11px ui-sans-serif, system-ui, sans-serif' });
      }
      drawScreenText(ctx, 'start', x0, trackY + 18, { align: 'center', color: INK.muted, font: '11px ui-sans-serif, system-ui, sans-serif' });
      drawScreenText(ctx, 'finish', x1, trackY - 34, { align: 'center', color: INK.good, font: '11px ui-sans-serif, system-ui, sans-serif' });
      // the runner
      const rx = view.sx(Math.min(1, time));
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const glow = ctx.createRadialGradient(rx, trackY, 0, rx, trackY, 22);
      glow.addColorStop(0, 'rgba(56, 189, 248, 0.8)');
      glow.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(rx, trackY, 22, 0, 2 * Math.PI);
      ctx.fill();
      ctx.restore();
      ctx.beginPath();
      ctx.arc(rx, trackY, 7, 0, 2 * Math.PI);
      ctx.fillStyle = INK.f;
      ctx.fill();

      // the timeline: stage k takes 2⁻ᵏ seconds
      const tlY = height * 0.62;
      const barH = 34;
      drawScreenText(ctx, 'time spent on each stage (seconds)', x0, tlY - 40, { color: INK.text });
      let t = 0;
      for (let k = 1; k <= 14; k++) {
        const d = 2 ** -k;
        const px = view.sx(t);
        const pw = d * view.scaleX;
        const done = Math.min(1, Math.max(0, (time - t) / d));
        const [cr, cg, cb] = ramp(0.2 + (0.75 * (k - 1)) / 14);
        ctx.fillStyle = `rgba(${cr}, ${cg}, ${cb}, 0.22)`;
        ctx.fillRect(px + 0.5, tlY, Math.max(0.5, pw - 1), barH);
        ctx.fillStyle = `rgba(${cr}, ${cg}, ${cb}, 0.85)`;
        ctx.fillRect(px + 0.5, tlY, Math.max(0, pw * done - 1), barH);
        if (pw > 34) drawScreenText(ctx, `1/${2 ** k}`, px + pw / 2, tlY + barH / 2, { align: 'center', baseline: 'middle', color: INK.background });
        t += d;
      }
      ctx.strokeStyle = INK.good;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x1, tlY - 8);
      ctx.lineTo(x1, tlY + barH + 8);
      ctx.stroke();
      drawScreenText(ctx, '1 s', x1, tlY + barH + 12, { align: 'center', color: INK.good });
      drawScreenText(ctx, `t = ${Math.min(time, 1.25).toFixed(3)} s`, x0, height - 28, { color: INK.f });
    },
    [mode, nSquare, r, a, nTerms, time, converges, limit]
  );

  const restart = () => {
    acc.current = 0;
    if (mode === 'square') setNSquare(1);
    else if (mode === 'ratio') setNTerms(1);
    else setTime(0);
    setPlaying(true);
  };

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={
          mode === 'square'
            ? `A unit square filled by ${nSquare} tiles of area one half, one quarter and so on`
            : mode === 'ratio'
              ? `Partial sums of the geometric series with a = ${a} and r = ${r}`
              : 'A runner crossing a track in stages of one half, one quarter and so on, with a timeline of the stages'
        }
        className="block w-full"
        style={{ height: HEIGHT }}
      />
      <DemoControls>
        <OptionGroup<Mode>
          aria-label="Picture"
          value={mode}
          onValueChange={(m) => {
            setMode(m);
            setPlaying(false);
          }}
          options={[
            { value: 'square', label: 'Halving a square' },
            { value: 'ratio', label: 'Any ratio r' },
            { value: 'zeno', label: 'Zeno’s runner' },
          ]}
        />
        {mode === 'square' && (
          <>
            <div className="grid grid-cols-3 gap-3">
              <DemoStat value={(1 - 2 ** -nSquare).toFixed(nSquare > 10 ? 6 : 4)} label={`S${nSquare === 1 ? '₁' : 'ₙ'} = 1 − 1/2ⁿ`} />
              <DemoStat value="1" label="the limit" />
              <DemoStat value={fracLabel(nSquare)} label="remainder, the unfilled tile" />
            </div>
            <DemoCallout>
              Each new tile covers exactly half of what is still empty, so after n tiles the gap is 1/2ⁿ, the same size as
              the last tile placed. The gap can be made smaller than any number you name, and nothing outside the square is
              ever covered: 1/2 + 1/4 + 1/8 + … = 1.
            </DemoCallout>
            <LabeledSlider label="Tiles n" value={nSquare} min={1} max={MAX_SQUARE} onValueChange={(v) => { setPlaying(false); setNSquare(v); }} />
          </>
        )}
        {mode === 'ratio' && (
          <>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <DemoStat value={Number.isFinite(Sn) ? Sn.toPrecision(6) : '—'} label={`S${nTerms} = a(1 − rⁿ)/(1 − r)`} />
              <DemoStat value={converges ? limit.toFixed(5) : 'none'} label="limit a/(1 − r)" alarming={!converges} />
              <DemoStat value={converges ? remainder.toExponential(2) : '—'} label="remainder arⁿ/(1 − r)" />
              <DemoStat value={converges ? 'converges' : 'diverges'} label={`|r| = ${Math.abs(r).toFixed(2)}`} alarming={!converges} />
            </div>
            <DemoCallout>
              {converges
                ? r < 0
                  ? `r = ${r.toFixed(2)} is negative, so the terms alternate and the sums overshoot and undershoot, closing in on ${limit.toFixed(4)} from both sides.`
                  : `|r| < 1: each term is ${r.toFixed(2)} times the last, the remainder shrinks by the same factor each step, and the sums climb to ${limit.toFixed(4)}.`
                : r === 1
                  ? 'r = 1: every term is a, so Sₙ = na grows without bound.'
                  : r === -1
                    ? 'r = −1: the terms are a, −a, a, −a, …, so the sums flip between a and 0 and never settle.'
                    : `|r| > 1: the terms grow, so the sums cannot settle. The formula a/(1 − r) = ${(a / (1 - r)).toFixed(3)} still exists but means nothing here.`}
            </DemoCallout>
            <div className="grid gap-4 sm:grid-cols-3">
              <LabeledSlider label="Ratio r" value={r} min={-1.2} max={1.2} step={0.01} onValueChange={(v) => setR(Math.round(v * 100) / 100)} displayValue={r.toFixed(2)} />
              <LabeledSlider label="First term a" value={a} min={0.2} max={2} step={0.1} onValueChange={(v) => setA(Math.round(v * 10) / 10)} displayValue={a.toFixed(1)} />
              <LabeledSlider label="Terms n" value={nTerms} min={1} max={MAX_TERMS} onValueChange={(v) => { setPlaying(false); setNTerms(v); }} />
            </div>
          </>
        )}
        {mode === 'zeno' && (
          <>
            <div className="grid grid-cols-3 gap-3">
              <DemoStat value={Number.isFinite(stagesDone) ? stagesDone : '∞'} label="stages completed" />
              <DemoStat value={Math.min(1, time).toFixed(4)} label="distance = time so far" />
              <DemoStat value={time >= 1 ? 'finished' : (1 - time).toFixed(4)} label="still to run" />
            </div>
            <DemoCallout>
              {time < 1
                ? `Before the finish the runner must reach the halfway mark, then three quarters, then seven eighths: infinitely many stages. But at a steady pace each stage takes half as long as the one before, and 1/2 + 1/4 + 1/8 + … seconds add up to just 1 second.`
                : 'The runner crossed the line at t = 1 s, having completed all infinitely many stages. An infinite number of tasks fit in a finite time because their durations form a convergent series.'}
            </DemoCallout>
            <LabeledSlider label="Time t" value={time} min={0} max={1.25} step={0.001} onValueChange={(v) => { setPlaying(false); setTime(v); }} displayValue={`${time.toFixed(3)} s`} />
          </>
        )}
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => (playing ? setPlaying(false) : restart())}>
            {playing ? 'Pause' : mode === 'zeno' ? 'Run' : 'Build term by term'}
          </ActionButton>
        </div>
        <DemoNote>
          In the ratio picture the vertical range is capped at ±60, so a divergent series runs off the top. The runner
          covers one track length per second, so stage k (from 1 − 2¹⁻ᵏ to 1 − 2⁻ᵏ) takes 2⁻ᵏ seconds.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
