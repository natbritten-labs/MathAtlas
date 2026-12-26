'use client';

import { useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote } from '@/components/shared/DemoControls';
import { primePowers } from '@/lib/number-systems/finite';
import { BOLD, Callout, clamp, comma, fade, Grip, INK, Key, label, LabeledSlider, Legend, line, roundRect, Row, Rows, SMALL, stamp, Stage, useGlide } from '../shared/kit';

const MOST = 1100;
const RULERS = [2, 3, 5, 7, 11, 13, 17];
const ROWS = RULERS.length;
const PRESETS: [number, number][] = [[1, 1025], [7, 439], [100, 101], [3, 1000], [20, 980]];
const TOP = 232;
const listed = (items: string[]) => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`);
const powerOf = ({ p, k }: { p: number; k: number }) => <>{p}{k > 1 ? <sup>{k}</sup> : null}</>;
export function EveryRulerDemo() {
  const [a, setA] = useState(1);
  const [b, setB] = useState(1025);
  const [ga, gb] = [useGlide(a), useGlide(b)];
  const apart = Math.abs(a - b);
  const parts = primePowers(apart);
  const near = (p: number) => parts.find((f) => f.p === p)?.k ?? 0;
  // A large prime factor takes the place of the last rulers that see nothing.
  const large = parts.map((f) => f.p).filter((p) => !RULERS.includes(p));
  const idle = RULERS.filter((p) => !near(p));
  const out = large.length ? idle.slice(-large.length) : [];
  const rows = [...RULERS.filter((p) => !out.includes(p)), ...large];
  const won = apart > 0 && [2, 3, 5].every((p) => p ** near(p) > 3);
  const hold = (v: number) => clamp(Math.round(v), 0, MOST);
  const X = (w: number, v: number) => 22 + (v / MOST) * (w - 44);
  const back = (w: number, x: number) => ((x - 22) / (w - 44)) * MOST;
  const go = (m: number, n: number) => { setA(m); setB(n); };
  return (
    <DemoFrame>
      <Stage
        height={() => TOP + 27 * ROWS + 26}
        label={apart ? `${a} and ${b} are ${apart} apart by the ordinary ruler. ${rows.map((p) => `By the ruler for ${p}: ${near(p) ? `1/${p ** near(p)}` : '1'}`).join('. ')}.` : `Both numbers are ${a}, so every ruler says 0.`}
        draw={(ctx, w) => {
          const y = 66;
          line(ctx, X(w, 0), y, X(w, MOST), y, INK.axis, 2);
          for (let v = 0; v <= MOST; v += 100) { line(ctx, X(w, v), y - 4, X(w, v), y + 4, INK.axis); if (v % 500 === 0) label(ctx, String(v), X(w, v), y + 27, INK.dim, 'center', SMALL); }
          line(ctx, X(w, ga), y, X(w, gb), y, INK.exact, 5);
          label(ctx, String(a), clamp(X(w, ga), 16, w - 16), 26, INK.one, 'center', BOLD);
          label(ctx, String(b), clamp(X(w, gb), 16, w - 16), 26 - (Math.abs(X(w, a) - X(w, b)) < 40 ? 16 : 0), INK.two, 'center', BOLD);
          // Both bars on one logarithmic scale, so that a product becomes a length laid end to end.
          const len = (v: number) => (Math.log(v) / Math.log(MOST)) * (w - 24);
          label(ctx, apart ? `ordinary ruler: ${comma(apart)} apart` : 'ordinary ruler: 0', 12, 112, INK.exact, 'left', SMALL);
          if (apart > 1) { ctx.fillStyle = INK.exact; roundRect(ctx, 12, 123, len(apart), 18, 4); ctx.fill(); }
          let x = 12;
          for (const { p, k } of parts) for (let i = 0; i < k; i++) {
            const s = len(p);
            ctx.fillStyle = fade(INK.good, i % 2 ? 0.72 : 0.95);
            roundRect(ctx, x + 0.75, 146, s - 1.5, 22, 4);
            ctx.fill();
            stamp(ctx, String(p), x + s / 2, 157.5);
            x += s;
          }
          label(ctx, apart > 1 ? 'just as long: its prime factors, laid end to end' : apart ? 'a distance of 1 has no prime factor' : 'no distance, no steps', 12, 181, INK.good, 'left', SMALL);
          line(ctx, 8, 198, w - 8, 198, INK.grid);
          label(ctx, 'ruler for', 12, 214, INK.dim, 'left', SMALL);
          label(ctx, 'distance', 74, 214, INK.dim, 'left', SMALL);
          label(ctx, 'nearer →', w - 10, 214, INK.dim, 'right', SMALL);
          rows.forEach((p, i) => {
            const [yy, k] = [TOP + 27 * i + 10, near(p)];
            const on = k > 0 || !apart;
            label(ctx, String(p), 12, yy, on ? INK.good : INK.text, 'left', BOLD);
            label(ctx, apart ? (k ? `1/${p ** k}` : '1') : '0', 74, yy, on ? INK.good : INK.dim, 'left', BOLD);
            const from = 126;
            const room = w - from - 10;
            roundRect(ctx, from, yy - 7, room, 14, 4);
            ctx.fillStyle = fade(INK.good, 0.08);
            ctx.fill();
            if (on) { roundRect(ctx, from, yy - 7, apart ? Math.max(6, (room * Math.log(p ** k)) / Math.log(MOST)) : room, 14, 4); ctx.fillStyle = INK.good; ctx.fill(); }
          });
        }}
        overlay={(w) => (
          <>
            <Grip x={X(w, ga)} y={66} colour={INK.one} name="First number" value={String(a)} onMove={(x) => setA(hold(back(w, x)))} onNudge={(x, y) => setA(hold(a + (x || y)))} />
            <Grip x={X(w, gb)} y={66} colour={INK.two} name="Second number" value={String(b)} onMove={(x) => setB(hold(back(w, x)))} onNudge={(x, y) => setB(hold(b + (x || y)))} />
          </>
        )}
      />
      <Legend>
        <Key colour={INK.one}>first number</Key>
        <Key colour={INK.two}>second number</Key>
        <Key colour={INK.exact}>the ordinary distance</Key>
        <Key colour={INK.good}>nearness by a prime ruler</Key>
      </Legend>
      <DemoControls>
        <div className="flex flex-wrap gap-2">{PRESETS.map(([m, n]) => <ActionButton key={`${m} ${n}`} onClick={() => go(m, n)}>{m} and {n}</ActionButton>)}</div>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="First number" value={a} min={0} max={MOST} displayValue={comma(a)} onValueChange={setA} />
          <LabeledSlider label="Second number" value={b} min={0} max={MOST} displayValue={comma(b)} onValueChange={setB} />
        </div>
        <Callout tone={won ? 'emerald' : undefined}>
          {!apart ? <><strong>The same number twice.</strong> Now every ruler says 0. This is the only way to please them all.</>
            : won ? <><strong>You did it.</strong> The rulers for 2, 3 and 5 all put these numbers less than 1/3 apart. That took an ordinary distance of {apart}{apart === 180 ? ', the least that will do' : '. The least that will do is 180'}, which is 4 × 9 × 5.</>
              : parts.length ? <>By the ordinary ruler these numbers are {comma(apart)} apart. By the {parts.length === 1 ? 'ruler' : 'rulers'} for {listed(parts.map((f) => String(f.p)))} they are nearer than 1, and every other prime ruler says exactly 1.</>
                : <><strong>Neighbours on the line.</strong> Yet no prime ruler sees them as near: each of them says 1, the most that it ever says about two whole numbers.</>}
        </Callout>
        <Rows>
          <Row name="ordinary distance">{comma(apart)}{parts.length ? <> = {parts.map((f, i) => <span key={f.p}>{i ? ' × ' : ''}{powerOf(f)}</span>)}</> : null}</Row>
          <Row name="all distances multiplied">{apart ? <>{comma(apart)}{parts.map((f) => ` × 1/${f.p ** f.k}`).join('')} = 1</> : '0'}</Row>
        </Rows>
        <DemoNote><strong>A challenge:</strong> find two different numbers that are less than 1/3 apart by the rulers for 2, 3 and 5 at once. The ruler for p says 1/p<sup>k</sup> when p<sup>k</sup> is the highest power of p that divides the difference. In the two long bars, lengths stand for logarithms, so numbers that are multiplied lie end to end.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
