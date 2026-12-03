'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoStat } from '@/components/shared/DemoControls';
import { factorise, kasiskiLengths, repeatedFragments, type Fragment } from '@/lib/crypto/vigenere';
import { RunText } from '../Classical/shared';
import { INK, MONO, drawAxes, label, makePlot, useCanvas } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { MAX_KEY_LENGTH, grouped } from './shared';

/**
 * Kasiski's method on the ciphertext alone. Repeated fragments are shaded in the ciphertext; choosing one
 * lights its occurrences and lists the distances between them, factorised. The chart counts, for each
 * candidate length, how many of all the distances it divides, against how many a random distance would.
 */

const CHIPS = 24;

function Factorisation({ n }: { n: number }) {
  const f = factorise(n);
  if (f.length === 0) return <>{n}</>;
  return (
    <>
      {n} ={' '}
      {f.map(([p, e], i) => (
        <React.Fragment key={p}>
          {i > 0 && ' × '}
          {p}
          {e > 1 && <sup>{e}</sup>}
        </React.Fragment>
      ))}
    </>
  );
}

export function KasiskiPanel({ cipherLetters, trueLength }: { cipherLetters: string; trueLength: number | null }) {
  const fragments = useMemo(() => repeatedFragments(cipherLetters, 3, 200), [cipherLetters]);
  const ranked = useMemo(() => kasiskiLengths(fragments, MAX_KEY_LENGTH), [fragments]);
  const [chosen, setChosen] = useState<string | null>(null);
  const selected: Fragment | null = fragments.find((f) => f.text === chosen) ?? fragments[0] ?? null;

  const byLength = useMemo(() => {
    const out = new Map<number, { divides: number; chance: number }>();
    for (const c of ranked) out.set(c.length, c);
    return out;
  }, [ranked]);
  const totalDistances = useMemo(() => fragments.reduce((s, f) => s + f.distances.length, 0), [fragments]);
  const best = ranked[0]?.length ?? null;

  // Shading: 1 = part of some repeat, 2 = part of the chosen one.
  const marks = useMemo(() => {
    const m = new Uint8Array(cipherLetters.length);
    for (const f of fragments) for (const p of f.positions) for (let i = 0; i < f.text.length; i++) m[p + i] = Math.max(m[p + i], 1);
    if (selected) for (const p of selected.positions) for (let i = 0; i < selected.text.length; i++) m[p + i] = 2;
    return m;
  }, [cipherLetters, fragments, selected]);
  const layout = useMemo(() => grouped(cipherLetters), [cipherLetters]);
  const letterOfChar = useMemo(() => {
    const out = new Int32Array(layout.text.length).fill(-1);
    layout.at.forEach((c, i) => (out[c] = i));
    return out;
  }, [layout]);

  const dividesAll = (L: number) => !!selected && selected.distances.every((d) => d % L === 0);

  const ref = useCanvas(
    (ctx, w, h) => {
      if (ranked.length === 0) {
        label(ctx, 'No fragment of three or more letters repeats: Kasiski has nothing to measure.', w / 2, h / 2, INK.dim, 'center');
        return;
      }
      let top = 1;
      for (const c of ranked) top = Math.max(top, c.divides);
      top = Math.ceil(top * 1.1);
      const plot = makePlot(w, h, [1.5, MAX_KEY_LENGTH + 0.5], [0, top], { left: 40, right: 10, top: 18, bottom: 36 });
      const narrow = w < 460;
      const xTicks: number[] = [];
      for (let L = 2; L <= MAX_KEY_LENGTH; L++) if (!narrow || L % 2 === 0) xTicks.push(L);
      const yStep = top > 60 ? 20 : top > 24 ? 10 : top > 10 ? 5 : top > 4 ? 2 : 1;
      const yTicks: number[] = [];
      for (let t = 0; t <= top; t += yStep) yTicks.push(t);
      drawAxes(ctx, plot, xTicks, yTicks, { xLabel: 'candidate key length', yLabel: 'distances it divides' });
      const bw = plot.width / (MAX_KEY_LENGTH - 1);
      for (let L = 2; L <= MAX_KEY_LENGTH; L++) {
        const c = byLength.get(L);
        if (!c) continue;
        const x = plot.x(L) - bw * 0.32;
        const y = plot.y(c.divides);
        ctx.fillStyle = L === best ? INK.attack : 'rgba(248, 113, 113, 0.4)';
        ctx.fillRect(x, y, bw * 0.64, plot.y(0) - y);
        if (dividesAll(L)) {
          ctx.strokeStyle = INK.accent;
          ctx.lineWidth = 2;
          ctx.strokeRect(x - 1, y - 1, bw * 0.64 + 2, plot.y(0) - y + 1);
        }
        // What a random distance would give.
        ctx.strokeStyle = INK.measured;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x - 2, plot.y(c.chance));
        ctx.lineTo(x + bw * 0.64 + 2, plot.y(c.chance));
        ctx.stroke();
        if (trueLength === L) label(ctx, '▲', plot.x(L), plot.y(0) - 7, INK.key, 'center');
      }
      if (best !== null) {
        const c = byLength.get(best)!;
        label(ctx, `best: ${best}`, plot.x(best), Math.max(plot.top + 6, plot.y(c.divides) - 10), INK.attack, 'center', MONO);
      }
    },
    [ranked, byLength, best, selected, trueLength],
  );

  return (
    <div className="space-y-3">
      <div>
        <div className="mb-1 text-[10px] uppercase tracking-wide text-muted-foreground">Ciphertext: all Eve has ({cipherLetters.length.toLocaleString('en-GB')} letters, in fives)</div>
        <div className="relative max-h-48 overflow-y-auto whitespace-pre-wrap break-all rounded-lg border border-border/60 p-3 font-mono text-[13px] leading-relaxed" style={{ color: INK.cipher }}>
          {cipherLetters ? (
            <RunText
              text={layout.text}
              styleOf={(c) => {
                const i = letterOfChar[c];
                return i < 0 ? 'gap' : marks[i] === 2 ? 'sel' : marks[i] === 1 ? 'rep' : 'off';
              }}
              styles={{
                sel: { background: INK.accent, color: INK.background, fontWeight: 700 },
                rep: { background: INK.cipherSoft },
                off: {},
                gap: {},
              }}
            />
          ) : (
            <span className="text-muted-foreground">(no ciphertext: the message has no letters)</span>
          )}
        </div>
      </div>
      {fragments.length > 0 && (
        <div>
          <div className="mb-1 text-xs text-muted-foreground">Repeated fragments, longest first (tap one):</div>
          <div className="flex flex-wrap gap-1.5">
            {fragments.slice(0, CHIPS).map((f) => {
              const on = selected?.text === f.text;
              return (
                <button
                  key={f.text}
                  type="button"
                  onClick={() => setChosen(f.text)}
                  aria-pressed={on}
                  className="rounded-md border px-2 py-0.5 font-mono text-xs"
                  style={on ? { background: INK.accent, color: INK.background, borderColor: INK.accent } : { color: INK.cipher }}
                >
                  {f.text} ×{f.positions.length}
                </button>
              );
            })}
            {fragments.length > CHIPS && <span className="self-center text-xs text-muted-foreground">and {fragments.length - CHIPS} more</span>}
          </div>
        </div>
      )}
      {selected && (
        <DemoCallout tone="emerald">
          <span className="font-mono">{selected.text}</span> occurs {selected.positions.length} times, at letters{' '}
          {selected.positions.map((p) => (p + 1).toLocaleString('en-GB')).join(', ')}. Distances between repeats:{' '}
          {selected.distances.map((d, i) => (
            <React.Fragment key={i}>
              {i > 0 && '; '}
              <span className="font-mono">
                <Factorisation n={d} />
              </span>
            </React.Fragment>
          ))}
          . If the repeat is the same plaintext under the same part of the keyword, the key length divides every one of these; lengths
          that do are outlined in the chart. A short repeat can also be a coincidence, which is why Eve counts over all of them.
        </DemoCallout>
      )}
      <canvas
        ref={ref}
        className="h-[230px] w-full"
        role="img"
        aria-label="For each candidate key length, how many of the distances between repeated fragments it divides, with the number expected by chance marked on each bar."
      />
      <div className="grid grid-cols-3 gap-3">
        <DemoStat value={fragments.length.toLocaleString('en-GB')} label="repeated fragments of 3+ letters" tone="rose" />
        <DemoStat value={totalDistances.toLocaleString('en-GB')} label="distances between repeats" tone="rose" />
        <DemoStat value={best ?? '—'} label="Kasiski’s best length (most above chance)" tone="rose" />
      </div>
      <Legend>
        <Key colour={INK.attack}>distances each length divides</Key>
        <Key colour={INK.measured}>expected by chance (total ÷ length)</Key>
        <Key colour={INK.accent}>divides all distances of the chosen fragment</Key>
        {trueLength !== null && <Key colour={INK.key}>▲ true length</Key>}
      </Legend>
    </div>
  );
}
