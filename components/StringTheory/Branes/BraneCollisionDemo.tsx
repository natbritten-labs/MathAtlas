'use client';

import React, { useRef, useEffect, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { ActionButton, RangeInput, ToggleButton } from '@/components/shared/DemoControls';

const COLLISION_T = 0.5;
const MAX_SEPARATION = 4.5;
const REBOUND_SEPARATION = 3.0;
const PLANE_HALF_Y = 2.2;
const PLANE_HALF_Z = 2.8;
const PLANE_SEG_W = 14;
const PLANE_SEG_H = 10;
const RADIATION_COUNT = 450;

type CollisionPhase = 'Approach' | 'Collision' | 'Expansion';

function phaseForT(t: number): CollisionPhase {
  if (t < 0.46) return 'Approach';
  if (t < 0.58) return 'Collision';
  return 'Expansion';
}

export function BraneCollisionDemo() {
  const containerRef = useRef<HTMLDivElement>(null);
  const animRef = useRef<number>(0);

  const [timeline, setTimeline] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);

  const timelineRef = useRef(timeline);
  const isPlayingRef = useRef(isPlaying);
  useEffect(() => { isPlayingRef.current = isPlaying; }, [isPlaying]);

  const handleScrub = (value: number) => {
    timelineRef.current = value;
    setTimeline(value);
  };

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x030712);

    const width = container.clientWidth || 700;
    const height = 440;

    const camera = new THREE.PerspectiveCamera(55, width / height, 0.1, 100);
    camera.position.set(7.5, 3, 8);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 4;
    controls.maxDistance = 26;

    scene.add(new THREE.AmbientLight(0x404060, 0.7));
    const flashLight = new THREE.PointLight(0xfff7ed, 0, 20);
    scene.add(flashLight);

    const disposables: Array<{ dispose: () => void }> = [];

    // ---- Two branes with rippling surfaces ----
    interface Brane {
      group: THREE.Group;
      fillMat: THREE.MeshPhongMaterial;
      geo: THREE.PlaneGeometry;
      basePositions: Float32Array;
      side: number;
    }
    const branes: Brane[] = [];

    for (const side of [-1, 1]) {
      const group = new THREE.Group();
      const geo = new THREE.PlaneGeometry(
        PLANE_HALF_Z * 2,
        PLANE_HALF_Y * 2,
        PLANE_SEG_W,
        PLANE_SEG_H
      );
      geo.rotateY(Math.PI / 2);
      const basePositions = new Float32Array(geo.attributes.position.array);

      const fillMat = new THREE.MeshPhongMaterial({
        color: 0x6366f1,
        emissive: 0x4338ca,
        emissiveIntensity: 0.55,
        transparent: true,
        opacity: 0.24,
        side: THREE.DoubleSide,
        depthWrite: false,
        wireframe: false,
      });
      group.add(new THREE.Mesh(geo, fillMat));

      const wireMat = new THREE.MeshBasicMaterial({
        color: 0xa5b4fc,
        wireframe: true,
        transparent: true,
        opacity: 0.16,
        depthWrite: false,
      });
      group.add(new THREE.Mesh(geo, wireMat));
      disposables.push(geo, fillMat, wireMat);
      scene.add(group);
      branes.push({ group, fillMat, geo, basePositions, side });
    }

    // ---- Collision flash ----
    const flashGeo = new THREE.SphereGeometry(1, 32, 32);
    const flashMat = new THREE.MeshBasicMaterial({
      color: 0xfffbeb,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const flashSphere = new THREE.Mesh(flashGeo, flashMat);
    flashSphere.visible = false;
    scene.add(flashSphere);
    disposables.push(flashGeo, flashMat);

    // ---- Radiation burst (deterministic in timeline t) ----
    const radDirs = new Float32Array(RADIATION_COUNT * 3);
    const radStart = new Float32Array(RADIATION_COUNT * 2);
    const radSpeed = new Float32Array(RADIATION_COUNT);
    for (let i = 0; i < RADIATION_COUNT; i++) {
      // Mostly along the collision plane, with some bulk spray
      const theta = Math.random() * Math.PI * 2;
      const spread = (Math.random() - 0.5) * 1.2;
      const dir = new THREE.Vector3(
        spread,
        Math.sin(theta),
        Math.cos(theta)
      ).normalize();
      radDirs[i * 3] = dir.x;
      radDirs[i * 3 + 1] = dir.y;
      radDirs[i * 3 + 2] = dir.z;
      radStart[i * 2] = (Math.random() - 0.5) * PLANE_HALF_Y * 1.4;
      radStart[i * 2 + 1] = (Math.random() - 0.5) * PLANE_HALF_Z * 1.4;
      radSpeed[i] = 3 + Math.random() * 9;
    }
    const radPositions = new Float32Array(RADIATION_COUNT * 3);
    const radGeo = new THREE.BufferGeometry();
    radGeo.setAttribute('position', new THREE.BufferAttribute(radPositions, 3));
    const radMat = new THREE.PointsMaterial({
      color: 0xfbbf24,
      size: 0.07,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const radiation = new THREE.Points(radGeo, radMat);
    radiation.visible = false;
    radiation.frustumCulled = false;
    scene.add(radiation);
    disposables.push(radGeo, radMat);

    const hotColor = new THREE.Color(0xf59e0b);
    const coolColor = new THREE.Color(0x4338ca);
    const hotFill = new THREE.Color(0xf59e0b);
    const coolFill = new THREE.Color(0x6366f1);
    const tmpColor = new THREE.Color();

    // ---- Render the whole scene as a pure function of timeline t ----
    function renderStateAt(t: number) {
      const afterCollision = t >= COLLISION_T;

      // Brane separation
      let half: number;
      if (!afterCollision) {
        const u = t / COLLISION_T;
        half = MAX_SEPARATION * Math.pow(1 - u, 0.85) + 0.03;
      } else {
        const u = (t - COLLISION_T) / (1 - COLLISION_T);
        half = 0.03 + REBOUND_SEPARATION * Math.pow(u, 0.7);
      }

      // Ripples grow as the branes get close (quantum wrinkles seeding structure)
      const proximity = 1 - Math.min(1, half / MAX_SEPARATION);
      const rippleAmp = 0.16 * Math.pow(proximity, 2);

      // Heat: spikes at the collision, cools during expansion
      const heat = afterCollision
        ? Math.exp(-((t - COLLISION_T) / 0.16))
        : Math.exp(-Math.pow((t - COLLISION_T) / 0.05, 2)) * 0.6;

      for (const brane of branes) {
        brane.group.position.setX(brane.side * half);

        const posAttr = brane.geo.attributes.position;
        const base = brane.basePositions;
        for (let k = 0; k < posAttr.count; k++) {
          const by = base[k * 3 + 1];
          const bz = base[k * 3 + 2];
          const ripple =
            rippleAmp *
            Math.sin(2.4 * by + t * 26) *
            Math.sin(1.8 * bz - t * 21);
          posAttr.setX(k, base[k * 3] - brane.side * ripple);
        }
        posAttr.needsUpdate = true;
        brane.geo.computeVertexNormals();

        tmpColor.copy(coolColor).lerp(hotColor, Math.min(1, heat));
        brane.fillMat.emissive.copy(tmpColor);
        brane.fillMat.emissiveIntensity = 0.5 + heat * 1.6;
        tmpColor.copy(coolFill).lerp(hotFill, Math.min(1, heat) * 0.8);
        brane.fillMat.color.copy(tmpColor);
      }

      // Flash
      const flashStrength = Math.exp(-Math.pow((t - COLLISION_T) / 0.035, 2));
      flashSphere.visible = flashStrength > 0.01;
      flashMat.opacity = flashStrength * 0.9;
      flashSphere.scale.setScalar(0.4 + (1 - flashStrength) * 3.5 + flashStrength * 1.2);
      flashLight.intensity = flashStrength * 6;

      // Radiation burst after the collision
      if (afterCollision) {
        const dtc = t - COLLISION_T;
        radiation.visible = true;
        for (let i = 0; i < RADIATION_COUNT; i++) {
          const d = dtc * radSpeed[i];
          radPositions[i * 3] = radDirs[i * 3] * d;
          radPositions[i * 3 + 1] = radStart[i * 2] + radDirs[i * 3 + 1] * d;
          radPositions[i * 3 + 2] = radStart[i * 2 + 1] + radDirs[i * 3 + 2] * d;
        }
        radGeo.attributes.position.needsUpdate = true;
        radMat.opacity = Math.max(0, 1 - dtc / (1 - COLLISION_T)) * 0.9;
      } else {
        radiation.visible = false;
      }
    }

    // ---- Animation loop ----
    const clock = new THREE.Clock();

    const animate = () => {
      const dt = Math.min(clock.getDelta(), 0.05);

      if (isPlayingRef.current) {
        let t = timelineRef.current + dt * 0.11;
        if (t > 1) t = 0;
        timelineRef.current = t;
        setTimeline(t);
      }

      renderStateAt(timelineRef.current);

      controls.update();
      renderer.render(scene, camera);
      animRef.current = requestAnimationFrame(animate);
    };
    animRef.current = requestAnimationFrame(animate);

    const handleResize = () => {
      const w = container.clientWidth;
      camera.aspect = w / height;
      camera.updateProjectionMatrix();
      renderer.setSize(w, height);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animRef.current);
      window.removeEventListener('resize', handleResize);
      controls.dispose();
      for (const d of disposables) d.dispose();
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const phase = phaseForT(timeline);
  const phaseBadge: Record<CollisionPhase, string> = {
    Approach: 'bg-indigo-600 text-indigo-100',
    Collision: 'bg-amber-500 text-gray-900',
    Expansion: 'bg-purple-600 text-purple-100',
  };
  const phaseText: Record<CollisionPhase, string> = {
    Approach: 'Approach — branes drawn together in the bulk',
    Collision: 'Collision — kinetic energy becomes a hot big bang',
    Expansion: 'Expansion — the branes recede, radiation cools',
  };

  return (
    <div className="bg-gray-950 rounded-lg border border-gray-800 overflow-hidden">
      <div className="flex items-center justify-between px-4 py-2 border-b border-gray-800">
        <span className="text-sm font-mono text-gray-400">
          Colliding Branes — an Ekpyrotic Big Bang
        </span>
        <span className={`px-3 py-0.5 rounded-full text-xs font-bold ${phaseBadge[phase]}`}>
          {phase}
        </span>
      </div>

      <div
        ref={containerRef}
        className="w-full cursor-grab active:cursor-grabbing"
        style={{ height: 440 }}
      />

      <div className="p-4 border-t border-gray-800 space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-1">
            Collision timeline: {timeline.toFixed(2)}
          </label>
          <RangeInput
            min={0}
            max={1}
            step={0.001}
            value={timeline}
            onChange={(e) => handleScrub(Number(e.target.value))}
            className="w-full"
          />
          <div className="flex justify-between text-[10px] font-mono text-gray-600 mt-1">
            <span>approach</span>
            <span>collision (t = 0.5)</span>
            <span>expansion</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <ToggleButton
            pressed={isPlaying}
            onPressedChange={() => setIsPlaying(!isPlaying)}
            size="default"
          >
            {isPlaying ? 'Pause' : 'Play'}
          </ToggleButton>
          <ActionButton onClick={() => handleScrub(0)} size="default">
            Restart
          </ActionButton>
          <span className="text-sm font-mono text-gray-400">{phaseText[phase]}</span>
        </div>

        <p className="text-sm text-gray-500">
          In the <strong className="text-gray-400">ekpyrotic scenario</strong>, the
          big bang is not a beginning but a collision: two parallel branes drift
          together across the bulk, slam into each other, and convert their kinetic
          energy into the hot radiation that fills our universe. The growing
          wrinkles on the approaching branes would seed the density fluctuations
          that later become galaxies. Scrub the timeline to step through the
          collision frame by frame.
        </p>
      </div>
    </div>
  );
}
