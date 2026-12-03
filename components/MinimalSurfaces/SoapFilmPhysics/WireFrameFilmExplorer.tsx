'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { ToggleButton } from '@/components/shared/DemoControls';
import { disposeObject3D } from '@/components/shared/disposeThree';

type FrameType = 'cube' | 'tetrahedron' | 'twisted-loop';

interface FrameDefinition {
  wireVertices: number[][];
  wireEdges: [number, number][];
  filmVertices: number[][];
  filmFaces: number[][];
}

function getFrame(type: FrameType): FrameDefinition {
  switch (type) {
    case 'cube': {
      const s = 2;
      const v = [
        [-s,-s,-s], [s,-s,-s], [s,s,-s], [-s,s,-s],
        [-s,-s,s], [s,-s,s], [s,s,s], [-s,s,s],
      ];
      return {
        wireVertices: v,
        wireEdges: [[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]],
        filmVertices: [...v, [0,0,0]],
        filmFaces: [
          // Films stretch to center from each face
          [0,1,8],[1,2,8],[2,3,8],[3,0,8],
          [4,5,8],[5,6,8],[6,7,8],[7,4,8],
          [0,4,8],[1,5,8],[2,6,8],[3,7,8],
        ],
      };
    }
    case 'tetrahedron': {
      const a = 2.5;
      const v = [
        [a, a, a], [a, -a, -a], [-a, a, -a], [-a, -a, a],
      ];
      const center = [0, 0, 0];
      return {
        wireVertices: v,
        wireEdges: [[0,1],[0,2],[0,3],[1,2],[1,3],[2,3]],
        filmVertices: [...v, center],
        filmFaces: [
          [0,1,4],[0,2,4],[0,3,4],[1,2,4],[1,3,4],[2,3,4],
        ],
      };
    }
    case 'twisted-loop': {
      const pts: number[][] = [];
      const n = 24;
      for (let i = 0; i < n; i++) {
        const t = (i / n) * Math.PI * 2;
        const r = 2.5 + 0.5 * Math.sin(t * 3);
        const y = Math.sin(t * 2) * 0.8;
        pts.push([r * Math.cos(t), y, r * Math.sin(t)]);
      }
      const edges: [number, number][] = [];
      for (let i = 0; i < n; i++) edges.push([i, (i + 1) % n]);
      // Fan triangulation to center
      const center = [0, 0, 0];
      const faces: number[][] = [];
      for (let i = 0; i < n; i++) faces.push([i, (i + 1) % n, n]);
      return {
        wireVertices: pts,
        wireEdges: edges,
        filmVertices: [...pts, center],
        filmFaces: faces,
      };
    }
  }
}

