'use client';

import React, { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider } from '@/components/shared/DemoControls';
import { show } from '@/lib/functions/format';
import { scaledUp } from '@/lib/functions/powers';
import { INK } from '../shared/palette';
import { Curve, Dots, Handle, Label, Plot } from '../shared/Plot';
import { Key, Stage } from '../shared/ui';

/** A person 1.8 m tall weighing 80 kg, to be scaled. */
const HEIGHT = 1.8;
const KG = 80;

const weight = (kg: number) => (kg >= 1000 ? `${show(kg / 1000, 3)} tonnes` : kg >= 1 ? `${show(kg, 3)} kg` : kg >= 0.001 ? `${show(kg * 1000, 3)} g` : `${show(kg * 1e6, 3)} mg`);
const tall = (m: number) => (m >= 1 ? `${show(m, 3)} m` : m >= 0.01 ? `${show(m * 100, 3)} cm` : `${show(m * 1000, 3)} mm`);

/** Keep the shape and change the size: lengths, areas and volumes part company. */
export function ScaleABody() {
  const [power, setPower] = useState(1);
  const k = 10 ** power;
  const now = scaledUp(k);
  const snug = Math.abs(power) < 0.01;
  const setK = (v: number) => setPower(Math.round(Math.log10(v) * 20) / 20);
  return (
    <DemoFrame>
      <Stage>
        <Plot x={[0.01, 100]} y={[1e-6, 1e6]} logX logY left={50} xLabel="times as tall" yLabel="times as much" xTicks={[0.01, 0.1, 1, 10, 100]} formatY={(v) => (v > 1e5 ? '10⁶' : v < 1e-5 ? '10⁻⁶' : show(v))} label="Length, area and volume against scale, on axes where each step multiplies">
          {(s) => (
            <>
              <Curve f={(v) => v} s={s} colour={INK.ghost} />
              <Curve f={(v) => v ** 2} s={s} colour={INK.g} />
              <Curve f={(v) => v ** 3} s={s} />
              <Dots points={[[k, now.length]]} s={s} colour={INK.ghost} r={5} />
              <Dots points={[[k, now.area]]} s={s} colour={INK.g} r={5} />
              <Dots points={[[k, now.volume]]} s={s} colour={INK.f} r={5} />
              <line x1={s.x(k)} x2={s.x(k)} y1={s.box.top} y2={s.box.bottom} stroke={INK.input} strokeDasharray="4 4" />
              <Handle s={s} x={k} y={1} lock="x" step={1e-4} onMove={setK} onStep={(by) => setPower(Math.min(2, Math.max(-2, Math.round(power * 20 + by) / 20)))} xRange={[0.01, 100]} label="Scale" />
              <Label x={s.x(30)} y={s.y(30 ** 3) - 8} anchor="end" colour={INK.f}>
                slope 3
              </Label>
              <Label x={s.x(34)} y={s.y(34 ** 2) + 18} colour={INK.g}>
                slope 2
              </Label>
            </>
          )}
        </Plot>
        <Key
          items={[
            { colour: INK.f, label: `volume and weight ×${show(now.volume, 3)}` },
            { colour: INK.g, label: `skin, and bone cross-section ×${show(now.area, 3)}` },
            { colour: INK.ghost, label: `height ×${show(now.length, 3)}` },
          ]}
        />
      </Stage>
      <DemoControls>
        <LabeledSlider label="Scale" value={power} min={-2} max={2} step={0.05} displayValue={`${show(k, 3)} times`} onValueChange={setPower} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setPower(1)}>Ten times as tall</ActionButton>
          <ActionButton onClick={() => setPower(0)}>Life size</ActionButton>
          <ActionButton onClick={() => setPower(-2)}>The size of a beetle</ActionButton>
        </div>
        <DemoCallout>
          {snug
            ? `Life size: ${HEIGHT} m and ${KG} kg. Change the scale to see which quantities run ahead.`
            : `This person would be ${tall(HEIGHT * k)} tall and weigh ${weight(KG * now.volume)}. Each square centimetre of leg bone would carry ${show(now.load, 3)} times its normal load${k > 1 ? `, because weight grew ${show(k, 3)} times faster than the bone holding it up` : ''}. ${k > 1 ? (k >= 9.9 ? 'J. B. S. Haldane reckoned in 1926 that a human thigh bone breaks at about ten times body weight, so every step such a giant took would break a leg.' : 'Standing up is getting harder.') : `There would be ${show(1 / k, 3)} times as much skin for each gram, so it would lose heat and dry out that much faster.`}`}
        </DemoCallout>
        <DemoNote>Each gridline is a hundred times the one below. On such axes a power of the scale is a straight line, and its slope is the power.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
