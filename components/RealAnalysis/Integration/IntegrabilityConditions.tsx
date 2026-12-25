'use client';

import React, { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { popcornUpper } from '@/lib/real-analysis/darboux';
import { fractionsBetween, q, toNumber } from '@/lib/real-analysis/rational';
import { INK, Key, Legend, MARGIN, Stage, Stat, DemoCallout, axes, box, caption, clamp, count, disc, line, makeFrame, plain, sci } from '../shared/kit';

/** Popcorn: broken at every fraction, and integrable all the same. Compare it with a function that is not. */
export function IntegrabilityConditions() {
  const [id, setId] = useState<'popcorn' | 'dirichlet'>('popcorn');
  const [e, setE] = useState(-0.85);
  const eps = 10 ** e;
  const kernels = useMemo(() => fractionsBetween(q(0), q(1), BigInt(90), 6000).list.map((f) => ({ x: toNumber(f), h: 1 / Number(f.d) })), []);
  const cover = useMemo(() => popcornUpper(eps), [eps]);
  const pop = id === 'popcorn';
  return (
    <DemoFrame>
      <Stage
        height={(w) => clamp(w * 0.52, 300, 420)}
        label={pop ? `Thomae's function covered by boxes with total area ${sci(cover.total)}` : 'Dirichlet’s function: 1 at the fractions, 0 elsewhere'}
        frame={(w, h) => makeFrame(w, h, [0, 1], [0, 1.08], { ...MARGIN, left: 44, top: 26 })}
        deps={[id, eps]}
        draw={(ctx, f) => {
          axes(ctx, f, [0, 0.25, 0.5, 0.75, 1], [0, 0.25, 0.5, 0.75, 1]);
          const ground = f.y(0);
          if (pop) {
            for (const b of cover.boxes) {
              const x = f.x(b.a);
              const tall = b.h > eps + 1e-12;
              const w = Math.max(tall ? 1 : 0, f.x(b.b) - x);
              box(ctx, x, f.y(b.h), w, ground - f.y(b.h), tall ? 'rgba(251, 191, 36, 0.38)' : 'rgba(167, 139, 250, 0.20)');
            }
            line(ctx, f.left, f.y(eps), f.left + f.width, f.y(eps), INK.epsilon, 1.6, [6, 4]);
            for (const k of kernels) {
              line(ctx, f.x(k.x), ground, f.x(k.x), f.y(k.h), 'rgba(52, 211, 153, 0.25)', 1);
              disc(ctx, f.x(k.x), f.y(k.h), k.h > 0.1 ? 3.5 : k.h > 0.03 ? 2 : 1.2, INK.curve);
            }
          } else {
            box(ctx, f.left, f.y(1), f.width, ground - f.y(1), 'rgba(251, 113, 133, 0.22)', INK.fail);
            for (const k of kernels) disc(ctx, f.x(k.x), f.y(1), 2, INK.curve);
          }
          // the irrational numbers all lie on the ground
          line(ctx, f.left, ground, f.left + f.width, ground, INK.curve, 2.6);
          caption(ctx, 'value', 8, 11);
        }}
      />
      <DemoControls>
        <Legend>
          <Key colour={INK.curve} dot>the function</Key>
          {pop ? (
            <>
              <Key colour={INK.epsilon}>low boxes of height ε</Key>
              <Key colour={INK.point}>narrow boxes over the kernels taller than ε</Key>
            </>
          ) : (
            <Key colour={INK.fail}>between every upper and every lower box</Key>
          )}
        </Legend>
        <OptionGroup aria-label="Function" options={[{ value: 'popcorn', label: '1/q at p/q, else 0' }, { value: 'dirichlet', label: '1 at every fraction, else 0' }]} value={id} onValueChange={setId} />
        {pop && <LabeledSlider label="ε" displayValue={eps.toPrecision(2)} value={e} min={-2.3} max={-0.35} step={0.01} onValueChange={setE} tone="violet" />}
        <div className="grid grid-cols-3 gap-3">
          <Stat value={pop ? count(cover.kernels) : 'infinitely many'} label={pop ? 'kernels taller than ε' : 'points at height 1 in every piece'} tone="amber" />
          <Stat value={pop ? plain(Number(cover.total.toPrecision(3))) : '1'} label={pop ? 'total area of the boxes' : 'every upper sum'} tone="purple" alarming={!pop} />
          <Stat value="0" label="every lower sum" />
        </div>
        <DemoCallout>
          {pop
            ? 'Only finitely many kernels are taller than ε, so all of them fit under boxes whose combined width is at most ε. The rest fits under a strip of height ε. Together that is an area below 2ε, for any ε. So the integral exists and is 0, although the function is broken at every fraction.'
            : 'However finely you cut, every piece contains fractions, where the value is 1, and irrational numbers, where it is 0. The upper sum stays 1 and the lower sum stays 0. Riemann’s integral does not exist.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
