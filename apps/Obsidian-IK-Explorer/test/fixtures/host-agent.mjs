import {createInterface} from 'node:readline';
import {spawnSync} from 'node:child_process';
import {join} from 'node:path';
let cwd,pending;
const send=value=>process.stdout.write(JSON.stringify(value)+'\n');
createInterface({input:process.stdin}).on('line',line=>{
 const m=JSON.parse(line),reply=result=>send({jsonrpc:'2.0',id:m.id,result});
 if(m.method==='initialize')reply({protocolVersion:1,agentCapabilities:{promptCapabilities:{image:true}}});
 if(m.method==='session/new'){cwd=m.params.cwd;reply({sessionId:'local-fixture'});}
 if(m.method==='session/prompt'){pending=m.id;send({jsonrpc:'2.0',id:99,method:'session/request_permission',params:{toolCall:{title:'Build the fixture study',kind:'execute',rawInput:{command:'node build.mjs',cwd:join(cwd,'apps/study')}},options:[{optionId:'allow',name:'Allow this test build',kind:'allow_once'}]}});}
 if(m.id===99&&m.result?.outcome?.optionId==='allow'){
  const built=spawnSync(process.execPath,['build.mjs'],{cwd:join(cwd,'apps/study'),encoding:'utf8'});
  if(built.status!==0){process.stderr.write(built.stderr);process.exit(1);}
  send({jsonrpc:'2.0',id:pending,result:{stopReason:'end_turn'}});
 }
});
