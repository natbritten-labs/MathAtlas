'use client';

import React, { useMemo, useRef, useState } from 'react';
import { describe, group } from '@/lib/group-theory/catalogue';
import { asGroup, isNormal } from '@/lib/group-theory/finite';
import { lattice } from '@/lib/group-theory/lattice';
import { MathText } from '@/components/shared/MathText';
import { DemoCallout, DemoControls, DemoFrame, DemoStat, INK, OptionGroup, alpha, label, mark, shade } from '../shared/kit';
import { GraphView, arrowsOf } from '../shared/GraphView';
import { Space } from '../shared/Space';

const GROUPS = ['Z_12', 'D_4', 'Q_8', 'Z_2 × Z_2 × Z_2', 'D_6', 'A_4', 'S_4', 'A_5'];

/** Every subgroup of a group, smaller ones below the larger ones that contain them. */
export function SubgroupHighlighter() {
  const [name, setName] = useState('S_4');
  const G = group(name);
  const L = lattice(G);
  const [pick, setPick] = useState(() => lattice(group('S_4')).subgroups.findIndex((H) => H.length === 4 && isNormal(group('S_4'), H)));
  const at = Math.min(pick, L.subgroups.length - 1);
  const H = L.subgroups[at];
  const members = useMemo(() => new Set(H), [H]);
  const kinds = useMemo(() => L.families.map((f) => describe(asGroup(G, L.subgroups[f[0]]).group)), [G, L]);
  const links = useMemo(() => arrowsOf(G, G.gens), [G]);
  const spots = useRef<{ x: number; y: number; r: number }[]>([]);
  const above = useMemo(() => {
    const down = new Set([at]);
    // A set can be added to while it is gone through, and the new members are visited too.
    for (const i of down) for (const b of L.below[i]) down.add(b);
    const up = new Set([at]);
    for (let changed = true; changed;) {
      changed = false;
      L.below.forEach((bs, i) => {
        if (!up.has(i) && bs.some((b) => up.has(b))) {
          up.add(i);
          changed = true;
        }
      });
    }
    return { down, up };
  }, [L, at]);
  const normal = L.families[L.family[at]].length === 1;
  const family = L.families[L.family[at]];
  const normals = L.families.filter((f) => f.length === 1).length;
  const near = (from: number, key: string) => {
    const row = L.rows.findIndex((r) => r.includes(from));
    const i = L.rows[row].indexOf(from);
    if (key === 'ArrowLeft') return L.rows[row][Math.max(0, i - 1)];
    if (key === 'ArrowRight') return L.rows[row][Math.min(L.rows[row].length - 1, i + 1)];
    const next = L.rows[row + (key === 'ArrowUp' ? 1 : -1)];
    if (!next) return from;
    return next.reduce((a, b) => (Math.abs(L.place[b].x - L.place[from].x) < Math.abs(L.place[a].x - L.place[from].x) ? b : a));
  };

  return (
    <DemoFrame>
      <div className="grid gap-px bg-white/10 md:grid-cols-[3fr_2fr]">
        <Space
          still
          height={460}
          label={`The ${L.subgroups.length} subgroups of a group of order ${G.n}. Chosen: ${kinds[L.family[at]]}, with ${H.length} elements. Use the arrow keys to move about.`}
          onKey={(k) => {
            if (!k.startsWith('Arrow')) return false;
            setPick(near(at, k));
            return true;
          }}
          draw={(ctx, { width: w, height: h }) => {
            const [x0, x1, y0, y1] = [34, w - 8, 26, h - 26];
            const widest = Math.max(...L.rows.map((r) => r.length));
            const r = Math.max(4, Math.min(19, ((x1 - x0) / widest) * 0.44));
            const p = L.place.map((q) => ({ x: x0 + (x1 - x0) * q.x, y: y1 - (y1 - y0) * q.y, r }));
            spots.current = p;
            L.rows.forEach((row) => label(ctx, String(L.subgroups[row[0]].length), 8, p[row[0]].y, INK.dim, 'left', '12px ui-sans-serif, system-ui, sans-serif'));
            for (const pass of [false, true]) L.below.forEach((bs, i) => bs.forEach((b) => {
              const on = (above.down.has(i) && above.down.has(b)) || (above.up.has(i) && above.up.has(b));
              if (on !== pass) return;
              ctx.strokeStyle = on ? INK.home : 'rgba(148, 163, 184, 0.28)';
              ctx.lineWidth = on ? 2 : 1;
              ctx.beginPath();
              ctx.moveTo(p[i].x, p[i].y);
              ctx.lineTo(p[b].x, p[b].y);
              ctx.stroke();
            }));
            const texts = kinds.map((k) => k.replace(/ /g, ''));
            p.forEach((q, i) => {
              const f = L.family[i];
              const c = shade(f, Math.max(L.families.length, 2));
              const alone = L.families[f].length === 1;
              ctx.beginPath();
              // Normal subgroups are squares, and the rest are discs.
              if (alone) ctx.roundRect(q.x - r, q.y - r, 2 * r, 2 * r, r * 0.3);
              else ctx.arc(q.x, q.y, r, 0, 2 * Math.PI);
              ctx.fillStyle = INK.background;
              ctx.fill();
              ctx.fillStyle = above.down.has(i) || above.up.has(i) || L.family[at] === f ? c : alpha(c, 0.45);
              ctx.fill();
              if (i === at) {
                ctx.strokeStyle = INK.home;
                ctx.lineWidth = 3;
                ctx.stroke();
              }
              const len = texts[f].replace(/[_{}^]/g, '').length;
              const size = Math.min(13, (r * (alone ? 1.66 : 1.5)) / (len * 0.56));
              if (size >= 9) mark(ctx, texts[f], q.x, q.y + 0.5, size);
            });
          }}
          onTap={(x, y) => {
            let best = -1;
            let d = 22;
            spots.current.forEach((p, i) => {
              const q = Math.hypot(p.x - x, p.y - y);
              if (q < d) [best, d] = [i, q];
            });
            if (best >= 0) setPick(best);
          }}
        />
        <GraphView
          id={name}
          n={G.n}
          links={links}
          twoWay={G.gens.map((g) => G.mul[g * G.n + g] === 0)}
          height={460}
          label={`The Cayley diagram of the group, with the ${H.length} elements of the chosen subgroup lit.`}
          colour={(i) => (i === 0 ? INK.home : members.has(i) ? shade(L.family[at], Math.max(L.families.length, 2)) : '#334155')}
          size={(i) => (members.has(i) ? 1.25 : 0.7)}
          look={() => ({ opacity: 0.3 })}
          text={(i) => (members.has(i) && G.n <= 24 ? G.names[i] : null)}
        />
      </div>
      <DemoControls>
        <OptionGroup aria-label="Group" options={GROUPS.map((g) => ({ value: g, label: <MathText>{g}</MathText> }))} value={name} onValueChange={(v) => {
          setName(v);
          setPick(Math.floor(lattice(group(v)).subgroups.length / 2));
        }} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={L.subgroups.length} label="subgroups" />
          <DemoStat value={normals} label="of them normal (squares)" />
          <DemoStat value={L.families.length} label="colours: families of conjugates" />
        </div>
        <DemoCallout>
          Chosen: <strong><MathText>{kinds[L.family[at]]}</MathText></strong>, {H.length === 1 ? 'the identity by itself' : H.length === G.n ? 'the whole group' : <>{H.length} of the {G.n} elements</>}. {H.length} goes into {G.n} exactly {G.n / H.length} {G.n === H.length ? 'time' : 'times'}.{' '}
          {normal ? <>It is normal: no conjugation moves it.</> : <>It is one of {family.length} subgroups of its colour, and conjugation carries any of them to any other.</>}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
