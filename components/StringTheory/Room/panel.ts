/** The choice of note at the foot of the picture, and the dark behind the words */
export function createPanel(container: HTMLElement, tall: boolean, choose: (note: number) => void) {
  const make = (css: string, tag = 'div') => {
    const e = document.createElement(tag);
    e.style.cssText = css;
    return e;
  };
  const shade = make('position:absolute;inset:0;pointer-events:none;background:radial-gradient(min(40rem,104vw) 10rem at 50% max(7rem,calc(7.5svh + 3rem)),rgb(3 4 9/.8),rgb(3 4 9/.62) 50%,rgb(3 4 9/.24) 78%,transparent)');
  shade.setAttribute('aria-hidden', 'true');
  const foot = make(`position:absolute;display:flex;align-items:center;justify-content:center;gap:.35rem;${tall ? 'left:0;right:0;bottom:3.9rem;flex-wrap:wrap' : 'right:1.75rem;bottom:1.2rem'};pointer-events:none;font:italic 1rem/1.4 Georgia,serif;color:rgb(255 246 232/.85);text-shadow:0 0 6px rgb(3 4 9);transition:opacity 1.2s;opacity:0;visibility:hidden`);
  foot.setAttribute('role', 'group');
  foot.setAttribute('aria-label', 'Waves round each loop');
  const name = make(tall ? 'width:100%;text-align:center' : 'margin-right:.3rem');
  name.textContent = 'Waves round each loop';
  foot.append(name);
  const buttons = [2, 3, 5, 0].map((note) => {
    const b = make('pointer-events:auto;cursor:pointer;min-width:2.6rem;height:2.5rem;padding:0 .8rem;border-radius:9rem;border:1px solid rgb(255 214 160/.25);background:rgb(3 4 9/.55);color:inherit;font:inherit;transition:border-color .3s', 'button') as HTMLButtonElement;
    b.type = 'button';
    b.textContent = note ? String(note) : 'Mixed';
    b.addEventListener('click', () => { mark(note); choose(note); });
    for (const type of ['pointerdown', 'pointermove', 'pointerup', 'keydown']) b.addEventListener(type, (e) => e.stopPropagation());
    foot.append(b);
    return { b, note };
  });
  const mark = (note: number) => buttons.forEach((x) => {
    x.b.setAttribute('aria-pressed', String(x.note === note));
    x.b.style.borderColor = x.note === note ? 'rgb(255 196 120/.85)' : 'rgb(255 214 160/.25)';
  });
  mark(0);
  container.append(shade, foot);
  return {
    show() { foot.style.opacity = '1'; foot.style.visibility = 'visible'; },
    dispose() { shade.remove(); foot.remove(); },
  };
}
