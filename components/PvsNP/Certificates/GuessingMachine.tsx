'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  OptionGroup,
} from '@/components/shared/DemoControls';
import {
  COVER_CELLS,
  COVER_PIECES,
  EXACT_COVER,
  choicesTo,
  computationTree,
  pathTo,
  pieceCells,
  replayChoices,
  visitedByDepthFirst,
  widthByDepth,
  type ComputationTree,
  type TreeNode,
} from '@/lib/pnp/certificates';
import { BLANK, GUESS_PAIR } from '@/lib/pnp/turing';
import { INK, MONO, disc, label, pointerPos, useCanvas } from '../shared/canvas';
import { count } from './shared';

/**
 * The computation tree of a nondeterministic Turing machine, drawn whole and
 * then walked three ways: by a lucky guesser who goes straight to an
 * accepting leaf, by every branch at once, and by a deterministic machine
 * that has to try the branches one after another.
 */

const HEIGHT = 440;
const TREE_TOP = 24;
const STRIP = 104;
const MAX_BITS = 10;
const MAX_PIECES = 8;
/** The font `label` draws in, needed here to measure text before placing more beside it. */
const SANS = '12px ui-sans-serif, system-ui, sans-serif';

type Which = 'pair' | 'cover';
type Mode = 'lucky' | 'parallel' | 'search';

const WHICH_OPTIONS: Array<{ value: Which; label: string }> = [
  { value: 'pair', label: 'Guess a matching pair' },
  { value: 'cover', label: 'Guess an exact cover' },
];

const MODE_OPTIONS: Array<{ value: Mode; label: string; tone?: 'amber' | 'rose' }> = [
  { value: 'lucky', label: 'Lucky guesser', tone: 'amber' },
  { value: 'parallel', label: 'All at once' },
  { value: 'search', label: 'Deterministic simulation', tone: 'rose' },
];

/** The guesses on the way to a node: one digit for every step at which the machine had a choice. */
function guessesTo(tree: ComputationTree, id: number): string {
  const path = pathTo(tree, id);
  let out = '';
  for (let i = 0; i + 1 < path.length; i++) {
    if (tree.nodes[path[i]].children.length > 1) out += tree.nodes[path[i + 1]].choice;
  }
  return out;
}

function PieceGlyph({ symbol, size = 7 }: { symbol: string; size?: number }) {
  return (
    <svg width={COVER_CELLS * (size + 1) + 1} height={size + 2} aria-hidden="true" className="block">
      {pieceCells(symbol).map((on, i) => (
        <rect
          key={i}
          x={1 + i * (size + 1)}
          y={1}
          width={size}
          height={size}
          fill={on ? 'currentColor' : 'transparent'}
          stroke="currentColor"
          strokeOpacity={0.45}
          strokeWidth={1}
        />
      ))}
    </svg>
  );
}

function pieceName(symbol: string): string {
  const cells = pieceCells(symbol).flatMap((on, i) => (on ? [i + 1] : []));
  return cells.length === 1 ? `cell ${cells[0]}` : `cells ${cells.slice(0, -1).join(', ')} and ${cells[cells.length - 1]}`;
}

function drawPiece(ctx: CanvasRenderingContext2D, symbol: string, x: number, y: number, size: number, colour: string) {
  pieceCells(symbol).forEach((on, i) => {
    ctx.strokeStyle = INK.axis;
    ctx.lineWidth = 1;
    ctx.strokeRect(x + i * (size + 1) + 0.5, y + 0.5, size, size);
    if (on) {
      ctx.fillStyle = colour;
      ctx.fillRect(x + i * (size + 1) + 0.5, y + 0.5, size, size);
    }
  });
}

