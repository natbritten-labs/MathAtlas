'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';

const R = 2;
const BASE_Y = -1.7;
const TWO_PI = Math.PI * 2;
const MAX_TRAIL = 6000;
const TRAIL_STEP = 0.02;

type Family = 'cylinder' | 'mobius' | 'helix';

const CYL = { y0: 0.2, h: 1.6, u0: 0.72 };
const MOB = { yc: 1.0, halfW: 0.7, t0: 0.42 };
const HEL = { y0: 0.5, pitch: 0.45, sMin: -2 * TWO_PI, sMax: 4 * TWO_PI };

const FAMILY_INFO: Record<Family, { label: string; fiber: string; total: string }> = {
  cylinder: {
    label: 'Cylinder',
    fiber: 'a segment (the same one everywhere — a constant family)',
    total: 'a cylinder: base circle × fiber, no twisting',
  },
  mobius: {
    label: 'Möbius band',
    fiber: 'a segment, but the family is twisted',
    total: 'a Möbius band: the fibers glue up with a half-twist',
  },
  helix: {
    label: 'Helix',
    fiber: 'the integers ℤ — one labeled point per level',
    total: 'a helix: the discrete fibers spiral into one connected curve',
  },
};

/** Position of the transported marker in the total space, as a function of the
 *  accumulated base angle. Keeping the fiber coordinate fixed while θ runs is
 *  exactly the lifted path; where it ends up after 2π is what transport did. */
function markerPos(family: Family, theta: number, out: THREE.Vector3): THREE.Vector3 {
  if (family === 'cylinder') {
    return out.set(R * Math.cos(theta), CYL.y0 + CYL.h * CYL.u0, R * Math.sin(theta));
  }
  if (family === 'mobius') {
    const t = MOB.t0;
    const r = R + t * Math.cos(theta / 2);
    return out.set(r * Math.cos(theta), MOB.yc + t * Math.sin(theta / 2), r * Math.sin(theta));
  }
  return out.set(R * Math.cos(theta), HEL.y0 + (HEL.pitch * theta) / TWO_PI, R * Math.sin(theta));
}

function clampTheta(family: Family, theta: number): number {
  if (family === 'helix') {
    return Math.max(HEL.sMin + 0.001, Math.min(HEL.sMax - 0.001, theta));
  }
  return Math.max(-8 * TWO_PI, Math.min(8 * TWO_PI, theta));
}

