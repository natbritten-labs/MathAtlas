'use client';

import React, { useMemo, useRef, useState } from 'react';
import { useLoop } from '@/components/CollatzConjecture/shared/chart';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import type { Point } from '@/lib/functions/formula';
import { fixed, show } from '@/lib/functions/format';
import { filling, VESSEL_HEIGHT, VESSELS } from '@/lib/functions/vessels';
import { INK } from '../shared/palette';
import { Dots, Handle, Plot, Polyline, Rule } from '../shared/Plot';
import { Stage } from '../shared/ui';

const FLOW = 50;
const WATER = '#38bdf8';

/** Pour water at a steady rate into a vessel of any shape and watch its depth against time. */
export function FillTheVessel() {
  const [radii, setRadii] = useState<readonly number[]>(VESSELS[2].radii);
  const [share, setShare] = useState(0.35);
  const [pouring, setPouring] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useLoop(ref, pouring, (dt) => {
    const next = Math.min(1, share + dt / 6);
    setShare(next);
    if (next >= 1) setPouring(false);
  });
  const { full, depth, curve } = useMemo(() => filling(radii, FLOW), [radii]);
  const time = share * full;
  const level = depth(time);
  const slice = VESSEL_HEIGHT / (radii.length - 1);
  const side = radii.map((r, i): Point => [r, i * slice]);
  const widthAt = (h: number) => {
    const i = Math.min(radii.length - 2, Math.floor(h / slice));
    return radii[i] + ((radii[i + 1] - radii[i]) * (h - i * slice)) / slice;
  };
  const wetSide = [...side.filter(([, h]) => h < level), [widthAt(level), level] as const];
  const outline = (pts: readonly Point[]): Point[] => [...pts.map(([r, h]): Point => [-r, h]).reverse(), ...pts];
  const rate = FLOW / (Math.PI * widthAt(level) ** 2);
  const preset = VESSELS.find((v) => v.radii === radii);
  const narrowest = radii.indexOf(Math.min(...radii));
  const widest = radii.indexOf(Math.max(...radii));
  return (
    <DemoFrame>
      <div ref={ref}>
        <Stage>
          <div className="grid gap-3 sm:grid-cols-2">
            <Plot x={[-8, 8]} y={[0, VESSEL_HEIGHT]} height={250} axes={false} left={12} label={`A vessel with water ${fixed(level, 1)} centimetres deep`}>
              {(s) => (
                <>
                  <Polyline points={outline(wetSide)} s={s} colour="none" fill={WATER} opacity={0.65} />
                  <Polyline points={outline(side)} s={s} colour={INK.f} width={2.6} />
                  {radii.map((r, i) => (
                    <Handle
                      key={i}
                      s={s}
                      x={r}
                      y={i * slice}
                      lock="x"
                      step={0.2}
                      r={4.5}
                      xRange={[0.2, 7.6]}
                      colour={INK.f}
                      onMove={(x) => setRadii(radii.map((v, j) => (i === j ? x : v)))}
                      label={`Radius ${show(i * slice)} centimetres up`}
                    />
                  ))}
                </>
              )}
            </Plot>
            <Plot x={[0, full]} y={[0, VESSEL_HEIGHT]} height={250} xLabel="seconds" yLabel="depth, cm" left={30} label="Depth of water against time">
              {(s) => (
                <>
                  <Polyline points={curve} s={s} colour={INK.f} width={2.6} />
                  <Rule s={s} x={time} colour={INK.input} />
                  <Dots points={[[time, level]]} s={s} colour={INK.output} r={6} />
                </>
              )}
            </Plot>
          </div>
        </Stage>
        <DemoControls>
          <OptionGroup
            aria-label="Vessel"
            options={VESSELS.map((v) => ({ value: v.id, label: v.name }))}
            value={preset?.id ?? ''}
            onValueChange={(id) => setRadii(VESSELS.find((v) => v.id === id)?.radii ?? radii)}
          />
          <LabeledSlider label="Time" value={share} min={0} max={1} step={0.005} displayValue={`${fixed(time, 1)} s of ${fixed(full, 1)} s`} onValueChange={setShare} />
          <ActionButton
            primary
            onClick={() => {
              if (share >= 1) setShare(0);
              setPouring(!pouring);
            }}
          >
            {pouring ? 'Turn off the tap' : 'Turn on the tap'}
          </ActionButton>
          <DemoCallout>
            Water always runs in at {FLOW} cm³ a second, but the depth does not always rise at the same rate. At {fixed(time, 1)} s the surface is {fixed(2 * widthAt(level), 1)} cm
            across and rising {show(rate, 3)} cm a second.{' '}
            {Math.max(...radii) - Math.min(...radii) < 0.05
              ? 'The sides are straight, so the graph is a straight line.'
              : `The graph is steepest where the vessel is narrowest, ${show(narrowest * slice)} cm up, and flattest where it is widest, ${show(widest * slice)} cm up.`}
          </DemoCallout>
          <DemoNote>Drag the dots on the right-hand wall to reshape the vessel. Each slice is treated as part of a cone, so the volumes are exact.</DemoNote>
        </DemoControls>
      </div>
    </DemoFrame>
  );
}
