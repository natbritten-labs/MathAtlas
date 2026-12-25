/** Four sudokus dug out by the solver in this folder. A test checks that each has exactly one solution. */
export const SUDOKUS = {
  gentle: { name: 'Every step is forced', cells: '000002000050004910036090000520000790000206000078000031000080560091700020000400000' },
  steady: { name: 'Forced, with fewer openings', cells: '000901007100054300009000000210700000003000040800500030300820000000000400056000090' },
  sly: { name: 'A few steps, then stuck', cells: '002005009750000000400070010000007000009800037080300020031080000000000002000400096' },
  hard: { name: 'Nothing is forced', cells: '100600000059000000470009000000100050513007800090800200000000064080700003000003100' },
} as const;
export const cellsOf = (text: string): number[] => [...text].map(Number);
