import { formatDate, points } from '@/lib/macroeconomics/series';
import { UNEMPLOYMENT_M } from '@/lib/macroeconomics/data/labour';
import { MONTHS, publishedRate, timeOf } from '@/lib/macroeconomics/ponds';

const NS = 'http://www.w3.org/2000/svg';
const TOP = 15.2; // per cent at the top of the line
/** The ends of the gate's slider: chances in 100 */
const LEAST = 4;
const MOST = 40;
const INSET = 8; // pixels from the end of the slider to its first place, as in a browser's own

export interface PanelEvents {
  /** The reader holds the timeline at this month; `done` when it is let go */
  pick(month: number, done: boolean): void;
  /** The reader sets the monthly chance of finding a job (in per cent), or gives it back to the record (null) */
  gate(chance: number | null): void;
}

/** The years with the unemployment rate, the readings and the gate, all on the dark wood at the foot of the picture */
export function createPanel(container: HTMLElement, tall: boolean, events: PanelEvents) {
  const make = (css: string, tag = 'div') => {
    const e = document.createElement(tag);
    e.style.cssText = css;
    return e;
  };
  const quiet = (e: HTMLElement) => { for (const type of ['pointerdown', 'pointermove', 'pointerup', 'keydown']) e.addEventListener(type, (x) => x.stopPropagation()); };
  const font = 'font:italic 1rem/1.35 Georgia,serif;color:rgb(255 246 230/.9);font-variant-numeric:lining-nums tabular-nums;text-shadow:0 0 4px rgb(10 6 4)';
  const all = make(`position:absolute;inset:0;pointer-events:none;${font};transition:opacity 1.4s;opacity:0;visibility:hidden`);

  // ---- the years
  const strip = make(`position:absolute;pointer-events:auto;cursor:ew-resize;touch-action:pan-y;${tall ? 'left:1rem;right:1rem;bottom:7.1rem;height:4.1rem' : 'left:4.75rem;right:1.9rem;bottom:4.0rem;height:4.3rem'};outline-offset:4px`);
  strip.tabIndex = 0;
  strip.setAttribute('role', 'slider');
  strip.setAttribute('aria-label', 'Month');
  strip.setAttribute('aria-valuemin', '0');
  strip.setAttribute('aria-valuemax', String(MONTHS - 1));
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 1000 100');
  svg.setAttribute('preserveAspectRatio', 'none');
  svg.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:calc(100% - 1.15rem);overflow:visible';
  const [first, last] = [timeOf(0), timeOf(MONTHS - 1)];
  const across = (t: number) => (1000 * (t - first)) / (last - first);
  const up = (rate: number) => 100 - (100 * rate) / TOP;
  const line = points(UNEMPLOYMENT_M, first).map(({ t, v }, i, list) => `${i && t - list[i - 1].t < 0.1 ? 'L' : 'M'}${across(t).toFixed(1)} ${up(v).toFixed(1)}`).join('');
  const draw = (tag: string, attributes: Record<string, string>) => {
    const e = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attributes)) e.setAttribute(k, v);
    svg.append(e);
    return e;
  };
  draw('path', { d: 'M0 100H1000', stroke: 'rgb(255 236 200 / .28)', 'stroke-width': '1', 'vector-effect': 'non-scaling-stroke' });
  draw('path', { d: line, fill: 'none', stroke: 'rgb(255 212 140 / .95)', 'stroke-width': '1.5', 'stroke-linejoin': 'round', 'vector-effect': 'non-scaling-stroke' });
  strip.append(svg);
  for (const year of tall ? [1990, 2000, 2010] : [1990, 2000, 2010, 2020]) {
    const e = make(`position:absolute;bottom:0;left:${across(year) / 10}%;font-size:.8rem;line-height:1;opacity:.72;${year === 1990 ? '' : 'transform:translateX(-50%)'}`);
    e.textContent = String(year);
    strip.append(e);
  }
  const end = make('position:absolute;bottom:0;right:0;font-size:.8rem;line-height:1;opacity:.72');
  end.textContent = formatDate(last, 12);
  const hand = make('position:absolute;top:-.35rem;height:calc(100% - .5rem);width:1px;background:rgb(255 250 240/.75)');
  const dot = make('position:absolute;left:-4px;width:9px;height:9px;margin-top:-4.5px;border-radius:9px;background:#fff6e2;box-shadow:0 0 0 3px rgb(200 40 20/.85)');
  hand.append(dot);
  strip.append(end, hand);

  // ---- the readings and the gate
  const row = make(`position:absolute;display:flex;${tall ? 'left:1rem;right:1rem;bottom:4rem;justify-content:space-between;align-items:center' : 'left:4.75rem;right:1.9rem;bottom:1.05rem;justify-content:space-between;align-items:center'}`);
  const read = make('white-space:nowrap');
  const [date, more] = [make('font-size:1.05rem'), make('font-size:.9rem;opacity:.78')];
  read.append(date, more);
  const box = make(`display:flex;align-items:center;gap:${tall ? '.5rem' : '.9rem'};text-align:right`);
  const words = make('white-space:nowrap');
  const [name, chance] = [make(''), make('font-size:.9rem;opacity:.85')];
  name.textContent = tall || container.clientWidth < 1240 ? 'Gate to work' : 'Gate from the small pond to work';
  words.append(name, chance);
  // The browser's own slider does the work, unseen, over a line and a handle like those of the years
  const track = make(`position:relative;flex:none;pointer-events:auto;width:${tall ? '6.2rem' : 'clamp(7rem,12vw,11rem)'};height:2.75rem;border-radius:.4rem;outline-offset:2px`);
  const rail = make(`position:absolute;left:${INSET}px;right:${INSET}px;top:50%;height:1px;background:rgb(255 236 200/.45)`);
  const filled = make(`position:absolute;left:${INSET}px;top:calc(50% - .5px);height:2px;background:rgb(255 212 140/.95)`);
  const mark = make('position:absolute;top:calc(50% - 7px);width:1px;height:15px;background:rgb(255 246 230/.85);transition:opacity .3s');
  const knob = make('position:absolute;top:calc(50% - 5.5px);width:11px;height:11px;margin-left:-5.5px;border-radius:11px;background:#fff6e2;box-shadow:0 0 0 3px rgb(200 40 20/.85)');
  knob.dataset.part = 'handle';
  const slider = make('position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:pointer;touch-action:pan-y', 'input') as HTMLInputElement;
  Object.assign(slider, { type: 'range', min: String(LEAST), max: String(MOST), step: '1' });
  slider.setAttribute('aria-label', 'Gate: how many in 100 people looking for work find a job within a month');
  slider.addEventListener('focus', () => { if (slider.matches(':focus-visible')) track.style.outline = '2px solid rgb(255 255 255/.6)'; });
  slider.addEventListener('blur', () => { track.style.outline = ''; });
  track.append(rail, filled, mark, knob, slider);
  const back = make(`pointer-events:auto;cursor:pointer;min-height:2.5rem;padding:0 .95rem;border-radius:9rem;border:1px solid rgb(255 212 140/.55);background:rgb(14 9 6/.6);color:inherit;font:inherit;font-size:.95rem;white-space:nowrap;visibility:hidden${tall ? ';position:absolute;right:1rem;bottom:1.3rem' : ''}`, 'button') as HTMLButtonElement;
  back.type = 'button';
  back.textContent = 'Use actual';
  back.setAttribute('aria-label', 'Use actual: put the gate back at the actual rate');
  if (!tall) box.append(back);
  box.append(words, track);
  row.append(read, box);
  all.append(strip, row);
  if (tall) all.append(back);
  container.append(all);
  quiet(slider);
  quiet(back);
  quiet(strip);
  slider.addEventListener('input', () => events.gate(Number(slider.value)));
  back.addEventListener('click', () => { slider.focus({ preventScroll: true }); events.gate(null); });

  let held = false;
  let month = 0;
  const at = (e: PointerEvent) => {
    const b = strip.getBoundingClientRect();
    return Math.max(0, Math.min(MONTHS - 1, Math.round(((e.clientX - b.left) / b.width) * (MONTHS - 1))));
  };
  strip.addEventListener('pointerdown', (e) => { held = true; strip.setPointerCapture(e.pointerId); events.pick(at(e), false); });
  strip.addEventListener('pointermove', (e) => { if (held) events.pick(at(e), false); });
  const drop = () => { if (held) { held = false; events.pick(month, true); } };
  strip.addEventListener('pointerup', drop);
  strip.addEventListener('pointercancel', drop);
  strip.addEventListener('keydown', (e) => {
    const by = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: 12, ArrowDown: -12, PageUp: 60, PageDown: -60 }[e.key];
    if (!by) return;
    e.preventDefault();
    events.pick(Math.max(0, Math.min(MONTHS - 1, month + by)), true);
  });
  const set = (e: HTMLElement, text: string) => { if (e.textContent !== text) e.textContent = text; };
  return {
    show() { all.style.opacity = '1'; all.style.visibility = 'visible'; },
    /** `into` is how far the month has gone, so that the hand moves evenly */
    date(m: number, into: number) {
      month = m;
      const ahead = into >= 0.5 && m < MONTHS - 1 ? 1 : 0;
      const rate = publishedRate(m);
      const named = publishedRate(m + ahead);
      const x = Math.min(1, (m + into) / (MONTHS - 1));
      hand.style.left = `${x * 100}%`;
      const [from, to] = [rate ?? (publishedRate(m - 1)! + publishedRate(m + 1)!) / 2, publishedRate(Math.min(MONTHS - 1, m + 1)) ?? rate ?? 0];
      dot.style.top = `calc(.35rem + ${((up(from + (to - from) * into) / 100) * 1).toFixed(4)} * (100% - .3rem))`;
      const label = formatDate(timeOf(m + ahead), 12);
      strip.setAttribute('aria-valuenow', String(m));
      strip.setAttribute('aria-valuetext', `${label}, unemployment ${named === null ? 'not collected' : `${named.toFixed(1)}%`}`);
      set(date, label);
    },
    read(text: string) { set(more, text); },
    /** The actual chance of finding a job, in per cent a month, and the one the reader has set */
    chance(actual: number, chosen: number | null) {
      const now = chosen ?? actual;
      const place = (x: number) => { const f = Math.max(0, Math.min(1, (x - LEAST) / (MOST - LEAST))); return `calc(${INSET}px + ${f.toFixed(4)} * (100% - ${2 * INSET}px))`; };
      knob.style.left = place(now);
      filled.style.width = `calc(${place(now)} - ${INSET}px)`;
      mark.style.left = place(actual);
      mark.style.opacity = chosen === null ? '0' : '1';
      back.style.visibility = chosen === null ? 'hidden' : 'inherit';
      const value = String(Math.round(now));
      if (slider.value !== value) slider.value = value;
      set(chance, chosen === null ? `${value} in 100${tall ? '' : ' a month'}` : tall ? `${value}, actual ${actual.toFixed(0)}` : `${value} in 100, actual ${actual.toFixed(0)}`);
      slider.setAttribute('aria-valuetext', `${value} in 100 a month${chosen === null ? ', the actual rate' : `, actual rate ${actual.toFixed(0)}`}`);
    },
    dispose() { all.remove(); },
  };
}

