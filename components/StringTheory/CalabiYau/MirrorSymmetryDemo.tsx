'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  buildCalabiYau,
  updateCalabiYauProjection,
  disposeCalabiYau,
} from './calabiYauGeometry';
import { HodgeDiamond } from './HodgeDiamond';
import { ActionButton } from '@/components/shared/DemoControls';

const SEPARATION = 3.1;

/**
 * Mirror symmetry: the quintic (h11 = 1, h21 = 101) next to its mirror
 * (h11 = 101, h21 = 1). Toggling the swap sends each manifold across to the
 * other side while the Hodge diamond entries visibly exchange.
 */
export function MirrorSymmetryDemo() {
  const containerRef = useRef<HTMLDivElement>(null);
  const animRef = useRef<number>(0);

  const [swapped, setSwapped] = useState(false);
  const [flash, setFlash] = useState(false);

  // Swap animation progress target, read in the animation loop
  const swapTargetRef = useRef(0);

  const handleSwap = useCallback(() => {
    setSwapped((prev) => {
      swapTargetRef.current = prev ? 0 : 1;
      return !prev;
    });
    setFlash(true);
    window.setTimeout(() => setFlash(false), 1200);
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x030712);

    const width = container.clientWidth || 700;
    const height = 380;

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(0, 2.2, 8.2);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.minDistance = 5;
    controls.maxDistance = 16;

    scene.add(new THREE.AmbientLight(0x404060, 0.8));
    const dirLight = new THREE.DirectionalLight(0xffffff, 0.6);
    dirLight.position.set(4, 8, 6);
    scene.add(dirLight);
    const indigoLight = new THREE.PointLight(0x6366f1, 10, 30);
    indigoLight.position.set(-4, 2, 3);
    scene.add(indigoLight);
    const cyanLight = new THREE.PointLight(0x22d3ee, 10, 30);
    cyanLight.position.set(4, 2, 3);
    scene.add(cyanLight);

    // The quintic and its mirror: same family, parity-flipped with a shifted
    // palette and a different 4D→3D projection angle so they read as partners
    // rather than copies.
    const quintic = buildCalabiYau({ n: 5, resolution: 16, scale: 1.05 });
    updateCalabiYauProjection(quintic, 0.65);
    const mirror = buildCalabiYau({
      n: 5,
      resolution: 16,
      scale: 1.05,
      hueShift: 0.14,
      mirrorX: true,
    });
    updateCalabiYauProjection(mirror, 2.1);

    const makeMaterial = () =>
      new THREE.MeshPhongMaterial({
        vertexColors: true,
        side: THREE.DoubleSide,
        shininess: 80,
        specular: new THREE.Color(0x8899ff),
        emissive: new THREE.Color(0x1e1b4b),
        emissiveIntensity: 0.3,
      });
    const quinticMat = makeMaterial();
    const mirrorMat = makeMaterial();

    const quinticMesh = new THREE.Mesh(quintic.geometry, quinticMat);
    quinticMesh.position.x = -SEPARATION;
    scene.add(quinticMesh);

    const mirrorMesh = new THREE.Mesh(mirror.geometry, mirrorMat);
    mirrorMesh.position.x = SEPARATION;
    scene.add(mirrorMesh);

    let progress = 0; // eased swap progress, 0 = home, 1 = swapped
    let elapsed = 0;
    const dt = 1 / 60;

    const animate = () => {
      elapsed += dt;

      // Ease toward the swap target; arc through z so the meshes pass around
      // each other instead of through each other
      progress += (swapTargetRef.current - progress) * 0.06;
      const theta = progress * Math.PI;
      quinticMesh.position.x = -SEPARATION * Math.cos(theta);
      quinticMesh.position.z = 1.6 * Math.sin(theta);
      mirrorMesh.position.x = SEPARATION * Math.cos(theta);
      mirrorMesh.position.z = -1.6 * Math.sin(theta);

      quinticMesh.rotation.y = elapsed * 0.35 + progress * Math.PI;
      mirrorMesh.rotation.y = -elapsed * 0.35 - progress * Math.PI;

      controls.update();
      renderer.render(scene, camera);
      animRef.current = requestAnimationFrame(animate);
    };
    animRef.current = requestAnimationFrame(animate);

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      camera.aspect = w / height;
      camera.updateProjectionMatrix();
      renderer.setSize(w, height);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animRef.current);
      window.removeEventListener('resize', handleResize);
      controls.dispose();
      disposeCalabiYau(quintic);
      disposeCalabiYau(mirror);
      quinticMat.dispose();
      mirrorMat.dispose();
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // The diamond under each pedestal describes whichever manifold currently
  // sits on that side
  const leftHodge = swapped ? { h11: 101, h21: 1 } : { h11: 1, h21: 101 };
  const rightHodge = swapped ? { h11: 1, h21: 101 } : { h11: 101, h21: 1 };

  return (
    <div className="bg-gray-950 rounded-lg border border-gray-800 overflow-hidden">
      <div className="flex items-center justify-between px-4 py-2 border-b border-gray-800">
        <span className="text-sm font-mono text-gray-400">
          Mirror pair: (h&sup1;&sup1;, h&sup2;&sup1;) &harr; (h&sup2;&sup1;, h&sup1;&sup1;)
        </span>
        <ActionButton primary onClick={handleSwap} className="font-bold">
          Swap mirror pair
        </ActionButton>
      </div>

      <div
        ref={containerRef}
        className="w-full cursor-grab active:cursor-grabbing"
        style={{ height: 380 }}
      />

      {/* Hodge diamonds */}
      <div className="grid grid-cols-2 gap-4 px-4 pb-4 pt-2 border-t border-gray-800">
        <div className="flex flex-col items-center gap-2">
          <span className="text-xs font-mono text-gray-400">
            {swapped ? 'Mirror quintic X∨' : 'Quintic X'}
          </span>
          <HodgeDiamond
            compact
            h11={leftHodge.h11}
            h21={leftHodge.h21}
            highlightHodge={flash}
          />
          <span className="text-xs font-mono text-gray-500">
            h&sup1;&sup1; = {leftHodge.h11}, h&sup2;&sup1; = {leftHodge.h21},
            &chi; = {2 * (leftHodge.h11 - leftHodge.h21)}
          </span>
        </div>
        <div className="flex flex-col items-center gap-2">
          <span className="text-xs font-mono text-gray-400">
            {swapped ? 'Quintic X' : 'Mirror quintic X∨'}
          </span>
          <HodgeDiamond
            compact
            h11={rightHodge.h11}
            h21={rightHodge.h21}
            highlightHodge={flash}
          />
          <span className="text-xs font-mono text-gray-500">
            h&sup1;&sup1; = {rightHodge.h11}, h&sup2;&sup1; = {rightHodge.h21},
            &chi; = {2 * (rightHodge.h11 - rightHodge.h21)}
          </span>
        </div>
      </div>

      <div className="px-4 pb-4">
        <p className="text-sm text-gray-500">
          <strong className="text-gray-400">Swap</strong> exchanges the pair and watch
          the highlighted diamond entries trade places: mirror symmetry maps a
          Calabi&ndash;Yau with Hodge numbers (h&sup1;&sup1;, h&sup2;&sup1;) = (1, 101)
          to a partner with (101, 1). The two look nothing alike as geometries, yet
          strings propagating on them produce identical physics.
        </p>
      </div>
    </div>
  );
}
