'use client';

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { KISSING_RECORDS } from '@/lib/sphere-packing/constants';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';

// ---------------------------------------------------------------------------
// The 24-Cell
// ---------------------------------------------------------------------------
// The 24 vertices are every permutation of (±1, ±1, 0, 0). Each has length √2,
// and the closest pair of vertices is also √2 apart — so spheres of radius
// √2/2 at the origin and at all 24 vertices touch the centre, and each touches
// its eight nearest neighbours. That is the kissing number of dimension four,
// drawn exactly.
//
// The rotation is genuinely four-dimensional: two independent angles turn the
// xw and yz planes, and only then does a perspective projection drop the shape
// into three dimensions for the camera.
// ---------------------------------------------------------------------------

const SCALE = 1.9;
const EYE_W = 3.0; // 4D viewpoint distance along w
const SPHERE_RADIUS = Math.SQRT2 / 2;

type Vec4 = [number, number, number, number];

function cellVertices(): Vec4[] {
  const out: Vec4[] = [];
  for (let i = 0; i < 4; i++) {
    for (let j = i + 1; j < 4; j++) {
      for (const si of [1, -1]) {
        for (const sj of [1, -1]) {
          const v: Vec4 = [0, 0, 0, 0];
          v[i] = si;
          v[j] = sj;
          out.push(v);
        }
      }
    }
  }
  return out;
}

/** Vertex pairs at the minimum distance √2 — the 96 edges. */
function cellEdges(verts: Vec4[]): [number, number][] {
  const edges: [number, number][] = [];
  for (let i = 0; i < verts.length; i++) {
    for (let j = i + 1; j < verts.length; j++) {
      let d2 = 0;
      for (let k = 0; k < 4; k++) {
        const d = verts[i][k] - verts[j][k];
        d2 += d * d;
      }
      if (Math.abs(d2 - 2) < 1e-9) edges.push([i, j]);
    }
  }
  return edges;
}

const VERTS = cellVertices();
const EDGES = cellEdges(VERTS);

