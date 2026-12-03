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
import { mulberry32, type Rng } from '@/lib/rl/random';
import {
  EVAL_EVERY,
  SELF_PLAY_BUDGET,
  SELF_PLAY_DEFAULTS,
  TicTacToeAgent,
  emptyBoard,
  evaluateAgent,
  isOver,
  legalMoves,
  minimaxMoveValues,
  toMoveOf,
  winnerOf,
  winningLineOf,
  type Board,
} from '@/lib/rl/tictactoe';
import { INK, SERIES, drawAxes, drawCurve, label, makePlot, pointerPos, useCanvas, useTrainingLoop, valueColor } from '../shared/canvas';
import { useInView } from '../Bellman/helpers';

/**
 * Noughts and crosses learned from nothing (Sutton & Barto, chapter 1).
 *
 * Two tabular afterstate learners train at once from the same blank slate: one
 * by self-play, one only against a random opponent. Every EVAL_EVERY games both
 * are tested, greedily, against a random player and a perfect minimax player;
 * the chart shows the percentage of games lost. The board shows the learned
 * value of each legal move for the player to move, and the reader can play
 * against either agent or step through famous openings.
 */

const SELF_COLOUR = INK.agent;
const RANDOM_COLOUR = SERIES[0];
const X_COLOUR = '#fb923c';
const O_COLOUR = '#38bdf8';
const EVAL_GAMES = 100;

const SPEED_MIN = 100;
const SPEED_MAX = 30000;
const speedFromSlider = (k: number) => Math.round((SPEED_MIN * (SPEED_MAX / SPEED_MIN) ** k) / 50) * 50;
const DEFAULT_SPEED_K = Math.log(4000 / SPEED_MIN) / Math.log(SPEED_MAX / SPEED_MIN);

type Which = 'self' | 'random';
const WHICH_OPTIONS: { value: Which; label: string }[] = [
  { value: 'self', label: 'Self-play agent' },
  { value: 'random', label: 'Agent trained against random' },
];

interface EvalPoint {
  games: number;
  lossPerfect: number;
  lossRandom: number;
}

interface Trainee {
  agent: TicTacToeAgent;
  evals: EvalPoint[];
}

interface Opening {
  name: string;
  moves: number[];
  note: string;
}

const OPENINGS: Opening[] = [
  { name: 'Empty board', moves: [], note: 'Every first move draws with perfect play; most agents learn to prefer a corner or the centre.' },
  { name: 'Centre', moves: [4], note: 'X takes the centre. O must answer in a corner: an edge reply loses.' },
  { name: 'Corner', moves: [0], note: 'X takes a corner. O’s only safe reply is the centre; every other square loses.' },
  { name: 'Corner, edge reply', moves: [0, 1], note: 'O answered the corner on an edge — a mistake. X now has a forced win.' },
  {
    name: 'Opposite corners',
    moves: [0, 4, 8],
    note: 'X holds two opposite corners around O’s centre. O must play an edge: taking a corner lets X build a fork.',
  },
];

function makeTrainees(seed: number, epsilon: number): Trainee[] {
  return [
    { agent: new TicTacToeAgent({ ...SELF_PLAY_DEFAULTS, epsilon, mode: 'self-play', seed: seed * 17 + 1 }), evals: [] },
    { agent: new TicTacToeAgent({ ...SELF_PLAY_DEFAULTS, epsilon, mode: 'vs-random', seed: seed * 17 + 2 }), evals: [] },
  ];
}

function evaluate(T: Trainee, rng: Rng) {
  const p = evaluateAgent(T.agent, 'perfect', EVAL_GAMES, rng);
  const r = evaluateAgent(T.agent, 'random', EVAL_GAMES, rng);
  T.evals.push({ games: T.agent.games, lossPerfect: (100 * p.losses) / EVAL_GAMES, lossRandom: (100 * r.losses) / EVAL_GAMES });
}

function boardFrom(moves: number[]): Board {
  const b = emptyBoard();
  moves.forEach((m, i) => (b[m] = i % 2 === 0 ? 1 : 2));
  return b;
}

const VERDICT = ['loses', 'draws', 'wins'];

