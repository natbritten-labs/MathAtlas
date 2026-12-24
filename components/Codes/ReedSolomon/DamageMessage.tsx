'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { GF256 } from '@/lib/codes/gf';
import { makeRng, sample } from '@/lib/codes/random';
import { judge, rsDecode, rsEncode } from '@/lib/codes/reed-solomon';
import { Board, Cells, Ink, Key, TextField, plural } from '../shared/Kit';
import { INK } from '../shared/palette';

type Hurt = 'wrong' | 'erased';
const letter = (v: number) => (v > 32 && v < 127 ? String.fromCharCode(v) : v === 32 ? '␣' : '▯');

/** A sentence protected by Reed–Solomon check bytes, damaged by the reader. */
export function DamageMessage() {
  const [text, setText] = useState('Meet at noon');
  const [checks, setChecks] = useState(8);
  const [hurt, setHurt] = useState<Record<number, Hurt>>({ 2: 'wrong', 6: 'erased', 9: 'wrong', 14: 'erased' });
  const bytes = useMemo(() => Array.from(text || ' ', (c) => c.charCodeAt(0)), [text]);
  const sent = useMemo(() => rsEncode(GF256, bytes, checks), [bytes, checks]);
  const live = Object.entries(hurt).map(([i, h]) => [Number(i), h] as const).filter(([i]) => i < sent.length);
  const got = sent.map((v, i) => (hurt[i] === 'wrong' ? v ^ (((i * 37 + 11) % 95) + 1) : v));
  const erased = live.filter(([, h]) => h === 'erased').map(([i]) => i);
  const errors = live.length - erased.length;
  const result = rsDecode(GF256, got, checks, erased);
  const verdict = judge(result, sent);
  const spent = 2 * errors + erased.length;
  const cycle = (i: number) => setHurt((h) => {
    const next = { ...h };
    if (next[i] === undefined) next[i] = 'wrong';
    else if (next[i] === 'wrong') next[i] = 'erased';
    else delete next[i];
    return next;
  });
  const strike = (e: number, s: number) => setHurt(Object.fromEntries(sample(sent.length, e + s, makeRng(e * 31 + s * 7 + live.length + text.length)).map((i, k) => [i, k < e ? 'wrong' : 'erased'])));

  return (
    <DemoFrame>
      <Board>
        <p className="text-xs" style={{ color: INK.dim }}>Received bytes. Press one to make it wrong, again to erase it, again to restore it.</p>
        <Cells
          label="Received bytes" size={32}
          cells={got.map((v, i) => ({
            text: hurt[i] === 'erased' ? '?' : i < bytes.length ? letter(v) : v.toString(16).padStart(2, '0'),
            colour: i < bytes.length ? INK.data : INK.check, fill: hurt[i] === 'wrong' ? INK.hit : hurt[i] === 'erased' ? INK.erased : undefined,
            label: `Byte ${i + 1}: ${hurt[i] ?? 'intact'}. Press to change.`,
          }))}
          onPick={cycle}
        />
        <div>
          <p className="mb-1 text-xs" style={{ color: INK.dim }}>What the decoder returns</p>
          {result.ok ? (
            <Cells label="Decoded message" size={32} cells={result.word.slice(0, bytes.length).map((v, i) => ({ text: letter(v), colour: v === sent[i] ? INK.fixed : INK.fooled, fill: v !== sent[i] ? INK.fooled : result.changed.includes(i) || hurt[i] ? INK.fixed : undefined, label: `Letter ${i + 1}: ${letter(v)}` }))} />
          ) : (
            <p className="font-mono text-base"><Ink c={INK.hit}>Gave up: {result.reason === 'too many erasures' ? 'more gaps than check bytes' : 'no valid message is close enough'}</Ink></p>
          )}
        </div>
        <div>
          <div className="flex h-4 gap-px overflow-hidden rounded" role="img" aria-label={`${spent} of ${checks} spent`}>
            {Array.from({ length: Math.max(checks, spent) }, (_, i) => <div key={i} className="flex-1" style={{ background: i < 2 * errors ? INK.hit : i < spent ? INK.erased : INK.panel, borderRight: i === checks - 1 && spent > checks ? `3px solid ${INK.text}` : undefined }} />)}
          </div>
          <p className="mt-1 text-xs" style={{ color: INK.dim }}>budget: 2 for each wrong byte, 1 for each erased byte. Spent {spent} of {checks}.</p>
        </div>
        <Key items={[[INK.data, 'message'], [INK.check, 'check bytes'], [INK.hit, 'wrong'], [INK.erased, 'erased: known to be missing'], [INK.fixed, 'recovered'], [INK.fooled, 'wrong, but accepted']]} />
      </Board>
      <DemoControls>
        <TextField label="Message" value={text} maxLength={24} onChange={(t) => setText(t.replace(/[^\x20-\x7e]/g, ''))} />
        <LabeledSlider label="Check bytes added" value={checks} min={2} max={16} onValueChange={setChecks} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => strike(Math.floor(checks / 2), 0)}>As many wrong as it can bear</ActionButton>
          <ActionButton onClick={() => strike(0, checks)}>As many erased</ActionButton>
          <ActionButton onClick={() => strike(Math.floor(checks / 2) + 1, 0)}>One wrong too many</ActionButton>
          <ActionButton onClick={() => setHurt({})}>Undo all damage</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={errors} label="wrong" tone="rose" />
          <DemoStat value={erased.length} label="erased" tone="violet" />
          <DemoStat value={`${bytes.length} + ${checks}`} label="message and check bytes" />
        </div>
        <DemoCallout tone={verdict === 'fooled' ? 'amber' : verdict === 'gave up' ? 'rose' : 'emerald'}>
          {verdict === 'clean'
            ? 'Nothing is damaged, and the decoder confirms it.'
            : verdict === 'repaired'
              ? `${errors ? `${plural(errors, 'wrong byte')} found and repaired` : ''}${errors && erased.length ? ', ' : ''}${erased.length ? `${plural(erased.length, 'gap')} filled` : ''}. ${spent < checks ? `There is still room for ${plural(checks - spent, 'more erased byte')}.` : 'The budget is used up exactly.'}`
              : verdict === 'gave up'
                ? `The damage costs ${spent} and there are only ${checks} check bytes. The decoder says so and returns nothing, which is far better than returning nonsense.`
                : 'The damaged word happens to be close to a different valid message. The decoder has accepted it. Only you, who know the original, can see that it is wrong.'}
        </DemoCallout>
        <DemoNote>An erased byte costs half as much as a wrong one, because the decoder already knows where to look. This is the same code, over the same field of 256 numbers, that QR codes use.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