export function TwentyFourCell() {
  const containerRef = useRef<HTMLDivElement>(null);
  const animRef = useRef<number>(0);

  const [speedXW, setSpeedXW] = useState(0.35);
  const [speedYZ, setSpeedYZ] = useState(0.22);
  const [playing, setPlaying] = useState(true);
  const [showSpheres, setShowSpheres] = useState(false);

  const speedXWRef = useRef(speedXW);
  const speedYZRef = useRef(speedYZ);
  const playingRef = useRef(playing);
  const showSpheresRef = useRef(showSpheres);

  useEffect(() => { speedXWRef.current = speedXW; }, [speedXW]);
  useEffect(() => { speedYZRef.current = speedYZ; }, [speedYZ]);
  useEffect(() => { playingRef.current = playing; }, [playing]);
  useEffect(() => { showSpheresRef.current = showSpheres; }, [showSpheres]);

  const record = KISSING_RECORDS.find((r) => r.dimension === 4);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x050510);

    let width = container.clientWidth || 700;
    let height = container.clientHeight || 440;

    const camera = new THREE.PerspectiveCamera(46, width / height, 0.1, 100);
    camera.position.set(0, 3.4, 10.5);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 5;
    controls.maxDistance = 30;

    scene.add(new THREE.AmbientLight(0x3a3a68, 1.0));
    const keyLight = new THREE.DirectionalLight(0xe9d5ff, 0.8);
    keyLight.position.set(5, 8, 6);
    scene.add(keyLight);
    const fill = new THREE.PointLight(0x22d3ee, 0.9, 40);
    fill.position.set(-7, -4, -4);
    scene.add(fill);

    // ---- vertex dots ------------------------------------------------------
    const dotGeo = new THREE.SphereGeometry(0.085, 16, 12);
    const dotMats: THREE.MeshBasicMaterial[] = [];
    const dots: THREE.Mesh[] = VERTS.map(() => {
      const mat = new THREE.MeshBasicMaterial({ color: 0xa78bfa });
      dotMats.push(mat);
      const mesh = new THREE.Mesh(dotGeo, mat);
      scene.add(mesh);
      return mesh;
    });

    // ---- kissing spheres --------------------------------------------------
    const ballGeo = new THREE.SphereGeometry(1, 32, 22);
    const ballMats: THREE.MeshPhongMaterial[] = [];
    const balls: THREE.Mesh[] = VERTS.map(() => {
      const mat = new THREE.MeshPhongMaterial({
        color: 0x67e8f9,
        emissive: 0x0e7490,
        emissiveIntensity: 0.4,
        transparent: true,
        opacity: 0.22,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      ballMats.push(mat);
      const mesh = new THREE.Mesh(ballGeo, mat);
      mesh.visible = false;
      scene.add(mesh);
      return mesh;
    });

    const coreMat = new THREE.MeshPhongMaterial({
      color: 0x8b5cf6,
      emissive: 0x4c1d95,
      emissiveIntensity: 0.7,
      shininess: 70,
    });
    const coreGeo = new THREE.SphereGeometry(SPHERE_RADIUS * SCALE, 48, 32);
    const core = new THREE.Mesh(coreGeo, coreMat);
    core.visible = false;
    scene.add(core);

    const coreDotGeo = new THREE.SphereGeometry(0.13, 20, 14);
    const coreDotMat = new THREE.MeshBasicMaterial({ color: 0xf5f3ff });
    const coreDot = new THREE.Mesh(coreDotGeo, coreDotMat);
    scene.add(coreDot);

    // ---- edges ------------------------------------------------------------
    const edgePositions = new Float32Array(EDGES.length * 6);
    const edgeColors = new Float32Array(EDGES.length * 6);
    const edgeGeo = new THREE.BufferGeometry();
    edgeGeo.setAttribute('position', new THREE.BufferAttribute(edgePositions, 3));
    edgeGeo.setAttribute('color', new THREE.BufferAttribute(edgeColors, 3));
    const edgeMat = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.55,
    });
    const edgeLines = new THREE.LineSegments(edgeGeo, edgeMat);
    edgeLines.frustumCulled = false;
    scene.add(edgeLines);

    // ---- 4D state ---------------------------------------------------------
    const projected = VERTS.map(() => new THREE.Vector3());
    const depths = new Float32Array(VERTS.length);
    let angleXW = 0.4;
    let angleYZ = 0.15;

    const clock = new THREE.Clock();

    const project = () => {
      const ca = Math.cos(angleXW);
      const sa = Math.sin(angleXW);
      const cb = Math.cos(angleYZ);
      const sb = Math.sin(angleYZ);

      for (let i = 0; i < VERTS.length; i++) {
        const [x0, y0, z0, w0] = VERTS[i];
        // rotate the xw plane, then the yz plane — two independent turns
        const x = x0 * ca - w0 * sa;
        const w = x0 * sa + w0 * ca;
        const y = y0 * cb - z0 * sb;
        const z = y0 * sb + z0 * cb;

        const k = EYE_W / (EYE_W - w);
        projected[i].set(x * k * SCALE, y * k * SCALE, z * k * SCALE);
        depths[i] = k;
      }
    };

    const animate = () => {
      animRef.current = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);

      if (playingRef.current) {
        angleXW += speedXWRef.current * dt;
        angleYZ += speedYZRef.current * dt;
      }
      project();

      const spheresOn = showSpheresRef.current;
      core.visible = spheresOn;
      coreDot.visible = !spheresOn;

      for (let i = 0; i < VERTS.length; i++) {
        const k = depths[i];
        // k runs from 0.75 (far in w) to 1.5 (near in w)
        const t = THREE.MathUtils.clamp((k - 0.75) / 0.75, 0, 1);
        dots[i].position.copy(projected[i]);
        dots[i].scale.setScalar(0.7 + 0.9 * t);
        dotMats[i].color.setRGB(
          0.55 + (0.13 - 0.55) * t,
          0.36 + (0.83 - 0.36) * t,
          0.96 + (0.93 - 0.96) * t
        );
        dots[i].visible = !spheresOn;

        balls[i].visible = spheresOn;
        balls[i].position.copy(projected[i]);
        balls[i].scale.setScalar(SPHERE_RADIUS * SCALE * k);
        ballMats[i].opacity = 0.13 + 0.16 * t;
      }

      for (let e = 0; e < EDGES.length; e++) {
        const [a, b] = EDGES[e];
        const pa = projected[a];
        const pb = projected[b];
        edgePositions[e * 6] = pa.x;
        edgePositions[e * 6 + 1] = pa.y;
        edgePositions[e * 6 + 2] = pa.z;
        edgePositions[e * 6 + 3] = pb.x;
        edgePositions[e * 6 + 4] = pb.y;
        edgePositions[e * 6 + 5] = pb.z;
        const ta = THREE.MathUtils.clamp((depths[a] - 0.75) / 0.75, 0, 1);
        const tb = THREE.MathUtils.clamp((depths[b] - 0.75) / 0.75, 0, 1);
        edgeColors[e * 6] = 0.55 + (0.13 - 0.55) * ta;
        edgeColors[e * 6 + 1] = 0.36 + (0.83 - 0.36) * ta;
        edgeColors[e * 6 + 2] = 0.96 + (0.93 - 0.96) * ta;
        edgeColors[e * 6 + 3] = 0.55 + (0.13 - 0.55) * tb;
        edgeColors[e * 6 + 4] = 0.36 + (0.83 - 0.36) * tb;
        edgeColors[e * 6 + 5] = 0.96 + (0.93 - 0.96) * tb;
      }
      edgeGeo.attributes.position.needsUpdate = true;
      edgeGeo.attributes.color.needsUpdate = true;
      edgeMat.opacity = spheresOn ? 0.16 : 0.55;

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
      dotGeo.dispose();
      for (const m of dotMats) m.dispose();
      ballGeo.dispose();
      for (const m of ballMats) m.dispose();
      coreGeo.dispose();
      coreMat.dispose();
      coreDotGeo.dispose();
      coreDotMat.dispose();
      edgeGeo.dispose();
      edgeMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div className="rounded-xl border border-border overflow-hidden bg-card">
      <div className="flex items-center justify-between px-4 py-2 border-b border-border bg-muted/50">
        <span className="text-xs sm:text-sm font-mono text-muted-foreground">
          The 24-cell, turning in four dimensions
        </span>
        <span className="px-3 py-0.5 rounded-full text-xs font-bold bg-violet-600 text-violet-50">
          k(4) = {record?.lower ?? 24}
        </span>
      </div>

      <div
        ref={containerRef}
        className="w-full h-[340px] sm:h-[440px] cursor-grab active:cursor-grabbing"
      />

      <div className="p-4 border-t border-border space-y-4">
        <div className="flex flex-wrap gap-2">
          <ToggleButton pressed={playing} onPressedChange={() => setPlaying((p) => !p)}>
            {playing ? 'Pause 4D rotation' : 'Rotate in 4D'}
          </ToggleButton>
          <ToggleButton
            pressed={showSpheres}
            onPressedChange={() => setShowSpheres((s) => !s)}
            tone="cyan"
          >
            {showSpheres ? 'Showing 24 spheres' : 'Show the 24 spheres'}
          </ToggleButton>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="flex items-center gap-3">
            <label className="text-xs text-muted-foreground w-20 shrink-0">
              xw plane
            </label>
            <RangeInput
              min={0}
              max={1.2}
              step={0.01}
              value={speedXW}
              onChange={(e) => setSpeedXW(parseFloat(e.target.value))}
              className="flex-1"
              aria-label="Rotation speed in the xw plane"
            />
            <span className="text-xs font-mono text-muted-foreground w-12 text-right">
              {speedXW.toFixed(2)}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <label className="text-xs text-muted-foreground w-20 shrink-0">
              yz plane
            </label>
            <RangeInput
              min={0}
              max={1.2}
              step={0.01}
              value={speedYZ}
              onChange={(e) => setSpeedYZ(parseFloat(e.target.value))}
              className="flex-1"
              aria-label="Rotation speed in the yz plane"
            />
            <span className="text-xs font-mono text-muted-foreground w-12 text-right">
              {speedYZ.toFixed(2)}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
          <div>
            <div className="font-mono text-lg font-bold text-module">
              {VERTS.length}
            </div>
            <div className="text-[10px] text-muted-foreground">vertices</div>
          </div>
          <div>
            <div className="font-mono text-lg font-bold text-cyan-600 dark:text-cyan-400">
              {EDGES.length}
            </div>
            <div className="text-[10px] text-muted-foreground">edges</div>
          </div>
          <div>
            <div className="font-mono text-lg font-bold text-foreground">
              {(2 * EDGES.length) / VERTS.length}
            </div>
            <div className="text-[10px] text-muted-foreground">
              neighbours each
            </div>
          </div>
          <div>
            <div className="font-mono text-lg font-bold text-foreground">√2</div>
            <div className="text-[10px] text-muted-foreground">
              to centre = to neighbour
            </div>
          </div>
        </div>

        <p className="text-xs text-muted-foreground">
          Every vertex is a permutation of (±1, ±1, 0, 0). Each sits √2 from the
          origin, and the nearest two vertices are also √2 apart — so spheres of
          radius √2⁄2 at all 24 vertices touch the one at the origin and touch
          their nearest neighbours, with zero clearance. Vertices swinging toward you in the
          fourth dimension glow cyan and swell; those retreating turn violet and
          shrink. Nothing is growing — that is what a rotation you cannot see
          looks like.{record?.note ? ` ${record.note}.` : ''}
        </p>
      </div>
    </div>
  );
}
