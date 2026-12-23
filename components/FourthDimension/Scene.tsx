'use client';
import { useEffect, useRef, useState } from 'react';
import * as T from 'three';
import type { Shape } from '@/lib/fourth-dimension/geometry';

interface Drawing extends Shape {
  smooth: boolean;
  room?: number;
  goal?: number;
}
const tint = (w: number) => new T.Color('#a78bfa').lerp(new T.Color('#51f6ee'), Math.max(0, Math.min(1, 0.5 + w)));
function renderer(host: HTMLDivElement) {
  const gpu = new T.WebGLRenderer({ alpha: true, antialias: true });
  gpu.setPixelRatio(Math.min(devicePixelRatio, 2));
  host.appendChild(gpu.domElement);
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
  camera.position.z = 4;
  const rods = new T.InstancedMesh(new T.CylinderGeometry(1, 1, 1, 8), new T.MeshBasicMaterial(), 3000);
  const dots = new T.InstancedMesh(
    new T.SphereGeometry(1, 12, 10),
    new T.MeshStandardMaterial({ roughness: 0.35 }),
    1000,
  );
  rods.frustumCulled = dots.frustumCulled = false;
  const light = new T.DirectionalLight(0xffffff, 3);
  light.position.set(-3, 5, 4);
  scene.add(rods, dots, light, new T.AmbientLight(0xffffff, 1.3));
  const resize = () => {
    const w = host.clientWidth,
      h = host.clientHeight;
    if (!w || !h) return;
    const r = 1.13 / Math.min(w, h);
    camera.right = w * r;
    camera.left = -w * r;
    camera.top = h * r;
    camera.bottom = -h * r;
    camera.updateProjectionMatrix();
    gpu.setSize(w, h);
    gpu.render(scene, camera);
  };
  rods.count = dots.count = 0;
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  resize();
  return {
    draw({ points, edges, smooth, room, goal }: Drawing) {
      const used = new Set(edges.flat());
      const positions = points.map(([x, y, z]) => new T.Vector3(x, y, z));
      const obj = new T.Object3D(),
        up = new T.Vector3(0, 1, 0);
      const width = edges.length > 500 ? 0.0025 : edges.length > 100 ? 0.005 : 0.009;
      rods.count = edges.length;
      edges.forEach(([a, b], i) => {
        const v = positions[b].clone().sub(positions[a]);
        obj.position.lerpVectors(positions[a], positions[b], 0.5);
        obj.scale.set(width, v.length(), width);
        obj.quaternion.setFromUnitVectors(up, v.normalize());
        obj.updateMatrix();
        rods.setMatrixAt(i, obj.matrix);
        rods.setColorAt(i, tint((points[a][3] + points[b][3]) / 2));
      });
      dots.count = 0;
      if (!smooth)
        positions.forEach((p, i) => {
          if (!used.has(i) && points.length > 1) return;
          const special = i === room || i === goal;
          obj.position.copy(p);
          obj.scale.setScalar(special ? 0.074 : width * 3.2);
          obj.updateMatrix();
          dots.setMatrixAt(dots.count, obj.matrix);
          dots.setColorAt(
            dots.count++,
            i === room
              ? new T.Color('white')
              : i === goal
                ? new T.Color('#ffad16')
                : tint(points[i][3]).multiplyScalar(1.4),
          );
        });
      for (const m of [rods, dots]) {
        m.instanceMatrix.needsUpdate = true;
        if (m.instanceColor) m.instanceColor.needsUpdate = true;
      }
      gpu.render(scene, camera);
    },
    destroy() {
      observer.disconnect();
      for (const m of [rods, dots]) {
        m.geometry.dispose();
        m.material.dispose();
        m.dispose();
      }
      gpu.dispose();
      gpu.domElement.remove();
    },
  };
}
export function Scene({ drawing }: { drawing: Drawing }) {
  const host = useRef<HTMLDivElement>(null),
    gpu = useRef<ReturnType<typeof renderer> | null>(null);
  const [fallback, setFallback] = useState(false);
  useEffect(() => {
    if (!host.current) return;
    try {
      gpu.current = renderer(host.current);
    } catch {
      setFallback(true);
    }
    return () => {
      gpu.current?.destroy();
      gpu.current = null;
    };
  }, []);
  useEffect(() => gpu.current?.draw(drawing), [drawing]);
  const { points, edges, room, goal } = drawing;
  return (
    <div className="absolute inset-0" ref={host}>
      {fallback && (
        <svg className="h-full w-full" viewBox="-1.13 -1.13 2.26 2.26">
          {edges.map(([a, b], i) => (
            <line
              key={i}
              x1={points[a][0]}
              y1={-points[a][1]}
              x2={points[b][0]}
              y2={-points[b][1]}
              stroke={'#' + tint((points[a][3] + points[b][3]) / 2).getHexString()}
              strokeWidth={edges.length > 500 ? 0.004 : 0.012}
            />
          ))}
          {room !== undefined &&
            points.map(([x, y], i) => (
              <circle
                key={i}
                cx={x}
                cy={-y}
                r={0.05}
                fill={i === room ? 'white' : i === goal ? 'gold' : '#99ddff'}
              />
            ))}
        </svg>
      )}
    </div>
  );
}
