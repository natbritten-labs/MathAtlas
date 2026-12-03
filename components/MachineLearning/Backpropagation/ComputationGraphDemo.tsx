'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Value, localDerivative, topoSort, v } from '@/lib/machine-learning/autodiff';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

/**
 * A fixed computational graph for the example
 *   z = w*x + b
 *   p = sigmoid(z)
 *   L = (p - y_target)^2
 *
 * Forward: every node displays its `data`.
 * Backward (animated): we walk the topo-reversed nodes one at a time. Each
 * step highlights an edge into the current node and labels it with the local
 * derivative. The grad on each parent ticks up as edges fire.
 */

interface NodeLayout {
  value: Value;
  x: number;
  y: number;
  label: string;
  /** Display kind affects shape: input/param vs op vs output */
  kind: 'input' | 'param' | 'op' | 'output';
}

const CANVAS_W = 720;
const CANVAS_H = 360;

function buildGraph(w: number, x: number, b: number, yTarget: number) {
  const wV = v(w);
  const xV = v(x);
  const bV = v(b);
  const yV = v(yTarget);

  const wx = wV.mul(xV);
  const z = wx.add(bV);
  const p = z.sigmoid();
  const diff = p.sub(yV);
  const loss = diff.square();

  // Layout: x flows left to right
  const layout: NodeLayout[] = [
    { value: wV, x: 60, y: 60, label: 'w', kind: 'param' },
    { value: xV, x: 60, y: 130, label: 'x', kind: 'input' },
    { value: bV, x: 60, y: 230, label: 'b', kind: 'param' },
    { value: yV, x: 60, y: 300, label: 'y*', kind: 'input' },
    { value: wx, x: 220, y: 95, label: '×', kind: 'op' },
    { value: z, x: 360, y: 160, label: '+', kind: 'op' },
    { value: p, x: 480, y: 160, label: 'σ', kind: 'op' },
    { value: diff, x: 600, y: 230, label: '−', kind: 'op' },
    { value: loss, x: 660, y: 110, label: 'L = (·)²', kind: 'output' },
  ];

  return { layout, loss };
}

const COLORS = {
  bg: '#0b1020',
  edge: 'rgba(148,163,184,0.45)',
  edgeActive: '#22d3ee',
  edgeFlowing: '#f59e0b',
  nodeInput: '#1e293b',
  nodeParam: '#312e81',
  nodeOp: '#155e75',
  nodeOutput: '#7c2d12',
  border: '#334155',
  text: '#e2e8f0',
  forward: '#34d399',
  grad: '#fb923c',
};

function nodeFill(kind: NodeLayout['kind']): string {
  switch (kind) {
    case 'input': return COLORS.nodeInput;
    case 'param': return COLORS.nodeParam;
    case 'op': return COLORS.nodeOp;
    case 'output': return COLORS.nodeOutput;
  }
}

