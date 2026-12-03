'use client';

import React, { useMemo, useState } from 'react';
import { popcount } from '@/lib/sphere-packing/golay';
import { ToggleButton } from '@/components/shared/DemoControls';

// ---------------------------------------------------------------------------
// Hamming Spheres
// ---------------------------------------------------------------------------
// The whole idea of the lesson, on the smallest space where it can be drawn.
// Three bits give eight words, arranged as the corners of a cube; two words are
// adjacent when a single flipped bit separates them. Around each codeword we
// draw the ball of radius one — every word a single error could turn it into.
// Switching between codes of minimum distance 1, 2 and 3 moves those balls from
// total overlap, to touching, to disjoint. Disjoint is exactly the moment the
// code starts correcting errors.
// ---------------------------------------------------------------------------

const WORDS = [0, 1, 2, 3, 4, 5, 6, 7];

/** Bit i of the word is coordinate i, printed left to right. */
function wordLabel(w: number): string {
  return `${w & 1}${(w >> 1) & 1}${(w >> 2) & 1}`;
}

function hamming(a: number, b: number): number {
  return popcount(a ^ b);
}

interface CodeChoice {
  id: 'd1' | 'd2' | 'd3';
  tab: string;
  name: string;
  minDistance: number;
  codewords: number[];
  verdict: string;
  detail: string;
}

const CODES: CodeChoice[] = [
  {
    id: 'd1',
    tab: 'd = 1',
    name: 'No redundancy',
    minDistance: 1,
    codewords: WORDS,
    verdict: 'Corrects 0 · detects 0',
    detail:
      'Every one of the eight words is a legal message, so a flipped bit silently turns one message into another. The balls of radius one overlap so completely that every word lies in four of them at once — nothing can be recovered because nothing was ever redundant.',
  },
  {
    id: 'd2',
    tab: 'd = 2',
    name: 'Parity check',
    minDistance: 2,
    // The four even-weight words: 000, 011, 101, 110.
    codewords: [0, 3, 5, 6],
    verdict: 'Corrects 0 · detects 1',
    detail:
      'Append a parity bit and only the even-weight words survive. A single error always lands on an odd-weight word, which is never legal — so the error is caught. But that word is one flip away from three different codewords, so the receiver knows something broke and has no idea what. The balls still overlap.',
  },
  {
    id: 'd3',
    tab: 'd = 3',
    name: 'Repetition',
    minDistance: 3,
    codewords: [0, 7],
    verdict: 'Corrects 1 · detects 2',
    detail:
      'Send each bit three times. Now the two codewords are three flips apart, their balls of radius one are disjoint, and every received word falls inside exactly one of them — so the nearest codeword is always the sent one. The eight words are split 4 + 4 with nothing left over, which makes this a perfect code: the same rare property that makes the Golay code the star of this lesson.',
  },
];

const PALETTE = ['#a78bfa', '#fbbf24', '#34d399', '#38bdf8', '#fb7185', '#a3e635', '#e879f9', '#22d3ee'];
const AMBIGUOUS = '#64748b';

/** Isometric projection of the unit cube, in SVG coordinates. */
function position(w: number): { x: number; y: number } {
  const b0 = w & 1;
  const b1 = (w >> 1) & 1;
  const b2 = (w >> 2) & 1;
  return {
    x: 66 + b0 * 168 + b2 * 82,
    y: 258 - b1 * 158 - b2 * 78,
  };
}

const EDGES: [number, number][] = (() => {
  const out: [number, number][] = [];
  for (let a = 0; a < 8; a++) {
    for (let b = a + 1; b < 8; b++) {
      if (hamming(a, b) === 1) out.push([a, b]);
    }
  }
  return out;
})();

interface WordFacts {
  word: number;
  inBalls: number[];
  nearest: number[];
  nearestDistance: number;
}

