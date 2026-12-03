'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { vec } from '@/lib/loop-quantum-gravity/geometry';
import { su2FromAxisAngle, rotate } from '@/lib/loop-quantum-gravity/holonomy';
import {
  BARBERO_IMMIRZI,
  GAMMA_SPIN_HALF_COUNT,
  areaCoefficient,
} from '@/lib/loop-quantum-gravity/constants';
import { areaGap, areaInSquareMetres } from '@/lib/loop-quantum-gravity/spectra';
import { ActionButton, RangeInput, ToggleButton } from '@/components/shared/DemoControls';

const HEIGHT = 460;
/** Scene units per coordinate unit. Only affects how large the picture is. */
const DISPLAY = 2.1;

type Mat3 = number[][];

function det3(m: Mat3): number {
  return (
    m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) -
    m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) +
    m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0])
  );
}

/** Inverse of a 3x3 matrix by the adjugate. Used to turn a triad into a co-triad. */
function inverse3(m: Mat3): Mat3 {
  const d = det3(m);
  return [
    [
      m[1][1] * m[2][2] - m[1][2] * m[2][1],
      m[0][2] * m[2][1] - m[0][1] * m[2][2],
      m[0][1] * m[1][2] - m[0][2] * m[1][1],
    ],
    [
      m[1][2] * m[2][0] - m[1][0] * m[2][2],
      m[0][0] * m[2][2] - m[0][2] * m[2][0],
      m[0][2] * m[1][0] - m[0][0] * m[1][2],
    ],
    [
      m[1][0] * m[2][1] - m[1][1] * m[2][0],
      m[0][1] * m[2][0] - m[0][0] * m[2][1],
      m[0][0] * m[1][1] - m[0][1] * m[1][0],
    ],
  ].map((row) => row.map((v) => v / d));
}

/**
 * The triad in the symmetric gauge, before any internal rotation.
 *
 * Rows are the spatial index a, columns the internal index i, so column i is the
 * vector e_i drawn in the picture. Any matrix with positive determinant is a
 * legitimate triad; a symmetric one is the standard way of fixing the internal
 * rotation freedom, since polar decomposition writes every triad as a symmetric
 * matrix times a rotation.
 */
function baseTriad(squeeze: number): Mat3 {
  return [
    [1.15 + 0.55 * squeeze, 0.3, 0.1],
    [0.3, 0.95 - 0.35 * squeeze, 0.0],
    [0.1, 0.0, 0.8 + 0.1 * squeeze],
  ];
}

const INTERNAL_AXES = [vec(1, 0, 0), vec(0, 1, 0), vec(0, 0, 1)];

/**
 * Act on the triad with an internal SU(2) rotation: e^a_i goes to R_ij e^a_j.
 * The spatial index a is untouched, so each row of the matrix is an internal
 * vector and rotates as one.
 */
function rotatedTriad(squeeze: number, axis: number, angle: number): Mat3 {
  const g = su2FromAxisAngle(INTERNAL_AXES[axis], angle);
  return baseTriad(squeeze).map((row) => {
    const r = rotate(g, vec(row[0], row[1], row[2]));
    return [r.x, r.y, r.z];
  });
}

/** q_ab = e^i_a e^i_b, built from the co-triad (the inverse of the triad matrix). */
function metricFromCotriad(w: Mat3): Mat3 {
  const q: Mat3 = [
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
  ];
  for (let a = 0; a < 3; a++) {
    for (let b = 0; b < 3; b++) {
      q[a][b] = w[0][a] * w[0][b] + w[1][a] * w[1][b] + w[2][a] * w[2][b];
    }
  }
  return q;
}

const COORD_LABELS = ['x', 'y', 'z'];
const ARROW_COLORS = [0x34d399, 0x38bdf8, 0xfbbf24];
const ARROW_CLASSES = ['text-emerald-300', 'text-sky-300', 'text-amber-300'];

