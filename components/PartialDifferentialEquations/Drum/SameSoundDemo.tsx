'use client';

import { useMemo, useRef, useState } from 'react';
import { GWW_DRUMS } from '@/lib/fourier/drums';
import { playSamples } from '@/components/Fourier/shared/audio';
import { useDemoSound } from '@/components/WavesAndOptics/shared/kit';
import { drumSound, folded, makeDrum, sides, transplant } from '@/lib/pdes/drums';
import { inside, valueAt, type Mesh, type P2 } from '@/lib/pdes/mesh';
import { SWING } from '../shared/colours';
import { paintMesh, plan, trace2 } from '../shared/ShapePad';
import { ActionButton, Callout, clamp, DemoControls, DemoFrame, DemoNote, DemoStat, fmt, INK, label, LabeledSlider, OptionGroup, Pair, Panel, Row, Stage, Stats } from '../shared/kit';

const COUNT = 24;
const REACH = 3.4;
/** Pitches are raised so that two such large drums sound in a pleasant range. */
const LIFT = 9;
/** Two drums of different shape and equal sound, and the recipe that turns each pattern of one into a pattern of the other. */
export function SameSoundDemo() {
  const [mode, setMode] = useState(5);
  const [piece, setPiece] = useState(0);
  const [view, setView] = useState<'whole' | 'recipe'>('recipe');
  const box = useRef<HTMLDivElement>(null);
  const sound = useDemoSound(box);
  const { one, two, a, b, recipe } = useMemo(() => {
    const [one, two] = GWW_DRUMS.map((g) => makeDrum(sides(g.vertices, 0.2), COUNT, 0.2));
    return { one, two, ...transplant() };
  }, []);
  const k = mode - 1;
  const first = one.modes[k];
  const most = first.reduce((s, v) => Math.max(s, Math.abs(v)), 0);
  // The same three pieces folded together, at every point of the second drum. It is calculated from the first drum alone.
  const built = useMemo(() => {
    const out = new Float64Array(two.mesh.x.length);
    for (let i = 0; i < out.length; i++) {
      const [x, y] = [two.mesh.x[i], two.mesh.y[i]];
      if (two.mesh.edge[i]) continue;
      const cell = b.tiles.findIndex((t) => inside(t, x + 1e-7, y + 2e-7));
      if (cell < 0) continue;
      recipe[cell].forEach((c, j) => c && (out[i] += c * (valueAt(one.mesh, first, ...folded(b.tiles[cell], a.tiles[j], x, y)) ?? 0)));
    }
    return out;
  }, [one, two, a, b, recipe, first]);
  const mostB = built.reduce((s, v) => Math.max(s, Math.abs(v)), 1e-9);
  const parts = recipe[piece];
  const centre = (t: readonly P2[]): P2 => [(t[0][0] + t[1][0] + t[2][0]) / 3, (t[0][1] + t[1][1] + t[2][1]) / 3];
  const drawDrum = (which: 0 | 1) => (ctx: CanvasRenderingContext2D, w: number, h: number) => {
    const p = plan(w, h, REACH);
    const [mesh, v, top, t]: [Mesh, Float64Array, number, typeof a] = which ? [two.mesh, built, mostB, b] : [one.mesh, first, most, a];
    paintMesh(ctx, p, mesh, (i) => (0.9 * v[i]) / top, SWING);
    trace2(ctx, p, t.corners);
    ctx.strokeStyle = INK.start;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    if (view === 'whole') return;
    t.tiles.forEach((tile, i) => {
      trace2(ctx, p, tile);
      ctx.strokeStyle = 'rgba(248, 250, 252, 0.35)';
      ctx.lineWidth = 1;
      ctx.stroke();
      const chosen = which ? i === piece : parts[i] !== 0;
      if (!chosen) return;
      ctx.strokeStyle = INK.exact;
      ctx.lineWidth = 2.6;
      ctx.stroke();
      const [x, y] = centre(tile);
      label(ctx, which ? '?' : parts[i] > 0 ? '+' : '−', p.px(x), p.py(y), INK.exact, 'center', 'bold 20px system-ui, sans-serif');
    });
  };
  const height = (w: number) => clamp(w * 0.9, 240, 360);
  const play = (d: typeof one) => {
    const mix = d.values.map((v, j) => (j % 3 ? 0.6 : 1) / Math.sqrt(v));
    sound.play((ctx, out) => playSamples(ctx, out, drumSound(d.values.map((v) => v * LIFT), mix, 2.2, ctx.sampleRate), ctx.sampleRate, { onEnded: sound.ended }));
  };
  const gap = Math.max(...one.values.map((v, i) => Math.abs(two.values[i] / v - 1)));
  return (
    <DemoFrame>
      <div ref={box}>
        <Pair>
          <Panel title="Drum 1: one of its patterns" tone={INK.text}>
            <Stage label={`Pattern ${mode} of the first drum`} height={height} draw={drawDrum(0)} />
          </Panel>
          <Panel title="Drum 2: put together from pieces of drum 1" tone={INK.text}>
            <Stage
              label={`Pattern ${mode} of the second drum, made of pieces of the first`}
              height={height}
              pointer={{
                start: (x, y, w, h) => {
                  const q = plan(w, h, REACH).at(x, y);
                  const i = b.tiles.findIndex((t) => inside(t, ...q));
                  if (i >= 0) {
                    setPiece(i);
                    setView('recipe');
                  }
                  return {};
                },
                move: () => {},
              }}
              draw={drawDrum(1)}
            />
          </Panel>
        </Pair>
      </div>
      <DemoControls>
        <Row>
          <ActionButton primary onClick={() => play(one)}>Hear drum 1</ActionButton>
          <ActionButton primary onClick={() => play(two)}>Hear drum 2</ActionButton>
          <OptionGroup aria-label="Show" options={[{ value: 'recipe', label: 'Show the pieces' }, { value: 'whole', label: 'Only the patterns' }]} value={view} onValueChange={setView} />
        </Row>
        <LabeledSlider label="Pattern" value={mode} min={1} max={COUNT} step={1} onValueChange={setMode} />
        {view === 'recipe' && <LabeledSlider label="Triangle of drum 2" value={piece + 1} min={1} max={7} step={1} onValueChange={(v) => setPiece(v - 1)} />}
        <Stats>
          <DemoStat value={fmt(one.values[k], 3)} label="square of the frequency, drum 1" />
          <DemoStat value={fmt(two.values[k], 3)} label="drum 2, worked out on its own" />
          <DemoStat value={`${fmt(100 * gap, 2)}%`} label={`largest difference among ${COUNT} notes, from the size of the triangles`} />
        </Stats>
        <Callout>
          {view === 'recipe'
            ? 'Each triangle of drum 2 is filled with three triangles of drum 1, folded on top of each other and added up with the signs shown. The creases match across every inner edge, and at the rim everything cancels to zero. So the result is a true pattern of drum 2, with the same frequency.'
            : 'The patterns look nothing like each other, and neither do the rims. The two lists of notes agree all the same, one by one, without end.'}
        </Callout>
        <DemoNote>The second picture is made from the first alone. The number for drum 2 comes from a separate calculation that knows nothing of the recipe. The buttons sound the same mixture of notes on both drums. A blow by hand would mix them differently, but the notes would still be the same.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
