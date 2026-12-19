'use client';

import React, { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { PixelSvg, linear, superscript } from '@/components/CollatzConjecture/shared/chart';
import { guaranteedTime, lerayEventualTime, smallData } from '@/lib/navier-stokes/scaling';
import { fmt } from '../shared/LineChart';
import { INK } from '../shared/palette';

/**
 * What theory promises a flow with given starting energy and enstrophy: in 2D, smoothness for ever;
 * in 3D, for ever if the product is small, and otherwise for a while and again after a long time.
 */

const RANGE = 4; // log₁₀ from −4 to 4

export function GuaranteeMap() {
  const [dim, setDim] = useState<'2' | '3'>('3');
  const [le, setLe] = useState(10);
  const [lz, setLz] = useState(10);
  const [lnu, setLnu] = useState(0);
  /** Size the map was last drawn at, for turning taps into data values. */
  const size = useRef({ w: 0, h: 0 });
  const nu = 10 ** (lnu / 10);
  const e0 = 10 ** (le / 10);
  const z0 = 10 ** (lz / 10);
  const small = dim === '2' || smallData(e0, z0, nu);
  const T = guaranteedTime(z0, nu);
  const Tstar = lerayEventualTime(e0, nu);
  const gap = !small && Tstar > T;

  let callout: string;
  if (dim === '2') callout = 'In two dimensions the whole map is green. Whatever the starting energy and enstrophy, however small the viscosity, the flow is smooth for all time.';
  else if (small)
    callout = 'This start is in the green corner: energy times enstrophy is small compared with ν⁴, so viscosity wins from the beginning and the flow is proved smooth for ever. Increase either one, or thin the fluid, to leave the region.';
  else
    callout = `Outside the green corner the theory makes two promises. The flow is smooth until about t = ${fmt(T)}, because the enstrophy needs at least that long to reach infinity. After about t = ${fmt(Tstar)} it is smooth again, because by then it has lost too much energy to misbehave. ${gap ? 'In the red stretch between them, nothing is known.' : ''}`;

  return (
    <DemoFrame>
      <div className="space-y-2 p-3" style={{ background: INK.background, color: INK.text }}>
        <PixelSvg
          height={(w) => Math.min(340, w * 0.8)}
          label="Map of starting energy and enstrophy. The green region is where smoothness for all time is proved."
          onPointer={(p) => {
            if (!p?.down) return;
            const { w, h } = size.current;
            if (!w || !h) return;
            const x = linear(46, w - 12, -RANGE, RANGE)(p.x);
            const y = linear(h - 38, 12, -RANGE, RANGE)(p.y);
            setLe(Math.round(10 * Math.max(-RANGE, Math.min(RANGE, x))));
            setLz(Math.round(10 * Math.max(-RANGE, Math.min(RANGE, y))));
          }}
        >
          {(w, h) => {
            size.current = { w, h };
            const X = linear(-RANGE, RANGE, 46, w - 12);
            const Y = linear(-RANGE, RANGE, h - 38, 12);
            // Boundary: log E + log Z = 4 log ν.
            const s = 4 * (lnu / 10);
            const pts: [number, number][] = [];
            const clampY = (x: number) => Math.max(-RANGE, Math.min(RANGE, s - x));
            for (let i = 0; i <= 64; i++) {
              const x = -RANGE + (i * 2 * RANGE) / 64;
              pts.push([X(x), Y(clampY(x))]);
            }
            const region = `M ${X(-RANGE)} ${Y(-RANGE)} L ${pts.map((p) => p.join(' ')).join(' L ')} L ${X(RANGE)} ${Y(-RANGE)} Z`;
            return (
              <g>
                <rect x={X(-RANGE)} y={Y(RANGE)} width={X(RANGE) - X(-RANGE)} height={Y(-RANGE) - Y(RANGE)} fill={dim === '2' ? INK.energy : INK.dissipation} opacity={dim === '2' ? 0.25 : 0.1} />
                {dim === '3' && <path d={region} fill={INK.energy} opacity={0.28} />}
                {[-4, -2, 0, 2, 4].map((t) => (
                  <g key={t} fontSize={11} fill={INK.dim}>
                    <line x1={X(t)} x2={X(t)} y1={Y(-RANGE)} y2={Y(RANGE)} stroke={INK.grid} />
                    <line x1={X(-RANGE)} x2={X(RANGE)} y1={Y(t)} y2={Y(t)} stroke={INK.grid} />
                    <text x={X(t)} y={h - 24} textAnchor="middle">
                      {t === 0 ? '1' : `10${superscript(t)}`}
                    </text>
                    <text x={42} y={Y(t) + 4} textAnchor="end">
                      {t === 0 ? '1' : `10${superscript(t)}`}
                    </text>
                  </g>
                ))}
                <text x={(46 + w - 12) / 2} y={h - 6} textAnchor="middle" fontSize={12} fill={INK.text}>
                  starting energy ‖u(0)‖²
                </text>
                <text x={52} y={26} fontSize={12} fill={INK.text}>
                  starting enstrophy ‖∇u(0)‖²
                </text>
                <circle cx={X(le / 10)} cy={Y(lz / 10)} r={7} fill={INK.highlight} stroke={INK.background} strokeWidth={2} />
              </g>
            );
          }}
        </PixelSvg>
        <PixelSvg height={54} label="Timeline: green where smoothness is proved, red where it is not known.">
          {(w) => {
            // Schematic order-of-magnitude timeline on a log scale.
            const lo = Math.min(Math.log10(T), Math.log10(Tstar)) - 1.5;
            const hi = Math.max(Math.log10(T), Math.log10(Tstar)) + 1.5;
            const X = linear(lo, hi, 8, w - 8);
            return (
              <>
                <rect x={8} y={8} width={w - 16} height={14} fill={INK.energy} opacity={0.6} />
                {gap && <rect x={X(Math.log10(T))} y={8} width={X(Math.log10(Tstar)) - X(Math.log10(T))} height={14} fill={INK.dissipation} />}
                <text x={8} y={40} fontSize={11.5} fill={INK.text}>
                  {gap ? 'smooth' : 'smooth for ever'}
                </text>
                {gap && (
                  <text x={(X(Math.log10(T)) + X(Math.log10(Tstar))) / 2} y={40} textAnchor="middle" fontSize={11.5} fill={INK.dissipation}>
                    unknown
                  </text>
                )}
                {gap && (
                  <text x={w - 8} y={40} textAnchor="end" fontSize={11.5} fill={INK.text}>
                    smooth again
                  </text>
                )}
              </>
            );
          }}
        </PixelSvg>
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Dimension"
          options={[
            { value: '2', label: 'Two dimensions' },
            { value: '3', label: 'Three dimensions' },
          ]}
          value={dim}
          onValueChange={setDim}
        />
        <LabeledSlider label="Starting energy" value={le} min={-40} max={40} displayValue={fmt(e0)} onValueChange={(v) => setLe(Math.round(v))} />
        <LabeledSlider label="Starting enstrophy" value={lz} min={-40} max={40} displayValue={fmt(z0)} onValueChange={(v) => setLz(Math.round(v))} />
        <LabeledSlider label="Viscosity ν" value={lnu} min={-10} max={10} displayValue={fmt(nu)} onValueChange={(v) => setLnu(Math.round(v))} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={small ? 'for ever' : fmt(T)} label="Proved smooth from the start until about" tone="emerald" />
          <DemoStat value={small ? 'always' : fmt(Tstar)} label="Proved smooth again after about" tone="emerald" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Tap or drag on the map, or use the sliders. The constants in the theorems are set to 1, so the numbers show how the promises scale, ν³/(2Z<sub>0</sub>²) and E<sub>0</sub>²/(2ν⁵), and
          not their true values. The timeline has a logarithmic scale.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
