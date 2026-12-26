'use client';

import { useDeferredValue, useMemo, useState } from 'react';
import { paste } from '@/lib/pdes/laplace';
import { Callout, clamp, DemoControls, DemoFrame, DemoNote, Grip, INK, Keep, LabeledSlider, OptionGroup, paste as put, picture, Stage } from '../shared/kit';

const [W, H] = [180, 112];
/** Points of the picture for each unit of length. */
const FINE = 1.5;
const [NX, NY] = [W * FINE, H * FINE];
type Rgb = [number, number, number];
const mix = (a: Rgb, b: Rgb, t: number): Rgb => [0, 1, 2].map((c) => a[c] + clamp(t, 0, 1) * (b[c] - a[c])) as Rgb;
/** Clouds out of a few waves. */
const cloud = (x: number, y: number) => 0.5 + 0.17 * (Math.sin(0.09 * x + 0.6 * Math.sin(0.11 * y)) + Math.sin(0.05 * x - 0.13 * y + 2) + Math.sin(0.17 * x + 0.21 * y + 4));
/** An evening sky over hills. */
function evening(x: number, y: number): Rgb {
  const hill = 86 + 7 * Math.sin(x / 21) + 4 * Math.sin(x / 9 + 1);
  if (y > hill) return mix([0.2, 0.13, 0.2], [0.09, 0.06, 0.12], (y - hill) / 20);
  const sun = Math.hypot(x - 142, y - 74);
  const sky = mix(mix([0.16, 0.14, 0.34], [0.93, 0.48, 0.3], y / 84), [1, 0.86, 0.55], Math.exp(-sun / 15));
  return mix(sky, [1, 0.72, 0.58], 0.25 * cloud(x, 1.6 * y));
}
/** A balloon in a bright morning sky, about 40 cells across. */
function morning(x: number, y: number): Rgb {
  const sky = mix(mix([0.45, 0.7, 0.95], [0.8, 0.9, 1], y / 60 + 0.4), [1, 1, 1], 0.35 * cloud(2 * x + 30, 2 * y));
  const [a, b] = [x, y + 5];
  const wide = 15 * Math.sqrt(Math.max(0, 1 - (b / 15) ** 2));
  if (b < 9 && Math.abs(a) < wide) {
    const turn = Math.asin(clamp(a / wide, -1, 1));
    const stripe = Math.floor((turn + 4) * 2.55) % 2 ? ([0.92, 0.2, 0.25] as Rgb) : ([1, 0.87, 0.35] as Rgb);
    return mix(stripe, [0.25, 0.05, 0.12], 0.45 * (0.5 + a / 34 + b / 50));
  }
  if (b >= 9 && b < 20 && Math.abs(Math.abs(a) - (12 - (b - 9) * 0.72)) < 0.7) return [0.3, 0.25, 0.25];
  if (b >= 20 && b < 26 && Math.abs(a) < 4) return [0.45, 0.28, 0.16];
  return sky;
}
type Way = 'cut' | 'blend' | 'fill';
/** Moves a piece of one picture into another. Laplace's equation takes care of the seam. */
export function PasteDemo() {
  const [place, setPlace] = useState<[number, number]>([62, 42]);
  const [x, y] = place;
  const [way, setWay] = useState<Way>('cut');
  const [r, setR] = useState(27);
  // The grip follows the finger at once, the picture as fast as it can be solved.
  const [px, py] = useDeferredValue(place);
  const image = useMemo(() => {
    const channels = [0, 1, 2].map(() => new Float64Array(NX * NY));
    const patch = [0, 1, 2].map(() => new Float64Array(NX * NY));
    const mask = new Uint8Array(NX * NY);
    for (let i = 0; i < NX * NY; i++) {
      const [a, b] = [((i % NX) + 0.5) / FINE, (Math.floor(i / NX) + 0.5) / FINE];
      const e = evening(a, b);
      const m = morning(a - px, b - py);
      const inside = Math.hypot(a - px, (b - py - 2) / 1.12) < r;
      mask[i] = inside ? 1 : 0;
      for (let c = 0; c < 3; c++) {
        channels[c][i] = inside && way === 'cut' ? m[c] : e[c];
        patch[c][i] = m[c];
      }
    }
    if (way !== 'cut') channels.forEach((q, c) => paste(q, NX, NY, mask, way === 'blend' ? patch[c] : null));
    return picture(NX, NY, (d) => {
      for (let i = 0; i < NX * NY; i++) d.set([255 * clamp(channels[0][i], 0, 1), 255 * clamp(channels[1][i], 0, 1), 255 * clamp(channels[2][i], 0, 1), 255], 4 * i);
    });
  }, [px, py, way, r]);
  const to = (a: number, b: number) => setPlace([clamp(a, 20, W - 20), clamp(b, 20, H - 20)]);
  return (
    <DemoFrame>
      <Stage
        label={{ cut: 'A balloon cut out with its own sky and laid on an evening sky', blend: 'The balloon in the evening sky without a seam', fill: 'The evening sky with a hole filled in' }[way]}
        height={(w) => w * (H / W)}
        draw={(ctx, w, h) => put(ctx, image, 0, 0, w, h, true)}
        overlay={(w, h) => <Grip clear x={(x / W) * w} y={(y / H) * h} colour={INK.exact} name="Patch" value={`${Math.round(x)} across, ${Math.round(y)} down`} onMove={(a, b) => to((a / w) * W, (b / h) * H)} onNudge={(a, b) => to(x + 2 * a, y - 2 * b)} size={40} />}
      />
      <DemoControls>
        <OptionGroup aria-label="What happens to the patch" options={[{ value: 'cut', label: 'Just lay it on' }, { value: 'blend', label: 'Keep only its slopes' }, { value: 'fill', label: 'Forget it: fill the hole' }]} value={way} onValueChange={setWay} />
        <LabeledSlider label="Size of the patch" value={r} min={18} max={38} step={1} onValueChange={setR} />
        <Keep name="patch across" value={x} min={20} max={W - 20} onRestore={(v) => setPlace([v, y])} />
        <Keep name="patch down" value={y} min={20} max={H - 20} onRestore={(v) => setPlace([x, v])} />
        <Callout>
          {{
            cut: 'The morning sky round the balloon gives the trick away. Now keep only its slopes, and drag the balloon about.',
            blend: 'The patch has kept every difference between neighbouring points, and its rim now matches the evening. The error that this makes has been spread evenly over the whole patch, where no eye finds it. Drag it across the hills, and the balloon even changes its colour.',
            fill: 'No patch at all: the hole is a sheet stretched over the colours at its rim. That is good enough for a smooth sky, and too smooth where hills or clouds should be.',
          }[way]}
        </Callout>
        <DemoNote>Each of the three colours is a height. Inside the patch the program solves Δu = Δ(patch), with the evening’s colours held at the rim. Both pictures are drawn by formulas, {NX} × {NY} points. The method is by Pérez, Gangnet and Blake (2003), and photo editors use it to remove blemishes.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
