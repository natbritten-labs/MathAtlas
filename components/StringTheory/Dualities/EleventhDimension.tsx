'use client';

import React, { useRef, useEffect, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RangeInput } from '@/components/shared/DemoControls';

// ---------------------------------------------------------------------------
// The Eleventh Dimension
// ---------------------------------------------------------------------------
// A Type IIA string fattening into a membrane as the coupling grows. The
// closed string is really an M2-brane wrapped on the hidden 11th-dimensional
// circle; its radius R11 grows with the coupling, morphing the 1D string
// into a 2D tube. Dimension readout: 10 -> 11.
// ---------------------------------------------------------------------------

function makeTextSprite(text: string, colorCss: string, scale = 4.2): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.font = 'bold 40px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = colorCss;
    ctx.fillText(text, 320, 48);
  }
  const texture = new THREE.CanvasTexture(canvas);
  const material = new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false });
  const sprite = new THREE.Sprite(material);
  sprite.scale.set(scale, scale * 0.15, 1);
  return sprite;
}

function stringCurve(): THREE.CatmullRomCurve3 {
  const pts: THREE.Vector3[] = [];
  const N = 48;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2;
    const r = 3 + 0.45 * Math.sin(3 * a);
    pts.push(new THREE.Vector3(r * Math.cos(a), 0.5 * Math.sin(2 * a), r * Math.sin(a)));
  }
  return new THREE.CatmullRomCurve3(pts, true, 'catmullrom', 0.5);
}

