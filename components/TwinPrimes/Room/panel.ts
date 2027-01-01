import type { Gap } from '@/lib/twin-primes/screens';

interface Asks {
  screen(k: number): void;
  gap(g: Gap): void;
  next(): void;
  go(n: number): void;
}

const INK = '16 10 20';
const TEXT = `font-family:Georgia,serif;font-variant-numeric:lining-nums tabular-nums;color:rgb(255 248 236/.95);text-shadow:0 0 3px rgb(${INK}),0 0 12px rgb(${INK})`;

/** The pair in view and the controls at the foot of the picture, and the shade behind all the words */
export function createPanel(container: HTMLElement, tall: boolean, screens: readonly number[], asks: Asks) {
  const make = <T extends HTMLElement = HTMLElement>(css: string, tag = 'div') => {
    const e = document.createElement(tag) as T;
    e.style.cssText = css;
    return e;
  };
  const head = make(`position:absolute;inset:0;pointer-events:none;background:radial-gradient(min(33rem,120vw) ${tall ? 13 : 10.5}rem at 50% max(7rem,calc(7.5svh + 3rem)),rgb(${INK}/.74),rgb(${INK}/.56) 55%,rgb(${INK}/.18) 82%,transparent)`);
  const foot = make(`position:absolute;inset:0;pointer-events:none;background:${tall
    ? `linear-gradient(to top,rgb(${INK}/.94) 12rem,rgb(${INK}/.78) 17rem,rgb(${INK}/.3) 20.5rem,transparent 23.5rem)`
    : `linear-gradient(to top,rgb(${INK}/.90) 3rem,rgb(${INK}/.70) 6.8rem,rgb(${INK}/.24) 9.4rem,transparent 12rem)`};opacity:.4;transition:opacity 1.2s`);
  const figures = make(`position:absolute;pointer-events:none;${tall ? 'left:1rem;right:1rem;bottom:14.6rem;text-align:center' : 'left:4.75rem;bottom:1.3rem;max-width:min(25rem,32vw)'};${TEXT};opacity:0;transition:opacity .8s`);
  const main = make('font-size:1.35rem;line-height:1.35');
  const side = make('font-style:italic;font-size:.98rem;line-height:1.4;color:rgb(255 248 236/.8)');
  figures.append(main, side);
  for (const e of [head, foot, figures]) e.setAttribute('aria-hidden', 'true');

  const row = make(`position:absolute;display:flex;flex-direction:column;gap:.55rem;${tall ? 'left:.5rem;right:.5rem;bottom:4.3rem;align-items:center' : 'right:1.5rem;bottom:1.1rem;align-items:end'};${TEXT};font-style:italic;font-size:1rem;opacity:0;visibility:hidden;transition:opacity 1s`);
  for (const type of ['pointerdown', 'pointermove', 'pointerup', 'keydown']) row.addEventListener(type, (e) => e.stopPropagation());
  const press = (b: HTMLElement, on: boolean) => {
    b.setAttribute('aria-pressed', String(on));
    b.style.borderColor = on ? 'rgb(255 206 128/.95)' : 'rgb(255 255 255/.24)';
    b.style.color = on ? 'rgb(255 224 168)' : 'rgb(255 248 236/.66)';
  };
  const shape = `min-height:2.75rem;border-radius:9rem;border:1px solid rgb(255 255 255/.24);background:rgb(${INK}/.64);font:inherit;color:inherit`;
  const button = (words: string, name: string, act: () => void, wide = false) => {
    const b = make<HTMLButtonElement>(`${shape};${wide ? 'padding:0 1rem' : 'min-width:2.75rem;padding:0 .3rem'};cursor:pointer;white-space:nowrap;transition:border-color .3s,color .3s`, 'button');
    b.type = 'button';
    b.textContent = words;
    if (name) b.setAttribute('aria-label', name);
    b.addEventListener('click', act);
    return b;
  };
  const group = (name: string, words: string) => {
    const g = make(`display:flex;align-items:center;gap:${tall ? '.28rem' : '.4rem'}`);
    g.setAttribute('role', 'group');
    g.setAttribute('aria-label', name);
    if (words) { const s = make('margin-right:.3rem', 'span'); s.textContent = words; g.append(s); }
    return g;
  };
  const shutters = group('Screens in place', tall ? '' : 'Screens');
  const slides = screens.map((p, k) => button(p ? String(p) : '17+', p ? `The screen for ${p}` : 'The finer screens, from 17 on', () => asks.screen(k)));
  shutters.append(...slides);
  const gaps = group('How far apart the pairs are', 'Apart');
  const choices = ([2, 4, 6] as const).map((g) => ({ g, b: button(String(g), `Pairs ${g} apart`, () => asks.gap(g)) }));
  gaps.append(...choices.map(({ b }) => b));
  const form = make<HTMLFormElement>('display:flex;margin:0', 'form');
  const box = make<HTMLInputElement>(`${shape};width:${tall ? '8.6rem' : '9.5rem'};padding:0 1rem;user-select:text`, 'input');
  // 16px, so that a phone does not zoom in on it
  box.style.fontSize = '1rem';
  box.inputMode = 'numeric';
  box.autocomplete = 'off';
  box.placeholder = 'Go to number';
  box.enterKeyHint = 'go';
  box.setAttribute('aria-label', 'Go to a number, up to five million');
  form.append(box);
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const n = Number(box.value.replace(/[^\d]/g, ''));
    box.value = '';
    box.blur();
    if (n) asks.go(n);
  });
  const next = button('Next pair', '', asks.next, true);
  if (tall) {
    const last = make('display:flex;gap:.5rem');
    last.append(next, form);
    row.append(shutters, gaps, last);
  } else {
    const last = make('display:flex;gap:.9rem;align-items:center');
    last.append(gaps, form, next);
    row.append(shutters, last);
  }
  container.append(head, foot, figures, row);

  const set = (e: HTMLElement, text: string) => { if (e.textContent !== text) e.textContent = text; };
  return {
    showFigures() { figures.style.opacity = '1'; },
    showControls() { foot.style.opacity = '1'; row.style.opacity = '1'; row.style.visibility = 'visible'; },
    read([first, second]: [string, string]) { set(main, first); set(side, second); },
    screens(on: readonly boolean[]) { slides.forEach((b, k) => press(b, on[k])); },
    gap(g: Gap) { for (const c of choices) press(c.b, c.g === g); },
    dispose() { for (const e of [head, foot, figures, row]) e.remove(); },
  };
}
