'use client';

import React, { useRef, useEffect, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RangeInput } from '@/components/shared/DemoControls';

// ---------------------------------------------------------------------------
// Kerr black hole geometry
// ---------------------------------------------------------------------------
// In Boyer-Lindquist coordinates, for a Kerr BH with mass M and spin a:
//   Outer horizon:  r+ = M + sqrt(M^2 - a^2)
//   Inner horizon:  r- = M - sqrt(M^2 - a^2)
//   Ergosphere (static limit): r_ergo(theta) = M + sqrt(M^2 - a^2 cos^2(theta))
//
// The ergosphere is an oblate surface that touches the outer horizon at the poles
// and bulges out at the equator.
// ---------------------------------------------------------------------------

const M_BH = 1;

function outerHorizon(a: number): number {
  return M_BH + Math.sqrt(Math.max(0, M_BH * M_BH - a * a));
}

function innerHorizon(a: number): number {
  return M_BH - Math.sqrt(Math.max(0, M_BH * M_BH - a * a));
}

function ergoRadius(a: number, theta: number): number {
  const cosTheta = Math.cos(theta);
  return M_BH + Math.sqrt(Math.max(0, M_BH * M_BH - a * a * cosTheta * cosTheta));
}

// Create a parametric surface of revolution for the ergosphere
function createErgoGeometry(a: number, segments: number = 48): THREE.BufferGeometry {
  const phiSegments = segments;
  const thetaSegments = segments;

  const positions: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= thetaSegments; i++) {
    const theta = (Math.PI * i) / thetaSegments;
    const r = ergoRadius(a, theta);

    for (let j = 0; j <= phiSegments; j++) {
      const phi = (2 * Math.PI * j) / phiSegments;

      const x = r * Math.sin(theta) * Math.cos(phi);
      const y = r * Math.cos(theta);
      const z = r * Math.sin(theta) * Math.sin(phi);

      positions.push(x, y, z);
    }
  }

  for (let i = 0; i < thetaSegments; i++) {
    for (let j = 0; j < phiSegments; j++) {
      const a0 = i * (phiSegments + 1) + j;
      const b0 = a0 + phiSegments + 1;
      indices.push(a0, b0, a0 + 1);
      indices.push(b0, b0 + 1, a0 + 1);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

interface FrameDragParticle {
  r: number;
  theta: number;
  phi: number;
  angularSpeed: number;
}

export function KerrErgosphere() {
  const containerRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const animFrameRef = useRef<number>(0);

  // Meshes that need updating when spin changes
  const outerHorizonMeshRef = useRef<THREE.Mesh | null>(null);
  const innerHorizonMeshRef = useRef<THREE.Mesh | null>(null);
  const ergoMeshRef = useRef<THREE.Mesh | null>(null);
  const particlesGroupRef = useRef<THREE.Group | null>(null);
  const particlesDataRef = useRef<FrameDragParticle[]>([]);

  const [spin, setSpin] = useState(0.7);

  // Initialize particles for frame-dragging visualization
  useEffect(() => {
    const particles: FrameDragParticle[] = [];
    const count = 40;
    for (let i = 0; i < count; i++) {
      const r = 1.5 + Math.random() * 2.5; // between inner ergo and outer ergo
      const theta = Math.PI * 0.3 + Math.random() * Math.PI * 0.4; // near equatorial
      const phi = Math.random() * Math.PI * 2;
      particles.push({
        r,
        theta,
        phi,
        angularSpeed: 0.5 + Math.random() * 1.5,
      });
    }
    particlesDataRef.current = particles;
  }, []);

  // Three.js setup
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0a0a1a');
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(
      50,
      container.clientWidth / container.clientHeight,
      0.1,
      200,
    );
    camera.position.set(5, 3, 5);
    camera.lookAt(0, 0, 0);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enablePan = false;
    controls.enableZoom = true;
    controls.minDistance = 4;
    controls.maxDistance = 30;
    controlsRef.current = controls;

    // Lighting
    scene.add(new THREE.AmbientLight(0xffffff, 0.4));
    const pl = new THREE.PointLight(0xffffff, 0.6);
    pl.position.set(10, 15, 10);
    scene.add(pl);

    // Inner horizon (dark sphere)
    const ihGeo = new THREE.SphereGeometry(1, 32, 32);
    const ihMat = new THREE.MeshPhysicalMaterial({
      color: '#4b5563',
      transparent: true,
      opacity: 0.5,
      emissive: '#4b5563',
      emissiveIntensity: 0.2,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ihMesh = new THREE.Mesh(ihGeo, ihMat);
    scene.add(ihMesh);
    innerHorizonMeshRef.current = ihMesh;

    // Outer horizon (red-black)
    const ohGeo = new THREE.SphereGeometry(1, 48, 48);
    const ohMat = new THREE.MeshPhysicalMaterial({
      color: '#ef4444',
      transparent: true,
      opacity: 0.3,
      emissive: '#ef4444',
      emissiveIntensity: 0.3,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ohMesh = new THREE.Mesh(ohGeo, ohMat);
    scene.add(ohMesh);
    outerHorizonMeshRef.current = ohMesh;

    // Black core
    const coreGeo = new THREE.SphereGeometry(0.3, 32, 32);
    const coreMat = new THREE.MeshBasicMaterial({ color: '#000000' });
    scene.add(new THREE.Mesh(coreGeo, coreMat));

    // Ergosphere (amber, oblate, translucent)
    const ergoGeo = createErgoGeometry(0.7);
    const ergoMat = new THREE.MeshPhysicalMaterial({
      color: '#f59e0b',
      transparent: true,
      opacity: 0.12,
      emissive: '#f59e0b',
      emissiveIntensity: 0.2,
      side: THREE.DoubleSide,
      depthWrite: false,
      wireframe: false,
    });
    const ergoMesh = new THREE.Mesh(ergoGeo, ergoMat);
    scene.add(ergoMesh);
    ergoMeshRef.current = ergoMesh;

    // Wireframe overlay for ergosphere
    const ergoWireGeo = createErgoGeometry(0.7);
    const ergoWireMat = new THREE.MeshBasicMaterial({
      color: '#f59e0b',
      wireframe: true,
      transparent: true,
      opacity: 0.08,
    });
    const ergoWireMesh = new THREE.Mesh(ergoWireGeo, ergoWireMat);
    scene.add(ergoWireMesh);

    // Equatorial ring
    const ringPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 128; i++) {
      const angle = (i / 128) * Math.PI * 2;
      const r = ergoRadius(0.7, Math.PI / 2);
      ringPts.push(new THREE.Vector3(r * Math.cos(angle), 0, r * Math.sin(angle)));
    }
    const ringGeo = new THREE.BufferGeometry().setFromPoints(ringPts);
    const ringMat = new THREE.LineBasicMaterial({ color: '#f59e0b', transparent: true, opacity: 0.5 });
    const ringLine = new THREE.Line(ringGeo, ringMat);
    scene.add(ringLine);

    // Particle group for frame-dragging particles
    const pGroup = new THREE.Group();
    scene.add(pGroup);
    particlesGroupRef.current = pGroup;

    // Create particle meshes
    const pGeo = new THREE.SphereGeometry(0.05, 8, 8);
    const pMat = new THREE.MeshBasicMaterial({ color: '#22d3ee' });
    for (let i = 0; i < 40; i++) {
      const pMesh = new THREE.Mesh(pGeo, pMat.clone());
      pGroup.add(pMesh);
    }

    // Spin axis indicator
    const axisGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, -3, 0),
      new THREE.Vector3(0, 3, 0),
    ]);
    const axisMat = new THREE.LineBasicMaterial({
      color: '#6b7280',
      transparent: true,
      opacity: 0.3,
    });
    scene.add(new THREE.Line(axisGeo, axisMat));

    // Animation
    function animate() {
      animFrameRef.current = requestAnimationFrame(animate);

      // Update particles (frame dragging)
      const particles = particlesDataRef.current;
      const group = particlesGroupRef.current;
      if (group && particles.length > 0) {
        for (let i = 0; i < Math.min(particles.length, group.children.length); i++) {
          const p = particles[i];
          const mesh = group.children[i] as THREE.Mesh;

          // Frame-dragging angular velocity: Omega ~ 2Ma/(r^3) for large r
          // This is a simplified model for visualization
          const currentSpin = spin;
          const omega = (2 * M_BH * currentSpin) / (p.r * p.r * p.r) + 0.05;
          p.phi += omega * p.angularSpeed * 0.02;

          const x = p.r * Math.sin(p.theta) * Math.cos(p.phi);
          const y = p.r * Math.cos(p.theta);
          const z = p.r * Math.sin(p.theta) * Math.sin(p.phi);
          mesh.position.set(x, y, z);

          // Color intensity based on frame-dragging strength
          const intensity = Math.min(1, omega * 2);
          (mesh.material as THREE.MeshBasicMaterial).color.setRGB(
            0.13 + intensity * 0.74,
            0.83 * (1 - intensity * 0.3),
            0.93 * (1 - intensity * 0.5),
          );
        }
      }

      controls.update();
      renderer.render(scene, camera);
    }
    animate();

    // Resize
    const handleResize = () => {
      if (!container) return;
      camera.aspect = container.clientWidth / container.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animFrameRef.current);
      controls.dispose();
      renderer.dispose();
      if (container && renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Update geometry when spin changes
  useEffect(() => {
    const a = spin;
    const rOuter = outerHorizon(a);
    const rInner = innerHorizon(a);

    // Update outer horizon sphere
    if (outerHorizonMeshRef.current) {
      outerHorizonMeshRef.current.geometry.dispose();
      outerHorizonMeshRef.current.geometry = new THREE.SphereGeometry(rOuter, 48, 48);
    }

    // Update inner horizon sphere
    if (innerHorizonMeshRef.current) {
      innerHorizonMeshRef.current.geometry.dispose();
      innerHorizonMeshRef.current.geometry = new THREE.SphereGeometry(Math.max(0.05, rInner), 32, 32);
    }

    // Update ergosphere
    if (ergoMeshRef.current) {
      ergoMeshRef.current.geometry.dispose();
      ergoMeshRef.current.geometry = createErgoGeometry(a);
    }

    // Update equatorial ring in scene (find it by traversing)
    const scene = sceneRef.current;
    if (scene) {
      // Update the wireframe overlay too
      scene.children.forEach((child) => {
        if (child instanceof THREE.Mesh && (child.material as THREE.MeshBasicMaterial).wireframe) {
          child.geometry.dispose();
          child.geometry = createErgoGeometry(a);
        }
        if (child instanceof THREE.Line && child !== scene.children[scene.children.length - 1]) {
          // Update equatorial ring
          const mat = (child as THREE.Line).material as THREE.LineBasicMaterial;
          if (mat.color && mat.color.getHexString() === 'f59e0b') {
            const newPts: THREE.Vector3[] = [];
            for (let i = 0; i <= 128; i++) {
              const angle = (i / 128) * Math.PI * 2;
              const r = ergoRadius(a, Math.PI / 2);
              newPts.push(new THREE.Vector3(r * Math.cos(angle), 0, r * Math.sin(angle)));
            }
            child.geometry.dispose();
            child.geometry = new THREE.BufferGeometry().setFromPoints(newPts);
          }
        }
      });
    }
  }, [spin]);

  const rPlus = outerHorizon(spin);
  const rMinus = innerHorizon(spin);
  const rErgoEq = ergoRadius(spin, Math.PI / 2);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <div ref={containerRef} className="w-full relative" style={{ height: 480 }}>
        {/* Legend */}
        <div className="absolute top-3 left-3 bg-black/60 backdrop-blur-sm rounded px-3 py-2 text-xs space-y-1 pointer-events-none">
          <div className="flex items-center gap-2">
            <span className="inline-block w-3 h-3 rounded-full bg-red-500/40 border border-red-500" />
            <span className="text-red-400">Outer horizon (r+ = {rPlus.toFixed(3)}M)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-block w-3 h-3 rounded-full bg-gray-500/40 border border-gray-500" />
            <span className="text-gray-400">Inner horizon (r- = {rMinus.toFixed(3)}M)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-block w-3 h-3 rounded-full bg-amber-500/40 border border-amber-500" />
            <span className="text-amber-400">Ergosphere (r<sub>eq</sub> = {rErgoEq.toFixed(3)}M)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-block w-2 h-2 rounded-full bg-cyan-400" />
            <span className="text-cyan-400">Frame-dragged particles</span>
          </div>
        </div>

        {/* Spin readout */}
        <div className="absolute top-3 right-3 bg-black/60 backdrop-blur-sm rounded px-3 py-2 text-xs font-mono pointer-events-none">
          <span className="text-gray-400">a/M = </span>
          <span className="text-amber-400 font-bold">{spin.toFixed(2)}</span>
        </div>
      </div>

      {/* Controls */}
      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div>
          <label className="block text-sm font-medium text-foreground/80 mb-1">
            Spin parameter a/M: {spin.toFixed(2)}
          </label>
          <RangeInput
            min={0}
            max={0.99}
            step={0.01}
            value={spin}
            onChange={(e) => setSpin(Number(e.target.value))}
            className="w-full"
          />
          <div className="flex justify-between text-xs text-gray-500 mt-0.5">
            <span>0 (Schwarzschild)</span>
            <span>0.99 (extremal)</span>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 text-xs font-mono bg-gray-100 dark:bg-gray-900/60 rounded p-2">
          <div>
            <span className="text-gray-500 block">r+</span>
            <span className="text-red-400">{rPlus.toFixed(4)}M</span>
          </div>
          <div>
            <span className="text-gray-500 block">r-</span>
            <span className="text-gray-400">{rMinus.toFixed(4)}M</span>
          </div>
          <div>
            <span className="text-gray-500 block">r<sub>ergo</sub>(eq)</span>
            <span className="text-amber-400">{rErgoEq.toFixed(4)}M</span>
          </div>
        </div>

        <p className="text-xs text-gray-500">
          As spin increases, the ergosphere bulges outward at the equator while the two horizons
          converge. Inside the ergosphere, all objects must co-rotate with the black hole (frame dragging).
        </p>
      </div>
    </div>
  );
}
