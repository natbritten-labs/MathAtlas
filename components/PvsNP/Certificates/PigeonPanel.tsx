'use client';

import React, { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { DpllRun, pigeonhole, scorePlacement } from '@/lib/pnp/certificates';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useCanvas, useChunkedLoop } from '../shared/canvas';
import { count } from './shared';

/**
 * A "no" that is expensive in a concrete proof system. The reader places
 * n + 1 pigeons in n holes by hand and sees at once that it cannot be done;
 * a DPLL search, which sees only clauses, needs a tree that explodes with n.
 */

const MIN_HOLES = 2;
const MAX_HOLES = 7;
/** One more size on request: it takes a few seconds. */
const EXTRA_HOLES = 8;
const PLOT_HEIGHT = 250;

interface Run {
  holes: number;
  clauses: number;
  search: DpllRun;
}

function makeRun(holes: number): Run {
  const formula = pigeonhole(holes);
  return { holes, clauses: formula.clauses.length, search: new DpllRun(formula) };
}

function freshRuns(): Run[] {
  return Array.from({ length: MAX_HOLES - MIN_HOLES + 1 }, (_, i) => makeRun(MIN_HOLES + i));
}

/** Everyone seated but the last pigeon: the best that can be done. */
function defaultPlacement(holes: number): number[] {
  return Array.from({ length: holes + 1 }, (_, i) => (i < holes ? i : -1));
}

