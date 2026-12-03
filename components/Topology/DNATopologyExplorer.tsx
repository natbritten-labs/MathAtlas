'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Pause, Play, RotateCcw, Scissors } from 'lucide-react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
} from '@/components/shared/DemoControls';
import {
  TURNS_PER_LENGTH,
  applyPassage,
  knotInvariant,
  loopLinking,
  loopWrithe,
  makeCatenane,
  makePlasmid,
  makeTrefoil,
  planStrandPassage,
  smoothLoop,
  type Passage,
} from '@/lib/topology/dnaTopology';
import { linkingNumber, ribbonFrame } from '@/lib/topology/ribbon';
import { DNA_PARAMS, refreshWrithe, relax, rodEnergy, type Rod } from '@/lib/topology/rodSim';
import { formatAlexander } from '@/lib/topology/seifert';
import { observeVisibility, writeTube } from './tube';

type Scenario = 'plasmid' | 'knot' | 'catenane';

const BG = 0x0a0a1a;
const DENSE = 12; // spline points per bead
const HELIX_RADIUS = 0.55;
const STRAND_RADIUS = 0.17;
const GROOVE = (150 * Math.PI) / 180; // angle between the two backbones (minor groove side)
const BP_PER_TURN = 10.5;
const STEPS_PER_FRAME = 10;
const MAX_RUNGS = 1100;
const STRAND_COLORS = [
  ['#60a5fa', '#f472b6'],
  ['#34d399', '#fbbf24'],
];
const RUNG_COLORS = ['#fde68a', '#a7f3d0', '#c4b5fd', '#fecaca'];

const smoothstep = (x: number) => {
  const c = Math.min(1, Math.max(0, x));
  return c * c * (3 - 2 * c);
};

interface EnzymeEvent {
  kind: 'topo1' | 'topo2';
  time: number;
  // Type I
  site?: number; // dense index of the nick
  delta?: number; // change in Lk
  // Type II
  plan?: Passage;
  base?: Float64Array;
  lastWr?: number;
  done?: boolean;
}

interface Readout {
  lk: number | null;
  tw: number;
  wr: number;
  gauss: number | null;
  bend: number;
  twistEnergy: number;
  knot: { alexander: number[]; crossings: number } | null;
  linking: number | null;
  status: string;
  canTopo2: boolean;
  busy: boolean;
}

const LK0 = Math.round(96 * TURNS_PER_LENGTH);
/** How far apart two segments may be for topoisomerase II to bring them together. */
const REACH: Record<Scenario, number> = { plasmid: 4.5, knot: 10, catenane: 8 };

function makeRod(s: Scenario, dLk: number): Rod {
  if (s === 'plasmid') return makePlasmid(dLk);
  if (s === 'knot') return makeTrefoil();
  return makeCatenane();
}

const SCENARIO_TEXT: Record<Scenario, string> = {
  plasmid:
    'A covalently closed minicircle. While both strands are intact its linking number cannot change, so the excess twist relaxes by coiling the axis up: twist turns into writhe.',
  knot: 'A nicked circle tied in a trefoil. No amount of wiggling unties it: one segment has to pass through another.',
  catenane:
    'Two nicked circles linked once, as daughter DNA molecules are after replication. They must be unlinked before the cell divides.',
};

