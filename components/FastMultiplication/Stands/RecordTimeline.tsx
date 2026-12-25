'use client';

import React, { useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { FLOOR, RECORDS, SIDE_RECORDS, STANDING_TEXT, type OmegaRecord } from '@/lib/fast-multiplication/records';
import { Axes, Board, Caption, Key, PixelSvg, linear } from '../shared/Kit';
import { INK } from '../shared/palette';
import { STANDING_COLOUR, Shown } from '../shared/standing';

type Zoom = 'all' | 'early' | 'laser' | 'recent';
const ZOOMS: Record<Zoom, { label: string; x: [number, number]; y: [number, number]; ticks: number[] }> = {
  all: { label: '1969 to 2026', x: [1967, 2027.5], y: [2, 3], ticks: [2, 2.25, 2.5, 2.75, 3] },
  early: { label: '1969 to 1990', x: [1967, 1992], y: [2.3, 2.85], ticks: [2.3, 2.4, 2.5, 2.6, 2.7, 2.8] },
  laser: { label: '1990 to 2025', x: [1988, 2026], y: [2.371, 2.376], ticks: [2.371, 2.372, 2.373, 2.374, 2.375, 2.376] },
  recent: { label: '2026', x: [2026.55, 2027.0], y: [2.2, 2.4], ticks: [2.2, 2.25, 2.3, 2.35, 2.4] },
};
const ALL: readonly (OmegaRecord & { side?: boolean })[] = [...RECORDS, ...SIDE_RECORDS.map((r) => ({ ...r, side: true }))];
const yearLabel = (t: number, zoom: Zoom) => (zoom === 'recent' ? ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][Math.round((t - 2026.5) * 12)] ?? '' : String(Math.round(t)));

