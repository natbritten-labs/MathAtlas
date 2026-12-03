'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Pause, Play, RotateCcw } from 'lucide-react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoStat,
  LabeledSlider,
  OptionGroup,
  ToggleButton,
} from '@/components/shared/DemoControls';
import {
  fiberGenus,
  fiberMesh,
  monodromyOrder,
  rotatePages,
  torusKnotCurve,
  type TorusKnotType,
} from '@/lib/topology/milnorFiber';
import { observeVisibility, writeTube } from './tube';

const KNOTS: { id: string; label: string; name: string; knot: TorusKnotType }[] = [
  { id: 'trefoil', label: 'Trefoil 3₁', name: 'trefoil, the (2, 3) torus knot', knot: { p: 2, q: 3 } },
  { id: 'cinquefoil', label: 'Cinquefoil 5₁', name: 'cinquefoil, the (2, 5) torus knot', knot: { p: 2, q: 5 } },
  { id: '8_19', label: 'T(3, 4) = 8₁₉', name: '(3, 4) torus knot 8₁₉', knot: { p: 3, q: 4 } },
];

const BG = 0x0a0a1a;
const CLIP_RADIUS = 4.5;
const GHOSTS = 6;
/** Seconds per full turn of the pages. */
const TURN_SECONDS = 7;

/** Discards fragments far from the origin, where pages run off towards the point at infinity. */
function clipToBall(material: THREE.Material, radius: number) {
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vClipPos;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvClipPos = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vClipPos;')
      .replace('void main() {', `void main() {\n  if (length(vClipPos) > ${radius.toFixed(1)}) discard;`);
  };
}

