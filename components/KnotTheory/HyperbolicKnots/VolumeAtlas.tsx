'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { diagramCurves } from '@/lib/knots/curves';
import { format, substitutePower } from '@/lib/knots/poly';
import { type KnotRecord, diagramOf, knotsTo10, knotsTo12, prettyName } from '@/lib/knots/table';
import { KnotViewer3D } from '../shared/KnotViewer3D';
import { INK } from '../shared/palette';
import { Knot } from '../shared/Knot';

/**
 * Every knot in the table plotted by crossing number and hyperbolic volume (KnotInfo's values).
 * Click a knot to see it and the knots that share its volume; the panel counts, over the whole
 * table, how many knots each invariant pins down on its own.
 */

type Invariant = 'volume' | 'jones' | 'alexander';
const KEY: Record<Invariant, (k: KnotRecord) => string> = {
  volume: (k) => k.volume.toFixed(8),
  // The Jones polynomial up to mirror image (t ↔ 1/t), since the table lists one of each pair.
  jones: (k) => {
    const a = format(k.jones);
    const b = format(substitutePower(k.jones, -1));
    return a < b ? a : b;
  },
  alexander: (k) => k.alexander.join(','),
};
const LABEL: Record<Invariant, string> = { volume: 'Volume', jones: 'Jones polynomial', alexander: 'Alexander polynomial' };

const W = 360;
const H = 220;
const PAD = { l: 34, r: 8, t: 10, b: 26 };

