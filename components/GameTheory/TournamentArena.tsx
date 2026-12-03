'use client';

import React, { useState, useCallback } from 'react';
import { STRATEGIES, runTournament, type TournamentResult } from '@/lib/game-theory/strategies';
import { RotateCcw } from 'lucide-react';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

export function TournamentArena({ className = '' }: { className?: string }) {
  const [selectedStrategies, setSelectedStrategies] = useState<boolean[]>(
    STRATEGIES.map(() => true)
  );
  const [rounds, setRounds] = useState(200);
  const [result, setResult] = useState<TournamentResult | null>(null);
  const [selectedMatch, setSelectedMatch] = useState<{ s1: string; s2: string } | null>(null);

  const toggleStrategy = (index: number) => {
    setSelectedStrategies(prev => {
      const next = [...prev];
      next[index] = !next[index];
      return next;
    });
  };

  const runTournamentHandler = useCallback(() => {
    const active = STRATEGIES.filter((_, i) => selectedStrategies[i]);
    if (active.length < 2) return;
    const res = runTournament(active, rounds);
    setResult(res);
    setSelectedMatch(null);
  }, [selectedStrategies, rounds]);

  const activeCount = selectedStrategies.filter(Boolean).length;

  const matchDetail = selectedMatch && result
    ? result.matches.find(m =>
      (m.strategy1 === selectedMatch.s1 && m.strategy2 === selectedMatch.s2) ||
      (m.strategy1 === selectedMatch.s2 && m.strategy2 === selectedMatch.s1)
    )
    : null;

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Strategy selector */}
      <div className="flex flex-wrap gap-2">
        {STRATEGIES.map((s, i) => (
          <button
            key={s.name}
            onClick={() => toggleStrategy(i)}
            className={`px-3 py-1.5 text-xs rounded-lg border transition-colors ${
              selectedStrategies[i]
                ? 'border-emerald-500 bg-emerald-900/30 text-emerald-300'
                : 'border-gray-700 bg-gray-800 text-gray-500'
            }`}
            title={s.description}
          >
            <span className="inline-block w-2 h-2 rounded-full mr-1.5" style={{ backgroundColor: s.color }} />
            {s.name}
          </button>
        ))}
      </div>

      {/* Controls */}
      <div className="flex items-center gap-4">
        <div className="flex-1">
          <label className="block text-xs text-gray-400 mb-1">Rounds per match: {rounds}</label>
          <RangeInput
            min={10}
            max={500}
            step={10}
            value={rounds}
            onChange={(e) => setRounds(Number(e.target.value))}
            className="w-full"
          />
        </div>
        <ActionButton
          primary
          size="default"
          onClick={runTournamentHandler}
          disabled={activeCount < 2}
        >
          Run Tournament
        </ActionButton>
        <ActionButton onClick={() => { setResult(null); setSelectedMatch(null); }} title="Reset">
          <RotateCcw size={16} />
        </ActionButton>
      </div>

      {/* Results */}
      {result && (
        <div className="space-y-4">
          {/* Standings */}
          <div className="bg-gray-800/50 rounded-lg overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-700 text-gray-400">
                  <th className="px-4 py-2 text-left">#</th>
                  <th className="px-4 py-2 text-left">Strategy</th>
                  <th className="px-4 py-2 text-right">Total Score</th>
                  <th className="px-4 py-2 text-right">Avg/Match</th>
                </tr>
              </thead>
              <tbody>
                {result.standings.map((s, i) => (
                  <tr key={s.name} className={`border-b border-gray-800 ${i === 0 ? 'bg-emerald-900/20' : ''}`}>
                    <td className="px-4 py-2 text-gray-500 font-mono">{i + 1}</td>
                    <td className="px-4 py-2">
                      <span className="inline-block w-2.5 h-2.5 rounded-full mr-2" style={{ backgroundColor: s.color }} />
                      <span className={i === 0 ? 'text-emerald-300 font-medium' : 'text-gray-300'}>{s.name}</span>
                    </td>
                    <td className="px-4 py-2 text-right font-mono text-gray-300">{s.totalScore}</td>
                    <td className="px-4 py-2 text-right font-mono text-gray-500">
                      {(s.totalScore / (result.standings.length - 1)).toFixed(0)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Match history grid */}
          <div>
            <h4 className="text-sm font-medium text-gray-300 mb-2">Click a matchup to see round-by-round history:</h4>
            <div className="flex flex-wrap gap-1">
              {result.matches.map((m, i) => (
                <button
                  key={i}
                  onClick={() => setSelectedMatch({ s1: m.strategy1, s2: m.strategy2 })}
                  className={`px-2 py-1 text-[10px] rounded transition-colors ${
                    selectedMatch?.s1 === m.strategy1 && selectedMatch?.s2 === m.strategy2
                      ? 'bg-emerald-700 text-white'
                      : 'bg-gray-800 text-gray-500 hover:bg-gray-700'
                  }`}
                >
                  {m.strategy1.slice(0, 3)} vs {m.strategy2.slice(0, 3)}
                </button>
              ))}
            </div>
          </div>

          {/* Match detail */}
          {matchDetail && (
            <div className="bg-gray-800/50 rounded-lg p-4">
              <div className="flex justify-between text-sm mb-2">
                <span className="text-emerald-400">{matchDetail.strategy1}: {matchDetail.score1}</span>
                <span className="text-blue-400">{matchDetail.strategy2}: {matchDetail.score2}</span>
              </div>
              <div className="flex gap-px flex-wrap">
                {matchDetail.history1.map((move, i) => (
                  <div key={i} className="flex flex-col gap-px" title={`Round ${i + 1}`}>
                    <div className={`w-2.5 h-2.5 rounded-sm ${move === 'C' ? 'bg-emerald-500' : 'bg-red-500'}`} />
                    <div className={`w-2.5 h-2.5 rounded-sm ${matchDetail.history2[i] === 'C' ? 'bg-emerald-500' : 'bg-red-500'}`} />
                  </div>
                ))}
              </div>
              <div className="flex gap-4 mt-2 text-[10px] text-gray-500">
                <span><span className="inline-block w-2 h-2 bg-emerald-500 rounded-sm mr-1" />Cooperate</span>
                <span><span className="inline-block w-2 h-2 bg-red-500 rounded-sm mr-1" />Defect</span>
                <span>Top = {matchDetail.strategy1}, Bottom = {matchDetail.strategy2}</span>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
