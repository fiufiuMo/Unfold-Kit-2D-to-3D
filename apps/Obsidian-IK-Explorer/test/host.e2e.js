import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtemp,writeFile,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
test('native framing creates a real job, preserves source image/context and serves only the built artifact',{timeout:20000},async()=>{
 const bin=await mkdtemp(join(tmpdir(),'ik-native-test-')),quote=s=>"'"+s.replaceAll("'","'\\''")+"'";
 await writeFile(join(bin,'kiro-cli'),'#!/bin/sh\nexec '+quote(process.execPath)+' '+quote(resolve('test/fixtures/host-agent.mjs'))+'\n',{mode:0o700});
 const child=spawn(process.execPath,['bridge/host.mjs'],{env:{...process.env,PATH:bin+':'+process.env.PATH},stdio:['pipe','pipe','pipe']});
 const send=value=>{const body=Buffer.from(JSON.stringify(value)),header=Buffer.alloc(4);header.writeUInt32LE(body.length);child.stdin.write(Buffer.concat([header,body]));};
 let folder,input=Buffer.alloc(0),errors='';
 child.stderr.on('data',b=>errors+=b);
 const finished=new Promise((resolve,reject)=>{
  child.on('error',reject);child.on('exit',code=>{if(code)reject(Error(errors));});
  child.stdout.on('data',chunk=>{
   input=Buffer.concat([input,chunk]);
   while(input.length>=4&&input.length>=input.readUInt32LE(0)+4){
    const size=input.readUInt32LE(0),m=JSON.parse(input.subarray(4,size+4));input=input.subarray(size+4);
    if(m.type==='working'&&m.message.includes('Folder: '))folder=m.message.split('Folder: ')[1];
    if(m.type==='permission'){assert.equal(m.toolCall.kind,'execute');send({type:'permission',id:m.id,optionId:'allow'});}
    if(m.type==='error')reject(Error(m.message));if(m.type==='ready')resolve(m);
   }
  });
 });
 const source={pageUrl:'https://motion.cs.illinois.edu/RoboticSystems/InverseKinematics.html#Analytical_IK_in_3D',imageUrl:'https://motion.cs.illinois.edu/RoboticSystems/figures/modeling/ik_2R.png',heading:'General discussion',caption:'Figure 1',imageData:'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aX1sAAAAASUVORK5CYII='};
 try{
  send({type:'generate',source,question:'Compare the two bends',agent:'kiro'});
  const ready=await finished;
  assert.ok(folder?.startsWith(resolve('.agent-jobs')+'/'));
  const saved=JSON.parse(await readFile(join(folder,'source.json'),'utf8'));
  assert.equal(saved.pageUrl,source.pageUrl);assert.equal(saved.heading,source.heading);
  assert.equal((await readFile(join(folder,'source.png'))).toString('base64'),source.imageData.split(',')[1]);
  assert.match(await readFile(join(folder,'REQUEST.md'),'utf8'),/Compare the two bends/);
  const response=await fetch(ready.url);assert.equal(response.status,200);assert.match(await response.text(),/Inverse Kinematics/);
  const preview=new URL(ready.url);assert.equal(preview.hostname,'127.0.0.1');
  assert.equal((await fetch(preview.origin+'/source.json')).status,404);
  assert.match(response.headers.get('content-security-policy'),/connect-src 'none'/);
 }finally{
  child.stdin.end();await new Promise(resolve=>{child.once('exit',resolve);setTimeout(()=>{child.kill();resolve();},1000).unref();});
  await rm(bin,{recursive:true,force:true});
  if(folder?.startsWith(resolve('.agent-jobs')+'/'))await rm(folder,{recursive:true,force:true});
 }
});
