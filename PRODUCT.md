# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Working professional illustrators who paint digitally and move between machines (a desktop at home, a laptop while travelling, a borrowed computer). They are finishing commissioned and portfolio pieces, and they judge Velura against Procreate, Photoshop and Fresco. Target setup: a desktop browser with a stylus.

## Product Purpose

Velura is a professional raster painting app that runs in the browser and keeps work in the cloud. Open a link on any machine with a WebGPU browser, sign in with an emailed code, and every document, layer and brush is there as it was left. Visitors can paint before signing in, and that work carries into the account they create.

Success means an artist can finish a real piece in it, not just try it: strokes land under the pen with no perceptible lag, blending looks like paint, and nothing is lost moving between machines.

Current stage: a personal/portfolio build. There is no public launch, pricing or user base yet.

## Positioning

A real painting tool that is not tied to one machine. Native tools are capable but keep work on one device. Browser tools travel but are toys. Velura aims to be both capable and portable: brushes driven by modulator curves, layers with groups, masks, clipping and every blend mode, 16-bit float linear-light compositing, and tiled cloud documents that sync.

## Operating Context

- Long, focused painting sessions where the canvas fills the viewport and gets almost all the attention.
- Stylus input with pressure, tilt and twist; keyboard shortcuts and a command palette for speed; Zen mode to hide the interface.
- A document library (thumbnail grid), the studio (canvas, tools, layers, colour, brush editor), and read-only share links that show a static rendered image.
- Unsupported browsers get a page explaining what is missing, not a cut-down editor.

## Capabilities and Constraints

- V1: brush engine with textured tips, paper grain and a modulator graph edited in a full brush editor; layers, groups, masks, clipping and blend modes; perceptual colour picker, hex entry, palettes; pan/zoom/rotate/flip; email-code auth; cloud documents.
- V2: selections, transform, rulers/guides/stroke assist, filters, vector layers with SVG export, command palette, user-defined keybinds, Zen mode, preferences.
- Further milestones: brush library, live and fluid brushes, smudge, node tool, sharp zoom.
- WebGPU only, with no fallback. Canvas capped at 8192×8192. Desktop is the target; iPad-specific work is out of scope.
- Stack: Next.js 16 App Router, React 19, shadcn/ui (Radix), Tailwind, Phosphor icons, Convex (data and auth), Cloudflare R2 (tiles). Bun is the package manager. Specs live in `docs/design/`.
- Out of scope for now: PSD interop, realtime collaboration, animation.

## Brand Commitments

- Name: Velura.
- The canvas comes first and the interface recedes. The UI must stay out of the painting's way.
- No other visual identity is fixed. The studio/app-redesign work decides it.

## Evidence on Hand

- Product specs: `docs/design/prd*.md`, `docs/design/architecture.md`, `docs/design/benchmark.md`.
- No testimonials, customers, users, press or pricing exist. Do not invent any.

## Product Principles

1. An instrument, not a demo. Every decision is tested against whether a pro could finish a piece with it.
2. The painting owns the screen. The interface earns each pixel it takes and gets out of the way on request.
3. What you see is what you export. The canvas, thumbnails and exports have to match.
4. Your work follows you. No machine is special, and nothing gets lost along the way.
5. Fast to reach, deep when needed. Quick adjustments happen mid-stroke, and full control sits one step away.
