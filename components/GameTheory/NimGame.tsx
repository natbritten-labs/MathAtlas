'use client';

import React, { useState, useCallback } from 'react';
import {
  type NimState,
  nimValue,
  isWinningPosition,
  findOptimalMove,
  makeMove,
  isGameOver,
  toBinaryString,
  NIM_PRESETS,
} from '@/lib/game-theory/nim';
import { RotateCcw } from 'lucide-react';
import { ActionButton } from '@/components/shared/DemoControls';

type Player = 'human' | 'ai';

export function NimGame({ className = '' }: { className?: string }) {
  const [state, setState] = useState<NimState>({ heaps: [3, 4, 5] });
  const [currentPlayer, setCurrentPlayer] = useState<Player>('human');
  const [selectedHeap, setSelectedHeap] = useState<number | null>(null);
  const [gameOver, setGameOver] = useState(false);
  const [winner, setWinner] = useState<Player | null>(null);
  const [showStrategy, setShowStrategy] = useState(true);
  const [message, setMessage] = useState<string>('Your turn! Select a heap, then click stones to remove.');

  const reset = useCallback((heaps?: number[]) => {
    setState({ heaps: heaps || [3, 4, 5] });
    setCurrentPlayer('human');
    setSelectedHeap(null);
    setGameOver(false);
    setWinner(null);
    setMessage('Your turn! Select a heap, then click stones to remove.');
  }, []);

  const aiMove = useCallback((currentState: NimState) => {
    setTimeout(() => {
      const optimal = findOptimalMove(currentState);
      let heap: number, take: number;

      if (optimal) {
        heap = optimal.heap;
        take = optimal.take;
      } else {
        // Losing position — make a random move
        const nonEmpty = currentState.heaps.map((h, i) => ({ h, i })).filter(x => x.h > 0);
        const choice = nonEmpty[Math.floor(Math.random() * nonEmpty.length)];
        heap = choice.i;
        take = 1;
      }

      const newState = makeMove(currentState, heap, take);
      setState(newState);

      if (isGameOver(newState)) {
        setGameOver(true);
        setWinner('ai'); // normal play: whoever takes the last stone wins
        setMessage('AI wins! It took the last stone.');
      } else {
        setCurrentPlayer('human');
        setMessage(`AI removed ${take} from heap ${heap + 1}. Your turn!`);
      }
      setSelectedHeap(null);
    }, 500);
  }, []);

  const humanRemove = useCallback((heap: number, take: number) => {
    if (gameOver || currentPlayer !== 'human') return;
    if (state.heaps[heap] < take) return;

    const newState = makeMove(state, heap, take);
    setState(newState);

    if (isGameOver(newState)) {
      setGameOver(true);
      setWinner('human');
      setMessage('You win! You took the last stone.');
    } else {
      setCurrentPlayer('ai');
      setMessage('AI is thinking...');
      aiMove(newState);
    }
    setSelectedHeap(null);
  }, [state, gameOver, currentPlayer, aiMove]);

  const nv = nimValue(state);
  const maxBits = Math.max(...state.heaps, 1).toString(2).length;

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Preset selector */}
      <div className="flex flex-wrap gap-2">
        {NIM_PRESETS.map((p) => (
          <ActionButton onClick={() => reset([...p.heaps])} key={p.name}>
            {p.name}
          </ActionButton>
        ))}
        <ActionButton onClick={() => reset()}>
          <RotateCcw size={14} />
        </ActionButton>
      </div>

      {/* Message */}
      <div className={`rounded-lg p-3 text-sm ${
        gameOver
          ? winner === 'human' ? 'bg-emerald-900/30 text-emerald-300 border border-emerald-800' : 'bg-red-900/30 text-red-300 border border-red-800'
          : 'bg-gray-800/50 text-gray-300 border border-gray-700'
      }`}>
        {message}
      </div>

      {/* Heaps */}
      <div className="space-y-3">
        {state.heaps.map((heapSize, heapIdx) => (
          <div key={heapIdx} className="flex items-center gap-3">
            <button
              onClick={() => setSelectedHeap(selectedHeap === heapIdx ? null : heapIdx)}
              className={`text-sm font-mono w-20 py-1 rounded transition-colors ${
                selectedHeap === heapIdx
                  ? 'bg-emerald-700 text-white'
                  : 'bg-gray-800 text-gray-400 hover:bg-gray-700'
              }`}
            >
              Heap {heapIdx + 1}
            </button>
            <div className="flex gap-1.5 flex-wrap">
              {Array.from({ length: heapSize }, (_, stoneIdx) => (
                <button
                  key={stoneIdx}
                  onClick={() => {
                    if (selectedHeap === heapIdx || selectedHeap === null) {
                      humanRemove(heapIdx, heapSize - stoneIdx);
                    }
                  }}
                  disabled={currentPlayer !== 'human' || gameOver}
                  className={`w-7 h-7 rounded-full transition-all ${
                    currentPlayer === 'human' && !gameOver
                      ? 'bg-emerald-500 hover:bg-red-500 hover:scale-110 cursor-pointer'
                      : 'bg-emerald-800 cursor-not-allowed'
                  }`}
                  title={`Remove ${heapSize - stoneIdx} stone${heapSize - stoneIdx > 1 ? 's' : ''}`}
                />
              ))}
              {heapSize === 0 && (
                <span className="text-xs text-gray-600 italic">empty</span>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Strategy panel */}
      <div>
        <label className="flex items-center gap-2 cursor-pointer mb-2">
          <input
            type="checkbox"
            checked={showStrategy}
            onChange={(e) => setShowStrategy(e.target.checked)}
            className="accent-primary w-4 h-4"
          />
          <span className="text-sm text-gray-400">Show Sprague-Grundy analysis</span>
        </label>

        {showStrategy && (
          <div className="bg-gray-800/50 rounded-lg p-4 font-mono text-sm">
            <table className="w-full">
              <thead>
                <tr className="text-gray-500 text-xs">
                  <th className="text-left pb-1">Heap</th>
                  <th className="text-left pb-1">Size</th>
                  <th className="text-left pb-1">Binary</th>
                </tr>
              </thead>
              <tbody>
                {state.heaps.map((h, i) => (
                  <tr key={i} className="text-gray-300">
                    <td>Heap {i + 1}</td>
                    <td>{h}</td>
                    <td>{toBinaryString(h, maxBits)}</td>
                  </tr>
                ))}
                <tr className="border-t border-gray-700">
                  <td className="pt-1 text-emerald-400">XOR</td>
                  <td className="pt-1 text-emerald-400">{nv}</td>
                  <td className="pt-1 text-emerald-400">{toBinaryString(nv, maxBits)}</td>
                </tr>
              </tbody>
            </table>
            <p className={`mt-2 text-xs ${isWinningPosition(state) ? 'text-emerald-400' : 'text-red-400'}`}>
              {isWinningPosition(state)
                ? 'Winning position (XOR ≠ 0) — there exists an optimal move.'
                : 'Losing position (XOR = 0) — any move leaves opponent in a winning position.'}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
