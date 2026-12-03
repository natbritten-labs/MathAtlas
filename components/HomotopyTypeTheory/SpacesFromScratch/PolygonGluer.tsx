'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { ActionButton, RangeInput, ToggleButton } from '@/components/shared/DemoControls';

/**
 * The fundamental polygon, folded. A square with oriented edges is glued
 * according to a chosen word, and the fold is scrubbable:
 *
 *   torus             p · q · p⁻¹ · q⁻¹   (both edge pairs glued with matching orientation)
 *   Klein bottle      p · q · p⁻¹ · q      (one pair glued with a flip)
 *   projective plane  p · q · p · q        (antipodal boundary identification)
 *
 * The projective plane cannot embed in three-space, so its target is the
 * cross-cap immersion — honest about the self-intersection rather than hiding it.
 */

const VIEW_H = 460;
const SEGS = 48;
const FOLD_MS = 2600;

type Preset = 'torus' | 'klein' | 'rp2';

interface PresetInfo {
  id: Preset;
  label: string;
  word: string;
  hit: string;
  note: string;
  embeds: boolean;
}

const PRESETS: PresetInfo[] = [
  {
    id: 'torus',
    label: 'Torus',
    word: 'p · q · p⁻¹ · q⁻¹',
    hit: 'T² :≡ { b ; p, q : b = b ; t : p · q = q · p }',
    note:
      'Both pairs of edges glue with matching orientation. All four corners become one point, the two edge pairs become the loops p and q, and the square’s interior is the 2-cell witnessing that they commute.',
    embeds: true,
  },
  {
    id: 'klein',
    label: 'Klein bottle',
    word: 'p · q · p⁻¹ · q',
    hit: 'K :≡ { b ; p, q : b = b ; t : p · q = q⁻¹ · p }',
    note:
      'One pair of edges is glued with a flip. The result is non-orientable, so any three-dimensional model has to pass through itself — the neck you see is an artifact of the immersion, not of the space.',
    embeds: false,
  },
  {
    id: 'rp2',
    label: 'Projective plane',
    word: 'p · q · p · q',
    hit: 'RP² :≡ { b ; p : b = b ; t : p · p = refl }',
    note:
      'Opposite boundary points are identified antipodally. The projective plane does not embed in three-space at all; what is drawn is the cross-cap immersion, which is the closest honest picture available.',
    embeds: false,
  },
];

/** Target position for parameters (u, v) ∈ [0,1]² under the chosen gluing. */
function target(preset: Preset, u: number, v: number, out: THREE.Vector3): THREE.Vector3 {
  const U = u * Math.PI * 2;
  const V = v * Math.PI * 2;

  if (preset === 'torus') {
    const R = 1.35;
    const r = 0.58;
    return out.set(
      (R + r * Math.cos(V)) * Math.cos(U),
      r * Math.sin(V),
      (R + r * Math.cos(V)) * Math.sin(U)
    );
  }

  if (preset === 'klein') {
    // Figure-8 immersion of the Klein bottle
    const R = 1.25;
    const r = 0.5;
    const half = U / 2;
    const rad = R + r * Math.cos(half) * Math.sin(V) - r * Math.sin(half) * Math.sin(2 * V);
    return out.set(
      rad * Math.cos(U),
      r * Math.sin(half) * Math.sin(V) + r * Math.cos(half) * Math.sin(2 * V),
      rad * Math.sin(U)
    );
  }

  // Cross-cap immersion of the projective plane
  const s = 0.78;
  return out.set(
    s * (1 + Math.cos(V)) * Math.cos(U),
    s * (1 + Math.cos(V)) * Math.sin(U),
    -s * 1.6 * Math.tanh(u * 2 * Math.PI - Math.PI) * Math.sin(V)
  );
}

/** Flat square position for (u, v). */
function flat(u: number, v: number, out: THREE.Vector3): THREE.Vector3 {
  return out.set((u - 0.5) * 3.1, (0.5 - v) * 3.1, 0);
}

