'use client';

import { useMemo, useState } from 'react';
import { characteristics, kindOf, pokeAnswer, type Kind } from '@/lib/pdes/families';
import { bell } from '@/lib/pdes/heat';
import { EMBER } from '../shared/colours';
import { ActionButton, Callout, clamp, DemoControls, DemoFrame, DemoNote, disc, fmt, Grip, INK, KeepPoint, Key, label, Legend, line, Pair, paintGrid, Panel, Row, Scale, Stage } from '../shared/kit';

const N = 110;
const TINT: Record<Kind, string> = { elliptic: INK.now, parabolic: INK.start, hyperbolic: INK.other };
const SPOTS: [string, number, number][] = [['Laplace’s equation', 0, 0], ['Heat', 1, 0], ['Waves', 2, 0], ['Waves the other way', -2, 0], ['Leaning', -1, 1.2]];
/** Every equation with constant second-order terms is a point in a plane, and a circle divides them. */
export function TypeDiscDemo() {
  const [[d, b], setPoint] = useState<[number, number]>([2, 0.5]);
  const kind = kindOf(d, b, 0.04);
  const lines = characteristics(d, b);
  const values = useMemo(() => {
    const at = (x: number, y: number) => {
      if (kind !== 'parabolic') return pokeAnswer(d, b, x, y);
      // Heat with its warmth spreading along the one characteristic and its time running across it.
      const a = 0.5 * Math.atan2(b, d);
      const t = -Math.sin(a) * x + Math.cos(a) * y;
      const time = Math.cos(a) < 0 ? -t : t;
      return time > 0.01 ? 0.5 * bell(Math.cos(a) * x + Math.sin(a) * y, 0.35 * time) : 0;
    };
    const out = Float64Array.from({ length: N * N }, (_, i) => at(((i % N) + 0.5) / N * 2 - 1, 1 - ((Math.floor(i / N) + 0.5) / N) * 2));
    let [lo, hi] = [Infinity, 0];
    for (const v of out) {
      lo = Math.min(lo, v);
      hi = Math.max(hi, v);
    }
    // The logarithm of the elliptic answer has no natural zero; its smallest value in the picture serves.
    return { out, lo: kind === 'elliptic' ? lo : 0, hi: kind === 'elliptic' ? lo + 0.75 * (hi - lo) : hi };
  }, [d, b, kind]);
  const move = (x: number, y: number) => {
    const r = Math.hypot(x, y);
    const k = r > 2.35 ? 2.35 / r : 1;
    // The circle itself is hard to hit by hand, so it pulls.
    const snap = Math.abs(r - 1) < 0.06 ? 1 / r : k;
    setPoint([x * snap, y * snap]);
  };
  const coefficient = (v: number) => (v < 0 ? `− ${fmt(-v, 2)}` : `+ ${fmt(v, 2)}`);
  return (
    <DemoFrame>
      <Pair>
        <Panel title="All equations of this form: drag the point">
          <Stage
            label={`The plane of equations. This one is ${kind}`}
            height={(w) => Math.min(w, 380)}
            pointer={{ start: (x, y, w, h) => { const s = Math.min(w, h) / 5; move((x - w / 2) / s, (h / 2 - y) / s); return {}; }, move: (x, y, _q, w, h) => { const s = Math.min(w, h) / 5; move((x - w / 2) / s, (h / 2 - y) / s); } }}
            draw={(ctx, w, h) => {
              const s = Math.min(w, h) / 5;
              ctx.fillStyle = INK.otherSoft;
              ctx.fillRect(0, 0, w, h);
              ctx.beginPath();
              ctx.arc(w / 2, h / 2, s, 0, 2 * Math.PI);
              ctx.fillStyle = '#23285a';
              ctx.fill();
              ctx.lineWidth = 4;
              ctx.strokeStyle = INK.start;
              ctx.stroke();
              label(ctx, 'elliptic', w / 2, h / 2 + 0.6 * s, INK.now, 'center');
              label(ctx, 'hyperbolic', w / 2, h / 2 - 1.9 * s, INK.other, 'center');
              label(ctx, 'parabolic: the circle', w / 2, h / 2 + 1.35 * s, INK.start, 'center');
              for (const [name, x, y] of SPOTS.slice(0, 3)) {
                disc(ctx, w / 2 + x * s, h / 2 - y * s, 3.5, INK.exact);
                label(ctx, name, clamp(w / 2 + x * s, 40, w - 40), h / 2 - y * s - 13, INK.text, 'center');
              }
            }}
            overlay={(w, h) => {
              const s = Math.min(w, h) / 5;
              return <Grip x={w / 2 + d * s} y={h / 2 - b * s} colour={INK.exact} name="Equation" value={`${kind}, ${fmt(d, 2)}, ${fmt(b, 2)}`} onMove={(x, y) => move((x - w / 2) / s, (h / 2 - y) / s)} onNudge={(x, y) => setPoint([clamp(d + 0.1 * x, -2.3, 2.3), clamp(b + 0.1 * y, -2.3, 2.3)])} />;
            }}
          />
        </Panel>
        <Panel title="What it does with a poke in the middle">
          <Stage
            label={`The answer to a poke, for an equation that is ${kind}`}
            height={(w) => Math.min(w, 380)}
            draw={(ctx, w, h) => {
              const s = Math.min(w, h);
              const [ox, oy] = [(w - s) / 2, (h - s) / 2];
              const { out, lo, hi } = values;
              paintGrid(ctx, N, N, (i) => 0.04 + (0.8 * (out[i] - lo)) / (hi - lo || 1), EMBER, { x: ox, y: oy, w: s, h: s });
              for (const a of lines) for (let k = -4; k <= 4; k++) {
                const [cx, cy] = [w / 2 - Math.sin(a) * k * s * 0.17, h / 2 - Math.cos(a) * k * s * 0.17];
                ctx.save();
                ctx.beginPath();
                ctx.rect(ox, oy, s, s);
                ctx.clip();
                line(ctx, cx - Math.cos(a) * 2 * s, cy + Math.sin(a) * 2 * s, cx + Math.cos(a) * 2 * s, cy - Math.sin(a) * 2 * s, k ? 'rgba(45, 212, 191, 0.4)' : INK.other, k ? 1 : 2);
                ctx.restore();
              }
              disc(ctx, w / 2, h / 2, 5, INK.exact);
            }}
          />
        </Panel>
      </Pair>
      <div className="border-t bg-[#0a0a1a] px-3 py-4 text-center font-serif text-lg text-white sm:text-xl">
        {fmt(1 + d, 2)} u<sub>xx</sub> {coefficient(2 * b)} u<sub>xy</sub> {coefficient(1 - d)} u<sub>yy</sub> = 0
        <span className="ml-3 font-sans text-sm font-semibold" style={{ color: TINT[kind] }}>{kind}</span>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.other}>characteristics: lines along which news travels</Key>
          <Scale colours={EMBER} from="untouched" to="moved most" />
        </Legend>
        <Row>
          {SPOTS.map(([name, x, y]) => (
            <ActionButton key={name} onClick={() => setPoint([x, y])}>{name}</ActionButton>
          ))}
        </Row>
        <KeepPoint name="equation" x={d} y={b} max={2.4} onRestore={(x, y) => setPoint([x, y])} />
        <Callout>
          {kind === 'elliptic'
            ? 'No real direction carries news, so the poke is felt everywhere at once and the answer is smooth away from it. There is no before and no after here.'
            : kind === 'hyperbolic'
              ? 'Two families of lines carry news. The poke is felt inside one wedge, between its two edges, and nowhere else. One direction has become time.'
              : 'On the circle the two families of lines have merged into one. Add a single slope, and you have the heat equation: it is felt at once along a whole line, and never before.'}
        </Callout>
        <DemoNote>What counts is the sign of B<sup>2</sup> − AC, where A, 2B and C are the three coefficients. Two opposite wedges are possible. The one that points upwards is taken as later, or the one to the right if they lie flat. The picture on the circle includes one first-order term, without which nothing would happen.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
