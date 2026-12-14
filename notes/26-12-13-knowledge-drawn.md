# A knowledge graph drawn — L0 drawing for `<wity-knowledge>`

Date: 2026-12-13

## Why

A chain of thought is a `<wity-knowledge>` document, as a composition is a `<wity-scene>` (26-08-29). The composition
stack draws any scene with pure packages — `scene-page` (2D), `scene-three` (3D): a scene in, markup out, no DOM, no
framework — and every kind (design, video, slides, quest) and every surface (the studios, exhibit, the players) is a
thin layer over them. The knowledge stack has the model (`graph-headless`), time (`graph-player`), geometry and DOM
bindings (`graph-ui-compute`), but nothing that draws a knowledge graph. So each kind drew itself, and each surface
again:

| Kind | Drawn by | Framework |
|---|---|---|
| thought map | `ideation-ui` (one copy since 2026-12-13; two forks before) | Muffin, Tailwind |
| thoughtbook | wity-app `content-card.js`, and again the notebook viewer `read-only-card.js` | each app's |
| system map | `system-ui` painter, wrapped twice (wity-app `system-renderer.js`, viewer `system-embed.js`) | mixed |
| workbook | `workbook-ui` | none |

## Layers

| Layer | Composition | Chain of thought |
|---|---|---|
| L0 model | scene-core | graph-headless |
| L0 time | scene-player | graph-player |
| **L0 drawing (pure)** | scene-page, scene-three | **graph-markup** (new) |
| **L0 mounting (DOM, no framework)** | each studio / player | **graph-ui-compute `mountGraph`** (new) |
| kinds | the same scene drawn differently | own abstractions over L0: rkf-core, ideation, system-core, workbook |
| kind drawing | jity-cinema-player, jity-vibe-player … | drawers each kind gives L0 (ideation-ui, rkf-ui, system-ui, workbook-ui) |
| looks | in the scene | knowledge-style: a vocabulary per drawing, a style record per board |
| surfaces | studios, exhibit | wity-app, chainofthought-viewers |

## L0 drawing — `@wity-ai/graph-markup`

Pure and isomorphic: a graph in, markup out. No DOM, no framework, no look of its own beyond CSS variables.

- `drawGraph(graph, { drawers, place, edges, view })` → `{ width, height, html }` — one `<svg>`: links (paths), ports,
  and a `<foreignObject data-node-uid>` per placed node holding what its kind draws.
- `drawNode(node, ctx)`, `drawEdge(edge, ctx)` — the same pieces one at a time, so a mounted graph patches only what
  changed.
- **drawers** — `{ [nodeType]: (node, ctx) => html }`, given by the kinds. `ctx.children(node, rel)` draws what a node
  contains (a card's blocks, by `contains` links in order); `ctx.escape`, `ctx.attr` keep markup safe. A node type with
  no drawer is drawn as its label, so nothing is ever lost from view.
- **place** — where a node sits: `(node) => { x, y, w, h }`. The default reads the node's own (`data.x … data.h`); a kind
  passes its layout (`computeLayout` for a thought map). A node not placed is drawn only inside its container.
- **looks** — classes and `data-` attributes only (`data-node-type`, `data-edge-type`, `data-variant`); colours, widths,
  radii are `--kg-*` variables of the `graph` vocabulary (`@wity-ai/knowledge-style`), so a board's style record styles
  every kind the same way.

## L0 mounting — `mountGraph` in `@wity-ai/graph-ui-compute`

`mountGraph(element, { draw, interactive })` → `{ update(graph), select(uids), destroy() }`. Framework-agnostic DOM: it
puts `drawGraph`'s pieces on the page with `keyedJoin`, binds pan/zoom, selection, drag and port drag (the bindings
already here), and tells what happens as DOM events on the element (`kg-select`, `kg-move`, `kg-link`, `kg-action`).
A surface listens to those — a Muffin page, a React app or plain script alike.

## Kinds over it

- **thought map** — `ideation-ui` becomes framework-agnostic: drawers for its node types (thought, run, composition,
  choices, media, action, placeholder) and its own controls (timeline, question bar, action overlays) as plain DOM,
  mounted with `mountGraph`. wity-app and the thought player keep only their loading and what they do with its events.
