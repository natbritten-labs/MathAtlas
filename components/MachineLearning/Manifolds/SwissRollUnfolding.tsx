'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Pause, Play, RotateCcw } from 'lucide-react';
import {
  generateSwissRoll,
  pca,
  pcaProject,
  spectrumColor,
  swissRollUnfoldedXY,
  type SwissRollPoint,
} from '@/lib/machine-learning/manifolds';
import { ActionButton, RangeInput, ToggleButton } from '@/components/shared/DemoControls';

const TMIN = 1.5 * Math.PI;
const TMAX = 4.5 * Math.PI;
const HEIGHT = 8;
const SAMPLES = 600;

type Mode = 'roll' | 'unfold' | 'pca';

interface SceneRef {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  controls: OrbitControls;
  positions: THREE.BufferAttribute;
  geometry: THREE.BufferGeometry;
  animationId: number | null;
}

export function SwissRollUnfolding({ className = '' }: { className?: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<SceneRef | null>(null);

  const [mode, setMode] = useState<Mode>('roll');
  const [progress, setProgress] = useState(0); // 0 = ambient, 1 = target embedding
  const [animating, setAnimating] = useState(false);
  const [autoRotate, setAutoRotate] = useState(true);

  // Build the dataset once. The seed is fixed → identical cloud across renders.
  const points = useMemo<SwissRollPoint[]>(
    () =>
      generateSwissRoll({
        count: SAMPLES,
        tMin: TMIN,
        tMax: TMAX,
        heightMin: -HEIGHT,
        heightMax: HEIGHT,
        noise: 0.1,
        seed: 7,
      }),
    []
  );

  // Pre-compute the PCA projection of the *ambient* coordinates onto the top
  // two principal axes. We then map those 2D coords back into the same
  // visualization box so we can morph between configurations.
  const pcaProjection = useMemo<[number, number][]>(() => {
    const data = points.map((p) => [p.position[0], p.position[1], p.position[2]]);
    const result = pca(data, 2, 60);
    return data.map((d) => {
      const c = pcaProject(d, result);
      return [c[0], c[1]];
    });
  }, [points]);

  // Pre-compute unfolded coords (t-arc-length, h).
  const unfolded = useMemo<[number, number][]>(
    () => points.map((p) => swissRollUnfoldedXY(p, TMIN)),
    [points]
  );

  // Determine target positions for the current mode.
  const targetFor = useCallback(
    (i: number, m: Mode): [number, number, number] => {
      const p = points[i];
      if (m === 'roll') return p.position;
      if (m === 'unfold') {
        // Center & rescale so it fits roughly the same bounding box as the roll
        const [ux, uy] = unfolded[i];
        // The arc length runs roughly 0..120; squeeze to ~24 to match Y range.
        const x = (ux / 120) * 24 - 12;
        const y = uy;
        return [x, y, 0];
      }
      // PCA: 2D linear projection mapped into the XZ plane for visibility.
      const [px, pz] = pcaProjection[i];
      return [px, 0, pz];
    },
    [points, unfolded, pcaProjection]
  );

  // Apply current progress + mode to the buffer geometry.
  const updatePositions = useCallback(() => {
    const ref = sceneRef.current;
    if (!ref) return;
    const arr = ref.positions.array as Float32Array;
    for (let i = 0; i < points.length; i++) {
      const t = progress;
      let pos: [number, number, number];
      if (mode === 'roll') {
        pos = points[i].position;
      } else if (mode === 'unfold') {
        // Geodesic interpolation toward unfolded target.
        const target = targetFor(i, 'unfold');
        const orig = points[i].position;
        pos = [
          orig[0] + (target[0] - orig[0]) * t,
          orig[1] + (target[1] - orig[1]) * t,
          orig[2] + (target[2] - orig[2]) * t,
        ];
      } else {
        // PCA — linear projection morph.
        const target = targetFor(i, 'pca');
        const orig = points[i].position;
        pos = [
          orig[0] + (target[0] - orig[0]) * t,
          orig[1] + (target[1] - orig[1]) * t,
          orig[2] + (target[2] - orig[2]) * t,
        ];
      }
      arr[i * 3] = pos[0];
      arr[i * 3 + 1] = pos[1];
      arr[i * 3 + 2] = pos[2];
    }
    ref.positions.needsUpdate = true;
    ref.geometry.computeBoundingSphere();
  }, [mode, progress, points, targetFor]);

  // Init scene once.
  useEffect(() => {
    if (!containerRef.current) return;
    const mount = containerRef.current;
    const width = mount.clientWidth;
    const height = 440;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0a1a);

    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 1000);
    camera.position.set(22, 14, 26);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    mount.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xffffff, 0.6));
    const dir = new THREE.DirectionalLight(0xffffff, 0.6);
    dir.position.set(5, 10, 7);
    scene.add(dir);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.35;

    // Geometry
    const geometry = new THREE.BufferGeometry();
    const positionsArr = new Float32Array(points.length * 3);
    const colorsArr = new Float32Array(points.length * 3);
    for (let i = 0; i < points.length; i++) {
      positionsArr[i * 3] = points[i].position[0];
      positionsArr[i * 3 + 1] = points[i].position[1];
      positionsArr[i * 3 + 2] = points[i].position[2];
      const c = new THREE.Color(spectrumColor(points[i].color));
      colorsArr[i * 3] = c.r;
      colorsArr[i * 3 + 1] = c.g;
      colorsArr[i * 3 + 2] = c.b;
    }
    const positions = new THREE.BufferAttribute(positionsArr, 3);
    geometry.setAttribute('position', positions);
    geometry.setAttribute('color', new THREE.BufferAttribute(colorsArr, 3));

    const material = new THREE.PointsMaterial({
      size: 0.45,
      vertexColors: true,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
    });
    const cloud = new THREE.Points(geometry, material);
    scene.add(cloud);

    // Subtle reference axes
    const axes = new THREE.AxesHelper(6);
    (axes.material as THREE.Material).transparent = true;
    (axes.material as THREE.Material).opacity = 0.1;
    scene.add(axes);

    sceneRef.current = {
      scene,
      camera,
      renderer,
      controls,
      positions,
      geometry,
      animationId: null,
    };

    const animate = () => {
      if (!sceneRef.current) return;
      sceneRef.current.animationId = requestAnimationFrame(animate);
      sceneRef.current.controls.update();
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
      if (sceneRef.current?.animationId) cancelAnimationFrame(sceneRef.current.animationId);
      mount.removeChild(renderer.domElement);
      geometry.dispose();
      material.dispose();
      renderer.dispose();
      sceneRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Push autoRotate changes into controls.
  useEffect(() => {
    if (!sceneRef.current) return;
    sceneRef.current.controls.autoRotate = autoRotate;
  }, [autoRotate]);

  // Apply position updates whenever mode/progress changes.
  useEffect(() => {
    updatePositions();
  }, [updatePositions]);

  // Animate the slider when "Animate" is pressed.
  useEffect(() => {
    if (!animating) return;
    let id: number;
    const step = () => {
      setProgress((p) => {
        const next = p + 0.012;
        if (next >= 1) {
          setAnimating(false);
          return 1;
        }
        return next;
      });
      id = requestAnimationFrame(step);
    };
    id = requestAnimationFrame(step);
    return () => cancelAnimationFrame(id);
  }, [animating]);

  const onModeChange = (m: Mode) => {
    setMode(m);
    setProgress(0);
    setAnimating(false);
  };

  const reset = () => {
    setProgress(0);
    setAnimating(false);
  };

  return (
    <div className={`bg-gray-900 rounded-xl p-4 border border-gray-800 ${className}`}>
      <div className="flex flex-wrap gap-2 mb-3">
        {(['roll', 'unfold', 'pca'] as const).map((m) => (
          <ToggleButton
            pressed={mode === m}
            onPressedChange={() => onModeChange(m)}
            tone="teal"
            key={m}
          >
            {m === 'roll' && 'Ambient (3D Swiss roll)'}
            {m === 'unfold' && 'Unfold (geodesic 2D)'}
            {m === 'pca' && 'PCA (best linear 2D)'}
          </ToggleButton>
        ))}
      </div>

      <p className="text-xs text-gray-400 mb-3 italic">
        {mode === 'roll' &&
          'A 600-point cloud sampled near a 2D manifold rolled up in 3D. Drag to rotate; the spiral colors mark the intrinsic spiral coordinate.'}
        {mode === 'unfold' &&
          'Slide the bar to unroll the manifold along its arc length. Same colors, same neighbors — now laid flat in their true 2D parametrization.'}
        {mode === 'pca' &&
          'PCA picks the best 2D linear subspace by variance. Watch the colors mash together — linear projection cannot uncurl.'}
      </p>

      <div
        ref={containerRef}
        className="w-full rounded-md overflow-hidden border border-gray-800"
        style={{ height: 440 }}
      />

      <div className="mt-3 flex flex-wrap items-center gap-3">
        <ActionButton
          primary
          tone="teal"
          size="default"
          onClick={() => {
            if (progress >= 1) setProgress(0);
            setAnimating((a) => !a);
          }}
          className="gap-2"
        >
          {animating ? <Pause size={14} /> : <Play size={14} />}
          {animating ? 'Pause' : mode === 'roll' ? 'No animation' : 'Animate'}
        </ActionButton>
        <ActionButton onClick={reset} size="default" className="gap-2">
          <RotateCcw size={14} />
          Reset
        </ActionButton>
        <ActionButton onClick={() => setAutoRotate((r) => !r)} size="default">
          {autoRotate ? 'Stop spin' : 'Auto spin'}
        </ActionButton>

        <label className="flex items-center gap-2 text-xs text-gray-300 ml-auto">
          <span className="font-mono">progress</span>
          <RangeInput
            min={0}
            max={1}
            step={0.01}
            value={progress}
            onChange={(e) => {
              setProgress(parseFloat(e.target.value));
              setAnimating(false);
            }}
            disabled={mode === 'roll'}
            className="w-40 disabled:opacity-30"
          />
          <span className="font-mono w-10 text-right">{progress.toFixed(2)}</span>
        </label>
      </div>

      <p className="mt-3 text-xs text-gray-500 leading-relaxed">
        The intrinsic dimension of this cloud is <strong>two</strong>, even though it lives
        in three. Switch to <em>Unfold</em> and animate: the geodesic embedding flattens the
        roll into its true 2D parameter plane. Switch to <em>PCA</em> and watch the linear
        method fail — it can only collapse the roll along axes, not uncurl it.
      </p>
    </div>
  );
}
