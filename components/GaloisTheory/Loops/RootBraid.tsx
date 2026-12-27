'use client';

import { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { Scene3, type Shape3 } from '@/components/ConvexityAndPolytopes/shared/Scene3';
import { isIdentity } from '@/lib/group-theory/perm';
import { arrival, family, follow, wordPath } from '@/lib/galois/monodromy';
import { Callout, Key, LabeledSlider, Legend, permText, PlayButtons, ROOTS, TextField, useRunning, useSimLoop } from '../shared/kit';

const LAST = 12;
/** Rounds off the corners where a loop changes from a straight way to a circle. The ends stay put. */
const smooth = (l: number[][], rounds: number) => { let out = l; for (let r = 0; r < rounds; r++) out = out.map((p, i) => (i && i < out.length - 1 ? p.map((v, q) => (out[i - 1][q] + 2 * v + out[i + 1][q]) / 4) : p)); return out; };
const read = (text: string, letters: number): { word: { k: number; back: boolean }[] } | { error: string } => {
  const s = text.replace(/\s+/g, '');
  const names = 'abcd'.slice(0, letters);
  if (!s) return { error: `Type a few letters from ${names}. A capital letter runs the loop backwards.` };
  if (s.length > LAST) return { error: `Use at most ${LAST} letters.` };
  const word: { k: number; back: boolean }[] = [];
  for (const c of s) {
    const k = names.indexOf(c.toLowerCase());
    if (k < 0) return { error: `There is no loop “${c}” here. Use ${[...names].join(', ')}.` };
    word.push({ k, back: c !== c.toLowerCase() });
  }
  return { word };
};
const TURN = [[1, 0, 0], [0, 0.97, -0.24], [0, 0.24, 0.97]];
export function RootBraid() {
  const [n, setN] = useState(3);
  const [text, setText] = useState('abAB');
  const [good, setGood] = useState('abAB');
  const [now, setNow] = useState(100);
  const [running, setRunning] = useRunning(false);
  const box = useRef<HTMLDivElement>(null);
  const f = useMemo(() => family(n), [n]);
  const problem = read(text, n - 1);
  const set = (v: string, m = n) => { setText(v); if ('word' in read(v, m - 1)) { setGood(v); setNow(100); setRunning(false); } };
  const { strands, perm, sum, word } = useMemo(() => {
    const w = (read(good, n - 1) as { word: { k: number; back: boolean }[] }).word;
    const steps = follow(wordPath(w, f.loops).map(f.at), f.start)!;
    const count = Math.min(steps.length - 1, 150);
    const pick = Array.from({ length: count + 1 }, (_, i) => steps[Math.round((i * (steps.length - 1)) / count)]);
    const rounds = Math.max(5, Math.round((count / Math.max(1, w.length)) ** 2 / 30));
    return { strands: f.start.map((_, i) => smooth(pick.map((s, j) => [s[i].re, -1.45 + (2.9 * j) / count, -s[i].im]), rounds)), perm: arrival(f.start, steps[steps.length - 1])!, sum: w.reduce((s, l) => s + (l.back ? -1 : 1), 0), word: w };
  }, [good, n, f]);
  useSimLoop((dt) => { setNow((v) => { const next = v + (dt * 100) / (2 + 0.9 * word.length); return next >= 100 ? 100 : next; }); if (now >= 100) setRunning(false); }, running, box);
  const shape = useMemo((): Shape3 => {
    const m = strands[0].length - 1;
    const here = (now / 100) * m;
    const j = Math.min(m - 1, Math.floor(here));
    const s = here - j;
    return {
      rods: [
        ...strands.flatMap((l, i) => l.slice(1).map((p, k) => ({ from: l[k], to: p, colour: ROOTS[i], r: k < here ? 0.034 : 0.011 }))),
        ...[-1.45, 1.45].flatMap((y) => Array.from({ length: 24 }, (_, k) => { const at = (q: number) => [1.3 * Math.cos((q * Math.PI) / 12), y, 1.3 * Math.sin((q * Math.PI) / 12)]; return { from: at(k), to: at(k + 1), colour: '#475569', r: 0.008 }; })),
      ],
      balls: [
        ...strands.map((l, i) => ({ at: l[j].map((v, q) => v + s * (l[j + 1][q] - v)), colour: ROOTS[i], r: 0.09 })),
        // A ball in every joint, so that a strand reads as one bent tube.
        ...strands.flatMap((l, i) => l.slice(1, -1).map((p, k) => ({ at: p, colour: ROOTS[i], r: k + 1 < here ? 0.034 : 0.011 }))),
      ],
      labels: [
        ...strands.map((l, i) => ({ at: [l[0][0], -1.68, l[0][2]], text: 'ABCDE'[i], colour: ROOTS[i] })),
        ...strands.map((l, i) => ({ at: [l[m][0], 1.68, l[m][2]], text: 'ABCDE'[i], colour: ROOTS[i] })),
      ],
    };
  }, [strands, now]);
  const same = isIdentity(perm);
  return (
    <DemoFrame>
      <div ref={box}>
        <Scene3 shape={shape} reach={2.15} start={TURN} height={(w) => Math.min(520, w * 1.15)} label={`A braid with ${n} strands for the word ${good}. ${permText(perm)}`} />
      </div>
      <Legend>
        <Key colour={ROOTS[0]}>one strand for each root</Key>
        <Key colour="#64748b">bottom ring: the start. Top ring: the end</Key>
      </Legend>
      <DemoControls>
        <OptionGroup aria-label="Degree" value={n} onValueChange={(m) => { setN(m); set(m === 5 ? 'abcd' : m === 4 ? 'abcABC' : 'abAB', m); }} options={[3, 4, 5].map((v) => ({ value: v, label: `x^{${v}} − x + t` }))} />
        <TextField label={`Loops to run, one letter each: ${[...'abcd'.slice(0, n - 1)].join(', ')}. Capitals run backwards.`} value={text} onChange={(v) => set(v)} problem={'error' in problem ? problem.error : null} mono max={LAST + 4} />
        <div className="flex flex-wrap gap-2">
          {[['aA', 'there and back'], ['aa', 'twice'], ['aaa', 'three times'], ['abAB', 'a commutator'], ['aba', 'a, b, a'], ['bab', 'b, a, b']].map(([w, name]) => <ActionButton key={w} onClick={() => set(w)}><span className="font-mono">{w}</span>&nbsp;{name}</ActionButton>)}
        </div>
        <LabeledSlider label="Time" value={Math.round(now)} displayValue={`${Math.round(now)}%`} min={0} max={100} onValueChange={(v) => { setRunning(false); setNow(v); }} />
        <PlayButtons running={running} onToggle={() => { if (!running && now >= 100) setNow(0); setRunning(!running); }} />
        <Callout>
          {same
            ? word.length === 0 ? '' : sum !== 0
              ? <><strong>Every strand ends above its own start, and yet the strands are twisted.</strong> The swaps cancel, the crossings do not. Run {good} and the equation cannot tell that anything happened, but the braid can.</>
              : <><strong>Every strand ends above its own start.</strong> {good} moves no root in the end.</>
            : <><strong>{permText(perm)}.</strong> Follow a strand from the bottom ring to the top and you see where its root goes.</>}
        </Callout>
        <DemoNote>Height is time. Each level of the picture is the plane of complex numbers at that moment, and the strands never touch, because the loops keep away from the crosses. Turn the picture by dragging it.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
