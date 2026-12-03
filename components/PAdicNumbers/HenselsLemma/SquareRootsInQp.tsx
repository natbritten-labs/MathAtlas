'use client';

import React, { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { ActionButton } from '@/components/shared/DemoControls';

const PRIMES = [2, 3, 5, 7, 11, 13, 17, 19, 23];
const DEFAULT_A_VALUES = [2, 3, 5, 6, 7];

function isQuadraticResidue(a: number, p: number): boolean {
  // √a exists in Q_p iff v_p(a) is even and the unit part u = a/p^v is a square in Z_p
  let unit = a;
  let valuation = 0;
  while (unit % p === 0) {
    unit /= p;
    valuation++;
  }
  if (valuation % 2 === 1) return false;
  if (p === 2) {
    // A 2-adic unit has a square root in Z_2 iff it is ≡ 1 (mod 8)
    const umod8 = ((unit % 8) + 8) % 8;
    return umod8 === 1;
  }
  // For odd p, apply Euler's criterion to the unit part: u^((p-1)/2) ≡ 1 (mod p)
  const umodp = ((unit % p) + p) % p;
  let result = 1;
  let base = umodp;
  let exp = (p - 1) / 2;
  while (exp > 0) {
    if (exp % 2 === 1) result = (result * base) % p;
    exp = Math.floor(exp / 2);
    base = (base * base) % p;
  }
  return result === 1;
}

function findSquareRootModP(a: number, p: number): number | null {
  const amodp = ((a % p) + p) % p;
  if (amodp === 0) return 0;
  for (let x = 0; x < p; x++) {
    if ((x * x) % p === amodp) return x;
  }
  return null;
}

function modInverse(a: number, mod: number): number | null {
  a = ((a % mod) + mod) % mod;
  if (a === 0) return null;
  let [old_r, r] = [a, mod];
  let [old_s, s] = [1, 0];
  while (r !== 0) {
    const q = Math.floor(old_r / r);
    [old_r, r] = [r, old_r - q * r];
    [old_s, s] = [s, old_s - q * s];
  }
  if (old_r !== 1) return null;
  return ((old_s % mod) + mod) % mod;
}

interface LiftStep {
  level: number;
  modulus: number;
  root: number;
  verification: number;
}

function henselLiftSqrt(a: number, p: number, levels: number): LiftStep[] {
  const steps: LiftStep[] = [];
  const x0 = findSquareRootModP(a, p);
  if (x0 === null) return steps;

  let currentRoot = x0;
  let modulus = p;

  steps.push({
    level: 1,
    modulus,
    root: currentRoot,
    verification: ((currentRoot * currentRoot - a) % modulus + modulus) % modulus,
  });

  for (let n = 1; n < levels; n++) {
    const nextMod = modulus * p;
    // f(x) = x^2 - a, f'(x) = 2x
    const fVal = currentRoot * currentRoot - a;
    const fDeriv = 2 * currentRoot;
    const inv = modInverse(fDeriv % p, p);
    if (inv === null) break;

    // Hensel: x_{n+1} = x_n - f(x_n) * (f'(x_0))^{-1} mod p^{n+1}
    const fDivPower = Math.round(fVal / modulus);
    const d = (((-fDivPower * inv) % p) + p) % p;
    currentRoot = currentRoot + d * modulus;
    modulus = nextMod;

    steps.push({
      level: n + 1,
      modulus,
      root: ((currentRoot % modulus) + modulus) % modulus,
      verification: ((currentRoot * currentRoot - a) % modulus + modulus) % modulus,
    });
  }
  return steps;
}

interface SelectedCell {
  a: number;
  p: number;
}

export function SquareRootsInQp() {
  const [aValues, setAValues] = useState<number[]>(DEFAULT_A_VALUES);
  const [customA, setCustomA] = useState('');
  const [selectedCell, setSelectedCell] = useState<SelectedCell | null>(null);
  const [liftSteps, setLiftSteps] = useState<LiftStep[]>([]);

  const handleCellClick = (a: number, p: number) => {
    if (!isQuadraticResidue(a, p)) return;
    if (p === 2) {
      // Hensel lifting for p=2 requires special treatment; show the result
      setSelectedCell({ a, p });
      setLiftSteps([]);
      return;
    }
    setSelectedCell({ a, p });
    setLiftSteps(henselLiftSqrt(a, p, 6));
  };

  const handleAddA = () => {
    const val = parseInt(customA);
    if (!isNaN(val) && val >= 2 && val <= 100 && !aValues.includes(val)) {
      setAValues([...aValues, val]);
      setCustomA('');
    }
  };

  const handleReset = () => {
    setAValues(DEFAULT_A_VALUES);
    setCustomA('');
    setSelectedCell(null);
    setLiftSteps([]);
  };

  return (
    <div className="bg-card rounded-xl p-6 shadow-lg border border-border">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-foreground">
          Square Roots in Q<sub>p</sub>
        </h3>
        <button
          onClick={handleReset}
          className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
        >
          <RotateCcw className="w-4 h-4" />
          Reset
        </button>
      </div>

      <p className="text-sm text-foreground/80 mb-4">
        Which primes p allow {'\u221A'}a to exist in Q<sub>p</sub>? If a is a quadratic residue
        mod p (and p is odd), Hensel&apos;s Lemma guarantees {'\u221A'}a exists in Z<sub>p</sub>.
        Click a green cell to see the square root digits via Hensel lifting.
      </p>

      {/* Custom a input */}
      <div className="flex items-end gap-2 mb-4">
        <div>
          <label className="block text-xs font-medium text-muted-foreground mb-1">
            Add custom a
          </label>
          <input
            type="number"
            value={customA}
            onChange={(e) => setCustomA(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleAddA()}
            placeholder="e.g. 10"
            className="w-24 px-3 py-2 text-sm rounded-lg border border-border bg-white dark:bg-gray-700 text-foreground focus:ring-2 focus:ring-amber-400 focus:border-amber-400 outline-none"
          />
        </div>
        <ActionButton primary size="default" onClick={handleAddA}>
          Add
        </ActionButton>
      </div>

      {/* QR Grid */}
      <div className="overflow-x-auto mb-6">
        <table className="border-collapse">
          <thead>
            <tr>
              <th className="px-3 py-2 text-xs font-medium text-muted-foreground text-left">
                a \ p
              </th>
              {PRIMES.map((p) => (
                <th
                  key={p}
                  className="px-3 py-2 text-sm font-mono font-semibold text-foreground/80 text-center"
                >
                  {p}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {aValues.map((a) => (
              <tr key={a}>
                <td className="px-3 py-2 text-sm font-mono font-semibold text-foreground/80">
                  {a}
                </td>
                {PRIMES.map((p) => {
                  const isQR = isQuadraticResidue(a, p);
                  const isSelected =
                    selectedCell !== null && selectedCell.a === a && selectedCell.p === p;
                  return (
                    <td key={p} className="px-1 py-1">
                      <button
                        onClick={() => handleCellClick(a, p)}
                        disabled={!isQR}
                        className={`w-12 h-10 rounded-lg text-xs font-semibold transition-all ${
                          isSelected
                            ? 'ring-2 ring-amber-500 ring-offset-1 dark:ring-offset-gray-800'
                            : ''
                        } ${
                          isQR
                            ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 hover:bg-green-200 dark:hover:bg-green-900/50 cursor-pointer'
                            : 'bg-red-100 dark:bg-red-900/30 text-red-500 dark:text-red-400 cursor-not-allowed'
                        }`}
                      >
                        {isQR ? 'QR' : '\u2717'}
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Legend */}
      <div className="flex gap-4 mb-4 text-xs text-muted-foreground">
        <span className="flex items-center gap-1">
          <span className="w-4 h-4 rounded bg-green-100 dark:bg-green-900/30 inline-block" />
          Quadratic residue -- {'\u221A'}a exists in Q<sub>p</sub>
        </span>
        <span className="flex items-center gap-1">
          <span className="w-4 h-4 rounded bg-red-100 dark:bg-red-900/30 inline-block" />
          Non-residue -- {'\u221A'}a does not exist in Q<sub>p</sub>
        </span>
      </div>

      {/* Lifting details */}
      {selectedCell && (
        <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4">
          <p className="text-sm font-medium text-foreground/80 mb-3">
            Computing {'\u221A'}{selectedCell.a} in Z<sub>{selectedCell.p}</sub> via Hensel
            lifting:
          </p>
          {selectedCell.p === 2 ? (
            <p className="text-sm text-muted-foreground">
              For p = 2, standard Hensel lifting fails because f&apos;(x) = 2x {'\u2261'} 0 (mod 2),
              so a modified version is needed. The key criterion: {'\u221A'}a exists in
              Z<sub>2</sub> exactly when the power of 2 dividing a is even and the odd part
              of a is {'\u2261'} 1 (mod 8).
            </p>
          ) : liftSteps.length > 0 ? (
            <div className="space-y-2">
              {liftSteps.map((step) => (
                <div
                  key={step.level}
                  className="flex items-center gap-3 flex-wrap text-sm font-mono"
                >
                  <span className="text-muted-foreground w-24 flex-shrink-0">
                    mod {selectedCell.p}<sup>{step.level}</sup> = {step.modulus}:
                  </span>
                  <span className="text-module font-bold">
                    x = {step.root}
                  </span>
                  <span
                    className={`text-xs px-2 py-0.5 rounded-full ${
                      step.verification === 0
                        ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400'
                        : 'bg-primary/10 text-module'
                    }`}
                  >
                    x{'\u00B2'} - {selectedCell.a} {'\u2261'} {step.verification} (mod{' '}
                    {step.modulus})
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              No root found to lift.
            </p>
          )}
        </div>
      )}

      {/* Insight */}
      <div className="mt-4 bg-primary/10 rounded-lg p-4">
        <p className="text-sm text-foreground/80">
          <strong>Connection to Hensel:</strong> For odd primes p, if a is a quadratic residue
          mod p, then f(x) = x{'\u00B2'} - a has a root x<sub>0</sub> mod p with
          f&apos;(x<sub>0</sub>) = 2x<sub>0</sub> {'\u2262'} 0 (mod p). Hensel&apos;s Lemma then
          lifts this root to a unique square root in Z<sub>p</sub>. For p = 2, the derivative
          2x is always {'\u2261'} 0, so we need a stronger condition: a {'\u2261'} 1 (mod 8).
        </p>
      </div>
    </div>
  );
}
