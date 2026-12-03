'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { ActionButton, RangeInput, ToggleButton } from '@/components/shared/DemoControls';

const EQ_R = 1.5;
const VIEW_H = 460;
const POLE_PHASE = 0.25; // first quarter of t: poles appear; the rest: meridians extrude
const CURVE_SAMPLES = 96;
const SUSPEND_MS = 2400;

interface StepInfo {
  chip: string;
  from: string;
  formula: string;
  poleY: number;
}

const STEPS: StepInfo[] = [
  { chip: '∅ → S⁰', from: 'the empty type', formula: 'Σ(∅) ≃ 𝟚 = S⁰', poleY: EQ_R },
  { chip: 'S⁰ → S¹', from: 'two points', formula: 'Σ(S⁰) ≃ S¹', poleY: EQ_R },
  { chip: 'S¹ → S²', from: 'the circle', formula: 'Σ(S¹) ≃ S²', poleY: EQ_R },
  { chip: 'S² → S³', from: 'the sphere', formula: 'Σ(S²) ≃ S³ — and Sⁿ⁺¹ :≡ ΣSⁿ', poleY: EQ_R + 0.9 },
];

function makeLabelSprite(text: string): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.font = 'bold 34px ui-monospace, monospace';
    ctx.fillStyle = '#fbbf24';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 32, 34);
  }
  const texture = new THREE.CanvasTexture(canvas);
  const material = new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(material);
  sprite.scale.set(0.34, 0.34, 1);
  return sprite;
}

/** Exact meridian semicircle from the north pole through an equator point to the south pole. */
function meridianPoint(phi: number, s: number, out: THREE.Vector3): THREE.Vector3 {
  return out.set(
    EQ_R * Math.sin(Math.PI * s) * Math.cos(phi),
    EQ_R * Math.cos(Math.PI * s),
    EQ_R * Math.sin(Math.PI * s) * Math.sin(phi)
  );
}

/** Schematic arc for suspending the sphere: a quadratic Bézier N → (bulged p) → S. */
function bezierArcPoint(
  p: THREE.Vector3,
  poleY: number,
  s: number,
  out: THREE.Vector3
): THREE.Vector3 {
  const a = (1 - s) * (1 - s);
  const b = 2 * (1 - s) * s;
  const c = s * s;
  return out.set(
    b * p.x * 1.9,
    a * poleY + b * p.y + c * -poleY,
    b * p.z * 1.9
  );
}

