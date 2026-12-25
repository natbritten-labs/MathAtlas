/** Give every name in a source text a new one. A proof does not care what its parts are called. */
const KEEP = new Set(['theorem', 'def', 'inductive', 'axiom', 'example', 'match', 'with', 'fun', 'by', 'Prop', 'Type', 'intro', 'exact', 'apply', 'cases', 'induction', 'rw', 'rfl', 'constructor', 'left', 'right', 'exists', 'assumption', 'have', 'sorry', 'compute', 'zero', 'succ', 'inl', 'inr', 'refl', 'ih']);
const WORD = /[A-Za-z_][\w']*(?:\.[A-Za-z_]\w*)*/g;
/** Every name in the text gets a code, except words of the language and names that come from outside, listed in `fixed`. */
export function encode(source: string, fixed: ReadonlySet<string>, seed = 1): { text: string; codes: Map<string, string> } {
  const codes = new Map<string, string>();
  let state = seed * 7919 + 17;
  const code = () => {
    state = (state * 48271) % 2147483647;
    return `w${String(100000 + (state % 900000))}`;
  };
  const used = new Set<string>();
  const text = source
    .replace(/[ \t]*--.*$/gm, '')
    .replace(WORD, (w) => {
      if (KEEP.has(w) || fixed.has(w)) return w;
      let c = codes.get(w);
      if (!c) {
        do c = code();
        while (used.has(c));
        used.add(c);
        codes.set(w, c);
      }
      return c;
    })
    .replace(/\n{2,}/g, '\n')
    .trim();
  return { text, codes };
}
