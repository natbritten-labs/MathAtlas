'use client';

import { useState, useMemo } from 'react';
import { modMul, modAdd, isUnit } from '@/lib/number-theory/modular';
import { RangeInput } from '@/components/shared/DemoControls';

type HighlightMode = 'all' | 'units' | 'zero-divisors';

export function ModularMultiplicationTable() {
  const [modulus, setModulus] = useState(7);
  const [operation, setOperation] = useState<'add' | 'mul'>('mul');
  const [highlightMode, setHighlightMode] = useState<HighlightMode>('all');

  const elements = useMemo(
    () => Array.from({ length: modulus }, (_, i) => i),
    [modulus]
  );

  const unitSet = useMemo(
    () => new Set(elements.filter((e) => e > 0 && isUnit(e, modulus))),
    [elements, modulus]
  );

  const zeroDivisors = useMemo(
    () => new Set(elements.filter((e) => e > 0 && !isUnit(e, modulus))),
    [elements, modulus]
  );

  const cellValue = (r: number, c: number) =>
    operation === 'mul' ? modMul(r, c, modulus) : modAdd(r, c, modulus);

  const cellHue = (value: number) => (value / modulus) * 360;

  const rowColElements = useMemo(() => {
    if (highlightMode === 'all') return elements;
    if (highlightMode === 'units') return elements.filter((e) => unitSet.has(e));
    return elements.filter((e) => zeroDivisors.has(e) || e === 0);
  }, [elements, highlightMode, unitSet, zeroDivisors]);

  return (
    <div className="rounded-xl bg-white p-6 shadow-md dark:bg-gray-800 space-y-4">
      <h3 className="text-lg font-semibold text-foreground">
        Modular {operation === 'mul' ? 'Multiplication' : 'Addition'} Table
      </h3>

      <label className="flex items-center gap-3 text-sm text-muted-foreground">
        <span className="w-32 font-medium">Modulus n = {modulus}</span>
        <RangeInput
          min={2}
          max={20}
          value={modulus}
          onChange={(e) => setModulus(Number(e.target.value))}
          className="flex-1"
        />
      </label>

      <div className="flex flex-wrap gap-2">
        {(['add', 'mul'] as const).map((op) => (
          <button key={op} onClick={() => setOperation(op)}
            className={'rounded px-3 py-1.5 text-sm font-medium transition ' + (
              operation === op
                ? 'bg-primary text-primary-foreground'
                : 'bg-gray-200 text-gray-700 hover:bg-gray-300 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600'
            )}>
            {op === 'add' ? 'Addition' : 'Multiplication'}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        {([['all', 'All'], ['units', 'Units'], ['zero-divisors', 'Zero Divisors']] as const).map(
          ([m, label]) => (
            <button key={m} onClick={() => setHighlightMode(m as HighlightMode)}
              className={'rounded px-2.5 py-1 text-xs font-medium transition ' + (
                highlightMode === m
                  ? 'bg-blue-500 text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-400 dark:hover:bg-gray-600'
              )}>
              {label}
            </button>
          )
        )}
      </div>

      <div className="overflow-x-auto rounded border border-border">
        <table className="border-collapse text-xs">
          <thead>
            <tr>
              <th className="border border-gray-200 bg-gray-100 px-2 py-1 font-mono dark:border-gray-600 dark:bg-gray-700 dark:text-gray-300">
                {operation === 'mul' ? '×' : '+'}
              </th>
              {rowColElements.map((c) => (
                <th key={c}
                  className="border border-gray-200 bg-gray-100 px-2 py-1 font-mono dark:border-gray-600 dark:bg-gray-700 dark:text-gray-300">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rowColElements.map((r) => (
              <tr key={r}>
                <td className="border border-gray-200 bg-gray-100 px-2 py-1 font-mono font-semibold dark:border-gray-600 dark:bg-gray-700 dark:text-gray-300">
                  {r}
                </td>
                {rowColElements.map((c) => {
                  const val = cellValue(r, c);
                  const hue = cellHue(val);
                  return (
                    <td key={c}
                      className="border border-gray-200 px-2 py-1 font-mono text-center text-white dark:border-gray-600"
                      style={{ backgroundColor: `hsl(${hue}, 70%, 50%)` }}>
                      {val}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap gap-4 text-xs text-muted-foreground">
        <span>
          <strong>Units</strong> (invertible): {[...unitSet].join(', ') || '—'}
        </span>
        <span>
          <strong>Zero divisors:</strong> {[...zeroDivisors].join(', ') || '—'}
        </span>
      </div>

      <div className="rounded bg-blue-50 px-3 py-2 text-xs text-blue-800 dark:bg-blue-900/20 dark:text-blue-300">
        <strong>Group Theory:</strong> The {unitSet.size} invertible elements form the
        multiplicative group (Z/{modulus}Z)*. Every unit has a unique inverse, and the
        group is closed under multiplication mod {modulus}.
      </div>

      <p className="text-xs text-muted-foreground">
        Cell colors use HSL hues proportional to the result value. Filter rows/columns by
        choosing a highlight mode above.
      </p>
    </div>
  );
}
