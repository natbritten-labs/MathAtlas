'use client';

import React, { useState, useCallback } from 'react';
import {
  CLASSIC_GAMES,
  findNashEquilibria,
  findDominatedStrategies,
} from '@/lib/game-theory/payoff';
import { ActionButton } from '@/components/shared/DemoControls';

export function PayoffMatrixBuilder({ className = '' }: { className?: string }) {
  const [payoffs, setPayoffs] = useState<[[number, number], [number, number]][]>([
    [[3, 3], [0, 5]],
    [[5, 0], [1, 1]],
  ]);
  const [rowLabels, setRowLabels] = useState<[string, string]>(['Cooperate', 'Defect']);
  const [colLabels, setColLabels] = useState<[string, string]>(['Cooperate', 'Defect']);

  const equilibria = findNashEquilibria(payoffs);
  const dominated = findDominatedStrategies(payoffs);

  const loadPreset = useCallback((index: number) => {
    const game = CLASSIC_GAMES[index];
    setPayoffs(game.payoffs);
    setRowLabels([...game.rowLabels]);
    setColLabels([...game.colLabels]);
  }, []);

  const updatePayoff = useCallback((row: number, col: number, player: 0 | 1, value: number) => {
    setPayoffs(prev => {
      const next = prev.map(r => r.map(c => [...c] as [number, number])) as [[number, number], [number, number]][];
      next[row][col][player] = value;
      return next;
    });
  }, []);

  const isNashCell = (row: number, col: number): boolean => {
    return equilibria.some(e => e.type === 'pure' && ((e.p === 1 && row === 0) || (e.p === 0 && row === 1)) && ((e.q === 1 && col === 0) || (e.q === 0 && col === 1)));
  };

  const isDominatedRow = (row: number): boolean => dominated.some(d => d.player === 'row' && d.dominated === row);
  const isDominatedCol = (col: number): boolean => dominated.some(d => d.player === 'col' && d.dominated === col);

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Preset selector */}
      <div className="flex flex-wrap gap-2">
        {CLASSIC_GAMES.map((game, i) => (
          <ActionButton onClick={() => loadPreset(i)} key={game.name}>
            {game.name}
          </ActionButton>
        ))}
      </div>

      {/* Payoff matrix */}
      <div className="overflow-x-auto">
        <table className="mx-auto border-collapse">
          <thead>
            <tr>
              <th className="p-2" />
              <th className="p-2" />
              <th colSpan={2} className="text-center text-sm font-medium text-gray-400 pb-1">
                Column Player
              </th>
            </tr>
            <tr>
              <th className="p-2" />
              <th className="p-2" />
              {colLabels.map((label, j) => (
                <th key={j} className={`px-4 py-2 text-sm font-medium ${isDominatedCol(j) ? 'text-red-400 line-through' : 'text-gray-300'}`}>
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {[0, 1].map(i => (
              <tr key={i}>
                {i === 0 && (
                  <td rowSpan={2} className="text-sm font-medium text-gray-400 pr-2 align-middle" style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}>
                    Row Player
                  </td>
                )}
                <td className={`px-3 py-2 text-sm font-medium ${isDominatedRow(i) ? 'text-red-400 line-through' : 'text-gray-300'}`}>
                  {rowLabels[i]}
                </td>
                {[0, 1].map(j => (
                  <td
                    key={j}
                    className={`border border-gray-700 p-0 ${isNashCell(i, j) ? 'bg-emerald-900/40 ring-2 ring-emerald-500' : 'bg-gray-800'}`}
                  >
                    <div className="flex items-center justify-center gap-1 px-3 py-3">
                      <input
                        type="number"
                        value={payoffs[i][j][0]}
                        onChange={(e) => updatePayoff(i, j, 0, Number(e.target.value))}
                        className="w-12 text-center bg-transparent text-emerald-400 font-mono text-sm border-b border-gray-600 focus:border-emerald-400 outline-none"
                        title="Row player payoff"
                      />
                      <span className="text-gray-600">,</span>
                      <input
                        type="number"
                        value={payoffs[i][j][1]}
                        onChange={(e) => updatePayoff(i, j, 1, Number(e.target.value))}
                        className="w-12 text-center bg-transparent text-blue-400 font-mono text-sm border-b border-gray-600 focus:border-blue-400 outline-none"
                        title="Column player payoff"
                      />
                    </div>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Legend */}
      <div className="flex items-center justify-center gap-4 text-xs text-gray-500">
        <span><span className="text-emerald-400">Green</span> = Row payoff</span>
        <span><span className="text-blue-400">Blue</span> = Col payoff</span>
        {equilibria.some(e => e.type === 'pure') && (
          <span><span className="text-emerald-500">Highlighted</span> = Nash equilibrium</span>
        )}
      </div>

      {/* Analysis */}
      <div className="space-y-2 bg-gray-800/50 rounded-lg p-4">
        <h4 className="text-sm font-medium text-gray-200">Analysis</h4>

        {dominated.length > 0 && (
          <div className="text-sm text-gray-400">
            <strong className="text-red-400">Dominated strategies: </strong>
            {dominated.map((d, i) => (
              <span key={i}>
                {d.player === 'row' ? rowLabels[d.dominated] : colLabels[d.dominated]}
                {' '}({d.player} player, {d.strict ? 'strictly' : 'weakly'} dominated by{' '}
                {d.player === 'row' ? rowLabels[d.by] : colLabels[d.by]})
                {i < dominated.length - 1 ? '; ' : ''}
              </span>
            ))}
          </div>
        )}

        {equilibria.length === 0 ? (
          <p className="text-sm text-gray-400">No Nash equilibria found.</p>
        ) : (
          <div className="text-sm text-gray-400">
            <strong className="text-emerald-400">Nash equilibria: </strong>
            {equilibria.map((eq, i) => (
              <span key={i}>
                {eq.type === 'pure'
                  ? `Pure (${rowLabels[eq.p === 1 ? 0 : 1]}, ${colLabels[eq.q === 1 ? 0 : 1]}) → payoffs (${eq.rowPayoff}, ${eq.colPayoff})`
                  : `Mixed (p=${eq.p.toFixed(2)}, q=${eq.q.toFixed(2)}) → payoffs (${eq.rowPayoff.toFixed(2)}, ${eq.colPayoff.toFixed(2)})`
                }
                {i < equilibria.length - 1 ? '; ' : ''}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
