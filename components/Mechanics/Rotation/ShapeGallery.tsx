'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { type ShapeId, SHAPES, parallelAxis, shapeInertia, shapeInertiaNumeric } from '@/lib/mechanics/rotation';
import { INK, disc, label, useCanvas } from '../shared/canvas';
import { Key, Legend, dashed, ring } from './shared';

/**
 * Standard shapes and their moments of inertia. The formula value
 * (`shapeInertia`) sits beside one found by cutting the shape into thin
 * pieces and adding up mass × distance² (`shapeInertiaNumeric`), and the axis
 * can be moved sideways to check the parallel-axis theorem the same way.
 */

const FORMULA: Record<ShapeId, React.ReactNode> = {
  hoop: (
    <>
      MR<sup>2</sup>
    </>
  ),
  disc: (
    <>
      ½MR<sup>2</sup>
    </>
  ),
  solidSphere: (
    <>
      ⅖MR<sup>2</sup>
    </>
  ),
  hollowSphere: (
    <>
      ⅔MR<sup>2</sup>
    </>
  ),
  rodCentre: (
    <>
      ML<sup>2</sup>/12
    </>
  ),
  rodEnd: (
    <>
      ML<sup>2</sup>/3
    </>
  ),
};

const OPTIONS = SHAPES.map((shape) => ({ value: shape.id, label: shape.name }));