export function FiberedKnotsExplorer() {
  const [knotId, setKnotId] = useState('trefoil');
  const [playing, setPlaying] = useState(true);
  const [showPages, setShowPages] = useState(false);
  const [angle, setAngle] = useState(0); // total page angle in radians (can exceed 2π)

  const entry = KNOTS.find((k) => k.id === knotId) ?? KNOTS[0];
  const knot = entry.knot;
  const order = monodromyOrder(knot);
  const fiber = useMemo(() => fiberMesh(knot, 80, 3.4), [knot]);

  const mountRef = useRef<HTMLDivElement>(null);
  const angleRef = useRef(0);
  const playingRef = useRef(true);
  const showPagesRef = useRef(false);
  const fiberRef = useRef(fiber);
  const knotRef = useRef(knot);
  const rebuildRef = useRef(true);

  useEffect(() => {
    playingRef.current = playing;
  }, [playing]);
  useEffect(() => {
    showPagesRef.current = showPages;
  }, [showPages]);
  useEffect(() => {
    fiberRef.current = fiber;
    knotRef.current = knot;
    rebuildRef.current = true;
    angleRef.current = 0;
    setAngle(0);
  }, [fiber, knot]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(mount.clientWidth, mount.clientHeight);
    mount.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(BG);
    const camera = new THREE.PerspectiveCamera(40, mount.clientWidth / mount.clientHeight, 0.1, 100);
    camera.position.set(4.5, 5, 7.5);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.minDistance = 3;
    controls.maxDistance = 25;

    scene.add(new THREE.HemisphereLight(0xe0e7ff, 0x1e1b4b, 0.9));
    const key = new THREE.DirectionalLight(0xffffff, 1.5);
    key.position.set(5, 8, 6);
    scene.add(key);
    const fill = new THREE.DirectionalLight(0xffffff, 0.5);
    fill.position.set(-6, -4, -5);
    scene.add(fill);

    const front = new THREE.MeshStandardMaterial({ color: '#f5b841', side: THREE.FrontSide, roughness: 0.5 });
    const back = new THREE.MeshStandardMaterial({ color: '#3b82f6', side: THREE.BackSide, roughness: 0.5 });
    const ghost = new THREE.MeshStandardMaterial({
      color: '#a78bfa',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.1,
      depthWrite: false,
      roughness: 0.6,
    });
    [front, back, ghost].forEach((m) => clipToBall(m, CLIP_RADIUS));

    let pageGeom = new THREE.BufferGeometry();
    const frontMesh = new THREE.Mesh(pageGeom, front);
    const backMesh = new THREE.Mesh(pageGeom, back);
    const page = new THREE.Group();
    page.add(frontMesh, backMesh);
    scene.add(page);
    const ghostGroup = new THREE.Group();
    scene.add(ghostGroup);
    const knotMat = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#777777', roughness: 0.3 });
    let knotMesh: THREE.Mesh | null = null;

    const dotGeom = new THREE.SphereGeometry(0.09, 20, 12);
    const dot = new THREE.Mesh(dotGeom, new THREE.MeshStandardMaterial({ color: '#f472b6', emissive: '#f472b6', emissiveIntensity: 0.5 }));
    scene.add(dot);
    const markGeom = new THREE.SphereGeometry(0.06, 14, 10);
    const markMat = new THREE.MeshStandardMaterial({ color: '#f9a8d4', emissive: '#f472b6', emissiveIntensity: 0.3 });
    const marks = new THREE.InstancedMesh(markGeom, markMat, 32);
    marks.count = 0;
    scene.add(marks);
    const trailMax = 4000;
    const trailGeom = new THREE.BufferGeometry();
    trailGeom.setAttribute('position', new THREE.BufferAttribute(new Float32Array(trailMax * 3), 3));
    const trail = new THREE.Line(trailGeom, new THREE.LineBasicMaterial({ color: '#f472b6', transparent: true, opacity: 0.55 }));
    scene.add(trail);

    let base: Float32Array = new Float32Array(0);
    let moved: Float32Array = new Float32Array(0);
    let tracer: Float32Array = new Float32Array(3);

    const rebuild = () => {
      const f = fiberRef.current;
      const k = knotRef.current;
      base = f.positions;
      moved = new Float32Array(base.length);
      // Buffer sizes cannot change once uploaded, so start a fresh geometry.
      pageGeom.dispose();
      pageGeom = new THREE.BufferGeometry();
      frontMesh.geometry = pageGeom;
      backMesh.geometry = pageGeom;
      pageGeom.setAttribute('position', new THREE.BufferAttribute(moved, 3));
      pageGeom.setIndex(new THREE.BufferAttribute(f.indices, 1));
      // Ghost pages at evenly spaced angles.
      ghostGroup.children.forEach((c) => (c as THREE.Mesh).geometry.dispose());
      ghostGroup.clear();
      for (let g = 0; g < GHOSTS; g++) {
        const pos = new Float32Array(base.length);
        rotatePages(base, pos, (2 * Math.PI * g) / GHOSTS / (k.p * k.q), k);
        const geom = new THREE.BufferGeometry();
        geom.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        geom.setIndex(new THREE.BufferAttribute(f.indices, 1));
        geom.computeVertexNormals();
        ghostGroup.add(new THREE.Mesh(geom, ghost));
      }
      // The knot.
      if (knotMesh) {
        scene.remove(knotMesh);
        knotMesh.geometry.dispose();
      }
      const curve = torusKnotCurve(k, 480);
      knotMesh = new THREE.Mesh(writeTube(null, curve, curve.length / 3, true, 0.05, 10), knotMat);
      scene.add(knotMesh);
      // Follow a point deep inside the page, far from the knot.
      let best = 0;
      let bestD = -1;
      for (let v = 0; v < base.length; v += 3 * 7) {
        let d = Infinity;
        for (let c = 0; c < curve.length; c += 3 * 4) {
          d = Math.min(d, Math.hypot(base[v] - curve[c], base[v + 1] - curve[c + 1], base[v + 2] - curve[c + 2]));
        }
        const r = Math.hypot(base[v], base[v + 1], base[v + 2]);
        if (d > bestD && r < 2.5) {
          bestD = d;
          best = v;
        }
      }
      tracer = base.slice(best, best + 3);
      // Where the point lands on page 0 after each full turn: the monodromy orbit.
      const n = k.p * k.q;
      marks.count = n;
      const tmp = new Float32Array(3);
      const m4 = new THREE.Matrix4();
      for (let j = 0; j < n; j++) {
        rotatePages(tracer, tmp, (2 * Math.PI * j) / n, k);
        marks.setMatrixAt(j, m4.makeTranslation(tmp[0], tmp[1], tmp[2]));
      }
      marks.instanceMatrix.needsUpdate = true;
      rebuildRef.current = false;
    };

    let visible = true;
    const stop = observeVisibility(mount, (v) => (visible = v));
    const ro = new ResizeObserver(() => {
      camera.aspect = mount.clientWidth / mount.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(mount.clientWidth, mount.clientHeight);
    });
    ro.observe(mount);

    let raf = 0;
    let last = performance.now();
    let frame = 0;
    let drawnAngle = NaN;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!visible) return;
      if (rebuildRef.current) {
        rebuild();
        drawnAngle = NaN;
      }
      const k = knotRef.current;
      const n = k.p * k.q;
      if (playingRef.current) {
        angleRef.current = (angleRef.current + (dt * 2 * Math.PI) / TURN_SECONDS) % (2 * Math.PI * n);
        if (++frame % 4 === 0) setAngle(angleRef.current);
      }
      const theta = angleRef.current;
      if (theta !== drawnAngle) {
        drawnAngle = theta;
        rotatePages(base, moved, theta / n, k);
        (pageGeom.getAttribute('position') as THREE.BufferAttribute).needsUpdate = true;
        pageGeom.computeVertexNormals();
        pageGeom.computeBoundingSphere();
        const p = new Float32Array(3);
        rotatePages(tracer, p, theta / n, k);
        dot.position.set(p[0], p[1], p[2]);
        // Trail: the path of the point so far in this cycle.
        const steps = Math.min(trailMax, Math.max(2, Math.ceil((theta / (2 * Math.PI)) * 160)));
        const arr = trailGeom.getAttribute('position') as THREE.BufferAttribute;
        const tmp = new Float32Array(3);
        for (let s = 0; s < steps; s++) {
          rotatePages(tracer, tmp, (theta * s) / (steps - 1) / n, k);
          arr.setXYZ(s, tmp[0], tmp[1], tmp[2]);
        }
        arr.needsUpdate = true;
        trailGeom.setDrawRange(0, steps);
      }
      ghostGroup.visible = showPagesRef.current;
      controls.update();
      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      stop();
      ro.disconnect();
      controls.dispose();
      pageGeom.dispose();
      ghostGroup.children.forEach((c) => (c as THREE.Mesh).geometry.dispose());
      knotMesh?.geometry.dispose();
      [front, back, ghost, knotMat, markMat, dot.material as THREE.Material, trail.material as THREE.Material].forEach((m) =>
        m.dispose(),
      );
      dotGeom.dispose();
      markGeom.dispose();
      trailGeom.dispose();
      renderer.dispose();
      mount.removeChild(renderer.domElement);
    };
  }, []);

  const turns = Math.floor(angle / (2 * Math.PI) + 1e-9);
  const degrees = ((angle % (2 * Math.PI)) * 180) / Math.PI;

  return (
    <DemoFrame>
      <div className="relative" style={{ background: '#0a0a1a' }}>
        <div ref={mountRef} className="h-[360px] w-full sm:h-[440px]" />
        <div className="pointer-events-none absolute left-3 top-2 text-xs text-slate-400">
          One page of the open book · drag to rotate
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup
            aria-label="Torus knot"
            options={KNOTS.map((k) => ({ value: k.id, label: k.label }))}
            value={knotId}
            onValueChange={setKnotId}
          />
          <ActionButton primary onClick={() => setPlaying((p) => !p)}>
            {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            {playing ? 'Pause' : 'Turn the pages'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              angleRef.current = 0;
              setAngle(0);
            }}
            aria-label="Back to page 0"
          >
            <RotateCcw className="h-4 w-4" />
          </ActionButton>
          <ToggleButton pressed={showPages} onPressedChange={setShowPages}>
            Show {GHOSTS} pages at once
          </ToggleButton>
        </div>
        <LabeledSlider
          label="Page angle θ = arg f (total, over all turns)"
          value={angle}
          displayValue={`${degrees.toFixed(0)}° · turn ${turns + 1} of ${order}`}
          min={0}
          max={2 * Math.PI * order}
          step={0.01}
          onValueChange={(v) => {
            setPlaying(false);
            angleRef.current = v;
            setAngle(v);
          }}
        />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={fiberGenus(knot)} label="genus of each page" />
          <DemoStat value={order} label="turns until the pink point returns" />
          <DemoStat value={turns} label="full turns so far" />
        </div>
        <DemoCallout>
          Every page is a Seifert surface for the {entry.name}, and together the pages fill all of
          space except the knot. Near θ = 180° the page swells out through the point at infinity
          and comes back from the other side. After one full turn
          the page is back where it started, but its points have moved: the pink point lands on
          the next pink mark. That map from the page to itself is the <strong>monodromy</strong>.
          For this knot it repeats after {order} turns.
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
