'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider } from '@/components/shared/DemoControls';
import { necklaces } from '@/lib/number-theory/orbits';
import { isPrime } from '@/lib/number-theory/primes';
import { Board, Caption, Key, PixelSvg, Reading, Readings, count, plural } from '../shared/Kit';
import { INK, alpha } from '../shared/palette';

/** Told apart by lightness as well as hue. */
const BEADS = ['#fbbf24', '#2563eb', '#f8fafc', '#e11d48'];
const MOST = 5000;

function Necklace({ beads, x, y, r, onClick, on }: { beads: number[]; x: number; y: number; r: number; onClick?: () => void; on?: boolean }) {
  const bead = Math.min(r * 0.36, (r * 2.4) / beads.length);
  return (
    <g onClick={onClick} className={onClick ? 'cursor-pointer' : undefined}>
      <circle cx={x} cy={y} r={r + bead} fill={on ? alpha(INK.white, 0.14) : 'transparent'} />
      <circle cx={x} cy={y} r={r} fill="none" stroke={INK.faint} strokeWidth={1.5} />
      {beads.map((c, i) => <circle key={i} cx={x + r * Math.sin((i / beads.length) * 2 * Math.PI)} cy={y - r * Math.cos((i / beads.length) * 2 * Math.PI)} r={bead} fill={BEADS[c]} stroke={INK.background} strokeWidth={0.8} />)}
    </g>
  );
}

/** Fermat's little theorem by counting necklaces. */
export function FermatLittleTheoremVerifier() {
  const [n, setN] = useState(5);
  const [c, setC] = useState(2);
  const [chosen, setChosen] = useState(3);
  const classes = useMemo(() => necklaces(n, c).sort((a, b) => a.length - b.length || a[0].reduce((s, v) => s + v, 0) - b[0].reduce((s, v) => s + v, 0)), [n, c]);
  const total = c ** n;
  const at = Math.min(chosen, classes.length - 1);
  const group = classes[at];
  const plain = classes.filter((g) => g.length === 1).length;
  const short = classes.filter((g) => g.length > 1 && g.length < n);
  const change = (nn: number, nc: number) => { setN(nn); setC(nc); setChosen(nc + 1); };
  const shown = classes.slice(0, 72);
  const mostColours = Math.min(4, Math.floor(MOST ** (1 / n) + 1e-9));
  return (
    <DemoFrame>
      <Board>
        <Caption>{shown.length < classes.length ? `The first ${shown.length} of ${count(classes.length)} necklaces` : `All ${classes.length} necklaces`} that differ by more than a turn. Touch one.</Caption>
        <PixelSvg height={(w) => { const per = Math.max(5, Math.floor(w / 58)); return Math.ceil(shown.length / per) * (w / per); }} label={`${classes.length} necklaces of ${n} beads in ${c} colours`}>
          {(w) => {
            const per = Math.max(5, Math.floor(w / 58));
            const s = w / per;
            return shown.map((g, i) => <Necklace key={i} beads={g[0]} x={((i % per) + 0.5) * s} y={(Math.floor(i / per) + 0.5) * s} r={s * 0.3} on={i === at} onClick={() => setChosen(i)} />);
          }}
        </PixelSvg>
        <Caption>Turned one bead at a time, the chosen necklace gives {plural(group.length, 'different string')}</Caption>
        <PixelSvg height={(w) => Math.min(110, w / Math.max(3, group.length))} label={`${group.length} rotations`}>
          {(w, h) => { const s = Math.min(110, w / Math.max(3, group.length)); return group.map((g, i) => <Necklace key={i} beads={g} x={w / 2 + (i - (group.length - 1) / 2) * s} y={h / 2} r={s * 0.31} />); }}
        </PixelSvg>
        <Key items={BEADS.slice(0, c).map((b, i) => [b, `colour ${i + 1}`] as const)} />
        <Readings>
          <Reading name={`Strings, ${c} to the power ${n}`}>{count(total)}</Reading>
          <Reading name="All one colour">{plain}</Reading>
          <Reading name="The rest" colour={INK.prime}>{count(total - plain)}</Reading>
          <Reading name={`The rest, shared by ${n}`} colour={(total - plain) % n ? INK.bad : INK.good}>{(total - plain) % n ? `${Math.floor((total - plain) / n)} and ${(total - plain) % n} over` : count((total - plain) / n)}</Reading>
        </Readings>
      </Board>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Beads" value={n} min={3} max={11} onValueChange={(v) => change(v, Math.min(c, Math.max(2, Math.floor(MOST ** (1 / v) + 1e-9))))} />
          <LabeledSlider label="Colours" value={c} min={2} max={Math.max(3, mostColours)} disabled={mostColours < 3} onValueChange={(v) => change(n, Math.min(v, mostColours))} />
        </div>
        <ActionButton onClick={() => setChosen((at + 1) % shown.length)}>Next necklace</ActionButton>
        <DemoCallout tone={isPrime(n) ? 'emerald' : short.length ? 'rose' : undefined}>
          {isPrime(n)
            ? `${n} is prime, so apart from the ${c} plain necklaces, every one gives ${n} different strings when turned. Hence ${n} divides ${c}^{${n}} − ${c} = ${count(total - c)}.`
            : `${n} is not prime, so some necklaces repeat early: ${plural(short.length, 'of them looks', 'of them look')} the same after fewer than ${n} turns. The count need not divide evenly, and here it ${(total - c) % n ? 'does not' : 'happens to'}.`}
        </DemoCallout>
        <DemoNote>Long necklaces come in fewer colours, to keep the counting quick. Solomon Golomb published this proof in 1956; the statement is Pierre de Fermat’s, from a letter of 1640.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
