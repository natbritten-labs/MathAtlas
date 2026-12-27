import { readdirSync } from 'node:fs';

// Most routes, component folders and suites differ only in punctuation/case.
const normalize = name => name.toLowerCase().replaceAll('-', '');
const suites = new Map(readdirSync('__tests__').map(name => [normalize(name), name]));
const aliases = {
  abcconjecture: 'abc', auctionsandmarketdesign: 'auctions', birchswinnertondyer: 'bsd',
  classicalmechanics: 'mechanics', collatzconjecture: 'collatz', complexanalysis: 'complex',
  computationalcomplexity: 'complexity', convexityandpolytopes: 'polytopes', cryptography: 'crypto', differentialcalculus: 'calculus',
  errorcorrectingcodes: 'codes', fermatslasttheorem: 'fermat', galoistheory: 'galois', goldbachconjecture: 'goldbach', coloringtheplane: 'coloring-plane',
  integralcalculus: 'calculus', vectorcalculus: 'calculus', diophantineapproximation: 'diophantine',
  hodgeconjecture: 'hodge', howcomputerswork: 'computers', howlanguagemodelswork: 'language-models', kakeyaconjecture: 'kakeya',
  knottheory: 'knots', langlandsprogram: 'langlands', partialdifferentialequations: 'pdes', pversusnp: 'pnp', pvsnp: 'pnp',
  poincareconjecture: 'poincare', prooftechniques: 'proofs', quantumfieldtheory: 'qft',
  ramseytheory: 'ramsey', reinforcementlearning: 'rl', riemannhypothesis: 'rh', riemann: 'rh',
  skolemproblem: 'skolem', theoryofcomputation: 'computation', thermodynamics: 'thermo',
  wavesandoptics: 'waves',
};

export function select(files) {
  const folders = new Set();
  const related = [];
  for (const file of files) {
    if (file.startsWith('scripts/pr-') || file === '.github/workflows/test.yml') folders.add('ci');
    if (/^(narrations\/|lib\/recorded-narrations\.json)/.test(file)) {
      folders.add('audio');
      folders.add('registry');
      continue;
    }
    if (!/\.[cm]?[jt]sx?$/.test(file)) continue;
    const [root, dir] = file.split('/');
    if (root === '__tests__' && suites.has(normalize(dir))) {
      folders.add(dir);
      continue;
    }
    if (!['app', 'components', 'lib', 'hooks'].includes(root)) continue;
    const key = normalize(dir.replace(/-config\.ts$/, ''));
    const suite = suites.get(Object.hasOwn(aliases, key) ? aliases[key] : key);
    if (suite && !['shared', 'ui', 'hooks', 'share'].includes(key)) folders.add(suite);
    else related.push(file);
    if (root === 'app' || file.endsWith('-config.ts') || file === 'lib/modules.ts') folders.add('registry');
  }
  return { folders, related };
}
