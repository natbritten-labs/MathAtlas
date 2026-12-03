'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { clearGroup, textSprite, useThreeScene } from '@/components/Calculus/shared/three';
import { dodecahedron, glueDodecahedron, glueMap, type Vec3 } from '@/lib/poincare/dodecahedral';
import { INK } from '../shared/canvas';
import { classColour, CORNER_COLOURS, faceLabel, pairColour, type TwistValue } from './palette';

/**
 * The dodecahedron seen from outside: translucent faces coloured by pair, edges and corners coloured by
 * the classes the gluing makes, and the flight of a tapped face across to its partner (slide and turn,
 * computed by `glueMap` at each moment of the animation). State comes in through refs.
 */

export type ColourBy = 'faces' | 'edges' | 'corners';

interface OutsideSceneProps {
  twist: TwistValue;
  colourBy: ColourBy;
  /** The face whose gluing is being shown, or null. */
  selected: number | null;
  /** Bumped to replay the flight. */
  flightKey: number;
  onPick: (face: number) => void;
  height: number;
}

const FLIGHT_SECONDS = 2.4;
const v3 = (p: readonly number[]) => new THREE.Vector3(p[0], p[1], p[2]);

/** A cylinder between two points. */
function rod(a: Vec3, b: Vec3, colour: THREE.ColorRepresentation, radius: number): THREE.Mesh {
  const A = v3(a);
  const B = v3(b);
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, A.distanceTo(B), 10, 1), new THREE.MeshPhongMaterial({ color: colour, shininess: 40 }));
  mesh.position.copy(A).add(B).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.sub(A).normalize());
  return mesh;
}

function ball(at: readonly number[], colour: THREE.ColorRepresentation, radius: number): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 18, 12), new THREE.MeshPhongMaterial({ color: colour, emissive: colour, emissiveIntensity: 0.25 }));
  mesh.position.set(at[0], at[1], at[2]);
  return mesh;
}

/** A filled pentagon (triangle fan) through the given corners. */
function pentagon(points: readonly (readonly number[])[], colour: THREE.ColorRepresentation, opacity: number): THREE.Mesh {
  const c = points.reduce((acc, p) => acc.map((x, i) => x + p[i] / points.length), [0, 0, 0]);
  const pos: number[] = [];
  for (let k = 0; k < points.length; k++) {
    const a = points[k];
    const b = points[(k + 1) % points.length];
    pos.push(...c, ...a, ...b);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geometry.computeVertexNormals();
  return new THREE.Mesh(
    geometry,
    new THREE.MeshBasicMaterial({ color: colour, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false }),
  );
}

export function OutsideScene(props: OutsideSceneProps) {
  const propsRef = useRef(props);
  propsRef.current = props;
  const dirty = useRef(true);
  const flightStart = useRef<number | null>(null);

  useEffect(() => {
    dirty.current = true;
  }, [props.twist, props.colourBy, props.selected]);
  useEffect(() => {
    flightStart.current = props.selected === null ? null : -1; // −1: start on the next frame
  }, [props.flightKey, props.selected, props.twist]);

  const ref = useThreeScene({ height: props.height, cameraPosition: [5.2, -5.6, 3.6], minDistance: 3.5, maxDistance: 14 }, ({ scene, camera, renderer }) => {
    const d = dodecahedron();
    const solid = new THREE.Group();
    const flight = new THREE.Group();
    scene.add(solid, flight);
    const faceMeshes: THREE.Mesh[] = [];

    const build = () => {
      const p = propsRef.current;
      const g = glueDodecahedron(p.twist);
      clearGroup(solid);
      faceMeshes.length = 0;
      if (!g) return;
      const sel = p.selected;
      const partner = sel === null ? null : d.opposite[sel];
      d.faces.forEach((face, f) => {
        const pts = face.map((v) => d.vertices[v]);
        const lit = f === sel || f === partner;
        const colour = p.colourBy === 'faces' || lit ? pairColour(g.pairOf[f]) : INK.surface;
        const mesh = pentagon(pts, colour, lit ? 0.42 : p.colourBy === 'faces' ? 0.22 : 0.08);
        mesh.userData.face = f;
        solid.add(mesh);
        faceMeshes.push(mesh);
        const label = textSprite(faceLabel(g, f), { color: p.colourBy === 'faces' || lit ? pairColour(g.pairOf[f]) : '#cbd5e1', size: 0.3 });
        label.position.copy(v3(d.centres[f]).multiplyScalar(1.12));
        solid.add(label);
      });
      const edgeCount = g.cycles.length;
      d.edges.forEach(([a, b], e) => {
        const colour = p.colourBy === 'edges' ? classColour(g.edgeClass[e], edgeCount) : '#cbd5e1';
        solid.add(rod(d.vertices[a], d.vertices[b], colour, p.colourBy === 'edges' ? 0.035 : 0.018));
      });
      d.vertices.forEach((v, i) => {
        if (p.colourBy === 'corners') solid.add(ball(v, classColour(g.vertexClass[i], g.vertexClasses), 0.085));
        else solid.add(ball(v, '#94a3b8', 0.035));
      });
      // The selected face's corners and where the gluing sends them, matched by colour.
      if (sel !== null) {
        d.faces[sel].forEach((v, k) => {
          solid.add(ball(d.vertices[v], CORNER_COLOURS[k], 0.075));
          solid.add(ball(d.vertices[g.vertexMap[sel][k]], CORNER_COLOURS[k], 0.075));
        });
      }
    };

    const showFlight = (t: number) => {
      clearGroup(flight);
      const p = propsRef.current;
      const g = glueDodecahedron(p.twist);
      if (p.selected === null || !g) return;
      const f = p.selected;
      const ease = t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t);
      const pts = d.faces[f].map((v) => glueMap(d, f, p.twist, d.vertices[v], ease));
      flight.add(pentagon(pts, pairColour(g.pairOf[f]), 0.55));
      const outline = [...pts, pts[0]].map(v3);
      flight.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(outline), new THREE.LineBasicMaterial({ color: '#f8fafc' })));
      pts.forEach((q, k) => flight.add(ball(q, CORNER_COLOURS[k], 0.06)));
    };

    // Tap (not drag) a face to pick it.
    const raycaster = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    let down: [number, number] | null = null;
    const el = renderer.domElement;
    const onDown = (e: PointerEvent) => {
      down = [e.clientX, e.clientY];
    };
    const onUp = (e: PointerEvent) => {
      if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) {
        down = null;
        return;
      }
      down = null;
      const rect = el.getBoundingClientRect();
      ndc.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
      raycaster.setFromCamera(ndc, camera);
      const hit = raycaster.intersectObjects(faceMeshes, false)[0];
      if (hit) propsRef.current.onPick(hit.object.userData.face as number);
    };
    el.addEventListener('pointerdown', onDown);
    el.addEventListener('pointerup', onUp);

    let clock = 0;
    return (_time, dt) => {
      clock += dt;
      if (dirty.current) {
        dirty.current = false;
        build();
      }
      if (flightStart.current === -1) flightStart.current = clock;
      if (flightStart.current !== null) {
        const t = Math.min(1, (clock - flightStart.current) / FLIGHT_SECONDS);
        showFlight(t);
        if (t >= 1) flightStart.current = null;
      } else if (propsRef.current.selected === null && flight.children.length) clearGroup(flight);
    };
  });

  return <div ref={ref} className="w-full" style={{ height: props.height }} />;
}
