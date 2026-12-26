'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { disposeObject3D } from '@/components/shared/disposeThree';
import { createRenderer, removeFallback } from '@/components/shared/webglRenderer';
import { INK } from './kit';

export interface Model {
  /** Three numbers a point; z is up. */
  points: Float32Array;
  triangles: ArrayLike<number>;
  /** Given for surfaces that keep their shape; worked out every frame otherwise. */
  normals?: Float32Array;
}
interface Thread {
  points: ArrayLike<number>;
  colour: string;
}
type Phase = 'start' | 'move' | 'end';

interface Props {
  /** A new object means a new surface. */
  model: Model;
  /** Called before every frame with the arrays to change: places, and colours from 0 to 1. */
  move?: (points: Float32Array, colours: Float32Array, dt: number) => void;
  /** Lines drawn with the surface, asked for before every frame. */
  threads?: () => readonly Thread[];
  /** Balls to drag up and down. */
  knobs?: () => readonly (readonly [number, number, number])[];
  knobSize?: number;
  onKnob?: (i: number, rise: number, phase: Phase) => void;
  /** A finger or the mouse on the surface itself. */
  onTouch?: (at: THREE.Vector3, phase: Phase) => void;
  height?: number;
  distance?: number;
  /** Width over height that the scene needs; on narrower screens the camera takes in more. */
  wide?: number;
  /** Where the camera stands at first: angle round the upright, and height above the ground, in radians. */
  view?: readonly [number, number];
  /** Draw the edges of the triangles. */
  wire?: boolean;
  shine?: number;
  label: string;
  children?: React.ReactNode;
}
/**
 * A moving surface in space. One finger scrolls the page unless it lands on something that can be moved; the scene turns with the mouse, with two fingers or with the buttons.
 */
