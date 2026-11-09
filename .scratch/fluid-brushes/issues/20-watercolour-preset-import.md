# 20: Watercolour preset import

**What to build:** An explicit option to adapt newly imported Krita `.kpp` presets to Velura watercolour fluid brushes. This makes a useful starting point from the source tip and compatible settings, not a faithful reproduction of Krita's appearance or simulation. Watercolour-named Krita presets can use the generic `paintbrush` engine, so neither names nor engine IDs are treated as a watercolour classifier.

Spec: the fluid brushes PRD in the design docs; design agreed in a grilling session on 2026-10-16. Prototype: branch `fluid-brushes/prototype` (not a source of foreign-preset mappings).

**Import flow.** An unchecked “Adapt Krita presets to watercolour” checkbox beside the existing import action applies to the selected batch. Brief help says that adaptation uses Velura fluid defaults, not the source simulation. Capture the choice for the batch and reset the checkbox after file selection; cancelling the picker leaves it unchanged. Ordinary import remains the default. The option applies only to `.kpp` presets using the already-supported `paintbrush` and `colorsmudge` engines. Unsupported engines remain unsupported. Companion assets keep their existing resolution rules, standalone PNG/GIMP tip imports are unchanged, and failures remain per-file rather than aborting successful imports in the batch.

**Adaptation contract.** First use the existing Krita translation and asset resolution. Preserve compatible translated tip, shape, spacing, scatter, grain, pigment flow, opacity, colour settings and dynamics. Replace wet/smudge mode with fluid mode and remove pickup-target dynamics; report those losses where present. Do not reinterpret pickup as water. Add only the five fluid values from Velura's built-in Watercolour wash: `water: 0.6`, `drying: 0.3`, `bleed: 0.7`, `edge: 0.4`, `granulation: 0.35`. These are documented Velura defaults, not inferred source parameters. Do not copy the wash's flow, shape or pressure dynamics over the source settings. Preserve the stored accumulation setting, which fluid ignores.

Preserve translated pigment flow exactly, including zero and low values. A pure blender becomes a water-only fluid brush, not an equivalent Krita blender; do not silently add pigment. Keep compatible imported brush grain, but never change document paper: the current document's simulation paper supplies absorption and granulation relief, not the imported grain.

**Reporting.** Each adapted brush gets a separate note: “Adapted to Velura watercolour using wash defaults; source appearance may differ.” Actual dropped or replaced settings remain listed separately, including wet/smudge behaviour and pickup dynamics where present. A zero-flow adaptation also says “Source lays no colour; adapted brush adds water only.” Never show an unqualified “Everything carried over” for an adapted brush.

**Blocked by:** none (the fluid brushes milestone, [14](14-architecture-document-catches-up.md), is done)

**Status:** done (implemented, reviewed and verified; [PR #117](https://github.com/nikhil-sharma-b/velura/pull/117) open to `dev`, CI green; branch `fluid-brushes/watercolour-preset-import`, implementation commit `e428f26`)

- [x] Design agreed and this ticket rewritten with acceptance criteria
- [x] The batch opt-in, help and reset/cancel behaviour match the import flow above; ordinary import is the default
- [x] Adaptation supports the existing Krita `paintbrush` and `colorsmudge` engines only; unsupported-engine refusal, companion asset resolution, standalone tip imports and per-file batch failures retain their existing behaviour
- [x] Compatible source settings and dynamics survive adaptation; wet mode and pickup-target dynamics are removed and reported, with no pickup-to-water remapping and no added wash dynamics
- [x] The five fluid values are exactly the documented wash defaults, without overwriting source flow, opacity, shape or other compatible settings; the result passes brush validation and has no conflicting medium
- [x] Translated pigment flow is preserved, including low flow and zero/disabled colour rate; zero-flow adaptations are reported as water-only rather than silently gaining pigment
- [x] Adaptation notes and actual losses are reported separately for each brush, and adapted imports never claim unqualified complete fidelity
- [x] Document paper, shipped brushes and previously imported brushes are unchanged; imported grain is retained where compatible without becoming simulation paper
- [x] A real, redistributable Krita watercolour `.kpp` fixture is committed with its upstream source, version/commit where available, licence and any required attribution; a synthetic fixture alone is not sufficient
- [x] Focused automated tests cover exact defaults, preserved settings and flow, removed wet/pickup behaviour, water-only adaptation, reporting, mixed-file batches and unchanged opt-out imports; synthetic cases may supplement the real fixture
- [x] A browser test imports the real fixture with adaptation enabled and paints through the fluid path; browser coverage also verifies the opt-in's default, reset and cancellation behaviour
- [x] The mapping table distinguishes preserved, defaulted and dropped settings, explains brush grain versus document paper, and records that appearance matching is not promised; the architecture document and fluid brushes PRD describe the implemented import option and its limits

**Verification:** typecheck, lint and formatting pass. The full local suite passes: 1,542 unit tests (including all 17 importer tests) and all 869 browser tests (12.5 minutes), including all seven brush-import browser tests. Standards and Spec code reviews against `4ce7217` report no substantive findings. [PR CI run 38882904543](https://github.com/nikhil-sharma-b/velura/actions/runs/38882904543) is green: static, unit, build, all eight browser shards and the required aggregate `ci` check pass. The scratch ticket is local/ignored, while implementation, fixture provenance and design documentation are committed. The PR is not merged.

**Not in this ticket, by decision:** other source formats or new Krita engines; name-based watercolour detection; faithful reproduction of another application's brush engine; per-file batch configuration; conversion of brushes already in the library; changes to shipped presets; an import-time painting preview or tuning UI; native Velura brush export/import ([29](29-brush-export-and-import-carry-fluid.md)). Artists tune the imported result in the existing brush editor. No screenshot match to Krita is required for acceptance.
