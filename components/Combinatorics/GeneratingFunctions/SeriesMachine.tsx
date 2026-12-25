'use client';

import React, { useDeferredValue, useMemo, useRef, useState } from 'react';
import { MathText } from '@/components/shared/MathText';
import { ActionButton, DemoControls, DemoFrame } from '@/components/shared/DemoControls';
import { full, show } from '@/lib/combinatorics/exact';
import { listObjects, thingText } from '@/lib/combinatorics/objects';
import { closedForm, countSpec, equationText, growth, guessEquation, guessRecurrence, observedRate, readSpec } from '@/lib/combinatorics/series';
import { polyText } from '@/lib/combinatorics/poly';
import { DemoCallout, INK, Stage, Stepper, TextField, Words, clamp, several } from '../shared/kit';

const TERMS = 48;
const PRESETS: { name: string; rule: string; about: string }[] = [
  { name: 'Trees in the plane', rule: 'T = Z * Seq(T)', about: 'A tree is a root and a list of smaller trees.' },
  { name: 'Binary trees', rule: 'B = 1 + Z * B * B', about: 'A binary tree is nothing at all, or a node with a binary tree on each side.' },
  { name: 'Strips of 1s and 2s', rule: 'F = Seq(Z + Z^2)', about: 'A strip is a list of tiles of length one or two.' },
  { name: 'Mountain paths with flats', rule: 'M = 1 + Z*M + Z^2*M*M', about: 'A path is empty, or a flat step and a path, or an arch with a path under it and one after it.' },
  { name: 'Partitions', rule: 'P = Set(Z * Seq(Z))', about: 'A partition is a set of parts in no order, repeats allowed, and a part is a run of at least one unit. Their number grows more slowly than any rate to the power n, so with more terms the circle would creep out to radius 1.' },
  { name: 'Two-coloured necklaces', rule: 'N = Cyc(2Z)', about: 'A necklace is a ring of beads in two colours that may be turned.' },
  { name: 'Trees with no order', rule: 'R = Z * Set(R)', about: 'A root with a set of smaller trees, so that branches may be swapped.' },
  { name: 'Ways to bracket', rule: 'S = Z + S * S * Seq(S)', about: 'A letter, or a bracket round two or more smaller things.' },
];
const PARTS = [
  { text: 'Z', says: 'one unit' }, { text: ' + ', says: 'or' }, { text: ' * ', says: 'and then' }, { text: '1', says: 'the empty object' },
  { text: 'Seq( )', says: 'a list of' }, { text: 'Set( )', says: 'a set of, repeats allowed' }, { text: 'Distinct( )', says: 'a set of, no repeats' }, { text: 'Cyc( )', says: 'a ring of' },
];

