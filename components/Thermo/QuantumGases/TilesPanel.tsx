'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { fixed, sig } from '@/components/QFT/Vacuum/plot';
import { makeRng } from '@/lib/mechanics/numerics';
import { type Kind, type TileState, drawState, listStates, stateChances, togetherChance } from '@/lib/thermo/quantum-gases';
import { INK, SERIES, disc, label, pointerPos, useAnimationLoop, useCanvas } from '../shared/canvas';
import { SimButtons } from '../shared/ui';
import { useVisible } from '../Gas/shared';
import { useRedraw } from '../SecondLaw/shared';
import { KINDS, KIND_INK, KIND_NAME } from './shared';

/** Every state of a few particles in a few places, listed three ways, and drawn from at random. */

interface Listing {
  states: TileState[];
  chances: number[];
  together: number;
}

const ALL: Record<Kind, string> = {
  labelled: 'a tile for every way of placing A, B, C…',
  bosons: 'a tile for every set of numbers',
  fermions: 'the same, but never two to a place',
};
/** Draws from each list per second. */
const RATE = 60;

function grid(w: number, h: number, count: number, aspect: number): { columns: number; cw: number; ch: number } {
  let best = { columns: 1, cw: 0, ch: 0 };
  for (let columns = 1; columns <= count; columns++) {
    const rows = Math.ceil(count / columns);
    const cw = Math.min(w / columns, (h / rows) * aspect, 96);
    if (cw > best.cw) best = { columns, cw, ch: Math.min(h / rows, cw / aspect) };
    else if (w / columns < best.cw) break;
  }
  return best;
}

function TileBox({
  kind,
  listing,
  M,
  N,
  chosen,
  onChoose,
  current,
}: {
  kind: Kind;
  listing: Listing;
  M: number;
  N: number;
  chosen: string | null;
  onChoose: (key: string | null) => void;
  current: number;
}) {
  const { states, chances } = listing;
  const most = Math.max(...chances, 1e-12);
  const top = 26;
  const layout = (w: number, h: number) => {
    const g = grid(w - 12, h - top - 6, Math.max(1, states.length), 0.8 * Math.min(1.6, N / M + 0.4));
    return { ...g, x0: (w - g.columns * g.cw) / 2 };
  };
  const ref = useCanvas(
    (ctx, w, h) => {
      label(ctx, `${KIND_NAME[kind].toLowerCase()}: ${states.length} ${states.length === 1 ? 'state' : 'states'}`, w / 2, 13, KIND_INK[kind], 'center');
      if (states.length === 0) {
        label(ctx, `${N} cannot go in ${M} places`, w / 2, h / 2, INK.dim, 'center');
        return;
      }
      const { columns, cw, ch, x0 } = layout(w, h);
      states.forEach((s, i) => {
        const x = x0 + (i % columns) * cw;
        const y = top + Math.floor(i / columns) * ch;
        const pad = cw > 12 ? 1.5 : 0.4;
        const weight = chances[i] / most;
        const key = s.occupation.join();
        ctx.fillStyle = KIND_INK[kind];
        ctx.globalAlpha = 0.04 + 0.3 * weight;
        ctx.fillRect(x + pad, y + pad, cw - 2 * pad, ch - 2 * pad);
        ctx.globalAlpha = chosen === null || chosen === key ? 1 : 0.25;
        const slot = (ch - 2 * pad) / M;
        if (cw >= 15) {
          for (let m = 0; m < M; m++) {
            const yy = y + ch - pad - (m + 1) * slot;
            ctx.fillStyle = INK.grid;
            ctx.fillRect(x + pad + 2, yy + slot - 1.5, cw - 2 * pad - 4, 1);
            const here: number[] = [];
            if (s.places) s.places.forEach((p, who) => p === m && here.push(who));
            else for (let k = 0; k < s.occupation[m]; k++) here.push(-1);
            const step = Math.min(slot * 0.95, (cw - 2 * pad - 4) / Math.max(N, here.length));
            const r = Math.max(1.2, Math.min(step * 0.44, slot * 0.36, 6));
            here.forEach((who, k) => disc(ctx, x + cw / 2 + (k - (here.length - 1) / 2) * step, yy + slot / 2 - 0.5, r, who < 0 ? KIND_INK[kind] : SERIES[who % SERIES.length]));
          }
        } else if (chosen === key) {
          ctx.fillStyle = INK.accent;
          ctx.fillRect(x + pad, y + pad, cw - 2 * pad, ch - 2 * pad);
        }
        ctx.globalAlpha = 1;
        if (chosen === key || i === current) {
          ctx.strokeStyle = i === current ? INK.text : INK.accent;
          ctx.lineWidth = i === current ? 2 : 1.5;
          ctx.strokeRect(x + pad, y + pad, cw - 2 * pad, ch - 2 * pad);
        }
      });
    },
    [listing, chosen, current],
  );
  return (
    <canvas
      ref={ref}
      className="h-[230px] w-full cursor-pointer sm:h-[270px]"
      role="img"
      aria-label={`${KIND_NAME[kind]}: ${states.length} states. ${ALL[kind]}.`}
      onPointerDown={(e) => {
        const [px, py] = pointerPos(e);
        const el = e.currentTarget;
        const { columns, cw, ch, x0 } = layout(el.clientWidth, el.clientHeight);
        const column = Math.floor((px - x0) / cw);
        const i = Math.floor((py - top) / ch) * columns + column;
        const s = column >= 0 && column < columns ? states[i] : undefined;
        const key = s ? s.occupation.join() : null;
        onChoose(key === chosen ? null : key);
      }}
    />
  );
}

