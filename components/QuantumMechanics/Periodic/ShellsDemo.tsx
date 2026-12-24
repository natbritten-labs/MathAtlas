'use client';

import React, { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { configurationText, groundConfiguration, solveAtom } from '@/lib/quantum-mechanics/atoms';
import { ELEMENTS } from '@/lib/quantum-mechanics/data/elements';
import { shellName } from '@/lib/quantum-mechanics/hydrogen';
import { BOHR, HARTREE } from '@/lib/quantum-mechanics/units';
import { CanvasBox, DemoCallout, INK, Key, Legend, disc, drawArea, drawAxes, drawCurve, fmt, label, line, makePlot, useCanvas } from '../shared/kit';

/** Any atom up to krypton, solved as the slider moves: its shells of charge and its levels. */

const NOBLE = [2, 10, 18, 36];

export function ShellsDemo() {
  const [Z, setZ] = useState(18);
  const [alone, setAlone] = useState(false);
  const atom = useMemo(() => solveAtom(Z, groundConfiguration(Z)), [Z]);
  const { name, symbol } = ELEMENTS[Z - 1];
  const facts = useMemo(() => {
    // The outermost shell is the one whose electrons sit farthest out.
    const outer = atom.shells
      .map((s) => {
        let m = 0;
        for (let i = 0; i < atom.r.length; i++) m += s.uUp[i] ** 2 * atom.r[i] ** 2 * atom.h;
        return { s, mean: m };
      })
      .reduce((a, b) => (b.mean > a.mean ? b : a));
    let inside = 0;
    for (let i = 0; i < atom.r.length && atom.r[i] < outer.mean; i++) inside += atom.shellDensity[i] * atom.r[i] * atom.h;
    return { ...outer, felt: Z - inside };
  }, [atom, Z]);

  const ref = useCanvas(
    (ctx, w, h) => {
      const mid = w * 0.6;
      // Distance on a square-root scale: the inner shells are tiny.
      const far = Math.sqrt(0.5);
      const pts: [number, number][] = [];
      const outer: [number, number][] = [];
      let max = 0;
      for (let i = 0; i < atom.r.length; i++) {
        const nm = atom.r[i] * BOHR;
        if (nm < 2e-4) continue;
        if (nm > 0.52) break;
        const s = Math.sqrt(nm);
        // Area under the curve still counts electrons: multiply by dr/ds.
        const jac = (2 * s) / BOHR;
        const v = atom.shellDensity[i] * jac;
        pts.push([s, v]);
        const o = facts.s;
        outer.push([s, (o.up * o.uUp[i] ** 2 + o.down * o.uDown[i] ** 2) * jac]);
        max = Math.max(max, v);
      }
      const p = makePlot(mid, h, [0, far], [0, max * 1.1], { left: 28, right: 6, top: 14, bottom: 42 });
      drawAxes(ctx, p, [0.01, 0.1, 0.3].map(Math.sqrt), [], { xLabel: 'distance (nm)', yLabel: 'electrons', fmtX: (v) => String(Number((v * v).toFixed(2))) });
      drawArea(ctx, p, pts, 0, INK.probSoft);
      drawCurve(ctx, p, pts, INK.prob, 2);
      drawCurve(ctx, p, outer, INK.energy, 2);
      ctx.save();
      ctx.translate(mid, 0);
      // Energies on a logarithmic ladder.
      const e = (E: number) => Math.log10(-E * HARTREE);
      const q = makePlot(w - mid, h, [0, 1], [4.4, 0.35], { left: 46, right: 8, top: 14, bottom: 42 });
      drawAxes(ctx, q, [], [1, 2, 3, 4], { xLabel: 'levels', yLabel: 'depth (eV)', fmtY: (v) => (v === 1 ? '10' : v === 2 ? '100' : v === 3 ? '1,000' : '10,000') });
      let lastY = Infinity;
      [...atom.shells]
        .sort((a, b) => a.eUp - b.eUp)
        .forEach((s) => {
          const y = q.y(e(alone ? -(Z * Z) / (2 * s.n * s.n) : s.eUp));
          const isOuter = s === facts.s;
          line(ctx, q.left + 4, y, q.left + q.width * 0.62, y, isOuter ? INK.energy : INK.energySoft, 2);
          const n = s.up + s.down;
          for (let k = 0; k < n; k++) disc(ctx, q.left + 8 + (k / Math.max(10, n)) * q.width * 0.56, y, 2.4, isOuter ? INK.energy : INK.prob);
          const room = alone ? s.l === 0 : true;
          if (room) label(ctx, alone ? `n = ${s.n}` : shellName(s.n, s.l), q.left + q.width * 0.66, Math.min(y, lastY - 11), isOuter ? INK.energy : INK.dim);
          if (room) lastY = Math.min(y, lastY - 11);
        });
      ctx.restore();
    },
    [atom, facts, alone, Z],
  );

  const shellCount = new Set(atom.shells.map((s) => s.n)).size;
  const alkali = [3, 11, 19].includes(Z);
  return (
    <DemoFrame>
      <CanvasBox>
        <canvas ref={ref} className="h-[330px] w-full" role="img" aria-label={`${name}: ${Z} electrons in ${shellCount} shells, the outermost ${shellName(facts.s.n, facts.s.l)}`} />
      </CanvasBox>
      <DemoControls>
        <LabeledSlider label="Protons, and electrons" value={Z} displayValue={`${Z}, ${symbol}`} min={1} max={36} onValueChange={setZ} />
        <ToggleButton pressed={alone} onPressedChange={setAlone}>
          Levels if electrons ignored one another
        </ToggleButton>
        <p className="text-sm">
          <span className="font-medium">{name}:</span> <span className="font-mono">{configurationText(groundConfiguration(Z))}</span>
        </p>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={fmt(facts.felt, 1)} label={`of ${Z} charges felt by ${shellName(facts.s.n, facts.s.l)}`} />
          <DemoStat value={`${fmt(facts.mean * BOHR, 3)} nm`} label={`average distance of ${shellName(facts.s.n, facts.s.l)}`} />
          <DemoStat value={atom.iterations} label="rounds until nothing changed" />
        </div>
        <DemoCallout>
          {alone ? (
            <>Without their mutual push, electrons with the same n would share a level, and every shell would sit deep in the full pull of {Z} {Z === 1 ? 'proton' : 'protons'}.</>
          ) : NOBLE.includes(Z) ? (
            <>{name} has just filled its {Z === 2 ? 'first shell' : 'outer shell'}. Its last electrons are close in and tightly held, and it hardly reacts with anything.</>
          ) : alkali ? (
            <>One electron has started a new shell, far outside the rest. The others hide all but {fmt(facts.felt, 1)} of the {Z} charges from it, so {name.toLowerCase()} gives it up easily.</>
          ) : Z >= 21 && Z <= 30 ? (
            <>From scandium to zinc the new electrons go into 3d, which lies inside the 4s shell already there. The outside of the atom hardly changes, so these metals are much alike.</>
          ) : Z === 1 ? (
            <>One electron and no others to push it. This is the cloud of 1s, seen as a function of distance.</>
          ) : (
            <>Each peak is a shell. Add protons one at a time: the same shells shrink inwards, and the outermost collects new electrons until it is full.</>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.prob}>all the electrons; the area counts them</Key>
          <Key colour={INK.energy}>the outermost subshell</Key>
        </Legend>
        <DemoNote>
          Solved in your browser. Each electron moves in the average field of all, worked out over and over until it settles, with the local spin-density approximation for the rest. Relativity is left out and partly filled shells are averaged to a sphere. Distance is on a square-root scale. The arrangement of electrons is the observed one.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
