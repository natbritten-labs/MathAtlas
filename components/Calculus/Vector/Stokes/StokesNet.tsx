'use client';

import React, { useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
  ToggleButton,
} from '@/components/shared/DemoControls';
import { FunctionInput } from '../../shared/FunctionInput';
import { useAnimationFrame } from '../../shared/plot';
import { axesGroup, useThreeScene } from '../../shared/three';
import {
  type CompiledField3,
  type NetShape,
  type V3,
  compileField3,
  netSurface,
  rimCirculation,
  surfaceFlux,
  surfaceNormal,
} from '@/lib/calculus/flux';
import { dotMesh, fmt } from '../sceneKit';
import { dynamicTube, setTube } from '../landscape';
import { FieldArrows, SurfaceGrid, typicalMagnitude } from './spaceKit';

/**
 * Stokes’ theorem with a butterfly net. The rim, the unit circle in the
 * xy-plane, is fixed; the net hanging from it can be anything — a flat disk,
 * a hemisphere, a deep sock that swings sideways and ripples. The surface is
 * coloured by curl F · n, and its flux ∬ (curl F) · n dS is integrated
 * numerically as the reader reshapes it: it never changes, because it
 * always equals the circulation ∮ F · dr round the rim. Beads run round the
 * rim in the direction that matches the normals by the right-hand rule.
 */

const HEIGHT = 460;
const NU = 30;
const NV = 64;
const RIM_PTS = 97;
const BEADS = 10;
const CURL_U = 3;
const CURL_V = 12;

interface FieldChoice {
  id: string;
  label: string;
  P: string;
  Q: string;
  R: string;
  blurb: string;
}

const FIELDS: FieldChoice[] = [
  { id: 'swirl', label: 'Swirl', P: '-y', Q: 'x', R: '0', blurb: 'Swirl about the z-axis: curl F = (0, 0, 2) everywhere, and the rim’s circulation is 2 × π × 1² = 2π.' },
  {
    id: 'swirl-up',
    label: 'Swirl + uniform',
    P: '-y + 0.6',
    Q: 'x',
    R: '1',
    blurb: 'The same swirl with a steady wind added. A uniform field has no curl and no circulation round a closed loop, so nothing changes: still 2π.',
  },
  {
    id: 'twisted',
    label: 'Twisted',
    P: 'z - y',
    Q: 'x - z^2',
    R: 'x y',
    blurb: 'A field whose curl (x + 2z, 1 − y, 2) points in different directions at different places. Up in the net, curl F · n changes sign from patch to patch.',
  },
  {
    id: 'tilted',
    label: 'Tilted swirl',
    P: 'z - y',
    Q: 'x',
    R: '-x',
    blurb: 'A swirl about a tilted axis: curl F = (0, 2, 2), constant. Only its upward part, 2, threads the rim, so the circulation is again 2π.',
  },
];

