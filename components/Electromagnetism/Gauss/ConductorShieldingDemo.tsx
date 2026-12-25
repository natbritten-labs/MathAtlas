'use client';

import React, { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { EXPONENT_TESTS, shellForce } from '@/lib/electromagnetism/shell';
import { DemoCallout, Grips, INK, Key, Legend, above, arrow, clamp, disc, drawAxes, drawCurve, fmt, label, line, panel, percent, superscript, tick, useCanvas, useOverlay } from '../shared/kit';

/** Inside a charged shell the inverse square law gives exactly nothing. Any other power would not. */

const BEADS = 44;

export function ConductorShieldingDemo() {
  const [n, setN] = useState(2.3);
  const [at, setAt] = useState<[number, number]>([0.45, 0.25]);
  const [box, w, h] = useOverlay();
  const stacked = w < 640;
  const pic = stacked ? { x: w / 2, y: h * 0.22, r: Math.min(w * 0.36, h * 0.18) } : { x: w * 0.24, y: h * 0.5, r: Math.min(w * 0.19, h * 0.37) };
  const r = Math.hypot(...at);
  const F = shellForce(r, n);
  const curve = useMemo(() => {
    const pts: [number, number][] = [];
    for (let i = 0; i <= 240; i++) {
      const x = (i / 240) * 2.2;
      if (Math.abs(x - 1) < 0.006) continue;
      pts.push([x, clamp(shellForce(x, n), -3, 3)]);
    }
    return pts;
  }, [n]);
  const right = stacked ? { x: 0, w } : { x: w * 0.48, w: w * 0.52 };
  const upper = panel(w, h, { ...right, y: stacked ? h * 0.44 : 0, h: stacked ? h * 0.27 : h * 0.5 }, [0, 2.2], [-1.2, 1.6], { left: 46, right: 14, top: 30, bottom: 40 });
  const lower = panel(w, h, { ...right, y: stacked ? h * 0.71 : h * 0.5, h: stacked ? h * 0.29 : h * 0.5 }, [1760, 1990], [-17, 0], { left: 46, right: 14, top: 30, bottom: 40 });

  const ref = useCanvas(
    (ctx) => {
      if (!w) return;
      const { x, y, r: s } = pic;
      disc(ctx, x, y, s, 'rgba(148, 163, 184, 0.06)');
      ctx.strokeStyle = INK.metal;
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.arc(x, y, s, 0, 2 * Math.PI);
      ctx.stroke();
      for (let k = 0; k < BEADS; k++) {
        const a = (2 * Math.PI * k) / BEADS;
        label(ctx, '+', x + s * Math.cos(a), y + s * Math.sin(a), INK.pos, 'center', 'bold 13px ui-sans-serif, system-ui');
      }
      const step = 0.26;
      for (let i = -4; i <= 4; i++)
        for (let j = -4; j <= 4; j++) {
          const [gx, gy] = [i * step, j * step];
          const d = Math.hypot(gx, gy);
          if (d < 0.05 || (d > 0.93 && d < 1.12) || d > 1.25) continue;
          const f = shellForce(d, n);
          const l = Math.sign(f) * Math.min(26, 34 * Math.sqrt(Math.abs(f)));
          if (Math.abs(l) < 0.7) {
            disc(ctx, x + gx * s, y - gy * s, 1.6, INK.Esoft);
            continue;
          }
          arrow(ctx, x + gx * s, y - gy * s, x + gx * s + (gx / d) * l, y - gy * s - (gy / d) * l, INK.E, 1.8);
        }
      // Two narrow cones back to back from the probe: near patch small and close, far patch large and distant.
      if (r < 0.97 && r > 0.02) {
        const [px, py] = [x + at[0] * s, y - at[1] * s];
        const dir = Math.atan2(at[1], at[0]);
        for (const [turn, colour] of [[0, INK.posSoft], [Math.PI, INK.posSoft]] as const) {
          ctx.fillStyle = colour;
          ctx.beginPath();
          ctx.moveTo(px, py);
          for (let k = -6; k <= 6; k++) {
            const a = dir + turn + (k / 6) * 0.16;
            const b = at[0] * Math.cos(a) + at[1] * Math.sin(a);
            const t = -b + Math.sqrt(Math.max(0, b * b + 1 - r * r));
            ctx.lineTo(px + t * s * Math.cos(a), py - t * s * Math.sin(a));
          }
          ctx.closePath();
          ctx.fill();
        }
      }
      if (r > 1e-6) {
        const l = clamp(F * 90, -s * 0.8, s * 0.8);
        arrow(ctx, x + at[0] * s, y - at[1] * s, x + at[0] * s + (at[0] / r) * l, y - at[1] * s - (at[1] / r) * l, INK.force, 3.5);
      }

      drawAxes(ctx, upper, [0, 0.5, 1, 1.5, 2], [-1, 0, 1], { xLabel: 'distance from the centre (radii of the shell)', fmtX: tick, fmtY: tick });
      above(ctx, upper, 'push outwards on a test charge');
      drawCurve(ctx, upper, curve.filter((p) => p[0] < 1), INK.E, 2.8);
      drawCurve(ctx, upper, curve.filter((p) => p[0] > 1), INK.E, 2.8);
      line(ctx, upper.x(1), upper.top, upper.x(1), upper.top + upper.height, INK.metal, 3);
      disc(ctx, upper.x(r), clamp(upper.y(F), upper.top, upper.top + upper.height), 5.5, INK.measured);

      drawAxes(ctx, lower, [1800, 1850, 1900, 1950], [-15, -10, -5, 0], { xLabel: 'year of the experiment', fmtX: tick, fmtY: (v) => (v === 0 ? '1' : `10${superscript(v)}`) });
      above(ctx, lower, 'how far the power could be from 2');
      for (const t of EXPONENT_TESTS) {
        if (t.limit === null) continue;
        const [px, py] = [lower.x(t.year), lower.y(Math.log10(t.limit))];
        line(ctx, px, lower.top, px, py, INK.powerSoft, 2);
        disc(ctx, px, py, 5, INK.power);
        const name = t.who.split(' and ')[0].split(',')[0].split(' ').slice(-1)[0];
        label(ctx, `${name} ${t.year}`, px < lower.x(1850) ? px + 9 : px - 9, py, INK.text, px < lower.x(1850) ? 'left' : 'right');
      }
      const off = Math.abs(n - 2);
      if (off > 1e-6) {
        const y1 = lower.y(Math.log10(off));
        line(ctx, lower.left, y1, lower.left + lower.width, y1, INK.measured, 1.6, [5, 4]);
      }
    },
    [n, at, w, h, curve],
  );

  const exact = Math.abs(n - 2) < 1e-9;
  const ruled = EXPONENT_TESTS.find((t) => t.limit !== null && Math.abs(n - 2) > t.limit);
  return (
    <DemoFrame>
      <div ref={box} className="relative h-[780px] w-full sm:h-[500px]" style={{ background: INK.background }}>
        <canvas ref={ref} className="absolute inset-0 h-full w-full" role="img" aria-label={`A charged shell with force falling as one over r to the ${fmt(n, 2)}. The push at the probe is ${fmt(F, 3)}.`} />
        <Grips
          grips={[{ x: pic.x + at[0] * pic.r, y: pic.y - at[1] * pic.r, name: 'Test charge', value: r < 1 ? 'inside the shell' : 'outside the shell', colour: INK.measured }]}
          onMove={(_, x, y) => {
            const p: [number, number] = [(x - pic.x) / pic.r, (pic.y - y) / pic.r];
            let d = Math.hypot(...p);
            if (d < 1e-6) return;
            const u = [p[0] / d, p[1] / d];
            // Not on the shell itself, where the force jumps.
            if (Math.abs(d - 1) < 0.05) d = d < 1 ? 0.95 : 1.05;
            d = Math.min(d, 1.22);
            setAt([u[0] * d, u[1] * d]);
          }}
        />
      </div>
      <DemoControls>
        <LabeledSlider label="Suppose the force fell as 1/r^n" aria-label="Power n" value={n} displayValue={`n = ${fmt(n, 2)}`} min={1} max={3} step={0.01} onValueChange={setN} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={exact && r < 1 ? 'exactly 0' : fmt(F, 3)} label="push on the test charge (1 = full strength at one radius, for n = 2)" />
          <DemoStat value={r < 1 ? percent((1 - r) / 2, 0) : 'outside'} label="of the way across to the nearest metal" />
        </div>
        <DemoCallout>
          {exact ? (
            <>At n = 2 the arrows inside are gone. The far patch of metal in the cone has more charge, by the square of its distance, and pushes less, by the same square. The two cancel in every direction.</>
          ) : (
            <>
              With n = {fmt(n, 2)} there is a push inside, {n > 2 ? 'towards the centre, because the nearer metal wins' : 'towards the nearest metal, because the larger far side wins'}.{' '}
              {ruled ? `${ruled.who} could already rule out a power this far from 2 in ${ruled.year}.` : ''} Bring n to 2 and it vanishes everywhere at once.
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.E}>push of the shell on a positive charge</Key>
          <Key colour={INK.measured} dot>your test charge</Key>
          <Key colour={INK.pos}>two patches seen along one narrow cone</Key>
          <Key colour={INK.measured} dashed>how far your power is from 2</Key>
        </Legend>
        <DemoNote>
          The shell is evenly charged, and its push is integrated over the whole sphere, not over the ring you see. Arrows are longer where it is stronger, though not in proportion. Limits in the second chart are the largest departure from 2 that each experiment left open: Cavendish about 1/50, Maxwell and MacAlister 1/21,600, Plimpton and Lawton 2 × 10<sup>−9</sup>, and Williams, Faller and Hill, whose result was (2.7 ± 3.1) × 10<sup>−16</sup>. In 1986 a closer look at the geometry of the last one showed it to be about three times more sensitive than its authors had claimed.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
