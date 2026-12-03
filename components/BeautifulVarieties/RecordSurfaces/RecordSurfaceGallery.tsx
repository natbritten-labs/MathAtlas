'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { marchingCubes } from '@/lib/minimal-surfaces/tpms';
import { RECORD_SURFACES, type RecordSurface } from '@/lib/beautiful-varieties/record-surfaces';
import { ToggleButton } from '@/components/shared/DemoControls';

const QUALITY = [
  { label: 'Fast', res: 64 },
  { label: 'Fine', res: 96 },
  { label: 'Museum', res: 128 },
];

/**
 * The record ladder, rendered by marching cubes. High-degree polynomials blow
 * up far from the origin, so triangles reaching past the surface's clipRadius
 * are discarded — otherwise the isosurface picks up spurious sheets where the
 * sampling box cuts through steep regions.
 */
function buildGeometry(surface: RecordSurface, resolution: number): THREE.BufferGeometry {
  const { positions, normals } = marchingCubes(surface, resolution, 1);

  const keptPos: number[] = [];
  const keptNorm: number[] = [];
  const r2 = surface.clipRadius * surface.clipRadius;

  for (let t = 0; t + 8 < positions.length; t += 9) {
    let inside = true;
    for (let v = 0; v < 3; v++) {
      const x = positions[t + v * 3];
      const y = positions[t + v * 3 + 1];
      const z = positions[t + v * 3 + 2];
      if (x * x + y * y + z * z > r2) {
        inside = false;
        break;
      }
    }
    if (!inside) continue;
    for (let k = 0; k < 9; k++) {
      keptPos.push(positions[t + k]);
      keptNorm.push(normals[t + k]);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(keptPos, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(keptNorm, 3));
  return geometry;
}

function makeMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      lightDir1: { value: new THREE.Vector3(1, 1, 1).normalize() },
      lightDir2: { value: new THREE.Vector3(-1, 0.4, -0.6).normalize() },
    },
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vWorldPosition;
      void main() {
        vNormal = normalize(normalMatrix * normal);
        vWorldPosition = (modelMatrix * vec4(position, 1.0)).xyz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 lightDir1;
      uniform vec3 lightDir2;
      varying vec3 vNormal;
      varying vec3 vWorldPosition;

      void main() {
        vec3 normal = normalize(vNormal);
        if (!gl_FrontFacing) normal = -normal;
        vec3 viewDir = normalize(cameraPosition - vWorldPosition);
        float fresnel = pow(1.0 - abs(dot(normal, viewDir)), 2.5);

        vec3 warm = vec3(0.94, 0.35, 0.85);
        vec3 cool = vec3(0.36, 0.16, 0.62);
        vec3 baseColor = mix(cool, warm, 0.5 + 0.5 * normal.y) + fresnel * vec3(0.30, 0.10, 0.34);

        float diff1 = max(dot(normal, lightDir1), 0.0) * 0.62;
        float diff2 = max(dot(normal, lightDir2), 0.0) * 0.30;
        vec3 halfDir = normalize(lightDir1 + viewDir);
        float spec = pow(max(dot(normal, halfDir), 0.0), 48.0) * 0.55;

        gl_FragColor = vec4(baseColor * (0.26 + diff1 + diff2) + vec3(spec), 1.0);
      }
    `,
    side: THREE.DoubleSide,
  });
}

export function RecordSurfaceGallery({ className = '' }: { className?: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    controls: OrbitControls;
    mesh: THREE.Mesh | null;
    animationId: number;
  } | null>(null);

  const [index, setIndex] = useState(3); // open on the Barth sextic
  const [quality, setQuality] = useState(0);
  const [autoRotate, setAutoRotate] = useState(true);
  const [building, setBuilding] = useState(false);

  const surface = RECORD_SURFACES[index];

  useEffect(() => {
    if (!containerRef.current) return;
    const container = containerRef.current;
    const width = container.clientWidth;
    const height = 560;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0a1a);

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(3.0, 2.2, 3.0);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.9;

    sceneRef.current = { scene, camera, renderer, controls, mesh: null, animationId: 0 };

    const animate = () => {
      if (!sceneRef.current) return;
      controls.update();
      renderer.render(scene, camera);
      sceneRef.current.animationId = requestAnimationFrame(animate);
    };
    animate();

    const handleResize = () => {
      if (!containerRef.current || !sceneRef.current) return;
      const w = containerRef.current.clientWidth;
      camera.aspect = w / height;
      camera.updateProjectionMatrix();
      renderer.setSize(w, height);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      if (sceneRef.current) {
        cancelAnimationFrame(sceneRef.current.animationId);
        if (sceneRef.current.mesh) {
          sceneRef.current.mesh.geometry.dispose();
          (sceneRef.current.mesh.material as THREE.Material).dispose();
        }
        renderer.dispose();
        container.removeChild(renderer.domElement);
        sceneRef.current = null;
      }
    };
  }, []);

  // Rebuild the isosurface on selection/quality change. Marching cubes at 128³
  // on a degree-12 polynomial takes a moment, so yield first to let the
  // "extracting" indicator paint.
  const rebuild = useCallback(() => {
    if (!sceneRef.current) return;
    setBuilding(true);
    const handle = window.setTimeout(() => {
      if (!sceneRef.current) return;
      const { scene } = sceneRef.current;
      if (sceneRef.current.mesh) {
        scene.remove(sceneRef.current.mesh);
        sceneRef.current.mesh.geometry.dispose();
        (sceneRef.current.mesh.material as THREE.Material).dispose();
      }
      const mesh = new THREE.Mesh(
        buildGeometry(RECORD_SURFACES[index], QUALITY[quality].res),
        makeMaterial()
      );
      scene.add(mesh);
      sceneRef.current.mesh = mesh;
      setBuilding(false);
    }, 30);
    return () => window.clearTimeout(handle);
  }, [index, quality]);

  useEffect(() => rebuild(), [rebuild]);

  useEffect(() => {
    if (sceneRef.current) sceneRef.current.controls.autoRotate = autoRotate;
  }, [autoRotate]);

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="flex flex-wrap gap-2">
        {RECORD_SURFACES.map((s, i) => (
          <ToggleButton
            pressed={index === i}
            onPressedChange={() => setIndex(i)}
            size="default"
            key={s.name}
          >
            <span className="font-mono text-xs opacity-70">d={s.degree}</span> {s.nodes}
          </ToggleButton>
        ))}
      </div>

      <div className="flex flex-wrap gap-4 items-center">
        <div className="flex gap-2">
          {QUALITY.map((q, i) => (
            <ToggleButton
              pressed={quality === i}
              onPressedChange={() => setQuality(i)}
              key={q.label}
            >
              {q.label} ({q.res}&sup3;)
            </ToggleButton>
          ))}
        </div>
        <label className="flex items-center gap-2 text-sm text-foreground/80">
          <input
            type="checkbox"
            checked={autoRotate}
            onChange={(e) => setAutoRotate(e.target.checked)}
            className="rounded border-gray-300 text-fuchsia-600 focus:ring-fuchsia-500"
          />
          Auto-rotate
        </label>
        {building && (
          <span className="text-xs text-module animate-pulse">
            extracting isosurface&hellip;
          </span>
        )}
      </div>

      <div
        ref={containerRef}
        className="w-full h-[560px] rounded-lg overflow-hidden border border-border"
      />

      <div className="bg-muted/50 rounded-md p-4">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 mb-2">
          <span className="text-base font-semibold text-module">
            {surface.name}
          </span>
          <span className="text-sm text-muted-foreground">
            degree {surface.degree} &middot;{' '}
            <strong className="text-foreground">{surface.nodes} nodes</strong>
          </span>
          <span className="text-sm text-muted-foreground">
            {surface.discoverer}, {surface.year}
          </span>
          <span
            className={`text-xs px-2 py-0.5 rounded-full ${
              surface.provenMaximal
                ? 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300'
                : 'bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300'
            }`}
          >
            {surface.provenMaximal ? 'proven maximal' : 'record, not proven maximal'}
          </span>
        </div>
        <p className="text-sm text-foreground/80 mb-1">{surface.description}</p>
        <p className="text-xs text-muted-foreground font-mono">{surface.recordNote}</p>
      </div>

      <p className="text-xs text-muted-foreground">
        A <strong>node</strong> is the mildest singular point there is: the surface pinches to a
        cone, locally looking like x&sup2; + y&sup2; = z&sup2;. The node counts quoted are counts
        over the complex numbers, and only real points can be drawn — these models are chosen so
        that as many nodes as possible are real, but some (like 15 of the Barth sextic&rsquo;s 65)
        sit in the plane at infinity, beyond any affine picture. What the pictures do show honestly is the
        symmetry: the Barth and Sarti surfaces wear their icosahedral five-fold symmetry openly.
      </p>
    </div>
  );
}
