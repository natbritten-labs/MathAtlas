'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
} from '@/components/shared/DemoControls';
import { clearGroup, lineFromPoints, textSprite, useThreeScene } from '@/components/Calculus/shared/three';
import { ramp } from '@/components/Calculus/shared/plot';
import { hornSurfaceTable, hornVolume } from '@/lib/calculus/improper';

/**
 * Gabriel’s horn: y = 1/x for x ≥ 1 spun about its axis, here standing mouth
 * up so that paint poured in settles at the tip. Truncated at x = L, it
 * holds π(1 − 1/L) < π of paint, yet its surface area is more than 2π ln L,
 * which grows without bound. Fill it, or paint it, and compare.
 */

const HEIGHT = 440;
const RINGS = 180;
const SEGMENTS = 72;
const PAINT = 0xfb923c;
const BACKGROUND = new THREE.Color(0x0a0a1a);

type Mode = 'fill' | 'paint';

/** The horn surface r = scale/x, z = −(x − 1), on log-spaced rings from x = 1 to L. */
function hornGeometry(L: number, scale: number, colored: boolean): THREE.BufferGeometry {
  const positions = new Float32Array((RINGS + 1) * (SEGMENTS + 1) * 3);
  const colors = colored ? new Float32Array((RINGS + 1) * (SEGMENTS + 1) * 3) : null;
  const c = new THREE.Color();
  for (let i = 0; i <= RINGS; i++) {
    const t = i / RINGS;
    const x = L ** t;
    const r = scale / x;
    const z = -(x - 1);
    if (colors) {
      const [cr, cg, cb] = ramp(0.62 - 0.32 * t);
      c.setRGB(cr / 255, cg / 255, cb / 255);
      // the far end fades into the dark
      const u = Math.max(0, (t - 0.5) / 0.5);
      c.lerp(BACKGROUND, 0.9 * u * u * (3 - 2 * u));
    }
    for (let j = 0; j <= SEGMENTS; j++) {
      const th = (2 * Math.PI * j) / SEGMENTS;
      const k = (i * (SEGMENTS + 1) + j) * 3;
      positions[k] = r * Math.cos(th);
      positions[k + 1] = r * Math.sin(th);
      positions[k + 2] = z;
      if (colors) {
        colors[k] = c.r;
        colors[k + 1] = c.g;
        colors[k + 2] = c.b;
      }
    }
  }
  const index: number[] = [];
  for (let i = 0; i < RINGS; i++)
    for (let j = 0; j < SEGMENTS; j++) {
      const a = i * (SEGMENTS + 1) + j;
      const b = a + 1;
      const d = a + SEGMENTS + 1;
      const e = d + 1;
      index.push(a, d, b, b, d, e);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  if (colors) g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

function circle(r: number, z: number): [number, number, number][] {
  return Array.from({ length: 97 }, (_, i) => {
    const th = (2 * Math.PI * i) / 96;
    return [r * Math.cos(th), r * Math.sin(th), z];
  });
}

export function GabrielsHorn() {
  const [logL, setLogL] = useState(Math.log10(20));
  const [mode, setMode] = useState<Mode>('fill');
  const [progress, setProgress] = useState(0.7);
  const [playing, setPlaying] = useState(false);
  const L = 10 ** logL;
  const table = useMemo(() => hornSurfaceTable(L, 240), [L]);
  const surface = table.area[table.area.length - 1];
  const volume = hornVolume(L);

  const stateRef = useRef({ L, mode, progress, table });
  stateRef.current = { L, mode, progress, table };
  const rebuildRef = useRef<((L: number) => void) | null>(null);

  const containerRef = useThreeScene(
    { height: HEIGHT, cameraPosition: [6.4, -6.4, 1.6], target: [0, 0, -2.4], maxDistance: 120 },
    ({ scene }) => {
      const group = new THREE.Group();
      scene.add(group);
      const liquidPlane = new THREE.Plane(new THREE.Vector3(0, 0, -1), 0);
      const skinPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
      let liquid: THREE.Mesh | null = null;
      let skin: THREE.Mesh | null = null;
      const disk = new THREE.Mesh(
        new THREE.CircleGeometry(1, 72),
        new THREE.MeshPhongMaterial({ color: 0xfdba74, side: THREE.DoubleSide, shininess: 90 })
      );
      scene.add(disk);

      const build = (len: number) => {
        clearGroup(group);
        group.add(
          new THREE.Mesh(
            hornGeometry(len, 1, true),
            new THREE.MeshPhongMaterial({
              vertexColors: true, side: THREE.DoubleSide, transparent: true, opacity: 0.4, depthWrite: false, shininess: 70,
            })
          )
        );
        liquid = new THREE.Mesh(
          hornGeometry(len, 0.985, false),
          new THREE.MeshPhongMaterial({ color: PAINT, side: THREE.DoubleSide, clippingPlanes: [liquidPlane], shininess: 90 })
        );
        skin = new THREE.Mesh(
          hornGeometry(len, 1.018, false),
          new THREE.MeshPhongMaterial({ color: PAINT, side: THREE.DoubleSide, clippingPlanes: [skinPlane], shininess: 40 })
        );
        group.add(liquid, skin);
        group.add(lineFromPoints(circle(1, 0), 0xe2e8f0, 0.9));
        group.add(lineFromPoints([[0, 0, 0.6], [0, 0, -Math.min(len - 1, 60)]], 0x64748b, 0.5));
        for (const x of [1, 2, 5, 10, 20, 50, 100]) {
          if (x > len) break;
          if (x > 1) group.add(lineFromPoints(circle(1 / x, -(x - 1)), 0xcbd5e1, 0.45));
          const label = textSprite(`x = ${x}`, { size: 0.32, color: '#cbd5e1' });
          label.position.set(1 / x + 0.75, 0, -(x - 1));
          group.add(label);
        }
      };
      rebuildRef.current = build;
      build(stateRef.current.L);

      return () => {
        const { L: len, mode: m, progress: t, table: tab } = stateRef.current;
        if (!liquid || !skin) return;
        if (m === 'fill') {
          // volume π(1/x − 1/L) has been poured in, so the level is at x
          const x = 1 / (1 / len + t * (1 - 1 / len));
          const level = -(x - 1);
          liquidPlane.constant = level;
          liquid.visible = t > 0.0005;
          skin.visible = false;
          disk.visible = t > 0.0005;
          disk.position.set(0, 0, level);
          disk.scale.setScalar(0.985 / x);
        } else {
          const target = t * tab.area[tab.area.length - 1];
          let i = 1;
          while (i < tab.area.length - 1 && tab.area[i] < target) i++;
          const a0 = tab.area[i - 1];
          const a1 = tab.area[i];
          const u = a1 > a0 ? (target - a0) / (a1 - a0) : 0;
          const x = tab.x[i - 1] * (tab.x[i] / tab.x[i - 1]) ** u;
          skinPlane.constant = x - 1; // keep z ≥ −(x − 1)
          skin.visible = t > 0.0005;
          liquid.visible = false;
          disk.visible = false;
        }
      };
    }
  );

  useEffect(() => {
    rebuildRef.current?.(L);
  }, [L]);

  useEffect(() => {
    if (!playing) return;
    let id = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
      last = now;
      setProgress((p) => {
        const next = Math.min(1, p + dt / 5);
        if (next >= 1) setPlaying(false);
        return next;
      });
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [playing]);

  const poured = volume * progress;
  const painted = surface * progress;

  return (
    <DemoFrame>
      <div
        ref={containerRef}
        role="img"
        aria-label={`Gabriel’s horn truncated at x = ${L.toFixed(0)}, standing mouth up, ${mode === 'fill' ? 'being filled with paint' : 'having its outside painted'}`}
        className="w-full"
        style={{ height: HEIGHT }}
      />
      <DemoControls>
        <OptionGroup<Mode>
          aria-label="What to do with the paint"
          value={mode}
          onValueChange={(m) => {
            setMode(m);
            setProgress(0);
            setPlaying(true);
          }}
          options={[
            { value: 'fill', label: 'Fill it with paint' },
            { value: 'paint', label: 'Paint the surface' },
          ]}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={volume.toFixed(4)} label="volume π(1 − 1/L), always below π" />
          <DemoStat value={surface.toFixed(3)} label="surface area 2π∫(1/x)√(1 + 1/x⁴) dx" />
          <DemoStat value={(2 * Math.PI * Math.log(L)).toFixed(3)} label="2π ln L, a lower bound for the area" />
          <DemoStat
            value={mode === 'fill' ? poured.toFixed(3) : painted.toFixed(3)}
            label={mode === 'fill' ? 'paint poured in (volume)' : 'area painted so far'}
          />
        </div>
        <DemoCallout>
          Out to x = {L < 10 ? L.toFixed(2) : Math.round(L)}, the horn holds {volume.toFixed(4)} units of paint, and no
          length will ever make it hold π = 3.1416. Its surface already measures {surface.toFixed(2)}, and that number
          has no ceiling: each tenfold increase in L adds about 2π ln 10 ≈ 14.5.
        </DemoCallout>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider
            label="Length L (log scale)"
            value={logL}
            min={0.2}
            max={Math.log10(200)}
            step={0.005}
            onValueChange={setLogL}
            displayValue={L < 10 ? L.toFixed(2) : Math.round(L)}
          />
          <LabeledSlider
            label={mode === 'fill' ? 'Fraction of the volume poured' : 'Fraction of the area painted'}
            value={progress}
            min={0}
            max={1}
            step={0.005}
            onValueChange={(v) => {
              setPlaying(false);
              setProgress(v);
            }}
            displayValue={`${Math.round(progress * 100)}%`}
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton
            primary
            onClick={() => {
              if (!playing && progress >= 1) setProgress(0);
              setPlaying((p) => !p);
            }}
          >
            {playing ? 'Pause' : mode === 'fill' ? 'Pour' : 'Paint'}
          </ActionButton>
        </div>
        <DemoNote>
          The horn stands mouth up with its axis vertical, drawn to true scale; drag to orbit and scroll to zoom out
          along it. The paint level rises at a constant rate of volume, which is why it hurries through the narrow
          tip; the painted band advances at a constant rate of area. Surface areas are computed numerically.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
