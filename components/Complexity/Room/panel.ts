import { MOST_BLIND } from '@/lib/complexity/storm';

interface Doings { blind(yes: boolean): void; slow(): void; check(): void; again(): void; questions(n: number): void; rules(index: number): void }

/** Rules for each question that the slider offers. 4.27 is where large random puzzles turn. */
export const RATES = [1, 2, 3, 3.5, 4, 4.27, 4.6, 5, 6, 7, 8];
export const QUESTIONS = [3, 60] as const;

/** The words, buttons and sliders that lie over the picture */
export function createPanel(container: HTMLElement, small: boolean, on: Doings) {
  const make = <T extends HTMLElement = HTMLDivElement>(css: string, tag = 'div') => {
    const e = document.createElement(tag) as T;
    e.style.cssText = css;
    return e;
  };
  const dark = 'rgb(5 7 16';
  const text = `font-family:Georgia,serif;color:rgb(255 255 255/.94);text-shadow:0 0 3px ${dark}),0 0 12px ${dark});font-variant-numeric:lining-nums tabular-nums`;
  const veil = make(`position:absolute;inset:0;pointer-events:none;background:radial-gradient(min(46rem,135vw) ${small ? 9 : 7.5}rem at 50% max(7rem,calc(7.5svh + 3rem)),${dark}/.62),${dark}/.42) 52%,${dark}/.12) 82%,transparent)`);
  const foot = make(`position:absolute;inset:auto 0 0 0;height:${small ? 24 : 11}rem;pointer-events:none;background:linear-gradient(to top,${dark}/.92),${dark}/.74) ${small ? 72 : 55}%,transparent);opacity:0;transition:opacity 1.2s`);
  for (const e of [veil, foot]) e.setAttribute('aria-hidden', 'true');
  const card = make(`position:absolute;pointer-events:none;${small ? 'left:1rem;right:1rem;bottom:15.6rem;text-align:center' : 'left:4.75rem;bottom:1.25rem;width:min(25rem,33vw)'};${text};opacity:0;transition:opacity .9s`);
  const main = make(`font-size:${small ? '1rem' : '1.15rem'};line-height:1.35`);
  const side = make(`font-style:italic;font-size:${small ? '.92rem' : '1rem'};line-height:1.35;color:rgb(255 255 255/.82);min-height:1.35em;text-wrap:balance`);
  card.append(main, side);

  const controls = make(`position:absolute;display:flex;flex-direction:column;${small ? 'left:.6rem;right:.6rem;bottom:4.1rem;align-items:center;gap:.35rem' : 'right:1.5rem;bottom:1rem;align-items:flex-end;gap:.45rem'};${text};font-style:italic;font-size:${small ? '.95rem' : '1rem'};opacity:0;visibility:hidden;transition:opacity 1.2s`);
  controls.setAttribute('role', 'group');
  controls.setAttribute('aria-label', 'The search');
  const guard = (e: HTMLElement) => { for (const type of ['pointerdown', 'pointermove', 'pointerup', 'keydown']) e.addEventListener(type, (event) => event.stopPropagation()); };
  const row = (gap: string, ...parts: HTMLElement[]) => {
    const r = make(`display:flex;align-items:center;gap:${gap};white-space:nowrap`);
    r.append(...parts);
    return r;
  };
  const button = (words: string, press: () => void) => {
    const b = make<HTMLButtonElement>(`min-height:2.75rem;padding:0 ${small ? '.85rem' : '1.05rem'};border-radius:9rem;border:1px solid rgb(255 255 255/.26);background:${dark}/.66);color:inherit;font:inherit;cursor:pointer;transition:border-color .3s,opacity .3s`, 'button');
    b.type = 'button';
    b.textContent = words;
    b.addEventListener('click', press);
    guard(b);
    return b;
  };
  const choose = (b: HTMLButtonElement, yes: boolean) => {
    b.style.borderColor = yes ? 'rgb(240 171 252)' : 'rgb(255 255 255/.26)';
    b.setAttribute('aria-pressed', String(yes));
  };
  const slider = (name: string, low: number, high: number, go: (value: number) => void) => {
    const label = make<HTMLLabelElement>(`display:flex;align-items:center;gap:.7rem;height:${small ? 2.2 : 2.1}rem`, 'label');
    const words = make(`white-space:nowrap;min-width:${small ? 11.2 : 11.6}rem;text-align:right`, 'span');
    const input = make<HTMLInputElement>(`width:${small ? 9 : 11}rem;height:100%;margin:0;accent-color:rgb(232 121 249);cursor:pointer;touch-action:pan-y`, 'input');
    input.type = 'range';
    [input.min, input.max, input.step] = [`${low}`, `${high}`, '1'];
    input.setAttribute('aria-label', name);
    input.addEventListener('input', () => go(+input.value));
    guard(input);
    label.append(words, input);
    return { label, words, input };
  };
  const questions = slider('Questions', ...QUESTIONS, on.questions);
  const rules = slider('Rules for each question', 0, RATES.length - 1, on.rules);
  const [blind, smart] = [button('Blind', () => on.blind(true)), button('Smart', () => on.blind(false))];
  const slow = button('Slow', on.slow);
  const check = button('Check the answer', on.check);
  const again = button('Search again', on.again);
  if (small) controls.append(questions.label, rules.label, row('.35rem', blind, smart, slow), row('.35rem', check, again));
  else controls.append(questions.label, rules.label, row('.45rem', blind, smart, slow, check, again));
  container.append(veil, foot, card, controls);

  const marks = Array.from({ length: 9 }, () => {
    const m = make(`position:absolute;left:0;top:0;pointer-events:none;${text};font-style:italic;font-size:${small ? '.95rem' : '1.05rem'};line-height:1;white-space:nowrap;opacity:0`, 'span');
    m.setAttribute('aria-hidden', 'true');
    container.append(m);
    return m;
  });

  return {
    /** The numbers can be shown before the buttons */
    tell() { foot.style.opacity = card.style.opacity = '1'; },
    show() { this.tell(); controls.style.opacity = '1'; controls.style.visibility = 'visible'; },
    read(first: string, second: string) {
      if (main.textContent !== first) main.textContent = first;
      if (side.textContent !== second) side.textContent = second;
    },
    set(n: number, rate: number, isBlind: boolean, isSlow: boolean, answered: boolean) {
      questions.input.max = `${isBlind ? MOST_BLIND : QUESTIONS[1]}`;
      questions.input.value = `${n}`;
      questions.words.textContent = `${n} questions`;
      rules.input.value = `${rate}`;
      rules.words.textContent = `${RATES[rate]} rules per question`;
      rules.input.setAttribute('aria-valuetext', `${RATES[rate]}`);
      choose(blind, isBlind);
      choose(smart, !isBlind);
      choose(slow, isSlow);
      check.style.opacity = answered ? '1' : '.45';
    },
    /** Write a word beside a place in the picture */
    mark(i: number, words: string, x: number, y: number, seen: number, left = false) {
      const m = marks[i];
      m.style.opacity = seen.toFixed(2);
      if (seen < 0.01) return;
      if (m.textContent !== words) m.textContent = words;
      m.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(${left ? 'calc(-100% - .7rem)' : '.7rem'},45%)`;
    },
    marks: marks.length,
    dispose() { for (const e of [veil, foot, card, controls, ...marks]) e.remove(); },
  };
}