/** Every record upper bound on ω from 1969 to 2026, with its source and standing, at four zoom levels. */
export function RecordTimeline() {
  const [zoom, setZoom] = useState<Zoom>('all');
  const [pick, setPick] = useState(RECORDS.length - 1);
  const z = ZOOMS[zoom];
  const r = ALL[pick];
  const xTicks =
    zoom === 'recent' ? [2026.583, 2026.667, 2026.75, 2026.833, 2026.917] : zoom === 'laser' ? [1990, 2000, 2010, 2020] : zoom === 'early' ? [1970, 1975, 1980, 1985, 1990] : [1970, 1980, 1990, 2000, 2010, 2020];
  const choose = (i: number) => {
    setPick(i);
    const at = ALL[i].at;
    if (at < z.x[0] || at > z.x[1] || ALL[i].omega < z.y[0] || ALL[i].omega > z.y[1]) setZoom(at > 2026.5 ? 'recent' : at >= 1990 ? 'laser' : 'early');
  };
  return (
    <DemoFrame>
      <Board>
        <Caption>The best proved upper bound on ω over time. Each step down is a new record; press a dot for its source. Zoom in to see the steps that are too small to see at full scale.</Caption>
        <PixelSvg height={280} label={`Records on omega, ${z.label}`}>
          {(w, h) => {
            const b = { left: 52, right: w - 14, top: 26, bottom: h - 34 };
            const x = linear(z.x[0], z.x[1], b.left, b.right);
            const y = linear(z.y[0], z.y[1], b.bottom, b.top);
            const clampY = (v: number) => Math.max(b.top, Math.min(b.bottom, y(v)));
            const clampX = (v: number) => Math.max(b.left, Math.min(b.right, x(v)));
            const pts: string[] = [`${clampX(z.x[0])},${clampY(3)}`];
            RECORDS.forEach((rec, i) => {
              pts.push(`${clampX(rec.at)},${clampY(i ? RECORDS[i - 1].omega : 3)}`);
              pts.push(`${clampX(rec.at)},${clampY(rec.omega)}`);
            });
            pts.push(`${clampX(z.x[1])},${clampY(RECORDS[RECORDS.length - 1].omega)}`);
            const floorAt = 2026.9;
            return (
              <>
                <Axes box={b} x={x} y={y} xTicks={xTicks} yTicks={z.ticks} formatX={(t) => yearLabel(t, zoom)} formatY={(v) => (zoom === 'laser' ? v.toFixed(3) : String(v))} xLabel={zoom === 'recent' ? '2026' : 'year'} yLabel="upper bound on ω" />
                <polyline points={pts.join(' ')} fill="none" stroke={INK.axis} strokeWidth={1.5} />
                {z.y[0] <= 2.25 && floorAt <= z.x[1] && (
                  <g>
                    <line x1={clampX(floorAt)} x2={b.right} y1={y(2.25)} y2={y(2.25)} stroke={INK.b} strokeWidth={3} />
                    <text x={clampX(floorAt) - 4} y={y(2.25) + 16} fontSize={10} textAnchor="end" fill={INK.b}>claimed floor</text>
                  </g>
                )}
                {ALL.map((rec, i) => {
                  const inside = rec.at >= z.x[0] && rec.at <= z.x[1] && rec.omega >= z.y[0] && rec.omega <= z.y[1];
                  if (!inside) return null;
                  return (
                    <g key={i} role="button" tabIndex={0} aria-label={`${rec.date}: ${rec.who}, ${rec.shown}`} onClick={() => setPick(i)} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && setPick(i)} style={{ cursor: 'pointer' }}>
                      <circle cx={x(rec.at)} cy={y(rec.omega)} r={14} fill="transparent" />
                      <circle cx={x(rec.at)} cy={y(rec.omega)} r={i === pick ? 7 : 4.5} fill={rec.side ? 'none' : STANDING_COLOUR[rec.standing]} stroke={i === pick ? INK.picked : STANDING_COLOUR[rec.standing]} strokeWidth={i === pick ? 2.5 : 1.5} />
                    </g>
                  );
                })}
              </>
            );
          }}
        </PixelSvg>
        <Key
          items={[
            [STANDING_COLOUR.refereed, 'refereed'],
            [STANDING_COLOUR.thesis, 'PhD thesis'],
            [STANDING_COLOUR.preprint, 'preprint'],
            [STANDING_COLOUR.certificate, 'certificate, not a paper'],
            [STANDING_COLOUR['lean-rechecked'], 'Lean proof, re-checked, not refereed'],
            [INK.b, 'claimed floor, 24 November 2026'],
          ]}
        />
        <section className="space-y-1 rounded p-2 text-xs" style={{ background: INK.panel }} aria-live="polite">
          <p className="text-sm">
            <span className="font-mono" style={{ color: STANDING_COLOUR[r.standing] }}>
              ω ≤ <Shown text={r.shown} />
            </span>{' '}
            · {r.date} · {r.who}
          </p>
          <p style={{ color: INK.dim }}>
            How: {r.how}.{r.over ? ` Over ${r.over}.` : ''} {r.aside ? `${r.aside} ` : ''}
            {STANDING_TEXT[r.standing]}.{' '}
            <a href={r.source} className="underline decoration-dotted hover:decoration-solid" target="_blank" rel="noreferrer">
              Source
            </a>
          </p>
        </section>
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Zoom" value={zoom} onValueChange={setZoom} options={(Object.keys(ZOOMS) as Zoom[]).map((k) => ({ value: k, label: ZOOMS[k].label }))} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => choose(Math.max(0, pick - 1))} disabled={pick === 0}>Earlier record</ActionButton>
          <ActionButton onClick={() => choose(Math.min(ALL.length - 1, pick + 1))} disabled={pick === ALL.length - 1}>Later</ActionButton>
        </div>
        <DemoNote>
          The floor, ω ≥ 9/4, was claimed on {FLOOR.date} with a Lean proof and one outside check ({FLOOR.checkDate}); it is not refereed. Dots sit at each result’s first public appearance, and hollow ones never held the record; the dates shown are those of the published version, where there is one. OpenAI’s three results carry earlier dates on their title pages but became public on 6 October 2026.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
