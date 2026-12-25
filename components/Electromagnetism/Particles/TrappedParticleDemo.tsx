'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { EARTH_RADIUS, SPECIES, boris, earthField, kineticMeV, lossCone, mirrorLatitude, momentumOf, type Particle } from '@/lib/electromagnetism/particles';
import { C } from '@/lib/electromagnetism/constants';
import { mulberry } from '@/lib/electromagnetism/random';
import { dot, norm, scale, type V3 } from '@/lib/electromagnetism/vec';
import { DEG, DemoCallout, INK, Key, Legend, PlayButtons, fmt, sci, useLatest, useRedraw, useRunning } from '../shared/kit';
import { Stage3, makeThread, type Scene3 } from '../shared/Stage3';
import { dipoleLine, makeEarth } from './earth';

/** Protons caught in the Earth's magnetic field, as in the Van Allen belts, followed turn by turn. */

const TRAIL = 5200;
const RECENT = 260;
const CROWD = 90;
/** The air begins to stop things about 100 km up. */
const FLOOR = 1 + 100 / 6371;
const FAR = 9;
type Kind = 'proton' | 'antiproton';
interface Flyer {
  p: Particle;
  fate: 'up' | 'air' | 'space';
}
interface Run {
  flyers: Flyer[];
  trail: V3[];
  time: number;
  /** Angle gone round the Earth, radians, eastward positive. */
  angle: number;
  /** Highest magnetic latitude reached, radians. */
  top: number;
  crossings: number[];
  sinceShown: number;
}
const inRadii = (x: V3) => scale(x, 1 / EARTH_RADIUS);

