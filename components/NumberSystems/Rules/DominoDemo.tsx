'use client';

import { useRef, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { CLAIMS } from '@/lib/number-systems/peano';
import { Callout, clamp, fade, INK, Key, label, LabeledSlider, Legend, line, PlayButtons, Row, Rows, SMALL, Stage, useSimLoop } from '../shared/kit';

const COUNT = 48;
export function DominoDemo() {
  const [id, setId] = useState('euler');
  const [push, setPush] = useState(true);
  const [t, setT] = useState(60);
  const [running, setRunning] = useState(false);
  const box = useRef<HTMLCanvasElement>(null);
  const claim = CLAIMS.find((c) => c.id === id)!;
  const cases = Array.from({ length: COUNT }, (_, i) => claim.from + i);
  const base = claim.holds(claim.from);
  // The row falls as far as every step from one case to the next is sound.
  let falls = 0;
  if (base && push) { falls = 1; while (falls < COUNT && claim.step(cases[falls - 1])) falls++; }
  const at = Math.min(t, COUNT + 4);
  const stop = Math.min(falls, at);
  useSimLoop((dt) => { const next = at + dt * 9; setT(next); if (next >= COUNT + 4) setRunning(false); }, running, box);
  const over = at >= falls + 2;
  const broken = cases.findIndex((n, i) => i < COUNT - 1 && !claim.step(n));
  return (
    <DemoFrame>
      <Stage
        canvasRef={box}
        height={(w) => { const per = w < 560 ? 12 : 24; return 24 + (COUNT / per) * 74; }}
        label={`${COUNT} dominoes. ${Math.floor(stop)} have fallen.`}
        draw={(ctx, w) => {
          const per = w < 560 ? 12 : 24;
          const cw = (w - 24) / per;
          cases.forEach((n, i) => {
            const [c, r] = [i % per, Math.floor(i / per)];
            const x = 12 + cw * (c + 0.3);
            const y = 72 + 74 * r;
            if (!c) line(ctx, 6, y, w - 6, y, INK.axis, 1.5);
            const lean = i < falls ? clamp(at - i, 0, 1) : 0;
            // The last one before a gap, or at the end of a row, has nothing to lean on.
            const last = i === falls - 1 || (i + 1) % per === 0;
            const angle = lean * (last ? Math.PI / 2 : 1.08);
            const tall = last ? 42 + (Math.min(42, cw * 0.62) - 42) * lean : 42;
            const truth = claim.holds(n);
            const col = i < falls && at > i ? INK.good : truth ? INK.one : INK.bad;
            ctx.save();
            ctx.translate(x + cw * 0.14, y - 1);
            ctx.rotate(angle);
            ctx.fillStyle = lean ? col : fade(col, 0.85);
            ctx.fillRect(-cw * 0.28, -tall, cw * 0.28, tall);
            ctx.restore();
            // A missing step shows as a gap in the floor.
            if (i < COUNT - 1 && !claim.step(n)) { line(ctx, x + cw * 0.3, y + 3, x + cw * 0.8, y + 3, INK.bad, 5); }
            if (per === 12 || i % 2 === 0) label(ctx, String(n), x, y + 12, INK.dim, 'center', SMALL);
          });
        }}
      />
      <Legend>
        <Key colour={INK.good}>fallen</Key>
        <Key colour={INK.one}>standing, though true</Key>
        <Key colour={INK.bad}>false, or a step that fails</Key>
      </Legend>
      <DemoControls>
        <OptionGroup aria-label="Claim" value={id} onValueChange={(v) => { setId(v); setT(0); setRunning(true); setPush(true); }} options={CLAIMS.map((c) => ({ value: c.id, label: c.text }))} />
        <PlayButtons running={running} onToggle={() => { if (at >= COUNT + 4) setT(0); setRunning(!running); }} onReset={() => { setRunning(false); setT(0); }} resetLabel="Set them up again">
          <ToggleButton pressed={push} onPressedChange={(v) => { setPush(v); setT(0); setRunning(false); }}>Push the first</ToggleButton>
        </PlayButtons>
        <LabeledSlider label="Time" value={Math.round(at)} min={0} max={COUNT + 4} onValueChange={(v) => { setRunning(false); setT(v); }} />
        <Rows>
          <Row name="the first case" tone={base ? 'good' : 'bad'}>{claim.base}</Row>
          <Row name="from each case to the next" tone={claim.proved || broken < 0 ? 'good' : 'bad'}>{claim.stepText}</Row>
        </Rows>
        <Callout tone={!over ? undefined : falls === COUNT ? 'emerald' : 'rose'}>
          {!over ? 'They are falling…' : !push ? 'Nobody pushed. The steps alone prove nothing at all.' : !base ? <><strong>The first case is false, so nothing falls.</strong> A sound step is worthless without a true beginning.</> : falls < COUNT ? <><strong>It stops after n = {cases[falls - 1]}.</strong> The next case is false. However many cases you have checked, they are not a proof.</> : <><strong>All of them fall, and so would all the others, for ever.</strong> The first case is true and every step is sound, so the claim holds for every whole number.</>}
        </Callout>
        <DemoNote>The machine tests each case shown by itself, up to {cases[COUNT - 1]}. The word “proved” rests on the reason given for the step, not on the test.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
