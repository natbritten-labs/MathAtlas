'use client';

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { KISSING_RECORDS } from '@/lib/sphere-packing/constants';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';

// ---------------------------------------------------------------------------
// The Newton–Gregory Lab
// ---------------------------------------------------------------------------
// Twelve unit spheres touch a central unit sphere. Their centres sit at 2·d for
// unit vectors d, so two neighbours avoid each other exactly when the angle
// between their directions is at least 60°. Everything here — the jiggling, the
// contact cage, the doomed thirteenth sphere — is that one inequality.
//
// The central sphere is drawn by a shader that colours every point by whether
// some neighbour's 30° footprint covers it. The uncovered amber region is the
// slack: it is always 19.61% of the surface, and it never once gathers into a
// single patch wide enough to take another sphere.
// ---------------------------------------------------------------------------

type Arrangement = 'cuboctahedral' | 'icosahedral';
type AttemptPhase = 'drop' | 'press' | 'eject' | 'settled';

const PHI = (1 + Math.sqrt(5)) / 2;
const MIN_ANGLE = Math.PI / 3; // 60°: neighbours touch, never overlap
const COS_MIN = Math.cos(MIN_ANGLE);
const CAP_COS = Math.cos(Math.PI / 6); // 30°: the footprint of one neighbour
const CAP_FRACTION = (1 - CAP_COS) / 2; // ≈ 0.066987 of the surface, each
const FREE_FRACTION = 1 - 12 * CAP_FRACTION; // ≈ 0.19615

const DROP_END = 0.9;
const PRESS_END = 1.7;
const EJECT_END = 2.7;

/** The 12 vertices of a cuboctahedron: the FCC / cannonball arrangement. */
function cuboctahedralDirections(): THREE.Vector3[] {
  const raw: [number, number, number][] = [
    [1, 1, 0], [1, -1, 0], [-1, 1, 0], [-1, -1, 0],
    [1, 0, 1], [1, 0, -1], [-1, 0, 1], [-1, 0, -1],
    [0, 1, 1], [0, 1, -1], [0, -1, 1], [0, -1, -1],
  ];
  return raw.map(([x, y, z]) => new THREE.Vector3(x, y, z).normalize());
}

/**
 * The 12 vertices of an icosahedron, listed in the order that pairs each one
 * with its cuboctahedral partner. Stretching the second non-zero coordinate in
 * cyclic order by φ turns one into the other — Fuller's jitterbug, which is
 * why the morph between the two arrangements looks like a twist.
 */
function icosahedralDirections(): THREE.Vector3[] {
  const raw: [number, number, number][] = [
    [1, PHI, 0], [1, -PHI, 0], [-1, PHI, 0], [-1, -PHI, 0],
    [PHI, 0, 1], [PHI, 0, -1], [-PHI, 0, 1], [-PHI, 0, -1],
    [0, 1, PHI], [0, 1, -PHI], [0, -1, PHI], [0, -1, -PHI],
  ];
  return raw.map(([x, y, z]) => new THREE.Vector3(x, y, z).normalize());
}

function directionsFor(arrangement: Arrangement): THREE.Vector3[] {
  return arrangement === 'cuboctahedral'
    ? cuboctahedralDirections()
    : icosahedralDirections();
}

/** Sampling grid for hunting the largest empty cap. */
const HOLE_SAMPLES: THREE.Vector3[] = (() => {
  const n = 1100;
  const golden = Math.PI * (3 - Math.sqrt(5));
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i < n; i++) {
    const z = 1 - (2 * i + 1) / n;
    const r = Math.sqrt(Math.max(0, 1 - z * z));
    const theta = golden * i;
    pts.push(new THREE.Vector3(Math.cos(theta) * r, Math.sin(theta) * r, z));
  }
  return pts;
})();

const tmpAxis = new THREE.Vector3();
const tmpVec = new THREE.Vector3();
const tmpVec2 = new THREE.Vector3();

/**
 * Push any pair closer than 60° apart until it is not. A handful of sweeps per
 * frame is enough: the constraint set is feasible, so this always converges.
 */