/** Reads a rule for building objects, counts them, and looks behind the numbers for a formula, a recurrence and the growth rate. */
export function SeriesMachine() {
  const [text, setText] = useState(PRESETS[0].rule);
  const [size, setSize] = useState(4);
  const [probe, setProbe] = useState<[number, number]>([0.6, 0.5]);
  const input = useRef<HTMLDivElement>(null);
  const rule = useDeferredValue(text);

  const { ok, error } = useMemo(() => {
    const spec = readSpec(rule);
    if (!spec.ok) return { ok: null, error: spec.error };
    const counted = countSpec(spec.value, TERMS);
    if (!counted.ok) return { ok: null, error: counted.error };
    const a = counted.value;
    const last = a.findLastIndex((v) => v !== BigInt(0));
    const equation = guessEquation(a);
    const closed = equation && closedForm(equation, a);
    const grown = closed && last >= 8 ? growth(closed, a) : null;
    return { ok: { spec: spec.value, a, last, equation, closed, grown, measured: observedRate(a), recurrence: guessRecurrence(a) }, error: null };
  }, [rule]);
  const name = ok ? ok.spec.names[0] : 'F';
  const shownSize = clamp(size, 0, 8);
  const things = useMemo(() => (ok && ok.a[shownSize] <= BigInt(400) ? listObjects(ok.spec, shownSize) : null), [ok, shownSize]);
  const finite = ok !== null && ok.last < TERMS - 12;
  const rate = finite ? null : ok?.grown?.rate ?? ok?.measured ?? null;
  const radius = rate ? 1 / rate : null;
  const [zx, zy] = [probe[0] * (radius ?? 1), probe[1] * (radius ?? 1)];
  const inside = finite || Math.hypot(...probe) < 1;

  const sums = useMemo(() => {
    if (!ok) return [];
    const out: [number, number][] = [];
    let [px, py, sx, sy] = [1, 0, 0, 0];
    for (const c of ok.a) {
      const v = Number(c);
      [sx, sy] = [sx + v * px, sy + v * py];
      out.push([sx, sy]);
      [px, py] = [px * zx - py * zy, px * zy + py * zx];
    }
    return out;
  }, [ok, zx, zy]);

  const insertPart = (part: string) => {
    const el = input.current?.querySelector('input');
    const at = el?.selectionStart ?? text.length;
    const to = el?.selectionEnd ?? at;
    const next = `${text.slice(0, at)}${part}${text.slice(to)}`;
    if (next.length > 160) return;
    setText(next);
    const caret = at + (part.includes('( )') ? part.indexOf('(') + 1 : part.length);
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(caret, caret + (part.includes('( )') ? 1 : 0));
    });
  };
  const nudge = (e: React.KeyboardEvent) => {
    const d = ({ ArrowLeft: [-0.05, 0], ArrowRight: [0.05, 0], ArrowUp: [0, 0.05], ArrowDown: [0, -0.05] } as Record<string, [number, number]>)[e.key];
    if (!d) return;
    e.preventDefault();
    setProbe(([x, y]) => [clamp(x + d[0], -1.6, 1.6), clamp(y + d[1], -1.6, 1.6)]);
  };
  const preset = PRESETS.find((p) => p.rule === text);
  const plane = useRef({ x: 0, y: 0, k: 1 });
  const steps = ok ? ok.a.slice(0, 13) : [];
  return (
    <DemoFrame>
      <DemoControls className="border-b">
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => <ActionButton key={p.name} onClick={() => setText(p.rule)} disabled={p.rule === text}>{p.name}</ActionButton>)}
        </div>
        <div ref={input}>
          <TextField label="The rule: what is an object made of?" value={text} onChange={setText} maxLength={160} error={error} className="[&_input]:!text-base" />
        </div>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Parts to put into the rule">
          {PARTS.map((p) => (
            <button key={p.text} type="button" title={p.says} aria-label={`Insert ${p.text.replace('( )', '').trim()}: ${p.says}`} onClick={() => insertPart(p.text)} className="min-h-9 rounded-md border bg-background px-2.5 py-1 text-left hover:bg-accent">
              <span className="font-mono text-sm text-foreground">{p.text.trim()}</span> <span className="text-xs text-muted-foreground">{p.says}</span>
            </button>
          ))}
        </div>
      </DemoControls>
      {ok && (
        <>
          <div className="overflow-x-auto px-4 py-3" style={{ background: INK.background }}>
            <table className="font-mono text-sm tabular-nums" aria-label={`How many objects of each size: ${steps.map(String).join(', ')}`}>
              <tbody>
                <tr style={{ color: INK.dim }}><th className="pr-4 text-left font-sans text-xs font-normal">size</th>{steps.map((_, n) => <td key={n} className="px-2 text-right">{n}</td>)}</tr>
                <tr style={{ color: INK.main }}><th className="pr-4 text-left font-sans text-xs font-normal">how many</th>{steps.map((v, n) => <td key={n} className="px-2 text-right font-bold"><MathText>{show(v, 9)}</MathText></td>)}</tr>
              </tbody>
            </table>
          </div>
          <div className="grid md:grid-cols-2">
            <Stage<true>
              height={(w) => Math.min(w, 380)}
              label={`The plane of the number z. ${radius ? `The series converges inside a circle of radius ${radius.toFixed(4)}.` : ''} z is at ${zx.toFixed(3)}, ${zy.toFixed(3)}; arrow keys move it.`}
              onKeyDown={nudge}
              drag={{
                start: (x, y) => {
                  const p = plane.current;
                  setProbe([clamp((x - p.x) / p.k, -1.6, 1.6), clamp((p.y - y) / p.k, -1.6, 1.6)]);
                  return true;
                },
                move: (x, y) => {
                  const p = plane.current;
                  setProbe([clamp((x - p.x) / p.k, -1.6, 1.6), clamp((p.y - y) / p.k, -1.6, 1.6)]);
                },
              }}
            >
              {(w, h) => {
                const k = (Math.min(w, h) / 2 - 8) / 1.7;
                const [cx, cy] = [w / 2, h / 2];
                plane.current = { x: cx, y: cy, k };
                const unit = k / (radius ?? 1);
                const walls = finite ? [] : (ok.grown?.walls ?? []).filter(([x, y]) => Math.abs(x) * unit < w / 2 - 8 && Math.abs(y) * unit < h / 2 - 8);
                return (
                  <>
                    <line x1={0} y1={cy} x2={w} y2={cy} stroke={INK.grid} />
                    <line x1={cx} y1={0} x2={cx} y2={h} stroke={INK.grid} />
                    {radius && <circle cx={cx} cy={cy} r={k} fill={INK.goodSoft} fillOpacity={0.35} stroke={INK.good} strokeDasharray="6 5" strokeWidth={1.5} />}
                    {radius && <Words x={cx} y={cy - k - 11} size={12} colour={INK.good}>{`radius ${radius.toFixed(4)}${ok.grown ? '' : ', estimated'}`}</Words>}
                    {walls.map(([x, y], i) => {
                      const [px, py] = [cx + x * unit, cy - y * unit];
                      const near = ok.grown!.at.some(([a, b]) => a === x && b === y);
                      return <path key={i} d={`M${px - 6},${py - 6}l12,12m0,-12l-12,12`} stroke={near ? INK.warn : INK.muted} strokeWidth={near ? 3.5 : 2} />;
                    })}
                    <line x1={cx} y1={cy} x2={cx + probe[0] * k} y2={cy - probe[1] * k} stroke={INK.point} strokeWidth={1.5} />
                    <circle cx={cx + probe[0] * k} cy={cy - probe[1] * k} r={9} fill={INK.point} stroke={INK.background} strokeWidth={2} />
                    <Words x={cx + probe[0] * k} y={cy - probe[1] * k + (probe[1] < -1.2 ? -20 : 20)} size={14} bold colour={INK.point}>z</Words>
                    <Words x={10} y={14} anchor="start" size={11} colour={INK.dim}>where z is</Words>
                  </>
                );
              }}
            </Stage>
            <Stage height={(w) => Math.min(w, 380)} label={`The partial sums of the series at z, ${inside ? 'closing in on a value' : 'flying apart'}`}>
              {(w, h) => {
                // Fit the whole walk when it settles; only its beginning when it flies apart.
                const fit = sums.slice(0, inside ? sums.length : 9);
                const xs = [0, ...fit.map((p) => p[0])];
                const ys = [0, ...fit.map((p) => p[1])];
                const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
                const k = Math.min((w - 60) / Math.max(1e-9, x1 - x0), (h - 80) / Math.max(1e-9, y1 - y0), (h - 80) / Math.max(1e-9, 0.35 * (x1 - x0)));
                const at = ([x, y]: readonly [number, number]) => [clamp(w / 2 + (x - (x0 + x1) / 2) * k, -4e3, 4e3), clamp(h / 2 + 6 - (y - (y0 + y1) / 2) * k, -4e3, 4e3)];
                const pts = [[0, 0] as [number, number], ...sums].map(at);
                const end = pts[pts.length - 1];
                return (
                  <>
                    <polyline points={pts.map((p) => p.join()).join(' ')} fill="none" stroke={INK.other} strokeWidth={2} strokeLinejoin="round" />
                    {pts.slice(0, 14).map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i ? 3 : 4.5} fill={i ? INK.other : INK.exact} />)}
                    {inside && <circle cx={end[0]} cy={end[1]} r={7} fill={INK.good} stroke={INK.background} strokeWidth={2} />}
                    <Words x={pts[0][0]} y={pts[0][1] + (pts[0][1] > h - 30 ? -15 : 15)} size={11} colour={INK.dim}>0</Words>
                    <Words x={10} y={14} anchor="start" size={11} colour={INK.dim}>{`${name}(z), added up term by term`}</Words>
                    <Words x={w - 10} y={h - 12} anchor="end" size={12} colour={inside ? INK.good : INK.warn}>{inside ? `${end && `${sums[sums.length - 1][0].toFixed(3)} ${sums[sums.length - 1][1] < 0 ? '−' : '+'} ${Math.abs(sums[sums.length - 1][1]).toFixed(3)}i`}` : 'no limit'}</Words>
                  </>
                );
              }}
            </Stage>
          </div>
        </>
      )}
      <DemoControls>
        {ok && (
          <>
            <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
              <Finding title="Equation that fits every term">{ok.equation ? equationText(ok.equation, name) : 'none of degree up to 3'}</Finding>
              <Finding title="Solved">{ok.closed ? (ok.closed.form ? `${name}(z) = ${ok.closed.form}` : 'of degree 3, with no short formula') : '—'}</Finding>
              <Finding title="Recurrence">{ok.recurrence ? recurrenceText(ok.recurrence) : 'none with few terms'}</Finding>
              <Finding title="Growth">{finite ? 'only finitely many objects' : rate ? `about ${Number(rate.toFixed(ok.grown ? 5 : 2))}^{n}${ok.grown ? '' : ', judged from the first terms'}` : 'too slow to judge'}</Finding>
            </dl>
            <div className="space-y-2">
              <Stepper label="Write out size" value={shownSize} min={0} max={8} onChange={setSize} />
              <div className="max-h-44 overflow-y-auto rounded-md border bg-background p-2 font-mono text-sm leading-7" tabIndex={0} role="group" aria-label={`Objects of size ${shownSize}`}>
                {things === null ? `${full(ok.a[shownSize])} objects, too many to write out` : things.length === 0 ? 'none of this size' : things.map((t, i) => <span key={i} className="mr-2 inline-block rounded bg-accent px-1.5">{thingText(t) || 'empty'}</span>)}
              </div>
            </div>
          </>
        )}
        <DemoCallout>
          {!ok
            ? 'The machine needs a rule it can read. The first name on the first line is what it counts.'
            : `${preset ? `${preset.about} ` : ''}${
                finite
                  ? `The rule stops by itself: there are ${several(ok.a.filter((v) => v > BigInt(0)).length, 'size')} with any objects at all.`
                  : !inside
                    ? 'z is outside the circle, and the sums run away. Pull it back in and they settle.'
                    : ok.grown
                      ? 'Inside the circle the sums settle. The circle reaches exactly to the nearest cross, where the solved formula breaks down, and one over its radius is the growth rate.'
                      : 'Inside the circle the sums settle. The machine found no equation here, so the circle is only an estimate from the first terms.'
              }`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}

