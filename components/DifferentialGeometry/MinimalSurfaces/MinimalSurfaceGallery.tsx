'use client';

import React, { useState, useRef, useCallback, useEffect } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { MINIMAL_SURFACES } from '@/lib/differential-geometry/minimal-surfaces';
import type { ParametricSurface } from '@/lib/differential-geometry/types';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';
import { disposeObject3D } from '@/components/shared/disposeThree';

interface SurfaceOption {
  name: string;
  surface: ParametricSurface;
  description: string;
  cameraPos: [number, number, number];
}

const SURFACES: SurfaceOption[] = [
  {
    name: 'Catenoid',
    surface: MINIMAL_SURFACES.catenoid,
    description: 'The surface of revolution of a catenary curve. The only minimal surface of revolution.',
    cameraPos: [3, 2, 3],
  },
  {
    name: 'Helicoid',
    surface: MINIMAL_SURFACES.helicoid,
    description: 'A ruled minimal surface that looks like a spiral staircase.',
    cameraPos: [3, 3, 3],
  },
  {
    name: 'Enneper',
    surface: MINIMAL_SURFACES.enneper,
    description: 'A self-intersecting minimal surface with a beautiful saddle-like shape.',
    cameraPos: [4, 3, 4],
  },
  {
    name: 'Scherk',
    surface: MINIMAL_SURFACES.scherk,
    description: 'A doubly periodic minimal surface discovered by Heinrich Scherk in 1834.',
    cameraPos: [4, 3, 4],
  },
];