function relax(dirs: THREE.Vector3[], sweeps: number): void {
  for (let s = 0; s < sweeps; s++) {
    let violated = false;
    for (let i = 0; i < dirs.length; i++) {
      for (let j = i + 1; j < dirs.length; j++) {
        const c = THREE.MathUtils.clamp(dirs[i].dot(dirs[j]), -1, 1);
        if (c <= COS_MIN + 1e-7) continue;
        violated = true;
        const push = (MIN_ANGLE - Math.acos(c)) * 0.5 + 1e-5;
        tmpAxis.crossVectors(dirs[i], dirs[j]);
        if (tmpAxis.lengthSq() < 1e-12) {
          // Degenerate: the two are (nearly) parallel. Any perpendicular does.
          tmpAxis.set(dirs[i].y, -dirs[i].x, 0);
          if (tmpAxis.lengthSq() < 1e-12) tmpAxis.set(1, 0, 0);
        }
        tmpAxis.normalize();
        dirs[i].applyAxisAngle(tmpAxis, -push).normalize();
        dirs[j].applyAxisAngle(tmpAxis, push).normalize();
      }
    }
    if (!violated) break;
  }
}

/** The tightest squeeze anywhere in the arrangement, in radians. */
function minPairAngle(dirs: THREE.Vector3[]): number {
  // The largest dot product is the smallest angle.
  let maxDot = -1;
  for (let i = 0; i < dirs.length; i++) {
    for (let j = i + 1; j < dirs.length; j++) {
      maxDot = Math.max(maxDot, dirs[i].dot(dirs[j]));
    }
  }
  return Math.acos(THREE.MathUtils.clamp(maxDot, -1, 1));
}

function countContacts(dirs: THREE.Vector3[]): number {
  const threshold = Math.cos(MIN_ANGLE + 0.004); // within ~0.25° of touching
  let n = 0;
  for (let i = 0; i < dirs.length; i++) {
    for (let j = i + 1; j < dirs.length; j++) {
      if (dirs[i].dot(dirs[j]) >= threshold) n++;
    }
  }
  return n;
}

/** Direction furthest from every sphere, and how far that is. */
function largestEmptyCap(
  dirs: THREE.Vector3[],
  out: THREE.Vector3
): number {
  let bestScore = 2;
  let bestIndex = 0;
  for (let s = 0; s < HOLE_SAMPLES.length; s++) {
    const p = HOLE_SAMPLES[s];
    let worst = -1;
    for (let i = 0; i < dirs.length; i++) worst = Math.max(worst, p.dot(dirs[i]));
    if (worst < bestScore) {
      bestScore = worst;
      bestIndex = s;
    }
  }
  out.copy(HOLE_SAMPLES[bestIndex]);
  // Local refinement, so the readout is exact to a hundredth of a degree.
  let radius = 0.12;
  for (let round = 0; round < 5; round++) {
    for (let k = 0; k < 20; k++) {
      tmpVec
        .set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5)
        .multiplyScalar(radius);
      tmpVec2.copy(out).add(tmpVec).normalize();
      let worst = -1;
      for (let i = 0; i < dirs.length; i++) worst = Math.max(worst, tmpVec2.dot(dirs[i]));
      if (worst < bestScore) {
        bestScore = worst;
        out.copy(tmpVec2);
      }
    }
    radius *= 0.5;
  }
  return Math.acos(THREE.MathUtils.clamp(bestScore, -1, 1));
}

const CENTRAL_VERTEX = /* glsl */ `
  varying vec3 vDir;
  varying vec3 vViewNormal;

  void main() {
    vDir = normalize(position);
    vViewNormal = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const CENTRAL_FRAGMENT = /* glsl */ `
  uniform vec3 uDirs[12];
  varying vec3 vDir;
  varying vec3 vViewNormal;

  void main() {
    // How close is this point to the nearest sphere's contact point?
    float best = -1.0;
    for (int i = 0; i < 12; i++) {
      best = max(best, dot(vDir, uDirs[i]));
    }

    float covered = step(0.86602540, best);
    vec3 coveredColor = vec3(0.38, 0.26, 0.72);
    vec3 freeColor    = vec3(0.98, 0.72, 0.22);
    vec3 base = mix(freeColor, coveredColor, covered);

    // A bright seam exactly on the 30° footprint boundary.
    float seam = 1.0 - smoothstep(0.0, 0.014, abs(best - 0.86602540));
    base = mix(base, vec3(1.0, 0.97, 0.85), seam * 0.85);

    float diff = 0.34 + 0.66 * max(dot(vViewNormal, normalize(vec3(0.35, 0.6, 0.9))), 0.0);
    gl_FragColor = vec4(base * diff, 1.0);
  }
