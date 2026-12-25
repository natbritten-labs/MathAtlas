'use client';

import { useRef, useState } from 'react';
import { DemoControls, DemoFrame, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { bell } from '@/lib/relativity/acceleration';
import { arrow, BOLD, Callout, clamp, disc, drawAxes, drawCurve, fmt, INK, Key, label, Legend, line, makePlot, Pair, Panel, PlayButtons, polyline, SMALL, Stage, useRunning, useSimLoop } from '../shared/kit';

const T = 3;
/** Two ships, one string, equal engines: does the string snap? */
export function BellSpaceshipsDemo() {
  const box = useRef<HTMLDivElement>(null);
  const [front, setFront] = useState<'same' | 'rigid'>('same');
  const [L, setL] = useState(0.5);
  const [limit, setLimit] = useState(0.3);
  const [t, setT] = useState(0.9);
  const [running, setRunning] = useRunning();
  useSimLoop((dt) => setT((v) => (v > T ? 0 : v + 0.4 * dt)), running, box);
  const a = 1;
  const now = bell(L, a, t, front);
  const stretch = Array.from({ length: 61 }, (_, i) => (T * i) / 60).map((s) => ({ s, ...bell(L, a, s, front) }));
  const snap = stretch.find((q) => q.strain >= limit)?.s ?? null;
  const broken = snap !== null && t >= snap;
  const strain = now.strain;

  const ship = (ctx: CanvasRenderingContext2D, x: number, y: number, size: number, colour: string, burn: number) => {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.moveTo(x + size, y);
    ctx.lineTo(x - size, y - 9);
    ctx.lineTo(x - size, y + 9);
    ctx.fill();
    if (t > 0) arrow(ctx, x - size, y, x - size - 8 - 16 * burn, y, INK.mass, 5, 9);
  };

  return (
    <DemoFrame>
      <div ref={box}>
        <Stage
          label="Two ships joined by a string, as measured from the ground and as measured on board"
          height={() => 230}
          draw={(ctx, w) => {
            const u = Math.min(w / 5.4, 160);
            // Ground picture: the camera follows, so the ships stay in view while the marks pass.
            const y1 = 62;
            const X = (x: number) => w * 0.28 + (x - now.rear.x) * u;
            for (let k = -6; k < 40; k++) line(ctx, X(k / 2), y1 + 26, X(k / 2), y1 + 34, INK.home, 1.5);
            line(ctx, 0, y1 + 26, w, y1 + 26, INK.home, 1.5);
            const nose = (g: number) => 17 / g;
            const string = (x0: number, x1: number, y: number, tight: number) => {
              if (!broken) {
                line(ctx, x0, y, x1, y, tight > 0.6 ? INK.data : INK.event, 2.4);
                return;
              }
              const m = (x0 + x1) / 2;
              polyline(ctx, [[x0, y], [m - 12, y + 6], [m - 8, y + 14]], INK.data, 2);
              polyline(ctx, [[x1, y], [m + 12, y + 6], [m + 8, y + 14]], INK.data, 2);
            };
            const tight = clamp(strain / limit, 0, 1);
            string(X(now.rear.x) + nose(now.rear.gamma), X(now.lead.x) - nose(now.lead.gamma), y1, tight);
            ship(ctx, X(now.rear.x), y1, nose(now.rear.gamma), INK.mover, 1);
            ship(ctx, X(now.lead.x), y1, nose(now.lead.gamma), INK.exact, now.frontAcceleration);
            label(ctx, 'measured from the ground', 8, 14, INK.home, 'left', SMALL);
            label(ctx, `gap ${fmt(now.gap, 2)}`, (X(now.rear.x) + X(now.lead.x)) / 2, y1 - 18, INK.home, 'center', BOLD);
            // The rear ship's picture.
            const y2 = 178;
            const Z = (s: number) => w * 0.28 + s * u;
            line(ctx, 0, 112, w, 112, INK.grid);
            string(Z(0) + 17, Z(now.proper) - 17, y2, tight);
            ship(ctx, Z(0), y2, 17, INK.mover, 1);
            const far = Z(now.proper) > w - 20;
            if (!far) ship(ctx, Z(now.proper), y2, 17, INK.exact, now.frontAcceleration);
            label(ctx, 'measured on board the rear ship', 8, 128, INK.mover, 'left', SMALL);
            label(ctx, `gap ${fmt(now.proper, 2)}${far ? ', off the page →' : ''}`, Math.min((Z(0) + Z(now.proper)) / 2, w - 90), y2 - 18, INK.mover, 'center', BOLD);
          }}
        />
        <Pair>
          <Panel title="Paths of the ships over the ground">
            <Stage
              label="Position against time for both ships"
              height={() => 250}
              draw={(ctx, w, h) => {
                const p = makePlot(w, h, [0, 4], [0, T], { left: 40, right: 14, top: 26, bottom: 40 });
                drawAxes(ctx, p, [0, 1, 2, 3, 4], [0, 1, 2, 3], { xLabel: 'distance along the ground' });
                label(ctx, 'ground time', 8, 12, INK.dim, 'left', SMALL);
                ctx.save();
                ctx.beginPath();
                ctx.rect(p.left, p.top, p.width, p.height);
                ctx.clip();
                drawCurve(ctx, p, stretch.map((q) => [q.rear.x, q.s]), INK.mover, 2.6);
                drawCurve(ctx, p, stretch.map((q) => [q.lead.x, q.s]), INK.exact, 2.6);
                line(ctx, p.x(now.rear.x), p.y(t), p.x(now.lead.x), p.y(t), INK.home, 1.6, [6, 4]);
                // The rear ship's now runs out to the front ship at slope v.
                const g = now.rear.gamma;
                line(ctx, p.x(now.rear.x), p.y(t), p.x(now.rear.x + now.proper * g), p.y(t + now.proper * g * now.rear.beta), INK.mover, 1.6, [6, 4]);
                ctx.restore();
                disc(ctx, p.x(now.rear.x), p.y(t), 5, INK.mover);
                if (now.lead.x < 4) disc(ctx, p.x(now.lead.x), p.y(t), 5, INK.exact);
              }}
            />
          </Panel>
          <Panel title="Stretch of the string, by its own standard">
            <Stage
              label="Strain of the string against ground time, with the breaking point"
              height={() => 250}
              draw={(ctx, w, h) => {
                const top = 1.2;
                const p = makePlot(w, h, [0, T], [0, top], { left: 46, right: 14, top: 26, bottom: 40 });
                drawAxes(ctx, p, [0, 1, 2, 3], [0, 0.5, 1], { xLabel: 'ground time', fmtY: (v) => `${Math.round(100 * v)}%` });
                label(ctx, 'stretch', 8, 12, INK.dim, 'left', SMALL);
                line(ctx, p.left, p.y(limit), p.left + p.width, p.y(limit), INK.data, 1.8, [6, 4]);
                label(ctx, 'breaks here', p.left + p.width - 6, p.y(limit) - 9, INK.data, 'right', SMALL);
                ctx.save();
                ctx.beginPath();
                ctx.rect(p.left, p.top - 2, p.width, p.height + 4);
                ctx.clip();
                drawCurve(ctx, p, stretch.map((q) => [q.s, Math.min(q.strain, 9)]), INK.event, 2.6);
                ctx.restore();
                disc(ctx, p.x(Math.min(t, T)), p.y(clamp(strain, 0, top)), 5.5, broken ? INK.data : INK.event);
              }}
            />
          </Panel>
        </Pair>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.mover}>rear ship</Key>
          <Key colour={INK.exact}>front ship</Key>
          <Key colour={INK.home} dashed>one moment, for the ground</Key>
          <Key colour={INK.mover} dashed>one moment, for the rear ship</Key>
        </Legend>
        <OptionGroup aria-label="Engine of the front ship" value={front} onValueChange={setFront} options={[{ value: 'same', label: 'Equal engines' }, { value: 'rigid', label: 'Front engine turned down to spare the string' }]} />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Length of the string" value={L} min={0.2} max={1.5} step={0.05} displayValue={fmt(L, 2)} onValueChange={setL} />
          <LabeledSlider label="It snaps when stretched by" value={limit} min={0.05} max={1} step={0.05} displayValue={`${Math.round(100 * limit)}%`} onValueChange={setLimit} />
        </div>
        <LabeledSlider label="Ground time since launch" value={clamp(t, 0, T)} min={0} max={T} step={0.01} displayValue={fmt(t, 2)} onValueChange={(v) => { setT(v); setRunning(false); }} />
        <PlayButtons running={running} onToggle={() => setRunning(!running)} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fmt(now.gap, 2)} label="gap measured from the ground" />
          <DemoStat value={fmt(now.proper, 2)} label="gap measured on board" tone="fuchsia" />
          <DemoStat value={`${fmt(now.rear.beta, 2)} c`} label="speed of the rear ship" />
          <DemoStat value={fmt(now.frontAcceleration, 2)} label="push of the front engine; the rear one is 1" />
        </div>
        <Callout>
          {front === 'rigid' ? (
            <>
              With its engine at {fmt(100 * now.frontAcceleration, 0)}%, the front ship drops back just enough. The string keeps its length on board, so from the ground the gap shrinks, to {fmt(now.gap, 2)}. This is how the parts of a solid rocket must move: the nose is pushed less than the tail.
            </>
          ) : broken ? (
            <>
              Snapped. The ground never saw the gap change from {fmt(L, 2)}. But a string moving at {fmt(now.rear.beta, 2)} c wants to be shorter than that, and was not allowed to be. Length contraction is real enough to break things.
            </>
          ) : t < 0.03 ? (
            <>Both ships are about to start at the same moment, with the same engines. Will the string between them hold?</>
          ) : (
            <>
              Equal engines keep the gap at {fmt(now.gap, 2)} for the ground. On board, the front ship pulls ahead, and the string is already stretched by {fmt(100 * strain, 0)}%. {snap === null ? 'This string would survive the whole run.' : `It will snap at ${fmt(snap, 1)}.`}
            </>
          )}
        </Callout>
      </DemoControls>
    </DemoFrame>
  );
}
