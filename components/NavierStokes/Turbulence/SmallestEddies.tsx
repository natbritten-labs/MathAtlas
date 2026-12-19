'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { PixelSvg, linear, superscript } from '@/components/CollatzConjecture/shared/chart';
import { FLOW_EXAMPLES, kolmogorovScales } from '@/lib/navier-stokes/turbulence';
import { fmt } from '../shared/LineChart';
import { INK } from '../shared/palette';

/**
 * Kolmogorov's smallest eddies for everyday flows, and the number of grid points a simulation of
 * every scale would need.
 */

const SHORT: Record<string, string> = { honey: 'Honey', coffee: 'Coffee', swimmer: 'Swimmer', car: 'Car', airliner: 'Airliner', river: 'River', atmosphere: 'Weather' };

function length(m: number): string {
  if (m >= 1000) return `${fmt(m / 1000)} km`;
  if (m >= 1) return `${fmt(m)} m`;
  if (m >= 0.01) return `${fmt(m * 100)} cm`;
  if (m >= 1e-3) return `${fmt(m * 1000)} mm`;
  return `${fmt(m * 1e6)} μm`;
}

function big(x: number): string {
  if (x < 1e6) return Math.round(x).toLocaleString('en-US');
  if (x < 1e9) return `${fmt(x / 1e6)} million`;
  if (x < 1e12) return `${fmt(x / 1e9)} billion`;
  return fmt(x);
}

export function SmallestEddies() {
  const [id, setId] = useState('coffee');
  const [speedStep, setSpeedStep] = useState(0);
  const [sizeStep, setSizeStep] = useState(0);
  const flow = FLOW_EXAMPLES.find((f) => f.id === id)!;
  const speed = flow.speed * 10 ** (speedStep / 10);
  const size = flow.size * 10 ** (sizeStep / 10);
  const s = kolmogorovScales(speed, size, flow.nu);
  const turbulent = s.reynolds > 2000;
  const octaves = Math.log2(size / s.eta);
  const bytes = s.gridPoints * 32;

  const callout = !turbulent
    ? `The Reynolds number is ${fmt(s.reynolds)}, too low for turbulence: ${s.reynolds < 1 ? 'viscosity is in complete control and any eddy dies at once' : 'this flow would be smooth or gently swirling'}. Kolmogorov’s estimate does not apply. Make it faster or larger.`
    : `Energy fed in at ${length(size)} is handed down through about ${Math.round(octaves)} halvings before viscosity takes over at ${length(s.eta)}. To follow every eddy you would need about ${big(s.gridPoints)} grid points, and ${bytes > 1e15 ? `${fmt(bytes / 1e15)} million gigabytes` : `${fmt(bytes / 1e9)} gigabytes`} just to store one instant. ${s.gridPoints > 1e14 ? 'That is why engineers model the small eddies instead of computing them.' : ''}`;

  return (
    <DemoFrame>
      <div className="p-3" style={{ background: INK.background, color: INK.text }}>
        <PixelSvg height={200} label="The range of eddy sizes, from the size of the flow to the smallest eddy, on a logarithmic ruler.">
          {(w, h) => {
            const X = linear(-6, 5, 22, w - 22);
            const a = X(Math.log10(Math.min(size, s.eta)));
            const b = X(Math.log10(size));
            const marks: [number, string][] = [
              [-5, 'cell'],
              [-3, 'ant’s head'],
              [0, 'a stride'],
              [3, 'a village'],
            ];
            const count = turbulent ? Math.min(18, Math.max(1, Math.round(octaves))) : 0;
            return (
              <>
                {Array.from({ length: count + 1 }, (_, i) => {
                  const f = count ? i / count : 0;
                  const cx = b + (a - b) * f;
                  return <circle key={i} cx={cx} cy={64} r={Math.max(2, 26 * (1 - f) + 2)} fill="none" stroke={f < 0.98 ? INK.flow : INK.dissipation} strokeWidth={1.6} opacity={0.85} />;
                })}
                {turbulent && <rect x={a} y={h - 78} width={Math.max(1, b - a)} height={8} fill={INK.energy} opacity={0.7} />}
                <line x1={b} x2={b} y1={96} y2={h - 66} stroke={INK.flow} strokeWidth={2} />
                <text x={Math.min(w - 60, b)} y={12} textAnchor="middle" fontSize={11.5} fill={INK.flow}>
                  the flow: {length(size)}
                </text>
                {turbulent && <line x1={a} x2={a} y1={74} y2={h - 66} stroke={INK.dissipation} strokeWidth={2} />}
                {turbulent && (
                  <text x={Math.max(62, a)} y={30} textAnchor="middle" fontSize={11.5} fill={INK.dissipation}>
                    smallest: {length(s.eta)}
                  </text>
                )}
                <line x1={X(-6)} x2={X(5)} y1={h - 60} y2={h - 60} stroke={INK.axis} />
                {[-6, -4, -2, 0, 2, 4].map((t) => (
                  <g key={t}>
                    <line x1={X(t)} x2={X(t)} y1={h - 60} y2={h - 54} stroke={INK.axis} />
                    <text x={X(t)} y={h - 41} textAnchor="middle" fontSize={11} fill={INK.dim}>
                      {t === 0 ? '1 m' : `10${superscript(t)} m`}
                    </text>
                  </g>
                ))}
                {marks.map(([t, l]) => (
                  <text key={l} x={X(t)} y={h - 22} textAnchor="middle" fontSize={11} fill={INK.dim}>
                    {l}
                  </text>
                ))}
              </>
            );
          }}
        </PixelSvg>
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Flow"
          options={FLOW_EXAMPLES.map((f) => ({ value: f.id, label: SHORT[f.id] ?? f.label }))}
          value={id}
          onValueChange={(v) => {
            setId(v);
            setSpeedStep(0);
            setSizeStep(0);
          }}
        />
        <p className="text-xs text-muted-foreground">
          {flow.label}. Fluid: {flow.fluid}.
        </p>
        <LabeledSlider label="Speed" value={speedStep} min={-20} max={20} displayValue={`${fmt(speed)} m/s`} onValueChange={(v) => setSpeedStep(Math.round(v))} />
        <LabeledSlider label="Size" value={sizeStep} min={-20} max={20} displayValue={length(size)} onValueChange={(v) => setSizeStep(Math.round(v))} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fmt(s.reynolds)} label="Reynolds number" />
          <DemoStat value={turbulent ? length(s.eta) : '—'} label="Smallest eddy η = (ν³/ε)^(1/4)" tone="rose" />
          <DemoStat value={turbulent ? `${fmt(s.tau * 1000)} ms` : '—'} label="Its turnover time" tone="amber" />
          <DemoStat value={turbulent ? big(s.gridPoints) : '—'} label="Grid points, Re^(9/4)" tone="emerald" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Order-of-magnitude estimates with the dissipation rate taken as ε = U³/L. Speeds and sizes are round typical values. Viscosities are standard values for water
          and air at 20 °C and for air at 10 km; honey varies a great deal. Storage counts four numbers of 8 bytes at each point.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
