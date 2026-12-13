import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GraphAbstract } from '@wity/graph-headless';
import { drawGraph, drawNode, graphContext } from '../src/index.js';
import { STYLE_VOCABULARY } from '../src/style-vocabulary.js';
import { GRAPH_CSS } from '../src/index.js';

const g = () => {
    const graph = new GraphAbstract();
    graph.addNode({ uid: 'a', type: 'continuant', label: 'A <b>', data: { x: 0, y: 0, w: 100, h: 50, role: 'evidence', kind: 'continuant' } });
    graph.addNode({ uid: 'b', type: 'continuant', label: 'B', data: { x: 200, y: 0, w: 100, h: 50 } });
    graph.addNode({ uid: 'p', type: 'para', label: 'inside' });
    graph.addEdge({ uid: 'e', srcUid: 'a', targetUid: 'b', type: 'rkf:supports' });
    graph.addEdge({ uid: 'c', srcUid: 'a', targetUid: 'p', type: 'contains', data: { rel: 'blocks', index: 0 } });
    return graph;
};

test('places nodes, draws links between placed ends, escapes, skips nesting', () => {
    const { html, width, height } = drawGraph(g());
    assert.equal(width, 348); assert.equal(height, 98);
    assert.match(html, /data-node-uid="a"[^>]*data-node-kind="continuant"[^>]*data-node-role="evidence"/);
    assert.match(html, /class="kg-port"[^>]*data-node-uid="a"[^>]*data-node-kind="continuant" data-node-role="evidence"/);
    assert.match(html, /A &lt;b&gt;/);
    assert.equal((html.match(/class="kg-edge"/g) || []).length, 1);
    assert.match(html, /data-edge-type="rkf:supports" d="M/);
    assert.doesNotMatch(html, /data-node-uid="p"/); // not placed: drawn only inside its container
});

test('kinds draw their nodes; children drawn in order inside', () => {
    const drawers = { continuant: (n, ctx) => `<h3>${ctx.escape(n.label)}</h3>${ctx.children(n, 'blocks')}`, para: (n) => `<p>${n.label}</p>` };
    const graph = g();
    const ctx = graphContext(graph, { drawers });
    assert.match(drawNode(graph.getNode('a'), ctx), /<h3>A &lt;b&gt;<\/h3><div class="kg-child" data-node-uid="p" data-node-type="para"><p>inside<\/p>/);
});

test('empty graph draws nothing', () => assert.deepEqual(drawGraph(new GraphAbstract()), { width: 0, height: 0, html: '' }));

test('every look the CSS reads is a token of the vocabulary', () => {
    const used = new Set([...GRAPH_CSS.matchAll(/var\(--kg-([a-z-]+)/g)].map((m) => m[1]));
    assert.deepEqual([...used].sort(), Object.keys(STYLE_VOCABULARY.tokens).sort());
});
