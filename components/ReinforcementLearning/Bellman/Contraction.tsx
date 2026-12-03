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
} from '@/components/shared/DemoControls';
import { greedyPolicy, supDistance, uniformPolicy } from '@/lib/rl/mdp';
import { mulberry32 } from '@/lib/rl/random';
import {
  DEFAULT_TWO_STATE,
  type Operator,
  type TwoStateParams,
  applyOperator,
  contractionRoom,
  distanceSeries,
  fixedPoint,
  twoStateMDP,
} from '@/lib/rl/dp';
import { INK, SERIES, disc, drawAxes, drawCurve, label, makePlot, superscript, useAnimationLoop, useCanvas } from '../shared/canvas';
import { sci, useInView } from './helpers';

/**
 * The Bellman operator is a γ-contraction. Left: a two-state MDP, so a value
 * function is a point (V(s₁), V(s₂)) in the plane. Two hundred random guesses
 * are pushed through T together; the smallest sup-norm square around the fixed
 * point that holds them all shrinks by at least γ per step (dashed: the
 * guaranteed γᵏ R₀). Right: in a 100-cell room, log ‖Tᵏ U − Tᵏ V‖∞ for random
 * pairs falls along lines of slope log γ.
 */

const N_DOTS = 200;
const TRAIL = 6;
const MOVE_TIME = 0.45; // seconds per application of T while animating
const PLAY_GAP = 0.25; // pause between applications when playing
const K_RIGHT = 80;
const N_PAIRS = 6;
const HEIGHT = 360;

type PolicyKey = 'stay-stay' | 'move-move' | 'move-stay' | 'stay-move';
const POLICIES: { value: PolicyKey; label: string; policy: number[] }[] = [
  { value: 'stay-stay', label: 'stay, stay', policy: [0, 0] },
  { value: 'move-move', label: 'move, move', policy: [1, 1] },
  { value: 'move-stay', label: 'move from s₁, stay in s₂', policy: [1, 0] },
  { value: 'stay-move', label: 'stay in s₁, move from s₂', policy: [0, 1] },
];
const ACTION_NAMES = ['stay', 'move'];

interface Dot {
  from: [number, number];
  to: [number, number];
  trail: [number, number][];
}

function scatter(center: ArrayLike<number>, R: number, seed: number): Dot[] {
  const rng = mulberry32(seed);
  return Array.from({ length: N_DOTS }, () => {
    const p: [number, number] = [center[0] + (rng() * 2 - 1) * R, center[1] + (rng() * 2 - 1) * R];
    return { from: p, to: p, trail: [] };
  });
}

function ease(t: number): number {
  return t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
}

/** A small picture of the two-state MDP. */
function TwoStateDiagram({ params }: { params: TwoStateParams }) {
  const f = (v: number) => (v > 0 ? `+${v}` : `${v}`);
  return (
    <svg viewBox="0 0 260 92" className="h-20 w-full max-w-xs" role="img" aria-label="Two-state MDP diagram">
      <defs>
        <marker id="bellman-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M0,0 L10,5 L0,10 z" fill={INK.dim} />
        </marker>
      </defs>
      <path d="M 52 40 C 20 0, 100 0, 72 40" fill="none" stroke={INK.reward} strokeWidth="1.5" markerEnd="url(#bellman-arrow)" />
      <path d="M 188 40 C 160 0, 240 0, 212 40" fill="none" stroke={INK.reward} strokeWidth="1.5" markerEnd="url(#bellman-arrow)" />
      <path d="M 86 56 Q 130 40 174 56" fill="none" stroke={INK.agent} strokeWidth="1.5" markerEnd="url(#bellman-arrow)" />
      <path d="M 174 68 Q 130 84 86 68" fill="none" stroke={INK.agent} strokeWidth="1.5" markerEnd="url(#bellman-arrow)" />
      <circle cx="62" cy="62" r="20" fill={INK.floor} stroke={INK.dim} />
      <circle cx="198" cy="62" r="20" fill={INK.floor} stroke={INK.dim} />
      <text x="62" y="66" textAnchor="middle" fontSize="13" fill={INK.text}>s₁</text>
      <text x="198" y="66" textAnchor="middle" fontSize="13" fill={INK.text}>s₂</text>
      <text x="62" y="10" textAnchor="middle" fontSize="11" fill={INK.reward}>stay {f(params.stayReward1)}</text>
      <text x="198" y="10" textAnchor="middle" fontSize="11" fill={INK.reward}>stay {f(params.stayReward2)}</text>
      <text x="130" y="40" textAnchor="middle" fontSize="11" fill={INK.agent}>move {f(params.moveReward)}</text>
      <text x="130" y="91" textAnchor="middle" fontSize="10" fill={INK.dim}>each action does the opposite with probability {params.fail}</text>
    </svg>
  );
}

