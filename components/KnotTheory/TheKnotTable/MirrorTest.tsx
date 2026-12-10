'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoStat, ToggleButton } from '@/components/shared/DemoControls';
import { diagramCurves } from '@/lib/knots/curves';
import { substitutePower } from '@/lib/knots/poly';
import type { Vec3 } from '@/lib/knots/project';
import { type ChiralityClass, chirality, chiralityClass } from '@/lib/knots/symmetry';
import { type KnotRecord, diagramOf, knotsTo10, knotsTo12, prettyName } from '@/lib/knots/table';
import { relaxedCurves } from '@/lib/knots/views';
import { cn } from '@/lib/utils';
import { Knot } from '../shared/Knot';
import { KnotViewer3D } from '../shared/KnotViewer3D';
import { formatJones, minus } from '../shared/format';

/**
 * Is a knot the same as its mirror image? Every knot in the table is coloured by what settles the
 * question: KnotInfo lists it as amphicheiral, or the Jones polynomial proves it chiral, or only the
 * signature does, or neither invariant can tell. Click a knot to see it beside its mirror image.
 */

const CLASS: Record<ChiralityClass, { colour: string; label: string }> = {
  amphicheiral: { colour: '#a3e635', label: 'Amphicheiral (KnotInfo)' },
  jones: { colour: '#22d3ee', label: 'Chiral: Jones proves it' },
  'signature-only': { colour: '#fbbf24', label: 'Chiral: only the signature proves it' },
  missed: { colour: '#fb7185', label: 'Chiral: neither invariant can tell' },
};

const SYMMETRY_TEXT: Record<string, string> = {
  reversible: 'invertible (it can be turned to run the other way) but not amphicheiral',
  'fully amphicheiral': 'both amphicheiral and invertible',
  'negative amphicheiral': 'amphicheiral only with the direction reversed, and not invertible',
  'positive amphicheiral': 'amphicheiral keeping the direction, but not invertible',
  chiral: 'neither amphicheiral nor invertible: it has no symmetry of either kind',
};

const mirrorCurves = (cv: Vec3[][]): Vec3[][] => cv.map((c) => c.map(([x, y, z]) => [x, y, -z] as Vec3));

