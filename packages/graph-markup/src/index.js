/**
 * A knowledge graph drawn — pure: a graph in, markup out; no DOM and no framework (as scene-page is for a scene).
 * The graph is graph-headless's (any object answering getNodes / getEdges: a GraphAbstract, a view of one); a link's
 * route is graph-headless's link geometry. Only the drawing of them is here. What a node of a kind shows is the kind's:
 * it gives a drawer for its node types. The look is the `graph` style vocabulary's CSS variables (./style-vocabulary).
 *
 *   drawGraph(graph, options?)     { width, height, html }: one <svg> — links, then a <foreignObject> per placed node
 *   drawNode(node, ctx)            one node's <foreignObject> (a mounted graph patches node by node)
 *   drawEdge(edge, ctx)            one link's <path>, or '' when either end is not placed
 *   drawPorts(node, ctx), portsOf  where links meet a node (its type's ports), each a <circle> carrying the node's type and
 *                                  kind and role — so a style colours them as its node, and a kind hides those it has no use for
 *   graphContext(graph, options?)  the ctx those take: { graph, box(uid), content(node), children(node, rel), drawers }
 *   escapeHtml, escapeAttr         for drawers
 *
 * options
 *   drawers   { [nodeType]: (node, ctx) => html } — a type with none is drawn as its label, so nothing goes unseen
 *   place     (node) => { x, y, w, h } | null — where a node sits; default: the node's own (x/y/w/h, or data.x…), its
 *             type's size when it states none. null: not placed (drawn only inside what contains it)
 *   edges     (edge) => boolean — which links are drawn as lines (default: all but `contains`, which is nesting)
 *   pad       the margin round the drawn graph (default 24)
 */
import { STYLE_VOCABULARY } from './style-vocabulary.js';
import { computeNodeLinkPath, getNodeTypeConfig, getPortDots, NODE_TYPES } from '@wity/graph-headless';

/**
 * How a node is laid out and where its links meet it: its type's, where its type is registered; else its kind's (a
 * thoughtbook's card is a continuant, its run an occurant), else the default. One answer for size, ports and paths.
 */
const shapeType = (node) => (NODE_TYPES[node.type] || !NODE_TYPES[node.data?.kind] ? node.type : node.data.kind);

export const escapeHtml = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
export const escapeAttr = (s) => escapeHtml(s).replace(/"/g, '&quot;').replace(/'/g, '&#39;');

const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : undefined);
const NESTING = 'contains';

/** Where a node sits by its own word: x/y/w/h on it, or in its data; its type's size when it gives none. */
export function ownPlace(node) {
    const d = node.data ?? {};
    const x = num(node.movedX ?? node.x ?? d.x), y = num(node.movedY ?? node.y ?? d.y);
    if (x === undefined || y === undefined) return null;
    const { layout = {} } = getNodeTypeConfig(shapeType(node)) ?? {};
    return { x, y, w: num(node.w ?? d.w) ?? layout.width ?? 200, h: num(node.h ?? d.h) ?? layout.height ?? 80 };
}

const labelDrawer = (node, ctx) => `<div class="kg-label">${ctx.escape(node.label || node.data?.label || node.uid)}</div>`;

export function graphContext(graph, { drawers = {}, place = ownPlace } = {}) {
    const boxes = new Map();
    const box = (uid) => {
        if (!boxes.has(uid)) { const n = graph.getNode(uid); boxes.set(uid, n ? place(n) : null); }
        return boxes.get(uid);
    };
    const ctx = {
        graph, drawers, box,
        escape: escapeHtml, attr: escapeAttr,
        /** What a node shows: its kind's drawing of it, or its label. */
        content: (node) => (drawers[node.type] ?? labelDrawer)(node, ctx),
        /** What a node contains (contains links, in their order, of one rel when named), each drawn. */
        children: (node, rel) => graph.getOutgoing(node.uid, NESTING)
            .filter((e) => rel === undefined || e.data?.rel === rel)
            .sort((a, b) => (a.data?.index ?? a.data?.order ?? 0) - (b.data?.index ?? b.data?.order ?? 0))
            .map((e) => graph.getNode(e.targetUid)).filter(Boolean)
            .map((child) => `<div class="kg-child" data-node-uid="${escapeAttr(child.uid)}" data-node-type="${escapeAttr(child.type)}"${kindAttr(child)}>${ctx.content(child)}</div>`)
            .join(''),
    };
    return ctx;
}

/** What a node means in its domain — its role (a card's: claim, hypothesis …), where its graph says. */
/** What a node or link is for, beside its type (a card's role; a composition's link): data-<node|edge>-role. */
const roleAttr = (item, of = 'node') => (item.data?.role ? ` data-${of}-role="${escapeAttr(item.data.role)}"` : '');
/** What a node is in Basic Formal Ontology, where its graph says (continuant: it persists; occurant: it happens). */
const KINDS = new Set(['continuant', 'occurant']);
const kindAttr = (node) => (KINDS.has(node.data?.kind) ? ` data-node-kind="${node.data.kind}"` : '');

