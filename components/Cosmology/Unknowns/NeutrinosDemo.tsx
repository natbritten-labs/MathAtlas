'use client';

import { useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { neutrinoEffect, neutrinos, NEUTRINO_LIMITS as LIMITS, type Order } from '@/lib/cosmology/unknowns';
import { Callout, chart, clamp, fmt, INK, Key, label, LabeledSlider, Legend, Pair, Panel, SMALL, Stage, trace } from '../shared/kit';

const ORDERS = [{ value: 'normal', label: 'Two light, one heavy' }, { value: 'inverted', label: 'One light, two heavy' }] as const;
const RANGE = [0.0005, 0.6] as const;
/** Lightest mass at which the mass seen in beta decay reaches KATRIN's limit. */
const LAB_EDGE = Math.sqrt(LIMITS.lab ** 2 - neutrinos(0, 'normal').lab ** 2);
const COLOURS = [INK.gas, INK.model, INK.dark] as const;
/** Weigh neutrinos three ways, and see that the ways hardly agree. */
export function NeutrinosDemo() {
  const [power, setPower] = useState(-2);
  const [order, setOrder] = useState<Order>('normal');
  const lightest = 10 ** power;
  const now = neutrinos(lightest, order);
  const { share, loss } = neutrinoEffect(now.sum);
  const least = neutrinos(0, order).sum;
  const labOk = now.lab < LIMITS.lab;
  const skyOk = now.sum < LIMITS.sky;
  return (
    <DemoFrame>
      <Pair>
        <Panel title="All three together">
          <Stage
            label="Sum of the three neutrino masses against the lightest, with the limits from the laboratory and from the sky"
            height={(w) => clamp(w * 0.95, 320, 410)}
            draw={(ctx, w, h) => {
              const c = chart(ctx, w, h, { x: RANGE, y: [0.03, 2], logX: true, logY: true, xTicks: [0.001, 0.01, 0.1], yTicks: [0.05, 0.1, 0.3, 1], xName: 'mass of the lightest, eV', yName: 'sum of all three, eV', left: 38 });
              ctx.fillStyle = 'rgba(251, 113, 133, 0.16)';
              ctx.fillRect(c.X(LAB_EDGE), c.top, c.right - c.X(LAB_EDGE), c.bottom - c.top);
              ctx.fillStyle = 'rgba(253, 224, 71, 0.13)';
              ctx.fillRect(c.left, c.top, c.right - c.left, c.Y(LIMITS.sky) - c.top);
              c.level(LIMITS.sky, INK.light, [5, 4], 1.6);
              c.upright(LAB_EDGE, INK.data, [5, 4], 1.6);
              (['normal', 'inverted'] as const).forEach((o) => c.curve(trace((x) => neutrinos(x, o).sum, RANGE[0], RANGE[1], 90, true), o === order ? INK.model : INK.old, o === order ? 3 : 1.6));
              label(ctx, 'too heavy for the sky', c.left + 8, c.Y(LIMITS.sky) - 11, INK.light, 'left', SMALL);
              label(ctx, 'too heavy', c.X(LAB_EDGE) - 5, c.bottom - 40, INK.data, 'right', SMALL);
              label(ctx, 'for the lab →', c.X(LAB_EDGE) - 5, c.bottom - 26, INK.data, 'right', SMALL);
              c.dot(lightest, now.sum, INK.here, 7);
              c.dot(lightest, now.sum, INK.model, 5);
            }}
          />
        </Panel>
        <Panel title="One by one">
          <Stage
            label="The three masses as bars"
            height={(w) => clamp(w * 0.95, 320, 410)}
            draw={(ctx, w, h) => {
              const c = chart(ctx, w, h, { x: [0, 3], y: [0, Math.max(0.06, 1.15 * Math.max(...now.masses))], xTicks: [], yTicks: Math.max(...now.masses) < 0.055 ? [0, 0.02, 0.04, 0.06] : Math.max(...now.masses) < 0.18 ? [0, 0.05, 0.1, 0.15, 0.2] : [0, 0.2, 0.4, 0.6], yName: 'mass, eV', left: 38, bottom: 30 });
              now.masses.forEach((m, i) => {
                const y = c.Y(m);
                ctx.fillStyle = COLOURS[i];
                ctx.fillRect(c.X(i + 0.22), y, c.X(i + 0.78) - c.X(i + 0.22), Math.max(1.5, c.bottom - y));
                label(ctx, `${m < 0.1 ? fmt(1000 * m, 1) : fmt(1000 * m, 0)} meV`, c.X(i + 0.5), y - 10, INK.text, 'center', SMALL);
                label(ctx, ['first', 'second', 'third'][i], c.X(i + 0.5), c.bottom + 14, INK.dim, 'center', SMALL);
              });
            }}
          />
        </Panel>
      </Pair>
      <DemoControls>
        <Legend>
          <Key colour={INK.model}>your neutrinos</Key>
          <Key colour={INK.old}>the other order</Key>
          <Key colour={INK.light} dashed>galaxies and oldest light: below {fmt(LIMITS.sky, 3)} eV</Key>
          <Key colour={INK.data} dashed>laboratory: each below {LIMITS.lab} eV</Key>
        </Legend>
        <OptionGroup aria-label="Order of the masses" value={order} onValueChange={setOrder} options={ORDERS} />
        <LabeledSlider label="Mass of the lightest" value={power} min={-3.2} max={-0.25} step={0.01} displayValue={`${lightest < 0.01 ? fmt(1000 * lightest, 1) : fmt(1000 * lightest, 0)} meV`} onValueChange={setPower} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setPower(-3.2)}>As light as can be</ActionButton>
          <ActionButton onClick={() => setPower(Math.log10(0.3))}>300 meV</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fmt(now.sum, 3)} eV`} label={`sum; at least ${fmt(least, 3)} in this order`} tone={skyOk ? undefined : 'rose'} />
          <DemoStat value={`${fmt(now.lab, 3)} eV`} label="mass that beta decay would show" tone={labOk ? undefined : 'rose'} />
          <DemoStat value={`${fmt(100 * share, share < 0.01 ? 2 : 1)}%`} label="of all matter would be neutrinos" />
          <DemoStat value={`${fmt(100 * loss, loss < 0.1 ? 1 : 0)}%`} label="weaker clumping on small scales" />
        </div>
        <Callout>
          {!labOk ? <>Out. The laboratory has weighed neutrinos directly, and they are lighter than this.</>
            : skyOk ? <>This is allowed by everything, but only just. The lightest sum that is possible is {fmt(least, 3)} eV, and the sky says less than {fmt(LIMITS.sky, 3)}. If the limit falls further, something is wrong with the story.</>
              : least > LIMITS.sky ? <>With two heavy ones the sum is at least {fmt(least, 3)} eV, however light the third is. The sky says less than {fmt(LIMITS.sky, 3)}. So either this order is wrong, or the reading of the sky is.</>
                : <>The laboratory would allow this. The sky would not: galaxies would clump {fmt(100 * loss, loss < 0.1 ? 1 : 0)}% less on small scales than without neutrino mass, and distances would come out differently.</>}
        </Callout>
        <p className="text-xs leading-relaxed text-muted-foreground">1 meV is a thousandth of an electronvolt; an electron has 511,000 eV. Differences between the masses: NuFIT 6.0. The limit from the sky (95%) assumes a constant dark energy and gets about two and a half times weaker without that. Laboratory: KATRIN, 90%.</p>
      </DemoControls>
    </DemoFrame>
  );
}
