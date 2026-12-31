# Large and connected chains of thought, formal systems, and how they look (2026-12-26)

A plan across the knowledge stack, from an audit of the code on this machine. It joins three notes that already hold
most of it, and says what is new. Read with: `26-11-01-relations-and-roles.md`, `26-12-13-knowledge-drawn.md` (here),
and `vritti-ideator/docs/board-model-2026-11-12.md`.

## Why

A board sent to scientists and industry today (the welcome email's "Can clearing old cells slow ageing?") is 15 text
cards and 13 typed links on one canvas: a sound argument map, but none of what the platform says it does —
no model, no behaviour, no decision, no shared sources. What stops a serious one is not features; it is that a chain of
thought cannot be very large, cannot connect to another, and cannot be drawn the way we draw our own home pages.

## Two axes, kept apart

- **What knowledge is** — the abstractions: L0 the knowledge graph (graph-headless: nodes, typed relations, predicates,
  views), typed views over it (system, workbook, decisions, thought map, RBS), RKF the thoughtbook over them, authoring
  the one writer. Each knows nothing of where it is kept.
- **Where it is kept** — vritti-ideator: `ChainOfThought` (a board), `Thought` (a unit), `CognitiveOccurant` (an act
  on the board: its cause a thought, its targets cards), `VectorProp` (place, and today links), `StyleProp`.

The abstractions stay storage-agnostic. Everything below either changes how a board is kept (behind one reader) or adds
to the abstractions — never both in one step.

## 1. Very large chains of thought

**Today.** A thoughtbook is one `<wity-knowledge>` XML document on its board (`ChainOfThought.knowledgeGraph`), read and
written whole, compare-and-set on its rev. A thought map is Thoughts with links and position together in `VectorProp`.
The service takes at most 200 commands per call. No board of thousands of units has been measured.

**Plan — the board-model note, as written:** one graph per board, decomposed into records the engine sees (a Thought
per semantic unit, a card or a map node; an embed one record holding its own document), relations as records
(`from, to, role, data`, out of `VectorProp`), presentation over the graph (canvas, pages, themes). Musts kept: an
exact round trip to today's document, edits whole or not at all, large boards measured before switching.

**Measured (2026-12-26, today's path in process — the stored document parsed, commands run, written; authoring 0.103;
cards of one ordinary paragraph, a chain of links):**

| cards | document | one small edit | open |
|---|---|---|---|
| 200 | 0.17 MB | 0.13 s | 0.07 s |
| 1,000 | 0.83 MB | 0.68 s | 0.43 s |
| 5,000 | 4.2 MB | 3.5 s | 2.1 s |
| 10,000 | 8.4 MB | 7.1 s | 4.7 s |

Every call costs the whole board (≈0.7 ms a card), whatever it changes; building 10k cards took 186 s in 200-command
calls. A record holds at most 16 MB: one document stops near 19k cards. Readers also take the whole document and draw
every card. So size is bounded by the board, not by what is touched or seen — the thing §1 must change.

**Step 3a — done 2026-12-26: parsed once.** A profile at 2,000 cards: 59% of a call was the save guards re-parsing
XML (8 parses, 5 serializations a call), the commands themselves little. rkf-core 4.9.0 gives the document from its graph
and its graph from a document (fromSnapshot / toSnapshot; parse and serialize are those plus the XML, byte for byte);
authoring 0.104.0 parses a stored board once and compares graphs, keeping one read-back of what it writes — the same
guarantees (a new test fails with the guard removed). Live in vritti-ideator and wity-mcp. 5,000 cards: an edit 3.5 s →
1.2 s, open 2.1 s → 0.6 s, building 44 s → 14 s. Still linear in the board: the parts below are what makes it not.

**Step 3b — the gate, passed 2026-12-26.** vritti-ideator `storage/board-records.js`: a board's graph as node and
edge records (each with its place in the document) and back, generic over `<wity-knowledge>`. `migrate:board-records-check`
(reads only) on production: all 93 stored boards with a document give back their stored bytes exactly through records
and BSON; none unreadable, none with a key BSON would change. Today's data: the largest document 0.27 MB; 1,808 nodes and
1,130 edges in all — no board near the limits, so what follows is for the boards to come, and nothing waits on it.

**Design, from these numbers (step 3, next):**
- *Records behind the service, the document unchanged outside it.* Every reader outside vritti-ideator (wity-app, the
  viewer, wity-mcp, vritti-knowledge) receives `knowledgeGraph` in the service's answers; only one-off migration
  scripts read the stored field. So cards, links and sections become records inside the ideator, and its answers
  rebuild the identical `<wity-knowledge>` — no client changes, the exact round trip checked on every stored board.
- *A command runs on what it touches.* Authoring opens a part of a board — the cards and links a command names, their
  section's frame — and returns what changed; the service writes only those records, compare-and-set on the board's
  rev as now. Commands that need the whole (layout of a section, style rules, pages order) say so and open their
  section. This is an authoring change (a board opened partially), released before the storage moves.
- *Read by part.* A section, a page, a neighbourhood — the answer a reader asks for, never more; the viewer and editor
  open the part in view.
- *Measure again* at each release with wity-authoring's bench/board-size.mjs; target: an edit's cost independent of board size.

**Added here:** read and write by part, not whole — a section, a neighbourhood, a page — so size is bounded by what is
read, not what is kept. Measure first: a generated board of 1k / 10k units through today's path (where it breaks), then
the same through records.

## 2. Interconnected chains of thought

**Today.** `link.add` refuses cards on different sections; across sections and boards there is only a `#card:` link in
a sentence. A thoughtbook can embed another by reference (read-only preview), not a thought map. The same paper cited
on two boards is two texts.

**Plan.** Relation records (from §1) whose ends may be a thought on another chain of thought: one store of thoughts and
relations, many boards reading it. A board shows another's thought by reference, never by copy. Relations keep the
vocabulary already built (graph-headless `relations.js`, rkf roles: supports, contradicts, answers, refines,
derives-from …). Reading follows relations across boards (what supports this claim, everywhere I may see). Access is
each board's own: a relation to a thought one may not read shows that something is there, not what.

**Not** a new home for knowledge: claims and sources are thoughts in vritti-ideator, not entities in the entity
lifecycle manager (kept things — characters, voices, worlds — stay there). Withdrawn 2026-12-26.

Also: a thought map embeddable in a thoughtbook by reference (authoring `EMBED_APPS` has no ideation); the notebook
viewer's embed fix (reads the board answer as the page does) deployed.

## 3. Symbolic representation — cleanups, gaps, new abstractions

**Cleanups (smells found)**
- *Three numberings of the same layers* — done 2026-12-26: relations-and-roles renumbered to the platform's (L0
  wity-graph, L1 the models over it, L2 RKF; authoring and affordances named, not numbered); knowledge-drawn already
  used it.
