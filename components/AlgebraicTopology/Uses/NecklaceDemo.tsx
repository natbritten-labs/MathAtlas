'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { fairCuts, sharesOf } from '@/lib/algebraic-topology/weather';
import { Callout, disc, INK, Key, Legend, line, plural, Stage } from '../shared/kit';

const COLOURS = ['#fb7185', '#38bdf8', '#fde047', '#2dd4bf'];
const NAMES = ['red', 'blue', 'yellow', 'green'];
const START = [0, 0, 1, 0, 2, 2, 1, 1, 0, 2, 1, 2, 0, 0, 1, 2, 1, 0, 2, 2, 1, 0, 0, 2, 1, 1];
/** Beads in a random order, an even number of each kind. */
const deal = (kinds: number): number[] => {
  const beads = Array.from({ length: kinds }, () => 2 * (2 + Math.floor(Math.random() * 3))).flatMap((n, k) => new Array<number>(n).fill(k));
  for (let i = beads.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [beads[i], beads[j]] = [beads[j], beads[i]];
  }
  return beads;
};
const evened = (b: number[]) => {
  // Drop the last bead of a kind that comes an odd number of times.
  let out = b;
  for (let k = 0; k < 4; k++) if (out.filter((x) => x === k).length % 2) out = out.filter((_, i) => i !== out.lastIndexOf(k));
  return out;
};
/** Two thieves share an open necklace fairly. With k kinds of beads, k cuts are always enough. */
export function NecklaceDemo() {
  const [kinds, setKinds] = useState(3);
  const [beads, setBeads] = useState(() => evened(START));
  const [cuts, setCuts] = useState<number[]>([6, 15]);
  const [cursor, setCursor] = useState(6);
  const n = beads.length;
  const first = sharesOf(beads, kinds, cuts);
  const whole = Array.from({ length: kinds }, (_, k) => beads.filter((b) => b === k).length);
  const fair = first.every((v, k) => 2 * v === whole[k]);
  const answer = useMemo(() => fairCuts(beads, kinds), [beads, kinds]);
  const toggle = (c: number) => {
    setCursor(c);
    if (c > 0 && c < n) setCuts((l) => (l.includes(c) ? l.filter((x) => x !== c) : [...l, c].sort((a, b) => a - b)));
  };
  const owner = (i: number) => cuts.filter((c) => c <= i).length % 2;
  const per = (w: number) => (w < 560 ? Math.ceil(n / 2) : n);
  const load = (k: number) => {
    const b = deal(k);
    setKinds(k);
    setBeads(b);
    setCuts([]);
    setCursor(1);
  };
  const place = (w: number, i: number): [number, number, number] => {
    const p = per(w);
    const box = Math.min(40, (w - 24) / p);
    return [(w - box * p) / 2 + ((i % p) + 0.5) * box, 74 + Math.floor(i / p) * 130, box];
  };
  return (
    <DemoFrame>
      <Stage
        label={`${n} beads with ${plural(cuts.length, 'cut')}. Arrow keys move along the string, space cuts.`}
        height={(w) => (per(w) < n ? 270 : 150)}
        draw={(ctx, w) => {
          beads.forEach((b, i) => {
            const [x, y, box] = place(w, i);
            const down = owner(i) ? 22 : -22;
            if (i + 1 < n && (i + 1) % per(w) && !cuts.includes(i + 1)) line(ctx, x, y + down, x + box, y + down, INK.mute, 2);
            if (i === 0 && per(w) < n) line(ctx, 8, y, w - 8, y, INK.grid, 1);
            disc(ctx, x, y + down, Math.min(13, box * 0.42), COLOURS[b]);
          });
          for (let c = 1; c < n; c++) {
            const [x, y, box] = place(w, c);
            const X = c % per(w) ? x - box / 2 : x - box / 2 - 1;
            if (cuts.includes(c)) line(ctx, X, y - 48, X, y + 48, INK.law, 2.5);
            else if (c === cursor) line(ctx, X, y - 40, X, y + 40, 'rgba(248, 250, 252, 0.35)', 1.5, [4, 4]);
          }
        }}
        pointer={{
          start: (x, y, w) => {
            let [best, far] = [0, 22];
            for (let c = 1; c < n; c++) {
              const [px, py, box] = place(w, c);
              const d = Math.abs(px - box / 2 - x) + (Math.abs(py - y) > 65 ? 1000 : 0);
              if (d < far) [best, far] = [c, d];
            }
            if (best) toggle(best);
            return null;
          },
          move: () => {},
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') setCursor(Math.min(n - 1, cursor + 1));
          else if (e.key === 'ArrowLeft') setCursor(Math.max(1, cursor - 1));
          else if (e.key === ' ' || e.key === 'Enter') toggle(cursor);
          else return;
          e.preventDefault();
        }}
      />
      <DemoControls>
        <OptionGroup aria-label="Kinds of beads" value={kinds} onValueChange={load} options={[2, 3, 4].map((k) => ({ value: k, label: `${k} kinds` }))} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary disabled={!answer} onClick={() => answer && setCuts(answer)}>Find fair cuts</ActionButton>
          <ActionButton onClick={() => setCuts([])}>Mend the string</ActionButton>
          <ActionButton onClick={() => load(kinds)}>Another necklace</ActionButton>
        </div>
        <Legend>{NAMES.slice(0, kinds).map((name, k) => <Key key={name} colour={COLOURS[k]} dot>{first[k]} of {whole[k]} {name} above</Key>)}</Legend>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={cuts.length} label={`cuts made; ${kinds} are always enough`} alarming={cuts.length > kinds} />
          <DemoStat value={fair ? 'fair' : 'not fair'} label="each gets half of every kind" tone={fair ? 'cyan' : 'amber'} />
        </div>
        <Callout>{fair ? (cuts.length <= kinds ? `Fair, with ${plural(cuts.length, 'cut')} for ${kinds} kinds.` : `Fair, but with more cuts than needed: ${kinds} are enough.`) : 'Tap between two beads to cut or to mend. The pieces go in turn to the thief above and the thief below.'} However the beads are strung, {kinds} cuts can do it, and the reason is a sphere of dimension {kinds}.</Callout>
        <DemoNote>The lengths of the {kinds + 1} pieces, with a sign for who gets each, are the coordinates of a point on a sphere of dimension {kinds}. The opposite point swaps the thieves. A theorem of Karol Borsuk and Stanisław Ulam from 1933 then gives a point where both get the same. “Find fair cuts” does not use the theorem: it tries all cuts, few before many. Noga Alon and Douglas West gave this proof in 1986.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
