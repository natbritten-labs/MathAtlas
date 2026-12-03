'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  triangulateBoundary,
  relaxMesh,
  computeNormals,
  meshArea,
  circleBoundary,
  type Vec3,
  type PlateauMesh,
} from '@/lib/minimal-surfaces/soap-physics';

export function BoundaryDrawer({ className = '' }: { className?: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    controls: OrbitControls;
    surfaceGroup: THREE.Group;
    boundaryLine: THREE.Line | null;
    animationId: number;
  } | null>(null);

  const [points, setPoints] = useState<Vec3[]>([]);
  const [relaxSteps, setRelaxSteps] = useState(0);
  const [maxSteps] = useState(100);
  const [isRelaxing, setIsRelaxing] = useState(false);
  const [area, setArea] = useState(0);
  const [hasSurface, setHasSurface] = useState(false);

  const meshRef = useRef<PlateauMesh | null>(null);

  const renderMesh = useCallback((mesh: PlateauMesh) => {
    if (!sceneRef.current) return;
    const { surfaceGroup } = sceneRef.current;

    // Clear previous
    while (surfaceGroup.children.length > 0) {
      const child = surfaceGroup.children[0];
      if (child instanceof THREE.Mesh) {
        child.geometry.dispose();
        (child.material as THREE.Material).dispose();
      }
      surfaceGroup.remove(child);
    }

    const normals = computeNormals(mesh);

    // Build geometry
    const positions: number[] = [];
    const norms: number[] = [];
    for (const [a, b, c] of mesh.faces) {
      for (const idx of [a, b, c]) {
        positions.push(mesh.vertices[idx].x, mesh.vertices[idx].y, mesh.vertices[idx].z);
        norms.push(normals[idx].x, normals[idx].y, normals[idx].z);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(norms, 3));

    const mat = new THREE.ShaderMaterial({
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
          float fresnel = pow(1.0 - abs(dot(normal, viewDir)), 2.5);
          float hue = fract(fresnel * 0.5 + vWorldPosition.y * 0.15 + 0.55);
          vec3 color = hsl2rgb(hue, 0.7, 0.4 + fresnel * 0.2);
          vec3 lightDir = normalize(vec3(1.0, 1.0, 1.0));
          float diff = max(dot(normal, lightDir), 0.0) * 0.6 + 0.4;
          gl_FragColor = vec4(color * diff, 0.7 + fresnel * 0.3);
        }
      `,
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    const surfaceMesh = new THREE.Mesh(geo, mat);
    surfaceGroup.add(surfaceMesh);

    setArea(meshArea(mesh));
  }, []);

  const solvePlateau = useCallback((boundary: Vec3[]) => {
    const mesh = triangulateBoundary(boundary, 4);
    meshRef.current = mesh;
    renderMesh(mesh);
    setHasSurface(true);
    setRelaxSteps(0);
    setIsRelaxing(true);
  }, [renderMesh]);

  // Relaxation animation
  useEffect(() => {
    if (!isRelaxing || !meshRef.current) return;

    const interval = setInterval(() => {
      if (!meshRef.current) return;

      meshRef.current = relaxMesh(meshRef.current, 5, 0.4);
      renderMesh(meshRef.current);

      setRelaxSteps(prev => {
        const next = prev + 5;
        if (next >= maxSteps) {
          setIsRelaxing(false);
          return maxSteps;
        }
        return next;
      });
    }, 30);

    return () => clearInterval(interval);
  }, [isRelaxing, maxSteps, renderMesh]);

  // Initialize scene
  useEffect(() => {
    if (!containerRef.current) return;
    const container = containerRef.current;
    const width = container.clientWidth;
    const height = 450;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0a1a);

    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 100);
    camera.position.set(5, 4, 5);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 1.0;

    scene.add(new THREE.AmbientLight(0xffffff, 0.4));
    const light = new THREE.DirectionalLight(0xffffff, 0.7);
    light.position.set(5, 8, 5);
    scene.add(light);

    const surfaceGroup = new THREE.Group();
    scene.add(surfaceGroup);

    // Grid
    const grid = new THREE.GridHelper(10, 10, 0x222244, 0x111133);
    grid.position.y = -3;
    scene.add(grid);

    sceneRef.current = {
      scene, camera, renderer, controls, surfaceGroup,
      boundaryLine: null, animationId: 0,
    };

    const animate = () => {
      if (!sceneRef.current) return;
      controls.update();
      renderer.render(scene, camera);
      sceneRef.current.animationId = requestAnimationFrame(animate);
    };
    animate();

    // Start with circle
    const boundary = circleBoundary(32, 2);
    setPoints(boundary);
    solvePlateau(boundary);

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

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="flex flex-wrap gap-4 items-center">
        <div className="text-sm text-muted-foreground">
          Boundary points: <span className="font-mono text-module">{points.length}</span>
        </div>
        {hasSurface && (
          <>
            <div className="text-sm text-muted-foreground">
              Relaxation: <span className="font-mono text-module">{relaxSteps}/{maxSteps}</span>
            </div>
            <div className="text-sm text-muted-foreground">
              Area: <span className="font-mono text-module">{area.toFixed(3)}</span>
            </div>
          </>
        )}
      </div>

      <div
        ref={containerRef}
        className="w-full h-[450px] rounded-lg overflow-hidden border border-border"
      />
    </div>
  );
}
