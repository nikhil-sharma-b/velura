# 11: Export, share link and versions

**What to build:** Exporting files, creating and copying a share link, and browsing and restoring versions.

**Blocked by:** 02

**Status:** done

- [x] Frames live in `design.figcraft` on a page named for this ticket, at 1440×900 (plus 1280 wide where layout changes)
- [x] Uses only the foundations from ticket 01 (colours, type, spacing, icons, tooltip, paper fade, motion); anything new is added to the foundations page first
- [x] Icons are Phosphor Light (or custom drawn to its rules) and every icon-only control shows a tooltip with name and shortcut
- [x] No layout shift: opening, closing or changing state never moves the canvas or neighbouring controls
- [x] Every state is drawn: default, hover, focus, active, disabled, empty, loading and error where they apply (default, hover, focus, disabled, loading and error drawn here; the rest drawn in 27)
- [x] Export: format, size, progress, done
- [x] Share link: create, copy, revoke
- [x] Versions: list, preview, restore, confirm

## Design decisions

- Page "Studio — export, share & versions": 11a PNG, 11b JPEG with quality (Export hovered), 11c exporting, 11d done, 11e failed, 11f not shared, 11g link copied, 11h revoke confirm, 11i version list, 11j preview, 11k restore confirm, 11l loading, 11m a version failed to open. Behaviour note at x 3080.
- One "Share & export" card from the top-right Export button, with Export and Share link tabs. Sharing in the studio is new: today it lives only in the library.
- Format names, descriptions and error copy are the code's (`export-dialog.tsx`, `version-panel.tsx`). Size (½× / 1× / 2×) is new.
- Version history opens from the sync icon as a left panel; preview uses a top bar with Back to now and Restore this version; restore confirms with the foundations confirm dialog.
- Foundations, Controls → "Export, share & versions (ticket 11)": option row with radio, segmented control, progress bar, version row, floating bar.
- Card and panel keep their size at 1280, so there are no 1280 frames.
