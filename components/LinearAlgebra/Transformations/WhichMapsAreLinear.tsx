'use client';

import React, { useMemo, useState } from 'react';
import { useBoard } from '@/components/Geometry/shared/board';
import type { Vec as P } from '@/lib/geometry/core';
import { BASIS, INK } from '@/components/LinearAlgebra/shared/canvas';
import { Key, Legend, clamp } from '@/components/LinearAlgebra/shared/ui';
import { MatrixView } from '@/components/LinearAlgebra/shared/MatrixView';
import {
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
} from '@/components/shared/DemoControls';
import { fmt } from '@/lib/linear-algebra/dense';
import { PLANE_MAPS, checkLinearity, matrixFromImages, passesOnSamples, type PlaneMap } from '@/lib/linear-algebra/maps';
import { F_SHAPE, denseOutline, drawCurvedGrid, drawGridBefore } from './figure';

/**
 * Which maps are linear? A gallery of maps of the plane, each applied to the grid and the letter F.
 * The demo tests the two rules on the reader’s own vectors u and v: T(u + v) = T(u) + T(v) and
 * T(2u) = 2T(u), drawing both sides and the gap between them, and says whether the origin stays put.
 */

type Id = 'u' | 'v';
type Rule = 'sum' | 'scale';

const VIEW = { xMin: -4, xMax: 4, yMin: -3.3, yMax: 3.3 };
const OUTLINE = denseOutline(F_SHAPE);

const snap = (v: number, lim: number) => Math.round(clamp(v, -lim, lim) * 10) / 10;

function formatParam(m: PlaneMap, value: number) {
  return m.param.unit === 'deg' ? `${fmt(value, 0)}°` : fmt(value, 2);
}

const toP = ([x, y]: [number, number]): P => ({ x, y });

