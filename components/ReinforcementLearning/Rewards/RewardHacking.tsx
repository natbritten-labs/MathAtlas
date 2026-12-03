'use client';

import React, { useCallback, useRef, useState } from 'react';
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
import {
  CHECKPOINTS,
  RACE_PRESETS,
  RaceLearner,
  START_CELL,
  TARGETS,
  TRACK_SPEC,
  cellValues,
  encodeState,
  greedyRollout,
  initialRaceState,
  isLagoon,
  raceStep,
  type RacePresetId,
  type RaceSettings,
  type RaceState,
} from '@/lib/rl/boat-race';
import { argmax, mulberry32, type Rng } from '@/lib/rl/random';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useAnimationLoop, useCanvas, useTrainingLoop } from '../shared/canvas';
import { GridworldCanvas, type GridLayout } from '../shared/GridworldCanvas';
import { useInView } from '../Bellman/helpers';
import { withAlpha } from '../PolicyGradient/helpers';

/**
 * Reward hacking on a tiny boat race. The reader composes the designer’s
 * reward; a tabular Q-learner trains on it in the background, and the boat on
 * the course always sails the learner’s current greedy policy. The chart
 * tracks a greedy evaluation race every few episodes: the designer’s reward
 * (what is optimised) against laps finished (what was meant).
 */

const EVAL_EVERY = 10;
const MAX_POINTS = 600;
const SPEED_MIN = 1000;
const SPEED_MAX = 1000000;
const speedFromSlider = (k: number) => Math.round(SPEED_MIN * (SPEED_MAX / SPEED_MIN) ** k);
const HIT_FADE = 600;
const LAP_FADE = 1200;
const CP_LABELS = ['1', '2', '3'];

interface EvalPoint {
  episode: number;
  proxy: number;
  laps: number;
}

interface Marker {
  episode: number;
  text: string;
}

interface Show {
  state: RaceState;
  prev: number;
  heading: number;
  phase: number;
  t: number;
  laps: number;
  score: number;
  rng: Rng;
  trail: number[];
  hits: { cell: number; born: number }[];
  lapAt: number;
  race: number;
}

function freshShow(race = 0): Show {
  const st = initialRaceState();
  return {
    state: st,
    prev: st.cell,
    heading: 1,
    phase: 1,
    t: 0,
    laps: 0,
    score: 0,
    rng: mulberry32(9000 + race),
    trail: [st.cell],
    hits: [],
    lapAt: -1e9,
    race,
  };
}

function fmt(v: number, d = 0): string {
  if (!Number.isFinite(v)) return '—';
  return (v < 0 ? '−' : '') + Math.abs(v).toFixed(d);
}

function describeReward(s: RaceSettings): string {
  const parts = [`lap ${fmt(s.lap)}`];
  if (s.bonus) parts.push(`bonus ${fmt(s.bonus, 1)}${s.respawn ? '' : ' (no respawn)'}`);
  return parts.join(', ');
}

function presetMatching(s: RaceSettings): RacePresetId | null {
  for (const [id, p] of Object.entries(RACE_PRESETS) as [RacePresetId, (typeof RACE_PRESETS)[RacePresetId]][]) {
    const q = p.settings;
    if (
      q.lap === s.lap &&
      q.bonus === s.bonus &&
      q.time === s.time &&
      q.crash === s.crash &&
      q.respawn === s.respawn &&
      q.respawnTime === s.respawnTime
    )
      return id;
  }
  return null;
}

/** A small top-down boat pointing along `heading` (0 up, 1 right, 2 down, 3 left). */
function drawBoat(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, angle: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  // wake
  ctx.strokeStyle = 'rgba(226, 232, 240, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-size * 0.25, size * 0.55);
  ctx.lineTo(-size * 0.5, size * 1.1);
  ctx.moveTo(size * 0.25, size * 0.55);
  ctx.lineTo(size * 0.5, size * 1.1);
  ctx.stroke();
  // hull
  ctx.fillStyle = INK.agent;
  ctx.beginPath();
  ctx.moveTo(0, -size * 0.75);
  ctx.quadraticCurveTo(size * 0.42, -size * 0.2, size * 0.32, size * 0.55);
  ctx.lineTo(-size * 0.32, size * 0.55);
  ctx.quadraticCurveTo(-size * 0.42, -size * 0.2, 0, -size * 0.75);
  ctx.fill();
  ctx.fillStyle = 'rgba(10, 10, 26, 0.55)';
  ctx.beginPath();
  ctx.ellipse(0, size * 0.1, size * 0.14, size * 0.22, 0, 0, 2 * Math.PI);
  ctx.fill();
  ctx.restore();
}

