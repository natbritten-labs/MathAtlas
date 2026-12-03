'use client';

import React, { useRef, useEffect, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

// ---------------------------------------------------------------------------
// Five Theories Gallery
// ---------------------------------------------------------------------------
// Five 3D vignettes, one per consistent superstring theory. Hover to
// highlight, click (or use the buttons) to open a fact card.
// ---------------------------------------------------------------------------

interface TheoryInfo {
  name: string;
  strings: string;
  gaugeGroup: string;
  chirality: string;
  fact: string;
  colorHex: number;
  colorCss: string;
}

const THEORIES: TheoryInfo[] = [
  {
    name: 'Type I',
    strings: 'open + closed, unoriented',
    gaugeGroup: 'SO(32)',
    chirality: 'chiral',
    fact: 'The only theory with open strings from the start. Its strings are unoriented — you cannot tell which way is "forward" along them. Charges on the string endpoints generate the gauge group SO(32).',
    colorHex: 0x34d399,
    colorCss: '#34d399',
  },
  {
    name: 'Type IIA',
    strings: 'closed, oriented',
    gaugeGroup: 'U(1) (from R-R sector)',
    chirality: 'non-chiral',
    fact: 'Closed oriented strings whose left- and right-moving fermions have opposite handedness, so the 10D physics is mirror-symmetric (non-chiral). At strong coupling it grows an eleventh dimension.',
    colorHex: 0x22d3ee,
    colorCss: '#22d3ee',
  },
  {
    name: 'Type IIB',
    strings: 'closed, oriented',
    gaugeGroup: 'none (abelian R-R fields)',
    chirality: 'chiral',
    fact: 'Closed oriented strings whose left- and right-movers have the same handedness, making the theory chiral. Remarkably, IIB is its own S-dual: strong coupling maps it back to itself.',
    colorHex: 0xf472b6,
    colorCss: '#f472b6',
  },
  {
    name: 'Heterotic SO(32)',
    strings: 'closed, hybrid',
    gaugeGroup: 'SO(32)',
    chirality: 'chiral',
    fact: 'A hybrid: bosonic-string left-movers (26D) combined with superstring right-movers (10D). The 16 mismatched dimensions live on an internal lattice that generates SO(32).',
    colorHex: 0xfbbf24,
    colorCss: '#fbbf24',
  },
  {
    name: 'Heterotic E8×E8',
    strings: 'closed, hybrid',
    gaugeGroup: 'E8 × E8',
    chirality: 'chiral',
    fact: 'The same heterotic construction with the other consistent lattice: two copies of the exceptional group E8. For a decade this was the favorite for connecting strings to particle physics.',
    colorHex: 0xa78bfa,
    colorCss: '#a78bfa',
  },
];

function makeLabelSprite(text: string, colorCss: string): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.font = 'bold 52px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = colorCss;
    ctx.fillText(text, 256, 64);
  }
  const texture = new THREE.CanvasTexture(canvas);
  const material = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthWrite: false,
  });
  const sprite = new THREE.Sprite(material);
  sprite.scale.set(4.4, 1.1, 1);
  return sprite;
}

function makeRing(radius: number, color: number, tube = 0.05): THREE.Mesh {
  const geo = new THREE.TorusGeometry(radius, tube, 12, 64);
  const mat = new THREE.MeshPhongMaterial({
    color,
    emissive: color,
    emissiveIntensity: 0.5,
  });
  return new THREE.Mesh(geo, mat);
}

function makeArrowCone(color: number): THREE.Mesh {
  const geo = new THREE.ConeGeometry(0.14, 0.36, 12);
  const mat = new THREE.MeshPhongMaterial({
    color,
    emissive: color,
    emissiveIntensity: 0.7,
  });
  return new THREE.Mesh(geo, mat);
}

