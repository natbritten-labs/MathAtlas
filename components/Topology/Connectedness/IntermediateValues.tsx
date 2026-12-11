'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { type Bump, bisection, feet, floorHeight, levelAngle, piecewiseLinear, wobble } from '@/lib/topology/connectedness';
import { rng } from '@/lib/topology/metrics';
import { INK } from '../shared/palette';

/**
 * The intermediate value theorem twice over: bisection on a function the reader drags, and the
 * wobbly table, levelled by finding a zero of g(θ) = h(A) + h(C) − h(B) − h(D).
 */

type Mode = 'bisection' | 'table';

const KX = [0, 1 / 6, 2 / 6, 3 / 6, 4 / 6, 5 / 6, 1];
const BW = 460;
const BH = 240;
const bx = (x: number) => 24 + x * (BW - 48);
const by = (y: number) => BH / 2 - y * (BH / 2 - 20);

function Bisection() {
  const [ys, setYs] = useState([-0.7, -0.4, 0.5, -0.2, 0.3, 0.6, 0.8]);
  const [stepCount, setStepCount] = useState(4);
  const drag = useRef<number | null>(null);
  const f = useMemo(() => piecewiseLinear(KX, ys), [ys]);
  const steps = useMemo(() => bisection(f, 0, 1, 30), [f]);
  const shown = steps ? steps.slice(0, stepCount) : [];
  const last = shown[shown.length - 1];

  const pick = (e: React.PointerEvent<SVGSVGElement>, start: boolean) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width) return;
    const px = ((e.clientX - rect.left) / rect.width) * BW;
    const py = ((e.clientY - rect.top) / rect.height) * BH;
    if (start) {
      let best = 0;
      KX.forEach((x, i) => {
        if (Math.abs(bx(x) - px) < Math.abs(bx(KX[best]) - px)) best = i;
      });
      drag.current = best;
    }
    if (drag.current === null) return;
    const y = Math.max(-1, Math.min(1, (BH / 2 - py) / (BH / 2 - 20)));
    const k = drag.current;
    setYs((old) => old.map((v, i) => (i === k ? Math.round(y * 100) / 100 : v)));
  };

  const path = Array.from({ length: 121 }, (_, k) => `${k ? 'L' : 'M'}${bx(k / 120).toFixed(1)} ${by(f(k / 120)).toFixed(1)}`).join(' ');

  return (
    <>
      <div className="p-2" style={{ background: INK.background }}>
        <svg
          viewBox={`0 0 ${BW} ${BH}`}
          width="100%"
          className="touch-none select-none"
          role="img"
          aria-label={`A function on [0, 1] through seven points you can drag. f(0) = ${ys[0]}, f(1) = ${ys[6]}.`}
          onPointerDown={(e) => pick(e, true)}
          onPointerMove={(e) => drag.current !== null && pick(e, false)}
          onPointerUp={() => (drag.current = null)}
          onPointerLeave={() => (drag.current = null)}
        >
          <line x1={bx(0)} x2={bx(1)} y1={by(0)} y2={by(0)} stroke={INK.grid} strokeWidth={1.5} />
          {shown.map((s, k) => (
            <rect key={k} x={bx(s.a)} y={by(0) + 6 + k * 4} width={Math.max(1, bx(s.b) - bx(s.a))} height={3} fill={INK.path} opacity={0.4 + (0.6 * k) / Math.max(1, shown.length)} />
          ))}
          <path d={path} fill="none" stroke={INK.space} strokeWidth={2.5} />
          {KX.map((x, i) => (
            <circle key={i} cx={bx(x)} cy={by(ys[i])} r={7} fill={INK.panel} stroke={INK.space} strokeWidth={2} className="cursor-ns-resize" />
          ))}
          {last && <circle cx={bx(last.mid)} cy={by(0)} r={5} fill={INK.highlight} />}
        </svg>
      </div>
      <DemoControls>
        <LabeledSlider label="Bisection steps" value={stepCount} min={0} max={30} step={1} onValueChange={setStepCount} disabled={!steps} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setYs([-0.7, -0.4, 0.5, -0.2, 0.3, 0.6, 0.8])}>Three crossings</ActionButton>
          <ActionButton onClick={() => setYs([0.4, 0.6, 0.2, 0.5, 0.3, 0.7, 0.5])}>Same signs</ActionButton>
          <ActionButton onClick={() => setYs([-0.8, -0.8, -0.8, 0, 0.8, 0.8, 0.8])}>A flat zero</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={`${ys[0].toFixed(2)}, ${ys[6].toFixed(2)}`} label="f(0), f(1)" />
          <DemoStat value={last ? `[${last.a.toFixed(5)}, ${last.b.toFixed(5)}]` : '–'} label="Current interval (sky bars)" />
          <DemoStat value={last ? (last.fMid === 0 ? '0' : last.fMid.toExponential(1)) : '–'} label="f at its midpoint" />
        </div>
        <DemoCallout tone={steps ? undefined : 'rose'}>
          {!steps ? (
            <>
              f(0) and f(1) have the same sign, so the theorem promises nothing and bisection cannot start. A zero may exist or may not; drag one end to the other side of
              the axis.
            </>
          ) : stepCount === 0 ? (
            <>f(0) and f(1) have opposite signs, so the graph must cross the axis somewhere. Add bisection steps to corner a crossing.</>
          ) : (
            <>
              Each step halves the interval and keeps the half whose ends still have opposite signs. After {shown.length} step{shown.length === 1 ? '' : 's'} a zero is
              trapped in an interval of width {(last.b - last.a).toExponential(1)}. The nested intervals close in on one point, and continuity makes f zero there. With
              several crossings bisection finds one of them, not all.
            </>
          )}
        </DemoCallout>
      </DemoControls>
    </>
  );
}

