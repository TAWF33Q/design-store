// node scripts/stills.mjs <outdir> t1 t2 ...  -> PNG frames at exact times
(async () => {
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const root = path.resolve(__dirname, '..');
const [out, ...times] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
await p.goto('file://' + path.join(root, 'index.html') + '?render');
await p.waitForFunction(() => window.READY === true);
for (const t of times) {
  await p.evaluate(t => render(+t), t);
  await p.screenshot({ path: path.join(out, `t${(+t).toFixed(2)}.png`) });
}
console.log('TOTAL', await p.evaluate(() => TOTAL));
await b.close();
})();
