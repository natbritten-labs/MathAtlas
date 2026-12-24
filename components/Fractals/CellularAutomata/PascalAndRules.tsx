'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { elementaryHistory, pascalMod } from '@/lib/fractals/automata';
import { CanvasBox, DemoCallout, INK, PIECES, count, percent, pixels, rgb, useCanvas } from '../shared/kit';

const isPrime = (n: number) => [2, 3, 5, 7, 11].includes(n);
const COLOURS = [...PIECES, '#f472b6', '#818cf8', '#c4b5fd'].map(rgb);
const TEAL = rgb(INK.shape);

/** Pascal's triangle by remainders, beside a rule for cells in a row that starts from a single cell. */
export function PascalAndRules() {
  const [m, setM] = useState(2);
  const [rule, setRule] = useState(90);
  const [level, setLevel] = useState(6);
  const rows = 2 ** level;
  const triangle = useMemo(() => pascalMod(rows, m), [rows, m]);
  const history = useMemo(() => {
    const first = new Uint8Array(2 * rows + 1);
    first[rows] = 1;
    return elementaryHistory(rule, first, rows - 1);
  }, [rows, rule]);
  const filled = triangle.reduce((s, row) => s + row.reduce((t, v) => t + (v ? 1 : 0), 0), 0);
  const all = (rows * (rows + 1)) / 2;

  const first = useCanvas((ctx, w, h) => {
    const cell = Math.min(w / rows, h / rows);
    if (cell > 11 * 1.6) {
      ctx.font = `${Math.min(15, cell * 0.6)}px ui-monospace, monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
    }
    triangle.forEach((row, n) => row.forEach((v, k) => {
      const [x, y] = [w / 2 + (k - n / 2) * cell, (n + 0.5) * cell];
      ctx.fillStyle = v ? `rgb(${COLOURS[(v - 1) % COLOURS.length].join(',')})` : 'rgba(148, 163, 184, 0.1)';
      const s = cell > 5 ? cell * 0.88 : cell + 0.4;
      ctx.fillRect(x - s / 2, y - s / 2, s, s);
      if (cell > 11 * 1.6) {
        ctx.fillStyle = v ? '#0a0a1a' : INK.dim;
        ctx.fillText(String(v), x, y + 1);
      }
    }));
  }, [triangle, rows]);
  const second = useCanvas((ctx, w, h) => {
    const width = 2 * rows + 1;
    const picture = pixels(width, rows, (i, j, data, at) => {
      if (!history[j][i]) return;
      for (let q = 0; q < 3; q++) data[at + q] = TEAL[q];
      data[at + 3] = 255;
    });
    // The first cells of each row at the same scale as the triangle beside it: two columns to one entry.
    const cell = Math.min(w / rows, h / rows);
    ctx.imageSmoothingEnabled = false;
    if (picture) ctx.drawImage(picture, w / 2 - (cell * width) / 4, 0, (cell * width) / 2, cell * rows);
  }, [history, rows]);

  const prime = isPrime(m);
  const D = prime ? Math.log((m * (m + 1)) / 2) / Math.log(m) : null;
  return (
    <DemoFrame>
      <div className="grid sm:grid-cols-2">
        <CanvasBox><canvas ref={first} className="block h-72 w-full" role="img" aria-label={`Pascal’s triangle, remainders after division by ${m}`} /></CanvasBox>
        <CanvasBox className="border-t sm:border-l sm:border-t-0"><canvas ref={second} className="block h-72 w-full" role="img" aria-label={`Rule ${rule} started from one cell`} /></CanvasBox>
      </div>
      <DemoControls>
        <LabeledSlider label="Divide Pascal’s triangle by" value={m} min={2} max={12} onValueChange={setM} />
        <LabeledSlider label="Rule in the second picture" value={rule} min={0} max={255} onValueChange={setRule} />
        <LabeledSlider label="Rows" value={level} displayValue={count(rows)} min={3} max={8} onValueChange={setLevel} />
        <div className="flex flex-wrap gap-2" role="group" aria-label="Rules worth seeing">
          {[90, 150, 22, 30, 110, 250].map((r) => <ActionButton key={r} primary={rule === r} onClick={() => setRule(r)}>Rule {r}</ActionButton>)}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={percent(filled / all)} label={`of the ${count(all)} entries are not divisible by ${m}`} tone="amber" />
          <DemoStat value={D ? D.toFixed(3) : 'not a prime'} label="dimension of the pattern in the limit, for a prime" />
        </div>
        <DemoCallout>
          {m === 2 && rule === 90
            ? 'The two pictures are the same: the odd entries of Pascal’s triangle and a row of cells with a one-line rule. Both are Sierpiński’s triangle, built from adding pairs of neighbours.'
            : prime
              ? `${m} is a prime, so the pattern repeats itself: a large triangle made of ${(m * (m + 1)) / 2} copies at 1/${m} of the size. Add rows and the share of coloured entries falls towards nothing.`
              : `${m} is not a prime, and the pattern mixes those of its prime factors. An entry is divisible by ${m} only if every prime power in ${m} divides it.`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
