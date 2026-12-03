'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
import { ARROWS, ACTIONS, DELTAS, buildGridMDP, cellXY, parseGrid, withCell, type Cell, type GridSpec } from '@/lib/rl/gridworld';
import { mulberry32, randInt } from '@/lib/rl/random';
import { sampleGridMove } from '@/lib/rl/returns';
import { INK, MONO, label, useAnimationLoop } from '../shared/canvas';
import { GridworldCanvas, type GridLayout } from '../shared/GridworldCanvas';
import { BUILDER_DEFAULTS, BUILDER_PRESETS, type BuilderPreset } from './worlds';

/**
 * Build a World: a gridworld editor and a driving seat. Paint floor, walls,
 * pits, goals and the start; tune slip and rewards; then drive the agent with
 * the arrow buttons (or keyboard arrows) and feel the slippery transitions.
 * The transition fan shows P(s′ | s, a) for the inspected cell and the chosen
 * action: the whole MDP, one cell at a time.
 */

type Tool = 'drive' | Cell;

const TOOLS: { value: Tool; label: string }[] = [
  { value: 'drive', label: 'Drive' },
  { value: 'floor', label: 'Floor' },
  { value: 'wall', label: 'Wall' },
  { value: 'pit', label: 'Pit' },
  { value: 'goal', label: 'Goal' },
  { value: 'start', label: 'Start' },
];

const PRESET_OPTIONS: { value: BuilderPreset; label: string }[] = [
  { value: 'classic', label: '4×3 classic' },
  { value: 'maze', label: 'Maze' },
  { value: 'bridge', label: 'Bridge' },
  { value: 'room', label: 'Empty room' },
];

const MOVE_MS = 230;
const RESPAWN_MS = 1000;
const RANDOM_EVERY_MS = 380;

interface Floater {
  x: number;
  y: number;
  text: string;
  color: string;
  t0: number;
}

interface Anim {
  from: [number, number];
  to: [number, number];
  /** Direction of a bump into a wall (no movement), or −1. */
  bump: number;
  t0: number;
}

interface EpisodeLog {
  id: number;
  ret: number;
  steps: number;
  outcome: 'goal' | 'pit';
}

function fmtReward(r: number): string {
  const s = Math.abs(r) < 0.005 ? '0' : Math.abs(r).toFixed(2);
  return r > 0.0049 ? `+${s}` : r < -0.0049 ? `−${s}` : s;
}

function signed(v: number, digits = 2): string {
  return (v < 0 ? '−' : '') + Math.abs(v).toFixed(digits);
}

function ease(t: number): number {
  return t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
}

function makeSpec(preset: BuilderPreset, s: typeof BUILDER_DEFAULTS): GridSpec {
  return parseGrid(BUILDER_PRESETS[preset], s);
}

