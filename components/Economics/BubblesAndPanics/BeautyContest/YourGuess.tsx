'use client';

import { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { drawScreenText, useAnimationFrame, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { useOnScreen } from '@/components/Economics/EmergentEconomies/shared/sim';
import { createCrowd, judge, levelKGuess } from '@/lib/economics/bubbles-and-panics/beauty-contest';
import { LEVEL } from '../shared/colors';
import { P_OPTIONS, levelLegend, marker, numberLine, pLabel, smooth } from './numberLine';

/**
 * The reader's own entry in a p-beauty contest. Pick a number, submit it,
 * and two hundred simulated players drop theirs onto the number line as a
 * dot histogram, coloured by how many steps ahead each was reasoning. Then
 * the average appears, the target slides to p times it, and the closest
 * guess lights up. Nothing is graded: the callout says what kind of
 * reasoning the reader's number corresponds to.
 */

const HEIGHT = 340;
const CROWD = 200;
const BIN = 2;
/** seconds for the reveal */
const REVEAL = 2.6;

export function YourGuess() {
  const [guess, setGuess] = useState(50);
  const [submitted, setSubmitted] = useState<number | null>(null);
  const [tau, setTau] = useState(1.5);
  const [p, setP] = useState(2 / 3);
  const [seed, setSeed] = useState(1);
  const [animating, setAnimating] = useState(false);
  const phaseRef = useRef(0);
  const frameRef = useRef<HTMLDivElement>(null);
  const visible = useOnScreen(frameRef);

  const crowd = useMemo(() => createCrowd({ n: CROWD, tau, p, seed }), [tau, p, seed]);
  const result = useMemo(() => (submitted === null ? null : judge([...crowd.map((c) => c.guess), submitted], p)), [crowd, submitted, p]);

  function reveal(value: number) {
    setSubmitted(value);
    phaseRef.current = 0;
    setAnimating(true);
  }

  useAnimationFrame((dt) => {
    phaseRef.current = Math.min(1, phaseRef.current + dt / REVEAL);
    if (phaseRef.current >= 1) setAnimating(false);
    redraw();
  }, animating && visible);

  const { canvasRef, redraw } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = ECON.background;
      ctx.fillRect(0, 0, width, height);
      const line = numberLine(ctx, 22, width - 22, height - 34);
      levelLegend(ctx, 12, 10);
      const phase = submitted === null ? 0 : phaseRef.current;
      const top = 44;
      // dot histogram: stack each guess in its 2-unit bin
      const bins = 100 / BIN;
      const binW = (line.x1 - line.x0) / bins;
      const counts = new Array<number>(bins).fill(0);
      const slots = crowd.map((c) => {
        const b = Math.min(bins - 1, Math.floor(c.guess / BIN));
        return [b, counts[b]++] as const;
      });
      const tallest = Math.max(...counts, 1);
      const d = Math.min(binW, (line.y - top - 30) / tallest);
      const r = Math.max(1.2, d / 2 - 0.4);
      if (submitted === null) {
        drawScreenText(ctx, `${CROWD} other players are waiting for your number`, width / 2, (top + line.y) / 2 - 8, { color: ECON.muted, align: 'center', font: '13px ui-sans-serif, system-ui, sans-serif' });
        drawScreenText(ctx, `The winner is whoever comes closest to ${pLabel(p)} of the average guess`, width / 2, (top + line.y) / 2 + 12, { color: ECON.muted, align: 'center', font: '11px ui-sans-serif, system-ui, sans-serif' });
      } else {
        crowd.forEach((c, i) => {
          const [b, k] = slots[i];
          // dots rain down in a random-looking order over the first 60% of the reveal
          const delay = (((i * 97) % CROWD) / CROWD) * 0.45;
          const t = smooth((phase - delay) / 0.18);
          if (t <= 0) return;
          const x = line.x0 + (b + 0.5) * binW;
          const yEnd = line.y - 4 - r - k * d;
          const y = top + (yEnd - top) * t;
          ctx.globalAlpha = 0.35 + 0.65 * t;
          ctx.fillStyle = LEVEL[c.level];
          ctx.beginPath();
          ctx.arc(x, y, r, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.globalAlpha = 1;
      }
      if (result && submitted !== null) {
        const meanAlpha = smooth((phase - 0.62) / 0.1);
        marker(ctx, line, result.mean, top - 14, ECON.text, `average ${result.mean.toFixed(1)}`, meanAlpha, [4, 4]);
        const slide = smooth((phase - 0.75) / 0.18);
        const tv = result.mean + (result.target - result.mean) * slide;
        marker(ctx, line, tv, top, ECON.price, `target ${tv.toFixed(1)}`, smooth((phase - 0.72) / 0.06));
        if (phase >= 1) {
          // halo on the winning guess
          const w = result.winner;
          let hx = line.sx(submitted);
          let hy = line.y - 8;
          if (w < crowd.length) {
            const [b, k] = slots[w];
            hx = line.x0 + (b + 0.5) * binW;
            hy = line.y - 4 - r - k * d;
          }
          ctx.save();
          ctx.shadowColor = ECON.price;
          ctx.shadowBlur = 14;
          ctx.strokeStyle = ECON.price;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(hx, hy, Math.max(6, r + 4), 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      }
      // the reader's number
      const yours = submitted ?? guess;
      const x = line.sx(yours);
      ctx.save();
      ctx.shadowColor = '#ffffff';
      ctx.shadowBlur = submitted === null ? 0 : 10;
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.moveTo(x, line.y - 2);
      ctx.lineTo(x - 7, line.y - 14);
      ctx.lineTo(x + 7, line.y - 14);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      drawScreenText(ctx, `you: ${Math.round(yours)}`, x, line.y - 28, { color: '#f8fafc', align: 'center', font: 'bold 11px ui-sans-serif, system-ui, sans-serif' });
    },
    [crowd, submitted, guess, result, p]
  );

  const done = submitted !== null && !animating && result;
  const winnerGuess = result ? (result.winner === crowd.length ? submitted : crowd[result.winner].guess) : null;
  // the level of reasoning whose model guess is nearest the reader's
  const nearest = submitted === null ? 0 : [0, 1, 2, 3, 4, 5, 6].reduce((best, k) => (Math.abs(levelKGuess(k, p) - submitted) < Math.abs(levelKGuess(best, p) - submitted) ? k : best), 0);

  return (
    <DemoFrame>
      <div ref={frameRef}>
        <canvas
          ref={canvasRef}
          className="block w-full"
          style={{ height: HEIGHT }}
          role="img"
          aria-label={
            done && result
              ? `Your guess ${submitted}. The crowd's average was ${result.mean.toFixed(1)}, so the target was ${result.target.toFixed(1)}.`
              : `A number line from 0 to 100 with your guess, ${Math.round(guess)}, marked.`
          }
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-end gap-3">
          <LabeledSlider className="min-w-[200px] flex-1" label="Your number" value={guess} min={0} max={100} step={1} onValueChange={setGuess} />
          <ActionButton primary onClick={() => reveal(guess)}>
            {submitted === null ? 'Submit my guess' : 'Submit again'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              setSeed((s) => s + 1);
              if (submitted !== null) reveal(submitted);
            }}
          >
            New crowd
          </ActionButton>
        </div>
        {done && result && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <DemoStat value={submitted} label="your guess" />
            <DemoStat value={result.mean.toFixed(1)} label="average guess" tone="cyan" />
            <DemoStat value={result.target.toFixed(1)} label={`target (${pLabel(p)} of the average)`} tone="amber" />
            <DemoStat value={winnerGuess !== null ? winnerGuess.toFixed(1) : '–'} label="closest guess" tone="emerald" />
          </div>
        )}
        <DemoCallout>
          {submitted === null ? (
            <>
              Pick a whole number from 0 to 100. Everyone else is doing the same, and the winner is whoever comes closest to{' '}
              {pLabel(p)} of the average. Think about what the others will pick, and what they think you will pick.
            </>
          ) : !done || !result ? (
            <>Here come the other guesses…</>
          ) : submitted > 100 * p ? (
            <>
              A number above {(100 * p).toFixed(0)} can never do better than {(100 * p).toFixed(0)} itself, because even if
              everyone picked 100 the target would only be {(100 * p).toFixed(0)}. That is the first step of reasoning: rule out
              the numbers that can’t win.
            </>
          ) : (
            <>
              {result.winner === crowd.length ? 'Yours was the closest guess. ' : ''}
              Your {submitted} is near what a level-{nearest} reasoner picks ({levelKGuess(nearest, p).toFixed(1)}):{' '}
              {nearest === 0
                ? 'someone who does not try to outguess the crowd.'
                : nearest === 1
                  ? 'someone who expects the others to pick at random, averaging 50.'
                  : `someone who thinks the others are level ${nearest - 1}.`}{' '}
              This crowd’s target was {result.target.toFixed(1)}; the purely logical answer, 0, would only win if everyone else
              reasoned all the way down too.
            </>
          )}
        </DemoCallout>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider
            label="How far ahead the crowd thinks (average level)"
            value={tau}
            displayValue={tau.toFixed(1)}
            min={0.3}
            max={3}
            step={0.1}
            onValueChange={(v) => {
              setTau(v);
              if (submitted !== null) phaseRef.current = 1;
            }}
          />
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">Target is this fraction of the average</span>
            <OptionGroup options={P_OPTIONS} value={p} onValueChange={setP} aria-label="Target fraction p" />
          </div>
        </div>
        <DemoNote>
          The crowd follows the cognitive hierarchy model: levels are Poisson-distributed with the chosen average, level 0 picks
          at random, and each higher level best-responds to the mix of levels below it, with a little noise. Experiments
          typically find an average level between 1 and 2.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
