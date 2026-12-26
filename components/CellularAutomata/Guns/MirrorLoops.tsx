'use client';

import React, { useMemo, useRef, useState } from 'react';
import { mirrorLoop, SNARK_RECOVERS } from '@/lib/cellular-automata/circuits';
import { bounds } from '@/lib/cellular-automata/rle';
import { Tiles } from '@/lib/cellular-automata/tiles';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, INK, LabeledSlider, PlayButtons, Stats, count, disc, label, useStepper, useStill, useTick } from '../shared/Kit';
import { LifeView, cameraFor, type Camera } from '../shared/LifeView';
import { gliderCells, sortOut } from '@/lib/cellular-automata/gliders';

export function MirrorLoops() {
  const [period, setPeriod] = useState(61);
  const loop = useMemo(() => mirrorLoop(period), [period]);
  const held = useRef<{ of: typeof loop; l: Tiles } | null>(null);
  if (held.current?.of !== loop) held.current = { of: loop, l: new Tiles(loop?.cells ?? []) };
  const l = held.current.l;
  const still = useStill();
  const [running, setRunning] = useState(!still);
  const [speed, setSpeed] = useState(30);
  const [tick, redraw] = useTick();
  const [camera, setCamera] = useState<Camera | null>(null);
  const [broken, setBroken] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useStepper(speed, running, box, () => l.step(1), redraw, 6);
  const b = useMemo(() => loop && bounds(loop.cells), [loop]);
  const phase = l.generation % period;
  const fit = cameraFor(b, box.current?.clientWidth || 700, 420, 1.05);
  return (
    <DemoFrame>
      <LifeView
        read={() => l}
        camera={camera ?? fit}
        onCamera={setCamera}
        redraw={[tick, period].join()}
        boxRef={box}
        height={420}
        label="Gliders going round between four reflectors"
        overlay={(ctx, at, zoom, w, h) => {
          const u = Math.min(w, h) * 0.07;
          const [x, y] = [w / 2, h / 2];
          ctx.strokeStyle = 'rgba(226, 232, 240, 0.35)';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(x, y, u, 0, 2 * Math.PI);
          ctx.stroke();
          ctx.strokeStyle = INK.live;
          ctx.beginPath();
          ctx.arc(x, y, u, -Math.PI / 2, -Math.PI / 2 + (2 * Math.PI * phase) / period);
          ctx.stroke();
          label(ctx, String(phase), x, y, '#fff', 'center', '600 14px ui-sans-serif, system-ui');
          if (zoom < 3) for (const g of sortOut(l.cells()).gliders) {
            const [c] = gliderCells(g);
            const [a, d] = at(c[0], c[1]);
            disc(ctx, a, d, 4, INK.other);
          }
        }}
      />
      <DemoControls>
        <LabeledSlider label="Period wanted" min={36} max={150} value={period} onValueChange={(p) => { setPeriod(p); setCamera(null); setBroken(false); }} />
        <LabeledSlider label="Generations a second" min={5} max={240} value={speed} onValueChange={setSpeed} />
        <PlayButtons running={running} onToggle={() => setRunning(!running)}>
          <ActionButton onClick={() => { held.current = null; setBroken(false); redraw(); }}>Start again</ActionButton>
          <ActionButton onClick={() => {
            const g = sortOut(l.cells()).gliders[0];
            if (g) for (const [x, y] of gliderCells(g)) l.set(x, y, false);
            setBroken(true);
            redraw();
          }} disabled={!loop || broken}>Take a glider out</ActionButton>
        </PlayButtons>
        {loop && (
          <Stats>
            <DemoStat value={loop.period} label="period" />
            <DemoStat value={loop.gliders - (broken ? 1 : 0)} label="gliders going round" />
            <DemoStat value={count(loop.round)} label="generations for a whole round" />
            <DemoStat value={count(l.generation)} label="generation" />
          </Stats>
        )}
        <DemoCallout>
          {!loop
            ? `These reflectors need ${SNARK_RECOVERS} generations to recover from one glider before the next arrives, so this loop cannot have period ${period}. The shorter periods had to be found one at a time.`
            : broken
              ? `One glider is missing. The rest still go round for ever, but the whole picture now repeats only after a full round, ${count(loop.round)} generations.`
              : `A round takes ${count(loop.round)} generations and ${loop.gliders} gliders share it evenly, so the picture repeats every ${count(loop.round)} ÷ ${loop.gliders} = ${period}. The same trick works for every period from ${SNARK_RECOVERS} up.`}
        </DemoCallout>
        <DemoNote>The reflector is the Snark, found by Mike Playle in 2013. The page builds each loop on the spot and checks it by running it for one period.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
