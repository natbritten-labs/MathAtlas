'use client';

import { useMemo, useRef, useState } from 'react';
import { heightAt, laplacianAt, ringAverage, type Hill } from '@/lib/pdes/ring';
import { EMBER, SWING } from '../shared/colours';
import { ActionButton, Callout, chart, clamp, DemoControls, DemoFrame, DemoNote, DemoStat, fmt, Grip, INK, Keep, Key, LabeledSlider, Legend, OptionGroup, Pair, paintGrid, Panel, Row, Scale, Stage, Stats, trace } from '../shared/kit';

const [NX, NY] = [120, 80];
const [WIDE, TALL] = [3, 2];
const FIRST: Hill[] = [
  { x: 0.8, y: 0.8, size: 0.3, height: 0.9 },
  { x: 2.1, y: 1.3, size: 0.42, height: -0.7 },
  { x: 1.7, y: 0.45, size: 0.2, height: 0.55 },
];
/** What the Laplacian measures: a ring round a point, closing in. */
export function NeighbourAverageDemo() {
  const [hills, setHills] = useState(FIRST);
  const [[x, y], setPoint] = useState<[number, number]>([0.95, 0.85]);
  const [r, setR] = useState(0.35);
  const [show, setShow] = useState<'height' | 'law'>('height');
  const [tool, setTool] = useState<'probe' | 'hill' | 'hollow'>('probe');
  const size = useRef<[number, number]>([360, 240]);
  const image = useMemo(() => {
    const f = show === 'height' ? heightAt : laplacianAt;
    const v = Float64Array.from({ length: NX * NY }, (_, i) => f(hills, (((i % NX) + 0.5) / NX) * WIDE, ((Math.floor(i / NX) + 0.5) / NY) * TALL));
    return { v, most: Math.max(0.4, ...v.map(Math.abs)) };
  }, [hills, show]);
  const centre = heightAt(hills, x, y);
  const average = ringAverage(hills, x, y, r);
  const exact = laplacianAt(hills, x, y);
  const measured = (4 * (average - centre)) / (r * r);
  const curve = trace((q) => (4 * (ringAverage(hills, x, y, q) - centre)) / (q * q), 0.02, 0.6, 60);
  const most = Math.max(1, Math.abs(exact), ...curve.map((p) => Math.abs(p[1]))) * 1.15;
  const move = (a: number, b: number) => setPoint([clamp(a, 0, WIDE), clamp(b, 0, TALL)]);
  return (
    <DemoFrame>
      <Stage
        label="A landscape of hills and hollows seen from above"
        height={(w) => w * (TALL / WIDE)}
        pointer={{
          start: (px, py, w, h) => {
            const [a, b] = [(px / w) * WIDE, (py / h) * TALL];
            if (tool === 'probe') move(a, b);
            else setHills([...hills.slice(-11), { x: a, y: b, size: 0.24, height: tool === 'hill' ? 0.7 : -0.7 }]);
            return {};
          },
          move: (px, py, _s, w, h) => {
            const [a, b] = [(px / w) * WIDE, (py / h) * TALL];
            if (tool === 'probe') move(a, b);
            else setHills((old) => [...old.slice(0, -1), { ...old[old.length - 1], x: a, y: b }]);
          },
        }}
        draw={(ctx, w, h) => {
          size.current = [w, h];
          const { v, most: top } = image;
          paintGrid(ctx, NX, NY, (i) => 0.5 + (0.5 * v[i]) / top, show === 'height' ? EMBER : SWING, { x: 0, y: 0, w, h });
          const [px, py, pr] = [(x / WIDE) * w, (y / TALL) * h, (r / WIDE) * w];
          ctx.lineWidth = 3;
          ctx.strokeStyle = INK.exact;
          ctx.beginPath();
          ctx.arc(px, py, pr, 0, 2 * Math.PI);
          ctx.stroke();
        }}
        overlay={(w, h) => <Grip x={(x / WIDE) * w} y={(y / TALL) * h} colour={INK.exact} name="Probe" value={`${fmt(x, 2)} across, ${fmt(y, 2)} down`} onMove={(a, b) => move((a / w) * WIDE, (b / h) * TALL)} onNudge={(a, b) => move(x + 0.05 * a, y - 0.05 * b)} />}
      />
      <Pair>
        <Panel title="Along the ring, from east round to east">
          <Stage
            label="Height along the ring, its average, and the height in the middle"
            height={(w) => clamp(w * 0.5, 160, 220)}
            draw={(ctx, w, h) => {
              const c = chart(ctx, w, h, { x: [0, 360], y: [-1.2, 1.2], xTicks: [0, 90, 180, 270, 360], yTicks: [-1, 0, 1], xText: (v) => `${v}°`, yName: 'height', bottom: 28 });
              c.curve(trace((a) => heightAt(hills, x + r * Math.cos((a * Math.PI) / 180), y + r * Math.sin((a * Math.PI) / 180)), 0, 360, 90), INK.start);
              c.level(average, INK.start, [7, 4], 2);
              c.level(centre, INK.now, [], 2);
            }}
          />
        </Panel>
        <Panel title="4 × (average − middle) ÷ radius², as the ring closes in">
          <Stage
            label="The scaled difference for each radius, approaching the Laplacian"
            height={(w) => clamp(w * 0.5, 160, 220)}
            draw={(ctx, w, h) => {
              const c = chart(ctx, w, h, { x: [0, 0.6], y: [-most, most], xTicks: [0, 0.2, 0.4, 0.6], yTicks: [0], xName: 'radius', yName: 'towards u_xx + u_yy', bottom: 40 });
              c.level(exact, INK.exact);
              c.curve(curve, INK.other);
              c.dot(r, measured, INK.other, 5);
            }}
          />
        </Panel>
      </Pair>
      <DemoControls>
        <Legend>
          <Key colour={INK.start}>height along the ring</Key>
          <Key colour={INK.start} dashed>its average</Key>
          <Key colour={INK.now}>height in the middle</Key>
          <Key colour={INK.exact} dashed>exact Laplacian</Key>
          {show === 'height' ? <Scale colours={EMBER} from="low" to="high" /> : <Scale colours={SWING} from="sinks" to="rises" />}
        </Legend>
        <Row>
          <OptionGroup aria-label="What a tap does" options={[{ value: 'probe', label: 'Move the ring' }, { value: 'hill', label: 'Raise a hill' }, { value: 'hollow', label: 'Dig a hollow' }]} value={tool} onValueChange={setTool} />
          <OptionGroup aria-label="Colours show" options={[{ value: 'height', label: 'Colour: height' }, { value: 'law', label: 'Colour: the Laplacian' }]} value={show} onValueChange={setShow} />
          <ActionButton onClick={() => setHills(FIRST)}>Reset the land</ActionButton>
        </Row>
        <LabeledSlider label="Radius of the ring" value={r} min={0.02} max={0.6} step={0.01} displayValue={fmt(r, 2)} onValueChange={setR} />
        <Keep name="probe across" value={x} min={0} max={WIDE} onRestore={(v) => setPoint([v, y])} />
        <Keep name="probe down" value={y} min={0} max={TALL} onRestore={(v) => setPoint([x, v])} />
        <Stats>
          <DemoStat value={fmt(centre, 3)} label="height in the middle" />
          <DemoStat value={fmt(average, 3)} label="average round the ring" />
          <DemoStat value={fmt(measured, 2)} label="4 × difference ÷ radius²" />
          <DemoStat value={fmt(exact, 2)} label="exact Laplacian at the point" />
        </Stats>
        <Callout>
          {Math.abs(exact) < 0.15
            ? 'Here the point is almost exactly the average of its surroundings. Under the heat law it would stay as it is, at least for a moment.'
            : `The point is ${exact > 0 ? 'below' : 'above'} its closest surroundings, so under the heat law it would now ${exact > 0 ? 'rise' : 'sink'}. ${Math.abs(measured - exact) < 0.05 * Math.abs(exact) ? 'With so small a ring, the measurement has all but reached the exact value.' : 'Shrink the ring, and the measurement closes in on the exact value.'}`}
        </Callout>
        <DemoNote>The Laplacian asks one question at every point: how far am I from the average of my neighbours? Every law in this module that treats all directions alike contains it.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