export function GuessingMachine() {
  const [which, setWhich] = useState<Which>('pair');
  const [pairInput, setPairInput] = useState('0111001');
  const [coverInput, setCoverInput] = useState('c3a596');
  const [mode, setMode] = useState<Mode>('parallel');
  /** Animation position; Infinity means "at the end". */
  const [t, setT] = useState(Infinity);
  const [playing, setPlaying] = useState(false);
  const [selected, setSelected] = useState<number | null>(null);
  const geometry = useRef<{ x: (n: TreeNode) => number; y: (n: TreeNode) => number } | null>(null);

  const machine = which === 'pair' ? GUESS_PAIR : EXACT_COVER;
  const input = which === 'pair' ? pairInput : coverInput;
  const tree = useMemo(() => computationTree(machine, input), [machine, input]);
  const luckyLeaf = tree.acceptingLeaves.length > 0 ? tree.acceptingLeaves[0] : null;
  const luckyPath = useMemo(() => (luckyLeaf === null ? [] : pathTo(tree, luckyLeaf)), [tree, luckyLeaf]);
  const visited = visitedByDepthFirst(tree);
  const widths = useMemo(() => widthByDepth(tree), [tree]);
  const tMax = mode === 'lucky' ? Math.max(0, luckyPath.length - 1) : mode === 'parallel' ? tree.depth : visited - 1;
  const now = Math.min(t, tMax);

  const running = playing && now < tMax;

  useEffect(() => {
    if (!running) return;
    const stride = mode === 'search' ? Math.max(1, Math.ceil(tMax / 160)) : 1;
    const id = window.setTimeout(() => setT(Math.min(tMax, now + stride)), mode === 'search' ? 45 : mode === 'parallel' ? 480 : 380);
    return () => window.clearTimeout(id);
  }, [running, now, tMax, mode]);

  const restart = (autoplay: boolean) => {
    setSelected(null);
    setT(autoplay ? 0 : Infinity);
    setPlaying(autoplay);
  };

  const luckySet = useMemo(() => new Set(luckyPath), [luckyPath]);
  const revealed = (node: TreeNode): boolean =>
    mode === 'lucky' ? luckySet.has(node.id) && node.depth <= now : mode === 'parallel' ? node.depth <= now : node.id <= now;

  const head = mode === 'lucky' ? (luckyPath[now] ?? null) : mode === 'search' ? Math.min(now, tree.nodes.length - 1) : null;
  const focus = selected !== null && selected < tree.nodes.length ? selected : head;
  const focusPath = useMemo(() => new Set(focus === null ? [] : pathTo(tree, focus)), [tree, focus]);
  const focusNode = focus === null ? null : tree.nodes[focus];

  const certificate = luckyLeaf === null ? null : guessesTo(tree, luckyLeaf);
  const replay = useMemo(
    () => (luckyLeaf === null ? null : replayChoices(machine, input, choicesTo(tree, luckyLeaf))),
    [machine, input, tree, luckyLeaf],
  );

  const canvasRef = useCanvas(
    (ctx, width, height) => {
      const left = 46;
      const right = 16;
      const top = TREE_TOP;
      const bottom = height - STRIP - 18;
      const leaves = tree.leaves.length;
      const x = (n: TreeNode) => (leaves <= 1 ? left + (width - left - right) / 2 : left + (n.x / (leaves - 1)) * (width - left - right));
      const y = (n: TreeNode) => top + (tree.depth === 0 ? 0 : (n.depth / tree.depth) * (bottom - top));
      geometry.current = { x, y };
      const dense = tree.nodes.length > 260;
      const rowHeight = tree.depth === 0 ? 0 : (bottom - top) / tree.depth;

      // What is read at each step, down the left-hand side.
      label(ctx, 'reads', 6, 10, INK.dim);
      for (let d = 0; d < Math.min(input.length, tree.depth); d++) {
        const yMid = top + (d + 0.5) * rowHeight;
        if (which === 'cover') drawPiece(ctx, input[d], 6, yMid - 3, 6, INK.text);
        else label(ctx, input[d], 14, yMid, INK.text, 'center', MONO);
      }

      const colour = mode === 'lucky' ? INK.witness : mode === 'search' ? INK.hard : 'rgba(226, 232, 240, 0.7)';
      // The whole tree, faintly; then what has been reached so far.
      for (const pass of ['ghost', 'shown', 'focus'] as const) {
        for (const node of tree.nodes) {
          if (node.parent < 0) continue;
          const on = revealed(node);
          const inFocus = selected !== null && focusPath.has(node.id);
          if (pass === 'ghost' ? on : pass === 'shown' ? !on : !inFocus) continue;
          const parent = tree.nodes[node.parent];
          ctx.strokeStyle = pass === 'ghost' ? INK.grid : pass === 'shown' ? colour : INK.accent;
          ctx.lineWidth = pass === 'ghost' ? 1 : pass === 'focus' ? 2.5 : mode === 'lucky' ? 2.5 : dense ? 1 : 1.5;
          ctx.beginPath();
          ctx.moveTo(x(parent), y(parent));
          ctx.lineTo(x(node), y(node));
          ctx.stroke();
        }
      }
      for (const node of tree.nodes) {
        const on = revealed(node);
        const px = x(node);
        const py = y(node);
        if (node.status === 'accept') {
          disc(ctx, px, py, on ? (dense ? 4 : 6) : 2, on ? INK.yes : INK.grid);
        } else if (node.status === 'reject') {
          if (on) disc(ctx, px, py, dense ? 1.6 : 3, INK.no);
          else if (!dense) disc(ctx, px, py, 1.5, INK.grid);
        } else if (on && (!dense || (mode === 'parallel' && node.depth === now))) {
          disc(ctx, px, py, mode === 'parallel' && node.depth === now ? (dense ? 2 : 4) : 2.5, mode === 'parallel' && node.depth === now ? INK.text : colour);
        }
      }
      if (focusNode) {
        ctx.strokeStyle = selected !== null ? INK.accent : INK.text;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x(focusNode), y(focusNode), 8, 0, 2 * Math.PI);
        ctx.stroke();
      }
      if (mode === 'parallel') {
        label(ctx, `${count(widths[now] ?? 0)} alive`, width - right, top + now * rowHeight - (now === 0 ? -14 : 12), INK.text, 'right');
      }

      // The configuration strip.
      const stripTop = height - STRIP;
      ctx.fillStyle = INK.panel;
      ctx.fillRect(0, stripTop, width, STRIP);
      if (!focusNode) {
        label(ctx, `After ${now} step${now === 1 ? '' : 's'}: ${count(widths[now] ?? 0)} configuration${widths[now] === 1 ? '' : 's'} side by side.`, 12, stripTop + 30, INK.text);
        label(ctx, 'Tap any node of the tree to see the configuration it stands for.', 12, stripTop + 54, INK.dim);
        return;
      }
      const config = focusNode.config;
      ctx.font = SANS;
      const stateColour = focusNode.status === 'accept' ? INK.yes : focusNode.status === 'reject' ? INK.hard : INK.text;
      label(ctx, `step ${focusNode.depth} · state`, 12, stripTop + 16, INK.dim);
      label(ctx, config.state, 12 + ctx.measureText(`step ${focusNode.depth} · state `).width + 6, stripTop + 16, stateColour, 'left', MONO);
      const guesses = guessesTo(tree, focusNode.id);
      label(ctx, guesses ? `guesses so far: ${guesses}` : 'no guesses yet', width - 12, stripTop + 16, INK.witness, 'right', MONO);
      const cells = input.length + 1;
      const cell = Math.min(34, (width - 24) / cells);
      const tapeLeft = 12;
      const tapeTop = stripTop + 36;
      for (let i = 0; i < cells; i++) {
        const symbol = config.tape.get(i) ?? BLANK;
        const cx = tapeLeft + i * cell;
        const isHead = config.head === i;
        ctx.fillStyle = isHead ? INK.accentSoft : 'rgba(10, 10, 26, 0.6)';
        ctx.fillRect(cx, tapeTop, cell - 2, 28);
        ctx.strokeStyle = isHead ? INK.accent : INK.axis;
        ctx.lineWidth = isHead ? 2 : 1;
        ctx.strokeRect(cx + 0.5, tapeTop + 0.5, cell - 3, 27);
        if (symbol === BLANK) continue;
        if (which === 'cover') {
          const size = Math.max(3, Math.min(6, (cell - 8) / COVER_CELLS - 1));
          drawPiece(ctx, symbol, cx + (cell - 2 - COVER_CELLS * (size + 1)) / 2, tapeTop + 14 - size / 2, size, INK.text);
        } else {
          label(ctx, symbol, cx + (cell - 2) / 2, tapeTop + 14, INK.text, 'center', MONO);
        }
      }
      ctx.font = SANS;
      if (which === 'cover') {
        // Which cells the pieces taken on this branch cover, and whether two of them overlap.
        const choices = choicesTo(tree, focusNode.id);
        const cover = new Array<number>(COVER_CELLS).fill(0);
        choices.forEach((choice, i) => {
          if (choice === 1 && i < input.length) pieceCells(input[i]).forEach((on, c) => (cover[c] += on ? 1 : 0));
        });
        label(ctx, 'covered so far', 12, tapeTop + 48, INK.dim);
        const startX = 12 + ctx.measureText('covered so far ').width + 12;
        cover.forEach((times, c) => {
          ctx.fillStyle = times === 0 ? 'rgba(10, 10, 26, 0.6)' : times === 1 ? INK.witness : INK.hard;
          ctx.fillRect(startX + c * 20, tapeTop + 39, 18, 18);
          ctx.strokeStyle = INK.axis;
          ctx.lineWidth = 1;
          ctx.strokeRect(startX + c * 20 + 0.5, tapeTop + 39.5, 17, 17);
        });
        if (cover.some((times) => times > 1)) label(ctx, 'two pieces overlap', startX + COVER_CELLS * 20 + 10, tapeTop + 48, INK.hard);
        else if (cover.every((times) => times === 1)) label(ctx, 'every cell exactly once', startX + COVER_CELLS * 20 + 10, tapeTop + 48, INK.yes);
      } else {
        label(ctx, 'The outlined cell is under the head.', 12, tapeTop + 48, INK.dim);
      }
    },
    [tree, mode, now, selected, focus, which, input],
  );

  const pick = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const g = geometry.current;
    if (!g) return;
    const [px, py] = pointerPos(e);
    let best: number | null = null;
    let bestDistance = 24;
    for (const node of tree.nodes) {
      const d = Math.hypot(g.x(node) - px, g.y(node) - py);
      if (d < bestDistance) {
        best = node.id;
        bestDistance = d;
      }
    }
    setSelected(best);
    if (best !== null) setPlaying(false);
  };

  const accepts = luckyLeaf !== null;
  const branches = tree.leaves.length;
  const done = now >= tMax;

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full cursor-pointer"
        style={{ height: HEIGHT }}
        onPointerDown={pick}
        role="img"
        aria-label={`The computation tree of the machine “${machine.name}” on this input: ${count(tree.nodes.length)} configurations, ${count(branches)} branches, ${count(tree.acceptingLeaves.length)} of which accept.`}
      />
      <DemoControls>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <OptionGroup
            aria-label="Machine"
            options={WHICH_OPTIONS}
            value={which}
            onValueChange={(next) => {
              setWhich(next);
              restart(false);
            }}
          />
          <OptionGroup
            aria-label="How to walk the tree"
            options={MODE_OPTIONS}
            value={mode}
            onValueChange={(next) => {
              setMode(next);
              restart(true);
            }}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <ActionButton
            primary
            onClick={() => {
              if (running) setPlaying(false);
              else {
                setSelected(null);
                if (done) setT(0);
                else setT(now);
                setPlaying(true);
              }
            }}
            disabled={tMax === 0}
          >
            {running ? 'Pause' : 'Play'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              setSelected(null);
              setPlaying(false);
              setT(Math.min(tMax, now + 1));
            }}
            disabled={done}
          >
            Step
          </ActionButton>
          <ActionButton
            onClick={() => {
              setSelected(null);
              setPlaying(false);
              setT(0);
            }}
          >
            Reset
          </ActionButton>
        </div>

        {which === 'pair' ? (
          <label className="block max-w-xs text-xs text-muted-foreground">
            Input: up to {MAX_BITS} symbols, each 0 or 1
            <input
              type="text"
              inputMode="numeric"
              autoComplete="off"
              value={pairInput}
              onChange={(e) => {
                setPairInput(e.target.value.replace(/[^01]/g, '').slice(0, MAX_BITS));
                restart(false);
              }}
              className="mt-1 block w-full rounded-md border bg-background px-3 py-1.5 font-mono text-base tracking-widest text-foreground outline-none focus:ring-2 focus:ring-ring"
            />
          </label>
        ) : (
          <div className="space-y-2">
            <div className="text-xs text-muted-foreground">
              Input: a row of up to {MAX_PIECES} pieces, each covering some of four cells. Tap a piece to add it to the row.
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {[...COVER_PIECES].reverse().map((symbol) => (
                <ActionButton
                  key={symbol}
                  aria-label={`Add the piece covering ${pieceName(symbol)}`}
                  disabled={coverInput.length >= MAX_PIECES}
                  onClick={() => {
                    setCoverInput(coverInput + symbol);
                    restart(false);
                  }}
                  className="px-2"
                >
                  <PieceGlyph symbol={symbol} />
                </ActionButton>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-muted-foreground">The row:</span>
              <span className="flex flex-wrap items-center gap-2 text-foreground">
                {coverInput.length === 0 ? (
                  <span className="text-xs text-muted-foreground">empty</span>
                ) : (
                  [...coverInput].map((symbol, i) => <PieceGlyph key={i} symbol={symbol} size={8} />)
                )}
              </span>
              <ActionButton
                onClick={() => {
                  setCoverInput(coverInput.slice(0, -1));
                  restart(false);
                }}
                disabled={coverInput.length === 0}
              >
                Remove last
              </ActionButton>
              <ActionButton
                onClick={() => {
                  setCoverInput('');
                  restart(false);
                }}
                disabled={coverInput.length === 0}
              >
                Empty the row
              </ActionButton>
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          <DemoStat value={count(tree.depth)} label="steps on the longest branch" tone="cyan" />
          <DemoStat value={count(branches)} label="branches (leaves of the tree)" />
          <DemoStat value={count(tree.acceptingLeaves.length)} label="branches that accept" tone="emerald" />
          <DemoStat
            value={`${count(visited)} of ${count(tree.nodes.length)}`}
            label="configurations a branch-by-branch search visits before it can answer"
            tone="rose"
          />
          <DemoStat
            value={certificate === null ? 'none' : certificate || '(empty)'}
            label="the lucky guesses: a certificate"
            tone="amber"
          />
        </div>

        <DemoCallout tone={mode === 'lucky' ? 'amber' : mode === 'search' ? 'rose' : accepts ? 'emerald' : 'cyan'}>
          {mode === 'lucky' ? (
            accepts && replay ? (
              <>
                The lucky guesser makes the guesses {certificate || '(none needed)'} and reaches accept in{' '}
                {count(luckyPath.length - 1)} steps, without ever looking at another branch. Written down, those guesses
                are a certificate: a machine that cannot guess at all, handed the list, replays the branch in{' '}
                {count(replay.configs.length - 1)} steps and {replay.accepted ? 'accepts' : 'rejects'}. That machine is the
                verifier from the bench above.
              </>
            ) : (
              <>
                No branch accepts, so there is no lucky guess to follow and the machine rejects this input. There is
                also nothing short to hand a sceptic: being sure meant looking at all {count(branches)} branches.
              </>
            )
          ) : mode === 'parallel' ? (
            <>
              After {count(now)} step{now === 1 ? '' : 's'} there {widths[now] === 1 ? 'is 1 configuration' : `are ${count(widths[now] ?? 0)} configurations side by side`}.
              The machine accepts if <em>any</em> branch ends in accept (emerald){accepts ? ', and here one does' : '; here none does'}.{' '}
              {which === 'cover' ? (
                <>
                  Every piece doubles the number of branches: {count(input.length)} piece{input.length === 1 ? '' : 's'}, 2<sup>{input.length}</sup> ={' '}
                  {count(branches)} {branches === 1 ? 'leaf' : 'leaves'}, one for each subset of the row.
                </>
              ) : (
                <>
                  This machine makes one real guess, where the pair starts, so an input of {count(input.length)} symbols
                  has only {count(branches)} {branches === 1 ? 'branch' : 'branches'}. Switch to the exact-cover machine to see a tree that doubles.
                </>
              )}
            </>
          ) : (
            <>
              A deterministic machine has no branches to spare, so it tries them one after another, backing up at each
              reject. It has visited {count(Math.min(now + 1, tree.nodes.length))} of the {count(tree.nodes.length)}{' '}
              configurations
              {done ? (accepts ? ' and has just found an accepting branch.' : ', every branch rejected, and only now can it say no.') : '.'}{' '}
              {which === 'cover' && <>Add one more piece to the row and this tree, and the worst case of this search, doubles.</>}
            </>
          )}
        </DemoCallout>

        <DemoNote>
          Each dot is a configuration: a state, a tape and a head position. Time runs downwards; the path forks where the
          rule table offers two options. Amber is the certificate (the list of guesses, 0 for the first option and 1 for
          the second), rose is deterministic search, emerald leaves accept. The pair machine accepts when some symbol
          equals the one three cells to its right; the exact-cover machine guesses skip (0) or take (1) at each piece and
          accepts when the pieces it took cover all four cells exactly once. Both are toys: each of these two languages
          can also be decided quickly without guessing, the second because there are only four cells to keep track of.
          With an unlimited number of cells, exact cover is NP-complete (it is on Karp’s 1972 list), and no fast
          deterministic method is known. Inputs are capped at {MAX_BITS} symbols and {MAX_PIECES} pieces (a tree of 767
          configurations).
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
