'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { SHAPES, analyseShape, armsAt, nearestOnShape, segmentsOf, snapStroke } from '@/lib/topology/localArms';
import type { Pt } from '@/lib/topology/plane-curves';
import { INK } from '../shared/palette';

/**
 * Which shapes are 1-manifolds? Every place where something could go wrong is tested with a small
 * circle: two arms is fine, one is an end (boundary), three or more is a junction where the shape is
 * not a manifold. Click anywhere on the shape to test a point yourself, with a circle you size.
 */

const MAX_STROKES = 12;
const MAX_POINTS = 160;

export function LocalTest() {
  const [shapeId, setShapeId] = useState('eight');
  const [drawn, setDrawn] = useState<Pt[][]>([]);
  const [drawing, setDrawing] = useState(false);
  const [stroke, setStroke] = useState<Pt[] | null>(null);
  const [probe, setProbe] = useState<Pt | null>([0.0, 0.0]);
  const [radius, setRadius] = useState(10);
  const svgRef = useRef<SVGSVGElement>(null);
  const custom = shapeId === 'draw';
  const lines = custom ? drawn : SHAPES.find((s) => s.id === shapeId)!.lines;
  const segments = useMemo(() => segmentsOf(lines), [lines]);
  const report = useMemo(() => analyseShape(segments), [segments]);
  const r = radius / 100;
  const probeArms = probe && segments.length ? armsAt(segments, probe, r) : null;
  // The count a tiny circle would give at the same point.
  const trueArms = probe && segments.length ? armsAt(segments, probe, 0.004).count : 0;

  const toWorld = (e: React.PointerEvent<SVGSVGElement>): Pt | null => {
    const box = svgRef.current?.getBoundingClientRect();
    if (!box || !box.width) return null;
    const x = ((e.clientX - box.left) / box.width) * 2.4 - 1.2;
    const y = -(((e.clientY - box.top) / box.height) * 2.4 - 1.2);
    return Number.isFinite(x) && Number.isFinite(y) ? [Math.max(-1.1, Math.min(1.1, x)), Math.max(-1.1, Math.min(1.1, y))] : null;
  };

  const down = (e: React.PointerEvent<SVGSVGElement>) => {
    const p = toWorld(e);
    if (!p) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    if (custom && drawing) {
      if (drawn.length < MAX_STROKES) setStroke([p]);
    } else if (segments.length) {
      setProbe(nearestOnShape(segments, p));
    }
  };
  const move = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.buttons === 0) return;
    const p = toWorld(e);
    if (!p) return;
    if (stroke) {
      const last = stroke[stroke.length - 1];
      if (Math.hypot(p[0] - last[0], p[1] - last[1]) > 0.03 && stroke.length < MAX_POINTS) setStroke([...stroke, p]);
    } else if (!(custom && drawing) && segments.length) setProbe(nearestOnShape(segments, p));
  };
  const up = () => {
    if (stroke && stroke.length >= 2) setDrawn((d) => [...d, snapStroke(stroke, segmentsOf(d))]);
    setStroke(null);
  };

  const choose = (id: string) => {
    setShapeId(id);
    setProbe(null);
    if (id === 'draw') setDrawing(true);
  };

  const kindColour = (k: string) => (k === 'end' ? INK.image : k === 'fine' ? INK.open : INK.closed);
  const shapeName = custom ? 'your drawing' : SHAPES.find((s) => s.id === shapeId)!.label.toLowerCase();

  let callout: string;
  if (!segments.length) callout = 'Draw some strokes: press and drag. Ends that stop near the drawing are joined to it.';
  else if (probeArms && probeArms.count > trueArms && probeArms.count >= 3)
    callout = `Your circle meets the shape ${probeArms.count} times, but it is too big: it reaches other parts of the shape. Shrink it and the count drops to ${trueArms}. The test is about circles as small as you like.`;
  else if (report.junctions > 0)
    callout = `Not a manifold: at ${report.junctions === 1 ? 'the point' : `${report.junctions} points`} ringed in rose, every small circle meets ${shapeName} three or more times. No neighbourhood of such a point looks like an open interval, because removing the point from an interval leaves two pieces and here it leaves ${Math.max(...report.points.map((p) => p.arms))}.`;
  else if (report.isolated > 0) callout = 'A lone point has no arms at all: it is a 0-manifold mixed in with 1-dimensional pieces, so the shape is not a manifold of one dimension.';
  else if (report.ends > 0)
    callout = `A 1-manifold with boundary: every point has two arms except ${report.ends === 1 ? 'one end' : `${report.ends} ends`} (amber), which have one. ${shapeId === 'vee' ? 'The sharp corner is a perfectly good manifold point: topology does not see corners, only arms.' : ''}`;
  else callout = 'Every point has exactly two arms: this is a 1-manifold with no boundary. The circle is the only compact connected one, up to homeomorphism.';

  return (
    <DemoFrame>
      <div className="grid gap-0 md:grid-cols-[1fr_14rem]">
        <div className="p-3">
          <svg
            ref={svgRef}
            viewBox="-1.2 -1.2 2.4 2.4"
            width="100%"
            style={{ maxWidth: 400, display: 'block', margin: '0 auto', touchAction: 'none' }}
            role="img"
            aria-label={`${shapeName}, with its ends and junctions marked. Click on the shape to test a point.`}
            onPointerDown={down}
            onPointerMove={move}
            onPointerUp={up}
            onPointerCancel={up}
          >
            <rect x={-1.2} y={-1.2} width={2.4} height={2.4} fill={INK.background} rx={0.04} />
            {lines.map((line, i) => (
              <polyline key={i} points={line.map((p) => `${p[0]},${-p[1]}`).join(' ')} fill="none" stroke={INK.space} strokeWidth={0.035} strokeLinecap="round" strokeLinejoin="round" />
            ))}
            {stroke && <polyline points={stroke.map((p) => `${p[0]},${-p[1]}`).join(' ')} fill="none" stroke={INK.dim} strokeWidth={0.025} />}
            {report.points
              .filter((p) => p.kind !== 'fine')
              .map((p, i) => (
                <circle key={i} cx={p.at[0]} cy={-p.at[1]} r={0.05} fill={kindColour(p.kind)} stroke={INK.background} strokeWidth={0.012} />
              ))}
            {probe && probeArms && (
              <g>
                <circle cx={probe[0]} cy={-probe[1]} r={r} fill="none" stroke={INK.path} strokeWidth={0.012} />
                {probeArms.points.map((q, i) => (
                  <circle key={i} cx={q[0]} cy={-q[1]} r={0.025} fill={INK.path} />
                ))}
                <circle cx={probe[0]} cy={-probe[1]} r={0.03} fill={INK.highlight} />
              </g>
            )}
          </svg>
        </div>
        <div className="grid grid-cols-2 content-start gap-3 p-4 md:grid-cols-1">
          <DemoStat value={probeArms ? probeArms.count : '—'} label="Arms through your circle" tone="cyan" />
          <DemoStat value={report.junctions} label="Junctions (3 or more arms)" alarming={report.junctions > 0} />
          <DemoStat value={report.ends} label="Ends (1 arm)" tone="amber" />
          <DemoStat value={!segments.length ? '—' : report.manifold ? (report.ends ? 'yes, with boundary' : 'yes') : 'no'} label="A 1-manifold?" tone={report.manifold ? 'emerald' : 'rose'} />
        </div>
      </div>
      <DemoControls>
        <OptionGroup aria-label="Shape" options={[...SHAPES.map((s) => ({ value: s.id, label: s.label })), { value: 'draw', label: 'Draw your own' }]} value={shapeId} onValueChange={choose} />
        <LabeledSlider label="Size of your test circle" value={radius} displayValue={(radius / 100).toFixed(2)} min={2} max={60} onValueChange={setRadius} />
        {custom && (
          <div className="flex flex-wrap gap-2">
            <ToggleButton pressed={drawing} onPressedChange={setDrawing}>
              {drawing ? 'Drawing (turn off to test points)' : 'Testing points (turn on to draw)'}
            </ToggleButton>
            <ActionButton onClick={() => setDrawn((d) => d.slice(0, -1))} disabled={!drawn.length}>
              Undo stroke
            </ActionButton>
            <ActionButton onClick={() => { setDrawn([]); setProbe(null); }} disabled={!drawn.length}>
              Clear
            </ActionButton>
          </div>
        )}
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          The page tests every end of every stroke and every crossing, with a circle smaller than the distance to anything else nearby: rose marks a junction, amber an end.
          Between those places every point of a stroke has two arms, so nothing else can go wrong.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
