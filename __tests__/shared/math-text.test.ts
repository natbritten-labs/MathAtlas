import { describe, expect, it } from 'vitest';
import { fillMathText, parseMathText, type MathTextCanvas } from '@/lib/math-text';

const sub = (text: string) => ({ text, script: 'sub' as const });
const sup = (text: string) => ({ text, script: 'sup' as const });
const plain = (text: string) => ({ text, script: null });

describe('parseMathText', () => {
  it('leaves text without scripts alone', () => {
    expect(parseMathText('F(f) then G(f)')).toEqual([plain('F(f) then G(f)')]);
    expect(parseMathText('')).toEqual([]);
  });

  it('reads a single-letter subscript', () => {
    expect(parseMathText('η_A : A → G(F(A))')).toEqual([plain('η'), sub('A'), plain(' : A → G(F(A))')]);
  });

  it('takes a whole word as the subscript', () => {
    expect(parseMathText('Hom_Grp(F(S), G)')).toEqual([plain('Hom'), sub('Grp'), plain('(F(S), G)')]);
  });

  it('reads braced scripts, including nested braces', () => {
    expect(parseMathText('id_{F(A)}')).toEqual([plain('id'), sub('F(A)')]);
    expect(parseMathText('x_{a_{b}} + 1')).toEqual([plain('x'), sub('a_{b}'), plain(' + 1')]);
  });

  it('keeps thousands separators inside a numeric exponent', () => {
    expect(parseMathText('10^1,551 colourings')).toEqual([plain('10'), sup('1,551'), plain(' colourings')]);
    expect(parseMathText('2^10, then 3')).toEqual([plain('2'), sup('10'), plain(', then 3')]);
  });

  it('reads superscripts after letters and after brackets', () => {
    expect(parseMathText('(X^E)^E → X^E')).toEqual([
      plain('(X'), sup('E'), plain(')'), sup('E'), plain(' → X'), sup('E'),
    ]);
  });

  it('handles a subscript followed directly by a superscript', () => {
    expect(parseMathText('x_i^2')).toEqual([plain('x'), sub('i'), sup('2')]);
  });

  it('handles several scripts in one string', () => {
    expect(parseMathText('(β∘α)_A = β_A ∘ α_A')).toEqual([
      plain('(β∘α)'), sub('A'), plain(' = β'), sub('A'), plain(' ∘ α'), sub('A'),
    ]);
  });

  it('leaves a caret or underscore with nothing to attach to', () => {
    expect(parseMathText('_x')).toEqual([plain('_x')]);
    expect(parseMathText('a _b')).toEqual([plain('a _b')]);
    expect(parseMathText('x_')).toEqual([plain('x_')]);
    expect(parseMathText('x_{open')).toEqual([plain('x_{open')]);
  });

  it('drops the brackets around a bracketed script', () => {
    expect(parseMathText('e^(−x²)')).toEqual([plain('e'), sup('−x²')]);
    expect(parseMathText('2^(o(n)) steps')).toEqual([plain('2'), sup('o(n)'), plain(' steps')]);
    expect(parseMathText('lim_(r→0) f')).toEqual([plain('lim'), sub('r→0'), plain(' f')]);
    expect(parseMathText('x^(2/3')).toEqual([plain('x^(2/3')]);
  });

  it('keeps the brackets of a derivative order', () => {
    expect(parseMathText('f^(n)(a)')).toEqual([plain('f'), sup('(n)'), plain('(a)')]);
    expect(parseMathText('y^(4)')).toEqual([plain('y'), sup('(4)')]);
  });

  it('reads signed and decimal scripts', () => {
    expect(parseMathText('g^-1 h')).toEqual([plain('g'), sup('-1'), plain(' h')]);
    expect(parseMathText('r^−2')).toEqual([plain('r'), sup('−2')]);
    expect(parseMathText('n^2.81.')).toEqual([plain('n'), sup('2.81'), plain('.')]);
    expect(parseMathText('x^2.')).toEqual([plain('x'), sup('2'), plain('.')]);
  });

  it('stops a subscript at a Unicode superscript character', () => {
    expect(parseMathText('8πγℓ_P² Σ')).toEqual([plain('8πγℓ'), sub('P'), plain('² Σ')]);
    expect(parseMathText('D = f_xx f_yy − f_xy²')).toEqual([
      plain('D = f'), sub('xx'), plain(' f'), sub('yy'), plain(' − f'), sub('xy'), plain('²'),
    ]);
    expect(parseMathText('x_n²ₖ')).toEqual([plain('x'), sub('n'), plain('²ₖ')]);
  });

  it('lets an exponent keep its own Unicode subscripts', () => {
    expect(parseMathText('X^m₂ then Z^m₁')).toEqual([plain('X'), sup('m₂'), plain(' then Z'), sup('m₁')]);
    expect(parseMathText('2^ℵ₀ = 𝔠')).toEqual([plain('2'), sup('ℵ₀'), plain(' = 𝔠')]);
    expect(parseMathText('x^n²')).toEqual([plain('x'), sup('n'), plain('²')]);
  });

  it('raises the whole of an asymptotic exponent', () => {
    expect(parseMathText('no 2^o(n) algorithm')).toEqual([plain('no 2'), sup('o(n)'), plain(' algorithm')]);
    expect(parseMathText('k^Θ(k)')).toEqual([plain('k'), sup('Θ(k)')]);
    expect(parseMathText('N = 2^(K^Ω(1))')).toEqual([plain('N = 2'), sup('K^Ω(1)')]);
    expect(parseMathText('n^O(log n) + 1')).toEqual([plain('n'), sup('O(log n)'), plain(' + 1')]);
  });

  it('does not pull a following argument into other scripts', () => {
    expect(parseMathText('f^n(x)')).toEqual([plain('f'), sup('n'), plain('(x)')]);
    expect(parseMathText('GL_n(R)')).toEqual([plain('GL'), sub('n'), plain('(R)')]);
    expect(parseMathText('x_o(1)')).toEqual([plain('x'), sub('o'), plain('(1)')]);
  });

  it('leaves snake_case identifiers alone', () => {
    expect(parseMathText('user_id')).toEqual([plain('user_id')]);
    expect(parseMathText('vertical_tangent at 0')).toEqual([plain('vertical_tangent at 0')]);
    expect(parseMathText('set max_depth = 3')).toEqual([plain('set max_depth = 3')]);
  });

  it('still reads subscripts on short symbols and capitalised names', () => {
    expect(parseMathText('refl_a')).toEqual([plain('refl'), sub('a')]);
    expect(parseMathText('d_min = 3')).toEqual([plain('d'), sub('min'), plain(' = 3')]);
    expect(parseMathText('Hom_Set(S, U)')).toEqual([plain('Hom'), sub('Set'), plain('(S, U)')]);
    expect(parseMathText('log_2(n)')).toEqual([plain('log'), sub('2'), plain('(n)')]);
    expect(parseMathText('max_{ij} a')).toEqual([plain('max'), sub('ij'), plain(' a')]);
  });

  it('never drops or reorders characters other than the markers', () => {
    const source = 'μ_X : ((X×S)^S × S)^S → (X×S)^S,  μ(f) = (λ s. let (g,s′) = f(s) in g(s′))';
    const joined = parseMathText(source).map((s) => s.text).join('');
    expect(joined).toBe(source.replace(/[_^]/g, ''));
  });
});

