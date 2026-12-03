'use client';

import React, { useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
} from '@/components/shared/DemoControls';
import { INK, useAnimationFrame, useCanvas } from '@/components/Calculus/shared/plot';
import { clearGroup, surfaceGeometry, surfaceMaterial, textSprite, useThreeScene } from '@/components/Calculus/shared/three';
import { findLevelAngle, legGap, makeGround, restTable, type Ground } from '@/lib/calculus/tableTurning';

/**
 * The wobbly table. A square table on bumpy ground rests on three of its
 * feet; the fourth hangs in the air or would have to sink into the ground.
 * Turn the table by 90° and the roles swap, so the gap changes sign — and
 * by the intermediate value theorem some angle in between sets all four
 * feet on the ground.
 */

const HEIGHT = 440;
const R = 1.1;
const LEG = 0.85;
const SPAN = 2.6;
const DEG = Math.PI / 180;

const UP = new THREE.Vector3(0, 1, 0);

function placeCylinder(mesh: THREE.Mesh, from: THREE.Vector3, to: THREE.Vector3) {
  const dir = to.clone().sub(from);
  const len = dir.length();
  mesh.position.copy(from).addScaledVector(dir, 0.5);
  mesh.scale.set(1, Math.max(len, 1e-4), 1);
  if (len > 1e-9) mesh.quaternion.setFromUnitVectors(UP, dir.divideScalar(len));
}

