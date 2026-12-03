'use client';

import { useState, useMemo } from 'react';
import { chineseRemainder } from '@/lib/number-theory/modular';
import type { Congruence } from '@/lib/number-theory/types';
import { ActionButton } from '@/components/shared/DemoControls';

export function ChineseRemainderDemo() {
  const [congruences, setCongruences] = useState<Congruence[]>([
    { residue: 2, modulus: 3 },
    { residue: 3, modulus: 5 },
  ]);

  const updateCongruence = (idx: number, field: keyof Congruence, value: number) => {
    setCongruences((prev) =>
      prev.map((c, i) => (i === idx ? { ...c, [field]: value } : c))
    );
  };

  const addCongruence = () => {
    setCongruences((prev) => [...prev, { residue: 0, modulus: 7 }]);
  };

  const removeCongruence = (idx: number) => {
    if (congruences.length <= 1) return;
    setCongruences((prev) => prev.filter((_, i) => i !== idx));
  };

  const result = useMemo(() => {
    const valid = congruences.filter((c) => c.modulus >= 2);
    if (valid.length === 0) return null;
    return chineseRemainder(valid);
  }, [congruences]);

  const numberLineMax = useMemo(() => {
    if (!result) return 60;
    return Math.max(60, result.modulus * 2);
  }, [result]);

  const solutions = useMemo(() => {
    if (!result) return [];
    const sols: number[] = [];
    for (let x = result.solution; x <= numberLineMax; x += result.modulus) {
      sols.push(x);
    }
    return sols;
  }, [result, numberLineMax]);

  const solutionSet = useMemo(() => new Set(solutions), [solutions]);

  return (
    <div className="rounded-xl bg-white p-6 shadow-md dark:bg-gray-800 space-y-4">
      <h3 className="text-lg font-semibold text-foreground">
        Chinese Remainder Theorem
      </h3>

      <div className="space-y-2">
        {congruences.map((c, idx) => (
          <div key={idx} className="flex items-center gap-2 text-sm">
            <span className="text-muted-foreground font-mono">x ≡</span>
            <input
              type="number" min={0} max={c.modulus - 1} value={c.residue}
              onChange={(e) => updateCongruence(idx, 'residue', Math.max(0, Number(e.target.value)))}
              className="w-16 rounded border border-gray-300 px-2 py-1 text-center font-mono dark:border-gray-600 dark:bg-gray-700 dark:text-gray-100"
            />
            <span className="text-muted-foreground font-mono">(mod</span>
            <input
              type="number" min={2} max={100} value={c.modulus}
              onChange={(e) => updateCongruence(idx, 'modulus', Math.max(2, Number(e.target.value)))}
              className="w-16 rounded border border-gray-300 px-2 py-1 text-center font-mono dark:border-gray-600 dark:bg-gray-700 dark:text-gray-100"
            />
            <span className="text-muted-foreground font-mono">)</span>
            <ActionButton
              onClick={() => removeCongruence(idx)}
              disabled={congruences.length <= 1}
              className="ml-1"
            >
              Remove
            </ActionButton>
          </div>
        ))}
      </div>

      <ActionButton onClick={addCongruence} size="default">
        + Add Congruence
      </ActionButton>

      <div className={
        'rounded px-3 py-2 text-sm font-semibold ' +
        (result
          ? 'bg-amber-50 text-amber-800 dark:bg-amber-900/20 dark:text-amber-300'
          : 'bg-red-50 text-red-700 dark:bg-red-900/20 dark:text-red-300')
      }>
        {result
          ? `x ≡ ${result.solution} (mod ${result.modulus})`
          : 'This solver requires pairwise coprime moduli'}
      </div>

      <div className="space-y-1">
        <p className="text-xs font-medium text-muted-foreground">
          Number line (0–{numberLineMax}):
        </p>
        <div className="overflow-x-auto rounded border border-gray-200 p-2 dark:border-gray-700">
          <div className="flex flex-wrap gap-[3px]">
            {Array.from({ length: numberLineMax + 1 }, (_, i) => {
              const isSolution = solutionSet.has(i);
              return (
                <div key={i}
                  className={'flex h-6 w-6 items-center justify-center rounded text-[9px] font-mono ' +
                    (isSolution
                      ? 'bg-amber-400 text-amber-900 font-bold ring-1 ring-amber-500'
                      : 'bg-gray-100 text-gray-500 dark:bg-gray-700 dark:text-gray-400')
                  }
                  title={isSolution ? `x = ${i}` : String(i)}>
                  {i}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {result && solutions.length > 0 && (
        <p className="text-xs text-muted-foreground">
          Solutions in range: {solutions.join(', ')}. The pattern repeats every{' '}
          <strong>{result.modulus}</strong> integers.
        </p>
      )}

      <p className="text-xs text-muted-foreground">
        The CRT guarantees a unique solution modulo the product of pairwise coprime moduli.
        Highlighted cells on the number line show all solutions in the displayed range.
      </p>
    </div>
  );
}