export function TrappedParticleDemo() {
  const [kind, setKind] = useState<Kind>('proton');
  const [crowd, setCrowd] = useState<'one' | 'crowd'>('one');
  const [logE, setLogE] = useState(Math.log10(50));
  const [L, setL] = useState(2.5);
  const [pitch, setPitch] = useState(45);
  const [rate, setRate] = useState(0);
  const [running, setRunning] = useRunning();
  const [, redraw] = useRedraw();
  const MeV = 10 ** logE;
  const speedUp = 10 ** rate;
  const run = useRef<Run | null>(null);
  const live = useLatest({ kind, speedUp, L });
  const last = useRef(0);

  const launch = useCallback(() => {
    const random = mulberry(11);
    const flyers = Array.from({ length: crowd === 'one' ? 1 : CROWD }, (_, i): Flyer => {
      const spread = i ? 1 : 0;
      const u = momentumOf('proton', MeV * (1 + spread * 0.7 * (random() - 0.5)));
      const a = pitch * DEG + spread * (random() - 0.5) * 0.5;
      const round = spread * 2 * Math.PI * random();
      const l = L * (1 + spread * 0.12 * (random() - 0.5));
      return { p: { x: [l * EARTH_RADIUS, 0, 0], u: [u * Math.sin(a) * Math.sin(round), u * Math.sin(a) * Math.cos(round), u * Math.cos(a)] }, fate: 'up' };
    });
    run.current = { flyers, trail: [[L, 0, 0]], time: 0, angle: 0, top: 0, crossings: [], sinceShown: 0 };
    redraw();
  }, [crowd, MeV, L, pitch, redraw]);
  useEffect(launch, [launch, kind]);

  const make = useCallback(
    (s: Scene3) => {
      const lines = Array.from({ length: 12 }, () => makeThread(61, INK.B, 0.35, 1.5));
      const old = makeThread(TRAIL, '#c084fc', 0.55, 1.5);
      const fresh = makeThread(RECENT, '#ffffff', 1, 2.5);
      const balls = new THREE.InstancedMesh(new THREE.SphereGeometry(0.045, 14, 10), new THREE.MeshBasicMaterial({ color: '#ffffff' }), CROWD);
      balls.frustumCulled = false;
      s.scene.add(makeEarth(), old.line, fresh.line, balls, ...lines.map((l) => l.line));
      let shown = 0;
      const m = new THREE.Matrix4();
      const rose = new THREE.Color(INK.pos);
      const sky = new THREE.Color(INK.neg);
      return (dt: number) => {
        const r = run.current;
        const { kind: k, speedUp: fast, L: l } = live.current;
        if (l !== shown) {
          shown = l;
          lines.forEach((t, i) => t.set(dipoleLine(l, (i * Math.PI) / 6)));
        }
        if (!r) return;
        const qm = ((k === 'proton' ? 1 : -1) * SPECIES.proton.q) / SPECIES.proton.m;
        const want = Math.min(dt, 0.04) * fast;
        r.flyers.forEach((f, i) => {
          let left = want;
          for (let n = 0; n < 4000 && left > 0 && f.fate === 'up'; n++) {
            const { p } = f;
            const g = Math.sqrt(1 + dot(p.u, p.u));
            const B = norm(earthField(inRadii(p.x)));
            // A fortieth of a turn, or less at the end of the frame.
            const h = Math.min(left, (0.16 * g) / (Math.abs(qm) * B));
            const [x0, y0, z0] = p.x;
            boris(p, qm, h, () => null, (x) => earthField(inRadii(x)));
            left -= h;
            const at = inRadii(p.x);
            const d = norm(at);
            if (d < FLOOR) f.fate = 'air';
            else if (d > FAR) f.fate = 'space';
            if (i) continue;
            r.time += h;
            r.angle += Math.atan2(x0 * p.x[1] - y0 * p.x[0], x0 * p.x[0] + y0 * p.x[1]);
            r.top = Math.max(r.top, Math.abs(Math.asin(at[2] / d)));
            if (z0 < 0 && p.x[2] >= 0) r.crossings.push(r.time);
            r.sinceShown += (h * Math.abs(qm) * B) / g;
            if (r.sinceShown > 0.3) {
              r.sinceShown = 0;
              r.trail.push(at);
              if (r.trail.length > TRAIL) r.trail.splice(0, 400);
            }
          }
        });
        const one = r.flyers.length === 1;
        old.line.visible = fresh.line.visible = one;
        if (one) {
          const tip = inRadii(r.flyers[0].p.x);
          old.set(r.trail);
          fresh.set([...r.trail.slice(-RECENT + 1), tip]);
        }
        (balls.material as THREE.MeshBasicMaterial).color = k === 'proton' ? rose : sky;
        balls.count = r.flyers.length;
        r.flyers.forEach((f, i) => {
          const c = inRadii(f.p.x);
          const size = f.fate !== 'up' && !one ? 0 : one ? 1.5 : 1;
          balls.setMatrixAt(i, m.makeScale(size, size, size).setPosition(c[0], c[1], c[2]));
        });
        balls.instanceMatrix.needsUpdate = true;
        const now = performance.now();
        if (dt > 0 && now - last.current > 160) {
          last.current = now;
          redraw();
        }
      };
    },
    [live, redraw],
  );

  const r = run.current;
  const lead = r?.flyers[0];
  const up = lead?.fate === 'up';
  const cone = lossCone(L) / DEG;
  const u0 = momentumOf('proton', MeV);
  const turnTime = lead ? (2 * Math.PI * Math.sqrt(1 + dot(lead.p.u, lead.p.u))) / ((SPECIES.proton.q / SPECIES.proton.m) * norm(earthField(inRadii(lead.p.x)))) : 0;
  const k = r?.crossings ?? [];
  const bounce = k.length > 1 ? (k[k.length - 1] - k[0]) / (k.length - 1) : null;
  const lap = r && Math.abs(r.angle) > 0.5 ? (r.time * 2 * Math.PI) / Math.abs(r.angle) : null;
  const held = r ? r.flyers.filter((f) => f.fate === 'up').length : 0;
  // Radius of the circle it would make at the equator, in Earth radii.
  const wide = (u0 * C * Math.sin(pitch * DEG)) / ((SPECIES.proton.q / SPECIES.proton.m) * norm(earthField([L, 0, 0])) * EARTH_RADIUS);
  const seconds = (v: number) => (v < 1 ? `${sci(v * 1000, 2)} ms` : `${sci(v, 2)} s`);
  return (
    <DemoFrame>
      <Stage3 make={make} running={running} redraw={`${kind}|${crowd}|${MeV}|${L}|${pitch}`} view={{ turn: 0.5, tilt: 0.38 }} distance={Math.max(7.6, 3.05 * L)} label="The Earth, lines of its magnetic field and a proton moving in it. Drag the background to turn it." className="h-[400px] sm:h-[540px]" />
      <DemoControls>
        <div className="flex flex-wrap gap-3">
          <OptionGroup aria-label="How many" options={[{ value: 'one', label: 'One, with its track' }, { value: 'crowd', label: `A cloud of ${CROWD}` }]} value={crowd} onValueChange={setCrowd} />
          <OptionGroup aria-label="Kind of particle" options={[{ value: 'proton', label: 'Protons' }, { value: 'antiproton', label: 'Antiprotons' }]} value={kind} onValueChange={setKind} />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Energy" value={logE} displayValue={`${fmt(MeV, 0)} MeV`} min={1} max={3} step={0.05} onValueChange={setLogE} />
          <LabeledSlider label="Starts this far from the Earth’s centre" value={L} displayValue={`${fmt(L, 1)} Earth radii`} min={1.3} max={5} step={0.1} onValueChange={setL} />
          <LabeledSlider label="Angle between its motion and the field line" value={pitch} displayValue={`${pitch}°`} min={5} max={90} step={1} onValueChange={setPitch} />
          <LabeledSlider label="Speed of the film" value={rate} displayValue={`${fmt(speedUp, speedUp < 1 ? 2 : 0)} × real time`} min={-1.6} max={1} step={0.1} onValueChange={setRate} />
        </div>
        <div className="flex flex-wrap gap-2">
          <PlayButtons running={running} onToggle={() => setRunning(!running)} />
          <ActionButton onClick={launch}>Launch again</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={up ? seconds(turnTime) : '—'} label="one turn round the field line, here" />
          <DemoStat value={bounce ? seconds(bounce) : pitch === 90 ? 'none' : '—'} label="there and back between north and south" />
          <DemoStat value={lap ? seconds(lap) : '—'} label={`once round the Earth, going ${kind === 'proton' ? 'west' : 'east'}`} />
          <DemoStat value={lead ? `${fmt(kineticMeV('proton', lead.p.u), 3)} MeV` : '—'} label="its energy, which never changes" />
        </div>
        <DemoCallout>
          {crowd === 'crowd' ? (
            <>
              All {CROWD} set out from the same place. The faster ones get round first, and before long the cloud has spread into a ring: a radiation belt. {held < CROWD ? `${CROWD - held} have been lost so far.` : 'None has been lost so far.'}
            </>
          ) : lead?.fate === 'air' ? (
            <>It ran down the field line into the air. {pitch < cone + 3 ? `From here, anything within ${fmt(cone, 0)}° of the field line does.` : wide > 0.25 ? 'Its circles are too wide for the field to change little across them, and the usual rules fail.' : ''} Give it more sideways motion and it will turn back in time.</>
          ) : lead?.fate === 'space' ? (
            <>It got away. At {fmt(MeV, 0)} MeV its circles would be {fmt(wide, 1)} Earth radii wide out here, too wide for the field to hold.</>
          ) : pitch >= 88 ? (
            <>With no motion along the field line it stays over the equator. The field is stronger on the side near the Earth, so each circle is tighter there and it creeps round the planet.</>
          ) : (
            <>
              The field lines crowd together towards the poles, and the stronger field there turns it back. {wide < 0.12 ? `The rule for small circles says it turns at latitude ${fmt(mirrorLatitude(pitch * DEG) / DEG, 0)}°; it has reached ${fmt((r?.top ?? 0) / DEG, 0)}° so far.` : 'Its circles are wide here, so no two bounces are alike.'}
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={kind === 'proton' ? INK.pos : INK.neg} dot>{kind === 'proton' ? 'protons' : 'antiprotons'}</Key>
          <Key colour="#ffffff">track just now</Key>
          <Key colour="#c084fc">track before that</Key>
          <Key colour={INK.B}>magnetic axis and field lines at the starting distance</Key>
        </Legend>
        <DemoNote>
          Everything is to scale, for a field that is a pure dipole. The real one is tilted 9° or so, off centre, and squeezed by the solar wind from about 5 Earth radii out. The inner Van Allen belt is mostly protons of such energies between about 1.2 and 3 radii. The PAMELA satellite reported antiprotons trapped there in 2011.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
