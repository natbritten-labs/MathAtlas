'use client';

import { useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote } from '@/components/shared/DemoControls';
import { useWheelZoom } from '@/hooks/useWheelZoom';
import { dayText, FIRST, halfWidth, jump, olderPath, plainS, signText, valueIn, walk, xIn, type Band, type Jump, type Side } from '@/lib/number-systems/surreal-tree';
import { BOLD, Callout, clamp, disc, fade, glow, INK, Key, Keep, label, LabeledSlider, Legend, line, polyline, Row, Rows, SMALL, stamp, Stage, useGlide } from '../shared/kit';

const HEIGHT = 470;
const TOP = 30;
const BANDS = 3;
const SHARE = [0.52, 0.29, 0.19];
/** The picture is squeezed towards the end of each band, so that endlessly many days fit. */
const yOf = (index: number, b: number, h: number) => TOP + (h - TOP - 26) * (SHARE.slice(0, index).reduce((s, v) => s + v, 0) + SHARE[index] * (1 - 0.74 ** b));
const HUE = [INK.one, INK.two, INK.out];
const REACH = halfWidth(1);
const MOST = 18;
const PLACES: { id: string; path: string; zoom: number }[] = [
  { id: '0', path: '', zoom: 0 }, { id: '3/4', path: '+-+', zoom: 2.4 }, { id: 'ω', path: 'R', zoom: 2.2 }, { id: 'ω − 1', path: 'R-', zoom: 3.2 }, { id: 'ω/2', path: 'RL', zoom: 4 }, { id: 'ε', path: 'A', zoom: 4.6 }, { id: '√ε', path: 'AR', zoom: 6.2 }, { id: '1 + ε', path: '+A', zoom: 5.6 },
];
/** Real numbers that are not dyadic are the ends of branches that never settle. The first turns towards them. */
const OTHERS: [string, number][] = [['1/3', 1 / 3], ['√2', Math.SQRT2], ['π', Math.PI], ['e', Math.E], ['2/3', 2 / 3], ['−1/3', -1 / 3], ['−√2', -Math.SQRT2]];
const turnsTo = (v: number): string => { let [lo, hi, at, out] = [-Infinity, Infinity, 0, '']; for (let k = 0; k < 26; k++) { if (v > at) { lo = at; out += '+'; } else { hi = at; out += '-'; } at = lo === -Infinity ? hi - 1 : hi === Infinity ? lo + 1 : (lo + hi) / 2; } return out; };
const ENDS = OTHERS.map(([name, v]) => ({ name, x: xIn(FIRST, turnsTo(v)) }));
interface Spot { path: string; x: number; y: number }
const side = (s: Side) => (s.kind === 'none' ? 'nothing' : s.text);
export function SurrealTreeDemo() {
  const [path, setPath] = useState('R-');
  const [zoom, setZoom] = useState(1.1);
  const [centre, setCentre] = useState(0.45);
  const box = useRef<HTMLDivElement>(null);
  const spots = useRef<Spot[]>([]);
  const drag = useRef({ x: 0, y: 0, centre: 0, moved: false });
  const z = useGlide(zoom);
  const node = walk(path);
  const name = plainS(node.value);
  const unit = (w: number, s = z) => ((w - 24) / (2 * REACH)) * 2 ** s;
  const aim = (at: number, s: number) => clamp(at, -REACH * (1 - 2 ** -s), REACH * (1 - 2 ** -s));
  // While the picture glides, keep the chosen middle true for the zoom that is on screen.
  const mid = aim(centre, z);
  const look = (s: number, at = centre) => { const t = clamp(s, 0, 14); setZoom(t); setCentre(aim(at, t)); };
  const go = (to: string, s?: number) => {
    const n = walk(to);
    setPath(to);
    // Near enough that the numbers just before and after it can be told apart.
    const own = Math.log2((0.32 * REACH) / (n.band.spread * 0.4 ** Math.min(n.signs.length, 5)));
    look(s ?? Math.max(own, Math.min(zoom, own + 1.5)), n.x);
  };
  useWheelZoom(box, ({ factor }) => {
    const next = clamp(zoom + Math.log2(factor), 0, 14);
    if (next === zoom) return false;
    look(next);
    return true;
  });
  const deep = node.band.index + 1 < BANDS;
  const step = (c: string) => go(path + c);
  const draw = (ctx: CanvasRenderingContext2D, w: number, h: number) => {
    const u = unit(w);
    const X = (x: number) => w / 2 + (x - mid) * u;
    spots.current = [];
    for (let a = 0; a < BANDS; a++) {
      const y = yOf(a, 0, h);
      if (a) { ctx.fillStyle = fade(HUE[a], 0.07); ctx.fillRect(0, y, w, yOf(a, 40, h) - y); }
      line(ctx, 0, y, w, y, fade(HUE[a], a ? 0.4 : 0), 1);
    }
    const names: { t: string; x: number; y: number; c: string; rank: number }[] = [];
    const paint = (band: Band) => {
      const half = halfWidth(band.spread) * u;
      if (X(band.x) + half < 0 || X(band.x) - half > w || half < 2) return;
      const c = HUE[band.index];
      const ends: [string, Jump][] = [['', 'R'], ['', 'L']];
      const rec = (signs: string) => {
        const k = signs.length;
        const x = X(xIn(band, signs));
        const reach = ((band.spread * 0.4 ** (k + 1)) / 0.6) * u;
        const y = yOf(band.index, k, h);
        if (x + reach < -4 || x - reach > w + 4) return;
        if (reach > 1.2 && k < MOST) for (const t of ['+', '-'] as const) { const nx = X(xIn(band, signs + t)); line(ctx, x, y, nx, yOf(band.index, k + 1, h), fade(c, 0.5), Math.max(0.8, 2.2 - 0.25 * k)); rec(signs + t); }
        const r = clamp(reach * 0.2, 1.2, k ? 5 : 6.5);
        disc(ctx, x, y, r, c);
        if (x > -5 && x < w + 5 && r > 1.6) spots.current.push({ path: band.path + signs, x, y });
        if (reach > 7) names.push({ t: plainS(valueIn(band, signs)), x, y, c, rank: k + 3 * band.index });
        if (reach > 5 && band.index + 1 < BANDS) ends.push([signs, 'A'], [signs, 'B']);
      };
      rec('');
      if (band.index + 1 >= BANDS) return;
      for (const [signs, to] of ends) {
        const next = jump(band, signs, to);
        const wide = halfWidth(next.spread) * u;
        if (wide < 1.4 || X(next.x) + wide < 0 || X(next.x) - wide > w) continue;
        // The endless branch, drawn as far as the eye can follow, and then to its end.
        const far = to === 'R' || to === 'L' ? '' : to === 'A' ? '+' : '-';
        const t = to === 'R' || to === 'B' ? '+' : '-';
        const pts: [number, number][] = [];
        for (let k = 0; k < 22; k++) pts.push([X(xIn(band, signs + far + t.repeat(k))), yOf(band.index, signs.length + far.length + k, h)]);
        pts.push([X(next.x), yOf(next.index, 0, h)]);
        polyline(ctx, pts, fade(HUE[next.index], 0.55), 1.2);
        paint(next);
      }
    };
    paint(FIRST);
    if (z < 7) for (const e of ENDS) { const x = X(e.x); if (x > 8 && x < w - 8 && z > 1.6) { const y = yOf(1, 0, h); disc(ctx, x, y, 3, INK.exact); names.push({ t: e.name, x, y, c: INK.exact, rank: 1.5 }); } }
    // The way from 0 to the chosen number.
    const way: [number, number][] = [];
    let [band, signs] = [FIRST, ''];
    way.push([X(0), yOf(0, 0, h)]);
    for (const c of path) {
      if (c === '+' || c === '-') { signs += c; way.push([X(xIn(band, signs)), yOf(band.index, signs.length, h)]); continue; }
      const t = c === 'R' || c === 'B' ? '+' : '-';
      if (c === 'A' || c === 'B') { signs += c === 'A' ? '+' : '-'; way.push([X(xIn(band, signs)), yOf(band.index, signs.length, h)]); }
      const from = c === 'A' || c === 'B' ? signs.slice(0, -1) : signs;
      const next = jump(band, from, c as Jump);
      for (let k = 0; k < 20; k++) { signs += t; way.push([X(xIn(band, signs)), yOf(band.index, signs.length, h)]); }
      band = next;
      signs = '';
      way.push([X(band.x), yOf(band.index, 0, h)]);
    }
    polyline(ctx, way, INK.exact, 2.4);
    const [x, y] = way[way.length - 1];
    glow(ctx, x, y, 7, INK.exact);
    // Names, the oldest first, wherever there is room.
    const taken: [number, number, number, number][] = [];
    const put = (t: string, nx: number, ny: number, c: string, font: string) => {
      ctx.font = font;
      const wide = ctx.measureText(t).width / 2 + 3;
      const cx = clamp(nx, wide, w - wide);
      if (Math.abs(cx - nx) > 12 || taken.some(([a, b, p, r]) => Math.abs(a - cx) < p + wide && Math.abs(b - ny) < r + 7)) return;
      taken.push([cx, ny, wide, 7]);
      label(ctx, t, cx, ny, c, 'center', font);
    };
    put(name, x, y - 17, INK.exact, BOLD);
    names.sort((a, b) => a.rank - b.rank).forEach((n) => put(n.t, n.x, n.y - 13, n.c, SMALL));
    ctx.fillStyle = fade(INK.background, 0.75);
    ctx.fillRect(0, 0, 46, h);
    for (let a = 0; a < BANDS; a++) for (const b of a ? [0, 1, 2] : [0, 1, 2, 3, 4]) stamp(ctx, a ? `${a === 1 ? 'ω' : `ω·${a}`}${b ? `+${b}` : ''}` : String(b), 5, yOf(a, b, h), HUE[a], SMALL, 'left');
    stamp(ctx, 'day', 5, 11, INK.dim, SMALL, 'left');
  };
  return (
    <DemoFrame>
      <div ref={box}>
        <Stage
          height={() => HEIGHT}
          label={`The tree of surreal numbers. Chosen: ${name}, born on day ${dayText(node)}, between ${side(node.left)} and ${side(node.right)}.`}
          draw={draw}
          pointer={{
            start: (x, y) => { drag.current = { x, y, centre: mid, moved: false }; return true; },
            move: (x, _y, _s, w) => { if (Math.abs(x - drag.current.x) > 6) drag.current.moved = true; if (drag.current.moved) setCentre(aim(drag.current.centre - (x - drag.current.x) / unit(w), zoom)); },
            end: () => {
              const { x, y, moved } = drag.current;
              if (moved) return;
              const hit = spots.current.map((s) => ({ ...s, d: Math.hypot(s.x - x, s.y - y) })).sort((a, b) => a.d - b.d)[0];
              if (hit && hit.d < 26) setPath(hit.path);
            },
          }}
        />
      </div>
      <Legend>
        <Key colour={INK.one}>days 0, 1, 2, …</Key>
        <Key colour={INK.two}>day ω and after</Key>
        <Key colour={INK.out}>day ω·2 and after</Key>
        <Key colour={INK.exact}>your number, and other real numbers of day ω</Key>
      </Legend>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-muted-foreground">Go to</span>
          {PLACES.map((p) => <ActionButton key={p.id} onClick={() => go(p.path, p.zoom)}>{p.id}</ActionButton>)}
        </div>
        <LabeledSlider label="Zoom" value={Math.round(10 * zoom)} min={0} max={140} displayValue={`${2 ** zoom < 10 ? (2 ** zoom).toFixed(1) : Math.round(2 ** zoom)}×`} onValueChange={(v) => look(v / 10)} />
        <Callout tone="emerald">
          <strong>{name}</strong> is the simplest number that is above <strong>{side(node.left)}</strong> and below <strong>{side(node.right)}</strong>. Born on day {dayText(node)}.
        </Callout>
        <Rows>
          <Row name="written with its two sides">{`{ ${node.left.kind === 'none' ? '' : side(node.left)} | ${node.right.kind === 'none' ? '' : side(node.right)} }`}</Row>
          <Row name="the way from 0: + is up the line, − is down">{signText(path)}</Row>
        </Rows>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => step('-')} disabled={node.signs.length >= 9}>Next day, below</ActionButton>
          <ActionButton onClick={() => step('+')} disabled={node.signs.length >= 9}>Next day, above</ActionButton>
          <ActionButton onClick={() => step('B')} disabled={!deep}>ω days on, just below</ActionButton>
          <ActionButton onClick={() => step('A')} disabled={!deep}>ω days on, just above</ActionButton>
          <ActionButton onClick={() => go(olderPath(path))} disabled={!path}>Back</ActionButton>
        </div>
        <DemoNote>
          Tap a number to choose it, drag sideways to move, and zoom with the slider or the wheel. Order runs from the smallest at one edge to the largest at the other, though not to scale. The tree does not stop at the lower edge. It goes on through ω·3 and ω<sup>2</sup> and every ordinal after that. The square root of ω is down there, on day ω<sup>2</sup>. ε is 1/ω.
        </DemoNote>
        <Keep name="middle of the view" value={centre} min={-REACH} max={REACH} onRestore={setCentre} />
      </DemoControls>
    </DemoFrame>
  );
}
