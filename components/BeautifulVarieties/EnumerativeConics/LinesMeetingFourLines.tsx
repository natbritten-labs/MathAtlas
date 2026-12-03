'use client';

import React, { useRef, useEffect, useState, useMemo } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  FOUR_LINE_PRESETS,
  transversalsToFourLines,
  add3,
  scale3,
  type Line3,
} from '@/lib/beautiful-varieties/conics';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';

const LINE_COLORS = [0x60a5fa, 0x34d399, 0xfbbf24, 0xf87171];
const EXTENT = 3.6;

function lineGeometry(line: Line3, extent: number): THREE.BufferGeometry {
  const a = add3(line.p, scale3(line.d, -extent));
  const b = add3(line.p, scale3(line.d, extent));
  return new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(...a),
    new THREE.Vector3(...b),
  ]);
}

/**
 * The smallest interesting question in Schubert calculus: given four lines in
 * general position in 3-space, exactly two lines meet all four.
 */
export function LinesMeetingFourLines({ className = '' }: { className?: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    controls: OrbitControls;
    group: THREE.Group;
    animationId: number;
  } | null>(null);

  const [presetIndex, setPresetIndex] = useState(0);
  const [reveal, setReveal] = useState(false);

  const preset = FOUR_LINE_PRESETS[presetIndex];
  const transversals = useMemo(
    () => transversalsToFourLines(preset.lines),
    [preset]
  );

  useEffect(() => {
    if (!containerRef.current) return;
    const container = containerRef.current;
    const width = container.clientWidth;
    const height = 480;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0a1a);

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(5.2, 3.8, 5.6);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.7;

    const group = new THREE.Group();
    scene.add(group);

    const grid = new THREE.GridHelper(10, 20, 0x1a1a2e, 0x111122);
    grid.position.y = -2.6;
    scene.add(grid);

    stateRef.current = { scene, camera, renderer, controls, group, animationId: 0 };

    const animate = () => {
      if (!stateRef.current) return;
      controls.update();
      renderer.render(scene, camera);
      stateRef.current.animationId = requestAnimationFrame(animate);
    };
    animate();

    const handleResize = () => {
      if (!containerRef.current || !stateRef.current) return;
      const w = containerRef.current.clientWidth;
      camera.aspect = w / height;
      camera.updateProjectionMatrix();
      renderer.setSize(w, height);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      if (stateRef.current) {
        cancelAnimationFrame(stateRef.current.animationId);
        renderer.dispose();
        container.removeChild(renderer.domElement);
        stateRef.current = null;
      }
    };
  }, []);

  // Rebuild the scene contents on preset / reveal change
  useEffect(() => {
    const st = stateRef.current;
    if (!st) return;
    const { group } = st;

    while (group.children.length > 0) {
      const child = group.children[0] as THREE.Line;
      group.remove(child);
      child.geometry?.dispose();
      (child.material as THREE.Material)?.dispose();
    }

    // The four given lines
    preset.lines.forEach((L, i) => {
      const line = new THREE.Line(
        lineGeometry(L, EXTENT),
        new THREE.LineBasicMaterial({ color: LINE_COLORS[i] })
      );
      group.add(line);
    });

    if (!reveal) return;

    // The two transversals, plus a marker at each of their 4 meeting points
    transversals.forEach((T) => {
      const line = new THREE.Line(
        lineGeometry(T, EXTENT * 1.15),
        new THREE.LineBasicMaterial({ color: 0xe879f9 })
      );
      group.add(line);
    });
  }, [preset, reveal, transversals]);

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="flex flex-wrap gap-3 items-center">
        {FOUR_LINE_PRESETS.map((p, i) => (
          <ToggleButton
            pressed={presetIndex === i}
            onPressedChange={() => {
              setPresetIndex(i);
              setReveal(false);
            }}
            size="default"
            key={p.name}
          >
            {p.name}
          </ToggleButton>
        ))}
        <ActionButton primary size="default" onClick={() => setReveal((r) => !r)}>
          {reveal ? 'Hide the answer' : 'Find the lines that meet all four'}
        </ActionButton>
      </div>

      <div
        ref={containerRef}
        className="w-full h-[480px] rounded-lg overflow-hidden border border-border"
      />

      <div className="bg-muted/50 rounded-md p-4">
        <div className="text-sm font-semibold text-module mb-1">
          {reveal
            ? `${transversals.length} lines meet all four — always exactly two`
            : 'Four lines, floating in space, no two of them meeting'}
        </div>
        <p className="text-sm text-foreground/80">
          {reveal ? (
            <>
              Change the configuration and the two magenta lines move, but there are always exactly
              two of them. Here is why. Any three pairwise skew lines lie on a unique{' '}
              <strong>doubly-ruled quadric</strong> — a saddle-shaped surface swept by two families
              of straight lines. The first three lines belong to one family, and every line meeting
              all three belongs to the other. The fourth line punches through that quadric surface
              in exactly <strong>two</strong> points, and through each point runs one line of the
              second family. Two points, two lines.
            </>
          ) : (
            <>
              How many straight lines meet all four of these at once? Not approximately — exactly.
              Rotate the scene and try to guess before revealing the answer.
            </>
          )}
        </p>
      </div>

      <p className="text-xs text-muted-foreground">
        This is the first non-trivial result of <strong>Schubert calculus</strong>, the machinery
        for counting geometric figures satisfying constraints. Hermann Schubert developed it in the
        1870s with an intuitive &ldquo;principle of conservation of number&rdquo; that produced
        correct answers by methods nobody could justify. Making that rigorous became{' '}
        <strong>Hilbert&rsquo;s fifteenth problem</strong>, and it took most of the twentieth
        century and the invention of modern intersection theory to finish the job.
      </p>
    </div>
  );
}