- **thoughtbook** — `rkf-ui` (new, in wity-rkf): drawers for a thoughtbook's nodes (card, its blocks: text, math,
  mermaid, callouts, embeds). An embed draws the embedded kind with that kind's drawers. wity-app's editor draws with
  it and adds editing on top; the notebook viewer draws with it alone.
- **system map, workbook, decisions** — their `-ui` packages give drawers; the two system-map wrappers go.

## Order

1. graph-markup + mountGraph (L0), with tests.
2. ideation-ui on L0, framework-agnostic; wity-app and the thought player onto it.
3. rkf-ui; the notebook viewer, then wity-app's editor, onto it; the two rkf-styles.css merged into rkf-theme.
4. system-ui wrappers into system-ui.
5. chainofthought-viewers: the notebook viewer and the thought player, thin, in one repo.

Each step is released and its consumers moved before the next; each is seen in a browser against what is live.

## The symbolic graph holds no look

A chain of thought's graph is symbolic; how it looks is a separate ontology (knowledge-style: a drawing declares a
vocabulary, a board keeps a style record beside it, in vritti-ideator-styles), joined only where a drawing reads the
graph's own facts (a node's type, a link's relation, a thought's variant) as the targets a style addresses. Three places
still break this, and go as the kinds move onto graph-markup:

- graph-headless `ontology/node-types.js` — port colours and radii, `nodeClass` ('color-primary'); `link-types.js` —
  stroke, width, dash. Only geometry (sizes, port positions) belongs there; the look moves to the graph vocabulary
  (`port-color`, `edge-color`, `edge-width`, a rule per edge type) when ideation-ui stops reading them.
- rkf-core `utils/plot-view.js` — draws a curve as SVG inside the symbolic package; moves to rkf-ui.
- @wity-ai/ideation `node-types.js` — the composition node's port colours and the composition links' colours (by media
  kind); and ideation-ui's own registrations (action, media, media-lg, choices) carry port colours. Geometry stays;
  colours become thoughtmap rules (an edge rule per composition link type).
- vritti-ideator `StyleProps` — a thought's own look (header and body colour, sizes) kept in a record of its own; it
  becomes a rule on the board's style record addressed to the thought's uid, the style overlay writes that, and the
  old records are migrated (kept until checked).

## Progress

- 2026-12-13: graph-markup 0.2.0 (nodes, links, link points, the graph vocabulary) and graph-ui-compute 0.2.21
  (mountGraph: patching, pan/zoom, select, drag, drag-to-link, typing, actions) released and checked in Chrome.
- 2026-12-13: ideation-ui's drawers for every node kind, the thoughtmap vocabulary and its default look (wity-ideation
  0f77b22), drawn in Chrome beside the current map. Next: the map's controller on mountGraph (selection overlays,
  context menu, query bar, playback and timeline, cinematic intro, fold), the style overlay onto style records, then
  wity-app and the thought player onto it.
- 2026-12-13: graph-player 0.3.0 — the thought map's own replay scheduler (GraphPlayerManager) duplicated it; what it
  had that graph-player lacked (structure order without times, speed while playing, a gap floor, seek by progress,
  appeared counts) is now in graph-player, and the map will replay through it. mountGraph 0.2.22: hide/show (a replay
  reveals by these), marks kept across redraws (highlighted), hideType (a layer), kg-view, canvas/panZoom.

### The controller, as surveyed (ideation-ui index.js and its panels)

