import { SIZES } from './plans';
import { COLOR_NAMES, sizeName, TOOL_NAMES, type Tool } from './words';

interface Controls {
  tool(tool: Tool): void;
  count(count: number): void;
  size(size: number): void;
}

/** The words, buttons and the slider that lie over the picture */
export function createPanel(container: HTMLElement, small: boolean, working: readonly [number, number], dabs: readonly string[], on: Controls) {
  const make = <T extends HTMLElement = HTMLDivElement>(css: string, tag = 'div') => {
    const e = document.createElement(tag) as T;
    e.style.cssText = css;
    return e;
  };
  const text = 'font-family:Georgia,serif;color:rgb(255 255 255/.95);text-shadow:0 0 3px rgb(6 14 32),0 0 12px rgb(6 14 32);font-variant-numeric:lining-nums tabular-nums';
  const shade = make(`position:absolute;inset:0;pointer-events:none;background:radial-gradient(min(50rem,140vw) ${small ? 9 : 8}rem at 50% max(6.6rem,calc(7.5svh + 2.6rem)),rgb(6 30 96/.34),rgb(6 30 96/.24) 50%,rgb(6 30 96/.06) 80%,transparent)`);
  const foot = make(`position:absolute;inset:auto 0 0 0;height:${small ? 23 : 12}rem;pointer-events:none;background:linear-gradient(to top,rgb(7 15 22/.93),rgb(7 15 22/.74) 52%,transparent);opacity:0;transition:opacity 1.2s`);
  for (const e of [shade, foot]) e.setAttribute('aria-hidden', 'true');

  const card = make(`position:absolute;pointer-events:none;${small ? 'left:1rem;right:1rem;bottom:14.6rem;text-align:center' : 'left:4.75rem;bottom:1.15rem;width:min(27rem,38vw)'};${text};opacity:0;transition:opacity 1.2s`);
  const main = make(`font-size:${small ? '1.05rem' : '1.25rem'};line-height:1.3`);
  const side = make(`font-style:italic;font-size:${small ? '.88rem' : '1rem'};line-height:1.35;color:rgb(255 255 255/.82)`);
  // One dab for each color: full when it lies under the hoop, an empty ring when it does not
  const row = make(`display:flex;gap:.45rem;${small ? 'justify-content:center;' : ''}margin-bottom:.4rem;height:.95rem`);
  row.setAttribute('aria-hidden', 'true');
  const spots = dabs.map((color) => {
    const dab = make(`width:.95rem;height:.95rem;border-radius:9rem;box-sizing:border-box;border:2px solid ${color};transition:background .25s,transform .25s;box-shadow:0 0 0 1px rgb(255 255 255/.35)`);
    row.append(dab);
    return { dab, color };
  });
  card.append(row, main, side);

  const controls = make(`position:absolute;display:flex;${small ? 'left:.75rem;right:.75rem;bottom:4.1rem;align-items:center;gap:.4rem' : 'right:1.5rem;bottom:.95rem;align-items:flex-end;gap:.45rem'};flex-direction:column;${text};font-style:italic;font-size:${small ? '.95rem' : '1rem'};opacity:0;visibility:hidden;transition:opacity 1.2s`);
  controls.setAttribute('role', 'group');
  controls.setAttribute('aria-label', 'The fields');
  const guard = (e: HTMLElement) => { for (const type of ['pointerdown', 'pointermove', 'pointerup', 'keydown']) e.addEventListener(type, (event) => event.stopPropagation()); };
  const buttons = <K extends string | number>(label: string, keys: readonly K[], words: (key: K) => string, press: (key: K) => void) => {
    const box = make('display:flex;align-items:center;gap:.4rem;white-space:nowrap');
    box.setAttribute('role', 'group');
    box.setAttribute('aria-label', label);
    const all = keys.map((key) => {
      const b = make<HTMLButtonElement>(`min-height:2.75rem;min-width:2.75rem;padding:0 ${typeof key === 'number' ? '.5rem' : small ? '.95rem' : '1.1rem'};border-radius:9rem;border:1px solid rgb(255 255 255/.28);background:rgb(7 15 22/.70);color:inherit;font:inherit;cursor:pointer;transition:border-color .3s`, 'button');
      b.type = 'button';
      b.textContent = words(key);
      b.addEventListener('click', () => press(key));
      guard(b);
      box.append(b);
      return { b, key };
    });
    return {
      box,
      choose(chosen: K) {
        for (const { b, key } of all) {
          b.style.borderColor = key === chosen ? 'rgb(255 214 130)' : 'rgb(255 255 255/.28)';
          b.setAttribute('aria-pressed', String(key === chosen));
        }
      },
    };
  };
  const tools = buttons<Tool>('What to put over the fields', ['hoop', 'rod', 'spindle'], (t) => TOOL_NAMES[t], on.tool);
  const counts = buttons<number>('How many colors', [3, 4, 5, 6, 7], String, on.count);
  const lead = make('margin-right:.1rem', 'span');
  lead.textContent = 'Colors';
  counts.box.prepend(lead);

  const label = make<HTMLLabelElement>(`display:flex;align-items:center;gap:.7rem;height:2.1rem;transition:opacity .4s`, 'label');
  const named = make('white-space:nowrap;min-width:8.4rem;text-align:right', 'span');
  const track = make(`position:relative;width:${small ? 10 : 11}rem;height:2.1rem;display:block`, 'span');
  // The stretch of sizes for which seven colors work
  const at = (size: number) => (size - SIZES[0]) / (SIZES[1] - SIZES[0]);
  const band = make(`position:absolute;top:calc(50% + .55rem);height:3px;border-radius:9px;background:rgb(255 214 130);left:calc(.5rem + (100% - 1rem)*${at(working[0]).toFixed(4)});width:calc((100% - 1rem)*${(at(working[1]) - at(working[0])).toFixed(4)});transition:opacity .4s`, 'span');
  const input = make<HTMLInputElement>('position:absolute;inset:0;width:100%;margin:0;accent-color:rgb(255 214 130);cursor:pointer;touch-action:pan-y', 'input');
  input.type = 'range';
  [input.min, input.max, input.step] = [`${SIZES[0]}`, `${SIZES[1]}`, '0.01'];
  input.setAttribute('aria-label', 'Width of a field from corner to corner, in steps');
  input.addEventListener('input', () => on.size(+input.value));
  guard(input);
  track.append(band, input);
  label.append(named, track);
  controls.append(tools.box, counts.box, label);
  container.append(shade, foot, card, controls);

  /** Lies over the thing that can be dragged, so that a finger may take it in any direction without scrolling the page */
  const grip = make('position:absolute;left:0;top:0;width:5.5rem;height:5.5rem;margin:-2.75rem;border-radius:9rem;touch-action:none;display:none');
  grip.setAttribute('aria-hidden', 'true');
  const mark = make(`position:absolute;left:0;top:0;pointer-events:none;${text};font-style:italic;font-size:${small ? '.95rem' : '1.1rem'};white-space:nowrap;line-height:1;opacity:0;padding:.3rem .6rem;border-radius:.6rem;background:rgb(7 15 22/.55)`, 'span');
  mark.setAttribute('aria-hidden', 'true');
  container.append(grip, mark);

  return {
    show() { for (const e of [foot, card, controls]) e.style.opacity = '1'; controls.style.visibility = 'visible'; },
    set(tool: Tool, count: number, size: number) {
      tools.choose(tool);
      counts.choose(count);
      label.style.opacity = count === 3 ? '0' : '1';
      label.style.visibility = count === 3 ? 'hidden' : 'visible';
      band.style.opacity = count === 7 ? '1' : '0';
      input.value = `${size}`;
      named.textContent = sizeName(size);
      input.setAttribute('aria-valuetext', `${size.toFixed(2)} steps`);
    },
    read(first: string, second: string) {
      if (main.textContent !== first) main.textContent = first;
      if (side.textContent !== second) side.textContent = second;
    },
    /** Which colors lie under the hoop, out of those planted. Nothing for the other tools. */
    under(found: ReadonlySet<number> | null, count: number) {
      row.style.display = found ? 'flex' : 'none';
      spots.forEach(({ dab, color }, i) => {
        dab.style.display = i < count ? 'block' : 'none';
        dab.style.background = found?.has(i) ? color : 'transparent';
        dab.title = COLOR_NAMES[i];
      });
    },
    grip(x: number, y: number, on: boolean) {
      grip.style.display = on ? 'block' : 'none';
      grip.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
    },
    mark(words: string, x: number, y: number, seen: number) {
      mark.style.opacity = seen.toFixed(3);
      if (seen < 0.01) return;
      if (mark.textContent !== words) mark.textContent = words;
      mark.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-170%)`;
    },
    dispose() { for (const e of [shade, foot, card, controls, grip, mark]) e.remove(); },
  };
}
