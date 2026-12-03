'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { ActionButton } from '@/components/shared/DemoControls';

const R = 2;
const LEVEL_H = 0.85;
const MAX_LEVEL = 3;
const BASE_Y = -3.4;
const TWO_PI = Math.PI * 2;
const SPEED = TWO_PI / 1.15; // radians per second of bead travel

interface Letter {
  id: number;
  dir: 1 | -1;
}

function makeLabelSprite(text: string, color: string): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.font = 'bold 40px ui-monospace, monospace';
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 64, 32);
  const texture = new THREE.CanvasTexture(canvas);
  const material = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthTest: false,
  });
  const sprite = new THREE.Sprite(material);
  sprite.scale.set(0.8, 0.4, 1);
  return sprite;
}

function buildTrace(word: Letter[]): string {
  if (word.length === 0) {
    return 'transport(refl, 0) = 0 — the empty word does nothing';
  }
  let value = 0;
  const parts = ['0'];
  for (const letter of word) {
    value += letter.dir;
    parts.push(letter.dir === 1 ? 'succ' : 'pred');
    parts.push(String(value));
  }
  return parts.join(' → ');
}

/**
 * The winding machine: the universal cover of the circle, live. A helix hangs
 * over a base circle; as a bead traverses loops in the base, its lift climbs
 * and descends the helix, and transport of the integer 0 reads off the net
 * winding number. Toggling univalence off disconnects the helix into a stack
 * of flat circles — the cover can no longer twist and transport is stuck.
 */
