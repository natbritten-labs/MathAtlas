'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { INK } from '@/components/Topology/shared/palette';
import { type Pt, seededRandom } from '@/lib/topology/plane-curves';
import { antipodalMatches, hamSandwichCut, madeUpTemperatures, periodicValue } from '@/lib/topology/borsuk-ulam';
import { svgPoint } from '@/components/Topology/WindingNumbers/svgPointer';

/**
 * Borsuk–Ulam in one dimension (a temperature round a circle takes equal values at some pair of
 * opposite points) and its planar cousin, the ham sandwich theorem for two finite point sets.
 * The temperatures are made up, and labelled so on screen.
 */

type Mode = 'circle' | 'sandwich';
const N = 24;

function Temperatures() {
  const [values, setValues] = useState<number[]>(() => madeUpTemperatures(N, seededRandom(12)));
  const [probe, setProbe] = useState(60);
  const drag = useRef<number | null>(null);
  const seed = useRef(13);
  const matches = useMemo(() => antipodalMatches(values), [values]);

  const lo = Math.min(...values) - 2;
  const hi = Math.max(...values) + 2;
  const GW = 600;
  const GH = 240;
  const gx = (deg: number) => 36 + (deg / 360) * (GW - 48);
  const gy = (v: number) => GH - 26 - ((v - lo) / (hi - lo)) * (GH - 44);
  const curve = (shift: number) =>
    Array.from({ length: 361 }, (_, d) => `${d ? 'L' : 'M'}${gx(d).toFixed(1)},${gy(periodicValue(values, ((d + shift) * Math.PI) / 180)).toFixed(1)}`).join('');

  const onDown = (e: React.PointerEvent<SVGSVGElement>) => {
    const [sx, sy] = svgPoint(e, GW, GH);
    if (!Number.isFinite(sx)) return;
    let best = -1;
    let bd = 22;
    values.forEach((v, k) => {
      const d = Math.hypot(gx((360 * k) / N) - sx, gy(v) - sy);
      if (d < bd) [bd, best] = [d, k];
    });
    if (best >= 0) {
      drag.current = best;
      e.currentTarget.setPointerCapture?.(e.pointerId);
    } else {
      const deg = ((sx - 36) / (GW - 48)) * 360;
      if (deg >= 0 && deg <= 360) setProbe(Math.round(deg) % 360);
    }
  };
  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (drag.current === null) return;
    const [, sy] = svgPoint(e, GW, GH);
    if (!Number.isFinite(sy)) return;
    const v = lo + ((GH - 26 - sy) / (GH - 44)) * (hi - lo);
    const k = drag.current;
    setValues((vs) => vs.map((q, i) => (i === k ? Math.round(Math.max(-30, Math.min(50, v)) * 10) / 10 : q)));
  };
  const onUp = () => {
    drag.current = null;
  };

  const first = matches[0];
  const t1 = periodicValue(values, (probe * Math.PI) / 180);
  const t2 = periodicValue(values, ((probe + 180) * Math.PI) / 180);
  // The circle picture.
  const C = 200;
  const ring = Array.from({ length: 72 }, (_, k) => {
    const a = (2 * Math.PI * k) / 72;
    const v = periodicValue(values, a);
    const f = (v - lo) / (hi - lo);
    return { a, f };
  });
  const at = (deg: number, r: number): [number, number] => [C / 2 + r * Math.cos((deg * Math.PI) / 180), C / 2 - r * Math.sin((deg * Math.PI) / 180)];
  const firstDeg = first !== undefined ? (first * 180) / Math.PI : null;

  return (
    <>
      <div className="grid gap-3 p-4 md:grid-cols-[200px_1fr]">
        <svg viewBox={`0 0 ${C} ${C}`} width="100%" className="mx-auto block max-w-[220px] rounded" style={{ background: INK.background }} role="img" aria-label="A circle coloured by temperature, with a yellow diameter joining two opposite points of equal temperature">
          {ring.map(({ a, f }, k) => {
            const [x1, y1] = at((a * 180) / Math.PI, 78);
            const [x2, y2] = at(((a + (2 * Math.PI) / 72) * 180) / Math.PI, 78);
            return <line key={k} x1={x1} y1={y1} x2={x2} y2={y2} stroke={f > 0.5 ? INK.image : INK.path} strokeOpacity={0.35 + 0.65 * Math.abs(f - 0.5) * 2} strokeWidth={10} />;
          })}
          {firstDeg !== null && (() => {
            const [x1, y1] = at(firstDeg, 78);
            const [x2, y2] = at(firstDeg + 180, 78);
            return (
              <>
                <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={INK.highlight} strokeWidth={2} />
                <circle cx={x1} cy={y1} r={6} fill={INK.highlight} />
                <circle cx={x2} cy={y2} r={6} fill={INK.highlight} />
              </>
            );
          })()}
          {(() => {
            const [x1, y1] = at(probe, 78);
            const [x2, y2] = at(probe + 180, 78);
            return <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={INK.text} strokeOpacity={0.5} strokeDasharray="3 3" />;
          })()}
        </svg>
        <svg
          viewBox={`0 0 ${GW} ${GH}`}
          width="100%"
          className="block touch-none rounded"
          style={{ background: INK.background }}
          role="img"
          aria-label="Temperature at each angle in violet and at the opposite point in amber; where the curves cross, opposite points agree"
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
        >
          {[0, 90, 180, 270, 360].map((d) => (
            <g key={d}>
              <line x1={gx(d)} x2={gx(d)} y1={14} y2={GH - 26} stroke={INK.grid} />
              <text x={gx(d)} y={GH - 10} fontSize={11} textAnchor="middle" fill={INK.dim}>
                {d}°
              </text>
            </g>
          ))}
          <path d={curve(180)} fill="none" stroke={INK.image} strokeWidth={2} strokeDasharray="6 4" />
          <path d={curve(0)} fill="none" stroke={INK.space} strokeWidth={2.2} />
          {values.map((v, k) => (
            <circle key={k} cx={gx((360 * k) / N)} cy={gy(v)} r={5} fill={INK.space} stroke={INK.background} strokeWidth={1.5} />
          ))}
          {matches.flatMap((m) => [m, m + Math.PI]).map((m, k) => (
            <circle key={k} cx={gx((m * 180) / Math.PI)} cy={gy(periodicValue(values, m))} r={6} fill="none" stroke={INK.highlight} strokeWidth={2.5} />
          ))}
          <line x1={gx(probe)} x2={gx(probe)} y1={14} y2={GH - 26} stroke={INK.text} strokeOpacity={0.4} strokeDasharray="3 3" />
        </svg>
      </div>
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={firstDeg !== null ? `${firstDeg.toFixed(1)}° and ${(firstDeg + 180).toFixed(1)}°` : '—'} label="opposite points that agree" />
          <DemoStat value={first !== undefined ? `${periodicValue(values, first).toFixed(2)} °C` : '—'} label="their common temperature" />
          <DemoStat value={`${t1.toFixed(1)} vs ${t2.toFixed(1)} °C`} label={`at ${probe}° and ${(probe + 180) % 360}°`} />
        </div>
        <DemoCallout>
          {`Take the difference between a point and its opposite. Going half way round swaps the two points, so the difference changes sign, and somewhere in between it is 0. Here that happens at ${matches.length} pair${matches.length === 1 ? '' : 's'} of opposite points (ringed in yellow). Drag the violet dots to change the temperatures: the pair moves but never disappears.`}
        </DemoCallout>
        <ActionButton onClick={() => setValues(madeUpTemperatures(N, seededRandom(seed.current++)))}>New made-up temperatures</ActionButton>
        <DemoNote>
          The temperatures are made up, not measured: a few random waves round a circle, in degrees Celsius. Click the graph to move the dashed probe; drag a
          violet dot to change a value. The function is the broken line through the dots, so the matching points are found exactly.
        </DemoNote>
      </DemoControls>
    </>
  );
}

