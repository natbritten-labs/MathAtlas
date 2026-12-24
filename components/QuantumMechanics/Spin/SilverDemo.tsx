'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { gaussian, makeRandom } from '@/lib/quantum-mechanics/random';
import { SILVER_1922, beamSpeed, deflection, drawSpeed } from '@/lib/quantum-mechanics/spin';
import { CanvasBox, DemoCallout, INK, Key, Legend, drawAxes, fmt, line, makePlot, tick, useCanvas } from '../shared/kit';

/** Silver atoms through an uneven magnet, on to a glass plate: 1922. */

type Theory = 'quantum' | 'classical';
const ATOMS = 6000;
const HALF = 0.4;
const BINS = 64;
/** Half-width of the slit along the plate, and how quickly the magnet weakens away from its edge, mm. */
const SLIT = 0.4;
const REACH = 0.3;
const SPEED = beamSpeed(SILVER_1922.oven, SILVER_1922.mass);

export function SilverDemo() {
  const [theory, setTheory] = useState<Theory>('quantum');
  const [gradient, setGradient] = useState(12);
  const [seed, setSeed] = useState(1);
  const atoms = useMemo(() => {
    const rand = makeRandom(seed);
    return Array.from({ length: ATOMS }, () => {
      const y = (2 * rand() - 1) * SLIT;
      // A pointer in a random direction has a component spread evenly from −1 to 1.
      const pick = rand();
      return { y, up: pick < 0.5 ? 1 : -1, tilt: 2 * pick - 1, speed: drawSpeed(SILVER_1922.oven, SILVER_1922.mass, rand), blur: 0.012 * gaussian(rand) };
    });
  }, [seed]);
  // Tesla per centimetre at the middle of the slit.
  const hits = useMemo(
    () => atoms.map((a) => ({ y: a.y, z: a.blur + deflection(theory === 'quantum' ? a.up : a.tilt, gradient / (1 + (a.y / REACH) ** 2), SILVER_1922.length, a.speed, SILVER_1922.mass) })),
    [atoms, theory, gradient],
  );
  const counts = useMemo(() => {
    const c = new Array<number>(BINS).fill(0);
    for (const h of hits) {
      const b = Math.floor(((h.z + HALF) / (2 * HALF)) * BINS);
      if (Math.abs(h.y) < 0.1 && b >= 0 && b < BINS) c[b]++;
    }
    return c;
  }, [hits]);
  const typical = deflection(1, gradient, SILVER_1922.length, SPEED, SILVER_1922.mass);
  const missed = hits.filter((h) => Math.abs(h.z) > HALF).length;

  const ref = useCanvas(
    (ctx, w, h) => {
      const side = Math.min(h - 54, w * 0.52);
      const p = makePlot(side + 62, h, [-0.45, 0.45], [-HALF, HALF], { left: 48, right: 14, top: 12, bottom: 42 });
      ctx.fillStyle = 'rgba(226, 232, 240, 0.05)';
      ctx.fillRect(p.left, p.top, p.width, p.height);
      drawAxes(ctx, p, [-0.4, 0, 0.4], [-0.4, -0.2, 0, 0.2, 0.4], { xLabel: 'along the slit (mm)', yLabel: 'pushed by (mm)', fmtX: tick, fmtY: tick });
      ctx.fillStyle = 'rgba(226, 232, 240, 0.45)';
      for (const a of hits) if (Math.abs(a.z) < HALF) ctx.fillRect(p.x(a.y) - 0.7, p.y(a.z) - 0.7, 1.4, 1.4);
      for (const s of [-0.1, 0.1]) line(ctx, p.x(s), p.top, p.x(s), p.top + p.height, INK.muted, 1, [3, 4]);
      ctx.save();
      ctx.translate(side + 62, 0);
      const top = Math.max(...counts, 1) * 1.1;
      const q = makePlot(w - side - 62, h, [0, top], [-HALF, HALF], { left: 6, right: 12, top: 12, bottom: 42 });
      drawAxes(ctx, q, [], [], { xLabel: 'atoms' });
      ctx.fillStyle = theory === 'quantum' ? INK.prob : INK.classical;
      counts.forEach((c, i) => {
        const a = q.y(-HALF + ((i + 1) / BINS) * 2 * HALF);
        const b = q.y(-HALF + (i / BINS) * 2 * HALF);
        ctx.fillRect(q.left, a, q.x(c) - q.left, b - a - 0.6);
      });
      ctx.restore();
    },
    [hits, counts, theory],
  );

  return (
    <DemoFrame>
      <CanvasBox>
        <canvas ref={ref} className="h-[320px] w-full" role="img" aria-label={`Silver on the plate: ${theory === 'quantum' && gradient > 4 ? 'two bands with a gap between them' : 'one band'}`} />
      </CanvasBox>
      <DemoControls>
        <OptionGroup
          aria-label="Which physics"
          options={[
            { value: 'quantum', label: 'Quantum spin' },
            { value: 'classical', label: 'Tiny bar magnets' },
          ]}
          value={theory}
          onValueChange={setTheory}
        />
        <LabeledSlider label="Unevenness of the magnet" value={gradient} displayValue={`${gradient} tesla per cm`} min={0} max={20} onValueChange={setGradient} />
        <ActionButton onClick={() => setSeed(seed + 1)}>Send another {ATOMS.toLocaleString('en-GB')} atoms</ActionButton>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={`${fmt(2 * typical, 2)} mm`} label="gap between the beams at a typical speed" />
          <DemoStat value={`${fmt(SPEED, 0)} m/s`} label="typical speed from the oven" />
        </div>
        <DemoCallout>
          {gradient === 0 ? (
            <>With an even field nothing pushes the atoms sideways, and the silver copies the slit.</>
          ) : theory === 'classical' ? (
            <>Little magnets would come out of the oven pointing every way, and be pushed by every amount between two limits. The plate would be darkest in the middle.</>
          ) : gradient < 4 ? (
            <>The push is too small to part the beams on the plate. Increase the unevenness.</>
          ) : (
            <>The silver parts into two, with almost none in the middle where most of the little magnets would have landed. Each atom is pushed one way or the other. The lips meet at the ends because the magnet is made weaker there, by a rule guessed for this demo.</>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.exact} dot>silver on the plate</Key>
          <Key colour={theory === 'quantum' ? INK.prob : INK.classical}>count between the dashed lines</Key>
        </Legend>
        <DemoNote>
          A simulation. Sizes from the experiment: a magnet 3.5 cm long and an oven near 1,000 °C. The way the magnet weakens along the slit is a guess, chosen to resemble the published picture.{missed > 0 ? ` ${missed.toLocaleString('en-GB')} slow atoms fell outside this view.` : ''}
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