export function WhichMapsAreLinear() {
  const [mapId, setMapId] = useState('shear');
  const [params, setParams] = useState<Record<string, number>>(() => Object.fromEntries(PLANE_MAPS.map((m) => [m.id, m.param.initial])));
  const [rule, setRule] = useState<Rule>('sum');
  const map = PLANE_MAPS.find((m) => m.id === mapId) ?? PLANE_MAPS[0];
  const param = params[map.id];
  const t = useMemo(() => (p: [number, number]) => map.apply(p, param), [map, param]);
  const linearEverywhere = useMemo(() => passesOnSamples(t), [t]);

  const { ref, points, bind } = useBoard<Id>({
    view: VIEW,
    initial: { u: { x: 1.5, y: 0.5 }, v: { x: 0.3, y: 1.4 } },
    constrain: (_id, p) => ({ x: snap(p.x, 3.6), y: snap(p.y, 3) }),
    deps: [t, rule],
    draw: (b, pts) => {
      const u: [number, number] = [pts.u.x, pts.u.y];
      const v: [number, number] = [pts.v.x, pts.v.y];
      const c = checkLinearity(t, u, v, 2);
      const o = { x: 0, y: 0 };
      drawGridBefore(b);
      b.polygon(
        F_SHAPE.map(([x, y]) => ({ x, y })),
        { colour: 'rgba(148, 163, 184, 0.45)', width: 1, dash: [4, 4] },
      );
      drawCurvedGrid(b, t);
      b.polygon(OUTLINE.map((p) => toP(t(p))), { colour: INK.area, fill: INK.areaSoft, width: 1.5 });

      // the origin and where it goes
      if (!c.fixesOrigin) {
        b.arrow(o, toP(c.originImage), INK.error, 2);
        b.point(toP(c.originImage), INK.error, 4);
        b.text(toP(c.originImage), 'T(0)', { colour: INK.error, dx: 8, dy: 14 });
      }

      const tu = toP(t(u));
      if (rule === 'sum') {
        const sum = { x: u[0] + v[0], y: u[1] + v[1] };
        // inputs: u, v and u + v (dashed)
        b.segment(pts.u, sum, { colour: 'rgba(226, 232, 240, 0.35)', width: 1, dash: [3, 4] });
        b.segment(pts.v, sum, { colour: 'rgba(226, 232, 240, 0.35)', width: 1, dash: [3, 4] });
        b.arrow(o, sum, 'rgba(226, 232, 240, 0.55)', 1.5);
        b.text(sum, 'u + v', { colour: INK.dim, dx: 8, dy: -8 });
        // right side: T(u) then T(v) tip to tail, dashed
        const sumOfImages = toP(c.sumOfImages);
        b.arrow(o, tu, INK.image, 1.5);
        b.segment(tu, sumOfImages, { colour: INK.image, width: 2, dash: [6, 4] });
        b.text(tu, 'T(u)', { colour: INK.image, dx: 8, dy: 14 });
        // left side: T(u + v), solid
        const sumImage = toP(c.sumImage);
        b.arrow(o, sumImage, INK.image, 3);
        b.circle(sumOfImages, 0.09, { colour: INK.image, width: 2 });
        b.text(sumImage, 'T(u + v)', { colour: INK.image, dx: 8, dy: -10 });
        if (!c.additive) {
          b.segment(sumImage, sumOfImages, { colour: INK.error, width: 3 });
          b.text(sumOfImages, 'T(u) + T(v)', { colour: INK.text, dx: 8, dy: 16 });
        }
      } else {
        const twice = { x: 2 * u[0], y: 2 * u[1] };
        b.arrow(o, twice, 'rgba(226, 232, 240, 0.55)', 1.5);
        b.text(twice, '2u', { colour: INK.dim, dx: 8, dy: -8 });
        const imageScaled = toP(c.imageScaled);
        const scaledImage = toP(c.scaledImage);
        b.segment(o, imageScaled, { colour: INK.image, width: 2, dash: [6, 4] });
        b.arrow(o, tu, INK.image, 1.5);
        b.text(tu, 'T(u)', { colour: INK.image, dx: 8, dy: 14 });
        b.arrow(o, scaledImage, INK.image, 3);
        b.circle(imageScaled, 0.09, { colour: INK.image, width: 2 });
        b.text(scaledImage, 'T(2u)', { colour: INK.image, dx: 8, dy: -10 });
        if (!c.homogeneous) {
          b.segment(scaledImage, imageScaled, { colour: INK.error, width: 3 });
          b.text(imageScaled, '2T(u)', { colour: INK.text, dx: 8, dy: 16 });
        }
      }

      // the reader's vectors
      b.arrow(o, pts.u, INK.vector, 2);
      if (rule === 'sum') b.arrow(o, pts.v, INK.vector, 2);
      b.handle(pts.u, 'u', INK.vector);
      if (rule === 'sum') b.handle(pts.v, 'v', INK.vector);
      b.point(o, INK.text, 3);
    },
    draggable: (id) => rule === 'sum' || id === 'u',
  });

  const u: [number, number] = [points.u.x, points.u.y];
  const v: [number, number] = [points.v.x, points.v.y];
  const c = checkLinearity(t, u, v, 2);
  const passesHere = c.additive && c.homogeneous;
  const atIdentity = !map.linear && map.identityAt === param;

  let verdict: React.ReactNode;
  if (linearEverywhere) {
    verdict = (
      <div className="flex flex-wrap items-center gap-3">
        <span>
          <strong>Linear.</strong>{' '}
          {atIdentity
            ? `With ${map.param.symbol} = ${formatParam(map, param)} this map moves nothing: it is the identity, which is linear.`
            : 'Both rules hold for your vectors and for 40 random pairs tried behind the scenes, so the map has a matrix: its columns are T(e₁) and T(e₂).'}
        </span>
        <MatrixView entries={matrixFromImages(t)} columnColours={BASIS} size="sm" label="matrix" />
      </div>
    );
  } else if (passesHere) {
    verdict = (
      <span>
        <strong>Not linear</strong>, though these particular u and v happen to pass. Drag them somewhere else and a rule will break.
      </span>
    );
  } else {
    const broken = [!c.additive ? `T(u + v) misses T(u) + T(v) by ${fmt(c.additiveGap, 2)}` : null, !c.homogeneous ? `T(2u) misses 2T(u) by ${fmt(c.homogeneousGap, 2)}` : null]
      .filter(Boolean)
      .join('; ');
    verdict = (
      <span>
        <strong>Not linear:</strong> {broken}.{' '}
        {c.fixesOrigin
          ? 'The origin stays put, yet the rules still fail: keeping the origin is necessary but not enough.'
          : `It also moves the origin, to (${fmt(c.originImage[0], 2)}, ${fmt(c.originImage[1], 2)}); a linear map never can, since T(0) = T(0 · u) = 0 · T(u) = 0.`}
      </span>
    );
  }

  const gap = (value: number, ok: boolean) => (ok ? '0' : fmt(value, 2));

  return (
    <DemoFrame>
      <canvas ref={ref} {...bind} className="h-[380px] w-full touch-none bg-[#0a0a1a] outline-none" aria-label="The plane after the chosen map, with the reader’s vectors u and v and their images" />
      <DemoControls>
        <OptionGroup aria-label="Choose a map" options={PLANE_MAPS.map((m) => ({ value: m.id, label: m.name }))} value={mapId} onValueChange={setMapId} />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider
            label={`${map.name}: ${map.formula}`}
            aria-label={`Parameter ${map.param.symbol} of the ${map.name.toLowerCase()}`}
            value={param}
            displayValue={`${map.param.symbol} = ${formatParam(map, param)}`}
            min={map.param.min}
            max={map.param.max}
            step={map.param.step}
            onValueChange={(value) => setParams((old) => ({ ...old, [map.id]: value }))}
          />
          <OptionGroup
            aria-label="Which rule to draw"
            options={[
              { value: 'sum', label: 'Rule 1: T(u + v) = T(u) + T(v)' },
              { value: 'scale', label: 'Rule 2: T(2u) = 2T(u)' },
            ]}
            value={rule}
            onValueChange={(value) => setRule(value as Rule)}
          />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat label="|T(u + v) − (T(u) + T(v))|" value={gap(c.additiveGap, c.additive)} alarming={!c.additive} />
          <DemoStat label="|T(2u) − 2T(u)|" value={gap(c.homogeneousGap, c.homogeneous)} alarming={!c.homogeneous} />
          <DemoStat label="T(0), where the origin goes" value={c.fixesOrigin ? '(0, 0)' : `(${fmt(c.originImage[0], 2)}, ${fmt(c.originImage[1], 2)})`} alarming={!c.fixesOrigin} />
        </div>
        <DemoCallout tone={linearEverywhere ? 'emerald' : 'rose'}>{verdict}</DemoCallout>
        <Legend>
          <Key colour={INK.vector}>your vectors</Key>
          <Key colour={INK.image}>left side, solid</Key>
          <Key colour={INK.image} dashed>
            right side, built from T(u)
          </Key>
          <Key colour={INK.error}>the gap</Key>
        </Legend>
        <DemoNote>
          Drag the white handles. Each picture applies the map to every point of the plane, so the indigo grid lines are the images of the faint ones; a lime ring
          marks where the right side of the rule ends. Where the two sides agree there is no red gap.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
