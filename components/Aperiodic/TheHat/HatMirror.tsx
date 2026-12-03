'use client';

/**
 * The hat is chiral, and the demo lets the reader fail to disprove it.
 *
 * Turning the mirror image by any multiple of 30 degrees and starting the
 * comparison at any of the thirteen edges gives 156 ways to line the two shapes
 * up. None of them matches. Turning the hat itself the same way does match, at
 * once, which is what shows the comparison is not simply broken.
 *
 * The comparison is exact. Each edge carries an integer squared length — four
 * times the true value, so 4, 12 and 16 for the lengths 1, sqrt(3) and 2 — and a
 * direction in twelfths of a turn. Two shapes are the same when one edge list is
 * the other's with a constant added to every direction.
 */

import React, { useMemo, useState } from 'react';

import { hatOutline, place } from '@/lib/aperiodic/hat';
import {
  counterclockwise,
  directlyCongruent,
  hatGridOutline,
  mirrorPolygon,
  shapeSignature,
} from '@/lib/aperiodic/kitegrid';
import { pathD, viewBoxFor } from '../shared/svg';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';

const LENGTH_LABEL: Record<number, string> = { 4: '1', 12: '√3', 16: '2' };

type Target = 'mirror' | 'rotated';

export function HatMirror() {
  const [target, setTarget] = useState<Target>('mirror');
  const [turn, setTurn] = useState(0);
  const [shift, setShift] = useState(0);

  const hat = useMemo(() => counterclockwise(hatGridOutline()), []);
  const other = useMemo(
    () => (target === 'mirror' ? counterclockwise(mirrorPolygon(hat)) : hat),
    [hat, target],
  );

  const hatSignature = useMemo(() => shapeSignature(hat), [hat]);
  const otherSignature = useMemo(() => shapeSignature(other), [other]);

  const n = hatSignature.length;
  const comparison = useMemo(
    () =>
      hatSignature.map((edge, i) => {
        const partner = otherSignature[(i + shift) % n];
        return {
          mine: edge,
          theirs: partner,
          matches:
            edge.length === partner.length && (edge.direction + turn) % 12 === partner.direction,
        };
      }),
    [hatSignature, otherSignature, shift, turn, n],
  );
  const matching = comparison.filter((c) => c.matches).length;

  // A picture of what is being compared, drawn from the Cartesian outline so the
  // mirror really is a reflection and not a redrawn shape.
  const outline = useMemo(hatOutline, []);
  const mirrored = useMemo(
    () => place(outline, { x: 0, y: 0, angle: 0, reflected: true }),
    [outline],
  );
  const drawn = target === 'mirror' ? mirrored : outline;
  const viewBox = useMemo(
    () => viewBoxFor([outline, mirrored], 0.6),
    [outline, mirrored],
  );

  // The same question the sliders let the reader poke at, answered exhaustively:
  // is there any turn and any starting edge that lines the two up?
  const everMatches = useMemo(() => directlyCongruent(hat, other), [hat, other]);

  return (
    <div className="rounded-xl border border-border bg-card overflow-hidden">
      <div className="bg-[#140d02] p-2">
        <svg viewBox={viewBox} className="w-full" style={{ maxHeight: 300 }}>
          <path d={pathD(outline)} fill="rgba(245, 158, 11, 0.25)" stroke="#f59e0b" strokeWidth={0.06} />
          <path
            d={pathD(drawn)}
            fill={target === 'mirror' ? 'rgba(56, 189, 248, 0.3)' : 'rgba(245, 158, 11, 0.3)'}
            stroke={target === 'mirror' ? '#38bdf8' : '#f59e0b'}
            strokeWidth={0.06}
          />
        </svg>
      </div>

      <div className="p-4 space-y-3">
        <div className="flex flex-wrap gap-1.5">
          <ToggleButton pressed={target === 'mirror'} onPressedChange={() => setTarget('mirror')}>
            Compare with its mirror
          </ToggleButton>
          <ToggleButton pressed={target === 'rotated'} onPressedChange={() => setTarget('rotated')}>
            Compare with itself
          </ToggleButton>
        </div>

        <div className="flex flex-wrap gap-4">
          <label className="flex items-center gap-2 text-xs text-muted-foreground">
            turn
            <RangeInput
              min={0}
              max={11}
              value={turn}
              onChange={(event) => setTurn(Number(event.target.value))}
              className="w-32"
            />
            <span className="w-10 font-mono text-foreground">{turn * 30}°</span>
          </label>
          <label className="flex items-center gap-2 text-xs text-muted-foreground">
            start at edge
            <RangeInput
              min={0}
              max={n - 1}
              value={shift}
              onChange={(event) => setShift(Number(event.target.value))}
              className="w-32"
            />
            <span className="w-6 font-mono text-foreground">{shift}</span>
          </label>
        </div>

        <div className="overflow-x-auto">
          <div className="flex gap-1 min-w-max">
            {comparison.map((cell, i) => (
              <div
                key={i}
                className={`flex w-12 flex-col items-center rounded-md px-1 py-1.5 text-[10px] font-mono ${
                  cell.matches
                    ? 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300'
                    : 'bg-rose-100 dark:bg-rose-900/30 text-rose-700 dark:text-rose-300'
                }`}
              >
                <span>{LENGTH_LABEL[cell.mine.length] ?? cell.mine.length}</span>
                <span className="opacity-60">{(cell.mine.direction + turn) % 12}</span>
                <span className="my-0.5 h-px w-6 bg-current opacity-30" />
                <span>{LENGTH_LABEL[cell.theirs.length] ?? cell.theirs.length}</span>
                <span className="opacity-60">{cell.theirs.direction}</span>
              </div>
            ))}
          </div>
        </div>

        <div
          className={`rounded-lg p-3 text-sm ${
            matching === n
              ? 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-800 dark:text-emerald-200'
              : 'bg-muted/50 text-foreground/80'
          }`}
        >
          <strong>
            {matching} of {n} edges agree
          </strong>
          {matching === n
            ? ' — the two shapes are the same, reached by a rotation alone.'
            : target === 'mirror'
              ? '. Every one of the 156 turn-and-start combinations leaves at least one edge disagreeing, so no rotation carries the hat onto its mirror image.'
              : '. Keep turning: the hat does match itself, and finding the alignment shows the comparison works.'}
        </div>

        <p className="text-xs text-muted-foreground">
          Each cell shows one edge of the hat above the edge it is being compared with: the length
          class, then the direction in twelfths of a turn. Exhaustively,{' '}
          <strong>{everMatches ? 'some' : 'no'}</strong> combination of turn and starting edge lines
          the hat up with{' '}
          {target === 'mirror' ? 'its mirror image' : 'itself'} — which is what makes the hat a{' '}
          <em>chiral</em> tile, and why a tiling of hats needs reflected copies rather than merely
          happening to contain some.
        </p>
      </div>
    </div>
  );
}
