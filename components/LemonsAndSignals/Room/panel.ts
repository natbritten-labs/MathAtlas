import { ALL_ALIKE, ALL_SORTED } from '@/lib/lemons-and-signals/flock';

/** The words, figures and controls that lie over the picture */
export interface Controls {
  cost(to: number): void;
  fold(): void;
  flock(): void;
}

export const COST = { least: 0.1, most: 2, step: 0.05 };

export function createPanel(container: HTMLElement, small: boolean, on: Controls) {
  const make = <T extends HTMLElement = HTMLDivElement>(css: string, tag = 'div') => {
    const e = document.createElement(tag) as T;
    e.style.cssText = css;
    return e;
  };
  const text = 'font-family:Georgia,serif;color:rgb(255 255 255/.90);text-shadow:0 0 3px rgb(2 8 6),0 0 12px rgb(2 8 6);font-variant-numeric:lining-nums tabular-nums';
  // Shade behind the title and behind the controls
  const shade = make(`position:absolute;inset:0;pointer-events:none;background:radial-gradient(min(50rem,130vw) ${small ? 12 : 11}rem at 50% max(6.4rem,calc(7.5svh + 2.4rem)),rgb(1 7 6/.80),rgb(1 7 6/.62) 55%,rgb(1 7 6/.20) 82%,transparent)`);
  const foot = make(`position:absolute;inset:auto 0 0 0;height:${small ? 15 : 9}rem;pointer-events:none;background:linear-gradient(to top,rgb(1 6 5/.88),rgb(1 6 5/.55) 55%,transparent);opacity:0;transition:opacity 1s`);
  for (const e of [shade, foot]) e.setAttribute('aria-hidden', 'true');

  const card = make(`position:absolute;pointer-events:none;${small ? 'left:0;right:0;bottom:12.2rem;text-align:center' : 'left:4.75rem;bottom:1.3rem'};${text};opacity:0;transition:opacity 1s`);
  const main = make(`font-size:${small ? '1rem' : '1.2rem'};line-height:1.35`);
  const side = make(`font-style:italic;font-size:${small ? '.84rem' : '.98rem'};line-height:1.4;color:rgb(255 255 255/.74)`);
  card.append(main, side);

  const row = make(`position:absolute;display:flex;${small ? 'left:1rem;right:1rem;bottom:4.4rem;flex-direction:column;align-items:center;gap:.7rem' : 'right:1.5rem;bottom:1.2rem;align-items:center;gap:1.4rem'};${text};font-style:italic;font-size:${small ? '.92rem' : '1rem'};opacity:0;visibility:hidden;transition:opacity 1s`);
  row.setAttribute('role', 'group');
  row.setAttribute('aria-label', 'The birds');
  const guard = (e: HTMLElement) => { for (const type of ['pointerdown', 'pointermove', 'pointerup', 'keydown']) e.addEventListener(type, (event) => event.stopPropagation()); };

  // The slider, with the two places on it where the trains stop telling the birds apart
  const wide = small ? '15rem' : '13rem';
  const slide = make(`position:relative;width:${wide};height:3.4rem;transition:opacity .6s;opacity:0;visibility:hidden`);
  const label = make<HTMLLabelElement>('display:block;white-space:nowrap;text-align:center;line-height:1.1rem', 'label');
  const input = make<HTMLInputElement>('display:block;width:100%;height:1.35rem;margin:0;accent-color:rgb(72 208 190);cursor:pointer;touch-action:pan-y', 'input');
  input.type = 'range';
  [input.min, input.max, input.step] = [`${COST.least}`, `${COST.most}`, `${COST.step}`];
  input.setAttribute('aria-label', 'What a full train costs the weakest bird');
  input.addEventListener('input', () => on.cost(+input.value));
  guard(input);
  label.append(input);
  slide.append(label);
  const words = document.createTextNode('');
  label.prepend(words);
  for (const [at, name] of [[ALL_ALIKE, 'all alike'], [ALL_SORTED, 'all told apart']] as const) {
    const part = (at - COST.least) / (COST.most - COST.least);
    // A range’s thumb stops half its width short of each end
    const mark = make(`position:absolute;top:2.3rem;left:calc(${(part * 100).toFixed(2)}% + ${((0.5 - part) * 16).toFixed(1)}px);transform:translateX(-50%);text-align:center;font-size:.78rem;line-height:.85rem;color:rgb(255 226 160/.95);white-space:nowrap;pointer-events:none`);
    mark.innerHTML = `<span style="display:block;width:1px;height:.42rem;margin:0 auto .1rem;background:currentColor"></span>${name}`;
    mark.setAttribute('aria-hidden', 'true');
    slide.append(mark);
  }

  const buttons = make('display:flex;gap:.6rem');
  const button = (press: () => void) => {
    const b = make<HTMLButtonElement>('min-height:2.75rem;padding:0 1.05rem;border-radius:9rem;border:1px solid rgb(255 255 255/.24);background:rgb(1 8 7/.66);color:inherit;font:inherit;cursor:pointer;white-space:nowrap', 'button');
    b.type = 'button';
    b.addEventListener('click', press);
    guard(b);
    buttons.append(b);
    return b;
  };
  const fold = button(on.fold);
  const flock = button(on.flock);
  row.append(slide, buttons);
  container.append(shade, foot, card, row);

  const tags = Array.from({ length: 7 }, () => {
    const e = make(`position:absolute;left:0;top:0;pointer-events:none;${text};font-size:${small ? '.82rem' : '1rem'};white-space:nowrap;line-height:1.15;text-align:center;opacity:0`);
    e.setAttribute('aria-hidden', 'true');
    container.append(e);
    return e;
  });
  const write = (e: HTMLElement, s: string) => { if (e.textContent !== s) e.textContent = s; };
  return {
    show() { for (const e of [row, card, foot]) e.style.opacity = '1'; row.style.visibility = 'visible'; },
    foot() { foot.style.opacity = '1'; card.style.opacity = '1'; },
    set(many: boolean, folded: boolean, cost: number) {
      slide.style.opacity = many ? '1' : '0';
      slide.style.visibility = many ? 'visible' : 'hidden';
      if (small) slide.style.display = many ? 'block' : 'none';
      card.style.bottom = small ? (many ? '12.2rem' : '8rem') : '1.3rem';
      fold.style.display = many ? 'none' : '';
      write(fold, folded ? 'Open the train' : 'Fold the train');
      write(flock, many ? 'One bird' : 'Seven birds');
      input.value = `${cost}`;
      input.setAttribute('aria-valuetext', cost.toFixed(2));
      words.data = `Cost of a full train ${cost.toFixed(2)}`;
    },
    read(first: string, second: string) { write(main, first); write(side, second); },
    tag(i: number, s: string, x: number, y: number, seen: number, lit: boolean) {
      const e = tags[i];
      e.style.opacity = seen.toFixed(3);
      if (seen < 0.01) return;
      write(e, s);
      e.style.color = lit ? 'rgb(255 226 160)' : 'rgb(255 255 255/.80)';
      e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,0)`;
    },
    dispose() { for (const e of [shade, foot, card, row, ...tags]) e.remove(); },
  };
}
