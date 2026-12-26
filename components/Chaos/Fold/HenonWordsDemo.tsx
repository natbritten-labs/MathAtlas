'use client';

import { useDeferredValue, useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { closedOrbits, EVERY_WORD_A, HENON_B, henonCloud, parseWord, rootWord, speak, spokenWords } from '@/lib/chaos/stretch';
import { arrow, Callout, chart, clamp, disc, fmt, INK, Key, LabeledSlider, Legend, Pair, Panel, Stage, TextField } from '../shared/kit';

const LIMIT = 9;
const LENGTHS = [1, 2, 3, 4, 5, 6, 7, 8];
/** Hénon's map is a horseshoe that is not quite finished: some words it can say, others not yet. */
export function HenonWordsDemo() {
  const [a, setA] = useState(1.4);
  const [text, setText] = useState('LRLRRR');
  const parsed = parseWord(text, 'LR', LIMIT);
  const word = typeof parsed === 'string' ? parsed : 'LRLRRR';
  const root = rootWord(word);
  const said = useMemo(() => speak(word, a), [word, a]);
  const cloud = useMemo(() => henonCloud(a, 7000), [a]);
  const slow = useDeferredValue(a);
  const counts = useMemo(() => LENGTHS.map((n) => ({ n, said: spokenWords(n, slow), all: closedOrbits(n) })), [slow]);
  const total = counts.reduce((s, c) => s + c.said.length, 0);
  const all = counts.reduce((s, c) => s + c.all, 0);
  /** The dial at which your word is first spoken, to about a thousandth. */
  const first = useMemo(() => {
    let [lo, hi] = [-0.4, 6.2];
    if (!speak(word, hi)) return null;
    for (let i = 0; i < 13; i++) {
      const m = (lo + hi) / 2;
      if (speak(word, m)) hi = m;
      else lo = m;
    }
    return hi;
  }, [word]);
  const reach = Math.max(1.5, 1.15 * (said ? Math.max(...said.xs.map(Math.abs)) : 0));
  const silent = counts.find((c) => c.said.length < c.all);
  return (
    <DemoFrame>
      <Pair>
        <Panel title="The map, and your word if it can say it">
          <Stage
            label="Attractor of Hénon's map with the closed orbit of the typed word"
            height={(w) => clamp(w * 0.85, 260, 380)}
            draw={(ctx, w, h) => {
              const c = chart(ctx, w, h, { x: [-reach, reach], y: [-reach * 0.32, reach * 0.32], xTicks: [-1, 0, 1], yTicks: [-0.4, 0, 0.4], xName: 'x', yName: 'y' });
              c.upright(0, INK.axis, [3, 4]);
              if (cloud) c.dust(cloud, 'rgba(56,189,248,0.6)', 1.2);
              if (!said) return;
              const pts = said.xs.map((x, i) => [c.X(x), c.Y(HENON_B * said.xs[(i + said.xs.length - 1) % said.xs.length])] as const);
              pts.forEach((p, i) => arrow(ctx, ...p, ...pts[(i + 1) % pts.length], 'rgba(232,121,249,0.5)', 1.2, 7));
              pts.forEach((p) => disc(ctx, ...p, 4.5, INK.one));
            }}
          />
        </Panel>
        <Panel title="Closed orbits it can say, by length">
          <Stage
            label="Number of closed orbits found for each length, compared with all words of that length"
            height={(w) => clamp(w * 0.85, 260, 380)}
            draw={(ctx, w, h) => {
              const c = chart(ctx, w, h, { x: [0.4, 8.6], y: [0, 32], xTicks: LENGTHS, yTicks: [0, 10, 20, 30], xName: 'letters in the word', yName: 'closed orbits' });
              for (const { n, said: s, all: k } of counts) {
                c.bar(n - 0.4, n + 0.4, k, 'rgba(248,250,252,0.16)');
                if (s.length) c.bar(n - 0.4, n + 0.4, s.length, INK.one);
              }
            }}
          />
        </Panel>
      </Pair>
      <DemoControls>
        <Legend>
          <Key colour={INK.crowd} dot>where the map settles</Key>
          <Key colour={INK.one} dot>spoken</Key>
          <Key colour="rgba(248,250,252,0.35)" dot>all the words there are</Key>
        </Legend>
        <TextField label={`Your word, up to ${LIMIT} letters L and R`} value={text} onChange={setText} problem={typeof parsed === 'string' ? null : parsed.problem} mono />
        <LabeledSlider label="Dial a" value={a} min={0.2} max={6.2} step={0.01} displayValue={fmt(a)} onValueChange={setA} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setA(1.4)}>Hénon’s choice, 1.4</ActionButton>
          <ActionButton onClick={() => setA(6)}>A full horseshoe, 6</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={`${total} of ${all}`} label="words of up to 8 letters are spoken" />
          <DemoStat value={first === null ? '—' : first < -0.35 ? 'always' : fmt(first)} label={`${root} is first spoken at about a =`} />
        </div>
        <Callout>
          {said
            ? `Yes: there is a closed orbit that goes ${word}, left and right of the middle in that order. Once round it multiplies a small error by ${said.stretch < 1e4 ? fmt(said.stretch, said.stretch < 10 ? 2 : 0) : 'more than ten thousand'}${said.stretch > 1 ? ', so nothing stays on it by itself' : ', so it draws its neighbours in'}.`
            : `No closed orbit spells ${root} at a = ${fmt(a)}. The fold does not reach far enough yet.${first !== null ? ` Turn the dial up to about ${fmt(first)}.` : ''}`}{' '}
          {silent
            ? cloud
              ? 'A list of the words that are missing is as good as a fingerprint of the map.'
              : 'Almost every start now runs away, but the closed orbits remain.'
            : 'All words up to 8 letters are spoken: this is a complete horseshoe. Almost every start runs away, and the dust that stays can say anything.'}
        </Callout>
        <DemoNote>Rule: x → 1 − a x² + y, y → 0.3 x. The orbits are found by a relaxation method of Biham and Wenzel (1989), which is reliable here but not a proof. From a ≈ {fmt(EVERY_WORD_A)} on it is proved that every word is spoken.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
