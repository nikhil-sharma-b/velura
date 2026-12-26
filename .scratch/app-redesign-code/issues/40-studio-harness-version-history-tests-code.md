# 40: Browser tests for version history in the studio

**What to build:** Version history can be tested in the real studio without an account. A harness page mounts the studio on the in-memory cloud the engine tests already use, and browser tests drive the history panel through it, so the redesign can rebuild the top bar and the panel without breaking them unseen.

**Blocked by:** 16 (studio chrome split)

**Status:** done: branch `app-redesign-code/studio-harness-version-history-tests`

- [x] A second harness page mounts `CanvasHost` with a document and a fake cloud, on the Vite server the browser tests already start (port 3101). Nothing is added under `app/`, and the page needs no Convex URL, so it runs in CI
- [x] The fake cloud moves out of `tests/harness/main.ts` into its own module that both pages use; the specs that use it today pass unchanged
- [x] The history button opens the panel; after a sync the panel lists Now and the earlier version
- [x] Previewing a version shows it on the canvas; Back to now, and closing the panel, each bring the current painting back
- [x] Restoring a version keeps it on the canvas and closes the panel; with the cloud failing, the panel stays open and says it was restored on this device
- [x] A version that fails to open says so and leaves the canvas as it was
- [x] History and colour give way to each other: opening colour during a preview takes the preview back first, and while a version is still opening neither the history button nor the colour button closes the panel
- [x] Signed out, the studio has no history button
- [x] Tests find controls by role and name and check the canvas by its pixels, not by layout, so 19 and 34 change how the panel is reached and worded, not what is checked

## Notes

A throwaway page on 2026-12-26 mounted the studio this way and opened the panel. It needed two things the harness does not have yet: Vite has to resolve the `@/` alias, and `next/link` in the top bar reads `process.env`, which has to exist in the page. Tailwind already works there through the PostCSS config.

`tests/browser/version-restore-points.spec.ts` covers what the engine does with restore points. These tests cover the panel and the canvas host around it, so they do not repeat retention or tile checks.

Writing the tests found that a version which could not be opened, being out of reach or thinned out since the panel listed it, said nothing at all: the engine throws there, and the panel only looked for `false`. The panel now says so.

The spec stops the page's animations. While a step runs the panel shows a spinner, and in software rendering each of its frames redraws the page, which held up the readback the restore was waiting for by up to a minute with five tests at once. Tests that wait on a sync in the studio need the same.
