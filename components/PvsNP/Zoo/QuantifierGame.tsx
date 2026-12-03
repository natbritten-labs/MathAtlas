'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
  ToggleButton,
} from '@/components/shared/DemoControls';
import { clauseSatisfied, formatClause, mulberry32, subscript, type Clause } from '@/lib/complexity/cnf';
import {
  NODE_ACTIVE,
  NODE_FALSE,
  NODE_TRUE,
  NODE_UNVISITED,
  QbfSearch,
  alternatingPrefix,
  bestMove,
  classifyPrefix,
  gameValue,
  randomQbf,
  type Qbf,
  type Quantifier,
} from '@/lib/pnp/zoo';
import { INK, disc, label, useAnimationLoop, useCanvas } from '../shared/canvas';
import { count } from './shared';

/**
 * A quantified Boolean formula played as a game. The reader takes one side
 * and a perfect opponent the other; beside the board, a depth-first search
 * evaluates the whole game tree, counting the nodes it visits (exponential)
 * and the depth of its stack (never more than the number of variables).
 */

/** Clauses per formula, chosen so that neither player wins most random games. */
const CLAUSES: Record<number, number> = { 4: 5, 5: 8, 6: 9 };
const SEED: Record<number, number> = { 4: 4000, 5: 8, 6: 6000 };
const SIZES = [4, 5, 6].map((n) => ({ value: n, label: `${n} variables` }));
const SIDES: Array<{ value: Quantifier; label: string; tone: 'violet' | 'teal' }> = [
  { value: 'E', label: 'Play ∃: make it true', tone: 'violet' },
  { value: 'A', label: 'Play ∀: make it false', tone: 'teal' },
];

const NO_MOVES: boolean[] = [];
const SYMBOL: Record<Quantifier, string> = { E: '∃', A: '∀' };
const PLAYER_INK: Record<Quantifier, string> = { E: INK.prover, A: INK.verifier };

function clauseState(clause: Clause, values: readonly boolean[]): 'true' | 'false' | 'open' {
  const assignment = [false, ...values];
  if (clauseSatisfied(clause.filter((lit) => Math.abs(lit) <= values.length), assignment)) return 'true';
  return clause.every((lit) => Math.abs(lit) <= values.length) ? 'false' : 'open';
}