/** The names of the ponds, on small cedar boards that point to the water they belong to */
export function createNames(container: HTMLElement, tall: boolean, points: ('up' | 'left')[]) {
  const texts = ['In work', tall ? 'Looking\nfor work' : 'Looking for work', tall || container.clientWidth < 1240 ? 'Neither' : 'Neither working nor looking'];
  const names = texts.map((text, k) => {
    const up = points[k] === 'up';
    const e = document.createElement('div');
    e.setAttribute('aria-hidden', 'true');
    e.style.cssText = 'position:absolute;left:0;top:0;pointer-events:none;opacity:0;filter:drop-shadow(5px 5px 3px rgb(20 14 10/.55))';
    const board = document.createElement('div');
    const tip = tall ? 8 : 9;
    board.style.cssText = `white-space:pre;text-align:center;font:italic ${tall ? '1rem/1.12' : '1.2rem/1.2'} Georgia,serif;color:#fff3dc;font-variant-numeric:lining-nums tabular-nums;`
      + `padding:${up ? `${tip + 4}px ${tall ? 9 : 14}px ${tall ? 5 : 7}px` : `5px 9px 6px ${tip + 6}px`};`
      + 'background:repeating-linear-gradient(1deg,rgb(255 200 140/.05) 0 1px,transparent 1px 4px,rgb(0 0 0/.12) 4px 5px,transparent 5px 9px),linear-gradient(#4a2c1a,#352012);'
      + `clip-path:${up ? `polygon(0 ${tip}px,calc(50% - ${tip + 3}px) ${tip}px,50% 0,calc(50% + ${tip + 3}px) ${tip}px,100% ${tip}px,100% 100%,0 100%)` : `polygon(${tip}px 0,100% 0,100% 100%,${tip}px 100%,${tip}px calc(50% + ${tip + 2}px),0 50%,${tip}px calc(50% - ${tip + 2}px))`}`;
    const [name, count] = [document.createElement('div'), document.createElement('div')];
    name.textContent = text;
    count.style.cssText = 'font-size:.88em;color:#ffd99a';
    board.append(name, count);
    e.append(board);
    container.append(e);
    return { e, count };
  });
  return {
    put(k: number, x: number, y: number, light: number, count: string) {
      const { e, count: c } = names[k];
      e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%)`;
      e.style.opacity = light.toFixed(3);
      if (c.textContent !== count) c.textContent = count;
    },
    dispose() { names.forEach(({ e }) => e.remove()); },
  };
}
