'use client';

import React, { useMemo, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
} from '@/components/shared/DemoControls';
import { factorize, gcd, primesUpTo } from '@/lib/langlands/arith';
import { formatBig, heckeProductTerms, tauFromPrimes } from '@/lib/langlands/hecke';
import { INK, label, pointerPos, useCanvas } from '../shared/canvas';
import { EMERALD, ROSE, SKY, TAU_MAX, formatFactorisation, sup, useTau } from './useTau';

/**
 * Ramanujan's observation. Top: a 60 × 60 grid of pairs (m, n), each cell
 * coloured by whether τ(m)τ(n) really equals τ(mn), with the selected pair
 * worked out beside it. Bottom: any τ(n) rebuilt from the τ(p) alone and
 * compared with the coefficient read off the product.
 */

const GRID = 60;
const CANVAS_HEIGHT = 380;
const PAD = { left: 30, top: 12, right: 10, bottom: 26 };
const PRESETS = [1024, 2520, 691, 3599, 3600];

function gridBox(width: number, height: number) {
  const size = Math.max(60, Math.min(width - PAD.left - PAD.right, height - PAD.top - PAD.bottom));
  const left = PAD.left + (width - PAD.left - PAD.right - size) / 2;
  return { left, top: PAD.top, size, cell: size / GRID };
}

function Tau({ of }: { of: React.ReactNode }) {
  return <span className="whitespace-nowrap">τ({of})</span>;
}

