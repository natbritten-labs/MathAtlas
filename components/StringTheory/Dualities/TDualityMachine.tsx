'use client';

import React, { useRef, useEffect, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

// ---------------------------------------------------------------------------
// T-Duality Machine
// ---------------------------------------------------------------------------
// A closed string on a cylinder of radius R, next to its dual description on
// a cylinder of radius alpha'/R. The left string carries (momentum n=1,
// winding w=2); the dual view carries (n=2, w=1) — swapped. Below, live
// mass-spectrum charts show the momentum tower (n/R) and winding tower (wR)
// exchanging as R crosses the self-dual radius, while the combined spectrum
// stays identical.
// ---------------------------------------------------------------------------

const ALPHA_PRIME = 1; // string units

function makeTextSprite(text: string, colorCss: string, scale = 4.2): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.font = 'bold 42px sans-serif';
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

function windingCurvePoints(radius: number, w: number): THREE.Vector3[] {
  const pts: THREE.Vector3[] = [];
  const steps = 64 * w;
  for (let i = 0; i < steps; i++) {
    const theta = (i / steps) * Math.PI * 2 * w;
    pts.push(
      new THREE.Vector3(
        radius * Math.cos(theta),
        0.85 * Math.sin(theta / w),
        radius * Math.sin(theta),
      ),
    );
  }
  return pts;
}

interface StringSide {
  group: THREE.Group;
  cylinder: THREE.Mesh;
  cylinderWire: THREE.LineSegments;
  tube: THREE.Mesh | null;
  tubeMat: THREE.MeshPhongMaterial;
  markers: THREE.Mesh[];
  winding: number;
  momentum: number;
  markerAngle: number;
}

export function TDualityMachine() {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);

  const [radius, setRadius] = useState(1.6);
  const radiusRef = useRef(radius);
  useEffect(() => { radiusRef.current = radius; }, [radius]);

  // ---- Three.js scene: the two cylinders ----
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0a1a);

    const width = container.clientWidth || 700;
    const height = 400;

    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 200);
    camera.position.set(0, 4.5, 13);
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
    controls.maxDistance = 30;

    const ambientLight = new THREE.AmbientLight(0x404040, 0.8);
    scene.add(ambientLight);
    const dirLight = new THREE.DirectionalLight(0xffffff, 0.7);
    dirLight.position.set(6, 12, 8);
    scene.add(dirLight);

    const makeSide = (
      x: number,
      color: number,
      winding: number,
      momentum: number,
    ): StringSide => {
      const group = new THREE.Group();
      group.position.x = x;

      const cylGeo = new THREE.CylinderGeometry(1, 1, 4.2, 48, 1, true);
      const cylMat = new THREE.MeshPhongMaterial({
        color: 0x1e2a5a,
        transparent: true,
        opacity: 0.22,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const cylinder = new THREE.Mesh(cylGeo, cylMat);
      group.add(cylinder);

      const wireGeo = new THREE.EdgesGeometry(
        new THREE.CylinderGeometry(1, 1, 4.2, 24, 4, true),
        10,
      );
      const wireMat = new THREE.LineBasicMaterial({ color: 0x33406e, transparent: true, opacity: 0.5 });
      const cylinderWire = new THREE.LineSegments(wireGeo, wireMat);
      group.add(cylinderWire);

      const tubeMat = new THREE.MeshPhongMaterial({
        color,
        emissive: color,
        emissiveIntensity: 0.55,
      });

      const markers: THREE.Mesh[] = [];
      const markGeo = new THREE.SphereGeometry(0.16, 16, 16);
      const markMat = new THREE.MeshPhongMaterial({
        color: 0x60a5fa,
        emissive: 0x60a5fa,
        emissiveIntensity: 0.9,
      });
      for (let i = 0; i < momentum; i++) {
        const m = new THREE.Mesh(markGeo, markMat);
        group.add(m);
        markers.push(m);
      }

      scene.add(group);
      return { group, cylinder, cylinderWire, tube: null, tubeMat, markers, winding, momentum, markerAngle: 0 };
    };

    // Original: (n=1, w=2) at radius R.  Dual: (n=2, w=1) at alpha'/R.
    const original = makeSide(-4.2, 0xc084fc, 2, 1);
    const dual = makeSide(4.2, 0xc084fc, 1, 2);

    const labelOriginal = makeTextSprite('radius R  —  momentum n=1, winding w=2', '#a5b4fc', 7.5);
    labelOriginal.position.set(-4.2, 3.2, 0);
    scene.add(labelOriginal);
    const labelDual = makeTextSprite("dual radius alpha'/R  —  momentum n=2, winding w=1", '#f9a8d4', 7.5);
    labelDual.position.set(4.2, 3.2, 0);
    scene.add(labelDual);

    const equalsLabel = makeTextSprite('=', '#ffffff', 1.6);
    equalsLabel.position.set(0, 0, 0);
    scene.add(equalsLabel);

    const rebuildTube = (side: StringSide, r: number) => {
      if (side.tube) {
        side.group.remove(side.tube);
        side.tube.geometry.dispose();
      }
      const curve = new THREE.CatmullRomCurve3(
        windingCurvePoints(r + 0.06, side.winding),
        true,
        'catmullrom',
        0.5,
      );
      const geo = new THREE.TubeGeometry(curve, 96 * side.winding, 0.055, 8, true);
      side.tube = new THREE.Mesh(geo, side.tubeMat);
      side.group.add(side.tube);
    };

    let lastR = -1;
    let t = 0;

    const animate = () => {
      animRef.current = requestAnimationFrame(animate);
      t += 1 / 60;

      const R = radiusRef.current;
      const dualR = ALPHA_PRIME / R;

      if (R !== lastR) {
        lastR = R;
        original.cylinder.scale.set(R, 1, R);
        original.cylinderWire.scale.set(R, 1, R);
        dual.cylinder.scale.set(dualR, 1, dualR);
        dual.cylinderWire.scale.set(dualR, 1, dualR);
        rebuildTube(original, R);
        rebuildTube(dual, dualR);
      }

      // Momentum markers orbit at angular speed proportional to n / radius
      const sides: Array<{ side: StringSide; r: number }> = [
        { side: original, r: R },
        { side: dual, r: dualR },
      ];
      for (const { side, r } of sides) {
        side.markerAngle += (0.9 * side.momentum) / r / 60;
        side.markers.forEach((m, i) => {
          const a = side.markerAngle + (i * Math.PI * 2) / side.markers.length;
          m.position.set(Math.cos(a) * (r + 0.12), 1.6, Math.sin(a) * (r + 0.12));
        });
        // Gentle breathing of the string tube
        if (side.tube) {
          side.tube.scale.setScalar(1 + 0.015 * Math.sin(t * 3));
        }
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
      scene.traverse((obj) => {
        if (
          obj instanceof THREE.Mesh ||
          obj instanceof THREE.LineSegments ||
          obj instanceof THREE.Line
        ) {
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

  // ---- Spectrum charts (2D canvas, redrawn when R changes) ----
  useEffect(() => {
    const canvas = chartRef.current;
    if (!canvas) return;
    const parent = canvas.parentElement;
    if (!parent) return;

    const draw = () => {
      const dpr = Math.min(window.devicePixelRatio, 2);
      const W = parent.clientWidth;
      const H = 250;
      canvas.width = Math.floor(W * dpr);
      canvas.height = Math.floor(H * dpr);
      canvas.style.width = `${W}px`;
      canvas.style.height = `${H}px`;

      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, W, H);

      const R = radiusRef.current;
      const dualR = ALPHA_PRIME / R;
      const nearSelfDual = Math.abs(R - 1) < 0.05;

      const pad = { top: 30, bottom: 26, left: 10, right: 10 };
      const plotH = H - pad.top - pad.bottom;
      const mMax = 5;
      const toY = (m: number) => pad.top + (1 - Math.min(m, mMax) / mMax) * plotH;

      // Three panels: original | shared | dual
      const panelGap = 14;
      const sharedW = Math.min(W * 0.16, 110);
      const sideW = (W - pad.left - pad.right - sharedW - panelGap * 2) / 2;
      const panels = [
        { x: pad.left, w: sideW, title: 'radius R', mom: R, wind: R, isDual: false },
        { x: pad.left + sideW + panelGap, w: sharedW, title: 'combined', mom: 0, wind: 0, isDual: false },
        { x: pad.left + sideW + panelGap + sharedW + panelGap, w: sideW, title: "radius alpha'/R", mom: dualR, wind: dualR, isDual: true },
      ];

      const MOM_COLOR = '#60a5fa';
      const WIND_COLOR = '#c084fc';

      const drawTower = (
        x: number,
        w: number,
        masses: number[],
        color: string,
        labelPrefix: string,
      ) => {
        masses.forEach((m, i) => {
          if (m > mMax) return;
          const y = toY(m);
          if (nearSelfDual) {
            ctx.shadowColor = '#fbbf24';
            ctx.shadowBlur = 8;
          }
          ctx.strokeStyle = color;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x + w, y);
          ctx.stroke();
          ctx.shadowBlur = 0;
          ctx.fillStyle = color;
          ctx.font = '9px monospace';
          ctx.textAlign = 'left';
          ctx.fillText(`${labelPrefix}${i + 1}`, x + w + 3, y + 3);
        });
      };

      for (const panel of panels) {
        // Panel frame
        ctx.strokeStyle = '#1e1e3a';
        ctx.lineWidth = 1;
        ctx.strokeRect(panel.x, pad.top, panel.w, plotH);

        ctx.fillStyle = '#9ca3af';
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(panel.title, panel.x + panel.w / 2, 18);

        if (panel.title === 'combined') {
          // Union of both towers — identical for both descriptions
          const masses: number[] = [];
          for (let n = 1; n <= 4; n++) masses.push(n / R);
          for (let w = 1; w <= 4; w++) masses.push((w * R) / ALPHA_PRIME);
          ctx.strokeStyle = '#818cf8';
          ctx.lineWidth = 2;
          for (const m of masses) {
            if (m > mMax) continue;
            const y = toY(m);
            ctx.beginPath();
            ctx.moveTo(panel.x + 6, y);
            ctx.lineTo(panel.x + panel.w - 6, y);
            ctx.stroke();
          }
          ctx.fillStyle = '#818cf8';
          ctx.font = '9px sans-serif';
          ctx.fillText('identical!', panel.x + panel.w / 2, H - 10);
          continue;
        }

        const towerW = panel.w * 0.32;
        const momX = panel.x + panel.w * 0.08;
        const windX = panel.x + panel.w * 0.56;
        const r = panel.isDual ? dualR : R;

        // Momentum tower: masses n / r
        const momMasses: number[] = [];
        for (let n = 1; n <= 4; n++) momMasses.push(n / r);
        drawTower(momX, towerW, momMasses, MOM_COLOR, 'n=');

        // Winding tower: masses w * r / alpha'
        const windMasses: number[] = [];
        for (let w = 1; w <= 4; w++) windMasses.push((w * r) / ALPHA_PRIME);
        drawTower(windX, towerW, windMasses, WIND_COLOR, 'w=');

        // Column labels
        ctx.font = '9px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = MOM_COLOR;
        ctx.fillText('momentum n/R', momX + towerW / 2, H - 10);
        ctx.fillStyle = WIND_COLOR;
        ctx.fillText('winding wR', windX + towerW / 2, H - 10);
      }

      if (nearSelfDual) {
        ctx.fillStyle = '#fbbf24';
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('SELF-DUAL RADIUS — towers coincide', W / 2, H - 10);
      }
    };

    draw();
    const handleResize = () => draw();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [radius]);

  const dualRadius = ALPHA_PRIME / radius;

  return (
    <div className="bg-gray-950 rounded-lg border border-gray-800 overflow-hidden">
      <div className="flex items-center justify-between px-4 py-2 border-b border-gray-800">
        <span className="text-sm font-mono text-gray-400">T-Duality Machine</span>
        <span
          className={`px-3 py-0.5 rounded-full text-xs font-bold ${
            Math.abs(radius - 1) < 0.05 ? 'bg-amber-500 text-gray-900' : 'bg-indigo-600 text-indigo-100'
          }`}
        >
          {Math.abs(radius - 1) < 0.05 ? 'Self-dual!' : 'Two descriptions, one physics'}
        </span>
      </div>

      <div ref={containerRef} className="w-full cursor-grab active:cursor-grabbing" style={{ height: 400 }} />

      <div className="w-full bg-[#0a0a1a] border-t border-gray-800">
        <canvas ref={chartRef} className="w-full" style={{ height: 250 }} />
      </div>

      <div className="p-4 border-t border-gray-800 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">
              Compactification radius R: {radius.toFixed(2)} &radic;&#945;&#8242;
            </label>
            <RangeInput
              min={0.4}
              max={2.5}
              step={0.01}
              value={radius}
              onChange={(e) => setRadius(Number(e.target.value))}
              className="w-full"
            />
          </div>
          <div className="flex flex-wrap gap-4 text-sm font-mono">
            <span className="text-indigo-300">R = {radius.toFixed(2)}</span>
            <span className="text-pink-300">&#945;&#8242;/R = {dualRadius.toFixed(2)}</span>
            <ActionButton onClick={() => setRadius(1.0)}>
              Snap to self-dual
            </ActionButton>
          </div>
        </div>

        <p className="text-sm text-gray-500">
          <strong className="text-gray-400">Drag</strong> to orbit,{' '}
          <strong className="text-gray-400">scroll</strong> to zoom. A string on a circle of radius
          R has momentum modes with mass n/R (blue markers orbiting) and winding modes with mass
          wR (the purple string wrapped around the cylinder). Shrink R: momentum states get heavy,
          winding states get light — exactly what a string on radius &#945;&#8242;/R would call momentum.
          The two spectra in the outer panels visibly exchange, but the combined spectrum in the
          middle never changes. The two descriptions are the <em>same physics</em>.
        </p>
      </div>
    </div>
  );
}
