'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { publishedSchemes } from '@/lib/fast-multiplication/published';
import { STRASSEN, exponentOf, isCorrect, nest, rankOf, type Scheme } from '@/lib/fast-multiplication/scheme';
import { Board, Caption, Key, PixelSvg, linear } from '../shared/Kit';
import { INK } from '../shared/palette';

interface Item {
  id: string;
  label: string;
  scheme: Scheme;
  over: string;
}

function items(): Item[] {
  return [
    { id: 'strassen', label: '2 × 2 × 2: 7', scheme: STRASSEN, over: 'any numbers' },
    ...publishedSchemes().map((p) => ({ id: p.id, label: `${p.scheme.m} × ${p.scheme.n} × ${p.scheme.p}: ${p.products}`, scheme: p.scheme, over: p.over })),
  ];
}
const exp = (s: Scheme) => exponentOf(s.m, s.n, s.p, rankOf(s));
const select = 'mt-1 w-full rounded-md border bg-background px-2 py-1.5 text-base text-foreground sm:text-sm';

/** Turn any scheme into a bound on ω, and nest two schemes to see what their combination gives. */
export function ExponentMachine() {
  const list = useMemo(() => items().sort((a, b) => exp(a.scheme) - exp(b.scheme)), []);
  const [first, setFirst] = useState('strassen');
  const [second, setSecond] = useState('3×3×3:23');
  const a = list.find((x) => x.id === first)!;
  const b = list.find((x) => x.id === second)!;
  const nested = useMemo(() => nest(a.scheme, b.scheme), [a, b]);
  const big = nested.m * nested.n * nested.p;
  const checked = useMemo(() => (big <= 4096 && !a.scheme.im && !b.scheme.im ? isCorrect(nested) : null), [nested, big, a, b]);
  const strassen = Math.log2(7);

  return (
    <DemoFrame>
      <Board>
        <Caption>
          Every bundled scheme, by the exponent it gives when used on blocks inside blocks: an m × n × p scheme with r products gives ω ≤ 3 log r / log(mnp). Left of the violet line beats Strassen. Press a bar to load it into the machine.
        </Caption>
        <PixelSvg height={list.length * 20 + 40} label="Exponents of all bundled schemes">
          {(w) => {
            const left = 118;
            const x = linear(2.75, 3, left, w - 50);
            return (
              <>
                {[2.75, 2.8, 2.85, 2.9, 2.95, 3].map((t) => (
                  <g key={t}>
                    <line x1={x(t)} x2={x(t)} y1={10} y2={list.length * 20 + 14} stroke={INK.grid} />
                    <text x={x(t)} y={list.length * 20 + 30} fontSize={11} textAnchor="middle" fill={INK.dim}>{t.toFixed(2)}</text>
                  </g>
                ))}
                <line x1={x(strassen)} x2={x(strassen)} y1={6} y2={list.length * 20 + 14} stroke={INK.product} strokeDasharray="4 3" />
                {list.map((it, i) => {
                  const e = exp(it.scheme);
                  const on = it.id === first || it.id === second;
                  const colour = it.over === 'modulo 2 only' ? INK.b : it.over === 'complex numbers' ? INK.a : INK.c;
                  return (
                    <g key={it.id} onClick={() => setFirst(it.id)} style={{ cursor: 'pointer' }}>
                      <text x={left - 6} y={i * 20 + 24} fontSize={11} textAnchor="end" fill={on ? INK.picked : INK.text}>{it.label}</text>
                      <rect x={left} y={i * 20 + 13} width={Math.max(2, x(e) - left)} height={14} rx={2} fill={colour} opacity={on ? 1 : 0.7} />
                      <text x={x(e) + 4} y={i * 20 + 24} fontSize={10} fill={INK.text} stroke={INK.background} strokeWidth={4} paintOrder="stroke">{e.toFixed(4)}</text>
                    </g>
                  );
                })}
              </>
            );
          }}
        </PixelSvg>
        <Key items={[[INK.c, 'works with any numbers'], [INK.a, 'needs complex numbers'], [INK.b, 'works modulo 2 only'], [INK.product, <>Strassen, log<sub>2</sub> 7</>]]} />
      </Board>
      <DemoControls>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block text-xs text-muted-foreground">
            Outer scheme
            <select className={select} value={first} onChange={(e) => setFirst(e.target.value)}>
              {list.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}
            </select>
          </label>
          <label className="block text-xs text-muted-foreground">
            Inner scheme
            <select className={select} value={second} onChange={(e) => setSecond(e.target.value)}>
              {list.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}
            </select>
          </label>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={exp(a.scheme).toFixed(4)} label={`outer, ${a.label}`} />
          <DemoStat value={exp(b.scheme).toFixed(4)} label={`inner, ${b.label}`} />
          <DemoStat value={exponentOf(nested.m, nested.n, nested.p, rankOf(nested)).toFixed(4)} label={`nested: ${nested.m} × ${nested.n} × ${nested.p}, ${rankOf(nested)} products`} tone="violet" />
        </div>
        <DemoCallout>
          Nesting {a.label} around {b.label} gives a {nested.m} × {nested.n} × {nested.p} scheme with {rankOf(nested)} products
          {checked === null ? '' : checked ? ', checked exactly and correct' : ', which fails the exact check'}. Its exponent lies between the two: nesting mixes schemes but never beats the better one. The bound from a single scheme can only
          improve by finding a better scheme.
        </DemoCallout>
        <DemoNote>
          Why 3 log r / log(mnp): a scheme for m × n × p, turned two ways by the symmetries of the tensor and nested, gives an mnp × mnp × mnp scheme with r<sup>3</sup> products. Schemes that need complex numbers or work modulo 2 bound ω for those numbers only.
          Nested schemes larger than 4,096 entries are not checked here, to keep the page fast.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