// Create iridescent material shader
function createIridescentMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      time: { value: 0 },
      lightDir: { value: new THREE.Vector3(1, 1, 1).normalize() },
    },
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vViewPosition;
      varying vec2 vUv;

      void main() {
        vNormal = normalMatrix * normal;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        vViewPosition = -mvPosition.xyz;
        vUv = uv;
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      uniform float time;
      uniform vec3 lightDir;

      varying vec3 vNormal;
      varying vec3 vViewPosition;
      varying vec2 vUv;

      // HSL to RGB conversion
      vec3 hsl2rgb(vec3 c) {
        vec3 rgb = clamp(abs(mod(c.x * 6.0 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0);
        return c.z + c.y * (rgb - 0.5) * (1.0 - abs(2.0 * c.z - 1.0));
      }

      void main() {
        vec3 normal = normalize(vNormal);
        vec3 viewDir = normalize(vViewPosition);

        // Fresnel effect for rim lighting
        float fresnel = pow(1.0 - abs(dot(normal, viewDir)), 3.0);

        // Thin-film interference approximation
        float filmThickness = 0.5 + 0.3 * sin(vUv.x * 10.0 + time) + 0.2 * sin(vUv.y * 8.0 - time * 0.5);
        float interference = abs(dot(normal, viewDir)) * filmThickness;

        // Iridescent color based on viewing angle
        float hue = mod(interference * 2.0 + fresnel * 0.5, 1.0);
        vec3 iridescentColor = hsl2rgb(vec3(hue, 0.7, 0.5));

        // Basic lighting
        float diffuse = max(dot(normal, lightDir), 0.0) * 0.5 + 0.5;

        // Combine effects
        vec3 baseColor = mix(vec3(0.9, 0.95, 1.0), iridescentColor, 0.6);
        vec3 finalColor = baseColor * diffuse + fresnel * vec3(0.3, 0.5, 0.7);

        // Add subtle transparency effect
        float alpha = 0.85 + 0.15 * fresnel;

        gl_FragColor = vec4(finalColor, alpha);
      }
    `,
    transparent: true,
    side: THREE.DoubleSide,
  });
}

export function MinimalSurfaceGallery() {
  const containerRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const materialRef = useRef<THREE.ShaderMaterial | null>(null);
  const frameRef = useRef<number>(0);

  const [surfaceIndex, setSurfaceIndex] = useState(0);
  const [resolution, setResolution] = useState(80);
  const [autoRotate, setAutoRotate] = useState(true);

  const currentSurface = SURFACES[surfaceIndex];

  // Generate surface mesh
  const generateSurfaceMesh = useCallback((surface: ParametricSurface, res: number): THREE.BufferGeometry => {
    const { uDomain, vDomain } = surface;
    const positions: number[] = [];
    const normals: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];

    const uStep = (uDomain[1] - uDomain[0]) / res;
    const vStep = (vDomain[1] - vDomain[0]) / res;
    const h = 0.001;

    for (let i = 0; i <= res; i++) {
      for (let j = 0; j <= res; j++) {
        const u = uDomain[0] + i * uStep;
        const v = vDomain[0] + j * vStep;

        const pos = surface.position(u, v);
        positions.push(pos.x, pos.y, pos.z);

        // Compute normal via cross product of partial derivatives
        const pu = surface.position(u + h, v);
        const mu = surface.position(u - h, v);
        const pv = surface.position(u, v + h);
        const mv = surface.position(u, v - h);

        const Su = { x: (pu.x - mu.x) / (2 * h), y: (pu.y - mu.y) / (2 * h), z: (pu.z - mu.z) / (2 * h) };
        const Sv = { x: (pv.x - mv.x) / (2 * h), y: (pv.y - mv.y) / (2 * h), z: (pv.z - mv.z) / (2 * h) };

        const normal = {
          x: Su.y * Sv.z - Su.z * Sv.y,
          y: Su.z * Sv.x - Su.x * Sv.z,
          z: Su.x * Sv.y - Su.y * Sv.x,
        };
        const len = Math.sqrt(normal.x ** 2 + normal.y ** 2 + normal.z ** 2) || 1;
        normals.push(normal.x / len, normal.y / len, normal.z / len);

        uvs.push(i / res, j / res);
      }
    }

    for (let i = 0; i < res; i++) {
      for (let j = 0; j < res; j++) {
        const a = i * (res + 1) + j;
        const b = a + 1;
        const c = a + res + 1;
        const d = c + 1;
        indices.push(a, b, d, a, d, c);
      }
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geometry.setIndex(indices);

    return geometry;
  }, []);

  // Setup scene
  const setupScene = useCallback((container: HTMLDivElement) => {
    if (rendererRef.current) {
      rendererRef.current.dispose();
    }
    if (frameRef.current) {
      cancelAnimationFrame(frameRef.current);
    }

    const width = container.clientWidth;
    const height = 500;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0a1a);
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 100);
    // Positioned per surface by the camera effect below
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.autoRotateSpeed = 1;
    controlsRef.current = controls;

    // Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.3);
    scene.add(ambientLight);

    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.6);
    directionalLight.position.set(5, 5, 5);
    scene.add(directionalLight);

    // Create iridescent material
    const material = createIridescentMaterial();
    materialRef.current = material;

    // The surface mesh is added by updateMesh

    // Animation loop
    let time = 0;
    const animate = () => {
      frameRef.current = requestAnimationFrame(animate);
      time += 0.01;

      if (material.uniforms) {
        material.uniforms.time.value = time;
      }

      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    const handleResize = () => {
      const newWidth = container.clientWidth;
      camera.aspect = newWidth / height;
      camera.updateProjectionMatrix();
      renderer.setSize(newWidth, height);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(frameRef.current);
      controls.dispose();
      disposeObject3D(scene);
      renderer.dispose();
      container.removeChild(renderer.domElement);
      rendererRef.current = null;
      sceneRef.current = null;
      cameraRef.current = null;
      controlsRef.current = null;
      materialRef.current = null;
    };
  }, []);

  // Update mesh when surface or resolution changes
  const updateMesh = useCallback(() => {
    const scene = sceneRef.current;
    const material = materialRef.current;
    if (!scene || !material) return;

    // Remove old mesh
    const toRemove: THREE.Mesh[] = [];
    scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        toRemove.push(obj);
      }
    });
    toRemove.forEach((m) => {
      m.geometry.dispose();
      scene.remove(m);
    });

    // Create new mesh
    const geometry = generateSurfaceMesh(currentSurface.surface, resolution);
    const mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);
  }, [currentSurface, resolution, generateSurfaceMesh]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    return setupScene(container);
  }, [setupScene]);

  useEffect(() => {
    updateMesh();
  }, [updateMesh]);

  // Frame each surface when it is selected (resolution changes keep the view)
  useEffect(() => {
    cameraRef.current?.position.set(...currentSurface.cameraPos);
  }, [currentSurface]);

  useEffect(() => {
    if (controlsRef.current) {
      controlsRef.current.autoRotate = autoRotate;
    }
  }, [autoRotate]);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <div ref={containerRef} className="w-full" style={{ height: 500 }} />

      <div className="p-4 border-t border-border space-y-4">
        {/* Surface selector */}
        <div className="flex flex-wrap gap-2">
          {SURFACES.map((s, idx) => (
            <ToggleButton
              pressed={idx === surfaceIndex}
              onPressedChange={() => setSurfaceIndex(idx)}
              size="default"
              key={s.name}
            >
              {s.name}
            </ToggleButton>
          ))}
        </div>

        {/* Description */}
        <p className="text-sm text-muted-foreground italic">
          {currentSurface.description}
        </p>

        {/* Controls */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              Resolution: {resolution}
            </label>
            <RangeInput
              min={30}
              max={120}
              step={10}
              value={resolution}
              onChange={(e) => setResolution(Number(e.target.value))}
              className="w-full"
            />
          </div>

          <div className="flex items-center">
            <label className="flex items-center gap-2 text-sm text-foreground/80">
              <input
                type="checkbox"
                checked={autoRotate}
                onChange={(e) => setAutoRotate(e.target.checked)}
                className="rounded"
              />
              Auto Rotate
            </label>
          </div>
        </div>
      </div>
    </div>
  );
}