function Finding({ title, children }: { title: string; children: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-muted-foreground">{title}</dt>
      <dd className="overflow-x-auto whitespace-nowrap py-0.5 font-mono text-sm text-foreground"><MathText>{children}</MathText></dd>
    </div>
  );
}

/** q₀(n) a(n) + q₁(n) a(n+1) + … = 0 written with the newest term alone. */
function recurrenceText(q: readonly (readonly bigint[])[]): string {
  const r = q.length - 1;
  const term = (i: number) => `a(n${i ? ` + ${i}` : ''})`;
  const factor = (p: readonly bigint[]) => {
    if (p.length === 1) return p[0] === BigInt(1) ? '' : `${p[0]} `;
    // Highest power first, as one writes a polynomial in n.
    const t = p.map((c, k) => ({ c, k })).filter(({ c }) => c !== BigInt(0)).reverse().map(({ c, k }, i) => {
      const body = polyText([...new Array<bigint>(k).fill(BigInt(0)), c < BigInt(0) ? -c : c], 'n');
      return i ? ` ${c < BigInt(0) ? '−' : '+'} ${body}` : `${c < BigInt(0) ? '−' : ''}${body}`;
    });
    return t.length === 1 ? `${t[0]} ` : `(${t.join('')}) `;
  };
  let out = '';
  for (let i = r - 1; i >= 0; i--) {
    if (!q[i].length) continue;
    // Moved to the other side, every sign flips.
    const lead = -q[i][q[i].length - 1];
    const p = q[i].map((c) => (lead < BigInt(0) ? c : -c));
    out += `${out ? (lead < BigInt(0) ? ' − ' : ' + ') : lead < BigInt(0) ? '−' : ''}${factor(p)}${term(i)}`;
  }
  return `${factor(q[r])}${term(r)} = ${out || '0'}`;
}
