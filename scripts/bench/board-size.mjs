// Run from wity-authoring (its node_modules): node --max-old-space-size=4096 ../wity-graph/scripts/bench/board-size.mjs 1000
// Today's path for one call to the board service: the stored document parsed, the commands run, the document written.
import * as graph from '@wity/graph-headless';
import * as rkf from '@wity-ai/rkf-core';
import * as system from '@wity-ai/system-core';
import * as sim from '@wity-ai/system-sim';
import * as systemView from '@wity-ai/system-ui-compute';
import * as workbook from '@wity-ai/workbook';
import * as decisions from '@wity-ai/decision-binding';
import { DOMParser } from '@xmldom/xmldom';
import { createSimulation } from '@wity-ai/game-sim';
import { createAuthoring } from '/home/ankur/flabs/hais-pkgs/wity-authoring/src/index.js';
graph.setXmlParser(new DOMParser());
const A = createAuthoring({ graph, rkf, system, sim, systemView, workbook, decisions, simulation: createSimulation() });
const ms = (t) => Math.round(performance.now() - t);
const N = Number(process.argv[2]);
const text = (i) => `Claim ${i}: a paragraph of ordinary length, about as long as a card's note usually is — one or two sentences that say what this card holds and why it matters.`;
let xml = '', t, batches = 0, worst = 0;
// built 200 commands per call, as the service allows; links to the card before (a chain) plus every 10th to card 0
const uids = [];
t = performance.now();
for (let i = 0; i < N; i += 200) {
  const steps = [];
  for (let j = i; j < Math.min(N, i + 200); j++) steps.push({ command: 'card.add', payload: { markdown: text(j), at: { x: (j % 50) * 420, y: Math.floor(j / 50) * 300 } }, as: 'c' + j });
  const t1 = performance.now();
  const out = A.applyBoard('notebook', xml, steps, {});
  worst = Math.max(worst, ms(t1)); batches++;
  xml = out.xml;
  for (const r of out.results) uids.push(r.cardUid);
}
const buildMs = ms(t);
for (let i = 1; i < N; i += 200) {
  const steps = [];
  for (let j = i; j < Math.min(N, i + 200); j++) steps.push({ command: 'link.add', payload: { from: uids[j], to: uids[j - 1], role: 'rkf:supports' } });
  xml = A.applyBoard('notebook', xml, steps, {}).xml;
}
// one small edit on the full board: what every later call costs
t = performance.now();
const one = A.applyBoard('notebook', xml, [{ command: 'card.update', payload: { cardUid: uids[N >> 1], markdown: 'Edited.' } }], {});
const editMs = ms(t);
t = performance.now(); A.openBoard('notebook', xml); const openMs = ms(t);
console.log(JSON.stringify({ cards: N, links: N - 1, sizeMB: +(xml.length / 1e6).toFixed(2), buildCalls: batches, buildMs, worstCallMs: worst, oneEditMs: editMs, openMs, rss: Math.round(process.memoryUsage().rss / 1e6) + 'MB', changed: one.changed }));
