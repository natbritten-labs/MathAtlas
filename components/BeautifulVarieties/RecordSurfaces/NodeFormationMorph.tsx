'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { marchingCubes } from '@/lib/minimal-surfaces/tpms';
import { kummerImplicit, kummerNodes } from '@/lib/beautiful-varieties/record-surfaces';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

const RES = 72;
const BOUND = 3;
const MU2_MIN = 0.35;
const MU2_MAX = 2.6;

/**
 * The Kummer family with parameter μ². Throughout the demo range the quartic
 * carries four real nodes; at μ² = 1 the pairwise intersection lines of the
 * four tetrahedral planes become tangent to the sphere and twelve more nodes
 * become real on them, so for μ² > 1 all sixteen nodes are real and drift
 * apart as μ² grows.
 */
export function NodeFormationMorph({ className = '' }: { className?: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    controls: OrbitControls;
    mesh: THREE.Mesh | null;
    nodeGroup: THREE.Group;
    animationId: number;
  } | null>(null);

  const [mu2, setMu2] = useState(1.5);
  const [playing, setPlaying] = useState(false);
  const [showNodes, setShowNodes] = useState(true);

  const nodeCount = kummerNodes(mu2).length;

  const rebuild = useCallback((value: number, withNodes: boolean) => {
    if (!sceneRef.current) return;
    const { scene, nodeGroup } = sceneRef.current;

    if (sceneRef.current.mesh) {
      scene.remove(sceneRef.current.mesh);
      sceneRef.current.mesh.geometry.dispose();
      (sceneRef.current.mesh.material as THREE.Material).dispose();
    }

    const implicit = kummerImplicit(value);
    const { positions, normals } = marchingCubes(
      {
        name: 'Kummer',
        description: '',
        implicit,
        bounds: { min: -BOUND, max: BOUND },
      },
      RES,
      1
    );

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3));

    const material = new THREE.MeshPhongMaterial({
      color: 0xd946ef,
      emissive: 0x2a0a2e,
      specular: 0xffffff,
      shininess: 60,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.92,
      flatShading: false,
    });

    const mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);
    sceneRef.current.mesh = mesh;

    // Refresh the node beacons
    nodeGroup.clear();
    if (withNodes) {
      const nodes = kummerNodes(value);
      const nodeGeom = new THREE.SphereGeometry(0.075, 18, 18);
      const nodeMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
      const glowMat = new THREE.MeshBasicMaterial({
        color: 0xfacc15,
        transparent: true,
        opacity: 0.28,
      });
      for (const [x, y, z] of nodes) {
        if (x * x + y * y + z * z > BOUND * BOUND) continue;
        const dot = new THREE.Mesh(nodeGeom, nodeMat);
        dot.position.set(x, y, z);
        nodeGroup.add(dot);
        const glow = new THREE.Mesh(nodeGeom, glowMat);
        glow.position.set(x, y, z);
        glow.scale.setScalar(2.1);
        nodeGroup.add(glow);
      }
    }
  }, []);

  useEffect(() => {
    if (!containerRef.current) return;
    const container = containerRef.current;
    const width = container.clientWidth;
    const height = 480;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0a1a);

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(5.2, 3.6, 5.2);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.8;

    scene.add(new THREE.AmbientLight(0xffffff, 0.45));
    const key = new THREE.DirectionalLight(0xffffff, 0.85);
    key.position.set(1, 1, 1);
    scene.add(key);
    const fill = new THREE.DirectionalLight(0xa855f7, 0.5);
    fill.position.set(-1, 0.4, -0.7);
    scene.add(fill);

    const nodeGroup = new THREE.Group();
    scene.add(nodeGroup);

    sceneRef.current = {
      scene,
      camera,
      renderer,
      controls,
      mesh: null,
      nodeGroup,
      animationId: 0,
    };

    const clock = new THREE.Clock();
    const animate = () => {
      if (!sceneRef.current) return;
      controls.update();
      const pulse = 1 + 0.25 * Math.sin(clock.getElapsedTime() * 3);
      sceneRef.current.nodeGroup.children.forEach((child, i) => {
        if (i % 2 === 1) child.scale.setScalar(2.1 * pulse);
      });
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
        if (sceneRef.current.mesh) {
          sceneRef.current.mesh.geometry.dispose();
          (sceneRef.current.mesh.material as THREE.Material).dispose();
        }
        renderer.dispose();
        container.removeChild(renderer.domElement);
        sceneRef.current = null;
      }
    };
  }, []);

  // Debounce the (expensive) re-extraction while the slider is dragged
  useEffect(() => {
    const handle = window.setTimeout(() => rebuild(mu2, showNodes), 60);
    return () => window.clearTimeout(handle);
  }, [mu2, showNodes, rebuild]);

  // Autoplay sweeps μ² up and back down
  useEffect(() => {
    if (!playing) return;
    let direction = 1;
    const timer = window.setInterval(() => {
      setMu2((v) => {
        let next = v + direction * 0.035;
        if (next >= MU2_MAX) {
          next = MU2_MAX;
          direction = -1;
        } else if (next <= MU2_MIN) {
          next = MU2_MIN;
          direction = 1;
        }
        return Number(next.toFixed(3));
      });
    }, 110);
    return () => window.clearInterval(timer);
  }, [playing]);

  const fourOnly = mu2 < 1;

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="flex flex-wrap gap-4 items-end">
        <div className="flex-1 min-w-[220px]">
          <label className="block text-sm font-medium text-foreground/80 mb-1">
            μ² = {mu2.toFixed(2)}
          </label>
          <RangeInput
            min={MU2_MIN}
            max={MU2_MAX}
            step={0.01}
            value={mu2}
            onChange={(e) => setMu2(Number(e.target.value))}
            className="w-full"
          />
        </div>
        <ActionButton primary size="default" onClick={() => setPlaying((p) => !p)}>
          {playing ? 'Pause' : 'Play'}
        </ActionButton>
        <ActionButton
          onClick={() => {
            setPlaying(false);
            setMu2(1.5);
          }}
          size="default"
        >
          Reset
        </ActionButton>
        <label className="flex items-center gap-2 text-sm text-foreground/80">
          <input
            type="checkbox"
            checked={showNodes}
            onChange={(e) => setShowNodes(e.target.checked)}
            className="rounded border-gray-300 text-fuchsia-600 focus:ring-fuchsia-500"
          />
          Mark the nodes
        </label>
      </div>

      <div
        ref={containerRef}
        className="w-full h-[480px] rounded-lg overflow-hidden border border-border"
      />

      <div
        className={`rounded-md p-4 border ${
          fourOnly
            ? 'bg-muted/50 border-border'
            : 'bg-primary/10 border-fuchsia-200 dark:border-fuchsia-900'
        }`}
      >
        <div className="text-sm font-semibold text-module mb-1">
          {fourOnly
            ? `${nodeCount} real nodes — twelve more still complex`
            : `${nodeCount} real nodes on the surface`}
        </div>
        <p className="text-sm text-foreground/80">
          {fourOnly ? (
            <>
              For μ² &lt; 1 the quartic is already singular, but only four of its sixteen nodes
              are real — the other twelve are complex. Push μ² up toward 1 and watch the surface
              pinch along the intersection lines of the four special planes as they arrive.
            </>
          ) : (
            <>
              Past μ² = 1 all sixteen nodes are real: at each yellow beacon two sheets meet at a
              single point, exactly like the tip of a cone. Twelve of them sit where the four
              tetrahedral planes cut each other; the other four were real all along. The full
              Kummer quartic has <strong>16 nodes over the complex numbers</strong>, and here
              every one of them is visible in ordinary space.
            </>
          )}
        </p>
      </div>

      <p className="text-xs text-muted-foreground">
        Nodes are not accidents; they are what you get for free when a family of surfaces crosses a
        wall. The set of singular quartics forms a hypersurface — the <em>discriminant</em> — in
        the space of all quartics, and this slider drives a straight line through it. Each crossing
        is a moment where the surface must pinch, and building record surfaces means engineering a
        polynomial that crosses as deeply into the discriminant as possible.
      </p>
    </div>
  );
}