export function PigeonPanel() {
  const [holes, setHoles] = useState(4);
  const [placement, setPlacement] = useState(() => defaultPlacement(4));
  const [runs, setRuns] = useState(freshRuns);
  const [running, setRunning] = useState(true);
  const [tick, setTick] = useState(0);

  useChunkedLoop(
    (budgetMs) => {
      const start = performance.now();
      let run = runs.find((r) => !r.search.done);
      while (run && performance.now() - start < budgetMs) {
        run.search.advance(150);
        if (run.search.done) run = runs.find((r) => !r.search.done);
      }
      setTick((t) => t + 1);
      if (!run) return false;
    },
    running,
    { budgetMs: 9, onDone: () => setRunning(false) },
  );

  const score = scorePlacement(holes, placement);
  const selectedRun = runs.find((r) => r.holes === holes);
  const finished = runs.filter((r) => r.search.done);
  const lastTwo = finished.slice(-2);
  const ratio = lastTwo.length === 2 && lastTwo[0].search.nodes > 0 ? lastTwo[1].search.nodes / lastTwo[0].search.nodes : null;
  const largest = runs[runs.length - 1].holes;

  const canvasRef = useCanvas(
    (ctx, width, height) => {
      const top = Math.max(6, Math.ceil(Math.log10(Math.max(10, ...runs.map((r) => r.search.nodes)))));
      const plot = makePlot(width, height, [MIN_HOLES - 0.4, largest + 0.4], [0, top], { left: 46, right: 14, top: 18, bottom: 38 });
      drawAxes(
        ctx,
        plot,
        runs.map((r) => r.holes),
        Array.from({ length: top + 1 }, (_, i) => i),
        { xLabel: 'holes n (pigeons n + 1)', fmtY: (v) => (v === 0 ? '1' : `10^${v}`) },
      );
      const selectedX = plot.x(holes);
      ctx.fillStyle = INK.accentSoft;
      ctx.fillRect(selectedX - 12, plot.top, 24, plot.height);
      drawCurve(ctx, plot, runs.map((r) => [r.holes, Math.log10(r.clauses)] as [number, number]), INK.easy, 2);
      for (const r of runs) disc(ctx, plot.x(r.holes), plot.y(Math.log10(r.clauses)), 3.5, INK.easy);
      drawCurve(
        ctx,
        plot,
        finished.map((r) => [r.holes, Math.log10(Math.max(1, r.search.nodes))] as [number, number]),
        INK.hard,
        2,
      );
      for (const r of runs) {
        if (r.search.nodes === 0) continue;
        const px = plot.x(r.holes);
        const py = plot.y(Math.log10(r.search.nodes));
        if (r.search.done) disc(ctx, px, py, 4, INK.hard);
        else {
          ctx.strokeStyle = INK.hard;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(px, py, 4, 0, 2 * Math.PI);
          ctx.stroke();
        }
        label(ctx, count(r.search.nodes), px + (r.holes === largest ? -8 : 0), py - 12, INK.hard, r.holes === largest ? 'right' : 'center');
      }
      label(ctx, 'clauses in the formula', plot.left + 8, plot.top + 12, INK.easy);
      label(ctx, 'decisions in the DPLL refutation', plot.left + 8, plot.top + 28, INK.hard);
    },
    [runs, holes, tick],
  );

  const changeHoles = (next: number) => {
    setHoles(next);
    setPlacement(defaultPlacement(next));
  };

  const dropInto = (hole: number) => {
    const waiting = placement.findIndex((h) => h < 0);
    if (waiting < 0) return;
    setPlacement(placement.map((h, i) => (i === waiting ? hole : h)));
  };

  // Geometry of the pigeons-and-holes picture.
  const W = 360;
  const holeWidth = Math.min(64, (W - 20) / holes);
  const holesLeft = (W - holeWidth * holes) / 2;
  const waitingPigeons = placement.flatMap((h, i) => (h < 0 ? [i] : []));

  return (
    <>
      <div style={{ background: INK.background }} className="grid items-center gap-4 p-3 sm:p-4 md:grid-cols-2">
        <svg
          viewBox={`0 0 ${W} 214`}
          className="mx-auto block w-full max-w-[440px] select-none"
          role="group"
          aria-label={`${holes + 1} pigeons and ${holes} holes. ${score.unplaced.length} pigeons have no hole and ${score.crowded.length} holes hold more than one pigeon.`}
        >
          <text x={10} y={14} fontSize={10} fill={INK.dim}>
            {waitingPigeons.length > 0 ? 'Waiting for a hole (tap a hole to seat the next one):' : 'Every pigeon is seated.'}
          </text>
          {waitingPigeons.map((pigeon, slot) => (
            <g key={pigeon}>
              <circle cx={22 + slot * 28} cy={38} r={11} fill="#141432" stroke={INK.hard} strokeWidth={2} />
              <text x={22 + slot * 28} y={38} textAnchor="middle" dominantBaseline="central" fontSize={11} fontWeight={600} fill={INK.text}>
                {pigeon + 1}
              </text>
            </g>
          ))}
          {Array.from({ length: holes }, (_, hole) => {
            const inside = placement.flatMap((h, i) => (h === hole ? [i] : []));
            const crowded = inside.length > 1;
            const x = holesLeft + hole * holeWidth;
            const r = Math.min(10, holeWidth / 2 - 5, 122 / (2 * Math.max(1, inside.length)) - 1);
            return (
              <g key={hole}>
                <rect
                  x={x + 3}
                  y={62}
                  width={holeWidth - 6}
                  height={130}
                  rx={6}
                  fill={crowded ? INK.hardSoft : 'rgba(20, 20, 50, 0.8)'}
                  stroke={crowded ? INK.hard : inside.length === 1 ? INK.yes : INK.axis}
                  strokeWidth={crowded ? 2.5 : 1.5}
                  role="button"
                  tabIndex={0}
                  aria-label={`Hole ${hole + 1}, holding ${inside.length} pigeon${inside.length === 1 ? '' : 's'}. Seat the next waiting pigeon here.`}
                  className="cursor-pointer outline-none"
                  onClick={() => dropInto(hole)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      dropInto(hole);
                    }
                  }}
                />
                <text x={x + holeWidth / 2} y={206} textAnchor="middle" fontSize={10} fill={INK.dim}>
                  hole {hole + 1}
                </text>
                {inside.map((pigeon, level) => (
                  <g
                    key={pigeon}
                    role="button"
                    tabIndex={0}
                    aria-label={`Take pigeon ${pigeon + 1} out of hole ${hole + 1}`}
                    className="cursor-pointer outline-none"
                    onClick={() => setPlacement(placement.map((h, i) => (i === pigeon ? -1 : h)))}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setPlacement(placement.map((h, i) => (i === pigeon ? -1 : h)));
                      }
                    }}
                  >
                    <circle cx={x + holeWidth / 2} cy={186 - r - 2 - level * (2 * r + 2)} r={r} fill={INK.witness} stroke="#0a0a1a" strokeWidth={1} />
                    <text
                      x={x + holeWidth / 2}
                      y={186 - r - 2 - level * (2 * r + 2)}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontSize={Math.max(7, Math.min(11, r * 1.2))}
                      fontWeight={700}
                      fill="#0a0a1a"
                    >
                      {pigeon + 1}
                    </text>
                  </g>
                ))}
              </g>
            );
          })}
        </svg>
        <canvas
          ref={canvasRef}
          className="block w-full"
          style={{ height: PLOT_HEIGHT }}
          role="img"
          aria-label={`Size of the pigeonhole formula and of the DPLL search tree that refutes it, against the number of holes, on a logarithmic scale. Tree sizes: ${finished.map((r) => `${r.holes} holes, ${count(r.search.nodes)} decisions`).join('; ')}.`}
        />
      </div>

      <DemoControls>
        <div className="grid items-end gap-4 sm:grid-cols-2">
          <LabeledSlider
            label="Holes n"
            value={holes}
            displayValue={`${holes} holes, ${holes + 1} pigeons`}
            min={MIN_HOLES}
            max={MAX_HOLES}
            onValueChange={changeHoles}
          />
          <div className="flex flex-wrap items-center gap-2">
            <ActionButton onClick={() => setPlacement(new Array<number>(holes + 1).fill(-1))}>Take every pigeon out</ActionButton>
            <ActionButton
              onClick={() => {
                setRuns(freshRuns());
                setRunning(true);
              }}
              disabled={running}
            >
              Run DPLL again
            </ActionButton>
            <ActionButton
              tone="rose"
              onClick={() => {
                setRuns([...runs, makeRun(EXTRA_HOLES)]);
                setRunning(true);
              }}
              disabled={running || largest >= EXTRA_HOLES}
            >
              Also try {EXTRA_HOLES} holes
            </ActionButton>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${count(holes * (holes + 1))}, ${count(score.clauses)}`} label="variables and clauses in the formula" tone="cyan" />
          <DemoStat
            value={`${count(score.satisfied)} of ${count(score.clauses)}`}
            label="clauses your placement satisfies"
            tone="amber"
          />
          <DemoStat
            value={selectedRun ? count(selectedRun.search.nodes) : '—'}
            label={selectedRun?.search.done ? 'decisions DPLL made before it could say no' : 'decisions DPLL has made so far'}
            tone="rose"
          />
          <DemoStat value={selectedRun ? count(selectedRun.search.conflicts) : '—'} label="dead ends in its search tree" tone="rose" />
        </div>

        <DemoCallout tone="rose">
          {score.unplaced.length === 0 ? (
            <>Every pigeon has a hole, so some hole must hold two: {score.crowded.map((h) => `hole ${h + 1}`).join(', ')} (rose). </>
          ) : score.crowded.length === 0 ? (
            <>
              No hole is shared, so {score.unplaced.length === 1 ? 'one pigeon is' : `${score.unplaced.length} pigeons are`} left
              waiting.{' '}
            </>
          ) : (
            <>Some pigeons are waiting and some holes are shared. </>
          )}
          Your placement satisfies {count(score.satisfied)} of the {count(score.clauses)} clauses, and{' '}
          {count(score.clauses - 1)} is the best possible: you can see at a glance why. DPLL cannot. It sees only clauses,
          and to be sure that no assignment works it{' '}
          {selectedRun?.search.done ? (
            <>
              made {count(selectedRun.search.nodes)} decisions and ran into {count(selectedRun.search.conflicts)} dead ends.
            </>
          ) : (
            <>is still searching.</>
          )}{' '}
          That finished tree is its certificate of “no”.
          {ratio !== null && !running && (
            <>
              {' '}
              Going from {lastTwo[0].holes} to {lastTwo[1].holes} holes multiplied it by {ratio.toFixed(1)}, while the
              formula grew from {count(lastTwo[0].clauses)} clauses to {count(lastTwo[1].clauses)}.
            </>
          )}
        </DemoCallout>

        <DemoNote>
          The formula has a variable for every pair (pigeon i, hole j), a clause for each pigeon saying it sits somewhere,
          and a clause for each hole and each pair of pigeons saying they do not share it. Amber pigeons are your
          assignment; a rose hole or a rose-ringed waiting pigeon is a violated clause. The rose curve is measured by
          running this module’s DPLL solver on n = {MIN_HOLES} to {largest}; the sky curve is the size of the formula it
          was given. The measurement agrees with Haken’s theorem (see Go deeper) but small cases prove nothing about
          large ones, and it is a statement about this kind of proof, not about every kind.
        </DemoNote>
      </DemoControls>
    </>
  );
}
