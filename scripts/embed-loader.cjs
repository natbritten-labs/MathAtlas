// Use the same identities as the standalone catalogue without maintaining a
// second copy of every lesson or adding a wrapper to thousands of source sites.
// eslint-disable-next-line @typescript-eslint/no-require-imports -- Turbopack loads this module as CommonJS
const { identify } = require('./lesson-demos.cjs');
module.exports = function (source) {
  const demos = identify(this.resourcePath, source);
  if (!demos.length) return source;
  for (const { id, start, end, jsx } of demos.reverse()) {
    source =
      source.slice(0, start) + '<AtlasDemoSlot id="' + id + '">' + jsx + '</AtlasDemoSlot>' + source.slice(end);
  }
  // Append the import to preserve the "use client" directive and line numbers.
  return source + "\nimport { DemoSlot as AtlasDemoSlot } from '@/components/shared/DemoSlot';\n";
};
