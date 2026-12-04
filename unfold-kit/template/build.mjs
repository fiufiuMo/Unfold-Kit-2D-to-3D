import {mkdir, readFile, writeFile, rename, rm} from 'node:fs/promises';
import {dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {randomUUID} from 'node:crypto';
import {rolldown} from 'rolldown';

const local = path => fileURLToPath(new URL(path, import.meta.url));

// Both full applications also embed this script in their own page layouts.
export async function bundleScript(input, {format = 'iife', alias = {}} = {}) {
  const bundle = await rolldown({input, resolve: {alias}});
  try {
    const {output} = await bundle.generate({format, minify: true, codeSplitting: false});
    const code = output[0].code.replace(/<\/script/gi, '<\\/script');
    const license = await readFile(local('THREE-LICENSE.txt'), 'utf8');
    return `/*\n${license}\n*/\n${code}`;
  } finally { await bundle.close(); }
}

export async function buildPage({drawing, outputPath, studyModule}) {
  const [code, html, css] = await Promise.all([
    bundleScript(local('viewer.js'), {alias: {'@diagram-study': studyModule}}),
    readFile(local('index.html'), 'utf8'), readFile(local('style.css'), 'utf8'),
  ]);
  const page = html.replace('/* STYLES */', () => css)
    .replace('/* BUNDLE */', () => code)
    .replace('<!-- DRAWING -->', () => drawing);
  await mkdir(dirname(outputPath), {recursive: true});
  const temporary = outputPath + '.' + randomUUID() + '.tmp';
  try {
    await writeFile(temporary, page);
    await rename(temporary, outputPath);
  } finally { await rm(temporary, {force: true}); }
}