- One plain class, `ThoughtMap(element, { host })`: today's public methods by the same names (addOrUpdateNodeVectors,
  removeNodeVectorsAndRenderGraph, setDefaultActions, setStyleOverlayEnabled, playGraph, setLayerVisible, panToVector,
  panAndZoomToLoc, setZoom, fitToContent, getCurrentZoom/Pan, getViewBox, onZoomChange, screenCoordsToSvgCoords,
  fadeDismiss, getChildren/Descendants/ParentVectors, searchGraph); `host` takes the hooks the components called by
  getParent() (onVectorAction, onVectorSelectionUpdate, editVectorLabelsAndContent, confirmAction, onActionNodeClicked,
  onVectorContentUpdate, onVectorSpatialUpdate, onVectorsStyleUpdate, onNewNodeVector, restartOccurant,
  onCustomQueryBarSubmit, onGraphPlaybackComplete/Stopped, replayGraph, notifyNotAvailable…), so a Muffin page passes
  itself. getVectorInterface(uid) — the one Muffin reach the apps make (setStatusText, select, reading a thought) —
  becomes setStatusText(uid, text), select(uids), getNode(uid).
- Data stays in GraphStore; the map hands graph-markup a read-only view of it in the knowledge graph's shape
  ({ uid, type, label: title, data: the record }), built once per update.
- Unreachable today (to prove by name across both apps, then leave out): showGraphCtxMenu / showVectorCtxMenu
  (Muffin.GlobalContextMenu), the auto-link placeholder links, highlightLinksToNode (sets a colour nothing reads),
  onNodeSetTapped, mapEntitiesToD3Vectors, onNodeDoubleClicked.
- Panels to rewrite as plain DOM over the map's element: action overlay, style overlay (→ style records), context
  menu, query bar, several-thoughts panel, actions panel, playback timeline, cinematic intro.

### Runs in the base graph (step 1) — done

