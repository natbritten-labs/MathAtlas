'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { counts, generate, meshFromPoints, mirrors, mirrorTriangle, nameOf, orbit, reflection, type MirrorGroup } from '@/lib/polytopes/solids';
import { apply, dot, mean, mix, scale, unit } from '@/lib/polytopes/vec';
import { Callout, clamp, disc, fmt, Grip, INK, Keep, line, Pair, Panel, plural, polyline, Stage, tag } from '../shared/kit';
import { Scene3, type Shape3 } from '../shared/Scene3';
import { solid } from '../shared/solid';

const GROUPS: { value: MirrorGroup; label: string }[] = [{ value: '3,3', label: 'Tetrahedron' }, { value: '4,3', label: 'Cube' }, { value: '5,3', label: 'Dodecahedron' }];
type Share = [number, number, number];
const TRI = [[0.5, 0.06], [0.06, 0.86], [0.94, 0.86]] as const;
/** Three mirrors and one point: every place in the triangle between the mirrors gives a solid. */
export function MirrorsDemo() {
  const [group, setGroup] = useState<MirrorGroup>('4,3');
  const [share, setShare] = useState<Share>([0.46, 0.32, 0.22]);
  const world = useMemo(() => {
    const m = mirrors(group);
    return { m, all: generate(m.map((n) => reflection(n))), tri: mirrorTriangle(m) };
  }, [group]);
  // The special places: the corners of the triangle, the best place on each side, and the best place inside.
  const spots = useMemo(() => {
    const { m, tri } = world;
    const at = (want: number[]) => {
      // The point as far from every mirror in `want` as from the others, and on the rest.
      const w = tri.map((t, i) => (want.includes(i) ? 1 / dot(t, m[i]) : 0));
      const s = w[0] + w[1] + w[2];
      return w.map((v) => v / s) as Share;
    };
    return [[0], [1], [2], [0, 1], [1, 2], [0, 2], [0, 1, 2]].map((want) => ({ want, share: at(want) }));
  }, [world]);
  const near = spots.find((s) => Math.hypot(...s.share.map((v, i) => v - share[i])) < 0.012);
  const got = useMemo(() => {
    const { all, tri } = world;
    const p = unit([0, 1, 2].map((i) => share.reduce((s, v, k) => s + v * tri[k][i], 0)));
    const pts = orbit(all, p, 1e-4);
    const mesh = meshFromPoints(pts);
    const s = solid(mesh, { corners: INK.law, ball: 0.026, r: 0.008 });
    const rods: NonNullable<Shape3['rods']> = [];
    // The mirrors, as their great circles on a ball just outside.
    const seen = new Set<string>();
    for (const g of all) {
      const c = tri.map((t) => apply(g, t));
      for (const [i, j] of [[0, 1], [1, 2], [0, 2]]) {
        const key = mean([c[i], c[j]]).map((v) => Math.round(v * 1e4)).join();
        if (seen.has(key)) continue;
        seen.add(key);
        for (let k = 0; k < 6; k++) rods.push({ from: scale(unit(mix(c[i], c[j], k / 6)), 1.12), to: scale(unit(mix(c[i], c[j], (k + 1) / 6)), 1.12), colour: INK.cut, r: 0.0045 });
      }
    }
    return { shape: { faces: s.faces, rods: [...s.rods!, ...rods], balls: [...s.balls!, { at: scale(p, 1.02), colour: INK.answer, r: 0.05 }] }, mesh, n: pts.length };
  }, [world, share]);
  const name = nameOf(got.mesh);
  const { V, E, F } = counts(got.mesh);
  const move = (s: Share) => {
    const c = s.map((v) => clamp(v, 0, 1));
    const t = c[0] + c[1] + c[2] || 1;
    const n = c.map((v) => (v / t < 0.004 ? 0 : v / t));
    const close = spots.find((o) => Math.hypot(...o.share.map((v, i) => v - n[i])) < 0.028);
    setShare((close?.share ?? n) as Share);
  };
  const onEdge = share.filter((v) => v > 0).length;
  const place = (w: number, h: number) => TRI.map(([x, y]) => [w * x, h * y] as const);
  const fromPixel = (x: number, y: number, w: number, h: number): Share => {
    const [a, b, c] = place(w, h);
    const d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
    const u = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / d;
    const v = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / d;
    return [u, v, 1 - u - v];
  };
  const at = (s: Share, w: number, h: number): [number, number] => {
    const t = place(w, h);
    return [s.reduce((q, v, i) => q + v * t[i][0], 0), s.reduce((q, v, i) => q + v * t[i][1], 0)];
  };
  return (
    <DemoFrame>
      <Pair>
        <Panel title="All the mirror images, wrapped into a solid" tone={INK.shape}>
          <Scene3 label={name?.name ?? 'A solid made by three mirrors'} height={(w) => Math.min(400, Math.max(280, w * 0.9))} reach={1.18} shape={got.shape} />
        </Panel>
        <Panel title="The triangle between the three mirrors: drag the point" tone={INK.answer}>
          <Stage
            label="A triangle with a point in it and seven special places"
            height={(w) => Math.min(400, Math.max(280, w * 0.9))}
            draw={(ctx, w, h) => {
              const t = place(w, h);
              ctx.fillStyle = INK.cutSoft;
              ctx.beginPath();
              t.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
              ctx.fill();
              polyline(ctx, [...t, t[0]].map(([x, y]) => [x, y] as [number, number]), INK.cut, 2.5);
              for (const s of spots) disc(ctx, ...at(s.share, w, h), 4, 'rgba(248, 250, 252, 0.65)');
              const [x, y] = at(share, w, h);
              // Its way to each mirror is half an edge of the solid.
              [[1, 2], [0, 2], [0, 1]].forEach(([i, j]) => {
                const [a, b] = [t[i], t[j]];
                const [ux, uy] = [b[0] - a[0], b[1] - a[1]];
                const k = ((x - a[0]) * ux + (y - a[1]) * uy) / (ux * ux + uy * uy);
                line(ctx, x, y, a[0] + k * ux, a[1] + k * uy, INK.answer, 1.4, [4, 4]);
              });
[3, 2, Number(group[0])].forEach((n, i) => tag(ctx, w, `${n} alike round here`, t[i][0], t[i][1] + (i ? 18 : -10), INK.dim));
            }}
            overlay={(w, h) => {
              const [x, y] = at(share, w, h);
              return <Grip x={x} y={y} colour={INK.answer} name="Point between the mirrors" value={share.map((v) => fmt(v)).join(', ')} onMove={(px, py) => move(fromPixel(px, py, w, h))} onNudge={(dx, dy) => { const s = fromPixel(x + 8 * dx, y - 8 * dy, w, h); setShare(clean(s)); }} />;
            }}
          />
        </Panel>
      </Pair>
      <DemoControls>
        <OptionGroup aria-label="Mirrors of the" value={group} onValueChange={setGroup} options={GROUPS} />
        <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
          <span className="mr-1">Special places</span>
          {spots.map((s, i) => <ActionButton key={i} onClick={() => setShare(s.share)} aria-label={`Special place ${i + 1}`}>{['corner 1', 'corner 2', 'corner 3', 'side 1', 'side 2', 'side 3', 'middle'][i]}</ActionButton>)}
        </div>
        <Keep name="first share" value={share[0]} min={0} max={1} onRestore={(v) => setShare((s) => clean([v, s[1], 1 - v - s[1]]))} />
        <Keep name="second share" value={share[1]} min={0} max={1} onRestore={(v) => setShare((s) => clean([s[0], v, 1 - v - s[0]]))} />
        <div className="grid grid-cols-4 gap-2">
          <DemoStat value={world.all.length} label="mirror images of a point" />
          <DemoStat value={V} label="of them different: V" />
          <DemoStat value={E} label="edges" />
          <DemoStat value={F} label="faces" />
        </div>
        <Callout>
          {name && near
            ? `At this special place the solid is the ${name.name}.`
            : onEdge === 1 ? `In a corner of the triangle the point lies on two mirrors at once, and most of its images coincide: only ${V} are left.`
              : onEdge === 2 ? `On a mirror, each image is shared by two. ${name ? `The faces are not all regular yet. Slide along to the white dot and it becomes the ${name.name}.` : ''}`
                : `Somewhere in the middle, all ${plural(world.all.length, 'image')} are different. ${name ? `This is a lopsided ${name.name}. Go to the white dot in the middle, where the three ways to the mirrors are equal.` : ''}`}
        </Callout>
        <DemoNote>The teal lines are the mirrors, drawn on a ball round the solid. The point and its mirror image are the ends of an edge, so at a white dot all edges that are left have the same length.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
function clean(s: readonly number[]): Share {
  const c = s.map((v) => clamp(v, 0, 1));
  const t = c[0] + c[1] + c[2] || 1;
  return c.map((v) => v / t) as Share;
}
