'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { braidClosure, closureComponents } from '@/lib/knots/braids';
import { braidCurve } from '@/lib/knots/curves';
import { findKnot, prettyName } from '@/lib/knots/table';
import { KnotPicker } from '../shared/KnotPicker';
import { KnotViewer3D } from '../shared/KnotViewer3D';
import { Knot } from '../shared/Knot';
import { nameDiagram } from '../shared/naming';
import { BraidDiagram, BraidText, braidWords } from './BraidDiagram';

/**
 * Build a braid one generator at a time, see it drawn, and see its closure as a tube in space that
 * can relax into shape. The closure is named by looking its invariants up in the KnotInfo table;
 * "From the table" loads KnotInfo's own braid word for a knot.
 */

const MAX_LETTERS = 24;
const MAX_STRANDS = 6;

const S1 = (
  <>
    σ<sub>1</sub>
  </>
);
const S2INV = (
  <>
    σ<sub>2</sub>
    <sup>−1</sup>
  </>
);
const PRESETS: { id: string; label: React.ReactNode; aria: string; word: number[]; strands: number }[] = [
  { id: 'trefoil', label: <>{S1}<sup>3</sup></>, aria: 'sigma 1 cubed', word: [1, 1, 1], strands: 2 },
  { id: 'eight', label: <>({S1}{S2INV})<sup>2</sup></>, aria: 'sigma 1 sigma 2 inverse, squared', word: [1, -2, 1, -2], strands: 3 },
  { id: 'hopf', label: <>{S1}<sup>2</sup></>, aria: 'sigma 1 squared', word: [1, 1], strands: 2 },
  { id: 'borromean', label: <>({S1}{S2INV})<sup>3</sup></>, aria: 'sigma 1 sigma 2 inverse, cubed', word: [1, -2, 1, -2, 1, -2], strands: 3 },
];

function GenLabel({ i, inverse }: { i: number; inverse: boolean }) {
  return (
    <span className="font-mono">
      σ<sub>{i}</sub>
      {inverse && <sup>−1</sup>}
    </span>
  );
}

export function BraidBuilder() {
  const [strands, setStrands] = useState(3);
  const [word, setWord] = useState<number[]>([1, -2, 1, -2]);
  const [relax, setRelax] = useState(true);
  const [fromTable, setFromTable] = useState<string | null>(null);
  const [tableKnot, setTableKnot] = useState('5_2');

  const curves = useMemo(() => braidCurve(word, strands), [word, strands]);
  const d = useMemo(() => braidClosure(word, strands), [word, strands]);
  const comps = closureComponents(word, strands);
  const name = useMemo(() => nameDiagram(d), [d]);
  const record = fromTable ? findKnot(fromTable) ?? null : null;

  // Leaving the table's word behind (by editing) forgets where it came from.
  const edit = (w: number[], n = strands) => {
    setFromTable(null);
    setWord(w);
    setStrands(n);
  };
  const add = (g: number) => {
    if (word.length >= MAX_LETTERS) return;
    edit([...word, g]);
  };
  const changeStrands = (n: number) => {
    // Dropping strands removes the letters that used them.
    edit(word.filter((g) => Math.abs(g) < n), n);
  };
  const loadTable = (k: string) => {
    setTableKnot(k);
    const r = findKnot(k);
    if (!r || !r.braid.length) return;
    setWord(r.braid);
    setStrands(Math.max(2, ...r.braid.map((g) => Math.abs(g) + 1)));
    setFromTable(k);
  };
  const full = word.length >= MAX_LETTERS;

  return (
    <DemoFrame>
      <div className="grid gap-0 lg:grid-cols-[3fr_2fr]">
        <div className="space-y-2 p-3">
          <BraidDiagram word={word} strands={strands} ariaLabel={`The braid ${braidWords(word)}, on ${strands} strands, with its closure dashed`} />
          <div className="break-words px-1 font-mono text-sm text-cyan-300" aria-live="polite">
            <BraidText word={word} />
          </div>
        </div>
        <KnotViewer3D
          curves={curves}
          relax={relax}
          draggable
          height={360}
          beads={Math.min(260, 120 + 8 * word.length)}
          ariaLabel={`The closure of the braid, ${name.short}, as a tube. Drag it to pull it or turn it.`}
        />
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={strands} label="Strands" />
          <DemoStat value={word.length} label={`Letters (crossings), up to ${MAX_LETTERS}`} />
          <DemoStat value={comps} label="Components of the closure" />
          <DemoStat value={name.short} label="Closure, named" tone="cyan" />
        </div>
        <div className="space-y-2">
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Add a generator">
            {Array.from({ length: strands - 1 }, (_, k) => k + 1).flatMap((i) =>
              [i, -i].map((g) => (
                <ActionButton key={g} onClick={() => add(g)} disabled={full} aria-label={g > 0 ? `Add sigma ${i}` : `Add sigma ${i} inverse`}>
                  <GenLabel i={i} inverse={g < 0} />
                </ActionButton>
              )),
            )}
            <ActionButton onClick={() => edit(word.slice(0, -1))} disabled={!word.length}>
              Undo
            </ActionButton>
            <ActionButton onClick={() => edit([])} disabled={!word.length}>
              Clear
            </ActionButton>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <LabeledSlider label="Strands" value={strands} min={2} max={MAX_STRANDS} onValueChange={changeStrands} />
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs text-muted-foreground">Try:</span>
              {PRESETS.map((p) => (
                <ActionButton key={p.id} onClick={() => edit(p.word, p.strands)} aria-label={p.aria}>
                  <span className="font-mono">{p.label}</span>
                </ActionButton>
              ))}
              <ActionButton onClick={() => setRelax((r) => !r)}>{relax ? 'Stop relaxing' : 'Relax'}</ActionButton>
            </div>
          </div>
          <details className="rounded border border-border/60 p-2">
            <summary className="cursor-pointer text-xs text-muted-foreground">Load KnotInfo&rsquo;s braid for a knot from the table</summary>
            <KnotPicker value={tableKnot} onChange={loadTable} className="mt-2" />
          </details>
        </div>
        <DemoCallout>
          {word.length === 0 ? (
            <>
              No letters yet: the closure is {strands} separate round loops. Click a generator to cross two neighbouring strands; σ<sub>i</sub> puts the strand in
              position i over the one below it, and σ<sub>i</sub><sup>−1</sup> puts it under.
            </>
          ) : comps > 1 ? (
            <>
              Follow a strand to the right-hand end, round its dashed arc and back in on the left: the strands come back in {comps} separate cycles, so the closure
              is a link of {comps} components, one colour each. For a knot, the strands must all join into one cycle.
            </>
          ) : (
            <>
              {record ? (
                <>
                  This is KnotInfo&rsquo;s braid for <Knot name={record.name} />, on {strands} strands; its braid index (the fewest strands any braid for it needs)
                  is {record.braidIndex}. {name.long}
                </>
              ) : (
                <>
                  All the strands join into one loop, so the closure is a knot. {name.long}
                </>
              )}{' '}
              {name.unknot && word.length > 0 ? 'Many braids close up to the unknot, however tangled they look.' : ''}
            </>
          )}
        </DemoCallout>
        <p className="text-xs text-muted-foreground">
          Named live from the Jones and Alexander polynomials of the closure, against the table to 10 crossings. Braid words and braid indices: KnotInfo (Livingston
          and Moore){record ? `; ${prettyName(record.name)} uses KnotInfo's word` : ''}.
        </p>
      </DemoControls>
    </DemoFrame>
  );
}
