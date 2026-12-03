'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { textSprite } from '@/components/Calculus/shared/three';
import { createRenderer, removeFallback } from '@/components/shared/webglRenderer';
import { crossFace, dodecahedron, glueDodecahedron } from '@/lib/poincare/dodecahedral';
import { INK } from '../shared/canvas';
import { faceLabel, pairColour, type TwistValue } from './palette';

/**
 * Flying inside the glued dodecahedron. The camera is a free-flying ship (no fixed "up"); drag to steer,
 * or use the arrow keys. When it passes out through a face, `crossFace` carries it to just inside the
 * opposite face, and its orientation is turned by the same twist, so it sees the room continue but
 * turned about its direction of travel. This is the flat picture of the room; the real space is curved
 * (lesson 9 flies through it properly).
 */

interface FlyInsideSceneProps {
  twist: TwistValue;
  running: boolean;
  /** Bumped to move forward one hop. */
  hopKey: number;
  /** Bumped to go back to the start. */
  resetKey: number;
  onCross: (face: number, entered: number) => void;
  height: number;
}

const SPEED = 0.55;
const HOP = 0.3;
const TRAIL = 600;
const v3 = (p: readonly number[]) => new THREE.Vector3(p[0], p[1], p[2]);

function startPose(camera: THREE.PerspectiveCamera) {
  camera.position.set(-0.35, 0.25, -0.2);
  camera.up.set(0, 0, 1);
  // Head roughly towards a face centre, a little off-centre so the first crossing is clear of the edges.
  camera.lookAt(1.0, 0.15, 1.45);
}

