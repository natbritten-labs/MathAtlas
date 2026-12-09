'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { conwayPolynomial, formatConwayZ } from '@/lib/knots/conway';
import { type Diagram, componentCount, switchCrossings } from '@/lib/knots/diagram';
import { drawDiagram } from '@/lib/knots/layout';
import { smooth } from '@/lib/knots/moves';
import { diagramOf, findKnot, prettyName } from '@/lib/knots/table';
import { DiagramView } from '../shared/DiagramView';
import { Knot } from '../shared/Knot';
import { nameDiagram } from '../shared/naming';
import { INK } from '../shared/palette';

/**
 * Conway's skein relation, checked live at any crossing: the diagram with that crossing positive
 * (L<sub>+</sub>), negative (L<sub>−</sub>) and smoothed (L<sub>0</sub>), their Conway polynomials, and ∇(L<sub>+</sub>) − ∇(L<sub>−</sub>) = z∇(L<sub>0</sub>).
 */

const KNOTS = ['3_1', '4_1', '5_1', '5_2', '6_1', '6_3', '7_2'] as const;

function sub(a: readonly number[], b: readonly number[]) {
  const out = Array.from({ length: Math.max(a.length, b.length) }, (_, i) => (a[i] ?? 0) - (b[i] ?? 0));
  while (out.length > 1 && out[out.length - 1] === 0) out.pop();
  return out;
}

function Panel({ title, label, d, highlight, tone }: { title: React.ReactNode; label: string; d: Diagram; highlight: number | null; tone: string }) {
  const drawing = useMemo(() => drawDiagram(d), [d]);
  const z = useMemo(() => conwayPolynomial(d), [d]);
  const comps = componentCount(d);
  const named = useMemo(() => (comps === 1 ? nameDiagram(d) : null), [d, comps]);
  const name = named ? named.short : `${comps}-component link`;
  return (
    <div className="rounded-lg border border-border/60 p-2">
      <div className="text-xs font-semibold" style={{ color: tone }}>
        {title}
      </div>
      <DiagramView
        drawing={drawing}
        height={150}
        strokeWidth={4}
        marks={highlight !== null && highlight < d.x.length ? [{ index: highlight, colour: INK.highlight }] : undefined}
        ariaLabel={`${label}: ${name}, Conway polynomial ${formatConwayZ(z)}`}
      />
      <div className="mt-1 font-mono text-sm tabular-nums">∇ = {formatConwayZ(z)}</div>
      <div className="text-[10px] text-muted-foreground">{named?.record ? <Knot name={named.record.name} mirror={named.mirror} /> : name}</div>
    </div>
  );
}

export function SkeinRelation() {
  const [id, setId] = useState<(typeof KNOTS)[number]>('4_1');
  const [crossing, setCrossing] = useState<number | null>(null);
  const [clicks, setClicks] = useState(0);
  const d = useMemo(() => diagramOf(findKnot(id)!), [id]);
  const drawing = useMemo(() => drawDiagram(d), [d]);
  const i = crossing ?? 0;
  const plus = d.sign[i] === 1 ? d : switchCrossings(d, [i]);
  const minus = d.sign[i] === -1 ? d : switchCrossings(d, [i]);
  const zero = useMemo(() => smooth(d, i), [d, i]);
  const zp = conwayPolynomial(plus), zm = conwayPolynomial(minus), z0 = conwayPolynomial(zero);
  const lhs = sub(zp, zm);
  const rhs = [0, ...z0];
  const holds = sub(lhs, rhs).every((c) => c === 0);
  const switchedName = nameDiagram(d.sign[i] === 1 ? minus : plus);

  return (
    <DemoFrame>
      <div className="grid gap-0 md:grid-cols-[1fr_1.4fr]">
        <div className="p-2">
          <DiagramView
            drawing={drawing}
            height={280}
            arrows
            onCrossingClick={(k) => {
              setCrossing(k);
              setClicks((c) => c + 1);
            }}
            marks={[{ index: i, colour: INK.highlight }]}
            ariaLabel={`Diagram of ${prettyName(id)}. Click a crossing to apply the skein relation there.`}
          />
        </div>
        <div className="grid grid-cols-1 gap-2 p-2 sm:grid-cols-3">
          <Panel title={<>L<sub>+</sub> (right-handed)</>} label="L plus, the crossing right-handed" d={plus} highlight={i} tone={INK.positive} />
          <Panel title={<>L<sub>−</sub> (left-handed)</>} label="L minus, the crossing left-handed" d={minus} highlight={i} tone={INK.negative} />
          <Panel title={<>L<sub>0</sub> (smoothed)</>} label="L zero, the crossing smoothed" d={zero} highlight={null} tone={INK.highlight} />
        </div>
      </div>
      <div className="px-4 pb-2 font-mono text-sm tabular-nums">
        ∇(L<sub>+</sub>) − ∇(L<sub>−</sub>) = {formatConwayZ(lhs)} &nbsp; z·∇(L<sub>0</sub>) = {formatConwayZ(rhs)} &nbsp;{' '}
        <span style={{ color: holds ? INK.positive : INK.negative }}>{holds ? '✓ equal' : '✗'}</span>
      </div>
      <DemoControls>
        <OptionGroup aria-label="Knot" options={KNOTS.map((k) => ({ value: k, label: <Knot name={k} /> }))} value={id} onValueChange={(k) => { setId(k); setCrossing(null); }} />
        <DemoCallout>
          {clicks === 0 ? (
            <>
              Click any crossing of <Knot name={id} />. The three small diagrams are the same picture with that one crossing made right-handed, made left-handed,
              and smoothed away. Conway&rsquo;s polynomial of the three always satisfies ∇(L<sub>+</sub>) − ∇(L<sub>−</sub>) = z·∇(L<sub>0</sub>).
            </>
          ) : (
            <>
              Crossing {i + 1} is {d.sign[i] === 1 ? 'right-handed' : 'left-handed'}, so the knot itself is L<sub>{d.sign[i] === 1 ? '+' : '−'}</sub>. Switched, it gives{' '}
              {switchedName.unknot ? 'the unknot' : switchedName.short === 'not in the table' ? 'another knot' : switchedName.short}, with ∇ ={' '}
              {formatConwayZ(d.sign[i] === 1 ? zm : zp)}; smoothed, a {componentCount(zero) === 1 ? 'knot' : `link of ${componentCount(zero)} components`} with ∇ ={' '}
              {formatConwayZ(z0)}. {holds ? 'The relation holds, as it does at every crossing.' : ''}{' '}
              {switchedName.unknot
                ? 'One side is the unknot and the smoothing has a crossing fewer, so the relation computes ∇ of the knot from simpler diagrams. Repeating it brings every ∇ down to unknots and unlinks.'
                : 'Try the other crossings: switching some of them gives the unknot, and those make the relation a recipe for computing ∇.'}
            </>
          )}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
