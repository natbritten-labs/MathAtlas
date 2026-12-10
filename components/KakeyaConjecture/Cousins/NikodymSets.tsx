'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import {
  NIKODYM_PRIMES,
  NikodymSearch,
  isKakeya,
  lineComplement,
  lineThrough,
  minKakeyaSize,
  nikodymWitnesses,
  parabolaKakeya,
  setSize,
} from '@/lib/kakeya/cousins';
import { INK, disc, label, pointerPos, useCanvas, useChunkedLoop } from '../shared/canvas';
import { grouped } from '../shared/format';

/**
 * Nikodym sets in F_q²: through every point there must be a line lying in the set apart from that
 * point. Click points to edit, check every point live, and search for small Nikodym sets.
 */

type Prime = (typeof NIKODYM_PRIMES)[number];
const PRIMES = NIKODYM_PRIMES.map((q) => ({ value: q, label: `q = ${q}` }));
const RESTARTS: Record<Prime, number> = { 3: 60, 5: 150, 7: 120, 11: 60 };

type Origin = 'plane' | 'complement' | 'kakeya' | 'search' | 'edited' | 'empty';

function layout(width: number, height: number, q: number) {
  const cell = Math.max(8, Math.min((width - 40) / q, (height - 36) / q));
  const ox = (width - cell * (q - 1)) / 2;
  const oy = (height - cell * (q - 1)) / 2;
  return { cell, X: (x: number) => ox + x * cell, Y: (y: number) => oy + (q - 1 - y) * cell };
}

