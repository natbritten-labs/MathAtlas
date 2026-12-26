'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { angle, inner, mix, shape, size, type Curve } from '@/lib/functional-analysis/curves';
import { arrow, BOLD, Callout, clamp, fmt, Grip, INK, Keep, Key, label, Legend, mapped, Pair, Panel, planeAxes, planeOf, pointsOf, polyline, Shapes, SketchPad, Stage } from '../shared/kit';

export function ArrowsDemo() {
  const [f, setF] = useState<Curve>(() => shape('hill'));
  const [g, setG] = useState<Curve>(() => shape('wave'));
  const [pen, setPen] = useState<'f' | 'g'>('f');
  const [[a, b], setAB] = useState<[number, number]>([1, 0.6]);
  const out = useMemo(() => mix(a, f, b, g), [a, f, b, g]);
  const [F, G] = [size(f, 'two'), size(g, 'two')];
  const turn = angle(f, g);
  // The plane that holds both: f along the first axis, and what is new in g along the second.
  const along = F > 1e-9 ? inner(f, g) / F : 0;
  const up = Math.sqrt(Math.max(0, G * G - along * along));
  const flat = F < 0.02 || up < 0.02;
  const tip: [number, number] = [a * F + b * along, b * up];
  const pull = (x: number, y: number) => {
    if (flat) return;
    const nb = clamp(y / up, -2, 2);
    setAB([clamp((x - nb * along) / F, -2, 2), nb]);
  };
  return (
    <DemoFrame>
      <SketchPad
        f={pen === 'f' ? f : g}
        onDraw={pen === 'f' ? setF : setG}
        colour={pen === 'f' ? INK.one : INK.two}
        name="Two functions and their mix"
        axes={{ y: [-1.8, 1.8] }}
        under={(_, c) => c.curve(pointsOf(pen === 'f' ? g : f), pen === 'f' ? INK.two : INK.one, 2)}
        over={(_, c) => c.curve(pointsOf(out), INK.out, 2.8)}
      />
      <Pair>
        <Panel title="The same three as arrows. Drag the tip" tone={INK.out}>
          <Stage
            label="The two functions and their mix as arrows, at their true lengths and their true angle"
            height={(w) => Math.min(w * 0.8, 300)}
            draw={(ctx, w, h) => {
              const v = planeOf(w, h, 0.95);
              planeAxes(ctx, w, h, v);
              const [o, tf, tg, t, ca, cb] = mapped(v, [[0, 0], [F, 0], [along, up], tip, [a * F, 0], [b * along, b * up]]);
              polyline(ctx, [ca, t, cb], INK.dim, 1.2, [4, 4]);
              arrow(ctx, ...o, ...tf, INK.one, 3, 11);
              arrow(ctx, ...o, ...tg, INK.two, 3, 11);
              arrow(ctx, ...o, ...t, INK.out, 3, 11);
              label(ctx, 'f', tf[0] + 4, tf[1] + 14, INK.one, 'center', BOLD);
              label(ctx, 'g', tg[0] - 12, tg[1] - 8, INK.two, 'center', BOLD);
            }}
            overlay={(w, h) => {
              const v = planeOf(w, h, 0.95);
              return <Grip x={v.X(tip[0])} y={v.Y(tip[1])} colour={INK.out} name="Tip of the mix" value={`${fmt(a, 2)} f plus ${fmt(b, 2)} g`} onMove={(px, py) => pull(...v.at(px, py))} onNudge={(dx, dy) => pull(tip[0] + 0.03 * dx, tip[1] + 0.03 * dy)} />;
            }}
          />
        </Panel>
        <div className="space-y-4 bg-card p-4">
          <Legend>
            <Key colour={INK.one}>f</Key>
            <Key colour={INK.two}>g</Key>
            <Key colour={INK.out}>{fmt(a, 2)} f {b < 0 ? '−' : '+'} {fmt(Math.abs(b), 2)} g</Key>
          </Legend>
          <div className="grid grid-cols-3 gap-3">
            <DemoStat value={fmt(F, 2)} label="length of f" />
            <DemoStat value={fmt(G, 2)} label="length of g" />
            <DemoStat value={turn === null ? '—' : `${fmt(turn, 0)}°`} label="angle between them" />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-muted-foreground">Draw on</span>
            <ActionButton primary={pen === 'f'} onClick={() => setPen('f')}>f</ActionButton>
            <ActionButton primary={pen === 'g'} onClick={() => setPen('g')}>g</ActionButton>
          </div>
          <Shapes onPick={(s) => (pen === 'f' ? setF : setG)(s)} only={['hill', 'slope', 'step', 'wave', 'saw']} />
        </div>
      </Pair>
      <DemoControls>
        <Callout tone={flat ? 'orange' : undefined}>
          {flat
            ? <>One of these is 0, or a multiple of the other, so the two span only a line. Draw something else.</>
            : turn !== null && Math.abs(turn - 90) < 2
              ? <>These two functions stand at a right angle. Wherever both are large, their products cancel out over the whole interval.</>
              : <>Adding two functions, height by height, is the same as putting two arrows end to end. {turn !== null && turn > 90 ? 'These two pull against each other, so the angle is wide.' : 'These two partly agree, so the angle between them is narrow.'}</>}
        </Callout>
        <DemoNote>Length is the root of the average square. The angle comes from the inner product, the average of f times g, by the same formula as for arrows in the plane.</DemoNote>
        <Keep name="amount of f" value={a} min={-2} max={2} onRestore={(v) => setAB(([, y]) => [v, y])} />
        <Keep name="amount of g" value={b} min={-2} max={2} onRestore={(v) => setAB(([x]) => [x, v])} />
      </DemoControls>
    </DemoFrame>
  );
}
