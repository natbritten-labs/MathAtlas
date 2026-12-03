'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { ActionButton } from '@/components/shared/DemoControls';

const A_LABELS = ['a', 'b', 'c'];
const B_LABELS = ['♠', '♥', '♦'];

/** m(i, j) = (i + j) mod 3 — the cyclic group ℤ₃ */
const PRESET_TABLE: number[][] = [
  [0, 1, 2],
  [1, 2, 0],
  [2, 0, 1],
];

/** Preset equivalence e : A ≃ B, namely a ↦ ♥, b ↦ ♦, c ↦ ♠ */
const PRESET_E = [1, 2, 0];

const CELL_MS = 950;

/**
 * The "isomorphic = equal" payoff, made concrete. The left type {a, b, c}
 * carries an editable multiplication table (preset: the cyclic group ℤ₃);
 * the right type {♠, ♥, ♦} starts bare. Choose an equivalence e and press
 * transport: the right table fills in cell by cell, each entry computed as
 * e(m(e⁻¹(x), e⁻¹(y))) — send over, multiply, bring back — with the formula
 * shown live for the highlighted cell.
 */
export function StructureTransport({ className = '' }: { className?: string }) {
  const [table, setTable] = useState<number[][]>(() => PRESET_TABLE.map((r) => [...r]));
  const [eMap, setEMap] = useState<number[]>([...PRESET_E]);
  /** null = idle; 0..8 = filling that cell (row-major); 9 = done */
  const [step, setStep] = useState<number | null>(null);

  const animating = step !== null && step < 9;
  const done = step === 9;

  useEffect(() => {
    if (step === null || step >= 9) return;
    const id = setTimeout(() => setStep((s) => (s === null ? null : s + 1)), CELL_MS);
    return () => clearTimeout(id);
  }, [step]);

  /** einv[j] = the element of A that e sends to the j-th element of B */
  const einv = useMemo(() => {
    const inv = [0, 0, 0];
    eMap.forEach((b, a) => {
      inv[b] = a;
    });
    return inv;
  }, [eMap]);

  const associative = useMemo(() => {
    for (let x = 0; x < 3; x++)
      for (let y = 0; y < 3; y++)
        for (let z = 0; z < 3; z++)
          if (table[x][table[y][z]] !== table[table[x][y]][z]) return false;
    return true;
  }, [table]);

  const cycleCell = (i: number, j: number) => {
    if (animating) return;
    setStep(null);
    setTable((prev) => {
      const next = prev.map((r) => [...r]);
      next[i][j] = (next[i][j] + 1) % 3;
      return next;
    });
  };

  /** Cycle e(a) to the next glyph, swapping with whoever held it — always a bijection */
  const cycleE = (a: number) => {
    if (animating) return;
    setStep(null);
    setEMap((prev) => {
      const next = [...prev];
      const target = (next[a] + 1) % 3;
      const holder = next.indexOf(target);
      next[holder] = next[a];
      next[a] = target;
      return next;
    });
  };

  const resetPreset = () => {
    if (animating) return;
    setTable(PRESET_TABLE.map((r) => [...r]));
    setEMap([...PRESET_E]);
    setStep(null);
  };

  const isPresetZ3 = table.every((row, i) => row.every((v, j) => v === PRESET_TABLE[i][j]));

  /** Value of the transported table at right-cell (i, j) */
  const transported = (i: number, j: number) => eMap[table[einv[i]][einv[j]]];

  const highlightCell = animating ? step : null;

  const formulaFor = (k: number) => {
    const i = Math.floor(k / 3);
    const j = k % 3;
    const ai = einv[i];
    const aj = einv[j];
    const prod = table[ai][aj];
    return (
      <span className="font-mono text-module">
        m′({B_LABELS[i]}, {B_LABELS[j]}) = e(m(e⁻¹({B_LABELS[i]}), e⁻¹({B_LABELS[j]}))) = e(m(
        {A_LABELS[ai]}, {A_LABELS[aj]})) = e({A_LABELS[prod]}) = {B_LABELS[eMap[prod]]}
      </span>
    );
  };

  const cellBase =
    'w-11 h-11 sm:w-12 sm:h-12 flex items-center justify-center text-base font-mono border border-border';

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Controls */}
      <div className="flex flex-wrap gap-2 items-center">
        <div className="flex items-center gap-1.5 text-xs text-foreground/80">
          <span className="font-mono">e :</span>
          {A_LABELS.map((a, i) => (
            <ActionButton
              onClick={() => cycleE(i)}
              key={a}
              disabled={animating}
              title="Click to rewire (always a bijection)"
              className="font-mono"
            >
              {a} ↦ {B_LABELS[eMap[i]]}
            </ActionButton>
          ))}
        </div>
        <ActionButton primary onClick={() => setStep(0)} disabled={animating} className="font-bold">
          Transport the structure
        </ActionButton>
        <ActionButton onClick={resetPreset} disabled={animating} className="ml-auto">
          Reset to ℤ₃ preset
        </ActionButton>
      </div>

      {/* The two tables, joined by ua(e) */}
      <div className="flex flex-col sm:flex-row items-center justify-center gap-4 sm:gap-6">
        {/* Left: (A, m) */}
        <div className="text-center">
          <div className="text-xs font-semibold text-module mb-2">
            (A, m) — the type {'{'}a, b, c{'}'}
            {isPresetZ3 && <span className="text-muted-foreground font-normal"> (the cyclic group ℤ₃)</span>}
          </div>
          <div className="inline-block rounded-lg overflow-hidden border border-border">
            <div className="flex">
              <div className={`${cellBase} bg-secondary text-module`}>m</div>
              {A_LABELS.map((l) => (
                <div key={l} className={`${cellBase} bg-secondary text-foreground/80`}>
                  {l}
                </div>
              ))}
            </div>
            {A_LABELS.map((rowL, i) => (
              <div key={rowL} className="flex">
                <div className={`${cellBase} bg-secondary text-foreground/80`}>{rowL}</div>
                {A_LABELS.map((_, j) => (
                  <button
                    key={j}
                    type="button"
                    onClick={() => cycleCell(i, j)}
                    disabled={animating}
                    className={`${cellBase} bg-card text-foreground hover:bg-violet-50 dark:hover:bg-violet-950/50 disabled:hover:bg-white dark:disabled:hover:bg-gray-900 transition-colors`}
                  >
                    {A_LABELS[table[i][j]]}
                  </button>
                ))}
              </div>
            ))}
          </div>
          <div className="mt-2 text-[10px] text-muted-foreground">click a cell to change m</div>
        </div>

        {/* Bridge */}
        <div className="flex sm:flex-col items-center gap-1 text-violet-500 dark:text-violet-400">
          <span className="font-mono text-xs">ua(e)</span>
          <span className="text-2xl leading-none rotate-90 sm:rotate-0">⟶</span>
          <span className="text-[10px] text-muted-foreground">transport</span>
        </div>

        {/* Right: (B, m′) */}
        <div className="text-center">
          <div className="text-xs font-semibold text-module mb-2">
            (B, m′) — the type {'{'}♠, ♥, ♦{'}'}
          </div>
          <div className="inline-block rounded-lg overflow-hidden border border-border">
            <div className="flex">
              <div className={`${cellBase} bg-secondary text-module`}>m′</div>
              {B_LABELS.map((l) => (
                <div key={l} className={`${cellBase} bg-secondary text-foreground/80`}>
                  {l}
                </div>
              ))}
            </div>
            {B_LABELS.map((rowL, i) => (
              <div key={rowL} className="flex">
                <div className={`${cellBase} bg-secondary text-foreground/80`}>{rowL}</div>
                {B_LABELS.map((_, j) => {
                  const k = i * 3 + j;
                  const filled = step !== null && step >= k;
                  const lit = highlightCell === k;
                  return (
                    <div
                      key={j}
                      className={`${cellBase} transition-colors duration-300 ${
                        lit
                          ? 'bg-primary text-primary-foreground'
                          : filled
                            ? 'bg-primary/10 text-foreground'
                            : 'bg-card text-gray-300 dark:text-gray-600'
                      }`}
                    >
                      {filled ? B_LABELS[transported(i, j)] : '·'}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
          <div className="mt-2 text-[10px] text-muted-foreground">
            {done ? 'the structure has arrived' : 'waiting for the structure'}
          </div>
        </div>
      </div>

      {/* Formula / status panel */}
      <div className="bg-muted/50 rounded-md p-4 min-h-[64px]">
        {step === null ? (
          <p className="text-xs text-muted-foreground">
            The left type has a multiplication; the right type has only three glyphs. Rewire e if
            you like (each click swaps two images, so e stays a bijection), edit m by clicking its
            cells, then press <strong>transport the structure</strong> and watch m′ get computed
            one cell at a time.
          </p>
        ) : animating ? (
          <p className="text-xs">
            {formulaFor(step)}
            <span className="block mt-1.5 text-muted-foreground">
              Send it over with e⁻¹, multiply back home with m, bring the answer across with e.
            </span>
          </p>
        ) : (
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-module">
              An equality of structured types IS an isomorphism.
            </p>
            <p className="text-xs text-foreground/80">
              Transporting along ua(e) produced exactly the table a mathematician would write by
              hand: m′(x, y) = e(m(e⁻¹(x), e⁻¹(y))). Every theorem about (A, m) now transfers to
              (B, m′) for free —{' '}
              {associative
                ? 'm is associative, so m′ is automatically associative too: the proof rode along the path without anyone re-checking a single case.'
                : 'and honestly: your edited m is not associative, so neither is m′. Transport copies the structure exactly as it is, flaws included.'}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
