'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote } from '@/components/shared/DemoControls';
import { fitFamily, type FamilyFit, type FamilyId } from '@/lib/functions/fit';
import type { Point } from '@/lib/functions/formula';
import { show } from '@/lib/functions/format';
import { INK } from '../shared/palette';
import { Curve, Handle, Plot } from '../shared/Plot';
import { Stage } from '../shared/ui';
import { FAMILIES, fitText, nameOf } from './families';

const SHAPES: { label: string; points: Point[] }[] = [
  { label: 'Doubling', points: [[1, 0.5], [2, 1], [3, 1.8], [4, 4.1], [5, 7.8]] },
  { label: 'Levelling off', points: [[1, 0.4], [2, 1], [3, 2.6], [4, 5.2], [5, 7.2], [6, 8.2], [7, 8.6], [8, 8.8]] },
  { label: 'There and back', points: [[1, 2], [2, 5], [4, 8], [6, 7.6], [8, 4], [9, 1]] },
  { label: 'One stray point', points: [[1, 1], [2, 2.1], [3, 2.9], [4, 4], [5, 9.5], [6, 6.1], [8, 7.9]] },
];
const COLOURS: Record<FamilyId, string> = { line: INK.g, quadratic: INK.output, power: INK.input, exponential: INK.f, logistic: INK.fit };
const MOST = 12;

/** Place your own points and watch five families of curves compete for them. */
export function DrawYourOwn() {
  const [points, setPoints] = useState<Point[]>(SHAPES[0].points);
  const [chosen, setChosen] = useState<FamilyId | 'best'>('best');
  const fits = useMemo(() => {
    const distinct = new Set(points.map((p) => p[0])).size;
    return FAMILIES.map((f) => (distinct >= (f.id === 'line' || f.id === 'power' || f.id === 'exponential' ? 2 : f.id === 'quadratic' ? 3 : 4) ? fitFamily(f.id, points) : null)).filter((f): f is FamilyFit => f !== null && Number.isFinite(f.rms));
  }, [points]);
  const ranked = [...fits].sort((a, b) => a.rms - b.rms);
  // A third adjustable number has to earn its place: prefer two unless three miss by less than half as much.
  const simple = ranked.find((f) => f.params.length === 2);
  const best = ranked[0] && simple && ranked[0].params.length > 2 && ranked[0].rms > simple.rms / 2 ? simple : ranked[0];
  const fit = chosen === 'best' ? best : fits.find((f) => f.family === chosen);
  const spot = () => {
    const x = [9, 7, 5.5, 3.5, 2.5, 1.5, 0.5, 8.5, 6.5, 4.5, 7.5, 9.5].find((v) => points.every((p) => Math.abs(p[0] - v) > 0.2)) ?? 5;
    const y = fit ? fit.f(x) : 5;
    return [x, Number.isFinite(y) ? Math.min(9.5, Math.max(0.5, Math.round(y * 10) / 10)) : 5] as const;
  };
  return (
    <DemoFrame>
      <Stage>
        <Plot x={[0, 10]} y={[0, 10]} height={(w) => Math.min(400, Math.max(280, w * 0.72))} label="Your points and the curve fitted to them">
          {(s) => (
            <>
              {fits.filter((f) => f !== fit).map((f) => (
                <Curve key={f.family} f={f.f} s={s} colour={COLOURS[f.family]} width={1.2} opacity={0.35} />
              ))}
              {fit && <Curve f={fit.f} s={s} colour={COLOURS[fit.family]} width={3} />}
              {fit &&
                points.map(([x, y], i) => {
                  const on = fit.f(x);
                  return Number.isFinite(on) ? <line key={i} x1={s.x(x)} x2={s.x(x)} y1={s.y(y)} y2={Math.max(s.box.top, Math.min(s.box.bottom, s.y(on)))} stroke={INK.bad} strokeWidth={1.4} /> : null;
                })}
              {points.map(([x, y], i) => (
                <Handle key={i} s={s} x={x} y={y} step={0.1} xRange={[0.1, 10]} yRange={[0.1, 10]} r={6} colour={INK.data} onMove={(nx, ny) => setPoints(points.map((p, j) => (j === i ? [nx, ny] : p)))} label={`Point ${i + 1}`} />
              ))}
            </>
          )}
        </Plot>
      </Stage>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setPoints([...points, spot()])} disabled={points.length >= MOST}>
            Add a point
          </ActionButton>
          <ActionButton onClick={() => setPoints(points.slice(0, -1))} disabled={points.length <= 2}>
            Remove one
          </ActionButton>
          {SHAPES.map((shape) => (
            <ActionButton key={shape.label} onClick={() => setPoints(shape.points)}>
              {shape.label}
            </ActionButton>
          ))}
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Curve shown">
          <ActionButton primary={chosen === 'best'} onClick={() => setChosen('best')}>
            Choose for me
          </ActionButton>
          {FAMILIES.map((f) => (
            <ActionButton key={f.id} primary={chosen === f.id} onClick={() => setChosen(f.id)}>
              {f.name}
            </ActionButton>
          ))}
        </div>
        <DemoCallout>
          {fit
            ? `${chosen === 'best' ? 'Simplest good fit: ' : ''}${nameOf(fit.family)}, ${fitText(fit)}. It typically misses by ${show(fit.rms, 2)}${best && fit !== best ? `, against ${show(best.rms, 2)} for the ${nameOf(best.family).toLowerCase()} curve` : ''}.`
            : 'There are too few separate points for this family. Add one or two more.'}{' '}
          {points.length <= 4 ? 'With so few points almost anything fits, so a good fit means little.' : ''}
        </DemoCallout>
        <DemoNote>
          Drag the white points, or select one and use the arrow keys. Faint curves are the other families. “Choose for me” prefers a formula with two numbers unless a third cuts the typical miss by more than half.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
