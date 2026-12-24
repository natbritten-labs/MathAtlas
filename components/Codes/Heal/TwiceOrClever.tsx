'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote } from '@/components/shared/DemoControls';
import { decodeEight, encodeEight, tallyEight, type EightBit } from '@/lib/codes/picture';
import { Board, Cells, Ink, Key, Panels } from '../shared/Kit';
import { INK } from '../shared/palette';

const HOWS: { how: EightBit; name: string }[] = [
  { how: 'twice', name: 'Say it twice' },
  { how: 'clever', name: 'Four checks' },
];
const CHECKED = ['ABC', 'ABD', 'ACD', 'BCD'];

/** The same four bits and the same eight-bit budget, spent two ways. The same places are hit in both. */
export function TwiceOrClever() {
  const [data, setData] = useState([1, 0, 1, 1]);
  const [hits, setHits] = useState<ReadonlySet<number>>(new Set([2]));
  const tallies = useMemo(() => [1, 2, 3].map((n) => ({ n, twice: tallyEight('twice', n), clever: tallyEight('clever', n) })), []);
  const toggle = (i: number) => setHits((old) => {
    const next = new Set(old);
    if (!next.delete(i)) next.add(i);
    return next;
  });
  const views = HOWS.map(({ how, name }) => {
    const sent = encodeEight(data, how);
    const got = sent.map((b, i) => (hits.has(i) ? b ^ 1 : b));
    const verdict = decodeEight(got, how);
    const outcome = !verdict.data ? 'refused' : verdict.data.every((b, i) => b === data[i]) ? 'right' : 'wrong';
    return { how, name, got, verdict, outcome };
  });
  const [twice, clever] = views;
  const callout =
    hits.size === 0
      ? 'Nothing is damaged. Press a bit in either row to flip it; the same place is flipped in both.'
      : hits.size === 1
        ? 'One flip. Saying it twice shows that two copies disagree, but not which copy to believe. The four checks name the bad bit: each place fails its own combination of checks.'
        : clever.outcome === 'refused'
          ? `With ${hits.size} flips the clever word is equally close to ${clever.verdict.nearest} messages, so it refuses to guess.${twice.outcome === 'wrong' ? ' Saying it twice was fooled: both copies of a bit agree on the wrong value.' : ''}`
          : clever.outcome === 'wrong'
            ? 'Too much damage: the word is now closest to a different message. The clever decoder is confident, and wrong.'
            : 'The clever decoder got it right.';

  return (
    <DemoFrame>
      <Board>
        <div>
          <p className="mb-1 text-xs" style={{ color: INK.dim }}>Your message. Press a bit to change it.</p>
          <Cells label="Message bits" cells={data.map((b, i) => ({ text: b, colour: INK.data, below: 'ABCD'[i], label: `Message bit ${'ABCD'[i]} is ${b}. Press to change.` }))} onPick={(i) => setData((d) => d.map((b, j) => (i === j ? b ^ 1 : b)))} size={36} />
        </div>
        <Panels>
          {views.map(({ how, name, got, verdict, outcome }) => (
            <div key={how} className="space-y-2">
              <p className="font-semibold">{name}</p>
              <Cells
                label={`${name}: the eight bits received`}
                size={34}
                cells={got.map((b, i) => ({
                  text: b, colour: i < 4 ? INK.data : INK.check, fill: hits.has(i) ? INK.hit : undefined,
                  below: i < 4 ? 'ABCD'[i] : how === 'twice' ? 'ABCD'[i - 4] : CHECKED[i - 4],
                  label: `Place ${i + 1} holds ${b}${hits.has(i) ? ', flipped' : ''}. Press to ${hits.has(i) ? 'restore' : 'flip'}.`,
                }))}
                onPick={toggle}
              />
              <p>
                Decoded:{' '}
                {verdict.data ? <span className="font-mono text-base"><Ink c={outcome === 'right' ? INK.fixed : INK.fooled}>{verdict.data.join('')}</Ink></span> : <Ink c={INK.hit}>cannot tell</Ink>}{' '}
                <Ink c={INK.dim}>{outcome === 'right' ? '(correct)' : outcome === 'wrong' ? '(wrong, and it does not know)' : `(${verdict.nearest} messages tie)`}</Ink>
              </p>
            </div>
          ))}
        </Panels>
        <Key items={[[INK.data, 'message bit'], [INK.check, 'added bit; the letters say which bits it copies or sums'], [INK.hit, 'flipped']]} />
      </Board>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setHits(new Set())}>Undo all damage</ActionButton>
          <ActionButton onClick={() => setHits(new Set([1]))}>Flip one</ActionButton>
          <ActionButton onClick={() => setHits(new Set([0, 4]))}>Flip both copies of A</ActionButton>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[20rem] text-left text-xs">
            <thead className="text-muted-foreground">
              <tr><th className="py-1 pr-2 font-normal">Every way to flip…</th><th className="pr-2 font-normal">Say it twice</th><th className="font-normal">Four checks</th></tr>
            </thead>
            <tbody className="tabular-nums">
              {tallies.map(({ n, twice: a, clever: b }) => (
                <tr key={n} className="border-t">
                  <td className="py-1.5 pr-2">{n} of 8</td>
                  {[a, b].map((t, i) => <td key={i} className="pr-2">{t.repaired} repaired, {t.refused} refused, {t.wrong} wrong</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <DemoCallout tone={clever.outcome === 'right' ? 'emerald' : 'amber'}>{callout}</DemoCallout>
        <DemoNote>Each check is the sum of three message bits, keeping only whether it is odd. Both decoders choose the nearest valid word and refuse when there is a tie. The table lists every pattern.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