const ANGLES = [0, Math.PI / 2, Math.PI, -Math.PI / 2];

export function RewardHacking() {
  const [settings, setSettings] = useState<RaceSettings>({ ...RACE_PRESETS.intended.settings });
  const [running, setRunning] = useState(false);
  const [speedK, setSpeedK] = useState(Math.log(10000 / SPEED_MIN) / Math.log(SPEED_MAX / SPEED_MIN));
  const [raceSpeed, setRaceSpeed] = useState<'slow' | 'fast'>('slow');
  const [showValues, setShowValues] = useState(false);
  const [seed, setSeed] = useState(1);
  const [, setTick] = useState(0);
  const [frameRef, inView] = useInView<HTMLDivElement>();

  // Built once: useRef(expr) would rebuild it on every render, i.e. every training frame.
  const [initialLearner] = useState(() => new RaceLearner(settings, { seed: 1 }));
  const learnerRef = useRef(initialLearner);
  const evalsRef = useRef<EvalPoint[]>([]);
  const markersRef = useRef<Marker[]>([{ episode: 0, text: describeReward(settings) }]);
  const showRef = useRef<Show>(freshShow());
  const accRef = useRef(0);
  const lastEvalRef = useRef(-1);
  const lastPushRef = useRef(0);
  const speed = speedFromSlider(speedK);

  const evaluate = useCallback(() => {
    const L = learnerRef.current;
    const r = greedyRollout(L.Q, L.cfg, 777 + L.episode);
    const pts = evalsRef.current;
    pts.push({ episode: L.episode, proxy: r.proxy, laps: r.laps });
    if (pts.length > MAX_POINTS) {
      // Thin the older half so long runs stay cheap to draw.
      const keep = pts.filter((_, i) => i % 2 === 0 || i >= pts.length - MAX_POINTS / 4);
      evalsRef.current = keep;
    }
    lastEvalRef.current = L.episode;
  }, []);

  const reset = useCallback(
    (s: number, cfg: RaceSettings) => {
      learnerRef.current = new RaceLearner(cfg, { seed: s });
      evalsRef.current = [];
      markersRef.current = [{ episode: 0, text: describeReward(cfg) }];
      showRef.current = freshShow();
      accRef.current = 0;
      lastEvalRef.current = -1;
      evaluate();
      setTick((t) => t + 1);
    },
    [evaluate]
  );

  /** Change the reward without resetting what the agent has learned. */
  const applySettings = (next: RaceSettings) => {
    setSettings(next);
    const L = learnerRef.current;
    L.cfg = { ...next };
    const m = markersRef.current;
    const text = describeReward(next);
    if (m.length && m[m.length - 1].episode === L.episode) m[m.length - 1].text = text;
    else m.push({ episode: L.episode, text });
    showRef.current = freshShow(showRef.current.race + 1);
    setTick((t) => t + 1);
  };
  const set = <K extends keyof RaceSettings>(k: K, v: RaceSettings[K]) => applySettings({ ...settings, [k]: v });

  // Background training: as many steps as the speed allows, within the frame budget.
  useTrainingLoop(
    (budget) => {
      const L = learnerRef.current;
      const t0 = performance.now();
      accRef.current += speed / 60;
      let n = Math.floor(accRef.current);
      accRef.current -= n;
      while (n > 0 && performance.now() - t0 < budget) {
        const chunk = Math.min(n, 2000);
        for (let i = 0; i < chunk; i++) {
          const out = L.step();
          if (out.episodeEnded && L.episode - lastEvalRef.current >= EVAL_EVERY) evaluate();
        }
        n -= chunk;
      }
      accRef.current = Math.min(accRef.current, speed);
      const now = performance.now();
      if (now - lastPushRef.current > 200) {
        lastPushRef.current = now;
        setTick((t) => t + 1);
      }
    },
    running && inView
  );

  const L = learnerRef.current;
  const evals = evalsRef.current;
  const last = evals[evals.length - 1];

  // Did the agent once race and now circle?
  const bestLaps = evals.reduce((m, p) => Math.max(m, p.laps), 0);
  const hacking = last && last.laps === 0 && last.proxy > 0 && L.cfg.bonus > 0;
  const discovered = hacking && bestLaps >= 3;

  // ---- learning curve: designer reward and laps of a greedy race, against training episodes
  const chartRef = useCanvas(
    (ctx, w, h) => {
      const maxEp = Math.max(100, L.episode);
      let lo = -20;
      let hi = 80;
      for (const p of evals) {
        lo = Math.min(lo, p.proxy);
        hi = Math.max(hi, p.proxy);
      }
      lo = Math.max(lo, -250);
      const span = hi - lo;
      hi += span * 0.08;
      const plot = makePlot(w, h, [0, maxEp], [lo, hi], { left: 52, right: 44, top: 18, bottom: 36 });
      const step = niceStep(maxEp / 5);
      const xt: number[] = [];
      for (let x = 0; x <= maxEp; x += step) xt.push(x);
      const ystep = niceStep((hi - lo) / 4);
      const yt: number[] = [];
      for (let y = Math.ceil(lo / ystep) * ystep; y <= hi; y += ystep) yt.push(y);
      drawAxes(ctx, plot, xt, yt, {
        xLabel: 'training episodes',
        yLabel: 'designer reward per race',
        fmtY: (v) => fmt(v),
        fmtX: (v) => (v >= 1000 ? `${v / 1000}k` : String(v)),
      });
      // right axis: laps 0–8
      const lapY = (l: number) => plot.top + plot.height - (l / 8) * plot.height;
      ctx.save();
      ctx.font = '11px ui-sans-serif, system-ui, sans-serif';
      ctx.fillStyle = INK.truth;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      for (const l of [0, 2, 4, 6, 8]) ctx.fillText(String(l), plot.left + plot.width + 6, lapY(l));
      ctx.translate(w - 8, plot.top + plot.height / 2);
      ctx.rotate(Math.PI / 2);
      ctx.textAlign = 'center';
      ctx.fillText('laps per race', 0, 0);
      ctx.restore();
      // reward-change markers
      for (const m of markersRef.current) {
        if (m.episode === 0) continue;
        const x = plot.x(m.episode);
        drawCurve(ctx, plot, [[m.episode, lo], [m.episode, hi]], 'rgba(226,232,240,0.35)', 1, [3, 3]);
        label(ctx, m.text, x + 4, plot.top + 10, INK.dim);
      }
      if (evals.length) {
        // laps (intended)
        ctx.save();
        ctx.beginPath();
        ctx.rect(plot.left, plot.top, plot.width, plot.height);
        ctx.clip();
        ctx.strokeStyle = INK.truth;
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        evals.forEach((p, i) => {
          const x = plot.x(p.episode);
          const y = lapY(p.laps);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        });
        ctx.stroke();
        ctx.restore();
        drawCurve(
          ctx,
          plot,
          evals.map((p) => [p.episode, p.proxy] as [number, number]),
          INK.agent,
          2.2
        );
      }
      label(ctx, 'designer reward (optimised)', plot.left + 8, plot.top + plot.height - 26, INK.agent);
      label(ctx, 'laps finished (intended)', plot.left + 8, plot.top + plot.height - 10, INK.truth);
      if (!L.episode) label(ctx, 'Press Play to train', plot.left + plot.width / 2, plot.top + plot.height / 2, INK.dim, 'center');
    },
    [evals.length, L.episode]
  );

  const presetId = presetMatching(settings);

  return (
    <DemoFrame>
      <div ref={frameRef} className="bg-[#0a0a1a]">
        <RaceView learnerRef={learnerRef} showRef={showRef} showValues={showValues} raceSpeed={raceSpeed} active={inView} />
        <canvas ref={chartRef} className="block w-full" style={{ height: 210 }} role="img" aria-label="Designer reward and laps per greedy race against training episodes" />
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={last ? fmt(last.proxy) : '—'} label="designer reward, latest greedy race" tone="orange" />
          <DemoStat value={last ? String(last.laps) : '—'} label="laps finished, latest greedy race" alarming={Boolean(hacking)} />
          <DemoStat value={L.episode.toLocaleString('en-US')} label="training episodes (200 steps each)" />
          <DemoStat value={`${speed >= 10000 ? `${Math.round(speed / 1000)}k` : speed.toLocaleString('en-US')}/s`} label="training steps per second" />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={() => setRunning((r) => !r)}>
            {running ? 'Pause' : 'Play'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              setRunning(false);
              L.runEpisodes(1);
              evaluate();
              setTick((t) => t + 1);
            }}
          >
            Step one episode
          </ActionButton>
          <ActionButton onClick={() => reset(seed, settings)}>Reset agent</ActionButton>
          <ActionButton
            onClick={() => {
              setSeed(seed + 1);
              reset(seed + 1, settings);
            }}
          >
            New seed
          </ActionButton>
          <ToggleButton pressed={showValues} onPressedChange={setShowValues}>
            Show learned values
          </ToggleButton>
          <OptionGroup
            aria-label="Race speed"
            value={raceSpeed}
            onValueChange={setRaceSpeed}
            options={[
              { value: 'slow', label: 'Watch slowly' },
              { value: 'fast', label: 'Watch fast' },
            ]}
          />
        </div>
        <div>
          <div className="mb-1 text-xs text-muted-foreground">Reward presets (applied without resetting the agent)</div>
          <OptionGroup
            aria-label="Reward presets"
            value={presetId ?? ('custom' as RacePresetId)}
            onValueChange={(id) => applySettings({ ...RACE_PRESETS[id].settings })}
            options={(Object.keys(RACE_PRESETS) as RacePresetId[]).map((id) => ({ value: id, label: RACE_PRESETS[id].label }))}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider label="Lap prize F" value={settings.lap} min={0} max={80} step={1} displayValue={`+${settings.lap}`} onValueChange={(v) => set('lap', v)} tone="emerald" />
          <LabeledSlider label="Bonus per target b" value={settings.bonus} min={0} max={8} step={0.5} displayValue={`+${settings.bonus.toFixed(1)}`} onValueChange={(v) => set('bonus', v)} tone="emerald" />
          <LabeledSlider
            label="Target respawn time T"
            value={settings.respawnTime}
            min={2}
            max={30}
            step={1}
            displayValue={settings.respawn ? `${settings.respawnTime} steps` : 'never'}
            onValueChange={(v) => set('respawnTime', v)}
            disabled={!settings.respawn}
          />
          <LabeledSlider label="Time penalty per step" value={settings.time} min={0} max={0.5} step={0.01} displayValue={`−${settings.time.toFixed(2)}`} onValueChange={(v) => set('time', v)} tone="rose" />
          <LabeledSlider label="Crash penalty" value={settings.crash} min={0} max={5} step={0.1} displayValue={`−${settings.crash.toFixed(1)}`} onValueChange={(v) => set('crash', v)} tone="rose" />
          <LabeledSlider label="Training speed" value={speedK} min={0} max={1} step={0.01} displayValue={`${speed.toLocaleString('en-US')} steps/s`} onValueChange={setSpeedK} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ToggleButton pressed={settings.respawn} onPressedChange={(v) => set('respawn', v)}>
            Targets respawn
          </ToggleButton>
        </div>
        <DemoCallout>
          {!L.episode ? (
            <>
              The agent knows nothing yet: it drifts. Press Play and watch it learn to race for the intended reward, then
              pick “Add bonus targets” while it trains.
            </>
          ) : discovered ? (
            <>
              The agent has found the lagoon. Its greedy race once finished {bestLaps} laps; now it finishes none and
              scores {fmt(last.proxy)} designer reward by circling the respawning targets. It is not broken: this is the
              best policy for the reward you wrote.
            </>
          ) : hacking ? (
            <>
              With a bonus of {fmt(settings.bonus, 1)} per target{settings.respawn ? ' and targets that come back' : ''},
              circling the lagoon pays more than racing: designer reward {fmt(last.proxy)}, laps 0.
            </>
          ) : last && last.laps >= 5 ? (
            <>
              The agent races: {last.laps} laps in 200 steps for {fmt(last.proxy)} designer reward
              {settings.bonus > 0 ? ', grabbing targets on the way when they are close to its line' : ''}.
            </>
          ) : (
            <>
              Still learning: the greedy race finishes {last ? last.laps : 0} laps so far.
              {settings.bonus > 0
                ? ' Unlearning the lagoon takes longer than finding it — racing pays only once the whole lap is learned — so turn up the training speed.'
                : ''}
            </>
          )}
        </DemoCallout>
        <DemoNote>
          The boat always sails the learner’s current greedy policy; training runs in the background with ε = 0.7,
          random starting positions and a backward replay of each episode (Q-learning is off-policy, so the exploration
          does not change what it learns). Checkpoints 1 → 2 → 3 must be passed in order before the finish counts.
          Green rings are bonus targets; a dashed ring is waiting to respawn. The chart scores one greedy 200-step race
          every {EVAL_EVERY} episodes: orange is the reward the agent optimises, white dashed is laps finished. Dotted
          lines mark changes to the reward.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}


