import type { RuleId } from '@/lib/fast-multiplication/bursts';

export type View = 'both' | RuleId;
interface Doings { view(v: View): void; depth(n: number): void; gather(): void; additions(): void }
export interface Mark { text: string; x: number; y: number; seen: number; tint?: string }

/** The words, figures, buttons and the slider that lie over the picture */
export function createPanel(container: HTMLElement, small: boolean, on: Doings) {
  const make = <T extends HTMLElement = HTMLDivElement>(css: string, tag = 'div') => {
    const e = document.createElement(tag) as T;
    e.style.cssText = css;
    return e;
  };
  const dark = 'rgb(3 6 14';
  const text = `font-family:Georgia,serif;color:rgb(255 255 255/.94);text-shadow:0 0 3px ${dark}),0 0 12px ${dark});font-variant-numeric:lining-nums tabular-nums`;
  const veil = make(`position:absolute;inset:0;pointer-events:none;background:radial-gradient(min(46rem,135vw) ${small ? 9 : 7}rem at 50% max(7rem,calc(7.5svh + 3rem)),${dark}/.55),${dark}/.36) 52%,${dark}/.10) 82%,transparent)`);
  const foot = make(`position:absolute;inset:auto 0 0 0;height:${small ? 21 : 10.5}rem;pointer-events:none;background:linear-gradient(to top,${dark}/.92),${dark}/.70) ${small ? 66 : 52}%,transparent);opacity:0;transition:opacity 1.2s`);
  for (const e of [veil, foot]) e.setAttribute('aria-hidden', 'true');

  const card = make(`position:absolute;pointer-events:none;${small ? 'left:1rem;right:1rem;bottom:14.3rem;text-align:center' : 'left:4.75rem;bottom:1.35rem;width:min(27rem,35vw)'};isolation:isolate;${text};opacity:0;transition:opacity .9s`);
  const list = make(`font-style:italic;font-size:${small ? '.9rem' : '1rem'};line-height:1.42;color:rgb(255 255 255/.90);white-space:pre-wrap`);
  const main = make(`font-size:${small ? '1rem' : '1.12rem'};line-height:1.4`);
  const side = make(`font-style:italic;font-size:${small ? '.9rem' : '1rem'};line-height:1.4;color:rgb(255 255 255/.82);text-wrap:balance`);
  card.append(list, main, side);
  const plate = make(`position:absolute;inset:-1.1rem -2.2rem;z-index:-1;border-radius:3rem;background:radial-gradient(closest-side,${dark}/.80),${dark}/.62) 62%,transparent)`);
  card.append(plate);

  const controls = make(`position:absolute;display:flex;flex-direction:column;${small ? 'left:.5rem;right:.5rem;bottom:4.1rem;align-items:center;gap:.4rem' : 'right:1.5rem;bottom:1rem;align-items:flex-end;gap:.45rem'};${text};font-style:italic;font-size:${small ? '.93rem' : '1rem'};opacity:0;visibility:hidden;transition:opacity 1.2s`);
  controls.setAttribute('role', 'group');
  controls.setAttribute('aria-label', 'The fireworks');
  const guard = (e: HTMLElement) => { for (const type of ['pointerdown', 'pointermove', 'pointerup', 'keydown']) e.addEventListener(type, (event) => event.stopPropagation()); };
  const button = (words: string, press: () => void, name = words) => {
    const b = make<HTMLButtonElement>(`min-height:2.75rem;padding:0 ${small ? '.72rem' : '1.05rem'};border-radius:9rem;border:1px solid rgb(255 255 255/.26);background:${dark}/.66);color:inherit;font:inherit;white-space:nowrap;cursor:pointer;transition:border-color .3s`, 'button');
    b.type = 'button';
    b.textContent = words;
    b.setAttribute('aria-label', name);
    b.addEventListener('click', press);
    guard(b);
    return b;
  };
  const row = (...parts: HTMLElement[]) => {
    const r = make(`display:flex;align-items:center;gap:${small ? '.32rem' : '.45rem'}`);
    r.append(...parts);
    return r;
  };
  const mark = (b: HTMLButtonElement, yes: boolean) => {
    b.style.borderColor = yes ? 'rgb(255 205 130)' : 'rgb(255 255 255/.26)';
    b.setAttribute('aria-pressed', String(yes));
  };
  const views: [View, HTMLButtonElement][] = [
    ['both', button('Side by side', () => on.view('both'))],
    ['ordinary', button('Eight', () => on.view('ordinary'), 'The ordinary way, with eight')],
    ['strassen', button('Seven', () => on.view('strassen'), 'Strassen’s way, with seven')],
    ['laderman', button('3 × 3 blocks', () => on.view('laderman'), 'Three by three blocks, with 23 instead of 27')],
  ];
  const slider = make<HTMLLabelElement>('display:flex;align-items:center;gap:.7rem;height:2.1rem', 'label');
  const words = make('white-space:nowrap', 'span');
  const input = make<HTMLInputElement>(`width:${small ? 10 : 11}rem;height:100%;margin:0;accent-color:rgb(255 196 112);cursor:pointer;touch-action:pan-y`, 'input');
  input.type = 'range';
  [input.min, input.step] = ['1', '1'];
  input.setAttribute('aria-label', 'Bursts');
  input.addEventListener('input', () => on.depth(+input.value));
  guard(input);
  slider.append(words, input);
  const sums = button('Count additions', on.additions);
  const together = button('Put it together', on.gather);
  if (small) controls.append(slider, row(...views.map(([, b]) => b)), row(together, sums));
  else controls.append(row(slider, together, sums), row(...views.map(([, b]) => b)));

  const figures = [0, 1].map(() => {
    const f = make(`position:absolute;left:0;top:0;pointer-events:none;${text};text-align:center;white-space:nowrap;opacity:0;padding:.35rem 1.1rem;border-radius:3rem;background:radial-gradient(closest-side,${dark}/.55),${dark}/.30) 60%,transparent)`);
    const [name, count] = [make(`font-style:italic;font-size:${small ? '.9rem' : '1rem'};color:rgb(255 255 255/.82)`), make(`font-size:${small ? '1.2rem' : '1.5rem'};line-height:1.15`)];
    f.append(name, count);
    return { f, name, count };
  });
  const marks = Array.from({ length: 23 }, () => {
    const m = make(`position:absolute;left:0;top:0;pointer-events:none;${text};font-style:italic;font-size:${small ? '.95rem' : '1.12rem'};line-height:1;white-space:nowrap;opacity:0`, 'span');
    m.setAttribute('aria-hidden', 'true');
    return m;
  });
  container.append(veil, foot, ...marks, ...figures.map(({ f }) => f), card, controls);
  const write = (e: HTMLElement, s: string) => { if (e.textContent !== s) e.textContent = s; };

  return {
    show() { foot.style.opacity = card.style.opacity = controls.style.opacity = '1'; controls.style.visibility = 'visible'; },
    read(lines: string[], first: string, second: string) { write(list, lines.join('\n')); write(main, first); write(side, second); },
    set(view: View, depth: number, deepest: number, additions: boolean) {
      for (const [v, b] of views) mark(b, v === view);
      mark(sums, additions);
      input.max = `${deepest}`;
      input.value = `${depth}`;
      write(words, `Bursts: ${depth}`);
    },
    figure(i: number, name: string, count: string, x: number, y: number, seen: number) {
      const { f, name: n, count: c } = figures[i];
      f.style.opacity = seen.toFixed(2);
      if (seen < 0.01) return;
      write(n, name);
      write(c, count);
      f.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,0)`;
    },
    mark(shown: Mark[]) {
      marks.forEach((m, i) => {
        const s = shown[i];
        m.style.opacity = s ? s.seen.toFixed(2) : '0';
        if (!s || s.seen < 0.01) return;
        write(m, s.text);
        m.style.color = s.tint ?? '';
        m.style.transform = `translate(${s.x.toFixed(1)}px,${s.y.toFixed(1)}px) translate(-50%,-50%)`;
      });
    },
    dispose() { for (const e of [veil, foot, card, controls, ...marks, ...figures.map(({ f }) => f)]) e.remove(); },
  };
}
