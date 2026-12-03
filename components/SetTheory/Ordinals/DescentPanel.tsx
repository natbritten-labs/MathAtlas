'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';
import { coefficientAt, degree, layout, lowerTerm, ordinalText, picOf } from '@/lib/set-theory/well-orders';
import { add, isZero, mul, nat, OMEGA, omegaPow, successor, type Ordinal } from '@/lib/set-theory/ordinals';
import { formatBig } from '@/lib/set-theory/counting';
import { freshSeed, seededRng } from '@/lib/crypto/random';
import { INK, label, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { drawRuler, tickAtOrBefore } from './drawRuler';

/**
 * Demo 2, second tab: every descending chain of ordinals is finite. Start at an ordinal and keep
 * choosing a smaller one: lower any term by one and put back as many of the next power down as you
 * like (a million ω's, if you want). The step count can be as large as you please, but the chain
 * always reaches 0. The ruler of the start shows each step jumping left; the odometer shows the
 * coefficients, whose leading digit can only fall. Play makes random choices from a fresh seed.
 */

const H = 150;
const MARGIN = 18;
const BASE_Y = 74;
const PUT_BACK = [0, 1, 2, 3, 5, 10, 20, 50, 100, 1000, 1_000_000];

const STARTS: { id: string; value: Ordinal }[] = [
  { id: 'a', value: add(add(omegaPow(nat(2)), mul(OMEGA, nat(2))), nat(3)) },
  { id: 'b', value: omegaPow(nat(3)) },
  { id: 'c', value: add(mul(OMEGA, nat(5)), nat(2)) },
  { id: 'd', value: nat(12) },
];

const POWER_NAMES = ['1', 'ω', 'ω^2', 'ω^3'];

export function DescentPanel() {
  const [startId, setStartId] = useState('a');
  const start = STARTS.find((s) => s.id === startId)!.value;
  const [chain, setChain] = useState<Ordinal[]>([start]);
  const [putBack, setPutBack] = useState(7);
  const [running, setRunning] = useState(false);
  const [fast, setFast] = useState(false);
  const rng = useRef<() => number>(seededRng(1));
  const carry = useRef(0);

  const current = chain[chain.length - 1];
  const top = degree(start) ?? 0;
  const m = PUT_BACK[putBack];

  const pic = useMemo(() => picOf(successor(start))!, [start]);

  const restart = (s: Ordinal) => {
    setChain([s]);
    setRunning(false);
  };

  const stepTo = (next: Ordinal | null) => {
    if (!next) return;
    setChain((c) => [...c, next]);
  };

  const randomStep = () => {
    const cur = chain[chain.length - 1];
    if (isZero(cur)) {
      setRunning(false);
      return;
    }
    const r = rng.current;
    const i = Math.floor(r() * cur.length);
    const mm = PUT_BACK[Math.floor(r() * 9)];
    const next = lowerTerm(cur, i, mm);
    if (next && isZero(next)) setRunning(false);
    stepTo(next);
  };

  useAnimationLoop((dt) => {
    carry.current += Math.min(dt, 0.1) * (fast ? 40 : 4);
    if (carry.current < 1) return;
    carry.current = 0;
    randomStep();
  }, running && !isZero(current));

  // The largest coefficient seen at each power in this chain, for the progress bar of the leading term.
  const peak = useMemo(() => {
    const out: number[] = [];
    for (let k = 0; k <= top; k++) out.push(chain.reduce((mx, a) => Math.max(mx, coefficientAt(a, k)), 0));
    return out;
  }, [chain, top]);

  const ref = useCanvas(
    (ctx, width) => {
      const x0 = MARGIN;
      const x1 = width - MARGIN;
      const { ticks } = layout(pic, x0, x1, 1);
      drawRuler(ctx, { ticks, brackets: [] }, x0, x1, {
        y: BASE_Y,
        height: 40,
        colour: () => 'rgba(45, 212, 191, 0.45)',
        labels: true,
        labelColour: () => INK.dim,
      });
      label(ctx, `the ruler up to the start, ${ordinalText(start, 3)}`, x0, 16, INK.muted, 'left');
      // The chain's jumps, as arcs going left; positions too deep to have their own mark use the mark just before.
      const xs = chain.map((a) => tickAtOrBefore(ticks, a)?.x ?? x0);
      const from = Math.max(0, chain.length - 40);
      for (let i = from + 1; i < chain.length; i++) {
        const a = xs[i - 1];
        const b = xs[i];
        const mid = (a + b) / 2;
        const rise = Math.min(34, 8 + Math.abs(a - b) / 4);
        ctx.strokeStyle = i === chain.length - 1 ? INK.result : 'rgba(96, 165, 250, 0.35)';
        ctx.lineWidth = i === chain.length - 1 ? 2 : 1;
        ctx.beginPath();
        ctx.moveTo(a, BASE_Y - 2);
        ctx.quadraticCurveTo(mid, BASE_Y - 2 - rise * 2, b, BASE_Y - 2);
        ctx.stroke();
      }
      const cx = xs[xs.length - 1];
      ctx.fillStyle = INK.result;
      ctx.beginPath();
      ctx.arc(cx, BASE_Y, 6, 0, 2 * Math.PI);
      ctx.fill();
      label(ctx, ordinalText(current, 3), cx, BASE_Y + 40, INK.result, 'center', '13px ui-sans-serif, system-ui, sans-serif');
    },
    [pic, chain, start],
  );

  const steps = chain.length - 1;
  const lead = degree(current) ?? 0;
  const leadCoeff = current.length ? current[0].coeff : 0;
  // Progress: powers above the current leading one are finished; the leading one is partly used up.
  const progress = isZero(current)
    ? 1
    : (top - lead + (1 - leadCoeff / Math.max(1, peak[lead] ?? leadCoeff)) * 0.999) / (top + 1);

  return (
    <>
      <div className="space-y-2 border-b p-3">
        <OptionGroup
          aria-label="Choose where the chain starts"
          options={STARTS.map((s) => ({ value: s.id, label: ordinalText(s.value) }))}
          value={startId}
          onValueChange={(id) => {
            setStartId(id);
            restart(STARTS.find((s) => s.id === id)!.value);
          }}
        />
      </div>
      <div style={{ background: INK.background }}>
        <canvas
          ref={ref}
          className="block w-full"
          style={{ height: H }}
          role="img"
          aria-label={`A descending chain from ${ordinalText(start)}: now at ${ordinalText(current)} after ${steps} steps.`}
        />
      </div>
      <DemoControls>
        <div className="space-y-2">
          <LabeledSlider
            label="When you lower a term, put back this many of the next power down"
            value={putBack}
            min={0}
            max={PUT_BACK.length - 1}
            displayValue={formatBig(BigInt(m))}
            onValueChange={setPutBack}
          />
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Choose a smaller ordinal">
            {isZero(current) ? (
              <span className="text-sm text-muted-foreground">At 0: there is nothing smaller.</span>
            ) : (
              current.map((t, i) => {
                const next = lowerTerm(current, i, m);
                if (!next) return null;
                const k = degree([t]) ?? 0;
                return (
                  <ActionButton
                    key={i}
                    onClick={() => stepTo(next)}
                    disabled={running}
                    aria-label={`Lower the ${POWER_NAMES[k] ?? 'leading'} term: go to ${ordinalText(next)}`}
                  >
                    <span>
                      lower <MathText>{POWER_NAMES[k] ?? '?'}</MathText>: → <MathText>{ordinalText(next, 3)}</MathText>
                    </span>
                  </ActionButton>
                );
              })
            )}
          </div>
        </div>
        <SimButtons
          running={running}
          onToggle={() => {
            if (!running) {
              rng.current = seededRng(freshSeed());
              if (isZero(current)) restart(start);
            }
            setRunning((r) => !r);
          }}
          onStep={() => {
            if (isZero(current)) return;
            if (steps === 0) rng.current = seededRng(freshSeed());
            randomStep();
          }}
          onReset={() => restart(start)}
        >
          <ToggleButton pressed={fast} onPressedChange={setFast}>
            Faster
          </ToggleButton>
        </SimButtons>
        <div className="space-y-1">
          <div className="flex flex-wrap gap-1.5" aria-label="Coefficients of the current ordinal">
            {Array.from({ length: top + 1 }, (_, j) => top - j).map((k) => {
              const c = coefficientAt(current, k);
              const leading = !isZero(current) && k === lead;
              return (
                <div
                  key={k}
                  className="min-w-16 rounded-md border px-2 py-1 text-center font-mono text-sm"
                  style={{ borderColor: leading ? INK.result : 'rgba(148, 163, 184, 0.3)', background: leading ? INK.resultSoft : undefined }}
                >
                  <div className="text-[10px] text-muted-foreground">
                    <MathText>{POWER_NAMES[k]}</MathText>
                  </div>
                  {formatBig(BigInt(c))}
                </div>
              );
            })}
          </div>
          <div className="h-2 w-full overflow-hidden rounded bg-muted" role="progressbar" aria-label="How far the leading term has fallen" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)}>
            <div className="h-full" style={{ width: `${progress * 100}%`, background: INK.good }} />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={<MathText>{ordinalText(current, 3)}</MathText>} label="now at" />
          <DemoStat value={formatBig(BigInt(steps))} label="steps so far" />
          <DemoStat value={<MathText>{ordinalText(start, 3)}</MathText>} label="started at" />
        </div>
        <DemoCallout tone={isZero(current) ? 'emerald' : undefined}>
          {isZero(current)
            ? `Reached 0 after ${formatBig(BigInt(steps))} steps. Start again and put back more: the chain gets longer, but it always ends.`
            : 'Each step lowers one coefficient and may put back as many of the next power down as you like. The highlighted leading coefficient can never grow, so it must eventually fall, then the next one, and so on: the chain cannot go on for ever.'}
        </DemoCallout>
        <Legend>
          <Key colour={INK.result}>where the chain is now, and its last jump</Key>
          <Key colour={INK.good}>progress of the leading term</Key>
        </Legend>
        <DemoNote>
          A position too deep inside a run to have its own mark is shown at the last mark before it. Play makes random choices, putting back up to 1000 each time.
        </DemoNote>
      </DemoControls>
    </>
  );
}
