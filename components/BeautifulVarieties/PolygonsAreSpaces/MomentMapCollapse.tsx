'use client';

import React, { useRef, useEffect, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { distancesToEdges, type LatticePolygon } from '@/lib/beautiful-varieties/toric';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';

const TRIANGLE: LatticePolygon = [
  { x: 0, y: 0 },
  { x: 1, y: 0 },
  { x: 0, y: 1 },
];

const SCALE = 3.2; // world units per lattice unit
const TUBE_MAX = 0.42;

/**
 * The moment map made literal. The polygon lies flat on the ground; above each
 * of its points sits the torus fibre. Over the interior that fibre is a full
 * 2-torus, over an edge it degenerates to a circle, and over a vertex it
 * collapses to a point. The polygon is a picture *of* the surface.
 */
export function MomentMapCollapse({ className = '' }: { className?: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    controls: OrbitControls;
    fibre: THREE.Mesh | null;
    cursor: THREE.Mesh;
    animationId: number;
  } | null>(null);

  // Barycentric-ish cursor position inside the triangle
  const [u, setU] = useState(0.3);
  const [v, setV] = useState(0.3);
  const [mode, setMode] = useState<'p2' | 'p1'>('p2');

  const dists = distancesToEdges(TRIANGLE, { x: u, y: v });
  // Distance from the two nearest edges determines the two radii of the torus
  const sorted = [...dists].sort((a, b) => a - b);
  const fibreKind =
    sorted[1] < 0.035 ? 'point' : sorted[0] < 0.035 ? 'circle' : 'torus';

  useEffect(() => {
    if (!containerRef.current) return;
    const container = containerRef.current;
    const width = container.clientWidth;
    const height = 480;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0a1a);

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(4.6, 4.4, 5.6);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.target.set(SCALE * 0.35, 0.6, SCALE * 0.35);

    scene.add(new THREE.AmbientLight(0xffffff, 0.5));
    const key = new THREE.DirectionalLight(0xffffff, 0.8);
    key.position.set(2, 4, 3);
    scene.add(key);
    const fill = new THREE.DirectionalLight(0xd946ef, 0.45);
    fill.position.set(-2, 1, -2);
    scene.add(fill);

    // The polygon on the ground
    const shape = new THREE.Shape();
    TRIANGLE.forEach((p, i) => {
      const X = p.x * SCALE;
      const Z = p.y * SCALE;
      if (i === 0) shape.moveTo(X, Z);
      else shape.lineTo(X, Z);
    });
    shape.closePath();
    const floor = new THREE.Mesh(
      new THREE.ShapeGeometry(shape),
      new THREE.MeshBasicMaterial({
        color: 0xd946ef,
        transparent: true,
        opacity: 0.16,
        side: THREE.DoubleSide,
      })
    );
    floor.rotation.x = Math.PI / 2;
    scene.add(floor);

    // Polygon boundary
    const boundaryPts = [...TRIANGLE, TRIANGLE[0]].map(
      (p) => new THREE.Vector3(p.x * SCALE, 0.005, p.y * SCALE)
    );
    scene.add(
      new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(boundaryPts),
        new THREE.LineBasicMaterial({ color: 0xf0abfc })
      )
    );

    // Vertex markers
    for (const p of TRIANGLE) {
      const dot = new THREE.Mesh(
        new THREE.SphereGeometry(0.09, 16, 16),
        new THREE.MeshBasicMaterial({ color: 0xfef08a })
      );
      dot.position.set(p.x * SCALE, 0.02, p.y * SCALE);
      scene.add(dot);
    }

    const cursor = new THREE.Mesh(
      new THREE.SphereGeometry(0.07, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    scene.add(cursor);

    stateRef.current = {
      scene,
      camera,
      renderer,
      controls,
      fibre: null,
      cursor,
      animationId: 0,
    };

    const animate = () => {
      if (!stateRef.current) return;
      controls.update();
      renderer.render(scene, camera);
      stateRef.current.animationId = requestAnimationFrame(animate);
    };
    animate();

    const handleResize = () => {
      if (!containerRef.current || !stateRef.current) return;
      const w = containerRef.current.clientWidth;
      camera.aspect = w / height;
      camera.updateProjectionMatrix();
      renderer.setSize(w, height);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      if (stateRef.current) {
        cancelAnimationFrame(stateRef.current.animationId);
        renderer.dispose();
        container.removeChild(renderer.domElement);
        stateRef.current = null;
      }
    };
  }, []);

  // Rebuild the fibre above the cursor
  useEffect(() => {
    const st = stateRef.current;
    if (!st) return;

    if (st.fibre) {
      st.scene.remove(st.fibre);
      st.fibre.geometry.dispose();
      (st.fibre.material as THREE.Material).dispose();
    }

    const d = distancesToEdges(TRIANGLE, { x: u, y: v });
    const s = [...d].sort((a, b) => a - b);
    // Two circle radii shrink as the point approaches the two nearest edges
    const r1 = Math.max(0.02, Math.min(TUBE_MAX, s[0] * 1.5));
    const r2 = Math.max(0.02, Math.min(TUBE_MAX, s[1] * 1.5));
    const major = 0.55 + r2;

    const geometry = new THREE.TorusGeometry(major, r1, 20, 44);
    const material = new THREE.MeshPhongMaterial({
      color: 0xf0abfc,
      emissive: 0x3b0764,
      shininess: 70,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
    });
    const fibre = new THREE.Mesh(geometry, material);
    fibre.position.set(u * SCALE, 1.5, v * SCALE);
    fibre.rotation.x = Math.PI / 2;
    st.scene.add(fibre);
    st.fibre = fibre;

    st.cursor.position.set(u * SCALE, 0.03, v * SCALE);
  }, [u, v]);

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="flex flex-wrap gap-2">
        <ToggleButton pressed={mode === 'p2'} onPressedChange={() => setMode('p2')} size="default">
          Triangle → P²
        </ToggleButton>
        <ToggleButton pressed={mode === 'p1'} onPressedChange={() => setMode('p1')} size="default">
          Warm-up: segment → P¹
        </ToggleButton>
      </div>

      {mode === 'p1' ? (
        <div className="rounded-lg border border-border bg-gray-950 p-6">
          <svg viewBox="0 0 520 220" className="w-full">
            {/* the segment */}
            <line x1={60} y1={180} x2={460} y2={180} stroke="#f0abfc" strokeWidth={3} />
            <circle cx={60} cy={180} r={7} fill="#fef08a" />
            <circle cx={460} cy={180} r={7} fill="#fef08a" />
            <text x={60} y={205} textAnchor="middle" fontSize={12} fill="#9ca3af">
              0
            </text>
            <text x={460} y={205} textAnchor="middle" fontSize={12} fill="#9ca3af">
              1
            </text>

            {/* circles over interior points, collapsing at the ends */}
            {Array.from({ length: 17 }, (_, i) => {
              const t = i / 16;
              const x = 60 + t * 400;
              const r = Math.sin(Math.PI * t) * 62;
              return (
                <ellipse
                  key={i}
                  cx={x}
                  cy={100}
                  rx={9}
                  ry={r}
                  fill="none"
                  stroke="#d946ef"
                  strokeWidth={1.6}
                  opacity={0.35 + 0.5 * Math.sin(Math.PI * t)}
                />
              );
            })}
            {/* sphere outline */}
            <ellipse cx={260} cy={100} rx={200} ry={62} fill="none" stroke="#f0abfc" strokeWidth={2} />
            <text x={260} y={26} textAnchor="middle" fontSize={13} fill="#f0abfc">
              the circles sweep out a sphere — that is P¹
            </text>
          </svg>
          <p className="text-sm text-gray-300 mt-2">
            Over each interior point of the segment sits a circle; at the two ends the circle
            shrinks to nothing. Stack them up and you have built a sphere. That is the whole story
            in one dimension: <strong>a segment is P¹</strong>, and the two endpoints are the
            fixed points 0 and &infin;.
          </p>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap gap-4 items-end">
            <div className="flex-1 min-w-[160px]">
              <label className="block text-sm font-medium text-foreground/80 mb-1">
                position along edge 1: {u.toFixed(2)}
              </label>
              <RangeInput
                min={0}
                max={1}
                step={0.01}
                value={u}
                onChange={(e) => {
                  const nu = Number(e.target.value);
                  setU(nu);
                  if (nu + v > 1) setV(Math.max(0, 1 - nu));
                }}
                className="w-full"
              />
            </div>
            <div className="flex-1 min-w-[160px]">
              <label className="block text-sm font-medium text-foreground/80 mb-1">
                position along edge 2: {v.toFixed(2)}
              </label>
              <RangeInput
                min={0}
                max={1}
                step={0.01}
                value={v}
                onChange={(e) => {
                  const nv = Number(e.target.value);
                  setV(nv);
                  if (u + nv > 1) setU(Math.max(0, 1 - nv));
                }}
                className="w-full"
              />
            </div>
            <span
              className={`px-3 py-1.5 rounded-full text-sm font-medium ${
                fibreKind === 'torus'
                  ? 'bg-primary/10 text-module'
                  : fibreKind === 'circle'
                    ? 'bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300'
                    : 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300'
              }`}
            >
              fibre:{' '}
              {fibreKind === 'torus'
                ? 'a full torus T²'
                : fibreKind === 'circle'
                  ? 'a circle T¹'
                  : 'a single point'}
            </span>
          </div>

          <div
            ref={containerRef}
            className="w-full h-[480px] rounded-lg overflow-hidden border border-border"
          />
        </>
      )}

      <div className="bg-muted/50 rounded-md p-4">
        <div className="text-sm font-semibold text-module mb-1">
          The polygon is a picture of the space
        </div>
        <p className="text-sm text-foreground/80">
          The <strong>moment map</strong> takes the surface and flattens it onto the polygon,
          crushing each torus orbit to a single point. Nothing is thrown away that cannot be put
          back: over an interior point sits a full two-dimensional torus, over an edge the torus
          has lost a circle&rsquo;s worth of freedom, and over a corner it is gone entirely. Slide
          the cursor to an edge and watch the tube deflate; slide it into a corner and it vanishes.
          The whole four-real-dimensional surface is encoded in a flat triangle.
        </p>
      </div>
    </div>
  );
}
