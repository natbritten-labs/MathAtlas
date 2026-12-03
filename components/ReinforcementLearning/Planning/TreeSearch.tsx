'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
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
import { COLS, Connect4, DRAW, ROWS, winningLine, type Player } from '@/lib/rl/connect4';
import { MCTS, type MCTSNode } from '@/lib/rl/mcts';
import { INK, MONO, SERIES, disc, label, pointerPos, useAnimationLoop, useCanvas, useTrainingLoop, valueColor } from '../shared/canvas';
import { useInView } from '../Bellman/helpers';

/**
 * Connect Four against Monte Carlo tree search (UCT with random playouts).
 *
 * The board canvas also carries per-column bars under the board: the share of
 * root visits (bar height) and the estimated win rate (number) for each move.
 * Below, an icicle diagram of the search tree: each row is one ply deeper, each
 * node's width is proportional to its visits, its colour is the win rate from
 * the point of view of the player who made that move, and the principal
 * variation is outlined. The search runs in slices on animation frames, paced
 * so the tree can be watched growing ("Watch it think") or flat out.
 */

const ORANGE = INK.agent;
const BLUE = SERIES[0];

type Mode = 'human' | 'match';
const MODE_OPTIONS: { value: Mode; label: string }[] = [
  { value: 'human', label: 'You against MCTS' },
  { value: 'match', label: 'MCTS against MCTS' },
];

const SIM_MIN = 100;
const SIM_MAX = 20000;
const simsFromSlider = (k: number) => {
  const v = SIM_MIN * (SIM_MAX / SIM_MIN) ** k;
  return v < 1000 ? Math.round(v / 10) * 10 : Math.round(v / 100) * 100;
};
const sliderFromSims = (s: number) => Math.log(s / SIM_MIN) / Math.log(SIM_MAX / SIM_MIN);

/** Seconds a search takes in "watch it think" mode. */
const WATCH_SECONDS = 1.4;
const DROP_MS_PER_ROW = 55;

interface Drop {
  col: number;
  row: number;
  player: Player;
  t0: number;
}

interface Score {
  orange: number;
  blue: number;
  draws: number;
}

/** Geometry shared by drawing and pointer handling. */
function boardGeometry(w: number, h: number) {
  const barsH = 92;
  const pad = 10;
  const cell = Math.floor(Math.min((w - 2 * pad) / COLS, (h - barsH - 2 * pad) / ROWS));
  const bw = cell * COLS;
  const bh = cell * ROWS;
  const ox = Math.floor((w - bw) / 2);
  const oy = pad;
  return { cell, ox, oy, bw, bh, barsTop: oy + bh + 8, barsH: barsH - 16 };
}

function fmtPct(v: number): string {
  return `${Math.round(v * 100)}%`;
}