export function TilesPanel() {
  const [N, setN] = useState(2);
  const [M, setM] = useState(2);
  const [T, setT] = useState(1.5);
  const [equal, setEqual] = useState(true);
  const [chosen, setChosen] = useState<string | null>(null);
  const [running, setRunning] = useState(true);
  const [, redraw] = useRedraw();
  const [visible, watch] = useVisible();

  const lists = useMemo(() => {
    const of = (kind: Kind): Listing => {
      const states = listStates(kind, N, M);
      const chances = stateChances(states, equal ? Infinity : T);
      return { states, chances, together: togetherChance(states, chances, N) };
    };
    return { labelled: of('labelled'), bosons: of('bosons'), fermions: of('fermions') };
  }, [N, M, T, equal]);

  const sim = useRef({ rng: makeRng(5), owed: 0, draws: 0, hits: { labelled: 0, bosons: 0, fermions: 0 }, now: { labelled: -1, bosons: -1, fermions: -1 }, of: lists });
  const s = sim.current;
  if (s.of !== lists) {
    s.of = lists;
    s.draws = 0;
    s.hits = { labelled: 0, bosons: 0, fermions: 0 };
    s.now = { labelled: -1, bosons: -1, fermions: -1 };
  }
  const draw = (count: number) => {
    for (let k = 0; k < count; k++) {
      s.draws++;
      for (const kind of KINDS) {
        const { states, chances } = lists[kind];
        if (states.length === 0) continue;
        const i = drawState(chances, s.rng);
        s.now[kind] = i;
        if (states[i].occupation.some((n) => n === N)) s.hits[kind]++;
      }
    }
    redraw();
  };
  useAnimationLoop((dt) => {
    s.owed += dt * RATE;
    const count = Math.floor(s.owed);
    s.owed -= count;
    if (count > 0) draw(count);
  }, running && visible);

  const ways = chosen === null ? 0 : lists.labelled.states.filter((q) => q.occupation.join() === chosen).length;
  return (
    <div ref={watch}>
      <div className="grid sm:grid-cols-3" style={{ background: INK.background }}>
        {KINDS.map((kind) => (
          <TileBox key={kind} kind={kind} listing={lists[kind]} M={M} N={N} chosen={chosen} onChoose={setChosen} current={s.now[kind]} />
        ))}
      </div>
      <DemoControls>
        <SimButtons
          running={running}
          onToggle={() => setRunning(!running)}
          onStep={() => draw(1)}
          onReset={() => {
            s.draws = 0;
            s.hits = { labelled: 0, bosons: 0, fermions: 0 };
            redraw();
          }}
          resetLabel="Clear the tally"
        >
          <ToggleButton pressed={equal} onPressedChange={setEqual}>
            All places alike
          </ToggleButton>
        </SimButtons>
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider
            label="Particles"
            value={N}
            min={2}
            max={5}
            onValueChange={(v) => {
              setN(v);
              setChosen(null);
            }}
          />
          <LabeledSlider
            label="Places"
            value={M}
            min={2}
            max={5}
            onValueChange={(v) => {
              setM(v);
              setChosen(null);
            }}
          />
          <LabeledSlider
            label="Temperature, in steps of energy between places"
            value={T}
            displayValue={equal ? 'the places cost the same' : fixed(T, 2)}
            min={0.1}
            max={5}
            step={0.05}
            onValueChange={(v) => {
              setT(v);
              setEqual(false);
            }}
            tone="rose"
          />
        </div>
        <div className="grid grid-cols-3 gap-3">
          {KINDS.map((kind) => {
            const p = s.draws > 0 ? s.hits[kind] / s.draws : NaN;
            const error = Math.sqrt(Math.max(p * (1 - p), 1 / (s.draws + 1)) / Math.max(1, s.draws));
            return (
              <DemoStat
                key={kind}
                value={lists[kind].states.length === 0 ? '—' : sig(lists[kind].together, 3)}
                label={`${KIND_NAME[kind].toLowerCase()}: chance that all are in one place${s.draws > 0 && lists[kind].states.length > 0 ? ` (drawn: ${fixed(p, 3)} ± ${fixed(error, 3)})` : ''}`}
                tone={kind === 'labelled' ? 'emerald' : kind === 'bosons' ? 'amber' : 'cyan'}
              />
            );
          })}
        </div>
        <DemoCallout>
          {chosen !== null
            ? `The outlined tiles have the same numbers in each place. With labels that is ${ways} ${ways === 1 ? 'state' : 'states'}; without, it is one. Labels give weight to the mixed arrangements; taking the labels away takes the weight with them.`
            : !equal
              ? 'Each place now costs one more unit of energy than the one below, and brighter tiles are likelier. Cool it: labelled particles and bosons all sink to the bottom, bosons sooner; fermions can only fill the places from the bottom up.'
              : N === 2 && M === 2
                ? 'Two coins land alike half the time, and so would two labelled particles. But count (one here, one there) as a single state, and three equal states remain, two of them together: bosons agree two thirds of the time. Nothing pulls them. There is just less elsewhere to be. Fermions never agree. Tap a tile to find its partners.'
                : M < N
                  ? 'There are more fermions than places, so no state will hold them all. Tap a tile to find its partners in the other lists.'
                  : 'Bosons are together more often than labelled particles, and fermions never are, though none of them feels any force. Tap a tile to find its partners in the other lists.'}
        </DemoCallout>
        <DemoNote>
          Every state is listed and weighed exactly, with k = 1 and places at energies 0, 1, 2, …. The drawing runs {RATE} times a second from each list by those chances, and the ± is one standard error. Colours
          tell labelled particles apart; with bosons and fermions there is nothing to colour. Real electrons are fermions and also carry a spin, so that two can share a level; here the spin is part of the place.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
