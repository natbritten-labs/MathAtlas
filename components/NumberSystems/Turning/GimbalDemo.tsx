'use client';

import { useMemo, useRef, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { between, carry, fromDials, ringAxes, slerp, times, turn, type Dials, type Quat, type Vec3 } from '@/lib/number-systems/quaternion';
import { Callout, fade, INK, Key, label, LabeledSlider, Legend, Pair, Panel, PlayButtons, SMALL, Stage, useRunning, useSimLoop } from '../shared/kit';
import { craft, CRAFT, makeEye, paintFaces, pointer3, project, ring3, spot3, threads } from '../shared/space';

const DEG = Math.PI / 180;
const rad = (d: Dials): Dials => ({ yaw: d.yaw * DEG, pitch: d.pitch * DEG, roll: d.roll * DEG });
type TripId = 'pole' | 'over' | 'level';
const TRIPS: Record<TripId, { name: string; from: Dials; say: string }> = {
  pole: { name: 'Nose up, to your dials', from: { yaw: -100, pitch: 72, roll: 0 }, say: 'nose nearly straight up' },
  level: { name: 'Level, to your dials', from: { yaw: -60, pitch: 0, roll: 0 }, say: 'level' },
  over: { name: 'Diving, to your dials', from: { yaw: 170, pitch: -65, roll: 30 }, say: 'in a dive' },
};
/** Pitch as read on the dial counts nose-up as positive; the rings turn the other way about the wing axis. */
const attitude = (d: Dials): Quat => fromDials(rad({ ...d, pitch: -d.pitch }));
const STEPS = 120;
const along = (a: Dials, b: Dials, s: number): Dials => ({ yaw: a.yaw + s * (b.yaw - a.yaw), pitch: a.pitch + s * (b.pitch - a.pitch), roll: a.roll + s * (b.roll - a.roll) });
const minus = (v: number) => `${Math.round(v)}°`.replace('-', '−');
export function GimbalDemo() {
  const [dials, setDials] = useState<Dials>({ yaw: 74, pitch: 78, roll: 172 });
  const [trip, setTrip] = useState<TripId>('pole');
  const [s, setS] = useState(0.35);
  const [running, setRunning] = useRunning();
  const box = useRef<HTMLDivElement>(null);
  const clock = useRef(0.35);
  useSimLoop((dt) => { clock.current = (clock.current + dt / 5) % 1.15; setS(Math.min(1, clock.current)); }, running, box);
  const { axes, volume } = ringAxes(rad({ ...dials, pitch: -dials.pitch }));
  const q = attitude(dials);
  const from = TRIPS[trip].from;
  const road = useMemo(() => {
    const [a, b] = [attitude(from), attitude(dials)];
    const byDial = Array.from({ length: STEPS + 1 }, (_, i) => attitude(along(from, dials, i / STEPS)));
    const bySlerp = Array.from({ length: STEPS + 1 }, (_, i) => slerp(a, b, i / STEPS));
    const length = (r: Quat[]) => r.slice(1).reduce((t, v, i) => t + between(r[i], v), 0) / DEG;
    return { byDial, bySlerp, long: length(byDial), short: length(bySlerp) };
  }, [from, dials]);
  const k = Math.round(s * STEPS);
  const locked = volume < 0.05;
  const set = (patch: Partial<Dials>) => setDials((d) => ({ ...d, ...patch }));
  const nose = (r: Quat): Vec3 => carry(r, [0, 0, 1.3]);
  return (
    <DemoFrame>
      <div ref={box}>
        <Pair>
          <Panel title="Three rings, one dial for each">
            <Stage
              height={(w) => Math.min(340, Math.max(280, w * 0.8))}
              label={`Three nested rings holding a craft, at heading ${dials.yaw}, pitch ${dials.pitch} and roll ${dials.roll} degrees.`}
              draw={(ctx, w, h) => {
                const e = makeEye(w, h, 1.95);
                const yaw = turn([0, 1, 0], dials.yaw * DEG);
                const both = times(yaw, turn([1, 0, 0], -dials.pitch * DEG));
                threads(ctx, e, ring3(carry(yaw, [0, 0, 1]), 1.5), fade(INK.one, 0.9), 4);
                threads(ctx, e, ring3(carry(both, [0, 1, 0]), 1.28), fade(INK.two, 0.9), 4);
                const hot = locked ? INK.bad : null;
                paintFaces(ctx, e, craft(q, CRAFT, 0.72));
                pointer3(ctx, e, axes[0].map((v) => 1.5 * v) as unknown as Vec3, axes[0].map((v) => 1.78 * v) as unknown as Vec3, hot ?? INK.one, 3);
                pointer3(ctx, e, axes[1].map((v) => 1.28 * v) as unknown as Vec3, axes[1].map((v) => 1.62 * v) as unknown as Vec3, INK.two, 3);
                pointer3(ctx, e, axes[2].map((v) => 0.9 * v) as unknown as Vec3, axes[2].map((v) => 1.36 * v) as unknown as Vec3, hot ?? INK.out, 3);
                label(ctx, `axes span ${volume.toFixed(2)}`, 8, 13, locked ? INK.bad : INK.text, 'left', SMALL);
              }}
            />
          </Panel>
          <Panel title={`One journey, from ${TRIPS[trip].say} to your dials`}>
            <Stage
              height={(w) => Math.min(340, Math.max(280, w * 0.8))}
              label={`Paths of the nose. Turning all dials at an even rate takes ${Math.round(road.long)} degrees of turning, the direct way ${Math.round(road.short)}.`}
              draw={(ctx, w, h) => {
                const e = makeEye(w, h, 1.72);
                for (let lat = -60; lat <= 60; lat += 30) threads(ctx, e, ring3([0, 1, 0], 1.3 * Math.cos(lat * DEG)).map(([x, , z]) => [x, 1.3 * Math.sin(lat * DEG), z] as Vec3), INK.grid, 1);
                for (let lon = 0; lon < 180; lon += 30) threads(ctx, e, ring3([Math.cos(lon * DEG), 0, Math.sin(lon * DEG)], 1.3), INK.grid, 1);
                threads(ctx, e, road.byDial.map(nose), INK.two, 2.6);
                threads(ctx, e, road.bySlerp.map(nose), INK.one, 2.6);
                spot3(ctx, e, nose(road.bySlerp[0]), 4, INK.exact);
                spot3(ctx, e, nose(road.bySlerp[STEPS]), 4, INK.exact);
                paintFaces(ctx, e, [...craft(road.byDial[k], { hull: INK.two, one: INK.two, two: INK.two, fin: INK.two, alpha: 0.55 }, 0.52), ...craft(road.bySlerp[k], { hull: INK.one, one: INK.one, two: INK.one, fin: INK.one, alpha: 0.85 }, 0.52)]);
                for (const [r, c] of [[road.byDial, INK.two], [road.bySlerp, INK.one]] as const) spot3(ctx, e, nose(r[k]), 5, c);
                const pole = project(e, [0, 1.3, 0]);
                label(ctx, 'straight up', pole.x, pole.y - 12, INK.dim, 'center', SMALL);
              }}
            />
          </Panel>
        </Pair>
      </div>
      <Legend>
        <Key colour={INK.one}>heading ring; direct way</Key>
        <Key colour={INK.two}>pitch ring; dials turned evenly</Key>
        <Key colour={INK.out}>roll axis, along the nose</Key>
      </Legend>
      <DemoControls>
        <LabeledSlider label="Heading" value={dials.yaw} min={-180} max={180} step={2} displayValue={minus(dials.yaw)} onValueChange={(yaw) => set({ yaw })} />
        <LabeledSlider label="Pitch, nose up" value={dials.pitch} min={-90} max={90} step={2} displayValue={minus(dials.pitch)} onValueChange={(pitch) => set({ pitch })} />
        <LabeledSlider label="Roll" value={dials.roll} min={-180} max={180} step={2} displayValue={minus(dials.roll)} onValueChange={(roll) => set({ roll })} />
        <Callout tone={locked ? 'rose' : undefined}>
          {Math.abs(dials.pitch) === 90 ? <><strong>Locked.</strong> The heading axis and the roll axis are now one and the same line. Move either slider: the craft turns the same way about the same axis. Three dials are left, but only two directions of turning. The craft itself is not stuck; the dials are.</>
            : locked ? <><strong>Almost locked.</strong> The heading axis and the roll axis nearly agree, so the craft can hardly be turned in the third direction unless the dials spin wildly.</>
              : <>The three axes span a box of volume {volume.toFixed(2)}. It is 1 when they stand square to each other, at pitch 0, and 0 at pitch 90°. Raise the pitch and watch it go.</>}
        </Callout>
        <p className="text-sm font-medium">A journey to make</p>
        <OptionGroup aria-label="Journey" value={trip} onValueChange={setTrip} options={(Object.keys(TRIPS) as TripId[]).map((v) => ({ value: v, label: TRIPS[v].name }))} />
        <PlayButtons running={running} onToggle={() => setRunning(!running)}>
          <span className="sr-only">journey</span>
        </PlayButtons>
        <LabeledSlider label="Along the journey" value={Math.round(100 * s)} min={0} max={100} displayValue={`${Math.round(100 * s)}%`} onValueChange={(v) => { setRunning(false); clock.current = v / 100; setS(v / 100); }} />
        <Callout>
          {road.long - road.short < 1 ? <>Both ways take {Math.round(road.short)}° of turning here.</>
            : <>Turning all three dials at an even rate takes {Math.round(road.long)}° of turning in all. The direct way, along an arc in the unit quaternions, takes {Math.round(road.short)}°, at a steady speed and about one axis.</>}
        </Callout>
        <DemoNote>The heading ring carries the pitch ring, which carries the craft. The dials move straight from their first readings to the last, without taking a short cut from −180° to 180°. In July 1969 the guidance platform of Apollo 11 had three rings like these, and its crew had to keep clear of the attitudes that would lock it.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