export function StokesNet() {
  const [fieldId, setFieldId] = useState('twisted');
  const [src, setSrc] = useState<[string, string, string]>([FIELDS[2].P, FIELDS[2].Q, FIELDS[2].R]);
  const [shape, setShape] = useState<NetShape>({ bulge: 0.75, wobble: 0.4, tilt: 0.4 });
  const [morph, setMorph] = useState(false);
  const [curlArrows, setCurlArrows] = useState(true);
  const [fieldArrows, setFieldArrows] = useState(false);
  const morphT = useRef(0);

  const field = useMemo<CompiledField3 | null>(() => {
    try {
      return compileField3(...src);
    } catch {
      return null;
    }
  }, [src]);
  const surface = useMemo(() => netSurface(shape), [shape]);
  const flux = useMemo(() => (field ? surfaceFlux(field.curl, surface, { nu: 12, nv: 24, order: 4 }) : NaN), [field, surface]);
  const flatFlux = useMemo(() => (field ? surfaceFlux(field.curl, netSurface({ bulge: 0, wobble: 0, tilt: 0 }), { nu: 12, nv: 24, order: 4 }) : NaN), [field]);
  const circ = useMemo(() => (field ? rimCirculation(field.F) : NaN), [field]);
  const area = useMemo(() => {
    const n: V3 = [0, 0, 0];
    const N = 40;
    let s = 0;
    for (let i = 0; i < N; i++)
      for (let j = 0; j < 2 * N; j++) {
        surfaceNormal(surface, (i + 0.5) / N, (j + 0.5) / (2 * N), n);
        s += Math.hypot(n[0], n[1], n[2]);
      }
    return s / (2 * N * N);
  }, [surface]);

  useAnimationFrame((dt) => {
    morphT.current += dt;
    const t = morphT.current;
    setShape({
      bulge: 0.5 + 0.5 * Math.sin(0.55 * t - Math.PI / 2),
      wobble: 0.5 + 0.5 * Math.sin(0.9 * t),
      tilt: Math.sin(0.4 * t),
    });
  }, morph);

  const stateRef = useRef({ field, surface, curlArrows, fieldArrows });
  stateRef.current = { field, surface, curlArrows, fieldArrows };

  const containerRef = useThreeScene({ height: HEIGHT, cameraPosition: [4.2, -4.8, 3.2], target: [0, 0, 0.8], maxDistance: 20 }, ({ scene }) => {
    scene.add(axesGroup({ size: 2, grid: true, gridStep: 0.5 }));
    const grid = new SurfaceGrid(NU, NV);
    scene.add(grid.mesh);
    const wire = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.12 }));
    // net mesh lines along u and v, sharing the surface grid’s positions
    wire.geometry.setAttribute('position', grid.mesh.geometry.getAttribute('position'));
    const lines: number[] = [];
    for (let j = 0; j <= NV; j += 4) for (let i = 0; i < NU; i++) lines.push(j * (NU + 1) + i, j * (NU + 1) + i + 1);
    for (let i = 3; i <= NU; i += 3) for (let j = 0; j < NV; j++) lines.push(j * (NU + 1) + i, (j + 1) * (NU + 1) + i);
    wire.geometry.setIndex(lines);
    wire.frustumCulled = false;
    scene.add(wire);

    // the rim, with beads running counterclockwise (seen from above)
    const rim = dynamicTube(RIM_PTS, 0xfbbf24, 0.03, 8);
    const rimPts: [number, number, number][] = [];
    for (let i = 0; i < RIM_PTS; i++) {
      const a = (2 * Math.PI * i) / (RIM_PTS - 1);
      rimPts.push([Math.cos(a), Math.sin(a), 0]);
    }
    setTube(rim, rimPts);
    scene.add(rim);
    const beads = Array.from({ length: BEADS }, () => dotMesh('#fde68a', 0.05));
    beads.forEach((b) => scene.add(b));

    const curlField = new FieldArrows([0, 1], [0, 1], [0, 1], [CURL_U * CURL_V, 1, 1], { radius: 0.035, opacity: 0.95 });
    scene.add(curlField.mesh);
    const space = new FieldArrows([-2, 2], [-2, 2], [-0.8, 3], [6, 6, 5], { radius: 0.03, opacity: 0.55 });
    scene.add(space.mesh);

    let lastField: CompiledField3 | null = null;
    let lastSurface: unknown = null;
    let typical = 1;
    let curlTypical = 1;
    const f: V3 = [0, 0, 0];
    const p: V3 = [0, 0, 0];
    const n: V3 = [0, 0, 0];

    return (time) => {
      const st = stateRef.current;
      beads.forEach((b, k) => {
        const a = 0.6 * time + (2 * Math.PI * k) / BEADS;
        b.position.set(Math.cos(a), Math.sin(a), 0);
      });
      space.mesh.visible = st.fieldArrows;
      curlField.mesh.visible = st.curlArrows;
      if (!st.field) return;
      if (st.field !== lastField) {
        lastField = st.field;
        typical = typicalMagnitude(st.field.F, space.points);
        space.update(st.field.F, typical, { maxLength: 0.4 });
        curlTypical = typicalMagnitude(st.field.curl, space.points);
        lastSurface = null;
      }
      if (st.surface !== lastSurface) {
        lastSurface = st.surface;
        const curl = st.field.curl;
        grid.write(st.surface, (q, nn) => {
          curl(q[0], q[1], q[2], f);
          return f[0] * nn[0] + f[1] * nn[1] + f[2] * nn[2];
        }, curlTypical);
        wire.geometry.getAttribute('position').needsUpdate = true;
        wire.geometry.computeBoundingSphere();
        // curl arrows planted on the net
        let k = 0;
        for (let i = 0; i < CURL_U; i++)
          for (let j = 0; j < CURL_V; j++) {
            const u = (i + 0.45) / CURL_U;
            const v = (j + 0.5 * (i % 2)) / CURL_V;
            st.surface(u, v, p);
            // place the arrow’s base just off the surface on the normal side
            surfaceNormal(st.surface, u, v, n);
            const len = Math.hypot(n[0], n[1], n[2]) || 1;
            curlField.points[k++] = [p[0] + (0.02 * n[0]) / len, p[1] + (0.02 * n[1]) / len, p[2] + (0.02 * n[2]) / len];
          }
        curlField.update(st.field.curl, curlTypical, { maxLength: 0.45, minLength: 0.1 });
      }
    };
  });

  const choose = (id: string) => {
    const c = FIELDS.find((q) => q.id === id)!;
    setFieldId(id);
    setSrc([c.P, c.Q, c.R]);
  };
  const choice = FIELDS.find((f) => f.id === fieldId);
  const setPart = (k: number, s: string) => {
    setFieldId('custom');
    setSrc((cur) => cur.map((v, i) => (i === k ? s : v)) as [string, string, string]);
  };
  const agree = Math.abs(flux - circ) < 1e-3 * Math.max(1, Math.abs(circ));

  return (
    <DemoFrame>
      <div
        ref={containerRef}
        className="w-full touch-none"
        style={{ height: HEIGHT }}
        role="img"
        aria-label="A butterfly net hanging from a fixed circular rim, coloured by the component of the curl through it, with curl arrows on the net and beads circling the rim. Drag to orbit."
      />
      <DemoControls>
        <OptionGroup
          aria-label="Field"
          value={fieldId}
          options={[...FIELDS.map((f) => ({ value: f.id, label: f.label })), { value: 'custom', label: 'Your own' }]}
          onValueChange={(id) => (id === 'custom' ? setFieldId('custom') : choose(id))}
        />
        {fieldId === 'custom' && (
          <div className="grid gap-3 sm:grid-cols-3">
            <FunctionInput label="P =" value={src[0]} vars={['x', 'y', 'z']} onChange={(s) => setPart(0, s)} />
            <FunctionInput label="Q =" value={src[1]} vars={['x', 'y', 'z']} onChange={(s) => setPart(1, s)} />
            <FunctionInput label="R =" value={src[2]} vars={['x', 'y', 'z']} onChange={(s) => setPart(2, s)} />
          </div>
        )}
        {field && (
          <div className="space-y-1 rounded-lg border bg-muted/30 p-3 font-mono text-xs break-words">
            <div>
              F = ({src[0]}, {src[1]}, {src[2]})
            </div>
            <div>
              curl F = (R<sub>y</sub> − Q<sub>z</sub>, P<sub>z</sub> − R<sub>x</sub>, Q<sub>x</sub> − P<sub>y</sub>) ={' '}
              <span className="text-pink-400">
                ({field.curlText[0]}, {field.curlText[1]}, {field.curlText[2]})
              </span>
            </div>
          </div>
        )}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fmt(flux, 4)} label="∬ (curl F) · n dS through this net" tone="purple" />
          <DemoStat value={fmt(circ, 4)} label="∮ F · dr round the rim" tone="amber" />
          <DemoStat value={fmt(flatFlux, 4)} label="through the flat disk, for comparison" tone="cyan" />
          <DemoStat value={fmt(area, 3)} label="area of this net (the flat disk: π)" tone="emerald" />
        </div>
        <DemoCallout>
          {fieldId !== 'custom' && choice ? choice.blurb : 'Your own field: the curl is differentiated symbolically, the rest is numerical.'}{' '}
          {agree
            ? `The net’s area is ${fmt(area, 2)}, ${area > Math.PI + 0.05 ? `${fmt(area / Math.PI, 1)} times the flat disk’s` : 'the same as the flat disk'}, yet the flux of the curl through it is ${fmt(flux, 4)}, the rim’s circulation. Any surface with this rim would give the same.`
            : `The flux and the circulation differ by ${fmt(flux - circ, 4)}; this field must be singular somewhere near the net, where the theorem’s hypotheses fail or the numerical integral cannot follow it.`}
        </DemoCallout>
        <div className="grid gap-3 sm:grid-cols-3">
          <LabeledSlider
            label="Bulge"
            value={shape.bulge}
            displayValue={shape.bulge < 0.02 ? 'flat' : Math.abs(shape.bulge - 0.5) < 0.02 ? 'hemisphere' : fmt(shape.bulge, 2)}
            min={0}
            max={1}
            step={0.01}
            onValueChange={(v) => {
              setMorph(false);
              setShape((s) => ({ ...s, bulge: v }));
            }}
          />
          <LabeledSlider
            label="Ripples"
            value={shape.wobble}
            displayValue={fmt(shape.wobble, 2)}
            min={0}
            max={1}
            step={0.01}
            onValueChange={(v) => {
              setMorph(false);
              setShape((s) => ({ ...s, wobble: v }));
            }}
          />
          <LabeledSlider
            label="Swing"
            value={shape.tilt}
            displayValue={fmt(shape.tilt, 2)}
            min={-1}
            max={1}
            step={0.01}
            onValueChange={(v) => {
              setMorph(false);
              setShape((s) => ({ ...s, tilt: v }));
            }}
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setMorph((m) => !m)}>
            {morph ? 'Stop morphing' : 'Morph the net'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              setMorph(false);
              setShape({ bulge: 0, wobble: 0, tilt: 0 });
            }}
          >
            Flatten
          </ActionButton>
          <ToggleButton pressed={curlArrows} onPressedChange={setCurlArrows}>
            Curl arrows on the net
          </ToggleButton>
          <ToggleButton pressed={fieldArrows} onPressedChange={setFieldArrows}>
            Field arrows
          </ToggleButton>
        </div>
        <DemoNote>
          Colour: sky where curl F crosses the net along its normal, rose where it crosses against it. The normal and
          the rim’s direction are matched by the right-hand rule: curl your fingers the way the beads run and your
          thumb points along the normal, up for the flat disk. The flux is integrated over the net’s parametrisation
          with 48 × 96 Gauss–Legendre nodes, the circulation round the rim with 192; the two are computed
          independently and agree to many digits for smooth fields. Drag to orbit.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
