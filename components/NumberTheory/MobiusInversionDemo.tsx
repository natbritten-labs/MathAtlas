'use client';

import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { mobiusFunction, eulerTotient } from '@/lib/number-theory/arithmetic-functions';
import { divisors } from '@/lib/number-theory/divisibility';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

type PresetKey = 'one' | 'id' | 'phi';

const PRESETS: Record<PresetKey, { label: string; f: (n: number) => number; gName: string }> = {
  one: { label: 'f(n) = 1', f: () => 1, gName: 'g(n) = d(n) (divisor count)' },
  id: { label: 'f(n) = n', f: (n) => n, gName: 'g(n) = σ(n) (divisor sum)' },
  phi: { label: 'f(n) = φ(n)', f: eulerTotient, gName: 'g(n) = n (identity)' },
};

const MAX_N = 12;

export function MobiusInversionDemo() {
  const [preset, setPreset] = useState<PresetKey>('one');
  const [revealedRow, setRevealedRow] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(800);

  const { f, gName } = PRESETS[preset];

  const tableData = useMemo(() => {
    const rows: Array<{ n: number; fn: number; gn: number; recovered: number }> = [];
    for (let n = 1; n <= MAX_N; n++) {
      const fn = f(n);
      const divs = divisors(n);
      const gn = divs.reduce((sum, d) => sum + f(d), 0);
      // Möbius inversion: f(n) = sum_{d|n} mu(n/d) * g(d)
      const gFunc = (m: number) => divisors(m).reduce((s, d) => s + f(d), 0);
      const recovered = divs.reduce((sum, d) => sum + mobiusFunction(n / d) * gFunc(d), 0);
      rows.push({ n, fn, gn, recovered: Math.round(recovered) });
    }
    return rows;
  }, [f]);

  const step = useCallback(() => {
    setRevealedRow(prev => {
      if (prev >= MAX_N) { setPlaying(false); return prev; }
      return prev + 1;
    });
  }, []);

  useEffect(() => {
    if (!playing) return;
    const id = setInterval(step, speed);
    return () => clearInterval(id);
  }, [playing, speed, step]);

  const reset = () => { setRevealedRow(0); setPlaying(false); };

  return (
    <div className="bg-card rounded-xl shadow-md p-6 space-y-4">
      <div className="flex flex-wrap gap-4 items-end">
        <label className="space-y-1">
          <span className="text-sm font-medium text-foreground/80">Function</span>
          <select
            value={preset}
            onChange={(e) => { setPreset(e.target.value as PresetKey); reset(); }}
            className="block px-3 py-2 border border-border rounded-lg bg-white dark:bg-gray-700 text-foreground"
          >
            {Object.entries(PRESETS).map(([k, v]) => (
              <option key={k} value={k}>{v.label}</option>
            ))}
          </select>
        </label>
        <div className="flex gap-2">
          <ActionButton
            primary
            size="default"
            onClick={() => revealedRow >= MAX_N ? reset() : setPlaying(!playing)}
          >
            {playing ? 'Pause' : revealedRow >= MAX_N ? 'Reset' : 'Play'}
          </ActionButton>
          <ActionButton onClick={step} size="default" disabled={revealedRow >= MAX_N}>
            Step
          </ActionButton>
        </div>
        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          Speed
          <RangeInput min={200} max={2000} value={2200 - speed} onChange={(e) => setSpeed(2200 - Number(e.target.value))} className="w-20" />
        </label>
      </div>

      <p className="text-sm text-muted-foreground">
        If g(n) = Σ<sub>d|n</sub> f(d), then Möbius inversion recovers: f(n) = Σ<sub>d|n</sub> μ(n/d) · g(d)
      </p>
      <p className="text-xs text-muted-foreground">Here: {gName}</p>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border">
              <th className="px-3 py-2 text-left text-muted-foreground">n</th>
              <th className="px-3 py-2 text-right text-module">f(n)</th>
              <th className="px-3 py-2 text-right text-blue-600 dark:text-blue-400">g(n)</th>
              <th className="px-3 py-2 text-right text-green-600 dark:text-green-400">Recovered f(n)</th>
              <th className="px-3 py-2 text-center text-muted-foreground">Match?</th>
            </tr>
          </thead>
          <tbody>
            {tableData.map((row, i) => (
              <tr
                key={row.n}
                className={`border-b border-gray-100 dark:border-gray-700/50 ${
                  i === revealedRow - 1 ? 'bg-primary/10' : ''
                }`}
              >
                <td className="px-3 py-1.5 font-mono text-foreground/80">{row.n}</td>
                <td className="px-3 py-1.5 font-mono text-right text-module">{row.fn}</td>
                <td className="px-3 py-1.5 font-mono text-right text-blue-600 dark:text-blue-400">{row.gn}</td>
                <td className="px-3 py-1.5 font-mono text-right">
                  {i < revealedRow ? (
                    <span className="text-green-600 dark:text-green-400 font-bold">{row.recovered}</span>
                  ) : (
                    <span className="text-gray-300 dark:text-gray-600">?</span>
                  )}
                </td>
                <td className="px-3 py-1.5 text-center">
                  {i < revealedRow && (
                    row.fn === row.recovered
                      ? <span className="text-green-500">&#10003;</span>
                      : <span className="text-red-500">&#10007;</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
