'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { useSinglePointerDrag } from '@/hooks/useSinglePointerDrag';
import { restState, stepCircuit, storedEnergy, type CircuitState } from '@/lib/electromagnetism/circuit';
import { DemoCallout, Grips, INK, Key, Legend, PlayButtons, clamp, cssPoint, disc, drawAxes, fmt, label, line, panel, tick, ticks, useCanvas, useLatest, useOverlay, useRedraw, useRunning, useSimLoop } from '../shared/kit';
import { COLS, NAMES, ROWS, SETUPS, VALUES, engineering, far, near, symbol, toParts, zeros, type Item, type Kind } from './board';

/** A board of parts solved as it runs, with an oscilloscope on two of its terminals. */

type Preset = keyof typeof SETUPS;
type Tool = 'hand' | 'eraser' | Kind;
/** The trace shows this many of the reader's seconds. */
const WINDOW = 5;
const SUB = 24;
interface Trace {
  t: number[];
  a: number[];
  b: number[];
  i: number[];
}
/** Frames for which a huge current has flowed; when a coil last kicked, and how hard. */
const QUIET = { heavy: 0, spike: -Infinity, peak: 0 };
const noTrace = (): Trace => ({ t: [], a: [], b: [], i: [] });

export function CircuitBenchDemo() {
  const [preset, setPreset] = useState<Preset | 'own'>('rectifier');
  const first = useMemo(() => SETUPS.rectifier(), []);
  const [items, setItems] = useState<Item[]>(first.items);
  const [probes, setProbes] = useState<[number, number]>(first.probes as [number, number]);
  const [pace, setPace] = useState(first.pace);
  const [chosen, setChosen] = useState(first.chosen);
  const [tool, setTool] = useState<Tool>('hand');
  const [cursor, setCursor] = useState({ i: 1, j: 1, down: false });
  const [running, setRunning] = useRunning();
  const [box, w, h] = useOverlay();
  const [now, redraw] = useRedraw();
  const nextId = useRef(100);
  const parts = useMemo(() => toParts(items), [items]);
  const state = useRef<{ s: CircuitState; ids: number[]; calm: number; heavy: number; spike: number; peak: number }>({ s: restState(parts), ids: items.map((x) => x.id), calm: 2, ...QUIET });
  const trace = useRef<Trace>(noTrace());
  const dots = useRef(new Map<number, number>());
  const live = useLatest({ parts, items, probes, pace, chosen });

  const zero = useMemo(() => zeros(items), [items]);
  const zeroRef = useLatest(zero);
  /** Volts at a terminal, counted from the lowest terminal of its circuit. */
  const volt = (c: CircuitState, n: number) => (c.nodeVolts.get(n) ?? NaN) - (c.nodeVolts.get(zeroRef.current.get(n) ?? n) ?? 0);
  /** Voltages and currents follow their parts when the board changes. */
  const change = (next: Item[]) => {
    const old = state.current;
    const at = new Map(old.ids.map((id, k) => [id, k]));
    const keep = (from: number[]) => next.map((x) => (at.has(x.id) ? from[at.get(x.id) as number] : 0));
    state.current = { ...old, s: { ...old.s, volts: keep(old.s.volts), amps: keep(old.s.amps) }, ids: next.map((x) => x.id), calm: 2 };
    // Several edits can come before the next render.
    live.current = { ...live.current, items: next, parts: toParts(next) };
    setItems(next);
  };
  const load = (p: Preset) => {
    const s = SETUPS[p]();
    setPreset(p);
    setProbes(s.probes as [number, number]);
    setPace(s.pace);
    setChosen(s.chosen);
    state.current = { s: restState(toParts(s.items)), ids: s.items.map((x: Item) => x.id), calm: 2, ...QUIET };
    trace.current = noTrace();
    dots.current.clear();
    setItems(s.items);
    setTool(p === 'empty' ? 'battery' : 'hand');
  };

  useSimLoop(
    (dt) => {
      const { parts: ps, items: its, probes: pr, pace: k, chosen: c } = live.current;
      const st = state.current;
      if (st.s.volts.length !== ps.length) return;
      const step = (Math.min(dt, 0.05) * k) / SUB;
      if (!(step > 0)) return;
      const tr = trace.current;
      const pick = its.findIndex((x) => x.id === c);
      const mains = its.reduce((m, x) => (x.kind === 'battery' || x.kind === 'supply' ? Math.max(m, x.value) : m), 0);
      for (let n = 0; n < SUB; n++) {
        st.s = stepCircuit(ps, st.s, step, st.calm > 0);
        st.calm--;
        const kick = its.reduce((m, x, i) => (x.kind === 'inductor' ? Math.max(m, Math.abs(st.s.volts[i])) : m), 0);
        if (kick > Math.max(100, 5 * mains)) {
          if (st.s.time - st.spike > WINDOW * k || kick > st.peak) st.peak = kick;
          st.spike = st.s.time;
        }
        if (n % 4 === 3) {
          tr.t.push(st.s.time);
          tr.a.push(volt(st.s, pr[0]));
          tr.b.push(volt(st.s, pr[1]));
          tr.i.push(pick >= 0 ? st.s.amps[pick] : NaN);
        }
      }
      st.heavy = st.s.amps.some((a) => Math.abs(a) > 100) ? st.heavy + 1 : 0;
      const cut = tr.t.findIndex((t) => t > st.s.time - WINDOW * k);
      if (cut > 0) for (const a of [tr.t, tr.a, tr.b, tr.i]) a.splice(0, cut);
      its.forEach((x, i) => {
        const a = st.s.amps[i];
        const speed = Math.sign(a) * Math.min(90, 26 * Math.log10(1 + Math.abs(a) / 2e-5));
        dots.current.set(x.id, (dots.current.get(x.id) ?? 0) + speed * dt);
      });
      redraw();
    },
    running,
    box,
  );

  const board = { h: h * 0.62 };
  const gap = Math.min((w - 36) / (COLS - 1), (board.h - 40) / (ROWS - 1));
  const x0 = (w - gap * (COLS - 1)) / 2;
  const y0 = (board.h - gap * (ROWS - 1)) / 2;
  const at = (i: number, j: number): [number, number] => [x0 + i * gap, y0 + j * gap];
  const node = (n: number) => at(n % COLS, Math.floor(n / COLS));
  const span = pace * WINDOW;

  const ref = useCanvas(
    (ctx) => {
      if (gap < 12) return;
      const s = state.current.s;
      ctx.fillStyle = '#10131f';
      ctx.fillRect(0, 0, w, board.h);
      for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLS; i++) disc(ctx, ...at(i, j), 2.5, INK.muted);
      if (tool !== 'hand') {
        const [cx, cy] = at(cursor.i, cursor.j);
        ctx.strokeStyle = 'rgba(192, 132, 252, 0.55)';
        ctx.lineWidth = 14;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + (cursor.down ? 0 : gap), cy + (cursor.down ? gap : 0));
        ctx.stroke();
      }
      const most = Math.max(1, ...items.map((x) => (x.kind === 'battery' || x.kind === 'supply' ? x.value : 0)));
      const tint = (n: number) => {
        const v = clamp((volt(s, n) || 0) / most, -1, 1);
        const a = Math.abs(v);
        const mix = (from: number[], to: number[]) => `rgb(${from.map((f, k) => Math.round(f + a * (to[k] - f))).join(', ')})`;
        return mix([148, 163, 184], v > 0 ? [251, 113, 133] : [56, 189, 248]);
      };
      items.forEach((it, k) => {
        const [ax, ay] = node(it.flip ? far(it) : near(it));
        const [bx, by] = node(it.flip ? near(it) : far(it));
        ctx.save();
        ctx.translate(ax, ay);
        ctx.rotate(Math.atan2(by - ay, bx - ax));
        if (it.id === chosen) {
          ctx.fillStyle = 'rgba(192, 132, 252, 0.22)';
          ctx.fillRect(4, -17, gap - 8, 34);
        }
        symbol(ctx, it, gap, [tint(it.flip ? far(it) : near(it)), tint(it.flip ? near(it) : far(it))]);
        const i = s.amps[k] ?? 0;
        if (Math.abs(i) > 1e-7) {
          const off = (((dots.current.get(it.id) ?? 0) % 18) + 18) % 18;
          for (let x = off; x < gap; x += 18) disc(ctx, x, 0, 2.6, INK.current);
        }
        ctx.restore();
        const v = VALUES[it.kind];
        if (v && gap > 40) {
          const [mx, my] = [(ax + bx) / 2, (ay + by) / 2];
          label(ctx, engineering(it.value, v.unit), it.down ? mx + 17 : mx, it.down ? my : my - 21, INK.dim, it.down ? 'left' : 'center', '10.5px ui-sans-serif, system-ui');
        }
      });
      for (const n of new Set(zero.values())) {
        const [gx, gy] = node(n);
        for (let q = 0; q < 3; q++) line(ctx, gx - 9 + 3 * q, gy + 9 + 4 * q, gx + 9 - 3 * q, gy + 9 + 4 * q, INK.dim, 1.8);
        line(ctx, gx, gy, gx, gy + 9, INK.dim, 1.8);
      }
      // The scope.
      const tr = trace.current;
      ctx.fillStyle = '#071310';
      ctx.fillRect(0, board.h, w, h - board.h);
      const vs = [...tr.a, ...tr.b].filter(Number.isFinite);
      const top = Math.max(1, ...vs.map(Math.abs)) * 1.12;
      const p = panel(w, h, { x: 0, y: board.h, w, h: h - board.h }, [-span * 1000, 0], [-top, top], { left: 40, right: 44, top: 22, bottom: 38 });
      drawAxes(ctx, p, ticks(-span * 1000, 0, 5), ticks(-top, top, 4), { xLabel: 'milliseconds before now', fmtX: tick, fmtY: tick });
      label(ctx, 'volts', p.left, p.top - 11, INK.dim);
      const iTop = Math.max(1e-6, ...tr.i.filter(Number.isFinite).map(Math.abs)) * 1.12;
      const plot = (ys: number[], scale: number, colour: string, dash: number[], width: number) => {
        ctx.save();
        ctx.beginPath();
        ctx.rect(p.left, p.top, p.width, p.height);
        ctx.clip();
        ctx.strokeStyle = colour;
        ctx.lineWidth = width;
        ctx.setLineDash(dash);
        ctx.beginPath();
        let pen = false;
        ys.forEach((y, k) => {
          if (!Number.isFinite(y)) {
            pen = false;
            return;
          }
          const px = p.x((tr.t[k] - s.time) * 1000);
          const py = p.y((y / scale) * top);
          if (pen) ctx.lineTo(px, py);
          else ctx.moveTo(px, py);
          pen = true;
        });
        ctx.stroke();
        ctx.restore();
      };
      line(ctx, p.left, p.y(0), p.left + p.width, p.y(0), INK.axis, 1);
      plot(tr.i, iTop, INK.current, [3, 4], 1.8);
      plot(tr.b, top, INK.power, [], 2.2);
      plot(tr.a, top, INK.measured, [], 2.2);
      if (chosen >= 0 && tr.i.some(Number.isFinite)) {
        label(ctx, `+${engineering(iTop, 'A')}`, p.left + p.width + 4, p.top + 6, INK.current, 'left', '10px ui-sans-serif, system-ui');
        label(ctx, `−${engineering(iTop, 'A')}`, p.left + p.width + 4, p.top + p.height - 6, INK.current, 'left', '10px ui-sans-serif, system-ui');
      }
    },
    [now, items, chosen, probes, tool, cursor, w, h, pace],
  );

  const edgeAt = (x: number, y: number) => {
    let best = { i: 0, j: 0, down: false };
    let d = Infinity;
    for (let j = 0; j < ROWS; j++)
      for (let i = 0; i < COLS; i++)
        for (const down of [false, true]) {
          if (down ? j === ROWS - 1 : i === COLS - 1) continue;
          const [ax, ay] = at(i, j);
          const l = Math.hypot(x - ax - (down ? 0 : gap / 2), y - ay - (down ? gap / 2 : 0));
          if (l < d) [d, best] = [l, { i, j, down }];
        }
    return d < gap * 0.75 ? best : null;
  };
  type Edge = { i: number; j: number; down: boolean };
  const same = (a: Edge, b: Edge) => a.i === b.i && a.j === b.j && a.down === b.down;
  const apply = (e: Edge, fresh: boolean) => {
    const list = live.current.items;
    const there = list.find((x) => same(x, e));
    setCursor(e);
    if (tool === 'hand') {
      if (!fresh) return;
      setChosen(there?.id ?? -1);
      trace.current.i = trace.current.i.map(() => NaN);
      if (there?.kind === 'switch') {
        setPreset(preset);
        change(list.map((x) => (x === there ? { ...x, closed: !x.closed } : x)));
      }
      return;
    }
    if (!fresh && tool !== 'wire' && tool !== 'eraser') return;
    if (there && tool !== 'eraser' && there.kind === tool) return setChosen(there.id);
    const rest = list.filter((x) => x !== there);
    if (tool === 'eraser') {
      if (!there) return;
      if (there.id === chosen) setChosen(-1);
      setPreset('own');
      return change(rest);
    }
    const id = nextId.current++;
    setPreset('own');
    if (tool !== 'wire') setChosen(id);
    trace.current.i = trace.current.i.map(() => NaN);
    change([...rest, { id, kind: tool, ...e, flip: false, value: VALUES[tool]?.start ?? 0, hertz: 50, closed: true }]);
  };
  const drag = useSinglePointerDrag<{ last: Edge | null }>({
    onStart: (e) => {
      const p = edgeAt(...cssPoint(e));
      if (p) apply(p, true);
      return { last: p };
    },
    onMove: (e, st) => {
      const p = edgeAt(...cssPoint(e));
      if (!p || (st.last && same(st.last, p))) return;
      st.last = p;
      apply(p, false);
    },
  });

  const mine = items.find((x) => x.id === chosen);
  const k = items.findIndex((x) => x.id === chosen);
  const { s } = state.current;
  const value = mine && VALUES[mine.kind];
  const set = (patch: Partial<Item>) => change(items.map((x) => (x.id === chosen ? { ...x, ...patch } : x)));
  const fast = items.some((x) => x.kind === 'supply' && x.hertz * span > 60);
  const least = (kind: Kind) => Math.min(...items.filter((x) => x.kind === kind).map((x) => x.value));
  const ring = 2 * Math.PI * Math.sqrt(least('inductor') * least('capacitor'));
  const biggest = Math.max(0, ...s.amps.map(Math.abs));
  return (
    <DemoFrame>
      <div ref={box} className="relative h-[560px] w-full overflow-hidden sm:h-[640px]" style={{ background: INK.background }}>
        <canvas
          ref={ref}
          className="absolute inset-0 h-full w-full cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white"
          style={{ touchAction: 'pinch-zoom' }}
          tabIndex={0}
          role="application"
          aria-label={`Circuit board. The marker is on the ${cursor.down ? 'upright' : 'level'} place at column ${cursor.i + 1}, row ${cursor.j + 1}. Arrow keys move it, Enter uses the tool in hand.`}
          onKeyDown={(e) => {
            const c = cursor;
            const next = { ArrowRight: { ...c, i: c.i + 1 }, ArrowLeft: { ...c, i: c.i - 1 }, ArrowDown: c.down ? { ...c, down: false, j: c.j + 1 } : { ...c, down: true }, ArrowUp: c.down ? { ...c, down: false } : { ...c, down: true, j: c.j - 1 } }[e.key];
            if (next) {
              e.preventDefault();
              if (next.i >= 0 && next.j >= 0 && next.i < COLS - (next.down ? 0 : 1) && next.j < ROWS - (next.down ? 1 : 0)) setCursor(next);
            } else if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              apply(cursor, true);
            }
          }}
          {...drag}
        />
        {w > 0 && (
          <Grips
            step={gap}
            grips={probes.map((n, i) => ({ x: node(n)[0], y: node(n)[1], name: `Probe ${'AB'[i]}`, value: `${fmt(volt(s, n) || 0, 2)} volts`, colour: i ? INK.power : INK.measured, size: 30 }))}
            onMove={(i, x, y) => {
              const n = clamp(Math.round((y - y0) / gap), 0, ROWS - 1) * COLS + clamp(Math.round((x - x0) / gap), 0, COLS - 1);
              if (n === probes[i]) return;
              trace.current = noTrace();
              setProbes(probes.map((p, j) => (j === i ? n : p)) as [number, number]);
            }}
          />
        )}
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Circuit"
          options={[{ value: 'rectifier', label: 'AC to DC' }, { value: 'charging', label: 'Charging' }, { value: 'ringing', label: 'Ringing' }, { value: 'filter', label: 'Filter' }, { value: 'empty', label: 'Empty board' }, { value: 'own', label: 'Your own', disabled: preset !== 'own' }]}
          value={preset}
          onValueChange={(p) => p !== 'own' && load(p)}
        />
        <OptionGroup
          aria-label="Tool in hand"
          options={[{ value: 'hand', label: 'Select' }, ...(Object.keys(NAMES) as Kind[]).map((x) => ({ value: x as Tool, label: NAMES[x][0].toUpperCase() + NAMES[x].slice(1) })), { value: 'eraser', label: 'Eraser' }]}
          value={tool}
          onValueChange={setTool}
        />
        <div className="grid items-end gap-4 sm:grid-cols-2">
          {mine && value ? (
            <LabeledSlider
              key={`${mine.kind}`}
              label={`${value.name} of the selected ${NAMES[mine.kind]}`}
              aria-label="Value of the selected part"
              value={Math.log10(mine.value)}
              displayValue={engineering(mine.value, value.unit)}
              min={Math.log10(value.lo)}
              max={Math.log10(value.hi)}
              step={0.01}
              onValueChange={(v) => set({ value: Number((10 ** v).toPrecision(2)) })}
            />
          ) : (
            <p className="text-sm text-muted-foreground">{mine ? `Selected: a ${NAMES[mine.kind]}${mine.kind === 'switch' ? `, ${mine.closed ? 'closed' : 'open'}. Tap it to throw it.` : '.'}` : 'Tap a part to select it.'}</p>
          )}
          {mine?.kind === 'supply' ? (
            <LabeledSlider label="Its frequency" value={Math.log10(mine.hertz)} displayValue={`${fmt(mine.hertz, 0)} Hz`} min={0} max={3} step={0.01} onValueChange={(v) => set({ hertz: Number((10 ** v).toPrecision(2)) })} />
          ) : (
            <LabeledSlider label="Slow motion" value={Math.log10(pace)} displayValue={`one second here shows ${engineering(pace, 's')}`} min={-3} max={0} step={0.01} onValueChange={(v) => { trace.current = noTrace(); setPace(10 ** v); }} />
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <PlayButtons running={running} onToggle={() => setRunning(!running)} />
          <ActionButton disabled={!mine} onClick={() => mine && set({ flip: !mine.flip })}>Turn the part round</ActionButton>
          <ActionButton
            onClick={() => {
              state.current = { s: restState(parts), ids: items.map((x) => x.id), calm: 2, ...QUIET };
              trace.current = noTrace();
              redraw();
            }}
          >
            Discharge everything
          </ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fmt((volt(s, probes[0]) || 0) - (volt(s, probes[1]) || 0), 2)} V`} label="A minus B" />
          <DemoStat value={mine ? engineering(s.amps[k] ?? 0, 'A') : '—'} label="current through the selected part" />
          <DemoStat value={mine ? `${fmt(s.volts[k] ?? 0, 2)} V` : '—'} label="voltage across it" />
          <DemoStat value={engineering(storedEnergy(parts, s), 'J')} label="stored in capacitors and coils" />
        </div>
        <DemoCallout>
          {!s.ok ? (
            <>These values pull against each other so hard that the solver could not find an answer. Put a resistor in the loop, or press Discharge everything.</>
          ) : s.time - state.current.spike < span ? (
            <>The current in the coil was cut off with nowhere to go, and the coil answered with {engineering(state.current.peak, 'V')}. A real switch would spark. Petrol engines fire their plugs this way, and a diode across the coil prevents it.</>
          ) : biggest > 100 && state.current.heavy > 8 ? (
            <>A short circuit: {engineering(biggest, 'A')} is flowing, with almost nothing in its way. A real battery could not supply it, and the wires would get dangerously hot.</>
          ) : fast ? (
            <>The supply is going through more cycles than the trace can show. Slow the motion down.</>
          ) : ring < span / 60 ? (
            <>The coil and the capacitor can swing faster than the trace can show. Slow the motion down.</>
          ) : preset === 'rectifier' ? (
            <>The diode lets current through one way only, and the capacitor carries the load over the gaps. That is how a charger turns alternating mains into a steady voltage. Make the capacitor smaller and the ripple grows.</>
          ) : preset === 'charging' ? (
            <>The voltage on the capacitor closes in on the battery’s, getting 63% of the rest of the way in every RC seconds. Open the first switch and close the second to let it out again.</>
          ) : preset === 'ringing' ? (
            <>Tap the switch to open it. The charge then runs back and forth between capacitor and coil, 50 times a second with the values it starts with, until the 10 Ω resistor has used the energy up.</>
          ) : preset === 'filter' ? (
            <>Select the supply and raise its frequency. The capacitor has less time to fill in each half cycle, so fast wiggles hardly get through while slow ones do.</>
          ) : !items.length ? (
            <>Choose a part and tap between two dots to put it there. Drag to lay wires. A current needs a closed loop.</>
          ) : biggest < 1e-7 ? (
            <>No current is flowing. Either the loop is not closed, or everything has settled.</>
          ) : (
            <>Currents at every junction add up to zero, and so do the voltages round every loop. The solver uses those two rules and nothing else but the law of each part.</>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.pos}>wire above zero volts</Key>
          <Key colour={INK.neg}>wire below zero volts</Key>
          <Key colour={INK.current} dashed>current in the selected part (scale at the side)</Key>
          <Key colour={INK.measured}>probe A</Key>
          <Key colour={INK.power}>probe B</Key>
        </Legend>
        <DemoNote>
          Ideal parts with a small resistance in every wire, and a diode that needs about 0.6 V to conduct. Voltages are counted from the lowest terminal of each separate circuit, marked with the earth sign. Moving dots show which way positive charge flows, and are quicker for larger currents, though not in proportion. With a keyboard, focus the board, move with the arrows and press Enter.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
