'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
} from '@/components/shared/DemoControls';
import { freshSeed, randomBelow, randomInt, seededRng, type Rng } from '@/lib/crypto/random';
import { schnorrCheatRun, schnorrForge, schnorrVerify } from '@/lib/crypto/zero-knowledge';
import { INK, disc, drawAxes, drawCurve, makePlot, useCanvas, useChunkedLoop } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { Ladder, short, useSteps, type LadderMessage } from './shared';
import { GROUP, PEGGY, VICTOR, keysFor } from './schnorr';

/**
 * A Peggy who does not know x. She bets on the challenge ĉ, picks any s, and sends t = gˢ·y^(−ĉ),
 * which passes Victor's check if, and only if, the challenge really is ĉ. With challenges from a set
 * of size C she survives a round with chance 1/C, and k rounds with (1/C)ᵏ.
 */

const TRIALS = 2000;
const { y: Y } = keysFor(1);

interface Tally {
  /** survived[j] = proofs that got through at least j rounds. */
  survived: number[];
  done: number;
  running: boolean;
  key: string;
}

function emptyTally(key: string, rounds: number): Tally {
  return { survived: new Array(rounds + 1).fill(0), done: 0, running: true, key };
}

export function CheatPanel() {
  const [space, setSpace] = useState(2);
  const [rounds, setRounds] = useState(6);
  const [roundSeed, setRoundSeed] = useState(4);
  const steps = useSteps(3, 0.75);
  const key = `${space}/${rounds}`;
  const [tally, setTally] = useState<Tally>(() => emptyTally('2/6', 6));
  const tallyRef = useRef<Tally>(tally);
  const rngRef = useRef<Rng>(seededRng(99));

  const restart = (sp = space, r = rounds) => {
    rngRef.current = seededRng(freshSeed());
    tallyRef.current = emptyTally(`${sp}/${r}`, r);
    setTally(tallyRef.current);
  };

  useChunkedLoop(
    (budgetMs) => {
      const cur = tallyRef.current;
      if (!cur.running) return false;
      if (cur.key !== key) return true;
      const next: Tally = { ...cur, survived: cur.survived.slice() };
      const start = performance.now();
      while (next.done < TRIALS && performance.now() - start < budgetMs) {
        const got = schnorrCheatRun(GROUP, Y, space, rounds, rngRef.current);
        for (let j = 0; j <= got; j++) next.survived[j]++;
        next.done++;
      }
      next.running = next.done < TRIALS;
      tallyRef.current = next;
      setTally(next);
      return next.running;
    },
    tally.running,
  );

  // One round played out on the ladder.
  const one = useMemo(() => {
    const rng = seededRng(roundSeed * 613 + space);
    const guess = BigInt(randomInt(rng, space));
    const s = randomBelow(rng, GROUP.q);
    const t = schnorrForge(GROUP, Y, guess, s);
    const c = BigInt(randomInt(rng, space));
    return { guess, s, t, c, ok: schnorrVerify(GROUP, Y, t, c, s) };
  }, [roundSeed, space]);

  const messages: LadderMessage[] = useMemo(
    () => [
      { from: 'left', text: `t = g^s·y^(−${one.guess})`, sub: short(one.t), colour: INK.attack },
      { from: 'right', text: `challenge c = ${one.c}`, sub: `from {0, …, ${space - 1}}`, colour: INK.public },
      { from: 'left', text: 's (the one she picked first)', sub: short(one.s), colour: INK.attack },
    ],
    [one, space],
  );
  const peggy = useMemo(
    () => ({ ...PEGGY, notes: [{ text: 'does not know x', colour: INK.attack }, { text: `bets c will be ${one.guess}`, colour: INK.attack }] }),
    [one.guess],
  );
  const victor = useMemo(() => ({ ...VICTOR, notes: [{ text: `knows y = ${short(Y)}`, colour: INK.public }] }), []);
  const verdict = one.ok
    ? { text: 'the bet was right: Victor accepts, fooled this round', colour: INK.attack }
    : { text: `c ≠ ${one.guess}: g^s ≠ t·y^c, Victor rejects`, colour: INK.public };

  const theory = (j: number) => Math.pow(1 / space, j);
  const floorExp = Math.floor(Math.min(Math.log10(theory(rounds)), -Math.log10(TRIALS)) - 0.5);

  const ref = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [0, rounds], [floorExp, 0.3], { left: 52, right: 14, top: 14, bottom: 40 });
      const span = -floorExp;
      const yStep = span <= 6 ? 1 : span <= 12 ? 2 : span <= 30 ? 5 : 10;
      const yt: number[] = [];
      for (let v = 0; v >= floorExp; v -= yStep) yt.push(v);
      const xt: number[] = [];
      for (let j = 0; j <= rounds; j += rounds > 8 ? 2 : 1) xt.push(j);
      drawAxes(ctx, plot, xt, yt, { xLabel: 'rounds', yLabel: 'chance of fooling Victor', fmtY: (v) => (v === 0 ? '1' : `10^−${-v}`) });
      drawCurve(
        ctx,
        plot,
        Array.from({ length: rounds + 1 }, (_, j) => [j, Math.log10(theory(j))] as [number, number]),
        INK.measured,
        2,
        [6, 5],
      );
      if (tally.done > 0) {
        for (let j = 0; j <= rounds; j++) {
          const f = tally.survived[j] / tally.done;
          const px = plot.x(j);
          if (f > 0) disc(ctx, px, plot.y(Math.log10(f)), 4.5, INK.attack);
          else {
            ctx.save();
            ctx.strokeStyle = INK.attack;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(px, plot.y(floorExp) - 6, 4, 0, 2 * Math.PI);
            ctx.stroke();
            ctx.restore();
          }
        }
      }
    },
    [tally, rounds, space, floorExp],
  );

  const measured = tally.done ? tally.survived[rounds] / tally.done : null;
  const fmt = (p: number) => (p === 0 ? '0' : p >= 0.001 ? p.toFixed(3) : p.toExponential(1));

  return (
    <>
      <Ladder
        left={peggy}
        right={victor}
        messages={messages}
        t={steps.t}
        verdict={verdict}
        ariaLabel="A cheating Peggy who does not know x bets on the challenge, builds t to fit that bet, and is accepted only if Victor's challenge matches it."
      />
      <canvas
        ref={ref}
        className="h-[260px] w-full border-t bg-background"
        role="img"
        aria-label="On a logarithmic scale, the chance a cheater fools Victor for j rounds, one over C to the j, beside the share of 2,000 simulated cheating proofs that did."
      />
      <DemoControls>
        <Legend>
          <Key colour={INK.measured} dashed>
            (1/C)<sup>j</sup>
          </Key>
          <Key colour={INK.attack}>share of {TRIALS.toLocaleString('en-US')} cheating proofs (hollow: none)</Key>
        </Legend>
        <SimButtons running={steps.running} onToggle={steps.toggle} onStep={steps.step} onReset={steps.reset}>
          <ActionButton
            onClick={() => {
              setRoundSeed(freshSeed());
              steps.replay();
            }}
            primary
          >
            Cheat one round
          </ActionButton>
        </SimButtons>
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs text-muted-foreground">Challenges C</span>
          <OptionGroup<number>
            aria-label="Number of possible challenges"
            options={[2, 4, 16, 256].map((v) => ({ value: v, label: String(v) }))}
            value={space}
            onValueChange={(v) => {
              setSpace(v);
              restart(v, rounds);
              steps.finish();
            }}
          />
        </div>
        <LabeledSlider
          label="Rounds per proof k"
          min={1}
          max={12}
          value={rounds}
          onValueChange={(v) => {
            setRounds(v);
            restart(space, v);
          }}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`1/${space}`} label="chance of fooling Victor in one round" tone="rose" />
          <DemoStat value={fmt(theory(rounds))} label={`predicted for ${rounds} rounds: (1/${space})^${rounds}`} />
          <DemoStat
            value={measured === null ? '—' : fmt(measured)}
            label={`measured: ${tally.survived[rounds] ?? 0} of ${tally.done.toLocaleString('en-US')} cheating proofs passed`}
            tone="rose"
          />
          <DemoStat value={`2^${Math.round(Math.log2(space) * rounds)}`} label="as hard as guessing one challenge out of" />
        </div>
        <DemoCallout tone={one.ok ? 'rose' : 'emerald'}>
          {one.ok
            ? `This time the bet paid off: the challenge was ${one.c}, as Peggy guessed, so her prepared t and s pass. She would need the same luck in every round.`
            : `Victor asked for ${one.c}, not the ${one.guess} Peggy bet on. To answer she would need s with g^s = t·y^${one.c}, and finding it takes x. All she can do is send her old s, and it fails.`}
        </DemoCallout>
        <DemoNote>
          Red is the cheater and her forged messages; every round is checked with the real verification equation. Each extra round divides her chance by C,
          so k rounds with C challenges are as good as one round with C<sup>k</sup>. Real Schnorr uses one round with challenges of 128 bits
          or more, so a lucky guess has chance 2<sup>−128</sup> at most.
        </DemoNote>
      </DemoControls>
    </>
  );
}