- *Two shapes for one board.* vritti-ideator answers `getSnapshot` as `{ knowledgeGraph }`, `viewChainOfThoughtGraph`
  as `{ chainOfThought: { knowledgeGraph } }`; each client unwraps its own. The notebook viewer reads it once, in its
  service (2026-12-26, with the by-reference embed fixed). wity-app, audited: `getSnapshot` (the document and its
  rev, to edit) and `viewChainOfThoughtGraph` (the board with its thoughts, to view) are two questions, each read in one
  service — not a duplicate; no shared reader needed.
- *Two style vocabularies on a map type* — done 2026-12-26: a type's fields are system-core 0.29's TYPE_FIELDS; authoring
  0.103 refuses any other (a look given as `style`) instead of dropping it. Live in the ideator and wity-mcp.
- *Occurrent ≠ agent* — done 2026-12-26: the website demo data's comments now say a run, performed by an agent.
- *Links that mean and links that place.* `VectorProp` stores links with position (the board-model note's point).

**Gaps in formal systems** — the aspects today: process, state machine, Petri net, behaviour tree, syntax tree; a
map's behaviour (generators, influence, events); machines (variables, expressions); simulations (cells, things). For a
scientific reader, each checked against these first so nothing is defined twice:
- *Stocks and flows* (system dynamics) — a behaviour's generators approximate it; a stock with in/out flows and its
  equation is not said. Candidate: an aspect formalism `stock-flow`, whose run is the map's behaviour.
- *Causal structure* — a causal loop (signed influences, loops found) and a causal DAG (interventions). `influence`
  holds part of it. Candidate: an aspect `causal`, analysed (loops, paths, what an intervention reaches).
- *Uncertainty* — claims carry no confidence; evidence no strength; a Bayesian network has no home. Candidate: a
  relation's `data` (strength, confidence) read by an analysis, before any new formalism.
- *Sources* — a source a reader can open and check (DOI, URL, quote, where in it): a thought kind with its fields,
  cited by relation, shared across boards (§2).
- *Units and quantities* — numbers without units outside workbooks' formats; machines' expressions unchecked for
  dimension.
- *Taxonomy* — is-a / part-of with what follows from them; relations exist, inference over them does not.

Each new formalism enters as system-formalisms enters today (a declaration: members, lines, rules, analyses), so the
editor, the reader, authoring and the guide take it without code of their own.

## 4. How it looks — any modern drawing we want

The target: what wity.ai's home (the mind map growing with agents and cursors, the water map with flowing dots and
signals, the playable town), the systems page and nity.ai draw today with site code of their own, a board should draw
from its look.

