'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  binaryCrossEntropy,
  crossEntropy,
  softmax,
} from '@/lib/machine-learning/information';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';

const CANVAS_W = 560;
const CANVAS_H = 280;

type Mode = 'binary' | 'multi';

const NUM_CLASSES = 4;
const TRUE_CLASS_INDEX = 1; // class "2" in 1-indexed UI labels

export function CrossEntropyClassification({ className = '' }: { className?: string }) {
  const [mode, setMode] = useState<Mode>('binary');

  // ---- Binary state ----
  const [pBinary, setPBinary] = useState(0.7);
  const lossBinary = useMemo(() => binaryCrossEntropy(pBinary, 1, 'nats'), [pBinary]);

  // ---- Multi-class state ----
  // Raw weights (logits); softmaxed for display & loss.
  const [weights, setWeights] = useState<number[]>(() => {
    const w = new Array(NUM_CLASSES).fill(1);
    w[TRUE_CLASS_INDEX] = 2;
    return w;
  });
  const probs = useMemo(() => softmax(weights), [weights]);
  const trueDist = useMemo(() => {
    const v = new Array(NUM_CLASSES).fill(0);
    v[TRUE_CLASS_INDEX] = 1;
    return v;
  }, []);
  const lossMulti = useMemo(() => crossEntropy(trueDist, probs, 'nats'), [trueDist, probs]);

  return (
    <div className={`bg-gray-900 rounded-xl p-4 border border-gray-800 ${className}`}>
      <div className="flex flex-wrap gap-2 mb-3">
        <ToggleButton pressed={mode === 'binary'} onPressedChange={() => setMode('binary')}>
          Binary (true label = 1)
        </ToggleButton>
        <ToggleButton pressed={mode === 'multi'} onPressedChange={() => setMode('multi')}>
          Multi-class (4 classes, true = class 2)
        </ToggleButton>
      </div>

      {mode === 'binary' ? (
        <BinaryView p={pBinary} loss={lossBinary} onChange={setPBinary} />
      ) : (
        <MultiView
          weights={weights}
          probs={probs}
          loss={lossMulti}
          trueIndex={TRUE_CLASS_INDEX}
          onChange={(idx, w) =>
            setWeights((prev) => prev.map((v, i) => (i === idx ? w : v)))
          }
        />
      )}
    </div>
  );
}

// ----------------------------------------------------------------------------
// Binary view: loss curve −log(p) as a function of slider p
// ----------------------------------------------------------------------------

