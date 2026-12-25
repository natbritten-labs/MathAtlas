'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { TextField } from '@/components/Goldbach/shared/Plot';
import { show } from '@/lib/logic/formula';
import { detours, lamSize, normalize, parseLam, prettyNames, reduceAt, showLam, typeOf, type Lam } from '@/lib/logic/lambda';
import { Board, Caption, INK, PixelSvg, Presets, plural } from '../shared/kit';
import { TermTree } from './TermTree';

const START = '(λf x. f (f x)) (λp. (snd p, fst p))';
const MOST = 400;
const same = (a: Lam, b: Lam) => showLam(prettyNames(a)) === showLam(prettyNames(b));

export function RunAProof() {
  const [text, setText] = useState(START);
  const [past, setPast] = useState<Lam[]>(() => [(parseLam(START) as { term: Lam }).term]);
  const [as, setAs] = useState<'program' | 'proof'>('program');
  const [error, setError] = useState<string | null>(null);
  const now = past[past.length - 1];
  const hot = useMemo(() => detours(now), [now]);
  const type = useMemo(() => typeOf(now), [now]);
  const end = useMemo(() => normalize(past[0]), [past]);
  const change = (t: string) => {
    setText(t);
    const r = parseLam(t);
    const ty = r.ok ? typeOf(r.term) : null;
    setError(!r.ok ? r.error : ty && !ty.ok ? ty.error : null);
    if (r.ok && ty?.ok) setPast([r.term]);
  };
  const go = (p: string) => {
    const t = reduceAt(now, p);
    if (lamSize(t) <= MOST) setPast([...past, t]);
  };
  const finish = () => {
    const out: Lam[] = [];
    let t = now;
    for (let i = 0; i < 60; i++) {
      const [d] = detours(t);
      if (d === undefined) break;
      t = reduceAt(t, d);
      if (lamSize(t) > MOST) break;
      out.push(t);
    }
    setPast([...past, ...out]);
  };
  const sizes = past.map(lamSize);
  const top = Math.max(...sizes);
  return (
    <DemoFrame>
      <Board>
        <Caption>Thick yellow lines are detours: something is built and then taken apart at once. Press a yellow box to cut one out.</Caption>
        <p className="font-mono [overflow-wrap:anywhere]">{showLam(now)}</p>
        <TermTree term={now} types={type.ok ? type.parts : undefined} as={as} hot={new Set(hot)} onHot={go} height={240} />
        <p className="text-sm">Still proves <span className="font-mono" style={{ color: INK.yes }}>{type.ok ? show(type.type) : '?'}</span></p>
        <div>
          <Caption>Size after each step</Caption>
          <PixelSvg height={70} label={`Sizes: ${sizes.join(', ')}`}>
            {(w, h) => {
              const bw = Math.min(34, w / sizes.length);
              return sizes.map((s, i) => <g key={i}><rect x={i * bw + 1} y={h - 2 - (s / top) * (h - 20)} width={Math.max(1, bw - 3)} height={(s / top) * (h - 20)} fill={i === sizes.length - 1 ? INK.picked : INK.blue} rx={2} />{bw > 20 && <text x={(i + 0.5) * bw} y={h - 6 - (s / top) * (h - 20)} textAnchor="middle" fontSize={11} fill={INK.text}>{s}</text>}</g>);
            }}
          </PixelSvg>
        </div>
      </Board>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary disabled={!hot.length} onClick={() => go(hot[0])}>Cut the first detour</ActionButton>
          <ActionButton disabled={!hot.length} onClick={() => go(hot[hot.length - 1])}>Cut the last one</ActionButton>
          <ActionButton disabled={!hot.length} onClick={finish}>Run to the end</ActionButton>
          <ActionButton disabled={past.length < 2} onClick={() => setPast(past.slice(0, -1))}>Take back</ActionButton>
          <ActionButton disabled={past.length < 2} onClick={() => setPast([past[0]])}>Start again</ActionButton>
        </div>
        <OptionGroup aria-label="Reading of the tree" value={as} onValueChange={(v) => setAs(v as 'program' | 'proof')} options={[{ value: 'program', label: 'Read it as a program' }, { value: 'proof', label: 'Read it as a proof' }]} />
        <TextField label="A proof, written as a program" value={text} onChange={change} maxLength={200} error={error} />
        <Presets items={[[START, 'swap twice'], ['λx. fst (x, λy. y)', 'an unused lemma'], ['λx. (λy. (y, (y, y))) ((λz. z) x)', 'a lemma used three times'], ['λa. case inl a of x. (x, x) | y. (y, y)', 'cases already decided'], ['(λn f x. n f (n f x)) (λf x. f (f x))', 'two and two']]} onPick={change} />
        <div className="grid grid-cols-3 gap-4">
          <DemoStat value={sizes[sizes.length - 1]} label="parts now" />
          <DemoStat value={hot.length} label={hot.length === 1 ? 'detour left' : 'detours left'} />
          <DemoStat value={past.length - 1} label="steps so far" />
        </div>
        <DemoCallout tone={!hot.length ? 'emerald' : undefined}>
          {!hot.length ? <>No detours are left. {past.length > 1 ? `After ${plural(past.length - 1, 'step')} the proof is direct${end.done && same(end.term, now) ? ', and every other order of steps ends in this same proof' : ''}.` : 'This proof is already direct.'} {text === '(λn f x. n f (n f x)) (λf x. f (f x))' ? 'The answer applies f four times: the proof has computed 2 + 2.' : ''}</> : sizes.length > 1 && sizes[sizes.length - 1] > sizes[sizes.length - 2] ? <>It has grown. The lemma was used several times, so its proof was copied. Such growth can be enormous, but it always ends.</> : <>{plural(hot.length, 'detour')} to choose from. Running a program and cutting detours out of a proof are the same thing.</>}
        </DemoCallout>
        <DemoNote>Only programs with a type are accepted. For those, every order of steps comes to an end, at the same result. A step that would make more than {MOST} parts is not taken.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
