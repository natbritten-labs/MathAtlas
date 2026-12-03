'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { marchingCubes } from '@/lib/minimal-surfaces/tpms';
import { ADE_GALLERY, getADEEntry, type ADEEntry } from '@/lib/beautiful-varieties/ade';
import { DynkinDiagramSVG } from './DynkinDiagram';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';

/**
 * A sculpture gallery of the du Val singularities: real slices of the
 * complex surfaces x² + y² + z^(n+1) = 0, etc., extracted by marching cubes,
 * with the singular point marked by a pulsing beacon at the origin.
 */
export function SingularitySculptureGallery({ className = '' }: { className?: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    controls: OrbitControls;
    mesh: THREE.Mesh | null;
    marker: THREE.Mesh;
    markerGlow: THREE.Mesh;
    animationId: number;
  } | null>(null);

  const [selectedId, setSelectedId] = useState<string>(ADE_GALLERY[0].id);
  const [resolution, setResolution] = useState(64);
  const [autoRotate, setAutoRotate] = useState(true);

  const buildMesh = useCallback((entry: ADEEntry, res: number): THREE.Mesh => {
    const { positions, normals } = marchingCubes(
      {
        name: entry.id,
        description: entry.blurb,
        implicit: entry.implicit,
        bounds: entry.bounds,
      },
      res,
      1
    );

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3));

    const material = new THREE.ShaderMaterial({
      uniforms: {
        lightDir1: { value: new THREE.Vector3(1, 1, 1).normalize() },
        lightDir2: { value: new THREE.Vector3(-1, 0.5, -0.5).normalize() },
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

        vec3 hsl2rgb(float h, float s, float l) {
          float c = (1.0 - abs(2.0 * l - 1.0)) * s;
          float x = c * (1.0 - abs(mod(h * 6.0, 2.0) - 1.0));
          float m = l - c / 2.0;
          vec3 rgb;
          float hue = h * 6.0;
          if (hue < 1.0) rgb = vec3(c, x, 0.0);
          else if (hue < 2.0) rgb = vec3(x, c, 0.0);
          else if (hue < 3.0) rgb = vec3(0.0, c, x);
          else if (hue < 4.0) rgb = vec3(0.0, x, c);
          else if (hue < 5.0) rgb = vec3(x, 0.0, c);
          else rgb = vec3(c, 0.0, x);
          return rgb + m;
        }

        void main() {
          vec3 normal = normalize(vNormal);
          vec3 viewDir = normalize(cameraPosition - vWorldPosition);

          float fresnel = pow(1.0 - abs(dot(normal, viewDir)), 2.0);

          // Fuchsia-magenta base with iridescent shift
          float hue = fract(0.86 + atan(normal.z, normal.x) / 6.2832 * 0.12 + fresnel * 0.18);
          vec3 baseColor = hsl2rgb(hue, 0.62, 0.42 + fresnel * 0.15);

          float diff1 = max(dot(normal, lightDir1), 0.0) * 0.6;
          float diff2 = max(dot(normal, lightDir2), 0.0) * 0.3;
          float ambient = 0.25;

          vec3 halfDir = normalize(lightDir1 + viewDir);
          float spec = pow(max(dot(normal, halfDir), 0.0), 40.0) * 0.5;

          vec3 color = baseColor * (ambient + diff1 + diff2) + vec3(spec);
          color += fresnel * vec3(0.25, 0.08, 0.28);

          gl_FragColor = vec4(color, 1.0);
        }
      `,
      side: THREE.DoubleSide,
    });

    return new THREE.Mesh(geometry, material);
  }, []);

  useEffect(() => {
    if (!containerRef.current) return;
    const container = containerRef.current;
    const width = container.clientWidth;
    const height = 520;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0a1a);

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(2.4, 1.8, 2.4);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 1.0;

    const entry = getADEEntry(selectedId);
    const mesh = buildMesh(entry, resolution);
    scene.add(mesh);

    // Pulsing beacon at the singular point (the origin)
    const marker = new THREE.Mesh(
      new THREE.SphereGeometry(0.045, 24, 24),
      new THREE.MeshBasicMaterial({ color: 0xf0abfc })
    );
    scene.add(marker);
    const markerGlow = new THREE.Mesh(
      new THREE.SphereGeometry(0.045, 24, 24),
      new THREE.MeshBasicMaterial({ color: 0xd946ef, transparent: true, opacity: 0.35 })
    );
    scene.add(markerGlow);

    const gridHelper = new THREE.GridHelper(8, 16, 0x1a1a2e, 0x111122);
    gridHelper.position.y = -1.6;
    scene.add(gridHelper);

    sceneRef.current = { scene, camera, renderer, controls, mesh, marker, markerGlow, animationId: 0 };

    const clock = new THREE.Clock();
    const animate = () => {
      if (!sceneRef.current) return;
      controls.update();

      const t = clock.getElapsedTime();
      const pulse = 1 + 0.35 * Math.sin(t * 3.2);
      marker.scale.setScalar(pulse);
      markerGlow.scale.setScalar(pulse * 2.2);
      (markerGlow.material as THREE.MeshBasicMaterial).opacity =
        0.22 + 0.16 * Math.sin(t * 3.2);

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
        renderer.dispose();
        container.removeChild(renderer.domElement);
        sceneRef.current = null;
      }
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Rebuild mesh when the selected singularity or resolution changes
  useEffect(() => {
    if (!sceneRef.current) return;
    const { scene } = sceneRef.current;

    if (sceneRef.current.mesh) {
      scene.remove(sceneRef.current.mesh);
      sceneRef.current.mesh.geometry.dispose();
      (sceneRef.current.mesh.material as THREE.Material).dispose();
    }

    const mesh = buildMesh(getADEEntry(selectedId), resolution);
    scene.add(mesh);
    sceneRef.current.mesh = mesh;
  }, [selectedId, resolution, buildMesh]);

  useEffect(() => {
    if (!sceneRef.current) return;
    sceneRef.current.controls.autoRotate = autoRotate;
  }, [autoRotate]);

  const entry = getADEEntry(selectedId);

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="flex flex-wrap gap-2">
        {ADE_GALLERY.map((e) => (
          <ToggleButton
            pressed={selectedId === e.id}
            onPressedChange={() => setSelectedId(e.id)}
            size="default"
            key={e.id}
          >
            {e.displayName}
          </ToggleButton>
        ))}
      </div>

      <div className="flex flex-wrap gap-4 items-end">
        <div className="flex-1 min-w-[120px] max-w-xs">
          <label className="block text-sm font-medium text-foreground/80 mb-1">
            Resolution: {resolution}
          </label>
          <RangeInput
            min={40}
            max={96}
            step={8}
            value={resolution}
            onChange={(e) => setResolution(Number(e.target.value))}
            className="w-full"
          />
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
      </div>

      <div
        ref={containerRef}
        className="w-full h-[520px] rounded-lg overflow-hidden border border-border"
      />

      <div className="bg-muted/50 rounded-md p-4 flex flex-wrap items-center gap-x-8 gap-y-3">
        <div className="min-w-[220px] flex-1">
          <div className="text-sm font-semibold text-module mb-1">
            {entry.displayName} — {entry.complexEquation}
          </div>
          <div className="text-xs text-foreground/80 mb-1">
            Rendered real form: <span className="font-mono">{entry.realEquation}</span>
          </div>
          <p className="text-xs text-muted-foreground">{entry.blurb}</p>
          <p className="text-xs text-muted-foreground mt-1">{entry.realNote}</p>
        </div>
        <div className="flex flex-col items-center gap-1">
          <DynkinDiagramSVG diagram={entry.dynkin} spacing={30} nodeRadius={7} />
          <span className="text-[11px] text-muted-foreground">
            resolution graph = {entry.displayName} Dynkin diagram
          </span>
        </div>
      </div>

      <p className="text-xs text-muted-foreground">
        These sculptures are <strong>real slices of complex objects</strong>: the honest du Val
        singularities live in C³, where all sign choices are equivalent. Over the reals we pick
        the sign variant with the richest picture — the pulsing beacon marks the singular point
        at the origin.
      </p>
    </div>
  );
}
