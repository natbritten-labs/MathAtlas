import type { Spot } from '@/lib/hodge/grain';
import { ABOUT, loopNames } from './words';

const INK = '8 7 9', PALE = '255 246 236', ACCENT = '240 176 118';
interface Doings { body(holes: number): void; spot(kind: Spot): void; smooth(): void; turn(): void; amount(loop: number, to: number): void; listen(open: boolean): void }

/** The energy and the controls over the picture */
export function createPanel(container: HTMLElement, tall: boolean, on: Doings) {
  const make = <T extends HTMLElement = HTMLDivElement>(css: string, tag = 'div') => {
    const e = document.createElement(tag) as T;
    e.style.cssText = css;
    return e;
  };
  const guard = (e: HTMLElement) => { for (const type of ['pointerdown', 'pointermove', 'pointerup', 'keydown', 'wheel']) e.addEventListener(type, (event) => event.stopPropagation()); };
  const text = `font-family:Georgia,serif;font-variant-numeric:lining-nums tabular-nums;color:rgb(${PALE}/.96);text-shadow:0 0 3px rgb(${INK}),0 0 11px rgb(${INK})`;
  const veil = make(`position:absolute;inset:0;pointer-events:none;background:radial-gradient(min(50rem,160vw) ${tall ? 14 : 11.5}rem at 50% max(6rem,calc(7.5svh + 2.3rem)),rgb(${INK}/.78),rgb(${INK}/.5) 55%,transparent);transition:opacity 2s`);
  const foot = make(`position:absolute;inset:auto 0 0 0;height:${tall ? 18 : 10}rem;pointer-events:none;background:linear-gradient(to top,rgb(${INK}/.94),rgb(${INK}/${tall ? '.75) 62%' : '.5) 52%'},transparent);opacity:.35;transition:opacity 1.5s`);
  for (const e of [veil, foot]) e.setAttribute('aria-hidden', 'true');

  const record = make(`position:absolute;pointer-events:none;${tall ? 'left:.8rem;right:.8rem;bottom:13.6rem;text-align:center' : 'left:4.75rem;bottom:1.3rem;max-width:30vw'};${text};opacity:0;transition:opacity 1s;line-height:1.36`);
  const main = make(`font-size:${tall ? 1.1 : 1.25}rem`), side = make(`font-style:italic;font-size:${tall ? .92 : 1}rem;color:rgb(${PALE}/.82);white-space:pre-line;transition:opacity .5s`);
  record.append(main, side);

  const rows = make(`position:absolute;display:flex;flex-direction:column;gap:${tall ? .3 : .4}rem;${tall ? 'left:.3rem;right:.3rem;bottom:4rem;align-items:center' : 'right:1.4rem;bottom:1rem;align-items:flex-end'};${text};font-style:italic;font-size:${tall ? .95 : 1}rem;opacity:0;visibility:hidden;transition:opacity 1.2s`);
  const button = (words: string, press: () => void) => {
    const b = make<HTMLButtonElement>(`min-height:2.75rem;padding:0 ${tall ? .72 : .95}rem;border-radius:9rem;border:1px solid rgb(${PALE}/.24);background:rgb(${INK}/.72);color:inherit;font:inherit;white-space:nowrap;cursor:pointer;touch-action:manipulation;transition:border-color .3s`, 'button');
    b.type = 'button';
    b.textContent = words;
    b.addEventListener('click', press);
    return b;
  };
  const group = (name: string, all: HTMLElement[]) => {
    const g = make(`display:flex;align-items:center;justify-content:center;gap:${tall ? .28 : .4}rem`);
    g.setAttribute('role', 'group');
    g.setAttribute('aria-label', name);
    g.append(...all);
    rows.append(g);
  };
  const edge = (b: HTMLElement, chosen: boolean) => { b.style.borderColor = chosen ? `rgb(${ACCENT}/.9)` : `rgb(${PALE}/.24)`; };
  const press = (b: HTMLElement, chosen: boolean) => { b.setAttribute('aria-pressed', String(chosen)); edge(b, chosen); };

  const bodies = ['Ball', 'One hole', 'Two holes', 'Three'].map((words, holes) => button(words, () => on.body(holes)));
  const kinds: Spot[] = ['whorl', 'spring', 'drain'];
  const spots = kinds.map((kind) => button(kind[0].toUpperCase() + kind.slice(1), () => on.spot(kind)));
  const amounts = button('Amounts', () => (sheet.hidden ? show(sheet, amounts) : hide(sheet, amounts)));
  const ask = button('About', () => (card.hidden ? show(card, ask) : hide(card, ask)));
  for (const b of [amounts, ask]) b.setAttribute('aria-expanded', 'false');
  group('The body', bodies);
  group('The brush', [...spots, button('Smooth', on.smooth)]);
  group('The flow', [amounts, button(tall ? 'Right angle' : 'Turn by a right angle', on.turn), ask]);
  guard(rows);

  // The sliders and the card open over the buttons, one at a time
  const over = (css: string, name: string) => {
    const e = make(`position:absolute;z-index:3;overflow:auto;border-radius:1rem;background:rgb(${INK}/.96);border:1px solid rgb(${PALE}/.16);color:rgb(${PALE}/.92);font-family:Georgia,serif;font-variant-numeric:lining-nums tabular-nums;touch-action:pan-y;cursor:auto;${css}`);
    e.hidden = true;
    e.tabIndex = -1;
    e.setAttribute('role', 'dialog');
    e.setAttribute('aria-label', name);
    guard(e);
    return e;
  };
  const sheet = over(`${tall ? 'left:.7rem;right:.7rem;bottom:13.4rem' : 'right:1.4rem;bottom:10.9rem;width:23rem'};padding:.7rem 1.1rem;font-style:italic;font-size:1rem`, 'How much runs round and through each hole');
  const card = over(`${tall ? 'left:.7rem;right:.7rem;top:5rem;bottom:4.2rem' : 'right:1.4rem;bottom:10.9rem;width:30rem;max-height:calc(100% - 22.5rem)'};padding:1rem 1.3rem 1.2rem;font-size:.97rem;line-height:1.46`, 'About this picture');
  for (const [name, words] of ABOUT) {
    const h = make(`font-style:italic;color:rgb(${ACCENT});margin-top:.55rem`, 'h2'), p = make('margin:0', 'p');
    h.textContent = name;
    p.textContent = words;
    card.append(h, p);
  }
  const shut = button('Close', () => hide(card, ask));
  shut.style.marginTop = '.9rem';
  card.append(shut);
  const show = (e: HTMLElement, by: HTMLElement) => {
    if (!sheet.hidden) hide(sheet, amounts);
    if (!card.hidden) hide(card, ask);
    e.hidden = false;
    e.scrollTop = 0;
    by.setAttribute('aria-expanded', 'true');
    e.focus({ preventScroll: true });
    if (e === sheet) on.listen(true);
  };
  const hide = (e: HTMLElement, by: HTMLElement) => {
    e.hidden = true;
    by.setAttribute('aria-expanded', 'false');
    by.focus({ preventScroll: true });
    if (e === sheet) on.listen(false);
  };
  const escape = (e: KeyboardEvent) => {
    if (e.key !== 'Escape') return;
    if (!card.hidden) hide(card, ask);
    if (!sheet.hidden) hide(sheet, amounts);
  };
  // Caught on the way down, since the card keeps its own key presses to itself
  document.addEventListener('keydown', escape, true);

  let sliders: { input: HTMLInputElement; value: HTMLElement }[] = [];
  container.append(veil, foot, record, rows, sheet, card);
  const put = (e: HTMLElement, words: string) => { if (e.textContent !== words) e.textContent = words; };
  const figure = (x: number) => `${x < -0.005 ? '−' : ''}${Math.abs(x).toFixed(2)}`;
  let given = false;
  return {
    record([first, second]: [string, string], sure: boolean) { put(main, first); put(side, second); side.style.opacity = sure ? '1' : '.8'; record.style.opacity = first ? '1' : '0'; if (!given) foot.style.opacity = first ? (tall ? '1' : '.75') : '.35'; },
    controls() { given = true; rows.style.opacity = '1'; rows.style.visibility = 'visible'; foot.style.opacity = '1'; },
    chosen(holes: number, kind: Spot) {
      bodies.forEach((b, i) => press(b, i === holes));
      spots.forEach((b, i) => press(b, kinds[i] === kind));
    },
    /** One slider for each loop of the body */
    loops(holes: number) {
      const names = loopNames(holes);
      sheet.replaceChildren();
      if (!names.length) sheet.textContent = 'A ball has no holes, so there is nothing to choose.';
      sliders = names.map((name, loop) => {
        const row = make<HTMLLabelElement>('display:grid;grid-template-columns:10.6rem 1fr 3rem;align-items:center;gap:.5rem', 'label'), words = make('', 'span'), value = make('text-align:right;font-style:normal', 'span');
        const input = make<HTMLInputElement>(`width:100%;min-width:0;height:2.5rem;margin:0;accent-color:rgb(${ACCENT});cursor:pointer;touch-action:pan-y`, 'input');
        words.textContent = name;
        input.type = 'range';
        [input.min, input.max, input.step] = ['-1.5', '1.5', '0.05'];
        input.addEventListener('input', () => on.amount(loop, +input.value));
        row.append(words, input, value);
        sheet.append(row);
        return { input, value };
      });
    },
    amounts(list: readonly number[]) {
      if (sheet.hidden) return;
      sliders.forEach(({ input, value }, i) => { if (document.activeElement !== input || Math.abs(+input.value - list[i]) > 0.03) input.value = String(list[i]); put(value, figure(list[i])); });
    },
    dispose() {
      document.removeEventListener('keydown', escape, true);
      for (const e of [veil, foot, record, rows, sheet, card]) e.remove();
    },
  };
}
