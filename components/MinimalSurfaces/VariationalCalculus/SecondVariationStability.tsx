'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RangeInput } from '@/components/shared/DemoControls';

export function SecondVariationStability({ className = '' }: { className?: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    controls: OrbitControls;
    mesh: THREE.Mesh;
    ring1: THREE.Mesh;
    ring2: THREE.Mesh;
    animationId: number;
  } | null>(null);

  const [separation, setSeparation] = useState(2.0);
  const [collapsed, setCollapsed] = useState(false);

  const separationRef = useRef(separation);
  const collapsedRef = useRef(collapsed);
  useEffect(() => { separationRef.current = separation; }, [separation]);
  useEffect(() => { collapsedRef.current = collapsed; }, [collapsed]);

  // Critical separation for catenoid collapse: approximately 1.3255 * R,
  // with boundary rings of radius 1.5 here
  const criticalSep = 1.99;
  const eigenvalue = 1 - (separation / criticalSep) * (separation / criticalSep);

  const buildCatenoid = useCallback((sep: number): THREE.BufferGeometry => {
    const res = 50;
    const positions: number[] = [];
    const normals: number[] = [];
    const halfSep = sep / 2;

    // Scale factor so catenoid matches boundary radius
    const a = 1.0; // neck radius
    const vMax = Math.acosh(1.5 / a); // so that cosh(vMax) * a = boundary radius

    for (let iu = 0; iu < res; iu++) {
      for (let iv = 0; iv < res; iv++) {
        for (let tri = 0; tri < 2; tri++) {
          const offsets = tri === 0 ? [[0,0],[1,0],[0,1]] : [[1,0],[1,1],[0,1]];
          for (const [du, dv] of offsets) {
            const u = ((iu + du) / res) * Math.PI * 2;
            const v = ((iv + dv) / res) * 2 * vMax - vMax;
            const r = a * Math.cosh(v);
            positions.push(r * Math.cos(u), v * (halfSep / vMax), r * Math.sin(u));
            // Approximate normal
            const nr = -Math.sinh(v);
            const ny = Math.cosh(v);
            const len = Math.sqrt(nr * nr + ny * ny) || 1;
            normals.push(
              (nr * Math.cos(u)) / len,
              ny / len,
              (nr * Math.sin(u)) / len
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

  const buildDisks = useCallback((sep: number): THREE.BufferGeometry[] => {
    const radius = 1.5;
    const geos: THREE.BufferGeometry[] = [];
    for (const sign of [-1, 1]) {
      const geo = new THREE.CircleGeometry(radius, 32);
      geo.rotateX(Math.PI / 2);
      geo.translate(0, sign * sep / 2, 0);
      geos.push(geo);
    }
    return geos;
  }, []);

  useEffect(() => {
    if (!containerRef.current) return;
    const container = containerRef.current;
    const width = container.clientWidth;
    const height = 450;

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
    controls.autoRotate = true;
    controls.autoRotateSpeed = 1.0;

    scene.add(new THREE.AmbientLight(0xffffff, 0.4));
    const light = new THREE.DirectionalLight(0xffffff, 0.7);
    light.position.set(5, 8, 5);
    scene.add(light);

    // Boundary rings
    const ringGeo = new THREE.TorusGeometry(1.5, 0.04, 8, 32);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xf97316 });
    const ring1 = new THREE.Mesh(ringGeo.clone(), ringMat);
    ring1.rotation.x = Math.PI / 2;
    const ring2 = new THREE.Mesh(ringGeo.clone(), ringMat);
    ring2.rotation.x = Math.PI / 2;
    scene.add(ring1);
    scene.add(ring2);

    // Catenoid
    const geo = buildCatenoid(separation);
    const mat = new THREE.MeshPhongMaterial({
      color: 0x22d3ee,
      side: THREE.DoubleSide,
      shininess: 60,
      transparent: true,
      opacity: 0.7,
    });
    const mesh = new THREE.Mesh(geo, mat);
    scene.add(mesh);

    sceneRef.current = {
      scene, camera, renderer, controls, mesh, ring1, ring2, animationId: 0,
    };

    const animate = () => {
      if (!sceneRef.current) return;
      controls.update();

      const sep = separationRef.current;
      ring1.position.y = -sep / 2;
      ring2.position.y = sep / 2;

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
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Update when separation changes
  useEffect(() => {
    if (!sceneRef.current) return;
    const { mesh, scene } = sceneRef.current;

    if (separation > criticalSep) {
      // Collapse to two disks
      if (!collapsed) {
        setCollapsed(true);
        mesh.visible = false;
        const diskGeos = buildDisks(separation);
        for (const dg of diskGeos) {
          const diskMat = new THREE.MeshPhongMaterial({
            color: 0x22d3ee,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.6,
          });
          const disk = new THREE.Mesh(dg, diskMat);
          disk.userData.isDisk = true;
          scene.add(disk);
        }
      }
    } else {
      // Show catenoid
      if (collapsed) {
        setCollapsed(false);
        // Remove disks
        const disks = scene.children.filter(c => c.userData.isDisk);
        for (const d of disks) {
          scene.remove(d);
          if (d instanceof THREE.Mesh) {
            d.geometry.dispose();
            (d.material as THREE.Material).dispose();
          }
        }
      }
      mesh.visible = true;
      const oldGeo = mesh.geometry;
      mesh.geometry = buildCatenoid(separation);
      oldGeo.dispose();

      // Color based on stability
      const mat = mesh.material as THREE.MeshPhongMaterial;
      const stability = eigenvalue;
      if (stability > 0.3) {
        mat.color.setHex(0x22d3ee); // stable cyan
      } else if (stability > 0) {
        mat.color.setHex(0xfbbf24); // warning amber
      } else {
        mat.color.setHex(0xef4444); // unstable red
      }
    }
  }, [separation, collapsed, buildCatenoid, buildDisks, criticalSep, eigenvalue]);

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="flex flex-wrap gap-4 items-end">
        <div className="flex-1 min-w-[200px]">
          <label className="block text-sm font-medium text-foreground/80 mb-1">
            Boundary Separation: {separation.toFixed(2)}
          </label>
          <RangeInput
            min={0.5}
            max={3.5}
            step={0.05}
            value={separation}
            onChange={(e) => setSeparation(Number(e.target.value))}
            className="w-full"
          />
        </div>
      </div>

      <div
        ref={containerRef}
        className="w-full h-[450px] rounded-lg overflow-hidden border border-border"
      />

      {/* Eigenvalue meter */}
      <div className="bg-muted/50 rounded-md p-4">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-medium text-foreground/80">
            Jacobi Operator Eigenvalue
          </span>
          <span className={`text-sm font-mono font-bold ${
            collapsed ? 'text-red-500' : eigenvalue > 0.3 ? 'text-cyan-500' : eigenvalue > 0 ? 'text-amber-500' : 'text-red-500'
          }`}>
            {collapsed ? 'COLLAPSED' : `λ₁ ≈ ${eigenvalue.toFixed(3)}`}
          </span>
        </div>
        <div className="w-full h-3 bg-muted rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all ${
              collapsed ? 'bg-red-500' : eigenvalue > 0.3 ? 'bg-cyan-500' : eigenvalue > 0 ? 'bg-amber-500' : 'bg-red-500'
            }`}
            style={{ width: `${Math.max(2, Math.min(100, (eigenvalue + 0.5) * 66))}%` }}
          />
        </div>
        <div className="flex justify-between text-[10px] text-gray-400 mt-1 font-mono">
          <span>unstable (λ₁ &lt; 0)</span>
          <span>stable (λ₁ &gt; 0)</span>
        </div>
      </div>
    </div>
  );
}
