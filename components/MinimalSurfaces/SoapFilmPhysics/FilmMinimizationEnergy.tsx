'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

export function FilmMinimizationEnergy({ className = '' }: { className?: string }) {
  const threeRef = useRef<HTMLDivElement>(null);
  const graphRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    controls: OrbitControls;
    mesh: THREE.Mesh;
    animationId: number;
  } | null>(null);

  const [perturbation, setPerturbation] = useState(0);
  const [isSnapping, setIsSnapping] = useState(false);

  const perturbationRef = useRef(perturbation);
  useEffect(() => { perturbationRef.current = perturbation; }, [perturbation]);

  // Build a catenoid mesh with perturbation
  const buildSurface = useCallback((bump: number): THREE.BufferGeometry => {
    const res = 60;
    const positions: number[] = [];
    const normals: number[] = [];

    for (let iu = 0; iu < res; iu++) {
      for (let iv = 0; iv < res; iv++) {
        // Two triangles per quad
        for (let tri = 0; tri < 2; tri++) {
          const offsets = tri === 0
            ? [[0, 0], [1, 0], [0, 1]]
            : [[1, 0], [1, 1], [0, 1]];

          for (const [du, dv] of offsets) {
            const u = ((iu + du) / res) * Math.PI * 2;
            const v = ((iv + dv) / res) * 2 - 1;

            const r = Math.cosh(v * 1.5);
            const x = r * Math.cos(u);
            const z = r * Math.sin(u);
            let y = v * 2;

            // Add gaussian bump perturbation
            const bumpR = Math.sqrt(x * x + z * z);
            const bumpFactor = Math.exp(-bumpR * bumpR * 0.3) * Math.exp(-v * v * 2);
            y += bump * bumpFactor * 1.5;

            positions.push(x, y, z);

            // Approximate normal
            const u2 = ((iu + du) / res) * Math.PI * 2;
            const v2 = ((iv + dv) / res) * 2 - 1;

            const ru = Math.cosh((v2) * 1.5);
            const dxdu = -ru * Math.sin(u2);
            const dydu = 0;
            const dzdu = ru * Math.cos(u2);

            const rv = Math.sinh((v2) * 1.5) * 1.5;
            const dxdv = rv * Math.cos(u2);
            const dydv = 2 + bump * (-2 * v2 * 2) * Math.exp(-bumpR * bumpR * 0.3) * Math.exp(-v2 * v2 * 2) * 1.5;
            const dzdv = rv * Math.sin(u2);

            const nx = dydu * dzdv - dzdu * dydv;
            const ny = dzdu * dxdv - dxdu * dzdv;
            const nz = dxdu * dydv - dydu * dxdv;
            const len = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
            normals.push(nx / len, ny / len, nz / len);
          }
        }
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    return geo;
  }, []);

  // Draw energy graph
  const drawGraph = useCallback((bump: number) => {
    const canvas = graphRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, w, h);

    // Plot area as function of perturbation parameter
    // A(t) ≈ A₀ + C*t² (quadratic minimum at t=0 for minimal surface)
    const A0 = 1.0;
    const C = 0.3;

    // Axes
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(40, h - 30);
    ctx.lineTo(w - 10, h - 30);
    ctx.moveTo(40, h - 30);
    ctx.lineTo(40, 10);
    ctx.stroke();

    // Labels
    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px monospace';
    ctx.fillText('perturbation (t)', w / 2 - 40, h - 8);
    ctx.save();
    ctx.translate(12, h / 2 + 20);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('Area A(t)', 0, 0);
    ctx.restore();

    // Parabola
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 2;
    ctx.beginPath();
    const plotW = w - 60;
    const plotH = h - 50;
    for (let px = 0; px <= plotW; px++) {
      const t = (px / plotW) * 4 - 2;
      const area = A0 + C * t * t;
      const screenX = 40 + px;
      const screenY = h - 30 - ((area - A0) / (C * 4 + 0.1)) * plotH;
      if (px === 0) ctx.moveTo(screenX, screenY);
      else ctx.lineTo(screenX, screenY);
    }
    ctx.stroke();

    // Current point
    const currentT = bump;
    const currentArea = A0 + C * currentT * currentT;
    const dotX = 40 + ((currentT + 2) / 4) * plotW;
    const dotY = h - 30 - ((currentArea - A0) / (C * 4 + 0.1)) * plotH;

    ctx.beginPath();
    ctx.arc(dotX, dotY, 6, 0, Math.PI * 2);
    ctx.fillStyle = '#f97316';
    ctx.fill();
    ctx.strokeStyle = '#fb923c';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Value label
    ctx.fillStyle = '#f97316';
    ctx.font = '12px monospace';
    ctx.fillText(`A = ${currentArea.toFixed(3)}`, dotX + 10, dotY - 8);

    // Minimum label
    const minX = 40 + (2 / 4) * plotW;
    const minY = h - 30;
    ctx.fillStyle = '#22d3ee';
    ctx.font = '10px monospace';
    ctx.fillText('minimum (H=0)', minX - 35, minY + 15);
  }, []);

  // Initialize 3D scene
  useEffect(() => {
    if (!threeRef.current) return;

    const container = threeRef.current;
    const width = container.clientWidth;
    const height = 350;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0a1a);

    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 100);
    camera.position.set(4, 3, 4);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;

    scene.add(new THREE.AmbientLight(0xffffff, 0.4));
    const dirLight = new THREE.DirectionalLight(0xffffff, 0.7);
    dirLight.position.set(5, 8, 5);
    scene.add(dirLight);

    const geo = buildSurface(0);
    const mat = new THREE.MeshPhongMaterial({
      color: 0x22d3ee,
      side: THREE.DoubleSide,
      shininess: 60,
      transparent: true,
      opacity: 0.8,
    });
    const mesh = new THREE.Mesh(geo, mat);
    scene.add(mesh);

    sceneRef.current = {
      scene, camera, renderer, controls, mesh, animationId: 0,
    };

    const animate = () => {
      if (!sceneRef.current) return;
      controls.update();
      renderer.render(scene, camera);
      sceneRef.current.animationId = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      if (sceneRef.current) {
        cancelAnimationFrame(sceneRef.current.animationId);
        sceneRef.current.renderer.dispose();
        container.removeChild(renderer.domElement);
        sceneRef.current = null;
      }
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Update mesh and graph when perturbation changes
  useEffect(() => {
    if (!sceneRef.current) return;
    const { mesh } = sceneRef.current;

    const oldGeo = mesh.geometry;
    mesh.geometry = buildSurface(perturbation);
    oldGeo.dispose();

    // Color shift based on perturbation
    const mat = mesh.material as THREE.MeshPhongMaterial;
    const absP = Math.abs(perturbation);
    mat.color.setHSL(0.5 - absP * 0.15, 0.7, 0.45);

    drawGraph(perturbation);
  }, [perturbation, buildSurface, drawGraph]);

  // Snap back animation
  useEffect(() => {
    if (!isSnapping) return;

    const snapInterval = setInterval(() => {
      setPerturbation(prev => {
        const next = prev * 0.9;
        if (Math.abs(next) < 0.01) {
          setIsSnapping(false);
          return 0;
        }
        return next;
      });
    }, 16);

    return () => clearInterval(snapInterval);
  }, [isSnapping]);

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="flex flex-wrap gap-4 items-end">
        <div className="flex-1 min-w-[200px]">
          <label className="block text-sm font-medium text-foreground/80 mb-1">
            Perturbation: {perturbation.toFixed(2)}
          </label>
          <RangeInput
            min={-2}
            max={2}
            step={0.05}
            value={perturbation}
            onChange={(e) => {
              setPerturbation(Number(e.target.value));
              setIsSnapping(false);
            }}
            className="w-full"
          />
        </div>
        <ActionButton primary size="default" onClick={() => setIsSnapping(true)}>
          Release (snap back)
        </ActionButton>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <div className="text-xs text-muted-foreground mb-1 font-mono">3D Surface</div>
          <div
            ref={threeRef}
            className="w-full h-[350px] rounded-lg overflow-hidden border border-border"
          />
        </div>
        <div>
          <div className="text-xs text-muted-foreground mb-1 font-mono">Area Functional</div>
          <canvas
            ref={graphRef}
            width={400}
            height={350}
            className="w-full h-[350px] rounded-lg border border-border"
          />
        </div>
      </div>
    </div>
  );
}
