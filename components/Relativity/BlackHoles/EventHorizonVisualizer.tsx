'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const M = 1;
const R_EVENT_HORIZON = 2 * M;
const R_PHOTON_SPHERE = 3 * M;
const R_ISCO = 6 * M;
const B_CRITICAL = 3 * Math.sqrt(3) * M; // ~5.196

interface Photon {
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  trail: THREE.Vector3[];
  alive: boolean;
  captured: boolean;
  escaped: boolean;
}

// ---------------------------------------------------------------------------
// Photon trajectory integration (Schwarzschild geodesic in equatorial plane)
// ---------------------------------------------------------------------------

function integratePhotonStep(
  r: number,
  phi: number,
  dr: number,
  dphi: number,
  dt: number,
): { r: number; phi: number; dr: number; dphi: number } {
  // Effective potential for photons: d2r/dlambda^2 = -dV/dr
  // V_eff = L^2/(2r^2) * (1 - 2M/r)
  // The equation of motion: d^2r/dlambda^2 = L^2/r^3 - 3*M*L^2/r^4
  // We keep L implicit in dphi: L = r^2 * dphi
  const L = r * r * dphi;

  // d^2r/dlambda^2 = L^2/r^3 * (1 - 3M/r) => net radial accel
  // Actually for null geodesics: d^2r/dlambda^2 = -M/r^2 + L^2/r^3 - 3*M*L^2/r^4
  // Simplified: acceleration = L^2/r^3 - 3*M*L^2/r^4
  const accel = (L * L) / (r * r * r) - (3 * M * L * L) / (r * r * r * r);

  const newDr = dr + accel * dt;
  const newR = r + newDr * dt;
  const newDphi = L / (newR * newR);
  const newPhi = phi + newDphi * dt;

  return { r: newR, phi: newPhi, dr: newDr, dphi: newDphi };
}

function launchPhoton(impactParam: number): Photon {
  // Launch from far away, aiming at the black hole with given impact parameter
  const startR = 25;
  const startPhi = Math.PI; // coming from the left

  // For a photon at large r with impact parameter b:
  // L/E = b, and at large r, dr/dlambda ~ -E (ingoing)
  // We set E=1 => L = b, dr ~ -1
  const L = impactParam;
  const dr = -Math.sqrt(Math.max(0, 1 - (L * L) / (startR * startR) * (1 - 2 * M / startR)));

  const x = startR * Math.cos(startPhi);
  const z = startR * Math.sin(startPhi);

  return {
    position: new THREE.Vector3(x, 0, z),
    velocity: new THREE.Vector3(dr * Math.cos(startPhi), 0, dr * Math.sin(startPhi)),
    trail: [new THREE.Vector3(x, 0, z)],
    alive: true,
    captured: false,
    escaped: false,
  };
}

// ---------------------------------------------------------------------------
// Main Component
// ---------------------------------------------------------------------------

