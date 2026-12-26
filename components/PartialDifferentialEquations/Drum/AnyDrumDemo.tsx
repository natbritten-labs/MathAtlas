'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { playSamples } from '@/components/Fourier/shared/audio';
import { useDemoSound } from '@/components/WavesAndOptics/shared/kit';
import { drumSound, fading, makeDrum, pitch, SHAPES, SPACING, strike } from '@/lib/pdes/drums';
import { inside, type P2 } from '@/lib/pdes/mesh';
import { colourAt, SWING } from '../shared/colours';
import { paintMesh, ShapePad } from '../shared/ShapePad';
import { Surface3D, type Model } from '../shared/Surface3D';
import { ActionButton, Callout, chart, clamp, DemoControls, DemoFrame, DemoNote, fmt, Grip, INK, Keep, Key, LabeledSlider, Legend, OptionGroup, Pair, Panel, PlayButtons, Row, Stage, useRunning } from '../shared/kit';

const COUNT = 40;
/** Seconds after which the film of one blow starts over. */
const REPEAT = 9;
/** A drum of any outline: draw it, strike it anywhere, watch it move and hear it. */
export function AnyDrumDemo() {
  const [shape, setShape] = useState<P2[]>(() => SHAPES.find((s) => s.id === 'bean')!.shape(SPACING));
  const [name, setName] = useState('bean');
  const [tool, setTool] = useState<'strike' | 'draw'>('strike');
  const [[x, y], setSpot] = useState<[number, number]>([-0.5, 0.2]);
  const [mode, setMode] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const sound = useDemoSound(box);
  const drum = useMemo(() => makeDrum(shape, COUNT), [shape]);
  const amounts = useMemo(() => (mode ? drum.values.map((_, j) => (j === mode - 1 ? 1 : 0)) : strike(drum, x, y)), [drum, mode, x, y]);
  const model = useMemo<Model>(() => {
    const points = new Float32Array(3 * drum.mesh.x.length);
    drum.mesh.x.forEach((v, i) => points.set([v, drum.mesh.y[i], 0], 3 * i));
    return { points, triangles: drum.mesh.triangles.flat() };
  }, [drum]);
  const [running, setRunning] = useRunning();
  const clock = useRef(0.5);
  useEffect(() => void (clock.current = 0.5), [amounts]);
  // The tallest that the skin can get, for a fair scale.
  const tall = useMemo(() => 0.65 / Math.max(1e-6, Math.sqrt(amounts.reduce((s, a) => s + a * a, 0)) * 1.5), [amounts]);
  const heights = useRef(new Float64Array(0));
  const move = (points: Float32Array, colours: Float32Array, dt: number) => {
    if (running) clock.current += dt;
    // The skin has come to rest by then, and is struck again.
    if (!mode && clock.current > REPEAT) clock.current = 0;
    const t = clock.current;
    const n = points.length / 3;
    if (heights.current.length !== n) heights.current = new Float64Array(n);
    const z = heights.current.fill(0);
    amounts.forEach((a, j) => {
      const w = Math.sqrt(drum.values[j]);
      // The film runs about fifty times slower than the sound.
      const now = a * tall * Math.sin(w * 1.3 * t + (mode ? Math.PI / 2 : 0)) * (mode ? 1 : Math.exp(-0.035 * fading(drum.values[j]) * t));
      if (Math.abs(now) < 1e-6) return;
      const m = drum.modes[j];
      for (let i = 0; i < n; i++) z[i] += now * m[i];
    });
    for (let i = 0; i < n; i++) {
      points[3 * i + 2] = z[i];
      const [r, g, b] = colourAt(SWING, 0.5 + clamp(z[i] * 2, -0.42, 0.42));
      colours[3 * i] = (0.12 + r / 255) ** 2;
      colours[3 * i + 1] = (0.12 + g / 255) ** 2;
      colours[3 * i + 2] = (0.14 + b / 255) ** 2;
    }
  };
  const rim = useMemo(() => [...shape, shape[0]].flatMap(([a, b]) => [a, b, 0.004]), [shape]);
  const play = (at: [number, number] | null) => {
    const mix = at ? strike(drum, ...at) : amounts;
    clock.current = 0;
    setRunning(true);
    sound.play((ctx, out) => playSamples(ctx, out, drumSound(drum.values, mix, 2.4, ctx.sampleRate), ctx.sampleRate, { onEnded: sound.ended }));
  };
  const hit = (a: number, b: number) => {
    if (!inside(shape, a, b)) return;
    setMode(0);
    setSpot([a, b]);
    play([a, b]);
  };
  const choose = (id: string) => {
    setName(id);
    setShape(SHAPES.find((s) => s.id === id)!.shape(SPACING));
    setSpot(id === 'bean' ? [-0.5, 0.2] : [0.2, 0.15]);
  };
  const top = pitch(drum.values[COUNT - 1]);
  const loud = amounts.map((a, j) => Math.abs(a) * Math.sqrt(drum.values[j]));
  const loudest = Math.max(1e-9, ...loud);
  const strongest = loud.indexOf(Math.max(...loud));
  return (
    <DemoFrame>
      <div ref={box}>
        <Pair>
          <Panel title={tool === 'draw' ? 'Draw the rim with one stroke' : 'Seen from above: tap to strike'}>
            <ShapePad
              name="The drum from above"
              shape={shape}
              onShape={(s) => {
                setShape(s);
                setName('');
                setTool('strike');
                const middle = s.reduce(([a, b], p) => [a + p[0] / s.length, b + p[1] / s.length], [0, 0]) as [number, number];
                setSpot(inside(s, ...middle) ? middle : [drum.mesh.x[0], drum.mesh.y[0]]);
              }}
              spacing={SPACING}
              drawing={tool === 'draw'}
              onTap={(a, b) => inside(shape, a, b) && (setMode(0), setSpot([a, b]))}
              draw={(ctx, p) => {
                const shown = mode ? mode - 1 : strongest;
                const m = drum.modes[shown];
                const most = m.reduce((s, v) => Math.max(s, Math.abs(v)), 1e-9);
                paintMesh(ctx, p, drum.mesh, (i) => (0.85 * m[i]) / most, SWING);
              }}
              overlay={(p) => (tool === 'strike' && !mode ? <Grip x={p.px(x)} y={p.py(y)} colour={INK.exact} name="Where the drum is struck" value={`${fmt(x, 2)}, ${fmt(y, 2)}`} onMove={(a, b) => { const q = p.at(a, b); if (inside(shape, ...q)) setSpot([q[0], q[1]]); }} onNudge={(a, b) => inside(shape, x + 0.05 * a, y + 0.05 * b) && setSpot([x + 0.05 * a, y + 0.05 * b])} /> : null)}
            />
          </Panel>
          <Surface3D label="The skin of the drum in motion, in slow motion and with its height enlarged" model={model} move={move} threads={() => [{ points: rim, colour: INK.start }]} onTouch={(p, phase) => phase === 'start' && hit(p.x, p.y)} height={380} distance={4.6} shine={0} />
        </Pair>
        <Stage
          label={`The notes in this sound; the lowest is ${fmt(pitch(drum.values[0]), 0)} hertz`}
          height={(w) => clamp(w * 0.24, 150, 200)}
          draw={(ctx, w, h) => {
            const c = chart(ctx, w, h, { x: [0, Math.max(400, top * 1.03)], y: [0, 1.08], xTicks: [0, 200, 400, 600, 800, 1000, 1500, 2000].filter((v) => v < Math.max(400, top)), xName: 'pitch in hertz', yName: 'how loud each note is', left: 14 });
            drum.values.forEach((v, j) => {
              const f = pitch(v);
              c.curve([[f, 0], [f, 0.03]], INK.wall, 1.5);
              c.curve([[f, 0], [f, loud[j] / loudest]], j === strongest ? INK.start : INK.now, 3);
            });
          }}
        />
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.now}>notes of this drum</Key>
          <Key colour={INK.start}>the loudest, whose pattern is shown from above</Key>
        </Legend>
        <Row>
          <ActionButton primary onClick={() => play(null)}>{mode ? 'Play this note' : 'Strike it'}</ActionButton>
          <OptionGroup aria-label="Pointer" options={[{ value: 'strike', label: 'Tap to strike' }, { value: 'draw', label: 'Draw a new drum' }]} value={tool} onValueChange={setTool} />
          <PlayButtons running={running} onToggle={() => setRunning(!running)} />
        </Row>
        <OptionGroup aria-label="Shape" options={SHAPES.map((s) => ({ value: s.id, label: s.name }))} value={name} onValueChange={choose} />
        <LabeledSlider label="One note alone" value={mode} min={0} max={COUNT} step={1} displayValue={mode ? `number ${mode}, ${fmt(pitch(drum.values[mode - 1]), 0)} Hz` : 'off: all of them'} onValueChange={setMode} />
        <Keep name="strike across" value={x} min={-1.7} max={1.7} onRestore={(v) => setSpot([v, y])} />
        <Keep name="strike up" value={y} min={-1.7} max={1.7} onRestore={(v) => setSpot([x, v])} />
        <Callout>
          {mode
            ? mode === 1
              ? 'The lowest note moves the whole skin up and down together. No other note does.'
              : 'Between the coloured parts run lines on which the skin stands still. Strike the drum on one of them, and this note is missing from the sound.'
            : `This blow makes note number ${strongest + 1} the loudest. Strike elsewhere and the same ${COUNT} notes come in another mixture. Only a new rim changes the notes themselves.`}
        </Callout>
        <DemoNote>
          The rim you see is filled with {drum.mesh.triangles.length} triangles, and the first {COUNT} modes are worked out from them. The lowest are right to within about one per cent. All shapes have the same skin, tuned so that a round drum of radius 1 has its lowest note at 110 Hz. The film of a blow starts over by itself; sound comes only when you strike.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