describe('fillMathText', () => {
  function fakeCanvas(align: CanvasTextAlign = 'left') {
    const calls: { text: string; x: number; y: number; font: string }[] = [];
    const ctx: MathTextCanvas = {
      font: '600 12px sans-serif',
      textAlign: align,
      // Every character is as wide as half the current font size.
      measureText(text: string) {
        return { width: text.length * (parseFloat(/([\d.]+)px/.exec(this.font)![1]) / 2) };
      },
      fillText(text: string, x: number, y: number) {
        calls.push({ text, x, y, font: this.font });
      },
      strokeText() {},
    };
    return { ctx, calls };
  }

  it('passes plain text straight through', () => {
    const { ctx, calls } = fakeCanvas();
    fillMathText(ctx, 'slope = 2', 10, 20);
    expect(calls).toEqual([{ text: 'slope = 2', x: 10, y: 20, font: '600 12px sans-serif' }]);
  });

  it('draws a subscript smaller and lower, then carries on at the baseline', () => {
    const { ctx, calls } = fakeCanvas();
    fillMathText(ctx, 'f_x = 2', 10, 20);
    expect(calls.map((c) => c.text)).toEqual(['f', 'x', ' = 2']);
    expect(calls[1].font).toBe('600 9px sans-serif');
    expect(calls[1].y).toBeGreaterThan(20);
    expect(calls[2].y).toBe(20);
    expect(calls[1].x).toBe(16);
    expect(calls[2].x).toBe(16 + 4.5);
  });

  it('raises a superscript', () => {
    const { ctx, calls } = fakeCanvas();
    fillMathText(ctx, 'e^(−x²)', 0, 20);
    expect(calls.map((c) => c.text)).toEqual(['e', '−x²']);
    expect(calls[1].y).toBeLessThan(20);
  });

  it('honours centre and right alignment and restores the context', () => {
    for (const [align, start] of [['center', 100 - 11.25], ['right', 100 - 22.5]] as const) {
      const { ctx, calls } = fakeCanvas(align);
      fillMathText(ctx, 'a_T =', 100, 0);
      expect(calls[0].x).toBeCloseTo(start);
      expect(ctx.textAlign).toBe(align);
      expect(ctx.font).toBe('600 12px sans-serif');
    }
  });
});
