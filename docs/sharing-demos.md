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

Choose **Embed** beside **Share settings** on a supported demo. Set the theme and whether to show the control panel. The preview is interactive, but the starting values come from the lesson when you open the dialog. Uncheck **Use current settings** for the demo defaults. Copy the iframe into a site that allows HTML embeds. Its width follows the container. Adjust the height in the snippet if needed.

### Adding another demo

1. Choose a self-contained component that renders a single `DemoFrame` with shareable fields. Keep the controls inside `DemoControls` so they can be hidden without unmounting the fields.
2. Add a stable ID, title, module and lesson in `lib/share/embeds.ts`, then map the ID to a lazy import in `app/embed/[id]/models.ts`. Use the same ID as the frame's `embedId`. Keep published IDs stable so other sites' snippets keep working.
3. Check the copied snippet at phone and desktop widths on a different origin. Verify the initial settings, both themes, hidden controls and lesson link. Only the embed routes should allow framing.

Embedded views report the demo ID and referring hostname to Vercel Analytics. Missing referrers appear as unknown. The dialog preview skips the custom view event.
