// writes assets/wrong-way/marks-act2.json from assets/wrong-way/marks-act2.js:  node tools/wrong-way-marks.mjs
import { writeFileSync, readFileSync } from 'node:fs';
const src = readFileSync(new URL('../assets/wrong-way/marks-act2.js', import.meta.url), 'utf8');
const { MARKS, PLAN } = await import('data:text/javascript;base64,' + Buffer.from(src).toString('base64'));
const about = { what: "Wrong Way, Act Two: every place a person or a hand prop goes. Written by tools/wrong-way-marks.mjs from marks-act2.js; edit that.",
  frame: "assets/understudy/scenery.js's api-local: origin the middle of the proscenium line on the deck, metres, +x stage right = the audience's left, +z upstage (the house is -z), y up from the deck.",
  ry: "the turn about y of a body whose front is +z at 0: 3.142 faces the house, 0 upstage, 1.571 the audience's left (+x), -1.571 its right (-x)",
  y: "stand/enter/exit/lean: the floor under the feet; sit/lie: the top of the seat; prop: the surface it rests on (a hook: the hook)", kinds: ['stand', 'sit', 'lean', 'lie', 'enter', 'exit', 'prop'] };
const body = Object.entries(MARKS).map(([k, v]) => `  ${JSON.stringify(k)}: {\n${Object.entries(v).map(([n, m]) => `    ${JSON.stringify(n)}: ${JSON.stringify(m)}`).join(',\n')}\n  }`).join(',\n');
writeFileSync(new URL('../assets/wrong-way/marks-act2.json', import.meta.url), `{\n"about": ${JSON.stringify(about, null, 1)},\n"plan": ${JSON.stringify(PLAN)},\n"scenes": {\n${body}\n}\n}\n`);
console.log(Object.keys(MARKS).length, 'scenes', Object.values(MARKS).reduce((a, s) => a + Object.keys(s).length, 0), 'marks');
