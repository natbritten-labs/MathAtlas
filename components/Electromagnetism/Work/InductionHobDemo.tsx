'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { PANS, inSheet, panHeat, skinDepth } from '@/lib/electromagnetism/skin';
import { DemoCallout, INK, Key, Legend, PlayButtons, above, clamp, drawAxes, drawCurve, fmt, line, panel, sci, tick, ticks, useCanvas, useOverlay, useRedraw, useRunning, useSimLoop, written } from '../shared/kit';

/** An induction hob: the field soaks into the base of the pan, and how deep it gets decides who can cook. */

type Pan = keyof typeof PANS & string;
/** Peak field at the base from the coil, A/m, the area it covers, m², and the heat made in the coil itself, W. */
const FIELD = 7000;
const AREA = 0.028;
const REACH = 0.09;
const COIL = 70;
/** Heat to take a litre of water from 20 °C to the boil, J. */
const LITRE = 4184 * 80;

export function InductionHobDemo() {
  const [pan, setPan] = useState<Pan>('iron');
  const [logF, setLogF] = useState(4.4);
  const [logD, setLogD] = useState(0.6);
  const [running, setRunning] = useRunning();
  const [box, w, h] = useOverlay();
  const [, redraw] = useRedraw();
  const phase = useRef(0.6);
  const hertz = 10 ** logF;
  const mm = 10 ** logD;
  const m = PANS[pan];
  const depth = skinDepth(m, hertz);
  useSimLoop(
    (dt) => {
      phase.current = (phase.current + 2.2 * dt) % (2 * Math.PI);
      redraw();
    },
    running,
    box,
  );
  const heat = panHeat(m, hertz, mm / 1000, FIELD, REACH) * AREA;
  const share = heat / (heat + COIL);
  const SAMPLES = 120;
  const layers = useMemo(() => Array.from({ length: SAMPLES + 1 }, (_, i) => inSheet(m, hertz, mm / 1000, FIELD, ((i / SAMPLES) * mm) / 1000).J), [m, hertz, mm]);
  const most = Math.max(...layers.map((j) => Math.hypot(...j)));
  const by = useMemo(() => {
    const f = Array.from({ length: 81 }, (_, i) => 10 ** (1.7 + (i / 80) * 3.3));
    return Object.fromEntries(Object.entries(PANS).map(([k, p]) => [k, f.map((v) => [Math.log10(v), Math.log10(panHeat(p, v, mm / 1000, FIELD, REACH) * AREA)] as [number, number])]));
  }, [mm]);

  const beside = w >= 640;
  const pic = beside ? { x: 0, y: 0, w: w * 0.5, h } : { x: 0, y: 0, w, h: h * 0.5 };
  const rest = beside ? { x: pic.w, y: 0, w: w - pic.w, h } : { x: 0, y: pic.h, w, h: h - pic.h };
  const pad = { left: 52, right: 16, top: 30, bottom: 42 };
  const c1 = panel(w, h, { ...rest, h: rest.h * 0.45 }, [0, mm], [-1.05, 1.05], pad);
  const c2 = panel(w, h, { ...rest, y: rest.y + rest.h * 0.45, h: rest.h * 0.55 }, [1.7, 5], [-1, 4.2], pad);
  const at = (j: [number, number]) => j[0] * Math.cos(phase.current) - j[1] * Math.sin(phase.current);

  const ref = useCanvas(
    (ctx) => {
      if (!w) return;
      ctx.fillStyle = INK.background;
      ctx.fillRect(0, 0, w, h);
      // The hob: water, pan base much enlarged, glass, coil.
      const [x0, x1] = [pic.x + pic.w * 0.08, pic.x + pic.w * 0.92];
      const base = pic.y + pic.h * 0.7;
      const tall = pic.h * 0.34;
      const roof = base - tall;
      ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
      ctx.fillRect(x0 + 12, pic.y + pic.h * 0.12, x1 - x0 - 24, roof - pic.y - pic.h * 0.12);
      ctx.fillStyle = '#64748b';
      ctx.fillRect(x0, pic.y + pic.h * 0.06, 12, base - pic.y - pic.h * 0.06);
      ctx.fillRect(x1 - 12, pic.y + pic.h * 0.06, 12, base - pic.y - pic.h * 0.06);
      for (let i = 0; i < SAMPLES; i++) {
        const v = clamp(at(layers[i]) / most, -1, 1);
        const a = Math.abs(v) ** 0.7;
        const y = base - ((i + 1) / SAMPLES) * tall;
        ctx.fillStyle = v >= 0 ? `rgb(${51 + 112 * a}, ${65 + 165 * a}, ${85 - 32 * a})` : `rgb(${51 + 141 * a}, ${65 + 67 * a}, ${85 + 167 * a})`;
        ctx.fillRect(x0, y, x1 - x0, tall / SAMPLES + 0.8);
      }
      if (depth * 1000 < mm) {
        const y = base - ((depth * 1000) / mm) * tall;
        line(ctx, x0, y, x1, y, INK.force, 1.5, [6, 5]);
      }
      // Steam, or at least bubbles, in step with the heat.
      const bubbles = Math.round(clamp(heat / 60, 0, 34));
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.6)';
      ctx.lineWidth = 1.3;
      for (let i = 0; i < bubbles; i++) {
        const rise = (phase.current / (2 * Math.PI) + i * 0.618) % 1;
        const top = pic.y + pic.h * 0.14;
        ctx.beginPath();
        ctx.arc(x0 + 26 + (Math.abs(Math.sin(i * 127.1) * 43758.5) % 1) * (x1 - x0 - 52), roof - 5 - rise * (roof - top - 8), 1.5 + 2.5 * rise, 0, 2 * Math.PI);
        ctx.stroke();
      }
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(pic.x, base + 3, pic.w, 9);
      const lit = 0.35 + 0.65 * Math.abs(Math.cos(phase.current));
      for (let i = 0; i < 9; i++) {
        const x = pic.x + pic.w * (0.14 + 0.09 * i);
        ctx.globalAlpha = lit;
        ctx.fillStyle = INK.current;
        ctx.beginPath();
        ctx.arc(x, base + 30, 7, 0, 2 * Math.PI);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
      ctx.fillStyle = INK.dim;
      ctx.font = '11px ui-sans-serif, system-ui';
      ctx.textAlign = 'center';
      ctx.fillText('coil under the glass', pic.x + pic.w / 2, base + 56);
      ctx.fillText(`base of the pan, ${mm < 1 ? fmt(mm, 2) : fmt(mm, 1)} mm thick, enlarged`, pic.x + pic.w / 2, roof - 8 < pic.y + 20 ? roof + 14 : pic.y + pic.h * 0.06 + 2);

      drawAxes(ctx, c1, ticks(0, mm, 4), [-1, 0, 1], { xLabel: 'depth from the bottom of the pan (mm)', fmtX: tick, fmtY: tick });
      above(ctx, c1, 'current in the metal, as a part of its peak');
      const size = layers.map((j, i) => [(i / SAMPLES) * mm, Math.hypot(...j) / most] as [number, number]);
      drawCurve(ctx, c1, size, INK.exact, 1.4, [5, 5]);
      drawCurve(ctx, c1, size.map(([x, y]) => [x, -y] as [number, number]), INK.exact, 1.4, [5, 5]);
      drawCurve(ctx, c1, layers.map((j, i) => [(i / SAMPLES) * mm, at(j) / most] as [number, number]), INK.current, 2.4);
      drawAxes(ctx, c2, [2, 3, 4, 5], [0, 1, 2, 3, 4], { xLabel: 'cycles each second', fmtX: (v) => ['100', '1 k', '10 k', '100 k'][v - 2], fmtY: (v) => String(10 ** v) });
      above(ctx, c2, 'heat in the pan (W)');
      line(ctx, c2.left, c2.y(Math.log10(COIL)), c2.left + c2.width, c2.y(Math.log10(COIL)), INK.pos, 1.4, [3, 4]);
      for (const k of Object.keys(PANS)) if (k !== pan) drawCurve(ctx, c2, by[k], 'rgba(148, 163, 184, 0.4)', 1.4);
      drawCurve(ctx, c2, by[pan], INK.power, 2.6);
      ctx.fillStyle = INK.measured;
      ctx.beginPath();
      ctx.arc(c2.x(logF), c2.y(Math.max(-1, Math.log10(heat))), 5.5, 0, 2 * Math.PI);
      ctx.fill();
    },
    [w, h, phase.current, layers, by, pan, logF, mm],
  );
  const thin = mm / 1000 < depth;
  const time = LITRE / heat;
  return (
    <DemoFrame>
      <div ref={box} className="relative h-[720px] w-full overflow-hidden sm:h-[470px]" style={{ background: INK.background }}>
        <canvas ref={ref} className="absolute inset-0 h-full w-full" role="img" aria-label={`A pan of ${m.name} on an induction hob. The current soaks in ${written(depth * 1000)} millimetres and makes ${fmt(heat, 0)} watts.`} />
      </div>
      <DemoControls>
        <OptionGroup aria-label="Pan" options={Object.entries(PANS).map(([k, p]) => ({ value: k, label: p.name[0].toUpperCase() + p.name.slice(1) }))} value={pan} onValueChange={setPan} />
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Frequency of the coil" value={logF} displayValue={hertz < 1000 ? `${fmt(hertz, 0)} Hz` : `${fmt(hertz / 1000, 1)} kHz`} min={1.7} max={5} step={0.05} onValueChange={setLogF} />
          <LabeledSlider label="Thickness of the base" value={logD} displayValue={mm < 0.1 ? `${fmt(mm, 3)} mm` : `${fmt(mm, 2)} mm`} min={-2} max={0.8} step={0.05} onValueChange={setLogD} />
        </div>
        <PlayButtons running={running} onToggle={() => setRunning(!running)} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${sci(depth * 1000)} mm`} label="skin depth: where the current is down to 37%" />
          <DemoStat value={`${sci(heat, 2)} W`} label="heat in the pan" />
          <DemoStat value={`${fmt(100 * share, 0)}%`} label={`goes to the pan; the coil itself warms by ${COIL} W`} />
          <DemoStat value={time > 86400 ? 'days' : time > 7200 ? `${fmt(time / 3600, 0)} h` : time > 120 ? `${fmt(time / 60, 0)} min` : `${fmt(time, 0)} s`} label="to boil a litre, if no heat is lost" />
        </div>
        <DemoCallout>
          {heat > 800 ? (
            thin && m.mu === 1 ? (
              <>A sheet this thin crowds the current into so little metal that even {m.name} gets hot. Foil left on a hob can melt.</>
            ) : thin ? (
              <>The current would soak {sci(depth * 1000)} mm into thicker metal, so here it fills the whole sheet. So little metal has a high resistance, and it gets very hot.</>
            ) : (
              <>{/steel/.test(m.name) ? 'This steel' : m.name[0].toUpperCase() + m.name.slice(1)} is magnetic, so the current is squeezed into a layer {sci(depth * 1000)} mm deep. A thin layer has a high resistance, and that is what makes the heat.</>
            )
          ) : m.mu > 1 && hertz > 15000 ? (
            <>The sheet is so thin that most of the field goes straight through it, and little is caught.</>
          ) : m.mu > 1 ? (
            <>At {hertz < 1000 ? `${fmt(hertz, 0)} Hz` : `${fmt(hertz / 1000, 1)} kHz`} the pan is only lukewarm. Real hobs run at 20 to 100 kHz, where the layer is thinner and the voltages are higher.</>
          ) : m.rho > 1e-7 ? (
            <>This steel is not magnetic, and the current spreads through a thicker layer. It warms, but not well. Makers bond a magnetic disc to the bottom of such pans.</>
          ) : (
            <>{m.name[0].toUpperCase() + m.name.slice(1)} conducts so well that the current runs almost without loss. The pan stays cool{heat < COIL ? ', and the coil below gets hotter than it does' : ''}. Now try the thickness.</>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.current}>current one way; also the coil, and the curve of depth</Key>
          <Key colour="#c084fc">current the other way; also this pan’s heat</Key>
          <Key colour="rgba(148, 163, 184, 0.7)">the other pans</Key>
          <Key colour={INK.pos} dashed>heat made in the coil</Key>
          <Key colour={INK.exact} dashed>greatest current at each depth, and the skin depth</Key>
        </Legend>
        <DemoNote>
          A flat sheet with a field of {fmt(FIELD, 0)} A/m at its lower face, over a disc of {fmt(AREA * 1e4, 0)} cm², with an allowance for the field that leaks through when the metal cannot keep it out. The film is slowed by a factor of about {sci(hertz / 0.35, 0)}. The magnetic pull on a pan, and the way iron saturates in a strong field, are left out; iron is taken to be 150 times as easily magnetised as air, and magnetic steel 200 times.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
