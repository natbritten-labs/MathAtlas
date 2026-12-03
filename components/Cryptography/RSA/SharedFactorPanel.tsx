'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { bitLength, formatBig, gcd } from '@/lib/crypto/bigint';
import { freshSeed, seededRng } from '@/lib/crypto/random';
import { buildKey, deviceKeyBatch, E_STANDARD, sharedFactor } from '@/lib/crypto/rsa';
import { INK, label, useAnimationLoop, useCanvas } from '../shared/canvas';
import { SimButtons } from '../shared/ui';
import { Reveal } from './attack';
import { EveSees, Line, Num, TheFix, Working, useGenerated } from './shared';

/**
 * Shared factors: twenty "device keys", two of which share a prime because the devices drew
 * their randomness from the same poor source. Each modulus alone is as hard to factor as any; but
 * gcd(n_i, n_j) costs almost nothing, and Eve computes it for all 190 pairs. The grid lights up
 * pair by pair; the one red cell gives the shared prime, and division gives both other primes.
 */

const COUNT = 20;
const BITS = 256;
const PAIRS: [number, number][] = [];
for (let i = 0; i < COUNT; i++) for (let j = i + 1; j < COUNT; j++) PAIRS.push([i, j]);
const PAIRS_PER_SECOND = 40;

function* makeBatch(seed: number): Generator<unknown, ReturnType<typeof deviceKeyBatch>, void> {
  return deviceKeyBatch(seededRng(seed * 977 + 13), COUNT, BITS);
}

