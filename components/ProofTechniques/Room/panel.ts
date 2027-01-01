import { smooth } from '@/components/shared/room/stage';
import type { ClaimId } from '@/lib/proofs/dominoes';
import { ABOUT, CLAIM_NAMES, GAPS } from './words';

interface Controls {
  claim(to: ClaimId): void;
  gap(to: number): void;
  push(): void;
  take(): void;
  again(): void;
}
export interface PanelState { claim: ClaimId; gap: number; taking: boolean; fallen: boolean }
const INK = '6 9 16';
const PAPER = '255 246 232';
const GOLD = '240 190 104';

/** The words, figures and controls that lie over the picture */
export function createPanel(container: HTMLElement, small: boolean, on: Controls) {
  const make = <T extends HTMLElement = HTMLDivElement>(css: string, tag = 'div') => {
    const e = document.createElement(tag) as T;
    e.style.cssText = css;
    return e;
  };
  const text = `font-family:Georgia,serif;color:rgb(${PAPER}/.94);text-shadow:0 0 3px rgb(${INK}),0 0 10px rgb(${INK});font-variant-numeric:lining-nums tabular-nums`;
  // No darker than the words need: behind the figures, and along the lower edge
  const soft = (top: number) => [1, 0.94, 0.8, 0.6, 0.38, 0.18, 0.06, 0].map((a, i) => `rgb(${INK}/${(a * top).toFixed(3)}) ${Math.round((i / 7) * 100)}%`).join(',');
  const foot = make(`position:absolute;inset:auto 0 0 0;height:${small ? 24 : 15}rem;pointer-events:none;background:${small ? `linear-gradient(to top,${soft(0.88)})` : `radial-gradient(ellipse 30rem 9rem at 12rem 100%,${soft(0.6)}),linear-gradient(to top,${soft(0.5)})`};opacity:0;transition:opacity 1s`);
  foot.setAttribute('aria-hidden', 'true');
  const guard = (e: HTMLElement) => { for (const type of ['pointerdown', 'pointermove', 'pointerup', 'keydown', 'wheel']) e.addEventListener(type, (event) => event.stopPropagation()); };

  const record = make(`position:absolute;${small ? 'left:1rem;right:1rem;text-align:center' : 'left:4.75rem;bottom:1.3rem;max-width:min(33rem,42vw)'};${text};pointer-events:none;opacity:0;transition:opacity .8s;line-height:1.42`);
  const main = make(`font-size:${small ? 1.05 : 1.2}rem`);
  const side = make(`font-style:italic;font-size:${small ? 0.88 : 0.97}rem;color:rgb(${PAPER}/.82)`);
  record.append(main, side);

  const rows = make(`position:absolute;display:flex;flex-direction:column;${small ? 'left:.5rem;right:.5rem;bottom:4.1rem;align-items:center;gap:.45rem' : 'right:1.5rem;bottom:1.1rem;align-items:flex-end;gap:.55rem'};${text};font-style:italic;font-size:${small ? '.9rem' : '1rem'};opacity:0;visibility:hidden;transition:opacity 1s`);
  const button = (words: string, press: () => void, css = '') => {
    const b = make<HTMLButtonElement>(`min-height:${small ? 2.5 : 2.5}rem;min-width:2.5rem;padding:0 ${small ? 0.72 : 0.95}rem;border-radius:9rem;border:1px solid rgb(${PAPER}/.24);background:rgb(${INK}/.62);color:inherit;font:inherit;cursor:pointer;white-space:nowrap;transition:border-color .3s,opacity .3s;${css}`, 'button');
    b.type = 'button';
    b.textContent = words;
    b.addEventListener('click', press);
    guard(b);
    return b;
  };
  const group = (name: string, all: HTMLElement[], title = '') => {
    const g = make(`display:flex;align-items:center;gap:${small ? 0.3 : 0.4}rem`);
    g.setAttribute('role', 'group');
    g.setAttribute('aria-label', name);
    if (title) { const t = make(`margin-right:.25rem;${small ? 'width:5.2rem;text-align:right' : ''}`, 'span'); t.textContent = title; g.append(t); }
    g.append(...all);
    return g;
  };
  const claims = CLAIM_NAMES.map(([of, name]) => ({ of, b: button(name, () => on.claim(of)) }));
  const gaps = GAPS.map(({ name }, i) => button(name, () => on.gap(i)));
  const push = button(small ? 'Push' : 'Push the first', on.push);
  const take = button(small ? 'Take one' : 'Take one away', on.take);
  const again = button(small ? 'Set up' : 'Set up again', on.again);
  const ask = button('About', () => (card.hidden ? open() : close()));
  ask.setAttribute('aria-expanded', 'false');
  const upper = make(`display:flex;align-items:center;${small ? 'flex-direction:column;gap:.45rem' : 'gap:1.2rem'}`);
  upper.append(group('Which claim', claims.map(({ b }) => b)), group('Gap between the rows', gaps, 'Gap'));
  const lower = make(`display:flex;gap:${small ? '.3rem' : '.4rem'};flex-wrap:wrap;justify-content:center`);
  lower.append(push, take, again, ask);
  rows.append(upper, lower);

  const card = make(`position:absolute;z-index:3;${small ? 'left:.7rem;right:.7rem;top:5rem;bottom:4.4rem' : 'right:1.5rem;bottom:5rem;width:27rem;max-height:calc(100% - 6.5rem)'};overflow:auto;padding:1.1rem 1.3rem 1.2rem;border-radius:1rem;background:rgb(${INK}/.97);border:1px solid rgb(${PAPER}/.16);font:${small ? '.95rem' : '.97rem'}/1.45 Georgia,serif;color:rgb(${PAPER}/.9);touch-action:pan-y;cursor:auto;font-variant-numeric:lining-nums`);
  card.hidden = true;
  card.tabIndex = -1;
  card.setAttribute('role', 'dialog');
  card.setAttribute('aria-label', 'About this picture');
  for (const [name, words] of ABOUT) {
    const h = make(`font-style:italic;color:rgb(${GOLD});margin-top:.55rem`, 'h2');
    const p = make('margin:0', 'p');
    h.textContent = name;
    p.textContent = words;
    card.append(h, p);
  }
  const shut = button('Close', () => close());
  shut.style.marginTop = '.9rem';
  card.append(shut);
  guard(card);
  const escape = (e: KeyboardEvent) => { if (e.key === 'Escape' && !card.hidden) close(); };
  document.addEventListener('keydown', escape);
  const open = () => { card.hidden = false; card.scrollTop = 0; ask.setAttribute('aria-expanded', 'true'); card.focus({ preventScroll: true }); };
  const close = () => { card.hidden = true; ask.setAttribute('aria-expanded', 'false'); ask.focus({ preventScroll: true }); };

  const tags = [0, 1, 2, 3].map(() => {
    const t = make(`position:absolute;left:0;top:0;pointer-events:none;${text};font-size:${small ? '1rem' : '1.25rem'};white-space:nowrap;opacity:0`, 'span');
    t.setAttribute('aria-hidden', 'true');
    return t;
  });
  container.append(foot, record, ...tags, rows, card);

  const mark = (b: HTMLButtonElement, chosen: boolean) => {
    b.style.borderColor = chosen ? `rgb(${GOLD}/.95)` : `rgb(${PAPER}/.24)`;
    b.setAttribute('aria-pressed', String(chosen));
  };
  return {
    show() { rows.style.opacity = '1'; rows.style.visibility = 'visible'; },
    dim(t: number) { foot.style.opacity = smooth(t).toFixed(2); },
    set(s: PanelState) {
      for (const { of, b } of claims) mark(b, of === s.claim);
      gaps.forEach((b, i) => mark(b, i === s.gap));
      mark(take, s.taking);
      again.style.opacity = s.fallen ? '1' : '.55';
      if (small) record.style.bottom = rows.style.visibility === 'visible' ? `${4.1 * 16 + rows.offsetHeight + 8}px` : '5rem';
    },
    read(first: string, second: string, seen: boolean) {
      record.style.opacity = seen ? '1' : '0';
      for (const [e, words] of [[main, first], [side, second]] as const) if (e.textContent !== words) e.textContent = words;
    },
    tag(i: number, words: string, x: number, y: number, seen: number) {
      tags[i].style.opacity = seen.toFixed(2);
      if (seen < 0.01) return;
      if (tags[i].textContent !== words) tags[i].textContent = words;
      tags[i].style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%)`;
    },
    dispose() {
      document.removeEventListener('keydown', escape);
      for (const e of [foot, record, ...tags, rows, card]) e.remove();
    },
  };
}
