'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { clearGroup, textSprite, useThreeScene } from '@/components/Calculus/shared/three';
import type { Crossing, P4 } from '@/lib/poincare/knots4d';
import { INK, curvatureColour } from '../shared/canvas';

/**
 * A knot in ℝ⁴ drawn in ℝ³: a tube along the first three coordinates, coloured by the fourth (w) from
 * cyan (w < 0) through slate (w = 0) to orange (w > 0). Its shadow on the floor shows the diagram, and
 * the crossings carry numbers, the chosen one in the accent colour. State comes in through refs.
 */

interface KnotSceneProps {
  points: P4[];
  /** |w| at which the colour is fully saturated. */
  wScale: number;
  crossings: Crossing[];
  /** The chosen crossing, or null to hide the numbers. */
  selected: number | null;
  showNumbers: boolean;
  height: number;
}

const RADIUS = 0.13;
const RADIAL = 10;
const FLOOR = -2.6;

export function KnotScene(props: KnotSceneProps) {
  const propsRef = useRef(props);
  propsRef.current = props;
  const dirty = useRef(true);
  const labelsDirty = useRef(true);

  useEffect(() => {
    dirty.current = true;
  }, [props.points, props.wScale]);
  useEffect(() => {
    labelsDirty.current = true;
  }, [props.crossings, props.selected, props.showNumbers]);

  const ref = useThreeScene({ height: props.height, cameraPosition: [0, -8, 8.2], target: [0, 0, -0.8], minDistance: 4, maxDistance: 24 }, ({ scene }) => {
    let n = 0;
    let tube: THREE.Mesh | null = null;
    let shadow: THREE.LineLoop | null = null;
    const labels = new THREE.Group();
    scene.add(labels);

    // A faint floor for the shadow.
    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(4.6, 64),
      new THREE.MeshBasicMaterial({ color: 0x0f172a, transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false }),
    );
    floor.position.z = FLOOR - 0.01;
    scene.add(floor);

    const colour = new THREE.Color();
    const ref3 = new THREE.Vector3(0, 0, 1);
    const alt = new THREE.Vector3(1, 0, 0);
    const t = new THREE.Vector3();
    const nrm = new THREE.Vector3();
    const bin = new THREE.Vector3();

    /** (Re)create the tube's buffers for a knot of `count` vertices. */
    const allocate = (count: number) => {
      if (tube) {
        scene.remove(tube);
        tube.geometry.dispose();
        (tube.material as THREE.Material).dispose();
      }
      if (shadow) {
        scene.remove(shadow);
        shadow.geometry.dispose();
        (shadow.material as THREE.Material).dispose();
      }
      n = count;
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * RADIAL * 3), 3));
      geometry.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * RADIAL * 3), 3));
      geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * RADIAL * 3), 3));
      const index: number[] = [];
      for (let i = 0; i < n; i++)
        for (let k = 0; k < RADIAL; k++) {
          const a = i * RADIAL + k;
          const b = i * RADIAL + ((k + 1) % RADIAL);
          const c = ((i + 1) % n) * RADIAL + k;
          const d = ((i + 1) % n) * RADIAL + ((k + 1) % RADIAL);
          index.push(a, b, c, b, d, c);
        }
      geometry.setIndex(index);
      tube = new THREE.Mesh(geometry, new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 50, specular: 0x333344 }));
      scene.add(tube);
      const sg = new THREE.BufferGeometry();
      sg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
      shadow = new THREE.LineLoop(sg, new THREE.LineBasicMaterial({ color: INK.flat, transparent: true, opacity: 0.55 }));
      scene.add(shadow);
    };

    const rebuild = () => {
      const { points, wScale } = propsRef.current;
      if (points.length < 3) return;
      if (points.length !== n || !tube || !shadow) allocate(points.length);
      const pos = tube!.geometry.getAttribute('position') as THREE.BufferAttribute;
      const nor = tube!.geometry.getAttribute('normal') as THREE.BufferAttribute;
      const col = tube!.geometry.getAttribute('color') as THREE.BufferAttribute;
      const sp = shadow!.geometry.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < n; i++) {
        const p = points[i];
        const prev = points[(i - 1 + n) % n];
        const next = points[(i + 1) % n];
        t.set(next[0] - prev[0], next[1] - prev[1], next[2] - prev[2]).normalize();
        // A fixed reference direction gives frames with no seam where the loop closes.
        nrm.crossVectors(t, ref3);
        if (nrm.lengthSq() < 1e-6) nrm.crossVectors(t, alt);
        nrm.normalize();
        bin.crossVectors(t, nrm).normalize();
        colour.setStyle(curvatureColour(p[3], wScale));
        for (let k = 0; k < RADIAL; k++) {
          const a = (2 * Math.PI * k) / RADIAL;
          const cx = Math.cos(a);
          const sx = Math.sin(a);
          const nx = cx * nrm.x + sx * bin.x;
          const ny = cx * nrm.y + sx * bin.y;
          const nz = cx * nrm.z + sx * bin.z;
          const v = i * RADIAL + k;
          pos.setXYZ(v, p[0] + RADIUS * nx, p[1] + RADIUS * ny, p[2] + RADIUS * nz);
          nor.setXYZ(v, nx, ny, nz);
          col.setXYZ(v, colour.r, colour.g, colour.b);
        }
        sp.setXYZ(i, p[0], p[1], FLOOR);
      }
      pos.needsUpdate = true;
      nor.needsUpdate = true;
      col.needsUpdate = true;
      sp.needsUpdate = true;
      tube!.geometry.computeBoundingSphere();
      shadow!.geometry.computeBoundingSphere();
    };

    const rebuildLabels = () => {
      clearGroup(labels);
      const { crossings, selected, showNumbers } = propsRef.current;
      crossings.forEach((c, k) => {
        if (!showNumbers && k !== selected) return;
        const chosen = k === selected;
        const sprite = textSprite(String(k + 1), { color: chosen ? INK.accent : INK.muted, size: chosen ? 0.55 : 0.42, font: 'bold 64px system-ui, sans-serif' });
        sprite.position.set(c.x, c.y, Math.max(c.zOver, 0.6) + 0.75);
        labels.add(sprite);
        // A ring on the floor round the crossing's shadow.
        const ring = new THREE.Mesh(
          new THREE.RingGeometry(0.28, chosen ? 0.4 : 0.34, 32),
          new THREE.MeshBasicMaterial({ color: chosen ? INK.accent : INK.muted, transparent: true, opacity: chosen ? 0.9 : 0.5, side: THREE.DoubleSide }),
        );
        ring.position.set(c.x, c.y, FLOOR);
        labels.add(ring);
      });
    };

    return () => {
      if (dirty.current) {
        dirty.current = false;
        rebuild();
      }
      if (labelsDirty.current) {
        labelsDirty.current = false;
        rebuildLabels();
      }
    };
  });

  return <div ref={ref} className="w-full" style={{ height: props.height }} />;
}
