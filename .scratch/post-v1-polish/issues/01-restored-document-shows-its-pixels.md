# 01: A reopened document shows the pixels it was saved with

**What to build:** Reopening a document renders every stroke that was in it when it was closed.

Today a document can be saved whose recorded pixel surfaces are keyed to an identifier that no layer in the saved structure refers to. The layer restores empty while its tiles stay in storage, so the artwork is present on disk and invisible on screen. The artist sees a blank canvas and has no way to tell that the work still exists.

Observed in a real local document (trimmed, from the stored manifest — this is evidence, not a schema to copy):

```json
{
  "structure": { "layers": [{ "id": "layer-21" }], "activeLayerId": "layer-21" },
  "surfaces":  [{ "surfaceId": "layer-23", "tiles": [{ "x": 0, "y": 0 }] }]
}
```

A lead, not a conclusion: the session that produced this added a layer, painted, and later undid past the point where that layer was created. Undo and redo across a layer-creating operation is the first place to look for how the structure and the surface store come to disagree. Confirm the mechanism before fixing it — the identifiers above are the symptom, and the cause has not been proven.

Also observed and deliberately **out of scope** here: that document's storage held about a thousand tile blobs while its manifest referenced one. Whether unreferenced tiles are ever reclaimed is a storage-quota question worth its own ticket.

**Blocked by:** None (can start immediately)

**Status:** done (b0d1f4f)

- [x] A document whose layers were added, painted on, and then undone past reopens showing the strokes that survived the undo
  - Note: covered only by the unit test `undo racing a stroke` in `tests/unit/history.test.ts`, which forces the race by recording the stroke from inside the tile store's settle. The race depends on GPU readback timing, so there is no end-to-end browser test of add layer → paint → undo → reopen. The test proves a real path to the observed manifest, not that it was the field session's exact path.
- [x] Saving cannot record a pixel surface that no layer in the same saved structure refers to; an attempt to fails loudly in development rather than silently on the artist's next open
- [x] A regression test reproduces the divergence through the path that causes it, and fails without the fix
- [x] A document already saved in the broken state renders its pixels again when opened, rather than leaving them stranded in storage

**Resolution:**

- **Cause:** `history.settle()` drained the recording queue, then awaited the tile store without checking the queue again. A stroke whose readback finished in that gap was recorded after undo had popped "add layer". The fix rechecks the queue after every wait.
- **Second path, found by the save guard:** recording still queued when `history.clear()` ran landed afterwards, under the replaced document's layer ids. This happened when a stored document opened at a different size. A generation counter now drops that recording.
- **Save guard:** `savedStructure` throws in development. In production it gives the stranded pixels a layer.
- **Recovery:** opening, importing and version restore adopt stranded surfaces as a "Recovered layer" on top.
- **Known gaps:**
  - A stranded mask comes back as a raster layer.
  - A stranded id that matches a group id is not guarded against.
  - In development every save fails until reload once pixels are stranded.
  - The engine reads `process.env.NODE_ENV` directly.
