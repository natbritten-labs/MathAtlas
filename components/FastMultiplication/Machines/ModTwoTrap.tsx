'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { publishedSchemes } from '@/lib/fast-multiplication/published';
import { applyScheme, multiply, wrongEntries } from '@/lib/fast-multiplication/scheme';
import { makeRandom } from '@/lib/quantum-mechanics/random';
import { Board, Caption, Key, MatrixView } from '../shared/Kit';
import { INK } from '../shared/palette';

const mod2 = (x: number) => ((x % 2) + 2) % 2;

/**
 * AlphaTensor's 47-product scheme for 4 × 4 matrices: right modulo 2, wrong for ordinary numbers. Multiply real
 * matrices with it and see where the answers part.
 */
export function ModTwoTrap() {
  const scheme = useMemo(() => publishedSchemes().find((p) => p.id === '4×4×4:47')!.scheme, []);
  const ordinary = useMemo(() => wrongEntries({ ...scheme, mod2: undefined }), [scheme]);
  const [seed, setSeed] = useState(3);
  const [view, setView] = useState<'whole' | 'mod2'>('whole');
  const { a, b, truth, got } = useMemo(() => {
    const r = makeRandom(seed);
    const a = Array.from({ length: 16 }, () => Math.floor(r() * 4));
    const b = Array.from({ length: 16 }, () => Math.floor(r() * 4));
    return { a, b, truth: multiply(4, 4, 4, a, b), got: applyScheme(scheme, a, b).c };
  }, [scheme, seed]);
  const shown = view === 'mod2' ? [truth.map(mod2), got.map(mod2)] : [truth, got];
  const differ = shown[0].map((x, i) => x !== shown[1][i]);
  const off = differ.filter(Boolean).length;

  return (
    <DemoFrame>
      <Board>
        <Caption>Two 4 × 4 matrices of small whole numbers, multiplied the ordinary way and with the 47-product scheme. Entries that disagree are rose.</Caption>
        <div className="flex flex-wrap items-center gap-4">
          <MatrixView values={a} columns={4} colour={INK.a} label="A" size={28} />
          <span aria-hidden>×</span>
          <MatrixView values={b} columns={4} colour={INK.b} label="B" size={28} />
        </div>
        <div className="flex flex-wrap gap-6">
          <figure className="space-y-1">
            <figcaption className="text-xs" style={{ color: INK.dim }}>The true product{view === 'mod2' ? ', modulo 2' : ''}</figcaption>
            <MatrixView values={shown[0]} columns={4} colour={INK.c} label="True product" size={34} />
          </figure>
          <figure className="space-y-1">
            <figcaption className="text-xs" style={{ color: INK.dim }}>The 47-product scheme{view === 'mod2' ? ', modulo 2' : ''}</figcaption>
            <MatrixView values={shown[1]} columns={4} colour={INK.c} label="Scheme's answer" size={34} tint={(i) => (differ[i] ? INK.wrong : undefined)} />
          </figure>
        </div>
        <Key items={[[INK.wrong, 'differs from the true product']]} />
      </Board>
      <DemoControls>
        <OptionGroup
          aria-label="How to compare"
          value={view}
          onValueChange={setView}
          options={[
            { value: 'whole', label: 'As whole numbers' },
            { value: 'mod2', label: 'Modulo 2' },
          ]}
        />
        <ActionButton onClick={() => setSeed((s) => s + 1)}>New matrices</ActionButton>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={`${off} of 16`} label="entries that differ" tone={off ? 'rose' : 'emerald'} />
          <DemoStat value={ordinary.length} label="tensor entries wrong for whole numbers" />
        </div>
        <DemoCallout>
          {view === 'mod2'
            ? off
              ? `${off} entries differ modulo 2, which should never happen.`
              : 'Modulo 2 every entry agrees, for every pair of matrices: the scheme is correct there.'
            : off
              ? `${off} of the 16 entries are wrong as whole numbers. Every error is even, so modulo 2 they vanish.`
              : 'This time every entry happens to be right. Try new matrices.'}
        </DemoCallout>
        <DemoNote>
          The scheme’s tensor is wrong in {ordinary.length} of the 4,096 places, each time by an even number: terms that should be absent appear two, four, six or even eight times, and a few that should appear once appear three times. Modulo 2 those cancel. No scheme for
          4 × 4 with fewer than 48 products was known for ordinary numbers in December 2026; 48 was reached in 2025, with complex numbers and then with fractions.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