export function WindingMachine({ className = '' }: { className?: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    controls: OrbitControls;
    helixGroup: THREE.Group;
    ringsGroup: THREE.Group;
    baseBead: THREE.Mesh;
    liftBead: THREE.Mesh;
    projectionLine: THREE.Line;
    animationId: number;
  } | null>(null);

  // Mutable animation state (single source of truth is theta, the total angle)
  const thetaRef = useRef(0);
  const targetRef = useRef(0);
  const anchorRef = useRef(0); // last completed basepoint crossing, multiple of 2π
  const sumRef = useRef(0); // net letter count of the word
  const draggingRef = useRef(false);
  const univRef = useRef(true);
  const frozenRef = useRef(0);
  const nextIdRef = useRef(0);

  const [word, setWord] = useState<Letter[]>([]);
  const [level, setLevel] = useState(0);
  const [univalence, setUnivalence] = useState(true);
  const [frozenLevel, setFrozenLevel] = useState(0);
  const [cancelIds, setCancelIds] = useState<number[] | null>(null);

  const sum = word.reduce((s, l) => s + l.dir, 0);
  const cancellablePair = word.findIndex(
    (l, i) => i + 1 < word.length && l.dir === -word[i + 1].dir
  );

  const appendLetter = useCallback((dir: 1 | -1, fromDrag: boolean) => {
    const letter: Letter = { id: nextIdRef.current++, dir };
    sumRef.current += dir;
    if (!fromDrag) {
      targetRef.current = TWO_PI * sumRef.current;
    }
    setWord((w) => [...w, letter]);
  }, []);

  useEffect(() => {
    if (!containerRef.current) return;
    const container = containerRef.current;
    const width = container.clientWidth;
    const height = 480;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0a1a);

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(6.4, 2.6, 6.4);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.enablePan = false;
    controls.minDistance = 4;
    controls.maxDistance = 18;
    controls.target.set(0, -0.4, 0);

    scene.add(new THREE.AmbientLight(0xffffff, 0.5));
    const key = new THREE.DirectionalLight(0xffffff, 0.85);
    key.position.set(1, 1.2, 0.8);
    scene.add(key);
    const fill = new THREE.DirectionalLight(0x8b5cf6, 0.55);
    fill.position.set(-1, 0.2, -0.8);
    scene.add(fill);

    // --- Base circle ---
    const baseTorus = new THREE.Mesh(
      new THREE.TorusGeometry(R, 0.045, 12, 96),
      new THREE.MeshPhongMaterial({ color: 0x7c3aed, emissive: 0x2a1560 })
    );
    baseTorus.rotation.x = Math.PI / 2;
    baseTorus.position.y = BASE_Y;
    scene.add(baseTorus);

    // Basepoint marker on the base circle
    const baseMark = new THREE.Mesh(
      new THREE.SphereGeometry(0.09, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0x22d3ee })
    );
    baseMark.position.set(R, BASE_Y, 0);
    scene.add(baseMark);
    const baseLabel = makeLabelSprite('base', '#67e8f9');
    baseLabel.position.set(R + 0.65, BASE_Y - 0.05, 0);
    scene.add(baseLabel);

    // --- The helix (universal cover, with univalence) ---
    const helixGroup = new THREE.Group();
    const helixPoints: THREE.Vector3[] = [];
    const SEGMENTS = 720;
    for (let i = 0; i <= SEGMENTS; i++) {
      const t = -MAX_LEVEL * TWO_PI + (2 * MAX_LEVEL * TWO_PI * i) / SEGMENTS;
      helixPoints.push(
        new THREE.Vector3(
          R * Math.cos(t),
          (LEVEL_H * t) / TWO_PI,
          -R * Math.sin(t)
        )
      );
    }
    const helixCurve = new THREE.CatmullRomCurve3(helixPoints);
    const helixTube = new THREE.Mesh(
      new THREE.TubeGeometry(helixCurve, 900, 0.05, 10, false),
      new THREE.MeshPhongMaterial({
        color: 0xa78bfa,
        emissive: 0x6d28d9,
        emissiveIntensity: 0.55,
        shininess: 80,
      })
    );
    helixGroup.add(helixTube);
    const helixGlow = new THREE.Mesh(
      new THREE.TubeGeometry(helixCurve, 400, 0.12, 8, false),
      new THREE.MeshBasicMaterial({
        color: 0x8b5cf6,
        transparent: true,
        opacity: 0.16,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    helixGroup.add(helixGlow);
    scene.add(helixGroup);

    // --- The broken cover (without univalence): a stack of flat circles ---
    const ringsGroup = new THREE.Group();
    for (let l = -MAX_LEVEL; l <= MAX_LEVEL; l++) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(R, 0.045, 10, 96),
        new THREE.MeshPhongMaterial({ color: 0x64748b, emissive: 0x1e293b })
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = LEVEL_H * l;
      ringsGroup.add(ring);
    }
    ringsGroup.visible = false;
    scene.add(ringsGroup);

    // --- Integer markers on the fiber over base (always visible) ---
    const markersGroup = new THREE.Group();
    for (let l = -MAX_LEVEL; l <= MAX_LEVEL; l++) {
      const dot = new THREE.Mesh(
        new THREE.SphereGeometry(0.07, 14, 14),
        new THREE.MeshBasicMaterial({ color: 0x22d3ee })
      );
      dot.position.set(R, LEVEL_H * l, 0);
      markersGroup.add(dot);
      const label = makeLabelSprite(String(l), '#c4b5fd');
      label.position.set(R + 0.55, LEVEL_H * l, 0);
      markersGroup.add(label);
    }
    scene.add(markersGroup);

    // Dashed fiber line: the ℤ of levels over the basepoint
    const fiberGeom = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(R, BASE_Y, 0),
      new THREE.Vector3(R, LEVEL_H * MAX_LEVEL + 0.3, 0),
    ]);
    const fiberLine = new THREE.Line(
      fiberGeom,
      new THREE.LineDashedMaterial({
        color: 0x475569,
        dashSize: 0.14,
        gapSize: 0.1,
      })
    );
    fiberLine.computeLineDistances();
    scene.add(fiberLine);

    // --- Beads ---
    const baseBead = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 20, 20),
      new THREE.MeshPhongMaterial({ color: 0xa78bfa, emissive: 0x7c3aed })
    );
    baseBead.position.set(R, BASE_Y, 0);
    scene.add(baseBead);

    const liftBead = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 20, 20),
      new THREE.MeshPhongMaterial({ color: 0xfbbf24, emissive: 0xb45309 })
    );
    liftBead.position.set(R, 0, 0);
    scene.add(liftBead);

    // Projection line from the lift down to the base bead
    const projGeom = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(R, 0, 0),
      new THREE.Vector3(R, BASE_Y, 0),
    ]);
    const projectionLine = new THREE.Line(
      projGeom,
      new THREE.LineBasicMaterial({
        color: 0xfbbf24,
        transparent: true,
        opacity: 0.4,
      })
    );
    scene.add(projectionLine);

    sceneRef.current = {
      scene,
      camera,
      renderer,
      controls,
      helixGroup,
      ringsGroup,
      baseBead,
      liftBead,
      projectionLine,
      animationId: 0,
    };

    // --- Drag the base bead directly ---
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const basePlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -BASE_Y);
    const hitPoint = new THREE.Vector3();

    const angleFromEvent = (
      e: PointerEvent,
      gateRadius: boolean
    ): number | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      if (!raycaster.ray.intersectPlane(basePlane, hitPoint)) return null;
      const r = Math.hypot(hitPoint.x, hitPoint.z);
      if (gateRadius && Math.abs(r - R) > 1.1) return null;
      return Math.atan2(-hitPoint.z, hitPoint.x);
    };

    const onPointerDown = (e: PointerEvent) => {
      const angle = angleFromEvent(e, true);
      if (angle === null) return;
      draggingRef.current = true;
      controls.enabled = false;
      renderer.domElement.setPointerCapture(e.pointerId);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!draggingRef.current) return;
      const angle = angleFromEvent(e, false);
      if (angle === null) return;
      const cur = thetaRef.current;
      const curMod = ((cur % TWO_PI) + TWO_PI) % TWO_PI;
      let delta = ((angle - curMod) % TWO_PI + TWO_PI) % TWO_PI;
      if (delta > Math.PI) delta -= TWO_PI;
      const next = Math.max(
        -MAX_LEVEL * TWO_PI,
        Math.min(MAX_LEVEL * TWO_PI, cur + delta)
      );
      thetaRef.current = next;
      targetRef.current = next;
    };

    const onPointerUp = () => {
      if (!draggingRef.current) return;
      draggingRef.current = false;
      controls.enabled = true;
      // Reel the partial arc back to the basepoint — homotope to a loop word
      targetRef.current = TWO_PI * sumRef.current;
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointercancel', onPointerUp);

    // --- Animation loop ---
    const clock = new THREE.Clock();
    const animate = () => {
      if (!sceneRef.current) return;
      const dt = Math.min(clock.getDelta(), 0.05);
      controls.update();

      // Move theta toward the target when not dragging
      if (!draggingRef.current) {
        const d = targetRef.current - thetaRef.current;
        if (Math.abs(d) > 1e-4) {
          const step = Math.min(Math.abs(d), SPEED * dt);
          thetaRef.current += Math.sign(d) * step;
        } else {
          thetaRef.current = targetRef.current;
        }
      }

      // Detect completed basepoint crossings (full signed windings)
      while (thetaRef.current - anchorRef.current >= TWO_PI - 1e-6) {
        anchorRef.current += TWO_PI;
        if (draggingRef.current) appendLetter(1, true);
        setLevel(Math.round(anchorRef.current / TWO_PI));
      }
      while (thetaRef.current - anchorRef.current <= -TWO_PI + 1e-6) {
        anchorRef.current -= TWO_PI;
        if (draggingRef.current) appendLetter(-1, true);
        setLevel(Math.round(anchorRef.current / TWO_PI));
      }

      const theta = thetaRef.current;
      const bx = R * Math.cos(theta);
      const bz = -R * Math.sin(theta);
      baseBead.position.set(bx, BASE_Y, bz);

      const liftY = univRef.current
        ? (LEVEL_H * theta) / TWO_PI
        : LEVEL_H * frozenRef.current;
      liftBead.position.set(bx, liftY, bz);
      const pulse = 1 + 0.12 * Math.sin(clock.getElapsedTime() * 4);
      liftBead.scale.setScalar(pulse);

      const attr = projectionLine.geometry.getAttribute(
        'position'
      ) as THREE.BufferAttribute;
      attr.setXYZ(0, bx, liftY, bz);
      attr.setXYZ(1, bx, BASE_Y, bz);
      attr.needsUpdate = true;

      renderer.render(scene, camera);
      sceneRef.current.animationId = requestAnimationFrame(animate);
    };
    animate();

    const handleResize = () => {
      if (!containerRef.current || !sceneRef.current) return;
      const w = containerRef.current.clientWidth;
      camera.aspect = w / height;
      camera.updateProjectionMatrix();
      renderer.setSize(w, height);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointercancel', onPointerUp);
      if (sceneRef.current) {
        cancelAnimationFrame(sceneRef.current.animationId);
        scene.traverse((obj) => {
          if (obj instanceof THREE.Mesh || obj instanceof THREE.Line) {
            obj.geometry.dispose();
            const mat = obj.material as THREE.Material;
            mat.dispose();
          }
          if (obj instanceof THREE.Sprite) {
            obj.material.map?.dispose();
            obj.material.dispose();
          }
        });
        renderer.dispose();
        container.removeChild(renderer.domElement);
        sceneRef.current = null;
      }
    };
  }, [appendLetter]);

  const toggleUnivalence = () => {
    const next = !univalence;
    if (!next) {
      const f = Math.round(anchorRef.current / TWO_PI);
      frozenRef.current = f;
      setFrozenLevel(f);
    }
    univRef.current = next;
    if (sceneRef.current) {
      sceneRef.current.helixGroup.visible = next;
      sceneRef.current.ringsGroup.visible = !next;
    }
    setUnivalence(next);
  };

  const reduceOnce = () => {
    if (cancellablePair < 0 || cancelIds !== null) return;
    const ids = [word[cancellablePair].id, word[cancellablePair + 1].id];
    setCancelIds(ids);
    window.setTimeout(() => {
      setWord((w) => w.filter((l) => !ids.includes(l.id)));
      setCancelIds(null);
    }, 550);
  };

  const reset = () => {
    thetaRef.current = 0;
    targetRef.current = 0;
    anchorRef.current = 0;
    sumRef.current = 0;
    frozenRef.current = 0;
    setWord([]);
    setLevel(0);
    setFrozenLevel(0);
    setCancelIds(null);
  };

  const displayedLevel = univalence ? level : frozenLevel;

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="flex flex-wrap gap-3 items-center">
        <ActionButton
          primary
          size="default"
          onClick={() => appendLetter(1, false)}
          disabled={sum >= MAX_LEVEL}
        >
          loop
        </ActionButton>
        <ActionButton
          primary
          size="default"
          onClick={() => appendLetter(-1, false)}
          disabled={sum <= -MAX_LEVEL}
        >
          loop&#8315;&#185;
        </ActionButton>
        <ActionButton
          onClick={reduceOnce}
          size="default"
          disabled={cancellablePair < 0 || cancelIds !== null}
        >
          Cancel an inverse pair
        </ActionButton>
        <ActionButton onClick={reset} size="default">
          Reset
        </ActionButton>
        <label className="flex items-center gap-2 text-sm text-foreground/80 ml-auto">
          <input
            type="checkbox"
            checked={!univalence}
            onChange={toggleUnivalence}
            className="rounded border-gray-300 text-rose-600 focus:ring-rose-500"
          />
          Forget univalence
        </label>
      </div>

      <div className="flex flex-wrap gap-4 items-stretch">
        <div
          className={`flex-1 min-w-[220px] rounded-md border p-4 flex items-center gap-4 transition-opacity ${
            univalence
              ? 'bg-primary/10 border-violet-200 dark:border-violet-900'
              : 'bg-secondary border-border opacity-60'
          }`}
        >
          <div className="font-mono text-sm text-muted-foreground">
            transport(p, 0) =
          </div>
          <div
            className={`text-4xl font-bold tabular-nums ${
              univalence
                ? 'text-module'
                : 'text-muted-foreground'
            }`}
          >
            {displayedLevel}
          </div>
          <div className="text-xs text-muted-foreground">
            {univalence
              ? 'net winding number — the level the lifted bead reaches'
              : 'stuck: transport can no longer change level'}
          </div>
        </div>
        <div className="flex-[2] min-w-[260px] rounded-md border border-border bg-muted/50 p-4">
          <div className="text-xs font-medium text-muted-foreground mb-1">
            Path word p
          </div>
          <div className="flex flex-wrap items-center gap-1 min-h-[1.75rem]">
            {word.length === 0 && (
              <span className="font-mono text-sm text-muted-foreground">
                refl (empty word)
              </span>
            )}
            {word.map((letter, i) => (
              <React.Fragment key={letter.id}>
                {i > 0 && <span className="text-gray-400 text-xs">&#183;</span>}
                <span
                  className={`font-mono text-sm px-1.5 py-0.5 rounded transition-all duration-500 ${
                    cancelIds?.includes(letter.id)
                      ? 'bg-rose-200 dark:bg-rose-900/60 text-rose-700 dark:text-rose-300 line-through scale-90'
                      : letter.dir === 1
                        ? 'bg-primary/10 text-module'
                        : 'bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300'
                  }`}
                >
                  {letter.dir === 1 ? 'loop' : 'loop⁻¹'}
                </span>
              </React.Fragment>
            ))}
          </div>
          <div
            className={`mt-2 font-mono text-xs break-words ${
              univalence
                ? 'text-foreground/80'
                : 'text-muted-foreground'
            }`}
          >
            {buildTrace(word)}
          </div>
        </div>
      </div>

      {!univalence && (
        <div className="rounded-md p-4 border bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-900">
          <div className="text-sm font-semibold text-rose-700 dark:text-rose-300 mb-1">
            Without univalence, the cover cannot twist &mdash; and &pi;&#8321;(S&#185;) would
            vanish.
          </div>
          <p className="text-sm text-foreground/80">
            The helix has fallen apart into a stack of separate circles: there is no path in the
            universe from &#8484; to &#8484; along succ, so the fiber cannot shift as you go
            around. The lifted bead orbits its own level forever, transport of 0 is frozen, and
            every loop would encode to the same integer. It is consistent (without univalence)
            that all types are sets &mdash; and in that world the fundamental group of the circle
            collapses to the trivial group.
          </p>
        </div>
      )}

      <div
        ref={containerRef}
        className="w-full h-[480px] rounded-lg overflow-hidden border border-border cursor-grab active:cursor-grabbing"
      />

      <p className="text-xs text-muted-foreground">
        The violet bead lives on the base circle; the amber bead is its lift in the cover, and the
        cyan markers are the integers &mdash; the fiber over the basepoint. Press{' '}
        <span className="font-mono">loop</span> or <span className="font-mono">loop&#8315;&#185;</span>{' '}
        to append letters, or grab the bead and drag it around the base circle yourself: each full
        counterclockwise turn past the basepoint climbs one level (succ), each clockwise turn
        descends (pred). Cancelling <span className="font-mono">loop&#183;loop&#8315;&#185;</span>{' '}
        never moves the lift &mdash; transport is homotopy-invariant. Drag elsewhere to orbit the
        camera.
      </p>
    </div>
  );
}
