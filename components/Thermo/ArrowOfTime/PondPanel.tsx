'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { createPond, dropStone, pondPeak, reversePond, stepPond } from '@/lib/thermo/reversal';
import { useVisible } from '../Gas/shared';
import { INK, label, pointerPos, useAnimationLoop, useCanvas } from '../shared/canvas';
import { SimButtons } from '../shared/ui';
import { useRedraw } from './shared';

/** Ripples always seem to spread; the equation would as soon have them gather. And a table of the other arrows. */

const COLS = 132;
const ROWS = 88;
const STEPS_PER_SECOND = 130;

function makeSim() {
  const pond = createPond(COLS, ROWS);
  dropStone(pond, 44, 36);
  return { pond, age: 0, backwards: false, home: false, clock: 0 };
}

const ARROWS: { name: string; what: string; tie: string; status: string }[] = [
  {
    name: 'Memory',
    what: 'We have records of the past and none of the future.',
    tie: 'A footprint means something only if the sand was smooth before. Keeping a record also means wiping what was there, which costs entropy.',
    status: 'Widely thought to follow from the thermodynamic arrow',
  },
  {
    name: 'Radiation',
    what: 'Waves spread out from a source; we do not see them converge on one.',
    tie: 'The wave equation allows both. Converging waves need a conspiracy among many distant sources.',
    status: 'Usually traced to special conditions in the past; argued over since Ritz and Einstein in 1909',
  },
  {
    name: 'Cause and effect',
    what: 'We act on the future, not on the past.',
    tie: 'One present state fits a few simple pasts, if the past was special, and many futures.',
    status: 'Thought by many to share the same root',
  },
  {
    name: 'Expansion',
    what: 'The universe was denser and is spreading.',
    tie: 'Expansion does not by itself make entropy, but it opened the gap between hot stars and cold sky.',
    status: 'Connection open; a universe that contracted need not have its entropy fall',
  },
  {
    name: 'Quantum measurement',
    what: 'Results are recorded and not unrecorded.',
    tie: 'A record spreads into countless particles of the surroundings, as a nudge does in the gas.',
    status: 'Practical side understood; its meaning disputed',
  },
  {
    name: 'The weak force',
    what: 'A few rare particle decays do tell forward from backward slightly.',
    tie: 'Seen in the laboratory (the fall of CP symmetry was found in 1964). The effect is tiny, and the laws are unchanged if matter, left and right, and time are all swapped together.',
    status: 'Real, and not the cause of the everyday arrow',
  },
];

