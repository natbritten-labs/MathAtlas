'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { marchingCubes } from '@/lib/minimal-surfaces/tpms';
import type { TPMSSurface } from '@/lib/minimal-surfaces/tpms';
import { ALL_ALGEBRAIC_SURFACES } from '@/lib/algebraic-geometry/implicit-surfaces';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';

export function ClassicSurfaceGallery({ className = '' }: { className?: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    controls: OrbitControls;
    mesh: THREE.Mesh | null;
    clippingPlane: THREE.Plane;
    animationId: number;
  } | null>(null);

  const [selectedSurface, setSelectedSurface] = useState<string>(ALL_ALGEBRAIC_SURFACES[0].name);
  const [resolution, setResolution] = useState(56);
  const [clipEnabled, setClipEnabled] = useState(false);
  const [clipPosition, setClipPosition] = useState(1.0);
  const [autoRotate, setAutoRotate] = useState(true);

  const clipPositionRef = useRef(clipPosition);
  const clipEnabledRef = useRef(clipEnabled);
  useEffect(() => { clipPositionRef.current = clipPosition; }, [clipPosition]);
  useEffect(() => { clipEnabledRef.current = clipEnabled; }, [clipEnabled]);

  const buildMesh = useCallback((
    surface: TPMSSurface,
    res: number,
    clippingPlane: THREE.Plane
  ): THREE.Mesh => {
    const { positions, normals } = marchingCubes(surface, res, 1);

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

          // Violet-purple hue base with iridescent shift
          float hue = fract(0.78 + atan(normal.z, normal.x) / 6.2832 * 0.15 + fresnel * 0.25);
          vec3 baseColor = hsl2rgb(hue, 0.65, 0.4 + fresnel * 0.15);

          float diff1 = max(dot(normal, lightDir1), 0.0) * 0.6;
          float diff2 = max(dot(normal, lightDir2), 0.0) * 0.3;
          float ambient = 0.25;

          vec3 halfDir = normalize(lightDir1 + viewDir);
          float spec = pow(max(dot(normal, halfDir), 0.0), 40.0) * 0.5;

          vec3 color = baseColor * (ambient + diff1 + diff2) + vec3(spec);
          color += fresnel * vec3(0.15, 0.1, 0.3);

          gl_FragColor = vec4(color, 1.0);
        }
      `,
      side: THREE.DoubleSide,
      clipping: true,
      clippingPlanes: [clippingPlane],
    });

    return new THREE.Mesh(geometry, material);
  }, []);

  useEffect(() => {
    if (!containerRef.current) return;
    const container = containerRef.current;
    const width = container.clientWidth;
    const height = 550;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0a1a);

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(5, 4, 5);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.localClippingEnabled = true;
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 1.0;

    const clippingPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 10);

    const surface = ALL_ALGEBRAIC_SURFACES.find(s => s.name === selectedSurface) || ALL_ALGEBRAIC_SURFACES[0];
    const mesh = buildMesh(surface, resolution, clippingPlane);
    scene.add(mesh);

    const gridHelper = new THREE.GridHelper(20, 20, 0x1a1a2e, 0x111122);
    gridHelper.position.y = -4;
    scene.add(gridHelper);

    sceneRef.current = {
      scene, camera, renderer, controls, mesh, clippingPlane, animationId: 0,
    };

    const animate = () => {
      if (!sceneRef.current) return;
      controls.update();

      if (clipEnabledRef.current) {
        const range = surface.bounds.max;
        clippingPlane.constant = clipPositionRef.current * range;
      } else {
        clippingPlane.constant = 100;
      }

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

  // Rebuild mesh when surface or resolution changes
  useEffect(() => {
    if (!sceneRef.current) return;
    const { scene, clippingPlane } = sceneRef.current;

    if (sceneRef.current.mesh) {
      scene.remove(sceneRef.current.mesh);
      sceneRef.current.mesh.geometry.dispose();
      (sceneRef.current.mesh.material as THREE.Material).dispose();
    }

    const surface = ALL_ALGEBRAIC_SURFACES.find(s => s.name === selectedSurface) || ALL_ALGEBRAIC_SURFACES[0];
    const mesh = buildMesh(surface, resolution, clippingPlane);
    scene.add(mesh);
    sceneRef.current.mesh = mesh;
  }, [selectedSurface, resolution, buildMesh]);

  useEffect(() => {
    if (!sceneRef.current) return;
    sceneRef.current.controls.autoRotate = autoRotate;
  }, [autoRotate]);

  const currentSurface = ALL_ALGEBRAIC_SURFACES.find(s => s.name === selectedSurface);

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="flex flex-wrap gap-2">
        {ALL_ALGEBRAIC_SURFACES.map((s) => (
          <ToggleButton
            pressed={selectedSurface === s.name}
            onPressedChange={() => setSelectedSurface(s.name)}
            size="default"
            key={s.name}
          >
            {s.name}
          </ToggleButton>
        ))}
      </div>

      <div className="flex flex-wrap gap-4 items-end">
        <div className="flex-1 min-w-[120px]">
          <label className="block text-sm font-medium text-foreground/80 mb-1">
            Resolution: {resolution}
          </label>
          <RangeInput
            min={32}
            max={80}
            step={8}
            value={resolution}
            onChange={(e) => setResolution(Number(e.target.value))}
            className="w-full"
          />
        </div>

        <label className="flex items-center gap-2 text-sm text-foreground/80">
          <input
            type="checkbox" checked={clipEnabled}
            onChange={(e) => setClipEnabled(e.target.checked)}
            className="rounded border-gray-300 text-violet-600 focus:ring-violet-500"
          />
          Clipping Plane
        </label>

        {clipEnabled && (
          <div className="flex-1 min-w-[120px]">
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              Clip: {(clipPosition * 100).toFixed(0)}%
            </label>
            <RangeInput
              min={-1}
              max={1}
              step={0.01}
              value={clipPosition}
              onChange={(e) => setClipPosition(Number(e.target.value))}
              className="w-full"
            />
          </div>
        )}

        <label className="flex items-center gap-2 text-sm text-foreground/80">
          <input
            type="checkbox" checked={autoRotate}
            onChange={(e) => setAutoRotate(e.target.checked)}
            className="rounded border-gray-300 text-violet-600 focus:ring-violet-500"
          />
          Auto-rotate
        </label>
      </div>

      <div
        ref={containerRef}
        className="w-full h-[550px] rounded-lg overflow-hidden border border-border"
      />

      {currentSurface && (
        <div className="bg-muted/50 rounded-md p-4">
          <div className="text-sm font-semibold text-module mb-1">
            {currentSurface.name}
          </div>
          <p className="text-xs text-muted-foreground">
            {currentSurface.description}
          </p>
        </div>
      )}
    </div>
  );
}
