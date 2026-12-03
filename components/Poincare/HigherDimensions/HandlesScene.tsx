'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { clearGroup, textSprite, useThreeScene } from '@/components/Calculus/shared/three';
import type { CriticalPoint, LevelSet, Mesh } from '@/lib/poincare/morse';
import { INK } from '../shared/canvas';

/**
 * A surface standing on end, cut at height c: below c it is solid, above it a ghost. The level set at c
 * is drawn in the surgery-cut yellow, the critical points as beads (bright once passed), and the
 * handle attached at the last critical point passed is tinted in the handle colour with its name.
 */

interface HandlesSceneProps {
  mesh: Mesh;
  critical: CriticalPoint[];
  level: LevelSet;
  /** The cutting height. */
  c: number;
  /** Index into `critical` of the last critical point below c, or −1. */
  last: number;
  /** Name shown beside the last handle. */
  lastName: string;
  canvasHeight: number;
}

/** Half-size of the box round a critical point in which its handle is tinted. */
const BOX = { x: 0.75, y: 1.2, z: 0.32 };

export function HandlesScene(props: HandlesSceneProps) {
  const propsRef = useRef(props);
  propsRef.current = props;
  const meshDirty = useRef(true);
  const cutDirty = useRef(true);

  useEffect(() => {
    meshDirty.current = true;
  }, [props.mesh, props.critical]);
  useEffect(() => {
    cutDirty.current = true;
  }, [props.c, props.level, props.last, props.lastName]);

  const ref = useThreeScene({ height: props.canvasHeight, cameraPosition: [2.2, -6.2, 1.6], minDistance: 3.5, maxDistance: 14 }, ({ scene }) => {
    const below = new THREE.Plane(new THREE.Vector3(0, 0, -1), 0);
    const above = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
    const box = [0, 1, 2, 3, 4, 5].map(() => new THREE.Plane(new THREE.Vector3(1, 0, 0), 0));

    const solidMat = new THREE.MeshPhongMaterial({ color: INK.surface, shininess: 45, specular: 0x223344, side: THREE.DoubleSide, clippingPlanes: [below] });
    const ghostMat = new THREE.MeshPhongMaterial({ color: INK.surface, transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide, clippingPlanes: [above] });
    const handleMat = new THREE.MeshPhongMaterial({
      color: INK.handle,
      shininess: 45,
      side: THREE.DoubleSide,
      clippingPlanes: [below, ...box],
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });

    const body = new THREE.Group();
    const cut = new THREE.Group();
    const beads = new THREE.Group();
    scene.add(body, cut, beads);
    let geometry: THREE.BufferGeometry | null = null;
    const handleMesh = new THREE.Mesh(new THREE.BufferGeometry(), handleMat);

    const buildBody = () => {
      body.clear();
      geometry?.dispose();
      const { mesh } = propsRef.current;
      geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(mesh.positions, 3));
      geometry.setIndex(mesh.indices);
      geometry.computeVertexNormals();
      body.add(new THREE.Mesh(geometry, solidMat), new THREE.Mesh(geometry, ghostMat));
      handleMesh.geometry = geometry;
      body.add(handleMesh);
    };

    const buildCut = () => {
      const { c, level, critical, last, lastName } = propsRef.current;
      below.constant = c;
      above.constant = -c;
      clearGroup(cut);
      for (const curve of level.curves) {
        if (curve.length < 3) continue;
        const path = new THREE.CatmullRomCurve3(
          curve.map(([x, y]) => new THREE.Vector3(x, y, c)),
          true,
        );
        cut.add(new THREE.Mesh(new THREE.TubeGeometry(path, Math.min(400, curve.length * 2), 0.03, 6, true), new THREE.MeshBasicMaterial({ color: INK.cut })));
      }
      clearGroup(beads);
      critical.forEach((p, k) => {
        const passed = k <= last;
        const bead = new THREE.Mesh(
          new THREE.SphereGeometry(k === last ? 0.075 : 0.055, 16, 12),
          new THREE.MeshPhongMaterial({ color: passed ? INK.handle : INK.muted, emissive: passed ? INK.handle : 0x000000, emissiveIntensity: 0.35 }),
        );
        bead.position.set(p.x, p.y, p.z);
        beads.add(bead);
      });
      const lastPoint = last >= 0 ? critical[last] : null;
      handleMesh.visible = !!lastPoint;
      if (lastPoint) {
        // Keep the box round the last critical point: x, y within reach, z from just below it up to c.
        const { x, y, z } = lastPoint;
        const planes: [THREE.Vector3, number][] = [
          [new THREE.Vector3(-1, 0, 0), x + BOX.x],
          [new THREE.Vector3(1, 0, 0), -(x - BOX.x)],
          [new THREE.Vector3(0, -1, 0), y + BOX.y],
          [new THREE.Vector3(0, 1, 0), -(y - BOX.y)],
          [new THREE.Vector3(0, 0, -1), z + BOX.z],
          [new THREE.Vector3(0, 0, 1), -(z - BOX.z)],
        ];
        planes.forEach(([normal, constant], i) => box[i].set(normal, constant));
        const sprite = textSprite(lastName, { color: INK.handle, size: 0.26, font: '600 56px system-ui, sans-serif' });
        sprite.position.set(x + 0.45, y - 0.6, z);
        sprite.center.set(0, 0.5);
        beads.add(sprite);
      }
    };

    return () => {
      if (meshDirty.current) {
        meshDirty.current = false;
        buildBody();
        cutDirty.current = true;
      }
      if (cutDirty.current) {
        cutDirty.current = false;
        buildCut();
      }
    };
  });

  return <div ref={ref} className="w-full" style={{ height: props.canvasHeight }} />;
}
