'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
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
import { clearGroup, textSprite, useThreeScene } from '@/components/Calculus/shared/three';
import { formatPoly, type PolyP } from '@/lib/schemes/poly-mod-p';
import { factorZ, parseIntPoly, type IntPoly } from '@/lib/schemes/int-poly';
import {
  closedLabel,
  fibreIntersection,
  fibreLayout,
  genericHeight,
  inClosure,
  inD,
  pointLabel,
  samePoly,
  separatingAttempt,
  type LaidOutPoint,
  type SpecPoint,
} from '@/lib/schemes/spec-zx';
import { MathText } from '@/components/shared/MathText';

/**
 * Mumford's treasure map: Spec Z[x] drawn as a surface over Spec Z.
 *
 * Each prime p gets a vertical fibre, a copy of Spec F_p[x], whose closed
 * points are the monic irreducible polynomials mod p. Degree-one points x = a
 * sit on the line at height a; points of degree 2 and 3 are pushed back in
 * depth, at the height of the average of their roots. A horizontal curve V(f)
 * runs through the points where f mod p vanishes: deg f strands that merge
 * where f mod p has a repeated or higher-degree factor. The generic fibre
 * Spec Q[x] stands at the right, and the generic point (0) hangs over
 * everything as a haze, because its closure is the whole space.
 */

const HEIGHT = 460;
const ALL_PRIMES = [2, 3, 5, 7, 11, 13, 17, 19];
const S = 0.27; // world units per residue
const FIBRE_TOP = 3.1;
const FIBRE_BOTTOM = -3.0;
const BASE_Z = -3.65;
const GAP = 1.3;
const DEPTH = 0.85;
const SIB = 0.17;

const DEGREE_COLOR = ['#fda4af', '#fbbf24', '#a78bfa'];
const CURVE_COLORS = ['#22d3ee', '#34d399', '#f472b6'];
const OPEN_F = '#22d3ee';
const OPEN_G = '#fbbf24';
const OPEN_BOTH = '#34d399';

interface Preset {
  label: string;
  source: string;
  note: string;
}

const PRESETS: Preset[] = [
  { label: 'x', source: 'x', note: 'The line x = 0: one point on every fibre, all at height 0.' },
  { label: 'x − 1', source: 'x - 1', note: 'x = 1 is just as straight. The curves x and x − 1 never meet, because 1 is never 0 mod p.' },
  { label: '2x − 1', source: '2x - 1', note: 'x = ½ makes sense mod every odd p, but mod 2 the equation 2x − 1 = 0 has no solution: the curve escapes to x = ∞ over 2.' },
  { label: 'x² + 1', source: 'x^2 + 1', note: 'Two points when p ≡ 1 mod 4 (±i exist in F_p), one degree-2 point when p ≡ 3 mod 4, and a single double point over 2, where x² + 1 = (x + 1)².' },
  { label: 'x² − 2', source: 'x^2 - 2', note: 'Splits when 2 is a square mod p, which happens exactly for p ≡ ±1 mod 8. Ramified at 2.' },
  { label: 'x² + x + 1', source: 'x^2 + x + 1', note: 'The cube roots of unity: split for p ≡ 1 mod 3, inert for p ≡ 2 mod 3, ramified at 3.' },
  { label: 'x³ − x − 1', source: 'x^3 - x - 1', note: 'Discriminant −23: three strands that are never ramified until p = 23. Try 8 primes and look at 23 in the readout.' },
  { label: 'x⁴ + 1', source: 'x^4 + 1', note: 'Irreducible over Q, yet it factors mod every prime: no fibre ever shows a single degree-4 point.' },
];

interface Curve {
  source: string;
  poly: IntPoly;
  color: string;
}

type Mode = 'closure' | 'separate';

interface SceneData {
  primes: number[];
  maxDegree: number;
  curves: Curve[];
  mode: Mode;
  selection: SpecPoint | null;
  sepA: SpecPoint | null;
  sepB: SpecPoint | null;
  openF: IntPoly | null;
  openG: IntPoly | null;
}

interface Pick {
  point: SpecPoint;
  label: string;
}

function fibreX(i: number, n: number): number {
  return (i - (n - 1) / 2) * GAP - 0.9;
}

function pointPosition(pt: LaidOutPoint, x: number): THREE.Vector3 {
  const y = pt.degree === 1 ? 0 : (pt.degree - 1) * DEPTH + pt.sibling * SIB;
  // a small sideways nudge keeps set-back points visible from the front
  return new THREE.Vector3(x + 0.13 * (pt.degree - 1), y, pt.height * S);
}

