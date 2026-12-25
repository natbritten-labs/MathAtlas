import { cattleMultiple, herdReport, type HerdReport } from '@/lib/number-theory/pell';

/** Solves the whole cattle problem away from the page: the numbers have 206,545 digits. */
self.onmessage = () => (self as unknown as { postMessage: (m: HerdReport) => void }).postMessage(herdReport(cattleMultiple()));
