import { ECON } from '@/components/shared/economicsPalette';

/**
 * The Finance colour code, the same in every lesson. It extends the economics palette: interest
 * rates violet, inflation rose, actual data pale slate and reference or "what if" lines pale gold.
 *  - stocks and the share price, the module's accent:  purple
 *  - bonds and loans outstanding:                       sky blue
 *  - cash, gains, money in hand:                        emerald
 *  - interest paid, options:                            orange
 *  - losses:                                            rose
 */
export const FIN = {
  background: ECON.background,
  grid: 'rgba(148, 163, 184, 0.14)',
  axis: 'rgba(203, 213, 225, 0.55)',
  dim: 'rgba(203, 213, 225, 0.75)',
  text: ECON.text,
  stock: '#c084fc',
  bond: '#38bdf8',
  cash: '#34d399',
  option: '#fb923c',
  interest: '#fb923c',
  loss: '#fb7185',
  inflation: ECON.inflation,
  actual: ECON.actual,
  model: ECON.counterfactual,
  pink: '#f472b6',
};
