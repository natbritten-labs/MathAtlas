'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  OptionGroup,
  ToggleButton,
} from '@/components/shared/DemoControls';
import { FunctionInput } from '../../shared/FunctionInput';
import { INK, type PlotView, clear, drawAxes, drawPoint, drawScreenText, makeView, pointerPos, useAnimationFrame, useCanvas } from '../../shared/plot';
import { FIELD_PRESETS, type CompiledField, compileField, streamline } from '@/lib/calculus/vectorFields';
import { FlowParticles, cachedLayer, drawFieldArrows, drawScalarImage, polylineChevrons, scalarImage, strokePolyline, typicalSpeed } from '../fieldKit';
import { fmt } from '../sceneKit';
import { MathText } from '@/components/shared/MathText';

/**
 * A living picture of a plane vector field F = (P, Q). Arrows of equal
 * length show direction and their colour shows |F|; a couple of thousand
 * particles drift with the flow, leaving glowing trails. Click to release a
 * blob of dye and watch it stretch, or to trace a streamline with RK4. The
 * background can be coloured by divergence (sources and sinks) or by curl
 * (swirl), a preview of Green’s theorem.
 */

const HEIGHT = 440;
const PARTICLES = 2200;
const DYE = 500;
const MAX_LINES = 8;

type Background = 'none' | 'divergence' | 'curl';
type ClickMode = 'dye' | 'streamline';

