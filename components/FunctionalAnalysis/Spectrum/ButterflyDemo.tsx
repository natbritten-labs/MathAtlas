'use client';

import { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { farey, harperBands, harperRow } from '@/lib/functional-analysis/spectra';
import { Callout, chart, clamp, fmt, INK, Key, label, LabeledSlider, layout, Legend, line, paste, picture, SMALL, Stage } from '../shared/kit';
import { useSliced } from '../shared/sliced';

const MOST = 40;
const CELLS = 640;
const ROWS = 420;
const LIST = farey(MOST);
/** Simplest fractions first, so that the shape of the whole appears at once. */
const ORDER = LIST.map((_, i) => i).sort((a, b) => LIST[a][1] - LIST[b][1]);
const AXES = { x: [-1, 1] as const, y: [0, 1] as const, left: 40, right: 12, top: 26, bottom: 40 };
export function ButterflyDemo() {
  const [strength, setStrength] = useState(1);
  const [at, setAt] = useState(LIST.findIndex(([p, q]) => p === 13 && q === 34));
  const top = 2 + 2 * strength;
  const { value: image, busy } = useSliced(function* () {
    const grid = new Uint8Array(CELLS * ROWS);
    // Each fraction paints the rows nearer to it than to its neighbours.
    const from = (i: number) => (i === 0 ? 0 : (LIST[i - 1][0] / LIST[i - 1][1] + LIST[i][0] / LIST[i][1]) / 2);
    let done = 0;
    for (const i of ORDER) {
      const [p, q] = LIST[i];
      const row = harperRow(p, q, strength, top, CELLS);
      const [a, b] = [Math.floor(from(i) * ROWS), i === LIST.length - 1 ? ROWS : Math.max(Math.floor(from(i) * ROWS) + 1, Math.floor(from(i + 1) * ROWS))];
      for (let r = a; r < Math.min(ROWS, b); r++) for (let c = 0; c < CELLS; c++) grid[(ROWS - 1 - r) * CELLS + c] = row[c] ? 1 + (q % 3) : 0;
      if (++done % 24 === 0 || done === ORDER.length)
        yield picture(CELLS, ROWS, (d) => {
          const tint = [[232, 121, 249], [56, 189, 248], [45, 212, 191]];
          grid.forEach((v, k) => {
            if (!v) return;
            const t = tint[Math.floor(((k % CELLS) / CELLS) * 2.999)];
            d[4 * k] = t[0];
            d[4 * k + 1] = t[1];
            d[4 * k + 2] = t[2];
            d[4 * k + 3] = 235;
          });
        });
    }
  }, String(strength));
  const [p, q] = LIST[at];
  const bands = useMemo(() => harperBands(p, q, strength), [p, q, strength]);
  // Bands that only touch are one piece to the eye.
  const joined = bands.reduce<[number, number][]>((out, [from, to]) => {
    const last = out[out.length - 1];
    if (last && from - last[1] <= 1e-6) last[1] = to;
    else out.push([from, to]);
    return out;
  }, []);
  const pieces = joined.length;
  const total = bands.reduce((s, [a, b]) => s + b - a, 0);
  const pick = (py: number, w: number, h: number) => {
    const y = layout(w, h, AXES).atY(py);
    setAt(LIST.reduce((b, f, i) => (Math.abs(f[0] / f[1] - y) < Math.abs(LIST[b][0] / LIST[b][1] - y) ? i : b), 0));
  };
  return (
    <DemoFrame>
      <Stage<number>
        label={`The butterfly of energies against the strength of the magnetic field. Chosen: ${p}/${q}`}
        height={(w) => clamp(w * 0.72, 300, 560)}
        pointer={{ start: (_x, py, w, h) => { pick(py, w, h); return 0; }, move: (_x, py, _s, w, h) => pick(py, w, h) }}
        onKeyDown={(e) => {
          const d = { ArrowUp: 1, ArrowDown: -1 }[e.key];
          if (!d) return;
          e.preventDefault();
          setAt((i) => clamp(i + d * (e.shiftKey ? 10 : 1), 0, LIST.length - 1));
        }}
        draw={(ctx, w, h) => {
          const c = chart(ctx, w, h, { ...AXES, yTicks: [0, 0.25, 0.5, 0.75, 1], yText: (v) => (v === 0 || v === 1 ? String(v) : v === 0.5 ? '1/2' : `${4 * v}/4`), xTicks: [], yName: 'magnetic field: turns per cell of the crystal', xName: `energy, from −${fmt(top, 1)} to ${fmt(top, 1)}` });
          paste(ctx, image, c.left, c.top, c.right - c.left, c.bottom - c.top, true);
          const y = c.Y(p / q);
          line(ctx, c.left, y, c.right, y, INK.two, 1.2);
          label(ctx, `${p}/${q}${busy ? ' (still drawing)' : ''}`, c.right - 4, clamp(y - 10, 36, h), INK.two, 'right', SMALL);
        }}
      />
      <Stage
        label={`The ${q} bands at ${p}/${q}`}
        height={() => 66}
        draw={(ctx, w) => {
          const c = layout(w, 66, AXES);
          line(ctx, c.left, 36, c.right, 36, INK.grid, 20);
          for (const [a, b] of joined) line(ctx, c.X(a / top), 36, Math.max(c.X(a / top) + 1, c.X(b / top)), 36, INK.two, 20);
          label(ctx, `the bands at ${p}/${q}`, 10, 13, INK.dim, 'left', SMALL);
        }}
      />
      <DemoControls>
        <Legend>
          <Key colour={INK.two}>the field you chose</Key>
          <span>coloured: energies in the spectrum; dark: gaps</span>
        </Legend>
        <LabeledSlider label="Field, through all fractions with denominators up to 40" value={at} min={0} max={LIST.length - 1} onValueChange={setAt} displayValue={`${p}/${q}`} />
        <LabeledSlider label="Strength of the pattern" value={strength} min={0} max={2} step={0.1} onValueChange={setStrength} displayValue={fmt(strength, 1)} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={q} label="bands, some of which may touch" />
          <DemoStat value={pieces} label="separate pieces" />
          <DemoStat value={fmt(total, 3)} label="total length of the bands" />
        </div>
        <Callout>
          {strength === 0
            ? <>With strength 0 there is no pattern at all. The spectrum is one unbroken band from −2 to 2, whatever the field. Turn up the strength and it breaks.</>
            : q < 6
              ? <>With a field of {p}/{q} the pattern repeats after {q} cell{q === 1 ? '' : 's'}, and the spectrum is made of {q} band{q === 1 ? '' : 's'}{pieces < q ? `, some of them touching: ${pieces} separate piece${pieces === 1 ? '' : 's'}` : ''}. Move to a fraction with a larger denominator.</>
              : <>With a field of {p}/{q} the spectrum is made of {q} bands{pieces < q ? `, in ${pieces} separate pieces` : ''}. {strength === 1 ? 'Their total length shrinks towards 0 as denominators grow. At an irrational field nothing is left but a Cantor set: closed, full of holes everywhere, and without length.' : `For large denominators their total length comes close to 4 × |1 − ${fmt(strength, 1)}| = ${fmt(4 * Math.abs(1 - strength), 1)}. At an irrational field the spectrum is still a Cantor set, but one with length.`}</>}
        </Callout>
        <DemoNote>The operator is u(n + 1) + u(n − 1) + 2s cos(2πnα + θ) u(n), with s the strength and α the field, for all θ together. Douglas Hofstadter drew the picture for s = 1 in 1976. That the spectrum is a Cantor set for every irrational α, whenever s is not 0, was proved by Artur Avila and Svetlana Jitomirskaya in a paper published in 2009. The picture has {LIST.length} rational fields only, and each colours the strip around it. Gaps narrower than a millionth are counted as closed.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
