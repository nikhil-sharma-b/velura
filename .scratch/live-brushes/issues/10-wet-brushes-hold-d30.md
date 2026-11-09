# 10: Wet brushes hold D30

**What to build:** A wet brush keeps up with the pen at any size the artist can set. A wet dab costs a neighbourhood copy and a draw, and does not batch the way stamps do, where thousands share one draw. Measure it against D30 (120 fps at 8192², under 10 ms pointer to pixel) and fix what misses. The bench gains a wet sweep beside the smudge sweep: a 64 px and a 512 px brush, with and without heavy pickup, on a small and a large document, against painting the same strokes dry. If the large brush misses the bar, the spacing floor for wet brushes rises; the bar does not drop.

Spec: the live brushes PRD in the design docs.

**Blocked by:** [07](07-brush-reservoir.md)

**Status:** done

- [x] The bench has a wet sweep reporting frame time and pointer-to-pixel latency
- [x] Results are recorded in the benchmark document beside the smudge results
- [x] A wet stroke's opening frame costs no more on an 8192² document than on a small one
- [x] A 64 px wet brush holds D30 at 8192²
- [x] A 512 px wet brush holds D30 at 8192², or the wet spacing floor is raised until it does and the floor is recorded in the architecture document
- [x] No pixel is read back and nothing is allocated per dab while the pen is down, beyond the sanctioned cancel-page growth
- [x] Smudge's recorded results do not regress

**Not in this ticket, by decision:** re-measuring on a 120 Hz display, which follows the existing note in the benchmark document.

**Outcome:** The cost of a wet dab is the dab (a tenth to a sixth of a millisecond, mostly render-pass overhead), not its pixels, so the miss was a small brush at close spacing and not the large brush. The wet spacing floor rose from one pixel to four, or a sixteenth of the dab's radius where that is more, blenders included. All four built-in wet brushes are now held at four pixels. Pen-to-pixel under 10 ms is arithmetic from a 75 Hz panel (about 9.6 ms at the floor), as for the dry brush; the 120 Hz run decides it. Measured on the pigment model (11), which merged mid-ticket. Smudge's own floor is [19](19-smudge-spacing-floor.md).