export function ComputationGraphDemo({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [w, setW] = useState(0.6);
  const [xIn, setXIn] = useState(1.5);
  const [b, setB] = useState(-0.3);
  const [yTarget, setYTarget] = useState(1.0);

  const [phase, setPhase] = useState<'forward' | 'backward'>('forward');
  /** When in backward phase, this is the index of the next node to fire (in topo-reverse). */
  const [bwIndex, setBwIndex] = useState(0);

  const { layout, loss } = useMemo(
    () => buildGraph(w, xIn, b, yTarget),
    [w, xIn, b, yTarget],
  );

  // Topological order for backward animation
  const topoReverse = useMemo(() => {
    const t = topoSort(loss);
    return [...t].reverse();
  }, [loss]);

  // Reset backward animation when inputs change
  useEffect(() => {
    setPhase('forward');
    setBwIndex(0);
    // reset grads
    for (const node of topoReverse) node.grad = 0;
  }, [topoReverse]);

  // Apply backward steps up through bwIndex. Each "step" runs one node's
  // _backward, distributing its grad onto its parents.
  useEffect(() => {
    // Reset grads then replay up to bwIndex
    for (const node of topoReverse) node.grad = 0;
    if (phase !== 'backward') {
      draw();
      return;
    }
    // Seed the loss
    loss.grad = 1;
    for (let i = 0; i < bwIndex && i < topoReverse.length; i++) {
      topoReverse[i]._backward();
    }
    draw();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bwIndex, phase, layout]);

  // Auto-step backward
  const playingRef = useRef(false);
  useEffect(() => {
    if (!playingRef.current || phase !== 'backward') return;
    if (bwIndex >= topoReverse.length) {
      playingRef.current = false;
      return;
    }
    const id = window.setTimeout(() => {
      setBwIndex((i) => Math.min(i + 1, topoReverse.length));
    }, 700);
    return () => window.clearTimeout(id);
  }, [bwIndex, phase, topoReverse.length]);

  const draw = () => {
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = COLORS.bg;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Find which node "fired" most recently (for edge highlight)
    const justFired: Value | null = phase === 'backward' && bwIndex > 0
      ? topoReverse[bwIndex - 1]
      : null;

    // Draw edges first (parents -> children)
    for (const n of layout) {
      const child = n.value;
      for (let i = 0; i < child.prev.length; i++) {
        const parent = child.prev[i];
        const parentLayout = layout.find((l) => l.value === parent);
        if (!parentLayout) continue;
        const isActive = phase === 'backward' && justFired !== null && justFired === child;
        drawEdge(ctx, parentLayout, n, isActive ? COLORS.edgeFlowing : COLORS.edge, isActive ? 3 : 1.5);
        if (isActive) {
          // label edge with local derivative being multiplied
          const d = localDerivative(child, i);
          const mx = (parentLayout.x + n.x) / 2;
          const my = (parentLayout.y + n.y) / 2;
          ctx.fillStyle = '#0b1020';
          ctx.fillRect(mx - 28, my - 9, 56, 18);
          ctx.strokeStyle = COLORS.edgeFlowing;
          ctx.lineWidth = 1;
          ctx.strokeRect(mx - 28, my - 9, 56, 18);
          ctx.fillStyle = COLORS.edgeFlowing;
          ctx.font = '10px ui-monospace, monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(`× ${d.toFixed(2)}`, mx, my);
        }
      }
    }

    // Draw nodes
    for (const n of layout) {
      drawNode(ctx, n, n.value === justFired ? COLORS.edgeFlowing : COLORS.border, phase);
    }
  };

  // Initial draw + redraw when layout changes
  useEffect(() => {
    draw();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [layout]);

  const handleStartBackward = () => {
    setPhase('backward');
    setBwIndex(0);
    playingRef.current = true;
    // kick off animation
    setTimeout(() => setBwIndex(1), 80);
  };

  const handleReset = () => {
    playingRef.current = false;
    setPhase('forward');
    setBwIndex(0);
    for (const node of topoReverse) node.grad = 0;
  };

  const handleStep = () => {
    if (phase === 'forward') {
      setPhase('backward');
      setBwIndex(1);
    } else {
      setBwIndex((i) => Math.min(i + 1, topoReverse.length));
    }
  };

  return (
    <div className={`bg-gray-900 rounded-xl p-4 border border-gray-800 ${className}`}>
      <canvas
        ref={canvasRef}
        width={CANVAS_W}
        height={CANVAS_H}
        className="w-full rounded-md"
      />

      <div className="mt-3 grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
        <Slider label="w" value={w} setValue={setW} min={-2} max={2} step={0.05} />
        <Slider label="x" value={xIn} setValue={setXIn} min={-2} max={2} step={0.05} />
        <Slider label="b" value={b} setValue={setB} min={-2} max={2} step={0.05} />
        <Slider label="y*" value={yTarget} setValue={setYTarget} min={0} max={1} step={0.05} />
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <ActionButton primary tone="cyan" onClick={handleStartBackward}>
          Animate backward pass
        </ActionButton>
        <ActionButton onClick={handleStep}>
          Step
        </ActionButton>
        <ActionButton onClick={handleReset}>
          Reset
        </ActionButton>
        <span className="ml-auto text-xs text-gray-400 font-mono">
          {phase === 'forward' ? 'forward only' : `step ${bwIndex} / ${topoReverse.length}`}
        </span>
      </div>

      <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
        <div className="bg-gray-800 rounded-md p-3">
          <div className="text-gray-400 mb-1">Output</div>
          <div className="font-mono text-gray-200">
            L = (sigmoid(w&middot;x + b) − y*)² = <span className="text-emerald-400">{loss.data.toFixed(4)}</span>
          </div>
        </div>
        <div className="bg-gray-800 rounded-md p-3">
          <div className="text-gray-400 mb-1">Gradients (after backward)</div>
          <div className="font-mono text-gray-200 grid grid-cols-3 gap-x-4">
            <span>∂L/∂w = <span className="text-orange-300">{gradOf(layout, 'w').toFixed(4)}</span></span>
            <span>∂L/∂x = <span className="text-orange-300">{gradOf(layout, 'x').toFixed(4)}</span></span>
            <span>∂L/∂b = <span className="text-orange-300">{gradOf(layout, 'b').toFixed(4)}</span></span>
          </div>
        </div>
      </div>

      <p className="mt-3 text-xs text-gray-500 leading-relaxed">
        Forward pass shown in green: each node holds its current value. Hit
        &quot;Animate backward pass&quot; and watch gradients flow right to
        left. The label on each highlighted edge is the local derivative being
        multiplied — the chain rule applied one operation at a time. After the
        animation finishes, the orange numbers are exactly what gradient
        descent uses to update the parameters.
      </p>
    </div>
  );
}

function gradOf(layout: NodeLayout[], label: string): number {
  const n = layout.find((l) => l.label === label);
  return n ? n.value.grad : 0;
}

function drawEdge(
  ctx: CanvasRenderingContext2D,
  from: NodeLayout,
  to: NodeLayout,
  color: string,
  width: number,
) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(from.x + 28, from.y);
  // gentle curve via control point
  const mx = (from.x + to.x) / 2;
  ctx.bezierCurveTo(mx, from.y, mx, to.y, to.x - 28, to.y);
  ctx.stroke();
}

function drawNode(
  ctx: CanvasRenderingContext2D,
  n: NodeLayout,
  borderColor: string,
  phase: 'forward' | 'backward',
) {
  const W = 56;
  const H = 44;
  ctx.fillStyle = nodeFill(n.kind);
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 2;
  roundedRect(ctx, n.x - W / 2, n.y - H / 2, W, H, 8);
  ctx.fill();
  ctx.stroke();

  // label
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 13px ui-sans-serif, system-ui';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(n.label, n.x, n.y - 7);

  // value
  ctx.font = '10px ui-monospace, monospace';
  ctx.fillStyle = COLORS.forward;
  ctx.fillText(n.value.data.toFixed(2), n.x, n.y + 8);

  // grad badge below if in backward phase and grad nonzero
  if (phase === 'backward' && Math.abs(n.value.grad) > 1e-9) {
    ctx.fillStyle = COLORS.grad;
    ctx.font = '10px ui-monospace, monospace';
    ctx.fillText(`g=${n.value.grad.toFixed(2)}`, n.x, n.y + H / 2 + 10);
  }
}

function roundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function Slider({
  label,
  value,
  setValue,
  min,
  max,
  step,
}: {
  label: string;
  value: number;
  setValue: (v: number) => void;
  min: number;
  max: number;
  step: number;
}) {
  return (
    <label className="flex items-center gap-2 bg-gray-800 rounded-md px-3 py-1.5">
      <span className="font-mono text-cyan-400 w-6">{label}</span>
      <RangeInput
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => setValue(parseFloat(e.target.value))}
        className="flex-1"
      />
      <span className="font-mono text-gray-300 w-12 text-right">{value.toFixed(2)}</span>
    </label>
  );
}
