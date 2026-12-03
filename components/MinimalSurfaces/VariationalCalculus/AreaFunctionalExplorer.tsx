'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

export function AreaFunctionalExplorer({ className = '' }: { className?: string }) {
  const threeRef = useRef<HTMLDivElement>(null);
  const graphRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    controls: OrbitControls;
    mesh: THREE.Mesh;
    bumpMesh: THREE.Mesh;
    animationId: number;
  } | null>(null);

  const [bumpX] = useState(0);
  const [bumpZ] = useState(0);
  const [bumpHeight, setBumpHeight] = useState(0);

  const bumpHeightRef = useRef(bumpHeight);
  const bumpXRef = useRef(bumpX);
  const bumpZRef = useRef(bumpZ);
  useEffect(() => { bumpHeightRef.current = bumpHeight; }, [bumpHeight]);
  useEffect(() => { bumpXRef.current = bumpX; }, [bumpX]);
  useEffect(() => { bumpZRef.current = bumpZ; }, [bumpZ]);

  const buildSurface = useCallback((bx: number, bz: number, bh: number): THREE.BufferGeometry => {
    const res = 50;
    const positions: number[] = [];
    const normals: number[] = [];

    for (let iu = 0; iu < res; iu++) {
      for (let iv = 0; iv < res; iv++) {
        for (let tri = 0; tri < 2; tri++) {
          const offsets = tri === 0 ? [[0,0],[1,0],[0,1]] : [[1,0],[1,1],[0,1]];
          for (const [du, dv] of offsets) {
            const u = ((iu + du) / res) * Math.PI * 2;
            const v = ((iv + dv) / res) * 2 - 1;
            const r = Math.cosh(v * 1.2);
            const x = r * Math.cos(u);
            const z = r * Math.sin(u);
            let y = v * 1.8;

            // Add bump perturbation
            const dx = x - bx;
            const dz = z - bz;
            const dist2 = dx * dx + dz * dz;
            y += bh * Math.exp(-dist2 * 0.8) * Math.exp(-v * v * 1.5);

            positions.push(x, y, z);

            // Approximate normal
            const u2 = ((iu + du) / res) * Math.PI * 2;
            const v2 = ((iv + dv) / res) * 2 - 1;
            const r2u = Math.cosh((v2) * 1.2);
            normals.push(
              -Math.cos(u2) * Math.sinh(v2 * 1.2) * 1.2,
              r2u,
              -Math.sin(u2) * Math.sinh(v2 * 1.2) * 1.2
            );
          }
        }
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geo.computeVertexNormals();
    return geo;
  }, []);


  const drawGraph = useCallback((bh: number) => {
    const canvas = graphRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, w, h);

    // Axes
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(40, h - 30);
    ctx.lineTo(w - 10, h - 30);
    ctx.moveTo(w / 2, h - 30);
    ctx.lineTo(w / 2, 10);
    ctx.stroke();

    // Labels
    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px monospace';
    ctx.fillText('bump height (h)', w / 2 - 40, h - 8);
    ctx.save();
    ctx.translate(12, h / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('A[S + hφ]', 0, 0);
    ctx.restore();

    // Parabola A(h) = A₀ + C*h²
    const A0 = 12.5;
    const C = 1.2;
    const plotW = w - 60;
    const plotH = h - 50;
    const hRange = 3;

    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let px = 0; px <= plotW; px++) {
      const t = (px / plotW) * 2 * hRange - hRange;
      const area = A0 + C * t * t;
      const screenX = 40 + px;
      const screenY = h - 30 - ((area - A0) / (C * hRange * hRange + 0.5)) * plotH;
      if (px === 0) ctx.moveTo(screenX, screenY);
      else ctx.lineTo(screenX, screenY);
    }
    ctx.stroke();

    // Tangent line at current point (slope = 2C*h)
    const slope = 2 * C * bh;
    const currentArea = A0 + C * bh * bh;
    const dotX = 40 + ((bh + hRange) / (2 * hRange)) * plotW;
    const dotY = h - 30 - ((currentArea - A0) / (C * hRange * hRange + 0.5)) * plotH;

    // Draw tangent
    if (Math.abs(bh) > 0.1) {
      ctx.strokeStyle = '#f9731640';
      ctx.lineWidth = 1;
      ctx.beginPath();
      const dx = 60;
      ctx.moveTo(dotX - dx, dotY + slope * dx * 5);
      ctx.lineTo(dotX + dx, dotY - slope * dx * 5);
      ctx.stroke();
    }

    // Current point
    ctx.beginPath();
    ctx.arc(dotX, dotY, 6, 0, Math.PI * 2);
    ctx.fillStyle = '#f97316';
    ctx.fill();

    // dA/dh label
    ctx.fillStyle = '#f97316';
    ctx.font = '11px monospace';
    ctx.fillText(`A = ${currentArea.toFixed(2)}`, dotX + 12, dotY - 10);
    ctx.fillText(`dA/dh = ${(2 * C * bh).toFixed(2)}`, dotX + 12, dotY + 6);

    // Zero slope at origin
    ctx.fillStyle = '#22d3ee';
    ctx.font = '10px monospace';
    const minX = 40 + (hRange / (2 * hRange)) * plotW;
    ctx.fillText('dA/dh = 0', minX + 5, h - 35);
    ctx.fillText('(minimal!)', minX + 5, h - 23);
  }, []);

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

    scene.add(new THREE.AmbientLight(0xffffff, 0.4));
    const light = new THREE.DirectionalLight(0xffffff, 0.7);
    light.position.set(5, 8, 5);
    scene.add(light);

    const geo = buildSurface(bumpX, bumpZ, bumpHeight);
    const mat = new THREE.MeshPhongMaterial({
      color: 0x22d3ee,
      side: THREE.DoubleSide,
      shininess: 60,
      transparent: true,
      opacity: 0.8,
    });
    const mesh = new THREE.Mesh(geo, mat);
    scene.add(mesh);

    // Bump indicator
    const bumpGeo = new THREE.SphereGeometry(0.08, 8, 8);
    const bumpMat = new THREE.MeshBasicMaterial({ color: 0xf97316 });
    const bumpMesh = new THREE.Mesh(bumpGeo, bumpMat);
    scene.add(bumpMesh);

    sceneRef.current = {
      scene, camera, renderer, controls, mesh, bumpMesh, animationId: 0,
    };

    drawGraph(bumpHeight);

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
        renderer.dispose();
        container.removeChild(renderer.domElement);
        sceneRef.current = null;
      }
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Update surface when bump changes
  useEffect(() => {
    if (!sceneRef.current) return;
    const { mesh } = sceneRef.current;
    const oldGeo = mesh.geometry;
    mesh.geometry = buildSurface(bumpX, bumpZ, bumpHeight);
    oldGeo.dispose();

    const absH = Math.abs(bumpHeight);
    (mesh.material as THREE.MeshPhongMaterial).color.setHSL(0.5 - absH * 0.05, 0.7, 0.45);

    drawGraph(bumpHeight);
  }, [bumpHeight, bumpX, bumpZ, buildSurface, drawGraph]);

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="flex flex-wrap gap-4 items-end">
        <div className="flex-1 min-w-[200px]">
          <label className="block text-sm font-medium text-foreground/80 mb-1">
            Bump Height: {bumpHeight.toFixed(2)}
          </label>
          <RangeInput
            min={-2}
            max={2}
            step={0.05}
            value={bumpHeight}
            onChange={(e) => setBumpHeight(Number(e.target.value))}
            className="w-full"
          />
        </div>
        <ActionButton primary size="default" onClick={() => setBumpHeight(0)}>
          Reset to minimal
        </ActionButton>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <div className="text-xs text-muted-foreground mb-1 font-mono">
            Catenoid + perturbation φ
          </div>
          <div
            ref={threeRef}
            className="w-full h-[350px] rounded-lg overflow-hidden border border-border"
          />
        </div>
        <div>
          <div className="text-xs text-muted-foreground mb-1 font-mono">
            Area functional A[S + hφ]
          </div>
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