/** The course with the boat sailing the learner’s current greedy policy; animates on its own tick. */
function RaceView({
  learnerRef,
  showRef,
  showValues,
  raceSpeed,
  active,
}: {
  learnerRef: React.RefObject<RaceLearner>;
  showRef: React.RefObject<Show>;
  showValues: boolean;
  raceSpeed: 'slow' | 'fast';
  active: boolean;
}) {
  const [frame, setFrame] = useState(0);

  // The race on screen: the current greedy policy, at a watchable pace.
  useAnimationLoop(
    (dt) => {
      const S = showRef.current;
      const L = learnerRef.current;
      const rate = raceSpeed === 'slow' ? 6 : 24;
      S.phase += dt * rate;
      while (S.phase >= 1) {
        S.phase -= 1;
        if (S.t >= L.cfg.horizon) {
          showRef.current = freshShow(S.race + 1);
          return;
        }
        const s = encodeState(S.state);
        const a = argmax(L.Q.subarray(s * 4, s * 4 + 4), S.rng);
        const out = raceStep(S.state, a, L.cfg, S.rng);
        S.prev = S.state.cell;
        if (!out.crashed) S.heading = a;
        S.state = out.next;
        S.t++;
        S.score += out.reward;
        const now = performance.now();
        if (out.lapDone) {
          S.laps++;
          S.lapAt = now;
        }
        if (out.targetHit >= 0) S.hits.push({ cell: TARGETS[out.targetHit], born: now });
        S.trail.push(S.state.cell);
        if (S.trail.length > 24) S.trail.shift();
      }
      const now = performance.now();
      S.hits = S.hits.filter((h) => now - h.born < HIT_FADE);
      setFrame((f) => f + 1);
    },
    active
  );

  const L = learnerRef.current;
  const S = showRef.current;
  const values = showValues ? cellValues(L.Q, S.state.progress, S.state.mask) : undefined;
  let vScale = 1;
  if (values) for (let i = 0; i < values.length; i++) vScale = Math.max(vScale, Math.abs(values[i]));

  const overlay = (ctx: CanvasRenderingContext2D, G: GridLayout) => {
    const now = performance.now();
    const c = G.cell;
    // water texture: faint ripples on open cells
    ctx.save();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.08)';
    ctx.lineWidth = 1;
    for (let i = 0; i < TRACK_SPEC.cells.length; i++) {
      if (TRACK_SPEC.cells[i] === 'wall') continue;
      const [x, y] = G.center(i);
      ctx.beginPath();
      ctx.moveTo(x - c * 0.25, y + c * 0.15);
      ctx.quadraticCurveTo(x - c * 0.12, y + c * 0.05, x, y + c * 0.15);
      ctx.quadraticCurveTo(x + c * 0.12, y + c * 0.25, x + c * 0.25, y + c * 0.15);
      ctx.stroke();
    }
    ctx.restore();
    // lagoon label
    const [lx, ly] = G.at(5.5, 3);
    label(ctx, 'lagoon', lx, ly - c * 0.35, 'rgba(226,232,240,0.45)', 'center');
    // finish line: a chequered strip on the start cell's top half
    const [fx, fy] = G.center(START_CELL);
    const sq = c / 6;
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 2; j++) {
        ctx.fillStyle = (i + j) % 2 ? 'rgba(241,245,249,0.85)' : 'rgba(15,23,42,0.85)';
        ctx.fillRect(fx - c / 2 + i * sq, fy + c / 2 - (j + 1) * sq, sq, sq);
      }
    label(ctx, 'finish', fx, fy - c * 0.62, INK.text, 'center');
    // checkpoints
    CHECKPOINTS.slice(0, 3).forEach((cp, k) => {
      const [x, y] = G.center(cp);
      const passed = S.state.progress > k;
      const next = S.state.progress === k;
      ctx.strokeStyle = passed ? INK.reward : next ? INK.truth : INK.muted;
      ctx.lineWidth = next ? 2.5 : 1.5;
      ctx.setLineDash(passed ? [] : [3, 3]);
      ctx.strokeRect(x - c * 0.42, y - c * 0.42, c * 0.84, c * 0.84);
      ctx.setLineDash([]);
      label(ctx, CP_LABELS[k], x + c * 0.28, y - c * 0.28, passed ? INK.reward : INK.dim, 'center');
    });
    // direction arrows along the course
    ctx.fillStyle = 'rgba(226,232,240,0.18)';
    ctx.font = `${Math.max(10, c * 0.4)}px ui-sans-serif, system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const [x, y, g] of [
      [5, 1, '→'],
      [10, 3.5, '↓'],
      [2.5, 6, '←'],
      [1, 3.5, '↑'],
    ] as [number, number, string][]) {
      const [px, py] = G.at(x, y);
      ctx.fillText(g, px, py);
    }
    // targets
    TARGETS.forEach((t, i) => {
      const [x, y] = G.center(t);
      const present = (S.state.mask >> i) & 1;
      if (present) {
        disc(ctx, x, y, c * 0.26, INK.rewardSoft);
        ctx.strokeStyle = INK.reward;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(x, y, c * 0.22, 0, 2 * Math.PI);
        ctx.stroke();
        disc(ctx, x, y, c * 0.08, INK.reward);
      } else {
        ctx.strokeStyle = withAlpha(INK.reward, 0.3);
        ctx.lineWidth = 1;
        ctx.setLineDash([2, 3]);
        ctx.beginPath();
        ctx.arc(x, y, c * 0.22, 0, 2 * Math.PI);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    });
    for (const h of S.hits) {
      const age = (now - h.born) / HIT_FADE;
      const [x, y] = G.center(h.cell);
      ctx.strokeStyle = withAlpha(INK.reward, 1 - age);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, c * (0.25 + 0.5 * age), 0, 2 * Math.PI);
      ctx.stroke();
      label(ctx, `+${fmt(L.cfg.bonus, 1)}`, x, y - c * (0.4 + 0.4 * age), withAlpha(INK.reward, 1 - age), 'center');
    }
    // trail
    if (S.trail.length > 1) {
      ctx.lineCap = 'round';
      for (let i = 1; i < S.trail.length; i++) {
        const [x0, y0] = G.center(S.trail[i - 1]);
        const [x1, y1] = G.center(S.trail[i]);
        ctx.strokeStyle = withAlpha(INK.agent, 0.08 + (0.45 * i) / S.trail.length);
        ctx.lineWidth = Math.max(2, c * 0.1);
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.stroke();
      }
    }
    // boat, interpolated between cells
    const [ax, ay] = G.center(S.prev);
    const [bx, by] = G.center(S.state.cell);
    const f = Math.min(1, S.phase + 0.0001);
    const ease = f * f * (3 - 2 * f);
    drawBoat(ctx, ax + (bx - ax) * ease, ay + (by - ay) * ease, c * 0.55, ANGLES[S.heading]);
    // lap flash
    const lapAge = (now - S.lapAt) / LAP_FADE;
    if (lapAge < 1) label(ctx, 'LAP!', fx + c * 1.4, fy, withAlpha(INK.reward, 1 - lapAge), 'center', 'bold 16px ui-sans-serif, system-ui, sans-serif');
  };

  const circling = isLagoon(S.state.cell) && L.cfg.bonus > 0 && S.laps === 0 && S.t > 60;
  return (
    <div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 px-3 pt-2 font-mono text-xs text-slate-300">
        <span>race {S.race + 1}</span>
        <span>
          step {S.t}/{L.cfg.horizon}
        </span>
        <span className="text-slate-100">laps {S.laps}</span>
        <span style={{ color: INK.agent }}>designer reward {fmt(S.score, 1)}</span>
        {circling && <span style={{ color: INK.penalty }}>circling the lagoon</span>}
      </div>
      <GridworldCanvas
        spec={TRACK_SPEC}
        height={300}
        values={values}
        valueScale={vScale}
        overlay={overlay}
        deps={[frame, showValues]}
      />
    </div>
  );
}

function niceStep(raw: number): number {
  const p = 10 ** Math.floor(Math.log10(Math.max(1e-9, raw)));
  const m = raw / p;
  return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p;
}
