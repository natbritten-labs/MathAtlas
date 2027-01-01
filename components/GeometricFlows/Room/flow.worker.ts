/** Lets a line flow to its end, out of the way of the page */
import { flowLine, type Flow, type Line } from '@/lib/geometric-flows/agate';

const world = self as unknown as { onmessage: (e: MessageEvent<Line>) => void; postMessage(m: Flow, t: Transferable[]): void };
world.onmessage = ({ data }) => {
  const flow = flowLine(data);
  world.postMessage(flow, [flow.lines, flow.times, flow.lengths, flow.areas, flow.bends].map((a) => a.buffer as ArrayBuffer));
};
