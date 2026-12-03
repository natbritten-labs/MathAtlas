'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Pause, Play, RotateCcw } from 'lucide-react';
import {
  projectOntoCurve,
  sampleToyManifold,
  TOY_CURVE,
  type Vec3,
} from '@/lib/machine-learning/manifolds';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

const POINT_COUNT = 240;

interface SceneRef {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  controls: OrbitControls;
  curve: THREE.Line;
  cursor: THREE.Mesh;
  cursorRing: THREE.Mesh;
  trace: THREE.Line;
  traceArr: Float32Array;
  traceCount: number;
  animationId: number | null;
}

export function AutoencoderLatentSpace({ className = '' }: { className?: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<SceneRef | null>(null);

  const [latent, setLatent] = useState(0);
  const [autoSweep, setAutoSweep] = useState(false);
  const sweepDirRef = useRef(1);

  // Sample noisy training cloud once.
  const trainingRef = useRef<{ points: Vec3[]; latents: number[] } | null>(null);
  if (!trainingRef.current) {
    trainingRef.current = sampleToyManifold(POINT_COUNT, 0.18, 5);
  }
  const training = trainingRef.current;

  // For the demo, the user can pick a sample to "encode then decode".
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const projection =
    hoveredIdx !== null
      ? projectOntoCurve(training.points[hoveredIdx], TOY_CURVE)
      : null;

  // Init scene once.
  useEffect(() => {
    if (!containerRef.current) return;
    const mount = containerRef.current;
    const width = mount.clientWidth;
    const height = 420;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x050510);

    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 1000);
    camera.position.set(5, 4, 6);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    mount.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xffffff, 0.55));
    const dir = new THREE.DirectionalLight(0xffffff, 0.7);
    dir.position.set(5, 8, 6);
    scene.add(dir);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.5;

    // Training cloud (small spheres for interactivity)
    const cloudGroup = new THREE.Group();
    const sharedGeom = new THREE.SphereGeometry(0.08, 8, 8);
    training.points.forEach((p, i) => {
      const t = (training.latents[i] - TOY_CURVE.zMin) / (TOY_CURVE.zMax - TOY_CURVE.zMin);
      const color = new THREE.Color().setHSL(0.5 - 0.2 * t, 0.7, 0.55);
      const mat = new THREE.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: 0.25,
        transparent: true,
        opacity: 0.78,
      });
      const m = new THREE.Mesh(sharedGeom, mat);
      m.position.set(p[0], p[1], p[2]);
      m.userData.idx = i;
      cloudGroup.add(m);
    });
    scene.add(cloudGroup);

    // Decoded curve — the manifold the autoencoder learned
    const curvePoints: THREE.Vector3[] = [];
    const N = 240;
    for (let i = 0; i <= N; i++) {
      const z = TOY_CURVE.zMin + ((TOY_CURVE.zMax - TOY_CURVE.zMin) * i) / N;
      const p = TOY_CURVE.decode(z);
      curvePoints.push(new THREE.Vector3(p[0], p[1], p[2]));
    }
    const curveGeom = new THREE.BufferGeometry().setFromPoints(curvePoints);
    const curveMat = new THREE.LineBasicMaterial({ color: 0x14b8a6, linewidth: 2 });
    const curve = new THREE.Line(curveGeom, curveMat);
    scene.add(curve);

    // Cursor — the decoded point at current latent
    const cursorGeom = new THREE.SphereGeometry(0.16, 24, 24);
    const cursorMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xfacc15,
      emissiveIntensity: 0.6,
    });
    const cursor = new THREE.Mesh(cursorGeom, cursorMat);
    scene.add(cursor);

    const ringGeom = new THREE.RingGeometry(0.22, 0.28, 36);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.7,
    });
    const cursorRing = new THREE.Mesh(ringGeom, ringMat);
    scene.add(cursorRing);

    // Trace — last positions of the cursor as the latent slides
    const traceArr = new Float32Array(360 * 3);
    const traceGeom = new THREE.BufferGeometry();
    traceGeom.setAttribute('position', new THREE.BufferAttribute(traceArr, 3));
    traceGeom.setDrawRange(0, 0);
    const traceMat = new THREE.LineBasicMaterial({
      color: 0xfde68a,
      transparent: true,
      opacity: 0.6,
    });
    const trace = new THREE.Line(traceGeom, traceMat);
    scene.add(trace);

    // Subtle grid floor for orientation
    const grid = new THREE.GridHelper(8, 8, 0x223344, 0x111122);
    grid.position.y = -2;
    scene.add(grid);

    sceneRef.current = {
      scene,
      camera,
      renderer,
      controls,
      curve,
      cursor,
      cursorRing,
      trace,
      traceArr,
      traceCount: 0,
      animationId: null,
    };

    // Hover/click pick on training cloud
    const raycaster = new THREE.Raycaster();
    raycaster.params.Points = { threshold: 0.15 };
    const mouse = new THREE.Vector2();
    const onMove = (ev: MouseEvent) => {
      if (!sceneRef.current) return;
      const rect = renderer.domElement.getBoundingClientRect();
      mouse.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(mouse, sceneRef.current.camera);
      const hits = raycaster.intersectObjects(cloudGroup.children, false);
      if (hits.length) {
        const idx = hits[0].object.userData.idx as number;
        setHoveredIdx(idx);
      } else {
        setHoveredIdx((cur) => (cur === null ? cur : null));
      }
    };
    renderer.domElement.addEventListener('pointermove', onMove);

    const animate = () => {
      if (!sceneRef.current) return;
      sceneRef.current.animationId = requestAnimationFrame(animate);
      sceneRef.current.controls.update();
      // keep cursor ring facing camera
      sceneRef.current.cursorRing.lookAt(sceneRef.current.camera.position);
      sceneRef.current.renderer.render(sceneRef.current.scene, sceneRef.current.camera);
    };
    animate();

    const onResize = () => {
      if (!containerRef.current || !sceneRef.current) return;
      const w = containerRef.current.clientWidth;
      sceneRef.current.camera.aspect = w / height;
      sceneRef.current.camera.updateProjectionMatrix();
      sceneRef.current.renderer.setSize(w, height);
    };
    window.addEventListener('resize', onResize);

    return () => {
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('pointermove', onMove);
      if (sceneRef.current?.animationId) cancelAnimationFrame(sceneRef.current.animationId);
      cloudGroup.children.forEach((c) => {
        if (c instanceof THREE.Mesh) {
          (c.material as THREE.Material).dispose();
        }
      });
      sharedGeom.dispose();
      cursorGeom.dispose();
      cursorMat.dispose();
      ringGeom.dispose();
      ringMat.dispose();
      curveGeom.dispose();
      curveMat.dispose();
      traceGeom.dispose();
      traceMat.dispose();
      mount.removeChild(renderer.domElement);
      renderer.dispose();
      sceneRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Update cursor + trace when latent changes.
  const updateCursor = useCallback((z: number) => {
    const ref = sceneRef.current;
    if (!ref) return;
    const p = TOY_CURVE.decode(z);
    ref.cursor.position.set(p[0], p[1], p[2]);
    ref.cursorRing.position.set(p[0], p[1], p[2]);
    // Append to trace
    if (ref.traceCount < ref.traceArr.length / 3) {
      const i = ref.traceCount;
      ref.traceArr[i * 3] = p[0];
      ref.traceArr[i * 3 + 1] = p[1];
      ref.traceArr[i * 3 + 2] = p[2];
      ref.traceCount++;
      ref.trace.geometry.setDrawRange(0, ref.traceCount);
      (ref.trace.geometry.getAttribute('position') as THREE.BufferAttribute).needsUpdate = true;
    }
  }, []);

  useEffect(() => {
    updateCursor(latent);
  }, [latent, updateCursor]);

  // Auto sweep
  useEffect(() => {
    if (!autoSweep) return;
    let id: number;
    const tick = () => {
      setLatent((z) => {
        let next = z + 0.018 * sweepDirRef.current;
        if (next >= TOY_CURVE.zMax) {
          next = TOY_CURVE.zMax;
          sweepDirRef.current = -1;
        } else if (next <= TOY_CURVE.zMin) {
          next = TOY_CURVE.zMin;
          sweepDirRef.current = 1;
        }
        return next;
      });
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [autoSweep]);

  const reset = () => {
    setAutoSweep(false);
    setLatent(0);
    if (sceneRef.current) {
      sceneRef.current.traceCount = 0;
      sceneRef.current.trace.geometry.setDrawRange(0, 0);
    }
  };

  return (
    <div className={`bg-gray-900 rounded-xl p-4 border border-gray-800 ${className}`}>
      <p className="text-xs text-gray-400 mb-3 italic">
        A noisy 1D curve drawn in 3D. The teal line is the manifold a 1D-bottleneck
        autoencoder learned. Slide the latent z to walk along it; hover any noisy training
        point to see where the encoder would project it.
      </p>

      <div
        ref={containerRef}
        className="w-full rounded-md overflow-hidden border border-gray-800 cursor-crosshair"
        style={{ height: 420 }}
      />

      <div className="mt-3 flex flex-wrap items-center gap-3">
        <ActionButton
          primary
          tone="teal"
          size="default"
          onClick={() => setAutoSweep((s) => !s)}
          className="gap-2"
        >
          {autoSweep ? <Pause size={14} /> : <Play size={14} />}
          {autoSweep ? 'Pause sweep' : 'Sweep latent'}
        </ActionButton>
        <ActionButton onClick={reset} size="default" className="gap-2">
          <RotateCcw size={14} />
          Reset
        </ActionButton>

        <label className="flex items-center gap-2 text-xs text-gray-300 ml-auto">
          <span className="font-mono">latent z</span>
          <RangeInput
            min={TOY_CURVE.zMin}
            max={TOY_CURVE.zMax}
            step={0.02}
            value={latent}
            onChange={(e) => {
              setAutoSweep(false);
              setLatent(parseFloat(e.target.value));
            }}
            className="w-44"
          />
          <span className="font-mono w-16 text-right">{latent.toFixed(2)}</span>
        </label>
      </div>

      <div className="mt-4 grid grid-cols-2 md:grid-cols-3 gap-2 text-xs text-gray-300 font-mono">
        <div className="bg-gray-800/60 rounded p-2">
          <div className="text-[10px] text-gray-500 uppercase tracking-wide">decoded x</div>
          <div className="text-teal-300">{TOY_CURVE.decode(latent)[0].toFixed(3)}</div>
        </div>
        <div className="bg-gray-800/60 rounded p-2">
          <div className="text-[10px] text-gray-500 uppercase tracking-wide">decoded y</div>
          <div className="text-teal-300">{TOY_CURVE.decode(latent)[1].toFixed(3)}</div>
        </div>
        <div className="bg-gray-800/60 rounded p-2">
          <div className="text-[10px] text-gray-500 uppercase tracking-wide">decoded z</div>
          <div className="text-teal-300">{TOY_CURVE.decode(latent)[2].toFixed(3)}</div>
        </div>
        {projection && (
          <div className="bg-amber-900/30 rounded p-2 col-span-2 md:col-span-3 border border-amber-700/40">
            <div className="text-[10px] text-amber-300 uppercase tracking-wide">
              hovered training point → encoded latent
            </div>
            <div className="text-amber-200">
              z &asymp; {projection.z.toFixed(3)} &nbsp;|&nbsp; reconstruction error &asymp;{' '}
              {Math.sqrt(
                (projection.projection[0] - training.points[hoveredIdx!][0]) ** 2 +
                  (projection.projection[1] - training.points[hoveredIdx!][1]) ** 2 +
                  (projection.projection[2] - training.points[hoveredIdx!][2]) ** 2
              ).toFixed(3)}
            </div>
          </div>
        )}
      </div>

      <p className="mt-3 text-xs text-gray-500 leading-relaxed">
        The bottleneck forces the network to discover a single coordinate that explains the
        data. Decoding that coordinate traces out the learned manifold. The training cloud is
        noisy — the autoencoder strips the noise off and recovers the curve underneath.
      </p>
    </div>
  );
}
