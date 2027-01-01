import type { Taste } from '@/lib/consumer-choice/terraces';
import { buttonOf, dollars } from './words';

interface Controls {
  price(px: number): void;
  money(income: number): void;
  taste(taste: Taste): void;
}
export const LIMITS = { px: [2.25, 6], income: [36, 66], pz: [2.5, 5] } as const;

const CHART = { w: 148, h: 74 };

/** The words, figures and controls that lie over the picture */
export function createPanel(container: HTMLElement, small: boolean, on: Controls) {
  const make = <T extends HTMLElement = HTMLDivElement>(css: string, tag = 'div') => {
    const e = document.createElement(tag) as T;
    e.style.cssText = css;
    return e;
  };
  // A window too narrow for one row of controls */
  const narrow = !small && container.clientWidth < 1340;
  const text = 'font-family:Georgia,serif;color:rgb(255 255 255/.92);text-shadow:0 0 3px rgb(10 9 22),0 0 12px rgb(10 9 22);font-variant-numeric:lining-nums tabular-nums';
  const shade = make(`position:absolute;inset:0;pointer-events:none;background:radial-gradient(min(48rem,130vw) ${small ? 12 : 10.5}rem at 50% max(6.8rem,calc(7.5svh + 2.8rem)),rgb(10 14 40/.38),rgb(10 14 40/.26) 50%,rgb(10 14 40/.08) 80%,transparent)`);
  const foot = make(`position:absolute;inset:auto 0 0 0;height:${small ? 22 : 10}rem;pointer-events:none;background:linear-gradient(to top,rgb(10 9 22/.92),rgb(10 9 22/.68) 55%,transparent);opacity:0;transition:opacity 1s`);
  for (const e of [shade, foot]) e.setAttribute('aria-hidden', 'true');

  const card = make(`position:absolute;pointer-events:none;${small ? 'left:1rem;right:1rem;bottom:13rem;text-align:center' : 'left:4.75rem;bottom:1.2rem;max-width:26rem'};${text};opacity:0;transition:opacity 1s`);
  const main = make(`font-size:${small ? '1.02rem' : '1.22rem'};line-height:1.3`);
  const side = make(`font-style:italic;font-size:${small ? '.84rem' : '.96rem'};line-height:1.35;color:rgb(255 255 255/.76)`);
  card.append(main, side);

  // Cups bought against price: the demand curve
  const chart = make(`position:absolute;pointer-events:none;${small ? 'right:.8rem;bottom:7rem;transform:scale(.8);transform-origin:100% 100%' : 'left:25.6rem;bottom:1.1rem'};padding:.35rem .5rem .2rem;border-radius:.7rem;background:rgb(12 11 26/.66);${text};opacity:0;transition:opacity .8s,bottom 1.8s ease-in-out`);
  chart.setAttribute('aria-hidden', 'true');
  chart.innerHTML = `<svg width="${CHART.w}" height="${CHART.h}" viewBox="0 0 ${CHART.w} ${CHART.h}" style="display:block;overflow:visible" fill="none" stroke-linecap="round">
    <path d="M20 4V${CHART.h - 14}H${CHART.w - 2}" stroke="rgb(255 255 255/.4)"/>
    <path data-curve stroke="rgb(125 211 252/.9)" stroke-width="1.6"/><g data-dots fill="rgb(255 205 130)"></g><circle data-now r="4" fill="rgb(255 222 160)"/>
    <g fill="rgb(255 255 255/.8)" font-family="Georgia,serif" font-style="italic" font-size="11.5"><text x="25" y="11">price</text><text x="${CHART.w - 2}" y="${CHART.h - 2}" text-anchor="end">cups of coffee</text></g></svg>`;
  const [curve, dots, now] = ['[data-curve]', '[data-dots]', '[data-now]'].map((q) => chart.querySelector(q)!);
  const onChart = (cups: number, px: number) => [20 + Math.min(1.06, cups / 30) * (CHART.w - 24), CHART.h - 14 - (px / 6.6) * (CHART.h - 18)];

  const row = make(`position:absolute;display:flex;${small ? 'left:1rem;right:1rem;bottom:4.2rem;flex-direction:column;align-items:center;gap:.35rem' : `right:1.5rem;bottom:1.05rem;${narrow ? 'flex-direction:column;align-items:flex-end;gap:.3rem' : 'align-items:center;gap:1.4rem'}`};${text};font-style:italic;font-size:${small ? '.92rem' : '1rem'};opacity:0;visibility:hidden;transition:opacity 1s`);
  row.setAttribute('role', 'group');
  row.setAttribute('aria-label', 'The buyer');
  const guard = (e: HTMLElement) => { for (const type of ['pointerdown', 'pointermove', 'pointerup', 'keydown']) e.addEventListener(type, (event) => event.stopPropagation()); };

  const sliders = make(small ? 'display:flex;gap:1.1rem;width:100%;max-width:26rem' : 'display:flex;flex-direction:column;gap:0');
  const slider = (name: string, [low, high]: readonly [number, number], step: number, change: (to: number) => void) => {
    const label = make<HTMLLabelElement>(small ? 'flex:1;display:flex;flex-direction:column;align-items:stretch;min-width:0' : 'display:grid;grid-template-columns:7.2rem 8rem;align-items:center;gap:.8rem;height:2.1rem', 'label');
    const words = make(`white-space:nowrap;${small ? 'text-align:center;height:1.2rem' : 'text-align:right'}`, 'span');
    const input = make<HTMLInputElement>(`width:100%;height:${small ? 2.2 : 2.1}rem;margin:0;accent-color:rgb(255 196 112);cursor:pointer;touch-action:pan-y`, 'input');
    input.type = 'range';
    [input.min, input.max, input.step] = [`${low}`, `${high}`, `${step}`];
    input.setAttribute('aria-label', name);
    input.addEventListener('input', () => change(+input.value));
    guard(input);
    label.append(words, input);
    sliders.append(label);
    return (to: number) => {
      input.value = `${to}`;
      words.textContent = `${name} ${dollars(to)}`;
      input.setAttribute('aria-valuetext', dollars(to));
    };
  };
  const setPrice = slider('Coffee', LIMITS.px, 0.25, on.price);
  const setMoney = slider('Money', LIMITS.income, 1, on.money);

  const choice = make(`display:flex;align-items:center;gap:.5rem;white-space:nowrap`);
  choice.setAttribute('role', 'group');
  choice.setAttribute('aria-label', 'What the buyer chooses between');
  const lead = make('margin-right:.15rem', 'span');
  lead.textContent = 'Coffee and';
  choice.append(lead);
  const buttons = (['books', 'tea', 'milk'] as Taste[]).map((taste) => {
    const b = make<HTMLButtonElement>('min-height:2.75rem;padding:0 1rem;border-radius:9rem;border:1px solid rgb(255 255 255/.22);background:rgb(12 11 26/.62);color:inherit;font:inherit;cursor:pointer;transition:border-color .3s', 'button');
    b.type = 'button';
    b.textContent = buttonOf(taste);
    b.addEventListener('click', () => on.taste(taste));
    guard(b);
    choice.append(b);
    return { b, taste };
  });
  row.append(sliders, choice);
  container.append(shade, foot, card, chart, row);

  const tags = new Map<string, { e: HTMLElement; seen: number }>();
  let drawn = '';
  return {
    show() { for (const e of [row, card, foot]) e.style.opacity = '1'; row.style.visibility = 'visible'; if (small) chart.style.bottom = '15.9rem'; },
    set(px: number, income: number, taste: Taste) {
      setPrice(px);
      setMoney(income);
      for (const { b, taste: of } of buttons) {
        b.style.borderColor = of === taste ? 'rgb(255 214 130/.9)' : 'rgb(255 255 255/.22)';
        b.setAttribute('aria-pressed', String(of === taste));
      }
    },
    /** The demand curve, if it is to be shown, the places marked on it, and the present price */
    chart(line: [number, number][] | null, marks: [number, number][], cups: number, px: number, seen: number, steady: boolean) {
      chart.style.opacity = `${narrow ? 0 : seen}`;
      if (seen === 0) return;
      const path = (line ?? []).map(([p, q], i) => `${i ? 'L' : 'M'}${onChart(q, p).map((v) => v.toFixed(1)).join(' ')}`).join('');
      const spots = marks.map(([p, q]) => { const [x, y] = onChart(q, p); return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.4"/>`; }).join('');
      if (path + spots !== drawn) { drawn = path + spots; curve.setAttribute('d', path); dots.innerHTML = spots; }
      const [x, y] = onChart(cups, px);
      now.setAttribute('opacity', steady ? '1' : '0');
      now.setAttribute('cx', x.toFixed(1));
      now.setAttribute('cy', y.toFixed(1));
    },
    read(first: string, second: string) {
      if (main.textContent !== first) main.textContent = first;
      if (side.textContent !== second) side.textContent = second;
    },
    /** Words at a place in the picture */
    tag(key: string, words: string, x: number, y: number, seen: number, kind: 'mark' | 'name' | 'plate' = 'mark') {
      let t = tags.get(key);
      if (!t) {
        if (seen < 0.01) return;
        const plate = kind === 'plate' ? 'padding:.35rem .7rem;border-radius:.6rem;background:rgb(12 11 26/.72);color:rgb(255 226 170)' : '';
        const e = make(`position:absolute;left:0;top:0;pointer-events:none;${text};font-size:${kind === 'mark' ? (small ? '.8rem' : '.95rem') : (small ? '.92rem' : '1.1rem')};${kind === 'name' ? 'font-style:italic;' : ''}white-space:nowrap;line-height:1;${plate ? `z-index:1;${plate}` : ''}`, 'span');
        e.setAttribute('aria-hidden', 'true');
        t = { e, seen: -1 };
        tags.set(key, t);
        container.append(e);
      }
      const { e } = t;
      if (seen < 0.01 && t.seen < 0.01) return;
      t.seen = seen;
      e.style.opacity = Math.min(1, Math.max(0, seen)).toFixed(3);
      if (e.textContent !== words) e.textContent = words;
      e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%)`;
    },
    dispose() { for (const e of [shade, foot, card, chart, row, ...[...tags.values()].map((t) => t.e)]) e.remove(); },
  };
}
