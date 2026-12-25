'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { TextField } from '@/components/Goldbach/shared/Plot';
import { SELF, SENTENCES, SIGNS, audit, isTrue, printMore, readClaim, target } from '@/lib/logic/printer';
import { Board, Caption, INK, Key, PixelSvg, Presets, plural } from '../shared/kit';

const ME = SENTENCES.indexOf(SELF);
const START = new Set(['P:P', '¬P:D', '¬PD:P']);
const english = (s: string): string => {
  const c = readClaim(s);
  return c ? `the machine ${c.negative ? 'never prints' : 'prints'} ${target(c)}` : 'this is not a sentence';
};

export function SelfReferenceMachineDemo() {
  const [printed, setPrinted] = useState<ReadonlySet<string>>(START);
  const [pick, setPick] = useState(SELF);
  const [text, setText] = useState(SELF);
  const { lies, missed } = useMemo(() => audit(printed), [printed]);
  const valid = readClaim(text) !== null;
  const known = SENTENCES.includes(text);
  const choose = (s: string) => {
    setPick(s);
    setText(s);
  };
  const toggle = (s: string) => {
    const p = new Set(printed);
    if (!p.delete(s)) p.add(s);
    setPrinted(p);
  };
  const on = printed.has(pick);
  const yes = isTrue(pick, printed);
  return (
    <DemoFrame>
      <Board>
        <Caption>Every sentence about a text of up to three signs, {SENTENCES.length} in all. You decide which of them the machine prints. Press one to look at it.</Caption>
        <PixelSvg height={(w) => (w / (w < 560 ? 16 : 28)) * Math.ceil(SENTENCES.length / (w < 560 ? 16 : 28))} label={`${printed.size} sentences printed, ${lies.length} of them false; ${missed.length} true ones not printed`}>
          {(w, h) => {
            const cols = w < 560 ? 16 : 28;
            const s = w / cols;
            const at = (i: number) => [(i % cols) * s + s / 2, Math.floor(i / cols) * s + s / 2] as const;
            const i0 = SENTENCES.indexOf(pick);
            const hit = (e: React.MouseEvent<SVGRectElement>) => {
              const b = e.currentTarget.getBoundingClientRect();
              const i = Math.floor(((e.clientY - b.top) / (b.height || 1)) * Math.ceil(SENTENCES.length / cols)) * cols + Math.floor(((e.clientX - b.left) / (b.width || 1)) * cols);
              if (SENTENCES[i]) choose(SENTENCES[i]);
            };
            const keys = (e: React.KeyboardEvent) => {
              const d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -cols, ArrowDown: cols }[e.key];
              if (d) {
                e.preventDefault();
                choose(SENTENCES[Math.max(0, Math.min(SENTENCES.length - 1, i0 + d))]);
              } else if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                toggle(pick);
              }
            };
            return (
              <>
                {SENTENCES.map((x, i) => {
                  const [cx, cy] = at(i);
                  const p = printed.has(x);
                  const t = isTrue(x, printed);
                  const r = s * 0.3;
                  return p ? <rect key={x} x={cx - r} y={cy - r} width={2 * r} height={2 * r} rx={2} fill={t ? INK.good : INK.bad} /> : t ? <circle key={x} cx={cx} cy={cy} r={r * 0.75} fill="none" stroke={INK.yes} strokeWidth={2} /> : <circle key={x} cx={cx} cy={cy} r={2} fill={INK.slate} />;
                })}
                <rect x={at(ME)[0] - s / 2 + 1} y={at(ME)[1] - s / 2 + 1} width={s - 2} height={s - 2} fill="none" stroke={INK.pink} strokeWidth={2.5} strokeDasharray="4 2" rx={3} />
                {i0 >= 0 && <rect x={at(i0)[0] - s / 2 + 1} y={at(i0)[1] - s / 2 + 1} width={s - 2} height={s - 2} fill="none" stroke={INK.picked} strokeWidth={3} rx={3} />}
                <rect width={w} height={h} fill="transparent" role="button" tabIndex={0} data-keyboard-scope aria-label={`Sentence ${pick}: ${english(pick)}. Arrow keys move, Enter prints it or takes it back.`} onClick={hit} onKeyDown={keys} className="cursor-pointer focus-visible:outline-2 focus-visible:outline-yellow-300" />
              </>
            );
          }}
        </PixelSvg>
        <Key items={[[INK.good, '■ printed and true'], [INK.bad, '■ printed and false'], [INK.yes, '○ true, not printed'], [INK.slate, '· false, not printed'], [INK.pink, 'the troublemaker']]} />
        <div className="rounded-lg p-3" style={{ background: INK.panel }}>
          <p><span className="font-mono text-xl">{pick}</span> <span className="text-sm">says: {english(pick)}.</span></p>
          <p className="mt-1 text-sm">{on ? 'The machine prints it' : 'The machine does not print it'}, and it is <strong style={{ color: yes ? INK.yes : INK.no }}>{yes ? 'true' : 'false'}</strong>.</p>
        </div>
      </Board>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => toggle(pick)}>{on ? 'Stop printing it' : 'Print it'}</ActionButton>
          <ActionButton onClick={() => setPrinted(printMore(new Set([...printed].filter((s) => !lies.includes(s)))))}>Print every truth that is safe</ActionButton>
          <ActionButton disabled={!lies.length} onClick={() => choose(lies[(lies.indexOf(pick) + 1) % lies.length])}>Next lie</ActionButton>
          <ActionButton disabled={!missed.length} onClick={() => choose(missed[(missed.indexOf(pick) + 1) % missed.length])}>Next missed truth</ActionButton>
          <ActionButton onClick={() => setPrinted(new Set())}>Print nothing</ActionButton>
        </div>
        <TextField label={`Look up a sentence, made of ${SIGNS.join(' ')}`} value={text} onChange={(t) => { const s = t.replace(/[-~!]/g, '¬').replace(/\s/g, '').toUpperCase(); setText(s); if (SENTENCES.includes(s)) setPick(s); }} maxLength={12} error={!valid ? 'a sentence is P: or PD:, perhaps with ¬ in front, and then some signs' : !known ? 'only texts of up to three signs are on the board' : null} />
        <Presets items={[[SELF], ['P:¬PD'], ['¬P:P'], ['PD:PD']]} onPick={choose} />
        <div className="grid grid-cols-3 gap-4">
          <DemoStat value={printed.size} label="printed" />
          <DemoStat value={lies.length} label="lies among them" />
          <DemoStat value={missed.length} label="truths missed" />
        </div>
        <DemoCallout tone={lies.length ? 'rose' : missed.length === 1 ? 'emerald' : undefined}>
          {lies.length ? (printed.has(SELF) ? <>The machine prints {SELF}, which says that it never does. So it has printed a lie.</> : <>The machine prints {plural(lies.length, 'lie')}. Printing one more sentence can make others false.</>) : missed.length === 0 ? <>This cannot happen.</> : <>The machine never lies, and it misses {missed.length === 1 ? 'one of the truths on this board' : `${missed.length.toLocaleString('en-US')} truths on this board`}. {missed.length === 1 ? `It is ${SELF}, which says “the machine never prints ${SELF}”. Printing it would make it false.` : `One of them is ${SELF}, and that one can never be repaired.`}</>}
        </DemoCallout>
        <DemoNote>P:<em>x</em> means “the machine prints <em>x</em>”, and PD:<em>x</em> means “the machine prints <em>x</em>:<em>x</em>”. A sign ¬ in front denies it. The puzzle follows one by Raymond Smullyan.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
