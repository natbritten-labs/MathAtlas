'use client';

import React, { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { ActionButton } from '@/components/shared/DemoControls';

interface GameStructure {
  name: string;
  domain: string[];
  order: [string, string][];
}

interface GameRound {
  spoilerStruct: 0 | 1;
  spoilerElem: string;
  duplicatorElem: string | null;
}

const STRUCT_A: GameStructure = {
  name: '3-chain',
  domain: ['a', 'b', 'c'],
  order: [['a', 'b'], ['b', 'c'], ['a', 'c']],
};

const STRUCT_B: GameStructure = {
  name: '4-chain',
  domain: ['1', '2', '3', '4'],
  order: [['1', '2'], ['1', '3'], ['1', '4'], ['2', '3'], ['2', '4'], ['3', '4']],
};

// 2 rounds: the 3-chain and 4-chain are genuinely 2-equivalent (linear orders of
// sizes m != n are k-equivalent iff both have at least 2^k - 1 elements), but a
// clever Spoiler wins the 3-round game, so 3 rounds would make the win message false.
const MAX_ROUNDS = 2;

function hasEdge(s: GameStructure, x: string, y: string): boolean {
  return s.order.some(([a, b]) => a === x && b === y);
}

function checkPartialIso(rounds: GameRound[]): { ok: boolean; reason: string } {
  const pairsA: string[] = [];
  const pairsB: string[] = [];
  for (const r of rounds) {
    if (r.duplicatorElem === null) return { ok: false, reason: 'Incomplete round' };
    if (r.spoilerStruct === 0) {
      pairsA.push(r.spoilerElem);
      pairsB.push(r.duplicatorElem);
    } else {
      pairsA.push(r.duplicatorElem);
      pairsB.push(r.spoilerElem);
    }
  }

  for (let i = 0; i < pairsA.length; i++) {
    for (let j = 0; j < pairsA.length; j++) {
      if (i === j) continue;
      const abA = hasEdge(STRUCT_A, pairsA[i], pairsA[j]);
      const abB = hasEdge(STRUCT_B, pairsB[i], pairsB[j]);
      if (abA !== abB) {
        return { ok: false, reason: `Mismatch: ${pairsA[i]}<${pairsA[j]} is ${abA} in A but ${pairsB[i]}<${pairsB[j]} is ${abB} in B` };
      }
      if (pairsA[i] === pairsA[j] && pairsB[i] !== pairsB[j]) {
        return { ok: false, reason: `${pairsA[i]} maps to both ${pairsB[i]} and ${pairsB[j]}` };
      }
      if (pairsB[i] === pairsB[j] && pairsA[i] !== pairsA[j]) {
        return { ok: false, reason: `${pairsB[i]} maps to both ${pairsA[i]} and ${pairsA[j]}` };
      }
    }
  }
  return { ok: true, reason: 'All atomic relations preserved' };
}

function pickSpoilerMove(rounds: GameRound[]): { struct: 0 | 1; elem: string } {
  // Simple strategy: alternate structures, pick elements that create difficulty
  const round = rounds.length;
  if (round === 0) return { struct: 1, elem: '4' }; // pick the 4th element, not available in 3-chain
  if (round === 1) return { struct: 0, elem: 'a' }; // pick an endpoint
  return { struct: 1, elem: '2' }; // pick a middle element
}

export function QuantifierGame() {
  const [rounds, setRounds] = useState<GameRound[]>([]);
  const [gameOver, setGameOver] = useState(false);
  const [pendingSpoiler, setPendingSpoiler] = useState<{ struct: 0 | 1; elem: string } | null>(null);

  const structures = [STRUCT_A, STRUCT_B];

  const handleReset = () => {
    setRounds([]);
    setGameOver(false);
    setPendingSpoiler(null);
  };

  const handleStartRound = () => {
    if (rounds.length >= MAX_ROUNDS || gameOver) return;
    const move = pickSpoilerMove(rounds);
    setPendingSpoiler(move);
  };

  const handleDuplicatorPick = (elem: string) => {
    if (!pendingSpoiler) return;
    const newRound: GameRound = {
      spoilerStruct: pendingSpoiler.struct,
      spoilerElem: pendingSpoiler.elem,
      duplicatorElem: elem,
    };
    const newRounds = [...rounds, newRound];
    setRounds(newRounds);
    setPendingSpoiler(null);

    const result = checkPartialIso(newRounds);
    if (!result.ok || newRounds.length >= MAX_ROUNDS) {
      setGameOver(true);
    }
  };

  const result = rounds.length > 0 ? checkPartialIso(rounds) : null;
  const duplicatorWins = result?.ok && rounds.length === MAX_ROUNDS;
  const duplicatorTarget = pendingSpoiler ? (pendingSpoiler.struct === 0 ? 1 : 0) : null;

  return (
    <div className="bg-card rounded-xl p-6 shadow-lg border border-border">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-foreground">
          Quantifier Game (EF Game)
        </h3>
        <button onClick={handleReset} className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200">
          <RotateCcw className="w-4 h-4" /> Reset
        </button>
      </div>
      <p className="text-sm text-foreground/80 mb-4">
        Play as Duplicator in a {MAX_ROUNDS}-round EF game. Spoiler picks an element in one
        structure; you pick a matching element in the other. Win by preserving all atomic relations.
      </p>

      {/* Two structures side by side */}
      <div className="grid grid-cols-2 gap-4 mb-4">
        {structures.map((s, si) => {
          const isSpoilerStruct = pendingSpoiler?.struct === si;
          const isDuplicatorStruct = duplicatorTarget === si;
          return (
            <div key={si} className={`p-3 rounded-lg border-2 ${
              isSpoilerStruct ? 'border-amber-400 bg-amber-50 dark:bg-amber-900/20'
                : isDuplicatorStruct ? 'border-emerald-400 bg-primary/10'
                : 'border-border bg-gray-50 dark:bg-gray-700/50'
            }`}>
              <h4 className="text-sm font-semibold text-foreground mb-2">
                {s.name} {isSpoilerStruct && '(Spoiler)'} {isDuplicatorStruct && '(Your turn)'}
              </h4>

              {/* Visualization */}
              <svg viewBox="0 0 120 50" className="w-full h-12 mb-2">
                {/* Edges */}
                {s.order.map(([from, to], ei) => {
                  const fi = s.domain.indexOf(from);
                  const ti = s.domain.indexOf(to);
                  const n = s.domain.length;
                  const fx = 15 + (fi * 90) / Math.max(n - 1, 1);
                  const tx = 15 + (ti * 90) / Math.max(n - 1, 1);
                  if (Math.abs(ti - fi) === 1) {
                    return <line key={`e-${ei}`} x1={fx} y1={25} x2={tx} y2={25} stroke="#9ca3af" strokeWidth={1.5} />;
                  }
                  return (
                    <path key={`e-${ei}`} d={`M${fx},25 Q${(fx + tx) / 2},${5} ${tx},25`} fill="none" stroke="#d1d5db" strokeWidth={1} />
                  );
                })}
                {/* Nodes */}
                {s.domain.map((el, ni) => {
                  const n = s.domain.length;
                  const cx = 15 + (ni * 90) / Math.max(n - 1, 1);
                  const isSpoilerPick = pendingSpoiler?.struct === si && pendingSpoiler.elem === el;
                  const isChosen = rounds.some((r) =>
                    (r.spoilerStruct === si && r.spoilerElem === el) ||
                    (r.spoilerStruct !== si && r.duplicatorElem === el)
                  );
                  const fill = isSpoilerPick ? '#f59e0b' : isChosen ? '#34d399' : '#6b7280';
                  return (
                    <g key={ni}>
                      <circle cx={cx} cy={25} r={9} fill={fill} stroke="white" strokeWidth={2} />
                      <text x={cx} y={28} textAnchor="middle" fontSize={8} fill="white" fontWeight="bold">{el}</text>
                    </g>
                  );
                })}
              </svg>

              {/* Duplicator picks */}
              {isDuplicatorStruct && !gameOver && (
                <div className="flex flex-wrap gap-1.5">
                  {s.domain.map((el) => (
                    <ActionButton
                      primary
                      size="default"
                      onClick={() => handleDuplicatorPick(el)}
                      key={el}
                      className="font-semibold"
                    >
                      Pick {el}
                    </ActionButton>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Game controls */}
      {!pendingSpoiler && !gameOver && rounds.length < MAX_ROUNDS && (
        <ActionButton
          primary
          size="default"
          onClick={handleStartRound}
          className="font-semibold mb-4"
        >
          {rounds.length === 0 ? 'Start Game' : `Play Round ${rounds.length + 1}`}
        </ActionButton>
      )}

      {/* Round history */}
      {rounds.length > 0 && (
        <div className="mb-4">
          <h4 className="text-sm font-semibold text-foreground/80 mb-2">Round History</h4>
          <div className="space-y-1">
            {rounds.map((r, i) => {
              const spoilerName = structures[r.spoilerStruct].name;
              const dupName = structures[r.spoilerStruct === 0 ? 1 : 0].name;
              return (
                <div key={i} className="text-sm text-muted-foreground p-2 bg-gray-50 dark:bg-gray-700/50 rounded">
                  Round {i + 1}: Spoiler picked <strong>{r.spoilerElem}</strong> in {spoilerName},
                  you picked <strong>{r.duplicatorElem}</strong> in {dupName}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Result */}
      {gameOver && result && (
        <div className={`p-4 rounded-lg border-2 ${
          duplicatorWins
            ? 'border-emerald-400 bg-primary/10'
            : 'border-red-400 bg-red-50 dark:bg-red-900/20'
        }`}>
          <h4 className={`text-sm font-semibold mb-1 ${duplicatorWins ? 'text-module' : 'text-red-700 dark:text-red-300'}`}>
            {duplicatorWins ? 'Duplicator Wins!' : 'Spoiler Wins!'}
          </h4>
          <p className="text-sm text-foreground/80">
            {result.reason}.{' '}
            {duplicatorWins
              ? `And indeed the structures are ${MAX_ROUNDS}-equivalent: Duplicator can survive ${MAX_ROUNDS} rounds against any strategy, so they satisfy the same sentences of quantifier rank ${MAX_ROUNDS}. (With 3 rounds, Spoiler could win!)`
              : `The partial isomorphism broke down. This means the structures can be distinguished by a sentence of quantifier rank ${rounds.length}.`
            }
          </p>
        </div>
      )}

      {/* Educational note */}
      <div className="mt-4 p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg text-xs text-muted-foreground">
        <strong>How it works:</strong> In the Ehrenfeucht-Fra&iuml;ss&eacute; game, Spoiler
        tries to expose a difference between two structures by picking elements. Duplicator
        tries to show they are alike by finding matching elements. After k rounds, if the
        chosen elements form a partial isomorphism (preserving all atomic relations),
        Duplicator wins. The structures are k-equivalent if Duplicator can <em>always</em> win
        the k-round game, regardless of Spoiler&apos;s strategy.
      </div>
    </div>
  );
}
