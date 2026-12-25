'use client';

import React, { useMemo, useRef, useState } from 'react';
import { dihedral } from '@/lib/group-theory/catalogue';
import { times } from '@/lib/group-theory/finite';
import { combine, hull, turn, UPRIGHT, type Mat3, type Solid, type Vec } from '@/lib/group-theory/solids';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, INK, LabeledSlider, Panels, SERIES, ease, label, useStill } from '../shared/kit';
import { MathText } from '@/components/shared/MathText';
import { Space } from '../shared/Space';
import { drawBall, drawGround, drawSolid, drawWire, project } from '../shared/perspective';

/** A flat card with n corners, one of them at the top. */
function card(n: number): Solid {
  const corners = [0.06, -0.06].flatMap((z) => Array.from({ length: n }, (_, i): Vec => [Math.cos(Math.PI / 2 + (2 * Math.PI * i) / n), Math.sin(Math.PI / 2 + (2 * Math.PI * i) / n), z]));
  return { name: 'card', corners, ...hull(corners) };
}
type Move = 'r' | 's';
/** r is a turn to the left by one corner; s flips the card over about the upright line. */
const motion = (n: number, m: Move, t: number): Mat3 => (m === 'r' ? turn([0, 0, 1], (2 * Math.PI * t) / n) : turn([0, 1, 0], Math.PI * t));
const FROM_ABOVE: Mat3 = turn([1, 0, 0], -0.38);

/** Build a list of moves. One card does it forwards and the other backwards. */
export function SymmetryComposition() {
  const [n, setN] = useState(4);
  const [word, setWord] = useState<Move[]>(['r', 's']);
  const still = useStill();
  const [, settle] = useState(0);
  const G = useMemo(() => dihedral(n), [n]);
  const shape = useMemo(() => card(n), [n]);
  const value = (w: readonly Move[]) => w.reduce((x, m) => times(G, x, m === 'r' ? 1 : n), 0);
  const back = [...word].reverse();
  const [a, b] = [value(word), value(back)];
  /** How many moves the cards have done, as a number that runs up. */
  const clock = useRef(2);

  const pose = (w: readonly Move[]): Mat3 => {
    let m: Mat3 = UPRIGHT;
    w.forEach((x, i) => {
      const t = Math.max(0, Math.min(1, clock.current - i));
      if (t > 0) m = combine(m, motion(n, x, ease(t)));
    });
    return m;
  };
  const restart = (w: Move[], from: number) => {
    clock.current = still ? w.length : from;
    setWord(w);
  };
  const push = (m: Move) => {
    if (word.length >= 10) return;
    // The second card begins with the new move, so both start again.
    restart([...word, m], 0);
  };
  const picture = (w: Move[], title: string, colour: string) => (
    <Space
      label={`${title}: a card with ${n} corners after ${w.join(' then ') || 'no moves'}`}
      height={300}
      still
      scale={0.34}
      frame={() => clock.current < word.length}
      draw={(ctx, view) => {
        drawGround(ctx, view, colour, 0.12);
        const seen = { ...view, cy: view.cy + 8, turn: combine(pose(w), FROM_ABOVE) };
        drawWire(ctx, { ...seen, turn: FROM_ABOVE }, shape, 'rgba(226,232,240,0.35)', { size: 1.12, dash: [4, 5] });
        const front = shape.faces.findIndex((f) => f.length === n && f.every((i) => i < n));
        const rear = shape.faces.findIndex((f) => f.length === n && f.every((i) => i >= n));
        drawSolid(ctx, seen, shape, (f) => ({ colour: f === front ? '#2dd4bf' : f === rear ? '#f97316' : '#94a3b8' }), { panel: 0.08 });
        for (let i = 0; i < n; i++) {
          const c = shape.corners[i];
          const p = project(seen, [c[0] * 0.8, c[1] * 0.8, 0]);
          drawBall(ctx, p.x, p.y, 11 * p.s, SERIES[(i + 4) % SERIES.length]);
          label(ctx, String(i + 1), p.x, p.y, '#ffffff', 'center', '700 12px ui-sans-serif, system-ui, sans-serif');
        }
        label(ctx, title, 12, 18, colour, 'left', '600 13px ui-sans-serif, system-ui, sans-serif');
        const k = Math.min(w.length, Math.ceil(clock.current - 1e-9));
        label(ctx, w.map((x, i) => (i === k - 1 && clock.current < w.length ? `[${x}]` : x)).join(' ') || 'no moves yet', 12, 38, INK.text, 'left', '13px ui-monospace, Menlo, monospace');
      }}
    />
  );
  // One clock for both cards, run by whichever is drawn first.
  const tick = useRef(0);
  React.useEffect(() => {
    if (still) return;
    let id = 0;
    const step = (t: number) => {
      const dt = Math.min(0.05, Math.max(0, (t - (tick.current || t)) / 1000));
      tick.current = t;
      if (clock.current < word.length) {
        clock.current = Math.min(word.length, clock.current + dt / 0.6);
        id = requestAnimationFrame(step);
      } else {
        tick.current = 0;
        // Paint both cards once more, now that they have arrived.
        settle((k) => k + 1);
      }
    };
    id = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(id);
      tick.current = 0;
    };
  }, [word, still]);

  return (
    <DemoFrame>
      <Panels>
        {picture(word, 'In your order', INK.a)}
        {picture(back, 'In the opposite order', INK.b)}
      </Panels>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={() => push('r')} disabled={word.length >= 10}>r: turn left</ActionButton>
          <ActionButton primary onClick={() => push('s')} disabled={word.length >= 10}>s: flip over</ActionButton>
          <ActionButton onClick={() => restart(word.slice(0, -1), word.length)} disabled={!word.length}>Take one back</ActionButton>
          <ActionButton onClick={() => restart([], 0)} disabled={!word.length}>Clear</ActionButton>
          <ActionButton onClick={() => restart([...word], 0)} disabled={!word.length}>Play again</ActionButton>
        </div>
        <LabeledSlider label="Corners" value={n} min={3} max={8} onValueChange={setN} />
        <DemoCallout>
          {word.length === 0 ? (
            <>Press r and s to give the cards something to do.</>
          ) : (
            <>
              In your order the moves come to <strong><MathText>{G.names[a]}</MathText></strong>, and in the opposite order to <strong><MathText>{G.names[b]}</MathText></strong>.{' '}
              {a === b ? (new Set(word).size < 2 || word.join() === back.join() ? <>That was bound to happen, because the list reads the same both ways.</> : <>They agree, although the lists are different. For these moves the order did not matter.</>) : <>The cards end up different, so the order matters.</>}
            </>
          )}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
