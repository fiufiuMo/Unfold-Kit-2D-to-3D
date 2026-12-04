import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import {readFile, writeFile, mkdir, mkdtemp, rm} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';

const browser = await chromium.launch({channel:'chrome', headless:true});
try {
  const page = await browser.newPage({offline: true});
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  const open = async name => {
    await page.goto(new URL('../examples/dist/' + name + '.html', import.meta.url).href);
    await page.locator('#stage[data-ready=true]').waitFor();
    assert.equal(await page.locator('#picture-warning').isVisible(), false);
  };
  await mkdir('tools/picture/test/artifacts', {recursive: true});
  await open('plates');
  const stage = await page.locator('#stage').boundingBox();
  for (const y of [.5, .35, .65]) {
    await page.mouse.click(stage.x + stage.width / 2, stage.y + stage.height * y);
    if (await page.locator('#drawing .selected').count()) break;
  }
  assert.equal(await page.locator('#drawing .selected').count(), 1, 'a mesh pick highlights its source region');
  await page.locator('#drawing [data-part=spacer]').click({position:{x:4,y:4}});
  assert.equal(await page.locator('#stage').getAttribute('data-selected'), 'spacer');
  await page.getByRole('button',{name:'Replay placement'}).click();
  await page.waitForFunction(() => document.getElementById('readout').textContent.startsWith('2 of 3 seated.'));
  const progress = await page.locator('#explode').inputValue();
  await page.screenshot({path:'tools/picture/test/artifacts/plates.png', fullPage:true});
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.locator('#flat').click();
  assert.equal(await page.locator('#stage').getAttribute('data-selected'), 'spacer');
  assert.equal(await page.locator('#explode').inputValue(), progress);
  await page.locator('#parts [data-part=cap]').press('Enter');
  await page.locator('#replay-part').press('Enter');
  assert.match(await page.locator('#readout').innerText(), /3 of 3 seated/);
  await page.locator('#reset').click();
  assert.equal(await page.locator('#explode').inputValue(), '0');

  await open('arm');
  await page.locator('#parts [data-part=lower]').press('Enter');
  await page.locator('#explode').fill('50');
  const original = await page.locator('#readout').innerText();
  await page.getByLabel('Use alternate elbow bend').check();
  const alternate = await page.locator('#readout').innerText();
  assert.equal(original.split('image pixels')[0], alternate.split('image pixels')[0]);
  await page.screenshot({path:'tools/picture/test/artifacts/arm.png', fullPage:true});
  assert.notEqual(original.match(/angle (-?\d+)/)[1], alternate.match(/angle (-?\d+)/)[1]);
  await page.locator('#flat').click();
  assert.equal(await page.locator('#readout').innerText(), alternate);
  assert.equal(await page.locator('#stage').getAttribute('data-selected'), 'lower');
  await page.locator('#explode').fill('100');
  assert.match(await page.locator('#readout').innerText(), /coincide/);
  await page.locator('#reset').click();
  assert.equal(await page.getByLabel('Use alternate elbow bend').isChecked(), false);
  await page.evaluate(() => document.querySelector('canvas').dispatchEvent(new Event('webglcontextlost', {cancelable:true})));
  await page.locator('#failure').waitFor();
  await page.locator('#explode').fill('50');
  assert.equal(await page.locator('#readout').innerText(), original);
  const scratch = await mkdtemp(join(tmpdir(), 'picture-formats-'));
  try {
    const recipe = JSON.parse(await readFile(new URL('../examples/arm.json', import.meta.url)));
    const config = join(scratch, 'arm.json');
    for (const mime of ['image/jpeg','image/webp']) {
      const encoded = await page.evaluate(async mime => {
        const img = new Image();
        img.src = document.querySelector('#drawing image').getAttribute('href');
        await img.decode();
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth; canvas.height = img.naturalHeight;
        canvas.getContext('2d').drawImage(img, 0, 0);
        return canvas.toDataURL(mime).split(',')[1];
      }, mime);
      const imagePath = join(scratch, 'input.' + mime.split('/')[1]);
      await writeFile(imagePath, Buffer.from(encoded,'base64'));
      await writeFile(config, JSON.stringify(recipe));
      const build = () => execFileSync(process.execPath, ['tools/picture/build.mjs', imagePath, config]);
      const url = pathToFileURL(join(scratch, 'dist/arm.html')).href;
      build();
      await page.goto(url);
      await page.locator('#stage[data-ready=true]').waitFor();
      assert.ok((await page.locator('#drawing image').getAttribute('href')).startsWith('data:' + mime));
      assert.equal(await page.locator('#picture-warning').isVisible(), false);
      if (mime === 'image/webp') {
        await writeFile(config, JSON.stringify({...recipe, size:[800,400]}));
        build();
        await page.reload();
        await page.locator('#picture-warning').waitFor();
        assert.match(await page.locator('#picture-warning').innerText(), /640 × 400/);
        assert.equal(await page.locator('#drawing [data-part=upper]').isVisible(), false);
      }
    }
  } finally { await rm(scratch, {recursive:true, force:true}); }
  assert.deepEqual(errors, []);
  console.log('PASS: original picture selection, ordered replay, two elbow poses, view continuity, keyboard, reset, reduced motion and fallback.');
} finally { await browser.close(); }
