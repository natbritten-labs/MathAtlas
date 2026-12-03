'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { SCHWARZ_P, SCHWARZ_D, marchingCubes, type TPMSSurface } from '@/lib/minimal-surfaces/tpms';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';

interface SchwarzPDSurfacesProps {
  className?: string;
}

export function SchwarzPDSurfaces({ className = '' }: SchwarzPDSurfacesProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    controls: OrbitControls;
    meshP: THREE.Mesh | null;
    meshD: THREE.Mesh | null;
    animationId: number;
  } | null>(null);

  const [morphT, setMorphT] = useState(0);
  const [isAnimating, setIsAnimating] = useState(true);

  const morphTRef = useRef(morphT);
  const isAnimatingRef = useRef(isAnimating);

  useEffect(() => { morphTRef.current = morphT; }, [morphT]);
  useEffect(() => { isAnimatingRef.current = isAnimating; }, [isAnimating]);

  const buildMesh = useCallback((surface: TPMSSurface, color: number): THREE.Mesh => {
    const { positions, normals } = marchingCubes(surface, 40, 1);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3));

    const material = new THREE.MeshPhongMaterial({
      color,
      side: THREE.DoubleSide,
      shininess: 60,
      transparent: true,
    });
    return new THREE.Mesh(geometry, material);
  }, []);

  useEffect(() => {
    if (!containerRef.current) return;

    const container = containerRef.current;
    const width = container.clientWidth;
    const height = 450;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0a1a);

    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 100);
    camera.position.set(7, 5, 7);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 1.0;

    scene.add(new THREE.AmbientLight(0xffffff, 0.4));
    const dirLight = new THREE.DirectionalLight(0xffffff, 0.7);
    dirLight.position.set(5, 8, 5);
    scene.add(dirLight);
    const dirLight2 = new THREE.DirectionalLight(0x8ecae6, 0.3);
    dirLight2.position.set(-5, 2, -5);
    scene.add(dirLight2);

    const meshP = buildMesh(SCHWARZ_P, 0x22d3ee);
    const meshD = buildMesh(SCHWARZ_D, 0xa78bfa);
    (meshD.material as THREE.MeshPhongMaterial).opacity = 0;
    scene.add(meshP);
    scene.add(meshD);

    sceneRef.current = {
      scene, camera, renderer, controls, meshP, meshD, animationId: 0,
    };

    let time = 0;
    const animate = () => {
      if (!sceneRef.current) return;
      controls.update();

      if (isAnimatingRef.current) {
        time += 0.005;
        const t = (Math.sin(time) + 1) / 2;
        morphTRef.current = t;
        setMorphT(t);
      }

      const t = morphTRef.current;
      (meshP.material as THREE.MeshPhongMaterial).opacity = 1 - t;
      (meshD.material as THREE.MeshPhongMaterial).opacity = t;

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
        sceneRef.current.renderer.dispose();
        container.removeChild(renderer.domElement);
        sceneRef.current = null;
      }
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const surfaceLabel = morphT < 0.3 ? 'Schwarz P' : morphT > 0.7 ? 'Schwarz D' : 'Morphing...';

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="flex flex-wrap gap-4 items-end">
        <div className="flex-1 min-w-[200px]">
          <label className="block text-sm font-medium text-foreground/80 mb-1">
            Morph: {surfaceLabel} ({(morphT * 100).toFixed(0)}%)
          </label>
          <RangeInput
            min={0}
            max={1}
            step={0.005}
            value={morphT}
            onChange={(e) => {
              setMorphT(Number(e.target.value));
              setIsAnimating(false);
            }}
            className="w-full"
          />
        </div>

        <ToggleButton
          pressed={isAnimating}
          onPressedChange={() => setIsAnimating(!isAnimating)}
          size="default"
        >
          {isAnimating ? 'Pause' : 'Animate'}
        </ToggleButton>
      </div>

      <div
        ref={containerRef}
        className="w-full h-[450px] rounded-lg overflow-hidden border border-border"
      />

      <div className="flex gap-4">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-cyan-400" />
          <span className="text-xs text-muted-foreground">Schwarz P (cos x + cos y + cos z = 0)</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-violet-400" />
          <span className="text-xs text-muted-foreground">Schwarz D (conjugate surface)</span>
        </div>
      </div>
    </div>
  );
}
