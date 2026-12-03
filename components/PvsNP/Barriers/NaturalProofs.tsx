'use client';

import React, { useMemo, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
} from '@/components/shared/DemoControls';
import { mulberry32 } from '@/lib/complexity/cnf';
import {
  TABLE_PROPERTIES,
  TOY_KEY_COUNT,
  drawFromUrn,
  thresholdAdvantage,
  toyCircuitBound,
  toyPrf,
  toyPrfCircuit,
  type PropertyId,
  type Urn,
} from '@/lib/pnp/barriers';
import type { Rows } from '@/lib/pnp/lower-bounds';
import { INK, label, useCanvas, useChunkedLoop } from '../shared/canvas';
import { count } from './shared';

/**
 * Razborov and Rudich's observation, measured. Three urns of functions of 8
 * inputs: uniformly random, random small formulas, and a toy keyed family
 * built to look random. A property of truth tables that separates "random"
 * from "has a small circuit" is a distinguisher, and the reader hunts for one
 * that tells the toy family from the truly random functions.
 */

const INPUTS = 8;
const SAMPLES = 300;
const VIOLET = '#a78bfa';

const URNS: Array<{ id: Urn; name: string; colour: string }> = [
  { id: 'random', name: 'Truly random', colour: INK.hard },
  { id: 'formula', name: 'Random small formulas', colour: INK.easy },
  { id: 'toy', name: 'Toy pseudorandom family', colour: VIOLET },
];

type Sample = Record<Urn, Record<PropertyId, number[]>>;

interface Work {
  rng: () => number;
  drawn: number;
  sample: Sample;
  specimens: Record<Urn, Rows>;
  toyGates: number;
}

function startWork(seed: number, leaves: number): Work {
  const empty = () => Object.fromEntries(TABLE_PROPERTIES.map((p) => [p.id, [] as number[]])) as Record<PropertyId, number[]>;
  // One specimen per urn for the bitmaps; the toy one keeps its key so that its circuit can be counted.
  const rng = mulberry32(seed * 7919 + 1);
  const key = Math.floor(rng() * TOY_KEY_COUNT);
  return {
    rng: mulberry32(seed),
    drawn: 0,
    sample: { random: empty(), formula: empty(), toy: empty() },
    specimens: {
      random: drawFromUrn('random', INPUTS, leaves, rng),
      formula: drawFromUrn('formula', INPUTS, leaves, rng),
      toy: toyPrf(key, INPUTS),
    },
    toyGates: toyPrfCircuit(key, INPUTS).gates.length,
  };
}

const fmt = (value: number) => value.toFixed(2);

