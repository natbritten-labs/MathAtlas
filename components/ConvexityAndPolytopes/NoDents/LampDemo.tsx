'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { area, centroid, inside, kernel, lit, pockets, regular, tidy, type P2 } from '@/lib/polytopes/flat';
import { Callout, clamp, disc, fmt, frame2, Grip, INK, Key, KeepPoint, Legend, polygon, polyline, Stage } from '../shared/kit';

const ROOMS: Record<string, { name: string; room: P2[]; lamp: P2 }> = {
  corner: { name: 'L', room: [[-0.9, -0.8], [0.9, -0.8], [0.9, 0], [-0.1, 0], [-0.1, 0.85], [-0.9, 0.85]], lamp: [0.55, -0.45] },
  star: { name: 'Star', room: Array.from({ length: 10 }, (_, i): P2 => [(i % 2 ? 0.42 : 0.98) * Math.cos(Math.PI / 2 + (i * Math.PI) / 5), (i % 2 ? 0.42 : 0.98) * Math.sin(Math.PI / 2 + (i * Math.PI) / 5)]), lamp: [0.1, 0.62] },
  comb: { name: 'Comb', room: [[-0.95, -0.75], [0.95, -0.75], [0.95, 0.8], [0.6, 0.8], [0.5, -0.35], [0.2, -0.35], [0.15, 0.8], [-0.15, 0.8], [-0.2, -0.35], [-0.5, -0.35], [-0.6, 0.8], [-0.95, 0.8]], lamp: [0, -0.55] },
  spiral: { name: 'Spiral', room: [[-0.95, -0.9], [0.95, -0.9], [0.95, 0.9], [-0.6, 0.9], [-0.6, -0.45], [0.5, -0.45], [0.5, 0.45], [-0.15, 0.45], [-0.15, 0.05], [0.15, 0.05], [0.15, -0.1], [-0.3, -0.1], [-0.3, 0.6], [0.65, 0.6], [0.65, -0.6], [-0.95, -0.6]], lamp: [0.8, 0.1] },
  seven: { name: 'No dents', room: regular(7, 0.95, 0.3), lamp: [0.3, -0.3] },
};
/** A lamp in a room: what it lights, and the places from which it would light everything. */
export function LampDemo() {
  const [name, setName] = useState('corner');
  const [own, setOwn] = useState<P2[] | null>(null);
  const [lamp, setLamp] = useState<P2>(ROOMS.corner.lamp);
  const [trail, setTrail] = useState<P2[] | null>(null);
  const [note, setNote] = useState('');
  const drawing = name === 'own';
  const room = drawing && own ? own : (ROOMS[name] ?? ROOMS.corner).room;
  const light = useMemo(() => lit(room, lamp), [room, lamp]);
  const best = useMemo(() => kernel(room), [room]);
  const whole = Math.abs(area(room));
  const share = Math.min(1, Math.abs(area(light)) / whole);
  const all = share > 0.9995;
  const dents = pockets(room).length;
  const move = (p: P2) => {
    const q: P2 = [clamp(p[0], -1.3, 1.3), clamp(p[1], -1, 1)];
    if (inside(room, q)) setLamp(q);
  };
  const choose = (v: string) => {
    setName(v);
    setNote('');
    if (ROOMS[v]) setLamp(ROOMS[v].lamp);
    else setOwn(null);
  };
  const finish = () => {
    const made = trail && tidy(trail, 36);
    setTrail(null);
    if (!made) {
      setNote('That line crossed itself or was too short. Draw one closed loop.');
      return;
    }
    setNote('');
    setOwn(made);
    const c = centroid(made);
    const k = kernel(made);
    // Start in a corner that is easy to see from, not at the best place.
    const start = made.map((p): P2 => [p[0] + (c[0] - p[0]) * 0.06, p[1] + (c[1] - p[1]) * 0.06]).find((p) => inside(made, p));
    setLamp(start ?? (k.length ? centroid(k) : made[0]));
  };
  const ready = !drawing || own;
  return (
    <DemoFrame>
      <Stage<true>
        label={ready ? 'A room, a lamp, and the part of the room that the lamp lights' : 'An empty floor to draw a room on'}
        height={(w) => Math.min(480, Math.max(300, w * 0.66))}
        draw={(ctx, w, h) => {
          const f = frame2(w, h, 1.06);
          if (trail) polyline(ctx, trail.map(([x, y]) => [f.X(x), f.Y(y)] as [number, number]), INK.shape, 3);
          if (!ready || trail) return;
          polygon(ctx, f, room, '#1e1b2e', null);
          polygon(ctx, f, light, 'rgba(253, 224, 71, 0.42)', null);
          if (best.length) polygon(ctx, f, best, INK.cutSoft, INK.cut, 1.5, [5, 4]);
          polygon(ctx, f, room, null, INK.shape, 3);
          disc(ctx, f.X(lamp[0]), f.Y(lamp[1]), 7, INK.answer);
        }}
        pointer={drawing ? {
          start: (x, y, w, h) => {
            setTrail([frame2(w, h, 1.06).at(x, y) as P2]);
            return true;
          },
          move: (x, y, _s, w, h) => setTrail((t) => [...(t ?? []), frame2(w, h, 1.06).at(clamp(x, 4, w - 4), clamp(y, 4, h - 4)) as P2]),
          end: finish,
        } : undefined}
        overlay={(w, h) => {
          if (!ready || trail) return null;
          const f = frame2(w, h, 1.06);
          return <Grip x={f.X(lamp[0])} y={f.Y(lamp[1])} colour={INK.answer} size={22} name="Lamp" value={`${fmt(lamp[0])}, ${fmt(lamp[1])}`} onMove={(x, y) => move(f.at(x, y))} onNudge={(dx, dy) => move([lamp[0] + 0.03 * dx, lamp[1] + 0.03 * dy])} />;
        }}
      />
      <DemoControls>
        <OptionGroup aria-label="Room" value={name} onValueChange={choose} options={[...Object.entries(ROOMS).map(([value, r]) => ({ value, label: r.name })), { value: 'own', label: 'Draw your own' }]} />
        {drawing && own && <ActionButton onClick={() => { setOwn(null); setNote(''); }}>Draw again</ActionButton>}
        <KeepPoint name="lamp" x={lamp[0]} y={lamp[1]} max={1.7} onRestore={(x, y) => move([x, y])} />
        <Legend>
          <Key colour={INK.answer}>lit</Key>
          <Key colour={INK.cut} dashed>places from which one lamp lights everything</Key>
        </Legend>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={ready ? `${fmt(100 * share, all ? 0 : 1)}%` : '—'} label="of the room is lit" />
          <DemoStat value={ready ? `${fmt((100 * Math.abs(best.length ? area(best) : 0)) / whole, 1)}%` : '—'} label="of the places light it all" />
          <DemoStat value={ready ? dents : '—'} label="dents" />
        </div>
        <Callout>
          {!ready
            ? note || 'Draw the outline of a room in one go. The ends are joined for you.'
            : dents === 0
              ? 'This room has no dents, and the lamp lights all of it wherever you put it. That is what “no dents” means: from every point you can see every other.'
              : all
                ? 'Every corner is lit from here. Move the lamp out of the teal region and a shadow appears.'
                : best.length
                  ? `The lamp leaves ${fmt(100 * (1 - share), 1)}% in the dark. Take it into the teal region, where nothing can hide.`
                  : `The lamp leaves ${fmt(100 * (1 - share), 1)}% in the dark, and there is no place in this room from which one lamp would do.`}
        </Callout>
        <DemoNote>The light goes in straight lines and is not reflected. The teal region is what is left when the room is cut along the line of every wall.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