function makeCurveLine(
  sample: (s: number, out: THREE.Vector3) => void,
  color: number
): THREE.Line {
  const positions = new Float32Array((CURVE_SAMPLES + 1) * 3);
  const p = new THREE.Vector3();
  for (let i = 0; i <= CURVE_SAMPLES; i++) {
    sample(i / CURVE_SAMPLES, p);
    positions[i * 3] = p.x;
    positions[i * 3 + 1] = p.y;
    positions[i * 3 + 2] = p.z;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setDrawRange(0, 0);
  return new THREE.Line(geometry, new THREE.LineBasicMaterial({ color }));
}

function disposeObject(obj: THREE.Object3D) {
  obj.traverse((child) => {
    const mesh = child as THREE.Mesh;
    mesh.geometry?.dispose();
    const mat = mesh.material as THREE.Material | undefined;
    if (mat) {
      (mat as THREE.SpriteMaterial).map?.dispose();
      mat.dispose();
    }
  });
}

/**
 * The suspension pipeline: ∅ → S⁰ → S¹ → S² (→ S³, by caption). The current
 * type sits on the equator plane; pressing Suspend makes the two poles appear
 * and then extrudes one meridian arc per point, north to south. The slider
 * scrubs the extrusion by hand.
 */
export function SuspensionMachine({ className = '' }: { className?: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    controls: OrbitControls;
    aGroup: THREE.Group;
    sweepGroup: THREE.Group;
    northPole: THREE.Mesh;
    southPole: THREE.Mesh;
    northLabel: THREE.Sprite;
    southLabel: THREE.Sprite;
    animationId: number;
  } | null>(null);
  const meridiansRef = useRef<THREE.Line[]>([]);
  const partialSphereRef = useRef<THREE.Mesh | null>(null);
  const latRingRef = useRef<THREE.Line | null>(null);
  const playRafRef = useRef(0);

  const [step, setStep] = useState(0);
  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(false);

  // Scene bootstrap
  useEffect(() => {
    if (!containerRef.current) return;
    const container = containerRef.current;
    const width = container.clientWidth;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0a1a);

    const camera = new THREE.PerspectiveCamera(45, width / VIEW_H, 0.1, 100);
    camera.position.set(4.2, 2.4, 5.2);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, VIEW_H);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.target.set(0, 0, 0);

    scene.add(new THREE.AmbientLight(0xffffff, 0.5));
    const key = new THREE.DirectionalLight(0xffffff, 0.8);
    key.position.set(1, 1.4, 1);
    scene.add(key);
    const fill = new THREE.DirectionalLight(0xa855f7, 0.5);
    fill.position.set(-1, 0.3, -0.8);
    scene.add(fill);

    // Faint equator-plane guide ring
    const guidePts: THREE.Vector3[] = [];
    for (let i = 0; i <= 96; i++) {
      const a = (i / 96) * Math.PI * 2;
      guidePts.push(new THREE.Vector3(2.35 * Math.cos(a), 0, 2.35 * Math.sin(a)));
    }
    scene.add(
      new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(guidePts),
        new THREE.LineBasicMaterial({ color: 0x8b5cf6, transparent: true, opacity: 0.22 })
      )
    );

    const aGroup = new THREE.Group();
    scene.add(aGroup);
    const sweepGroup = new THREE.Group();
    scene.add(sweepGroup);

    const poleGeom = new THREE.SphereGeometry(0.11, 18, 18);
    const poleMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });
    const northPole = new THREE.Mesh(poleGeom, poleMat);
    const southPole = new THREE.Mesh(poleGeom, poleMat);
    scene.add(northPole, southPole);
    const northLabel = makeLabelSprite('N');
    const southLabel = makeLabelSprite('S');
    scene.add(northLabel, southLabel);

    sceneRef.current = {
      scene,
      camera,
      renderer,
      controls,
      aGroup,
      sweepGroup,
      northPole,
      southPole,
      northLabel,
      southLabel,
      animationId: 0,
    };

    const animate = () => {
      if (!sceneRef.current) return;
      controls.update();
      renderer.render(scene, camera);
      sceneRef.current.animationId = requestAnimationFrame(animate);
    };
    animate();

    const handleResize = () => {
      if (!containerRef.current || !sceneRef.current) return;
      const w = containerRef.current.clientWidth;
      camera.aspect = w / VIEW_H;
      camera.updateProjectionMatrix();
      renderer.setSize(w, VIEW_H);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(playRafRef.current);
      if (sceneRef.current) {
        cancelAnimationFrame(sceneRef.current.animationId);
        disposeObject(sceneRef.current.scene);
        renderer.dispose();
        container.removeChild(renderer.domElement);
        sceneRef.current = null;
      }
    };
  }, []);

  // (Re)build the equator copy of A and the (initially retracted) meridians for this step
  useEffect(() => {
    if (!sceneRef.current) return;
    const { aGroup, sweepGroup } = sceneRef.current;
    for (const g of [aGroup, sweepGroup]) {
      for (const child of [...g.children]) {
        g.remove(child);
        disposeObject(child);
      }
    }
    meridiansRef.current = [];
    partialSphereRef.current = null;
    latRingRef.current = null;

    const pointMat = new THREE.MeshBasicMaterial({ color: 0xa78bfa });

    if (step === 1) {
      // A = S⁰: two points on the equator
      for (const phi of [0, Math.PI]) {
        const dot = new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 16), pointMat);
        dot.position.set(EQ_R * Math.cos(phi), 0, EQ_R * Math.sin(phi));
        aGroup.add(dot);
        const line = makeCurveLine((s, out) => meridianPoint(phi, s, out), 0x22d3ee);
        sweepGroup.add(line);
        meridiansRef.current.push(line);
      }
    } else if (step === 2) {
      // A = S¹: a circle on the equator
      const circlePts: THREE.Vector3[] = [];
      for (let i = 0; i <= 128; i++) {
        const a = (i / 128) * Math.PI * 2;
        circlePts.push(new THREE.Vector3(EQ_R * Math.cos(a), 0, EQ_R * Math.sin(a)));
      }
      aGroup.add(
        new THREE.Line(
          new THREE.BufferGeometry().setFromPoints(circlePts),
          new THREE.LineBasicMaterial({ color: 0xa78bfa })
        )
      );
      // Eight sample meridians plus the swept partial globe and its leading edge
      for (let k = 0; k < 8; k++) {
        const phi = (k / 8) * Math.PI * 2;
        const line = makeCurveLine((s, out) => meridianPoint(phi, s, out), 0x22d3ee);
        sweepGroup.add(line);
        meridiansRef.current.push(line);
      }
      const partial = new THREE.Mesh(
        new THREE.SphereGeometry(EQ_R, 48, 24, 0, Math.PI * 2, 0, 0.001),
        new THREE.MeshPhongMaterial({
          color: 0x7c3aed,
          emissive: 0x1a0a2e,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.38,
          shininess: 40,
        })
      );
      partial.visible = false;
      sweepGroup.add(partial);
      partialSphereRef.current = partial;

      const ringPts: THREE.Vector3[] = [];
      for (let i = 0; i <= 96; i++) {
        const a = (i / 96) * Math.PI * 2;
        ringPts.push(new THREE.Vector3(Math.cos(a), 0, Math.sin(a)));
      }
      const ring = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(ringPts),
        new THREE.LineBasicMaterial({ color: 0xfbbf24 })
      );
      ring.visible = false;
      sweepGroup.add(ring);
      latRingRef.current = ring;
    } else if (step === 3) {
      // A = S²: the sphere itself sits on the equator plane; arcs are schematic
      aGroup.add(
        new THREE.Mesh(
          new THREE.SphereGeometry(EQ_R, 40, 24),
          new THREE.MeshPhongMaterial({
            color: 0x7c3aed,
            emissive: 0x1a0a2e,
            transparent: true,
            opacity: 0.35,
            shininess: 40,
          })
        )
      );
      const p = new THREE.Vector3();
      for (let k = 0; k < 10; k++) {
        const phi = (k / 10) * Math.PI * 2;
        p.set(EQ_R * Math.cos(phi), 0, EQ_R * Math.sin(phi));
        const anchor = p.clone();
        const line = makeCurveLine(
          (s, out) => bezierArcPoint(anchor, STEPS[3].poleY, s, out),
          0x22d3ee
        );
        sweepGroup.add(line);
        meridiansRef.current.push(line);
      }
    }
    // step 0: the empty type — nothing on the equator, nothing to sweep
  }, [step]);

  // Apply the scrub parameter t: pole appearance, then meridian extrusion
  useEffect(() => {
    if (!sceneRef.current) return;
    const { northPole, southPole, northLabel, southLabel } = sceneRef.current;
    const polesIn = Math.min(1, Math.max(0, t / POLE_PHASE));
    const s = Math.min(1, Math.max(0, (t - POLE_PHASE) / (1 - POLE_PHASE)));
    const poleY = STEPS[step].poleY;

    const scale = Math.max(polesIn, 0.0001);
    northPole.scale.setScalar(scale);
    southPole.scale.setScalar(scale);
    northPole.position.set(0, poleY, 0);
    southPole.position.set(0, -poleY, 0);
    northPole.visible = southPole.visible = polesIn > 0.01;
    northLabel.position.set(0.28, poleY + 0.14, 0);
    southLabel.position.set(0.28, -poleY - 0.14, 0);
    northLabel.visible = southLabel.visible = polesIn > 0.4;

    const count = s <= 0 ? 0 : Math.max(2, Math.round(s * CURVE_SAMPLES) + 1);
    for (const line of meridiansRef.current) {
      line.geometry.setDrawRange(0, count);
    }

    if (partialSphereRef.current) {
      const mesh = partialSphereRef.current;
      mesh.visible = s > 0.01;
      if (mesh.visible) {
        mesh.geometry.dispose();
        mesh.geometry = new THREE.SphereGeometry(EQ_R, 48, 24, 0, Math.PI * 2, 0, s * Math.PI);
      }
    }
    if (latRingRef.current) {
      const ring = latRingRef.current;
      ring.visible = s > 0.01 && s < 0.995;
      const rad = Math.max(EQ_R * Math.sin(s * Math.PI), 0.0001);
      ring.scale.set(rad, 1, rad);
      ring.position.y = EQ_R * Math.cos(s * Math.PI);
    }
  }, [step, t]);

  const stopPlaying = useCallback(() => {
    cancelAnimationFrame(playRafRef.current);
    setPlaying(false);
  }, []);

  const suspend = () => {
    cancelAnimationFrame(playRafRef.current);
    setPlaying(true);
    const from = t >= 0.999 ? 0 : t;
    const start = performance.now();
    const tick = (now: number) => {
      const next = Math.min(1, from + ((now - start) / SUSPEND_MS) * (1 - from || 1));
      setT(next);
      if (next < 1) {
        playRafRef.current = requestAnimationFrame(tick);
      } else {
        setPlaying(false);
      }
    };
    playRafRef.current = requestAnimationFrame(tick);
  };

  const done = t >= 0.999;
  const info = STEPS[step];
  const extrusion = Math.min(1, Math.max(0, (t - POLE_PHASE) / (1 - POLE_PHASE)));

  let verdict: string;
  if (t < 0.01) {
    verdict =
      step === 0
        ? 'On the equator plane: nothing at all — the current type is empty. Press Suspend anyway.'
        : `On the equator plane: ${info.from}. Press Suspend, or scrub the slider.`;
  } else if (t < POLE_PHASE) {
    verdict = 'Two new point constructors appear: the north and south poles, N and S.';
  } else if (!done) {
    verdict =
      step === 0
        ? 'There are no points to extrude meridians from — the poles are all there is.'
        : `Each point of the equator copy extrudes its meridian: a path constructor merid(a) : N = S, ${Math.round(extrusion * 100)}% of the way down.`;
  } else {
    verdict = [
      'Done. The suspension of the empty type is just the two poles: a two-point type, the zero-sphere.',
      'Done. Two points gave two meridians, and two arcs from N to S joined end to end are exactly a circle.',
      'Done. A whole circle of meridians sweeps out the globe: the suspension of the circle is the sphere.',
      'Done — except that the swept space needs a fourth dimension, so the arcs here are only a shadow. Every point of the sphere now hangs on its own arc from N to S, and the result is the three-sphere. The pattern is the theorem: each suspension raises the sphere dimension by one.',
    ][step];
  }

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="flex flex-wrap gap-2 items-center">
        <span className="text-xs font-medium text-muted-foreground mr-1">Step:</span>
        {STEPS.map((stepInfo, i) => (
          <ToggleButton
            pressed={step === i}
            onPressedChange={() => {
              stopPlaying();
              setStep(i);
              setT(0);
            }}
            size="default"
            key={stepInfo.chip}
            className="font-mono"
          >
            {stepInfo.chip}
          </ToggleButton>
        ))}
        <div className="flex-1" />
        <ActionButton primary size="default" onClick={suspend} disabled={playing}>
          {playing ? 'Suspending…' : 'Suspend'}
        </ActionButton>
        {done && step < STEPS.length - 1 && (
          <ActionButton
            primary
            tone="amber"
            size="default"
            onClick={() => {
              stopPlaying();
              setStep(step + 1);
              setT(0);
            }}
          >
            Use the result as the new A →
          </ActionButton>
        )}
      </div>

      <div
        ref={containerRef}
        className="w-full h-[460px] rounded-lg overflow-hidden border border-border cursor-grab"
      />

      <div className="flex items-center gap-3">
        <span className="text-xs font-medium text-muted-foreground whitespace-nowrap">
          Extrusion
        </span>
        <RangeInput
          min={0}
          max={1}
          step={0.005}
          value={t}
          onChange={(e) => {
            stopPlaying();
            setT(parseFloat(e.target.value));
          }}
          className="flex-1"
          aria-label="Scrub the suspension extrusion"
        />
        <span className="text-xs font-mono text-muted-foreground w-10 text-right">
          {Math.round(t * 100)}%
        </span>
      </div>

      <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted-foreground">
        <span>
          <span className="inline-block w-2.5 h-2.5 rounded-full bg-violet-400 mr-1.5 align-middle" />
          current type A, on the equator plane
        </span>
        <span>
          <span className="inline-block w-2.5 h-2.5 rounded-full bg-amber-400 mr-1.5 align-middle" />
          poles N, S (new point constructors)
        </span>
        <span>
          <span className="inline-block w-2.5 h-2.5 rounded-full bg-cyan-400 mr-1.5 align-middle" />
          meridians merid(a) : N = S (new path constructors)
        </span>
      </div>

      <div className="rounded-md p-4 border bg-primary/10 border-violet-200 dark:border-violet-900">
        <div className="text-sm font-semibold text-module mb-1 font-mono">
          {info.formula}
        </div>
        <p className="text-sm text-foreground/80">{verdict}</p>
      </div>
    </div>
  );
}
