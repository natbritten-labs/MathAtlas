'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { publishedSchemes } from '@/lib/fast-multiplication/published';
import { STRASSEN, WINOGRAD, exponentOf, rankOf, schoolbookScheme, wanted, wrongEntries, type Scheme } from '@/lib/fast-multiplication/scheme';
import { Board, Caption, Key, PixelSvg } from '../shared/Kit';
import { INK } from '../shared/palette';

interface Entry {
  id: string;
  name: string;
  scheme: Scheme;
  over: string;
}

function catalogue(): Entry[] {
  return [
    { id: 'school', name: '2 × 2, ordinary: 8 products', scheme: schoolbookScheme(2, 2, 2), over: 'any numbers' },
    { id: 'strassen', name: '2 × 2, Strassen: 7', scheme: STRASSEN, over: 'any numbers' },
    { id: 'winograd', name: '2 × 2, Winograd: 7', scheme: WINOGRAD, over: 'any numbers' },
    ...publishedSchemes().map((p) => ({ id: p.id, name: `${p.scheme.m} × ${p.scheme.n} × ${p.scheme.p}: ${p.products}${p.scheme.im ? ', complex' : p.scheme.mod2 ? ', modulo 2' : ''}`, scheme: p.scheme, over: p.over })),
  ];
}

type Side = 'u' | 'v' | 'w';

/**
 * Check a scheme exactly: for every entry of A and every entry of B, does their product land in the right
 * entries of C, the right number of times? Then break it on purpose.
 */
export function SchemeBench() {
  const list = useMemo(catalogue, []);
  const [id, setId] = useState('strassen');
  const [product, setProduct] = useState(1);
  const [side, setSide] = useState<Side>('w');
  const [entry, setEntry] = useState(1);
  const [damage, setDamage] = useState<{ k: number; side: Side; i: number } | null>(null);
  const base = list.find((e) => e.id === id) ?? list[1];
  const s = base.scheme;
  const r = rankOf(s);
  const sizes = { u: s.m * s.n, v: s.n * s.p, w: s.m * s.p };
  const scheme = useMemo<Scheme>(() => {
    if (!damage) return s;
    const copy = { ...s, [damage.side]: s[damage.side].map((row, k) => (k === damage.k ? row.map((x, i) => (i === damage.i ? x + (s.scale ?? 1) : x)) : row)) };
    return copy;
  }, [s, damage]);
  const wrong = useMemo(() => wrongEntries(scheme), [scheme]);
  const [da, db, dc] = [s.m * s.n, s.n * s.p, s.m * s.p];
  const badPairs = new Set(wrong.map((w) => w.a * db + w.b));
  const k = Math.min(product, r) - 1;
  const i = Math.min(entry, sizes[side]) - 1;

  return (
    <DemoFrame>
      <Board>
        <Caption>
          One square for each entry of A (down) and each entry of B (across): {da} × {db} = {da * db} pairs. A green square is a pair whose product the true answer needs, dark is a pair it must not use, and rose is a pair the scheme gets
          wrong.
        </Caption>
        <PixelSvg height={(w) => Math.min(da <= 4 ? 200 : 340, w * (da / db))} label={`Check of every pair of entries: ${wrong.length ? `${badPairs.size} wrong` : 'all right'}`}>
          {(w, h) => {
            const cell = Math.min(w / db, h / da);
            const x0 = (w - cell * db) / 2;
            return Array.from({ length: da * db }, (_, t) => {
              const [a, b] = [Math.floor(t / db), t % db];
              let needed = false;
              for (let c = 0; c < dc; c++) if (wanted(s, a, b, c)) needed = true;
              const fill = badPairs.has(t) ? INK.wrong : needed ? INK.c : INK.panel;
              return <rect key={t} x={x0 + b * cell + 0.5} y={a * cell + 0.5} width={Math.max(1, cell - 1)} height={Math.max(1, cell - 1)} fill={fill} />;
            });
          }}
        </PixelSvg>
        <Key items={[[INK.c, 'needed, and right'], [INK.panel, 'not needed, and absent'], [INK.wrong, 'wrong']]} />
      </Board>
      <DemoControls>
        <label className="block text-xs text-muted-foreground">
          Scheme
          <select className="mt-1 w-full rounded-md border bg-background px-2 py-1.5 text-base text-foreground sm:text-sm" value={id} onChange={(e) => { setId(e.target.value); setDamage(null); setProduct(1); }}>
            {list.map((e) => (
              <option key={e.id} value={e.id}>{e.name}</option>
            ))}
          </select>
        </label>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={r} label="products" tone="violet" />
          <DemoStat value={s.m * s.n * s.p} label="products, ordinary method" />
          <DemoStat value={exponentOf(s.m, s.n, s.p, r).toFixed(4)} label="exponent if used on blocks" tone="cyan" />
        </div>
        <div className="space-y-2 rounded-md border p-3">
          <p className="text-xs text-muted-foreground">Break it: add one to a single coefficient.</p>
          <LabeledSlider label="Product" value={k + 1} min={1} max={r} onValueChange={setProduct} />
          <OptionGroup aria-label="Which factor" value={side} onValueChange={setSide} options={[{ value: 'u', label: 'Its A side' }, { value: 'v', label: 'Its B side' }, { value: 'w', label: 'Where it goes in C' }]} />
          <LabeledSlider label="Entry" value={i + 1} min={1} max={sizes[side]} onValueChange={setEntry} />
          <div className="flex flex-wrap gap-2">
            <ActionButton onClick={() => setDamage({ k, side, i })}>Add one there</ActionButton>
            <ActionButton onClick={() => setDamage(null)} disabled={!damage}>Repair</ActionButton>
          </div>
        </div>
        <DemoCallout tone={wrong.length ? 'rose' : 'emerald'}>
          {wrong.length
            ? `${wrong.length} wrong ${wrong.length === 1 ? 'entry' : 'entries'} in the tensor, spread over ${badPairs.size} pair${badPairs.size === 1 ? '' : 's'}. One wrong coefficient is enough: the check finds it every time, with no random testing.`
            : `Correct, checked exactly ${base.over === 'modulo 2 only' ? 'with arithmetic modulo 2, the only arithmetic it works in' : base.over === 'complex numbers' ? 'with complex numbers' : 'with whole numbers'}: every one of the ${da * db * dc} entries of the tensor is right.`}
        </DemoCallout>
        <DemoNote>
          A scheme is right for all matrices exactly when it is right for every triple of single entries, which is {da} × {db} × {dc} = {da * db * dc} checks. Schemes beyond 2 × 2 are from public collections: Perminov’s
          FastMatrixMultiplication (MIT licence), AlphaTensor and AlphaEvolve (Apache 2.0 and CC BY 4.0), retrieved in December 2026.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
