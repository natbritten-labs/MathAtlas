'use client';

import { useMemo, useRef, useState } from 'react';
import { makeRng } from '@/lib/mechanics/numerics';
import { SCHNAKENBERG, type Dab, type Field } from '@/lib/pdes/field';
import { calmState, fateOf, growth, spacing, type Fate } from '@/lib/pdes/patterns';
import { LEOPARD } from '../shared/colours';
import { FieldView, newHandle, type FieldHandle } from '../shared/FieldView';
import type { Look } from '../shared/fieldEngine';
import { ActionButton, Callout, chart, clamp, DemoControls, DemoFrame, DemoNote, DemoStat, fmt, Grip, INK, Key, KeepPoint, LabeledSlider, layout, Legend, Pair, Panel, picture, paste, PlayButtons, Row, Scale, Stage, Stats, trace, useRunning, type Axes } from '../shared/kit';

const [NX, NY] = [256, 128];
const H = 0.8;
const COAT: Look = { value: (s, at, _m, o) => 0.5 * s[at] * o[0], glsl: 'return 0.5 * s.x * O[0];', colours: LEOPARD, relief: 1.2 };
const MAP: Axes = { x: [0, 0.42], y: [0.2, 1.8], xTicks: [0, 0.1, 0.2, 0.3, 0.4], yTicks: [0.5, 1, 1.5], xName: 'supply of the pigment-maker, a', yName: 'supply of the partner, b', bottom: 38 };
const FATE_COLOURS: Record<Fate, [number, number, number]> = { pattern: [146, 92, 34], calm: [28, 34, 74], beating: [92, 30, 60] };
/** Two chemicals that spread at different speeds: a calm mixture that cannot stay calm. */
export function LeopardSpotsDemo() {
  const handle = useRef<FieldHandle>(newHandle());
  const [mix, setMix] = useState({ a: 0.1, b: 0.9 });
  const [d, setD] = useState(20);
  const [running, setRunning] = useRunning();
  const [seen, setSeen] = useState({ spacing: 0, contrast: 0, time: 0, wild: false });
  const seed = useRef(1);
  const since = useRef(0);
  const m = { ...mix, d };
  const fate = fateOf(m);
  const [u0, v0] = calmState(m);
  const dt = (0.2 * H * H) / Math.max(1, d);
  const setup = (f: Field) => {
    const r = makeRng(seed.current);
    for (let i = 0; i < f.nx * f.ny; i++) f.state.set([u0 * (1 + 0.04 * (r.uniform() - 0.5)), v0, 0, 0], 4 * i);
  };
  const time = useRef(0);
  const measure = (h: FieldHandle, frame: number) => {
    since.current += frame;
    if (since.current < 0.6 || !h.engine) return;
    since.current = 0;
    const s = h.engine.read().state.filter((_, i) => i % 4 === 0);
    const wild = !s.every(Number.isFinite);
    const got = wild ? { spacing: 0, contrast: 0 } : spacing(s, NX, NY);
    setSeen({ spacing: got.spacing * H, contrast: got.contrast, time: time.current, wild });
  };
  const map = useMemo(() => {
    const [w, h] = [84, 64];
    return picture(w, h, (data) => {
      for (let i = 0; i < w * h; i++) data.set([...FATE_COLOURS[fateOf({ a: (((i % w) + 0.5) / w) * 0.42, b: 1.8 - ((Math.floor(i / w) + 0.5) / h) * 1.6, d }).fate], 255], 4 * i);
    });
  }, [d]);
  const best = fate.k ? (2 * Math.PI) / fate.k : 0;
  const grown = seen.contrast > 0.2;
  const choose = (a: number, b: number) => setMix({ a: clamp(a, 0.005, 0.42), b: clamp(b, 0.2, 1.8) });
  const restart = () => {
    seed.current++;
    time.current = 0;
    setSeen({ spacing: 0, contrast: 0, time: 0, wild: false });
    handle.current.reset();
  };
  const dab = (from: [number, number], to: [number, number]): Dab => ({ from, to, radius: 5, state: [1.6, 0, 0, 0], stateWeight: [1, 0, 0, 0], add: true });
  return (
    <DemoFrame>
      <FieldView
        handle={handle}
        rule={SCHNAKENBERG}
        look={COAT}
        options={[1 / (u0 || 1)]}
        nx={NX}
        ny={NY}
        setup={setup}
        params={[dt / (H * H), dt, m.a, m.b, d]}
        running={running}
        speed={2600}
        most={48}
        still={9000}
        label="A skin on which two chemicals react and spread"
        brush={dab}
        onFrame={(h, frame) => {
          time.current = h.steps * dt;
          measure(h, frame);
        }}
      />
      <Pair>
        <Panel title="What becomes of each mixture: drag the point">
          <Stage
            label="Map of all mixtures"
            height={() => 230}
            pointer={{ start: (x, y, w, h) => { const p = layout(w, h, MAP); choose(p.atX(x), p.atY(y)); return {}; }, move: (x, y, _s, w, h) => { const p = layout(w, h, MAP); choose(p.atX(x), p.atY(y)); } }}
            draw={(ctx, w, h) => {
              const p = layout(w, h, MAP);
              paste(ctx, map, p.left, p.top, p.right - p.left, p.bottom - p.top, true);
              chart(ctx, w, h, MAP);
            }}
            overlay={(w, h) => {
              const p = layout(w, h, MAP);
              return <Grip x={p.X(mix.a)} y={p.Y(mix.b)} colour={INK.start} name="Mixture" value={`${fmt(mix.a, 2)}, ${fmt(mix.b, 2)}`} onMove={(x, y) => choose(p.atX(x), p.atY(y))} onNudge={(x, y) => choose(mix.a + 0.01 * x, mix.b + 0.05 * y)} />;
            }}
          />
        </Panel>
        <Panel title="Turing’s sum: how fast each spacing grows out of calm">
          <Stage label="Growth rate against spacing" height={() => 230} draw={(ctx, w, h) => {
            const c = chart(ctx, w, h, { x: [4, 40], y: [-1, 0.8], xTicks: [5, 10, 20, 30, 40], yTicks: [0], xName: 'spacing of the ripple', yName: 'growth rate' });
            c.curve(trace((s) => clamp(growth(m, (2 * Math.PI) / s), -3, 3), 4, 40, 200), INK.now, 2.6);
            if (best) c.upright(best, INK.start);
            if (grown && seen.spacing) c.upright(seen.spacing, INK.other);
          }} />
        </Panel>
      </Pair>
      <DemoControls>
        <Legend>
          <Scale colours={LEOPARD} from="little pigment-maker" to="much" />
          <Key colour="rgb(146, 92, 34)" dot>pattern</Key>
          <Key colour="rgb(52, 62, 128)" dot>stays calm</Key>
          <Key colour="rgb(132, 48, 88)" dot>beats in time</Key>
          <Key colour={INK.start} dashed>foretold spacing</Key>
          <Key colour={INK.other} dashed>measured</Key>
        </Legend>
        <Row>
          <PlayButtons running={running} onToggle={() => setRunning(!running)} onReset={restart} resetLabel="Wipe and grow again" />
          <ActionButton onClick={() => { setMix({ a: 0.1, b: 0.9 }); setD(20); restart(); }}>First mixture</ActionButton>
        </Row>
        <LabeledSlider label="How much faster the partner spreads" value={d} min={1} max={40} step={0.5} displayValue={`${fmt(d, 1)} times`} onValueChange={setD} />
        <KeepPoint name="mixture" x={mix.a} y={mix.b} max={2} onRestore={choose} />
        <Stats>
          <DemoStat value={best ? fmt(best, 1) : 'none'} label="spacing foretold from calm" />
          <DemoStat value={grown ? fmt(seen.spacing, 1) : 'no pattern yet'} label="spacing measured in the skin" />
          <DemoStat value={fmt(seen.time, 0)} label="time" />
        </Stats>
        <Callout tone={seen.wild ? 'rose' : undefined}>
          {seen.wild
            ? 'The numbers have run away. Wipe the skin and grow it again.'
            : fate.fate === 'calm'
              ? 'Here spreading does what one expects: it smooths. Paint spots, and they fade. Let the partner spread faster, or move the point into the brown.'
              : fate.fate === 'beating'
                ? 'This mixture is restless even in a stirred glass. It beats, and any pattern comes on top of that.'
                : grown
                  ? 'Nobody drew these spots. Where a little more of the first chemical was, it made more of itself and starved the ground around it. Turing’s sum foretells the spacing at birth. As the spots grow up, some split or shift, and the spacing drifts a little from it.'
                  : 'The skin starts almost even, with specks of two per cent. Wait a moment.'}
        </Callout>
        <DemoNote>u<sub>t</sub> = Δu + a − u + u<sup>2</sup>v and v<sub>t</sub> = dΔv + b − u<sup>2</sup>v (Schnakenberg 1979) on {NX} × {NY} cells whose opposite edges are joined. Paint on the skin to add u.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