export function EventHorizonVisualizer() {
  const containerRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const animFrameRef = useRef<number>(0);
  const photonsRef = useRef<Photon[]>([]);
  const photonMeshesRef = useRef<THREE.Group | null>(null);
  const trailLinesRef = useRef<THREE.Group | null>(null);

  const [impactParam, setImpactParam] = useState(5.5);
  const [photonCount, setPhotonCount] = useState(0);

  const launchPhotonHandler = useCallback(() => {
    const photon = launchPhoton(impactParam);
    photonsRef.current.push(photon);
    setPhotonCount((c) => c + 1);
  }, [impactParam]);

  const clearPhotons = useCallback(() => {
    photonsRef.current = [];
    setPhotonCount(0);
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // Scene setup
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0a0a1a');
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(50, container.clientWidth / container.clientHeight, 0.1, 200);
    camera.position.set(0, 30, 0);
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
    controls.minDistance = 10;
    controls.maxDistance = 80;
    controlsRef.current = controls;

    // Lighting
    scene.add(new THREE.AmbientLight(0xffffff, 0.3));
    const pointLight = new THREE.PointLight(0xffffff, 0.6);
    pointLight.position.set(10, 20, 10);
    scene.add(pointLight);

    // Event horizon sphere (red, translucent)
    const ehGeo = new THREE.SphereGeometry(R_EVENT_HORIZON, 48, 48);
    const ehMat = new THREE.MeshPhysicalMaterial({
      color: '#ef4444',
      transparent: true,
      opacity: 0.25,
      emissive: '#ef4444',
      emissiveIntensity: 0.4,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    scene.add(new THREE.Mesh(ehGeo, ehMat));

    // Black core
    const coreGeo = new THREE.SphereGeometry(R_EVENT_HORIZON * 0.6, 32, 32);
    const coreMat = new THREE.MeshBasicMaterial({ color: '#000000' });
    scene.add(new THREE.Mesh(coreGeo, coreMat));

    // Photon sphere (amber, translucent)
    const psGeo = new THREE.SphereGeometry(R_PHOTON_SPHERE, 48, 48);
    const psMat = new THREE.MeshPhysicalMaterial({
      color: '#f59e0b',
      transparent: true,
      opacity: 0.12,
      emissive: '#f59e0b',
      emissiveIntensity: 0.3,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    scene.add(new THREE.Mesh(psGeo, psMat));

    // ISCO sphere (cyan, translucent)
    const iscoGeo = new THREE.SphereGeometry(R_ISCO, 48, 48);
    const iscoMat = new THREE.MeshPhysicalMaterial({
      color: '#22d3ee',
      transparent: true,
      opacity: 0.06,
      emissive: '#22d3ee',
      emissiveIntensity: 0.15,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    scene.add(new THREE.Mesh(iscoGeo, iscoMat));

    // Ring labels (equatorial rings for visual clarity)
    const ringSegments = 128;
    function addRing(radius: number, color: string) {
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= ringSegments; i++) {
        const angle = (i / ringSegments) * Math.PI * 2;
        pts.push(new THREE.Vector3(radius * Math.cos(angle), 0, radius * Math.sin(angle)));
      }
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      const mat = new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.6 });
      scene.add(new THREE.Line(geo, mat));
    }
    addRing(R_EVENT_HORIZON, '#ef4444');
    addRing(R_PHOTON_SPHERE, '#f59e0b');
    addRing(R_ISCO, '#22d3ee');

    // Groups for dynamic objects
    const photonGroup = new THREE.Group();
    scene.add(photonGroup);
    photonMeshesRef.current = photonGroup;

    const trailGroup = new THREE.Group();
    scene.add(trailGroup);
    trailLinesRef.current = trailGroup;

    // Animation loop
    const stepsPerFrame = 8;
    const dt = 0.02;

    function animate() {
      animFrameRef.current = requestAnimationFrame(animate);

      // Update photon trajectories
      const photons = photonsRef.current;
      for (const photon of photons) {
        if (!photon.alive) continue;

        // Get current polar coordinates
        const x = photon.position.x;
        const z = photon.position.z;
        let r = Math.sqrt(x * x + z * z);
        let phi = Math.atan2(z, x);

        // Compute dr and dphi from velocity
        const vr = (photon.velocity.x * x + photon.velocity.z * z) / r;
        const vphi = (photon.velocity.z * x - photon.velocity.x * z) / (r * r);

        let dr = vr;
        let dphi = vphi;

        for (let s = 0; s < stepsPerFrame; s++) {
          const result = integratePhotonStep(r, phi, dr, dphi, dt);
          r = result.r;
          phi = result.phi;
          dr = result.dr;
          dphi = result.dphi;

          if (r <= R_EVENT_HORIZON) {
            photon.alive = false;
            photon.captured = true;
            break;
          }
          if (r > 40) {
            photon.alive = false;
            photon.escaped = true;
            break;
          }
        }

        if (photon.alive || photon.captured) {
          const newX = r * Math.cos(phi);
          const newZ = r * Math.sin(phi);
          photon.position.set(newX, 0, newZ);

          // Update velocity in Cartesian
          const newVx = dr * Math.cos(phi) - r * dphi * Math.sin(phi);
          const newVz = dr * Math.sin(phi) + r * dphi * Math.cos(phi);
          photon.velocity.set(newVx, 0, newVz);

          photon.trail.push(new THREE.Vector3(newX, 0, newZ));
          if (photon.trail.length > 600) photon.trail.shift();
        }
      }

      // Rebuild visual objects
      while (photonGroup.children.length > 0) photonGroup.remove(photonGroup.children[0]);
      while (trailGroup.children.length > 0) trailGroup.remove(trailGroup.children[0]);

      for (const photon of photons) {
        if (photon.trail.length < 2) continue;

        // Determine trail color
        let trailColor = '#f59e0b'; // in flight
        if (photon.captured) trailColor = '#ef4444';
        else if (photon.escaped) trailColor = '#22d3ee';

        // Trail line
        const trailGeo = new THREE.BufferGeometry().setFromPoints(photon.trail);
        const trailMat = new THREE.LineBasicMaterial({
          color: trailColor,
          transparent: true,
          opacity: 0.7,
        });
        trailGroup.add(new THREE.Line(trailGeo, trailMat));

        // Photon dot (only if alive)
        if (photon.alive) {
          const dotGeo = new THREE.SphereGeometry(0.2, 8, 8);
          const dotMat = new THREE.MeshBasicMaterial({
            color: '#ffffff',
          });
          const dot = new THREE.Mesh(dotGeo, dotMat);
          dot.position.copy(photon.position);
          photonGroup.add(dot);

          // Glow
          const glowGeo = new THREE.SphereGeometry(0.4, 8, 8);
          const glowMat = new THREE.MeshBasicMaterial({
            color: '#f59e0b',
            transparent: true,
            opacity: 0.3,
          });
          const glow = new THREE.Mesh(glowGeo, glowMat);
          glow.position.copy(photon.position);
          photonGroup.add(glow);
        }
      }

      controls.update();
      renderer.render(scene, camera);
    }

    animate();

    // Resize handler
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
  }, []);

  const classification =
    impactParam < B_CRITICAL * 0.95
      ? 'Captured'
      : impactParam > B_CRITICAL * 1.05
        ? 'Escapes'
        : 'Near-critical (orbiting)';

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      {/* 3D viewport */}
      <div ref={containerRef} className="w-full relative" style={{ height: 480 }}>
        {/* Legend overlay */}
        <div className="absolute top-3 left-3 bg-black/60 backdrop-blur-sm rounded px-3 py-2 text-xs space-y-1 pointer-events-none">
          <div className="flex items-center gap-2">
            <span className="inline-block w-3 h-3 rounded-full bg-red-500/40 border border-red-500" />
            <span className="text-red-400">Event Horizon (r = 2M)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-block w-3 h-3 rounded-full bg-amber-500/40 border border-amber-500" />
            <span className="text-amber-400">Photon Sphere (r = 3M)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-block w-3 h-3 rounded-full bg-cyan-400/40 border border-cyan-400" />
            <span className="text-cyan-400">ISCO (r = 6M)</span>
          </div>
        </div>

        {/* Classification badge */}
        <div className="absolute top-3 right-3 bg-black/60 backdrop-blur-sm rounded px-3 py-2 text-xs font-mono pointer-events-none">
          <span className="text-gray-400">b/b<sub>crit</sub> = </span>
          <span className="text-white">{(impactParam / B_CRITICAL).toFixed(3)}</span>
          <span className="text-gray-500 ml-2">({classification})</span>
        </div>
      </div>

      {/* Controls */}
      <div className="p-4 border-t border-border bg-muted/50 space-y-4">
        <div>
          <label className="block text-sm font-medium text-foreground/80 mb-1">
            Impact Parameter b: {impactParam.toFixed(2)}M
            <span className="text-gray-500 ml-2 text-xs">(b<sub>crit</sub> = {B_CRITICAL.toFixed(2)}M)</span>
          </label>
          <RangeInput
            min={1}
            max={12}
            step={0.1}
            value={impactParam}
            onChange={(e) => setImpactParam(Number(e.target.value))}
            className="w-full"
          />
          <div className="flex justify-between text-xs text-gray-500 mt-0.5">
            <span>1M (captured)</span>
            <span>{B_CRITICAL.toFixed(1)}M (critical)</span>
            <span>12M (escape)</span>
          </div>
        </div>

        <div className="flex gap-3">
          <ActionButton onClick={launchPhotonHandler} size="default">
            Launch Photon
          </ActionButton>
          <ActionButton
            onClick={() => {
              // Launch a spread of photons
              const params = [2, 3, 4, 4.5, 5, 5.196, 5.4, 6, 7, 9];
              for (const b of params) {
                photonsRef.current.push(launchPhoton(b));
              }
              setPhotonCount((c) => c + params.length);
            }}
            size="default"
          >
            Launch Spread
          </ActionButton>
          <ActionButton onClick={clearPhotons} size="default">
            Clear ({photonCount})
          </ActionButton>
        </div>
      </div>
    </div>
  );
}
