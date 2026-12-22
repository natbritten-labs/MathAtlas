'use client';

import { DemoShare } from '@/components/shared/DemoShare';
import { choice, numeric } from '@/lib/share/demo';
import React, { useRef, useEffect, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  ATTRACTORS_3D,
  AttractorParams,
  rk4Step3D,
} from '@/lib/fractals/attractors';
import { ActionButton, RangeInput, ToggleButton } from '@/components/shared/DemoControls';
import { disposeObject3D } from '@/components/shared/disposeThree';

/** Upper bound of the trail-length slider; sizes the trail buffer once. */
const MAX_TRAIL_LENGTH = 50000;

interface AttractorGalleryProps {
  initialAttractor?: string;
}

export function AttractorGallery({ initialAttractor = 'Lorenz' }: AttractorGalleryProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const lineRef = useRef<THREE.Line | null>(null);
  const animationRef = useRef<number>(0);

  const [selectedAttractor, setSelectedAttractor] = useState<AttractorParams>(
    ATTRACTORS_3D.find((a) => a.name === initialAttractor) || ATTRACTORS_3D[0]
  );
  const [isAnimating, setIsAnimating] = useState(true);
  const [trailLength, setTrailLength] = useState(10000);
  const [colorScheme, setColorScheme] = useState<'speed' | 'position' | 'time'>('speed');

  const width = 700;
  const height = 500;

  // Latest UI state, read by the animation loop so the scene is built once
  const attractorRef = useRef(selectedAttractor);
  const isAnimatingRef = useRef(isAnimating);
  const trailLengthRef = useRef(trailLength);
  const colorSchemeRef = useRef(colorScheme);
  const axesRef = useRef<THREE.AxesHelper | null>(null);
  const resetTrailRef = useRef<() => void>(() => {});
  useEffect(() => { isAnimatingRef.current = isAnimating; }, [isAnimating]);
  useEffect(() => { colorSchemeRef.current = colorScheme; }, [colorScheme]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // Scene setup
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0a1a);
    sceneRef.current = scene;

    // Camera (framed per attractor by the effect below)
    const camera = new THREE.PerspectiveCamera(60, width / height, 0.1, 1000);
    cameraRef.current = camera;

    // Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // Controls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controlsRef.current = controls;

    // Axes helper (scaled per attractor)
    const axesHelper = new THREE.AxesHelper(10);
    axesHelper.material = new THREE.LineBasicMaterial({ opacity: 0.3, transparent: true });
    scene.add(axesHelper);
    axesRef.current = axesHelper;

    // Trail geometry, sized for the longest trail the slider allows
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(MAX_TRAIL_LENGTH * 3);
    const colors = new Float32Array(MAX_TRAIL_LENGTH * 3);
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const material = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.9,
    });
    const line = new THREE.Line(geometry, material);
    scene.add(line);
    lineRef.current = line;

    // Initial position
    let x = 1;
    let y = 1;
    let z = 1;
    let prevX = x;
    let prevY = y;
    let prevZ = z;

    let trailIndex = 0;
    const dt = 0.005;

    resetTrailRef.current = () => {
      x = 1; y = 1; z = 1;
      prevX = x; prevY = y; prevZ = z;
      trailIndex = 0;
      geometry.setDrawRange(0, 0);
    };

    const animate = () => {
      if (isAnimatingRef.current) {
        const attractor = attractorRef.current;
        const trailLength = trailLengthRef.current;
        const colorScheme = colorSchemeRef.current;
        for (let step = 0; step < 10; step++) {
          prevX = x;
          prevY = y;
          prevZ = z;

          [x, y, z] = rk4Step3D(
            x,
            y,
            z,
            dt,
            attractor.derivative,
            attractor.params
          );

          // Check for NaN or infinity
          if (!isFinite(x) || !isFinite(y) || !isFinite(z)) {
            x = 1;
            y = 1;
            z = 1;
          }

          const idx = (trailIndex % trailLength) * 3;
          positions[idx] = x;
          positions[idx + 1] = y;
          positions[idx + 2] = z;

          // Color based on scheme
          let r, g, b;
          if (colorScheme === 'speed') {
            const speed = Math.sqrt(
              Math.pow(x - prevX, 2) +
              Math.pow(y - prevY, 2) +
              Math.pow(z - prevZ, 2)
            ) * 100;
            const t = Math.min(1, speed / 2);
            r = t;
            g = 0.7 * (1 - t) + 0.3;
            b = 0.5 * (1 - t) + 0.5;
          } else if (colorScheme === 'position') {
            const maxCoord = 50;
            r = Math.abs(x) / maxCoord;
            g = Math.abs(y) / maxCoord;
            b = Math.abs(z) / maxCoord;
          } else {
            // Time-based rainbow
            const hue = (trailIndex % 1000) / 1000;
            const rgb = hslToRgb(hue, 0.8, 0.5);
            r = rgb[0];
            g = rgb[1];
            b = rgb[2];
          }

          colors[idx] = r;
          colors[idx + 1] = g;
          colors[idx + 2] = b;

          trailIndex++;
        }

        geometry.attributes.position.needsUpdate = true;
        geometry.attributes.color.needsUpdate = true;
        geometry.setDrawRange(0, Math.min(trailIndex, trailLength));
      }

      controls.update();
      renderer.render(scene, camera);
      animationRef.current = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      cancelAnimationFrame(animationRef.current);
      resetTrailRef.current = () => {};
      controls.dispose();
      disposeObject3D(scene);
      renderer.dispose();
      container.removeChild(renderer.domElement);
      rendererRef.current = null;
      sceneRef.current = null;
      cameraRef.current = null;
      controlsRef.current = null;
      lineRef.current = null;
      axesRef.current = null;
    };
  }, []);

  // A new attractor restarts the trail and frames its default view
  useEffect(() => {
    attractorRef.current = selectedAttractor;
    resetTrailRef.current();
    const scale = selectedAttractor.defaultScale;
    axesRef.current?.scale.setScalar(scale);
    if (cameraRef.current && controlsRef.current) {
      cameraRef.current.position.set(50 * scale, 50 * scale, 50 * scale);
      const center = selectedAttractor.defaultCenter;
      controlsRef.current.target.set(center[0], center[1], center[2]);
    }
  }, [selectedAttractor]);

  // The ring buffer is indexed modulo the trail length, so restart on change
  useEffect(() => {
    trailLengthRef.current = trailLength;
    resetTrailRef.current();
  }, [trailLength]);

  const resetView = () => {
    if (cameraRef.current && controlsRef.current) {
      const scale = selectedAttractor.defaultScale;
      cameraRef.current.position.set(50 * scale, 50 * scale, 50 * scale);
      const center = selectedAttractor.defaultCenter;
      controlsRef.current.target.set(center[0], center[1], center[2]);
    }
  };

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <div
        ref={containerRef}
        style={{ width, height, maxWidth: '100%' }}
        className="cursor-grab active:cursor-grabbing"
      />

      <div className="p-4 border-t border-border space-y-4">
        {/* Attractor selector */}
        <div>
          <label className="block text-sm font-medium text-foreground/80 mb-2">
            Select Attractor
          </label>
          <div className="flex flex-wrap gap-2">
            {ATTRACTORS_3D.map((attractor) => (
              <ToggleButton
                pressed={selectedAttractor.name === attractor.name}
                onPressedChange={() => setSelectedAttractor(attractor)}
                tone="emerald"
                size="default"
                key={attractor.name}
              >
                {attractor.name}
              </ToggleButton>
            ))}
          </div>
        </div>

        {/* Description */}
        <p className="text-sm text-muted-foreground italic">
          {selectedAttractor.description}
        </p>

        {/* Color scheme */}
        <div>
          <label className="block text-sm font-medium text-foreground/80 mb-2">
            Color Scheme
          </label>
          <div className="flex gap-2">
            {(['speed', 'position', 'time'] as const).map((scheme) => (
              <ToggleButton
                pressed={colorScheme === scheme}
                onPressedChange={() => setColorScheme(scheme)}
                tone="cyan"
                size="default"
                key={scheme}
              >
                {scheme}
              </ToggleButton>
            ))}
          </div>
        </div>

        {/* Controls */}
        <div className="flex flex-wrap items-center gap-4">
          <ActionButton
            primary
            tone={isAnimating ? 'rose' : 'emerald'}
            size="default"
            onClick={() => setIsAnimating(!isAnimating)}
          >
            {isAnimating ? 'Pause' : 'Play'}
          </ActionButton>

          <ActionButton onClick={resetView} size="default">
            Reset View
          </ActionButton>

          <div className="flex items-center gap-2">
            <label className="text-sm text-muted-foreground">
              Trail Length:
            </label>
            <RangeInput
              min={1000}
              max={MAX_TRAIL_LENGTH}
              step={1000}
              value={trailLength}
              onChange={(e) => setTrailLength(Number(e.target.value))}
              className="w-24"
            />
            <span className="text-sm text-muted-foreground font-mono">
              {trailLength}
            </span>
          </div>
        </div>

        <p className="text-sm text-muted-foreground">
          <strong>Drag</strong> to rotate, <strong>scroll</strong> to zoom.
          Each attractor is a chaotic system that never repeats but stays bounded
          within a fractal shape.
        </p>
      </div>
      <DemoShare name="attractors-3d" fields={() => [
        choice('system', selectedAttractor, ATTRACTORS_3D, setSelectedAttractor),
        numeric('trail', trailLength, 1000, MAX_TRAIL_LENGTH, n => setTrailLength(Math.round(n))),
        choice('color', colorScheme, ['speed', 'position', 'time'] as const, setColorScheme),
      ]} />
    </div>
  );
}

// Helper function
function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  let r, g, b;

  if (s === 0) {
    r = g = b = l;
  } else {
    const hue2rgb = (p: number, q: number, t: number) => {
      if (t < 0) t += 1;
      if (t > 1) t -= 1;
      if (t < 1 / 6) return p + (q - p) * 6 * t;
      if (t < 1 / 2) return q;
      if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
      return p;
    };

    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    r = hue2rgb(p, q, h + 1 / 3);
    g = hue2rgb(p, q, h);
    b = hue2rgb(p, q, h - 1 / 3);
  }

  return [r, g, b];
}
