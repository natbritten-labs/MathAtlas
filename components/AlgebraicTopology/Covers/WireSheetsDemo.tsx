'use client';

import { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { deckMoves, follow, formatPerm, isConnected, loopsUpstairs, permOf, pieces, swapWires, type Cover } from '@/lib/algebraic-topology/covers';
import { Callout, INK, Keep, Key, Legend, LETTER, plural, Scene3, useRunning, wordText, type Hit, type Shape3 } from '../shared/kit';
import { tube } from '../shared/draw';

const STEPS = 40;
/** The figure eight lying flat: letter 0 goes round one ring, letter 1 round the other, both starting at the crossing. */
const flat = (letter: number, t: number): [number, number] => {
  const a = 2 * Math.PI * t;
  return letter === 0 ? [-0.62 * (1 - Math.cos(a)), 0.62 * Math.sin(a)] : [0.62 * (1 - Math.cos(a)), 0.62 * Math.sin(a)];
};
const FLOOR = -0.85;
const PRESETS: { id: string; name: string; cover: Cover }[] = [
  { id: 'three', name: 'Three sheets', cover: { sheets: 3, perms: [[1, 0, 2], [0, 2, 1]] } },
  { id: 'ring', name: 'A ring of four', cover: { sheets: 4, perms: [[1, 2, 3, 0], [1, 2, 3, 0]] } },
  { id: 'square', name: 'Two by two', cover: { sheets: 4, perms: [[1, 0, 3, 2], [2, 3, 0, 1]] } },
  { id: 'six', name: 'All six orders of three things', cover: { sheets: 6, perms: [[1, 0, 3, 2, 5, 4], [2, 5, 4, 1, 0, 3]] } },
  { id: 'loose', name: 'Four loose sheets', cover: { sheets: 4, perms: [[0, 1, 2, 3], [0, 1, 2, 3]] } },
];
const SHEETS = ['#fb7185', '#2dd4bf', '#a78bfa', '#f472b6', '#a3e635', '#22d3ee'];
/** Wire the sheets of a covering space and watch one point below move on every sheet at once. */
export function WireSheetsDemo() {
  const [preset, setPreset] = useState('three');
  const [cover, setCover] = useState(PRESETS[0].cover);
  const [picked, setPicked] = useState<{ letter: number; sheet: number } | null>(null);
  const [word, setWord] = useState<number[]>([1, 2]);
  const [running, setRunning] = useRunning();
  const [place, setPlace] = useState<{ letter: number; t: number }>({ letter: 0, t: 0.15 });
  const clock = useRef(0);
  const n = cover.sheets;
  const gap = 1.75 / Math.max(3, n);
  const height = (s: number) => FLOOR + 0.42 + gap * s;
  const strand = useMemo(() => (letter: number, s: number, t: number): number[] => {
    const u = t * t * (3 - 2 * t);
    const to = cover.perms[letter][s];
    const [x, z] = flat(letter, t);
    return [x, FLOOR + 0.42 + gap * (s + (to - s) * u), z];
  }, [cover, gap]);
  const still = useMemo((): Shape3 => {
    const path = (f: (t: number) => number[]) => Array.from({ length: STEPS + 1 }, (_, i) => f(i / STEPS));
    return {
      rods: [
        ...[0, 1].flatMap((l) => tube(path((t) => [flat(l, t)[0], FLOOR, flat(l, t)[1]]), LETTER[l], 0.022)),
        ...[0, 1].flatMap((l) => cover.perms[l].flatMap((_, s) => tube(path((t) => strand(l, s, t)), picked?.letter === l && picked.sheet === s ? INK.law : LETTER[l], picked?.letter === l && picked.sheet === s ? 0.022 : 0.014).map((r) => ({ ...r, id: 10 * l + s })))),
        { from: [0, FLOOR, 0], to: [0, height(n - 1), 0], colour: '#475569', r: 0.005 },
      ],
      balls: [{ at: [0, FLOOR, 0], colour: INK.law, r: 0.045 }, ...cover.perms[0].map((_, s) => ({ at: [0, height(s), 0], colour: SHEETS[s], r: 0.05 }))],
      labels: cover.perms[0].map((_, s) => ({ at: [0, height(s) + 0.1, 0], text: String(s + 1), colour: SHEETS[s] })),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- height follows from cover and gap
  }, [cover, strand, picked, n]);
  /** Where the point below is, and all points above it, while the word is being run. */
  const at = (clockNow: number): { below: number[]; above: number[][] } => {
    if (!word.length || !running) {
      const { letter, t } = place;
      const [x, z] = flat(letter, t);
      return { below: [x, FLOOR, z], above: cover.perms[letter].map((_, s) => strand(letter, s, t)) };
    }
    const u = clockNow % word.length;
    const i = Math.floor(u);
    const x = word[i];
    const t = x > 0 ? u - i : 1 - (u - i);
    const l = Math.abs(x) - 1;
    const [px, pz] = flat(l, t);
    const before = word.slice(0, i);
    return {
      below: [px, FLOOR, pz],
      // Name each point by the sheet on which it set out.
      above: cover.perms[0].map((_, s) => {
        const now = follow(cover, before, s);
        return strand(l, x > 0 ? now : cover.perms[l].indexOf(now), t);
      }),
    };
  };
  const live = useRef({ at, still, running });
  live.current = { at, still, running };
  const frame = (dt: number): Shape3 => {
    if (live.current.running) clock.current += dt * 0.55;
    const { below, above } = live.current.at(clock.current);
    return {
      ...live.current.still,
      rods: [...live.current.still.rods!, ...above.map((p) => ({ from: below, to: p, colour: '#334155', r: 0.004 }))],
      balls: [...live.current.still.balls!, { at: below, colour: INK.loop, r: 0.062 }, ...above.map((p, s) => ({ at: p, colour: SHEETS[s], r: 0.055 }))],
    };
  };
  const onTap = (hit: Hit) => {
    if (hit.kind !== 'rod') return;
    const [letter, sheet] = [Math.floor(hit.id / 10), hit.id % 10];
    if (picked && picked.letter === letter && picked.sheet !== sheet) {
      setCover(swapWires(cover, letter, picked.sheet, sheet));
      setPreset('');
      setPicked(null);
    } else setPicked(picked?.letter === letter && picked.sheet === sheet ? null : { letter, sheet });
  };
  const one = isConnected(cover);
  const deck = one ? deckMoves(cover) : [];
  const regular = one && deck.length === n;
  const moved = permOf(cover, word);
  const home = moved.filter((s, i) => s === i).length;
  const upstairs = one ? loopsUpstairs(cover) : [];
  const flatDisc = permOf(cover, [1, 2, -1, -2]).every((s, i) => s === i);
  const load = (id: string) => {
    setPreset(id);
    setCover(PRESETS.find((p) => p.id === id)!.cover);
    setPicked(null);
  };
  const reload = (perms: number[][]) => {
    setCover({ sheets: perms[0].length, perms });
    setPreset('');
    setPicked(null);
  };
  return (
    <DemoFrame>
      <Scene3 shape={still} onFrame={frame} onTap={onTap} reach={1.62} label={`A covering of the figure eight with ${n} sheets`} height={(w) => Math.min(540, Math.max(340, w * 0.7))} />
      <DemoControls>
        <OptionGroup aria-label="Wiring" value={preset} onValueChange={load} options={PRESETS.map((p) => ({ value: p.id, label: p.name }))} />
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton disabled={n >= 6} onClick={() => reload(cover.perms.map((p) => [...p, n]))}>One more sheet</ActionButton>
          <ActionButton disabled={n <= 1} onClick={() => reload(cover.perms.map((p) => p.filter((_, s) => s !== n - 1).map((v) => (v === n - 1 ? p[n - 1] : v))))}>One sheet less</ActionButton>
          {[0, 1].map((l) => <ActionButton key={l} disabled={n < 2} onClick={() => { const k = Math.floor(Math.random() * (n - 1)); reload(swapWires(cover, l, k, k + 1).perms); }}>Cross two {l ? 'orange' : 'blue'} wires</ActionButton>)}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Walk below:</span>
          {[1, -1, 2, -2].map((x) => <ActionButton key={x} disabled={word.length >= 8} onClick={() => { setWord([...word, x]); clock.current = word.length; setRunning(true); }}>{wordText([x])}</ActionButton>)}
          <ActionButton disabled={!word.length} onClick={() => setWord(word.slice(0, -1))}>Back</ActionButton>
          <ToggleButton pressed={running} onPressedChange={setRunning}>Walk the loop</ToggleButton>
        </div>
        {!running && <input type="range" className="range w-full" aria-label="Where the point below is" min={0} max={2} step={0.01} value={place.letter + place.t} onChange={(e) => { const v = Math.min(1.999, Number(e.target.value)); setPlace({ letter: Math.floor(v), t: v % 1 }); }} />}
        <Keep name="place" value={place.letter + place.t} min={0} max={2} onRestore={(v) => setPlace({ letter: Math.min(1, Math.floor(v)), t: v % 1 })} />
        <Legend>
          <Key colour={LETTER[0]}>a, and what lies over it</Key>
          <Key colour={LETTER[1]}>b, and what lies over it</Key>
          <Key colour={INK.loop} dot>the point below</Key>
        </Legend>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={formatPerm(cover.perms[0])} label="where a takes the sheets" tone="cyan" />
          <DemoStat value={formatPerm(cover.perms[1])} label="where b takes them" tone="orange" />
          <DemoStat value={one ? deck.length : '–'} label={one ? 'moves of the whole tower that nobody below can notice' : 'no single tower: it is in pieces'} />
        </div>
        <Callout>
          {word.length ? <>The loop {wordText(word)} shuffles the sheets as {formatPerm(moved)}. {home === n ? 'Every point comes back to where it set out, so this loop lifts to loops only.' : home ? `${plural(home, 'point')} of ${n} ${home === 1 ? 'comes' : 'come'} back to where ${home === 1 ? 'it' : 'they'} set out.` : 'Nobody comes back to where they set out: the loop below closes, its lifts do not.'} </> : 'Press letters to walk a loop below. '}
          {!one ? `The wires fall into ${new Set(pieces(cover)).size} separate towers.` : regular ? 'All sheets look alike from inside: for any two there is a move that takes one to the other. Such a covering is called regular.' : `The sheets do not all look alike: only ${plural(deck.length, 'move')} of the tower ${deck.length === 1 ? 'fits' : 'fit'} over ${deck.length === 1 ? 'itself, the one that does nothing' : 'themselves'}. The covering is not regular.`}
        </Callout>
        {one && <p className="text-xs text-muted-foreground">Loops below that stay loops when they start on sheet 1 are put together from <span className="font-mono text-foreground">{upstairs.map((w) => wordText(w)).join(',  ')}</span>. That makes {upstairs.length} = {n} + 1 letters with no rule between them.</p>}
        <DemoNote>To change the wiring by hand, tap one strand and then another of the same colour, and their upper ends change places. {flatDisc ? 'With this wiring aba⁻¹b⁻¹ brings every sheet home, so a disc can be glued along it on every sheet: the tower also covers a torus.' : 'Here aba⁻¹b⁻¹ does not bring every sheet home, so this wiring would not work over a torus.'} Strands may pass through each other in the picture. They do not meet.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
