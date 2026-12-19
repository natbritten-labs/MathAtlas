'use client';

import { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { seam, sphereMismatch } from '@/lib/yang-mills/u1';
import { Stage } from '../shared/Chart';
import { C } from '../shared/palette';

/** A monopole in a sphere: the phase round a circle computed from above and from below. */
export function DiracSphere() {
  const [charge, setCharge] = useState(1.3);
  const [lat, setLat] = useState(70);
  const theta = (lat * Math.PI) / 180;
  const { north, south, gap } = sphereMismatch(charge, theta);
  const bad = seam(charge) > 1e-6;

  return (
    <DemoFrame>
      <Stage height={(w) => (w < 480 ? 420 : 280)} label="A sphere round a magnetic charge, with one circle of latitude and two dials for the phase round it">
        {(w, h) => {
          const narrow = w < 480;
          const R = narrow ? 88 : 100;
          const cx = narrow ? w / 2 : w * 0.28;
          const cy = narrow ? 120 : h / 2;
          const y = cy - R * Math.cos(theta);
          const rx = R * Math.sin(theta);
          const ry = rx * 0.28;
          const dials = [
            { x: narrow ? w * 0.27 : w * 0.62, q: north, name: 'from the top cap', color: C.gauge },
            { x: narrow ? w * 0.73 : w * 0.85, q: south, name: 'from the bottom cap', color: C.matter },
          ];
          const dy = narrow ? 310 : h / 2 - 8;
          return (
            <>
              <clipPath id="ym-top"><rect x={cx - R} y={cy - R} width={2 * R} height={Math.max(0, y - cy + R)} /></clipPath>
              <circle cx={cx} cy={cy} r={R} fill="rgba(56,189,248,0.25)" stroke={C.dim} />
              <circle cx={cx} cy={cy} r={R} fill="rgba(251,146,60,0.45)" clipPath="url(#ym-top)" />
              <ellipse cx={cx} cy={y} rx={rx} ry={ry} fill="none" stroke={C.data} strokeWidth={3} />
              <circle cx={cx} cy={cy} r={6} fill={C.alert} />
              {Array.from({ length: 12 }, (_, i) => {
                const a = (2 * Math.PI * i) / 12;
                return <line key={i} x1={cx + (R + 4) * Math.cos(a)} y1={cy + (R + 4) * Math.sin(a)} x2={cx + (R + 4 + 12 * Math.min(1.6, charge)) * Math.cos(a)} y2={cy + (R + 4 + 12 * Math.min(1.6, charge)) * Math.sin(a)} stroke={C.alert} strokeWidth={1.6} opacity={0.7} />;
              })}
              {dials.map((d) => {
                const a = 2 * Math.PI * d.q;
                return (
                  <g key={d.name}>
                    <circle cx={d.x} cy={dy} r={46} fill="none" stroke={d.color} strokeWidth={2} />
                    <line x1={d.x} y1={dy} x2={d.x + 40 * Math.cos(a)} y2={dy - 40 * Math.sin(a)} stroke={d.color} strokeWidth={4} strokeLinecap="round" />
                    <text x={d.x} y={dy + 66} textAnchor="middle" fontSize={12} fill={C.text}>{d.name}</text>
                  </g>
                );
              })}
            </>
          );
        }}
      </Stage>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Magnetic charge, in flux quanta" value={charge} displayValue={charge.toFixed(1)} min={0} max={3} step={0.1} onValueChange={setCharge} />
          <LabeledSlider label="Circle, degrees from the north pole" value={lat} displayValue={`${lat}°`} min={5} max={175} step={5} tone="amber" onValueChange={setLat} />
        </div>
        <div className="grid grid-cols-3 gap-4">
          <DemoStat value={north.toFixed(3)} label="turns, from the flux above" />
          <DemoStat value={south.toFixed(3)} label="turns, from the flux below" tone="blue" />
          <DemoStat value={gap.toFixed(3)} label="difference" tone="emerald" alarming={bad} />
        </div>
        <DemoCallout tone={bad ? 'rose' : 'emerald'}>
          {charge === 0 ? (
            <><strong>No charge, and the dials agree.</strong> One connection covers the whole sphere.</>
          ) : bad ? (
            <><strong>The dials disagree, so this charge is impossible.</strong> The phase round the circle can be found from the cap above it or the cap below it. They differ by {gap.toFixed(1)} turns, at every latitude, and an electron’s wave can only have one phase.</>
          ) : (
            <><strong>The dials agree.</strong> The two answers differ by {gap.toFixed(0)} whole {gap.toFixed(0) === '1' ? 'turn' : 'turns'}, which a phase cannot notice. Move the circle and they keep agreeing. A charge is allowed only if it is a whole number.</>
          )}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
