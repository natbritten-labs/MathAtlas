import React from 'react';
import { type Diagram, componentCount } from '@/lib/knots/diagram';
import { identify } from '@/lib/knots/identify';
import { Knot } from './Knot';
import { type KnotRecord, knotsTo10, prettyName } from '@/lib/knots/table';

export interface KnotName {
  /** Short name for a stat tile: "3₁", "unknot", "mirror 5₂", "not in the table". */
  short: string;
  /** A sentence-length description for a callout. */
  long: React.ReactNode;
  /** The table record, when exactly one knot matched. */
  record: KnotRecord | null;
  mirror: boolean;
  unknot: boolean;
}

const UNKNOWN: KnotName = { short: '–', long: 'No diagram to read.', record: null, mirror: false, unknot: false };

/**
 * Names a one-component diagram by looking its Jones and Alexander polynomials up in the KnotInfo
 * table to 10 crossings. Matching invariants are evidence rather than proof, and the long form says so.
 */
export function nameDiagram(d: Diagram | null, table: readonly KnotRecord[] = knotsTo10()): KnotName {
  if (!d) return UNKNOWN;
  if (componentCount(d) !== 1) return { ...UNKNOWN, short: 'link', long: 'This picture has more than one component, so it is a link rather than a knot.' };
  if (d.x.length === 0) return { short: 'unknot', long: 'No crossings at all: a plain loop, the unknot.', record: null, mirror: false, unknot: true };
  let id;
  try {
    id = identify(d, table);
  } catch {
    // A projection with strands on top of each other is not a valid diagram.
    return { ...UNKNOWN, long: 'This view has strands lying on top of each other. Turn the knot a little.' };
  }
  if (id.unknotCandidate && id.alexander.length === 1) {
    return {
      short: 'unknot',
      long: 'The Jones and Alexander polynomials are both 1, the values of the unknot. No knot with a 1 for both is known.',
      record: null,
      mirror: false,
      unknot: true,
    };
  }
  if (id.matches.length === 1) {
    const m = id.matches[0];
    const amph = m.knot.symmetry.includes('amphicheiral');
    return {
      short: (m.mirror && !amph ? 'mirror ' : '') + prettyName(m.knot.name),
      long: (
        <>
          Its invariants match {m.mirror && !amph ? 'the mirror image of ' : ''}
          <Knot name={m.knot.name} /> in the KnotInfo table, and no other knot there.
        </>
      ),
      record: m.knot,
      mirror: m.mirror && !amph,
      unknot: false,
    };
  }
  if (id.matches.length > 1) {
    const names = id.matches.map((m, i) => (
      <React.Fragment key={m.knot.name}>
        {i ? ' or ' : ''}
        <Knot name={m.knot.name} mirror={m.mirror && !m.knot.symmetry.includes('amphicheiral')} />
      </React.Fragment>
    ));
    return { short: id.matches.map((m) => prettyName(m.knot.name)).join(' / '), long: <>Its invariants match {names}.</>, record: null, mirror: false, unknot: false };
  }
  return {
    short: 'not in the table',
    long: 'Its invariants match no prime knot up to 10 crossings, so it is a bigger knot or a composite one.',
    record: null,
    mirror: false,
    unknot: false,
  };
}
