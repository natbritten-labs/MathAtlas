'use client';

import { useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { drawScreenText, useAnimationFrame, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { FONT, TINY, panel, scaler, useOnScreen, yTicks, type Box } from '@/components/Economics/EmergentEconomies/shared/sim';
import { Playback } from '@/components/Economics/EmergentEconomies/shared/Playback';
import { createCrowd, judge, playRounds } from '@/lib/economics/bubbles-and-panics/beauty-contest';
import { P_OPTIONS, marker, numberLine, pLabel, smooth } from './numberLine';

/**
 * The same crowd plays ten rounds, learning the winning number after each.
 * The histogram of guesses melts toward zero round by round, bars gliding
 * between rounds, while the panel below plots each round's average on a
 * log scale, where shrinking by the same fraction every round makes a
 * straight line. "Zoom with the crowd" rescales the number line so the
 * shape of the shrinking crowd stays visible.
 */

const HEIGHT = 440;
const ROUNDS = 10;
const BINS = 40;
/** seconds per round while playing */
const ROUND_TIME = 1.5;

export function RepeatedRounds() {
  const [p, setP] = useState(2 / 3);
  const [seed, setSeed] = useState(1);
  const [zoom, setZoom] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [round, setRound] = useState(0);
  /** a glide or zoom is still settling */
  const [busy, setBusy] = useState(false);
  /** progress of the glide into `round`, 0…1 */
  const glideRef = useRef(1);
  const scaleRef = useRef(100);
  const waitRef = useRef(0);
  const frameRef = useRef<HTMLDivElement>(null);
  const visible = useOnScreen(frameRef);

  const history = useMemo(() => playRounds(createCrowd({ n: 300, p, seed }), p, ROUNDS, seed + 11), [p, seed]);
  const results = useMemo(() => history.map((g) => judge(g, p)), [history, p]);

  function advance() {
    if (round >= ROUNDS - 1) return false;
    setRound((r) => r + 1);
    glideRef.current = 0;
    setBusy(true);
    return true;
  }

  useAnimationFrame((dt) => {
    glideRef.current = Math.min(1, glideRef.current + dt / 0.7);
    const wantScale = zoom ? Math.max(1, niceMax(Math.max(...history[round]))) : 100;
    scaleRef.current += (wantScale - scaleRef.current) * (1 - Math.exp(-dt * 5));
    if (playing && glideRef.current >= 1) {
      waitRef.current += dt;
      if (waitRef.current >= ROUND_TIME - 0.7) {
        waitRef.current = 0;
        if (!advance()) setPlaying(false);
      }
    }
    if (!playing && glideRef.current >= 1 && Math.abs(scaleRef.current - wantScale) < 0.001 * wantScale) {
      scaleRef.current = wantScale;
      setBusy(false);
    }
    redraw();
  }, visible && (playing || busy));

  const { canvasRef, redraw } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = ECON.background;
      ctx.fillRect(0, 0, width, height);
      const histBottom = 240;
      const scale = scaleRef.current;
      // histogram of the current round, gliding from the previous one
      const t = smooth(glideRef.current);
      const cur = counts(history[round], scale);
      const prev = round > 0 ? counts(history[round - 1], scale) : cur;
      const line = numberLine(ctx, 26, width - 18, histBottom);
      if (scale < 99.5) {
        // relabel the axis for the zoomed range
        ctx.fillStyle = ECON.background;
        ctx.fillRect(line.x0 - 12, histBottom + 6, line.x1 - line.x0 + 24, 14);
        for (let i = 0; i <= 10; i++)
          drawScreenText(ctx, fmt((i / 10) * scale), line.x0 + (i / 10) * (line.x1 - line.x0), histBottom + 8, { color: ECON.muted, align: 'center', font: TINY });
      }
      const n = history[round].length;
      const top = 40;
      const maxShare = 0.35;
      const bw = (line.x1 - line.x0) / BINS;
      for (let b = 0; b < BINS; b++) {
        const v = (prev[b] + (cur[b] - prev[b]) * t) / n;
        const h = Math.min(1, v / maxShare) * (histBottom - top - 4);
        if (h < 0.5) continue;
        const grad = ctx.createLinearGradient(0, histBottom - h, 0, histBottom);
        grad.addColorStop(0, '#fb7185');
        grad.addColorStop(1, 'rgba(251, 113, 133, 0.25)');
        ctx.fillStyle = grad;
        ctx.fillRect(line.x0 + b * bw + 0.5, histBottom - h, Math.max(1, bw - 1), h);
      }
      const res = results[round];
      const toLine = (v: number) => (v / scale) * 100;
      if (res.mean <= scale) marker(ctx, line, toLine(res.mean), top - 26, ECON.text, `average ${fmt(res.mean)}`, t, [4, 4]);
      if (res.target <= scale) marker(ctx, line, toLine(res.target), top - 12, ECON.price, `winning number ${fmt(res.target)}`, t);
      drawScreenText(ctx, `Round ${round + 1} of ${ROUNDS}`, width - 12, 10, { color: ECON.text, align: 'right', font: FONT });
      // averages by round, log scale
      const box: Box = { x: 10, y: histBottom + 30, w: width - 20, h: height - histBottom - 40 };
      const b = panel(ctx, box, 'Average guess by round (log scale)', { padLeft: 36, padBottom: 16 });
      const lo = 0.05;
      const hi = 100;
      yTicks(ctx, b, [0.1, 1, 10, 100], lo, hi, (v) => fmt(v), true);
      const sy = scaler(b, lo, hi, true);
      const sx = (r: number) => b.x + (r / (ROUNDS - 1)) * b.w;
      for (let r = 0; r < ROUNDS; r++) drawScreenText(ctx, String(r + 1), sx(r), b.y + b.h + 3, { color: ECON.muted, align: 'center', font: TINY });
      ctx.strokeStyle = '#fb7185';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let r = 0; r <= round; r++) {
        const y = sy(Math.max(lo, results[r].mean));
        const x = r === round && r > 0 ? sx(r - 1) + (sx(r) - sx(r - 1)) * t : sx(r);
        const yy = r === round && r > 0 ? sy(Math.max(lo, results[r - 1].mean)) + (y - sy(Math.max(lo, results[r - 1].mean))) * t : y;
        if (r) ctx.lineTo(x, yy);
        else ctx.moveTo(x, yy);
      }
      ctx.stroke();
      for (let r = 0; r <= round; r++) {
        if (r === round && t < 1) continue;
        ctx.fillStyle = '#fb7185';
        ctx.beginPath();
        ctx.arc(sx(r), sy(Math.max(lo, results[r].mean)), 3.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = ECON.price;
        ctx.beginPath();
        ctx.arc(sx(r), sy(Math.max(lo, results[r].target)), 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
      drawScreenText(ctx, '● average', b.x + b.w, b.y - 16, { color: '#fb7185', align: 'right', font: TINY });
      drawScreenText(ctx, '● winning number', b.x + b.w - 60, b.y - 16, { color: ECON.price, align: 'right', font: TINY });
    },
    [history, results, round, zoom]
  );

  const res = results[round];
  const ratio = round > 0 ? res.mean / results[round - 1].mean : null;

  return (
    <DemoFrame>
      <div ref={frameRef}>
        <canvas
          ref={canvasRef}
          className="block w-full"
          style={{ height: HEIGHT }}
          role="img"
          aria-label={`Round ${round + 1} of ${ROUNDS}: average guess ${fmt(res.mean)}, winning number ${fmt(res.target)}. Averages so far: ${results
            .slice(0, round + 1)
            .map((r) => fmt(r.mean))
            .join(', ')}.`}
        />
      </div>
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={round + 1} label="round" />
          <DemoStat value={fmt(res.mean)} label="average guess" tone="rose" />
          <DemoStat value={ratio === null ? '–' : `×${ratio.toFixed(2)}`} label="change from last round" tone="amber" />
        </div>
        <DemoCallout>
          {round === 0 ? (
            <>
              Round 1: a mix of random pickers and one-, two- and three-step thinkers. Press Play: after each round everyone
              learns the winning number and reasons from it.
            </>
          ) : round < 4 ? (
            <>
              Everyone now anchors on last round’s winning number, and the crowd shrinks by roughly the same factor each round.
              On the log scale below, that is a straight line heading down.
            </>
          ) : (
            <>
              Nobody had to work out the equilibrium. Ordinary one- and two-step reasoning, repeated, has carried the crowd
              most of the way to 0, the Nash equilibrium, just as Rosemarie Nagel’s players drifted down over four rounds.
              Turn on zoom to see the crowd keep its shape as it shrinks.
            </>
          )}
        </DemoCallout>
        <Playback
          playing={playing}
          onPlayingChange={(on) => {
            if (on && round >= ROUNDS - 1) {
              setRound(0);
              glideRef.current = 1;
            }
            waitRef.current = ROUND_TIME;
            setPlaying(on);
          }}
          onStep={() => {
            advance();
          }}
          stepLabel="Next round"
          onReset={() => {
            setPlaying(false);
            setRound(0);
            glideRef.current = 1;
            setSeed((s) => s + 1);
          }}
          resetLabel="New crowd"
        />
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs text-muted-foreground">Target fraction</span>
          <OptionGroup
            options={P_OPTIONS}
            value={p}
            onValueChange={(v) => {
              setP(v);
              setRound(0);
              glideRef.current = 1;
            }}
            aria-label="Target fraction p"
          />
          <ToggleButton
            pressed={zoom}
            onPressedChange={(on) => {
              setZoom(on);
              setBusy(true);
            }}
            className="sm:ml-auto"
          >
            Zoom with the crowd
          </ToggleButton>
        </div>
        <DemoNote>
          300 simulated players. In round 1 they follow the cognitive hierarchy model; afterwards a level-k player picks the
          last winning number times {pLabel(p)}
          <sup>k</sup>, with noise, and level-0 players pick at random around it.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function counts(guesses: readonly number[], scale: number): number[] {
  const c = new Array<number>(BINS).fill(0);
  for (const g of guesses) c[Math.min(BINS - 1, Math.floor((g / scale) * BINS))]++;
  return c;
}

/** The next "nice" axis maximum above v: 1, 2 or 5 times a power of ten. */
function niceMax(v: number) {
  const e = Math.pow(10, Math.floor(Math.log10(Math.max(v, 1e-6))));
  for (const m of [1, 2, 5, 10]) if (m * e >= v) return Math.min(100, m * e);
  return 100;
}

function fmt(v: number) {
  return v >= 10 ? v.toFixed(1) : v >= 1 ? v.toFixed(2) : v.toFixed(3);
}
