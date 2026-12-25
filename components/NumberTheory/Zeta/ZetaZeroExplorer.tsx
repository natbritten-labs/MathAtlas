'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider } from '@/components/shared/DemoControls';
import { hardyZ, zetaOnCriticalLine, zetaZerosUpTo } from '@/lib/rh/zeta';
import { Board, Caption, Key, Panels, Reading, Readings, Stage, clamp, dot, plural, segment, text, useLoop, useStill } from '../shared/Kit';
import { INK, alpha, wheel } from '../shared/palette';

const TOP = 120;
const STEP = 0.05;

/** Climb the critical line and watch ζ(½ + it) loop through 0 at each zero. */
export function ZetaZeroExplorer() {
  const box = useRef<HTMLDivElement>(null);
  const still = useStill();
  const [t, setT] = useState(26);
  const [running, setRunning] = useState(true);
  useLoop(box, running && !still, (dt) => setT((v) => { if (v + dt * 1.6 >= TOP) { setRunning(false); return TOP; } return v + dt * 1.6; }));
  const path = useMemo(() => Array.from({ length: Math.round(TOP / STEP) + 1 }, (_, i) => zetaOnCriticalLine(i * STEP)), []);
  const wave = useMemo(() => Array.from({ length: Math.round(TOP / STEP) + 1 }, (_, i) => hardyZ(i * STEP)), []);
  const zeros = useMemo(() => zetaZerosUpTo(TOP).filter((g) => g <= TOP), []);
  const passed = zeros.filter((g) => g <= t + 1e-9);
  const here = zetaOnCriticalLine(t);
  const size = Math.hypot(here.re, here.im);
  const at = (v: number) => { setRunning(false); setT(clamp(v, 0, TOP)); };
  const win = 26;
  const from = clamp(t - win * 0.6, 0, TOP - win);
  const on = zeros.some((g) => Math.abs(g - t) < 0.02);
  return (
    <DemoFrame>
      <Board boardRef={box}>
        <Panels>
          <div>
            <Caption>The value ζ(½ + it) as a point of the plane, with its recent path</Caption>
            <Stage
              height="clamp(290px, 42vw, 390px)"
              label={`The value at t = ${t.toFixed(2)} is ${here.re.toFixed(2)} + ${here.im.toFixed(2)} i.`}
              deps={[t, path]}
              draw={(ctx, w, h) => {
                const s = Math.min(w / 6.9, h / 7.2);
                const [ox, oy] = [w / 2 - 1.35 * s, h / 2];
                const X = (v: number) => ox + v * s;
                const Y = (v: number) => oy - v * s;
                for (let v = -3; v <= 5; v++) { segment(ctx, X(v), 0, X(v), h, INK.grid); segment(ctx, 0, Y(v), w, Y(v), INK.grid); }
                segment(ctx, X(0), 0, X(0), h, INK.faint);
                segment(ctx, 0, Y(0), w, Y(0), INK.faint);
                text(ctx, '1', X(1), Y(0) + 12, { size: 11, colour: INK.dim });
                text(ctx, 'i', X(0) - 9, Y(1), { size: 11, colour: INK.dim });
                const end = Math.floor(t / STEP);
                for (let i = Math.max(1, end - 520); i <= end; i++) {
                  const age = (end - i) / 520;
                  ctx.globalAlpha = 1 - age * 0.92;
                  segment(ctx, X(path[i - 1].re), Y(path[i - 1].im), X(path[i].re), Y(path[i].im), wheel(i / 700, 62), 2.4 - age);
                }
                ctx.globalAlpha = 1;
                segment(ctx, X(0), Y(0), X(here.re), Y(here.im), alpha(INK.white, 0.55), 1.2);
                dot(ctx, X(0), Y(0), 5, INK.good, INK.background);
                dot(ctx, X(here.re), Y(here.im), 6, INK.white, INK.background);
              }}
            />
          </div>
          <div>
            <Caption>Its distance from 0, with a sign that flips at each zero. Drag to move along the line.</Caption>
            <Stage
              height="clamp(210px, 42vw, 390px)"
              label={`Hardy’s function around t = ${t.toFixed(2)}.`}
              deps={[t, wave]}
              onDrag={(p) => at(from + (p.x / p.w) * win)}
              onNudge={(r, u) => at(t + 0.1 * r + u)}
              draw={(ctx, w, h) => {
                const X = (v: number) => ((v - from) / win) * w;
                const Y = (v: number) => h / 2 - 6 - (v / 6.5) * (h / 2 - 16);
                segment(ctx, 0, Y(0), w, Y(0), INK.axis);
                for (let v = Math.ceil(from / 5) * 5; v < from + win; v += 5) { segment(ctx, X(v), 0, X(v), h - 18, INK.grid); text(ctx, String(v), clamp(X(v), 10, w - 12), h - 8, { size: 11, colour: INK.dim }); }
                ctx.beginPath();
                for (let i = Math.floor(from / STEP); i <= (from + win) / STEP && i < wave.length; i++) ctx.lineTo(X(i * STEP), Y(wave[i]));
                ctx.strokeStyle = INK.other;
                ctx.lineWidth = 2;
                ctx.stroke();
                for (const g of zeros) if (g > from && g < from + win) dot(ctx, X(g), Y(0), 5, g <= t + 1e-9 ? INK.good : INK.background, INK.good);
                segment(ctx, X(t), 0, X(t), h - 18, alpha(INK.white, 0.5));
                dot(ctx, X(t), Y(hardyZ(t)), 6, INK.white, INK.background);
              }}
            />
          </div>
        </Panels>
        <Key items={[[INK.white, 'the value now'], [INK.good, 'zero']]} />
        <Readings>
          <Reading name="Height t">{t.toFixed(2)}</Reading>
          <Reading name="ζ(½ + it)" colour={INK.prime}>{`${here.re.toFixed(3)} ${here.im < 0 ? '−' : '+'} ${Math.abs(here.im).toFixed(3)}i`.replace(/^-/, '−')}</Reading>
          <Reading name="Distance from 0">{size.toFixed(3)}</Reading>
          <Reading name="Zeros passed" colour={INK.good}>{passed.length}</Reading>
        </Readings>
      </Board>
      <DemoControls>
        <LabeledSlider label="Height t" value={Math.round(t * 20)} displayValue={t.toFixed(2)} min={0} max={TOP * 20} onValueChange={(v) => at(v / 20)} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => { if (still) at(t >= TOP ? 0 : t + 1); else { if (t >= TOP) setT(0); setRunning((r) => !r); } }}>{still ? 'Climb one unit' : running ? 'Pause' : 'Climb'}</ActionButton>
          <ActionButton onClick={() => at(zeros.find((g) => g > t + 1e-6) ?? zeros[0])}>Next zero</ActionButton>
        </div>
        <DemoCallout tone={on ? 'emerald' : undefined}>
          {passed.length === 0
            ? `At t = 0 the value is ζ(½) ≈ −1.46. The first zero is at t ≈ 14.1347, so there is a way to climb.`
            : `${on ? 'The path is passing through 0.' : `The last zero passed was at t ≈ ${passed[passed.length - 1].toFixed(4)}.`} ${plural(passed.length, 'zero')} so far, and they come a little closer together the higher you go.`}
        </DemoCallout>
        <DemoNote>The Riemann hypothesis says that every zero between the lines at 0 and 1 lies on this one line. The climb ends at t = {TOP}, below which there are {zeros.length}.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