function BinaryView({
  p,
  loss,
  onChange,
}: {
  p: number;
  loss: number;
  onChange: (p: number) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const PADDING = { top: 18, right: 18, bottom: 32, left: 44 };

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    const plotW = CANVAS_W - PADDING.left - PADDING.right;
    const plotH = CANVAS_H - PADDING.top - PADDING.bottom;

    const Y_MAX = 5; // log-loss capped for display

    const xToScreen = (x: number) => PADDING.left + x * plotW;
    const yToScreen = (y: number) =>
      PADDING.top + plotH - Math.min(y, Y_MAX) / Y_MAX * plotH;

    // Grid
    ctx.strokeStyle = 'rgba(255,255,255,0.06)';
    ctx.lineWidth = 1;
    for (let g = 0; g <= 5; g++) {
      const y = PADDING.top + plotH - (g / 5) * plotH;
      ctx.beginPath();
      ctx.moveTo(PADDING.left, y);
      ctx.lineTo(PADDING.left + plotW, y);
      ctx.stroke();
    }

    // Axes
    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.beginPath();
    ctx.moveTo(PADDING.left, PADDING.top);
    ctx.lineTo(PADDING.left, PADDING.top + plotH);
    ctx.lineTo(PADDING.left + plotW, PADDING.top + plotH);
    ctx.stroke();

    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.font = '10px ui-monospace, monospace';
    for (let i = 0; i <= 5; i++) {
      const v = i;
      const y = PADDING.top + plotH - (v / Y_MAX) * plotH;
      ctx.fillText(v.toString(), 10, y + 3);
    }
    for (let i = 0; i <= 4; i++) {
      const x = i / 4;
      const sx = xToScreen(x);
      ctx.fillText(x.toFixed(2), sx - 9, PADDING.top + plotH + 14);
    }

    // axis labels
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.font = '11px ui-monospace, monospace';
    ctx.fillText('predicted p(class=1)', PADDING.left + plotW / 2 - 60, PADDING.top + plotH + 28);
    ctx.save();
    ctx.translate(14, PADDING.top + plotH / 2 + 28);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('−log(p)', 0, 0);
    ctx.restore();

    // The curve y = −log(p) for p in (0, 1]
    ctx.strokeStyle = '#10b981';
    ctx.lineWidth = 2;
    ctx.beginPath();
    const N = 200;
    let started = false;
    for (let i = 1; i <= N; i++) {
      const x = i / N; // p in (0, 1]
      const y = -Math.log(Math.max(1e-6, x));
      const sx = xToScreen(x);
      const sy = yToScreen(y);
      if (!started) {
        ctx.moveTo(sx, sy);
        started = true;
      } else {
        ctx.lineTo(sx, sy);
      }
    }
    ctx.stroke();

    // Slider position marker
    const cx = xToScreen(p);
    const cy = yToScreen(loss);
    ctx.strokeStyle = 'rgba(251,191,36,0.6)';
    ctx.setLineDash([3, 3]);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(cx, PADDING.top);
    ctx.lineTo(cx, PADDING.top + plotH);
    ctx.moveTo(PADDING.left, cy);
    ctx.lineTo(PADDING.left + plotW, cy);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(cx, cy, 6, 0, Math.PI * 2);
    ctx.fill();
  }, [p, loss]);

  useEffect(() => {
    draw();
  }, [draw]);

  return (
    <>
      <canvas
        ref={canvasRef}
        width={CANVAS_W}
        height={CANVAS_H}
        className="w-full rounded-md select-none"
      />

      <div className="mt-3 flex items-center gap-3">
        <span className="text-xs text-gray-400 font-mono w-32">p (class = 1)</span>
        <RangeInput
          min={0.001}
          max={1}
          step={0.001}
          value={p}
          onChange={(e) => onChange(parseFloat(e.target.value))}
          className="flex-1"
        />
        <span className="font-mono text-xs w-16 text-right text-gray-200">{p.toFixed(3)}</span>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
        <div className="bg-gray-800 rounded-md px-3 py-2">
          <div className="text-gray-400">Loss − log p</div>
          <div className="font-mono text-emerald-300 text-lg">
            {loss.toFixed(4)} <span className="text-gray-500 text-sm">nats</span>
          </div>
        </div>
        <div className="bg-gray-800 rounded-md px-3 py-2">
          <div className="text-gray-400">Limit behaviour</div>
          <div className="font-mono text-gray-200 text-sm">
            p → 1: loss → 0 <br />
            p → 0: loss → ∞
          </div>
        </div>
      </div>

      <p className="mt-3 text-xs text-gray-500 leading-relaxed">
        Single example, true label = 1. Cross-entropy reduces to{' '}
        <span className="font-mono text-gray-300">−log p</span>. Confident-and-correct gives
        zero loss. Confident-and-wrong is unboundedly punished — that asymmetry is why
        log-loss penalises overconfidence in classifiers.
      </p>
    </>
  );
}

// ----------------------------------------------------------------------------
// Multi-class view: 4 sliders → softmax → cross-entropy bars
// ----------------------------------------------------------------------------

