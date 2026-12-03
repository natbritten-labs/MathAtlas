'use client';

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';

const SIZE = 10;
const SEGMENTS = 88;
const HEIGHT = 460;

type Regime = 'flat' | 'curved' | 'quantum';

interface RegimeInfo {
  id: Regime;
  coupling: number;
  label: string;
  background: string;
  time: string;
  question: string;
  status: 'works' | 'works-with-care' | 'breaks';
  blurb: string;
}

const REGIMES: RegimeInfo[] = [
  {
    id: 'flat',
    coupling: 0,
    label: 'field on a fixed stage',
    background: 'Minkowski, fixed once and for all',
    time: 'an external parameter t',
    question: 'the field value at the point x = 3',
    status: 'works',
    blurb:
      'Ordinary quantum field theory. The grid is given in advance and never responds. States live on a slice of constant t, evolution is unitary in that t, and the energy of a mode is defined by how fast its phase turns against that clock. Every one of those sentences quietly refers to the grid.',
  },
  {
    id: 'curved',
    coupling: 0.45,
    label: 'field on a curved stage',
    background: 'curved, but still given in advance',
    time: 'still external, if the spacetime is well behaved',
    question: 'the field value at the point x = 3',
    status: 'works-with-care',
    blurb:
      'Quantum field theory in curved spacetime. The geometry bends, and the machinery survives because the geometry is still a fixed input rather than a variable. This is enough to derive Hawking radiation, and it is the regime where we are confident the two theories can be made to talk to each other.',
  },
  {
    id: 'quantum',
    coupling: 1,
    label: 'the stage is the field',
    background: 'a dynamical variable, and quantised',
    time: 'nothing outside to measure it against',
    question: 'the value of one field where another field reads v',
    status: 'breaks',
    blurb:
      'Full quantum gravity. The grid is now one of the things in superposition, so there is no fixed slicing to define states on and no external clock to evolve against. What replaces evolution is a constraint: the Hamiltonian annihilates physical states rather than moving them. Observables have to be relational, phrased as one part of the system read against another.',
  },
];

/**
 * Where the two rulebooks contradict each other.
 *
 * Quantum theory assumes a fixed arena: a time to evolve in, a slicing to put
 * states on, a notion of "the same point later". General relativity says the
 * arena is itself a dynamical field. Slide between the two and watch the
 * apparatus that quantum theory relies on get pulled out from under it.
 */
