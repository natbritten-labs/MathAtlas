'use client';

import React, { useRef, useState } from 'react';
import * as THREE from 'three';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { clearGroup, textSprite, useThreeScene } from '@/components/Calculus/shared/three';
import { THUNEN_CROPS, freightDistance, landRent, landUse, thunenRings } from '@/lib/economics/economic-geography/von-thunen';
import { LAND, RIVER, WILD, dollars, num } from '../shared/map';

/**
 * Land rent as a landscape: the height above each farm is the rent the
 * winning crop pays for it. On an open plain it is a circus tent, pitched on
 * the market town, its canvas creased where one crop's bid-rent cone gives
 * way to the next, and coloured by the crop below. Add a navigable river
 * through the town and the tent grows a ridge along it: farms beside the
 * water are effectively close to market however far away they are.
 */

const HEIGHT = 440;
/** half-width of the map, km */
const HALF = 140;
/** scene units per km, and per dollar of rent */
const XS = 3 / HALF;
const ZS = 1.9 / 800;
const N = 150;

const BRIGHT = LAND.map((c) => new THREE.Color(c));
const DARK = new THREE.Color(WILD);

export function BidRentTent() {
  const [river, setRiver] = useState(false);
  const [ratio, setRatio] = useState(0.3);
  const [freight, setFreight] = useState(1);
  const stateRef = useRef({ river, ratio, freight });
  stateRef.current = { river, ratio, freight };

  const containerRef = useThreeScene(
    { height: HEIGHT, cameraPosition: [4.2, -6.2, 4.4], target: [0, 0, 0.35], minDistance: 3, maxDistance: 16, autoRotate: true },
    ({ scene }) => {
      const tent = new THREE.Group();
      const extras = new THREE.Group();
      scene.add(tent, extras);

      // the plain: a faint grid every 20 km
      const grid: THREE.Vector3[] = [];
      for (let v = -HALF; v <= HALF + 1e-9; v += 20) {
        grid.push(new THREE.Vector3(v * XS, -HALF * XS, -0.002), new THREE.Vector3(v * XS, HALF * XS, -0.002));
        grid.push(new THREE.Vector3(-HALF * XS, v * XS, -0.002), new THREE.Vector3(HALF * XS, v * XS, -0.002));
      }
      scene.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(grid), new THREE.LineBasicMaterial({ color: 0x334155, transparent: true, opacity: 0.35 })));
      const town = new THREE.Mesh(new THREE.SphereGeometry(0.07, 24, 16), new THREE.MeshPhongMaterial({ color: 0xfde68a, emissive: 0x6b5a1e }));
      scene.add(town);
      const townLabel = textSprite('market town', { size: 0.22, color: '#fde68a' });
      scene.add(townLabel);

      let built = '';
      return () => {
        const s = stateRef.current;
        const key = `${s.river}|${s.ratio}|${s.freight}`;
        if (key === built) return;
        built = key;
        clearGroup(tent);
        clearGroup(extras);
        const r = s.river ? s.ratio : null;
        const positions = new Float32Array((N + 1) * (N + 1) * 3);
        const colors = new Float32Array((N + 1) * (N + 1) * 3);
        const top = landRent(THUNEN_CROPS, 0, s.freight);
        for (let j = 0; j <= N; j++) {
          for (let i = 0; i <= N; i++) {
            const x = -HALF + (2 * HALF * i) / N;
            const y = -HALF + (2 * HALF * j) / N;
            const d = freightDistance(x, y, 0, 0, r);
            const rent = landRent(THUNEN_CROPS, d, s.freight);
            const use = landUse(THUNEN_CROPS, d, s.freight);
            const k = (j * (N + 1) + i) * 3;
            positions[k] = x * XS;
            positions[k + 1] = y * XS;
            positions[k + 2] = rent * ZS;
            const c = use < 0 ? DARK : BRIGHT[use].clone().multiplyScalar(0.55 + 0.45 * (rent / top));
            colors[k] = c.r;
            colors[k + 1] = c.g;
            colors[k + 2] = c.b;
          }
        }
        const index: number[] = [];
        for (let j = 0; j < N; j++) {
          for (let i = 0; i < N; i++) {
            const a = j * (N + 1) + i;
            index.push(a, a + 1, a + N + 2, a, a + N + 2, a + N + 1);
          }
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
        geo.setIndex(index);
        geo.computeVertexNormals();
        tent.add(
          new THREE.Mesh(
            geo,
            new THREE.MeshPhongMaterial({ vertexColors: true, side: THREE.DoubleSide, shininess: 25, specular: 0x222233, flatShading: false })
          )
        );
        town.position.set(0, 0, top * ZS + 0.07);
        townLabel.position.set(0, 0, top * ZS + 0.34);
        if (s.river) {
          const water = new THREE.Mesh(
            new THREE.PlaneGeometry(2 * HALF * XS, 0.07),
            new THREE.MeshBasicMaterial({ color: RIVER, transparent: true, opacity: 0.85, side: THREE.DoubleSide })
          );
          water.position.set(0, 0, 0.004);
          extras.add(water);
          const label = textSprite('river', { size: 0.2, color: RIVER });
          label.position.set(HALF * XS * 0.92, -0.2, 0.12);
          extras.add(label);
        }
      };
    }
  );

  const r = river ? ratio : null;
  const rings = thunenRings(THUNEN_CROPS, 2000, freight);
  const edge = rings.length ? rings[rings.length - 1].to : 0;
  const reach = river ? edge / ratio : edge;
  // farmland area by sampling a fine grid over a wide square (the river ridge runs far)
  const area = (() => {
    const W = Math.max(HALF, reach * 1.05);
    const M = 140;
    let n = 0;
    for (let j = 0; j < M; j++)
      for (let i = 0; i < M; i++) {
        const x = -W + (2 * W * (i + 0.5)) / M;
        const y = -W + (2 * W * (j + 0.5)) / M;
        if (landUse(THUNEN_CROPS, freightDistance(x, y, 0, 0, r), freight) >= 0) n++;
      }
    return (n / (M * M)) * 4 * W * W;
  })();

  return (
    <DemoFrame>
      <div
        ref={containerRef}
        className="w-full"
        style={{ height: HEIGHT }}
        role="img"
        aria-label={`A three-dimensional surface of land rent around the market town, coloured by crop${river ? ', with a ridge running along the river' : ', shaped like a circus tent'}. Drag to rotate.`}
      />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={dollars(landRent(THUNEN_CROPS, 0, freight))} label="rent at the town gate, per hectare" tone="amber" />
          <DemoStat value={`${num(edge, 0)} km`} label="farming reaches, overland" />
          <DemoStat value={`${num(reach, 0)} km`} label="farming reaches, along the river" tone="cyan" />
          <DemoStat value={`${Math.round(area / 1000).toLocaleString('en-US')}k km²`} label="farmland in all" tone="emerald" />
        </div>
        <DemoCallout>
          {river ? (
            <>
              Shipping by river costs {Math.round(ratio * 100)}% of hauling by cart, so a farm on the bank {num(reach * 0.5, 0)} km
              downstream pays the same freight as one {num(reach * 0.5 * ratio, 0)} km inland from town. The tent stretches into
              a ridge along the water, and every ring becomes a long lens around the river.
            </>
          ) : (
            <>
              With no river or road, every direction is alike, so rent falls the same way in all of them: each crop’s bid rent is
              a cone, and the land rent is the highest cone at each point. Look for the creases where gardens hand over to forest,
              forest to grain, and grain to ranching.
            </>
          )}
        </DemoCallout>
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="flex items-end">
            <ToggleButton pressed={river} onPressedChange={setRiver} tone="cyan">
              Navigable river through town
            </ToggleButton>
          </div>
          <LabeledSlider label="River freight (share of overland)" value={ratio} displayValue={`${Math.round(ratio * 100)}%`} min={0.1} max={0.9} step={0.05} disabled={!river} tone="cyan" onValueChange={setRatio} />
          <LabeledSlider label="Overland freight (× today’s)" value={freight} displayValue={`× ${num(freight, 2)}`} min={0.5} max={2} step={0.05} onValueChange={setFreight} />
        </div>
        <DemoNote>
          Drag to orbit, scroll or pinch to zoom. Freight on the cheapest route: straight overland, or overland to the river,
          along it, and overland again; the best route meets the river at the angle whose cosine is the river’s cost ratio,
          the same rule, Snell’s law, that bends light passing between air and water. Map {2 * HALF} km across; illustrative crops as in the first demo.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
