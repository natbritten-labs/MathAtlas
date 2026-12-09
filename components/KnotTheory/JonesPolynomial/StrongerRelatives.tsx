'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { conwayFromAlexander } from '@/lib/knots/alexander';
import { jones } from '@/lib/knots/bracket';
import { conwayPolynomial, formatConwayZ } from '@/lib/knots/conway';
import { homfly } from '@/lib/knots/homfly';
import { drawDiagram } from '@/lib/knots/layout';
import { equals, format2 } from '@/lib/knots/poly';
import { homflyToConway, homflyToJones } from '@/lib/knots/specialise';
import { type KnotRecord, diagramOf, findKnot, knotsTo10, prettyName } from '@/lib/knots/table';
import { DiagramView } from '../shared/DiagramView';
import { Knot } from '../shared/Knot';
import { formatJones } from '../shared/format';

/**
 * HOMFLY-PT, computed live, contains both the Jones and the Conway polynomial. Which knots in the
 * table share each invariant shows how much more each one sees.
 */

const OPTIONS = ['3_1', '8_16', '10_156', '10_71', '10_104', '10_43', '10_91'] as const;
type Option = (typeof OPTIONS)[number];

const keyV = (k: KnotRecord) => `${k.jones.low}:${k.jones.c.join()}`;

function Names({ list }: { list: KnotRecord[] }) {
  if (!list.length) return <span className="text-muted-foreground">none</span>;
  return (
    <>
      {list.map((k, i) => (
        <React.Fragment key={k.name}>
          {i ? ', ' : ''}
          <Knot name={k.name} />
        </React.Fragment>
      ))}
    </>
  );
}

export function StrongerRelatives() {
  const [option, setOption] = useState<Option>('10_71');
  const record = findKnot(option)!;
  const d = useMemo(() => diagramOf(record), [record]);
  const drawing = useMemo(() => drawDiagram(d), [d]);
  const P = useMemo(() => homfly(d), [d]);
  const V = useMemo(() => jones(d), [d]);
  const conway = useMemo(() => conwayPolynomial(d), [d]);
  const VfromP = homflyToJones(P);
  const CfromP = homflyToConway(P);
  const table = knotsTo10().slice(1);
  const others = table.filter((k) => k.name !== option);
  const sameA = others.filter((k) => k.alexander.join() === record.alexander.join());
  const sameV = others.filter((k) => keyV(k) === keyV(record));
  const sameP = others.filter((k) => k.homfly === record.homfly);
  const distinct = useMemo(
    () => ({
      A: new Set(table.map((k) => k.alexander.join())).size,
      V: new Set(table.map(keyV)).size,
      P: new Set(table.map((k) => k.homfly)).size,
    }),
    [table],
  );
  const okV = equals(VfromP, V);
  const okC = CfromP.join() === conway.join() && conway.join() === conwayFromAlexander(record.alexander).join();

  return (
    <DemoFrame>
      <div className="grid gap-0 md:grid-cols-[18rem_1fr]">
        <div className="p-2">
          <DiagramView drawing={drawing} height={250} ariaLabel={`Diagram of ${prettyName(option)}`} />
        </div>
        <div className="space-y-3 p-4">
          <div>
            <div className="break-words font-mono text-sm font-bold tabular-nums text-violet-300">P(v, z) = {format2(P, ['v', 'z'])}</div>
            <div className="text-[10px] text-muted-foreground">HOMFLY-PT, computed live from the PD code by the skein relation</div>
          </div>
          <div>
            <div className="break-words font-mono text-sm tabular-nums">P(t, t<sup>½</sup> − t<sup>−½</sup>) = {formatJones(VfromP)} {okV ? '✓' : ''}</div>
            <div className="text-[10px] text-muted-foreground">Set v = t and z = t<sup>½</sup> − t<sup>−½</sup>: the Jones polynomial V(t)</div>
          </div>
          <div>
            <div className="break-words font-mono text-sm tabular-nums">P(1, z) = {formatConwayZ(CfromP)} {okC ? '✓' : ''}</div>
            <div className="text-[10px] text-muted-foreground">Set v = 1: the Conway polynomial ∇(z), Alexander&rsquo;s in disguise</div>
          </div>
        </div>
      </div>
      <div className="grid gap-3 px-4 pb-3 text-sm sm:grid-cols-3">
        <div>
          <div className="text-[10px] text-muted-foreground">Other knots to 10 crossings with the same Δ(t)</div>
          <div><Names list={sameA} /></div>
        </div>
        <div>
          <div className="text-[10px] text-muted-foreground">… with the same V(t)</div>
          <div><Names list={sameV} /></div>
        </div>
        <div>
          <div className="text-[10px] text-muted-foreground">… with the same HOMFLY-PT</div>
          <div><Names list={sameP} /></div>
        </div>
      </div>
      <div className="grid grid-cols-3 gap-3 px-4 pb-3">
        <DemoStat value={distinct.A} label={`Different Δ(t) among ${table.length} knots`} tone="orange" />
        <DemoStat value={distinct.V} label="Different V(t)" tone="orange" />
        <DemoStat value={distinct.P} label="Different HOMFLY-PT" tone="orange" />
      </div>
      <DemoControls>
        <OptionGroup aria-label="Knot" options={OPTIONS.map((o) => ({ value: o, label: <Knot name={o} /> }))} value={option} onValueChange={setOption} />
        <DemoCallout>
          {sameV.length === 0 ? (
            <>
              No other knot up to 10 crossings shares the Jones polynomial of <Knot name={option} />
              {sameA.length ? <>, although {sameA.length === 1 ? 'one shares' : `${sameA.length} share`} its Alexander polynomial</> : ''}. HOMFLY-PT
              contains both: substituting for v and z gives each of them back, as the ticks confirm.
            </>
          ) : sameP.length === 0 ? (
            <>
              <Knot name={option} /> and <Names list={sameV} /> have the same Jones polynomial, but HOMFLY-PT tells them apart. It is the stronger invariant: it
              determines V(t) and ∇(z), and sometimes sees more.
            </>
          ) : (
            <>
              <Knot name={option} /> and <Names list={sameP} /> agree even on HOMFLY-PT, so none of these polynomials can tell them apart. They are different
              knots all the same (KnotInfo separates them with other invariants, such as hyperbolic volume).
            </>
          )}
        </DemoCallout>
        <p className="text-xs text-muted-foreground">
          Table values: KnotInfo (Livingston and Moore), compared exactly as listed, so a knot and the mirror image of another count as different values.
        </p>
      </DemoControls>
    </DemoFrame>
  );
}