export function PondPanel() {
  const [running, setRunning] = useState(true);
  const [visible, watch] = useVisible();
  const [tick, redraw] = useRedraw();
  const ref = useRef<ReturnType<typeof makeSim> | null>(null);
  ref.current ??= makeSim();
  const s = ref.current;
  const tile = useRef<HTMLCanvasElement | null>(null);

  const advance = (dt: number) => {
    s.clock += dt * STEPS_PER_SECOND;
    let guard = 0;
    while (s.clock >= 1 && guard++ < 12) {
      s.clock--;
      stepPond(s.pond);
      s.age += s.backwards ? -1 : 1;
      if (s.backwards && s.age === 0) {
        s.home = true;
        s.backwards = false;
        // At the bottom of the dimple the water is at rest, so it simply spreads again if played on.
        setRunning(false);
        s.clock = 0;
        break;
      }
      s.home = false;
    }
    s.clock = Math.min(s.clock, 1);
    redraw();
  };
  useAnimationLoop(advance, running && visible);

  const pondRef = useCanvas(
    (ctx, w, h) => {
      tile.current ??= document.createElement('canvas');
      const t = tile.current;
      t.width = COLS;
      t.height = ROWS;
      const tctx = t.getContext('2d');
      if (!tctx) return;
      const image = tctx.createImageData(COLS, ROWS);
      for (let i = 0; i < COLS * ROWS; i++) {
        // Compress, so that small ripples show beside a big splash.
        const u = s.pond.now[i];
        const v = Math.sign(u) * Math.min(1, Math.sqrt(Math.abs(u)) * 1.3);
        image.data[4 * i] = 14 + (v > 0 ? 190 * v : 0);
        image.data[4 * i + 1] = 40 + (v > 0 ? 190 * v : 34 * v);
        image.data[4 * i + 2] = 92 + (v > 0 ? 150 * v : 74 * v);
        image.data[4 * i + 3] = 255;
      }
      tctx.putImageData(image, 0, 0);
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(t, 0, 0, w, h);
      label(ctx, s.backwards ? '◀ every ripple turned round' : 'tap to drop a stone', 12, 16, INK.text);
    },
    [tick],
  );

  return (
    <div ref={watch}>
      <div style={{ background: INK.background }}>
        <canvas
          ref={pondRef}
          className="mx-auto block aspect-[3/2] w-full max-w-[560px] cursor-pointer"
          role="img"
          aria-label="Ripples on a pond seen from above. Tap to drop a stone."
          onClick={(e) => {
            const [x, y] = pointerPos(e);
            dropStone(s.pond, (x / e.currentTarget.clientWidth) * COLS, (y / e.currentTarget.clientHeight) * ROWS, 0.7);
            setRunning(true);
            redraw();
          }}
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton
            primary
            disabled={s.age < 10}
            onClick={() => {
              reversePond(s.pond);
              // Reversal exchanges the last two moments, which is one step of the way back.
              if (s.backwards) s.age++;
              else s.age--;
              s.backwards = !s.backwards;
              setRunning(true);
              redraw();
            }}
          >
            {s.backwards ? 'Turn them round again' : 'Reverse every ripple'}
          </ActionButton>
          <SimButtons
            running={running}
            onToggle={() => setRunning((v) => !v)}
            onStep={() => advance(2.001 / STEPS_PER_SECOND)}
            onReset={() => {
              ref.current = makeSim();
              setRunning(true);
              redraw();
            }}
            resetLabel="Still water, one stone"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={String(s.age)} label="steps since the first stone" />
          <DemoStat value={fixed(pondPeak(s.pond), 3)} label="tallest ripple or deepest dip (the first stone made 1)" tone="cyan" />
        </div>
        <DemoCallout>
          {s.home
            ? 'The rings have closed on the spot where the stone fell. Every shore sent back exactly the right ripple at the right moment; nobody has seen a pond do that, and no law forbids it.'
            : s.backwards
              ? 'Faint ripples from every shore are gathering into rings that shrink. Try dropping a stone now: these ripples pass straight through one another, so a nudge stays a nudge and the rings still close.'
              : 'A stone makes rings that spread and break up among their own echoes. Let them, and then reverse every ripple.'}
        </DemoCallout>
        <div className="relative overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-xs">
            <thead className="text-muted-foreground">
              <tr className="border-b">
                <th className="py-2 pr-4 font-medium">Arrow</th>
                <th className="py-2 pr-4 font-medium">What it says</th>
                <th className="py-2 pr-4 font-medium">How it ties to entropy</th>
                <th className="py-2 font-medium">Standing</th>
              </tr>
            </thead>
            <tbody>
              {ARROWS.map((a) => (
                <tr key={a.name} className="border-b align-top last:border-0">
                  <td className="py-2 pr-4 font-semibold text-foreground">{a.name}</td>
                  <td className="py-2 pr-4">{a.what}</td>
                  <td className="py-2 pr-4">{a.tie}</td>
                  <td className="py-2">{a.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <DemoNote>
          The wave equation on a {COLS} by {ROWS} grid with reflecting shores and no friction, advanced by the leapfrog rule, which is the same forwards and backwards. Ordinary
          arithmetic is good enough here: the equation is linear, so rounding errors are not multiplied as they are in the gas. Brightness follows the square root of the height.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