export function QuantifierGame() {
  const [n, setN] = useState(5);
  const [index, setIndex] = useState(0);
  const [prefix, setPrefix] = useState<Quantifier[]>(() => alternatingPrefix(5, 4, 'E'));
  const [side, setSide] = useState<Quantifier>('E');
  const [shortCircuit, setShortCircuit] = useState(true);
  const [game, setGame] = useState<{ qbf: Qbf | null; values: boolean[] }>({ qbf: null, values: [] });
  const [animated, setAnimated] = useState<{ qbf: Qbf; shortCircuit: boolean; id: number } | null>(null);
  const [playing, setPlaying] = useState(false);
  const [, setTick] = useState(0);
  const pending = useRef(0);

  const formula = useMemo(
    () => randomQbf(alternatingPrefix(n, n - 1, 'E'), CLAUSES[n], mulberry32(SEED[n] + 31 * index)).formula,
    [n, index],
  );
  const qbf = useMemo<Qbf>(() => ({ prefix, formula }), [prefix, formula]);
  const animating = animated !== null && animated.qbf === qbf && animated.shortCircuit === shortCircuit;
  const search = useMemo(() => {
    const s = new QbfSearch(qbf, shortCircuit);
    return animating ? s : s.finish();
    // `animated` is listed so that pressing Play again builds a fresh search.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [qbf, shortCircuit, animating, animated]);

  const values = game.qbf === qbf ? game.values : NO_MOVES;
  const over = values.length === n;
  const mover = over ? null : prefix[values.length];
  const rootValue = useMemo(() => gameValue(qbf), [qbf]);
  const valueHere = useMemo(() => gameValue(qbf, values), [qbf, values]);
  const info = classifyPrefix(prefix);
  const totalNodes = 2 ** (n + 1) - 1;

  // The perfect opponent replies after a short pause.
  useEffect(() => {
    if (over || mover === side) return;
    const id = window.setTimeout(() => {
      setGame({ qbf, values: [...values, bestMove(qbf, values).move] });
    }, 650);
    return () => window.clearTimeout(id);
  }, [over, mover, side, qbf, values]);

  useAnimationLoop((dt) => {
    pending.current += dt * (n >= 6 ? 26 : n === 5 ? 14 : 8);
    while (pending.current >= 1) {
      pending.current -= 1;
      if (!search.step()) {
        setPlaying(false);
        break;
      }
    }
    setTick((t) => t + 1);
  }, playing && animating);

  const restartSearch = (play: boolean) => {
    pending.current = 0;
    setAnimated({ qbf, shortCircuit, id: (animated?.id ?? 0) + 1 });
    setPlaying(play);
  };

  const stepSearch = () => {
    setPlaying(false);
    if (!animating || search.done) {
      restartSearch(false);
      return;
    }
    search.step();
    setTick((t) => t + 1);
  };

  const changeSize = (next: number) => {
    setN(next);
    setPrefix(alternatingPrefix(next, next - 1, 'E'));
    setPlaying(false);
  };

  const flip = (i: number) => {
    setPrefix((p) => p.map((q, j) => (j === i ? (q === 'E' ? 'A' : 'E') : q)));
    setPlaying(false);
  };

  const canvasRef = useCanvas(
    (ctx, width, height) => {
      const marginLeft = 58;
      const top = 18;
      const bottom = 16;
      const levelY = (d: number) => top + (d * (height - top - bottom)) / n;
      const nodeX = (d: number, i: number) => marginLeft + ((i + 0.5) / 2 ** d) * (width - marginLeft - 6);
      const radius = (d: number) => Math.max(1.6, Math.min(7, (width - marginLeft - 6) / 2 ** d / 2 - 1));
      const stack = new Set(search.stack);
      // The path of the game so far, as heap indices.
      const played: number[] = [1];
      for (const v of values) played.push(2 * played[played.length - 1] + (v ? 1 : 0));

      for (let d = 0; d <= n; d++) {
        const text = d < n ? `${SYMBOL[prefix[d]]}x${subscript(d + 1)} ${prefix[d] === 'E' ? 'or' : 'and'}` : 'φ';
        label(ctx, text, 6, levelY(d), d < n ? PLAYER_INK[prefix[d]] : INK.dim);
      }
      // Edges first.
      for (let d = 1; d <= n; d++) {
        for (let i = 0; i < 2 ** d; i++) {
          const heap = 2 ** d + i;
          const onStack = stack.has(heap) && stack.has(heap >> 1);
          const visited = search.status[heap] !== NODE_UNVISITED;
          ctx.strokeStyle = onStack ? INK.easy : visited ? INK.muted : INK.grid;
          ctx.lineWidth = onStack ? 2.6 : 1;
          ctx.beginPath();
          ctx.moveTo(nodeX(d - 1, i >> 1), levelY(d - 1));
          ctx.lineTo(nodeX(d, i), levelY(d));
          ctx.stroke();
        }
      }
      // The moves played so far.
      ctx.save();
      ctx.strokeStyle = INK.witness;
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      played.forEach((heap, d) => {
        const x = nodeX(d, heap - 2 ** d);
        if (d === 0) ctx.moveTo(x, levelY(d));
        else ctx.lineTo(x, levelY(d));
      });
      ctx.stroke();
      ctx.restore();
      for (let d = 0; d <= n; d++) {
        const r = radius(d);
        for (let i = 0; i < 2 ** d; i++) {
          const heap = 2 ** d + i;
          const status = search.status[heap];
          const x = nodeX(d, i);
          const y = levelY(d);
          if (played[d] === heap) {
            ctx.strokeStyle = INK.witness;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(x, y, r + 3, 0, 2 * Math.PI);
            ctx.stroke();
          }
          if (status === NODE_UNVISITED) {
            disc(ctx, x, y, r, INK.background);
            ctx.strokeStyle = INK.axis;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.arc(x, y, r, 0, 2 * Math.PI);
            ctx.stroke();
          } else {
            disc(ctx, x, y, r, status === NODE_ACTIVE ? INK.easy : status === NODE_TRUE ? INK.yes : status === NODE_FALSE ? INK.hard : INK.muted);
          }
        }
      }
    },
    [search, search.nodes, values, prefix, n],
  );

  const stackValues = search.stack.slice(1).map((heap) => heap % 2 === 1);
  const lost = over && valueHere !== (side === 'E');
  const falsified = over ? formula.clauses.find((c) => clauseState(c, values) === 'false') : undefined;

  return (
    <DemoFrame>
      <div style={{ background: INK.background }} className="grid gap-4 p-3 sm:p-4 md:grid-cols-2">
        <div className="space-y-3">
          <div>
            <div className="mb-1 text-[11px]" style={{ color: INK.dim }}>
              The sentence. Tap a quantifier to flip it.
            </div>
            <div className="flex flex-wrap items-stretch gap-1.5">
              {prefix.map((q, i) => {
                const set = i < values.length;
                const next = i === values.length;
                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() => flip(i)}
                    aria-label={`Variable ${i + 1}: ${q === 'E' ? 'there exists' : 'for all'}. Tap to flip the quantifier.`}
                    className="min-w-[44px] rounded-md border px-2 py-1 text-center font-mono text-sm"
                    style={{
                      borderColor: PLAYER_INK[q],
                      color: PLAYER_INK[q],
                      background: next ? INK.accentSoft : INK.panel,
                    }}
                  >
                    <span className="block text-base font-semibold">
                      {SYMBOL[q]}x<sub>{i + 1}</sub>
                    </span>
                    <span className="block text-[11px]" style={{ color: set ? INK.witness : INK.dim }}>
                      {set ? (values[i] ? 'true' : 'false') : '·'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div className="mb-1 text-[11px]" style={{ color: INK.dim }}>
              φ: all {formula.clauses.length} clauses must hold
            </div>
            <div className="flex flex-wrap gap-1.5">
              {formula.clauses.map((clause, i) => {
                const state = clauseState(clause, values);
                return (
                  <span
                    key={i}
                    className="rounded-md border px-2 py-1 font-mono text-[13px]"
                    title={formatClause(clause)}
                    style={{
                      borderColor: state === 'true' ? INK.yes : state === 'false' ? INK.hard : INK.axis,
                      background: state === 'true' ? INK.yesSoft : state === 'false' ? INK.hardSoft : 'transparent',
                    }}
                  >
                    {clause.map((lit, j) => {
                      const v = Math.abs(lit);
                      const assigned = v <= values.length;
                      const truth = assigned && values[v - 1] === lit > 0;
                      return (
                        <React.Fragment key={j}>
                          {j > 0 && <span style={{ color: INK.dim }}> ∨ </span>}
                          <span
                            style={{
                              color: !assigned ? INK.text : truth ? INK.yes : INK.dim,
                              textDecoration: assigned && !truth ? 'line-through' : undefined,
                            }}
                          >
                            {lit < 0 ? '¬' : ''}x<sub>{v}</sub>
                          </span>
                        </React.Fragment>
                      );
                    })}
                  </span>
                );
              })}
            </div>
          </div>

          <div className="flex min-h-[40px] flex-wrap items-center gap-2" aria-live="polite">
            {over ? (
              <span className="text-sm font-semibold" style={{ color: valueHere ? INK.prover : INK.verifier }}>
                {valueHere ? 'Every clause holds: ∃ wins.' : 'A clause is false: ∀ wins.'}
              </span>
            ) : mover === side ? (
              <>
                <span className="text-sm" style={{ color: PLAYER_INK[side] }}>
                  Your move as {SYMBOL[side]}: x<sub>{values.length + 1}</sub> =
                </span>
                {[false, true].map((b) => (
                  <ActionButton key={String(b)} primary tone={side === 'E' ? 'violet' : 'teal'} onClick={() => setGame({ qbf, values: [...values, b] })}>
                    {b ? 'true' : 'false'}
                  </ActionButton>
                ))}
              </>
            ) : (
              <span className="text-sm" style={{ color: PLAYER_INK[mover ?? 'E'] }}>
                {SYMBOL[mover ?? 'E']} is choosing x<sub>{values.length + 1}</sub> …
              </span>
            )}
            {values.length > 0 && <ActionButton onClick={() => setGame({ qbf, values: [] })}>Restart game</ActionButton>}
          </div>
        </div>

        <div>
          <div className="mb-1 text-[11px]" style={{ color: INK.dim }}>
            The game tree, evaluated depth first (left branch false, right branch true)
          </div>
          <canvas
            ref={canvasRef}
            className="block h-[300px] w-full rounded-lg"
            role="img"
            aria-label={`Game tree with ${count(totalNodes)} nodes; ${count(search.nodes)} visited, stack depth ${search.depth}.`}
          />
          <div className="mt-2 flex flex-wrap items-center gap-1 font-mono text-[11px]" style={{ color: INK.dim }}>
            <span>stack:</span>
            {Array.from({ length: n }, (_, i) => (
              <span
                key={i}
                className="rounded px-1.5 py-0.5"
                style={{
                  background: i < stackValues.length ? INK.easySoft : INK.panel,
                  color: i < stackValues.length ? INK.easy : INK.muted,
                }}
              >
                x<sub>{i + 1}</sub>={i < stackValues.length ? (stackValues[i] ? '1' : '0') : '·'}
              </span>
            ))}
          </div>
        </div>
      </div>

      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup aria-label="Which player you are" options={SIDES} value={side} onValueChange={setSide} />
          <OptionGroup aria-label="Number of variables" options={SIZES} value={n} onValueChange={changeSize} />
        </div>
        <LabeledSlider
          label="Number of alternations between ∃ and ∀"
          value={info.blocks - 1}
          min={0}
          max={n - 1}
          onValueChange={(k) => {
            setPrefix(alternatingPrefix(n, k, prefix[0]));
            setPlaying(false);
          }}
        />
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton
            primary
            onClick={() => {
              if (playing) setPlaying(false);
              else if (!animating || search.done) restartSearch(true);
              else setPlaying(true);
            }}
          >
            {playing ? 'Pause' : animating && !search.done ? 'Play' : 'Play the search'}
          </ActionButton>
          <ActionButton onClick={stepSearch}>Step</ActionButton>
          <ActionButton
            onClick={() => {
              setPlaying(false);
              setAnimated(null);
            }}
            disabled={!animating}
          >
            Show result
          </ActionButton>
          <ToggleButton pressed={shortCircuit} onPressedChange={setShortCircuit}>
            Stop a level once it is decided
          </ToggleButton>
          <ActionButton
            onClick={() => {
              setIndex((i) => i + 1);
              setPlaying(false);
            }}
          >
            New formula
          </ActionButton>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${count(search.nodes)} of ${count(totalNodes)}`} label="tree nodes visited: time, up to 2^(n+1) − 1" tone="rose" />
          <DemoStat value={`${search.maxDepth} of ${n}`} label="deepest the stack has been: memory, never more than n" tone="cyan" />
          <DemoStat
            value={info.name}
            label={
              info.blocks === 1
                ? info.side === 'Σ'
                  ? 'class of this prefix: only ∃, which is satisfiability'
                  : 'class of this prefix: only ∀, “true for every assignment?”'
                : `class of this prefix: ${info.blocks} blocks, level ${info.blocks} of the polynomial hierarchy`
            }
          />
          <DemoStat
            value={search.done ? (search.value ? 'true' : 'false') : '…'}
            label={search.done ? `the sentence, so ${search.value ? '∃' : '∀'} wins with perfect play` : 'value of the sentence'}
            tone={search.done ? (search.value ? 'violet' : 'teal') : undefined}
          />
        </div>

        <DemoCallout tone={over ? (lost ? 'rose' : 'emerald') : 'indigo'}>
          {over && falsified ? (
            <>
              {formatClause(falsified)} came out false, so ∀ wins this play.{' '}
              {side === 'E' ? (
                rootValue ? (
                  <>
                    The root of the tree is true, though: ∃ had a winning line from the start. Follow emerald nodes down
                    the tree to find it, then restart the game.
                  </>
                ) : (
                  <>
                    Nothing you chose could have changed that: the root of the tree is false, which is exactly what it
                    means for the sentence to be false. Swap sides, or flip a quantifier and see who wins then.
                  </>
                )
              ) : (
                <>You had the winning side or found a slip; the root of the tree says the sentence is {rootValue ? 'true' : 'false'}.</>
              )}
            </>
          ) : over ? (
            <>
              Every clause holds, so ∃ wins this play.{' '}
              {side === 'A' ? (
                rootValue ? (
                  <>
                    Nothing you chose could have changed that: the root of the tree is true, which is exactly what it
                    means for the sentence to be true. Swap sides, or flip a quantifier and see who wins then.
                  </>
                ) : (
                  <>
                    The root of the tree is false, though: ∀ had a winning line from the start. Follow rose nodes down
                    the tree to find it, then restart the game.
                  </>
                )
              ) : (
                <>The root of the tree says the sentence is {rootValue ? 'true' : 'false'}.</>
              )}
            </>
          ) : animating && !search.done ? (
            <>
              The search is {search.depth} levels down, holding one node per level in memory (sky) while the count of
              nodes visited climbs. When it backs up, the memory it used below is reused for the next branch. Time
              cannot be reused; space can.
            </>
          ) : (
            <>
              You are {SYMBOL[side]}. {side === 'E' ? 'Choose your variables so that every clause ends up true' : 'Choose your variables so that some clause ends up false'}
              ; the other player moves against you, perfectly. The tree on the right has already been searched: it took{' '}
              {count(search.nodes)} node visits to learn who wins, and a stack only {search.maxDepth} deep. Press Play
              the search to watch, or add a variable and see which of the two numbers doubles.
            </>
          )}
        </DemoCallout>

        <DemoNote>
          Violet is ∃, teal is ∀. In the tree an ∃ level is an OR of its two children and a ∀ level an AND; a node is
          emerald once it is known to be true and rose once false; the sky path is the stack; the dashed amber path is
          the game you are playing. The class shown is for this shape of prefix around an arbitrary formula: with only
          a fixed number of alternations the question sits in the polynomial hierarchy, and with as many as there are
          variables it is PSPACE-complete. This toy has at most 6 variables and writes φ as clauses, which makes a
          final ∀ block easy to remove (just delete its literals), so the hard cases end in ∃. With early stopping off
          the search visits all 2<sup>n+1</sup> − 1 nodes; either way, counts on trees this small show the shape of
          the growth and prove nothing about large n.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