/** Build an indexed grid surface from a parametric map. */
function paramGeometry(
  f: (u: number, v: number, target: THREE.Vector3) => void,
  nu: number,
  nv: number
): THREE.BufferGeometry {
  const positions = new Float32Array((nu + 1) * (nv + 1) * 3);
  const indices: number[] = [];
  const p = new THREE.Vector3();
  for (let i = 0; i <= nu; i++) {
    for (let j = 0; j <= nv; j++) {
      f(i / nu, j / nv, p);
      const k = (i * (nv + 1) + j) * 3;
      positions[k] = p.x;
      positions[k + 1] = p.y;
      positions[k + 2] = p.z;
    }
  }
  for (let i = 0; i < nu; i++) {
    for (let j = 0; j < nv; j++) {
      const a = i * (nv + 1) + j;
      const b = (i + 1) * (nv + 1) + j;
      indices.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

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
  sprite.scale.set(0.3, 0.3, 1);
  return sprite;
}

/**
 * The transport machine: a base circle with one of three total spaces over it.
 * Drag the bead around the base (or press the loop button) and watch the
 * marker in the fiber get carried along the lifted path. The cylinder brings
 * it home unchanged, the Möbius band brings it back flipped, and the helix
 * shifts it up one integer level per loop.
 */
export function TransportMachine({ className = '' }: { className?: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    controls: OrbitControls;
    surfaceGroup: THREE.Group;
    helixFiberGroup: THREE.Group;
    fiberLine: THREE.Line;
    bead: THREE.Mesh;
    hitSphere: THREE.Mesh;
    marker: THREE.Mesh;
    ghost: THREE.Mesh;
    trail: THREE.Line;
    trailPositions: Float32Array;
    animationId: number;
  } | null>(null);

  const thetaRef = useRef(0);
  const familyRef = useRef<Family>('cylinder');
  const trailCountRef = useRef(0);
  const lastTrailThetaRef = useRef(0);
  const draggingRef = useRef(false);
  const loopTargetRef = useRef<number | null>(null);

  const [family, setFamily] = useState<Family>('cylinder');
  const [winding, setWinding] = useState(0);
  const [looping, setLooping] = useState(false);

  const syncWinding = useCallback(() => {
    setWinding(Math.round((thetaRef.current / TWO_PI) * 100) / 100);
  }, []);

  const resetTrail = useCallback(() => {
    if (!sceneRef.current) return;
    trailCountRef.current = 0;
    lastTrailThetaRef.current = thetaRef.current;
    sceneRef.current.trail.geometry.setDrawRange(0, 0);
  }, []);

  const buildFamily = useCallback(
    (fam: Family) => {
      if (!sceneRef.current) return;
      const { surfaceGroup, helixFiberGroup, fiberLine, marker, ghost } = sceneRef.current;

      for (const child of [...surfaceGroup.children]) {
        surfaceGroup.remove(child);
        const mesh = child as THREE.Mesh;
        mesh.geometry?.dispose();
        (mesh.material as THREE.Material)?.dispose();
      }

      const material = new THREE.MeshPhongMaterial({
        color: 0x7c3aed,
        emissive: 0x1a0a2e,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.38,
        shininess: 40,
      });

      if (fam === 'cylinder') {
        const geom = paramGeometry((u, v, p) => {
          const th = u * TWO_PI;
          p.set(R * Math.cos(th), CYL.y0 + CYL.h * v, R * Math.sin(th));
        }, 96, 8);
        surfaceGroup.add(new THREE.Mesh(geom, material));
      } else if (fam === 'mobius') {
        const geom = paramGeometry((u, v, p) => {
          const th = u * TWO_PI;
          const t = (v - 0.5) * 2 * MOB.halfW;
          const r = R + t * Math.cos(th / 2);
          p.set(r * Math.cos(th), MOB.yc + t * Math.sin(th / 2), r * Math.sin(th));
        }, 160, 8);
        surfaceGroup.add(new THREE.Mesh(geom, material));
      } else {
        material.dispose();
        const pts: THREE.Vector3[] = [];
        for (let i = 0; i <= 480; i++) {
          const s = HEL.sMin + (i / 480) * (HEL.sMax - HEL.sMin);
          pts.push(new THREE.Vector3(R * Math.cos(s), HEL.y0 + (HEL.pitch * s) / TWO_PI, R * Math.sin(s)));
        }
        const curve = new THREE.CatmullRomCurve3(pts);
        const tube = new THREE.TubeGeometry(curve, 480, 0.045, 8, false);
        const tubeMat = new THREE.MeshPhongMaterial({ color: 0x7c3aed, emissive: 0x1a0a2e, shininess: 40 });
        surfaceGroup.add(new THREE.Mesh(tube, tubeMat));
      }

      helixFiberGroup.visible = fam === 'helix';
      fiberLine.visible = fam !== 'helix';

      thetaRef.current = 0;
      loopTargetRef.current = null;
      markerPos(fam, 0, marker.position);
      markerPos(fam, 0, ghost.position);
      resetTrail();
      syncWinding();
      setLooping(false);
    },
    [resetTrail, syncWinding]
  );

  useEffect(() => {
    if (!containerRef.current) return;
    const container = containerRef.current;
    const width = container.clientWidth;
    const height = 460;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0a1a);

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(4.6, 2.6, 5.6);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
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

    // Base circle
    const basePts: THREE.Vector3[] = [];
    for (let i = 0; i <= 128; i++) {
      const th = (i / 128) * TWO_PI;
      basePts.push(new THREE.Vector3(R * Math.cos(th), BASE_Y, R * Math.sin(th)));
    }
    const baseGeom = new THREE.BufferGeometry().setFromPoints(basePts);
    scene.add(new THREE.Line(baseGeom, new THREE.LineBasicMaterial({ color: 0x8b5cf6 })));

    const surfaceGroup = new THREE.Group();
    scene.add(surfaceGroup);

    // Fiber over the current base point (cylinder / Möbius: a segment)
    const fiberGeom = new THREE.BufferGeometry();
    fiberGeom.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3));
    const fiberLine = new THREE.Line(fiberGeom, new THREE.LineBasicMaterial({ color: 0xfbbf24 }));
    scene.add(fiberLine);

    // Helix fiber: labeled integer dots
    const helixFiberGroup = new THREE.Group();
    const dotGeom = new THREE.SphereGeometry(0.06, 12, 12);
    const dotMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });
    for (let n = -2; n <= 3; n++) {
      const dot = new THREE.Mesh(dotGeom, dotMat);
      dot.userData.level = n;
      helixFiberGroup.add(dot);
      const sprite = makeLabelSprite(String(n));
      sprite.userData.level = n;
      helixFiberGroup.add(sprite);
    }
    helixFiberGroup.visible = false;
    scene.add(helixFiberGroup);

    // Bead on the base, with an invisible enlarged hit target for dragging
    const bead = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 18, 18),
      new THREE.MeshBasicMaterial({ color: 0xa78bfa })
    );
    scene.add(bead);
    const hitSphere = new THREE.Mesh(
      new THREE.SphereGeometry(0.45, 8, 8),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    scene.add(hitSphere);

    // Transported marker + ghost of its starting position
    const marker = new THREE.Mesh(
      new THREE.SphereGeometry(0.1, 18, 18),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    scene.add(marker);
    const ghost = new THREE.Mesh(
      new THREE.SphereGeometry(0.1, 12, 12),
      new THREE.MeshBasicMaterial({ color: 0x94a3b8, wireframe: true })
    );
    scene.add(ghost);

    // Lifted-path trail
    const trailPositions = new Float32Array(MAX_TRAIL * 3);
    const trailGeom = new THREE.BufferGeometry();
    trailGeom.setAttribute('position', new THREE.BufferAttribute(trailPositions, 3));
    trailGeom.setDrawRange(0, 0);
    const trail = new THREE.Line(trailGeom, new THREE.LineBasicMaterial({ color: 0x22d3ee }));
    scene.add(trail);

    sceneRef.current = {
      scene,
      camera,
      renderer,
      controls,
      surfaceGroup,
      helixFiberGroup,
      fiberLine,
      bead,
      hitSphere,
      marker,
      ghost,
      trail,
      trailPositions,
      animationId: 0,
    };

    // Pointer dragging of the bead along the base circle
    const raycaster = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    const basePlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -BASE_Y);
    const planeHit = new THREE.Vector3();

    const toNdc = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      ndc.set(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1
      );
    };

    const onPointerDown = (e: PointerEvent) => {
      toNdc(e);
      raycaster.setFromCamera(ndc, camera);
      if (raycaster.intersectObject(hitSphere).length > 0) {
        draggingRef.current = true;
        loopTargetRef.current = null;
        setLooping(false);
        controls.enabled = false;
        renderer.domElement.setPointerCapture(e.pointerId);
      }
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!draggingRef.current) return;
      toNdc(e);
      raycaster.setFromCamera(ndc, camera);
      if (!raycaster.ray.intersectPlane(basePlane, planeHit)) return;
      const target = Math.atan2(planeHit.z, planeHit.x);
      const cur = thetaRef.current;
      const curMod = Math.atan2(Math.sin(cur), Math.cos(cur));
      let delta = target - curMod;
      if (delta > Math.PI) delta -= TWO_PI;
      if (delta < -Math.PI) delta += TWO_PI;
      thetaRef.current = clampTheta(familyRef.current, cur + delta);
      syncWinding();
    };
    const onPointerUp = () => {
      draggingRef.current = false;
      controls.enabled = true;
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointercancel', onPointerUp);

    const clock = new THREE.Clock();
    const tmp = new THREE.Vector3();
    const animate = () => {
      if (!sceneRef.current) return;
      const dt = clock.getDelta();
      const fam = familyRef.current;

      // Advance the automatic loop, if one is running
      if (loopTargetRef.current !== null) {
        const remaining = loopTargetRef.current - thetaRef.current;
        const step = Math.sign(remaining) * Math.min(Math.abs(remaining), dt * (TWO_PI / 2.2));
        thetaRef.current = clampTheta(fam, thetaRef.current + step);
        if (Math.abs(loopTargetRef.current - thetaRef.current) < 1e-4) {
          thetaRef.current = loopTargetRef.current;
          loopTargetRef.current = null;
          setLooping(false);
        }
        syncWinding();
      }

      const theta = thetaRef.current;
      const thetaMod = Math.atan2(Math.sin(theta), Math.cos(theta));

      // Bead on the base
      bead.position.set(R * Math.cos(theta), BASE_Y, R * Math.sin(theta));
      hitSphere.position.copy(bead.position);

      // Transported marker
      markerPos(fam, theta, marker.position);

      // Fiber over the current base point
      if (fam === 'helix') {
        const mod = ((theta % TWO_PI) + TWO_PI) % TWO_PI;
        for (const child of helixFiberGroup.children) {
          const s = mod + TWO_PI * (child.userData.level as number);
          tmp.set(R * Math.cos(s), HEL.y0 + (HEL.pitch * s) / TWO_PI, R * Math.sin(s));
          if (child instanceof THREE.Sprite) {
            child.position.copy(tmp).multiplyScalar(1.16);
          } else {
            child.position.copy(tmp);
          }
        }
      } else {
        const attr = fiberLine.geometry.getAttribute('position') as THREE.BufferAttribute;
        if (fam === 'cylinder') {
          attr.setXYZ(0, R * Math.cos(thetaMod), CYL.y0, R * Math.sin(thetaMod));
          attr.setXYZ(1, R * Math.cos(thetaMod), CYL.y0 + CYL.h, R * Math.sin(thetaMod));
        } else {
          for (const [i, t] of [MOB.halfW, -MOB.halfW].entries()) {
            const r = R + t * Math.cos(theta / 2);
            attr.setXYZ(i, r * Math.cos(theta), MOB.yc + t * Math.sin(theta / 2), r * Math.sin(theta));
          }
        }
        attr.needsUpdate = true;
      }

      // Append to the lifted-path trail, subsampled at a fixed angular step
      while (
        Math.abs(theta - lastTrailThetaRef.current) >= TRAIL_STEP &&
        trailCountRef.current < MAX_TRAIL
      ) {
        lastTrailThetaRef.current += Math.sign(theta - lastTrailThetaRef.current) * TRAIL_STEP;
        markerPos(fam, lastTrailThetaRef.current, tmp);
        const k = trailCountRef.current * 3;
        sceneRef.current.trailPositions[k] = tmp.x;
        sceneRef.current.trailPositions[k + 1] = tmp.y;
        sceneRef.current.trailPositions[k + 2] = tmp.z;
        trailCountRef.current += 1;
      }
      const trailAttr = trail.geometry.getAttribute('position') as THREE.BufferAttribute;
      trailAttr.needsUpdate = true;
      trail.geometry.setDrawRange(0, trailCountRef.current);

      controls.update();
      renderer.render(scene, camera);
      sceneRef.current.animationId = requestAnimationFrame(animate);
    };
    animate();

    const handleResize = () => {
      if (!containerRef.current || !sceneRef.current) return;
      const w = containerRef.current.clientWidth;
      camera.aspect = w / height;
      camera.updateProjectionMatrix();
      renderer.setSize(w, height);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointercancel', onPointerUp);
      if (sceneRef.current) {
        cancelAnimationFrame(sceneRef.current.animationId);
        sceneRef.current.scene.traverse((obj) => {
          const mesh = obj as THREE.Mesh;
          mesh.geometry?.dispose();
          const mat = mesh.material as THREE.Material | undefined;
          if (mat) {
            const spriteMap = (mat as THREE.SpriteMaterial).map;
            spriteMap?.dispose();
            mat.dispose();
          }
        });
        renderer.dispose();
        container.removeChild(renderer.domElement);
        sceneRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // (Re)build the selected total space
  useEffect(() => {
    familyRef.current = family;
    buildFamily(family);
  }, [family, buildFamily]);

  const goAroundLoop = () => {
    const target = clampTheta(family, thetaRef.current + TWO_PI);
    if (Math.abs(target - thetaRef.current) < 1e-3) return;
    loopTargetRef.current = target;
    setLooping(true);
  };

  const reset = () => {
    thetaRef.current = 0;
    loopTargetRef.current = null;
    setLooping(false);
    if (sceneRef.current) {
      markerPos(family, 0, sceneRef.current.marker.position);
    }
    resetTrail();
    syncWinding();
  };

  const wholeLoops = Math.round(winding);
  const atWholeLoop = Math.abs(winding - wholeLoops) < 0.03;
  const info = FAMILY_INFO[family];

  let verdict: string;
  if (!atWholeLoop) {
    verdict = 'In transit — the white marker is riding the lifted path in the total space.';
  } else if (wholeLoops === 0) {
    verdict =
      'No net loops yet. Transport along refl is the identity: the marker sits exactly on its gray ghost.';
  } else if (family === 'cylinder') {
    verdict = `${Math.abs(wholeLoops)} full loop${Math.abs(wholeLoops) === 1 ? '' : 's'}, and the marker is back on its ghost. In a trivial (constant) family, transport around any loop is the identity.`;
  } else if (family === 'mobius') {
    verdict =
      Math.abs(wholeLoops) % 2 === 1
        ? 'The marker came back FLIPPED — it is on the other side of the band from its ghost. Transport around this loop is not the identity. Go around once more to undo it.'
        : 'An even number of loops: the flip has undone itself and the marker is back on its ghost.';
  } else {
    verdict = `The marker has been shifted ${wholeLoops > 0 ? 'up' : 'down'} ${Math.abs(wholeLoops)} level${Math.abs(wholeLoops) === 1 ? '' : 's'}: transport around the base loop acts on the fiber ℤ by adding one. Loops so far: ${wholeLoops}.`;
  }

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="flex flex-wrap gap-2 items-center">
        {(Object.keys(FAMILY_INFO) as Family[]).map((f) => (
          <ToggleButton
            pressed={family === f}
            onPressedChange={() => setFamily(f)}
            size="default"
            key={f}
          >
            {FAMILY_INFO[f].label}
          </ToggleButton>
        ))}
        <div className="flex-1" />
        <ActionButton primary size="default" onClick={goAroundLoop} disabled={looping}>
          {looping ? 'Going around…' : 'Go around the loop'}
        </ActionButton>
        <ActionButton onClick={reset} size="default">
          Reset
        </ActionButton>
      </div>

      <div
        ref={containerRef}
        className="w-full h-[460px] rounded-lg overflow-hidden border border-border cursor-grab"
      />

      <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted-foreground">
        <span>
          <span className="inline-block w-2.5 h-2.5 rounded-full bg-violet-500 mr-1.5 align-middle" />
          base A (drag the bead)
        </span>
        <span>
          <span className="inline-block w-2.5 h-2.5 rounded-full bg-amber-400 mr-1.5 align-middle" />
          fiber P(x) over the bead
        </span>
        <span>
          <span className="inline-block w-2.5 h-2.5 rounded-full bg-violet-800 mr-1.5 align-middle" />
          total space Σ(x:A) P(x)
        </span>
        <span>
          <span className="inline-block w-2.5 h-2.5 rounded-full bg-cyan-400 mr-1.5 align-middle" />
          lifted path
        </span>
        <span>
          <span className="inline-block w-2.5 h-2.5 rounded-full bg-white border border-gray-400 mr-1.5 align-middle" />
          transported point (gray ghost = where it started)
        </span>
      </div>

      <div className="rounded-md p-4 border bg-primary/10 border-violet-200 dark:border-violet-900">
        <div className="text-sm font-semibold text-module mb-1">
          {info.label}: fiber = {info.fiber} · winding so far: {winding.toFixed(2)} loop
          {Math.abs(winding) === 1 ? '' : 's'}
        </div>
        <p className="text-sm text-foreground/80">
          Total space: {info.total}. {verdict}
        </p>
      </div>
    </div>
  );
}