export function TreeSearch() {
  const [mode, setMode] = useState<Mode>('human');
  const [simK, setSimK] = useState(sliderFromSims(1000));
  const [simKB, setSimKB] = useState(sliderFromSims(100));
  const [c, setC] = useState(1.4);
  const [watch, setWatch] = useState(true);
  const [humanFirst, setHumanFirst] = useState(true);
  const [autoMatch, setAutoMatch] = useState(false);
  const [hover, setHover] = useState<number | null>(null);
  const [tick, setTick] = useState(0);
  const [thinking, setThinking] = useState(false);
  const [score, setScore] = useState<Score>({ orange: 0, blue: 0, draws: 0 });
  const [frameRef, inView] = useInView<HTMLDivElement>();

  const sims = simsFromSlider(simK);
  const simsB = simsFromSlider(simKB);

  const gameRef = useRef(new Connect4());
  /** Which player number is orange in the current game. */
  const orangeRef = useRef<Player>(1);
  const searchRef = useRef<MCTS | null>(null);
  const targetRef = useRef(0);
  const dropRef = useRef<Drop | null>(null);
  const computeMs = useRef(0);
  const gameNo = useRef(0);
  const seedRef = useRef(1);
  const lastRate = useRef(0);
  const scoredRef = useRef(false);

  const settings = useRef({ mode, sims, simsB, c, watch, humanFirst, autoMatch });
  settings.current = { mode, sims, simsB, c, watch, humanFirst, autoMatch };

  const game = gameRef.current;
  const orange = orangeRef.current;
  const colourOf = (p: number) => (p === orange ? ORANGE : BLUE);

  /** Is it an AI's turn to move in the current game? */
  const aiToMove = useCallback(() => {
    const g = gameRef.current;
    if (g.outcome) return false;
    if (settings.current.mode === 'match') return true;
    return g.toMove !== orangeRef.current; // the human is always orange
  }, []);

  const budgetFor = useCallback((p: Player) => {
    const { mode: m, sims: a, simsB: b } = settings.current;
    if (m === 'human') return a;
    return p === orangeRef.current ? a : b;
  }, []);

  const startThinking = useCallback(() => {
    const g = gameRef.current;
    if (!aiToMove()) return;
    seedRef.current++;
    searchRef.current = new MCTS(g, { c: settings.current.c, seed: seedRef.current * 7919 });
    targetRef.current = budgetFor(g.toMove);
    computeMs.current = 0;
    setThinking(true);
  }, [aiToMove, budgetFor]);

  const newGame = useCallback(
    (m: Mode = settings.current.mode) => {
      const g = new Connect4();
      gameRef.current = g;
      gameNo.current++;
      // Human: orange is player 1 when you start. Match: orange starts in alternate games.
      orangeRef.current = m === 'human' ? (settings.current.humanFirst ? 1 : 2) : gameNo.current % 2 === 1 ? 1 : 2;
      searchRef.current = null;
      dropRef.current = null;
      scoredRef.current = false;
      setThinking(false);
      setTick((t) => t + 1);
    },
    []
  );

  const play = useCallback((col: number) => {
    const g = gameRef.current;
    if (!g.isLegal(col)) return;
    const p = g.toMove;
    const row = g.play(col);
    dropRef.current = { col, row, player: p, t0: performance.now() };
    setTick((t) => t + 1);
  }, []);

  // Search in slices.
  const thinkStep = useCallback(() => {
    const s = searchRef.current;
    if (!s) return false;
    const target = targetRef.current;
    const t0 = performance.now();
    if (settings.current.watch) {
      const perFrame = Math.max(8, Math.ceil(target / (WATCH_SECONDS * 60)));
      s.runFor(12, Math.min(target, s.simulations + perFrame));
    } else {
      s.runFor(12, target);
    }
    computeMs.current += performance.now() - t0;
    if (computeMs.current > 0) lastRate.current = s.simulations / (computeMs.current / 1000);
    setTick((t) => t + 1);
    if (s.simulations >= target) {
      setThinking(false);
      play(s.bestMove());
      return false;
    }
    return true;
  }, [play]);

  useTrainingLoop(thinkStep, thinking && inView);

  // Drop animation, and what happens after a piece lands.
  const animating = dropRef.current !== null;
  useAnimationLoop(() => {
    const d = dropRef.current;
    if (!d) return;
    const dur = DROP_MS_PER_ROW * Math.sqrt(ROWS - d.row) * 2.2;
    if (performance.now() - d.t0 >= dur) {
      dropRef.current = null;
      const g = gameRef.current;
      if (g.outcome && !scoredRef.current) {
        scoredRef.current = true;
        setScore((sc) => ({
          orange: sc.orange + (g.outcome === orangeRef.current ? 1 : 0),
          blue: sc.blue + (g.outcome !== DRAW && g.outcome !== orangeRef.current ? 1 : 0),
          draws: sc.draws + (g.outcome === DRAW ? 1 : 0),
        }));
      }
    }
    setTick((t) => t + 1);
  }, animating);

  // Start the AI when it is its turn and nothing is moving.
  useEffect(() => {
    if (animating || thinking || !inView) return;
    const g = gameRef.current;
    if (g.outcome) {
      if (mode === 'match' && autoMatch) {
        const id = window.setTimeout(() => newGame('match'), 1200);
        return () => window.clearTimeout(id);
      }
      return;
    }
    if (mode === 'match' && !autoMatch) return;
    if (!aiToMove()) return;
    const id = window.setTimeout(startThinking, mode === 'match' ? 250 : 150);
    return () => window.clearTimeout(id);
  }, [tick, animating, thinking, inView, mode, autoMatch, aiToMove, startThinking, newGame]);

  const search = searchRef.current;
  const stats = search ? search.rootStats() : [];
  const totalVisits = stats.reduce((t, s) => t + s.visits, 0);
  const best = search ? search.bestMove() : -1;
  const searcher = search ? search.player : null;
  const pv = search ? search.principalVariation(12) : [];
  const pvSet = new Set<MCTSNode>(pv);

  // ---- board + bars
  const boardRef = useCanvas(
    (ctx, w, h) => {
      const G = boardGeometry(w, h);
      const { cell, ox, oy, bw, bh } = G;
      const g = gameRef.current;
      const d = dropRef.current;
      // hover preview
      const humanTurn = mode === 'human' && !g.outcome && g.toMove === orange && !thinking && !d;
      if (humanTurn && hover !== null && g.isLegal(hover)) {
        ctx.fillStyle = 'rgba(251, 146, 60, 0.08)';
        ctx.fillRect(ox + hover * cell, oy, cell, bh);
      }
      // board frame
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.roundRect(ox - 4, oy - 4, bw + 8, bh + 8, 10);
      ctx.fill();
      const r = cell * 0.4;
      const win = winningLine(g);
      const winSet = new Set((win ?? []).map(([x, y]) => y * COLS + x));
      for (let row = 0; row < ROWS; row++) {
        for (let col = 0; col < COLS; col++) {
          const cx = ox + (col + 0.5) * cell;
          const cy = oy + bh - (row + 0.5) * cell;
          const v = g.get(col, row);
          const isDropping = d && d.col === col && d.row === row;
          if (!v || isDropping) {
            disc(ctx, cx, cy, r, INK.background);
            continue;
          }
          disc(ctx, cx, cy, r, colourOf(v));
          disc(ctx, cx - r * 0.2, cy - r * 0.25, r * 0.35, 'rgba(255,255,255,0.12)');
          if (winSet.has(row * COLS + col)) {
            ctx.strokeStyle = INK.policy;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(cx, cy, r + 1, 0, 2 * Math.PI);
            ctx.stroke();
          }
        }
      }
      // ghost piece for the hovered column
      if (humanTurn && hover !== null && g.isLegal(hover)) {
        const row = g.heights[hover];
        const cx = ox + (hover + 0.5) * cell;
        const cy = oy + bh - (row + 0.5) * cell;
        ctx.globalAlpha = 0.35;
        disc(ctx, cx, cy, r, ORANGE);
        ctx.globalAlpha = 1;
      }
      // falling piece
      if (d) {
        const dur = DROP_MS_PER_ROW * Math.sqrt(ROWS - d.row) * 2.2;
        const t = Math.min(1, (performance.now() - d.t0) / dur);
        const yEnd = oy + bh - (d.row + 0.5) * cell;
        const yStart = oy - cell * 0.5;
        const cy = yStart + (yEnd - yStart) * t * t;
        const cx = ox + (d.col + 0.5) * cell;
        ctx.save();
        ctx.beginPath();
        ctx.rect(ox - 4, oy - 4, bw + 8, bh + 8);
        ctx.clip();
        disc(ctx, cx, cy, r, colourOf(d.player));
        ctx.restore();
      }
      // last move marker
      if (!d && g.history.length) {
        const col = g.history[g.history.length - 1];
        const row = g.heights[col] - 1;
        disc(ctx, ox + (col + 0.5) * cell, oy + bh - (row + 0.5) * cell, cell * 0.06, INK.background);
      }

      // bars: share of root visits, and win rate, per column
      const { barsTop, barsH } = G;
      ctx.font = MONO;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      if (search && totalVisits > 0) {
        const maxV = Math.max(...stats.map((s) => s.visits));
        for (const st of stats) {
          const x = ox + st.move * cell + cell * 0.2;
          const bwid = cell * 0.6;
          const hgt = (st.visits / maxV) * (barsH - 22);
          const y = barsTop + (barsH - 22) - hgt;
          ctx.fillStyle = valueColor(2 * st.value - 1, 1);
          ctx.fillRect(x, y, bwid, hgt);
          ctx.strokeStyle = st.move === best ? INK.policy : 'rgba(148,163,184,0.35)';
          ctx.lineWidth = st.move === best ? 2 : 1;
          ctx.strokeRect(x + 0.5, y + 0.5, bwid - 1, Math.max(1, hgt - 1));
          ctx.fillStyle = st.move === best ? INK.text : INK.dim;
          ctx.fillText(fmtPct(st.value), ox + (st.move + 0.5) * cell, barsTop + barsH - 18);
        }
        label(
          ctx,
          `${searcher === orange ? 'orange' : 'blue'}’s search: bar = share of visits, colour and % = estimated win rate`,
          ox,
          barsTop + barsH + 2,
          INK.dim,
          'left'
        );
      } else {
        label(ctx, 'Search statistics appear here while MCTS thinks', w / 2, barsTop + barsH / 2, INK.dim, 'center');
      }
    },
    [tick, hover, mode, thinking]
  );

  // ---- tree (icicle)
  const treeRef = useCanvas(
    (ctx, w, h) => {
      const s = searchRef.current;
      const padX = 8;
      const top = 22;
      const maxDepth = 9;
      const rowH = (h - top - 8) / maxDepth;
      label(ctx, 'search tree: one row per move ahead, width = visits, colour = win rate for the player who moved', padX, 11, INK.dim);
      if (!s || s.root.visits === 0) {
        label(ctx, 'The tree grows here while MCTS thinks', w / 2, h / 2, INK.dim, 'center');
        return;
      }
      const draw = (node: MCTSNode, x0: number, x1: number) => {
        if (node.depth >= maxDepth || x1 - x0 < 0.8) return;
        const total = node.visits;
        let x = x0;
        const kids = [...node.children].sort((a, b) => a.move - b.move);
        for (const ch of kids) {
          const cw = ((x1 - x0) * ch.visits) / total;
          if (cw >= 0.6) {
            const y = top + node.depth * rowH;
            const v = ch.wins / ch.visits;
            ctx.fillStyle = valueColor(2 * v - 1, 1);
            ctx.fillRect(x, y, Math.max(0.6, cw - (cw > 3 ? 1 : 0)), rowH - 2);
            // whose move: a stripe in the mover's colour
            ctx.fillStyle = colourOf(ch.player);
            ctx.globalAlpha = 0.8;
            ctx.fillRect(x, y, Math.max(0.6, cw - (cw > 3 ? 1 : 0)), 2.5);
            ctx.globalAlpha = 1;
            if (pvSet.has(ch)) {
              ctx.strokeStyle = INK.policy;
              ctx.lineWidth = 1.5;
              ctx.strokeRect(x + 0.75, y + 0.75, Math.max(0.6, cw - 2.5), rowH - 3.5);
            }
            if (cw > 22 && rowH > 14) {
              ctx.fillStyle = INK.text;
              ctx.font = '10px ui-monospace, monospace';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText(String(ch.move + 1), x + cw / 2, y + rowH / 2);
            }
            draw(ch, x, x + cw);
          }
          x += cw;
        }
      };
      draw(s.root, padX, w - padX);
    },
    [tick]
  );

  const g = game;
  const winEst = search ? search.winEstimate() : 0.5;
  const statusText = (() => {
    if (g.outcome) {
      if (g.outcome === DRAW) return 'Draw: the board is full.';
      const who = g.outcome === orange ? 'Orange' : 'Blue';
      if (mode === 'human') return g.outcome === orange ? 'You win!' : 'MCTS wins.';
      return `${who} wins.`;
    }
    if (thinking) return `${g.toMove === orange ? 'Orange' : 'Blue'} is thinking…`;
    if (mode === 'human') return g.toMove === orange ? 'Your move: click a column.' : 'MCTS to move.';
    return autoMatch ? 'Next move…' : 'Press “Run match” to watch the two searches play.';
  })();

  const progress = search ? Math.min(1, search.simulations / Math.max(1, targetRef.current)) : 0;

  return (
    <DemoFrame>
      <div ref={frameRef} className="bg-[#0a0a1a]">
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 pt-2 text-xs text-slate-300">
          <span>
            <span className="font-semibold" style={{ color: ORANGE }}>
              {mode === 'human' ? 'You (orange)' : `Orange: ${sims.toLocaleString('en-US')} sims`}
            </span>{' '}
            against{' '}
            <span className="font-semibold" style={{ color: BLUE }}>
              {mode === 'human' ? `MCTS, ${sims.toLocaleString('en-US')} simulations` : `Blue: ${simsB.toLocaleString('en-US')} sims`}
            </span>
          </span>
          <span className="font-medium text-slate-200">{statusText}</span>
        </div>
        <div className="mx-3 mt-1 h-1 overflow-hidden rounded bg-white/10" aria-hidden>
          <div className="h-full bg-orange-400 transition-[width] duration-75" style={{ width: `${(thinking ? progress : 0) * 100}%` }} />
        </div>
        <canvas
          ref={boardRef}
          className="block w-full cursor-pointer touch-none"
          style={{ height: 420 }}
          role="img"
          aria-label="Connect Four board with search statistics per column"
          onPointerMove={(e) => {
            const [px] = pointerPos(e);
            const G = boardGeometry(e.currentTarget.clientWidth, e.currentTarget.clientHeight);
            const col = Math.floor((px - G.ox) / G.cell);
            setHover(col >= 0 && col < COLS ? col : null);
          }}
          onPointerLeave={() => setHover(null)}
          onPointerDown={(e) => {
            const [px] = pointerPos(e);
            const G = boardGeometry(e.currentTarget.clientWidth, e.currentTarget.clientHeight);
            const col = Math.floor((px - G.ox) / G.cell);
            const gg = gameRef.current;
            if (mode !== 'human' || thinking || dropRef.current || gg.outcome || gg.toMove !== orangeRef.current) return;
            if (col >= 0 && col < COLS && gg.isLegal(col)) {
              setHover(col);
              play(col);
            }
          }}
        />
        <canvas ref={treeRef} className="block w-full border-t border-white/5" style={{ height: 210 }} role="img" aria-label="The search tree" />
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Mode"
          options={MODE_OPTIONS}
          value={mode}
          onValueChange={(m) => {
            setMode(m);
            setAutoMatch(false);
            setScore({ orange: 0, blue: 0, draws: 0 });
            newGame(m);
          }}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat
            value={search ? fmtPct(winEst) : '—'}
            label={`${searcher === null ? 'searcher' : searcher === orange ? 'orange' : 'blue'}’s estimated chance of winning`}
          />
          <DemoStat value={search ? search.simulations.toLocaleString('en-US') : '—'} label="simulations this move" />
          <DemoStat value={search ? Math.round(lastRate.current).toLocaleString('en-US') : '—'} label="simulations per second (computing)" />
          <DemoStat value={search ? search.maxDepth : '—'} label="deepest node (moves ahead)" />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {mode === 'human' ? (
            <>
              <ActionButton primary onClick={() => newGame('human')}>
                New game
              </ActionButton>
              <ToggleButton
                pressed={humanFirst}
                onPressedChange={(v) => {
                  setHumanFirst(v);
                  settings.current.humanFirst = v;
                  newGame('human');
                }}
              >
                You move first
              </ToggleButton>
            </>
          ) : (
            <>
              <ActionButton primary onClick={() => setAutoMatch((a) => !a)}>
                {autoMatch ? 'Pause match' : 'Run match'}
              </ActionButton>
              <ActionButton
                onClick={() => {
                  setAutoMatch(false);
                  setScore({ orange: 0, blue: 0, draws: 0 });
                  newGame('match');
                }}
              >
                Reset score
              </ActionButton>
              <span className="text-sm text-muted-foreground">
                Orange {score.orange} · Blue {score.blue} · draws {score.draws}
              </span>
            </>
          )}
          <ToggleButton pressed={watch} onPressedChange={setWatch}>
            Watch it think (slow the search down)
          </ToggleButton>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider
            label={mode === 'human' ? 'Simulations per move' : 'Orange: simulations per move'}
            value={simK}
            min={0}
            max={1}
            step={0.005}
            tone="orange"
            displayValue={sims.toLocaleString('en-US')}
            onValueChange={setSimK}
          />
          {mode === 'match' && (
            <LabeledSlider
              label="Blue: simulations per move"
              value={simKB}
              min={0}
              max={1}
              step={0.005}
              tone="cyan"
              displayValue={simsB.toLocaleString('en-US')}
              onValueChange={setSimKB}
            />
          )}
          <LabeledSlider
            label="Exploration constant c"
            value={c}
            min={0.1}
            max={3}
            step={0.05}
            displayValue={c.toFixed(2)}
            onValueChange={setC}
          />
        </div>
        <DemoCallout>
          {mode === 'human' ? (
            <>
              {sims <= 300
                ? `With ${sims} simulations per move MCTS is easy to beat: it sees immediate threats but little else. `
                : sims >= 8000
                  ? `With ${sims.toLocaleString('en-US')} simulations per move it is hard to beat — try it. `
                  : `At ${sims.toLocaleString('en-US')} simulations it blocks obvious threats and sets a few of its own. Try 100, then 10,000. `}
              It plays the most visited column, not the one with the best average: visits are where the search kept coming
              back, so they are the more reliable signal.
            </>
          ) : (
            <>
              Two searches with different budgets play each other; orange and blue take turns to move first. With 10× the
              simulations a side usually wins most games — more search is more strength, with no knowledge of Connect Four
              beyond the rules.
            </>
          )}
        </DemoCallout>
        <DemoNote>
          Each simulation walks down the tree choosing the move with the highest w/n + c√(ln N / n), adds one new node,
          plays random moves to the end of the game, and credits the result to every node it passed. In the tree,
          emerald means the move looks good for the player who made it (stripe colour), rose means bad; the white
          outline is the line the search expects. Larger c spreads visits more evenly; smaller c commits to early
          favourites. Simulations per second are measured while computing; “Watch it think” only spreads the same
          search over about a second and a half.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
