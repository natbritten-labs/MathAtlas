'use client';

import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Pause, Pencil, Play, RotateCcw, Undo2 } from 'lucide-react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  OptionGroup,
  RangeInput,
  ToggleButton,
} from '@/components/shared/DemoControls';
import {
  DIAGRAM_PRESETS,
  DiagramError,
  analyzeCurve,
  bandGrid,
  bandOutline,
  boundaryCurve,
  buildSeifert,
  cleanStroke,
  diagramProblem,
  passageSegment,
  pdCode,
  stageCurves,
  type DiagramCurve,
  type SeifertBuild,
  type StageCurve,
  type Vec2,
  type Vec3,
} from '@/lib/topology/planarDiagram';
import { KNOT_TABLE, alexanderGenusBound, formatAlexander, knotsWithAlexander } from '@/lib/topology/seifert';
import { observeVisibility, writeTube } from './tube';

// ---------------------------------------------------------------------------
// Timeline
// ---------------------------------------------------------------------------

const T_END = 4;
const SMOOTH_START = 0.12;
const SMOOTH_END = 0.95;

const smoothstep = (x: number) => {
  const c = Math.min(1, Math.max(0, x));
  return c * c * (3 - 2 * c);
};

/** Crossings are smoothed one after another during [SMOOTH_START, SMOOTH_END]. */
function smoothingAt(t: number, crossing: number, n: number): number {
  if (n === 0) return 1;
  const slot = (SMOOTH_END - SMOOTH_START) / n;
  return Math.min(1, Math.max(0, (t - SMOOTH_START - crossing * slot) / slot));
}
const liftAt = (t: number) => smoothstep((t - 1.15) / 1.0);
const diskOpacityAt = (t: number) => smoothstep((t - 1.2) / 0.6);
const bandGrowthAt = (t: number) => smoothstep((t - 2.35) / 1.0);
const finishAt = (t: number) => smoothstep((t - 3.4) / 0.5);
const cameraTiltAt = (t: number) => smoothstep((t - 1.0) / 0.9);

const STAGES = [
  { t: 0, label: '1 · Diagram' },
  { t: 1.1, label: '2 · Circles' },
  { t: 2.2, label: '3 · Disks' },
  { t: 3.35, label: '4 · Bands' },
  { t: T_END, label: '5 · Surface' },
] as const;

// ---------------------------------------------------------------------------
// Colours
// ---------------------------------------------------------------------------

const BG = 0x0a0a1a;
const BG_CSS = '#0a0a1a';
const KNOT_COLOR = '#e5e7eb';
const FRONT_COLOR = '#f5b841'; // positive side of the surface
const BACK_COLOR = '#3b82f6'; // negative side
const CIRCLE_COLORS = ['#f472b6', '#a3e635', '#c084fc', '#fb923c', '#2dd4bf', '#fb7185', '#facc15', '#e879f9', '#4ade80', '#f97316', '#67e8f9', '#d946ef', '#bef264'];
const circleColor = (i: number) => CIRCLE_COLORS[i % CIRCLE_COLORS.length];

// ---------------------------------------------------------------------------
// Knot identification and the honest verdict
// ---------------------------------------------------------------------------

interface Verdict {
  identity: string;
  knotGenus: number | null;
  bound: number;
  minimal: 'yes' | 'no' | 'unknown';
}

function judge(build: SeifertBuild): Verdict {
  const delta = build.alexander;
  const n = build.invariants.crossings;
  const bound = alexanderGenusBound(delta);
  const matches = knotsWithAlexander(delta);
  const g = build.invariants.genus;
  // A diagram with n crossings shows a knot of crossing number ≤ n. Every
  // non-trivial knot with ≤ 10 crossings has Δ ≠ 1, and the Alexander
  // polynomial tells apart all knots with ≤ 7 crossings (up to mirror image).
  let certain: (typeof KNOT_TABLE)[number] | null = null;
  if (delta.length === 1 && n <= 10) certain = KNOT_TABLE[0];
  else if (n <= 7 && matches.length === 1) certain = matches[0];

  let identity: string;
  if (certain) {
    identity = certain.id === '0_1' ? 'the unknot' : `${certain.label}${certain.name ? ` (${certain.name})` : ''}`;
  } else if (matches.length > 0) {
    identity = `possibly ${matches.map((m) => m.label).join(' or ')} (Δ matches, but Δ cannot certify it here)`;
  } else {
    identity = 'a knot beyond the 7-crossing table';
  }
  const knotGenus = certain ? certain.genus : null;
  let minimal: Verdict['minimal'] = 'unknown';
  if (g === bound) minimal = 'yes';
  else if (knotGenus !== null) minimal = g === knotGenus ? 'yes' : 'no';
  return { identity, knotGenus, bound, minimal };
}