export function HammingSpheres() {
  const [codeId, setCodeId] = useState<CodeChoice['id']>('d3');
  const [showBalls, setShowBalls] = useState(true);
  const [selected, setSelected] = useState<number | null>(null);

  const code = CODES.find((c) => c.id === codeId) ?? CODES[2];

  const facts = useMemo<WordFacts[]>(
    () =>
      WORDS.map((word) => {
        const inBalls = code.codewords.filter((c) => hamming(word, c) <= 1);
        let nearestDistance = 4;
        let nearest: number[] = [];
        for (const c of code.codewords) {
          const d = hamming(word, c);
          if (d < nearestDistance) {
            nearestDistance = d;
            nearest = [c];
          } else if (d === nearestDistance) {
            nearest.push(c);
          }
        }
        return { word, inBalls, nearest, nearestDistance };
      }),
    [code],
  );

  const colourIndex = useMemo(() => {
    const map = new Map<number, number>();
    code.codewords.forEach((c, i) => map.set(c, i % PALETTE.length));
    return map;
  }, [code]);

  const colourOf = (f: WordFacts): string => {
    if (f.inBalls.length !== 1) return AMBIGUOUS;
    return PALETTE[colourIndex.get(f.inBalls[0]) ?? 0];
  };

  const unique = facts.filter((f) => f.inBalls.length === 1).length;
  const overlapping = facts.filter((f) => f.inBalls.length > 1).length;
  const uncovered = facts.filter((f) => f.inBalls.length === 0).length;

  const chosen = selected === null ? null : facts[selected];
  const isCodeword = (w: number) => code.codewords.includes(w);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <div className="flex flex-wrap items-center gap-2 p-3 border-b border-border bg-muted/50">
        {CODES.map((c) => (
          <ToggleButton
            pressed={c.id === codeId}
            onPressedChange={() => {
              setCodeId(c.id);
              setSelected(null);
            }}
            size="default"
            key={c.id}
          >
            <span className="font-mono">{c.tab}</span>
            <span className="hidden sm:inline"> · {c.name}</span>
          </ToggleButton>
        ))}
        <label className="ml-auto flex items-center gap-2 text-sm text-foreground/80 cursor-pointer">
          <input
            type="checkbox"
            checked={showBalls}
            onChange={(e) => setShowBalls(e.target.checked)}
            className="rounded accent-primary"
          />
          Show the balls of radius 1
        </label>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5">
        <div className="lg:col-span-3 bg-[#0a0a1a]">
          <svg viewBox="0 0 380 300" className="block w-full" role="img" aria-label="The three-bit Hamming cube with decoding balls">
            {showBalls &&
              code.codewords.map((c) => {
                const colour = PALETTE[colourIndex.get(c) ?? 0];
                const p = position(c);
                return (
                  <g key={`ball-${c}`} opacity={0.22}>
                    {WORDS.filter((w) => hamming(w, c) === 1).map((w) => {
                      const q = position(w);
                      return (
                        <line
                          key={`ball-${c}-${w}`}
                          x1={p.x}
                          y1={p.y}
                          x2={q.x}
                          y2={q.y}
                          stroke={colour}
                          strokeWidth={46}
                          strokeLinecap="round"
                        />
                      );
                    })}
                    <circle cx={p.x} cy={p.y} r={30} fill={colour} />
                  </g>
                );
              })}

            {EDGES.map(([a, b]) => {
              const p = position(a);
              const q = position(b);
              return (
                <line
                  key={`e-${a}-${b}`}
                  x1={p.x}
                  y1={p.y}
                  x2={q.x}
                  y2={q.y}
                  stroke="#475569"
                  strokeWidth={1.5}
                />
              );
            })}

            {facts.map((f) => {
              const p = position(f.word);
              const colour = colourOf(f);
              const centre = isCodeword(f.word);
              return (
                <g
                  key={`v-${f.word}`}
                  onClick={() => setSelected(f.word)}
                  className="cursor-pointer"
                >
                  {selected === f.word && (
                    <circle cx={p.x} cy={p.y} r={26} fill="none" stroke="#f8fafc" strokeWidth={2} />
                  )}
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r={20}
                    fill={centre ? colour : '#0f172a'}
                    stroke={colour}
                    strokeWidth={centre ? 3 : 2}
                    strokeDasharray={f.inBalls.length > 1 ? '4 3' : undefined}
                  />
                  <text
                    x={p.x}
                    y={p.y + 4}
                    textAnchor="middle"
                    fontSize={12}
                    fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                    fontWeight={centre ? 700 : 400}
                    fill={centre ? '#0a0a1a' : '#e2e8f0'}
                  >
                    {wordLabel(f.word)}
                  </text>
                </g>
              );
            })}

            <text x={14} y={22} fontSize={12} fontWeight={700} fill="#c4b5fd">
              {code.codewords.length} codeword{code.codewords.length === 1 ? '' : 's'} · minimum distance {code.minDistance}
            </text>
            <text x={14} y={40} fontSize={11} fill="#94a3b8">
              filled = codeword · dashed = inside two or more balls
            </text>
          </svg>
        </div>

        <div className="lg:col-span-2 p-4 space-y-4 border-t lg:border-t-0 lg:border-l border-border">
          <div>
            <h4 className="text-sm font-semibold text-foreground">
              {code.name}
            </h4>
            <p className="text-xs font-mono text-module mt-0.5">
              {code.verdict} · t = ⌊(d−1)/2⌋ = {Math.floor((code.minDistance - 1) / 2)}
            </p>
            <p className="mt-2 text-xs text-foreground/80 leading-relaxed">
              {code.detail}
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-md bg-muted/50 p-2">
              <div className="text-lg font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                {unique}
              </div>
              <div className="text-[10px] text-muted-foreground leading-tight">
                in exactly one ball
              </div>
            </div>
            <div className="rounded-md bg-muted/50 p-2">
              <div className="text-lg font-mono font-semibold text-rose-600 dark:text-rose-400">
                {overlapping}
              </div>
              <div className="text-[10px] text-muted-foreground leading-tight">
                in two or more
              </div>
            </div>
            <div className="rounded-md bg-muted/50 p-2">
              <div className="text-lg font-mono font-semibold text-muted-foreground">
                {uncovered}
              </div>
              <div className="text-[10px] text-muted-foreground leading-tight">
                in none at all
              </div>
            </div>
          </div>

          <div className="rounded-md border border-border p-3 min-h-[104px]">
            {chosen === null ? (
              <p className="text-xs text-muted-foreground">
                Click any corner of the cube to receive that word and watch the
                decoder look for the nearest codeword.
              </p>
            ) : (
              <div className="space-y-1.5">
                <p className="text-xs text-muted-foreground">
                  Received{' '}
                  <span className="font-mono text-sm text-foreground">
                    {wordLabel(chosen.word)}
                  </span>
                </p>
                <p className="text-xs font-mono text-foreground/80">
                  {code.codewords
                    .map((c) => `${wordLabel(c)}:${hamming(chosen.word, c)}`)
                    .join('  ')}
                </p>
                {chosen.inBalls.length === 1 ? (
                  <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                    Inside exactly one ball → decodes to{' '}
                    <span className="font-mono">{wordLabel(chosen.inBalls[0])}</span>
                    {chosen.word === chosen.inBalls[0] ? ' (arrived clean)' : ' (one error, fixed)'}
                  </p>
                ) : chosen.inBalls.length > 1 ? (
                  <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
                    Inside {chosen.inBalls.length} balls at once —{' '}
                    {chosen.nearest.map((c) => wordLabel(c)).join(', ')} are all{' '}
                    {chosen.nearestDistance} away. The decoder has no honest choice.
                  </p>
                ) : (
                  <p className="text-xs font-medium text-amber-600 dark:text-amber-400">
                    Outside every ball — the error is detected but too large to repair.
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="p-4 border-t border-border bg-muted/50">
        <p className="text-xs text-muted-foreground leading-relaxed">
          Distance here is counted in flipped bits rather than in metres, but
          everything else about it is ordinary geometry: it is symmetric, it
          obeys the triangle inequality, and a ball of radius t around a word is
          the set of everything within t flips. A code of minimum distance d
          keeps its codewords at least d apart, so balls of radius ⌊(d−1)/2⌋ can
          never intersect — and disjoint balls mean the nearest centre is always
          the one the message was sent from.
        </p>
      </div>
    </div>
  );
}
