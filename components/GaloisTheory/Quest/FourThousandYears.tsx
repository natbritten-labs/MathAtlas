'use client';

import { useMemo, useRef, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { cx } from '@/lib/complex/arithmetic';
import { polyRoots } from '@/lib/complex/polynomial';
import { bead, Callout, clamp, disc, drawGrid, fade, gridStep, INK, Key, label, LabeledSlider, Legend, line, makeView, MIST, Pair, Panel, plainText, PlayButtons, ring, Row, Rows, SMALL, Stage, tags, useGlide, useRunning, useSimLoop } from '../shared/kit';

interface Moment { year: number; when: string; name: string; what: string; more: string; tale?: string; p: number[]; eq: string }
const FIFTH = { p: [-2, 0, 0, 0, 0, 1], eq: 'x^{5} − 2 = 0' };
const MOMENTS: Moment[] = [
  { year: -1800, when: 'about 1800 BC', name: 'Babylon', what: 'A clay tablet asks: the area of a square and its side make three quarters. What is the side?', more: 'The scribe completes a square, in words and for one set of numbers. The answer is one half.', p: [-0.75, 1, 1], eq: 'x^{2} + x = 3/4' },
  { year: 1075, when: 'the 1070s', name: 'Khayyam', what: 'Omar Khayyam sorts all cubic equations into kinds and solves each with circles, parabolas and hyperbolas.', more: 'He says that ruler and compasses are not enough for them. The proof of that comes in 1837.', p: [-2000, 200, -20, 1], eq: 'x^{3} + 200x = 20x^{2} + 2000' },
  { year: 1515, when: 'about 1515', name: 'del Ferro', what: 'Scipione del Ferro in Bologna finds a rule for cubics with no square term. He keeps it to himself and a few others.', more: 'A pupil, Fior, later uses it in public contests.', p: [-20, 6, 0, 1], eq: 'x^{3} + 6x = 20' },
  { year: 1535, when: 'February 1535', name: 'Tartaglia', what: 'Fior sets Tartaglia thirty problems, all of one kind. Tartaglia finds the rule shortly before time runs out.', more: 'He then solves all thirty.', p: [-10, 1, 0, 1], eq: 'x^{3} + x = 10' },
  { year: 1545, when: '1545', name: 'Cardano, Ferrari', what: 'Girolamo Cardano prints the rule for the cubic, and with it the rule for degree four by Lodovico Ferrari.', more: 'Ferrari’s rule takes a cubic on the way. The highest degree with a formula goes from two to four within one lifetime.', p: [36, -60, 6, 0, 1], eq: 'x^{4} + 6x^{2} + 36 = 60x' },
  { year: 1572, when: '1572', name: 'Bombelli', what: 'Rafael Bombelli calculates with roots of negative numbers to get the solution 4 out of the formula.', more: 'All three solutions of his equation are real, and still the formula passes through the complex numbers.', p: [-4, -15, 0, 1], eq: 'x^{3} = 15x + 4' },
  { year: 1770, when: '1770', name: 'Lagrange', what: 'Joseph-Louis Lagrange asks why the formulas work, and finds shuffles of the roots behind them all.', more: 'His method turns degree four into degree three. It turns degree five into degree six. In the same year Vandermonde reads a paper with like ideas.', ...FIFTH },
  { year: 1796, when: '30 March 1796', name: 'Gauss', what: 'Carl Friedrich Gauss, eighteen years old, finds that a regular polygon with 17 sides can be drawn with ruler and compasses.', more: 'He sorts the 16 complex solutions of x^{17} = 1 into halves, again and again.', p: [-1, ...new Array<number>(16).fill(0), 1], eq: 'x^{17} − 1 = 0' },
  { year: 1799, when: '1799', name: 'Ruffini', what: 'Paolo Ruffini publishes a proof that the general equation of degree five has no formula with roots.', more: 'There is a gap in it. Few people answer his letters, though Cauchy later praises him.', p: [1, -1, 0, 0, 0, 1], eq: 'x^{5} − x + 1 = 0' },
  { year: 1824, when: '1824', name: 'Abel', what: 'Niels Henrik Abel, in his early twenties, proves it and prints six pages at his own cost. A longer version follows in 1826.', more: 'So no single formula does for all quintics. Which single equations can be solved is still open.', p: [1, -1, 0, 0, 0, 1], eq: 'x^{5} − x + 1 = 0' },
  { year: 1829.4, when: 'May and June 1829', name: 'two papers sent in', what: 'Évariste Galois, 17 years old and still at school, sends two papers on equations to the Academy in Paris. Cauchy is to report on them.', more: 'No report on them is ever given. In July his father dies by his own hand, and Galois fails the entrance examination of the École Polytechnique for the second time.', tale: 'Cauchy is often said to have lost or ignored the papers. A letter of his from January 1830 says that he meant to present them.', ...FIFTH },
  { year: 1830.12, when: 'February 1830', name: 'the prize', what: 'Galois enters a new version for the Academy’s Grand Prize. The secretary, Fourier, takes it home, and dies in May.', more: 'The paper is not found among his things. The prize goes to Abel, who had died the year before, and to Jacobi.', ...FIFTH },
  { year: 1831.05, when: 'January 1831', name: 'the memoir', what: 'A third version. It gives the rule: an equation of prime degree that does not split can be solved with roots exactly when any two of its solutions give all the others.', more: 'Poisson reports in July that the argument is neither clear enough nor developed enough to judge. Galois is arrested at a protest that same month, and is in prison when the letter reaches him.', ...FIFTH },
  { year: 1832.41, when: '29 to 31 May 1832', name: 'the duel', what: 'On the night before a duel Galois writes a long letter to his friend Auguste Chevalier that sums up his results. He is shot the next morning and dies a day later, aged 20.', more: 'In a margin he writes that something needs completing and that he has no time.', tale: 'He is said to have written down the whole theory in that one night. His main results had been on paper for more than a year. Who shot him, and why, is still disputed.', ...FIFTH },
  { year: 1837, when: '1837', name: 'Wantzel', what: 'Pierre Wantzel proves that ruler and compasses cannot double a cube or cut every angle into three equal parts.', more: 'Both questions had been open for two thousand years. Each comes down to a cubic with no rational solution.', p: [-2, 0, 0, 1], eq: 'x^{3} = 2' },
  { year: 1846, when: '1846', name: 'Liouville', what: 'Joseph Liouville prints the papers of Galois, fourteen years after his death.', more: 'He had told the Academy in 1843 that the memoir is right.', ...FIFTH },
  { year: 1858, when: '1858', name: 'Hermite', what: 'Charles Hermite solves the general quintic after all, with functions that go beyond roots.', more: 'Kronecker finds another way in the same year.', p: [-1, 1, 0, 0, 0, 1], eq: 'x^{5} + x = 1' },
];
/** Highest degree with a formula, from the year on. */
const STEPS: [number, number][] = [[-2000, 2], [1535, 3], [1545, 4]];
// Time is squeezed: equal steps back from 1865 are equal ratios.
const squeeze = (y: number) => -Math.log(1 + (1866 - y) / 60);
const PARIS = [10, 13];
export function FourThousandYears() {
  const [k, setK] = useState(4);
  const [zoom, setZoom] = useState<'all' | 'paris'>('all');
  const [running, setRunning] = useRunning(false);
  const box = useRef<HTMLDivElement>(null);
  const clock = useRef(0);
  const z = useGlide(zoom === 'paris' ? 1 : 0, 5);
  const show = zoom === 'paris' ? MOMENTS.slice(PARIS[0], PARIS[1] + 1) : MOMENTS;
  const first = zoom === 'paris' ? PARIS[0] : 0;
  const at = clamp(k - first, 0, show.length - 1);
  const m = show[at];
  useSimLoop((dt) => { clock.current += dt; if (clock.current > 4) { clock.current = 0; setK(first + ((at + 1) % show.length)); } }, running, box);
  const roots = useMemo(() => polyRoots(m.p.map((c) => cx(c))), [m]);
  const place = (year: number, w: number) => {
    const far = (squeeze(year) - squeeze(-2000)) / (squeeze(1862) - squeeze(-2000));
    const near = (year - 1829) / 4;
    const s = far + (near - far) * z;
    return 20 + s * (w - 40);
  };
  const reach = 1.3 * Math.max(0.8, ...roots.map((r) => Math.hypot(r.re, r.im)));
  return (
    <DemoFrame>
      <div ref={box}>
        <Pair>
          <Panel title={zoom === 'paris' ? 'Paris, 1829 to 1832' : 'The highest degree with a formula'}>
            <Stage height={(w) => Math.min(390, Math.max(320, w))} label={`A time line. Chosen: ${m.when}, ${m.name}`} pointer={{ start: (x, y, w) => { let [b, d] = [-1, 40]; show.forEach((e, i) => { const q = Math.abs(place(e.year, w) - x); if (q < d) [b, d] = [i, q]; }); if (b >= 0) { setRunning(false); setK(first + b); } return null; }, move: () => {} }} draw={(ctx, w, h) => {
              const base = h - 46;
              const Y = (d: number) => base - ((d - 1) * (base - 40)) / 5;
              for (let d = 2; d <= 5; d++) { line(ctx, 0, Y(d), w, Y(d), INK.grid); label(ctx, `degree ${d}`, 6, Y(d) - 9, d === 5 ? INK.bad : INK.dim, 'left', SMALL); }
              const marks: [number, string][] = z > 0.5 ? [1829, 1830, 1831, 1832, 1833].map((y) => [y, String(y)]) : [[-1800, '1800 BC'], [0, '1'], [1000, '1000'], [1500, '1500'], [1700, '1700'], [1800, '1800'], [1850, '1850']];
              const tag = tags(ctx, w);
              for (const [y, t] of marks) { const x = place(y, w); if (x > -30 && x < w + 30) { line(ctx, x, 24, x, base, INK.grid); tag(t, x, base + 14, INK.dim, 'center'); } }
              STEPS.forEach(([y, d], i) => {
                const [a, b] = [place(y, w), i + 1 < STEPS.length ? place(STEPS[i + 1][0], w) : w];
                ctx.fillStyle = fade(INK.one, 0.16);
                ctx.fillRect(Math.max(0, a), Y(d), Math.max(0, b - Math.max(0, a)), base - Y(d));
                line(ctx, a, Y(d), b, Y(d), INK.one, 3);
                if (i) line(ctx, a, Y(d - 1), a, Y(d), INK.one, 3);
              });
              // From 1824 on it is certain that nothing will get to five.
              const wall = Math.max(0, place(1824, w));
              ctx.save();
              ctx.setLineDash([7, 5]);
              line(ctx, wall, Y(5), w, Y(5), INK.bad, 3);
              ctx.restore();
              line(ctx, 0, base, w, base, INK.axis, 1.5);
              show.forEach((e, i) => { const x = place(e.year, w); if (x < -10 || x > w + 10) return; disc(ctx, x, base, i === at ? 8 : 5, i === at ? INK.two : fade(INK.two, 0.65)); });
              const x = place(m.year, w);
              line(ctx, x, 24, x, base - 8, INK.two, 1.5, [3, 4]);
              ring(ctx, x, base, 12, INK.exact, 2);
              tag(m.name, x, 14, INK.two, 'center');
            }} />
          </Panel>
          <Panel title={<>Its equation: <span>{plainText(m.eq)}</span></>}>
            <Stage height={(w) => Math.min(390, Math.max(320, w))} label={`The solutions of ${plainText(m.eq)} in the plane of complex numbers`} draw={(ctx, w, h) => {
              const v = makeView(w, h, reach);
              drawGrid(ctx, v, { step: gridStep(reach) });
              const lines = m.p.length === 6 && zoom === 'paris';
              if (lines) roots.forEach((r, i) => roots.forEach((s, j) => { if (j > i) line(ctx, v.X(r.re), v.Y(r.im), v.X(s.re), v.Y(s.im), i === 0 && j === 1 ? INK.good : fade(MIST, 0.25), i === 0 && j === 1 ? 3 : 1); }));
              roots.forEach((r, i) => (roots.length <= 5 ? bead(ctx, v.X(r.re), v.Y(r.im), i, { r: 11 }) : disc(ctx, v.X(r.re), v.Y(r.im), 6, INK.one)));
            }} />
          </Panel>
        </Pair>
      </div>
      <Legend>
        <Key colour={INK.one}>highest degree with a general formula in roots</Key>
        <Key colour={INK.bad} dashed>degree five: proved impossible in 1824</Key>
        <Key dot colour={INK.two}>a moment. Tap one</Key>
      </Legend>
      <DemoControls>
        <OptionGroup aria-label="Stretch of time" value={zoom} onValueChange={(v) => { setZoom(v); setK(v === 'paris' ? PARIS[0] : 4); }} options={[{ value: 'all', label: 'Four thousand years' }, { value: 'paris', label: 'Three years of Galois' }]} />
        <LabeledSlider label="Moment" value={at + 1} displayValue={m.when} min={1} max={show.length} onValueChange={(v) => { setRunning(false); setK(first + v - 1); }} />
        <PlayButtons running={running} onToggle={() => setRunning(!running)} />
        <Callout><strong>{m.when}, {m.name}.</strong> {m.what}</Callout>
        <Rows>
          <Row name="And then">{m.more}</Row>
          {m.tale ? <Row name="Tale and papers">{m.tale}</Row> : null}
          {zoom === 'paris' ? <Row name="In the second picture">the five solutions of {plainText(m.eq)}. This one can be solved with roots, so any two solutions give the other three</Row> : null}
        </Rows>
        <DemoNote>Years are not evenly spaced here: the long quiet stretch is squeezed. Dates follow the MacTutor archive, and for Galois an article by Tony Rothman from 1982.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
