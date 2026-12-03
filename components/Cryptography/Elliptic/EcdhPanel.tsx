'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { ecAllPoints, ecEqual, ecMultiply } from '@/lib/crypto/ec';
import { ecdh, genericAttackBits, randomScalar, smallCurveDiscreteLog } from '@/lib/crypto/ecdsa';
import { freshSeed, seededRng } from '@/lib/crypto/random';
import { ALICE, BOB, EVE, INK, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { EveSees, StepCard } from '../RSA/shared';
import { FIG, Val, drawGridFrame, drawPoints, fieldGrid, markPoint, protocolCurve, showNum, showPoint, useStepper, type CurveChoice } from './shared';

/**
 * Elliptic-curve Diffie–Hellman, step by step: private scalars, public points, the shared point
 * computed both ways. On the toy curve Eve then solves the discrete logarithm by baby-step giant-step
 * and reads the shared point; on P-256 or secp256k1 the readout says what that would cost.
 */

const LAST = 4;

export function EcdhPanel() {
  const [choice, setChoice] = useState<CurveChoice>('toy');
  const [seed, setSeed] = useState(2026);
  const curve = protocolCurve(choice);
  const { E, G, n, big } = curve;
  const run = useMemo(() => {
    const rng = seededRng(seed);
    const a = randomScalar(rng, n);
    const b = randomScalar(rng, n);
    return { a, b, ...ecdh(E, G, n, a, b) };
  }, [E, G, n, seed]);
  const eve = useMemo(() => (big ? null : smallCurveDiscreteLog(E, G, run.A, n)), [big, E, G, run.A, n]);
  const eveShared = useMemo(() => (eve ? ecMultiply(E, eve.k, run.B) : null), [eve, E, run.B]);
  const stepper = useStepper(LAST);
  const s = stepper.stage;
  const toyPoints = useMemo(() => (big ? [] : ecAllPoints(E).slice(1)), [big, E]);

  const ref = useCanvas(
    (ctx, width, height) => {
      if (big) return;
      const g = fieldGrid(width, height, Number(E.p));
      drawGridFrame(ctx, g);
      drawPoints(ctx, g, toyPoints, FIG.curve);
      markPoint(ctx, g, G, INK.measured, 'G');
      if (s >= 2) {
        markPoint(ctx, g, run.A, INK.public, 'A');
        markPoint(ctx, g, run.B, INK.public, 'B');
      }
      if (s >= 3) markPoint(ctx, g, run.aliceShared, INK.key, s >= 4 ? 'shared (Eve too)' : 'shared');
    },
    [big, E, G, toyPoints, run, s],
  );

  const choose = (c: CurveChoice) => {
    setChoice(c);
    stepper.finish();
  };

  return (
    <>
      {!big && (
        <canvas
          ref={ref}
          className="h-[300px] w-full"
          aria-label="The toy curve’s points in a grid, with the base point G, the public points A and B, and the shared point."
        />
      )}
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup<CurveChoice>
            aria-label="Curve"
            options={[
              { value: 'toy', label: 'Toy curve (1019 points)' },
              { value: 'p256', label: 'P-256' },
              { value: 'k1', label: 'secp256k1' },
            ]}
            value={choice}
            onValueChange={choose}
          />
        </div>
        <SimButtons running={stepper.running} onToggle={stepper.toggle} onStep={stepper.step} onReset={stepper.reset}>
          <ActionButton
            onClick={() => {
              setSeed(freshSeed());
              stepper.finish();
            }}
          >
            New private keys
          </ActionButton>
        </SimButtons>
        <div className="text-xs text-muted-foreground">
          {curve.label}: {big ? `${E.name}, n has ${n.toString(2).length} bits` : `y² = x³ + 4x + 10 over 𝔽₁₀₁₃, n = ${n}`}; base point G ={' '}
          <span className="break-all font-mono">{showPoint(G, big)}</span>
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          <StepCard index={1} title="Each picks a private number" lit={s >= 1} colour={INK.secret}>
            <Val name={<span style={{ color: ALICE.colour }}>Alice: a =</span>} value={showNum(run.a, big)} colour={INK.secret} />
            <Val name={<span style={{ color: BOB.colour }}>Bob: b =</span>} value={showNum(run.b, big)} colour={INK.secret} />
          </StepCard>
          <StepCard index={2} title="Each sends a point in public" lit={s >= 2} colour={INK.public}>
            <Val name="A = a·G =" value={showPoint(run.A, big)} colour={INK.public} />
            <Val name="B = b·G =" value={showPoint(run.B, big)} colour={INK.public} />
          </StepCard>
          <StepCard index={3} title="Each multiplies what arrived" lit={s >= 3} colour={INK.key}>
            <Val name={<span style={{ color: ALICE.colour }}>Alice: a·B =</span>} value={showPoint(run.aliceShared, big)} colour={INK.key} />
            <Val name={<span style={{ color: BOB.colour }}>Bob: b·A =</span>} value={showPoint(run.bobShared, big)} colour={INK.key} />
            <div className="text-xs" style={{ color: run.agree ? INK.accent : INK.attack }}>
              {run.agree ? 'The same point: a·(b·G) = b·(a·G) = (ab)·G.' : 'The points differ.'}
            </div>
          </StepCard>
          <StepCard index={4} title="Eve’s turn" lit={s >= 4} colour={EVE.colour}>
            {big ? (
              <div className="text-xs leading-relaxed">
                Eve must find a from A (or b from B). The best known methods take about √n ≈ 2<sup>{genericAttackBits(n)}</sup> curve
                operations. At a trillion operations a second that is about 10<sup>19</sup> years.
              </div>
            ) : eve ? (
              <div className="space-y-1 text-xs leading-relaxed">
                <div>
                  Baby-step giant-step finds a = <span style={{ color: INK.attack }}>{eve.k.toString()}</span> from A in {eve.operations}{' '}
                  curve operations.
                </div>
                <div>
                  Then a·B = <span style={{ color: INK.attack }}>{showPoint(eveShared ?? undefined, false)}</span>{' '}
                  {ecEqual(eveShared ?? null, run.aliceShared) ? '— the shared point. A toy curve is no protection.' : ''}
                </div>
              </div>
            ) : (
              <div className="text-xs">—</div>
            )}
          </StepCard>
        </div>
        <EveSees>
          <div>
            G, A and B: the curve and every message, but not a or b.
          </div>
        </EveSees>
        <DemoCallout>
          Multiplying a point by a number is quick (double-and-add); getting the number back from the point is the elliptic-curve
          discrete logarithm problem. On P-256 or secp256k1 the shared point’s x-coordinate, put through a hash, becomes the key for AES.
        </DemoCallout>
        <Legend>
          <Key colour={INK.secret}>private</Key>
          <Key colour={INK.public}>public</Key>
          <Key colour={INK.key}>shared key</Key>
          <Key colour={INK.attack}>recovered by Eve</Key>
        </Legend>
        <DemoNote>
          Private numbers come from a seeded generator so the page is the same on every visit; real ones come from a secure random generator.
          256-bit numbers are in hexadecimal, in 32-bit groups.
        </DemoNote>
      </DemoControls>
    </>
  );
}