const FLOOR = 1.5;
const TW = 240;
const GRID = 28;
const tx = (x: number) => ((x + FLOOR) / (2 * FLOOR)) * TW;
const ty = (y: number) => ((FLOOR - y) / (2 * FLOOR)) * TW;

function randomFloor(seed: number): Bump[] {
  const r = rng(seed);
  return Array.from({ length: 6 }, () => ({ x: 2.4 * r() - 1.2, y: 2.4 * r() - 1.2, h: 0.5 * r() - 0.2, w: 0.25 + 0.35 * r() }));
}

function heatColour(h: number): string {
  const t = Math.max(-1, Math.min(1, h / 0.35));
  return t >= 0 ? `rgba(251, 191, 36, ${0.1 + 0.6 * t})` : `rgba(56, 189, 248, ${0.1 + 0.6 * -t})`;
}

function Table() {
  const [seed, setSeed] = useState(7);
  const [extra, setExtra] = useState<Bump[]>([]);
  const [deg, setDeg] = useState(0);
  const bumps = useMemo(() => [...randomFloor(seed), ...extra], [seed, extra]);
  const theta = (deg * Math.PI) / 180;
  const g = wobble(bumps, theta);
  const level = useMemo(() => levelAngle(bumps), [bumps]);
  const levelDeg = (level.theta * 180) / Math.PI;
  const plot = useMemo(() => Array.from({ length: 181 }, (_, k) => wobble(bumps, (k * Math.PI) / 360)), [bumps]);
  const gMax = Math.max(0.05, ...plot.map(Math.abs));
  const cells = useMemo(() => {
    const out: { x: number; y: number; h: number }[] = [];
    for (let i = 0; i < GRID; i++)
      for (let j = 0; j < GRID; j++) {
        const x = -FLOOR + ((i + 0.5) * 2 * FLOOR) / GRID;
        const y = -FLOOR + ((j + 0.5) * 2 * FLOOR) / GRID;
        out.push({ x, y, h: floorHeight(bumps, x, y) });
      }
    return out;
  }, [bumps]);
  const corners = feet(theta);
  const PW2 = 220;
  const PH2 = 160;
  const px = (d: number) => 20 + (d / 90) * (PW2 - 30);
  const py = (v: number) => PH2 / 2 - (v / gMax) * (PH2 / 2 - 12);

  const addBump = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width) return;
    const x = ((e.clientX - rect.left) / rect.width) * 2 * FLOOR - FLOOR;
    const y = FLOOR - ((e.clientY - rect.top) / rect.height) * 2 * FLOOR;
    setExtra((b) => [...b, { x, y, h: 0.3, w: 0.3 }].slice(-10));
  };

  return (
    <>
      <div className="grid gap-2 p-2 sm:grid-cols-2" style={{ background: INK.background }}>
        <svg viewBox={`0 0 ${TW} ${TW}`} width="100%" className="cursor-crosshair" onClick={addBump} role="img" aria-label={`A bumpy floor seen from above, with a square table turned ${deg} degrees. Click to add a bump.`}>
          {cells.map((c, k) => (
            <rect key={k} x={tx(c.x) - TW / GRID / 2} y={ty(c.y) - TW / GRID / 2} width={TW / GRID + 0.5} height={TW / GRID + 0.5} fill={heatColour(c.h)} />
          ))}
          <polygon points={corners.map(([x, y]) => `${tx(x)},${ty(y)}`).join(' ')} fill="none" stroke={INK.space} strokeWidth={2} />
          {corners.map(([x, y], k) => (
            <g key={k}>
              <circle cx={tx(x)} cy={ty(y)} r={7} fill={k % 2 === 0 ? INK.open : INK.closed} />
              <text x={tx(x)} y={ty(y) + 4} textAnchor="middle" fontSize={9} fill={INK.background}>
                {'ABCD'[k]}
              </text>
            </g>
          ))}
        </svg>
        <svg viewBox={`0 0 ${PW2} ${PH2}`} width="100%" role="img" aria-label={`The wobble g against the turning angle from 0 to 90 degrees, with a zero at ${levelDeg.toFixed(1)} degrees.`}>
          <line x1={px(0)} x2={px(90)} y1={py(0)} y2={py(0)} stroke={INK.grid} />
          <path d={plot.map((v, k) => `${k ? 'L' : 'M'}${px(k / 2).toFixed(1)} ${py(v).toFixed(1)}`).join(' ')} fill="none" stroke={INK.path} strokeWidth={2} />
          <circle cx={px(levelDeg)} cy={py(0)} r={5} fill={INK.open} />
          <line x1={px(deg)} x2={px(deg)} y1={8} y2={PH2 - 8} stroke={INK.highlight} strokeDasharray="3 3" />
          <text x={px(0)} y={PH2 - 2} fontSize={9} fill={INK.muted}>
            0°
          </text>
          <text x={px(90)} y={PH2 - 2} fontSize={9} fill={INK.muted} textAnchor="end">
            90°
          </text>
          <text x={px(0)} y={10} fontSize={9} fill={INK.dim}>
            g(θ)
          </text>
        </svg>
      </div>
      <DemoControls>
        <LabeledSlider label="Turn the table" value={deg} min={0} max={90} step={0.5} displayValue={`${deg.toFixed(1)}°`} onValueChange={setDeg} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setDeg(Math.round(levelDeg * 2) / 2)}>
            Turn to the level angle
          </ActionButton>
          <ActionButton
            onClick={() => {
              setSeed((s) => s + 1);
              setExtra([]);
            }}
          >
            New random floor
          </ActionButton>
          <ActionButton onClick={() => setExtra([])} disabled={!extra.length}>
            Remove my bumps
          </ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={g.toFixed(3)} label="g(θ) = h(A) + h(C) − h(B) − h(D)" alarming={Math.abs(g) > 0.02} />
          <DemoStat value={wobble(bumps, 0).toFixed(3)} label="g(0°)" />
          <DemoStat value={wobble(bumps, Math.PI / 2).toFixed(3)} label="g(90°), always −g(0°)" />
          <DemoStat value={`${levelDeg.toFixed(2)}°`} label="Where g = 0 (green dot)" tone="emerald" />
        </div>
        <DemoCallout tone={Math.abs(g) < 0.005 ? 'emerald' : undefined}>
          {Math.abs(g) < 0.005 ? (
            <>
              At {deg.toFixed(1)}° the two diagonal sums agree, so the four feet lie in one plane and the table can rest on all four at once. Turning by a quarter turn
              swaps the green feet with the rose ones, so g changes sign, and the intermediate value theorem guarantees an angle like this on every floor.
            </>
          ) : (
            <>
              At {deg.toFixed(1)}° the green diagonal A, C and the rose diagonal B, D disagree by {Math.abs(g).toFixed(3)}: the table rocks on one diagonal. g(90°) is
              exactly −g(0°), because a quarter turn puts each foot where the next one was, so somewhere in between g is zero. The page found it at {levelDeg.toFixed(2)}°
              by bisection. Click the floor to add a bump and watch the angle move.
            </>
          )}
        </DemoCallout>
      </DemoControls>
    </>
  );
}

export function IntermediateValues() {
  const [mode, setMode] = useState<Mode>('bisection');
  return (
    <DemoFrame>
      <div className="border-b p-3">
        <OptionGroup
          aria-label="Demo"
          options={[
            { value: 'bisection', label: 'Bisection' },
            { value: 'table', label: 'The wobbly table' },
          ]}
          value={mode}
          onValueChange={setMode}
        />
      </div>
      {mode === 'bisection' ? <Bisection /> : <Table />}
      <div className="px-4 pb-4">
        <DemoNote>
          {mode === 'bisection'
            ? 'Drag the seven points up and down; the function joins them with straight lines. Bisection keeps the half-interval whose ends have opposite signs.'
            : 'The floor is synthetic: a random sum of smooth bumps (amber high, blue low), plus any you click in. The table is a square with its feet at the corners, turned about its centre. g = 0 says the four feet can touch a common plane; it does not say the table top is level.'}
        </DemoNote>
      </div>
    </DemoFrame>
  );
}