**Built (knowledge-drawn steps 1–5):** graph-markup + mountGraph draw a knowledge graph; the thought map is on them;
rkf-core `sectionGraph` gives a thoughtbook section as a graph (cards continuants, runs occurants); knowledge-style holds
looks as data per drawing; system-ui's ScenePainter is the one map painter; card content and the machine and link card
are rkf-ui's.

**Open, in order**
1. *A card's box* (padding, block gap, height from content) into rkf-ui; a surface's chrome takes no space. Found:
   the editor and the viewer draw one board differently (notes overlap and clip in the editor).
2. *The thoughtbook canvas on mountGraph* (sectionGraph → graph-markup), the editor's tools over it — read-only in the
   viewer first, compared screen by screen; then the editor.
3. *A map's look* — canvas (ground, grid), edge and label tokens; a map embed takes the board's look (Nity's dark,
   gridded figures cannot be drawn today).
4. *Time* — graph-player exists at L0 and the home page's mind map plays on it, but a board cannot: a board's own
   timeline (things appearing, a run's status, actors' cursors) played by its reader. Motion on lines (flow dots at the
   pace of what flows) in the map painter.
5. *Small, found on the way* — a markdown table in a card renders as one paragraph; a map embed opens unframed with its
   metrics open in the editor; diagram groups default to yellow; a map box under 32px is refused. (Done 2026-12-31 —
   see "§4.5 done" at the end.)

## Order

1. Cleanups that change no stored shape: one numbering; `boardOf()`; style/meta; the occurrent naming; the viewer fix
   deployed.
2. Measure large boards on today's path.
3. The board model (§1) with relations as records — its exact round trip on every stored board first.
4. Relations across boards (§2), a thought map embeddable, reading along relations.
5. A card's box into rkf-ui; then the canvas on mountGraph (§4.1–4.2).
6. Map looks and time (§4.3–4.4).
7. Formal systems (§3), each a declaration, each after checking it is not already said.

Each step is its own release and keeps every stored board opening as it does.

## Progress — 2026-12-27

Steps 1, 2, 3a done. Step 4 so far: a board's links drawn as one plane on every surface (rkf-core 4.10–4.14);
other boards a board links to named and opened the same way in the viewer and the editor (rkf-ui 0.14 OtherBoards,
boardRelations, nameRelations). Along the way, what the viewer and the editor each drew in their own code now comes
from one package: the map of the world under a geographic system map (system-ui 0.29 ./basemap), an embed's frame and
what it is about (rkf-ui 0.15 ./about), a system map's legend and what a run shows on it (system-ui 0.30 ./legend,
./live, over system-ui-compute 0.25 liveReading).

