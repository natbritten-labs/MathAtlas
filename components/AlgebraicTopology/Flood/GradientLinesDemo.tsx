'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { groupName, homology } from '@/lib/algebraic-topology/algebra';
import { flowLines } from '@/lib/algebraic-topology/flow';
import { heights } from '@/lib/algebraic-topology/morse';
import { makeSurface, type Kind } from '@/lib/algebraic-topology/surface';
import { unit } from '@/lib/polytopes/vec';
import { Callout, INK, Key, LabeledSlider, Legend, plural, Scene3, signed, type Shape3 } from '../shared/kit';
import { blendHex, rounded, skin, tube } from '../shared/draw';

const KINDS: { id: Kind; name: string; reach: number }[] = [{ id: 'sphere', name: 'Ball', reach: 1.25 }, { id: 'torus', name: 'Torus', reach: 1.42 }, { id: 'double', name: 'Two handles', reach: 1.5 }];
const DOT = { pit: INK.fill, pass: INK.loop, peak: INK.wrong } as const;
/** Lines of steepest fall between critical points, counted with sign, are the boundary maps of a small chain complex. */
export function GradientLinesDemo() {
  const [kind, setKind] = useState<Kind>('double');
  const [turn, setTurn] = useState(24);
  const [tip, setTip] = useState(32);
  const s = useMemo(() => makeSurface(kind, 0.15), [kind]);
  const up = useMemo(() => {
    const [a, b] = [(turn * Math.PI) / 180, (tip * Math.PI) / 180];
    return unit([Math.sin(a) * Math.cos(b) + 0.0017, Math.cos(a) * Math.cos(b), Math.sin(b) + 0.0031]);
  }, [turn, tip]);
  const h = useMemo(() => heights(s.points, up), [s, up]);
  const flow = useMemo(() => flowLines(s, h), [s, h]);
  const [lo, hi] = [Math.min(...h), Math.max(...h)];
  const names = useMemo(() => {
    const m = new Map<number, string>();
    for (const [k, letter] of [['pit', 'p'], ['pass', 's'], ['peak', 'm']] as const) flow.critical.filter((c) => c.kind === k).forEach((c, i) => m.set(c.corner, `${letter}${'₁₂₃₄₅₆₇₈₉'[i] ?? i + 1}`));
    return m;
  }, [flow]);
  const shape = useMemo((): Shape3 => {
    const lift = (v: number, k = 0.02) => s.points[v].map((x, i) => x + k * s.normals[v][i]);
    const lines = (list: typeof flow.down, colour: string) => list.flatMap((l) => tube(rounded(l.walk.map((v) => lift(v)), 2), colour, 0.018));
    return {
      faces: skin(s, INK.space, { corner: s.points.map((_, v) => blendHex('#3b1130', '#f58aa2', (h[v] - lo) / (hi - lo))) }),
      rods: [...lines(flow.down, INK.loop), ...lines(flow.up, INK.wrong)],
      balls: flow.critical.map((c) => ({ at: lift(c.corner, 0.03), colour: DOT[c.kind], r: 0.07 })),
      labels: flow.critical.map((c) => ({ at: lift(c.corner, 0.2), text: names.get(c.corner)!, colour: DOT[c.kind] })),
    };
  }, [s, h, lo, hi, flow, names]);
  const of = (k: 'pit' | 'pass' | 'peak') => flow.critical.filter((c) => c.kind === k).map((c) => names.get(c.corner)!);
  const [pits, passes, peaks] = [of('pit'), of('pass'), of('peak')];
  const sum = (c: Map<number, number>, list: string[]) => [...c].sort((a, b) => a[0] - b[0]).map(([k, v], i) => `${v < 0 ? (i ? ' − ' : '−') : i ? ' + ' : ''}${Math.abs(v) === 1 ? '' : Math.abs(v)}${list[k]}`).join('') || '0';
  const x = flow.complex;
  return (
    <DemoFrame>
      <Scene3 shape={shape} reach={KINDS.find((k) => k.id === kind)!.reach} label={`${plural(pits.length, 'pit')}, ${plural(passes.length, 'pass', 'passes')} and ${plural(peaks.length, 'peak')} with the lines between them`} height={(w) => Math.min(480, Math.max(290, w * 0.6))} />
      <DemoControls>
        <OptionGroup aria-label="Surface" value={kind} onValueChange={setKind} options={KINDS.map((k) => ({ value: k.id, label: k.name }))} />
        <div className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
          <LabeledSlider label="Which way is up: turn" value={turn} min={0} max={180} step={2} onValueChange={setTurn} displayValue={`${turn}°`} />
          <LabeledSlider label="Which way is up: tip" value={tip} min={-90} max={90} step={2} onValueChange={setTip} displayValue={`${signed(tip)}°`} />
        </div>
        <ActionButton onClick={() => { setTurn(2 * Math.floor(Math.random() * 91)); setTip(2 * Math.floor(Math.random() * 91) - 90); }}>Another way up</ActionButton>
        <Legend><Key colour={DOT.pit} dot>pits p</Key><Key colour={DOT.pass} dot>passes s, and the ways down from them</Key><Key colour={DOT.peak} dot>peaks m, and the ways up to them</Key></Legend>
        {x ? (
          <div className="grid gap-x-6 gap-y-1 font-mono text-sm sm:grid-cols-2">
            {x.d[1].map((c, i) => <span key={passes[i]}>∂{passes[i]} = {sum(c, pits)}</span>)}
            {x.d[2].map((c, i) => <span key={peaks[i]}>∂{peaks[i]} = {sum(c, passes)}</span>)}
          </div>
        ) : <p role="status" className="text-sm text-orange-400">Seen from this way up, three valleys meet in one pass, or two lines run into each other. Turn a little further.</p>}
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={`${pits.length}, ${passes.length}, ${peaks.length}`} label="pits, passes and peaks" tone="amber" />
          <DemoStat value={x ? homology(x).map(groupName).join(', ') : '–'} label="homology of the little complex made of them" />
        </div>
        <Callout>Two ways lead down from each pass. If they end in the same pit, that pit counts once + and once −, and the boundary of the pass is 0. {passes.length} passes, {pits.length + peaks.length} other points and the lines between them know the homology of a surface with {s.faces.length.toLocaleString('en-US')} triangles.</Callout>
        <DemoNote>A peak’s boundary is read from the sides on which its slopes touch the yellow lines. This way of finding homology from critical points and the lines between them is due to René Thom, Stephen Smale and John Milnor. Edward Witten found it again from physics in 1982, and Andreas Floer carried it to infinitely many dimensions.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
