'use client';

import { useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote } from '@/components/shared/DemoControls';
import { marks, placesOf, SCRIPTS, type ScriptId } from '@/lib/number-systems/numerals';
import { Callout, clamp, comma, fade, INK, label, PlayButtons, SMALL, Stage, TextField, useSimLoop } from '../shared/kit';
import { layout, put } from './glyphs';

const TOP = 9_999_999;
const SAMPLES = [7, 59, 60, 305, 1999, 3600, 1_234_567];
const HUE: Record<ScriptId, string> = { egypt: INK.two, babylon: INK.out, rome: INK.exact, maya: INK.good, china: INK.bad, india: INK.one };
const about = (id: ScriptId, n: number): string => {
  if (id === 'babylon') return `places hold ${placesOf(n, 60).join(', ')}`;
  if (id === 'maya') return `places from the top hold ${placesOf(n, 20).join(', ')}`;
  return '';
};
export function ConverterDemo() {
  const [n, setN] = useState(1999);
  const [text, setText] = useState('1999');
  const [picked, setPicked] = useState<ScriptId>('babylon');
  const [running, setRunning] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const due = useRef(0);
  const set = (v: number) => { const m = clamp(Math.round(v), 0, TOP); setN(m); setText(String(m)); };
  useSimLoop((dt) => { due.current += dt * 4; if (due.current >= 1) { due.current = 0; set(n >= TOP ? 0 : n + 1); } }, running, box);
  const clean = text.replace(/[\s,.]/g, '');
  const problem = /^\d+$/.test(clean) && Number(clean) <= TOP ? null : `Type a whole number from 0 to ${comma(TOP)}`;
  const used = SCRIPTS.map((s) => ({ s, can: n >= s.least && n <= s.most, count: n >= s.least && n <= s.most ? marks(s.id, n) : 0 }));
  const most = Math.max(1, ...used.map((u) => u.count));
  const now = used.find((u) => u.s.id === picked)!;
  return (
    <DemoFrame>
      <div ref={box} className="grid grid-cols-2 gap-px bg-white/10 lg:grid-cols-3">
        {used.map(({ s, can, count }) => (
          <div key={s.id} className="relative">
            <Stage
              height={() => 168}
              label={can ? `${n} in ${s.name} signs, ${count} of them` : `${s.name}: ${n} cannot be written`}
              draw={(ctx, w, h) => {
                label(ctx, s.name, 10, 15, HUE[s.id], 'left', '600 12px ui-sans-serif, system-ui, sans-serif');
                if (can) put(ctx, layout(s.id, n), 12, 30, w - 24, h - 62, HUE[s.id], s.id === 'maya' ? 24 : 20);
                else label(ctx, n < s.least ? 'no sign for zero' : 'too large', w / 2, h / 2, INK.dim, 'center', SMALL);
                ctx.fillStyle = fade(HUE[s.id], 0.3);
                ctx.fillRect(10, h - 14, ((w - 20) * count) / most, 5);
                if (can) label(ctx, `${count} ${s.id === 'rome' ? (count === 1 ? 'letter' : 'letters') : s.id === 'china' ? (count === 1 ? 'rod' : 'rods') : s.id === 'india' ? (count === 1 ? 'digit' : 'digits') : count === 1 ? 'mark' : 'marks'}`, w - 10, 15, INK.dim, 'right', SMALL);
              }}
            />
            <button type="button" aria-label={`Read about ${s.name}`} aria-pressed={picked === s.id} onClick={() => setPicked(s.id)} className={`absolute inset-0 cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-white ${picked === s.id ? 'ring-2 ring-inset ring-cyan-400' : ''}`} />
          </div>
        ))}
      </div>
      <DemoControls>
        <TextField label="A whole number" value={text} onChange={(v) => { setText(v); setRunning(false); const c = v.replace(/[\s,.]/g, ''); if (/^\d+$/.test(c) && Number(c) <= TOP) setN(Number(c)); }} problem={problem} />
        <div className="flex flex-wrap gap-2">
          {SAMPLES.map((v) => <ActionButton key={v} onClick={() => { setRunning(false); set(v); }}>{comma(v)}</ActionButton>)}
        </div>
        <PlayButtons running={running} onToggle={() => setRunning(!running)} onReset={() => { setRunning(false); set(1999); }} resetLabel="Back to 1,999">
          <ActionButton onClick={() => set(n - 1)} disabled={n <= 0}>One less</ActionButton>
          <ActionButton onClick={() => set(n + 1)} disabled={n >= TOP}>One more</ActionButton>
          <ActionButton onClick={() => set(n * 10)} disabled={n * 10 > TOP || !n}>Ten times</ActionButton>
          <ActionButton onClick={() => set(n * 60)} disabled={n * 60 > TOP || !n}>Sixty times</ActionButton>
        </PlayButtons>
        <Callout>
          <strong>{now.s.name}.</strong> {now.s.kind} {now.can ? about(picked, n) && `Here the ${about(picked, n)}.` : n < now.s.least ? 'There is no way to write 0.' : `In this plain form it stops at ${comma(now.s.most)}.`}
          {picked === 'babylon' && now.can && placesOf(n, 60).includes(0) ? ' One place is empty. Early scribes left a gap there at best, and nothing at all at the end, so this could be misread.' : ''}
        </Callout>
        <DemoNote>Tap a panel to read about its script. The bar shows how many marks the number takes. The signs are simplified drawings. Real scribes varied them, and Egyptian was mostly written from right to left.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
