import {readFile} from 'node:fs/promises';
import {basename, dirname, extname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {buildPage} from '@2d3d/unfold-kit/template';
import {readStudy} from './trace.js';

const usage = 'npm run picture -- path/to/image.png [path/to/study.json]';
const args = process.argv.slice(2);
if (!args.length || args.includes('--help')) {
  console.log(usage + '\nUse PNG, JPEG or WebP. Default recipe: <image stem>.json. See tools/picture/examples/README.md for both recipe shapes.');
} else {
  try {
    if (args.length > 2) throw Error('Usage: ' + usage);
    const photo = resolve(args[0]);
    const spec = args[1] ? resolve(args[1]) : photo.slice(0, photo.length - extname(photo).length) + '.json';
    const image = await readFile(photo);
    let mime;
    if (image.length >= 24 && image.subarray(0, 8).toString('hex') === '89504e470d0a1a0a' && image.toString('ascii', 12, 16) === 'IHDR') mime = 'image/png';
    if (image.subarray(0,3).toString('hex') === 'ffd8ff') mime = 'image/jpeg';
    if (image.toString('ascii',0,4) === 'RIFF' && image.toString('ascii',8,12) === 'WEBP') mime = 'image/webp';
    if (!mime) throw Error('Supply a PNG, JPEG or WebP picture.');
    const raw = await readFile(spec, 'utf8').catch(error => {
      if (error.code !== 'ENOENT') throw error;
      const size = mime === 'image/png' ? ' Image size: ' + image.readUInt32BE(16) + ' × ' + image.readUInt32BE(20) + '.' : '';
      throw Error('Inspect the picture and create ' + spec + '.' + size + ' The two short examples in tools/picture/examples/README.md show the format. Then rerun this command.');
    });
    const recipe = JSON.parse(raw);
    const {size: [w, h], parts, joints} = readStudy(recipe);
    if (mime === 'image/png' && (image.readUInt32BE(16) !== w || image.readUInt32BE(20) !== h)) throw Error('size must match the PNG pixel dimensions.');

    const regions = parts.map(part => {
      if (joints) return `<line data-part="${part.id}" x1="${part.line[0][0]}" y1="${part.line[0][1]}" x2="${part.line[1][0]}" y2="${part.line[1][1]}" stroke="transparent" stroke-width="${w * .06}" stroke-linecap="round"/>`;
      const [x,y,width,height] = part.rect;
      return `<rect data-part="${part.id}" x="${x}" y="${y}" width="${width}" height="${height}" fill="transparent"/>`;
    });
    const svg = `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Original source picture with selectable parts"><image width="${w}" height="${h}" href="data:${mime};base64,${image.toString('base64')}"/>${regions.join('')}</svg>`;
    // Encode < so labels and notes stay JSON, including literal closing script tags.
    const data = '<script type="application/json" id="picture-recipe">' + JSON.stringify(recipe).replaceAll('<', '\\u003c') + '</script>';
    const controls = joints ? '<label><input type="checkbox" id="alternate-bend"> Use alternate elbow bend</label>' : '<button type="button" id="replay-part">Replay placement</button>';
    const outputPath = join(dirname(spec), 'dist', basename(spec, extname(spec)) + '.html');
    await buildPage({outputPath, drawing: svg + '<p id="picture-warning" role="alert" hidden></p>' + controls + data, studyModule: fileURLToPath(new URL('runtime.js', import.meta.url))});
    console.log('Built ' + outputPath + '\nEditable inputs: ' + photo + ' and ' + spec);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