export function NaturalProofs() {
  const [seed, setSeed] = useState(1);
  const [leaves, setLeaves] = useState(16);
  const [propertyId, setPropertyId] = useState<PropertyId>('sensitivity');
  const [tried, setTried] = useState<PropertyId[]>(['sensitivity']);
  const [drawn, setDrawn] = useState(0);
  const [running, setRunning] = useState(true);

  const work = useMemo(() => startWork(seed, leaves), [seed, leaves]);
  useChunkedLoop(
    (budgetMs) => {
      const started = performance.now();
      while (work.drawn < SAMPLES && performance.now() - started < budgetMs) {
        for (const urn of URNS) {
          const rows = drawFromUrn(urn.id, INPUTS, leaves, work.rng);
          for (const property of TABLE_PROPERTIES) work.sample[urn.id][property.id].push(property.compute(rows));
        }
        work.drawn++;
      }
      setDrawn(work.drawn);
      return work.drawn < SAMPLES;
    },
    running,
    { budgetMs: 8, onDone: () => setRunning(false) },
  );

  const restart = (nextSeed: number, nextLeaves: number) => {
    setSeed(nextSeed);
    setLeaves(nextLeaves);
    setDrawn(0);
    setRunning(true);
  };
  const choose = (id: PropertyId) => {
    setPropertyId(id);
    if (!tried.includes(id)) setTried([...tried, id]);
  };

  const property = TABLE_PROPERTIES.find((p) => p.id === propertyId)!;
  const done = drawn >= SAMPLES;
  const advantage = (a: Urn, b: Urn, id: PropertyId) => thresholdAdvantage(work.sample[a][id], work.sample[b][id]);
  const vsFormula = advantage('random', 'formula', propertyId);
  const vsToy = advantage('random', 'toy', propertyId);
  const toyVsFormula = advantage('toy', 'formula', propertyId);

  const canvasRef = useCanvas(
    (ctx, width, height) => {
      const cell = width < 460 ? 3 : 4;
      const bitmap = cell * 16;
      const left = bitmap + 26;
      const right = 12;
      const top = 8;
      const bottom = 40;
      const rowHeight = (height - top - bottom) / URNS.length;
      const plotWidth = width - left - right;

      // A shared horizontal scale across the three urns.
      let lo = Infinity;
      let hi = -Infinity;
      for (const urn of URNS) {
        for (const v of work.sample[urn.id][propertyId]) {
          lo = Math.min(lo, v);
          hi = Math.max(hi, v);
        }
      }
      if (!(hi > lo)) {
        lo = 0;
        hi = property.max(INPUTS);
      }
      let bins: number;
      if (property.integer) {
        lo = Math.floor(lo) - 0.5;
        hi = Math.ceil(hi) + 0.5;
        bins = Math.round(hi - lo);
      } else {
        const pad = (hi - lo) * 0.04;
        lo = Math.max(0, lo - pad);
        hi += pad;
        bins = width < 460 ? 28 : 44;
      }
      const x = (v: number) => left + ((v - lo) / (hi - lo)) * plotWidth;
      const binWidth = plotWidth / bins;

      URNS.forEach((urn, row) => {
        const y0 = top + row * rowHeight;
        const base = y0 + rowHeight - 10;
        const barMax = rowHeight - 34;

        // The specimen's truth table as a 16 × 16 bitmap.
        const rows = work.specimens[urn.id];
        const by = y0 + (rowHeight - bitmap) / 2;
        ctx.fillStyle = INK.panel;
        ctx.fillRect(10, by, bitmap, bitmap);
        ctx.fillStyle = urn.colour;
        for (let i = 0; i < rows.length; i++) {
          if (rows[i]) ctx.fillRect(10 + (i % 16) * cell, by + Math.floor(i / 16) * cell, cell - 0.5, cell - 0.5);
        }

        const values = work.sample[urn.id][propertyId];
        const counts = new Array<number>(bins).fill(0);
        for (const v of values) counts[Math.max(0, Math.min(bins - 1, Math.floor(((v - lo) / (hi - lo)) * bins)))]++;
        const peak = Math.max(1, ...counts);
        ctx.strokeStyle = INK.axis;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(left, base + 0.5);
        ctx.lineTo(left + plotWidth, base + 0.5);
        ctx.stroke();
        ctx.fillStyle = urn.colour;
        counts.forEach((c, b) => {
          if (!c) return;
          const h = Math.max(1.5, (c / peak) * barMax);
          const inset = Math.min(1, binWidth * 0.1);
          ctx.fillRect(left + b * binWidth + inset, base - h, Math.max(1, binWidth - 2 * inset), h);
        });
        label(ctx, `${urn.name}: ${values.length} functions`, left + 2, y0 + 10, urn.colour);
      });

      // Ticks along the bottom.
      const axisY = top + URNS.length * rowHeight;
      const ticks = property.integer ? Math.round(hi - lo) : 5;
      for (let t = 0; t < (property.integer ? ticks : ticks + 1); t++) {
        const v = property.integer ? Math.round(lo + 0.5) + t : lo + ((hi - lo) * t) / ticks;
        label(ctx, property.integer ? String(v) : v.toFixed(2), x(v), axisY + 6, INK.muted, 'center');
      }
      label(ctx, property.axis, left + plotWidth / 2, axisY + 24, INK.dim, 'center');
    },
    [work, drawn, propertyId, property],
  );

  return (
    <DemoFrame>
      <div style={{ background: INK.background }}>
        <canvas
          ref={canvasRef}
          className="block w-full"
          style={{ height: 420 }}
          role="img"
          aria-label={`Three histograms of the property “${property.name}” for ${drawn} functions from each urn. Best-threshold advantage: random against small formulas ${fmt(vsFormula)}, random against the toy family ${fmt(vsToy)}.`}
        />
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Property of the truth table"
          options={TABLE_PROPERTIES.map((p) => ({ value: p.id, label: p.name }))}
          value={propertyId}
          onValueChange={choose}
        />
        <p className="text-sm text-foreground">{property.description}</p>
        <div className="flex flex-wrap items-end gap-x-4 gap-y-3">
          <LabeledSlider
            className="min-w-[14rem] flex-1"
            label="Size of the random formulas"
            value={leaves}
            min={8}
            max={64}
            step={8}
            onValueChange={(next) => restart(seed, next)}
            displayValue={`${leaves} leaves, ${leaves - 1} gates`}
          />
          <ActionButton onClick={() => restart(seed + 1, leaves)} primary>
            New sample
          </ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={fmt(vsFormula)} label="advantage: random against small formulas" tone="cyan" />
          <DemoStat value={fmt(vsToy)} label="advantage: random against the toy family" tone="purple" />
          <DemoStat value={fmt(toyVsFormula)} label="advantage: toy family against small formulas" />
        </div>
        <DemoCallout tone={done && vsToy >= 0.9 ? 'emerald' : 'indigo'}>
          {!done ? (
            <>
              Sampling: {drawn} of {SAMPLES} functions drawn from each urn so far.
            </>
          ) : vsToy >= 0.9 ? (
            <>
              Cracked. One threshold on “{property.name}” tells the toy family from random functions with advantage{' '}
              {fmt(vsToy)}. The toy mixes its state with XORs alone, so every function in it is a polynomial of degree
              at most 4, while a random function almost always needs degree 7 or 8. That is the honest lesson: a toy
              is breakable. A secure pseudorandom family is, by definition, one that no efficient test like this can
              break.
            </>
          ) : vsFormula >= 0.8 ? (
            <>
              “{property.name}” separates random functions from small formulas with advantage {fmt(vsFormula)}: a
              property like this is the raw material of a lower-bound proof. Against the toy family it manages only{' '}
              {fmt(vsToy)}: the violet histogram sits almost on top of the rose one, although every violet function
              has a small circuit. Try the other properties.
            </>
          ) : (
            <>
              With formulas of {leaves} leaves, “{property.name}” reaches advantage {fmt(vsFormula)} against small
              formulas and {fmt(vsToy)} against the toy family. Try another property, or smaller formulas.
            </>
          )}
        </DemoCallout>
        <div className="overflow-x-auto rounded-md border">
          <table className="w-full min-w-[26rem] text-left text-xs">
            <thead className="text-muted-foreground">
              <tr className="border-b">
                <th className="px-2 py-1.5 font-medium">Properties you have tried</th>
                <th className="px-2 py-1.5 font-medium">Random against small formulas</th>
                <th className="px-2 py-1.5 font-medium">Random against the toy family</th>
              </tr>
            </thead>
            <tbody>
              {TABLE_PROPERTIES.filter((p) => tried.includes(p.id)).map((p) => (
                <tr key={p.id} className="border-b last:border-b-0">
                  <td className="px-2 py-1.5 font-medium text-foreground">{p.name}</td>
                  <td className="px-2 py-1.5 font-mono tabular-nums">{fmt(advantage('random', 'formula', p.id))}</td>
                  <td className="px-2 py-1.5 font-mono tabular-nums">{fmt(advantage('random', 'toy', p.id))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <DemoNote>
          Every function has {INPUTS} inputs, so its truth table has {2 ** INPUTS} bits; each square on the left is
          one such table, drawn 16 by 16. Rose: every bit a fair coin. Sky: a random tree of AND and OR gates over
          the inputs. Violet: a toy family with a hidden 32-bit key, computed by a tree walk that mixes the key with
          the input bits; the specimen shown is computed by a circuit of {count(work.toyGates)} XOR, AND and NOT
          gates, and no member of the family needs more than {count(toyCircuitBound(INPUTS))}. The toy is{' '}
          <strong>not</strong> cryptographically secure. The advantage is the largest gap, over all thresholds,
          between the shares of two urns falling below the threshold: 0 means no threshold helps, 1 means one
          threshold separates them perfectly. With {SAMPLES} functions per urn, values below about 0.15 are sampling
          noise. These are measurements on functions of {INPUTS} inputs, not statements about large n.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
