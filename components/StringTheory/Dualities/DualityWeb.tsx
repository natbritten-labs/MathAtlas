'use client';

import React, { useRef, useEffect, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

// ---------------------------------------------------------------------------
// Duality Web
// ---------------------------------------------------------------------------
// Six luminous nodes — the five superstring theories plus 11D supergravity —
// orbiting an M-theory core, connected by labeled duality edges. Hover to
// highlight, click a node for its fact card, drag to explore.
// ---------------------------------------------------------------------------

interface WebNode {
  name: string;
  short: string;
  colorHex: number;
  colorCss: string;
  fact: string;
  connections: string;
}

const NODES: WebNode[] = [
  {
    name: 'Type I',
    short: 'I',
    colorHex: 0x34d399,
    colorCss: '#34d399',
    fact: 'Open and closed unoriented strings with gauge group SO(32). At strong coupling it becomes the weakly coupled heterotic SO(32) theory.',
    connections: 'S-dual to heterotic SO(32)',
  },
  {
    name: 'Type IIA',
    short: 'IIA',
    colorHex: 0x22d3ee,
    colorCss: '#22d3ee',
    fact: 'Non-chiral closed strings. Crank up the coupling and an 11th dimension grows: IIA at strong coupling IS M-theory on a circle.',
    connections: 'T-dual to IIB; strong coupling → 11D',
  },
  {
    name: 'Type IIB',
    short: 'IIB',
    colorHex: 0xf472b6,
    colorCss: '#f472b6',
    fact: 'Chiral closed strings. Remarkably self-dual under S-duality: the strongly coupled theory is IIB again with g → 1/g.',
    connections: 'T-dual to IIA; S-dual to itself',
  },
  {
    name: 'Heterotic SO(32)',
    short: 'HO',
    colorHex: 0xfbbf24,
    colorCss: '#fbbf24',
    fact: 'The hybrid string with the SO(32) lattice. Its strong-coupling limit is the Type I string — two utterly different constructions, one theory.',
    connections: 'T-dual to het E8×E8; S-dual to Type I',
  },
  {
    name: 'Heterotic E8×E8',
    short: 'HE',
    colorHex: 0xa78bfa,
    colorCss: '#a78bfa',
    fact: 'The hybrid string with the E8×E8 lattice. At strong coupling it becomes 11D M-theory on a line segment, with one E8 living on each end wall.',
    connections: 'T-dual to het SO(32); strong coupling → 11D on an interval',
  },
  {
    name: '11D Supergravity',
    short: 'SUGRA',
    colorHex: 0xf87171,
    colorCss: '#f87171',
    fact: 'Not a string theory at all — the unique supersymmetric theory of gravity in eleven dimensions, from 1978. It is the low-energy limit of M-theory.',
    connections: 'Low-energy limit of M-theory; compactify to reach IIA and het E8×E8',
  },
];

interface WebEdge {
  a: number;
  b: number;
  label: string;
  colorHex: number;
}

const EDGES: WebEdge[] = [
  { a: 1, b: 2, label: 'T-duality', colorHex: 0x60a5fa },
  { a: 3, b: 4, label: 'T-duality', colorHex: 0x60a5fa },
  { a: 0, b: 3, label: 'S-duality', colorHex: 0xf472b6 },
  { a: 1, b: 5, label: 'compactify on circle', colorHex: 0xfbbf24 },
  { a: 4, b: 5, label: 'compactify on interval', colorHex: 0xfbbf24 },
];

function makeGlowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.25, 'rgba(255,255,255,0.5)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
  }
  return new THREE.CanvasTexture(canvas);
}

