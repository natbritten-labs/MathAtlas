'use client';

import React, { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { useSinglePointerDrag } from '@/hooks/useSinglePointerDrag';
import { REST, SUBJECT, segment, type Picture } from '@/lib/graph-theory/segment';
import { components, type Edge } from '@/lib/graph-theory/graph';
import { paintScene, type Scene } from '@/lib/graph-theory/scenes';
import { DemoCallout, INK, count, cssPoint, useCanvas } from '../shared/kit';

const W = 132;
const H = 88;
const FINE = 5;
type Stroke = readonly (readonly [number, number])[];
/** Strokes to begin with, as points from 0 to 1 each way. */
const STROKES: Record<Scene, { subject: Stroke[]; rest: Stroke[] }> = {
  fish: { subject: [[[0.3, 0.5], [0.76, 0.5]]], rest: [[[0.06, 0.1], [0.92, 0.1], [0.94, 0.6]], [[0.05, 0.3], [0.08, 0.92], [0.92, 0.94]]] },
  toadstool: { subject: [[[0.38, 0.4], [0.62, 0.4]], [[0.51, 0.6], [0.51, 0.8]]], rest: [[[0.08, 0.2], [0.12, 0.85], [0.3, 0.9]], [[0.9, 0.25], [0.88, 0.8]]] },
  moon: { subject: [[[0.42, 0.35], [0.62, 0.5]]], rest: [[[0.1, 0.1], [0.1, 0.9], [0.85, 0.92], [0.9, 0.1]]] },
};
const brush = (marks: Uint8Array, x: number, y: number, kind: number, r = 1.6) => {
  for (let j = Math.max(0, Math.floor(y - r)); j <= Math.min(H - 1, y + r); j++) for (let i = Math.max(0, Math.floor(x - r)); i <= Math.min(W - 1, x + r); i++) if (Math.hypot(i - x, j - y) <= r) marks[j * W + i] = kind;
};
const along = (marks: Uint8Array, a: readonly [number, number], b: readonly [number, number], kind: number) => {
  const n = Math.max(1, Math.ceil(Math.hypot(a[0] - b[0], a[1] - b[1])));
  for (let k = 0; k <= n; k++) brush(marks, a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n, kind);
};
export function sample(scene: Scene): Uint8Array {
  const marks = new Uint8Array(W * H);
  for (const [kind, list] of [[SUBJECT, STROKES[scene].subject], [REST, STROKES[scene].rest]] as const) for (const s of list) s.slice(1).forEach((p, i) => along(marks, [s[i][0] * W, s[i][1] * H], [p[0] * W, p[1] * H], kind));
  return marks;
}
export const smallPicture = (scene: Scene): Picture => ({ width: W, height: H, rgb: paintScene(scene, W, H).rgb });

const painted = new Map<Scene, { canvas: HTMLCanvasElement; rows: number }>();
/** The scene for the screen. It starts as the coarse picture, stretched. */
function fineCanvas(scene: Scene, small: Picture): HTMLCanvasElement {
  const kept = painted.get(scene);
  if (kept) return kept.canvas;
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [W * FINE, H * FINE];
  const coarse = document.createElement('canvas');
  [coarse.width, coarse.height] = [W, H];
  const [to, from] = [canvas.getContext('2d'), coarse.getContext('2d')];
  if (to && from) {
    from.putImageData(pixels(from, small.rgb, W, H), 0, 0);
    to.drawImage(coarse, 0, 0, canvas.width, canvas.height);
  }
  painted.set(scene, { canvas, rows: 0 });
  return canvas;
}
function pixels(ctx: CanvasRenderingContext2D, rgb: Float32Array, w: number, h: number): ImageData {
  const img = ctx.createImageData(w, h);
  for (let i = 0; i < w * h; i++) {
    for (let q = 0; q < 3; q++) img.data[4 * i + q] = 255 * rgb[3 * i + q];
    img.data[4 * i + 3] = 255;
  }
  return img;
}
/** Paints rows for a few milliseconds. Says whether any are left. */
function paintMore(scene: Scene): boolean {
  const it = painted.get(scene);
  const ctx = it?.canvas.getContext('2d');
  if (!it || !ctx) return false;
  for (const stop = performance.now() + 8; it.rows < H * FINE && performance.now() < stop; it.rows += 2) {
    ctx.putImageData(pixels(ctx, paintScene(scene, W * FINE, H * FINE, it.rows, it.rows + 2).rgb, W * FINE, 2), 0, it.rows);
  }
  return it.rows < H * FINE;
}

export function CutItOut() {
  const [scene, setScene] = useState<Scene | 'own'>('fish');
  const [own, setOwn] = useState<{ small: Picture; fine: HTMLCanvasElement } | null>(null);
  const [marks, setMarks] = useState(() => sample('fish'));
  const [kind, setKind] = useState<number>(SUBJECT);
  const [smooth, setSmooth] = useState(1.5);
  const [look, setLook] = useState<'out' | 'line' | 'marks'>('line');
  const [cursor, setCursor] = useState<[number, number] | null>(null);
  const [trouble, setTrouble] = useState('');
  const file = useRef<HTMLInputElement>(null);
  const live = useRef(true);
  useEffect(() => {
    live.current = true;
    return () => void (live.current = false);
  }, []);
  const small = useMemo(() => (scene === 'own' ? own!.small : smallPicture(scene)), [scene, own]);
  const [rows, setRows] = useState(0);
  const fine = useMemo(() => (scene === 'own' ? own!.fine : fineCanvas(scene, small)), [scene, own, small]);
  // The fine picture takes too long to paint at once, so it replaces the coarse one a few rows at a time.
  useEffect(() => {
    if (scene === 'own') return;
    let timer = 0;
    const more = () => {
      if (paintMore(scene)) timer = window.setTimeout(more, 16);
      setRows((r) => r + 1);
    };
    timer = window.setTimeout(more, 0);
    return () => window.clearTimeout(timer);
  }, [scene]);
  const calm = useDeferredValue(marks);
  const result = useMemo(() => segment(small, calm, smooth), [small, calm, smooth]);
  // The part chosen, as a mask with one pixel per vertex of the graph; stretching it softens the steps.
  const mask = useMemo(() => {
    const make = (paint: (i: number) => number[]) => {
      const c = document.createElement('canvas');
      [c.width, c.height] = [W, H];
      const ctx = c.getContext('2d');
      if (!ctx) return c;
      const img = ctx.createImageData(W, H);
      for (let i = 0; i < W * H; i++) img.data.set(paint(i), 4 * i);
      ctx.putImageData(img, 0, 0);
      return c;
    };
    return { away: result && make((i) => (result.inside[i] ? [0, 0, 0, 0] : [10, 10, 26, look === 'out' ? 255 : 165])), marks: make((i) => (marks[i] === SUBJECT ? [45, 212, 191, 235] : marks[i] === REST ? [251, 113, 133, 235] : [0, 0, 0, 0])) };
  }, [result, marks, look]);

  const place = (cw: number, ch: number) => {
    const s = Math.min(cw / W, ch / H);
    return { s, x: (cw - W * s) / 2, y: (ch - H * s) / 2 };
  };
  const canvas = useCanvas((ctx, cw, ch) => {
    const { s, x, y } = place(cw, ch);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(fine, x, y, W * s, H * s);
    if (mask.away && look !== 'marks') ctx.drawImage(mask.away, x, y, W * s, H * s);
    if (result && look === 'line') {
      ctx.strokeStyle = INK.pick;
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let j = 0; j < H; j++) {
        for (let i = 0; i < W; i++) {
          const here = result.inside[j * W + i];
          if (i + 1 < W && here !== result.inside[j * W + i + 1]) {
            ctx.moveTo(x + (i + 1) * s, y + j * s);
            ctx.lineTo(x + (i + 1) * s, y + (j + 1) * s);
          }
          if (j + 1 < H && here !== result.inside[(j + 1) * W + i]) {
            ctx.moveTo(x + i * s, y + (j + 1) * s);
            ctx.lineTo(x + (i + 1) * s, y + (j + 1) * s);
          }
        }
      }
      ctx.stroke();
    }
    if (look !== 'out') ctx.drawImage(mask.marks, x, y, W * s, H * s);
    if (cursor) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x + cursor[0] * s, y + cursor[1] * s, 3 * s, 0, 2 * Math.PI);
      ctx.stroke();
    }
  }, [fine, rows, mask, result, look, cursor]);

  const spot = (e: React.PointerEvent<HTMLCanvasElement>): [number, number] => {
    const [px, py] = cssPoint(e);
    const { s, x, y } = place(e.currentTarget.clientWidth, e.currentTarget.clientHeight);
    return [(px - x) / s, (py - y) / s];
  };
  const paint = useCallback((a: readonly [number, number], b: readonly [number, number]) => setMarks((m) => {
    const out = m.slice();
    along(out, a, b, kind);
    return out;
  }), [kind]);
  const drag = useSinglePointerDrag<{ at: [number, number] }>({
    onStart: (e) => {
      const at = spot(e);
      setCursor(null);
      paint(at, at);
      return { at };
    },
    onMove: (e, s) => {
      const to = spot(e);
      paint(s.at, to);
      s.at = to;
    },
  });
  const bring = async (f: File | undefined) => {
    if (!f) return;
    const url = URL.createObjectURL(f);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      const draw = (w: number, h: number) => {
        const c = document.createElement('canvas');
        [c.width, c.height] = [w, h];
        const ctx = c.getContext('2d')!;
        // Fill the frame and trim what sticks out.
        const s = Math.max(w / img.naturalWidth, h / img.naturalHeight);
        ctx.drawImage(img, (w - s * img.naturalWidth) / 2, (h - s * img.naturalHeight) / 2, s * img.naturalWidth, s * img.naturalHeight);
        return { c, ctx };
      };
      const { ctx } = draw(W, H);
      const { data } = ctx.getImageData(0, 0, W, H);
      const rgb = Float32Array.from({ length: 3 * W * H }, (_, k) => data[4 * Math.floor(k / 3) + (k % 3)] / 255);
      if (!live.current) return;
      setOwn({ small: { width: W, height: H, rgb }, fine: draw(W * FINE, H * FINE).c });
      setScene('own');
      setMarks(new Uint8Array(W * H));
      setTrouble('');
    } catch {
      if (live.current) setTrouble('That file could not be read as a picture.');
    } finally {
      URL.revokeObjectURL(url);
    }
  };
  const bits = useMemo(() => {
    if (!result) return 0;
    const same: Edge[] = [];
    for (let i = 0; i < W * H; i++) {
      if (!result.inside[i]) continue;
      if (i % W < W - 1 && result.inside[i + 1]) same.push([i, i + 1]);
      if (i + W < W * H && result.inside[i + W]) same.push([i, i + W]);
    }
    return components({ n: W * H, edges: same }).count - result.inside.reduce((s, v) => s + (v ? 0 : 1), 0);
  }, [result]);
  const part = result ? result.inside.reduce((a, b) => a + b, 0) / (W * H) : 0;
  return (
    <DemoFrame>
      <canvas
        ref={canvas}
        {...drag}
        tabIndex={0}
        data-keyboard-scope
        role="application"
        aria-label="A picture to mark. Drag to paint, or move the brush with the arrow keys and paint with Enter."
        onKeyDown={(e) => {
          const d = { ArrowUp: [0, -3], ArrowDown: [0, 3], ArrowLeft: [-3, 0], ArrowRight: [3, 0] }[e.key];
          const at = cursor ?? [W / 2, H / 2];
          if (d) {
            const to: [number, number] = [Math.min(W - 1, Math.max(0, at[0] + d[0])), Math.min(H - 1, Math.max(0, at[1] + d[1]))];
            if (e.shiftKey) paint(at, to);
            setCursor(to);
          } else if (e.key === 'Enter' || e.key === ' ') paint(at, at);
          else return;
          e.preventDefault();
        }}
        className="mx-auto block aspect-[3/2] w-full cursor-crosshair outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/70"
        style={{ background: INK.background, touchAction: 'pinch-zoom' }}
      />
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <OptionGroup aria-label="Picture" value={scene} onValueChange={(s) => (setScene(s), setMarks(s === 'own' ? new Uint8Array(W * H) : sample(s)))} options={[{ value: 'fish' as Scene | 'own', label: 'A fish' }, { value: 'toadstool', label: 'A toadstool' }, { value: 'moon', label: 'The moon' }, ...(own ? [{ value: 'own' as const, label: 'Yours' }] : [])]} />
          <ActionButton onClick={() => file.current?.click()}>Use a picture of your own</ActionButton>
          <input ref={file} type="file" accept="image/*" className="hidden" aria-label="Picture file" onChange={(e) => (void bring(e.target.files?.[0]), (e.target.value = ''))} />
        </div>
        <div className="flex flex-wrap gap-2">
          <OptionGroup aria-label="Brush" value={kind} onValueChange={setKind} options={[{ value: SUBJECT, label: 'Mark what to keep (teal)' }, { value: REST, label: 'Mark what to drop (rose)' }, { value: 0, label: 'Rub out' }]} />
          <ActionButton onClick={() => setMarks(new Uint8Array(W * H))}>Clear marks</ActionButton>
        </div>
        <OptionGroup aria-label="Show" value={look} onValueChange={setLook} options={[{ value: 'line', label: 'The cut' }, { value: 'out', label: 'Cut out' }, { value: 'marks', label: 'Only the marks' }]} />
        <LabeledSlider label="Price of a long border" value={smooth} displayValue={smooth.toFixed(1)} min={0} max={6} step={0.1} onValueChange={setSmooth} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={count(W * H)} label="vertices, one for each small patch" />
          <DemoStat value={result ? count(result.border) : '—'} label="neighbours parted by the cut" />
          <DemoStat value={result ? count(bits) : '—'} label={bits === 1 ? 'piece kept' : 'separate pieces kept'} />
        </div>
        <DemoCallout>
          {trouble && `${trouble} `}
          {!result
            ? 'Paint a stroke of each colour: teal on what you want to keep and rose on the rest.'
            : `${bits > 5 ? `The part kept has fallen into ${count(bits)} pieces. ${smooth < 1 ? 'The border costs little, so each patch is judged almost by its colour alone, and strays slip in. Raise the price.' : 'Raise the price of the border, or add a stroke.'}` : `This is the cheapest cut there is for your marks, and it keeps ${Math.round(100 * part)}% of the picture. ${smooth > 4.5 ? 'With so dear a border, thin parts tend to be lost.' : 'Where it goes wrong, add a stroke.'}`}`}
        </DemoCallout>
        <DemoNote>A picture of your own stays in your browser and is not sent anywhere.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
