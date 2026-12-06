// Uso: node render.cjs "<query>" out/prefix [frames] [startFrame]
const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  const [query, prefix, framesArg, startArg] = process.argv.slice(2);
  const frames = +(framesArg || 1), start = +(startArg || 0);
  const params = new URLSearchParams(query);
  const W = +params.get('w') || 1600, H = +params.get('h') || 900;
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: W, height: H } });
  p.on('pageerror', e => console.log('pageerror:', e.message));
  p.on('console', m => { if (m.type() === 'error') console.log('console:', m.text()); });
  await p.goto('http://127.0.0.1:8765/studio.html?' + query);
  await p.waitForFunction(() => window.__ready, null, { timeout: 60000 });
  const t0 = Date.now();
  for (let i = start; i < frames; i++) {
    const t = frames === 1 ? 0 : i / (frames - 1);
    await p.evaluate(t => window.renderFrame(t), t);
    const data = await p.evaluate(() => window.capture('image/png'));
    const name = frames === 1 ? `${prefix}.png` : `${prefix}_${String(i).padStart(4, '0')}.png`;
    fs.writeFileSync(name, Buffer.from(data.split(',')[1], 'base64'));
    if (i % 10 === 0) console.log(name, ((Date.now() - t0) / 1000).toFixed(1) + 's');
  }
  await b.close();
})();
