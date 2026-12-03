import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile, writeFile, mkdtemp, rm} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
import {readStudy, armPose, placement} from '../trace.js';

const sample = name => new URL('../examples/' + name, import.meta.url);
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-5, a + ' differs from ' + b);
test('both elbow branches keep the traced lengths and meet the same moving tip', async () => {
  const {joints} = readStudy(JSON.parse(await readFile(sample('arm.json'))));
  const length = ([x,y], [u,v]) => Math.hypot(x-u, y-v);
  for (const p of [0,.5,1]) {
    const original = armPose(joints, p, false), other = armPose(joints, p, true);
    assert.deepEqual(original.points[2], other.points[2]);
    for (const pose of [original, other]) {
      for (const i of [0,1]) near(length(pose.points[i], pose.points[i+1]), length(joints[i], joints[i+1]));
    }
    if (p === 0) joints.flat().forEach((v,i) => near(v, original.points.flat()[i]));
    if (p < 1) assert.ok(length(original.points[1], other.points[1]) > 1);
    else assert.equal(original.kind, 'boundary');
  }
  const straight = [[0,0],[10,0],[20,0]];
  assert.equal(armPose(straight, 1, false).kind, 'infinite');
  near(armPose(straight, .5, false).reach, 10);
});
test('rectangles and part identities survive validation and placement seats in order', async () => {
  const raw = JSON.parse(await readFile(sample('plates.json')));
  const {parts} = readStudy(raw);
  assert.deepEqual(parts.map(p => p.id), ['backing', 'spacer', 'cap']);
  assert.deepEqual(parts.map(p => p.base), [0,14,24], 'overlaps inherit the top of their highest support');
  const extra = readStudy({...raw, parts:[...raw.parts, {id:'beside', rect:[523,82,12,10]}, {id:'fixed', rect:[62,82,50,25], base:2}]});
  assert.deepEqual(extra.parts.slice(-2).map(p => p.base), [0,2], 'touching an edge leaves the part on the ground; explicit elevation wins');
  assert.deepEqual(parts.map((p,i) => placement(i,3,.5)), [1,.5,0]);
  assert.deepEqual(parts.map((p,i) => placement(i,3,1/3)), [1,0,0]);
  assert.throws(() => readStudy({...raw, parts: [parts[0],parts[0]]}), /unique/);
  assert.throws(() => readStudy({...raw, parts: [{id:'x', rect:[0,399,10,2]}]}), /rect/);
  assert.throws(() => readStudy({size:[12,12], joints:[[0,0],[0,0],[2,2]]}), /span/);
});
test('rebuilding bad input leaves the previous portable page intact', async () => {
  const dir = await mkdtemp(join(tmpdir(),'picture-test-'));
  try {
    const path = join(dir,'edit.json'), image = sample('plates.png');
    const build = () => execFileSync(process.execPath, ['tools/picture/build.mjs', fileURLToPath(image), path], {stdio:'pipe'});
    const raw = JSON.parse(await readFile(sample('plates.json')));
    await writeFile(path, JSON.stringify({...raw, question:'What does <cap> mean?'}));
    build();
    const page = join(dir,'dist/edit.html'), html = await readFile(page,'utf8');
    assert.ok(html.includes('\\u003ccap>'));
    await writeFile(path, JSON.stringify({...raw, size:[800,400]}));
    assert.throws(build, /PNG pixel dimensions/);
    assert.equal(await readFile(page,'utf8'), html);
  } finally { await rm(dir,{force:true,recursive:true}); }
});
