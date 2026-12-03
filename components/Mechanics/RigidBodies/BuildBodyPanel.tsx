'use client';

import React, { useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { arrowMesh, clearGroup, lineFromPoints, setArrow, textSprite, useThreeScene } from '@/components/Calculus/shared/three';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { type Vec3, dot3, length3, scale3, sub3, unit3, vec3 } from '@/lib/mechanics/vec';
import {
  type Mat3,
  type PointMass,
  angleBetween,
  applyTensor,
  bearingTorque,
  centreOfMass,
  inertiaTensor,
  momentAbout,
  principalAxes,
} from '@/lib/mechanics/rigid-body';
import { INK, disc, label, pointerPos, useCanvas } from '../shared/canvas';
import { DEG, Key, Legend, clamp, project, three, unproject } from './shared';

/**
 * Point masses placed in three flat views, and an axis chosen on a globe.
 * The body turns about a fixed axle at a steady rate, so nothing here needs
 * integrating: L = Iω and the bearing torque ω × L are exact.
 */

export interface BodyPreset {
  value: string;
  label: string;
  masses: PointMass[];
}

const TWO_PI = 2 * Math.PI;
/** Half-width of the region masses may be placed in, m. */
const REACH = 1;
const MAX_MASSES = 9;
const SNAP = 0.05;

/** The three flat views: which coordinate runs across, which up, and what they are called. */
const VIEWS: { name: string; across: 'x' | 'y' | 'z'; up: 'x' | 'y' | 'z' }[] = [
  { name: 'from above', across: 'x', up: 'y' },
  { name: 'from the front', across: 'x', up: 'z' },
  { name: 'from the side', across: 'y', up: 'z' },
];

interface Cell {
  cx: number;
  cy: number;
  /** Pixels per metre in a view, or the radius of the globe. */
  k: number;
}

/** The four cells of the layout canvas: three views, then the globe. */
function cells(width: number, height: number): Cell[] {
  const w = width / 2;
  const h = height / 2;
  const k = Math.max(10, Math.min(w, h) / 2 - 22);
  return [0, 1, 2, 3].map((i) => ({ cx: w * ((i % 2) + 0.5), cy: h * (Math.floor(i / 2) + 0.5) + 6, k: i === 3 ? k : k / REACH }));
}

const near = (v: Vec3): Vec3 => (project(v).depth < 0 ? scale3(v, -1) : v);
const snap = (v: number) => Number((Math.round(clamp(v, -REACH, REACH) / SNAP) * SNAP).toFixed(2));

/** Colour for the angle between ω and L: emerald where they agree, rose where they differ most. */
function misalignColour(t: number, shade: number): [number, number, number] {
  const a = [52, 211, 153];
  const b = [225, 85, 110];
  const s = clamp(t, 0, 1);
  return [0, 1, 2].map((i) => (a[i] + (b[i] - a[i]) * s) * shade) as [number, number, number];
}

function MatrixTable({ title, m, diagonal = false }: { title: string; m: Mat3; diagonal?: boolean }) {
  return (
    <div className="relative overflow-x-auto">
      <div className="mb-1 text-xs text-muted-foreground">{title}</div>
      <table className="border-l-2 border-r-2 border-muted-foreground/50 font-mono text-xs tabular-nums">
        <tbody>
          {m.map((row, i) => (
            <tr key={i}>
              {row.map((v, j) => (
                <td key={j} className={`px-2 py-0.5 text-right ${i === j ? 'text-foreground' : 'text-muted-foreground'}`}>
                  {diagonal && i !== j ? '0' : fixed(v, 4)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function BuildBodyPanel({
  masses,
  onMasses,
  presets,
}: {
  masses: PointMass[];
  onMasses: (masses: PointMass[]) => void;
  presets: BodyPreset[];
}) {
  const [axis, setAxis] = useState<Vec3>(() => unit3(vec3(0.25, 0.45, 0.86)));
  const [selected, setSelected] = useState(0);
  const [turns, setTurns] = useState(0.3);
  const [spinning, setSpinning] = useState(true);
  const [showEllipsoid, setShowEllipsoid] = useState(true);
  const [showAxes, setShowAxes] = useState(true);
  const dragging = useRef<{ cell: number; index: number } | null>(null);

  const chosen = Math.min(selected, masses.length - 1);
  const tensor = useMemo(() => inertiaTensor(masses), [masses]);
  const com = useMemo(() => centreOfMass(masses), [masses]);
  const principal = useMemo(() => principalAxes(tensor), [tensor]);
  const { moments, axes } = principal;
  const omegaSize = turns * TWO_PI;
  const omega = scale3(axis, omegaSize);
  const L = applyTensor(tensor, omega);
  const torque = bearingTorque(tensor, omega);
  const angle = angleBetween(omega, L);
  const largest = Math.max(1e-6, moments[2]);
  const aligned = axes.findIndex((e) => Math.abs(dot3(e, axis)) > 1 - 1e-9);
  const balanced = angle < 0.05 * DEG;

  // ---- 3D --------------------------------------------------------------
  const view = useRef({ masses, com, axis, L, torque, omegaSize, principal, largest, spinning, showEllipsoid, showAxes });
  view.current = { masses, com, axis, L, torque, omegaSize, principal, largest, spinning, showEllipsoid, showAxes };
  const sceneRef = useThreeScene(
    { height: 420, cameraPosition: [3.9, 3.5, 2.35], target: [0, 0, 0], minDistance: 2.5, maxDistance: 12, fov: 36 },
    ({ scene }) => {
      const body = new THREE.Group();
      scene.add(body);
      const massGroup = new THREE.Group();
      const axisGroup = new THREE.Group();
      body.add(massGroup, axisGroup);
      const ellipsoid = new THREE.Mesh(
        new THREE.SphereGeometry(1, 40, 28),
        new THREE.MeshPhongMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.16, depthWrite: false }),
      );
      const wires = new THREE.Mesh(
        new THREE.SphereGeometry(1, 18, 12),
        new THREE.MeshBasicMaterial({ color: 0xcbd5e1, wireframe: true, transparent: true, opacity: 0.12 }),
      );
      ellipsoid.add(wires);
      body.add(ellipsoid);
      const LArrow = arrowMesh(INK.momentum, 0.03);
      const tauArrow = arrowMesh(INK.force, 0.026);
      const LTag = textSprite('L', { color: INK.momentum, size: 0.22 });
      const tauTag = textSprite('τ', { color: INK.force, size: 0.22 });
      body.add(LArrow, tauArrow, LTag, tauTag);
      const omegaArrow = arrowMesh(INK.acceleration, 0.028);
      const omegaTag = textSprite('ω', { color: INK.acceleration, size: 0.22 });
      const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 3.4, 10), new THREE.MeshPhongMaterial({ color: 0x94a3b8 }));
      scene.add(omegaArrow, omegaTag, axle);
      const bearings = [-1, 1].map(() => {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.025, 10, 24), new THREE.MeshPhongMaterial({ color: 0x64748b }));
        scene.add(ring);
        return ring;
      });
      const origin = new THREE.Vector3();
      const Y = new THREE.Vector3(0, 1, 0);
      const Z = new THREE.Vector3(0, 0, 1);
      const basis = new THREE.Matrix4();
      let built: PointMass[] | null = null;
      let turned = 0;
      return (_time, dt) => {
        const v = view.current;
        if (built !== v.masses) {
          built = v.masses;
          clearGroup(massGroup);
          clearGroup(axisGroup);
          for (const p of v.masses) {
            const at = sub3(p.r, v.com);
            const ball = new THREE.Mesh(
              new THREE.SphereGeometry(0.085 * Math.cbrt(p.m), 24, 16),
              new THREE.MeshPhongMaterial({ color: 0xfb923c, shininess: 60 }),
            );
            ball.position.copy(three(at));
            massGroup.add(ball);
            massGroup.add(lineFromPoints([[0, 0, 0], [at.x, at.y, at.z]], 0x94a3b8, 0.8));
          }
          v.principal.axes.forEach((e, i) => {
            const end = scale3(e, 1.35);
            axisGroup.add(lineFromPoints([[-end.x, -end.y, -end.z], [end.x, end.y, end.z]], INK.exact, 0.9));
            for (const side of [-1, 1]) {
              const tag = textSprite(String(i + 1), { color: INK.exact, size: 0.17, font: '60px ui-sans-serif, system-ui, sans-serif' });
              tag.position.copy(three(e, 1.45 * side));
              axisGroup.add(tag);
            }
          });
          const [e1, e2, e3] = v.principal.axes;
          basis.makeBasis(three(e1), three(e2), three(e3));
          ellipsoid.quaternion.setFromRotationMatrix(basis);
          // Semi-axes 1/√I, scaled so that the greatest moment's is 0.55 long and none is longer than 1.3.
          const semi = v.principal.moments.map((m) => Math.min(1.3, 0.55 * Math.sqrt(v.largest / Math.max(1e-9, m))));
          ellipsoid.scale.set(semi[0], semi[1], semi[2]);
        }
        ellipsoid.visible = v.showEllipsoid;
        axisGroup.visible = v.showAxes;
        if (v.spinning) turned = (turned + v.omegaSize * dt) % TWO_PI;
        const n = three(v.axis);
        body.quaternion.setFromAxisAngle(n, turned);
        axle.quaternion.setFromUnitVectors(Y, n);
        bearings.forEach((ring, i) => {
          ring.position.copy(n).multiplyScalar(i ? 1.6 : -1.6);
          ring.quaternion.setFromUnitVectors(Z, n);
        });
        const omegaTip = n.clone().multiplyScalar(1.3);
        setArrow(omegaArrow, origin, omegaTip);
        omegaTag.position.copy(omegaTip).add(new THREE.Vector3(0.1, 0, 0.12));
        const k = 1.3 / (v.largest * v.omegaSize);
        const LTip = three(v.L, k);
        setArrow(LArrow, origin, LTip);
        LTag.visible = LArrow.visible;
        LTag.position.copy(LTip).multiplyScalar(1.08).add(new THREE.Vector3(0, 0, -0.1));
        const push = three(v.torque, (2 * 1.3) / (v.largest * v.omegaSize * v.omegaSize));
        setArrow(tauArrow, LTip, push);
        tauTag.visible = tauArrow.visible && push.length() > 0.08;
        tauTag.position.copy(LTip).add(push).add(new THREE.Vector3(0, 0, 0.12));
      };
    },
  );

  // ---- layout canvas ---------------------------------------------------
  /** Pixels of the near hemisphere, coloured by how far L is from ω; rebuilt only when the body changes. */
  const globe = useMemo(() => {
    const n = 96;
    const angles = new Float32Array(n * n);
    let most = 0;
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const x = (2 * (i + 0.5)) / n - 1;
        const y = 1 - (2 * (j + 0.5)) / n;
        if (x * x + y * y > 1) {
          angles[j * n + i] = -1;
          continue;
        }
        const u = unproject(x, y);
        const a = angleBetween(u, applyTensor(tensor, u));
        angles[j * n + i] = a;
        most = Math.max(most, a);
      }
    return { n, angles, most };
  }, [tensor]);

  const layoutRef = useCanvas(
    (ctx, width, height) => {
      const layout = cells(width, height);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
      ctx.beginPath();
      ctx.moveTo(width / 2, 0);
      ctx.lineTo(width / 2, height);
      ctx.moveTo(0, height / 2);
      ctx.lineTo(width, height / 2);
      ctx.stroke();

      VIEWS.forEach((v, c) => {
        const { cx, cy, k } = layout[c];
        ctx.fillStyle = INK.panel;
        ctx.fillRect(cx - k * REACH, cy - k * REACH, 2 * k * REACH, 2 * k * REACH);
        ctx.strokeStyle = INK.grid;
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let g = -REACH; g <= REACH + 1e-9; g += 0.5) {
          ctx.moveTo(cx + g * k, cy - k * REACH);
          ctx.lineTo(cx + g * k, cy + k * REACH);
          ctx.moveTo(cx - k * REACH, cy - g * k);
          ctx.lineTo(cx + k * REACH, cy - g * k);
        }
        ctx.stroke();
        label(ctx, v.name, cx - k * REACH, cy - k * REACH - 9, INK.dim);
        label(ctx, v.across, cx + k * REACH - 2, cy + 9, INK.muted, 'right');
        label(ctx, v.up, cx + 5, cy - k * REACH + 8, INK.muted);
        const at = (p: Vec3): [number, number] => [cx + p[v.across] * k, cy - p[v.up] * k];
        // The axle through the centre of mass.
        const [gx, gy] = at(com);
        ctx.save();
        ctx.beginPath();
        ctx.rect(cx - k * REACH, cy - k * REACH, 2 * k * REACH, 2 * k * REACH);
        ctx.clip();
        ctx.strokeStyle = INK.acceleration;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(gx - axis[v.across] * k * 3, gy + axis[v.up] * k * 3);
        ctx.lineTo(gx + axis[v.across] * k * 3, gy - axis[v.up] * k * 3);
        ctx.stroke();
        ctx.restore();
        masses.forEach((p, i) => {
          const [x, y] = at(p.r);
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.5)';
          ctx.beginPath();
          ctx.moveTo(gx, gy);
          ctx.lineTo(x, y);
          ctx.stroke();
          disc(ctx, x, y, 5 * Math.cbrt(p.m) + 1, INK.body);
          if (i === chosen) {
            ctx.strokeStyle = INK.text;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(x, y, 5 * Math.cbrt(p.m) + 4, 0, TWO_PI);
            ctx.stroke();
            ctx.lineWidth = 1;
          }
        });
        ctx.strokeStyle = INK.text;
        ctx.beginPath();
        ctx.moveTo(gx - 4, gy);
        ctx.lineTo(gx + 4, gy);
        ctx.moveTo(gx, gy - 4);
        ctx.lineTo(gx, gy + 4);
        ctx.stroke();
      });

      const { cx, cy, k } = layout[3];
      label(ctx, 'direction of the axle', cx - k, cy - k - 9, INK.dim);
      const tile = document.createElement('canvas');
      tile.width = globe.n;
      tile.height = globe.n;
      const tctx = tile.getContext('2d');
      if (tctx) {
        const image = tctx.createImageData(globe.n, globe.n);
        for (let i = 0; i < globe.angles.length; i++) {
          if (globe.angles[i] < 0) continue;
          const t = globe.most > 1e-9 ? globe.angles[i] / globe.most : 0;
          const [r, g, b] = misalignColour(t, 0.75);
          image.data[4 * i] = r;
          image.data[4 * i + 1] = g;
          image.data[4 * i + 2] = b;
          image.data[4 * i + 3] = 255;
        }
        tctx.putImageData(image, 0, 0);
        ctx.drawImage(tile, cx - k, cy - k, 2 * k, 2 * k);
      }
      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(cx, cy, k, 0, TWO_PI);
      ctx.stroke();
      axes.forEach((e, i) => {
        const p = project(near(e));
        disc(ctx, cx + p.right * k, cy - p.up * k, 5, INK.exact);
        label(ctx, String(i + 1), cx + p.right * k + 8, cy - p.up * k - 8, INK.exact);
      });
      const a = project(near(axis));
      disc(ctx, cx + a.right * k, cy - a.up * k, 7, INK.acceleration);
      label(ctx, 'ω', cx + a.right * k - 10, cy - a.up * k + 12, INK.text, 'right');
    },
    [masses, com, axis, globe, axes, chosen],
  );

  const onDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [x, y] = pointerPos(e);
    const layout = cells(e.currentTarget.clientWidth, e.currentTarget.clientHeight);
    const cell = (x > e.currentTarget.clientWidth / 2 ? 1 : 0) + (y > e.currentTarget.clientHeight / 2 ? 2 : 0);
    if (cell === 3) {
      dragging.current = { cell, index: -1 };
    } else {
      const v = VIEWS[cell];
      const { cx, cy, k } = layout[cell];
      let best = -1;
      let bestDistance = 30;
      masses.forEach((p, i) => {
        // Of masses hidden behind one another, keep the one already selected.
        const d = Math.hypot(cx + p.r[v.across] * k - x, cy - p.r[v.up] * k - y) - (i === chosen ? 1 : 0);
        if (d < bestDistance) {
          best = i;
          bestDistance = d;
        }
      });
      if (best < 0) return;
      setSelected(best);
      dragging.current = { cell, index: best };
    }
    e.currentTarget.setPointerCapture(e.pointerId);
    if (cell === 3) onMove(e);
  };

  const onMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const drag = dragging.current;
    if (!drag) return;
    const [x, y] = pointerPos(e);
    const { cx, cy, k } = cells(e.currentTarget.clientWidth, e.currentTarget.clientHeight)[drag.cell];
    if (drag.cell === 3) {
      setAxis(unit3(unproject((x - cx) / k, (cy - y) / k)));
      return;
    }
    const v = VIEWS[drag.cell];
    onMasses(
      masses.map((p, i) =>
        i === drag.index ? { ...p, r: { ...p.r, [v.across]: snap((x - cx) / k), [v.up]: snap((cy - y) / k) } } : p,
      ),
    );
  };

  const onUp = () => {
    dragging.current = null;
  };

  const addMass = () => {
    onMasses([...masses, { m: 1, r: vec3(0.4, 0.4, 0.4) }]);
    setSelected(masses.length);
  };

  const preset = presets.find((p) => p.masses === masses)?.value ?? '';
  const diagonal: Mat3 = [
    [moments[0], 0, 0],
    [0, moments[1], 0],
    [0, 0, moments[2]],
  ];

  return (
    <>
      <div className="grid sm:grid-cols-2" style={{ background: INK.background }}>
        <div
          ref={sceneRef}
          className="h-[420px] w-full overflow-hidden"
          role="img"
          aria-label={`A body of ${masses.length} point masses turning on a fixed axle, with arrows for its angular velocity and angular momentum, ${fixed(angle / DEG, 1)} degrees apart. Drag to look round`}
        />
        <canvas
          ref={layoutRef}
          className="h-[420px] w-full touch-none border-t border-white/10 sm:border-l sm:border-t-0"
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          role="img"
          aria-label="Three flat views of the body in which the masses can be dragged, and a globe on which the direction of the axle can be dragged"
        />
      </div>
      <DemoControls>
        <OptionGroup
          options={presets}
          value={preset}
          onValueChange={(v) => {
            onMasses(presets.find((p) => p.value === v)!.masses);
            setSelected(0);
          }}
          aria-label="Body to start from"
        />
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Point the axle along principal axis</span>
          {axes.map((e, i) => (
            <ActionButton key={i} tone="teal" primary={aligned === i} onClick={() => setAxis(near(e))}>
              {i + 1}
            </ActionButton>
          ))}
          <ToggleButton pressed={spinning} onPressedChange={setSpinning}>
            Turn it
          </ToggleButton>
          <ToggleButton pressed={showAxes} onPressedChange={setShowAxes} tone="teal">
            Principal axes
          </ToggleButton>
          <ToggleButton pressed={showEllipsoid} onPressedChange={setShowEllipsoid}>
            Inertia ellipsoid
          </ToggleButton>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider
            label="Rate of turning"
            value={turns}
            displayValue={`${fixed(turns, 2)} turns per second`}
            min={0.05}
            max={2}
            step={0.05}
            tone="violet"
            onValueChange={setTurns}
          />
          <LabeledSlider
            label="Mass of the selected ball"
            value={masses[chosen].m}
            displayValue={`${fixed(masses[chosen].m, 1)} kg`}
            min={0.1}
            max={4}
            step={0.1}
            onValueChange={(m) => onMasses(masses.map((p, i) => (i === chosen ? { ...p, m } : p)))}
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={addMass} disabled={masses.length >= MAX_MASSES}>
            Add a ball
          </ActionButton>
          <ActionButton
            onClick={() => {
              onMasses(masses.filter((_, i) => i !== chosen));
              setSelected(0);
            }}
            disabled={masses.length <= 2}
          >
            Remove the selected ball
          </ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fixed(momentAbout(tensor, axis), 4)} kg·m²`} label="moment of inertia about this axle" />
          <DemoStat value={`${fixed(angle / DEG, 2)}°`} label="angle between ω and L" tone={balanced ? 'emerald' : 'fuchsia'} />
          <DemoStat value={`${fixed(length3(L), 4)} kg·m²/s`} label="angular momentum |L|" tone="fuchsia" />
          <DemoStat value={`${fixed(length3(torque), 4)} N·m`} label="torque the bearings must supply" alarming={!balanced} tone="emerald" />
        </div>
        <div className="flex flex-wrap gap-x-8 gap-y-3">
          <MatrixTable title="inertia tensor along x, y, z (kg·m²)" m={tensor} />
          <MatrixTable title="along the principal axes 1, 2, 3 (kg·m²)" m={diagonal} diagonal />
        </div>
        <DemoCallout tone={balanced ? 'emerald' : undefined}>
          {balanced ? (
            <>
              L and ω line up, so L stays put as the body turns and the bearings have nothing to do. The body is balanced for this
              axle. {aligned >= 0 ? `This is principal axis ${aligned + 1}.` : 'Some directions besides the three marked ones work too when two moments are equal.'}
            </>
          ) : (
            <>
              L is {fixed(angle / DEG, 1)}° away from ω, and it is carried round with the body like a spoke. Something has to keep
              changing its direction, and that is the bearings: they push back and forth with {fixed(length3(torque), 2)} N·m that
              turns with the body, which is felt as shaking. A car wheel is balanced by adding small weights until this torque is
              gone. Drag ω towards a teal dot on the globe, where the colour turns green.
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.acceleration}>angular velocity ω, along the axle</Key>
          <Key colour={INK.momentum}>angular momentum L</Key>
          <Key colour={INK.force}>bearing torque τ = ω × L</Key>
          <Key colour={INK.exact}>principal axes, 1 least moment to 3 greatest</Key>
        </Legend>
        <DemoNote>
          Balls are point masses on rods of no mass, in a space 2 m across, and everything is worked out about the centre of mass
          (the small cross), through which the axle passes. Drag a ball in any flat view; it moves on a {SNAP * 100} cm grid. The
          surface of the inertia ellipsoid is at a distance from the centre proportional to 1/√I, so it is long in the directions
          that are easy to spin about; its axes are cut off at a fixed length where a moment nearly vanishes. The globe is green where L follows ω and red where they differ most. Arrows are scaled to fit.
        </DemoNote>
      </DemoControls>
    </>
  );
}
