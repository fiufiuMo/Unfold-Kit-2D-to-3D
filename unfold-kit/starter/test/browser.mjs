import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {mkdir, readFile} from 'node:fs/promises';
import {pathToFileURL, fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {rolldown} from 'rolldown';
import {parts, views, describeProgress} from '../src/experience.js';

const first = parts[0], subject = parts.at(-1);
const region = part => '#drawing [data-part="' + part.id + '"]';

const browser = await chromium.launch({channel: 'chrome', headless: true});
try {
  const page = await browser.newPage({offline: true, viewport: {width: 1280, height: 900}}), errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(pathToFileURL(resolve('dist/index.html')).href);
  await page.locator('#stage[data-ready=true]').waitFor();
  const mapped = await page.locator('#drawing [data-part]').evaluateAll(nodes => nodes.map(node => node.dataset.part));
  assert.deepEqual(mapped.sort(), parts.map(part => part.id).sort(), 'every source region has one model subject');
  const subjectRegion = page.locator(region(subject));
  const label = subjectRegion.locator('text').last();
  await (await label.count() ? label : subjectRegion).click();
  assert.equal(await page.getByRole('button', {name: subject.name, exact: true}).getAttribute('aria-pressed'), 'true');
  assert.equal(await page.locator('#part-description').innerText(), subject.description);
  const marker = page.locator('#model-label');
  await marker.waitFor();
  assert.equal(await marker.innerText(), subject.name);
  const initialMarker = await marker.boundingBox();
  await page.locator('#stage').press('Shift+ArrowRight');
  await page.waitForFunction(x => Math.abs(document.querySelector('#model-label').getBoundingClientRect().x - x - 40) < 1, initialMarker.x);
  await page.locator('#explode').fill('75');
  await page.locator('#flat').click();
  await page.waitForFunction(() => document.querySelector('#stage').dataset.dimension === '0.000');
  assert.equal(await page.locator('#stage').getAttribute('data-selected'), subject.id);
  assert.equal(await page.locator('#explode').inputValue(), '75');
  await page.locator('#space').click();
  await page.waitForTimeout(200); await page.locator('#flat').click();
  await page.waitForFunction(() => document.querySelector('#stage').dataset.dimension === '0.000');
  assert.equal(await page.locator('#stage').getAttribute('data-selected'), subject.id);
  assert.equal(await page.locator('#explode').inputValue(), '75');
  assert.equal(await page.locator('#readout').innerText(), describeProgress(.75));
  await page.locator('#reset').click();
  await page.waitForFunction(() => document.querySelector('#stage').dataset.dimension === '1.000');
  assert.equal(await page.locator('#explode').inputValue(), '0');
  assert.equal(await page.locator('#stage').getAttribute('data-selected'), '');
  assert.equal(await page.locator('#drawing .selected').count(), 0);
  const box = await page.locator('#stage').boundingBox();
  for (const fraction of [.5, .35, .65, .2, .8]) {
    await page.mouse.click(box.x + box.width * fraction, box.y + box.height / 2);
    if (await page.locator('#stage').getAttribute('data-selected')) break;
  }
  const picked = await page.locator('#stage').getAttribute('data-selected');
  assert.ok(parts.some(part => part.id === picked), 'model picking selects a real part');
  assert.equal(await page.locator('#drawing .selected').getAttribute('data-part'), picked);
  await page.locator('#stage').focus(); await page.keyboard.press('Escape');
  assert.equal(await page.locator('#stage').getAttribute('data-selected'), '');
  await page.getByRole('button', {name: first.name, exact: true}).focus();
  await page.keyboard.press('Enter');
  assert.equal(await page.locator('#stage').getAttribute('data-selected'), first.id);
  await page.locator('#explode').fill('100');
  await mkdir('test/artifacts', {recursive: true});
  await page.screenshot({path: 'test/artifacts/desktop.png', fullPage: true});
  await page.setViewportSize({width: 390, height: 844});
  await page.waitForTimeout(100);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await page.screenshot({path: 'test/artifacts/mobile.png', fullPage: true});
  await page.emulateMedia({reducedMotion: 'reduce'});
  await page.locator('#flat').click();
  assert.equal(await page.locator('#stage').getAttribute('data-dimension'), '0.000');
  await page.evaluate(() => document.querySelector('canvas').dispatchEvent(new Event('webglcontextlost', {cancelable: true})));
  assert.match(await page.locator('#failure').innerText(), /Reload/);
  await page.getByRole('button', {name: subject.name, exact: true}).click();
  assert.equal(await page.locator('#part-name').innerText(), subject.name);
  assert.deepEqual(errors, []);

  const fallback = await browser.newPage({offline: true});
  await fallback.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...options) {
      return type.startsWith('webgl') ? null : getContext.call(this, type, ...options);
    };
  });
  await fallback.goto(pathToFileURL(resolve('dist/index.html')).href);
  await fallback.locator('#failure').waitFor();
  await fallback.getByRole('button', {name: first.name, exact: true}).press('Enter');
  await fallback.locator('#explode').fill('50');
  assert.equal(await fallback.locator('#part-description').innerText(), first.description);
  assert.equal(await fallback.locator('#readout').innerText(), describeProgress(.5));
  await fallback.close();

  const probe = await readFile('test/scene.fixture.js', 'utf8');
  const entry = fileURLToPath(new URL('viewer.js', import.meta.resolve('@2d3d/unfold-kit/template')));
  const sceneBundle = await rolldown({input: entry, resolve: {alias: {'@diagram-study': resolve('src/study.js')}}, plugins: [{
    name: 'scene-probe',
    transform(code, id) { if (id === entry) return `${code}\n${probe}`; },
  }]});
  const sceneOutput = await sceneBundle.generate({format: 'iife'}); await sceneBundle.close();
  await page.goto('about:blank');
  await page.emulateMedia({reducedMotion: 'no-preference'});
  await page.setContent((await readFile('dist/index.html', 'utf8')).replace(/<script>[\s\S]*?<\/script>/, ''));
  await page.addScriptTag({content: sceneOutput.output[0].code});
  await page.locator('#stage[data-ready=true]').waitFor();
  const rendered = () => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => resolve())));
  async function checkFraming(label) {
    await rendered();
    const snapshot = await page.evaluate(() => sceneSnapshot());
    for (const {id, points} of snapshot.parts) for (const [x, y, depth] of points) {
      assert.ok([x, y, depth].every(Number.isFinite), `${label}: ${id} has finite coordinates`);
      assert.ok(x >= snapshot.width * .08 && x <= snapshot.width * .92, `${label}: ${id} fits horizontally (${x})`);
      assert.ok(y >= snapshot.height * .08 && y <= snapshot.height * .92, `${label}: ${id} fits vertically (${y})`);
      assert.ok(depth > -1 && depth < 1, `${label}: ${id} is between the clipping planes`);
    }
    return snapshot;
  }
  for (const [layout, width, height] of [['desktop', 1280, 900], ['mobile', 390, 844], ['narrow', 320, 740]]) {
    await page.setViewportSize({width, height});
    await page.waitForFunction(() => sceneSnapshot().width === document.getElementById('stage').clientWidth);
    await page.getByRole('button', {name: subject.name, exact: true}).click();
    for (const dimension of [0, 25, 50, 75, 100]) {
      await page.locator('#dimension').fill(String(dimension));
      let frustum;
      for (const separation of [0, 50, 100]) {
        await page.locator('#explode').fill(String(separation));
        const snapshot = await checkFraming(`${layout}, depth ${dimension}, separation ${separation}`);
        if (frustum) assert.deepEqual(snapshot.frustum, frustum, 'layer motion does not change camera scale');
        frustum = snapshot.frustum;
      }
      assert.equal(await page.locator('#stage').getAttribute('data-selected'), subject.id);
      await page.screenshot({path: `test/artifacts/${layout}-depth-${dimension}.png`, fullPage: true});
    }
    const stageBox = await page.locator('#stage').boundingBox();
    const toolbar = await page.locator('.toolbar').boundingBox();
    const controls = await page.locator('.control').first().boundingBox();
    assert.ok(toolbar.y + toolbar.height <= stageBox.y && controls.y >= stageBox.y + stageBox.height, 'controls stay outside the model');
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${layout}: no page overflow`);

    await page.locator('#stage').focus();
    await page.keyboard.press('ArrowLeft'); await page.keyboard.press('+');
    for (const home of ['button', 'keyboard']) {
      if (home === 'button') await page.getByRole('button', {name: 'Home view', exact: true}).click();
      else { await page.locator('#stage').focus(); await page.keyboard.press('Home'); }
      await page.waitForFunction(() => !sceneSnapshot().active);
      const {view} = await checkFraming(`${layout}: ${home} home`);
      assert.ok(Math.abs(view.az - views.space.az) < 1e-9 && Math.abs(view.el - views.space.el) < 1e-9 && view.zoom === 1);
      assert.equal(await page.locator('#stage').getAttribute('data-selected'), subject.id);
      assert.equal(await page.locator('#explode').inputValue(), '100');
      await page.locator('#stage').focus(); await page.keyboard.press('ArrowRight'); await page.keyboard.press('+');
    }
  }
  assert.deepEqual(errors, []);
  const bundle = await rolldown({input: 'test/viewport.fixture.js'});
  const {output} = await bundle.generate({format: 'iife'}); await bundle.close();
  await page.goto('about:blank'); await page.addScriptTag({content: output[0].code});
  await page.waitForFunction(() => viewportFixture.snapshot().frames > 1);
  await page.evaluate(() => { viewportFixture.element.style.width = '450px'; });
  await page.waitForFunction(() => viewportFixture.snapshot().width === 450);
  await page.evaluate(() => viewportFixture.viewport.dispose());
  const stopped = await page.evaluate(() => viewportFixture.snapshot());
  await page.waitForTimeout(80);
  assert.deepEqual(await page.evaluate(() => viewportFixture.snapshot()), stopped);
  assert.equal(stopped.canvases, 0);
  assert.equal(await page.evaluate(() => {
    viewportFixture.viewport.dispose();
    try { viewportFixture.viewport.start(() => {}); return false; } catch { return true; }
  }), true);
  assert.deepEqual(errors, []);
  console.log('PASS: linked selection, reversal, state preservation, picking, reset, home view, keyboard, responsive framing checkpoints, steady camera scale, reduced motion, context-loss fallback and viewport teardown');
} finally { await browser.close(); }
