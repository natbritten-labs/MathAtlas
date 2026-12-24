'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { DemoShare } from '@/components/shared/DemoShare';
import { choice, numeric } from '@/lib/share/demo';
import { ATTRACTORS_2D, type PlaneMap } from '@/lib/fractals/attractors';
import { planeExponents } from '@/lib/fractals/flows';
import { CanvasBox, DemoCallout, count, useCanvas } from '../shared/kit';
import { Density, boundsOf } from './density';

const TOTALS = [10000, 50000, 100000, 500000, 1000000];
const SLICE = 40000;

/** Maps of the plane whose orbits, a point at a time, build up a picture. */
export function Attractor2DGallery() {
  const [map, setMap] = useState<PlaneMap>(ATTRACTORS_2D[1]);
  const [params, setParams] = useState<Record<string, number>>(ATTRACTORS_2D[1].params);
  const [total, setTotal] = useState(500000);
  const [picture, setPicture] = useState<HTMLCanvasElement | null>(null);
  const pick = (m: PlaneMap) => (setMap(m), setParams(m.params));

  const frame = useMemo(() => boundsOf(map, params), [map, params]);
  const rates = useMemo(() => (frame ? planeExponents((x, y) => map.iterate(x, y, params), [0.1, 0.1], 6000) : null), [map, params, frame]);
  useEffect(() => {
    if (!frame) return setPicture(null);
    const density = new Density(map, params, frame, 900, 640);
    let timer: ReturnType<typeof setTimeout>;
    const slice = () => {
      density.run(Math.min(SLICE, total - density.done));
      if (density.done >= total) setPicture(density.picture());
      else {
        // A first look after the first slice; after that only the finished picture.
        if (density.done === SLICE) setPicture(density.picture());
        timer = setTimeout(slice, 0);
      }
    };
    slice();
    return () => clearTimeout(timer);
  }, [map, params, total, frame]);

  const ref = useCanvas((ctx, w, h) => {
    if (!picture) return;
    const s = Math.min(w / picture.width, h / picture.height);
    ctx.drawImage(picture, (w - s * picture.width) / 2, (h - s * picture.height) / 2, s * picture.width, s * picture.height);
  }, [picture]);

  const another = () => {
    // Random numbers until an orbit neither runs away nor settles. A few dozen tries are plenty for these two formulas.
    for (let k = 0; k < 200; k++) {
      const next = Object.fromEntries(Object.keys(map.params).map((key) => [key, Math.round((Math.random() * 5 - 2.5) * 100) / 100]));
      if (!boundsOf(map, next, 500)) continue;
      const r = planeExponents((x, y) => map.iterate(x, y, next), [0.1, 0.1], 2000);
      if (r && r[0] > 0.1) return setParams(next);
    }
  };
  const chaotic = !!rates && rates[0] > 0.01;
  const free = map.name === 'Clifford' || map.name === 'De Jong';
  return (
    <div className="overflow-hidden rounded-xl border bg-card text-card-foreground shadow-sm">
      <CanvasBox>
        <canvas ref={ref} className="block h-72 w-full sm:h-[30rem]" role="img" aria-label={`Attractor of the ${map.name} map`} />
      </CanvasBox>
      <DemoControls>
        <OptionGroup aria-label="Map" value={map.name} onValueChange={(name) => pick(ATTRACTORS_2D.find((m) => m.name === name)!)} options={ATTRACTORS_2D.map((m) => ({ value: m.name, label: m.name }))} />
        <div className="space-y-1 text-sm">
          <p>{map.description}</p>
          <p className="font-serif text-muted-foreground">{map.equations.map((e) => <span key={e} className="mr-5 inline-block">{e}</span>)}</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {Object.keys(map.params).map((key) => (
            <LabeledSlider key={`${map.name} ${key}`} label={key} displayValue={params[key].toFixed(2).replace('-', '−')} value={params[key]} min={-3} max={3} step={0.01} onValueChange={(v) => setParams((p) => ({ ...p, [key]: v }))} />
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setParams(map.params)}>Original numbers</ActionButton>
          {free && <ActionButton primary onClick={another}>Find another at random</ActionButton>}
        </div>
        <OptionGroup aria-label="Points" value={total} onValueChange={setTotal} options={TOTALS.map((n) => ({ value: n, label: `${count(n)} points` }))} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={rates ? rates[0].toFixed(3).replace('-', '−') : '—'} label="largest Lyapunov exponent, per step" tone="amber" />
          <DemoStat value={rates ? rates[1].toFixed(3).replace('-', '−') : '—'} label="the other one" />
        </div>
        <DemoCallout>
          {!frame
            ? 'With these numbers the orbit runs off to infinity, and there is no picture. Change them a little, or go back to the original ones.'
            : !chaotic
              ? 'The exponent is not clearly positive, so this orbit settles to a few points or a closed curve. That is an attractor too, but not a strange one.'
              : 'One orbit, one point per step, brighter where it comes back more often. Successive points jump about the picture and yet always land on it. A small change to one number bends the whole shape, and now and then destroys it.'}
        </DemoCallout>
      </DemoControls>
      <DemoShare name="attractors-2d" fields={() => [
        choice('system', map, ATTRACTORS_2D, (m) => pick(m)),
        choice('iterations', total, TOTALS, setTotal),
        ...['a', 'b', 'c', 'd'].map((key) => numeric(key, params[key] ?? 0, -3, 3, (v) => setParams((p) => (key in p ? { ...p, [key]: v } : p)))),
      ]} />
    </div>
  );
}