export function WireFrameFilmExplorer({ className = '' }: { className?: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    controls: OrbitControls;
    wireGroup: THREE.Group | null;
    filmMesh: THREE.Mesh | null;
    animationId: number;
  } | null>(null);

  const [frameType, setFrameType] = useState<FrameType>('cube');

  const buildScene = useCallback((
    scene: THREE.Scene,
    type: FrameType
  ): { wireGroup: THREE.Group; filmMesh: THREE.Mesh } => {
    const frame = getFrame(type);

    // Wire frame
    const wireGroup = new THREE.Group();
    const wireMaterial = new THREE.MeshBasicMaterial({ color: 0x64748b });

    for (const [a, b] of frame.wireEdges) {
      const va = new THREE.Vector3(...frame.wireVertices[a]);
      const vb = new THREE.Vector3(...frame.wireVertices[b]);
      const dir = new THREE.Vector3().subVectors(vb, va);
      const len = dir.length();
      dir.normalize();

      const geo = new THREE.CylinderGeometry(0.06, 0.06, len, 6);
      geo.translate(0, len / 2, 0);
      geo.rotateX(Math.PI / 2);

      const mesh = new THREE.Mesh(geo, wireMaterial);
      mesh.position.copy(va);
      mesh.lookAt(vb);
      wireGroup.add(mesh);
    }

    // Wire vertices (spheres)
    for (const v of frame.wireVertices) {
      const geo = new THREE.SphereGeometry(0.12, 8, 8);
      const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0x94a3b8 }));
      mesh.position.set(v[0], v[1], v[2]);
      wireGroup.add(mesh);
    }
    scene.add(wireGroup);

    // Soap film
    const filmGeo = new THREE.BufferGeometry();
    const positions: number[] = [];
    const normals: number[] = [];

    for (const face of frame.filmFaces) {
      const v0 = frame.filmVertices[face[0]];
      const v1 = frame.filmVertices[face[1]];
      const v2 = frame.filmVertices[face[2]];

      positions.push(v0[0], v0[1], v0[2]);
      positions.push(v1[0], v1[1], v1[2]);
      positions.push(v2[0], v2[1], v2[2]);

      // Compute face normal
      const e1 = [v1[0]-v0[0], v1[1]-v0[1], v1[2]-v0[2]];
      const e2 = [v2[0]-v0[0], v2[1]-v0[1], v2[2]-v0[2]];
      const n = [
        e1[1]*e2[2] - e1[2]*e2[1],
        e1[2]*e2[0] - e1[0]*e2[2],
        e1[0]*e2[1] - e1[1]*e2[0],
      ];
      const len = Math.sqrt(n[0]*n[0] + n[1]*n[1] + n[2]*n[2]) || 1;
      normals.push(n[0]/len, n[1]/len, n[2]/len);
      normals.push(n[0]/len, n[1]/len, n[2]/len);
      normals.push(n[0]/len, n[1]/len, n[2]/len);
    }

    filmGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    filmGeo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));

    const filmMat = new THREE.ShaderMaterial({
      uniforms: {
        time: { value: 0 },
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
        uniform float time;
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

          float hue = fract(fresnel * 0.6 + time * 0.05 + vWorldPosition.y * 0.1);
          vec3 color = hsl2rgb(hue, 0.8, 0.4 + fresnel * 0.2);

          float alpha = 0.3 + fresnel * 0.5;
          gl_FragColor = vec4(color, alpha);
        }
      `,
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    const filmMesh = new THREE.Mesh(filmGeo, filmMat);
    scene.add(filmMesh);

    return { wireGroup, filmMesh };
  }, []);

  useEffect(() => {
    if (!containerRef.current) return;

    const container = containerRef.current;
    const width = container.clientWidth;
    const height = 450;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0a1a);

    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 100);
    camera.position.set(5, 4, 5);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 1.5;

    scene.add(new THREE.AmbientLight(0xffffff, 0.5));
    const dirLight = new THREE.DirectionalLight(0xffffff, 0.6);
    dirLight.position.set(5, 8, 5);
    scene.add(dirLight);

    // The wire frame and film are added by the frame effect below
    sceneRef.current = {
      scene, camera, renderer, controls, wireGroup: null, filmMesh: null, animationId: 0,
    };

    let time = 0;
    const animate = () => {
      if (!sceneRef.current) return;
      time += 0.016;
      controls.update();

      const { filmMesh } = sceneRef.current;
      if (filmMesh) {
        (filmMesh.material as THREE.ShaderMaterial).uniforms.time.value = time;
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
        sceneRef.current = null;
      }
      controls.dispose();
      disposeObject3D(scene);
      renderer.dispose();
      container.removeChild(renderer.domElement);
    };
  }, []);

  // Swap only the wire frame and film when the frame type changes
  useEffect(() => {
    const state = sceneRef.current;
    if (!state) return;
    for (const old of [state.wireGroup, state.filmMesh]) {
      if (!old) continue;
      state.scene.remove(old);
      disposeObject3D(old);
    }
    const { wireGroup, filmMesh } = buildScene(state.scene, frameType);
    state.wireGroup = wireGroup;
    state.filmMesh = filmMesh;
  }, [frameType, buildScene]);

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="flex flex-wrap gap-2">
        {(['cube', 'tetrahedron', 'twisted-loop'] as FrameType[]).map((type) => (
          <ToggleButton
            pressed={frameType === type}
            onPressedChange={() => setFrameType(type)}
            size="default"
            key={type}
          >
            {type === 'cube' ? 'Cube' : type === 'tetrahedron' ? 'Tetrahedron' : 'Twisted Loop'}
          </ToggleButton>
        ))}
      </div>

      <div
        ref={containerRef}
        className="w-full h-[450px] rounded-lg overflow-hidden border border-border"
      />
    </div>
  );
}
