'use client';

import React, { useCallback, useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { bscCapacity, bscLimit } from '@/lib/codes/channel';
import { beliefRound, failingChecks, gallagerGraph, startBeliefs } from '@/lib/codes/ldpc';
import { makeRng, sample } from '@/lib/codes/random';
import { Board, Key, PixelSvg, percent, plural, useLoop } from '../shared/Kit';
import { PaintGrid } from '../shared/PaintGrid';
import { INK } from '../shared/palette';

const COLS = 40;
const ROWS = 30;
const N = COLS * ROWS;
const MOST = 60;

/** 1,200 bits under 600 checks, decoded a round at a time. */
export function CrowdOfOpinions() {
  const board = useRef<HTMLDivElement>(null);
  const [hits, setHits] = useState(84);
  const [seed, setSeed] = useState(1);
  const [round, setRound] = useState(0);
  const [playing, setPlaying] = useState(false);
  const wait = useRef(0);
  const graph = useMemo(() => gallagerGraph(N, 3, 6, makeRng(5)), []);
  // All codewords are treated alike, so the picture shows which bits are wrong and not what they say.
  const history = useMemo(() => {
    const p = Math.max(1, hits) / N;
    const sure = Math.log((1 - p) / p);
    const damaged = new Set(sample(N, hits, makeRng(seed)));
    const heard = Array.from({ length: N }, (_, i) => (damaged.has(i) ? -sure : sure));
    let state = startBeliefs(graph, heard);
    const out: { wrong: Set<number>; objecting: number }[] = [];
    for (let r = 0; r <= MOST; r++) {
      if (r) state = beliefRound(graph, heard, state);
      const word = state.belief.map((v) => (v < 0 ? 1 : 0));
      out.push({ wrong: new Set(word.flatMap((b, i) => (b ? [i] : []))), objecting: failingChecks(graph, word).length });
      if (!out[r].objecting) break;
    }
    return out;
  }, [graph, hits, seed]);
  const last = history.length - 1;
  const now = Math.min(round, last);
  const { wrong, objecting } = history[now];
  useLoop(board, playing && now < last, (dt) => {
    wait.current += dt;
    if (wait.current < 0.15) return;
    wait.current = 0;
    if (now + 1 >= last) setPlaying(false);
    setRound(now + 1);
  });
  const reset = () => {
    setRound(0);
    setPlaying(false);
  };
  const first = history[0].wrong;
  const colour = useCallback((i: number) => (wrong.has(i) ? INK.hit : first.has(i) ? INK.fixed : 'rgba(56,189,248,0.3)'), [first, wrong]);
  const peak = Math.max(...history.map((h) => h.wrong.size), 1);

  return (
    <DemoFrame>
      <Board boardRef={board}>
        <PaintGrid cols={COLS} rows={ROWS} colour={colour} max={460} label={`${N} bits, ${wrong.size} of them wrong after ${now} rounds.`} />
        <PixelSvg height={86} label="Wrong bits after each round.">
          {(w, h) => {
            const cell = w / (MOST + 1);
            return (
              <>
                {history.map((s, r) => <rect key={r} x={r * cell + 0.5} width={Math.max(1, cell - 1)} y={h - 18 - (s.wrong.size / peak) * (h - 36)} height={(s.wrong.size / peak) * (h - 36)} fill={r === now ? INK.picked : INK.hit} opacity={r <= now ? 1 : 0.25} />)}
                <line x1={0} x2={w} y1={h - 18} y2={h - 18} stroke={INK.axis} />
                <text x={0} y={h - 4} fontSize={12} fill={INK.dim}>wrong bits after 0, 1, 2 … {MOST} rounds</text>
              </>
            );
          }}
        </PixelSvg>
        <Key items={[['rgba(56,189,248,0.5)', 'right from the start'], [INK.hit, 'wrong now'], [INK.fixed, 'was wrong, now repaired']]} />
      </Board>
      <DemoControls>
        <LabeledSlider label="Bits flipped on the way" value={hits} displayValue={`${hits} of ${N.toLocaleString('en-US')} (${percent(hits / N)})`} min={0} max={150} onValueChange={(v) => { setHits(v); reset(); }} />
        <LabeledSlider label="Round" value={now} displayValue={`${now}`} min={0} max={Math.max(1, last)} onValueChange={(v) => { setPlaying(false); setRound(v); }} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary disabled={last === 0} onClick={() => { if (now >= last) setRound(0); setPlaying((p) => !p || now >= last); }}>{playing && now < last ? 'Pause' : 'Let them talk'}</ActionButton>
          <ActionButton onClick={() => { setSeed((s) => s + 1); reset(); }}>Damage other bits</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={wrong.size} label="bits wrong" tone={wrong.size ? 'rose' : 'emerald'} />
          <DemoStat value={`${objecting} of 600`} label="checks objecting" tone={objecting ? 'rose' : 'emerald'} />
        </div>
        <DemoCallout tone={now < last ? undefined : objecting ? 'rose' : wrong.size ? 'amber' : 'emerald'}>
          {now < last
            ? now === 0
              ? `Each bit is watched by three checks and each check watches six bits. ${plural(first.size, 'bit is', 'bits are')} wrong, and nobody knows which.`
              : `${plural(wrong.size, 'bit is', 'bits are')} still wrong after ${plural(now, 'round')}. Repairs make the checks around them more trustworthy, which leads to further repairs.`
            : objecting
              ? `After ${MOST} rounds ${objecting} checks still object, so the decoder gives up. It can tell that it has failed. The noise was too much for this code.`
              : wrong.size
                ? `Every check is satisfied, but ${wrong.size} bits are wrong: another codeword has been accepted.`
                : hits === 0
                  ? 'Nothing was damaged, so nobody objects.'
                  : `All ${hits} wrong bits found and repaired in ${plural(last, 'round')}. Try more damage: somewhere between about 7% and 9% it stops working, quite suddenly.`}
        </DemoCallout>
        <DemoNote>
          {`Half of the bits carry data. For very long codes of this shape the decoder’s breaking point is about 8.4% of the bits (Richardson and Urbanke, 2001). Shannon’s limit for the same rate is ${percent(bscLimit(0.5))}, where the capacity ${bscCapacity(bscLimit(0.5)).toFixed(2)} equals the rate.`}
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
