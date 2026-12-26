import { serve, type Ask, type TunnelRunner } from '@/lib/cellular-automata/wind-tunnel';

let runner: TunnelRunner | null = null;
self.onmessage = (e: MessageEvent<Ask>) => {
  const out = serve(runner, e.data);
  runner = out.runner;
  if (out.frame) self.postMessage(out.frame);
};