export function NikodymSets() {
  const [q, setQ] = useState<Prime>(5);
  const [set, setSet] = useState<Uint8Array>(() => lineComplement(5));
  const [origin, setOrigin] = useState<Origin>('complement');
  const [selected, setSelected] = useState<number | null>(null);
  const [searching, setSearching] = useState(false);
  const [best, setBest] = useState<number | null>(null);
  const search = useRef<NikodymSearch | null>(null);
  const witnesses = useMemo(() => nikodymWitnesses(set, q), [set, q]);
  const failing = witnesses.reduce((s, d) => s + (d < 0 ? 1 : 0), 0);
  const size = setSize(set);
  const kakeya = useMemo(() => isKakeya(set, q), [set, q]);

  useChunkedLoop(
    (ms) => {
      const s = search.current;
      if (!s) return false;
      const more = s.step(ms, RESTARTS[q]);
      if (!more) {
        setSet(Uint8Array.from(s.best));
        setBest(s.bestSize);
        setOrigin('search');
        setSearching(false);
      }
      return more;
    },
    searching,
    { budgetMs: 12 }
  );

  const choose = (next: Uint8Array, o: Origin) => {
    setSearching(false);
    setSet(next);
    setOrigin(o);
  };

  const ref = useCanvas(
    (ctx, width, height) => {
      const { cell, X, Y } = layout(width, height, q);
      const r = Math.max(3, Math.min(9, cell * 0.28));
      if (selected !== null && witnesses[selected] >= 0) {
        for (const p of lineThrough(selected, witnesses[selected], q)) disc(ctx, X(p % q), Y(Math.floor(p / q)), r + 5, 'rgba(45, 212, 191, 0.25)');
      }
      for (let p = 0; p < q * q; p++) {
        const x = X(p % q);
        const y = Y(Math.floor(p / q));
        if (set[p]) disc(ctx, x, y, r, INK.field);
        ctx.strokeStyle = witnesses[p] >= 0 ? INK.proved : INK.gap;
        ctx.lineWidth = set[p] ? 1.5 : 2;
        ctx.beginPath();
        ctx.arc(x, y, r + 2, 0, 2 * Math.PI);
        ctx.stroke();
      }
      if (selected !== null) {
        ctx.strokeStyle = INK.needle;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(X(selected % q), Y(Math.floor(selected / q)), r + 6, 0, 2 * Math.PI);
        ctx.stroke();
      }
      label(ctx, `𝔽_${q}²`, 6, 12, INK.dim);
    },
    [set, q, witnesses, selected]
  );

  const onClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const [px, py] = pointerPos(e);
    const el = e.currentTarget;
    const { cell, X, Y } = layout(el.clientWidth, el.clientHeight, q);
    let hit = -1;
    for (let p = 0; p < q * q; p++) if (Math.hypot(px - X(p % q), py - Y(Math.floor(p / q))) < cell / 2) hit = p;
    if (hit < 0) return;
    const next = Uint8Array.from(set);
    next[hit] = next[hit] ? 0 : 1;
    setSelected(hit);
    choose(next, 'edited');
  };

  return (
    <DemoFrame>
      <div className="space-y-3 p-4">
        <div className="grid gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <canvas
            ref={ref}
            onClick={onClick}
            className="h-[340px] w-full cursor-pointer rounded"
            role="img"
            aria-label={`The ${q} by ${q} grid of points of F_q squared. Teal dots are in the set; an emerald ring means the point has a Nikodym line, a rose ring that it has none. Click a point to add or remove it.`}
          />
          <div className="grid grid-cols-2 content-start gap-3">
            <DemoStat value={grouped(size)} label={`|N| (of q² = ${q * q})`} tone="teal" />
            <DemoStat value={grouped(failing)} label="points with no Nikodym line" alarming={failing > 0} />
            <DemoStat value={grouped(q * q - q)} label="q² − q: the plane minus a line" />
            <DemoStat value={best !== null ? grouped(best) : '–'} label="smallest found by search" tone="fuchsia" />
            <DemoStat value={grouped(minKakeyaSize(q))} label="smallest Kakeya set" tone="emerald" />
            <DemoStat value={kakeya ? 'yes' : 'no'} label="contains a line in every direction" />
          </div>
        </div>
      </div>
      <DemoControls>
        <OptionGroup
          options={PRIMES}
          value={q}
          onValueChange={(v) => {
            setQ(v);
            setSelected(null);
            setBest(null);
            choose(lineComplement(v), 'complement');
          }}
          aria-label="The field size q"
        />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => choose(new Uint8Array(q * q).fill(1), 'plane')}>Whole plane</ActionButton>
          <ActionButton onClick={() => choose(lineComplement(q), 'complement')}>Plane minus a line</ActionButton>
          <ActionButton onClick={() => choose(parabolaKakeya(q), 'kakeya')}>A smallest Kakeya set</ActionButton>
          <ActionButton
            primary
            onClick={() => {
              search.current = new NikodymSearch(q, Math.floor(Math.random() * 1e9));
              setSearching(true);
            }}
            disabled={searching}
          >
            {searching ? 'Searching…' : 'Search for a small Nikodym set'}
          </ActionButton>
          <ActionButton onClick={() => choose(new Uint8Array(q * q), 'empty')}>Clear</ActionButton>
        </div>
        <Legend>
          <Key colour={INK.field}>in the set N</Key>
          <Key colour={INK.proved}>has a line inside N apart from itself</Key>
          <Key colour={INK.gap}>has no such line</Key>
          <Key colour={INK.needle}>last clicked (its line is shaded)</Key>
        </Legend>
        <NikodymCallout q={q} origin={origin} failing={failing} size={size} kakeya={kakeya} best={best} />
        <DemoNote>
          For every point p and each of the q + 1 directions, the checker tests whether the other q − 1 points of the line through p lie in N. The search starts
          from the whole plane, visits the points in a random order, and deletes each one whose removal keeps N Nikodym; it repeats this from {RESTARTS[q]} random
          orders and keeps the smallest result. It is a heuristic and need not find the true minimum (except for q = 3, where the tests confirm it by checking all
          512 subsets). The Kakeya minimum q(q + 1)/2 + (q − 1)/2 for odd q was conjectured by Faber (2006) and proved by Blokhuis and Mazzocca, who also characterised the
          extremal sets; the button builds one from the tangent lines of a parabola and a vertical line.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function NikodymCallout({
  q,
  origin,
  failing,
  size,
  kakeya,
  best,
}: {
  q: number;
  origin: Origin;
  failing: number;
  size: number;
  kakeya: boolean;
  best: number | null;
}) {
  if (origin === 'complement') {
    return (
      <DemoCallout tone="teal">
        Remove one line from the plane. A point on the removed line can use any other line through it, which meets the removed line only at that point; a point
        off it can use the parallel line through it. So the plane minus a line is Nikodym, with q² − q = {grouped(size)} points. Click a point to see its line.
      </DemoCallout>
    );
  }
  if (origin === 'kakeya') {
    return (
      <DemoCallout tone={failing ? 'rose' : 'emerald'}>
        This Kakeya set has a full line in every direction with only {grouped(size)} points, but a Nikodym set needs, through every point, a line lying in the set apart from that point, which is a different demand: {failing ? `${grouped(failing)} points, ringed in rose, have no line inside the set.` : 'here every point happens to have one.'}
      </DemoCallout>
    );
  }
  if (origin === 'search' && best !== null) {
    return (
      <DemoCallout tone="fuchsia">
        The search found a Nikodym set of {grouped(best)} points, against q² − q = {grouped(q * q - q)} for the plane minus a line and {grouped(minKakeyaSize(q))}{' '}
        for the smallest Kakeya set. {best > minKakeyaSize(q) ? 'Nikodym sets here are much larger than Kakeya sets: they must have nearly every point.' : 'For such a small field the two minima are close; try q = 7 or 11.'}{' '}
        {kakeya ? 'This one also contains a line in every direction.' : 'This one does not contain a line in every direction, so it is not a Kakeya set.'}
      </DemoCallout>
    );
  }
  if (failing) {
    return (
      <DemoCallout tone="rose">
        {grouped(failing)} {failing === 1 ? 'point has' : 'points have'} no line lying in the set apart from {failing === 1 ? 'itself' : 'themselves'}. Add points
        back, or start from the plane minus a line.
      </DemoCallout>
    );
  }
  return (
    <DemoCallout tone="emerald">
      Every point has a line inside the set apart from itself: a Nikodym set of {grouped(size)} points. Try removing points one at a time and watch which ones
      break it.
    </DemoCallout>
  );
}