export function SelfPlay() {
  const [running, setRunning] = useState(false);
  const [speedK, setSpeedK] = useState(DEFAULT_SPEED_K);
  const [epsilon, setEpsilon] = useState(SELF_PLAY_DEFAULTS.epsilon);
  const [seed, setSeed] = useState(1);
  const [tick, setTick] = useState(0);
  const [which, setWhich] = useState<Which>('self');
  const [moves, setMoves] = useState<number[]>([]);
  const [agentReplies, setAgentReplies] = useState(true);
  const [showTruth, setShowTruth] = useState(false);
  const [openingNote, setOpeningNote] = useState<string | null>(null);
  const [frameRef, inView] = useInView<HTMLDivElement>();

  const speed = speedFromSlider(speedK);
  // Built once: useRef(expr) would rebuild it on every render, i.e. every training frame.
  const [initialTrainees] = useState(() => makeTrainees(1, SELF_PLAY_DEFAULTS.epsilon));
  const traineesRef = useRef<Trainee[]>(initialTrainees);
  const evalRng = useRef<Rng>(mulberry32(12345));
  const replyRng = useRef<Rng>(mulberry32(777));
  const accRef = useRef(0);
  const lastT = useRef(0);
  const targetRef = useRef(SELF_PLAY_BUDGET);

  const reset = useCallback((s: number, eps: number) => {
    traineesRef.current = makeTrainees(s, eps);
    evalRng.current = mulberry32(12345 + s);
    targetRef.current = SELF_PLAY_BUDGET;
    accRef.current = 0;
    setTick((t) => t + 1);
  }, []);

  useEffect(() => {
    for (const T of traineesRef.current) T.agent.opts.epsilon = epsilon;
  }, [epsilon]);

  /** Train both agents one game each; evaluate on schedule. */
  const trainOne = useCallback(() => {
    for (const T of traineesRef.current) {
      if (T.agent.games === 0 && T.evals.length === 0) evaluate(T, evalRng.current);
      T.agent.trainGame();
      if (T.agent.games % EVAL_EVERY === 0) evaluate(T, evalRng.current);
    }
  }, []);

  const trainStep = useCallback(
    (budgetMs: number) => {
      const now = performance.now();
      const dt = lastT.current ? Math.min(0.05, (now - lastT.current) / 1000) : 1 / 60;
      lastT.current = now;
      accRef.current += dt * speed;
      const want = Math.floor(accRef.current);
      accRef.current -= want;
      const t0 = performance.now();
      const ts = traineesRef.current;
      for (let i = 0; i < want; i++) {
        if (ts[0].agent.games >= targetRef.current) break;
        trainOne();
        if ((i & 63) === 63 && performance.now() - t0 > budgetMs) break;
      }
      setTick((t) => t + 1);
      if (ts[0].agent.games >= targetRef.current) {
        setRunning(false);
        return false;
      }
      return true;
    },
    [speed, trainOne]
  );

  useTrainingLoop(trainStep, running && inView, { budgetMs: 10 });
  useEffect(() => {
    if (!running) lastT.current = 0;
  }, [running]);

  const addGames = (k: number) => {
    targetRef.current = Math.max(targetRef.current, traineesRef.current[0].agent.games + k);
    setRunning(true);
  };

  const trainees = traineesRef.current;
  const [selfT, randT] = trainees;
  const agentT = which === 'self' ? selfT : randT;
  const board = boardFrom(moves);
  const over = isOver(board);
  const mover = toMoveOf(board);
  const learned = over ? [] : agentT.agent.moveValues(board);
  const truth = over ? new Map<number, number>() : minimaxMoveValues([...board]);

  const agentMove = useCallback(() => {
    const b = boardFrom(moves);
    if (isOver(b)) return;
    const T = which === 'self' ? traineesRef.current[0] : traineesRef.current[1];
    const m = T.agent.greedyMove(b, replyRng.current);
    setMoves([...moves, m]);
  }, [moves, which]);

  // The agent replies after the reader's move.
  const lastMover = moves.length ? (moves.length % 2 === 1 ? 1 : 2) : 0;
  const humanSide = useRef<1 | 2>(1);
  useEffect(() => {
    if (!agentReplies || over || !moves.length) return;
    if (lastMover !== humanSide.current) return;
    const id = window.setTimeout(agentMove, 380);
    return () => window.clearTimeout(id);
  }, [moves, agentReplies, over, lastMover, agentMove]);

  // ---- learning curves
  const chartRef = useCanvas(
    (ctx, w, h) => {
      const maxG = Math.max(SELF_PLAY_BUDGET, selfT.agent.games);
      const plot = makePlot(w, h, [0, maxG], [0, 70], { left: 52, right: 16, top: 16, bottom: 36 });
      const xt: number[] = [];
      const step = maxG <= 100000 ? 20000 : 50000;
      for (let x = 0; x <= maxG; x += step) xt.push(x);
      drawAxes(ctx, plot, xt, [0, 10, 20, 30, 40, 50, 60, 70], {
        xLabel: 'training games',
        yLabel: '% of test games lost',
        fmtX: (v) => (v === 0 ? '0' : `${v / 1000}k`),
      });
      for (const [T, colour] of [
        [randT, RANDOM_COLOUR],
        [selfT, SELF_COLOUR],
      ] as const) {
        drawCurve(ctx, plot, T.evals.map((e) => [e.games, e.lossRandom] as [number, number]), colour, 1.5, [4, 4]);
        drawCurve(ctx, plot, T.evals.map((e) => [e.games, e.lossPerfect] as [number, number]), colour, 2.5);
      }
      const lx = plot.left + plot.width - 8;
      label(ctx, 'self-play agent', lx, plot.top + 10, SELF_COLOUR, 'right');
      label(ctx, 'agent trained against random', lx, plot.top + 26, RANDOM_COLOUR, 'right');
      label(ctx, 'solid: against perfect play · dashed: against a random player', lx, plot.top + 42, INK.dim, 'right');
      if (!selfT.evals.length) {
        label(ctx, 'Press Train: both agents start knowing only the rules', plot.left + plot.width / 2, plot.y(35), INK.dim, 'center');
      }
    },
    [tick]
  );

  // ---- board
  const boardRef = useCanvas(
    (ctx, w, h) => {
      const size = Math.min(w - 16, h - 44);
      const cell = size / 3;
      const ox = (w - size) / 2;
      const oy = 30;
      label(
        ctx,
        over
          ? winnerOf(board)
            ? `${winnerOf(board) === 1 ? 'X' : 'O'} wins`
            : 'Draw'
          : `${mover === 1 ? 'X' : 'O'} to move — the agent’s value of each square for ${mover === 1 ? 'X' : 'O'}`,
        w / 2,
        14,
        mover === 1 && !over ? X_COLOUR : over ? INK.text : O_COLOUR,
        'center'
      );
      const line = winningLineOf(board);
      let bestM = -1;
      let bestV = -Infinity;
      for (let m = 0; m < 9; m++) {
        if (Number.isFinite(learned[m]) && learned[m] > bestV) {
          bestV = learned[m];
          bestM = m;
        }
      }
      for (let m = 0; m < 9; m++) {
        const x = ox + (m % 3) * cell;
        const y = oy + Math.floor(m / 3) * cell;
        const v = board[m];
        ctx.fillStyle = INK.floor;
        if (!v && Number.isFinite(learned[m])) ctx.fillStyle = valueColor(2 * learned[m] - 1, 1);
        ctx.fillRect(x + 3, y + 3, cell - 6, cell - 6);
        if (line && line.includes(m)) {
          ctx.strokeStyle = INK.policy;
          ctx.lineWidth = 3;
          ctx.strokeRect(x + 4, y + 4, cell - 8, cell - 8);
        }
        const cx = x + cell / 2;
        const cy = y + cell / 2;
        const r = cell * 0.28;
        ctx.lineCap = 'round';
        ctx.lineWidth = Math.max(4, cell * 0.08);
        if (v === 1) {
          ctx.strokeStyle = X_COLOUR;
          ctx.beginPath();
          ctx.moveTo(cx - r, cy - r);
          ctx.lineTo(cx + r, cy + r);
          ctx.moveTo(cx + r, cy - r);
          ctx.lineTo(cx - r, cy + r);
          ctx.stroke();
        } else if (v === 2) {
          ctx.strokeStyle = O_COLOUR;
          ctx.beginPath();
          ctx.arc(cx, cy, r, 0, 2 * Math.PI);
          ctx.stroke();
        } else if (Number.isFinite(learned[m])) {
          ctx.font = `600 ${Math.max(12, Math.min(20, cell * 0.2))}px ui-monospace, SFMono-Regular, Menlo, monospace`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = INK.text;
          ctx.fillText(learned[m].toFixed(2), cx, cy - (showTruth ? cell * 0.1 : 0));
          if (m === bestM) {
            ctx.strokeStyle = INK.policy;
            ctx.lineWidth = 2;
            ctx.setLineDash([4, 3]);
            ctx.strokeRect(x + 8, y + 8, cell - 16, cell - 16);
            ctx.setLineDash([]);
          }
          if (showTruth) {
            const t = truth.get(m) ?? 0;
            ctx.font = `${Math.max(10, Math.min(13, cell * 0.13))}px ui-sans-serif, system-ui, sans-serif`;
            ctx.fillStyle = t > 0 ? INK.reward : t < 0 ? INK.penalty : INK.truth;
            ctx.fillText(VERDICT[t + 1], cx, cy + cell * 0.2);
          }
        }
      }
      // grid lines
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let k = 1; k < 3; k++) {
        ctx.moveTo(ox + k * cell, oy);
        ctx.lineTo(ox + k * cell, oy + size);
        ctx.moveTo(ox, oy + k * cell);
        ctx.lineTo(ox + size, oy + k * cell);
      }
      ctx.stroke();
    },
    [tick, moves, which, showTruth]
  );

  /** Jump to a position without the agent answering it. */
  const setPosition = (ms: number[]) => {
    humanSide.current = ms.length % 2 === 0 ? 1 : 2;
    setMoves(ms);
  };

  const onBoardDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px, py] = pointerPos(e);
    const w = e.currentTarget.clientWidth;
    const h = e.currentTarget.clientHeight;
    const size = Math.min(w - 16, h - 44);
    const cell = size / 3;
    const ox = (w - size) / 2;
    const oy = 30;
    const col = Math.floor((px - ox) / cell);
    const row = Math.floor((py - oy) / cell);
    if (col < 0 || col > 2 || row < 0 || row > 2) return;
    const m = row * 3 + col;
    if (over || board[m] !== 0) return;
    humanSide.current = mover;
    setOpeningNote(null);
    setMoves([...moves, m]);
  };

  const latest = (T: Trainee) => T.evals[T.evals.length - 1];
  const sp = latest(selfT);
  const rp = latest(randT);
  const games = selfT.agent.games;

  const legal = over ? [] : legalMoves(board);
  const bestTruth = legal.length ? Math.max(...legal.map((m) => truth.get(m) ?? -1)) : 0;
  const greedyM = legal.length ? legal.reduce((a, m) => (learned[m] > learned[a] ? m : a), legal[0]) : -1;
  const agentAgrees = greedyM >= 0 && (truth.get(greedyM) ?? -2) === bestTruth;

  let callout: React.ReactNode;
  if (!games) {
    callout = (
      <>
        Both agents start with every unfinished position worth 0.5 and know only the rules. Press Train and watch the
        solid lines: the share of games each loses against a player that never makes a mistake.
      </>
    );
  } else {
    callout = (
      <>
        After {games.toLocaleString('en-US')} games each, the self-play agent loses {sp?.lossPerfect.toFixed(0)}% of test
        games against perfect play and {sp?.lossRandom.toFixed(0)}% against a random player; the agent trained only
        against random loses {rp?.lossPerfect.toFixed(0)}% and {rp?.lossRandom.toFixed(0)}%.{' '}
        {sp && sp.lossPerfect === 0 && rp && rp.lossPerfect > 0
          ? 'Self-play has found perfect play — every game against the perfect player is a draw — while the other agent never met an opponent who punishes its mistakes.'
          : games >= SELF_PLAY_BUDGET
            ? 'Training has paused; press +20,000 games to keep going.'
            : 'Neither is perfect yet.'}
      </>
    );
  }

  return (
    <DemoFrame>
      <div ref={frameRef} className="bg-[#0a0a1a]">
        <canvas ref={chartRef} className="block w-full" style={{ height: 230 }} role="img" aria-label="Percentage of test games lost during training" />
        <div className="grid grid-cols-1 gap-px border-t border-white/5 bg-white/5 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
          <div className="bg-[#0a0a1a]">
            <canvas
              ref={boardRef}
              className="block w-full cursor-pointer touch-none"
              style={{ height: 330 }}
              role="img"
              aria-label="Noughts and crosses board with learned move values"
              onPointerDown={onBoardDown}
            />
          </div>
          <div className="space-y-3 bg-[#0a0a1a] p-4 text-sm text-slate-300">
            <div className="text-xs font-semibold uppercase tracking-wide text-slate-400">Position explorer</div>
            <div className="flex flex-wrap gap-2">
              {OPENINGS.map((o) => (
                <ActionButton
                  key={o.name}
                  size="sm"
                  onClick={() => {
                    setPosition(o.moves);
                    setOpeningNote(o.note);
                  }}
                >
                  {o.name}
                </ActionButton>
              ))}
            </div>
            {openingNote && <p className="text-xs leading-relaxed text-slate-300">{openingNote}</p>}
            <p className="text-xs leading-relaxed text-slate-400">
              Click a square to play it. With “Agent replies” on, the agent answers your move; press “Agent moves” to let it
              play first.{' '}
              {legal.length > 0 &&
                (agentAgrees
                  ? 'Here the agent’s favourite square (dashed) is one that perfect play also chooses.'
                  : 'Here the agent’s favourite square (dashed) is a mistake by perfect play — train it more.')}
            </p>
            <div className="flex flex-wrap gap-2">
              <ActionButton size="sm" onClick={() => setPosition(moves.slice(0, -1))} disabled={!moves.length}>
                Undo
              </ActionButton>
              <ActionButton
                size="sm"
                onClick={() => {
                  setPosition([]);
                  setOpeningNote(null);
                }}
              >
                New game
              </ActionButton>
              <ActionButton
                size="sm"
                onClick={() => {
                  humanSide.current = mover === 1 ? 2 : 1;
                  agentMove();
                }}
                disabled={over}
              >
                Agent moves
              </ActionButton>
            </div>
            <div className="flex flex-wrap gap-2">
              <ToggleButton pressed={agentReplies} onPressedChange={setAgentReplies}>
                Agent replies
              </ToggleButton>
              <ToggleButton pressed={showTruth} onPressedChange={setShowTruth}>
                Perfect-play verdicts
              </ToggleButton>
            </div>
            <OptionGroup aria-label="Agent on the board" options={WHICH_OPTIONS} value={which} onValueChange={setWhich} />
          </div>
        </div>
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={games.toLocaleString('en-US')} label="training games (each agent)" />
          <DemoStat value={sp ? `${sp.lossPerfect.toFixed(0)}%` : '—'} label="self-play agent: lost vs perfect play" tone="orange" />
          <DemoStat value={rp ? `${rp.lossPerfect.toFixed(0)}%` : '—'} label="random-trained agent: lost vs perfect play" tone="cyan" />
          <DemoStat value={selfT.agent.stepSize.toFixed(3)} label="current step size α" />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={() => (games >= targetRef.current ? addGames(20000) : setRunning((r) => !r))}>
            {running ? 'Pause' : games ? 'Resume' : 'Train'}
          </ActionButton>
          <ActionButton onClick={() => addGames(20000)}>+20,000 games</ActionButton>
          <ActionButton
            onClick={() => {
              setRunning(false);
              reset(seed, epsilon);
            }}
          >
            Reset
          </ActionButton>
          <ActionButton
            onClick={() => {
              setRunning(false);
              setSeed(seed + 1);
              reset(seed + 1, epsilon);
            }}
          >
            New seed
          </ActionButton>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider
            label="Exploration ε (both agents)"
            value={epsilon}
            min={0}
            max={0.5}
            step={0.01}
            displayValue={epsilon.toFixed(2)}
            onValueChange={setEpsilon}
          />
          <LabeledSlider
            label="Speed"
            value={speedK}
            min={0}
            max={1}
            step={0.01}
            displayValue={`${speed.toLocaleString('en-US')} games/s`}
            onValueChange={setSpeedK}
          />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Each agent keeps one number per position, its estimate of the final score (win 1, draw ½, loss 0) for the
          player who just moved there, and nudges it toward the estimate of its next position: V(a) ← V(a) + α[V(a′) −
          V(a)]. The step size α starts at 0.3 and shrinks to 0.015 over the first {SELF_PLAY_BUDGET.toLocaleString('en-US')}{' '}
          games. Tests are 100 greedy games against each opponent (half as X, half as O) every{' '}
          {EVAL_EVERY.toLocaleString('en-US')} training games; the perfect player is an exact minimax search that picks at
          random among its best moves. Square colours: emerald = good for the player to move, rose = bad.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
