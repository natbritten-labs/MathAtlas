'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { binomial, show } from '@/lib/combinatorics/exact';
import { base, carries, residue } from '@/lib/combinatorics/pascal';
import { useSinglePointerDrag } from '@/hooks/useSinglePointerDrag';
import { useWheelZoom } from '@/hooks/useWheelZoom';
import { pixels } from '@/components/Fractals/shared/kit';
import { DemoCallout, INK, SANS, TextField, clamp, count, cssPoint, rgb, tint, useCanvas } from '../shared/kit';

type Mode = 'numbers' | 'remainder' | 'power';
const PRIMES = [2, 3, 5, 7] as const;
const FAR = 1e12;

interface View {
  /** Row at the top of the frame, and how far the middle of the frame is from the axis of the triangle, in cells. */
  row: number;
  shift: number;
  cell: number;
}

/** Pascal's triangle at any row, coloured by remainder: the same picture inside itself for ever. */
export function PascalTriangleDemo() {
  const [p, setP] = useState<number>(2);
  const [mode, setMode] = useState<Mode>('remainder');
  const [view, setView] = useState<View>({ row: 0, shift: 0, cell: 13 });
  const [pick, setPick] = useState<[number, number]>([10, 4]);
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);

  const colour = useMemo(() => {
    const dark = rgb('#1b1b35');
    return (n: number, k: number): [number, number, number] => {
      if (mode === 'power') {
        const c = carries(n, k, p);
        return c === 0 ? rgb(tint(0)) : c === 1 ? [70, 60, 95] : c === 2 ? [50, 78, 120] : [Math.min(120, 40 + 14 * c), 105 + Math.min(100, 12 * c), 150 + Math.min(90, 12 * c)];
      }
      const r = residue(n, k, p);
      return r ? rgb(tint(r - 1)) : dark;
    };
  }, [mode, p]);

  /** The entry under a point of the frame, or null outside the triangle. */
  const entry = (x: number, y: number, w: number, v: View): [number, number] | null => {
    const n = Math.floor(v.row + y / v.cell);
    const k = Math.floor((x - w / 2) / v.cell + v.shift + (n + 1) / 2);
    return n >= 0 && k >= 0 && k <= n ? [n, k] : null;
  };
  const ref = useCanvas((ctx, w, h) => {
    const { cell, row, shift } = view;
    if (mode === 'numbers' || cell >= 6) {
      const rows = Math.ceil(h / cell) + 1;
      const first = Math.floor(row);
      for (let n = first; n < first + rows; n++) {
        if (n < 0) continue;
        const y = (n - row) * cell;
        const x0 = w / 2 + (-shift - (n + 1) / 2) * cell;
        const from = Math.max(0, Math.floor(-x0 / cell));
        const to = Math.min(n, Math.ceil((w - x0) / cell));
        for (let k = from; k <= to; k++) {
          const c = colour(n, k);
          ctx.fillStyle = `rgb(${c.join()})`;
          const [px, r] = [x0 + (k + 0.5) * cell, cell * 0.46];
          if (cell > 12) {
            ctx.beginPath();
            ctx.arc(px, y + cell / 2, r, 0, 2 * Math.PI);
            ctx.fill();
          } else ctx.fillRect(px - cell / 2 + 0.3, y + 0.3, cell - 0.6, cell - 0.6);
          if (cell < 26) continue;
          const light = c[0] + c[1] + c[2] > 330;
          const s = mode === 'power' ? String(carries(n, k, p)) : mode === 'remainder' ? String(residue(n, k, p)) : n > 400 ? '…' : show(binomial(n, k), 5);
          ctx.fillStyle = light ? INK.background : INK.text;
          ctx.font = `600 ${Math.max(10, Math.min(20, (cell * 0.86 * 1.7) / Math.max(3, s.length)))}px ${SANS}`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(s, px, y + cell / 2 + 1);
        }
      }
    } else {
      const img = pixels(Math.round(w), Math.round(h), (i, j, data, at) => {
        const e = entry(i, j, w, view);
        const c = e ? colour(...e) : [10, 10, 26];
        [data[at], data[at + 1], data[at + 2], data[at + 3]] = [c[0], c[1], c[2], 255];
      });
      if (img) ctx.drawImage(img, 0, 0, w, h);
    }
    const [n, k] = pick;
    const [x, y] = [w / 2 + (k - shift - (n + 1) / 2) * cell, (n - row) * cell];
    if (x > -cell && y > -cell && x < w && y < h) {
      ctx.strokeStyle = INK.point;
      ctx.lineWidth = 2.5;
      ctx.strokeRect(x - 2, y - 2, cell + 4, cell + 4);
    }
  }, [view, colour, pick]);

  const settle = (v: View): View => {
    const cell = clamp(v.cell, 1, 46);
    const row = clamp(v.row, 0, FAR);
    return { cell, row, shift: clamp(v.shift, -(row / 2 + 400 / cell), row / 2 + 400 / cell) };
  };
  const zoom = (by: number, x?: number, y?: number) => setView((v) => {
    const box = ref.current?.getBoundingClientRect();
    const w = box?.width || 640;
    const [px, py] = [x ?? w / 2, y ?? 0];
    const cell = clamp(v.cell * by, 1, 46);
    // Keep the entry under the pointer where it is. Columns lean by half a cell a row.
    const n = v.row + py / v.cell;
    const across = (px - w / 2) / v.cell + v.shift;
    return settle({ cell, row: n - py / cell, shift: across - (px - w / 2) / cell });
  });
  const drag = useSinglePointerDrag<{ x: number; y: number; view: View; far: boolean }, HTMLCanvasElement>({
    onStart: (e) => {
      const [x, y] = cssPoint(e);
      return { x, y, view, far: false };
    },
    onMove: (e, s) => {
      const [x, y] = cssPoint(e);
      if (Math.hypot(x - s.x, y - s.y) > 5) s.far = true;
      if (s.far) setView(settle({ cell: s.view.cell, row: s.view.row - (y - s.y) / s.view.cell, shift: s.view.shift - (x - s.x) / s.view.cell }));
    },
    onEnd: (s) => {
      if (s.far) return;
      const w = ref.current?.getBoundingClientRect().width || 640;
      const e = entry(s.x, s.y, w, view);
      if (e) setPick(e);
    },
  });
  useWheelZoom(ref, ({ factor, x, y }) => {
    if (factor > 1 ? view.cell >= 46 : view.cell <= 1) return false;
    zoom(factor, x, y);
    return true;
  });
  const onKey = (e: React.KeyboardEvent) => {
    const go: Record<string, [number, number]> = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
    if (e.key === '+' || e.key === '=') zoom(1.4);
    else if (e.key === '-') zoom(1 / 1.4);
    else if (go[e.key]) {
      const n = clamp(pick[0] + go[e.key][0], 0, FAR);
      const k = clamp(pick[1] + go[e.key][1], 0, n);
      setPick([n, k]);
      setView((v) => {
        const h = (ref.current?.getBoundingClientRect().height || 480) / v.cell;
        return settle({ ...v, row: n < v.row ? n : n > v.row + h - 1 ? n - h + 1 : v.row });
      });
    } else return;
    e.preventDefault();
  };
  const jump = (n: number, k = Math.floor(n / 2)) => {
    setPick([n, k]);
    setView((v) => settle({ ...v, row: Math.max(0, n - 6), shift: k - n / 2 }));
  };
  const type = (t: string) => {
    setText(t);
    const v = Number(t.replace(/[\s,]/g, ''));
    if (!t.trim()) setError(null);
    else if (!Number.isInteger(v) || v < 0 || v > FAR) setError('use a whole number from 0 to a million million');
    else {
      setError(null);
      jump(v);
    }
  };

  const [n, k] = pick;
  const width = base(n, p).length;
  const [nd, kd, rd] = [base(n, p, width), base(k, p, width), base(n - k, p, width)];
  const c = carries(n, k, p);
  const r = residue(n, k, p);
  const kept = nd.reduce((s, d) => s * (d + 1), 1);
  const value = n <= 300 ? show(binomial(n, k), 21) : null;
  return (
    <DemoFrame>
      <canvas ref={ref} className="block h-[27rem] w-full cursor-grab active:cursor-grabbing focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-yellow-300 sm:h-[33rem]" style={{ touchAction: 'pinch-zoom' }} role="application" tabIndex={0} data-keyboard-scope="" aria-label={`Pascal’s triangle from row ${Math.floor(view.row)}. Arrow keys move the picked entry, plus and minus zoom.`} onKeyDown={onKey} {...drag} />
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup aria-label="Colour by" value={mode} onValueChange={(m) => { setMode(m); if (m === 'numbers') setView((v) => settle({ ...v, cell: Math.max(v.cell, 34) })); }} options={[{ value: 'numbers', label: 'The numbers' }, { value: 'remainder', label: `Remainder after ÷ ${p}` }, { value: 'power', label: `How often ${p} divides` }]} />
          <OptionGroup aria-label="Prime" value={p} onValueChange={setP} options={PRIMES.map((v) => ({ value: v, label: String(v) }))} />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton onClick={() => zoom(1.6)} aria-label="Zoom in">Zoom in</ActionButton>
          <ActionButton onClick={() => zoom(1 / 1.6)} aria-label="Zoom out">Zoom out</ActionButton>
          <ActionButton onClick={() => { setView({ row: 0, shift: 0, cell: 13 }); setPick([10, 4]); }}>Back to the top</ActionButton>
          <ActionButton onClick={() => { setMode('remainder'); jump(p ** Math.floor(Math.log(1e9) / Math.log(p))); }}>A power of {p}, near a billion</ActionButton>
        </div>
        <TextField label="Go to row" value={text} onChange={type} error={error} maxLength={18} />
        <div className="overflow-x-auto rounded-lg p-3 font-mono text-sm" style={{ background: INK.background, color: INK.text }}>
          <div className="mb-2">C({count(n)}, {count(k)}){value ? ` = ${value}` : ''}</div>
          <table aria-label={`Digits in base ${p}`}>
            <tbody>
              {[['n', nd], ['k', kd], ['n − k', rd]].map(([name, d]) => (
                <tr key={name as string}>
                  <td className="pr-3 text-xs" style={{ color: INK.dim }}>{name as string}</td>
                  {(d as number[]).map((v, i) => <td key={i} className="px-0.5 text-center" style={{ color: kd[i] > nd[i] ? INK.warn : INK.text, textDecoration: kd[i] > nd[i] ? 'underline' : undefined }}>{v}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={r} label={`remainder of the picked entry after dividing by ${p}`} />
          <DemoStat value={count(kept)} label={`entries of row ${count(n)} that ${p} does not divide, out of ${count(n + 1)}`} tone="cyan" />
        </div>
        <DemoCallout>
          {c === 0
            ? `In base ${p} every digit of k is at most the digit of n above it, so ${p} does not divide this entry. Edouard Lucas found that the remainder is a product over the digits.${n > 1e6 ? ` That is how a remainder in row ${count(n)} can be known at once.` : ''}`
            : `Adding k and n − k in base ${p} carries ${c === 1 ? 'once' : `${c} times`}, and by Ernst Kummer’s theorem that is exactly how often ${p} divides this entry. The underlined digits of k are larger than those of n.`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
