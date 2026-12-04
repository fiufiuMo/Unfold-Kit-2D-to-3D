import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {buildPage as buildExplanation} from '@2d3d/unfold-kit/template';

const local = path => fileURLToPath(new URL(path, import.meta.url));
export const buildPage = options => buildExplanation({studyModule: local('src/study.js'), ...options});

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await buildPage({drawing: await readFile(local('src/source.svg'), 'utf8'), outputPath: local('dist/index.html')});
  console.log('Built dist/index.html — no server or network required');
}