export function EleventhDimension() {
  const containerRef = useRef<HTMLDivElement>(null);
  const animRef = useRef<number>(0);

  const [coupling, setCoupling] = useState(0.05); // g in [0.02, 1]
  const couplingRef = useRef(coupling);
  useEffect(() => { couplingRef.current = coupling; }, [coupling]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0a1a);

    const width = container.clientWidth || 700;
    const height = 440;

    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 200);
    camera.position.set(6, 5, 10);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.target.set(0, 0, 0);
    controls.minDistance = 5;
    controls.maxDistance = 30;

    const ambientLight = new THREE.AmbientLight(0x404040, 0.8);
    scene.add(ambientLight);
    const dirLight = new THREE.DirectionalLight(0xffffff, 0.8);
    dirLight.position.set(8, 12, 6);
    scene.add(dirLight);

    const curve = stringCurve();

    // Membrane tube (radius grows with coupling)
    const tubeMat = new THREE.MeshPhongMaterial({
      color: 0x818cf8,
      emissive: 0x6366f1,
      emissiveIntensity: 0.35,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
    });
    const wireMat = new THREE.MeshBasicMaterial({
      color: 0xa5b4fc,
      wireframe: true,
      transparent: true,
      opacity: 0.25,
    });
    let tube: THREE.Mesh | null = null;
    let tubeWire: THREE.Mesh | null = null;

    // Cross-section ring: highlights the hidden M-theory circle
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.95,
    });
    let ring: THREE.Mesh | null = null;

    const ringLabel = makeTextSprite('the 11th-dimension circle', '#fbbf24', 4.6);
    scene.add(ringLabel);

    const rebuild = (g: number) => {
      const r11 = 0.02 + g * 1.1; // membrane radius grows with coupling

      if (tube) {
        scene.remove(tube);
        tube.geometry.dispose();
      }
      if (tubeWire) {
        scene.remove(tubeWire);
        tubeWire.geometry.dispose();
      }
      if (ring) {
        scene.remove(ring);
        ring.geometry.dispose();
      }

      const tubeGeo = new THREE.TubeGeometry(curve, 160, r11, 24, true);
      tube = new THREE.Mesh(tubeGeo, tubeMat);
      scene.add(tube);
      tubeWire = new THREE.Mesh(tubeGeo.clone(), wireMat);
      scene.add(tubeWire);

      // Cross-section torus ring at a fixed point on the curve
      const ringGeo = new THREE.TorusGeometry(Math.max(r11, 0.05) + 0.03, 0.028, 8, 40);
      ring = new THREE.Mesh(ringGeo, ringMat);
      const pos = curve.getPoint(0.12);
      const tangent = curve.getTangent(0.12);
      ring.position.copy(pos);
      ring.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), tangent.normalize());
      scene.add(ring);

      ringLabel.position.copy(pos).add(new THREE.Vector3(0, r11 + 1.0, 0));
    };

    let lastG = -1;
    let t = 0;

    const animate = () => {
      animRef.current = requestAnimationFrame(animate);
      t += 1 / 60;

      const g = couplingRef.current;
      if (g !== lastG) {
        lastG = g;
        rebuild(g);
      }

      if (tube) tube.rotation.y += 0.003;
      if (tubeWire) tubeWire.rotation.y += 0.003;
      if (ring) {
        // Keep the cross-section ring glued to the rotating tube
        const u = 0.12;
        const pos = curve.getPoint(u).applyAxisAngle(new THREE.Vector3(0, 1, 0), tube ? tube.rotation.y : 0);
        const tangent = curve.getTangent(u).applyAxisAngle(new THREE.Vector3(0, 1, 0), tube ? tube.rotation.y : 0);
        ring.position.copy(pos);
        ring.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), tangent.normalize());
        const pulse = 1 + 0.08 * Math.sin(t * 4);
        ring.scale.setScalar(pulse);
        ringLabel.position.copy(pos).add(new THREE.Vector3(0, (0.02 + g * 1.1) + 1.0, 0));
      }

      controls.update();
      renderer.render(scene, camera);
    };
    animate();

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
      controls.dispose();
      if (tube) tube.geometry.dispose();
      if (tubeWire) tubeWire.geometry.dispose();
      if (ring) ring.geometry.dispose();
      tubeMat.dispose();
      wireMat.dispose();
      ringMat.dispose();
      ringLabel.material.map?.dispose();
      ringLabel.material.dispose();
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const r11 = 0.02 + coupling * 1.1;
  const dimBlend = Math.min(coupling / 0.7, 1);
  const effectiveDim = 10 + dimBlend;

  return (
    <div className="bg-gray-950 rounded-lg border border-gray-800 overflow-hidden">
      <div className="flex items-center justify-between px-4 py-2 border-b border-gray-800">
        <span className="text-sm font-mono text-gray-400">IIA at Strong Coupling: String &rarr; Membrane</span>
        <span
          className={`px-3 py-0.5 rounded-full text-xs font-bold ${
            effectiveDim > 10.9 ? 'bg-amber-500 text-gray-900' : 'bg-indigo-600 text-indigo-100'
          }`}
        >
          {effectiveDim > 10.9 ? '11 dimensions' : effectiveDim < 10.1 ? '10 dimensions' : '10 → 11 ...'}
        </span>
      </div>

      <div ref={containerRef} className="w-full cursor-grab active:cursor-grabbing" style={{ height: 440 }} />

      <div className="p-4 border-t border-gray-800 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">
              String coupling g: {coupling.toFixed(2)}
            </label>
            <RangeInput
              min={0.02}
              max={1}
              step={0.01}
              value={coupling}
              onChange={(e) => setCoupling(Number(e.target.value))}
              className="w-full"
            />
          </div>
          <div className="flex flex-wrap gap-4 text-sm font-mono">
            <span className="text-amber-400">R&#8321;&#8321; &prop; g = {r11.toFixed(2)}</span>
            <span className="text-indigo-300">
              spacetime dims: {effectiveDim.toFixed(effectiveDim === 10 || effectiveDim === 11 ? 0 : 1)}
            </span>
          </div>
        </div>

        <p className="text-sm text-gray-500">
          <strong className="text-gray-400">Drag</strong> to orbit,{' '}
          <strong className="text-gray-400">scroll</strong> to zoom. At weak coupling the object
          looks like a one-dimensional closed string. But the IIA string is secretly a{' '}
          <strong className="text-gray-400">membrane</strong> (an M2-brane) wrapped around a tiny
          circle — the 11th dimension — whose radius grows with the coupling. Slide g up: the
          &quot;string&quot; fattens into a tube, the hidden circle (amber ring) becomes visible,
          and ten-dimensional string theory reveals itself as eleven-dimensional M-theory.
        </p>
      </div>
    </div>
  );
}
