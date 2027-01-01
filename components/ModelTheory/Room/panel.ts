import { ABOUT, count, QUESTIONS, type Question } from './words';

interface Controls {
  demands(n: number): void;
  go(where: 'c' | 'next' | 'double' | 'square' | 'half'): void;
  between(): void;
  ask(question: Question | null): void;
  zero(): void;
  whole(): void;
}
const INK = '4 7 16';
const GOLD = 'rgb(255 212 160)';
const DIGITS = 6;

/** The words and controls that lie over the picture */
export function createPanel(container: HTMLElement, small: boolean, on: Controls) {
  const make = <T extends HTMLElement = HTMLDivElement>(css: string, tag = 'div') => {
    const e = document.createElement(tag) as T;
    e.style.cssText = css;
    return e;
  };
  const text = `font-family:Georgia,serif;color:rgb(255 255 255/.95);text-shadow:0 0 3px rgb(${INK}),0 0 10px rgb(${INK});font-variant-numeric:lining-nums tabular-nums`;
  const guard = (e: HTMLElement) => { for (const type of ['pointerdown', 'pointermove', 'pointerup', 'keydown', 'wheel']) e.addEventListener(type, (event) => event.stopPropagation()); };
  // Quiet for the words
  const head = make(`position:absolute;inset:0 0 auto 0;height:${small ? '36%' : '30%'};pointer-events:none;background:${small ? '' : 'radial-gradient(ellipse 46% 100% at 50% 0,'}${small ? `linear-gradient(to bottom,rgb(${INK}/.86),rgb(${INK}/.6) 62%,transparent)` : `rgb(${INK}/.86),rgb(${INK}/.66) 55%,transparent)`}`);
  const foot = make(`position:absolute;inset:auto 0 0 0;height:${small ? '17rem' : '9.5rem'};pointer-events:none;background:linear-gradient(to top,rgb(${INK}/.9),rgb(${INK}/.55) 52%,transparent);opacity:0;transition:opacity 1.4s`);
  for (const e of [head, foot]) e.setAttribute('aria-hidden', 'true');

  const reading = make(`position:absolute;pointer-events:none;${small ? 'left:1rem;right:1rem;bottom:13.4rem;text-align:center' : 'left:4.75rem;bottom:1.3rem;width:min(22rem,32vw)'};${text};line-height:1.42;font-size:${small ? 0.95 : 1.02}rem;opacity:0;transition:opacity 1s`);
  const first = make(`font-size:1.25em;color:${GOLD}`);
  const second = make('font-style:italic;color:rgb(255 255 255/.85)');
  reading.append(first, second);

  const rows = make(`position:absolute;display:flex;flex-direction:column;${small ? 'left:.4rem;right:.4rem;bottom:4.1rem;align-items:center;gap:.36rem' : 'right:1.5rem;bottom:1.1rem;align-items:flex-end;gap:.45rem'};${text};font-style:italic;font-size:${small ? '.92rem' : '1rem'};opacity:0;visibility:hidden;transition:opacity 1.2s`);
  const button = (words: string, press: () => void, name = words) => {
    const b = make<HTMLButtonElement>(`min-width:2.6rem;min-height:${small ? 2.5 : 2.6}rem;padding:0 ${small ? 0.78 : 0.95}rem;border-radius:9rem;border:1px solid rgb(255 255 255/.25);background:rgb(${INK}/.72);color:inherit;font:inherit;cursor:pointer;white-space:nowrap`, 'button');
    b.type = 'button';
    b.textContent = words;
    b.setAttribute('aria-label', name);
    b.addEventListener('click', press);
    guard(b);
    return b;
  };
  const row = (name: string, ...parts: HTMLElement[]) => {
    const r = make(`display:flex;align-items:center;justify-content:center;gap:${small ? '.3rem' : '.45rem'}`);
    r.setAttribute('role', 'group');
    r.setAttribute('aria-label', name);
    r.append(...parts);
    return r;
  };
  const slider = make<HTMLLabelElement>('display:flex;align-items:center;gap:.7rem;height:2.1rem;margin-right:.4rem', 'label');
  const words = make(`white-space:nowrap;min-width:${small ? 9 : 11.4}rem;text-align:right`, 'span');
  const input = make<HTMLInputElement>(`width:${small ? 10.5 : 15}rem;height:100%;margin:0;accent-color:rgb(240 160 90);cursor:pointer;touch-action:pan-y`, 'input');
  input.type = 'range';
  [input.min, input.max, input.step, input.value] = ['0', String(DIGITS), '0.02', '1'];
  input.setAttribute('aria-label', 'How many demands');
  input.addEventListener('input', () => on.demands(Math.round(Math.pow(10, +input.value))));
  guard(input);
  slider.append(words, input);
  const ask = button('Ask', () => toggle(asking), 'Ask a statement of both worlds');
  const open = button('About', () => toggle(about));
  rows.append(slider,
    row('Go to', button('c', () => on.go('c')), button('c + 1', () => on.go('next')), button('2c', () => on.go('double')), button('c²', () => on.go('square'), 'c times c'), button('Half of c', () => on.go('half'))),
    row('More', button('Between', on.between, 'A chain between two others'), ask, button(small ? 'To 0' : 'Go back to 0', on.zero, 'Go back to 0'), button(small ? 'All' : 'Whole view', on.whole, 'Whole view'), open));

  const card = (name: string, css: string, opener: HTMLElement) => {
    const c = make(`position:absolute;z-index:3;${css};overflow:auto;padding:1.1rem 1.3rem 1.2rem;border-radius:1rem;background:rgb(${INK}/.95);border:1px solid rgb(255 255 255/.16);font:${small ? '.95rem' : '.98rem'}/1.46 Georgia,serif;color:rgb(255 255 255/.9);touch-action:pan-y;cursor:auto;font-variant-numeric:lining-nums`);
    c.hidden = true;
    c.tabIndex = -1;
    c.setAttribute('role', 'dialog');
    c.setAttribute('aria-label', name);
    opener.setAttribute('aria-expanded', 'false');
    guard(c);
    return c;
  };
  const about = card('About this picture', small ? 'left:.7rem;right:.7rem;top:5rem;bottom:4.4rem' : 'right:1.5rem;bottom:10.6rem;width:29rem;max-height:calc(100% - 12rem)', open);
  for (const [name, said] of ABOUT) {
    const h = make(`font-style:italic;color:${GOLD};margin-top:.55rem`, 'h2');
    const p = make('margin:0', 'p');
    h.textContent = name;
    p.textContent = said;
    about.append(h, p);
  }
  const shut = button('Close', () => toggle(about));
  shut.style.marginTop = '.9rem';
  about.append(shut);

  // A handful of statements, and what each of them says in both worlds
  const asking = card('Statements about both worlds', small ? 'left:.6rem;right:.6rem;bottom:4.1rem;padding:.8rem .9rem' : 'right:1.5rem;bottom:10.6rem;width:25rem', ask);
  const answer = make(`margin-top:.7rem;min-height:${small ? 3.2 : 7.4}rem`);
  answer.setAttribute('aria-live', 'polite');
  const choices = QUESTIONS.map((q) => {
    const b = make<HTMLButtonElement>(`display:block;width:100%;text-align:left;min-height:2.1rem;padding:.25rem .7rem;border-radius:.6rem;border:0;background:transparent;color:inherit;font:inherit;font-style:italic;cursor:pointer`, 'button');
    b.type = 'button';
    b.textContent = q.said;
    b.addEventListener('click', () => choose(q));
    return b;
  });
  let shown = 0;
  const choose = (q: Question) => {
    choices.forEach((b, i) => { const it = QUESTIONS[i] === q; b.style.background = it ? 'rgb(255 190 120/.16)' : 'transparent'; b.setAttribute('aria-pressed', String(it)); if (small) b.style.display = it ? 'block' : 'none'; });
    shown = QUESTIONS.indexOf(q);
    answer.replaceChildren(...([['First row. ', q.row], ['Larger world. ', q.beyond]] as const).map(([name, said]) => {
      const p = make('margin:.2rem 0 0', 'p');
      const n = make(`color:${GOLD};font-style:italic`, 'span');
      n.textContent = name;
      p.append(n, said);
      return p;
    }));
    on.ask(q);
  };
  const done = button('Close', () => toggle(asking), 'Close the statements');
  const ends = make('display:flex;gap:.45rem;margin-top:.5rem');
  // A phone has room for one statement at a time, with the lanterns above it
  if (small) ends.append(button('Next statement', () => choose(QUESTIONS[(shown + 1) % QUESTIONS.length])));
  ends.append(done);
  asking.append(...choices, answer, ends);

  const openers = new Map([[about, open], [asking, ask]]);
  const toggle = (c: HTMLDivElement) => {
    const opening = c.hidden;
    const asked = !asking.hidden;
    for (const [other, opener] of openers) { other.hidden = other !== c || !opening; opener.setAttribute('aria-expanded', String(!other.hidden)); }
    if (opening) { c.scrollTop = 0; c.focus({ preventScroll: true }); } else openers.get(c)!.focus({ preventScroll: true });
    if (opening && c === asking) choose(QUESTIONS[0]);
    else if (asked) on.ask(null);
  };
  const escape = (event: KeyboardEvent) => {
    const shown = [...openers.keys()].find((c) => !c.hidden);
    if (event.key === 'Escape' && shown) { event.stopPropagation(); toggle(shown); }
  };
  // The cards keep their keys to themselves, so listen before they do
  document.addEventListener('keydown', escape, true);

  const tags = Array.from({ length: 2 }, () => {
    const t = make(`position:absolute;left:0;top:0;pointer-events:none;${text};white-space:pre;font-size:${small ? '1.05rem' : '1.25rem'};opacity:0;padding:.1rem .7rem;border-radius:.9rem;background:rgb(${INK}/.6);transition:opacity .35s`);
    t.setAttribute('aria-hidden', 'true');
    return t;
  });
  container.append(head, foot, ...tags, reading, rows, about, asking);
  const write = (to: HTMLElement, s: string) => { if (to.textContent !== s) to.textContent = s; };

  return {
    /** The reading comes first, and the controls when the visitor leads */
    show(all: boolean) {
      foot.style.opacity = reading.style.opacity = '1';
      if (all) { rows.style.opacity = '1'; rows.style.visibility = 'visible'; }
    },
    read(one: string, two: string) { write(first, one); write(second, two); },
    demands(n: number) {
      if (document.activeElement !== input) input.value = String(Math.log10(n));
      const said = `${count(n)} demand${n === 1 ? '' : 's'}`;
      write(words, said);
      input.setAttribute('aria-valuetext', said);
    },
    ask() { toggle(asking); },
    close() { for (const [c, opener] of openers) { c.hidden = true; opener.setAttribute('aria-expanded', 'false'); } },
    /** Words under a place on the screen */
    tag(i: number, said: string, x: number, y: number, seen: boolean) {
      const t = tags[i];
      t.style.opacity = seen ? '1' : '0';
      if (!seen) return;
      write(t, said);
      const left = Math.min(Math.max(8, x - t.offsetWidth / 2), container.clientWidth - t.offsetWidth - 8);
      t.style.transform = `translate(${left.toFixed(1)}px,${y.toFixed(1)}px)`;
    },
    dispose() {
      document.removeEventListener('keydown', escape, true);
      for (const s of [head, foot, ...tags, reading, rows, about, asking]) s.remove();
    },
  };
}
