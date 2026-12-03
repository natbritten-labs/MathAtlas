'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Value, v } from '@/lib/machine-learning/autodiff';
import { ActionButton, RangeInput, ToggleButton } from '@/components/shared/DemoControls';

/**
 * A 2-input → 4-hidden → 1-output network with tanh hidden activations and
 * sigmoid output. Trained on either XOR or two-moons via per-sample SGD.
 *
 * The point of this demo: backprop is just the chain rule, and the resulting
 * gradient feeds the same gradient-descent rule from lesson 1. Every weight
 * update is θ ← θ − η · ∂L/∂θ, with the gradient computed by walking the
 * autodiff DAG backward.
 */

const CANVAS_W = 380;
const CANVAS_H = 380;
const LOSS_W = 380;
const LOSS_H = 220;
const HIDDEN = 4;
const GRID_RES = 50;

type Sample = { x: [number, number]; y: number };

function makeXor(): Sample[] {
  // 4 corners with small jitter, 25 samples each
  const pts: Sample[] = [];
  const corners: Array<{ c: [number, number]; y: number }> = [
    { c: [-1, -1], y: 0 },
    { c: [1, 1], y: 0 },
    { c: [-1, 1], y: 1 },
    { c: [1, -1], y: 1 },
  ];
  for (const { c, y } of corners) {
    for (let i = 0; i < 18; i++) {
      pts.push({
        x: [c[0] + (Math.random() - 0.5) * 0.6, c[1] + (Math.random() - 0.5) * 0.6],
        y,
      });
    }
  }
  return pts;
}

function makeMoons(): Sample[] {
  const pts: Sample[] = [];
  const n = 60;
  for (let i = 0; i < n; i++) {
    const t = (i / (n - 1)) * Math.PI;
    pts.push({
      x: [Math.cos(t) * 1.2 + (Math.random() - 0.5) * 0.2, Math.sin(t) * 1.2 + (Math.random() - 0.5) * 0.2 - 0.3],
      y: 0,
    });
    pts.push({
      x: [(1 - Math.cos(t)) * 1.2 - 1 + (Math.random() - 0.5) * 0.2, -Math.sin(t) * 1.2 + (Math.random() - 0.5) * 0.2 + 0.3],
      y: 1,
    });
  }
  return pts;
}

interface Net {
  // Hidden layer: HIDDEN x 2 weights + HIDDEN biases
  W1: Value[][]; // [HIDDEN][2]
  b1: Value[];
  // Output layer: 1 x HIDDEN weights + 1 bias
  W2: Value[]; // [HIDDEN]
  b2: Value;
}

function makeNet(seed: number): Net {
  // Tiny LCG-ish so seeds are reproducible
  let s = seed;
  const rand = () => {
    s = (s * 1664525 + 1013904223) % 0x100000000;
    return (s / 0x100000000 - 0.5) * 2; // [-1, 1)
  };
  const W1: Value[][] = [];
  const b1: Value[] = [];
  for (let i = 0; i < HIDDEN; i++) {
    W1.push([v(rand() * 1.5), v(rand() * 1.5)]);
    b1.push(v(rand() * 0.5));
  }
  const W2: Value[] = [];
  for (let i = 0; i < HIDDEN; i++) W2.push(v(rand() * 1.5));
  const b2 = v(rand() * 0.5);
  return { W1, b1, W2, b2 };
}

function forward(net: Net, x0: Value, x1: Value): Value {
  // hidden = tanh(W1 x + b1)
  const h: Value[] = [];
  for (let i = 0; i < HIDDEN; i++) {
    const z = net.W1[i][0].mul(x0).add(net.W1[i][1].mul(x1)).add(net.b1[i]);
    h.push(z.tanh());
  }
  // out = sigmoid(W2 h + b2)
  let z: Value = net.b2;
  for (let i = 0; i < HIDDEN; i++) z = z.add(net.W2[i].mul(h[i]));
  return z.sigmoid();
}

function lossOn(net: Net, sample: Sample): { loss: Value; pred: number } {
  const x0 = v(sample.x[0]);
  const x1 = v(sample.x[1]);
  const y = v(sample.y);
  const p = forward(net, x0, x1);
  // squared error — keeps the autodiff small and the gradient well-behaved
  const diff = p.sub(y);
  const loss = diff.square();
  return { loss, pred: p.data };
}

function allParams(net: Net): Value[] {
  const ps: Value[] = [];
  for (const row of net.W1) for (const w of row) ps.push(w);
  for (const b of net.b1) ps.push(b);
  for (const w of net.W2) ps.push(w);
  ps.push(net.b2);
  return ps;
}

function predict(net: Net, x: number, y: number): number {
  return forward(net, v(x), v(y)).data;
}

type Dataset = 'xor' | 'moons';

