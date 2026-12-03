'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { freshSeed, seededRng } from '@/lib/crypto/random';
import { classify, type PartialFunction } from '@/lib/set-theory/functions';
import { bestSpread, holeCounts, pigeonholeBound, randomDrop } from '@/lib/set-theory/bijective';
import { ArrowDiagram, defaultNames } from '../shared/ArrowDiagram';
import { INK } from '../shared/canvas';

/**
 * Pigeons and holes: n pigeons (the domain, sky) and m holes (the codomain, amber). The reader drags
 * a pigeon into a hole, or taps a pigeon and then a hole (keyboard: Enter on each), or drops them all
 * at random. Crowded holes glow rose. The same assignment can be shown as an arrow diagram, where it
 * is a function from pigeons to holes, and "every pigeon has its own hole" means "injective".
 */

const MAX_PIGEONS = 8;
const MAX_HOLES = 6;
const DEFAULT_N = 6;
const DEFAULT_M = 5;

type Assign = (number | null)[];

function resize(assign: Assign, n: number, m: number): Assign {
  return Array.from({ length: n }, (_, i) => {
    const h = assign[i] ?? null;
    return h !== null && h < m ? h : null;
  });
}

export function PigeonPanel() {
  const [n, setN] = useState(DEFAULT_N);
  const [m, setM] = useState(DEFAULT_M);
  const [assign, setAssign] = useState<Assign>(() => randomDrop(seededRng(7), DEFAULT_N, DEFAULT_M));
  const [view, setView] = useState<'holes' | 'arrows'>('holes');
  const [picked, setPicked] = useState<number | null>(null);
  // Forget a pick made before the set changed size, so it cannot point past the end.
  const [pickKey, setPickKey] = useState(`${n},${m}`);
  if (pickKey !== `${n},${m}`) {
    setPickKey(`${n},${m}`);
    setPicked(null);
  }
  const [drag, setDrag] = useState<{ pigeon: number; sx: number; sy: number; dx: number; dy: number; moved: boolean } | null>(null);
  const suppressClick = useRef(false);

  const holeNames = defaultNames(1, m);
  const pigeonNames = defaultNames(0, n);
  const counts = useMemo(() => holeCounts(assign, m), [assign, m]);
  const bound = pigeonholeBound(n, m);
  const placed = assign.filter((h) => h !== null).length;
  const fullest = Math.max(0, ...counts);
  const crowded = counts.flatMap((c, h) => (c >= 2 ? [h] : []));
  const verdict = classify(assign as PartialFunction, m);

  const place = (pigeon: number, hole: number | null) => {
    setAssign((a) => a.map((h, i) => (i === pigeon ? hole : h)));
    setPicked(null);
  };

  const changeN = (v: number) => {
    setN(v);
    setAssign((a) => resize(a, v, m));
    setPicked(null);
  };
  const changeM = (v: number) => {
    setM(v);
    setAssign((a) => resize(a, n, v));
    setPicked(null);
  };

  // Dragging a pigeon disc: pointer capture, then drop on whatever hole is under the pointer.
  const onPointerDown = (e: React.PointerEvent<HTMLButtonElement>, pigeon: number) => {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setDrag({ pigeon, sx: e.clientX, sy: e.clientY, dx: 0, dy: 0, moved: false });
  };
  const onPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!drag) return;
    const dx = e.clientX - drag.sx;
    const dy = e.clientY - drag.sy;
    setDrag({ ...drag, dx, dy, moved: drag.moved || Math.hypot(dx, dy) > 6 });
  };
  const onPointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!drag) return;
    if (drag.moved) {
      suppressClick.current = true;
      const self = e.currentTarget;
      const under = document.elementsFromPoint(e.clientX, e.clientY).filter((el) => el !== self && !self.contains(el));
      const target = under.map((el) => (el as HTMLElement).closest?.('[data-drop]') as HTMLElement | null).find((el) => el);
      if (target) {
        const v = target.dataset.drop;
        place(drag.pigeon, v === 'tray' ? null : Number(v));
      }
    }
    setDrag(null);
  };
  const onPigeonClick = (pigeon: number) => {
    if (suppressClick.current) {
      suppressClick.current = false;
      return;
    }
    setPicked((p) => (p === pigeon ? null : pigeon));
  };

  const pigeonButton = (i: number) => {
    const hole = assign[i];
    const inCrowd = hole !== null && counts[hole] >= 2;
    const colour = inCrowd ? INK.bad : INK.a;
    const isDragged = drag?.pigeon === i && drag.moved;
    return (
      <button
        key={i}
        type="button"
        className="relative z-10 flex h-9 w-9 shrink-0 touch-none items-center justify-center rounded-full border-2 font-mono text-sm font-bold"
        style={{
          borderColor: picked === i ? INK.handle : colour,
          background: `${colour}33`,
          color: '#f8fafc',
          boxShadow: picked === i ? `0 0 0 3px ${INK.handle}` : undefined,
          transform: isDragged ? `translate(${drag.dx}px, ${drag.dy}px)` : undefined,
          zIndex: isDragged ? 50 : undefined,
          cursor: 'grab',
        }}
        aria-pressed={picked === i}
        aria-label={`Pigeon ${pigeonNames[i]}, ${hole === null ? 'not placed yet' : `in hole ${holeNames[hole]}`}. ${picked === i ? 'Picked: now choose a hole.' : 'Press to pick it up.'}`}
        onPointerDown={(e) => onPointerDown(e, i)}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={() => setDrag(null)}
        onClick={() => onPigeonClick(i)}
      >
        {pigeonNames[i]}
      </button>
    );
  };

  const unplaced = assign.flatMap((h, i) => (h === null ? [i] : []));

  return (
    <>
      <div className="space-y-3 p-3 md:p-4">
        <OptionGroup
          aria-label="Picture"
          options={[
            { value: 'holes', label: 'Pigeons in holes' },
            { value: 'arrows', label: 'The same as arrows' },
          ]}
          value={view}
          onValueChange={setView}
        />

        {view === 'holes' ? (
          <div className="space-y-3 rounded-xl p-3" style={{ background: INK.background }}>
            <div
              data-drop="tray"
              className="relative flex min-h-[3.25rem] flex-wrap items-center gap-2 rounded-lg border border-dashed p-2"
              style={{ borderColor: INK.a }}
            >
              <button
                type="button"
                className="absolute inset-0 rounded-lg"
                aria-label={picked !== null ? `Take pigeon ${pigeonNames[picked]} out of its hole` : 'The loft: pigeons not yet placed'}
                onClick={() => picked !== null && place(picked, null)}
              />
              <span className="pointer-events-none relative text-xs" style={{ color: INK.a }}>
                Loft{unplaced.length === 0 ? ' (empty)' : ''}
              </span>
              {unplaced.map(pigeonButton)}
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {Array.from({ length: m }, (_, h) => {
                const bad = counts[h] >= 2;
                const colour = bad ? INK.bad : INK.b;
                return (
                  <div
                    key={h}
                    data-drop={h}
                    className="relative min-h-[5.5rem] rounded-lg border-2 p-2"
                    style={{ borderColor: colour, background: bad ? INK.badSoft : INK.bSoft }}
                  >
                    <button
                      type="button"
                      className="absolute inset-0 rounded-lg"
                      aria-label={`Hole ${holeNames[h]}, holding ${counts[h]} pigeon${counts[h] === 1 ? '' : 's'}${picked !== null ? `. Put pigeon ${pigeonNames[picked]} here.` : ''}`}
                      onClick={() => picked !== null && place(picked, h)}
                    />
                    <div className="pointer-events-none relative mb-1 flex justify-between font-mono text-xs" style={{ color: colour }}>
                      <span>hole {holeNames[h]}</span>
                      <span>{counts[h]}</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">{assign.flatMap((hh, i) => (hh === h ? [pigeonButton(i)] : []))}</div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <ArrowDiagram
            n={n}
            m={m}
            value={assign}
            onChange={(next) => setAssign([...next])}
            highlight="auto"
            domainLabel="Pigeons"
            codomainLabel="Holes"
            functionLabel="f"
            ariaLabel="Pigeons and holes as an arrow diagram: each pigeon has one arrow to its hole"
          />
        )}

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${placed} / ${n}`} label="pigeons placed" />
          <DemoStat value={m} label="holes" />
          <DemoStat value={bound === null ? '—' : `⌈${n}/${m}⌉ = ${bound}`} label="some hole must hold at least" />
          <DemoStat value={fullest} label="the fullest hole now holds" alarming={fullest >= 2} />
        </div>
        <DemoCallout>{message(n, m, placed, bound ?? 0, crowded.map((h) => holeNames[h]), counts, verdict.collision, pigeonNames)}</DemoCallout>
      </div>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Pigeons n" value={n} min={0} max={MAX_PIGEONS} onValueChange={changeN} />
          <LabeledSlider label="Holes m" value={m} min={1} max={MAX_HOLES} onValueChange={changeM} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setAssign(randomDrop(seededRng(freshSeed()), n, m))}>
            Drop at random
          </ActionButton>
          <ActionButton onClick={() => setAssign(bestSpread(n, m))}>Spread as evenly as possible</ActionButton>
          <ActionButton onClick={() => setAssign(new Array(n).fill(null))}>Back to the loft</ActionButton>
        </div>
        <DemoNote>
          Drag a pigeon into a hole, or tap it and then tap a hole. Pigeons are sky, holes amber; a hole with two or more pigeons glows rose. In the arrow picture each
          pigeon’s arrow points to its hole, so a rose pair of arrows is a collision: the function is not injective.
        </DemoNote>
      </DemoControls>
    </>
  );
}

function message(
  n: number,
  m: number,
  placed: number,
  bound: number,
  crowdedNames: string[],
  counts: number[],
  collision: readonly [number, number] | null,
  pigeonNames: string[],
): string {
  if (n === 0) return 'No pigeons: the empty function, which is injective because there is no pair of pigeons to collide.';
  const guarantee = `${n} pigeon${n === 1 ? '' : 's'} in ${m} hole${m === 1 ? '' : 's'}: some hole holds at least ⌈${n}/${m}⌉ = ${bound}, and the even spread holds no more than that.`;
  if (placed < n) {
    const head =
      n > m
        ? `${n - m} more pigeon${n - m === 1 ? '' : 's'} than holes, so however you place the last ${n - placed}, two will share.`
        : `There are enough holes for every pigeon to have its own.`;
    return `${n - placed} still in the loft. ${head} ${guarantee}`;
  }
  if (crowdedNames.length > 0) {
    const pair = collision ? `Pigeons ${pigeonNames[collision[0]]} and ${pigeonNames[collision[1]]} share` : 'Two share';
    const where = crowdedNames.length === 1 ? `hole ${crowdedNames[0]}` : `holes ${crowdedNames.join(', ')}`;
    const forced = n > m ? ' This is forced: with more pigeons than holes no arrangement avoids it, so there is no injection.' : ' With n ≤ m this could be avoided.';
    return `${pair} a hole (${where} crowded).${forced} ${guarantee}`;
  }
  const max = Math.max(...counts);
  return `Every pigeon has its own hole: an injection from the ${n} pigeons into the ${m} holes. That needs n ≤ m, as it is here; the fullest hole holds ${max}.`;
}
