'use client';

import React, { useRef, useEffect, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RangeInput } from '@/components/shared/DemoControls';

export function DoubleBubbleExplorer({ className = '' }: { className?: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    controls: OrbitControls;
    bubble1: THREE.Mesh;
    bubble2: THREE.Mesh;
    interface_: THREE.Mesh;
    animationId: number;
  } | null>(null);

  const [volume1, setVolume1] = useState(1.0);
  const [volume2, setVolume2] = useState(0.5);

  const volume1Ref = useRef(volume1);
  const volume2Ref = useRef(volume2);
  useEffect(() => { volume1Ref.current = volume1; }, [volume1]);
  useEffect(() => { volume2Ref.current = volume2; }, [volume2]);

  const r1 = Math.cbrt((3 * volume1) / (4 * Math.PI));
  const r2 = Math.cbrt((3 * volume2) / (4 * Math.PI));

  // Interface radius: 1/R3 = 1/R_small - 1/R_large
  const rSmall = Math.min(r1, r2);
  const rLarge = Math.max(r1, r2);
  const r3 = Math.abs(r1 - r2) < 0.01
    ? Infinity
    : 1 / (1 / rSmall - 1 / rLarge);

  useEffect(() => {
    if (!containerRef.current) return;
    const container = containerRef.current;
    const width = container.clientWidth;
    const height = 400;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0a1a);

    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 100);
    camera.position.set(0, 2, 6);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;

    scene.add(new THREE.AmbientLight(0xffffff, 0.3));
    const light = new THREE.DirectionalLight(0xffffff, 0.5);
    light.position.set(5, 8, 5);
    scene.add(light);

    const bubbleMat1 = new THREE.MeshPhongMaterial({
      color: 0x67e8f9,
      transparent: true,
      opacity: 0.2,
      side: THREE.DoubleSide,
      shininess: 100,
    });

    const bubbleMat2 = new THREE.MeshPhongMaterial({
      color: 0xa78bfa,
      transparent: true,
      opacity: 0.2,
      side: THREE.DoubleSide,
      shininess: 100,
    });

    const interfaceMat = new THREE.MeshPhongMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.25,
      side: THREE.DoubleSide,
      shininess: 60,
    });

    const bubble1 = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 32), bubbleMat1);
    const bubble2 = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 32), bubbleMat2);
    const interface_ = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 3), interfaceMat);

    scene.add(bubble1);
    scene.add(bubble2);
    scene.add(interface_);

    sceneRef.current = {
      scene, camera, renderer, controls, bubble1, bubble2, interface_, animationId: 0,
    };

    const animate = () => {
      if (!sceneRef.current) return;
      controls.update();

      const v1 = volume1Ref.current;
      const v2 = volume2Ref.current;
      const cr1 = Math.cbrt((3 * v1) / (4 * Math.PI));
      const cr2 = Math.cbrt((3 * v2) / (4 * Math.PI));

      // Position bubbles tangent
      const gap = 0.0;
      bubble1.position.x = -cr1 + gap / 2;
      bubble2.position.x = cr2 - gap / 2;
      bubble1.scale.setScalar(cr1);
      bubble2.scale.setScalar(cr2);

      // Interface: spherical cap at contact point
      const contactX = 0;
      interface_.position.x = contactX;

      if (Math.abs(cr1 - cr2) < 0.05) {
        // Nearly equal: flat disk
        interface_.visible = true;
        interface_.scale.set(Math.min(cr1, cr2) * 0.7, Math.min(cr1, cr2) * 0.7, 0.01);
        interface_.rotation.set(0, 0, Math.PI / 2);
      } else {
        interface_.visible = true;
        const cSmall = Math.min(cr1, cr2);
        const scale = cSmall * 0.6;
        const curveDir = cr1 < cr2 ? 1 : -1;
        interface_.scale.set(scale, scale, scale * 0.5);
        interface_.rotation.set(0, 0, curveDir > 0 ? Math.PI / 2 : -Math.PI / 2);
      }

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
      if (sceneRef.current) {
        cancelAnimationFrame(sceneRef.current.animationId);
        renderer.dispose();
        container.removeChild(renderer.domElement);
        sceneRef.current = null;
      }
    };
  }, []);

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="flex flex-wrap gap-4 items-end">
        <div className="flex-1 min-w-[150px]">
          <label className="block text-sm font-medium text-foreground/80 mb-1">
            Volume 1: {volume1.toFixed(2)}
          </label>
          <RangeInput
            min={0.2}
            max={3.0}
            step={0.05}
            value={volume1}
            onChange={(e) => setVolume1(Number(e.target.value))}
            className="w-full"
          />
        </div>
        <div className="flex-1 min-w-[150px]">
          <label className="block text-sm font-medium text-foreground/80 mb-1">
            Volume 2: {volume2.toFixed(2)}
          </label>
          <RangeInput
            min={0.2}
            max={3.0}
            step={0.05}
            value={volume2}
            onChange={(e) => setVolume2(Number(e.target.value))}
            className="w-full"
          />
        </div>
      </div>

      <div
        ref={containerRef}
        className="w-full h-[400px] rounded-lg overflow-hidden border border-border"
      />

      <div className="grid grid-cols-3 gap-4">
        <div className="bg-muted/50 rounded-md p-3 font-mono text-xs">
          <div className="text-gray-500 mb-1">Bubble 1</div>
          <div className="text-module">R₁ = {r1.toFixed(3)}</div>
        </div>
        <div className="bg-muted/50 rounded-md p-3 font-mono text-xs">
          <div className="text-gray-500 mb-1">Bubble 2</div>
          <div className="text-violet-600 dark:text-violet-400">R₂ = {r2.toFixed(3)}</div>
        </div>
        <div className="bg-muted/50 rounded-md p-3 font-mono text-xs">
          <div className="text-gray-500 mb-1">Interface</div>
          <div className="text-amber-600 dark:text-amber-400">
            R₃ = {isFinite(r3) ? r3.toFixed(3) : '∞ (flat)'}
          </div>
        </div>
      </div>

      <div className="flex gap-4 text-xs">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-cyan-400" />
          <span className="text-muted-foreground">Bubble 1</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-violet-400" />
          <span className="text-muted-foreground">Bubble 2</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-amber-400" />
          <span className="text-muted-foreground">Shared wall (1/R₃ = 1/R₁ − 1/R₂)</span>
        </div>
      </div>
    </div>
  );
}