export function FiveTheoriesGallery() {
  const containerRef = useRef<HTMLDivElement>(null);
  const animRef = useRef<number>(0);
  const selectedRef = useRef(0);
  const [selected, setSelected] = useState(0);

  useEffect(() => { selectedRef.current = selected; }, [selected]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0a1a);

    const width = container.clientWidth || 700;
    const height = 440;

    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 200);
    camera.position.set(0, 5, 14);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.target.set(0, 0.5, 0);
    controls.minDistance = 6;
    controls.maxDistance = 30;
    controls.maxPolarAngle = Math.PI * 0.6;

    const ambientLight = new THREE.AmbientLight(0x404040, 0.8);
    scene.add(ambientLight);
    const dirLight = new THREE.DirectionalLight(0xffffff, 0.8);
    dirLight.position.set(6, 12, 8);
    scene.add(dirLight);

    // ---- Build vignettes ----
    const groups: THREE.Group[] = [];
    const hitboxes: THREE.Mesh[] = [];
    const spinParts: THREE.Object3D[][] = [];
    const positionsX = [-8, -4, 0, 4, 8];

    THEORIES.forEach((theory, idx) => {
      const group = new THREE.Group();
      group.position.set(positionsX[idx], 0.6, 0);
      const spinners: THREE.Object3D[] = [];

      // Pedestal disc
      const pedGeo = new THREE.CylinderGeometry(1.35, 1.5, 0.12, 40);
      const pedMat = new THREE.MeshPhongMaterial({
        color: 0x1f2544,
        emissive: theory.colorHex,
        emissiveIntensity: 0.05,
      });
      const pedestal = new THREE.Mesh(pedGeo, pedMat);
      pedestal.position.y = -1.4;
      group.add(pedestal);

      if (idx === 0) {
        // Type I: open string arcs + a small unoriented closed loop
        for (let k = 0; k < 2; k++) {
          const curve = new THREE.QuadraticBezierCurve3(
            new THREE.Vector3(-0.9, -0.6 + k * 0.5, k * 0.3 - 0.15),
            new THREE.Vector3(0, 0.9 - k * 0.3, 0),
            new THREE.Vector3(0.9, -0.5 + k * 0.4, -k * 0.3 + 0.15),
          );
          const tubeGeo = new THREE.TubeGeometry(curve, 40, 0.05, 8, false);
          const tubeMat = new THREE.MeshPhongMaterial({
            color: theory.colorHex,
            emissive: theory.colorHex,
            emissiveIntensity: 0.5,
          });
          const tube = new THREE.Mesh(tubeGeo, tubeMat);
          group.add(tube);
          spinners.push(tube);
          // Endpoint dots
          for (const tEnd of [0, 1]) {
            const pt = curve.getPoint(tEnd);
            const dotGeo = new THREE.SphereGeometry(0.09, 12, 12);
            const dotMat = new THREE.MeshPhongMaterial({
              color: 0xffffff,
              emissive: 0xffffff,
              emissiveIntensity: 0.6,
            });
            const dot = new THREE.Mesh(dotGeo, dotMat);
            dot.position.copy(pt);
            tube.add(dot);
          }
        }
        const loop = makeRing(0.45, theory.colorHex);
        loop.position.set(0, -0.9, 0.4);
        loop.rotation.x = Math.PI / 3;
        group.add(loop);
        spinners.push(loop);
      } else if (idx === 1 || idx === 2) {
        // Type IIA / IIB: closed loop with direction arrows
        const ring = makeRing(0.85, theory.colorHex);
        ring.rotation.x = Math.PI / 2.4;
        group.add(ring);
        spinners.push(ring);

        // Arrows: IIA opposite directions (non-chiral), IIB same direction (chiral)
        const arrowCount = 3;
        for (let a = 0; a < arrowCount; a++) {
          const angle = (a / arrowCount) * Math.PI * 2;
          const cone = makeArrowCone(theory.colorHex);
          // IIA arrows alternate direction (non-chiral); IIB all circulate one way (chiral)
          const flip = idx === 1 && a % 2 === 1 ? -1 : 1;
          ring.add(cone);
          // Torus lies in its local XY plane, so place cones in ring-local space
          cone.position.set(Math.cos(angle) * 0.85, Math.sin(angle) * 0.85, 0);
          const tangent = new THREE.Vector3(-Math.sin(angle) * flip, Math.cos(angle) * flip, 0);
          cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tangent.normalize());
        }
      } else {
        // Heterotic: closed loop + internal lattice hint
        const ring = makeRing(0.8, theory.colorHex);
        ring.rotation.x = Math.PI / 2.4;
        group.add(ring);
        spinners.push(ring);

        const latticeMat = new THREE.PointsMaterial({
          color: theory.colorHex,
          size: 0.09,
          transparent: true,
          opacity: 0.95,
        });

        if (idx === 3) {
          // SO(32): a single spherical shell of 32 points
          const pts: number[] = [];
          for (let i = 0; i < 32; i++) {
            const phi = Math.acos(1 - (2 * (i + 0.5)) / 32);
            const theta = Math.PI * (1 + Math.sqrt(5)) * i;
            pts.push(
              0.5 * Math.sin(phi) * Math.cos(theta),
              0.5 * Math.cos(phi),
              0.5 * Math.sin(phi) * Math.sin(theta),
            );
          }
          const latGeo = new THREE.BufferGeometry();
          latGeo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
          const cloud = new THREE.Points(latGeo, latticeMat);
          group.add(cloud);
          spinners.push(cloud);
        } else {
          // E8 x E8: two cubic lattice clusters
          for (const side of [-0.55, 0.55]) {
            const pts: number[] = [];
            for (let ix = 0; ix < 3; ix++) {
              for (let iy = 0; iy < 3; iy++) {
                for (let iz = 0; iz < 3; iz++) {
                  pts.push(side + (ix - 1) * 0.22, (iy - 1) * 0.22, (iz - 1) * 0.22);
                }
              }
            }
            const latGeo = new THREE.BufferGeometry();
            latGeo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
            const cloud = new THREE.Points(latGeo, latticeMat.clone());
            group.add(cloud);
            spinners.push(cloud);
          }
        }
      }

      // Label sprite
      const label = makeLabelSprite(theory.name, theory.colorCss);
      label.position.set(0, 1.9, 0);
      group.add(label);

      // Invisible hitbox for raycasting
      const hitGeo = new THREE.SphereGeometry(1.6, 8, 8);
      const hitMat = new THREE.MeshBasicMaterial({ visible: false });
      const hitbox = new THREE.Mesh(hitGeo, hitMat);
      hitbox.userData = { index: idx };
      group.add(hitbox);
      hitboxes.push(hitbox);

      scene.add(group);
      groups.push(group);
      spinParts.push(spinners);
    });

    // Floor grid for depth
    const grid = new THREE.GridHelper(30, 30, 0x232345, 0x14142a);
    grid.position.y = -1.5;
    scene.add(grid);

    // ---- Raycasting ----
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let hoverIndex = -1;

    const updatePointer = (event: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const handlePointerMove = (event: PointerEvent) => {
      updatePointer(event);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(hitboxes, false);
      if (hits.length > 0) {
        hoverIndex = (hits[0].object.userData as { index: number }).index;
        renderer.domElement.style.cursor = 'pointer';
      } else {
        hoverIndex = -1;
        renderer.domElement.style.cursor = 'grab';
      }
    };

    const handleClick = (event: PointerEvent) => {
      updatePointer(event);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(hitboxes, false);
      if (hits.length > 0) {
        setSelected((hits[0].object.userData as { index: number }).index);
      }
    };

    renderer.domElement.addEventListener('pointermove', handlePointerMove);
    renderer.domElement.addEventListener('click', handleClick);

    // ---- Animation loop ----
    let t = 0;
    const animate = () => {
      animRef.current = requestAnimationFrame(animate);
      t += 1 / 60;

      const sel = selectedRef.current;
      groups.forEach((group, i) => {
        const targetScale = i === sel ? 1.22 : i === hoverIndex ? 1.12 : 1.0;
        const s = group.scale.x + (targetScale - group.scale.x) * 0.12;
        group.scale.setScalar(s);
        group.position.y = 0.6 + (i === sel ? 0.15 * Math.sin(t * 2) : 0);
        for (const part of spinParts[i]) {
          part.rotation.y += i === sel ? 0.02 : 0.008;
        }
      });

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
      renderer.domElement.removeEventListener('pointermove', handlePointerMove);
      renderer.domElement.removeEventListener('click', handleClick);
      controls.dispose();
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.Points || obj instanceof THREE.Line) {
          obj.geometry.dispose();
          const mat = obj.material;
          if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
          else mat.dispose();
        }
        if (obj instanceof THREE.Sprite) {
          obj.material.map?.dispose();
          obj.material.dispose();
        }
      });
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const theory = THEORIES[selected];

  return (
    <div className="bg-gray-950 rounded-lg border border-gray-800 overflow-hidden">
      <div className="flex items-center justify-between px-4 py-2 border-b border-gray-800">
        <span className="text-sm font-mono text-gray-400">The Five Consistent Superstring Theories</span>
        <span
          className="px-3 py-0.5 rounded-full text-xs font-bold"
          style={{ backgroundColor: `${theory.colorCss}22`, color: theory.colorCss }}
        >
          {theory.name}
        </span>
      </div>

      <div ref={containerRef} className="w-full cursor-grab active:cursor-grabbing" style={{ height: 440 }} />

      <div className="p-4 border-t border-gray-800 space-y-4">
        <div className="flex flex-wrap gap-2">
          {THEORIES.map((th, i) => (
            <button
              key={th.name}
              onClick={() => setSelected(i)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                i === selected
                  ? 'text-gray-950'
                  : 'bg-gray-800 hover:bg-gray-700 text-gray-300'
              }`}
              style={i === selected ? { backgroundColor: th.colorCss } : undefined}
            >
              {th.name}
            </button>
          ))}
        </div>

        <div className="bg-gray-900 rounded-md p-3 border border-gray-800">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs font-mono mb-2">
            <div>
              <span className="text-gray-500 block">strings</span>
              <span className="text-gray-200">{theory.strings}</span>
            </div>
            <div>
              <span className="text-gray-500 block">gauge group</span>
              <span style={{ color: theory.colorCss }}>{theory.gaugeGroup}</span>
            </div>
            <div>
              <span className="text-gray-500 block">chirality</span>
              <span className="text-gray-200">{theory.chirality}</span>
            </div>
          </div>
          <p className="text-sm text-gray-400">{theory.fact}</p>
        </div>

        <p className="text-sm text-gray-500">
          <strong className="text-gray-400">Hover</strong> a vignette to highlight it,{' '}
          <strong className="text-gray-400">click</strong> it (or use the buttons) for details,{' '}
          <strong className="text-gray-400">drag</strong> to orbit. Open strings with endpoints for
          Type I; circulating arrows for the closed-string Type II theories (opposite directions =
          non-chiral IIA, same direction = chiral IIB); internal lattices for the two heterotic theories.
        </p>
      </div>
    </div>
  );
}
