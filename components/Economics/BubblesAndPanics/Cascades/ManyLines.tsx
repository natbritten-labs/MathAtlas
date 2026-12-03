'use client';

import { useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { drawScreenText, useAnimationFrame, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { FONT, TINY, useOnScreen } from '@/components/Economics/EmergentEconomies/shared/sim';
import { Playback } from '@/components/Economics/EmergentEconomies/shared/Playback';
import { cascadeOdds, cascadeOf, createLine, majorityCorrect, nextPerson, type Line } from '@/lib/economics/bubbles-and-panics/cascades';
import { STATE } from '../shared/colors';

/**
 * Forty separate lines, all facing a mostly cyan urn, filling in side by
 * side one person at a time. Each square is a guess: bright while it still
 * reveals the guesser's ball, faded once it is a copy inside a cascade.
 * Within a few columns almost every row has locked in, and a stubborn
 * fraction have locked onto pink. The bar at the top compares the count of
 * wrong herds with the exact probability.
 */

const HEIGHT = 460;
const LINES = 40;
const LENGTH = 30;
type Speed = 'slow' | 'normal' | 'fast';
const RATE: Record<Speed, number> = { slow: 2, normal: 5, fast: 20 };
const SPEEDS = [
  { value: 'slow' as const, label: 'Slow' },
  { value: 'normal' as const, label: 'Normal' },
  { value: 'fast' as const, label: 'Fast' },
];

function build(q: number, batch: number): Line[] {
  return Array.from({ length: LINES }, (_, i) => createLine({ q, truth: 'A', seed: batch * 1000 + i + 1 }));
}

export function ManyLines() {
  const [q, setQ] = useState(0.6);
  const [batch, setBatch] = useState(1);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<Speed>('normal');
  const [column, setColumn] = useState(0);
  const linesRef = useRef<Line[]>(build(0.6, 1));
  const clockRef = useRef(0);
  const frameRef = useRef<HTMLDivElement>(null);
  const visible = useOnScreen(frameRef);
  const odds = useMemo(() => cascadeOdds(q), [q]);
  const pooledWrong = 1 - majorityCorrect(q, LENGTH);

  function reset(nextQ = q, nextBatch = batch + 1) {
    linesRef.current = build(nextQ, nextBatch);
    setBatch(nextBatch);
    setColumn(0);
  }

  function step() {
    if (column >= LENGTH) return false;
    for (const line of linesRef.current) nextPerson(line);
    setColumn((c) => c + 1);
    return true;
  }

  useAnimationFrame((dt) => {
    clockRef.current += dt * RATE[speed];
    if (clockRef.current >= 1) {
      clockRef.current = 0;
      if (!step()) setPlaying(false);
    }
  }, playing && visible);

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = ECON.background;
      ctx.fillRect(0, 0, width, height);
      const lines = linesRef.current;
      const left = 14;
      const right = 64;
      const top = 70;
      const gw = width - left - right;
      const gh = height - top - 22;
      const cw = gw / LENGTH;
      const ch = gh / LINES;
      for (let r = 0; r < LINES; r++) {
        const line = lines[r];
        for (let k = 0; k < LENGTH; k++) {
          const p = line.people[k];
          const x = left + k * cw;
          const y = top + r * ch;
          if (!p) {
            ctx.fillStyle = 'rgba(148, 163, 184, 0.06)';
            ctx.fillRect(x + 0.5, y + 0.5, cw - 1, ch - 1);
            continue;
          }
          ctx.globalAlpha = p.informative ? 1 : 0.42;
          ctx.fillStyle = STATE[p.choice];
          ctx.fillRect(x + 0.5, y + 0.5, cw - 1, ch - 1);
        }
        ctx.globalAlpha = 1;
        const c = cascadeOf(line.evidence);
        const tag = c === 'A' ? 'right' : c === 'B' ? 'wrong' : '';
        if (tag) drawScreenText(ctx, tag, width - right + 8, top + (r + 0.5) * ch, { color: c ? STATE[c] : ECON.muted, baseline: 'middle', font: TINY });
      }
      // tally bar against theory
      let right2 = 0;
      let wrong = 0;
      for (const line of lines) {
        const c = cascadeOf(line.evidence);
        if (c === 'A') right2++;
        else if (c === 'B') wrong++;
      }
      const bx = left;
      const bw = gw;
      const by = 30;
      ctx.fillStyle = 'rgba(148, 163, 184, 0.1)';
      ctx.fillRect(bx, by, bw, 14);
      ctx.fillStyle = STATE.A;
      ctx.fillRect(bx, by, (bw * right2) / LINES, 14);
      ctx.fillStyle = STATE.B;
      ctx.fillRect(bx + bw - (bw * wrong) / LINES, by, (bw * wrong) / LINES, 14);
      const tx = bx + bw * (1 - odds.wrong);
      ctx.strokeStyle = ECON.price;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(tx, by - 5);
      ctx.lineTo(tx, by + 19);
      ctx.stroke();
      drawScreenText(ctx, `${right2} right herds`, bx, 10, { color: STATE.A, font: FONT });
      drawScreenText(ctx, `${wrong} wrong herds`, bx + bw, 10, { color: STATE.B, align: 'right', font: FONT });
      drawScreenText(ctx, `expected wrong: ${Math.round(odds.wrong * 100)}%`, tx, by + 22, { color: ECON.price, align: tx > width / 2 ? 'right' : 'left', font: TINY });
      drawScreenText(ctx, 'person in line →', left, height - 16, { color: ECON.muted, font: TINY });
    },
    [column, batch, odds]
  );

  let right = 0;
  let wrong = 0;
  for (const line of linesRef.current) {
    const c = cascadeOf(line.evidence);
    if (c === 'A') right++;
    else if (c === 'B') wrong++;
  }

  return (
    <DemoFrame>
      <div ref={frameRef}>
        <canvas
          ref={canvasRef}
          className="block w-full"
          style={{ height: HEIGHT }}
          role="img"
          aria-label={`${LINES} lines of people after ${column} guesses each: ${right} in a cascade on the right answer, ${wrong} in a cascade on the wrong answer, ${LINES - right - wrong} still learning.`}
        />
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={column} label="people per line" />
          <DemoStat value={right} label="right herds" tone="cyan" />
          <DemoStat value={wrong} label="wrong herds" alarming={wrong > 0} />
          <DemoStat value={`${Math.round(odds.wrong * 100)}%`} label="chance a line herds wrong" tone="amber" />
        </div>
        <DemoCallout>
          {column === 0 ? (
            <>Every urn here is mostly cyan. Press Play and watch forty lines fill in at once.</>
          ) : column < 6 ? (
            <>Bright squares still reveal a private ball; faded ones are copies. Rows are already locking in after two, four or six people.</>
          ) : (
            <>
              With balls that are right {Math.round(q * 100)}% of the time, about {Math.round(odds.wrong * 100)}% of lines
              settle on the wrong colour and never recover, however long they get. A majority vote of the same thirty balls
              would be wrong only {(pooledWrong * 100).toFixed(pooledWrong < 0.01 ? 1 : 0)}% of the time: a cascade throws away
              everything after the first few.
            </>
          )}
        </DemoCallout>
        <Playback
          playing={playing}
          onPlayingChange={(on) => {
            if (on && column >= LENGTH) reset();
            setPlaying(on);
          }}
          onStep={() => step()}
          stepLabel="Next person"
          onReset={() => {
            setPlaying(false);
            reset();
          }}
          resetLabel="New lines"
          speed={speed}
          speeds={SPEEDS}
          onSpeedChange={setSpeed}
        />
        <LabeledSlider
          label="Chance each private ball matches the urn (q)"
          value={q}
          displayValue={`${Math.round(q * 100)}%`}
          min={0.55}
          max={0.9}
          step={0.05}
          onValueChange={(v) => {
            setQ(v);
            setPlaying(false);
            reset(v);
          }}
        />
        <DemoNote>
          A line locks in once guesses on one side lead by two, so the chance of the right cascade is q² ÷ (q² + (1 − q)²).
          Each line here uses its own random balls; press New lines for a fresh forty.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
