'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { alike, allowed, catchRule, nameOf, readRule, type PairKind, type Two } from '@/lib/number-systems/pairs';
import { Callout, clamp, disc, fade, INK, Key, label, Legend, line, Pair, Panel, Row, Rows, SMALL, Stage, tags, TextField } from '../shared/kit';

const RULES: Record<PairKind, { name: string; rule: [string, string] }[]> = {
  quotient: [
    { name: 'Tops and bottoms added', rule: ['a+c', 'b+d'] },
    { name: 'Tops and bottoms multiplied', rule: ['a*c', 'b*d'] },
    { name: 'The school rule for +', rule: ['a*d+b*c', 'b*d'] },
    { name: 'Tops added, first bottom kept', rule: ['a+c', 'b'] },
    { name: 'Squares', rule: ['a^2', 'b^2'] },
  ],
  difference: [
    { name: 'Added place by place', rule: ['a+c', 'b+d'] },
    { name: 'Multiplied place by place', rule: ['a*c', 'b*d'] },
    { name: 'The true product', rule: ['a*c+b*d', 'a*d+b*c'] },
    { name: 'Swap the first', rule: ['b', 'a'] },
    { name: 'Squares', rule: ['a^2', 'b^2'] },
  ],
};
const write = (kind: PairKind, p: Two) => (kind === 'quotient' ? `${p[0]}/${p[1]}` : `${p[0]} − ${p[1]}`);
const say = (kind: PairKind, p: Two) => (allowed(kind, p) ? nameOf(kind, p) : 'nothing');
export function BrokenRuleDemo() {
  const [kind, setKind] = useState<PairKind>('quotient');
  const [first, setFirst] = useState('a+c');
  const [second, setSecond] = useState('b+d');
  const rule = useMemo(() => readRule(first, second), [first, second]);
  const good = !('problem' in rule);
  const found = useMemo(() => (good ? catchRule(kind, rule) : null), [kind, rule, good]);
  const hit = found?.caught ?? null;
  const show: { names: [Two, Two]; out: Two; }[] = hit ? [{ names: [hit.first[0], hit.second[0]], out: hit.results[0] }, { names: [hit.first[1], hit.second[1]], out: hit.results[1] }] : good ? (() => { const [p, r]: [Two, Two] = [[1, 2], [2, 3]]; const twice = (v: Two): Two => (kind === 'quotient' ? [2 * v[0], 2 * v[1]] : [v[0] + 2, v[1] + 2]); return [{ names: [p, r] as [Two, Two], out: rule.f(p, r) }, { names: [twice(p), twice(r)] as [Two, Two], out: rule.f(twice(p), twice(r)) }]; })() : [];
  const plot = (i: number) => (ctx: CanvasRenderingContext2D, w: number, h: number) => {
    const s = show[i];
    if (!s) return label(ctx, 'waiting for a rule', w / 2, h / 2, INK.dim, 'center');
    const top = Math.max(4, ...show.flatMap((t) => [...t.names, t.out]).flat().map(Math.abs));
    const u = Math.min(w - 40, h - 44) / (top + 0.7);
    const [X, Y] = [(v: number) => 24 + v * u, (v: number) => h - 26 - v * u];
    const ten = 10 ** Math.floor(Math.log10(top / 4));
    const step = Math.max(1, ten * (top / ten > 20 ? 5 : top / ten > 8 ? 2 : 1));
    for (let k = 0; k <= top; k += step) { line(ctx, X(k), Y(0), X(k), Y(top + 0.5), INK.grid); line(ctx, X(0), Y(k), X(top + 0.5), Y(k), INK.grid); label(ctx, String(k), X(k), Y(0) + 13, INK.dim, 'center', SMALL); if (k) label(ctx, String(k), X(0) - 6, Y(k), INK.dim, 'right', SMALL); }
    ctx.save();
    ctx.beginPath();
    ctx.rect(X(0) - 8, 0, w, Y(0) + 8);
    ctx.clip();
    const put = tags(ctx, w);
    for (const [v, c, thick] of [[s.names[0], INK.one, 2], [s.names[1], INK.two, 2], [s.out, INK.out, 4]] as const) {
      if (!allowed(kind, v)) continue;
      const far = 2 * top + 2;
      if (kind === 'quotient') { const l = Math.hypot(...v) || 1; const e = v[1] < 0 ? -1 : 1; line(ctx, X(0), Y(0), X((e * far * v[1]) / l), Y((e * far * v[0]) / l), fade(c, 0.6), thick); } else line(ctx, X(-far), Y(-far + v[0] - v[1]), X(far), Y(far + v[0] - v[1]), fade(c, 0.6), thick);
      disc(ctx, X(clamp(v[1], -1, top + 1)), Y(clamp(v[0], -1, top + 1)), thick + 3, c);
    }
    for (const [v, c] of [[s.out, INK.out], [s.names[0], INK.one], [s.names[1], INK.two]] as const) if (allowed(kind, v)) put(write(kind, v), X(v[1]) + 10, Y(v[0]) - 11, c, 'left', '600 13px ui-sans-serif, system-ui, sans-serif');
    ctx.restore();
  };
  return (
    <DemoFrame>
      <Pair>
        <Panel title="Two numbers, by one name each">
          <Stage height={(w) => Math.min(330, w)} label={show[0] ? `The rule gives ${say(kind, show[0].out)}` : 'No rule yet'} draw={plot(0)} />
        </Panel>
        <Panel title={hit?.nothing ? 'The same names' : 'The same two numbers, by other names'}>
          <Stage height={(w) => Math.min(330, w)} label={show[1] ? `The rule gives ${say(kind, show[1].out)}` : 'No rule yet'} draw={plot(1)} />
        </Panel>
      </Pair>
      <Legend>
        <Key colour={INK.one}>first number</Key>
        <Key colour={INK.two}>second number</Key>
        <Key colour={INK.out}>what your rule makes of them</Key>
      </Legend>
      <DemoControls>
        <OptionGroup aria-label="Kind of number" value={kind} onValueChange={setKind} options={[{ value: 'quotient' as PairKind, label: 'Fractions a/b and c/d' }, { value: 'difference' as PairKind, label: 'Differences a − b and c − d' }]} />
        <div className="grid grid-cols-2 gap-3">
          <TextField label={kind === 'quotient' ? 'New top' : 'New first number'} value={first} onChange={setFirst} max={30} mono />
          <TextField label={kind === 'quotient' ? 'New bottom' : 'New second number'} value={second} onChange={setSecond} max={30} mono />
        </div>
        {'problem' in rule ? <p className="text-sm text-rose-600 dark:text-rose-400" role="status">{rule.problem}</p> : null}
        <div className="flex flex-wrap gap-2">{RULES[kind].map((r) => <ActionButton key={r.name} onClick={() => { setFirst(r.rule[0]); setSecond(r.rule[1]); }}>{r.name}</ActionButton>)}</div>
        {hit ? (
          <Rows>
            <Row name={`${write(kind, hit.first[0])} with ${write(kind, hit.second[0])}`} tone="bad">gives {hit.nothing ? `(${hit.results[0].join(', ')}), which names no number` : say(kind, hit.results[0])}</Row>
            {hit.nothing ? null : <Row name={`${write(kind, hit.first[1])} with ${write(kind, hit.second[1])}`} tone="bad">gives {say(kind, hit.results[1])}</Row>}
          </Rows>
        ) : null}
        <Callout tone={hit ? 'rose' : good ? 'emerald' : undefined}>
          {!good ? 'Type a rule with the letters a, b, c and d.'
            : hit?.nothing ? <><strong>Caught.</strong> For these two numbers your rule ends up with a bottom of 0, and that is not a fraction.</>
              : hit ? <><strong>Caught.</strong> Both lines ask the same question, since {write(kind, hit.first[0])} = {write(kind, hit.first[1])} and {write(kind, hit.second[0])} = {write(kind, hit.second[1])}. Your rule gives {say(kind, hit.results[0])} the first time and {say(kind, hit.results[1])} the second. So it is a rule for pairs of whole numbers, and not for {kind === 'quotient' ? 'fractions' : 'integers'}.</>
                : <><strong>Not caught.</strong> {found?.tried.toLocaleString('en-US')} changes of name with small numbers never changed the answer. That is good evidence, though not a proof. Can you see a reason why the names should not matter?</>}
        </Callout>
        <DemoNote>The machine takes two numbers, writes each of them in all ways with whole numbers from 0 to 5, applies your rule and compares. It stops at the first contradiction. {good && show[0] && !hit && alike(kind, show[0].out, show[1].out) ? 'The pictures show one of the changes that it tried.' : ''} Write products with a star, as in a*d.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
