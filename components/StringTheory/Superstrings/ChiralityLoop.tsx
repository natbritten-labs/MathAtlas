'use client';

import React, { useRef, useEffect, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';

// ---------------------------------------------------------------------------
// Chirality Loop
// ---------------------------------------------------------------------------
// A closed string carries independent left-moving and right-moving waves.
// The two upper/lower rings show each family alone (with direction arrows);
// the central ring shows their superposition. The heterotic toggle treats
// left-movers as bosonic (26D) and right-movers as super (10D), with the 16
// extra left-mover dimensions curled onto an internal lattice.
// ---------------------------------------------------------------------------

const SEGMENTS = 256;
const BASE_RADIUS = 3.2;

function makeTextSprite(text: string, colorCss: string, scale = 3.6): THREE.Sprite {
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

function makeWaveLine(color: number, opacity: number): {
  line: THREE.Line;
  positions: Float32Array;
  geometry: THREE.BufferGeometry;
} {
  const positions = new Float32Array((SEGMENTS + 1) * 3);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const material = new THREE.LineBasicMaterial({ color, transparent: true, opacity });
  const line = new THREE.Line(geometry, material);
  return { line, positions, geometry };
}

export function ChiralityLoop() {
  const containerRef = useRef<HTMLDivElement>(null);
  const animRef = useRef<number>(0);

  const [speed, setSpeed] = useState(1.0);
  const [modeNumber, setModeNumber] = useState(3);
  const [heterotic, setHeterotic] = useState(false);

  const speedRef = useRef(speed);
  const modeNumberRef = useRef(modeNumber);
  const heteroticRef = useRef(heterotic);

  useEffect(() => { speedRef.current = speed; }, [speed]);
  useEffect(() => { modeNumberRef.current = modeNumber; }, [modeNumber]);
  useEffect(() => { heteroticRef.current = heterotic; }, [heterotic]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0a1a);

    const width = container.clientWidth || 700;
    const height = 480;

    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 200);
    camera.position.set(9, 6, 12);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.target.set(0, 0, 0);
    controls.minDistance = 6;
    controls.maxDistance = 35;

    const ambientLight = new THREE.AmbientLight(0x404040, 0.7);
    scene.add(ambientLight);
    const dirLight = new THREE.DirectionalLight(0xffffff, 0.6);
    dirLight.position.set(8, 14, 8);
    scene.add(dirLight);

    // ---- Three rings: left-only (top), combined (middle), right-only (bottom) ----
    const LEFT_COLOR = 0xf87171; // red
    const RIGHT_COLOR = 0x22d3ee; // cyan
    const COMBINED_COLOR = 0x818cf8; // indigo

    const leftWave = makeWaveLine(LEFT_COLOR, 0.9);
    leftWave.line.position.y = 2.6;
    scene.add(leftWave.line);

    const rightWave = makeWaveLine(RIGHT_COLOR, 0.9);
    rightWave.line.position.y = -2.6;
    scene.add(rightWave.line);

    const combinedWave = makeWaveLine(COMBINED_COLOR, 1.0);
    scene.add(combinedWave.line);

    // Faint guide circles
    const guideMat = new THREE.LineBasicMaterial({ color: 0x2a2a4a, transparent: true, opacity: 0.6 });
    const guideGeos: THREE.BufferGeometry[] = [];
    for (const y of [2.6, 0, -2.6]) {
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 96; i++) {
        const a = (i / 96) * Math.PI * 2;
        pts.push(new THREE.Vector3(Math.cos(a) * BASE_RADIUS, 0, Math.sin(a) * BASE_RADIUS));
      }
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      guideGeos.push(geo);
      const circle = new THREE.Line(geo, guideMat);
      circle.position.y = y;
      scene.add(circle);
    }

    // Direction arrows (cones riding each pure wave)
    const coneGeo = new THREE.ConeGeometry(0.13, 0.4, 12);
    const leftConeMat = new THREE.MeshPhongMaterial({ color: LEFT_COLOR, emissive: LEFT_COLOR, emissiveIntensity: 0.7 });
    const rightConeMat = new THREE.MeshPhongMaterial({ color: RIGHT_COLOR, emissive: RIGHT_COLOR, emissiveIntensity: 0.7 });
    const leftCones: THREE.Mesh[] = [];
    const rightCones: THREE.Mesh[] = [];
    for (let i = 0; i < 3; i++) {
      const lc = new THREE.Mesh(coneGeo, leftConeMat);
      lc.position.y = 2.6;
      scene.add(lc);
      leftCones.push(lc);
      const rc = new THREE.Mesh(coneGeo, rightConeMat);
      rc.position.y = -2.6;
      scene.add(rc);
      rightCones.push(rc);
    }

    // ---- Labels ----
    const leftLabel = makeTextSprite('left-movers', '#f87171');
    leftLabel.position.set(0, 4.1, 0);
    scene.add(leftLabel);
    const leftHetLabel = makeTextSprite('left-movers: bosonic (26D)', '#f87171', 5.2);
    leftHetLabel.position.set(0, 4.1, 0);
    leftHetLabel.visible = false;
    scene.add(leftHetLabel);

    const rightLabel = makeTextSprite('right-movers', '#22d3ee');
    rightLabel.position.set(0, -4.1, 0);
    scene.add(rightLabel);
    const rightHetLabel = makeTextSprite('right-movers: super (10D)', '#22d3ee', 5.2);
    rightHetLabel.position.set(0, -4.1, 0);
    rightHetLabel.visible = false;
    scene.add(rightHetLabel);

    const combinedLabel = makeTextSprite('closed string = left + right', '#818cf8', 5.2);
    combinedLabel.position.set(0, 1.1, 0);
    scene.add(combinedLabel);
    const combinedHetLabel = makeTextSprite('heterotic string', '#fbbf24', 4.2);
    combinedHetLabel.position.set(0, 1.1, 0);
    combinedHetLabel.visible = false;
    scene.add(combinedHetLabel);

    // ---- Heterotic lattice: 16 extra dims as a 4x4 glowing grid ----
    const latticeGroup = new THREE.Group();
    const latticePts: number[] = [];
    for (let ix = 0; ix < 4; ix++) {
      for (let iy = 0; iy < 4; iy++) {
        latticePts.push((ix - 1.5) * 0.42, (iy - 1.5) * 0.42, 0);
      }
    }
    const latticeGeo = new THREE.BufferGeometry();
    latticeGeo.setAttribute('position', new THREE.Float32BufferAttribute(latticePts, 3));
    const latticeMat = new THREE.PointsMaterial({ color: 0xfbbf24, size: 0.14, transparent: true, opacity: 0.95 });
    const latticeCloud = new THREE.Points(latticeGeo, latticeMat);
    latticeGroup.add(latticeCloud);
    const latticeLabel = makeTextSprite('16 extra dims on a lattice', '#fbbf24', 4.6);
    latticeLabel.position.set(0, 1.3, 0);
    latticeGroup.add(latticeLabel);
    latticeGroup.position.set(5.6, 2.6, 0);
    latticeGroup.visible = false;
    scene.add(latticeGroup);

    // ---- Animation loop ----
    let t = 0;
    const posLeft = leftWave.positions;
    const posRight = rightWave.positions;
    const posCombined = combinedWave.positions;

    const animate = () => {
      animRef.current = requestAnimationFrame(animate);
      const spd = speedRef.current;
      const k = modeNumberRef.current;
      const het = heteroticRef.current;
      t += (1 / 60) * spd;

      const amp = 0.42;
      // Heterotic: left-movers get a richer waveform (bosonic, more modes)
      const leftExtra = het ? 0.18 : 0;

      for (let i = 0; i <= SEGMENTS; i++) {
        const theta = (i / SEGMENTS) * Math.PI * 2;
        const wL = amp * Math.sin(k * theta + 2.2 * t) + leftExtra * Math.sin((k + 3) * theta + 3.1 * t);
        const wR = amp * Math.sin(k * theta - 2.2 * t);

        const rL = BASE_RADIUS + wL;
        posLeft[i * 3] = Math.cos(theta) * rL;
        posLeft[i * 3 + 1] = 0;
        posLeft[i * 3 + 2] = Math.sin(theta) * rL;

        const rR = BASE_RADIUS + wR;
        posRight[i * 3] = Math.cos(theta) * rR;
        posRight[i * 3 + 1] = 0;
        posRight[i * 3 + 2] = Math.sin(theta) * rR;

        const rC = BASE_RADIUS + wL + wR;
        posCombined[i * 3] = Math.cos(theta) * rC;
        posCombined[i * 3 + 1] = 0;
        posCombined[i * 3 + 2] = Math.sin(theta) * rC;
      }
      leftWave.geometry.attributes.position.needsUpdate = true;
      rightWave.geometry.attributes.position.needsUpdate = true;
      combinedWave.geometry.attributes.position.needsUpdate = true;

      // Arrow cones ride around: left-movers counter-clockwise, right-movers clockwise
      const up = new THREE.Vector3(0, 1, 0);
      leftCones.forEach((cone, i) => {
        const a = (i / leftCones.length) * Math.PI * 2 - (2.2 * t) / k;
        cone.position.set(Math.cos(a) * (BASE_RADIUS + 0.15), 2.6, Math.sin(a) * (BASE_RADIUS + 0.15));
        const tangent = new THREE.Vector3(Math.sin(a), 0, -Math.cos(a));
        cone.quaternion.setFromUnitVectors(up, tangent.normalize());
      });
      rightCones.forEach((cone, i) => {
        const a = (i / rightCones.length) * Math.PI * 2 + (2.2 * t) / k;
        cone.position.set(Math.cos(a) * (BASE_RADIUS + 0.15), -2.6, Math.sin(a) * (BASE_RADIUS + 0.15));
        const tangent = new THREE.Vector3(-Math.sin(a), 0, Math.cos(a));
        cone.quaternion.setFromUnitVectors(up, tangent.normalize());
      });

      // Heterotic visibility
      leftLabel.visible = !het;
      rightLabel.visible = !het;
      combinedLabel.visible = !het;
      leftHetLabel.visible = het;
      rightHetLabel.visible = het;
      combinedHetLabel.visible = het;
      latticeGroup.visible = het;
      if (het) {
        latticeCloud.rotation.y += 0.01;
        latticeCloud.rotation.x = 0.35 * Math.sin(t * 0.6);
      }

      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    // ---- Resize handler ----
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
      leftWave.geometry.dispose();
      rightWave.geometry.dispose();
      combinedWave.geometry.dispose();
      guideGeos.forEach((g) => g.dispose());
      guideMat.dispose();
      coneGeo.dispose();
      leftConeMat.dispose();
      rightConeMat.dispose();
      latticeGeo.dispose();
      latticeMat.dispose();
      scene.traverse((obj) => {
        if (obj instanceof THREE.Sprite) {
          obj.material.map?.dispose();
          obj.material.dispose();
        }
        if (obj instanceof THREE.Line) {
          const mat = obj.material;
          if (!Array.isArray(mat)) mat.dispose();
        }
      });
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div className="bg-gray-950 rounded-lg border border-gray-800 overflow-hidden">
      <div className="flex items-center justify-between px-4 py-2 border-b border-gray-800">
        <span className="text-sm font-mono text-gray-400">Left-Movers, Right-Movers &amp; the Heterotic Trick</span>
        <span
          className={`px-3 py-0.5 rounded-full text-xs font-bold ${
            heterotic ? 'bg-amber-600 text-amber-100' : 'bg-indigo-600 text-indigo-100'
          }`}
        >
          {heterotic ? 'Heterotic' : 'Closed string'}
        </span>
      </div>

      <div ref={containerRef} className="w-full cursor-grab active:cursor-grabbing" style={{ height: 480 }} />

      <div className="p-4 border-t border-gray-800 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">
              Speed: {speed.toFixed(1)}x
            </label>
            <RangeInput
              min={0.2}
              max={3.0}
              step={0.1}
              value={speed}
              onChange={(e) => setSpeed(Number(e.target.value))}
              className="w-full"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">
              Mode number: {modeNumber}
            </label>
            <RangeInput
              min={1}
              max={6}
              step={1}
              value={modeNumber}
              onChange={(e) => setModeNumber(Number(e.target.value))}
              className="w-full"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <ToggleButton
            pressed={heterotic}
            onPressedChange={() => setHeterotic(!heterotic)}
            tone="amber"
            size="default"
          >
            {heterotic ? 'Heterotic trick: ON' : 'Heterotic trick: OFF'}
          </ToggleButton>
          {heterotic && (
            <span className="text-xs font-mono text-amber-400">
              26D bosonic left + 10D super right, 16 dims on the E8&times;E8 / SO(32) lattice
            </span>
          )}
        </div>

        <p className="text-sm text-gray-500">
          <strong className="text-gray-400">Drag</strong> to orbit,{' '}
          <strong className="text-gray-400">scroll</strong> to zoom. On a closed string, waves
          circulating one way (red, left-movers) never interact with waves circulating the other way
          (cyan, right-movers) — the middle ring is simply their sum. The heterotic theories exploit
          this independence: left-movers are taken from the 26-dimensional bosonic string, right-movers
          from the 10-dimensional superstring, and the 16 mismatched dimensions are curled onto an
          internal lattice that generates the gauge group.
        </p>
      </div>
    </div>
  );
}