export function TinyNetTraining({ className = '' }: { className?: string }) {
  const decisionRef = useRef<HTMLCanvasElement>(null);
  const lossRef = useRef<HTMLCanvasElement>(null);

  const [dataset, setDataset] = useState<Dataset>('xor');
  const [seed, setSeed] = useState(7);
  const [lr, setLr] = useState(0.1);
  const [running, setRunning] = useState(false);
  const [epoch, setEpoch] = useState(0);
  const [lossHistory, setLossHistory] = useState<number[]>([]);

  const samples = useMemo(() => (dataset === 'xor' ? makeXor() : makeMoons()), [dataset]);

  // The network lives in a ref so weight updates don't re-render React on every step
  const netRef = useRef<Net>(makeNet(seed));

  const reset = useCallback(() => {
    netRef.current = makeNet(seed);
    setEpoch(0);
    setLossHistory([]);
    setRunning(false);
  }, [seed]);

  // Reset when dataset or seed changes
  useEffect(() => {
    reset();
  }, [reset]);

  // Training loop: one frame per epoch (one full pass through samples)
  useEffect(() => {
    if (!running) return;
    let id: number;
    const step = () => {
      const net = netRef.current;
      const params = allParams(net);
      // shuffle samples for SGD
      const order = samples.map((_, i) => i);
      for (let i = order.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [order[i], order[j]] = [order[j], order[i]];
      }
      let total = 0;
      for (const idx of order) {
        const { loss } = lossOn(net, samples[idx]);
        // zero grads
        for (const p of params) p.grad = 0;
        loss.backward();
        // gradient descent — same rule as lesson 1
        for (const p of params) p.data -= lr * p.grad;
        total += loss.data;
      }
      const avg = total / samples.length;
      setEpoch((e) => e + 1);
      setLossHistory((h) => {
        const next = [...h, avg];
        return next.length > 400 ? next.slice(-400) : next;
      });
      drawAll();
      id = requestAnimationFrame(step);
    };
    id = requestAnimationFrame(step);
    return () => cancelAnimationFrame(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, samples, lr]);

  // Draw decision boundary + training points
  const drawDecision = useCallback(() => {
    const c = decisionRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;

    // background heatmap of network output
    const img = ctx.createImageData(CANVAS_W, CANVAS_H);
    const xMin = -2.5, xMax = 2.5, yMin = -2.5, yMax = 2.5;
    for (let py = 0; py < CANVAS_H; py += 4) {
      for (let px = 0; px < CANVAS_W; px += 4) {
        const x = xMin + (px / CANVAS_W) * (xMax - xMin);
        const y = yMax - (py / CANVAS_H) * (yMax - yMin);
        const p = predict(netRef.current, x, y);
        // class 0 = blue tint, class 1 = cyan tint
        const r = Math.floor(15 + 30 * p);
        const g = Math.floor(20 + 100 * p);
        const b = Math.floor(60 + 80 * (1 - p) + 60 * p);
        for (let dy = 0; dy < 4 && py + dy < CANVAS_H; dy++) {
          for (let dx = 0; dx < 4 && px + dx < CANVAS_W; dx++) {
            const idx = ((py + dy) * CANVAS_W + (px + dx)) * 4;
            img.data[idx] = r;
            img.data[idx + 1] = g;
            img.data[idx + 2] = b;
            img.data[idx + 3] = 255;
          }
        }
      }
    }
    ctx.putImageData(img, 0, 0);

    // 0.5 contour: trace a coarse grid for cells where prediction crosses 0.5
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    const gs = CANVAS_W / GRID_RES;
    for (let gy = 0; gy < GRID_RES; gy++) {
      for (let gx = 0; gx < GRID_RES; gx++) {
        const x0 = xMin + (gx / GRID_RES) * (xMax - xMin);
        const x1 = xMin + ((gx + 1) / GRID_RES) * (xMax - xMin);
        const y0 = yMax - (gy / GRID_RES) * (yMax - yMin);
        const y1 = yMax - ((gy + 1) / GRID_RES) * (yMax - yMin);
        const v00 = predict(netRef.current, x0, y0);
        const v10 = predict(netRef.current, x1, y0);
        const v01 = predict(netRef.current, x0, y1);
        const v11 = predict(netRef.current, x1, y1);
        const lo = Math.min(v00, v10, v01, v11);
        const hi = Math.max(v00, v10, v01, v11);
        if (lo <= 0.5 && hi >= 0.5) {
          ctx.moveTo(gx * gs, gy * gs);
          ctx.lineTo(gx * gs + gs, gy * gs + gs);
        }
      }
    }
    ctx.stroke();

    // training points
    for (const s of samples) {
      const px = ((s.x[0] - xMin) / (xMax - xMin)) * CANVAS_W;
      const py = ((yMax - s.x[1]) / (yMax - yMin)) * CANVAS_H;
      ctx.fillStyle = s.y === 1 ? '#22d3ee' : '#fb923c';
      ctx.strokeStyle = '#0b1020';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(px, py, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }, [samples]);

  const drawLoss = useCallback(() => {
    const c = lossRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#0b1020';
    ctx.fillRect(0, 0, LOSS_W, LOSS_H);

    if (lossHistory.length < 2) return;
    const max = Math.max(...lossHistory, 0.001);
    ctx.strokeStyle = 'rgba(148,163,184,0.25)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const py = (LOSS_H * i) / 4;
      ctx.moveTo(0, py);
      ctx.lineTo(LOSS_W, py);
    }
    ctx.stroke();

    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < lossHistory.length; i++) {
      const px = (i / (lossHistory.length - 1)) * LOSS_W;
      const py = LOSS_H - (lossHistory[i] / max) * LOSS_H;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    // axis labels
    ctx.fillStyle = '#94a3b8';
    ctx.font = '10px ui-monospace, monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`max ≈ ${max.toFixed(3)}`, 6, 12);
    ctx.textAlign = 'right';
    ctx.fillText(`epoch ${epoch}`, LOSS_W - 6, 12);
    ctx.textAlign = 'left';
    ctx.fillText(
      `loss ≈ ${lossHistory[lossHistory.length - 1].toFixed(4)}`,
      6,
      LOSS_H - 6,
    );
  }, [lossHistory, epoch]);

  const drawAll = useCallback(() => {
    drawDecision();
    drawLoss();
  }, [drawDecision, drawLoss]);

  // Repaint when controls change (even when paused)
  useEffect(() => {
    drawAll();
  }, [drawAll]);

  return (
    <div className={`bg-gray-900 rounded-xl p-4 border border-gray-800 ${className}`}>
      {/* dataset picker */}
      <div className="flex flex-wrap gap-2 mb-3">
        {(['xor', 'moons'] as Dataset[]).map((d) => (
          <ToggleButton
            pressed={dataset === d}
            onPressedChange={() => setDataset(d)}
            tone="cyan"
            key={d}
          >
            {d === 'xor' ? 'XOR' : 'Two Moons'}
          </ToggleButton>
        ))}
        <span className="ml-auto text-xs text-gray-500 font-mono self-center">
          2 inputs → {HIDDEN} tanh → 1 sigmoid
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="bg-gray-950 rounded-md p-2 border border-gray-800">
          <div className="text-xs text-gray-400 mb-1 font-mono">decision boundary</div>
          <canvas ref={decisionRef} width={CANVAS_W} height={CANVAS_H} className="w-full rounded" />
        </div>
        <div className="bg-gray-950 rounded-md p-2 border border-gray-800">
          <div className="text-xs text-gray-400 mb-1 font-mono">training loss</div>
          <canvas ref={lossRef} width={LOSS_W} height={LOSS_H} className="w-full rounded" />
          <div className="text-[11px] text-gray-500 leading-relaxed mt-2">
            Per epoch we run one pass through the data: forward, backward via
            autodiff, gradient-descent update on every parameter.
            That&apos;s lesson 1&apos;s rule, with backprop computing the
            gradient.
          </div>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <ActionButton primary tone="cyan" onClick={() => setRunning((r) => !r)}>
          {running ? 'Pause' : 'Train'}
        </ActionButton>
        <ActionButton onClick={reset}>
          Reset
        </ActionButton>
        <label className="flex items-center gap-2 text-xs text-gray-300">
          <span className="font-mono">η</span>
          <RangeInput
            min={0.01}
            max={0.5}
            step={0.01}
            value={lr}
            onChange={(e) => setLr(parseFloat(e.target.value))}
            className="w-28"
          />
          <span className="font-mono w-12 text-right">{lr.toFixed(2)}</span>
        </label>
        <label className="flex items-center gap-2 text-xs text-gray-300 ml-auto">
          <span className="font-mono">seed</span>
          <input
            type="number"
            value={seed}
            onChange={(e) => setSeed(parseInt(e.target.value || '0', 10))}
            className="w-16 bg-gray-800 border border-gray-700 rounded px-2 py-0.5 text-gray-200 font-mono"
          />
        </label>
      </div>

      <p className="mt-3 text-xs text-gray-500 leading-relaxed">
        Each weight in this network has its gradient computed by traversing
        the same DAG you saw in the previous demos — just bigger. XOR is
        impossible for a linear classifier; the hidden tanh layer bends
        space until two straight lines can separate it. Two moons does the
        same trick with curved data. Try a learning rate that&apos;s too
        large and watch the loss explode; try one that&apos;s too small and
        watch it crawl.
      </p>
    </div>
  );
}
