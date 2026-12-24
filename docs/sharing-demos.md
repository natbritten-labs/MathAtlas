# Sharing a demo

A lesson's navigation button shares the canonical lesson. **Share settings** under a demo copies a URL or opens the system share sheet. Opening that URL locates the section, waits for the demo to mount, and applies the controls once. The recipient can keep exploring.

## Shared controls

Inside `DemoFrame`, use `LabeledSlider`, `OptionGroup`, and `ToggleButton`. They register automatically. Use stable labels, option order and explicit setters. Use an action button for one-off commands. A frame without registered settings has no share action.

The fragment stores a version, section index, demo identifier and up to 32 numeric values. Options use indices. The automatic identifier fingerprints the heading, frame position and control keys. Changing the lesson layout or controls can invalidate older links. Conditional controls, changing bounds and randomized simulations may prevent an exact replay.

## Custom views

For a canvas or a custom panel outside DemoFrame, place one DemoShare directly inside the element to scroll to. Give it a stable name unique within the lesson and list the fields in a fixed order.

```tsx
import { DemoShare } from '@/components/shared/DemoShare';
import { choice, numeric } from '@/lib/share/demo';

<DemoShare name="wave" fields={() => [
  numeric('frequency', frequency, 1, 40, setFrequency),
  choice('shape', shape, ['sine', 'triangle'] as const, setShape),
]} />
```

Use lowercase letters, digits and hyphens in the name. Change the name if the field order or meanings change. For an existing DemoFrame, a descendant can call useDemoField with a numeric or choice field to include a custom setting.

Treat fragments as public, untrusted input. Share only public demo parameters. Bound computational costs and validate integer counts. Never use callbacks that submit data or trigger external actions. Free text, uploaded data, animation time, camera positions and random seeds are excluded unless a demo explicitly models a safe numeric setting. Test a round trip from a fresh page with nondefault values.

## Embedding a visualization

Choose **Embed** beneath a lesson demo. The preview is interactive. If the demo supports **Share settings**, the dialog captures those fields when it opens. Uncheck **Use current settings** to start from the defaults. Other demos start from their lesson defaults. **Show controls** is available for the shared control panel. Custom controls stay with the visualization.

Paste the iframe into a site that allows HTML embeds. Its width follows the container. Adjust the height in the snippet if needed.

### Measuring adoption in Vercel Web Analytics

| Custom event | Counted when | Properties |
| --- | --- | --- |
| Embed Dialog Opened | A reader opens the dialog | demo |
| Embed Code Copied | The clipboard confirms a successful write | demo |
| Embed View | An embedded viewer mounts outside the preview | demo, host |
| Embed Lesson Clicked | Someone follows the full lesson link in that viewer | demo, host |

Compare copies per open by demo, and lesson clicks per view by demo or referring hostname. Both are event ratios. Repeat actions count, and a copy does not prove a site published an embed. Manual copies from the text box are unmeasured. Preview and standalone visits are excluded from the two iframe events. Missing referrers appear as `unknown`. These events omit the referrer path, query, demo settings and copied HTML.

### How discovery works

The build reads self-closing demo components in `app/<module>/<lesson>/page.tsx`. The Next loader adds a `DemoSlot` around each placement. The catalogue generator uses the same parser to create lazy imports under `lib/generated-embeds/`. Restart the dev server after adding or renaming a demo, or run `node scripts/generate-embeds.mjs`. Generated files stay out of git.

- Import demos from `@/components/` and render them as self-closing JSX with self-contained props. This works inside a lazy wrapper or a section's demo prop. For server data, follow the PageRank example in the embed route.
- Use a distinct local component name for each demo in a lesson. The module, lesson and local name determine its public URL. Keep them stable. The original curated URLs remain supported.
- Add self-closing prose helpers to the exclusion list in `scripts/lesson-demos.cjs`. A static illustration or a lesson link should never become an embed.
- Check the lesson button, preview, standalone route and lesson link. Only embed routes should allow framing.