export function VolumeAtlas() {
  const [table, setTable] = useState<KnotRecord[]>(() => knotsTo10());
  const [picked, setPicked] = useState('5_2');
  const [by, setBy] = useState<Invariant>('volume');

  useEffect(() => {
    let live = true;
    knotsTo12().then((t) => live && setTable(t));
    return () => {
      live = false;
    };
  }, []);

  const knots = useMemo(() => table.filter((k) => k.crossings > 0), [table]);
  const maxV = useMemo(() => Math.ceil(Math.max(...knots.map((k) => k.volume)) / 5) * 5, [knots]);
  const maxC = Math.max(...knots.map((k) => k.crossings));
  const x = (c: number, jitter: number) => PAD.l + ((c - 2.5 + 0.8 * jitter) / (maxC - 2)) * (W - PAD.l - PAD.r);
  const y = (v: number) => H - PAD.b - (v / maxV) * (H - PAD.t - PAD.b);

  const classes = useMemo(() => {
    const m = new Map<string, KnotRecord[]>();
    for (const k of knots) {
      const s = KEY[by](k);
      if (!m.has(s)) m.set(s, []);
      m.get(s)!.push(k);
    }
    return m;
  }, [knots, by]);
  const unique = useMemo(() => [...classes.values()].filter((g) => g.length === 1).length, [classes]);
  const record = knots.find((k) => k.name === picked) ?? knots[0];
  const twins = (classes.get(KEY[by](record)) ?? []).filter((k) => k.name !== record.name);
  const twinSet = new Set(twins.map((k) => k.name));
  const curves = useMemo(() => diagramCurves(diagramOf(record)), [record]);
  const jitter = (name: string) => {
    let h = 0;
    for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) % 1000;
    return h / 1000 - 0.5;
  };

  return (
    <DemoFrame>
      <div className="grid gap-0 md:grid-cols-[3fr_2fr]">
        <div className="p-3">
          <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Hyperbolic volume of each knot in the table against its crossing number">
            {[0, maxV / 2, maxV].map((v) => (
              <g key={v}>
                <line x1={PAD.l} x2={W - PAD.r} y1={y(v)} y2={y(v)} stroke={INK.grid} />
                <text x={PAD.l - 4} y={y(v) + 3} fontSize={9} fill={INK.dim} textAnchor="end">
                  {v}
                </text>
              </g>
            ))}
            {Array.from({ length: maxC - 2 }, (_, i) => i + 3).map((c) => (
              <text key={c} x={x(c, 0)} y={H - 10} fontSize={9} fill={INK.dim} textAnchor="middle">
                {c}
              </text>
            ))}
            <text x={W - PAD.r} y={H - 1} fontSize={9} fill={INK.dim} textAnchor="end">
              crossings
            </text>
            <text x={PAD.l + 4} y={PAD.t + 6} fontSize={9} fill={INK.dim}>
              volume
            </text>
            {knots.map((k) => {
              const sel = k.name === record.name;
              const twin = twinSet.has(k.name);
              if (sel || twin) return null;
              return (
                <circle
                  key={k.name}
                  cx={x(k.crossings, jitter(k.name))}
                  cy={y(k.volume)}
                  r={k.volume === 0 ? 2.6 : 1.5}
                  fill={k.volume === 0 ? '#fbbf24' : INK.data}
                  opacity={k.volume === 0 ? 0.95 : 0.5}
                  onClick={() => setPicked(k.name)}
                  style={{ cursor: 'pointer' }}
                >
                  <title>{`${prettyName(k.name)}: ${k.volume.toFixed(4)}`}</title>
                </circle>
              );
            })}
            {[...twins, record].map((k) => (
              <circle
                key={k.name}
                cx={x(k.crossings, jitter(k.name))}
                cy={y(k.volume)}
                r={k.name === record.name ? 5 : 4}
                fill={k.name === record.name ? INK.knot : INK.highlight}
                stroke="#0a0a1a"
                strokeWidth={1.2}
                onClick={() => setPicked(k.name)}
                style={{ cursor: 'pointer' }}
              />
            ))}
          </svg>
          <div className="mt-1 flex flex-wrap gap-x-4 text-[11px] text-muted-foreground">
            <span>
              <span style={{ color: INK.data }}>●</span> hyperbolic knot
            </span>
            <span>
              <span style={{ color: '#fbbf24' }}>●</span> torus knot (volume 0)
            </span>
            <span>
              <span style={{ color: INK.highlight }}>●</span> same {LABEL[by].toLowerCase()} as the chosen knot
            </span>
          </div>
        </div>
        <div>
          <KnotViewer3D curves={curves} relax draggable height={230} ariaLabel={`The knot ${prettyName(record.name)}`} />
          <div className="grid grid-cols-2 gap-3 p-3">
            <DemoStat value={prettyName(record.name)} label="Chosen knot" tone="cyan" />
            <DemoStat value={record.volume.toFixed(6)} label="Volume (KnotInfo)" tone="orange" />
          </div>
        </div>
      </div>
      <div className="grid grid-cols-3 gap-3 px-4 pb-3">
        <DemoStat value={knots.length} label="Knots in the table" />
        <DemoStat value={unique} label={`Pinned down by ${LABEL[by].toLowerCase()} alone`} tone="emerald" />
        <DemoStat value={twins.length} label="Others sharing the chosen knot’s value" tone="amber" />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Compare by</span>
          <OptionGroup aria-label="Invariant" options={(['volume', 'jones', 'alexander'] as Invariant[]).map((v) => ({ value: v, label: LABEL[v] }))} value={by} onValueChange={setBy} />
        </div>
        <DemoCallout>
          {record.volume === 0 ? (
            <>
              <Knot name={record.name} /> is a torus knot, with no hyperbolic structure; KnotInfo records its volume as 0, along with the other torus knots in the
              table.
            </>
          ) : twins.length === 0 ? (
            <>
              No other knot in the table has the same {LABEL[by].toLowerCase()} as <Knot name={record.name} />. Over the whole table, {LABEL[by].toLowerCase()} alone
              pins down {unique} of the {knots.length} knots.{' '}
              {by !== 'volume' ? 'Compare that with volume.' : 'Click other points, or compare with the polynomials.'}
            </>
          ) : (
            <>
              <Knot name={record.name} /> shares its {LABEL[by].toLowerCase()} with{' '}
              {twins.slice(0, 6).map((k, i) => (
                <React.Fragment key={k.name}>
                  {i ? ', ' : ''}
                  <Knot name={k.name} />
                </React.Fragment>
              ))}
              {twins.length > 6 ? ` and ${twins.length - 6} more` : ''}.{' '}
              {by === 'volume'
                ? 'Different knots can have complements of the same volume: mutants always do, and some unrelated pairs do too.'
                : twins.some((k) => KEY.volume(k) !== KEY.volume(record))
                  ? `Volume tells ${twins.length === 1 ? 'these' : 'some of these'} apart; switch to Volume to see.`
                  : `Volume cannot tell ${twins.length === 1 ? 'these' : 'them'} apart either: their complements have the same volume.`}{' '}
              Over the table, {LABEL[by].toLowerCase()} alone pins down {unique} of the {knots.length} knots.
            </>
          )}
        </DemoCallout>
        <DemoNote>
          Volumes, polynomials and the table: KnotInfo (Livingston and Moore). Volumes are compared to eight decimal places; the Jones polynomial is compared up to
          mirror image, as the table lists one knot of each mirror pair.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
