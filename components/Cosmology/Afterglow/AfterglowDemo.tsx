'use client';

import { useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { ActionButton, DemoControls, DemoFrame, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { PLANCK_LOW, PLANCK_TT } from '@/lib/cosmology/data/planck';
import type { SkyMap } from '@/lib/cosmology/map';
import { PLANCK } from '@/lib/cosmology/recombination';
import { Callout, chart, clamp, fmt, INK, Key, label, LabeledSlider, Legend, Pair, Panel, SMALL, Stage, useTask } from '../shared/kit';
import { View3 } from '../shared/View3';

const VIEWS = [{ value: 'out', label: 'As a globe' }, { value: 'in', label: 'From inside' }, { value: 'flat', label: 'As a flat map' }] as const;
const STOPS = [[-1, 12, 30, 110], [-0.55, 40, 130, 220], [-0.2, 170, 215, 235], [0, 250, 240, 215], [0.2, 252, 200, 120], [0.55, 235, 100, 30], [1, 120, 10, 10]] as const;
const SHADES = (() => {
  const out = new Uint8Array(256 * 3);
  for (let i = 0; i < 256; i++) {
    const v = i / 127.5 - 1;
    let j = 0;
    while (j < STOPS.length - 2 && STOPS[j + 1][0] < v) j++;
    const [a, b] = [STOPS[j], STOPS[j + 1]];
    const f = (v - a[0]) / (b[0] - a[0]);
    for (let c = 0; c < 3; c++) out[3 * i + c] = a[c + 1] + (b[c + 1] - a[c + 1]) * f;
  }
  return out;
})();
const RANGE = 330;
/** The map as a picture, blue 330 millionths of a degree colder than average and red as much warmer. */
function paint(m: SkyMap | null): HTMLCanvasElement {
  const cv = document.createElement('canvas');
  cv.width = m?.width ?? 2;
  cv.height = m?.height ?? 1;
  const ctx = cv.getContext('2d');
  if (!ctx) return cv;
  if (!m) {
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 0, 2, 1);
    return cv;
  }
  const img = ctx.createImageData(m.width, m.height);
  for (let i = 0; i < m.values.length; i++) {
    const s = 3 * Math.round(127.5 * (1 + clamp(m.values[i] / RANGE, -1, 1)));
    img.data[4 * i] = SHADES[s];
    img.data[4 * i + 1] = SHADES[s + 1];
    img.data[4 * i + 2] = SHADES[s + 2];
    img.data[4 * i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return cv;
}
const AXES = { x: [2, 1200] as [number, number], y: [0, 8000] as [number, number], logX: true, xTicks: [2, 10, 50, 200, 500, 1000], xText: (l: number) => `${fmt(180 / l, l > 100 ? 1 : 0)}°`, yTicks: [0, 2000, 4000, 6000, 8000], xName: 'size of the spots on the sky', yName: 'strength of the spots, μK²', left: 42 };
const DATA = [...PLANCK_LOW, ...PLANCK_TT.filter((b) => b[0] < 1200)];
const START = { baryons: PLANCK.baryons, dark: PLANCK.dark, curvature: 0 };
/** The oldest light, computed from a recipe: its statistics and one sky drawn from them. */
export function AfterglowDemo() {
  const [mix, setMix] = useState(START);
  const [seed, setSeed] = useState(4);
  const [view, setView] = useState<(typeof VIEWS)[number]['value']>('out');
  const [near, setNear] = useState(1);
  const key = `${mix.baryons}|${mix.dark}|${mix.curvature}|${seed}`;
  const recipe = { ...PLANCK, ...mix };
  const { result, busy } = useTask('sky', { recipe, top: 1200, map: { width: 1024, seed } }, key);
  const picture = useRef<{ of: SkyMap | null; cv: HTMLCanvasElement } | null>(null);
  const getPicture = () => {
    const m = result?.map ?? null;
    if (!picture.current || picture.current.of !== m) picture.current = { of: m, cv: paint(m) };
    return picture.current.cv;
  };
  const peak = useMemo(() => {
    if (!result) return null;
    let l = 100;
    for (let i = 100; i < 700; i++) if (result.tt[i] > result.tt[l]) l = i;
    let dip = l;
    while (dip < 1100 && result.tt[dip + 1] <= result.tt[dip]) dip++;
    let second = dip;
    while (second < 1190 && result.tt[second + 1] >= result.tt[second]) second++;
    return { l, height: result.tt[l], ratio: second < 1190 ? result.tt[second] / result.tt[l] : null };
  }, [result]);
  const lambda = 1 - mix.curvature - (mix.baryons + mix.dark) / PLANCK.h ** 2;
  const change = (part: Partial<typeof START>) => setMix((m) => ({ ...m, ...part }));
  const ours = mix.baryons === START.baryons && mix.dark === START.dark && mix.curvature === 0;
  return (
    <DemoFrame>
      <Pair>
        <Panel title="A sky from your recipe">
          {view === 'flat' ? (
            <Stage
              label="The computed sky as an oval map"
              height={() => 360}
              draw={(ctx, w, h) => {
                const cv = getPicture();
                const [rx, ry] = [w / 2 - 10, Math.min(h / 2 - 20, (w / 2 - 10) / 2)];
                // Mollweide's map: equal areas on the sky stay equal.
                for (let j = -Math.floor(ry); j < ry; j++) {
                  const th = Math.asin(clamp((j + 0.5) / ry, -1, 1));
                  const lat = Math.asin((2 * th + Math.sin(2 * th)) / Math.PI);
                  const half = rx * Math.cos(th);
                  const row = clamp((0.5 + lat / Math.PI) * cv.height, 0, cv.height - 1);
                  ctx.drawImage(cv, 0, Math.floor(row), cv.width, 1, w / 2 - half, h / 2 + j, 2 * half, 1.4);
                }
              }}
            />
          ) : (
            <View3
              label="The computed sky on a sphere"
              height={360}
              distance={view === 'out' ? 3.3 - 1.75 * (near - 1) / 2 : 1}
              spin={view === 'out' && near < 1.2}
              contentKey={`${key}|${busy}|${view}|${view === 'in' ? near : 0}`}
              build={() => {
                const map = new THREE.CanvasTexture(getPicture());
                map.colorSpace = THREE.SRGBColorSpace;
                map.anisotropy = 4;
                map.wrapS = THREE.RepeatWrapping;
                const inside = view === 'in';
                // From inside, the camera sits near the middle; a nearer wall looks larger.
                return new THREE.Mesh(new THREE.SphereGeometry(inside ? 9 - 2.2 * near : 1, 96, 64), new THREE.MeshBasicMaterial({ map, side: inside ? THREE.BackSide : THREE.FrontSide }));
              }}
            />
          )}
        </Panel>
        <Panel title="How strong the spots are, by size">
          <Stage
            label="Power spectrum of the computed sky with the measurements of the Planck satellite"
            height={() => 360}
            draw={(ctx, w, h) => {
              const c = chart(ctx, w, h, AXES);
              DATA.forEach(([l, p, e]) => c.dot(l, p, l < 30 ? INK.dataSoft : INK.data, 2.6, e));
              if (result) c.curve(Array.from({ length: 1199 }, (_, i) => [i + 2, result.tt[i + 2]]), INK.model, 2.6);
              else label(ctx, 'Computing…', (c.left + c.right) / 2, c.top + 30, INK.dim, 'center', SMALL);
            }}
          />
        </Panel>
      </Pair>
      <DemoControls>
        <Legend>
          <Key colour={INK.model}>your universe</Key>
          <Key colour={INK.data} dot>measured by Planck</Key>
          <Key colour="#eb641e" dot>warmer</Key>
          <Key colour="#2882dc" dot>colder</Key>
        </Legend>
        <OptionGroup aria-label="View" value={view} onValueChange={setView} options={VIEWS} />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Ordinary matter" value={mix.baryons} min={0.006} max={0.05} step={0.0005} displayValue={`${fmt((100 * mix.baryons) / PLANCK.h ** 2, 1)}%`} onValueChange={(baryons) => change({ baryons })} />
          <LabeledSlider label="Dark matter" value={mix.dark} min={0.02} max={0.3} step={0.005} displayValue={`${fmt((100 * mix.dark) / PLANCK.h ** 2, 0)}%`} onValueChange={(dark) => change({ dark })} />
          <LabeledSlider label="Curvature of space" value={-mix.curvature} min={-0.2} max={0.1} step={0.005} displayValue={mix.curvature ? `${mix.curvature > 0 ? 'open' : 'closed'}, ${fmt(100 * Math.abs(mix.curvature), 1)}%` : 'flat'} onValueChange={(v) => change({ curvature: v === 0 ? 0 : -v })} />
          <LabeledSlider label="Come closer" value={near} min={1} max={3} step={0.05} disabled={view === 'flat'} displayValue={view === 'flat' ? '—' : `${fmt(near, 1)}×`} onValueChange={setNear} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setMix(START)}>Planck’s recipe</ActionButton>
          <ActionButton onClick={() => setMix({ ...START, dark: 0.02 })}>Hardly any dark matter</ActionButton>
          <ActionButton onClick={() => setMix({ ...START, baryons: 0.045 })}>Twice the ordinary matter</ActionButton>
          <ActionButton onClick={() => setSeed((s) => (s % 999) + 1)}>Another sky, same recipe</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={peak ? `${fmt(180 / peak.l, 2)}°` : '…'} label="size of the strongest spots" />
          <DemoStat value={peak ? `${fmt(Math.sqrt(peak.height), 0)} μK` : '…'} label="their strength, millionths of a degree" />
          <DemoStat value={peak ? (peak.ratio ? `${fmt(100 * peak.ratio, 0)}%` : '—') : '…'} label="second peak, of the first" />
          <DemoStat value={`${fmt(100 * lambda, 0)}%`} label={lambda < 0 ? 'dark energy: less than nothing' : 'dark energy makes up the rest'} alarming={lambda < 0} />
        </div>
        <Callout>
          {busy ? <>Following {result ? 'the waves of your universe' : 'thousands of sound waves through the first 380,000 years'}…</> : ours ? <>This is the recipe that fits. The curve is computed from physics alone: gravity, light, atoms and six numbers for what the universe contains and how it began. The points were measured in the real sky.</> : mix.curvature !== 0 ? <>Curved space works as a lens. The spots are the same ones, but they look {mix.curvature > 0 ? 'smaller, and the peaks move to finer scales' : 'larger, and the peaks move to coarser scales'}. {Math.abs(mix.curvature) < 0.011 ? 'Even this little shows.' : 'The real peaks sit where flat space puts them.'}</> : mix.baryons > START.baryons * 1.15 ? <>More ordinary matter gives the sound more weight. It falls deeper into the dark matter’s hollows, so the first peak grows and the second shrinks beside it.</> : mix.baryons < START.baryons * 0.85 ? <>With little ordinary matter to weigh it down, the sound swings evenly in and out, and the second peak comes up to the first.</> : mix.dark < START.dark * 0.8 ? <>Without enough dark matter, light itself was the heaviest thing around. Hollows faded while sound fell into them, and that drove the waves harder. The measured peaks are much lower: something heavy and dark was there.</> : mix.dark > START.dark * 1.2 ? <>Lots of dark matter keeps the hollows steady, and the sound is driven less. The peaks come out too low.</> : <>A little off. Compare the curve with the points.</>}
        </Callout>
        <p className="text-xs leading-relaxed text-muted-foreground">Computed here with the linear theory of the young universe, to about 2% near the first peaks, without the slight blur by galaxies on the way. The picture is a random sky with the right statistics. It is not the pattern of the real one, and it leaves out spots smaller than a third of a degree. The Hubble constant stays at 67.4 km/s/Mpc.</p>
      </DemoControls>
    </DemoFrame>
  );
}
