import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {MANUAL_SHA256} from '../src/manual-map.js';

const html = await readFile('dist/index.html', 'utf8');
const embedded = html.match(/<script id="manual-pdf"[^>]*>([^<]*)<\/script>/);
assert.ok(embedded?.[1].trim(), 'The standalone app must include the booklet.');
const booklet = Buffer.from(embedded[1], 'base64');
assert.equal(createHash('sha256').update(booklet).digest('hex'), MANUAL_SHA256);
await import('./page-playback.mjs');
await import('./browser.mjs');