export function WobblyTable() {
  const [seed, setSeed] = useState(6);
  const [theta, setTheta] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [search, setSearch] = useState<{ step: number; clock: number } | null>(null);
  const ground = useMemo<Ground>(() => makeGround(seed), [seed]);
  const thetaRef = useRef(theta);
  thetaRef.current = theta;
  const groundRef = useRef({ ground, seed });
  groundRef.current = { ground, seed };

  // g(θ) over half a turn, for the inset
  const samples = useMemo(() => Array.from({ length: 181 }, (_, i) => legGap(ground, i * DEG, R)), [ground]);
  const hunt = useMemo(() => findLevelAngle(ground, R, 24), [ground]);
  const g0 = samples[0];
  const g90 = samples[90];
  const gap = legGap(ground, theta, R);

  useAnimationFrame((dt) => {
    if (spinning) setTheta((t) => (t + dt * 12 * DEG) % Math.PI);
    if (search) {
      const clock = search.clock + dt;
      if (clock > 0.3) {
        const step = search.step + 1;
        if (step >= hunt.intervals.length) {
          setSearch(null);
          setTheta(hunt.root);
        } else {
          const [p, q] = hunt.intervals[step];
          setTheta((p + q) / 2);
          setSearch({ step, clock: 0 });
        }
      } else setSearch({ ...search, clock });
    }
  }, spinning || search !== null);

  const containerRef = useThreeScene(
    { height: HEIGHT, cameraPosition: [4.2, -4.8, 3.4], target: [0, 0, 0.35], minDistance: 3, maxDistance: 14 },
    ({ scene }) => {
      const groundGroup = new THREE.Group();
      scene.add(groundGroup);
      let builtSeed = -1;
      let builtTheta = NaN;

      const wood = new THREE.MeshStandardMaterial({ color: 0xc08a52, roughness: 0.65, metalness: 0.05 });
      const legMat = new THREE.MeshStandardMaterial({ color: 0xe7e5e4, roughness: 0.5 });
      const top = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), wood);
      scene.add(top);
      const legs = [0, 1, 2, 3].map((i) => {
        const m = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1, 14), i === 0 ? new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.5 }) : legMat);
        scene.add(m);
        return m;
      });
      const footBalls = [0, 1, 2, 3].map(() => {
        const m = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffffff }));
        scene.add(m);
        return m;
      });
      const gapLine = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1, 10), new THREE.MeshBasicMaterial({ color: 0xf43f5e }));
      scene.add(gapLine);
      const groundDot = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 12), new THREE.MeshBasicMaterial({ color: 0xf43f5e }));
      scene.add(groundDot);
      const label = textSprite('foot 0', { color: '#fde68a', size: 0.22, font: '56px ui-sans-serif, system-ui, sans-serif' });
      scene.add(label);

      const v = (p: [number, number, number]) => new THREE.Vector3(p[0], p[1], p[2]);

      return () => {
        const { ground: g, seed: s } = groundRef.current;
        if (s !== builtSeed) {
          clearGroup(groundGroup);
          const geom = surfaceGeometry(g, [-SPAN, SPAN], [-SPAN, SPAN], { n: 110, zRange: [-0.4, 0.4] });
          groundGroup.add(new THREE.Mesh(geom, surfaceMaterial()));
          const coarse = surfaceGeometry(g, [-SPAN, SPAN], [-SPAN, SPAN], { n: 26 });
          const wire = new THREE.LineSegments(
            new THREE.WireframeGeometry(coarse),
            new THREE.LineBasicMaterial({ color: 0x0a0a1a, transparent: true, opacity: 0.25 })
          );
          coarse.dispose();
          wire.position.z = 0.003;
          groundGroup.add(wire);
          builtSeed = s;
          builtTheta = NaN;
        }
        // only rebuild the table when the angle has changed
        if (thetaRef.current === builtTheta) return;
        builtTheta = thetaRef.current;
        const rest = restTable(g, thetaRef.current, R);
        const { a, b } = rest.plane;
        const n = new THREE.Vector3(-a, -b, 1).normalize();
        const feet = rest.feet.map(v);
        // foot 0 sits on the plane through the other three, not on the ground
        const foot0 = new THREE.Vector3(rest.feet[0][0], rest.feet[0][1], rest.footHeight);
        const footPts = [foot0, feet[1], feet[2], feet[3]];
        const tops = footPts.map((p) => p.clone().addScaledVector(n, LEG));
        footPts.forEach((p, i) => {
          placeCylinder(legs[i], p, tops[i]);
          footBalls[i].position.copy(p);
        });
        (footBalls[0].material as THREE.MeshBasicMaterial).color.set(rest.gap > 0 ? 0xfde68a : 0xf43f5e);
        // the table top: a slab through the tops of the legs
        const e1 = tops[1].clone().sub(tops[0]).normalize();
        const e2 = n.clone().cross(e1).normalize();
        const side = tops[1].distanceTo(tops[0]) + 0.35;
        const centre = tops.reduce((acc, p) => acc.add(p), new THREE.Vector3()).multiplyScalar(0.25).addScaledVector(n, 0.04);
        top.position.copy(centre);
        top.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(e1, e2, n));
        top.scale.set(side, side, 0.08);
        // the gap under foot 0
        const groundPt = feet[0];
        placeCylinder(gapLine, groundPt, foot0);
        (gapLine.material as THREE.MeshBasicMaterial).color.set(rest.gap > 0 ? 0xfde68a : 0xf43f5e);
        gapLine.visible = Math.abs(rest.gap) > 1e-3;
        groundDot.position.copy(groundPt);
        label.position.copy(tops[0]).addScaledVector(n, 0.3);
      };
    }
  );

  const inset = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = 'rgba(15, 15, 36, 0.9)';
      ctx.fillRect(0, 0, width, height);
      const padL = 30;
      const padR = 8;
      const padT = 16;
      const padB = 18;
      const gMax = Math.max(1e-6, ...samples.map(Math.abs)) * 1.15;
      const sx = (deg: number) => padL + (deg / 180) * (width - padL - padR);
      const sy = (g: number) => padT + ((gMax - g) / (2 * gMax)) * (height - padT - padB);
      // the first quarter turn, where the theorem is applied
      ctx.fillStyle = 'rgba(167, 139, 250, 0.10)';
      ctx.fillRect(sx(0), padT, sx(90) - sx(0), height - padT - padB);
      if (search) {
        const [p, q] = hunt.intervals[search.step];
        ctx.fillStyle = 'rgba(167, 139, 250, 0.35)';
        ctx.fillRect(sx(p / DEG), padT, Math.max(1, sx(q / DEG) - sx(p / DEG)), height - padT - padB);
      }
      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(padL, sy(0));
      ctx.lineTo(width - padR, sy(0));
      ctx.stroke();
      ctx.lineWidth = 2;
      for (let i = 1; i < samples.length; i++) {
        ctx.strokeStyle = samples[i] > 0 ? INK.highlight : INK.bad;
        ctx.beginPath();
        ctx.moveTo(sx(i - 1), sy(samples[i - 1]));
        ctx.lineTo(sx(i), sy(samples[i]));
        ctx.stroke();
      }
      ctx.fillStyle = INK.muted;
      ctx.font = '10px ui-sans-serif, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      for (const d of [0, 45, 90, 135, 180]) ctx.fillText(`${d}°`, sx(d), height - padB + 4);
      ctx.textAlign = 'left';
      ctx.fillStyle = INK.text;
      ctx.fillText('gap under foot 0, g(θ)', padL, 2);
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = INK.muted;
      ctx.fillText('0', padL - 4, sy(0));
      // playhead
      const deg = theta / DEG;
      ctx.strokeStyle = INK.white;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(sx(deg), padT);
      ctx.lineTo(sx(deg), height - padB);
      ctx.stroke();
      ctx.fillStyle = INK.white;
      ctx.beginPath();
      ctx.arc(sx(deg), sy(gap), 4, 0, 2 * Math.PI);
      ctx.fill();
    },
    [samples, theta, gap, search, hunt]
  );

  const level = Math.abs(gap) < 1e-4 * Math.max(1e-3, Math.abs(g0));

  return (
    <DemoFrame>
      <div className="relative">
        <div ref={containerRef} className="w-full" style={{ height: HEIGHT }} role="img" aria-label="A square table standing on bumpy ground; drag to orbit the view" />
        <canvas
          ref={inset.canvasRef}
          className="pointer-events-none absolute bottom-2 left-2 h-[110px] w-[200px] rounded-md border border-white/10 sm:h-[130px] sm:w-[270px]"
          role="img"
          aria-label="Graph of the gap under foot 0 against the turning angle, from 0 to 180 degrees"
        />
      </div>
      <DemoControls>
        <LabeledSlider
          label="Turn the table, θ"
          value={theta / DEG}
          displayValue={`${(theta / DEG).toFixed(2)}°`}
          min={0}
          max={180}
          step={0.05}
          onValueChange={(d) => {
            setSpinning(false);
            setSearch(null);
            setTheta(d * DEG);
          }}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={gap.toFixed(4).replace('-', '−')} label="gap g(θ) under foot 0" alarming={gap < 0} tone="amber" />
          <DemoStat value={g0.toFixed(4).replace('-', '−')} label="g(0°)" />
          <DemoStat value={g90.toFixed(4).replace('-', '−')} label="g(90°) = −g(0°)" />
          <DemoStat value={`${(hunt.root / DEG).toFixed(3)}°`} label="a level angle in [0°, 90°]" tone="violet" />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton
            primary
            onClick={() => {
              setSpinning(false);
              setTheta(hunt.intervals[0][0] / 2 + hunt.intervals[0][1] / 2);
              setSearch({ step: 0, clock: 0 });
            }}
          >
            Find the stable angle
          </ActionButton>
          <ActionButton
            onClick={() => {
              setSearch(null);
              setSpinning((s) => !s);
            }}
          >
            {spinning ? 'Stop turning' : 'Turn slowly'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              setSearch(null);
              setSeed((s) => s + 1);
            }}
          >
            New ground
          </ActionButton>
        </div>
        <DemoCallout>
          {level ? (
            <>All four feet are on the ground at θ = {(theta / DEG).toFixed(3)}°. The table is stable, though it may not be level.</>
          ) : (
            <>
              At θ = {(theta / DEG).toFixed(1)}° foot 0 {gap > 0 ? 'hangs' : 'would have to sink'} {Math.abs(gap).toFixed(3)}{' '}
              {gap > 0 ? 'above' : 'into'} the ground. At 0° the gap is {g0.toFixed(3).replace('-', '−')}; a quarter turn later
              it is exactly the opposite, {g90.toFixed(3).replace('-', '−')}. The gap changes continuously with θ, so by the
              intermediate value theorem it is zero somewhere in between{search ? ': bisection is closing in on it.' : '.'}
            </>
          )}
        </DemoCallout>
        <DemoNote>
          The model: feet at the corners of a square, turned by θ about the vertical axis through the centre, at fixed
          horizontal positions (a tilted real table shifts its feet sideways very slightly, which is ignored here). Feet 1,
          2 and 3 rest on the ground and fix a plane; foot 0 is on that plane, and g(θ) is its height above the ground.
          For a square, that plane meets foot 0’s corner at z₁ + z₃ − z₂, so g = z₁ + z₃ − z₂ − z₀, and a quarter turn
          relabels the feet and flips the sign. Yellow means foot 0 is in the air, red means it would be underground.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
