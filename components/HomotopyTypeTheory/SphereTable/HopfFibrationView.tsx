'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { ActionButton } from '@/components/shared/DemoControls';

const TWO_PI = Math.PI * 2;
const HEIGHT = 480;
/** Keep the selected fiber away from the fiber through the projection pole,
 *  which stereographic projection sends to an infinite line. */
const THETA_MAX = 2.75;
const MAX_FIBERS = 5;
const FIBER_SAMPLES = 160;
const SWEEP_COUNT = 48;
const SWEEP_SAMPLES = 120;
const LAT_SAMPLES = 96;
/** Opacity by age, newest first — old fibers linger, dimmer. */
const HISTORY_OPACITY = [0.95, 0.78, 0.62, 0.48, 0.36];

/**
 * Points of the Hopf fiber over the base point (θ, φ) of S², stereographically
 * projected to ℝ³. The fiber in S³ is z₁ = cos(θ/2)·e^{it}, z₂ = sin(θ/2)·e^{i(t+φ)}
 * for t ∈ [0, 2π); we project from the pole x₄ = 1 and draw the base sphere
 * y-up, so the tori swept by latitude circles sit horizontally.
 */
function fiberPoints(theta: number, phi: number, samples: number): THREE.Vector3[] {
  const a = Math.cos(theta / 2);
  const b = Math.sin(theta / 2);
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i < samples; i++) {
    const t = (i / samples) * TWO_PI;
    const x1 = a * Math.cos(t);
    const x2 = a * Math.sin(t);
    const x3 = b * Math.cos(t + phi);
    const x4 = b * Math.sin(t + phi);
    const denom = Math.max(1 - x4, 0.02);
    pts.push(new THREE.Vector3(x1 / denom, x3 / denom, x2 / denom));
  }
  return pts;
}

/** Each base point gets its own color: hue from longitude, lightness from latitude. */
function fiberColor(theta: number, phi: number): THREE.Color {
  const hue = (((phi / TWO_PI) % 1) + 1) % 1;
  const light = 0.66 - 0.28 * (theta / Math.PI);
  return new THREE.Color().setHSL(hue, 0.8, light);
}

function cursorPosition(theta: number, phi: number, out: THREE.Vector3): THREE.Vector3 {
  return out.set(
    Math.sin(theta) * Math.cos(phi),
    Math.cos(theta),
    Math.sin(theta) * Math.sin(phi)
  );
}

function buildFiberTube(theta: number, phi: number): THREE.TubeGeometry {
  const curve = new THREE.CatmullRomCurve3(fiberPoints(theta, phi, FIBER_SAMPLES), true);
  return new THREE.TubeGeometry(curve, FIBER_SAMPLES, 0.055, 10, true);
}

const deg = (r: number) => Math.round((r * 180) / Math.PI);

interface SweepState {
  theta: number;
  i: number;
}

/**
 * Stereographic view of the Hopf fibration S¹ → S³ → S². The inset in the
 * corner is the base 2-sphere: click or drag on it to pick a base point, and
 * the fiber over that point — a circle in the 3-sphere — is drawn in the main
 * view, projected to ℝ³ and colored by base point. The last few fibers stay
 * visible: disjoint circles, every pair linked. The latitude sweep draws the
 * fibers over a whole latitude circle, which together sweep out a torus.
 */
