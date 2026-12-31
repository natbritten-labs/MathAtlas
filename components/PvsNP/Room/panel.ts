import { SIZES } from './words';

interface Doings { check(): void; search(): void; fresh(): void; size(n: number): void }

/** The numbers and the buttons at the foot of the picture, and a little dark behind all the words */
export function createPanel(container: HTMLElement, small: boolean, on: Doings) {
  const make = (css: string, tag = 'div') => {
    const e = document.createElement(tag);
    e.style.cssText = css;
    return e;
  };
  const veil = make(`position:absolute;inset:0;pointer-events:none;background:radial-gradient(min(34rem,110vw) 9rem at 50% max(7.4rem,calc(7.5svh + 3.2rem)),rgb(3 6 9/.86),rgb(3 6 9/.66) 50%,rgb(3 6 9/.25) 78%,transparent),linear-gradient(to bottom,rgb(3 6 9/.6),transparent 24svh)`);
  const floor = make(`position:absolute;inset:0;pointer-events:none;background:linear-gradient(to top,rgb(3 6 9/.9),rgb(3 6 9/.66) ${small ? '9rem' : '4rem'},transparent ${small ? '14rem' : '9rem'});opacity:.35;transition:opacity 1.2s`);
  for (const e of [veil, floor]) e.setAttribute('aria-hidden', 'true');
  const foot = make(`position:absolute;left:0;right:0;bottom:${small ? '4.5rem' : '1.55rem'};padding:0 ${small ? '.6rem' : '1.6rem 0 5rem'};display:flex;gap:${small ? '.55rem' : '2rem'};flex-direction:${small ? 'column' : 'row'};align-items:${small ? 'center' : 'flex-end'};justify-content:space-between;pointer-events:none;font:italic 1rem/1.35 Georgia,serif;color:rgb(255 255 255/.88);text-shadow:0 0 3px rgb(3 6 9),0 0 12px rgb(3 6 9);font-variant-numeric:lining-nums tabular-nums;transition:opacity .9s`);
  const readout = make(`min-height:1.35em;${small ? 'text-align:center' : 'white-space:nowrap'}`);
  const row = (name: string) => {
    const r = make('display:flex;justify-content:center;align-items:center;gap:.35rem;white-space:nowrap');
    r.setAttribute('role', 'group');
    r.setAttribute('aria-label', name);
    return r;
  };
  const button = (text: string, go: () => void, narrow = false) => {
    const b = make(`padding:.32rem ${narrow ? '.62rem' : small ? '.7rem' : '.8rem'};border-radius:99px;border:1px solid rgb(255 255 255/.24);background:rgb(3 6 9/.62);color:inherit;font:inherit;cursor:pointer`, 'button') as HTMLButtonElement;
    b.type = 'button';
    b.textContent = text;
    b.addEventListener('click', go);
    return b;
  };
  const SEARCH = small ? 'Let it search' : 'Let the computer search';
  const search = button(SEARCH, on.search);
  const acts = row('The puzzle');
  acts.append(button('Check it', on.check), search, button('New puzzle', on.fresh));
  const sizes = row('Tiles along each side');
  const label = make('opacity:.75;margin-right:.15rem', 'span');
  label.textContent = 'Tiles a side';
  const choices = SIZES.map((n) => button(String(n), () => on.size(n), true));
  sizes.append(label, ...choices);
  // On a wide screen the sizes go under the numbers, clear of the link in the middle
  const left = make(`display:flex;flex-direction:column;align-items:${small ? 'center' : 'flex-start'};gap:.45rem`);
  const controls = make('display:flex;flex-direction:column;align-items:center;gap:.5rem');
  controls.append(acts);
  if (small) controls.append(sizes);
  left.append(readout);
  if (!small) left.append(sizes);
  const hidden = [acts, sizes];
  for (const e of hidden) e.style.cssText += ';pointer-events:auto;transition:opacity 1.2s;opacity:0;visibility:hidden';
  for (const type of ['pointerdown', 'pointermove', 'pointerup', 'keydown']) for (const e of hidden) e.addEventListener(type, (event) => event.stopPropagation());
  foot.append(left, controls);
  container.append(veil, floor, foot);
  return {
    show() { floor.style.opacity = '1'; for (const e of hidden) { e.style.opacity = '1'; e.style.visibility = 'visible'; } },
    tell(text: string) { if (readout.textContent !== text) readout.textContent = text; },
    searching(yes: boolean) { search.textContent = yes ? 'Stop the search' : SEARCH; },
    mark(size: number) {
      choices.forEach((b, i) => {
        const on2 = SIZES[i] === size;
        b.setAttribute('aria-pressed', String(on2));
        b.style.borderColor = on2 ? 'rgb(255 200 120/.95)' : 'rgb(255 255 255/.24)';
      });
    },
    dispose() { veil.remove(); floor.remove(); foot.remove(); },
  };
}
