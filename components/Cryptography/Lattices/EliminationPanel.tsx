'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { centred, eliminationSteps, matVec, modq, randomInvertibleMatrix } from '@/lib/crypto/lattices';
import { freshSeed, randomInt, seededRng } from '@/lib/crypto/random';
import { INK, drawAxes, drawCurve, label, makePlot, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { Dark, NumberRow, SMALL, signed, signedShade } from './shared';

/**
 * Tab (a): n linear equations mod q. Gauss–Jordan elimination, one row operation per step, solves
 * As = b exactly; with b = As + e it solves the noisy system just as happily, but the answer is
 * s + A⁻¹e, and the carried noise column shows the small errors growing as large as anything mod q.
 */

const Q = 97;

export function EliminationPanel() {
  const [n, setN] = useState(4);
  const [width, setWidth] = useState(1);
  const [seed, setSeed] = useState(11);
  const [index, setIndex] = useState(0);
  const [running, setRunning] = useState(true);
  const clock = useRef(0);

  const system = useMemo(() => {
    const rng = seededRng(seed * 31 + n);
    const A = randomInvertibleMatrix(rng, n, Q);
    const s = Array.from({ length: n }, () => randomInt(rng, Q));
    // The same pattern of signs at every width, scaled, so the slider changes only the size.
    const pattern = Array.from({ length: n }, () => rng() * 2 - 1);
    const e = pattern.map((x) => (width === 0 ? 0 : Math.sign(x || 1) * Math.min(width, 1 + Math.floor(Math.abs(x) * width))));
    const b = matVec(A, s, Q).map((x, i) => modq(x + e[i], Q));
    const steps = eliminationSteps(A, b, Q, e);
    return { A, s, e, b, steps };
  }, [n, width, seed]);

  const steps = system.steps;
  const total = steps ? steps.length - 1 : 0;
  const at = Math.min(index, total);
  const step = steps ? steps[at] : null;
  const done = at >= total;

  useAnimationLoop((dt) => {
    clock.current += dt;
    if (clock.current < 0.55) return;
    clock.current = 0;
    setIndex((i) => {
      const next = Math.min(total, i + 1);
      if (next >= total) setRunning(false);
      return next;
    });
  }, running && !done);

  const restart = () => {
    setIndex(0);
    clock.current = 0;
    setRunning(true);
  };

  const noiseSizes = useMemo(() => (steps ? steps.map((st) => Math.max(0, ...st.noise.map((x) => Math.abs(centred(x, Q))))) : []), [steps]);

  const ref = useCanvas(
    (ctx, w, h) => {
      if (!steps) return;
      const plot = makePlot(w, h, [0, Math.max(1, total)], [0, Q / 2 + 4], { left: 40, right: 12, top: 14, bottom: 32 });
      const xTicks = total <= 12 ? Array.from({ length: total + 1 }, (_, i) => i).filter((i) => i % 2 === 0) : [0, Math.round(total / 2), total];
      drawAxes(ctx, plot, xTicks, [0, 24, 48], { xLabel: 'step' });
      ctx.save();
      ctx.strokeStyle = INK.attack;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(plot.left, plot.y(Q / 2));
      ctx.lineTo(plot.left + plot.width, plot.y(Q / 2));
      ctx.stroke();
      ctx.restore();
      label(ctx, 'q/2: as big as a value mod q can be', plot.left + plot.width - 4, plot.y(Q / 2) + 10, INK.attack, 'right', SMALL);
      const pts: [number, number][] = noiseSizes.slice(0, at + 1).map((v, i) => [i, v]);
      drawCurve(ctx, plot, pts, INK.lattice, 2);
      const last = pts[pts.length - 1];
      if (last) {
        ctx.fillStyle = INK.lattice;
        ctx.beginPath();
        ctx.arc(plot.x(last[0]), plot.y(last[1]), 3.5, 0, 2 * Math.PI);
        ctx.fill();
      }
      label(ctx, 'largest error hidden in the b column', plot.left + 6, plot.top + 8, INK.lattice, 'left', SMALL);
    },
    [steps, at, total, noiseSizes],
  );

  if (!steps || !step) {
    return (
      <DemoControls>
        <DemoCallout>This matrix has no inverse mod {Q}; press New system.</DemoCallout>
      </DemoControls>
    );
  }

  const answer = step.matrix.map((r) => r[n]);
  const wrong = done ? answer.filter((x, i) => x !== system.s[i]).length : 0;

  return (
    <>
      <Dark>
        <div className="overflow-x-auto relative">
          <table className="mx-auto border-separate border-spacing-0.5 font-mono text-xs tabular-nums" aria-label="The augmented matrix of the equations, step by step">
            <thead>
              <tr className="text-[10px] text-slate-400">
                {Array.from({ length: n }, (_, j) => (
                  <th key={j} className="px-1 font-normal">
                    s<sub>{j + 1}</sub>
                  </th>
                ))}
                <th className="px-1 font-normal" style={{ color: INK.public }}>
                  b
                </th>
                <th className="px-1 font-normal" style={{ color: INK.lattice }}>
                  error inside b
                </th>
              </tr>
            </thead>
            <tbody>
              {step.matrix.map((row, i) => {
                const active = i === step.row;
                return (
                  <tr key={i}>
                    {row.slice(0, n).map((v, j) => (
                      <td
                        key={j}
                        className="h-7 w-9 rounded text-center"
                        style={{
                          background: active ? 'rgba(52, 211, 153, 0.22)' : 'rgba(30, 41, 59, 0.7)',
                          color: j === step.col && active ? INK.text : 'rgba(226, 232, 240, 0.75)',
                          outline: j === step.col && i === step.col ? `1px solid ${INK.accent}` : undefined,
                        }}
                      >
                        {v}
                      </td>
                    ))}
                    <td className="h-7 w-10 rounded text-center" style={{ background: active ? 'rgba(52, 211, 153, 0.22)' : 'rgba(30, 41, 59, 0.7)', color: INK.public }}>
                      {row[n]}
                    </td>
                    <td className="h-7 w-12 rounded text-center" style={{ background: signedShade(centred(step.noise[i], Q), Q / 2), color: INK.text }}>
                      {signed(centred(step.noise[i], Q))}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="text-center text-xs text-slate-300">{step.text}</p>
        <canvas ref={ref} className="h-[150px] w-full rounded-md" aria-label="The largest error hidden in the b column at each step" />
        <Legend>
          <Key colour={INK.public}>what Eve sees: A and b, mod {Q}</Key>
          <Key colour={INK.lattice}>the error carried along by the same row operations</Key>
          <Key colour={INK.attack}>the answer read off</Key>
        </Legend>
        {done && (
          <div className="space-y-1 rounded-lg border border-slate-700 p-3">
            <NumberRow label="answer read off:" values={answer} colour={INK.attack} />
            <NumberRow label="the real secret s:" values={system.s} colour={INK.secret} />
            <NumberRow label="the error e that was added:" values={system.e} colour={INK.lattice} />
          </div>
        )}
      </Dark>
      <DemoControls>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider
            label="Error size: each eᵢ is between −w and w"
            value={width}
            displayValue={width === 0 ? 'w = 0 (no error)' : `w = ${width}`}
            min={0}
            max={3}
            onValueChange={(v) => {
              setWidth(v);
              restart();
            }}
          />
          <LabeledSlider
            label="Unknowns and equations, n"
            value={n}
            displayValue={`n = ${n}`}
            min={3}
            max={5}
            onValueChange={(v) => {
              setN(v);
              restart();
            }}
          />
        </div>
        <SimButtons
          running={running && !done}
          onToggle={() => (done ? restart() : setRunning((v) => !v))}
          onStep={() => setIndex((i) => Math.min(total, i + 1))}
          onReset={() => {
            setIndex(0);
            setRunning(false);
          }}
        >
          <ActionButton
            onClick={() => {
              setSeed(freshSeed());
              restart();
            }}
          >
            New system
          </ActionButton>
        </SimButtons>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${at} / ${total}`} label="row operations" />
          <DemoStat value={`${Math.max(0, ...system.e.map(Math.abs))}`} label="largest error added to b" tone="teal" />
          <DemoStat value={`${noiseSizes[at] ?? 0}`} label="largest error inside b now" tone="teal" alarming={(noiseSizes[at] ?? 0) > 10} />
          <DemoStat value={done ? `${n - wrong} of ${n}` : '—'} label="unknowns read off correctly" tone="rose" alarming={done && wrong > 0} />
        </div>
        <DemoCallout>
          {!done
            ? width === 0
              ? 'No error: every step is exact, and the last column will be the secret.'
              : `Each step multiplies a row by a number up to ${Q - 1} and subtracts it from another; the small errors ride along and get multiplied too.`
            : width === 0
              ? `Solved: the last column is s exactly, after ${total} row operations. Linear equations mod q are easy.`
              : wrong === 0
                ? 'This time the errors left every unknown unchanged, which is very unlikely. Press New system or change w.'
                : `The answer solves the noisy equations exactly, yet ${wrong} of ${n} unknowns are wrong: it is s + A⁻¹e, and A⁻¹e is as large as anything mod ${Q}. An error of at most ${width} destroyed the answer.`}
        </DemoCallout>
        <DemoNote>
          Elimination mod a prime q never goes wrong on exact equations; the trouble is that it has no idea which answer is close. Adding a little error to b is all it
          takes to turn an easy problem into learning with errors, which is believed to be hard once there are hundreds of unknowns.
        </DemoNote>
      </DemoControls>
    </>
  );
}
