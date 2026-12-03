'use client';

import React, { useRef } from 'react';
import * as THREE from 'three';
import { arrowMesh, lineFromPoints, setArrow, textSprite, useThreeScene } from '@/components/Calculus/shared/three';
import { localOmega } from '@/lib/mechanics/frames';
import { INK } from '../shared/canvas';

/**
 * A turning globe with a patch of floor at the chosen latitude. The Earth's
 * rotation (fuchsia) is split into the part along the local vertical (teal),
 * which turns the floor like a roundabout, and the part along the floor
 * (faint), which tips it over without turning it.
 */

const ARROW = 0.75; // length that stands for Ω, in Earth radii

export function EarthInset({ latitude }: { latitude: number }) {
  const latitudeRef = useRef(latitude);
  latitudeRef.current = latitude;
  const ref = useThreeScene(
    { height: 300, cameraPosition: [4.6, -2.6, 2.0], target: [0, 0, 0.1], minDistance: 3, maxDistance: 9, fov: 36 },
    ({ scene }) => {
      const earth = new THREE.Group();
      scene.add(earth);
      earth.add(new THREE.Mesh(new THREE.SphereGeometry(0.985, 48, 32), new THREE.MeshPhongMaterial({ color: 0x1e3a5f, shininess: 20 })));
      const circle = (points: [number, number, number][], colour: number, opacity: number) => earth.add(lineFromPoints(points, colour, opacity));
      for (let degrees = -60; degrees <= 60; degrees += 30) {
        const phi = (degrees * Math.PI) / 180;
        circle(
          Array.from({ length: 73 }, (_, i): [number, number, number] => {
            const a = (i * Math.PI) / 36;
            return [Math.cos(phi) * Math.cos(a), Math.cos(phi) * Math.sin(a), Math.sin(phi)];
          }),
          degrees === 0 ? 0xfbbf24 : 0x94a3b8,
          degrees === 0 ? 0.9 : 0.45,
        );
      }
      for (let k = 0; k < 12; k++) {
        const a = (k * Math.PI) / 6;
        circle(
          Array.from({ length: 37 }, (_, i): [number, number, number] => {
            const phi = ((i - 18) * Math.PI) / 36;
            return [Math.cos(phi) * Math.cos(a), Math.cos(phi) * Math.sin(a), Math.sin(phi)];
          }),
          0x94a3b8,
          0.35,
        );
      }
      scene.add(lineFromPoints([[0, 0, -1.5], [0, 0, 1.2]], 0xe2e8f0, 0.5));
      const axis = arrowMesh(INK.momentum, 0.025);
      scene.add(axis);
      const name = textSprite('Ω', { color: INK.momentum, size: 0.2, font: '56px ui-sans-serif, system-ui, sans-serif' });
      name.position.set(0, 0.16, 1.75);
      scene.add(name);
      setArrow(axis, { x: 0, y: 0, z: 1 }, { x: 0, y: 0, z: 0.8 });

      // The place: a patch of floor, with the parts of Ω drawn from it.
      const place = new THREE.Group();
      earth.add(place);
      const floor = new THREE.Mesh(
        new THREE.CircleGeometry(0.24, 32),
        new THREE.MeshPhongMaterial({ color: INK.body, side: THREE.DoubleSide, transparent: true, opacity: 0.85 }),
      );
      place.add(floor);
      for (const side of [1, -1]) {
        const mark = new THREE.Mesh(new THREE.SphereGeometry(0.025, 10, 8), new THREE.MeshPhongMaterial({ color: 0xf8fafc }));
        mark.position.set(0, side * 0.2, 0.02);
        place.add(mark);
      }
      const whole = arrowMesh(INK.momentum, 0.018);
      const vertical = arrowMesh(INK.exact, 0.026);
      const level = arrowMesh('#64748b', 0.016);
      place.add(whole, vertical, level);

      return (time) => {
        const phi = latitudeRef.current;
        earth.rotation.z = time * 0.45 - 1.3;
        // Local axes: x east, y north, z up, at longitude zero of the turning globe.
        place.position.set(1.005 * Math.cos(phi), 0, 1.005 * Math.sin(phi));
        const basis = new THREE.Matrix4().makeBasis(
          new THREE.Vector3(0, 1, 0),
          new THREE.Vector3(-Math.sin(phi), 0, Math.cos(phi)),
          new THREE.Vector3(Math.cos(phi), 0, Math.sin(phi)),
        );
        place.quaternion.setFromRotationMatrix(basis);
        const w = localOmega(phi, ARROW);
        setArrow(whole, { x: 0, y: 0, z: 0.01 }, w);
        setArrow(vertical, { x: 0, y: 0, z: 0.01 }, { x: 0, y: 0, z: w.z });
        setArrow(level, { x: 0, y: 0, z: 0.01 }, { x: 0, y: w.y, z: 0 });
      };
    },
  );
  return (
    <div
      ref={ref}
      className="h-[300px] w-full overflow-hidden"
      role="img"
      aria-label="A turning globe with a patch of floor at the chosen latitude and the Earth’s rotation split into its vertical and horizontal parts there. Drag to look round"
    />
  );
}
