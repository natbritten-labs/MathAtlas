'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { makeRng } from '@/lib/qft/numerics';
import { makeRingField, ringEnergy, ringFlux, ringSpectrum, transformRing } from '@/lib/yang-mills/gauge-graph';
import { arrowHead, Stage } from '../shared/Chart';
import { C } from '../shared/palette';

const N = 12;

/** A charged field on a ring of sites: turn its phase anywhere and see which numbers change. */
export function WhatSurvives() {
  const [flux, setFlux] = useState(1);
  const [alpha, setAlpha] = useState<number[]>(() => new Array(N).fill(0));
  const [site, setSite] = useState(0);
  const original = useMemo(() => makeRingField(N, flux), [flux]);
  const field = useMemo(() => transformRing(original, alpha), [original, alpha]);
  const levels = useMemo(() => ringSpectrum(field), [field]);
  const naive = ringEnergy(field, false);
  const naive0 = ringEnergy(original, false);
  const covariant = ringEnergy(field, true);
  const turned = alpha.some((a) => a !== 0);
  const uniform = turned && alpha.every((a) => Math.abs(a - alpha[0]) < 1e-9);

  return (
    <DemoFrame>
      <Stage height={(w) => Math.min(350, w * 0.95)} label="Twelve sites on a ring, each with an arrow for its phase, joined by links with their own angles">
        {(w, h) => {
          const R = Math.min(w, h) / 2 - 48;
          const at = (i: number, r: number) => {
            const a = (2 * Math.PI * i) / N - Math.PI / 2;
            return [w / 2 + r * Math.cos(a), h / 2 + r * Math.sin(a)] as const;
          };
          return (
            <>
              {Array.from({ length: N }, (_, i) => {
                const [x1, y1] = at(i, R);
                const [x2, y2] = at(i + 1, R);
                const [lx, ly] = at(i + 0.5, R - 20);
                return (
                  <g key={`l${i}`}>
                    <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={C.gauge} strokeWidth={2.5} opacity={0.6} />
                    <circle cx={lx} cy={ly} r={9} fill="none" stroke={C.gauge} opacity={0.5} />
                    <line x1={lx} y1={ly} x2={lx + 9 * Math.cos(field.link[i])} y2={ly - 9 * Math.sin(field.link[i])} stroke={C.gauge} strokeWidth={2} />
                  </g>
                );
              })}
              {Array.from({ length: N }, (_, i) => {
                const [x, y] = at(i, R);
                const a = Math.atan2(field.im[i], field.re[i]);
                const len = 18 * Math.hypot(field.re[i], field.im[i]);
                const tx = x + len * Math.cos(a);
                const ty = y - len * Math.sin(a);
                return (
                  <g key={i}>
                    <circle cx={x} cy={y} r={i === site ? 8 : 5} fill={i === site ? C.text : '#1e293b'} stroke={C.matter} />
                    <line x1={x} y1={y} x2={tx} y2={ty} stroke={C.matter} strokeWidth={2.4} />
                    <path d={arrowHead(tx, ty, -a, 8)} fill={C.matter} />
                  </g>
                );
              })}
            </>
          );
        }}
      </Stage>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Site to turn" value={site + 1} min={1} max={N} onValueChange={(v) => setSite(v - 1)} />
          <LabeledSlider
            label="Turn its phase by"
            value={Math.round((alpha[site] * 180) / Math.PI)}
            displayValue={`${Math.round((alpha[site] * 180) / Math.PI)}°`}
            min={-180}
            max={180}
            step={5}
            tone="blue"
            onValueChange={(v) => setAlpha((a) => a.map((x, i) => (i === site ? (v * Math.PI) / 180 : x)))}
          />
        </div>
        <LabeledSlider label="Flux through the ring" value={flux} displayValue={flux.toFixed(2)} min={-3.1} max={3.1} step={0.05} onValueChange={setFlux} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setAlpha(new Array(N).fill(Math.PI / 3))}>Turn every site by 60°</ActionButton>
          <ActionButton
            primary
            onClick={() =>
              setAlpha((a) => {
                const rng = makeRng(1 + Math.round(1000 * Math.abs(a[0] + a[5])));
                return a.map(() => ((Math.round(72 * rng.uniform()) * 5 - 180) * Math.PI) / 180);
              })
            }
          >
            Turn every site at random
          </ActionButton>
          <ActionButton onClick={() => setAlpha(new Array(N).fill(0))}>Undo</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <DemoStat value={naive.toFixed(3)} label="Σ|ψ(x+1) − ψ(x)|², ignoring links" tone="rose" />
          <DemoStat value={covariant.toFixed(3)} label="Σ|U ψ(x+1) − ψ(x)|², using links" tone="emerald" />
          <DemoStat value={ringFlux(field).toFixed(3)} label="total angle round the ring" tone="emerald" />
          <DemoStat value={levels[0].toFixed(4)} label="lowest energy level" tone="emerald" />
        </div>
        <DemoCallout>
          {!turned ? (
            <><strong>Turn a phase.</strong> The blue arrows are the field. The small orange dials are the links, which say how to compare one site’s arrow with the next.</>
          ) : uniform ? (
            <><strong>A global change.</strong> Every arrow turned by the same angle, no link had to move, and all four numbers stayed put. Even the naive one survives this.</>
          ) : (
            <><strong>A local change.</strong> The naive difference went from {naive0.toFixed(3)} to {naive.toFixed(3)}, so it measures your conventions. The three green numbers use the links, which turned to compensate, and they did not change.</>
          )}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
