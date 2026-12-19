'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { FONT, useWidth } from '@/components/CollatzConjecture/shared/chart';
import { DIGITS } from '@/lib/machine-learning/data/digits';
import { convolve, img, type Img } from '@/lib/machine-learning/cnn';
import { INK } from '../shared/palette';
import { ImageGrid } from './ImageGrid';

/**
 * A 3 × 3 kernel slid over a 16 × 16 image. Tap or drag on the input to draw; tap the output to
 * see the window and the nine products behind that pixel. Click kernel cells to change them.
 */

const N = 16;
type Preset = 'vertical' | 'horizontal' | 'blur' | 'sharpen' | 'custom';
const KERNELS: Record<Exclude<Preset, 'custom'>, number[]> = {
  vertical: [-1, 0, 1, -2, 0, 2, -1, 0, 1],
  horizontal: [-1, -2, -1, 0, 0, 0, 1, 2, 1],
  blur: [1, 1, 1, 1, 1, 1, 1, 1, 1].map((v) => v / 9),
  sharpen: [0, -1, 0, -1, 5, -1, 0, -1, 0],
};
const CYCLE = [-2, -1, 0, 1, 2];

function digitImage(): Img {
  const d = DIGITS.find((g) => g.label === 3)!.pixels;
  const out = img(N, N);
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) out.data[i * N + j] = d[Math.floor(i / 2) * 8 + Math.floor(j / 2)];
  return out;
}

