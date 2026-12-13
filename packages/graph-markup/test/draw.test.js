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
    graph.addEdge({ uid: 'f', srcUid: 'b', targetUid: 'a', type: 'derives-from', data: { role: 'composition:image' } });
    graph.addEdge({ uid: 'c', srcUid: 'a', targetUid: 'p', type: 'contains', data: { rel: 'blocks', index: 0 } });
    return graph;
};

test('places nodes, draws links between placed ends, escapes, skips nesting', () => {
    const { html, width, height } = drawGraph(g());
    assert.equal(width, 348); assert.equal(height, 98);
    assert.match(html, /data-node-uid="a"[^>]*data-node-kind="continuant"[^>]*data-node-role="evidence"/);
    assert.match(html, /class="kg-port"[^>]*data-node-uid="a"[^>]*data-node-kind="continuant" data-node-role="evidence"/);
    assert.match(html, /A &lt;b&gt;/);
    assert.equal((html.match(/class="kg-edge"/g) || []).length, 2);
    assert.match(html, /data-edge-type="rkf:supports" d="M/);
    assert.match(html, /data-edge-type="derives-from" data-edge-role="composition:image" d="M/);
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

test('a node of a type not registered is shaped as its kind: a run as an occurant, a card as a continuant', () => {
    const graph = new GraphAbstract();
    graph.addNode({ uid: 'r', type: 'rkf-run', label: 'Why?', data: { x: 0, y: 0, kind: 'occurant' } });
    graph.addNode({ uid: 'c', type: 'rkf-env', label: 'A', data: { x: 400, y: 0, kind: 'continuant' } });
    graph.addEdge({ uid: 'e', srcUid: 'r', targetUid: 'c', type: 'has-output' });
    const ctx = graphContext(graph);
    assert.deepEqual([ctx.box('r').w, ctx.box('r').h], [240, 136]);
    assert.deepEqual([ctx.box('c').w, ctx.box('c').h], [240, 272]);
    const { html } = drawGraph(graph);
    assert.match(html, /data-port="r:out"[^>]*data-node-kind="occurant"[^>]*cy="59.84"/, 'its port where an occurant has it');
    assert.match(html, /data-port="c:in"[^>]*cy="119.68"/, 'and a card where a continuant has it');
    assert.match(html, /data-edge-type="has-output" d="M/);
});
