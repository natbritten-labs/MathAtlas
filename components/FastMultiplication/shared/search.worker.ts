import { SearchRun, type SearchStart } from './search';

let run: SearchRun | null = null;
let going = false;
let tag = '';

function tick() {
  if (!run || !going) return;
  (self as unknown as Worker).postMessage({ tag, report: run.slice(200) });
  setTimeout(tick, 0);
}

self.onmessage = ({ data }: MessageEvent<{ type: 'start'; start: SearchStart; seed: number; tag: string } | { type: 'pause' } | { type: 'resume' }>) => {
  if (data.type === 'start') {
    run = new SearchRun(data.start, data.seed);
    tag = data.tag;
    if (!going) {
      going = true;
      tick();
    }
  } else if (data.type === 'pause') going = false;
  else if (!going) {
    going = true;
    tick();
  }
};
