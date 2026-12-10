'use client';

import React, { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { createRenderer, removeFallback } from '@/components/shared/webglRenderer';
import { disposeObject3D } from '@/components/shared/disposeThree';
import { observeVisibility, writeTube } from './tube';
import type { Rotation, Vec3 } from '@/lib/knots/project';
import { type Chain, DEFAULT_RELAX, type RelaxParams, chainCurves, chainRadius, makeChain, recentre, relaxStep } from '@/lib/knots/relax';
import { STRAND_HEX } from './palette';

/**
 * The module's 3D knot: a glossy tube round a chain of beads that can relax under the charged-bead
 * physics of lib/knots/relax and be grabbed and pulled. The renderer, scene and controls are built
 * once; new curves and settings arrive through props held in refs. Animation pauses off screen.
 */

export interface KnotViewerHandle {
  /** The current bead positions, one closed curve per component. */
  curves: () => Vec3[][];
  /** Rotation taking world coordinates to screen coordinates (x right, y up, z towards the eye). */
  view: () => Rotation;
  /** Turns the camera to look along a direction. */
  setView: (yaw: number, pitch: number) => void;
}

export interface KnotViewerProps {
  /** Closed curves, one per component. A new array (by identity) restarts the chain from it. */
  curves: Vec3[][];
  /** Run the relaxation. */
  relax?: boolean;
  /**
   * Steps of relaxation after the curves change (and a few hundred more after each drag). The
   * charged-bead model slowly pulls the knotted parts of a long relaxation tight, so a knot looks
   * best after a short one; demos where an unknot must be seen to fall open pass Infinity. A chain
   * that comes to rest stops early either way.
   */
  relaxSteps?: number;
  /** Let the reader grab the tube and pull it. */
  draggable?: boolean;
  params?: Partial<RelaxParams>;
  /** Colours per component (hex numbers); defaults to the module's strand colours. */
  colours?: number[];
  height?: number;
  beads?: number;
  tube?: number;
  autoRotate?: boolean;
  /** Called a few times a second while the shape or the view changes. */
  onChange?: (curves: Vec3[][], view: Rotation) => void;
  /** Called after each batch of steps with the largest bead move (to show when it has settled). */
  onStep?: (info: { energy: number; moved: number; steps: number }) => void;
  /** Extra objects to add, rebuilt when `extraKey` changes (e.g. a Seifert surface). */
  extra?: (scene: THREE.Scene) => THREE.Object3D | null;
  extraKey?: string;
  /**
   * Scale the extra objects with the knot, so a surface given in the curves' own coordinates (a torus,
   * a companion's tube) stays on the knot as the view refits it. Curves should then be centred at the
   * origin. Off by default.
   */
  extraFollowsKnot?: boolean;
  ariaLabel?: string;
}

const RINGS_PER_BEAD = 3;
/** Frames of near-stillness after which the relaxation pauses. */
const STILL_FRAMES = 90;

/** Smooth closed Catmull–Rom curve through the beads of one component, flattened to xyz triples. */
function smoothRing(c: Chain, k: number, out: Float32Array | null): Float32Array {
  const a = c.starts[k], b = c.starts[k + 1];
  const n = b - a;
  const m = n * RINGS_PER_BEAD;
  const res = out && out.length === 3 * m ? out : new Float32Array(3 * m);
  const P = c.pos;
  for (let i = 0; i < n; i++) {
    const i0 = a + ((i - 1 + n) % n), i1 = a + i, i2 = a + ((i + 1) % n), i3 = a + ((i + 2) % n);
    for (let s = 0; s < RINGS_PER_BEAD; s++) {
      const t = s / RINGS_PER_BEAD, t2 = t * t, t3 = t2 * t;
      const w0 = -0.5 * t3 + t2 - 0.5 * t, w1 = 1.5 * t3 - 2.5 * t2 + 1, w2 = -1.5 * t3 + 2 * t2 + 0.5 * t, w3 = 0.5 * t3 - 0.5 * t2;
      const o = 3 * (i * RINGS_PER_BEAD + s);
      for (let d = 0; d < 3; d++) res[o + d] = w0 * P[3 * i0 + d] + w1 * P[3 * i1 + d] + w2 * P[3 * i2 + d] + w3 * P[3 * i3 + d];
    }
  }
  return res;
}

export const KnotViewer3D = forwardRef<KnotViewerHandle, KnotViewerProps>(function KnotViewer3D(
  { curves, relax = false, relaxSteps = 1200, draggable = true, params, colours, height = 380, beads = 140, tube = 0.1, autoRotate = false, onChange, onStep, extra, extraKey, extraFollowsKnot = false, ariaLabel },
  ref,
) {
  const containerRef = useRef<HTMLDivElement>(null);
  const chainRef = useRef<Chain | null>(null);
  const props = useRef({ relax, relaxSteps, draggable, params, colours, tube, autoRotate, onChange, onStep, extra, extraFollowsKnot });
  props.current = { relax, relaxSteps, draggable, params, colours, tube, autoRotate, onChange, onStep, extra, extraFollowsKnot };
  const api = useRef<{ rebuild: (c: Vec3[][]) => void; rebuildExtra: () => void; view: () => Rotation; setView: (y: number, p: number) => void } | null>(null);

  useImperativeHandle(ref, () => ({
    curves: () => (chainRef.current ? chainCurves(chainRef.current) : curves),
    view: () => api.current?.view() ?? [[1, 0, 0], [0, 1, 0], [0, 0, 1]],
    setView: (y, p) => api.current?.setView(y, p),
  }));

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const width = container.clientWidth || 360;
    const renderer = createRenderer(container, height, { antialias: true });
    if (!renderer) return () => removeFallback(container);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.domElement.style.touchAction = 'none';
    renderer.domElement.setAttribute('role', 'img');
    if (ariaLabel) renderer.domElement.setAttribute('aria-label', ariaLabel);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0a1a);
    const camera = new THREE.PerspectiveCamera(38, width / height, 0.05, 200);
    camera.position.set(0, 0, 9.5);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.minDistance = 4;
    controls.maxDistance = 20;
    controls.autoRotateSpeed = 0.9;

    scene.add(new THREE.HemisphereLight(0xbfe9ff, 0x1a1033, 0.9));
    const key = new THREE.DirectionalLight(0xffffff, 1.6);
    key.position.set(5, 7, 6);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0xa78bfa, 0.9);
    rim.position.set(-6, -3, -5);
    scene.add(rim);
    const fill = new THREE.PointLight(0x22d3ee, 0.8, 30);
    fill.position.set(-4, 5, 3);
    scene.add(fill);

    const knotGroup = new THREE.Group();
    // The chain grows or shrinks as it relaxes; scale the group so the knot keeps filling the view.
    const fit = (snap = false) => {
      const c = chainRef.current;
      if (!c) return;
      const target = (2.7 * Math.min(1, camera.aspect)) / Math.max(chainRadius(c), 1e-6);
      const s = snap ? target : knotGroup.scale.x + 0.08 * (target - knotGroup.scale.x);
      knotGroup.scale.setScalar(s);
    };
    scene.add(knotGroup);
    let meshes: THREE.Mesh[] = [];
    let rings: (Float32Array | null)[] = [];
    let extraObj: THREE.Object3D | null = null;

    const materialFor = (k: number) => {
      const hex = (props.current.colours ?? STRAND_HEX)[k % (props.current.colours ?? STRAND_HEX).length];
      return new THREE.MeshPhysicalMaterial({ color: hex, roughness: 0.28, metalness: 0.15, clearcoat: 0.8, clearcoatRoughness: 0.2, sheen: 0.3 });
    };

    const writeMeshes = () => {
      const c = chainRef.current;
      if (!c) return;
      for (let k = 0; k + 1 < c.starts.length; k++) {
        rings[k] = smoothRing(c, k, rings[k]);
        const m = meshes[k];
        const count = rings[k]!.length / 3;
        m.geometry = writeTube(m.geometry as THREE.BufferGeometry, rings[k]!, count, true, props.current.tube / knotGroup.scale.x, 12);
      }
    };

    // Steps since the curves last changed, and frames in a row in which the chain has barely moved.
    let steps = 0;
    let stillFrames = 0;
    let budget = 0;
    let wasRelaxing = false;
    // Set when the curves are replaced, so listeners hear about the new knot even if nothing moves.
    let curvesChanged = true;
    const rebuild = (cv: Vec3[][]) => {
      curvesChanged = true;
      steps = 0;
      stillFrames = 0;
      budget = props.current.relaxSteps;
      disposeObject3D(knotGroup);
      knotGroup.clear();
      const valid = cv.filter((c) => c.length >= 3);
      if (!valid.length) {
        chainRef.current = null;
        meshes = [];
        return;
      }
      chainRef.current = makeChain(valid, beads);
      recentre(chainRef.current);
      meshes = valid.map((_, k) => {
        const mesh = new THREE.Mesh(new THREE.BufferGeometry(), materialFor(k));
        knotGroup.add(mesh);
        return mesh;
      });
      rings = valid.map(() => null);
      fit(true);
      writeMeshes();
    };

    const rebuildExtra = () => {
      if (extraObj) {
        scene.remove(extraObj);
        disposeObject3D(extraObj);
        extraObj = null;
      }
      const make = props.current.extra;
      if (make) {
        extraObj = make(scene);
        if (extraObj) scene.add(extraObj);
      }
    };

    const view = (): Rotation => {
      camera.updateMatrixWorld();
      const e = camera.matrixWorld.elements;
      return [
        [e[0], e[1], e[2]],
        [e[4], e[5], e[6]],
        [e[8], e[9], e[10]],
      ];
    };
    const setView = (yaw: number, pitch: number) => {
      const r = camera.position.length();
      camera.position.set(r * Math.sin(yaw) * Math.cos(pitch), r * Math.sin(pitch), r * Math.cos(yaw) * Math.cos(pitch));
      camera.lookAt(0, 0, 0);
      controls.update();
      lastNotify = 0;
    };
    api.current = { rebuild, rebuildExtra, view, setView };
    rebuild(curves);
    rebuildExtra();

    // Dragging: grab the bead nearest the pointer ray and pull it across a plane facing the camera.
    const raycaster = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    let drag: { bead: number; plane: THREE.Plane; target: Vec3 } | null = null;
    const setNdc = (ev: PointerEvent) => {
      const r = renderer.domElement.getBoundingClientRect();
      ndc.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
    };
    const onDown = (ev: PointerEvent) => {
      const c = chainRef.current;
      if (!props.current.draggable || !c) return;
      setNdc(ev);
      raycaster.setFromCamera(ndc, camera);
      const hits = raycaster.intersectObjects(meshes, false);
      if (!hits.length) return;
      const p = hits[0].point.clone();
      const plane = new THREE.Plane().setFromNormalAndCoplanarPoint(camera.getWorldDirection(new THREE.Vector3()).negate(), p);
      p.divideScalar(knotGroup.scale.x);
      let best = 0, bestD = Infinity;
      for (let i = 0; i < c.pos.length / 3; i++) {
        const d = (c.pos[3 * i] - p.x) ** 2 + (c.pos[3 * i + 1] - p.y) ** 2 + (c.pos[3 * i + 2] - p.z) ** 2;
        if (d < bestD) {
          bestD = d;
          best = i;
        }
      }
      drag = { bead: best, plane, target: [p.x, p.y, p.z] };
      controls.enabled = false;
      renderer.domElement.setPointerCapture(ev.pointerId);
      ev.preventDefault();
    };
    const onMove = (ev: PointerEvent) => {
      if (!drag) return;
      setNdc(ev);
      raycaster.setFromCamera(ndc, camera);
      const hit = new THREE.Vector3();
      if (raycaster.ray.intersectPlane(drag.plane, hit)) {
        hit.divideScalar(knotGroup.scale.x);
        const lim = 6 / knotGroup.scale.x;
        drag.target = [Math.max(-lim, Math.min(lim, hit.x)), Math.max(-lim, Math.min(lim, hit.y)), Math.max(-lim, Math.min(lim, hit.z))];
      }
    };
    const onUp = (ev: PointerEvent) => {
      if (!drag) return;
      drag = null;
      budget = Math.max(budget, steps + 300);
      stillFrames = 0;
      controls.enabled = true;
      if (renderer.domElement.hasPointerCapture(ev.pointerId)) renderer.domElement.releasePointerCapture(ev.pointerId);
    };
    renderer.domElement.addEventListener('pointerdown', onDown);
    renderer.domElement.addEventListener('pointermove', onMove);
    renderer.domElement.addEventListener('pointerup', onUp);
    renderer.domElement.addEventListener('pointercancel', onUp);

    let visible = true;
    const stopObserving = observeVisibility(container, (v) => (visible = v));
    let frame = 0;
    let lastNotify = 0;
    let lastView = '';
    const scratch = { buf: undefined as Float64Array | undefined };
    const animate = (time: number) => {
      frame = requestAnimationFrame(animate);
      if (!visible) return;
      const c = chainRef.current;
      // A chain that has come to rest stops stepping (saving a phone's battery) until it is grabbed.
      // Switching the relaxation (back) on grants a fresh budget.
      if (props.current.relax && !wasRelaxing) budget = Math.max(budget, steps + props.current.relaxSteps);
      wasRelaxing = props.current.relax;
      const running = (props.current.relax && stillFrames < STILL_FRAMES && steps < budget) || drag !== null;
      if (c && running) {
        const p = { ...DEFAULT_RELAX, ...props.current.params };
        const start = performance.now();
        let info = { energy: 0, moved: 0, gap: 0 };
        let n = 0;
        if (!scratch.buf || scratch.buf.length !== c.pos.length) scratch.buf = new Float64Array(c.pos.length);
        // Spend at most ~7 ms a frame on physics.
        while (n < 24 && performance.now() - start < 7) {
          info = relaxStep(c, p, drag ? { bead: drag.bead, target: drag.target } : undefined, scratch.buf);
          n++;
        }
        steps += n;
        if (!drag) {
          recentre(c);
          fit();
        }
        writeMeshes();
        stillFrames = !drag && info.moved / c.spacing < 0.002 ? stillFrames + 1 : 0;
        props.current.onStep?.({ energy: info.energy, moved: info.moved / c.spacing, steps });
      } else if (c) {
        // The view eases towards fitting the knot; let it finish after the physics stops.
        const before = knotGroup.scale.x;
        fit();
        if (Math.abs(knotGroup.scale.x - before) > 1e-4 * before) writeMeshes();
      }
      if (extraObj && props.current.extraFollowsKnot) extraObj.scale.copy(knotGroup.scale);
      controls.autoRotate = props.current.autoRotate && !drag;
      controls.update();
      renderer.render(scene, camera);
      if (props.current.onChange && time - lastNotify > 250) {
        const v = view();
        const key = v.flat().map((x) => x.toFixed(3)).join();
        if (running || curvesChanged || key !== lastView) {
          lastView = key;
          curvesChanged = false;
          lastNotify = time;
          if (c) props.current.onChange(chainCurves(c), v);
        }
      }
    };
    frame = requestAnimationFrame(animate);

    const onResize = () => {
      const w = container.clientWidth || width;
      camera.aspect = w / height;
      camera.updateProjectionMatrix();
      renderer.setSize(w, height);
    };
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null;
    ro?.observe(container);
    window.addEventListener('resize', onResize);

    return () => {
      cancelAnimationFrame(frame);
      stopObserving();
      ro?.disconnect();
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('pointerdown', onDown);
      renderer.domElement.removeEventListener('pointermove', onMove);
      renderer.domElement.removeEventListener('pointerup', onUp);
      renderer.domElement.removeEventListener('pointercancel', onUp);
      controls.dispose();
      disposeObject3D(scene);
      renderer.dispose();
      if (renderer.domElement.parentNode === container) container.removeChild(renderer.domElement);
      api.current = null;
    };
    // Built once; later changes arrive through refs and the effects below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    api.current?.rebuild(curves);
  }, [curves]);

  useEffect(() => {
    api.current?.rebuildExtra();
  }, [extraKey]);

  return <div ref={containerRef} className="w-full overflow-hidden" style={{ height, cursor: draggable ? 'grab' : undefined }} />;
});