export function ShapeGallery() {
  const [id, setId] = useState<ShapeId>('disc');
  const [mass, setMass] = useState(2);
  const [size, setSize] = useState(0.5);
  const [shift, setShift] = useState(0);
  const shape = SHAPES.find((s) => s.id === id) ?? SHAPES[0];
  const isRod = shape.size === 'L';

  const drawn = shapeInertia(id, mass, size);
  // About the centre of mass (for the rod about its end, the drawn axis is already L/2 from it).
  const centre = drawn - mass * (shape.axisOffset * size) ** 2;
  const fromCentre = shape.axisOffset * size + shift;
  const theorem = parallelAxis(centre, mass, fromCentre);
  const numeric = useMemo(() => shapeInertiaNumeric(id, mass, size, shift), [id, mass, size, shift]);
  const table = useMemo(
    () => SHAPES.map((s) => ({ shape: s, formula: shapeInertia(s.id, mass, size), numeric: shapeInertiaNumeric(s.id, mass, size) })),
    [mass, size],
  );

  const canvasRef = useCanvas(
    (ctx, width, height) => {
      const ppm = Math.min(110, (width - 40) / 3.2);
      const cy = height / 2 + 4;
      // Leave room on the right for the shifted axis.
      const cx = width / 2 - (shift * ppm) / 2;
      const r = size * ppm;
      const axisX = cx + (id === 'rodEnd' ? r / 2 : 0);
      if (isRod) {
        ctx.fillStyle = INK.bodySoft;
        ctx.strokeStyle = INK.body;
        ctx.lineWidth = 2;
        ctx.fillRect(cx - r / 2, cy - 5, r, 10);
        ctx.strokeRect(cx - r / 2, cy - 5, r, 10);
      } else if (id === 'hoop') {
        ring(ctx, cx, cy, r, INK.body, 5);
      } else if (id === 'disc') {
        disc(ctx, cx, cy, r, INK.bodySoft);
        ring(ctx, cx, cy, r, INK.body, 2);
      } else {
        const shade = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.1, cx, cy, r);
        shade.addColorStop(0, id === 'solidSphere' ? 'rgba(251, 146, 60, 0.8)' : 'rgba(251, 146, 60, 0.12)');
        shade.addColorStop(1, id === 'solidSphere' ? 'rgba(251, 146, 60, 0.25)' : 'rgba(251, 146, 60, 0.4)');
        ctx.fillStyle = shade;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, 2 * Math.PI);
        ctx.fill();
        ring(ctx, cx, cy, r, INK.body, id === 'hollowSphere' ? 4 : 2);
      }
      disc(ctx, cx, cy, 3, INK.text);
      const flat = id === 'hoop' || id === 'disc';
      const axis = (x: number, colour: string, text: string, above: boolean) => {
        if (flat) {
          // The axis comes straight out of the screen: a dot in a circle.
          ring(ctx, x, cy, 7, colour, 2);
          disc(ctx, x, cy, 2.5, colour);
        } else {
          dashed(ctx, x, 38, x, height - 24, colour, 2, [7, 4]);
        }
        label(ctx, text, x, above ? 30 : height - 12, colour, 'center');
      };
      axis(axisX, INK.exact, shift > 0 ? 'drawn axis' : 'axis', true);
      if (shift > 0) {
        axis(axisX + shift * ppm, INK.accent, 'shifted axis', false);
        ctx.strokeStyle = INK.muted;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(axisX, cy + (flat ? 16 : 0));
        ctx.lineTo(axisX + shift * ppm, cy + (flat ? 16 : 0));
        ctx.stroke();
        label(ctx, `${fixed(shift, 2)} m`, axisX + (shift * ppm) / 2, cy + (flat ? 28 : 12), INK.text, 'center');
      }
      label(ctx, flat ? 'face on: the axis points at you' : isRod ? 'the axis is at right angles to the rod' : 'the axis is a diameter', 10, 12, INK.dim);
    },
    [id, size, shift],
  );

  return (
    <>
      <div style={{ background: INK.background }}>
        <canvas
          ref={canvasRef}
          className="h-[310px] w-full"
          role="img"
          aria-label={`${shape.name} of mass ${mass} kilograms and ${isRod ? 'length' : 'radius'} ${size} metres with its rotation axis${shift > 0 ? ` and a parallel axis ${shift} metres away` : ''}`}
        />
      </div>
      <DemoControls>
        <OptionGroup options={OPTIONS} value={id} onValueChange={setId} aria-label="Shape" />
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider label="Mass M" value={mass} displayValue={`${fixed(mass, 1)} kg`} min={0.5} max={10} step={0.5} onValueChange={setMass} />
          <LabeledSlider label={isRod ? 'Length L' : 'Radius R'} value={size} displayValue={`${fixed(size, 2)} m`} min={0.1} max={1} step={0.05} onValueChange={setSize} />
          <LabeledSlider label="Move the axis sideways by" value={shift} displayValue={`${fixed(shift, 2)} m`} min={0} max={1} step={0.05} onValueChange={setShift} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fixed(drawn, 5)} kg·m²`} label="about the drawn axis, from the formula" tone="teal" />
          <DemoStat value={`${fixed(centre, 5)} kg·m²`} label="about the parallel axis through the centre of mass" />
          <DemoStat value={`${fixed(theorem, 5)} kg·m²`} label={`about the ${shift > 0 ? 'shifted' : 'drawn'} axis, by the parallel-axis theorem`} tone="teal" />
          <DemoStat value={`${fixed(numeric, 5)} kg·m²`} label={`about the ${shift > 0 ? 'shifted' : 'drawn'} axis, by adding up thin pieces`} tone="orange" />
        </div>
        <div className="relative overflow-x-auto">
          <table className="w-full min-w-[480px] text-left text-xs">
            <thead className="text-muted-foreground">
              <tr>
                <th className="py-1 pr-3 font-normal">Shape</th>
                <th className="py-1 pr-3 font-normal">Formula</th>
                <th className="py-1 pr-3 font-normal">
                  I for {fixed(mass, 1)} kg and {fixed(size, 2)} m
                </th>
                <th className="py-1 font-normal">Adding up thin pieces</th>
              </tr>
            </thead>
            <tbody className="tabular-nums">
              {table.map((row) => (
                <tr key={row.shape.id} className={row.shape.id === id ? 'text-foreground' : 'text-muted-foreground'}>
                  <td className="py-1 pr-3">{row.shape.name}</td>
                  <td className="py-1 pr-3">{FORMULA[row.shape.id]}</td>
                  <td className="py-1 pr-3 font-mono">{fixed(row.formula, 5)} kg·m²</td>
                  <td className="py-1 font-mono">{fixed(row.numeric, 5)} kg·m²</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <DemoCallout>
          {shift > 0 ? (
            <>
              About an axis {fixed(fromCentre, 2)} m from the centre of mass the moment of inertia is the value through the
              centre plus Md<sup>2</sup>: {fixed(centre, 4)} + {fixed(mass, 1)} × {fixed(fromCentre, 2)}
              <sup>2</sup> = {fixed(theorem, 4)} kg·m². It is always harder to spin a body about an axis that misses its centre
              of mass.
            </>
          ) : (
            <>
              Same mass, same size, different moments of inertia: what differs is how far the mass sits from the axis. A hoop
              has all of it at the full radius, so it has the largest; a solid sphere keeps most of it near the axis. Move the
              axis sideways to see the parallel-axis theorem, I = I<sub>cm</sub> + Md<sup>2</sup>.
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.body}>the shape</Key>
          <Key colour={INK.exact} dashed>
            axis the formula refers to
          </Key>
          <Key colour={INK.accent} dashed>
            shifted axis
          </Key>
        </Legend>
        <DemoNote>
          Every shape is uniform and perfectly rigid, the hoop and the hollow sphere are infinitely thin, and the rod has no
          thickness. For the rod the axis moves along the rod, away from its centre.
        </DemoNote>
      </DemoControls>
    </>
  );
}