function makeTextSprite(text: string, colorCss: string, fontPx = 44, scale = 3.6): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.font = `bold ${fontPx}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = colorCss;
    ctx.fillText(text, 256, 48);
  }
  const texture = new THREE.CanvasTexture(canvas);
  const material = new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false });
  const sprite = new THREE.Sprite(material);
  sprite.scale.set(scale, scale * 0.1875, 1);
  return sprite;
}

export function DualityWeb() {
  const containerRef = useRef<HTMLDivElement>(null);
  const animRef = useRef<number>(0);
  const selectedRef = useRef<number>(-1);
  const [selected, setSelected] = useState(-1);

  useEffect(() => { selectedRef.current = selected; }, [selected]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x030712);

    const width = container.clientWidth || 700;
    const height = 520;

    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 300);
    camera.position.set(0, 7, 17);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.target.set(0, 0, 0);
    controls.minDistance = 8;
    controls.maxDistance = 45;

    const ambientLight = new THREE.AmbientLight(0x404040, 0.8);
    scene.add(ambientLight);
    const coreLight = new THREE.PointLight(0x818cf8, 60, 60);
    coreLight.position.set(0, 0, 0);
    scene.add(coreLight);

    const glowTexture = makeGlowTexture();

    // ---- Starfield ----
    const starCount = 500;
    const starPositions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const r = 40 + Math.random() * 60;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPositions[i * 3 + 1] = r * Math.cos(phi);
      starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    const starMat = new THREE.PointsMaterial({
      color: 0x8888bb,
      size: 0.14,
      transparent: true,
      opacity: 0.7,
    });
    scene.add(new THREE.Points(starGeo, starMat));

    // ---- M-theory core ----
    const web = new THREE.Group();
    scene.add(web);

    const coreGeo = new THREE.SphereGeometry(1.15, 32, 32);
    const coreMat = new THREE.MeshPhongMaterial({
      color: 0xc7d2fe,
      emissive: 0x818cf8,
      emissiveIntensity: 1.0,
    });
    const core = new THREE.Mesh(coreGeo, coreMat);
    web.add(core);

    const coreGlowMat = new THREE.SpriteMaterial({
      map: glowTexture,
      color: 0x818cf8,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const coreGlow = new THREE.Sprite(coreGlowMat);
    coreGlow.scale.set(6.5, 6.5, 1);
    web.add(coreGlow);

    const coreLabel = makeTextSprite('M-THEORY', '#c7d2fe', 52, 4.6);
    coreLabel.position.set(0, 2.1, 0);
    web.add(coreLabel);

    // ---- Nodes ----
    const nodeMeshes: THREE.Mesh[] = [];
    const nodeGroups: THREE.Group[] = [];
    const RADIUS = 7;

    NODES.forEach((node, i) => {
      const angle = (i / NODES.length) * Math.PI * 2;
      const y = i % 2 === 0 ? 1.1 : -1.1;
      const group = new THREE.Group();
      group.position.set(Math.cos(angle) * RADIUS, y, Math.sin(angle) * RADIUS);

      const geo = new THREE.SphereGeometry(0.62, 24, 24);
      const mat = new THREE.MeshPhongMaterial({
        color: node.colorHex,
        emissive: node.colorHex,
        emissiveIntensity: 0.7,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.userData = { index: i };
      group.add(mesh);
      nodeMeshes.push(mesh);

      const glowMat = new THREE.SpriteMaterial({
        map: glowTexture,
        color: node.colorHex,
        transparent: true,
        opacity: 0.7,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const glow = new THREE.Sprite(glowMat);
      glow.scale.set(2.8, 2.8, 1);
      group.add(glow);

      const label = makeTextSprite(node.name, node.colorCss, 40, 4.4);
      label.position.set(0, 1.25, 0);
      group.add(label);

      // IIB self-duality ring
      if (i === 2) {
        const ringGeo = new THREE.TorusGeometry(1.05, 0.035, 8, 48);
        const ringMat = new THREE.MeshBasicMaterial({
          color: 0xf472b6,
          transparent: true,
          opacity: 0.8,
        });
        const ring = new THREE.Mesh(ringGeo, ringMat);
        ring.rotation.x = Math.PI / 2.5;
        group.add(ring);
        const selfLabel = makeTextSprite('S-dual to itself', '#f9a8d4', 34, 3.2);
        selfLabel.position.set(0, -1.35, 0);
        group.add(selfLabel);
      }

      web.add(group);
      nodeGroups.push(group);
    });

    // ---- Duality edges between nodes ----
    const edgeMats: THREE.LineBasicMaterial[] = [];
    EDGES.forEach((edge) => {
      const pa = nodeGroups[edge.a].position;
      const pb = nodeGroups[edge.b].position;
      const mid = pa.clone().add(pb).multiplyScalar(0.5);
      mid.multiplyScalar(1.35); // bow outward, away from the core
      const curve = new THREE.QuadraticBezierCurve3(pa.clone(), mid, pb.clone());
      const pts = curve.getPoints(40);
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      const mat = new THREE.LineBasicMaterial({
        color: edge.colorHex,
        transparent: true,
        opacity: 0.75,
      });
      edgeMats.push(mat);
      web.add(new THREE.Line(geo, mat));

      const label = makeTextSprite(edge.label, `#${edge.colorHex.toString(16).padStart(6, '0')}`, 34, 3.6);
      label.position.copy(curve.getPoint(0.5));
      label.position.y += 0.35;
      web.add(label);
    });

    // ---- Faint spokes: every theory is a limit of M-theory ----
    const spokeMat = new THREE.LineBasicMaterial({
      color: 0x818cf8,
      transparent: true,
      opacity: 0.22,
    });
    nodeGroups.forEach((group) => {
      const geo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, 0, 0),
        group.position.clone(),
      ]);
      web.add(new THREE.Line(geo, spokeMat));
    });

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
      const hits = raycaster.intersectObjects(nodeMeshes, false);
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
      const hits = raycaster.intersectObjects(nodeMeshes, false);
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

      // The whole web slowly orbits the core
      web.rotation.y += 0.0018;

      // Core breathes
      const breathe = 1 + 0.05 * Math.sin(t * 1.4);
      core.scale.setScalar(breathe);
      coreGlow.scale.set(6.5 * breathe + 0.5 * Math.sin(t * 0.9), 6.5 * breathe + 0.5 * Math.sin(t * 0.9), 1);

      const sel = selectedRef.current;
      nodeGroups.forEach((group, i) => {
        const targetScale = i === sel ? 1.5 : i === hoverIndex ? 1.25 : 1.0;
        const s = group.scale.x + (targetScale - group.scale.x) * 0.12;
        group.scale.setScalar(s);
        // Gentle bobbing
        group.position.y = (i % 2 === 0 ? 1.1 : -1.1) + 0.18 * Math.sin(t * 0.9 + i * 1.7);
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
      glowTexture.dispose();
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.Points || obj instanceof THREE.Line) {
          obj.geometry.dispose();
          const mat = obj.material;
          if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
          else mat.dispose();
        }
        if (obj instanceof THREE.Sprite) {
          if (obj.material.map !== glowTexture) obj.material.map?.dispose();
          obj.material.dispose();
        }
      });
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const node = selected >= 0 ? NODES[selected] : null;

  return (
    <div className="bg-gray-950 rounded-lg border border-gray-800 overflow-hidden">
      <div className="flex items-center justify-between px-4 py-2 border-b border-gray-800">
        <span className="text-sm font-mono text-gray-400">The Duality Web — One Theory, Six Faces</span>
        <span className="px-3 py-0.5 rounded-full text-xs font-bold bg-indigo-600 text-indigo-100">
          1995
        </span>
      </div>

      <div ref={containerRef} className="w-full cursor-grab active:cursor-grabbing" style={{ height: 520 }} />

      <div className="p-4 border-t border-gray-800 space-y-4">
        <div className="flex flex-wrap gap-2">
          {NODES.map((n, i) => (
            <button
              key={n.name}
              onClick={() => setSelected(i)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                i === selected ? 'text-gray-950' : 'bg-gray-800 hover:bg-gray-700 text-gray-300'
              }`}
              style={i === selected ? { backgroundColor: n.colorCss } : undefined}
            >
              {n.name}
            </button>
          ))}
        </div>

        {node ? (
          <div className="bg-gray-900 rounded-md p-3 border border-gray-800">
            <div className="flex items-baseline gap-3 mb-1">
              <span className="font-bold text-sm" style={{ color: node.colorCss }}>{node.name}</span>
              <span className="text-xs font-mono text-gray-500">{node.connections}</span>
            </div>
            <p className="text-sm text-gray-400">{node.fact}</p>
          </div>
        ) : (
          <div className="bg-gray-900 rounded-md p-3 border border-gray-800">
            <p className="text-sm text-gray-500">
              Click a glowing node (or a button above) to read its fact card.
            </p>
          </div>
        )}

        <p className="text-sm text-gray-500">
          <strong className="text-gray-400">Drag</strong> to orbit,{' '}
          <strong className="text-gray-400">scroll</strong> to zoom. Blue edges are T-dualities,
          pink are S-dualities, amber are compactification limits, and the faint spokes remind you
          that every node is a corner of the same M-theory. What looked like five rival theories —
          plus one non-string theory of gravity — turned out to be six windows into a single,
          eleven-dimensional whole.
        </p>
      </div>
    </div>
  );
}
