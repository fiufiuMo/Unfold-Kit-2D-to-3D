import { spawnSync } from 'node:child_process';
import { readFileSync, realpathSync } from 'node:fs';
import { relative } from 'node:path';

const event = JSON.parse(readFileSync(0, 'utf8'));
const file = event.file_path ?? event.filePath ?? event.path;
if (typeof file !== 'string' || file.length === 0) {
  throw new Error('Kiro save event has no file path.');
}

const savedPath = relative(process.cwd(), realpathSync(file)).replaceAll('\\', '/');
const workspace = /^(apps\/[\w.-]+|unfold-kit\/starter)\//.exec(savedPath)?.[1];
if (workspace) {
  const result = spawnSync('npm', ['test', '--workspace', './' + workspace], {
    encoding: 'utf8',
    shell: process.platform === 'win32',
  });
  if (result.error) throw result.error;
  if (result.status === 0) {
    console.log('Model tests passed for ' + workspace);
  } else {
    console.error('Model tests failed for ' + workspace);
    process.stderr.write(result.stdout);
    process.stderr.write(result.stderr);
    process.exitCode = result.status ?? 1;
  }
}
