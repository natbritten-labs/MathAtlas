'use client';

import { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, ToggleButton } from '@/components/shared/DemoControls';
import { gaussians } from '@/lib/cosmology/nbody';
import { startCollision, stepCollision } from '@/lib/cosmology/gravity';
import { Callout, clamp, disc, fmt, INK, Key, label, LabeledSlider, Legend, PlayButtons, SMALL, Stage, useRunning, useSimLoop } from '../shared/kit';

const SPOTS = (() => {
  const g = gaussians(5);
  return Array.from({ length: 70 }, () => [0.3 * g(), 0.3 * g(), 0.02 + 0.012 * Math.abs(g())] as const);
})();
/** Two clusters fly through each other: the gas collides, the galaxies and the dark matter do not. */
export function CollidingClustersDemo() {
  const [speed, setSpeed] = useState(3000);
  const [ratio, setRatio] = useState(2);
  const [sticky, setSticky] = useState(0);
  const [lens, setLens] = useState(true);
  const [run, setRun] = useState(0);
  const [running, setRunning] = useRunning();
  const [, tick] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const masses = useMemo(() => [1e15, 1e15 / ratio] as const, [ratio]);
  const c = useMemo(() => {
    void run;
    const s = startCollision(speed);
    // Start at the moment when the clusters have passed through each other.
    stepCollision(s, masses, sticky, 1.15);
    return s;
  }, [speed, masses, sticky, run]);
  /** Stop once a cluster leaves the picture, or after four billion years. */
  const done = () => c.t > 4 || Math.max(...c.dark.map(Math.abs)) > 2.35;
  const start = () => {
    Object.assign(c, startCollision(speed));
    setRunning(true);
    tick((k) => k + 1);
  };
  useSimLoop((dt) => {
    if (done()) return setRunning(false);
    stepCollision(c, masses, sticky, dt * 0.3);
    tick((k) => (k + 1) % 1e6);
  }, running, box);
  const gap = Math.abs(c.dark[0] - c.gas[0]) + Math.abs(c.dark[1] - c.gas[1]);
  const passed = c.dark[0] > c.dark[1];
  // Bending of light by the two halos, for the distorted background.
  const bend = (x: number, y: number) => {
    let [dx, dy] = [0, 0];
    c.dark.forEach((p, i) => {
      const r2 = (x - p) ** 2 + y * y + 0.05;
      const k = (0.3 * (masses[i] / 1e15)) / r2;
      dx += k * (x - p);
      dy += k * y;
    });
    return [dx, dy];
  };
  return (
    <DemoFrame>
      <div ref={box}>
        <Stage
          label="Two clusters of galaxies passing through each other"
          height={(w) => clamp(w * 0.56, 280, 420)}
          draw={(ctx, w, h) => {
            const k = w / 5.2;
            const [cx, cy] = [w / 2, h / 2];
            // Far galaxies behind, drawn out along arcs by the clusters' gravity.
            for (let i = 0; i < 230; i++) {
              const [x, y] = [((i * 0.7548777) % 1) * 5.2 - 2.6, (((i * 0.5698403) % 1) - 0.5) * (h / k)];
              const [dx, dy] = lens ? bend(x, y) : [0, 0];
              const d = Math.hypot(dx, dy);
              ctx.save();
              ctx.translate(cx + (x + dx) * k, cy + (y + dy) * k);
              ctx.rotate(Math.atan2(dy, dx) + Math.PI / 2);
              ctx.fillStyle = 'rgba(203, 213, 225, 0.5)';
              ctx.beginPath();
              ctx.ellipse(0, 0, 1.8 + clamp(d * k * 0.28, 0, 11), 1.5, 0, 0, 2 * Math.PI);
              ctx.fill();
              ctx.restore();
            }
            const cloud = (x: number, r: number, rgb: string, a: number) => {
              const g = ctx.createRadialGradient(cx + x * k, cy, 0, cx + x * k, cy, r * k);
              g.addColorStop(0, `rgba(${rgb}, ${a})`);
              g.addColorStop(0.45, `rgba(${rgb}, ${a * 0.4})`);
              g.addColorStop(1, `rgba(${rgb}, 0)`);
              ctx.fillStyle = g;
              ctx.fillRect(cx + (x - r) * k, cy - r * k, 2 * r * k, 2 * r * k);
            };
            for (const i of [0, 1] as const) {
              const size = i ? Math.cbrt(1 / ratio) : 1;
              cloud(c.dark[i], 1.05 * size, '139, 92, 246', 0.75);
              cloud(c.gas[i], 0.75 * size, '251, 120, 80', 0.85);
              SPOTS.slice(0, i ? Math.round(70 / ratio) : 70).forEach(([x, y, r]) => {
                const [X, Y] = [cx + (c.dark[i] + x * size) * k, cy + y * size * k];
                disc(ctx, X, Y, Math.max(1.3, r * k * 0.7), '#fef9c3');
              });
            }
            ctx.fillStyle = INK.here;
            ctx.fillRect(14, h - 14, k, 2);
            label(ctx, '3.3 million light years', 14, h - 25, INK.dim, 'left', SMALL);
          }}
        />
      </div>
      <DemoControls>
        <Legend>
          <Key colour="#8b5cf6" dot>dark matter</Key>
          <Key colour="#fb7850" dot>hot gas, most of the ordinary matter</Key>
          <Key colour="#fef9c3" dot>galaxies</Key>
        </Legend>
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider label="Speed at the start" value={speed} min={1000} max={5000} step={100} displayValue={`${speed} km/s`} onValueChange={setSpeed} />
          <LabeledSlider label="One is heavier by" value={ratio} min={1} max={10} step={0.5} displayValue={`${fmt(ratio, 1)} times`} onValueChange={setRatio} />
          <LabeledSlider label="Dark matter bumps into itself" value={sticky} min={0} max={1} step={0.05} displayValue={sticky ? `${fmt(100 * sticky, 0)}% as much as gas` : 'not at all'} onValueChange={setSticky} />
        </div>
        <PlayButtons running={running} onToggle={() => { if (!running && done()) start(); else setRunning(!running); }}>
          <ActionButton onClick={start}>From the start</ActionButton>
          <ActionButton onClick={() => { setRunning(false); setRun((x) => x + 1); }}>Just after the crash</ActionButton>
          <ToggleButton pressed={lens} onPressedChange={setLens}>Bend the light behind</ToggleButton>
        </PlayButtons>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={`${fmt(c.t, 2)} bn years`} label="since the start" />
          <DemoStat value={`${fmt(gap * 1.63, 1)} m ly`} label="average distance between a cluster’s gas and its dark matter" />
        </div>
        <Callout>
          {!passed && c.t < 0.4 ? <>Before the crash each cluster’s gas sits in the middle of its dark matter, and no one could tell them apart by where they are.</> : sticky > 0.3 ? <>Now the dark matter brakes too and stays near the gas. This is not what telescopes see, so dark matter bumps into itself rarely, if at all.</> : gap > 0.25 ? <>The gas clouds ran into each other and lag behind. The galaxies, tiny in all that space, flew past each other, and so did the dark matter. Light from behind is bent most where the violet is, away from most of the ordinary matter. A new law of gravity that follows the visible matter would have to explain this.</> : <>The gas and the dark matter are close together at this moment.</>}
        </Callout>
        <p className="text-xs leading-relaxed text-muted-foreground">A sketch with two point-like clouds of each kind, computed from gravity and a drag. The real case is the Bullet cluster (D. Clowe and colleagues, 2006). The bending of light is exaggerated.</p>
      </DemoControls>
    </DemoFrame>
  );
}
