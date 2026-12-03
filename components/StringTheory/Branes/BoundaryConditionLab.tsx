'use client';

import React, { useRef, useEffect, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

type EndMode = 'neumann' | 'dirichlet';

const STRING_SEGMENTS = 48;
// Where the Dirichlet hypersurface sits for each pinned coordinate
const PIN_POS = new THREE.Vector3(1.4, 0.6, 0.4);

interface PinConfig {
  x: boolean;
  y: boolean;
  z: boolean;
}

function braneLabel(pins: PinConfig): string {
  const pinned = Number(pins.x) + Number(pins.y) + Number(pins.z);
  const p = 3 - pinned;
  if (pinned === 0) return 'Space-filling brane (all Neumann)';
  return `D${p}-brane`;
}

export function BoundaryConditionLab() {
  const containerRef = useRef<HTMLDivElement>(null);
  const animRef = useRef<number>(0);

  const [modeA, setModeA] = useState<EndMode>('dirichlet');
  const [modeB, setModeB] = useState<EndMode>('neumann');
  const [pins, setPins] = useState<PinConfig>({ x: true, y: false, z: false });

  const modeARef = useRef(modeA);
  const modeBRef = useRef(modeB);
  const pinsRef = useRef(pins);
  const configDirtyRef = useRef(true);

  useEffect(() => { modeARef.current = modeA; }, [modeA]);
  useEffect(() => { modeBRef.current = modeB; }, [modeB]);
  useEffect(() => {
    pinsRef.current = pins;
    configDirtyRef.current = true;
  }, [pins]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0a1a);

    const width = container.clientWidth || 700;
    const height = 420;

    const camera = new THREE.PerspectiveCamera(55, width / height, 0.1, 100);
    camera.position.set(5.5, 3.5, 6.5);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 3;
    controls.maxDistance = 20;

    scene.add(new THREE.AmbientLight(0x404060, 0.7));
    const dirLight = new THREE.DirectionalLight(0xc7d2fe, 0.6);
    dirLight.position.set(6, 8, 4);
    scene.add(dirLight);

    const disposables: Array<{ dispose: () => void }> = [];

    // ---- Faint axes for orientation ----
    const axisMat = new THREE.LineBasicMaterial({
      color: 0x374151,
      transparent: true,
      opacity: 0.6,
    });
    const axisGeo = new THREE.BufferGeometry();
    axisGeo.setAttribute(
      'position',
      new THREE.BufferAttribute(
        new Float32Array([
          -3, 0, 0, 3, 0, 0,
          0, -2.2, 0, 0, 2.2, 0,
          0, 0, -2.6, 0, 0, 2.6,
        ]),
        3
      )
    );
    scene.add(new THREE.LineSegments(axisGeo, axisMat));
    disposables.push(axisGeo, axisMat);

    // ---- Dirichlet hypersurface visuals (rebuilt when pins change) ----
    const surfaceGroup = new THREE.Group();
    scene.add(surfaceGroup);
    let surfaceDisposables: Array<{ dispose: () => void }> = [];

    function clearSurface() {
      while (surfaceGroup.children.length > 0) {
        surfaceGroup.remove(surfaceGroup.children[0]);
      }
      for (const d of surfaceDisposables) d.dispose();
      surfaceDisposables = [];
    }

    function buildSurface(p: PinConfig) {
      clearSurface();
      const pinnedCount = Number(p.x) + Number(p.y) + Number(p.z);

      if (pinnedCount === 0) return; // space-filling: nothing to draw

      if (pinnedCount === 3) {
        // D0-brane: a glowing point
        const geo = new THREE.SphereGeometry(0.14, 16, 16);
        const mat = new THREE.MeshBasicMaterial({ color: 0x818cf8 });
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.copy(PIN_POS);
        surfaceGroup.add(mesh);
        surfaceDisposables.push(geo, mat);
        return;
      }

      if (pinnedCount === 2) {
        // D1-brane: a line along the single free axis
        const pts = new Float32Array(6);
        const a = new THREE.Vector3().copy(PIN_POS);
        const b = new THREE.Vector3().copy(PIN_POS);
        if (!p.x) { a.x = -3; b.x = 3; }
        else if (!p.y) { a.y = -2.2; b.y = 2.2; }
        else { a.z = -2.6; b.z = 2.6; }
        pts.set([a.x, a.y, a.z, b.x, b.y, b.z]);
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(pts, 3));
        const mat = new THREE.LineBasicMaterial({
          color: 0x818cf8,
          transparent: true,
          opacity: 0.95,
        });
        surfaceGroup.add(new THREE.Line(geo, mat));
        surfaceDisposables.push(geo, mat);
        return;
      }

      // pinnedCount === 1 → D2-brane: a plane perpendicular to the pinned axis
      const fillGeo = new THREE.PlaneGeometry(4.6, 3.6);
      const gridGeo = new THREE.PlaneGeometry(4.6, 3.6, 8, 6);
      const rotate = (g: THREE.PlaneGeometry) => {
        if (p.x) g.rotateY(Math.PI / 2);
        else if (p.y) g.rotateX(Math.PI / 2);
        // pinned z: default orientation (normal along z)
      };
      rotate(fillGeo);
      rotate(gridGeo);
      const fillMat = new THREE.MeshPhongMaterial({
        color: 0x6366f1,
        emissive: 0x4338ca,
        emissiveIntensity: 0.5,
        transparent: true,
        opacity: 0.18,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const gridMat = new THREE.MeshBasicMaterial({
        color: 0x818cf8,
        wireframe: true,
        transparent: true,
        opacity: 0.12,
        depthWrite: false,
      });
      const fill = new THREE.Mesh(fillGeo, fillMat);
      const grid = new THREE.Mesh(gridGeo, gridMat);
      const pos = new THREE.Vector3(
        p.x ? PIN_POS.x : 0,
        p.y ? PIN_POS.y : 0,
        p.z ? PIN_POS.z : 0
      );
      fill.position.copy(pos);
      grid.position.copy(pos);
      surfaceGroup.add(fill);
      surfaceGroup.add(grid);
      surfaceDisposables.push(fillGeo, fillMat, gridGeo, gridMat);
    }

    // ---- The string ----
    const positions = new Float32Array(STRING_SEGMENTS * 3);
    const stringGeo = new THREE.BufferGeometry();
    stringGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const stringMat = new THREE.LineBasicMaterial({ color: 0xe0e7ff });
    const stringLine = new THREE.Line(stringGeo, stringMat);
    stringLine.frustumCulled = false;
    scene.add(stringLine);
    disposables.push(stringGeo, stringMat);

    const endGeo = new THREE.SphereGeometry(0.11, 16, 16);
    const endAMat = new THREE.MeshBasicMaterial({ color: 0x818cf8 });
    const endBMat = new THREE.MeshBasicMaterial({ color: 0x34d399 });
    const endAMesh = new THREE.Mesh(endGeo, endAMat);
    const endBMesh = new THREE.Mesh(endGeo, endBMat);
    scene.add(endAMesh);
    scene.add(endBMesh);
    disposables.push(endGeo, endAMat, endBMat);

    // ---- Animation ----
    const clock = new THREE.Clock();
    let t = 0;
    const endA = new THREE.Vector3();
    const endB = new THREE.Vector3();

    function endpointPosition(
      out: THREE.Vector3,
      mode: EndMode,
      p: PinConfig,
      time: number,
      phase: number
    ) {
      // Free wander (Lissajous) in every coordinate
      out.set(
        1.8 * Math.sin(0.5 * time + phase),
        1.2 * Math.sin(0.7 * time + phase * 1.7 + 1.1),
        1.7 * Math.sin(0.4 * time + phase * 0.6 + 2.3)
      );
      if (mode === 'dirichlet') {
        // Pinned coordinates are frozen at the brane location
        if (p.x) out.x = PIN_POS.x;
        if (p.y) out.y = PIN_POS.y;
        if (p.z) out.z = PIN_POS.z;
      }
    }

    const animate = () => {
      const dt = Math.min(clock.getDelta(), 0.05);
      t += dt;

      if (configDirtyRef.current) {
        configDirtyRef.current = false;
        buildSurface(pinsRef.current);
      }

      const p = pinsRef.current;
      endpointPosition(endA, modeARef.current, p, t, 0);
      endpointPosition(endB, modeBRef.current, p, t, 2.6);

      endAMesh.position.copy(endA);
      endBMesh.position.copy(endB);
      endAMesh.scale.setScalar(1 + 0.2 * Math.sin(t * 4));
      endBMesh.scale.setScalar(1 + 0.2 * Math.sin(t * 4 + 1.5));

      // Standing waves on the string between the endpoints
      for (let k = 0; k < STRING_SEGMENTS; k++) {
        const s = k / (STRING_SEGMENTS - 1);
        const w1 = 0.30 * Math.sin(Math.PI * s) * Math.cos(3.1 * t);
        const w2 = 0.16 * Math.sin(2 * Math.PI * s) * Math.cos(5.4 * t + 0.8);
        positions[k * 3] = endA.x + (endB.x - endA.x) * s;
        positions[k * 3 + 1] = endA.y + (endB.y - endA.y) * s + w1 + w2;
        positions[k * 3 + 2] =
          endA.z + (endB.z - endA.z) * s + 0.2 * Math.sin(Math.PI * s) * Math.sin(2.2 * t);
      }
      stringGeo.attributes.position.needsUpdate = true;

      controls.update();
      renderer.render(scene, camera);
      animRef.current = requestAnimationFrame(animate);
    };
    animRef.current = requestAnimationFrame(animate);

    const handleResize = () => {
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
      clearSurface();
      for (const d of disposables) d.dispose();
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const pinnedCount = Number(pins.x) + Number(pins.y) + Number(pins.z);
  const anyDirichletEnd = modeA === 'dirichlet' || modeB === 'dirichlet';

  const toggleClasses = (active: boolean) =>
    `px-3 py-1 rounded-md text-xs font-medium transition-colors ${
      active
        ? 'bg-primary text-primary-foreground'
        : 'bg-gray-800 text-gray-400 hover:bg-gray-700'
    }`;

  return (
    <div className="bg-gray-950 rounded-lg border border-gray-800 overflow-hidden">
      <div className="flex items-center justify-between px-4 py-2 border-b border-gray-800">
        <span className="text-sm font-mono text-gray-400">
          Boundary Condition Lab
        </span>
        <span className="px-3 py-0.5 rounded-full text-xs font-bold bg-indigo-600 text-indigo-100">
          {braneLabel(pins)}
        </span>
      </div>

      <div
        ref={containerRef}
        className="w-full cursor-grab active:cursor-grabbing"
        style={{ height: 420 }}
      />

      <div className="p-4 border-t border-gray-800 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <span className="block text-sm font-medium text-gray-300">
              Endpoint modes
            </span>
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono text-indigo-400 w-14">End A</span>
              <button
                onClick={() => setModeA('neumann')}
                className={toggleClasses(modeA === 'neumann')}
              >
                Neumann (free)
              </button>
              <button
                onClick={() => setModeA('dirichlet')}
                className={toggleClasses(modeA === 'dirichlet')}
              >
                Dirichlet (pinned)
              </button>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono text-emerald-400 w-14">End B</span>
              <button
                onClick={() => setModeB('neumann')}
                className={toggleClasses(modeB === 'neumann')}
              >
                Neumann (free)
              </button>
              <button
                onClick={() => setModeB('dirichlet')}
                className={toggleClasses(modeB === 'dirichlet')}
              >
                Dirichlet (pinned)
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <span className="block text-sm font-medium text-gray-300">
              Pin coordinates (Dirichlet directions)
            </span>
            <div className="flex items-center gap-4">
              {(['x', 'y', 'z'] as const).map((axis) => (
                <label
                  key={axis}
                  className="flex items-center gap-2 text-sm text-gray-300 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={pins[axis]}
                    onChange={(e) =>
                      setPins((prev) => ({ ...prev, [axis]: e.target.checked }))
                    }
                    className="rounded accent-primary"
                  />
                  pin {axis}
                </label>
              ))}
            </div>
            <p className="text-xs font-mono text-gray-500">
              free directions p = {3 - pinnedCount} → {braneLabel(pins)}
            </p>
          </div>
        </div>

        <p className="text-sm text-gray-500">
          Each pinned coordinate is one <strong className="text-gray-400">Dirichlet</strong>{' '}
          direction; the surface where pinned endpoints must live is the D-brane.
          Pin one axis and the brane is a plane, pin two and it shrinks to a line,
          pin all three and it becomes a point.{' '}
          {anyDirichletEnd
            ? 'Watch the pinned endpoint stay glued to the glowing surface while it slides freely along it.'
            : 'Both ends are currently Neumann — the endpoints wander through all of space.'}
        </p>
      </div>
    </div>
  );
}