export function HopfFibrationView({ className = '' }: { className?: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    insetScene: THREE.Scene;
    insetCamera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    controls: OrbitControls;
    fiberGroup: THREE.Group;
    sweepGroup: THREE.Group;
    liveFiber: THREE.Mesh;
    insetSphere: THREE.Mesh;
    cursor: THREE.Mesh;
    cursorMat: THREE.MeshBasicMaterial;
    latRing: THREE.LineLoop;
    animationId: number;
  } | null>(null);

  const selRef = useRef<{ theta: number; phi: number }>({ theta: 1.1, phi: 0.8 });
  const historyRef = useRef<THREE.Mesh[]>([]);
  const sweepRef = useRef<SweepState | null>(null);
  const draggingRef = useRef(false);
  const insetRectRef = useRef({ x: 0, y: 10, size: 150 });
  const sizeRef = useRef({ w: 0, h: HEIGHT });

  const [selection, setSelection] = useState(selRef.current);
  const [fiberCount, setFiberCount] = useState(0);
  const [sweeping, setSweeping] = useState(false);
  const [sweptTorus, setSweptTorus] = useState(false);

  /** Move the inset cursor + latitude ring, and redraw the live fiber. */
  const applySelection = useCallback((rawTheta: number, phi: number, showLive: boolean) => {
    const s = sceneRef.current;
    if (!s) return;
    const theta = Math.min(Math.max(rawTheta, 0.02), THETA_MAX);
    selRef.current = { theta, phi };

    const col = fiberColor(theta, phi);
    s.cursorMat.color.copy(col);
    cursorPosition(theta, phi, s.cursor.position);

    const attr = s.latRing.geometry.getAttribute('position') as THREE.BufferAttribute;
    const r = Math.sin(theta) * 1.004;
    const y = Math.cos(theta) * 1.004;
    for (let i = 0; i < LAT_SAMPLES; i++) {
      const a = (i / LAT_SAMPLES) * TWO_PI;
      attr.setXYZ(i, r * Math.cos(a), y, r * Math.sin(a));
    }
    attr.needsUpdate = true;

    if (showLive) {
      s.liveFiber.geometry.dispose();
      s.liveFiber.geometry = buildFiberTube(theta, phi);
      const mat = s.liveFiber.material as THREE.MeshPhongMaterial;
      mat.color.copy(col);
      mat.emissive.copy(col).multiplyScalar(0.3);
      s.liveFiber.visible = true;
    }
    setSelection({ theta, phi });
  }, []);

  /** Freeze the current fiber into the trail of the last five. */
  const commitFiber = useCallback((theta: number, phi: number) => {
    const s = sceneRef.current;
    if (!s) return;
    const col = fiberColor(theta, phi);
    const mesh = new THREE.Mesh(
      buildFiberTube(theta, phi),
      new THREE.MeshPhongMaterial({
        color: col,
        emissive: col.clone().multiplyScalar(0.3),
        shininess: 60,
        transparent: true,
        opacity: HISTORY_OPACITY[0],
      })
    );
    s.fiberGroup.add(mesh);
    historyRef.current.push(mesh);
    while (historyRef.current.length > MAX_FIBERS) {
      const old = historyRef.current.shift()!;
      s.fiberGroup.remove(old);
      old.geometry.dispose();
      (old.material as THREE.Material).dispose();
    }
    historyRef.current.forEach((m, i) => {
      const age = historyRef.current.length - 1 - i;
      (m.material as THREE.MeshPhongMaterial).opacity = HISTORY_OPACITY[age] ?? 0.3;
    });
    s.liveFiber.visible = false;
    setFiberCount(historyRef.current.length);
  }, []);

  const clearSweep = useCallback(() => {
    const s = sceneRef.current;
    if (!s) return;
    for (const child of [...s.sweepGroup.children]) {
      s.sweepGroup.remove(child);
      const line = child as THREE.LineLoop;
      line.geometry?.dispose();
      (line.material as THREE.Material)?.dispose();
    }
    sweepRef.current = null;
    setSweeping(false);
    setSweptTorus(false);
  }, []);

  useEffect(() => {
    if (!containerRef.current) return;
    const container = containerRef.current;
    const width = container.clientWidth;
    sizeRef.current = { w: width, h: HEIGHT };

    const computeInset = (w: number) => {
      const size = Math.max(110, Math.min(180, Math.round(w * 0.28)));
      return { x: w - size - 10, y: 10, size };
    };
    insetRectRef.current = computeInset(width);

    // ---- Main scene: the stereographic image of S³ ----
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0a1a);

    const camera = new THREE.PerspectiveCamera(45, width / HEIGHT, 0.1, 200);
    camera.position.set(6.2, 4.0, 6.2);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, HEIGHT);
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
    const fill = new THREE.DirectionalLight(0xa855f7, 0.45);
    fill.position.set(-1, 0.3, -0.8);
    scene.add(fill);

    // The fiber over the projection pole is the vertical line through infinity.
    const axisGeom = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, -11, 0),
      new THREE.Vector3(0, 11, 0),
    ]);
    scene.add(
      new THREE.Line(axisGeom, new THREE.LineBasicMaterial({ color: 0x2a2f4a }))
    );

    const fiberGroup = new THREE.Group();
    scene.add(fiberGroup);
    const sweepGroup = new THREE.Group();
    scene.add(sweepGroup);

    const liveFiber = new THREE.Mesh(
      buildFiberTube(selRef.current.theta, selRef.current.phi),
      new THREE.MeshPhongMaterial({
        color: 0xffffff,
        shininess: 60,
        transparent: true,
        opacity: 0.95,
      })
    );
    liveFiber.visible = false;
    scene.add(liveFiber);

    // ---- Inset scene: the base 2-sphere with the draggable cursor ----
    const insetScene = new THREE.Scene();
    insetScene.background = new THREE.Color(0x12152e);

    const insetCamera = new THREE.PerspectiveCamera(38, 1, 0.1, 20);
    insetCamera.position.set(0, 1.1, 2.9);
    insetCamera.lookAt(0, 0, 0);

    insetScene.add(new THREE.AmbientLight(0xffffff, 0.6));
    const insetKey = new THREE.DirectionalLight(0xffffff, 0.8);
    insetKey.position.set(1, 1.5, 2);
    insetScene.add(insetKey);

    const insetSphere = new THREE.Mesh(
      new THREE.SphereGeometry(1, 48, 32),
      new THREE.MeshPhongMaterial({
        color: 0x7c3aed,
        emissive: 0x1a0a2e,
        shininess: 30,
        transparent: true,
        opacity: 0.9,
      })
    );
    insetScene.add(insetSphere);
    const wire = new THREE.Mesh(
      new THREE.SphereGeometry(1.001, 20, 14),
      new THREE.MeshBasicMaterial({
        color: 0xc4b5fd,
        wireframe: true,
        transparent: true,
        opacity: 0.16,
      })
    );
    insetScene.add(wire);

    const cursorMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });
    const cursor = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 16), cursorMat);
    insetScene.add(cursor);

    const latGeom = new THREE.BufferGeometry();
    latGeom.setAttribute(
      'position',
      new THREE.BufferAttribute(new Float32Array(LAT_SAMPLES * 3), 3)
    );
    const latRing = new THREE.LineLoop(
      latGeom,
      new THREE.LineBasicMaterial({ color: 0x67e8f9, transparent: true, opacity: 0.8 })
    );
    insetScene.add(latRing);

    sceneRef.current = {
      scene,
      camera,
      insetScene,
      insetCamera,
      renderer,
      controls,
      fiberGroup,
      sweepGroup,
      liveFiber,
      insetSphere,
      cursor,
      cursorMat,
      latRing,
      animationId: 0,
    };

    // Two starter fibers so the linking is visible immediately.
    applySelection(1.9, 3.6, false);
    commitFiber(1.9, 3.6);
    applySelection(1.1, 0.8, false);
    commitFiber(1.1, 0.8);

    // ---- Picking on the inset sphere ----
    const raycaster = new THREE.Raycaster();
    const ndc = new THREE.Vector2();

    /** Returns NDC within the inset viewport, or null if the pointer is outside it. */
    const insetNdc = (e: PointerEvent): THREE.Vector2 | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = rect.height - (e.clientY - rect.top); // viewport y runs bottom-up
      const { x, y, size } = insetRectRef.current;
      if (px < x || px > x + size || py < y || py > y + size) return null;
      return ndc.set(((px - x) / size) * 2 - 1, ((py - y) / size) * 2 - 1);
    };

    const pickBasePoint = (e: PointerEvent): { theta: number; phi: number } | null => {
      const coords = insetNdc(e);
      if (!coords) return null;
      raycaster.setFromCamera(coords, insetCamera);
      const hit = raycaster.intersectObject(insetSphere)[0];
      if (!hit) return null;
      const p = hit.point; // sphere is at the origin, untransformed
      return {
        theta: Math.acos(Math.min(Math.max(p.y, -1), 1)),
        phi: Math.atan2(p.z, p.x),
      };
    };

    const onPointerDown = (e: PointerEvent) => {
      if (!insetNdc(e)) return;
      // Any press inside the inset belongs to the base sphere, not the orbit.
      controls.enabled = false;
      sweepRef.current = null;
      setSweeping(false);
      const base = pickBasePoint(e);
      if (base) {
        draggingRef.current = true;
        renderer.domElement.setPointerCapture(e.pointerId);
        applySelection(base.theta, base.phi, true);
      }
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!draggingRef.current) return;
      const base = pickBasePoint(e);
      if (base) applySelection(base.theta, base.phi, true);
    };
    const onPointerUp = () => {
      if (draggingRef.current) {
        draggingRef.current = false;
        commitFiber(selRef.current.theta, selRef.current.phi);
      }
      controls.enabled = true;
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointercancel', onPointerUp);

    // ---- Render loop ----
    const animate = () => {
      if (!sceneRef.current) return;
      const s = sceneRef.current;

      // Latitude sweep: one fiber per frame, cursor riding the latitude.
      const sw = sweepRef.current;
      if (sw) {
        const phi = (sw.i / SWEEP_COUNT) * TWO_PI;
        const geom = new THREE.BufferGeometry().setFromPoints(
          fiberPoints(sw.theta, phi, SWEEP_SAMPLES)
        );
        const mat = new THREE.LineBasicMaterial({
          color: fiberColor(sw.theta, phi),
          transparent: true,
          opacity: 0.55,
        });
        s.sweepGroup.add(new THREE.LineLoop(geom, mat));
        s.cursorMat.color.copy(fiberColor(sw.theta, phi));
        cursorPosition(sw.theta, phi, s.cursor.position);
        sw.i += 1;
        if (sw.i >= SWEEP_COUNT) {
          sweepRef.current = null;
          setSweeping(false);
          setSweptTorus(true);
          const { theta, phi: selPhi } = selRef.current;
          s.cursorMat.color.copy(fiberColor(theta, selPhi));
          cursorPosition(theta, selPhi, s.cursor.position);
        }
      }

      const { w, h } = sizeRef.current;
      const ir = insetRectRef.current;
      renderer.setScissorTest(true);
      renderer.setViewport(0, 0, w, h);
      renderer.setScissor(0, 0, w, h);
      controls.update();
      renderer.render(scene, camera);
      renderer.setViewport(ir.x, ir.y, ir.size, ir.size);
      renderer.setScissor(ir.x, ir.y, ir.size, ir.size);
      renderer.render(insetScene, insetCamera);

      s.animationId = requestAnimationFrame(animate);
    };
    animate();

    const handleResize = () => {
      if (!containerRef.current || !sceneRef.current) return;
      const w = containerRef.current.clientWidth;
      sizeRef.current = { w, h: HEIGHT };
      insetRectRef.current = computeInset(w);
      camera.aspect = w / HEIGHT;
      camera.updateProjectionMatrix();
      renderer.setSize(w, HEIGHT);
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
        const disposeAll = (root: THREE.Object3D) => {
          root.traverse((obj) => {
            const mesh = obj as THREE.Mesh;
            mesh.geometry?.dispose();
            (mesh.material as THREE.Material | undefined)?.dispose();
          });
        };
        disposeAll(sceneRef.current.scene);
        disposeAll(sceneRef.current.insetScene);
        renderer.dispose();
        container.removeChild(renderer.domElement);
        historyRef.current = [];
        sceneRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const startSweep = () => {
    if (sweeping) return;
    clearSweep();
    sweepRef.current = { theta: selRef.current.theta, i: 0 };
    setSweeping(true);
  };

  const clearFibers = () => {
    const s = sceneRef.current;
    if (s) {
      for (const m of historyRef.current) {
        s.fiberGroup.remove(m);
        m.geometry.dispose();
        (m.material as THREE.Material).dispose();
      }
      s.liveFiber.visible = false;
    }
    historyRef.current = [];
    setFiberCount(0);
    clearSweep();
  };

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="flex flex-wrap gap-2 items-center">
        <ActionButton primary size="default" onClick={startSweep} disabled={sweeping}>
          {sweeping ? 'Sweeping…' : 'Latitude sweep'}
        </ActionButton>
        <ActionButton onClick={clearFibers} size="default">
          Clear fibers
        </ActionButton>
        <span className="text-xs text-muted-foreground">
          fibers kept: {fiberCount}/{MAX_FIBERS}
        </span>
      </div>

      <div
        ref={containerRef}
        className="w-full h-[480px] rounded-lg overflow-hidden border border-border cursor-grab"
      />

      <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted-foreground">
        <span>
          <span className="inline-block w-2.5 h-2.5 rounded-full bg-violet-500 mr-1.5 align-middle" />
          inset: the base 2-sphere — click or drag to pick a base point
        </span>
        <span>
          <span className="inline-block w-2.5 h-2.5 rounded-full bg-amber-400 mr-1.5 align-middle" />
          cursor, colored like its fiber
        </span>
        <span>
          <span className="inline-block w-2.5 h-2.5 rounded-full bg-cyan-400 mr-1.5 align-middle" />
          latitude circle to be swept
        </span>
        <span>
          <span className="inline-block w-2.5 h-2.5 rounded-full bg-gray-600 mr-1.5 align-middle" />
          vertical axis: the fiber over the far pole, a circle through infinity
        </span>
      </div>

      <div className="rounded-md p-4 border bg-primary/10 border-violet-200 dark:border-violet-900">
        <div className="text-sm font-semibold text-module mb-1">
          Base point: θ = {deg(selection.theta)}°, φ = {deg(selection.phi)}°
          {sweptTorus && ' · the swept latitude has traced out a torus'}
        </div>
        <p className="text-sm text-foreground/80">
          Over every point of the 2-sphere hangs a circle — one fiber of the Hopf map. The
          fibers never touch, yet any two of them are linked like consecutive rings of a
          chain, and together they fill the entire 3-sphere; a latitude circle of base
          points sweeps its fibers into a torus, and the nested tori stack up to fill
          space. See also the{' '}
          <Link
            href="/hopf-fibration"
            className="underline text-module hover:text-violet-800 dark:hover:text-violet-300"
          >
            Hopf Fibration module
          </Link>{' '}
          for the full story of this map.
        </p>
      </div>
    </div>
  );
}
