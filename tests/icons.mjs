import { chromium } from 'playwright-core'; import { readFileSync } from 'node:fs';
const b = await chromium.launch({ channel: 'msedge' }), svg = readFileSync('public/icon.svg', 'utf8').replace('rx="24"', 'rx="0"');
for (const n of [192, 512]) { const p = await b.newPage({ viewport: { width: n, height: n } }); await p.setContent(`<style>*{margin:0}svg{display:block;width:${n}px}</style>${svg}`); await p.screenshot({ path: `public/icon-${n}.png` }); }
await b.close();
