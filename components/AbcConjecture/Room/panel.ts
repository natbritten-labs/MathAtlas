import { ABOUT } from './words';

interface Controls {
  sea(level: number): void;
  dive(): void;
  near(): void;
  tall(): void;
  further(): void;
  whole(): void;
  own(a: string, b: string): void;
}
const INK = '5 8 14';
const GOLD = 'rgb(255 214 170)';
/** The slider goes a little past the tallest rock known */
const TOP = 1.65;

/** The words and controls that lie over the picture */
export function createPanel(container: HTMLElement, small: boolean, drawn: string, on: Controls) {
  const make = <T extends HTMLElement = HTMLDivElement>(css: string, tag = 'div') => {
    const e = document.createElement(tag) as T;
    e.style.cssText = css;
    return e;
  };
  const text = `font-family:Georgia,serif;color:rgb(255 255 255/.95);text-shadow:0 0 3px rgb(${INK}),0 0 10px rgb(${INK});font-variant-numeric:lining-nums tabular-nums`;
  const guard = (e: HTMLElement) => { for (const type of ['pointerdown', 'pointermove', 'pointerup', 'keydown', 'wheel']) e.addEventListener(type, (event) => event.stopPropagation()); };
  // Quiet for the words
  const head = make(`position:absolute;inset:0 0 auto 0;height:${small ? '34%' : '32%'};pointer-events:none;background:linear-gradient(to bottom,rgb(${INK}/.76),rgb(${INK}/.44) 58%,transparent)`);
  const foot = make(`position:absolute;inset:auto 0 0 0;height:${small ? '22rem' : '13rem'};pointer-events:none;background:linear-gradient(to top,rgb(${INK}/.93),rgb(${INK}/.62) 50%,transparent);opacity:0;transition:opacity 1.4s`);
  for (const e of [head, foot]) e.setAttribute('aria-hidden', 'true');

  const count = make(`position:absolute;pointer-events:none;${small ? 'left:1rem;right:1rem;bottom:13.3rem;text-align:center' : 'left:4.75rem;bottom:1.3rem;width:min(25rem,36vw)'};${text};line-height:1.42;font-size:${small ? 0.95 : 1.02}rem;opacity:0;transition:opacity 1s`);
  const first = make(`font-size:1.18em;color:${GOLD};text-wrap:balance`);
  const second = make('font-style:italic');
  const third = make('font-style:italic;color:rgb(255 255 255/.78)');
  count.append(first, second, third);

  const rows = make(`position:absolute;display:flex;flex-direction:column;${small ? 'left:.4rem;right:.4rem;bottom:4.1rem;align-items:center;gap:.36rem' : 'right:1.5rem;bottom:1.1rem;align-items:flex-end;gap:.45rem'};${text};font-style:italic;font-size:${small ? '.92rem' : '1rem'};opacity:0;visibility:hidden;transition:opacity 1.2s`);
  const button = (words: string, press: () => void, name = words) => {
    const b = make<HTMLButtonElement>(`min-width:2.6rem;min-height:${small ? 2.5 : 2.6}rem;padding:0 ${small ? 0.72 : 0.95}rem;border-radius:9rem;border:1px solid rgb(255 255 255/.25);background:rgb(${INK}/.7);color:inherit;font:inherit;cursor:pointer;white-space:nowrap`, 'button');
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
  const words = make('white-space:nowrap;min-width:7.4rem;text-align:right', 'span');
  const input = make<HTMLInputElement>(`width:${small ? 12 : 17}rem;height:100%;margin:0;accent-color:rgb(240 190 140);cursor:pointer;touch-action:pan-y`, 'input');
  input.type = 'range';
  [input.min, input.max, input.step, input.value] = ['1', String(TOP), '0.005', '1'];
  input.setAttribute('aria-label', 'Level of the sea');
  input.addEventListener('input', () => on.sea(+input.value));
  guard(input);
  slider.append(words, input);
  const dive = button('Dive', on.dive);
  const near = button(small ? 'Nearest' : 'Nearest hits', on.near, 'Nearest hits');
  const tall = button('The tallest', on.tall);
  const further = button('Further out', on.further);
  const own = button('Your own sum', () => toggle(maker));
  const whole = button('Whole sea', on.whole);
  const ask = button('About', () => toggle(about));
  if (small) rows.append(slider, row('Places', dive, near, tall, further), row('More', own, whole, ask));
  else rows.append(slider, row('Places', dive, near, tall, further), row('More', own, whole, ask));

  const card = (name: string, css: string, opener: HTMLElement) => {
    const c = make(`position:absolute;z-index:3;${css};overflow:auto;padding:1.1rem 1.3rem 1.2rem;border-radius:1rem;background:rgb(${INK}/.97);border:1px solid rgb(255 255 255/.16);font:${small ? '.95rem' : '.98rem'}/1.46 Georgia,serif;color:rgb(255 255 255/.9);touch-action:pan-y;cursor:auto;font-variant-numeric:lining-nums`);
    c.hidden = true;
    c.tabIndex = -1;
    c.setAttribute('role', 'dialog');
    c.setAttribute('aria-label', name);
    opener.setAttribute('aria-expanded', 'false');
    guard(c);
    return c;
  };
  const about = card('About this picture', small ? 'left:.7rem;right:.7rem;top:5rem;bottom:4.4rem' : 'right:1.5rem;bottom:10.6rem;width:29rem;max-height:calc(100% - 12rem)', ask);
  for (const [name, said] of ABOUT) {
    const h = make(`font-style:italic;color:${GOLD};margin-top:.55rem`, 'h2');
    const p = make('margin:0', 'p');
    h.textContent = name;
    p.textContent = said || drawn;
    about.append(h, p);
  }
  const shut = button('Close', () => toggle(about));
  shut.style.marginTop = '.9rem';
  about.append(shut);

  // A small card that makes a rock out of any two numbers
  const maker = card('Your own sum', small ? 'left:.7rem;right:.7rem;bottom:4.1rem' : 'right:1.5rem;bottom:10.6rem;width:25rem', own);
  const fields = (['a', 'b'] as const).map((name, i) => {
    const f = make<HTMLInputElement>('flex:1;min-width:0;height:2.6rem;padding:0 .7rem;border-radius:.6rem;border:1px solid rgb(255 255 255/.28);background:rgb(255 255 255/.07);color:white;font:1.1rem Georgia,serif;font-variant-numeric:lining-nums;text-align:right', 'input');
    f.type = 'text';
    f.inputMode = 'numeric';
    f.maxLength = 16;
    f.value = ['3', '125'][i];
    f.setAttribute('aria-label', `The number ${name}`);
    return f;
  });
  const give = () => on.own(fields[0].value, fields[1].value);
  const step = (f: HTMLInputElement, by: number) => {
    const n = Number(f.value.replace(/\D/g, '')) || 0;
    f.value = String(Math.max(1, n + by));
    give();
  };
  const line = (name: string, f: HTMLInputElement) => {
    const l = make('display:flex;align-items:center;gap:.45rem;margin-bottom:.5rem');
    const n = make('width:1.1rem;font-style:italic;font-size:1.1rem', 'span');
    n.textContent = name;
    l.append(n, f, button('−', () => step(f, -1), `${name}, one less`), button('+', () => step(f, 1), `${name}, one more`));
    return l;
  };
  for (const f of fields) f.addEventListener('keydown', (e) => { if (e.key === 'Enter') give(); });
  const ends = make('display:flex;gap:.45rem;justify-content:flex-end');
  ends.append(button('Show its rock', give), button('Close', () => toggle(maker), 'Close your own sum'));
  maker.append(line('a', fields[0]), line('b', fields[1]), ends);

  const openers = new Map([[about, ask], [maker, own]]);
  const toggle = (c: HTMLDivElement) => {
    const open = c.hidden;
    for (const [other, opener] of openers) { other.hidden = other !== c || !open; opener.setAttribute('aria-expanded', String(!other.hidden)); }
    if (open) { c.scrollTop = 0; if (c === maker && !small) fields[0].focus({ preventScroll: true }); else c.focus({ preventScroll: true }); }
    else openers.get(c)!.focus({ preventScroll: true });
  };
  const escape = (event: KeyboardEvent) => {
    const open = [...openers.keys()].find((c) => !c.hidden);
    if (event.key === 'Escape' && open) { event.stopPropagation(); toggle(open); }
  };
  // The cards keep their keys to themselves, so listen before they do
  document.addEventListener('keydown', escape, true);

  const tags = Array.from({ length: 3 }, () => {
    const t = make(`position:absolute;left:0;top:0;pointer-events:none;${text};white-space:pre;text-align:center;line-height:1.3;font-size:${small ? '1rem' : '1.2rem'};opacity:0;padding:.15rem .7rem;border-radius:.9rem;background:rgb(${INK}/.5)`);
    t.setAttribute('aria-hidden', 'true');
    return t;
  });
  container.append(head, foot, ...tags, count, rows, about, maker);
  const write = (to: HTMLElement, s: string) => { if (to.textContent !== s) to.textContent = s; };

  return {
    /** The count comes first, and the controls when the visitor leads */
    show(all: boolean) {
      foot.style.opacity = count.style.opacity = '1';
      if (all) { rows.style.opacity = '1'; rows.style.visibility = 'visible'; }
    },
    read(...said: [string, string, string]) { [first, second, third].forEach((e, i) => write(e, said[i])); },
    set(sea: number, under: boolean) {
      if (document.activeElement !== input || Math.abs(+input.value - sea) > 0.006) input.value = String(sea);
      const said = `Sea level ${sea.toFixed(2)}`;
      write(words, said);
      input.setAttribute('aria-valuetext', `Quality ${sea.toFixed(2)}`);
      write(dive, under ? 'Come up' : 'Dive');
      dive.setAttribute('aria-label', under ? 'Come up' : 'Dive');
    },
    own() { toggle(maker); },
    /** Words over or beside a place on the screen */
    tag(i: number, said: string, x: number, y: number, seen: number) {
      const t = tags[i];
      t.style.opacity = seen.toFixed(2);
      if (seen < 0.01) return;
      write(t, said);
      const [w, h] = [t.offsetWidth, t.offsetHeight];
      const left = Math.min(Math.max(8, x - w / 2), container.clientWidth - w - 8);
      t.style.transform = `translate(${left.toFixed(1)}px,${(y - h / 2).toFixed(1)}px)`;
    },
    dispose() {
      document.removeEventListener('keydown', escape, true);
      for (const s of [head, foot, ...tags, count, rows, about, maker]) s.remove();
    },
  };
}