export function TwoRulebooks({ className = '' }: { className?: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const couplingRef = useRef(0);
  const runningRef = useRef(true);
  const clockRef = useRef(0);
  const [regime, setRegime] = useState<Regime>('flat');
  const [clock, setClock] = useState(0);
  const [running, setRunning] = useState(true);

  const info = REGIMES.find((r) => r.id === regime)!;

  useEffect(() => {
    couplingRef.current = info.coupling;
  }, [info.coupling]);

  useEffect(() => {
    runningRef.current = running;
  }, [running]);

  useEffect(() => {
    if (!containerRef.current) return;
    const container = containerRef.current;
    const width = container.clientWidth;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x050510);

    const camera = new THREE.PerspectiveCamera(42, width / HEIGHT, 0.1, 200);
    camera.position.set(9.5, 7.4, 10.5);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, HEIGHT);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.enablePan = false;
    controls.minDistance = 8;
    controls.maxDistance = 28;
    controls.target.set(0, 0, 0);

    scene.add(new THREE.AmbientLight(0xffffff, 0.55));
    const key = new THREE.DirectionalLight(0xffffff, 0.8);
    key.position.set(2, 5, 3);
    scene.add(key);
    const fill = new THREE.DirectionalLight(0x34d399, 0.5);
    fill.position.set(-3, 1, -2);
    scene.add(fill);

    // The reference stage: a rigid grid that fades out as the geometry comes alive.
    const stage = new THREE.LineSegments(
      new THREE.WireframeGeometry(new THREE.PlaneGeometry(SIZE, SIZE, 20, 20)),
      new THREE.LineBasicMaterial({ color: 0x64748b, transparent: true, opacity: 0.35 })
    );
    stage.rotation.x = -Math.PI / 2;
    scene.add(stage);

    // The field surface. Its vertices carry both the excitation and, once the
    // coupling is on, the response of the geometry to that excitation.
    const surfaceGeometry = new THREE.PlaneGeometry(SIZE, SIZE, SEGMENTS, SEGMENTS);
    const surface = new THREE.Mesh(
      surfaceGeometry,
      new THREE.MeshPhongMaterial({
        color: 0x10b981,
        emissive: 0x064e3b,
        emissiveIntensity: 0.6,
        shininess: 60,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.92,
        flatShading: false,
      })
    );
    surface.rotation.x = -Math.PI / 2;
    scene.add(surface);

    const wireframe = new THREE.LineSegments(
      new THREE.WireframeGeometry(new THREE.PlaneGeometry(SIZE, SIZE, 22, 22)),
      new THREE.LineBasicMaterial({ color: 0x6ee7b7, transparent: true, opacity: 0.22 })
    );
    wireframe.rotation.x = -Math.PI / 2;
    scene.add(wireframe);

    // A marker that tries to sit at "the same place" as time passes.
    const marker = new THREE.Mesh(
      new THREE.SphereGeometry(0.19, 20, 20),
      new THREE.MeshBasicMaterial({ color: 0xfbbf24 })
    );
    scene.add(marker);

    const basePositions = (surfaceGeometry.attributes.position as THREE.BufferAttribute)
      .array.slice() as Float32Array;
    const wirePositions = (
      wireframe.geometry.attributes.position as THREE.BufferAttribute
    ).array.slice() as Float32Array;

    let phase = 0;
    let packet = -SIZE / 2;

    /** Height of the field excitation, plus the dip the geometry develops under it. */
    const heightAt = (x: number, y: number, coupling: number) => {
      const dx = x - packet;
      const envelope = Math.exp(-(dx * dx) / 2.2 - (y * y) / 9);
      const excitation = envelope * Math.sin(dx * 3.1 - phase * 4) * 0.62;
      const well = -coupling * envelope * 1.35;
      const jitter =
        coupling > 0.9
          ? 0.16 *
            coupling *
            Math.sin(x * 2.7 + phase * 3.3) *
            Math.cos(y * 2.3 - phase * 2.6)
          : 0;
      return excitation + well + jitter;
    };

    const state = { animationId: 0 };

    const handleResize = () => {
      const w = container.clientWidth;
      camera.aspect = w / HEIGHT;
      camera.updateProjectionMatrix();
      renderer.setSize(w, HEIGHT);
    };
    window.addEventListener('resize', handleResize);

    let lastReport = 0;

    const animate = () => {
      state.animationId = requestAnimationFrame(animate);
      const coupling = couplingRef.current;

      if (runningRef.current) {
        phase += 0.016;
        // Feedback: in a deeper well the packet drags.
        packet += 0.035 / (1 + coupling * 1.4);
        if (packet > SIZE / 2 + 2) packet = -SIZE / 2 - 2;
        clockRef.current += 0.016;
        if (clockRef.current - lastReport > 0.1) {
          lastReport = clockRef.current;
          setClock(clockRef.current);
        }
      }

      const positions = surfaceGeometry.attributes.position as THREE.BufferAttribute;
      const array = positions.array as Float32Array;
      for (let i = 0; i < array.length; i += 3) {
        const x = basePositions[i];
        const y = basePositions[i + 1];
        array[i + 2] = heightAt(x, y, coupling);
      }
      positions.needsUpdate = true;
      surfaceGeometry.computeVertexNormals();

      const wireAttr = wireframe.geometry.attributes.position as THREE.BufferAttribute;
      const wireArray = wireAttr.array as Float32Array;
      for (let i = 0; i < wireArray.length; i += 3) {
        wireArray[i + 2] = heightAt(wirePositions[i], wirePositions[i + 1], coupling);
      }
      wireAttr.needsUpdate = true;

      // The stage only means something while it is rigid.
      (stage.material as THREE.LineBasicMaterial).opacity = 0.35 * (1 - coupling);

      // The marker sits at a fixed coordinate. With a rigid stage that is a
      // meaningful instruction; once the geometry moves it is not.
      const markerX = 2.4;
      marker.position.set(markerX, heightAt(markerX, 0, coupling), 0);
      (marker.material as THREE.MeshBasicMaterial).color.setHex(
        coupling > 0.9 ? 0xf87171 : 0xfbbf24
      );

      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(state.animationId);
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.LineSegments) {
          obj.geometry.dispose();
          (obj.material as THREE.Material).dispose();
        }
      });
      controls.dispose();
      renderer.dispose();
      container.removeChild(renderer.domElement);
    };
  }, []);

  const statusColor =
    info.status === 'works'
      ? 'text-emerald-300'
      : info.status === 'works-with-care'
        ? 'text-amber-300'
        : 'text-red-400';

  return (
    <div className={`bg-gray-900 rounded-xl p-4 border border-gray-800 ${className}`}>
      <div className="flex flex-wrap items-center gap-2 mb-3">
        {REGIMES.map((r) => (
          <ToggleButton
            pressed={regime === r.id}
            onPressedChange={() => setRegime(r.id)}
            key={r.id}
          >
            {r.label}
          </ToggleButton>
        ))}
        <ActionButton onClick={() => setRunning((s) => !s)} className="ml-auto">
          {running ? 'pause' : 'run'}
        </ActionButton>
      </div>

      <div ref={containerRef} className="w-full rounded-md overflow-hidden" />

      <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
        <div className="bg-gray-800/60 rounded-md px-3 py-2">
          <div className="text-gray-500 text-[10px] uppercase tracking-wide mb-0.5">
            the background
          </div>
          <div className={statusColor}>{info.background}</div>
        </div>
        <div className="bg-gray-800/60 rounded-md px-3 py-2">
          <div className="text-gray-500 text-[10px] uppercase tracking-wide mb-0.5">time</div>
          <div className={statusColor}>{info.time}</div>
        </div>
        <div className="bg-gray-800/60 rounded-md px-3 py-2">
          <div className="text-gray-500 text-[10px] uppercase tracking-wide mb-0.5">
            a question you may ask
          </div>
          <div className={statusColor}>{info.question}</div>
        </div>
      </div>

      <div className="mt-3 flex items-center gap-3 text-xs font-mono text-gray-400">
        <span>external clock:</span>
        <span className={info.status === 'breaks' ? 'text-red-400' : 'text-emerald-300'}>
          {info.status === 'breaks' ? 'no such thing' : `t = ${clock.toFixed(1)}`}
        </span>
        <span className="ml-auto text-gray-600">drag to orbit</span>
      </div>

      <p className="mt-3 text-xs text-gray-500 leading-relaxed">{info.blurb}</p>
    </div>
  );
}
