'use client';

import React, { useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { clearGroup, textSprite, useThreeScene } from '@/components/Calculus/shared/three';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { greatCirclePoints, linkingInS3, project, torusCurve, torusImage, torusShares } from '@/lib/poincare/clifford';
import { INK } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { PIECE_A, PIECE_B } from '../Question/pieces';
import { fmt } from './sliceShape';

/**
 * Two solid tori make S³. The tori |z₁| = cos η (z₁ = w + iz, z₂ = x + iy) cut S³ into two solid
 * tori: A, round the unit circle (the great circle z₁ = 0), drawn as the inside of the doughnut, and
 * B, round the z-axis and the point at infinity (the great circle z₂ = 0), everything outside it. At
 * η = 45° the torus is the Clifford torus and the two halves have equal volume. A meridian disc of
 * each solid torus is drawn with its rim on the torus: A’s rim runs once along B and B’s once along A.
 * A loop on the torus that turns p times one way and q times the other links the two cores p and q
 * times, computed by Gauss’s linking integral.
 */

const HEIGHT = 360;
const DEG = Math.PI / 180;
const CORE_RADIUS = 0.035;
/** The z-axis core is drawn this far out each way; the rest of it, and ∞, are off screen. */
const AXIS_LENGTH = 120;

const CORE_A = greatCirclePoints([0, 1, 0, 0], [0, 0, 1, 0], 200);
const CORE_B = greatCirclePoints([1, 0, 0, 0], [0, 0, 0, 1], 200);

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}

function ringMesh(radius: number, colour: string, tube = 0.025) {
  return new THREE.Mesh(new THREE.TorusGeometry(Math.max(1e-4, radius), tube, 10, 96), new THREE.MeshPhongMaterial({ color: colour, emissive: colour, emissiveIntensity: 0.3 }));
}