export function SharedFactorPanel() {
  const [seed, setSeed] = useState(1);
  const gen = useGenerated(() => makeBatch(seed), `batch:${seed}`);
  const batch = gen.value;
  const [checked, setChecked] = useState(0);
  const [running, setRunning] = useState(true);
  const [clock, setClock] = useState(0);
  const done = checked >= PAIRS.length;

  useAnimationLoop((dt) => {
    if (!batch) return;
    const t = clock + dt * PAIRS_PER_SECOND;
    const whole = Math.floor(t);
    setClock(t - whole);
    if (whole > 0) {
      const next = Math.min(PAIRS.length, checked + whole);
      setChecked(next);
      if (next >= PAIRS.length) setRunning(false);
    }
  }, running && !!batch);

  /** Index into PAIRS of the hit, and the factors it gives. */
  const hits = useMemo(() => {
    if (!batch) return [];
    const out: { index: number; i: number; j: number; p: bigint; q1: bigint; q2: bigint }[] = [];
    PAIRS.forEach(([i, j], index) => {
      const r = sharedFactor(batch.moduli[i], batch.moduli[j]);
      if (r.ok) out.push({ index, i, j, ...r.value });
    });
    return out;
  }, [batch]);
  const found = hits.filter((h) => h.index < checked);
  const first = found[0] ?? null;
  const broken = useMemo(() => {
    if (!first) return null;
    const k1 = buildKey(first.p, first.q1, E_STANDARD);
    const k2 = buildKey(first.p, first.q2, E_STANDARD);
    return { d1: k1.ok ? k1.value.d : null, d2: k2.ok ? k2.value.d : null };
  }, [first]);

  const canvasRef = useCanvas(
    (ctx, w, h) => {
      if (!batch) return;
      const margin = 22;
      const cell = Math.max(6, Math.min((w - margin - 6) / COUNT, (h - margin - 6) / COUNT));
      const x0 = margin + (w - margin - cell * COUNT) / 2;
      const y0 = margin;
      for (let k = 0; k < COUNT; k++) {
        if (cell < 11 && k % 2 === 1) continue;
        label(ctx, String(k + 1), x0 + (k + 0.5) * cell, y0 - 9, INK.dim, 'center', '10px ui-sans-serif, system-ui, sans-serif');
        label(ctx, String(k + 1), x0 - 4, y0 + (k + 0.5) * cell, INK.dim, 'right', '10px ui-sans-serif, system-ui, sans-serif');
      }
      PAIRS.forEach(([i, j], index) => {
        // Row i, column j: the upper triangle.
        const x = x0 + j * cell;
        const y = y0 + i * cell;
        let fill = 'rgba(30, 41, 59, 0.8)';
        if (index < checked) {
          const hit = hits.some((hh) => hh.index === index);
          fill = hit ? INK.attack : 'rgba(52, 211, 153, 0.28)';
        }
        if (index === checked && !done) fill = INK.accent;
        ctx.fillStyle = fill;
        ctx.fillRect(x + 1, y + 1, cell - 2, cell - 2);
      });
      // The diagonal: a key against itself is not checked.
      ctx.fillStyle = 'rgba(148, 163, 184, 0.12)';
      for (let k = 0; k < COUNT; k++) ctx.fillRect(x0 + k * cell + 1, y0 + k * cell + 1, cell - 2, cell - 2);
      const hit = hits.find((hh) => hh.index < checked);
      if (hit) {
        const x = x0 + (hit.j + 0.5) * cell;
        const y = y0 + (hit.i + 0.5) * cell;
        ctx.strokeStyle = INK.attack;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x, y, cell * 0.9, 0, 2 * Math.PI);
        ctx.stroke();
      }
    },
    [batch, checked, hits, done],
  );

  if (!batch) {
    return (
      <div style={{ background: INK.background }}>
        <Working>Making {COUNT} device keys…</Working>
      </div>
    );
  }

  const current = PAIRS[Math.min(checked, PAIRS.length - 1)];
  const currentGcd = gcd(batch.moduli[current[0]], batch.moduli[current[1]]);

  return (
    <>
      <div className="space-y-3 p-4" style={{ background: INK.background }}>
        <EveSees>
          <div className="text-slate-300">
            {COUNT} public keys collected from devices, each a {BITS}-bit n with e = 65537, for example n<sub>1</sub> ={' '}
            <Num value={batch.moduli[0]} colour={INK.public} max={30} />. Factoring any one of them is the hard problem.
          </div>
        </EveSees>
        <canvas ref={canvasRef} className="h-[300px] w-full rounded-md" aria-label="Grid of all pairs of keys; a red cell shares a prime" />
        <div className="text-xs text-slate-300">
          {done ? (
            <>All {PAIRS.length} pairs checked.</>
          ) : (
            <>
              Checking keys {current[0] + 1} and {current[1] + 1}: gcd = <span className="font-mono">{formatBig(currentGcd, 20)}</span>
            </>
          )}
        </div>
        {first && (
          <div className="space-y-1 rounded-lg border p-3 text-xs" style={{ borderColor: INK.attack }}>
            <div className="font-semibold" style={{ color: INK.attack }}>
              Keys {first.i + 1} and {first.j + 1} share a prime: gcd(n<sub>{first.i + 1}</sub>, n<sub>{first.j + 1}</sub>) = p
            </div>
            <Line name="p =">
              <Num value={first.p} colour={INK.attack} max={50} />
            </Line>
            <Line name={<>n<sub>{first.i + 1}</sub> / p =</>}>
              <Num value={first.q1} colour={INK.attack} max={50} />
            </Line>
            <Line name={<>n<sub>{first.j + 1}</sub> / p =</>}>
              <Num value={first.q2} colour={INK.attack} max={50} />
            </Line>
            <Line name={<>so d<sub>{first.i + 1}</sub> =</>}>
              <Num value={broken?.d1 ?? null} colour={INK.attack} max={40} />
            </Line>
            <Line name={<>and d<sub>{first.j + 1}</sub> =</>}>
              <Num value={broken?.d2 ?? null} colour={INK.attack} max={40} />
            </Line>
          </div>
        )}
        {done && (
          <Reveal
            recovered={first ? `keys ${first.i + 1} and ${first.j + 1}, p = ${formatBig(first.p, 24)}` : '— no shared prime found'}
            truth={`keys ${batch.pair[0] + 1} and ${batch.pair[1] + 1}, p = ${formatBig(batch.sharedPrime, 24)}`}
            same={!!first && first.i === batch.pair[0] && first.j === batch.pair[1] && first.p === batch.sharedPrime}
          />
        )}
      </div>
      <DemoControls>
        <SimButtons
          running={running}
          onToggle={() => {
            if (!running && done) {
              setChecked(0);
              setClock(0);
            }
            setRunning((r) => !r);
          }}
          onStep={() => {
            setRunning(false);
            setChecked((c) => (c >= PAIRS.length ? 0 : c + 1));
          }}
          onReset={() => {
            setRunning(false);
            setChecked(0);
            setClock(0);
          }}
        >
          <ActionButton
            onClick={() => {
              setSeed(freshSeed());
              setChecked(0);
              setClock(0);
              setRunning(true);
            }}
          >
            New batch
          </ActionButton>
        </SimButtons>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${checked} of ${PAIRS.length}`} label="pairs checked (one gcd each)" tone="rose" />
          <DemoStat value={`${found.length}`} label="pairs sharing a prime" alarming={found.length > 0} />
          <DemoStat value={`${bitLength(batch.moduli[0])}`} label="bits in each n" />
          <DemoStat value={first ? '2 keys' : '—'} label="broken" tone={first ? 'rose' : undefined} />
        </div>
        <DemoCallout>
          A gcd of two {BITS}-bit numbers takes a few hundred division steps; factoring one of them takes vastly more. In 2012, two research teams independently
          found thousands of real RSA keys sharing a prime factor, from devices with poor randomness. With millions of keys, checking every pair one by one is too
          slow, but there are fast ways to take all the pairwise gcds at once.
        </DemoCallout>
        <TheFix>
          Generate keys only after the random generator has gathered enough unpredictable input (a real concern for devices that make keys on first boot), and use
          the operating system’s secure generator.
        </TheFix>
        <DemoNote>
          Each cell is one pair of keys (row and column numbers); emerald means gcd = 1, red a shared prime. The batch is made with a planted repeat so the attack
          has something to find; it is revealed only at the end, as a check.
        </DemoNote>
      </DemoControls>
    </>
  );
}