export function MirrorTest() {
  const [all, setAll] = useState<KnotRecord[] | null>(null);
  const [wide, setWide] = useState(false);
  const [name, setName] = useState('3_1');
  const table = wide && all ? all : knotsTo10();
  const infos = useMemo(() => table.filter((k) => k.crossings > 0).map(chirality), [table]);
  const info = infos.find((c) => c.knot.name === name) ?? infos[0];
  const cls = chiralityClass(info);
  const curves = useMemo(() => relaxedCurves(diagramCurves(diagramOf(info.knot)), 300), [info]);
  const mirrored = useMemo(() => mirrorCurves(curves), [curves]);
  const tally = { amphicheiral: 0, jones: 0, 'signature-only': 0, missed: 0 } as Record<ChiralityClass, number>;
  infos.forEach((c) => tally[chiralityClass(c)]++);
  const nonInvertible = infos.filter((c) => !c.invertible);

  const toggleWide = (v: boolean) => {
    setWide(v);
    if (v && !all) knotsTo12().then(setAll);
  };

  return (
    <DemoFrame>
      <div className="grid grid-cols-2 gap-0">
        <div>
          <div className="px-3 pt-2 text-xs text-muted-foreground">
            <Knot name={info.knot.name} />
          </div>
          <KnotViewer3D curves={curves} draggable height={240} ariaLabel={`The knot ${prettyName(info.knot.name)}`} />
        </div>
        <div>
          <div className="px-3 pt-2 text-xs text-muted-foreground">
            Its mirror image, <Knot name={info.knot.name} mirror />
          </div>
          <KnotViewer3D curves={mirrored} draggable height={240} ariaLabel={`The mirror image of ${prettyName(info.knot.name)}`} />
        </div>
      </div>
      <div className="grid gap-2 border-t p-4 text-xs sm:grid-cols-2">
        <div>
          <span className="text-muted-foreground">V(t) = </span>
          <span className="font-mono">{formatJones(info.knot.jones)}</span>
        </div>
        <div>
          <span className="text-muted-foreground">Mirror: V(t⁻¹) = </span>
          <span className="font-mono">{formatJones(substitutePower(info.knot.jones, -1))}</span>
        </div>
        <div>
          <span className="text-muted-foreground">Signature: </span>
          <span className="font-mono">{minus(info.knot.signature)}</span>
          <span className="text-muted-foreground"> (the mirror has {minus(-info.knot.signature)})</span>
        </div>
        <div>
          <span className="text-muted-foreground">KnotInfo symmetry: </span>
          <span className="font-mono text-orange-300">{info.knot.symmetry}</span>
        </div>
      </div>
      <div className="border-t p-4">
        <div className="mb-2 flex flex-wrap gap-x-4 gap-y-1 text-xs">
          {(Object.keys(CLASS) as ChiralityClass[]).map((c) => (
            <span key={c} className="flex items-center gap-1">
              <span className="inline-block h-2.5 w-2.5 rounded-sm" style={{ background: CLASS[c].colour }} />
              {CLASS[c].label}: <span className="font-mono">{tally[c]}</span>
            </span>
          ))}
        </div>
        <div className="flex max-h-48 flex-wrap gap-[3px] overflow-y-auto" role="list" aria-label="Every knot in the table, coloured by chirality">
          {infos.map((c) => (
            <button
              key={c.knot.name}
              type="button"
              role="listitem"
              title={prettyName(c.knot.name)}
              aria-label={`${prettyName(c.knot.name)}: ${CLASS[chiralityClass(c)].label}`}
              onClick={() => setName(c.knot.name)}
              className={cn('h-3.5 w-3.5 rounded-sm', c.knot.name === info.knot.name && 'ring-2 ring-white')}
              style={{ background: CLASS[chiralityClass(c)].colour, opacity: c.knot.name === info.knot.name ? 1 : 0.8 }}
            />
          ))}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 px-4 pb-2 sm:grid-cols-4">
        <DemoStat value={infos.length} label="Knots shown" />
        <DemoStat value={tally.amphicheiral} label="Amphicheiral" tone="emerald" />
        <DemoStat value={infos.length - tally.amphicheiral} label="Chiral" tone="cyan" />
        <DemoStat value={nonInvertible.length} label="Not invertible" tone="amber" />
      </div>
      <DemoControls>
        <ToggleButton pressed={wide} onPressedChange={toggleWide}>
          Include 11 and 12 crossings
        </ToggleButton>
        <DemoCallout>
          {cls === 'amphicheiral' ? (
            <>
              <Knot name={info.knot.name} /> is amphicheiral: the two tubes can be deformed into each other. As it must, its Jones polynomial reads the same with t
              replaced by t⁻¹, and its signature is 0. KnotInfo lists it as {SYMMETRY_TEXT[info.knot.symmetry] ?? info.knot.symmetry}.
            </>
          ) : cls === 'jones' ? (
            <>
              The two Jones polynomials differ, and the Jones polynomial of a mirror image is always V(t⁻¹), so <Knot name={info.knot.name} /> is chiral: no
              deformation turns the left tube into the right. Dehn proved the trefoil chiral in 1914 by much harder means. KnotInfo lists it as{' '}
              {SYMMETRY_TEXT[info.knot.symmetry] ?? info.knot.symmetry}.
            </>
          ) : cls === 'signature-only' ? (
            <>
              The Jones polynomial cannot tell <Knot name={info.knot.name} /> from its mirror image: V(t) and V(t⁻¹) are equal. But its signature is{' '}
              {minus(info.knot.signature)}, and a mirror image has the opposite signature, so the knot is chiral after all.
            </>
          ) : (
            <>
              Neither test works on <Knot name={info.knot.name} />: V(t) = V(t⁻¹) and the signature is 0. Yet KnotInfo lists it as chiral, which takes finer tools to
              prove. Only {tally.missed} of the {infos.length} knots shown slip past both tests.
            </>
          )}
        </DemoCallout>
        <p className="text-xs text-muted-foreground">
          Symmetry types and invariants: KnotInfo (Livingston and Moore). The smallest knot KnotInfo lists as not invertible is <Knot name={nonInvertible[0]?.knot.name ?? '8_17'} />.
        </p>
      </DemoControls>
    </DemoFrame>
  );
}