A thought map embeddable in a thoughtbook — done, without a new embed kind: an embed by reference (application
thoughtbook, `ref`) names a board, and the board is drawn as its kind is. What kind a board is: authoring 0.107
`boardKind` (a thought map when none was recorded), read by every surface. A thought map at rest, read-only: ideation-ui
0.5 `drawThoughtMap` (on mountGraph, as its page draws it, without tools), in the viewer's card and the editor's
preview; the editor's Open takes a thought map to its own page, never editing it in place as a document; the picker says
each board's kind, and a blank one is made as a thoughtbook.

Relation records and reading along relations — done 2026-12-28. vritti-ideator keeps a board's relations as records
(ChainOfThoughtRelations — a chain of thought is what the ideator stores, a board what surfaces call it: every link its document holds, rkf-core 4.15 `RkfEdit.boardLinks`, at the document's revision), read
from the document on every write of it — one place every write ends, `knowledgeGraphWritten` — and never over a later
revision's; the document stays what a board is. A board of one model keeps that model's document and has none.
`getArrivingRelations` answers what points at a board's cards from other boards: named only from a board the reader
may find (listed: their own, shared, public — never one shared by its link), otherwise said to be there and no more;
none from an archived board. `migrate:chain-of-thought-relations` keeps every stored one's (99 at the rename, 432 relations).
Read on every surface: rkf-ui 0.16–0.17 (`OtherBoards` arriving, `cardRelations`/`boardRelations` arriving,
`showRelations`; `nameRelations` removed), the viewer and wity-app list them on each card after its own, wity-mcp
`board_relations_arriving` gives them to assistants. Checked live with two boards made for it, then archived.

Step 4 is done.

A card's box (§4.1) — done 2026-12-28. One board measured on both surfaces first: the editor put its drag handle in
the card (20px above what it holds), padded 8px 12px against the viewer's 12px, drew a heading block taller than its
text (min-height 1.5em); the viewer read the canvas at a page's sizes (its root marked a page); and a board's text was
in each page's font (the look's font was inherit, and the stored Default preset said it again): Open Sans in the
editor, Inter in the viewer — so one board's cards were of different heights on each. Now rkf-ui 0.18 owns the box
(card-padding, a new look token, the least height, card-max-height) and the font (Inter, then the system's, unless a
look says; the card sets it, so a font that inherits inherits the board's); the editor's handle is a tab above the
card that takes no room; the viewer reads its canvas at the canvas's sizes and a card read as a page at a page's (as
the editor); the Default preset no longer says inherit (vritti-ideator-styles migrate:preset-font). tests/card-box in
wity-app and the viewer draw one board and assert the same box. Next: the canvas on mountGraph (§4.2).

The canvas on mountGraph (§4.2) — how, decided 2026-12-30 after tracing both. mountGraph draws a node as markup in a
<foreignObject>, parsed and replaced when it draws differently, at a height given up front, its links graph-headless's
out-to-in curves. A thoughtbook card is live HTML (a system map simulating, a machine, a board shown by reference)
as tall as what it holds, its links rkf-ui's (facing sides, dashes, caps, labels, a look per role); and a
<foreignObject> holding scrolling HTML and iframes is unreliable in Safari. Moved as it is, the canvas would lose all
three. So mountGraph is brought up to it — each a capability of any graph, not a thoughtbook's:
  1. an HTML node layer: a node a real element, placed in a layer panned and zoomed with the drawing, its height
     measured (what links meet); foreignObject stays for nodes that are markup;
  2. a node lifecycle: mount / update / unmount by uid — what a node holds made once, never re-parsed;
  3. links drawn by what is given (rkf-ui's for a thoughtbook), graph-markup's when nothing is.
The viewer's canvas and the editor's each place HTML cards over an SVG today, each its own way: both then place
them through this one layer. Then the viewer's canvas on it, compared screen by screen (tests/card-box, relations,
the canvas suites); then the editor's. Found on the way: sectionGraph reads a section's own links only, not those
kept on the document between cards of two sections — it reads them as the canvas does (rkf-core drawnLinks). Not done here, and named: a thought map's own links are its thoughts' (VectorProp), not records yet;
partial reads and writes of a board (§1, step 3's design) wait for boards that need them.

Done 2026-12-30, the packages: graph-ui-compute 0.3.0 — mountGraph({ nodes: { mount, update, unmount, changed } })
puts nodes in a layer over the drawing (node-layer.js), each an element made once, as tall as drawn, that height fed
to the links; mountGraph({ links }) hands links to what is given; view.layer / view.box / view.element. Every decision
of the layer (what is made, told, ended, its order; where a node is on screen; its box; the links in sight) is
node-plan.js's — pure, tested with node --test; the layer only carries it out and measures how tall a node is drawn,
the one fact only a browser has (so no browser test there: pixels are checked once, at the surfaces, by card-box).
Without the new options mountGraph is as it was (ideation-ui's tests on it). rkf-core 4.16.0 — boardGraph(doc), the
board as drawn: every section's cards on one plane, each with its section, every drawnLinks link between two of them;
sectionGraph built the same way, now with the document's links between its cards. ideation-ui 0.5.2 and system-ui
0.30.4 take graph-ui-compute 0.3 too, so a surface on it carries one copy. Next: the viewer's canvas on it, then the
editor's.

Done 2026-12-30, both canvases on it (step 5.2 complete). graph-ui-compute 0.3.1–0.3.2: the host's pan/zoom state,
selectable / contextMenu off for a surface that owns them, nodes.attached (styles reach a node before it is measured),
view.place (a node moved or sized by the host, its links following), view.layer(name, { over }), view.nodes; a link
drawer told why it draws (moved: routes only); the node layer is no scroll box (a scroll that brings a card into view
moves the drawing with it — found by the viewer's embed-views). rkf-ui 0.19.1 graphLinks: a board's links from the
graph's edges, the one drawing both surfaces use. The viewer (deployed; 29/29) and the editor (pushed, to deploy;
35/35 and the new canvas-moves) draw a board as one mountGraph graph of boardGraph: each card a node whose element is
the surface's own card, made once; what each removed — its own pan/zoom binding, per-card placement
(setScreenTransform), ResizeObservers, link ends and path scheduling — is now in one place. Live: a canvas board's
cards in the node layer, every link meeting its card, no errors. Left, named: the thought map (ideation-ui) still draws
its nodes as markup — kept, it holds no live content; moving it onto the node layer is a choice for when it does.
Then, the last copies the two surfaces kept of the same thing, each now defined once: where a node sits on the plane
(rkf-core 4.17.0 boardPlace), the plane's dot grid and arrowhead and each drawing as SVG (rkf-ui 0.20.0 drawings:
CANVAS_BACKDROP, markShape / drawMark); the editor keeps only its page grid. Viewer redeployed (29/29, live check as
before); editor pushed (35/35, canvas-moves).

## Step 6 — a map's place, view and look (2026-12-30)

Found: the editor (wity-app system-renderer) and the reader (viewer system-embed) each draw a map's frame their own
way around the one painter, and differ — where a region's corners go, framing, arrowheads, pan/zoom. Under it, a
map's place was two things at once: an asset on the earth kept lat/lon *and* x/y, the model holding the drawing's
projection (setSpatial / reproject wrote drawn pixels into the assets; clearSpatial erased the map's space when its
world map was turned off). Taking a map off the earth converted nothing: through MCP its assets fell to 0,0 and its
regions' lat/lon were read as x/y.

Two layers, one mapping between them (agreed with the user):
- *Where a thing is* — in its map's own space, the only position kept: the earth (lat/lon) or a plane (x/y);
  `coordFields` is that space, stored with the map. One space per map; a thoughtbook may hold maps of either.
  A type's own coordFields only name where it keeps the two coordinates.
- *Where it is drawn* — derived, never kept: a projection { project(a,b)→{x,y}, unproject(x,y)→{a,b} } from the
  map's space to the drawing plane — the world map's when it is shown, else the earth's flat projection
  (EARTH_PLANE), the identity for a plane. A drag is the same mapping back.
- A change of space is one model operation that converts every position (assets, regions) once, through a
  projection; given none (taken onto the earth through MCP), what has no place is reported unplaced, as now.

Order: system-core (projection out of the model; EARTH_PLANE; the space change) → authoring's map.set off on it →
ui-compute's placement and framing, pure and tested → system-ui's one map view (svg, arrowheads, ground, layers,
pan/zoom, the world map) → a map's style vocabulary (initials today's colours), included by rkf-ui → the viewer and
the editor on the view → time (§4.4).

### Step 6 done — live 2026-12-30

Released: system-core 0.31.0 (moveToSpace; projection out of the model), system-ui-compute 0.26.0–0.26.2 (placement,
EARTH_PLANE, frameOf/fitTo, dataAt, every region's drawn points, aspect lanes too), system-ui 0.31.0–0.31.3
(mountSystemMap: one map view — svg in flow, per-view arrowheads, ground, layers, pan/zoom on the canvas only, the
world map, holdGround, seenAt; MAP_VARIABLES / MAP_STYLE_VOCABULARY; a painter with no fixed colours),
graph-ui-compute 0.3.3 (bindPanZoom pans), authoring 0.109.0/0.109.1, rkf-ui 0.21.0 (the thoughtbook vocabulary
includes system-map). The viewer and the editor draw through the one view; their own frames removed.

On it: wity-mcp, vritti-ideator, vritti-ideator-styles (npm ci on the servers, restarted, online); the styles seed's
Default sets system-map.* (label in its ink, plates on its card surface and rule — Technical follows), and the kept
Default took them by migrate:preset-tokens (22 tokens, logged, rollback-able). wity-cli's thoughtbook domain, Mati's
list (gen-dial sage, applied, read back). Every host on authoring 0.109.1, deployed: the chat, the four studios, brand
studio + content planner, all seven agent-studio apps, streams, support, and each website page whose bundle carries
authoring. Not deployed, waiting on others' uncommitted edits in those repos: nity's three pages, the video-studio
landing pages (committed and pushed; deploy when those edits land).

Next: 6.2 time (flow dots, a board's timeline), then step 7.

### Step 6.2a done — what flows, on a map (live 2026-12-30)

Found: only the site's system hero drew flow (its own painter, the source's first signal as the level, a frame loop);
the editor and the reader showed a run's values (paintLive) but nothing moving on the lines.

Now one way, on every surface: ui-compute 0.26.3 `flowLevel(rules, sourceState, features)` — what flows along a line is
what the behaviour says (the source feature of its type's first influence rule), how much is the source's value along
that feature's range; null where nothing is said to flow. system-ui 0.31.4–0.31.5 `view.flow(levelOf, { running })` —
dots on the line's painted path, under the assets, dimmed with it, re-synced after every draw; pace changed in place
(Web Animations), no frame loop or timer; standing while paused; still under reduced motion; the look's
`system-map.flow`. The viewer and the editor call it beside paintLive; the editor's state keeps the running
behaviour's influence (appliedInfluence) and which run was stopped (simStopped: a stopped run shows nothing of itself,
even when drawn again — before, its values came back). Default look and the kept Default set system-map.flow.
Suites: viewer test:system-flow, wity-app test:system-flow (Chrome; with and without motion).

Left as it is: the site's system hero keeps its own painter (a demo; moving it onto the map view is a site change).
Next: 6.2b — a board's own timeline (things appearing, a run's status, actors' cursors) played by its reader.

### Step 6.2b — a board's time: graph events, and the acts that cause them (decided with the user 2026-12-30)

"A board's timeline" named three things: its history (how it came to be), a reveal its author scripts, and people's
presence while working. First taken as one stream of DIAL acts — over-unified: a cursor or a scripted reveal is no
deed, and forcing every occurrence into DIAL's eight performatives would close an open layer and couple L0 graph to L0
exchange. Corrected the same day, on finding graph-headless already holds the graph's own time (SessionLog,
ActorRegistry, PresenceState — wity-app's live cursors run on them). Two layers, joined by a link:

- *Graph events* (graph layer, open types) — whatever happens on a graph over time: data changed, a node appearing, a
  cursor, a selection, a reveal's step, a simulation's tick. SessionLog's `{ id, type, actorId, t, payload }` — and
  graph-player's input, the same shape (time named `t` in both; SessionLog's `timestamp` still read). Presence and
  scripted reveals are sources of these; none pretends to be a speech act.
- *Acts* (DIAL layer, @wity.ai/dial-act 0.2) — deeds: `{ id?, performative, actor, t, about, payload? }` — a change
  executed (payload: dial-change's steps), a state declared (the editor's whole-document save is one: it states the
  board as it now is), something said or asked. Kept where deeds are done: the board's server records each applied
  change. A thought map's acts are read from its thoughts' and runs' own records, never copied (one truth per fact).
- *The link* — an event a deed caused names it: `cause` (the act's id). Either way can then be followed without either
  layer knowing the other's vocabulary: what a proposal changed, one person's deeds replayed, which conversation led
  to a card, who was present when something was decided. Events with no act (presence, reveals) and acts touching no
  graph (a conversation turn) both stay valid.
- *History replay* — the board at t: the latest declared state up to t, then every executed change after it, applied
  by the same applyBoard the server runs; played, it yields graph events (with their cause) for the canvases.
  A declare is kept as what changed since the state before it (an encoding of storage, not a different act).
- *Who sees a board's history*: the author's setting on that chain of thought, changeable at any time (editors only,
  readers, readers without names) — never hardcoded. Unset: editors only.

Order: graph events' one shape (`t` in SessionLog and graph-player) → the ideator records acts (an act log per board,
appended where changes and saves are applied; declares as deltas; the history setting beside sharing; a read that
honours it) → authoring's command to set who sees it → a thought map's acts read from its records → replay on both
canvases (acts → graph events → graph-player) → scripted reveals (graph events authored in the document) → presence
recorded with a session, where wanted.

#### 6.2b progress (2026-12-30)

Done and live:
- graph-headless 0.4.8 (an event's time is `t`; `cause` names the act that made it) and 0.4.9 (snapshotDelta /
  applySnapshotDelta / deltaUids / isEmptyDelta — exact, any graph's). dial-act 0.2 (acts are deeds; an act may carry
  its id). rkf-core 4.17.1 changedElements (what an act changed, by the board's own element ids).
- vritti-ideator: every write of a board's document is an act, kept where every write ends (knowledgeGraphWritten),
  as a delta from the document it replaced (read in the same step); the revision before is always kept first (its act,
  or the state found there), so replay starts from a kept state. Who sees it: sharingSettings.history (editors unset ·
  readers · readers-unnamed), its owner's at any time; getHistory honours it. migrate:board-history-about corrected the
  first hour's acts.
- authoring 0.109.3: board.sharing.set history, board.history.read, HISTORY_SHOWN (the ideator's test guards the two
  lists). wity-mcp on authoring's ideatorBoardStore (gained board_history_read, history, and remix, which it lacked).
  Mati's list and wity-cli's domains on 0.109.3.

Replay (2026-12-30, later):
- graph-player 0.3.1 (a played event carries its cause). authoring 0.109.4–0.109.6 board-acts.js: readActs, actEvents,
  boardAfter, describeAct, and actTimeline — the timeline a reader plays, whatever draws it (the player and graph
  library passed in: no dependency). rkf-ui 0.22 `./history` historyBar: the controls every surface shows (a change
  back or forward, play, speed, close; who did what, when; its keys its own while shown); a changed card .rk-changed.
- Viewer (live): a History button for whoever the board lets see it, played on its canvas where the reader looks.
  Editor (wity-app): the same, shown over the editor in a read-only <rkf-editor> — the board being edited is never
  loaded with a past state; `loadData(…, { view })` keeps where it is looked at.
- A thought map's history is its records: its existing replay ("Replay how it was thought") plays its thoughts at the
  times they were made; getHistory answers `from: 'records'` for one.

Hosts: every app and site page carrying authoring is on 0.109.6 and deployed (nity held: another session's edit). The editors of boards
of one model (system, workbook, matrix pages) have no History button yet — their boards' history plays in the viewer.
A look's changes are the styles service's and are not in a board's history. Next: scripted reveals (graph events
authored in the document; the viewer's card reveal moved onto graph-player), then presence recorded with a session.

#### 6.2b — presence kept with a session's recording (done 2026-12-31)
- Opt-in per session: the session creator's recording switch (startRecording/stopRecording) is the one consent; everyone in it is told, before joining and while in it.
- Each person's own client keeps its own presence as graph events ({t, type, payload}; open types: presence:cursor, presence:cursor-gone, presence:select …) — sessions-presence's PresenceRecorder, driven by the shared Presence layer.
- The sessions service keeps them with the recording (session-presence collection), within its stretches (recording.stretches {from,to}; a minute's grace after stopping); read by the recording's rule: the creator sees everyone's, anyone else their own.
- Surfaces: design + video studios and the wity-app board editor all on the one presence layer (the editor's own cursor wire removed).
- The creator's switch is the presence layer's (sessions-presence 0.6 setRecording/canRecord): studios and editor alike. The editor notes presence:select { ids }.
- Replay (done 2026-12-31): authoring 0.110 sessionTimeline — a recorded stretch played in its own time: the board folded to its start, its acts at their moments, presence folded into a graph-headless PresenceState (so the live cursor overlay draws it). The service says a recording's stretches (getRecording). wity-app's History view offers them beside the board's history (rkf-ui 0.23 historyBar clock).
- Selections drawn in a replay (rkf-ui 0.23.1 .rk-selected-by, the person's colour); a seek settles each person once (authoring 0.110.1).
- History on every board page (done 2026-12-31): wity-app's shared page owns toggleHistory; one-model boards drawn by authoring 0.111 standaloneBoardDoc (moved from the viewer: one way everywhere).
- Read-only embeds (done 2026-12-31): a read-only thoughtbook passes readonly to each embed — map without tools, workbook as read, matrix/table via workbook-ui's read drawings, simulation in its viewer mode.
- Not yet: look changes are not in a board's history; the viewer offers no sessions (readers are not in them).

### §4.5 done (2026-12-31)

- *A table* — its home is a table embed, never HTML in a text block (the untracked design note
  wity-rkf/docs/guide/formulas-and-tables.md, §2, built). rkf-core 4.18.1: markdown's and HTML's tables are a table to
  make (TABLE_SOURCE: columns, rows, each cell's markdown), refused by normalizeBlocks so a route that forgets fails.
  authoring 0.112.0 tableBlocks makes it a table embed (columns from the header, a number column when every cell is a
  number, formatting kept; in a callout, after it); card.add / card.update use it, and the app's paste the same
  function (createAuthoring().tableBlocks). Pasted into a row's cell (no embeds there), a table stays its text.
  rkf-core 4.19.0 checkEditedBlocks: an edit (block.insert / block.update / a card's blocks) never puts a table's
  markup in a text block; reading and undo are not checked. The 8 tables stored broken on 5 boards were made table
  embeds by their owner's commands (board_apply, dry-run first against each board's document: same place, the
  columns and rows card.add makes, nothing else changed), so each repair is an act in its history;
  migrate:board-tables-check finds none now.
- *Diagrams in the look* — rkf-ui 0.24.0 lookedSource: a diagram's colours and font from the look's tokens where it is
  drawn (a source with its own theme keeps it); 0.25.0 redrawDiagrams(root), which the editor calls on each card when
  the look's CSS changes (whiteboard-renderer #applyStyle → ContentCard.restyle).
- *A map in a card* (wity-app) — no floating key metrics over it; its frame says what it holds (contentsText), as the
  viewer's; read-only, its title is not typed in; the map's tool column never taller than its map (it scrolled over
  the frame and the cards below on a short one).
- *A map box under 32px* — refused on purpose, with its reason ("height is a number from 32 to 400": one line of
  label); system-ui-compute's validateTypeStyle. No change.
- Not done here: formulas in a sentence (§1 of that design note) — the guide's rule (Unicode in a sentence, $$ on a
  line) stands.
