'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

// ---------------------------------------------------------------------------
// Books: a spine and its pages
// ---------------------------------------------------------------------------
// A book is a red clique S (the spine) together with a set T (the pages), every
// one of which is joined in red to every vertex of the spine. This demo builds
// one greedily on an actual random colouring — the spine really is a red clique
// and the pages really are common red neighbours — so the sizes on screen are
// measured, not asserted. What it is *not* is the proof: the real algorithm
// spends most of its effort on steps that are invisible here. See the caption.
// ---------------------------------------------------------------------------

const N = 160;
const COLS = 16;
const ROWS = 10;

const W = 700;
const H = 380;

const SPINE_X = 96;
const SPINE_TOP = 82;
const SPINE_GAP = 19;
/** Vertical room the spine has to grow into before it starts compressing. */
const SPINE_BAND = 200;
const MAX_SPINE = 20;

const GRID_X = 286;
const GRID_Y = 62;
const GRID_STEP = 25;

/** How many spine-to-page lines to actually draw before the wedge takes over. */
const MAX_LINES = 12;

const STEP_MS = 950;

interface BookStep {
  spine: number[];
  pages: number[];
  /** Red density among pairs inside the current page set. */
  density: number;
}

function seededRandom(seed: number): () => number {
  let state = seed >>> 0 || 1;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

/** Symmetric red/blue colouring of K_N, stored as a flat N×N byte matrix. */
function buildColouring(seed: number, redFraction: number): Uint8Array {
  const random = seededRandom(seed);
  const red = new Uint8Array(N * N);
  for (let i = 0; i < N; i++) {
    for (let j = i + 1; j < N; j++) {
      const value = random() < redFraction ? 1 : 0;
      red[i * N + j] = value;
      red[j * N + i] = value;
    }
  }
  return red;
}

function densityOf(red: Uint8Array, set: number[]): number {
  if (set.length < 2) return 0;
  let count = 0;
  for (let a = 0; a < set.length; a++)
    for (let b = a + 1; b < set.length; b++) count += red[set[a] * N + set[b]];
  return (2 * count) / (set.length * (set.length - 1));
}

/**
 * Grow a book greedily: repeatedly move the page with the most red neighbours
 * among the remaining pages onto the spine, and keep only its red neighbours.
 */
function growBook(red: Uint8Array): BookStep[] {
  let pages = Array.from({ length: N }, (_, i) => i);
  const spine: number[] = [];
  const steps: BookStep[] = [
    { spine: [], pages: [...pages], density: densityOf(red, pages) },
  ];

  while (pages.length > 1 && spine.length < MAX_SPINE) {
    let bestVertex = pages[0];
    let bestDegree = -1;
    for (const v of pages) {
      let degree = 0;
      for (const u of pages) if (u !== v) degree += red[v * N + u];
      if (degree > bestDegree) {
        bestDegree = degree;
        bestVertex = v;
      }
    }
    spine.push(bestVertex);
    pages = pages.filter((u) => u !== bestVertex && red[bestVertex * N + u] === 1);
    steps.push({
      spine: [...spine],
      pages: [...pages],
      density: densityOf(red, pages),
    });
    if (pages.length === 0) break;
  }
  return steps;
}

const gridX = (v: number) => GRID_X + (v % COLS) * GRID_STEP;
const gridY = (v: number) => GRID_Y + Math.floor(v / COLS) * GRID_STEP;

export function BookAlgorithm() {
  const [seed, setSeed] = useState(11);
  const [redFraction, setRedFraction] = useState(0.5);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const timerRef = useRef<number | null>(null);

  const steps = useMemo(() => {
    const red = buildColouring(seed * 2654435761, redFraction);
    return growBook(red);
  }, [seed, redFraction]);

  useEffect(() => {
    setIndex(0);
    setPlaying(false);
  }, [steps]);

  useEffect(() => {
    if (!playing) return;
    if (index >= steps.length - 1) {
      setPlaying(false);
      return;
    }
    timerRef.current = window.setTimeout(
      () => setIndex((i) => Math.min(steps.length - 1, i + 1)),
      STEP_MS,
    );
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      timerRef.current = null;
    };
  }, [playing, index, steps.length]);

  const step = steps[Math.min(index, steps.length - 1)];
  const pageSet = useMemo(() => new Set(step.pages), [step]);
  const spineSet = useMemo(() => new Set(step.spine), [step]);

  const drawnPages = step.pages.filter(
    (_, i) => i % Math.max(1, Math.ceil(step.pages.length / MAX_LINES)) === 0,
  );

  const togglePlay = useCallback(() => {
    setPlaying((was) => {
      if (was) return false;
      if (index >= steps.length - 1) setIndex(0);
      return true;
    });
  }, [index, steps.length]);

  // Fix the spacing from the run's final spine length so the drawing does not
  // jump around while it animates.
  const finalSpine = steps[steps.length - 1].spine.length;
  const spineGap =
    finalSpine > 1 ? Math.min(SPINE_GAP, SPINE_BAND / (finalSpine - 1)) : SPINE_GAP;
  const spineY = (k: number) => SPINE_TOP + k * spineGap;

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 border-b border-border bg-muted/50">
        <span className="text-sm font-medium text-foreground/80">
          Growing a book
        </span>
        <span className="font-mono text-sm text-module">
          spine {step.spine.length} · pages {step.pages.length}
        </span>
      </div>

      <div className="w-full bg-[#12070c] overflow-x-auto">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="block w-full"
          style={{ minWidth: 380 }}
          role="img"
          aria-label={`A book with a spine of ${step.spine.length} vertices and ${step.pages.length} pages`}
        >
          {/* the wedge suggesting every spine-to-page edge */}
          {step.spine.length > 0 && step.pages.length > 0 && (
            <polygon
              points={`${SPINE_X + 8},${spineY(0) - 8} ${SPINE_X + 8},${spineY(step.spine.length - 1) + 8} ${GRID_X - 14},${GRID_Y + ROWS * GRID_STEP} ${GRID_X - 14},${GRID_Y - 12}`}
              fill="rgba(244,63,94,0.07)"
            />
          )}

          {/* a sample of the red edges from spine to pages */}
          {step.spine.map((s, k) =>
            drawnPages.map((p) => (
              <line
                key={`${s}-${p}`}
                x1={SPINE_X + 6}
                y1={spineY(k)}
                x2={gridX(p)}
                y2={gridY(p)}
                stroke="#fb7185"
                strokeOpacity={0.16}
                strokeWidth={1}
              />
            )),
          )}

          {/* the spine, a red clique */}
          {step.spine.map((s, k) => (
            <g key={`spine-${s}`}>
              {k > 0 && (
                <line
                  x1={SPINE_X}
                  y1={spineY(k - 1)}
                  x2={SPINE_X}
                  y2={spineY(k)}
                  stroke="#f43f5e"
                  strokeWidth={2.5}
                />
              )}
              <circle cx={SPINE_X} cy={spineY(k)} r={6} fill="#fda4af" />
            </g>
          ))}
          {step.spine.length === 0 && (
            <text x={SPINE_X - 30} y={SPINE_TOP} fontSize="10" fill="#8b7580">
              spine empty
            </text>
          )}

          <text x={SPINE_X - 34} y={54} fontSize="10" fill="#fda4af">
            spine — a red clique
          </text>
          <text x={GRID_X} y={54} fontSize="10" fill="#fb7185">
            pages — joined in red to every spine vertex
          </text>

          {/* every vertex, in a fixed slot */}
          {Array.from({ length: N }, (_, v) => {
            const inSpine = spineSet.has(v);
            const inPages = pageSet.has(v);
            return (
              <circle
                key={v}
                cx={gridX(v)}
                cy={gridY(v)}
                r={inPages ? 5 : inSpine ? 5 : 3}
                fill={inPages ? '#fb7185' : inSpine ? '#fda4af' : '#3f2b33'}
                stroke={inSpine ? '#f43f5e' : 'none'}
                strokeWidth={1.5}
              />
            );
          })}

          <text x={GRID_X} y={H - 22} fontSize="10" fill="#8b7580">
            {step.pages.length} of {N} vertices are still common red neighbours
          </text>
          <text x={GRID_X} y={H - 8} fontSize="10" fill="#8b7580">
            red density among them: {(step.density * 100).toFixed(1)}%
          </text>
        </svg>
      </div>

      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <ActionButton primary onClick={togglePlay}>
            {playing ? 'Pause' : index >= steps.length - 1 ? 'Replay' : 'Play'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              setPlaying(false);
              setIndex((i) => Math.min(steps.length - 1, i + 1));
            }}
          >
            Step
          </ActionButton>
          <RangeInput
            min={0}
            max={steps.length - 1}
            step={1}
            value={index}
            onChange={(e) => {
              setPlaying(false);
              setIndex(Number(e.target.value));
            }}
            className="flex-1 min-w-[140px]"
            aria-label="Step through the book construction"
          />
          <ActionButton onClick={() => setSeed((s) => s + 1)}>
            New colouring
          </ActionButton>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="text-xs text-muted-foreground">
            Fraction of edges coloured red
          </label>
          <RangeInput
            min={35}
            max={80}
            step={1}
            value={Math.round(redFraction * 100)}
            onChange={(e) => setRedFraction(Number(e.target.value) / 100)}
            className="flex-1 min-w-[140px]"
            aria-label="Red density of the underlying colouring"
          />
          <span className="font-mono text-xs text-foreground/80 w-10 text-right">
            {(redFraction * 100).toFixed(0)}%
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
          <div>
            <div className="text-xs text-muted-foreground">Spine</div>
            <div className="font-mono text-lg font-semibold text-module">
              {step.spine.length}
            </div>
          </div>
          <div>
            <div className="text-xs text-muted-foreground">Pages</div>
            <div className="font-mono text-lg font-semibold text-orange-600 dark:text-orange-400">
              {step.pages.length}
            </div>
          </div>
          <div>
            <div className="text-xs text-muted-foreground">
              Pages kept per step
            </div>
            <div className="font-mono text-lg font-semibold text-foreground">
              {index === 0
                ? '—'
                : `${((step.pages.length / Math.max(1, steps[index - 1].pages.length)) * 100).toFixed(0)}%`}
            </div>
          </div>
          <div>
            <div className="text-xs text-muted-foreground">
              Final spine
            </div>
            <div className="font-mono text-lg font-semibold text-foreground">
              {steps[steps.length - 1].spine.length}
            </div>
          </div>
        </div>

        <p className="text-sm text-foreground/80">
          Each step promotes one page onto the spine and throws away every vertex
          not joined to it in red. Roughly a{' '}
          {(redFraction * 100).toFixed(0)}% fraction of the pages survives, so the
          page count decays geometrically and the spine reaches about
          log(N)/log(1/{redFraction.toFixed(2)}) ≈{' '}
          {Math.round(Math.log(N) / Math.log(1 / redFraction))} vertices. Push the
          red fraction up and the spine grows sharply — which is the entire
          reason the real algorithm works so hard to keep the density high.
        </p>

        <p className="text-xs text-gray-500">
          <strong>This is a schematic, not the proof.</strong> The real book
          algorithm of Campos, Griffiths, Morris and Sahasrabudhe interleaves
          steps of this kind with two others: a blue step, taken when the chosen
          vertex has too few red neighbours, and a density-boost step that
          deliberately discards part of the page set to raise the red density
          inside it. The 4ᵏ → 3.993ᵏ saving comes entirely from proving that the
          density can be made to drift upward faster than the blue steps waste
          it, on an adversarial colouring rather than a random one. Nothing on
          this screen establishes that; it only shows you the object the argument
          is about.
        </p>
      </div>
    </div>
  );
}
