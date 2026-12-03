'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

export function GaussMapVisualizer({ className = '' }: { className?: string }) {
  const surfaceRef = useRef<HTMLDivElement>(null);
  const sphereRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<{
    surfaceScene: THREE.Scene;
    sphereScene: THREE.Scene;
    surfaceCamera: THREE.PerspectiveCamera;
    sphereCamera: THREE.PerspectiveCamera;
    surfaceRenderer: THREE.WebGLRenderer;
    sphereRenderer: THREE.WebGLRenderer;
    surfaceControls: OrbitControls;
    sphereControls: OrbitControls;
    surfaceMesh: THREE.Mesh;
    highlightSurface: THREE.Mesh;
    highlightSphere: THREE.Mesh;
    animationId: number;
  } | null>(null);

  const [hoverU] = useState(0.5);
  const [hoverV] = useState(0.5);

  const hoverURef = useRef(hoverU);
  const hoverVRef = useRef(hoverV);
  useEffect(() => { hoverURef.current = hoverU; }, [hoverU]);
  useEffect(() => { hoverVRef.current = hoverV; }, [hoverV]);

  // Enneper surface
  const surfaceFn = useCallback((u: number, v: number): [number, number, number] => {
    const s = 0.5;
    return [
      (u - u * u * u / 3 + u * v * v) * s,
      (u * u - v * v) * s,
      (v - v * v * v / 3 + v * u * u) * s,
    ];
  }, []);

  const normalFn = useCallback((u: number, v: number): [number, number, number] => {
    const h = 0.001;
    const [x, y, z] = surfaceFn(u, v);
    const [xu, yu, zu] = surfaceFn(u + h, v);
    const [xv, yv, zv] = surfaceFn(u, v + h);
    const su = [xu - x, yu - y, zu - z];
    const sv = [xv - x, yv - y, zv - z];
    const nx = su[1] * sv[2] - su[2] * sv[1];
    const ny = su[2] * sv[0] - su[0] * sv[2];
    const nz = su[0] * sv[1] - su[1] * sv[0];
    const len = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
    return [nx / len, ny / len, nz / len];
  }, [surfaceFn]);

  useEffect(() => {
    if (!surfaceRef.current || !sphereRef.current) return;

    const height = 350;

    // Surface scene
    const surfaceScene = new THREE.Scene();
    surfaceScene.background = new THREE.Color(0x0a0a1a);

    const surfaceCamera = new THREE.PerspectiveCamera(50, surfaceRef.current.clientWidth / height, 0.1, 100);
    surfaceCamera.position.set(3, 2, 3);

    const surfaceRenderer = new THREE.WebGLRenderer({ antialias: true });
    surfaceRenderer.setSize(surfaceRef.current.clientWidth, height);
    surfaceRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    surfaceRef.current.appendChild(surfaceRenderer.domElement);

    const surfaceControls = new OrbitControls(surfaceCamera, surfaceRenderer.domElement);
    surfaceControls.enableDamping = true;
    surfaceControls.autoRotate = true;
    surfaceControls.autoRotateSpeed = 0.5;

    surfaceScene.add(new THREE.AmbientLight(0xffffff, 0.4));
    const sLight = new THREE.DirectionalLight(0xffffff, 0.7);
    sLight.position.set(5, 8, 5);
    surfaceScene.add(sLight);

    // Build Enneper surface
    const res = 50;
    const positions: number[] = [];
    const normals: number[] = [];
    const uMin = -1.8, uMax = 1.8, vMin = -1.8, vMax = 1.8;

    for (let iu = 0; iu < res; iu++) {
      for (let iv = 0; iv < res; iv++) {
        for (let tri = 0; tri < 2; tri++) {
          const offsets = tri === 0 ? [[0,0],[1,0],[0,1]] : [[1,0],[1,1],[0,1]];
          for (const [du, dv] of offsets) {
            const u = uMin + ((iu + du) / res) * (uMax - uMin);
            const v = vMin + ((iv + dv) / res) * (vMax - vMin);
            const [x, y, z] = surfaceFn(u, v);
            positions.push(x, y, z);
            const [nx, ny, nz] = normalFn(u, v);
            normals.push(nx, ny, nz);
          }
        }
      }
    }

    const surfGeo = new THREE.BufferGeometry();
    surfGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    surfGeo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    const surfMat = new THREE.MeshPhongMaterial({ color: 0x22d3ee, side: THREE.DoubleSide, transparent: true, opacity: 0.7, shininess: 60 });
    const surfaceMesh = new THREE.Mesh(surfGeo, surfMat);
    surfaceScene.add(surfaceMesh);

    // Highlight point on surface
    const highlightGeoS = new THREE.SphereGeometry(0.08, 12, 12);
    const highlightMatS = new THREE.MeshBasicMaterial({ color: 0xf97316 });
    const highlightSurface = new THREE.Mesh(highlightGeoS, highlightMatS);
    surfaceScene.add(highlightSurface);

    // Sphere scene (Gauss map target)
    const sphereScene = new THREE.Scene();
    sphereScene.background = new THREE.Color(0x0a0a1a);

    const sphereCamera = new THREE.PerspectiveCamera(50, sphereRef.current.clientWidth / height, 0.1, 100);
    sphereCamera.position.set(2, 1.5, 2);

    const sphereRenderer = new THREE.WebGLRenderer({ antialias: true });
    sphereRenderer.setSize(sphereRef.current.clientWidth, height);
    sphereRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    sphereRef.current.appendChild(sphereRenderer.domElement);

    const sphereControls = new OrbitControls(sphereCamera, sphereRenderer.domElement);
    sphereControls.enableDamping = true;
    sphereControls.autoRotate = true;
    sphereControls.autoRotateSpeed = 0.5;

    sphereScene.add(new THREE.AmbientLight(0xffffff, 0.4));
    const spLight = new THREE.DirectionalLight(0xffffff, 0.5);
    spLight.position.set(3, 5, 3);
    sphereScene.add(spLight);

    // Unit sphere (wireframe)
    const unitSphere = new THREE.Mesh(
      new THREE.SphereGeometry(1, 24, 24),
      new THREE.MeshPhongMaterial({ color: 0x334155, transparent: true, opacity: 0.15, side: THREE.DoubleSide })
    );
    sphereScene.add(unitSphere);

    const wireframe = new THREE.LineSegments(
      new THREE.WireframeGeometry(new THREE.SphereGeometry(1, 16, 16)),
      new THREE.LineBasicMaterial({ color: 0x334155, transparent: true, opacity: 0.3 })
    );
    sphereScene.add(wireframe);

    // Highlight on sphere
    const highlightGeoSp = new THREE.SphereGeometry(0.06, 12, 12);
    const highlightMatSp = new THREE.MeshBasicMaterial({ color: 0xf97316 });
    const highlightSphere = new THREE.Mesh(highlightGeoSp, highlightMatSp);
    sphereScene.add(highlightSphere);

    sceneRef.current = {
      surfaceScene, sphereScene, surfaceCamera, sphereCamera,
      surfaceRenderer, sphereRenderer, surfaceControls, sphereControls,
      surfaceMesh, highlightSurface, highlightSphere, animationId: 0,
    };

    let time = 0;
    const animate = () => {
      if (!sceneRef.current) return;
      time += 0.01;
      surfaceControls.update();
      sphereControls.update();

      // Animate hover point
      const u = Math.sin(time * 0.5) * 1.5;
      const v = Math.cos(time * 0.7) * 1.5;
      hoverURef.current = u;
      hoverVRef.current = v;

      const [sx, sy, sz] = surfaceFn(u, v);
      highlightSurface.position.set(sx, sy, sz);

      const [nx, ny, nz] = normalFn(u, v);
      highlightSphere.position.set(nx, ny, nz);

      surfaceRenderer.render(surfaceScene, surfaceCamera);
      sphereRenderer.render(sphereScene, sphereCamera);
      sceneRef.current.animationId = requestAnimationFrame(animate);
    };
    animate();

    return () => {
      if (sceneRef.current) {
        cancelAnimationFrame(sceneRef.current.animationId);
        surfaceRenderer.dispose();
        sphereRenderer.dispose();
        surfaceRef.current?.removeChild(surfaceRenderer.domElement);
        sphereRef.current?.removeChild(sphereRenderer.domElement);
        sceneRef.current = null;
      }
    };
  }, [surfaceFn, normalFn]);

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <div className="text-xs text-muted-foreground mb-1 font-mono">
            Enneper Surface
          </div>
          <div
            ref={surfaceRef}
            className="w-full h-[350px] rounded-lg overflow-hidden border border-border"
          />
        </div>
        <div>
          <div className="text-xs text-muted-foreground mb-1 font-mono">
            Gauss Map (Unit Sphere)
          </div>
          <div
            ref={sphereRef}
            className="w-full h-[350px] rounded-lg overflow-hidden border border-border"
          />
        </div>
      </div>

      <div className="flex gap-4 text-xs">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-orange-500" />
          <span className="text-muted-foreground">
            Point on surface → its unit normal on the Gauss map sphere
          </span>
        </div>
      </div>
    </div>
  );
}