export function Surface3D(props: Props) {
  const { model, height = 380, distance = 5.4, label, wire = false } = props;
  const mount = useRef<HTMLDivElement>(null);
  const latest = useRef(props);
  latest.current = props;
  const turn = useRef<(across: number, up: number) => void>(() => {});

  useEffect(() => {
    const el = mount.current;
    if (!el) return;
    const renderer = createRenderer(el, height);
    if (!renderer) return () => removeFallback(el);
    const dom = renderer.domElement;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(el.clientWidth, height);
    dom.style.display = 'block';
    dom.setAttribute('role', 'img');
    dom.setAttribute('aria-label', label);
    const world = new THREE.Scene();
    world.background = new THREE.Color(INK.background);
    const camera = new THREE.PerspectiveCamera(36, el.clientWidth / height, 0.05, 200);
    camera.up.set(0, 0, 1);
    const [round, high] = latest.current.view ?? [-0.95, 0.62];
    camera.position.set(distance * Math.cos(high) * Math.cos(round), distance * Math.cos(high) * Math.sin(round), distance * Math.sin(high));
    const fit = () => {
      camera.aspect = el.clientWidth / height;
      camera.zoom = Math.min(1, camera.aspect / (latest.current.wide ?? 1.15));
      camera.updateProjectionMatrix();
    };
    fit();
    world.add(new THREE.AmbientLight(0xffffff, 1.3));
    const lamp = new THREE.DirectionalLight(0xffffff, 2.2);
    lamp.position.set(-3, 4, 6);
    world.add(lamp);

    const triangles = Uint32Array.from(model.triangles as ArrayLike<number>);
    const geometry = new THREE.BufferGeometry();
    const places = new THREE.BufferAttribute(Float32Array.from(model.points), 3).setUsage(THREE.DynamicDrawUsage);
    const colours = new THREE.BufferAttribute(new Float32Array(model.points.length).fill(0.6), 3).setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute('position', places);
    geometry.setAttribute('color', colours);
    geometry.setIndex(new THREE.BufferAttribute(triangles, 1));
    if (model.normals) geometry.setAttribute('normal', new THREE.BufferAttribute(model.normals, 3));
    geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 100);
    const skin = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 1 - (latest.current.shine ?? 0.45), metalness: 0.05, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }));
    world.add(skin);
    if (wire) {
      const net = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true, transparent: true, opacity: 0.16, depthWrite: false }));
      net.raycast = () => {};
      world.add(net);
    }
    const lines: THREE.Line[] = [];
    const balls: THREE.Mesh[] = [];
    const ball = new THREE.SphereGeometry(latest.current.knobSize ?? 0.055, 18, 12);

    // Added before the controls are, so that a finger on the surface never turns the scene as well.
    const ray = new THREE.Raycaster();
    let held: { pointer: number; knob: number; y: number; unit: number } | null = null;
    const pixel = (e: { clientX: number; clientY: number }) => {
      const r = dom.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top, r.width, r.height] as const;
    };
    const knobAt = (e: { clientX: number; clientY: number }): number => {
      const [px, py, w, h] = pixel(e);
      let [best, found] = [26, -1];
      (latest.current.onKnob ? balls : []).forEach((b, i) => {
        const p = b.position.clone().project(camera);
        const d = Math.hypot(((p.x + 1) / 2) * w - px, ((1 - p.y) / 2) * h - py);
        if (d < best) [best, found] = [d, i];
      });
      return found;
    };
    const surfaceAt = (e: { clientX: number; clientY: number }): THREE.Vector3 | null => {
      if (!latest.current.onTouch) return null;
      const [px, py, w, h] = pixel(e);
      ray.setFromCamera(new THREE.Vector2((px / w) * 2 - 1, 1 - (py / h) * 2), camera);
      return ray.intersectObject(skin, false)[0]?.point ?? null;
    };
    const down = (e: PointerEvent) => {
      if (held || !e.isPrimary || e.button !== 0) return;
      const knob = knobAt(e);
      const hit = knob < 0 ? surfaceAt(e) : null;
      if (knob < 0 && !hit) return;
      const far = knob >= 0 ? balls[knob].position.distanceTo(camera.position) : 1;
      held = { pointer: e.pointerId, knob, y: e.clientY, unit: (2 * far * Math.tan((camera.fov * Math.PI) / 360)) / (height * camera.zoom) };
      controls.enabled = false;
      dom.setPointerCapture?.(e.pointerId);
      if (knob >= 0) latest.current.onKnob?.(knob, 0, 'start');
      else latest.current.onTouch?.(hit!, 'start');
    };
    const moved = (e: PointerEvent) => {
      if (!held || held.pointer !== e.pointerId) {
        dom.style.cursor = knobAt(e) >= 0 ? 'ns-resize' : surfaceAt(e) ? 'pointer' : 'grab';
        return;
      }
      if (held.knob >= 0) return latest.current.onKnob?.(held.knob, (held.y - e.clientY) * held.unit, 'move');
      const hit = surfaceAt(e);
      if (hit) latest.current.onTouch?.(hit, 'move');
    };
    const up = (e: PointerEvent) => {
      if (!held || held.pointer !== e.pointerId) return;
      if (held.knob >= 0) latest.current.onKnob?.(held.knob, (held.y - e.clientY) * held.unit, 'end');
      else latest.current.onTouch?.(new THREE.Vector3(), 'end');
      held = null;
      controls.enabled = true;
    };
    const keepPage = (e: TouchEvent) => {
      if (e.touches.length === 1 && (knobAt(e.touches[0]) >= 0 || surfaceAt(e.touches[0])) && e.cancelable) e.preventDefault();
    };
    dom.addEventListener('pointerdown', down);
    dom.addEventListener('pointermove', moved);
    dom.addEventListener('pointerup', up);
    dom.addEventListener('pointercancel', up);
    dom.addEventListener('touchstart', keepPage, { passive: false });
    const controls = new OrbitControls(camera, dom);
    controls.enableDamping = true;
    controls.enablePan = false;
    controls.enableZoom = false;
    controls.touches = { ONE: null, TWO: THREE.TOUCH.DOLLY_ROTATE };
    dom.style.touchAction = 'pan-y';
    turn.current = (across, above) => {
      const p = camera.position;
      const r = p.length();
      const a = Math.atan2(p.y, p.x) + across;
      const b = Math.max(-1.5, Math.min(1.5, Math.asin(p.z / r) + above));
      p.set(r * Math.cos(b) * Math.cos(a), r * Math.cos(b) * Math.sin(a), r * Math.sin(b));
    };

    const update = (dt: number) => {
      const { move, threads, knobs } = latest.current;
      if (move) {
        move(places.array as Float32Array, colours.array as Float32Array, dt);
        colours.needsUpdate = true;
        if (!model.normals) {
          places.needsUpdate = true;
          geometry.computeVertexNormals();
        }
      }
      const want = threads?.() ?? [];
      want.forEach((t, i) => {
        if (!lines[i] || lines[i].geometry.getAttribute('position').count !== t.points.length / 3) {
          if (lines[i]) {
            world.remove(lines[i]);
            disposeObject3D(lines[i]);
          }
          const g = new THREE.BufferGeometry();
          g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(t.points.length), 3));
          lines[i] = new THREE.Line(g, new THREE.LineBasicMaterial());
          lines[i].frustumCulled = false;
          world.add(lines[i]);
        }
        const p = lines[i].geometry.getAttribute('position') as THREE.BufferAttribute;
        (p.array as Float32Array).set(t.points);
        p.needsUpdate = true;
        (lines[i].material as THREE.LineBasicMaterial).color.set(t.colour);
      });
      lines.forEach((l, i) => (l.visible = i < want.length));
      const at = knobs?.() ?? [];
      while (balls.length < at.length) {
        const b = new THREE.Mesh(ball, new THREE.MeshStandardMaterial({ color: INK.start, roughness: 0.4 }));
        balls.push(b);
        world.add(b);
      }
      balls.forEach((b, i) => {
        b.visible = i < at.length;
        if (at[i]) b.position.set(...at[i]);
      });
    };
    const watched = typeof IntersectionObserver !== 'undefined';
    let visible = !watched;
    const io = watched ? new IntersectionObserver((es) => es.forEach((e) => (visible = e.isIntersecting)), { rootMargin: '120px 0px' }) : null;
    io?.observe(el);
    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      if (!visible) return;
      update(dt);
      controls.update();
      renderer.render(world, camera);
    };
    frame = requestAnimationFrame(tick);
    const ro = new ResizeObserver(() => {
      if (!el.clientWidth) return;
      renderer.setSize(el.clientWidth, height);
      fit();
    });
    ro.observe(el);
    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
      io?.disconnect();
      controls.dispose();
      dom.removeEventListener('pointerdown', down);
      dom.removeEventListener('pointermove', moved);
      dom.removeEventListener('pointerup', up);
      dom.removeEventListener('pointercancel', up);
      dom.removeEventListener('touchstart', keepPage);
      disposeObject3D(world);
      ball.dispose();
      renderer.dispose();
      dom.remove();
      turn.current = () => {};
    };
  }, [model, height, distance, label, wire]);

  const button = 'flex h-10 w-10 items-center justify-center rounded-md border border-white/20 bg-[#0a0a1a]/75 text-white hover:bg-[#0a0a1a] focus-visible:outline-2 focus-visible:outline-white';
  return (
    <div className="relative overflow-hidden" style={{ background: INK.background }}>
      <div ref={mount} className="w-full" style={{ minHeight: height }} />
      {props.children}
      <div className="absolute bottom-2 right-2 flex gap-1.5">
        <button type="button" className={button} aria-label="Turn the scene left" onClick={() => turn.current(-0.35, 0)}>←</button>
        <button type="button" className={button} aria-label="Turn the scene right" onClick={() => turn.current(0.35, 0)}>→</button>
        <button type="button" className={button} aria-label="Look from higher up" onClick={() => turn.current(0, 0.25)}>↑</button>
        <button type="button" className={button} aria-label="Look from lower down" onClick={() => turn.current(0, -0.25)}>↓</button>
      </div>
    </div>
  );
}
