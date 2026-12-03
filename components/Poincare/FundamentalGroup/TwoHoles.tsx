'use client';

/**
 * Demo 2, "Two holes: order matters": a plane with two punctures (a figure eight in disguise). Cuts
 * run straight up from each puncture; as a loop is drawn or replayed, every crossing writes a letter
 * (a or b, or an inverse for the other direction) and the word is freely reduced as it grows. The
 * commutator aba⁻¹b⁻¹ winds zero times round each puncture, yet its word does not cancel: π₁ is the
 * free group on a and b, which is not commutative.
 */
import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { makeBoard, type View } from '@/components/Geometry/shared/board';
import { formatWord } from '@/lib/poincare/groups';
import { cutWord, loopFromWord, reductionPartners, windingNumber, type Point } from '@/lib/poincare/winding';
import { GLUE, INK, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { CLEARANCE, drawBase, drawLoop, drawPuncture, useFreehand } from './loopKit';

const VIEW: View = { xMin: -2.6, xMax: 2.6, yMin: -2.4, yMax: 2.4 };
const PUNCTURES: Point[] = [
  { x: -1.25, y: 0.25 },
  { x: 1.25, y: 0.25 },
];
const NAMES = ['a', 'b'];
const BASE: Point = { x: 0, y: -1.8 };
const LETTER_COLOUR = [GLUE[0], GLUE[1]];
/** Replay speed, world units of loop per second. */
const SPEED = 2.2;

const PRESETS: { label: string; word: number[] }[] = [
  { label: 'a', word: [1] },
  { label: 'b', word: [2] },
  { label: 'ab', word: [1, 2] },
  { label: 'ba', word: [2, 1] },
  { label: 'aba⁻¹b⁻¹', word: [1, 2, -1, -2] },
  { label: 'aa⁻¹', word: [1, -1] },
];

const letterText = (x: number) => NAMES[Math.abs(x) - 1] + (x < 0 ? '⁻¹' : '');
const num = (k: number) => (k < 0 ? `−${-k}` : String(k));

/** The part of a loop up to distance d along it. */
function prefix(loop: readonly Point[], d: number): Point[] {
  const out: Point[] = [loop[0]];
  let run = 0;
  for (let i = 1; i < loop.length; i++) {
    const a = loop[i - 1];
    const b = loop[i];
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    if (run + len >= d) {
      const t = len > 0 ? (d - run) / len : 0;
      out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
      return out;
    }
    out.push(b);
    run += len;
  }
  return out;
}

export function TwoHoles() {
  const [loop, setLoop] = useState<Point[]>(() => loopFromWord([1, 2, -1, -2], PUNCTURES, BASE));
  const [progress, setProgress] = useState(1);
  const [running, setRunning] = useState(false);

  const read = useMemo(() => cutWord(loop, PUNCTURES, CLEARANCE), [loop]);
  const windings = useMemo(() => PUNCTURES.map((c) => windingNumber(loop, c, CLEARANCE)), [loop]);

  const { stroke, bind } = useFreehand(
    VIEW,
    BASE,
    () => setRunning(false),
    (l) => {
      setLoop(l);
      setProgress(1);
    },
  );

  // While drawing, read the stroke so far; the dotted run home is not counted until you let go.
  const liveRead = useMemo(() => {
    if (!stroke) return null;
    const r = cutWord(stroke, PUNCTURES, CLEARANCE);
    if ('error' in r) return r;
    const crossings = r.crossings.filter((c) => c.segment < stroke.length - 1);
    return { crossings, letters: crossings.map((c) => c.letter) };
  }, [stroke]);

  const total = 'error' in read ? 0 : read.length;
  const shownCrossings = stroke ? (liveRead && !('error' in liveRead) ? liveRead.crossings : []) : 'error' in read ? [] : read.crossings.filter((c) => c.distance <= progress * total + 1e-9);
  const letters = shownCrossings.map((c) => c.letter);
  const partners = reductionPartners(letters);
  const reduced = letters.filter((_, i) => partners[i] < 0);
  const done = !stroke && progress >= 1 && !('error' in read);
  const error = stroke ? (liveRead && 'error' in liveRead ? liveRead.error : null) : 'error' in read ? read.error : null;

  useAnimationLoop((dt) => {
    if (total <= 0) {
      setRunning(false);
      return;
    }
    setProgress((p) => {
      const next = Math.min(1, p + (dt * SPEED) / total);
      if (next >= 1) setRunning(false);
      return next;
    });
  }, running);

  const stepToNext = () => {
    if ('error' in read || total <= 0) return;
    const d = progress * total;
    const next = read.crossings.find((c) => c.distance > d + 1e-9);
    setProgress(next ? Math.min(1, (next.distance + 0.05) / total) : 1);
  };

  const ref = useCanvas(
    (ctx, width, height) => {
      const b = makeBoard(ctx, width, height, VIEW);
      b.grid(0.5);
      // The cuts, from each puncture straight up to infinity.
      PUNCTURES.forEach((c, j) => {
        b.segment({ x: c.x, y: c.y + CLEARANCE }, { x: c.x, y: b.visible.yMax + 1 }, { colour: LETTER_COLOUR[j], width: 1.5, dash: [5, 6] });
        b.text({ x: c.x, y: b.visible.yMax }, `cut ${NAMES[j]}`, { colour: LETTER_COLOUR[j], dx: 6, dy: 12 });
      });
      if (stroke) {
        drawLoop(b, stroke, INK.loop, { width: 3.5, arrows: 0 });
        b.segment(stroke[stroke.length - 1], BASE, { colour: INK.dim, width: 1.5, dash: [4, 5] });
      } else {
        drawLoop(b, loop, INK.loop, { width: 1.5, alpha: 0.25, arrows: 0 });
        const part = prefix(loop, progress * total);
        const colour = done ? (reduced.length === 0 ? INK.good : INK.loop) : INK.loop;
        drawLoop(b, part, colour, { width: 3.5, arrows: done ? 5 : 0 });
        if (!done && part.length) b.point(part[part.length - 1], '#f8fafc', 5);
      }
      // Each crossing, with the letter it wrote; cancelled letters are faded.
      shownCrossings.forEach((c, i) => {
        const j = Math.abs(c.letter) - 1;
        const colour = LETTER_COLOUR[j];
        b.point(c.at, colour, 4.5);
        const side = c.letter > 0 ? -1 : 1;
        b.ctx.save();
        b.ctx.globalAlpha = partners[i] >= 0 ? 0.45 : 1;
        b.text(c.at, `${i + 1}: ${letterText(c.letter)}`, { colour, dx: side * 8, align: side < 0 ? 'right' : 'left' });
        b.ctx.restore();
      });
      PUNCTURES.forEach((c, j) => drawPuncture(b, c, NAMES[j], INK.bad));
      drawBase(b, BASE);
    },
    [loop, stroke, progress, total, done, reduced.length, shownCrossings, partners],
  );

  const windingText = (j: number) => {
    if (stroke) return '…';
    const w = windings[j];
    return 'error' in w ? '—' : num(w.winding);
  };

  return (
    <DemoFrame>
      <canvas ref={ref} {...bind} className="h-[360px] w-full touch-none" aria-label="A plane with two punctures, a and b. Press and drag to draw a loop from the base point." />
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Ready-made loops:</span>
          {PRESETS.map((p) => (
            <ActionButton
              key={p.label}
              onClick={() => {
                setLoop(loopFromWord(p.word, PUNCTURES, BASE));
                setProgress(0);
                setRunning(true);
              }}
            >
              {p.label}
            </ActionButton>
          ))}
        </div>
        <SimButtons
          running={running}
          onToggle={() => {
            if (!running && progress >= 1) setProgress(0);
            setRunning(!running);
          }}
          onStep={stepToNext}
          onReset={() => {
            setRunning(false);
            setProgress(0);
          }}
          resetLabel="Rewind"
        />
        <div className="rounded-lg border bg-muted/30 p-3" aria-live="polite">
          <div className="mb-1 text-[10px] uppercase tracking-wide text-muted-foreground">Letters, in the order the cuts are crossed</div>
          <div className="flex min-h-[1.75rem] flex-wrap gap-x-1.5 gap-y-1 font-mono text-base">
            {letters.length === 0 ? (
              <span className="text-muted-foreground">none yet</span>
            ) : (
              letters.map((x, i) => (
                <span key={i} style={{ color: LETTER_COLOUR[Math.abs(x) - 1] }} className={partners[i] >= 0 ? 'line-through opacity-50' : ''}>
                  {letterText(x)}
                </span>
              ))
            )}
          </div>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat label="reduced word (its element of π₁)" value={error ? '—' : formatWord(reduced, NAMES)} />
          <DemoStat label="winds round a" value={windingText(0)} />
          <DemoStat label="winds round b" value={windingText(1)} />
        </div>
        {error ? (
          <DemoCallout tone="rose">The loop {error}, so it is not a loop in this space. Draw it again.</DemoCallout>
        ) : done ? (
          reduced.length === 0 ? (
            <DemoCallout tone="emerald">Every letter cancels, so this loop shrinks to the base point without touching a puncture.</DemoCallout>
          ) : 'error' in windings[0] || 'error' in windings[1] ? null : windings.every((w) => 'winding' in w && w.winding === 0) ? (
            <DemoCallout tone="rose">
              It winds zero times round each puncture, yet the word {formatWord(reduced, NAMES)} does not cancel: this loop cannot be shrunk. Winding numbers alone miss it,
              because here the order of the letters matters, and ab ≠ ba.
            </DemoCallout>
          ) : (
            <DemoCallout>
              The word {formatWord(reduced, NAMES)} is fully reduced, so the loop cannot be shrunk. Adding up the powers of a and of b gives the two winding numbers, but the
              word holds more: compare the ready-made loops ab and ba.
            </DemoCallout>
          )
        ) : (
          <DemoCallout>Each time the loop crosses a cut it writes a letter. A letter followed straight away by its inverse cancels, and is struck out.</DemoCallout>
        )}
        <Legend>
          <Key colour={LETTER_COLOUR[0]} dashed>
            cut a: crossing right to left writes a, left to right a⁻¹
          </Key>
          <Key colour={LETTER_COLOUR[1]} dashed>
            cut b, the same with b
          </Key>
          <Key colour={INK.loop}>the loop</Key>
          <Key colour={INK.good}>a loop whose word cancels to 1</Key>
        </Legend>
        <DemoNote>
          Draw a loop by pressing and dragging, or pick a ready-made one and watch it replay; Step jumps to the next crossing. Going anticlockwise round a puncture
          crosses its cut right to left. Cutting along both rays leaves a region with no holes in it, which is why the letters record the loop completely.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
