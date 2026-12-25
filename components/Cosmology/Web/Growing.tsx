/** Says how far the boxes behind a picture have come. Lies over the picture, whose holder must be `relative`. */
export function Growing({ progress, ready }: { progress: number | null; ready: boolean }) {
  if (progress === null) return null;
  return (
    <div className={`pointer-events-none absolute inset-x-0 z-10 flex flex-col items-center gap-2 ${ready ? 'top-9' : 'top-1/2 -translate-y-1/2'}`}>
      <span className="rounded bg-black/60 px-2 py-0.5 text-xs text-slate-200">{ready ? 'Growing' : 'Growing 13.8 billion years of structure'}: {Math.round(100 * progress)}%</span>
      <span className="h-1 w-40 overflow-hidden rounded bg-slate-700"><span className="block h-full bg-cyan-400" style={{ width: `${100 * progress}%` }} /></span>
    </div>
  );
}