export function drawNode(node, ctx) {
    const b = ctx.box(node.uid);
    if (!b) return '';
    return `<foreignObject class="kg-node" data-node-uid="${escapeAttr(node.uid)}" data-node-type="${escapeAttr(node.type)}"${kindAttr(node)}${roleAttr(node)}`
        + ` x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}"><div xmlns="http://www.w3.org/1999/xhtml" class="kg-node-body">`
        + `${ctx.content(node)}</div></foreignObject>`;
}

export function drawEdge(edge, ctx) {
    const s = ctx.box(edge.srcUid), t = ctx.box(edge.targetUid);
    if (!s || !t) return '';
    const src = ctx.graph.getNode(edge.srcUid), tgt = ctx.graph.getNode(edge.targetUid);
    const d = computeNodeLinkPath({ type: shapeType(src), ...s }, { type: shapeType(tgt), ...t }, getNodeTypeConfig,
        edge.data?.srcPort ?? 'out', edge.data?.targetPort ?? 'in');
    return `<path class="kg-edge" data-edge-uid="${escapeAttr(edge.uid)}" data-edge-type="${escapeAttr(edge.type)}"${roleAttr(edge, 'edge')} d="${escapeAttr(d)}"/>`;
}

/** A node's link points, each [key, markup] — the key (`uid:port`) names it, so a mounted graph patches them one by one. */
export function portsOf(node, ctx) {
    const b = ctx.box(node.uid);
    if (!b) return [];
    return getPortDots({ ...node, ...b, type: shapeType(node) }, getNodeTypeConfig).filter((p) => Number.isFinite(p.x)).map((p) => {
        const key = `${node.uid}:${p.portId}`;
        return [key, `<circle class="kg-port" data-port="${escapeAttr(key)}" data-node-uid="${escapeAttr(node.uid)}"`
            + ` data-node-type="${escapeAttr(node.type)}"${kindAttr(node)}${roleAttr(node)} data-side="${p.side}" cx="${p.x}" cy="${p.y}" r="7"/>`];
    });
}

export const drawPorts = (node, ctx) => portsOf(node, ctx).map(([, html]) => html).join('');

export function drawGraph(graph, { edges = (e) => e.type !== NESTING, pad = 24, ...options } = {}) {
    const ctx = graphContext(graph, options);
    const nodes = graph.getNodes().filter((n) => ctx.box(n.uid));
    if (!nodes.length) return { width: 0, height: 0, html: '' };
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const n of nodes) {
        const b = ctx.box(n.uid);
        x0 = Math.min(x0, b.x); y0 = Math.min(y0, b.y); x1 = Math.max(x1, b.x + b.w); y1 = Math.max(y1, b.y + b.h);
    }
    x0 -= pad; y0 -= pad;
    const width = x1 + pad - x0, height = y1 + pad - y0;
    const lines = graph.getEdges().filter(edges).map((e) => drawEdge(e, ctx)).join('');
    const html = `<svg class="kg-graph" xmlns="http://www.w3.org/2000/svg" viewBox="${x0} ${y0} ${width} ${height}" width="${width}" height="${height}">`
        + `<g class="kg-edges">${lines}</g><g class="kg-nodes">${nodes.map((n) => drawNode(n, ctx)).join('')}</g>`
        + `<g class="kg-ports">${nodes.map((n) => drawPorts(n, ctx)).join('')}</g></svg>`;
    return { width, height, html };
}

// a token as the stylesheet reads it: its variable, falling back to its initial — one source for both (the vocabulary)
const v = (name) => `var(--kg-${name}, ${STYLE_VOCABULARY.tokens[name].initial})`;

/** The drawing's own rules: every look a variable of the graph vocabulary, so a board style sets it. */
export const GRAPH_CSS = `
.kg-graph { background: ${v('paper')}; font-family: ${v('font')}; color: ${v('ink')}; overflow: visible; }
.kg-edge { fill: none; stroke: ${v('edge-color')}; stroke-width: ${v('edge-width')}; }
.kg-node-body { box-sizing: border-box; width: 100%; height: 100%; background: ${v('node-fill')};
  border: 1px solid ${v('node-border')}; border-radius: ${v('node-radius')}; overflow: hidden; }
.kg-node[aria-selected="true"] > .kg-node-body:has(> .kg-label) { box-shadow: inset 0 0 0 2px ${v('selected')}; }
.kg-port { fill: ${v('port-color')}; r: ${v('port-radius')}; stroke: ${v('port-ring')}; stroke-width: 1.5; opacity: .35;
  transition: opacity 120ms ease; pointer-events: none; }
.kg-port[data-hot] { opacity: 1; }
.kg-port[data-side="output"] { pointer-events: auto; cursor: crosshair; }
.kg-link-draft { fill: none; stroke: ${v('link-draft')}; stroke-width: 1.5px; stroke-dasharray: 6 4; pointer-events: none; }
.kg-label { padding: 8px 10px; }
.kg-node, .kg-edge { transition: opacity 260ms ease; }
[data-kg-hidden] { opacity: 0; pointer-events: none !important; }
`;
