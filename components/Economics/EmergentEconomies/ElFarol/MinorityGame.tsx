'use client';

import { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { drawScreenText, pointerPos, useAnimationFrame, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { createMinorityGame, minorityRound, minorityVolatility, type MinorityGame as Game } from '@/lib/economics/emergent-economies/el-farol';
import { Playback } from '../shared/Playback';
import { FONT, GOOD, GROUP, SERIES, TINY, panel, useOnScreen, useThrottle, type Box } from '../shared/sim';

/**
 * The minority game: El Farol boiled down to two sides and a memory. 101
 * players each hold two strategies, lookup tables from the last m winning
 * sides to a choice, and play whichever has scored better. Left: the live
 * game, the number choosing side A against the coin-flip band. Right: how
 * wild the swings are (volatility) for every memory length, which dips
 * well below the coin-flip level near the critical point and herds far above
 * it when memories are short.
 */

const N = 101;
const HEIGHT = 420;
const MEMORIES = Array.from({ length: 12 }, (_, i) => i + 1);
const LIVE = 240;
type Speed = 'normal' | 'fast';
const RATE: Record<Speed, number> = { normal: 20, fast: 200 };
const SPEEDS = [
  { value: 'normal' as const, label: 'Normal' },
  { value: 'fast' as const, label: 'Fast' },
];

export function MinorityGame() {
  const [memory, setMemory] = useState(3);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<Speed>('normal');
  const [curve, setCurve] = useState<number[]>([]);
  const curveRef = useRef<number[]>([]);
  const [initial] = useState(() => createMinorityGame(N, 3, 2, 1));
  const gameRef = useRef<Game>(initial);
  const liveRef = useRef<number[]>([]);
  const statsRef = useRef({ s: 0, ss: 0, n: 0 });
  const accRef = useRef(0);
  const seedRef = useRef(1);
  const chartRef = useRef<Box | null>(null);
  const [, setVersion] = useState(0);
  const frameRef = useRef<HTMLDivElement>(null);
  const visible = useOnScreen(frameRef);
  const throttle = useThrottle();

  function choose(m: number) {
    setMemory(m);
    seedRef.current++;
    gameRef.current = createMinorityGame(N, m, 2, seedRef.current);
    liveRef.current = [];
    statsRef.current = { s: 0, ss: 0, n: 0 };
    setVersion((v) => v + 1);
  }

  function round() {
    const ones = minorityRound(gameRef.current);
    const a = 2 * ones - N;
    liveRef.current.push(ones);
    if (liveRef.current.length > LIVE) liveRef.current.shift();
    const st = statsRef.current;
    st.s += a;
    st.ss += a * a;
    st.n++;
  }

  // fill in the volatility curve, one memory length per frame
  useAnimationFrame(() => {
    const done = curveRef.current;
    if (done.length >= MEMORIES.length) return;
    const m = MEMORIES[done.length];
    const runs = [11, 12, 13].map((seed) => minorityVolatility(createMinorityGame(N, m, 2, seed), 1500, 400));
    curveRef.current = [...done, runs.reduce((a, b) => a + b, 0) / runs.length];
    setCurve(curveRef.current);
  }, visible && curve.length < MEMORIES.length);

  useAnimationFrame((dt) => {
    accRef.current += dt * RATE[speed];
    let n = 0;
    while (accRef.current >= 1 && n < 400) {
      round();
      accRef.current -= 1;
      n++;
    }
    redraw();
    throttle(dt, () => setVersion((v) => v + 1));
  }, playing && visible);

  const { canvasRef, redraw } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = ECON.background;
      ctx.fillRect(0, 0, width, height);
      const wide = width >= 620;
      const lBox: Box = wide ? { x: 10, y: 10, w: width * 0.52 - 15, h: height - 20 } : { x: 10, y: 10, w: width - 20, h: height / 2 - 15 };
      const rBox: Box = wide ? { x: width * 0.52 + 5, y: 10, w: width * 0.48 - 15, h: height - 20 } : { x: 10, y: height / 2 + 5, w: width - 20, h: height / 2 - 15 };
      // live game: number on side A each round, against the ±1 standard deviation band for coin flippers
      const lb = panel(ctx, lBox, `Players on side A, memory ${memory}`, { padLeft: 30, padBottom: 16 });
      const Y = (v: number) => lb.y + lb.h - (v / N) * lb.h;
      const half = Math.sqrt(N) / 2;
      ctx.fillStyle = 'rgba(52, 211, 153, 0.10)';
      ctx.fillRect(lb.x, Y(N / 2 + half), lb.w, Y(N / 2 - half) - Y(N / 2 + half));
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.4)';
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(lb.x, Y(N / 2));
      ctx.lineTo(lb.x + lb.w, Y(N / 2));
      ctx.stroke();
      ctx.setLineDash([]);
      for (const v of [0, 50, 101]) drawScreenText(ctx, String(v), lb.x - 4, Y(v), { color: ECON.muted, align: 'right', baseline: 'middle', font: TINY });
      drawScreenText(ctx, 'coin flippers stay in the band two times in three', lb.x + 4, Y(N / 2 + half) - 14, { color: GOOD, font: TINY });
      const live = liveRef.current;
      ctx.strokeStyle = GROUP.a;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      live.forEach((v, i) => {
        const x = lb.x + (i / (LIVE - 1)) * lb.w;
        if (i) ctx.lineTo(x, Y(v));
        else ctx.moveTo(x, Y(v));
      });
      ctx.stroke();
      drawScreenText(ctx, 'rounds →', lb.x + lb.w, lb.y + lb.h + 2, { color: ECON.muted, align: 'right', font: TINY });
      // volatility against α = 2^m / N on a log axis
      const rb = panel(ctx, rBox, 'Volatility by memory length', { padLeft: 34, padBottom: 30 });
      chartRef.current = rb;
      const aLo = Math.log10(2 / N) - 0.15;
      const aHi = Math.log10(4096 / N) + 0.15;
      const vLo = -1.3;
      const vHi = 1.1;
      const X = (m: number) => rb.x + ((Math.log10(2 ** m / N) - aLo) / (aHi - aLo)) * rb.w;
      const V = (v: number) => rb.y + rb.h - ((Math.log10(v) - vLo) / (vHi - vLo)) * rb.h;
      for (const v of [0.1, 0.3, 1, 3, 10]) {
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.10)';
        ctx.beginPath();
        ctx.moveTo(rb.x, V(v));
        ctx.lineTo(rb.x + rb.w, V(v));
        ctx.stroke();
        drawScreenText(ctx, String(v), rb.x - 4, V(v), { color: ECON.muted, align: 'right', baseline: 'middle', font: TINY });
      }
      for (const m of [1, 3, 5, 7, 9, 11]) drawScreenText(ctx, String(m), X(m), rb.y + rb.h + 4, { color: ECON.muted, align: 'center', font: TINY });
      drawScreenText(ctx, 'memory m (α = 2^m ÷ players, log scale) →', rb.x + rb.w, rb.y + rb.h + 16, { color: ECON.muted, align: 'right', font: TINY });
      ctx.strokeStyle = GOOD;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(rb.x, V(1));
      ctx.lineTo(rb.x + rb.w, V(1));
      ctx.stroke();
      ctx.setLineDash([]);
      drawScreenText(ctx, 'coin flipping', rb.x + rb.w, V(1) - 14, { color: GOOD, align: 'right', font: TINY });
      ctx.fillStyle = 'rgba(34, 211, 238, 0.08)';
      ctx.fillRect(X(memory) - 9, rb.y, 18, rb.h);
      const pts = curveRef.current;
      ctx.strokeStyle = SERIES;
      ctx.lineWidth = 2;
      ctx.beginPath();
      pts.forEach((v, i) => (i ? ctx.lineTo(X(i + 1), V(v)) : ctx.moveTo(X(i + 1), V(v))));
      ctx.stroke();
      pts.forEach((v, i) => {
        ctx.beginPath();
        ctx.arc(X(i + 1), V(v), i + 1 === memory ? 6 : 3.5, 0, Math.PI * 2);
        ctx.fillStyle = i + 1 === memory ? GROUP.a : SERIES;
        ctx.fill();
      });
      if (pts.length < MEMORIES.length) drawScreenText(ctx, 'computing…', rb.x + 6, rb.y + 4, { color: ECON.muted, font: FONT });
    },
    [memory, curve]
  );

  const st = statsRef.current;
  const vol = st.n > 20 ? (st.ss / st.n - (st.s / st.n) ** 2) / N : NaN;
  const typical = curve[memory - 1];

  return (
    <DemoFrame>
      <div ref={frameRef}>
        <canvas
          ref={canvasRef}
          className="block w-full cursor-pointer"
          style={{ height: HEIGHT }}
          role="img"
          aria-label={`Minority game with ${N} players and memory ${memory}.${Number.isFinite(typical) ? ` Long-run volatility about ${typical.toFixed(2)} times the coin-flip level.` : ''}`}
          onPointerDown={(e) => {
            const rb = chartRef.current;
            if (!rb) return;
            const [px, py] = pointerPos(e);
            if (px < rb.x || px > rb.x + rb.w || py < rb.y || py > rb.y + rb.h + 30) return;
            const aLo = Math.log10(2 / N) - 0.15;
            const aHi = Math.log10(4096 / N) + 0.15;
            const la = aLo + ((px - rb.x) / rb.w) * (aHi - aLo);
            const m = Math.round(Math.log2(10 ** la * N));
            choose(Math.max(1, Math.min(12, m)));
          }}
        />
      </div>
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={memory} label="memory (past rounds each strategy sees)" />
          <DemoStat value={(2 ** memory / N).toFixed(2)} label="α: possible histories per player" />
          <DemoStat value={Number.isFinite(vol) ? vol.toFixed(2) : '…'} label="volatility of this run (coin flips: 1)" alarming={vol > 2} />
        </div>
        <DemoCallout>
          {memory <= 4 ? (
            <>
              Short memories: there are only {2 ** memory} possible histories, far fewer than players, so many strategies give the
              same advice and big groups move together. The crowd herds onto one side and loses: swings are wilder than coin
              flipping.
            </>
          ) : memory <= 8 ? (
            <>
              Around the critical point, α of about one third, the players coordinate better than chance without any
              communication: the swings are smaller than if everyone flipped a coin, so more players end up on the winning side.
              Here the dip is deepest at memory 6.
            </>
          ) : (
            <>
              Long memories: so many possible histories that the strategies are effectively random and learn almost nothing in
              time. The game drifts back toward the coin-flip level.
            </>
          )}
        </DemoCallout>
        <LabeledSlider label="Memory: how many past winning sides strategies look at" value={memory} min={1} max={12} step={1} onValueChange={choose} />
        <Playback
          playing={playing}
          onPlayingChange={setPlaying}
          onStep={() => {
            for (let k = 0; k < 10; k++) round();
            setVersion((v) => v + 1);
            redraw();
          }}
          stepLabel="10 rounds"
          onReset={() => choose(memory)}
          speed={speed}
          speeds={SPEEDS}
          onSpeedChange={setSpeed}
        />
        <DemoNote>
          Each player holds two strategies drawn at random; after each round, every strategy that would have picked the minority
          side scores a point. Volatility is the variance of the difference between the two sides divided by the number of
          players: 1 for independent coin flips. Each point on the curve averages three runs of 1,500 rounds. Click the curve to
          watch a memory length live.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
