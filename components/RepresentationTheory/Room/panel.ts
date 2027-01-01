import { smooth } from '@/components/shared/room/stage';
import { KINDS } from '@/lib/representation-theory/plate';
import { ABOUT, BRIEF, SHORT, type Move } from './words';

interface Controls {
  note(to: number): void;
  family(to: number): void;
  move(how: Move): void;
  all(): void;
}
export interface PanelState { note: number; double: boolean; family: number; all: boolean }
const INK = '5 12 13';
const ACCENT = '226 184 112';

/** Write words into an element, with the small figure of χ₂ as a true subscript */
function write(e: HTMLElement, words: string) {
  if (e.dataset.words === words) return;
  e.dataset.words = words;
  e.replaceChildren(...words.split(/([₂₃])/).filter(Boolean).map((part) => {
    const figure = '₂₃'.indexOf(part);
    if (figure < 0) return document.createTextNode(part);
    const low = document.createElement('sub');
    low.textContent = `${figure + 2}`;
    low.style.cssText = 'font-size:.66em;line-height:0;vertical-align:-.28em;font-variant-numeric:lining-nums;margin-left:.04em';
    return low;
  }));
}
/** The words, figures and controls that lie over the picture */
export function createPanel(container: HTMLElement, small: boolean, notes: number, on: Controls) {
  const make = <T extends HTMLElement = HTMLDivElement>(css: string, tag = 'div') => {
    const e = document.createElement(tag) as T;
    e.style.cssText = css;
    return e;
  };
  const text = `font-family:Georgia,serif;color:rgb(255 249 240/.94);text-shadow:0 0 3px rgb(${INK}),0 0 10px rgb(${INK});font-variant-numeric:lining-nums tabular-nums`;
  const foot = make(`position:absolute;inset:auto 0 0 0;height:${small ? '17rem' : '11rem'};pointer-events:none;background:linear-gradient(to top,rgb(${INK}/.95),rgb(${INK}/.72) 42%,rgb(${INK}/.24) 76%,transparent);opacity:0`);
  foot.setAttribute('aria-hidden', 'true');
  const guard = (e: HTMLElement) => { for (const type of ['pointerdown', 'pointermove', 'pointerup', 'keydown', 'wheel']) e.addEventListener(type, (event) => event.stopPropagation()); };

  const record = make(`position:absolute;${small ? 'left:1rem;right:1rem;bottom:13rem;text-align:center' : 'left:4.75rem;bottom:1.25rem;width:min(25rem,31vw)'};${text};pointer-events:none;opacity:0;transition:opacity .8s;line-height:1.38`);
  const main = make(`font-size:${small ? 1.1 : 1.3}rem`);
  const side = make(`font-style:italic;font-size:${small ? 0.84 : 0.95}rem;color:rgb(255 249 240/.80)`);
  // How a blow is shared among the kinds
  const bars = make(`display:none;grid-template-columns:auto 1fr auto;align-items:center;gap:.16rem .6rem;margin:0 ${small ? 'auto' : '0'} .5rem;${small ? 'max-width:21.5rem;' : 'max-width:21rem;'}font-size:${small ? 0.8 : 0.9}rem;font-style:italic;text-align:left`);
  bars.setAttribute('role', 'img');
  const rowsOf = KINDS.map((name, k) => {
    const label = make('white-space:nowrap', 'span');
    write(label, `${BRIEF[k].replace(/ it$/, '')} (${name})`);
    const track = make('height:.42rem;border-radius:1rem;background:rgb(255 249 240/.13);overflow:hidden', 'span');
    const fill = make(`display:block;height:100%;width:0;border-radius:1rem;background:linear-gradient(to right,rgb(174 118 48),rgb(${ACCENT}));transition:width 1.1s cubic-bezier(.2,.8,.2,1)`, 'span');
    const figure = make('text-align:right;font-style:normal;min-width:2.6rem', 'span');
    track.append(fill);
    bars.append(label, track, figure);
    return { fill, figure };
  });
  record.append(bars, main, side);

  const names = make('position:absolute;inset:0;pointer-events:none');
  const tags = KINDS.map((name, k) => {
    const tag = make(`position:absolute;left:0;top:0;text-align:center;white-space:nowrap;${text};font-size:${small ? 0.84 : 1.08}rem;line-height:1.2;opacity:0`);
    const sub = make(`font-size:${small ? 0.72 : 0.86}rem;font-style:italic;color:rgb(255 249 240/.78)`);
    write(sub, k < 2 || k === 4 ? `the ${name} kind` : small ? `and so do turns (${name})` : `written ${name}`);
    tag.append((small ? BRIEF : SHORT)[k], sub);
    names.append(tag);
    return tag;
  });

  const rows = make(`position:absolute;display:flex;flex-direction:column;${small ? 'left:.5rem;right:.5rem;bottom:4.1rem;align-items:center;gap:.3rem' : 'right:1.5rem;bottom:1.1rem;align-items:flex-end;gap:.5rem'};${text};font-style:italic;font-size:${small ? '.87rem' : '1rem'};opacity:0;visibility:hidden;transition:opacity 1s`);
  const button = (words: string, press: () => void) => {
    const b = make<HTMLButtonElement>(`min-width:2.5rem;min-height:2.5rem;padding:0 ${small ? 0.62 : 0.95}rem;border-radius:9rem;border:1px solid rgb(255 249 240/.24);background:rgb(${INK}/.66);color:inherit;font:inherit;cursor:pointer;white-space:nowrap;transition:border-color .3s`, 'button');
    b.type = 'button';
    b.textContent = words;
    b.addEventListener('click', press);
    guard(b);
    return b;
  };
  const group = (name: string, all: HTMLElement[]) => {
    const g = make(`display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:${small ? 0.3 : 0.4}rem`);
    g.setAttribute('role', 'group');
    g.setAttribute('aria-label', name);
    g.append(...all);
    return g;
  };
  const slider = (label: string, max: number, change: (to: number) => void) => {
    const box = make<HTMLLabelElement>('display:flex;align-items:center;gap:.5rem;height:2.5rem', 'label');
    const words = make('white-space:nowrap', 'span');
    words.textContent = label;
    const input = make<HTMLInputElement>(`width:${small ? 4.9 : 9.5}rem;height:2.4rem;margin:0;accent-color:rgb(${ACCENT});cursor:pointer;touch-action:pan-y`, 'input');
    input.type = 'range';
    [input.min, input.max, input.step] = ['0', `${max}`, '1'];
    input.addEventListener('input', () => change(+input.value));
    guard(input);
    box.append(words, input);
    return { box, set(to: number, say: string) { if (input.value !== `${to}`) input.value = `${to}`; if (input.getAttribute('aria-valuetext') !== say) input.setAttribute('aria-valuetext', say); } };
  };

  const ALL = small ? 'All plates' : 'All the plates';
  let state: PanelState = { note: 0, double: false, family: 0, all: false };
  const note = slider('Note', notes - 1, on.note);
  const family = slider(small ? 'Mix' : 'Mixture', 180, on.family);
  const before = button('‹', () => on.note(Math.max(0, state.note - 1)));
  const after = button('›', () => on.note(Math.min(notes - 1, state.note + 1)));
  before.setAttribute('aria-label', 'Next lower note');
  after.setAttribute('aria-label', 'Next higher note');
  const all = button(ALL, on.all);
  const ask = button('About', () => (card.hidden ? open() : close()));
  ask.setAttribute('aria-expanded', 'false');
  const choose = group('Note', [family.box, note.box, before, after]);
  const moves = [button(small ? 'Turn' : 'Turn a quarter', () => on.move('turn')), button('Reflect', () => on.move('middle')), button(small ? 'Diagonal' : 'Reflect diagonally', () => on.move('diagonal'))];
  if (small) moves.forEach((b, i) => b.setAttribute('aria-label', ['Turn a quarter', 'Reflect', 'Reflect diagonally'][i]));
  rows.append(choose, group('Symmetries and views', [...moves, all, ask]));

  const card = make(`position:absolute;z-index:3;${small ? 'left:.7rem;right:.7rem;top:5rem;bottom:4.4rem' : 'right:1.5rem;bottom:7.6rem;width:28rem;max-height:calc(100% - 9.2rem)'};overflow:auto;padding:1.1rem 1.3rem 1.2rem;border-radius:1rem;background:rgb(${INK}/.97);border:1px solid rgb(255 249 240/.16);font:${small ? '.95rem' : '.97rem'}/1.45 Georgia,serif;color:rgb(255 249 240/.9);touch-action:pan-y;cursor:auto;font-variant-numeric:lining-nums`);
  card.hidden = true;
  card.tabIndex = -1;
  card.setAttribute('role', 'dialog');
  card.setAttribute('aria-label', 'About this picture');
  for (const [name, words] of ABOUT) {
    const h = make(`font-style:italic;color:rgb(${ACCENT});margin-top:.55rem`, 'h2');
    const p = make('margin:0', 'p');
    h.textContent = name;
    write(p, words);
    card.append(h, p);
  }
  const shut = button('Close', () => close());
  shut.style.marginTop = '.9rem';
  card.append(shut);
  guard(card);
  const escape = (e: KeyboardEvent) => { if (e.key === 'Escape' && !card.hidden) close(); };
  // Caught on the way down, since the card keeps its own key presses to itself
  document.addEventListener('keydown', escape, true);
  const open = () => { card.hidden = false; card.scrollTop = 0; ask.setAttribute('aria-expanded', 'true'); card.focus({ preventScroll: true }); };
  const close = () => { card.hidden = true; ask.setAttribute('aria-expanded', 'false'); ask.focus({ preventScroll: true }); };
  container.append(foot, names, record, rows, card);

  return {
    show() { rows.style.opacity = '1'; rows.style.visibility = 'visible'; },
    dim(low: number) { foot.style.opacity = smooth(low).toFixed(2); },
    set(next: PanelState) {
      state = next;
      note.set(next.note, `${next.note + 1} of ${notes}`);
      family.box.style.display = next.double ? 'flex' : 'none';
      family.set(next.family, `${next.family} degrees`);
      const words = next.all ? 'One plate' : ALL;
      if (all.textContent !== words) all.textContent = words;
      all.style.borderColor = next.all ? `rgb(${ACCENT}/.95)` : 'rgb(255 249 240/.24)';
      if (small) record.style.bottom = `${4.1 * 16 + rows.offsetHeight + 4}px`;
    },
    read([words, more]: [string, string], seen: boolean) {
      record.style.opacity = seen ? '1' : '0';
      for (const [e, line] of [[main, words], [side, more]] as const) write(e, line);
    },
    /** The shares of a blow, or nothing */
    share(shares: number[] | null) {
      bars.style.display = shares ? 'grid' : 'none';
      // On a phone there is room for the bars or for the words about the note
      main.style.display = side.style.display = shares && small ? 'none' : '';
      if (!shares) { rowsOf.forEach((r) => { r.fill.style.width = '0'; }); return; }
      void bars.offsetWidth;
      rowsOf.forEach((r, k) => { r.fill.style.width = `${(100 * shares[k]).toFixed(1)}%`; r.figure.textContent = `${Math.round(100 * shares[k])}%`; });
      bars.setAttribute('aria-label', `Energy of the blow: ${KINDS.map((n, k) => `${SHORT[k]} (${n}) ${Math.round(100 * shares[k])}%`).join(', ')}`);
    },
    tag(k: number, x: number, y: number, seen: number) {
      tags[k].style.opacity = seen.toFixed(2);
      if (seen > 0) tags[k].style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translateX(-50%)`;
    },
    dispose() {
      document.removeEventListener('keydown', escape, true);
      for (const e of [foot, names, record, rows, card]) e.remove();
    },
  };
}