const SIZE = 360;
const randomSet = (rand: () => number, n: number, cx: number, cy: number): Pt[] => Array.from({ length: n }, () => [Math.min(0.97, Math.max(0.03, cx + (rand() - 0.5) * 0.6)), Math.min(0.97, Math.max(0.03, cy + (rand() - 0.5) * 0.6))]);

function Sandwich() {
  const [a, setA] = useState<Pt[]>(() => randomSet(seededRandom(5), 11, 0.32, 0.6));
  const [b, setB] = useState<Pt[]>(() => randomSet(seededRandom(6), 9, 0.68, 0.38));
  const [adding, setAdding] = useState<'a' | 'b'>('a');
  const seed = useRef(7);
  const cut = useMemo(() => hamSandwichCut(a, b), [a, b]);
  const sx = (x: number) => 10 + x * (SIZE - 20);
  const sy = (y: number) => SIZE - 10 - y * (SIZE - 20);

  const onDown = (e: React.PointerEvent<SVGSVGElement>) => {
    const [px, py] = svgPoint(e, SIZE, SIZE);
    if (!Number.isFinite(px)) return;
    const p: Pt = [(px - 10) / (SIZE - 20), (SIZE - 10 - py) / (SIZE - 20)];
    if (p[0] < 0 || p[0] > 1 || p[1] < 0 || p[1] > 1) return;
    if (adding === 'a') setA((s) => (s.length < 40 ? [...s, p] : s));
    else setB((s) => (s.length < 40 ? [...s, p] : s));
  };

  let line: [Pt, Pt] | null = null;
  if (cut) {
    const [nx, ny] = cut.normal;
    const c = cut.offset;
    const base: Pt = [nx * c, ny * c];
    const dir: Pt = [-ny, nx];
    line = [
      [base[0] - 3 * dir[0], base[1] - 3 * dir[1]],
      [base[0] + 3 * dir[0], base[1] + 3 * dir[1]],
    ];
  }
  const counts = cut?.counts;

  return (
    <>
      <div className="p-4">
        <svg
          viewBox={`0 0 ${SIZE} ${SIZE}`}
          width="100%"
          className="mx-auto block max-w-[460px] touch-none rounded"
          style={{ background: INK.background }}
          role="img"
          aria-label="Violet and amber points with a yellow line cutting both sets in half"
          onPointerDown={onDown}
        >
          <defs>
            <clipPath id="sandwich-clip">
              <rect x={0} y={0} width={SIZE} height={SIZE} />
            </clipPath>
          </defs>
          {line && <line x1={sx(line[0][0])} y1={sy(line[0][1])} x2={sx(line[1][0])} y2={sy(line[1][1])} stroke={INK.highlight} strokeWidth={2.2} clipPath="url(#sandwich-clip)" />}
          {a.map(([x, y], k) => (
            <circle key={`a${k}`} cx={sx(x)} cy={sy(y)} r={6} fill={INK.space} stroke={INK.background} strokeWidth={1.5} />
          ))}
          {b.map(([x, y], k) => (
            <rect key={`b${k}`} x={sx(x) - 5} y={sy(y) - 5} width={10} height={10} fill={INK.image} stroke={INK.background} strokeWidth={1.5} />
          ))}
        </svg>
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={counts ? `${counts[0][0]} | ${a.length - counts[0][0] - counts[0][1]} | ${counts[0][1]}` : '—'} label="violet: one side | on the line | other side" />
          <DemoStat value={counts ? `${counts[1][0]} | ${b.length - counts[1][0] - counts[1][1]} | ${counts[1][1]}` : '—'} label="amber: one side | on the line | other side" />
        </div>
        <DemoCallout>
          {cut
            ? `One straight cut halves both sets at once: neither side has more than half of the violet points or more than half of the amber ones. The line was found by turning a direction through half a turn: for each direction take the line halving the violet points, and count amber points on each side. Half a turn swaps the sides, so the count passes through a balance.`
            : 'Add a point of each colour to start.'}
        </DemoCallout>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup
            aria-label="Colour to add"
            options={[
              { value: 'a', label: 'Add violet' },
              { value: 'b', label: 'Add amber' },
            ]}
            value={adding}
            onValueChange={setAdding}
          />
          <ActionButton
            onClick={() => {
              const rand = seededRandom(seed.current++);
              setA(randomSet(rand, 5 + Math.floor(rand() * 20), 0.3 + 0.4 * rand(), 0.3 + 0.4 * rand()));
              setB(randomSet(rand, 5 + Math.floor(rand() * 20), 0.3 + 0.4 * rand(), 0.3 + 0.4 * rand()));
            }}
          >
            Random sets
          </ActionButton>
          <ActionButton
            onClick={() => {
              setA([]);
              setB([]);
            }}
          >
            Clear
          </ActionButton>
        </div>
        <DemoNote>Click to add points (up to 40 of each). With an odd number of points the line must pass through one of them.</DemoNote>
      </DemoControls>
    </>
  );
}

export function BorsukUlamDemo() {
  const [mode, setMode] = useState<Mode>('circle');
  return (
    <DemoFrame>
      <div className="px-4 pt-4">
        <OptionGroup
          aria-label="Version"
          options={[
            { value: 'circle', label: 'Opposite points on a circle' },
            { value: 'sandwich', label: 'Ham sandwich cut' },
          ]}
          value={mode}
          onValueChange={setMode}
        />
      </div>
      {mode === 'circle' ? <Temperatures /> : <Sandwich />}
    </DemoFrame>
  );
}
