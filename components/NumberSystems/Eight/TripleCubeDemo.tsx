'use client';

import { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { brackets } from '@/lib/number-systems/hypercomplex';
import { times, turn, type Quat, type Vec3 } from '@/lib/number-systems/quaternion';
import { arrowKey, Callout, disc, fade, INK, Key, label, LabeledSlider, Legend, PlayButtons, SMALL, Stage, useRunning, useSimLoop } from '../shared/kit';
import { makeEye, project, rolled } from '../shared/space';

type Show = 'all' | 'fail' | 'agree';
const LOOK = times(turn([1, 0, 0], 0.45), turn([0, 1, 0], -0.55));
const cells = Array.from({ length: 343 }, (_, i) => { const [a, b, c] = [Math.floor(i / 49) + 1, (Math.floor(i / 7) % 7) + 1, (i % 7) + 1]; return { a, b, c, agree: brackets(8, a, b, c).agree }; });
const unit = (i: number, s = 1) => `${s < 0 ? '−' : ''}${i ? `e_${i}` : '1'}`;
export function TripleCubeDemo() {
  const [view, setView] = useState<Quat>(LOOK);
  const [show, setShow] = useState<Show>('all');
  const [layer, setLayer] = useState(0);
  const [seen, setSeen] = useState(343);
  const [counting, setCounting] = useState(false);
  const [spin, setSpin] = useRunning();
  const [at, setAt] = useState({ a: 1, b: 2, c: 4 });
  const box = useRef<HTMLCanvasElement>(null);
  const live = useRef(343);
  useSimLoop((dt) => {
    if (counting) { live.current = Math.min(343, live.current + 90 * dt); setSeen(Math.floor(live.current)); if (live.current >= 343) setCounting(false); }
    if (spin) setView((v) => times(v, turn([0, 1, 0], 0.22 * dt)));
  }, counting || spin, box);
  const tally = useMemo(() => { const t = cells.slice(0, seen); return { fail: t.filter((v) => !v.agree).length, agree: t.filter((v) => v.agree).length }; }, [seen]);
  const three = brackets(8, at.a, at.b, at.c);
  const drag = (dx: number, dy: number) => { setSpin(false); setView((v) => times(rolled({ view: [1, 0, 0, 0] }, [1, 0, 0, 0], dx, dy, 0.009), v)); };
  return (
    <DemoFrame>
      <Stage<{ x: number; y: number }>
        canvasRef={box}
        height={(w) => Math.min(440, Math.max(330, w * 0.8))}
        label={`A cube of 343 dots, one for each choice of three units. ${tally.fail} counted so far where the brackets matter.`}
        onKeyDown={(e) => { const d = arrowKey(e); if (d) drag(14 * d[0], -14 * d[1]); }}
        pointer={{ start: (x, y) => ({ x, y }), move: (x, y, s) => { drag(x - s.x, y - s.y); s.x = x; s.y = y; } }}
        draw={(ctx, w, h) => {
          const e = makeEye(w, h, 1.95, view);
          const spot = (a: number, b: number, c: number) => project(e, [(a - 4) * 0.32, (c - 4) * 0.32, (b - 4) * 0.32] as Vec3);
          const dots = cells.map((t, i) => ({ t, i, p: spot(t.a, t.b, t.c) })).filter(({ t, i }) => i < seen && (!layer || t.c === layer) && (show === 'all' || (show === 'agree') === t.agree));
          dots.sort((p, q) => p.p.z - q.p.z);
          for (const { t, p } of dots) {
            const near = Math.max(0.35, Math.min(1, 0.72 + p.z * 0.3));
            disc(ctx, p.x, p.y, (t.agree ? 3.6 : 5.6) * p.k * (w / 520 < 0.8 ? 0.8 : 1), fade(t.agree ? INK.good : INK.bad, near));
            if (t.a === at.a && t.b === at.b && t.c === at.c) { ctx.beginPath(); ctx.arc(p.x, p.y, 10 * p.k, 0, 2 * Math.PI); ctx.strokeStyle = INK.exact; ctx.lineWidth = 2.4; ctx.stroke(); }
          }
          for (let n = 1; n <= 7; n++) for (const [v, c] of [[spot(n, 8.1, -0.1), INK.one], [spot(8.1, n, -0.1), INK.two], [spot(-0.1, 8.1, n), INK.third]] as const) label(ctx, String(n), v.x, v.y, c, 'center', SMALL);
          label(ctx, `${tally.fail} disagree`, 8, 14, INK.bad, 'left', '600 13px ui-sans-serif, system-ui, sans-serif');
          label(ctx, `${tally.agree} agree`, w - 8, 14, INK.good, 'right', '600 13px ui-sans-serif, system-ui, sans-serif');
        }}
      />
      <Legend>
        <Key colour={INK.bad}>(ab)c and a(bc) differ</Key>
        <Key colour={INK.good}>they agree</Key>
        <Key colour={INK.one}>a</Key>
        <Key colour={INK.two}>b</Key>
        <Key colour={INK.third}>c, upwards</Key>
      </Legend>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => { live.current = 0; setSeen(0); setCounting(true); }}>Count them all</ActionButton>
          <OptionGroup aria-label="Which triples to show" value={show} onValueChange={setShow} options={[{ value: 'all' as Show, label: 'All' }, { value: 'fail' as Show, label: 'Only those that differ' }, { value: 'agree' as Show, label: 'Only those that agree' }]} />
        </div>
        <LabeledSlider label="Show one layer, by c" value={layer} min={0} max={7} displayValue={layer ? `c = ${layer}` : 'all layers'} onValueChange={setLayer} />
        <div className="grid gap-3 sm:grid-cols-3">
          {(['a', 'b', 'c'] as const).map((k) => <LabeledSlider key={k} label={k} value={at[k]} min={1} max={7} displayValue={`e_${at[k]}`} onValueChange={(v) => setAt((o) => ({ ...o, [k]: v }))} />)}
        </div>
        <Callout tone={three.agree ? 'emerald' : 'rose'}>
          The ringed triple: ({unit(at.a)}{' '}{unit(at.b)}) {unit(at.c)} = {unit(three.first.index, three.first.sign)} and {unit(at.a)} ({unit(at.b)}{' '}{unit(at.c)}) = {unit(three.second.index, three.second.sign)}. {three.agree ? 'They agree.' : 'They are opposite.'}
        </Callout>
        <Callout>
          {seen < 343 ? `Tested ${seen} of 343 …` : 'Of 7 × 7 × 7 = 343 triples of imaginary units, 168 change their answer with the brackets: nearly half. Those are the triples of three different points that do not lie on one line, 7 × 6 × 4 of them. Where the answers differ, they differ only in sign.'}
        </Callout>
        <PlayButtons running={spin} onToggle={() => setSpin(!spin)} onReset={() => { setView(LOOK); setSpin(false); }} />
        <DemoNote>The clean diagonals are the triples with a repeated unit. The green dots inside the cube are the seven lines, each in its six orders.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