function components(poly: IntPoly): IntPoly[] {
  try {
    return factorZ(poly).factors.map((f) => f.f);
  } catch {
    return [];
  }
}

/** Primes dividing the content of f: V(f) contains the whole fibre over each, e.g. V(2x) = V(2) ∪ V(x). */
function contentPrimes(poly: IntPoly): number[] {
  let c: number;
  try {
    c = factorZ(poly).content;
  } catch {
    return [];
  }
  const out: number[] = [];
  for (let q = 2; q * q <= c; q++) {
    if (c % q === 0) {
      out.push(q);
      while (c % q === 0) c /= q;
    }
  }
  if (c > 1) out.push(c);
  return out;
}

function glowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.35, 'rgba(255,255,255,0.35)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function describe(P: SpecPoint): string {
  switch (P.kind) {
    case 'generic':
      return 'The generic point (0). Its closure is all of Spec ℤ[x].';
    case 'fibre':
      return `The generic point of the fibre over ${P.p}, a copy of Spec 𝔽${sub(P.p)}[x].`;
    case 'curve':
      return `The generic point of the curve V(${formatPoly(P.f)}), also a closed point of the generic fibre Spec ℚ[x].`;
    case 'closed':
      return `A closed point: residue field 𝔽${sub(P.p)}${P.g.length - 1 > 1 ? sup(P.g.length - 1) : ''}, ${closedLabel(P.g, P.p)}.`;
  }
}

const sub = (n: number) => String(n).split('').map((c) => '₀₁₂₃₄₅₆₇₈₉'[Number(c)]).join('');
const sup = (n: number) => String(n).split('').map((c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(c)]).join('');

