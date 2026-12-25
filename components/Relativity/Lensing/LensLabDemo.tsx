'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { criticalCurves, deflection, images, type Lens, type LensKind } from '@/lib/relativity/lensing';
import { createPainter, type Painter } from '../shared/gl';
import { Callout, clamp, disc, fmt, Grip, INK, Keep, Key, LabeledSlider, Legend, line, Stage } from '../shared/kit';
import { LENS_SHADER } from './lensShader';

type Kind = LensKind | 'none';
type Picture = 'deep' | 'spiral' | 'grid';
const CODE: Record<Kind, number> = { none: 0, point: 1, galaxy: 2, ellipse: 3, pair: 4 };
/** Where the quasar really is. */
const QUASAR: [number, number] = [0, 0];
const SIZE = 1024;
const random = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};
/** Source pictures drawn here rather than photographed. */
function paint(kind: 'spiral' | 'grid'): HTMLCanvasElement | null {
  const c = document.createElement('canvas');
  c.width = c.height = SIZE;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle = '#05060f';
  ctx.fillRect(0, 0, SIZE, SIZE);
  if (kind === 'grid') {
    ctx.lineWidth = 3;
    for (let k = 0; k <= 32; k++) {
      ctx.strokeStyle = k % 4 ? 'rgba(56,189,248,0.4)' : 'rgba(226,232,240,0.85)';
      const x = (k * SIZE) / 32;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, SIZE);
      ctx.moveTo(0, x);
      ctx.lineTo(SIZE, x);
      ctx.stroke();
    }
    return c;
  }
  const r = random(7);
  for (let k = 0; k < 500; k++) {
    ctx.fillStyle = `rgba(226,232,240,${0.15 + 0.5 * r()})`;
    ctx.fillRect(r() * SIZE, r() * SIZE, 1.6, 1.6);
  }
  ctx.globalCompositeOperation = 'lighter';
  for (let k = 0; k < 9000; k++) {
    const d = -Math.log(1 - r()) * 0.09;
    const a = Math.log(d + 0.02) * 2.6 + (k % 2) * Math.PI + (r() - 0.5) * 0.9;
    const x = SIZE * (0.5 + d * Math.cos(a));
    const y = SIZE * (0.5 + 0.7 * d * Math.sin(a));
    ctx.fillStyle = r() < 0.12 ? 'rgba(251,113,133,0.35)' : 'rgba(125,180,255,0.22)';
    ctx.beginPath();
    ctx.arc(x, y, 1.5 + 2.5 * r(), 0, 2 * Math.PI);
    ctx.fill();
  }
  const core = ctx.createRadialGradient(SIZE / 2, SIZE / 2, 0, SIZE / 2, SIZE / 2, SIZE * 0.05);
  core.addColorStop(0, 'rgba(255,240,200,1)');
  core.addColorStop(1, 'rgba(255,200,120,0)');
  ctx.fillStyle = core;
  ctx.fillRect(0, 0, SIZE, SIZE);
  return c;
}

