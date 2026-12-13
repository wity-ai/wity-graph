/**
 * What of a knowledge graph's drawing can be styled — this package's contract. The drawing reads each token as
 * var(--kg-<token>), and the markup carries the targets' attributes (a test keeps them one list).
 *
 * Plain data, imported on its own (@wity-ai/graph-markup/style-vocabulary): @wity-ai/knowledge-style checks a style
 * against it wherever one is checked, and a kind's vocabulary includes it, so one board style sets the graph's look
 * under any kind. The graph itself knows nothing of it.
 */
export const STYLE_VOCABULARY = Object.freeze({
    id: 'graph',
    prefix: 'kg',
    // initial: what the graph is drawn with when no style sets it (the stylesheet falls back to it too: GRAPH_CSS)
    tokens: Object.freeze({
        'paper': { type: 'color', keywords: ['transparent'], initial: 'transparent' },   // behind the graph
        'ink': { type: 'color', keywords: ['inherit'], initial: 'inherit' },             // a node's words
        'font': { type: 'font', keywords: ['inherit'], initial: 'inherit' },
        'node-fill': { type: 'color', initial: '#ffffff' },
        'node-border': { type: 'color', initial: '#e2e8f0' },
        'node-radius': { type: 'length', max: 48, initial: '8px' },
        'edge-color': { type: 'color', initial: '#94a3b8' },
        'edge-width': { type: 'length', max: 12, initial: '1.5px' },
        'port-color': { type: 'color', initial: '#6b7280' },
        'port-radius': { type: 'length', max: 24, initial: '7px' },
        'port-ring': { type: 'color', keywords: ['transparent'], initial: '#ffffff' },   // around a port, over a link
        'selected': { type: 'color', initial: '#f97316' },       // the ring around what is selected
        'link-draft': { type: 'color', initial: '#6366f1' },     // a link being drawn, before it is dropped
    }),
    targets: Object.freeze({
        node: Object.freeze({ attr: 'data-node-type', pattern: /^[a-z][a-z0-9-]*$/, any: true }),
        kind: Object.freeze({ attr: 'data-node-kind', values: Object.freeze(['continuant', 'occurant']) }),
        edge: Object.freeze({ attr: 'data-edge-type', pattern: /^[a-z][a-z0-9:-]*$/, any: true,
            tokens: Object.freeze(['edge-color', 'edge-width']) }),
        role: Object.freeze({ attr: 'data-node-role', pattern: /^[a-z][a-z0-9-]*(:[a-z][a-z0-9-]*)?$/, any: true }),
        // what a link is for, beside what relation it is (a composition's link to its thought: composition:image)
        'edge-role': Object.freeze({ attr: 'data-edge-role', pattern: /^[a-z][a-z0-9-]*(:[a-z][a-z0-9-]*)?$/, any: true,
            tokens: Object.freeze(['edge-color', 'edge-width']) }),
    }),
});
