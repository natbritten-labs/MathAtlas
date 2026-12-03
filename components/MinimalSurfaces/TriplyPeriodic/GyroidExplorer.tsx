'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { ALL_TPMS, marchingCubes, type TPMSSurface } from '@/lib/minimal-surfaces/tpms';
import { RangeInput } from '@/components/shared/DemoControls';

interface GyroidExplorerProps {
  className?: string;
}

export function GyroidExplorer({ className = '' }: GyroidExplorerProps) {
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

  const [selectedSurface, setSelectedSurface] = useState<string>('Gyroid');
  const [resolution, setResolution] = useState(48);
  const [cells, setCells] = useState(1);
  const [clipPosition, setClipPosition] = useState(1.0);
  const [clipEnabled, setClipEnabled] = useState(false);
  const [autoRotate, setAutoRotate] = useState(true);

  const clipPositionRef = useRef(clipPosition);
  const clipEnabledRef = useRef(clipEnabled);

  useEffect(() => { clipPositionRef.current = clipPosition; }, [clipPosition]);
  useEffect(() => { clipEnabledRef.current = clipEnabled; }, [clipEnabled]);

  const buildMesh = useCallback((
    surface: TPMSSurface,
    res: number,
    numCells: number,
    clippingPlane: THREE.Plane
  ): THREE.Mesh => {
    const { positions, normals } = marchingCubes(surface, res, numCells);

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3));

    const material = new THREE.ShaderMaterial({
      uniforms: {
        lightDir1: { value: new THREE.Vector3(1, 1, 1).normalize() },
        lightDir2: { value: new THREE.Vector3(-1, 0.5, -0.5).normalize() },
        time: { value: 0 },
      },
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vPosition;
        varying vec3 vWorldPosition;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          vPosition = position;
          vWorldPosition = (modelMatrix * vec4(position, 1.0)).xyz;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 lightDir1;
        uniform vec3 lightDir2;
        uniform float time;
        varying vec3 vNormal;
        varying vec3 vPosition;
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

          // Fresnel for iridescent soap-film look
          float fresnel = 1.0 - abs(dot(normal, viewDir));
          fresnel = pow(fresnel, 2.0);

          // Base hue from normal direction
          float hue = fract(0.5 + atan(normal.z, normal.x) / 6.2832 + fresnel * 0.3);
          vec3 baseColor = hsl2rgb(hue, 0.7, 0.45 + fresnel * 0.15);

          // Lighting
          float diff1 = max(dot(normal, lightDir1), 0.0) * 0.6;
          float diff2 = max(dot(normal, lightDir2), 0.0) * 0.3;
          float ambient = 0.25;

          // Specular
          vec3 halfDir = normalize(lightDir1 + viewDir);
          float spec = pow(max(dot(normal, halfDir), 0.0), 32.0) * 0.4;

          vec3 color = baseColor * (ambient + diff1 + diff2) + vec3(spec);

          // Iridescent shimmer
          color += fresnel * vec3(0.1, 0.2, 0.4);

          gl_FragColor = vec4(color, 1.0);
        }
      `,
      side: THREE.DoubleSide,
      clipping: true,
      clippingPlanes: [clippingPlane],
    });

    return new THREE.Mesh(geometry, material);
  }, []);

  // Initialize scene
  useEffect(() => {
    if (!containerRef.current) return;

    const container = containerRef.current;
    const width = container.clientWidth;
    const height = 500;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0a1a);

    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 100);
    camera.position.set(8, 6, 8);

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

    // Build initial mesh
    const surface = ALL_TPMS.find(s => s.name === 'Gyroid') || ALL_TPMS[0];
    const mesh = buildMesh(surface, resolution, cells, clippingPlane);
    scene.add(mesh);

    // Subtle grid helper
    const gridHelper = new THREE.GridHelper(20, 20, 0x222244, 0x111133);
    gridHelper.position.y = -5;
    scene.add(gridHelper);

    sceneRef.current = {
      scene,
      camera,
      renderer,
      controls,
      mesh,
      clippingPlane,
      animationId: 0,
    };

    const animate = () => {
      if (!sceneRef.current) return;

      controls.update();

      // Update clipping plane
      if (clipEnabledRef.current) {
        const range = surface.bounds.max * cells;
        clippingPlane.constant = clipPositionRef.current * range;
      } else {
        clippingPlane.constant = 100; // effectively disabled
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
        sceneRef.current.renderer.dispose();
        container.removeChild(renderer.domElement);
        sceneRef.current = null;
      }
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Rebuild mesh when surface, resolution, or cells change
  useEffect(() => {
    if (!sceneRef.current) return;
    const { scene, clippingPlane } = sceneRef.current;

    // Remove old mesh
    if (sceneRef.current.mesh) {
      scene.remove(sceneRef.current.mesh);
      sceneRef.current.mesh.geometry.dispose();
      (sceneRef.current.mesh.material as THREE.Material).dispose();
    }

    const surface = ALL_TPMS.find(s => s.name === selectedSurface) || ALL_TPMS[0];
    const mesh = buildMesh(surface, resolution, cells, clippingPlane);
    scene.add(mesh);
    sceneRef.current.mesh = mesh;
  }, [selectedSurface, resolution, cells, buildMesh]);

  // Update auto-rotate
  useEffect(() => {
    if (!sceneRef.current) return;
    sceneRef.current.controls.autoRotate = autoRotate;
  }, [autoRotate]);

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Controls */}
      <div className="flex flex-wrap gap-4 items-end">
        <div className="flex-1 min-w-[160px]">
          <label className="block text-sm font-medium text-foreground/80 mb-1">
            Surface
          </label>
          <select
            value={selectedSurface}
            onChange={(e) => setSelectedSurface(e.target.value)}
            className="w-full px-3 py-2 bg-card border border-border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-cyan-500 text-sm"
          >
            {ALL_TPMS.map((s) => (
              <option key={s.name} value={s.name}>
                {s.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex-1 min-w-[120px]">
          <label className="block text-sm font-medium text-foreground/80 mb-1">
            Resolution: {resolution}
          </label>
          <RangeInput
            min={24}
            max={80}
            step={8}
            value={resolution}
            onChange={(e) => setResolution(Number(e.target.value))}
            className="w-full"
          />
        </div>

        <div className="flex-1 min-w-[100px]">
          <label className="block text-sm font-medium text-foreground/80 mb-1">
            Unit Cells: {cells}x{cells}x{cells}
          </label>
          <RangeInput
            min={1}
            max={3}
            step={1}
            value={cells}
            onChange={(e) => setCells(Number(e.target.value))}
            className="w-full"
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-4 items-center">
        <label className="flex items-center gap-2 text-sm text-foreground/80">
          <input
            type="checkbox"
            checked={clipEnabled}
            onChange={(e) => setClipEnabled(e.target.checked)}
            className="rounded border-gray-300 text-cyan-600 focus:ring-cyan-500"
          />
          Clipping Plane
        </label>

        {clipEnabled && (
          <div className="flex-1 min-w-[160px]">
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              Clip Height: {(clipPosition * 100).toFixed(0)}%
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
            type="checkbox"
            checked={autoRotate}
            onChange={(e) => setAutoRotate(e.target.checked)}
            className="rounded border-gray-300 text-cyan-600 focus:ring-cyan-500"
          />
          Auto-rotate
        </label>
      </div>

      {/* 3D Viewer */}
      <div
        ref={containerRef}
        className="w-full h-[500px] rounded-lg overflow-hidden border border-border"
      />

      {/* Surface Info */}
      <div className="bg-muted/50 rounded-md p-4">
        <div className="text-sm font-medium text-foreground/80 mb-2">
          {ALL_TPMS.find(s => s.name === selectedSurface)?.name}
        </div>
        <p className="text-xs text-muted-foreground">
          {ALL_TPMS.find(s => s.name === selectedSurface)?.description}
        </p>
      </div>
    </div>
  );
}
