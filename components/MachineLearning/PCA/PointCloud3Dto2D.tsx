'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  covariance3,
  jacobiEigen,
  makeEllipsoidCloud,
  mean3,
} from '@/lib/machine-learning/pca';
import { ActionButton } from '@/components/shared/DemoControls';

const HEIGHT = 460;
const N_POINTS = 220;
const PC_COLORS = [0x2dd4bf, 0xa78bfa, 0xfb7185]; // teal, violet, rose

export function PointCloud3Dto2D({ className = '' }: { className?: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    controls: OrbitControls;
    pointsObj: THREE.Points | null;
    arrows: THREE.ArrowHelper[];
    plane: THREE.Mesh | null;
    animationId: number | null;
  } | null>(null);

  const [projected, setProjected] = useState(false);
  // Animation progress: 0 = original 3D, 1 = fully projected onto PC1-PC2 plane
  const progressRef = useRef(0);

  // Generate one cloud and compute its PCA once
  const data = useMemo(() => {
    const cloud = makeEllipsoidCloud(N_POINTS, [4, 1.6, 0.6], [0.6, 0.4, 0.3]);
    const center = mean3(cloud);
    const cov = covariance3(cloud);
    const { values, vectors } = jacobiEigen(cov);
    return { cloud, center, values, vectors };
  }, []);

  // Build scene once on mount
  useEffect(() => {
    if (!containerRef.current) return;
    const mount = containerRef.current;
    const width = mount.clientWidth;
    const height = HEIGHT;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x050510);
    scene.fog = new THREE.FogExp2(0x050510, 0.03);

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 200);
    camera.position.set(8, 6, 12);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    mount.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xffffff, 0.6));
    const dir = new THREE.DirectionalLight(0xffffff, 0.8);
    dir.position.set(5, 8, 5);
    scene.add(dir);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;

    // Faint axes
    const axes = new THREE.AxesHelper(2);
    (axes.material as THREE.LineBasicMaterial).transparent = true;
    (axes.material as THREE.LineBasicMaterial).opacity = 0.25;
    scene.add(axes);

    sceneRef.current = {
      scene,
      camera,
      renderer,
      controls,
      pointsObj: null,
      arrows: [],
      plane: null,
      animationId: null,
    };

    const animate = () => {
      const ref = sceneRef.current;
      if (!ref) return;
      ref.animationId = requestAnimationFrame(animate);
      ref.controls.update();
      ref.renderer.render(ref.scene, ref.camera);
    };
    animate();

    const handleResize = () => {
      if (!containerRef.current || !sceneRef.current) return;
      const w = containerRef.current.clientWidth;
      sceneRef.current.camera.aspect = w / height;
      sceneRef.current.camera.updateProjectionMatrix();
      sceneRef.current.renderer.setSize(w, height);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      if (sceneRef.current?.animationId) cancelAnimationFrame(sceneRef.current.animationId);
      try {
        mount.removeChild(renderer.domElement);
      } catch {
        /* already detached */
      }
      renderer.dispose();
      sceneRef.current = null;
    };
  }, []);

  // Build / rebuild geometry whenever data changes (just once here)
  useEffect(() => {
    const ref = sceneRef.current;
    if (!ref) return;

    // Remove previous
    if (ref.pointsObj) {
      ref.scene.remove(ref.pointsObj);
      ref.pointsObj.geometry.dispose();
      (ref.pointsObj.material as THREE.Material).dispose();
      ref.pointsObj = null;
    }
    for (const a of ref.arrows) ref.scene.remove(a);
    ref.arrows = [];
    if (ref.plane) {
      ref.scene.remove(ref.plane);
      ref.plane.geometry.dispose();
      (ref.plane.material as THREE.Material).dispose();
      ref.plane = null;
    }

    // Build the points geometry. We store both the original positions and the
    // fully-projected positions (onto PC1-PC2 plane) so animation can lerp.
    const { cloud, center, values, vectors } = data;
    const n = cloud.length;
    const original = new Float32Array(n * 3);
    const projectedArr = new Float32Array(n * 3);

    const v1 = vectors[0];
    const v2 = vectors[1];

    for (let i = 0; i < n; i++) {
      const p = cloud[i];
      original[i * 3] = p[0];
      original[i * 3 + 1] = p[1];
      original[i * 3 + 2] = p[2];

      // Project onto plane through center spanned by v1, v2.
      const dx = p[0] - center[0];
      const dy = p[1] - center[1];
      const dz = p[2] - center[2];
      const a1 = dx * v1[0] + dy * v1[1] + dz * v1[2];
      const a2 = dx * v2[0] + dy * v2[1] + dz * v2[2];
      const px = center[0] + a1 * v1[0] + a2 * v2[0];
      const py = center[1] + a1 * v1[1] + a2 * v2[1];
      const pz = center[2] + a1 * v1[2] + a2 * v2[2];
      projectedArr[i * 3] = px;
      projectedArr[i * 3 + 1] = py;
      projectedArr[i * 3 + 2] = pz;
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(original.slice(), 3));
    geom.userData = { original, projected: projectedArr };

    const mat = new THREE.PointsMaterial({
      color: 0x5eead4,
      size: 0.12,
      transparent: true,
      opacity: 0.9,
      sizeAttenuation: true,
    });
    const points = new THREE.Points(geom, mat);
    ref.scene.add(points);
    ref.pointsObj = points;

    // Principal axes — three arrows from the centroid, colored by PC index, length ∝ √λ
    const centerVec = new THREE.Vector3(center[0], center[1], center[2]);
    for (let k = 0; k < 3; k++) {
      const sigma = Math.sqrt(Math.max(0, values[k]));
      const dirVec = new THREE.Vector3(vectors[k][0], vectors[k][1], vectors[k][2]).normalize();
      const len = Math.max(0.4, 2 * sigma);
      const arrow = new THREE.ArrowHelper(dirVec, centerVec, len, PC_COLORS[k], 0.25, 0.15);
      ref.scene.add(arrow);
      ref.arrows.push(arrow);
    }

    // The PC1-PC2 plane (a translucent quad spanning ~3σ in each direction)
    const planeGeom = new THREE.PlaneGeometry(
      Math.max(2, 4 * Math.sqrt(values[0])),
      Math.max(2, 4 * Math.sqrt(values[1]))
    );
    const planeMat = new THREE.MeshBasicMaterial({
      color: 0x14b8a6,
      transparent: true,
      opacity: 0.0, // hidden until projection animates
      side: THREE.DoubleSide,
    });
    const plane = new THREE.Mesh(planeGeom, planeMat);
    // Orient the plane so its local +X is v1 and +Y is v2.
    const v1v = new THREE.Vector3(v1[0], v1[1], v1[2]).normalize();
    const v2v = new THREE.Vector3(v2[0], v2[1], v2[2]).normalize();
    const v3v = new THREE.Vector3().crossVectors(v1v, v2v).normalize();
    const m = new THREE.Matrix4().makeBasis(v1v, v2v, v3v);
    plane.quaternion.setFromRotationMatrix(m);
    plane.position.copy(centerVec);
    ref.scene.add(plane);
    ref.plane = plane;
  }, [data]);

  // Animate between original and projected as `projected` toggles
  useEffect(() => {
    const targetProgress = projected ? 1 : 0;
    let raf: number;
    const tick = () => {
      const ref = sceneRef.current;
      if (!ref || !ref.pointsObj) return;
      const cur = progressRef.current;
      const delta = targetProgress - cur;
      const next = cur + delta * 0.08;
      progressRef.current = Math.abs(delta) < 0.001 ? targetProgress : next;

      // Update positions: lerp original -> projected
      const t = progressRef.current;
      const geom = ref.pointsObj.geometry as THREE.BufferGeometry;
      const positions = geom.attributes.position as THREE.BufferAttribute;
      const original = geom.userData.original as Float32Array;
      const projectedArr = geom.userData.projected as Float32Array;
      for (let i = 0; i < positions.count * 3; i++) {
        positions.array[i] = original[i] * (1 - t) + projectedArr[i] * t;
      }
      positions.needsUpdate = true;

      // Plane fades in
      if (ref.plane) {
        (ref.plane.material as THREE.MeshBasicMaterial).opacity = 0.18 * t;
      }

      if (Math.abs(targetProgress - progressRef.current) > 0.001) {
        raf = requestAnimationFrame(tick);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [projected]);

  const totalVar = data.values[0] + data.values[1] + data.values[2];
  const ratios = data.values.map((v) => v / Math.max(1e-9, totalVar));
  const top2Kept = (ratios[0] + ratios[1]) * 100;

  return (
    <div className={`bg-gray-900 rounded-xl p-4 border border-gray-800 ${className}`}>
      <p className="text-xs text-gray-400 mb-3 italic">
        A 3D point cloud shaped like an elongated ellipsoid. The three colored arrows are
        the principal axes — eigenvectors of the 3×3 covariance matrix, sorted by eigenvalue.
        Drag to orbit. Toggle the projection to collapse the cloud onto the PC1-PC2 plane.
      </p>

      <div
        ref={containerRef}
        className="w-full rounded-lg border border-gray-700 overflow-hidden"
        style={{ height: HEIGHT }}
      />

      <div className="mt-3 flex flex-wrap items-center gap-3">
        <ActionButton primary tone="teal" size="default" onClick={() => setProjected((p) => !p)}>
          {projected ? 'Restore 3D cloud' : 'Project onto PC1-PC2 plane'}
        </ActionButton>
        <div className="ml-auto text-xs text-gray-400 font-mono">
          top-2 PCs preserve <span className="text-teal-300">{top2Kept.toFixed(1)}%</span> of variance
        </div>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2 text-xs">
        {(['PC1', 'PC2', 'PC3'] as const).map((label, k) => (
          <div key={label} className="bg-gray-800 rounded-md p-3">
            <div className="flex items-center gap-2 mb-1">
              <span
                className="inline-block w-3 h-3 rounded"
                style={{ background: '#' + PC_COLORS[k].toString(16).padStart(6, '0') }}
              />
              <span className="text-gray-200">{label}</span>
            </div>
            <div className="font-mono text-gray-300">
              λ = {data.values[k].toFixed(3)}
            </div>
            <div className="text-gray-500">
              {(ratios[k] * 100).toFixed(1)}% variance
            </div>
          </div>
        ))}
      </div>

      <p className="mt-3 text-xs text-gray-500 leading-relaxed">
        Optimal linear dimensionality reduction means: of all linear maps from R³ → R², the
        projection onto PC1 and PC2 loses the least variance. The third eigenvalue is the
        variance you throw away when you collapse onto that plane.
      </p>
    </div>
  );
}
