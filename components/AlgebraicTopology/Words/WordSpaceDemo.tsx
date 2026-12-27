'use client';

import { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { abelianise, enumerateCosets, formatAbelian, parseWord } from '@/lib/poincare/groups';
import { arrow, Callout, INK, Key, label, Legend, LETTER, Pair, Panel, plural, Scene3, Stage, wordText, type Shape3 } from '../shared/kit';

const NAMES = ['a', 'b'];
const PRESETS: { id: string; name: string; words: [string, string]; note: string }[] = [
  { id: 'quaternion', name: 'a² = b² = (ab)²', words: ['a a b^-1 b^-1', 'a b a b^-1'], note: 'Eight elements: the quaternion units 1, i, j, k and their negatives, with a = i and b = j.' },
  { id: 'triangle', name: 'The search gives up', words: ['a a a', 'a b a b'], note: 'One look by hand settles what the search cannot: with c = ab the rules say a³ = 1 and c² = 1 and nothing links the two, so words like acacac… never end. The group is infinite.' },
  { id: 'torus', name: 'Torus', words: ['a b a^-1 b^-1', ''], note: 'The disc says ab = ba and nothing more. Its space is the torus.' },
  { id: 'klein', name: 'Klein bottle', words: ['a b a b^-1', ''], note: 'Here going along b turns a round. Its space is the Klein bottle.' },
  { id: 'clock', name: 'Clock with seven hours', words: ['a a a a a a a', 'b a^-1 a^-1'], note: 'The second disc makes b the same as a², so b is not needed.' },
  { id: 'nothing', name: 'Looks full, is empty', words: ['a b a^-1 b^-1 b^-1', 'b a b^-1 a^-1 a^-1'], note: 'Two loops, two discs, and it is not easy to see by eye that every loop can be shrunk.' },
];
const LIMIT = 3000;
const SHOWN = 130;
/** A springy layout: neighbours pull, all others push. */
function layout(table: readonly (readonly number[])[]): number[][] {
  const n = table.length;
  const p = Array.from({ length: n }, (_, i) => {
    const y = 1 - (2 * (i + 0.5)) / n;
    const a = i * 2.39996;
    return [Math.sqrt(1 - y * y) * Math.cos(a), y, Math.sqrt(1 - y * y) * Math.sin(a)];
  });
  const rounds = n > 60 ? 120 : 260;
  for (let r = 0; r < rounds; r++) {
    const f = p.map((v) => v.map((x) => -0.02 * x));
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      const d = p[i].map((v, k) => v - p[j][k]);
      const q = 0.09 / n / (d[0] ** 2 + d[1] ** 2 + d[2] ** 2 + 0.01);
      for (let k = 0; k < 3; k++) {
        f[i][k] += q * d[k];
        f[j][k] -= q * d[k];
      }
    }
    table.forEach((row, i) => row.forEach((j, c) => {
      if (c % 2 || j === i) return;
      for (let k = 0; k < 3; k++) {
        const d = 0.12 * (p[j][k] - p[i][k]);
        f[i][k] += d;
        f[j][k] -= d;
      }
    }));
    const step = 1.2 * (1 - r / rounds) + 0.1;
    p.forEach((v, i) => v.forEach((_, k) => (v[k] += step * Math.max(-0.15, Math.min(0.15, f[i][k])))));
  }
  const far = Math.max(1e-6, ...p.map((v) => Math.hypot(...v)));
  return p.map((v) => v.map((x) => x / far));
}
/** Glue discs along words and see which group is left. */
export function WordSpaceDemo() {
  const [id, setId] = useState('quaternion');
  const [text, setText] = useState<[string, string]>(PRESETS[0].words);
  const parsed = useMemo(() => text.map((t) => (t.trim() ? parseWord(t, NAMES) : { word: [] as number[] })), [text]);
  const words = useMemo(() => parsed.flatMap((p) => ('word' in p && p.word.length && p.word.length <= 40 ? [p.word] : [])), [parsed]);
  const errors = parsed.flatMap((p, i) => ('error' in p ? [`Word ${i + 1}: ${p.error}`] : p.word.length > 40 ? [`Word ${i + 1} is longer than 40 letters.`] : []));
  const presentation = useMemo(() => ({ generators: NAMES, relators: words }), [words]);
  const group = useMemo(() => enumerateCosets(presentation, [], LIMIT), [presentation]);
  const flat = useMemo(() => abelianise(presentation), [presentation]);
  const infinite = flat.rank > 0;
  const small = group.index !== null && group.index <= SHOWN;
  // Where there is no finite picture of the group itself, show one of its finite images.
  const shadow = useMemo(() => {
    if (small) return null;
    const five = Array.from({ length: 5 }, () => 1);
    return enumerateCosets({ generators: NAMES, relators: [...words, [1, 2, -1, -2], five, five.map(() => 2)] }, [], LIMIT);
  }, [small, words]);
  const table = useMemo(() => ((small ? group : shadow)?.table ?? [[0, 0, 0, 0]]).map((r) => Array.from(r)), [small, group, shadow]);
  const places = useMemo(() => layout(table), [table]);
  const shape = useMemo((): Shape3 => ({
    rods: table.flatMap((row, i) => row.flatMap((j, c) => {
      if (c % 2 || j === i) return [];
      const [p, q] = [places[i], places[j]];
      const mid = p.map((v, k) => v + 0.55 * (q[k] - v));
      const tip = p.map((v, k) => v + 0.68 * (q[k] - v));
      return [{ from: p, to: q, colour: LETTER[c / 2], r: 0.011 }, { from: mid, to: tip, colour: LETTER[c / 2], r: 0.028 }];
    })),
    balls: places.map((p, i) => ({ at: p, colour: i ? '#fecdd3' : INK.law, r: i ? 0.035 : 0.06 })),
  }), [table, places]);
  const set = (i: number, v: string) => {
    setId('');
    setText((t) => t.map((x, j) => (j === i ? v : x)) as [string, string]);
  };
  const same = text.join('|') === PRESETS.find((p) => p.id === id)?.words.join('|');
  return (
    <DemoFrame>
      <Pair>
        <Panel title="Two loops, and discs glued along words in them">
          <Stage
            label={`Discs with rims ${words.map((w) => wordText(w, 'ab')).join(' and ') || 'none'}`}
            height={(w) => Math.min(400, Math.max(280, w * 0.86))}
            draw={(ctx, w, h) => {
              const petal = Math.min(40, w * 0.11);
              const y0 = petal + 14;
              [-1, 1].forEach((s, i) => {
                ctx.strokeStyle = LETTER[i];
                ctx.lineWidth = 4;
                ctx.beginPath();
                ctx.arc(w / 2 + s * petal, y0, petal, 0, 2 * Math.PI);
                ctx.stroke();
                label(ctx, NAMES[i], w / 2 + s * petal, y0, LETTER[i], 'center');
              });
              ctx.fillStyle = INK.law;
              ctx.beginPath();
              ctx.arc(w / 2, y0, 5, 0, 2 * Math.PI);
              ctx.fill();
              if (!words.length) return label(ctx, 'No discs: nothing holds the loops together', w / 2, h * 0.65, INK.dim, 'center');
              const r = Math.min((h - 2 * petal - 70) / 2, w / (2.6 * words.length));
              words.forEach((word, k) => {
                const [X, Y] = [(w * (k + 0.5)) / words.length, h - r - 24];
                const at = (t: number, q = r): [number, number] => [X + q * Math.sin(2 * Math.PI * t), Y - q * Math.cos(2 * Math.PI * t)];
                ctx.fillStyle = INK.spaceSoft;
                ctx.beginPath();
                ctx.arc(X, Y, r, 0, 2 * Math.PI);
                ctx.fill();
                word.forEach((x, i) => {
                  const [s, e] = [i / word.length, (i + 1) / word.length];
                  const colour = LETTER[Math.abs(x) - 1];
                  ctx.strokeStyle = colour;
                  ctx.lineWidth = 4;
                  ctx.beginPath();
                  ctx.arc(X, Y, r, 2 * Math.PI * s - Math.PI / 2, 2 * Math.PI * e - Math.PI / 2);
                  ctx.stroke();
                  const m = (s + e) / 2;
                  const d = (0.012 * Math.sign(x) * 8) / Math.max(4, word.length);
                  arrow(ctx, ...at(m - d), ...at(m + d), colour, 3, 11);
                  if (word.length <= 14) label(ctx, NAMES[Math.abs(x) - 1], ...at(m, r + 13), colour, 'center');
                });
              });
            }}
          />
        </Panel>
        <Panel title={small ? `All ${group.index} classes of loops, and how a and b lead from one to the next` : 'A finite shadow of the group: ab = ba, and fifth powers set to 1'}>
          <Scene3 shape={shape} reach={1.25} spin label="The group as a network" height={(w) => Math.min(400, Math.max(280, w * 0.86))} />
        </Panel>
      </Pair>
      <DemoControls>
        <OptionGroup aria-label="Ready-made words" value={id} onValueChange={(v) => { setId(v); setText(PRESETS.find((p) => p.id === v)!.words); }} options={PRESETS.map((p) => ({ value: p.id, label: p.name }))} />
        <div className="grid gap-3 sm:grid-cols-2">
          {text.map((t, i) => (
            <label key={i} className="block text-xs text-muted-foreground">
              Rim of disc {i + 1}
              <input value={t} maxLength={80} onChange={(e) => set(i, e.target.value)} spellCheck={false} autoCapitalize="none" placeholder="no disc" className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2 font-mono text-base text-foreground sm:text-sm" />
            </label>
          ))}
        </div>
        {errors.length > 0 && <p role="alert" className="text-xs text-orange-400">{errors.join(' ')}</p>}
        <Legend><Key colour={LETTER[0]}>a</Key><Key colour={LETTER[1]}>b</Key><Key colour={INK.law} dot>the loop that can be shrunk</Key></Legend>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={group.index !== null ? group.index : infinite ? 'infinite' : 'not known'} label="elements in the group of loops" />
          <DemoStat value={formatAbelian(flat)} label="the same group once order is forgotten: H₁" tone="amber" />
        </div>
        <Callout>
          {same && PRESETS.find((p) => p.id === id)!.note}{' '}
          {group.index !== null ? (group.index === 1 ? 'Only one class is left: every loop here can be shrunk.' : `Every loop is one of ${group.index} up to bending.`) : infinite ? 'There is no end to the group, because even with the order of letters forgotten something infinite is left.' : `The search was stopped after ${LIMIT.toLocaleString('en-US')} classes. It may be that the group is infinite, or that it needs a longer search. The program cannot tell which, and no program can in general.`}
        </Callout>
        <DemoNote>Write <code>a b a^-1 b^-1</code>, or use capitals for inverses: a b A B. {plural(words.length, 'disc')} now. The classes are found by Todd and Coxeter’s method of 1936. That there is no method for all cases was proved by Pyotr Novikov in 1955 and William Boone in the years after.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
