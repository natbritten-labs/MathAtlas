'use client';

import React, { useCallback, useRef, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { fillScene, type Launch } from '@/lib/quantum-mechanics/plane';
import { deBroglie, waveNumber } from '@/lib/quantum-mechanics/units';
import { DemoCallout, INK, Key, Legend, PhaseKey, PlayButtons, fmt, percent } from '../shared/kit';
import { BOX, PlaneView, type PlaneHandle } from '../shared/PlaneView';
import type { Coarse } from '../shared/planeEngine';

/** A broad wave sent through one gap: the narrower the gap, the wider the wave fans out. */

const WALL = 13;
const MID = BOX.h / 2;
const DEG = 180 / Math.PI;

/** Half-angle (degrees), seen from the gap, that holds half of what got through. */
function halfAngle(c: Coarse): { through: number; angle: number } {
  const cell = BOX.w / (c.nx * c.block);
  const bins = new Float64Array(91);
  let through = 0;
  for (let k = 0; k < c.p.length; k++) {
    const x = ((k % c.nx) + 0.5) * c.block * cell - (WALL + 0.6);
    if (x < 2.5) continue;
    const y = (Math.floor(k / c.nx) + 0.5) * c.block * cell - MID;
    through += c.p[k];
    bins[Math.min(90, Math.floor(Math.atan2(Math.abs(y), x) * DEG))] += c.p[k];
  }
  let s = 0;
  for (let i = 0; i <= 90; i++) {
    if (s + bins[i] >= through / 2) return { through, angle: i + (bins[i] > 0 ? (through / 2 - s) / bins[i] : 0) };
    s += bins[i];
  }
  return { through, angle: 90 };
}

export function GapDemo() {
  const [gap, setGap] = useState(4.5);
  const [energy, setEnergy] = useState(0.15);
  const [run, setRun] = useState(0);
  const [running, setRunning] = useState(true);
  const [stats, setStats] = useState({ through: 0, angle: 0, time: 0 });
  const handle = useRef<PlaneHandle | null>(null);
  const best = useRef({ key: '', through: 0, angle: 0 });
  const [kept, setKept] = useState<{ gap: number; energy: number; angle: number }[]>([]);
  const wave = deBroglie(energy);
  const launch: Launch = { x: 7, y: MID, sx: 1.5, sy: 3.2, kx: waveNumber(energy), ky: 0 };
  const key = `${gap} ${energy}`;

  const onStats = useCallback(
    (c: Coarse, time: number) => {
      const s = halfAngle(c);
      setStats({ ...s, time });
      if (time === 0) best.current = { key, through: 0, angle: 0 };
      // Keep the reading taken when most of the wave was beyond the wall.
      if (s.through > best.current.through) best.current = { key, ...s };
      else if (best.current.key === key && s.through < 0.55 * best.current.through && best.current.through > 0.002) {
        const { angle } = best.current;
        setKept((old) => [...old.filter((r) => r.gap !== gap || r.energy !== energy), { gap, energy, angle }].slice(-6));
        best.current = { key: '', through: Infinity, angle: 0 };
        setRun((r) => r + 1);
      } else if (time > 0 && c.total < 0.03) setRun((r) => r + 1); // Too little got through to read.
    },
    [gap, energy, key],
  );

  const first = wave < gap ? Math.asin(wave / gap) : null;
  const rays = first === null ? [] : [-first, first];
  return (
    <DemoFrame>
      <PlaneView
        build={(s) => fillScene(s, null, (x, y) => Math.abs(x - WALL) < 0.6 && Math.abs(y - MID) > gap / 2)}
        sceneKey={String(gap)}
        launch={launch}
        launchKey={`${energy} ${run}`}
        running={running}
        look="phase"
        handle={handle}
        onStats={onStats}
        label={`A wave of wavelength ${fmt(wave, 1)} nanometres passing a gap ${fmt(gap, 1)} nanometres wide`}
      >
        <svg viewBox={`0 0 ${BOX.w} ${BOX.h}`} className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden>
          {rays.map((a, i) => (
            <line key={i} x1={WALL} y1={MID} x2={WALL + 30 * Math.cos(a)} y2={MID + 30 * Math.sin(a)} stroke={INK.exact} strokeWidth={0.13} strokeDasharray="0.5 0.4" />
          ))}
        </svg>
      </PlaneView>
      <DemoControls>
        <PlayButtons running={running} onToggle={() => setRunning(!running)} onReset={() => { setRun((r) => r + 1); setRunning(true); }} resetLabel="Launch again" />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Width of the gap" value={gap} displayValue={`${fmt(gap, 1)} nm`} min={1.5} max={10} step={0.5} onValueChange={setGap} />
          <LabeledSlider label="Energy" value={energy} displayValue={`${fmt(energy, 2)} eV`} min={0.08} max={0.3} step={0.01} onValueChange={setEnergy} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fmt(wave, 2)} nm`} label="wavelength" />
          <DemoStat value={percent(stats.through)} label="well past the wall now" />
          <DemoStat value={stats.through > 0.002 ? `±${fmt(stats.angle, 0)}°` : '—'} label="half of that lies within" />
          <DemoStat value={first === null ? 'none' : `±${fmt(first * DEG, 0)}°`} label="first dark direction, sin θ = λ/w" />
        </div>
        <DemoCallout>
          {first === null ? (
            <>The gap is narrower than one wavelength. The wave leaves it in every direction, as a ripple leaves a dropped stone.</>
          ) : gap >= 7 ? (
            <>A wide gap barely disturbs the wave, which goes on almost straight. You know little about its height, so its sideways momentum can stay close to zero.</>
          ) : (
            <>
              Getting through means being within {fmt(gap, 1)} nm in height. That much knowledge of height costs a spread in sideways momentum of the order of h/{fmt(gap, 1)} nm, and the wave fans out. Nothing touched it: the
              gap did not push.
            </>
          )}
        </DemoCallout>
        {kept.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-muted-foreground">
                <tr>
                  <th className="py-1 pr-3 font-normal">gap you tried</th>
                  <th className="py-1 pr-3 font-normal">energy</th>
                  <th className="py-1 font-normal">half the wave within</th>
                </tr>
              </thead>
              <tbody className="font-mono">
                {[...kept].sort((a, b) => a.gap - b.gap).map((r) => (
                  <tr key={`${r.gap} ${r.energy}`} className="border-t">
                    <td className="py-1 pr-3">{fmt(r.gap, 1)} nm</td>
                    <td className="py-1 pr-3">{fmt(r.energy, 2)} eV</td>
                    <td className="py-1">±{fmt(r.angle, 0)}°</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Legend>
          <PhaseKey />
          <Key colour={INK.exact} dashed>first dark direction</Key>
        </Legend>
        <DemoNote>
          The same solver as the painting lab in The Schrödinger Equation. Each finished run adds a line to the table, read when most of the wave was past the wall. So close to the gap the pattern is still forming,
          so the dark direction is a guide.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
