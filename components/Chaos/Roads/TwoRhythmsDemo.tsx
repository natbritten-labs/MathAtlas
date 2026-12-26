'use client';

import { useEffect, useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { circleExponent, circleStep, lockOf, tongue, winding } from '@/lib/chaos/routes';
import { BOLD, Callout, chart, clamp, disc, fmt, INK, KeepPoint, Key, LabeledSlider, layout, Legend, line, Pair, Panel, paste, picture, Stage, tags } from '../shared/kit';

const TOP = 3;
const [W, H] = [240, 160];
const RATIOS = [[1, 2], [1, 3], [2, 3], [1, 4], [3, 4], [2, 5], [3, 5], [1, 5], [4, 5]] as const;
const AXES = { x: [0, 1] as const, y: [0, TOP] as const, xTicks: [0, 0.25, 0.5, 0.75, 1], yTicks: [0, 1, 2, 3], xName: 'own pace, in turns per push', yName: 'strength of the pushes', left: 30 };
/** Something that turns by itself, pushed in another rhythm: they lock in simple ratios, or fight. */
export function TwoRhythmsDemo() {
  const [drive, setDrive] = useState(0.35);
  const [K, setK] = useState(0.9);
  const [map, setMap] = useState<HTMLCanvasElement | null>(null);
  useEffect(() => {
    let live = true;
    let timer: ReturnType<typeof setTimeout>;
    const values = new Float32Array(W * H);
    const turns = new Float32Array(W * H);
    let j = 0;
    const slice = () => {
      if (!live) return;
      const until = Date.now() + 14;
      while (j < H && Date.now() < until) {
        for (let i = 0; i < W; i++) {
          const [d, k] = [(i + 0.5) / W, (1 - (j + 0.5) / H) * TOP];
          values[j * W + i] = circleExponent(d, k, 260, 200);
          turns[j * W + i] = winding(d, k, 120, 200);
        }
        j++;
      }
      if (j < H) return void (timer = setTimeout(slice, 0));
      setMap(picture(W, H, (px) => {
        for (let q = 0; q < W * H; q++) {
          const e = values[q];
          const locked = e < -0.02;
          const t = Math.min(1, Math.abs(e) / (locked ? 1.2 : 0.8)) ** 0.5;
          const shade = 0.75 + 0.25 * Math.cos(2 * Math.PI * turns[q] * 3);
          const c = locked ? [14 + 31 * t * shade, 30 + 182 * t * shade, 50 + 141 * t * shade] : e > 0.02 ? [30 + 202 * t, 14 + 107 * t, 50 + 199 * t] : [16, 16, 38];
          px.set([c[0], c[1], c[2], 255], 4 * q);
        }
      }));
    };
    timer = setTimeout(slice, 40);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, []);
  const lock = lockOf(drive, K);
  const e = circleExponent(drive, K, 6000);
  const turn = winding(drive, K, 4000, 1000);
  const stairs = useMemo(() => Array.from({ length: 401 }, (_, i): [number, number] => [i / 400, winding(i / 400, K, 600, 300)]), [K]);
  const points = useMemo(() => {
    let x = 0.2;
    for (let i = 0; i < 1000; i++) x = circleStep(x, drive, K) % 1;
    return Array.from({ length: 300 }, () => (x = (((circleStep(x, drive, K) % 1) + 1) % 1)));
  }, [drive, K]);
  const spots = useMemo(() => RATIOS.map(([p, q]) => ({ p, q, t: tongue(p, q, 0.95) })), []);
  const place = (x: number, y: number) => {
    setDrive(Number(clamp(x, 0, 1).toFixed(4)));
    setK(Number(clamp(y, 0, TOP).toFixed(3)));
  };
  return (
    <DemoFrame>
      <Stage
        label="Map of locking and chaos: own pace across, strength of the pushes up. Tap to choose a setting."
        height={(w) => clamp(w * 0.58, 260, 430)}
        pointer={{
          start: (x, y, w, h) => { const p = layout(w, h, AXES); place(p.atX(x), p.atY(y)); return {}; },
          move: (x, y, _s, w, h) => { const p = layout(w, h, AXES); place(p.atX(x), p.atY(y)); },
        }}
        onKeyDown={(ev) => {
          const d = { ArrowUp: [0, 1], ArrowDown: [0, -1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[ev.key];
          if (!d) return;
          ev.preventDefault();
          place(drive + 0.005 * d[0], K + 0.03 * d[1]);
        }}
        draw={(ctx, w, h) => {
          const c = chart(ctx, w, h, AXES);
          paste(ctx, map, c.left, c.top, c.right - c.left, c.bottom - c.top, true);
          c.level(1, INK.theory, [4, 4]);
          const tag = tags(ctx, w);
          for (const { p, q, t } of spots) if (t) tag(`${p}/${q}`, c.X((t[0] + t[1]) / 2), c.Y(0.95) + (q > 3 ? 26 : 10), INK.text, 'center');
          disc(ctx, c.X(drive), c.Y(K), 7, INK.background);
          disc(ctx, c.X(drive), c.Y(K), 5, INK.two);
        }}
      />
      <Pair>
        <Panel title="Where it stands when each push comes">
          <Stage
            label="Positions on the circle at 300 successive pushes"
            height={(w) => clamp(w * 0.6, 210, 280)}
            draw={(ctx, w, h) => {
              const R = Math.min(w, h) / 2 - 18;
              ctx.strokeStyle = INK.axis;
              ctx.beginPath();
              ctx.arc(w / 2, h / 2, R, 0, 2 * Math.PI);
              ctx.stroke();
              const P = (x: number): [number, number] => [w / 2 + R * Math.sin(2 * Math.PI * x), h / 2 - R * Math.cos(2 * Math.PI * x)];
              if (lock) for (let i = 0; i < lock.q; i++) line(ctx, ...P(points[i]), ...P(points[i + 1]), 'rgba(253,224,71,0.35)');
              for (const x of points) disc(ctx, ...P(x), lock ? 5 : 2.4, lock || e < -0.005 ? INK.calm : e > 0.005 ? INK.one : INK.two);
              ctx.font = BOLD;
              ctx.fillStyle = INK.text;
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText(lock ? `${lock.p} : ${lock.q}` : e < -0.005 && K > 1 ? 'long lock' : 'no lock', w / 2, h / 2);
            }}
          />
        </Panel>
        <Panel title="Real pace for each own pace, at this strength">
          <Stage
            label="Average turns per push against own pace: a staircase of locked steps"
            height={(w) => clamp(w * 0.6, 210, 280)}
            draw={(ctx, w, h) => {
              const c = chart(ctx, w, h, { x: [0, 1], y: [0, 1], xTicks: [0, 0.5, 1], yTicks: [0, 1 / 3, 1 / 2, 2 / 3, 1], yText: (v) => (v === 0 || v === 1 ? String(v) : ({ 3: '1/3', 5: '1/2', 7: '2/3' } as Record<number, string>)[Math.round(v * 10)]), xName: 'own pace', yName: 'turns per push', left: 34 });
              c.curve(stairs, INK.crowd, 2);
              c.dot(drive, turn, INK.two, 6);
            }}
          />
        </Panel>
      </Pair>
      <DemoControls>
        <Legend>
          <Key colour={INK.calm} dot>locked</Key>
          <Key colour="#26264a" dot>drifting past each other</Key>
          <Key colour={INK.one} dot>chaos</Key>
          <Key colour={INK.two} dot>your setting</Key>
        </Legend>
        <LabeledSlider label="Own pace" value={drive} min={0} max={1} step={0.001} displayValue={fmt(drive, 3)} onValueChange={setDrive} />
        <LabeledSlider label="Strength of the pushes" value={K} min={0} max={TOP} step={0.01} displayValue={fmt(K)} onValueChange={setK} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => place(0.35, 0.9)}>Locked</ActionButton>
          <ActionButton onClick={() => place(0.382, 0.5)}>Drifting</ActionButton>
          <ActionButton onClick={() => place(0.6, 2.6)}>Chaos</ActionButton>
        </div>
        <KeepPoint name="setting" x={drive} y={K} max={3.2} onRestore={place} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={fmt(turn, 4)} label="turns per push, on average" />
          <DemoStat value={fmt(e, 3)} label="exponent, per push" />
        </div>
        <Callout>
          {lock
            ? `Locked at ${lock.p} : ${lock.q}. It makes ${lock.p} turn${lock.p === 1 ? '' : 's'} in ${lock.q} push${lock.q === 1 ? '' : 'es'}, although by itself it would make ${fmt(drive * lock.q, 2)}. ${K === 0 ? 'Without pushes this is no lock: the slightest change of its own pace ends it.' : 'Change its own pace a little and it stays locked.'}`
            : e > 0.005
              ? 'The two rhythms fight. Different locks want to hold at once, none of them wins, and the result is chaos.'
              : K <= 1
                ? 'No simple lock was found. The two rhythms slide past each other and never quite repeat, but nothing here is chaotic: below the dashed line it cannot be.'
                : e < -0.005
                  ? 'It is locked, but in a pattern of more than 24 pushes. An error shrinks here, so this is not chaos.'
                  : 'This point is close to the edge of a lock, and too close to call.'}
        </Callout>
        <DemoNote>Rule: angle → angle + own pace − (strength / 2π) sin(2π angle), once per push. Locks up to 24 pushes are looked for.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
