/**
 * One semantic palette for the economics modules' charts, so a reader can
 * rely on it across them: demand is always sky blue, supply always orange,
 * consumer surplus a soft blue, producer surplus a soft orange, deadweight
 * loss rose, tax revenue violet, and the market price a pale gold line.
 * Charts sit on the same dark panel as the math modules' canvases.
 *
 * Macroeconomic series have their own fixed colours: output teal, potential
 * output a pale dashed slate, inflation rose, unemployment amber, interest
 * rates violet, money emerald, recessions a grey band, and any
 * counterfactual or rule-based path pale gold against the white of the
 * actual data. Aggregate demand and supply reuse demand blue and supply
 * orange.
 */
export const ECON = {
  background: '#0a0a1a',
  demand: '#38bdf8',
  supply: '#fb923c',
  equilibrium: '#fde68a',
  price: '#fde68a',
  consumerSurplus: 'rgba(56, 189, 248, 0.28)',
  producerSurplus: 'rgba(251, 146, 60, 0.28)',
  deadweightLoss: 'rgba(244, 63, 94, 0.38)',
  deadweightLossLine: '#f43f5e',
  revenue: 'rgba(167, 139, 250, 0.35)',
  revenueLine: '#a78bfa',
  shortage: '#f43f5e',
  glut: '#34d399',
  budget: '#c084fc',
  indifference: '#f0abfc',
  marginalCost: '#2dd4bf',
  averageCost: '#34d399',
  marginalRevenue: '#f472b6',
  profit: 'rgba(52, 211, 153, 0.30)',
  loss: 'rgba(244, 63, 94, 0.30)',
  output: '#2dd4bf',
  potential: 'rgba(203, 213, 225, 0.7)',
  inflation: '#fb7185',
  unemployment: '#fbbf24',
  rate: '#a78bfa',
  money: '#34d399',
  recession: 'rgba(148, 163, 184, 0.16)',
  actual: '#e2e8f0',
  counterfactual: '#fde68a',
  muted: 'rgba(148, 163, 184, 0.65)',
  text: 'rgba(226, 232, 240, 0.92)',
};