function stageCaption(t: number, build: SeifertBuild): { title: string; text: string } {
  const { crossings: n, circles: s } = build.invariants;
  if (t < SMOOTH_START) {
    return {
      title: 'Orient the knot',
      text:
        n === 0
          ? 'The arrows give the curve a direction. With no crossings, there is nothing to smooth.'
          : 'The arrows give the knot a direction. Click a crossing in the diagram to switch which strand goes over.',
    };
  }
  if (t < SMOOTH_END && n > 0) {
    const k = Math.min(n, Math.floor(((t - SMOOTH_START) / (SMOOTH_END - SMOOTH_START)) * n) + 1);
    return {
      title: `Smoothing crossing ${k} of ${n}`,
      text: 'Cut the crossing and reconnect the four ends the one way that keeps every arrow pointing along the curve.',
    };
  }
  if (t < 1.2) {
    return {
      title: `${s} Seifert circle${s === 1 ? '' : 's'}`,
      text: `Smoothing all ${n} crossing${n === 1 ? '' : 's'} leaves ${s} disjoint oriented circle${s === 1 ? '' : 's'}, each in its own colour.`,
    };
  }
  if (t < 2.3) {
    return {
      title: 'Fill each circle with a disk',
      text: 'A circle lying inside another is lifted one level higher, so the disks never meet. Gold faces up where the circle runs counterclockwise, blue where it runs clockwise.',
    };
  }
  if (t < 3.4) {
    return {
      title: n === 0 ? 'No bands needed' : 'Attach a half-twisted band at each crossing',
      text: 'Each band joins the two disks that met at a crossing. Its half twist puts the crossing back, with the over-strand on top.',
    };
  }
  return {
    title: 'The Seifert surface',
    text: 'One connected surface whose only edge is the knot (white). Gold and blue never meet across an edge: the surface is orientable.',
  };
}

// ---------------------------------------------------------------------------
// Geometry helpers for Three.js
// ---------------------------------------------------------------------------

function flatten(points: readonly Vec3[]): Float32Array {
  const out = new Float32Array(points.length * 3);
  points.forEach((p, i) => {
    out[3 * i] = p[0];
    out[3 * i + 1] = p[1];
    out[3 * i + 2] = p[2];
  });
  return out;
}

/** Triangulated disk with triangles wound to match the circle's orientation. */
function diskGeometry(polygon: readonly Vec2[], orientation: 1 | -1): THREE.BufferGeometry {
  const contour = polygon.map((p) => new THREE.Vector2(p.x, p.y));
  const tris = THREE.ShapeUtils.triangulateShape(contour, []);
  const pos = new Float32Array(polygon.length * 3);
  polygon.forEach((p, i) => {
    pos[3 * i] = p.x;
    pos[3 * i + 1] = p.y;
  });
  const index: number[] = [];
  for (const [a, b, c] of tris) {
    const pa = polygon[a];
    const pb = polygon[b];
    const pc = polygon[c];
    const area = (pb.x - pa.x) * (pc.y - pa.y) - (pc.x - pa.x) * (pb.y - pa.y);
    if (area * orientation >= 0) index.push(a, b, c);
    else index.push(a, c, b);
  }
  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geom.setIndex(index);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Band grid as a mesh. Triangles are wound so the band's boundary runs
 * against its neighbouring disks' boundaries along the edges they share,
 * which is what makes the glued surface consistently oriented.
 */
function bandGeometry(points: readonly Vec3[], sRes: number, uRes: number): THREE.BufferGeometry {
  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.BufferAttribute(flatten(points), 3));
  const idx: number[] = [];
  const at = (iu: number, is: number) => iu * (sRes + 1) + is;
  for (let iu = 0; iu < uRes; iu++) {
    for (let is = 0; is < sRes; is++) {
      idx.push(at(iu, is), at(iu + 1, is), at(iu, is + 1));
      idx.push(at(iu, is + 1), at(iu + 1, is), at(iu + 1, is + 1));
    }
  }
  geom.setIndex(idx);
  geom.computeVertexNormals();
  return geom;
}

