import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {chromium} from 'playwright-core';

const path = resolve('dist/index.html');
const html = await readFile(path, 'utf8');
const embedded = html.match(/<script id="manual-pdf"[^>]*>([^<]*)<\/script>/);
assert.ok(embedded, 'build contains a manual slot');
if (embedded[1].trim()) {
  await import('./page-playback.mjs');
  await import('./browser.mjs');
} else {
  const browser = await chromium.launch({channel: 'chrome', headless: true});
  try {
    const page = await browser.newPage({viewport: {width: 1440, height: 900}, reducedMotion: 'reduce'});
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(pathToFileURL(path).href);
    await page.locator('#manual-empty').waitFor();
    assert.match(await page.locator('#help-source-link').getAttribute('href'), /6123835\.pdf$/);
    await page.locator('#help-exit').click();
    const stage = page.locator('#stage[data-ready=true]');
    await stage.waitFor();
    const box = await stage.boundingBox();
    for (const [x, y] of [[.53,.52], [.58,.52], [.5,.6], [.5,.45], [.6,.6]]) {
      await page.mouse.click(box.x + box.width * x, box.y + box.height * y);
      if (await page.locator('#selected-piece').isVisible()) break;
    }
    const piece = await page.locator('#piece-name').innerText();
    assert.ok(piece.trim());
    await page.getByRole('button', {name: 'Show placement'}).click();
    await page.locator('#stage[data-isolated=true]').waitFor();
    await page.locator('#play[aria-label="Play build"], #play[aria-label="Replay build"]').waitFor();
    assert.equal(await page.locator('#piece-name').innerText(), piece);
    assert.deepEqual(errors, []);
    console.log('PASS: clean build links to the original booklet and replays a picked brick.');
  } finally { await browser.close(); }
}