export function FieldFlow() {
  const [presetId, setPresetId] = useState('river');
  const preset = FIELD_PRESETS.find((p) => p.id === presetId);
  const [P, setP] = useState(preset!.P);
  const [Q, setQ] = useState(preset!.Q);
  const [half, setHalf] = useState<[number, number]>(preset!.view);
  const [background, setBackground] = useState<Background>('none');
  const [clickMode, setClickMode] = useState<ClickMode>('dye');
  const [arrows, setArrows] = useState(true);
  const [running, setRunning] = useState(true);
  const [lines, setLines] = useState<[number, number][][]>([]);
  const [hover, setHover] = useState<[number, number] | null>(null);

  const field = useMemo<CompiledField | null>(() => {
    try {
      return compileField(P, Q);
    } catch {
      return null;
    }
  }, [P, Q]);

  const particles = useRef<FlowParticles | null>(null);
  const dye = useRef<FlowParticles | null>(null);
  if (!particles.current) particles.current = new FlowParticles(PARTICLES);
  if (!dye.current) dye.current = new FlowParticles(DYE, { respawn: false });
  const viewRef = useRef<PlotView | null>(null);
  const layer = useRef(cachedLayer());
  const speedRef = useRef({ key: '', typical: 1 });

  // a new field or window starts the picture afresh
  useEffect(() => {
    particles.current?.reset();
    dye.current?.reset();
    setLines([]);
  }, [field, half]);

  const typicalFor = (view: PlotView) => {
    const key = `${P}|${Q}|${view.xMin.toFixed(3)}|${view.yMin.toFixed(3)}`;
    if (speedRef.current.key !== key && field) speedRef.current = { key, typical: typicalSpeed(field, view) };
    return speedRef.current.typical;
  };

  const { canvasRef, redraw } = useCanvas(
    (ctx, width, height) => {
      const view = makeView({ xMin: -half[0], xMax: half[0], yMin: -half[1], yMax: half[1] }, width, height, { equal: true });
      viewRef.current = view;
      const bg = layer.current.get(`${P}|${Q}|${background}|${arrows}|${half}`, width, height, (c) => {
        clear(c, view);
        if (field && background !== 'none') {
          const img = scalarImage(background === 'divergence' ? field.divergence : field.curl, view, { cell: 4, alpha: 0.75 });
          if (img) drawScalarImage(c, view, img.image);
        }
        drawAxes(c, view, { xLabel: 'x', yLabel: 'y', grid: background === 'none' });
        if (field && arrows) drawFieldArrows(c, view, field, { spacing: 36, alpha: 0.7, scale: typicalFor(view) });
      });
      if (bg) ctx.drawImage(bg, 0, 0, width, height);
      else clear(ctx, view);
      particles.current?.draw(ctx, view);
      dye.current?.draw(ctx, view);
      for (const pts of lines) {
        strokePolyline(ctx, view, pts, { color: INK.white, width: 2 });
        polylineChevrons(ctx, view, pts, { color: INK.white, every: 70 });
      }
      if (hover) drawPoint(ctx, view, hover[0], hover[1], { color: INK.highlight, r: 3.5 });
      if (background !== 'none') {
        drawScreenText(ctx, background === 'divergence' ? 'divergence: sky > 0 (source), rose < 0 (sink)' : 'curl: sky > 0 (counterclockwise), rose < 0 (clockwise)', 8, height - 20, {
          color: INK.text,
          font: '11px ui-sans-serif, system-ui',
        });
      }
      drawScreenText(ctx, clickMode === 'dye' ? 'click to drop dye' : 'click to trace a streamline', width - 8, 8, {
        color: INK.muted,
        align: 'right',
        font: '11px ui-sans-serif, system-ui',
      });
    },
    [field, half, background, arrows, lines, hover, clickMode]
  );

  useAnimationFrame((dt) => {
    const view = viewRef.current;
    if (!view || !field) return;
    const typical = typicalFor(view);
    const speed = (0.09 * (view.xMax - view.xMin)) / typical;
    particles.current?.step(field, view, dt, speed, { scale: typical * 1.2 });
    dye.current?.step(field, view, dt, speed, { scale: typical, fade: 0.025, lineWidth: 2, colour: () => 'rgba(244, 114, 182, 0.75)' });
    redraw();
  }, running);

  const choose = (id: string) => {
    const p = FIELD_PRESETS.find((q) => q.id === id)!;
    setPresetId(id);
    setP(p.P);
    setQ(p.Q);
    setHalf(p.view);
  };

  const onDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const view = viewRef.current;
    if (!view || !field) return;
    const [px, py] = pointerPos(e);
    const x = view.wx(px);
    const y = view.wy(py);
    if (clickMode === 'dye') {
      dye.current?.burst(x, y, 0.035 * (view.xMax - view.xMin));
      if (!running) setRunning(true);
    } else {
      const span = view.xMax - view.xMin;
      const pts = streamline(field, x, y, { h: span / 500, steps: 4000, box: [view.xMin, view.xMax, view.yMin, view.yMax] });
      setLines((ls) => [...ls.slice(-(MAX_LINES - 1)), pts]);
    }
  };

  const at = hover && field ? { P: field.P(...hover), Q: field.Q(...hover), div: field.divergence(...hover), curl: field.curl(...hover) } : null;

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full cursor-crosshair touch-none"
        style={{ height: HEIGHT }}
        role="img"
        aria-label="A vector field drawn as arrows, with particles flowing along it and leaving trails. Click to drop dye or trace a streamline."
        onPointerDown={onDown}
        onPointerMove={(e) => {
          const view = viewRef.current;
          if (!view) return;
          const [px, py] = pointerPos(e);
          setHover([view.wx(px), view.wy(py)]);
        }}
        onPointerLeave={() => setHover(null)}
      />
      <DemoControls>
        <OptionGroup
          aria-label="Field"
          value={presetId}
          options={[...FIELD_PRESETS.map((p) => ({ value: p.id, label: p.label })), { value: 'custom', label: 'Your own' }]}
          onValueChange={(id) => (id === 'custom' ? setPresetId('custom') : choose(id))}
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <FunctionInput
            label="P(x, y) ="
            value={P}
            vars={['x', 'y']}
            onChange={(src) => {
              setP(src);
              setPresetId('custom');
            }}
          />
          <FunctionInput
            label="Q(x, y) ="
            value={Q}
            vars={['x', 'y']}
            onChange={(src) => {
              setQ(src);
              setPresetId('custom');
            }}
          />
        </div>
        {field && (
          <div className="space-y-1 rounded-lg border bg-muted/30 p-3 font-mono text-xs break-words">
            <div>
              div F = ∂P/∂x + ∂Q/∂y = <span className="text-sky-400"><MathText>{field.divergenceText}</MathText></span>
            </div>
            <div>
              curl F = ∂Q/∂x − ∂P/∂y = <span className="text-pink-400"><MathText>{field.curlText}</MathText></span>
            </div>
          </div>
        )}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={hover ? `(${fmt(hover[0], 2)}, ${fmt(hover[1], 2)})` : '—'} label="point under the pointer" tone="amber" />
          <DemoStat value={at ? `(${fmt(at.P, 2)}, ${fmt(at.Q, 2)})` : '—'} label="F there" tone="cyan" />
          <DemoStat value={at ? fmt(at.div, 3) : '—'} label="divergence there" tone="cyan" />
          <DemoStat value={at ? fmt(at.curl, 3) : '—'} label="curl there" tone="rose" />
        </div>
        <DemoCallout>
          {presetId !== 'custom' && preset ? preset.blurb : 'Your own field: type any P and Q in x and y.'}{' '}
          {background === 'divergence'
            ? 'Sky regions are sources, where particles spread apart; rose regions are sinks, where they crowd together.'
            : background === 'curl'
              ? 'Sky regions turn a tiny paddle wheel counterclockwise, rose regions clockwise.'
              : clickMode === 'dye'
                ? 'Drop dye and watch how the flow stretches and folds it.'
                : 'Each streamline follows the arrows exactly; where they bunch up, the flow is converging or speeding past.'}
        </DemoCallout>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup
            aria-label="Click action"
            value={clickMode}
            options={[
              { value: 'dye', label: 'Click: drop dye' },
              { value: 'streamline', label: 'Click: streamline' },
            ]}
            onValueChange={setClickMode}
          />
          <OptionGroup
            aria-label="Background"
            value={background}
            options={[
              { value: 'none', label: 'Plain' },
              { value: 'divergence', label: 'Divergence' },
              { value: 'curl', label: 'Curl' },
            ]}
            onValueChange={setBackground}
          />
          <ToggleButton pressed={arrows} onPressedChange={setArrows}>
            Arrows
          </ToggleButton>
          <ActionButton onClick={() => setRunning((r) => !r)}>{running ? 'Pause' : 'Play'}</ActionButton>
          <ActionButton
            onClick={() => {
              setLines([]);
              dye.current?.reset();
            }}
          >
            Clear
          </ActionButton>
        </div>
        <DemoNote>
          Arrows all have the same length, so they show direction; colour shows |F| relative to its typical size in
          the window. Particles move at a speed proportional to |F| (scaled so the flow is visible), by midpoint
          steps capped near singularities, and respawn at random when they leave or age. Streamlines are traced
          with RK4 along F/|F| in both directions and stop at zeros, singularities and the edge. Divergence and curl
          are differentiated symbolically; colours are scaled to the 95th percentile in view.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
