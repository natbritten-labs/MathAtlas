'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { ALL_TPMS, marchingCubes } from '@/lib/minimal-surfaces/tpms';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';
import { disposeObject3D } from '@/components/shared/disposeThree';

interface TPMSSlicingProps {
  className?: string;
}

export function TPMSSlicing({ className = '' }: TPMSSlicingProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    controls: OrbitControls;
    mesh: THREE.Mesh | null;
    slicePlane: THREE.Mesh;
    animationId: number;
  } | null>(null);

  const [selectedSurface, setSelectedSurface] = useState('Gyroid');
  const [sliceY, setSliceY] = useState(0);
  const [isAnimating, setIsAnimating] = useState(true);

  const sliceYRef = useRef(sliceY);
  const isAnimatingRef = useRef(isAnimating);

  useEffect(() => { sliceYRef.current = sliceY; }, [sliceY]);
  useEffect(() => { isAnimatingRef.current = isAnimating; }, [isAnimating]);
  const selectedSurfaceRef = useRef(selectedSurface);
  useEffect(() => { selectedSurfaceRef.current = selectedSurface; }, [selectedSurface]);

  // Draw the 2D cross-section
  const drawSlice = useCallback((y: number, surfaceName: string) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const surface = ALL_TPMS.find(s => s.name === surfaceName) || ALL_TPMS[0];
    const range = Math.PI;

    // Draw filled regions
    const imageData = ctx.createImageData(w, h);
    for (let px = 0; px < w; px++) {
      for (let py = 0; py < h; py++) {
        const x = (px / w) * 2 * range - range;
        const z = (py / h) * 2 * range - range;
        const val = surface.implicit(x, y, z);

        const idx = (py * w + px) * 4;
        if (val > 0) {
          imageData.data[idx] = 30;
          imageData.data[idx + 1] = 180;
          imageData.data[idx + 2] = 220;
          imageData.data[idx + 3] = 60;
        } else {
          imageData.data[idx] = 10;
          imageData.data[idx + 1] = 10;
          imageData.data[idx + 2] = 30;
          imageData.data[idx + 3] = 255;
        }
      }
    }
    ctx.putImageData(imageData, 0, 0);

    // Draw contour (f = 0)
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 2;
    const step = 2;
    for (let px = 0; px < w - step; px += step) {
      for (let py = 0; py < h - step; py += step) {
        const x = (px / w) * 2 * range - range;
        const z = (py / h) * 2 * range - range;
        const xn = ((px + step) / w) * 2 * range - range;
        const zn = ((py + step) / h) * 2 * range - range;

        const v00 = surface.implicit(x, y, z);
        const v10 = surface.implicit(xn, y, z);
        const v01 = surface.implicit(x, y, zn);

        // Draw line segment where sign changes
        if (v00 * v10 < 0) {
          const t = v00 / (v00 - v10);
          const cx = px + t * step;
          ctx.beginPath();
          ctx.arc(cx, py, 1, 0, Math.PI * 2);
          ctx.stroke();
        }
        if (v00 * v01 < 0) {
          const t = v00 / (v00 - v01);
          const cy = py + t * step;
          ctx.beginPath();
          ctx.arc(px, cy, 1, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
    }

    // Label
    ctx.fillStyle = '#94a3b8';
    ctx.font = '12px monospace';
    ctx.fillText(`y = ${y.toFixed(2)}`, 8, h - 8);
  }, []);

  // Initialize 3D scene
  useEffect(() => {
    if (!containerRef.current) return;

    const container = containerRef.current;
    const width = container.clientWidth;
    const height = 400;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0a1a);

    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 100);
    camera.position.set(6, 5, 6);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.5;

    // The surface mesh and slice-plane size are set by the surface effect below
    const planeGeo = new THREE.PlaneGeometry(1, 1);
    const planeMat = new THREE.MeshBasicMaterial({
      color: 0x22d3ee,
      transparent: true,
      opacity: 0.15,
      side: THREE.DoubleSide,
    });
    const slicePlane = new THREE.Mesh(planeGeo, planeMat);
    slicePlane.rotation.x = -Math.PI / 2;
    scene.add(slicePlane);

    // Lighting
    scene.add(new THREE.AmbientLight(0xffffff, 0.4));
    const dirLight = new THREE.DirectionalLight(0xffffff, 0.7);
    dirLight.position.set(5, 8, 5);
    scene.add(dirLight);

    sceneRef.current = {
      scene, camera, renderer, controls, mesh: null, slicePlane, animationId: 0,
    };

    let time = 0;
    const animate = () => {
      if (!sceneRef.current) return;
      controls.update();

      if (isAnimatingRef.current) {
        time += 0.008;
        const y = Math.sin(time) * Math.PI;
        sliceYRef.current = y;
        setSliceY(y);
      }

      slicePlane.position.y = sliceYRef.current;
      drawSlice(sliceYRef.current, selectedSurfaceRef.current);

      renderer.render(scene, camera);
      sceneRef.current.animationId = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      if (sceneRef.current) {
        cancelAnimationFrame(sceneRef.current.animationId);
        sceneRef.current = null;
      }
      controls.dispose();
      disposeObject3D(scene);
      renderer.dispose();
      container.removeChild(renderer.domElement);
    };
  }, [drawSlice]);

  // Rebuild only the surface mesh when the surface changes
  useEffect(() => {
    const state = sceneRef.current;
    if (!state) return;
    if (state.mesh) {
      state.scene.remove(state.mesh);
      disposeObject3D(state.mesh);
    }

    const surface = ALL_TPMS.find(s => s.name === selectedSurface) || ALL_TPMS[0];
    const { positions, normals } = marchingCubes(surface, 40, 1);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3));

    const material = new THREE.MeshPhongMaterial({
      color: 0x22d3ee,
      transparent: true,
      opacity: 0.4,
      side: THREE.DoubleSide,
      shininess: 80,
    });
    const mesh = new THREE.Mesh(geometry, material);
    state.scene.add(mesh);
    state.mesh = mesh;

    state.slicePlane.scale.set(surface.bounds.max * 2, surface.bounds.max * 2, 1);
  }, [selectedSurface]);

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="flex flex-wrap gap-4 items-end">
        <div className="flex-1 min-w-[160px]">
          <label className="block text-sm font-medium text-foreground/80 mb-1">
            Surface
          </label>
          <select
            value={selectedSurface}
            onChange={(e) => setSelectedSurface(e.target.value)}
            className="w-full px-3 py-2 bg-card border border-border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-cyan-500 text-sm"
          >
            {ALL_TPMS.map((s) => (
              <option key={s.name} value={s.name}>{s.name}</option>
            ))}
          </select>
        </div>

        <div className="flex-1 min-w-[160px]">
          <label className="block text-sm font-medium text-foreground/80 mb-1">
            Slice Height: {sliceY.toFixed(2)}
          </label>
          <RangeInput
            min={-Math.PI}
            max={Math.PI}
            step={0.05}
            value={sliceY}
            onChange={(e) => {
              setSliceY(Number(e.target.value));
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

      {/* Split view: 3D on left, 2D slice on right */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <div className="text-xs text-muted-foreground mb-1 font-mono">3D Surface</div>
          <div
            ref={containerRef}
            className="w-full h-[400px] rounded-lg overflow-hidden border border-border"
          />
        </div>
        <div>
          <div className="text-xs text-muted-foreground mb-1 font-mono">Cross-Section (xz plane)</div>
          <canvas
            ref={canvasRef}
            width={400}
            height={400}
            className="w-full h-[400px] rounded-lg border border-border bg-[#0a0a1a]"
          />
        </div>
      </div>
    </div>
  );
}