export function WorldBuilder() {
  const [preset, setPreset] = useState<BuilderPreset>('classic');
  const [spec, setSpec] = useState<GridSpec>(() => makeSpec('classic', BUILDER_DEFAULTS));
  const [tool, setTool] = useState<Tool>('drive');
  const [action, setAction] = useState(1);
  const [hover, setHover] = useState<number | null>(null);
  const [pinned, setPinned] = useState<number | null>(null);
  const [randomAgent, setRandomAgent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [, setClock] = useState(0);
  const [log, setLog] = useState<EpisodeLog[]>([]);

  const mdp = useMemo(() => buildGridMDP(spec), [spec]);

  const rngRef = useRef(mulberry32(2024));
  const agentRef = useRef<number>(mdp.start);
  const animRef = useRef<Anim | null>(null);
  const floatersRef = useRef<Floater[]>([]);
  const slipRef = useRef<{ x: number; y: number; t0: number } | null>(null);
  const episodeRef = useRef({ ret: 0, steps: 0, trail: [mdp.start] as number[], over: false, respawnAt: 0 });
  const lastRandomRef = useRef(0);
  const logIdRef = useRef(0);
  const nowRef = useRef(0);

  const resetEpisode = useCallback((start: number) => {
    agentRef.current = start;
    animRef.current = null;
    slipRef.current = null;
    episodeRef.current = { ret: 0, steps: 0, trail: start >= 0 ? [start] : [], over: false, respawnAt: 0 };
    setClock((c) => c + 1);
  }, []);

  // Keep the agent on a valid cell when the world is edited.
  useEffect(() => {
    const s = agentRef.current;
    const c = spec.cells[s];
    if (s < 0 || s >= spec.cells.length || (c !== 'floor' && c !== 'start') || episodeRef.current.over) {
      resetEpisode(mdp.start);
    }
  }, [mdp, spec, resetEpisode]);

  const move = useCallback(
    (a: number) => {
      setAction(a);
      const ep = episodeRef.current;
      const s = agentRef.current;
      if (ep.over || s < 0 || mdp.terminal[s] || spec.cells[s] === 'wall') return;
      const now = performance.now();
      const m = sampleGridMove(spec, s, a, rngRef.current);
      const [x0, y0] = cellXY(spec, s);
      const [x1, y1] = cellXY(spec, m.next);
      animRef.current = { from: [x0, y0], to: [x1, y1], bump: m.next === s ? m.dir : -1, t0: now };
      floatersRef.current.push({
        x: x1,
        y: y1,
        text: fmtReward(m.reward),
        color: m.reward > 0 ? INK.reward : m.reward < 0 ? INK.penalty : INK.dim,
        t0: now + MOVE_MS * 0.6,
      });
      slipRef.current = m.slipped ? { x: x1, y: y1, t0: now } : slipRef.current;
      agentRef.current = m.next;
      ep.ret += m.reward;
      ep.steps++;
      ep.trail = [...ep.trail.slice(-40), m.next];
      if (m.done) {
        ep.over = true;
        ep.respawnAt = now + RESPAWN_MS;
        const entry: EpisodeLog = {
          id: ++logIdRef.current,
          ret: ep.ret,
          steps: ep.steps,
          outcome: spec.cells[m.next] === 'goal' ? 'goal' : 'pit',
        };
        setLog((l) => [entry, ...l].slice(0, 8));
      }
      nowRef.current = now;
      setBusy(true);
    },
    [mdp, spec]
  );

  useAnimationLoop(() => {
    const now = performance.now();
    nowRef.current = now;
    const ep = episodeRef.current;
    if (ep.over && now >= ep.respawnAt) resetEpisode(mdp.start);
    const animating = animRef.current && now - animRef.current.t0 < MOVE_MS;
    if (randomAgent && !animating && !ep.over && now - lastRandomRef.current > RANDOM_EVERY_MS) {
      lastRandomRef.current = now;
      move(randInt(rngRef.current, 4));
    }
    floatersRef.current = floatersRef.current.filter((f) => now - f.t0 < 1100);
    const settled =
      !randomAgent &&
      !animating &&
      !ep.over &&
      floatersRef.current.length === 0 &&
      (!slipRef.current || now - slipRef.current.t0 > 1000);
    setClock(now);
    if (settled) setBusy(false);
  }, busy || randomAgent);

  // Agent position, interpolated.
  const now = nowRef.current;
  let agentPos: [number, number] | undefined;
  if (agentRef.current >= 0 && spec.cells[agentRef.current] !== 'wall') {
    const anim = animRef.current;
    if (anim && now - anim.t0 < MOVE_MS) {
      const t = Math.max(0, (now - anim.t0) / MOVE_MS);
      if (anim.bump >= 0) {
        const k = 0.22 * Math.sin(Math.PI * t);
        agentPos = [anim.from[0] + DELTAS[anim.bump][0] * k, anim.from[1] + DELTAS[anim.bump][1] * k];
      } else {
        const e = ease(t);
        agentPos = [anim.from[0] + (anim.to[0] - anim.from[0]) * e, anim.from[1] + (anim.to[1] - anim.from[1]) * e];
      }
    } else {
      agentPos = cellXY(spec, agentRef.current);
    }
  }

  const inspected = hover ?? pinned ?? agentRef.current;
  const inspectable = inspected >= 0 && inspected < spec.cells.length && !mdp.terminal[inspected] && spec.cells[inspected] !== 'wall';

  const overlay = (ctx: CanvasRenderingContext2D, L: GridLayout) => {
    // Transition fan for the inspected cell and chosen action.
    if (inspectable) {
      const outs = mdp.outcomes[inspected][action];
      const [cx, cy] = L.center(inspected);
      ctx.save();
      ctx.strokeStyle = INK.agent;
      ctx.lineWidth = 2;
      ctx.setLineDash([3, 3]);
      ctx.strokeRect(cx - L.cell / 2 + 3, cy - L.cell / 2 + 3, L.cell - 6, L.cell - 6);
      ctx.setLineDash([]);
      for (const o of outs) {
        const [tx, ty] = L.center(o.next);
        const w = 1.5 + 5 * o.p;
        ctx.strokeStyle = INK.agent;
        ctx.fillStyle = INK.agent;
        ctx.globalAlpha = 0.45 + 0.55 * o.p;
        if (o.next === inspected) {
          // Bumped into a wall or edge: a loop back into the cell.
          const r = L.cell * 0.17;
          const lx = cx + L.cell * 0.22;
          const ly = cy - L.cell * 0.2;
          ctx.lineWidth = w * 0.7;
          ctx.beginPath();
          ctx.arc(lx, ly, r, 0.2 * Math.PI, 1.8 * Math.PI);
          ctx.stroke();
          ctx.globalAlpha = 1;
          label(ctx, o.p.toFixed(2), lx + r + 4, ly - r, INK.agent, 'left', `bold ${MONO}`);
          continue;
        }
        const dx = tx - cx;
        const dy = ty - cy;
        const len = Math.hypot(dx, dy) || 1;
        const ux = dx / len;
        const uy = dy / len;
        const sx = cx + ux * L.cell * 0.18;
        const sy = cy + uy * L.cell * 0.18;
        const ex = tx - ux * L.cell * 0.2;
        const ey = ty - uy * L.cell * 0.2;
        ctx.lineWidth = w;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(ex - ux * 6, ey - uy * 6);
        ctx.stroke();
        const h = 6 + w;
        ctx.beginPath();
        ctx.moveTo(ex, ey);
        ctx.lineTo(ex - ux * h - uy * h * 0.6, ey - uy * h + ux * h * 0.6);
        ctx.lineTo(ex - ux * h + uy * h * 0.6, ey - uy * h - ux * h * 0.6);
        ctx.closePath();
        ctx.fill();
        ctx.globalAlpha = 1;
        const mx = sx + (ex - sx) * 0.55 - uy * 11;
        const my = sy + (ey - sy) * 0.55 + ux * 11;
        label(ctx, o.p.toFixed(2), mx, my, INK.agent, 'center', `bold ${MONO}`);
      }
      ctx.restore();
    }
    // Floating rewards.
    for (const f of floatersRef.current) {
      const age = (now - f.t0) / 1100;
      if (age < 0) continue;
      const [px, py] = L.at(f.x, f.y - 0.25 - age * 0.6);
      ctx.globalAlpha = Math.max(0, 1 - age);
      label(ctx, f.text, px, py, f.color, 'center', `bold ${Math.max(12, Math.min(18, L.cell / 4))}px ui-monospace, monospace`);
      ctx.globalAlpha = 1;
    }
    // Slip mark.
    const sl = slipRef.current;
    if (sl && now - sl.t0 < 1000) {
      const [px, py] = L.at(sl.x, sl.y + 0.36);
      ctx.globalAlpha = Math.max(0, 1 - (now - sl.t0) / 1000);
      label(ctx, 'slipped!', px, py, INK.agent, 'center', `bold ${Math.max(11, Math.min(14, L.cell / 5))}px ui-sans-serif, system-ui`);
      ctx.globalAlpha = 1;
    }
    // Episode end banner.
    const ep = episodeRef.current;
    if (ep.over) {
      const won = spec.cells[agentRef.current] === 'goal';
      const [px, py] = L.at((spec.width - 1) / 2, -0.25);
      label(
        ctx,
        `${won ? 'Reached the goal' : 'Fell in a pit'}: return ${signed(ep.ret)}`,
        px,
        Math.max(10, py),
        won ? INK.reward : INK.penalty,
        'center',
        'bold 13px ui-sans-serif, system-ui'
      );
    }
  };

  const paint = (s: number) => {
    if (tool === 'drive') return;
    setSpec((prev) => (prev.cells[s] === tool ? prev : withCell(prev, s, tool)));
  };

  const loadPreset = (p: BuilderPreset) => {
    setPreset(p);
    setPinned(null);
    setSpec((prev) =>
      makeSpec(p, { slip: prev.slip, stepReward: prev.stepReward, goalReward: prev.goalReward, pitReward: prev.pitReward })
    );
    agentRef.current = -1; // forces a respawn at the new start
  };

  const nStates = spec.cells.filter((c) => c !== 'wall').length;
  const nTerminal = spec.cells.filter((c) => c === 'goal' || c === 'pit').length;
  const ep = episodeRef.current;

  const onKeyDown = (e: React.KeyboardEvent) => {
    const map: Record<string, number> = { ArrowUp: 0, ArrowRight: 1, ArrowDown: 2, ArrowLeft: 3 };
    if (e.key in map) {
      e.preventDefault();
      move(map[e.key]);
    }
  };

  const height = spec.height > 4 ? 380 : 300;

  return (
    <DemoFrame>
      <div
        tabIndex={0}
        onKeyDown={onKeyDown}
        className="relative bg-[#0a0a1a] outline-none focus-visible:ring-2 focus-visible:ring-primary/60"
        aria-label="Gridworld editor. Use the arrow keys to drive the agent."
      >
        <GridworldCanvas
          spec={spec}
          height={height}
          agent={agentPos}
          trail={ep.trail}
          overlay={overlay}
          deps={[now, inspected, action, tool]}
          onCellDown={(s) => {
            if (tool === 'drive') setPinned((p) => (p === s ? null : s));
            else paint(s);
          }}
          onCellMove={(s) => paint(s)}
          onCellHover={setHover}
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-4">
          <div className="grid grid-cols-3 gap-1" role="group" aria-label="Drive the agent">
            <span />
            <ActionButton onClick={() => move(0)} aria-label="Move up" primary={action === 0}>
              ↑
            </ActionButton>
            <span />
            <ActionButton onClick={() => move(3)} aria-label="Move left" primary={action === 3}>
              ←
            </ActionButton>
            <ActionButton onClick={() => move(2)} aria-label="Move down" primary={action === 2}>
              ↓
            </ActionButton>
            <ActionButton onClick={() => move(1)} aria-label="Move right" primary={action === 1}>
              →
            </ActionButton>
          </div>
          <div className="grid flex-1 grid-cols-3 gap-3 sm:grid-cols-5">
            <DemoStat value={signed(ep.ret)} label="return so far (sum of rewards)" />
            <DemoStat value={ep.steps} label="steps this episode" />
            <DemoStat value={nStates} label="states (non-wall cells)" />
            <DemoStat value={nTerminal} label="terminal states" />
            <DemoStat value={4} label="actions ↑ → ↓ ←" />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs text-muted-foreground">Click or drag on the grid to:</span>
          <OptionGroup options={TOOLS} value={tool} onValueChange={setTool} aria-label="Paint tool" />
          <ToggleButton pressed={randomAgent} onPressedChange={setRandomAgent}>
            Random agent
          </ToggleButton>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs text-muted-foreground">World:</span>
          <OptionGroup options={PRESET_OPTIONS} value={preset} onValueChange={loadPreset} aria-label="Preset world" />
          <ActionButton onClick={() => resetEpisode(mdp.start)}>Restart episode</ActionButton>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider
            label="Slip probability"
            value={spec.slip}
            min={0}
            max={0.5}
            step={0.02}
            displayValue={`${spec.slip.toFixed(2)}  (${(1 - spec.slip).toFixed(2)} / ${(spec.slip / 2).toFixed(2)} / ${(spec.slip / 2).toFixed(2)})`}
            onValueChange={(v) => setSpec((p) => ({ ...p, slip: v }))}
          />
          <LabeledSlider
            label="Step reward"
            value={spec.stepReward}
            min={-0.2}
            max={0}
            step={0.01}
            displayValue={signed(spec.stepReward)}
            onValueChange={(v) => setSpec((p) => ({ ...p, stepReward: v }))}
          />
          <LabeledSlider
            label="Goal reward"
            value={spec.goalReward}
            min={0}
            max={2}
            step={0.1}
            displayValue={`+${spec.goalReward.toFixed(1)}`}
            onValueChange={(v) => setSpec((p) => ({ ...p, goalReward: v }))}
          />
          <LabeledSlider
            label="Pit reward"
            value={spec.pitReward}
            min={-2}
            max={0}
            step={0.1}
            displayValue={signed(spec.pitReward, 1)}
            onValueChange={(v) => setSpec((p) => ({ ...p, pitReward: v }))}
          />
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          <DemoCallout>
            <div className="mb-1 text-xs text-muted-foreground">
              {inspectable
                ? `Outcomes from cell (${cellXY(spec, inspected).join(', ')}) — ${hover !== null ? 'hovered' : pinned !== null ? 'tapped' : 'where the agent stands'}`
                : 'Hover or tap a floor cell to see its outcomes'}
            </div>
            {inspectable && (
              <div className="space-y-0.5 font-mono text-xs">
                {ACTIONS.map((name, a) => (
                  <div key={name} className={a === action ? 'font-bold text-foreground' : 'text-muted-foreground'}>
                    {ARROWS[a]} {name.padEnd(5, ' ')}:{' '}
                    {mdp.outcomes[inspected][a]
                      .map((o) => `${o.p.toFixed(2)} → (${cellXY(spec, o.next).join(',')}) r ${fmtReward(o.reward)}`)
                      .join('   ')}
                  </div>
                ))}
              </div>
            )}
          </DemoCallout>
          <div className="rounded-lg border p-3">
            <div className="mb-1 text-xs text-muted-foreground">Recent episodes (newest first)</div>
            {log.length === 0 ? (
              <div className="text-xs text-muted-foreground">Drive into the goal or a pit to finish an episode.</div>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {log.map((e) => (
                  <span
                    key={e.id}
                    className={`rounded px-2 py-0.5 font-mono text-xs ${
                      e.outcome === 'goal' ? 'bg-emerald-500/15 text-emerald-400' : 'bg-rose-500/15 text-rose-400'
                    }`}
                    title={`${e.steps} steps`}
                  >
                    {signed(e.ret)} · {e.steps} steps
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        <DemoNote>
          Orange arrows are the transition fan P(s′ | s, a) for the outlined cell and the highlighted action (thicker
          means likelier; a loop means bumping a wall and staying put). Rewards arrive on entering a cell: the step
          reward on floor, the goal’s or pit’s reward on those, which end the episode. The keyboard arrows also drive once
          the grid has focus.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
