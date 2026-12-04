import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

test('Kiro save tests only the affected workspace and reports the failing test', t => {
  const root = mkdtempSync(join(tmpdir(), 'unfold-save-hook-'));
  t.after(() => rmSync(root, { recursive: true }));
  writeFileSync(join(root, 'package.json'), JSON.stringify({ workspaces: ['apps/*'] }));
  for (const name of ['affected', 'other']) {
    const dir = join(root, 'apps', name);
    mkdirSync(join(dir, 'test'), { recursive: true });
    writeFileSync(join(dir, 'package.json'), JSON.stringify({ name, scripts: { test: 'node --test test/model.test.cjs' } }));
    writeFileSync(join(dir, 'test', 'model.test.cjs'), "require('node:test')('broken " + name + "', () => { throw new Error('probe'); });");
  }

  const hook = fileURLToPath(new URL('../../tools/kiro/model-tests-on-save.mjs', import.meta.url));
  const file = join(root, 'apps', 'affected', 'test', 'model.test.cjs');
  const env = { ...process.env };
  delete env.NODE_TEST_CONTEXT;
  const runSaveHook = () => spawnSync(process.execPath, [hook], {
    cwd: root,
    input: JSON.stringify({ file_path: file }),
    encoding: 'utf8',
    env,
  });

  const failure = runSaveHook();
  assert.equal(failure.status, 1, failure.stderr);
  assert.match(failure.stderr, /broken affected/);
  assert.doesNotMatch(failure.stderr, /broken other/);

  writeFileSync(file, "require('node:test')('working affected', () => {});");
  const success = runSaveHook();
  assert.equal(success.status, 0, success.stderr);
  assert.match(success.stdout, /Model tests passed for apps\/affected/);
});