`;

interface LabStats {
  minAngle: number;
  hole: number;
  contacts: number;
}

interface AttemptReadout {
  phase: AttemptPhase;
  overlap: number;
  clearance: number;
}

export function NewtonGregoryLab() {
  const containerRef = useRef<HTMLDivElement>(null);
  const animRef = useRef<number>(0);

  const [arrangement, setArrangement] = useState<Arrangement>('cuboctahedral');
  const [jiggle, setJiggle] = useState(true);
  const [stats, setStats] = useState<LabStats>({
    minAngle: 60,
    hole: 45,
    contacts: 24,
  });
  const [attempt, setAttempt] = useState<AttemptReadout | null>(null);

  const arrangementRef = useRef(arrangement);
  const jiggleRef = useRef(jiggle);
  const commandRef = useRef<'scramble' | 'reset' | 'thirteenth' | 'clear' | null>(null);

  useEffect(() => { arrangementRef.current = arrangement; }, [arrangement]);
  useEffect(() => { jiggleRef.current = jiggle; }, [jiggle]);

  const record = KISSING_RECORDS.find((r) => r.dimension === 3);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x050510);

    let width = container.clientWidth || 700;
    let height = container.clientHeight || 460;

    const camera = new THREE.PerspectiveCamera(48, width / height, 0.1, 100);
    camera.position.set(5.6, 3.6, 7.2);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 5;
    controls.maxDistance = 22;
    controls.target.set(0, 0, 0);

    scene.add(new THREE.AmbientLight(0x3b3b6b, 0.9));
    const keyLight = new THREE.DirectionalLight(0xddd6fe, 0.85);
    keyLight.position.set(6, 8, 5);
    scene.add(keyLight);
    const rimLight = new THREE.PointLight(0x22d3ee, 1.1, 40);
    rimLight.position.set(-6, -3, -5);
    scene.add(rimLight);

    // ---- the twelve directions -------------------------------------------
    const dirs = directionsFor(arrangementRef.current);
    const vels: THREE.Vector3[] = dirs.map(() => new THREE.Vector3());
    let activeArrangement = arrangementRef.current;
    let morph: { from: THREE.Vector3[]; to: THREE.Vector3[]; t: number } | null = null;

    // ---- central sphere, painted with the covered/free map ---------------
    const centralGeo = new THREE.SphereGeometry(1, 96, 64);
    const centralMat = new THREE.ShaderMaterial({
      uniforms: { uDirs: { value: dirs } },
      vertexShader: CENTRAL_VERTEX,
      fragmentShader: CENTRAL_FRAGMENT,
    });
    scene.add(new THREE.Mesh(centralGeo, centralMat));

    // ---- the twelve neighbours -------------------------------------------
    const ballGeo = new THREE.SphereGeometry(1, 40, 28);
    const ballMat = new THREE.MeshPhongMaterial({
      color: 0x67e8f9,
      emissive: 0x0e7490,
      emissiveIntensity: 0.5,
      shininess: 60,
      transparent: true,
      opacity: 0.26,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const balls: THREE.Mesh[] = dirs.map(() => {
      const mesh = new THREE.Mesh(ballGeo, ballMat);
      scene.add(mesh);
      return mesh;
    });

    // ---- contact cage: one line per pair that actually touches -----------
    const maxPairs = (12 * 11) / 2;
    const cagePositions = new Float32Array(maxPairs * 6);
    const cageGeo = new THREE.BufferGeometry();
    cageGeo.setAttribute('position', new THREE.BufferAttribute(cagePositions, 3));
    const cageMat = new THREE.LineBasicMaterial({
      color: 0x22d3ee,
      transparent: true,
      opacity: 0.75,
    });
    const cage = new THREE.LineSegments(cageGeo, cageMat);
    cage.frustumCulled = false;
    scene.add(cage);

    // ---- the thirteenth ---------------------------------------------------
    const intruderGeo = new THREE.SphereGeometry(1, 40, 28);
    const intruderMat = new THREE.MeshPhongMaterial({
      color: 0xf87171,
      emissive: 0x7f1d1d,
      emissiveIntensity: 0.8,
      transparent: true,
      opacity: 0.5,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const intruder = new THREE.Mesh(intruderGeo, intruderMat);
    intruder.visible = false;
    scene.add(intruder);

    let attemptState:
      | { time: number; dir: THREE.Vector3; freeDist: number; phase: AttemptPhase }
      | null = null;

    const holeDir = new THREE.Vector3(1, 0, 0);
    let holeAngle = largestEmptyCap(dirs, holeDir);

    const clock = new THREE.Clock();
    let statTimer = 0;
    let holeTimer = 0;

    const syncBalls = () => {
      for (let i = 0; i < dirs.length; i++) {
        balls[i].position.copy(dirs[i]).multiplyScalar(2);
      }
      let seg = 0;
      const threshold = Math.cos(MIN_ANGLE + 0.004);
      for (let i = 0; i < dirs.length; i++) {
        for (let j = i + 1; j < dirs.length; j++) {
          if (dirs[i].dot(dirs[j]) < threshold) continue;
          cagePositions[seg * 6] = dirs[i].x * 2;
          cagePositions[seg * 6 + 1] = dirs[i].y * 2;
          cagePositions[seg * 6 + 2] = dirs[i].z * 2;
          cagePositions[seg * 6 + 3] = dirs[j].x * 2;
          cagePositions[seg * 6 + 4] = dirs[j].y * 2;
          cagePositions[seg * 6 + 5] = dirs[j].z * 2;
          seg++;
        }
      }
      cageGeo.setDrawRange(0, seg * 2);
      cageGeo.attributes.position.needsUpdate = true;
    };
    syncBalls();

    const overlapAt = (pos: THREE.Vector3): number => {
      let worst = 0;
      for (let i = 0; i < dirs.length; i++) {
        tmpVec.copy(dirs[i]).multiplyScalar(2);
        worst = Math.max(worst, 2 - pos.distanceTo(tmpVec));
      }
      return worst;
    };

    const animate = () => {
      animRef.current = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);

      const cmd = commandRef.current;
      commandRef.current = null;

      if (cmd === 'reset') {
        const target = directionsFor(activeArrangement);
        for (let i = 0; i < dirs.length; i++) {
          dirs[i].copy(target[i]);
          vels[i].set(0, 0, 0);
        }
        attemptState = null;
        intruder.visible = false;
        morph = null;
      } else if (cmd === 'scramble') {
        for (let i = 0; i < dirs.length; i++) {
          vels[i].set(
            Math.random() - 0.5,
            Math.random() - 0.5,
            Math.random() - 0.5
          ).multiplyScalar(3.4);
        }
        attemptState = null;
        intruder.visible = false;
      } else if (cmd === 'clear') {
        attemptState = null;
        intruder.visible = false;
      } else if (cmd === 'thirteenth') {
        let maxDot = -1;
        for (let i = 0; i < dirs.length; i++) maxDot = Math.max(maxDot, holeDir.dot(dirs[i]));
        attemptState = {
          time: 0,
          dir: holeDir.clone(),
          freeDist: 4 * Math.max(maxDot, 0.001),
          phase: 'drop',
        };
        intruder.visible = true;
      }

      if (arrangementRef.current !== activeArrangement) {
        activeArrangement = arrangementRef.current;
        morph = {
          from: dirs.map((d) => d.clone()),
          to: directionsFor(activeArrangement),
          t: 0,
        };
        attemptState = null;
        intruder.visible = false;
      }

      if (morph) {
        morph.t = Math.min(1, morph.t + dt / 1.1);
        const e = morph.t * morph.t * (3 - 2 * morph.t);
        for (let i = 0; i < dirs.length; i++) {
          dirs[i].copy(morph.from[i]).lerp(morph.to[i], e).normalize();
          vels[i].set(0, 0, 0);
        }
        relax(dirs, 10);
        if (morph.t >= 1) morph = null;
      } else if (jiggleRef.current && !attemptState) {
        const damping = Math.exp(-2.1 * dt);
        for (let i = 0; i < dirs.length; i++) {
          tmpVec.set(
            Math.random() - 0.5,
            Math.random() - 0.5,
            Math.random() - 0.5
          ).multiplyScalar(6.5 * dt);
          vels[i].add(tmpVec).multiplyScalar(damping);
          // keep motion tangential to the sphere
          vels[i].addScaledVector(dirs[i], -vels[i].dot(dirs[i]));
          dirs[i].addScaledVector(vels[i], dt).normalize();
        }
        relax(dirs, 26);
      } else {
        relax(dirs, 4);
      }

      syncBalls();

      holeTimer += dt;
      if (holeTimer > 0.2) {
        holeTimer = 0;
        holeAngle = largestEmptyCap(dirs, holeDir);
      }

      let readout: AttemptReadout | null = null;
      if (attemptState) {
        attemptState.time += dt;
        const t = attemptState.time;
        let dist: number;
        if (t < DROP_END) {
          const u = t / DROP_END;
          dist = 4.8 + (2 - 4.8) * (u * u * (3 - 2 * u));
          attemptState.phase = 'drop';
        } else if (t < PRESS_END) {
          dist = 2;
          attemptState.phase = 'press';
        } else if (t < EJECT_END) {
          const u = (t - PRESS_END) / (EJECT_END - PRESS_END);
          dist = 2 + (attemptState.freeDist - 2) * (u * u * (3 - 2 * u));
          attemptState.phase = 'eject';
        } else {
          dist = attemptState.freeDist;
          attemptState.phase = 'settled';
        }

        intruder.position.copy(attemptState.dir).multiplyScalar(dist);
        const overlap = overlapAt(intruder.position);
        const hot = Math.min(1, overlap / 0.45);
        intruderMat.color.setRGB(0.97, 0.45 + 0.35 * (1 - hot), 0.3 + 0.25 * (1 - hot));
        intruderMat.emissive.setRGB(0.5 * hot + 0.12, 0.1, 0.1);
        intruderMat.opacity = 0.42 + 0.22 * hot;
        readout = {
          phase: attemptState.phase,
          overlap,
          clearance: attemptState.freeDist - 2,
        };
      }

      statTimer += dt;
      if (statTimer > 0.14) {
        statTimer = 0;
        setStats({
          minAngle: (minPairAngle(dirs) * 180) / Math.PI,
          hole: (holeAngle * 180) / Math.PI,
          contacts: countContacts(dirs),
        });
        setAttempt(readout);
      }

      controls.update();
      renderer.render(scene, camera);
    };

    animRef.current = requestAnimationFrame(animate);

    const resize = () => {
      width = container.clientWidth || width;
      height = container.clientHeight || height;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
    };
    const observer = new ResizeObserver(resize);
    observer.observe(container);
    window.addEventListener('resize', resize);

    return () => {
      cancelAnimationFrame(animRef.current);
      observer.disconnect();
      window.removeEventListener('resize', resize);
      controls.dispose();
      centralGeo.dispose();
      centralMat.dispose();
      ballGeo.dispose();
      ballMat.dispose();
      cageGeo.dispose();
      cageMat.dispose();
      intruderGeo.dispose();
      intruderMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const isIcosahedral = arrangement === 'icosahedral';

  return (
    <div className="rounded-xl border border-border overflow-hidden bg-card">
      <div className="flex items-center justify-between px-4 py-2 border-b border-border bg-muted/50">
        <span className="text-xs sm:text-sm font-mono text-muted-foreground">
          Twelve spheres around one — and room for none more
        </span>
        <span className="px-3 py-0.5 rounded-full text-xs font-bold bg-violet-600 text-violet-50">
          k(3) = {record?.lower ?? 12}
        </span>
      </div>

      <div
        ref={containerRef}
        className="w-full h-[340px] sm:h-[460px] cursor-grab active:cursor-grabbing"
      />

      <div className="p-4 border-t border-border space-y-4">
        <div className="flex flex-wrap gap-2">
          <ToggleButton
            pressed={!isIcosahedral}
            onPressedChange={() => setArrangement('cuboctahedral')}
          >
            Cuboctahedron (FCC)
          </ToggleButton>
          <ToggleButton
            pressed={isIcosahedral}
            onPressedChange={() => setArrangement('icosahedral')}
          >
            Icosahedron
          </ToggleButton>
          <ToggleButton
            pressed={jiggle}
            onPressedChange={() => {
              setJiggle((j) => !j);
              commandRef.current = 'clear';
            }}
            tone="cyan"
          >
            {jiggle ? 'Jiggling' : 'Jiggle'}
          </ToggleButton>
          <ActionButton
            onClick={() => {
              setJiggle(true);
              commandRef.current = 'scramble';
            }}
          >
            Shake hard
          </ActionButton>
          <ActionButton
            primary
            tone="rose"
            onClick={() => {
              setJiggle(false);
              commandRef.current = 'thirteenth';
            }}
          >
            Try to add a 13th
          </ActionButton>
          <ActionButton
            onClick={() => {
              setJiggle(false);
              commandRef.current = 'reset';
            }}
          >
            Reset
          </ActionButton>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
          <div>
            <div className="text-[10px] uppercase tracking-wide text-muted-foreground">
              Closest pair
            </div>
            <div className="font-mono text-lg font-semibold text-cyan-600 dark:text-cyan-400">
              {stats.minAngle.toFixed(2)}°
            </div>
            <div className="text-[10px] text-muted-foreground">60° = touching</div>
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-wide text-muted-foreground">
              Largest empty cap
            </div>
            <div className="font-mono text-lg font-semibold text-amber-600 dark:text-amber-400">
              {stats.hole.toFixed(1)}°
            </div>
            <div className="text-[10px] text-muted-foreground">a 13th needs 60°</div>
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-wide text-muted-foreground">
              Uncovered surface
            </div>
            <div className="font-mono text-lg font-semibold text-amber-600 dark:text-amber-400">
              {(FREE_FRACTION * 100).toFixed(2)}%
            </div>
            <div className="text-[10px] text-muted-foreground">
              one more needs {(CAP_FRACTION * 100).toFixed(2)}%
            </div>
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-wide text-muted-foreground">
              Neighbour contacts
            </div>
            <div className="font-mono text-lg font-semibold text-module">
              {stats.contacts}
            </div>
            <div className="text-[10px] text-muted-foreground">
              pairs touching each other
            </div>
          </div>
        </div>

        {attempt && (
          <div
            className={`rounded-lg px-4 py-3 text-sm border ${
              attempt.overlap > 0.001
                ? 'bg-rose-50 dark:bg-rose-900/20 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300'
                : 'bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-300'
            }`}
          >
            {attempt.overlap > 0.001 ? (
              <>
                <strong>Rejected.</strong> Pressed against the centre, the
                thirteenth sphere pushes {attempt.overlap.toFixed(3)} radii —{' '}
                {(attempt.overlap * 50).toFixed(1)}% of a diameter — into its
                nearest neighbours.
              </>
            ) : (
              <>
                <strong>It floats.</strong> The only place the thirteenth sphere
                fits is {attempt.clearance.toFixed(2)} radii clear of the
                surface. It can join the crowd; it cannot touch.
              </>
            )}
          </div>
        )}

        <p className="text-xs text-muted-foreground">
          <strong className="text-foreground/80">Drag</strong> to
          orbit, <strong className="text-foreground/80">scroll</strong>{' '}
          to zoom. Violet marks the central sphere&apos;s surface hidden beneath a
          neighbour&apos;s 30° footprint; amber is free. Shake as hard as you like —
          the amber sloshes around, but it always adds up to{' '}
          {(FREE_FRACTION * 100).toFixed(2)}% and never once pools into a single
          patch 60° wide.
        </p>
      </div>
    </div>
  );
}
