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
    tokens: Object.freeze({
        'paper': { type: 'color' },          // behind the graph
        'ink': { type: 'color' },            // a node's words
        'font': { type: 'font' },
        'node-fill': { type: 'color' },
        'node-border': { type: 'color' },
        'node-radius': { type: 'length', max: 48 },
        'edge-color': { type: 'color' },
        'edge-width': { type: 'length', max: 12 },
        'port-color': { type: 'color' },
        'port-radius': { type: 'length', max: 24 },
        'selected': { type: 'color' },       // the ring around what is selected
        'link-draft': { type: 'color' },     // a link being drawn, before it is dropped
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