export function FilterDemo() {
  const [image, setImage] = useState<Img>(digitImage);
  const [preset, setPreset] = useState<Preset>('vertical');
  const [custom, setCustom] = useState<number[]>([0, 0, 0, 0, 1, 0, 0, 0, 0]);
  const [probe, setProbe] = useState<[number, number]>([7, 7]);
  const [paint, setPaint] = useState(1);
  const kernel = preset === 'custom' ? custom : KERNELS[preset];
  const out = useMemo(() => convolve(image, kernel), [image, kernel]);
  const scale = Math.max(1e-9, ...Array.from(out.data, Math.abs));
  const [ref, width] = useWidth<HTMLDivElement>();
  const size = Math.max(110, Math.min(220, (width - 48) / 2));
  const [px, py] = probe;
  const terms = [] as { k: number; v: number }[];
  for (let u = -1; u <= 1; u++)
    for (let v = -1; v <= 1; v++) {
      const y = py + u;
      const x = px + v;
      terms.push({ k: kernel[(u + 1) * 3 + v + 1], v: y >= 0 && y < N && x >= 0 && x < N ? image.data[y * N + x] : 0 });
    }
  const value = out.data[py * N + px];
  const fmt = (v: number) => (Math.abs(v) < 0.005 ? '0' : v.toFixed(2)).replace('-', '−');

  const describe: Record<Preset, string> = {
    vertical: 'This kernel subtracts the column on the left from the column on the right, so it responds to vertical edges: green where brightness rises to the right, rose where it falls. Flat regions give zero.',
    horizontal: 'This kernel compares the row below with the row above: horizontal edges light up, vertical ones vanish.',
    blur: 'Every output pixel is the average of its 3 × 3 neighbourhood: a blur. Sharp edges spread into ramps.',
    sharpen: 'Five times the centre minus its four neighbours: flat regions are unchanged, and edges are exaggerated.',
    custom: 'Your own kernel. Click its cells to change the weights; the same nine weights are used at every position.',
  };

  return (
    <DemoFrame>
      <div ref={ref} className="space-y-3 p-3" style={{ background: INK.background }}>
        <div className="flex flex-wrap items-start justify-center gap-3" style={{ fontSize: FONT.tick, color: INK.dim }}>
          <figure className="space-y-1">
            <ImageGrid
              image={image}
              size={size}
              label="Input image; tap or drag to draw"
              outline={{ x: px - 1, y: py - 1, w: 3, h: 3, colour: INK.pick }}
              onCell={(x, y, first) => {
                const cur = image.data[y * N + x];
                const value = first ? (cur > 0.5 ? 0 : 1) : paint;
                if (first) setPaint(value);
                if (cur === value) return;
                const next = img(N, N, image.data);
                next.data[y * N + x] = value;
                setImage(next);
              }}
            />
            <figcaption>input (tap to draw)</figcaption>
          </figure>
          <figure
            className="space-y-1 rounded outline-none focus-visible:ring-2 focus-visible:ring-yellow-300"
            tabIndex={0}
            data-keyboard-scope=""
            aria-label="Output image: arrow keys move the selected pixel"
            onKeyDown={(e) => {
              const d: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
              const m = d[e.key];
              if (!m) return;
              e.preventDefault();
              setProbe(([x, y]) => [Math.max(0, Math.min(N - 1, x + m[0])), Math.max(0, Math.min(N - 1, y + m[1]))]);
            }}
          >
            <ImageGrid image={out} size={size} signed scale={scale} label="Output of the convolution" outline={{ x: px, y: py, w: 1, h: 1, colour: INK.pick }} onCell={(x, y) => setProbe([x, y])} />
            <figcaption>output (tap a pixel)</figcaption>
          </figure>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-4">
          <div role="group" aria-label="Kernel weights" className="grid grid-cols-3 gap-1">
            {kernel.map((k, i) => (
              <button
                key={i}
                type="button"
                className="h-10 w-12 rounded font-mono text-xs"
                style={{ background: INK.panel, color: k > 0 ? INK.model : k < 0 ? INK.test : INK.dim, border: `1px solid ${INK.grid}` }}
                aria-label={`Kernel weight ${i + 1}: ${fmt(k)}`}
                onClick={() => {
                  const base = preset === 'custom' ? custom : kernel.map((v) => Math.max(-2, Math.min(2, Math.round(v))));
                  const next = base.slice();
                  next[i] = CYCLE[(CYCLE.indexOf(Math.round(base[i])) + 1) % CYCLE.length];
                  setCustom(next);
                  setPreset('custom');
                }}
              >
                {fmt(k)}
              </button>
            ))}
          </div>
          <div className="font-mono text-xs leading-relaxed" style={{ color: INK.text }} aria-label="The nine products for the selected output pixel">
            {terms.map((t, i) => (
              <span key={i}>
                {i % 3 === 0 && i > 0 && <br />}
                <span style={{ color: t.k > 0 ? INK.model : t.k < 0 ? INK.test : INK.dim }}>{fmt(t.k)}</span>×{fmt(t.v)}
                {i < 8 ? ' + ' : ''}
              </span>
            ))}
            <br />= <span style={{ color: INK.pick }}>{fmt(value)}</span> at ({px}, {py})
          </div>
        </div>
      </div>
      <DemoControls>
        <OptionGroup<Preset>
          aria-label="Kernel"
          value={preset}
          onValueChange={setPreset}
          options={[
            { value: 'vertical', label: 'Vertical edges' },
            { value: 'horizontal', label: 'Horizontal edges' },
            { value: 'blur', label: 'Blur' },
            { value: 'sharpen', label: 'Sharpen' },
            { value: 'custom', label: 'Custom' },
          ]}
        />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setImage(digitImage())}>Handwritten 3</ActionButton>
          <ActionButton
            onClick={() => {
              const s = img(N, N);
              for (let i = 4; i < 12; i++) for (let j = 4; j < 12; j++) s.data[i * N + j] = 1;
              setImage(s);
            }}
          >
            Square
          </ActionButton>
          <ActionButton onClick={() => setImage(img(N, N))}>Clear</ActionButton>
        </div>
        <DemoCallout>{describe[preset]}</DemoCallout>
        <DemoNote>
          Output pixel = Σ kernel × the input pixels under it, with zeros beyond the border. Green is positive, rose negative, scaled to the largest output. The handwritten 3 is
          an 8 × 8 UCI digit doubled in size.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
