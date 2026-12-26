'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { makeRng } from '@/lib/mechanics/numerics';
import { animalSkin, calmState, skinStep, stepSkin, type Mix, type Skin } from '@/lib/pdes/patterns';
import { colourAt, LEOPARD } from '../shared/colours';
import { Surface3D, type Model } from '../shared/Surface3D';
import { Callout, clamp, DemoControls, DemoFrame, DemoNote, fmt, INK, Key, label, LabeledSlider, Legend, line, Panel, PlayButtons, Row, Scale, Sliders, Stage, useRunning } from '../shared/kit';

const MIX: Mix = { a: 0.1, b: 0.9, d: 20 };
/** Points to a spacing that the triangles can still carry. */
const [LEAST, MOST] = [0.032, 0.32];
/** Distance round the parts of the figure, and the spacing in units of the mixture. */
const PARTS = [['belly', 2.35], ['leg', 0.75], ['tail', 0.55]] as const;
const SPACE = 11;
let shared: Skin | null = null;
/** The same two chemicals on the skin of an animal. */
export function CoatDemo() {
  const [skin, setSkin] = useState<Skin | null>(shared);
  const [scale, setScale] = useState(0.045);
  const [running, setRunning] = useRunning();
  const [speed, setSpeed] = useState(8);
  useEffect(() => {
    if (skin) return;
    const t = setTimeout(() => setSkin((shared ??= animalSkin(0.055))), 60);
    return () => clearTimeout(t);
  }, [skin]);
  const model = useMemo<Model | null>(() => skin && { points: skin.positions, triangles: skin.triangles, normals: skin.normals }, [skin]);
  const world = useRef<{ u: Float32Array; v: Float32Array; p: Float32Array; q: Float32Array; owed: number } | null>(null);
  const seed = useRef(5);
  const begin = () => {
    if (!skin) return;
    const n = skin.positions.length / 3;
    const r = makeRng(seed.current++);
    const [u0, v0] = calmState(MIX);
    world.current = { u: Float32Array.from({ length: n }, () => u0 * (1 + 0.06 * (r.uniform() - 0.5))), v: new Float32Array(n).fill(v0), p: new Float32Array(n), q: new Float32Array(n), owed: 0 };
  };
  const latest = useRef({ scale, running, speed });
  latest.current = { scale, running, speed };
  const move = (_points: Float32Array, colours: Float32Array, dt: number) => {
    if (!skin) return;
    if (!world.current) begin();
    const w = world.current!;
    const { scale: s, running: on, speed: fast } = latest.current;
    const step = skinStep(skin, MIX, s);
    if (on) {
      w.owed += dt * fast;
      const until = performance.now() + 10;
      while (w.owed > step && performance.now() < until) {
        stepSkin(skin, w.u, w.v, w.p, w.q, MIX, s, step);
        [w.u, w.v, w.p, w.q] = [w.p, w.q, w.u, w.v];
        w.owed -= step;
      }
      w.owed = Math.min(w.owed, 4 * step);
    }
    for (let i = 0; i < w.u.length; i++) {
      const [r, g, b] = colourAt(LEOPARD, clamp(0.5 * w.u[i], 0, 1));
      colours[3 * i] = (r / 255) ** 2;
      colours[3 * i + 1] = (g / 255) ** 2;
      colours[3 * i + 2] = (b / 255) ** 2;
    }
  };
  const touch = (at: { x: number; y: number; z: number }, phase: string) => {
    if (phase === 'end' || !skin || !world.current) return;
    const { u } = world.current;
    for (let i = 0; i < u.length; i++) {
      const r2 = (skin.positions[3 * i] - at.x) ** 2 + (skin.positions[3 * i + 1] - at.y) ** 2 + (skin.positions[3 * i + 2] - at.z) ** 2;
      if (r2 < 0.02) u[i] = Math.min(4, u[i] + 0.8 * (1 - r2 / 0.02));
    }
  };
  const spots = 2.35 / (SPACE * scale);
  return (
    <DemoFrame>
      {model ? (
        <Surface3D label="An animal whose coat is growing" model={model} move={move} onTouch={touch} height={420} distance={6.6} view={[-1.15, 0.24]} shine={0.25} />
      ) : (
        <Stage label="The skin is being prepared" height={() => 420} draw={(ctx, w, h) => label(ctx, 'Preparing the skin …', w / 2, h / 2, INK.text, 'center')} />
      )}
      <Panel title="How many spacings fit round each part">
        <Stage label="Spacings that fit round the belly, a leg and the tail" height={() => 112} draw={(ctx, w, h) => {
          const X = (n: number) => 64 + (Math.min(n, 7.4) / 7.4) * (w - 78);
          line(ctx, X(1), 6, X(1), h - 20, INK.start, 1.6, [5, 4]);
          label(ctx, 'room for one', X(1) + 6, h - 10, INK.start);
          PARTS.forEach(([name, round], i) => {
            const y = 16 + 26 * i;
            label(ctx, name, 56, y, INK.text, 'right');
            ctx.fillStyle = round / (SPACE * scale) > 1.6 ? INK.now : INK.other;
            ctx.fillRect(X(0), y - 6, X(round / (SPACE * scale)) - X(0), 12);
          });
        }} />
      </Panel>
      <DemoControls>
        <Legend>
          <Key colour={INK.now}>spots can sit side by side</Key>
          <Key colour={INK.other}>rings, or nothing</Key>
          <Scale colours={LEOPARD} from="little pigment-maker" to="much" />
        </Legend>
        <Row>
          <PlayButtons running={running} onToggle={() => setRunning(!running)} onReset={begin} resetLabel="Grow a new coat" />
        </Row>
        <Sliders>
          <LabeledSlider label="Size of the animal while the coat forms" value={Math.round(100 * Math.log(MOST / scale) / Math.log(MOST / LEAST))} min={0} max={100} step={1} displayValue={spots < 1 ? 'tiny' : `about ${fmt(spots, spots < 3 ? 1 : 0)} spacings round the belly`} onValueChange={(v) => setScale(MOST * (LEAST / MOST) ** (v / 100))} />
          <LabeledSlider label="Speed" value={speed} min={1} max={20} step={1} onValueChange={setSpeed} />
        </Sliders>
        <Callout>
          {spots < 0.9
            ? 'On so small an animal no spacing fits, neither round nor along, and the coat stays plain or nearly so. The recipe is the same as for the leopard.'
            : spots < 2.6
              ? 'Now a few spacings fit, and the animal comes out in large patches, with bands where it is thin.'
              : 'Many spacings fit round the body, so spots come up all over it. Follow them down the tail: it is too thin for two spots side by side, so there they close into rings.'}
        </Callout>
        <DemoNote>The rule of the demo above, on {skin ? (skin.positions.length / 3).toLocaleString('en-GB') : 'several thousand'} points of a closed surface, worked out on the processor. The spreading is slowed at the few points that sit too close together, and a small animal needs shorter steps, so its coat takes longer. Touch the skin to add pigment-maker. The figure is nobody’s portrait: whether real cats use chemicals in this way is not settled.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
