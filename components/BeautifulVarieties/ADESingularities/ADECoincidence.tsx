'use client';

import React, { useState, useRef, useEffect } from 'react';
import * as THREE from 'three';
import {
  ADE_CORRESPONDENCE,
  type ADECorrespondenceRow,
  type PlatonicSolidKind,
} from '@/lib/beautiful-varieties/ade';
import { DynkinDiagramSVG } from './DynkinDiagram';

/**
 * A small spinning wireframe of the solid whose rotation group sits at the
 * heart of the corresponding singularity.
 */
function SolidThumbnail({
  kind,
  active,
  size = 92,
}: {
  kind: PlatonicSolidKind;
  active: boolean;
  size?: number;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const activeRef = useRef(active);
  activeRef.current = active;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
    camera.position.set(0, 0, 3.4);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(size, size);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    let geometry: THREE.BufferGeometry;
    switch (kind) {
      case 'tetrahedron':
        geometry = new THREE.TetrahedronGeometry(1.1);
        break;
      case 'octahedron':
        geometry = new THREE.OctahedronGeometry(1.15);
        break;
      case 'icosahedron':
        geometry = new THREE.IcosahedronGeometry(1.1);
        break;
      case 'prism':
        geometry = new THREE.CylinderGeometry(1.0, 1.0, 1.5, 5);
        break;
      default:
        geometry = new THREE.ConeGeometry(1.05, 1.6, 5);
        break;
    }

    const mesh = new THREE.Mesh(
      geometry,
      new THREE.MeshBasicMaterial({
        color: 0xd946ef,
        transparent: true,
        opacity: 0.12,
      })
    );
    const wire = new THREE.LineSegments(
      new THREE.EdgesGeometry(geometry),
      new THREE.LineBasicMaterial({ color: 0xf0abfc })
    );
    scene.add(mesh);
    scene.add(wire);

    let animationId = 0;
    const clock = new THREE.Clock();
    const animate = () => {
      const t = clock.getElapsedTime();
      const speed = activeRef.current ? 0.9 : 0.28;
      mesh.rotation.y = wire.rotation.y = t * speed;
      mesh.rotation.x = wire.rotation.x = 0.42 + Math.sin(t * speed * 0.5) * 0.18;
      (wire.material as THREE.LineBasicMaterial).opacity = activeRef.current ? 1 : 0.55;
      (wire.material as THREE.LineBasicMaterial).transparent = true;
      renderer.render(scene, camera);
      animationId = requestAnimationFrame(animate);
    };
    animate();

    return () => {
      cancelAnimationFrame(animationId);
      geometry.dispose();
      wire.geometry.dispose();
      (mesh.material as THREE.Material).dispose();
      (wire.material as THREE.Material).dispose();
      renderer.dispose();
      container.removeChild(renderer.domElement);
    };
  }, [kind, size]);

  return <div ref={containerRef} style={{ width: size, height: size }} />;
}

/**
 * The ADE coincidence: one list of diagrams simultaneously classifies the
 * Platonic solids, the finite subgroups of SU(2), and the simple surface
 * singularities. Click any cell to light up the whole row.
 */
export function ADECoincidence({ className = '' }: { className?: string }) {
  const [selected, setSelected] = useState<string>('E8');
  const row: ADECorrespondenceRow =
    ADE_CORRESPONDENCE.find((r) => r.id === selected) ?? ADE_CORRESPONDENCE[0];

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="w-full min-w-[640px] border-collapse">
          <thead>
            <tr className="bg-muted/50 text-left">
              <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Symmetric solid
              </th>
              <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Subgroup of SU(2)
              </th>
              <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Dynkin diagram
              </th>
              <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Singularity
              </th>
            </tr>
          </thead>
          <tbody>
            {ADE_CORRESPONDENCE.map((r) => {
              const isActive = r.id === selected;
              return (
                <tr
                  key={r.id}
                  onClick={() => setSelected(r.id)}
                  className={`cursor-pointer border-t border-border transition-colors ${
                    isActive
                      ? 'bg-primary/10'
                      : 'hover:bg-muted/50'
                  }`}
                >
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="shrink-0 rounded bg-gray-950 p-1">
                        <SolidThumbnail kind={r.solid} active={isActive} size={64} />
                      </div>
                      <span
                        className={`text-sm ${
                          isActive
                            ? 'text-module font-semibold'
                            : 'text-foreground/80'
                        }`}
                      >
                        {r.solidLabel}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div
                      className={`text-sm ${
                        isActive
                          ? 'text-module font-semibold'
                          : 'text-foreground/80'
                      }`}
                    >
                      {r.groupName}
                    </div>
                    <div className="text-xs text-muted-foreground">{r.groupOrder}</div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <DynkinDiagramSVG diagram={r.diagram} spacing={22} nodeRadius={5.5} />
                      <span
                        className={`text-sm font-semibold ${
                          isActive
                            ? 'text-module'
                            : 'text-muted-foreground'
                        }`}
                      >
                        {r.dynkinLabel}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`font-mono text-xs ${
                        isActive
                          ? 'text-module font-semibold'
                          : 'text-foreground/80'
                      }`}
                    >
                      {r.equation}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="bg-primary/10 border border-fuchsia-200 dark:border-fuchsia-900 rounded-md p-4">
        <div className="text-sm font-semibold text-module mb-1">
          {row.dynkinLabel} — {row.solidLabel}
        </div>
        <p className="text-sm text-foreground/80">{row.fact}</p>
      </div>

      <p className="text-xs text-muted-foreground">
        The same A-D-E list turns up in yet more places: the simply-laced simple Lie algebras,
        the quivers of finite representation type (Gabriel&rsquo;s theorem), the finite subgroups
        of SU(2), and the simple critical points of functions. Nobody considers this a
        coincidence any more — but a single reason covering every case is still elusive.
      </p>
    </div>
  );
}