function easeInOut(t: number): number {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

function disposeObject(obj: THREE.Object3D) {
  obj.traverse((child) => {
    const mesh = child as THREE.Mesh;
    mesh.geometry?.dispose();
    const mat = mesh.material as THREE.Material | THREE.Material[] | undefined;
    if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
    else mat?.dispose();
  });
}

export function PolygonGluer({ className = '' }: { className?: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    controls: OrbitControls;
    surface: THREE.Mesh;
    edgeGroup: THREE.Group;
    animationId: number;
  } | null>(null);
  const foldRef = useRef(0);
  const presetRef = useRef<Preset>('torus');
  const playRafRef = useRef(0);

  const [preset, setPreset] = useState<Preset>('torus');
  const [fold, setFold] = useState(0);
  const [playing, setPlaying] = useState(false);

  const info = PRESETS.find((p) => p.id === preset) ?? PRESETS[0];

  /** Rewrite vertex positions and the four edge curves for the current fold amount. */
  const rebuild = useCallback(() => {
    if (!sceneRef.current) return;
    const { surface, edgeGroup } = sceneRef.current;
    const t = easeInOut(foldRef.current);
    const p = presetRef.current;

    const pos = surface.geometry.getAttribute('position') as THREE.BufferAttribute;
    const a = new THREE.Vector3();
    const b = new THREE.Vector3();

    for (let j = 0; j <= SEGS; j++) {
      for (let i = 0; i <= SEGS; i++) {
        const u = i / SEGS;
        const v = j / SEGS;
        flat(u, v, a);
        target(p, u, v, b);
        const idx = j * (SEGS + 1) + i;
        pos.setXYZ(idx, a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, a.z + (b.z - a.z) * t);
      }
    }
    pos.needsUpdate = true;
    surface.geometry.computeVertexNormals();
    surface.geometry.computeBoundingSphere();

    // Edge curves: u-edges (v = 0 and v = 1) are "p", v-edges are "q"
    for (const child of [...edgeGroup.children]) {
      edgeGroup.remove(child);
      disposeObject(child);
    }
    const edgeSpecs: { fixed: 'u' | 'v'; at: number; color: number }[] = [
      { fixed: 'v', at: 0, color: 0xf0abfc },
      { fixed: 'v', at: 1, color: 0xf0abfc },
      { fixed: 'u', at: 0, color: 0x38bdf8 },
      { fixed: 'u', at: 1, color: 0x38bdf8 },
    ];
    for (const spec of edgeSpecs) {
      const pts: THREE.Vector3[] = [];
      for (let k = 0; k <= SEGS; k++) {
        const s = k / SEGS;
        const u = spec.fixed === 'v' ? s : spec.at;
        const v = spec.fixed === 'v' ? spec.at : s;
        flat(u, v, a);
        target(p, u, v, b);
        pts.push(
          new THREE.Vector3(
            a.x + (b.x - a.x) * t,
            a.y + (b.y - a.y) * t,
            a.z + (b.z - a.z) * t
          )
        );
      }
      edgeGroup.add(
        new THREE.Line(
          new THREE.BufferGeometry().setFromPoints(pts),
          new THREE.LineBasicMaterial({ color: spec.color, linewidth: 2 })
        )
      );
    }

    // Corner markers — they converge as the fold completes
    const cornerGeom = new THREE.SphereGeometry(0.07, 14, 14);
    const cornerMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });
    for (const [cu, cv] of [
      [0, 0],
      [1, 0],
      [0, 1],
      [1, 1],
    ] as const) {
      flat(cu, cv, a);
      target(p, cu, cv, b);
      const dot = new THREE.Mesh(cornerGeom, cornerMat);
      dot.position.set(
        a.x + (b.x - a.x) * t,
        a.y + (b.y - a.y) * t,
        a.z + (b.z - a.z) * t
      );
      edgeGroup.add(dot);
    }
  }, []);

  // Scene bootstrap
  useEffect(() => {
    if (!containerRef.current) return;
    const container = containerRef.current;
    const width = container.clientWidth;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0a1a);

    const camera = new THREE.PerspectiveCamera(45, width / VIEW_H, 0.1, 100);
    camera.position.set(3.4, 2.6, 4.4);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, VIEW_H);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.target.set(0, 0, 0);

    scene.add(new THREE.AmbientLight(0xffffff, 0.55));
    const key = new THREE.DirectionalLight(0xffffff, 0.8);
    key.position.set(1, 1.4, 1);
    scene.add(key);
    const fill = new THREE.DirectionalLight(0xa855f7, 0.55);
    fill.position.set(-1, 0.3, -0.8);
    scene.add(fill);

    const geometry = new THREE.PlaneGeometry(1, 1, SEGS, SEGS);
    const material = new THREE.MeshPhongMaterial({
      color: 0x8b5cf6,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9,
      shininess: 40,
      flatShading: false,
    });
    const surface = new THREE.Mesh(geometry, material);
    scene.add(surface);

    const edgeGroup = new THREE.Group();
    scene.add(edgeGroup);

    sceneRef.current = {
      scene,
      camera,
      renderer,
      controls,
      surface,
      edgeGroup,
      animationId: 0,
    };
    rebuild();

    const animate = () => {
      if (!sceneRef.current) return;
      controls.update();
      renderer.render(scene, camera);
      sceneRef.current.animationId = requestAnimationFrame(animate);
    };
    animate();

    const handleResize = () => {
      if (!containerRef.current || !sceneRef.current) return;
      const w = containerRef.current.clientWidth;
      camera.aspect = w / VIEW_H;
      camera.updateProjectionMatrix();
      renderer.setSize(w, VIEW_H);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(playRafRef.current);
      if (sceneRef.current) {
        cancelAnimationFrame(sceneRef.current.animationId);
        disposeObject(sceneRef.current.scene);
        renderer.dispose();
        container.removeChild(renderer.domElement);
        sceneRef.current = null;
      }
    };
  }, [rebuild]);

  // Keep refs in sync and redraw
  useEffect(() => {
    presetRef.current = preset;
    rebuild();
  }, [preset, rebuild]);

  useEffect(() => {
    foldRef.current = fold / 100;
    rebuild();
  }, [fold, rebuild]);

  const playFold = useCallback(() => {
    cancelAnimationFrame(playRafRef.current);
    setPlaying(true);
    const from = fold >= 99 ? 0 : fold;
    const start = performance.now();
    const tick = (now: number) => {
      const k = Math.min(1, (now - start) / FOLD_MS);
      const value = from + (100 - from) * k;
      setFold(value);
      if (k < 1) {
        playRafRef.current = requestAnimationFrame(tick);
      } else {
        setPlaying(false);
      }
    };
    playRafRef.current = requestAnimationFrame(tick);
  }, [fold]);

  return (
    <div className={`w-full ${className}`}>
      <div className="rounded-lg border border-border bg-card overflow-hidden">
        <div ref={containerRef} className="w-full" style={{ height: VIEW_H }} />

        <div className="p-4 space-y-4">
          {/* Preset picker */}
          <div className="flex flex-wrap items-center gap-2">
            {PRESETS.map((p) => (
              <ToggleButton
                pressed={preset === p.id}
                onPressedChange={() => {
                  cancelAnimationFrame(playRafRef.current);
                  setPlaying(false);
                  setPreset(p.id);
                  setFold(0);
                }}
                key={p.id}
              >
                {p.label}
              </ToggleButton>
            ))}
            <span className="ml-1 font-mono text-xs text-muted-foreground">
              {info.word}
            </span>
          </div>

          {/* Fold control */}
          <div className="flex items-center gap-3">
            <ActionButton primary onClick={playFold} disabled={playing}>
              {playing ? 'Folding…' : 'Fold it up'}
            </ActionButton>
            <RangeInput
              min={0}
              max={100}
              step={0.5}
              value={fold}
              onChange={(e) => {
                cancelAnimationFrame(playRafRef.current);
                setPlaying(false);
                setFold(Number(e.target.value));
              }}
              className="flex-1"
              aria-label="Fold amount"
            />
            <span className="font-mono text-xs text-muted-foreground w-20 text-right flex-shrink-0">
              {fold < 1 ? 'flat square' : fold > 99 ? 'glued' : `${Math.round(fold)}%`}
            </span>
          </div>

          {/* Legend */}
          <div className="flex flex-wrap gap-4 text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <span className="inline-block w-3 h-0.5 bg-fuchsia-300" /> edge pair p
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block w-3 h-0.5 bg-sky-400" /> edge pair q
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block w-2 h-2 rounded-full bg-amber-400" /> the four corners
            </span>
          </div>

          {/* Payoff panel */}
          <div className="rounded-md bg-muted/50 border border-border p-3">
            <div className="font-mono text-xs text-module mb-2">
              {info.hit}
            </div>
            <p className="text-xs text-foreground/80 leading-relaxed">
              {info.note}
            </p>
            {!info.embeds && (
              <p className="text-xs text-amber-600 dark:text-amber-400 mt-2">
                Drawn as an immersion: the surface passes through itself here, but the type it
                presents has no such self-intersection.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
