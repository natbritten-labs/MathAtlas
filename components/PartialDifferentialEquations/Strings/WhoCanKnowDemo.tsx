'use client';

import { useMemo, useState } from 'react';
import { bell } from '@/lib/pdes/heat';
import { erf } from '@/lib/pdes/waves';
import { SWING } from '../shared/colours';
import { CurvePad, CURVES, sample } from '../shared/CurvePad';
import { Callout, clamp, DemoControls, DemoFrame, DemoNote, DemoStat, fmt, Grip, INK, Keep, Key, label, LabeledSlider, Legend, line, OptionGroup, paintGrid, Panel, Row, sci, Stage, Stats } from '../shared/kit';

const [N, NX, NT] = [161, 161, 90];
const TOP = 0.6;
/** How far heat spreads in the time that a wave needs to cross the picture. */
const SPREAD = 0.03;
/** Space across, time upwards: the part of the start that a point can feel, and the part of the future that a tap can touch. */
export function WhoCanKnowDemo() {
  const [start, setStart] = useState(() => sample(CURVES.two, N));
  const [law, setLaw] = useState<'wave' | 'heat'>('wave');
  const [view, setView] = useState<'all' | 'tap'>('all');
  const [[x, t], setPoint] = useState<[number, number]>([0.62, 0.22]);
  const [tap, setTap] = useState(0.3);
  // What a tap at one place adds: an even rise inside the wedge for waves, a bell for heat.
  const added = useMemo(() => (law === 'wave' ? (a: number, s: number) => 0.25 * (erf((a - tap + s) / 0.012) - erf((a - tap - s) / 0.012)) : (a: number, s: number) => (s > 0 ? 0.06 * bell(a - tap, SPREAD * s + 6e-5) : 0)), [law, tap]);
  const plain = useMemo(() => {
    const f = (q: number) => {
      if (q <= 0 || q >= 1) return 0;
      const i = Math.min(N - 2, Math.floor(q * (N - 1)));
      const u = q * (N - 1) - i;
      return (1 - u) * start[i] + u * start[i + 1];
    };
    return law === 'wave'
      ? (a: number, s: number) => 0.5 * (f(a - s) + f(a + s))
      : (a: number, s: number) => {
          if (s < 2e-3) return f(a);
          let [sum, all] = [0, 0];
          const w = Math.sqrt(2 * SPREAD * s);
          for (let k = -24; k <= 24; k++) {
            const g = Math.exp(-((k / 8) ** 2) / 2);
            sum += g * f(a + (k / 8) * w);
            all += g;
          }
          return sum / all;
        };
  }, [start, law]);
  const picture = useMemo(() => Float64Array.from({ length: NX * NT }, (_, i) => {
    const [a, s] = [(i % NX) / (NX - 1), TOP * (1 - Math.floor(i / NX) / (NT - 1))];
    return (view === 'all' ? plain(a, s) : 0) + added(a, s);
  }), [plain, added, view]);
  const change = added(x, t);
  const felt = law === 'wave' ? Math.abs(x - tap) < t : true;
  const move = (a: number, s: number) => setPoint([clamp(a, 0, 1), clamp(s, 0.01, TOP)]);
  return (
    <DemoFrame>
      <Panel title="A long string or rod: place across, time upwards">
        <Stage
          label="The history of the string with the reader's point and the tap"
          height={(w) => clamp(w * 0.52, 240, 400)}
          pointer={{ start: (px, py, w, h) => { move(px / w, TOP * (1 - py / h)); return {}; }, move: (px, py, _s, w, h) => move(px / w, TOP * (1 - py / h)) }}
          draw={(ctx, w, h) => {
            paintGrid(ctx, NX, NT, (i) => 0.5 + 0.5 * clamp(picture[i], -1, 1), SWING, { x: 0, y: 0, w, h });
            const [X, Y] = [(a: number) => a * w, (s: number) => h * (1 - s / TOP)];
            if (law === 'wave') {
              ctx.fillStyle = 'rgba(248, 250, 252, 0.16)';
              ctx.beginPath();
              ctx.moveTo(X(x), Y(t));
              ctx.lineTo(X(x - t), Y(0));
              ctx.lineTo(X(x + t), Y(0));
              ctx.fill();
              line(ctx, X(x), Y(t), X(x - t), Y(0), INK.exact, 1.6);
              line(ctx, X(x), Y(t), X(x + t), Y(0), INK.exact, 1.6);
              line(ctx, X(tap), Y(0), X(tap - TOP), Y(TOP), INK.start, 1.6, [5, 4]);
              line(ctx, X(tap), Y(0), X(tap + TOP), Y(TOP), INK.start, 1.6, [5, 4]);
            }
            line(ctx, X(law === 'wave' ? x - t : 0), h - 2, X(law === 'wave' ? x + t : 1), h - 2, INK.exact, 5);
            label(ctx, 'tapped here', clamp(X(tap), 40, w - 40), h - 14, INK.start, 'center');
          }}
          overlay={(w, h) => <Grip x={x * w} y={h * (1 - t / TOP)} colour={INK.exact} name="Your point" value={`${fmt(x, 2)} along, time ${fmt(t, 2)}`} onMove={(a, b) => move(a / w, TOP * (1 - b / h))} onNudge={(a, b) => move(x + 0.02 * a, t + 0.02 * b)} />}
        />
      </Panel>
      <CurvePad label="The start" values={start} onChange={setStart} axes={{ x: [0, 1], y: [-1.1, 1.1], left: 0, right: 0, bottom: 10, yTicks: [0], yName: 'the start: draw on it' }} height={(w) => clamp(w * 0.2, 110, 160)} extra={(c, ctx, w, h) => {
        ctx.fillStyle = 'rgba(248, 250, 252, 0.12)';
        const [a, b] = law === 'wave' ? [x - t, x + t] : [0, 1];
        ctx.fillRect(c.X(clamp(a, 0, 1)), 22, c.X(clamp(b, 0, 1)) - c.X(clamp(a, 0, 1)), h - 32);
        c.upright(tap, INK.start, [4, 4]);
      }} />
      <DemoControls>
        <Legend>
          <Key colour={INK.exact}>your point and the part of the start that it can feel</Key>
          <Key colour={INK.start} dashed>the tap and the part of the future that it can touch</Key>
        </Legend>
        <Row>
          <OptionGroup aria-label="Law" options={[{ value: 'wave', label: 'Waves' }, { value: 'heat', label: 'Heat' }]} value={law} onValueChange={setLaw} />
          <OptionGroup aria-label="Picture shows" options={[{ value: 'all', label: 'Everything' }, { value: 'tap', label: 'Only what the tap changed' }]} value={view} onValueChange={setView} />
        </Row>
        <LabeledSlider label="Where it is tapped at the start" value={tap} min={0} max={1} step={0.01} displayValue={fmt(tap, 2)} onValueChange={setTap} />
        <Keep name="point along" value={x} min={0} max={1} onRestore={(v) => setPoint([v, t])} />
        <Keep name="point time" value={t} min={0.01} max={TOP} onRestore={(v) => setPoint([x, v])} />
        <Stats>
          <DemoStat value={fmt(plain(x, t) + change, 3)} label="height at your point" />
          <DemoStat value={Math.abs(change) < 1e-12 ? (law === 'wave' ? '0' : 'under 10^{−12}') : Math.abs(change) < 0.001 ? sci(change, 1) : fmt(change, 3)} label="of which the tap did" />
        </Stats>
        <Callout>
          {law === 'heat'
            ? 'Every point of the start has a say at your point, however little. Heat has no horizon.'
            : felt
              ? 'The tap lies inside your triangle, so news of it has arrived. Move the tap out of the shaded stretch and your point will not know that it happened.'
              : 'The tap lies outside your triangle. You could change the start there in any way at all, and nothing at your point would be different.'}
        </Callout>
        <DemoNote>The slanted lines are the characteristics. A tap gives the string a speed at one place and leaves its height alone. For heat, the tap is a drop of warmth, and the clock is scaled so that both laws fit the picture.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
