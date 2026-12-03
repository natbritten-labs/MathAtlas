'use client';

import React, { useState, useMemo } from 'react';
import {
  scanAllTwoColourings,
  monochromaticTriangles,
  edgeIndex,
  pentagonColouring,
  blankColouring,
  type Colouring,
} from '@/lib/ramsey/colouring';

/**
 * The twelve colourings of five vertices that escape.
 *
 * Every one of them is the same picture wearing a different label: a red
 * five-cycle and a blue pentagram. Enumerating them makes that concrete —
 * twelve survivors out of 1024, and all twelve are relabellings of one idea.
 */

function survivors(): Colouring[] {
  const found: Colouring[] = [];
  const scan = scanAllTwoColourings(5);
  // scanAllTwoColourings only keeps one witness, so re-walk to collect them all.
  const edges = 10;
  const colouring = blankColouring(5);
  for (let mask = 0; mask < 2 ** edges; mask++) {
    for (let e = 0; e < edges; e++) colouring[e] = (mask >> e) & 1;
    if (monochromaticTriangles(5, colouring).length === 0) {
      found.push(new Uint8Array(colouring));
    }
  }
  // Sanity: the count must agree with the exhaustive scan.
  if (found.length !== scan.good) {
    throw new Error(`survivor count ${found.length} disagrees with scan ${scan.good}`);
  }
  return found;
}

const POSITIONS = Array.from({ length: 5 }, (_, i) => {
  const angle = (i / 5) * Math.PI * 2 - Math.PI / 2;
  return { x: 50 + 36 * Math.cos(angle), y: 50 + 36 * Math.sin(angle) };
});

function ColouringSvg({ colouring, size = 100 }: { colouring: Colouring; size?: number }) {
  const lines: React.ReactElement[] = [];
  for (let a = 0; a < 5; a++) {
    for (let b = a + 1; b < 5; b++) {
      const colour = colouring[edgeIndex(5, a, b)];
      lines.push(
        <line
          key={`${a}-${b}`}
          x1={POSITIONS[a].x}
          y1={POSITIONS[a].y}
          x2={POSITIONS[b].x}
          y2={POSITIONS[b].y}
          stroke={colour === 0 ? '#f43f5e' : '#38bdf8'}
          strokeWidth="2.2"
        />,
      );
    }
  }
  return (
    <svg viewBox="0 0 100 100" width={size} height={size}>
      {lines}
      {POSITIONS.map((p, i) => (
        <circle key={i} cx={p.x} cy={p.y} r="4" className="fill-gray-900 dark:fill-white" />
      ))}
    </svg>
  );
}

export function PentagonWitness() {
  const all = useMemo(survivors, []);
  const [selected, setSelected] = useState(0);

  const canonical = pentagonColouring();
  const counts = useMemo(() => {
    // In every survivor each colour class has exactly five edges: a 5-cycle.
    return all.map((c) => [...c].filter((x) => x === 0).length);
  }, [all]);

  const allFiveFive = counts.every((count) => count === 5);

  return (
    <div className="rounded-xl border border-border bg-card p-4 space-y-4">
      <div className="flex flex-col sm:flex-row gap-4 items-center">
        <div className="shrink-0">
          <ColouringSvg colouring={all[selected] ?? canonical} size={180} />
        </div>
        <div className="text-sm text-foreground/80 space-y-2">
          <p>
            Of the <span className="font-mono">1,024</span> ways to two-colour
            five vertices, exactly <span className="font-mono text-module">12</span>{' '}
            avoid a monochromatic triangle.
          </p>
          <p>
            All twelve are the same arrangement relabelled: the{' '}
            <span className="text-rose-500 font-medium">red</span> edges form a
            five-cycle around the outside, and the{' '}
            <span className="text-sky-400 font-medium">blue</span> edges join
            every second vertex into a pentagram. Neither a cycle of length five
            nor a pentagram contains a triangle.
          </p>
          {allFiveFive && (
            <p className="text-xs text-muted-foreground">
              Every survivor splits its ten edges five and five — checked across
              all twelve.
            </p>
          )}
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {all.map((c, i) => (
          <button
            key={i}
            onClick={() => setSelected(i)}
            className={`rounded-md p-0.5 transition-colors ${
              i === selected
                ? 'bg-primary/10 ring-1 ring-rose-400'
                : 'hover:bg-muted/50'
            }`}
            aria-label={`Colouring ${i + 1}`}
          >
            <ColouringSvg colouring={c} size={48} />
          </button>
        ))}
      </div>

      <p className="text-xs text-muted-foreground">
        These twelve are why R(3,3) is 6 rather than 5 — five people can be
        arranged to avoid the pattern, so the guarantee has to start one person
        later.
      </p>
    </div>
  );
}
