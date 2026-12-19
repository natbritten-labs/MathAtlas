'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { FONT, PixelSvg } from '@/components/CollatzConjecture/shared/chart';
import { useSinglePointerDrag } from '@/hooks/useSinglePointerDrag';
import { makeDataset, VIEW } from '@/lib/machine-learning/datasets';
import { PlaneView, Legend } from '../shared/PlaneView';
import { CLASS_HEX, INK } from '../shared/palette';

/**
 * Lifting the plane into 3D with the extra feature z = x² + y². In the lifted space a flat plane
 * z = c separates the classes; seen from above, that plane is the circle x² + y² = c.
 */

const DOMAIN = { x0: -VIEW, x1: VIEW, y0: -VIEW, y1: VIEW };
type V3 = [number, number, number];
type Kind = 'centred' | 'shifted';

function projector(yaw: number, pitch: number, scale: number, cx: number, cy: number) {
  const [c, s, cp, sp] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch)];
  return (v: V3): [number, number] => {
    const x1 = c * v[0] - s * v[1];
    const y1 = s * v[0] + c * v[1];
    return [cx + scale * x1, cy - scale * (cp * v[2] + sp * y1)];
  };
}

export function FeatureMapDemo() {
  const [kind, setKind] = useState<Kind>('centred');
  const [level, setLevel] = useState(2.6);
  const [yaw, setYaw] = useState(-0.6);
  const points = useMemo(() => {
    const shift = kind === 'shifted' ? 0.7 : 0;
    return makeDataset('rings', 90, 0.06, 4).map((p) => ({ ...p, x: Math.max(-1.98, Math.min(1.98, p.x + shift)), y: p.y }));
  }, [kind]);
  const lifted = points.map((p) => ({ ...p, z: p.x * p.x + p.y * p.y }));
  // Class 0 is the inner disc: predict 0 below the plane, 1 above.
  const correct = lifted.filter((p) => (p.z < level ? 0 : 1) === p.label).length;
  const bestLevel = useMemo(() => {
    let best = { c: 0, n: -1 };
    for (let c = 0; c <= 4; c += 0.02) {
      const n = lifted.filter((p) => (p.z < c ? 0 : 1) === p.label).length;
      if (n > best.n) best = { c, n };
    }
    return best;
  }, [lifted]);
  const drag = useSinglePointerDrag<{ x0: number; yaw0: number }, SVGSVGElement>({
    onStart: (e) => ({ x0: e.clientX, yaw0: yaw }),
    onMove: (e, s) => setYaw(Math.max(-Math.PI, Math.min(Math.PI, s.yaw0 + (e.clientX - s.x0) / 120))),
  });
  const zScale = 0.55;

  let callout: React.ReactNode;
  if (correct === points.length)
    callout = (
      <>
        All {points.length} points on the right side. In three dimensions the boundary is the flat plane z = {level.toFixed(2)}, a linear classifier; seen from above, the
        same plane cuts the bowl in the circle of radius {Math.sqrt(level).toFixed(2)}. A straight line in the new features is a curve in the old ones.
      </>
    );
  else if (kind === 'shifted')
    callout = (
      <>
        The best any level can do now is {bestLevel.n} of {points.length}. The feature x² + y² measures distance from the origin, and the ring is centred somewhere else. Adding x
        and y as features as well would fix it (a circle anywhere is a plane in the features x, y, x² + y²), and this is why kernels that build many features at once are useful.
      </>
    );
  else
    callout = (
      <>
        {correct} of {points.length} correct. Slide the level into the gap between the two layers of points: the inner class sits low in the bowl, the outer class high up.
      </>
    );

  return (
    <DemoFrame>
      <div className="grid gap-3 p-3 sm:grid-cols-2" style={{ background: INK.background }}>
        <div className="space-y-1">
          <div className="text-xs" style={{ color: INK.dim, fontSize: FONT.tick }}>
            The plane: the circle x² + y² = {level.toFixed(2)}
          </div>
          <PlaneView domain={DOMAIN} label="Points in the plane and the circle where the lifting plane cuts" points={points.map((p) => ({ x: p.x, y: p.y, fill: CLASS_HEX[p.label], r: 3.5 }))} maxSize={320}>
            {({ sx, sy }) => <circle cx={sx(0)} cy={sy(0)} r={sx(Math.sqrt(level)) - sx(0)} fill="rgba(52,211,153,0.08)" stroke={INK.model} strokeWidth={2} />}
          </PlaneView>
        </div>
        <div className="space-y-1">
          <div className="text-xs" style={{ color: INK.dim, fontSize: FONT.tick }}>
            Lifted: z = x² + y², and the plane z = {level.toFixed(2)} (drag to turn)
          </div>
          <PixelSvg height={(w) => Math.min(320, w)} label="Points lifted onto the bowl z = x squared plus y squared, cut by a horizontal plane">
            {(w, h) => {
              const P = projector(yaw, 0.32, Math.min(w, h) / 6.2, w / 2, h * 0.78);
              const grid: React.ReactNode[] = [];
              for (let r = 0.5; r <= 2.01; r += 0.5) {
                const ring = Array.from({ length: 49 }, (_, i) => {
                  const t = (i / 48) * 2 * Math.PI;
                  return P([r * Math.cos(t), r * Math.sin(t), r * r * zScale]);
                });
                grid.push(<polyline key={`r${r}`} points={ring.map((q) => q.join(',')).join(' ')} fill="none" stroke={INK.grid} />);
              }
              const plane = ([[-2, -2], [2, -2], [2, 2], [-2, 2]] as const).map(([x, y]) => P([x, y, level * zScale]));
              const cut = Array.from({ length: 49 }, (_, i) => {
                const t = (i / 48) * 2 * Math.PI;
                const r = Math.sqrt(level);
                return P([r * Math.cos(t), r * Math.sin(t), level * zScale]);
              });
              const sorted = [...lifted].sort((a, b) => {
                // Draw far points first so near ones sit on top.
                const da = Math.sin(yaw) * a.x + Math.cos(yaw) * a.y;
                const db = Math.sin(yaw) * b.x + Math.cos(yaw) * b.y;
                return db - da;
              });
              return (
                <svg width={w} height={h} style={{ touchAction: 'pinch-zoom', cursor: 'grab' }} {...drag}>
                  <rect width={w} height={h} fill="transparent" />
                  {grid}
                  <polygon points={plane.map((q) => q.join(',')).join(' ')} fill="rgba(52,211,153,0.14)" stroke={INK.modelDim} />
                  <polyline points={cut.map((q) => q.join(',')).join(' ')} fill="none" stroke={INK.model} strokeWidth={2} />
                  {sorted.map((p, i) => {
                    const [a, b] = P([p.x, p.y, p.z * zScale]);
                    return <circle key={i} cx={a} cy={b} r={3.2} fill={CLASS_HEX[p.label]} stroke="rgba(10,10,26,0.9)" />;
                  })}
                </svg>
              );
            }}
          </PixelSvg>
        </div>
        <div className="sm:col-span-2">
          <Legend
            items={[
              { colour: CLASS_HEX[0], label: 'inner class' },
              { colour: CLASS_HEX[1], label: 'outer class' },
              { colour: INK.model, label: 'separating plane, and its trace in the plane', line: true },
            ]}
          />
        </div>
      </div>
      <DemoControls>
        <OptionGroup<Kind>
          aria-label="Data"
          value={kind}
          onValueChange={setKind}
          options={[
            { value: 'centred', label: 'Ring around the origin' },
            { value: 'shifted', label: 'Ring off-centre' },
          ]}
        />
        <LabeledSlider label="Plane height c" value={level} displayValue={level.toFixed(2)} min={0.05} max={4} step={0.05} onValueChange={setLevel} />
        <LabeledSlider label="Turn the 3D view" value={yaw} displayValue={`${Math.round((yaw * 180) / Math.PI)}°`} min={-Math.PI} max={Math.PI} step={0.05} onValueChange={setYaw} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={`${correct}/${points.length}`} label="classified correctly" />
          <DemoStat value={`${bestLevel.n}/${points.length}`} label="best possible with this feature" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>The classifier predicts the outer class wherever x² + y² ≥ c. Vertical positions in the 3D view are drawn at 0.55 × z.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
