'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { generateFiberPoints, basePointToColor } from '@/lib/hopf-fibration/geometry';
import { Trash2 } from 'lucide-react';
import { ActionButton } from '@/components/shared/DemoControls';

interface FiberEntry {
  theta: number;
  phi: number;
  id: number;
}

export function InteractiveFibrationExplorer({ className = '' }: { className?: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const sphereCanvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    controls: OrbitControls;
    fiberGroup: THREE.Group;
    animationId: number | null;
  } | null>(null);

  const [fibers, setFibers] = useState<FiberEntry[]>([]);
  const nextIdRef = useRef(0);

  const addFiber = useCallback((theta: number, phi: number) => {
    const id = nextIdRef.current++;
    setFibers(prev => [...prev, { theta, phi, id }]);
  }, []);

  const clearFibers = useCallback(() => {
    setFibers([]);
  }, []);

  // Draw the 2D sphere picker (equirectangular projection)
  useEffect(() => {
    const canvas = sphereCanvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;

    // Draw the sphere as a color-coded rectangle
    const imageData = ctx.createImageData(w, h);
    for (let py = 0; py < h; py++) {
      const theta = (py / h) * Math.PI;
      for (let px = 0; px < w; px++) {
        const phi = (px / w) * 2 * Math.PI;
        const [hue, sat, light] = basePointToColor(theta, phi);
        // HSL to RGB conversion
        const s = sat / 100;
        const l = light / 100;
        const c = (1 - Math.abs(2 * l - 1)) * s;
        const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
        const m = l - c / 2;
        let r = 0, g = 0, b = 0;
        if (hue < 60) { r = c; g = x; }
        else if (hue < 120) { r = x; g = c; }
        else if (hue < 180) { g = c; b = x; }
        else if (hue < 240) { g = x; b = c; }
        else if (hue < 300) { r = x; b = c; }
        else { r = c; b = x; }
        const idx = (py * w + px) * 4;
        imageData.data[idx] = Math.round((r + m) * 255);
        imageData.data[idx + 1] = Math.round((g + m) * 255);
        imageData.data[idx + 2] = Math.round((b + m) * 255);
        imageData.data[idx + 3] = 255;
      }
    }
    ctx.putImageData(imageData, 0, 0);

    // Draw existing fiber markers
    for (const fiber of fibers) {
      const px = (fiber.phi / (2 * Math.PI)) * w;
      const py = (fiber.theta / Math.PI) * h;
      ctx.beginPath();
      ctx.arc(px, py, 4, 0, 2 * Math.PI);
      ctx.fillStyle = 'white';
      ctx.fill();
      ctx.strokeStyle = 'black';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    // Grid lines
    ctx.strokeStyle = 'rgba(255,255,255,0.15)';
    ctx.lineWidth = 0.5;
    for (let i = 1; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo(0, (i / 6) * h);
      ctx.lineTo(w, (i / 6) * h);
      ctx.stroke();
    }
    for (let i = 1; i < 12; i++) {
      ctx.beginPath();
      ctx.moveTo((i / 12) * w, 0);
      ctx.lineTo((i / 12) * w, h);
      ctx.stroke();
    }

    // Labels
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.font = '10px monospace';
    ctx.fillText('N', 2, 12);
    ctx.fillText('S', 2, h - 4);
    ctx.fillText('0°', 2, h / 2 + 4);
    ctx.fillText('180°', w / 2 - 12, h - 4);
    ctx.fillText('360°', w - 28, h - 4);
  }, [fibers]);

  // Handle clicks on the S² map
  const handleSphereClick = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = sphereCanvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const theta = (y / rect.height) * Math.PI;
    const phi = (x / rect.width) * 2 * Math.PI;
    addFiber(theta, phi);
  }, [addFiber]);

  // Build 3D fibers
  const buildFibers = useCallback((fiberGroup: THREE.Group, fiberList: FiberEntry[]) => {
    while (fiberGroup.children.length > 0) {
      const child = fiberGroup.children[0];
      fiberGroup.remove(child);
      if (child instanceof THREE.Line || child instanceof THREE.Mesh) {
        child.geometry.dispose();
        if (Array.isArray(child.material)) {
          child.material.forEach(m => m.dispose());
        } else {
          child.material.dispose();
        }
      }
    }

    for (const fiber of fiberList) {
      const points = generateFiberPoints(fiber.theta, fiber.phi, 192);
      const [h, s, l] = basePointToColor(fiber.theta, fiber.phi);
      const color = new THREE.Color(`hsl(${h}, ${s}%, ${l}%)`);

      const positions = new Float32Array(points.length * 3);
      for (let i = 0; i < points.length; i++) {
        let { x, y, z } = points[i];
        const r = Math.sqrt(x * x + y * y + z * z);
        if (r > 15) {
          const scale = 15 / r;
          x *= scale; y *= scale; z *= scale;
        }
        positions[i * 3] = x;
        positions[i * 3 + 1] = y;
        positions[i * 3 + 2] = z;
      }

      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      const material = new THREE.LineBasicMaterial({
        color,
        transparent: true,
        opacity: 0.85,
      });
      fiberGroup.add(new THREE.Line(geometry, material));
    }
  }, []);

  // Initialize Three.js
  useEffect(() => {
    if (!containerRef.current) return;

    const mount = containerRef.current;
    const width = mount.clientWidth;
    const height = 450;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x050510);
    scene.fog = new THREE.FogExp2(0x050510, 0.03);

    const camera = new THREE.PerspectiveCamera(55, width / height, 0.1, 1000);
    camera.position.set(7, 4, 9);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    mount.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xffffff, 0.3));

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.3;

    const fiberGroup = new THREE.Group();
    scene.add(fiberGroup);

    sceneRef.current = { scene, camera, renderer, controls, fiberGroup, animationId: null };

    const animate = () => {
      if (!sceneRef.current) return;
      sceneRef.current.animationId = requestAnimationFrame(animate);
      sceneRef.current.controls.update();
      sceneRef.current.renderer.render(sceneRef.current.scene, sceneRef.current.camera);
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
      mount.removeChild(renderer.domElement);
      renderer.dispose();
    };
  }, []);

  useEffect(() => {
    if (!sceneRef.current) return;
    buildFibers(sceneRef.current.fiberGroup, fibers);
  }, [fibers, buildFibers]);

  return (
    <div className={`space-y-4 ${className}`}>
      {/* S² picker */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <label className="text-sm font-medium text-gray-300">
            Click on S² to add fibers ({fibers.length} placed)
          </label>
          <ActionButton onClick={clearFibers} className="gap-1.5">
            <Trash2 size={12} />
            Clear
          </ActionButton>
        </div>
        <canvas
          ref={sphereCanvasRef}
          width={600}
          height={200}
          onClick={handleSphereClick}
          className="w-full rounded-lg border border-gray-700 cursor-crosshair"
          style={{ height: 140, imageRendering: 'auto' }}
        />
        <p className="text-xs text-gray-500 mt-1">
          Equirectangular projection of S² — top = north pole, bottom = south pole
        </p>
      </div>

      {/* 3D viewer */}
      <div
        ref={containerRef}
        className="w-full rounded-lg border border-gray-700 overflow-hidden"
        style={{ height: 450 }}
      />
    </div>
  );
}