export function MumfordTreasureMap() {
  const [primeCount, setPrimeCount] = useState(6);
  const [maxDegree, setMaxDegree] = useState(2);
  const [active, setActive] = useState<string[]>(['x^2 + 1']);
  const [custom, setCustom] = useState('x^3 - 2');
  const [customError, setCustomError] = useState<string | null>(null);
  const [mode, setMode] = useState<Mode>('closure');
  const [selection, setSelection] = useState<SpecPoint | null>(null);
  const [sepA, setSepA] = useState<SpecPoint | null>(null);
  const [sepB, setSepB] = useState<SpecPoint | null>(null);
  const [fText, setFText] = useState('');
  const [gText, setGText] = useState('');
  const [hover, setHover] = useState<{ x: number; y: number; text: string } | null>(null);

  const primes = ALL_PRIMES.slice(0, primeCount);

  const curves = useMemo<Curve[]>(() => {
    const out: Curve[] = [];
    active.forEach((source, i) => {
      const r = parseIntPoly(source);
      if (r.ok) out.push({ source, poly: r.poly, color: CURVE_COLORS[i % CURVE_COLORS.length] });
    });
    return out;
  }, [active]);

  const fParsed = useMemo(() => parseIntPoly(fText, { allowConstant: true }), [fText]);
  const gParsed = useMemo(() => parseIntPoly(gText, { allowConstant: true }), [gText]);

  const dataRef = useRef<SceneData>({
    primes,
    maxDegree,
    curves,
    mode,
    selection,
    sepA,
    sepB,
    openF: null,
    openG: null,
  });
  const dirtyRef = useRef(true);
  const pickRef = useRef<(pick: Pick | null) => void>(() => {});
  const hoverRef = useRef<(h: { x: number; y: number; text: string } | null) => void>(() => {});

  useEffect(() => {
    dataRef.current = {
      primes,
      maxDegree,
      curves,
      mode,
      selection,
      sepA,
      sepB,
      openF: fParsed.ok ? fParsed.poly : null,
      openG: gParsed.ok ? gParsed.poly : null,
    };
    dirtyRef.current = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [primeCount, maxDegree, curves, mode, selection, sepA, sepB, fParsed, gParsed]);

  // clicks from the scene
  pickRef.current = (pick) => {
    if (mode === 'closure') {
      setSelection(pick ? pick.point : null);
      return;
    }
    if (!pick || pick.point.kind !== 'closed') return;
    const P = pick.point;
    const same = (Q: SpecPoint | null) => Q?.kind === 'closed' && Q.p === P.p && samePoly(Q.g, P.g);
    if (same(sepA) || same(sepB)) return;
    if (!sepA || (sepA && sepB)) {
      setSepA(P);
      setSepB(null);
      return;
    }
    setSepB(P);
    if (sepA.kind === 'closed') {
      const { f, g } = separatingAttempt({ p: sepA.p, g: sepA.g }, { p: P.p, g: P.g });
      setFText(formatPoly(f).replace(/−/g, '-'));
      setGText(formatPoly(g).replace(/−/g, '-'));
    }
  };
  hoverRef.current = setHover;

  const containerRef = useThreeScene(
    { height: HEIGHT, cameraPosition: [0.6, -11.5, 2.2], target: [0, 0.6, -0.2], minDistance: 5, maxDistance: 24, fov: 42 },
    ({ scene, camera, renderer }) => {
      const world = new THREE.Group();
      scene.add(world);
      const glow = glowTexture();

      const haze = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: glow, color: 0xfb7185, transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending })
      );
      haze.scale.set(16, 10, 1);
      haze.position.set(0, 1.5, 0);
      scene.add(haze);

      const pointGeometry = new THREE.SphereGeometry(1, 16, 12);
      let instanced: THREE.InstancedMesh | null = null;
      let instancePoints: SpecPoint[] = [];
      let instanceLabels: string[] = [];
      let instancePositions: THREE.Vector3[] = [];
      const tmp = new THREE.Vector3();
      let hitTargets: THREE.Object3D[] = [];
      const halos: THREE.Sprite[] = [];

      const raycaster = new THREE.Raycaster();
      const ndc = new THREE.Vector2();

      const pickAt = (clientX: number, clientY: number): Pick | null => {
        const rect = renderer.domElement.getBoundingClientRect();
        ndc.set(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
        // closed points are small, so pick the nearest one on screen within a finger's width
        const px = clientX - rect.left;
        const py = clientY - rect.top;
        let best = -1;
        let bestD = 16;
        instancePositions.forEach((pos, idx) => {
          tmp.copy(pos).project(camera);
          if (tmp.z > 1) return;
          const sx = ((tmp.x + 1) / 2) * rect.width;
          const sy = ((1 - tmp.y) / 2) * rect.height;
          const dist = Math.hypot(sx - px, sy - py);
          if (dist < bestD) {
            bestD = dist;
            best = idx;
          }
        });
        if (best >= 0) return { point: instancePoints[best], label: instanceLabels[best] };
        raycaster.setFromCamera(ndc, camera);
        const hits = raycaster.intersectObjects(hitTargets, false);
        for (const h of hits) {
          const ud = h.object.userData as { pick?: Pick };
          if (ud.pick) return ud.pick;
        }
        return null;
      };

      let downAt: [number, number] | null = null;
      const onDown = (e: PointerEvent) => {
        downAt = [e.clientX, e.clientY];
      };
      const onUp = (e: PointerEvent) => {
        if (!downAt) return;
        const moved = Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]);
        downAt = null;
        if (moved > 6) return;
        pickRef.current(pickAt(e.clientX, e.clientY));
      };
      const onMove = (e: PointerEvent) => {
        if (e.pointerType !== 'mouse' || e.buttons) {
          hoverRef.current(null);
          return;
        }
        const pick = pickAt(e.clientX, e.clientY);
        const rect = renderer.domElement.getBoundingClientRect();
        hoverRef.current(pick ? { x: e.clientX - rect.left, y: e.clientY - rect.top, text: pick.label } : null);
      };
      const onLeave = () => hoverRef.current(null);
      renderer.domElement.addEventListener('pointerdown', onDown);
      renderer.domElement.addEventListener('pointerup', onUp);
      renderer.domElement.addEventListener('pointermove', onMove);
      renderer.domElement.addEventListener('pointerleave', onLeave);
      renderer.domElement.style.touchAction = 'none';

      const hitCylinder = (from: THREE.Vector3, to: THREE.Vector3, radius: number, pick: Pick) => {
        const len = from.distanceTo(to);
        const m = new THREE.Mesh(
          new THREE.CylinderGeometry(radius, radius, len, 6, 1, true),
          new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
        );
        m.position.copy(from).add(to).multiplyScalar(0.5);
        m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.clone().sub(from).normalize());
        m.userData.pick = pick;
        world.add(m);
        hitTargets.push(m);
      };

      const line = (pts: THREE.Vector3[], color: THREE.ColorRepresentation, opacity: number, dashed = false) => {
        const geometry = new THREE.BufferGeometry().setFromPoints(pts);
        const material = dashed
          ? new THREE.LineDashedMaterial({ color, transparent: true, opacity, dashSize: 0.18, gapSize: 0.12 })
          : new THREE.LineBasicMaterial({ color, transparent: true, opacity });
        const l = new THREE.Line(geometry, material);
        if (dashed) l.computeLineDistances();
        world.add(l);
        return l;
      };

      const label = (text: string, pos: THREE.Vector3, color: string, size = 0.42, font = '600 56px ui-sans-serif, system-ui, "Apple Symbols", "STIX Two Math", "Cambria Math", sans-serif') => {
        const s = textSprite(text, { color, size, font });
        s.position.copy(pos);
        world.add(s);
        return s;
      };

      const rebuild = () => {
        const d = dataRef.current;
        clearGroup(world);
        hitTargets = [];
        halos.length = 0;
        const n = d.primes.length;
        const genericX = fibreX(n - 1, n) + 2.1;

        const sel = d.mode === 'closure' ? d.selection : null;
        const lit = (q: SpecPoint) => (sel ? inClosure(sel, q) : false);
        const dimAll = !!sel;

        // where each curve component meets each fibre, so higher-degree meeting points get drawn
        const comps = d.curves.flatMap((c) => components(c.poly).map((f) => ({ f, color: c.color, source: c.source })));
        // vertical components of V(f): whole fibres over primes dividing the content
        const fibreCurveColor = new Map<number, THREE.ColorRepresentation>();
        for (const c of d.curves) for (const q of contentPrimes(c.poly)) if (!fibreCurveColor.has(q)) fibreCurveColor.set(q, c.color);
        const extra = new Map<number, PolyP[]>();
        const meet = new Map<string, ReturnType<typeof fibreIntersection>>();
        for (const p of d.primes) {
          const list: PolyP[] = [];
          comps.forEach((c, ci) => {
            const I = fibreIntersection(c.f, p);
            meet.set(`${ci}:${p}`, I);
            for (const pt of I.points) list.push(pt.g);
          });
          extra.set(p, list);
        }

        // base Spec Z and the projection
        const baseLeft = fibreX(0, n) - 0.8;
        line([new THREE.Vector3(baseLeft, 0, BASE_Z), new THREE.Vector3(genericX + 0.4, 0, BASE_Z)], 0x64748b, 0.8);
        label('Spec ℤ', new THREE.Vector3(baseLeft - 0.75, 0, BASE_Z), '#94a3b8', 0.41);
        const baseGen = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: 0xfb7185, transparent: true, opacity: 0.8, depthWrite: false }));
        baseGen.scale.set(0.7, 0.7, 1);
        baseGen.position.set(genericX, 0, BASE_Z);
        world.add(baseGen);
        label('(0)', new THREE.Vector3(genericX, 0, BASE_Z - 0.35), '#fda4af', 0.35);

        // generic fibre Spec Q[x]
        const genLit = !sel || sel.kind === 'generic';
        line(
          [new THREE.Vector3(genericX, 0, FIBRE_BOTTOM), new THREE.Vector3(genericX, 0, FIBRE_TOP)],
          0xfb7185,
          genLit ? 0.9 : 0.35,
          true
        );
        label('Spec ℚ[x]', new THREE.Vector3(genericX, 0, FIBRE_TOP + 0.35), '#fda4af', 0.38);
        hitCylinder(new THREE.Vector3(genericX, 0, FIBRE_BOTTOM), new THREE.Vector3(genericX, 0, FIBRE_TOP), 0.16, {
          point: { kind: 'generic' },
          label: '(0): the generic point, living on the generic fibre Spec ℚ[x]',
        });

        // fibres
        const points: { pt: LaidOutPoint; pos: THREE.Vector3; P: SpecPoint }[] = [];
        d.primes.forEach((p, i) => {
          const x = fibreX(i, n);
          const fibreP: SpecPoint = { kind: 'fibre', p };
          const fibreLit = !sel || lit(fibreP);
          let lineColor: THREE.ColorRepresentation = 0x94a3b8;
          let lineOpacity = fibreLit ? 0.75 : 0.22;
          if (d.mode === 'separate' && d.openF && d.openG) {
            const a = inD(d.openF, fibreP);
            const b = inD(d.openG, fibreP);
            lineColor = a && b ? OPEN_BOTH : a ? OPEN_F : b ? OPEN_G : 0x475569;
            lineOpacity = a || b ? 0.85 : 0.3;
          } else if (fibreCurveColor.has(p)) {
            lineColor = fibreCurveColor.get(p)!;
            lineOpacity = fibreLit ? 1 : 0.4;
          }
          line([new THREE.Vector3(x, 0, FIBRE_BOTTOM), new THREE.Vector3(x, 0, FIBRE_TOP)], lineColor, lineOpacity);
          if (sel && sel.kind === 'fibre' && sel.p === p) {
            const tall = new THREE.Mesh(
              new THREE.PlaneGeometry(0.5, FIBRE_TOP - FIBRE_BOTTOM),
              new THREE.MeshBasicMaterial({ color: 0xfb7185, transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide })
            );
            tall.rotation.x = Math.PI / 2;
            tall.position.set(x, 0, (FIBRE_TOP + FIBRE_BOTTOM) / 2);
            world.add(tall);
          }
          hitCylinder(new THREE.Vector3(x, 0, FIBRE_BOTTOM), new THREE.Vector3(x, 0, FIBRE_TOP), 0.13, {
            point: fibreP,
            label: `(${p}): generic point of the fibre Spec 𝔽${sub(p)}[x]`,
          });
          label(String(p), new THREE.Vector3(x, 0, BASE_Z - 0.38), '#e2e8f0', 0.43);
          const dot = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 8), new THREE.MeshBasicMaterial({ color: 0xcbd5e1 }));
          dot.position.set(x, 0, BASE_Z);
          world.add(dot);
          line([new THREE.Vector3(x, 0, FIBRE_BOTTOM - 0.05), new THREE.Vector3(x, 0, BASE_Z + 0.1)], 0x475569, 0.35, true);
          label('∞', new THREE.Vector3(x + 0.22, 0, FIBRE_TOP + 0.05), '#64748b', 0.32);

          for (const pt of fibreLayout(p, d.maxDegree, extra.get(p))) {
            points.push({ pt, pos: pointPosition(pt, x), P: { kind: 'closed', p, g: pt.g } });
          }
        });
        label('…', new THREE.Vector3(fibreX(n - 1, n) + 1.05, 0, 0), '#64748b', 0.72);

        // closed points as one instanced mesh
        instanced = new THREE.InstancedMesh(pointGeometry, new THREE.MeshBasicMaterial({ color: 0xffffff }), Math.max(points.length, 1));
        instanced.count = points.length;
        instancePoints = points.map((x) => x.P);
        instancePositions = points.map((x) => x.pos);
        instanceLabels = points.map(({ pt }) => `(${pt.p}, ${formatPoly(pt.g, { signed: true, p: pt.p })}) · ${closedLabel(pt.g, pt.p)} · degree ${pt.degree}`);
        const m = new THREE.Matrix4();
        const q = new THREE.Quaternion();
        const color = new THREE.Color();
        const isSame = (A: SpecPoint | null, P: SpecPoint) => A?.kind === 'closed' && P.kind === 'closed' && A.p === P.p && samePoly(A.g, P.g);
        points.forEach(({ pt, pos, P }, idx) => {
          let r = 0.055 + 0.028 * (pt.degree - 1);
          color.set(DEGREE_COLOR[Math.min(pt.degree, 3) - 1]);
          if (d.mode === 'closure' && dimAll) {
            if (lit(P)) {
              color.set('#ffffff');
              r *= 1.45;
            } else color.multiplyScalar(0.22);
          }
          if (d.mode === 'separate') {
            if (d.openF && d.openG) {
              const a = inD(d.openF, P);
              const b = inD(d.openG, P);
              color.set(a && b ? OPEN_BOTH : a ? OPEN_F : b ? OPEN_G : '#334155');
            }
            if (isSame(d.sepA, P) || isSame(d.sepB, P)) {
              r *= 2;
              const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: isSame(d.sepA, P) ? OPEN_F : OPEN_G, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending }));
              h.scale.set(0.7, 0.7, 1);
              h.position.copy(pos);
              world.add(h);
              label(isSame(d.sepA, P) ? 'A' : 'B', pos.clone().add(new THREE.Vector3(0.25, 0, 0.25)), '#f8fafc', 0.41);
            }
          }
          if (d.mode === 'closure' && isSame(sel, P)) {
            const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: 0xffffff, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending }));
            h.scale.set(0.8, 0.8, 1);
            h.position.copy(pos);
            world.add(h);
          }
          m.compose(pos, q, new THREE.Vector3(r, r, r));
          instanced!.setMatrixAt(idx, m);
          instanced!.setColorAt(idx, color);
        });
        instanced.instanceMatrix.needsUpdate = true;
        if (instanced.instanceColor) instanced.instanceColor.needsUpdate = true;
        world.add(instanced);

        // curves: deg f strands through the meeting points, sorted by height on each fibre
        comps.forEach((c, ci) => {
          const deg = c.f.length - 1;
          const curveP: SpecPoint = { kind: 'curve', f: c.f };
          const curveLit = d.mode === 'separate' ? false : !sel || lit(curveP);
          const strands: THREE.Vector3[][] = Array.from({ length: deg }, () => []);
          d.primes.forEach((p, i) => {
            const x = fibreX(i, n);
            const I = meet.get(`${ci}:${p}`)!;
            const slots: THREE.Vector3[] = [];
            for (const { g, multiplicity } of I.points) {
              const pt = points.find((o) => o.pt.p === p && samePoly(o.pt.g, g));
              const pos = pt ? pt.pos : new THREE.Vector3(x, 0, 0);
              for (let k = 0; k < (g.length - 1) * multiplicity; k++) slots.push(pos);
              if (multiplicity > 1 || g.length > 2) {
                const ring = new THREE.Mesh(
                  new THREE.TorusGeometry(0.16 + 0.02 * (g.length - 2), 0.018, 8, 32),
                  new THREE.MeshBasicMaterial({ color: c.color, transparent: true, opacity: curveLit ? 0.95 : 0.3 })
                );
                ring.position.copy(pos);
                ring.rotation.x = Math.PI / 2;
                world.add(ring);
                if (multiplicity > 1) label(`×${multiplicity}`, pos.clone().add(new THREE.Vector3(0.3, 0, -0.25)), c.color, 0.35);
              }
            }
            for (let k = 0; k < I.degreeDrop; k++) slots.push(new THREE.Vector3(x, 0, FIBRE_TOP + 0.2));
            slots.sort((a, b) => a.z - b.z || a.y - b.y);
            slots.forEach((s, k) => strands[k]?.push(s.clone()));
            if (I.degreeDrop > 0) label('↑ ∞', new THREE.Vector3(x - 0.3, 0, FIBRE_TOP + 0.45), c.color, 0.32);
          });
          const gh = THREE.MathUtils.clamp(genericHeight(c.f) * S, FIBRE_BOTTOM + 0.2, FIBRE_TOP - 0.2);
          const end = new THREE.Vector3(genericX, 0, gh);
          const material = new THREE.MeshBasicMaterial({ color: c.color, transparent: true, opacity: curveLit ? 0.92 : 0.18 });
          const pick: Pick = { point: curveP, label: `(${formatPoly(c.f)}): generic point of the curve V(${formatPoly(c.f)})` };
          strands.forEach((pts) => {
            const all = [...pts, end];
            if (all.length < 2) return;
            const curve = new THREE.CatmullRomCurve3(all, false, 'centripetal');
            const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, all.length * 16, 0.03, 6, false), material);
            tube.userData.pick = pick;
            world.add(tube);
            hitTargets.push(tube);
          });
          const gdot = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 12), new THREE.MeshBasicMaterial({ color: c.color }));
          gdot.position.copy(end);
          gdot.userData.pick = pick;
          world.add(gdot);
          hitTargets.push(gdot);
          label(`(${formatPoly(c.f)})`, end.clone().add(new THREE.Vector3(0.3, 0, 0.18 + 0.3 * ci)), c.color, 0.36);
        });

        (haze.material as THREE.SpriteMaterial).opacity = sel?.kind === 'generic' ? 0.34 : 0.16;
      };

      return (time) => {
        if (dirtyRef.current) {
          dirtyRef.current = false;
          rebuild();
        }
        const mat = haze.material as THREE.SpriteMaterial;
        const base = dataRef.current.selection?.kind === 'generic' && dataRef.current.mode === 'closure' ? 0.34 : 0.15;
        mat.opacity = base + 0.04 * Math.sin(time * 1.3);
      };
    }
  );

  const toggleCurve = (source: string) => {
    setActive((prev) => {
      if (prev.includes(source)) return prev.filter((s) => s !== source);
      const next = [...prev, source];
      return next.length > 3 ? next.slice(next.length - 3) : next;
    });
    setSelection(null);
  };

  const addCustom = () => {
    const r = parseIntPoly(custom);
    if (!r.ok) {
      setCustomError(r.error);
      return;
    }
    setCustomError(null);
    if (!active.includes(custom)) toggleCurve(custom);
  };

  // readouts
  const closureText = (() => {
    if (!selection) return null;
    const lines: string[] = [describe(selection)];
    if (selection.kind === 'curve') {
      const rows = primes.map((p) => {
        const I = fibreIntersection(selection.f, p);
        const pts = I.points
          .map(({ g, multiplicity }) => `${closedLabel(g, p)}${multiplicity > 1 ? ` (×${multiplicity})` : ''}`)
          .join(', ');
        return `${p}: ${pts || '—'}${I.degreeDrop ? ` · ${I.degreeDrop} at ∞` : ''}`;
      });
      lines.push(`Its closure is the curve plus these closed points: ${rows.join('; ')}.`);
    } else if (selection.kind === 'fibre') {
      lines.push(`Its closure is the whole fibre: every closed point (${selection.p}, g) lights up, and nothing else.`);
    } else if (selection.kind === 'closed') {
      const through = curves
        .flatMap((c) => components(c.poly))
        .filter((f) => inClosure({ kind: 'curve', f }, selection))
        .map((f) => `(${formatPoly(f)})`);
      lines.push(
        `It is closed: its closure is itself. It specialises from (0), from the fibre (${selection.p})${
          through.length ? `, and from the curve${through.length > 1 ? 's' : ''} ${through.join(', ')}` : ''
        }.`
      );
    }
    return lines;
  })();

  const presetNote = PRESETS.find((p) => p.source === active[active.length - 1])?.note;

  // separation readout
  const sepStats = (() => {
    if (mode !== 'separate' || !fParsed.ok || !gParsed.ok) return null;
    const f = fParsed.poly;
    const g = gParsed.poly;
    let both = 0;
    let total = 0;
    for (const p of primes) {
      for (const pt of fibreLayout(p, maxDegree)) {
        total++;
        const P: SpecPoint = { kind: 'closed', p, g: pt.g };
        if (inD(f, P) && inD(g, P)) both++;
      }
    }
    const aInF = sepA ? inD(f, sepA) : null;
    const bInG = sepB ? inD(g, sepB) : null;
    return { both, total, aInF, bInG };
  })();

  return (
    <DemoFrame>
      <div className="relative">
        <div ref={containerRef} style={{ height: HEIGHT }} className="w-full cursor-pointer" />
        {hover && (
          <div
            className="pointer-events-none absolute z-10 max-w-[260px] rounded-md border border-white/10 bg-slate-900/90 px-2 py-1 text-[11px] text-slate-100 shadow"
            style={{ left: hover.x + 12, top: hover.y + 12 }}
          >
            <MathText>{hover.text}</MathText>
          </div>
        )}
        <div className="pointer-events-none absolute left-3 top-3 space-y-1 text-[11px] text-slate-300">
          <div className="flex items-center gap-2">
            <span className="inline-block h-2 w-2 rounded-full" style={{ background: DEGREE_COLOR[0] }} /> degree 1 (on the line)
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: DEGREE_COLOR[1] }} /> degree 2 (set back)
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-block h-3 w-3 rounded-full" style={{ background: DEGREE_COLOR[2] }} /> degree 3 (further back)
          </div>
        </div>
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Mode"
          value={mode}
          onValueChange={(v) => {
            setMode(v);
            setSelection(null);
          }}
          options={[
            { value: 'closure', label: 'Click for closure' },
            { value: 'separate', label: 'Try to separate two points' },
          ]}
        />

        <div className="space-y-2">
          <div className="text-xs text-muted-foreground">Curves V(f) (up to three at once)</div>
          <div className="flex flex-wrap gap-2">
            {PRESETS.map((p) => (
              <ToggleButton key={p.source} pressed={active.includes(p.source)} onPressedChange={() => toggleCurve(p.source)}>
                <MathText>{p.label}</MathText>
              </ToggleButton>
            ))}
          </div>
          <form
            className="flex flex-wrap items-center gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              addCustom();
            }}
          >
            <label className="text-xs text-muted-foreground" htmlFor="mumford-custom">
              Your own f ∈ ℤ[x]:
            </label>
            <input
              id="mumford-custom"
              value={custom}
              onChange={(e) => setCustom(e.target.value)}
              className="w-40 rounded-md border bg-background px-2 py-1 font-mono text-sm"
              spellCheck={false}
            />
            <ActionButton onClick={addCustom}>Draw</ActionButton>
            {customError && <span className="text-xs text-rose-500"><MathText>{customError}</MathText></span>}
          </form>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider
            label="Primes shown"
            value={primeCount}
            displayValue={`2 … ${primes[primes.length - 1]}`}
            min={3}
            max={ALL_PRIMES.length}
            onValueChange={(v) => setPrimeCount(v)}
          />
          <div>
            <div className="mb-1 text-xs text-muted-foreground">Closed points drawn up to degree</div>
            <OptionGroup
              aria-label="Maximum degree"
              value={maxDegree}
              onValueChange={setMaxDegree}
              options={[
                { value: 1, label: '1' },
                { value: 2, label: '2' },
                { value: 3, label: '3' },
              ]}
            />
          </div>
        </div>

        {mode === 'closure' ? (
          <>
            <div className="flex flex-wrap gap-2">
              <ActionButton primary onClick={() => setSelection({ kind: 'generic' })}>
                Select the generic point (0)
              </ActionButton>
              <ActionButton onClick={() => setSelection(null)}>Clear</ActionButton>
            </div>
            <DemoCallout>
              {closureText ? (
                <div className="space-y-1">
                  <div className="font-mono text-xs"><MathText>{pointLabel(selection!)}</MathText></div>
                  {closureText.map((t, i) => (
                    <p key={i}><MathText>{t}</MathText></p>
                  ))}
                </div>
              ) : (
                <p>
                  Click any dot, fibre or curve to light up its closure. A dot is a maximal ideal (p, g) and stays alone; a
                  fibre line is the prime (p), whose closure is the whole fibre; a curve is the prime (f), whose closure picks
                  out exactly the dots where f vanishes mod p. <MathText>{presetNote}</MathText>
                </p>
              )}
            </DemoCallout>
          </>
        ) : (
          <>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="flex items-center gap-2 text-xs text-muted-foreground">
                <span className="whitespace-nowrap" style={{ color: OPEN_F }}>
                  D(f), f =
                </span>
                <input value={fText} onChange={(e) => setFText(e.target.value)} className="w-full rounded-md border bg-background px-2 py-1 font-mono text-sm text-foreground" spellCheck={false} />
              </label>
              <label className="flex items-center gap-2 text-xs text-muted-foreground">
                <span className="whitespace-nowrap" style={{ color: OPEN_G }}>
                  D(g), g =
                </span>
                <input value={gText} onChange={(e) => setGText(e.target.value)} className="w-full rounded-md border bg-background px-2 py-1 font-mono text-sm text-foreground" spellCheck={false} />
              </label>
            </div>
            {sepStats && (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <DemoStat value={sepStats.aInF === null ? '—' : sepStats.aInF ? 'yes' : 'no'} label="A ∈ D(f)?" tone="cyan" alarming={sepStats.aInF === false} />
                <DemoStat value={sepStats.bInG === null ? '—' : sepStats.bInG ? 'yes' : 'no'} label="B ∈ D(g)?" tone="amber" alarming={sepStats.bInG === false} />
                <DemoStat value={`${sepStats.both}/${sepStats.total}`} label="drawn points in D(f) ∩ D(g)" tone="emerald" />
                <DemoStat value="yes" label="(0) ∈ D(f) ∩ D(g)?" tone="emerald" />
              </div>
            )}
            <DemoCallout>
              {!sepA || !sepB ? (
                <p>
                  Click two dots, A and B. The demo picks f vanishing at B but not A, and g vanishing at A but not B, so
                  D(f) is an open set around A and D(g) one around B. Edit f and g to try your own.
                </p>
              ) : !fParsed.ok || !gParsed.ok ? (
                <p><MathText>{!fParsed.ok ? fParsed.error : !gParsed.ok ? gParsed.error : ''}</MathText></p>
              ) : (
                <p>
                  Cyan points are in D(f) only, amber in D(g) only, green in both. However you choose f and g, the green
                  never goes away: D(f) ∩ D(g) = D(fg), and fg ≠ 0 because ℤ[x] is a domain, so the generic point (0) is
                  always in it, along with the fibre over every prime that does not divide fg. Each non-empty open set contains (0), so its
                  closure is everything: every non-empty open set is dense, and no two points can be separated.
                </p>
              )}
            </DemoCallout>
          </>
        )}
        <DemoNote>
          Drag to orbit, scroll or pinch to zoom. Degree-one points x = a sit at height a (written between −p/2 and p/2), so
          a line x = a is straight. A degree-d point sits at the average of its d roots and is pushed back by its degree.
          Fibres with too many points of some degree (more than 120) skip that degree, except where a curve meets them.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