export function Contraction() {
  const [params, setParams] = useState<TwoStateParams>(DEFAULT_TWO_STATE);
  const [gamma, setGamma] = useState(0.9);
  const [opKind, setOpKind] = useState<'optimal' | 'policy'>('optimal');
  const [policyKey, setPolicyKey] = useState<PolicyKey>('stay-stay');
  const [seed, setSeed] = useState(1);
  const [playing, setPlaying] = useState(false);
  const [, setTick] = useState(0);
  const [frameRef, inView] = useInView<HTMLDivElement>();

  const mdp = useMemo(() => twoStateMDP(params), [params]);
  const op = useMemo<Operator>(
    () => (opKind === 'optimal' ? { kind: 'optimal' } : { kind: 'policy', policy: POLICIES.find((p) => p.value === policyKey)!.policy }),
    [opKind, policyKey]
  );
  const Vfix = useMemo(() => fixedPoint(mdp, gamma, op), [mdp, gamma, op]);
  const Vstar = useMemo(() => fixedPoint(mdp, gamma, { kind: 'optimal' }), [mdp, gamma]);
  const bestPolicy = useMemo(() => greedyPolicy(mdp, Vstar, gamma), [mdp, Vstar, gamma]);

  // The view holds the initial cloud and every operator's fixed point.
  const view = useMemo(() => {
    const fps = [Vstar, ...POLICIES.map((p) => fixedPoint(mdp, gamma, { kind: 'policy', policy: p.policy }))];
    const R0 = Math.max(4, 0.6 * Math.max(...fps.map((v) => supDistance(v, [0, 0]))));
    let x0 = Vstar[0] - R0;
    let x1 = Vstar[0] + R0;
    let y0 = Vstar[1] - R0;
    let y1 = Vstar[1] + R0;
    for (const v of fps) {
      x0 = Math.min(x0, v[0]);
      x1 = Math.max(x1, v[0]);
      y0 = Math.min(y0, v[1]);
      y1 = Math.max(y1, v[1]);
    }
    const pad = 0.08 * Math.max(x1 - x0, y1 - y0);
    return { R0, x0: x0 - pad, x1: x1 + pad, y0: y0 - pad, y1: y1 + pad };
  }, [mdp, gamma, Vstar]);

  const dotsRef = useRef<Dot[]>([]);
  const progressRef = useRef(1); // 0..1 through the current move
  const gapRef = useRef(0);
  const kRef = useRef(0);
  const R0Ref = useRef(1); // sup distance at k = 0 for the current operator
  const historyRef = useRef<number[]>([]); // largest distance after each application

  const maxDist = useCallback(
    (which: 'from' | 'to') => {
      let d = 0;
      for (const dot of dotsRef.current) d = Math.max(d, supDistance(dot[which], Vfix));
      return d;
    },
    [Vfix]
  );

  const VfixRef = useRef(Vfix);
  VfixRef.current = Vfix;

  const reset = useCallback(() => {
    dotsRef.current = scatter(Vstar, view.R0, seed);
    progressRef.current = 1;
    kRef.current = 0;
    let d0 = 0;
    for (const dot of dotsRef.current) d0 = Math.max(d0, supDistance(dot.to, VfixRef.current));
    R0Ref.current = d0;
    historyRef.current = [d0];
    setTick((t) => t + 1);
  }, [Vstar, view.R0, seed]);

  useEffect(() => {
    reset();
    setPlaying(false);
  }, [reset]);

  // A new operator restarts the count from wherever the dots are now.
  useEffect(() => {
    for (const d of dotsRef.current) d.from = d.to;
    progressRef.current = 1;
    kRef.current = 0;
    let d0 = 0;
    for (const dot of dotsRef.current) d0 = Math.max(d0, supDistance(dot.to, Vfix));
    R0Ref.current = d0;
    historyRef.current = [d0];
    setTick((t) => t + 1);
  }, [Vfix]);

  const apply = useCallback(() => {
    for (const d of dotsRef.current) {
      d.from = d.to;
      d.trail.push(d.from);
      if (d.trail.length > TRAIL) d.trail.shift();
      const next = applyOperator(mdp, d.from, gamma, op);
      d.to = [next[0], next[1]];
    }
    progressRef.current = 0;
    kRef.current++;
    let dmax = 0;
    for (const dot of dotsRef.current) dmax = Math.max(dmax, supDistance(dot.to, Vfix));
    historyRef.current.push(dmax);
    setTick((t) => t + 1);
  }, [mdp, gamma, op, Vfix]);

  const animating = progressRef.current < 1;
  useAnimationLoop((dt) => {
    if (progressRef.current < 1) {
      progressRef.current = Math.min(1, progressRef.current + dt / MOVE_TIME);
      if (progressRef.current >= 1) gapRef.current = PLAY_GAP;
    } else if (playing) {
      gapRef.current -= dt;
      if (gapRef.current <= 0) {
        if (kRef.current >= 60 || maxDist('to') < 1e-9) setPlaying(false);
        else apply();
      }
    }
    setTick((t) => t + 1);
  }, (playing || animating) && inView);

  // ---------------------------------------------------------------------------
  // Left: the plane of value functions
  // ---------------------------------------------------------------------------
  const k = kRef.current;
  const history = historyRef.current;
  const R0 = R0Ref.current;
  const current = history.at(-1) ?? 0;
  const previous = history.length >= 2 ? history.at(-2)! : NaN;
  const ratio = previous > 0 ? current / previous : NaN;

  const planeRef = useCanvas(
    (ctx, w, h) => {
      const pad = { left: 46, right: 12, top: 12, bottom: 38 };
      const spanX = view.x1 - view.x0;
      const spanY = view.y1 - view.y0;
      const ppu = Math.min((w - pad.left - pad.right) / spanX, (h - pad.top - pad.bottom) / spanY);
      const cx = (view.x0 + view.x1) / 2;
      const cy = (view.y0 + view.y1) / 2;
      const midX = pad.left + (w - pad.left - pad.right) / 2;
      const midY = pad.top + (h - pad.top - pad.bottom) / 2;
      const X = (v: number) => midX + (v - cx) * ppu;
      const Y = (v: number) => midY - (v - cy) * ppu;
      const halfW = (w - pad.left - pad.right) / 2 / ppu;
      const halfH = (h - pad.top - pad.bottom) / 2 / ppu;
      const plot = makePlot(w, h, [cx - halfW, cx + halfW], [cy - halfH, cy + halfH], pad);
      const span = Math.max(halfW, halfH) * 2;
      const stepRaw = span / 6;
      const mag = 10 ** Math.floor(Math.log10(stepRaw));
      const tickStep = [1, 2, 5, 10].map((m) => m * mag).find((s) => s >= stepRaw) ?? stepRaw;
      const ticks = (lo: number, hi: number) => {
        const out: number[] = [];
        for (let t = Math.ceil(lo / tickStep) * tickStep; t <= hi; t += tickStep) out.push(Number(t.toFixed(6)));
        return out;
      };
      drawAxes(ctx, plot, ticks(cx - halfW, cx + halfW), ticks(cy - halfH, cy + halfH), {
        xLabel: 'V(s₁)',
        yLabel: 'V(s₂)',
        fmtX: (v) => String(Math.round(v * 10) / 10),
        fmtY: (v) => String(Math.round(v * 10) / 10),
      });
      ctx.save();
      ctx.beginPath();
      ctx.rect(plot.left, plot.top, plot.width, plot.height);
      ctx.clip();

      // guaranteed ball γᵏ R₀ (dashed) and the tightest square holding every dot (solid)
      const t = ease(progressRef.current);
      const pos = (d: Dot): [number, number] => [d.from[0] + (d.to[0] - d.from[0]) * t, d.from[1] + (d.to[1] - d.from[1]) * t];
      let tight = 0;
      for (const d of dotsRef.current) tight = Math.max(tight, supDistance(pos(d), Vfix));
      const bound = R0 * gamma ** Math.max(0, k - 1 + t);
      ctx.setLineDash([6, 5]);
      ctx.strokeStyle = INK.truth;
      ctx.lineWidth = 1.2;
      ctx.strokeRect(X(Vfix[0] - bound), Y(Vfix[1] + bound), 2 * bound * ppu, 2 * bound * ppu);
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(251, 146, 60, 0.07)';
      ctx.fillRect(X(Vfix[0] - tight), Y(Vfix[1] + tight), 2 * tight * ppu, 2 * tight * ppu);
      ctx.strokeStyle = INK.agent;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(X(Vfix[0] - tight), Y(Vfix[1] + tight), 2 * tight * ppu, 2 * tight * ppu);

      // trails
      ctx.lineWidth = 1;
      for (const d of dotsRef.current) {
        const pts = [...d.trail, d.from, pos(d)];
        for (let i = 1; i < pts.length; i++) {
          ctx.strokeStyle = `rgba(56, 189, 248, ${(0.05 + (0.4 * i) / pts.length).toFixed(3)})`;
          ctx.beginPath();
          ctx.moveTo(X(pts[i - 1][0]), Y(pts[i - 1][1]));
          ctx.lineTo(X(pts[i][0]), Y(pts[i][1]));
          ctx.stroke();
        }
      }
      for (const d of dotsRef.current) {
        const [px, py] = pos(d);
        disc(ctx, X(px), Y(py), 2.4, SERIES[0]);
      }
      // the other fixed point, faintly, for comparison
      if (opKind === 'policy') {
        disc(ctx, X(Vstar[0]), Y(Vstar[1]), 4, INK.muted);
        label(ctx, 'V*', X(Vstar[0]) + 7, Y(Vstar[1]) - 8, INK.muted);
      }
      disc(ctx, X(Vfix[0]), Y(Vfix[1]), 6, INK.background);
      disc(ctx, X(Vfix[0]), Y(Vfix[1]), 4.5, opKind === 'optimal' ? INK.reward : INK.truth);
      label(ctx, opKind === 'optimal' ? 'V*' : 'Vπ', X(Vfix[0]) + 8, Y(Vfix[1]) - 9, opKind === 'optimal' ? INK.reward : INK.truth);
      ctx.restore();
      label(ctx, `k = ${k}`, plot.left + 6, plot.top + 10, INK.text);
    },
    [view, Vfix, Vstar, gamma, k, R0, opKind, progressRef.current]
  );

  // ---------------------------------------------------------------------------
  // Right: log distance against k in a bigger MDP
  // ---------------------------------------------------------------------------
  const room = useMemo(() => contractionRoom(), []);
  const roomOp = useMemo<Operator>(() => (opKind === 'optimal' ? { kind: 'optimal' } : { kind: 'policy', policy: uniformPolicy(room) }), [opKind, room]);
  const series = useMemo(() => {
    const rng = mulberry32(1000 + seed);
    return Array.from({ length: N_PAIRS }, () => {
      const scale = 2 + rng() * 18;
      const U = Float64Array.from({ length: room.nStates }, () => (rng() - 0.5) * scale);
      const V = Float64Array.from({ length: room.nStates }, () => (rng() - 0.5) * scale);
      return distanceSeries(room, gamma, roomOp, U, V, K_RIGHT);
    });
  }, [room, gamma, roomOp, seed]);

  const decayRef = useCanvas(
    (ctx, w, h) => {
      const logs = series.map((s) => s.map((d) => Math.log10(Math.max(d, 1e-300))));
      const top = Math.ceil(Math.max(...logs.map((l) => l[0])));
      const floorVal = Math.max(-16, Math.floor(Math.min(...logs.map((l) => l[K_RIGHT]))) - 1);
      const plot = makePlot(w, h, [0, K_RIGHT], [floorVal, top + 0.3], { left: 50, right: 12, top: 12, bottom: 38 });
      const yTicks: number[] = [];
      const yStep = top - floorVal > 10 ? 4 : 2;
      for (let t = top; t >= floorVal; t -= yStep) yTicks.push(t);
      drawAxes(ctx, plot, [0, 20, 40, 60, 80], yTicks, {
        xLabel: 'k (applications of T)',
        yLabel: '‖Tᵏ U − Tᵏ V‖∞',
        fmtY: (v) => `10${superscript(v)}`,
      });
      // guide: γᵏ × the largest starting distance
      const d0 = Math.max(...series.map((s) => s[0]));
      const guide: [number, number][] = [];
      for (let i = 0; i <= K_RIGHT; i++) guide.push([i, Math.log10(d0) + i * Math.log10(gamma)]);
      drawCurve(ctx, plot, guide, INK.truth, 1.5, [6, 5]);
      logs.forEach((l, i) => drawCurve(ctx, plot, l.map((v, j) => [j, v]), SERIES[(i % 5) + 1], 1.6));
      // current k from the left panel
      if (k > 0 && k <= K_RIGHT) {
        ctx.strokeStyle = INK.agentSoft;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(plot.x(k), plot.top);
        ctx.lineTo(plot.x(k), plot.top + plot.height);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      label(ctx, `γᵏ guide: slope log₁₀ γ = ${Math.log10(gamma).toFixed(3)} per step`, plot.left + 8, plot.top + 10, INK.truth);
      label(ctx, `100-cell room, ${opKind === 'optimal' ? 'T*' : 'Tπ for the random policy'}`, plot.left + 8, plot.top + 26, INK.dim);
    },
    [series, gamma, k, opKind]
  );

  const policyName = (p: number[]) => `${ACTION_NAMES[p[0]]} in s₁, ${ACTION_NAMES[p[1]]} in s₂`;
  const setParam = (key: keyof TwoStateParams) => (v: number) => setParams((p) => ({ ...p, [key]: v }));

  return (
    <DemoFrame>
      <div ref={frameRef} className="grid md:grid-cols-2" style={{ background: INK.background }}>
        <canvas ref={planeRef} className="block w-full" style={{ height: HEIGHT }} aria-label="Value functions of the two-state MDP as points in the plane" role="img" />
        <canvas
          ref={decayRef}
          className="block w-full border-t md:border-l md:border-t-0"
          style={{ height: HEIGHT }}
          aria-label="Distance between pairs of value functions against k, on a log scale"
          role="img"
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={() => !animating && apply()}>
            Apply T
          </ActionButton>
          <ActionButton onClick={() => setPlaying((p) => !p)}>{playing ? 'Pause' : 'Play'}</ActionButton>
          <ActionButton
            onClick={() => {
              setPlaying(false);
              reset();
            }}
          >
            Scatter new guesses
          </ActionButton>
          <ActionButton onClick={() => setSeed((s) => s + 1)}>New seed</ActionButton>
          <OptionGroup
            aria-label="Operator"
            options={[
              { value: 'optimal', label: 'T* (optimality)' },
              { value: 'policy', label: 'Tπ (fixed policy)' },
            ]}
            value={opKind}
            onValueChange={setOpKind}
          />
        </div>
        {opKind === 'policy' && (
          <div className="space-y-1">
            <div className="text-xs text-muted-foreground">Policy π in the two-state MDP (the room on the right uses the random policy)</div>
            <OptionGroup aria-label="Policy" options={POLICIES.map(({ value, label: l }) => ({ value, label: l }))} value={policyKey} onValueChange={setPolicyKey} />
          </div>
        )}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={k} label="applications k" />
          <DemoStat value={sci(current, 2)} label="largest distance to the fixed point (solid square)" />
          <DemoStat value={Number.isFinite(ratio) ? ratio.toFixed(3) : '—'} label={`shrink factor this step (never above γ = ${gamma.toFixed(2)})`} tone="emerald" />
          <DemoStat value={sci(R0 * gamma ** k, 2)} label="guaranteed bound γᵏ R₀ (dashed square)" />
        </div>
        <DemoCallout>
          {opKind === 'optimal'
            ? `Every guess, however wild, is pulled to the same point V* = (${Vstar[0].toFixed(2)}, ${Vstar[1].toFixed(2)}). Its greedy policy — ${policyName(bestPolicy)} — is the optimal policy.`
            : `Tπ has its own fixed point Vπ = (${Vfix[0].toFixed(2)}, ${Vfix[1].toFixed(2)}): the value of always following “${POLICIES.find((p) => p.value === policyKey)!.label}”. The grey dot is V* for comparison.`}
        </DemoCallout>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <TwoStateDiagram params={params} />
            <LabeledSlider label="Discount γ (both panels)" value={gamma} min={0.5} max={0.99} step={0.01} onValueChange={setGamma} displayValue={gamma.toFixed(2)} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <LabeledSlider label="Stay in s₁ reward" value={params.stayReward1} min={-2} max={3} step={0.5} onValueChange={setParam('stayReward1')} />
            <LabeledSlider label="Stay in s₂ reward" value={params.stayReward2} min={-2} max={3} step={0.5} onValueChange={setParam('stayReward2')} />
            <LabeledSlider label="Move reward" value={params.moveReward} min={-3} max={1} step={0.5} onValueChange={setParam('moveReward')} />
            <LabeledSlider label="Failure probability" value={params.fail} min={0} max={0.5} step={0.05} onValueChange={setParam('fail')} displayValue={params.fail.toFixed(2)} />
          </div>
        </div>
        <DemoNote>
          Left: each blue dot is a whole value function (V(s₁), V(s₂)) and moves to T(V) with each press. The orange square is the
          smallest sup-norm ball around the fixed point that holds every dot; the dashed square is the bound γᵏ R₀ the contraction
          guarantees. Right: six random pairs U, V in a room with no exits; on a log scale every line stays under the dashed γᵏ guide
          and runs parallel to it.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