export function TwoSolidTori() {
  const [etaDeg, setEtaDeg] = useState(45);
  const [discs, setDiscs] = useState(true);
  const [cores, setCores] = useState(true);
  const [loop, setLoop] = useState(false);
  const [cutOpen, setCutOpen] = useState(false);
  const [p, setP] = useState(2);
  const [q, setQ] = useState(1);
  const eta = etaDeg * DEG;
  const atA = etaDeg >= 90; // the torus has shrunk onto A's core
  const atB = etaDeg <= 0; // the torus has shrunk onto B's core
  const img = atA || atB ? null : torusImage(eta);
  const shares = torusShares(eta);

  const coreLink = useMemo(() => linkingInS3(CORE_A, CORE_B), []);
  const loopLinks = useMemo(() => {
    if (!loop || atA || atB || (p === 0 && q === 0)) return null;
    const curve = torusCurve(eta, p, q, 240);
    const a = linkingInS3(curve, CORE_A);
    const b = linkingInS3(curve, CORE_B);
    return a && b ? { a: Math.abs(a.value), b: Math.abs(b.value) } : null;
  }, [loop, eta, p, q, atA, atB]);

  const view = useRef({ etaDeg, discs, cores, loop, cutOpen, p, q });
  view.current = { etaDeg, discs, cores, loop, cutOpen, p, q };

  const ref = useThreeScene({ height: HEIGHT, cameraPosition: [4.6, -6.2, 4.2], minDistance: 2, maxDistance: 40 }, ({ scene }) => {
    const cut = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0.01);
    const torusMat = new THREE.MeshPhongMaterial({
      color: INK.flat,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
      side: THREE.DoubleSide,
      shininess: 60,
    });
    const torusWireMat = new THREE.LineBasicMaterial({ color: 0xcbd5e1, transparent: true, opacity: 0.16 });
    const torusGroup = new THREE.Group();
    const discGroup = new THREE.Group();
    const loopGroup = new THREE.Group();
    const coreGroup = new THREE.Group();
    scene.add(torusGroup, discGroup, loopGroup, coreGroup);

    // The two core circles: A's is the unit circle, B's the z-axis (closing up through ∞).
    coreGroup.add(ringMesh(1, PIECE_A, CORE_RADIUS));
    const axis = new THREE.Mesh(
      new THREE.CylinderGeometry(CORE_RADIUS, CORE_RADIUS, 2 * AXIS_LENGTH, 10),
      new THREE.MeshPhongMaterial({ color: PIECE_B, emissive: PIECE_B, emissiveIntensity: 0.3 }),
    );
    axis.rotation.x = Math.PI / 2;
    coreGroup.add(axis);
    const inf = textSprite('to ∞', { size: 0.28, color: PIECE_B });
    inf.position.set(0.25, 0, 3.4);
    coreGroup.add(inf);

    let seen = '';
    return () => {
      const v = view.current;
      const key = JSON.stringify(v);
      if (key === seen) return;
      seen = key;
      const e = v.etaDeg * DEG;
      const t = v.etaDeg > 0 && v.etaDeg < 90 ? torusImage(e) : null;
      const planes = v.cutOpen ? [cut] : [];
      torusMat.clippingPlanes = planes;
      torusWireMat.clippingPlanes = planes;
      torusMat.needsUpdate = true;
      torusWireMat.needsUpdate = true;

      clearGroup(torusGroup);
      if (t && t.r > 1e-3) {
        const geo = new THREE.TorusGeometry(t.R, t.r, 64, 160);
        torusGroup.add(new THREE.Mesh(geo, torusMat.clone()));
        torusGroup.add(new THREE.LineSegments(new THREE.WireframeGeometry(new THREE.TorusGeometry(t.R, t.r, 12, 36)), torusWireMat.clone()));
      }

      clearGroup(discGroup);
      if (v.discs) {
        // A's meridian disc: the round cross-section of the tube in the plane y = 0, centred at (R, 0, 0).
        if (t && t.r > 1e-3 && t.r < 200) {
          const a = new THREE.Mesh(
            new THREE.CircleGeometry(t.r, 64),
            new THREE.MeshPhongMaterial({ color: PIECE_A, transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false }),
          );
          a.rotation.x = Math.PI / 2;
          a.position.set(t.R, 0, 0);
          discGroup.add(a);
          const rim = ringMesh(t.r, PIECE_A);
          rim.rotation.x = Math.PI / 2;
          rim.position.set(t.R, 0, 0);
          discGroup.add(rim);
        }
        // B's meridian disc: it fills the hole, the disc of radius tan(η/2) in the plane z = 0.
        const hole = v.etaDeg >= 90 ? 1 : t ? t.hole : 0;
        if (hole > 1e-3) {
          discGroup.add(
            new THREE.Mesh(
              new THREE.CircleGeometry(hole, 64),
              new THREE.MeshPhongMaterial({ color: PIECE_B, transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false }),
            ),
          );
          discGroup.add(ringMesh(hole, PIECE_B));
        }
      }

      coreGroup.visible = v.cores;

      clearGroup(loopGroup);
      if (v.loop && t && (v.p !== 0 || v.q !== 0)) {
        const pts = torusCurve(e, v.p, v.q, 480)
          .map((qq) => project(qq))
          .filter((x): x is number[] => !!x)
          .map((x) => new THREE.Vector3(x[0], x[1], x[2]));
        if (pts.length > 3) {
          const curve = new THREE.CatmullRomCurve3(pts, true, 'centripetal');
          loopGroup.add(
            new THREE.Mesh(new THREE.TubeGeometry(curve, 960, 0.03, 8, true), new THREE.MeshPhongMaterial({ color: INK.loop, emissive: INK.loop, emissiveIntensity: 0.35 })),
          );
        }
      }
    };
  });

  let message: string;
  let tone: 'emerald' | 'amber' | undefined;
  if (atB) {
    message = 'At η = 0° the torus has shrunk onto B’s core, the z-axis closed up through ∞: solid torus A has swallowed everything else.';
    tone = 'amber';
  } else if (atA) {
    message = 'At η = 90° the torus has shrunk onto A’s core, the unit circle: solid torus B is everything else, and its meridian disc has grown to the whole unit disc.';
    tone = 'amber';
  } else if (etaDeg === 45) {
    message =
      'The Clifford torus: it splits S³ into two solid tori of exactly equal volume, A inside the doughnut and B outside it, through the point at infinity. The rim of A’s disc runs once round B, and the rim of B’s disc once round A: each meridian is the other’s longitude.';
    tone = 'emerald';
  } else {
    message = `The rim of A’s disc goes round the tube; seen from B it runs once along B’s core, so it is B’s longitude. The rim of B’s disc goes round the hole: A’s longitude. A holds ${fmt(
      (shares?.inside ?? NaN) * 100,
      0,
    )}% of S³ and B ${fmt((shares?.outside ?? NaN) * 100, 0)}%.`;
  }

  let loopText = '';
  if (loop) {
    if (p === 0 && q === 0) loopText = 'A loop that turns neither way is a single point, which links nothing.';
    else if (atA || atB) loopText = 'The torus has collapsed onto a core circle, so the loop lies on a core and the linking number is not defined.';
    else if (loopLinks) {
      const d = gcd(p, q);
      loopText = `The amber loop links A’s core ${loopLinks.a} ${loopLinks.a === 1 ? 'time' : 'times'} and B’s core ${loopLinks.b} ${loopLinks.b === 1 ? 'time' : 'times'}: the number of turns it makes round the tube and round the hole.${
        d > 1 ? ` (With p and q sharing the factor ${d}, it runs ${d} times round the same simpler loop.)` : ''
      }`;
    }
  }

  return (
    <DemoFrame>
      <div className="border-b">
        <div ref={ref} className="w-full" style={{ height: HEIGHT }} />
      </div>
      <DemoControls>
        <LabeledSlider
          label="Which torus: |z₁| = cos η"
          value={etaDeg}
          displayValue={`η = ${etaDeg}°`}
          min={0}
          max={90}
          step={1}
          onValueChange={setEtaDeg}
        />
        <div className="flex flex-wrap gap-2">
          <ToggleButton pressed={discs} onPressedChange={setDiscs}>
            Meridian discs
          </ToggleButton>
          <ToggleButton pressed={cores} onPressedChange={setCores}>
            Core circles
          </ToggleButton>
          <ToggleButton pressed={loop} onPressedChange={setLoop}>
            Loop on the torus
          </ToggleButton>
          <ToggleButton pressed={cutOpen} onPressedChange={setCutOpen}>
            Cut the torus open
          </ToggleButton>
        </div>
        {loop && (
          <div className="grid gap-4 sm:grid-cols-2">
            <LabeledSlider label="Turns round the tube, p" value={p} min={0} max={4} step={1} onValueChange={setP} />
            <LabeledSlider label="Turns round the hole, q" value={q} min={0} max={4} step={1} onValueChange={setQ} />
          </div>
        )}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fmt(Math.cos(eta))} / ${fmt(Math.sin(eta))}`} label="|z₁| / |z₂| on the torus" />
          <DemoStat value={img ? `${fmt(img.R)} / ${fmt(img.r)}` : '—'} label="picture: ring radius / tube radius" />
          <DemoStat value={shares ? `${fmt(shares.inside * 100, 0)}% / ${fmt(shares.outside * 100, 0)}%` : '—'} label="share of S³: A / B" />
          <DemoStat value={coreLink ? Math.abs(coreLink.value) : '—'} label="linking number of the two cores" />
        </div>
        <DemoCallout tone={tone}>{message}</DemoCallout>
        {loopText && <DemoCallout>{loopText}</DemoCallout>}
        <Legend>
          <Key colour={PIECE_A}>solid torus A: its core and meridian disc</Key>
          <Key colour={PIECE_B}>solid torus B (through ∞): its core and meridian disc</Key>
          <Key colour={INK.flat}>the torus between them</Key>
          {loop && <Key colour={INK.loop}>a (p, q) loop on the torus</Key>}
        </Legend>
        <DemoNote>
          Writing a point of S³ as two complex numbers z₁ = w + iz and z₂ = x + iy with |z₁|² + |z₂|² = 1, the torus is where |z₁| = cos η and |z₂| = sin η. Its
          picture is a torus of revolution with ring radius 1/sin η and tube radius cot η. Linking numbers are computed by Gauss’s linking integral after turning S³
          so that neither curve passes through the projection point, and are shown without their sign, which depends on the direction chosen along each curve.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