function MultiView({
  weights,
  probs,
  loss,
  trueIndex,
  onChange,
}: {
  weights: number[];
  probs: number[];
  loss: number;
  trueIndex: number;
  onChange: (idx: number, value: number) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const PADDING = { top: 16, right: 16, bottom: 36, left: 16 };

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    const plotW = CANVAS_W - PADDING.left - PADDING.right;
    const plotH = CANVAS_H - PADDING.top - PADDING.bottom;
    const k = probs.length;
    const slot = plotW / k;
    const barW = slot * 0.55;

    for (let i = 0; i < k; i++) {
      const x = PADDING.left + slot * i + (slot - barW) / 2;
      const h = probs[i] * plotH;
      const y = PADDING.top + plotH - h;

      // True class gets a highlighted background column
      if (i === trueIndex) {
        ctx.fillStyle = 'rgba(16,185,129,0.13)';
        ctx.fillRect(PADDING.left + slot * i, PADDING.top, slot, plotH);
      }

      ctx.fillStyle = i === trueIndex ? '#10b981' : '#475569';
      ctx.fillRect(x, y, barW, h);
      ctx.fillStyle = i === trueIndex ? '#34d399' : '#94a3b8';
      ctx.fillRect(x, y, barW, 3);

      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.font = '11px ui-monospace, monospace';
      ctx.textAlign = 'center';
      const label = `class ${i + 1}${i === trueIndex ? ' ★' : ''}`;
      ctx.fillText(label, x + barW / 2, PADDING.top + plotH + 16);
      ctx.fillText(probs[i].toFixed(3), x + barW / 2, PADDING.top + plotH + 30);
      ctx.textAlign = 'left';
    }

    // Reference line at 1
    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(PADDING.left, PADDING.top);
    ctx.lineTo(PADDING.left + plotW, PADDING.top);
    ctx.stroke();
    ctx.setLineDash([]);
  }, [probs, trueIndex]);

  useEffect(() => {
    draw();
  }, [draw]);

  return (
    <>
      <canvas
        ref={canvasRef}
        width={CANVAS_W}
        height={CANVAS_H}
        className="w-full rounded-md select-none"
      />

      <div className="mt-3 grid grid-cols-2 md:grid-cols-4 gap-2">
        {weights.map((w, i) => (
          <div
            key={i}
            className={`rounded-md p-2 ${
              i === trueIndex
                ? 'bg-emerald-900/30 border border-emerald-700'
                : 'bg-gray-800 border border-gray-700'
            }`}
          >
            <div className="text-[10px] text-gray-400 mb-1 font-mono">
              class {i + 1}{i === trueIndex ? '  (true)' : ''}
            </div>
            <RangeInput
              min={0}
              max={5}
              step={0.05}
              value={w}
              onChange={(e) => onChange(i, parseFloat(e.target.value))}
              className={`w-full ${i === trueIndex ? 'accent-primary' : 'accent-primary'}`}
            />
            <div className="text-[10px] font-mono text-gray-300 mt-1">
              w = {w.toFixed(2)}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
        <div className="bg-gray-800 rounded-md px-3 py-2">
          <div className="text-gray-400">Cross-entropy −log q[true]</div>
          <div className="font-mono text-emerald-300 text-lg">
            {loss.toFixed(4)} <span className="text-gray-500 text-sm">nats</span>
          </div>
        </div>
        <div className="bg-gray-800 rounded-md px-3 py-2">
          <div className="text-gray-400">q[true class]</div>
          <div className="font-mono text-gray-200 text-lg">
            {probs[trueIndex].toFixed(3)}
          </div>
        </div>
      </div>

      <p className="mt-3 text-xs text-gray-500 leading-relaxed">
        The true label is a one-hot at class 2 (the highlighted column). Raw weights feed
        a softmax to give a probability distribution; cross-entropy reduces to{' '}
        <span className="font-mono text-gray-300">−log q[true]</span>. Push weight onto the
        true class and loss falls; spread it across the wrong classes and loss climbs.
        Minimizing cross-entropy is exactly minimizing KL between the predicted and true
        distributions.
      </p>
    </>
  );
}
