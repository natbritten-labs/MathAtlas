export const bandsOk = (v: ArrayLike<number>): boolean => Array.from(v).every(Number.isFinite);