- graph-headless 0.4.4: has-input / input-of, has-output / output-of are core relations (RO:0002233/0002352/0002234/0002353) — what a process (an occurant) took and made.
- rkf-core 4.1.1: a section keeps its runs in `runs` (rkf-run: `_uid`, `ref` = its record's id where a store keeps one, prompt, status of RUN_STATUSES, createdAt/startedAt/completedAt/erroredAt, pos); a run's inputs and outputs are the section's connectors by has-input / has-output. `hypothesis` is a card role. The validator checks runs.
- Storage shape is unchanged: 4.1.0 re-keyed nodes by `_uid` and stored links as edges, which changed every stored board's graph and so failed wity-authoring's re-save guard (3 tests on real boards). 4.1.1 restored the 4.0 codec plus the `runs` list; authoring 201/201, its six reference boards save to the same bytes. Rule: **how a document is stored never changes shape for an existing board** — a graph of cards + runs + links for drawing is built from the document by what draws it (step 3), not stored.

### One graph over the ideator's storages (step 2) — done

- vritti-ideator c8c5b5a: a thought map (application 'ideation' or none) reads as a thoughtbook built live from its records (`KnowledgeGraphOps.thoughtMapDocument`): card per Thought (uid = puid), run per CognitiveOccurant (ref = puid), has-input (cause / objectOfAction / targets) and has-output (a thought's cause) links. Never stored; `saveSnapshot` refuses a thought map; a document-kept board with none reads "" at rev 0 without writing (fixes the first-save-stale bug the old flat first build caused).
- Old flat `knowledgeGraph` caches on thought-map boards are left in place, unread (remove once checked).
- rkf-core 4.1.2: validate accepts block cards without `type`.
- wity-mcp d669d72: board_get_knowledge describes it. **Deploys:** the ideator atom and wity-mcp (user's).
- Next: step 3 — the drawer builds cards + runs + links into a graph for graph-markup; the thought map becomes that view.

### Drawing a thoughtbook's cards and runs (step 3) — first half done

- @wity-ai/ideation 0.5.1 `thoughtMapDocument` (also `./document`): the one records/thoughts → thoughtbook mapping; the ideator (8dcbe8d, 43d0343) only turns record ids into puids and populates run positions.
- rkf-core 4.2.1 `sectionGraph(doc, sectionId?)`: a section as a GraphAbstract to draw — cards (data.kind continuant) and runs (occurant), links by role; look left out; never stored.
- graph-markup 0.3.1: `data-node-kind` / `data-node-role` (from data) replace `data-variant`; an unregistered type is shaped as its kind (size, ports, paths).
- ideation-ui 0.2.0 `./draw`: `thoughtMapDrawers(view)` for `rkf-env` (cardAsThought) and `rkf-run`, plus the map's own media/composition/choices/action/placeholder; `thoughtMapPlace`; CSS keyed on kind; roles are style rules, the old look-variants are presets (default, darkYellow, white); port colour = graph.port-color per role.
- Verified in headless Chrome from records: three looks, roles, run statuses, select/tools, edit, hover ports, link, move; no errors.
- Next (second half): the thought-map controller on mountGraph with today's public method names (addOrUpdateNodeVectors → document updates, select, panToVector, setZoom, playGraph via graph-player, fitToContent …), streaming (thoughts → thoughtMapDocument client-side), panels as plain DOM, then wity-app visual-ideation-page / thought player switch, verified against live.

### Step 3, second half — design decided (2026-12-13)

Found on live boards: most thoughts and runs have no saved position (a 161-thought board: none). Done: ideation-ui
`thoughtMapLayout(graph, viewBox)` — where put, else graph-headless's horizontal tree (the map's own layout); ideation
0.5.2 — tags by name, a run's prompt its intent first, its cause its first input. Drawn in Chrome from the real board:
265 nodes, 264 links, no errors.

What the switch still needs, found by reading the old component (index.js, graph-renderer, nodes/*, managers):

- The document must carry what the map shows: a card's `createdAt` (replay order; rkf-core: optional, kept only when
  set — dataOf stores own keys, so stored boards are unchanged); thought→thought links (a thought's cause a thought,
  or graphProps.links) as `derives-from` (a core relation); no origin shift — positions stay in the board's own frame,
  or a drag would write positions in another frame.
- Per-thought looks (styleProps: background, headerBg, color, fontSize) become style rules targeting a card
  (`{ kind: 'card', id }`, as thoughtbooks do) — the thought-map vocabulary gains a card target.
- One graph drawn: the document's section graph ∪ view-only nodes and links (compositions from morph steps —
  `derives-from` their thought; clarification choices; the blank-canvas demo), as GraphAbstract nodes/edges.
- Model: the pages' IdeationGraph is the one source: it gives `document()` (thoughtMapDocument of its vectors — keeps
  objectOfAction, targets) and composition nodes; its graph-ready `#toNodeVectors` and the thought player's own copy of
  it go. The controller takes `show({ document, nodes, edges })`; `addOrUpdateNodeVectors` / `removeNodeVectors…`
  go — the pages change the model and show it again (new thought, delete, timeout, demo).
- Replay: @wity/graph-player over the graph + view.hide/show (the old GraphPlayerManager is a DOM-only copy of it).
- Kept as they are: the panels (Muffin components — chrome of the Muffin element, no ontology in them), the element
  `<knowledge-graph-v2>` and the page-facing names for pan/zoom/select/status/edges/layers/replay.

### Step 3 (the thought map on L0) — done (2026-12-13)

Released: graph-ui-compute 0.2.23 (backdrop, link marks, right-click `kg-context`, `view.svg`); ideation 0.6.0/0.6.1
(IdeationGraph is the one source: `document()`, `compositions()`, `setMorphSteps`, `removeVectors`; the composition
type geometry only); ideation-ui 0.3.0/0.3.1 (`<knowledge-graph-v2>` on mountGraph: `show({ document, nodes, edges,
thoughts, look })`, events to the page as calls; the old renderer, nodes/*, managers, config/* and `./node-themes` gone).

Moved: wity-app 1ed44b1/f113bcc (visual-ideation-page, the welcome as records + beside-nodes, edit card without
variants), wity-thought-player 5e75697/5532a38, vritti-ideator 45bb143/e320440 (reads thought maps with 0.6's mapping:
the map's own frame). One copy of each package in every consumer.

Gains, found while porting: links drawn between thoughts are saved (were drawn only); right-click Delete deletes
(was screen-only); Retry re-asks a failed run (called a method the page lacked); a new thought is never drawn twice;
a node's own size is kept unplaced.

Verified in headless Chrome: the editing page built with the app's own config and CSS, services stood in by a real
265-record board (edit via the card, move, link, stream, timeout path, Retry, look, delete, add, the welcome and its
choices); the player built the same way, fitted map compared to the build before (same shape). Not yet seen against
live: needs the deploys of wity-app, wity-thought-player and the ideator.

Left on purpose: the stale cached `knowledgeGraph` on thought-map boards (unread since step 2; removal is a write to
stored boards — asked first); StyleProps → style rules migration (a data migration — asked first); graph-headless and
graph-ui-compute `svg-elements.js` look, still read by other kinds (system maps, intent journeys) — goes with steps 4–5.
Next: rkf-ui (order step 3).

### Looks as data, each over its drawing's vocabulary — the thought map done (2026-12-14)

Decided with the user: a **vocabulary** is a drawing's styling affordance — tokens (what may be set) and targets (what
a rule may address, always the abstraction's own facts: type, uid, relation, role) — owned by the drawing package,
importable with no drawing code; vocabularies compose as drawings embed one another. A **look** is only ever a style
record, kept by vritti-ideator-styles; themes are data there, none in code. What a drawing shows unstyled is each
token's **initial**, part of the contract (as a CSS property's initial value), drawn under every look.

Done: knowledge-style 1.1.0 (token `initial`, compiled under every style); graph-markup 0.3.3 (initials, the stylesheet
falling back to them — one source; `port-ring` its own token); ideation-ui 0.4.0–0.4.2 (initials = the yellow note;
presets.js gone; `show({ …, look })`, `setLook`, `lookOf`; a thought's own look a rule `thought-<uid>` of the board's
style; lucide and graph-player optional peers so a service can take the vocabulary entry alone); ideator df67b7e
(boardAccess answers the board's kind); vritti-ideator-styles 8dc803d (looks per vocabulary — thoughtbook from
rkf-theme, thoughtmap from ideation-ui's entry; a thought map's presets `thoughtmap:default|dark-yellow|white` seeded
from data, then authored; `migrate:thought-looks` moves each thought's StyleProp into its board's style); wity-app
210b914 (the map's look loaded, saved, followed — BoardStyleSync over any vocabulary; the edit card in the thought's
look); wity-thought-player e96bca7 (drawn in its board's look). Each checked in headless Chrome.

Left: after the deploys and migrate:thought-looks — the ideator's StyleProp write path, its populate and the
vectorspace field, and ideation's `styleProps` mapping removed (old records kept until checked). A thoughtbook's
presets are still rkf-theme's code: they become data with rkf-ui (order step 3), where rkf-theme's vocabulary moves to
rkf-ui and rkf-theme goes.

### rkf-ui, part A — a thoughtbook's look as data; rkf-theme retired (2026-12-14)

As the thought map's: `@wity-ai/rkf-ui` 0.1.0 (wity-rkf) holds what of a thoughtbook may be styled — rkf's vocabulary
with workbook-ui's, decisions-ui's and system-ui's included, each token the default look always set carrying it as its
`initial` (31; sizes have none, they follow data-rk-scale), on a data-only entry — `thoughtbookCss({ style, bases },
{ scope })` (unstyled + warnings on a base not at hand, never undrawn) and the content stylesheet. The looks are data:
`default` and `technical` are the styles service's (seeds/thoughtbook-presets.json; proven to compile to exactly the code
presets' tokens and rules), seeded when missing, authored there. authoring 0.86 takes the presets from its host
(`{ style, presets }`, boardDomain too); the ideator tells them (boardStyle answers them; a presets request for a new
board). wity-app, the viewer, wity-mcp and every widget moved; rkf-theme removed from wity-rkf and the registry,
1.0.0 deprecated. Commits: rkf-ui 33b701c, authoring v0.86.0/v0.86.1, styles 73b4b96, ideator f358aaa, wity-app 38f30fd,
viewer 1052e70, wity-rkf 5602b01.

Next, part B: the drawers — a card and its blocks drawn by rkf-ui; the viewer draws with it alone, wity-app's editor
adds editing on top; the two rkf-styles.css merged into rkf-ui's.

### rkf-ui, part B — a card's blocks drawn once (2026-12-14)

`@wity-ai/rkf-ui/blocks` (0.2.0) draws every kind of block as each surface shows it — text, image, math, diagram,
row (layout and roles, read as rkf-core reads a row). Embeds and machines are live views whose drawing differs by
surface: the host gives them (drawEmbed, drawMachine), and may fill a row's cells itself (drawCell — the editor's
nested editors). The viewer's read-only-card draws with it alone; wity-app's content-card draws with it and adds
editing on top (contentEditable and placeholders, image change/drop, math and diagram source, row controls), so the
author edits the elements the reader sees. One of each, also in rkf-ui: sanitize, mermaid loading (host's loader, else
CDN), the machine's plot (./plot — moved from rkf-core, whose copy is deprecated and goes at its next major).

Proven: the editor's golden markup (11 scenarios, 70 steps) the same but for attribute order; the viewer drawn before
and after side by side the same, but for two gains — a paragraph's own line height shown to readers (the viewer had
dropped it), and a broken diagram no longer leaving mermaid's error graphic at the foot of the page.

The stylesheets: what both drew alike moved to content.css (a row's equal columns, a formula's and a diagram's
display, a diagram's error, an image's frame). What stays in each rkf-styles.css is the surface's own: the editor's
framed, clickable math and diagram boxes and its controls; the reader's quiet spacing; canvases, embeds' chrome, TOC. A picture's width, once the editor's (stretched) and
the reader's (its own size), is now a look's: the image-width token (rkf-ui 0.4.0), unset its own size.
Still alike in both and the next to move: the machine view (.rk-machine, ports, outs) and the link card — with the
machine view itself into rkf-ui, then the system-ui wrappers, then chainofthought-viewers.

### rkf-ui 0.3 — a machine and a link drawn once (2026-12-14)

The machine view is rkf-ui's `./machine` (MachineView: patched in place, a held control never rebuilt; a nested machine
given to the surface, so the editor's sub-machine keeps its own header and editing); the viewer only subscribes to its
player. What a link goes to is `./links` (describeLink, linkTargets — moved from the editor's link-targets.js; the
viewer named links its own way before), the hover card `./link-card` (LinkCard: placement and closing; each surface
gives its actions — the reader Open, the editor Open, Edit, Remove). Their rules are content.css's. rkf-ui 0.3.1 takes
any system-ui 0.x from 0.27; authoring any rkf-ui 0.x from 0.2.

### Step 4 — one map painter (2026-12-14)

system-ui 0.28's ScenePainter draws a RenderScene keeping one element per part (by uid), the look as attributes and
colour variables, and stable part classes (se-node-shape, se-node-label, se-block-*, se-annotation--*, se-edge--dashed,
se-region-poly, se-region-label). The editor's system-renderer draws through it (its own painter, ~430 lines, gone) and
keeps only its states (selection, analysis, drag, hover) as classes over the parts; paintScene is a one-shot use of it,
so the viewer and an aspect's tab are unchanged. The editor now shows a map as a reader sees it (label sizes, line
width, region name). What is left in each surface is its own: the editor's tools and inspectors, the reader's
transport, scenarios, metrics and signal strip.
One difference kept, not decided here: live values while a behaviour runs — the reader draws them above a node with a
ring and badge when a watched signal nears a threshold; the editor a plain chip under it.

### A picture's width is a look's (2026-12-14)

image-width (a length, or auto) in the thoughtbook vocabulary, drawn by content.css, never past its card; set for a
board or by a rule (card, role, section), kept in the style record, never the document. Both surfaces' own rules are
gone. Taken by the styles service (checks it) and vritti-ideator (style.read lists it, style.* sets it).

### Step 5 — chainofthought-viewers (2026-12-14)

github wity-ai/chainofthought-viewers (local hais-widgets/chainofthought-viewers): apps/notebook-viewer and
apps/thought-player, both histories kept, each its own install, build and deploy from its folder; shared/ holds what
both used alike (lucide-icon, render-at-route, notification-dialog, the deploy script) as @shared/…; npm run dev|deploy
<app> from the root. Each keeps its own connection (the viewer signs in a reader). The old repositories carry MOVED.md;
their folders are in _archived/. Thin: drawing is the packages'; each app loads, signs in and lays out.
