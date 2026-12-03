'use client';

import React, { useState } from 'react';
import { ActionButton } from '@/components/shared/DemoControls';

/**
 * Why six people force a monochromatic triangle, in five steps.
 *
 * The argument is short enough to hold in your head, which is the point: the
 * exhaustive search proves it, but this explains it.
 */

const STEPS = [
  {
    title: 'Pick anyone',
    body:
      'Call them Person 1. They have five relationships with the others, and each is either friendship or strangership.',
  },
  {
    title: 'Pigeonhole the five',
    body:
      'Five relationships split into two kinds, so one kind occurs at least three times. Say Person 1 is friends with at least three people — the argument is identical if it is strangers.',
  },
  {
    title: 'Look at those three',
    body:
      'Take three of Person 1’s friends. Whatever happens next, only the relationships among those three still matter.',
  },
  {
    title: 'If any pair among them are friends',
    body:
      'That pair, together with Person 1, are three mutual friends. Done.',
  },
  {
    title: 'Otherwise all three are mutual strangers',
    body:
      'If no pair among them is friendly, then all three pairs are strangers — and those three form the triangle instead. Either way, the party contains one.',
  },
];

// Positions for the six people, with Person 1 at the top.
const POSITIONS = Array.from({ length: 6 }, (_, i) => {
  const angle = (i / 6) * Math.PI * 2 - Math.PI / 2;
  return { x: 50 + 34 * Math.cos(angle), y: 50 + 34 * Math.sin(angle) };
});

// Person 1 is index 0; the three chosen friends are indices 1, 2, 3.
const CHOSEN = [1, 2, 3];

export function PigeonholeProof() {
  const [step, setStep] = useState(0);

  const showHub = step >= 0;
  const highlightSpokes = step >= 1;
  const focusThree = step >= 2;
  const showFriendlyPair = step === 3;
  const showStrangerTriangle = step >= 4;

  return (
    <div className="rounded-xl border border-border bg-card overflow-hidden">
      <div className="grid md:grid-cols-2">
        <div className="p-4">
          <svg viewBox="0 0 100 100" className="w-full" style={{ maxHeight: 320 }}>
            <rect x="0" y="0" width="100" height="100" className="fill-transparent" />

            {/* Every edge, faint */}
            {POSITIONS.map((p, i) =>
              POSITIONS.slice(i + 1).map((q, j) => {
                const k = i + j + 1;
                return (
                  <line
                    key={`${i}-${k}`}
                    x1={p.x}
                    y1={p.y}
                    x2={q.x}
                    y2={q.y}
                    className="stroke-gray-300 dark:stroke-gray-600"
                    strokeWidth="0.4"
                    opacity={focusThree ? 0.25 : 0.5}
                  />
                );
              }),
            )}

            {/* Spokes from Person 1 to the three chosen */}
            {highlightSpokes &&
              CHOSEN.map((i) => (
                <line
                  key={`spoke-${i}`}
                  x1={POSITIONS[0].x}
                  y1={POSITIONS[0].y}
                  x2={POSITIONS[i].x}
                  y2={POSITIONS[i].y}
                  stroke="#f43f5e"
                  strokeWidth="1.4"
                />
              ))}

            {/* One friendly pair among the three closes a triangle with Person 1 */}
            {showFriendlyPair && (
              <>
                <line
                  x1={POSITIONS[1].x}
                  y1={POSITIONS[1].y}
                  x2={POSITIONS[2].x}
                  y2={POSITIONS[2].y}
                  stroke="#f43f5e"
                  strokeWidth="1.6"
                />
                <polygon
                  points={`${POSITIONS[0].x},${POSITIONS[0].y} ${POSITIONS[1].x},${POSITIONS[1].y} ${POSITIONS[2].x},${POSITIONS[2].y}`}
                  fill="rgba(244,63,94,0.18)"
                />
              </>
            )}

            {/* Or the three are mutually strange */}
            {showStrangerTriangle && (
              <>
                {[
                  [1, 2],
                  [2, 3],
                  [1, 3],
                ].map(([a, b]) => (
                  <line
                    key={`s-${a}-${b}`}
                    x1={POSITIONS[a].x}
                    y1={POSITIONS[a].y}
                    x2={POSITIONS[b].x}
                    y2={POSITIONS[b].y}
                    stroke="#38bdf8"
                    strokeWidth="1.6"
                  />
                ))}
                <polygon
                  points={CHOSEN.map((i) => `${POSITIONS[i].x},${POSITIONS[i].y}`).join(' ')}
                  fill="rgba(56,189,248,0.18)"
                />
              </>
            )}

            {/* People */}
            {POSITIONS.map((p, i) => (
              <g key={i}>
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={i === 0 && showHub ? 4.6 : 3.6}
                  className={
                    i === 0 && showHub
                      ? 'fill-rose-500'
                      : focusThree && CHOSEN.includes(i)
                        ? 'fill-gray-900 dark:fill-white'
                        : 'fill-gray-400 dark:fill-gray-500'
                  }
                />
                <text
                  x={p.x}
                  y={p.y + 0.9}
                  textAnchor="middle"
                  fontSize="3.4"
                  className={
                    i === 0 && showHub
                      ? 'fill-white'
                      : focusThree && CHOSEN.includes(i)
                        ? 'fill-white dark:fill-gray-900'
                        : 'fill-white'
                  }
                >
                  {i + 1}
                </text>
              </g>
            ))}
          </svg>
        </div>

        <div className="p-4 border-t md:border-t-0 md:border-l border-border flex flex-col">
          <div className="flex-1 space-y-3">
            {STEPS.map((s, i) => (
              <button
                key={s.title}
                onClick={() => setStep(i)}
                className={`w-full text-left rounded-lg p-2.5 transition-colors ${
                  i === step
                    ? 'bg-primary/10'
                    : i < step
                      ? 'opacity-60 hover:bg-muted/50'
                      : 'opacity-40 hover:bg-muted/50'
                }`}
              >
                <span
                  className={`block text-xs font-semibold ${
                    i === step
                      ? 'text-module'
                      : 'text-foreground/80'
                  }`}
                >
                  {i + 1}. {s.title}
                </span>
                {i === step && (
                  <span className="block text-xs text-foreground/80 mt-1">
                    {s.body}
                  </span>
                )}
              </button>
            ))}
          </div>

          <div className="flex gap-2 pt-3">
            <ActionButton onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0}>
              Back
            </ActionButton>
            <ActionButton
              primary
              onClick={() => setStep((s) => Math.min(STEPS.length - 1, s + 1))}
              disabled={step === STEPS.length - 1}
            >
              Next
            </ActionButton>
          </div>
        </div>
      </div>
    </div>
  );
}
