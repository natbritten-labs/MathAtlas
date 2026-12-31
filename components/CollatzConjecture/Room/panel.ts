import { ONE } from '@/lib/collatz/core';
import { RAMP } from './shaders';
import { said } from './words';

export interface Tag { key: string; text: string; x: number; y: number; clear: number; big?: boolean }
interface Asks { another(): void; number(n: bigint): void; count(n: number): void; sorry(): void }

/** Longest number a visitor can type */
const DIGITS = 12;
const css = (c: readonly number[]) => `rgb(${c.map((x) => Math.round(255 * Math.min(1, 1.15 * x) ** (1 / 2.2))).join(' ')})`;

/** The numbers beside the branches, the words and buttons at the foot, and a little dark behind all of them */
export function createPanel(container: HTMLElement, small: boolean, counts: number[], asks: Asks) {
  const make = <T extends HTMLElement = HTMLElement>(style: string, tag = 'div') => {
    const e = document.createElement(tag) as T;
    e.style.cssText = style;
    return e;
  };
  const dark = '2 14 28';
  const veil = make(`position:absolute;inset:0;pointer-events:none;background:radial-gradient(min(36rem,110vw) 9rem at 50% max(7.6rem,calc(7.5svh + 3.4rem)),rgb(${dark}/.62),rgb(${dark}/.46) 45%,rgb(${dark}/.16) 74%,transparent),${small ? `radial-gradient(74vw 5.6rem at 50% calc(100% - 11.4rem),rgb(${dark}/.86),rgb(${dark}/.72) 50%,rgb(${dark}/.3) 78%,transparent)` : `radial-gradient(29rem 11rem at 9rem calc(100% - 3.6rem),rgb(${dark}/.9),rgb(${dark}/.78) 48%,rgb(${dark}/.32) 76%,transparent)`},linear-gradient(to top,rgb(${dark}/.85),rgb(${dark}/.5) ${small ? '9rem' : '4.4rem'},transparent ${small ? '15rem' : '10rem'})`);
  const tags = make(`position:absolute;inset:0;overflow:hidden;pointer-events:none;font:italic 1.05rem/1 Georgia,serif;font-variant-numeric:lining-nums;color:#fffaf0;text-shadow:0 0 3px rgb(${dark}),0 0 6px rgb(${dark}),0 0 12px rgb(${dark})`);
  for (const e of [veil, tags]) e.setAttribute('aria-hidden', 'true');
  const foot = make(`position:absolute;left:0;right:0;bottom:${small ? '4.3rem' : '1.55rem'};padding:0 ${small ? '.75rem' : '1.6rem 0 5rem'};display:flex;gap:${small ? '.6rem' : '2rem'};flex-direction:${small ? 'column' : 'row'};align-items:${small ? 'center' : 'end'};justify-content:space-between;pointer-events:none;font:italic 1rem/1.35 Georgia,serif;color:rgb(255 255 255/.92);text-shadow:0 0 3px rgb(${dark}),0 0 10px rgb(${dark});font-variant-numeric:lining-nums`);
  const readout = make(small ? 'text-align:center;min-height:2.7em' : 'max-width:27rem');
  const [first, second] = [make(''), make('color:rgb(255 222 170);font-size:.92rem;white-space:pre-line')];
  const key = make(`display:${small ? 'none' : 'flex'};align-items:center;gap:.5rem;margin-top:.35rem;font-size:.82rem;color:rgb(255 255 255/.8);opacity:0;transition:opacity 1.2s`);
  const bar = make(`width:8rem;height:.45rem;border-radius:99px;background:linear-gradient(to right,${RAMP.map(([at, c]) => `${css(c)} ${(100 * at) / 200}%`).join(',')})`);
  key.append(make(''), bar, '200');
  key.firstChild!.textContent = 'Steps to 1:\u2002 0';
  readout.append(first, second, key);

  const row = make(`display:flex;flex-wrap:wrap;align-items:center;justify-content:${small ? 'center' : 'flex-end'};gap:.45rem;transition:opacity 1.2s;opacity:0;visibility:hidden`);
  const look = `min-height:2rem;padding:.25rem .8rem;border-radius:99px;border:1px solid rgb(255 255 255/.28);background:rgb(${dark}/.62);color:inherit;font:inherit;pointer-events:auto;`;
  const button = (text: string, press: () => void) => {
    const b = make<HTMLButtonElement>(look + 'cursor:pointer', 'button');
    b.type = 'button';
    b.textContent = text;
    b.addEventListener('click', press);
    return b;
  };
  const form = make<HTMLFormElement>('display:flex;margin:0;pointer-events:auto', 'form');
  const box = make<HTMLInputElement>(look + 'width:9.4rem;user-select:text', 'input');
  // 16px, so that a phone does not zoom in on it
  box.style.fontSize = '1rem';
  box.inputMode = 'numeric';
  box.autocomplete = 'off';
  box.placeholder = 'Type a number';
  box.enterKeyHint = 'go';
  box.setAttribute('aria-label', `A whole number of your own, up to ${DIGITS} digits`);
  form.append(box);
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = box.value.replace(/[\s,]/g, '');
    if (!new RegExp(`^\\d{1,${DIGITS}}$`).test(text) || BigInt(text) < ONE) { asks.sorry(); return; }
    box.blur();
    box.value = '';
    asks.number(BigInt(text));
  });
  const grown = make('display:flex;align-items:center;gap:.35rem');
  grown.setAttribute('role', 'group');
  grown.setAttribute('aria-label', 'How many numbers grow');
  const choices = counts.map((n) => { const b = button(said(n), () => asks.count(n)); grown.append(b); return b; });
  grown.prepend('Grow 1 to');
  row.append(button('Another number', asks.another), form, grown);
  for (const type of ['pointerdown', 'pointermove', 'pointerup', 'keydown']) row.addEventListener(type, (e) => e.stopPropagation());
  foot.append(readout, row);
  container.append(veil, tags, foot);

  const labels = new Map<string, HTMLElement>();
  const write = (e: HTMLElement, text: string) => { if (e.textContent !== text) e.textContent = text; };
  return {
    show() { row.style.opacity = key.style.opacity = '1'; row.style.visibility = 'visible'; },
    tell(one: string, two = '') { write(first, one); write(second, two); },
    mark(count: number) {
      choices.forEach((b, i) => {
        b.setAttribute('aria-pressed', String(counts[i] === count));
        b.style.borderColor = counts[i] === count ? 'rgb(255 206 140/.95)' : 'rgb(255 255 255/.28)';
      });
    },
    label(shown: Tag[]) {
      for (const [k, e] of labels) if (!shown.some((s) => s.key === k)) { e.remove(); labels.delete(k); }
      for (const { key: k, text, x, y, clear, big } of shown) {
        let e = labels.get(k);
        if (!e) { e = make('position:absolute;left:0;top:0;white-space:nowrap'); tags.append(e); labels.set(k, e); }
        write(e, text);
        e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%) scale(${big ? 1.4 : 1})`;
        e.style.opacity = clear.toFixed(2);
      }
    },
    dispose() { for (const e of [veil, tags, foot]) e.remove(); },
  };
}
