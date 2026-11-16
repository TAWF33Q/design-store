// node scripts/render.cjs [fps]  -> out/video_silent.mp4 + out/events.json
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const path = require('path'), fs = require('fs');
(async () => {
  const root = path.resolve(__dirname, '..'), fps = +(process.argv[2] || 30);
  fs.mkdirSync(path.join(root, 'out'), { recursive: true });
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  await p.goto('file://' + path.join(root, 'index.html') + '?render');
  await p.waitForFunction(() => window.READY === true);
  const total = await p.evaluate(() => TOTAL);
  fs.writeFileSync(path.join(root, 'out/events.json'), JSON.stringify(await p.evaluate(() => ({ total: TOTAL, events: EVENTS }))));
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-i', '-',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', path.join(root, 'out/video_silent.mp4')], { stdio: ['pipe', 'inherit', 'inherit'] });
  const n = Math.round(total * fps);
  for (let i = 0; i < n; i++) {
    await p.evaluate(t => render(t), i / fps);
    const buf = await p.screenshot({ type: 'jpeg', quality: 95 });
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    if (i % 300 === 0) console.log(`frame ${i}/${n}`);
  }
  ff.stdin.end(); await new Promise(r => ff.on('close', r));
  await b.close(); console.log('done', n, 'frames');
})();
