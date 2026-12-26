'use client';

import { useMemo, useState } from 'react';
import { pairsOf, rank, regions } from '@/lib/pdes/separate';
import { colourAt, SWING } from '../shared/colours';
import { contour, drawContour } from '../shared/contours';
import { ActionButton, Callout, DemoControls, DemoFrame, DemoNote, DemoStat, fmt, INK, Key, LabeledSlider, Legend, OptionGroup, paste, picture, Row, Sliders, Stage, Stats } from '../shared/kit';

const N = 150;
const TOTALS = [5, 13, 50, 65, 85, 130, 145];
const HUES = ['#fb923c', '#38bdf8', '#a78bfa', '#34d399', '#f472b6', '#facc15', '#60a5fa', '#f87171', '#2dd4bf', '#c084fc'];
/** Several patterns of a square drum with one pitch can be mixed, and their still lines come apart and join up anew. */
export function StillLinesDemo() {
  const [total, setTotal] = useState(65);
  const [mix, setMix] = useState<number[]>([1, 0.45, 0, 0]);
  const [view, setView] = useState<'height' | 'parts'>('parts');
  const pairs = pairsOf(total);
  const amounts = pairs.map((_, i) => mix[i] ?? 0);
  const key = `${total}|${amounts.join()}`;
  const { value, count, label: part, most } = useMemo(() => {
    const value = new Float64Array(N * N);
    pairs.forEach(([m, n], k) => {
      if (!amounts[k]) return;
      const [sx, sy] = [m, n].map((q) => Float64Array.from({ length: N }, (_, i) => Math.sin((Math.PI * q * (i + 0.5)) / N)));
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) value[y * N + x] += amounts[k] * sx[x] * sy[y];
    });
    return { value, ...regions(value, N), most: value.reduce((s, v) => Math.max(s, Math.abs(v)), 1e-9) };
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  const image = useMemo(() => picture(N, N, (d) => {
    for (let i = 0; i < N * N; i++) {
      let c: [number, number, number];
      if (view === 'height') c = colourAt(SWING, 0.5 + (0.45 * value[i]) / most);
      else {
        const hex = HUES[part[i] % HUES.length];
        const light = 0.35 + 0.65 * Math.sqrt(Math.abs(value[i]) / most);
        c = [1, 3, 5].map((q) => parseInt(hex.slice(q, q + 2), 16) * light) as [number, number, number];
      }
      d.set([...c, 255], 4 * i);
    }
  }), [view, value, part, most]);
  const still = useMemo(() => contour(value, N, N, 0), [value]);
  const place = rank(total);
  const silent = amounts.every((a) => !a);
  return (
    <DemoFrame>
      <Stage label={`A square drum whose still lines cut it into ${count} parts`} height={(w) => Math.min(w, 460)} draw={(ctx, w, h) => {
        const s = Math.min(w, h);
        paste(ctx, image, (w - s) / 2, (h - s) / 2, s, s, true);
        ctx.strokeStyle = INK.exact;
        ctx.lineWidth = 2.4;
        ctx.lineCap = 'round';
        if (!silent) drawContour(ctx, still, (w - s) / 2, (h - s) / 2, s / N, s / N);
      }} />
      <DemoControls>
        <Legend>
          <Key colour={INK.exact}>still lines, where the skin never moves</Key>
        </Legend>
        <OptionGroup aria-label="Pitch: m² + n²" options={TOTALS.map((t) => ({ value: t, label: `m² + n² = ${t}` }))} value={total} onValueChange={(t) => { setTotal(t); setMix([1, 0.45, 0, 0]); }} />
        <Sliders>
          {pairs.map(([m, n], k) => (
            <LabeledSlider key={`${m}-${n}`} label={`Pattern ${m} × ${n}`} value={amounts[k]} min={-1} max={1} step={0.01} displayValue={fmt(amounts[k], 2)} onValueChange={(v) => setMix(pairs.map((_, i) => (i === k ? v : amounts[i])))} />
          ))}
        </Sliders>
        <Row>
          <OptionGroup aria-label="Colours show" options={[{ value: 'parts', label: 'Parts' }, { value: 'height', label: 'Height' }]} value={view} onValueChange={setView} />
          <ActionButton onClick={() => setMix(pairs.map((_, i) => (i ? 0 : 1)))}>First pattern alone</ActionButton>
          <ActionButton onClick={() => setMix(pairs.map((_, i) => (i === 0 ? 1 : i === pairs.length - 1 ? 0.97 : 0)))}>First and last, nearly equal</ActionButton>
        </Row>
        <Stats>
          <DemoStat value={silent ? '0' : String(count)} label="parts between the still lines" />
          <DemoStat value={String(place)} label="the most that Courant’s theorem allows" />
          <DemoStat value={fmt(Math.sqrt(total / 2), 2)} label="times the lowest pitch" />
        </Stats>
        <Callout>
          {silent
            ? 'Nothing moves at all. Turn up one of the patterns.'
            : amounts.filter(Boolean).length === 1
              ? 'A single pattern has straight still lines that cross like a chessboard’s. Mix in a little of another and every crossing comes apart.'
              : 2 * count < place
                ? `Only ${count} parts, though this note stands at place ${place} among all notes of the drum. High notes need not have many parts.`
                : 'All mixtures of these patterns have the same pitch. The ear hears no difference, while the sand on the drum draws another picture.'}
        </Callout>
        <DemoNote>Parts are counted on {N} × {N} cells. Where still lines nearly touch, a gap narrower than a cell can be missed.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
