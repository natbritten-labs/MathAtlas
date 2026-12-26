'use client';

import { useMemo, useState } from 'react';
import { pushed } from '@/lib/pdes/sources';
import { EMBER } from '../shared/colours';
import { ActionButton, Callout, clamp, DemoControls, DemoFrame, DemoNote, DemoStat, disc, Grip, INK, Keep, Key, label, Legend, OptionGroup, Pair, paintGrid, Panel, Row, Scale, Stage, Stats } from '../shared/kit';

const [NX, NY] = [64, 44];
const WALLS = (() => {
  const w = new Uint8Array(NX * NY);
  for (let y = 0; y < NY; y++)
    for (let x = 0; x < NX; x++) if ((x === 24 && y > 10) || (y === 26 && x > 34 && x < 56) || (x === 44 && y < 18)) w[y * NX + x] = 1;
  return w;
})();
type P = [number, number];
/** Push at one place and read at another, then change places. */
export function SwapDemo() {
  const [walls, setWalls] = useState(WALLS);
  const [a, setA] = useState<P>([12, 32]);
  const [b, setB] = useState<P>([50, 34]);
  const [tool, setTool] = useState<'move' | 'build' | 'break'>('move');
  const at = ([x, y]: P) => y * NX + x;
  const kind = useMemo(() => Uint8Array.from(walls, (w, i) => (w ? 2 : i % NX === 0 || i % NX === NX - 1 || i < NX || i >= NX * (NY - 1) ? 0 : 1)), [walls]);
  const fromA = useMemo(() => pushed({ nx: NX, ny: NY, kind }, a[1] * NX + a[0]), [kind, a]);
  const fromB = useMemo(() => pushed({ nx: NX, ny: NY, kind }, b[1] * NX + b[0]), [kind, b]);
  const [ab, ba] = [fromA[at(b)], fromB[at(a)]];
  const place = (which: 'a' | 'b', x: number, y: number) => {
    const p: P = [clamp(Math.round(x), 2, NX - 3), clamp(Math.round(y), 2, NY - 3)];
    if (walls[at(p)] || at(p) === at(which === 'a' ? b : a)) return;
    (which === 'a' ? setA : setB)(p);
  };
  const paint = (x: number, y: number) => {
    const i = clamp(Math.floor(y), 0, NY - 1) * NX + clamp(Math.floor(x), 0, NX - 1);
    const next = walls.slice();
    for (const j of [i, i + 1]) if (j !== at(a) && j !== at(b) && j < walls.length) next[j] = tool === 'build' ? 1 : 0;
    setWalls(next);
  };
  const picture = (u: Float64Array, source: P, name: string) => (
    <Stage
      label={`${name} The reading at the other point is ${u[at(source === a ? b : a)].toFixed(6)}`}
      height={(w) => w * (NY / NX)}
      pointer={tool === 'move' ? undefined : { start: (x, y, w, h) => (paint((x / w) * NX, (y / h) * NY), {}), move: (x, y, _s, w, h) => paint((x / w) * NX, (y / h) * NY) }}
      draw={(ctx, w, h) => {
        const s = w / NX;
        paintGrid(ctx, NX, NY, (i) => (walls[i] ? null : 0.08 + 0.92 * (1 - Math.exp(-4.5 * u[i]))), EMBER, { x: 0, y: 0, w, h });
        ctx.fillStyle = '#64748b';
        walls.forEach((q, i) => q && ctx.fillRect((i % NX) * s, Math.floor(i / NX) * s, s + 0.5, s + 0.5));
        for (const [p, t] of [[a, 'A'], [b, 'B']] as const) {
          const [x, y] = [(p[0] + 0.5) * s, (p[1] + 0.5) * s];
          disc(ctx, x, y, 9, p === source ? INK.start : INK.background);
          label(ctx, t, x, y - 18, p === source ? INK.start : INK.exact, 'center', 'bold 14px system-ui, sans-serif');
        }
      }}
      overlay={(w) => {
        const s = w / NX;
        return tool === 'move' && ([['a', a], ['b', b]] as const).map(([k, p]) => <Grip key={k} clear x={(p[0] + 0.5) * s} y={(p[1] + 0.5) * s} colour={INK.exact} name={`Point ${k.toUpperCase()}`} value={`${p[0]} across, ${p[1]} down`} onMove={(x, y) => place(k, x / s - 0.5, y / s - 0.5)} onNudge={(x, y) => place(k, p[0] + x, p[1] - y)} />);
      }}
    />
  );
  return (
    <DemoFrame>
      <Pair>
        <Panel title="Warmed at A, read at B" tone={INK.text}>{picture(fromA, a, 'Warmed at A.')}</Panel>
        <Panel title="Warmed at B, read at A" tone={INK.text}>{picture(fromB, b, 'Warmed at B.')}</Panel>
      </Pair>
      <DemoControls>
        <Legend>
          <Key colour={INK.start} dot>heater</Key>
          <Key colour="#64748b">walls that let no heat through</Key>
          <Scale colours={EMBER} from="cold" to="warm" />
        </Legend>
        <OptionGroup aria-label="Pointer" options={[{ value: 'move', label: 'Move A and B' }, { value: 'build', label: 'Build walls' }, { value: 'break', label: 'Break walls' }]} value={tool} onValueChange={setTool} />
        <Row>
          <ActionButton onClick={() => setWalls(WALLS)}>First walls</ActionButton>
          <ActionButton onClick={() => setWalls(new Uint8Array(NX * NY))}>No walls</ActionButton>
        </Row>
        <Keep name="A across" value={a[0]} min={2} max={NX - 3} onRestore={(v) => place('a', v, a[1])} />
        <Keep name="B across" value={b[0]} min={2} max={NX - 3} onRestore={(v) => place('b', v, b[1])} />
        <Stats>
          <DemoStat value={ab.toFixed(8)} label="temperature at B, heater at A" />
          <DemoStat value={ba.toFixed(8)} label="temperature at A, heater at B" />
        </Stats>
        <Callout>
          {ab < 1e-9
            ? 'No heat gets from one to the other at all, and it is the same both ways.'
            : 'The two pictures are different almost everywhere, yet these two numbers agree to the last digit shown. Build any walls you like. The rule survives, although the way from A to B looks nothing like the way back.'}
        </Callout>
        <DemoNote>Steady heat with the outer edge held at 0. The two temperatures come from two separate solutions with {NX} × {NY} cells.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