export function FlyInsideScene(props: FlyInsideSceneProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const propsRef = useRef(props);
  propsRef.current = props;
  const hop = useRef(0);
  const reset = useRef(false);

  useEffect(() => {
    if (props.hopKey > 0) hop.current += HOP;
  }, [props.hopKey]);
  useEffect(() => {
    reset.current = true;
  }, [props.resetKey, props.twist]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const height = propsRef.current.height;
    const renderer = createRenderer(container, height);
    if (!renderer) return () => removeFallback(container);
    const width = container.clientWidth || 600;
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    const el = renderer.domElement;
    el.style.touchAction = 'none';
    el.style.cursor = 'grab';
    el.tabIndex = 0;
    el.setAttribute('aria-label', 'Inside the glued dodecahedron: drag or use the arrow keys to steer');

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x050510);
    const camera = new THREE.PerspectiveCamera(72, width / height, 0.01, 50);
    startPose(camera);
    scene.add(new THREE.AmbientLight(0xffffff, 0.6));
    const lamp = new THREE.PointLight(0xffffff, 1.4, 0, 0);
    scene.add(lamp);

    // The room: each face as a coloured pentagon frame (inset a little) with a faint fill and its label.
    const d = dodecahedron();
    const g = glueDodecahedron(1)!;
    const room = new THREE.Group();
    d.faces.forEach((face, f) => {
      const colour = pairColour(g.pairOf[f]);
      const c = v3(d.centres[f]);
      const pts = face.map((v) => v3(d.vertices[v]).lerp(c, 0.04));
      room.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: colour })));
      const pos: number[] = [];
      for (let k = 0; k < 5; k++) {
        const a = pts[k];
        const b = pts[(k + 1) % 5];
        pos.push(c.x, c.y, c.z, a.x, a.y, a.z, b.x, b.y, b.z);
      }
      const geom = new THREE.BufferGeometry();
      geom.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      room.add(new THREE.Mesh(geom, new THREE.MeshBasicMaterial({ color: colour, transparent: true, opacity: 0.08, side: THREE.DoubleSide, depthWrite: false })));
      const label = textSprite(faceLabel(g, f), { color: colour, size: 0.22 });
      label.position.copy(c.clone().multiplyScalar(0.94));
      room.add(label);
    });
    // Landmarks, placed without symmetry so a turn is easy to notice.
    const mark = (geometry: THREE.BufferGeometry, colour: string, at: [number, number, number], rot: [number, number, number] = [0, 0, 0]) => {
      const m = new THREE.Mesh(geometry, new THREE.MeshPhongMaterial({ color: colour, emissive: colour, emissiveIntensity: 0.2, shininess: 50 }));
      m.position.set(...at);
      m.rotation.set(...rot);
      room.add(m);
    };
    mark(new THREE.SphereGeometry(0.16, 24, 16), INK.loop, [0.55, -0.35, 0.3]);
    mark(new THREE.ConeGeometry(0.14, 0.4, 20), INK.accent, [-0.45, 0.5, 0.35], [0.4, 0, 0.3]);
    mark(new THREE.BoxGeometry(0.24, 0.24, 0.24), INK.hyperbolic, [0.15, 0.55, -0.55], [0.5, 0.3, 0]);
    mark(new THREE.TorusGeometry(0.16, 0.05, 12, 32), INK.good, [-0.5, -0.45, -0.4], [1.1, 0.2, 0]);
    scene.add(room);

    // The trail of the flight, broken at every crossing.
    const trailPositions = new Float32Array(TRAIL * 2 * 3);
    const trailGeometry = new THREE.BufferGeometry();
    trailGeometry.setAttribute('position', new THREE.BufferAttribute(trailPositions, 3));
    trailGeometry.setDrawRange(0, 0);
    const trail = new THREE.LineSegments(trailGeometry, new THREE.LineBasicMaterial({ color: INK.loop, transparent: true, opacity: 0.75 }));
    scene.add(trail);
    let segments = 0;
    let lastTrail: THREE.Vector3 | null = camera.position.clone();
    const addTrail = (to: THREE.Vector3) => {
      if (lastTrail && lastTrail.distanceTo(to) > 0.04) {
        if (segments >= TRAIL) {
          trailPositions.copyWithin(0, 6);
          segments = TRAIL - 1;
        }
        trailPositions.set([lastTrail.x, lastTrail.y, lastTrail.z, to.x, to.y, to.z], segments * 6);
        segments++;
        trailGeometry.setDrawRange(0, segments * 2);
        trailGeometry.attributes.position.needsUpdate = true;
        lastTrail = to.clone();
      }
    };
    const clearTrail = () => {
      segments = 0;
      trailGeometry.setDrawRange(0, 0);
    };

    // Steering: drag turns the ship about its own axes.
    const turn = (yaw: number, pitch: number) => {
      camera.rotateOnAxis(new THREE.Vector3(0, 1, 0), yaw);
      camera.rotateOnAxis(new THREE.Vector3(1, 0, 0), pitch);
    };
    let dragging: { id: number; x: number; y: number } | null = null;
    const onDown = (e: PointerEvent) => {
      dragging = { id: e.pointerId, x: e.clientX, y: e.clientY };
      el.setPointerCapture?.(e.pointerId);
      el.style.cursor = 'grabbing';
    };
    const onMove = (e: PointerEvent) => {
      if (!dragging || e.pointerId !== dragging.id) return;
      turn(-(e.clientX - dragging.x) * 0.005, -(e.clientY - dragging.y) * 0.005);
      dragging.x = e.clientX;
      dragging.y = e.clientY;
    };
    const onUp = (e: PointerEvent) => {
      if (dragging && e.pointerId === dragging.id) dragging = null;
      el.style.cursor = 'grab';
    };
    const keys = new Set<string>();
    const onKeyDown = (e: KeyboardEvent) => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
        keys.add(e.key);
        e.preventDefault();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => keys.delete(e.key);
    el.addEventListener('pointerdown', onDown);
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerup', onUp);
    el.addEventListener('pointercancel', onUp);
    el.addEventListener('keydown', onKeyDown);
    el.addEventListener('keyup', onKeyUp);
    el.addEventListener('blur', () => keys.clear());

    const forward = new THREE.Vector3();
    const move = (dist: number) => {
      camera.getWorldDirection(forward);
      camera.position.addScaledVector(forward, dist);
      const p = propsRef.current;
      for (let guard = 0; guard < 4; guard++) {
        const c = crossFace(d, p.twist, [camera.position.x, camera.position.y, camera.position.z]);
        if (!c) break;
        const n = v3(d.normals[c.face]);
        camera.position.set(c.point[0], c.point[1], c.point[2]);
        camera.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(n, (p.twist * Math.PI) / 5));
        lastTrail = camera.position.clone();
        p.onCross(c.face, c.entered);
      }
      // A point that is still outside after several crossings (only possible right at a corner) is pulled back in.
      if (crossFace(d, p.twist, [camera.position.x, camera.position.y, camera.position.z])) camera.position.multiplyScalar(0.97);
      addTrail(camera.position);
    };

    let frame = 0;
    let last = performance.now();
    const animate = (now: number) => {
      frame = requestAnimationFrame(animate);
      const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
      last = now;
      if (reset.current) {
        reset.current = false;
        hop.current = 0;
        startPose(camera);
        clearTrail();
        lastTrail = camera.position.clone();
      }
      const yaw = (keys.has('ArrowLeft') ? 1 : 0) - (keys.has('ArrowRight') ? 1 : 0);
      const pitch = (keys.has('ArrowUp') ? 1 : 0) - (keys.has('ArrowDown') ? 1 : 0);
      if (yaw || pitch) turn(yaw * 1.4 * dt, pitch * 1.4 * dt);
      let dist = propsRef.current.running ? SPEED * dt : 0;
      if (hop.current > 0) {
        const h = Math.min(hop.current, 1.5 * dt);
        hop.current -= h;
        dist += h;
      }
      // Small sub-steps so a crossing is never skipped.
      while (dist > 0) {
        const s = Math.min(dist, 0.02);
        move(s);
        dist -= s;
      }
      lamp.position.copy(camera.position);
      renderer.render(scene, camera);
    };
    frame = requestAnimationFrame(animate);

    const observer = new ResizeObserver(() => {
      const w = container.clientWidth;
      if (!w) return;
      camera.aspect = w / height;
      camera.updateProjectionMatrix();
      renderer.setSize(w, height);
    });
    observer.observe(container);

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose();
        const mat = m.material as THREE.Material | THREE.Material[] | undefined;
        for (const x of Array.isArray(mat) ? mat : mat ? [mat] : []) {
          (x as THREE.SpriteMaterial).map?.dispose();
          x.dispose();
        }
      });
      renderer.dispose();
      if (el.parentNode === container) container.removeChild(el);
    };
  }, []);

  return <div ref={containerRef} className="w-full" style={{ height: props.height }} />;
}
