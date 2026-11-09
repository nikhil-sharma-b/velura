# 05: Selected segments become lines or curves

**What to build:** A segment is selected when both its end nodes are selected (including a closed path's last-to-first segment). Make line (`Shift+L`) removes the segment's facing handles so it is straight. Make curve (`Shift+U`) gives a straight segment handles at a third and two thirds of its chord so it can be bent. Each is a palette entry and a hint-bar button, disabled when no segment is selected. One undo step each.

**Blocked by:** 02

**Status:** done (66ab171)

- [x] Shift+L / Shift+U, palette entries, hint buttons with correct disabled state
- [x] Closed-path wrap segment handled
- [x] Unit tests for both conversions
