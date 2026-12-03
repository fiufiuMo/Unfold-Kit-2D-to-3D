import test from 'node:test';
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {runAgent} from '../bridge/agent.mjs';
test('local ACP handoff delivers image + prompt, waits for permission and reads completion',async()=>{
 const updates=[];let asked=false;
 await runAgent({agent:'kiro',executable:process.execPath,args:[resolve('test/fixtures/acp-agent.mjs')],cwd:process.cwd(),prompt:'Explore the source with its context',imageData:'data:image/png;base64,aGVsbG8=',imagePath:'unused.png',onProgress:text=>updates.push(text),onPermission:async params=>{asked=true;assert.equal(params.toolCall.kind,'edit');assert.equal(params.options[0].optionId,'allow-once');return {outcome:'selected',optionId:'allow-once'};}});
 assert.ok(asked);assert.deepEqual(updates,['Created study']);
});
test('missing CLI returns an actionable error without running an alternate agent',async()=>{
 await assert.rejects(runAgent({agent:'kiro',executable:'/nonexistent/kiro-cli',cwd:process.cwd(),onProgress:()=>{},onPermission:()=>{}}),/ENOENT/);
});
