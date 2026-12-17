'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { distinguishablePrefixes, isAnBn, isBalanced, separatingSuffix } from '@/lib/computation/automata';
import { FONT, PixelSvg } from '@/components/CollatzConjecture/shared/chart';
import { INK } from '../shared/palette';

/**
 * Myhill–Nerode, found live. Two prefixes are distinguishable if some suffix makes one of them a
 * word of the language and the other not; then any DFA must be in different states after reading
 * them. The page collects pairwise distinguishable prefixes, shortest first, up to a length. For
 * a regular language the count stops at the size of the minimal DFA; for aⁿbⁿ and balanced
 * brackets it keeps growing, so no finite number of states is enough.
 */

type LangId = 'anbn' | 'brackets' | 'endsab' | 'evena';

const LANGS: Record<LangId, { label: string; alphabet: string[]; test: (w: string) => boolean; minimal: number | null }> = {
  anbn: { label: 'aⁿbⁿ', alphabet: ['a', 'b'], test: isAnBn, minimal: null },
  brackets: { label: 'Balanced brackets', alphabet: ['(', ')'], test: (w) => isBalanced(w), minimal: null },
  endsab: { label: 'Ends in ab', alphabet: ['a', 'b'], test: (w) => w.endsWith('ab'), minimal: 3 },
  evena: { label: 'Even number of a’s', alphabet: ['a', 'b'], test: (w) => [...w].filter((c) => c === 'a').length % 2 === 0, minimal: 2 },
};

const MAX_LEN = 7;
const show = (w: string) => (w === '' ? 'ε' : w);

export function MyhillNerodeDemo() {
  const [lang, setLang] = useState<LangId>('anbn');
  const [len, setLen] = useState(5);
  const [picked, setPicked] = useState<string[]>([]);
  const L = LANGS[lang];
  const counts = useMemo(
    () => Array.from({ length: MAX_LEN + 1 }, (_, k) => distinguishablePrefixes(L.test, L.alphabet, k, Math.min(8, k + 1)).prefixes),
    [L],
  );
  const prefixes = counts[len];
  const pair = picked.length === 2 ? picked : null;
  const suffix = pair ? separatingSuffix(L.test, L.alphabet, pair[0], pair[1], 9) : null;

  const tap = (p: string) => setPicked((cur) => (cur.includes(p) ? cur.filter((x) => x !== p) : [...cur, p].slice(-2)));
  const grows = counts[MAX_LEN].length > counts[MAX_LEN - 2].length;

  let callout: React.ReactNode;
  if (pair && suffix !== null) {
    const inA = L.test(pair[0] + suffix);
    callout = (
      <>
        Add the suffix <strong style={{ color: INK.symbol }}>{show(suffix)}</strong>: {show(pair[0] + suffix)} is {inA ? 'in' : 'not in'} the language and {show(pair[1] + suffix)} is
        {inA ? ' not' : ''}. So any DFA for this language must be in different states after reading {show(pair[0])} and {show(pair[1])}: otherwise it would treat both the same.
      </>
    );
  } else if (L.minimal !== null)
    callout = `Prefixes up to length ${len} fall into ${prefixes.length} distinguishable class${prefixes.length === 1 ? '' : 'es'}, and the count stops at ${L.minimal}: exactly the states of the smallest DFA. Tap two prefixes to see the suffix that tells them apart.`;
  else
    callout = `${prefixes.length} prefixes up to length ${len}, every pair told apart by some suffix. The count ${grows ? 'keeps growing' : 'grows'} with the length, so a DFA would need ever more states. Tap two prefixes to see why they differ.`;

  return (
    <DemoFrame>
      <div className="space-y-3 p-3" style={{ background: INK.background }}>
        <PixelSvg height={170} label={`Distinguishable prefixes against prefix length for ${L.label}`}>
          {(w, h) => {
            const m = { left: 34, right: 8, top: 10, bottom: 30 };
            const max = Math.max(4, ...counts.map((c) => c.length));
            const slot = (w - m.left - m.right) / (MAX_LEN + 1);
            const y = (v: number) => m.top + (h - m.top - m.bottom) * (1 - v / max);
            return (
              <>
                {[0, Math.round(max / 2), max].map((t) => (
                  <g key={t}>
                    <line x1={m.left} x2={w - m.right} y1={y(t)} y2={y(t)} stroke={INK.grid} />
                    <text x={m.left - 5} y={y(t) + 4} textAnchor="end" fontSize={FONT.tick} fill={INK.dim}>
                      {t}
                    </text>
                  </g>
                ))}
                {counts.map((c, k) => (
                  <g key={k} onClick={() => setLen(k)} style={{ cursor: 'pointer' }}>
                    <rect x={m.left + slot * k + slot * 0.2} y={y(c.length)} width={slot * 0.6} height={y(0) - y(c.length)} fill={k === len ? INK.current : INK.machine} opacity={k === len ? 0.9 : 0.6} />
                    <text x={m.left + slot * (k + 0.5)} y={h - m.bottom + 14} textAnchor="middle" fontSize={FONT.tick} fill={INK.dim}>
                      {k}
                    </text>
                  </g>
                ))}
                {L.minimal !== null && <line x1={m.left} x2={w - m.right} y1={y(L.minimal)} y2={y(L.minimal)} stroke={INK.accept} strokeDasharray="5 4" />}
                <text x={m.left + (w - m.left - m.right) / 2} y={h - 3} textAnchor="middle" fontSize={FONT.label} fill={INK.dim}>
                  prefixes up to this length
                </text>
              </>
            );
          }}
        </PixelSvg>
        <div className="flex flex-wrap gap-1.5" aria-label="Distinguishable prefixes">
          {prefixes.map((p) => {
            const on = picked.includes(p);
            return (
              <button
                key={p}
                type="button"
                onClick={() => tap(p)}
                aria-pressed={on}
                className="rounded px-2 py-0.5 font-mono text-sm"
                style={{ border: `1.5px solid ${on ? INK.current : INK.symbol}`, color: on ? INK.current : INK.symbol, background: on ? 'rgba(253, 224, 71, 0.15)' : 'rgba(56, 189, 248, 0.1)' }}
              >
                {show(p)}
              </button>
            );
          })}
        </div>
      </div>
      <DemoControls>
        <OptionGroup<LangId>
          aria-label="Language"
          value={lang}
          onValueChange={(v) => {
            setLang(v);
            setPicked([]);
          }}
          options={(Object.keys(LANGS) as LangId[]).map((id) => ({ value: id, label: LANGS[id].label }))}
        />
        <LabeledSlider
          label="Prefix length up to"
          value={len}
          min={0}
          max={MAX_LEN}
          onValueChange={(v) => {
            setLen(Math.round(v));
            setPicked([]);
          }}
        />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={prefixes.length} label="distinguishable prefixes" />
          <DemoStat value={L.minimal ?? 'none'} label="states of the smallest DFA" tone={L.minimal ? 'emerald' : 'rose'} />
          <DemoStat value={2 ** (len + 1) - 1} label="prefixes examined" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Prefixes are taken shortest first and kept if some suffix (up to one symbol longer than the prefixes) separates them from every prefix kept already. The dashed emerald line is the
          size of the minimal DFA, where there is one.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