/** Hold a mass in front of a picture of the sky and drag it about. */
export function LensLabDemo() {
  const [kind, setKind] = useState<Kind>('ellipse');
  const [picture, setPicture] = useState<Picture>('deep');
  const [strength, setStrength] = useState(1);
  const [flat, setFlat] = useState(0.3);
  const [gap, setGap] = useState(1.2);
  const [at, setAt] = useState<[number, number]>([0.12, -0.08]);
  const [curves, setCurves] = useState(false);
  const [quasar, setQuasar] = useState(true);
  const [loaded, setLoaded] = useState(0);
  const [failed, setFailed] = useState(false);
  const painter = useRef<Painter | null>(null);
  const sheet = useRef<HTMLCanvasElement | null>(null);
  /** The picture's pixels, for browsers without WebGL. */
  const pixels = useRef<ImageData | null>(null);

  useEffect(() => {
    const c = document.createElement('canvas');
    sheet.current = c;
    painter.current = createPainter(c, LENS_SHADER);
    return () => {
      painter.current?.dispose();
      painter.current = null;
    };
  }, []);
  useEffect(() => {
    let off = false;
    const show = (source: HTMLImageElement | HTMLCanvasElement) => {
      if (off) return;
      if (painter.current && !painter.current.lost()) painter.current.image(source);
      else {
        const c = document.createElement('canvas');
        c.width = c.height = 512;
        const ctx = c.getContext('2d');
        ctx?.drawImage(source, 0, 0, 512, 512);
        pixels.current = ctx?.getImageData(0, 0, 512, 512) ?? null;
      }
      setFailed(false);
      setLoaded((n) => n + 1);
    };
    if (picture === 'deep') {
      const img = new Image();
      img.onload = () => show(img);
      img.onerror = () => !off && setFailed(true);
      img.src = '/lensing/hubble-ultra-deep-field.jpg';
    } else {
      const c = paint(picture);
      if (c) show(c);
    }
    return () => {
      off = true;
    };
  }, [picture]);

  const lens = useMemo<Lens | null>(() => (kind === 'none' ? null : { kind, strength, flat, gap }), [kind, strength, flat, gap]);
  const found = useMemo(() => (lens ? images(lens, QUASAR[0] - at[0], QUASAR[1] - at[1], 3.6, 60) : [{ x: QUASAR[0], y: QUASAR[1], magnification: 1 }]), [lens, at]);
  const lines = useMemo(() => (lens && curves ? criticalCurves(lens, 3) : null), [lens, curves]);
  const total = found.reduce((a, q) => a + q.magnification, 0);
  const visible = found.filter((q) => q.magnification > 0.05);
  const off = Math.hypot(at[0], at[1]);
  const move = (x: number, y: number) => setAt([clamp(x, -3.4, 3.4), clamp(y, -1.9, 1.9)]);
  const geo = (w: number, h: number) => ({ u: h / 4.4, X: (x: number) => w / 2 + (x * h) / 4.4, Y: (y: number) => h / 2 - (y * h) / 4.4 });
  const mover = (w: number, h: number) => (x: number, y: number) => move((x - w / 2) / geo(w, h).u, (h / 2 - y) / geo(w, h).u);

  return (
    <DemoFrame>
      <Stage<true>
        label="A picture of the sky seen past a heavy body. Drag the body about."
        height={(w) => clamp(w * 0.58, 330, 520)}
        draw={(ctx, w, h) => {
          const { u, X, Y } = geo(w, h);
          const wide = Math.max(w, h) / u;
          const p = painter.current;
          if (loaded && p && !p.lost() && sheet.current) {
            const k = Math.min(2, window.devicePixelRatio || 1);
            const size = [Math.round(w * k), Math.round(h * k)];
            p.draw(size[0], size[1], { u_size: size, u_unit: u * k, u_width: wide, u_lens: at, 'i:u_kind': CODE[kind], u_shape: [strength, flat, gap] });
            ctx.drawImage(sheet.current, 0, 0, w, h);
          } else if (loaded && pixels.current) {
            // Without WebGL: one block of 3 pixels at a time.
            const src = pixels.current;
            const B = 3;
            for (let py = 0; py < h; py += B)
              for (let px = 0; px < w; px += B) {
                const x = (px + 1.5 - w / 2) / u;
                const y = (h / 2 - py - 1.5) / u;
                const [ax, ay] = lens ? deflection(lens, x - at[0], y - at[1]) : [0, 0];
                const wrap = (v: number) => {
                  const m = ((v % 2) + 2) % 2;
                  return Math.min(src.width - 1, Math.floor((m > 1 ? 2 - m : m) * src.width));
                };
                const i = 4 * (wrap(0.5 - (y - ay) / wide) * src.width + wrap(0.5 + (x - ax) / wide));
                ctx.fillStyle = `rgb(${src.data[i]},${src.data[i + 1]},${src.data[i + 2]})`;
                ctx.fillRect(px, py, B, B);
              }
          }
          if (lines) {
            for (const [a, b] of lines.source) line(ctx, X(a[0] + at[0]), Y(a[1] + at[1]), X(b[0] + at[0]), Y(b[1] + at[1]), INK.mover, 2);
            for (const [a, b] of lines.sky) line(ctx, X(a[0] + at[0]), Y(a[1] + at[1]), X(b[0] + at[0]), Y(b[1] + at[1]), INK.exact, 1.6);
          }
          if (quasar) {
            ctx.strokeStyle = INK.event;
            ctx.lineWidth = 1.5;
            ctx.setLineDash([3, 3]);
            ctx.beginPath();
            ctx.arc(X(QUASAR[0]), Y(QUASAR[1]), 8, 0, 2 * Math.PI);
            ctx.stroke();
            ctx.setLineDash([]);
            for (const q of visible) {
              const r = clamp(3.4 * Math.sqrt(q.magnification), 2, 11);
              const [x, y] = [X(q.x + (lens ? at[0] : 0)), Y(q.y + (lens ? at[1] : 0))];
              const glow = ctx.createRadialGradient(x, y, 0, x, y, 2.4 * r);
              glow.addColorStop(0, 'rgba(253,224,71,0.9)');
              glow.addColorStop(1, 'rgba(253,224,71,0)');
              ctx.fillStyle = glow;
              ctx.fillRect(x - 3 * r, y - 3 * r, 6 * r, 6 * r);
              disc(ctx, x, y, r * 0.55, '#fffbe0');
            }
          }
          if (kind === 'pair') for (const s of [-1, 1]) disc(ctx, X(at[0] + (s * gap) / 2), Y(at[1]), 5, INK.mass);
        }}
        pointer={{ start: (x, y, w, h) => (mover(w, h)(x, y), true), move: (x, y, _, w, h) => mover(w, h)(x, y) }}
        overlay={(w, h) => {
          const { X, Y } = geo(w, h);
          return kind === 'none' ? null : <Grip x={X(at[0])} y={Y(at[1])} colour={INK.mass} name="The lens" value={`${fmt(at[0], 2)}, ${fmt(at[1], 2)}`} onMove={mover(w, h)} onNudge={(d, e) => move(at[0] + 0.04 * d, at[1] + 0.04 * e)} />;
        }}
      />
      <DemoControls>
        <Legend>
          <Key colour={INK.mass} dot>the lens</Key>
          {quasar && <Key colour={INK.light} dot>a quasar, as seen</Key>}
          {quasar && <Key colour={INK.event} dashed>where the quasar really is</Key>}
          {curves && <Key colour={INK.exact}>images merge here</Key>}
          {curves && <Key colour={INK.mover}>caustic: sources crossing it gain or lose two images</Key>}
        </Legend>
        {failed && <p className="text-sm text-amber-300">The photograph could not be loaded. Choose the spiral galaxy or the grid.</p>}
        <OptionGroup aria-label="Lens" value={kind} onValueChange={setKind} options={[{ value: 'none', label: 'No lens' }, { value: 'point', label: 'Black hole or star' }, { value: 'galaxy', label: 'Round galaxy' }, { value: 'ellipse', label: 'Oval galaxy' }, { value: 'pair', label: 'Two stars' }]} />
        <OptionGroup aria-label="Background" value={picture} onValueChange={setPicture} options={[{ value: 'deep', label: 'Hubble Ultra Deep Field' }, { value: 'spiral', label: 'One spiral galaxy' }, { value: 'grid', label: 'Grid' }]} />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Einstein radius: more mass, larger ring" value={strength} min={0.2} max={1.5} step={0.01} displayValue={fmt(strength, 2)} onValueChange={setStrength} />
          {kind === 'ellipse' && <LabeledSlider label="How oval" value={flat} min={0} max={0.6} step={0.01} displayValue={fmt(flat, 2)} onValueChange={setFlat} />}
          {kind === 'pair' && <LabeledSlider label="Distance between the two" value={gap} min={0.2} max={3} step={0.01} displayValue={fmt(gap, 2)} onValueChange={setGap} />}
        </div>
        <div className="flex flex-wrap gap-2">
          <ToggleButton pressed={quasar} onPressedChange={setQuasar} aria-label="Show a quasar">Quasar</ToggleButton>
          <ToggleButton pressed={curves} onPressedChange={setCurves} aria-label="Show caustics">Caustics</ToggleButton>
          <ActionButton onClick={() => setAt([0, 0])}>Line up exactly</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={off < 1e-6 && (kind === 'point' || kind === 'galaxy') ? 'a ring' : String(visible.length)} label="images of the quasar" />
          <DemoStat value={total > 200 || (off < 1e-6 && kind === 'point') ? 'huge' : `${fmt(total, 1)}×`} label="brighter than without the lens" />
        </div>
        <Callout>
          {kind === 'none' ? (
            <>The sky as it is. Now put something heavy in front of it.</>
          ) : off < 1e-6 && (kind === 'point' || kind === 'galaxy') ? (
            <>Perfect alignment. Light arrives equally from all round the lens, and the quasar becomes a ring. A galaxy behind would be smeared into a circle, an Einstein ring.</>
          ) : visible.length >= 4 ? (
            <>{visible.length} images of one quasar. The first quasar found in four images, around 1980, was at first taken for three. Drag the lens until two images meet and vanish.</>
          ) : visible.length === 3 ? (
            <>Three images. Two of them are born or destroyed together when the quasar crosses a caustic.</>
          ) : visible.length === 2 ? (
            <>Two images, on opposite sides of the lens. In 1979 two quasars six arcseconds apart turned out to have identical spectra. They were one quasar, the first gravitational lens ever found.</>
          ) : (
            <>One image, pushed outwards from its true place. Bring the lens closer in front of the quasar.</>
          )}
        </Callout>
        <p className="text-xs leading-relaxed text-muted-foreground">
          {picture === 'deep' && <>Photograph: NASA, ESA, and S. Beckwith (STScI) and the HUDF Team, ESA/Hubble, CC BY 4.0. It is a real picture bent by a computed lens; the quasar and the lens are added. </>}
          The lens is treated as thin, and its own light is left out.
        </p>
      </DemoControls>
      <Keep name="across" value={at[0]} min={-3.4} max={3.4} onRestore={(x) => setAt(([, y]) => [x, y])} />
      <Keep name="up" value={at[1]} min={-1.9} max={1.9} onRestore={(y) => setAt(([x]) => [x, y])} />
    </DemoFrame>
  );
}
