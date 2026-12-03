'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';
import { disposeObject3D } from '@/components/shared/disposeThree';

export function BubblePressureDemo({ className = '' }: { className?: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    controls: OrbitControls;
    bubble1: THREE.Mesh;
    bubble2: THREE.Mesh;
    tube: THREE.Mesh;
    animationId: number;
  } | null>(null);

  const [radius1, setRadius1] = useState(1.0);
  const [radius2, setRadius2] = useState(1.8);
  const [showSecond, setShowSecond] = useState(true);
  const [isAnimating, setIsAnimating] = useState(false);

  const gamma = 0.025; // surface tension N/m

  const pressure1 = (4 * gamma) / radius1;
  const pressure2 = showSecond ? (4 * gamma) / radius2 : 0;

  const radius1Ref = useRef(radius1);
  const radius2Ref = useRef(radius2);
  const isAnimatingRef = useRef(isAnimating);

  useEffect(() => { radius1Ref.current = radius1; }, [radius1]);
  useEffect(() => { radius2Ref.current = radius2; }, [radius2]);
  useEffect(() => { isAnimatingRef.current = isAnimating; }, [isAnimating]);
  const showSecondRef = useRef(showSecond);
  useEffect(() => { showSecondRef.current = showSecond; }, [showSecond]);

  const createBubbleMaterial = useCallback((hue: number) => {
    return new THREE.ShaderMaterial({
      uniforms: { time: { value: 0 } },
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
          float fresnel = pow(1.0 - abs(dot(normal, viewDir)), 3.0);
          float hue = fract(${hue.toFixed(2)} + fresnel * 0.4 + time * 0.02);
          vec3 color = hsl2rgb(hue, 0.6, 0.5 + fresnel * 0.2);
          float alpha = 0.15 + fresnel * 0.6;
          gl_FragColor = vec4(color, alpha);
        }
      `,
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
  }, []);

  useEffect(() => {
    if (!containerRef.current) return;
    const container = containerRef.current;
    const width = container.clientWidth;
    const height = 400;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0a1a);

    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 100);
    camera.position.set(0, 2, 7);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;

    scene.add(new THREE.AmbientLight(0xffffff, 0.3));
    const light = new THREE.DirectionalLight(0xffffff, 0.5);
    light.position.set(5, 8, 5);
    scene.add(light);

    // Bubble 1 (small, left)
    const bubble1Geo = new THREE.SphereGeometry(1, 32, 32);
    const bubble1Mat = createBubbleMaterial(0.55);
    const bubble1 = new THREE.Mesh(bubble1Geo, bubble1Mat);
    bubble1.position.x = -2;
    scene.add(bubble1);

    // Bubble 2 (large, right)
    const bubble2Geo = new THREE.SphereGeometry(1, 32, 32);
    const bubble2Mat = createBubbleMaterial(0.75);
    const bubble2 = new THREE.Mesh(bubble2Geo, bubble2Mat);
    bubble2.position.x = 2;
    scene.add(bubble2);

    // Connecting tube
    const tubeGeo = new THREE.CylinderGeometry(0.08, 0.08, 1, 8);
    tubeGeo.rotateZ(Math.PI / 2);
    const tubeMat = new THREE.MeshBasicMaterial({
      color: 0x64748b,
      transparent: true,
      opacity: 0.5,
    });
    const tube = new THREE.Mesh(tubeGeo, tubeMat);
    scene.add(tube);

    sceneRef.current = {
      scene, camera, renderer, controls, bubble1, bubble2, tube, animationId: 0,
    };

    let time = 0;
    const animate = () => {
      if (!sceneRef.current) return;
      time += 0.016;
      controls.update();

      const r1 = radius1Ref.current;
      const r2 = radius2Ref.current;

      // Update bubble scales
      bubble1.scale.setScalar(r1);
      bubble2.scale.setScalar(r2);
      bubble2.visible = showSecondRef.current;
      tube.visible = showSecondRef.current;

      // Position bubbles so they're touching the tube
      bubble1.position.x = -r1 - 0.5;
      bubble2.position.x = r2 + 0.5;

      // Scale tube to connect them
      const tubeDist = bubble2.position.x - bubble1.position.x;
      tube.scale.x = tubeDist;
      tube.position.x = (bubble1.position.x + bubble2.position.x) / 2;

      // Update shader time
      (bubble1.material as THREE.ShaderMaterial).uniforms.time.value = time;
      (bubble2.material as THREE.ShaderMaterial).uniforms.time.value = time;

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
  }, [createBubbleMaterial]);

  // Pressure equalization animation
  useEffect(() => {
    if (!isAnimating || !showSecond) return;

    const interval = setInterval(() => {
      setRadius1(prev => {
        const r1 = prev;
        const r2 = radius2Ref.current;
        const p1 = (4 * gamma) / r1;
        const p2 = (4 * gamma) / r2;
        const flow = (p1 - p2) * 0.002;
        const newR1 = Math.max(0.3, r1 - flow * r1);

        // Conservation of volume: V1 + V2 = const
        const v1 = (4 / 3) * Math.PI * r1 * r1 * r1;
        const v2 = (4 / 3) * Math.PI * r2 * r2 * r2;
        const totalV = v1 + v2;
        const newV1 = (4 / 3) * Math.PI * newR1 * newR1 * newR1;
        const newV2 = totalV - newV1;
        const newR2 = Math.cbrt((3 * newV2) / (4 * Math.PI));

        setRadius2(newR2);

        if (Math.abs(newR1 - newR2) < 0.01) {
          setIsAnimating(false);
        }
        return newR1;
      });
    }, 30);

    return () => clearInterval(interval);
  }, [isAnimating, showSecond]);

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="flex flex-wrap gap-4 items-end">
        <div className="flex-1 min-w-[150px]">
          <label className="block text-sm font-medium text-foreground/80 mb-1">
            Bubble 1 radius: {radius1.toFixed(2)}
          </label>
          <RangeInput
            min={0.4}
            max={2.5}
            step={0.05}
            value={radius1}
            onChange={(e) => { setRadius1(Number(e.target.value)); setIsAnimating(false); }}
            className="w-full"
          />
        </div>
        {showSecond && (
          <div className="flex-1 min-w-[150px]">
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              Bubble 2 radius: {radius2.toFixed(2)}
            </label>
            <RangeInput
              min={0.4}
              max={2.5}
              step={0.05}
              value={radius2}
              onChange={(e) => { setRadius2(Number(e.target.value)); setIsAnimating(false); }}
              className="w-full"
            />
          </div>
        )}

        <label className="flex items-center gap-2 text-sm text-foreground/80">
          <input
            type="checkbox" checked={showSecond}
            onChange={(e) => setShowSecond(e.target.checked)}
            className="rounded border-gray-300 text-cyan-600 focus:ring-cyan-500"
          />
          Two bubbles
        </label>

        {showSecond && (
          <ActionButton primary size="default" onClick={() => setIsAnimating(true)}>
            Equalize pressure
          </ActionButton>
        )}
      </div>

      <div
        ref={containerRef}
        className="w-full h-[400px] rounded-lg overflow-hidden border border-border"
      />

      {/* Pressure readout */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-muted/50 rounded-md p-4">
          <div className="text-sm font-medium text-foreground/80 mb-2">Bubble 1</div>
          <div className="font-mono text-sm space-y-1">
            <div className="flex justify-between">
              <span className="text-gray-500">R =</span>
              <span className="text-module">{radius1.toFixed(3)} m</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">ΔP = 4γ/R =</span>
              <span className="text-module">{pressure1.toFixed(4)} Pa</span>
            </div>
          </div>
        </div>
        {showSecond && (
          <div className="bg-muted/50 rounded-md p-4">
            <div className="text-sm font-medium text-foreground/80 mb-2">Bubble 2</div>
            <div className="font-mono text-sm space-y-1">
              <div className="flex justify-between">
                <span className="text-gray-500">R =</span>
                <span className="text-module">{radius2.toFixed(3)} m</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">ΔP = 4γ/R =</span>
                <span className="text-module">{pressure2.toFixed(4)} Pa</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
