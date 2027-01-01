import type { OrdinalPart, Strategy } from '@/lib/logic/hydra';
import { ABOUT, PLAYS } from './words';

interface Doings {
  hydra(name: string): void;
  copies(n: number): void;
  play(s: Strategy): void;
  back(): void;
}
export const KINDS: [string, string][] = [['young', 'Young'], ['twin', 'Twin'], ['tall', 'Tall'], ['old', 'Old'], ['great', 'Great']];

/** The figures, the infinite number and the buttons that lie over the picture */
export function createPanel(container: HTMLElement, small: boolean, on: Doings) {
  const make = <T extends HTMLElement = HTMLDivElement>(css: string, tag = 'div') => {
    const e = document.createElement(tag) as T;
    e.style.cssText = css;
    return e;
  };
  const dark = 'rgb(6 18 20';
  const text = `font-family:Georgia,serif;color:rgb(255 255 255/.95);text-shadow:0 0 3px ${dark}),0 0 12px ${dark});font-variant-numeric:lining-nums tabular-nums`;
  const veil = make(`position:absolute;inset:0;pointer-events:none;background:radial-gradient(min(50rem,145vw) ${small ? 11.5 : 9.5}rem at 50% max(6.6rem,calc(7.5svh + 2.8rem)),rgb(5 16 34/.62),rgb(5 16 34/.44) 52%,rgb(5 16 34/.12) 82%,transparent)`);
  const foot = make(`position:absolute;inset:auto 0 0 0;height:${small ? 21 : 11}rem;pointer-events:none;background:linear-gradient(to top,${dark}/.90),${dark}/.70) ${small ? 68 : 50}%,transparent);opacity:0;transition:opacity 1.2s`);
  for (const e of [veil, foot]) e.setAttribute('aria-hidden', 'true');
  const card = make(`position:absolute;pointer-events:none;${small ? 'left:1rem;right:1rem;bottom:14rem;text-align:center' : 'left:4.75rem;bottom:1.2rem;max-width:min(27rem,31vw)'};${text};opacity:0;transition:opacity .9s`);
  const main = make(`font-size:${small ? '1rem' : '1.2rem'};line-height:1.35`);
  const number = make(`font-size:${small ? '1rem' : '1.15rem'};line-height:1;padding:1.05rem 0 .3rem;color:rgb(255 222 160/.96);white-space:nowrap;overflow:hidden;${small ? '' : ''}`);
  const side = make(`font-style:italic;font-size:${small ? '.82rem' : '.95rem'};line-height:1.45;color:rgb(255 255 255/.86)`);
  const general = small ? '' : 'Its size as an infinite number. Each cut brings it down, and such numbers cannot go down for ever.';
  side.textContent = general;
  card.append(main, number, side);

  const controls = make(`position:absolute;display:flex;flex-direction:column;${small ? 'left:.4rem;right:.4rem;bottom:4.1rem;align-items:center;gap:.3rem' : 'right:1.5rem;bottom:1rem;align-items:flex-end;gap:.35rem'};${text};font-style:italic;font-size:${small ? '.88rem' : '1rem'};opacity:0;visibility:hidden;transition:opacity 1.2s`);
  controls.setAttribute('role', 'group');
  controls.setAttribute('aria-label', 'The hydra and the fight');
  const row = (name?: string) => {
    const r = make(`display:flex;align-items:center;gap:${small ? '.28rem' : '.4rem'};white-space:nowrap`);
    if (name) { const l = make('margin-right:.15rem', 'span'); l.textContent = name; r.append(l); }
    controls.append(r);
    return r;
  };
  const button = (into: HTMLElement, words: string, press: () => void, label = words) => {
    const b = make<HTMLButtonElement>(`min-height:2.75rem;min-width:2.75rem;padding:0 ${small ? '.62rem' : '.85rem'};border-radius:9rem;border:1px solid rgb(255 255 255/.26);background:${dark}/.66);color:inherit;font:inherit;cursor:pointer;transition:border-color .3s`, 'button');
    b.type = 'button';
    b.textContent = words;
    b.setAttribute('aria-label', label);
    b.addEventListener('click', press);
    for (const type of ['pointerdown', 'pointermove', 'pointerup', 'keydown']) b.addEventListener(type, (event) => event.stopPropagation());
    into.append(b);
    return b;
  };
  const choose = (b: HTMLButtonElement, chosen: boolean) => {
    b.style.borderColor = chosen ? 'rgb(255 176 138/.95)' : 'rgb(255 255 255/.26)';
    b.setAttribute('aria-pressed', String(chosen));
  };
  const first = row(small ? undefined : 'Hydra');
  const kinds = KINDS.map(([id, name]) => ({ id, b: button(first, name, () => on.hydra(id), `${name} hydra`) }));
  const second = row('Copies');
  const copies = [1, 2, 3, 0].map((n) => ({ n, b: button(second, n ? `${n}` : small ? '1, 2, 3…' : 'One more each time', () => on.copies(n), n ? `${n} ${n === 1 ? 'copy' : 'copies'} after each cut` : 'One more copy after each cut') }));
  const more = small ? second : row();
  const third = small ? row() : more;
  const plays = (Object.keys(PLAYS) as Strategy[]).map((s) => ({ s, b: button(third, small && s === 'greedy' ? 'Hardest' : PLAYS[s][0], () => on.play(s), `Fight by itself. ${PLAYS[s][1]}`) }));
  button(third, 'Undo', on.back, 'Take back the last cut');
  const about = button(more, 'About', () => open(!shown));

  let shown = false;
  const box = make(`position:absolute;${small ? 'left:1rem;right:1rem;top:9.5rem' : 'left:50%;top:28%;width:min(36rem,80vw);transform:translateX(-50%)'};padding:1.1rem 1.35rem;border-radius:1.1rem;border:1px solid rgb(255 255 255/.18);background:${dark}/.90);${text};font-size:${small ? '.95rem' : '1.08rem'};line-height:1.45;opacity:0;visibility:hidden;transition:opacity .4s;cursor:pointer;z-index:2`);
  box.setAttribute('role', 'note');
  for (const words of ABOUT) { const p = make('margin:0 0 .7rem', 'p'); p.textContent = words; box.append(p); }
  (box.lastElementChild as HTMLElement).style.margin = '0';
  for (const type of ['pointerdown', 'pointermove', 'pointerup']) box.addEventListener(type, (event) => event.stopPropagation());
  const open = (to: boolean) => {
    shown = to;
    box.style.opacity = to ? '1' : '0';
    box.style.visibility = to ? 'visible' : 'hidden';
    choose(about, to);
    about.setAttribute('aria-expanded', String(to));
  };
  box.addEventListener('click', () => open(false));
  choose(about, false);

  /** Cantor’s form, with exponents inside exponents */
  const write = (parts: readonly OrdinalPart[], into: HTMLElement, most: number) => {
    if (!parts.length) { into.append('0'); return; }
    parts.slice(0, most).forEach((p, i) => {
      if (i) into.append(' + ');
      if (!p.power) { into.append(`${p.times}`); return; }
      into.append('ω');
      if (p.power.length !== 1 || p.power[0].power || p.power[0].times !== 1) {
        const up = make('font-size:.74em;line-height:0;vertical-align:.52em;position:static', 'sup');
        write(p.power, up, Math.max(3, most - 1));
        into.append(up);
      }
      if (p.times > 1) into.append(`·${p.times}`);
    });
    if (parts.length > most) into.append(' + …');
  };

  container.append(veil, foot, card, controls, box);
  let told = '';
  return {
    get open() { return shown; },
    about: open,
    /** The figures alone, while the opening runs */
    figures(seen: boolean) { card.style.opacity = foot.style.opacity = seen ? '1' : '0'; },
    show() { for (const e of [card, foot, controls]) e.style.opacity = '1'; controls.style.visibility = 'visible'; },
    set(hydra: string, n: number, play: Strategy | null) {
      for (const k of kinds) choose(k.b, k.id === hydra);
      for (const c of copies) choose(c.b, c.n === n);
      for (const p of plays) choose(p.b, p.s === play);
    },
    count(words: string) { if (main.textContent !== words) main.textContent = words; },
    size(parts: readonly OrdinalPart[]) {
      const key = JSON.stringify(parts.slice(0, 4));
      if (key === told) return;
      told = key;
      number.replaceChildren();
      write(parts, number, 2);
    },
    /** What the last cut did to one of the powers, or nothing */
    change(was: readonly OrdinalPart[] | null, now: readonly OrdinalPart[]) {
      side.replaceChildren(general);
      if (!was) return;
      side.replaceChildren('In it, ');
      write(was, side, 6);
      side.append(now.length ? ' became ' : ' is gone');
      if (now.length) write(now, side, 6);
      side.append('.');
    },
    dispose() { for (const e of [veil, foot, card, controls, box]) e.remove(); },
  };
}