export function DNATopologyExplorer() {
  const [scenario, setScenario] = useState<Scenario>('plasmid');
  const [dLk, setDLk] = useState(-4);
  const [playing, setPlaying] = useState(true);
  const [readout, setReadout] = useState<Readout | null>(null);

  const mountRef = useRef<HTMLDivElement>(null);
  const rodRef = useRef<Rod>(makePlasmid(-4));
  const scenarioRef = useRef<Scenario>('plasmid');
  const playingRef = useRef(true);
  const eventRef = useRef<EnzymeEvent | null>(null);
  const phaseRef = useRef(0);
  const statusRef = useRef('');

  useEffect(() => {
    playingRef.current = playing;
  }, [playing]);

  const reset = useCallback((s: Scenario, d: number) => {
    rodRef.current = makeRod(s, d);
    scenarioRef.current = s;
    eventRef.current = null;
    phaseRef.current = 0;
    statusRef.current = '';
  }, []);

  const chooseScenario = (s: Scenario) => {
    setScenario(s);
    reset(s, dLk);
    // Knotted and linked circles are shown as they float in solution; relaxing
    // them all the way would only squash them flat.
    setPlaying(s === 'plasmid');
  };

  const changeDLk = (v: number) => {
    setDLk(v);
    if (eventRef.current) return;
    const loop = rodRef.current.loops[0];
    if (scenarioRef.current === 'plasmid' && loop) {
      loop.dLk = v;
      rodRef.current.dt = 0.04;
      setPlaying(true);
    }
  };

  const startTopo1 = () => {
    const rod = rodRef.current;
    const loop = rod.loops[0];
    if (eventRef.current || scenarioRef.current !== 'plasmid' || !loop.dLk) return;
    // The enzyme binds where the DNA is most exposed: the point farthest from the centre.
    const pts = smoothLoop(rod, 0, DENSE);
    const M = pts.length / 3;
    let cx = 0, cy = 0, cz = 0;
    for (let i = 0; i < M; i++) {
      cx += pts[3 * i];
      cy += pts[3 * i + 1];
      cz += pts[3 * i + 2];
    }
    cx /= M;
    cy /= M;
    cz /= M;
    let site = 0;
    let far = -1;
    for (let i = 0; i < M; i++) {
      const d = Math.hypot(pts[3 * i] - cx, pts[3 * i + 1] - cy, pts[3 * i + 2] - cz);
      if (d > far) {
        far = d;
        site = i;
      }
    }
    eventRef.current = { kind: 'topo1', time: 0, site, delta: -Math.sign(loop.dLk) };
  };

  const startTopo2 = () => {
    if (eventRef.current) return;
    const rod = rodRef.current;
    const s = scenarioRef.current;
    const plan = planStrandPassage(rod, s === 'knot' ? 'unknot' : s === 'catenane' ? 'unlink' : 'any', REACH[s]);
    if (!plan) return;
    eventRef.current = {
      kind: 'topo2',
      time: 0,
      plan,
      base: rod.pos.slice(),
      lastWr: s === 'plasmid' ? loopWrithe(rod, 0) : 0,
    };
  };

  // ---- Three.js -----------------------------------------------------------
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
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.5, 400);
    camera.position.set(0, 18, 46);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.6;
    controls.minDistance = 10;
    controls.maxDistance = 140;
    let userMoved = false;
    controls.addEventListener('start', () => {
      userMoved = true;
      controls.autoRotate = false;
    });

    scene.add(new THREE.HemisphereLight(0xe0e7ff, 0x1e1b4b, 0.9));
    const key = new THREE.DirectionalLight(0xffffff, 1.5);
    key.position.set(20, 40, 30);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0x93c5fd, 0.5);
    rim.position.set(-30, -10, -20);
    scene.add(rim);

    const strandMats = STRAND_COLORS.map((pair) =>
      pair.map(
        (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.35, metalness: 0.1, emissive: c, emissiveIntensity: 0.12 }),
      ),
    );
    const strandMeshes: THREE.Mesh[][] = [];
    const rungGeom = new THREE.CylinderGeometry(1, 1, 1, 6);
    const rungs = new THREE.InstancedMesh(rungGeom, new THREE.MeshStandardMaterial({ roughness: 0.6 }), MAX_RUNGS);
    rungs.count = 0;
    scene.add(rungs);
    {
      const color = new THREE.Color();
      let seed = 7;
      for (let i = 0; i < MAX_RUNGS; i++) {
        seed = (seed * 16807) % 2147483647;
        rungs.setColorAt(i, color.set(RUNG_COLORS[seed % 4]));
      }
    }
    const enzymeGeom = new THREE.SphereGeometry(1, 32, 16);
    const enzymeMat = new THREE.MeshStandardMaterial({
      color: '#f59e0b',
      emissive: '#f59e0b',
      emissiveIntensity: 0.35,
      transparent: true,
      opacity: 0.5,
      roughness: 0.3,
      depthWrite: false,
    });
    const enzyme = new THREE.Mesh(enzymeGeom, enzymeMat);
    enzyme.visible = false;
    scene.add(enzyme);

    let visible = true;
    const stopObserving = observeVisibility(mount, (v) => {
      visible = v;
    });
    const ro = new ResizeObserver(() => {
      const w = mount.clientWidth;
      const h = mount.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    ro.observe(mount);

    const center = new THREE.Vector3();
    let radius = 20;
    let frame = 0;
    let last = performance.now();
    let raf = 0;
    let gaussCache: number | null = null;
    let knotCache: Readout['knot'] = null;
    let linkCache: number | null = null;
    let drift: { rod: Rod; dir: number[]; mover: number } | null = null;
    const dummy = new THREE.Object3D();
    const up = new THREE.Vector3(0, 1, 0);
    const dirV = new THREE.Vector3();

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!visible) return;
      frame++;
      const rod = rodRef.current;
      const sc = scenarioRef.current;
      const ev = eventRef.current;

      // ---- Physics or enzyme ------------------------------------------------
      let extraAngle: ((i: number) => number) | undefined;
      const gaps: { loop: number; center: number; width: number; amount: number; both: boolean }[] = [];
      let enzymeAt: THREE.Vector3 | null = null;
      let enzymeScale = 0;
      let lkUndefined = false;
      const M0 = rod.loops[0].count * DENSE;

      if (ev) {
        ev.time += dt;
        const t = ev.time;
        if (ev.kind === 'topo1') {
          const site = ev.site!;
          const delta = ev.delta!;
          const W = M0 / 6;
          const offset = (i: number) => (((i - site) % M0) + M0) % M0;
          const hLoc = (i: number) => {
            const o = offset(i);
            return o < W ? 1 - smoothstep(o / W) : 0;
          };
          const hSpread = (i: number) => 1 - offset(i) / M0;
          const a = smoothstep((t - 0.8) / 1.5);
          const b = smoothstep((t - 2.7) / 1.3);
          extraAngle = (i) => -2 * Math.PI * delta * ((1 - b) * a * hLoc(i) + b * hSpread(i));
          const open = smoothstep((t - 0.5) / 0.3) * (1 - smoothstep((t - 2.3) / 0.4));
          gaps.push({ loop: 0, center: site, width: 6, amount: open, both: false });
          lkUndefined = open > 0.01;
          enzymeScale = 2.3 * smoothstep(t / 0.5) * (1 - smoothstep((t - 2.4) / 0.5));
          enzymeMat.color.set('#f59e0b');
          enzymeMat.emissive.set('#f59e0b');
          statusRef.current =
            t < 0.8
              ? 'Topoisomerase I binds and cuts one strand.'
              : t < 2.3
                ? 'The cut strand swivels once around the intact one…'
                : t < 2.7
                  ? '…and is sealed again: Lk has changed by exactly one.'
                  : 'The new twist spreads along the circle, and the shape relaxes.';
          if (t >= 4.0) {
            rod.loops[0].dLk = (rod.loops[0].dLk ?? 0) + delta;
            phaseRef.current -= (2 * Math.PI * delta * site) / M0;
            setDLk(rod.loops[0].dLk);
            rod.dt = 0.04;
            eventRef.current = null;
            statusRef.current = `Topoisomerase I changed Lk by ${delta > 0 ? '+1' : '−1'}.`;
          }
        } else {
          const plan = ev.plan!;
          const f = smoothstep((t - 0.8) / 1.6);
          applyPassage(rod, ev.base!, plan, f);
          refreshWrithe(rod);
          const gateLoop = rod.loops.findIndex((l) => plan.gate >= l.start && plan.gate < l.start + l.count);
          const gateLocal = plan.gate - rod.loops[gateLoop].start;
          const open = smoothstep((t - 0.5) / 0.3) * (1 - smoothstep((t - 2.4) / 0.4));
          gaps.push({ loop: gateLoop, center: gateLocal * DENSE, width: 9, amount: open, both: true });
          lkUndefined = sc === 'plasmid' && open > 0.01;
          enzymeAt = new THREE.Vector3(rod.pos[3 * plan.gate], rod.pos[3 * plan.gate + 1], rod.pos[3 * plan.gate + 2]);
          enzymeScale = 2.6 * smoothstep(t / 0.5) * (1 - smoothstep((t - 2.8) / 0.4));
          enzymeMat.color.set('#fb7185');
          enzymeMat.emissive.set('#fb7185');
          if (sc === 'plasmid') {
            // The writhe jumps by ±2 as one double helix passes through the other;
            // the twist does not change, so Lk jumps with it.
            const wr = loopWrithe(rod, 0);
            const jump = Math.round(wr - (ev.lastWr ?? wr));
            if (Math.abs(jump) >= 2 && rod.loops[0].dLk !== null) {
              rod.loops[0].dLk += jump;
              setDLk(rod.loops[0].dLk);
            }
            ev.lastWr = wr;
          }
          statusRef.current =
            t < 0.8
              ? 'Topoisomerase II grabs one double helix and cuts both of its strands.'
              : t < 2.4
                ? 'A second double helix is passed through the gap…'
                : 'The gap is resealed.';
          if (t >= 3.2) {
            rod.vel.fill(0);
            rod.dt = 0.02;
            eventRef.current = null;
            if (sc === 'plasmid') statusRef.current = 'Strand passage switched a crossing: Lk changed by 2.';
            if (sc !== 'plasmid') {
              playingRef.current = true;
              setPlaying(true);
            }
            if (sc === 'knot') {
              const inv = knotInvariant(smoothLoop(rod, 0, 2));
              knotCache = inv;
              statusRef.current =
                inv && inv.alexander.length === 1 ? 'One strand passage, and the knot is untied.' : 'The passage changed a crossing.';
            }
            if (sc === 'catenane') {
              linkCache = loopLinking(rod, 0, 1);
              const unlinked = Math.abs(linkCache) < 0.5;
              const len = Math.hypot(...plan.shift) || 1;
              const mover = rod.loops.findIndex(
                (l) => plan.transported >= l.start && plan.transported < l.start + l.count,
              );
              drift = unlinked ? { rod, dir: plan.shift.map((x) => x / len), mover } : null;
              statusRef.current = unlinked ? 'Unlinked: the two circles can now separate.' : 'The passage changed a crossing.';
            }
          }
        }
      } else if (playingRef.current) {
        const dr = drift;
        if (sc === 'catenane' && dr && dr.rod === rod) {
          rod.extra = (r, F) => {
            // Unlinked circles drift apart, each continuing the way the enzyme
            // moved it (in the cell they are pulled to opposite poles).
            const c = r.loops.map((l) => {
              const v = [0, 0, 0];
              for (let i = l.start; i < l.start + l.count; i++) for (let k = 0; k < 3; k++) v[k] += r.pos[3 * i + k] / l.count;
              return v;
            });
            if (Math.hypot(c[1][0] - c[0][0], c[1][1] - c[0][1], c[1][2] - c[0][2]) > 32) return;
            r.loops.forEach((l, li) => {
              const s = (li === dr.mover ? 1 : -1) * 0.02;
              for (let i = l.start; i < l.start + l.count; i++) for (let k = 0; k < 3; k++) F[3 * i + k] += s * dr.dir[k];
            });
          };
        } else rod.extra = undefined;
        relax(rod, DNA_PARAMS, STEPS_PER_FRAME);
      }
      if (drift && drift.rod !== rod) drift = null;

      // ---- Geometry ---------------------------------------------------------
      // Centre the view on the DNA.
      const P = rod.pos;
      const nb = P.length / 3;
      let mx = 0, my = 0, mz = 0;
      for (let i = 0; i < nb; i++) {
        mx += P[3 * i];
        my += P[3 * i + 1];
        mz += P[3 * i + 2];
      }
      center.lerp(new THREE.Vector3(mx / nb, my / nb, mz / nb), 0.08);
      let rmax = 0;
      for (let i = 0; i < nb; i++) {
        rmax = Math.max(rmax, Math.hypot(P[3 * i] - center.x, P[3 * i + 1] - center.y, P[3 * i + 2] - center.z));
      }
      radius += (rmax + 4 - radius) * 0.05;

      let rungCount = 0;
      let tw = 0;
      let wr = 0;
      rod.loops.forEach((loop, li) => {
        const pts = smoothLoop(rod, li, DENSE);
        const M = pts.length / 3;
        const nicked = loop.dLk === null;
        const turns = nicked ? loop.count * rod.bond * TURNS_PER_LENGTH : 0;
        let fr;
        if (nicked) {
          fr = ribbonFrame(pts, 0, { fixedTwist: turns, wr: 0 });
        } else {
          wr = loopWrithe(rod, li);
          fr = ribbonFrame(pts, LK0 + (loop.dLk ?? 0), { wr, phase: phaseRef.current, extraAngle });
          tw = fr.tw;
        }
        const A = new Float32Array(M * 3);
        const B = new Float32Array(M * 3);
        const cg = Math.cos(GROOVE);
        const sg = Math.sin(GROOVE);
        for (let i = 0; i < M; i++) {
          const ux = fr.normals[3 * i], uy = fr.normals[3 * i + 1], uz = fr.normals[3 * i + 2];
          const tx = fr.tangents[3 * i], ty = fr.tangents[3 * i + 1], tz = fr.tangents[3 * i + 2];
          const vx = ty * uz - tz * uy, vy = tz * ux - tx * uz, vz = tx * uy - ty * ux;
          const x = pts[3 * i] - center.x, y = pts[3 * i + 1] - center.y, z = pts[3 * i + 2] - center.z;
          A[3 * i] = x + HELIX_RADIUS * ux;
          A[3 * i + 1] = y + HELIX_RADIUS * uy;
          A[3 * i + 2] = z + HELIX_RADIUS * uz;
          B[3 * i] = x + HELIX_RADIUS * (cg * ux + sg * vx);
          B[3 * i + 1] = y + HELIX_RADIUS * (cg * uy + sg * vy);
          B[3 * i + 2] = z + HELIX_RADIUS * (cg * uz + sg * vz);
        }
        const gapFactor = (i: number, strand: 0 | 1) => {
          let r = 1;
          for (const g of gaps) {
            if (g.loop !== li || (strand === 1 && !g.both)) continue;
            const o = Math.abs(((((i - g.center) % M) + M + M / 2) % M) - M / 2);
            if (o < g.width) r = Math.min(r, 1 - g.amount * (1 - smoothstep((o - g.width * 0.6) / (g.width * 0.4))));
          }
          // A nicked circle shows its nick.
          if (nicked && strand === 0) {
            const o = Math.min(i, M - i);
            if (o < 3) r = Math.min(r, smoothstep((o - 1.5) / 1.5));
          }
          return r;
        };
        if (!strandMeshes[li]) {
          strandMeshes[li] = strandMats[li % strandMats.length].map((m) => {
            const mesh = new THREE.Mesh(new THREE.BufferGeometry(), m);
            scene.add(mesh);
            return mesh;
          });
        }
        [A, B].forEach((S, k) => {
          const mesh = strandMeshes[li][k];
          mesh.visible = true;
          mesh.geometry = writeTube(mesh.geometry, S, M, true, (i) => STRAND_RADIUS * gapFactor(i, k as 0 | 1), 6);
        });

        // Base pairs.
        const pairs = Math.round(BP_PER_TURN * (nicked ? turns : LK0 + (loop.dLk ?? 0) - wr));
        for (let k = 0; k < pairs && rungCount < MAX_RUNGS; k++) {
          const i = Math.floor(((k + 0.5) * M) / pairs) % M;
          if (gapFactor(i, 0) < 0.9 || gapFactor(i, 1) < 0.9) continue;
          const ax = A[3 * i], ay = A[3 * i + 1], az = A[3 * i + 2];
          dirV.set(B[3 * i] - ax, B[3 * i + 1] - ay, B[3 * i + 2] - az);
          const len = dirV.length();
          dummy.position.set(ax + dirV.x / 2, ay + dirV.y / 2, az + dirV.z / 2);
          dummy.quaternion.setFromUnitVectors(up, dirV.normalize());
          dummy.scale.set(0.07, Math.max(0.01, len - 2 * STRAND_RADIUS), 0.07);
          dummy.updateMatrix();
          rungs.setMatrixAt(rungCount++, dummy.matrix);
        }

        // Occasional independent check: linking of a backbone strand with the axis.
        if (!nicked && !lkUndefined && frame % 40 === 1) {
          const axis = new Float64Array((M / 4) * 3);
          for (let i = 0; i < M / 4; i++) {
            axis[3 * i] = pts[12 * i] - center.x;
            axis[3 * i + 1] = pts[12 * i + 1] - center.y;
            axis[3 * i + 2] = pts[12 * i + 2] - center.z;
          }
          const strand = new Float64Array((M / 2) * 3);
          for (let i = 0; i < M / 2; i++) strand.set([A[6 * i], A[6 * i + 1], A[6 * i + 2]], 3 * i);
          gaussCache = linkingNumber(axis, strand);
        }
      });
      for (let li = rod.loops.length; li < strandMeshes.length; li++) strandMeshes[li]?.forEach((m) => (m.visible = false));
      rungs.count = rungCount;
      rungs.instanceMatrix.needsUpdate = true;

      if (enzymeScale > 0.01) {
        enzyme.visible = true;
        enzyme.scale.setScalar(enzymeScale);
        if (enzymeAt) enzyme.position.copy(enzymeAt).sub(center);
        else if (ev?.kind === 'topo1') {
          const pts = smoothLoop(rod, 0, DENSE);
          const i = ev.site!;
          enzyme.position.set(pts[3 * i] - center.x, pts[3 * i + 1] - center.y, pts[3 * i + 2] - center.z);
        }
      } else enzyme.visible = false;

      if (!userMoved) {
        const dist = (radius / Math.tan((camera.fov * Math.PI) / 360)) * 0.95;
        const dir = camera.position.clone().sub(controls.target).normalize();
        camera.position.copy(dir.multiplyScalar(Math.max(18, dist)));
      }
      controls.target.set(0, 0, 0);
      controls.update();
      renderer.render(scene, camera);

      // ---- Readouts (a few times a second) --------------------------------
      if (frame % 8 === 0) {
        if (sc === 'knot' && (frame % 48 === 0 || !knotCache)) knotCache = knotInvariant(smoothLoop(rod, 0, 2));
        if (sc === 'catenane' && (frame % 48 === 0 || linkCache === null)) linkCache = loopLinking(rod, 0, 1);
        if (sc !== 'knot') knotCache = null;
        if (sc !== 'catenane') linkCache = null;
        const energy = rodEnergy(rod, DNA_PARAMS);
        const loop0 = rod.loops[0];
        setReadout({
          lk: sc === 'plasmid' && !lkUndefined ? LK0 + (loop0.dLk ?? 0) : null,
          tw,
          wr,
          gauss: sc === 'plasmid' && !lkUndefined ? gaussCache : null,
          bend: energy.bend,
          twistEnergy: energy.twist,
          knot: knotCache,
          linking: linkCache,
          status: statusRef.current,
          canTopo2:
            !eventRef.current && planStrandPassage(rod, sc === 'catenane' ? 'unlink' : 'any', REACH[sc]) !== null,
          busy: !!eventRef.current,
        });
      }
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      stopObserving();
      ro.disconnect();
      controls.dispose();
      strandMeshes.flat().forEach((m) => m.geometry.dispose());
      strandMats.flat().forEach((m) => m.dispose());
      rungGeom.dispose();
      (rungs.material as THREE.Material).dispose();
      enzymeGeom.dispose();
      enzymeMat.dispose();
      renderer.dispose();
      mount.removeChild(renderer.domElement);
    };
  }, []);

  const r = readout;
  const busy = r?.busy ?? false;
  const energyTotal = r ? r.bend + r.twistEnergy : 0;

  return (
    <DemoFrame>
      <div className="relative" style={{ background: '#0a0a1a' }}>
        <div ref={mountRef} className="h-[360px] w-full sm:h-[460px]" />
        <div className="pointer-events-none absolute left-3 top-2 flex flex-wrap gap-3 text-xs text-slate-300">
          {(scenario === 'catenane' ? STRAND_COLORS : STRAND_COLORS.slice(0, 1)).map((pair, ci) => (
            <span key={ci} className="flex items-center gap-1">
              <span className="inline-block h-2 w-2 rounded-full" style={{ background: pair[0] }} />
              <span className="inline-block h-2 w-2 rounded-full" style={{ background: pair[1] }} />
              {scenario === 'catenane' ? `circle ${ci + 1}` : 'the two strands'}
            </span>
          ))}
          <span className="text-slate-400">drag to rotate · scroll to zoom</span>
        </div>
        {r?.status && (
          <div className="pointer-events-none absolute bottom-3 left-3 right-3 rounded-md bg-black/55 px-3 py-2 text-sm text-slate-100">
            {r.status}
          </div>
        )}
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup
            aria-label="DNA molecule"
            options={[
              { value: 'plasmid', label: 'Supercoiled circle' },
              { value: 'knot', label: 'Knotted circle' },
              { value: 'catenane', label: 'Linked circles' },
            ]}
            value={scenario}
            onValueChange={(v) => chooseScenario(v as Scenario)}
          />
          <ActionButton onClick={() => setPlaying((p) => !p)} aria-label={playing ? 'Pause' : 'Play'}>
            {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            {playing ? 'Pause' : 'Relax'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              reset(scenario, dLk);
              setPlaying(scenario === 'plasmid');
            }}
          >
            <RotateCcw className="h-4 w-4" /> Reset
          </ActionButton>
        </div>
        <p className="text-sm text-muted-foreground">{SCENARIO_TEXT[scenario]}</p>

        {scenario === 'plasmid' && (
          <LabeledSlider
            label="ΔLk = Lk − Lk₀: turns missing (−) or extra (+) when the circle was sealed"
            value={dLk}
            displayValue={`${dLk > 0 ? '+' : dLk < 0 ? '−' : ''}${Math.abs(dLk)}`}
            min={-8}
            max={8}
            step={1}
            onValueChange={changeDLk}
            disabled={busy}
          />
        )}

        <div className="flex flex-wrap gap-2">
          {scenario === 'plasmid' && (
            <ActionButton
              tone="amber"
              primary
              onClick={startTopo1}
              disabled={busy || dLk === 0}
              title={dLk === 0 ? 'Nothing to relax: ΔLk is already 0' : undefined}
            >
              <Scissors className="h-4 w-4" /> Topoisomerase I (one strand, Lk ±1)
            </ActionButton>
          )}
          <ActionButton
            tone="rose"
            primary
            onClick={startTopo2}
            disabled={busy || !r?.canTopo2}
            title={!r?.canTopo2 ? 'Needs two double helixes close together' : undefined}
          >
            <Scissors className="h-4 w-4" /> Topoisomerase II (both strands
            {scenario === 'catenane' ? ', Lk between circles ±1)' : scenario === 'plasmid' ? ', Lk ±2)' : ')'}
          </ActionButton>
        </div>

        {scenario === 'plasmid' && r && (
          <>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <DemoStat value={r.lk ?? '—'} label={r.lk === null ? 'Lk (undefined while cut)' : `linking number Lk (Lk₀ = ${LK0})`} />
              <DemoStat value={r.tw.toFixed(2)} label="twist Tw" tone="cyan" />
              <DemoStat value={r.wr.toFixed(2)} label="writhe Wr" tone="rose" />
              <DemoStat value={(r.tw + r.wr).toFixed(2)} label="Tw + Wr" tone="emerald" />
            </div>
            <div>
              <div className="mb-1 flex justify-between text-xs text-muted-foreground">
                <span>Elastic energy: bending vs twisting (model units)</span>
                <span className="font-mono">σ = ΔLk/Lk₀ = {(dLk / LK0).toFixed(2)}</span>
              </div>
              <div className="flex h-3 overflow-hidden rounded-full bg-muted">
                <div className="bg-amber-400" style={{ width: `${energyTotal ? (100 * r.bend) / energyTotal : 0}%` }} />
                <div className="bg-cyan-400" style={{ width: `${energyTotal ? (100 * r.twistEnergy) / energyTotal : 0}%` }} />
              </div>
              <div className="mt-1 flex justify-between text-[10px] text-muted-foreground">
                <span>bending {r.bend.toFixed(1)}</span>
                <span>twisting {r.twistEnergy.toFixed(1)}</span>
              </div>
            </div>
            <DemoNote>
              Wr is the Gauss double integral of the axis, computed numerically; Tw is measured from how fast the
              base pairs turn around the axis. Their sum stays at the integer Lk. As an independent check, the Gauss
              linking integral of one backbone with the axis is{' '}
              <span className="font-mono">{r.gauss === null ? '—' : r.gauss.toFixed(2)}</span>.
            </DemoNote>
          </>
        )}

        {scenario === 'knot' && r && (
          <DemoCallout tone={r.knot && r.knot.alexander.length === 1 ? 'emerald' : 'rose'}>
            {r.knot ? (
              r.knot.alexander.length === 1 ? (
                <>
                  Alexander polynomial Δ(t) = 1 with {r.knot.crossings} crossing{r.knot.crossings === 1 ? '' : 's'} in the
                  simplest view: an unknotted circle.
                </>
              ) : (
                <>
                  Alexander polynomial Δ(t) = <span className="font-mono">{formatAlexander(r.knot.alexander)}</span>{' '}
                  (computed from a projection with {r.knot.crossings} crossings): still knotted
                  {r.knot.alexander.join() === '1,-1,1' ? ', a trefoil' : ''}.
                </>
              )
            ) : (
              'Computing the knot type…'
            )}
          </DemoCallout>
        )}

        {scenario === 'catenane' && r && (
          <DemoCallout tone={r.linking !== null && Math.abs(r.linking) < 0.5 ? 'emerald' : 'rose'}>
            Linking number of the two circles (Gauss integral):{' '}
            <span className="font-mono">{r.linking === null ? '—' : (Math.abs(r.linking) < 0.005 ? 0 : r.linking).toFixed(2)}</span>
            {r.linking !== null && Math.abs(r.linking) < 0.5 ? ': unlinked.' : ': they cannot be pulled apart.'}
          </DemoCallout>
        )}
      </DemoControls>
    </DemoFrame>
  );
}
