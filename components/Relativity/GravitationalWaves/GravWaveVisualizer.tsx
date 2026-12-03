'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { ActionButton, RangeInput, ToggleButton } from '@/components/shared/DemoControls';

type Phase = 'Inspiral' | 'Merger' | 'Ringdown';

export function GravWaveVisualizer() {
  const containerRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const animRef = useRef<number>(0);

  const [isPlaying, setIsPlaying] = useState(true);
  const [speed, setSpeed] = useState(1.0);
  const [massRatio, setMassRatio] = useState(1.0);
  const [showStrainColors, setShowStrainColors] = useState(true);
  const [phase, setPhase] = useState<Phase>('Inspiral');

  // Mutable refs for animation loop access
  const isPlayingRef = useRef(isPlaying);
  const speedRef = useRef(speed);
  const massRatioRef = useRef(massRatio);
  const showStrainColorsRef = useRef(showStrainColors);
  const phaseRef = useRef<Phase>(phase);

  useEffect(() => { isPlayingRef.current = isPlaying; }, [isPlaying]);
  useEffect(() => { speedRef.current = speed; }, [speed]);
  useEffect(() => { massRatioRef.current = massRatio; }, [massRatio]);
  useEffect(() => { showStrainColorsRef.current = showStrainColors; }, [showStrainColors]);

  // Simulation state refs
  const simTimeRef = useRef(0);
  const separationRef = useRef(5.0);
  const orbitAngleRef = useRef(0);
  const orbitalFreqRef = useRef(0.8);
  const mergerFlashRef = useRef(0);
  const ringdownAmplitudeRef = useRef(0);
  const ringdownTimeRef = useRef(0);
  const resetFlagRef = useRef(0);

  const setPhaseRef = useCallback((p: Phase) => {
    phaseRef.current = p;
    setPhase(p);
  }, []);

  const handleReset = useCallback(() => {
    resetFlagRef.current++;
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // ---- Scene setup ----
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x030712); // gray-950

    const width = container.clientWidth || 700;
    const height = 500;

    const camera = new THREE.PerspectiveCamera(55, width / height, 0.1, 200);
    camera.position.set(18, 22, 18);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.target.set(0, 0, 0);
    controls.maxPolarAngle = Math.PI * 0.85;
    controls.minDistance = 8;
    controls.maxDistance = 60;

    // ---- Lighting ----
    const ambientLight = new THREE.AmbientLight(0x404040, 0.5);
    scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(0xffffff, 0.6);
    dirLight.position.set(10, 20, 10);
    scene.add(dirLight);

    // ---- Spacetime fabric mesh ----
    const gridSize = 30;
    const subdivisions = 60;
    const planeGeo = new THREE.PlaneGeometry(gridSize, gridSize, subdivisions, subdivisions);
    planeGeo.rotateX(-Math.PI / 2); // Place in XZ plane

    // Initialize vertex colors
    const vertexCount = planeGeo.attributes.position.count;
    const colors = new Float32Array(vertexCount * 3);
    for (let i = 0; i < vertexCount; i++) {
      colors[i * 3] = 0.15;
      colors[i * 3 + 1] = 0.15;
      colors[i * 3 + 2] = 0.15;
    }
    planeGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const planeMat = new THREE.MeshPhongMaterial({
      vertexColors: true,
      side: THREE.DoubleSide,
      wireframe: true,
      transparent: true,
      opacity: 0.7,
    });
    const planeMesh = new THREE.Mesh(planeGeo, planeMat);
    scene.add(planeMesh);

    // Store rest positions
    const posAttr = planeGeo.attributes.position;
    const restY = new Float32Array(vertexCount);
    for (let i = 0; i < vertexCount; i++) {
      restY[i] = posAttr.getY(i);
    }

    // ---- Binary system spheres ----
    const sphere1Geo = new THREE.SphereGeometry(0.35, 24, 24);
    const sphere1Mat = new THREE.MeshPhongMaterial({
      color: 0xf59e0b,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.6,
    });
    const sphere1 = new THREE.Mesh(sphere1Geo, sphere1Mat);
    scene.add(sphere1);

    const sphere2Geo = new THREE.SphereGeometry(0.35, 24, 24);
    const sphere2Mat = new THREE.MeshPhongMaterial({
      color: 0xf59e0b,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.6,
    });
    const sphere2 = new THREE.Mesh(sphere2Geo, sphere2Mat);
    scene.add(sphere2);

    // ---- Orbit trails ----
    const trailMaxPoints = 300;

    const trail1Positions = new Float32Array(trailMaxPoints * 3);
    const trail1Geo = new THREE.BufferGeometry();
    trail1Geo.setAttribute('position', new THREE.BufferAttribute(trail1Positions, 3));
    trail1Geo.setDrawRange(0, 0);
    const trail1Mat = new THREE.LineBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.5,
    });
    const trail1Line = new THREE.Line(trail1Geo, trail1Mat);
    scene.add(trail1Line);

    const trail2Positions = new Float32Array(trailMaxPoints * 3);
    const trail2Geo = new THREE.BufferGeometry();
    trail2Geo.setAttribute('position', new THREE.BufferAttribute(trail2Positions, 3));
    trail2Geo.setDrawRange(0, 0);
    const trail2Mat = new THREE.LineBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.5,
    });
    const trail2Line = new THREE.Line(trail2Geo, trail2Mat);
    scene.add(trail2Line);

    let trailIndex = 0;

    // ---- Merger flash sphere ----
    const flashGeo = new THREE.SphereGeometry(1.0, 32, 32);
    const flashMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0,
    });
    const flashSphere = new THREE.Mesh(flashGeo, flashMat);
    flashSphere.visible = false;
    scene.add(flashSphere);

    // ---- Merged remnant sphere (visible after merger) ----
    const remnantGeo = new THREE.SphereGeometry(0.5, 24, 24);
    const remnantMat = new THREE.MeshPhongMaterial({
      color: 0xf59e0b,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.8,
    });
    const remnantSphere = new THREE.Mesh(remnantGeo, remnantMat);
    remnantSphere.visible = false;
    scene.add(remnantSphere);

    // ---- Reset simulation state ----
    let lastResetFlag = resetFlagRef.current;

    function resetSimulation() {
      simTimeRef.current = 0;
      separationRef.current = 5.0;
      orbitAngleRef.current = 0;
      orbitalFreqRef.current = 0.8;
      mergerFlashRef.current = 0;
      ringdownAmplitudeRef.current = 0;
      ringdownTimeRef.current = 0;
      trailIndex = 0;
      trail1Geo.setDrawRange(0, 0);
      trail2Geo.setDrawRange(0, 0);
      sphere1.visible = true;
      sphere2.visible = true;
      remnantSphere.visible = false;
      flashSphere.visible = false;
      flashMat.opacity = 0;
      setPhaseRef('Inspiral');

      // Reset mesh
      for (let i = 0; i < vertexCount; i++) {
        posAttr.setY(i, restY[i]);
        colors[i * 3] = 0.15;
        colors[i * 3 + 1] = 0.15;
        colors[i * 3 + 2] = 0.15;
      }
      posAttr.needsUpdate = true;
      planeGeo.attributes.color.needsUpdate = true;
      planeGeo.computeVertexNormals();
    }

    // ---- Animation loop ----
    const dt = 1 / 60;

    const animate = () => {
      // Check for reset
      if (resetFlagRef.current !== lastResetFlag) {
        lastResetFlag = resetFlagRef.current;
        resetSimulation();
      }

      if (isPlayingRef.current) {
        const spd = speedRef.current;
        const mRatio = massRatioRef.current;
        const currentPhase = phaseRef.current;
        const timeStep = dt * spd;

        simTimeRef.current += timeStep;

        // Mass fractions based on ratio
        const m1Frac = mRatio / (1 + mRatio);
        const m2Frac = 1.0 / (1 + mRatio);

        // Scale sphere sizes by mass fraction
        sphere1.scale.setScalar(0.6 + m1Frac * 0.8);
        sphere2.scale.setScalar(0.6 + m2Frac * 0.8);

        if (currentPhase === 'Inspiral') {
          // Inspiral: separation decreases, frequency increases
          const sep = separationRef.current;

          // Chirp: frequency increases as separation decreases
          // Simplified inspiral: separation shrinks over time
          const shrinkRate = 0.12 * spd * (1 + mRatio) / (1 + mRatio);
          separationRef.current = Math.max(0.3, sep - shrinkRate * dt);

          // Orbital frequency scales as sep^(-3/2) (Kepler)
          orbitalFreqRef.current = 0.8 * Math.pow(5.0 / Math.max(separationRef.current, 0.3), 1.5);

          orbitAngleRef.current += orbitalFreqRef.current * timeStep;

          // Position the two spheres in orbit around center
          const r1 = separationRef.current * m2Frac;
          const r2 = separationRef.current * m1Frac;
          const angle = orbitAngleRef.current;

          sphere1.position.set(
            r1 * Math.cos(angle),
            0.15,
            r1 * Math.sin(angle)
          );
          sphere2.position.set(
            -r2 * Math.cos(angle),
            0.15,
            -r2 * Math.sin(angle)
          );

          // Add trail points
          const tIdx1 = (trailIndex % trailMaxPoints) * 3;
          trail1Positions[tIdx1] = sphere1.position.x;
          trail1Positions[tIdx1 + 1] = sphere1.position.y;
          trail1Positions[tIdx1 + 2] = sphere1.position.z;

          trail2Positions[tIdx1] = sphere2.position.x;
          trail2Positions[tIdx1 + 1] = sphere2.position.y;
          trail2Positions[tIdx1 + 2] = sphere2.position.z;

          trailIndex++;
          trail1Geo.attributes.position.needsUpdate = true;
          trail2Geo.attributes.position.needsUpdate = true;
          trail1Geo.setDrawRange(0, Math.min(trailIndex, trailMaxPoints));
          trail2Geo.setDrawRange(0, Math.min(trailIndex, trailMaxPoints));

          // Gravitational wave deformation on spacetime mesh
          const waveAmplitude = 0.4 * (5.0 / Math.max(separationRef.current, 0.3)) * 0.3;
          const waveSpeed = orbitalFreqRef.current * 2; // GW freq = 2x orbital freq
          const wavePhase = simTimeRef.current * waveSpeed;

          for (let i = 0; i < vertexCount; i++) {
            const vx = posAttr.getX(i);
            const vz = posAttr.getZ(i);
            const dist = Math.sqrt(vx * vx + vz * vz);
            const azimuth = Math.atan2(vz, vx);

            // Quadrupolar pattern with radial propagation
            const falloff = 1.0 / Math.max(dist * 0.3, 0.5);
            const strain = waveAmplitude * Math.sin(wavePhase - dist * 0.8) * Math.cos(2 * azimuth) * falloff;

            posAttr.setY(i, restY[i] + strain);

            // Vertex colors
            if (showStrainColorsRef.current) {
              if (strain > 0.01) {
                // Amber for positive strain
                const intensity = Math.min(strain * 3, 1.0);
                colors[i * 3] = 0.15 + 0.81 * intensity;
                colors[i * 3 + 1] = 0.15 + 0.47 * intensity;
                colors[i * 3 + 2] = 0.15 - 0.11 * intensity;
              } else if (strain < -0.01) {
                // Blue for negative strain
                const intensity = Math.min(-strain * 3, 1.0);
                colors[i * 3] = 0.15 - 0.1 * intensity;
                colors[i * 3 + 1] = 0.15 + 0.25 * intensity;
                colors[i * 3 + 2] = 0.15 + 0.85 * intensity;
              } else {
                colors[i * 3] = 0.15;
                colors[i * 3 + 1] = 0.15;
                colors[i * 3 + 2] = 0.15;
              }
            } else {
              colors[i * 3] = 0.2;
              colors[i * 3 + 1] = 0.2;
              colors[i * 3 + 2] = 0.2;
            }
          }

          posAttr.needsUpdate = true;
          planeGeo.attributes.color.needsUpdate = true;
          planeGeo.computeVertexNormals();

          // Transition to Merger
          if (separationRef.current <= 0.35) {
            setPhaseRef('Merger');
            mergerFlashRef.current = 1.0;
            ringdownAmplitudeRef.current = waveAmplitude * 2.5;
            ringdownTimeRef.current = 0;
            sphere1.visible = false;
            sphere2.visible = false;
            remnantSphere.visible = true;
            remnantSphere.position.set(0, 0.15, 0);
            flashSphere.visible = true;
            flashSphere.position.set(0, 0.15, 0);
            trail1Geo.setDrawRange(0, 0);
            trail2Geo.setDrawRange(0, 0);
          }
        } else if (currentPhase === 'Merger') {
          // Merger flash animation
          mergerFlashRef.current -= timeStep * 2.5;
          const flashOpacity = Math.max(0, mergerFlashRef.current);
          flashMat.opacity = flashOpacity;
          flashSphere.scale.setScalar(1.0 + (1.0 - flashOpacity) * 4.0);

          if (flashOpacity <= 0) {
            flashSphere.visible = false;
          }

          // Still apply strong waves during merger
          ringdownTimeRef.current += timeStep;
          const mAmp = ringdownAmplitudeRef.current;
          const mFreq = orbitalFreqRef.current * 2;
          const mPhase = simTimeRef.current * mFreq;

          for (let i = 0; i < vertexCount; i++) {
            const vx = posAttr.getX(i);
            const vz = posAttr.getZ(i);
            const dist = Math.sqrt(vx * vx + vz * vz);
            const azimuth = Math.atan2(vz, vx);

            const falloff = 1.0 / Math.max(dist * 0.3, 0.5);
            const strain = mAmp * Math.sin(mPhase - dist * 0.8) * Math.cos(2 * azimuth) * falloff;

            posAttr.setY(i, restY[i] + strain);

            if (showStrainColorsRef.current) {
              if (strain > 0.01) {
                const intensity = Math.min(strain * 2.5, 1.0);
                colors[i * 3] = 0.15 + 0.81 * intensity;
                colors[i * 3 + 1] = 0.15 + 0.47 * intensity;
                colors[i * 3 + 2] = 0.15 - 0.11 * intensity;
              } else if (strain < -0.01) {
                const intensity = Math.min(-strain * 2.5, 1.0);
                colors[i * 3] = 0.15 - 0.1 * intensity;
                colors[i * 3 + 1] = 0.15 + 0.25 * intensity;
                colors[i * 3 + 2] = 0.15 + 0.85 * intensity;
              } else {
                colors[i * 3] = 0.15;
                colors[i * 3 + 1] = 0.15;
                colors[i * 3 + 2] = 0.15;
              }
            } else {
              colors[i * 3] = 0.2;
              colors[i * 3 + 1] = 0.2;
              colors[i * 3 + 2] = 0.2;
            }
          }

          posAttr.needsUpdate = true;
          planeGeo.attributes.color.needsUpdate = true;
          planeGeo.computeVertexNormals();

          // Transition to Ringdown after flash completes
          if (ringdownTimeRef.current > 0.6) {
            setPhaseRef('Ringdown');
          }
        } else if (currentPhase === 'Ringdown') {
          // Ringdown: decaying sinusoidal oscillation
          ringdownTimeRef.current += timeStep;
          const decayTime = ringdownTimeRef.current;
          const decayRate = 1.8;
          const ringFreq = orbitalFreqRef.current * 1.5;
          const ringPhase = simTimeRef.current * ringFreq;
          const decayFactor = Math.exp(-decayRate * decayTime);
          const currentAmp = ringdownAmplitudeRef.current * decayFactor;

          // Pulse the remnant glow
          remnantMat.emissiveIntensity = 0.4 + 0.6 * decayFactor;

          for (let i = 0; i < vertexCount; i++) {
            const vx = posAttr.getX(i);
            const vz = posAttr.getZ(i);
            const dist = Math.sqrt(vx * vx + vz * vz);
            const azimuth = Math.atan2(vz, vx);

            const falloff = 1.0 / Math.max(dist * 0.3, 0.5);
            const strain = currentAmp * Math.sin(ringPhase - dist * 0.8) * Math.cos(2 * azimuth) * falloff;

            posAttr.setY(i, restY[i] + strain);

            if (showStrainColorsRef.current) {
              if (strain > 0.005) {
                const intensity = Math.min(strain * 3, 1.0);
                colors[i * 3] = 0.15 + 0.81 * intensity;
                colors[i * 3 + 1] = 0.15 + 0.47 * intensity;
                colors[i * 3 + 2] = 0.15 - 0.11 * intensity;
              } else if (strain < -0.005) {
                const intensity = Math.min(-strain * 3, 1.0);
                colors[i * 3] = 0.15 - 0.1 * intensity;
                colors[i * 3 + 1] = 0.15 + 0.25 * intensity;
                colors[i * 3 + 2] = 0.15 + 0.85 * intensity;
              } else {
                colors[i * 3] = 0.15;
                colors[i * 3 + 1] = 0.15;
                colors[i * 3 + 2] = 0.15;
              }
            } else {
              colors[i * 3] = 0.2;
              colors[i * 3 + 1] = 0.2;
              colors[i * 3 + 2] = 0.2;
            }
          }

          posAttr.needsUpdate = true;
          planeGeo.attributes.color.needsUpdate = true;
          planeGeo.computeVertexNormals();
        }
      }

      controls.update();
      renderer.render(scene, camera);
      animRef.current = requestAnimationFrame(animate);
    };

    animRef.current = requestAnimationFrame(animate);

    // ---- Resize handler ----
    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = 500;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animRef.current);
      window.removeEventListener('resize', handleResize);
      renderer.dispose();
      planeGeo.dispose();
      planeMat.dispose();
      sphere1Geo.dispose();
      sphere1Mat.dispose();
      sphere2Geo.dispose();
      sphere2Mat.dispose();
      trail1Geo.dispose();
      trail1Mat.dispose();
      trail2Geo.dispose();
      trail2Mat.dispose();
      flashGeo.dispose();
      flashMat.dispose();
      remnantGeo.dispose();
      remnantMat.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [setPhaseRef]);

  const phaseBadgeColor: Record<Phase, string> = {
    Inspiral: 'bg-amber-600 text-amber-100',
    Merger: 'bg-white text-gray-900',
    Ringdown: 'bg-blue-600 text-blue-100',
  };

  return (
    <div className="bg-gray-950 rounded-lg border border-gray-800 overflow-hidden">
      {/* Phase indicator */}
      <div className="flex items-center justify-between px-4 py-2 border-b border-gray-800">
        <span className="text-sm font-mono text-gray-400">Binary Inspiral &amp; Gravitational Waves</span>
        <span className={`px-3 py-0.5 rounded-full text-xs font-bold ${phaseBadgeColor[phase]}`}>
          {phase}
        </span>
      </div>

      {/* 3D viewport */}
      <div
        ref={containerRef}
        className="w-full cursor-grab active:cursor-grabbing"
        style={{ height: 500 }}
      />

      {/* Controls panel */}
      <div className="p-4 border-t border-gray-800 space-y-4">
        {/* Info display */}
        <div className="flex flex-wrap gap-4 text-sm font-mono">
          <span className="text-amber-500">
            Phase: {phase}
          </span>
          <span className="text-gray-400">
            Separation: {separationRef.current.toFixed(2)}
          </span>
          <span className="text-gray-400">
            Mass ratio: {massRatio.toFixed(1)}:1
          </span>
        </div>

        {/* Sliders */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">
              Speed: {speed.toFixed(1)}x
            </label>
            <RangeInput
              min={0.5}
              max={3.0}
              step={0.1}
              value={speed}
              onChange={(e) => setSpeed(Number(e.target.value))}
              className="w-full"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">
              Mass Ratio: {massRatio.toFixed(1)}:1
            </label>
            <RangeInput
              min={1.0}
              max={4.0}
              step={0.1}
              value={massRatio}
              onChange={(e) => setMassRatio(Number(e.target.value))}
              className="w-full"
            />
          </div>
        </div>

        {/* Buttons and toggles */}
        <div className="flex flex-wrap items-center gap-3">
          <ToggleButton
            pressed={isPlaying}
            onPressedChange={() => setIsPlaying(!isPlaying)}
            size="default"
          >
            {isPlaying ? 'Pause' : 'Play'}
          </ToggleButton>

          <ActionButton onClick={handleReset} size="default">
            Reset
          </ActionButton>

          <label className="flex items-center gap-2 text-sm text-gray-300 cursor-pointer">
            <input
              type="checkbox"
              checked={showStrainColors}
              onChange={(e) => setShowStrainColors(e.target.checked)}
              className="rounded accent-primary"
            />
            Strain colors
          </label>
        </div>

        <p className="text-sm text-gray-500">
          <strong className="text-gray-400">Drag</strong> to orbit the camera,{' '}
          <strong className="text-gray-400">scroll</strong> to zoom.
          Two compact objects spiral inward, emitting gravitational waves that deform the spacetime mesh.
          Amber regions show positive strain (stretching), blue shows negative strain (compression).
          After merger, the remnant rings down with decaying oscillations.
        </p>
      </div>
    </div>
  );
}
