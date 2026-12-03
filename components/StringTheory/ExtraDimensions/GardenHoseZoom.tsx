'use client';

import React, { useRef, useEffect, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';

// ---------------------------------------------------------------------------
// Garden-Hose Zoom
// ---------------------------------------------------------------------------
// A long hose that looks like a 1D line from far away resolves into a 2D
// cylinder as you zoom in — the classic picture of a compactified dimension.
// An ant walks around the circumference, exploring the direction a distant
// observer cannot see.
// ---------------------------------------------------------------------------

const HOSE_RADIUS = 0.5;
const HOSE_LENGTH = 40;
const ZOOM_FAR = 70;
const ZOOM_NEAR = 1.9;

function zoomToDistance(z: number): number {
  // Exponential interpolation: far → near
  return ZOOM_FAR * Math.pow(ZOOM_NEAR / ZOOM_FAR, z);
}

export function GardenHoseZoom() {
  const containerRef = useRef<HTMLDivElement>(null);
  const animRef = useRef<number>(0);

  const [zoom, setZoom] = useState(0.1);
  const [antWalking, setAntWalking] = useState(true);
  const [autoZoom, setAutoZoom] = useState(false);

  const zoomRef = useRef(zoom);
  const antWalkingRef = useRef(antWalking);
  useEffect(() => { zoomRef.current = zoom; }, [zoom]);
  useEffect(() => { antWalkingRef.current = antWalking; }, [antWalking]);

  // Auto-zoom: ping-pong the slider
  useEffect(() => {
    if (!autoZoom) return;
    let dir = 1;
    const id = setInterval(() => {
      setZoom((z) => {
        let next = z + dir * 0.004;
        if (next >= 1) { next = 1; dir = -1; }
        if (next <= 0) { next = 0; dir = 1; }
        return next;
      });
    }, 30);
    return () => clearInterval(id);
  }, [autoZoom]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x030712);
    scene.fog = new THREE.Fog(0x030712, 40, 90);

    const width = container.clientWidth || 700;
    const height = 440;

    const camera = new THREE.PerspectiveCamera(50, width / height, 0.05, 200);
    camera.position.set(0, 2, zoomToDistance(zoomRef.current));
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.enableZoom = false; // zoom is driven by the slider
    controls.enablePan = false;

    const ambient = new THREE.AmbientLight(0x404040, 0.9);
    scene.add(ambient);
    const dirLight = new THREE.DirectionalLight(0xffffff, 1.0);
    dirLight.position.set(10, 15, 10);
    scene.add(dirLight);
    const fill = new THREE.PointLight(0x818cf8, 0.7, 60);
    fill.position.set(-8, -5, 8);
    scene.add(fill);

    // ---- Hose: cylinder along x ----
    const hoseGeo = new THREE.CylinderGeometry(
      HOSE_RADIUS, HOSE_RADIUS, HOSE_LENGTH, 48, 80, true,
    );
    hoseGeo.rotateZ(Math.PI / 2);
    const hoseMat = new THREE.MeshPhongMaterial({
      color: 0x6366f1,
      emissive: 0x312e81,
      emissiveIntensity: 0.4,
      side: THREE.DoubleSide,
      shininess: 50,
    });
    const hose = new THREE.Mesh(hoseGeo, hoseMat);
    scene.add(hose);

    const hoseWireMat = new THREE.MeshBasicMaterial({
      color: 0xa5b4fc,
      wireframe: true,
      transparent: true,
      opacity: 0.15,
    });
    const hoseWire = new THREE.Mesh(hoseGeo, hoseWireMat);
    hoseWire.scale.setScalar(1.002);
    scene.add(hoseWire);

    // Circumference guide rings
    const ringGeo = new THREE.TorusGeometry(HOSE_RADIUS + 0.005, 0.008, 8, 48);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xc7d2fe,
      transparent: true,
      opacity: 0.5,
    });
    const rings: THREE.Mesh[] = [];
    for (let i = -4; i <= 4; i++) {
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.y = Math.PI / 2;
      ring.position.x = i * 4;
      rings.push(ring);
      scene.add(ring);
    }

    // ---- Ant ----
    const antGroup = new THREE.Group();
    const antBodyGeo = new THREE.SphereGeometry(0.07, 16, 16);
    const antMat = new THREE.MeshPhongMaterial({
      color: 0xef4444,
      emissive: 0xef4444,
      emissiveIntensity: 0.6,
    });
    const antBody = new THREE.Mesh(antBodyGeo, antMat);
    const antHeadGeo = new THREE.SphereGeometry(0.045, 12, 12);
    const antHead = new THREE.Mesh(antHeadGeo, antMat);
    antHead.position.set(0.09, 0, 0);
    antGroup.add(antBody);
    antGroup.add(antHead);
    scene.add(antGroup);

    // Ant trail around the circumference
    const trailPts = 90;
    const trailPositions = new Float32Array(trailPts * 3);
    const trailGeo = new THREE.BufferGeometry();
    trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPositions, 3));
    trailGeo.setDrawRange(0, 0);
    const trailMat = new THREE.LineBasicMaterial({
      color: 0xf87171,
      transparent: true,
      opacity: 0.6,
    });
    const trail = new THREE.Line(trailGeo, trailMat);
    scene.add(trail);
    let trailIndex = 0;

    let antTheta = 0;
    let antX = 0;

    const animate = () => {
      // Slider drives the camera distance; OrbitControls handles rotation
      const dist = zoomToDistance(zoomRef.current);
      controls.minDistance = dist;
      controls.maxDistance = dist;

      if (antWalkingRef.current) {
        antTheta += 0.035;
        antX = 2.5 * Math.sin(antTheta * 0.05);
        const r = HOSE_RADIUS + 0.075;
        antGroup.position.set(antX, r * Math.cos(antTheta), r * Math.sin(antTheta));
        antGroup.lookAt(antX, 0, 0);

        const ti = (trailIndex % trailPts) * 3;
        trailPositions[ti] = antX;
        trailPositions[ti + 1] = (HOSE_RADIUS + 0.03) * Math.cos(antTheta);
        trailPositions[ti + 2] = (HOSE_RADIUS + 0.03) * Math.sin(antTheta);
        trailIndex++;
        trailGeo.attributes.position.needsUpdate = true;
        trailGeo.setDrawRange(0, Math.min(trailIndex, trailPts));
      }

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
      renderer.dispose();
      hoseGeo.dispose();
      hoseMat.dispose();
      hoseWireMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      antBodyGeo.dispose();
      antHeadGeo.dispose();
      antMat.dispose();
      trailGeo.dispose();
      trailMat.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const label =
    zoom < 0.45 ? 'Looks one-dimensional' : zoom < 0.75 ? 'Getting closer…' : 'A second dimension!';
  const labelStyle =
    zoom < 0.45
      ? 'bg-gray-700 text-gray-200'
      : zoom < 0.75
        ? 'bg-indigo-600 text-indigo-100'
        : 'bg-purple-600 text-purple-100';

  return (
    <div className="bg-gray-950 rounded-lg border border-gray-800 overflow-hidden">
      <div className="flex items-center justify-between px-4 py-2 border-b border-gray-800">
        <span className="text-sm font-mono text-gray-400">The Garden Hose</span>
        <span className={`px-3 py-0.5 rounded-full text-xs font-bold ${labelStyle}`}>
          {label}
        </span>
      </div>

      <div
        ref={containerRef}
        className="w-full cursor-grab active:cursor-grabbing"
        style={{ height: 440 }}
      />

      <div className="p-4 border-t border-gray-800 space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-1">
            Zoom: {(zoom * 100).toFixed(0)}%
          </label>
          <RangeInput
            min={0}
            max={1}
            step={0.002}
            value={zoom}
            onChange={(e) => setZoom(Number(e.target.value))}
            className="w-full"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <ToggleButton
            pressed={autoZoom}
            onPressedChange={() => setAutoZoom(!autoZoom)}
            size="default"
          >
            {autoZoom ? 'Stop auto-zoom' : 'Auto-zoom'}
          </ToggleButton>
          <label className="flex items-center gap-2 text-sm text-gray-300 cursor-pointer">
            <input
              type="checkbox"
              checked={antWalking}
              onChange={(e) => setAntWalking(e.target.checked)}
              className="rounded accent-primary"
            />
            Ant walks
          </label>
        </div>

        <p className="text-sm text-gray-500">
          From far away the hose is a <strong className="text-gray-400">line</strong> —
          one dimension, position along its length. Zoom in and a second, circular
          dimension appears: the red ant happily walks{' '}
          <strong className="text-gray-400">around</strong> the circumference. A
          compactified dimension works the same way — if its circle is small enough, no
          low-energy experiment can resolve it. Drag to look around; the slider controls
          your distance.
        </p>
      </div>
    </div>
  );
}