function MatrixReadout({
  m,
  rowLabels,
  colLabels,
  tone,
}: {
  m: Mat3;
  rowLabels: string[];
  colLabels: string[];
  tone: string;
}) {
  return (
    <table className="text-[10.5px] font-mono border-collapse">
      <thead>
        <tr className="text-gray-600">
          <th className="w-6" />
          {colLabels.map((c) => (
            <th key={c} className="font-normal px-1.5 text-right">
              {c}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {m.map((row, i) => (
          <tr key={rowLabels[i]}>
            <td className="text-gray-600 pr-1">{rowLabels[i]}</td>
            {row.map((v, j) => (
              <td key={colLabels[j]} className={`px-1.5 text-right tabular-nums ${tone}`}>
                {v.toFixed(3)}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/**
 * Ashtekar's change of variables, 1986, and what it does and does not touch.
 *
 * Canonical general relativity in the ADM variables carries the spatial metric
 * q_ab and its conjugate momentum, and its constraints are non-polynomial in
 * those variables. Ashtekar replaced them with a frame: a densitised triad
 * E^a_i, three vector fields carrying an internal SU(2) index, from which the
 * metric is recovered as a product of two triads, together with a connection
 * A^i_a = Gamma^i_a + gamma K^i_a. In those variables general relativity has the
 * phase space of an SU(2) Yang-Mills theory and every constraint is polynomial.
 *
 * There are two prices, and this demonstration is about both of them.
 *
 * The first is a new gauge symmetry. Three vectors carry nine numbers where the
 * metric carries six, and the extra three are an internal rotation that changes
 * every component of E while changing nothing about the geometry. The picture
 * shows this literally: the three arrows are the triad, and the ellipsoid is the
 * set of coordinate displacements of unit physical length, which is the metric
 * drawn as a shape. Rotate internally and the arrow tips slide around a surface
 * that does not move. The Gauss constraint is the statement that this rotation
 * is unphysical, and it is the same constraint that will later force spin
 * network nodes to be invariant tensors.
 *
 * The second is the Barbero-Immirzi parameter gamma. It multiplies the extrinsic
 * curvature in the connection, so changing it changes A everywhere, and it
 * cancels out of every classical prediction: the ellipsoid, the volume element
 * and the area of the patch below are all untouched. It reappears in the quantum
 * theory as an overall factor on the geometric spectra, which is why the area
 * gap in the last panel moves when nothing physical has. That a parameter with
 * no classical consequences fixes the size of the smallest quantum of area is
 * genuinely odd, and it is still argued about.
 */
export function AshtekarVariables({ className = '' }: { className?: string }) {
  const containerRef = useRef<HTMLDivElement>(null);

  const [axis, setAxis] = useState(2);
  const [angle, setAngle] = useState(0.9);
  const [spinning, setSpinning] = useState(false);
  const [gamma, setGamma] = useState(BARBERO_IMMIRZI);
  const [squeeze, setSqueeze] = useState(0);
  const [expansion, setExpansion] = useState(0.45);
  const [showPatch, setShowPatch] = useState(true);

  const axisRef = useRef(axis);
  const angleRef = useRef(angle);
  const spinningRef = useRef(spinning);
  const squeezeRef = useRef(squeeze);
  const patchRef = useRef(showPatch);

  useEffect(() => {
    axisRef.current = axis;
  }, [axis]);
  useEffect(() => {
    angleRef.current = angle;
  }, [angle]);
  useEffect(() => {
    spinningRef.current = spinning;
  }, [spinning]);
  useEffect(() => {
    squeezeRef.current = squeeze;
  }, [squeeze]);
  useEffect(() => {
    patchRef.current = showPatch;
  }, [showPatch]);

  useEffect(() => {
    if (!containerRef.current) return;
    const container = containerRef.current;
    const width = container.clientWidth;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x050510);

    const camera = new THREE.PerspectiveCamera(42, width / HEIGHT, 0.1, 200);
    camera.position.set(4.6, 3.4, 5.4);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, HEIGHT);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.enablePan = false;
    controls.minDistance = 4;
    controls.maxDistance = 18;
    controls.target.set(0, 0, 0);

    scene.add(new THREE.AmbientLight(0xffffff, 0.6));
    const key = new THREE.DirectionalLight(0xffffff, 0.75);
    key.position.set(3, 5, 4);
    scene.add(key);
    const fill = new THREE.DirectionalLight(0x34d399, 0.45);
    fill.position.set(-4, -1, -3);
    scene.add(fill);

    // The coordinate axes. These are labels, not geometry: nothing about them
    // says how long anything is.
    const axisLength = 2.9;
    const axisPoints: number[] = [];
    for (let a = 0; a < 3; a++) {
      const end = [0, 0, 0];
      end[a] = axisLength;
      axisPoints.push(0, 0, 0, end[0], end[1], end[2]);
      const back = [0, 0, 0];
      back[a] = -axisLength;
      axisPoints.push(0, 0, 0, back[0], back[1], back[2]);
    }
    const axesGeometry = new THREE.BufferGeometry();
    axesGeometry.setAttribute('position', new THREE.Float32BufferAttribute(axisPoints, 3));
    const axes = new THREE.LineSegments(
      axesGeometry,
      new THREE.LineBasicMaterial({ color: 0x64748b, transparent: true, opacity: 0.4 })
    );
    scene.add(axes);

    // The metric, drawn as a shape: the coordinate displacements v with
    // v^a q_ab v^b = 1. It is the image of the unit sphere under the triad
    // matrix, so an internal rotation leaves it exactly where it is.
    const ellipsoid = new THREE.Mesh(
      new THREE.SphereGeometry(1, 48, 32),
      new THREE.MeshPhongMaterial({
        color: 0x10b981,
        emissive: 0x064e3b,
        emissiveIntensity: 0.5,
        shininess: 40,
        transparent: true,
        opacity: 0.2,
        side: THREE.DoubleSide,
      })
    );
    ellipsoid.matrixAutoUpdate = false;
    scene.add(ellipsoid);

    const ellipsoidWire = new THREE.LineSegments(
      new THREE.WireframeGeometry(new THREE.SphereGeometry(1, 18, 12)),
      new THREE.LineBasicMaterial({ color: 0x6ee7b7, transparent: true, opacity: 0.22 })
    );
    ellipsoidWire.matrixAutoUpdate = false;
    scene.add(ellipsoidWire);

    // The unit coordinate square in the xy plane, whose physical area the triad
    // measures as a flux. Its position never changes; its area does.
    const patch = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({
        color: 0xfbbf24,
        transparent: true,
        opacity: 0.16,
        side: THREE.DoubleSide,
      })
    );
    patch.scale.setScalar(DISPLAY);
    scene.add(patch);
    const patchEdge = new THREE.LineSegments(
      new THREE.WireframeGeometry(new THREE.PlaneGeometry(1, 1)),
      new THREE.LineBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.5 })
    );
    patchEdge.scale.setScalar(DISPLAY);
    scene.add(patchEdge);

    const arrows = ARROW_COLORS.map((color) => {
      const arrow = new THREE.ArrowHelper(
        new THREE.Vector3(1, 0, 0),
        new THREE.Vector3(0, 0, 0),
        1,
        color,
        0.26,
        0.14
      );
      scene.add(arrow);
      return arrow;
    });

    const scratch = new THREE.Vector3();
    const matrix = new THREE.Matrix4();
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

      if (spinningRef.current) {
        angleRef.current = (angleRef.current + 0.012) % (Math.PI * 2);
        lastReport += 1;
        if (lastReport > 4) {
          lastReport = 0;
          setAngle(angleRef.current);
        }
      }

      const t = rotatedTriad(squeezeRef.current, axisRef.current, angleRef.current);

      matrix.set(
        t[0][0] * DISPLAY, t[0][1] * DISPLAY, t[0][2] * DISPLAY, 0,
        t[1][0] * DISPLAY, t[1][1] * DISPLAY, t[1][2] * DISPLAY, 0,
        t[2][0] * DISPLAY, t[2][1] * DISPLAY, t[2][2] * DISPLAY, 0,
        0, 0, 0, 1
      );
      ellipsoid.matrix.copy(matrix);
      ellipsoidWire.matrix.copy(matrix);

      for (let i = 0; i < 3; i++) {
        scratch.set(t[0][i], t[1][i], t[2][i]).multiplyScalar(DISPLAY);
        const length = scratch.length();
        arrows[i].setDirection(scratch.normalize());
        arrows[i].setLength(length, Math.min(0.3, length * 0.24), 0.15);
      }

      patch.visible = patchRef.current;
      patchEdge.visible = patchRef.current;

      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(state.animationId);
      scene.traverse((object) => {
        const withGeometry = object as Partial<THREE.Mesh>;
        withGeometry.geometry?.dispose();
        const material = withGeometry.material;
        if (Array.isArray(material)) material.forEach((m) => m.dispose());
        else material?.dispose();
      });
      arrows.forEach((arrow) => arrow.dispose());
      controls.dispose();
      renderer.dispose();
      container.removeChild(renderer.domElement);
    };
  }, []);

  const readouts = useMemo(() => {
    const t = rotatedTriad(squeeze, axis, angle);
    const w = inverse3(t);
    const q = metricFromCotriad(w);
    const detT = det3(t);
    // det q = (det e^a_i)^-2, and the volume element is its square root.
    const volumeElement = 1 / Math.abs(detT);
    // E^a_i = sqrt(det q) e^a_i.
    const densitised = t.map((row) => row.map((v) => v * volumeElement));
    // Gamma vanishes for a triad that is constant across the slice, and a
    // constant internal rotation leaves it vanishing, so here A = gamma K
    // exactly. K^i_a = k e^i_a is the isotropically expanding case.
    const connection = w.map((row) => row.map((v) => gamma * expansion * v));

    const lengths = [0, 1, 2].map((a) => Math.sqrt(q[a][a]));
    const angleXY = (Math.acos(q[0][1] / (lengths[0] * lengths[1])) * 180) / Math.PI;
    const areaFromMetric = Math.sqrt(q[0][0] * q[1][1] - q[0][1] * q[0][1]);
    // The same area as a flux of the densitised triad through the patch:
    // sqrt(E^z_i E^z_i), which is the classical seed of the area operator.
    const areaFromFlux = Math.hypot(densitised[2][0], densitised[2][1], densitised[2][2]);

    const unrotated = metricFromCotriad(inverse3(rotatedTriad(squeeze, axis, 0)));
    let gaugeDefect = 0;
    for (let a = 0; a < 3; a++) {
      for (let b = 0; b < 3; b++) {
        gaugeDefect = Math.max(gaugeDefect, Math.abs(q[a][b] - unrotated[a][b]));
      }
    }

    const g = su2FromAxisAngle(INTERNAL_AXES[axis], angle);

    return {
      densitised,
      connection,
      q,
      volumeElement,
      lengths,
      angleXY,
      areaFromMetric,
      areaFromFlux,
      gaugeDefect,
      quaternion: g,
      connectionNorm: Math.sqrt(
        connection.reduce((s, row) => s + row.reduce((r, v) => r + v * v, 0), 0)
      ),
    };
  }, [squeeze, axis, angle, gamma, expansion]);

  const gap = areaGap(gamma);

  return (
    <div className={`bg-gray-900 rounded-xl p-4 border border-gray-800 ${className}`}>
      <div ref={containerRef} className="w-full rounded-md overflow-hidden" />

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] font-mono">
        {[0, 1, 2].map((i) => (
          <span key={i} className={ARROW_CLASSES[i]}>
            e<sub>{i + 1}</sub>
          </span>
        ))}
        <span className="text-emerald-400/70">ellipsoid: unit physical length</span>
        <span className="text-amber-300/80">patch: the unit coordinate square</span>
        <span className="ml-auto text-gray-600">drag to orbit</span>
      </div>

      {/* Gauge controls: these move the variables and nothing else. */}
      <div className="mt-4 rounded-lg border border-emerald-900/60 bg-emerald-950/20 p-3">
        <div className="text-[10px] uppercase tracking-wide text-emerald-400/80 mb-2">
          moves the variables, not the world
        </div>

        <div className="flex flex-wrap items-center gap-2 mb-2">
          <span className="text-[11px] font-mono text-gray-400 w-28">rotation axis</span>
          {[0, 1, 2].map((i) => (
            <ToggleButton pressed={axis === i} onPressedChange={() => setAxis(i)} key={i}>
              internal {i + 1}
            </ToggleButton>
          ))}
          <ActionButton onClick={() => setSpinning((s) => !s)}>
            {spinning ? 'stop' : 'spin the frame'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              setSpinning(false);
              setAngle(0);
              angleRef.current = 0;
            }}
            className="ml-auto"
          >
            back to the symmetric gauge
          </ActionButton>
        </div>

        <label className="flex items-center gap-3 text-xs text-gray-300">
          <span className="font-mono whitespace-nowrap w-28">SU(2) angle</span>
          <RangeInput
            min={0}
            max={Math.PI * 2}
            step={0.005}
            value={angle}
            onChange={(e) => {
              setSpinning(false);
              const v = parseFloat(e.target.value);
              angleRef.current = v;
              setAngle(v);
            }}
            className="flex-1"
          />
          <span className="font-mono w-20 text-right">
            {((angle * 180) / Math.PI).toFixed(0)}&deg;
          </span>
        </label>

        <label className="flex items-center gap-3 text-xs text-gray-300 mt-1.5">
          <span className="font-mono whitespace-nowrap w-28">gamma</span>
          <RangeInput
            min={0.05}
            max={1}
            step={0.001}
            value={gamma}
            onChange={(e) => setGamma(parseFloat(e.target.value))}
            className="flex-1"
          />
          <span className="font-mono w-20 text-right">{gamma.toFixed(4)}</span>
        </label>
        <div className="flex flex-wrap gap-2 mt-1.5">
          <ActionButton onClick={() => setGamma(BARBERO_IMMIRZI)}>
            gamma from the full horizon count ({BARBERO_IMMIRZI})
          </ActionButton>
          <ActionButton onClick={() => setGamma(GAMMA_SPIN_HALF_COUNT)}>
            ln2/(pi sqrt3) = {GAMMA_SPIN_HALF_COUNT.toFixed(4)}
          </ActionButton>
        </div>
      </div>

      {/* Physical controls: these change the phase-space point. */}
      <div className="mt-3 rounded-lg border border-gray-800 bg-gray-950/60 p-3">
        <div className="text-[10px] uppercase tracking-wide text-gray-500 mb-2">
          moves the world
        </div>
        <label className="flex items-center gap-3 text-xs text-gray-300">
          <span className="font-mono whitespace-nowrap w-28">squeeze the geometry</span>
          <RangeInput
            min={-0.5}
            max={1}
            step={0.005}
            value={squeeze}
            onChange={(e) => setSqueeze(parseFloat(e.target.value))}
            className="flex-1"
          />
          <span className="font-mono w-20 text-right">{squeeze.toFixed(2)}</span>
        </label>
        <label className="flex items-center gap-3 text-xs text-gray-300 mt-1.5">
          <span className="font-mono whitespace-nowrap w-28">expansion rate k</span>
          <RangeInput
            min={0}
            max={1}
            step={0.005}
            value={expansion}
            onChange={(e) => setExpansion(parseFloat(e.target.value))}
            className="flex-1"
          />
          <span className="font-mono w-20 text-right">{expansion.toFixed(2)}</span>
        </label>
        <ToggleButton
          pressed={showPatch}
          onPressedChange={() => setShowPatch((s) => !s)}
          tone="amber"
          className="mt-2"
        >
          the coordinate patch
        </ToggleButton>
      </div>

      <div className="mt-3 grid grid-cols-1 lg:grid-cols-2 gap-3">
        <div className="rounded-lg border border-gray-800 bg-gray-950/60 p-3">
          <div className="text-[10px] uppercase tracking-wide text-gray-500 mb-2">
            the variables
          </div>
          <div className="flex flex-wrap gap-6">
            <div>
              <div className="text-[10.5px] font-mono text-gray-500 mb-1">
                E<sup>a</sup><sub>i</sub>
              </div>
              <MatrixReadout
                m={readouts.densitised}
                rowLabels={COORD_LABELS}
                colLabels={['1', '2', '3']}
                tone="text-sky-300"
              />
            </div>
            <div>
              <div className="text-[10.5px] font-mono text-gray-500 mb-1">
                A<sup>i</sup><sub>a</sub> = &Gamma; + &gamma;K
              </div>
              <MatrixReadout
                m={readouts.connection}
                rowLabels={['1', '2', '3']}
                colLabels={COORD_LABELS}
                tone="text-sky-300"
              />
            </div>
          </div>
          <div className="mt-2 space-y-1 text-[11px] font-mono">
            <div className="flex justify-between gap-2">
              <span className="text-gray-500">holonomy generator (w, x, y, z)</span>
              <span className="text-sky-300">
                ({readouts.quaternion.map((v) => v.toFixed(2)).join(', ')})
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-gray-500">|A|</span>
              <span className="text-sky-300">{readouts.connectionNorm.toFixed(4)}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-gray-500">bracket coefficient 8&pi;&gamma; (G = 1)</span>
              <span className="text-sky-300">{areaCoefficient(gamma).toFixed(4)}</span>
            </div>
          </div>
        </div>

        <div className="rounded-lg border border-emerald-900/70 bg-emerald-950/20 p-3">
          <div className="text-[10px] uppercase tracking-wide text-gray-500 mb-2">
            the geometry
          </div>
          <div className="flex flex-wrap gap-6">
            <div>
              <div className="text-[10.5px] font-mono text-gray-500 mb-1">
                q<sub>ab</sub> = e<sup>i</sup><sub>a</sub> e<sup>i</sup><sub>b</sub>
              </div>
              <MatrixReadout
                m={readouts.q}
                rowLabels={COORD_LABELS}
                colLabels={COORD_LABELS}
                tone="text-emerald-300"
              />
            </div>
            <div className="space-y-1 text-[11px] font-mono">
              <div className="flex justify-between gap-3">
                <span className="text-gray-500">volume element</span>
                <span className="text-emerald-300">{readouts.volumeElement.toFixed(4)}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-gray-500">angle(x, y)</span>
                <span className="text-emerald-300">{readouts.angleXY.toFixed(2)}&deg;</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-gray-500">length of a unit x step</span>
                <span className="text-emerald-300">{readouts.lengths[0].toFixed(4)}</span>
              </div>
            </div>
          </div>
          <div className="mt-2 space-y-1 text-[11px] font-mono">
            <div className="flex justify-between gap-2">
              <span className="text-gray-500">patch area from q<sub>ab</sub></span>
              <span className="text-emerald-300">{readouts.areaFromMetric.toFixed(6)}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-gray-500">
                patch area as the flux &radic;(E<sup>z</sup><sub>i</sub>E<sup>z</sup><sub>i</sub>)
              </span>
              <span className="text-emerald-300">{readouts.areaFromFlux.toFixed(6)}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-gray-500">largest change in q since the gauge rotation</span>
              <span className="text-emerald-300">
                {readouts.gaugeDefect < 1e-12
                  ? '0'
                  : readouts.gaugeDefect.toExponential(1)}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-3 rounded-lg border border-amber-900/60 bg-amber-950/20 p-3">
        <div className="text-[10px] uppercase tracking-wide text-amber-400/80 mb-2">
          and yet the quantum theory notices gamma
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-[11px] font-mono">
          <div>
            <div className="text-gray-500">smallest area quantum</div>
            <div className="text-amber-200">
              8&pi;&gamma;&radic;3/2 = {gap.toFixed(4)} Planck areas
            </div>
          </div>
          <div>
            <div className="text-gray-500">in square metres</div>
            <div className="text-amber-200">
              {areaInSquareMetres(gap).toExponential(3)} m&sup2;
            </div>
          </div>
          <div>
            <div className="text-gray-500">relative to the standard value</div>
            <div className="text-amber-200">
              &times;{(gamma / BARBERO_IMMIRZI).toFixed(3)}
            </div>
          </div>
        </div>
      </div>

      <p className="mt-3 text-xs text-gray-500 leading-relaxed">
        Spin the frame and watch which numbers move. Every component of E and of A changes,
        because the internal rotation is a genuine transformation of the variables, and yet the
        ellipsoid does not shift by a pixel and the last digit of the metric, the volume element
        and the patch area stay put. That redundancy is what the Gauss constraint removes: nine
        numbers in the triad, six in the metric, three rotations in between. The gamma slider is
        the stranger case. It rescales the connection while leaving every classical quantity
        alone, which is why gamma cannot be measured by any classical experiment, and then it
        multiplies the area gap in the bottom panel, which is the one number in this
        demonstration that quantum geometry would let you observe.
      </p>
    </div>
  );
}