interface ArrowMark {
  p: Vec3;
  dir: Vec3;
  color: string;
}

/** Evenly spaced arrowheads along a closed curve. */
function arrowsAlong(points: readonly Vec3[], color: string, spacing: number, maxCount = 6): ArrowMark[] {
  const cum = [0];
  for (let i = 0; i < points.length; i++) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    cum.push(cum[i] + Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]));
  }
  const L = cum[points.length];
  const count = Math.max(2, Math.min(maxCount, Math.round(L / spacing)));
  const out: ArrowMark[] = [];
  let j = 0;
  for (let k = 0; k < count; k++) {
    const s = ((k + 0.5) * L) / count;
    while (cum[j + 1] < s) j++;
    const a = points[j];
    const b = points[(j + 1) % points.length];
    const f = (s - cum[j]) / (cum[j + 1] - cum[j] || 1);
    const len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1;
    out.push({
      p: [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f],
      dir: [(b[0] - a[0]) / len, (b[1] - a[1]) / len, (b[2] - a[2]) / len],
      color,
    });
  }
  return out;
}

// ---------------------------------------------------------------------------
// The component
// ---------------------------------------------------------------------------

interface DiagramState {
  build: SeifertBuild | null;
  error: string | null;
}

function makeBuild(curve: DiagramCurve, flips: readonly number[]): DiagramState {
  try {
    const diagram = analyzeCurve(curve, new Set(flips));
    return { build: buildSeifert(diagram), error: null };
  } catch (e) {
    return { build: null, error: e instanceof Error ? e.message : String(e) };
  }
}

const VIEW = 2.4; // half-width of the 2D view box

