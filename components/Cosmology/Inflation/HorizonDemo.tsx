'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat } from '@/components/shared/DemoControls';
import { contact, foldsNeeded, regions, SKY } from '@/lib/cosmology/inflation';
import { Callout, clamp, disc, fmt, INK, Key, label, LabeledSlider, Legend, line, Pair, Panel, SMALL, Stage } from '../shared/kit';

const NOW = 14150; // comoving distance light has covered since the hot beginning, Mpc
const DEEP = 15500;
const noise = (a: number, b: number) => {
  const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return v - Math.floor(v);
};
/** The whole sky on an oval, in pieces that could never have agreed on a temperature. */
function paintSky(ctx: CanvasRenderingContext2D, w: number, h: number, angle: number) {
  const [a, b] = [Math.min(w * 0.46, h * 0.86), Math.min(w * 0.23, h * 0.43)];
  const [W, H] = [Math.round(2 * a), Math.round(2 * b)];
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const c = canvas.getContext('2d');
  if (!c) return;
  const img = c.createImageData(W, H);
  const rows = Math.max(1, Math.round(Math.PI / angle));
  for (let j = 0; j < H; j++) {
    const v = 1 - (2 * (j + 0.5)) / H;
    const q = Math.asin(v);
    const lat = Math.asin(clamp((2 * q + Math.sin(2 * q)) / Math.PI, -1, 1));
    const row = Math.min(rows - 1, Math.floor(((lat + Math.PI / 2) / Math.PI) * rows));
    const mid = ((row + 0.5) / rows - 0.5) * Math.PI;
    const cells = Math.max(1, Math.round((2 * Math.PI * Math.cos(mid)) / angle));
    for (let i = 0; i < W; i++) {
      const u = (2 * (i + 0.5)) / W - 1;
      const lon = u / Math.max(1e-6, Math.cos(q));
      const at = 4 * (i + W * j);
      if (Math.abs(lon) > 1) continue;
      const t = angle >= Math.PI ? 0.62 : noise(row, Math.floor(((lon + 1) / 2 + noise(row, 7)) * cells) % cells);
      img.data[at] = 40 + 215 * t;
      img.data[at + 1] = 60 + 150 * t * (1.15 - 0.4 * t);
      img.data[at + 2] = 190 - 150 * t;
      img.data[at + 3] = 255;
    }
  }
  c.putImageData(img, 0, 0);
  ctx.drawImage(canvas, w / 2 - a, h / 2 - b, 2 * a, 2 * b);
}
/** Why the whole sky has one temperature: without inflation most of it was never in contact. */
export function HorizonDemo() {
  const [folds, setFolds] = useState(0);
  const [power, setPower] = useState(16);
  const [apart, setApart] = useState(180);
  const need = foldsNeeded(10 ** power);
  const reach = contact(10 ** power, folds);
  const { angle, patches } = useMemo(() => regions(reach), [reach]);
  const half = SKY.distance * Math.sin((apart * Math.PI) / 360);
  const met = reach >= half;
  const enough = Math.ceil(need + Math.log(SKY.distance / 4451) + 0.05);
  const grew = folds / Math.LN10;
  return (
    <DemoFrame>
      <Pair>
        <Panel title="Two places in the sky and their past">
          <Stage
            label="Light paths from two opposite points of the oldest light, back to the beginning"
            height={(w) => clamp(w * 0.98, 330, 420)}
            draw={(ctx, w, h) => {
              const k = (h - 44) / (NOW + DEEP);
              const X = (x: number) => w / 2 + x * k * Math.min(1, (w - 24) / (2 * 30000 * k));
              const Y = (eta: number) => 22 + (NOW - eta) * k;
              const cone = (x: number, from: number, depth: number, colour: string) => {
                ctx.fillStyle = colour;
                ctx.beginPath();
                ctx.moveTo(X(x), Y(from));
                ctx.lineTo(X(x - depth), Y(from - depth));
                ctx.lineTo(X(x + depth), Y(from - depth));
                ctx.fill();
              };
              const floor = SKY.before - Math.min(reach, SKY.before + DEEP - 200);
              if (floor < 0) {
                ctx.fillStyle = INK.energySoft;
                ctx.fillRect(0, Y(0), w, Y(floor) - Y(0));
              }
              ctx.fillStyle = 'rgba(148, 163, 184, 0.08)';
              ctx.fillRect(0, Y(floor), w, h - Y(floor));
              ctx.save();
              ctx.globalCompositeOperation = 'screen';
              cone(-half, SKY.before, SKY.before - floor, 'rgba(34, 211, 238, 0.55)');
              cone(half, SKY.before, SKY.before - floor, 'rgba(251, 146, 60, 0.55)');
              ctx.restore();
              line(ctx, 0, Y(SKY.before), w, Y(SKY.before), INK.light, 2);
              line(ctx, 0, Y(floor), w, Y(floor), INK.axis, 1.4);
              line(ctx, X(0), Y(NOW), X(-half), Y(SKY.before), INK.here, 1.4);
              line(ctx, X(0), Y(NOW), X(half), Y(SKY.before), INK.here, 1.4);
              disc(ctx, X(0), Y(NOW), 5, INK.here);
              disc(ctx, X(-half), Y(SKY.before), 5, INK.model);
              disc(ctx, X(half), Y(SKY.before), 5, INK.gas);
              label(ctx, 'us, now', X(0) + 12, Y(NOW), INK.here, 'left', SMALL);
              label(ctx, 'the oldest light sets out', w / 2, Y(SKY.before) - 11, INK.light, 'center', SMALL);
              if (floor > -900) label(ctx, 'nothing before this, in the plain model', w / 2, Y(floor) + 24, INK.dim, 'center', SMALL);
              else label(ctx, floor < -5000 ? 'inflation' : 'inflation, still too short', w / 2, floor < -5000 ? Y(0) + 16 : Y(floor) + 16, INK.energy, 'center', SMALL);
            }}
          />
        </Panel>
        <Panel title="The sky if places out of contact differ">
          <Stage label={`The sky in ${fmt(patches, 0)} pieces with temperatures of their own`} height={(w) => clamp(w * 0.98, 260, 420)} draw={(ctx, w, h) => paintSky(ctx, w, h, angle)} />
        </Panel>
      </Pair>
      <DemoControls>
        <Legend>
          <Key colour={INK.model} dot>one place, and all that could reach it</Key>
          <Key colour={INK.gas} dot>the other place</Key>
          <Key colour={INK.energy} dot>time of inflation</Key>
        </Legend>
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider label="e-folds of inflation" value={folds} min={0} max={70} step={0.5} displayValue={fmt(folds, 1)} onValueChange={setFolds} />
          <LabeledSlider label="Energy at which it ends" value={power} min={3} max={16} step={0.5} displayValue={`10^${fmt(power, power % 1 ? 1 : 0)} GeV`} onValueChange={setPower} />
          <LabeledSlider label="Angle between the places" value={apart} min={1} max={180} step={1} displayValue={`${apart}°`} onValueChange={setApart} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setFolds(0)}>No inflation</ActionButton>
          <ActionButton onClick={() => setFolds(enough - 2)}>Two e-folds too few</ActionButton>
          <ActionButton onClick={() => setFolds(enough)}>Just enough</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={patches < 1.5 ? 'one' : Number(patches.toPrecision(2)).toLocaleString('en-GB')} label="separate regions in the sky" />
          <DemoStat value={`${fmt((angle * 180) / Math.PI, 1)}°`} label="largest angle with contact" />
          <DemoStat value={fmt(need + Math.log(SKY.distance / 4451), 1)} label="e-folds needed for the whole sky" />
          <DemoStat value={folds === 0 ? 'not at all' : folds < 7 ? `${Number(Math.exp(folds).toPrecision(2)).toLocaleString('en-GB')} times` : <>10<sup>{fmt(grew, 0)}</sup> times</>} label="space grew during inflation" />
        </div>
        <Callout>
          {met && patches < 1.5 ? <>Any two places in the sky have a common past. They had time to reach the same temperature before inflation pulled them apart.</>
            : met ? <>These two places could have met, because they are close together. Others could not: the sky is still in {Number(patches.toPrecision(2)).toLocaleString('en-GB')} pieces.</>
              : <>These two places never had contact, by light or anything else, before their light set out. Yet we find them at the same temperature, to one part in a hundred thousand. Why?</>}
        </Callout>
        <p className="text-xs leading-relaxed text-muted-foreground">In the first picture space runs sideways and time upwards, both stretched so that light moves at a fixed slope. One e-fold is growth by a factor of 2.718. The number needed assumes that the energy of inflation turned into hot matter at once.</p>
      </DemoControls>
    </DemoFrame>
  );
}
