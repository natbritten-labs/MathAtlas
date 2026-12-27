'use client';

import { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { contourPoint, heights } from '@/lib/algebraic-topology/morse';
import { sawThrough } from '@/lib/algebraic-topology/saw';
import { makeSurface, type Kind } from '@/lib/algebraic-topology/surface';
import { unit } from '@/lib/polytopes/vec';
import { Callout, INK, Key, LabeledSlider, Legend, plural, Scene3, signed, type Shape3 } from '../shared/kit';
import { tube, twoTone } from '../shared/draw';

const KINDS: { id: Kind; name: string; reach: number }[] = [{ id: 'sphere', name: 'Ball', reach: 1.6 }, { id: 'torus', name: 'Torus', reach: 1.75 }, { id: 'double', name: 'Two handles', reach: 2.1 }, { id: 'triple', name: 'Three handles', reach: 2.3 }];
const group = (n: number) => (n === 0 ? '0' : n === 1 ? 'ℤ' : `ℤ${String(n).split('').map((c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(c)]).join('')}`);
/** Saw a surface in two and put its homology together again from the parts and the cut. */
export function SawDemo() {
  const [kind, setKind] = useState<Kind>('double');
  const [tilt, setTilt] = useState(4);
  const [turn, setTurn] = useState(90);
  const [level, setLevel] = useState(0.5);
  const [apart, setApart] = useState(true);
  const s = useMemo(() => makeSurface(kind, 0.155), [kind]);
  const { h, up, lo, hi } = useMemo(() => {
    const [a, b] = [(tilt * Math.PI) / 180, (turn * Math.PI) / 180];
    const v = unit([Math.sin(a) * Math.sin(b) + 0.003, Math.cos(a) * Math.sin(b) + 0.002, Math.cos(b) + 0.001]);
    const x = heights(s.points, v);
    return { h: x, up: v, lo: Math.min(...x), hi: Math.max(...x) };
  }, [s, tilt, turn]);
  const at = lo + (hi - lo) * level + 1.234e-7;
  const cut = useMemo(() => sawThrough(s, h, at), [s, h, at]);
  const shape = useMemo((): Shape3 => {
    const gap = apart ? 0.2 : 0;
    const away = (p: readonly number[], k: number) => p.map((v, i) => v + k * gap * up[i]);
    const faces = twoTone(s, h, at, INK.space, INK.hollow).map((f) => ({ ...f, loop: f.loop.map((p) => away(p, f.colour === INK.space ? -1 : 1)) }));
    return { faces, rods: cut.curves.flatMap((c) => {
      const p = c.map((e) => contourPoint(s.points, h, e, at));
      return apart ? [...tube(p, INK.loop, 0.026, true), ...tube(p.map((x) => away(x, -1)), INK.loop, 0.01, true), ...tube(p.map((x) => away(x, 1)), INK.loop, 0.01, true)] : tube(p, INK.loop, 0.026, true);
    }) };
  }, [s, h, at, up, cut, apart]);
  const { ranks: r, below, above, whole } = cut;
  const n = cut.curves.length;
  const b1 = [below[1].rank, above[1].rank];
  const cells: { name: string; group: string; tone?: string; next: string }[] = [
    { name: 'H₂ whole', group: group(whole[2].rank), next: String(r.h2) },
    { name: 'H₁ cut', group: group(n), tone: INK.loop, next: String(r.join1) },
    { name: 'H₁ parts', group: b1[0] || b1[1] ? `${group(b1[0])} ⊕ ${group(b1[1])}` : '0', next: String(r.into1) },
    { name: 'H₁ whole', group: group(whole[1].rank), tone: INK.space, next: String(r.cut) },
    { name: 'H₀ cut', group: group(n), tone: INK.loop, next: String(r.join0) },
    { name: 'H₀ parts', group: `${group(below[0].rank)} ⊕ ${group(above[0].rank)}`, next: String(r.into0) },
    { name: 'H₀ whole', group: group(whole[0].rank), next: '0' },
  ];
  return (
    <DemoFrame>
      <Scene3 shape={shape} reach={KINDS.find((k) => k.id === kind)!.reach} label={`A surface sawn along ${plural(n, 'curve')}`} height={(w) => Math.min(460, Math.max(300, w * 0.55))} />
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup aria-label="Surface" value={kind} onValueChange={setKind} options={KINDS.map((k) => ({ value: k.id, label: k.name }))} />
          <ToggleButton pressed={apart} onPressedChange={setApart}>Pull the parts apart</ToggleButton>
        </div>
        <LabeledSlider label="Where the saw goes" value={level} min={0.03} max={0.97} step={0.01} onValueChange={setLevel} displayValue={`${Math.round(100 * level)}%`} />
        <div className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
          <LabeledSlider label="Turn the saw" value={tilt} min={-90} max={90} step={2} onValueChange={setTilt} displayValue={`${signed(tilt)}°`} />
          <LabeledSlider label="Tip the saw" value={turn} min={0} max={90} step={2} onValueChange={setTurn} displayValue={`${turn}°`} />
        </div>
        <Legend>
          <Key colour={INK.space}>one side</Key>
          <Key colour={INK.hollow}>the other side</Key>
          <Key colour={INK.loop}>the cut</Key>
        </Legend>
        <div>
          <p className="mb-2 text-xs text-muted-foreground">The sequence. The small number at each arrow is the rank of that map: what arrives is exactly what the next map kills.</p>
          <div className="flex flex-wrap items-stretch gap-y-2">
            {cells.map((c, i) => (
              <div key={c.name} className="flex items-center">
                <div className="min-w-[4.2rem] rounded-md border border-border px-2 py-1 text-center">
                  <div className="font-mono text-sm font-semibold text-foreground" style={c.tone ? { color: c.tone } : undefined}>{c.group}</div>
                  <div className="text-[10px] text-muted-foreground">{c.name}</div>
                </div>
                {i < cells.length - 1 && <div className="px-1 text-center text-muted-foreground"><div className="font-mono text-[10px] leading-none text-foreground">{c.next}</div><div aria-hidden className="leading-none">→</div></div>}
              </div>
            ))}
          </div>
        </div>
        <Callout>
          {plural(n, 'curve')} in the cut. The parts have {b1[0]} + {b1[1]} independent loops, and {r.join1 === 0 ? 'the cut makes none of them equal' : `gluing makes ${r.join1} of them superfluous`}: {b1[0] + b1[1]} − {r.join1} = {r.into1} survive{r.into1 === 1 ? 's' : ''}. {r.cut ? `Also ${plural(r.cut, 'new loop')} ${r.cut === 1 ? 'appears' : 'appear'} that ${r.cut === 1 ? 'goes' : 'go'} through the cut one way and back another.` : 'No new loop appears, since there is no way to go through the cut and back by another way.'} Together {r.into1} + {r.cut} = {whole[1].rank}, whichever way you saw.
        </Callout>
        <DemoNote>The parts overlap in one thin band round every curve. The maps are worked out by pushing each curve to the grid points on both sides and finding its place there, all in whole numbers. The sum is then compared with the homology of the whole surface, computed on its own from {s.faces.length.toLocaleString('en-US')} triangles.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