export function TauMultiplies() {
  const { tau, progress } = useTau();
  const [m, setM] = useState(2);
  const [n, setN] = useState(3);
  const [target, setTarget] = useState(360);

  // which cells obey τ(m)τ(n) = τ(mn): decided by comparing the numbers, not by gcd
  const agree = useMemo(() => {
    if (!tau) return null;
    const cells = new Uint8Array((GRID + 1) * (GRID + 1));
    let green = 0;
    let coprime = 0;
    let consistent = 0;
    for (let i = 1; i <= GRID; i++) {
      for (let j = 1; j <= GRID; j++) {
        const same = tau[i] * tau[j] === tau[i * j];
        cells[i * (GRID + 1) + j] = same ? 1 : 0;
        const cop = gcd(i, j) === 1;
        if (same) green++;
        if (cop) coprime++;
        if (same === cop) consistent++;
      }
    }
    return { cells, green, coprime, consistent };
  }, [tau]);

  const canvasRef = useCanvas(
    (ctx, width, height) => {
      const box = gridBox(width, height);
      if (!agree) {
        label(
          ctx,
          `Multiplying out q ∏ (1 − qⁿ)²⁴ … ${Math.round(progress * 100)}%`,
          width / 2,
          height / 2,
          INK.dim,
          'center',
        );
        return;
      }
      const gap = box.cell > 5 ? 0.6 : 0.3;
      for (let i = 1; i <= GRID; i++) {
        for (let j = 1; j <= GRID; j++) {
          const same = agree.cells[i * (GRID + 1) + j] === 1;
          const onCross = i === m || j === n;
          ctx.fillStyle = same
            ? onCross
              ? INK.match
              : 'rgba(52, 211, 153, 0.62)'
            : onCross
              ? INK.bad
              : 'rgba(251, 113, 133, 0.5)';
          // m runs left to right, n bottom to top
          const x = box.left + (i - 1) * box.cell;
          const y = box.top + box.size - j * box.cell;
          ctx.fillRect(x + gap / 2, y + gap / 2, box.cell - gap, box.cell - gap);
        }
      }
      // the selected cell
      const sx = box.left + (m - 1) * box.cell;
      const sy = box.top + box.size - n * box.cell;
      ctx.strokeStyle = INK.truth;
      ctx.lineWidth = 2;
      ctx.strokeRect(sx - 1.5, sy - 1.5, box.cell + 3, box.cell + 3);
      // axes
      for (const t of [1, 10, 20, 30, 40, 50, 60]) {
        label(ctx, String(t), box.left + (t - 0.5) * box.cell, box.top + box.size + 9, INK.dim, 'center');
        label(ctx, String(t), box.left - 5, box.top + box.size - (t - 0.5) * box.cell, INK.dim, 'right');
      }
      label(ctx, 'm →', box.left + box.size - 2, box.top + box.size + 20, INK.text, 'right');
      label(ctx, 'n', box.left - 20, box.top + 6, INK.text, 'center');
    },
    [agree, m, n, progress],
  );

  const pick = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px, py] = pointerPos(e);
    const box = gridBox(e.currentTarget.clientWidth, e.currentTarget.clientHeight);
    const i = Math.floor((px - box.left) / box.cell) + 1;
    const j = Math.floor((box.top + box.size - py) / box.cell) + 1;
    setM(Math.max(1, Math.min(GRID, i)));
    setN(Math.max(1, Math.min(GRID, j)));
  };

  const g = gcd(m, n);
  const product = tau ? tau[m] * tau[n] : null;
  const direct = tau ? tau[m * n] : null;
  const same = product !== null && product === direct;
  const terms = tau ? heckeProductTerms(m, n, tau) : [];
  const termSum = terms.reduce((acc, t) => acc + t.value, BigInt(0));

  const factors = factorize(target);
  const rebuilt = tau ? tauFromPrimes(target, (p) => tau[p]) : null;
  const rebuiltMatches = rebuilt !== null && tau !== null && rebuilt.value === tau[target];
  const primeCount = useMemo(() => primesUpTo(TAU_MAX).length, []);

  return (
    <DemoFrame>
      <div className="grid md:grid-cols-[minmax(0,430px)_minmax(0,1fr)]">
        <canvas
          ref={canvasRef}
          className="block w-full cursor-crosshair touch-none"
          style={{ height: CANVAS_HEIGHT }}
          aria-label="Grid of pairs m and n from 1 to 60, green where tau of m times tau of n equals tau of m n and rose where it does not"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            pick(e);
          }}
          onPointerMove={(e) => {
            if (e.buttons > 0) pick(e);
          }}
        />
        <div className="space-y-3 border-t p-4 text-sm md:border-l md:border-t-0">
          <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            The pair m = {m}, n = {n}
          </div>
          {tau && product !== null && direct !== null ? (
            <>
              <div className="space-y-1 font-mono text-xs tabular-nums sm:text-sm">
                <div>
                  <Tau of={m} /> = <span className={SKY}>{formatBig(tau[m])}</span>
                </div>
                <div>
                  <Tau of={n} /> = <span className={SKY}>{formatBig(tau[n])}</span>
                </div>
                <div className="border-t pt-1">
                  <Tau of={m} /> × <Tau of={n} /> ={' '}
                  <span className={same ? EMERALD : ROSE}>{formatBig(product)}</span>
                </div>
                <div>
                  <Tau of={m * n} /> = <span className={same ? EMERALD : ROSE}>{formatBig(direct)}</span>
                </div>
              </div>
              <DemoCallout tone={same ? 'emerald' : 'rose'}>
                {same ? (
                  <>
                    <strong>They agree.</strong> {m} and {n} share no factor{m === 1 || n === 1 ? ' (1 shares a factor with nothing)' : ''}, and the
                    coefficient of q<sup>{m * n}</sup> is the product of the coefficients of q<sup>{m}</sup> and q
                    <sup>{n}</sup>.
                  </>
                ) : (
                  <>
                    <strong>They differ.</strong> {m} and {n} share the factor {g}, and the plain product rule fails.
                    The corrected rule adds one term for each common divisor d.
                  </>
                )}
              </DemoCallout>
              {!same && (
                <div className="space-y-1.5 text-xs">
                  <div className="text-muted-foreground">
                    <Tau of="m" />
                    <Tau of="n" /> = the sum of d<sup>11</sup> τ(mn/d²) over the common divisors d of m and n:
                  </div>
                  <div className="overflow-x-auto">
                    <div className="space-y-0.5 whitespace-nowrap font-mono tabular-nums">
                      {terms.map((t) => (
                        <div key={t.d}>
                          d = {t.d}: {t.d === 1 ? '' : <>{t.d}<sup>11</sup> × </>}
                          <Tau of={t.index} /> = <span className={SKY}>{formatBig(t.value)}</span>
                        </div>
                      ))}
                      <div className="border-t pt-0.5">
                        sum = <span className={termSum === product ? EMERALD : ROSE}>{formatBig(termSum)}</span>{' '}
                        {termSum === product ? '=' : '≠'} <Tau of={m} /> × <Tau of={n} />
                      </div>
                    </div>
                  </div>
                  {m === n && factorize(m).length === 1 && factorize(m)[0][1] === 1 && (
                    <div className="text-muted-foreground">
                      For a prime this is Ramanujan’s second rule: τ({m}²) = τ({m})² − {m}
                      <sup>11</sup>.
                    </div>
                  )}
                </div>
              )}
            </>
          ) : (
            <div className="text-muted-foreground">Computing the coefficients…</div>
          )}
        </div>
      </div>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="m" value={m} min={1} max={GRID} onValueChange={setM} />
          <LabeledSlider label="n" value={n} min={1} max={GRID} onValueChange={setN} />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat
            value={agree ? agree.green.toLocaleString('en-US') : '—'}
            label="green cells: pairs where τ(m)τ(n) = τ(mn)"
            tone="emerald"
          />
          <DemoStat
            value={agree ? agree.coprime.toLocaleString('en-US') : '—'}
            label="pairs with no common factor"
            tone="amber"
          />
          <DemoStat
            value={agree ? `${agree.consistent.toLocaleString('en-US')} / ${(GRID * GRID).toLocaleString('en-US')}` : '—'}
            label="cells where the two patterns coincide"
            tone="emerald"
          />
        </div>

        <div className="space-y-3 border-t pt-4">
          <div className="text-sm font-semibold">Build any τ(n) from the primes alone</div>
          <LabeledSlider label="n" value={target} min={1} max={TAU_MAX} onValueChange={setTarget} />
          <div className="flex flex-wrap gap-2">
            <ActionButton onClick={() => setTarget(Math.max(1, target - 1))} aria-label="Previous n">
              n − 1
            </ActionButton>
            <ActionButton onClick={() => setTarget(Math.min(TAU_MAX, target + 1))} aria-label="Next n">
              n + 1
            </ActionButton>
            {PRESETS.map((v) => (
              <ActionButton key={v} onClick={() => setTarget(v)}>
                {v.toLocaleString('en-US')}
              </ActionButton>
            ))}
          </div>
          {rebuilt && tau ? (
            <div className="overflow-x-auto rounded-lg border p-3">
              <div className="space-y-2 whitespace-nowrap font-mono text-xs tabular-nums">
                <div>
                  <span className="text-muted-foreground">1. factorise:</span> {target} = {formatFactorisation(factors)}
                </div>
                {rebuilt.chains.length === 0 && (
                  <div>
                    <span className="text-muted-foreground">2. nothing to multiply:</span> τ(1) = 1
                  </div>
                )}
                {rebuilt.chains.map((chain) => (
                  <div key={chain.p} className="space-y-0.5">
                    <div>
                      <span className="text-muted-foreground">2. the prime {chain.p}:</span> τ({chain.p}) ={' '}
                      <span className={SKY}>{formatBig(chain.values[1])}</span>
                    </div>
                    {chain.values.slice(2).map((v, i) => {
                      const r = i + 2;
                      return (
                        <div key={r} className="pl-4">
                          τ({chain.p}
                          {sup(r)}) = τ({chain.p}) × τ({chain.p}
                          {r - 1 === 1 ? '' : sup(r - 1)}) − {chain.p}
                          <sup>11</sup> × τ({r - 2 === 0 ? '1' : `${chain.p}${r - 2 === 1 ? '' : sup(r - 2)}`}) ={' '}
                          <span className={SKY}>{formatBig(v)}</span>
                        </div>
                      );
                    })}
                  </div>
                ))}
                {rebuilt.chains.length > 1 && (
                  <div>
                    <span className="text-muted-foreground">3. multiply:</span>{' '}
                    {rebuilt.chains.map((c) => `(${formatBig(c.values[c.r])})`).join(' × ')}
                  </div>
                )}
                <div className="border-t pt-2">
                  built from primes: <span className={rebuiltMatches ? EMERALD : ROSE}>{formatBig(rebuilt.value)}</span>
                </div>
                <div>
                  coefficient of q<sup>{target}</sup> in the product:{' '}
                  <span className={rebuiltMatches ? EMERALD : ROSE}>{formatBig(tau[target])}</span>{' '}
                  <span className={`font-bold ${rebuiltMatches ? EMERALD : ROSE}`}>{rebuiltMatches ? '✓ equal' : '≠'}</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="text-sm text-muted-foreground">Computing the coefficients…</div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <DemoStat value={rebuilt ? rebuilt.chains.length : '—'} label={`values τ(p) used to build τ(${target})`} tone="cyan" />
            <DemoStat
              value={`${primeCount} → ${TAU_MAX.toLocaleString('en-US')}`}
              label={`the τ(p) at the ${primeCount} primes below ${TAU_MAX.toLocaleString('en-US')} fix all ${TAU_MAX.toLocaleString('en-US')} coefficients`}
              tone="cyan"
            />
          </div>
        </div>
        <DemoNote>
          Every τ here is a coefficient of q ∏ (1 − qⁿ)²⁴, multiplied out in exact whole numbers up to q
          <sup>{TAU_MAX}</sup>. A cell is green when the two numbers τ(m)τ(n) and τ(mn) are equal and rose when they
          are not; nothing in the colouring looks at common factors. In the lower panel the recursion for powers of a
          prime p is τ(p<sup>r+1</sup>) = τ(p)τ(p<sup>r</sup>) − p<sup>11</sup>τ(p<sup>r−1</sup>).
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