export function SeifertSurfaceBuilder() {
  const [presetId, setPresetId] = useState<string>('trefoil');
  const [customCurve, setCustomCurve] = useState<DiagramCurve | null>(null);
  const [flips, setFlips] = useState<number[]>([]);
  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [drawing, setDrawing] = useState(false);
  const [stroke, setStroke] = useState<Vec2[]>([]);
  const [drawError, setDrawError] = useState<string | null>(null);
  // The diagram is computed with floating point that can differ in the last
  // digit between server and browser, so draw it only after mounting.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const curve = useMemo<DiagramCurve>(() => {
    if (presetId === 'custom' && customCurve) return customCurve;
    const preset = DIAGRAM_PRESETS.find((p) => p.id === presetId) ?? DIAGRAM_PRESETS[1];
    return preset.make();
  }, [presetId, customCurve]);

  const { build, error } = useMemo(() => makeBuild(curve, flips), [curve, flips]);

  const curves = useMemo<StageCurve[]>(() => {
    if (!build) return [];
    const n = build.invariants.crossings;
    return stageCurves(build, { smoothing: (c) => smoothingAt(t, c, n), lift: liftAt(t) });
  }, [build, t]);

  const verdict = useMemo(() => (build ? judge(build) : null), [build]);

  // ---- Playback -----------------------------------------------------------
  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      let done = false;
      setT((prev) => {
        // Slow down while the crossings are being smoothed one by one.
        const speed = prev < SMOOTH_END ? 0.3 : 0.5;
        const next = Math.min(T_END, prev + dt * speed);
        if (next >= T_END) done = true;
        return next;
      });
      if (done) setPlaying(false);
      else raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing]);

  const togglePlay = () => {
    if (playing) {
      setPlaying(false);
      return;
    }
    if (t >= T_END - 1e-3) setT(0);
    setPlaying(true);
  };

  const choosePreset = (id: string) => {
    setPresetId(id);
    setFlips([]);
    setDrawing(false);
    setDrawError(null);
    setT(0);
    setPlaying(false);
  };

  const toggleFlip = (c: number) => {
    setFlips((prev) => (prev.includes(c) ? prev.filter((x) => x !== c) : [...prev, c]));
    setT(0);
    setPlaying(false);
  };

  // ---- Three.js scene -----------------------------------------------------
  const mountRef = useRef<HTMLDivElement>(null);
  const threeRef = useRef<{
    renderer: THREE.WebGLRenderer;
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    controls: OrbitControls;
    world: THREE.Group;
    diskGroup: THREE.Group;
    dynamic: THREE.Group;
    frontMat: THREE.MeshStandardMaterial;
    backMat: THREE.MeshStandardMaterial;
    bandFront: THREE.MeshStandardMaterial;
    bandBack: THREE.MeshStandardMaterial;
    boundaryMat: THREE.MeshStandardMaterial;
    boundary: THREE.Mesh | null;
    arrows: THREE.InstancedMesh;
    tubeMats: Map<string, THREE.MeshStandardMaterial>;
    userMoved: boolean;
    tilt: number;
  } | null>(null);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    const width = mount.clientWidth;
    const height = mount.clientHeight;

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(BG);
    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 100);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.minDistance = 4;
    controls.maxDistance = 20;

    scene.add(new THREE.HemisphereLight(0xdbeafe, 0x1e1b4b, 0.9));
    const key = new THREE.DirectionalLight(0xffffff, 1.6);
    key.position.set(4, 9, 6);
    scene.add(key);
    const fill = new THREE.DirectionalLight(0xffffff, 0.6);
    fill.position.set(-6, -5, -4);
    scene.add(fill);

    const world = new THREE.Group();
    world.rotation.x = -Math.PI / 2; // diagram plane → floor, height → up
    scene.add(world);
    const diskGroup = new THREE.Group();
    const dynamic = new THREE.Group();
    world.add(diskGroup, dynamic);

    const surfaceMat = (color: string, side: THREE.Side) =>
      new THREE.MeshStandardMaterial({ color, side, roughness: 0.5, metalness: 0.05, transparent: true });
    const frontMat = surfaceMat(FRONT_COLOR, THREE.FrontSide);
    const backMat = surfaceMat(BACK_COLOR, THREE.BackSide);
    const bandFront = surfaceMat(FRONT_COLOR, THREE.FrontSide);
    const bandBack = surfaceMat(BACK_COLOR, THREE.BackSide);
    bandFront.transparent = false;
    bandBack.transparent = false;
    const boundaryMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.35, transparent: true, emissive: '#555555' });

    const arrowGeom = new THREE.ConeGeometry(0.075, 0.2, 14);
    arrowGeom.rotateX(Math.PI / 2); // point along +z, then aim with lookAt
    const arrows = new THREE.InstancedMesh(arrowGeom, new THREE.MeshStandardMaterial({ roughness: 0.4 }), 96);
    arrows.count = 0;
    world.add(arrows);

    const state = {
      renderer,
      scene,
      camera,
      controls,
      world,
      diskGroup,
      dynamic,
      frontMat,
      backMat,
      bandFront,
      bandBack,
      boundaryMat,
      boundary: null,
      arrows,
      tubeMats: new Map<string, THREE.MeshStandardMaterial>(),
      userMoved: false,
      tilt: 0,
    };
    threeRef.current = state;
    controls.addEventListener('start', () => {
      state.userMoved = true;
    });

    const placeCamera = () => {
      if (state.userMoved) return;
      const polar = 0.06 + 0.92 * state.tilt;
      const azimuth = 0.45 * state.tilt;
      const r = 8.4 - 0.6 * state.tilt;
      camera.position.set(
        r * Math.sin(polar) * Math.sin(azimuth),
        r * Math.cos(polar),
        r * Math.sin(polar) * Math.cos(azimuth),
      );
      camera.lookAt(0, 0, 0);
      controls.target.set(0, 0, 0);
    };

    let visible = true;
    let raf = 0;
    const loop = () => {
      raf = requestAnimationFrame(loop);
      if (!visible) return;
      placeCamera();
      controls.update();
      renderer.render(scene, camera);
    };
    loop();
    const stopObserving = observeVisibility(mount, (v) => {
      visible = v;
    });

    const onResize = () => {
      const w = mount.clientWidth;
      const h = mount.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(mount);

    return () => {
      cancelAnimationFrame(raf);
      stopObserving();
      ro.disconnect();
      controls.dispose();
      const disposeTree = (obj: THREE.Object3D) => {
        obj.traverse((o) => {
          if (o instanceof THREE.Mesh) o.geometry.dispose();
        });
      };
      disposeTree(world);
      [frontMat, backMat, bandFront, bandBack, boundaryMat, arrows.material as THREE.Material].forEach((m) => m.dispose());
      state.tubeMats.forEach((m) => m.dispose());
      arrowGeom.dispose();
      renderer.dispose();
      mount.removeChild(renderer.domElement);
      threeRef.current = null;
    };
  }, []);

  // Per-diagram objects: disks and the final boundary.
  useEffect(() => {
    const three = threeRef.current;
    if (!three) return;
    const { diskGroup, world } = three;
    diskGroup.children.forEach((c) => {
      if (c instanceof THREE.Mesh) c.geometry.dispose();
    });
    diskGroup.clear();
    if (three.boundary) {
      world.remove(three.boundary);
      three.boundary.geometry.dispose();
      three.boundary = null;
    }
    three.userMoved = false;
    three.dynamic.children.forEach((c) => {
      if (c instanceof THREE.Mesh) c.geometry.dispose();
    });
    three.dynamic.clear();
    three.arrows.count = 0;
    if (!build) return;
    for (const circle of build.circles) {
      const geom = diskGeometry(circle.polygon, circle.orientation);
      const front = new THREE.Mesh(geom, three.frontMat);
      const back = new THREE.Mesh(geom, three.backMat);
      front.userData.height = circle.height;
      back.userData.height = circle.height;
      diskGroup.add(front, back);
    }
    const loop = boundaryCurve(build);
    const geom = writeTube(null, flatten(loop), loop.length, true, 0.045, 10);
    three.boundary = new THREE.Mesh(geom, three.boundaryMat);
    world.add(three.boundary);
  }, [build]);

  // Per-frame objects: stage curves, arrows, bands, disk heights and fades.
  useEffect(() => {
    const three = threeRef.current;
    if (!three || !build) return;
    const { dynamic, tubeMats } = three;
    dynamic.children.forEach((c) => {
      if (c instanceof THREE.Mesh) c.geometry.dispose();
    });
    dynamic.clear();

    const lift = liftAt(t);
    const diskOpacity = diskOpacityAt(t);
    const growth = bandGrowthAt(t);
    const finish = finishAt(t);
    three.tilt = cameraTiltAt(t);

    three.frontMat.opacity = diskOpacity;
    three.backMat.opacity = diskOpacity;
    const opaque = diskOpacity > 0.999;
    three.frontMat.transparent = !opaque;
    three.backMat.transparent = !opaque;
    three.frontMat.depthWrite = opaque;
    three.backMat.depthWrite = opaque;
    three.diskGroup.visible = diskOpacity > 0.001;
    three.diskGroup.children.forEach((m) => {
      m.position.z = lift * (m.userData.height as number);
    });

    const material = (color: string) => {
      let m = tubeMats.get(color);
      if (!m) {
        m = new THREE.MeshStandardMaterial({
          color,
          emissive: color,
          emissiveIntensity: 0.35,
          roughness: 0.4,
          transparent: true,
        });
        tubeMats.set(color, m);
      }
      return m;
    };
    tubeMats.forEach((m) => {
      m.opacity = 1 - finish;
    });

    const marks: ArrowMark[] = [];
    if (finish < 0.999) {
      for (const c of curves) {
        const color = c.circle === null ? KNOT_COLOR : circleColor(c.circle);
        const geom = writeTube(null, flatten(c.points), c.points.length, true, 0.04, 8);
        dynamic.add(new THREE.Mesh(geom, material(color)));
        if (finish < 0.5) marks.push(...arrowsAlong(c.points, color, 2.2, c.circle === null ? 8 : 4));
      }
    }
    if (finish > 0.5) {
      marks.push(...arrowsAlong(boundaryCurve(build), '#ffffff', 2.2, 8));
    }

    if (growth > 0) {
      const half = growth / 2;
      for (let c = 0; c < build.invariants.crossings; c++) {
        for (const [u0, u1] of [
          [0, half],
          [1 - half, 1],
        ] as const) {
          const grid = bandGrid(build, c, u0, u1, 10, 8);
          const geom = bandGeometry(grid.points, grid.sRes, grid.uRes);
          dynamic.add(new THREE.Mesh(geom, three.bandFront), new THREE.Mesh(geom, three.bandBack));
        }
      }
    }

    three.boundaryMat.opacity = finish;
    if (three.boundary) three.boundary.visible = finish > 0.001;

    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    three.arrows.count = Math.min(marks.length, 96);
    marks.slice(0, 96).forEach((mk, i) => {
      dummy.position.set(mk.p[0], mk.p[1], mk.p[2]);
      dummy.lookAt(mk.p[0] + mk.dir[0], mk.p[1] + mk.dir[1], mk.p[2] + mk.dir[2]);
      dummy.updateMatrix();
      three.arrows.setMatrixAt(i, dummy.matrix);
      three.arrows.setColorAt(i, color.set(mk.color));
    });
    three.arrows.instanceMatrix.needsUpdate = true;
    if (three.arrows.instanceColor) three.arrows.instanceColor.needsUpdate = true;
  }, [build, curves, t]);

  const resetView = () => {
    if (threeRef.current) threeRef.current.userMoved = false;
  };

  // ---- Drawing your own diagram -------------------------------------------
  const svgRef = useRef<SVGSVGElement>(null);
  const toDiagram = (e: ReactPointerEvent<SVGSVGElement>): Vec2 | null => {
    const svg = svgRef.current;
    const ctm = svg?.getScreenCTM();
    if (!svg || !ctm) return null;
    const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse());
    return { x: pt.x, y: -pt.y };
  };
  const onPointerDown = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (!drawing) return;
    const p = toDiagram(e);
    if (!p) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setStroke([p]);
    setDrawError(null);
  };
  const onPointerMove = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (!drawing || stroke.length === 0) return;
    const p = toDiagram(e);
    if (!p) return;
    const last = stroke[stroke.length - 1];
    if (Math.hypot(p.x - last.x, p.y - last.y) > 0.02) setStroke((s) => [...s, p]);
  };
  const onPointerUp = () => {
    if (!drawing || stroke.length === 0) return;
    const pts = stroke;
    setStroke([]);
    try {
      const clean = cleanStroke(pts);
      const candidate: DiagramCurve = { points: clean };
      const diagram = analyzeCurve(candidate);
      const problem = diagramProblem(diagram);
      if (problem) {
        setDrawError(problem);
        return;
      }
      setCustomCurve(candidate);
      setPresetId('custom');
      setFlips([]);
      setDrawing(false);
      setT(0);
      setPlaying(false);
    } catch (err) {
      setDrawError(err instanceof DiagramError ? err.message : 'Could not read that loop. Try again.');
    }
  };

  // ---- 2D diagram rendering -----------------------------------------------
  const path2D = (pts: readonly (Vec2 | Vec3)[], closed: boolean) =>
    pts
      .map((p, i) => {
        const x = Array.isArray(p) ? p[0] : (p as Vec2).x;
        const y = Array.isArray(p) ? p[1] : (p as Vec2).y;
        return `${i === 0 ? 'M' : 'L'}${x.toFixed(3)} ${(-y).toFixed(3)}`;
      })
      .join(' ') + (closed ? ' Z' : '');

  const n = build?.invariants.crossings ?? 0;
  const growth = bandGrowthAt(t);
  const showCrossingControls = !!build && !drawing && t < SMOOTH_START + 0.02;
  const arrows2D = curves.flatMap((c) =>
    arrowsAlong(c.points, c.circle === null ? KNOT_COLOR : circleColor(c.circle), 2.2, c.circle === null ? 8 : 4),
  );
  const caption = build ? stageCaption(t, build) : null;
  const stageIndex = STAGES.reduce((best, s, i) => (t >= s.t - 1e-6 ? i : best), 0);

  return (
    <DemoFrame>
      <div className="grid gap-px bg-border md:grid-cols-[2fr_3fr]">
        {/* 2D diagram */}
        <div className="relative select-none" style={{ background: BG_CSS }}>
          <div className="pointer-events-none absolute left-3 top-2 text-xs text-slate-400">
            {drawing ? 'Draw one closed loop that crosses itself' : 'Diagram'}
          </div>
          <svg
            ref={svgRef}
            viewBox={`${-VIEW} ${-VIEW} ${2 * VIEW} ${2 * VIEW}`}
            className={`block h-[300px] w-full touch-none sm:h-[380px] ${drawing ? 'cursor-crosshair' : ''}`}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            role="img"
            aria-label="Knot diagram and its Seifert circles"
          >
            {drawing ? (
              <>
                <rect x={-VIEW} y={-VIEW} width={2 * VIEW} height={2 * VIEW} fill="transparent" />
                {stroke.length > 1 && (
                  <path d={path2D(stroke, false)} fill="none" stroke={KNOT_COLOR} strokeWidth={0.04} strokeLinecap="round" strokeLinejoin="round" />
                )}
                {stroke.length === 0 && (
                  <text x={0} y={0} textAnchor="middle" fontSize={0.16} fill="#94a3b8">
                    Press and drag; lift to finish.
                  </text>
                )}
              </>
            ) : (
              build &&
              mounted && (
                <>
                  {growth > 0 &&
                    Array.from({ length: n }, (_, c) => (
                      <path
                        key={`band-${c}`}
                        d={path2D(bandOutline(build, c), true)}
                        fill={FRONT_COLOR}
                        fillOpacity={0.55 * growth}
                        stroke="none"
                      />
                    ))}
                  {curves.map((c, i) => (
                    <path
                      key={i}
                      d={path2D(c.points, true)}
                      fill="none"
                      stroke={c.circle === null ? KNOT_COLOR : circleColor(c.circle)}
                      strokeWidth={0.045}
                      strokeLinejoin="round"
                    />
                  ))}
                  {/* Over-strands drawn on top with a halo, so the under-strand shows a gap. */}
                  {build.diagram.crossings.map((cr, c) => {
                    if (smoothingAt(t, c, n) >= 0.5) return null;
                    const over = cr.passages.find((p) => build.diagram.passages[p].over)!;
                    const [a, b] = passageSegment(build, over);
                    const d = `M${a.x} ${-a.y} L${b.x} ${-b.y}`;
                    return (
                      <g key={`x-${c}`}>
                        <path d={d} stroke={BG_CSS} strokeWidth={0.17} strokeLinecap="butt" />
                        <path d={d} stroke={KNOT_COLOR} strokeWidth={0.045} strokeLinecap="round" />
                      </g>
                    );
                  })}
                  {arrows2D.map((a, i) => {
                    const ang = (Math.atan2(-a.dir[1], a.dir[0]) * 180) / Math.PI;
                    return (
                      <path
                        key={`a-${i}`}
                        d="M0.11 0 L-0.07 0.075 L-0.07 -0.075 Z"
                        fill={a.color}
                        transform={`translate(${a.p[0]} ${-a.p[1]}) rotate(${ang})`}
                      />
                    );
                  })}
                  {showCrossingControls &&
                    build.diagram.crossings.map((cr, c) => (
                      <g key={`c-${c}`} className="cursor-pointer" onClick={() => toggleFlip(c)}>
                        <title>{`Crossing ${c + 1} (sign ${cr.sign > 0 ? '+' : '−'}): click to switch over and under`}</title>
                        <circle cx={cr.point.x} cy={-cr.point.y} r={0.2} fill="transparent" stroke="#a78bfa" strokeOpacity={0.45} strokeWidth={0.015} />
                        <text
                          x={cr.point.x + 0.2}
                          y={-cr.point.y - 0.16}
                          fontSize={0.17}
                          fill={cr.sign > 0 ? '#86efac' : '#fda4af'}
                          className="select-none"
                        >
                          {cr.sign > 0 ? '+' : '−'}
                        </text>
                      </g>
                    ))}
                </>
              )
            )}
          </svg>
        </div>

        {/* 3D surface */}
        <div className="relative" style={{ background: BG_CSS }}>
          <div className="pointer-events-none absolute left-3 top-2 z-10 text-xs text-slate-400">
            Surface in 3D · drag to rotate
          </div>
          <button
            type="button"
            onClick={resetView}
            className="absolute right-2 top-2 z-10 rounded-md bg-white/10 px-2 py-1 text-xs text-slate-200 hover:bg-white/20"
          >
            Reset view
          </button>
          <div ref={mountRef} className="h-[320px] w-full sm:h-[380px]" />
        </div>
      </div>

      <DemoControls>
        <div className="space-y-2">
          <div className="text-xs text-muted-foreground">Knot diagram</div>
          <div className="flex flex-wrap items-center gap-2">
            <OptionGroup
              aria-label="Knot diagram"
              options={[
                ...DIAGRAM_PRESETS.map((p) => ({ value: p.id, label: p.label })),
                ...(customCurve ? [{ value: 'custom', label: 'Your drawing' }] : []),
              ]}
              value={drawing ? '' : presetId}
              onValueChange={choosePreset}
            />
            <ToggleButton
              pressed={drawing}
              onPressedChange={(on) => {
                setDrawing(on);
                setStroke([]);
                setDrawError(null);
                setPlaying(false);
                setT(0);
              }}
            >
              <Pencil className="h-4 w-4" /> Draw your own
            </ToggleButton>
            {flips.length > 0 && (
              <ActionButton onClick={() => setFlips([])}>
                <Undo2 className="h-4 w-4" /> Undo crossing switches
              </ActionButton>
            )}
          </div>
          {drawError && <p className="text-sm text-rose-400">{drawError}</p>}
          {error && <p className="text-sm text-rose-400">{error}</p>}
        </div>

        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <ActionButton primary onClick={togglePlay} disabled={!build || drawing}>
              {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              {playing ? 'Pause' : t >= T_END - 1e-3 ? 'Replay' : 'Run the algorithm'}
            </ActionButton>
            <OptionGroup
              aria-label="Jump to stage"
              options={STAGES.map((s, i) => ({ value: i, label: s.label }))}
              value={stageIndex}
              onValueChange={(i) => {
                setPlaying(false);
                setT(STAGES[i].t);
              }}
            />
            <ActionButton
              onClick={() => {
                setPlaying(false);
                setT(0);
              }}
              aria-label="Back to the start"
            >
              <RotateCcw className="h-4 w-4" />
            </ActionButton>
          </div>
          <RangeInput
            min={0}
            max={T_END}
            step={0.01}
            value={t}
            onChange={(e) => {
              setPlaying(false);
              setT(parseFloat(e.target.value));
            }}
            aria-label="Algorithm timeline"
            className="w-full"
            disabled={!build || drawing}
          />
        </div>

        {caption && (
          <DemoCallout>
            <span className="font-semibold">{caption.title}.</span> {caption.text}
          </DemoCallout>
        )}

        {build && verdict && (
          <>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
              <DemoStat value={build.invariants.crossings} label="crossings n" />
              <DemoStat value={build.invariants.circles} label="Seifert circles s" />
              <DemoStat value={build.invariants.euler} label="χ = s − n" />
              <DemoStat value={build.invariants.genus} label="surface genus (n − s + 1)/2" />
              <DemoStat value={verdict.bound} label="knot genus ≥ (from Δ)" />
            </div>
            <DemoCallout tone={verdict.minimal === 'no' ? 'rose' : verdict.minimal === 'yes' ? 'emerald' : 'amber'}>
              <p>
                Alexander polynomial Δ(t) = <span className="font-mono">{formatAlexander(build.alexander)}</span>, so this
                is {verdict.identity}
                {verdict.knotGenus !== null && <>, whose genus is {verdict.knotGenus}</>}.
              </p>
              <p className="mt-1">
                {verdict.minimal === 'yes' &&
                  (build.invariants.genus === verdict.bound
                    ? `Half the span of Δ says the knot's genus is at least ${verdict.bound}, and this surface has genus ${build.invariants.genus}, so it is a minimal Seifert surface.`
                    : `This surface has the knot's genus, ${build.invariants.genus}: it is minimal.`)}
                {verdict.minimal === 'no' &&
                  `This surface has genus ${build.invariants.genus}, more than the knot needs. Seifert's algorithm always gives an orientable surface, but not always the simplest one: the result depends on the diagram.`}
                {verdict.minimal === 'unknown' &&
                  `This surface has genus ${build.invariants.genus}. Δ only shows the knot's genus is at least ${verdict.bound}, so this surface may or may not be minimal.`}
              </p>
            </DemoCallout>
            <DemoNote>
              Writhe (sum of crossing signs) {build.invariants.writhe}. PD code:{' '}
              <span className="font-mono">
                {n === 0 ? 'none (no crossings)' : pdCode(build.diagram).map((x) => `X[${x.join(',')}]`).join(' ')}
              </span>
            </DemoNote>
          </>
        )}
      </DemoControls>
    </DemoFrame>
  );
}
